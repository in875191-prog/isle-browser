"use strict";
// 가로 탭 구성: 주소창 + 탭 줄 (위쪽 막대 아래 한 줄)
const $ = (s) => document.querySelector(s);
const api = window.isle;
let state = { tabs: [], activeId: 0 }, dragId = null, lastAid = null, listKey = "", qKey = "";
const full = () => { const a = state.tabs.find((t) => t.id === state.activeId); return a && !isSpecial(a.url) ? (isSettings(a.url) ? "isle://settings" : a.url) : ""; };
/** 한 줄 · 아래 독에서는 자리가 좁아 사이트 이름만 보여 주고, 누르면 전체 주소가 나온다 */
const shortUrl = () => { const u = full(); if (!["line", "dock"].includes(state.mode) || !/^https?:/.test(u)) return u; try { return new URL(u).host.replace(/^www\./, ""); } catch { return u; } };
const isSpecial = (u) => /^chrome-extension:.*newtab\.html|shell\/(newtab|music|stellive)\.html/.test(u || "");
const isSettings = (u) => /shell\/settings\.html/.test(u || "");
document.querySelectorAll("[data-i]").forEach((e) => { e.innerHTML = ICON(e.dataset.i, +e.dataset.s || 16); });

function render() {
  const strip = $("#strip"), keep = strip.scrollLeft, k = JSON.stringify([state.tabs, state.activeId]), same = k === listKey; listKey = k; if (!same) strip.textContent = "";
  for (const t of same ? [] : state.tabs) {
    const d = document.createElement("div");
    d.className = "bt" + (t.id === state.activeId ? " on" : "") + (t.sleeping ? " sleep" : "") + (t.loading ? " load" : "");
    d.title = t.title || "새 탭";
    const fv = t.favicon && !t.loading ? Object.assign(document.createElement("img"), { src: t.favicon }) : Object.assign(document.createElement("span"), { className: "fv", textContent: t.loading ? "" : "•" });
    fv.onerror = () => fv.replaceWith(Object.assign(document.createElement("span"), { className: "fv", textContent: "•" }));
    d.append(fv, Object.assign(document.createElement("span"), { className: "ttl", textContent: t.title || "새 탭" }));
    if (t.audible) d.append(Object.assign(document.createElement("span"), { className: "aud", innerHTML: ICON("vol", 13) }));
    const x = Object.assign(document.createElement("span"), { className: "x", innerHTML: ICON("x", 13), title: "닫기" });
    x.onclick = (e) => { e.stopPropagation(); api.closeTab(t.id); };
    d.append(x);
    d.onclick = () => api.selectTab(t.id);
    d.onauxclick = (e) => { if (e.button === 1) api.closeTab(t.id); };
    d.draggable = true;
    d.ondragstart = (e) => { dragId = t.id; d.classList.add("drag"); e.dataTransfer.effectAllowed = "move"; };
    d.ondragend = () => { dragId = null; strip.querySelectorAll(".bt").forEach((x) => x.classList.remove("drag", "dropA", "dropB")); };
    d.ondragover = (e) => { if (dragId == null || dragId === t.id) return; e.preventDefault(); const r = d.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2; d.classList.toggle("dropB", after); d.classList.toggle("dropA", !after); };
    d.ondragleave = () => d.classList.remove("dropA", "dropB");
    d.ondrop = (e) => { e.preventDefault(); const after = d.classList.contains("dropB"); d.classList.remove("dropA", "dropB"); if (dragId != null && dragId !== t.id) api.moveTab(dragId, t.id, after); };
    strip.append(d);
  }
  strip.scrollLeft = keep;
  if (lastAid !== state.activeId) { const on = strip.querySelector(".bt.on"); if (on) on.scrollIntoView({ block: "nearest", inline: "nearest" }); }
  if (lastAid !== state.activeId && document.activeElement === $("#addr")) $("#addr").blur();
  lastAid = state.activeId;
  if (document.activeElement !== $("#addr")) $("#addr").value = shortUrl();
}
/** 아래 독의 앱 단추 */
function apps() {
  const list = state.mode === "dock" ? (state.shortcuts && state.shortcuts.length ? state.shortcuts : [["G", "https://www.google.com"], ["▶", "https://www.youtube.com"], ["Z", "https://chzzk.naver.com"]].map(([g, url]) => ({ glyph: g, name: "", url }))).slice(0, 8) : [], k = JSON.stringify(list); if (k === qKey) return; qKey = k;
  const q = $("#bq"); q.textContent = "";
  for (const s of list) {
    let host = ""; try { host = new URL(s.url).hostname; } catch {}
    const b = Object.assign(document.createElement("button"), { title: s.name || host }), l = () => { b.textContent = s.glyph || (s.name || host)[0]?.toUpperCase() || "?"; };
    if (s.glyph) l(); else { const im = Object.assign(new Image(), { alt: "", src: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64` }); im.onerror = l; b.append(im); }
    b.onclick = () => api.quickOpen(s.url); q.append(b);
  }
}
api.on("state", (s) => { state = s; document.documentElement.classList.toggle("noanim", s.anim === false); for (const m of ["line", "dock"]) document.body.classList.toggle(m, s.mode === m); render(); apps(); });
api.on("focus-url", () => { setTimeout(() => { $("#addr").focus(); $("#addr").select(); }, 30); });
$("#bNew").onclick = () => api.newTab();
$("#strip").addEventListener("wheel", (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { $("#strip").scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
$("#strip").addEventListener("dblclick", (e) => { if (e.target === $("#strip")) api.newTab(); });
$("#addr").addEventListener("focus", () => { if ($("#addr").value === shortUrl()) $("#addr").value = full(); $("#addr").select(); });
$("#addr").addEventListener("input", () => $("#baddr").classList.toggle("ai", /^(\?|ai\s|\/ai\s|ㅇㅇ\s)/i.test($("#addr").value)));
$("#addr").addEventListener("blur", () => { setTimeout(() => { if (document.activeElement !== $("#addr")) $("#addr").value = shortUrl(); }, 120); });
// 추천 목록이 열리면 이 화면을 아래로 늘려 웹 화면 위에 띄운다
attachSuggest($("#addr"), $("#sugg"), { onToggle: (open) => api.barOpen(open), after: () => $("#addr").blur(), escape: () => { $("#addr").blur(); render(); } });
// 늘어난 빈 곳을 누르면 닫는다
document.addEventListener("mousedown", (e) => { if (!e.target.closest("#bar")) { $("#addr").blur(); api.barOpen(false); } });
