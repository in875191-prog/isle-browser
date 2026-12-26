if (/browser/.test(location.hash)) {
  document.documentElement.classList.add("in-browser");
  // ⚙(브라우저 위쪽 바의 🎨)를 누르면 둘레 메뉴 없이 바로 설정 창을 연다
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("#btnSettings");
    if (!t) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (document.body.classList.contains("panel-open")) { closeSettings(); return; }
    openSec(window.__bsLast || "bg");
  }, true);
  addEventListener("DOMContentLoaded", () => {
    const panel = document.getElementById("panel");
    if (!panel) return;
    // 밀려 쓰던 가져오기·학교 프리셋은 없앤다 (크롬 전용 · 개인 목록)
    document.querySelectorAll("#panel .import, #importInfo").forEach((n) => n.remove());
    const nav = document.createElement("nav"); nav.id = "bsNav";
    for (const s of SEC) {
      const b = document.createElement("button"); b.type = "button"; b.dataset.id = s.id; b.textContent = s.name;
      b.onclick = () => { window.__bsLast = s.id; openSec(s.id); sync(); };
      nav.append(b);
    }
    panel.querySelector("header").after(nav);
    const sync = () => { const on = SEC.find((x) => x.el.classList.contains("on"))?.id; nav.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.id === on)); if (on) window.__bsLast = on; };
    new MutationObserver(sync).observe(panel, { subtree: true, attributes: true, attributeFilter: ["class"] });
    // 바깥(배경)을 누르면 닫기
    document.addEventListener("mousedown", (e) => { if (document.body.classList.contains("panel-open") && !e.target.closest("#panel")) closeSettings(); });
    sync();
  });
}
