"use strict";
// 주소창 추천 (열린 탭 · 바로가기 · 검색어) — 왼쪽 막대와 가로 탭 막대가 같이 쓴다
function attachSuggest(input, box, opt = {}) {
  const api = window.isle;
  const sg = { items: [], on: -1, seq: 0, t: 0 };
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const setOpen = (v) => { if (box.hidden === !v) return; box.hidden = !v; if (opt.onToggle) opt.onToggle(v); };
  function hide() { sg.items = []; sg.on = -1; setOpen(false); }
  function draw(q) {
    box.textContent = "";
    if (!sg.items.length) { setOpen(false); return; }
    const lq = q.toLowerCase();
    sg.items.forEach((it, i) => {
      const d = document.createElement("div"); d.className = "sg" + (i === sg.on ? " on" : ""); d.setAttribute("role", "option");
      const label = it.type === "q" ? it.text : it.title;
      const k = label.toLowerCase().indexOf(lq);
      const html = it.type === "q" && label.toLowerCase().startsWith(lq) ? esc(label.slice(0, q.length)) + "<b>" + esc(label.slice(q.length)) + "</b>" : k >= 0 && lq ? esc(label.slice(0, k)) + "<b>" + esc(label.slice(k, k + q.length)) + "</b>" + esc(label.slice(k + q.length)) : esc(label);
      d.innerHTML = `<span class="si">${window.ICON ? ICON(it.type === "q" ? "search" : it.type === "tab" ? "side" : "star", 14) : ""}</span><span class="st">${html}</span>${it.type === "tab" ? '<span class="sk">열린 탭</span>' : it.type === "site" ? '<span class="sk">바로가기</span>' : ""}`;
      d.addEventListener("mousedown", (e) => { e.preventDefault(); pick(i); });
      box.append(d);
    });
    setOpen(true);
  }
  function pick(i) {
    const it = sg.items[i]; if (!it) return;
    hide();
    if (it.type === "tab") api.selectTab(it.id); else if (it.type === "site") api.nav(it.url); else api.nav(it.text);
    if (opt.after) opt.after();
  }
  input.addEventListener("input", () => {
    const q = input.value.trim(); clearTimeout(sg.t);
    if (!q || /^(\?|ai\s|\/ai\s|ㅇㅇ\s)/i.test(q)) { sg.seq++; hide(); return; }
    const my = ++sg.seq;
    sg.t = setTimeout(async () => {
      let r = null; try { r = await api.suggest(q); } catch {}
      if (my !== sg.seq || document.activeElement !== input) return; // 늦게 온 옛 결과는 버린다
      sg.items = (r && r.items) || []; sg.on = -1; draw(q);
    }, 110);
  });
  input.addEventListener("blur", () => { sg.seq++; setTimeout(hide, 80); });
  input.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    const open = !box.hidden && sg.items.length;
    if (open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault(); const n = sg.items.length;
      sg.on = e.key === "ArrowDown" ? (sg.on + 1) % n : (sg.on <= 0 ? n - 1 : sg.on - 1);
      const it = sg.items[sg.on]; if (it.type === "q") input.value = it.text;
      draw(it.type === "q" ? it.text : input.value.trim()); return;
    }
    if (e.key === "Enter") { e.preventDefault(); if (open && sg.on >= 0) { pick(sg.on); return; } sg.seq++; hide(); api.nav(input.value); if (opt.after) opt.after(); }
    if (e.key === "Escape") { if (open) { hide(); return; } if (opt.escape) opt.escape(); }
  });
  return { hide };
}
