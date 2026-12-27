let dragId = null;
let lastAid = null;
"use strict";
const $ = (s) => document.querySelector(s) || document.createElement("div");
const api = window.isle;
let state = { tabs: [], activeId: 0, leftOpen: false };
function isSpecial(u) { return /^chrome-extension:.*newtab\.html|shell\/(newtab|music|stellive)\.html/.test(u || ""); }
function isSettings(u) { return /shell\/settings\.html/.test(u || ""); }
let listKey = "";
const fullUrl = () => { const a = state.tabs && state.tabs.find((t) => t.id === state.activeId); return a && !isSpecial(a.url) ? (isSettings(a.url) ? "isle://settings" : a.url) : ""; };
/** 깔끔 · 앱·탭 나눔에서는 사이트 이름만 보여 주고, 누르면 전체 주소가 나온다 */
const shortUrl = () => { const u = fullUrl(); if (!["tidy", "duo"].includes(state.mode) || !/^https?:/.test(u)) return u; try { return new URL(u).host.replace(/^www\./, ""); } catch { return u; } };
$("#addr").addEventListener("focus", () => { if ($("#addr").value && $("#addr").value === shortUrl()) { $("#addr").value = fullUrl(); setTimeout(() => $("#addr").select(), 0); } });
$("#addr").addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== $("#addr") && $("#addr").value === fullUrl()) $("#addr").value = shortUrl(); }, 120));
function render() {
  const list = $("#tabList"), k = JSON.stringify([state.tabs, state.activeId]), same = k === listKey; listKey = k;
  if (!same) list.textContent = ""; // 달라진 것이 있을 때만 다시 그린다 (불러오는 중에 누른 것이 사라지지 않게)
  for (const t of same ? [] : state.tabs) {
    const d = document.createElement("div");
    d.className = "tab" + (t.id === state.activeId ? " on" : "") + (t.sleeping ? " sleep" : "") + (t.loading ? " load" : "");
    const fv = t.favicon && !t.loading ? Object.assign(document.createElement("img"), { src: t.favicon }) : Object.assign(document.createElement("span"), { className: "fv", textContent: t.loading ? "" : "•" });
    fv.onerror = () => { fv.replaceWith(Object.assign(document.createElement("span"), { className: "fv", textContent: "•" })); };
    const ttl = Object.assign(document.createElement("span"), { className: "ttl", textContent: t.title || "새 탭" });
    d.append(fv, ttl);
    if (t.audible) d.append(Object.assign(document.createElement("span"), { className: "aud", innerHTML: ICON("vol", 14) }));
    const x = Object.assign(document.createElement("button"), { className: "x", innerHTML: ICON("x", 14) });
    x.onclick = (e) => { e.stopPropagation(); api.closeTab(t.id); };
    const sp = Object.assign(document.createElement("button"), { className: "x", innerHTML: ICON("split", 14), title: "오른쪽에 나란히 열기" });
    sp.onclick = (e) => { e.stopPropagation(); api.splitWith(t.id); };
    if (t.id !== state.activeId) d.append(sp);
    d.append(x);
    d.onclick = () => api.selectTab(t.id);
    d.onauxclick = (e) => { if (e.button === 1) api.closeTab(t.id); };
    // 끌어서 순서 바꾸기
    d.draggable = true;
    d.ondragstart = (e) => { dragId = t.id; d.classList.add("drag"); e.dataTransfer.effectAllowed = "move"; };
    d.ondragend = () => { dragId = null; d.classList.remove("drag"); list.querySelectorAll(".dropA,.dropB").forEach((x) => x.classList.remove("dropA", "dropB")); };
    d.ondragover = (e) => { if (dragId == null || dragId === t.id) return; e.preventDefault(); const r = d.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2; d.classList.toggle("dropB", after); d.classList.toggle("dropA", !after); };
    d.ondragleave = () => d.classList.remove("dropA", "dropB");
    d.ondrop = (e) => { e.preventDefault(); const after = d.classList.contains("dropB"); d.classList.remove("dropA", "dropB"); if (dragId != null && dragId !== t.id) api.moveTab(dragId, t.id, after); };
    list.append(d);
  }
  const a = state.tabs.find((t) => t.id === state.activeId);
  if (lastAid !== state.activeId && document.activeElement === $("#addr")) $("#addr").blur();
  lastAid = state.activeId;
  if (document.activeElement !== $("#addr")) $("#addr").value = shortUrl();
  $("#pin").classList.toggle("on", !!state.leftOpen);
}
api.on("state", (s) => { state = s; document.documentElement.classList.toggle("noanim", s.anim === false); render(); renderQuick(); profDraw(); document.body.classList.toggle("rside", s.side === "right"); document.body.classList.toggle("slim", s.mode === "slim" && !s.leftHover); for (const m of ["tidy", "duo"]) document.body.classList.toggle(m, s.mode === m); document.body.classList.toggle("over", !s.leftOpen); });
api.on("focus-url", () => { setTimeout(() => { const a = state.tabs && state.tabs.find((t) => t.id === state.activeId); $("#addr").value = a && !isSpecial(a.url) ? (isSettings(a.url) ? "isle://settings" : a.url) : ""; $("#addr").focus(); $("#addr").select(); }, 60); });
// 마우스가 왼쪽 바 밖으로 나가면 닫는다 (주소·일정 입력 중이거나 고정돼 있으면 그대로)
let inside = false;
const busy = () => { const e = document.activeElement; return e && (e.id === "addr" || e.id === "cAdd" || !!e.closest?.("#profMenu")) || !$("#profMenu").hidden; };
document.documentElement.addEventListener("mouseenter", () => { inside = true; api.leftHover(true); });
document.documentElement.addEventListener("mouseleave", () => { inside = false; if (!busy()) api.leftHover(false); });
for (const id of ["#addr", "#cAdd"]) $(id).addEventListener("blur", () => { if (!inside) api.leftHover(false); });
const APPS = [["Gmail", "https://mail.google.com"], ["드라이브", "https://drive.google.com"], ["문서", "https://docs.google.com"], ["캘린더", "https://calendar.google.com"], ["지도", "https://maps.google.com"], ["포토", "https://photos.google.com"], ["번역", "https://translate.google.com"], ["Meet", "https://meet.google.com"], ["네이버", "https://www.naver.com"], ["GitHub", "https://github.com"]];
for (const [n, u] of APPS) { const b = Object.assign(document.createElement("button"), { textContent: n }); b.onclick = () => api.nav(u); $("#apps").append(b); }
$("#moreBtn").insertAdjacentHTML("beforeend", ICON("down", 14));
$("#moreBtn").onclick = () => { const o = $("#apps").hidden; $("#apps").hidden = !o; $("#moreBtn span").textContent = o ? "앱 접기" : "앱 더보기"; $("#moreBtn").classList.toggle("open", o); };
if (api.edition === "lite") { $("#stl").remove(); document.documentElement.classList.add("lite"); }
else $("#stl").onclick = () => api.stelliveTab();
$("#acct").onclick = () => api.nav("https://myaccount.google.com");
$("#isl").onclick = () => api.islandToggle();
$("#pin").onclick = () => api.leftbar(!state.leftOpen);
$("#openSet").onclick = () => api.openSettings();
$("#newTab").onclick = () => api.newTab();
const DEF_Q = [["G", "https://www.google.com"], ["▶", "https://www.youtube.com"], ["Z", "https://chzzk.naver.com"], ["GPT", "https://chatgpt.com"], ["C", "https://claude.ai"]];
let qKey = "";
function letterColor(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 45% 45%)`; }
function renderQuick() {
  const list = (state.shortcuts && state.shortcuts.length) ? state.shortcuts : DEF_Q.map(([n, u]) => ({ name: n, url: u, glyph: n }));
  const key = JSON.stringify(list); if (key === qKey) return; qKey = key;
  const q = $("#quick"); q.textContent = "";
  for (const s of list) {
    let host = ""; try { host = new URL(s.url).hostname; } catch {}
    const b = document.createElement("button"); b.className = "qk"; b.title = (s.name || host) + " — " + host;
    const ic = document.createElement("span"); ic.className = "qi";
    if (s.glyph) ic.textContent = s.glyph;
    else {
      const img = document.createElement("img"); img.alt = ""; img.width = 20; img.height = 20; img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;
      img.onerror = () => { img.remove(); ic.textContent = (s.name || host)[0]?.toUpperCase() || "?"; ic.style.color = letterColor(host); };
      ic.append(img);
    }
    const lb = document.createElement("span"); lb.className = "ql"; lb.textContent = s.glyph ? "" : (s.name || host);
    if (!s.glyph) b.append(ic, lb); else b.append(ic);
    b.onclick = () => api.quickOpen(s.url); q.append(b);
  }
  const add = document.createElement("button"); add.className = "qk qadd"; add.title = "지금 보는 페이지를 바로가기에 추가"; add.textContent = "+";
  add.onclick = async () => { const ok = await api.shortcutAdd(); add.textContent = ok ? "✓" : "!"; setTimeout(() => (add.textContent = "+"), 1200); };
  q.append(add);
}
// ── 주소창 추천: suggest.js 를 같이 쓴다 ──
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
attachSuggest($("#addr"), $("#sugg"), { after: () => { $("#addr").blur(); }, escape: () => { $("#addr").blur(); render(); } });

// ── 계정 바꾸기 ──
function profDraw() {
  const p = state.profile || { name: "기본", color: "#7c5cf0" };
  // 왼쪽 위 로고 자리에 계정 사진 · 이름 (사진이 없으면 섬 로고, 이름이 '기본'이거나 없으면 '섬')
  const nm = p.name && p.name.trim() && p.name !== "기본" ? p.name.trim() : "섬";
  const mk = document.querySelector(".lmark"), nb = document.querySelector(".lname b");
  if (mk) { mk.style.background = p.avatar ? `center/cover url("${p.avatar}")` : ""; mk.classList.toggle("pic", !!p.avatar); mk.title = `계정: ${p.name || "기본"} — 눌러서 바꾸기`; }
  if (nb) { nb.textContent = nm; nb.title = nm; }
  const d = $("#profDot"); d.style.background = p.avatar ? `center/cover url("${p.avatar}")` : p.color; d.classList.toggle("pic", !!p.avatar); $("#profName").textContent = p.name;
  $("#profBtn").title = `계정: ${p.name} — 눌러서 바꾸기`;
}
function profMenu(show) {
  const m = $("#profMenu");
  if (!show) { m.hidden = true; return; }
  const ps = state.profiles || [], cur = state.profile && state.profile.id;
  m.innerHTML = '<div class="ph">계정</div>';
  for (const p of ps) {
    const b = document.createElement("button"); b.className = "pi";
    b.innerHTML = `<i${p.avatar ? ' class="pic"' : ""}></i><b>${esc(p.name)}</b>${p.id === cur ? "<em>사용 중</em>" : ""}`; b.querySelector("i").style.background = p.avatar ? `center/cover url("${p.avatar}")` : p.color;
    b.onclick = async () => { m.hidden = true; if (p.id !== cur) await api.profSwitch(p.id); };
    m.append(b);
  }
  m.insertAdjacentHTML("beforeend", '<div class="sep"></div>');
  const add = document.createElement("button"); add.className = "pa"; add.innerHTML = ICON("plus", 14) + "새 계정 만들기";
  add.onclick = () => {
    const inp = Object.assign(document.createElement("input"), { placeholder: "계정 이름 (예: 업무) · Enter", maxLength: 20 });
    add.replaceWith(inp); inp.focus();
    inp.addEventListener("keydown", async (e) => {
      if (e.isComposing) return;
      if (e.key === "Escape") { m.hidden = true; return; }
      if (e.key !== "Enter") return;
      const r = await api.profAdd(inp.value); if (r && r.ok) { m.hidden = true; await api.profSwitch(r.id); } else if (r && r.m) inp.placeholder = r.m, inp.value = "";
    });
  };
  const mg = document.createElement("button"); mg.className = "pa"; mg.innerHTML = ICON("cog", 14) + "계정 관리";
  mg.onclick = () => { m.hidden = true; api.openSettings("account"); };
  m.append(add, mg); m.hidden = false;
}
$("#profBtn").addEventListener("click", (e) => { e.stopPropagation(); profMenu($("#profMenu").hidden); });
for (const s of [".lmark", ".lname"]) { const el = document.querySelector(s); if (el) el.addEventListener("click", (e) => { e.stopPropagation(); profMenu($("#profMenu").hidden); }); }
document.addEventListener("mousedown", (e) => { const m = $("#profMenu"); if (!m.hidden && !m.contains(e.target) && !e.target.closest("#profBtn, .lmark, .lname")) m.hidden = true; });

$("#addr").addEventListener("focus", () => $("#addr").select());
$("#addr").addEventListener("input", () => $("#addrWrap").classList.toggle("ai", /^(\?|ai\s|\/ai\s|ㅇㅇ\s)/i.test($("#addr").value)));


// ── 한국 달력 (공휴일·대체공휴일 내장 + 내 일정) ─────────────────
const HOL = {
  "2026-01-01": "신정", "2026-02-16": "설날 연휴", "2026-02-17": "설날", "2026-02-18": "설날 연휴", "2026-03-01": "삼일절", "2026-03-02": "대체공휴일(삼일절)",
  "2026-05-01": "근로자의 날", "2026-05-05": "어린이날", "2026-05-24": "부처님오신날", "2026-05-25": "대체공휴일(부처님오신날)", "2026-06-03": "지방선거일", "2026-06-06": "현충일",
  "2026-08-15": "광복절", "2026-08-17": "대체공휴일(광복절)", "2026-09-24": "추석 연휴", "2026-09-25": "추석", "2026-09-26": "추석 연휴", "2026-09-28": "대체공휴일(추석)",
  "2026-10-03": "개천절", "2026-10-05": "대체공휴일(개천절)", "2026-10-09": "한글날", "2026-12-25": "성탄절",
  "2027-01-01": "신정", "2027-02-06": "설날 연휴", "2027-02-07": "설날", "2027-02-08": "설날 연휴", "2027-02-09": "대체공휴일(설날)", "2027-03-01": "삼일절",
  "2027-05-01": "근로자의 날", "2027-05-05": "어린이날", "2027-05-13": "부처님오신날", "2027-06-06": "현충일", "2027-08-15": "광복절", "2027-08-16": "대체공휴일(광복절)",
  "2027-09-14": "추석 연휴", "2027-09-15": "추석", "2027-09-16": "추석 연휴", "2027-10-03": "개천절", "2027-10-04": "대체공휴일(개천절)", "2027-10-09": "한글날", "2027-10-11": "대체공휴일(한글날)",
  "2027-12-25": "성탄절", "2027-12-27": "대체공휴일(성탄절)",
};
const pad = (n) => String(n).padStart(2, "0");
const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
let events = {}; try { events = JSON.parse(localStorage.getItem("isle.events") || "{}"); } catch {}
const saveEv = () => { try { localStorage.setItem("isle.events", JSON.stringify(events)); } catch {} };
let view = new Date(); view.setDate(1);
let sel = key(new Date());
let wk = true; try { wk = localStorage.getItem("isle.calMonth") !== "1"; } catch {}
const selDate = () => { const [a, b, c] = sel.split("-").map(Number); return new Date(a, b - 1, c); };
function drawCal() {
  const y = view.getFullYear(), m = view.getMonth(), todayK = key(new Date());
  $("#cTitle").textContent = `${y}년 ${m + 1}월`;
  const g = $("#cGrid"); g.textContent = "";
  "일월화수목금토".split("").forEach((c, i) => g.append(Object.assign(document.createElement("div"), { className: "w" + (i === 0 ? " sun" : i === 6 ? " sat" : ""), textContent: c })));
  $("#cal").classList.toggle("wk", wk);
  const sd0 = selDate(), start = wk ? new Date(sd0.getFullYear(), sd0.getMonth(), sd0.getDate() - sd0.getDay()) : new Date(y, m, 1 - new Date(y, m, 1).getDay());
  if (wk) $("#cTitle").textContent = `${sd0.getFullYear()}년 ${sd0.getMonth() + 1}월`;
  for (let i = 0; i < (wk ? 7 : 42); i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), k = key(d), dow = d.getDay();
    if (!wk && i >= 35 && d.getMonth() !== m) break;
    const el = Object.assign(document.createElement("div"), { textContent: d.getDate(), title: HOL[k] || "" });
    el.className = "d" + (d.getMonth() !== m ? " o" : "") + (dow === 0 ? " sun" : dow === 6 ? " sat" : "") + (HOL[k] && !/근로자/.test(HOL[k]) ? " hol" : "") + (k === todayK ? " today" : "") + (k === sel ? " sel" : "") + (events[k]?.length ? " ev" : "");
    el.dataset.w = "일월화수목금토"[dow]; el.onclick = () => { sel = k; if (d.getMonth() !== m) { view = new Date(d.getFullYear(), d.getMonth(), 1); } drawCal(); };
    g.append(el);
  }
  const [sy, sm, sd] = sel.split("-").map(Number), sdt = new Date(sy, sm - 1, sd);
  $("#cDayT").textContent = `${sm}월 ${sd}일 (${"일월화수목금토"[sdt.getDay()]})`;
  if (HOL[sel]) $("#cDayT").append(Object.assign(document.createElement("i"), { textContent: HOL[sel] }));
  const ev = $("#cEv"); ev.textContent = "";
  (events[sel] || []).forEach((t, i) => {
    const r = document.createElement("div"), s = Object.assign(document.createElement("span"), { textContent: t }), x = Object.assign(document.createElement("button"), { textContent: "✕" });
    x.onclick = () => { events[sel].splice(i, 1); if (!events[sel].length) delete events[sel]; saveEv(); drawCal(); };
    r.append(s, x); ev.append(r);
  });
}
$("#cPrev").onclick = () => { if (wk) { const d = selDate(); d.setDate(d.getDate() - 7); sel = key(d); view = new Date(d.getFullYear(), d.getMonth(), 1); } else view = new Date(view.getFullYear(), view.getMonth() - 1, 1); drawCal(); };
$("#cNext").onclick = () => { if (wk) { const d = selDate(); d.setDate(d.getDate() + 7); sel = key(d); view = new Date(d.getFullYear(), d.getMonth(), 1); } else view = new Date(view.getFullYear(), view.getMonth() + 1, 1); drawCal(); };
$("#cToday").onclick = () => { const n = new Date(); view = new Date(n.getFullYear(), n.getMonth(), 1); sel = key(n); drawCal(); };
$("#cFold").onclick = () => { wk = !wk; try { localStorage.setItem("isle.calMonth", wk ? "" : "1"); } catch {} $("#cFold").title = wk ? "한 달 보기" : "한 주 보기"; drawCal(); };
$("#cFold").title = wk ? "한 달 보기" : "한 주 보기";
$("#cAdd").addEventListener("keydown", (e) => { if (e.key !== "Enter" || e.isComposing) return; const t = $("#cAdd").value.trim(); if (!t) return; (events[sel] ||= []).push(t); $("#cAdd").value = ""; saveEv(); drawCal(); });
drawCal();


// ── 날씨 카드 (눌러서 새 탭 날씨 효과 켜기/끄기) ──
(() => {
  const NAME = (c) => ({ 0: "맑음", 1: "대체로 맑음", 2: "구름 조금", 3: "흐림", 45: "안개", 48: "안개", 51: "이슬비", 53: "이슬비", 55: "이슬비", 56: "얼어붙는 비", 57: "얼어붙는 비", 61: "비", 63: "비", 65: "강한 비", 66: "얼어붙는 비", 67: "얼어붙는 비", 71: "눈", 73: "눈", 75: "강한 눈", 77: "싸락눈", 80: "소나기", 81: "소나기", 82: "강한 소나기", 85: "눈보라", 86: "눈보라", 95: "뇌우", 96: "뇌우·우박", 99: "뇌우·우박" })[c] || "날씨";
  const G = (c) => c <= 1 ? "☀" : c <= 3 ? "☁" : c <= 48 ? "≋" : c <= 67 ? "☂" : c <= 77 ? "❄" : c <= 82 ? "☂" : c <= 86 ? "❄" : "⚡";
  const card = document.getElementById("wxc"); if (!card || !api.wx) return;
  let bad = false, retryT = 0;
  const draw = (w) => {
    card.hidden = false; bad = !w || !!w.error;
    card.classList.toggle("bad", bad); card.classList.toggle("off", !bad && w.fx === false);
    if (bad) {
      document.getElementById("wxG").textContent = "☁"; document.getElementById("wxT").textContent = "—";
      document.getElementById("wxN").textContent = (w && w.error) || "날씨를 불러오는 중이에요"; document.getElementById("wxC").textContent = "날씨"; document.getElementById("wxH").textContent = "눌러서 다시";
      card.title = "눌러서 날씨 다시 불러오기";
      clearTimeout(retryT); retryT = setTimeout(load, 60000); return;
    }
    card.title = "눌러서 날씨 효과 켜고 끄기";
    document.getElementById("wxG").textContent = G(w.code); document.getElementById("wxT").textContent = w.temp + "°";
    document.getElementById("wxN").textContent = NAME(w.code); document.getElementById("wxC").textContent = (w.city || "현재 위치") + (w.guess ? " (대략)" : ""); document.getElementById("wxH").textContent = "최고 " + w.hi + "° · 최저 " + w.lo + "°";
  };
  const load = () => api.wx().then(draw).catch(() => draw(null));
  card.onclick = () => (bad ? (document.getElementById("wxN").textContent = "불러오는 중…", api.wxRetry().then(draw)) : api.fxToggle().then(load)).catch(() => {});
  load(); setInterval(load, 10 * 60000);
})();

// 탭 개수 (탭 목록이 바뀔 때마다)
(() => { const n = document.getElementById("tabN"), L = document.getElementById("tabList"); if (!n || !L) return; const up = () => { const c = L.querySelectorAll(".tab").length; n.textContent = c ? c : ""; }; new MutationObserver(up).observe(L, { childList: true }); up(); })();

// CPU · 메모리 칸 (화면이 보일 때만 3초마다, 설정에서 끄면 숨김)
(() => {
  const box = document.getElementById("sysc"); if (!box || !api.sys) return;
  const cpu = document.getElementById("sbCpu"), mem = document.getElementById("sbMem");
  const set = (el, p) => { el.querySelector(".sfill").style.height = p + "%"; el.querySelector(".sv").textContent = p + "%"; el.classList.toggle("hot", p >= 85); };
  let t = 0;
  const tick = async () => {
    clearTimeout(t); t = 0; if (document.hidden) return;
    try {
      const r = await api.sys(); box.hidden = !r || r.on === false;
      if (!box.hidden) {
        if (r.cpu != null) set(cpu, Math.max(0, Math.min(100, r.cpu)));
        const p = Math.round(r.used / r.total * 100); set(mem, p);
        mem.querySelector(".ss").textContent = (r.used / 1073741824).toFixed(1) + "/" + Math.round(r.total / 1073741824) + "GB";
      }
    } catch {}
    t = setTimeout(tick, box.hidden ? 10000 : 3000);
  };
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !t) tick(); });
  tick();
})();

// 아이콘 막대에서 검색 칸을 누르면 넓혀서 바로 입력
$("#addrWrap").addEventListener("mousedown", () => { if (document.body.classList.contains("slim")) { api.leftHover(true); setTimeout(() => $("#addr").focus(), 60); } });
