"use strict";
const ENV = require("electron").app.isPackaged ? {} : process.env; // 시험용 값은 개발 중에만
// 스텔라이브 팬 기능 — 멤버 바로가기 · 방송 중 표시 · 방송 시작 알림 (비공식 팬 제작)
const { ipcMain, net, Notification, app } = require("electron");
const fs = require("fs"), path = require("path");
const DATA = require("./stellive-data.json");
let C = null, S = { status: {}, prof: {}, ts: 0 }, prefs = { favs: [], notify: true, mode: "fav", interval: 3 }, timer = null, subs = new Set(), first = true;
const pf = () => path.join(app.getPath("userData"), "stellive.json");
const load = () => { try { prefs = { ...prefs, ...JSON.parse(fs.readFileSync(pf(), "utf8")) }; } catch {} };
const save = () => { try { fs.writeFileSync(pf(), JSON.stringify(prefs)); } catch {} };
const idOf = (m) => (/chzzk\.naver\.com\/([0-9a-f]{32})/.exec(m.chzzk) || [])[1] || "";
const HDR = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36", Accept: "application/json" };
async function jget(u) { try { const r = await net.fetch(u, { headers: HDR }); return r.ok ? await r.json() : null; } catch { return null; } }
// ── 새 영상: 멤버 유튜브 채널 RSS (채널 아이디는 한 번 찾아서 기억) ──
const V = { list: [], ts: 0, busy: false };
async function tget(u) { try { const r = await net.fetch(u, { headers: { ...HDR, Accept: "text/html,application/xml", "Accept-Language": "ko" } }); return r.ok ? await r.text() : ""; } catch { return ""; } }
const unesc = (t) => String(t || "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
async function chanId(m) {
  prefs.ch = prefs.ch || {}; if (prefs.ch[m.name]) return prefs.ch[m.name];
  const h = await tget(m.youtube); const x = /"(?:externalId|channelId)":"(UC[\w-]{22})"/.exec(h) || /channel\/(UC[\w-]{22})/.exec(h);
  if (x) { prefs.ch[m.name] = x[1]; save(); return x[1]; } return "";
}
async function pollVideos() {
  if (V.busy) return; V.busy = true;
  try {
    const out = [];
    await Promise.all(DATA.members.map(async (m) => {
      const id = await chanId(m); if (!id) return;
      const xml = await tget("https://www.youtube.com/feeds/videos.xml?channel_id=" + id); if (!xml) return;
      const re = /<entry>[\s\S]*?<yt:videoId>([^<]+)<\/yt:videoId>[\s\S]*?<title>([^<]*)<\/title>[\s\S]*?<published>([^<]+)<\/published>/g; let k, n = 0;
      while ((k = re.exec(xml)) && n < 2) { out.push({ id: k[1], title: unesc(k[2]), at: Date.parse(k[3]) || 0, who: m.short || m.name, color: m.color, url: "https://www.youtube.com/watch?v=" + k[1], img: "https://i.ytimg.com/vi/" + k[1] + "/hqdefault.jpg" }); n++; }
    }));
    if (out.length) { out.sort((a, b) => b.at - a.at); V.list = out.slice(0, 10); }
    V.ts = Date.now();
  } finally { V.busy = false; }
}
// ── 날씨 (위치: 직접 고른 도시 → IP로 대략 → 그래도 안 되면 서울) ──
const WX = { v: null, ts: 0, busy: null, err: "" };
async function jget(u, ms = 7000) { try { const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms); const r = await net.fetch(u, { headers: HDR, signal: ac.signal }); clearTimeout(t); return r.ok ? await r.json() : null; } catch { return null; } }
async function ipLoc() {
  const tries = [
    async () => { const g = await jget("https://ipwho.is/?lang=ko"); return g && g.success !== false && g.latitude ? { lat: g.latitude, lon: g.longitude, city: g.city || g.region } : null; },
    async () => { const g = await jget("https://ipapi.co/json/"); return g && g.latitude ? { lat: g.latitude, lon: g.longitude, city: g.city || g.region } : null; },
    async () => { const g = await jget("https://get.geojs.io/v1/ip/geo.json"); return g && g.latitude ? { lat: +g.latitude, lon: +g.longitude, city: g.city || g.region } : null; },
    async () => { const g = await jget("https://freeipapi.com/api/json"); return g && g.latitude ? { lat: g.latitude, lon: g.longitude, city: g.cityName || g.regionName } : null; },
  ];
  for (const f of tries) { try { const r = await f(); if (r && isFinite(r.lat) && isFinite(r.lon)) return r; } catch {} }
  return null;
}
function pollWx() {
  if (WX.busy) return WX.busy;
  WX.busy = (async () => {
    try {
      let loc = prefs.locManual || prefs.loc;
      if (!prefs.locManual && (!loc || Date.now() - (loc.at || 0) > 3 * 864e5)) { const g = await ipLoc(); if (g) { loc = { ...g, at: Date.now() }; prefs.loc = loc; save(); } }
      if (!loc) loc = { lat: 37.5665, lon: 126.978, city: "서울", guess: true };
      const q = (base) => `${base}?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`;
      const w = (await jget(q("https://api.open-meteo.com/v1/forecast"))) || (await jget(q("https://api.open-meteo.com/v1/forecast"), 12000));
      if (w && w.current && w.daily) {
        WX.v = { city: loc.city || "현재 위치", guess: !!loc.guess, temp: Math.round(w.current.temperature_2m), feels: Math.round(w.current.apparent_temperature), code: w.current.weather_code, day: !!w.current.is_day, wind: Math.round(w.current.wind_speed_10m), hi: Math.round(w.daily.temperature_2m_max[0]), lo: Math.round(w.daily.temperature_2m_min[0]) };
        WX.err = ""; WX.ts = Date.now();
      } else { WX.err = "날씨 서버에 연결하지 못했어요"; WX.ts = Date.now() - 19 * 60000; } // 실패하면 1분 뒤 다시
    } finally { WX.busy = null; }
  })();
  return WX.busy;
}
const MOCK_WX = () => ({ city: "서울", temp: -4, feels: -8, code: +(ENV.ISLE_WX || 71), day: true, wind: 14, hi: -1, lo: -7 });
function wxHandlers() {
  ipcMain.handle("home:wx", async () => {
    const fx = prefs.fx !== false;
    if (ENV.ISLE_ST || ENV.ISLE_SHOTS || ENV.ISLE_DEMO) return { ...MOCK_WX(), fx };
    if (Date.now() - WX.ts > 20 * 60000) { const p = pollWx(); if (!WX.v) await Promise.race([p, new Promise((r) => setTimeout(r, 9000))]); }
    return WX.v ? { ...WX.v, fx } : { error: WX.err || "날씨를 불러오는 중이에요", fx };
  });
  ipcMain.handle("home:fx", () => { prefs.fx = prefs.fx === false; save(); try { for (const wc of require("electron").webContents.getAllWebContents()) if (/newtab\.html/.test(wc.getURL())) wc.executeJavaScript("window.dispatchEvent(new Event('isle-wx'))").catch(() => {}); } catch {} return prefs.fx !== false; });
  ipcMain.handle("home:wxRetry", async () => { WX.ts = 0; await pollWx(); return WX.v ? { ...WX.v, fx: prefs.fx !== false } : { error: WX.err || "날씨를 불러오지 못했어요" }; });
  // 설정: 도시 직접 고르기 / 자동(IP)
  ipcMain.handle("home:wxCity", async (_e, name) => {
    name = String(name || "").trim();
    if (!name) { delete prefs.locManual; save(); WX.ts = 0; WX.v = null; await pollWx(); return { ok: true, city: "자동" }; }
    const g = await jget("https://geocoding-api.open-meteo.com/v1/search?count=1&language=ko&name=" + encodeURIComponent(name));
    const r = g && g.results && g.results[0];
    if (!r) return { ok: false, msg: "도시를 찾지 못했어요" };
    prefs.locManual = { lat: r.latitude, lon: r.longitude, city: r.name, at: Date.now() }; save(); WX.ts = 0; WX.v = null; await pollWx();
    return { ok: true, city: r.name + (r.admin1 && r.admin1 !== r.name ? " · " + r.admin1 : "") };
  });
  ipcMain.handle("home:wxLoc", () => ({ manual: prefs.locManual ? prefs.locManual.city : "", auto: prefs.loc ? prefs.loc.city : "" }));
}
const homeView = () => ({
  live: DATA.members.filter((m) => S.status[idOf(m)] && S.status[idOf(m)].live).map((m) => { const st = S.status[idOf(m)]; return { name: require("./i18n").tr(m.short || m.name), color: m.color, img: S.prof[idOf(m)] || "", title: st.title || "", viewers: st.viewers || 0, url: liveUrl(m) }; }).sort((a, b) => b.viewers - a.viewers),
  videos: V.list.map((v) => ({ ...v, who: require("./i18n").tr(v.who) })), ts: S.ts,
});
const liveUrl = (m) => "https://chzzk.naver.com/live/" + idOf(m);

