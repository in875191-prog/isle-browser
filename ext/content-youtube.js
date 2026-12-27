"use strict";
(() => {
  // src/content/youtube.ts
  if (!window.__isleYT) {
    let state = function() {
      const v = video();
      return {
        id: videoId(),
        title: titleNow(),
        channel: channelNow(),
        paused: v ? v.paused : true,
        time: v ? v.currentTime : 0,
        duration: v && isFinite(v.duration) ? v.duration : 0,
        volume: v ? v.volume : 1,
        muted: v ? v.muted : false,
        url: location.href,
        bg: document.documentElement.classList.contains("isle-bg"),
        error: playerError(),
        shuf: mode().shuf, rep: mode().rep, music: document.documentElement.hasAttribute("data-isle-music"),
        ...plPos()
      };
    }, run = function(action) {
      const v = video();
      switch (action) {
        case "play":
          if (!v) return false;
          void v.play().catch(() => click(".ytp-play-button"));
          return true;
        case "pause":
        case "stop":
          if (!v) return false;
          v.pause();
          return true;
        case "toggle":
          if (!v) return false;
          if (v.paused) void v.play().catch(() => click(".ytp-play-button"));
          else v.pause();
          return true;
        case "next":
          return nextTrack(false);
        case "prev":
          if (v && v.currentTime > 5) {
            v.currentTime = 0;
            return true;
          }
          return prevTrack();
        case "shuffle": {
          const m = mode(); setMode({ shuf: !m.shuf });
          return true;
        }
        case "repeat": {
          const m = mode(), nx = m.rep === "off" ? "all" : m.rep === "all" ? "one" : "off";
          setMode({ rep: nx });
          return true;
        }
        case "fwd":
          if (v) v.currentTime = Math.min(v.duration || Infinity, v.currentTime + 10);
          return !!v;
        case "back":
          if (v) v.currentTime = Math.max(0, v.currentTime - 10);
          return !!v;
        case "mute":
          if (v) v.muted = true;
          return !!v;
        case "unmute":
          if (v) v.muted = false;
          return !!v;
        case "volup":
          if (v) {
            v.muted = false;
            v.volume = Math.min(1, v.volume + 0.15);
          }
          return !!v;
        case "voldown":
          if (v) v.volume = Math.max(0, v.volume - 0.15);
          return !!v;
      }
      return false;
    }, fill = function(on) {
      if (!fillStyle) {
        fillStyle = document.createElement("style");
        fillStyle.textContent = `
        html.isle-fill, html.isle-fill body { overflow: hidden !important; }
        html.isle-fill #masthead-container, html.isle-fill ytd-masthead, html.isle-fill #secondary, html.isle-fill #below { visibility: hidden !important; }
        html.isle-fill #movie_player { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; max-width: none !important; max-height: none !important; z-index: 2147483646 !important; background: #000 !important; }
        html.isle-fill #movie_player .html5-video-container, html.isle-fill #movie_player video { width: 100% !important; height: 100% !important; left: 0 !important; top: 0 !important; }
        html.isle-fill #movie_player video { object-fit: contain !important; }`;
        (document.head ?? document.documentElement).append(fillStyle);
      }
      document.documentElement.classList.toggle("isle-fill", on);
      for (const ms of [0, 150, 600]) window.setTimeout(() => window.dispatchEvent(new Event("resize")), ms);
    };
    state2 = state, run2 = run, fill2 = fill;
    window.__isleYT = true;
    // 새 탭 배경으로 튼 영상은 본 영상 목록 · 재생 중 표시에 넣지 않는다
    const IS_BG = window.top !== window && String(window.name).startsWith("isle-bg");
    window.__isleBg = IS_BG;
    const video = () => document.querySelector("#movie_player video, video.html5-main-video, ytmusic-player video, video");
    const videoId = () => {
      const u = new URL(location.href);
      return u.searchParams.get("v") ?? (location.pathname.match(/\/shorts\/([\w-]{11})/)?.[1] ?? "");
    };
    const txt = (el) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
    const titleNow = () => txt(document.querySelector("h1.ytd-watch-metadata yt-formatted-string, h1.title, ytmusic-player-bar .title")) || document.title.replace(/ - YouTube( Music)?$/, "").replace(/^\(\d+\)\s*/, "");
    const channelNow = () => txt(document.querySelector("#owner #channel-name a, ytd-channel-name a, ytmusic-player-bar .byline a"));
    const click = (sel) => {
      const b = document.querySelector(sel);
      if (b && b.offsetParent !== null) {
        b.click();
        return true;
      }
      return false;
    };
    const OURS = `chrome-extension://${chrome.runtime.id}`;
    let inOurFrame = false;
    try {
      // 새 탭 배경 창은 이름표(isle-bg)로도 알아본다 (크롬에 따라 ancestorOrigins 가 비거나 다르게 나오는 경우 대비)
      inOurFrame = window.top !== window && ((location.ancestorOrigins?.[0] ?? "") === OURS || String(window.name).startsWith("isle-bg"));
    } catch {
      inOurFrame = false;
    }
    if (inOurFrame) {
      const push = () => window.parent.postMessage({ isleYT: "state", state: state() }, OURS);
      window.addEventListener("message", (e) => {
        if (e.origin !== OURS || e.source !== window.parent) return;
        const m = e.data;
        if (!m?.isleYT) return;
        if (m.isleYT === "cmd" && m.action) run(m.action);
        if (m.isleYT === "fill") fill(!!m.on);
        if (m.isleYT === "bg") bg(m);
        if (m.isleYT === "seek") {
          const v = video();
          if (v) v.currentTime = Number(m.time) || 0;
        }
        if (m.isleYT === "lyrics") {
          const dbg = [];
          const rid = m.rid;
          const done = r => window.parent.postMessage({ isleYT: "lyrics", rid, result: r }, OURS);
          if (m.id && videoId() && videoId() !== m.id) done({ ok: false, reason: "other-video", lines: [], dbg: "섬 안의 영상(" + videoId() + ")이 요청한 영상과 달라요" });
          else void fetchCaptions(m.lang, dbg).then(r => r.ok ? r : fetchTranscript(dbg).then(t => t.ok ? t : r)).then(r => done({ ...r, dbg: "섬 화면 › " + dbg.join(" › ") }), er => done({ ok: false, reason: "error", lines: [], dbg: "섬 화면 › " + dbg.concat(String(er?.message || er)).join(" › ") }));
        }
        push();
      });
      window.setInterval(() => {
        if (!document.hidden) push();
      }, 1e3);
      push();
      // 새 탭 배경: 부모 신호를 기다리지 않고 바로 음소거 · 영상만 꽉 차게 (처음부터 소리 · 유튜브 화면이 보이지 않게)
      if (String(window.name).startsWith("isle-bg")) {
        let o = {};
        try {
          o = JSON.parse(String(window.name).slice(7) || "{}");
        } catch {
        }
        window.setTimeout(() => bg(o), 0);
      }
      document.addEventListener("yt-navigate-finish", () => window.setTimeout(push, 800));
      void noAds();
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && document.documentElement.classList.contains("isle-fill")) window.parent.postMessage({ isleYT: "esc" }, OURS);
      }, true);
    }
    let fillStyle = null;
    // ▶️ 새 탭 배경 모드: 영상만 꽉 차게 · 버튼·제목 같은 건 안 보이게 · 반복/소리/음량을 계속 지켜 줌
    let bgOpt = null, bgStyle = null, bgTimer = 0;
    // ── 재생목록 · 셔플 · 반복 (음악 탭에서 쓰는 자체 규칙) ──
    function mode() {
      let shuf = false, rep = "off";
      try { shuf = localStorage.getItem("isleShuf") === "1"; rep = localStorage.getItem("isleRep") || "off"; } catch {}
      return { shuf, rep };
    }
    function setMode(p) {
      try { if ("shuf" in p) localStorage.setItem("isleShuf", p.shuf ? "1" : "0"); if ("rep" in p) localStorage.setItem("isleRep", p.rep); } catch {}
      const v = video(); if (v) v.loop = mode().rep === "one";
      tell({ type: "yt-changed" });
    }
    const plItems = () => [...document.querySelectorAll("ytd-playlist-panel-video-renderer")];
    const plCur = () => plItems().findIndex((e) => e.hasAttribute("selected"));
    const plGo = (i) => { const a = plItems()[i]?.querySelector("a#wc-endpoint, a.yt-simple-endpoint"); if (a) { a.click(); return true; } return false; };
    const playedHist = [];
    function nextTrack(auto) {
      const m = mode(), v = video(), it = plItems(), cur = plCur();
      if (it.length > 1 && cur >= 0) {
        if (m.shuf) {
          let j = cur; for (let t = 0; t < 8 && j === cur; t++) j = Math.floor(Math.random() * it.length);
          playedHist.push(cur); return plGo(j);
        }
        if (cur + 1 < it.length) return plGo(cur + 1);
        if (m.rep === "all") return plGo(0);
        return auto ? false : (click(".ytp-next-button") || false);
      }
      if (m.rep === "all" && auto) { if (v) { v.currentTime = 0; void v.play().catch(() => {}); } return true; }
      if (click(".ytp-next-button") || click("ytmusic-player-bar .next-button")) return true;
      if (auto) return false;
      const rel = document.querySelector("ytd-watch-next-secondary-results-renderer ytd-compact-video-renderer a#thumbnail, ytd-compact-video-renderer a#thumbnail");
      if (rel) { rel.click(); return true; }
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "N", code: "KeyN", shiftKey: true, bubbles: true }));
      return true;
    }
    function prevTrack() {
      const it = plItems(), cur = plCur();
      if (mode().shuf && playedHist.length) return plGo(playedHist.pop());
      if (it.length > 1 && cur > 0) return plGo(cur - 1);
      if (click(".ytp-prev-button") || click("ytmusic-player-bar .previous-button")) return true;
      const v = video(); if (v) v.currentTime = 0;
      return true;
    }
    function playerError() {
      const er = document.querySelector(".ytp-error");
      if (!er || !er.getClientRects().length) return "";
      return (er.innerText || er.textContent || "").replace(/\s+/g, " ").trim().slice(0, 120) || "error";
    }
    function plPos() {
      const t = document.querySelector("ytd-watch-flexy ytd-playlist-panel-renderer .index-message, ytd-playlist-panel-renderer #publisher-container span")?.textContent ?? "";
      const pm = t.match(/(\d+)\s*\/\s*(\d+)/);
      return pm ? { plIndex: Number(pm[1]), plCount: Number(pm[2]) } : {};
    }
    function bg(m) {
      const { isleYT: _k, go, ...opt } = m;
      bgOpt = { ...bgOpt ?? {}, ...opt };
      if (!bgStyle) {
        bgStyle = document.createElement("style");
        const hide = [".ytp-chrome-top", ".ytp-chrome-bottom", ".ytp-gradient-top", ".ytp-gradient-bottom", ".ytp-pause-overlay", ".ytp-ce-element",
          ".ytp-endscreen-content", ".ytp-autonav-endscreen-countdown-overlay", ".ytp-paid-content-overlay", ".ytp-spinner", ".iv-branding",
          ".ytp-watermark", ".ytp-tooltip", ".ytp-bezel", ".ytp-bezel-text-wrapper", ".ytp-cards-teaser", ".ytp-suggested-action", "ytd-popup-container", "tp-yt-iron-overlay-backdrop"]
          .map((x) => `html.isle-bg ${x}`).join(",");
        bgStyle.textContent = `${hide} { opacity: 0 !important; pointer-events: none !important; }
        html.isle-bg .ytp-caption-window-container, html.isle-bg .caption-window { display: none !important; } /* 배경에는 자막을 띄우지 않는다 */
        html.isle-bg, html.isle-bg body { cursor: none !important; }
        html.isle-bg.isle-cover #movie_player video { object-fit: cover !important; }`;
        (document.head ?? document.documentElement).append(bgStyle);
      }
      document.documentElement.classList.add("isle-bg");
      if (bgOpt.fit) document.documentElement.classList.toggle("isle-cover", bgOpt.fit === "cover");
      if (!document.documentElement.classList.contains("isle-fill")) fill(true);
      if (go === "next") {
        if (!click(".ytp-next-button")) document.querySelector("ytd-playlist-panel-video-renderer[selected] + ytd-playlist-panel-video-renderer a#wc-endpoint")?.click();
      } else if (go === "prev") {
        // 여기서 history.back() 을 쓰면 새 탭 자체가 뒤로 가 버릴 수 있어서, 버튼이 없으면 처음으로만
        if (!click(".ytp-prev-button")) { const v = video(); if (v) v.currentTime = 0; }
      }
      applyBg();
      if (!bgTimer) bgTimer = window.setInterval(applyBg, 1e3);
    }
    function applyBg() {
      const v = video();
      if (!v || !bgOpt) return;
      const player = document.querySelector("#movie_player");
      if (player && (player.classList.contains("ad-showing") || player.classList.contains("ad-interrupting"))) return;
      if ("loop" in bgOpt && v.loop !== !!bgOpt.loop) v.loop = !!bgOpt.loop;
      if ("muted" in bgOpt && v.muted !== !!bgOpt.muted) v.muted = !!bgOpt.muted;
      if (typeof bgOpt.volume === "number" && Math.abs(v.volume - bgOpt.volume) > 0.01) v.volume = Math.min(1, Math.max(0, bgOpt.volume));
      // '계속 시청하시겠습니까?' 가 뜨면 '예'
      document.querySelector("ytd-popup-container yt-confirm-dialog-renderer #confirm-button button, ytd-popup-container yt-confirm-dialog-renderer #confirm-button")?.click();
    }
    async function noAds() {
      return; // 섬 브라우저에서는 앱 설정(유튜브 광고 제거)만 따른다
      let on = true;
      try {
        const { settings } = await chrome.storage.local.get("settings");
        on = settings?.ytNoAds !== false;
      } catch {
      }
      const style = document.createElement("style");
      style.textContent = `
      ytd-ad-slot-renderer, ytd-in-feed-ad-layout-renderer, ytd-promoted-sparkles-web-renderer, ytd-promoted-video-renderer,
      ytd-display-ad-renderer, ytd-banner-promo-renderer, ytd-statement-banner-renderer, ytd-companion-slot-renderer,
      ytd-player-legacy-desktop-watch-ads-renderer, ytd-action-companion-ad-renderer, ytd-search-pyv-renderer,
      #masthead-ad, #player-ads, #panels > ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"],
      ytd-rich-item-renderer:has(> #content > ytd-ad-slot-renderer), ytd-rich-section-renderer:has(ytd-statement-banner-renderer),
      .ytp-ad-overlay-container, .ytp-ad-overlay-slot, .ytp-ad-image-overlay, .ytp-featured-product, ytd-merch-shelf-renderer,
      tp-yt-paper-dialog:has(ytd-enforcement-message-view-model), ytd-enforcement-message-view-model { display: none !important; }`;
      const apply = () => {
        if (on && !style.isConnected) (document.head ?? document.documentElement).append(style);
        if (!on) style.remove();
      };
      apply();
      chrome.storage.onChanged.addListener((ch, area) => {
        if (area !== "local" || !ch.settings) return;
        on = ch.settings.newValue?.ytNoAds !== false;
        apply();
        if (on) kick();
      });
      let inAd = false;
      let wasMuted = false;
      let wasRate = 1;
      let adTimer = 0;
      let watched = null;
      const mo = new MutationObserver(() => kick());
      const kick = () => {
        if (!on || adTimer) return;
        adTimer = window.setInterval(adStep, 250);
        adStep();
      };
      const watch = () => {
        const p = document.querySelector("#movie_player");
        if (p && p !== watched) {
          mo.disconnect();
          watched = p;
          mo.observe(p, { attributes: true, attributeFilter: ["class"] });
          kick();
        }
        if (document.querySelector("ytd-enforcement-message-view-model")) kick();
      };
      watch();
      window.setInterval(watch, 2e3);
      document.addEventListener("yt-navigate-finish", () => window.setTimeout(watch, 300));
      // 광고가 뜰 때만 0.25초마다 (평소엔 쉬어요)
      function adStep() {
        if (!on) {
          window.clearInterval(adTimer);
          adTimer = 0;
          return;
        }
        const player = document.querySelector("#movie_player");
        const v = video();
        const ad = !!player && (player.classList.contains("ad-showing") || player.classList.contains("ad-interrupting"));
        if (ad && v) {
          if (!inAd) {
            inAd = true;
            wasMuted = v.muted;
            wasRate = v.playbackRate || 1;
          }
          v.muted = true;
          if (isFinite(v.duration) && v.duration > 0 && v.currentTime < v.duration - 0.2) v.currentTime = v.duration - 0.1;
          else v.playbackRate = 16;
          for (const b of document.querySelectorAll(".ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-ad-skip-button-slot button")) b.click();
        } else if (inAd) {
          inAd = false;
          if (v) {
            v.muted = wasMuted;
            v.playbackRate = wasRate;
          }
        }
        const enforce = document.querySelector("ytd-enforcement-message-view-model");
        if (enforce && v && v.paused && !ad) {
          document.querySelector("tp-yt-paper-dialog #dismiss-button, ytd-enforcement-message-view-model #dismiss-button button")?.click();
          void v.play().catch(() => {
          });
        }
        if (!ad && !inAd && !enforce) {
          window.clearInterval(adTimer);
          adTimer = 0;
        }
      }
    }
    const sleep = ms => new Promise(r => window.setTimeout(r, ms));
    const ttUrl = id => {
      const es = performance.getEntriesByType("resource").filter(e => e.name.includes("/api/timedtext") && e.name.includes("v=" + id));
      return es.length ? es[es.length - 1].name : "";
    };
    function json3ToLines(data) {
      const out = [];
      for (const e of Array.isArray(data?.events) ? data.events : []) {
        if (!Array.isArray(e.segs) || e.aAppend) continue;
        const t = Math.round(Math.max(0, (e.tStartMs ?? 0) / 1000) * 100) / 100;
        const d = e.dDurationMs > 0 ? Math.round(e.dDurationMs / 10) / 100 : 0;
        // 유튜브 화면에 뜨는 칸(줄) 그대로: 자막 한 덩어리 안의 줄바꿈마다 한 줄
        for (const part of e.segs.map(x => x.utf8 ?? "").join("").split(/\n/)) {
          const text = part.replace(/\s+/g, " ").trim();
          if (!text || !/[\p{L}\p{N}]/u.test(text) || /^[\s\[\(]*(music|instrumental|음악|연주|박수)[\s\]\)]*$/i.test(text)) continue;
          const prev = out[out.length - 1];
          if (prev && prev.text === text && t - prev.t < .5) continue;
          out.push(d ? { t, d, text } : { t, text });
        }
      }
      return out.sort((a, b) => a.t - b.t);
    }
    // 인증 토큰이 필요 없는 앱용 요청으로 자막 목록을 받아 온다 (자막 버튼을 누르지 않아도 되고 빠르다)
    async function fetchInnertube(id, lang, dbg) {
      const clients = [
        { clientName: "ANDROID", clientVersion: "20.10.38", androidSdkVersion: 30, osName: "Android", osVersion: "11" },
        { clientName: "IOS", clientVersion: "20.10.4", deviceMake: "Apple", deviceModel: "iPhone16,2", osName: "iPhone", osVersion: "18.3.2.22D82" }
      ];
      for (const cl of clients) {
        try {
          const r = await fetch(`https://www.youtube.com/youtubei/v1/player?prettyPrint=false`, {
            method: "POST", credentials: "include", headers: { "content-type": "application/json" },
            body: JSON.stringify({ context: { client: { ...cl, hl: "ko", gl: "KR" } }, videoId: id, contentCheckOk: true, racyCheckOk: true })
          });
          if (!r.ok) { dbg.push(cl.clientName + " " + r.status); continue; }
          const j = await r.json();
          const tracks = j?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
          if (!tracks.length) { dbg.push(cl.clientName + " 자막 목록 없음(" + (j?.playabilityStatus?.status || "?") + ")"); continue; }
          const pick = tracks.find(t => lang && t.languageCode === lang) || tracks.find(t => t.kind !== "asr" && /^ko/.test(t.languageCode)) || tracks.find(t => /^ko/.test(t.languageCode)) || tracks.find(t => t.kind !== "asr") || tracks[0];
          const u = new URL(pick.baseUrl, location.href);
          u.searchParams.set("fmt", "json3");
          const rr = await fetch(u.href, { credentials: "include" });
          const txt = await rr.text();
          let lines = [];
          try { lines = txt ? json3ToLines(JSON.parse(txt)) : []; } catch {}
          dbg.push(cl.clientName + " 자막 " + pick.languageCode + " · " + lines.length + "줄");
          if (lines.length) return { ok: true, reason: "", lang: pick.languageCode, lines, tracks: [] };
        } catch (e) { dbg.push(cl.clientName + " 오류 " + String(e?.message || e).slice(0, 40)); }
      }
      return null;
    }
    async function fetchCaptions(lang, dbg = []) {
      const id = videoId();
      if (!id) return { ok: false, reason: "no-video", lines: [] };
      let url = ttUrl(id), turnedOn = false;
      if (!url) { const viaApi = await fetchInnertube(id, lang, dbg); if (viaApi) return viaApi; }
      const btn = document.querySelector(".ytp-subtitles-button");
      if (!url && btn) {
        // 섬 안에서는 조작 막대가 숨겨져 있어도 눌러진다. 이미 켜져 있었다면 껐다 켜서 주소를 다시 받는다
        if (btn.getAttribute("aria-pressed") === "true") { btn.click(); await sleep(400); }
        btn.click();
        turnedOn = true;
        for (let i = 0; i < 24 && !url; i++) { await sleep(250); url = ttUrl(id); }
      }
      dbg.push(btn ? "자막 버튼 " + (turnedOn ? "눌러 봄" : "이미 켜짐") : "자막 버튼 없음");
      if (turnedOn && btn && btn.getAttribute("aria-pressed") === "true") btn.click();
      dbg.push(url ? "자막 주소 찾음" : "자막 주소 없음");
      if (!url) return { ok: false, reason: "no-captions", lines: [] };
      const u = new URL(url);
      u.searchParams.set("fmt", "json3");
      if (lang) u.searchParams.set("lang", lang);
      u.searchParams.delete("tlang");
      let r, txt = "";
      try { r = await fetch(u.href, { credentials: "include" }); txt = await r.text(); } catch (e) { dbg.push("자막 요청 실패"); return { ok: false, reason: "error", lines: [], tracks: [] }; }
      let lines = [];
      try { lines = txt ? json3ToLines(JSON.parse(txt)) : []; } catch {}
      dbg.push("자막 응답 " + r.status + " · " + txt.length + "자 · " + lines.length + "줄");
      return { ok: lines.length > 0, reason: lines.length ? "" : "empty", lang: u.searchParams.get("lang") || "", lines, tracks: [] };
    }
    // 스크립트 창의 한 줄이 너무 길면 글자 수에 비례해 나눈다 (자막 주소를 못 받았을 때의 대용)
    function splitLong(lines, max = 28) {
      const out = [];
      lines.forEach((l, i) => {
        if (l.text.length <= max) { out.push(l); return; }
        const parts = [];
        let rest = l.text;
        while (rest.length > max + 6) {
          let cut = -1;
          for (const re of [/[.?!。…]\s+/g, /[,，、]\s+/g, /\s+/g]) {
            let m, best = -1;
            re.lastIndex = 0;
            while ((m = re.exec(rest)) && m.index + m[0].length <= max + 6) if (m.index + m[0].length >= 8) best = m.index + m[0].length;
            if (best > 0) { cut = best; break; }
          }
          if (cut < 0) cut = max;
          parts.push(rest.slice(0, cut).trim());
          rest = rest.slice(cut).trim();
        }
        if (rest) parts.push(rest);
        const end = lines[i + 1] ? lines[i + 1].t : l.t + Math.min(6, parts.length * 2.5);
        const span = Math.max(.5, end - l.t), total = parts.reduce((a, x) => a + x.length, 0);
        let acc = 0;
        for (const x of parts) { out.push({ t: Math.round((l.t + span * acc / total) * 100) / 100, text: x }); acc += x.length; }
      });
      return out;
    }
    // 자막 주소가 막혀도 유튜브 "스크립트" 창은 화면에 그려지므로 거기서 읽는다 (옛 화면 · 새 화면 둘 다)
    async function fetchTranscript(dbg) {
      const panelSel = '[target-id*="transcript"]';
      const segSel = "ytd-transcript-segment-renderer, transcript-segment-view-model";
      const segs = () => document.querySelectorAll(segSel);
      let opened = false;
      if (!segs().length) {
        const btn = document.querySelector("ytd-video-description-transcript-section-renderer button") ||
          [...document.querySelectorAll("button, yt-button-shape button")].find(b => /스크립트|transcript/i.test((b.getAttribute("aria-label") || "") + " " + (b.textContent || "")));
        if (!btn) { dbg.push("스크립트 버튼 없음"); return { ok: false, lines: [] }; }
        btn.click();
        opened = true;
        dbg.push("스크립트 창 열기");
      }
      for (let i = 0; i < 32 && !segs().length; i++) await sleep(250);
      dbg.push("구간 " + segs().length + "개");
      const lines = [];
      const toSec = m => (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]);
      for (const el of segs()) {
        const raw = (el.textContent || "").replace(/\s+/g, " ").trim();
        let ts = (el.querySelector(".segment-timestamp, .ytwTranscriptSegmentViewModelTimestamp, [class*='imestamp']")?.textContent || "").trim();
        let text = "";
        const txtEl = el.querySelector(".segment-text, yt-formatted-string.segment-text, [class*='egmentText'], [class*='egmentViewModelText']") ||
          [...el.querySelectorAll("span.yt-core-attributed-string")].find(x => !x.closest("[class*='imestamp']"));
        if (txtEl) text = (txtEl.textContent || "").replace(/\s+/g, " ").trim();
        let m = ts.match(/(?:(\d+):)?(\d{1,2}):(\d{2})/);
        if (!m) {
          // 구조를 몰라도 "0:12 가사" 꼴이면 글자에서 바로 읽는다
          const g = raw.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})\s*(.*)$/);
          if (g) { m = g; text = text || g[4]; }
        } else if (!text) text = raw.replace(ts, "").trim();
        text = text.replace(/^(?:\d+\s*(?:시간|분|초|hours?|minutes?|seconds?|hr|min|sec)\s*)+/i, "").trim();
        if (!m || !text || !/[\p{L}\p{N}]/u.test(text)) continue;
        lines.push({ t: toSec(m), text });
      }
      lines.splice(0, lines.length, ...splitLong(lines));
      if (!lines.length && segs()[0]) dbg.push("첫 구간: " + (segs()[0].textContent || "").replace(/\s+/g, " ").trim().slice(0, 50) + " [" + segs()[0].tagName.toLowerCase() + " " + [...segs()[0].querySelectorAll("*")].slice(0, 6).map(x => x.className ? String(x.className).split(" ")[0] : x.tagName.toLowerCase()).join(",") + "]");
      dbg.push("읽은 줄 " + lines.length);
      if (opened) document.querySelector(panelSel + " #visibility-button button, " + panelSel + " button[aria-label*='닫기'], " + panelSel + " button[aria-label*='Close']")?.click();
      return { ok: lines.length > 0, lines, tracks: [], lang: "" };
    }
    chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
      if (msg?.type === "yt-get") {
        reply(state());
      } else if (msg?.type === "yt-cmd") {
        reply({ ok: run(msg.action) });
      } else if (msg?.type === "yt-seek") {
        const v = video();
      } else if (msg?.type === "yt-lyrics") {
        // 플레이어가 실제로 쓰는 자막 주소(인증 토큰 포함)를 찾아 같은 페이지에서 받아 온다
        if (msg.id && videoId() && videoId() !== msg.id) { reply({ ok: false, reason: "other-video", lines: [], dbg: "이 탭의 영상(" + videoId() + ")이 요청한 영상과 달라요" }); return false; }
        const dbg = [];
        void fetchCaptions(msg.lang, dbg).then(r => r.ok ? r : fetchTranscript(dbg).then(t => t.ok ? t : r)).then(r => reply({ ...r, dbg: dbg.join(" › ") }), e => reply({ ok: false, reason: "error", lines: [], dbg: dbg.concat(String(e?.message || e)).join(" › ") }));
        return true;
        if (v) v.currentTime = Number(msg.time) || 0;
        reply({ ok: !!v });
      }
      return false;
    });
    let lastLogged = "";
    const logLater = () => {
      if (IS_BG) return;
      window.setTimeout(() => {
        const id = videoId();
        if (!id || id === lastLogged) return;
        const title = titleNow();
        if (!title || title === "YouTube") return logLater();
        lastLogged = id;
        tell({ type: "yt-history", video: { id, title, channel: channelNow() } });
      }, 2500);
    };
    document.addEventListener("yt-navigate-finish", logLater);
    window.addEventListener("load", logLater);
    logLater();
    const hook = () => {
      const v = video();
      if (!v || v.__isle) return;
      v.__isle = true;
      for (const ev of ["play", "pause", "ended", "volumechange"]) {
        v.addEventListener(ev, () => tell({ type: "yt-changed" }));
      }
      v.loop = mode().rep === "one";
      v.addEventListener("loadedmetadata", () => { v.__atEnd = false; v.loop = mode().rep === "one"; });
      // 음악 탭: 곡이 끝나기 직전에 다음 곡으로 (셔플 · 전체 반복 · 재생목록 이어 듣기)
      v.addEventListener("timeupdate", () => {
        if (!document.documentElement.hasAttribute("data-isle-music") || v.__atEnd) return;
        const m = mode();
        if (m.rep === "one" || !isFinite(v.duration) || v.duration < 3 || v.duration - v.currentTime > 0.6) return;
        if (plItems().length > 1 || m.shuf || m.rep === "all") { v.__atEnd = true; if (!nextTrack(true)) v.__atEnd = false; }
      });
    };
    hook();
    window.setInterval(hook, 2e3);
  }
  var state2;
  var run2;
  var fill2;
  function tell(msg) {
    try {
      if (!chrome.runtime?.id || window.__isleBg) return;
      chrome.runtime.sendMessage(msg).catch(() => {
      });
    } catch {
    }
  }
})();
