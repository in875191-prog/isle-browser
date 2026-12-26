// 섬 브라우저(Electron): 없는 chrome.* API는 아무 일도 안 하는 껍데기로 채운다
window.__ISLE_BROWSER = true;
(() => {
  const LIST = /^(search|query|getAll|getRecent|getTree|getSubTree|get|getVisits|getDevices)$/; const mk = (name) => { const r = () => Promise.resolve(LIST.test(String(name)) ? [] : undefined); const f = function () { return r(); }; return new Proxy(f, { get: (t, k) => (k === "then" ? undefined : k === Symbol.toPrimitive ? () => "" : mk(k)), apply: () => r() }); };
  for (const ns of ["action", "sidePanel", "contextMenus", "downloads", "history", "bookmarks", "search", "notifications", "browsingData", "cookies", "topSites", "commands", "idle", "tts", "windows"]) {
    try { if (!chrome[ns]) chrome[ns] = mk(); } catch {}
  }
})();

// chrome.search.query — 껍데기 대신 진짜로 검색 (구글)
(() => {
  try {
    const go = (o) => {
      const text = typeof o === "string" ? o : (o && o.text) || "";
      if (!text) return Promise.resolve();
      const url = "https://www.google.com/search?q=" + encodeURIComponent(text);
      const d = o && o.disposition;
      if (d === "NEW_TAB" || d === "NEW_WINDOW") { window.open(url, "_blank"); return Promise.resolve(); }
      try { window.top.location.href = url; } catch { location.href = url; }
      return Promise.resolve();
    };
    chrome.search = { query: go };
  } catch {}
})();

// chrome.tabs.create / update(url) — Electron에는 없어서 섬 브라우저 새 탭으로 연다
(() => {
  try {
    if (!chrome.tabs) chrome.tabs = {};
    const open = (url) => { if (typeof url === "string" && /^(https?:|chrome-extension:)/i.test(url)) window.open(url, "_blank"); };
    if (typeof chrome.tabs.create !== "function") chrome.tabs.create = (o = {}) => { open(o.url); return Promise.resolve({ id: -1, url: o.url }); };
    const upd = chrome.tabs.update;
    chrome.tabs.update = (a, b) => { const o = typeof a === "object" ? a : b || {}; if (o && o.url) { open(o.url); return Promise.resolve({}); } return typeof upd === "function" ? upd.call(chrome.tabs, a, b) : Promise.resolve({}); };
  } catch {}
})();
