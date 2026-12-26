"use strict";
(() => {
  // src/newtab/isle.ts
  async function islandMode() {
    const { settings } = await chrome.storage.local.get("settings");
    // 0.47 — 새 탭에 이제 위쪽 막대 · 사이드바 · 큰 검색창이 있어서, 섬은 '접기'(누를 때만 불러오기)로 한 번 바꿔요
    if (settings && settings.newtabIslandV !== 1) {
      const next = { ...settings, newtabIslandV: 1 };
      if ((settings.newtabIsland ?? "open") === "open") next.newtabIsland = "notch";
      await chrome.storage.local.set({ settings: next }).catch(() => {});
      return next.newtabIsland ?? "notch";
    }
    return settings?.newtabIsland ?? "notch";
  }
  function loadIsland(start) {
    if (window.__isleIsland) return;
    window.__islePinned = true;
    window.__isleWant = start;
    const s = document.createElement("script");
    s.src = "island.js";
    document.body.append(s);
  }
  window.addEventListener("isle-island", (e) => {
    const d = e.detail;
    document.body.classList.toggle("island-open", d.open);
    document.documentElement.style.setProperty("--island-h", `${d.h}px`);
  });
  async function main() {
    const mode = "off"; // 새 탭의 떠 있는 섬(둥근 버튼)은 쓰지 않는다
    if (mode !== "off") loadIsland(mode);
    const sel = document.getElementById("islandMode");
    if (sel) {
      sel.value = mode;
      sel.dispatchEvent(new Event("segsync"));
      sel.addEventListener("change", async () => {
        const { settings } = await chrome.storage.local.get("settings");
        await chrome.storage.local.set({ settings: { ...settings ?? {}, newtabIsland: sel.value } });
        if (false) {
          loadIsland(sel.value);
          if (sel.value === "open") window.__isleIsland?.open();
        } else {
          window.__isleIsland?.close();
        }
      });
    }
    const me = chrome.tabs?.getCurrent ? (await chrome.tabs.getCurrent().catch(() => null))?.id : undefined;
    chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
      if (msg?.type !== "newtab-island" || msg.tabId !== me) return;
      if (msg.mode === "resume") {
        if (window.__isleIsland) window.__isleIsland.resume();
        else loadIsland("resume");
        reply({ ok: true });
        return;
      }
      loadIsland("open");
      if (msg.mode === "open") window.__isleIsland?.open();
      else window.__isleIsland?.toggle();
      reply({ ok: true });
    });
  }
  void main();
})();
