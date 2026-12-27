"use strict";
// 광고 차단 규칙 받기 · 갱신. uBlock Origin 과 EasyList 의 공개 목록을 받아 차단 엔진 파일로 만들어 둔다.
// 목록은 앱에 넣지 않고 사용자의 컴퓨터가 원래 배포 주소에서 직접 받는다. 읽어 들이는 일은 무거워 따로 도는 작업자(worker)가 한다.
const path = require("path"), fs = require("fs"), wt = require("worker_threads");
// 원본 목록에는 이 엔진이 잘못 읽는 줄이 있다(1.6.0 에서 정상 요청까지 막은 원인). 반드시 엔진 제작사가 변환해 둔 목록만 쓴다.
const { adsAndTrackingLists: LISTS } = require("@ghostery/adblocker");
const RES = "https://raw.githubusercontent.com/ghostery/adblocker/master/packages/adblocker/assets/ublock-origin/resources.json"; // uBlock Origin 의 처리 스크립트

// 변환된 목록은 몇 달씩 늦을 때가 있다. 자주 바뀌는 유튜브 처리 스크립트 줄만 uBlock Origin 원본에서 받아 바꿔 넣는다.
// 이 줄들은 유튜브 페이지 안에서만 돌고 요청을 막지 않으므로, 다른 사이트에는 영향이 없다
const RAW = ["quick-fixes", "filters"].map((n) => "https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/" + n + ".txt");
const YT = /^(?:[\w.-]*\b(?:youtube\.com|youtube-nocookie\.com|youtubekids\.com)(?:,|(?=##)))+##\+js\(/;
const ON = new Set(["env_chromium", "ext_ublock", "cap_user_stylesheet"]); // 우리 환경에서 참인 조건
function ytLines(text) {
  const out = [], st = []; // !#if · !#else · !#endif
  for (const l of text.split(/\r?\n/)) {
    const m = /^!#(if|else|endif)\b\s*(.*)$/.exec(l);
    if (!m) { if (st.every(Boolean) && YT.test(l)) out.push(l.replace(/%/g, "%25")); continue; } // 엔진이 % 를 풀어 읽으므로 미리 감싼다
    if (m[1] === "if") { const c = /^(!?)(\w+)$/.exec(m[2].trim()); st.push(!!c && ON.has(c[2]) !== !!c[1]); } else if (m[1] === "else") st.push(!st.pop()); else st.pop();
  }
  return [...new Set(out)];
}

// 새 규칙을 쓰기 전 검사: 많이 쓰는 사이트의 평범한 요청이 하나라도 막히면 그 규칙은 버린다
const PAGES = ["www.youtube.com", "claude.ai", "chatgpt.com", "gemini.google.com", "www.google.com", "mail.google.com", "www.naver.com", "www.daum.net", "github.com", "www.instagram.com", "x.com", "chzzk.naver.com", "www.notion.so", "discord.com", "namu.wiki", "www.netflix.com", "ko.wikipedia.org", "example.com"];
const CDNS = ["i.ytimg.com", "fonts.gstatic.com", "www.gstatic.com", "rr1---sn-abc.googlevideo.com", "assets-proxy.anthropic.com", "cdn.jsdelivr.net", "cdnjs.cloudflare.com", "ssl.pstatic.net", "static.cdninstagram.com", "abs.twimg.com", "github.githubassets.com", "t1.daumcdn.net"];
const PATHS = ["/", "/api/bootstrap", "/assets/index-abc123.js", "/s/desktop/9f1a/jsbin/desktop_polymer.vflset/desktop_polymer.js", "/youtubei/v1/browse?prettyPrint=false", "/youtubei/v1/player?prettyPrint=false", "/s/player/ab12/player_ias.vflset/ko_KR/base.js", "/css/main.css", "/img/logo.png", "/vi/dQw4w9WgXcQ/hqdefault.jpg", "/api/organizations/12ab/chat_conversations?limit=30", "/_next/static/chunks/main-0a1b.js", "/graphql", "/fonts/a.woff2"];
function wrong(e, Request) {
  for (const s of PAGES) for (const h of [s, ...CDNS]) for (const p of PATHS) for (const type of ["script", "xhr", "image", "stylesheet", "font", "sub_frame", "media"]) {
    const url = "https://" + h + p, r = e.match(Request.fromRawDetails({ url, sourceUrl: "https://" + s + "/", type }));
    if (r.match || r.redirect) return url + " ← " + s;
  }
  return "";
}

if (!wt.isMainThread && wt.workerData && wt.workerData.isleUbo) {
  const { raw, res, out } = wt.workerData; let { texts } = wt.workerData; // out 은 임시 파일. 다 쓴 뒤 이름을 바꿔 반쪽 파일이 남지 않게 한다
  const { FiltersEngine, Request } = require("@ghostery/adblocker");
  const yt = raw ? ytLines(raw.join("\n")) : [];
  if (yt.length >= 5) texts = [...texts.map((t) => t.split("\n").filter((l) => !YT.test(l)).join("\n")), yt.join("\n")];
  const e = FiltersEngine.parse(texts.join("\n"), { loadCosmeticFilters: true, loadNetworkFilters: true, enableCompression: false });
  e.updateResources(res, String(res.length));
  const bad = wrong(e, Request); if (bad) throw new Error("규칙 검사 실패: " + bad);
  fs.writeFileSync(out + ".tmp", e.serialize()); fs.renameSync(out + ".tmp", out);
  wt.parentPort.postMessage({ ok: true, yt: yt.length >= 5 ? require("crypto").createHash("sha1").update(yt.join("\n")).digest("hex") : "" });
} else {
  exports.load = (file, Engine) => Engine.deserialize(new Uint8Array(fs.readFileSync(file)));
  exports.age = (file) => { try { return Date.now() - fs.statSync(file).mtimeMs; } catch { return Infinity; } };
  exports.update = async (file, fetch) => {
    const get = async (u) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 40000); try { const r = await fetch(u, { signal: c.signal, cache: "no-cache" }); if (!r.ok) throw new Error(r.status + " " + u); return await r.text(); } finally { clearTimeout(t); } };
    const res = await get(RES); JSON.parse(res);
    const texts = await Promise.all(LISTS.map((u) => get(u))); // 하나라도 못 받으면 쓰던 규칙을 그대로 쓴다
    const raw = await Promise.all(RAW.map((u) => get(u))).catch(() => null); // 못 받으면 변환된 목록의 유튜브 줄을 쓴다
    return await new Promise((ok, no) => { const w = new wt.Worker(__filename, { workerData: { isleUbo: 1, texts, raw, res, out: file } }); let done = false; w.on("message", (m) => { done = true; ok(m.yt); }); w.on("error", no); w.on("exit", (c) => { if (!done) no(new Error("worker " + c)); }); });
  };
}
