"use strict";
// 웹페이지마다 맨 먼저 실행: 유튜브 광고 제거 · 치지직 최고 화질 고정
const { webFrame, ipcRenderer } = require("electron");
const host = location.hostname;
const isYT = /(^|\.)youtube\.com$/.test(host) || /(^|\.)youtube-nocookie\.com$/.test(host);
const isChzzk = /(^|\.)chzzk\.naver\.com$/.test(host);
let flags = { chzzkMax: true };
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
if (["settings", "stellive", "music", "mini", "newtab"].some((f) => isShell(f + ".html")) || isExtPage("newtab.html")) try { const L = ipcRenderer.sendSync("i18n"); if (L && L.data) (TR = isleI18n(L.lang, L.data)).watch(document, "#sRow .t,.oc .ti,.it b.t,div.ti,.ut"); } catch (e) { console.error("[i18n]", e.message); }

// ── 치지직: 실시간 따라잡기 ────────────────────────────────────
// 영상이 채팅보다 뒤처지면(버퍼가 쌓이면) 티가 안 나는 배속으로 따라잡고, 아주 많이 밀리면 실시간 근처로 옮긴다
// gap: 지금 받고 있는 조각이 방송의 맨 끝보다 몇 초 앞선(옛날) 것인지. 영상 목록에서 잰다(liveGap). 모르면 -1
function liveKeep() {
  const S = { hist: [], hold: false, ours: false, margin: 4, boostAt: 0, jumpAt: 0, step: 0, lag: 0, ahead: 0, ask: "" };
  S.reset = () => { S.hist = []; S.hold = false; S.ours = false; S.margin = 4; S.step = 0; S.jumpAt = 0; S.ask = ""; };
  S.stall = (now) => { if (S.ours || now - S.boostAt < 10000) S.margin = Math.min(12, S.margin + 2); }; // 따라잡다가 끊기면 여유를 더 둔다
  S.userBack = () => { S.hold = true; }; // 직접 뒤로 돌려 보는 중에는 건드리지 않는다
  S.tick = (v, now, gap = -1) => {
    S.ask = "";
    const off = () => { if (S.ours) { S.ours = false; if (v.playbackRate > 1 && v.playbackRate < 1.3) v.playbackRate = 1; } };
    if (!v || v.paused || v.seeking || v.readyState < 2 || !v.seekable.length || !v.buffered.length) { if (v) off(); S.hist = []; return; }
    const t = v.currentTime, end = v.seekable.end(v.seekable.length - 1); let be = t;
    for (let i = 0; i < v.buffered.length; i++) if (v.buffered.start(i) <= t + 0.3 && v.buffered.end(i) > be) be = v.buffered.end(i);
    const near = end - t; S.ahead = be - t; S.lag = near - S.ahead < 1.5 && gap > 3 ? S.ahead + gap : near; // 움직일 수 있는 끝이 받아 둔 끝과 같으면 진짜 끝을 모르는 것이라 gap 을 더한다
    S.hist.push({ now, end, ahead: S.ahead, lag: S.lag }); while (S.hist.length && now - S.hist[0].now > 10000) S.hist.shift();
    const h = S.hist, span = now - h[0].now; if (span < 7000 || !Number.isFinite(end)) return;
    if (gap < 0 && end - h[0].end < span / 1000 * 0.4) return off(); // 끝이 늘어나지 않으면 실시간 방송이 아니다 (광고 · 다시보기)
    if (S.hold) { if (S.lag < S.margin + 3) S.hold = false; else return off(); }
    if (!S.ours && v.playbackRate !== 1) return; // 직접 고른 배속
    const low = Math.min(...h.map((x) => x.ahead)), lag = Math.min(...h.map((x) => x.lag)); // 최근 10초 동안 줄곧 밀려 있었는지
    if (lag < 10) S.step = 0;
    if (lag > 15 && now - S.jumpAt > (S.step < 3 ? 12000 : 600000)) { // 많이 밀렸다: ① 실시간 근처로 옮기기 ② '실시간' 단추 ③ 방송 다시 열기
      S.jumpAt = now; off(); S.hist = []; S.step = Math.min(3, S.step + 1);
      if (S.step === 1 && near > S.margin + 6) { v.currentTime = Math.max(t, end - S.margin - 3); return; }
      if (S.step < 2) S.step = 2;
      S.ask = S.step === 2 ? "live" : lag > 30 ? "reload" : ""; return;
    }
    if (!S.ours && low > S.margin + 1 && S.lag > S.margin + 2) { S.ours = true; S.boostAt = now; v.playbackRate = S.lag > 12 ? 1.2 : 1.1; }
    else if (S.ours && (S.ahead < S.margin || low < S.margin - 1.5)) { S.boostAt = now; off(); S.hist = []; }
  };
  return S;
}
// ── 치지직: 가장 높은 화질(1080p 등)로 고정 ───────────────────
// 화질은 영상 목록(chzzkEarly · lib/chzq.js)에서 이미 고른다. 그것이 듣지 않았을 때만 설정 메뉴를 대신 누르고, 방송마다 두 번까지만 해 본다
function chzzkMain() {
  let busy = false, tries = 0, nextAt = 0, page = "", done = false, input = 0;
  for (const k of ["pointerdown", "keydown", "wheel"]) addEventListener(k, (e) => { if (e.isTrusted) input = Date.now(); }, { capture: true, passive: true });
  const q = (s, r = document) => r.querySelector(s);
  const qa = (s, r = document) => [...r.querySelectorAll(s)];
  const click = (el) => el && el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
  const num = (t) => { const m = /(\d{3,4})\s*p/i.exec(t || ""); return m ? Number(m[1]) : 0; };
  const typing = () => { const a = document.activeElement; return !!a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName)); };
  const style = document.createElement("style");
  style.textContent = "html.isle-q [class*='pzp-setting'],html.isle-q [class*='pzp-pc-setting']{opacity:0!important}";
  (document.head || document.documentElement).append(style);
  async function best() {
    if (page !== location.pathname) { page = location.pathname; tries = 0; done = false; nextAt = Date.now() + 4000; }
    const v = q("video"); if (done || busy || tries >= 2 || Date.now() < nextAt || !v || !v.videoWidth) return;
    if (v.videoHeight >= 1080 || document.documentElement.hasAttribute("data-isle-chz")) { done = true; return; } // 이미 가장 높은 화질
    if (typing() || Date.now() - input < 3000) return; // 채팅을 쓰거나 무언가 누르는 중에는 끼어들지 않는다
    busy = true; tries++; nextAt = Date.now() + 8000;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), had = document.activeElement;
    let btn = null, open = false;
    try {
      btn = q("button[class*='pzp-setting-button'],button[class*='pzp-pc-setting-button'],[class*='pzp-pc-setting-button'],[class*='pzp-setting-button']"); if (!btn) return;
      document.documentElement.classList.add("isle-q");
      click(btn); open = true; await sleep(250);
      const intro = q("[class*='pzp-pc-setting-intro-quality'],[class*='pzp-setting-intro-quality']"); if (!intro) return;
      click(intro); await sleep(250);
      const items = qa("[class*='pzp'][class*='quality-item'],[class*='pzp-pc-setting-quality-pane'] li").filter((e) => num(e.textContent) > 0); if (!items.length) return;
      const top = items.sort((a, b) => num(b.textContent) - num(a.textContent))[0];
      if (!(/checked|selected|active/i.test(top.className) || top.getAttribute("aria-checked") === "true")) { click(top); top.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter", code: "Enter", keyCode: 13, which: 13 })); }
      done = true; await sleep(200);
    } finally {
      if (open && btn && btn.isConnected) click(btn);
      if (had && had !== document.body && had.isConnected && document.activeElement !== had) try { had.focus({ preventScroll: true }); } catch {}
      busy = false; setTimeout(() => document.documentElement.classList.remove("isle-q"), 300);
    }
  }
  // 광고: 건너뛰기 버튼이 뜨면 바로 누르고, '광고 차단' 안내 창은 닫는다
  const CHAT = "[class*='chatting'],[class*='chat_'],aside"; // 채팅 칸은 읽지도 누르지도 않는다
  function adStuff() {
    const skip = qa("button, div[role='button'], [class*='skip']").find((b) => { const t = b.childElementCount > 6 ? "" : (b.textContent || "").trim(); return t.length < 24 && /^(광고\s*)?(건너뛰기|스킵|skip)/i.test(t) && !b.closest(CHAT) && b.offsetParent; });
    if (skip) click(skip);
    for (const d of qa("[role='dialog'],[role='alertdialog'],[class*='popup'],[class*='modal'],[class*='layer']")) {
      if (d.closest(CHAT) || d.querySelector(CHAT + ",textarea,[contenteditable='true']")) continue;
      const t = d.textContent || ""; if (!t || t.length > 500 || !/고화질|광고\s*차단|애드\s*블록|adblock/i.test(t) || !d.offsetParent) continue;
      // '고화질 시청을 위해 확장 프로그램 설치' 안내 → 설치 버튼은 누르지 않고 '설치없이 일반 화질 시청'만 누른다 (창을 지우면 영상이 같이 사라진다)
      if (/고화질/.test(t) && /확장\s*프로그램|그리드/.test(t)) { const b = qa("button", d).find((x) => /설치\s*없이/.test(x.textContent || "")); if (b) click(b); continue; }
      if (/광고\s*차단|애드\s*블록|adblock/i.test(t)) { const ok = qa("button", d).find((x) => /^(확인|닫기|계속|다음에|close|ok)/i.test((x.textContent || "").trim())); if (ok) click(ok); }
    }
  }
  document.addEventListener("click", (e) => { const a = e.target && e.target.closest && e.target.closest("a[href^='naverliveconnector']"); if (a) { e.preventDefault(); e.stopPropagation(); } }, true);
  setInterval(() => { try { if (Date.now() - input > 800) adStuff(); } catch {} }, 1500);
  setInterval(() => { best().catch(() => {}); }, 2500);
  // 실시간 따라잡기 — 생방송 화면에서만
  const K = liveKeep(); let seen = null, path = "", n = 0;
  // 직접 뒤로 돌렸을 때만 쉰다: 재생 막대를 누르거나 방향키를 쓴 뒤, 실제로 3초 넘게 뒤로 갔을 때. 플레이어가 스스로 위치를 맞추는 것이나 멈췄다 다시 튼 것은 해당하지 않는다
  let slow = 0; try { new PerformanceObserver((l) => { for (const x of l.getEntries()) slow += x.duration; }).observe({ entryTypes: ["longtask"] }); } catch {}
  let seekIn = 0, lastT = 0;
  addEventListener("pointerdown", (e) => { if (e.isTrusted && e.target.closest && e.target.closest("[class*='pzp'] [class*='progress'],[class*='pzp'] [class*='slider'],[class*='pzp'] [class*='seek'],[class*='pzp'] [role='slider']") && !e.target.closest("[class*='volume']")) seekIn = Date.now(); }, true);
  addEventListener("pointerup", (e) => { if (e.isTrusted && Date.now() - seekIn < 15000 && seekIn) seekIn = Date.now(); }, true);
  addEventListener("keydown", (e) => { if (e.isTrusted && !typing() && /^(ArrowLeft|KeyJ)$/.test(e.code)) seekIn = Date.now(); }, true);
  const big = () => qa("video").sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0] || null;
  document.addEventListener("seeking", (e) => { if (e.target === seen && Date.now() - seekIn < 1500 && e.target.currentTime < lastT - 3) K.userBack(); }, true);
  // gap: 받고 있는 조각이 방송 끝보다 몇 초 앞선 것인지 · age: 영상 목록 자체가 지금보다 몇 초 늦은지 (liveGap 이 적어 둠)
  let late = 0;
  const live = () => { const g = (document.documentElement.getAttribute("data-isle-live") || "").split("|"), ok = Date.now() - Number(g[2]) < 15000, f = (x) => (ok && x !== "" && Number.isFinite(Number(x)) ? Number(x) : null); return { gap: f(g[0]), age: f(g[1]) }; };
  function reloadOnce(sec) { // 목록이 계속 낡아 있으면 방송을 한 번만 다시 연다. 다시 열어도 그대로면(PC 시계가 다를 때 등) 더 하지 않는다
    const k = "isle-chz-re:" + location.pathname; let o = null; try { o = JSON.parse(sessionStorage.getItem(k)); } catch {}
    if (o && (sec > o.sec * 0.5 || Date.now() - o.at < 600000)) return;
    const a = document.activeElement; if (Date.now() - input < 10000 || a && typing() && (a.value || a.textContent || "").trim()) return;
    sessionStorage.setItem(k, JSON.stringify({ sec, at: Date.now() })); ipcRenderer.send("chz:log", `목록이 ${sec.toFixed(0)}초 늦어 다시 엶`); location.reload();
  }
  document.addEventListener("waiting", (e) => { if (e.target === seen) K.stall(Date.now()); }, true);
  setInterval(() => {
    try {
      if (!/^\/live\//.test(location.pathname)) return;
      const v = big(); if (v !== seen || path !== location.pathname) { K.reset(); seen = v; path = location.pathname; }
      const L = live(), st = L.age; K.tick(v, Date.now(), L.gap ?? -1); if (v) lastT = v.currentTime;
      if (K.ask) {
        const was = K.ask, b = was === "live" && qa("[class*='pzp'] button,button[class*='pzp']").find((x) => /실시간|^live$/i.test((x.textContent || "").trim() || x.getAttribute("aria-label") || ""));
        ipcRenderer.send("chz:log", `밀림 ${K.lag.toFixed(0)}초 → ${was === "live" ? (b ? "실시간 단추 누름" : "실시간 단추 없음") : "다시 열기"}`);
        if (b) click(b); else if (was === "reload") reloadOnce(K.lag);
      }
      late = v && !v.paused && !K.hold && st !== null && st > 45 ? late + 1 : 0; if (late > 20) { late = 0; reloadOnce(st); }
      if (++n % 30 === 0 && v) {
        const p = v.getVideoPlaybackQuality();
        ipcRenderer.send("chz:log", `지연 ${K.lag.toFixed(1)}초 · 버퍼 ${K.ahead.toFixed(1)}초 · ${v.videoHeight}p · 배속 ${v.playbackRate} · 여유 ${K.margin}${K.hold ? " · 되감기" : ""} · 받는 조각 ${L.gap === null ? "?" : L.gap.toFixed(1) + "초 전"} · 목록 ${st === null ? "?" : st.toFixed(1) + "초 전"} · 길이 ${Number.isFinite(v.duration) ? v.duration.toFixed(0) : "무한"} · 놓친 장면 ${p.droppedVideoFrames}/${p.totalVideoFrames} · 버벅임 ${Math.round(slow)}ms`); slow = 0;
      }
    } catch {}
  }, 1000);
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
      const top = pool[0]; D.master++; try { document.documentElement.setAttribute("data-isle-chz", "1"); } catch {} D.pick = (/RESOLUTION=(\d+x\d+)/.exec(top.inf) || [0, "?"])[1];
      return head.concat([top.inf, top.uri]).join("\n") + "\n";
    } catch { return t; }
  };
  const LG = liveGap();
  const fixJson = (url, text) => {
    if (typeof text === "string" && text.startsWith("#EXTM3U") && text.includes("#EXTINF")) { LG.list(url, text, Date.now()); return text; }
    if (isMaster(url, text)) return rewriteMaster(text);
    if (!/live-detail|\/videos\/\d+/.test(url)) return text;
    try { const d = JSON.parse(text); if (d && d.content && typeof d.content === "object") { if (d.content.dab) D.dab++; d.content.dab = false; return JSON.stringify(d); } } catch {}
    return text;
  };
  // 광고 차단 감지 표시(dab)가 어디서 파싱되든 꺼 둔다
  const jp = JSON.parse;
  JSON.parse = function (...a) { const r = jp.apply(this, a); try { if (r && typeof r === "object") { if (r.dab === true) { r.dab = false; D.dab++; } if (r.content && typeof r.content === "object" && r.content.dab === true) { r.content.dab = false; D.dab++; } } } catch {} return r; };
  const SEG = /\.(m4s|m4v|mp4|ts|cmfv)(\?|$)/i, seg = (u) => { try { u = String(u || ""); if (SEG.test(u)) LG.seg(u, Date.now()); } catch {} };
  const xo = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (m, u, ...a) { seg(u); return xo.call(this, m, u, ...a); };
  const of = window.fetch;
  window.fetch = async function (...a) {
    seg(typeof a[0] === "string" ? a[0] : a[0] && (a[0].url || a[0].href));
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

// 치지직: 영상 목록(조각들)을 기억해 두고, 플레이어가 실제로 받는 조각이 방송 맨 끝보다 얼마나 옛날 것인지 잰다
function liveGap() {
  const pos = new Map(); let edge = 0, last = "", age = "", got = -1, gotAt = 0;
  const show = (now) => { try { document.documentElement.setAttribute("data-isle-live", (got < 0 || now - gotAt > 8000 ? "" : Math.max(0, edge - got).toFixed(1)) + "|" + age + "|" + now); } catch {} };
  const key = (u, base) => { try { return new URL(u, base).pathname.split("/").pop(); } catch { return u; } };
  const G = {
    list(url, text, now) {
      if (text === last) return; last = text;
      const seg = []; let dur = 0, parts = [], pdt = 0, pdtAt = -1;
      for (const l of text.split(/\r?\n/)) {
        if (l.startsWith("#EXTINF:")) dur = parseFloat(l.slice(8)) || 0;
        else if (l.startsWith("#EXT-X-PROGRAM-DATE-TIME:")) { const t = Date.parse(l.slice(25).trim()); if (t) { pdt = t; pdtAt = seg.length; } }
        else if (l.startsWith("#EXT-X-PART:")) { const d = /DURATION=([\d.]+)/.exec(l), u = /URI="([^"]+)"/.exec(l); if (d) parts.push({ d: +d[1], k: u ? key(u[1], url) : "" }); }
        else if (l && l[0] !== "#") { seg.push({ k: key(l, url), d: dur, parts }); parts = []; }
      }
      if (!seg.length && !parts.length) return;
      let base = null, sum = 0; for (const s of seg) { if (base === null && pos.has(s.k)) base = pos.get(s.k) - s.d - sum; sum += s.d; }
      if (base === null) { base = 0; if (pos.size) { pos.clear(); got = -1; } } // 겹치는 조각이 없으면 새 방송 목록으로 본다
      let t = base, after = 0;
      seg.forEach((s, i) => { let p = t; for (const x of s.parts) { p += x.d; if (x.k) pos.set(x.k, p); } t += s.d; pos.set(s.k, t); if (pdtAt >= 0 && i >= pdtAt) after += s.d; });
      for (const x of parts) { t += x.d; after += x.d; if (x.k) pos.set(x.k, t); }
      edge = t; age = pdt ? ((now - pdt) / 1000 - after).toFixed(1) : ""; while (pos.size > 4000) pos.delete(pos.keys().next().value); show(now);
    },
    seg(url, now) { const p = pos.get(key(url)); if (p === undefined) return; got = p; gotAt = now; show(now); },
  };
  return G;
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
// uBlock Origin 규칙: 이 사이트에 맞는 숨김 규칙과 처리 스크립트를 페이지보다 먼저 넣는다
if (/^https?:$/.test(location.protocol)) try {
  const U = ipcRenderer.sendSync("ubo", location.href);
  if (U) {
    // 스크립트마다 따로 감싸, 하나가 실패해도 나머지는 돌고 페이지에 이름을 남기지 않게 한다.
    // 원래 함수 묶음(safeSelf)은 uBlock Origin 처럼 하나를 같이 쓴다. 따로 두면 앞 스크립트가 바꾼 JSON · fetch 를 뒤 스크립트가 다시 불러 몇 겹씩 느려진다
    const INIT = "if (typeof scriptletGlobals === 'undefined') { var scriptletGlobals = {}; };";
    if (U.js.length) webFrame.executeJavaScript("(()=>{const scriptletGlobals={};let S;" + U.js.map((x) => `(()=>{try{if(typeof safeSelf==="function"){if(S)safeSelf.safe=S;else S=safeSelf();}${x.replace(INIT, "")}\n}catch{}})();`).join("\n") + "})();0").catch(() => {});
    if (U.css) webFrame.insertCSS(U.css, { cssOrigin: "user" });
    if (isYT) { // 유튜브가 '광고 차단' 안내로 재생을 막았는지 본다
      const t = setInterval(() => {
        const e = document.querySelector("ytd-enforcement-message-view-model, #player-error-message-container a[href*='answer/3037019']");
        // 화면이 비어 있는 채로 25초가 지나면(처리 스크립트가 유튜브와 안 맞을 때) 차단을 쉬고 다시 연다
        const app = document.querySelector("ytd-app"), empty = host === "www.youtube.com" && app && navigator.onLine && document.readyState === "complete" && performance.now() > 25000 && document.visibilityState === "visible" && !document.documentElement.hasAttribute("data-isle-music") && !document.querySelector("ytd-page-manager > *");
        if (e && e.getClientRects().length || empty) { clearInterval(t); ipcRenderer.send("yt:blocked"); }
      }, 1500);
    }
  }
} catch (e) { console.error("[ubo]", e.message); }
if (isChzzk && flags.chzzkMax) {
  webFrame.executeJavaScript(`(()=>{${liveGap.toString()};(${chzzkEarly.toString()})()})()`).catch(() => {});
  // crackle (MPL-2.0, FilteringDev) — 치지직 광고 응답을 광고 없는 응답으로 바꿔 준다
  try { const src = ipcRenderer.sendSync("crackle:get"); if (src) webFrame.executeJavaScript(`(function(unsafeWindow){${src}\n})(window)`).catch(() => {}); } catch {}
  window.addEventListener("DOMContentLoaded", () => { try { chzzkMain(); } catch {} });
  // 진단: 최고화질 고정·광고감지 해제가 실제로 몇 번 동작했는지 userData/chzzk.log 에 남긴다
  let lastD = "";
  setInterval(() => { webFrame.executeJavaScript("JSON.stringify(window.__isleChz||{})").then((j) => { if (j !== lastD && window === window.top) { lastD = j; ipcRenderer.send("chz:log", "상태 " + j); } }).catch(() => {}); }, 8000);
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
    contextBridge.exposeInMainWorld("isleHome", { sys: () => ipcRenderer.invoke("home:sys"), openSettings: (s) => ipcRenderer.invoke("settings:open", s), get: () => ipcRenderer.invoke("st:home"), open: (u) => ipcRenderer.invoke("st:open", u), wx: () => ipcRenderer.invoke("home:wx"), suggest: (q) => ipcRenderer.invoke("suggest", String(q)), selectTab: (id) => ipcRenderer.invoke("tab:select2", Number(id)), openPath: (p) => ipcRenderer.invoke("file:open", String(p)) });
    // 새 탭에 html · PDF 를 끌어다 놓으면 그 파일을 연다 (그림은 지금처럼 배경으로)
    addEventListener("drop", (e) => {
      const f = e.dataTransfer && e.dataTransfer.files[0]; if (!f || !/\.(x?html?|mhtml?|svg|pdf|txt|md|json|xml)$/i.test(f.name)) return;
      e.preventDefault(); e.stopImmediatePropagation(); if (document.body) document.body.classList.remove("dragging");
      const p = require("electron").webUtils.getPathForFile(f); if (p) ipcRenderer.invoke("file:open", p);
    }, true);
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
      defaultSet: () => inv("default:set"), chzLog: () => inv("chz:logOpen"), iconGet: () => inv("icon:get"), iconPick: () => inv("icon:pick"), iconReset: () => inv("icon:reset"),
      edition: flags.edition || "full", stPrefs: () => inv("st:prefs"), stSet: (o) => inv("st:set", o), stNotify: (on) => inv("st:notify", on), stOpen: () => inv("st:openTab"),
      permsGet: () => inv("perms:get"), permsClear: (k) => inv("perms:clear", k), extGet: (k) => inv("isle:extGet", k), extSet: (k, v) => inv("isle:extSet", k, v), extWall: (d) => inv("isle:extWall", d), extWallHas: () => inv("isle:extWallHas"), wx: () => inv("home:wx"), fxToggle: () => inv("home:fx"), wxCity: (n) => inv("home:wxCity", n), wxLoc: () => inv("home:wxLoc"),
      layoutSet: (m) => inv("layout:set", m), layoutSide: (s) => inv("layout:side", s), profList: () => inv("prof:list"), profSwitch: (id) => inv("prof:switch", id), profAdd: (n) => inv("prof:add", n), profEdit: (id, n, col) => inv("prof:edit", id, n, col), profRemove: (id) => inv("prof:remove", id), profAvatar: (id, url) => inv("prof:avatar", id, url), welcomeOpen: () => inv("welcome:open"),
      extList: () => inv("ext:list"), extDir: () => inv("ext:pickDir"), extFile: () => inv("ext:pickFile"), extStore: (t) => inv("ext:store", t), extRemove: (id) => inv("ext:remove", id),
    });
  }
} catch {}
