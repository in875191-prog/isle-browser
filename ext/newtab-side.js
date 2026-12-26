// 새 탭 전체 화면 날씨 효과 (눈·비·번개·안개·햇빛). 날씨 카드는 왼쪽 막대에 있다 (섬 브라우저 전용)
(() => {
  if (!window.isleHome) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  // ── 날씨 ──
  const KIND = (c) => c <= 1 ? "clear" : c <= 3 ? "cloud" : c <= 48 ? "fog" : c <= 67 ? "rain" : c <= 77 ? "snow" : c <= 82 ? "rain" : c <= 86 ? "snow" : "storm";
  const fx = el("canvas"); fx.id = "wxfx"; document.body.append(fx);
  let kind = "", fxOn = true;
  async function loadWx() { try { const w = await window.isleHome.wx(); kind = w && !w.error && w.code != null ? KIND(w.code) : ""; fxOn = !w || w.fx !== false; } catch {} }
  loadWx(); setInterval(() => { if (!document.hidden) loadWx(); }, 60000); addEventListener("isle-wx", loadWx); document.addEventListener("visibilitychange", () => { if (!document.hidden) loadWx(); });
  // 효과: 눈 · 비 · 번개 · 안개/구름 · 맑은 낮의 빛
  const cx = fx.getContext("2d"); let W = 0, H = 0, P = [], flash = 0, tm = 0;
  const fit = () => { W = fx.width = innerWidth; H = fx.height = innerHeight; P = []; }; addEventListener("resize", fit); fit();
  const rnd = (a, b) => a + Math.random() * (b - a);
  function spawn(k) {
    if (k === "snow") return { x: rnd(0, W), y: rnd(-H, 0), r: rnd(1.2, 3.6), v: rnd(.5, 1.5), s: rnd(0, 6), a: rnd(.45, .95) };
    if (k === "rain" || k === "storm") return { x: rnd(0, W + 200), y: rnd(-H, 0), l: rnd(12, 26), v: rnd(13, 20), a: rnd(.25, .5) };
    return { x: rnd(-200, W), y: rnd(0, H * .7), r: rnd(120, 260), v: rnd(.08, .25), a: rnd(.05, .11) };
  }
  let raf = 0, lastT = 0, drawn = false;
  const want = () => !!kind && fxOn && !document.hidden && !document.body.classList.contains("panel-open");
  const wake = () => { if (!raf && want()) raf = requestAnimationFrame(frame); };
  setInterval(wake, 1000); document.addEventListener("visibilitychange", wake);
  function frame(ts) {
    raf = 0;
    if (!want()) { if (drawn) { cx.clearRect(0, 0, W, H); drawn = false; } return; }
    raf = requestAnimationFrame(frame);
    if (ts - lastT < 31) return; lastT = ts; drawn = true;
    cx.clearRect(0, 0, W, H);
    tm += 1; const k = kind;
    const cnt = k === "snow" ? 90 : k === "rain" ? 110 : k === "storm" ? 140 : k === "cloud" || k === "fog" ? 6 : 0;
    while (P.length < cnt) P.push(spawn(k)); if (P.length > cnt) P.length = cnt;
    if (k === "clear") { const g = cx.createRadialGradient(W * .82, -H * .05, 0, W * .82, -H * .05, H * .9); g.addColorStop(0, "rgba(255,244,200," + (.30 + .06 * Math.sin(tm / 90)) + ")"); g.addColorStop(1, "rgba(255,244,200,0)"); cx.fillStyle = g; cx.fillRect(0, 0, W, H); return; }
    for (const p of P) {
      if (k === "snow") { p.y += p.v; p.x += Math.sin((p.y + p.s * 50) / 60) * .6; if (p.y > H + 6) { p.y = -6; p.x = rnd(0, W); } cx.fillStyle = "rgba(255,255,255," + p.a + ")"; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); }
      else if (k === "rain" || k === "storm") { p.y += p.v; p.x -= p.v * .28; if (p.y > H) { p.y = -30; p.x = rnd(0, W + 200); } cx.strokeStyle = "rgba(235,242,255," + p.a + ")"; cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x + p.l * .28, p.y - p.l); cx.stroke(); }
      else { p.x += p.v; if (p.x - p.r > W) p.x = -p.r; const g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); const c = k === "fog" ? "255,255,255" : "235,240,255"; g.addColorStop(0, "rgba(" + c + "," + p.a * (k === "fog" ? 1.6 : 1) + ")"); g.addColorStop(1, "rgba(" + c + ",0)"); cx.fillStyle = g; cx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
    }
    if (k === "storm") { if (flash <= 0 && Math.random() < .004) flash = 1; if (flash > 0) { cx.fillStyle = "rgba(255,255,255," + flash * .35 + ")"; cx.fillRect(0, 0, W, H); flash -= .07; } }
  }
  wake();
  // 새 탭 안의 ⚙(꾸미기) → 브라우저 설정의 '새 탭' 칸 (설정을 한 곳에 모은다)
  if (window.isleHome && window.isleHome.openSettings) document.addEventListener("click", (e) => { const b = e.target && e.target.closest && e.target.closest("#btnSettings, #btnRingBack"); if (b) { e.preventDefault(); e.stopImmediatePropagation(); window.isleHome.openSettings("newtab"); } }, true);
})();
