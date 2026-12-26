"use strict";
(() => {
  // src/player/player.ts
  var q = new URLSearchParams(location.search);
  var url = q.get("u") || "https://www.youtube.com/";
  var back = q.get("back") || "panel";
  var windowId = Number(q.get("w")) || void 0;
  var OURS = location.origin;
  var frame = document.createElement("iframe");
  frame.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write";
  frame.src = url;
  document.body.append(frame);
  var port = chrome.runtime.connect({ name: "yt-host" });
  var filled = false;
  window.addEventListener("message", (e) => {
    if (e.source !== frame.contentWindow) return;
    const m = e.data;
    if (m?.isleYT === "state" && m.state) {
      if (!filled) {
        filled = true;
        frame.contentWindow?.postMessage({ isleYT: "fill", on: true }, "https://www.youtube.com");
      }
      port.postMessage({ url: m.state.url, time: m.state.time, playing: !m.state.paused, windowId, back });
    } else if (m?.isleYT === "esc") {
      window.close();
    }
  });
  frame.addEventListener("load", () => {
    filled = false;
  });
  var exit = document.getElementById("exit");
  exit.addEventListener("click", () => window.close());
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") window.close();
  });
  var hideTimer = 0;
  document.addEventListener("mousemove", () => {
    exit.classList.add("on");
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => exit.classList.remove("on"), 1800);
  });
  exit.classList.add("on");
  hideTimer = window.setTimeout(() => exit.classList.remove("on"), 2500);
  window.setTimeout(() => frame.focus(), 300);
})();
