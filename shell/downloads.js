"use strict";
const $ = (s) => document.querySelector(s);
const sz = (n) => !n ? "0 B" : n < 1024 ? Math.round(n) + " B" : n < 1048576 ? (n / 1024).toFixed(0) + " KB" : n < 1073741824 ? (n / 1048576).toFixed(1) + " MB" : (n / 1073741824).toFixed(2) + " GB";
const dur = (s) => s < 1 ? "1초" : s < 60 ? Math.ceil(s) + "초" : s < 3600 ? Math.floor(s / 60) + "분 " + Math.round(s % 60) + "초" : Math.floor(s / 3600) + "시간 " + Math.round(s % 3600 / 60) + "분";
const P = { file: '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/>', img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 9"/>', vid: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5l5 2.5-5 2.5z"/>', aud: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>', zip: '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M10 8h2M10 12h2M10 16h2"/>', exe: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>',
  show: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>', del: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/>', pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 4l13 8-13 8z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', again: '<path d="M20 11a8 8 0 10-2.3 6.300M20 5v6h-6"/>' };
const svg = (k) => '<svg viewBox="0 0 24 24">' + P[k] + '</svg>';
const kind = (n) => { const e = ((/\.(\w+)$/.exec(n) || [])[1] || "").toLowerCase(); return [/^(png|jpe?g|gif|webp|svg|bmp|avif)$/.test(e) ? "img" : /^(mp4|mkv|webm|avi|mov)$/.test(e) ? "vid" : /^(mp3|wav|flac|m4a|ogg)$/.test(e) ? "aud" : /^(zip|7z|rar|tar|gz)$/.test(e) ? "zip" : /^(exe|msi)$/.test(e) ? "exe" : "file", e.slice(0, 4)]; };
const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const set = (e, x) => { if (e._t !== x) { e._t = x; e.textContent = x; } };

/* ───────── 점으로 보는 진행 상황 ─────────
   받는 만큼 왼쪽에서 물결이 차오르고, 다 받으면 밝은 빛이 한 번 지나간다.
   점은 미리 그려 둔 그림을 찍기만 하고, 1초에 30번만 그리며, 보이지 않으면 멈춘다 */
let anim = true, dots_ = true, askDel = true, open = true, pal = null, atlas = new Map();
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const rgb = (v) => { const c = mk("i"); c.style.color = v; document.body.append(c); const m = getComputedStyle(c).color.match(/[\d.]+/g).map(Number); c.remove(); return m; };
const colors = () => { const s = getComputedStyle(document.documentElement), g = (k) => rgb(s.getPropertyValue(k).trim() || "#888"); pal = { acc: g("--acc"), mut: g("--mut"), dark: g("--surface")[0] < 110 }; atlas.clear(); };
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { colors(); for (const o of rows.values()) if (o.sea) o.sea.bg = null; kick(true); });
const mixc = (a, b, p) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * p), css = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const G = 6, ROWS = 8, LV = 8, FIN = 1300, TICK = 1000 / 30; // 점 간격, 줄 수, 밝기 단계, 완료 표시 시간
const foamOf = () => pal.dark ? [255, 255, 255] : mixc(pal.acc, [255, 255, 255], .45);
// 밝기(가로) × 물결(세로) 단계별 점을 한 장에 그려 둔다. hold = 멈췄을 때의 흐린 색
function dots(d, hold) {
  const key = d + (hold ? "h" : "r"); let cv = atlas.get(key); if (cv) return cv;
  const s = Math.ceil(G * d); cv = document.createElement("canvas"); cv.width = s * LV; cv.height = s * LV; cv.s = s; const c = cv.getContext("2d"), sea = mixc(pal.acc, pal.mut, hold ? .75 : 0), foam = foamOf();
  for (let y = 0; y < LV; y++) for (let x = 0; x < LV; x++) { const near = x / (LV - 1), sw = y / (LV - 1); c.fillStyle = css(mixc(sea, foam, hold ? 0 : near * .75), Math.min(1, .55 + .35 * sw + near * .3)); c.beginPath(); c.arc((x + .5) * s, (y + .5) * s, (1.35 + (hold ? 0 : .45 * sw + near * .35)) * d, 0, 6.3); c.fill(); }
  atlas.set(key, cv); return cv;
}
class Sea {
  constructor(cv) { this.cv = cv; this.c = cv.getContext("2d"); this.p = 0; this.to = 0; this.sp = 0; this.drops = []; this.mode = "run"; this.t = 0; this.end = 0; this.seen = true; this.dirty = true; }
  size() {
    const w = this.cv.clientWidth, h = this.cv.clientHeight, d = devicePixelRatio || 1; if (!w) return false;
    if (this.w !== w || this.d !== d) { this.w = w; this.h = h; this.d = d; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); this.bg = null; }
    this.n = Math.floor(w / G); this.x0 = (w - (this.n - 1) * G) / 2;
    if (!this.bg) { const b = this.bg = document.createElement("canvas"); b.width = this.cv.width; b.height = this.cv.height; const c = b.getContext("2d"); c.scale(d, d); c.fillStyle = css(pal.mut, pal.dark ? .20 : .24); c.beginPath(); for (let y = 0; y < ROWS; y++) for (let x = 0; x < this.n; x++) { const X = this.x0 + x * G, Y = 3 + y * G; c.moveTo(X + 1.15, Y); c.arc(X, Y, 1.15, 0, 6.3); } c.fill(); }
    return true;
  }
  busy() { return this.seen && (this.mode === "run" || (this.mode === "done" && performance.now() - this.end < FIN) || this.drops.length > 0 || Math.abs(this.to - this.p) > .001); }
  draw(dt) {
    if (!this.size()) return; this.dirty = false; const { c, n, w, h, d, x0 } = this, still = !anim || calm.matches, done = this.mode === "done", hold = this.mode === "hold";
    if (!still && !hold) this.t += dt;
    this.p = still || done ? this.to : this.p + (this.to - this.p) * Math.min(1, dt * 5);
    const t = this.t, line = this.p * (n + 1.5) - .7, img = dots(d, hold), s = img.s, calmEdge = (hold ? .4 : 1) * Math.min(1, this.p * 8) * Math.min(1, (1 - this.p) * 12);
    const ray = done && !still ? (performance.now() - this.end) / 850 * (n + 16) - 8 : -99; // 다 받았을 때 지나가는 빛
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height); c.drawImage(this.bg, 0, 0);
    if (this.mode === "run" && !this.loose && this.p > 0) { c.setTransform(d * 1.7, 0, 0, d, (x0 + line * G) * d, h / 2 * d); const g = c.createRadialGradient(0, 0, 0, 0, 0, h / 2); g.addColorStop(0, css(pal.acc, .34)); g.addColorStop(1, css(pal.acc, 0)); c.fillStyle = g; c.fillRect(-h / 2, -h / 2, h, h); c.setTransform(1, 0, 0, 1, 0, 0); }
    for (let y = 0; y < ROWS; y++) {
      const front = done ? n + 9 : line + (Math.sin(y * .85 + t * 3.2) * 1.1 + Math.sin(y * 1.9 - t * 2.1) * .6) * calmEdge, py = Math.round((3 + y * G) * d - s / 2);
      for (let x = 0; x < n; x++) {
        const on = this.loose && !done ? 2.5 * Math.sin(x * .16 - t * 2.6 + Math.sin(y * .7 + t)) - 1.1 : front - x; // 전체 크기를 모르면 물결만 흐른다
        if (on <= 0) { if (this.loose) continue; break; }
        const near = done ? Math.max(0, 1 - Math.abs(ray - x - y * .5) / 7) : Math.max(0, 1 - on / 5), sw = .5 + .5 * Math.sin(x * .33 + y * .55 - t * 2.4);
        if (on < 1) c.globalAlpha = on;
        c.drawImage(img, Math.round(near * (LV - 1)) * s, Math.round(sw * (LV - 1)) * s, s, s, Math.round((x0 + x * G) * d - s / 2), py, s, s);
        if (on < 1) c.globalAlpha = 1;
      }
    }
    // 물보라: 빠를수록 많이 튄다
    if (!still && this.mode === "run" && !this.loose && this.p > .005 && this.p < .995) {
      this.acc = (this.acc || 0) + dt * (5 + Math.min(26, this.sp * 26));
      while (this.acc > 1) { this.acc--; if (this.drops.length < 40) this.drops.push({ x: x0 + line * G + (Math.random() - .5) * 6, y: 8 + Math.random() * (h - 14), vx: 10 + Math.random() * 44, vy: -34 - Math.random() * 62, l: 1, r: .8 + Math.random() * .9 }); }
    }
    if (this.drops.length) {
      c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = css(foamOf(), 1);
      for (const o of this.drops) { o.vy += 190 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.l -= dt * 1.5; if (o.l > 0) { c.globalAlpha = o.l * .9; c.beginPath(); c.arc(o.x, o.y, o.r, 0, 6.3); c.fill(); } }
      c.globalAlpha = 1; this.drops = this.drops.filter((o) => o.l > 0 && o.y < h + 4);
    }
  }
}
let timer = 0, lastT = 0;
const eye = new IntersectionObserver((es) => { for (const e of es) { const o = [...rows.values()].find((r) => r.sea && r.sea.cv === e.target); if (o) { o.sea.seen = e.isIntersecting; o.sea.dirty = true; } } kick(); });
function kick(all) { if (all) for (const o of rows.values()) if (o.sea) o.sea.dirty = true; if (!timer && open) { lastT = performance.now(); timer = requestAnimationFrame(loop); } }
function loop(now) {
  timer = 0; if (!open) return; const gap = now - lastT; let go = false;
  if (gap < TICK - 4 && gap > 0 && lastT) { timer = requestAnimationFrame(loop); return; }
  const dt = Math.min(.08, Math.max(0, gap) / 1000); lastT = now; if (!pal) colors();
  for (const o of rows.values()) if (o.sea && (o.sea.dirty || o.sea.busy())) { o.sea.draw(dt); if (o.sea.busy()) go = true; }
  if (go && anim && !calm.matches) timer = requestAnimationFrame(loop);
}

