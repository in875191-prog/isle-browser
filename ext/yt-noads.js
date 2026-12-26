"use strict";
(() => {
  // src/content/yt-noads.ts
  (() => {
    const w = window;
    let ours = false;
    try {
      ours = window.top !== window && (location.ancestorOrigins?.[0] ?? "").startsWith("chrome-extension://");
    } catch {
      ours = false;
    }
    if (!ours || w.__isleNoAds) return;
    w.__isleNoAds = true;
    const KEYS = ["adPlacements", "adSlots", "playerAds", "adBreakHeartbeatParams"];
    const pruneOne = (o) => {
      if (!o || typeof o !== "object") return;
      const r = o;
      for (const k of KEYS) if (k in r) delete r[k];
      if (r.playerResponse) pruneOne(r.playerResponse);
      const resp = r.response;
      if (resp && typeof resp === "object") pruneOne(resp);
    };
    const prune = (o) => {
      try {
        if (Array.isArray(o)) o.forEach(pruneOne);
        else pruneOne(o);
      } catch {
      }
      return o;
    };
    const parse = JSON.parse;
    JSON.parse = function(...args) {
      return prune(parse.apply(this, args));
    };
    const json = Response.prototype.json;
    Response.prototype.json = function() {
      return json.call(this).then((v) => /\/youtubei\/v1\/(player|next|browse)/.test(this.url) ? prune(v) : v);
    };
    for (const name of ["ytInitialPlayerResponse", "ytInitialData"]) {
      let held;
      try {
        Object.defineProperty(window, name, {
          configurable: true,
          get: () => held,
          set: (v) => {
            held = prune(v);
          }
        });
      } catch {
      }
    }
  })();
})();
