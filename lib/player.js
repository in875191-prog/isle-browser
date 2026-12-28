"use strict";
// 섬 뮤직 — 전용 음악 탭 · 미니 플레이어 · 보관함 · 미디어 키
const fs = require("fs"), path = require("path");
const { BrowserWindow, ipcMain, net, Notification, globalShortcut, screen, app } = require("electron");

const I18N = require("./i18n");
let C = null;                       // main.js 가 넘겨 주는 도구 모음
const subs = new Set();             // 상태를 받는 화면(음악 탭 · 미니 창)
let mini = null, timer = null, notified = "";
const P = { qv: 0, cur: null, playing: false, pos: 0, dur: 0, queue: [], idx: -1, shuffle: false, repeat: "off", vol: 1, lyrics: { key: "", lines: [], state: "none" } };
let lib = { liked: [], playlists: [], recent: [] };
const libFile = () => path.join(app.getPath("userData"), "library.json");
const loadLib = () => { try { lib = Object.assign(lib, JSON.parse(fs.readFileSync(libFile(), "utf8"))); } catch {} };
const saveLib = () => { try { fs.writeFileSync(libFile(), JSON.stringify(lib)); } catch {} };
const thumb = (vid) => `https://i.ytimg.com/vi/${vid}/mqdefault.jpg`;
const mtab = () => C.tabs().find((t) => t.music);
const mwc = () => { const t = mtab(); const wc = t && t.view && t.view.webContents; return wc && !wc.isDestroyed() && !wc.isCrashed() ? wc : null; };
// 페이지를 여는 중이거나 멎었을 때도 끝없이 기다리지 않는다 (기다리다 멎으면 다음 곡으로도 못 넘어간다)
const within = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => setTimeout(() => r(null), ms))]);
const run = (js) => { const wc = mwc(); if (!wc) return Promise.resolve(null); try { return within(wc.mainFrame.executeJavaScript(js), 3000); } catch { return Promise.resolve(null); } };
// 재생 지킴이: 사용자가 틀어 둔 곡이 저절로 멈추면 다시 잇는다. on = 사용자가 틀어 두었는가
const G = { on: false, vid: "", seen: false, at: 0, pos: 0, move: 0, nudge: 0, tries: 0, fails: 0, ad: 0, cmd: 0 };
let noteId = 0;
function note(text) { P.note = { id: ++noteId, text }; broadcast(); if (!subs.size && C.settings().muNotify !== false) { try { new Notification({ title: I18N.tr("섬 뮤직"), body: I18N.tr(text), silent: true }).show(); } catch {} } }

function send(ch, d) { for (const w of [...subs]) { if (w.isDestroyed()) subs.delete(w); else w.send(ch, d); } }
const pub = () => ({ cur: P.cur, playing: P.playing, pos: P.pos, dur: P.dur, shuffle: P.shuffle, repeat: P.repeat, vol: P.vol, qlen: P.queue.length, qidx: P.idx, qv: P.qv, note: P.note || null, auto: lib.auto !== false, liked: !!(P.cur && lib.liked.some((x) => x.vid === P.cur.vid)) });
const broadcast = () => send("mu:state", pub());

