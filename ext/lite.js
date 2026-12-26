"use strict";
// 애니메이션 설정: 가볍게 쓰기(전부 끄기) + 항목별 켜고 끄기 → <html> 클래스
(() => {
  const root = document.documentElement;
  const apply = (s = {}) => {
    root.classList.toggle("lite", !!s.lite);
    root.classList.toggle("mu-noanim", s.muAnim === false);
    root.classList.toggle("mu-noflow", s.muFlow === false);
    root.classList.toggle("mu-noblur", s.muBlur === false);
    root.classList.toggle("mu-nobgm", s.muBg === false);
    root.classList.toggle("mu-noeq", s.muEq === false);
    root.classList.toggle("mu-slow", s.muFast === false);
    root.classList.toggle("no-ui", s.animUi === false);
    root.classList.toggle("no-pal", s.animPal === false);
    root.classList.toggle("no-bg", s.animBg === false);
  };
  try {
    chrome.storage.local.get("settings").then(r => apply(r.settings)).catch(() => {});
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area === "local" && ch.settings) apply(ch.settings.newValue);
    });
  } catch {}
})();
