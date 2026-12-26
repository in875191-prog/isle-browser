"use strict";
const $ = (s) => document.querySelector(s);
const st = window.isleSt;
let V = st.sub();
const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
let O = { view: ls.get("stView", "grid"), sort: ls.get("stSort", "live"), group: ls.get("stGroup", true), favTop: ls.get("stFavTop", true) };
const keep = () => { ls.set("stView", O.view); ls.set("stSort", O.sort); ls.set("stGroup", O.group); ls.set("stFavTop", O.favTop); };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const open = (u) => st.open(u);
function avatar(m) { const a = el("div", "av"); a.style.setProperty("--c", m.color); if (m.img) { const i = el("img"); i.src = m.img; i.referrerPolicy = "no-referrer"; i.onerror = () => { i.remove(); a.textContent = (isleSt.tr ? isleSt.tr(m.short) : m.short)[0]; }; a.append(i); } else a.textContent = (isleSt.tr ? isleSt.tr(m.short) : m.short)[0]; return a; }
const lnk = (label, url, cls, title) => { const a = el("a", cls || "", label); if (title) a.title = title; a.onclick = (e) => { e.stopPropagation(); open(url); }; return a; };
const isLive = (m) => !!(m.live && m.live.live);
let F = ls.get("stFilter", "all");
function tile(m) {
  const live = isLive(m), fav = V.favs.includes(m.name);
  const c = el("div", "mt" + (live ? " live" : "")); c.style.setProperty("--c", m.color);
  c.append(avatar(m));
  if (live) { const p = el("span", "pill lv"); p.append(el("i"), "LIVE"); c.append(p); }
  c.append(el("b", "", m.name), el("small", live ? "on" : "", live ? m.live.viewers.toLocaleString() + "명 시청 중" : m.gen));
  const lk = el("div", "lk"); lk.append(lnk("치지직", live ? m.liveUrl : m.chzzk), lnk("유튜브", m.youtube), lnk("X", m.x)); c.append(lk);
  const fv = el("button", "fav" + (fav ? " on" : "")); fv.innerHTML = ICON("star", 16); fv.title = fav ? "즐겨찾기 해제" : "즐겨찾기";
  fv.onclick = async (e) => { e.stopPropagation(); V = await st.fav(m.name); draw(); }; c.append(fv);
  c.onclick = () => open(live ? m.liveUrl : m.chzzk);
  return c;
}
function drawSettings() {
  const s = $("#set"); s.textContent = ""; s.append(el("div", "sec", "보기"));
  const row = (label, opts, cur, on) => { const r = el("div", "r"); r.append(el("span", "", label)); const sg = el("div", "seg"); for (const [v, t] of opts) { const b = el("button", cur === v ? "on" : "", t); b.onclick = () => on(v); sg.append(b); } r.append(sg); s.append(r); };
  row("정렬", [["live", "방송 중 먼저"], ["gen", "기수순"]], O.sort, (v) => { O.sort = v; keep(); draw(); });
  row("즐겨찾기 위로", [[true, "켜기"], [false, "끄기"]], O.favTop, (v) => { O.favTop = v; keep(); draw(); });
  s.append(el("div", "sec", "방송 시작 알림"));
  row("알림 대상", [["fav", "즐겨찾기만"], ["all", "전체"]], V.mode, async (v) => { V = await st.set({ mode: v }); draw(); });
  row("확인 간격", [[1, "1분"], [3, "3분"], [5, "5분"], [10, "10분"]], V.interval, async (v) => { V = await st.set({ interval: v }); draw(); });
}
function draw() {
  const live = V.members.filter(isLive);
  $("#sum").textContent = V.ts ? `${live.length ? live.length + "명 방송 중" : "방송 중인 멤버 없음"} · ${new Date(V.ts).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })} 기준` : "불러오는 중…";
  $("#lcnt").textContent = live.length; $("#lcnt").hidden = !live.length; $("#sumW").classList.toggle("on", live.length > 0);
  $("#ntf").classList.toggle("on", V.notify); setIco($("#ntf"), V.notify ? "bell" : "bellOff", 16); $("#ntf").title = V.notify ? "방송 시작 알림 켜짐" : "방송 시작 알림 꺼짐";
  const lg = $("#live"); lg.textContent = "";
  if (!live.length) lg.append(el("div", "none", V.ts ? "지금 방송 중인 멤버가 없어요" : "불러오는 중…"));
  for (const m of live.sort((a, b) => b.live.viewers - a.live.viewers)) {
    const c = el("div", "oc"); c.style.setProperty("--c", m.color);
    const top = el("div", "top"), who = el("div", "who"); who.append(el("b", "", m.name), el("span", "", m.gen));
    const p = el("span", "pill"); p.append(el("i"), "LIVE"); top.append(avatar(m), who, p);
    const ft = el("div", "ft"); ft.append(el("span", "vw", m.live.viewers.toLocaleString() + "명"), "시청");
    if (m.live.cat) ft.append(el("span", "cat", m.live.cat)); ft.append(el("span", "go", "보러 가기"));
    c.append(top, el("div", "ti", m.live.title || "방송 중"), ft); c.onclick = () => open(m.liveUrl); lg.append(c);
  }
  const hm = $("#offi"); hm.textContent = ""; const h = V.home;
  for (const [l, u] of [["사이트", h.site], ["카페", h.cafe], ["유튜브", h.youtube], ["X", h.x]]) { const b = el("button", "tx", l); b.title = "공식 " + l; b.onclick = () => open(u); hm.append(b); }
  const gens = [...new Set(V.members.map((m) => m.gen))];
  const opts = [["all", "전체"], ...(V.favs.length ? [["fav", "즐겨찾기"]] : []), ...gens.map((g) => [g, g.split(" ")[0]])];
  if (!opts.some((o) => o[0] === F)) F = "all";
  const ch = $("#chips"); ch.textContent = "";
  for (const [v, t] of opts) { const b = el("button", F === v ? "on" : "", t); b.onclick = () => { F = v; ls.set("stFilter", F); draw(); }; ch.append(b); }
  let list = V.members.filter((m) => F === "all" || (F === "fav" ? V.favs.includes(m.name) : m.gen === F));
  if (O.sort === "live") list.sort((a, b) => (isLive(b) - isLive(a)) || (V.members.indexOf(a) - V.members.indexOf(b)));
  if (O.favTop) list.sort((a, b) => V.favs.includes(b.name) - V.favs.includes(a.name));
  const mem = $("#mem"); mem.textContent = ""; for (const m of list) mem.append(tile(m));
  if (!$("#set").hidden) drawSettings();
}
$("#ref").onclick = async () => { $("#ref").classList.add("spin"); V = await st.refresh(); $("#ref").classList.remove("spin"); draw(); };
$("#ntf").onclick = async () => { V = await st.notify(!V.notify); draw(); };
$("#gear").onclick = (e) => { e.stopPropagation(); if (st.openSettings) { st.openSettings(); return; } const s = $("#set"); s.hidden = !s.hidden; if (!s.hidden) drawSettings(); }; // 설정은 브라우저 설정 화면의 스텔라이브 칸으로
document.addEventListener("click", (e) => { if (!e.target.closest("#set")) $("#set").hidden = true; });
st.on("st:state", (v) => { V = v; draw(); });
draw();
