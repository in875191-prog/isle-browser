"use strict";
(() => {
  // src/app/dom.ts
  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = String(v);
      else if (k === "text") el.textContent = String(v);
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === "style") el.setAttribute("style", String(v));
      else el.setAttribute(k, v === true ? "" : String(v));
    }
    for (const c of children) {
      if (c == null || c === false) continue;
      el.append(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return el;
  }
  function svg(path, size = 14, stroke = 0) {
    const NS = "http://www.w3.org/2000/svg";
    const el = document.createElementNS(NS, "svg");
    el.setAttribute("viewBox", "0 0 24 24");
    el.setAttribute("width", String(size));
    el.setAttribute("height", String(size));
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", path);
    if (stroke) {
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", "currentColor");
      p.setAttribute("stroke-width", String(stroke));
      p.setAttribute("stroke-linecap", "round");
      p.setAttribute("stroke-linejoin", "round");
    } else {
      p.setAttribute("fill", "currentColor");
    }
    el.append(p);
    return el;
  }
  function clear(el) {
    el.replaceChildren();
  }
  function dot(color, size = 7) {
    return h("i", { class: "dot", style: `width:${size}px;height:${size}px;background:${color}` });
  }
  function ago(ms) {
    const s = (Date.now() - ms) / 1e3;
    if (s < 60) return "방금";
    if (s < 3600) return `${Math.floor(s / 60)}분 전`;
    if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
    if (s < 86400 * 7) return `${Math.floor(s / 86400)}일 전`;
    return new Date(ms).toLocaleDateString("ko-KR");
  }
  function clock(sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    const h2 = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    return h2 ? `${h2}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
  }

  // src/vendor/icons.ts
  var ICONS = {
    // house.fill
    house: "M12 3.2 2.8 10.6V21h6.6v-5.4h5.2V21h6.6V10.6L12 3.2z",
    // bubble.left.fill
    bubble: "M12 3.6c-5 0-9 3.3-9 7.4 0 2.3 1.3 4.4 3.3 5.7-.2 1.2-.8 2.4-1.7 3.4 1.9-.2 3.6-.9 4.9-1.9 .8.2 1.6.3 2.5.3 5 0 9-3.3 9-7.5s-4-7.4-9-7.4z",
    // plus
    plus: "M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7V4z",
    // gearshape
    gear: "M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8zm0 1.8a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2zM10.9 2h2.2l.35 2.1c.6.17 1.16.4 1.67.71l1.9-1 1.55 1.55-1 1.9c.3.5.54 1.07.7 1.67l2.13.35v2.2l-2.12.35c-.17.6-.4 1.16-.71 1.67l1 1.9-1.55 1.55-1.9-1c-.5.3-1.07.54-1.67.7L13.1 22h-2.2l-.35-2.12c-.6-.17-1.16-.4-1.67-.71l-1.9 1L5.43 18.6l1-1.9c-.3-.5-.54-1.07-.7-1.67L3.6 14.7v-2.2l2.12-.35c.17-.6.4-1.16.71-1.67l-1-1.9 1.55-1.55 1.9 1c.5-.3 1.07-.54 1.67-.7L10.9 2z",
    gearFill:
      "M10.9 2h2.2l.35 2.1c.6.17 1.16.4 1.67.71l1.9-1 1.55 1.55-1 1.9c.3.5.54 1.07.7 1.67l2.13.35v2.2l-2.12.35c-.17.6-.4 1.16-.71 1.67l1 1.9-1.55 1.55-1.9-1c-.5.3-1.07.54-1.67.7L13.1 22h-2.2l-.35-2.12c-.6-.17-1.16-.4-1.67-.71l-1.9 1L5.43 18.6l1-1.9c-.3-.5-.54-1.07-.7-1.67L3.6 14.7v-2.2l2.12-.35c.17-.6.4-1.16.71-1.67l-1-1.9 1.55-1.55 1.9 1c.5-.3 1.07-.54 1.67-.7L10.9 2zM12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z",
    // speaker.wave.2
    speakerOn:
      "M11 4.5 6.5 8.2H3.4v7.6h3.1L11 19.5v-15zm3.2 3a5.3 5.3 0 0 1 0 9 .9.9 0 0 0 .9 1.55 7.1 7.1 0 0 0 0-12.1.9.9 0 0 0-.9 1.55zm2.6-3.1a8.9 8.9 0 0 1 0 15.2.9.9 0 0 0 .92 1.55 10.7 10.7 0 0 0 0-18.3.9.9 0 0 0-.92 1.55z",
    // speaker.slash
    speakerOff: "M11 4.5 6.5 8.2H3.4v7.6h3.1L11 19.5v-15zm3.6 4.1 1.27-1.27 2.33 2.33 2.33-2.33 1.27 1.27L19.47 11l2.33 2.33-1.27 1.27-2.33-2.33-2.33 2.33-1.27-1.27L16.93 11 14.6 8.6z",
    // arrow.up.right
    arrowUpRight: "M8.5 7h8.5v8.5h-2V10.4l-7.1 7.1-1.4-1.4 7.1-7.1H8.5V7z",
    // arrow.clockwise (stroke)
    arrowClockwise: "M19 12a7 7 0 1 1-2.05-4.95M19 4.5V8h-3.5",
    // chevron.right
    chevronRight: "M9 5.5 15.5 12 9 18.5",
    chevronLeft: "M15 5.5 8.5 12 15 18.5",
    // chevron.up
    chevronUp: "M5.5 15 12 8.5 18.5 15",
    // checkmark
    check: "M5 12.5 9.5 17 19 7.5",
    // arrow.up (send)
    arrowUp: "M12 4.5 5.5 11l1.5 1.5 4-4V19.5h2V8.5l4 4L18.5 11 12 4.5z",
    // exclamationmark
    bang: "M11 4h2v10h-2V4zm0 12.2h2v2.2h-2v-2.2z",
    // xmark
    xmark: "M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4 6.4 5z",
    // timer
    timer: "M12 4.2a7.8 7.8 0 1 0 0 15.6 7.8 7.8 0 0 0 0-15.6zm0 1.9a5.9 5.9 0 1 1 0 11.8 5.9 5.9 0 0 1 0-11.8zm-.95 2.3v4.2l3.3 2 .95-1.55-2.4-1.45V8.4h-1.85zM9.2 2h5.6v1.7H9.2V2z",
    // ellipsis
    ellipsis: "M6 10.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zm6 0a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zm6 0a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z",
    // star.fill
    star: "M12 3.2l2.6 5.55 5.9.82-4.3 4.3 1.05 6.13L12 17.1l-5.25 2.9L7.8 13.87 3.5 9.57l5.9-.82L12 3.2z",
    // square.stack.fill
    stack: "M5 8h14v11.5H5V8zm1.8-3h10.4v1.6H6.8V5zm1.6-2.6h7.2V4H8.4V2.4z",
    // doc.on.doc (copy)
    copy: "M9 3.5h8.5L21 7v10.5H9v-14zm1.8 1.8v10.4h8.4V7.8l-2.5-2.5h-5.9zM3 7.5h4.2v1.8H4.8v10.4h8.4v-2.2H15v4H3v-14z",
    // chevron.up.chevron.down
    chevronUpDown: "M8 9.5 12 5.5l4 4M8 14.5l4 4 4-4",
    // arrow.triangle.pull (stroked)
    pull: "M6 3a2.2 2.2 0 1 1 0 4.4A2.2 2.2 0 0 1 6 3zM6 7.4v9.2M6 16.6a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM18 16.6a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM18 16.6V9a3 3 0 0 0-3-3h-4.5M13 3.5 10.5 6 13 8.5",
    // eye (stroked)
    eye: "M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
    // checkmark.seal.fill (even-odd)
    seal: "M12 1.8 14.23 3.69 17.1 3.17 18.08 5.92 20.83 6.9 20.31 9.77 22.2 12 20.31 14.23 20.83 17.1 18.08 18.08 17.1 20.83 14.23 20.31 12 22.2 9.77 20.31 6.9 20.83 5.92 18.08 3.17 17.1 3.69 14.23 1.8 12 3.69 9.77 3.17 6.9 5.92 5.92 6.9 3.17 9.77 3.69zM7.4 12.3 8.8 10.9 10.7 12.8 15.2 8.3 16.6 9.7 10.7 15.6z",
    // xmark.octagon.fill (even-odd)
    octagonX:
      "M21.61 15.98 15.98 21.61 8.02 21.61 2.39 15.98 2.39 8.02 8.02 2.39 15.98 2.39 21.61 8.02zM8.53 7.66 12 11.13 15.47 7.66 16.34 8.53 12.87 12 16.34 15.47 15.47 16.34 12 12.87 8.53 16.34 7.66 15.47 11.13 12 7.66 8.53z",
    // doc.text
    doc: "M6.5 2.6h7l4 4v14.8h-11V2.6zm6.6 1.6v3.3h3.3l-3.3-3.3zM8.6 11h6.8v1.5H8.6V11zm0 3.4h6.8v1.5H8.6v-1.5z",
  };

  // src/vendor/py-icons.ts
  var PY_ICONS = {
    blocks: "M3 13h8v8H3zM13 13h8v8h-8zM8 3h8v8H8z",
    teddy:
      "M7 2.5a3 3 0 0 1 2.9 2.2A7 7 0 0 1 12 4.4c.73 0 1.44.1 2.1.3A3 3 0 1 1 18 8.6a7 7 0 0 1 1 3.6c0 1.6-.53 3.06-1.42 4.24A3 3 0 1 1 13.6 21a7.1 7.1 0 0 1-3.2 0 3 3 0 1 1-4-4.56A6.97 6.97 0 0 1 5 12.2c0-1.3.36-2.53 1-3.58A3 3 0 0 1 7 2.5zM9.5 10.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm5 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM12 13.6c-1 0-1.8.5-1.8 1.2s.8 1.4 1.8 1.4 1.8-.7 1.8-1.4-.8-1.2-1.8-1.2z",
    book: "M4 4.5A2.5 2.5 0 0 1 6.5 2H20v16H6.5a1.5 1.5 0 0 0 0 3H20v1H6.5A2.5 2.5 0 0 1 4 19.5zM8 6v2h8V6z",
    eyeOff:
      "M3.3 2 22 20.7l-1.4 1.4-3.3-3.3A10.6 10.6 0 0 1 12 20C5.6 20 2 13.4 2 13.4a18.6 18.6 0 0 1 4.3-5.1L1.9 3.4zm5.4 7.7a3.6 3.6 0 0 0 5 5zM12 6.8c6.4 0 10 6.6 10 6.6a18.4 18.4 0 0 1-2.9 3.9l-2.9-2.9a5.2 5.2 0 0 0-5.6-5.6L8.3 6.5A10.4 10.4 0 0 1 12 6.8z",
    expand: "M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z",
    gauge: "M12 4a9 9 0 0 1 9 9c0 2-.65 3.85-1.76 5.35l-1.6-1.2A7 7 0 1 0 6.36 17.15l-1.6 1.2A9 9 0 0 1 12 4zm4.2 4.4 1.4 1.4-4.2 4.2a1.5 1.5 0 1 1-1.4-1.4z",
    play: "M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z",
    pause: "M6 4h4v16H6zM14 4h4v16h-4z",
    next: "M4 5.5v13a1 1 0 0 0 1.55.83L15 13.1V18a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2a1 1 0 0 0-1 1v4.9L5.55 4.67A1 1 0 0 0 4 5.5z",
    prev: "M20 5.5v13a1 1 0 0 1-1.55.83L9 13.1V18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v4.9l9.45-6.23A1 1 0 0 1 20 5.5z",
    stop: "M6 6h12v12H6z",
    folder: "M3 6.5A2.5 2.5 0 0 1 5.5 4h4.2l2.2 2.2h6.6A2.5 2.5 0 0 1 21 8.7v8.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z",
    search: "M10.5 3a7.5 7.5 0 0 1 5.96 12.05l4.25 4.24-1.42 1.42-4.24-4.25A7.5 7.5 0 1 1 10.5 3zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z",
    trash: "M9 3h6l1 2h4v2H4V5h4zM6 9h12l-1 11a1.5 1.5 0 0 1-1.5 1.4h-7A1.5 1.5 0 0 1 7 20z",
    download: "M11 3h2v9.6l3.3-3.3 1.4 1.4L12 16.4l-5.7-5.7 1.4-1.4 3.3 3.3zM4 18h16v2H4z",
    heart: "M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.8 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.7 1.2-1.6 2.8-2.7 4.8-2.7 3.4 0 5.6 3.3 4.4 6.7-1.7 4.7-9.2 9.3-9.2 9.3z",
    list: "M4 6h2v2H4zm4 0h12v2H8zM4 11h2v2H4zm4 0h12v2H8zM4 16h2v2H4zm4 0h12v2H8z",
    clock: "M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zm-1 4.5v6l5 3 1-1.6-4-2.4V7z",
    undo: "M9 5 3.5 10 9 15v-3.5h5a4 4 0 0 1 0 8h-2v2h2a6 6 0 0 0 0-12H9z",
    sparkle: "M12 2l2.2 6.3L20.5 10.5l-6.3 2.2L12 19l-2.2-6.3L3.5 10.5l6.3-2.2zM19 15l1 2.6L22.6 18.6 20 19.6 19 22.2l-1-2.6-2.6-1 2.6-1z",
    broom: "M19.4 2.6 21 4.2l-6.3 6.3.9.9c1 1 1.1 2.5.4 3.6L13 21H3l1.2-1.2C5.5 18.5 6 16.6 6 14.8L8.5 11.6c1.1-.7 2.6-.6 3.6.4l.9.9z",
    plus: "M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z",
    reveal: "M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14zM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z",
    external: "M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14z",
  };

  // src/vendor/core/anim.ts
  var Ease = {
    out: (t2) => 1 - Math.pow(1 - t2, 3),
    inOut: (t2) => (t2 < 0.5 ? 4 * t2 * t2 * t2 : 1 - Math.pow(-2 * t2 + 2, 3) / 2),
    back: (t2) => {
      const c1 = 1.7;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t2 - 1, 3) + c1 * Math.pow(t2 - 1, 2);
    },
    lin: (t2) => t2,
    easeIn: (t2) => t2 * t2 * t2,
  };
  var lerp = (a, b, t2) => a + (b - a) * t2;
  function cubicBezier(x1, y1, x2, y2) {
    const cx = (t2) => (1 - t2) ** 2 * 3 * t2 * x1 + 3 * (1 - t2) * t2 * t2 * x2 + t2 ** 3;
    const cy = (t2) => (1 - t2) ** 2 * 3 * t2 * y1 + 3 * (1 - t2) * t2 * t2 * y2 + t2 ** 3;
    return (x) => {
      let lo = 0;
      let hi = 1;
      let t2 = x;
      for (let i = 0; i < 12; i++) {
        const v = cx(t2);
        if (v < x) lo = t2;
        else hi = t2;
        t2 = (lo + hi) / 2;
      }
      return cy(t2);
    };
  }
  var closeCurve = cubicBezier(0.45, 0, 0.2, 1);

  // src/vendor/core/sound.ts
  var SOUND_NAMES = [
    "peek",
    "open",
    "close",
    "hover",
    "blip",
    "slap",
    "annoyed",
    "dizzy",
    "greet",
    "work",
    "finish",
    "error",
    "approval",
    "question",
    "approve",
    "gulp",
    "tick",
    "send",
    "love",
    "pop",
    "proud",
    "wink",
    "yawn",
    "attach",
    "think",
    "search",
    "rate",
    "sleep",
    "greeting",
  ];
  function soundUrl(name) {
    const rt = globalThis.chrome?.runtime;
    return rt?.getURL ? rt.getURL(`sounds/${name}.wav`) : `/sounds/${name}.wav`;
  }
  var SoundEngine = class {
    enabled = true;
    volume = 0.12;
    ctx = null;
    master = null;
    buffers = /* @__PURE__ */ new Map();
    loading = null;
    idleTimer = null;
    /** Sounds still playing, by name, so one can be faded out (the greeting). */
    playing = /* @__PURE__ */ new Map();
    /** Creates the context and decodes every WAV. Safe to call more than once. */
    pending = new Map();
    decoder = null;
    load(name) {
      if (this.buffers.has(name)) return Promise.resolve(this.buffers.get(name));
      let p = this.pending.get(name);
      if (p) return p;
      p = (async () => {
        try {
          const Off = window.OfflineAudioContext ?? window.webkitOfflineAudioContext;
          if (!Off || !SOUND_NAMES.includes(name)) return null;
          this.decoder ??= new Off(1, 1, 44100);
          const res = await fetch(soundUrl(name));
          if (!res.ok) return null;
          const buf = await this.decoder.decodeAudioData(await res.arrayBuffer());
          this.buffers.set(name, buf);
          return buf;
        } catch {
          return null;
        } finally {
          this.pending.delete(name);
        }
      })();
      this.pending.set(name, p);
      return p;
    }
    preload(names = ["open", "greeting", "tick", "pop", "hover"]) {
      if (this.loading) return this.loading;
      this.ensure();
      this.loading = Promise.all(names.map((n) => this.load(n))).then(() => {});
      return this.loading;
    }
    preloadAll() {
      if (this.loading) return this.loading;
      this.loading = (async () => {
        // 소리 파일은 '조용한' OfflineAudioContext 로 미리 풀어 둔다.
        // 진짜 AudioContext 는 사용자가 한 번이라도 누른 뒤에 만든다 —
        // 그 전에 만들면 크롬이 "AudioContext was not allowed to start" 경고를 남긴다 (인스타 등 모든 페이지의 섬에서).
        const Off = window.OfflineAudioContext ?? window.webkitOfflineAudioContext;
        if (!Off) return;
        const ctx = new Off(1, 1, 44100);
        this.ensure();
        await Promise.all(
          SOUND_NAMES.map(async (name) => {
            try {
              const res = await fetch(soundUrl(name));
              if (!res.ok) return;
              const buf = await ctx.decodeAudioData(await res.arrayBuffer());
              this.buffers.set(name, buf);
            } catch {}
          }),
        );
      })();
      return this.loading;
    }
    /** 진짜 소리 장치는 '이 화면을 지금 막 누른 순간'에만 연다 (없으면 null — 아직 소리를 낼 수 없음).
     *  예전에 누른 적만 있는 것(hasBeenActive)으로는 부족하다: 다른 사이트 위에 뜬 섬(iframe)은
     *  부모 페이지를 누른 것까지 '누른 적 있음'으로 치지만 크롬 자동재생은 막아서 경고가 남는다. */
    ensure() {
      if (this.ctx) return this.ctx;
      if (!navigator.userActivation?.isActive) return null;
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = this.volume;
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;
      return ctx;
    }
    /** WebView2 can hand us a suspended context; call after any user input. */
    resume() {
      this.ensure();
      if (this.idleTimer != null) {
        window.clearTimeout(this.idleTimer);
        this.idleTimer = null;
      }
      void this.ctx?.resume();
    }
    /**
     * Called when the island goes quiet. A running AudioContext keeps an audio
     * thread and its render quantum alive even with nothing playing, which shows
     * up as a steady trickle of CPU on a machine that is supposed to be idle.
     *
     * The delay covers the tail of whatever just played — suspending mid-sound
     * would clip it — and `play()` resumes the context on its own.
     */
    idle() {
      if (!this.ctx || this.ctx.state !== "running" || this.idleTimer != null) return;
      this.idleTimer = window.setTimeout(() => {
        this.idleTimer = null;
        void this.ctx?.suspend();
      }, 1500);
    }
    setVolume(v) {
      this.volume = Math.max(0, Math.min(0.2, v));
      if (this.master) this.master.gain.value = this.volume;
    }
    setEnabled(on) {
      this.enabled = on;
    }
    play(name) {
      if (!this.enabled) return;
      const ctx = this.ensure();
      const master = this.master;
      const buf = this.buffers.get(name);
      if (!ctx || !master) return;
      if (!buf) {
        const asked = performance.now();
        void this.load(name).then((b) => {
          if (b && performance.now() - asked < 400) this.play(name);
        });
        return;
      }
      if (this.idleTimer != null) {
        window.clearTimeout(this.idleTimer);
        this.idleTimer = null;
      }
      if (ctx.state === "suspended") void ctx.resume();
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const gain = ctx.createGain();
      src.connect(gain);
      gain.connect(master);
      const voice = { src, gain };
      let voices = this.playing.get(name);
      if (!voices) this.playing.set(name, (voices = /* @__PURE__ */ new Set()));
      voices.add(voice);
      src.onended = () => {
        voices.delete(voice);
        gain.disconnect();
      };
      src.start();
    }
    /** Fades every playing copy of `name` to silence over `seconds`, then stops it. */
    fadeOut(name, seconds) {
      const ctx = this.ctx;
      const voices = this.playing.get(name);
      if (!ctx || !voices) return;
      const t2 = ctx.currentTime;
      for (const { src, gain } of voices) {
        gain.gain.cancelScheduledValues(t2);
        gain.gain.setValueAtTime(gain.gain.value, t2);
        gain.gain.linearRampToValueAtTime(0, t2 + seconds);
        try {
          src.stop(t2 + seconds);
        } catch {}
      }
    }
  };
  var Sound = new SoundEngine();

  // src/shared/quiet.ts
  var now = () => performance.now() / 1e3;
  var rgba = (c, a = 1) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;
  // 캐릭터는 그리지 않는다. 예전 코드가 부르는 이름만 받아 주고 아무 일도 하지 않는다
  var QuietEngine = function () {
    const noop = () => {};
    return new Proxy({ state: "idle", permanentEmote: null, lookX: 0, lookY: 0, setState(s) { this.state = s; } }, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => ((t[k] = v), true) });
  };

  // src/vendor/i18n/i18n.ts
  var KO = {
    "Auto (seasons)": "자동 (계절)",
    None: "없음",
    "Party hat": "파티 모자",
    Beanie: "비니",
    Crown: "왕관",
    Sunglasses: "선글라스",
    "Round glasses": "동그란 안경",
    Bow: "리본",
    Scarf: "목도리",
    "Witch hat": "마녀 모자",
    Pumpkin: "호박",
    "Santa hat": "산타 모자",
    "Bunny ears": "토끼 귀",
    Wardrobe: "옷장",
    AUTO: "자동",
    "Auto · {outfit}": "자동 · {outfit}",
    "Auto · follows the seasons (now: {outfit})": "자동 · 계절 따라 (지금: {outfit})",
  };
  function N_(key) {
    return key;
  }
  function t(key, vars) {
    let s = KO[key] ?? key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    return s;
  }
  function labels(keys) {
    const out = {};
    for (const k of Object.keys(keys)) {
      Object.defineProperty(out, k, { enumerable: true, get: () => t(keys[k]) });
    }
    return out;
  }

  var OUTFIT_SELECTIONS = ["none"];

  // src/vendor/core/layout.ts
  function botGlowColor(s) {
    switch (s) {
      case "working":
        return "#3B9EFF";
      case "thinking":
        return "#A78BFA";
      case "searching":
        return "#6366F1";
      case "approval":
        return "#F5A524";
      case "error":
      case "angry":
        return "#F4505E";
      case "finished":
        return "#34D399";
      case "ratelimit":
        return "#F59E0B";
      default:
        return "#FFFFFF";
    }
  }
  function botGlowOpacity(s) {
    switch (s) {
      case "idle":
      case "sleeping":
        return 0.15;
      case "dizzy":
        return 0;
      default:
        return 0.65;
    }
  }

  // src/shared/face.ts
  // 화면 구석의 얼굴 자리 (비어 있음). 커서 · 기분 신호를 받는 이름만 남겨 둔다
  var FaceView = class {
    engine = new QuietEngine();
    onPointer = null;
    onPoke = null;
    ignorePointerUntil = 0;
    outfitNow = "none";
    constructor(size, doc = document) {
      this.size = size;
      this.canvas = doc.createElement("canvas");
      this.canvas.width = this.canvas.height = 1;
      this.canvas.style.cssText = `width:${size}px;height:${size}px;display:block`;
      doc.addEventListener("pointermove", (e) => this.feedPointer(e.clientX, e.clientY), { passive: true });
      this.canvas.addEventListener("pointerdown", () => this.onPoke && this.onPoke());
    }
    feedPointer(x, y, fromPage = false) { this.onPointer?.(x, y, fromPage); }
    lookAt() {}
    resize() {}
    setOutfit() {}
    setState(s) { this.engine.setState(s); }
    flash() {}
    emote() {}
    greet() {}
    start() {}
    stop() {}
    frame() {}
  };
  var minis = /* @__PURE__ */ new Set();
  var miniLoop = false;
  var miniLast = performance.now();
  function tickMinis(now2) {
    if (document.hidden || window.__seomIdle) {
      miniLast = now2;
      window.setTimeout(() => requestAnimationFrame(tickMinis), 500);
      return;
    }
    const dt = Math.min(0.05, Math.max(0, (now2 - miniLast) / 1e3));
    miniLast = now2;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const m of minis) {
      if (!m.canvas.isConnected) {
        minis.delete(m);
        continue;
      }
      const ctx = m.canvas.getContext("2d");
      if (!ctx) continue;
      m.engine.update(dt);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, m.size, m.size);
      m.engine.draw(ctx, m.size, m.size);
    }
    if (minis.size) requestAnimationFrame(tickMinis);
    else miniLoop = false;
  }
  // 섬 없는 버전 — 얼굴 대신 색 있는 둥근 아이콘만 그린다 (엔진 호출은 아무 일도 안 하는 껍데기)
  function miniDot(color, bodySize, state = "idle", glyph = "") {
    const slot = document.createElement("span");
    slot.className = "mini plain";
    slot.style.width = `${bodySize}px`;
    slot.style.height = `${bodySize}px`;
    slot.style.setProperty("--mc", color);
    if (glyph) {
      const ns = "http://www.w3.org/2000/svg";
      const s = document.createElementNS(ns, "svg");
      s.setAttribute("viewBox", "0 0 24 24");
      const p = document.createElementNS(ns, "path");
      p.setAttribute("d", glyph);
      s.append(p);
      slot.append(s);
    }
    const noop = () => {};
    const engine = new Proxy({ permanentEmote: null }, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => ((t[k] = v), true) });
    return { el: slot, engine };
  }

  // src/shared/store.ts
  var DEFAULT_SETTINGS = {
    engine: "google",
    openIn: "new",
    ai: "chatgpt",
    aiSend: true,
    sortMode: "type",
    sortRoot: "",
    sortEnglish: false,
    ytFocus: false,
    ytNoAds: true,
    sound: true,
    soundVolume: 60,
    mailFeed: true,
    mailAccount: 0,
    mailNotify: "vip",
    mailVip: [],
    mailIgnore: [],
    moodOn: true,
    outfit: "auto",
    ytAccount: true,
    aiList: ["chatgpt", "claude", "gemini", "perplexity", "grok", "deepseek", "copilot"],
    customAis: [],
    askBeforeDelete: true,
    launch: "island",
    aiWhere: "panel",
    ytWhere: "panel",
    newtabIsland: "notch",
    notchEverywhere: true,
    islandSide: "left",
    lite: false,
    muAnim: true,
    muFlow: true,
    muBlur: true,
    muBg: true,
    muEq: true,
    muFast: true,
    animUi: true,
    animPal: true,
    animBg: true,
    animIsland: true,
    pageWalk: true,
    chzzkOn: true,
    gamesOn: true,
    chzzkFeed: true,
    ytFeed: true,
    feedEvery: 5,
  };
  async function getSettings() {
    const r = await chrome.storage.local.get("settings");
    return { ...DEFAULT_SETTINGS, ...(r.settings ?? {}) };
  }
  async function setSettings(patch) {
    const next = { ...(await getSettings()), ...patch };
    await chrome.storage.local.set({ settings: next });
    return next;
  }
  async function getList(key) {
    const r = await chrome.storage.local.get(key);
    return Array.isArray(r[key]) ? r[key] : [];
  }
  async function setList(key, list) {
    await chrome.storage.local.set({ [key]: list });
  }
  var thumbOf = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
  var Favorites = {
    all: () => getList("favorites"),
    async has(id) {
      return (await this.all()).some((v) => v.id === id);
    },
    async add(v, folder = "기본") {
      const list = (await this.all()).filter((x) => x.id !== v.id);
      list.unshift({ ...v, thumb: v.thumb || thumbOf(v.id), folder: folder || "기본", at: Date.now() });
      await setList("favorites", list);
    },
    async remove(id) {
      await setList(
        "favorites",
        (await this.all()).filter((x) => x.id !== id),
      );
    },
    async move(id, folder) {
      await setList(
        "favorites",
        (await this.all()).map((x) => (x.id === id ? { ...x, folder } : x)),
      );
    },
    async folders() {
      return [...new Set((await this.all()).map((v) => v.folder || "기본"))];
    },
  };
  var History = {
    all: () => getList("ytHistory"),
    async add(v) {
      const list = (await this.all()).filter((x) => x.id !== v.id);
      list.unshift({ ...v, thumb: v.thumb || thumbOf(v.id), at: Date.now() });
      await setList("ytHistory", list.slice(0, 500));
    },
    async remove(id) {
      await setList(
        "ytHistory",
        (await this.all()).filter((x) => x.id !== id),
      );
    },
    async clear(olderThanDays) {
      if (olderThanDays == null) return setList("ytHistory", []);
      const cut = Date.now() - olderThanDays * 864e5;
      await setList(
        "ytHistory",
        (await this.all()).filter((x) => (x.at ?? 0) >= cut),
      );
    },
  };

  // src/shared/engines.ts
  var AIS = [
    { id: "chatgpt", name: "ChatGPT", home: "https://chatgpt.com/", color: "#10A37F" },
    { id: "claude", name: "Claude", home: "https://claude.ai/new", color: "#E07950" },
    { id: "gemini", name: "Gemini", home: "https://gemini.google.com/app", color: "#4285F4" },
    { id: "perplexity", name: "Perplexity", home: "https://www.perplexity.ai/", color: "#20B8CD", url: "https://www.perplexity.ai/search?q={q}" },
    { id: "grok", name: "Grok", home: "https://grok.com/", color: "#E5E7EB" },
    { id: "deepseek", name: "DeepSeek", home: "https://chat.deepseek.com/", color: "#4D6BFE" },
    { id: "copilot", name: "Copilot", home: "https://copilot.microsoft.com/", color: "#2AB0F2" },
    { id: "lechat", name: "Le Chat", home: "https://chat.mistral.ai/chat", color: "#FA520F" },
    { id: "wrtn", name: "뤼튼", home: "https://wrtn.ai/", color: "#7B61FF" },
    { id: "metaai", name: "Meta AI", home: "https://www.meta.ai/", color: "#0866FF" },
    { id: "qwen", name: "Qwen", home: "https://chat.qwen.ai/", color: "#615CED" },
    { id: "kimi", name: "Kimi", home: "https://www.kimi.com/", color: "#9CA3AF" },
    { id: "poe", name: "Poe", home: "https://poe.com/", color: "#5D5CDE" },
    { id: "huggingchat", name: "HuggingChat", home: "https://huggingface.co/chat/", color: "#FFD21E" },
    { id: "notebooklm", name: "NotebookLM", home: "https://notebooklm.google.com/", color: "#A8C7FA" },
  ];
  // AI 는 ChatGPT · Gemini · Claude 만
  var ONLY_AI = ["chatgpt", "gemini", "claude"];
  AIS.splice(0, AIS.length, ...ONLY_AI.map((id) => AIS.find((a) => a.id === id)));
  var customAis = [];
  function setCustomAis(list) {
    customAis = (list ?? []).map((a) => ({ ...a, custom: true }));
  }
  var allAis = () => [...AIS];
  var aiDef = (id) => allAis().find((a) => a.id === id) ?? AIS[0];
  function makeCustomAi(name, url) {
    let u = url.trim();
    if (!/^https?:\/\//.test(u)) u = `https://${u}`;
    let host = "";
    try {
      host = new URL(u).hostname;
    } catch {
      return null;
    }
    if (!host.includes(".")) return null;
    let h2 = 0;
    for (const c of host) h2 = (h2 * 31 + c.charCodeAt(0)) % 360;
    return { id: `c-${host.replace(/[^a-z0-9]/gi, "")}`, name: name.trim() || host.replace(/^www\./, ""), home: u, color: `hsl(${h2} 60% 60%)`, custom: true };
  }
  var SITES = {
    유튜브: "https://www.youtube.com",
    youtube: "https://www.youtube.com",
    네이버: "https://www.naver.com",
    naver: "https://www.naver.com",
    구글: "https://www.google.com",
    google: "https://www.google.com",
    지메일: "https://mail.google.com",
    gmail: "https://mail.google.com",
    메일: "https://mail.google.com",
    다음: "https://www.daum.net",
    깃허브: "https://github.com",
    github: "https://github.com",
    챗지피티: "https://chatgpt.com",
    chatgpt: "https://chatgpt.com",
    지피티: "https://chatgpt.com",
    gpt: "https://chatgpt.com",
    클로드: "https://claude.ai",
    claude: "https://claude.ai",
    제미나이: "https://gemini.google.com",
    gemini: "https://gemini.google.com",
    넷플릭스: "https://www.netflix.com",
    인스타: "https://www.instagram.com",
    인스타그램: "https://www.instagram.com",
    쿠팡: "https://www.coupang.com",
    나무위키: "https://namu.wiki",
    드라이브: "https://drive.google.com",
    캘린더: "https://calendar.google.com",
    번역기: "https://translate.google.com",
    파파고: "https://papago.naver.com",
    카카오맵: "https://map.kakao.com",
    네이버지도: "https://map.naver.com",
    웹툰: "https://comic.naver.com",
  };
  var CATEGORIES = {
    이미지: ["jpg", "jpeg", "png", "gif", "bmp", "webp", "heic", "svg", "tif", "tiff", "ico", "psd", "avif"],
    동영상: ["mp4", "mkv", "avi", "mov", "wmv", "webm", "flv", "m4v"],
    음악: ["mp3", "wav", "flac", "m4a", "aac", "ogg", "wma", "opus"],
    문서: ["pdf", "doc", "docx", "hwp", "hwpx", "txt", "rtf", "odt", "md", "ppt", "pptx", "xls", "xlsx", "csv", "key"],
    압축파일: ["zip", "rar", "7z", "tar", "gz", "bz2", "xz", "alz", "egg"],
    설치파일: ["exe", "msi", "msix", "appx", "apk", "dmg", "iso"],
    코드: ["py", "js", "ts", "html", "css", "json", "java", "c", "cpp", "cs", "go", "rs", "ipynb", "sql", "xml", "yml", "yaml"],
    글꼴: ["ttf", "otf", "woff", "woff2"],
  };
  var OTHER = "기타";
  var CATEGORY_EN = {
    이미지: "Images",
    동영상: "Videos",
    음악: "Music",
    문서: "Documents",
    압축파일: "Archives",
    설치파일: "Installers",
    코드: "Code",
    글꼴: "Fonts",
    기타: "Others",
  };
  var CATEGORY_COLOR = {
    이미지: "#F472B6",
    동영상: "#F87171",
    음악: "#A78BFA",
    문서: "#60A5FA",
    압축파일: "#FBBF24",
    설치파일: "#34D399",
    코드: "#22D3EE",
    글꼴: "#C0C4CC",
    기타: "#6B7079",
  };
  var MIME_HINT = [
    [/^image\//, "이미지"],
    [/^video\//, "동영상"],
    [/^audio\//, "음악"],
    [/^application\/pdf/, "문서"],
    [/^text\//, "문서"],
    [/zip|rar|7z|compressed|tar/, "압축파일"],
  ];
  function categoryOf(filename, mime = "") {
    const base2 = filename.split(/[\\/]/).pop() ?? filename;
    const ext = base2.includes(".") ? base2.split(".").pop().toLowerCase() : "";
    for (const [cat, exts] of Object.entries(CATEGORIES)) if (exts.includes(ext)) return cat;
    for (const [re, cat] of MIME_HINT) if (re.test(mime)) return cat;
    return OTHER;
  }
  function safeName(s) {
    return (
      s
        .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
        .replace(/[. ]+$/, "")
        .slice(0, 80) || "기타"
    );
  }
  function hostOf(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  }
  function sortedPath(filename, opts) {
    if (opts.mode === "off") return null;
    const base2 = filename.split(/[\\/]/).pop() || filename;
    const now2 = opts.now ?? /* @__PURE__ */ new Date();
    const month = `${now2.getFullYear()}-${String(now2.getMonth() + 1).padStart(2, "0")}`;
    const catKo = categoryOf(base2, opts.mime);
    const cat = opts.english ? (CATEGORY_EN[catKo] ?? catKo) : catKo;
    let dir;
    if (opts.mode === "site") dir = safeName(hostOf(opts.referrer || "") || hostOf(opts.url || "") || OTHER);
    else if (opts.mode === "date") dir = month;
    else if (opts.mode === "type_date") dir = `${cat}/${month}`;
    else dir = cat;
    const root = (opts.root ?? "").trim().replace(/^[\\/]+|[\\/]+$/g, "");
    return [
      root &&
        root
          .split(/[\\/]+/)
          .map(safeName)
          .join("/"),
      dir,
      base2,
    ]
      .filter(Boolean)
      .join("/");
  }
  function humanSize(n) {
    if (!n || n < 0) return "";
    const u = ["B", "KB", "MB", "GB", "TB"];
    let i = 0;
    let f = n;
    while (f >= 1024 && i < u.length - 1) {
      f /= 1024;
      i++;
    }
    return i === 0 ? `${f} B` : `${f.toFixed(f < 10 ? 1 : 0)} ${u[i]}`;
  }

  // src/shared/messages.ts
  function alive() {
    try {
      return !!chrome.runtime?.id;
    } catch {
      return false;
    }
  }
  var diagAskedAt = 0;
  function frameDiagOn() {
    if (Date.now() - diagAskedAt < 3e4) return;
    diagAskedAt = Date.now();
    void send({ type: "frameDiag-on" }).catch(() => {});
  }
  function send(msg) {
    if (!alive()) return Promise.reject(new Error("Extension context invalidated"));
    try {
      return chrome.runtime.sendMessage(msg);
    } catch (err) {
      return Promise.reject(err);
    }
  }

  // src/app/core.ts
  function seg(items, value, on) {
    const el = h("div", { class: "seg" });
    for (const [v, label, extra] of items) {
      const b = h("button", { class: v === value ? "on" : "", onclick: () => on(v) }, h("span", { text: label }));
      if (extra) b.append(extra);
      el.append(b);
    }
    return el;
  }
  function chip(label, on, opts = {}) {
    const b = h("button", {
      class: opts.on ? "chip on" : "chip",
      title: opts.title ?? null,
      onclick: (e) => {
        e.stopPropagation();
        on();
      },
    });
    if (opts.color) b.append(h("i", { class: "chip-dot", style: `background:${opts.color}` }));
    if (opts.icon) b.append(svg(opts.icon, 10));
    if (label) b.append(h("span", { text: label }));
    return b;
  }
  function field(icon, input2, ...after) {
    return h("div", { class: "field" }, icon ? svg(icon, 11) : null, input2, ...after);
  }
  function input(placeholder, value = "") {
    const i = h("input", { type: "text", spellcheck: "false", placeholder, autocomplete: "off" });
    i.value = value;
    return i;
  }
  function iconBtn(icon, title, on, cls = "", stroke = 0) {
    return h(
      "button",
      {
        class: `icon-btn ${cls}`.trim(),
        title,
        onclick: (e) => {
          e.stopPropagation();
          on();
        },
      },
      svg(icon, 11, stroke),
    );
  }
  function empty(title, sub, ...extra) {
    return h("div", { class: "empty" }, h("b", { text: title }), h("span", { text: sub }), ...extra);
  }
  function switchBtn(on, change) {
    const b = h("button", { class: on ? "switch on" : "switch" });
    b.addEventListener("click", () => {
      const v = !b.classList.contains("on");
      b.classList.toggle("on", v);
      change(v);
    });
    return b;
  }
  function select(opts, value, on) {
    const el = h("select", {}, ...opts.map(([v, t2]) => h("option", { value: v, text: t2 })));
    el.value = value;
    el.addEventListener("change", () => on(el.value));
    return el;
  }
  var ICON = {
    sidebar: "M4 5h16v14H4z M15 5v14",
    island: "M7 4h10a3 3 0 0 1 3 3v0a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v0a3 3 0 0 1 3-3z M6 15h12 M8 19h8",
    close: "M6 6l12 12M18 6L6 18",
    back: "M15 5l-7 7 7 7",
    thumbUp: "M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 2.6 2.3L12.8 10H19a2 2 0 0 1 2 2.3l-1.2 6.2A2 2 0 0 1 17.8 20H7",
    later: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
    saveTo: "M4 6h11M4 11h11M4 16h7M18 13v8M14 17h8",
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
    refresh: "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7",
    tabs: "M3 6h7v4H3zM12 6h9v4h-9zM3 12h18v7H3z",
    page: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5",
    spark: "M12 3l2 5.5L19.5 10.5 14 12.5 12 18l-2-5.5L4.5 10.5 10 8.5z",
  };

  // src/app/friends.ts
  var dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  var pick = (xs) => xs[Math.floor(Math.random() * xs.length)];
  var shuffle = (xs) =>
    xs
      .map((x) => [Math.random(), x])
      .sort((a, b) => a[0] - b[0])
      .map((x) => x[1]);
  var FriendGames = class _FriendGames {
    constructor(later) {
      this.later = later;
    }
    flying = /* @__PURE__ */ new Set();
    bags = { home: [], room: [] };
    last = "";
    /** 자리에서 하는 놀이 (개요 화면 알약 안에서) */
    static HOME = ["catch", "highfive", "chat", "wave", "follow", "dance", "bubbles", "rps", "jump", "hide"];
    /** 뛰어다니는 놀이 (놀이방에서만) */
    static ROOM = ["tag", "train", "redlight", "chairs", "jumprope", "karaoke", "snowball", "photo", "treasure", "seesaw", "talent"];
    static NAMES = {
      tag: "술래잡기",
      train: "기차놀이",
      redlight: "무궁화 꽃이 피었습니다",
      chairs: "의자 뺏기",
      jumprope: "단체 줄넘기",
      karaoke: "노래방",
      snowball: "눈싸움",
      photo: "단체 사진",
      treasure: "보물찾기",
      seesaw: "시소",
      talent: "장기자랑",
      dance: "춤판",
    };
    /**
     * 놀이 하나를 골라 한다 (돌아가며). 끝날 때까지 걸리는 시간(ms)을 돌려준다.
     * where: "home" = 제자리 놀이만 (알약 밖으로 안 나감) · "room" = 놀이방에서 뛰어다니는 놀이
     */
    play(players, only, where = "home") {
      if (players.length < 2) return 0;
      let name = only;
      const movers = players.filter((p) => p.moveTo).length;
      if (!name) {
        const bag = this.bags[where];
        if (!bag.length) {
          let all;
          if (where === "room") {
            all = _FriendGames.ROOM.filter((g) => movers >= (["redlight", "chairs", "jumprope", "karaoke"].includes(g) ? 3 : 2));
            if (!all.length) all = ["dance"];
          } else {
            all = _FriendGames.HOME.filter((g) => g !== "hide" || players.length >= 3);
          }
          bag.push(...shuffle(all));
          if (bag[0] === this.last && bag.length > 1) bag.push(bag.shift());
        }
        name = bag.shift();
      }
      if (name === "hide" && players.length < 3) name = "dance";
      if ((name === "tag" || name === "train") && movers < 2) name = "rps";
      if (name === "redlight" && movers < 3) name = "jump";
      if (["snowball", "photo", "treasure", "seesaw", "talent"].includes(name) && movers < 2) name = "catch";
      if (["chairs", "jumprope", "karaoke"].includes(name) && movers < 3) name = "dance";
      this.last = name;
      const glowAll = (ms) => players.forEach((p) => p.glow?.(ms));
      switch (name) {
        case "highfive":
          return this.highfive(players);
        case "chat":
          return this.chat(players);
        case "wave": {
          const d = this.wave(players);
          glowAll(d);
          return d;
        }
        case "follow":
          return this.follow(players);
        case "hide":
          return this.hide(players);
        case "dance": {
          const d = this.dance(players);
          glowAll(d);
          return d;
        }
        case "bubbles":
          return this.bubbles(players);
        case "rps":
          return this.rps(players);
        case "jump":
          return this.jump(players);
        case "tag": {
          const d = this.tag(players);
          glowAll(d);
          return d;
        }
        case "train": {
          const d = this.train(players);
          glowAll(d);
          return d;
        }
        case "redlight":
          return this.redlight(players);
        case "chairs":
          return this.chairs(players);
        case "jumprope":
          return this.jumprope(players);
        case "snowball":
          return this.snowball(players);
        case "photo":
          return this.photo(players);
        case "treasure":
          return this.treasure(players);
        case "talent":
          return this.talent(players);
        case "karaoke":
          return this.karaoke(players);
        case "seesaw":
          return this.seesaw(players);
        default:
          return this.catch(players);
      }
    }
    get lastGame() {
      return this.last;
    }
    /** 하던 놀이를 멈춘다 (공도 치운다) */
    stop() {
      for (const b of this.flying) b.remove();
      this.flying.clear();
      for (const p of this.away) p.goHome?.(250);
      this.away.clear();
    }
    /** 알약 밖에 나가 있는 애들 */
    away = /* @__PURE__ */ new Set();
    move(p, to, ms) {
      this.away.add(p);
      p.moveTo?.(to.x, to.y, ms);
      p.engine.hop(0.14);
      if (ms > 500) this.later(ms / 2, () => p.engine.hop(0.12));
    }
    allHome(players, ms = 600) {
      for (const p of players) p.goHome?.(ms);
      for (const p of players) this.away.delete(p);
    }
    /** 뛰어다닐 곳 안의 아무 점 */
    spot(p, pad = 16) {
      const r = p.area();
      return { x: r.left + pad + Math.random() * (r.width - pad * 2), y: r.top + pad + Math.random() * (r.height - pad * 2) };
    }
    /** from 에서 가장 먼 점 (도망칠 곳) */
    farFrom(p, from) {
      let best = this.spot(p);
      for (let i = 0; i < 6; i++) {
        const c = this.spot(p);
        if (dist(c, from) > dist(best, from)) best = c;
      }
      return best;
    }
    // ── 놀이들 ───────────────────────────────────────────────────────────────
    watch(players, at, sec, except = []) {
      for (const p of players) if (!except.includes(p)) p.look(at.x, at.y, sec);
    }
    catch(players) {
      const throws = 4 + Math.floor(Math.random() * 2);
      let holder = pick(players);
      const STEP = 950;
      for (let i = 0; i < throws; i++) {
        const from = holder;
        const to = pick(players.filter((p) => p !== from));
        holder = to;
        const t2 = i * STEP;
        this.later(t2, () => {
          from.look(to.center().x, to.center().y, 1);
          this.watch(players, to.center(), 1.2, [from]);
          to.look(from.center().x, from.center().y, 0.8);
        });
        this.later(t2 + 260, () => {
          from.glow?.(500);
          from.engine.squash();
          this.ball(from.center(), to.center(), 620);
        });
        this.later(t2 + 880, () => {
          to.engine.hop(0.3);
          to.glow?.(500);
          if (Math.random() < 0.35) to.engine.triggerEmote(pick(["happy", "wink"]), 0.8);
        });
      }
      const end = throws * STEP + 200;
      this.later(end, () => {
        holder.engine.triggerEmote("proud", 1.4);
        for (const p of players) if (p !== holder) p.engine.triggerEmote("happy", 1);
      });
      return end + 1400;
    }
    highfive(players) {
      const [a, b] = shuffle(players);
      const ac = a.center();
      const bc = b.center();
      a.look(bc.x, bc.y, 2.2);
      b.look(ac.x, ac.y, 2.2);
      this.watch(players, { x: (ac.x + bc.x) / 2, y: (ac.y + bc.y) / 2 }, 2.2, [a, b]);
      a.glow?.(2400);
      b.glow?.(2400);
      this.later(450, () => {
        a.engine.squash();
        b.engine.squash();
      });
      this.later(700, () => {
        a.engine.hop(0.5);
        b.engine.hop(0.5);
      });
      this.later(860, () => {
        a.engine.emit("spark", 4);
        b.engine.emit("spark", 4);
        this.burst({ x: (ac.x + bc.x) / 2, y: (ac.y + bc.y) / 2 - 8 });
      });
      this.later(1200, () => {
        a.engine.triggerEmote("happy", 1.2);
        b.engine.triggerEmote("happy", 1.2);
        a.engine.doRoll(650, 1);
        b.engine.doRoll(650, 1);
        for (const p of players) if (p !== a && p !== b && Math.random() < 0.6) p.engine.triggerEmote("love", 1);
      });
      return 2600;
    }
    chat(players) {
      const order = shuffle(players);
      const pairs = [];
      for (let i = 0; i + 1 < order.length; i += 2) pairs.push([order[i], order[i + 1]]);
      const left = order.length % 2 ? order[order.length - 1] : null;
      const DUR = 3600;
      pairs.forEach(([a, b], k) => {
        a.look(b.center().x, b.center().y, DUR / 1e3);
        b.look(a.center().x, a.center().y, DUR / 1e3);
        for (let i = 0; i < 7; i++) {
          const who = i % 2 ? b : a;
          this.later(200 + k * 170 + i * 430, () => {
            who.engine.hop(0.14);
            who.glow?.(380);
            if (Math.random() < 0.18) who.engine.emit("heart", 1);
          });
        }
        this.later(DUR - 600, () => {
          a.engine.triggerEmote(pick(["happy", "wink", "love"]), 1);
          b.engine.triggerEmote(pick(["happy", "wink"]), 1);
        });
      });
      if (left && pairs.length) {
        pairs.forEach(([a], k) => this.later(k * 1300, () => left.look(a.center().x, a.center().y, 1.2)));
        this.later(DUR - 900, () => left.engine.hop(0.2));
      }
      return DUR + 600;
    }
    wave(players) {
      const order = [...players].sort((a, b) => a.center().x - b.center().x || a.center().y - b.center().y);
      const STAG = 190;
      for (let round = 0; round < 2; round++) {
        order.forEach((p, i) => {
          const t2 = round * (order.length * STAG + 500) + i * STAG;
          const next = order[i + 1] ?? order[0];
          this.later(t2, () => {
            p.engine.hop(0.45);
            p.look(next.center().x, next.center().y, 0.6);
          });
        });
      }
      const end = 2 * (order.length * STAG + 500);
      this.later(end, () =>
        order.forEach((p, i) =>
          this.later(i * 120, () => {
            p.engine.doRoll(700, 1);
            p.engine.triggerEmote("happy", 1);
          }),
        ),
      );
      return end + 1500;
    }
    follow(players) {
      const leader = pick(players);
      const rest = players.filter((p) => p !== leader);
      const moves = shuffle([(e) => e.hop(0.35), (e) => e.squash(), (e) => e.hop(0.55), (e) => e.doRoll(650, 1), (e) => e.triggerEmote("wink", 0.8)]);
      leader.glow?.(moves.length * 1e3 + 600);
      const lc = leader.center();
      this.watch(rest, lc, 4.5);
      moves.forEach((m, i) => {
        const t2 = i * 1e3;
        this.later(t2, () => m(leader.engine));
        rest.forEach((p, j) => this.later(t2 + 380 + j * 90, () => m(p.engine)));
      });
      const end = moves.length * 1e3 + 300;
      this.later(end, () => {
        leader.engine.triggerEmote("proud", 1.2);
        const silly = pick(rest);
        silly.engine.triggerEmote("surprised", 0.9);
      });
      return end + 1300;
    }
    hide(players) {
      const seeker = pick(players);
      const others = players.filter((p) => p !== seeker);
      const sc = seeker.center();
      const avg = others.reduce((a, p) => ({ x: a.x + p.center().x / others.length, y: a.y + p.center().y / others.length }), { x: 0, y: 0 });
      seeker.look(sc.x - (avg.x - sc.x) * 3, sc.y - 40, 2.6);
      seeker.glow?.(4200);
      seeker.engine.eyeOverride = "closed";
      seeker.engine.eyeOverrideUntil = performance.now() / 1e3 + 2.4;
      others.forEach((p, i) => {
        const c = p.center();
        p.look(c.x + (c.x - sc.x) * 2, c.y + 30, 2.6);
        this.later(300 + i * 250, () => p.engine.squash());
        this.later(1300 + i * 200, () => p.engine.triggerEmote("wink", 0.6));
      });
      const found = pick(others);
      this.later(2600, () => {
        const fc = found.center();
        seeker.look(fc.x, fc.y, 1.6);
        seeker.engine.triggerEmote("surprised", 0.6);
      });
      this.later(3100, () => {
        found.engine.triggerEmote("surprised", 1);
        found.engine.hop(0.45);
        found.glow?.(800);
        found.look(sc.x, sc.y, 1.2);
        seeker.engine.hop(0.35);
      });
      this.later(3800, () => {
        seeker.engine.triggerEmote("happy", 1.2);
        others
          .filter((p) => p !== found)
          .forEach((p) => {
            p.look(sc.x, sc.y, 1);
            p.engine.triggerEmote("happy", 1);
          });
      });
      return 5e3;
    }
    dance(players) {
      const BEAT = 400;
      const bars = 3;
      for (let bar = 0; bar < bars; bar++) {
        for (let beat = 0; beat < 4; beat++) {
          const t2 = (bar * 4 + beat) * BEAT;
          this.later(t2, () => {
            players.forEach((p, i) => {
              if (beat === 3) p.engine.doRoll(380, 1);
              else if (beat % 2 === 0 || i % 2 === bar % 2) p.engine.hop(beat === 2 ? 0.42 : 0.26);
            });
          });
        }
      }
      const end = bars * 4 * BEAT;
      this.later(end, () =>
        players.forEach((p) => {
          p.engine.emit("star", 3);
          p.engine.triggerEmote("proud", 1.2);
        }),
      );
      return end + 1500;
    }
    bubbles(players) {
      const blower = pick(players);
      const poppers = players.filter((p) => p !== blower);
      const N2 = 4;
      blower.glow?.(N2 * 900 + 800);
      for (let i = 0; i < N2; i++) {
        const t2 = i * 900;
        this.later(t2, () => {
          blower.engine.squash();
          const c = blower.center();
          const dx = (Math.random() - 0.5) * 60;
          const at = { x: c.x + dx * 0.4, y: c.y - 12 };
          const to = { x: c.x + dx, y: c.y - 46 - Math.random() * 14 };
          const popper = pick(poppers);
          this.watch(players, to, 1.2, [blower]);
          this.bubble(at, to, 1100);
          this.later(1e3, () => {
            popper.look(to.x, to.y, 0.6);
            popper.engine.hop(0.5);
            popper.glow?.(400);
          });
          this.later(1100, () => this.burst(to));
        });
      }
      const end = N2 * 900 + 1100;
      this.later(end, () => players.forEach((p) => p.engine.triggerEmote("happy", 1)));
      return end + 1300;
    }
    /** 술래잡기 */
    tag(players) {
      const movers = players.filter((p) => p.moveTo);
      const watchers = players.filter((p) => !p.moveTo);
      let it = pick(movers);
      let runner = pick(movers.filter((p) => p !== it));
      let itAt = it.center();
      let runAt = runner.center();
      const STEP = 620;
      let t2 = 0;
      const chase = (steps) => {
        const chaser = it;
        const prey = runner;
        this.later(t2, () => {
          chaser.engine.triggerEmote("excited", 1);
          prey.engine.triggerEmote("scared", 1.2);
        });
        for (let i = 0; i < steps; i++) {
          t2 += STEP;
          const flee = this.farFrom(prey, itAt);
          const chaseTo = { x: (itAt.x + runAt.x * 2) / 3, y: (itAt.y + runAt.y * 2) / 3 };
          const r0 = runAt;
          runAt = flee;
          itAt = chaseTo;
          this.later(t2, () => {
            this.move(prey, flee, STEP - 40);
            this.move(chaser, { x: (chaseTo.x + r0.x) / 2, y: (chaseTo.y + r0.y) / 2 }, STEP - 40);
            chaser.look(flee.x, flee.y, 0.7);
            for (const w of [...watchers, ...movers.filter((m) => m !== chaser && m !== prey)]) w.look(flee.x, flee.y, 0.7);
          });
        }
        t2 += STEP;
        const caught = runAt;
        this.later(t2, () => {
          this.move(chaser, caught, STEP - 80);
          prey.engine.triggerEmote("surprised", 0.8);
        });
        t2 += STEP;
        this.later(t2, () => {
          chaser.engine.triggerEmote("laugh", 1);
          chaser.engine.emit("spark", 3);
          prey.engine.triggerEmote("annoyed", 0.8);
          for (const w of watchers) w.engine.triggerEmote("laugh", 1);
        });
        itAt = caught;
      };
      chase(4);
      [it, runner] = [runner, pick(movers.filter((p) => p !== runner))];
      runAt = runner.center();
      t2 += 400;
      chase(3);
      t2 += 400;
      this.later(t2, () => {
        this.allHome(movers, 700);
        for (const p of players) p.engine.triggerEmote(pick(["laugh", "happy"]), 1.2);
      });
      return t2 + 1600;
    }
    /** 가위바위보 */
    rps(players) {
      const [a, b] = shuffle(players);
      const others = players.filter((p) => p !== a && p !== b);
      const ac = a.center();
      const bc = b.center();
      let t2 = 0;
      let round = 0;
      const HANDS = ["✊", "✌️", "✋"];
      const beats = (x, y) => (x === 0 && y === 1) || (x === 1 && y === 2) || (x === 2 && y === 0);
      a.look(bc.x, bc.y, 6);
      b.look(ac.x, ac.y, 6);
      this.watch(others, { x: (ac.x + bc.x) / 2, y: (ac.y + bc.y) / 2 }, 6);
      a.glow?.(6e3);
      b.glow?.(6e3);
      for (;;) {
        round++;
        for (let i = 0; i < 3; i++) {
          this.later(t2 + i * 330, () => {
            a.engine.hop(0.13);
            b.engine.hop(0.13);
          });
        }
        t2 += 1e3;
        const ha = Math.floor(Math.random() * 3);
        const hb = Math.floor(Math.random() * 3);
        this.later(t2, () => {
          this.hand(a.top?.() ?? a.center(), HANDS[ha], 1300);
          this.hand(b.top?.() ?? b.center(), HANDS[hb], 1300);
          a.engine.squash();
          b.engine.squash();
        });
        t2 += 900;
        if (ha === hb && round < 3) {
          this.later(t2, () => {
            a.engine.triggerEmote("surprised", 0.8);
            b.engine.triggerEmote("surprised", 0.8);
          });
          t2 += 700;
          continue;
        }
        const [win, lose] = ha === hb ? [null, null] : beats(ha, hb) ? [a, b] : [b, a];
        this.later(t2, () => {
          if (!win || !lose) {
            a.engine.triggerEmote("laugh", 1.2);
            b.engine.triggerEmote("laugh", 1.2);
            return;
          }
          win.engine.triggerEmote("excited", 1.4);
          win.engine.hop(0.5);
          win.engine.emit("star", 4);
          lose.engine.triggerEmote("sad", 2);
          for (const o of others) o.engine.triggerEmote(Math.random() < 0.5 ? "laugh" : "surprised", 1);
        });
        this.later(t2 + 2200, () => lose?.engine.triggerEmote("laugh", 1));
        t2 += 3200;
        break;
      }
      return t2 + 300;
    }
    /** 무궁화 꽃이 피었습니다 */
    redlight(players) {
      const movers = players.filter((p) => p.moveTo);
      const watchers = players.filter((p) => !p.moveTo);
      const seeker = movers.reduce((a, b) => (a.center().x > b.center().x ? a : b));
      const runners = movers.filter((p) => p !== seeker);
      const area = seeker.area();
      const sc = seeker.center();
      const start = runners.map((_, i) => ({ x: area.left + 22, y: area.top + 20 + ((area.height - 40) * (i + 0.5)) / runners.length }));
      const goal = { x: area.right - 26, y: area.top + area.height / 2 };
      let t2 = 0;
      this.later(t2, () => {
        this.move(seeker, goal, 700);
        runners.forEach((r, i) => this.move(r, start[i], 700));
      });
      t2 += 900;
      const pos = start.map((p) => ({ ...p }));
      const turnAway = () => {
        seeker.look(goal.x + 400, goal.y, 1.6);
        seeker.engine.eyeOverride = "closed";
        seeker.engine.eyeOverrideUntil = performance.now() / 1e3 + 1.5;
      };
      const ROUNDS = 3;
      let caught = null;
      for (let r = 0; r < ROUNDS; r++) {
        this.later(t2, turnAway);
        runners.forEach((p, i) => {
          const k = 0.22 + Math.random() * 0.12;
          const to = { x: pos[i].x + (goal.x - 30 - pos[i].x) * k, y: pos[i].y + (goal.y - pos[i].y) * k * 0.5 };
          pos[i] = to;
          this.later(t2 + 150 + i * 90, () => {
            p.moveTo?.(to.x, to.y, 900);
            p.look(goal.x, goal.y, 1.2);
          });
        });
        t2 += 1500;
        const late = r === 1 ? pick(runners) : null;
        this.later(t2, () => {
          seeker.engine.eyeOverride = null;
          seeker.engine.eyeOverrideUntil = 0;
          seeker.look(goal.x - 300, goal.y, 1.3);
          seeker.engine.triggerEmote("scared", 0.4);
          for (const p of runners) if (p !== late) p.engine.triggerEmote("scared", 1);
          for (const w of watchers) w.look(goal.x - 120, goal.y, 1.3);
        });
        if (late) {
          caught = late;
          this.later(t2 + 120, () => late.engine.hop(0.2));
          this.later(t2 + 500, () => {
            const lc = late.center();
            seeker.look(lc.x, lc.y, 1);
            seeker.engine.triggerEmote("excited", 1);
            late.engine.triggerEmote("sad", 1.6);
          });
        }
        t2 += 1300;
      }
      const hero = pick(runners.filter((p) => p !== caught)) ?? runners[0];
      this.later(t2, () => {
        this.move(hero, { x: goal.x - 18, y: goal.y }, 600);
        hero.look(goal.x, goal.y, 1);
      });
      t2 += 700;
      this.later(t2, () => {
        seeker.engine.triggerEmote("surprised", 1);
        hero.engine.triggerEmote("excited", 1);
        this.allHome(movers, 500);
        for (const w of watchers) w.engine.triggerEmote("laugh", 1.2);
      });
      t2 += 700;
      this.later(t2, () => movers.forEach((p) => p.engine.triggerEmote("laugh", 1.2)));
      return t2 + 1500;
    }
    /** 기차놀이 */
    train(players) {
      const cars = shuffle(players.filter((p) => p.moveTo));
      const watchers = players.filter((p) => !p.moveTo);
      const r = cars[0].area();
      const pad = 20;
      const path = [];
      const N2 = 12;
      for (let i = 0; i < N2; i++) {
        const a = (i / N2) * Math.PI * 2;
        path.push({ x: r.left + r.width / 2 + Math.cos(a) * (r.width / 2 - pad), y: r.top + r.height / 2 + Math.sin(a) * (r.height / 2 - pad) });
      }
      const STEP = 380;
      const LAPS = N2 + 4;
      for (let s = 0; s < LAPS; s++) {
        cars.forEach((c, k) => {
          const idx = s - k * 1;
          if (idx < 0) return;
          const pt = path[idx % N2];
          this.later(s * STEP, () => {
            this.away.add(c);
            c.moveTo?.(pt.x, pt.y, STEP);
            const nx = path[(idx + 1) % N2];
            c.look(nx.x, nx.y, 0.6);
            if (s % 2 === k % 2) c.engine.hop(0.1);
          });
        });
        this.later(s * STEP, () => {
          const head = path[s % N2];
          for (const w of watchers) w.look(head.x, head.y, 0.6);
        });
      }
      const t2 = (LAPS + cars.length) * STEP;
      this.later(t2, () => {
        this.allHome(cars, 700);
        for (const p of players) p.engine.triggerEmote("happy", 1.2);
      });
      return t2 + 1500;
    }
    /** 높이뛰기 시합 */
    jump(players) {
      const order = shuffle(players);
      const heights = order.map(() => 0.25 + Math.random() * 0.45);
      let t2 = 0;
      order.forEach((p, i) => {
        this.later(t2, () => {
          for (const o of order) if (o !== p) o.look(p.center().x, p.center().y - 20, 1);
          p.glow?.(900);
          p.engine.squash();
        });
        this.later(t2 + 260, () => p.engine.hop(heights[i]));
        this.later(t2 + 700, () => {
          for (const o of order) if (o !== p) o.engine.squash();
        });
        t2 += 1050;
      });
      const best = heights.indexOf(Math.max(...heights));
      const worst = heights.indexOf(Math.min(...heights));
      this.later(t2, () => {
        const w = order[best];
        w.engine.triggerEmote("proud", 1.6);
        w.engine.emit("star", 5);
        w.engine.hop(0.35);
        if (worst !== best) order[worst].engine.triggerEmote("sad", 1.6);
        for (const o of order) if (o !== w && o !== order[worst]) o.engine.triggerEmote("happy", 1);
      });
      this.later(t2 + 1800, () => {
        if (worst !== best) order[worst].engine.triggerEmote("laugh", 1);
      });
      return t2 + 2800;
    }
    // ── 다 같이 하는 놀이 ──────────────────────────────────────────────────
    /** 놀이에 쓰는 작은 물건 (의자 · 줄 · 별 …) */
    prop(cls, x, y, w, h2, pop = true) {
      const el = document.createElement("div");
      el.className = `friend-prop ${cls}`;
      Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h2}px` });
      document.body.append(el);
      this.flying.add(el);
      if (pop)
        el.animate(
          [
            { opacity: 0, transform: "scale(.5)" },
            { opacity: 1, transform: "scale(1)" },
          ],
          { duration: 220, easing: "ease-out" },
        );
      return el;
    }
    drop(el, ms = 250) {
      const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms });
      a.onfinish = () => {
        el.remove();
        this.flying.delete(el);
      };
    }
    dizzyEyes(p, sec) {
      p.engine.eyeOverride = "spiral";
      p.engine.eyeOverrideUntil = performance.now() / 1e3 + sec;
    }
    mid(p) {
      const r = p.area();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    cheer(watchers, at, t2, emo = "happy") {
      this.later(t2, () =>
        watchers.forEach((w) => {
          w.look(at.x, at.y, 1);
          w.engine.hop(0.2);
          w.engine.triggerEmote(emo, 0.9);
        }),
      );
    }
    /** 의자 뺏기: 의자 주위를 빙빙 → 멈추면 앉기 → 못 앉은 애 탈락 → 마지막 한 명 우승 */
    chairs(players) {
      let left = shuffle(players.filter((p) => p.moveTo));
      const watchers = players.filter((p) => !p.moveTo);
      const out = [];
      const c = this.mid(left[0]);
      const r = left[0].area();
      const rad2 = Math.min(r.width / 2 - 24, r.height / 2 - 20);
      let t2 = 0;
      let seats = [];
      const seatPos = (n) => Array.from({ length: n }, (_, i) => ({ x: c.x + (i - (n - 1) / 2) * 30, y: c.y }));
      while (left.length > 1) {
        const n = left.length - 1;
        const sp = seatPos(n);
        const round = [...left];
        this.later(t2, () => {
          for (const s0 of seats) this.drop(s0);
          seats = sp.map((q) => this.prop("friend-seat", q.x - 9, q.y + 6, 18, 7));
        });
        const steps = 7 + Math.floor(Math.random() * 4);
        for (let k = 0; k < steps; k++) {
          const a = (k / 8) * Math.PI * 2;
          this.later(t2 + 200 + k * 280, () =>
            round.forEach((p, i) => {
              const aa = a + (i / round.length) * Math.PI * 2;
              p.moveTo?.(c.x + Math.cos(aa) * rad2, c.y + Math.sin(aa) * rad2 * 0.75, 280);
              if (k % 2 === i % 2) p.engine.hop(0.1);
            }),
          );
          this.later(t2 + 200 + k * 280, () => watchers.forEach((w) => k % 2 === 0 && w.engine.hop(0.12)));
        }
        t2 += 200 + steps * 280;
        const sitters = shuffle(round).slice(0, n);
        const loser = round.find((p) => !sitters.includes(p));
        this.later(t2, () => {
          round.forEach((p) => p.engine.triggerEmote("surprised", 0.5));
          sitters.forEach((p, i) => this.move(p, { x: sp[i].x, y: sp[i].y - 2 }, 380));
          loser.look(c.x, c.y, 1);
        });
        this.later(t2 + 500, () => {
          loser.engine.triggerEmote("sad", 1.6);
          this.move(loser, { x: r.left + 20 + out.length * 22, y: r.bottom - 18 }, 600);
          watchers.forEach((w) => w.engine.triggerEmote("surprised", 0.8));
        });
        out.push(loser);
        left = sitters;
        t2 += 1400;
      }
      const winner = left[0];
      this.later(t2, () => {
        for (const s0 of seats) this.drop(s0);
        winner.engine.triggerEmote("excited", 1.6);
        winner.engine.hop(0.5);
        winner.engine.emit("star", 5);
        winner.glow?.(1500);
        out.forEach((p) => p.engine.triggerEmote("happy", 1));
      });
      this.cheer(watchers, winner.center(), t2 + 200, "excited");
      t2 += 1700;
      this.later(t2, () => this.allHome([...out, winner], 700));
      return t2 + 1300;
    }
    /** 단체 줄넘기: 둘이 줄을 돌리고 가운데 애들이 박자 맞춰 폴짝 → 마지막에 한 명이 걸림 */
    jumprope(players) {
      const movers = shuffle(players.filter((p) => p.moveTo));
      const watchers = players.filter((p) => !p.moveTo);
      const [e1, e2, ...jumpers] = movers;
      const r = e1.area();
      const c = this.mid(e1);
      const ax = r.left + 24;
      const bx = r.right - 24;
      let t2 = 0;
      this.later(t2, () => {
        this.move(e1, { x: ax, y: c.y }, 600);
        this.move(e2, { x: bx, y: c.y }, 600);
        jumpers.forEach((p, i) => this.move(p, { x: c.x + (i - (jumpers.length - 1) / 2) * 26, y: c.y }, 600));
        e1.look(bx, c.y, 8);
        e2.look(ax, c.y, 8);
      });
      t2 += 750;
      let rope;
      this.later(t2, () => {
        rope = this.prop("friend-jumprope", ax, c.y, bx - ax, 22);
      });
      const TURN = 620;
      const TURNS = 7;
      const trip = pick(jumpers);
      this.later(t2, () => rope?.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(-1)", offset: 0.5 }, { transform: "scaleY(1)" }], { duration: TURN, iterations: TURNS, easing: "linear" }));
      for (let k = 0; k < TURNS; k++) {
        const tt = t2 + k * TURN;
        this.later(tt + TURN * 0.82, () => {
          e1.engine.squash();
          e2.engine.squash();
          jumpers.forEach((p) => {
            if (k === TURNS - 1 && p === trip) return;
            p.engine.hop(0.42);
          });
          watchers.forEach((w) => k % 2 === 0 && w.engine.hop(0.15));
        });
      }
      t2 += TURNS * TURN;
      this.later(t2, () => {
        trip.engine.triggerEmote("surprised", 0.8);
        trip.engine.doRoll(600, 1);
        if (rope) this.drop(rope);
      });
      this.later(t2 + 700, () => movers.forEach((p) => p.engine.triggerEmote("laugh", 1.2)));
      this.cheer(watchers, c, t2 + 700, "laugh");
      t2 += 1800;
      this.later(t2, () => this.allHome(movers, 700));
      return t2 + 1300;
    }
    /** 눈싸움: 두 편이 눈뭉치를 주고받는다 (큰 섬 도 던진다) */
    snowball(players) {
      const movers = shuffle(players.filter((p) => p.moveTo));
      const big = players.filter((p) => !p.moveTo);
      const r = movers[0].area();
      const half = Math.ceil(movers.length / 2);
      const L = movers.slice(0, half);
      const R = movers.slice(half);
      let t2 = 0;
      this.later(t2, () => {
        L.forEach((p, i) => this.move(p, { x: r.left + 26 + (i % 2) * 22, y: r.top + 24 + ((r.height - 48) * (i + 0.5)) / L.length }, 600));
        R.forEach((p, i) => this.move(p, { x: r.right - 26 - (i % 2) * 22, y: r.top + 24 + ((r.height - 48) * (i + 0.5)) / R.length }, 600));
      });
      t2 += 800;
      const throwers = [...L, ...R, ...big];
      const THROWS = 9;
      for (let k = 0; k < THROWS; k++) {
        const from = pick(throwers);
        const foes = L.includes(from) ? R : R.includes(from) ? L : movers;
        const to = pick(foes);
        const tt = t2 + k * 520;
        this.later(tt, () => {
          const a = from.center();
          const b = to.center();
          from.look(b.x, b.y, 0.6);
          from.engine.squash();
          this.ball(a, b, 520, "friend-snow");
        });
        this.later(tt + 520, () => {
          to.engine.squash();
          to.engine.triggerEmote(pick(["surprised", "laugh", "annoyed", "scared"]), 0.7);
          this.burst(to.center(), 5, 10, "#ffffff");
        });
      }
      t2 += THROWS * 520 + 600;
      this.later(t2, () => players.forEach((p) => p.engine.triggerEmote("laugh", 1.4)));
      t2 += 900;
      this.later(t2, () => this.allHome(movers, 700));
      return t2 + 1300;
    }
    /** 단체 사진: 한 줄로 서서 하나 둘 셋 → 찰칵(번쩍) → 포즈, 두 번째는 엽기 표정 */
    photo(players) {
      const movers = players.filter((p) => p.moveTo);
      const big = players.filter((p) => !p.moveTo);
      const r = movers[0].area();
      const c = this.mid(movers[0]);
      let t2 = 0;
      this.later(t2, () => movers.forEach((p, i) => this.move(p, { x: c.x + (i - (movers.length - 1) / 2) * 30, y: c.y + 4 }, 650)));
      t2 += 800;
      for (let k = 0; k < 3; k++)
        this.later(t2 + k * 420, () => {
          players.forEach((p) => p.engine.squash());
        });
      t2 += 1300;
      const flash = () => {
        const f = this.prop("friend-flash", r.left, r.top, r.width, r.height, false);
        f.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 450, easing: "ease-out" }).onfinish = () => {
          f.remove();
          this.flying.delete(f);
        };
      };
      this.later(t2, () => {
        flash();
        players.forEach((p) => {
          p.look(c.x, r.bottom + 200, 1.4);
          p.engine.triggerEmote(pick(["wink", "proud", "love", "happy", "excited"]), 1.4);
        });
      });
      t2 += 1600;
      for (let k = 0; k < 2; k++) this.later(t2 + k * 380, () => players.forEach((p) => p.engine.squash()));
      t2 += 900;
      this.later(t2, () => {
        flash();
        players.forEach((p) => {
          p.engine.triggerEmote(pick(["laugh", "surprised", "scared", "annoyed"]), 1.3);
          p.engine.doRoll(500, Math.random() < 0.3 ? 1 : 0);
        });
      });
      t2 += 1500;
      this.later(t2, () => {
        this.allHome(movers, 700);
        players.forEach((p) => p.engine.triggerEmote("laugh", 1));
      });
      return t2 + 1300;
    }
    /** 보물찾기: 반짝이는 별이 나타나면 다 같이 달려가고, 먼저 잡은 애가 번쩍 든다 */
    treasure(players) {
      const movers = players.filter((p) => p.moveTo);
      const watchers = players.filter((p) => !p.moveTo);
      const spot = this.spot(movers[0], 24);
      let t2 = 0;
      let star;
      this.later(t2, () => {
        star = this.prop("friend-star", spot.x - 8, spot.y - 8, 16, 16);
        players.forEach((p) => {
          p.look(spot.x, spot.y, 1.2);
          p.engine.triggerEmote("surprised", 0.7);
        });
      });
      t2 += 700;
      const speeds = movers.map(() => 600 + Math.random() * 700);
      const winner = movers[speeds.indexOf(Math.min(...speeds))];
      this.later(t2, () =>
        movers.forEach((p, i) => {
          const off = p === winner ? { x: 0, y: 0 } : { x: (Math.random() - 0.5) * 50, y: (Math.random() - 0.5) * 30 };
          this.move(p, { x: spot.x + off.x, y: spot.y + off.y }, speeds[i]);
          p.engine.triggerEmote("excited", 0.8);
        }),
      );
      watchers.forEach((w) => this.later(t2, () => w.engine.hop(0.2)));
      t2 += Math.min(...speeds) + 60;
      this.later(t2, () => {
        const c = winner.center();
        star?.animate([{ transform: "translate(0,0) rotate(0)" }, { transform: `translate(${c.x - spot.x}px, ${c.y - spot.y - 24}px) rotate(360deg)` }], {
          duration: 400,
          fill: "forwards",
          easing: "ease-out",
        });
        winner.engine.triggerEmote("proud", 1.8);
        winner.engine.hop(0.4);
        winner.glow?.(1800);
      });
      t2 += Math.max(...speeds) - Math.min(...speeds) + 200;
      this.later(t2, () => movers.forEach((p) => p !== winner && p.engine.triggerEmote(Math.random() < 0.5 ? "sad" : "annoyed", 1.2)));
      this.cheer(watchers, spot, t2, "excited");
      t2 += 1500;
      this.later(t2, () => {
        if (star) this.drop(star);
        this.allHome(movers, 700);
        movers.forEach((p) => p.engine.triggerEmote("happy", 1));
      });
      return t2 + 1300;
    }
    /** 머리 위나 옆에 붙어 다니는 작은 그림 (꽃 · 마이크 · 쿠키 · 우산) */
    item(glyph, at, size = 15) {
      const el = document.createElement("div");
      el.className = "friend-item";
      el.textContent = glyph;
      el.style.fontSize = `${size}px`;
      el.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`;
      document.body.append(el);
      this.flying.add(el);
      el.animate(
        [
          { opacity: 0, scale: 0.3 },
          { opacity: 1, scale: 1 },
        ],
        { duration: 220, easing: "ease-out" },
      );
      return el;
    }
    /** 그림을 (x, y) 로 옮긴다 */
    carry(el, to, ms) {
      const cur = new DOMMatrixReadOnly(getComputedStyle(el).transform);
      const toT = `translate(${to.x}px, ${to.y}px) translate(-50%, -50%)`;
      el.animate([{ transform: `matrix(${cur.a}, ${cur.b}, ${cur.c}, ${cur.d}, ${cur.e}, ${cur.f})` }, { transform: toT }], { duration: ms, easing: "ease-in-out" });
      el.style.transform = toT;
    }
    /** 누군가를 따라다니게 (머리 옆) */
    stick(el, p, ms, dx = 9, dy = -14) {
      const t0 = performance.now();
      const step = () => {
        if (!el.isConnected || performance.now() - t0 > ms) return;
        const c = p.center();
        el.style.transform = `translate(${c.x + dx}px, ${c.y + dy}px) translate(-50%, -50%)`;
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    /** 음표 하나 둥실 */
    note(at) {
      const el = document.createElement("div");
      el.className = "friend-item friend-note";
      el.textContent = pick(["♪", "♫", "♬"]);
      document.body.append(el);
      this.flying.add(el);
      const dx = (Math.random() - 0.5) * 30;
      el.animate(
        [
          { transform: `translate(${at.x}px, ${at.y}px) translate(-50%, -50%) scale(.5)`, opacity: 0 },
          { transform: `translate(${at.x + dx * 0.4}px, ${at.y - 12}px) translate(-50%, -50%) scale(1)`, opacity: 1, offset: 0.25 },
          { transform: `translate(${at.x + dx}px, ${at.y - 34}px) translate(-50%, -50%) scale(.9)`, opacity: 0 },
        ],
        { duration: 1200, easing: "ease-out" },
      ).onfinish = () => {
        el.remove();
        this.flying.delete(el);
      };
    }
    /** 노래방: 한 명이 마이크 잡고 흔들흔들 노래 (음표 둥실), 나머지는 박자 맞춰 응원 */
    karaoke(players) {
      const movers = players.filter((p) => p.moveTo);
      const singer = pick(movers);
      const fans = players.filter((p) => p !== singer);
      const r = singer.area();
      const stage = { x: r.left + r.width / 2, y: r.top + 30 };
      let t2 = 0;
      let mic;
      this.later(t2, () => {
        this.move(singer, stage, 800);
        fans.filter((f) => f.moveTo).forEach((f, i, arr) => this.move(f, { x: r.left + 30 + ((r.width - 60) * (i + 0.5)) / arr.length, y: r.bottom - 22 }, 800));
      });
      t2 += 1e3;
      this.later(t2, () => {
        mic = this.item("🎤", { x: stage.x + 10, y: stage.y + 2 }, 12);
        this.stick(mic, singer, 6e3, 10, 2);
        singer.engine.triggerEmote("excited", 0.8);
      });
      const BEAT = 430;
      const BEATS = 12;
      for (let k = 0; k < BEATS; k++) {
        this.later(t2 + k * BEAT, () => {
          singer.engine.anim("tilt", [[k % 2 ? 0.16 : -0.16, BEAT * 0.8, (x) => x]]);
          if (k % 2 === 0) this.note({ x: singer.center().x + (Math.random() - 0.5) * 16, y: singer.center().y - 16 });
          if (k % 4 === 0) singer.engine.hop(0.18);
          fans.forEach((f, i) => {
            f.look(singer.center().x, singer.center().y, 0.6);
            if ((k + i) % 2 === 0) f.engine.hop(0.15);
            if (Math.random() < 0.08) f.engine.triggerEmote("love", 0.8);
          });
        });
      }
      t2 += BEATS * BEAT;
      this.later(t2, () => {
        singer.engine.anim("tilt", [[0, 200, (x) => x]]);
        singer.engine.triggerEmote("proud", 1.6);
        singer.engine.emit("star", 5);
        fans.forEach((f) => {
          f.engine.triggerEmote("excited", 1.2);
          f.engine.hop(0.3);
        });
        if (mic) this.drop(mic);
      });
      t2 += 1600;
      this.later(t2, () => this.allHome(movers, 700));
      return t2 + 1500;
    }
    /** 시소: 둘이 양 끝에 타고 오르락내리락 */
    seesaw(players) {
      const movers = shuffle(players.filter((p) => p.moveTo));
      const [a, b] = movers;
      const watchers = players.filter((p) => p !== a && p !== b);
      const c = this.mid(a);
      const HALF = 46;
      let t2 = 0;
      let board;
      let pivot;
      this.later(t2, () => {
        pivot = this.prop("friend-pivot", c.x - 7, c.y + 6, 14, 12);
        board = this.prop("friend-board", c.x - HALF - 8, c.y + 3, HALF * 2 + 16, 4);
        this.move(a, { x: c.x - HALF, y: c.y - 8 }, 900);
        this.move(b, { x: c.x + HALF, y: c.y - 8 }, 900);
        watchers.filter((w) => w.moveTo).forEach((w, i) => this.move(w, { x: c.x + (i - 0.5) * 30, y: c.y + 46 }, 900));
      });
      t2 += 1200;
      const SWING = 700;
      const UP = 16;
      for (let k = 0; k < 8; k++) {
        const leftUp = k % 2 === 0;
        this.later(t2 + k * SWING, () => {
          board?.animate([{ transform: `rotate(${leftUp ? 10 : -10}deg)` }], { duration: SWING * 0.8, fill: "forwards", easing: "ease-in-out" });
          a.moveTo?.(c.x - HALF, c.y - 8 + (leftUp ? -UP : UP * 0.6), SWING * 0.8);
          b.moveTo?.(c.x + HALF, c.y - 8 + (leftUp ? UP * 0.6 : -UP), SWING * 0.8);
          (leftUp ? a : b).engine.triggerEmote("happy", 0.5);
          (leftUp ? b : a).engine.squash();
          watchers.forEach((w) => w.look((leftUp ? a : b).center().x, c.y - 20, 0.6));
        });
      }
      t2 += 8 * SWING;
      this.later(t2, () => {
        board?.animate([{ transform: "rotate(0deg)" }], { duration: 300, fill: "forwards" });
        a.engine.triggerEmote("laugh", 1.2);
        b.engine.triggerEmote("laugh", 1.2);
        watchers.forEach((w) => w.engine.triggerEmote("excited", 1));
      });
      t2 += 1300;
      this.later(t2, () => {
        if (board) this.drop(board);
        if (pivot) this.drop(pivot);
        this.allHome(movers, 700);
      });
      return t2 + 1500;
    }
    // ── 개인기 ────────────────────────────────────────────────────────────────
    /** 이 친구가 할 수 있는 개인기 */
    tricksFor(p) {
      const t2 = ["spin", "superjump", "juggle", "balloon", "magic", "faces", "balance"];
      if (p.costume) t2.push("costume");
      return t2;
    }
    /** 개인기 하나. 걸리는 시간(ms)을 돌려준다 */
    trick(p, kind, audience = []) {
      const e = p.engine;
      const head = () => p.top?.() ?? { x: p.center().x, y: p.center().y - 12 };
      const look = (sec) => audience.forEach((a) => a.look(p.center().x, p.center().y, sec));
      look(3.5);
      switch (kind) {
        case "spin": {
          e.squash();
          this.later(200, () => {
            e.hop(0.35);
            e.doRoll(1100, 3);
          });
          this.later(1350, () => {
            e.emit("star", 5);
            e.triggerEmote("proud", 1.2);
            this.burst(head(), 8, 16, "#fde68a");
          });
          return 2300;
        }
        case "superjump": {
          e.anim("sy", [
            [0.7, 500, (x) => x],
            [0.7, 150, (x) => x],
          ]);
          e.anim("sx", [
            [1.25, 500, (x) => x],
            [1.25, 150, (x) => x],
          ]);
          this.later(650, () => {
            e.hop(0.95);
            e.triggerEmote("excited", 1.2);
          });
          this.later(800, () => this.burst({ x: head().x, y: head().y - 26 }, 10, 18, "#ffffff"));
          this.later(1300, () => e.squash());
          return 2200;
        }
        case "juggle": {
          const c = head();
          const COLORS = ["#f87171", "#fbbf24", "#60a5fa"];
          const DUR = 2600;
          COLORS.forEach((col, i) => {
            const el = document.createElement("div");
            el.className = "friend-juggle";
            el.style.background = col;
            document.body.append(el);
            this.flying.add(el);
            const frames = [];
            for (let k = 0; k <= 24; k++) {
              const a = (k / 24) * Math.PI * 2 + (i * Math.PI * 2) / 3;
              frames.push({ transform: `translate(${c.x + Math.cos(a) * 13 - 4}px, ${c.y - 14 + Math.sin(a) * 9 - Math.abs(Math.cos(a)) * 6 - 4}px)` });
            }
            el.animate(frames, { duration: 700, iterations: Math.round(DUR / 700), easing: "linear" }).onfinish = () => {
              el.remove();
              this.flying.delete(el);
            };
          });
          for (let k = 0; k < 6; k++) this.later(k * 430, () => e.squash());
          this.later(DUR, () => e.triggerEmote("proud", 1.2));
          return DUR + 900;
        }
        case "balloon": {
          const c = head();
          const el = this.prop("friend-balloon", c.x - 8, c.y - 22, 16, 18);
          el.animate([{ transform: "scale(.25)" }, { transform: "scale(.6)", offset: 0.35 }, { transform: "scale(.9)", offset: 0.7 }, { transform: "scale(1.35)" }], {
            duration: 1700,
            fill: "forwards",
            easing: "ease-in",
          });
          for (let k = 0; k < 4; k++)
            this.later(k * 420, () =>
              e.anim("sx", [
                [1.15, 180, (x) => x],
                [1, 200, (x) => x],
              ]),
            );
          this.later(1750, () => {
            this.drop(el, 60);
            this.burst({ x: c.x, y: c.y - 12 }, 10, 20, "#f87171");
            e.triggerEmote("surprised", 1);
            e.doRoll(500, 1);
            audience.forEach((a) => a.engine.triggerEmote("laugh", 1.2));
          });
          return 2900;
        }
        case "magic": {
          const c = head();
          e.triggerEmote("wink", 0.8);
          this.later(500, () => {
            e.squash();
            this.burst({ x: c.x, y: c.y - 6 }, 10, 14, "#c4b5fd");
          });
          this.later(650, () => {
            const bunny = this.item(pick(["🐰", "🕊️", "⭐"]), { x: c.x, y: c.y - 4 }, 15);
            bunny.animate([{ transform: `translate(${c.x}px, ${c.y - 4}px) translate(-50%, -50%) scale(.4)` }, { transform: `translate(${c.x}px, ${c.y - 26}px) translate(-50%, -50%) scale(1.1)` }], {
              duration: 380,
              fill: "forwards",
              easing: "cubic-bezier(.3,1.5,.5,1)",
            });
            this.later(1400, () => this.drop(bunny));
            audience.forEach((a) => a.engine.triggerEmote("surprised", 0.8));
          });
          this.later(1100, () => e.triggerEmote("proud", 1.2));
          return 2400;
        }
        case "faces": {
          const seq = ["wink", "surprised", "pout", "love", "excited", "laugh", "sad", "happy"];
          seq.forEach((f, i) =>
            this.later(i * 300, () => {
              e.triggerEmote(f, 0.32);
              if (i % 2) e.squash();
            }),
          );
          this.later(seq.length * 300 + 100, () => audience.forEach((a) => a.engine.triggerEmote("laugh", 1)));
          return seq.length * 300 + 1e3;
        }
        case "balance": {
          const c = head();
          const el = document.createElement("div");
          el.className = "friend-ball";
          document.body.append(el);
          this.flying.add(el);
          const frames = [];
          for (let k = 0; k <= 20; k++) {
            const w = Math.sin(k * 0.9) * (2 + k * 0.5);
            frames.push({ transform: `translate(${c.x - 6 + w}px, ${c.y - 18}px) rotate(${w * 6}deg)` });
          }
          el.animate(frames, { duration: 2e3, easing: "linear" });
          for (let k = 0; k < 5; k++) this.later(k * 400, () => e.anim("tilt", [[k % 2 ? 0.12 : -0.12, 380, (x) => x]]));
          this.later(2e3, () => {
            el.animate([{ transform: `translate(${c.x + 8}px, ${c.y - 18}px)` }, { transform: `translate(${c.x + 26}px, ${c.y + 18}px)` }], {
              duration: 380,
              easing: "ease-in",
              fill: "forwards",
            }).onfinish = () => {
              el.remove();
              this.flying.delete(el);
            };
            e.anim("tilt", [[0, 200, (x) => x]]);
            e.triggerEmote("surprised", 0.8);
          });
          this.later(2500, () => {
            e.triggerEmote("laugh", 1);
            audience.forEach((a) => a.engine.triggerEmote("laugh", 1));
          });
          return 3200;
        }
        case "costume": {
          const d = p.costume?.() ?? 0;
          this.later(d, () => e.triggerEmote("proud", 1.2));
          return d + 900;
        }
      }
    }
    /** 박수 (꾹꾹꾹) + 환호 */
    applause(audience, at) {
      audience.forEach((a, i) => {
        for (let k = 0; k < 4; k++) this.later(at + k * 160 + i * 40, () => a.engine.squash());
        this.later(at + 700, () => {
          a.engine.triggerEmote(pick(["excited", "love", "happy"]), 1.1);
          a.engine.hop(0.2);
        });
      });
    }
    /** 장기자랑: 관객은 아래에 앉고, 2~3명이 차례로 무대에 나가 개인기 → 박수 */
    talent(players) {
      const movers = players.filter((p) => p.moveTo);
      const r = movers[0].area();
      const stage = { x: r.left + r.width / 2, y: r.top + r.height * 0.42 };
      const performers = shuffle(players).slice(0, players.length >= 4 && Math.random() < 0.35 ? 3 : 2);
      let t2 = 0;
      this.later(t2, () => movers.forEach((p, i) => this.move(p, { x: r.left + 26 + ((r.width - 52) * (i + 0.5)) / movers.length, y: r.bottom - 18 }, 800)));
      t2 += 1100;
      const used = /* @__PURE__ */ new Set();
      for (const p of performers) {
        const seat = p.moveTo ? { x: r.left + 26 + ((r.width - 52) * (movers.indexOf(p) + 0.5)) / movers.length, y: r.bottom - 18 } : null;
        const audience = players.filter((x) => x !== p);
        this.later(t2, () => {
          if (p.moveTo) this.move(p, stage, 700);
          p.glow?.(4500);
        });
        t2 += p.moveTo ? 1100 : 300;
        this.later(t2, () => p.engine.triggerEmote("nod", 0.6));
        t2 += 500;
        const options = this.tricksFor(p).filter((k) => !used.has(k));
        const kind = p.costume && !used.has("costume") && Math.random() < 0.6 ? "costume" : pick(options.length ? options : this.tricksFor(p));
        used.add(kind);
        let dur = 0;
        const start = t2;
        this.later(start, () => {
          dur = this.trick(p, kind, audience);
        });
        const LEN = kind === "juggle" ? 3500 : kind === "balance" ? 3200 : kind === "costume" ? 3e3 : kind === "balloon" ? 2900 : 2400;
        t2 += LEN;
        this.applause(audience, t2);
        this.later(t2, () => p.engine.triggerEmote("shy", 1));
        t2 += 1e3;
        this.later(t2, () => {
          if (seat) this.move(p, seat, 700);
        });
        t2 += 700;
      }
      this.later(t2, () => players.forEach((p) => p.engine.triggerEmote("happy", 1)));
      t2 += 900;
      this.later(t2, () => this.allHome(movers, 700));
      return t2 + 1500;
    }
    /** 놀이 사이 혼자 개인기 자랑 (제자리에서) → 옆 친구들 박수 */
    showOff(players) {
      const p = pick(players);
      const audience = players.filter((x) => x !== p);
      const kind = pick(this.tricksFor(p));
      const d = this.trick(p, kind, audience);
      this.applause(audience, d);
      return d + 1200;
    }
    /** 가위바위보 손 (머리 위에 잠깐) */
    hand(at, glyph, ms) {
      const el = document.createElement("div");
      el.className = "friend-hand";
      el.textContent = glyph;
      document.body.append(el);
      this.flying.add(el);
      const anim = el.animate(
        [
          { transform: `translate(${at.x}px, ${at.y - 18}px) translate(-50%, -100%) scale(.2)`, opacity: 0 },
          { transform: `translate(${at.x}px, ${at.y - 22}px) translate(-50%, -100%) scale(1.15)`, opacity: 1, offset: 0.15 },
          { transform: `translate(${at.x}px, ${at.y - 22}px) translate(-50%, -100%) scale(1)`, opacity: 1, offset: 0.85 },
          { transform: `translate(${at.x}px, ${at.y - 26}px) translate(-50%, -100%) scale(.9)`, opacity: 0 },
        ],
        { duration: ms, easing: "ease-out" },
      );
      anim.onfinish = () => {
        el.remove();
        this.flying.delete(el);
      };
    }
    // ── 공 · 반짝 · 방울 (작은 그림) ──────────────────────────────────────────
    /** 방울이 둥실 떠오른다 (끝에 톡) */
    bubble(a, b, ms) {
      const el = document.createElement("div");
      el.className = "friend-bubble";
      document.body.append(el);
      this.flying.add(el);
      const frames = [];
      const N2 = 10;
      for (let i = 0; i <= N2; i++) {
        const k = i / N2;
        const x = a.x + (b.x - a.x) * k + Math.sin(k * Math.PI * 3) * 4;
        const y = a.y + (b.y - a.y) * k;
        frames.push({ transform: `translate(${x - 7}px, ${y - 7}px) scale(${0.3 + k * 0.8})`, opacity: k < 0.1 ? k * 10 : 1 });
      }
      const anim = el.animate(frames, { duration: ms, easing: "ease-out" });
      anim.onfinish = () => {
        el.remove();
        this.flying.delete(el);
      };
    }
    // ── 공 · 반짝 (작은 그림) ─────────────────────────────────────────────────
    /** 공이 포물선을 그리며 a → b 로 */
    ball(a, b, ms, cls = "friend-ball") {
      const el = document.createElement("div");
      el.className = cls;
      document.body.append(el);
      this.flying.add(el);
      const lift = 26 + Math.min(40, Math.hypot(b.x - a.x, b.y - a.y) * 0.18);
      const frames = [];
      const N2 = 14;
      for (let i = 0; i <= N2; i++) {
        const k = i / N2;
        const x = a.x + (b.x - a.x) * k;
        const y = a.y - 10 + (b.y - a.y) * k - Math.sin(Math.PI * k) * lift;
        frames.push({ transform: `translate(${x - 6}px, ${y - 6}px) rotate(${k * 540}deg)` });
      }
      const anim = el.animate(frames, { duration: ms, easing: "linear" });
      anim.onfinish = () => {
        el.remove();
        this.flying.delete(el);
      };
    }
    /** 하이파이브 반짝 */
    burst(at, n = 6, r = 16, color) {
      for (let i = 0; i < n; i++) {
        const el = document.createElement("div");
        el.className = "friend-spark";
        if (color) {
          el.style.background = color;
          el.style.boxShadow = `0 0 6px ${color}`;
        }
        document.body.append(el);
        this.flying.add(el);
        const ang = (i / n) * Math.PI * 2;
        const anim = el.animate(
          [
            { transform: `translate(${at.x - 3}px, ${at.y - 3}px) scale(.4)`, opacity: 1 },
            { transform: `translate(${at.x - 3 + Math.cos(ang) * r}px, ${at.y - 3 + Math.sin(ang) * r}px) scale(1)`, opacity: 0 },
          ],
          { duration: 520, easing: "cubic-bezier(.2,.8,.3,1)" },
        );
        anim.onfinish = () => {
          el.remove();
          this.flying.delete(el);
        };
      }
    }
  };

  // src/app/walk.ts
  var WALK_SPEED = 170;
  function walkTime(dist2, ms) {
    return Math.round(Math.min(Math.max(ms, (dist2 / WALK_SPEED) * 1e3), Math.max(ms, 2600)));
  }
  var ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  function walkFrames(x0, y0, x1, y1, dur, wrap, bobPx = 4) {
    const dist2 = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(2, Math.round(dur / 160));
    const total = steps * 2;
    const dir = Math.sign(x1 - x0) || 1;
    const lean = Math.min(9, 3 + dist2 / 30);
    const frames = [];
    for (let i = 0; i <= total; i++) {
      const k = i / total;
      const e = ease(k);
      const x = x0 + (x1 - x0) * e;
      const y = y0 + (y1 - y0) * e;
      const last = i === total;
      const up = i % 2 === 1 && !last ? -bobPx : 0;
      const rot = last ? 0 : dir * (i % 2 === 1 ? lean : lean * 0.35);
      frames.push({ transform: wrap(x, y + up, rot, k), offset: k });
    }
    return frames;
  }

  // src/app/mood.ts
  var pick2 = (xs) => xs[Math.floor(Math.random() * xs.length)];
  var rand = (a, b) => a + Math.random() * (b - a);
  var POKE_WINDOW = 4e3;
  var POKE_OUCH = 4;
  var POKE_ANGRY = 7;
  var ANGRY_MS = 5e3;
  var SHAKE_WINDOW = 1200;
  var SHAKE_TRAVEL = 2600;
  var SHAKE_TURNS = 7;
  var DIZZY_MS = 3400;
  var FRIENDS_AFTER = 8e3;
  var PLAY_AFTER = 25e3;
  var SLEEP_AFTER = 12e4;
  var INVITE_FIRST = 4e4;
  var INVITE_LATER = 5 * 6e4;
  var INVITE_MISSED = 3 * 6e4;
  var INVITE_AFTER_ROOM = 6 * 6e4;
  var ROOM_GAMES = 3;
  var Mood = class {
    constructor(pal, host) {
      this.pal = pal;
      this.host = host;
      pal.engine.onDizzy = null;
      pal.onPoke = () => this.poke();
      pal.onPointer = (x, y, fromPage) => this.pointer(x, y, fromPage);
      window.setInterval(() => {
        if (!document.hidden && !window.__seomIdle) this.tick();
      }, 1e3);
      window.setInterval(() => {
        if (!document.hidden && !window.__seomIdle) this.groove();
      }, 520);
    }
    feeling = "normal";
    pokes = [];
    trail = [];
    lastActive = performance.now();
    lastPresence = performance.now();
    nextPlay = 0;
    angryUntil = 0;
    calmTimer = 0;
    cooldownUntil = 0;
    lastGreetSound = 0;
    playing = [];
    games = new FriendGames((ms, fn) => this.later(ms, fn));
    nextGame = 0;
    gameUntil = 0;
    /** 놀이방: none(개요) → inviting(알림 뜸) → going(걸어가는 중) → in(노는 중) → leaving(돌아가는 중) */
    room = "none";
    nextInvite = performance.now() + INVITE_FIRST;
    roomGames = 0;
    // ── 음악이 나오면 다 같이 들썩들썩 (놀이 중이 아닐 때) ──────────────────
    beat = 0;
    groove() {
      if (!this.host.music() || !this.host.visible() || !this.host.enabled() || this.feeling !== "normal") return;
      if (performance.now() < this.gameUntil) return;
      this.beat++;
      const friends = this.host.friends();
      friends.forEach((f, i) => {
        if ((this.beat + i) % 2 === 0) f.engine.hop(0.07);
      });
      if (this.beat % 2 === 0) this.pal.engine.anim("tilt", [[this.beat % 4 === 0 ? 0.09 : -0.09, 400, (x) => x]]);
      if (this.beat % 16 === 0) this.pal.engine.triggerEmote(pick2(["happy", "wink"]), 0.8);
    }
    // ── 놀이 사이사이 혼자 딴짓 (재채기 · 딸꾹질 · 끄덕끄덕 · 갸우뚱 · 기지개 · 삐짐) ──
    nextFidget = 0;
    fidget(friends) {
      if (Math.random() < 0.22) {
        const ps = friends.map((f) => this.player(f));
        if (this.feeling === "normal") ps.push(this.bigPlayer(friends));
        if (ps.length >= 2) {
          const d = this.games.showOff(ps);
          this.gameUntil = performance.now() + d;
          return;
        }
      }
      const all = [...friends.map((f) => ({ engine: f.engine, el: f.el }))];
      if (this.feeling === "normal") all.push({ engine: this.pal.engine, el: null });
      const who = pick2(all);
      const e = who.engine;
      const kind = pick2(["sneeze", "hiccup", "nod", "curious", "stretch", "yawn", "pout", "shake", "peek"]);
      switch (kind) {
        case "sneeze":
          e.triggerEmote("sneeze", 1.2);
          this.later(520, () => all.forEach((o) => o !== who && Math.random() < 0.6 && o.engine.triggerEmote("surprised", 0.6)));
          break;
        case "hiccup":
          for (let i = 0; i < 3; i++)
            this.later(i * 700, () => {
              e.hop(0.12);
              e.eyeOverride = "wide";
              e.eyeOverrideUntil = performance.now() / 1e3 + 0.2;
            });
          this.later(2300, () => e.triggerEmote("shy", 0.9));
          break;
        case "nod": {
          const other = pick2(all.filter((o) => o !== who));
          if (other) {
            this.faceEachOther(who, other, 1.6);
            this.later(150, () => e.triggerEmote("nod", 0.8));
            this.later(800, () => other.engine.triggerEmote(Math.random() < 0.7 ? "nod" : "shake", 0.8));
          }
          break;
        }
        case "pout": {
          e.triggerEmote("pout", 1.8);
          const other = pick2(all.filter((o) => o !== who));
          if (other)
            this.later(1900, () => {
              other.engine.hop(0.15);
              e.triggerEmote("happy", 0.9);
            });
          break;
        }
        case "peek": {
          const other = pick2(all.filter((o) => o !== who));
          if (other) {
            this.faceEachOther(who, other, 1.4, true);
            this.later(1e3, () => {
              this.faceEachOther(other, who, 1, true);
              e.triggerEmote("shy", 1);
            });
          }
          break;
        }
        default:
          e.triggerEmote(kind, 1.4);
      }
    }
    /** a 가 b 를 본다 (both 면 서로) */
    faceEachOther(a, b, sec, oneWay = false) {
      const at = (x) => {
        const r = (x.el ?? this.pal.canvas).getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      };
      const look = (x, to) => {
        if (!x.el) this.pal.lookAt(to.x, to.y, sec * 1e3);
        else {
          const c = at(x);
          x.engine.faceToward(to.x - c.x, to.y - c.y, sec);
        }
      };
      look(a, at(b));
      if (!oneWay) look(b, at(a));
    }
    // ── 아침 기지개 · 오랜만에 돌아오면 반기기 ──────────────────────────────
    greeted = false;
    morning() {
      if (this.greeted) return;
      this.greeted = true;
      const h2 = /* @__PURE__ */ new Date().getHours();
      if (h2 < 5 || h2 > 11) return;
      let last = "";
      try {
        last = localStorage.getItem("isleMorning") ?? "";
      } catch {}
      const today = /* @__PURE__ */ new Date().toDateString();
      if (last === today) return;
      try {
        localStorage.setItem("isleMorning", today);
      } catch {}
      this.later(600, () => this.pal.engine.triggerEmote("stretch", 1.4));
      this.later(2e3, () => this.pal.engine.triggerEmote("yawn", 1.4));
      this.host.friends().forEach((f, i) => this.later(900 + i * 250, () => f.engine.triggerEmote("stretch", 1.4)));
    }
    welcome() {
      if (!this.host.enabled() || !this.host.visible() || this.feeling !== "normal") return;
      this.pal.greet();
      this.later(900, () => this.pal.engine.triggerEmote("excited", 1.2));
      this.host.friends().forEach((f, i) =>
        this.later(300 + i * 160, () => {
          f.engine.hop(0.3);
          f.engine.triggerEmote("happy", 1.2);
        }),
      );
    }
    // ── 1) 누르기 → 아야 → 화냄 ───────────────────────────────────────────
    poke() {
      this.activity();
      const e = this.pal.engine;
      if (!this.host.enabled()) return void e.slap();
      const t2 = performance.now();
      if (this.feeling === "dizzy") {
        e.squash();
        return;
      }
      if (this.feeling === "angry") {
        e.squash();
        this.angryUntil = Math.min(this.angryUntil + 1500, t2 + ANGRY_MS * 2);
        this.host.sound("annoyed");
        this.scheduleCalm();
        return;
      }
      this.pokes = this.pokes.filter((x) => t2 - x < POKE_WINDOW);
      this.pokes.push(t2);
      const n = this.pokes.length;
      if (n <= 2) {
        e.squash();
        e.triggerEmote("laugh", 0.9);
        this.host.sound("pop");
        return;
      }
      e.slap();
      if (n === 3) for (const f of this.host.friends()) f.engine.triggerEmote("surprised", 0.7);
      if (n === POKE_OUCH) e.emit("sweat", 2);
      if (n >= POKE_ANGRY) this.anger();
    }
    anger() {
      this.stopPlay();
      this.pokes = [];
      this.feeling = "angry";
      this.angryUntil = performance.now() + ANGRY_MS;
      this.host.set("angry");
      this.host.sound("annoyed");
      for (const f of this.host.friends()) {
        f.engine.triggerEmote("surprised", 1.2);
        f.engine.squash();
      }
      this.scheduleCalm();
    }
    scheduleCalm() {
      window.clearTimeout(this.calmTimer);
      this.calmTimer = window.setTimeout(
        () => {
          if (this.feeling !== "angry") return;
          this.feeling = "normal";
          this.host.set(null);
          this.pal.engine.triggerEmote("annoyed", 1.2);
          this.cooldownUntil = performance.now() + 2e3;
        },
        Math.max(300, this.angryUntil - performance.now()),
      );
    }
    // ── 쓰다듬기: 섬 위에서 커서를 살살 왔다 갔다 → 부끄부끄 · 좋아함 (화난 것도 풀린다) ──
    strokes = [];
    lastPet = 0;
    stroke(dx, dy) {
      this.activity();
      if (!this.host.enabled()) return;
      const t2 = performance.now();
      this.strokes.push({ t: t2, d: Math.hypot(dx, dy) });
      this.strokes = this.strokes.filter((s) => t2 - s.t < 2200);
      const total = this.strokes.reduce((a, s) => a + s.d, 0);
      if (total < 260 || t2 - this.lastPet < 2600) return;
      this.strokes = [];
      this.lastPet = t2;
      const e = this.pal.engine;
      if (this.feeling === "angry") {
        this.angryUntil = t2;
        this.scheduleCalm();
        this.later(400, () => e.triggerEmote("shy", 1.6));
        return;
      }
      if (this.feeling === "sleeping") return;
      const again = this.pets.filter((x) => t2 - x < 15e3).length;
      this.pets.push(t2);
      if (again >= 2) {
        e.triggerEmote("love", 1.8);
        this.host.sound("love");
      } else {
        e.triggerEmote(again ? "happy" : "shy", 1.6);
        if (!again) this.host.sound("wink");
      }
      for (const f of this.host.friends()) if (Math.random() < 0.5) f.engine.triggerEmote(Math.random() < 0.5 ? "love" : "shy", 1.2);
    }
    pets = [];
    // ── 2) 커서를 마구 흔들기 → 어지러움 ──────────────────────────────────
    pointer(x, y, fromPage = false) {
      if (fromPage) this.presence();
      else this.activity();
      const t2 = performance.now();
      this.trail.push({ t: t2, x, y });
      while (this.trail.length && t2 - this.trail[0].t > SHAKE_WINDOW) this.trail.shift();
      if (this.feeling !== "normal" || t2 < this.cooldownUntil || this.trail.length < 8 || !this.host.enabled()) return;
      let travel = 0;
      let turns = 0;
      let sx = 0;
      let sy = 0;
      for (let i = 1; i < this.trail.length; i++) {
        const dx = this.trail[i].x - this.trail[i - 1].x;
        const dy = this.trail[i].y - this.trail[i - 1].y;
        travel += Math.hypot(dx, dy);
        if (Math.abs(dx) > 4) {
          const s = Math.sign(dx);
          if (sx && s !== sx) turns++;
          sx = s;
        }
        if (Math.abs(dy) > 4) {
          const s = Math.sign(dy);
          if (sy && s !== sy) turns++;
          sy = s;
        }
      }
      if (travel > SHAKE_TRAVEL && turns >= SHAKE_TURNS) this.dizzy();
    }
    dizzy() {
      this.stopPlay();
      this.trail = [];
      this.feeling = "dizzy";
      this.host.set("dizzy");
      this.host.sound("dizzy");
      window.setTimeout(() => {
        if (this.feeling !== "dizzy") return;
        this.feeling = "normal";
        this.host.set(null);
        this.pal.engine.triggerEmote("yawn", 1);
        this.cooldownUntil = performance.now() + 6e3;
      }, DIZZY_MS);
    }
    // ── 3) 가만히 두면 놀다가 존다 ─────────────────────────────────────────
    /** 사람이 뭔가 했다 (커서 · 키 · 클릭) */
    activity() {
      this.lastActive = performance.now();
      this.presence();
    }
    /** 사람이 컴퓨터 앞에 있다 (페이지에서 커서를 움직임) — 졸던 섬 는 깬다 */
    presence() {
      const away = performance.now() - this.lastPresence;
      this.lastPresence = performance.now();
      if (away > 5 * 6e4 && this.feeling !== "sleeping") this.welcome();
      if (this.feeling === "sleeping") this.wake();
    }
    wake() {
      this.feeling = "normal";
      this.host.set(null);
      this.pal.engine.triggerEmote("surprised", 1);
      this.host.sound("peek");
      this.nextPlay = performance.now() + PLAY_AFTER;
      for (const f of this.host.friends()) f.engine.triggerEmote("surprised", 1);
    }
    tick() {
      const t2 = performance.now();
      if (!this.host.visible()) {
        this.lastActive = t2;
        this.lastPresence = t2;
        if (this.feeling === "sleeping") {
          this.feeling = "normal";
          this.host.set(null);
        }
        return;
      }
      if (this.host.busy() || this.feeling === "angry" || this.feeling === "dizzy") return;
      if (this.host.enabled()) this.morning();
      const idle = t2 - this.lastActive;
      const where = this.host.where();
      if (where === "room") {
        if (this.room !== "in") return;
        const friends2 = this.host.friends();
        if (friends2.length >= 2 && t2 > this.nextGame && t2 > this.gameUntil && this.feeling !== "sleeping") {
          if (this.roomGames >= ROOM_GAMES) return this.leaveRoom();
          const players = friends2.map((f) => this.player(f));
          if (this.feeling === "normal") players.push(this.bigPlayer(friends2));
          const dur = this.games.play(players, void 0, "room");
          this.roomGames++;
          this.host.showGame(FriendGames.NAMES[this.games.lastGame] ?? null);
          this.later(dur, () => this.host.showGame(null));
          this.gameUntil = t2 + dur;
          this.pal.ignorePointerUntil = t2 + dur;
          this.nextGame = t2 + dur + rand(1800, 3200);
          return;
        }
        if (friends2.length && t2 > this.gameUntil && t2 > this.nextFidget) {
          this.nextFidget = t2 + rand(2500, 4500);
          this.fidget(friends2);
        }
        return;
      }
      if (this.room === "inviting" || this.room === "going" || this.room === "leaving") return;
      const h2 = /* @__PURE__ */ new Date().getHours();
      const night = h2 < 5;
      if (this.feeling === "normal" && t2 - this.lastPresence > (night ? SLEEP_AFTER / 2 : SLEEP_AFTER)) return this.sleep();
      const friends = this.host.friends();
      if (where === "home" && friends.length >= 2 && this.feeling === "normal" && this.host.inviteOn() && idle > FRIENDS_AFTER && t2 > this.nextInvite && t2 > this.gameUntil) {
        return void this.invite();
      }
      if (friends.length >= 2 && idle > FRIENDS_AFTER && t2 > this.nextGame) {
        const players = friends.map((f) => this.player(f));
        if (this.feeling === "normal") players.push(this.bigPlayer(friends));
        const dur = this.games.play(players, void 0, "home");
        this.gameUntil = t2 + dur;
        this.pal.ignorePointerUntil = t2 + dur;
        this.nextGame = t2 + dur + rand(3e3, 8e3);
        return;
      }
      if (friends.length && t2 > this.gameUntil && t2 > this.nextFidget && idle > 3e3) {
        this.nextFidget = t2 + rand(3500, 7500);
        this.fidget(friends);
        return;
      }
      if (this.feeling === "normal" && idle > PLAY_AFTER && t2 > this.nextPlay && t2 > this.gameUntil) {
        this.nextPlay = t2 + rand(18e3, 32e3);
        this.play();
      }
    }
    // ── 놀이방 가기 ─────────────────────────────────────────────────────────
    /** "놀고 싶어해요!" — 알림이 떠 있는 동안 친구들이 들떠서 폴짝폴짝 */
    async invite() {
      if (this.room !== "none") return;
      this.room = "inviting";
      this.stopPlay();
      const bounce = window.setInterval(() => {
        if (this.room !== "inviting") return window.clearInterval(bounce);
        for (const [i, f] of this.host.friends().entries()) {
          window.setTimeout(() => {
            f.engine.hop(0.22);
            f.engine.faceToward(0, 1, 1.2);
            if (Math.random() < 0.4) f.engine.triggerEmote(pick2(["excited", "love", "happy"]), 1);
          }, i * 120);
        }
        if (Math.random() < 0.5) this.pal.engine.triggerEmote("excited", 1);
      }, 1400);
      this.host.sound("peek");
      let ok = false;
      try {
        ok = await this.host.invite();
      } catch {
        ok = null;
      }
      window.clearInterval(bounce);
      if (this.room !== "inviting") return;
      if (!ok) {
        this.room = "none";
        this.nextInvite = performance.now() + (ok === false ? INVITE_LATER : INVITE_MISSED);
        for (const f of this.host.friends()) f.engine.triggerEmote("sad", 1.4);
        this.nextGame = performance.now() + 4e3;
        return;
      }
      this.goToRoom();
    }
    /** 허용! → 다 같이 오른쪽으로 걸어 나가서 → 놀이방으로 */
    goToRoom() {
      this.stopPlay();
      this.room = "going";
      const friends = this.host.friends();
      const card = friends[0]?.el.closest(".card")?.getBoundingClientRect();
      if (!friends.length || !card) {
        this.host.goRoom();
        return;
      }
      this.host.sound("love");
      friends.forEach((f, i) => {
        const p = this.player(f);
        const c = p.center();
        f.engine.triggerEmote("excited", 1);
        this.later(i * 140, () => p.moveTo(card.right + 24, c.y, 1100));
        this.later(i * 140 + 900, () => {
          f.el.style.transition = "opacity .3s";
          f.el.style.opacity = "0";
        });
      });
      this.pal.engine.triggerEmote("excited", 1);
      this.later(250, () => this.host.botTo(card.right + 30, card.top + card.height / 2, 1300));
      this.later(1500, () => {
        for (const f of friends) {
          for (const a of f.el.getAnimations()) a.cancel();
          f.el.style.transform = "";
          f.el.style.transition = "";
          f.el.style.opacity = "";
        }
        this.host.goRoom();
      });
    }
    /** 놀이방에 왔다 — 왼쪽 문으로 하나씩 들어와 제자리로 (머리의 🧸 로 직접 와도 이걸로) */
    arrive() {
      this.stopPlay();
      this.room = "in";
      this.roomGames = 0;
      const door = this.host.door();
      const kids = this.host.friends();
      if (!door) return;
      this.host.openDoor(kids.length * 260 + 900);
      kids.forEach((f, i) => {
        const r = f.el.getBoundingClientRect();
        for (const a of f.el.getAnimations()) a.cancel();
        f.el.style.transform = `translate(${door.x - (r.left + r.width / 2)}px, ${door.y - (r.top + r.height / 2)}px)`;
        f.el.style.opacity = "0";
        this.later(150 + i * 260, () => {
          f.el.style.opacity = "";
          this.player(f).goHome(1100);
          if (i % 2 === 0) this.later(700, () => f.engine.triggerEmote(pick2(["excited", "happy", "love"]), 1.2));
        });
      });
      this.host.botEnter(door.x, door.y - 6, 1500);
      this.later(1700, () => this.pal.engine.triggerEmote("happy", 1.2));
      const t2 = performance.now();
      this.nextGame = t2 + 2600 + kids.length * 260;
      this.nextFidget = this.nextGame + 4e3;
    }
    /** 다 놀았다 — 하품하고 문으로 나가서 개요로 돌아가 제자리에 */
    leaveRoom() {
      this.stopPlay();
      this.room = "leaving";
      const door = this.host.door();
      const kids = this.host.friends();
      this.host.showGame(null);
      kids.forEach((f) => f.engine.triggerEmote(Math.random() < 0.5 ? "yawn" : "happy", 1.2));
      if (door) {
        this.host.openDoor(2400);
        kids.forEach((f, i) => {
          this.later(700 + i * 200, () => this.player(f).moveTo(door.x, door.y, 1e3));
          this.later(1500 + i * 200, () => {
            f.el.style.transition = "opacity .25s";
            f.el.style.opacity = "0";
          });
        });
        this.later(500, () => this.host.botTo(door.x, door.y - 6, 1300));
      }
      this.later(door ? 2400 : 0, () => {
        this.room = "none";
        this.host.goHome();
        this.welcomeHome();
      });
    }
    /** 놀이방에서 돌아오면 오른쪽에서 걸어 들어와 알약 제자리로 */
    welcomeHome() {
      const t2 = performance.now();
      this.nextInvite = t2 + INVITE_AFTER_ROOM;
      this.nextGame = t2 + 8e3;
      this.nextFidget = t2 + 5e3;
      const friends = this.host.friends();
      const card = friends[0]?.el.closest(".card")?.getBoundingClientRect();
      if (!card) return;
      friends.forEach((f, i) => {
        const r = f.el.getBoundingClientRect();
        for (const a of f.el.getAnimations()) a.cancel();
        f.el.style.position = "relative";
        f.el.style.zIndex = "4";
        f.el.style.transition = "";
        f.el.style.opacity = "";
        f.el.style.transform = `translate(${card.right + 24 - (r.left + r.width / 2)}px, 0px)`;
        this.later(80 + i * 160, () => this.player(f).goHome(1e3));
      });
      this.host.botEnter(card.right + 30, card.top + card.height / 2, 1300);
    }
    /** 놀이방 화면을 사람이 떠남 (다른 탭) */
    leftRoom() {
      if (this.room === "leaving" || this.room === "going") return;
      this.room = "none";
      this.nextInvite = performance.now() + INVITE_AFTER_ROOM;
      this.host.showGame(null);
    }
    player(f) {
      const center = () => {
        const r = f.el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      };
      return {
        engine: f.engine,
        center,
        look: (x, y, sec) => {
          const c = center();
          f.engine.faceToward(x - c.x, y - c.y, sec);
        },
        top: () => {
          const c = center();
          return { x: c.x, y: c.y - 12 };
        },
        area: () => {
          const card = f.el.closest(".room-floor") ?? f.el.closest(".card");
          return (card ?? f.el).getBoundingClientRect();
        },
        moveTo: (x, y, ms) => {
          const el = f.el;
          const cs = getComputedStyle(el).transform;
          const cur = new DOMMatrixReadOnly(cs === "none" ? void 0 : cs);
          const r = el.getBoundingClientRect();
          const home = { x: r.left + r.width / 2 - cur.e, y: r.top + r.height / 2 - cur.f };
          const to = { x: x - home.x, y: y - home.y };
          const dist2 = Math.hypot(to.x - cur.e, to.y - cur.f);
          const dur = walkTime(dist2, ms);
          for (const a of el.getAnimations()) a.cancel();
          el.style.position = "relative";
          el.style.zIndex = "4";
          if (dist2 < 2) return;
          el.animate(
            walkFrames(cur.e, cur.f, to.x, to.y, dur, (px, py, rot) => `translate(${px}px, ${py}px) rotate(${rot}deg)`),
            { duration: dur, easing: "linear" },
          );
          el.style.transform = `translate(${to.x}px, ${to.y}px)`;
          f.engine.faceToward(to.x - cur.e, to.y - cur.f, Math.max(0.5, dur / 1e3));
          if (dist2 > 30) window.setTimeout(() => f.engine.squash(), dur);
        },
        goHome: (ms) => {
          const el = f.el;
          const cs = getComputedStyle(el).transform;
          const cur = new DOMMatrixReadOnly(cs === "none" ? void 0 : cs);
          if (!cur.e && !cur.f) return;
          const dur = walkTime(Math.hypot(cur.e, cur.f), ms);
          for (const a of el.getAnimations()) a.cancel();
          const anim = el.animate(
            walkFrames(cur.e, cur.f, 0, 0, dur, (px, py, rot) => `translate(${px}px, ${py}px) rotate(${rot}deg)`),
            { duration: dur, easing: "linear" },
          );
          el.style.transform = "";
          f.engine.faceToward(-cur.e, -cur.f, Math.max(0.5, dur / 1e3));
          anim.onfinish = () => {
            el.style.zIndex = "";
            f.engine.hop(0.2);
          };
        },
        glow: (ms) => {
          const pill = f.el.closest(".pill, .orb");
          if (!pill) return;
          pill.classList.add("playing");
          const until = performance.now() + ms;
          pill.dataset.playUntil = String(Math.max(Number(pill.dataset.playUntil ?? 0), until));
          window.setTimeout(() => {
            if (performance.now() >= Number(pill.dataset.playUntil ?? 0) - 20) pill.classList.remove("playing");
          }, ms);
        },
      };
    }
    bigPlayer(friends = this.host.friends()) {
      const big = this.pal;
      const card = () => friends[0]?.el.closest(".room-floor") ?? friends[0]?.el.closest(".card") ?? null;
      return {
        big: true,
        // 개인기: 옷 갈아입기 (휙휙휙 → 원래 옷으로)
        costume: () => {
          const orig = this.costumeOrig ?? big.outfitNow;
          this.costumeOrig = orig;
          const pool = OUTFIT_SELECTIONS.filter((o) => o !== "auto" && o !== "none" && o !== orig);
          const picks = [...pool].sort(() => Math.random() - 0.5).slice(0, 4);
          picks.forEach((o, i) =>
            this.later(i * 480, () => {
              big.setOutfit(o);
              big.engine.squash();
              big.engine.emit("spark", 3);
            }),
          );
          this.later(picks.length * 480 + 200, () => {
            big.setOutfit(orig);
            this.costumeOrig = null;
            big.engine.hop(0.3);
          });
          return picks.length * 480 + 500;
        },
        // 작은 친구들 카드로 건너가서 같이 뛰어다닌다
        ...(card()
          ? {
              area: () => card().getBoundingClientRect(),
              moveTo: (x, y, ms) => {
                const r = big.canvas.getBoundingClientRect();
                big.lookAt(x, y, ms);
                this.host.botTo(x, y, ms);
              },
              goHome: (ms) => this.host.botHome(ms),
            }
          : {}),
        engine: big.engine,
        center: () => {
          const r = big.canvas.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height * 0.55 };
        },
        // 모자 위로 (큰 섬 는 손을 얼굴 말고 머리 위에)
        top: () => {
          const r = big.canvas.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height * 0.12 };
        },
        look: (x, y, sec) => big.lookAt(x, y, sec * 1e3),
      };
    }
    sleep() {
      this.stopPlay();
      this.feeling = "sleeping";
      this.pal.engine.triggerEmote("yawn", 1.4);
      this.host.sound("yawn");
      this.later(1300, () => {
        if (this.feeling === "sleeping") {
          this.host.set("sleeping");
          this.host.sound("sleep");
        }
      });
      this.host.friends().forEach((f, i) => this.later(500 + i * 300, () => f.engine.triggerEmote("yawn", 1.6)));
    }
    /** 놀기 — 친구가 보이면 친구랑, 아니면 혼자 */
    play() {
      const friends = this.host.friends();
      const big = this.pal;
      const center = (els) => {
        const rs = els.map((x) => x.getBoundingClientRect());
        return { x: rs.reduce((a, r) => a + r.left + r.width / 2, 0) / rs.length, y: rs.reduce((a, r) => a + r.top + r.height / 2, 0) / rs.length };
      };
      if (friends.length) {
        const c = center(friends.map((f) => f.el));
        const kind2 = pick2(["hello", "chat", "peekaboo", "dance"]);
        big.lookAt(c.x, c.y, 4200);
        if (kind2 === "hello") {
          const loud = performance.now() - this.lastGreetSound > 18e4;
          if (loud) this.lastGreetSound = performance.now();
          big.greet(!loud);
          friends.forEach((f, i) =>
            this.later(700 + i * 260, () => {
              f.engine.squash();
              f.engine.triggerEmote(pick2(["happy", "wink", "love"]), 1.4);
            }),
          );
          this.later(2600, () => big.engine.triggerEmote("happy", 1.2));
        } else if (kind2 === "chat") {
          for (let i = 0; i < 6; i++) {
            this.later(300 + i * 450, () => {
              if (i % 2 === 0) big.engine.squash();
              else {
                const f = pick2(friends);
                f.engine.squash();
                if (Math.random() < 0.5) f.engine.triggerEmote(pick2(["happy", "wink"]), 0.9);
              }
            });
          }
          this.later(3100, () => big.engine.triggerEmote(pick2(["happy", "love"]), 1.3));
        } else if (kind2 === "peekaboo") {
          const r = big.canvas.getBoundingClientRect();
          big.lookAt(r.left - 200, r.top + r.height / 2, 1200);
          this.later(1300, () => {
            big.lookAt(c.x, c.y, 1800);
            big.engine.triggerEmote("wink", 1.2);
            friends.forEach((f) => f.engine.triggerEmote("surprised", 1));
          });
          this.later(2400, () => friends.forEach((f) => f.engine.triggerEmote("happy", 1.2)));
        } else {
          for (let i = 0; i < 5; i++) {
            this.later(i * 420, () => big.engine.squash());
            friends.forEach((f, j) => this.later(i * 420 + 140 + j * 50, () => f.engine.squash()));
          }
          this.later(2300, () => big.engine.triggerEmote("proud", 1.4));
        }
        return;
      }
      const night = /* @__PURE__ */ new Date().getHours() < 5;
      const kind = night && Math.random() < 0.6 ? "yawn" : pick2(["yawn", "look", "wink", "shy", "laugh"]);
      if (kind === "shy" || kind === "laugh") {
        big.engine.triggerEmote(kind, 1.4);
        return;
      }
      if (kind === "yawn") {
        big.engine.triggerEmote("yawn", 1.6);
      } else if (kind === "look") {
        const r = big.canvas.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        big.lookAt(cx - 300, cy, 1100);
        this.later(1200, () => big.lookAt(cx + 300, cy - 80, 1100));
        this.later(2400, () => big.lookAt(cx, cy + 200, 900));
      } else {
        big.engine.triggerEmote("wink", 1.4);
      }
    }
    later(ms, fn) {
      const id = window.setTimeout(() => {
        this.playing = this.playing.filter((x) => x !== id);
        fn();
      }, ms);
      this.playing.push(id);
    }
    /** 옷 갈아입기 개인기 중이면 원래 옷 */
    costumeOrig = null;
    stopPlay() {
      if (this.costumeOrig) {
        this.pal.setOutfit(this.costumeOrig);
        this.costumeOrig = null;
      }
      for (const id of this.playing) window.clearTimeout(id);
      this.playing = [];
      this.games.stop();
      this.gameUntil = 0;
      this.pal.ignorePointerUntil = 0;
      document.querySelectorAll(".pill.playing").forEach((x) => x.classList.remove("playing"));
    }
  };

  // src/app/pc.ts
  var prev = null;
  var history = [];
  async function readPc() {
    const [cpu, mem] = await Promise.all([chrome.system.cpu.getInfo(), chrome.system.memory.getInfo()]);
    const now2 = cpu.processors.map((p) => ({ idle: p.usage.idle, total: p.usage.total }));
    let pct = null;
    if (prev && prev.length === now2.length) {
      let dt = 0;
      let di = 0;
      now2.forEach((u, i) => {
        dt += u.total - prev[i].total;
        di += u.idle - prev[i].idle;
      });
      if (dt > 0) pct = Math.max(0, Math.min(100, Math.round((1 - di / dt) * 100)));
    }
    prev = now2;
    if (pct != null) {
      history.push(pct);
      if (history.length > 40) history.shift();
    }
    return {
      cpu: pct,
      cpuHistory: [...history],
      memUsed: mem.capacity - mem.availableCapacity,
      memTotal: mem.capacity,
      cores: cpu.numOfProcessors,
      model: cpu.modelName.trim(),
    };
  }
  var gb = (b) => `${(b / 1024 ** 3).toFixed(b >= 10 * 1024 ** 3 ? 0 : 1)}GB`;
  var levelColor = (pct) => (pct >= 85 ? "#F4505E" : pct >= 65 ? "#F5A524" : "#22C55E");

  // src/app/feed.ts — 유튜브 · X 알림. 배경(background.js)이 받아 와서 storage 에 넣어 두면 여기서 읽기만 한다
  var X_GLYPH = "\u{1D54F}";
  var BELL = "M12 3.5a5.5 5.5 0 0 0-5.5 5.5v3.6L4.8 15.6c-.4.7.1 1.4.9 1.4h12.6c.8 0 1.3-.7.9-1.4l-1.7-3V9A5.5 5.5 0 0 0 12 3.5zM9.8 18.6a2.3 2.3 0 0 0 4.4 0z";
  async function readFeed() {
    try {
      const r = await chrome.storage.local.get(["feedYT", "feedMail", "feedChzzk", "feedSeen", "feedOpened", "feedHidden", "feedCleared"]);
      return {
        x: null,
        yt: r.feedYT ?? null,
        mail: r.feedMail ?? null,
        chzzk: r.feedChzzk ?? null,
        seen: r.feedSeen ?? {},
        opened: new Set(r.feedOpened ?? []),
        hidden: new Set(r.feedHidden ?? []),
        cleared: r.feedCleared ?? {},
      };
    } catch {
      return { x: null, yt: null, mail: null, seen: {}, opened: /* @__PURE__ */ new Set(), hidden: /* @__PURE__ */ new Set(), cleared: {} };
    }
  }
  /** 그 쪽(x · yt) 알림을 지금까지 다 본 걸로 */
  async function markSeen(src) {
    try {
      const { feedSeen = {} } = await chrome.storage.local.get("feedSeen");
      await chrome.storage.local.set({ feedSeen: { ...feedSeen, [src]: Date.now() } });
    } catch {}
  }
  /** 알림 하나를 눌러서 열었음 */
  async function markOpened(id) {
    try {
      const { feedOpened = [] } = await chrome.storage.local.get("feedOpened");
      if (!feedOpened.includes(id)) await chrome.storage.local.set({ feedOpened: [...feedOpened.slice(-300), id] });
    } catch {}
  }
  /** 지운 알림은 안 보이게 (하나씩 지운 것 · '모두 지우기' 전에 받은 것) */
  function isShown(f, src, it) {
    return !f.hidden?.has(it.id) && (it.got ?? it.time ?? 0) > (f.cleared?.[src] ?? 0);
  }
  function shownItems(f, src) {
    return (f[src]?.items ?? []).filter((it) => isShown(f, src, it));
  }
  /** 알림 하나 지우기 */
  async function hideNotice(id) {
    try {
      const { feedHidden = [] } = await chrome.storage.local.get("feedHidden");
      if (!feedHidden.includes(id)) await chrome.storage.local.set({ feedHidden: [...feedHidden.slice(-500), id] });
    } catch {}
  }
  /** 알림 모두 지우기 (src 를 안 주면 유튜브 · X 둘 다) · 그 뒤에 오는 새 알림은 다시 떠요 */
  async function clearNotices(src) {
    try {
      const now = Date.now();
      const r = await chrome.storage.local.get(["feedCleared", "feedSeen", "feedHidden"]);
      const which = src ? [src] : ["yt", "mail", "chzzk"];
      const cleared = { ...(r.feedCleared ?? {}) };
      const seen = { ...(r.feedSeen ?? {}) };
      for (const k of which) cleared[k] = seen[k] = now;
      const hidden = [...(r.feedHidden ?? [])];
      await chrome.storage.local.set({ feedCleared: cleared, feedSeen: seen, feedHidden: hidden.slice(-500) });
    } catch {}
  }
  function isFresh(f, src, it) {
    return isShown(f, src, it) && !f.opened.has(it.id) && (it.got ?? it.time ?? 0) > (f.seen?.[src] ?? Date.now());
  }
  function freshCount(f, src) {
    return shownItems(f, src).filter((it) => isFresh(f, src, it)).length;
  }
  function xMark(size = 12) {
    return h("span", { class: "x-mark", style: `font-size:${size}px`, text: X_GLYPH });
  }
  var FEED_SETTING = { yt: "ytFeed", mail: "mailFeed", chzzk: "chzzkFeed" };
  function feedRefresh(force = false) {
    return send({ type: "feed-refresh", force }).catch(() => null);
  }

  // src/app/views/home.ts
  /** 노드를 '그대로' 옮긴다 (유튜브 창이 다시 불러와지지 않게). 못 하면 false — 그때는 옮기지 않는다 */
  function moveKeep(parent, node, before = null) {
    if (typeof parent.moveBefore !== "function") return false;
    try {
      parent.moveBefore(node, before);
      return true;
    } catch {
      return false;
    }
  }
  var PILLS = [
    { id: "youtube", view: "youtube", name: "유튜브", color: "#FF3B30", icon: PY_ICONS.play, feed: "yt" },
    { id: "ai", view: "ai", name: "AI", color: "#F472B6", icon: PY_ICONS.sparkle },
    { id: "chzzk", view: "chzzk", name: "치지직", color: "#00FFA3", feed: "chzzk" },
    { id: "files", view: "files", name: "파일", color: "#22C55E", icon: PY_ICONS.folder },
    { id: "mail", view: "mail", name: "메일", color: "#2F8CFF", feed: "mail" },
  ];
  var BADGE_COLOR = { approval: "#F5A524", finished: "#22C55E", error: "#F4505E" };
  var BADGE_ICON = { approval: ICONS.bang, finished: ICONS.check, error: ICONS.xmark };
  /** 섬에서 목록이 몇 줄까지 보일지 · 사이드바는 더 길게 */
  var ISLAND_ROWS = 5;
  var PANEL_ROWS = 10;
  var ROW_H = 23;
  function homeView(ctx) {
    let yt = null;
    let lastFile = null;
    let busyFiles = 0;
    let feed = { x: null, yt: null, seen: {}, opened: /* @__PURE__ */ new Set(), hidden: /* @__PURE__ */ new Set(), cleared: {} };
    let rowCount = 1;
    const ticker = h("div", { class: "ticker" });
    // 🔗 바로가기 — 새 탭(Clear Tab)에 있는 바로가기 그대로. 새 탭에서 고치면 여기도 바로 바뀐다.
    const SC_DEFAULT = [];
    const scBar = h("div", { class: "sc-bar" });
    // 다운로드가 시작되면 '일하는 소리'
    try {
      chrome.downloads.onCreated.addListener((d) => {
        if (active && d.state === "in_progress") ctx.sound("work");
      });
    } catch {}
    let hoverAt = 0;
    const hoverSound = () => {
      const n = Date.now();
      if (n - hoverAt < 140) return;
      hoverAt = n;
      ctx.sound("hover");
    };
    const scHost = (u) => {
      try {
        return new URL(u).hostname;
      } catch {
        return "";
      }
    };
    const scColor = (s2) => {
      let hh = 0;
      for (const c of s2) hh = (hh * 31 + c.charCodeAt(0)) % 360;
      return `hsl(${hh} 45% 42%)`;
    };
    /** 바로가기: 지금 보고 있는 그 탭(새 탭 · 섬이 뜬 페이지)에서 바로 이동. Ctrl · 가운데 클릭이면 뒤에 새 탭으로 */
    async function scOpen(url, bg) {
      try {
        // 섬(새 탭 · 다른 사이트 위)은 누른 그 순간 바로 바깥 페이지를 이동시킨다 — 배경을 거치지 않음
        if (!bg && window.top !== window) {
          try {
            window.top.location.href = url;
            return;
          } catch {}
        }
        if (!bg) {
          // (다른 응답자가 먼저 답할 수도 있어서, 확실히 실패했을 때만 새 탭으로)
          const r = await chrome.runtime.sendMessage({ type: "navHere", url }).catch(() => ({ ok: false }));
          if (r?.ok !== false) return;
        }
        await chrome.tabs.create({ url, active: !bg });
      } catch {}
    }
    const settings0 = () => ctx.settings ?? {};
    async function drawShortcuts() {
      let list = null;
      try {
        list = (await chrome.storage.local.get("newtabSettings")).newtabSettings?.shortcuts;
      } catch {}
      if (!Array.isArray(list)) list = SC_DEFAULT;
      scBar.replaceChildren(
        ...list
          .filter((sc) => scHost(sc.url))
          .map((sc) => {
            const host = scHost(sc.url);
            const name = sc.name || host;
            const ic = h("span", { class: "sc-ic" });
            // 새 탭과 같은 아이콘 → 안 되면 크롬이 가진 아이콘 → 그래도 안 되면 첫 글자
            const img = h("img", { alt: "", src: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64` });
            let tried = false;
            img.addEventListener("error", () => {
              if (!tried) {
                tried = true;
                img.src = `${chrome.runtime.getURL("/_favicon/")}?pageUrl=${encodeURIComponent(sc.url)}&size=32`;
                return;
              }
              ic.classList.add("letter");
              ic.style.background = scColor(host);
              ic.textContent = name[0].toUpperCase();
            });
            ic.append(img);
            const b = h(
              "button",
              {
                class: "sc-btn",
                title: `${name}\n${host}\n(Ctrl+클릭 · 가운데 클릭: 새 탭으로)`,
                "aria-label": name,
                onclick: (e) => {
                  ctx.sound("tick");
                  void scOpen(sc.url, e.ctrlKey || e.metaKey || e.shiftKey);
                },
              },
              ic,
              h("span", { class: "sc-lb", text: name }),
            );
            b.addEventListener("mouseenter", hoverSound);
            b.addEventListener("auxclick", (e) => {
              if (e.button === 1) void scOpen(sc.url, true);
            });
            return b;
          }),
      );
    }
    // 바로가기가 많으면 휠로 옆으로
    scBar.addEventListener(
      "wheel",
      (e) => {
        if (scBar.scrollWidth <= scBar.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        e.preventDefault();
        scBar.scrollLeft += e.deltaY;
      },
      { passive: false },
    );
    try {
      chrome.storage.onChanged.addListener((ch, area) => {
        if (area === "local" && ch.newtabSettings) {
          void drawShortcuts();
          void loadNtShow();
        }
      });
    } catch {}
    void drawShortcuts();
    // 🧹 알림 모두 지우기 — 카드에 마우스를 올리면 제목 줄 오른쪽에 떠요
    const clearBtn = h(
      "button",
      {
        class: "clear-all",
        title: "유튜브 · X 알림을 목록에서 모두 지워요 (새로 오는 알림은 다시 떠요)",
        onclick: (e) => {
          e.stopPropagation();
          void clearNotices().then(() => load("feed"));
        },
      },
      svg(PY_ICONS.trash, 9),
      h("span", { text: "모두 지우기" }),
    );
    // 제목 줄 — ● YouTube  재생 중 / ● 알림  새 소식 2개
    const headDot = h("i", { class: "hh-dot" });
    const headTitle = h("b", { class: "hh-title", text: "알림" });
    const headSub = h("span", { class: "hh-sub" });
    const head = h("div", { class: "home-head" }, headDot, headTitle, headSub, clearBtn);
    // 📺 섬에서 틀던 유튜브 영상 — 유튜브 화면의 창을 그대로 빌려 와서 여기 보여 준다
    // 지금 영상 칸에 있는 게 유튜브인지 치지직인지 (크게 보기 · 재생 버튼이 그쪽으로)
    let dockKind = "yt";
    const dockOf = () => (dockKind === "chz" ? ctx.chzDock : ctx.ytDock);
    const dockView = () => (dockKind === "chz" ? "chzzk" : "youtube");
    const vSlot = h("div", { class: "hv-slot", title: "크게 보기", onclick: () => ctx.go(dockView()) });
    const vThumb = h("img", { class: "hv-thumb", alt: "" });
    const vPlay = h("button", {
      class: "hv-btn",
      title: "재생 / 일시정지",
      onclick: (e) => {
        e.stopPropagation();
        ctx.sound("tick");
        dockOf()?.cmd("toggle");
      },
    });
    const vNext = h(
      "button",
      {
        class: "hv-btn",
        title: "다음 영상",
        onclick: (e) => {
          e.stopPropagation();
          ctx.sound("tick");
          ctx.ytDock?.cmd("next");
        },
      },
      svg(PY_ICONS.next, 11),
    );
    const vBig = h(
      "button",
      {
        class: "hv-btn",
        title: "크게 보기",
        onclick: (e) => {
          e.stopPropagation();
          ctx.go(dockView());
        },
      },
      svg(PY_ICONS.expand, 11),
    );
    const vTag = h("span", { class: "hv-tag" }, h("i"), h("span", { text: "섬에서 재생 중" }));
    const vTitle = h("div", { class: "hv-title" });
    const vMeta = h("div", { class: "hv-meta" });
    const vBox = h("div", { class: "hv" }, h("div", { class: "hv-frame" }, vThumb, vSlot, h("div", { class: "hv-ctl" }, vPlay, vNext, vBig)), vTitle, vMeta);
    // 🕒 시계 · 🔍 검색창 (예전 '네브트에게 부탁하기' 자리) — 새 탭 설정 › 배치 와 반대로:
    //   새 탭에서 시계(검색창)를 끄면 섬 홈에 뜨고, 새 탭에서 켜면 섬 홈에서는 숨는다
    const hcTime = h("b", { class: "hc-time" });
    const hcDate = h("span", { class: "hc-date" });
    const hClock = h("div", { class: "hc-clock" }, hcTime, hcDate);
    const qIn = h("input", { type: "text", class: "hs-in", placeholder: "검색어 또는 주소 입력", spellcheck: "false", autocomplete: "off", "aria-label": "검색" });
    async function doSearch(bg) {
      const t2 = qIn.value.trim();
      if (!t2) return qIn.focus();
      qIn.value = "";
      qIn.blur();
      ctx.sound("send");
      const isUrl = /^[a-z][\w+.-]*:\/\//i.test(t2) || /^localhost(:\d+)?(\/|$)/i.test(t2) || (!/\s/.test(t2) && /^[\w-]+(\.[\w-]+)+(:\d+)?(\/.*)?$/.test(t2));
      if (isUrl) return scOpen(/^[a-z][\w+.-]*:\/\//i.test(t2) ? t2 : `https://${t2}`, bg);
      try {
        // 크롬에 설정된 기본 검색엔진으로 (새 탭 검색창과 같게)
        await chrome.search.query({ text: t2, disposition: bg ? "NEW_TAB" : "CURRENT_TAB" });
      } catch {
        await scOpen(`https://www.google.com/search?q=${encodeURIComponent(t2)}`, bg);
      }
    }
    qIn.addEventListener("keydown", (e) => {
      if (e.key === "Escape") return qIn.blur();
      e.stopPropagation();
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey || e.shiftKey)) {
        e.preventDefault();
        void doSearch(true);
      }
    });
    const hSearch = h(
      "form",
      {
        class: "hs-bar",
        onsubmit: (e) => {
          e.preventDefault();
          void doSearch(false);
        },
      },
      h("span", { class: "hs-ic" }, svg(PY_ICONS.search, 12)),
      qIn,
    );
    const askBar = h("div", { class: "home-tools" }, hClock, hSearch);
    const hcFmtT = new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const hcFmtD = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", weekday: "long" });
    let ntShow = { clock: true, search: true };
    async function loadNtShow() {
      await Promise.resolve();
      try {
        const nt = (await chrome.storage.local.get("newtabSettings")).newtabSettings ?? {};
        ntShow = { clock: nt.showClock !== false, search: nt.showSearch !== false };
      } catch {}
      drawTools();
      if (active) ctx.relayout();
    }
    void loadNtShow();
    function drawTools() {
      const on = { c: !ntShow.clock, s: !ntShow.search };
      askBar.classList.toggle("no-clock", !on.c);
      askBar.classList.toggle("no-search", !on.s);
      askBar.hidden = !on.c && !on.s;
      if (on.c) {
        const now = /* @__PURE__ */ new Date();
        hcTime.textContent = hcFmtT.format(now);
        hcDate.textContent = hcFmtD.format(now);
      }
    }
    window.setInterval(() => {
      if (active && !document.hidden) drawTools();
    }, 1e4);
    const left = h("div", { class: "card wash left" }, h("div", { class: "card-body home-body" }, head, vBox, h("div", { class: "now-box" }, ticker), askBar));
    // 🪐 오른쪽: 큰 섬 둘레를 도는 작은 섬 들 — 눌러서 그 화면으로
    const grid = h("div", { class: "orbit" });
    const SVGNS = "http://www.w3.org/2000/svg";
    const arc = document.createElementNS(SVGNS, "svg");
    arc.setAttribute("class", "orbit-arc");
    const arcPath = document.createElementNS(SVGNS, "path");
    arc.append(arcPath);
    const bench = h("div", { class: "bench" });
    const right = h("div", { class: "card stage right bench-stage" }, arc, bench, grid);
    let active = false;
    const overview = h("div", { class: "overview" }, left, right);
    const el = h("div", { class: "home-wrap" }, overview);
    /** 놀이터 모양 (무대 안 좌표): 큰 섬 는 위 가운데, 친구들은 아래 벤치에 한 줄로 */
    /** 홈 배열: row = 오른쪽에 큰 섬 + 친구 한 줄 · mini = 작게 두 줄 · bench = 예전 (크게 두 줄) */
    const homeStyle = () => (ctx.mode === "island" ? (ctx.settings.homeStyle ?? window.__homeStyle ?? "row") : "bench");
    function orbitGeo() {
      const island = ctx.mode === "island";
      const w = right.clientWidth || (island ? 322 : el.clientWidth || 380);
      const H = right.clientHeight || (island ? 236 : 196);
      // 놀이터가 좁으면(영상이 크게 나올 때) 친구들은 3마리씩 두 줄로
      const n = activePills().length;
      const hs = homeStyle();
      const cols = w < 280 ? Math.ceil(n / 2) : n;
      const rows = Math.ceil(n / cols);
      const pitch = hs === "mini" ? 50 : 60;
      const benchH = rows * pitch + (hs === "mini" ? 6 : 10);
      const benchTop = H - 4 - benchH;
      const small = island && benchTop < 80;
      return {
        cx: w / 2,
        cy: Math.max(small ? 28 : 36, Math.min(island ? 84 : 66, benchTop / 2 + 2)),
        d: island ? (small ? (benchTop < 60 ? 44 : 50) : 58) : 62,
        my: 0,
        w,
        H,
        cols,
        rows,
        benchH,
        pitch,
      };
    }
    function placeOrbit() {
      const g = orbitGeo();
      arcPath.removeAttribute("d");
      const kids = [...grid.children];
      const pad = g.cols < kids.length ? 8 : 14;
      const step = (g.w - pad * 2) / Math.max(1, g.cols);
      bench.style.height = `${g.benchH}px`;
      kids.forEach((orb, i) => {
        const col = i % g.cols,
          row = Math.floor(i / g.cols);
        orb.style.left = `${pad + step * (col + 0.5)}px`;
        orb.style.top = "";
        orb.style.bottom = `${(g.pitch === 50 ? 6 : 10) + (g.rows - 1 - row) * g.pitch}px`;
        orb.style.setProperty("--i", String(i));
      });
    }
    /** 큰 섬 자리 (views 좌표 — offset 은 transform 영향을 안 받는다) */
    function stageSpot() {
      // 섬에서는 놀이터 카드를 숨기므로, 인사말 줄 오른쪽 끝에 서 있어요
      if (!right.offsetWidth) return { x: left.offsetLeft + left.offsetWidth - 40, y: left.offsetTop + 32 - el.scrollTop, d: 64 };
      const g = orbitGeo();
      return { x: right.offsetLeft + g.cx, y: right.offsetTop + g.cy + (g.my ?? 0) - el.scrollTop, d: g.d };
    }
    // 놀이터 크기가 바뀌면(섬이 커지거나 작아질 때) 친구들 자리 · 큰 섬 자리를 다시
    try {
      let roW = 0,
        roH = 0;
      new ResizeObserver(() => {
        if (right.clientWidth === roW && right.clientHeight === roH) return;
        roW = right.clientWidth;
        roH = right.clientHeight;
        placeOrbit();
        if (active) ctx.relayout();
      }).observe(right);
    } catch {}
    if (ctx.mode === "panel") {
      let rz = null;
      window.addEventListener("resize", () => {
        if (rz != null) window.cancelAnimationFrame(rz);
        rz = window.requestAnimationFrame(() => {
          placeOrbit();
          if (active) ctx.relayout();
        });
      });
      el.addEventListener(
        "scroll",
        () => {
          if (active) ctx.relayout();
        },
        { passive: true },
      );
    }
    let pillKey = "";
    const activePills = () => PILLS.filter((p) => !(p.id === "chzzk" && ctx.settings.chzzkOn === false));
    const minis2 = /* @__PURE__ */ new Map();
    const friendEls = /* @__PURE__ */ new Map();
    function pillState(p) {
      if (p.id === "youtube") return yt && !yt.paused ? "working" : "idle";
      if (p.id === "files") return busyFiles ? "working" : "idle";
      return "idle";
    }
    function pillMood(p) {
      if (p.id === "youtube") return yt && !yt.paused ? "happy" : yt ? "yawn" : null;
      return null;
    }
    function applyMoods() {
      for (const p of PILLS) {
        const e = minis2.get(p.id);
        if (!e) continue;
        e.setState(pillState(p));
        const m = pillMood(p);
        if (e.permanentEmote !== m) e.setPermanentEmote(m);
      }
    }
    const FACES = ["wink", "happy", "surprised", "love", "yawn", "proud"];
    window.setInterval(() => {
      if (document.hidden || !el.isConnected || !minis2.size) return;
      const idle = PILLS.filter((p2) => !pillMood(p2));
      const p = idle[Math.floor(Math.random() * idle.length)];
      if (p) minis2.get(p.id)?.triggerEmote(FACES[Math.floor(Math.random() * FACES.length)], 1.6);
    }, 3500);
    const extraRows = () => rowCount;
    const extraPx = () => 0;
    const view = {
      id: "home",
      el,
      // 섬 영상이 걸려 있으면 섬을 조금 키운다 (영상 · 제목 · 소식 한 줄이 다 보이게)
      // 배열은 늘 같게 (왼쪽 넓게 · 오른쪽 섬 두 줄) — 영상이 있으면 영상 · 제목까지 다 보이게 조금 더 길게
      // 영상이 없으면 작게 — 소식 줄이 많을 때만 그만큼 길어진다
      height: () => (ctx.mode !== "island" ? 242 : el.classList.contains("has-video") ? 406 : homeStyle() === "bench" ? 262 + Math.max(0, rowCount - 3) * 30 : 218),
      wash: () => (yt && !yt.paused ? "#FF3B30" : "#FFFFFF"),
      bot: () => stageSpot(),
      panelBot: () => stageSpot(),
      state: () => (yt && !yt.paused ? "working" : busyFiles ? "working" : "idle"),
      /** 유튜브가 나오는 중인지 (친구들이 음악에 맞춰 들썩) */
      musicOn() {
        return !!(yt && !yt.paused);
      },
      /** 큰 섬 가 같이 노는 작은 친구들 (알약 섬) */
      friends() {
        if (!active) return [];
        return [...friendEls.entries()]
          .filter(([, el2]) => el2.isConnected)
          .map(([id, el2]) => ({ engine: minis2.get(id), el: el2 }))
          .filter((f) => f.engine);
      },
      enter() {
        active = true;
        void load();
        window.requestAnimationFrame(placeOrbit);
      },
      leave() {
        active = false;
        syncVideo();
      },
      refresh(what) {
        if (what === "badges") return drawPills();
        void load(what);
      },
    };
    let ytAt = 0;
    async function load(what = "all") {
      if (what === "tick") {
        if (!active) return;
        if (!(yt && !yt.paused) && Date.now() - ytAt < 6e3) return;
      }
      if (what === "all" || what === "tick" || what === "youtube") {
        ytAt = Date.now();
        try {
          yt = (await send({ type: "ytState" })) ?? null;
        } catch {
          yt = null;
        }
      }
      if (what === "all" || what === "downloads") {
        const list = await chrome.downloads.search({ orderBy: ["-startTime"], limit: 20 });
        busyFiles = list.filter((d) => d.state === "in_progress").length;
        lastFile = list.find((d) => d.state !== "interrupted") ?? null;
      }
      if (what === "all" || what === "feed" || (what === "tick" && !feed)) feed = await readFeed();
      draw();
    }
    /** 섬 유튜브 창을 홈 영상 칸으로 (홈을 떠나면 유튜브 화면에 돌려줌) */
    let docked = false;
    function syncVideo() {
      // 유튜브가 걸려 있으면 유튜브 · 아니면 섬에서 보던 치지직 방송
      const ys = ctx.ytDock?.state();
      const cs = ctx.chzDock?.state();
      const kind = ys?.id ? "yt" : cs?.id ? "chz" : dockKind;
      const s = kind === "chz" ? cs : ys;
      const want = active && !!s?.id;
      for (const [k, dd] of [
        ["yt", ctx.ytDock],
        ["chz", ctx.chzDock],
      ]) {
        const ff = dd?.frame();
        if (ff && ff.parentNode === vSlot && (!want || k !== kind)) {
          dd.reclaim();
          docked = false;
        }
      }
      dockKind = kind;
      const d = dockOf();
      const f = d?.frame();
      if (want && f && f.parentNode !== vSlot) {
        docked = moveKeep(vSlot, f);
        if (docked) d.fill(true);
      }
      vBox.classList.toggle("chz", kind === "chz");
      if (el.classList.contains("has-video") !== want) {
        el.classList.toggle("has-video", want);
        ctx.relayout();
        window.requestAnimationFrame(() => {
          placeOrbit();
          ctx.relayout();
        });
      }
      vBox.classList.toggle("thumb", want && !docked);
      if (!want) return false;
      if (!docked && s.id && kind === "yt") {
        const src = `https://i.ytimg.com/vi/${s.id}/mqdefault.jpg`;
        if (vThumb.getAttribute("src") !== src) vThumb.src = src;
      }
      vPlay.replaceChildren(svg(s.paused ? PY_ICONS.play : PY_ICONS.pause, 11));
      vPlay.title = s.paused ? "재생" : "일시정지";
      vTag.lastChild.textContent = s.paused ? "섬에서 멈춤" : kind === "chz" ? "치지직 방송 중" : "섬에서 재생 중";
      vBox.classList.toggle("paused", !!s.paused);
      vTitle.textContent = s.title || (kind === "chz" ? "치지직" : "유튜브");
      vTitle.title = s.title || "";
      const tm = (t) => {
        t = Math.max(0, Math.floor(t || 0));
        const hh2 = Math.floor(t / 3600),
          mm = Math.floor((t % 3600) / 60),
          ss = String(t % 60).padStart(2, "0");
        return hh2 ? `${hh2}:${String(mm).padStart(2, "0")}:${ss}` : `${mm}:${ss}`;
      };
      vMeta.textContent = [s.channel, s.duration ? `${tm(s.time)} / ${tm(s.duration)}` : ""].filter(Boolean).join(" · ");
      return true;
    }
    // 영상이 걸려 있는 동안은 재생 시간을 1초마다
    window.setInterval(() => {
      if (active && el.classList.contains("has-video") && !document.hidden) syncVideo();
    }, 1e3);
    function greet() {
      const hr = /* @__PURE__ */ new Date().getHours();
      return hr >= 5 && hr < 11 ? "좋은 아침이에요" : hr < 17 && hr >= 11 ? "좋은 오후예요" : hr >= 17 && hr < 22 ? "좋은 저녁이에요" : "편안한 밤이에요";
    }
    const clock = new Intl.DateTimeFormat("ko-KR", { hour: "numeric", minute: "2-digit" });
    function draw() {
      const video = syncVideo();
      const playing = yt && !yt.paused;
      left.style.setProperty("--wash", playing ? "rgba(255,59,48,0.35)" : busyFiles ? "rgba(34,197,94,0.35)" : "rgba(255,255,255,0.10)");
      const rows = [];
      if (yt && !video) {
        rows.push(tick(svg(PY_ICONS.play, 10), "#FF3B30", yt.title, yt.paused ? "멈춤" : "재생 중", () => ctx.go("youtube")));
      }
      let fileRow = null;
      if (lastFile) {
        const name = lastFile.filename.split(/[\\/]/).pop() || lastFile.url;
        const cat = categoryOf(name, lastFile.mime);
        const f = lastFile;
        fileRow = tick(
          svg(PY_ICONS.download, 10),
          CATEGORY_COLOR[cat] ?? "#22C55E",
          name,
          f.state === "in_progress" ? `${f.totalBytes ? Math.round((f.bytesReceived / f.totalBytes) * 100) : 0}%` : cat,
          () => {
            if (f.state === "complete" && f.exists) {
              try {
                chrome.downloads.open(f.id);
              } catch {
                chrome.downloads.show(f.id);
              }
            } else ctx.go("files");
          },
        );
        // 🗑 다운로드 기록에서 바로 지우기 (파일은 컴퓨터에 그대로) — 마우스를 올리면 오른쪽에 ×
        if (f.state !== "in_progress")
          fileRow.append(
            h(
              "span",
              {
                class: "tick-x",
                role: "button",
                title: "다운로드 기록에서 지우기 (파일은 그대로 남아요)",
                onclick: (e) => {
                  e.stopPropagation();
                  ctx.sound("pop");
                  lastFile = null;
                  draw();
                  void chrome.downloads
                    .erase({ id: f.id })
                    .catch(() => {})
                    .then(() => load("downloads"));
                },
              },
              svg(ICON.close, 9, 2),
            ),
          );
        // 받는 중인 파일은 알림보다 위에
        if (f.state === "in_progress") {
          rows.push(fileRow);
          fileRow = null;
        }
      }
      const ns = notices();
      el.classList.toggle("has-notices", ns.length > 0);
      for (const n of ns) rows.push(n);
      if (fileRow) rows.push(fileRow);
      if (!rows.length) rows.push(h("div", { class: "ticker-row muted", text: hintText() }));
      const max = video ? (ctx.mode === "panel" ? 3 : 1) : ctx.mode === "panel" ? PANEL_ROWS : homeStyle() === "bench" ? ISLAND_ROWS : 2;
      el.classList.toggle("hs-row", homeStyle() === "row");
      el.classList.toggle("hs-mini", homeStyle() === "mini");
      drawTools();
      const before = extraRows();
      rowCount = Math.min(rows.length, max);
      ticker.replaceChildren(...rows.slice(0, max));
      const freshN = ns.filter((r) => r.classList.contains("fresh")).length;
      const setHead = (c, t, sub) => {
        headDot.style.background = c;
        headDot.style.boxShadow = `0 0 8px ${c}`;
        headTitle.textContent = t;
        headSub.textContent = sub;
      };
      const now3 = clock.format(/* @__PURE__ */ new Date());
      if (playing && !video) setHead("#FF3B30", "YouTube", "재생 중");
      else if (busyFiles) setHead("#22C55E", "파일", `${busyFiles}개 받는 중`);
      else setHead("#F5F6F8", greet(), ns.length ? `${now3} · ${freshN ? `새 소식 ${freshN}개` : `알림 ${ns.length}개`}` : `${now3} · 조용해요`);
      if (extraRows() !== before) ctx.relayout();
      drawPills();
    }
    function hintText() {
      return "재생 중인 영상 · 받은 파일 · 새 메일 · 유튜브 알림 · 치지직 방송이 여기 떠요";
    }
    /** 유튜브 · X 알림을 새것부터 한 줄씩 */
    function notices() {
      const all = [];
      const s = ctx.settings;
      if (s.ytFeed !== false && feed.yt) for (const it of shownItems(feed, "yt")) all.push({ src: "yt", it });
      if (s.chzzkFeed !== false && feed.chzzk?.state === "ok") for (const it of shownItems(feed, "chzzk")) all.push({ src: "chzzk", it });
      if (s.mailFeed !== false && feed.mail?.state === "ok") {
        for (const it of mailShown(feed, s)) if (isShown(feed, "mail", it) && (isFresh(feed, "mail", it) || mailIsVip(s, it))) all.push({ src: "mail", it });
      }
      all.sort((a, b) => (b.it.time ?? 0) - (a.it.time ?? 0));
      return all.map(({ src, it, dm }) => {
        const fresh = dm || isFresh(feed, src, it);
        const icon = src === "x" ? xMark(11) : src === "mail" ? svg(MAIL_ICON, 11, 1.8) : src === "chzzk" ? svg(CHZ_ICON, 10) : svg(BELL, 10);
        const row = tick(
          icon,
          src === "x" ? "#E7E9EA" : src === "mail" ? MAIL_BLUE : src === "chzzk" ? CHZ_GREEN : "#FF3B30",
          src === "mail" ? `${mailIsVip(s, it) ? "★ " : ""}${it.from} · ${it.subject}` : src === "chzzk" ? `${it.text}${it.title ? ` · ${it.title}` : ""}` : it.text,
          it.time ? ago(it.time) : "",
          () => openNotice(src, it),
          it.detail ? `${it.text}\n\n${it.detail}` : it.text,
        );
        row.classList.add(`feed-${src}`);
        // 하나만 지우기 (마우스를 올리면 시간 자리에 ×)
        row.append(
          h(
            "span",
            {
              class: "tick-x",
              role: "button",
              title: "이 알림 지우기",
              onclick: (e) => {
                e.stopPropagation();
                feed.hidden.add(it.id);
                draw();
                void hideNotice(it.id);
              },
            },
            svg(ICON.close, 9, 2),
          ),
        );
        if (fresh) row.classList.add("fresh");
        return row;
      });
    }
    function openNotice(src, it) {
      void markOpened(it.id);
      feed.opened.add(it.id);
      draw();
      if (src === "mail") return ctx.openMail(it.id);
      const url = it.url || (src === "x" ? "https://x.com/notifications" : "https://www.youtube.com");
      if (src === "chzzk") return ctx.openSocial("chzzk", url);
      void chrome.tabs.create({ url, active: true }).catch(() => {});
    }
    function tick(iconEl, color, text2, meta, on, title) {
      return h(
        "button",
        { class: "ticker-row", title: title ?? text2, onclick: on },
        h("span", { class: "tick-icon", style: `color:${color}` }, iconEl),
        h("span", { class: "tick-text", text: text2 }),
        h("span", { class: "tick-count", text: meta }),
      );
    }
    function drawPills() {
      const badges = view.badges ?? /* @__PURE__ */ new Map();
      const pills = activePills();
      const counts = Object.fromEntries(
        pills.map((p) => [p.id, p.feed && ctx.settings[FEED_SETTING[p.feed]] !== false ? (p.feed === "mail" ? mailFreshCount(feed, ctx.settings) : freshCount(feed, p.feed)) : 0]),
      );
      const key = pills.map((p) => `${p.id}:${badges.get(p.view) ?? ""}:${counts[p.id]}`).join("|");
      if (key === pillKey && grid.firstChild) return applyMoods();
      pillKey = key;
      minis2.clear();
      grid.replaceChildren();
      const big = ctx.mode === "panel";
      for (const p of pills) {
        const mini = miniDot(p.color, big ? 26 : 24, pillState(p), p.icon || PY_ICONS.chzzkGlyph || "");
        minis2.set(p.id, mini.engine);
        friendEls.set(p.id, mini.el);
        const disc = h("span", { class: "orb-disc" }, mini.el);
        const orb = h(
          "button",
          {
            class: "orb",
            title: `${p.name} 열기`,
            "aria-label": p.name,
            onclick: () => {
              mini.engine.triggerEmote("proud", 1.2);
              ctx.go(p.view);
            },
          },
          disc,
          h("span", { class: "orb-lb", text: p.name }),
        );
        orb.style.setProperty("--c", p.color);
        orb.addEventListener("mouseenter", () => {
          mini.engine.triggerEmote("love", 1.6);
          ctx.sound("hover");
        });
        const b = badges.get(p.view);
        if (b) {
          const c = BADGE_COLOR[b];
          disc.append(h("div", { class: "pill-badge", style: `box-shadow:0 0 4px ${c}99` }, h("i", { style: `background:${c}` }, svg(BADGE_ICON[b], 6, b === "finished" ? 3 : 0))));
        } else if (counts[p.id] > 0) {
          disc.append(h("div", { class: "pill-count", title: `새 알림 ${counts[p.id]}개`, text: counts[p.id] > 99 ? "99+" : String(counts[p.id]) }));
        }
        grid.append(orb);
      }
      placeOrbit();
      applyMoods();
    }
    return view;
  }

  // src/shared/youtube.ts
  function text(v) {
    if (!v || typeof v !== "object") return typeof v === "string" ? v : "";
    const o = v;
    if (typeof o.simpleText === "string") return o.simpleText;
    if (Array.isArray(o.runs)) return o.runs.map((r) => String(r.text ?? "")).join("");
    if (typeof o.content === "string") return o.content;
    return "";
  }
  function parseResults(data, limit = 30) {
    const out = [];
    const seen = /* @__PURE__ */ new Set();
    const walk = (node, depth) => {
      if (out.length >= limit || depth > 40 || !node || typeof node !== "object") return;
      if (Array.isArray(node)) {
        for (const x of node) walk(x, depth + 1);
        return;
      }
      const o = node;
      const vr = o.videoRenderer;
      if (vr && typeof vr.videoId === "string" && !seen.has(vr.videoId)) {
        seen.add(vr.videoId);
        out.push({
          id: vr.videoId,
          title: text(vr.title),
          channel: text(vr.ownerText) || text(vr.longBylineText),
          duration: text(vr.lengthText),
          views: text(vr.shortViewCountText) || text(vr.viewCountText),
          thumb: thumbOf(vr.videoId),
        });
        return;
      }
      const lv = o.lockupViewModel;
      if (lv && lv.contentType === "LOCKUP_CONTENT_TYPE_VIDEO" && typeof lv.contentId === "string" && !seen.has(lv.contentId)) {
        const id = lv.contentId;
        seen.add(id);
        const meta = lv.metadata?.lockupMetadataViewModel ?? {};
        const rows = meta.metadata?.contentMetadataViewModel?.metadataRows ?? [];
        const parts = rows.flatMap((r) => (r.metadataParts ?? []).map((p) => text(p.text)));
        out.push({ id, title: text(meta.title), channel: parts[0] ?? "", views: parts[1] ?? "", thumb: thumbOf(id) });
        return;
      }
      for (const k of Object.keys(o)) walk(o[k], depth + 1);
    };
    walk(data, 0);
    return out;
  }
  function extractInitialData(html) {
    const m = html.match(/var ytInitialData\s*=\s*(\{.+?\});\s*<\/script>/s) || html.match(/ytInitialData"?\]?\s*=\s*(\{.+?\});/s);
    if (!m) return null;
    try {
      return JSON.parse(m[1]);
    } catch {
      return null;
    }
  }
  async function searchYouTube(query, limit = 24) {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=ko&gl=KR`;
    const res = await fetch(url, { credentials: "omit" });
    if (!res.ok) throw new Error(`유튜브 검색 실패 (${res.status})`);
    const data = extractInitialData(await res.text());
    if (!data) throw new Error("유튜브 검색 결과를 읽지 못했어요");
    return parseResults(data, limit);
  }
  function videoIdFrom(text2) {
    const m = text2.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/);
    return m ? m[1] : null;
  }
  var watchUrl = (id) => `https://www.youtube.com/watch?v=${id}`;
  function queueUrl(ids) {
    return `https://www.youtube.com/watch_videos?video_ids=${ids.slice(0, 50).join(",")}`;
  }

  // src/shared/ytaccount.ts
  function playlistPlayUrl(listId, firstVideo) {
    return firstVideo ? `https://www.youtube.com/watch?v=${firstVideo}&list=${encodeURIComponent(listId)}` : `https://www.youtube.com/playlist?list=${encodeURIComponent(listId)}`;
  }

  // src/app/views/youtube.ts
  var RED = "#FF3B30";
  var SUBS = [
    ["playlists", "재생목록"],
    ["liked", "좋아요"],
    ["later", "나중에 볼"],
    ["subs", "구독"],
    ["history", "시청 기록"],
  ];
  var LIST_ID = { liked: "LL", later: "WL" };
  function youtubeView(ctx) {
    let mode = "watch";
    let sub = "playlists";
    let openList = null;
    let st = null;
    let found = [];
    let lastQuery = "";
    let folder = null;
    let favIds = /* @__PURE__ */ new Set();
    let acct = null;
    let list = null;
    let myPlaylists = [];
    let saving = null;
    let moving = null;
    let busy = null;
    let note = "";
    const q = input("");
    const top = h("div", { class: "top" });
    const subRow = h("div", { class: "subrow" });
    const rows = h("div", { class: "rows" });
    const now2 = h("div", { class: "nowbar" });
    const status = h("div", { class: "status" });
    const stage = h("div", { class: "yt-stage" });
    let frame = null;
    const body = h("div", { class: "body yt-body" }, top, subRow, rows, stage, status, now2);
    const card = h("div", { class: "card wash" }, body);
    const el = h("div", {}, card);
    q.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) void submit();
    });
    q.addEventListener("input", () => {
      if (mode !== "search") fill();
    });
    function drawTop() {
      const dotOn = acct?.loggedIn ? h("i", { class: "seg-dot" }) : null;
      top.replaceChildren(
        seg(
          [
            ["watch", "유튜브"],
            ["search", "검색"],
            ["account", "내 계정", dotOn],
            ["fav", "즐겨찾기"],
            ["hist", "기록"],
          ],
          mode,
          (m) => {
            mode = m;
            saving = null;
            ctx.sound("tick");
            if (m === "account") void loadAccount();
            if (m === "watch") ensureFrame();
            drawAll();
          },
        ),
        field(PY_ICONS.search, q, h("button", { class: "send-btn", onclick: () => void submit() }, svg(ICONS.arrowUp, 10))),
        mode === "watch"
          ? h(
              "div",
              { class: "yt-tools" },
              iconBtn(PY_ICONS.expand, "전체화면", () => void fullscreen(), "ghost"),
              iconBtn(ICONS.house, "유튜브 홈", () => goWatch("https://www.youtube.com/"), "ghost"),
              iconBtn(PY_ICONS.external, "새 탭에서 보기", () => void chrome.tabs.create({ url: frameUrl() }), "ghost"),
            )
          : "",
      );
      q.placeholder =
        mode === "watch"
          ? "유튜브에서 검색 · 링크를 붙여 넣어도 돼요"
          : mode === "search"
            ? "유튜브 검색 · 목록으로 보기"
            : mode === "account"
              ? "이 목록에서 찾기"
              : mode === "fav"
                ? "즐겨찾기에서 찾기"
                : "본 영상에서 찾기";
      body.classList.toggle("watching", mode === "watch");
    }
    function drawAll() {
      drawTop();
      fill();
      drawNow();
    }
    function setNote(t2) {
      note = t2;
      status.textContent = t2;
      status.classList.toggle("on", !!t2);
    }
    async function submit() {
      const text2 = q.value.trim();
      if (mode === "watch") {
        if (!text2) return q.focus();
        const vid = videoIdFrom(text2);
        goWatch(vid ? watchUrl(vid) : `https://www.youtube.com/results?search_query=${encodeURIComponent(text2)}`);
        q.value = "";
        ctx.sound(vid ? "send" : "search");
        return;
      }
      if (mode !== "search") return fill();
      ctx.sound("search");
      if (!text2) return q.focus();
      const id = videoIdFrom(text2);
      if (id) return void play({ id, title: "", channel: "" });
      lastQuery = text2;
      busy = "searching";
      setNote("찾는 중…");
      try {
        found = await searchYouTube(text2, 30);
        setNote(found.length ? `${found.length}개 · 누르면 듣던 유튜브 탭에서 바로 틀어요` : "못 찾았어요");
        ctx.react(found.length ? "finished" : "question");
      } catch (err) {
        found = [];
        setNote(err.message);
        ctx.react("error");
      }
      busy = null;
      fill();
    }
    const OUR_HOME = "https://www.youtube.com/";
    let active = false;
    let lastFrameUrl = OUR_HOME;
    // 유튜브가 이 안에서 안 열리면 (로그인 확인 · 동의 페이지 등으로 넘어가 '연결 거부') 회색 슬픈 얼굴만 남는다.
    // 유튜브 속 스크립트가 10초 안에 한 번도 말을 안 걸면 → 안내 + 다시 시도 / 새 탭에서 열기
    let ytAlive = false;
    let ytWatch = 0;
    // 원인 (배경에서 본 마지막 기록) — 이 글을 그대로 복사해서 알려 주면 고치기 쉽다
    const ytWhy = h("code", { class: "yt-why", title: "눌러서 복사" });
    ytWhy.addEventListener(
      "click",
      () =>
        void navigator.clipboard.writeText(ytWhy.textContent || "").then(
          () => ctx.sound("tick"),
          () => {},
        ),
    );
    async function showWhy() {
      try {
        const { frameDiag = [] } = await chrome.storage.session.get("frameDiag");
        const rows = frameDiag
          .filter((d) => Date.now() - d.at < 6e4)
          .slice(-5)
          .map((d) => {
            const host = (() => {
              try {
                const u = new URL(d.url);
                return u.host + u.pathname.slice(0, 30);
              } catch {
                return d.url;
              }
            })();
            if (d.k === "error") return `✗ ${host} · ${d.error}`;
            if (d.k === "headers") return `${d.status} ${host}`;
            return `✓ ${d.status} ${host}`;
          });
        let rules = "";
        try {
          const rs = await chrome.declarativeNetRequest.getSessionRules();
          const yt = rs.filter((r) => (r.condition.requestDomains ?? []).includes("youtube.com")).map((r) => r.id);
          rules = `허용 규칙: ${yt.length ? yt.join(",") + " ✓" : "없음 ✗"}`;
          const hit = await chrome.declarativeNetRequest.getMatchedRules?.({ minTimeStamp: Date.now() - 6e4 }).catch(() => null);
          if (hit) rules += ` · 적용됨: ${hit.rulesMatchedInfo.length ? [...new Set(hit.rulesMatchedInfo.map((x) => x.rule.ruleId))].join(",") : "없음"}`;
          const dyn = await chrome.declarativeNetRequest.getDynamicRules().catch(() => []);
          if (dyn.length) rules += ` · 남은 옛 규칙 ${dyn.length}개`;
        } catch {
          rules = "허용 규칙: 확인 못 함";
        }
        rules += ` · Chromium ${(navigator.userAgent.match(/Chrome\/([\d.]+)/) ?? [])[1] ?? "?"}`;
        ytWhy.textContent = [rules, ...(rows.length ? rows : ["네트워크 기록 없음 — 사이트의 서비스 워커가 대신 열었거나, 다른 확장 프로그램이 막았어요"])].join("\n");
      } catch {
        ytWhy.textContent = "";
      }
    }
    const ytFail = h(
      "div",
      { class: "yt-fail" },
      h("b", { text: "유튜브가 여기서 안 열렸어요" }),
      h("span", { text: "유튜브가 이 창 안에 띄우는 걸 거절했어요. 로그인이 풀렸거나 확인 페이지로 넘어간 경우가 많아요." }),
      ytWhy,
      h(
        "div",
        { class: "yt-fail-acts" },
        h("button", { class: "pill", text: "↻ 다시 시도", onclick: () => void retryFrame() }),
        h("button", { class: "pill", text: "새 탭에서 열기", onclick: () => void chrome.tabs.create({ url: lastFrameUrl }) }),
        h("button", {
          class: "pill",
          text: "유튜브 로그인",
          onclick: () => void chrome.tabs.create({ url: "https://accounts.google.com/ServiceLogin?service=youtube&continue=https://www.youtube.com/" }),
        }),
      ),
    );
    let autoFixed = false;
    /** 깔려 버린 서비스 워커를 치우고 다시 띄운다 */
    async function retryFrame() {
      if (!frame) return;
      ytFail.classList.remove("on");
      await chrome.runtime.sendMessage({ type: "clearFrameSW" }).catch(() => null);
      frame.src = "about:blank";
      window.setTimeout(() => {
        if (!frame) return;
        frame.src = lastFrameUrl;
        watchFrame();
      }, 120);
    }
    function watchFrame() {
      frameDiagOn();
      ytAlive = false;
      window.clearTimeout(ytWatch);
      ytWatch = window.setTimeout(() => {
        if (ytAlive || !frame) return;
        // 처음 한 번은 조용히 고쳐 보고 다시 띄운다
        if (!autoFixed) {
          autoFixed = true;
          void retryFrame();
          return;
        }
        ytFail.classList.add("on");
        void showWhy();
      }, 6e3);
    }
    function ensureFrame(url = lastFrameUrl) {
      if (frame) return frame;
      frameDiagOn();
      frame = h("iframe", { class: "yt-frame", allow: "autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write", title: "YouTube" });
      stage.append(frame, ytFail);
      const f = frame;
      // 허용 규칙이 걸린 다음에 연다
      void Promise.race([frameTabReady, new Promise((r) => window.setTimeout(r, 1500))]).then(() => {
        if (frame === f && !f.getAttribute("src")) f.src = lastFrameUrl || url;
      });
      watchFrame();
      return frame;
    }
    function frameUrl() {
      return st?.tabId === -1 && st.url ? st.url : lastFrameUrl;
    }
    function goWatch(url) {
      lastFrameUrl = url;
      if (mode !== "watch") {
        mode = "watch";
        drawAll();
      }
      const f = ensureFrame(url);
      if (f.getAttribute("src") && f.src !== url) {
        f.src = url;
        watchFrame();
      }
      ctx.go("youtube");
    }
    function openUrl(url) {
      if (ctx.settings.ytWhere === "panel") goWatch(url);
      else void send({ type: "ytOpen", url });
    }
    const toFrame = (m) => frame?.contentWindow?.postMessage(m, "https://www.youtube.com");
    /** 섬 창 안 유튜브의 상태만 따로 (다른 크롬 탭의 유튜브 상태와 섞이지 않게) */
    let frameSt = null;
    // 🏠 홈 화면이 섬에서 틀던 영상을 빌려 가서 보여 준다 (창을 그대로 옮겨서 끊기지 않음)
    ctx.ytDock = {
      frame: () => frame,
      state: () => (frame ? frameSt : null),
      fill: (on) => toFrame({ isleYT: "fill", on }),
      cmd: (action) => toFrame({ isleYT: "cmd", action }),
      reclaim() {
        if (!frame || frame.parentNode === stage) return;
        if (!moveKeep(stage, frame, stage.firstChild)) stage.prepend(frame);
        if (!document.fullscreenElement) toFrame({ isleYT: "fill", on: false });
      },
    };
    window.addEventListener("message", (e) => {
      if (!frame || e.source !== frame.contentWindow) return;
      const m = e.data;
      if (m?.isleYT && !ytAlive) {
        ytAlive = true;
        window.clearTimeout(ytWatch);
        ytFail.classList.remove("on");
      }
      if (m?.isleYT !== "state" || !m.state) return;
      const was = st?.id;
      st = { ...m.state, tabId: -1 };
      npAt = Date.now();
      frameSt = st;
      lastFrameUrl = m.state.url || lastFrameUrl;
      tellMedia();
      if (mode !== "watch") drawNow();
      if (was !== st.id) ctx.relayout();
    });
    // 🎧 섬 브라우저: 여기서 틀고 있는 곡을 '섬 뮤직'에도 보여 주고, 섬 뮤직에서 조작할 수 있게 알린다
    let npAt = 0, npSent = "";
    let npCore = "", npLast = 0, npT = 0;
    const npLog = () => {
      const has = !!st?.id && st.tabId === -1 && !!frame;
      const t = has ? (st.time || 0) + (st.paused ? 0 : (Date.now() - npAt) / 1e3) : 0;
      const msg = has ? JSON.stringify({ id: st.id, title: st.title || "", channel: st.channel || "", paused: !!st.paused, t, d: st.duration || 0 }) : "";
      if (!msg && !npSent) return;
      const core = has ? st.id + "|" + !!st.paused + "|" + (st.duration || 0) : "";
      const exp = npT + (st && !st.paused ? (Date.now() - npLast) / 1e3 : 0);
      if (core === npCore && Date.now() - npLast < 4000 && Math.abs(t - exp) < 1.5) return;
      npCore = core; npLast = Date.now(); npT = t; npSent = msg;
      console.log("\u0001ISLE_NP\u0001" + msg);
    };
    window.setInterval(npLog, 1000);
    window.__isleNp = {
      cmd: (action) => toFrame({ isleYT: "cmd", action }),
      seek: (time) => toFrame({ isleYT: "seek", time }),
      stop: () => { toFrame({ isleYT: "cmd", action: "pause" }); },
    };
    let hostPort = null;
    function tellMedia() {
      const has = !!st?.id && st.tabId === -1;
      const playing = has && !st.paused;
      if (ctx.mode === "island" && window.parent !== window) window.parent.postMessage({ isle: "media", has, playing }, "*");
      try {
        if (!hostPort) {
          hostPort = chrome.runtime.connect({ name: "yt-host" });
          hostPort.onDisconnect.addListener(() => {
            hostPort = null;
          });
        }
        hostPort.postMessage({ url: st?.url ?? "", time: st?.time ?? 0, playing, windowId: myWindow, island: ctx.mode === "island" });
      } catch {
        hostPort = null;
      }
    }
    let myWindow;
    void chrome.windows
      .getCurrent()
      .then((w) => {
        myWindow = w.id;
      })
      .catch(() => {});
    window.addEventListener("message", (e) => {
      if (e.source !== window.parent || e.data?.isle !== "yt-resume") return;
      void chrome.storage.session
        .get("ytResume")
        .then(async ({ ytResume }) => {
          if (!ytResume || Date.now() - ytResume.at > 6e4) return;
          await chrome.storage.session.remove("ytResume");
          goWatch(ytResume.url);
        })
        .catch(() => {});
    });
    const withTime = (url, time) => {
      try {
        const u = new URL(url);
        if (time >= 2) u.searchParams.set("t", `${Math.floor(time)}s`);
        return u.toString();
      } catch {
        return url;
      }
    };
    function release() {
      frame?.remove();
      frame = null;
      frameSt = null;
      window.clearTimeout(ytWatch);
      ytFail.classList.remove("on");
      ytFail.remove();
      st = null;
      lastFrameUrl = OUR_HOME;
      tellMedia();
      drawNow();
    }
    async function fullscreen() {
      if (!frame) return;
      ctx.sound("pop");
      if (ctx.mode === "island" && document.fullscreenEnabled) {
        try {
          await stage.requestFullscreen();
          toFrame({ isleYT: "fill", on: true });
          frame.focus();
          return;
        } catch {}
      }
      const url = withTime(st?.url || frameUrl(), st?.time ?? 0);
      const r = await send({ type: "ytFullscreen", url, back: ctx.mode, windowId: myWindow }).catch(() => null);
      if (r?.ok) release();
    }
    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement) toFrame({ isleYT: "fill", on: false });
    });
    async function takeOver() {
      for (const playing of [true, false]) {
        const got = await chrome.runtime.sendMessage({ type: "yt-take", playing }).catch(() => null);
        if (got?.url) {
          goWatch(withTime(got.url, got.time ?? 0));
          return true;
        }
      }
      return false;
    }
    chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
      if (msg?.type !== "yt-take") return false;
      if (!frame || !st?.id || st.tabId !== -1 || (msg.playing && st.paused)) return false;
      reply({ url: st.url, time: st.time });
      release();
      return false;
    });
    chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
      if (msg?.type === "yt-frame-open" && ctx.mode === "panel") {
        goWatch(msg.url);
        reply({ shown: true });
      } else if (msg?.type === "yt-frame-state" && frame && st?.tabId === -1) {
        const { tabId: _t, ...rest } = st;
        reply(rest);
      } else if (msg?.type === "yt-frame-seek" && frame && st?.tabId === -1) {
        toFrame({
          isleYT: "seek",
          time: msg.time,
        });
        reply({
          ok: true,
        });
      } else if (msg?.type === "yt-frame-lyrics" && frame && st?.tabId === -1) {
        const rid = "ly" + Date.now() + Math.random().toString(36).slice(2, 6);
        let timer = 0;
        const onMsg = (e) => {
          if (e.source !== frame?.contentWindow || e.data?.isleYT !== "lyrics" || e.data.rid !== rid) return;
          window.removeEventListener("message", onMsg);
          window.clearTimeout(timer);
          reply(e.data.result);
        };
        window.addEventListener("message", onMsg);
        timer = window.setTimeout(() => {
          window.removeEventListener("message", onMsg);
          reply({ ok: false, reason: "timeout", lines: [], dbg: "섬 화면에서 응답이 없어요 (섬을 새로고침해 주세요)" });
        }, 15e3);
        toFrame({
          isleYT: "lyrics",
          rid: rid,
          id: msg.id,
          lang: msg.lang || "",
        });
        return true;
      } else if (msg?.type === "yt-frame-cmd" && frame && st?.tabId === -1) {
        toFrame({ isleYT: "cmd", action: msg.action });
        reply({ ok: true });
      }
    });
    const takeAsk = async () => {
      if (ctx.mode !== "panel") return;
      const { ytAsk } = await chrome.storage.session.get("ytAsk").catch(() => ({ ytAsk: null }));
      if (ytAsk && Date.now() - ytAsk.at < 6e4) {
        await chrome.storage.session.remove("ytAsk");
        goWatch(ytAsk.url);
      }
    };
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area === "session" && ch.ytAsk?.newValue) void takeAsk();
    });
    window.setTimeout(() => void takeAsk(), 300);
    async function loadAccount(fresh = false) {
      if (!ctx.settings.ytAccount) return;
      busy = "searching";
      try {
        acct = await send({ type: "ytAccount", fresh });
      } catch {
        acct = { loggedIn: false };
      }
      busy = null;
      if (acct.loggedIn) {
        if (!myPlaylists.length || fresh)
          void send({ type: "ytList", kind: "playlists" }).then((r) => {
            myPlaylists = r.playlists ?? [];
          });
        await loadList(fresh);
      } else {
        list = null;
      }
      drawTop();
      if (mode === "account") fill();
    }
    async function loadList(fresh = false) {
      busy = "searching";
      if (mode === "account") fill();
      try {
        list = openList ? await send({ type: "ytList", kind: "playlist", id: openList.id, fresh }) : await send({ type: "ytList", kind: sub, fresh });
        if (!openList && sub === "playlists") myPlaylists = list.playlists ?? [];
        if (list && !list.loggedIn) acct = { loggedIn: false };
      } catch (err) {
        list = { loggedIn: true, title: "", videos: [] };
        setNote(`못 읽었어요: ${err.message}`);
      }
      busy = null;
      if (mode === "account") fill();
    }
    async function edit(e, ask) {
      if (ask && !(await ctx.approve({ ...ask, note: "유튜브 계정에 바로 반영돼요" }))) return false;
      busy = "working";
      setNote("유튜브에 반영하는 중…");
      const r = await send({ type: "ytEdit", edit: e }).catch((err) => ({ ok: false, error: String(err), text: "" }));
      busy = null;
      setNote(r.ok ? (r.text ?? "됐어요") : `안 됐어요 · ${r.error ?? ""}`);
      ctx.sound(!r.ok ? "error" : e.action === "like" ? "rate" : "finish");
      ctx.react(r.ok ? "finished" : "error", r.ok && e.action === "like" ? "love" : void 0);
      return r.ok;
    }
    function fill() {
      clear(rows);
      clear(subRow);
      if (mode === "watch") {
        if (active) ensureFrame();
        ctx.relayout();
        return;
      }
      const text2 = q.value.trim().toLowerCase();
      const match = (v) => !text2 || v.title.toLowerCase().includes(text2) || (v.channel ?? "").toLowerCase().includes(text2);
      if (mode === "search") {
        if (!found.length)
          rows.append(
            empty(
              "무엇을 볼까요?",
              "검색하면 목록이 나오고, 누르면 듣던 유튜브 탭에서 바로 틀어요.",
              h(
                "div",
                { class: "chips" },
                ...["로파이", "잔잔한 피아노", "아이유", "뉴스 라이브"].map((s) =>
                  chip(s, () => {
                    q.value = s;
                    void submit();
                  }),
                ),
              ),
            ),
          );
        for (const v of found) rows.append(row(v, { list: found }));
        if (lastQuery && mode === "search") q.value = q.value || lastQuery;
      } else if (mode === "account") {
        fillAccount(match);
      } else if (mode === "fav") {
        void Favorites.all().then((all) => {
          if (mode !== "fav") return;
          clear(rows);
          clear(subRow);
          const folders = [...new Set(all.map((v) => v.folder || "기본"))];
          if (folder && !folders.includes(folder)) folder = null;
          const shown = all.filter((v) => (!folder || (v.folder || "기본") === folder) && match(v));
          if (folders.length > 1)
            for (const f of [null, ...folders])
              subRow.append(
                chip(
                  f ?? "전체",
                  () => {
                    folder = f;
                    fill();
                  },
                  { on: f === folder },
                ),
              );
          if (shown.length > 1) subRow.append(playAll(() => playQueue(shown)));
          if (!all.length) rows.append(empty("즐겨찾기가 비어 있어요", "♡ 를 누르거나, 유튜브 링크를 우클릭 → 즐겨찾기에 넣기."));
          for (const v of shown) rows.append(row(v, { list: shown, fav: true }));
        });
      } else {
        void History.all().then((all) => {
          if (mode !== "hist") return;
          clear(rows);
          clear(subRow);
          const shown = all.filter(match);
          subRow.append(
            chip("30일 지난 것 지우기", async () => {
              await History.clear(30);
              fill();
            }),
            chip("전체 지우기", async () => {
              if (!(await ctx.approve({ title: "여기 남은 유튜브 기록을 다 지울게요", command: `기록 지우기 · ${all.length}개`, note: "이 확장에 남은 목록만 지워요 (유튜브 계정 기록은 그대로)" })))
                return;
              await History.clear();
              fill();
            }),
          );
          if (!all.length) rows.append(empty("아직 본 영상이 없어요", "유튜브에서 본 영상이 여기 자동으로 남아요."));
          for (const v of shown) rows.append(row(v, { list: shown, hist: true }));
        });
      }
      ctx.relayout();
    }
    function fillAccount(match) {
      if (!ctx.settings.ytAccount) {
        rows.append(
          empty(
            "유튜브 계정 쓰기가 꺼져 있어요",
            "켜면 섬 브라우저에 로그인된 유튜브 계정의 재생목록·좋아요·나중에 볼 동영상을 여기서 다뤄요.",
            h(
              "button",
              {
                class: "btn primary",
                onclick: async () => {
                  await ctx.saveSettings({ ytAccount: true });
                  void loadAccount(true);
                },
              },
              h("span", { text: "켜기" }),
            ),
          ),
        );
        return;
      }
      if (!acct) {
        rows.append(h("div", { class: "hint pad", text: "계정 확인 중…" }));
        return;
      }
      if (!acct.loggedIn) {
        rows.append(
          empty(
            "유튜브 계정 연결",
            "API·비밀번호 없이, 섬 브라우저에서 유튜브에 로그인만 해 두면 바로 연결돼요. 로그인하고 돌아오면 자동으로 이어져요.",
            h(
              "div",
              { class: "line" },
              h(
                "button",
                {
                  class: "btn primary",
                  onclick: () => {
                    void chrome.tabs.create({ url: "https://accounts.google.com/ServiceLogin?service=youtube&continue=https%3A%2F%2Fwww.youtube.com%2F" });
                    ctx.sound("open");
                    waitLogin();
                  },
                },
                svg(ICON.user, 11, 1.8),
                h("span", { text: "유튜브 로그인" }),
              ),
              h("button", { class: "btn secondary", onclick: () => void loadAccount(true) }, h("span", { text: "다시 확인" })),
            ),
          ),
        );
        return;
      }
      const who = h(
        "div",
        { class: "acct" },
        acct.avatar ? h("img", { class: "avatar", src: acct.avatar, alt: "" }) : h("span", { class: "avatar" }, svg(ICON.user, 10, 1.8)),
        h("b", { text: acct.name ?? "내 유튜브" }),
        acct.handle ? h("span", { text: acct.handle }) : null,
      );
      subRow.append(who);
      for (const [k, label] of SUBS)
        subRow.append(
          chip(
            label,
            () => {
              sub = k;
              openList = null;
              saving = null;
              ctx.sound("tick");
              void loadList();
            },
            { on: !openList && sub === k },
          ),
        );
      subRow.append(iconBtn(ICON.refresh, "새로 읽기", () => void loadList(true), "ghost", 1.8));
      if (busy === "searching" && !list) {
        rows.append(h("div", { class: "hint pad", text: "불러오는 중…" }));
        return;
      }
      if (!list) return;
      if (openList) {
        const pl = openList;
        rows.append(
          h(
            "div",
            { class: "sec-title" },
            h(
              "button",
              {
                class: "link-btn back",
                onclick: () => {
                  openList = null;
                  void loadList();
                },
              },
              svg(ICON.back, 10, 2),
              h("span", { text: "재생목록" }),
            ),
            h("b", { text: list.title || pl.title }),
            h("span", { text: `${list.videos?.length ?? 0}개` }),
            h("div", { class: "grow" }),
            list.videos?.length ? playAll(() => openUrl(playlistPlayUrl(pl.id, list?.videos?.[0]?.id))) : null,
          ),
        );
      }
      if (list.playlists) {
        const shown = list.playlists.filter((p) => match(p));
        if (!list.playlists.length) rows.append(empty("재생목록이 없어요", "영상 옆 '저장' 으로 새 재생목록을 만들 수 있어요."));
        for (const p of shown) rows.append(playlistRow(p));
        return;
      }
      const vids = (list.videos ?? []).filter(match);
      const listId = openList?.id ?? LIST_ID[sub];
      if (!openList && vids.length > 1) {
        rows.append(
          h(
            "div",
            { class: "sec-title" },
            h("b", { text: list.title }),
            h("span", { text: `${list.videos?.length ?? 0}개` }),
            h("div", { class: "grow" }),
            playAll(() => (listId ? openUrl(playlistPlayUrl(listId, vids[0].id)) : playQueue(vids))),
          ),
        );
      }
      if (!vids.length) rows.append(empty("비어 있어요", sub === "later" ? "영상 옆 ⏱ 를 누르면 나중에 볼 동영상에 들어가요." : "유튜브에서 쌓이면 여기 보여요."));
      for (const v of vids) rows.append(row(v, { list: vids, listId, kind: openList ? "playlist" : sub, playlistId: openList?.id }));
    }
    let loginTimer = null;
    function waitLogin() {
      if (loginTimer != null) window.clearInterval(loginTimer);
      let n = 0;
      loginTimer = window.setInterval(async () => {
        if (++n > 100) return window.clearInterval(loginTimer);
        const a = await send({ type: "ytAccount", fresh: true }).catch(() => null);
        if (a?.loggedIn) {
          window.clearInterval(loginTimer);
          acct = a;
          ctx.sound("greet");
          ctx.react("finished", "love");
          setNote(`연결됐어요 · ${a.name ?? "내 유튜브"}`);
          void loadAccount();
        }
      }, 3e3);
    }
    function inlineAsk(placeholder, initial, done, label) {
      const wrap = h("span", { class: "inline-ask" });
      const open = () => {
        const i = input(placeholder, initial);
        i.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && !e.isComposing && i.value.trim()) done(i.value.trim());
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            wrap.replaceChildren(btn);
          }
        });
        wrap.replaceChildren(
          h(
            "span",
            { class: "field mini" },
            i,
            h(
              "button",
              {
                class: "send-btn",
                onclick: (e) => {
                  e.stopPropagation();
                  if (i.value.trim()) done(i.value.trim());
                },
              },
              svg(ICONS.check, 9, 3),
            ),
          ),
        );
        window.setTimeout(() => i.focus(), 10);
      };
      const btn = chip(label, open, { icon: ICONS.plus });
      wrap.append(btn);
      return wrap;
    }
    function playAll(on) {
      return h("button", { class: "btn secondary sm", onclick: on }, svg(PY_ICONS.play, 9), h("span", { text: "전체 재생" }));
    }
    function playlistRow(p) {
      const thumb = h("div", { class: "thumb pl" });
      if (p.thumb) thumb.style.backgroundImage = `url("${p.thumb}")`;
      thumb.append(h("span", { text: (p.count ?? "").replace(/동영상\s*/, "") || "목록" }));
      const acts = h(
        "div",
        { class: "acts" },
        h(
          "button",
          {
            title: "처음부터 재생",
            onclick: (e) => {
              e.stopPropagation();
              openUrl(playlistPlayUrl(p.id));
              ctx.sound("blip");
            },
          },
          svg(PY_ICONS.play, 9),
        ),
        p.mine
          ? h(
              "button",
              {
                class: "warn",
                title: "재생목록 지우기",
                onclick: async (e) => {
                  e.stopPropagation();
                  if (await edit({ action: "deletePlaylist", playlistId: p.id }, { title: "유튜브 재생목록을 지울게요", command: `재생목록 삭제 · ${p.title}` })) void loadList(true);
                },
              },
              svg(PY_ICONS.trash, 9),
            )
          : null,
      );
      return h(
        "button",
        {
          class: "row-item",
          title: p.title,
          onclick: () => {
            openList = p;
            saving = null;
            void loadList();
          },
        },
        thumb,
        h("div", { class: "txt" }, h("div", { class: "t", text: p.title }), h("div", { class: "m", text: [p.count, p.mine ? "내 재생목록" : ""].filter(Boolean).join(" · ") })),
        acts,
      );
    }
    function row(v, o) {
      const thumb = h("div", { class: "thumb" });
      thumb.style.backgroundImage = `url("${v.thumb || thumbOf(v.id)}")`;
      if (v.duration) thumb.append(h("span", { text: v.duration }));
      const on = st?.id === v.id;
      const isFav = favIds.has(v.id);
      const logged = !!acct?.loggedIn && ctx.settings.ytAccount;
      const meta = [v.channel, v.views, o.fav && v.folder && v.folder !== "기본" ? `📁 ${v.folder}` : "", o.hist && v.at ? ago(v.at) : ""].filter(Boolean).join(" · ");
      const stop = (fn) => (e) => {
        e.stopPropagation();
        fn();
      };
      const acts = h("div", { class: "acts" });
      acts.append(
        h(
          "button",
          {
            class: isFav ? "on" : "",
            title: isFav ? "즐겨찾기에서 빼기" : "즐겨찾기 (이 컴퓨터)",
            onclick: stop(async () => {
              if (isFav) await Favorites.remove(v.id);
              else {
                await Favorites.add(v, o.fav ? (folder ?? "기본") : "기본");
                ctx.react("finished", "love");
                ctx.sound("love");
              }
              favIds = new Set((await Favorites.all()).map((x) => x.id));
              fill();
            }),
          },
          svg(PY_ICONS.heart, 9),
        ),
      );
      if (logged && o.kind !== "later")
        acts.append(h("button", { title: "나중에 볼 동영상에 넣기 (유튜브 계정)", onclick: stop(() => void edit({ action: "addLater", videoId: v.id })) }, svg(ICON.later, 10, 2)));
      if (logged)
        acts.append(
          h(
            "button",
            {
              class: saving === v.id ? "on" : "",
              title: "재생목록에 저장 (유튜브 계정)",
              onclick: stop(() => {
                saving = saving === v.id ? null : v.id;
                fill();
              }),
            },
            svg(ICON.saveTo, 10, 2),
          ),
        );
      if (o.fav)
        acts.append(
          h(
            "button",
            {
              class: moving === v.id ? "on" : "",
              title: "폴더 옮기기",
              onclick: stop(() => {
                moving = moving === v.id ? null : v.id;
                fill();
              }),
            },
            svg(PY_ICONS.folder, 9),
          ),
        );
      if (o.hist)
        acts.append(
          h(
            "button",
            {
              title: "기록에서 지우기",
              onclick: stop(async () => {
                await History.remove(v.id);
                fill();
              }),
            },
            svg(ICONS.xmark, 8),
          ),
        );
      const removeLabel = o.kind === "later" ? "나중에 볼 동영상에서 빼기" : o.kind === "liked" ? "좋아요 취소" : o.kind === "playlist" ? "재생목록에서 빼기" : "";
      if (logged && removeLabel) {
        acts.append(
          h(
            "button",
            {
              class: "warn",
              title: removeLabel,
              onclick: stop(async () => {
                const e =
                  o.kind === "later"
                    ? { action: "removeLater", videoId: v.id }
                    : o.kind === "liked"
                      ? { action: "unlike", videoId: v.id }
                      : { action: "removeFrom", videoId: v.id, playlistId: o.playlistId, setVideoId: v.setVideoId };
                if (await edit(e, { title: `${removeLabel} 할게요`, command: `${removeLabel} · ${v.title}` })) {
                  if (list?.videos) list.videos = list.videos.filter((x) => x.id !== v.id);
                  fill();
                }
              }),
            },
            svg(o.kind === "liked" ? ICONS.xmark : PY_ICONS.trash, 9),
          ),
        );
      }
      const r = h(
        "button",
        {
          class: on ? "row-item on" : "row-item",
          style: `--accent:${RED}`,
          title: v.title,
          onclick: () => {
            if (o.listId) {
              openUrl(playlistPlayUrl(o.listId, v.id));
              afterPlay(v);
            } else if (o.fav || o.hist) playQueue(o.list, v);
            else void play(v);
          },
        },
        thumb,
        h("div", { class: "txt" }, h("div", { class: "t", text: v.title || v.id }), h("div", { class: "m", text: meta })),
        acts,
      );
      if (moving === v.id) {
        const folders = h("div", { class: "chips save-to" }, h("span", { class: "hint", text: "폴더" }));
        void Favorites.all().then((all) => {
          for (const f of [...new Set(all.map((x) => x.folder || "기본"))]) {
            folders.insertBefore(
              chip(
                f,
                async () => {
                  await Favorites.move(v.id, f);
                  moving = null;
                  fill();
                },
                { on: (v.folder || "기본") === f },
              ),
              folders.lastChild,
            );
          }
        });
        folders.append(
          inlineAsk(
            "새 폴더 이름",
            "",
            async (f) => {
              await Favorites.move(v.id, f);
              moving = null;
              fill();
            },
            "새 폴더",
          ),
        );
        return h("div", { class: "row-wrap" }, r, folders);
      }
      if (saving !== v.id) return r;
      const where = h(
        "div",
        { class: "chips save-to" },
        chip(
          "나중에 볼 동영상",
          () =>
            void edit({ action: "addLater", videoId: v.id }).then(() => {
              saving = null;
              fill();
            }),
          { icon: void 0 },
        ),
      );
      for (const p of myPlaylists.slice(0, 20))
        where.append(
          chip(
            p.title,
            () =>
              void edit({ action: "addTo", videoId: v.id, playlistId: p.id }).then(() => {
                saving = null;
                fill();
              }),
          ),
        );
      where.append(
        inlineAsk(
          "새 재생목록 이름 (비공개)",
          "",
          async (name) => {
            if (await edit({ action: "create", title: name, videoId: v.id })) {
              saving = null;
              myPlaylists = (await send({ type: "ytList", kind: "playlists", fresh: true })).playlists ?? myPlaylists;
              fill();
            }
          },
          "새 재생목록",
        ),
      );
      return h("div", { class: "row-wrap" }, r, where);
    }
    async function play(v) {
      ctx.sound("blip");
      if (ctx.settings.ytWhere === "panel") goWatch(watchUrl(v.id));
      else await send({ type: "ytPlay", video: v });
      afterPlay(v);
    }
    function playQueue(listV, from) {
      ctx.sound("blip");
      const i = from
        ? Math.max(
            0,
            listV.findIndex((x) => x.id === from.id),
          )
        : 0;
      const ids = [...listV.slice(i), ...listV.slice(0, i)].map((x) => x.id);
      if (ctx.settings.ytWhere === "panel") {
        goWatch(queueUrl(ids));
        afterPlay(from ?? listV[0]);
      } else void send({ type: "ytPlay", ids }).then(() => afterPlay(from ?? listV[0]));
    }
    function afterPlay(v) {
      ctx.react("finished");
      if (v?.title) setNote(`♪ ${v.title}`);
      window.setTimeout(() => void tick(), 1600);
    }
    function drawNow() {
      clear(now2);
      now2.classList.toggle("on", !!st);
      status.classList.toggle("on", !st && !!note);
      if (!st) return;
      const s = st;
      const pct = s.duration ? (s.time / s.duration) * 100 : 0;
      const bar = h("div", { class: "seek", title: "눌러서 이동" }, h("i", { style: `width:${pct}%` }));
      bar.addEventListener("click", (e) => {
        if (!s.duration) return;
        const r = bar.getBoundingClientRect();
        const time = ((e.clientX - r.left) / r.width) * s.duration;
        if (s.tabId === -1) toFrame({ isleYT: "seek", time });
        else
          void chrome.tabs
            .sendMessage(s.tabId, { type: "yt-seek", time })
            .then(() => void tick())
            .catch(() => {});
      });
      const act = (a) => () => {
        ctx.sound("blip");
        void send({ type: "yt", action: a }).then(() => window.setTimeout(() => void tick(), 250));
      };
      const isFav = favIds.has(s.id);
      const logged = !!acct?.loggedIn && ctx.settings.ytAccount;
      const th = h("div", { class: "np-thumb" });
      th.style.backgroundImage = `url("${thumbOf(s.id)}")`;
      now2.append(
        bar,
        h(
          "div",
          { class: "np" },
          th,
          h("div", { class: "txt" }, h("div", { class: "t", text: s.title }), h("div", { class: "m", text: `${s.channel} · ${clock(s.time)} / ${clock(s.duration)}` })),
          h(
            "div",
            { class: "np-ctl" },
            iconBtn(PY_ICONS.prev, "이전", act("prev")),
            iconBtn(s.paused ? PY_ICONS.play : PY_ICONS.pause, s.paused ? "재생" : "일시정지", act("toggle"), "big"),
            iconBtn(PY_ICONS.next, "다음", act("next")),
            iconBtn(
              PY_ICONS.heart,
              isFav ? "즐겨찾기에서 빼기" : "즐겨찾기",
              async () => {
                if (isFav) await Favorites.remove(s.id);
                else {
                  await Favorites.add({ id: s.id, title: s.title, channel: s.channel });
                  ctx.react("finished", "love");
                  ctx.sound("love");
                }
                favIds = new Set((await Favorites.all()).map((x) => x.id));
                drawNow();
              },
              isFav ? "on" : "",
            ),
            logged ? iconBtn(ICON.thumbUp, "좋아요 (유튜브 계정)", () => void edit({ action: "like", videoId: s.id }), "", 1.8) : null,
            logged ? iconBtn(ICON.later, "나중에 볼 동영상에 넣기", () => void edit({ action: "addLater", videoId: s.id }), "", 1.8) : null,
            iconBtn(
              ICONS.arrowUpRight,
              "유튜브 탭으로",
              () =>
                void chrome.tabs.update(s.tabId, { active: true }).then((t2) => {
                  if (t2?.windowId != null) void chrome.windows.update(t2.windowId, { focused: true });
                }),
            ),
          ),
        ),
      );
    }
    let stAt = 0;
    async function tick(fromTimer = false) {
      if (fromTimer && (!active || (!(st && !st.paused) && Date.now() - stAt < 6e3))) return;
      stAt = Date.now();
      try {
        st = (await send({ type: "ytState" })) ?? null;
      } catch {
        st = null;
      }
      drawNow();
      rows.querySelectorAll(".row-item.on").forEach((x) => x.classList.remove("on"));
    }
    drawAll();
    return {
      id: "youtube",
      el,
      height: () => (mode === "watch" ? 500 : 300),
      wash: () => RED,
      // 영상 볼 때는 섬가 위 줄 왼쪽에 작게 앉아서 영상이 가로를 다 써요
      bot: () => (mode === "watch" ? { x: 25, y: 27, d: 30 } : { x: 34, y: 60, d: 40 }),
      panelBot: () => (mode === "watch" ? { x: 25, y: 24, d: 30 } : { x: 34, y: 30, d: 36 }),
      state: () => busy ?? (st && !st.paused ? "working" : "idle"),
      enter() {
        active = true;
        ctx.ytDock?.reclaim();
        if (mode === "watch" && !frame)
          void takeOver().then((took) => {
            if (!took && active && !frame) ensureFrame();
          });
        else if (mode === "watch") ensureFrame();
        card.style.setProperty("--wash", "rgba(255,59,48,0.32)");
        void Favorites.all().then((f) => {
          favIds = new Set(f.map((x) => x.id));
          fill();
        });
        if (!acct && ctx.settings.ytAccount) void loadAccount();
        void tick();
        window.setTimeout(() => q.focus(), 40);
      },
      leave() {
        active = false;
      },
      refresh(what) {
        if (what === "tick") void tick(true);
        else if (what === "youtube" || what === "all") void tick();
        if (what === "all" && ctx.settings.ytAccount)
          void send({ type: "ytAccount" })
            .then((a) => {
              acct = a;
              drawTop();
            })
            .catch(() => {});
        if (what === "store" && (mode === "fav" || mode === "hist")) fill();
      },
    };
  }

  // src/app/views/files.ts
  var GREEN = "#22C55E";
  var MODE_LABEL = { type: "종류별", site: "사이트별", date: "월별", type_date: "종류 → 월", off: "꺼짐" };
  var FS_ICON = {
    up: "M12 19V6M6 11l6-6 6 6",
    pencil: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
    rename: "M4 7V5h16v2M12 5v14M9 19h6",
    newDir: "M3 6.5A2.5 2.5 0 0 1 5.5 4h4.2l2.2 2.2h6.6A2.5 2.5 0 0 1 21 8.7v8.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5zM12 10v6M9 13h6",
    pc: "M3 5h18v11H3zM8 20h8M12 16v4",
  };
  var FSDB = (() => {
    let dbp = null;
    const open = () =>
      (dbp ??= new Promise((res, rej) => {
        const r = indexedDB.open("seom-fs", 1);
        r.onupgradeneeded = () =>
          r.result.createObjectStore("dirs", {
            keyPath: "id",
          });
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      }));
    const run = async (mode, fn) => {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction("dirs", mode);
        const req = fn(t.objectStore("dirs"));
        t.oncomplete = () => res(req?.result);
        t.onerror = () => rej(t.error);
      });
    };
    return {
      all: () => run("readonly", (st) => st.getAll()).then((x) => x ?? []),
      put: (d) => run("readwrite", (st) => st.put(d)),
      del: (id) => run("readwrite", (st) => st.delete(id)),
    };
  })();
  var TEXT_EXT =
    /\.(txt|md|markdown|csv|tsv|json|jsonc|js|mjs|cjs|ts|tsx|jsx|css|scss|html?|xml|svg|ya?ml|toml|ini|cfg|conf|log|py|java|kt|c|h|cc|cpp|hpp|cs|go|rs|rb|php|sh|bat|ps1|sql|vue|svelte|gitignore|env)$/i;
  var TEXT_MAX = 1024 * 1024;
  var PAGE = 120;
  // 같은 출처(사이드바 · 새 탭)에서만 폴더 고르기 창을 띄울 수 있어요
  function fsAllowed() {
    if (typeof window.showDirectoryPicker !== "function") return false;
    try {
      return window.top === window || window.top.location.origin === location.origin;
    } catch {
      return false;
    }
  }
  function pcBrowser(ctx) {
    let dirs = [];
    let entries = [];
    let shown = PAGE;
    let editing = null;
    let recents = [];
    let loadSeq = 0;
    let showHidden = false;
    const blobs = new Set();
    const q = input("이 폴더에서 찾기");
    const crumbs = h("div", {
      class: "myc-crumbs",
    });
    const bar = h("div", {
      class: "myc-bar",
    });
    const list = h("div", {
      class: "rows myc-rows",
    });
    const el = h(
      "div",
      {
        class: "myc",
      },
      bar,
      crumbs,
      list,
    );
    q.addEventListener("input", () => {
      shown = PAGE;
      fill();
    });
    const hasFiles = (e) => [...(e.dataTransfer?.types ?? [])].includes("Files");
    el.addEventListener("dragover", (e) => {
      if (!hasFiles(e) || !cur() || editing) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      el.classList.add("myc-drag");
    });
    el.addEventListener("dragleave", (e) => {
      if (!el.contains(e.relatedTarget)) el.classList.remove("myc-drag");
    });
    el.addEventListener("drop", (e) => {
      if (!hasFiles(e) || !cur() || editing) return;
      e.preventDefault();
      el.classList.remove("myc-drag");
      void putFiles([...e.dataTransfer.files]);
    });
    q.addEventListener("keydown", (e) => e.stopPropagation());
    const cur = () => dirs[dirs.length - 1] ?? null;
    const note = (t, bad = false) => {
      ctx.flash?.(t);
      if (bad) ctx.sound("error");
    };
    async function readRecents() {
      try {
        recents = (await FSDB.all()).sort((a, b) => b.at - a.at);
      } catch {
        recents = [];
      }
    }
    async function remember(handle) {
      try {
        for (const r of recents) if (await r.handle.isSameEntry(handle).catch(() => false)) await FSDB.del(r.id);
        await FSDB.put({
          id: `${Date.now()}`,
          name: handle.name,
          handle: handle,
          at: Date.now(),
        });
        await readRecents();
        for (const r of recents.slice(8)) await FSDB.del(r.id);
        recents = recents.slice(0, 8);
      } catch {}
    }
    async function allowed(handle, ask) {
      try {
        if (
          (await handle.queryPermission({
            mode: "readwrite",
          })) === "granted"
        )
          return true;
        if (!ask) return false;
        return (
          (await handle.requestPermission({
            mode: "readwrite",
          })) === "granted"
        );
      } catch {
        return false;
      }
    }
    async function pick() {
      if (!fsAllowed()) return;
      try {
        const d = await window.showDirectoryPicker({
          mode: "readwrite",
          id: "seom",
        });
        await remember(d);
        dirs = [d];
        ctx.sound("pop");
        await openDir();
      } catch (e) {
        if (e?.name !== "AbortError") note("이 폴더는 열 수 없어요 (시스템 폴더는 브라우저가 막아요)", true);
      }
    }
    async function openRecent(r) {
      if (!(await allowed(r.handle, true))) return note("폴더 권한을 허락해야 열 수 있어요", true);
      dirs = [r.handle];
      void remember(r.handle);
      ctx.sound("tick");
      await openDir();
    }
    async function openDir() {
      const d = cur();
      if (!d) return draw();
      const seq = ++loadSeq;
      editing = null;
      shown = PAGE;
      q.value = "";
      list.replaceChildren(
        h("div", {
          class: "hint pad",
          text: "폴더 읽는 중…",
        }),
      );
      drawBar();
      const out = [];
      let more = false;
      try {
        for await (const [name, handle] of d.entries()) {
          if (seq !== loadSeq) return;
          if (out.length >= 3e3) {
            more = true;
            break;
          }
          out.push({
            name: name,
            handle: handle,
            dir: handle.kind === "directory",
            size: -1,
            mtime: 0,
          });
        }
      } catch {
        if (seq !== loadSeq) return;
        dirs.pop();
        note("이 폴더는 읽을 수 없어요", true);
        return openDir();
      }
      const coll = new Intl.Collator("ko", {
        numeric: true,
        sensitivity: "base",
      });
      out.sort((a, b) => (a.dir !== b.dir ? (a.dir ? -1 : 1) : coll.compare(a.name, b.name)));
      entries = out;
      entries.more = more;
      draw();
    }
    function drawBar() {
      const d = cur();
      if (!d) {
        bar.replaceChildren();
        crumbs.replaceChildren();
        return;
      }
      const tool = (icon, title, fn, stroke = 1.8) =>
        h(
          "button",
          {
            class: "icon-btn ghost",
            title: title,
            onclick: fn,
          },
          svg(icon, 12, stroke),
        );
      bar.replaceChildren(
        tool(
          FS_ICON.up,
          "위 폴더로",
          () => {
            if (dirs.length > 1) {
              dirs.pop();
              void openDir();
            }
          },
          2,
        ),
        field(PY_ICONS.search, q),
        tool(FS_ICON.newDir, "새 폴더", () => void makeDir(), 0),
        tool(ICON.refresh, "새로 읽기", () => void openDir()),
        tool(FS_ICON.pc, "다른 폴더 열기", () => void pick()),
      );
      crumbs.replaceChildren(
        ...dirs.flatMap((x, i) => [
          i
            ? h("i", {
                text: "›",
              })
            : "",
          h("button", {
            class: i === dirs.length - 1 ? "on" : "",
            text: x.name || "/",
            onclick: () => {
              if (i === dirs.length - 1) return;
              dirs = dirs.slice(0, i + 1);
              void openDir();
            },
          }),
        ]),
        h("div", {
          class: "grow",
        }),
        h("button", {
          class: "link-btn",
          text: showHidden ? "숨김 파일 가리기" : "숨김 파일 보기",
          onclick: () => {
            showHidden = !showHidden;
            drawBar();
            fill();
          },
        }),
        h("button", {
          class: "link-btn",
          text: "폴더 닫기",
          onclick: () => {
            dirs = [];
            entries = [];
            draw();
          },
        }),
      );
    }
    function draw() {
      drawBar();
      if (editing) return drawEditor();
      if (!cur()) return drawStart();
      fill();
    }
    function drawStart() {
      list.replaceChildren();
      if (!fsAllowed()) {
        list.append(
          empty(
            "내 컴퓨터 폴더는 사이드바에서 열어요",
            "웹페이지 위 섬에서는 브라우저가 폴더 고르기 창을 막아요. 사이드바나 새 탭에서는 돼요.",
            h(
              "button",
              {
                class: "btn primary",
                onclick: () => ctx.toPanel?.("files"),
              },
              h("span", {
                text: "사이드바에서 열기",
              }),
            ),
          ),
        );
        return ctx.relayout();
      }
      list.append(
        h(
          "div",
          {
            class: "myc-start",
          },
          h(
            "button",
            {
              class: "btn primary",
              onclick: () => void pick(),
            },
            svg(PY_ICONS.folder, 12),
            h("span", {
              text: "폴더 열기",
            }),
          ),
          h("small", {
            text: "고른 폴더 안의 파일을 바로 열고 · 고치고 · 이름 바꾸고 · 지울 수 있어요. 처음 한 번 브라우저가 허락을 물어봐요.",
          }),
        ),
      );
      if (recents.length) {
        list.append(
          h(
            "div",
            {
              class: "sec-title",
            },
            h("b", {
              text: "최근 연 폴더",
            }),
          ),
        );
        for (const r of recents)
          list.append(
            h(
              "div",
              {
                class: "row-item slim myc-recent",
                role: "button",
                tabindex: "0",
                onclick: () => void openRecent(r),
              },
              h(
                "div",
                {
                  class: "ficon",
                },
                svg(PY_ICONS.folder, 14),
              ),
              h(
                "div",
                {
                  class: "txt",
                },
                h("div", {
                  class: "t",
                  text: r.name,
                }),
                h("div", {
                  class: "m",
                  text: `${ago(r.at)} 열었어요`,
                }),
              ),
              h(
                "div",
                {
                  class: "acts",
                },
                h(
                  "button",
                  {
                    title: "목록에서 빼기 (폴더는 그대로)",
                    onclick: async (e) => {
                      e.stopPropagation();
                      await FSDB.del(r.id).catch(() => {});
                      await readRecents();
                      draw();
                    },
                  },
                  svg(ICONS.xmark, 7),
                ),
              ),
            ),
          );
      }
      ctx.relayout();
    }
    function visible() {
      const t = q.value.trim().toLowerCase();
      return entries.filter((it) => (showHidden || !it.name.startsWith(".")) && (!t || it.name.toLowerCase().includes(t)));
    }
    function fill() {
      list.replaceChildren();
      const all = visible();
      if (!all.length) list.append(empty(entries.length ? "맞는 파일이 없어요" : "빈 폴더예요", "파일을 이 근처로 끌어다 놓으면 이 폴더에 넣어요."));
      const part = all.slice(0, shown);
      const rows = part.map(row);
      list.append(...rows);
      if (all.length > shown)
        list.append(
          h("button", {
            class: "link-btn myc-more",
            text: `더 보기 (${all.length - shown}개 남음)`,
            onclick: () => {
              shown += PAGE;
              fill();
            },
          }),
        );
      if (entries.more)
        list.append(
          h("div", {
            class: "hint",
            text: "파일이 너무 많아서 3,000개까지만 읽었어요.",
          }),
        );
      void fillMeta(part, rows, loadSeq);
      ctx.relayout();
    }
    // 크기·날짜는 화면에 보이는 것만, 조금씩 읽어요 (파일 내용은 읽지 않아요)
    async function fillMeta(part, rows, seq) {
      for (let i = 0; i < part.length; i++) {
        if (seq !== loadSeq || !rows[i].isConnected) return;
        const it = part[i];
        if (!it.dir && it.size < 0) {
          try {
            const f = await it.handle.getFile();
            it.size = f.size;
            it.mtime = f.lastModified;
          } catch {
            it.size = 0;
          }
        }
        const m = rows[i].querySelector(".m");
        if (m) m.textContent = meta(it);
        if (i % 20 === 19) await new Promise((r) => window.setTimeout(r, 0));
      }
    }
    const meta = (it) => (it.dir ? "폴더" : [it.size >= 0 ? humanSize(it.size) : "", it.mtime ? ago(it.mtime) : ""].filter(Boolean).join(" · "));
    function row(it) {
      const cat = it.dir ? "" : categoryOf(it.name, "");
      const icon = h(
        "div",
        {
          class: "ficon",
        },
        it.dir ? svg(PY_ICONS.folder, 14) : dot(CATEGORY_COLOR[cat] ?? "#6B7079", 8),
      );
      const act = (icon2, title, fn, cls = "", stroke = 1.8) =>
        h(
          "button",
          {
            class: cls,
            title: title,
            onclick: (e) => {
              e.stopPropagation();
              void fn();
            },
          },
          svg(icon2, 9, stroke),
        );
      const acts = h("div", {
        class: "acts",
      });
      if (!it.dir) {
        if (TEXT_EXT.test(it.name)) acts.append(act(FS_ICON.pencil, "내용 고치기", () => edit(it)));
        if (ctx.sendToAi) acts.append(act(PY_ICONS.sparkle, "AI에게 보내기", () => toAi(it), "", 0));
        acts.append(act(CLIP, "메일에 첨부", () => toMail(it)));
      }
      acts.append(
        act(FS_ICON.rename, "이름 바꾸기", () => rename(it, r)),
        act(PY_ICONS.trash, "지우기", () => remove(it), "warn", 0),
      );
      const r = h(
        "div",
        {
          class: `row-item myc-item${it.dir ? " dir" : ""}`,
          role: "button",
          tabindex: "0",
          title: it.name,
          onclick: () => (it.dir ? enter(it) : void openFile(it)),
        },
        icon,
        h(
          "div",
          {
            class: "txt",
          },
          h("div", {
            class: "t",
            text: it.name,
          }),
          h("div", {
            class: "m",
            text: meta(it),
          }),
        ),
        cat
          ? h("span", {
              class: "side",
              text: cat,
            })
          : "",
        acts,
      );
      return r;
    }
    function enter(it) {
      dirs.push(it.handle);
      ctx.sound("tick");
      void openDir();
    }
    async function openFile(it) {
      if (TEXT_EXT.test(it.name)) return edit(it);
      try {
        const f = await it.handle.getFile();
        const url = URL.createObjectURL(f);
        blobs.add(url);
        window.setTimeout(() => {
          URL.revokeObjectURL(url);
          blobs.delete(url);
        }, 5 * 6e4);
        await chrome.tabs.create({
          url: url,
        });
      } catch {
        note("파일을 열 수 없어요", true);
      }
    }
    async function toAi(it) {
      try {
        ctx.sendToAi?.([await it.handle.getFile()]);
      } catch {
        note("파일을 못 읽었어요", true);
      }
    }
    async function toMail(it) {
      try {
        ctx.composeMail({
          files: [await it.handle.getFile()],
        });
      } catch {
        note("파일을 못 읽었어요", true);
      }
    }
    async function edit(it) {
      try {
        const f = await it.handle.getFile();
        if (f.size > TEXT_MAX) return note("1MB가 넘는 파일은 여기서 고칠 수 없어요 · 눌러서 새 탭으로 열어요", true);
        editing = {
          it: it,
          text: await f.text(),
          at: f.lastModified,
          dirty: false,
        };
        draw();
      } catch {
        note("파일을 못 읽었어요", true);
      }
    }
    function drawEditor() {
      const { it: it } = editing;
      const ta = h("textarea", {
        class: "myc-edit",
        spellcheck: "false",
      });
      ta.value = editing.text;
      const state = h("span", {
        class: "myc-state",
        text: editing.dirty ? "고친 내용 있음" : humanSize(it.size >= 0 ? it.size : editing.text.length),
      });
      ta.addEventListener("input", () => {
        editing.text = ta.value;
        editing.dirty = true;
        state.textContent = "고친 내용 있음";
      });
      const save = async () => {
        try {
          const f = await it.handle.getFile();
          if (
            f.lastModified !== editing.at &&
            !(await ctx.approve({
              force: true,
              title: "그새 다른 곳에서 바뀌었어요",
              target: it.name,
              meta: "열어 둔 뒤 다른 프로그램이 이 파일을 고쳤어요",
              note: "덮어쓰면 그쪽에서 고친 내용은 사라져요",
              yes: "내 것으로 덮어쓰기",
              icon: "file",
              tone: "warn",
            }))
          )
            return;
          const ed = editing;
          if (!ed) return;
          const w = await it.handle.createWritable();
          await w.write(ed.text);
          await w.close();
          const nf = await it.handle.getFile();
          ed.at = nf.lastModified;
          it.size = nf.size;
          it.mtime = nf.lastModified;
          ed.dirty = false;
          if (editing === ed) document.querySelector(".myc-state") && (document.querySelector(".myc-state").textContent = "저장했어요");
          ctx.sound("approve");
        } catch {
          note("저장하지 못했어요 · 다른 프로그램이 파일을 쓰고 있는지 확인해 주세요", true);
        }
      };
      const back = async () => {
        if (
          editing?.dirty &&
          !(await ctx.approve({
            force: true,
            title: "저장 안 하고 닫을까요?",
            target: it.name,
            note: "고친 내용이 사라져요",
            yes: "그냥 닫기",
            icon: "file",
            tone: "warn",
          }))
        )
          return;
        editing = null;
        draw();
      };
      ta.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
          e.preventDefault();
          void save();
        } else if (e.key === "Escape") {
          e.preventDefault();
          void back();
        } else if (e.key === "Tab") {
          e.preventDefault();
          ta.setRangeText("  ", ta.selectionStart, ta.selectionEnd, "end");
          ta.dispatchEvent(new Event("input"));
        }
      });
      list.replaceChildren(
        h(
          "div",
          {
            class: "myc-editor",
          },
          h(
            "div",
            {
              class: "myc-ehead",
            },
            h("b", {
              text: it.name,
            }),
            state,
            h("div", {
              class: "grow",
            }),
            ctx.sendToAi
              ? h(
                  "button",
                  {
                    class: "btn secondary sm",
                    onclick: () => void toAi(it),
                  },
                  h("span", {
                    text: "AI에게",
                  }),
                )
              : "",
            h(
              "button",
              {
                class: "btn secondary sm",
                onclick: () => void back(),
              },
              h("span", {
                text: "닫기",
              }),
            ),
            h(
              "button",
              {
                class: "btn primary sm",
                title: "Ctrl+S",
                onclick: () => void save(),
              },
              h("span", {
                text: "저장",
              }),
            ),
          ),
          ta,
        ),
      );
      ctx.relayout();
      window.setTimeout(() => ta.focus(), 30);
    }
    async function rename(it, r) {
      const t = r.querySelector(".t");
      const inp = h("input", {
        class: "myc-rename",
        value: it.name,
      });
      t.replaceWith(inp);
      inp.focus();
      const dot2 = it.dir ? -1 : it.name.lastIndexOf(".");
      inp.setSelectionRange(0, dot2 > 0 ? dot2 : it.name.length);
      let done = false;
      const finish = async (ok) => {
        if (done) return;
        done = true;
        const name = inp.value.trim();
        if (!ok || !name || name === it.name) return fill();
        if (/[\\/:*?"<>|]/.test(name)) {
          note('이름에 \\ / : * ? " < > | 는 못 써요', true);
          return fill();
        }
        try {
          if (typeof it.handle.move === "function") await it.handle.move(name);
          else if (!it.dir) {
            const f = await it.handle.getFile();
            const nh = await cur().getFileHandle(name, {
              create: true,
            });
            const w = await nh.createWritable();
            await f.stream().pipeTo(w);
            await cur().removeEntry(it.name);
          } else throw new Error("no move");
          ctx.sound("pop");
        } catch {
          note("이름을 바꾸지 못했어요 · 같은 이름이 있거나 열려 있는 파일일 수 있어요", true);
        }
        await openDir();
      };
      inp.addEventListener("click", (e) => e.stopPropagation());
      inp.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") void finish(true);
        else if (e.key === "Escape") void finish(false);
      });
      inp.addEventListener("blur", () => void finish(true));
    }
    async function remove(it) {
      const yes = await ctx.approve({
        force: true,
        title: it.dir ? "이 폴더를 통째로 지울까요?" : "이 파일을 지울까요?",
        target: it.name,
        meta: [dirs.map((d) => d.name).join(" › "), it.dir ? "안에 든 것까지 모두" : it.size >= 0 ? humanSize(it.size) : ""].filter(Boolean).join(" · "),
        note: "휴지통을 거치지 않고 컴퓨터에서 바로 지워져요",
        yes: it.dir ? "폴더 지우기" : "파일 지우기",
        icon: "file",
        tone: "danger",
      });
      if (!yes) return;
      try {
        await cur().removeEntry(it.name, {
          recursive: it.dir,
        });
        ctx.sound("gulp");
      } catch {
        note("지우지 못했어요 · 다른 프로그램이 쓰는 중일 수 있어요", true);
      }
      await openDir();
    }
    async function freeName(d, name) {
      const m = name.match(/^(.*?)(\.[^.]*)?$/);
      for (let i = 0; i < 200; i++) {
        const n = i ? `${m[1]} (${i})${m[2] ?? ""}` : name;
        try {
          await d.getFileHandle(n);
        } catch (e) {
          if (e?.name === "NotFoundError") {
            try {
              await d.getDirectoryHandle(n);
            } catch (e2) {
              if (e2?.name === "NotFoundError" || e2?.name === "TypeMismatchError") return n;
            }
          } else if (e?.name === "TypeMismatchError") continue;
        }
      }
      return `${Date.now()}-${name}`;
    }
    async function makeDir() {
      const d = cur();
      if (!d) return;
      try {
        const n = await freeName(d, "새 폴더");
        await d.getDirectoryHandle(n, {
          create: true,
        });
        await openDir();
        const it = entries.find((x) => x.name === n);
        const r = it && [...list.querySelectorAll(".myc-item")].find((x) => x.title === n);
        if (r) void rename(it, r);
      } catch {
        note("새 폴더를 만들지 못했어요", true);
      }
    }
    // 끌어다 놓은 파일을 지금 폴더에 복사해요 (조금씩 흘려 써서 큰 파일도 메모리를 안 잡아먹어요)
    async function putFiles(files) {
      const d = cur();
      if (!d) return;
      let n = 0;
      for (const f of files) {
        try {
          const name = await freeName(d, f.name);
          const fh = await d.getFileHandle(name, {
            create: true,
          });
          const w = await fh.createWritable();
          await f.stream().pipeTo(w);
          n++;
        } catch {}
      }
      ctx.sound(n ? "attach" : "error");
      note(n ? `${d.name} 폴더에 ${n}개 넣었어요` : "파일을 넣지 못했어요");
      await openDir();
    }
    return {
      el: el,
      enter() {
        void readRecents().then(() => {
          if (!cur()) draw();
        });
        draw();
      },
      // 오래 안 보면 목록을 비워 메모리를 돌려줘요 (폴더 위치는 기억해요)
      sleep() {
        if (editing) return;
        entries = [];
        list.replaceChildren();
        loadSeq++;
        for (const u of blobs) URL.revokeObjectURL(u);
        blobs.clear();
      },
      wake() {
        if (cur() && !entries.length && !editing) void openDir();
      },
      dirName: () => cur()?.name ?? "",
      canDrop: () => !!cur() && !editing,
      putFiles: putFiles,
      tall: () => !!editing || !!cur(),
    };
  }
  function filesView(ctx) {
    let mode = "list";
    let tab = "dl";
    let active = false;
    let sleepTimer = 0;
    let loadT = 0;
    const pc = pcBrowser(ctx);
    let items = [];
    let filter = null;
    let busy = 0;
    let wasBusy = false;
    const q = input("받은 파일에서 찾기");
    const top = h("div", { class: "top" });
    const subRow = h("div", { class: "subrow" });
    const rows = h("div", { class: "rows" });
    const foot = h("div", { class: "foot-line" });
    const seg = h("div", { class: "chips myc-seg" });
    const dlBox = h("div", { class: "myc-dl" }, top, subRow, rows, foot);
    const card = h("div", { class: "card wash" }, h("div", { class: "body yt-body files-body" }, seg, dlBox, pc.el));
    const el = h("div", {}, card);
    function drawSeg() {
      seg.replaceChildren(
        chip("받은 파일", () => setTab("dl"), { on: tab === "dl", color: GREEN }),
        chip("내 컴퓨터", () => setTab("pc"), { on: tab === "pc", color: "#60A5FA" }),
      );
      card.classList.toggle("myc-on", tab === "pc");
    }
    function setTab(t) {
      if (tab === t) return;
      tab = t;
      ctx.sound("tick");
      drawSeg();
      if (tab === "pc") pc.enter();
      else void load();
      ctx.relayout();
    }
    drawSeg();
    q.addEventListener("input", () => fillRows());
    // 화면에 없을 땐 받는 중인 것만 세요 (끝나면 알림)
    async function checkBusy() {
      try {
        busy = ((await chrome.downloads.search({ state: "in_progress" })) || []).length;
      } catch {
        return;
      }
      if (wasBusy && !busy) {
        ctx.sound("finish");
        ctx.react("finished", "happy");
        ctx.badge("files", "finished");
      }
      wasBusy = busy > 0;
      if (items.length && !active) {
        items = [];
        rows.replaceChildren();
      }
    }
    async function load() {
      if (!active || tab !== "dl") return checkBusy();
      items = await chrome.downloads.search({ orderBy: ["-startTime"], limit: 400 });
      busy = items.filter((d) => d.state === "in_progress").length;
      if (wasBusy && !busy) {
        ctx.sound("finish");
        ctx.react("finished", "happy");
        ctx.badge("files", "finished");
      }
      wasBusy = busy > 0;
      draw();
    }
    function draw() {
      top.replaceChildren(field(PY_ICONS.search, q));
      clear(subRow);
      clear(rows);
      if (mode === "list") {
        const counts = /* @__PURE__ */ new Map();
        for (const it of items) {
          const c = categoryOf(it.filename, it.mime);
          counts.set(c, (counts.get(c) ?? 0) + 1);
        }
        subRow.append(
          chip(
            `전체 ${items.length}`,
            () => {
              filter = null;
              draw();
            },
            { on: !filter },
          ),
        );
        for (const c of [...Object.keys(CATEGORIES), OTHER]) {
          const n = counts.get(c) ?? 0;
          if (n)
            subRow.append(
              chip(
                `${c} ${n}`,
                () => {
                  filter = c;
                  draw();
                },
                { on: c === filter, color: CATEGORY_COLOR[c] },
              ),
            );
        }
        fillRows();
      } else {
        fillSort();
      }
      const s = ctx.settings;
      const sample = sortedPath("보고서.pdf", { mode: s.sortMode, referrer: "https://www.naver.com", root: s.sortRoot, english: s.sortEnglish });
      foot.replaceChildren(
        dot(GREEN, 5),
        h("span", { text: "다 받으면 알림이 떠요" }),
        h("div", { class: "grow" }),
        busy ? h("span", { class: "pulse-txt", text: `${busy}개 받는 중` }) : "",
        h("button", { class: "link-btn", style: `color:${GREEN}`, onclick: () => chrome.downloads.showDefaultFolder() }, svg(PY_ICONS.folder, 10), h("span", { text: "폴더 열기" })),
      );
      ctx.relayout();
    }
    function fillRows() {
      clear(rows);
      const text2 = q.value.trim().toLowerCase();
      const list = items.filter((it) => (!filter || categoryOf(it.filename, it.mime) === filter) && (!text2 || it.filename.toLowerCase().includes(text2)));
      if (!list.length) rows.append(empty(items.length ? "맞는 파일이 없어요" : "받은 파일이 없어요", "섬 브라우저로 받은 파일이 여기 나와요. 다 받으면 알림이 떠요."));
      for (const it of list.slice(0, 150)) rows.append(fileRow(it));
      if (list.length) {
        rows.append(
          h(
            "div",
            { class: "sec-title" },
            h("div", { class: "grow" }),
            h("button", {
              class: "link-btn",
              text: "끝난 항목 목록 비우기 (파일은 그대로)",
              onclick: async () => {
                if (!(await ctx.approve({ title: "다운로드 목록을 비울게요", command: "목록 비우기 · 끝난 것·실패한 것", note: "파일은 그대로 두고 섬 브라우저의 목록에서만 지워요" }))) return;
                await chrome.downloads.erase({ state: "complete" });
                await chrome.downloads.erase({ state: "interrupted" });
                await load();
              },
            }),
          ),
        );
      }
    }
    function fileRow(it) {
      const name = it.filename.split(/[\\/]/).pop() || it.url;
      const parent = it.filename.split(/[\\/]/).slice(-2, -1)[0] ?? "";
      const cat = categoryOf(name, it.mime);
      const icon = h("div", { class: "ficon" }, dot(CATEGORY_COLOR[cat] ?? "#6B7079", 8));
      void chrome.downloads
        .getFileIcon(it.id, { size: 16 })
        .then((url) => {
          if (url) icon.replaceChildren(h("img", { src: url, alt: "" }));
        })
        .catch(() => {});
      const pct = it.totalBytes ? Math.round((it.bytesReceived / it.totalBytes) * 100) : 0;
      const state = it.state === "in_progress" ? `받는 중 ${pct}%` : it.state === "interrupted" ? "실패" : !it.exists ? "파일 없음" : humanSize(it.fileSize || it.totalBytes);
      const ok = it.state === "complete" && it.exists;
      const acts = h("div", { class: "acts" });
      if (ok)
        acts.append(
          h(
            "button",
            {
              title: "폴더에서 보기",
              onclick: (e) => {
                e.stopPropagation();
                chrome.downloads.show(it.id);
              },
            },
            svg(PY_ICONS.reveal, 9),
          ),
        );
      acts.append(
        h(
          "button",
          {
            title: "목록에서만 지우기 (파일은 그대로)",
            onclick: async (e) => {
              e.stopPropagation();
              await chrome.downloads.erase({ id: it.id });
              await load();
            },
          },
          svg(ICONS.xmark, 7),
        ),
      );
      if (ok) {
        acts.append(
          h(
            "button",
            {
              class: "warn",
              title: "파일 삭제",
              onclick: async (e) => {
                e.stopPropagation();
                const yes = await ctx.approve({ title: "파일을 지울게요", command: `del "${it.filename}"`, note: "휴지통이 아니라 바로 지워져요" });
                if (!yes) return;
                await chrome.downloads.removeFile(it.id).catch(() => {});
                await chrome.downloads.erase({ id: it.id });
                ctx.sound("gulp");
                await load();
              },
            },
            svg(PY_ICONS.trash, 9),
          ),
        );
      }
      const r = h(
        "button",
        {
          class: "row-item",
          title: it.filename,
          onclick: () => {
            if (ok) openFile(it.id);
          },
        },
        icon,
        h(
          "div",
          { class: "txt" },
          h("div", { class: "t", text: name }),
          h("div", { class: "m", text: [parent ? `📁 ${parent}` : "", state, it.startTime ? ago(new Date(it.startTime).getTime()) : ""].filter(Boolean).join(" · ") }),
        ),
        h("span", { class: "side", text: cat }),
        acts,
      );
      if (it.state === "in_progress") (r.style.setProperty("--p", String(pct / 100)), r.classList.add("progress"));
      return r;
    }
    function fillSort() {
      const s = ctx.settings;
      const example = h("div", { class: "path" });
      const root = input("비우면 다운로드 폴더 바로 아래", s.sortRoot);
      const drawExample = () => {
        const sample = sortedPath("보고서.pdf", { mode: s.sortMode, referrer: "https://www.naver.com", root: root.value.trim(), english: s.sortEnglish });
        example.replaceChildren(
          sample ? h("span", { text: "보고서.pdf  →  다운로드\\" }) : h("span", { text: "자동 정리가 꺼져 있어요." }),
          sample ? h("b", { text: sample.replace(/\//g, "\\").replace(/보고서\.pdf$/, "") }) : "",
          sample ? "보고서.pdf" : "",
        );
      };
      root.addEventListener("input", drawExample);
      root.addEventListener("change", () => void ctx.saveSettings({ sortRoot: root.value.trim() }).then(draw));
      drawExample();
      const row = (label, sub, ctl) => h("div", { class: "settings-row" }, h("label", {}, label, sub ? h("small", { text: sub }) : null), ctl);
      rows.append(
        row(
          "나누는 방법",
          "",
          select(
            [
              ["type", "종류별 (이미지·문서…)"],
              ["site", "사이트별"],
              ["date", "월별"],
              ["type_date", "종류 → 월"],
              ["off", "끄기"],
            ],
            s.sortMode,
            (v) =>
              void ctx.saveSettings({ sortMode: v }).then(() => {
                drawExample();
                draw();
              }),
          ),
        ),
        row(
          "폴더 이름",
          "",
          select(
            [
              ["ko", "한국어"],
              ["en", "English"],
            ],
            s.sortEnglish ? "en" : "ko",
            (v) => void ctx.saveSettings({ sortEnglish: v === "en" }).then(drawExample),
          ),
        ),
        row("넣을 곳", "다운로드 폴더 안", h("div", { class: "field mini" }, root)),
        example,
        row(
          "지우기 전에 묻기",
          "‘내 PC 권한’ 카드",
          switchBtn(s.askBeforeDelete, (v) => void ctx.saveSettings({ askBeforeDelete: v })),
        ),
        h("div", { class: "hint", text: "새로 받는 파일부터 정리돼요. 이미 받아 둔 파일은 옮길 수 없어요." }),
      );
    }
    return {
      id: "files",
      el,
      height: () => (tab === "pc" ? (pc.tall() ? 470 : 380) : 330),
      wash: () => GREEN,
      bot: () => ({ x: 34, y: 60, d: 40 }),
      panelBot: () => ({ x: 34, y: 30, d: 36 }),
      state: () => (busy ? "working" : "idle"),
      enter() {
        active = true;
        window.clearTimeout(sleepTimer);
        card.style.setProperty("--wash", "rgba(34,197,94,0.32)");
        if (tab === "pc") {
          pc.wake();
          pc.enter();
          return;
        }
        void load();
        if (mode === "list") window.setTimeout(() => q.focus(), 40);
      },
      leave() {
        active = false;
        window.clearTimeout(sleepTimer);
        sleepTimer = window.setTimeout(() => {
          pc.sleep();
          items = [];
          rows.replaceChildren();
        }, 2 * 6e4);
      },
      refresh(what) {
        if (what !== "downloads" && what !== "all") return;
        window.clearTimeout(loadT);
        loadT = window.setTimeout(() => void load(), 250);
      },
    };
  }
  function openFile(id) {
    try {
      chrome.downloads.open(id);
    } catch {
      chrome.downloads.show(id);
    }
  }

  // src/app/views/mail.ts — ✉️ 메일. Coucou 의 메일 카드(MailCardView · MailDetailView)를 Gmail 로 옮긴 것.
  // 목록: 안 읽은 메일 (새것부터) · 중요/오늘/VIP 거르기 · 찾기. 누르면 보낸 사람 · 제목 · 앞부분,
  // 그리고 Gmail에서 열기 · 답장(Gmail 쓰기 창 · 여기서는 아무것도 안 보내요) · 목록에서 숨기기 · ⋯ 항상 중요(VIP) · 이 보낸 사람 무시.
  var MAIL_BLUE = "#2F8CFF";
  // 📺 치지직 (Z 모양)
  var CHZ_ICON = "M5 4h14v3.3L10.6 16.9H19V20H5v-3.3l8.4-9.6H5z";
  var CHZ_GREEN = "#00FFA3";
  var MAIL_ICON = "M3.5 6.5A1.5 1.5 0 0 1 5 5h14a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5zM4.5 7l7.5 5.6L19.5 7";
  var MAIL_PEN = "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4";
  var MAIL_FILTERS = [
    ["all", "전체"],
    ["important", "중요"],
    ["today", "오늘"],
    ["vip", "VIP"],
  ];
  var CLIP = "M21 11.5l-8.6 8.6a5.2 5.2 0 0 1-7.4-7.4l8.6-8.6a3.5 3.5 0 0 1 5 5l-8.6 8.6a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9";
  function mailGmail(acct, path = "#inbox") {
    return `https://mail.google.com/mail/u/${acct ?? 0}/${path}`;
  }
  function mailCompose(acct, to = "", su = "", body = "") {
    const q = new URLSearchParams({ view: "cm", fs: "1" });
    if (to) q.set("to", to);
    if (su) q.set("su", su);
    if (body) q.set("body", body);
    return `https://mail.google.com/mail/u/${acct ?? 0}/?${q}`;
  }
  /** 무시한 보낸 사람 · 하나씩 숨긴 메일은 빼고 */
  function mailShown(f, s) {
    const ignore = new Set((s.mailIgnore ?? []).map((v) => String(v).toLowerCase()));
    return (f.mail?.items ?? []).filter((it) => !ignore.has(it.address) && !f.hidden?.has(it.id));
  }
  /** 새로 온 메일 수 (무시 · 숨김 빼고) */
  function mailFreshCount(f, s) {
    return mailShown(f, s).filter((it) => isFresh(f, "mail", it)).length;
  }
  function mailIsVip(s, it) {
    return (s.mailVip ?? []).map((v) => String(v).toLowerCase()).includes(it.address);
  }
  function mailView(ctx) {
    let feed = null;
    let filter = "all";
    let open = null;
    let composing = false;
    let loading = false;
    let draft = null;
    const q = input("보낸 사람 · 제목 찾기 (Enter: Gmail 에서 찾기)");
    const top = h("div", { class: "top" });
    const subRow = h("div", { class: "subrow" });
    const rows = h("div", { class: "rows" });
    const foot = h("div", { class: "foot-line" });
    const card = h("div", { class: "card wash" }, h("div", { class: "body yt-body mail-body" }, top, subRow, rows, foot));
    const el = h("div", {}, card);
    const S = () => ctx.settings;
    const acct = () => feed?.mail?.account ?? S().mailAccount ?? 0;
    q.addEventListener("input", () => fill());
    q.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && q.value.trim()) {
        e.preventDefault();
        void chrome.tabs.create({ url: mailGmail(acct(), `#search/${encodeURIComponent(q.value.trim())}`) });
      } else if (e.key === "Escape" && q.value) {
        e.preventDefault();
        e.stopPropagation();
        q.value = "";
        fill();
      }
    });
    async function load() {
      feed = await readFeed();
      draw();
    }
    let autoAt = 0;
    async function refreshNow() {
      if (loading) return;
      loading = true;
      draw();
      await send({ type: "mail-refresh" }).catch(() => null);
      loading = false;
      await load();
    }
    function list() {
      const s = S();
      const now = new Date();
      const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const words = q.value.trim().toLowerCase();
      let from = "",
        subj = "",
        free = words;
      const mf = words.match(/from:(\S+)/);
      const ms = words.match(/subject:(\S+)/);
      if (mf) from = mf[1];
      if (ms) subj = ms[1];
      free = words.replace(/(from|subject):\S+/g, "").trim();
      return mailShown(feed ?? {}, s)
        .filter((it) => {
          if (filter === "important" && !it.important && !mailIsVip(s, it)) return false;
          if (filter === "today" && it.time < today0) return false;
          if (filter === "vip" && !mailIsVip(s, it)) return false;
          if (from && !`${it.from} ${it.address}`.toLowerCase().includes(from)) return false;
          if (subj && !it.subject.toLowerCase().includes(subj)) return false;
          if (free && !`${it.from} ${it.address} ${it.subject} ${it.summary}`.toLowerCase().includes(free)) return false;
          return true;
        })
        .sort((a, b) => Number(mailIsVip(s, b)) - Number(mailIsVip(s, a)) || b.time - a.time);
    }
    function draw() {
      const m = feed?.mail;
      const unread = m?.state === "ok" ? (m.unread ?? 0) : 0;
      const head = h(
        "div",
        { class: "mail-head" },
        h("i", { class: "hh-dot", style: `background:${MAIL_BLUE};box-shadow:0 0 8px ${MAIL_BLUE}` }),
        h("b", { text: "Gmail" }),
        h("span", { class: "hh-sub", text: composing ? "새 메일" : "받은편지함" }),
        unread && !composing ? h("span", { class: "mail-unread", title: `안 읽은 메일 ${unread}개`, text: unread > 9999 ? "9999+" : String(unread) }) : null,
        h("div", { class: "grow" }),
        loading ? h("span", { class: "mail-spinner" }) : null,
        iconBtn(ICONS.arrowClockwise ?? "M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5", "지금 확인", () => void refreshNow(), "", 2),
        composing
          ? null
          : h(
              "button",
              {
                class: "mail-new",
                title: "새 메일 (Gmail 쓰기 창으로)",
                onclick: () => {
                  composing = true;
                  open = null;
                  ctx.sound("pop");
                  draw();
                },
              },
              svg(MAIL_PEN, 10, 2),
              h("span", { text: "새 메일" }),
            ),
      );
      top.replaceChildren(head);
      clear(subRow);
      // 쓰는 중인 메일은 새 메일 확인 때문에 다시 그려지지 않게 (쓰던 글 · 첨부 그대로)
      const keepBox = composing && !draft ? rows.querySelector(".mail-compose") : null;
      if (!keepBox) clear(rows);
      card.classList.toggle("mail-detail-on", !!open || composing);
      if (composing) {
        if (!keepBox) drawCompose();
      } else if (open) {
        drawDetail(open);
      } else {
        drawList();
      }
      const at = m?.at ? ` · ${ago(m.at)} 확인` : "";
      const ignored = (S().mailIgnore ?? []).length;
      foot.replaceChildren(
        dot(MAIL_BLUE, 5),
        h("span", { text: `${m?.email || "Gmail"} · 안 읽은 메일만${at}${ignored ? ` · 무시 ${ignored}명` : ""}` }),
        h("div", { class: "grow" }),
        h("button", { class: "link-btn", style: `color:${MAIL_BLUE}`, onclick: () => void chrome.tabs.create({ url: mailGmail(acct()) }) }, svg(MAIL_ICON, 10, 1.8), h("span", { text: "Gmail 열기" })),
      );
      ctx.relayout();
    }
    function drawList() {
      const m = feed?.mail;
      const s = S();
      if (s.mailFeed === false) {
        rows.append(
          empty(
            "메일이 꺼져 있어요",
            "켜면 섬 브라우저에 로그인된 Gmail 의 안 읽은 메일이 여기 떠요.",
            h("button", { class: "btn primary", onclick: () => void ctx.saveSettings({ mailFeed: true }).then(refreshNow) }, h("span", { text: "메일 켜기" })),
          ),
        );
        return;
      }
      if (!m) {
        const retry = !loading && Date.now() - autoAt > 6e4;
        rows.append(h("div", { class: "hint pad", text: loading || retry ? "메일 불러오는 중…" : "아직 메일을 못 불러왔어요 · 잠시 뒤 다시 해 볼게요" }));
        if (retry) {
          autoAt = Date.now();
          window.setTimeout(() => void refreshNow(), 0);
        }
        return;
      }
      if (m.state === "login") {
        rows.append(
          empty(
            "Gmail에 로그인해 주세요",
            `섬 브라우저에서 Gmail(${acct()}번 계정)에 로그인해 두면 안 읽은 메일이 여기 떠요. 비밀번호는 보지 않아요.`,
            h(
              "div",
              { class: "line" },
              h("button", { class: "btn primary", onclick: () => void chrome.tabs.create({ url: mailGmail(acct()) }) }, h("span", { text: "Gmail 열기" })),
              h("button", { class: "btn secondary", onclick: () => void refreshNow() }, h("span", { text: "다시 확인" })),
            ),
          ),
        );
        return;
      }
      if (m.state === "error") {
        rows.append(empty("메일을 못 받았어요", m.error ?? "잠시 뒤에 다시 해 볼게요", h("button", { class: "btn secondary", onclick: () => void refreshNow() }, h("span", { text: "다시 시도" }))));
        return;
      }
      subRow.append(field(PY_ICONS.search, q));
      const all = mailShown(feed, s);
      const today0 = new Date(new Date().toDateString()).getTime();
      const n = {
        all: all.length,
        important: all.filter((it) => it.important || mailIsVip(s, it)).length,
        today: all.filter((it) => it.time >= today0).length,
        vip: all.filter((it) => mailIsVip(s, it)).length,
      };
      const chips = h("div", { class: "chips mail-chips" });
      for (const [f, label] of MAIL_FILTERS) {
        if (f === "vip" && !n.vip && filter !== "vip") continue;
        chips.append(
          chip(
            `${label} ${n[f]}`,
            () => {
              filter = f;
              draw();
            },
            { on: filter === f, color: f === "vip" ? "#F5A524" : f === "important" ? "#F5A524" : null },
          ),
        );
      }
      subRow.append(chips);
      fill();
    }
    function fill() {
      if (open || composing || feed?.mail?.state !== "ok") return;
      clear(rows);
      const l = list();
      if (!l.length) {
        rows.append(
          empty(
            q.value.trim() ? "맞는 메일이 없어요" : filter === "all" ? "안 읽은 메일이 없어요" : "여기엔 없어요",
            q.value.trim() ? "Enter 를 누르면 Gmail 전체에서 찾아요" : "새 메일이 오면 여기 떠요 ✨",
          ),
        );
        return;
      }
      for (const it of l) rows.append(mailRow(it));
      if ((feed.mail.unread ?? 0) > (feed.mail.items ?? []).length) {
        rows.append(
          h(
            "div",
            { class: "sec-title" },
            h("div", { class: "grow" }),
            h("button", {
              class: "link-btn",
              text: `나머지 ${feed.mail.unread - feed.mail.items.length}개는 Gmail 에서 ↗`,
              onclick: () => void chrome.tabs.create({ url: mailGmail(acct(), "#search/is%3Aunread") }),
            }),
          ),
        );
      }
    }
    function mailRow(it) {
      const s = S();
      const vip = mailIsVip(s, it);
      const fresh = isFresh(feed, "mail", it);
      const r = h(
        "button",
        { class: `row-item mail-row${fresh ? " fresh" : ""}${vip ? " vip" : ""}`, title: `${it.from} <${it.address}>\n${it.subject}` },
        h("i", { class: "mail-dot" }),
        h(
          "div",
          { class: "txt" },
          h(
            "div",
            { class: "t" },
            h("span", { class: "mail-from", text: it.from }),
            vip ? h("span", { class: "mail-vip", text: "★ VIP" }) : it.important ? h("span", { class: "mail-flag", title: "Gmail 이 중요하다고 표시한 메일", text: "⚑" }) : null,
          ),
          h("div", { class: "m", text: it.subject }),
        ),
        h("span", { class: "side", text: ago(it.time) }),
      );
      r.addEventListener("click", () => show(it.id));
      r.addEventListener("mouseenter", () => ctx.sound("hover"));
      return r;
    }
    function show(id) {
      const it = (feed?.mail?.items ?? []).find((x) => x.id === id);
      if (!it) return;
      open = it;
      composing = false;
      void markOpened(it.id);
      feed.opened.add(it.id);
      ctx.sound("tick");
      draw();
    }
    function close() {
      const was = composing;
      open = null;
      composing = false;
      draw();
      if (was) ctx.relayout();
    }
    function drawDetail(it) {
      const s = S();
      const vip = mailIsVip(s, it);
      const back = iconBtn(ICON.back, "목록으로 (Esc)", close, "mail-back", 2.4);
      const menu = h("div", { class: "mail-menu" });
      const dots = h("button", {
        class: "link-btn dim mail-dots",
        text: "⋯",
        title: "더 보기",
        onclick: (e) => {
          e.stopPropagation();
          menu.classList.toggle("on");
        },
      });
      menu.append(
        h("button", {
          text: vip ? "VIP 에서 빼기" : "항상 중요 (VIP)",
          onclick: () => {
            const list2 = (s.mailVip ?? []).filter((a) => a !== it.address);
            void ctx.saveSettings({ mailVip: vip ? list2 : [...list2, it.address] }).then(() => {
              if (!vip) ctx.react("idle", "love", 1600);
              draw();
            });
          },
        }),
        h("button", {
          class: "danger",
          text: "이 보낸 사람 무시",
          title: `${it.address} 의 메일을 목록과 알림에서 빼요 (Gmail 에는 그대로)`,
          onclick: () => {
            void ctx.saveSettings({ mailIgnore: [...new Set([...(s.mailIgnore ?? []), it.address])], mailVip: (s.mailVip ?? []).filter((a) => a !== it.address) }).then(close);
          },
        }),
      );
      rows.append(
        h(
          "div",
          { class: "mail-detail" },
          h(
            "div",
            { class: "mail-dhead" },
            back,
            h("b", { class: "mail-from", text: it.from }),
            h("span", { class: "mail-addr", text: it.address }),
            vip ? h("span", { class: "mail-vip", text: "★ VIP" }) : it.important ? h("span", { class: "mail-flag", text: "⚑ 중요" }) : null,
            h("div", { class: "grow" }),
            h("span", { class: "side", text: ago(it.time) }),
          ),
          h("div", { class: "mail-subject", text: it.subject }),
          h("div", { class: "mail-text", text: it.summary ? `${it.summary}${it.summary.length >= 90 ? " …" : ""}` : "(미리보기 없음)" }),
          h(
            "div",
            { class: "mail-actions" },
            h(
              "button",
              {
                class: "btn primary",
                onclick: () => {
                  void chrome.tabs.create({ url: it.url || mailGmail(acct()) });
                  window.setTimeout(() => void send({ type: "mail-refresh" }).then(load), 6e3);
                },
              },
              h("span", { text: "Gmail에서 열기" }),
            ),
            h(
              "button",
              {
                class: "btn secondary",
                title: "Gmail 쓰기 창이 열려요 · 보내기는 거기서 직접",
                onclick: () => void chrome.tabs.create({ url: mailCompose(acct(), it.address, /^re:/i.test(it.subject) ? it.subject : `Re: ${it.subject}`) }),
              },
              h("span", { text: "답장" }),
            ),
            h(
              "button",
              {
                class: "btn secondary",
                title: "이 목록에서만 빼요 (Gmail 에는 그대로)",
                onclick: () => {
                  feed.hidden.add(it.id);
                  void hideNotice(it.id);
                  close();
                },
              },
              h("span", { text: "목록에서 숨기기" }),
            ),
            h("span", { class: "mail-dots-wrap" }, dots, menu),
          ),
        ),
      );
    }
    function drawCompose() {
      const d = draft ?? {};
      draft = null;
      const to = input("받는 사람 · 쉼표로 여러 명", d.to ?? "");
      const su = input("제목", d.subject ?? "");
      const body = h("textarea", { class: "mail-body-in", placeholder: "내용 (비워 둬도 돼요)", spellcheck: "false" });
      body.value = d.body ?? "";
      for (const x of [to, su, body])
        x.addEventListener("keydown", (e) => {
          e.stopPropagation();
          if (e.key === "Escape") {
            e.preventDefault();
            close();
          }
        });
      // 📎 첨부 — 고른 파일은 Gmail 쓰기 창이 열리면 자동으로 붙여 넣는다
      const LIMIT = 25 * 1024 * 1024;
      let files = [];
      const picker = h("input", { type: "file", multiple: true, hidden: true });
      const attList = h("div", { class: "mail-att-list" });
      const attNote = h("span", { class: "mail-att-note" });
      const fmt = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1024))}KB`);
      const drawAtt = () => {
        attList.replaceChildren(
          ...files.map((f, i) =>
            h(
              "span",
              { class: "mail-att", title: f.name },
              svg(CLIP, 11, 1.8),
              h("b", { text: f.name }),
              h("small", { text: fmt(f.size) }),
              h(
                "button",
                {
                  class: "mail-att-x",
                  title: "빼기",
                  onclick: (e) => {
                    e.preventDefault();
                    files.splice(i, 1);
                    ctx.sound("pop");
                    drawAtt();
                  },
                },
                svg(ICON.close, 8, 2),
              ),
            ),
          ),
        );
        const total = files.reduce((n, f) => n + f.size, 0);
        attNote.textContent = files.length ? `${files.length}개 · ${fmt(total)}${total > LIMIT ? " — 25MB 가 넘어서 못 붙여요" : ""}` : "";
        attNote.classList.toggle("bad", total > LIMIT);
        box.classList.toggle("has-att", files.length > 0);
      };
      const addFiles = (list) => {
        for (const f of list) if (!files.some((x) => x.name === f.name && x.size === f.size)) files.push(f);
        ctx.sound("attach");
        drawAtt();
      };
      picker.addEventListener("change", () => {
        addFiles([...(picker.files ?? [])]);
        picker.value = "";
      });
      const attBtn = h(
        "button",
        {
          class: "btn secondary mail-att-btn",
          title: "파일 첨부 (여기로 끌어다 놓아도 돼요)",
          onclick: (e) => {
            e.preventDefault();
            picker.click();
          },
        },
        svg(CLIP, 12, 1.8),
        h("span", { text: "파일 첨부" }),
      );
      const readB64 = (f) =>
        new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result).replace(/^data:[^,]*,/, ""));
          r.onerror = () => rej(r.error);
          r.readAsDataURL(f);
        });
      const go = async () => {
        const addr = to.value.trim();
        if (
          addr &&
          !addr
            .split(/[,;\s]+/)
            .filter(Boolean)
            .every((a) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a))
        ) {
          to.parentElement?.classList.add("bad");
          ctx.sound("error");
          ctx.react("question", "question", 1600);
          return;
        }
        const url = mailCompose(acct(), addr, su.value.trim(), body.value);
        if (!files.length) {
          void chrome.tabs.create({ url });
          ctx.sound("send");
          close();
          return;
        }
        if (files.reduce((n, f) => n + f.size, 0) > LIMIT) {
          ctx.sound("error");
          return;
        }
        attNote.textContent = "파일 준비 중…";
        try {
          const packed = await Promise.all(files.map(async (f) => ({ name: f.name, type: f.type, b64: await readB64(f) })));
          void send({ type: "mail-compose", url, files: packed }).catch(() => null);
          ctx.sound("send");
          close();
        } catch {
          attNote.textContent = "파일을 못 읽었어요";
          ctx.sound("error");
        }
      };
      su.addEventListener("keydown", (e) => {
        if (e.key === "Enter") go();
      });
      const box = h(
        "div",
        { class: "mail-compose" },
        h("label", { class: "mail-fld" }, h("span", { text: "받는 사람" }), to),
        h("label", { class: "mail-fld" }, h("span", { text: "제목" }), su),
        h("label", { class: "mail-fld area" }, body),
        h("div", { class: "mail-att-row" }, attList, attNote, picker),
        h(
          "div",
          { class: "mail-actions" },
          h("button", { class: "btn primary", onclick: () => void go() }, h("span", { text: "Gmail에서 쓰기" })),
          h("button", { class: "btn secondary", onclick: close }, h("span", { text: "취소" })),
          attBtn,
          h("span", { class: "mail-note", text: "보내기는 Gmail 창에서 직접 · 첨부한 파일은 거기 자동으로 붙어요" }),
        ),
        h("div", { class: "mail-drop", text: "여기에 놓으면 첨부돼요" }),
      );
      // 끌어다 놓기로도 첨부
      box.addEventListener("dragover", (e) => {
        if (![...(e.dataTransfer?.types ?? [])].includes("Files")) return;
        e.preventDefault();
        box.classList.add("dragging");
      });
      box.addEventListener("dragleave", (e) => {
        if (!box.contains(e.relatedTarget)) box.classList.remove("dragging");
      });
      box.addEventListener("drop", (e) => {
        if (!e.dataTransfer?.files?.length) return;
        e.preventDefault();
        box.classList.remove("dragging");
        addFiles([...e.dataTransfer.files]);
      });
      rows.append(box);
      if (d.files?.length) addFiles(d.files);
      ctx.relayout();
      window.setTimeout(() => to.focus(), 40);
    }
    document.addEventListener("click", () => el.querySelector(".mail-menu.on")?.classList.remove("on"));
    return {
      id: "mail",
      el,
      // 메일 쓰는 중에는 버튼까지 다 보이게 조금 길게
      height: () => (composing ? 420 : 340),
      wash: () => MAIL_BLUE,
      bot: () => ({ x: 34, y: 60, d: 40 }),
      panelBot: () => ({ x: 34, y: 30, d: 36 }),
      state: () => (loading ? "searching" : "idle"),
      key(e) {
        if (e.key === "Escape" && (open || composing)) {
          close();
          return true;
        }
        return false;
      },
      /** 초안을 쓰기 화면에 채워서 (확인 · 첨부하고 Gmail 로) */
      compose(d) {
        draft = d ?? null;
        composing = true;
        open = null;
        draw();
        ctx.relayout();
      },
      /** 개요 · 알림에서 메일 하나를 바로 열 때 */
      show(id) {
        void load().then(() => show(id));
      },
      enter() {
        card.style.setProperty("--wash", "rgba(47,140,255,0.28)");
        if (draft) draw();
        void load();
        if (!feed?.mail?.at || Date.now() - feed.mail.at > 6e4) void refreshNow();
      },
      leave() {
        open = null;
        composing = false;
        draft = null;
      },
      refresh(what) {
        if (what === "feed" || what === "all") void load();
      },
    };
  }

  // src/app/views/settings.ts — 묶음 카드 + 바로 보이는 선택 버튼
  var SET_ICON = {
    power: "M12 3v8M7.1 6.3a7 7 0 1 0 9.8 0",
    keys: "M3 7h18v10H3zM7 11h.01M11 11h.01M15 11h.01M8 14h8",
    shield: "M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z",
  };
  function settingsView(ctx, pal) {
    const body = h("div", { class: "body settings-body" });
    const card = h("div", { class: "card wash" }, body);
    const el = h("div", {}, card);
    let feed = null;
    const save = (patch, after) =>
      void ctx.saveSettings(patch).then(() => {
        after?.();
        draw();
      });
    const feedChanged = () => void feedRefresh(true).then(() => window.setTimeout(() => void loadFeed(), 4e3));
    // ⚙ 설정 = 둘레 메뉴: 가운데 설정 버튼 둘레에 항목 버튼들 → 누르면 그 항목만 (‹ 로 다시 둘레)
    let sec = null;
    function group(icon, color, title, note, ...rows) {
      const g = h(
        "section",
        { class: "set-group" },
        h("div", { class: "set-gh" }, h("span", { class: "set-ic", style: `--c:${color}` }, icon), h("b", { text: title }), note ? h("span", { text: note }) : null),
        ...rows.filter(Boolean),
      );
      g._meta = { icon, color, title, note };
      return g;
    }
    let q = "";
    function render(groups) {
      // 크롬 설정처럼: 왼쪽 목록 · 오른쪽 내용 · 위쪽 검색
      const gs = groups.filter(Boolean);
      if (sec == null || !gs.some((g) => g._meta.title === sec)) sec = gs[0]?._meta.title ?? null;
      body.classList.remove("ring-mode");
      body.classList.add("cs-mode");
      const content = h("div", {
        class: "cs-content",
      });
      const nav = h("nav", {
        class: "cs-nav",
        "aria-label": "설정 목록",
      });
      const paint = () => {
        const term = q.trim().toLowerCase();
        content.classList.toggle("searching", !!term);
        nav.querySelectorAll(".cs-it").forEach((b) => b.classList.toggle("on", !term && b.dataset.t === sec));
        if (!term) {
          const g = gs.find((x) => x._meta.title === sec);
          g.querySelectorAll(".set-row, .set-status").forEach((n) => (n.style.display = ""));
          content.replaceChildren(
            h(
              "div",
              {
                class: "cs-title",
              },
              h("b", {
                text: g._meta.title,
              }),
              g._meta.note
                ? h("span", {
                    text: g._meta.note,
                  })
                : null,
            ),
            g,
          );
          return;
        }
        const out = [];
        for (const g of gs) {
          const rows = [...g.querySelectorAll(".set-row")].filter((r) => r.textContent.toLowerCase().includes(term) || g._meta.title.toLowerCase().includes(term));
          if (!rows.length) continue;
          g.querySelectorAll(".set-row, .set-status").forEach((n) => (n.style.display = rows.includes(n) ? "" : "none"));
          out.push(g);
        }
        content.replaceChildren(
          ...(out.length
            ? out
            : [
                h("div", {
                  class: "cs-empty",
                  text: `"${q.trim()}" 에 맞는 설정이 없어요`,
                }),
              ]),
        );
      };
      for (const g of gs) {
        const m = g._meta;
        const b = h(
          "button",
          {
            class: "cs-it",
            "data-t": m.title,
            style: `--c:${m.color}`,
            title: m.note ? `${m.title} — ${m.note}` : m.title,
            onclick: () => {
              sec = m.title;
              q = "";
              if (search) search.value = "";
              ctx.sound("tick");
              paint();
              content.scrollTop = 0;
              ctx.relayout();
            },
          },
          h(
            "span",
            {
              class: "cs-ic",
            },
            m.icon.cloneNode(true),
          ),
          h("b", {
            text: m.title,
          }),
        );
        nav.append(b);
      }
      const search = h("input", {
        class: "cs-search",
        type: "search",
        placeholder: "설정 검색",
        "aria-label": "설정 검색",
        value: q,
      });
      search.addEventListener("input", () => {
        q = search.value;
        paint();
        ctx.relayout();
      });
      const closeBtn = h(
        "button",
        {
          class: "cs-close",
          title: "설정 닫기 (Esc)",
          "aria-label": "설정 닫기",
          onclick: () => ctx.back?.(),
        },
        svg(ICONS.gearFill, 15),
        h("span", {
          text: "설정",
        }),
      );
      paint();
      body.replaceChildren(
        h(
          "div",
          {
            class: "cs",
          },
          h(
            "div",
            {
              class: "cs-top",
            },
            closeBtn,
            h(
              "label",
              {
                class: "cs-sbox",
              },
              svg("M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4", 13, 2),
              search,
            ),
          ),
          h(
            "div",
            {
              class: "cs-main",
            },
            nav,
            content,
          ),
        ),
      );
    }
    function row(title, sub, ctl, cls = "") {
      return h("div", { class: `set-row ${cls}`.trim() }, h("div", { class: "lb" }, h("b", { text: title }), sub ? h("small", { text: sub }) : null), ctl);
    }
    const pick = (opts, value, key, after) => seg(opts, value, (v) => save({ [key]: v }, after));
    const ic = (path, stroke = 0) => svg(path, 12, stroke);
    function feedStatus() {
      const s = ctx.settings;
      const one = (name, on, box) => {
        if (!on) return h("span", { class: "set-st off", text: `${name} 꺼짐` });
        if (!box) return h("span", { class: "set-st", text: `${name} 아직 확인 전` });
        const st =
          box.state === "login" ? ["login", "로그인 필요"] : box.state === "error" ? ["error", "못 받음"] : ["ok", name === "메일" ? `안 읽음 ${box.unread ?? 0}` : `${(box.items ?? []).length}개`];
        return h("span", { class: `set-st ${st[0]}`, title: box.error ?? "" }, h("i"), `${name} · ${st[1]}${box.at ? ` · ${ago(box.at)}` : ""}`);
      };
      return h(
        "div",
        { class: "set-status" },
        one("유튜브", s.ytFeed !== false, feed?.yt),
        one("메일", s.mailFeed !== false, feed?.mail),
        one("치지직", s.chzzkFeed !== false, feed?.chzzk),
        h("button", { class: "link-btn", text: "지금 확인", onclick: feedChanged }),
        h("button", {
          class: "link-btn danger",
          text: "알림 모두 지우기",
          title: "유튜브 · X 알림을 목록에서 모두 지워요 (새로 오는 알림은 다시 떠요)",
          onclick: () => void clearNotices().then(loadFeed),
        }),
      );
    }
    function draw() {
      const s = ctx.settings;
      const groups = [
        group(
          ic(BELL),
          "#F4505E",
          "알림",
          "개요 아래 목록에 떠요",
          row(
            "유튜브 알림",
            "구독 채널 새 영상 · 답글",
            switchBtn(s.ytFeed !== false, (v) => save({ ytFeed: v }, feedChanged)),
          ),
          row(
            "치지직 방송 알림",
            "팔로우한 스트리머가 방송을 켜면 · 컴퓨터 알림도",
            switchBtn(s.chzzkFeed !== false, (v) => save({ chzzkFeed: v }, feedChanged)),
          ),
          row(
            "확인 간격",
            null,
            pick(
              [
                [2, "2분"],
                [5, "5분"],
                [10, "10분"],
                [30, "30분"],
              ],
              Number(s.feedEvery ?? 5),
              "feedEvery",
              feedChanged,
            ),
          ),
          feedStatus(),
        ),
        group(
          ic(MAIL_ICON, 1.8),
          MAIL_BLUE,
          "메일",
          "Gmail · 안 읽은 메일만 읽어요",
          row(
            "Gmail 새 메일",
            "섬 브라우저에 로그인된 Gmail 그대로 · 보내거나 지우지 않아요",
            switchBtn(s.mailFeed !== false, (v) => save({ mailFeed: v }, feedChanged)),
          ),
          row(
            "계정",
            "여러 계정이면 Gmail 주소의 /u/ 숫자",
            pick(
              [
                [0, "0"],
                [1, "1"],
                [2, "2"],
                [3, "3"],
              ],
              Number(s.mailAccount ?? 0),
              "mailAccount",
              feedChanged,
            ),
          ),
          row(
            "컴퓨터 알림",
            "새 메일이 오면",
            pick(
              [
                ["vip", "VIP만"],
                ["all", "모두"],
                ["off", "끔"],
              ],
              s.mailNotify ?? "vip",
              "mailNotify",
            ),
          ),
          mailPeople("VIP", "★ 항상 위에 · 알림", s.mailVip ?? [], "mailVip"),
          mailPeople("무시", "목록 · 알림에서 빼요", s.mailIgnore ?? [], "mailIgnore"),
        ),
        group(
          ic(SET_ICON.power, 2),
          "#34D399",
          "기능 켜고 끄기",
          "안 쓰는 건 숨겨요",
          row(
            "치지직",
            "탭 · 개요 버튼 · 방송 알림",
            switchBtn(s.chzzkOn !== false, (v) => save({ chzzkOn: v, chzzkFeed: v }, feedChanged)),
          ),
        ),
        group(
          ic(SET_ICON.power, 2),
          "#60A5FA",
          "켜기",
          null,
          row(
            "켜면 어디로",
            "툴바 아이콘",
            pick(
              [
                ["island", "섬"],
                ["panel", "사이드바"],
              ],
              s.launch,
              "launch",
            ),
          ),
          row(
            "동그란 섬 위치",
            "화면 맨 위 어느 쪽 모서리에 둘지",
            pick(
              [
                ["left", "왼쪽"],
                ["right", "오른쪽"],
              ],
              s.islandSide ?? "right",
              "islandSide",
            ),
          ),
          row(
            "모든 페이지에 동그란 섬",
            "모서리의 동그란 섬 · 누르면 버튼이 촤라락",
            switchBtn(s.notchEverywhere ?? true, (v) => save({ notchEverywhere: v })),
          ),
          row(
            "페이지 위 산책",
            "가끔 섬 가 노치에서 내려와 걷다 돌아가요",
            switchBtn(s.pageWalk ?? true, (v) => save({ pageWalk: v })),
          ),
          row(
            "새 탭에서 섬",
            null,
            pick(
              [
                ["open", "펼침"],
                ["notch", "접기"],
                ["off", "끔"],
              ],
              s.newtabIsland,
              "newtabIsland",
            ),
          ),
        ),
        group(
          ic(PY_ICONS.sparkle),
          "#34D399",
          "애니메이션",
          "하나씩 켜고 끄기",
          row(
            "가볍게 쓰기 (전부 끄기)",
            "움직임 · 흐림 효과 · 별 반짝임을 모두 끄고 메모리를 빨리 돌려줘요",
            switchBtn(!!s.lite, (v) => save({ lite: v })),
          ),
          row(
            "음악 모드 애니메이션 (전체)",
            "아래 항목을 한꺼번에 끄고 켜요 (끄면 바로바로 바뀌어요)",
            switchBtn(s.muAnim !== false, (v) => save({ muAnim: v })),
          ),
          row("  └ 가사 빠르게 올라오기", "끄면 천천히 부드럽게 올라와요", switchBtn(s.muFast !== false, (v) => save({ muFast: v }))),
          row("  └ 가사 흐르는 움직임", "줄이 위로 밀려 올라가고 커졌다 작아져요", switchBtn(s.muFlow !== false, (v) => save({ muFlow: v }))),
          row("  └ 흐림 효과", "현재 줄에서 먼 가사를 흐리게", switchBtn(s.muBlur !== false, (v) => save({ muBlur: v }))),
          row("  └ 앨범 · 배경 움직임", "앨범 카드와 흐린 배경이 움직여요", switchBtn(s.muBg !== false, (v) => save({ muBg: v }))),
          row("  └ 막대(이퀄라이저)", "재생 중 막대가 춤춰요", switchBtn(s.muEq !== false, (v) => save({ muEq: v }))),
          row(
            "화면 전환 · 버튼 효과",
            "메뉴·탭·카드가 부드럽게 바뀌는 움직임",
            switchBtn(s.animUi !== false, (v) => save({ animUi: v })),
          ),
          row(
            "섬 움직임",
            "섬 가 자리를 옮기고 빛나는 효과",
            switchBtn(s.animPal !== false, (v) => save({ animPal: v })),
          ),
          row(
            "새 탭 배경 반짝임",
            "별 · 오로라처럼 흐르는 배경",
            switchBtn(s.animBg !== false, (v) => save({ animBg: v })),
          ),
          row(
            "섬 열림 효과",
            "동그란 섬이 열리고 부채꼴 버튼이 펼쳐지는 움직임",
            switchBtn(s.animIsland !== false, (v) => save({ animIsland: v })),
          ),
        ),
        group(
          ic(ICONS.teddy ?? ICONS.star),
          "#A78BFA",
          "섬",
          null,
          row(
            "기분",
            "많이 누르면 화내고 · 흔들면 어지러워하고 · 가만히 두면 친구들이랑 놀다 졸아요",
            switchBtn(s.moodOn ?? true, (v) => save({ moodOn: v })),
          ),
          row(
            "소리",
            "섬 효과음",
            switchBtn(s.sound, (v) => save({ sound: v })),
          ),
          row("소리 크기", "유튜브 소리는 그대로", volumeCtl(s.soundVolume ?? 60, !s.sound)),
        ),
        group(
          ic(PY_ICONS.play),
          "#FF3B30",
          "유튜브",
          null,
          row(
            "영상 틀 곳",
            null,
            pick(
              [
                ["panel", "사이드바"],
                ["tab", "새 탭"],
              ],
              s.ytWhere,
              "ytWhere",
            ),
          ),
          row(
            "내 계정 쓰기",
            "섬 브라우저에 로그인된 계정 그대로",
            switchBtn(s.ytAccount, (v) => save({ ytAccount: v })),
          ),
          row(
            "광고 건너뛰기",
            "섬 · 사이드바 안 유튜브만",
            switchBtn(s.ytNoAds ?? true, (v) => save({ ytNoAds: v })),
          ),
          row(
            "틀면 그 탭으로 가기",
            "끄면 뒤에서 틀어요",
            switchBtn(s.ytFocus, (v) => save({ ytFocus: v })),
          ),
        ),
        group(
          ic(PY_ICONS.sparkle),
          "#F472B6",
          "AI",
          null,
          row(
            "처음 보일 AI",
            "AI 탭을 열면 먼저 뜨는 곳",
            pick(
              allAis().map((a) => [a.id, a.name]),
              s.ai,
              "ai",
            ),
          ),
          row(
            "AI 띄울 곳",
            null,
            pick(
              [
                ["panel", "사이드바"],
                ["tab", "새 탭"],
              ],
              s.aiWhere,
              "aiWhere",
            ),
          ),
        ),
        group(
          ic(SET_ICON.shield, 2),
          "#F5A524",
          "안전",
          null,
          row(
            "지우기 전에 묻기",
            "‘내 PC 권한이 필요해요’ 카드",
            switchBtn(s.askBeforeDelete, (v) => save({ askBeforeDelete: v })),
          ),
        ),
      ];
      render(groups);
    }
    /** VIP · 무시 목록 — 메일 화면 ⋯ 에서 넣고, 여기서 × 로 빼요 */
    function mailPeople(title, sub, list2, key) {
      const box = h("div", { class: "mail-people" });
      if (!list2.length) box.append(h("span", { class: "mail-none", text: "메일 화면 ⋯ 에서 넣어요" }));
      for (const a of list2)
        box.append(h("span", { class: "mail-person" }, h("span", { text: a }), h("button", { title: "빼기", onclick: () => save({ [key]: list2.filter((x) => x !== a) }) }, svg(ICON.close, 8, 2))));
      return h("div", { class: "set-row mail-people-row" }, h("div", { class: "lb" }, h("b", { text: title }), h("small", { text: sub })), box);
    }
    function volumeCtl(value, off) {
      const num2 = h("span", { class: "vol-num", text: `${value}` });
      const range = h("input", { type: "range", min: "0", max: "100", step: "5", value: `${value}`, class: "vol-range", "aria-label": "소리 크기" });
      const paint = () => {
        range.style.setProperty("--p", `${range.value}%`);
        num2.textContent = range.value === "0" ? "끔" : range.value;
      };
      let timer = 0;
      range.addEventListener("input", () => {
        paint();
        window.clearTimeout(timer);
        timer = window.setTimeout(() => void ctx.saveSettings({ soundVolume: Number(range.value) }).then(() => ctx.sound("tick")), 140);
      });
      range.disabled = off;
      paint();
      return h("div", { class: `vol${off ? " off" : ""}`, title: off ? "소리를 켜면 바꿀 수 있어요" : "" }, range, num2);
    }
    async function loadFeed() {
      feed = await readFeed();
      if (el.closest(".view.on")) draw();
    }
    return {
      id: "settings",
      el,
      // 둘레 화면은 넉넉히 · 항목 하나는 내용만큼 (길면 스크롤)
      height: () => {
        if (sec == null) return 340;
        const last = body.lastElementChild;
        return Math.max(220, Math.min(480, (last ? last.offsetTop + last.offsetHeight : 160) + 66));
      },
      key(e) {
        if (e.key !== "Escape" || sec == null) return false;
        sec = null;
        draw();
        ctx.relayout();
        return true;
      },
      wash: () => "#F472B6",
      bot: () => ({ x: 40, y: 34, d: 44 }),
      panelBot: () => ({ x: 34, y: 30, d: 38 }),
      state: () => "idle",
      enter() {
        card.style.setProperty("--wash", "rgba(96,165,250,0.14)");
        sec = null;
        draw();
        void loadFeed();
      },
      refresh(what) {
        if (what === "feed") void loadFeed();
      },
    };
  }

  // src/app/views/approval.ts
  function approvalView(_ctx) {
    let resolve = null;
    const title = h("div", { class: "title" });
    const code = h("div", { class: "code" });
    const note = h("div", { class: "sub" });
    const tag = h("span", { class: "tool amber", text: "내 PC 권한이 필요해요" });
    const no = h("button", { class: "btn secondary", onclick: () => answer(false) });
    const yes = h("button", { class: "btn primary", onclick: () => answer(true) });
    const card = h(
      "div",
      { class: "card wash" },
      h("div", { class: "card-body approval-body" }, h("div", { class: "who" }, h("span", { class: "name", text: "섬" }), tag), title, code, note, h("div", { class: "actions" }, no, yes)),
    );
    card.style.setProperty("--wash", "rgba(245,165,36,0.55)");
    const el = h("div", {}, card);
    function answer(v) {
      const r = resolve;
      resolve = null;
      r?.(v);
    }
    return {
      id: "approval",
      el,
      height: () => 200,
      wash: () => "#F5A524",
      bot: () => ({ x: 52, y: 74, d: 56 }),
      panelBot: () => ({ x: 44, y: 46, d: 50 }),
      state: () => "approval",
      ask(r) {
        answer(false);
        title.textContent = r.title;
        tag.textContent = r.tag ?? "내 PC 권한이 필요해요";
        code.replaceChildren(h("span", { class: "prompt", text: "›" }), h("span", { text: r.command }));
        note.textContent = r.note ?? "";
        no.replaceChildren(h("span", { text: r.no ?? "거부" }), h("span", { class: "kbd", text: "N" }));
        yes.replaceChildren(svg(ICONS.check, 10, 3), h("span", { text: r.yes ?? "허용" }), h("span", { class: "kbd", text: "Y" }));
        return new Promise((res) => {
          resolve = res;
        });
      },
      enter() {
        window.setTimeout(() => yes.focus(), 30);
      },
      leave() {
        answer(false);
      },
      key(e) {
        const k = e.key.toLowerCase();
        if (k === "y" || k === "ㅛ") {
          answer(true);
          return true;
        }
        if (k === "n" || k === "ㅜ" || e.key === "Escape") {
          answer(false);
          return true;
        }
        return false;
      },
    };
  }

  // src/app/views/ai.ts
  function aiView(ctx) {
    let site = ONLY_AI.includes(ctx.settings.ai) ? ctx.settings.ai : "chatgpt";
    let editing = false;
    const frames = /* @__PURE__ */ new Map();
    const ready = /* @__PURE__ */ new Set();
    const queue = /* @__PURE__ */ new Map();
    const chips = h("div", { class: "chips ai-sites" });
    const stage = h("div", { class: "ai-stage" });
    const status = h("div", { class: "status" });
    const tools = h(
      "div",
      { class: "ai-tools" },
      h("button", { class: "icon-btn ghost", title: "새 대화", onclick: () => newChat() }, svg(ICONS.plus, 11)),
      h("button", { class: "icon-btn ghost", title: "새 탭으로 열기", onclick: () => void chrome.tabs.create({ url: aiDef(site).home }) }, svg(PY_ICONS.external, 11)),
    );
    const pageRow = h("div", { class: "chips ai-page" });
    const card = h("div", { class: "card wash ai-card" }, h("div", { class: "body ai-body" }, h("div", { class: "top" }, chips, tools), pageRow, stage, status));
    card.style.setProperty("--wash", "rgba(167,139,250,0.3)");
    const el = h("div", {}, card);
    function frame(id) {
      let f = frames.get(id);
      if (!f) {
        frameDiagOn();
        f = h("iframe", { class: "ai-frame", src: aiDef(id).home, allow: "clipboard-read; clipboard-write; microphone", title: aiDef(id).name });
        frames.set(id, f);
        stage.append(f);
      }
      return f;
    }
    // 안 쓰는 AI 창은 내려서 메모리를 돌려줘요 (AI 사이트 하나가 150~400MB)
    // 다른 AI 로 바꾸면 1분 30초 뒤, 화면을 떠나거나 섬을 접고 5분 뒤 · 보내려고 기다리는 질문이 있으면 안 내려요
    const lastUse = new Map();
    let active = false;
    function unload(id) {
      const f = frames.get(id);
      if (!f) return;
      try {
        f.src = "about:blank";
      } catch {}
      f.remove();
      frames.delete(id);
      ready.delete(id);
    }
    window.setInterval(() => {
      const now = Date.now();
      const seen = active && !document.hidden && !window.__seomIdle;
      for (const id of [...frames.keys()]) {
        if (seen && id === site) {
          lastUse.set(id, now);
          continue;
        }
        if (queue.has(id)) continue;
        if (now - (lastUse.get(id) ?? 0) > (id === site ? 5 * 6e4 : 9e4)) unload(id);
      }
    }, 3e4);
    const manage = h("div", { class: "ai-manage" });
    stage.after(manage);
    function drawManage() {
      const list = ctx.settings.aiList;
      const toggle = (id) => {
        const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
        void ctx.saveSettings({ aiList: next }).then(() => {
          drawManage();
          drawChips();
        });
        ctx.sound("tick");
      };
      const name = input("이름 (예: 뤼튼)");
      const url = input("주소 (예: wrtn.ai)");
      const add = () => {
        const a = makeCustomAi(name.value, url.value);
        if (!a) {
          url.focus();
          return;
        }
        const customs = [...ctx.settings.customAis.filter((x) => x.id !== a.id), a];
        void ctx.saveSettings({ customAis: customs, aiList: [...ctx.settings.aiList.filter((x) => x !== a.id), a.id] }).then(() => {
          drawManage();
          drawChips();
        });
        ctx.sound("pop");
      };
      url.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.isComposing) add();
      });
      manage.replaceChildren(
        h(
          "div",
          { class: "sec-title" },
          h("b", { text: "보일 AI" }),
          h("span", { text: "눌러서 켜고 끄기" }),
          h("div", { class: "grow" }),
          h(
            "button",
            {
              class: "btn primary sm",
              onclick: () => {
                editing = false;
                show();
              },
            },
            h("span", { text: "다 됐어요" }),
          ),
        ),
        h("div", { class: "chips" }, ...allAis().map((a) => chip(a.name, () => toggle(a.id), { on: list.includes(a.id), color: a.color, title: a.home }))),
        h("div", { class: "sec-title" }, h("b", { text: "AI 사이트 직접 넣기" }), h("span", { text: "주소만 있으면 돼요" })),
        h("div", { class: "ai-add" }, h("div", { class: "field" }, name), h("div", { class: "field" }, url), h("button", { class: "btn secondary sm", onclick: add }, h("span", { text: "넣기" }))),
        ...ctx.settings.customAis.map((a) =>
          h(
            "div",
            { class: "row-item slim" },
            h("i", { class: "chip-dot", style: `background:${a.color}` }),
            h("div", { class: "txt" }, h("div", { class: "t", text: a.name }), h("div", { class: "m", text: a.home })),
            h("button", {
              class: "link-btn",
              text: "빼기",
              onclick: () => {
                void ctx.saveSettings({ customAis: ctx.settings.customAis.filter((x) => x.id !== a.id), aiList: ctx.settings.aiList.filter((x) => x !== a.id) }).then(() => {
                  if (site === a.id) site = ctx.settings.aiList[0] ?? "chatgpt";
                  drawManage();
                  drawChips();
                });
              },
            }),
          ),
        ),
        h("div", { class: "hint", text: "어떤 사이트는 다른 화면 안에 넣는 걸 막아서 안 뜰 수도 있어요. 그럴 땐 ↗ 로 새 탭에서 쓰세요." }),
      );
    }
    function show() {
      card.classList.toggle("editing", editing);
      if (editing) return drawManage();
      const f = frame(site);
      lastUse.set(site, Date.now());
      for (const [id, x] of frames) x.classList.toggle("on", id === site);
      f.focus();
      drawChips();
    }
    // 🤖 AI 고르기 — 로고 달린 버튼 · 고른 쪽으로 그 AI 색 알약이 미끄러져 감
    const aiPill = h("i", { class: "ai-pill" });
    chips.classList.add("ai-seg");
    chips.append(aiPill);
    const aiLogo = (a) => {
      let host = "";
      try {
        host = new URL(a.home).hostname;
      } catch {}
      const img = h("img", { class: "ai-logo", alt: "", src: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64` });
      let tried = false;
      img.addEventListener("error", () => {
        if (!tried) {
          tried = true;
          img.src = `${chrome.runtime.getURL("/_favicon/")}?pageUrl=${encodeURIComponent(a.home)}&size=32`;
          return;
        }
        img.replaceWith(h("i", { class: "ai-dot", style: `background:${a.color}` }));
      });
      return img;
    };
    function placePill() {
      const on = chips.querySelector(".ai-opt.on");
      if (!on || !on.offsetWidth) {
        aiPill.style.opacity = "0";
        return;
      }
      aiPill.style.opacity = "1";
      aiPill.style.left = `${on.offsetLeft}px`;
      aiPill.style.width = `${on.offsetWidth}px`;
      aiPill.style.setProperty("--c", on.style.getPropertyValue("--c"));
    }
    function drawChips() {
      const ids = ONLY_AI;
      chips.querySelectorAll(".ai-opt").forEach((b) => b.remove());
      chips.append(
        ...ids
          .map((id) => aiDef(id))
          .map((a) => {
            const b = h(
              "button",
              {
                class: a.id === site && !editing ? "ai-opt on" : "ai-opt",
                style: `--c:${a.color}`,
                title: a.name,
                onclick: (e) => {
                  e.stopPropagation();
                  pick3(a.id);
                },
              },
              aiLogo(a),
              h("span", { text: a.name }),
            );
            b.addEventListener("mouseenter", () => ctx.sound("hover"));
            return b;
          }),
      );
      window.requestAnimationFrame(placePill);
    }
    try {
      new ResizeObserver(() => placePill()).observe(chips);
    } catch {}
    function pick3(id) {
      editing = false;
      if (site !== id) lastUse.set(site, Date.now());
      site = id;
      ctx.sound("tick");
      void ctx.saveSettings({ ai: id });
      show();
    }
    function newChat() {
      const f = frames.get(site);
      if (!f) return;
      ready.delete(site);
      f.src = aiDef(site).home;
      ctx.sound("pop");
    }
    drawChips();
    return {
      id: "ai",
      el,
      // 섬에서는 AI 화면이 넉넉하게 보이도록 크게
      height: () => (ctx.mode === "island" ? 540 : 300),
      wash: () => "#A78BFA",
      bot: () => ({ x: 34, y: 30, d: 34 }),
      panelBot: () => ({ x: 30, y: 26, d: 32 }),
      state: () => "idle",
      enter() {
        active = true;
        show();
      },
      leave() {
        active = false;
        lastUse.set(site, Date.now());
      },
      open(s) {
        if (s && allAis().some((a) => a.id === s)) site = s;
        editing = false;
        show();
      },
    };
  }
  var AI_ICON = ICON.spark;

  // src/app/views/social.ts — 𝕏 화면 · 크롬에 로그인된 계정 그대로 · API 키 없음
  // 𝕏 X 는 뺐어요 (0.43) · 이 틀은 📺 치지직 화면이 그대로 써요
  var SOCIAL = {};
  SOCIAL.chzzk = {
    id: "chzzk",
    name: "치지직",
    setting: "chzzkFeed",
    color: CHZ_GREEN,
    wash: "rgba(0,255,163,0.13)",
    mark: (n) => h("span", { class: "chz-mark" }, svg(CHZ_ICON, n)),
    pages: [
      ["list", "방송 중"],
      ["home", "홈", "https://chzzk.naver.com/"],
      ["following", "팔로잉", "https://chzzk.naver.com/following"],
    ],
    home: "https://chzzk.naver.com/",
    login: ["네이버 로그인", "https://nid.naver.com/nidlogin.login?url=https%3A%2F%2Fchzzk.naver.com%2F"],
    emptyHint: "팔로우한 스트리머가 방송을 켜면 여기 떠요. 위 '홈' · '팔로잉' 에서 바로 볼 수도 있어요.",
    inline: true,
    dock: "chzDock",
    kinds: { live: ["●", "#FF3B30"] },
  };
  function socialView(ctx, cfg) {
    const src = cfg.id;
    let page = "list";
    let feed = { x: null, yt: null, seen: {}, opened: /* @__PURE__ */ new Set(), hidden: /* @__PURE__ */ new Set(), cleared: {} };
    let frame = null;
    let busy = false;
    const chips = h("div", { class: "chips x-pages" });
    const stage = h("div", { class: "x-stage" });
    const rows = h("div", { class: "rows x-rows" });
    const head = h("div", { class: "x-head" });
    const tools = h(
      "div",
      { class: "ai-tools" },
      h("button", { class: "icon-btn ghost", title: "새로 받기", onclick: () => void refreshNow() }, svg(ICON.refresh, 11, 1.8)),
      cfg.compose ? h("button", { class: "icon-btn ghost", title: cfg.compose[0], onclick: () => openWeb(cfg.compose[1]) }, svg(ICONS.plus, 11)) : null,
      h(
        "button",
        { class: "icon-btn ghost", title: "새 탭으로 열기", onclick: () => void chrome.tabs.create({ url: frame?.dataset.url || (cfg.pages.find((p) => p[0] === page)?.[2] ?? cfg.home) }) },
        svg(PY_ICONS.external, 11),
      ),
    );
    const card = h(
      "div",
      { class: `card wash x-card social-${src}` },
      h(
        "div",
        { class: "body x-body" },
        h("div", { class: "top" }, h("span", { class: `x-logo logo-${src}` }, cfg.mark(15)), chips, h("div", { class: "grow" }), tools),
        head,
        rows,
        stage,
        h(
          "div",
          { class: "x-webhint" },
          h("span", { text: "화면이 안 뜨면" }),
          h("button", { class: "link-btn", text: "↻ 다시 띄우기", onclick: () => reloadFrame() }),
          h("button", { class: "link-btn", text: "↗ 새 탭으로", onclick: () => void chrome.tabs.create({ url: frame?.dataset.url || cfg.home }) }),
        ),
      ),
    );
    card.style.setProperty("--wash", cfg.wash);
    const el = h("div", {}, card);
    const box = () => feed[src];
    function drawChips() {
      chips.replaceChildren(...cfg.pages.map(([id, label, url]) => chip(label, () => (url ? openWeb(url, id) : showList()), { on: page === id })));
    }
    function showList() {
      page = "list";
      card.classList.remove("web");
      drawChips();
      draw();
      ctx.relayout();
    }
    function openWeb(url, id = "web") {
      page = id;
      card.classList.add("web");
      if (!frame) {
        frame = h("iframe", { class: "x-frame", allow: "clipboard-read; clipboard-write; autoplay; fullscreen; encrypted-media", title: cfg.name });
        stage.append(frame);
      }
      if (frame.dataset.url !== url) {
        frame.dataset.url = url;
        frame.src = url;
      }
      drawChips();
      ctx.relayout();
    }
    function reloadFrame() {
      if (!frame) return;
      const u = frame.dataset.url;
      frame.src = "about:blank";
      window.setTimeout(() => {
        frame.src = u;
      }, 60);
    }
    async function refreshNow() {
      if (busy) return;
      busy = true;
      head.replaceChildren(h("span", { class: "x-state", text: `${cfg.name} 알림 받는 중…` }));
      await feedRefresh(true);
      window.setTimeout(
        () => {
          busy = false;
          void load();
        },
        src === "x" ? 6e3 : 1500,
      );
    }
    async function load() {
      feed = await readFeed();
      draw();
    }
    function draw() {
      if (page !== "list") return;
      const b = box();
      const items = shownItems(feed, src);
      const off = ctx.settings[cfg.setting] === false;
      const bits = [];
      if (off) bits.push(h("span", { class: "x-state", text: `${cfg.name} 알림 받기가 꺼져 있어요 (설정)` }));
      else if (!b) bits.push(h("span", { class: "x-state", text: busy ? `${cfg.name} 알림 받는 중…` : `아직 ${cfg.name} 알림을 못 받았어요 · ↻ 를 눌러 보세요` }));
      else {
        if (b.unread > 0) bits.push(h("span", { class: "x-pill", text: `새 알림 ${b.unread}` }));
        if (b.dm > 0) bits.push(h("button", { class: "x-pill dm", text: `${cfg.dmLabel} ${b.dm}`, onclick: () => openOrTab(cfg.dmUrl) }));
        if (items.length)
          bits.push(
            h(
              "button",
              { class: "x-clear", title: `${cfg.name} 알림을 목록에서 모두 지워요`, onclick: () => void clearNotices(src).then(load) },
              svg(PY_ICONS.trash, 9),
              h("span", { text: "모두 지우기" }),
            ),
          );
        bits.push(
          h("span", {
            class: "x-state",
            text: b.state === "login" ? `${cfg.name}에 로그인되어 있지 않아요` : b.state === "error" ? `못 받았어요 · ${b.error ?? ""}` : b.at ? `${ago(b.at)} 확인` : "",
          }),
        );
      }
      head.replaceChildren(...bits);
      if (b?.state === "login" && !items.length) {
        rows.replaceChildren(
          empty(
            `${cfg.name}에 로그인해 주세요`,
            `섬 브라우저에서 ${cfg.name}에 로그인해 두면, 새 알림이 여기와 개요 목록에 떠요. 비밀번호는 보지 않아요.`,
            h(
              "div",
              { class: "line" },
              chip(cfg.login[0], () => void chrome.tabs.create({ url: cfg.login[1] }), { color: cfg.color }),
            ),
          ),
        );
        return;
      }
      if (!items.length) {
        rows.replaceChildren(
          empty((b?.items ?? []).length ? "알림을 다 지웠어요" : "받은 알림이 없어요", b?.unread > 0 ? "새 알림 수는 아는데 목록은 아직 못 받았어요. 위에서 화면을 열어 볼 수 있어요." : cfg.emptyHint),
        );
        return;
      }
      rows.replaceChildren(...items.slice(0, 40).map((it) => row(it)));
    }
    function row(it) {
      const [mark, color] = cfg.kinds[it.kind] ?? cfg.kinds.bell_icon ?? ["•", cfg.color];
      const fresh = isFresh(feed, src, it);
      const ava = it.avatar ? h("img", { class: "x-ava", src: it.avatar, alt: "", referrerpolicy: "no-referrer" }) : h("span", { class: "x-ava none" }, cfg.mark(12));
      const r = h(
        "button",
        {
          class: `row-item x-item${fresh ? " fresh" : ""}`,
          title: it.detail ? `${it.text}\n\n${it.detail}` : it.text,
          onclick: () => {
            void markOpened(it.id);
            feed.opened.add(it.id);
            r.classList.remove("fresh");
            openOrTab(it.url || cfg.home);
          },
        },
        h("span", { class: "x-kind", style: `color:${color}`, text: mark }),
        ava,
        h("div", { class: "txt" }, h("div", { class: "t", text: it.text }), it.detail ? h("div", { class: "m", text: it.detail }) : null),
        it.thumb ? h("img", { class: "x-thumb", src: it.thumb, alt: "", referrerpolicy: "no-referrer" }) : null,
        h("span", { class: "x-ago", text: it.time ? ago(it.time) : "" }),
        h(
          "span",
          {
            class: "x-del",
            role: "button",
            title: "이 알림 지우기",
            onclick: (e) => {
              e.stopPropagation();
              feed.hidden.add(it.id);
              void hideNotice(it.id);
              draw();
            },
          },
          svg(ICON.close, 9, 2),
        ),
      );
      return r;
    }
    /** 사이드바는 안에서 · 섬은 좁아서 크롬 탭으로 */
    function openOrTab(url) {
      if (ctx.mode === "panel" || cfg.inline) openWeb(url);
      else void chrome.tabs.create({ url, active: true }).catch(() => {});
    }
    drawChips();
    // 📺 치지직: 보고 있는 방송을 홈 영상 칸으로 (창을 그대로 옮겨서 끊기지 않게)
    if (cfg.dock) {
      let fst = null;
      const toFrame = (msg) => {
        try {
          frame?.contentWindow?.postMessage(msg, "*");
        } catch {}
      };
      window.addEventListener("message", (e) => {
        if (!frame || e.source !== frame.contentWindow) return;
        const m = e.data;
        if (m?.seomChz !== "state" || !m.state) return;
        const was = fst?.id;
        fst = m.state;
        if (was !== fst.id) ctx.relayout();
      });
      ctx[cfg.dock] = {
        frame: () => frame,
        state: () => (frame && fst?.live && fst.id ? { id: fst.id, title: fst.title, channel: cfg.name, paused: !!fst.paused, url: fst.url } : null),
        fill: (on) => toFrame({ seomChz: "fill", on }),
        cmd: (action) => toFrame({ seomChz: "cmd", action }),
        reclaim() {
          if (!frame || frame.parentNode === stage) return;
          if (!moveKeep(stage, frame, stage.firstChild)) stage.prepend(frame);
          toFrame({ seomChz: "fill", on: false });
        },
      };
    }
    return {
      id: src,
      el,
      height: () => (page === "list" ? 300 : 460),
      wash: () => cfg.color,
      bot: () => ({ x: 34, y: 30, d: 34 }),
      panelBot: () => ({ x: 30, y: 26, d: 32 }),
      state: () => "idle",
      enter() {
        void markSeen(src);
        void load();
        if (!box() || Date.now() - (box().at ?? 0) > 6e4) void feedRefresh();
      },
      refresh(what) {
        if (what === "feed" || what === "all") void load();
      },
      open(url) {
        openWeb(url);
      },
    };
  }

  // src/app/views/playroom.ts
  var KIDS = [
    { id: "youtube", color: "#FF3B30" },
    { id: "ai", color: "#F472B6" },
    { id: "chat", color: "#A78BFA" },
    { id: "files", color: "#22C55E" },
  ];
  var SEATS = [
    [30, 70],
    [44, 78],
    [58, 70],
    [72, 78],
  ];
  function playroomView(ctx, onHome) {
    let active = false;
    const kids = [];
    const gameLbl = h("span", { class: "room-game" });
    const head = h(
      "div",
      { class: "room-head" },
      h("span", { class: "name", text: "놀이방" }),
      gameLbl,
      h("div", { class: "grow" }),
      h("button", { class: "link-btn", title: "친구들이랑 개요로 돌아가기", onclick: () => onHome() }, svg(ICONS.house, 10), h("span", { text: " 집으로" })),
    );
    const hr = /* @__PURE__ */ new Date().getHours();
    const night = hr < 6 || hr >= 19;
    const win = h("div", { class: `room-window${night ? " night" : ""}` }, h("i", { class: "sun" }), h("i", { class: "cloud" }));
    const shelf = h(
      "div",
      { class: "room-shelf" },
      h("i", { style: "background:#FBBF24" }),
      h("i", { style: "background:#60A5FA" }),
      h("i", { style: "background:#F472B6;height:12px" }),
      h("i", { class: "ball" }),
    );
    const flags = h("div", { class: "room-flags" }, ...["#FF3B30", "#FBBF24", "#22C55E", "#60A5FA", "#A78BFA", "#F472B6", "#FF3B30", "#FBBF24"].map((c) => h("i", { style: `border-top-color:${c}` })));
    const door = h("div", { class: "room-door" }, h("i", { class: "knob" }));
    const rug = h("div", { class: "room-rug" });
    const floor = h("div", { class: "room-floor" }, h("div", { class: "room-wall" }, flags, win, shelf), h("div", { class: "room-ground" }), rug, door);
    for (const [i, k] of KIDS.entries()) {
      const m = miniDot(k.color, 24, "idle");
      const seat = h("div", { class: "room-kid", style: `left:${SEATS[i][0]}%;top:${SEATS[i][1]}%` }, m.el);
      seat.addEventListener("pointerdown", () => {
        m.engine.squash();
        m.engine.triggerEmote("laugh", 0.9);
        ctx.sound("pop");
      });
      floor.append(seat);
      kids.push({ engine: m.engine, el: m.el });
    }
    const card = h("div", { class: "card wash playroom" }, h("div", { class: "card-body room-body" }, head, floor));
    card.style.setProperty("--wash", "rgba(251,191,36,0.32)");
    const el = h("div", {}, card);
    const rel = (x, y, d) => {
      const vr = el.parentElement?.getBoundingClientRect();
      return vr ? { x: x - vr.left, y: y - vr.top, d } : { x, y, d };
    };
    return {
      id: "playroom",
      el,
      height: () => 236,
      wash: () => "#FBBF24",
      // 큰 섬 는 러그 오른쪽에 앉아 있다
      bot() {
        const r = floor.getBoundingClientRect();
        return r.width ? rel(r.left + r.width * 0.86, r.top + r.height * 0.7, 40) : { x: 560, y: 180, d: 40 };
      },
      panelBot() {
        const r = floor.getBoundingClientRect();
        return r.width ? rel(r.left + r.width * 0.84, r.top + r.height * 0.72, 38) : { x: 300, y: 200, d: 38 };
      },
      state: () => "idle",
      enter() {
        active = true;
      },
      leave() {
        active = false;
        gameLbl.textContent = "";
      },
      friends() {
        return active ? kids.filter((k) => k.el.isConnected) : [];
      },
      door() {
        const r = door.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.bottom - 12 };
      },
      openDoor(ms) {
        door.classList.add("open");
        window.setTimeout(() => door.classList.remove("open"), ms);
      },
      showGame(name) {
        gameLbl.textContent = name ? `· ${name}` : "";
      },
      hideKids() {
        for (const k of kids) {
          for (const a of k.el.getAnimations()) a.cancel();
          k.el.style.transform = "";
          k.el.style.opacity = "0";
        }
      },
    };
  }

  // src/app/views/gm-common.ts — 💬 채팅 · 🤖 AI끼리 보기 (모든 미니게임이 함께 씀)
  var GM_AI = "코코";
  /** 💬 채팅 — 친구랑 온라인으로 할 때만 (AI 는 채팅하지 않음) */
  function gmChat(ctx, card, o) {
    let open = false;
    let unread = 0;
    let lastMo = 0;
    const list = h("div", { class: "gm-clist" });
    const input = h("input", { class: "gm-cin", placeholder: "메시지 보내기…", maxlength: "120", autocomplete: "off" });
    const who = h("small", { class: "gm-cwho" });
    const badge = h("i", { class: "gm-cbadge" });
    const btn = h("button", { class: "yt-howto gm-cbtn", title: "채팅" }, "💬", badge);
    const form = h("form", { class: "gm-cform" }, input, h("button", { class: "yt-btn", text: "보내기" }));
    const panel = h(
      "div",
      { class: "gm-chat" },
      h(
        "div",
        { class: "gm-chead" },
        h("b", { text: "💬 채팅" }),
        who,
        h("div", { class: "grow" }),
        h("button", { type: "button", class: "yt-x", text: "✕", title: "닫기", onclick: () => toggle(false) }),
      ),
      list,
      form,
    );
    card.append(panel);
    btn.addEventListener("click", () => toggle());
    // 💬 버튼은 친구랑 연결됐을 때만 보여요
    const vis = () => {
      const on = !!o.online();
      btn.style.display = on ? "" : "none";
      if (!on && open) toggle(false);
      if (!on) {
        peekEl?.remove();
        list.replaceChildren();
        unread = 0;
        badge.textContent = "";
        btn.classList.remove("new");
      }
    };
    window.setInterval(vis, 400);
    queueMicrotask(vis);
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Escape") toggle(false);
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input.value.trim().slice(0, 120);
      if (!text) return;
      input.value = "";
      add("me", text);
      ctx.sound("send");
      // 채팅은 친구랑 할 때만 (섬 · 코코 같은 AI 는 채팅하지 않아요)
      if (o.online()) o.send(text);
    });
    function names(from) {
      return from === "me" ? "나" : from === "mo" ? "섬" : from === "co" ? GM_AI : from === "sys" ? "" : "친구";
    }
    function add(from, text) {
      const row = h("div", { class: `gm-cm ${from}` }, from !== "me" && from !== "sys" ? h("b", { text: names(from) }) : null, h("span", { text }));
      list.append(row);
      while (list.children.length > 60) list.firstChild.remove();
      list.scrollTop = list.scrollHeight;
      if (from !== "me") {
        if (!open) {
          unread++;
          badge.textContent = unread > 9 ? "9+" : String(unread);
          btn.classList.add("new");
          // 잠깐 말풍선처럼 보여 준다
          peek(from, text);
        }
        if (from === "fr") ctx.sound("blip");
      }
    }
    let peekEl = null,
      peekT = 0;
    function peek(from, text) {
      peekEl?.remove();
      peekEl = h("div", { class: `gm-peek ${from}` }, h("b", { text: names(from) }), h("span", { text }));
      card.append(peekEl);
      window.clearTimeout(peekT);
      const el = peekEl;
      peekT = window.setTimeout(() => el.remove(), 3200);
    }
    function toggle(v = !open) {
      open = v;
      panel.classList.toggle("on", v);
      btn.classList.toggle("on", v);
      if (v) {
        unread = 0;
        badge.textContent = "";
        btn.classList.remove("new");
        peekEl?.remove();
        who.textContent = "친구와";
        window.setTimeout(() => input.focus(), 30);
        list.scrollTop = list.scrollHeight;
      }
      ctx.sound(v ? "open" : "close");
      ctx.relayout();
    }
    return {
      btn,
      panel,
      add,
      toggle,
      isOpen: () => open,
      /** AI 는 채팅하지 않아요 (예전 호출은 그냥 무시) */
      mo() {},
      sys: (text) => add("sys", text),
    };
  }
  /** 🤖 AI끼리 보기 — 아래 막대: 멈춤 · 빠르게 · 그만 */
  function gmWatch(ctx, card, o) {
    let paused = false,
      fast = false,
      on = false;
    let waiters = [];
    const lab = h("span", { class: "gm-wl" });
    const pauseBtn = h("button", { class: "gm-wb", text: "⏸", title: "잠깐 멈춤" });
    const fastBtn = h("button", { class: "gm-wb", text: "⏩", title: "빠르게" });
    const stopBtn = h("button", { class: "gm-wb stop", text: "그만 보기" });
    const el = h("div", { class: "gm-watch" }, h("b", { text: "🤖" }), lab, pauseBtn, fastBtn, stopBtn);
    card.append(el);
    const setPaused = (v) => {
      paused = v;
      pauseBtn.textContent = v ? "▶" : "⏸";
      pauseBtn.title = v ? "계속" : "잠깐 멈춤";
      el.classList.toggle("paused", v);
      if (!v) {
        const w = waiters;
        waiters = [];
        w.forEach((f) => f());
      }
    };
    pauseBtn.addEventListener("click", () => {
      setPaused(!paused);
      ctx.sound("tick");
    });
    fastBtn.addEventListener("click", () => {
      fast = !fast;
      fastBtn.classList.toggle("on", fast);
      fastBtn.textContent = fast ? "⏩×3" : "⏩";
      ctx.sound("tick");
    });
    stopBtn.addEventListener("click", () => o.onStop());
    return {
      el,
      show(v, text) {
        on = v;
        el.classList.toggle("on", v);
        if (text) lab.textContent = text;
        if (!v) {
          setPaused(false);
          fast = false;
          fastBtn.classList.remove("on");
          fastBtn.textContent = "⏩";
        }
      },
      isOn: () => on,
      /** 멈춤이면 풀릴 때까지 기다림 */
      gate: () => (paused && on ? new Promise((r) => waiters.push(r)) : Promise.resolve()),
      /** 빠르게면 기다리는 시간을 줄임 */
      ms: (x) => (on && fast ? Math.round(x * 0.33) : x),
      paused: () => paused && on,
    };
  }
  /** 🤖 AI끼리 / 💬 버튼 (위 막대에 끼움) */
  function gmAiBtn(onclick) {
    return h("button", { class: "yt-howto gm-aibtn", title: "AI끼리 하는 걸 구경해요 (코코 vs 섬)", onclick }, "🤖");
  }

  /** 🎉 색종이 (요트와 같은 모양) */
  function gmConfetti(host, x, y, n = 90, spread = 1) {
    if (false) return;
    const W = host.clientWidth,
      H = host.clientHeight;
    if (!W || !H) return;
    const dpr = window.devicePixelRatio || 1;
    const c = h("canvas", { class: "yt-confetti" });
    c.width = W * dpr;
    c.height = H * dpr;
    host.append(c);
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    const COLORS = ["#f7c948", "#f0872a", "#e74c3c", "#2ecc71", "#5b8def", "#a78bfa", "#ff7eb6", "#ffffff"];
    const ps = Array.from({ length: n }, () => ({
      x,
      y,
      vx: (Math.random() - 0.5) * 11 * spread,
      vy: -(3 + Math.random() * 8) * spread,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      w: 5 + Math.random() * 5,
      h: 3 + Math.random() * 3,
      c: COLORS[Math.floor(Math.random() * COLORS.length)],
      round: Math.random() < 0.25,
    }));
    const t0 = performance.now();
    const LIFE = 2200;
    const tick = (now) => {
      const t = now - t0;
      g.clearRect(0, 0, W, H);
      const fade = t > LIFE - 500 ? Math.max(0, (LIFE - t) / 500) : 1;
      for (const p of ps) {
        p.vy += 0.26;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        g.save();
        g.globalAlpha = fade;
        g.translate(p.x, p.y);
        g.rotate(p.r);
        g.fillStyle = p.c;
        if (p.round) {
          g.beginPath();
          g.arc(0, 0, p.h * 0.8, 0, Math.PI * 2);
          g.fill();
        } else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1);
        g.restore();
      }
      if (t < LIFE) requestAnimationFrame(tick);
      else c.remove();
    };
    requestAnimationFrame(tick);
  }

  var bjConfetti = gmConfetti;
  // src/app/views/yacht.ts — 🎲 요트 다이스 · 나 vs 섬 (bloob.io 요트 다이스 느낌)
  // 13칸 · 한 턴에 3번까지 굴리기 · 주사위를 눌러 남기기(아래 받침으로) · 1~6 합 63 이상이면 보너스 +35.
  // 섬 는 남길 주사위를 '다시 굴려 보면 평균 몇 점일까' 시뮬레이션해서 고르고, 어느 칸에 넣을지도 계산해서 둔다.
  var YACHT_ICON =
    "M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM8 6.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3zM12 10.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3zM16 14.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3z";
  var YT_UPPER = [
    ["ones", "에이스", 1],
    ["twos", "듀얼", 2],
    ["threes", "트리플", 3],
    ["fours", "쿼드", 4],
    ["fives", "펜타", 5],
    ["sixes", "헥사", 6],
  ];
  var YT_LOWER = [
    ["three", "쓰리 오브 어 카인드"],
    ["four", "포 오브 어 카인드"],
    ["full", "풀하우스"],
    ["small", "스몰 스트레이트"],
    ["large", "라지 스트레이트"],
    ["yacht", "요트"],
    ["chance", "찬스"],
  ];
  var YT_CATS = [...YT_UPPER.map((u) => u[0]), ...YT_LOWER.map((l) => l[0])];
  var YT_TIP = {
    ones: "1 이 나온 주사위의 합",
    twos: "2 가 나온 주사위의 합",
    threes: "3 이 나온 주사위의 합",
    fours: "4 가 나온 주사위의 합",
    fives: "5 가 나온 주사위의 합",
    sixes: "6 이 나온 주사위의 합",
    three: "같은 눈 3개 이상 → 주사위 5개의 합",
    four: "같은 눈 4개 이상 → 주사위 5개의 합",
    full: "같은 눈 3개 + 2개 → 25점",
    small: "4개 연속 (1234 · 2345 · 3456) → 30점",
    large: "5개 연속 (12345 · 23456) → 40점",
    yacht: "5개 모두 같은 눈 → 50점",
    chance: "주사위 5개의 합 (아무 때나)",
  };
  // 칸 설명 (게임 방법 · 줄에 마우스를 올리면) — [설명, 예시 주사위, 예시 점수]
  var YT_HELP = {
    ones: ["1 이 나온 주사위만 더해요", [1, 1, 3, 4, 1], 3],
    twos: ["2 가 나온 주사위만 더해요", [2, 2, 2, 5, 6], 6],
    threes: ["3 이 나온 주사위만 더해요", [3, 3, 1, 3, 6], 9],
    fours: ["4 가 나온 주사위만 더해요", [4, 4, 2, 4, 4], 16],
    fives: ["5 가 나온 주사위만 더해요", [5, 1, 5, 5, 2], 15],
    sixes: ["6 이 나온 주사위만 더해요", [6, 6, 6, 3, 1], 18],
    three: ["같은 눈이 3개 이상이면 주사위 5개를 다 더해요", [4, 4, 4, 1, 5], 18],
    four: ["같은 눈이 4개 이상이면 주사위 5개를 다 더해요", [6, 6, 6, 6, 2], 26],
    full: ["같은 눈 3개 + 다른 같은 눈 2개면 25점", [2, 2, 5, 5, 5], 25],
    small: ["4개가 이어지면 (1234 · 2345 · 3456) 30점", [1, 2, 3, 4, 6], 30],
    large: ["5개가 다 이어지면 (12345 · 23456) 40점", [2, 3, 4, 5, 6], 40],
    yacht: ["5개가 모두 같은 눈이면 50점!", [5, 5, 5, 5, 5], 50],
    chance: ["아무 주사위나, 5개를 다 더해요 (마땅한 칸이 없을 때)", [6, 5, 4, 3, 2], 20],
  };
  var YT_FACES = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
  // 3D 주사위: 이 눈이 앞(위)으로 오게 하는 회전 [X, Y] — 마주 보는 면의 합은 7
  var YT_TURN = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
  var YT_FACE_TF = { 1: "rotateY(0deg)", 2: "rotateY(90deg)", 3: "rotateX(90deg)", 4: "rotateX(-90deg)", 5: "rotateY(-90deg)", 6: "rotateY(180deg)" };
  var YT_PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function yachtScore(cat, d) {
    const cnt = [0, 0, 0, 0, 0, 0, 0];
    for (const v of d) cnt[v]++;
    const sum = d.reduce((a, b) => a + b, 0);
    const has = (s) => s.every((v) => cnt[v] > 0);
    const up = YT_UPPER.find((u) => u[0] === cat);
    if (up) return cnt[up[2]] * up[2];
    if (cat === "three") return cnt.some((c) => c >= 3) ? sum : 0;
    if (cat === "four") return cnt.some((c) => c >= 4) ? sum : 0;
    if (cat === "full") return cnt.includes(3) && cnt.includes(2) ? 25 : 0;
    if (cat === "small") return has([1, 2, 3, 4]) || has([2, 3, 4, 5]) || has([3, 4, 5, 6]) ? 30 : 0;
    if (cat === "large") return has([1, 2, 3, 4, 5]) || has([2, 3, 4, 5, 6]) ? 40 : 0;
    if (cat === "yacht") return cnt.includes(5) ? 50 : 0;
    if (cat === "chance") return sum;
    return 0;
  }
  // ── 섬 의 머리 ──────────────────────────────────────────────────────
  // 칸마다 '보통 이 정도는 나온다' 는 값 — 이보다 얼마나 잘 나왔는지로 칸을 고른다
  var YT_BASE = { ones: 2.1, twos: 4.2, threes: 6.3, fours: 8.4, fives: 10.5, sixes: 12.6, three: 15, four: 9, full: 15, small: 18, large: 14, yacht: 6, chance: 22 };
  function ytUpperSum(sc) {
    return YT_UPPER.reduce((a, u) => a + (sc[u[0]] ?? 0), 0);
  }
  /** 이 주사위로 각 칸에 넣었을 때 얼마나 이득인지 (보너스 · 남은 칸까지 생각) */
  function ytGain(cat, d, sc) {
    const v = yachtScore(cat, d);
    let g = v - YT_BASE[cat];
    const up = YT_UPPER.find((u) => u[0] === cat);
    if (up) {
      const need = 3 * up[2];
      const before = ytUpperSum(sc);
      if (before < 63 && before + v >= 63) g += 30;
      else if (v >= need) g += 4 + (v - need) * 0.3;
      else g -= (need - v) * 0.6;
    }
    if (v === 0) g -= cat === "yacht" ? 2 : cat === "large" ? 6 : 4;
    return g;
  }
  function ytBestCat(d, sc) {
    let best = null;
    let bg = -Infinity;
    for (const c of YT_CATS) {
      if (sc[c] !== void 0) continue;
      const g = ytGain(c, d, sc);
      if (g > bg) {
        bg = g;
        best = c;
      }
    }
    return { cat: best, gain: bg };
  }
  /** 어떤 주사위를 남길지: 32가지 남기기를 각각 여러 번 다시 굴려 보고 평균이 제일 좋은 것 */
  function ytChooseHold(d, sc, rollsLeft) {
    const N = rollsLeft >= 2 ? 70 : 110;
    let bestMask = 31;
    let bestV = ytBestCat(d, sc).gain;
    const rnd = () => 1 + Math.floor(Math.random() * 6);
    for (let mask = 0; mask < 31; mask++) {
      let tot = 0;
      for (let k = 0; k < N; k++) {
        const t = d.map((v, i) => (mask & (1 << i) ? v : rnd()));
        let g = ytBestCat(t, sc).gain;
        if (rollsLeft >= 2) {
          // 한 번 더 굴릴 수 있으면 '같은 눈 모으기' 를 조금 더 쳐준다
          const cnt = [0, 0, 0, 0, 0, 0, 0];
          for (const v of t) cnt[v]++;
          g += Math.max(...cnt) * 0.8;
        }
        tot += g;
      }
      const v = tot / N;
      if (v > bestV + 0.4) {
        bestV = v;
        bestMask = mask;
      }
    }
    return [0, 1, 2, 3, 4].map((i) => !!(bestMask & (1 << i)));
  }

  // ── 👥 친구랑 온라인 ──────────────────────────────────────────────────
  // 방을 만든 쪽(a)이 판을 쥐고 (주사위 · 점수 · 섬 의 차례까지) 친구(b)에게 그대로 보내 준다.
  // 서로 찾는 것만 무료 공개 연결 서버(PeerJS)를 거치고, 게임 내용은 둘이 직접(WebRTC) 주고받는다. API 키 없음.
  var YT_CODE_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  var ytPeerId = (code) => `isle-yacht-${code.toLowerCase()}`;
  function ytLoadPeer() {
    if (window.Peer) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "peerjs.min.js";
      s.onload = () => res();
      s.onerror = () => rej(new Error("연결 도구를 못 불러왔어요"));
      document.head.append(s);
    });
  }
  async function ytPeerOpts() {
    let extra = {};
    try {
      extra = (await chrome.storage.local.get("yachtPeerServer")).yachtPeerServer || {};
    } catch {}
    return { debug: 0, ...extra };
  }
  function ytNetErr(e) {
    const t = e?.type || "";
    if (t === "peer-unavailable") return "그 코드의 방이 없어요. 코드를 다시 확인해 주세요";
    if (t === "network" || t === "server-error" || t === "socket-error" || t === "socket-closed") return "연결 서버에 닿지 않아요. 인터넷을 확인해 주세요";
    if (t === "browser-incompatible" || t === "webrtc") return "이 브라우저에서는 직접 연결이 안 돼요";
    return e?.message || "연결이 끊겼어요";
  }

  function yachtView(ctx) {
    const blank = () => ({});
    const SOLO = ["me", "mo"];
    /** 친구랑 할 때 섬 도 끼울지 (방장이 정한다) */
    let withPal = true;
    try {
      void chrome.storage.local
        .get("yachtWithPal")
        .then((r) => {
          if (typeof r.yachtWithPal === "boolean") withPal = r.yachtWithPal;
          drawLobby();
        })
        .catch(() => {});
    } catch {}
    const freshSolo = () => ({ order: SOLO, sc: { me: blank(), mo: blank() }, turn: "me", round: 1, over: false });
    const freshOnline = () =>
      withPal
        ? { order: ["a", "b", "mo"], sc: { a: blank(), b: blank(), mo: blank() }, turn: "a", round: 1, over: false }
        : { order: ["a", "b"], sc: { a: blank(), b: blank() }, turn: "a", round: 1, over: false };
    let st = freshSolo();
    let rec = { w: 0, l: 0, d: 0, best: 0 };
    let dice = [1, 2, 3, 4, 5];
    let held = [false, false, false, false, false];
    let rolls = 0;
    let rolling = false;
    let flash = null;
    let place = [];
    /** 이 화면에서 '나' 는 누구인가: 혼자면 me, 방장이면 a, 들어온 친구면 b */
    let self = "me";
    /** 온라인 연결 { role: "host"|"guest", peer, conn, code, live } */
    let net = null;
    let soloSaved = null;
    let banner = "";
    const guest = () => !!net && net.role === "guest";
    const upper = (sc) => ytUpperSum(sc);
    const bonusOf = (sc) => (upper(sc) >= 63 ? 35 : 0);
    const totalOf = (sc) => YT_CATS.reduce((a, c) => a + (sc[c] ?? 0), 0) + bonusOf(sc);
    const myTurn = () => st.turn === self && !st.over;
    const label = (k) => (k === self ? "나" : k === "mo" ? "섬" : k === "co" ? GM_AI : "친구");
    const kind = (k) => (k === self ? "me" : k === "mo" ? "mo" : "fr");
    const subj = (k) => (k === "mo" ? "섬 가" : k === "co" ? `${GM_AI}가` : k === self ? "내가" : "친구가");
    /** 🤖 AI끼리 보기 (코코 vs 섬) */
    let watch = false;
    let watchSaved = null;
    const isAI = (k) => k === "mo" || k === "co";
    const freshWatch = () => ({ order: ["co", "mo"], sc: { co: blank(), mo: blank() }, turn: "co", round: 1, over: false });

    // ── 화면 ──
    const title = h("div", { class: "yt-title" });
    const exitBtn = h("button", { class: "yt-exit", text: "새 게임", title: "지금 판 접고 새로 하기", onclick: () => askNewGame() });
    const helpBtn = h("button", { class: "yt-howto", text: "게임 방법", onclick: () => showHelp(!helpOpen) });
    const netBtn = h("button", { class: "yt-howto yt-netbtn", text: "👥 친구랑", onclick: () => (net?.live ? leaveNet("나왔어요") : showLobby(!lobbyOpen)) });
    const aiBtn = gmAiBtn(() => setWatch(!watch));
    const bar = h("div", { class: "yt-bar" }, ctx.gameBtn?.("yacht"), title, h("div", { class: "grow" }), aiBtn, netBtn, helpBtn, exitBtn);
    let helpOpen = false;
    let lobbyOpen = false;
    const mini = (ds) => h("span", { class: "yt-mini" }, ...ds.map((v) => h("i", { text: YT_FACES[v] })));
    const help = h(
      "div",
      { class: "yt-help" },
      h(
        "div",
        { class: "yt-help-head" },
        h("b", { text: "🎲 요트 다이스 — 게임 방법" }),
        h("div", { class: "grow" }),
        h("button", { class: "yt-x", text: "✕", title: "닫기", onclick: () => showHelp(false) }),
      ),
      h(
        "ol",
        { class: "yt-rules" },
        h("li", { text: "내 차례에 주사위 5개를 굴려요. 한 차례에 3번까지 굴릴 수 있어요." }),
        h("li", { text: "마음에 드는 주사위를 누르면 아래 받침으로 남겨 두고, 나머지만 다시 굴려요. (다시 누르면 판으로)" }),
        h("li", { text: "다 굴렸으면 점수판의 빈칸 하나를 골라 점수를 넣어요. 맞는 칸이 없으면 0점이라도 한 칸을 꼭 채워야 해요." }),
        h("li", { text: "돌아가며 13번씩 해서 합계가 제일 높은 사람이 이겨요. (👥 친구랑: 나 → 친구 순서, 섬 를 끼우면 그 다음 섬)" }),
      ),
      h(
        "div",
        { class: "yt-cats" },
        h("div", { class: "yt-cat sec" }, h("b", { text: "윗칸" }), h("span", { text: "에이스~헥사의 합이 63 이상이면 보너스 +35 (각 눈을 3개씩 모으면 딱 63)" })),
        ...[...YT_UPPER, ...YT_LOWER].map((c) => {
          const [txt, ex, pts] = YT_HELP[c[0]];
          return h("div", { class: "yt-cat" }, h("b", { text: c[1] }), h("span", { text: txt }), mini(ex), h("em", { text: `${pts}점` }));
        }),
      ),
    );
    // 👥 로비
    const codeBox = h("div", { class: "yt-code" });
    const copyBtn = h("button", { class: "yt-btn ghost", text: "코드 복사", onclick: () => copyCode() });
    const hostBtn = h("button", { class: "yt-btn", text: "방 만들기" });
    const codeIn = h("input", { class: "yt-codein", placeholder: "친구에게 받은 코드 6자리", maxlength: "6", spellcheck: "false", autocomplete: "off" });
    const joinBtn = h("button", { class: "yt-btn", text: "들어가기" });
    codeIn.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        void joinRoom(codeIn.value);
      }
      e.stopPropagation();
    });
    codeIn.addEventListener("input", () => {
      codeIn.value = codeIn.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    });
    const lobbyMsg = h("div", { class: "yt-lmsg" });
    const segMo = h("button", { class: "yt-seg", text: "🧙 섬 도 같이 (셋이)" });
    const segTwo = h("button", { class: "yt-seg", text: "👥 둘이서만" });
    const pickPal = (v) => {
      withPal = v;
      ctx.sound("tick");
      try {
        void chrome.storage.local.set({ yachtWithPal: v });
      } catch {}
      drawLobby();
    };
    segMo.addEventListener("click", () => pickPal(true));
    segTwo.addEventListener("click", () => pickPal(false));
    const lobby = h(
      "div",
      { class: "yt-help yt-lobby" },
      h(
        "div",
        { class: "yt-help-head" },
        h("b", { text: "👥 친구랑 온라인 요트" }),
        h("div", { class: "grow" }),
        h("button", { class: "yt-x", text: "✕", title: "닫기", onclick: () => showLobby(false) }),
      ),
      h(
        "div",
        { class: "yt-lcols" },
        h(
          "div",
          { class: "yt-lbox" },
          h("b", { text: "방 만들기" }),
          h("span", { text: "코드를 친구에게 보내 주세요. 친구가 들어오면 바로 시작해요." }),
          h("div", { class: "yt-segs" }, segMo, segTwo),
          hostBtn,
          codeBox,
          copyBtn,
        ),
        h("div", { class: "yt-lbox" }, h("b", { text: "친구 방에 들어가기" }), h("span", { text: "친구가 보낸 코드를 넣어요." }), codeIn, joinBtn),
      ),
      lobbyMsg,
      h("div", {
        class: "yt-lnote",
        text: "같은 와이파이가 아니어도 돼요 · 서로 찾을 때만 무료 공개 서버(PeerJS)를 거치고, 게임은 둘이 직접 주고받아요 · 회사·학교 망에서는 막힐 수 있어요 · 게임 중엔 이 탭(섬)을 닫지 마세요",
      }),
    );
    function showOverlay(which, on) {
      if (which === "help") {
        helpOpen = on;
        help.classList.toggle("on", on);
        helpBtn.classList.toggle("on", on);
        if (on && lobbyOpen) showOverlay("lobby", false);
      } else {
        lobbyOpen = on;
        lobby.classList.toggle("on", on);
        netBtn.classList.toggle("on", on);
        if (on && helpOpen) showOverlay("help", false);
      }
      ctx.relayout();
    }
    function showHelp(on) {
      showOverlay("help", on);
      ctx.sound(on ? "open" : "close");
      try {
        void chrome.storage.local.set({ yachtHelpSeen: true });
      } catch {}
    }
    function showLobby(on) {
      showOverlay("lobby", on);
      ctx.sound(on ? "open" : "close");
      drawLobby();
      if (on && !net) window.setTimeout(() => codeIn.focus(), 60);
    }
    const ava = (cls, t) => h("div", { class: `yt-ava ${cls}`, title: t }, h("i"), h("i"), h("b"));
    const meAva = ava("me", "나");
    const frAva = ava("fr", "친구");
    const moAva = h("div", { class: "yt-ava mo", title: "섬" });
    const heads = h("div", { class: "yt-heads" });
    const sheet = h("div", { class: "yt-sheet" });
    const felt = h("div", { class: "yt-felt" });
    const tray = h("div", { class: "yt-tray" }, felt);
    const rack = h("div", { class: "yt-rack" }, ...[0, 1, 2, 3, 4].map(() => h("i")));
    const rollBtn = h("button", { class: "yt-roll", onclick: () => playerRoll() });
    const note = h("div", { class: "yt-note" });
    const play = h("div", { class: "yt-play" }, tray, rack, rollBtn, note);
    const board = h("div", { class: "yt-board" }, heads, sheet);
    const card = h("div", { class: "card yacht-card yt-wood" }, bar, h("div", { class: "yt-main" }, board, play), help, lobby);
    const chat = gmChat(ctx, card, { game: "yacht", online: () => !!net?.live, send: (text) => send({ t: "chat", text }) });
    bar.insertBefore(chat.btn, aiBtn);
    const W = gmWatch(ctx, card, { onStop: () => setWatch(false) });
    function setWatch(on) {
      if (on === watch || net) return;
      gen++;
      palPlaying = false;
      if (on) {
        watchSaved = { st, dice, held, rolls };
        watch = true;
        self = "watch";
        st = freshWatch();
        held = [false, false, false, false, false];
        rolls = 0;
        place = [];
        W.show(true, `${GM_AI} vs 섬`);
        chat.mo(`${GM_AI}랑 한 판 할게! 잘 봐~`, true);
      } else {
        watch = false;
        self = "me";
        st = watchSaved?.st ?? freshSolo();
        dice = watchSaved?.dice ?? dice;
        held = watchSaved?.held ?? [false, false, false, false, false];
        rolls = watchSaved?.rolls ?? 0;
        watchSaved = null;
        place = [];
        W.show(false);
      }
      aiBtn.classList.toggle("on", watch);
      hideResult();
      ctx.sound("open");
      draw();
      if (isAI(st.turn) && !st.over) window.setTimeout(() => void palTurn(), 600);
    }
    // (우승 화면은 아래에서 만든 뒤 붙인다)
    const el = h("div", {}, card);
    // 주사위 한 면만 그리고, 구를 때는 납작해졌다 펴지며 (모서리로 넘어가는 것처럼) 눈이 바뀐다.
    // 3D(preserve-3d) 는 그래픽 카드 / 크롬 설정에 따라 주사위가 사라지거나 깨져서 쓰지 않는다.
    const faces = [];
    const tumbles = [[], [], [], [], []];
    const dieEls = [0, 1, 2, 3, 4].map((i) => {
      const f = h("div", { class: "yf f1" });
      for (let k = 0; k < 9; k++) f.append(h("i"));
      faces.push(f);
      const b = h("button", { class: "ydie", onclick: () => toggle(i) }, h("span", { class: "ysh" }), f);
      play.append(b);
      return b;
    });
    function setFace(i, v) {
      const f = faces[i];
      f.className = `yf f${v}`;
      const on = YT_PIPS[v];
      [...f.children].forEach((pip, k) => pip.classList.toggle("on", on.includes(k)));
    }
    /** 그 눈으로 맞춘다 (spin 이면 데굴데굴 여러 번 넘어가다가 그 눈에서 멈춤) */
    function orient(i, v, spin) {
      for (const t of tumbles[i]) window.clearTimeout(t);
      tumbles[i] = [];
      if (!spin) {
        setFace(i, v);
        return;
      }
      // 처음엔 빠르게, 점점 느리게 넘어간다
      let at = 0,
        gap = 60,
        last = 0;
      const steps = [];
      while (at + gap < 900) {
        steps.push([at, gap]);
        at += gap;
        gap *= 1.16;
      }
      steps.forEach(([t, g], n) => {
        const final = n === steps.length - 1;
        tumbles[i].push(
          window.setTimeout(() => {
            const axis = Math.random() < 0.5 ? "X" : "Y";
            faces[i].animate(
              [
                { transform: "scale(1)", filter: "brightness(1)" },
                { transform: `scale${axis}(.22)`, filter: "brightness(.78)", offset: 0.5 },
                { transform: "scale(1)", filter: "brightness(1)" },
              ],
              { duration: g, easing: "ease-in-out" },
            );
            tumbles[i].push(
              window.setTimeout(() => {
                let nv = v;
                if (!final) {
                  do nv = 1 + Math.floor(Math.random() * 6);
                  while (nv === last);
                }
                last = nv;
                setFace(i, nv);
              }, g / 2),
            );
          }, t),
        );
      });
    }
    /** 판 위 자리 흩뿌리기 (서로 안 겹치게) */
    function scatter() {
      const pr = play.getBoundingClientRect();
      const fr = felt.getBoundingClientRect();
      const cx = fr.left - pr.left + fr.width / 2;
      const cy = fr.top - pr.top + fr.height / 2;
      // 오각형 다섯 자리 + 살짝 흔들기 → 절대 안 겹친다
      const R = Math.min(fr.width / 2 - 30, 58);
      const a0 = Math.random() * Math.PI * 2;
      const pts = [0, 1, 2, 3, 4].map((k) => {
        const a = a0 + (k * Math.PI * 2) / 5 + (Math.random() - 0.5) * 0.35;
        const d = R * (0.82 + Math.random() * 0.22);
        return { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, rot: Math.round(Math.random() * 70 - 35) };
      });
      // 숫자 순서대로: 왼쪽에서 시작해 시계 방향으로 작은 눈 → 큰 눈
      const ang = (q) => (((Math.atan2(q.y - cy, q.x - cx) - Math.PI) % (Math.PI * 2)) + Math.PI * 4) % (Math.PI * 2);
      pts.sort((a, b) => ang(a) - ang(b));
      const order = [0, 1, 2, 3, 4].filter((i) => !held[i]).sort((a, b) => dice[a] - dice[b] || a - b);
      place = [];
      order.forEach((i, k) => {
        place[i] = pts[k];
      });
      [0, 1, 2, 3, 4].forEach((i) => {
        if (!place[i]) place[i] = pts[order.length + [0, 1, 2, 3, 4].filter((j) => held[j]).indexOf(i)] || pts[4];
      });
    }
    function placeDice() {
      const pr = play.getBoundingClientRect();
      const slots = [...rack.children].map((s) => {
        const r = s.getBoundingClientRect();
        return { x: r.left - pr.left + r.width / 2, y: r.top - pr.top + r.height / 2 };
      });
      if (place.length !== 5) scatter();
      // 받침에 남긴 주사위도 왼쪽부터 숫자 순서대로
      const keep = [0, 1, 2, 3, 4].filter((i) => held[i]).sort((a, b) => dice[a] - dice[b] || a - b);
      dieEls.forEach((b, i) => {
        const p = held[i] ? { ...slots[keep.indexOf(i)], rot: 0 } : place[i];
        b.style.left = `${p.x}px`;
        b.style.top = `${p.y}px`;
        b.style.setProperty("--rot", `${p.rot}deg`);
        b.classList.toggle("held", held[i]);
        b.classList.toggle("ghost", rolls === 0 && !rolling);
        b.disabled = !myTurn() || rolls === 0 || rolling;
      });
    }

    // ── 주고받기 ──
    function send(m) {
      const c = net?.conn;
      if (c && c.open) {
        try {
          c.send(m);
        } catch {}
      }
    }
    let syncQueued = false;
    /** 방장: 판이 바뀔 때마다 친구에게 그대로 보낸다 (한 틱에 한 번) */
    function sync() {
      if (!net || net.role !== "host" || !net.live || syncQueued) return;
      syncQueued = true;
      queueMicrotask(() => {
        syncQueued = false;
        send({ t: "state", st, dice, held, rolls });
      });
    }
    /** 소리 · 섬 표정을 친구 화면에서도 */
    function fx(sound, react) {
      if (sound) ctx.sound(sound);
      if (react) ctx.react(...react);
      if (net?.role === "host") send({ t: "fx", sound, react });
    }

    // ── 굴리기 ──
    /** 진짜처럼: 판 가장자리에서 던져져 → 데굴데굴 구르며 튀다가 → 멈춘 윗면이 나온 눈.
     *  given 이 있으면 (친구 화면) 방장이 굴린 그 눈 그대로 */
    function roll(given) {
      return new Promise((done) => {
        rolling = true;
        const free = [0, 1, 2, 3, 4].filter((i) => !held[i]);
        if (given) {
          dice = given.dice.slice();
          rolls = given.rolls;
        } else {
          rolls++;
          for (const i of free) dice[i] = 1 + Math.floor(Math.random() * 6);
          send({ t: "roll", dice, held, rolls });
        }
        for (const i of free) dieEls[i].classList.add("rolling");
        scatter();
        draw();
        const fr = felt.getBoundingClientRect();
        const pr = play.getBoundingClientRect();
        // 던지는 쪽 (판의 한쪽 가장자리)
        const ang = Math.random() * Math.PI * 2;
        const fx0 = fr.left - pr.left + fr.width / 2 + Math.cos(ang) * fr.width * 0.62;
        const fy0 = fr.top - pr.top + fr.height / 2 + Math.sin(ang) * fr.height * 0.62;
        ctx.sound("pop");
        const DUR = 1050;
        free.forEach((i, n) => {
          const b = dieEls[i];
          const p = place[i];
          const dx = fx0 - p.x + (Math.random() - 0.5) * 30;
          const dy = fy0 - p.y + (Math.random() - 0.5) * 30;
          const r0 = p.rot + (Math.random() < 0.5 ? -1 : 1) * (240 + Math.random() * 200);
          // 굴러오며 두어 번 통통
          b.animate(
            [
              { transform: `translate(${dx}px, ${dy}px) rotate(${r0}deg) scale(1.35)`, offset: 0 },
              { transform: `translate(${dx * 0.45}px, ${dy * 0.45}px) rotate(${(r0 + p.rot) / 2}deg) scale(1.12)`, offset: 0.35 },
              { transform: `translate(${dx * 0.12}px, ${dy * 0.12}px) rotate(${p.rot + 25}deg) scale(1)`, offset: 0.6 },
              { transform: `translate(${-dx * 0.03}px, ${-dy * 0.03}px) rotate(${p.rot - 6}deg) scale(1.05)`, offset: 0.78 },
              { transform: `translate(0px, 0px) rotate(${p.rot}deg) scale(1)`, offset: 1 },
            ],
            { duration: DUR + n * 40, easing: "cubic-bezier(.25,.75,.3,1)" },
          );
          orient(i, dice[i], true);
        });
        window.setTimeout(() => ctx.sound("tick"), DUR * 0.6);
        window.setTimeout(() => ctx.sound("blip"), DUR * 0.8);
        window.setTimeout(
          () => {
            for (const i of free) dieEls[i].classList.remove("rolling");
            rolling = false;
            if (yachtScore("yacht", dice) === 50) {
              yachtFx();
              chat.mo(st.turn === "mo" ? "요트!!! 내가 해냈어 🎉" : st.turn === self ? "헉 요트?! 대박…" : `${label(st.turn)} 요트라니!`, true);
            }
            // 구르는 동안 온 판 소식은 다 멈춘 뒤에 반영
            if (pending) {
              const m = pending;
              pending = null;
              applyState(m);
            } else draw();
            done();
          },
          DUR + free.length * 40 + 30,
        );
      });
    }
    async function playerRoll() {
      if (st.over) return net?.live ? askNewGame() : newGame(false);
      if (!myTurn() || rolls >= 3 || rolling) return;
      if (guest()) {
        send({ t: "roll" });
        rollBtn.disabled = true;
        return;
      }
      await roll();
      yachtWow();
    }
    function yachtWow() {
      if (yachtScore("yacht", dice) === 50 && st.sc[st.turn]?.yacht === void 0 && st.turn !== "mo") {
        ctx.sound("annoyed");
        ctx.react("question", void 0, 1800); // 섬: 헉!
      }
    }
    function toggle(i) {
      if (!myTurn() || rolls === 0 || rolling) return;
      held[i] = !held[i];
      ctx.sound(held[i] ? "tick" : "blip");
      if (guest()) send({ t: "hold", i, v: held[i] });
      draw();
    }
    function pickCell(cat) {
      if (!myTurn() || rolls === 0 || rolling || st.sc[self][cat] !== void 0) return;
      if (guest()) {
        // 미리 보여 주고, 방장이 넣은 판으로 맞춘다
        ctx.sound(yachtScore(cat, dice) === 0 ? "question" : "tick");
        send({ t: "score", cat });
        return;
      }
      score(self, cat);
    }
    function score(who, cat) {
      const sc = st.sc[who];
      const v = yachtScore(cat, dice);
      const hadBonus = bonusOf(sc);
      st = { ...st, sc: { ...st.sc, [who]: { ...sc, [cat]: v } } };
      flash = { who, cat };
      window.setTimeout(() => {
        flash = null;
        draw();
      }, 900);
      if (who === self) {
        ctx.sound(v === 0 ? "question" : v >= 30 ? "approve" : "tick");
        if (!hadBonus && bonusOf(st.sc[who])) ctx.sound("proud");
      } else if (who === "mo") {
        // 섬 의 표정
        if (cat === "yacht" && v === 50) fx("love", ["finished", "love", 2600]);
        else if (v === 0) fx("annoyed", ["error", void 0, 1400]);
        else if (v >= 25 || (!hadBonus && bonusOf(st.sc.mo))) fx("proud", ["finished", "proud", 1800]);
        else fx("wink", ["finished", "wink", 1200]);
      } else {
        // 친구가 넣었을 때
        ctx.sound(v === 0 ? "question" : v >= 30 ? "approve" : "tick");
        if (v >= 30) ctx.react("finished", "wink", 1200);
      }
      held = [false, false, false, false, false];
      rolls = 0;
      place = [];
      next(who);
    }
    function next(who) {
      const full = (sc) => YT_CATS.every((c) => sc[c] !== void 0);
      if (st.order.every((k) => full(st.sc[k]))) return finish();
      const i = st.order.indexOf(who);
      const nk = st.order[(i + 1) % st.order.length];
      const round = nk === st.order[0] ? st.round + 1 : st.round;
      if (round > 13) return finish();
      st = { ...st, turn: nk, round };
      save();
      draw();
      if (isAI(nk)) window.setTimeout(() => void palTurn(), W.ms(900));
    }
    const wait = (ms) => new Promise((r) => window.setTimeout(r, ms));
    let palPlaying = false;
    /** 판이 바뀌면(새 판 · 친구랑 ↔ 혼자) 하던 섬 차례는 그만 */
    let gen = 0;
    /** 섬 (또는 🤖 코코) 의 차례 */
    async function palTurn() {
      if (guest() || palPlaying || !isAI(st.turn) || st.over) return;
      palPlaying = true;
      const g = gen;
      const me2 = st.turn;
      if (me2 === "mo") fx("think", ["thinking", void 0, 15e3]);
      for (let r = 0; r < 3; r++) {
        await W.gate();
        if (g !== gen) return;
        await roll();
        await wait(W.ms(650));
        if (g !== gen) return;
        const left = 3 - rolls;
        const best = ytBestCat(dice, st.sc[me2]);
        // 이미 충분히 좋으면 멈춘다
        const great = (["yacht", "large"].includes(best.cat) && yachtScore(best.cat, dice) > 0) || (best.cat === "full" && yachtScore("full", dice) > 0 && left < 2);
        if (left === 0 || great) break;
        const keep = ytChooseHold(dice, st.sc[me2], left);
        if (keep.every(Boolean)) break;
        held = keep;
        if (keep.some(Boolean)) ctx.sound("tick");
        draw();
        await wait(W.ms(700));
        if (g !== gen) return;
      }
      await wait(W.ms(350));
      await W.gate();
      if (g !== gen) return;
      palPlaying = false;
      if (st.turn !== me2 || st.over) return;
      score(me2, ytBestCat(dice, st.sc[me2]).cat);
    }
    /** 순위 (같은 점수면 같은 등수) */
    function ranking() {
      const tot = st.order.map((k) => [k, totalOf(st.sc[k])]);
      const top = Math.max(...tot.map((t) => t[1]));
      const winners = tot.filter((t) => t[1] === top).map((t) => t[0]);
      return { tot, top, winners };
    }
    let newBest = false;
    function finish() {
      st = { ...st, over: true };
      newBest = false;
      if (!net && !watch) {
        const me = totalOf(st.sc.me);
        const mo = totalOf(st.sc.mo);
        newBest = me > rec.best && rec.w + rec.l + rec.d > 0;
        rec = { ...rec, w: rec.w + (me > mo ? 1 : 0), l: rec.l + (me < mo ? 1 : 0), d: rec.d + (me === mo ? 1 : 0), best: Math.max(rec.best, me) };
      }
      endFx();
      save();
      draw();
    }
    function endFx() {
      const { winners } = ranking();
      if (winners.length > 1 && winners.includes(self)) {
        ctx.sound("love");
        ctx.react("finished", "happy", 2200);
      } else if (winners.includes(self)) {
        ctx.sound("finish");
        // 섬 도 했으면 져서 시무룩, 구경만 했으면 같이 기뻐함
        if (st.order.includes("mo")) ctx.react("error", void 0, 2600);
        else ctx.react("finished", "happy", 2600);
      } else if (winners.includes("mo")) {
        ctx.sound("proud");
        ctx.react("finished", "proud", 2600);
      } else {
        ctx.sound("question");
        ctx.react("finished", "wink", 2200);
      }
      chat.mo(winners.includes("mo") && winners.length === 1 ? "내가 이겼다~ ✌️" : winners.includes(self) ? "축하해! 다음엔 안 질 거야" : "좋은 판이었어!", true);
      // 마지막 칸이 반짝이는 걸 보고 나서 우승 화면
      window.setTimeout(() => {
        if (st.over) showResult();
      }, 700);
      // 🤖 AI끼리면 잠깐 뒤에 다음 판
      if (watch) {
        const g = gen;
        window.setTimeout(async () => {
          await W.gate();
          if (g === gen && watch && st.over) newGame();
        }, W.ms(6e3));
      }
    }

    // ── 🏆 우승 화면 ──
    let resultOpen = false;
    const result = h("div", { class: "yt-result" });
    card.append(result);
    function showResult() {
      const { tot, top, winners } = ranking();
      const sorted = [...tot].sort((a, b) => b[1] - a[1]);
      const rankOf = (v) => sorted.findIndex((t) => t[1] === v) + 1;
      const iWon = winners.includes(self);
      const tie = winners.length > 1;
      const head = tie ? (iWon ? "공동 우승!" : "공동 우승") : iWon ? "우승!" : `${label(winners[0])} 우승`;
      const sub2 = tie ? `${winners.map(label).join(" · ")} 모두 ${top}점` : iWon ? `${top}점으로 1등이에요` : `${top}점 · 다음 판엔 꼭!`;
      const medal = ["", "🥇", "🥈", "🥉"];
      const rows = sorted.map(([k, v]) => {
        const r = rankOf(v);
        const sc = st.sc[k];
        const bits = [bonusOf(sc) ? "보너스 +35" : "", sc.yacht === 50 ? "요트!" : ""].filter(Boolean).join(" · ");
        const face = kind(k) === "mo" ? h("span", { class: "yt-ava mo res-mo" }) : h("span", { class: `yt-ava ${kind(k)}` }, h("i"), h("i"), h("b"));
        return h(
          "div",
          { class: `yt-rrow${r === 1 ? " win" : ""}${k === self ? " me" : ""}` },
          h("span", { class: "yt-rk", text: medal[r] || `${r}등` }),
          face,
          h("b", { class: "yt-rn", text: label(k) }),
          h("span", { class: "yt-rb", text: bits }),
          h("em", { class: "yt-rs", text: `${v}` }),
        );
      });
      const recLine =
        !net && !watch
          ? h("div", {
              class: `yt-rrec${newBest ? " best" : ""}`,
              text: newBest ? `✨ 새 최고 기록! ${rec.best}점 · ${rec.w}승 ${rec.l}패${rec.d ? ` ${rec.d}무` : ""}` : `최고 ${rec.best}점 · ${rec.w}승 ${rec.l}패${rec.d ? ` ${rec.d}무` : ""}`,
            })
          : null;
      result.replaceChildren(
        h(
          "div",
          { class: `yt-rbox${iWon ? " won" : ""}` },
          h("div", { class: "yt-rays" }),
          h("div", { class: "yt-trophy", text: iWon ? "🏆" : winners.includes("mo") && !tie ? "🧙" : "🎲" }),
          h("div", { class: "yt-rhead", text: head }),
          h("div", { class: "yt-rsub", text: sub2 }),
          h("div", { class: "yt-rlist" }, ...rows),
          recLine,
          h(
            "div",
            { class: "yt-racts" },
            h("button", {
              class: "yt-btn",
              text: "🎲 한 판 더",
              onclick: () => {
                hideResult();
                if (net?.live) askNewGame();
                else newGame();
              },
            }),
            h("button", { class: "yt-btn ghost", text: "점수판 보기", onclick: () => hideResult() }),
          ),
        ),
      );
      resultOpen = true;
      result.classList.add("on");
      ctx.relayout();
      if (iWon) {
        window.setTimeout(() => confetti(card, card.clientWidth / 2, 120, 140, 1.4), 150);
        window.setTimeout(() => confetti(card, card.clientWidth * 0.2, 60, 60, 0.9), 650);
        window.setTimeout(() => confetti(card, card.clientWidth * 0.8, 60, 60, 0.9), 900);
        ctx.sound("proud");
      }
    }
    function hideResult() {
      if (!resultOpen) return;
      resultOpen = false;
      result.classList.remove("on");
      ctx.relayout();
    }
    /** 🎉 색종이 — 카드 위에 잠깐 캔버스를 깔고 흩뿌린다 */
    function confetti(host, x, y, n = 90, spread = 1) {
      if (false) return;
      const W = host.clientWidth,
        H = host.clientHeight;
      if (!W || !H) return;
      const dpr = window.devicePixelRatio || 1;
      const c = h("canvas", { class: "yt-confetti" });
      c.width = W * dpr;
      c.height = H * dpr;
      host.append(c);
      const g = c.getContext("2d");
      g.scale(dpr, dpr);
      const COLORS = ["#f7c948", "#f0872a", "#e74c3c", "#2ecc71", "#5b8def", "#a78bfa", "#ff7eb6", "#ffffff"];
      const ps = Array.from({ length: n }, () => ({
        x,
        y,
        vx: (Math.random() - 0.5) * 11 * spread,
        vy: -(3 + Math.random() * 8) * spread,
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.4,
        w: 5 + Math.random() * 5,
        h: 3 + Math.random() * 3,
        c: COLORS[Math.floor(Math.random() * COLORS.length)],
        round: Math.random() < 0.25,
      }));
      const t0 = performance.now();
      const LIFE = 2200;
      const tick = (now) => {
        const t = now - t0;
        g.clearRect(0, 0, W, H);
        const fade = t > LIFE - 500 ? Math.max(0, (LIFE - t) / 500) : 1;
        for (const p of ps) {
          p.vy += 0.26;
          p.vx *= 0.985;
          p.x += p.vx;
          p.y += p.vy;
          p.r += p.vr;
          g.save();
          g.globalAlpha = fade;
          g.translate(p.x, p.y);
          g.rotate(p.r);
          g.fillStyle = p.c;
          if (p.round) {
            g.beginPath();
            g.arc(0, 0, p.h * 0.8, 0, Math.PI * 2);
            g.fill();
          } else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1);
          g.restore();
        }
        if (t < LIFE) requestAnimationFrame(tick);
        else c.remove();
      };
      requestAnimationFrame(tick);
    }
    /** 🎲 요트! — 다섯 개가 다 같은 눈이 나오면 (누가 굴렸든 모든 화면에서) */
    function yachtFx() {
      const fr = felt.getBoundingClientRect();
      const cr = card.getBoundingClientRect();
      const cx = fr.left - cr.left + fr.width / 2;
      const cy = fr.top - cr.top + fr.height / 2;
      const who = st.turn === self ? "" : `${label(st.turn)} · `;
      const fxEl = h(
        "div",
        { class: "yt-yfx" },
        h("div", { class: "yt-yrays" }),
        h("div", { class: "yt-yword", text: "YACHT!" }),
        h("div", { class: "yt-ysub", text: `${who}${YT_FACES[dice[0]].repeat(5)} 50점` }),
      );
      // 주사위보다 위에 오도록 판(tray) 안이 아니라 같은 층(play)에, 판 자리에 맞춰 얹는다
      const pr = play.getBoundingClientRect();
      const tr = tray.getBoundingClientRect();
      fxEl.style.cssText = `left:${tr.left - pr.left}px;top:${tr.top - pr.top}px;width:${tr.width}px;height:${tr.height}px`;
      play.append(fxEl);
      tray.classList.remove("shake");
      void tray.offsetWidth;
      tray.classList.add("shake");
      dieEls.forEach((b) => b.classList.add("gold"));
      ctx.sound("love");
      window.setTimeout(() => ctx.sound("proud"), 380);
      confetti(card, cx, cy, 110, 1.25);
      window.setTimeout(() => confetti(card, cx, cy - 20, 70, 1), 450);
      window.setTimeout(() => {
        fxEl.remove();
        tray.classList.remove("shake");
        dieEls.forEach((b) => b.classList.remove("gold"));
      }, 2400);
    }
    let sure = 0;
    function askNewGame() {
      // 하던 판이 있으면 한 번 더 눌러야 (섬 안에서는 확인 창이 막혀서)
      const started = st.order.some((k) => Object.keys(st.sc[k]).length > 0);
      if (!st.over && started && Date.now() - sure > 3e3) {
        sure = Date.now();
        exitBtn.textContent = "정말요? 한 번 더";
        exitBtn.classList.add("sure");
        window.setTimeout(() => {
          exitBtn.classList.remove("sure");
          draw();
        }, 3e3);
        return;
      }
      sure = 0;
      exitBtn.classList.remove("sure");
      if (guest()) {
        send({ t: "again" });
        return;
      }
      newGame();
    }
    function newGame() {
      gen++;
      palPlaying = false;
      window.setTimeout(() => {
        if (isAI(st.turn) && !st.over) void palTurn();
      }, 700);
      st = net ? freshOnline() : watch ? freshWatch() : freshSolo();
      held = [false, false, false, false, false];
      rolls = 0;
      place = [];
      ctx.sound("open");
      save();
      draw();
    }
    function save() {
      if (net || watch) return; // 온라인 판은 저장하지 않는다 (혼자 하던 판은 그대로 남아 있음)
      try {
        void chrome.storage.local.set({ yachtVs: { st, rec } });
      } catch {}
    }
    /** 예전 저장 모양 { me, mo, turn } → 지금 모양 */
    function upgrade(s) {
      if (!s) return null;
      if (s.order && s.sc) return s;
      return { order: SOLO, sc: { me: s.me || {}, mo: s.mo || {} }, turn: s.turn === "mo" ? "mo" : "me", round: s.round || 1, over: !!s.over };
    }
    async function load() {
      try {
        const { yachtVs } = await chrome.storage.local.get("yachtVs");
        if (yachtVs) {
          rec = { ...rec, ...yachtVs.rec };
          const s = upgrade(yachtVs.st);
          if (s && !s.over && !net) st = s;
        }
      } catch {}
      draw();
      if (isAI(st.turn)) void palTurn();
      try {
        const { yachtHelpSeen } = await chrome.storage.local.get("yachtHelpSeen");
        if (!yachtHelpSeen) showOverlay("help", true);
      } catch {}
    }

    // ── 👥 방 만들기 · 들어가기 ──
    function lobbySay(t, bad = false) {
      lobbyMsg.textContent = t;
      lobbyMsg.classList.toggle("bad", bad);
    }
    function drawLobby() {
      const waiting = net?.role === "host" && !net.live;
      codeBox.textContent = waiting && net.code ? net.code.split("").join(" ") : "";
      codeBox.classList.toggle("on", !!(waiting && net.ready));
      copyBtn.style.display = waiting && net.ready ? "" : "none";
      hostBtn.textContent = waiting ? "방 닫기" : "방 만들기";
      hostBtn.disabled = net?.role === "guest";
      const joining = net?.role === "guest" && !net.live;
      joinBtn.textContent = joining ? "취소" : "들어가기";
      joinBtn.disabled = net?.role === "host";
      codeIn.disabled = !!net;
      segMo.classList.toggle("on", withPal);
      segTwo.classList.toggle("on", !withPal);
      segMo.disabled = segTwo.disabled = net?.role === "guest";
    }
    hostBtn.addEventListener("click", () => {
      if (net?.role === "host" && !net.live) {
        leaveNet();
        lobbySay("");
      } else if (!net) void hostRoom();
    });
    joinBtn.addEventListener("click", () => {
      if (net?.role === "guest" && !net.live) {
        leaveNet();
        lobbySay("");
      } else if (!net) void joinRoom(codeIn.value);
    });
    function copyCode() {
      if (!net?.code) return;
      void navigator.clipboard.writeText(net.code).then(
        () => {
          ctx.sound("tick");
          lobbySay(`코드 ${net?.code ?? ""} 복사했어요 · 친구에게 보내 주세요`);
        },
        () => lobbySay("복사가 안 돼요. 코드를 직접 알려 주세요", true),
      );
    }
    function newCode() {
      let c = "";
      const r = crypto.getRandomValues(new Uint32Array(6));
      for (const x of r) c += YT_CODE_ABC[x % YT_CODE_ABC.length];
      return c;
    }
    async function hostRoom(tries = 0) {
      if (net && tries === 0) return;
      lobbySay("방을 여는 중…");
      try {
        await ytLoadPeer();
      } catch (e) {
        lobbySay(e.message, true);
        return;
      }
      const code = newCode();
      const peer = new window.Peer(ytPeerId(code), await ytPeerOpts());
      const me = { role: "host", peer, conn: null, code, live: false, ready: false };
      net = me;
      drawLobby();
      peer.on("open", () => {
        if (net !== me) return;
        me.ready = true;
        lobbySay("친구를 기다리는 중… 친구가 코드를 넣으면 바로 시작해요");
        ctx.sound("pop");
        drawLobby();
      });
      peer.on("connection", (c) => {
        if (net !== me) return c.close();
        if (me.conn) {
          c.on("open", () => {
            c.send({ t: "full" });
            window.setTimeout(() => c.close(), 400);
          });
          return;
        }
        me.conn = c;
        wire(c, me);
        c.on("open", () => {
          if (net !== me) return;
          startOnline();
        });
      });
      peer.on("error", (e) => {
        if (net !== me) return;
        if (e.type === "unavailable-id" && tries < 3) {
          peer.destroy();
          net = null;
          void hostRoom(tries + 1);
          return;
        }
        if (me.live) return lostFriend(ytNetErr(e));
        leaveNet();
        lobbySay(ytNetErr(e), true);
        ctx.sound("error");
      });
      peer.on("disconnected", () => {
        // 서버와만 끊긴 것 — 친구와의 직접 연결은 살아 있을 수 있다
        if (net === me && !me.live)
          try {
            peer.reconnect();
          } catch {}
      });
    }
    async function joinRoom(raw) {
      if (net) return;
      const code = String(raw || "")
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "");
      if (code.length !== 6) {
        lobbySay("코드는 6자리예요", true);
        ctx.sound("error");
        codeIn.focus();
        return;
      }
      lobbySay("친구 방을 찾는 중…");
      try {
        await ytLoadPeer();
      } catch (e) {
        lobbySay(e.message, true);
        return;
      }
      const peer = new window.Peer(await ytPeerOpts());
      const me = { role: "guest", peer, conn: null, code, live: false };
      net = me;
      drawLobby();
      const giveUp = window.setTimeout(() => {
        if (net === me && !me.live) {
          leaveNet();
          lobbySay("방을 못 찾았어요. 코드가 맞는지, 친구가 방을 열어 두었는지 확인해 주세요", true);
          ctx.sound("error");
        }
      }, 15e3);
      peer.on("open", () => {
        if (net !== me) return;
        const c = peer.connect(ytPeerId(code), { reliable: true, serialization: "json" });
        me.conn = c;
        wire(c, me);
        c.on("open", () => {
          if (net === me) lobbySay("연결됐어요! 판을 받는 중…");
        });
      });
      peer.on("error", (e) => {
        if (net !== me) return;
        window.clearTimeout(giveUp);
        if (me.live) return lostFriend(ytNetErr(e));
        leaveNet();
        lobbySay(ytNetErr(e), true);
        ctx.sound("error");
      });
      me.giveUp = giveUp;
    }
    function wire(c, me) {
      c.on("data", (m) => {
        if (net === me && m && typeof m === "object") onData(m);
      });
      c.on("close", () => {
        if (net === me) lostFriend("친구와 연결이 끊겼어요");
      });
      c.on("error", () => {
        if (net === me) lostFriend("친구와 연결이 끊겼어요");
      });
    }
    function startOnline() {
      if (!soloSaved) soloSaved = { st, dice, held, rolls };
      gen++;
      palPlaying = false;
      self = "a";
      net.live = true;
      st = freshOnline();
      held = [false, false, false, false, false];
      rolls = 0;
      place = [];
      banner = "";
      showOverlay("lobby", false);
      ctx.sound("approve");
      ctx.react("finished", "happy", 1600);
      send({ t: "hello" });
      draw();
    }
    let pending = null;
    function applyState(m) {
      if (rolling) {
        pending = m;
        st = m.st;
        return;
      }
      const wasOver = st.over;
      const prevTurn = st.turn;
      st = m.st;
      dice = m.dice;
      held = m.held;
      rolls = m.rolls;
      if (prevTurn !== st.turn) place = [];
      draw();
      if (!wasOver && st.over && net?.live) endFx();
    }
    function onData(m) {
      if (m.t === "chat" && typeof m.text === "string") return chat.add("fr", m.text.slice(0, 120));
      if (net.role === "host") {
        const theirs = st.turn === "b" && !st.over;
        if (m.t === "roll" && theirs && rolls < 3 && !rolling) void roll().then(yachtWow);
        else if (m.t === "hold" && theirs && rolls > 0 && !rolling && m.i >= 0 && m.i < 5) {
          held[m.i] = !!m.v;
          draw();
        } else if (m.t === "score" && theirs && rolls > 0 && !rolling && YT_CATS.includes(m.cat) && st.sc.b[m.cat] === void 0) score("b", m.cat);
        else if (m.t === "again") newGame();
        else sync();
        return;
      }
      // 친구(들어온 쪽)
      if (m.t === "state") {
        if (!net.live) {
          net.live = true;
          window.clearTimeout(net.giveUp);
          if (!soloSaved) soloSaved = { st, dice, held, rolls };
          self = "b";
          banner = "";
          showOverlay("lobby", false);
          ctx.sound("approve");
          ctx.react("finished", "happy", 1600);
        }
        applyState(m);
      } else if (m.t === "roll") {
        held = m.held;
        void roll(m);
      } else if (m.t === "fx") {
        if (m.sound) ctx.sound(m.sound);
        if (Array.isArray(m.react)) ctx.react(...m.react.map((x) => x ?? void 0));
      } else if (m.t === "full") {
        leaveNet();
        lobbySay("그 방은 벌써 둘이 하고 있어요", true);
        ctx.sound("error");
      }
    }
    function lostFriend(why) {
      const was = net?.live;
      leaveNet(why);
      if (!was) {
        lobbySay(why, true);
        return;
      }
      ctx.sound("error");
    }
    /** 연결을 끊고 혼자 하던 판으로 돌아간다 */
    function leaveNet(why = "") {
      const n = net;
      net = null;
      if (n) {
        window.clearTimeout(n.giveUp);
        try {
          n.conn?.close();
        } catch {}
        try {
          n.peer?.destroy();
        } catch {}
      }
      const was = self !== "me";
      if (was) gen++;
      self = "me";
      pending = null;
      palPlaying = false;
      if (was) {
        const back = soloSaved;
        soloSaved = null;
        st = back?.st ?? freshSolo();
        dice = back?.dice ?? dice;
        held = back?.held ?? [false, false, false, false, false];
        rolls = back?.rolls ?? 0;
        place = [];
        banner = why ? `👥 ${why} · 다시 섬 랑 해요` : "";
        if (banner)
          window.setTimeout(() => {
            banner = "";
            draw();
          }, 6e3);
      }
      drawLobby();
      draw();
      if (isAI(st.turn)) void palTurn();
    }

    // ── 그리기 ──
    function cell(k, cat) {
      const sc = st.sc[k];
      const done = sc[cat] !== void 0;
      const can = k === self && myTurn() && rolls > 0 && !rolling && !done;
      const pv = can ? yachtScore(cat, dice) : null;
      const cls = [
        "yt-c",
        kind(k),
        done ? "done" : "",
        can ? "can" : "",
        can && pv === 0 ? "zero" : "",
        flash && flash.who === k && flash.cat === cat ? "flash" : "",
        st.turn === k && !st.over ? "turn" : "",
      ]
        .filter(Boolean)
        .join(" ");
      return h(
        can ? "button" : "span",
        { class: cls, onclick: can ? () => pickCell(cat) : void 0, title: can ? `${YT_TIP[cat]} · 여기에 ${pv}점` : void 0 },
        done ? String(sc[cat]) : pv != null ? String(pv) : "",
      );
    }
    let tipCat = null;
    function line(cat, lab) {
      const r = h("div", { class: "yt-r", title: YT_TIP[cat] }, h("span", { class: "yt-l", text: lab }), ...st.order.map((k) => cell(k, cat)));
      r.addEventListener("mouseenter", () => {
        tipCat = cat;
        drawNote();
      });
      r.addEventListener("mouseleave", () => {
        if (tipCat === cat) tipCat = null;
        drawNote();
      });
      return r;
    }
    // 점수판을 다시 그리면 줄이 바뀌어 mouseleave 가 안 온다 → 점수판 밖으로 나가면 설명 끄기
    sheet.addEventListener("mouseleave", () => {
      tipCat = null;
      drawNote();
    });
    const catName = (c) => [...YT_UPPER, ...YT_LOWER].find((x) => x[0] === c)?.[1] ?? c;
    function drawNote() {
      if (tipCat) {
        const [txt, ex, pts] = YT_HELP[tipCat];
        note.replaceChildren(h("b", { text: catName(tipCat) }), h("span", { text: ` ${txt} · 예) ` }), mini(ex), h("span", { text: ` → ${pts}점` }));
        note.classList.add("tip");
        return;
      }
      note.classList.remove("tip");
      if (banner) {
        note.textContent = banner;
        return;
      }
      if (net?.live) {
        const who = st.order.includes("mo") ? "👥 친구 · 섬 랑" : "👥 친구랑 둘이서";
        note.textContent = st.over ? `${who} · 한 판 더 하려면 아래 버튼` : `${st.round} / 13 라운드 · ${who}` + (myTurn() && rolls > 0 && rolls < 3 ? " · 남길 주사위를 눌러요" : "");
        return;
      }
      if (watch) {
        note.textContent = st.over ? `🤖 ${GM_AI} vs 섬 · 곧 다음 판` : `🤖 ${GM_AI} vs 섬 · ${st.round} / 13 라운드`;
        return;
      }
      note.textContent = st.over
        ? `최고 ${rec.best}점 · ${rec.w}승 ${rec.l}패${rec.d ? ` ${rec.d}무` : ""}`
        : `${st.round} / 13 라운드` + (myTurn() && rolls > 0 && rolls < 3 ? " · 남길 주사위를 눌러요" : "") + " · 칸에 마우스를 올리면 설명";
    }
    function sumLine(lab, vals, cls) {
      return h("div", { class: `yt-r ${cls}` }, h("span", { class: "yt-l", text: lab }), ...vals.map((v) => h("span", { class: "yt-c", text: v })));
    }
    function overTitle() {
      const { tot, winners } = ranking();
      const score = tot.map((t) => t[1]).join(" : ");
      if (winners.length > 1) return winners.includes(self) ? `공동 1등! ${score}` : `비겼어요 ${score}`;
      if (winners[0] === self) return `🎉 이겼어요! ${score}`;
      return `${subj(winners[0])} 이겼어요 ${score}`;
    }
    function draw() {
      if (!st.over && resultOpen) hideResult();
      const n = st.order.length;
      board.classList.toggle("n3", n === 3);
      title.textContent = st.over ? overTitle() : myTurn() ? "내 차례예요" : `${label(st.turn)} 차례예요`;
      bar.classList.toggle("mo", st.turn === "mo" && !st.over);
      aiBtn.disabled = !!net;
      netBtn.disabled = watch;
      bar.classList.toggle("fr", kind(st.turn) === "fr" && !st.over);
      heads.replaceChildren(
        h("span"),
        ...st.order.map((k) => {
          const a = kind(k) === "me" ? meAva : kind(k) === "fr" ? frAva : moAva;
          a.title = label(k);
          a.classList.toggle("on", st.turn === k && !st.over);
          return a;
        }),
      );
      netBtn.textContent = net?.live ? "👥 나가기" : net ? "👥 연결 중…" : "👥 친구랑";
      netBtn.title = net?.live ? "친구와의 판을 끝내고 섬 랑 하기" : "친구랑 온라인으로 (나 · 친구 · 섬)";
      if (!exitBtn.classList.contains("sure")) exitBtn.textContent = st.over ? (net?.live ? "한 판 더" : `${rec.w}승 ${rec.l}패${rec.d ? ` ${rec.d}무` : ""}`) : "새 게임";
      const sc = (k) => st.sc[k];
      sheet.replaceChildren(
        ...YT_UPPER.map((u) => line(u[0], u[1])),
        sumLine(
          "소계",
          st.order.map((k) => `${upper(sc(k))}`),
          "sub",
        ),
        sumLine(
          "보너스",
          st.order.map((k) => (bonusOf(sc(k)) ? "+35" : k === self ? `${Math.max(0, 63 - upper(sc(k)))} 남음` : "")),
          "sub bonus",
        ),
        ...YT_LOWER.map((l) => line(l[0], l[1])),
        sumLine(
          "합계",
          st.order.map((k) => String(totalOf(sc(k)))),
          "total",
        ),
      );
      rollBtn.textContent = watch
        ? st.over
          ? "🎲 다음 판 보기"
          : `${subj(st.turn)} 굴리는 중…`
        : st.over
          ? "🎲 한 판 더"
          : myTurn()
            ? rolls >= 3
              ? "칸을 골라요"
              : `굴리기 (${rolls + 1}/3)`
            : `${subj(st.turn)} 굴리는 중…`;
      rollBtn.disabled = !st.over && (!myTurn() || rolls >= 3 || rolling);
      drawNote();
      if (!rolling) dieEls.forEach((b, i) => orient(i, dice[i], false));
      placeDice();
      ctx.relayout();
      sync();
    }

    drawLobby();
    void load();
    return {
      id: "yacht",
      el,
      height: () => 426,
      wash: () => "#10B981",
      // 앱의 진짜 섬 가 점수판의 '섬' 자리에 앉는다 (상대 선수)
      bot: () => spotOf(),
      panelBot: () => spotOf(),
      state: () => (st.turn === "mo" && !st.over ? "thinking" : "idle"),
      chatOpen: () => chat.isOpen(),
      inGame: () => !!net,
      watching: () => watch,
      stopWatch: () => setWatch(false),
      enter() {
        window.requestAnimationFrame(() => {
          place = [];
          draw();
        });
        if (isAI(st.turn)) void palTurn();
      },
      leave() {},
      key(e) {
        if (e.target instanceof HTMLInputElement) return false;
        if ((helpOpen || lobbyOpen) && e.key === "Escape") {
          if (helpOpen) showHelp(false);
          else showLobby(false);
          return true;
        }
        if (helpOpen && (e.key === " " || e.key === "Enter")) {
          showHelp(false);
          return true;
        }
        if (lobbyOpen) return false;
        if (resultOpen && e.key === "Escape") {
          hideResult();
          return true;
        }
        if (e.key === " " || e.key === "Enter") {
          void playerRoll();
          return true;
        }
        const k = Number(e.key);
        if (k >= 1 && k <= 5) {
          toggle(k - 1);
          return true;
        }
        return false;
      },
    };
    function spotOf() {
      const vr = el.parentElement?.getBoundingClientRect();
      // 게임 방법 · 친구랑 창을 보는 동안은 그 창 오른쪽 위 (✕ 옆)에서 알려 주는 것처럼
      if (resultOpen && vr) {
        const m = result.querySelector(".res-mo");
        const r2 = (m ?? result.querySelector(".yt-rbox"))?.getBoundingClientRect();
        if (m && r2?.width) return { x: r2.left - vr.left + r2.width / 2, y: r2.top - vr.top + r2.height / 2, d: 26 };
        if (r2?.width) return { x: r2.right - vr.left - 30, y: r2.top - vr.top + 34, d: 34 };
      }
      const over = helpOpen ? help : lobbyOpen ? lobby : null;
      const r = (over ? over.querySelector(".yt-x") : moAva).getBoundingClientRect();
      if (over && vr && r.width) return { x: r.left - vr.left - 30, y: r.top - vr.top + r.height / 2 + 2, d: 28 };
      if (!vr || !r.width) {
        // 둘이서 할 때 섬 는 판 오른쪽 위에서 구경
        const t = tray.getBoundingClientRect();
        if (vr && t.width) return { x: t.right - vr.left - 6, y: t.top - vr.top + 22, d: 30 };
        return { x: 560, y: 70, d: 30 };
      }
      return { x: r.left - vr.left + r.width / 2, y: r.top - vr.top + r.height / 2, d: Math.min(r.width, r.height) * 1.05 };
    }
  }

  // src/app/views/arcade.ts — 🧱 블록 쌓기 (TETR.IO 같은 손맛) · 🔤 끝말잇기 · 혼자 / 섬 / AI끼리 / 친구랑
  var arStore = {
    async get(k, d) {
      try {
        return (await chrome.storage.local.get(k))[k] ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        void chrome.storage.local.set({ [k]: v });
      } catch {}
    },
  };
  function arSpot(el, target, d = 44) {
    const vr = el.parentElement?.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    if (!vr || !r.width) return { x: 560, y: 90, d: 40 };
    return { x: r.left - vr.left + r.width / 2, y: r.top - vr.top + r.height / 2, d };
  }

  function ttRotate(m, dir) {
    const n = m.length;
    const out = m.map((row) => row.slice());
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) out[y][x] = dir > 0 ? m[n - 1 - x][y] : m[x][n - 1 - y];
    return out;
  }

  // ── 🧱 블록 쌓기 (TETR.IO 같은 손맛) ──────────────────────────────────
  // SRS 회전 + 벽 차기 · 180° 회전 · 7-bag · 보관 · 다음 5개 · 잠금 지연(최대 15번 연장)
  // DAS / ARR / SDF 를 직접 맞추는 부드러운 키 (키를 뗄 때까지 정확히) · T-스핀 · 백투백 · 콤보 · 쓰레기 줄 공격
  var TS_COLS = 10;
  var TS_ROWS = 22;
  var TS_HIDE = 2;
  var TS_PIECES = {
    I: {
      c: "#3fd5e8",
      m: [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ],
    },
    O: {
      c: "#f5cf3b",
      m: [
        [1, 1],
        [1, 1],
      ],
    },
    T: {
      c: "#b05ef0",
      m: [
        [0, 1, 0],
        [1, 1, 1],
        [0, 0, 0],
      ],
    },
    S: {
      c: "#5fd068",
      m: [
        [0, 1, 1],
        [1, 1, 0],
        [0, 0, 0],
      ],
    },
    Z: {
      c: "#f0525a",
      m: [
        [1, 1, 0],
        [0, 1, 1],
        [0, 0, 0],
      ],
    },
    J: {
      c: "#4b6ff0",
      m: [
        [1, 0, 0],
        [1, 1, 1],
        [0, 0, 0],
      ],
    },
    L: {
      c: "#f2913a",
      m: [
        [0, 0, 1],
        [1, 1, 1],
        [0, 0, 0],
      ],
    },
    G: { c: "#6b7184" },
  };
  // SRS 벽 차기 (x 오른쪽 + · y 위쪽 + 기준 → 우리 판은 y 아래가 + 라서 빼서 씀)
  var TS_KJ = {
    "01": [
      [0, 0],
      [-1, 0],
      [-1, 1],
      [0, -2],
      [-1, -2],
    ],
    10: [
      [0, 0],
      [1, 0],
      [1, -1],
      [0, 2],
      [1, 2],
    ],
    12: [
      [0, 0],
      [1, 0],
      [1, -1],
      [0, 2],
      [1, 2],
    ],
    21: [
      [0, 0],
      [-1, 0],
      [-1, 1],
      [0, -2],
      [-1, -2],
    ],
    23: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, -2],
      [1, -2],
    ],
    32: [
      [0, 0],
      [-1, 0],
      [-1, -1],
      [0, 2],
      [-1, 2],
    ],
    30: [
      [0, 0],
      [-1, 0],
      [-1, -1],
      [0, 2],
      [-1, 2],
    ],
    "03": [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, -2],
      [1, -2],
    ],
  };
  var TS_KI = {
    "01": [
      [0, 0],
      [-2, 0],
      [1, 0],
      [-2, -1],
      [1, 2],
    ],
    10: [
      [0, 0],
      [2, 0],
      [-1, 0],
      [2, 1],
      [-1, -2],
    ],
    12: [
      [0, 0],
      [-1, 0],
      [2, 0],
      [-1, 2],
      [2, -1],
    ],
    21: [
      [0, 0],
      [1, 0],
      [-2, 0],
      [1, -2],
      [-2, 1],
    ],
    23: [
      [0, 0],
      [2, 0],
      [-1, 0],
      [2, 1],
      [-1, -2],
    ],
    32: [
      [0, 0],
      [-2, 0],
      [1, 0],
      [-2, -1],
      [1, 2],
    ],
    30: [
      [0, 0],
      [1, 0],
      [-2, 0],
      [1, -2],
      [-2, 1],
    ],
    "03": [
      [0, 0],
      [-1, 0],
      [2, 0],
      [-1, 2],
      [2, -1],
    ],
  };
  var TS_K180 = [
    [0, 0],
    [0, 1],
    [1, 1],
    [-1, 1],
    [1, 0],
    [-1, 0],
    [0, -1],
  ];
  var TS_ATTACK = { 1: 0, 2: 1, 3: 2, 4: 4 };
  var TS_TSPIN = { 1: 2, 2: 4, 3: 6 };
  var TS_COMBO = [0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4, 4, 5];
  var TS_STATES = {};
  for (const [t, p] of Object.entries(TS_PIECES)) {
    if (!p.m) continue;
    const s = [p.m];
    for (let i = 1; i < 4; i++) s.push(ttRotate(s[i - 1], 1));
    TS_STATES[t] = s.map((m) => {
      const cells = [];
      for (let y = 0; y < m.length; y++) for (let x = 0; x < m.length; x++) if (m[y][x]) cells.push([x, y]);
      return cells;
    });
  }
  function tsRng(seed) {
    let a = seed >>> 0 || 1;
    return () => {
      a |= 0;
      a = (a + 1831565813) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** 한 사람 판 (화면과 상관없는 규칙만) */
  var TsGame = class {
    constructor(seed, o = {}) {
      this.rng = tsRng(seed);
      this.garbRng = tsRng(seed ^ 2654435769);
      this.board = Array.from({ length: TS_ROWS }, () => Array(TS_COLS).fill(0));
      this.bag = [];
      this.queue = [];
      this.hold = null;
      this.canHold = true;
      this.cur = null;
      this.dead = false;
      this.lines = 0;
      this.pieces = 0;
      this.attack = 0;
      this.score = 0;
      this.combo = -1;
      this.b2b = -1;
      this.garbage = [];
      this.time = 0;
      this.grav = 0;
      this.lockT = 0;
      this.resets = 0;
      this.lowest = 0;
      this.lastRot = false;
      this.lastKick = 0;
      this.msPerRow = o.msPerRow ?? 1e3;
      this.onEvent = o.onEvent ?? (() => {});
      while (this.queue.length < 6) this.queue.push(this.nextBag());
      this.spawn();
    }
    nextBag() {
      if (!this.bag.length) {
        const b = ["I", "O", "T", "S", "Z", "J", "L"];
        for (let i = b.length - 1; i > 0; i--) {
          const j = Math.floor(this.rng() * (i + 1));
          [b[i], b[j]] = [b[j], b[i]];
        }
        this.bag = b;
      }
      return this.bag.pop();
    }
    spawn(t) {
      if (!t) {
        t = this.queue.shift();
        this.queue.push(this.nextBag());
      }
      const size = TS_PIECES[t].m.length;
      this.cur = { t, r: 0, x: Math.floor((TS_COLS - size) / 2), y: t === "I" ? 0 : 1 };
      this.grav = 0;
      this.lockT = 0;
      this.resets = 0;
      this.lowest = this.cur.y;
      this.lastRot = false;
      if (!this.fits(this.cur)) {
        this.cur.y--;
        if (!this.fits(this.cur)) return this.die();
      }
      if (this.fits(this.cur, 0, 1)) this.cur.y++;
    }
    fits(p, dx = 0, dy = 0, r = p.r) {
      for (const [cx, cy] of TS_STATES[p.t][r]) {
        const x = p.x + cx + dx;
        const y = p.y + cy + dy;
        if (x < 0 || x >= TS_COLS || y >= TS_ROWS) return false;
        if (y >= 0 && this.board[y][x]) return false;
      }
      return true;
    }
    grounded() {
      return !this.fits(this.cur, 0, 1);
    }
    touched() {
      if (this.grounded() && this.resets < 15) {
        this.lockT = 0;
        this.resets++;
      }
    }
    move(dx) {
      if (this.dead || !this.fits(this.cur, dx, 0)) return false;
      this.cur.x += dx;
      this.lastRot = false;
      this.touched();
      return true;
    }
    rotate(dir) {
      if (this.dead || this.cur.t === "O") return false;
      const from = this.cur.r;
      const to = (from + (dir === 2 ? 2 : dir) + 4) % 4;
      const kicks = dir === 2 ? TS_K180 : (this.cur.t === "I" ? TS_KI : TS_KJ)[`${from}${to}`];
      for (let i = 0; i < kicks.length; i++) {
        const [kx, ky] = kicks[i];
        if (this.fits(this.cur, kx, -ky, to)) {
          this.cur.x += kx;
          this.cur.y -= ky;
          this.cur.r = to;
          this.lastRot = true;
          this.lastKick = i;
          this.touched();
          this.onEvent({ k: "rot" });
          return true;
        }
      }
      return false;
    }
    doHold() {
      if (this.dead || !this.canHold) return false;
      const t = this.cur.t;
      if (this.hold) this.spawn(this.hold);
      else this.spawn();
      this.hold = t;
      this.canHold = false;
      this.onEvent({ k: "hold" });
      return true;
    }
    ghostY() {
      let d = 0;
      while (this.fits(this.cur, 0, d + 1)) d++;
      return this.cur.y + d;
    }
    stepDown() {
      if (this.fits(this.cur, 0, 1)) {
        this.cur.y++;
        this.lastRot = false;
        if (this.cur.y > this.lowest) {
          this.lowest = this.cur.y;
          this.resets = 0;
          this.lockT = 0;
        }
        return true;
      }
      return false;
    }
    hardDrop() {
      if (this.dead) return;
      let n = 0;
      while (this.stepDown()) n++;
      this.score += n * 2;
      this.lock(true);
    }
    /** dt 만큼 시간 흐르기 · soft: 소프트 드롭 중이면 한 줄 내려가는 데 걸리는 ms (0 = 바로 바닥) */
    update(dt, soft = null) {
      if (this.dead) return;
      this.time += dt;
      const ms = soft == null ? this.msPerRow : Math.min(this.msPerRow, soft);
      if (soft === 0) {
        while (this.stepDown()) this.score++;
      } else {
        this.grav += dt / ms;
        while (this.grav >= 1) {
          this.grav -= 1;
          if (!this.stepDown()) {
            this.grav = 0;
            break;
          }
          if (soft != null) this.score++;
        }
      }
      if (this.grounded()) {
        this.lockT += dt;
        if (this.lockT >= 500) this.lock(false);
      } else this.lockT = 0;
    }
    tspin() {
      if (this.cur.t !== "T" || !this.lastRot) return null;
      const { x, y, r } = this.cur;
      const filled = (cx, cy) => cx < 0 || cx >= TS_COLS || cy >= TS_ROWS || (cy >= 0 && !!this.board[cy][cx]);
      const c = [filled(x, y), filled(x + 2, y), filled(x + 2, y + 2), filled(x, y + 2)];
      if (c.filter(Boolean).length < 3) return null;
      const front = [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
      ][r];
      return (c[front[0]] && c[front[1]]) || this.lastKick === 4 ? "full" : "mini";
    }
    lock(hard) {
      const p = this.cur;
      const spin = this.tspin();
      let above = true;
      for (const [cx, cy] of TS_STATES[p.t][p.r]) {
        const y = p.y + cy;
        if (y >= 0) this.board[y][p.x + cx] = p.t;
        if (y >= TS_HIDE) above = false;
      }
      this.pieces++;
      let cleared = 0;
      for (let y = TS_ROWS - 1; y >= 0; y--) {
        if (this.board[y].every(Boolean)) {
          this.board.splice(y, 1);
          this.board.unshift(Array(TS_COLS).fill(0));
          cleared++;
          y++;
        }
      }
      let atk = 0;
      if (cleared) {
        this.combo++;
        const special = cleared === 4 || (spin === "full" && cleared > 0);
        atk = spin === "full" ? TS_TSPIN[cleared] : spin === "mini" ? Math.max(0, cleared - 1) : TS_ATTACK[cleared];
        if (special) {
          this.b2b++;
          if (this.b2b > 0) atk += 1;
        } else this.b2b = -1;
        atk += TS_COMBO[Math.min(this.combo, TS_COMBO.length - 1)];
        const pc = this.board.every((row) => row.every((v) => !v));
        if (pc) atk += 10;
        this.lines += cleared;
        this.score += [0, 100, 300, 500, 800][cleared] * (spin === "full" ? 2 : 1) + Math.max(0, this.combo) * 50;
        // 받을 쓰레기 줄부터 지운다
        let left = atk;
        while (left > 0 && this.garbage.length) {
          const g2 = this.garbage[0];
          const used = Math.min(left, g2.n);
          g2.n -= used;
          left -= used;
          if (!g2.n) this.garbage.shift();
        }
        this.attack += atk;
        this.onEvent({ k: "clear", lines: cleared, spin, combo: this.combo, b2b: this.b2b, pc, atk, send: left });
      } else {
        this.combo = -1;
        // 안 지웠으면 쌓인 쓰레기 줄이 올라온다 (한 번에 최대 8줄)
        let room = 8;
        while (room > 0 && this.garbage.length) {
          const g2 = this.garbage[0];
          const n = Math.min(room, g2.n);
          for (let i = 0; i < n; i++) {
            const top = this.board.shift();
            if (top.some(Boolean)) above = true;
            const row = Array(TS_COLS).fill("G");
            row[g2.col] = 0;
            this.board.push(row);
          }
          g2.n -= n;
          room -= n;
          if (!g2.n) this.garbage.shift();
          this.onEvent({ k: "garbage", n });
        }
        this.onEvent({ k: "lock", hard });
      }
      if (above && !cleared) return this.die();
      this.canHold = true;
      this.spawn();
    }
    receive(n) {
      if (n <= 0 || this.dead) return;
      this.garbage.push({ n, col: Math.floor(this.garbRng() * TS_COLS) });
      this.onEvent({ k: "incoming", n });
    }
    die() {
      if (this.dead) return;
      this.dead = true;
      this.onEvent({ k: "dead" });
    }
    pending() {
      return this.garbage.reduce((s, g2) => s + g2.n, 0);
    }
    /** 친구에게 보낼 판 (글자 하나 = 한 칸) */
    snapshot() {
      return {
        b: this.board.map((r) => r.map((v) => v || ".").join("")).join(""),
        c: this.cur && !this.dead ? [this.cur.t, this.cur.r, this.cur.x, this.cur.y] : null,
        h: this.hold,
        q: this.queue.slice(0, 5).join(""),
        g: this.pending(),
        l: this.lines,
        a: this.attack,
        p: this.pieces,
        t: Math.round(this.time),
      };
    }
  };
  /** 친구 판을 그리기만 하는 가짜 판 */
  function tsMirror(s) {
    const board = [];
    for (let y = 0; y < TS_ROWS; y++)
      board.push(
        s.b
          .slice(y * TS_COLS, (y + 1) * TS_COLS)
          .split("")
          .map((v) => (v === "." ? 0 : v)),
      );
    return {
      board,
      cur: s.c ? { t: s.c[0], r: s.c[1], x: s.c[2], y: s.c[3] } : null,
      hold: s.h,
      queue: s.q.split(""),
      pending: () => s.g,
      lines: s.l,
      attack: s.a,
      pieces: s.p,
      time: s.t,
      dead: !!s.dead,
      canHold: true,
      mirror: true,
    };
  }
  // ── 🤖 블록 쌓기 AI (모든 자리를 놓아 보고 제일 좋은 곳) ─────────────
  function tsEval(board, lines, o) {
    const hts = [];
    let holes = 0;
    for (let x = 0; x < TS_COLS; x++) {
      let ht = 0;
      let seen = false;
      for (let y = 0; y < TS_ROWS; y++) {
        if (board[y][x]) {
          if (!seen) {
            ht = TS_ROWS - y;
            seen = true;
          }
        } else if (seen) holes++;
      }
      hts.push(ht);
    }
    let agg = 0;
    let bump = 0;
    let maxH = 0;
    for (let x = 0; x < TS_COLS; x++) {
      agg += hts[x];
      maxH = Math.max(maxH, hts[x]);
      if (x && x < TS_COLS - 1) bump += Math.abs(hts[x] - hts[x - 1]);
    }
    // 오른쪽 끝 한 줄을 비워 두고 쌓다가 I 로 네 줄 (사람들이 하는 방법)
    const safe = maxH < 10 && o.pending < 4;
    const minO = Math.min(...hts.slice(0, TS_COLS - 1));
    const well = Math.max(0, minO - hts[TS_COLS - 1]);
    let lineVal = 0;
    if (lines === 4) lineVal = 10;
    else if (lines) lineVal = safe ? [0, -3, -2, 0][lines] : lines * 1.8;
    const danger = maxH > 12 ? (maxH - 12) * 3 : 0;
    return -(safe ? 0.22 : 0.51) * agg + lineVal - 1.6 * holes - 0.2 * bump + (safe ? Math.min(well, 4) * 1.0 : 0) - danger + (Math.random() - 0.5) * o.noise;
  }
  function tsPlan(g, o) {
    let best = null;
    const tries = [[g.cur.t, false]];
    if (g.canHold) tries.push([g.hold ?? g.queue[0], true]);
    for (const [t, useHold] of tries) {
      for (let r = 0; r < 4; r++) {
        if (t === "O" && r) break;
        for (let x = -3; x < TS_COLS; x++) {
          const p = { t, r, x, y: 0 };
          const fits = (dy) =>
            TS_STATES[t][r].every(([cx, cy]) => {
              const X = x + cx;
              const Y = dy + cy;
              return X >= 0 && X < TS_COLS && Y < TS_ROWS && (Y < 0 || !g.board[Y][X]);
            });
          if (!fits(0)) continue;
          let y = 0;
          while (fits(y + 1)) y++;
          const b = g.board.map((row) => row.slice());
          let above = true;
          for (const [cx, cy] of TS_STATES[t][r]) {
            if (y + cy >= 0) b[y + cy][x + cx] = t;
            if (y + cy >= TS_HIDE) above = false;
          }
          if (above) continue;
          let lines = 0;
          for (let yy = TS_ROWS - 1; yy >= 0; yy--)
            if (b[yy].every(Boolean)) {
              b.splice(yy, 1);
              b.unshift(Array(TS_COLS).fill(0));
              lines++;
              yy++;
            }
          const s = tsEval(b, lines, { noise: o.noise, pending: g.pending() });
          if (!best || s > best.s) best = { s, t, r, x, hold: useHold, p };
        }
      }
    }
    return best;
  }
  /** AI 손: 계획을 세우고 사람처럼 한 동작씩 (빠르기 = 초당 조각 수) */
  var TsBot = class {
    constructor(game, o) {
      this.g = game;
      this.pps = o.pps;
      this.noise = o.noise;
      this.wait = 400 + Math.random() * 300;
      this.steps = null;
    }
    update(dt) {
      const g = this.g;
      if (g.dead) return;
      g.update(dt);
      this.wait -= dt;
      if (this.wait > 0) return;
      if (!this.steps) {
        const plan = tsPlan(g, this);
        if (!plan) {
          g.hardDrop();
          return;
        }
        const st = [];
        if (plan.hold) st.push("hold");
        if (plan.r === 1) st.push("cw");
        else if (plan.r === 2) st.push("180");
        else if (plan.r === 3) st.push("ccw");
        st.push("shift", "drop");
        this.steps = st;
        this.target = plan;
      }
      const per = 1e3 / this.pps / (this.steps.length + 1);
      const s = this.steps[0];
      if (s === "hold") g.doHold();
      else if (s === "cw") g.rotate(1);
      else if (s === "ccw") g.rotate(-1);
      else if (s === "180") g.rotate(2);
      else if (s === "shift") {
        const dx = this.target.x - g.cur.x;
        if (dx && g.move(Math.sign(dx))) {
          this.wait = Math.max(16, per / 3);
          return;
        }
      } else if (s === "drop") g.hardDrop();
      this.steps.shift();
      if (!this.steps.length) {
        this.steps = null;
        this.wait = per * (0.7 + Math.random() * 0.6);
      } else this.wait = per;
    }
  };
  // ── 🎹 사람 손 (TETR.IO 처럼: 누른 순간 한 칸 → DAS 뒤로 ARR 마다 · 뗄 때 정확히 멈춤) ──
  var TS_HANDLING_DEFAULT = { das: 133, arr: 10, sdf: 20 };
  var TS_KEYS = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowDown: "soft",
    Space: "hard",
    ArrowUp: "cw",
    KeyX: "cw",
    KeyZ: "ccw",
    ControlLeft: "ccw",
    ControlRight: "ccw",
    KeyA: "r180",
    KeyC: "hold",
    ShiftLeft: "hold",
    ShiftRight: "hold",
  };
  var TsHuman = class {
    constructor(game, handling) {
      this.g = game;
      this.h = handling;
      this.held = /* @__PURE__ */ new Set();
      this.dir = 0;
      this.dasT = 0;
      this.arrT = 0;
    }
    down(a) {
      const g = this.g;
      if (g.dead) return;
      if (this.held.has(a)) return;
      this.held.add(a);
      if (a === "left" || a === "right") {
        this.dir = a === "left" ? -1 : 1;
        this.dasT = 0;
        this.arrT = 0;
        g.move(this.dir);
      } else if (a === "cw") g.rotate(1);
      else if (a === "ccw") g.rotate(-1);
      else if (a === "r180") g.rotate(2);
      else if (a === "hold") g.doHold();
      else if (a === "hard") g.hardDrop();
    }
    up(a) {
      this.held.delete(a);
      if (a === "left" || a === "right") {
        const other = a === "left" ? "right" : "left";
        if (this.held.has(other)) {
          this.dir = other === "left" ? -1 : 1;
          this.dasT = 0;
          this.arrT = 0;
        } else this.dir = 0;
      }
    }
    clear() {
      this.held.clear();
      this.dir = 0;
    }
    update(dt) {
      const g = this.g;
      if (g.dead) return;
      if (this.dir) {
        this.dasT += dt;
        if (this.dasT >= this.h.das) {
          if (this.h.arr <= 0) {
            while (g.move(this.dir));
          } else {
            this.arrT += dt;
            while (this.arrT >= this.h.arr) {
              this.arrT -= this.h.arr;
              if (!g.move(this.dir)) {
                this.arrT = 0;
                break;
              }
            }
          }
        }
      }
      const soft = this.held.has("soft") ? (this.h.sdf >= 41 ? 0 : 500 / this.h.sdf) : null;
      g.update(dt, soft);
      // DAS 가 차 있으면 새 조각도 바로 벽까지 (TETR.IO 처럼)
      if (this.dir && this.dasT >= this.h.das && this.h.arr <= 0) while (g.move(this.dir));
    }
  };
  // ── 그리기 ────────────────────────────────────────────────────────────
  function tsCell(g2, x, y, s, color, kind = "") {
    const px = x * s;
    const py = y * s;
    if (kind === "ghost") {
      g2.globalAlpha = 0.28;
      g2.fillStyle = color;
      g2.fillRect(px + 1, py + 1, s - 2, s - 2);
      g2.globalAlpha = 1;
      return;
    }
    g2.fillStyle = color;
    g2.fillRect(px, py, s, s);
    g2.fillStyle = "rgba(255,255,255,.22)";
    g2.fillRect(px, py, s, Math.max(2, s * 0.18));
    g2.fillStyle = "rgba(0,0,0,.25)";
    g2.fillRect(px, py + s - Math.max(2, s * 0.18), s, Math.max(2, s * 0.18));
  }
  function tsDrawBoard(cv, g, s, dpr, flash) {
    const c2 = cv.getContext("2d");
    const W = TS_COLS * s;
    const H = (TS_ROWS - TS_HIDE) * s;
    c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2.fillStyle = "#0b0d14";
    c2.fillRect(0, 0, W, H);
    c2.strokeStyle = "rgba(255,255,255,.045)";
    c2.lineWidth = 1;
    c2.beginPath();
    for (let x = 1; x < TS_COLS; x++) {
      c2.moveTo(x * s + 0.5, 0);
      c2.lineTo(x * s + 0.5, H);
    }
    for (let y = 1; y < TS_ROWS - TS_HIDE; y++) {
      c2.moveTo(0, y * s + 0.5);
      c2.lineTo(W, y * s + 0.5);
    }
    c2.stroke();
    for (let y = TS_HIDE; y < TS_ROWS; y++)
      for (let x = 0; x < TS_COLS; x++) {
        const v = g.board[y][x];
        if (v) tsCell(c2, x, y - TS_HIDE, s, g.dead ? "#3a3e4c" : TS_PIECES[v].c);
      }
    if (g.cur && !g.dead) {
      const col = TS_PIECES[g.cur.t].c;
      if (!g.mirror) {
        const gy = g.ghostY();
        for (const [cx, cy] of TS_STATES[g.cur.t][g.cur.r]) if (gy + cy >= TS_HIDE) tsCell(c2, g.cur.x + cx, gy + cy - TS_HIDE, s, col, "ghost");
      }
      for (const [cx, cy] of TS_STATES[g.cur.t][g.cur.r]) if (g.cur.y + cy >= TS_HIDE) tsCell(c2, g.cur.x + cx, g.cur.y + cy - TS_HIDE, s, col);
    }
    if (flash) {
      c2.fillStyle = `rgba(255,255,255,${flash})`;
      c2.fillRect(0, 0, W, H);
    }
  }
  function tsDrawMini(cv, list, s, dpr, dim) {
    const c2 = cv.getContext("2d");
    const W = cv.width / dpr;
    const H = cv.height / dpr;
    c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2.clearRect(0, 0, W, H);
    const slot = s * 3;
    list.forEach((t, i) => {
      if (!t || !TS_STATES[t]) return;
      const cells = TS_STATES[t][0];
      const xs = cells.map((p) => p[0]);
      const ys = cells.map((p) => p[1]);
      const w = (Math.max(...xs) - Math.min(...xs) + 1) * s;
      const hh = (Math.max(...ys) - Math.min(...ys) + 1) * s;
      const ox = (W - w) / 2 - Math.min(...xs) * s;
      const oy = i * slot + (slot - hh) / 2 - Math.min(...ys) * s;
      c2.globalAlpha = dim ? 0.3 : 1;
      c2.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
      for (const [cx, cy] of cells) tsCell(c2, cx, cy, s, TS_PIECES[t].c);
      c2.setTransform(dpr, 0, 0, dpr, 0, 0);
      c2.globalAlpha = 1;
    });
  }

  // ── 🧱 블록 쌓기 화면 ────────────────────────────────────────────────
  var TS_LEVELS = {
    easy: { name: "쉬움", pps: 0.9, noise: 2.6 },
    normal: { name: "보통", pps: 1.7, noise: 0.9 },
    hard: { name: "어려움", pps: 3, noise: 0.15 },
    insane: { name: "괴물", pps: 5, noise: 0 },
  };
  var TS_MODES = {
    "40l": { name: "40줄", en: "SPRINT", sub: "40줄을 누가 제일 빨리 지우나", icon: "⏱", c: "#f59e0b" },
    zen: { name: "끝없이", en: "MARATHON", sub: "10줄마다 빨라져요", icon: "♾", c: "#3b82f6" },
    bot: { name: "섬 랑 대결", en: "VERSUS", sub: "줄을 지우면 쓰레기 줄 공격", icon: "⚔", c: "#ef4444" },
    aiai: { name: "AI끼리 보기", en: "WATCH", sub: `섬 vs ${GM_AI}`, icon: "🤖", c: "#8b5cf6" },
    net: { name: "친구랑", en: "1 : 1", sub: "코드로 방을 만들어 대결", icon: "👥", c: "#10b981" },
  };
  var tsFmt = (ms) => {
    const s = ms / 1e3;
    return `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, "0")}`;
  };
  function tetrisView(ctx) {
    let handling = { ...TS_HANDLING_DEFAULT };
    let mode = null;
    let level = "normal";
    let players = [];
    let state = "menu";
    let raf = 0;
    let last = 0;
    let countT = 0;
    let netT = 0;
    let rampT = 0;
    let seed = 1;
    let active = false;
    let best = { "40l": 0, zen: 0 };
    let rec = { w: 0, l: 0 };
    const title = h("div", { class: "yt-title ar-sub", text: "" });
    const modeBtn = h("button", { class: "yt-howto ar-btn", title: "모드 고르기", onclick: () => showMenu(true) }, h("i", { class: "ar-menu" }), h("span", { text: "메뉴" }));
    const setBtn = h("button", { class: "yt-howto ar-btn icon", title: "조작 감도 (DAS · ARR · SDF)", text: "⚙", onclick: () => showSettings(!setEl.classList.contains("on")) });
    const againBtn = h("button", { class: "yt-exit", text: "↻ 다시", onclick: () => retry() });
    const bar = h("div", { class: "yt-bar ar-bar" }, ctx.gameBtn?.("tetris"), title, h("div", { class: "grow" }), setBtn, modeBtn, againBtn);
    const stage = h("div", { class: "ts-stage" });
    const center = h("div", { class: "ts-center" });
    const moSeat = h("div", { class: "ts-moseat" });
    const moBubble = h("div", { class: "ts-mobubble" });
    const menuEl = h("div", { class: "ts-menu" });
    const setEl = h("div", { class: "ts-set" });
    const menuSeat = h("span", { class: "lx-mo" });
    const card = h("div", { class: "card ar-card ts-card" }, bar, stage, moSeat, moBubble, center, menuEl, setEl);
    const el = h("div", {}, card);
    const lobby = gmLobby(ctx, {
      title: "👥 친구랑 블록 쌓기",
      game: "블록 쌓기",
      prefix: "blocks",
      note: "둘이 같은 블록 순서로 1:1 대결",
      onToggle: (v) => {
        if (!v && !lobby.live() && state !== "play" && state !== "count") showMenu(true);
        ctx.relayout();
      },
      onStart(role) {
        if (role === "host") {
          const sd = Math.floor(Math.random() * 2 ** 31);
          lobby.send({ t: "go", seed: sd });
          startMatch("net", sd);
        } else say("친구가 판을 여는 중…");
      },
      onData(m) {
        if (m.t === "go") return startMatch("net", m.seed);
        const opp = players.find((p) => p.kind === "net");
        if (!opp) return;
        if (m.t === "st") {
          opp.game = tsMirror(m.s);
          opp.dirty = true;
        } else if (m.t === "atk") {
          const me = players.find((p) => p.kind === "me");
          me?.game.receive(m.n);
        } else if (m.t === "ko") {
          opp.game.dead = true;
          finish(players.find((p) => p.kind === "me"));
        } else if (m.t === "again" && state === "over") {
          if (lobby.role() === "host") {
            const sd = Math.floor(Math.random() * 2 ** 31);
            lobby.send({ t: "go", seed: sd });
            startMatch("net", sd);
          }
        }
      },
      onEnd(why) {
        if (mode === "net") {
          state = "over";
          stop();
          showCenter([
            h("b", { text: "연결이 끊겼어요" }),
            h("span", { text: why || "친구와 연결이 끊겼어요" }),
            h("button", { class: "bj-btn go", text: "모드 고르기", onclick: () => showMenu(true) }),
          ]);
        }
      },
    });
    card.append(lobby.el);
    const say = (t) => {
      moBubble.textContent = t;
      moBubble.classList.toggle("on", !!t);
    };
    // ── 판 만들기
    function cellSize(n) {
      const w = (card.clientWidth || 616) - 24;
      const hgt = ctx.mode === "island" ? (n === 1 ? 320 : 280) : n === 1 ? 420 : 320;
      const byW = Math.floor((w - (n - 1) * 18) / n / 17.2);
      return Math.max(9, Math.min(n === 1 ? 18 : 14, byW, Math.floor(hgt / 20)));
    }
    function playerEl(p, s) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const mk = (w, hh) => {
        const c = h("canvas", { width: String(Math.round(w * dpr)), height: String(Math.round(hh * dpr)) });
        c.style.width = `${w}px`;
        c.style.height = `${hh}px`;
        return c;
      };
      const ms = Math.max(6, Math.round(s * 0.62));
      p.dpr = dpr;
      p.s = s;
      p.ms = ms;
      p.cv = mk(TS_COLS * s, (TS_ROWS - TS_HIDE) * s);
      p.holdCv = mk(ms * 4.4, ms * 3);
      p.nextCv = mk(ms * 4.4, ms * 3 * (p.kind === "me" ? 5 : 4));
      p.meter = h("i");
      p.stats = h("div", { class: "ts-stats" });
      p.act = h("div", { class: "ts-act" });
      p.av = h("span", { class: `ts-av ${p.kind}` });
      p.el = h(
        "div",
        { class: `ts-pl ${p.kind}` },
        h("div", { class: "ts-name" }, p.av, h("b", { text: p.name }), p.tag ? h("small", { text: p.tag }) : null),
        h(
          "div",
          { class: "ts-field" },
          h("div", { class: "ts-side l" }, h("small", { text: "HOLD" }), p.holdCv),
          h("div", { class: "ts-meter" }, p.meter),
          h("div", { class: "ts-bwrap" }, p.cv, p.act),
          h("div", { class: "ts-side r" }, h("small", { text: "NEXT" }), p.nextCv),
        ),
        p.stats,
      );
      return p.el;
    }
    function makeGame(p, sd, ms) {
      p.game = new TsGame(sd, { msPerRow: ms, onEvent: (e) => onEvent(p, e) });
      if (p.kind === "me") p.ctl = new TsHuman(p.game, handling);
      else if (p.kind === "bot") p.ctl = new TsBot(p.game, p.lv);
      else p.ctl = null;
    }
    function startMatch(m, sd = Math.floor(Math.random() * 2 ** 31)) {
      mode = m;
      seed = sd;
      stop();
      showMenu(false);
      showSettings(false);
      players = [];
      const lv = TS_LEVELS[level];
      if (m === "40l" || m === "zen") players.push({ id: "me", kind: "me", name: "나" });
      else if (m === "bot") players.push({ id: "me", kind: "me", name: "나" }, { id: "mo", kind: "bot", name: "섬", tag: lv.name, lv });
      else if (m === "aiai")
        players.push({ id: "co", kind: "bot", name: GM_AI, tag: "보통", lv: TS_LEVELS.normal }, { id: "mo", kind: "bot", name: "섬", tag: "보통", lv: { ...TS_LEVELS.normal, noise: 0.8 } });
      else if (m === "net") players.push({ id: "me", kind: "me", name: "나" }, { id: "fr", kind: "net", name: "친구" });
      const s = cellSize(players.length);
      stage.replaceChildren(...players.map((p) => playerEl(p, s)));
      stage.classList.toggle("duo", players.length > 1);
      for (const p of players) {
        if (p.kind === "net") p.game = tsMirror({ b: ".".repeat(TS_COLS * TS_ROWS), c: null, h: null, q: "", g: 0, l: 0, a: 0, p: 0, t: 0 });
        else makeGame(p, p.kind === "bot" && m === "aiai" && p.id === "mo" ? sd ^ 99 : sd, m === "zen" ? 1e3 : m === "40l" ? 1e3 : 1e3);
      }
      title.textContent = TS_MODES[m].name;
      say(m === "bot" ? "덤벼라! 😤" : m === "aiai" ? `${GM_AI} 랑 한판!` : m === "40l" ? "40줄 가자!" : m === "net" ? "친구랑 대결!" : "천천히 해도 돼요");
      ctx.react(m === "bot" || m === "aiai" ? "working" : "idle");
      state = "count";
      countT = 2400;
      rampT = 0;
      center.classList.remove("on");
      ctx.relayout();
      ctx.sound("open");
      last = performance.now();
      loop();
    }
    function retry() {
      if (!mode) return showMenu(true);
      if (mode === "net") {
        if (!lobby.live()) return lobby.open(true);
        if (lobby.role() === "host") {
          const sd = Math.floor(Math.random() * 2 ** 31);
          lobby.send({ t: "go", seed: sd });
          startMatch("net", sd);
        } else {
          lobby.send({ t: "again" });
          showCenter([h("b", { text: "친구에게 다시 하자고 했어요" }), h("span", { text: "친구(방장)가 받으면 시작해요" })]);
        }
        return;
      }
      startMatch(mode);
    }
    function stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      for (const p of players) p.ctl?.clear?.();
    }
    // ── 게임 중 일
    function onEvent(p, e) {
      if (e.k === "clear") {
        const words = [];
        if (e.pc) words.push("ALL CLEAR");
        if (e.spin) words.push(`T-SPIN${e.spin === "mini" ? " MINI" : ""} ${["", "SINGLE", "DOUBLE", "TRIPLE"][e.lines] ?? ""}`.trim());
        else if (e.lines === 4) words.push("QUAD");
        if (e.b2b > 0) words.push(`B2B ×${e.b2b}`);
        if (e.combo > 0) words.push(`${e.combo} COMBO`);
        if (words.length) flashText(p, words.join(" · "), e.lines === 4 || e.spin || e.pc);
        p.flash = 0.18;
        const opp = players.find((q) => q !== p && !q.game.dead);
        if (e.send > 0 && opp) {
          if (opp.kind === "net") lobby.send({ t: "atk", n: e.send });
          else opp.game.receive(e.send);
        }
        if (p.kind === "me") ctx.sound(e.lines === 4 || e.spin ? "proud" : "pop");
        if (p.id === "mo" && (e.lines === 4 || e.spin)) {
          ctx.react("finished", "proud", 1500);
          say(["어때요! 😎", "받아라~", "콰콰쾅!"][Math.floor(Math.random() * 3)]);
        }
        if (p.kind === "me" && mode === "bot" && e.send >= 4) {
          ctx.react("error", null, 1200);
          say(["으악!", "아파요 😵", "봐줘요…"][Math.floor(Math.random() * 3)]);
        }
        if (mode === "40l" && p.game.lines >= 40) finish(p);
      } else if (e.k === "garbage") {
        p.el.classList.remove("hit");
        void p.el.offsetWidth;
        p.el.classList.add("hit");
        if (p.kind === "me") ctx.sound("slap");
      } else if (e.k === "dead") {
        if (p.kind === "me" && mode === "net") lobby.send({ t: "ko" });
        const alive = players.filter((q) => !q.game.dead);
        if (players.length === 1) finish(null);
        else if (alive.length === 1) finish(alive[0]);
      } else if (e.k === "lock" && p.kind === "me" && mode === "net") sendState(p);
    }
    function flashText(p, t, big) {
      p.act.textContent = t;
      p.act.className = `ts-act on${big ? " big" : ""}`;
      clearTimeout(p.actT);
      p.actT = window.setTimeout(() => p.act.classList.remove("on"), 1300);
    }
    function sendState(p) {
      lobby.send({ t: "st", s: { ...p.game.snapshot(), dead: p.game.dead } });
    }
    function finish(winner) {
      if (state === "over") return;
      state = "over";
      stop();
      const me = players.find((p) => p.kind === "me");
      const items = [];
      if (mode === "40l") {
        if (winner) {
          const t = me.game.time;
          const nb = !best["40l"] || t < best["40l"];
          if (nb) ((best["40l"] = t), arStore.set("blocksBest", best));
          items.push(
            h("b", { text: tsFmt(t) }),
            h("span", { text: `40줄 완료 · ${me.game.pieces}조각 · PPS ${(me.game.pieces / (t / 1e3)).toFixed(2)}${nb ? " · 🏆 새 기록!" : ` · 최고 ${tsFmt(best["40l"])}`}` }),
          );
          celebrate(me);
          say(nb ? "새 기록이에요!! 🎉" : "수고했어요!");
        } else {
          items.push(h("b", { text: "실패…" }), h("span", { text: `${me.game.lines}/40줄` }));
          say("한 번 더!");
        }
      } else if (mode === "zen") {
        const sc = me.game.score;
        const nb = sc > best.zen;
        if (nb) ((best.zen = sc), arStore.set("blocksBest", best));
        items.push(h("b", { text: `${sc.toLocaleString()}점` }), h("span", { text: `${me.game.lines}줄 · ${me.game.pieces}조각${nb ? " · 🏆 새 최고!" : ` · 최고 ${best.zen.toLocaleString()}`}` }));
        if (nb) celebrate(me);
        ctx.react(nb ? "finished" : "error", nb ? "proud" : null);
      } else {
        const iWon = winner && winner.kind === "me";
        const who = winner ? winner.name : "무승부";
        if (mode !== "aiai") {
          if (iWon) rec.w++;
          else rec.l++;
          arStore.set("blocksRec", rec);
        }
        items.push(h("b", { text: mode === "aiai" ? `${who} 승!` : iWon ? "이겼어요! 🎉" : "졌어요…" }), h("span", { text: mode === "aiai" ? "" : `전적 ${rec.w}승 ${rec.l}패` }));
        if (iWon) {
          celebrate(winner);
          ctx.react("error", null, 2500);
          say(["졌다… 다음엔 안 져요!", "으앙 😭", "한판 더 해요!"][Math.floor(Math.random() * 3)]);
          ctx.sound("finish");
        } else if (winner?.id === "mo") {
          ctx.react("finished", "proud", 2500);
          say(mode === "aiai" ? "이겼다~ 🎉" : "헤헤 내가 이겼다 😎");
          ctx.sound(mode === "aiai" ? "proud" : "error");
        } else ctx.sound("pop");
      }
      items.push(
        h(
          "div",
          { class: "ts-cbtn" },
          h("button", { class: "bj-btn go", text: mode === "net" && lobby.role() !== "host" ? "다시 하자고 하기" : "다시 (R)", onclick: () => retry() }),
          h("button", { class: "bj-btn ghost", text: "모드 고르기", onclick: () => showMenu(true) }),
        ),
      );
      showCenter(items);
      drawAll();
    }
    function celebrate(p) {
      const cr = card.getBoundingClientRect();
      const r = (p?.cv ?? stage).getBoundingClientRect();
      gmConfetti(card, r.left - cr.left + r.width / 2, r.top - cr.top + r.height / 3, 120, 1.1);
      ctx.sound("proud");
    }
    function showCenter(items) {
      center.replaceChildren(h("div", { class: "ts-cbox" }, ...items));
      center.classList.add("on");
    }
    // ── 돌리기
    function loop() {
      if (raf) return;
      const tick = (now) => {
        raf = 0;
        const dt = Math.min(50, now - last);
        last = now;
        if (!active && mode !== "net") return;
        if (state === "count") {
          countT -= dt;
          const n = Math.ceil(countT / 800);
          showCenter([h("div", { class: "ts-count", text: countT > 0 ? String(n) : "GO!" })]);
          if (countT <= -250) {
            state = "play";
            center.classList.remove("on");
          }
        } else if (state === "play") {
          rampT += dt;
          // 대결은 시간이 갈수록 조금씩 빨라진다 · 끝없이는 줄 수에 따라
          for (const p of players) {
            if (!p.game || p.game.mirror) continue;
            if (mode === "zen") p.game.msPerRow = Math.max(25, 1e3 * Math.pow(0.8 - Math.min(14, Math.floor(p.game.lines / 10)) * 7e-3, Math.floor(p.game.lines / 10)));
            else if (mode !== "40l") p.game.msPerRow = Math.max(90, 1e3 * Math.pow(0.9, Math.floor(rampT / 2e4)));
            p.ctl?.update(dt);
          }
          if (mode === "net") {
            netT += dt;
            const me = players.find((p) => p.kind === "me");
            if (netT > 120 && me) {
              netT = 0;
              sendState(me);
            }
          }
        }
        drawAll();
        if (state === "play" || state === "count") raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    function drawAll() {
      for (const p of players) {
        const g = p.game;
        if (!g || !p.cv) continue;
        tsDrawBoard(p.cv, g, p.s, p.dpr, p.flash);
        if (p.flash) p.flash = Math.max(0, p.flash - 0.03);
        tsDrawMini(p.holdCv, [g.hold], p.ms, p.dpr, !g.canHold);
        tsDrawMini(p.nextCv, g.queue.slice(0, p.kind === "me" ? 5 : 4), p.ms, p.dpr);
        const pend = g.pending();
        p.meter.style.height = `${Math.min(100, (pend / 20) * 100)}%`;
        const t = (g.time || 0) / 1e3;
        const pps = t > 0.5 ? (g.pieces / t).toFixed(2) : "0.00";
        const apm = t > 1 ? Math.round(g.attack / (t / 60)) : 0;
        p.stats.textContent =
          mode === "40l"
            ? `${tsFmt(g.time)} · 남은 줄 ${Math.max(0, 40 - g.lines)} · PPS ${pps}`
            : mode === "zen"
              ? `${(g.score ?? 0).toLocaleString()}점 · ${g.lines}줄 · 레벨 ${Math.floor(g.lines / 10) + 1}`
              : `PPS ${pps} · APM ${apm} · ${g.lines}줄`;
        p.el.classList.toggle("dead", !!g.dead);
      }
    }
    // ── 모드 고르기
    function showMenu(v) {
      menuEl.classList.toggle("on", v);
      if (v) {
        showSettings(false);
        if (state === "play" || state === "count") {
          if (mode !== "net") {
            state = "over";
            stop();
          }
        }
        const info = (id) =>
          id === "40l"
            ? best["40l"]
              ? `🏆 ${tsFmt(best["40l"])}`
              : "기록 없음"
            : id === "zen"
              ? best.zen
                ? `🏆 ${best.zen.toLocaleString()}`
                : "기록 없음"
              : id === "bot"
                ? `${rec.w}승 ${rec.l}패`
                : id === "net"
                  ? lobby.live()
                    ? "연결됨"
                    : ""
                  : "";
        const lvSeg = h(
          "div",
          { class: "lx-seg", onclick: (e) => e.stopPropagation() },
          ...Object.entries(TS_LEVELS).map(([k, l]) =>
            h("button", {
              class: level === k ? "on" : "",
              text: l.name,
              onclick: () => {
                level = k;
                arStore.set("blocksLevel", k);
                ctx.sound("tick");
                showMenu(true);
              },
            }),
          ),
        );
        const keys = [
          ["← →", "이동"],
          ["↓", "소프트"],
          ["Space", "하드"],
          ["↑ X", "회전"],
          ["Z", "반대"],
          ["A", "180°"],
          ["C", "보관"],
          ["R", "다시"],
        ];
        menuEl.replaceChildren(
          h(
            "div",
            { class: "lx" },
            h(
              "div",
              { class: "lx-head" },
              h("div", { class: "lx-title" }, h("small", { text: "BLOCKS" }), h("b", { text: "모드 고르기" })),
              menuSeat,
              h("div", { class: "grow" }),
              h(
                "button",
                { class: "lx-chip", title: "조작 감도", onclick: () => showSettings(true) },
                h("span", { text: "⚙" }),
                h("b", { text: `DAS ${handling.das} · ARR ${handling.arr} · SDF ${handling.sdf >= 41 ? "∞" : handling.sdf}` }),
              ),
              mode ? h("button", { class: "lx-x", title: "닫기 (Esc)", onclick: () => showMenu(false) }) : null,
            ),
            h(
              "div",
              { class: "lx-list" },
              ...Object.entries(TS_MODES).map(([id, m], n) =>
                h(
                  "button",
                  { class: `lx-bar${mode === id ? " on" : ""}`, style: `--c:${m.c};--d:${n * 40}ms`, onclick: () => (id === "net" ? (showMenu(false), lobby.open(true)) : startMatch(id)) },
                  h("span", { class: "lx-ic", text: m.icon }),
                  h("div", { class: "lx-t" }, h("small", { text: m.en }), h("b", { text: m.name }), h("span", { text: m.sub })),
                  id === "bot" ? lvSeg : null,
                  info(id) ? h("span", { class: "lx-info", text: info(id) }) : null,
                  h("i", { class: "lx-go" }),
                ),
              ),
            ),
            h("div", { class: "lx-keys" }, ...keys.map(([k, t]) => h("span", {}, h("kbd", { text: k }), t))),
          ),
        );
      }
      ctx.relayout();
    }
    // ── ⚙ 조작 (DAS · ARR · SDF)
    function showSettings(v) {
      setEl.classList.toggle("on", v);
      setBtn.classList.toggle("on", v);
      if (!v) return;
      const row = (key, label, sub, min, max, step, fmt) => {
        const val = h("b", { text: fmt(handling[key]) });
        const r = h("input", { type: "range", min: String(min), max: String(max), step: String(step), value: String(handling[key]) });
        const paint = () => r.style.setProperty("--p", `${((r.value - min) / (max - min)) * 100}%`);
        r.addEventListener("input", () => {
          handling[key] = Number(r.value);
          val.textContent = fmt(handling[key]);
          paint();
          arStore.set("blocksHandling", handling);
        });
        paint();
        return h("div", { class: "ts-srow" }, h("div", { class: "ts-sl" }, h("span", { text: label }), h("small", { text: sub })), r, val);
      };
      setEl.replaceChildren(
        h(
          "div",
          { class: "lx" },
          h(
            "div",
            { class: "lx-head" },
            h("div", { class: "lx-title" }, h("small", { text: "HANDLING" }), h("b", { text: "조작 감도" })),
            h("div", { class: "grow" }),
            h("span", { class: "lx-note", text: "TETR.IO 와 같은 뜻 · 바로 적용" }),
            h("button", { class: "lx-x", title: "닫기", onclick: () => showSettings(false) }),
          ),
          row("das", "DAS", "누르고 있으면 몇 ms 뒤부터 쭉 미끄러질지", 0, 300, 1, (v) => `${v}ms`),
          row("arr", "ARR", "미끄러질 때 한 칸 가는 간격 · 0 = 바로 벽까지", 0, 80, 1, (v) => (v ? `${v}ms` : "0 (즉시)")),
          row("sdf", "SDF", "소프트 드롭 빠르기 · 41 = ∞ (바로 바닥)", 5, 41, 1, (v) => (v >= 41 ? "∞" : `${v}×`)),
          h(
            "div",
            { class: "ts-presets" },
            h("small", { text: "추천" }),
            ...[
              ["처음", { das: 167, arr: 33, sdf: 6 }],
              ["보통", { das: 133, arr: 10, sdf: 20 }],
              ["빠르게", { das: 100, arr: 0, sdf: 41 }],
              ["고수", { das: 83, arr: 0, sdf: 41 }],
            ].map(([n, v]) =>
              h("button", {
                class: "yt-howto",
                text: n,
                onclick: () => {
                  Object.assign(handling, v);
                  arStore.set("blocksHandling", handling);
                  showSettings(true);
                },
              }),
            ),
          ),
          h("div", { class: "ar-keys", text: "키는 키보드 자리 기준이라 한/영 상태와 상관없어요" }),
        ),
      );
    }
    // ── 키보드: 누름 · 뗌을 둘 다 받아서 부드럽게
    const meHuman = () => players.find((p) => p.kind === "me" && p.ctl);
    const shown = () => active && el.isConnected && el.offsetParent !== null;
    const onDown = (e) => {
      if (!shown() || e.target instanceof HTMLInputElement) return;
      const a = TS_KEYS[e.code];
      if (state === "play" && meHuman() && a) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) meHuman().ctl.down(a);
        return;
      }
      if ((state === "play" || state === "count") && meHuman() && ["ArrowUp", "ArrowDown", "Space"].includes(e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      if (e.code === "KeyR" && !e.repeat && mode && !menuEl.classList.contains("on")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        retry();
        return;
      }
      if (e.code === "Escape" && (state === "play" || state === "count") && mode !== "net") {
        e.preventDefault();
        e.stopImmediatePropagation();
        showMenu(true);
        return;
      }
      if (e.code === "Enter" && state !== "play" && state !== "count" && !menuEl.classList.contains("on")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        retry();
      }
    };
    const onUp = (e) => {
      const a = TS_KEYS[e.code];
      const me = meHuman();
      if (a && me) me.ctl.up(a);
    };
    window.addEventListener("keydown", onDown, true);
    window.addEventListener("keyup", onUp, true);
    window.addEventListener("blur", () => meHuman()?.ctl.clear());
    void Promise.all([arStore.get("blocksHandling", null), arStore.get("blocksBest", null), arStore.get("blocksRec", null), arStore.get("blocksLevel", "normal")]).then(([hd, b, r, lv]) => {
      if (hd) Object.assign(handling, hd);
      if (b) best = { ...best, ...b };
      if (r) rec = r;
      level = TS_LEVELS[lv] ? lv : "normal";
      if (!mode) showMenu(true);
    });
    showMenu(true);
    // (확인용) 지금 판 상태
    window.__blocks = () => ({
      mode,
      state,
      players: players.map((p) => ({
        id: p.id,
        x: p.game?.cur?.x,
        t: p.game?.cur?.t,
        pieces: p.game?.pieces,
        lines: p.game?.lines,
        attack: p.game?.attack,
        dead: p.game?.dead,
        pending: p.game?.pending?.(),
      })),
    });
    function spot() {
      if (lobby.isOpen()) {
        const s = arSpot(el, lobby.x(), 30);
        return { ...s, x: s.x - 40 };
      }
      if (menuEl.classList.contains("on") && menuSeat.isConnected) return arSpot(el, menuSeat, 34);
      const target = players.find((p) => p.id === "mo")?.av;
      if (target && target.isConnected && (mode === "bot" || mode === "aiai")) return arSpot(el, target, 30);
      return arSpot(el, moSeat, 40);
    }
    return {
      id: "tetris",
      el,
      height: () => (menuEl.classList.contains("on") || setEl.classList.contains("on") ? 500 : players.length > 1 ? 440 : 470),
      wash: () => "#4f7cf0",
      bot: () => spot(),
      panelBot: () => spot(),
      state: () => (state === "play" && (mode === "bot" || mode === "aiai") ? "working" : "idle"),
      inGame: () => lobby.any(),
      enter() {
        active = true;
        if (state === "play" || state === "count") {
          last = performance.now();
          loop();
        }
      },
      leave() {
        active = false;
        meHuman()?.ctl.clear();
        if (mode !== "net" && state === "play") showMenu(true);
      },
      key(e) {
        if (lobby.isOpen() && e.key === "Escape") return (lobby.open(false), true);
        if (setEl.classList.contains("on") && e.key === "Escape") return (showSettings(false), true);
        if (menuEl.classList.contains("on") && e.key === "Escape" && mode) return (showMenu(false), true);
        return false;
      },
    };
  }

  // ── 🔤 끝말잇기 ──────────────────────────────────────────────────────
  // 단어 목록: WordChainerJS 사전(GPL-3.0)에서 고유명사·게임/만화 주제를 뺀 명사 · 섬 가 잘 쓰는 말은 mnemonic-number-kr(MIT)
  var WC = { all: null, byFirst: null, common: null, loading: null };
  // 끝말잇기 화면이 3분 넘게 안 보이면 단어 목록을 내려놓아요 (풀어 두면 수십 MB) · 다시 하면 또 읽어요
  var wcSeen = 0;
  var wcInGame = false;
  window.setInterval(() => {
    if (!WC.all || wcInGame) return;
    const bar = document.querySelector(".wc-bar");
    if (bar && bar.offsetParent !== null && !document.hidden) wcSeen = Date.now();
    else if (Date.now() - wcSeen > 3 * 6e4) {
      WC.all = WC.byFirst = WC.common = WC.loading = null;
    }
  }, 6e4);
  async function wcLoad() {
    wcSeen = Date.now();
    if (WC.all) return;
    WC.loading ??= (async () => {
      const res = await fetch(chrome.runtime.getURL("games/words.txt.gz"));
      const text3 = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).text();
      const all = text3.split("\n");
      const byFirst = /* @__PURE__ */ new Map();
      for (const w of all) {
        let a = byFirst.get(w[0]);
        if (!a) byFirst.set(w[0], (a = []));
        a.push(w);
      }
      const ctext = await (await fetch(chrome.runtime.getURL("games/common.txt"))).text();
      const common = /* @__PURE__ */ new Map();
      for (const w of ctext.split("\n")) {
        if (!w) continue;
        let a = common.get(w[0]);
        if (!a) common.set(w[0], (a = []));
        a.push(w);
      }
      WC.all = new Set(all);
      WC.byFirst = byFirst;
      WC.common = common;
    })();
    await WC.loading;
  }
  /** 두음법칙: 녀→여 · 라→나 · 리→이 … 이어도 되는 첫 글자들 */
  function wcStarts(ch) {
    const code = ch.charCodeAt(0) - 44032;
    if (code < 0 || code > 11171) return [ch];
    const cho = Math.floor(code / 588);
    const jung = Math.floor((code % 588) / 28);
    const jong = code % 28;
    const make = (c) => String.fromCharCode(44032 + c * 588 + jung * 28 + jong);
    const out = [ch];
    if (cho === 5) {
      if ([2, 6, 7, 12, 17, 20].includes(jung)) out.push(make(11));
      else if ([0, 1, 8, 11, 13, 18].includes(jung)) out.push(make(2));
    } else if (cho === 2 && [6, 12, 17, 20].includes(jung)) out.push(make(11));
    return out;
  }
  var wcPick = (a) => a[Math.floor(Math.random() * a.length)];
  /** 다음 사람이 이을 수 있는 말 수 (적을수록 '한방 단어') */
  var wcNexts = (w) => wcStarts(w[w.length - 1]).reduce((n, s) => n + (WC.byFirst.get(s)?.length ?? 0), 0);
  /** AI 가 고르기 · need 없으면 아무 말 */
  function wcChoose(need, used, level, turns) {
    const starts = need ? wcStarts(need) : null;
    const fresh = (a) => (a ?? []).filter((w) => !used.has(w));
    const pool = (m) => (starts ? starts.flatMap((s) => fresh(m.get(s))) : fresh(wcPick([...m.values()].filter((a) => a.length > 20)) ?? []));
    const common = pool(WC.common);
    if (level === "hard") {
      const all = common.length ? common.concat(pool(WC.byFirst).slice(0, 300)) : pool(WC.byFirst);
      if (!all.length) return null;
      if (turns >= 4 && Math.random() < 0.45) {
        const killer = all.filter((w) => {
          const n = wcNexts(w);
          return n > 0 && n < 4;
        });
        if (killer.length) return wcPick(killer);
      }
      return wcPick(all);
    }
    const ok = common.filter((w) => wcNexts(w) >= 3);
    if (ok.length) return wcPick(ok);
    if (common.length) return wcPick(common);
    const rare = pool(WC.byFirst);
    return rare.length && Math.random() < 0.5 ? wcPick(rare) : null;
  }
  // 📖 뜻: API 키 없이 공개 사전 페이지에서 첫 뜻풀이만 (다음 사전 → 위키낱말사전) · 한 번 찾은 건 저장
  var WC_DEFS = /* @__PURE__ */ new Map();
  async function wcFetch(url, ms = 6e3) {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), ms);
    try {
      const r = await fetch(url, { signal: c.signal, credentials: "omit" });
      return r.ok ? await r.text() : "";
    } finally {
      clearTimeout(t);
    }
  }
  async function wcDaum(w) {
    const html = await wcFetch(`https://dic.daum.net/search.do?q=${encodeURIComponent(w)}&dic=kor`);
    if (!html) return "";
    const doc = new DOMParser().parseFromString(html, "text/html");
    for (const b of doc.querySelectorAll(".card_word, .cleanword_type, .search_box")) {
      const word = (b.querySelector(".txt_cleansch, .txt_searchword, .tit_cleansch, .tit_word")?.textContent ?? "").replace(/[\s\d]/g, "");
      const means = [...b.querySelectorAll(".list_search .txt_search, .list_mean .txt_mean")].map((x) => x.textContent.trim()).filter(Boolean);
      if (means.length && (!word || word === w)) return means.slice(0, 2).join(" · ");
    }
    return [...doc.querySelectorAll(".list_search .txt_search")]
      .map((x) => x.textContent.trim())
      .filter(Boolean)
      .slice(0, 2)
      .join(" · ");
  }
  async function wcWiki(w) {
    const raw = await wcFetch(`https://ko.wiktionary.org/w/api.php?action=query&prop=extracts&explaintext=1&format=json&redirects=1&titles=${encodeURIComponent(w)}`);
    if (!raw) return "";
    const page = Object.values(JSON.parse(raw)?.query?.pages ?? {})[0];
    const text3 = String(page?.extract ?? "");
    const ko = text3.split(/\n==\s*/).find((s) => s.startsWith("한국어")) ?? text3;
    return (
      ko
        .split("\n")
        .map((s) => s.trim().replace(/^[#*:\s]+/, ""))
        .find((s) => s && !s.startsWith("=") && !/^(한국어|발음|어원|명사|동사|파생|번역|관련|참고|복합어|합성어|IPA|로마자)/.test(s) && s.length > 3 && /[가-힣]/.test(s)) ?? ""
    );
  }
  function wcDefine(w) {
    if (WC_DEFS.has(w)) return WC_DEFS.get(w);
    const p = (async () => {
      const saved = (await arStore.get("wordDefs", {}))[w];
      if (saved) return saved;
      let d = "";
      try {
        d = await wcDaum(w);
      } catch {}
      if (!d)
        try {
          d = await wcWiki(w);
        } catch {}
      d = d
        .replace(/\s+/g, " ")
        .replace(/^\d+\.\s*/, "")
        .trim()
        .slice(0, 110);
      if (d) {
        const all = await arStore.get("wordDefs", {});
        const keys = Object.keys(all);
        if (keys.length > 800) for (const k of keys.slice(0, 100)) delete all[k];
        all[w] = d;
        arStore.set("wordDefs", all);
      }
      return d;
    })();
    WC_DEFS.set(w, p);
    return p;
  }
  var WC_MODES = {
    mo: { name: "섬 랑", icon: "🙂" },
    aiai: { name: "AI끼리 보기", icon: "🤖" },
    net: { name: "친구랑", icon: "👥" },
  };
  function wordView(ctx) {
    let mode = "mo";
    let players = [];
    let turn = 0;
    let chain = [];
    let used = /* @__PURE__ */ new Set();
    let need = null;
    let state = "ready";
    let level = "normal";
    let best = 0;
    let hints = 3;
    let timer = 0;
    let deadline = 0;
    let thinkT = 0;
    let gen = 0;
    const title = h("div", { class: "yt-title", text: "끝말잇기" });
    const lvBtn = h("button", {
      class: "yt-howto",
      onclick: () => {
        level = level === "normal" ? "hard" : "normal";
        arStore.set("wordLevel", level);
        drawTop();
        ctx.sound("tick");
      },
    });
    const netBtn = h("button", { class: "yt-howto yt-netbtn ar-btn", title: "친구랑 방", text: "👥", onclick: () => (lobby.live() ? lobby.leave("나왔어요") : lobby.open(!lobby.isOpen())) });
    const menuBtn = h("button", { class: "yt-howto ar-btn", title: "모드 고르기", onclick: () => toReady() }, h("i", { class: "ar-menu" }), h("span", { text: "메뉴" }));
    const newBtn = h("button", {
      class: "yt-exit",
      text: "↻ 다시",
      onclick: () => (mode === "net" && lobby.live() ? netAgain() : state === "ready" ? start("mo", 0) : start(mode, mode === "mo" ? lastFirst : 0)),
    });
    const bar = h("div", { class: "yt-bar ar-bar wc-bar" }, ctx.gameBtn?.("word"), title, h("div", { class: "grow" }), netBtn, menuBtn, newBtn);
    const menuEl = h("div", { class: "ts-menu wc-menu" });
    const menuSeat = h("span", { class: "lx-mo" });
    let lastFirst = 0;
    const log = h("div", { class: "wc-log" });
    const input2 = h("input", { class: "wc-in", type: "text", placeholder: "단어를 쓰고 Enter", maxlength: "8", spellcheck: "false", autocomplete: "off" });
    const sendBtn = h("button", { class: "bj-btn go sm", text: "내기", onclick: () => submit() });
    const timeBar = h("i");
    const timeEl = h("div", { class: "wc-time" }, timeBar);
    const msg = h("div", { class: "wc-msg" });
    const inRow = h("div", { class: "wc-inrow" }, input2, sendBtn);
    const left = h("div", { class: "wc-left" }, log, timeEl, inRow, msg);
    const needEl = h("div", { class: "wc-need" });
    const sCount = h("b", { text: "0" });
    const sBest = h("b", { text: "0" });
    const moSeat = h("div", { class: "ar-mo" });
    const moSay = h("div", { class: "ar-say", text: "단어 이어 가기 할래요?" });
    const hintBtn = h("button", { class: "bj-btn ghost sm", onclick: () => hint() });
    const giveBtn = h("button", { class: "bj-btn ghost sm", text: "🏳 포기", onclick: () => state === "play" && players[turn]?.kind === "me" && lose(turn, "포기했어요") });
    const turnEl = h("div", { class: "wc-turn" });
    const side = h(
      "div",
      { class: "wc-side" },
      needEl,
      turnEl,
      h("div", { class: "tt-stats two" }, h("div", { class: "tt-stat" }, h("small", { text: "이은 단어" }), sCount), h("div", { class: "tt-stat" }, h("small", { text: "최고 기록" }), sBest)),
      h("div", { class: "ar-moline" }, moSeat, moSay),
      h("div", { class: "gm-acts" }, hintBtn, giveBtn),
      h("div", { class: "ar-keys", text: "명사만 · 두 글자 이상 · 한 번 쓴 말은 다시 못 써요 · 두음법칙 OK (리→이, 녀→여) · 단어를 누르면 뜻을 다시 찾아요" }),
    );
    const main = h("div", { class: "gm-main ar-main" }, left, side);
    const card = h("div", { class: "card ar-card wc-card" }, bar, main, menuEl);
    const el = h("div", {}, card);
    const lobby = gmLobby(ctx, {
      title: "👥 친구랑 끝말잇기",
      game: "끝말잇기",
      prefix: "word",
      note: "번갈아 단어 잇기 · 1:1",
      onToggle: (v) => {
        netBtn.classList.toggle("on", v || lobby.live());
        if (v) menuEl.classList.remove("on");
        else if (!lobby.live() && state !== "play") menuEl.classList.add("on");
      },
      onStart(role) {
        netBtn.classList.add("on");
        menuEl.classList.remove("on");
        if (role === "host") netAgain();
        else say("친구가 판을 여는 중…");
      },
      onData(m) {
        if (m.t === "start") return void start("net", m.first === "guest" ? 0 : 1, m.level);
        if (mode !== "net") return;
        if (m.t === "word" && state === "play" && players[turn]?.kind === "net") accept(String(m.w));
        else if (m.t === "lose" && state === "play")
          lose(
            players.findIndex((p) => p.kind === "net"),
            m.why || "",
            true,
          );
        else if (m.t === "again" && lobby.role() === "host" && state !== "play") netAgain();
      },
      onEnd(why) {
        netBtn.classList.remove("on");
        if (mode === "net" && state === "play") {
          clearTimers();
          state = "over";
          wcInGame = false;
          flash(`친구와 연결이 끊겼어요 ${why ? `· ${why}` : ""}`);
          drawSide();
        }
      },
    });
    card.append(lobby.el);
    const turnMs = () => (level === "hard" ? 1e4 : 15e3);
    const say = (t) => (moSay.textContent = t);
    const flash = (t, bad = true) => {
      msg.textContent = t;
      msg.className = `wc-msg on${bad ? " bad" : ""}`;
      if (bad) {
        input2.classList.remove("shake");
        void input2.offsetWidth;
        input2.classList.add("shake");
      }
    };
    function drawTop() {
      lvBtn.textContent = level === "hard" ? "🔥 어려움" : "🙂 보통";
      lvBtn.title = level === "hard" ? "AI 가 어려운 말도 써요 · 10초" : "AI 가 쉬운 말 위주로 · 15초";
      netBtn.classList.toggle("on", lobby.live());
      title.textContent = state === "ready" ? "" : WC_MODES[mode].name;
    }
    function drawSide() {
      if (state !== "play" || !need) {
        needEl.replaceChildren(h("small", { text: state === "over" ? "끝" : "첫 단어는 아무거나" }), h("b", { text: state === "over" ? "🏁" : "?" }));
      } else {
        const s = wcStarts(need);
        needEl.replaceChildren(...[h("small", { text: "이을 글자" }), h("b", { text: need }), s.length > 1 ? h("span", { text: `(${s.slice(1).join(" · ")} 도 돼요)` }) : null].filter(Boolean));
      }
      const p = players[turn];
      turnEl.textContent = state === "play" && p ? `${p.kind === "me" ? "내" : `${p.name} 의`} 차례` : "";
      turnEl.className = `wc-turn${state === "play" && p?.kind === "me" ? " me" : ""}`;
      const meIdx = players.findIndex((x) => x.kind === "me");
      sCount.textContent = String(chain.filter((c) => (meIdx >= 0 ? c.who === meIdx : true)).length);
      sBest.textContent = String(best);
      hintBtn.textContent = `💡 힌트 ${hints}`;
      hintBtn.disabled = state !== "play" || !hints || !need || players[turn]?.kind !== "me";
      giveBtn.disabled = state !== "play" || players[turn]?.kind !== "me";
      inRow.style.display = mode === "aiai" && state === "play" ? "none" : "";
      drawTop();
    }
    function bubble(idx, word, extra, bad = false) {
      const p = players[idx];
      const def = h("span", { class: "wc-def", text: bad || !WC.all?.has(word) ? "" : "뜻 찾는 중…" });
      const b = h(
        "div",
        { class: `wc-b ${p?.kind === "me" ? "me" : p?.id === "mo" ? "mo" : "other"}${bad ? " bad" : ""}`, title: "눌러서 뜻 다시 찾기" },
        h("small", { text: p?.name ?? "" }),
        h("b", { text: word }),
        extra ? h("span", { class: "wc-ex", text: extra }) : null,
        def,
      );
      if (!bad && WC.all?.has(word)) {
        const load = () =>
          void wcDefine(word).then((d) => {
            def.textContent = d || "뜻을 못 찾았어요";
            def.classList.toggle("none", !d);
            log.scrollTop = log.scrollHeight;
          });
        b.addEventListener("click", () => {
          WC_DEFS.delete(word);
          def.textContent = "뜻 찾는 중…";
          load();
        });
        load();
      }
      log.append(b);
      log.scrollTop = log.scrollHeight;
    }
    function clearTimers() {
      clearTimeout(thinkT);
      clearTimeout(timer);
      timeEl.classList.remove("on", "hurry");
    }
    function toReady() {
      clearTimers();
      gen++;
      state = "ready";
      wcInGame = false;
      mode = "mo";
      players = [];
      chain = [];
      log.replaceChildren();
      const bars = [
        ["mo0", "🙂", "VS PAL", "섬 랑 · 내가 먼저", "앞 단어 끝 글자로 이어요", "#ec4899", () => start("mo", 0)],
        ["mo1", "🎲", "VS PAL", "섬 랑 · 섬 먼저", "섬 가 첫 단어를 골라요", "#f97316", () => start("mo", 1)],
        ["aiai", "🤖", "WATCH", "AI끼리 보기", `섬 vs ${GM_AI} · 뜻이랑 같이 구경`, "#8b5cf6", () => start("aiai")],
        [
          "net",
          "👥",
          "1 : 1",
          "친구랑",
          lobby.live() ? "연결됨 · 누르면 시작" : "코드로 방을 만들어 번갈아 잇기",
          "#10b981",
          () => (lobby.live() ? netAgain() : (menuEl.classList.remove("on"), lobby.open(true))),
        ],
      ];
      menuEl.replaceChildren(
        h(
          "div",
          { class: "lx" },
          h(
            "div",
            { class: "lx-head" },
            h("div", { class: "lx-title" }, h("small", { text: "WORD CHAIN" }), h("b", { text: "모드 고르기" })),
            menuSeat,
            h("div", { class: "grow" }),
            h(
              "div",
              { class: "lx-seg big" },
              ...[
                ["normal", "🙂 보통 · 15초"],
                ["hard", "🔥 어려움 · 10초"],
              ].map(([k, t]) =>
                h("button", {
                  class: level === k ? "on" : "",
                  text: t,
                  onclick: () => {
                    level = k;
                    arStore.set("wordLevel", k);
                    ctx.sound("tick");
                    toReady();
                  },
                }),
              ),
            ),
          ),
          h(
            "div",
            { class: "lx-list" },
            ...bars.map(([id, ic, en, name, sub, c, go], n) =>
              h(
                "button",
                { class: "lx-bar", style: `--c:${c};--d:${n * 40}ms`, onclick: go },
                h("span", { class: "lx-ic", text: ic }),
                h("div", { class: "lx-t" }, h("small", { text: en }), h("b", { text: name }), h("span", { text: sub })),
                id === "mo0" && best ? h("span", { class: "lx-info", text: `🏆 ${best}개` }) : null,
                h("i", { class: "lx-go" }),
              ),
            ),
          ),
          h(
            "div",
            { class: "lx-keys" },
            ...[
              ["명사만", "두 글자 이상"],
              ["두음법칙", "리→이 · 녀→여"],
              ["뜻", "단어 아래에 · 누르면 다시 찾기"],
              ["💡", "힌트 3번"],
            ].map(([k, t]) => h("span", {}, h("kbd", { text: k }), t)),
          ),
        ),
      );
      menuEl.classList.add("on");
      input2.disabled = true;
      msg.className = "wc-msg";
      say("단어 이어 가기 할래요?");
      drawSide();
    }
    async function start(m, first = 0, lv) {
      clearTimers();
      const my = ++gen;
      menuEl.classList.remove("on");
      mode = m;
      if (lv) level = lv;
      players =
        m === "mo"
          ? [
              { id: "me", kind: "me", name: "나" },
              { id: "mo", kind: "bot", name: "섬" },
            ]
          : m === "aiai"
            ? [
                { id: "co", kind: "bot", name: GM_AI },
                { id: "mo", kind: "bot", name: "섬" },
              ]
            : [
                { id: "me", kind: "me", name: "나" },
                { id: "fr", kind: "net", name: "친구" },
              ];
      turn = m === "aiai" ? Math.floor(Math.random() * 2) : first;
      chain = [];
      used = /* @__PURE__ */ new Set();
      need = null;
      hints = 3;
      log.replaceChildren();
      msg.className = "wc-msg";
      state = "loading";
      say("단어장 펴는 중…");
      input2.disabled = true;
      try {
        await wcLoad();
      } catch (e) {
        say("단어장을 못 열었어요");
        flash(String(e.message ?? e));
        state = "ready";
        wcInGame = false;
        return;
      }
      if (my !== gen) return;
      menuEl.classList.remove("on");
      if (m === "mo") lastFirst = first;
      state = "play";
      wcInGame = true;
      ctx.sound("open");
      say(m === "aiai" ? `${GM_AI} 랑 해 볼게요! 구경해요 👀` : m === "net" ? "친구랑 대결! 응원할게요" : players[turn].kind === "me" ? "먼저 아무 단어나 말해 봐요!" : "제가 먼저 할게요!");
      nextTurn();
    }
    function nextTurn() {
      drawSide();
      const p = players[turn];
      if (!p || state !== "play") return;
      deadline = Date.now() + turnMs();
      startTimer();
      if (p.kind === "me") {
        input2.disabled = false;
        window.setTimeout(() => input2.focus(), 30);
      } else {
        input2.disabled = true;
        if (p.kind === "bot") botTurn(p);
      }
    }
    function startTimer() {
      clearTimeout(timer);
      timeEl.classList.add("on");
      const my = gen;
      const tick = () => {
        if (my !== gen || state !== "play") return;
        const left2 = deadline - Date.now();
        timeBar.style.width = `${Math.max(0, left2 / turnMs()) * 100}%`;
        timeEl.classList.toggle("hurry", left2 < 4e3);
        timeEl.classList.toggle("them", players[turn]?.kind !== "me");
        // 시간 초과는 그 차례 사람 쪽에서만 판정 (친구 차례는 친구가 알려 줌)
        if (left2 <= 0 && players[turn]?.kind !== "net") return lose(turn, "시간이 다 됐어요");
        timer = window.setTimeout(tick, 100);
      };
      tick();
    }
    function check(w) {
      if (!/^[가-힣]{2,}$/.test(w)) return "한글 두 글자 이상으로 써 주세요";
      if (need && !wcStarts(need).includes(w[0])) return `'${need}' 로 시작해야 해요`;
      if (used.has(w)) return "이미 나온 단어예요";
      if (!WC.all.has(w)) return "사전에 없는 말이에요 (명사만 돼요)";
      return "";
    }
    function submit() {
      if (state !== "play" || input2.disabled || players[turn]?.kind !== "me") return;
      const w = input2.value.trim().replace(/\s+/g, "");
      if (!w) return;
      const bad = check(w);
      if (bad) {
        ctx.sound("error");
        return flash(bad);
      }
      input2.value = "";
      msg.className = "wc-msg";
      if (mode === "net") lobby.send({ t: "word", w });
      ctx.sound("send");
      accept(w);
    }
    function accept(w) {
      used.add(w);
      chain.push({ who: turn, word: w });
      bubble(turn, w);
      need = w[w.length - 1];
      turn = (turn + 1) % players.length;
      nextTurn();
    }
    function botTurn(p) {
      const my = gen;
      if (p.id === "mo") ctx.react("thinking", null, 6e3);
      if (mode === "mo") say(["음… 뭐가 있더라", "잠깐만요…", "아 그거!", "흐음…"][Math.floor(Math.random() * 4)]);
      thinkT = window.setTimeout(
        () => {
          if (my !== gen || state !== "play") return;
          const w = wcChoose(need, used, mode === "aiai" ? "normal" : level, chain.length);
          if (!w) return lose(turn, need ? `'${need}' 로 시작하는 말을 못 찾았어요` : "");
          if (p.id === "mo") ctx.react("finished", "wink", 1200);
          ctx.sound("pop");
          const n = wcNexts(w);
          if (mode === "mo") say(n < 5 ? `'${w[w.length - 1]}'… 어렵죠? 😏` : ["자, 이어 봐요", "받아라!", "쉽죠?", `'${w[w.length - 1]}' 차례예요`][Math.floor(Math.random() * 4)]);
          else if (mode === "aiai" && p.id === "mo") say(["이거다!", "어때요?", `${GM_AI} 차례~`][Math.floor(Math.random() * 3)]);
          accept(w);
        },
        mode === "aiai" ? 1300 + Math.random() * 1400 : 600 + Math.random() * 1100,
      );
    }
    function hint() {
      if (state !== "play" || !hints || !need || players[turn]?.kind !== "me") return;
      const starts = wcStarts(need);
      const cands = starts.flatMap((s) => (WC.common.get(s) ?? []).filter((w) => !used.has(w)));
      const any = cands.length ? cands : starts.flatMap((s) => (WC.byFirst.get(s) ?? []).filter((w) => !used.has(w)));
      if (!any.length) return flash("섬 도 모르겠대요… 포기해도 괜찮아요", false);
      hints--;
      const w = wcPick(any);
      flash(`💡 ${w[0]}${"○".repeat(w.length - 1)} (${w.length}글자)`, false);
      drawSide();
      ctx.sound("tick");
    }
    /** idx 번 사람이 졌어요 */
    function lose(idx, why, fromNet = false) {
      if (state !== "play") return;
      clearTimers();
      state = "over";
      wcInGame = false;
      input2.disabled = true;
      const loser = players[idx];
      const winner = players[(idx + 1) % players.length];
      if (loser?.kind === "me" && mode === "net" && !fromNet) lobby.send({ t: "lose", why });
      bubble(idx, "…", why, true);
      const meIdx = players.findIndex((p) => p.kind === "me");
      const mine = chain.filter((c) => c.who === meIdx).length;
      if (meIdx >= 0 && mine > best) {
        best = mine;
        arStore.set("wordBest", best);
      }
      const iWon = winner?.kind === "me";
      if (iWon) {
        const cr = card.getBoundingClientRect();
        const r = log.getBoundingClientRect();
        gmConfetti(card, r.left - cr.left + r.width / 2, r.top - cr.top + r.height / 2, 110, 1.1);
        ctx.sound("finish");
      } else ctx.sound(mode === "aiai" ? "proud" : "error");
      if (mode === "mo") {
        say(iWon ? "우와 내가 졌어요! 다음엔 안 져요" : "내가 이겼다! 한 판 더?");
        ctx.react("finished", iWon ? "proud" : "happy");
      } else if (mode === "aiai") {
        say(winner?.id === "mo" ? "이겼다~ 🎉" : `${GM_AI} 가 이겼네요…`);
        ctx.react("finished", winner?.id === "mo" ? "proud" : "yawn");
      } else say(iWon ? "친구를 이겼어요! 🎉" : "아깝다! 한 판 더!");
      flash(
        mode === "aiai"
          ? `🏁 ${winner?.name} 승! · ${chain.length}개 이음`
          : `${iWon ? "🎉 이겼어요!" : "😵 졌어요"} · 내가 이은 단어 ${mine}개${meIdx >= 0 && mine === best && mine > 0 ? " · 최고 기록!" : ""}`,
        !iWon && mode !== "aiai",
      );
      drawSide();
    }
    function lobbySpot() {
      const s = arSpot(el, lobby.x(), 30);
      return { ...s, x: s.x - 40 };
    }
    function netAgain() {
      if (!lobby.live()) return lobby.open(true);
      if (lobby.role() === "host") {
        const first = Math.random() < 0.5 ? "host" : "guest";
        lobby.send({ t: "start", first, level });
        void start("net", first === "host" ? 0 : 1);
      } else {
        lobby.send({ t: "again" });
        flash("친구(방장)에게 다시 하자고 했어요", false);
      }
    }
    input2.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        submit();
      }
    });
    void Promise.all([arStore.get("wordBest", 0), arStore.get("wordLevel", "normal")]).then(([b, lv]) => {
      best = b;
      level = lv;
      drawSide();
    });
    toReady();
    return {
      id: "word",
      el,
      height: () => (menuEl.classList.contains("on") ? 440 : 410),
      wash: () => "#a78bfa",
      bot: () => (lobby.isOpen() ? lobbySpot() : menuEl.classList.contains("on") && menuSeat.isConnected ? arSpot(el, menuSeat, 34) : arSpot(el, moSeat, 44)),
      panelBot: () => (lobby.isOpen() ? lobbySpot() : menuEl.classList.contains("on") && menuSeat.isConnected ? arSpot(el, menuSeat, 34) : arSpot(el, moSeat, 44)),
      state: () => (state === "play" && players[turn]?.id === "mo" ? "thinking" : "idle"),
      inGame: () => lobby.any(),
      watching: () => mode === "aiai" && state === "play",
      stopWatch: () => toReady(),
      enter() {
        void wcLoad().catch(() => {});
        if (state === "play" && !input2.disabled) input2.focus();
      },
      leave() {},
      key(e) {
        if (e.target === input2) return false;
        if (lobby.isOpen() && e.key === "Escape") return (lobby.open(false), true);
        return false;
      },
    };
  }

  // src/app/views/duel.ts — 둘이 하는 미니게임 (오목 · 알까기) 이 함께 쓰는 것: 게임 방법 · 친구랑 방 · 결과 · 큰 효과
  /** 📖 게임 방법 창 */
  function gmHelp(ctx, o) {
    const mini2 = (t) => h("span", { class: "gm-ex", text: t });
    const el = h(
      "div",
      { class: "yt-help gm-help" },
      h("div", { class: "yt-help-head" }, h("b", { text: o.title }), h("div", { class: "grow" }), h("button", { class: "yt-x", text: "✕", title: "닫기", onclick: () => show(false) })),
      h("ol", { class: "yt-rules" }, ...o.rules.map((r) => h("li", { text: r }))),
      h(
        "div",
        { class: "yt-cats" },
        ...o.cats.map(([b, s, ex, em], i) =>
          h("div", { class: `yt-cat${i === 0 && o.firstSec ? " sec" : ""}` }, h("b", { text: b }), h("span", { text: s }), ex ? mini2(ex) : h("span"), h("em", { text: em || "" })),
        ),
      ),
    );
    let on = false;
    let pending = false;
    function show(v, quiet = false) {
      on = v;
      el.classList.toggle("on", v);
      o.onToggle?.(v);
      if (!quiet) ctx.sound(v ? "open" : "close");
      try {
        void chrome.storage.local.set({ [o.key]: true });
      } catch {}
      ctx.relayout();
    }
    try {
      void chrome.storage.local
        .get(o.key)
        .then((r) => {
          pending = !r[o.key];
        })
        .catch(() => {});
    } catch {}
    return {
      el,
      show,
      isOpen: () => on,
      x: () => el.querySelector(".yt-x"),
      /** 처음 들어올 때 한 번 */
      firstTime() {
        if (pending) {
          pending = false;
          show(true, true);
        }
      },
    };
  }
  /** 👥 친구랑 방 (만들기 · 코드로 들어가기) — 요트와 같은 PeerJS 방식 */
  function gmLobby(ctx, o) {
    let net = null;
    let isOpen = false;
    const codeBox = h("div", { class: "yt-code" });
    const copyBtn = h("button", { class: "yt-btn ghost", text: "코드 복사" });
    const hostBtn = h("button", { class: "yt-btn", text: "방 만들기" });
    const codeIn = h("input", { class: "yt-codein", placeholder: "친구에게 받은 코드 6자리", maxlength: "6", spellcheck: "false", autocomplete: "off" });
    const joinBtn = h("button", { class: "yt-btn", text: "들어가기" });
    const msg = h("div", { class: "yt-lmsg" });
    const el = h(
      "div",
      { class: "yt-help yt-lobby" },
      h("div", { class: "yt-help-head" }, h("b", { text: o.title }), h("div", { class: "grow" }), h("button", { class: "yt-x", text: "✕", title: "닫기", onclick: () => open(false) })),
      h(
        "div",
        { class: "yt-lcols" },
        h(
          "div",
          { class: "yt-lbox" },
          h("b", { text: "방 만들기" }),
          h("span", { text: `코드를 친구에게 보내 주세요. 친구도 '${o.game}' 을 고른 다음 코드를 넣어야 해요.` }),
          hostBtn,
          codeBox,
          copyBtn,
        ),
        h("div", { class: "yt-lbox" }, h("b", { text: "친구 방에 들어가기" }), h("span", { text: `친구가 보낸 ${o.game} 방 코드를 넣어요.` }), codeIn, joinBtn),
      ),
      msg,
      h("div", { class: "yt-lnote", text: `${o.note} · 서로 찾을 때만 무료 공개 서버(PeerJS)를 거치고, 게임은 둘이 직접 주고받아요 · 게임 중엔 이 탭(섬)을 닫지 마세요` }),
    );
    const say = (t, bad = false) => {
      msg.textContent = t;
      msg.classList.toggle("bad", bad);
    };
    function draw() {
      const waiting = net?.role === "host" && !net.live;
      codeBox.textContent = waiting && net.code ? net.code.split("").join(" ") : "";
      codeBox.classList.toggle("on", !!(waiting && net.ready));
      copyBtn.style.display = waiting && net.ready ? "" : "none";
      hostBtn.textContent = waiting ? "방 닫기" : "방 만들기";
      hostBtn.disabled = net?.role === "guest";
      const joining = net?.role === "guest" && !net.live;
      joinBtn.textContent = joining ? "취소" : "들어가기";
      joinBtn.disabled = net?.role === "host";
      codeIn.disabled = !!net;
    }
    function open(v) {
      isOpen = v;
      el.classList.toggle("on", v);
      o.onToggle?.(v);
      ctx.sound(v ? "open" : "close");
      draw();
      if (v && !net) window.setTimeout(() => codeIn.focus(), 60);
      ctx.relayout();
    }
    codeIn.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        void join(codeIn.value);
      }
      e.stopPropagation();
    });
    codeIn.addEventListener("input", () => {
      codeIn.value = codeIn.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    });
    hostBtn.addEventListener("click", () => {
      if (net?.role === "host" && !net.live) {
        leave();
        say("");
      } else if (!net) void host();
    });
    joinBtn.addEventListener("click", () => {
      if (net?.role === "guest" && !net.live) {
        leave();
        say("");
      } else if (!net) void join(codeIn.value);
    });
    copyBtn.addEventListener("click", () => {
      if (!net?.code) return;
      void navigator.clipboard.writeText(net.code).then(
        () => {
          ctx.sound("tick");
          say(`코드 ${net?.code ?? ""} 복사했어요 · 친구에게 보내 주세요`);
        },
        () => say("복사가 안 돼요. 코드를 직접 알려 주세요", true),
      );
    });
    const peerId = (code) => `isle-${o.prefix}-${code.toLowerCase()}`;
    function newCode() {
      let c = "";
      for (const x of crypto.getRandomValues(new Uint32Array(6))) c += YT_CODE_ABC[x % YT_CODE_ABC.length];
      return c;
    }
    function send(m) {
      const c = net?.conn;
      if (c && c.open) {
        try {
          c.send(m);
        } catch {}
      }
    }
    function wire(c, me) {
      c.on("data", (m) => {
        if (net !== me || !m || typeof m !== "object") return;
        if (me.role === "guest" && !me.live) {
          me.live = true;
          window.clearTimeout(me.giveUp);
          if (isOpen) open(false);
          o.onStart("guest");
        }
        o.onData(m);
      });
      c.on("close", () => {
        if (net === me) lost("친구와 연결이 끊겼어요");
      });
      c.on("error", () => {
        if (net === me) lost("친구와 연결이 끊겼어요");
      });
    }
    async function host(tries = 0) {
      if (net && tries === 0) return;
      say("방을 여는 중…");
      try {
        await ytLoadPeer();
      } catch (e) {
        say(e.message, true);
        return;
      }
      const code = newCode();
      const peer = new window.Peer(peerId(code), await ytPeerOpts());
      const me = { role: "host", peer, conn: null, code, live: false, ready: false };
      net = me;
      draw();
      peer.on("open", () => {
        if (net !== me) return;
        me.ready = true;
        say("친구를 기다리는 중… 친구가 코드를 넣으면 바로 시작해요");
        ctx.sound("pop");
        draw();
      });
      peer.on("connection", (c) => {
        if (net !== me) return c.close();
        if (me.conn) {
          c.on("open", () => {
            c.send({ t: "full" });
            window.setTimeout(() => c.close(), 400);
          });
          return;
        }
        me.conn = c;
        wire(c, me);
        c.on("open", () => {
          if (net !== me) return;
          me.live = true;
          if (isOpen) open(false);
          o.onStart("host");
          send({ t: "hello" });
        });
      });
      peer.on("error", (e) => {
        if (net !== me) return;
        if (e.type === "unavailable-id" && tries < 3) {
          peer.destroy();
          net = null;
          void host(tries + 1);
          return;
        }
        if (me.live) return lost(ytNetErr(e));
        leave();
        say(ytNetErr(e), true);
        ctx.sound("error");
      });
      peer.on("disconnected", () => {
        if (net === me && !me.live)
          try {
            peer.reconnect();
          } catch {}
      });
    }
    async function join(raw) {
      if (net) return;
      const code = String(raw || "")
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "");
      if (code.length !== 6) {
        say("코드는 6자리예요", true);
        ctx.sound("error");
        codeIn.focus();
        return;
      }
      say("친구 방을 찾는 중…");
      try {
        await ytLoadPeer();
      } catch (e) {
        say(e.message, true);
        return;
      }
      const peer = new window.Peer(await ytPeerOpts());
      const me = { role: "guest", peer, conn: null, code, live: false };
      net = me;
      draw();
      me.giveUp = window.setTimeout(() => {
        if (net === me && !me.live) {
          leave();
          say(`방을 못 찾았어요. 코드가 맞는지, 친구가 '${o.game}' 방을 열어 두었는지 확인해 주세요`, true);
          ctx.sound("error");
        }
      }, 15e3);
      peer.on("open", () => {
        if (net !== me) return;
        const c = peer.connect(peerId(code), { reliable: true, serialization: "json" });
        me.conn = c;
        wire(c, me);
        c.on("open", () => {
          if (net === me) say("연결됐어요! 판을 받는 중…");
        });
      });
      peer.on("error", (e) => {
        if (net !== me) return;
        window.clearTimeout(me.giveUp);
        if (me.live) return lost(ytNetErr(e));
        leave();
        say(e?.type === "peer-unavailable" ? `그 코드의 ${o.game} 방이 없어요. 다른 게임 방 코드가 아닌지 확인해 주세요` : ytNetErr(e), true);
        ctx.sound("error");
      });
    }
    function lost(why) {
      const was = net?.live;
      leave(why);
      if (!was) say(why, true);
      else ctx.sound("error");
    }
    /** 연결 끊기 (live 였으면 게임에 알림) */
    function leave(why = "") {
      const n = net;
      net = null;
      if (n) {
        window.clearTimeout(n.giveUp);
        try {
          n.conn?.close();
        } catch {}
        try {
          n.peer?.destroy();
        } catch {}
        if (n.live) o.onEnd(why);
      }
      draw();
    }
    draw();
    return { el, open, isOpen: () => isOpen, send, leave, live: () => !!net?.live, role: () => net?.role ?? null, any: () => !!net, x: () => el.querySelector(".yt-x") };
  }
  /** 🏆 결과 화면 (요트와 같은 모양) */
  function gmResult(ctx, card) {
    let isOpen = false;
    const el = h("div", { class: "yt-result" });
    card.append(el);
    function show(o) {
      const medal = ["", "🥇", "🥈", "🥉"];
      el.replaceChildren(
        h(
          "div",
          { class: `yt-rbox${o.won ? " won" : ""}` },
          h("div", { class: "yt-rays" }),
          h("div", { class: "yt-trophy", text: o.trophy }),
          h("div", { class: "yt-rhead", text: o.head }),
          h("div", { class: "yt-rsub", text: o.sub }),
          h(
            "div",
            { class: "yt-rlist" },
            ...o.rows.map((r) =>
              h(
                "div",
                { class: `yt-rrow${r.rank === 1 ? " win" : ""}${r.me ? " me" : ""}` },
                h("span", { class: "yt-rk", text: medal[r.rank] || `${r.rank}등` }),
                r.ava === "mo" ? h("span", { class: "yt-ava mo res-mo" }) : h("span", { class: `yt-ava ${r.ava}` }, h("i"), h("i"), h("b")),
                h("b", { class: "yt-rn", text: r.name }),
                h("span", { class: "yt-rb", text: r.info || "" }),
                h("em", { class: "yt-rs", text: r.score }),
              ),
            ),
          ),
          o.rec ? h("div", { class: "yt-rrec", text: o.rec }) : null,
          h(
            "div",
            { class: "yt-racts" },
            h("button", {
              class: "yt-btn",
              text: o.againText || "한 판 더",
              onclick: () => {
                hide();
                o.again();
              },
            }),
            h("button", { class: "yt-btn ghost", text: "판 보기", onclick: () => hide() }),
          ),
        ),
      );
      isOpen = true;
      el.classList.add("on");
      ctx.relayout();
      if (o.won) {
        window.setTimeout(() => bjConfetti(card, card.clientWidth / 2, 120, 140, 1.4), 150);
        window.setTimeout(() => bjConfetti(card, card.clientWidth * 0.2, 60, 60, 0.9), 650);
        window.setTimeout(() => bjConfetti(card, card.clientWidth * 0.8, 60, 60, 0.9), 900);
        ctx.sound("proud");
      }
    }
    function hide() {
      if (!isOpen) return;
      isOpen = false;
      el.classList.remove("on");
      ctx.relayout();
    }
    return { el, show, hide, isOpen: () => isOpen, spot: () => el.querySelector(".res-mo") };
  }
  /** ✨ 큰 글자 효과 (요트! 와 같은 모양) — over 요소 위에 */
  function gmFx(ctx, card, over, word, sub, kind = "gold") {
    const cr = card.getBoundingClientRect();
    const tr = over.getBoundingClientRect();
    const fxEl = h(
      "div",
      { class: `yt-yfx bj-fx${kind === "red" ? " small" : ""}` },
      h("div", { class: "yt-yrays" }),
      h("div", { class: "yt-yword", text: word }),
      sub ? h("div", { class: "yt-ysub", text: sub }) : null,
    );
    fxEl.style.cssText = `left:${tr.left - cr.left}px;top:${tr.top - cr.top}px;width:${tr.width}px;height:${tr.height}px`;
    card.append(fxEl);
    if (kind === "gold") {
      ctx.sound("love");
      window.setTimeout(() => ctx.sound("proud"), 380);
      bjConfetti(card, tr.left - cr.left + tr.width / 2, tr.top - cr.top + tr.height / 2, 110, 1.2);
    } else ctx.sound("pop");
    window.setTimeout(() => fxEl.remove(), 2400);
  }
  /** 둘이 하는 게임 공통 틀: 이름표(나 · 상대) · 섬 자리 · 위쪽 막대 */
  function gmPlayerCard(kind, name, stoneCls) {
    const ava = kind === "mo" ? h("span", { class: "yt-ava mo gm-moava" }) : h("span", { class: `yt-ava ${kind}` }, h("i"), h("i"), h("b"));
    const nm = h("b", { class: "gm-pn", text: name });
    const sub = h("small", { class: "gm-ps" });
    const el = h("div", { class: `gm-pc ${kind}` }, ava, h("div", { class: "gm-pt" }, nm, sub), h("i", { class: `gm-stone ${stoneCls}` }));
    return { el, ava, nm, sub, stone: el.querySelector(".gm-stone") };
  }

  // ── ⚫ 오목 ──────────────────────────────────────────────────────────
  // 15×15 · 다섯 개 이상 이으면 승 · 쌍삼(열린 3 두 개를 한 번에) 금지 — 둘 다 똑같이.
  var OM_N = 15;
  var OM_DIRS = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ];
  var omAt = (b, x, y) => (x < 0 || y < 0 || x >= OM_N || y >= OM_N ? -1 : b[y * OM_N + x]);
  /** 그 방향으로 놓은 돌을 가운데로 한 줄 (X 내 돌 · O 상대/벽 · . 빈칸) */
  function omLine(b, idx, c, dx, dy, r = 5) {
    const x0 = idx % OM_N,
      y0 = Math.floor(idx / OM_N);
    let s = "";
    for (let k = -r; k <= r; k++) {
      const v = k === 0 ? c : omAt(b, x0 + dx * k, y0 + dy * k);
      s += v === c ? "X" : v === 0 ? "." : "O";
    }
    return s;
  }
  function omRun(b, idx, c, dx, dy) {
    const x0 = idx % OM_N,
      y0 = Math.floor(idx / OM_N);
    const cells = [idx];
    for (const sgn of [1, -1]) {
      for (let k = 1; k < OM_N; k++) {
        const x = x0 + dx * k * sgn,
          y = y0 + dy * k * sgn;
        if (omAt(b, x, y) !== c) break;
        cells.push(y * OM_N + x);
      }
    }
    return cells;
  }
  /** 이 자리에 c 를 두면 다섯 줄이 되나 → 그 줄 */
  function omFive(b, idx, c) {
    for (const [dx, dy] of OM_DIRS) {
      const run = omRun(b, idx, c, dx, dy);
      if (run.length >= 5) return run;
    }
    return null;
  }
  var OM_OPEN3 = ["..XXX.", ".XXX..", ".XX.X.", ".X.XX."];
  /** 쌍삼: 두면 열린 3 이 두 방향 이상 생기는 자리 (다섯이 되면 괜찮음) */
  function omDoubleThree(b, idx, c) {
    if (b[idx] !== 0 || omFive(b, idx, c)) return false;
    let n = 0;
    for (const [dx, dy] of OM_DIRS) {
      const s = omLine(b, idx, c, dx, dy, 5);
      let hit = false;
      for (const p of OM_OPEN3) {
        for (let i = s.indexOf(p); i >= 0 && !hit; i = s.indexOf(p, i + 1)) if (i <= 5 && i + p.length - 1 >= 5) hit = true;
      }
      // 이미 4 가 되는 줄은 3 으로 치지 않음
      if (hit && !/XXXX|XXX\.X|XX\.XX|X\.XXX/.test(s)) n++;
    }
    return n >= 2;
  }
  var OM_PAT = [
    [/XXXXX/, 1e5],
    [/\.XXXX\./, 2e4],
    [/XXXX\.|\.XXXX|XXX\.X|X\.XXX|XX\.XX/, 3500],
    [/\.\.XXX\.|\.XXX\.\.|\.XX\.X\.|\.X\.XX\./, 1800],
    [/\.XXX\./, 900],
    [/XXX\.\.|\.\.XXX|XX\.X\.|\.X\.XX|X\.\.XX|XX\.\.X|X\.X\.X/, 220],
    [/\.\.XX\.\.|\.\.XX\.|\.XX\.\.|\.X\.X\./, 140],
    [/\.XX\.|\.X\.X|X\.X\./, 40],
    [/X/, 6],
  ];
  /** 이 자리에 c 를 두었을 때의 가치 (네 방향 모양 점수 + 겹치는 위협 덤) */
  function omShape(b, idx, c) {
    let sum = 0,
      big = 0;
    for (const [dx, dy] of OM_DIRS) {
      const s = omLine(b, idx, c, dx, dy, 5);
      let v = 0;
      for (const [re, w] of OM_PAT)
        if (re.test(s)) {
          v = w;
          break;
        }
      if (v >= 900) big++;
      sum += v;
    }
    if (big >= 2) sum += 6e3;
    return sum;
  }
  /** 섬 의 수 — 공격 + 막기, 가까운 자리만 살펴본다 */
  function omBest(b, c, ban33, spice = 0) {
    const o = 3 - c;
    const cand = [];
    let any = false;
    for (let i = 0; i < OM_N * OM_N; i++) {
      if (b[i] !== 0) {
        any = true;
        continue;
      }
      const x = i % OM_N,
        y = Math.floor(i / OM_N);
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2 && !near; dx++) if ((dx || dy) && omAt(b, x + dx, y + dy) > 0) near = true;
      if (near) cand.push(i);
    }
    if (!any) return 7 * OM_N + 7;
    let best = -1,
      bv = -Infinity;
    // AI끼리면 가끔 '막기' 를 깜빡한다 (사람처럼 · 무승부만 나오지 않게) — 4 · 오목 막기는 꼭
    const sloppy = spice > 0 && Math.random() < 0.4;
    for (const i of cand) {
      if (ban33 && omDoubleThree(b, i, c)) continue;
      const atk = omShape(b, i, c);
      const def = omShape(b, i, o);
      const x = i % OM_N,
        y = Math.floor(i / OM_N);
      const center = -(Math.abs(x - 7) + Math.abs(y - 7)) * 0.6;
      // spice: AI끼리 둘 때는 조금 더 공격적이고 덜 뻔하게 (무승부만 나오지 않게)
      const d2 = sloppy && def < 3500 ? def * 0.15 : def;
      const v = atk * (1.12 + spice * 0.25) + d2 + center + Math.random() * (4 + spice * 90);
      if (v > bv) {
        bv = v;
        best = i;
      }
    }
    return best;
  }

  function omokView(ctx) {
    const pairOf = { me: "mo", mo: "me", a: "b", b: "a", co: "mo" };
    const freshSt = (black, white = pairOf[black]) => ({ board: Array(OM_N * OM_N).fill(0), turn: 1, moves: [], over: false, winner: 0, line: null, black, white });
    let self = "me";
    let rec = { w: 0, l: 0, d: 0, games: 0 };
    let st = freshSt("me");
    let soloSaved = null;
    let banner = "";
    let gen = 0;
    let thinking = false;
    const colorOf = (who) => (st.black === who ? 1 : st.white === who ? 2 : 0);
    const whoOf = (c) => (c === 1 ? st.black : st.white);
    const myColor = () => colorOf(self);
    const myTurn = () => !st.over && st.turn === myColor();
    /** 🤖 AI끼리 보기: 아래 자리는 코코, 위는 섬 */
    let watch = false;
    let watchSaved = null;
    const isAI = (id) => id === "mo" || id === "co";
    const bottom = () => (watch ? "co" : self);
    const oppId = () => (watch ? "mo" : self === "me" ? "mo" : self === "a" ? "b" : "a");
    const nameOf = (id) => (id === self ? "나" : id === "mo" ? "섬" : id === "co" ? GM_AI : "친구");
    const kindOf = (id) => (id === self ? "me" : id === "mo" ? "mo" : "fr");

    const title = h("div", { class: "yt-title" });
    const exitBtn = h("button", { class: "yt-exit", text: "새 게임", onclick: () => askNew() });
    const helpBtn = h("button", { class: "yt-howto", text: "게임 방법", onclick: () => help.show(!help.isOpen()) });
    const netBtn = h("button", { class: "yt-howto yt-netbtn", text: "👥 친구랑", onclick: () => (lobby.live() ? lobby.leave("나왔어요") : lobby.open(!lobby.isOpen())) });
    const aiBtn = gmAiBtn(() => setWatch(!watch));
    const bar = h("div", { class: "yt-bar om-bar" }, ctx.gameBtn?.("omok"), title, h("div", { class: "grow" }), aiBtn, netBtn, helpBtn, exitBtn);
    const SIZE = 312;
    const cv = h("canvas", { class: "om-cv", width: String(SIZE * 2), height: String(SIZE * 2) });
    cv.style.width = cv.style.height = `${SIZE}px`;
    const boardWrap = h("div", { class: "om-board" }, cv);
    const pMe = gmPlayerCard("me", "나", "b");
    const pOp = gmPlayerCard("mo", "섬", "w");
    const moveInfo = h("div", { class: "gm-info" });
    const undoBtn = h("button", { class: "bj-btn ghost sm", text: "↶ 무르기", title: "내 수와 섬 수를 하나씩 되돌려요 (혼자 할 때만)", onclick: () => undo() });
    const resignBtn = h("button", { class: "bj-btn ghost sm", text: "🏳 기권", onclick: () => resign() });
    const note = h("div", { class: "yt-note gm-note2" });
    const side = h("div", { class: "gm-side" }, pOp.el, h("div", { class: "gm-vs", text: "VS" }), pMe.el, moveInfo, h("div", { class: "gm-acts" }, undoBtn, resignBtn), note);
    const main = h("div", { class: "gm-main" }, boardWrap, side);
    const card = h("div", { class: "card yacht-card gm-card om-card" }, bar, main);
    const el = h("div", {}, card);
    const help = gmHelp(ctx, {
      key: "omokHelpSeen",
      title: "⚫ 오목 — 게임 방법",
      firstSec: true,
      onToggle: (v) => helpBtn.classList.toggle("on", v),
      rules: [
        "흑과 백이 번갈아 판의 빈 점(줄이 만나는 곳)에 돌을 하나씩 놓아요. 흑이 먼저 둬요.",
        "가로 · 세로 · 대각선으로 내 돌 5개를 먼저 이으면 이겨요. (6개 이상도 승)",
        "쌍삼 금지: 한 수로 '열린 3' 을 두 개 동시에 만드는 자리는 둘 수 없어요 (흑 · 백 모두).",
        "판마다 흑 · 백이 바뀌어요. 👥 친구랑: 친구와 1:1, 섬 는 옆에서 응원해요.",
      ],
      cats: [
        ["모양", "두기 전에 이런 모양을 알아 두면 좋아요", "", ""],
        ["오목", "다섯 개가 한 줄로 → 승리!", "●●●●●", "승"],
        ["열린 4", "양쪽이 다 비어 있는 4 — 상대가 한쪽만 막을 수 있어서 거의 이김", "·●●●●·", "필승"],
        ["4 (막힌 4)", "한쪽이 막힌 4 — 상대가 꼭 막아야 해요", "○●●●●·", "막아!"],
        ["열린 3", "양쪽이 빈 3 — 다음에 열린 4 가 돼요", "·●●●·", "위협"],
        ["쌍삼", "열린 3 을 한 번에 두 개 → 금지 자리 (✕ 로 보여요)", "", "금지"],
        ["4-3", "4 와 열린 3 을 동시에 → 막을 수 없는 공격 (허용)", "", "강수"],
      ],
    });
    const lobby = gmLobby(ctx, {
      game: "오목",
      prefix: "om",
      title: "👥 친구랑 온라인 오목 — 1:1",
      note: "방을 만든 사람이 첫 판 흑(먼저)이고, 판마다 바뀌어요",
      onToggle: (v) => netBtn.classList.toggle("on", v),
      onStart: (role) => {
        if (!soloSaved) soloSaved = { st, rec };
        gen++;
        thinking = false;
        self = role === "host" ? "a" : "b";
        if (role === "host") st = freshSt("a");
        banner = "";
        result.hide();
        ctx.sound("approve");
        ctx.react("finished", "happy", 1600);
        draw();
        sync();
      },
      onData: (m) => onData(m),
      onEnd: (why) => {
        gen++;
        thinking = false;
        self = "me";
        st = soloSaved?.st ?? freshSt("me");
        soloSaved = null;
        result.hide();
        banner = why ? `👥 ${why} · 다시 섬 랑 해요` : "";
        if (banner)
          window.setTimeout(() => {
            banner = "";
            draw();
          }, 6e3);
        draw();
      },
    });
    card.append(help.el, lobby.el);
    const result = gmResult(ctx, card);
    const chat = gmChat(ctx, card, { game: "omok", online: () => lobby.live(), send: (text) => lobby.send({ t: "chat", text }) });
    bar.insertBefore(chat.btn, aiBtn);
    const W = gmWatch(ctx, card, { onStop: () => setWatch(false) });
    function setWatch(on) {
      if (on === watch || lobby.any()) return;
      gen++;
      thinking = false;
      if (on) {
        watchSaved = { st, rec };
        watch = true;
        self = "watch";
        st = freshSt("co", "mo");
        W.show(true, `${GM_AI} vs 섬`);
        chat.mo(`${GM_AI}, 나랑 오목 한 판! 😤`, true);
      } else {
        watch = false;
        self = "me";
        st = watchSaved?.st ?? freshSt("me");
        watchSaved = null;
        W.show(false);
      }
      aiBtn.classList.toggle("on", watch);
      result.hide();
      ctx.sound("open");
      draw();
      aiGo();
    }

    // ── 진행 (혼자 · 방장만) ──
    function sync() {
      if (lobby.role() === "host" && lobby.live()) lobby.send({ t: "state", st });
    }
    let flashT = 0,
      flashText = "";
    function flash(t) {
      flashText = t;
      window.clearTimeout(flashT);
      flashT = window.setTimeout(() => {
        flashText = "";
        draw();
      }, 2200);
      draw();
    }
    let bad = -1,
      badT = 0;
    function place(idx, by) {
      if (st.over || colorOf(by) !== st.turn || st.board[idx] !== 0) return false;
      const c = st.turn;
      if (!watch && omDoubleThree(st.board, idx, c)) {
        if (by === self) {
          bad = idx;
          window.clearTimeout(badT);
          badT = window.setTimeout(() => {
            bad = -1;
            paint();
          }, 900);
          flash("쌍삼은 둘 수 없어요 ✕");
          ctx.sound("error");
          boardWrap.classList.remove("shake");
          void boardWrap.offsetWidth;
          boardWrap.classList.add("shake");
        } else if (lobby.role() === "host") lobby.send({ t: "nope", idx });
        return false;
      }
      const b = st.board.slice();
      b[idx] = c;
      const five = omFive(st.board, idx, c);
      st = { ...st, board: b, moves: [...st.moves, idx], turn: 3 - c };
      ctx.sound(c === 1 ? "tick" : "blip");
      if (five) {
        st = { ...st, over: true, winner: c, line: five };
        finish();
      } else if (st.moves.length >= (watch ? 150 : OM_N * OM_N)) {
        st = { ...st, over: true, winner: 0 };
        finish();
      } else {
        // 상대에게 큰 위협 (열린 4 · 4)이 생기면 섬 가 반응
        const sc = omShape(
          st.board.map((v, i) => (i === idx ? 0 : v)),
          idx,
          c,
        );
        if (sc >= 2e4) flash(`${nameOf(by)} 열린 4!`);
      }
      save();
      draw();
      sync();
      aiGo();
      return true;
    }
    const aiGo = () => {
      if (!st.over && isAI(whoOf(st.turn))) void palMove();
    };
    /** 섬 (또는 🤖 코코) 의 수 */
    async function palMove() {
      const who = whoOf(st.turn);
      if (thinking || st.over || !isAI(who)) return;
      thinking = true;
      const g = gen;
      if (who === "mo") ctx.react("thinking", void 0, 4e3);
      await new Promise((r) => window.setTimeout(r, W.ms(watch ? 650 : 450) + Math.random() * W.ms(500)));
      await W.gate();
      if (g !== gen) return;
      thinking = false;
      // AI끼리는 자유룰 (쌍삼 금지 없이) — 금지가 있으면 둘 다 막기만 하다 판이 꽉 차서 무승부가 너무 잦다
      const i = omBest(st.board, st.turn, !watch, watch ? 1 : 0);
      if (i >= 0) place(i, who);
      else if (watch) newGame();
    }
    function finish() {
      const w = whoOf(st.winner);
      if (!lobby.live() && !watch) {
        rec = { ...rec, games: rec.games + 1, w: rec.w + (w === "me" ? 1 : 0), l: rec.l + (w === "mo" ? 1 : 0), d: rec.d + (st.winner === 0 ? 1 : 0) };
      }
      endFx();
    }
    function endFx() {
      const w = st.winner ? whoOf(st.winner) : null;
      window.setTimeout(() => gmFx(ctx, card, boardWrap, st.line ? "오목!" : w ? "기권승" : "무승부", w ? `${nameOf(w)} 승리` : "", w === self ? "gold" : "red"), 200);
      if (w === self) ctx.react(st.black === "mo" || st.white === "mo" ? "error" : "finished", st.black === "mo" || st.white === "mo" ? void 0 : "happy", 2600);
      else if (w === "mo") ctx.react("finished", "proud", 2600);
      else ctx.react("finished", "wink", 2200);
      chat.mo(w === "mo" ? "오목! 내가 이겼다 ✌️" : w === self ? "졌다… 다음엔 꼭 막을 거야" : w ? `${nameOf(w)} 잘하는데?` : "무승부라니!", true);
      autoNext();
      window.setTimeout(() => {
        if (!st.over) return;
        const tie = !w;
        const iWon = w === self;
        const ids = watch ? ["co", "mo"] : [self, oppId()];
        result.show({
          won: iWon,
          trophy: iWon ? "🏆" : w === "mo" ? "🧙" : "⚫",
          head: tie ? "무승부" : iWon ? "우승!" : `${nameOf(w)} 승리`,
          sub: `${st.moves.length}수 만에 끝났어요`,
          rows: ids
            .map((id) => ({
              rank: tie ? 1 : id === w ? 1 : 2,
              ava: kindOf(id),
              name: nameOf(id),
              info: colorOf(id) === 1 ? "흑 ●" : "백 ○",
              score: tie ? "무" : id === w ? "승" : "패",
              me: id === self,
            }))
            .sort((a, b) => a.rank - b.rank),
          rec: lobby.live() || watch ? "" : `${rec.w}승 ${rec.l}패${rec.d ? ` ${rec.d}무` : ""}`,
          again: () => askNew(true),
        });
      }, 1500);
    }
    /** 🤖 AI끼리면 결과를 잠깐 보여 주고 다음 판 */
    function autoNext() {
      if (!watch) return;
      const g = gen;
      window.setTimeout(async () => {
        await W.gate();
        if (g === gen && watch && st.over) newGame();
      }, W.ms(6e3));
    }
    function undo() {
      if (lobby.live() || st.over || thinking || st.moves.length < 2 || !myTurn()) return;
      const moves = st.moves.slice(0, -2);
      const b = Array(OM_N * OM_N).fill(0);
      moves.forEach((m, i) => (b[m] = i % 2 === 0 ? 1 : 2));
      st = { ...st, board: b, moves, turn: moves.length % 2 === 0 ? 1 : 2 };
      ctx.sound("close");
      save();
      draw();
    }
    function resign() {
      if (st.over) return;
      if (lobby.role() === "guest") return lobby.send({ t: "resign" });
      doResign(self);
    }
    function doResign(who) {
      if (st.over) return;
      st = { ...st, over: true, winner: 3 - colorOf(who), line: null };
      flash(`${nameOf(who)} 기권`);
      finish();
      save();
      draw();
      sync();
    }
    let sure = 0;
    function askNew(force = false) {
      if (!force && !st.over && st.moves.length > 0 && Date.now() - sure > 3e3) {
        sure = Date.now();
        exitBtn.textContent = "정말요? 한 번 더";
        exitBtn.classList.add("sure");
        window.setTimeout(() => {
          exitBtn.classList.remove("sure");
          draw();
        }, 3e3);
        return;
      }
      sure = 0;
      exitBtn.classList.remove("sure");
      if (lobby.role() === "guest") return lobby.send({ t: "again" });
      newGame();
    }
    function newGame() {
      gen++;
      thinking = false;
      // 흑(먼저)을 번갈아
      const prevBlack = st.black;
      const pair = lobby.live() ? ["a", "b"] : watch ? ["co", "mo"] : ["me", "mo"];
      const nb = st.moves.length || st.over ? pair.find((x) => x !== prevBlack) : prevBlack;
      st = freshSt(
        nb,
        pair.find((x) => x !== nb),
      );
      result.hide();
      ctx.sound("open");
      save();
      draw();
      sync();
      aiGo();
    }
    function save() {
      if (lobby.any() || watch) return;
      try {
        void chrome.storage.local.set({ omokVs: { st, rec } });
      } catch {}
    }
    async function load() {
      try {
        const { omokVs } = await chrome.storage.local.get("omokVs");
        if (omokVs) {
          rec = { ...rec, ...omokVs.rec };
          if (omokVs.st && !omokVs.st.over && omokVs.st.black && !lobby.any()) st = omokVs.st;
        }
      } catch {}
      draw();
      aiGo();
    }
    function onData(m) {
      if (m.t === "chat" && typeof m.text === "string") return chat.add("fr", m.text.slice(0, 120));
      if (lobby.role() === "host") {
        const theirs = !st.over && whoOf(st.turn) === "b";
        if (m.t === "move" && theirs && Number.isInteger(m.idx) && m.idx >= 0 && m.idx < OM_N * OM_N) place(m.idx, "b");
        else if (m.t === "resign") doResign("b");
        else if (m.t === "again") newGame();
        else sync();
        return;
      }
      if (m.t === "state") {
        const was = st.over;
        const before = st.moves.length;
        st = m.st;
        if (st.moves.length > before) ctx.sound(st.moves.length % 2 ? "tick" : "blip");
        if (!st.over) result.hide();
        draw();
        if (!was && st.over) endFx();
      } else if (m.t === "nope") {
        bad = m.idx;
        window.setTimeout(() => {
          bad = -1;
          paint();
        }, 900);
        flash("쌍삼은 둘 수 없어요 ✕");
        ctx.sound("error");
      }
    }

    // ── 그리기 ──
    const PAD = 14;
    const CELL = (SIZE - PAD * 2) / (OM_N - 1);
    let hover = -1;
    let dropAt = 0,
      dropIdx = -1;
    const xy = (i) => [PAD + (i % OM_N) * CELL, PAD + Math.floor(i / OM_N) * CELL];
    function paint() {
      const g = cv.getContext("2d");
      g.setTransform(2, 0, 0, 2, 0, 0);
      const wood = g.createLinearGradient(0, 0, SIZE, SIZE);
      wood.addColorStop(0, "#f0c987");
      wood.addColorStop(1, "#d9a55a");
      g.fillStyle = wood;
      g.fillRect(0, 0, SIZE, SIZE);
      g.strokeStyle = "rgba(90,55,20,.75)";
      g.lineWidth = 1;
      for (let k = 0; k < OM_N; k++) {
        const p = PAD + k * CELL;
        g.beginPath();
        g.moveTo(PAD, p);
        g.lineTo(SIZE - PAD, p);
        g.moveTo(p, PAD);
        g.lineTo(p, SIZE - PAD);
        g.stroke();
      }
      g.fillStyle = "rgba(70,40,10,.85)";
      for (const [a, b2] of [
        [3, 3],
        [3, 11],
        [11, 3],
        [11, 11],
        [7, 7],
      ]) {
        g.beginPath();
        g.arc(PAD + a * CELL, PAD + b2 * CELL, 3, 0, Math.PI * 2);
        g.fill();
      }
      const R = CELL * 0.46;
      const stone = (x, y, c, alpha = 1, scale = 1) => {
        g.save();
        g.globalAlpha = alpha;
        g.shadowColor = "rgba(0,0,0,.35)";
        g.shadowBlur = 3;
        g.shadowOffsetY = 1.5;
        const gr = g.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.1, x, y, R * scale);
        if (c === 1) {
          gr.addColorStop(0, "#666");
          gr.addColorStop(1, "#0b0b0b");
        } else {
          gr.addColorStop(0, "#fff");
          gr.addColorStop(1, "#cfd3d8");
        }
        g.fillStyle = gr;
        g.beginPath();
        g.arc(x, y, R * scale, 0, Math.PI * 2);
        g.fill();
        g.restore();
      };
      const now = performance.now();
      st.board.forEach((v, i) => {
        if (!v) return;
        const [x, y] = xy(i);
        const t = i === dropIdx ? Math.min(1, (now - dropAt) / 160) : 1;
        stone(x, y, v, 1, 1 + (1 - t) * 0.35);
      });
      const last = st.moves[st.moves.length - 1];
      if (last != null) {
        const [x, y] = xy(last);
        g.fillStyle = "#e74c3c";
        g.beginPath();
        g.arc(x, y, 3, 0, Math.PI * 2);
        g.fill();
      }
      if (hover >= 0 && myTurn() && st.board[hover] === 0) {
        const [x, y] = xy(hover);
        if (omDoubleThree(st.board, hover, myColor())) {
          g.strokeStyle = "#e74c3c";
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(x - 6, y - 6);
          g.lineTo(x + 6, y + 6);
          g.moveTo(x + 6, y - 6);
          g.lineTo(x - 6, y + 6);
          g.stroke();
        } else stone(x, y, myColor(), 0.45);
      }
      if (bad >= 0) {
        const [x, y] = xy(bad);
        g.strokeStyle = "#e74c3c";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(x, y, R, 0, Math.PI * 2);
        g.stroke();
      }
      if (st.line) {
        const pts = st.line.map(xy).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        g.save();
        g.strokeStyle = "rgba(247,201,72,.95)";
        g.lineWidth = 5;
        g.lineCap = "round";
        g.shadowColor = "#f7c948";
        g.shadowBlur = 10 + 6 * Math.sin(now / 160);
        g.beginPath();
        g.moveTo(...pts[0]);
        g.lineTo(...pts[pts.length - 1]);
        g.stroke();
        g.restore();
      }
      if (now - dropAt < 170 || st.line) requestAnimationFrame(paint);
    }
    let lastLen = 0;
    function draw() {
      if (st.moves.length !== lastLen) {
        if (st.moves.length > lastLen) {
          dropIdx = st.moves[st.moves.length - 1];
          dropAt = performance.now();
        }
        lastLen = st.moves.length;
      }
      const opp = oppId();
      const myC = myColor();
      title.textContent = st.over
        ? st.winner
          ? whoOf(st.winner) === self
            ? "🎉 이겼어요!"
            : `${nameOf(whoOf(st.winner))} 승리`
          : "무승부"
        : myTurn()
          ? "내 차례예요"
          : `${nameOf(whoOf(st.turn))} 차례예요`;
      bar.classList.toggle("mo", !st.over && !myTurn() && opp === "mo");
      bar.classList.toggle("fr", !st.over && !myTurn() && opp !== "mo");
      // 이름표: 위가 상대, 아래가 나
      const oppKind = kindOf(opp);
      pOp.el.className = `gm-pc ${oppKind}${!st.over && whoOf(st.turn) === opp ? " on" : ""}`;
      pOp.ava.className = oppKind === "mo" ? "yt-ava mo gm-moava" : `yt-ava ${oppKind}`;
      pOp.ava.replaceChildren(...(oppKind === "mo" ? [] : [h("i"), h("i"), h("b")]));
      pOp.nm.textContent = nameOf(opp);
      pOp.sub.textContent = `${colorOf(opp) === 1 ? "흑 · 먼저" : "백"}`;
      pOp.stone.className = `gm-stone ${colorOf(opp) === 1 ? "b" : "w"}`;
      const bt = bottom(),
        btC = colorOf(bt),
        btK = kindOf(bt);
      pMe.el.className = `gm-pc ${btK}${!st.over && st.turn === btC ? " on" : ""}`;
      pMe.ava.className = `yt-ava ${btK}`;
      pMe.nm.textContent = nameOf(bt);
      pMe.sub.textContent = `${btC === 1 ? "흑 · 먼저" : "백"}`;
      pMe.stone.className = `gm-stone ${btC === 1 ? "b" : "w"}`;
      aiBtn.disabled = lobby.any();
      netBtn.disabled = watch;
      resignBtn.style.display = watch ? "none" : "";
      moveInfo.textContent = flashText || (st.over ? "판이 끝났어요" : `${st.moves.length + 1}수째 · ${st.turn === 1 ? "흑" : "백"} 차례`);
      moveInfo.classList.toggle("flash", !!flashText);
      undoBtn.style.display = lobby.live() || watch ? "none" : "";
      undoBtn.disabled = st.over || !myTurn() || st.moves.length < 2;
      resignBtn.disabled = st.over;
      netBtn.textContent = lobby.live() ? "👥 나가기" : lobby.any() ? "👥 연결 중…" : "👥 친구랑";
      if (!exitBtn.classList.contains("sure")) exitBtn.textContent = st.over ? "한 판 더" : "새 게임";
      note.textContent =
        banner ||
        (watch ? `🤖 ${GM_AI} vs 섬 · 자유룰 · ${st.moves.length}수째` : lobby.live() ? "👥 친구랑 1:1 · 섬 는 응원 중" : `${rec.w}승 ${rec.l}패${rec.d ? ` ${rec.d}무` : ""} · 쌍삼 금지`);
      paint();
      ctx.relayout();
    }
    const idxAt = (e) => {
      const r = cv.getBoundingClientRect();
      const x = Math.round((e.clientX - r.left - PAD) / CELL);
      const y = Math.round((e.clientY - r.top - PAD) / CELL);
      return x < 0 || y < 0 || x >= OM_N || y >= OM_N ? -1 : y * OM_N + x;
    };
    let lastHoverSound = 0;
    cv.addEventListener("pointermove", (e) => {
      const i = idxAt(e);
      if (i !== hover) {
        hover = i;
        paint();
        if (i >= 0 && myTurn() && Date.now() - lastHoverSound > 140) {
          lastHoverSound = Date.now();
        }
      }
    });
    cv.addEventListener("pointerleave", () => {
      hover = -1;
      paint();
    });
    cv.addEventListener("click", (e) => {
      const i = idxAt(e);
      if (i < 0 || !myTurn() || st.board[i] !== 0) return;
      if (lobby.role() === "guest") {
        if (omDoubleThree(st.board, i, myColor())) {
          bad = i;
          window.setTimeout(() => {
            bad = -1;
            paint();
          }, 900);
          flash("쌍삼은 둘 수 없어요 ✕");
          ctx.sound("error");
          return;
        }
        lobby.send({ t: "move", idx: i });
        return;
      }
      place(i, self);
    });
    void load();
    return {
      id: "omok",
      el,
      height: () => 426,
      wash: () => "#d9a55a",
      bot: () => spotOf(),
      panelBot: () => spotOf(),
      state: () => (thinking ? "thinking" : "idle"),
      inGame: () => lobby.any(),
      watching: () => watch,
      stopWatch: () => setWatch(false),
      enter() {
        help.firstTime();
        window.requestAnimationFrame(() => draw());
      },
      leave() {},
      key(e) {
        if (e.target instanceof HTMLInputElement) return false;
        if (e.key === "Escape") {
          if (help.isOpen()) return (help.show(false), true);
          if (lobby.isOpen()) return (lobby.open(false), true);
          if (result.isOpen()) return (result.hide(), true);
        }
        if (help.isOpen() && (e.key === " " || e.key === "Enter")) return (help.show(false), true);
        if (e.key.toLowerCase() === "u" || e.key === "Backspace") return (undo(), true);
        return false;
      },
    };
    function spotOf() {
      const vr = el.parentElement?.getBoundingClientRect();
      if (result.isOpen() && vr) {
        const r2 = result.spot()?.getBoundingClientRect();
        if (r2?.width) return { x: r2.left - vr.left + r2.width / 2, y: r2.top - vr.top + r2.height / 2, d: 26 };
      }
      const over = help.isOpen() ? help.x() : lobby.isOpen() ? lobby.x() : null;
      if (over && vr) {
        const r = over.getBoundingClientRect();
        return { x: r.left - vr.left - 30, y: r.top - vr.top + r.height / 2 + 2, d: 28 };
      }
      const r = (pOp.ava.classList.contains("mo") ? pOp.ava : pMe.el).getBoundingClientRect();
      if (!vr || !r.width) return { x: 560, y: 90, d: 40 };
      if (!pOp.ava.classList.contains("mo")) return { x: r.right - vr.left - 18, y: r.top - vr.top - 2, d: 30 };
      return { x: r.left - vr.left + r.width / 2, y: r.top - vr.top + r.height / 2, d: Math.min(r.width, r.height) * 1.05 };
    }
  }

  // ── 🥌 알까기 ────────────────────────────────────────────────────────
  // 바둑판 위에서 내 돌을 손가락으로 튕겨 상대 돌을 판 밖으로! 상대 돌을 다 떨어뜨리면 승.
  var AK_W = 312;
  var AK_R = 10;
  var AK_N = 7;
  var AK_MAX = 15;
  /** 같은 계산 → 같은 결과 (친구 화면과 맞추려고 sin/cos 없이 덧셈 · 곱셈 · sqrt 만) */
  function akStep(s) {
    let moving = false;
    for (const p of s) {
      if (p.out) continue;
      const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      if (v > 0) {
        const nv = Math.max(0, v * 0.985 - 0.045);
        p.vx = v ? (p.vx / v) * nv : 0;
        p.vy = v ? (p.vy / v) * nv : 0;
        p.x += p.vx;
        p.y += p.vy;
        if (nv > 0.02) moving = true;
        else p.vx = p.vy = 0;
      }
    }
    for (let i = 0; i < s.length; i++) {
      const a = s[i];
      if (a.out) continue;
      for (let j = i + 1; j < s.length; j++) {
        const b = s[j];
        if (b.out) continue;
        const dx = b.x - a.x,
          dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= 4 * AK_R * AK_R || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const nx = dx / d,
          ny = dy / d;
        const over2 = (2 * AK_R - d) / 2;
        a.x -= nx * over2;
        a.y -= ny * over2;
        b.x += nx * over2;
        b.y += ny * over2;
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel > 0) {
          const k = rel * 0.96;
          a.vx -= k * nx;
          a.vy -= k * ny;
          b.vx += k * nx;
          b.vy += k * ny;
          a.hit = b.hit = (a.hit || 0) + 1;
          moving = true;
        }
      }
    }
    for (const p of s) {
      if (!p.out && (p.x < 0 || p.y < 0 || p.x > AK_W || p.y > AK_W)) {
        p.out = true;
        p.fell = { x: p.x, y: p.y };
        p.vx = p.vy = 0;
      }
    }
    return moving;
  }
  function akSim(stones, i, vx, vy, maxSteps = 900) {
    const s = stones.map((p) => ({ x: p.x, y: p.y, c: p.c, out: p.out, vx: 0, vy: 0 }));
    s[i].vx = vx;
    s[i].vy = vy;
    for (let k = 0; k < maxSteps; k++) if (!akStep(s)) break;
    return s;
  }
  function akSetup() {
    const s = [];
    const gap = AK_W / (AK_N + 1);
    for (let k = 0; k < AK_N; k++) {
      s.push({ x: gap * (k + 1), y: AK_W - 58 - (k % 2) * 24, c: 1, out: false, vx: 0, vy: 0 });
      s.push({ x: gap * (k + 1), y: 58 + (k % 2) * 24, c: 2, out: false, vx: 0, vy: 0 });
    }
    return s;
  }
  /** 섬 의 한 수 — 내 돌 × 상대 돌 × 힘 × 각도를 다 굴려 보고 제일 좋은 것 */
  async function akBest(stones, c, cancel) {
    const mine = stones.map((p, i) => [p, i]).filter(([p]) => !p.out && p.c === c);
    const foes = stones.filter((p) => !p.out && p.c !== c);
    let best = null,
      bv = -Infinity;
    for (const [p, i] of mine) {
      for (const f of foes) {
        const dx = f.x - p.x,
          dy = f.y - p.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        for (const off of [-0.07, -0.03, 0, 0.03, 0.07]) {
          // 작은 각도 틀기 (회전 근사)
          const ux = dx / d - (dy / d) * off,
            uy = dy / d + (dx / d) * off;
          const un = Math.sqrt(ux * ux + uy * uy);
          for (const pw of [0.55, 0.75, 0.95]) {
            const vx = (ux / un) * AK_MAX * pw,
              vy = (uy / un) * AK_MAX * pw;
            const r = akSim(stones, i, vx, vy, 700);
            const foeOut = r.filter((q, k) => q.out && !stones[k].out && q.c !== c).length;
            const ownOut = r.filter((q, k) => q.out && !stones[k].out && q.c === c).length;
            // 남은 내 돌이 가장자리에 너무 가까우면 감점
            let edge = 0;
            for (const q of r) if (!q.out && q.c === c) edge += Math.max(0, 30 - Math.min(q.x, q.y, AK_W - q.x, AK_W - q.y));
            const v = foeOut * 100 - ownOut * 130 - edge * 0.8 + Math.random() * 6;
            if (v > bv) {
              bv = v;
              best = { i, vx, vy };
            }
          }
        }
      }
      await new Promise((r) => window.setTimeout(r, 0));
      if (cancel()) return null;
    }
    return best;
  }

  function alkkagiView(ctx) {
    const pairOf = { me: "mo", mo: "me", a: "b", b: "a", co: "mo" };
    const freshSt = (black, white = pairOf[black]) => ({ stones: akSetup(), turn: 1, over: false, winner: 0, shots: 0, black, white });
    let self = "me";
    let rec = { w: 0, l: 0, d: 0 };
    let st = freshSt("me");
    let soloSaved = null;
    let banner = "";
    let gen = 0;
    let thinking = false;
    let moving = false;
    let pendingState = null;
    const colorOf = (who) => (st.black === who ? 1 : st.white === who ? 2 : 0);
    const whoOf = (c) => (c === 1 ? st.black : st.white);
    const myColor = () => colorOf(self);
    const myTurn = () => !st.over && !moving && st.turn === myColor();
    /** 🤖 AI끼리 보기: 아래 자리는 코코, 위는 섬 */
    let watch = false;
    let watchSaved = null;
    const isAI = (id) => id === "mo" || id === "co";
    const bottom = () => (watch ? "co" : self);
    const oppId = () => (watch ? "mo" : self === "me" ? "mo" : self === "a" ? "b" : "a");
    const nameOf = (id) => (id === self ? "나" : id === "mo" ? "섬" : id === "co" ? GM_AI : "친구");
    const kindOf = (id) => (id === self ? "me" : id === "mo" ? "mo" : "fr");
    const left = (c) => st.stones.filter((p) => !p.out && p.c === c).length;
    /** 친구(방장 아닌 쪽)는 판을 뒤집어서 내 돌이 아래에 오게 */
    const flip = () => self === "b";

    const title = h("div", { class: "yt-title" });
    const exitBtn = h("button", { class: "yt-exit", text: "새 게임", onclick: () => askNew() });
    const helpBtn = h("button", { class: "yt-howto", text: "게임 방법", onclick: () => help.show(!help.isOpen()) });
    const netBtn = h("button", { class: "yt-howto yt-netbtn", text: "👥 친구랑", onclick: () => (lobby.live() ? lobby.leave("나왔어요") : lobby.open(!lobby.isOpen())) });
    const aiBtn = gmAiBtn(() => setWatch(!watch));
    const bar = h("div", { class: "yt-bar ak-bar" }, ctx.gameBtn?.("alkkagi"), title, h("div", { class: "grow" }), aiBtn, netBtn, helpBtn, exitBtn);
    const SIZE = AK_W;
    const cv = h("canvas", { class: "om-cv ak-cv", width: String(SIZE * 2), height: String(SIZE * 2) });
    cv.style.width = cv.style.height = `${SIZE}px`;
    const boardWrap = h("div", { class: "om-board ak-board" }, cv);
    const pMe = gmPlayerCard("me", "나", "b");
    const pOp = gmPlayerCard("mo", "섬", "w");
    const info = h("div", { class: "gm-info" });
    const resignBtn = h("button", { class: "bj-btn ghost sm", text: "🏳 기권", onclick: () => resign() });
    const note = h("div", { class: "yt-note gm-note2" });
    const side = h("div", { class: "gm-side" }, pOp.el, h("div", { class: "gm-vs", text: "VS" }), pMe.el, info, h("div", { class: "gm-acts" }, resignBtn), note);
    const main = h("div", { class: "gm-main" }, boardWrap, side);
    const card = h("div", { class: "card yacht-card gm-card ak-card" }, bar, main);
    const el = h("div", {}, card);
    const help = gmHelp(ctx, {
      key: "alkHelpSeen",
      title: "🥌 알까기 — 게임 방법",
      firstSec: true,
      onToggle: (v) => helpBtn.classList.toggle("on", v),
      rules: [
        `서로 바둑돌 ${AK_N}개씩 놓고 시작해요. 내 돌은 아래, 상대 돌은 위.`,
        "내 차례에 내 돌 하나를 꾹 눌러 뒤로 당겼다가 놓으면 반대쪽으로 튕겨 나가요. 많이 당길수록 세게!",
        "판 밖으로 떨어진 돌은 빠져요. 내 돌이 떨어져도 빠지니 조심!",
        "상대 돌을 먼저 다 떨어뜨리면 이겨요. 👥 친구랑: 1:1, 섬 는 응원해요.",
      ],
      cats: [
        ["조작", "돌을 누른 채로 뒤로 끌면 화살표가 나와요. 화살표 쪽으로 날아가요", "", ""],
        ["세기", "끈 길이만큼 세져요 (점 5개가 최대)", "●●●●●", "최대"],
        ["알까기", "내 돌로 상대 돌을 맞혀 판 밖으로", "● → ○", "+1"],
        ["더블!", "한 번에 상대 돌 두 개 이상", "● → ○○", "효과!"],
        ["자살 주의", "너무 세게 치면 내 돌도 같이 떨어져요", "", "−1"],
        ["팁", "가장자리 상대 돌을 노리고, 내 돌은 가운데에 두면 안전해요", "", ""],
      ],
    });
    const lobby = gmLobby(ctx, {
      game: "알까기",
      prefix: "ak",
      title: "👥 친구랑 온라인 알까기 — 1:1",
      note: "둘 다 자기 돌이 아래에 보여요 · 방을 만든 사람이 첫 판 먼저",
      onToggle: (v) => netBtn.classList.toggle("on", v),
      onStart: (role) => {
        if (!soloSaved) soloSaved = { st, rec };
        gen++;
        thinking = false;
        moving = false;
        self = role === "host" ? "a" : "b";
        if (role === "host") st = freshSt("a");
        banner = "";
        result.hide();
        ctx.sound("approve");
        ctx.react("finished", "happy", 1600);
        draw();
        sync();
      },
      onData: (m) => onData(m),
      onEnd: (why) => {
        gen++;
        thinking = false;
        moving = false;
        self = "me";
        st = soloSaved?.st ?? freshSt("me");
        soloSaved = null;
        result.hide();
        banner = why ? `👥 ${why} · 다시 섬 랑 해요` : "";
        if (banner)
          window.setTimeout(() => {
            banner = "";
            draw();
          }, 6e3);
        draw();
      },
    });
    card.append(help.el, lobby.el);
    const result = gmResult(ctx, card);
    const chat = gmChat(ctx, card, { game: "alkkagi", online: () => lobby.live(), send: (text) => lobby.send({ t: "chat", text }) });
    bar.insertBefore(chat.btn, aiBtn);
    const W = gmWatch(ctx, card, { onStop: () => setWatch(false) });
    function setWatch(on) {
      if (on === watch || lobby.any()) return;
      gen++;
      thinking = false;
      moving = false;
      falls = [];
      if (on) {
        watchSaved = { st, rec };
        watch = true;
        self = "watch";
        st = freshSt("co", "mo");
        W.show(true, `${GM_AI} vs 섬`);
        chat.mo(`${GM_AI}, 나랑 알까기 한 판! 😤`, true);
      } else {
        watch = false;
        self = "me";
        st = watchSaved?.st ?? freshSt("me");
        watchSaved = null;
        W.show(false);
      }
      aiBtn.classList.toggle("on", watch);
      result.hide();
      ctx.sound("open");
      draw();
      aiGo();
    }
    function sync() {
      if (lobby.role() === "host" && lobby.live()) lobby.send({ t: "state", st: strip(st) });
    }
    const strip = (s) => ({ ...s, stones: s.stones.map((p) => ({ x: p.x, y: p.y, c: p.c, out: p.out, vx: 0, vy: 0 })) });
    let flashT = 0,
      flashText = "";
    function flash(t) {
      flashText = t;
      window.clearTimeout(flashT);
      flashT = window.setTimeout(() => {
        flashText = "";
        draw();
      }, 2400);
      draw();
    }

    // ── 쏘기 · 굴리기 ──
    let falls = [];
    /** 실제로 굴러가는 걸 보여 주며 계산 (방장 · 친구 둘 다 같은 계산) */
    function shoot(i, vx, vy, by) {
      return new Promise((done) => {
        const p = st.stones[i];
        if (!p || p.out || moving) return done(false);
        moving = true;
        const g = gen;
        const before = st.stones.map((q) => q.out);
        p.vx = vx;
        p.vy = vy;
        ctx.sound("slap");
        let steps = 0;
        let lastHit = 0;
        const tick = () => {
          if (g !== gen) return done(false);
          let still = true;
          for (let k = 0; k < 2; k++) {
            if (akStep(st.stones)) still = false;
            steps++;
          }
          let hits = 0;
          for (const q of st.stones)
            if (q.hit) {
              hits += q.hit;
              q.hit = 0;
            }
          if (hits && performance.now() - lastHit > 70) {
            lastHit = performance.now();
            ctx.sound("tick");
          }
          st.stones.forEach((q, k) => {
            if (q.out && !before[k] && !q.fx) {
              q.fx = true;
              falls.push({ x: q.fell.x, y: q.fell.y, c: q.c, t: performance.now() });
              ctx.sound(q.c === myColor() ? "annoyed" : "pop");
            }
          });
          paint();
          if (!still && steps < 1800) return void requestAnimationFrame(tick);
          for (const q of st.stones) q.vx = q.vy = 0;
          moving = false;
          const lostFoe = st.stones.filter((q, k) => q.out && !before[k] && q.c !== st.turn).length;
          const lostOwn = st.stones.filter((q, k) => q.out && !before[k] && q.c === st.turn).length;
          afterShot(by, lostFoe, lostOwn);
          done(true);
        };
        requestAnimationFrame(tick);
      });
    }
    function afterShot(by, foe, own) {
      if (foe >= 2) {
        window.setTimeout(() => gmFx(ctx, card, boardWrap, foe >= 3 ? "트리플!" : "더블!", `${nameOf(by)} · 한 번에 ${foe}개`, "gold"), 50);
        chat.mo(by === "mo" ? "더블!! 봤지? 😎" : `우와 ${nameOf(by)} 한 번에 ${foe}개!`);
      } else if (foe === 1) flash(`${nameOf(by)} 알까기 성공!`);
      if (own) flash(`${nameOf(by)} 돌도 ${own}개 떨어졌어요`);
      if (by === "mo") {
        if (foe) ctx.react("finished", foe >= 2 ? "love" : "wink", 1600);
        else if (own) ctx.react("error", void 0, 1400);
      } else if ((foe && st.black === "mo") || (foe && st.white === "mo")) ctx.react("question", void 0, 1200);
      // 진행은 방장(혼자)만 정한다 — 친구는 방장이 보내는 판으로 맞춤
      if (lobby.role() === "guest") {
        if (pendingState) {
          const m = pendingState;
          pendingState = null;
          applyState(m);
        } else draw();
        return;
      }
      const b = left(1),
        w = left(2);
      st = { ...st, shots: st.shots + 1 };
      if (!b || !w) {
        st = { ...st, over: true, winner: !b && !w ? 3 - st.turn : b ? 1 : 2 };
        finish();
      } else st = { ...st, turn: 3 - st.turn };
      save();
      draw();
      sync();
      aiGo();
    }
    const aiGo = () => {
      if (!st.over && isAI(whoOf(st.turn))) void palShot();
    };
    /** 섬 (또는 🤖 코코) 의 한 수 */
    async function palShot() {
      const who = whoOf(st.turn);
      if (thinking || st.over || moving || !isAI(who)) return;
      thinking = true;
      const g = gen;
      if (who === "mo") ctx.react("thinking", void 0, 5e3);
      draw();
      await new Promise((r) => window.setTimeout(r, W.ms(500)));
      await W.gate();
      if (g !== gen) return;
      const best = await akBest(st.stones, st.turn, () => g !== gen);
      if (g !== gen) return;
      thinking = false;
      if (!best) return;
      // 사람처럼 아주 살짝 빗나가게
      const j = (Math.random() - 0.5) * 0.05;
      const vx = best.vx - best.vy * j,
        vy = best.vy + best.vx * j;
      aimShow = { i: best.i, vx, vy, t: performance.now() };
      paint();
      await new Promise((r) => window.setTimeout(r, W.ms(650)));
      await W.gate();
      if (g !== gen) return;
      aimShow = null;
      void shoot(best.i, vx, vy, who);
    }
    function finish() {
      const w = whoOf(st.winner);
      if (!lobby.live() && !watch) rec = { ...rec, w: rec.w + (w === "me" ? 1 : 0), l: rec.l + (w === "mo" ? 1 : 0) };
      endFx();
    }
    function endFx() {
      const w = whoOf(st.winner);
      window.setTimeout(() => gmFx(ctx, card, boardWrap, w === self ? "승리!" : "패배…", `${nameOf(w)} 승 · 남은 돌 ${left(st.winner)}개`, w === self ? "gold" : "red"), 250);
      if (w === self) ctx.react(st.black === "mo" || st.white === "mo" ? "error" : "finished", st.black === "mo" || st.white === "mo" ? void 0 : "happy", 2600);
      else if (w === "mo") ctx.react("finished", "proud", 2600);
      chat.mo(w === "mo" ? "다 떨어뜨렸다~ 내 승리! 🥌" : w === self ? "으아 내 돌들이… 😭" : `${nameOf(w)} 승리!`, true);
      autoNext();
      window.setTimeout(() => {
        if (!st.over) return;
        const iWon = w === self;
        const ids = watch ? ["co", "mo"] : [self, oppId()];
        result.show({
          won: iWon,
          trophy: iWon ? "🏆" : w === "mo" ? "🧙" : "🥌",
          head: iWon ? "우승!" : `${nameOf(w)} 승리`,
          sub: `${st.shots}번 튕겼어요`,
          rows: ids
            .map((id) => ({ rank: id === w ? 1 : 2, ava: kindOf(id), name: nameOf(id), info: `남은 돌 ${left(colorOf(id))}개`, score: id === w ? "승" : "패", me: id === self }))
            .sort((a, b) => a.rank - b.rank),
          rec: lobby.live() || watch ? "" : `${rec.w}승 ${rec.l}패`,
          again: () => askNew(true),
        });
      }, 1600);
    }
    /** 🤖 AI끼리면 결과를 잠깐 보여 주고 다음 판 */
    function autoNext() {
      if (!watch) return;
      const g = gen;
      window.setTimeout(async () => {
        await W.gate();
        if (g === gen && watch && st.over) newGame();
      }, W.ms(6e3));
    }
    function resign() {
      if (st.over || moving) return;
      if (lobby.role() === "guest") return lobby.send({ t: "resign" });
      doResign(self);
    }
    function doResign(who) {
      if (st.over) return;
      st = { ...st, over: true, winner: 3 - colorOf(who) };
      flash(`${nameOf(who)} 기권`);
      finish();
      save();
      draw();
      sync();
    }
    let sure = 0;
    function askNew(force = false) {
      if (!force && !st.over && st.shots > 0 && Date.now() - sure > 3e3) {
        sure = Date.now();
        exitBtn.textContent = "정말요? 한 번 더";
        exitBtn.classList.add("sure");
        window.setTimeout(() => {
          exitBtn.classList.remove("sure");
          draw();
        }, 3e3);
        return;
      }
      sure = 0;
      exitBtn.classList.remove("sure");
      if (lobby.role() === "guest") return lobby.send({ t: "again" });
      newGame();
    }
    function newGame() {
      gen++;
      thinking = false;
      moving = false;
      falls = [];
      const prev = st.black;
      const pair = lobby.live() ? ["a", "b"] : watch ? ["co", "mo"] : ["me", "mo"];
      const nb = st.shots || st.over ? pair.find((x) => x !== prev) : prev;
      st = freshSt(
        nb,
        pair.find((x) => x !== nb),
      );
      result.hide();
      ctx.sound("open");
      save();
      draw();
      sync();
      aiGo();
    }
    function save() {
      if (lobby.any() || watch) return;
      try {
        void chrome.storage.local.set({ alkVs: { st: strip(st), rec } });
      } catch {}
    }
    async function load() {
      try {
        const { alkVs } = await chrome.storage.local.get("alkVs");
        if (alkVs) {
          rec = { ...rec, ...alkVs.rec };
          if (alkVs.st && !alkVs.st.over && alkVs.st.black && !lobby.any()) st = alkVs.st;
        }
      } catch {}
      draw();
      aiGo();
    }
    function applyState(m) {
      const was = st.over;
      st = m.st;
      for (const q of st.stones) q.fx = q.out;
      if (!st.over) result.hide();
      draw();
      if (!was && st.over) endFx();
    }
    function onData(m) {
      if (m.t === "chat" && typeof m.text === "string") return chat.add("fr", m.text.slice(0, 120));
      if (lobby.role() === "host") {
        const theirs = !st.over && !moving && whoOf(st.turn) === "b";
        if (m.t === "shot" && theirs && Number.isInteger(m.i) && st.stones[m.i] && !st.stones[m.i].out && st.stones[m.i].c === st.turn) {
          const sp = Math.sqrt(m.vx * m.vx + m.vy * m.vy);
          const k = sp > AK_MAX ? AK_MAX / sp : 1;
          lobby.send({ t: "shot", i: m.i, vx: m.vx * k, vy: m.vy * k });
          void shoot(m.i, m.vx * k, m.vy * k, "b");
        } else if (m.t === "resign") doResign("b");
        else if (m.t === "again") newGame();
        else sync();
        return;
      }
      if (m.t === "state") {
        if (moving) pendingState = m;
        else applyState(m);
      } else if (m.t === "shot") {
        // 방장이 보낸 그대로 굴린다 (방장 판 기준)
        if (moving) return;
        const by = whoOf(st.turn);
        void shoot(m.i, m.vx, m.vy, by);
      }
    }

    // ── 그리기 · 조작 ──
    let aim = null;
    let aimShow = null;
    const toView = (x, y) => (flip() ? [AK_W - x, AK_W - y] : [x, y]);
    const fromView = (x, y) => (flip() ? [AK_W - x, AK_W - y] : [x, y]);
    function paint() {
      const g = cv.getContext("2d");
      g.setTransform(2, 0, 0, 2, 0, 0);
      // 🎯 게임 매트 — 고무 매트 색 · 흰 줄 · 가운데 과녁
      const mat = g.createRadialGradient(SIZE / 2, SIZE / 2, 20, SIZE / 2, SIZE / 2, SIZE * 0.75);
      mat.addColorStop(0, "#3fbfae");
      mat.addColorStop(1, "#22857a");
      g.fillStyle = mat;
      g.fillRect(0, 0, SIZE, SIZE);
      g.save();
      g.strokeStyle = "rgba(255,255,255,.22)";
      g.lineWidth = 10;
      g.beginPath();
      g.arc(SIZE / 2, SIZE / 2, SIZE * 0.2, 0, Math.PI * 2);
      g.stroke();
      g.restore();
      g.strokeStyle = "rgba(255,255,255,.38)";
      g.lineWidth = 1;
      const N = 19,
        pad = 10,
        cell = (SIZE - pad * 2) / (N - 1);
      for (let k = 0; k < N; k++) {
        const p = pad + k * cell;
        g.beginPath();
        g.moveTo(pad, p);
        g.lineTo(SIZE - pad, p);
        g.moveTo(p, pad);
        g.lineTo(p, SIZE - pad);
        g.stroke();
      }
      g.fillStyle = "rgba(255,255,255,.75)";
      for (const a of [3, 9, 15])
        for (const b2 of [3, 9, 15]) {
          g.beginPath();
          g.arc(pad + a * cell, pad + b2 * cell, 2.6, 0, Math.PI * 2);
          g.fill();
        }
      const stone = (x, y, c, alpha = 1, glow = false) => {
        g.save();
        g.globalAlpha = alpha;
        g.shadowColor = glow ? "#f7c948" : "rgba(0,0,0,.4)";
        g.shadowBlur = glow ? 12 : 4;
        g.shadowOffsetY = glow ? 0 : 2;
        const gr = g.createRadialGradient(x - AK_R * 0.35, y - AK_R * 0.4, AK_R * 0.1, x, y, AK_R);
        if (c === 1) {
          gr.addColorStop(0, "#666");
          gr.addColorStop(1, "#0b0b0b");
        } else {
          gr.addColorStop(0, "#fff");
          gr.addColorStop(1, "#cfd3d8");
        }
        g.fillStyle = gr;
        g.beginPath();
        g.arc(x, y, AK_R, 0, Math.PI * 2);
        g.fill();
        g.restore();
      };
      const now = performance.now();
      const canPick = myTurn() && !(lobby.role() === "guest" && false);
      st.stones.forEach((p, i) => {
        if (p.out) return;
        const [x, y] = toView(p.x, p.y);
        const mineNow = canPick && p.c === myColor();
        stone(x, y, p.c, 1, aim?.i === i || (mineNow && hoverI === i));
        if (mineNow && !aim) {
          g.save();
          g.strokeStyle = "rgba(247,201,72,.55)";
          g.lineWidth = 1.5;
          g.setLineDash([3, 3]);
          g.beginPath();
          g.arc(x, y, AK_R + 3.5, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }
      });
      // 떨어지는 돌
      falls = falls.filter((f) => now - f.t < 600);
      for (const f of falls) {
        const k = (now - f.t) / 600;
        const [x, y] = toView(Math.max(-8, Math.min(AK_W + 8, f.x)), Math.max(-8, Math.min(AK_W + 8, f.y)));
        g.save();
        g.globalAlpha = 1 - k;
        g.translate(x, y);
        g.scale(1 - k * 0.6, 1 - k * 0.6);
        stone(0, 0, f.c, 1);
        g.restore();
      }
      // 조준 화살표
      const drawAim = (i, vx, vy, col) => {
        const p = st.stones[i];
        if (!p || p.out) return;
        const [x, y] = toView(p.x, p.y);
        const [dx, dy] = flip() ? [-vx, -vy] : [vx, vy];
        const sp = Math.sqrt(dx * dx + dy * dy);
        if (sp < 0.2) return;
        const len = 26 + (sp / AK_MAX) * 90;
        const ux = dx / sp,
          uy = dy / sp;
        g.save();
        g.strokeStyle = col;
        g.fillStyle = col;
        g.lineWidth = 3;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(x + ux * (AK_R + 3), y + uy * (AK_R + 3));
        g.lineTo(x + ux * len, y + uy * len);
        g.stroke();
        const hx = x + ux * len,
          hy = y + uy * len;
        g.beginPath();
        g.moveTo(hx + ux * 8, hy + uy * 8);
        g.lineTo(hx - uy * 6, hy + ux * 6);
        g.lineTo(hx + uy * 6, hy - ux * 6);
        g.closePath();
        g.fill();
        // 세기 점 (5개)
        const n = Math.max(1, Math.round((sp / AK_MAX) * 5));
        for (let k = 0; k < 5; k++) {
          g.globalAlpha = k < n ? 1 : 0.25;
          g.beginPath();
          g.arc(x - ux * (AK_R + 8 + k * 7), y - uy * (AK_R + 8 + k * 7), 2.6, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
      };
      // (시험용) 화면에 보이는 돌 자리
      cv.dataset.s = JSON.stringify(st.stones.map((p) => (p.out ? null : [...toView(p.x, p.y).map(Math.round), p.c])));
      if (aim) drawAim(aim.i, aim.vx, aim.vy, "rgba(231,76,60,.95)");
      if (aimShow) drawAim(aimShow.i, aimShow.vx, aimShow.vy, "rgba(44,155,209,.9)");
      if (falls.length) requestAnimationFrame(paint);
    }
    function draw() {
      const opp = oppId();
      const myC = myColor();
      title.textContent = st.over
        ? whoOf(st.winner) === self
          ? "🎉 이겼어요!"
          : `${nameOf(whoOf(st.winner))} 승리`
        : moving
          ? "데굴데굴…"
          : myTurn()
            ? "내 차례예요 · 돌을 당겨서 튕겨요"
            : `${nameOf(whoOf(st.turn))} 차례예요`;
      bar.classList.toggle("mo", !st.over && st.turn !== myC && opp === "mo");
      bar.classList.toggle("fr", !st.over && st.turn !== myC && opp !== "mo");
      const oppKind = kindOf(opp);
      pOp.el.className = `gm-pc ${oppKind}${!st.over && st.turn === colorOf(opp) ? " on" : ""}`;
      pOp.ava.className = oppKind === "mo" ? "yt-ava mo gm-moava" : `yt-ava ${oppKind}`;
      pOp.ava.replaceChildren(...(oppKind === "mo" ? [] : [h("i"), h("i"), h("b")]));
      pOp.nm.textContent = nameOf(opp);
      pOp.sub.textContent = `남은 돌 ${left(colorOf(opp))} / ${AK_N}`;
      pOp.stone.className = `gm-stone ${colorOf(opp) === 1 ? "b" : "w"}`;
      const bt = bottom(),
        btC = colorOf(bt),
        btK = kindOf(bt);
      pMe.el.className = `gm-pc ${btK}${!st.over && st.turn === btC ? " on" : ""}`;
      pMe.ava.className = `yt-ava ${btK}`;
      pMe.nm.textContent = nameOf(bt);
      pMe.sub.textContent = `남은 돌 ${left(btC)} / ${AK_N}`;
      // 남은 돌을 동그라미로 (● 남음 · ○ 떨어짐)
      const pips = (pc, c) => {
        let p = pc.el.querySelector(".ak-pips");
        if (!p) {
          p = h("div", { class: "ak-pips" });
          pc.el.querySelector(".gm-pt").append(p);
        }
        p.replaceChildren(...Array.from({ length: AK_N }, (_, i) => h("i", { class: i < left(c) ? `on ${c === 1 ? "b" : "w"}` : "" })));
      };
      pips(pOp, colorOf(opp));
      pips(pMe, btC);
      pMe.stone.className = `gm-stone ${btC === 1 ? "b" : "w"}`;
      aiBtn.disabled = lobby.any();
      netBtn.disabled = watch;
      resignBtn.style.display = watch ? "none" : "";
      info.textContent = flashText || (st.over ? "판이 끝났어요" : thinking ? `${nameOf(whoOf(st.turn))}가 노리는 중…` : `${st.shots + 1}번째 · ${st.turn === 1 ? "흑" : "백"} 차례`);
      info.classList.toggle("flash", !!flashText);
      resignBtn.disabled = st.over;
      netBtn.textContent = lobby.live() ? "👥 나가기" : lobby.any() ? "👥 연결 중…" : "👥 친구랑";
      if (!exitBtn.classList.contains("sure")) exitBtn.textContent = st.over ? "한 판 더" : "새 게임";
      note.textContent = banner || (watch ? `🤖 ${GM_AI} vs 섬 · ${st.shots + 1}번째` : lobby.live() ? "👥 친구랑 1:1 · 섬 는 응원 중" : `${rec.w}승 ${rec.l}패 · 돌을 꾹 눌러 뒤로 당겨요`);
      paint();
      ctx.relayout();
    }
    const ptr = (e) => {
      const r = cv.getBoundingClientRect();
      return fromView((e.clientX - r.left) * (SIZE / r.width), (e.clientY - r.top) * (SIZE / r.height));
    };
    let hoverI = -1;
    const pick = (x, y) => st.stones.findIndex((p) => !p.out && p.c === myColor() && (p.x - x) ** 2 + (p.y - y) ** 2 <= (AK_R + 5) ** 2);
    cv.addEventListener("pointerdown", (e) => {
      if (!myTurn()) return;
      const [x, y] = ptr(e);
      const i = pick(x, y);
      if (i < 0) return;
      cv.setPointerCapture(e.pointerId);
      aim = { i, vx: 0, vy: 0 };
      ctx.sound("tick");
      paint();
    });
    cv.addEventListener("pointermove", (e) => {
      const [x, y] = ptr(e);
      if (!aim) {
        const i = myTurn() ? pick(x, y) : -1;
        if (i !== hoverI) {
          hoverI = i;
          cv.style.cursor = i >= 0 ? "grab" : "";
          paint();
        }
        return;
      }
      const p = st.stones[aim.i];
      let dx = p.x - x,
        dy = p.y - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      const PULL = 110;
      const k = Math.min(d, PULL) / PULL;
      aim.vx = d ? (dx / d) * AK_MAX * k : 0;
      aim.vy = d ? (dy / d) * AK_MAX * k : 0;
      cv.style.cursor = "grabbing";
      paint();
    });
    const release = () => {
      if (!aim) return;
      const a = aim;
      aim = null;
      cv.style.cursor = "";
      const sp = Math.sqrt(a.vx * a.vx + a.vy * a.vy);
      if (sp < 1.2 || !myTurn()) {
        paint();
        return;
      }
      if (lobby.role() === "guest") {
        lobby.send({ t: "shot", i: a.i, vx: a.vx, vy: a.vy });
        paint();
        return;
      }
      // 방장이 친 것도 친구 화면에서 똑같이 굴러가게
      if (lobby.live()) lobby.send({ t: "shot", i: a.i, vx: a.vx, vy: a.vy });
      void shoot(a.i, a.vx, a.vy, self);
    };
    cv.addEventListener("pointerup", release);
    cv.addEventListener("pointercancel", () => {
      aim = null;
      paint();
    });
    void load();
    return {
      id: "alkkagi",
      el,
      height: () => 426,
      wash: () => "#22857a",
      bot: () => spotOf(),
      panelBot: () => spotOf(),
      state: () => (thinking ? "thinking" : "idle"),
      inGame: () => lobby.any(),
      watching: () => watch,
      stopWatch: () => setWatch(false),
      enter() {
        help.firstTime();
        window.requestAnimationFrame(() => draw());
      },
      leave() {},
      key(e) {
        if (e.target instanceof HTMLInputElement) return false;
        if (e.key === "Escape") {
          if (aim) return ((aim = null), paint(), true);
          if (help.isOpen()) return (help.show(false), true);
          if (lobby.isOpen()) return (lobby.open(false), true);
          if (result.isOpen()) return (result.hide(), true);
        }
        if (help.isOpen() && (e.key === " " || e.key === "Enter")) return (help.show(false), true);
        return false;
      },
    };
    function spotOf() {
      const vr = el.parentElement?.getBoundingClientRect();
      if (result.isOpen() && vr) {
        const r2 = result.spot()?.getBoundingClientRect();
        if (r2?.width) return { x: r2.left - vr.left + r2.width / 2, y: r2.top - vr.top + r2.height / 2, d: 26 };
      }
      const over = help.isOpen() ? help.x() : lobby.isOpen() ? lobby.x() : null;
      if (over && vr) {
        const r = over.getBoundingClientRect();
        return { x: r.left - vr.left - 30, y: r.top - vr.top + r.height / 2 + 2, d: 28 };
      }
      const r = (pOp.ava.classList.contains("mo") ? pOp.ava : pMe.el).getBoundingClientRect();
      if (!vr || !r.width) return { x: 560, y: 90, d: 40 };
      if (!pOp.ava.classList.contains("mo")) return { x: r.right - vr.left - 18, y: r.top - vr.top - 2, d: 30 };
      return { x: r.left - vr.left + r.width / 2, y: r.top - vr.top + r.height / 2, d: Math.min(r.width, r.height) * 1.05 };
    }
  }

  // ── 🎮 미니게임: 요트 · 오목 · 알까기 고르기 ──
  var GAMES = [
    { id: "yacht", name: "요트 다이스", icon: "🎲", sub: "주사위 5개로 족보 만들기", a: "#f7b733", b: "#e8590c", modes: ["섬", "AI끼리", "친구"] },
    { id: "omok", name: "오목", icon: "⚫", sub: "다섯 개를 먼저 한 줄로", a: "#c08a4b", b: "#5a3b22", modes: ["섬", "AI끼리", "친구"] },
    { id: "alkkagi", name: "알까기", icon: "🥌", sub: "튕겨서 판 밖으로 밀어내기", a: "#38bdf8", b: "#1e40af", modes: ["섬", "AI끼리", "친구"] },
    { id: "tetris", name: "블록 쌓기", icon: "🧱", sub: "TETR.IO 같은 손맛", a: "#818cf8", b: "#6d28d9", modes: ["혼자", "섬", "AI끼리", "친구"] },
    { id: "word", name: "끝말잇기", icon: "🔤", sub: "뜻까지 보여 주는 끝말잇기", a: "#f472b6", b: "#a21caf", modes: ["섬", "AI끼리", "친구"] },
  ];
  function gamesView(ctx) {
    let cur = "yacht";
    let pickOpen = false;
    const picker = h("div", { class: "gm-pick" });
    const gameBtn = (id) => {
      const g = GAMES.find((x) => x.id === id);
      return h(
        "button",
        { class: "yt-howto gm-btn", title: "다른 게임 고르기 (G)", onclick: () => showPick(!pickOpen) },
        h("span", { class: "gm-bi", style: `--a:${g.a};--b:${g.b}`, text: g.icon }),
        h("b", { text: g.name }),
        h("i", { class: "gm-chev" }),
      );
    };
    const sub = { ...ctx, gameBtn };
    const subs = { yacht: yachtView(sub), omok: omokView(sub), alkkagi: alkkagiView(sub), tetris: tetrisView(sub), word: wordView(sub) };
    const el = h("div", { class: "gm-wrap" }, ...Object.values(subs).map((x) => x.el), picker);
    const v = () => subs[cur];
    for (const [k, x] of Object.entries(subs)) if (k !== cur) x.el.style.display = "none";
    function show(id, first = false) {
      if (!subs[id]) return;
      if (id !== cur) {
        // 다른 게임으로 가면 보던 AI끼리 판은 그만
        if (v().watching?.()) v().stopWatch?.();
        v().leave?.();
      }
      cur = id;
      for (const [k, s] of Object.entries(subs)) s.el.style.display = k === cur ? "" : "none";
      if (!first) {
        v().enter?.();
        ctx.sound("open");
      }
      try {
        void chrome.storage.local.set({ miniGame: id });
      } catch {}
      ctx.relayout();
    }
    function showPick(on) {
      pickOpen = on;
      if (on) {
        const busy = v().inGame?.() || false;
        picker.replaceChildren(
          h(
            "div",
            { class: "gp-box" },
            h(
              "div",
              { class: "gp-head" },
              h("b", { text: "게임 고르기" }),
              h("span", { text: "숫자 1–5 · Esc 닫기" }),
              h("div", { class: "grow" }),
              h("button", { class: "gp-x", title: "닫기", onclick: () => showPick(false) }),
            ),
            h(
              "div",
              { class: "gp-grid" },
              ...GAMES.map((g, i) =>
                h(
                  "button",
                  {
                    class: `gp-tile${g.id === cur ? " on" : ""}${busy && g.id !== cur ? " off" : ""}`,
                    style: `--a:${g.a};--b:${g.b}`,
                    onclick: () => {
                      if (busy && g.id !== cur) return;
                      showPick(false);
                      show(g.id);
                    },
                  },
                  h("div", { class: "gp-art" }, h("span", { class: "gp-ic", text: g.icon }), h("i", { class: "gp-num", text: String(i + 1) }), g.id === cur ? h("em", { text: "하는 중" }) : null),
                  h("div", { class: "gp-txt" }, h("b", { text: g.name }), h("small", { text: g.sub })),
                  h("div", { class: "gp-modes" }, ...g.modes.map((m) => h("span", { text: m }))),
                ),
              ),
            ),
            busy ? h("div", { class: "gp-note", text: "👥 친구랑 하는 중이에요 · 바꾸려면 먼저 '나가기'" }) : null,
          ),
        );
        ctx.sound("open");
      }
      picker.classList.toggle("on", on);
      ctx.relayout();
    }
    try {
      void chrome.storage.local
        .get("miniGame")
        .then((r) => {
          if (r.miniGame && subs[r.miniGame] && r.miniGame !== cur) show(r.miniGame, !active);
          else show(cur, true);
        })
        .catch(() => show(cur, true));
    } catch {
      show(cur, true);
    }
    let active = false;
    return {
      id: "yacht",
      el,
      height: () => v().height(),
      wash: () => v().wash?.(),
      bot: () => (pickOpen ? pickSpot() : v().bot()),
      panelBot: () => (pickOpen ? pickSpot() : v().panelBot()),
      state: () => v().state?.() ?? "idle",
      enter() {
        active = true;
        v().enter?.();
      },
      leave() {
        active = false;
        if (pickOpen) showPick(false);
        v().leave?.();
      },
      key(e) {
        if (pickOpen) {
          if (e.key === "Escape") return (showPick(false), true);
          const n = Number(e.key);
          if (n >= 1 && n <= GAMES.length) return (showPick(false), show(GAMES[n - 1].id), true);
          return true;
        }
        if (e.key === "g" && !(e.target instanceof HTMLInputElement)) return (showPick(true), true);
        return v().key?.(e) ?? false;
      },
    };
    function pickSpot() {
      const vr = el.parentElement?.getBoundingClientRect();
      // 고르기 창 왼쪽 위 바깥에서 고개를 내밀고
      const r = picker.querySelector(".gm-box")?.getBoundingClientRect();
      if (vr && r?.width) return { x: Math.max(28, r.left - vr.left - 36), y: r.top - vr.top + 46, d: 40 };
      return v().bot();
    }
  }

  // src/app/app.ts
  var TABS = [
    ["home", "개요", ICONS.house, 0],
    ["chzzk", "치지직 — 네이버 로그인 그대로", CHZ_ICON, 0],
    ["youtube", "유튜브", PY_ICONS.play, 0],
    ["files", "받은 파일", PY_ICONS.folder, 0],
    ["mail", "메일 — Gmail 안 읽은 메일", MAIL_ICON, 0],
  ];
  /** 탭 이름표 — 아이콘만으로는 뭐가 뭔지 헷갈려서 */
  var TAB_NAME = { home: "홈", x: "", chzzk: "치지직", youtube: "유튜브", files: "파일", mail: "메일", yacht: "놀이" };
  var volumeOf = (v) => (Math.max(0, Math.min(100, v ?? 60)) / 100) * 0.2;
  var frameTabReady = Promise.resolve();
  async function main() {
    const mode = location.pathname.includes("island") ? "island" : "panel";
    document.documentElement.classList.add(mode);
    // 이 탭에 섬이 떴다고 알려서, 안의 유튜브/AI 창을 띄울 수 있게 (규칙이 먼저 걸리도록 기다린다)
    frameTabReady = chrome.runtime.sendMessage({ type: "frameTab" }).catch(() => null);
    const settings = await getSettings();
    setCustomAis(settings.customAis);
    Sound.enabled = settings.sound;
    Sound.setVolume(volumeOf(settings.soundVolume));
    chrome.storage.onChanged.addListener((ch, area) => {
      const nv = ch.settings?.newValue;
      if (area !== "local" || !nv) return;
      if (typeof nv.soundVolume === "number") {
        settings.soundVolume = nv.soundVolume;
        Sound.setVolume(volumeOf(nv.soundVolume));
      }
      if (typeof nv.sound === "boolean") {
        settings.sound = nv.sound;
        Sound.enabled = nv.sound;
      }
    });
    let start = "home";
    try {
      const { handoff } = await chrome.storage.session.get("handoff");
      if (handoff && Date.now() - handoff.at < 15e3) {
        start = handoff.view;
        await chrome.storage.session.remove("handoff");
      }
    } catch {}
    const windowId = (await chrome.windows.getCurrent().catch(() => null))?.id;
    const PAL_SIZE = 120;
    const BODY = PAL_SIZE * 0.8 * 0.6;
    const pal = new FaceView(PAL_SIZE);
    pal.setOutfit(settings.outfit);
    const glow = h("div", { id: "bot-glow" });
    const bot = h("div", { id: "bot" }, pal.canvas);
    const hit = h("div", { id: "bot-hit" });
    let hoverTimer = null;
    hit.addEventListener("pointerdown", () => mood.poke());
    hit.addEventListener("pointermove", (e) => {
      if (e.buttons === 0) mood.stroke(e.movementX, e.movementY);
    });
    hit.addEventListener("pointerenter", () => {
      hoverTimer = window.setTimeout(() => {
        if (mood.feeling !== "normal") return;
        pal.emote("love");
        Sound.play("love");
      }, 1600);
    });
    hit.addEventListener("pointerleave", () => {
      if (hoverTimer != null) window.clearTimeout(hoverTimer);
    });
    pal.start();
    let shown = mode === "panel";
    let moodState = null;
    const mood = new Mood(pal, {
      set(st) {
        moodState = st;
        syncBot();
      },
      sound: (n) => Sound.play(n),
      friends: () => (view?.id === "home" ? home.friends() : view?.id === "playroom" ? room.friends() : []),
      visible: () => shown && !document.hidden && settings.moodOn !== false,
      busy: () => view?.id === "approval" || override === "approval",
      enabled: () => settings.moodOn !== false,
      music: () => home.musicOn(),
      botTo: (x, y, ms) => botTo(x, y, ms),
      botHome: (ms) => botHome(ms),
      where: () => (view?.id === "home" ? "home" : view?.id === "playroom" ? "room" : "other"),
      invite: () => showInvite(),
      inviteOn: () => false,
      goRoom: () => go("playroom"),
      goHome: () => go("home"),
      door: () => (view?.id === "playroom" ? room.door() : null),
      openDoor: (ms) => room.openDoor(ms),
      showGame: (name) => room.showGame(name),
      botEnter: (x, y, ms) => botEnter(x, y, ms),
    });
    window.__isleMood = mood;
    for (const ev of ["keydown", "pointerdown", "wheel"]) document.addEventListener(ev, () => mood.activity(), { passive: true, capture: true });
    let override = null;
    let overrideTimer = null;
    let view;
    let prevView = "home";
    const badges = /* @__PURE__ */ new Map();
    const ctx = {
      mode,
      settings,
      async saveSettings(patch) {
        Object.assign(settings, await setSettings(patch));
        setCustomAis(settings.customAis);
        Sound.enabled = settings.sound;
        Sound.setVolume(volumeOf(settings.soundVolume));
        if (settings.sound) void Sound.preload();
        if ("outfit" in patch) pal.setOutfit(settings.outfit);
        drawHeader();
        refresh("feed");
      },
      sound: (n) => Sound.play(n),
      go: (v) => go(v),
      openSocial(src, url) {
        go(src);
        cv.open(url);
      },
      openMail(id) {
        go("mail");
        mv.show(id);
      },
      react(state, emote, ms = 2600) {
        override = state;
        if (overrideTimer != null) window.clearTimeout(overrideTimer);
        overrideTimer = window.setTimeout(() => {
          override = null;
          syncBot();
        }, ms);
        if (emote) pal.emote(emote);
        syncBot();
      },
      relayout: () => layout(),
      approve: (req) => approve(req),
      toPanel: (v) => toPanel(v),
      flash: (t) => flashNote(t),
      badge(v, kind) {
        if (kind) badges.set(v, kind);
        else badges.delete(v);
        home.refresh?.("badges");
        drawHeader();
      },
    };
    const home = homeView(ctx);
    const cv = socialView(ctx, SOCIAL.chzzk);
    const approval = approvalView(ctx);
    const ai = aiView(ctx);
    const room = playroomView(ctx, () => mood.leaveRoom());
    const mv = mailView(ctx);
    const views = [home, cv, ai, youtubeView(ctx), filesView(ctx), mv, settingsView(ctx, pal), approval];
    // ✉️ 학교 화면의 '메일 쓰기' → 메일 화면에 받는 사람 · 제목을 채워서
    ctx.composeMail = (d) => {
      mv.compose(d);
      go("mail");
    };
    const byId = (id) => views.find((v) => v.id === id) ?? home;
    // ⚙ 설정 둘레의 가운데 버튼 = 설정 닫고 하던 화면으로
    ctx.back = () => go(prevView);
    home.badges = badges;
    const tabBtns = /* @__PURE__ */ new Map();
    const tabs = h("div", { class: "tabs" });
    for (const [id, title, icon] of TABS) {
      const b = h(
        "button",
        { class: "tab", title, "data-id": id, "aria-label": TAB_NAME[id] || title, onclick: () => go(id) },
        icon ? svg(icon, id === "youtube" || id === "files" ? 12 : id === "mail" ? 14 : 13, id === "mail" ? 1.8 : 0) : xMark(13),
        h("span", { class: "tab-lb", text: TAB_NAME[id] ?? "" }),
      );
      tabBtns.set(id, b);
      tabs.append(b);
    }
    const dock = h(
      "button",
      {
        title: mode === "island" ? "사이드바로 보내기" : "페이지 위 섬으로",
        onclick: () => (mode === "island" ? toPanel() : toIsland()),
      },
      svg(mode === "island" ? ICON.sidebar : ICON.island, 15, 1.7),
    );
    const gear = h("button", { title: "설정", onclick: () => console.log("\u0001ISLE_OPEN\u0001panel") });
    const speaker = h("button", { title: "소리", onclick: () => void ctx.saveSettings({ sound: !settings.sound }) });
    const close = mode === "island" ? h("button", { title: "닫기 (Esc)", onclick: () => post({ isle: "close" }) }, svg(ICON.close, 13, 1.8)) : null;
    const hideBtn =
      mode === "island"
        ? h(
            "button",
            {
              title: "섬 숨기기 · Alt+M 으로 다시",
              onclick: () => {
                Sound.play("close");
                post({ isle: "hide" });
              },
            },
            svg(PY_ICONS.eyeOff, 13),
          )
        : null;
    // 가운데 상태 알약 — ● CPU 12% (누르면 메모리)
    const statDot = h("i");
    const statTxt = h("span", { text: "CPU …" });
    let statMem = false;
    let lastPc = null;
    const drawStat = () => {
      if (!lastPc) return;
      const memPct = Math.round((lastPc.memUsed / lastPc.memTotal) * 100);
      const pct = statMem ? memPct : lastPc.cpu;
      statDot.style.background = pct == null ? "#6b7079" : levelColor(pct);
      // 사이드바는 좁아서 'CPU' 글자 없이 숫자만 (마우스를 올리면 자세히)
      const cpuW = mode === "panel" ? "" : "CPU ";
      statTxt.textContent = statMem ? `메모리 ${memPct}%` : pct == null ? `${cpuW}…` : `${cpuW}${pct}%`;
      stat.title = `CPU ${lastPc.cpu ?? "…"}% · 메모리 ${gb(lastPc.memUsed)} / ${gb(lastPc.memTotal)}\n(눌러서 CPU ↔ 메모리)`;
    };
    const stat = h(
      "button",
      {
        class: "hstat",
        onclick: () => {
          statMem = !statMem;
          Sound.play("tick");
          drawStat();
        },
      },
      statDot,
      statTxt,
    );
    const pollStat = async () => {
      if (document.hidden) return;
      try {
        lastPc = await readPc();
        drawStat();
      } catch {
        stat.style.display = "none";
      }
    };
    // 섬 브라우저(Electron)에서는 CPU · 메모리를 왼쪽 막대에서 보여 주므로 패널에는 안 띄우고 재지도 않는다
    const IN_ISLE_BROWSER = !!window.__ISLE_BROWSER;
    if (!IN_ISLE_BROWSER) {
      void pollStat();
      window.setTimeout(() => void pollStat(), 700);
      window.setInterval(() => void pollStat(), 2500);
    }
    const header = h("div", { id: "header" }, tabs, IN_ISLE_BROWSER ? null : stat, h("div", { class: "header-actions" }, dock, hideBtn, gear, speaker, close));
    let feedNew = { x: 0, yt: 0, mail: 0, chzzk: 0 };
    async function countFeed() {
      const f = await readFeed();
      feedNew = {
        x: 0,
        yt: settings.ytFeed !== false ? freshCount(f, "yt") : 0,
        mail: settings.mailFeed !== false ? mailFreshCount(f, settings) : 0,
        chzzk: settings.chzzkFeed !== false ? freshCount(f, "chzzk") : 0,
      };
      drawHeader();
    }
    function drawHeader() {
      for (const [id, b] of tabBtns) {
        b.classList.toggle("on", view?.id === id);
        b.style.display = (id === "chzzk" && settings.chzzkOn === false) || (id === "yacht" && settings.gamesOn === false) ? "none" : "";
        b.querySelector(".tab-badge")?.remove();
        const k = badges.get(id);
        const n = id === "x" ? feedNew.x : id === "youtube" ? feedNew.yt : id === "mail" ? feedNew.mail : id === "chzzk" ? feedNew.chzzk : 0;
        if (k && view?.id !== id) b.append(h("i", { class: `tab-badge ${k}` }));
        else if (n && view?.id !== id) b.append(h("i", { class: "tab-badge count" }));
      }
      gear.classList.toggle("on", view?.id === "settings");
      gear.replaceChildren(svg(view?.id === "settings" ? ICONS.gearFill : ICONS.gear, 14));
      speaker.replaceChildren(svg(settings.sound ? ICONS.speakerOn : ICONS.speakerOff, 14));
    }
    const viewsEl = h("div", { id: "views" }, glow, ...views.map((v) => v.el), bot, hit);
    for (const v of views) v.el.classList.add("view");
    const app = h("div", { id: "app" }, header, viewsEl);
    document.body.append(app);
    function go(id) {
      // 🎒 학교 화면은 새 탭(시간표 · 할 일)으로 옮겼어요 — 예전 주소로 오면 홈
      if (id === "school") id = "home";
      // 📺 치지직 기능을 꺼 두면 치지직 화면 대신 홈
      if (id === "chzzk" && settings.chzzkOn === false) id = "home";
      // 🎲 놀이 기능을 꺼 두면 놀이 화면 대신 홈
      if (id === "yacht" && settings.gamesOn === false) id = "home";
      const next = byId(id);
      if (view === next) {
        next.enter?.();
        return;
      }
      if (view && view.id !== "approval" && view.id !== "settings") prevView = view.id;
      if (view) {
        Sound.play("blip");
        if (view.id === "home" && mood.room !== "going") mood.stopPlay();
        if (view.id === "home") hideInvite(null);
        if (view.id === "playroom") {
          mood.stopPlay();
          mood.leftRoom();
          room.hideKids();
          botAway = null;
        }
        view.leave?.();
        view.el.classList.remove("on");
      }
      view = next;
      badges.delete(id);
      document.documentElement.classList.toggle("at-home", view.id === "home");
      view.el.classList.add("on");
      view.enter?.();
      if (id === "youtube") void markSeen("yt");
      if (id === "mail") void markSeen("mail").then(() => void countFeed());
      drawHeader();
      layout();
      home.refresh?.("badges");
      if (id === "playroom") {
        room.hideKids();
        window.setTimeout(() => {
          if (view.id === "playroom") mood.arrive();
        }, 60);
      }
    }
    let botAway = null;
    let lastSpot = null;
    function walkBot(ms) {
      const from = lastSpot;
      const to = spot();
      const dist2 = from ? Math.hypot(to.x - from.x, to.y - from.y) : 0;
      const dur = walkTime(dist2, ms);
      const ease2 = "cubic-bezier(.45,.05,.35,1)";
      hit.style.transition = `transform ${dur}ms ${ease2}`;
      glow.style.transition = `transform ${dur}ms ${ease2}, opacity .4s, background .4s, width ${dur}ms, height ${dur}ms`;
      const fromM = new DOMMatrixReadOnly(getComputedStyle(bot).transform === "none" ? void 0 : getComputedStyle(bot).transform);
      for (const a of bot.getAnimations()) a.cancel();
      bot.style.transition = "none";
      layout();
      const toM = new DOMMatrixReadOnly(getComputedStyle(bot).transform === "none" ? void 0 : getComputedStyle(bot).transform);
      bot.animate(
        walkFrames(
          fromM.e,
          fromM.f,
          toM.e,
          toM.f,
          dur,
          (x, y, rot, k) => {
            const sc = fromM.a + (toM.a - fromM.a) * k;
            return `matrix(${sc}, 0, 0, ${sc}, ${x}, ${y}) rotate(${rot}deg)`;
          },
          6,
        ),
        { duration: dur, easing: "linear" },
      );
      pal.engine.squash();
      return dur;
    }
    function botTo(cx, cy, ms, d = 30) {
      const vr = viewsEl.getBoundingClientRect();
      botAway = { x: cx - vr.left, y: cy - vr.top, d };
      walkBot(ms);
    }
    function botEnter(cx, cy, ms) {
      const vr = viewsEl.getBoundingClientRect();
      botAway = { x: cx - vr.left, y: cy - vr.top, d: 30 };
      for (const a of bot.getAnimations()) a.cancel();
      bot.style.transition = hit.style.transition = glow.style.transition = "none";
      layout();
      void bot.offsetWidth;
      window.setTimeout(() => botHome(ms), 30);
    }
    function botHome(ms) {
      if (!botAway) return;
      botAway = null;
      const dur = walkBot(ms);
      window.setTimeout(() => {
        if (!botAway) {
          bot.style.transition = "";
          hit.style.transition = "";
          glow.style.transition = "";
          pal.engine.hop(0.2);
        }
      }, dur + 50);
    }
    function spot() {
      if (botAway) return botAway;
      return homeSpot();
    }
    function homeSpot() {
      if (mode === "island") return view.bot();
      return view.panelBot?.() ?? { x: 40, y: 40, d: 44 };
    }
    function layout() {
      if (!view) return;
      const s = spot();
      lastSpot = s;
      s.d = s.d * 0.58;
      const k = s.d / BODY;
      bot.style.transform = `translate(${s.x - PAL_SIZE / 2}px, ${s.y - PAL_SIZE / 2}px) scale(${k})`;
      const g = s.d * 1.25;
      glow.style.width = glow.style.height = `${g}px`;
      glow.style.transform = `translate(${s.x - g / 2}px, ${s.y - g / 2 + s.d * 0.04}px)`;
      hit.style.width = hit.style.height = `${s.d}px`;
      hit.style.transform = `translate(${s.x - s.d / 2}px, ${s.y - s.d / 2}px)`;
      syncBot();
      if (mode === "island") {
        const hgt = view.height();
        document.documentElement.style.setProperty("--h", `${hgt}px`);
        post({ isle: "size", h: hgt });
      }
    }
    function syncBot() {
      if (document.hidden || window.__seomIdle) return;
      const s = override ?? moodState ?? view?.state() ?? "idle";
      pal.setState(s);
      glow.style.background = botGlowColor(s);
      glow.style.opacity = String(botGlowOpacity(s));
    }
    window.setInterval(syncBot, 500);
    let staleShown = false;
    const stale = () => {
      if (staleShown) return;
      staleShown = true;
      flashNote(mode === "island" ? "확장이 업데이트됐어요 · Alt+M 으로 섬을 다시 열어 주세요" : "확장이 업데이트됐어요 · 사이드바를 닫았다가 다시 열어 주세요");
    };
    window.addEventListener("unhandledrejection", (e) => {
      const text2 = String(e.reason?.message ?? e.reason ?? "");
      e.preventDefault();
      if (!alive() || /context invalidated|Receiving end does not exist|message port closed/i.test(text2)) return stale();
      console.warn("섬:", text2);
    });
    window.addEventListener("error", (e) => {
      if (!alive() || /context invalidated/i.test(String(e.message))) {
        e.preventDefault();
        stale();
      }
    });
    let approving = null;
    async function approve(req) {
      if (!req.force && !settings.askBeforeDelete) return true;
      while (approving) await approving.catch(() => false);
      const back = view.id;
      const p = approval.ask(req);
      approving = p;
      go("approval");
      Sound.play("approval");
      const ok = await p;
      approving = null;
      Sound.play(ok ? "approve" : "close");
      go(back);
      return ok;
    }
    function post(msg) {
      if (mode === "island" && window.parent !== window) window.parent.postMessage(msg, "*");
    }
    function toPanel(want) {
      const v = want ?? (view.id === "approval" ? prevView : view.id);
      void chrome.storage.session.set({ handoff: { view: v, at: Date.now() } });
      const opening = windowId != null ? chrome.sidePanel.open({ windowId }) : Promise.reject(new Error("창을 몰라요"));
      opening.then(
        () => {
          Sound.play("close");
          post({ isle: "close" });
        },
        () => {
          Sound.play("error");
          ctx.react("question");
          flashNote("툴바의 섬 아이콘(또는 Alt+Shift+M)을 누르면 사이드바로 열려요");
        },
      );
    }
    async function toIsland() {
      const v = view.id === "approval" ? prevView : view.id;
      const r = await chrome.runtime.sendMessage({ type: "island-open", view: v, windowId });
      if (r?.ok) {
        Sound.play("open");
        window.setTimeout(() => window.close(), 120);
      } else {
        Sound.play("error");
        ctx.react("error");
        flashNote(r?.error ?? "이 페이지에는 섬을 띄울 수 없어요");
      }
    }
    const note = h("div", { id: "note" });
    app.append(note);
    let noteTimer = null;
    function flashNote(text2) {
      note.textContent = text2;
      note.classList.add("on");
      if (noteTimer != null) window.clearTimeout(noteTimer);
      noteTimer = window.setTimeout(() => note.classList.remove("on"), 4200);
    }
    const inviteYes = h("button", { class: "btn primary" }, svg(ICONS.check, 10, 3), h("span", { text: "허용" }), h("span", { class: "kbd", text: "Y" }));
    const inviteNo = h("button", { class: "btn secondary" }, h("span", { text: "나중에" }), h("span", { class: "kbd", text: "N" }));
    const invite = h(
      "div",
      { id: "invite", role: "alertdialog", "aria-label": "놀고 싶어해요!" },
      h("div", { class: "inv-dots" }, ...["#FF3B30", "#F472B6", "#A78BFA", "#22C55E"].map((c, i) => h("i", { style: `background:${c};animation-delay:${i * 0.12}s` }))),
      h("div", { class: "inv-txt" }, h("b", { text: "놀고 싶어해요!" }), h("span", { text: "허용하면 다 같이 놀이방으로 가요" })),
      h("div", { class: "inv-acts" }, inviteNo, inviteYes),
    );
    // (놀이방 초대 알림 뺐음)
    let inviteDone = null;
    let inviteTimer = null;
    function showInvite() {
      hideInvite(null);
      invite.classList.add("on");
      Sound.play("approval");
      return new Promise((res) => {
        inviteDone = res;
        inviteTimer = window.setTimeout(() => hideInvite(null), 25e3);
      });
    }
    function hideInvite(v) {
      if (inviteTimer != null) window.clearTimeout(inviteTimer);
      inviteTimer = null;
      invite.classList.remove("on");
      const done = inviteDone;
      inviteDone = null;
      done?.(v);
    }
    inviteYes.addEventListener("click", () => {
      Sound.play("approve");
      hideInvite(true);
    });
    inviteNo.addEventListener("click", () => {
      Sound.play("close");
      hideInvite(false);
    });
    document.addEventListener("keydown", (e) => {
      if (inviteDone && !(e.target instanceof HTMLInputElement)) {
        const k = e.key.toLowerCase();
        if (k === "y" || k === "ㅛ") {
          e.preventDefault();
          Sound.play("approve");
          return hideInvite(true);
        }
        if (k === "n" || k === "ㅜ" || e.key === "Escape") {
          e.preventDefault();
          Sound.play("close");
          return hideInvite(false);
        }
      }
      if (view.key?.(e)) {
        e.preventDefault();
        return;
      }
      if (e.key === "Escape") {
        if (mode === "island") post({ isle: "close" });
        else if (view.id !== "home") go("home");
      }
    });
    window.addEventListener("message", (e) => {
      if (e.source !== window.parent) return;
      if (e.data?.isle === "pointer" && typeof e.data.x === "number") return pal.feedPointer(e.data.x, e.data.y, true);
      if (e.data?.isle === "hidden") {
        shown = false;
        window.__seomIdle = true;
        return;
      }
      if (e.data?.isle === "go" && typeof e.data.id === "string") {
        if (byId(e.data.id)) go(e.data.id);
        return;
      }
      if (e.data?.isle !== "focus") return;
      shown = true;
      window.__seomIdle = false;
      mood.activity();
      void chrome.storage.session
        .get("handoff")
        .then(async ({ handoff }) => {
          if (handoff && Date.now() - handoff.at < 15e3 && handoff.view !== view.id) {
            await chrome.storage.session.remove("handoff");
            go(handoff.view);
          } else view.enter?.();
        })
        .catch(() => view.enter?.());
    });
    function refresh(what) {
      for (const v of views) v.refresh?.(what);
      if (what === "feed" || what === "all") void countFeed();
    }
    chrome.runtime.onMessage.addListener((msg) => {
      if (msg?.type === "refresh") refresh("youtube");
    });
    chrome.downloads.onCreated.addListener(() => refresh("downloads"));
    chrome.downloads.onChanged.addListener((d) => {
      if (d.state || d.filename) refresh("downloads");
    });
    let tabTimer = null;
    const tabsChanged = () => {
      if (tabTimer != null) window.clearTimeout(tabTimer);
      tabTimer = window.setTimeout(() => refresh("tabs"), 400);
    };
    chrome.tabs.onCreated.addListener(tabsChanged);
    chrome.tabs.onRemoved.addListener(tabsChanged);
    chrome.tabs.onUpdated.addListener((_id, info) => {
      if (info.url || info.title || info.audible != null) tabsChanged();
    });
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area === "local" && ch.settings) { Object.assign(settings, ch.settings.newValue ?? {}); try { drawHeader(); } catch {} }
      if (area === "local" && (ch.favorites || ch.ytHistory || ch.recentSearches)) refresh("store");
      if (area === "local" && (ch.feedX || ch.feedYT || ch.feedMail || ch.feedChzzk || ch.feedSeen || ch.feedOpened || ch.feedHidden || ch.feedCleared)) refresh("feed");
    });
    window.setInterval(() => {
      if (!alive()) return stale();
      if (!document.hidden && !window.__seomIdle && (view.id === "home" || view.id === "youtube")) view.refresh?.("tick");
    }, 1500);
    go(byId(start).id === "approval" ? "home" : start);
    refresh("all");
    // 섬 · 사이드바를 열 때마다 알림을 한 번 새로 받아 둔다 (너무 자주는 배경이 알아서 거른다)
    void feedRefresh();
    if (settings.sound) void Sound.preload().then(() => Sound.play(mode === "island" ? "open" : "greeting"));
    window.setTimeout(() => pal.greet(), 250);
    // 처음 누르는 순간 소리 장치를 연다 (키보드로 시작해도)
    document.addEventListener("pointerdown", () => Sound.resume(), { once: true, capture: true });
    document.addEventListener("keydown", () => Sound.resume(), { once: true, capture: true });
    window.setTimeout(() => document.documentElement.classList.add("ready"), 50);
  }
  void main();
})();