// ── 곡 이름 정리 · 가사 ──
function clean(title, artist) {
  let t = String(title || "").replace(/[\[(【].*?(official|mv|m\/v|audio|lyric|lyrics|video|live|ver\.?|visualizer|가사|뮤직비디오|공식).*?[\])】]/gi, "").replace(/\s{2,}/g, " ").trim();
  let a = String(artist || "").replace(/\s*-\s*Topic$/i, "").replace(/VEVO$/i, "").trim();
  const m = /^(.+?)\s+[-–—]\s+(.+)$/.exec(t);
  if (m) { a = m[1].trim(); t = m[2].trim(); }
  t = t.replace(/\s*(ft\.|feat\.).*$/i, "").trim();
  return { track: t, artist: a };
}
function parseLrc(lrc) {
  const out = [];
  for (const raw of String(lrc || "").split(/\r?\n/)) {
    const m = [...raw.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)]; const text = raw.replace(/\[[^\]]*\]/g, "").trim();
    if (!m.length || !text) continue;
    for (const x of m) out.push({ t: Number(x[1]) * 60 + Number(x[2]) + (x[3] ? Number("0." + x[3]) : 0), text });
  }
  return out.sort((a, b) => a.t - b.t);
}
const lget = async (u) => { try { const r = await net.fetch(u); return r.ok ? await r.json() : null; } catch { return null; } };
const LRC = "https://lrclib.net/api/";
function variants(title, artist) {
  const out = [], push = (t, a) => { t = String(t || "").replace(/\s+/g, " ").trim(); a = String(a || "").trim(); if (t.length > 1 && !out.some((o) => o.t === t && o.a === a)) out.push({ t, a }); };
  const c = clean(title, artist); push(c.track, c.artist); push(c.track, "");
  const raw = String(title || "");
  const before = raw.replace(/[\[(【「『].*$/, "").replace(/\s*[\/|].*$/, "").trim();           // 괄호·슬래시 앞 = 곡 이름일 때가 많다
  push(before, c.artist); push(before, "");
  for (const m of raw.matchAll(/[\[(【「『]\s*([^\])】」』]+?)\s*[\])】」』]/g)) { push(m[1].replace(/\s*[\/|]\s*/g, " "), ""); const inner = m[1].split(/\s*[\/|]\s*/)[0]; if (!/official|mv|lyric|live|cover|가사|ver/i.test(inner)) push(inner, ""); }
  for (const seg of raw.split(/\s*[\/|]\s*/)) { const s2 = seg.replace(/[\[(【「『].*?[\])】」』]/g, " ").replace(/\b(cover|covered by|커버)\b/gi, " ").trim(); if (s2 && s2.length < 40) push(s2, ""); }
  return out.slice(0, 7);
}
async function lrcSearch(q) { const l = await lget(`${LRC}search?q=${encodeURIComponent(q)}`); return (Array.isArray(l) ? l : []).filter((x) => x && (x.syncedLyrics || x.plainLyrics)); }
let capDbg = "", ytmDbg = "";
// 가사를 읽을 유튜브 페이지: 섬 뮤직 탭, 또는 섬 패널(사이드바) 안에서 재생 중인 유튜브
function panelYt() { try { if (!panelWC || panelWC.isDestroyed()) return null; return panelWC.mainFrame.framesInSubtree.find((f) => /^https:\/\/(www\.|m\.)?youtube\.com\/(watch|embed)/.test(f.url)) || null; } catch { return null; } }
const capSrc = () => (P.ext ? panelYt() : mwc());
const capRun = (js) => { const t = capSrc(); return t ? within(t.executeJavaScript(js), 12000) : Promise.resolve(null); };
// 꾸밈용으로 같은 가사를 여러 번 겹쳐 넣은 자막 정리
// (색이 차오르는 효과 · 그림자 겹치기 · 한 글자씩 늘어나는 노래방 효과 · 같은 줄 두 번 쓰기)
function cleanCaps(src) {
  const norm = (s) => s.replace(/[\s\u200b]+/g, " ").trim();
  const key = (s) => s.replace(/[\s.,!?~♪♫·…'"“”‘’\-]/g, "").toLowerCase();
  const halve = (s) => { const k = s.length; if (k >= 12 && k % 2 === 0 && s.slice(0, k / 2) === s.slice(k / 2)) return s.slice(0, k / 2); const m = /^(.+?)\s+\1$/.exec(s); return m && m[1].replace(/\s/g, "").length >= 6 ? m[1] : s; }; // 짧은 반복(baby baby)은 진짜 가사라 그대로
  const a = src.map((l) => ({ t: l.t, text: halve(norm(l.text)) })).filter((l) => /[\p{L}\p{N}]/u.test(l.text)).sort((x, y) => x.t - y.t);
  const out = [];
  for (const l of a) {
    const k = key(l.text), prev = out[out.length - 1];
    if (prev) {
      const pk = key(prev.text), gap = l.t - prev.t;
      if (k === pk && gap < 2.5) continue;                                  // 같은 줄을 짧게 여러 번 → 하나만
      if (gap < 2.5 && k.startsWith(pk) && k.length > pk.length) { prev.text = l.text; continue; } // 한 글자씩 늘어나는 효과 → 마지막 완성본만
      if (gap < 2.5 && pk.startsWith(k)) continue;                          // 앞 줄의 일부만 다시 나온 것
      if (gap < 0.15 && k !== pk) { // 같은 순간에 겹친 다른 줄(번역 · 발음 등) → 한 줄로 묶기, 이미 들어 있으면 버리기
        if (!key(prev.text).includes(k)) prev.text = prev.text + "\n" + l.text; continue; }
    }
    if (out.some((o) => l.t - o.t < 0.15 && key(o.text) === k)) continue;
    out.push({ t: l.t, text: l.text });
  }
  return out;
}
async function captionLines() { // 유튜브가 가진 자막/가사 (사람이 단 것 우선, 없으면 자동 생성)
  const want = P.cur && P.cur.vid;
  const js = `(async()=>{try{
    const want=${JSON.stringify(want)};
    const pl0=document.getElementById('movie_player');let pr=null;try{pr=pl0&&pl0.getPlayerResponse&&pl0.getPlayerResponse()}catch(e){}if(!pr||!pr.videoDetails||pr.videoDetails.videoId!==want)pr=window.ytInitialPlayerResponse;
    const pid=pr&&pr.videoDetails&&pr.videoDetails.videoId;
    if(!pr||pid!==want)return {fail:true,dbg:{pr:!!pr,stale:true}};
    const tr=(pr.captions&&pr.captions.playerCaptionsTracklistRenderer&&pr.captions.playerCaptionsTracklistRenderer.captionTracks)||[];
    const manual=tr.filter(x=>x.kind!=='asr');
    const t=manual.find(x=>x.languageCode&&x.languageCode.startsWith('ko'))||manual[0]||tr[0];
    const asr=!t||t.kind==='asr';
    const dbg={pr:true,tracks:tr.length,pick:t?(t.languageCode+(asr?'(자동)':'')):'-'};
    if(!t)return {fail:true,dbg};
    // 플레이어가 직접 자막을 불러오게 해서 (인증 토큰이 붙은 주소) 그 응답을 가로챈다
    if(!window.__isleHook){window.__isleHook=1;
      const of=window.fetch;window.fetch=function(a,b){const u=typeof a==='string'?a:(a&&a.url)||'';const p=of.apply(this,arguments);if(u.indexOf('/api/timedtext')>=0){window.__isleCapUrl=u;p.then(r=>r.clone().text()).then(x=>{if(x&&x.length>20)window.__isleCap={u,x}}).catch(()=>{})}return p};
      const oo=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){if(String(u).indexOf('/api/timedtext')>=0){window.__isleCapUrl=String(u);this.addEventListener('load',()=>{try{if(this.responseText&&this.responseText.length>20)window.__isleCap={u:String(u),x:this.responseText}}catch(e){}})}return oo.apply(this,arguments)}}
    let cap=window.__isleCap;if(cap&&cap.u.indexOf('v='+want)<0)cap=null;
    if(!cap){
      const pl=document.getElementById('movie_player');
      if(pl&&pl.setOption){try{pl.loadModule('captions');let tl=[];try{tl=pl.getOption('captions','tracklist')||[]}catch(e){}
        const m=tl.find(x=>x.languageCode===t.languageCode&&((x.vss_id||'').startsWith('a.')===asr))||tl.find(x=>x.languageCode===t.languageCode)||{languageCode:t.languageCode};
        window.__isleCap=null;pl.setOption('captions','track',m)}catch(e){dbg.setErr=String(e)}}
      else dbg.noPlayer=true;
      for(let i=0;i<24&&!(window.__isleCap&&window.__isleCap.u.indexOf('v='+want)>=0);i++)await new Promise(r=>setTimeout(r,250));
      cap=window.__isleCap;
    }
    dbg.cap=!!cap;
    if(cap){let x=cap.x;try{const r=await fetch(cap.u.replace(/&fmt=[^&]*/,'')+'&fmt=json3');const y=await r.text();if(y&&y.length>20&&y[0]==='{')x=y}catch(e){}
      try{document.getElementById('movie_player').unloadModule('captions')}catch(e){}
      return {asr,kind:x[0]==='{'?'timedtext':'xml',txt:x}}
    return {fail:true,dbg}}catch(e){return {fail:true,dbg:{err:String(e)}}}})()`;
  const raw = await capRun(js);
  if (!raw) { capDbg = P.ext ? "사이드바 유튜브 응답 없음" : "음악 탭 응답 없음"; return null; }
  if (raw.fail) { const d = raw.dbg || {}; capDbg = d.err ? "오류 " + d.err : d.stale ? "페이지가 아직 이전 곡" : (d.pr ? "자막 트랙 " + d.tracks + "개" + (d.pick ? " (" + d.pick + ")" : "") : "플레이어 정보 없음") + (d.cap === false ? ", 플레이어가 자막을 안 불러옴" : "") + (d.noPlayer ? ", 플레이어 없음" : "") + (d.setErr ? ", " + d.setErr : ""); return null; }
  if (!raw.txt) return null;
  const skip = (text) => !text || /^[\[\(♪♫\s]*(music|음악|instrumental)[\]\)♪♫\s]*$/i.test(text);
  try {
    const out = [], d = raw.kind === "xml" ? null : JSON.parse(raw.txt);
    if (raw.kind === "xml") {
      const dec = (x) => x.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(+n)).replace(/\s+/g, " ").trim();
      for (const m of raw.txt.matchAll(/<p [^>]*?t="(\d+)"[^>]*>([\s\S]*?)<\/p>/g)) { const text = dec(m[2]); if (!skip(text)) out.push({ t: Number(m[1]) / 1000, text }); }
      if (!out.length) for (const m of raw.txt.matchAll(/<text [^>]*?start="([\d.]+)"[^>]*>([\s\S]*?)<\/text>/g)) { const text = dec(m[2]); if (!skip(text)) out.push({ t: Number(m[1]), text }); }
    } else if (raw.kind === "transcript") {
      walk(d, (o) => { const r = o.transcriptSegmentRenderer; if (r) { const text = txt(r.snippet).replace(/\s+/g, " ").trim(); if (!skip(text)) out.push({ t: Number(r.startMs) / 1000, text }); } });
      out.sort((x, y) => x.t - y.t);
    } else {
      for (const e of d.events || []) { if (!Array.isArray(e.segs) || e.aAppend) continue; const text = e.segs.map((x) => x.utf8 || "").join("").replace(/\s+/g, " ").trim(); if (!skip(text)) out.push({ t: (e.tStartMs || 0) / 1000, text }); }
    }
    const lines = cleanCaps(out);
    if (lines.length <= 3) capDbg = "자막이 비어 있음";
    return lines.length > 3 ? { lines, asr: raw.asr } : null;
  } catch { capDbg = "자막 해석 실패"; return null; }
}
// 재생 화면에서 자막을 못 읽었을 때: 유튜브에 그 영상의 자막 목록을 따로 물어본다 (광고가 나오는 중이거나 화면이 늦어도 된다. 로그인 정보는 보내지 않는다)
async function captionAlt(vid) {
  if (!/^[\w-]{11}$/.test(vid || "")) return null;
  const ask = (u, o) => net.fetch(u, { credentials: "omit", signal: AbortSignal.timeout(10000), ...o });
  try {
    const r = await ask("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ context: { client: { clientName: "ANDROID", clientVersion: "20.10.38", hl: "ko", gl: "KR" } }, videoId: vid }) });
    if (!r.ok) { capDbg += " · 따로 묻기 " + r.status; return null; }
    const tr = (await r.json())?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [], man = tr.filter((x) => x.kind !== "asr");
    const t = man.find((x) => /^ko/.test(x.languageCode || "")) || man[0] || tr[0]; if (!t) { capDbg += " · 따로 물어도 자막 없음"; return null; }
    const u = new URL(t.baseUrl, "https://www.youtube.com"); if (!/(^|\.)youtube\.com$/.test(u.hostname)) return null; u.searchParams.set("fmt", "json3");
    const d = JSON.parse(await (await ask(u.href)).text()), out = [];
    for (const e of d.events || []) { if (!Array.isArray(e.segs) || e.aAppend) continue; const text = e.segs.map((x) => x.utf8 || "").join("").replace(/\s+/g, " ").trim(); if (text && !/^[\[\(♪♫\s]*(music|음악|instrumental)[\]\)♪♫\s]*$/i.test(text)) out.push({ t: (e.tStartMs || 0) / 1000, text }); }
    const lines = cleanCaps(out); return lines.length > 3 ? { lines, asr: t.kind === "asr" } : null;
  } catch (e) { capDbg += " · 따로 받기 실패"; return null; }
}
function ytmLyrics(vid) { // 유튜브 뮤직 가사 (시간 맞춤이 있으면 그것, 없으면 일반 가사)
  return new Promise((resolve) => {
    let w = null, done = false;
    const fin = (r) => { if (done) return; done = true; try { w && !w.isDestroyed() && w.destroy(); } catch {} resolve(r); };
    try {
      w = new BrowserWindow({ show: false, width: 900, height: 700, webPreferences: { sandbox: true, contextIsolation: true } });
      const wc = w.webContents; wc.setAudioMuted(true);
      setTimeout(() => fin(null), 20000);
      wc.once("did-fail-load", () => fin(null));
      wc.on("did-finish-load", async () => {
        if (done || wc.isDestroyed()) return;
        if (!/^https:\/\/music\.youtube\.com\//.test(wc.getURL())) { ytmDbg = "뮤직 페이지 열기 실패"; return fin(null); }
        await new Promise((r) => setTimeout(r, 800)); if (done || wc.isDestroyed()) return;
        try {
          const js = `(async()=>{try{const cfg=(window.ytcfg&&ytcfg.data_)||{};const key=cfg.INNERTUBE_API_KEY,ctx=cfg.INNERTUBE_CONTEXT;if(!key||!ctx)return null;
            const post=async(ep,body,c)=>{const r=await fetch('/youtubei/v1/'+ep+'?key='+key+'&prettyPrint=false',{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify(Object.assign({context:c||ctx},body))});return r.ok?await r.text():''};
            const nx=await post('next',{videoId:${JSON.stringify(vid)},isAudioOnly:true});const m=/"browseId":"(MPLY[^"]+)"/.exec(nx);if(!m)return {none:'가사 탭 없음'};
            const android=JSON.parse(JSON.stringify(ctx));android.client.clientName='ANDROID_MUSIC';android.client.clientVersion='7.21.50';
            let t=await post('browse',{browseId:m[1]},android);if(!/timedLyricsData/.test(t))t=await post('browse',{browseId:m[1]})||t;return t}catch(e){return null}})()`;
          const t = await wc.executeJavaScript(js); if (!t) { ytmDbg = "요청 실패"; return fin(null); } if (t.none) { ytmDbg = t.none; return fin(null); }
          const d = JSON.parse(t); let timed = null, plain = "";
          walk(d, (o) => { if (o.timedLyricsData && Array.isArray(o.timedLyricsData) && !timed) timed = o.timedLyricsData; const sh = o.musicDescriptionShelfRenderer; if (sh && !plain) plain = txt(sh.description); });
          if (timed && timed.length) { const lines = timed.map((x) => ({ t: Number(x.cueRange && x.cueRange.startTimeMilliseconds) / 1000, text: String(x.lyricLine || "").trim() })).filter((x) => x.text && isFinite(x.t)); if (lines.length > 3) return fin({ lines }); }
          fin(plain && !/^\s*$/.test(plain) ? { plain } : null);
        } catch { fin(null); }
      });
      wc.loadURL("https://music.youtube.com/").catch(() => {}); // 곡 페이지를 열면 같은 곡이 한 번 더 재생되므로 첫 화면만 연다
    } catch { fin(null); }
  });
}
let lyAgain = { key: "", n: 0, at: 0 }; // 못 찾은 곡은 조금 뒤에 조용히 다시 찾는다
async function loadLyrics(quiet) {
  const c = P.cur; if (!c) return;
  const key = c.vid; if (!quiet && P.lyrics.key === key) return;
  if (!quiet) { P.lyrics = { key, lines: [], state: "loading" }; lyAgain = { key, n: 0, at: 0 }; send("mu:lyrics", P.lyrics); }
  const dur = Math.round(P.dur || 0); let hit = null, plain = "", lines = [], src = "";
  const pick = (list) => { const s = list.filter((x) => x.syncedLyrics).sort((a, b) => Math.abs((a.duration || 0) - dur) - Math.abs((b.duration || 0) - dur)); return s.find((x) => !dur || Math.abs((x.duration || 0) - dur) <= 10) || null; };
  // 1) 유튜브 영상에 달린 가사·자막 (사람이 단 것)
  capDbg = ""; ytmDbg = "";
  let cap = null; for (let i = 0; i < 6 && !cap && (capSrc() || !i); i++) { cap = await captionLines(); if (!cap && i === 0) cap = await captionAlt(key); if (!cap) await new Promise((r) => setTimeout(r, 900)); if (P.lyrics.key !== key) return; }
  if (cap && !cap.asr) { lines = cap.lines; src = "youtube"; }
  // 1-2) 유튜브 뮤직 가사
  let ytm = null; if (!lines.length) { ytm = await ytmLyrics(c.vid); if (P.lyrics.key !== key) return; if (ytm && ytm.lines) { lines = ytm.lines; src = "youtube-music"; } }
  // 2) 다른 곳(lrclib)
  if (!lines.length) {
    for (const v of variants(c.title, c.artist)) {
      if (P.lyrics.key !== key) return;
      if (v.a && dur) { const g = await lget(`${LRC}get?track_name=${encodeURIComponent(v.t)}&artist_name=${encodeURIComponent(v.a)}&duration=${dur}`); if (g && g.syncedLyrics) { hit = g; break; } }
      const list = await lrcSearch((v.a + " " + v.t).trim()); hit = pick(list); if (hit) break;
    }
    if (hit) { lines = parseLrc(hit.syncedLyrics); src = "lrclib"; }
  }
  // 3) 유튜브 자동 생성 자막 (마지막 수단)
  if (!lines.length && cap) { lines = cap.lines; src = "youtube-auto"; }
  if (P.lyrics.key !== key) return;
  if (!lines.length && lyAgain.key === key && lyAgain.n < 2) { lyAgain.n++; lyAgain.at = Date.now() + 20000; }
  if (quiet && (!lines.length || P.lyrics.state !== "none")) return; // 그사이 직접 고른 가사가 있으면 건드리지 않는다
  const dbg = "YouTube 자막: " + (cap ? (cap.asr ? "자동 자막만 있음" : "있음") : "없음·받기 실패") + " / 유튜브 뮤직: " + (ytm ? (ytm.lines ? "있음" : "일반 가사만") : "없음" + (ytmDbg ? " (" + ytmDbg + ")" : ""));
  const dbg2 = dbg + (cap ? "" : " [" + capDbg + "]");
  P.lyrics = { key, lines, state: lines.length ? "ok" : "none", src, plain: lines.length || !ytm || !ytm.plain ? "" : ytm.plain, dbg: dbg2 };
  send("mu:lyrics", P.lyrics);
}

// ── 재생 ──
function ensureTab(url) {
  let t = mtab();
  if (t && mwc()) { run("window.__isleOld=1"); try { t.view.webContents.loadURL(url).catch(() => {}); } catch {} return t; }
  if (t) C.closeTab(t.id); // 잠들었거나 멎은 음악 탭은 새로 만든다
  t = C.createTab(url, false); t.music = true; t.view.setVisible(false);
  const mark = () => { try { t.view.webContents.executeJavaScript("document.documentElement.setAttribute('data-isle-music','1');try{if(!document.getElementById('isle-vcss')){const s=document.createElement('style');s.id='isle-vcss';s.textContent=" + JSON.stringify(VIDEO_CSS) + ";document.documentElement.appendChild(s)}}catch(e){}try{Object.defineProperty(document,'visibilityState',{get:()=>'visible',configurable:true});Object.defineProperty(document,'hidden',{get:()=>false,configurable:true})}catch(e){}").catch(() => {}); } catch {} };
  t.view.webContents.on("did-start-navigation", (e) => { if (e.isMainFrame) vCss = false; });
  t.view.webContents.on("dom-ready", mark); t.view.webContents.on("did-navigate", mark); t.view.webContents.on("did-navigate-in-page", mark);
  C.push(); return t;
}
// 볼륨: video.volume 과 유튜브 플레이어 자체 볼륨(다음 곡에도 이어짐)을 같이 맞춘다
let volSave = 0;
function setVol(v) { return run(`(()=>{try{const p=document.getElementById('movie_player');if(p&&p.setVolume){p.setVolume(${Math.round(v * 100)});if(${v}>0&&p.isMuted&&p.isMuted())p.unMute()}window.__isleVol=1;}catch(e){}const x=document.querySelector('video');if(x){x.volume=${v};if(${v}>0)x.muted=false}})()`); }
function addRecent(tr) { lib.recent = [tr, ...lib.recent.filter((x) => x.vid !== tr.vid)].slice(0, 60); saveLib(); }
function playTrack(tr, from) {
  if (!tr || !tr.vid) return;
  const again = G.vid === tr.vid && from != null, now = Date.now();
  Object.assign(G, { on: true, vid: tr.vid, seen: false, at: now, pos: from || 0, move: now, nudge: 0, ad: 0, cmd: now }); if (!again) G.tries = 0;
  P.cur = { vid: tr.vid, title: tr.title || "", artist: tr.artist || "", thumb: tr.thumb || thumb(tr.vid) }; P.pos = from || 0; if (!again) P.dur = 0; P.playing = true;
  ensureTab(`https://www.youtube.com/watch?v=${tr.vid}${from > 3 ? "&t=" + Math.floor(from) + "s" : ""}`);
  if (again) { broadcast(); return; }
  addRecent(P.cur); P.lyrics = { key: "", lines: [], state: "none" };
  broadcast(); send("mu:lyrics", P.lyrics);
}
function step(dir, auto) {
  const n = P.queue.length;
  if (!n) { run(dir > 0 ? "document.querySelector('.ytp-next-button')?.click()" : "document.querySelector('.ytp-prev-button')?.click()"); return; }
  if (auto && P.repeat === "one") { G.move = Date.now(); G.pos = 0; run("(()=>{const v=document.querySelector('video');if(v){v.currentTime=0;v.play()}})()"); return; }
  let i = P.idx;
  if (P.shuffle && n > 1) { do { i = Math.floor(Math.random() * n); } while (i === P.idx); }
  else { i += dir; if (i >= n) { if (P.repeat === "off" && lib.auto !== false && P.cur) { goOn(auto); return; } if (P.repeat === "all" || !auto) i = 0; else { G.on = false; P.playing = false; broadcast(); return; } } if (i < 0) i = n - 1; }
  P.idx = i; P.qv++; playTrack(P.queue[i]);
}
// ── 믹스: 고른 곡과 어울리는 곡을 유튜브 뮤직에서 받아 목록으로 만든다 ──
const mixes = new Map(), MIX_KEEP = 3 * 3600000;
const sameSong = (t) => (clean(t.title, t.artist).track + "|" + clean(t.title, t.artist).artist).toLowerCase().replace(/[\s.,'"’\-]/g, "");
function panelTracks(data) {
  const out = [], seen = new Set();
  walk(data, (o) => {
    if (o.playlistPanelVideoWrapperRenderer) delete o.playlistPanelVideoWrapperRenderer.counterpart; // 같은 곡의 뮤직비디오판은 뺀다
    const v = o.playlistPanelVideoRenderer; if (!v || !/^[\w-]{11}$/.test(v.videoId || "") || seen.has(v.videoId)) return;
    const by = v.longBylineText && v.longBylineText.runs ? v.longBylineText.runs.map((r) => r.text).join("").split(" • ")[0] : ""; const title = txt(v.title); if (!title) return;
    seen.add(v.videoId); out.push({ vid: v.videoId, title, artist: by || txt(v.shortBylineText), thumb: thumb(v.videoId) });
  });
  return out;
}
/** 유튜브 뮤직 첫 화면을 숨겨 열고, 곡마다 '이 곡으로 시작하는 라디오'를 물어본다 */
function radios(vids) {
  return new Promise((resolve) => {
    let w = null, done = false, tm = 0; const fin = (r) => { if (done) return; done = true; clearTimeout(tm); try { w && !w.isDestroyed() && w.destroy(); } catch {} resolve(r); };
    try {
      w = new BrowserWindow({ show: false, width: 900, height: 700, webPreferences: { sandbox: true, contextIsolation: true } }); const wc = w.webContents; wc.setAudioMuted(true);
      tm = setTimeout(() => fin([]), 25000); wc.once("did-fail-load", (_e, _c, _d, _u, main) => main !== false && fin([]));
      wc.once("dom-ready", async () => {
        if (!/^https:\/\/music\.youtube\.com\//.test(wc.getURL())) return fin([]);
        try {
          const r = await wc.mainFrame.executeJavaScript(`(async()=>{let c={};for(let i=0;i<20;i++){c=(window.ytcfg&&ytcfg.data_)||{};if(c.INNERTUBE_CONTEXT)break;await new Promise(z=>setTimeout(z,300))}const ctx=c.INNERTUBE_CONTEXT,key=c.INNERTUBE_API_KEY;if(!ctx)return [];
            return Promise.all(${JSON.stringify(vids)}.map(async v=>{try{const q=await fetch('/youtubei/v1/next?prettyPrint=false'+(key?'&key='+key:''),{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify({context:ctx,videoId:v,playlistId:'RDAMVM'+v,isAudioOnly:true})});return q.ok?await q.text():''}catch(e){return ''}}))})()`);
          fin((r || []).map((x) => { try { return panelTracks(JSON.parse(x)); } catch { return []; } }));
        } catch { fin([]); }
      });
      wc.loadURL("https://music.youtube.com/").catch(() => {});
    } catch { fin([]); }
  });
}
async function mixOf(vids, fresh) {
  vids = [...new Set((vids || []).filter((v) => /^[\w-]{11}$/.test(v)))].slice(0, 5); if (!vids.length) return { err: "none" };
  const key = vids.join(), c = mixes.get(key); if (c && !fresh && Date.now() - c.t < MIX_KEEP) return c.v;
  let lists = (await radios(vids)).filter((l) => l.length > 1);
  if (!lists.length) { // 유튜브 뮤직이 막히면 유튜브의 믹스 재생목록으로
    const r = await pageData(`https://www.youtube.com/watch?v=${vids[0]}&list=RD${vids[0]}`, 0, ""); if (r.data) { const l = panelTracks(r.data); lists = [l.length > 1 ? l : extractVideos(r.data).slice(0, 25)].filter((x) => x.length); }
    if (!lists.length) return { err: r.err || "empty" };
  }
  // 곡마다 받은 목록을 번갈아 섞는다. 같은 곡의 다른 판은 한 번만
  const out = [], seen = new Set(), songs = new Set(); if (lists.length > 1 || fresh) lists = lists.map((l) => [l[0], ...shuf(l.slice(1))]);
  for (let i = 0; i < 60 && out.length < 60; i++) for (const l of lists) { const t = l[i]; if (!t || out.length >= 60) continue; const k = sameSong(t); if (seen.has(t.vid) || songs.has(k)) continue; seen.add(t.vid); songs.add(k); out.push(slim(t)); }
  const v = { items: lists.length > 1 ? shuf(out) : out }; mixes.set(key, { t: Date.now(), v }); if (mixes.size > 40) mixes.delete(mixes.keys().next().value); return v;
}
const shuf = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** 대기열 끝에 어울리는 곡을 이어 붙인다 */
let growing = null, grewFor = "";
function grow() {
  if (growing) return growing; const vid = P.cur && P.cur.vid, qv = P.qv; if (!vid) return Promise.resolve(false);
  return growing = (async () => {
    const r = await mixOf([vid]).catch(() => ({})); if (!P.cur || P.cur.vid !== vid || P.qv !== qv) return false;
    const has = new Set(P.queue.map((t) => t.vid)), songs = new Set(P.queue.map(sameSong)), add = (r.items || []).filter((t) => !has.has(t.vid) && !songs.has(sameSong(t))).slice(0, 25);
    if (!add.length) return false; P.queue.push(...add); P.qv++; broadcast(); return true;
  })().finally(() => { growing = null; });
}
async function goOn(auto) {
  const vid = P.cur.vid, was = P.idx; if (auto) { G.on = false; P.playing = false; broadcast(); }
  const ok = await grow(); if (!P.cur || P.cur.vid !== vid || P.idx !== was) return;
  if (P.idx + 1 < P.queue.length) { P.idx++; P.qv++; playTrack(P.queue[P.idx]); return; }
  if (!ok) note("이어서 틀 곡을 찾지 못했어요");
}
// ── 섬 패널(음악 모드)에서 틀고 있는 곡을 섬 뮤직에 보여 주고 조작한다 ──
let panelWC = null, extTs = 0;
const panelRun = (js) => { try { return panelWC && !panelWC.isDestroyed() ? panelWC.executeJavaScript(js).catch(() => null) : Promise.resolve(null); } catch { return Promise.resolve(null); } };
function clearExt() { if (!P.ext) return; P.ext = false; P.playing = false; P.cur = null; P.pos = 0; P.dur = 0; P.lyrics = { key: "", lines: [], state: "none" }; send("mu:lyrics", P.lyrics); broadcast(); }
let extPos = 0;
function onExt(np) {
  if (!np || !np.id) { clearExt(); return; }
  extTs = Date.now();
  if (!P.ext) { if (P.playing || mwc()) run("(()=>{const v=document.querySelector('video');if(v)v.pause()})()"); G.on = false; P.ext = true; }
  const first = !P.cur || P.cur.vid !== np.id;
  if (first) { P.cur = { vid: np.id, title: np.title || "", artist: String(np.channel || "").replace(/ - Topic$/, ""), thumb: thumb(np.id) }; P.lyrics = { key: "", lines: [], state: "none" }; P.queue = []; P.idx = -1; addRecent(P.cur); send("mu:lyrics", P.lyrics); }
  else if (np.title && P.cur.title !== np.title) P.cur.title = np.title;
  P.pos = np.t || 0; extPos = P.pos; P.dur = np.d || 0; P.playing = !np.paused;
  try { panelWC.setBackgroundThrottling(np.paused); } catch {} // 패널을 닫아도 다음 곡으로 제때 넘어가게
  broadcast();
  if (P.dur > 5 && P.lyrics.key !== P.cur.vid && P.lyrics.state !== "loading") loadLyrics();
}
function bindPanel(wc) {
  panelWC = wc;
  wc.on("console-message", (e, _lv, msg) => { const m = (e && e.message) || msg || ""; if (m.charCodeAt(0) !== 1 || !m.startsWith("\u0001ISLE_NP\u0001")) return; const j = m.slice(9); let np = null; try { np = j ? JSON.parse(j) : null; } catch {} onExt(np); });
}

// 차단을 쉬는 동안 광고가 나오면 소리를 끄고, 건너뛰기 단추가 나오면 누른다
const AD_SKIP = "(()=>{const v=document.querySelector('video.html5-main-video')||document.querySelector('video');if(v)v.muted=true;for(const b of document.querySelectorAll('.ytp-skip-ad-button,.ytp-ad-skip-button,.ytp-ad-skip-button-modern'))if(b.getClientRects().length)b.click()})()";
async function tick() {
  if (P.ext) { if (Date.now() - extTs > (P.playing ? 20000 : 90000)) { clearExt(); return; } if (P.playing && P.dur) { P.pos = Math.min(P.dur, extPos + (Date.now() - extTs) / 1000); broadcast(); } return; }
  const now = Date.now();
  if (!mtab()) { G.on = false; if (P.playing) { P.playing = false; broadcast(); } return; }
  if (!mwc()) { if (G.on && P.cur && now - G.at > 3000) recover(); else if (!G.on && P.playing) { P.playing = false; broadcast(); } return; }
  const r = await run("(()=>{const v=document.querySelector('video.html5-main-video')||document.querySelector('video')||{};const mp=document.getElementById('movie_player');let ps='';try{let q=mp&&mp.getPlayerResponse&&mp.getPlayerResponse();if(!q||!q.playabilityStatus)q=window.ytInitialPlayerResponse;const w=new URLSearchParams(location.search).get('v');if(q&&q.playabilityStatus&&(!q.videoDetails||q.videoDetails.videoId===w))ps=q.playabilityStatus.status||''}catch(e){}const ee=document.querySelector('.ytp-error');const m=navigator.mediaSession&&navigator.mediaSession.metadata;const art=m&&m.artwork&&m.artwork.length?m.artwork[m.artwork.length-1].src:'';let pv=null;try{pv=mp&&mp.getVolume?mp.getVolume()/100:null}catch(e){}return {t:v.currentTime||0,d:v.duration||0,p:v.paused===false,e:!!v.ended,vol:v.volume,pv,vs:window.__isleVol||0,ad:!!(mp&&/ad-showing|ad-interrupting/.test(mp.className)),ps,er:!!(ee&&ee.getClientRects().length),up:!!window.__isleUserPause,old:window.__isleOld||0,title:m&&m.title||document.title.replace(/ - YouTube$/,''),artist:m&&m.artist||'',art:art,url:location.href}})()");
  if (G.cmd > now || (!r && !G.on)) return; // 묻는 사이에 사용자가 곡을 바꾸거나 멈췄다
  if (!r) { guard(null, now); return; }
  const vid = C.ytId(r.url);
  if (G.vid && G.on) {
    if (r.old) { guard(null, now); return; }                              // 방금 끝난 앞 곡 화면 (같은 곡을 다시 틀 때도)
    if (vid === G.vid) G.seen = true;
    else if (!G.seen) { guard(null, now); return; }                       // 아직 앞 곡 화면이다. 새 곡이 열릴 때까지 기다린다
    else if (P.queue.length) { if (P.repeat === "one") playTrack(P.cur); else step(1, true); return; } // 유튜브가 제멋대로 다른 영상으로 넘어감 → 우리 대기열을 따른다
    else G.vid = vid || G.vid;
  }
  if (!G.on && G.vid && vid !== G.vid && P.queue.length) { if (r.p) run("(()=>{const v=document.querySelector('video');if(v)v.pause()})()"); return; } // 대기열이 끝났으면 유튜브 자동 재생으로 이어지지 않게
  if (r.ad) { if (!G.ad && subs.size) note("유튜브 광고가 끝나면 곡이 이어져요"); if (C.settings().ytAdskip) run(AD_SKIP); G.ad = G.ad || now; G.move = now; if (now - G.ad > 180000) { G.ad = 0; recover(); } else if (!P.playing) { P.playing = true; broadcast(); } return; } // 광고가 끝난 것을 곡이 끝난 것으로 알지 않는다
  if (G.ad) { G.ad = 0; void setVol(typeof lib.vol === "number" ? lib.vol : P.vol); } // 광고 동안 끈 소리를 되돌린다
  if (vid && (!P.cur || P.cur.vid !== vid)) { // 유튜브가 스스로 바꾼 곡이나, 섬 패널에서 시작한 곡
    P.cur = { vid, title: r.title, artist: r.artist, thumb: thumb(vid) }; P.lyrics = { key: "", lines: [], state: "none" }; P.idx = P.queue.findIndex((x) => x.vid === vid);
    addRecent(P.cur); send("mu:lyrics", P.lyrics);
  } else if (P.cur && P.cur.vid === vid && r.title && P.cur.title !== r.title && !/^YouTube$/.test(r.title)) { P.cur.title = r.title; if (r.artist) P.cur.artist = r.artist; }
  P.pos = r.t || 0; P.dur = isFinite(r.d) ? r.d : 0; P.playing = !!r.p; if (typeof lib.vol === "number" && r.vol != null && (!r.vs || Math.abs((r.pv == null ? r.vol : r.pv) - lib.vol) > 0.015)) { void setVol(lib.vol); P.vol = lib.vol; } else P.vol = typeof lib.vol === "number" ? lib.vol : r.vol == null ? 1 : r.vol; // 곡이 바뀌어도 사용자가 정한 볼륨 유지
  if (r.p && !G.on && now - G.cmd > 1500) { G.on = true; G.vid = vid || G.vid; G.seen = true; G.move = now; } // 영상 화면에서 직접 튼 경우
  if (guard(r, now)) return;
  broadcast();
  if (P.dur > 5 && P.cur && P.lyrics.key !== P.cur.vid && P.lyrics.state !== "loading") loadLyrics();
  else if (P.playing && P.lyrics.state === "none" && lyAgain.at && now > lyAgain.at && P.cur && lyAgain.key === P.cur.vid) { lyAgain.at = 0; loadLyrics(true); }
  if (P.cur && P.cur.vid !== notified && P.playing && P.dur) { notified = P.cur.vid; if (C.settings().muNotify !== false && !subs.size) { try { new Notification({ title: P.cur.title, body: P.cur.artist || "섬 뮤직", silent: true }).show(); } catch {} } }
  // 마지막 곡이 끝나 갈 때 이어 틀 곡을 미리 받아 둔다 (곡 사이가 비지 않게)
  if (G.on && P.cur && lib.auto !== false && P.repeat === "off" && P.dur > 5 && P.dur - r.t < 40 && P.idx === P.queue.length - 1 && P.queue.length && !(P.shuffle && P.queue.length > 1) && grewFor !== P.cur.vid) { grewFor = P.cur.vid; grow(); }
  if ((r.e || (P.dur > 5 && r.t >= P.dur - 0.35 && P.queue.length)) && G.on) {
    if (!P.queue.length && P.repeat === "off") { G.on = false; return; }
    if (!P.queue.length) { G.move = now; run("(()=>{const v=document.querySelector('video');if(v){v.currentTime=0;v.play()}})()"); return; }
    if (!tick._busy) { tick._busy = true; step(1, true); setTimeout(() => { tick._busy = false; }, 2500); } }
}

// 틀어 둔 곡이 멈췄는지 살핀다. 곡을 바꾸거나 다시 열었으면 true
function guard(r, now) {
  if (!G.on || !P.cur) return false;
  if (r) {
    const bad = r.ps && !/^(OK|LIVE_STREAM_OFFLINE|CONTENT_CHECK_REQUIRED)$/.test(r.ps);
    if (bad && now - G.at > 1200) return giveUp(r.ps);
    if (r.er && now - G.at > 4000) { if (G.tries) return giveUp("ERROR"); recover(); return true; }
    if (r.e) { G.move = now; return false; }
    if (!r.p && r.up) { G.on = false; return false; }                       // 영상 화면을 눌러 직접 멈췄다
    if (Math.abs(r.t - G.pos) > 0.15) { G.pos = r.t; G.move = now; G.nudge = 0; if (r.t > 5 && r.p) { G.fails = 0; } if (now - G.at > 60000) G.tries = 0; return false; }
    if (!r.p && r.d > 0 && now - G.move > 2500 * (G.nudge + 1) && G.nudge < 3) { G.nudge++; run("(()=>{const v=document.querySelector('video.html5-main-video')||document.querySelector('video');if(v&&v.paused)v.play().catch(()=>{})})()"); return false; }
  }
  if (now - G.move < ((r && r.d > 0) || G.tries ? 12000 : 20000)) return false;
  try { if (!net.isOnline()) { if (!G.off) { G.off = true; note("인터넷 연결이 끊겨 기다리고 있어요. 연결되면 이어서 틀게요"); } return false; } } catch {}
  if (G.off) { G.off = false; G.tries = 0; }
  if (G.tries >= 2) return giveUp("STALL");
  recover(); return true;
}
function recover() { const from = Math.max(0, Math.floor(G.pos || P.pos || 0)); G.tries++; playTrack(P.cur, from); }
function giveUp(why) {
  G.fails++; const name = (P.cur && P.cur.title) || "";
  if (why === "LOGIN_REQUIRED") { G.on = false; P.playing = false; note("유튜브가 로그인을 요구하는 곡이에요. 유튜브에 로그인한 뒤 다시 틀어 주세요"); return true; }
  const more = P.queue.length > 1 && G.fails < Math.min(5, P.queue.length) && (P.shuffle || P.repeat === "all" || P.idx < P.queue.length - 1);
  if (more) { note(`‘${name}’ 곡은 유튜브에서 재생할 수 없어 다음 곡으로 넘어갔어요`); const rep = P.repeat; if (rep === "one") P.repeat = "off"; step(1, true); P.repeat = rep; broadcast(); }
  else { G.on = false; P.playing = false; note(`‘${name}’ 곡은 유튜브에서 재생할 수 없어요`); }
  return true;
}
async function toggle() {
  if (!P.cur) return;
  if (P.playing) { G.on = false; G.cmd = Date.now(); P.playing = false; await run("(()=>{const v=document.querySelector('video');if(v)v.pause()})()"); G.cmd = Date.now(); return; }
  Object.assign(G, { on: true, vid: G.vid || P.cur.vid, move: Date.now(), nudge: 0, tries: 0, fails: 0, cmd: Date.now() }); P.playing = true;
  const ok = await run("(()=>{window.__isleUserPause=0;const v=document.querySelector('video.html5-main-video')||document.querySelector('video');if(!v||!v.duration||document.querySelector('.ytp-error'))return 0;v.play().catch(()=>{});return 1})()");
  if (!ok) playTrack(P.cur, P.pos);
}

// ── 보관함 ──
const idFromUrl = (u) => { const m = /(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/.exec(String(u || "")); return m ? m[1] : (/^[\w-]{11}$/.test(String(u || "").trim()) ? u.trim() : ""); };
async function fetchMeta(vid) {
  try { const r = await net.fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent("https://www.youtube.com/watch?v=" + vid)}&format=json`); if (r.ok) { const j = await r.json(); return { vid, title: j.title || vid, artist: String(j.author_name || "").replace(/\s*-\s*Topic$/i, ""), thumb: thumb(vid) }; } } catch {}
  return { vid, title: vid, artist: "", thumb: thumb(vid) };
}
const slim = (t) => ({ vid: t.vid, title: String(t.title || "").slice(0, 200), artist: String(t.artist || "").slice(0, 100), thumb: thumb(t.vid) });
const uid = () => Math.random().toString(36).slice(2, 9);
function libOp(op, a) {
  if (op === "get") return lib;
  if (op === "like") { const t = slim(a); lib.liked = lib.liked.some((x) => x.vid === t.vid) ? lib.liked.filter((x) => x.vid !== t.vid) : [t, ...lib.liked]; }
  else if (op === "newPl") { const p = { id: uid(), name: String(a.name || "새 재생목록").slice(0, 40), tracks: [] }; if (a.track) p.tracks.push(slim(a.track)); if (Array.isArray(a.tracks)) p.tracks = a.tracks.map(slim); lib.playlists.push(p); }
  else if (op === "delPl") lib.playlists = lib.playlists.filter((p) => p.id !== a.id);
  else if (op === "renamePl") { const p = lib.playlists.find((x) => x.id === a.id); if (p) p.name = String(a.name || p.name).slice(0, 40); }
  else if (op === "addTo") { const t = slim(a.track); if (a.id === "liked") { if (!lib.liked.some((x) => x.vid === t.vid)) lib.liked.unshift(t); } else { const p = lib.playlists.find((x) => x.id === a.id); if (p && !p.tracks.some((x) => x.vid === t.vid)) p.tracks.push(t); } }
  else if (op === "remove") { if (a.id === "liked") lib.liked = lib.liked.filter((x) => x.vid !== a.vid); else if (a.id === "recent") lib.recent = lib.recent.filter((x) => x.vid !== a.vid); else { const p = lib.playlists.find((x) => x.id === a.id); if (p) p.tracks = p.tracks.filter((x) => x.vid !== a.vid); } }
  saveLib(); send("mu:lib", lib); broadcast(); return lib;
}

// ── 미니 플레이어 창 ──
function toggleMini(force) {
  if (mini && !mini.isDestroyed()) { if (force === true) { mini.show(); return; } mini.close(); return; }
  if (force === false) return;
  const wa = screen.getPrimaryDisplay().workArea;
  mini = new BrowserWindow({ width: 360, height: 150, x: wa.x + wa.width - 380, y: wa.y + wa.height - 170, frame: false, resizable: false, alwaysOnTop: true, skipTaskbar: false, maximizable: false, fullscreenable: false, backgroundColor: "#1d1a33", title: "섬 뮤직 미니", icon: C.icon(), webPreferences: { preload: path.join(C.dir, "preload-page.js"), sandbox: true, contextIsolation: true } });
  mini.setMenuBarVisibility(false); mini.setAlwaysOnTop(true, "floating");
  mini.loadFile(path.join(C.dir, "shell", "mini.html"));
  mini.on("closed", () => { mini = null; try { const w = C.win(); if (w && !w.isDestroyed() && !w.isVisible()) require("electron").app.quit(); } catch {} });
}


// ── 영상 보기: 숨겨 둔 음악 탭(유튜브)을 음악 탭 화면의 영상 자리에 겹쳐 보여 준다 ──
let vOn = false, vRect = null, vCss = false;
const VIDEO_CSS = `html[data-isle-vid],html[data-isle-vid] body{overflow:hidden!important;background:#000!important}
html[data-isle-vid] ytd-masthead,html[data-isle-vid] #masthead-container,html[data-isle-vid] #secondary,html[data-isle-vid] #below,html[data-isle-vid] #related,html[data-isle-vid] ytd-watch-metadata,html[data-isle-vid] #comments,html[data-isle-vid] tp-yt-app-drawer,html[data-isle-vid] #guide,html[data-isle-vid] ytd-mini-guide-renderer,html[data-isle-vid] ytd-popup-container,html[data-isle-vid] .ytp-caption-window-container{display:none!important}
html[data-isle-vid] #movie_player{position:fixed!important;left:0!important;top:0!important;right:0!important;bottom:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;z-index:2147483000!important;background:#000!important;margin:0!important}
html[data-isle-vid] #movie_player .html5-video-container{width:100%!important;height:100%!important}
html[data-isle-vid] #movie_player video{width:100%!important;height:100%!important;left:0!important;top:0!important;object-fit:contain!important}`;
let vShown = false;
function applyVideo() {
  const t = mtab(); if (!t || !t.view || t.view.webContents.isDestroyed()) return;
  const act = C.active(), onPage = act && act.url && act.url.startsWith(C.musicUrl());
  if (vOn && vRect && onPage && !C.win().isDestroyed()) {
    const pb = act.view.getBounds();
    t.view.setBounds({ x: pb.x + Math.round(vRect.x), y: pb.y + Math.round(vRect.y), width: Math.max(10, Math.round(vRect.w)), height: Math.max(10, Math.round(vRect.h)) });
    if (!vCss) t.view.webContents.executeJavaScript("(()=>{const d=document.documentElement;if(!document.getElementById('isle-vcss')){const s=document.createElement('style');s.id='isle-vcss';s.textContent=" + JSON.stringify(VIDEO_CSS) + ";d.appendChild(s)}d.setAttribute('data-isle-vid','1');const pl=document.getElementById('movie_player');if(pl){let e=pl.parentElement;while(e&&e!==d){if(!e.hasAttribute('data-isle-anc')){e.setAttribute('data-isle-anc','1');['contain','transform','filter','perspective','will-change','clip-path','backdrop-filter'].forEach(k=>e.style.setProperty(k,'none','important'));e.style.setProperty('overflow','visible','important')}e=e.parentElement}}})()").catch(() => {}); vCss = true;
    t.view.setVisible(true); C.win().contentView.addChildView(t.view);
    if (!vShown) { vShown = true; setTimeout(() => { try { t.view.webContents.executeJavaScript("window.dispatchEvent(new Event('resize'));(()=>{const v=document.querySelector('video');if(v){v.style.display='block';v.style.visibility='visible'}})()").catch(() => {}); t.view.webContents.invalidate(); } catch {} }, 400); }
  } else { try { t.view.setVisible(false); } catch {} vShown = false; if (vCss) { vCss = false; try { t.view.webContents.executeJavaScript("document.documentElement.removeAttribute('data-isle-vid');document.querySelectorAll('[data-isle-anc]').forEach(e=>{e.removeAttribute('data-isle-anc');['contain','transform','filter','perspective','will-change','clip-path','backdrop-filter','overflow'].forEach(k=>e.style.removeProperty(k))})").catch(() => {}); } catch {} } }
}

// ── 내 유튜브 계정 · 구독 · 재생목록 (섬 브라우저에 로그인한 유튜브 기준) ──
const ycache = new Map();
const txt = (o) => !o ? "" : o.simpleText || (o.runs ? o.runs.map((r) => r.text).join("") : "") || o.content || "";
function walk(root, fn) { const st = [root]; let n = 0; while (st.length && n++ < 400000) { const o = st.pop(); if (!o || typeof o !== "object") continue; fn(o); if (Array.isArray(o)) { for (let i = o.length - 1; i >= 0; i--) st.push(o[i]); } else { const ks = Object.keys(o); for (let i = ks.length - 1; i >= 0; i--) st.push(o[ks[i]]); } } }
const img = (th) => { const a = th && (th.thumbnails || th.sources); const u = a && a.length ? a[a.length - 1].url : ""; return u ? (u.startsWith("//") ? "https:" + u : u) : ""; };
function extractVideos(data) {
  const out = [], seen = new Set();
  walk(data, (o) => {
    for (const k of ["videoRenderer", "playlistVideoRenderer", "gridVideoRenderer", "compactVideoRenderer", "playlistPanelVideoRenderer"]) {
      const v = o[k]; if (v && /^[\w-]{11}$/.test(v.videoId || "") && !seen.has(v.videoId)) { seen.add(v.videoId); out.push({ vid: v.videoId, title: txt(v.title), artist: txt(v.ownerText) || txt(v.shortBylineText) || txt(v.longBylineText) || "", thumb: thumb(v.videoId) }); }
    }
    const l = o.lockupViewModel;
    if (l && /VIDEO/.test(l.contentType || "") && /^[\w-]{11}$/.test(l.contentId || "") && !seen.has(l.contentId)) {
      seen.add(l.contentId); const md = l.metadata && l.metadata.lockupMetadataViewModel;
      const rows = md && md.metadata && md.metadata.contentMetadataViewModel && md.metadata.contentMetadataViewModel.metadataRows;
      const by = rows && rows[0] && rows[0].metadataParts && rows[0].metadataParts[0] && rows[0].metadataParts[0].text && rows[0].metadataParts[0].text.content;
      out.push({ vid: l.contentId, title: md ? txt(md.title) : "", artist: by || "", thumb: thumb(l.contentId) });
    }
  });
  return out.filter((v) => v.title);
}
function extractPlaylists(data) {
  const out = [], seen = new Set();
  walk(data, (o) => {
    for (const k of ["gridPlaylistRenderer", "playlistRenderer"]) { const v = o[k]; if (v && v.playlistId && !seen.has(v.playlistId)) { seen.add(v.playlistId); out.push({ id: v.playlistId, title: txt(v.title), thumb: img(v.thumbnail) || (v.thumbnails && v.thumbnails[0] && img(v.thumbnails[0])), count: txt(v.videoCountText) || v.videoCount || "" }); } }
    const l = o.lockupViewModel;
    if (l && /PLAYLIST/.test(l.contentType || "") && l.contentId && !seen.has(l.contentId)) {
      seen.add(l.contentId); const md = l.metadata && l.metadata.lockupMetadataViewModel;
      let th = ""; walk(l.contentImage || {}, (x) => { if (!th && x.sources) th = img(x); });
      out.push({ id: l.contentId, title: md ? txt(md.title) : "", thumb: th, count: "" });
    }
  });
  return out.filter((v) => v.title);
}
function extractChannels(data) {
  const out = [], seen = new Set();
  walk(data, (o) => { const v = o.channelRenderer; if (v && v.channelId && !seen.has(v.channelId)) { seen.add(v.channelId); out.push({ id: v.channelId, name: txt(v.title), thumb: img(v.thumbnail), subs: txt(v.videoCountText) || txt(v.subscriberCountText) }); } });
  return out;
}
// 재생목록·채널의 다음 페이지를 유튜브 내부 API로 이어 받는다.
// 요즘 유튜브는 ytcfg에 API 키가 없을 때가 많아서 키 없이도 부르고, 토큰은 JSON을 직접 뒤져 찾는다.
const CONT_JS = `(async()=>{try{const g=(k)=>{try{return (window.ytcfg&&(ytcfg.get?ytcfg.get(k):ytcfg.data_&&ytcfg.data_[k]))||undefined}catch(e){return undefined}};
const L=window.__isleContLog=[];const ctx=g('INNERTUBE_CONTEXT');if(!ctx){L.push('noctx');return[]}const key=g('INNERTUBE_API_KEY');const cv=(ctx.client&&ctx.client.clientVersion)||g('INNERTUBE_CLIENT_VERSION')||'';const cn=String(g('INNERTUBE_CONTEXT_CLIENT_NAME')||1);
const last=(o)=>{let r=null;const st=[o];let n=0;while(st.length&&n++<2000000){const x=st.pop();if(!x||typeof x!=='object')continue;if(x.continuationItemRenderer){let t=null;const s2=[x.continuationItemRenderer];while(s2.length){const y=s2.pop();if(!y||typeof y!=='object')continue;if(y.continuationCommand&&y.continuationCommand.token){t=y.continuationCommand.token;break}if(typeof y.token==='string'&&!t)t=y.token;for(const k in y)s2.push(y[k])}if(t)r=t}if(Array.isArray(x)){for(let i=0;i<x.length;i++)st.push(x[i])}else for(const k in x)st.push(x[k])}return r};
const deep=(c)=>{let t=null;const s2=[c];while(s2.length){const y=s2.pop();if(!y||typeof y!=='object')continue;if(y.continuationCommand&&y.continuationCommand.token)return y.continuationCommand.token;if(typeof y.token==='string'&&!t)t=y.token;for(const k in y)s2.push(y[k])}return t};const near=(o)=>{const st=[o];let n=0;while(st.length&&n++<2000000){const x=st.pop();if(!x||typeof x!=='object')continue;if(Array.isArray(x)){if(x.some(e=>e&&(e.playlistVideoRenderer||e.lockupViewModel||e.richItemRenderer))){for(let i=x.length-1;i>=0;i--){const e=x[i];if(!e||e.playlistVideoRenderer||e.lockupViewModel||e.richItemRenderer)continue;const t=deep(e);if(t)return t}}for(let i=0;i<x.length;i++)st.push(x[i])}else for(const k in x)st.push(x[k])}return null};const anyTok=(o)=>{let r=null;const st=[o];let n=0;while(st.length&&n++<2000000){const x=st.pop();if(!x||typeof x!=='object')continue;if(x.continuationCommand&&typeof x.continuationCommand.token==='string')r=x.continuationCommand.token;else if(x.nextContinuationData&&x.nextContinuationData.continuation)r=r||x.nextContinuationData.continuation;if(Array.isArray(x)){for(let i=0;i<x.length;i++)st.push(x[i])}else for(const k in x)st.push(x[k])}return r};const pick=(o)=>near(o)||last(o)||anyTok(o);let tok=__TOK__||pick(window.ytInitialData||{});L.push('tok0:'+(tok?tok.length:0));const out=[];const seen=new Set();const ck=(n)=>{const m=document.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]+)'));return m?m[1]:''};const auth=async()=>{const sid=ck('SAPISID')||ck('__Secure-3PAPISID');if(!sid||!crypto.subtle)return {};const ts=Math.floor(Date.now()/1000);const b=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(ts+' '+sid+' '+location.origin));const hx=[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');return {authorization:'SAPISIDHASH '+ts+'_'+hx,'x-origin':location.origin,'x-goog-authuser':String(g('SESSION_INDEX')||0)}};const vis=(ctx.client&&ctx.client.visitorData)||g('VISITOR_DATA')||'';const ah=await auth();
for(let i=0;i<__N__&&tok&&!seen.has(tok);i++){seen.add(tok);let r=null;for(let a=0;a<3&&!r;a++){try{const q=await fetch('/youtubei/v1/browse?prettyPrint=false'+(key?'&key='+key:''),{method:'POST',credentials:'include',headers:Object.assign({'content-type':'application/json','x-youtube-client-name':cn,'x-youtube-client-version':cv},vis?{'x-goog-visitor-id':vis}:{},ah),body:JSON.stringify({context:ctx,continuation:tok})});if(q.ok)r=await q.text();else{L.push('http'+q.status+':'+(await q.text().catch(()=>'')).slice(0,160));await new Promise(z=>setTimeout(z,600))}}catch(e){L.push('err:'+String(e).slice(0,120));await new Promise(z=>setTimeout(z,600))}}
if(!r)break;out.push(r);let j=null;try{j=JSON.parse(r)}catch(e){}tok=j?pick(j):null;L.push('page'+i+':pvr='+((r.match(/"playlistVideoRenderer"/g)||[]).length)+',lvm='+((r.match(/"lockupViewModel"/g)||[]).length)+',next='+(tok?1:0))}return out}catch(e){return[]}})()`;
const SCROLL_JS = `(async()=>{try{try{Object.defineProperty(document,'visibilityState',{get:()=>'visible',configurable:true});Object.defineProperty(document,'hidden',{get:()=>false,configurable:true})}catch(e){}
const sel='ytd-playlist-video-renderer,yt-lockup-view-model,ytd-rich-item-renderer,ytd-video-renderer';let last=-1,same=0;
for(let i=0;i<400&&same<15;i++){const n=document.querySelectorAll(sel).length;if(n===last)same++;else{same=0;last=n}
const l=document.querySelectorAll(sel);if(l.length)l[l.length-1].scrollIntoView({block:'end'});const sp=document.querySelector('ytd-continuation-item-renderer,tp-yt-paper-spinner,#continuations');if(sp)sp.scrollIntoView({block:'end'});window.scrollTo(0,document.documentElement.scrollHeight);window.dispatchEvent(new Event('scroll'));await new Promise(r=>setTimeout(r,380))}
return JSON.stringify([...document.querySelectorAll(sel)].map(e=>{const a=e.querySelector('a#video-title')||e.querySelector('a[href*="watch?v="][title]')||e.querySelector('a[href*="watch?v="]');const h=(a&&a.href)||'';const m=/[?&]v=([\\w-]{11})/.exec(h);const tt=e.querySelector('#video-title,h3,[title]');const ch=e.querySelector('ytd-channel-name a')||e.querySelector('#channel-name a')||e.querySelector('.yt-content-metadata-view-model-wiz__metadata-text,.yt-content-metadata-view-model__metadata-text');return m?{vid:m[1],title:((tt&&(tt.getAttribute('title')||tt.textContent))||a.textContent||'').trim(),artist:((ch&&ch.textContent)||'').trim()}:null}).filter(Boolean))}catch(e){return '[]'}})()`;
// 목록에서 '다음 쪽' 표를 찾는다: 영상이 들어 있는 배열에 함께 있는 것이 그 목록의 다음 쪽이다
function nextTok(data) {
  const tokOf = (c) => { let t = ""; walk(c, (o) => { if (!t && o.continuationCommand && typeof o.continuationCommand.token === "string") t = o.continuationCommand.token; }); return t; };
  const isV = (e) => e && (e.lockupViewModel || e.richItemRenderer || e.videoRenderer || e.gridVideoRenderer || e.gridPlaylistRenderer || e.playlistRenderer || e.itemSectionRenderer || e.richSectionRenderer);
  let near = ""; const st = [data];
  while (st.length && !near) { const x = st.pop(); if (!x || typeof x !== "object") continue; if (Array.isArray(x) && x.some(isV)) { const c = [...x].reverse().find((e) => e && e.continuationItemRenderer); if (c) near = tokOf(c); } for (const k in x) st.push(x[k]); }
  return near;
}
// '더 보기'를 빨리 가져오려고 방금 연 유튜브 화면을 잠깐만 들고 있는다
let held = null;
const drop = () => { if (!held) return; clearTimeout(held.t); try { !held.w.isDestroyed() && held.w.destroy(); } catch {} held = null; };
const hold = (key, w) => { drop(); try { const m = C.win(); if (!m || m.isDestroyed()) { w.destroy(); return; } if (!hold.on) { hold.on = 1; m.once("closed", drop); } } catch {} held = { key, w, t: setTimeout(drop, 120000) }; };
function pageData(url, pages, keepKey) {
  return new Promise((resolve) => {
    let w = null, done = false;
    const fin = (r) => { if (done) return; done = true; if (keepKey && r.data && w && !w.isDestroyed()) hold(keepKey, w); else try { w && !w.isDestroyed() && w.destroy(); } catch {} resolve(r); };
    try {
      w = new BrowserWindow({ show: false, width: 1100, height: 800, paintWhenInitiallyHidden: true, webPreferences: { sandbox: true, contextIsolation: true, backgroundThrottling: false, offscreen: pages > 0 } });
      const wc = w.webContents; wc.setAudioMuted(true);
      setTimeout(() => fin({ err: "timeout" }), pages > 0 ? 170000 : 25000);
      wc.once("did-fail-load", (_e, _c, d) => fin({ err: d || "load" }));
      wc.on(pages > 0 ? "did-finish-load" : "dom-ready", async () => {
        if (pages > 0) await new Promise((r) => setTimeout(r, 900)); if (done || wc.isDestroyed()) return; // 첫 쪽만 볼 때는 화면이 다 그려지기를 기다리지 않는다
        const u = wc.getURL();
        if (/^chrome-error:/.test(u)) return fin({ err: "network" });
        if (!/^https:\/\/(www\.|m\.)?youtube\.com\//.test(u)) return fin({ login: true });
        try { const d = await wc.mainFrame.executeJavaScript("(()=>{try{return JSON.stringify(window.ytInitialData||null)}catch{return null}})()"); if (!d) return fin({ err: "nodata" }); const out = { data: JSON.parse(d), url: u }; if (pages > 0) { try { const more = await wc.executeJavaScript(CONT_JS.replace("__N__", String(pages)).replace("__TOK__", "null")); out.more = (more || []).map((x) => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean); } catch { out.more = []; } const cnt = (s) => (s.match(/"playlistVideoRenderer"/g) || []).length + (s.match(/"contentType":"[A-Z_]*VIDEO"/g) || []).length; const got = cnt(d) + out.more.reduce((a, x) => a + cnt(JSON.stringify(x)), 0); out.diag = { api: out.more.length, got, d0: cnt(d), lvm0: (d.match(/"lockupViewModel"/g) || []).length }; try { out.diag.log = await wc.executeJavaScript("window.__isleContLog||null"); } catch {}
            if (got > 0 && (got % 100 === 0 || /"continuationItemRenderer"/.test(out.more[out.more.length - 1] ? JSON.stringify(out.more[out.more.length - 1]) : ""))) { try { try { wc.startPainting && wc.startPainting(); wc.invalidate && wc.invalidate(); } catch {} await new Promise((z) => setTimeout(z, 1500)); out.dom = JSON.parse(await wc.executeJavaScript(SCROLL_JS)); } catch { out.dom = []; } } } fin(out); }
        catch { fin({ err: "script" }); }
      });
      wc.loadURL(url).catch(() => {});
    } catch { fin({ err: "init" }); }
  });
}
async function yt(kind, arg, fresh) {
  const key = kind + ":" + (arg || ""); const c = ycache.get(key); if (c && Date.now() - c.t < 5 * 60000 && !fresh) return c.v;
  const url = kind === "subs" ? "https://www.youtube.com/feed/subscriptions" : kind === "channels" ? "https://www.youtube.com/feed/channels" : kind === "myPl" ? "https://www.youtube.com/feed/playlists" : kind === "channel" ? `https://www.youtube.com/channel/${encodeURIComponent(arg)}/videos` : kind === "playlist" ? `https://www.youtube.com/playlist?list=${encodeURIComponent(arg)}` : kind === "search" ? `https://www.youtube.com/results?search_query=${encodeURIComponent(arg)}` : "";
  if (!url) return { err: "kind" };
  const r = await pageData(url, kind === "playlist" ? 400 : 0, /^(subs|channel|search|myPl|channels)$/.test(kind) ? key : ""); let v;
  if (r.data && (kind === "myPl" || kind === "channels")) r.data = [r.data, ...await restPages(key, nextTok(r.data))]; // 재생목록 · 구독 채널 이름은 끝까지 가져온다
  if (r.login) v = { login: true };
  else if (r.err) v = { err: r.err };
  else if (kind === "channels") v = { items: extractChannels(r.data) };
  else if (kind === "myPl") v = { items: extractPlaylists(r.data) };
  else { let items = extractVideos(r.data); for (const d of r.more || []) { const seen = new Set(items.map((x) => x.vid)); for (const x of extractVideos(d)) if (!seen.has(x.vid)) items.push(x); } { const seen = new Set(items.map((x) => x.vid)); for (const x of r.dom || []) if (x.title && !seen.has(x.vid)) { seen.add(x.vid); items.push({ vid: x.vid, title: x.title, artist: x.artist, thumb: thumb(x.vid) }); } } v = { items, title: (r.data && r.data.metadata && r.data.metadata.playlistMetadataRenderer && r.data.metadata.playlistMetadataRenderer.title) || "" }; }
  if (v.items && !v.items.length && (kind === "subs" || kind === "channels" || kind === "myPl")) v = { login: true, empty: true }; // 비어 있으면 로그인이 안 된 것으로 본다
  if (kind === "playlist") { try { require("fs").writeFileSync(require("path").join(require("electron").app.getPath("userData"), "yt-debug.json"), JSON.stringify({ at: new Date().toISOString(), list: arg, items: v.items ? v.items.length : 0, diag: r.diag || null, dom: (r.dom || []).length, err: r.err || null, login: !!r.login }, null, 1)); } catch {} }
  if (v.items && /^(subs|channel|search)$/.test(kind)) { v.tok = nextTok(r.data); v.more = !!v.tok; }
  if (v.items) ycache.set(key, { t: Date.now(), v });
  return v;
}
async function nextPage(tok, ep = "browse") {
  const js = CONT_JS.replace("__N__", "1").replace("__TOK__", JSON.stringify(tok)).replace("/youtubei/v1/browse", "/youtubei/v1/" + ep);
  const raw = await within(held.w.webContents.mainFrame.executeJavaScript(js), 25000); try { return JSON.parse(raw[0]); } catch { return null; }
}
async function restPages(key, tok) {
  const out = [], seen = new Set();
  while (tok && !seen.has(tok) && seen.size < 60 && held && held.key === key && !held.w.isDestroyed()) { seen.add(tok); clearTimeout(held.t); held.t = setTimeout(drop, 120000); const d = await nextPage(tok); if (!d) break; out.push(d); tok = nextTok(d); }
  if (held && held.key === key) drop();
  return out;
}
// 다음 쪽 하나만 더 가져온다
async function ytMore(kind, arg) {
  const key = kind + ":" + (arg || ""), c = ycache.get(key); if (!c || !c.v.tok) return { items: [], more: false };
  if (!held || held.key !== key || held.w.isDestroyed()) {
    const url = kind === "subs" ? "https://www.youtube.com/feed/subscriptions" : kind === "channel" ? `https://www.youtube.com/channel/${encodeURIComponent(arg)}/videos` : `https://www.youtube.com/results?search_query=${encodeURIComponent(arg)}`;
    const r = await pageData(url, 0, key); if (r.err || r.login) return { err: r.err || "login" };
  }
  clearTimeout(held.t); held.t = setTimeout(drop, 120000);
  const d = await nextPage(c.v.tok, kind === "search" ? "search" : "browse"); if (!d) return { err: "network" };
  const seen = new Set(c.v.items.map((x) => x.vid)), items = extractVideos(d).filter((x) => !seen.has(x.vid));
  c.v.items.push(...items); c.v.tok = nextTok(d); c.v.more = !!c.v.tok;
  return { items, more: c.v.more };
}

function init(ctx) {
  C = ctx; loadLib();
  ipcMain.on("mu:sub", (e) => { const w = e.sender; subs.add(w); w.once("destroyed", () => subs.delete(w)); e.returnValue = { s: pub(), lib, lyrics: P.lyrics, q: P.queue }; setImmediate(tick); });
  ipcMain.handle("mu:snap", () => ({ s: pub(), lib, lyrics: P.lyrics, q: P.queue }));
  ipcMain.handle("mu:lib", (_e, op, a) => libOp(op, a || {}));
  ipcMain.handle("mu:meta", async (_e, url) => { const id = idFromUrl(url); return id ? fetchMeta(id) : null; });
  ipcMain.handle("mu:addUrl", async (_e, plId, url) => { const id = idFromUrl(url); if (!id) return { ok: false }; const t = await fetchMeta(id); libOp("addTo", { id: plId, track: t }); return { ok: true, track: t }; });
  ipcMain.handle("mu:cmd", async (_e, c) => {
    const a = c || {};
    if (P.ext) {
      if (a.act === "toggle") { await panelRun("window.__isleNp&&__isleNp.cmd('toggle')"); P.playing = !P.playing; broadcast(); return pub(); }
      if (a.act === "next") { await panelRun("window.__isleNp&&__isleNp.cmd('next')"); return pub(); }
      if (a.act === "prev") { await panelRun("window.__isleNp&&__isleNp.cmd('prev')"); return pub(); }
      if (a.act === "seek") { await panelRun(`window.__isleNp&&__isleNp.seek(${Number(a.t) || 0})`); P.pos = Number(a.t) || 0; broadcast(); return pub(); }
      if (a.act === "stop") { await panelRun("window.__isleNp&&__isleNp.stop()"); clearExt(); return pub(); }
      if (a.act === "play" || a.act === "enqueue") { await panelRun("window.__isleNp&&__isleNp.stop()"); P.ext = false; P.cur = null; }
    }
    switch (a.act) {
      case "play": P.qv++; P.queue = (a.tracks || []).map(slim); P.idx = Math.max(0, a.idx || 0); if (a.shuffle) { P.shuffle = true; P.idx = Math.floor(Math.random() * P.queue.length); } playTrack(P.queue[P.idx]); break;
      case "enqueue": P.qv++; P.queue.push(slim(a.track)); if (!P.cur) { P.idx = 0; playTrack(P.queue[0]); } break;
      case "toggle": await toggle(); break;
      case "next": step(1, false); break;
      case "prev": if (P.pos > 4) await run("(()=>{const v=document.querySelector('video');if(v)v.currentTime=0})()"); else step(-1, false); break;
      case "seek": G.move = Date.now(); await run(`(()=>{const v=document.querySelector('video');if(v)v.currentTime=${Number(a.t) || 0}})()`); break;
      case "vol": { const v = Math.max(0, Math.min(1, Number(a.v))); if (!isFinite(v)) break; lib.vol = v; P.vol = v; await setVol(v); clearTimeout(volSave); volSave = setTimeout(saveLib, 400); break; }
      case "shuffle": P.shuffle = !P.shuffle; break;
      case "auto": lib.auto = lib.auto === false; saveLib(); break;
      case "repeat": P.repeat = P.repeat === "off" ? "all" : P.repeat === "all" ? "one" : "off"; break;
      case "stop": { vOn = false; G.on = false; G.vid = ""; const t = mtab(); if (t) C.closeTab(t.id); P.playing = false; P.cur = null; P.queue = []; P.idx = -1; C.push(); break; }
      case "mini": toggleMini(a.on); break;
      case "openTab": try { require("fs").appendFileSync(require("path").join(require("electron").app.getPath("userData"), "mini.log"), new Date().toISOString() + " openTab\n"); } catch {} try { const w = C.win(); if (w && !w.isDestroyed()) { if (w.isMinimized()) w.restore(); w.show(); if (!w.isMaximized() && !w.isFullScreen()) w.maximize(); w.setAlwaysOnTop(true); w.focus(); w.moveTop(); setTimeout(() => { try { w.setAlwaysOnTop(false); } catch {} }, 300); } } catch {} C.openMusicTab(); if (mini && !mini.isDestroyed()) mini.close(); break;
      case "closeMini": if (mini && !mini.isDestroyed()) mini.close(); break;
    }
    broadcast(); return pub();
  });
  ipcMain.handle("mu:lyricsSearch", async (_e, q) => {
    const list = await lrcSearch(String(q || "")); return list.filter((x) => x.syncedLyrics).slice(0, 12).map((x) => ({ title: x.trackName || x.name || "", artist: x.artistName || "", dur: x.duration || 0, lrc: x.syncedLyrics }));
  });
  ipcMain.handle("mu:lyricsPick", (_e, vid, it) => { if (!P.cur || P.cur.vid !== vid || !it || !it.lrc) return false; const lines = parseLrc(it.lrc); P.lyrics = { key: vid, lines, state: lines.length ? "ok" : "none", src: "manual", plain: "" }; send("mu:lyrics", P.lyrics); return true; });
  ipcMain.handle("mu:video", (_e, on, rect) => { vOn = !!on; vRect = rect || vRect; applyVideo(); return true; });
  ipcMain.handle("mu:yt", (_e, kind, arg, fresh) => yt(kind, arg, fresh));
  ipcMain.handle("mu:mix", (_e, vids, fresh) => mixOf(vids, fresh).catch(() => ({ err: "?" })));
  ipcMain.handle("mu:ytMore", (_e, kind, arg) => ytMore(kind, arg));
  ipcMain.handle("mu:ytLogin", () => { C.createTab("https://accounts.google.com/ServiceLogin?service=youtube&continue=" + encodeURIComponent("https://www.youtube.com/"), true); return true; });
  ipcMain.handle("mu:importPl", async (_e, input, name) => {
    const m = /[?&]list=([\w-]+)/.exec(String(input || "")) || /^([A-Za-z0-9_-]{13,})$/.exec(String(input || "").trim());
    if (!m) return { ok: false, msg: "재생목록 주소(list=…)가 아니에요" };
    const r = await yt("playlist", m[1], true); if (!r.items || !r.items.length) return { ok: false, msg: r.login ? "비공개 재생목록이에요. 유튜브에 로그인하면 가져올 수 있어요" : "가져오지 못했어요" };
    const ex = lib.playlists.find((x) => x.yt === m[1]); const tr = r.items.map(slim);
    if (ex) ex.tracks = tr; else lib.playlists.push({ id: uid(), name: String(name || r.title || "가져온 재생목록").slice(0, 40), tracks: tr, yt: m[1] });
    saveLib(); send("mu:lib", lib); return { ok: true, n: tr.length };
  });
  const loop = async () => { try { if (subs.size || P.queue.length || mwc()) await tick(); applyVideo(); } catch {} timer = setTimeout(loop, P.playing ? 600 : 1500); };
  loop();
  try {
    globalShortcut.register("MediaPlayPause", () => { if (P.ext) { panelRun("window.__isleNp&&__isleNp.cmd('toggle')"); return; } toggle().then(broadcast); });
    globalShortcut.register("MediaNextTrack", () => { if (mwc()) step(1, false); });
    globalShortcut.register("MediaPreviousTrack", () => { if (mwc()) step(-1, false); });
  } catch {}
}
module.exports = {
  bindPanel, miniOpen: () => !!(mini && !mini.isDestroyed()), _x: { panelTracks, mixOf, variants, extractVideos, extractPlaylists, extractChannels, yt }, init, toggleMini, playTrack, pub: () => pub() };
