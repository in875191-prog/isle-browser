// 섬 · 사이드바 · 새 탭 '안에' 뜬 유튜브/AI/X 창에서는 사이트가 서비스 워커를 깔지 못하게 한다.
// 서비스 워커가 깔리면 다음부터 그 사이트 문서를 워커가 대신 내주는데, 그때는 '창 안에 띄워도 돼' 처리가
// 적용되지 않아서 크롬이 '연결 거부'(회색 슬픈 얼굴)로 막는다. 사이트를 그냥 탭에서 열 때는 아무것도 하지 않는다.
(() => {
  try {
    if (window.top === window) return;
    const anc = location.ancestorOrigins;
    if (!anc || ![...anc].some((o) => String(o).startsWith("chrome-extension://"))) return;
    const swc = navigator.serviceWorker;
    if (!swc) return;
    const proto = Object.getPrototypeOf(swc);
    proto.register = function () {
      return Promise.reject(new DOMException("섬 안에서는 서비스 워커를 쓰지 않아요", "SecurityError"));
    };
    swc.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {
    });
  } catch {
  }
})();