async function poll() {
  const next = {};
  await Promise.all(DATA.members.map(async (m) => {
    const id = idOf(m); if (!id) return;
    const j = await jget(`https://api.chzzk.naver.com/polling/v2/channels/${id}/live-status`);
    const c = j && j.content;
    next[id] = c ? { live: c.status === "OPEN", title: c.liveTitle || "", viewers: c.concurrentUserCount || 0, cat: c.liveCategoryValue || "", ok: true } : (S.status[id] ? { ...S.status[id], ok: false } : { live: false, ok: false });
    if (!S.prof[id]) { const p = await jget(`https://api.chzzk.naver.com/service/v1/channels/${id}`); const pc = p && p.content; if (pc && pc.channelImageUrl) S.prof[id] = pc.channelImageUrl; }
  }));
  const old = S.status; S.status = next; S.ts = Date.now();
  if (!first && prefs.notify) {
    const favOnly = prefs.mode !== "all" && prefs.favs.length > 0;
    for (const m of DATA.members) {
      const id = idOf(m), n = next[id], o = old[id];
      if (n && n.live && n.ok && o && !o.live && (!favOnly || prefs.favs.includes(m.name))) {
        try { const nt = new Notification({ title: require("./i18n").tr(`${m.name} 방송 시작!`), body: n.title || require("./i18n").tr("치지직에서 방송 중이에요") }); nt.on("click", () => C.createTab(liveUrl(m), true)); nt.show(); } catch {}
      }
    }
  }
  first = false; send();
}
const view = () => ({ home: DATA.home, members: DATA.members.map((m) => ({ ...m, id: idOf(m), live: S.status[idOf(m)] || null, img: S.prof[idOf(m)] || "", liveUrl: liveUrl(m) })), favs: prefs.favs, notify: prefs.notify, mode: prefs.mode, interval: prefs.interval, ts: S.ts });
function send() { for (const w of subs) { try { if (w.isDestroyed()) subs.delete(w); else w.send("st:state", view()); } catch {} } }
function schedule() { clearInterval(timer); timer = setInterval(() => { if (prefs.notify || subs.size) poll(); }, subs.size ? Math.min(60000, prefs.interval * 60000) : prefs.interval * 60000); }

