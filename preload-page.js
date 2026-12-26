"use strict";
// 웹페이지마다 맨 먼저 실행: 유튜브 광고 제거 · 치지직 최고 화질 고정
const { webFrame, ipcRenderer } = require("electron");
const host = location.hostname;
const isYT = /(^|\.)youtube\.com$/.test(host) || /(^|\.)youtube-nocookie\.com$/.test(host);
const isChzzk = /(^|\.)chzzk\.naver\.com$/.test(host);
let flags = { ytAdskip: true, chzzkMax: true };
try { flags = ipcRenderer.sendSync("flags") || flags; } catch {}
const SHELL = flags.shellBase || "\u0000", EXT = flags.extId ? "chrome-extension://" + flags.extId + "/" : "\u0000";
const isShell = (f) => location.href.split(/[?#]/)[0] === SHELL + f;
const isExtPage = (f) => location.href.split(/[?#]/)[0] === EXT + f;

// ── 언어 (lib/i18n.js 와 같은 내용) ──
// 화면 글 번역기. 원본은 한국어이고, 고른 언어의 사전(lib/lang/*.json)으로 바꾼다.
// 사전에 없는 글과 사이트 제목 · 곡 이름처럼 사용자의 글은 그대로 둔다.
function isleI18n(lang, D) {
  const K = /[가-힣]/, en = lang === "en", cache = new Map(), norm = (s) => s.replace(/\s+/g, " ").trim();
  const WD = "일월화수목금토", WE = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], WL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], WJ = "日月火水木金土";
  const MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pats = (D.p || []).map(([k, v]) => { const kinds = []; const src = esc(norm(k)).replace(/#|@/g, (c) => { kinds.push(c); return c === "#" ? "([-–]?[\\d.,:]+)" : "(.+?)"; }); return [new RegExp("^" + src + "$"), kinds, v]; });
  const time = (s) => { const m = /^(오전|오후) (\d{1,2}:\d\d)$/.exec(s); return m ? (en ? m[2].replace(/^0/, "") + (m[1] === "오전" ? " AM" : " PM") : (m[1] === "오전" ? "午前" : "午後") + m[2]) : null; };
  function special(s) {
    let m;
    if (s.length === 1 && WD.includes(s)) return en ? WE[WD.indexOf(s)][0] : WJ[WD.indexOf(s)];
    if ((m = /^(\d+)년 (\d+)월$/.exec(s))) return en ? MO[m[2] - 1] + " " + m[1] : m[1] + "年" + m[2] + "月";
    if ((m = /^(\d+)월 (\d+)일(?: \(([일월화수목금토])\)| ([일월화수목금토])요일)?(?: (.+))?$/.exec(s))) {
      const i = WD.indexOf(m[3] || m[4] || "?"), t = m[5] ? time(m[5]) || (K.test(m[5]) ? null : m[5]) : ""; if (t === null) return null;
      const d = en ? (i < 0 ? "" : (m[4] ? WL[i] : WE[i]) + ", ") + (m[4] ? MO[m[1] - 1] : MO[m[1] - 1].slice(0, 3)) + " " + m[2] : m[1] + "月" + m[2] + "日" + (i < 0 ? "" : m[4] ? " " + WJ[i] + "曜日" : " (" + WJ[i] + ")");
      return d + (t ? " " + t : "");
    }
    if ((m = time(s))) return m;
    if (/\d/.test(s) && (m = /^(?:(\d+)일)?\s*(?:(\d+)시간)?\s*(?:(\d+)분)?\s*(?:(\d+)초)?\s*(남음|걸림|전|뒤)?$/.exec(s)) && (m[1] || m[2] || m[3] || m[4])) {
      const p = [m[1], m[2], m[3], m[4]], n = p.filter(Boolean).length, U = en ? (n > 1 || m[5] ? ["d", "h", "m", "s"] : [" day", " hour", " min", " sec"]) : ["日", "時間", "分", "秒"];
      const t = p.map((x, i) => (x ? x + U[i] + (en && n === 1 && !m[5] && i < 2 && x !== "1" ? "s" : "") : "")).filter(Boolean).join(en ? " " : "");
      return !m[5] ? t : en ? { 남음: t + " left", 걸림: "took " + t, 전: t + " ago", 뒤: "in " + t }[m[5]] : { 남음: "残り" + t, 걸림: "所要" + t, 전: t + "前", 뒤: t + "後" }[m[5]];
    }
    return null;
  }
  function one(s, d) {
    if (!K.test(s)) return s;
    if (Object.prototype.hasOwnProperty.call(D.d, s)) return D.d[s];
    const x = special(s); if (x !== null) return x;
    for (const [re, kinds, v] of pats) {
      const m = re.exec(s); if (!m) continue;
      const at = [], nu = []; kinds.forEach((k, i) => (k === "@" ? at : nu).push(k === "@" && d < 3 ? tr(m[i + 1], d + 1) : m[i + 1]));
      return v.replace(/([#@])(\d)?/g, (_, k, i) => (k === "#" ? nu : at)[(i || 1) - 1] ?? "");
    }
    for (const sep of [" · ", ", "]) if (s.includes(sep) && d < 3) {
      const a = s.split(sep), b = a.map((y) => tr(y, d + 1)); if (b.some((y, i) => y !== a[i])) return b.join(sep);
    }
    const w = /^([^\p{L}\p{N}]+ )(.+)$/u.exec(s) || /^()(.+?)( [^\p{L}\p{N}]+)$/u.exec(s); // 앞뒤의 기호는 두고 글만
    if (w && d < 3) { const y = tr(w[2], d + 1); if (y !== w[2]) return w[1] + y + (w[3] || ""); }
    return s;
  }
  function tr(s, d = 0) {
    if (typeof s !== "string" || !s || !K.test(s)) return s;
    const hit = cache.get(s); if (hit !== undefined) return hit;
    const n = norm(s), y = one(n, d), out = y === n ? s : /^\s*/.exec(s)[0] + y + /\s*$/.exec(s)[0];
    if (cache.size > 4000) cache.clear(); cache.set(s, out); return out;
  }
  // 화면을 지켜보며 바뀐 글만 고친다 (그리기 전에 끝나므로 한국어가 번쩍이지 않는다)
  const SKIP = "[data-notr],script,style,code:not(.i18n),pre,textarea,[contenteditable=true]", ATTR = ["title", "placeholder", "aria-label", "alt", "data-w", "data-ph", "data-tip"];
  function watch(doc, skip) {
    const no = SKIP + (skip ? "," + skip : ""), skipEl = (e) => e && e.closest && e.closest(no);
    const text = (n) => { const v = n.data; if (v && K.test(v) && !skipEl(n.parentElement)) { const y = tr(v); if (y !== v) n.data = y; } };
    const attrs = (e) => { if (e.matches(".it")) return; for (const a of ATTR) { const v = e.getAttribute(a); if (v && K.test(v)) { const y = tr(v); if (y !== v) e.setAttribute(a, y); } } if (e.tagName === "OPTION" && e.label && K.test(e.getAttribute("label") || "")) e.label = tr(e.label); };
    const walk = (r) => { if (r.nodeType === 3) return text(r); if (r.nodeType !== 1) return; attrs(r); const w = doc.createTreeWalker(r, 5); let n; while ((n = w.nextNode())) n.nodeType === 3 ? text(n) : attrs(n); };
    new MutationObserver((ms) => { for (const m of ms) { if (m.type === "childList") m.addedNodes.forEach(walk); else if (m.type === "characterData") text(m.target); else attrs(m.target); } })
      .observe(doc, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
    if (doc.documentElement) walk(doc.documentElement);
    doc.addEventListener("DOMContentLoaded", () => { doc.documentElement.lang = lang; });
  }
  return { tr, watch };
}
// ── 언어 끝 ──
let TR = null;
if (["settings", "stellive", "music", "mini", "newtab"].some((f) => isShell(f + ".html")) || isExtPage("newtab.html")) try { const L = ipcRenderer.sendSync("i18n"); if (L && L.data) (TR = isleI18n(L.lang, L.data)).watch(document, "#sRow .t,.oc .ti,.it b.t,div.ti"); } catch (e) { console.error("[i18n]", e.message); }

// ── 유튜브 (페이지 자바스크립트와 같은 세계에서 실행) ──────────
function ytMain() {
  if (window.__isleYT) return; window.__isleYT = 1;
  const KEYS = ["adPlacements", "playerAds", "adSlots", "adBreakHeartbeatParams"];
  const strip = (o, d = 0) => {
    if (!o || typeof o !== "object" || d > 4) return o;
    for (const k of KEYS) if (k in o) { try { delete o[k]; } catch {} }
    if (o.playerResponse) strip(o.playerResponse, d + 1);
    if (o.response) strip(o.response, d + 1);
    if (Array.isArray(o)) o.forEach((x) => strip(x, d + 1));
    return o;
  };
  const pj = JSON.parse;
  JSON.parse = function (t, r) { const v = pj.call(this, t, r); try { strip(v); } catch {} return v; };
  const rj = Response.prototype.json;
  Response.prototype.json = async function () { const v = await rj.call(this); try { if (this.url && this.url.indexOf("/youtubei/v1/") >= 0) strip(v); } catch {} return v; };
  let ipr;
  try { Object.defineProperty(window, "ytInitialPlayerResponse", { configurable: true, get() { return ipr; }, set(v) { ipr = strip(v); } }); } catch {}

  let mutedByUs = false, prevRate = 1;
  const SKIP = ".ytp-skip-ad-button,.ytp-ad-skip-button,.ytp-ad-skip-button-modern,.ytp-ad-skip-button-container button,.ytp-ad-overlay-close-button";
  const tick = () => {
    const p = document.querySelector(".html5-video-player");
    const v = document.querySelector("video.html5-main-video") || document.querySelector("#movie_player video");
    const ad = p && p.classList.contains("ad-showing");
    if (ad && v) {
      if (!mutedByUs) { mutedByUs = true; prevRate = v.playbackRate > 2 ? 1 : v.playbackRate; v.dataset.isleWasMuted = v.muted ? "1" : "0"; }
      v.muted = true; v.playbackRate = 16;
      if (isFinite(v.duration) && v.duration > 0 && v.currentTime < v.duration - 0.1) { try { v.currentTime = v.duration; } catch {} }
    } else if (mutedByUs && v) {
      mutedByUs = false; v.playbackRate = prevRate; if (v.dataset.isleWasMuted !== "1") v.muted = false;
    }
    document.querySelectorAll(SKIP).forEach((b) => { try { b.click(); } catch {} });
    // 광고 차단 경고창 제거 + 영상 이어 재생
    const warn = document.querySelector("ytd-enforcement-message-view-model, tp-yt-paper-dialog ytd-enforcement-message-view-model");
    if (warn) {
      const dlg = warn.closest("tp-yt-paper-dialog") || warn;
      dlg.remove(); document.querySelectorAll("tp-yt-iron-overlay-backdrop").forEach((e) => e.remove());
      if (v && v.paused && !v.ended) v.play().catch(() => {});
    }
  };
  setInterval(tick, 250);
  const css = document.createElement("style");
  css.textContent = "#masthead-ad,#player-ads,ytd-ad-slot-renderer,ytd-in-feed-ad-layout-renderer,ytd-banner-promo-renderer,ytd-statement-banner-renderer,ytd-companion-slot-renderer,ytd-display-ad-renderer,ytd-promoted-sparkles-web-renderer,ytd-promoted-video-renderer,ytd-primetime-promo-renderer,.ytp-ad-overlay-container,.ytp-ad-module,.ytp-ad-image-overlay,ytd-merch-shelf-renderer,#shorts-inner-container ytd-ad-slot-renderer{display:none!important}";
  (document.head || document.documentElement).append(css);
}

// ── 치지직: 가장 높은 화질(1080p 등)로 고정 ───────────────────
function chzzkMain() {
  let busyUntil = 0, doneFor = "";
  const q = (s, r = document) => r.querySelector(s);
  const qa = (s, r = document) => [...r.querySelectorAll(s)];
  const click = (el) => el && el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
  const num = (t) => { const m = /(\d{3,4})\s*p/i.exec(t || ""); return m ? Number(m[1]) : 0; };
  const style = document.createElement("style");
  style.textContent = "html.isle-q [class*='pzp-setting'],html.isle-q [class*='pzp-pc-setting'],html.isle-q [class*='setting-panel']{opacity:0!important;pointer-events:none!important}";
  (document.head || document.documentElement).append(style);
  async function best() {
    const v = q("video"); if (!v || !v.videoWidth) return;
    const key = location.pathname + "|" + (v.currentSrc || "").slice(0, 60);
    if (doneFor === key || Date.now() < busyUntil) return;
    busyUntil = Date.now() + 4000;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    try {
      document.documentElement.classList.add("isle-q");
      const btn = q("button[class*='pzp-setting-button']") || q("[class*='pzp-pc-setting-button'],[class*='pzp-setting-button'],button[class*='setting']");
      if (!btn) return;
      click(btn); await sleep(250);
      const intro = q("div[class*='pzp-pc-setting-intro-quality']") || qa("[class*='setting-intro'],[class*='pzp-pc-setting-intro'] , li, button, div").find((e) => /^\s*화질/.test(e.textContent || "") && e.children.length < 4 && e.offsetParent !== null);
      if (!intro) { click(btn); return; }
      click(intro); await sleep(250);
      const items = qa("[class*='quality-item'],[class*='pzp-pc-setting-quality-pane'] li,[class*='quality'] li,[class*='quality'] button").filter((e) => num(e.textContent) > 0);
      if (!items.length) { click(btn); return; }
      const top = items.sort((a, b) => num(b.textContent) - num(a.textContent))[0];
      const on = /checked|selected|active/i.test(top.className) || top.getAttribute("aria-checked") === "true";
      if (!on) { click(top); try { top.focus(); top.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter", code: "Enter", keyCode: 13, which: 13 })); } catch {} }
      await sleep(200); click(btn); doneFor = key;
    } finally { setTimeout(() => document.documentElement.classList.remove("isle-q"), 400); }
  }
  // 광고: 건너뛰기 버튼이 뜨면 바로 누르고, '광고 차단' 안내 창은 닫는다
  function adStuff() {
    const skip = qa("button, div[role='button'], [class*='skip']").find((b) => b.offsetParent && /^(광고\s*)?(건너뛰기|스킵|skip)/i.test((b.textContent || "").trim()) && (b.textContent || "").length < 24);
    if (skip) click(skip);
    for (const d of qa("[role='dialog'],[role='alertdialog'],[class*='popup'],[class*='modal'],[class*='layer']")) {
      const t = d.textContent || ""; if (t.length > 500 || !d.offsetParent) continue;
      // '고화질 시청을 위해 확장 프로그램 설치' 안내 → 설치 버튼은 누르지 않고 '설치없이 일반 화질 시청'만 누른다 (창을 지우면 영상이 같이 사라진다)
      if (/고화질/.test(t) && /확장\s*프로그램|그리드/.test(t)) { const b = qa("button", d).find((x) => /설치\s*없이/.test(x.textContent || "")); if (b) click(b); continue; }
      if (/광고\s*차단|애드\s*블록|adblock/i.test(t)) { const ok = qa("button", d).find((x) => /확인|닫기|계속|다음에|close|ok/i.test(x.textContent || "")); if (ok) click(ok); }
    }
  }
  document.addEventListener("click", (e) => { const a = e.target && e.target.closest && e.target.closest("a[href^='naverliveconnector']"); if (a) { e.preventDefault(); e.stopPropagation(); } }, true);
  setInterval(() => { try { adStuff(); } catch {} }, 700);
  setInterval(() => { try { void best(); } catch {} }, 2500);
}

// 치지직: 광고 차단 감지 표시(dab)를 끄고, Windows 에서 1080p 를 막는 '프로그램 설치' 안내를 피하려고 macOS 인 척 한다
function chzzkEarly() {
  const D = (window.__isleChz = { master: 0, dab: 0, pick: "" });
  // 라이브 HLS 마스터 목록에서 가장 높은 화질 하나만 남긴다 (화질 메뉴·'설치' 안내와 상관없이 항상 최고 화질)
  const isMaster = (url, t) => /\.m3u8(\?|$)/.test(url || "") && typeof t === "string" && t.startsWith("#EXTM3U") && t.includes("#EXT-X-STREAM-INF");
  const rewriteMaster = (t) => {
    try {
      const L = t.split(/\r?\n/), head = [], vars = [];
      for (let i = 0; i < L.length; i++) {
        if (L[i].startsWith("#EXT-X-STREAM-INF")) { const u = L[i + 1]; if (u && !u.startsWith("#")) { vars.push({ inf: L[i], uri: u }); i++; } continue; }
        if (L[i] !== "") head.push(L[i]);
      }
      if (vars.length < 2) return t;
      const num = (v, k) => { const m = new RegExp(k + "=([\\d.]+)").exec(v.inf); return m ? parseFloat(m[1]) : 0; };
      const px = (v) => { const m = /RESOLUTION=(\d+)x(\d+)/.exec(v.inf); return m ? m[1] * m[2] : 0; };
      let pool = vars.filter((v) => px(v) > 0); if (!pool.length) pool = vars;
      pool.sort((a, b) => px(b) - px(a) || num(b, "BANDWIDTH") - num(a, "BANDWIDTH") || num(b, "FRAME-RATE") - num(a, "FRAME-RATE"));
      const top = pool[0]; D.master++; D.pick = (/RESOLUTION=(\d+x\d+)/.exec(top.inf) || [0, "?"])[1];
      return head.concat([top.inf, top.uri]).join("\n") + "\n";
    } catch { return t; }
  };
  const fixJson = (url, text) => {
    if (isMaster(url, text)) return rewriteMaster(text);
    if (!/live-detail|\/videos\/\d+/.test(url)) return text;
    try { const d = JSON.parse(text); if (d && d.content && typeof d.content === "object") { if (d.content.dab) D.dab++; d.content.dab = false; return JSON.stringify(d); } } catch {}
    return text;
  };
  // 광고 차단 감지 표시(dab)가 어디서 파싱되든 꺼 둔다
  const jp = JSON.parse;
  JSON.parse = function (...a) { const r = jp.apply(this, a); try { if (r && typeof r === "object") { if (r.dab === true) { r.dab = false; D.dab++; } if (r.content && typeof r.content === "object" && r.content.dab === true) { r.content.dab = false; D.dab++; } } } catch {} return r; };
  const of = window.fetch;
  window.fetch = async function (...a) {
    const r = await of.apply(this, a);
    try {
      const url = (typeof a[0] === "string" ? a[0] : a[0] && a[0].url) || "";
      if (/live-detail|\/videos\/\d+|\.m3u8/.test(url)) { const t = await r.clone().text(), nt = fixJson(url, t); if (nt !== t) return new Response(nt, { status: r.status, statusText: r.statusText, headers: r.headers }); }
    } catch {}
    return r;
  };
  for (const prop of ["responseText", "response"]) {
    const d = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, prop);
    if (!d || !d.get) continue;
    Object.defineProperty(XMLHttpRequest.prototype, prop, { configurable: true, get() { const v = d.get.call(this); return typeof v === "string" ? fixJson(this.responseURL || "", v) : v; } });
  }
  const cr = (/Chrome\/([\d.]+)/.exec(navigator.userAgent) || [0, "130.0.0.0"])[1], cm = +cr.split(".")[0], om = Math.max(100, cm - 15);
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + cr + " Safari/537.36 OPR/" + om + ".0.0.0";
  const def = (o, k, v) => { try { Object.defineProperty(o, k, { get: () => v, configurable: true }); } catch {} };
  def(Navigator.prototype, "userAgent", UA); def(Navigator.prototype, "appVersion", UA.replace("Mozilla/", "")); def(Navigator.prototype, "platform", "Win32"); def(Navigator.prototype, "vendor", "Google Inc.");
  try {
    const uad = navigator.userAgentData;
    if (uad) {
      const proto = Object.getPrototypeOf(uad), brands = [{ brand: "Chromium", version: String(cm) }, { brand: "Not.A/Brand", version: "24" }, { brand: "Opera", version: String(om) }];
      def(proto, "brands", brands); def(proto, "platform", "Windows");
      const gh = proto.getHighEntropyValues;
      proto.getHighEntropyValues = function (h) { return gh.call(this, h).then((r) => ({ ...r, brands, fullVersionList: brands.map((x) => ({ brand: x.brand, version: x.version + ".0.0.0" })), platform: "Windows" })); };
    }
  } catch {}
}

// 유튜브가 오래 틀어 두면 저절로 멈추는 것을 막는다. 음악 탭은 화면에 없어도 바로 재생되게 한다
function ytKeep(music) {
  if (window.__isleKeep) return; window.__isleKeep = 1;
  if (music) {
    try { Object.defineProperty(document, "visibilityState", { get: () => "visible", configurable: true }); Object.defineProperty(document, "hidden", { get: () => false, configurable: true }); document.hasFocus = () => true; } catch {}
    for (const k of ["visibilitychange", "webkitvisibilitychange"]) document.addEventListener(k, (e) => e.stopImmediatePropagation(), true);
  }
  let input = 0, asked = null, paused = 0;
  for (const k of ["pointerdown", "keydown"]) addEventListener(k, (e) => { if (e.isTrusted) input = Date.now(); }, true);
  document.addEventListener("pause", (e) => { if (e.target.tagName !== "VIDEO" || e.target.ended) return; paused = Date.now(); window.__isleUserPause = Date.now() - input < 1000 ? 1 : 0; }, true);
  document.addEventListener("play", () => { window.__isleUserPause = 0; }, true);
  setInterval(() => {
    const v = document.querySelector("video.html5-main-video") || document.querySelector("video"); if (!v) return;
    if (!v.paused && "_lact" in window) window._lact = Date.now();
    // '계속 시청하시겠습니까?' — 다른 확인 창(삭제 등)을 대신 누르지 않도록, 한동안 아무것도 누르지 않았는데 저절로 멈추며 뜬 창만 닫는다
    const d = document.querySelector("ytd-popup-container yt-confirm-dialog-renderer, ytmusic-you-there-renderer");
    const vis = d && d.getClientRects().length;
    if (!vis) { asked = null; return; }
    if (asked !== d) { asked = d; d.__isleAuto = Date.now() - input > 60000 && v.paused && !window.__isleUserPause && Date.now() - paused < 6000; }
    if (d.__isleAuto) { d.__isleAuto = 0; const b = d.querySelector("#confirm-button button, #confirm-button, button"); if (b) b.click(); setTimeout(() => { if (v.paused) v.play().catch(() => {}); }, 400); }
  }, 1000);
}
if (isYT) webFrame.executeJavaScript(`(${ytKeep.toString()})(${!!flags.music})`).catch(() => {});
if (isYT && flags.ytAdskip) {
  webFrame.executeJavaScript(`(${ytMain.toString()})()`).catch(() => {});
}
if (isChzzk && flags.chzzkMax) {
  webFrame.executeJavaScript(`(${chzzkEarly.toString()})()`).catch(() => {});
  // crackle (MPL-2.0, FilteringDev) — 치지직 광고 응답을 광고 없는 응답으로 바꿔 준다
  try { const src = ipcRenderer.sendSync("crackle:get"); if (src) webFrame.executeJavaScript(`(function(unsafeWindow){${src}\n})(window)`).catch(() => {}); } catch {}
  window.addEventListener("DOMContentLoaded", () => { try { chzzkMain(); } catch {} });
  // 진단: 최고화질 고정·광고감지 해제가 실제로 몇 번 동작했는지 userData/chzzk.log 에 남긴다
  let lastD = "";
  setInterval(() => { webFrame.executeJavaScript("JSON.stringify(window.__isleChz||{})").then((j) => { if (j !== lastD && window === window.top) { lastD = j; ipcRenderer.send("chz:log", location.pathname.slice(0, 60) + " " + j); } }).catch(() => {}); }, 8000);
}

// ── 스텔라이브 팬 화면에서만 열어 주는 API ──
try {
  if (isShell("stellive.html")) {
    const { contextBridge } = require("electron");
    contextBridge.exposeInMainWorld("isleSt", { tr: (s) => (TR ? TR.tr(String(s)) : s),
      openSettings: () => ipcRenderer.invoke("settings:open", "s-stel"),
      sub: () => ipcRenderer.sendSync("st:sub"), on: (ch, cb) => ipcRenderer.on(ch, (_e, d) => cb(d)),
      refresh: () => ipcRenderer.invoke("st:refresh"), fav: (n) => ipcRenderer.invoke("st:fav", n), notify: (o) => ipcRenderer.invoke("st:notify", o), set: (o) => ipcRenderer.invoke("st:set", o), open: (u) => ipcRenderer.invoke("st:open", u),
    });
  }
} catch {}

// ── 새 탭 화면: 스텔라이브 방송·새 영상 카드용 ──
try {
  if (isExtPage("newtab.html") || isShell("newtab.html")) {
    const { contextBridge } = require("electron");
    contextBridge.exposeInMainWorld("isleHome", { sys: () => ipcRenderer.invoke("home:sys"), openSettings: (s) => ipcRenderer.invoke("settings:open", s), get: () => ipcRenderer.invoke("st:home"), open: (u) => ipcRenderer.invoke("st:open", u), wx: () => ipcRenderer.invoke("home:wx") });
  }
} catch {}

// ── 섬 뮤직(음악 탭 · 미니 플레이어)에서만 플레이어 API 를 열어 준다 ──
try {
  if (isShell("music.html") || isShell("mini.html")) {
    const { contextBridge } = require("electron");
    contextBridge.exposeInMainWorld("isleMu", {
      sub: () => ipcRenderer.sendSync("mu:sub"), anim: () => { try { return ipcRenderer.sendSync("flags").animMusic !== false; } catch { return true; } },
      on: (ch, cb) => ipcRenderer.on(ch, (_e, d) => cb(d)),
      cmd: (c) => ipcRenderer.invoke("mu:cmd", c), lib: (op, a) => ipcRenderer.invoke("mu:lib", op, a),
      addUrl: (id, url) => ipcRenderer.invoke("mu:addUrl", id, url), video: (on, r) => ipcRenderer.invoke("mu:video", on, r), mix: (v, f) => ipcRenderer.invoke("mu:mix", v, f), ytMore: (k, a) => ipcRenderer.invoke("mu:ytMore", k, a), yt: (k, a, f) => ipcRenderer.invoke("mu:yt", k, a, f), ytLogin: () => ipcRenderer.invoke("mu:ytLogin"), importPl: (u, n) => ipcRenderer.invoke("mu:importPl", u, n), snap: () => ipcRenderer.invoke("mu:snap"), lyricsSearch: (q) => ipcRenderer.invoke("mu:lyricsSearch", q), lyricsPick: (v, it) => ipcRenderer.invoke("mu:lyricsPick", v, it), meta: (u) => ipcRenderer.invoke("mu:meta", u),
    });
  }
} catch {}

// ── 섬 브라우저 설정 페이지에서만 설정 API를 열어 준다 ──
try {
  if (isShell("settings.html")) {
    const { contextBridge } = require("electron");
    const inv = (c, ...a) => ipcRenderer.invoke(c, ...a);
    contextBridge.exposeInMainWorld("isleSet", {
      get: () => inv("settings:get"), set: (p) => inv("settings:set", p), info: () => inv("app:info"),
      clearData: () => inv("data:clear"), resetBlocked: () => inv("blocked:reset"), newTab: () => inv("tab:new"), relaunch: () => inv("app:relaunch"),
      defaultSet: () => inv("default:set"), iconGet: () => inv("icon:get"), iconPick: () => inv("icon:pick"), iconReset: () => inv("icon:reset"),
      edition: flags.edition || "full", stPrefs: () => inv("st:prefs"), stSet: (o) => inv("st:set", o), stNotify: (on) => inv("st:notify", on), stOpen: () => inv("st:openTab"),
      permsGet: () => inv("perms:get"), permsClear: (k) => inv("perms:clear", k), extGet: (k) => inv("isle:extGet", k), extSet: (k, v) => inv("isle:extSet", k, v), extWall: (d) => inv("isle:extWall", d), extWallHas: () => inv("isle:extWallHas"), wx: () => inv("home:wx"), fxToggle: () => inv("home:fx"), wxCity: (n) => inv("home:wxCity", n), wxLoc: () => inv("home:wxLoc"),
      layoutSet: (m) => inv("layout:set", m), layoutSide: (s) => inv("layout:side", s), profList: () => inv("prof:list"), profSwitch: (id) => inv("prof:switch", id), profAdd: (n) => inv("prof:add", n), profEdit: (id, n, col) => inv("prof:edit", id, n, col), profRemove: (id) => inv("prof:remove", id), profAvatar: (id, url) => inv("prof:avatar", id, url), welcomeOpen: () => inv("welcome:open"),
      extList: () => inv("ext:list"), extDir: () => inv("ext:pickDir"), extFile: () => inv("ext:pickFile"), extStore: (t) => inv("ext:store", t), extRemove: (id) => inv("ext:remove", id),
    });
  }
} catch {}

// Ctrl+휠로 사이트 크기 조절 (사이트마다 기억)
try { addEventListener("wheel", (e) => { if (e.ctrlKey) { e.preventDefault(); ipcRenderer.send("zoom:wheel", e.deltaY); } }, { passive: false, capture: true }); } catch {}
