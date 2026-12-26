// 📺 섬 · 사이드바 '안에' 뜬 치지직 창에서만 돈다 (그냥 탭으로 연 치지직에서는 아무것도 안 함)
// · 지금 보고 있는 방송(주소 · 제목 · 멈춤 여부)을 섬에 알려 준다 → 홈 영상 칸에 그 방송을 그대로 옮겨 보여 줌
// · 홈 영상 칸에 있을 때는 영상만 꽉 차게 (fill) · 재생/멈춤 (cmd)
(() => {
  try {
    if (window.top === window) return;
    const anc = location.ancestorOrigins;
    if (!anc || !anc.length || !String(anc[0]).startsWith("chrome-extension://")) return;
  } catch {
    return;
  }
  const css = document.createElement("style");
  css.textContent = `
    html.seom-fill, html.seom-fill body { background: #000 !important; overflow: hidden !important; }
    html.seom-fill body * { visibility: hidden !important; }
    html.seom-fill video { visibility: visible !important; position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important;
      max-width: none !important; max-height: none !important; object-fit: contain !important; z-index: 2147483647 !important; background: #000 !important; transform: none !important;
      translate: none !important; scale: none !important; rotate: none !important; margin: 0 !important; }
    /* 영상을 감싼 칸들이 transform · contain 같은 걸 쓰면 '화면 꽉 채우기(fixed)' 가 그 칸 기준이 되어 영상이 한쪽으로 밀린다 → 영상 칸에 있는 동안만 꺼 둔다 */
    html.seom-fill .seom-anc { transform: none !important; translate: none !important; scale: none !important; rotate: none !important; filter: none !important;
      backdrop-filter: none !important; perspective: none !important; contain: none !important; will-change: auto !important; container-type: normal !important; zoom: 1 !important; }`;
  (document.head || document.documentElement).append(css);
  let last = "";
  let filling = false;
  // 지금 보이는 영상 (치지직은 영상 칸을 여러 개 둘 때가 있어서 · 가장 큰 것)
  const video = () => {
    const vs = [...document.querySelectorAll("video")];
    if (vs.length < 2) return vs[0] ?? null;
    return vs.sort((a, b) => b.videoWidth * b.videoHeight - a.videoWidth * a.videoHeight || b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];
  };
  function markAnc() {
    const keep = new Set();
    if (filling) for (let e = video()?.parentElement; e && e !== document.documentElement; e = e.parentElement) keep.add(e);
    for (const e of document.querySelectorAll(".seom-anc")) if (!keep.has(e)) e.classList.remove("seom-anc");
    for (const e of keep) e.classList.add("seom-anc");
  }
  function setFill(on) {
    filling = !!on;
    document.documentElement.classList.toggle("seom-fill", filling);
    markAnc();
  }
  function report() {
    const m = location.pathname.match(/^\/(live|video)\/([^/?#]+)/);
    const v = video();
    const title = String(document.title || "").replace(/\s*[-|]\s*CHZZK\s*$/i, "").trim();
    const state = { url: location.href, live: !!m, kind: m ? m[1] : "", id: m ? m[2] : "", title, paused: v ? v.paused : true, hasVideo: !!v };
    const key = JSON.stringify(state);
    if (key === last) return;
    last = key;
    try { window.parent.postMessage({ seomChz: "state", state }, "*"); } catch {}
  }
  setInterval(() => {
    if (document.hidden) return;
    report();
    if (filling) markAnc();   // 치지직이 영상 칸을 새로 만들면 다시 맞춘다
  }, 1000);
  addEventListener("load", report);
  addEventListener("message", (e) => {
    if (e.source !== window.parent) return;
    const m = e.data;
    if (!m || typeof m !== "object" || !m.seomChz) return;
    if (m.seomChz === "fill") setFill(m.on);
    else if (m.seomChz === "cmd") {
      const v = video();
      if (!v) return;
      if (m.action === "toggle") v.paused ? v.play().catch(() => {}) : v.pause();
      else if (m.action === "play") v.play().catch(() => {});
      else if (m.action === "pause") v.pause();
      setTimeout(report, 120);
    } else if (m.seomChz === "ping") { last = ""; report(); }
  });
})();
