'use strict';

// 새 탭 큰 검색창에서 "Gemini에게 묻기"로 열면 질문을 대신 넣고 보내요 (Gemini는 주소로 질문을 못 받아서)
(() => {
  const m = location.hash.match(/isle-q=([^&]*)/);
  if (!m) return;
  const q = decodeURIComponent(m[1]);
  history.replaceState(null, '', location.pathname + location.search);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  (async () => {
    for (let i = 0; i < 60; i++) {
      const ed = document.querySelector('rich-textarea [contenteditable="true"], div.ql-editor[contenteditable="true"]');
      if (ed) {
        ed.focus();
        document.execCommand('insertText', false, q);
        for (let j = 0; j < 12; j++) {
          await wait(250);
          const btn = document.querySelector('button.send-button:not([disabled]), button[aria-label*="보내기"]:not([disabled]), button[aria-label*="Send"]:not([disabled])');
          if (btn && btn.getAttribute('aria-disabled') !== 'true') {
            btn.click();
            return;
          }
        }
        return;
      }
      await wait(250);
    }
  })();
})();