/* ───────── 목록 ─────────
   항목마다 화면 조각을 계속 두고 바뀐 글자만 고친다 (다시 만들면 누르던 단추가 사라진다) */
const rows = new Map(); let first = true, cur = [];
const act = (id, a) => isle.dlAct(id, a);
function shape(d) { return d.state === "progressing" || d.state === "interrupted" ? "live" : d.state; }
function build(o, d) {
  const k = shape(d), el = o.el; o.k = k; el.textContent = ""; el.classList.toggle("live", k === "live" || k === "fin");
  const kk = kind(d.name), i = mk("div", "ic" + (kk[1] ? " has" : "")); i.innerHTML = svg(kk[0]); if (kk[1]) i.append(mk("em", "", kk[1]));
  const m = mk("div", "m"); o.n = mk("div", "n"); o.s = mk("div", "s"); m.append(o.n, o.s);
  const a = mk("div", "act"), btn = (ic, tt, fn, c) => { const b = mk("button", c); b.innerHTML = svg(ic); b.title = tt; b.setAttribute("aria-label", tt); b.onclick = fn; a.append(b); return b; };
  const r = mk("div", "r"); r.append(i, m, a); el.append(r); o.pp = null;
  if (k === "live") {
    o.pp = btn("pause", "일시중지", () => act(d.id, o.d.paused || o.d.state === "interrupted" ? "resume" : "pause"), "pp"); btn("x", "받기 취소", () => act(d.id, "cancel"), "dng");
    const f = mk("div", "f"); o.b = mk("b"); o.r = mk("span"); f.append(o.b, o.r); if (o.sea) eye.unobserve(o.sea.cv); o.sea = o.bar = null; o.dots = dots_;
    if (dots_) { const cv = mk("canvas"); cv.setAttribute("aria-hidden", "true"); el.append(cv, f); o.sea = new Sea(cv); eye.observe(cv); }
    else { const w = mk("div", "ln"); o.bar = mk("i"); w.append(o.bar); el.append(w, f); }
  } else {
    if (o.sea) eye.unobserve(o.sea.cv); o.sea = null;
    if (k === "completed") { btn("show", "폴더에서 보기", () => act(d.id, "show")); btn("del", "파일 삭제", () => askDel ? ask(o) : act(d.id, "trash"), "dng"); o.n.onclick = () => { if (!o.d.gone) act(d.id, "open"); }; }
    else btn("again", "다시 받기", () => act(d.id, "retry"), "pp");
    btn("x", "목록에서 지우기", () => { el.classList.add("out"); setTimeout(() => act(d.id, "remove"), anim ? 150 : 0); });
  }
}
function ask(o) {
  const el = o.el; el.textContent = ""; o.k = "ask"; const w = mk("div", "ask"), p = mk("p", "", "휴지통으로 옮길까요?"); p.append(mk("small", "", o.d.name));
  const n = mk("button", "", "취소"), y = mk("button", "y", "삭제"); n.onclick = () => { o.k = ""; update(o, o.d); fit(); }; y.onclick = () => { y.disabled = true; o.k = ""; act(o.d.id, "trash"); }; w.append(p, n, y); el.append(w); n.focus(); fit();
}
function finish(o, d) { // 받기가 끝난 순간: 빛이 지나간 뒤 한 줄로 접는다
  o.k = "fin"; o.sea.mode = "done"; o.sea.loose = false; o.sea.to = 1; o.sea.dirty = true; o.sea.end = performance.now(); o.sea.drops = []; o.el.querySelector(".act").textContent = "";
  set(o.b, "다 받았어요"); set(o.r, sz(d.total || d.received) + (d.ms > 400 ? " · " + dur(d.ms / 1000) + " 걸림" : "")); set(o.s, "완료"); kick();
  setTimeout(() => { if (o.k === "fin") { o.k = ""; update(o, o.d); fit(); } }, FIN);
}
function update(o, d) {
  const was = o.k; o.d = d; if (was === "ask") return; if (was === "fin") return;
  if (was === "live" && o.sea && d.state === "completed" && anim && !calm.matches && open) return finish(o, d);
  if (was !== shape(d) || (was === "live" && o.dots !== dots_)) { o.pk = ""; build(o, d); }
  set(o.n, d.name); o.n.title = d.name; o.el.classList.toggle("gone", !!d.gone);
  if (o.k === "live") {
    const cut = d.state === "interrupted", hold = d.paused || cut, pc = d.total ? Math.min(1, d.received / d.total) : 0;
    const key = hold ? "play" : "pause"; if (o.pk !== key || !o.pp.firstChild) { o.pk = key; o.pp.innerHTML = svg(key); }
    o.pp.title = cut ? (d.can ? "이어받기" : "처음부터 다시 받기") : hold ? "이어받기" : "일시중지"; o.pp.setAttribute("aria-label", o.pp.title);
    set(o.s, d.total ? sz(d.received) + " / " + sz(d.total) : sz(d.received) + " 받음"); o.s.classList.remove("err");
    set(o.b, d.total ? Math.floor(pc * 100) + "%" : cut ? "끊김" : hold ? "멈춤" : "받는 중");
    set(o.r, cut ? "연결이 끊겼어요" : hold ? "일시중지됨" : d.bps > 0 ? sz(d.bps) + "/s" + (d.total ? " · " + dur((d.total - d.received) / d.bps) + " 남음" : "") : "연결 중");
    if (o.bar) { o.bar.style.width = (d.total ? pc * 100 : 100) + "%"; o.bar.className = (hold ? "off" : "") + (d.total ? "" : " loose"); return; }
    o.sea.loose = !d.total; o.sea.to = pc; o.sea.sp = Math.min(1, Math.log10(1 + d.bps / 1e5) / 3); o.sea.mode = hold ? "hold" : "run"; o.sea.dirty = true; kick();
  } else {
    o.n.classList.toggle("ok", d.state === "completed" && !d.gone);
    set(o.s, d.err || (d.gone ? "옮겨졌거나 지워진 파일" : d.state === "completed" ? sz(d.total || d.received) + " · 완료" : d.state === "cancelled" ? "취소함" : "받지 못했어요"));
    o.s.classList.toggle("err", !!d.err || (d.state !== "completed" && d.state !== "cancelled"));
  }
}
let fitH = 0;
function fit() { const b = $("#box"), l = $("#list"), h = Math.ceil(b.offsetTop + b.offsetHeight + Math.max(0, Math.min(416, l.scrollHeight) - l.clientHeight) + 26); if (h !== fitH) { fitH = h; act(h, "size"); } }
function render(m) {
  const list = m.list || []; anim = m.anim !== false; dots_ = m.dots !== false; askDel = m.ask !== false; document.documentElement.classList.toggle("noanim", !anim); const was = open; open = m.open !== false; cur = list;
  const box = $("#list"), ids = new Set(list.map((d) => d.id));
  for (const [id, o] of rows) if (!ids.has(id)) { if (o.sea) eye.unobserve(o.sea.cv); o.el.remove(); rows.delete(id); }
  $(".empty")?.remove();
  if (!list.length) { const d = mk("div", "empty"); d.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>'; d.append("받은 파일이 없어요"); box.append(d); }
  list.forEach((d, i) => {
    let o = rows.get(d.id); if (!o) { o = { el: mk("div", "it" + (first ? "" : " new")), k: "" }; rows.set(d.id, o); }
    if (box.children[i] !== o.el) box.insertBefore(o.el, box.children[i] || null);
    update(o, d);
  });
  const run = list.filter((d) => d.state === "progressing" && !d.paused).length, stop = list.filter((d) => d.paused || d.state === "interrupted").length, all = $("#all");
  all.hidden = run + stop < 2; set(all, run ? "모두 멈추기" : "모두 이어받기"); all.onclick = () => act(0, run ? "pauseAll" : "resumeAll");
  $("#clr").hidden = !list.some((d) => shape(d) !== "live"); first = false; fit(); if (open && !was) kick();
}
isle.on("dl", render);
$("#x").onclick = () => act(0, "close");
$("#clr").onclick = () => act(0, "clear");
$("#fold").onclick = () => act(0, "folder");
act(0, "sync");
