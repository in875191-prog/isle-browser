"use strict";
const $ = (s) => document.querySelector(s);
const api = window.isle;
let state = { tabs: [], activeId: 0, sidebarOpen: false };
let history = [];            // {role, content}
let cur = null;              // 진행 중인 답변 {id, el, text}
let aiSeq = 0;

// ── 상단 버튼 ─────────────────────────────────────────────────
function isYT(u) { return /(^|\.)youtube\.com\/watch/.test((u || "").replace(/^https?:\/\//, "")); }
function render() {
  const a = state.tabs.find((t) => t.id === state.activeId);
  $("#back").disabled = !state.canBack; $("#fwd").disabled = !state.canForward;
  setIco($("#reload"), a?.loading ? "x" : "reload");
  $("#blockedN").textContent = state.blocked > 999 ? "999+" : state.blocked || 0; $("#shield").classList.toggle("hit", (state.blocked || 0) > 0);
  $("#aiBtn").classList.toggle("on", !!state.sidebarOpen);
  $("#leftBtn").classList.toggle("on", !!state.leftOpen);
  document.body.classList.toggle("pinned", !!state.leftOpen);
  $("#sb").hidden = !state.sidebarOpen;
  $("#ntBtns").hidden = !state.onNewTab;
  $("#ytSum").hidden = !(a && isYT(a.url));
  $("#musicBtn").hidden = !(state.music || a && /^https:\/\/(www\.|music\.|m\.)?youtube\.com\/(watch|shorts)|^https:\/\/music\.youtube\.com\//.test(a.url || ""));
  $("#musicStop").hidden = !state.music;
  $("#sb").classList.toggle("isle", state.sbTab === "isle");
  document.querySelectorAll("#sbTabs [data-s]").forEach((b) => b.classList.toggle("on", b.dataset.s === (state.aiSite || "claude")));
  $("#isleBtn").classList.toggle("on", !!state.sidebarOpen && state.sbTab === "isle");
  $("#aiBtn").classList.toggle("on", !!state.sidebarOpen && state.sbTab !== "isle");
  $("#zr").textContent = (state.zoom || 100) + "%"; $("#zoomBox").classList.toggle("on", (state.zoom || 100) !== 100);
  $("#splitBtn").classList.toggle("on", !!state.split);
  const sd = $("#splitDiv"), g = state.split?.geo;
  sd.hidden = !g; if (g) { sd.style.left = g.x + "px"; sd.style.top = g.y + "px"; sd.style.width = g.w + "px"; sd.style.height = g.h + "px"; }
  // 오른쪽 패널: 가장자리 손잡이 · AI 머리 위치 · 화면 구성(오른쪽 막대)
  const b = state.sb, sv = $("#sbDiv");
  sv.hidden = !b; if (b) { sv.style.left = b.x + "px"; sv.style.top = b.y + "px"; sv.style.width = b.w + "px"; sv.style.height = b.h + "px"; $("#sb").style.left = b.sx + "px"; $("#sb").style.width = b.sw + "px"; $("#sb").style.right = "auto"; }
  document.body.classList.toggle("rside", state.side === "right");
  document.body.classList.toggle("pinned", ["vertical", "tidy", "duo"].includes(state.mode) ? !!state.leftOpen : state.mode !== "zen"); // 가장자리 손잡이는 펼치는 막대가 없을 때만
  document.body.classList.toggle("m-top", state.mode === "top"); document.body.classList.toggle("m-zen", state.mode === "zen");
  document.body.classList.toggle("m-line", state.mode === "line"); document.body.classList.toggle("m-dock", state.mode === "dock"); lineFit();
}
/** 한 줄 구성: 왼쪽 단추와 오른쪽 단추 사이의 빈자리를 알려 준다. 끝에는 창을 옮길 자리를 조금 남긴다 */
function lineFit() {
  if (state.mode !== "line" || !api.lineRect) return;
  const d = $("#drag").getBoundingClientRect(), f = $("#find").hidden ? 0 : $("#find").offsetWidth + 10;
  api.lineRect({ x: d.left + 6, w: Math.max(0, d.width - 6 - 44 - f) });
}
new ResizeObserver(() => lineFit()).observe($("#drag")); new MutationObserver(() => lineFit()).observe($("#find"), { attributes: true, attributeFilter: ["hidden"] });
api.on("state", (s) => { state = s; document.documentElement.classList.toggle("noanim", s.anim === false); render(); });
$("#back").onclick = () => api.back(); $("#fwd").onclick = () => api.forward(); $("#reload").onclick = () => api.reload();
$("#leftBtn").onclick = () => api.leftbar(!state.leftOpen);
$("#ntPeek").onclick = () => api.newtabAct("btnPeek");
$("#ntSet").onclick = () => api.newtabAct("btnSettings");
$("#setBtn").onclick = () => api.openSettings();
$("#aiBtn").onclick = () => api.sidebar(!(state.sidebarOpen && state.sbTab !== "isle"), "ai");
$("#isleBtn").onclick = () => api.sidebar(!(state.sidebarOpen && state.sbTab === "isle"), "isle");
document.querySelectorAll("#sbTabs [data-s]").forEach((b) => b.onclick = () => api.aiSite(b.dataset.s));
$("#zm").onclick = () => api.zoom("out"); $("#zp").onclick = () => api.zoom("in"); $("#zr").onclick = () => api.zoom("reset");
$("#musicStop").onclick = () => api.musicStop();
$("#musicBtn").onclick = () => api.musicOpen();
$("#splitBtn").onclick = () => api.splitToggle();
// 화면 나누기: 가운데 줄을 끌어서 비율 조절
(() => {
  const sd = $("#splitDiv"); let drag = false;
  sd.addEventListener("pointerdown", (e) => { drag = true; sd.setPointerCapture(e.pointerId); sd.classList.add("drag"); });
  sd.addEventListener("pointerup", () => { drag = false; sd.classList.remove("drag"); });
  sd.addEventListener("dblclick", () => api.splitRatio(0.5));
  let raf = 0;
  sd.addEventListener("pointermove", (e) => {
    if (!drag || !state.split?.geo) return;
    const g = state.split.geo, x = e.clientX;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(() => api.splitRatio((x - g.x0 - g.w / 2) / (g.areaW - g.w)));
  });
})();
// 오른쪽 패널 너비: 가장자리를 끌어서 (더블클릭 = 400)
(() => {
  const sv = $("#sbDiv"); let drag = false, raf = 0;
  sv.addEventListener("pointerdown", (e) => { drag = true; sv.setPointerCapture(e.pointerId); sv.classList.add("drag"); });
  sv.addEventListener("pointerup", () => { drag = false; sv.classList.remove("drag"); });
  sv.addEventListener("dblclick", () => api.sbWidth(400));
  sv.addEventListener("pointermove", (e) => {
    if (!drag || !state.sb) return;
    const x = e.clientX, b = state.sb, W = window.innerWidth;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(() => api.sbWidth(b.right ? x - 8 - b.w / 2 : W - x - 8 - b.w / 2));
  });
})();
$("#sbClose").onclick = () => api.sidebar(false);
$("#shield").onclick = () => addMsgNote(`지금까지 ${state.blocked || 0}개의 광고·추적기를 막았어요`);
const edge = $("#edge");
edge.addEventListener("mouseenter", () => api.leftHover(true));
function addMsgNote(t) { api.sidebar(true); addMsg("a", t); }

// ── AI 사이드바 ───────────────────────────────────────────────
function esc(s) { return s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])); }
function md(t) {
  let h = esc(t);
  h = h.replace(/```(\w*)\n?([\s\S]*?)```/g, (_m, _l, c) => `<pre><code>${c}</code></pre>`);
  h = h.replace(/`([^`\n]+)`/g, "<code>$1</code>").replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>");
  h = h.replace(/\[(\d{1,2}):(\d{2})(?::(\d{2}))?\]/g, (m, a, b, c) => { const s = c !== undefined ? +a * 3600 + +b * 60 + +c : +a * 60 + +b; return `<span class="ts" data-s="${s}">${m}</span>`; });
  h = h.replace(/^(\s*)[-*•] /gm, "$1• ").replace(/^#{1,4} (.+)$/gm, "<b>$1</b>");
  return h;
}
function addMsg(role, text, cls = "") {
  const empty = $("#msgs .empty"); if (empty) empty.remove();
  const el = document.createElement("div");
  el.className = "m " + (role === "user" ? "u" : "a") + (cls ? " " + cls : "");
  el.innerHTML = role === "user" ? esc(text) : md(text);
  $("#msgs").append(el); $("#msgs").scrollTop = 1e9;
  return el;
}
function resetEmpty() { $("#msgs").innerHTML = '<div class="empty"><b>무엇을 도와드릴까요?</b>페이지를 읽고 요약·번역·질문에 답해요<br>주소창에 <code class="i18n">? 질문</code> 을 써도 돼요</div>'; }
$("#msgs").addEventListener("click", (e) => { const s = e.target.closest?.(".ts"); if (s) api.seek(+s.dataset.s); });
async function ask(opts) {
  if (cur) { api.aiAbort(cur.id); }
  await api.sidebar(true);
  const id = ++aiSeq;
  const shown = opts.q || ({ explain: "선택한 글 설명", translate: "선택한 글 번역", summarize: "선택한 글 요약", polish: "선택한 글 다듬기", page: "이 페이지 물어보기", yt: "▶ 이 영상 요약해 줘" }[opts.mode] || "…");
  addMsg("user", opts.selection ? `${shown}\n\n“${opts.selection.slice(0, 160)}${opts.selection.length > 160 ? "…" : ""}”` : shown);
  const el = addMsg("a", "…");
  cur = { id, el, text: "" };
  const withPage = opts.page ?? (opts.mode ? false : $("#withPage").checked);
  api.aiAsk({ id, q: opts.q, mode: opts.mode, selection: opts.selection, page: withPage, history: opts.mode === "yt" ? [] : history });
  history.push({ role: "user", content: opts.q || shown });
}
api.on("ai-ask", (o) => ask(o));
api.on("ai-chunk", ({ id, text }) => { if (!cur || cur.id !== id) return; cur.text += text; cur.el.innerHTML = md(cur.text); $("#msgs").scrollTop = 1e9; });
api.on("ai-done", ({ id }) => { if (!cur || cur.id !== id) return; history.push({ role: "assistant", content: cur.text || "" }); cur = null; });
api.on("ai-error", ({ id, error }) => { if (!cur || cur.id !== id) return; cur.el.className = "m a err"; cur.el.textContent = error; history.pop(); cur = null; });
$("#askForm").onsubmit = (e) => { e.preventDefault(); const q = $("#ask").value.trim(); if (!q) return; $("#ask").value = ""; $("#ask").style.height = ""; ask({ q }); };
$("#ask").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("#askForm").requestSubmit(); } });
$("#ask").addEventListener("input", () => { const a = $("#ask"); a.style.height = "auto"; a.style.height = Math.min(140, a.scrollHeight) + "px"; });
$("#chips").addEventListener("click", (e) => { const p = e.target.dataset?.p; if (p) ask({ q: p, page: true }); });
$("#clr").onclick = () => { if (cur) api.aiAbort(cur.id); cur = null; history = []; resetEmpty(); };
$("#ytSum").onclick = () => api.aiAsk({ mode: "yt" });
resetEmpty();


// ── 다운로드 버튼 ──
$("#dlBtn").onclick = () => api.dlToggle();
api.on("dlstat", (d) => { const b = $("#dlBtn"); b.hidden = !d.n; b.classList.toggle("act", d.active > 0); $("#dlBar").style.width = d.active ? Math.round(d.p * 100) + "%" : "0"; });

$("#muTab").onclick = () => api.musicTab();

// ── 페이지에서 찾기 (Ctrl+F) ──
(() => {
  const box = document.getElementById("find"), q = document.getElementById("findQ"), n = document.getElementById("findN");
  if (!box) return;
  let last = "";
  const go = (fwd, next) => { const v = q.value; if (!v) { n.textContent = ""; api.find(""); last = ""; return; } api.find(v, fwd, next && v === last); last = v; };
  const close = () => { box.hidden = true; n.textContent = ""; last = ""; api.findStop(); };
  api.on("find-open", () => { box.hidden = false; q.focus(); q.select(); if (q.value) go(true, false); });
  api.on("find-res", (r) => { n.textContent = r.n ? `${r.i}/${r.n}` : "없음"; n.classList.toggle("no", !r.n); });
  q.addEventListener("input", () => go(true, false));
  q.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); go(!e.shiftKey, true); } else if (e.key === "Escape") { e.preventDefault(); close(); } });
  document.getElementById("findNext").onclick = () => go(true, true);
  document.getElementById("findPrev").onclick = () => go(false, true);
  document.getElementById("findX").onclick = close;
  let aid = null; api.on("state", (st) => { if (st && aid !== null && st.activeId !== aid && !box.hidden) close(); if (st) aid = st.activeId; });
})();