function init(ctx) {
  C = ctx; load();
  if (ctx.lite) {
    // 라이트판: 스텔라이브 방송 확인 · 알림 · 새 영상은 모두 끄고, 새 탭 날씨만 남긴다
    ipcMain.handle("st:home", () => ({ live: [], videos: [], ts: 0, off: true }));
    wxHandlers();
    return;
  }
  ipcMain.on("st:sub", (e) => { const w = e.sender; subs.add(w); w.once("destroyed", () => subs.delete(w)); e.returnValue = view(); schedule(); if (Date.now() - S.ts > 30000) poll(); });
  ipcMain.handle("st:home", () => { if (prefs.homeCards === false) return { live: [], videos: [], ts: 0, off: true }; if (Date.now() - S.ts > 60000) poll().catch(() => {}); if (Date.now() - V.ts > 15 * 60000) pollVideos().catch(() => {}); return homeView(); });
  wxHandlers();
  ipcMain.handle("st:refresh", async () => { await poll(); return view(); });
  ipcMain.handle("st:fav", (_e, name) => { const i = prefs.favs.indexOf(name); if (i >= 0) prefs.favs.splice(i, 1); else if (DATA.members.some((m) => m.name === name)) prefs.favs.push(name); save(); send(); return view(); });
  ipcMain.handle("st:notify", (_e, on) => { prefs.notify = !!on; save(); schedule(); if (on && !S.ts) poll(); send(); return view(); });
  ipcMain.handle("st:prefs", () => ({ notify: prefs.notify !== false, mode: prefs.mode || "fav", interval: prefs.interval || 3, homeCards: prefs.homeCards !== false }));
  ipcMain.handle("st:set", (_e, p) => { if (p && typeof p.homeCards === "boolean") prefs.homeCards = p.homeCards; if (p && (p.mode === "fav" || p.mode === "all")) prefs.mode = p.mode; if (p && [1, 3, 5, 10].includes(p.interval)) prefs.interval = p.interval; save(); schedule(); send(); return view(); });
  ipcMain.handle("st:open", (_e, url) => { if (/^https:\/\/(chzzk\.naver\.com|www\.youtube\.com|x\.com|cafe\.naver\.com|stellive\.me)\//.test(String(url))) C.createTab(url, true); return true; });
  if (ENV.ISLE_ST || ENV.ISLE_SHOTS || ENV.ISLE_DEMO) { const ms = DATA.members; ms.slice(0, 3).forEach((m, i) => { S.status[idOf(m)] = { live: true, ok: true, title: ['오늘은 노래방송! 신청곡 받아요 🎤', '마인크래프트 서버 탐험', '잡담 · 새해 계획 이야기'][i], viewers: [5231, 1204, 388][i], cat: ['음악', '마인크래프트', '잡담'][i] }; }); S.ts = Date.now(); first = false; }
  if (ENV.ISLE_ST || ENV.ISLE_SHOTS || ENV.ISLE_DEMO) { V.ts = Date.now(); V.list = DATA.members.slice(3, 9).map((m, i) => ({ id: "v" + i, title: ["[COVER] 겨울밤 라이브 하이라이트", "오늘의 합방 모음집", "신곡 MV 티저", "주간 방송 하이라이트", "노래방 리믹스 클립", "3D 공연 풀버전"][i], at: Date.now() - i * 3600e3 * 7, who: m.short || m.name, color: m.color, url: "https://www.youtube.com/", img: "" })); }
  if (prefs.notify) setTimeout(() => poll(), 15000), schedule();
}
module.exports = { init, _x: { idOf } };
