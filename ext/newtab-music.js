"use strict";
// 새 탭 음악 모드 — 지금 재생 중인 유튜브 곡을 큰 화면(흐린 배경 · 가사 · 앨범 카드)으로
(() => {
  const ISL = /island/.test(location.pathname), PANEL = /sidepanel/.test(location.pathname), SMALL = ISL || PANEL;
  const send = m => { try { return chrome.runtime.sendMessage(m).catch(() => null); } catch { return Promise.resolve(null); } };
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const ICON = {
    shuf: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h3.5c2.5 0 3.8 1.2 5 3.2l1.6 2.6c1.2 2 2.5 3.2 5 3.2H21M3 18h3.5c2.5 0 3.8-1.2 5-3.2M13.1 9.2C14.3 7.2 15.6 6 18.1 6H21"/><path d="M18.5 3.5L21 6l-2.5 2.5M18.5 12.5L21 15l-2.5 2.5"/></svg>',
    rep: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l3 3-3 3"/><path d="M4 11V9a3 3 0 0 1 3-3h13"/><path d="M7 21l-3-3 3-3"/><path d="M20 13v2a3 3 0 0 1-3 3H4"/></svg>',
    heart: '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.6 5 6.6 5c2 0 3.5 1.1 5.4 3.2C13.9 6.1 15.4 5 17.4 5c3 0 5 2.8 3.8 6.2-1.7 4.7-9.2 9.3-9.2 9.300z" fill="currentColor"/></svg>',
    prev: '<svg viewBox="0 0 24 24" width="28" height="28"><path d="M17 5l-9 7 9 7z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="28" height="28"><path d="M7 5l9 7-9 7z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="38" height="38"><path d="M8 5.500v13l11-6.500z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="38" height="38"><rect x="6" y="5" width="4.2" height="14" rx="1.2" fill="currentColor"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2" fill="currentColor"/></svg>',
    list: '<svg viewBox="0 0 24 24" width="28" height="28"><path d="M9 6h11M9 12h11M9 18h11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="4.5" cy="6" r="1.5" fill="currentColor"/><circle cx="4.5" cy="12" r="1.5" fill="currentColor"/><circle cx="4.5" cy="18" r="1.5" fill="currentColor"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    mini: '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M8 5.500v13l11-6.500z" fill="currentColor"/></svg>',
    minip: '<svg viewBox="0 0 24 24" width="16" height="16"><rect x="6" y="5" width="4.2" height="14" rx="1.2" fill="currentColor"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2" fill="currentColor"/></svg>'
  };

  let st = null, stAt = 0;           // 마지막으로 받은 재생 상태와 받은 시각
  let id = "", isOpen = false, built = false;
  let lyr = { state: "idle", lines: [], synced: true, tracks: [], lang: "", user: false };
  let curIdx = "", tickT = 0, pollT = 0, lyrSeq = 0;
  let pill, ov, refs = {};
  const memo = new Map();             // 영상 id → 자막 결과 (최근 8곡만)

  /* ── 가사 분석 ── */
  function parseUser(text) {
    const out = []; let offset = 0, stamped = false;
    for (const raw of String(text).split(/\r?\n/)) {
      const off = raw.match(/^\[offset:\s*([+-]?\d+)\s*\]/i);
      if (off) { offset = Number(off[1]) / 1000; continue; }
      const m = [...raw.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
      const line = raw.replace(/\[[^\]]*\]/g, "").trim();
      if (m.length) {
        stamped = true;
        if (!line) continue;
        for (const x of m) out.push({ t: Number(x[1]) * 60 + Number(x[2]) + (x[3] ? Number("0." + x[3]) : 0) + offset, text: line });
      } else if (line) out.push({ t: -1, text: line });
    }
    if (stamped) return { synced: true, lines: out.filter(l => l.t >= 0).sort((a, b) => a.t - b.t) };
    return { synced: false, lines: out };
  }
  const getUser = async vid => { try { return (await chrome.storage.local.get("muLyrics")).muLyrics?.[vid] ?? ""; } catch { return ""; } };
  const setUser = async (vid, text) => {
    try {
      const all = (await chrome.storage.local.get("muLyrics")).muLyrics ?? {};
      if (text) all[vid] = text; else delete all[vid];
      const keys = Object.keys(all); if (keys.length > 80) delete all[keys[0]];
      await chrome.storage.local.set({ muLyrics: all });
    } catch {}
  };

  async function loadFor(vid, lang) {
    const seq = ++lyrSeq;
    lyr = { state: "loading", lines: [], synced: true, tracks: lyr.tracks, lang: "", user: false };
    paintLyrics();
    const mine = await getUser(vid);
    if (seq !== lyrSeq) return;
    if (mine) { const p = parseUser(mine); lyr = { state: p.lines.length ? "ok" : "none", ...p, tracks: [], lang: "", user: true }; paintLyrics(); return; }
    const key = vid + "|" + (lang ?? "");
    let r = memo.get(key);
    if (!r) { r = await send({ type: "ytLyrics", id: vid, lang, tabId: st?.tabId > 0 ? st.tabId : 0, title: st?.title, channel: st?.channel, duration: st?.duration }); if (seq !== lyrSeq) return; if (r && r.ok) { memo.set(key, r); if (memo.size > 8) memo.delete(memo.keys().next().value); } }
    if (!r || r.error) { lyr = { state: "error", lines: [], synced: true, tracks: [], lang: "", user: false }; }
    else lyr = { state: r.ok ? "ok" : "none", lines: r.lines ?? [], synced: true, tracks: r.tracks ?? [], lang: r.lang ?? "", user: false, dbg: r.dbg ?? "" };
    paintLyrics();
  }

  /* ── 상태 받아 오기 ── */
  const nowT = () => !st ? 0 : st.time + (st.paused ? 0 : (performance.now() - stAt) / 1000);
  let onScreen = true;
  if (ISL && "IntersectionObserver" in window) new IntersectionObserver(es => { onScreen = es.some(e => e.isIntersecting); document.documentElement.classList.toggle("off", !onScreen); if (onScreen) void poll(); }).observe(document.documentElement);
  async function poll() {
    if (document.visibilityState !== "visible" || !onScreen) return;
    const s = await send({ type: "ytState" });
    if (s && s.id) { st = s; stAt = performance.now(); } else st = null;
    sync();
  }
  function sync() {
    const playing = !!st && !st.paused;
    document.body.classList.toggle("mu-has", playing || (!!st && isOpen));
    if (!pill) buildPill();
    pill.hidden = true; // 새 탭의 전체 화면 음악 모드는 없앴어요 (섬 · 사이드패널에서만)
    if (SMALL) paintStrip();
    if (st) {
      if (st.id !== id) {
        id = st.id;
        pill.querySelector("img").src = thumb(id, "mq");
        pill.querySelector(".mu-pt").textContent = st.title || "재생 중";
        if (isOpen) paintInfo();
        if (isOpen || (SMALL && playing)) loadFor(id);
      }
      pill.querySelector(".mu-pp").innerHTML = st.paused ? ICON.mini : ICON.minip;
      if (isOpen) paintState();
    } else if (isOpen) paintState();
  }
  const thumb = (vid, q) => `https://i.ytimg.com/vi/${vid}/${q}default.jpg`;

  /* ── 섬 · 사이드패널: 영상 아래 한 줄 가사 ── */
  let strip = null, stripIdx = "", stripT = 0;
  function paintStrip() {
    const on = !!st && !st.paused;
    if (!on) { if (strip) strip.hidden = true; window.clearInterval(stripT); stripT = 0; return; }
    if (!strip) {
      strip = h("div", "mu-strip" + (ISL ? " isl" : "")); strip.hidden = true;
      if (SMALL) strip.addEventListener("click", openMusic);
      document.body.append(strip);
    }
    if (PANEL) { const hw = document.querySelector(".home-wrap"); if (hw && strip.parentNode !== hw) { hw.append(strip); strip.classList.add("inl"); } } // 패널에선 영상 카드 바로 아래에
    strip.hidden = isOpen;
    if (!stripT) stripT = window.setInterval(stripTick, 250);
    stripTick();
  }
  function stripTick() {
    if (!strip || strip.hidden) return;
    if (!(lyr.state === "ok" && lyr.synced && lyr.lines.length)) { // 가사가 없어도 누르면 음악 모드를 열 수 있게
      if (stripIdx !== "none") { stripIdx = "none"; strip.textContent = "♪ 음악 모드 열기"; strip.classList.remove("empty"); }
      return;
    }
    const t = nowT() + .3, L = lyr.lines; let lo = 0, hi = L.length - 1, k = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (L[mid].t <= t) { k = mid; lo = mid + 1; } else hi = mid - 1; }
    // 한 번에 한 줄만 · 쉬는 구간에는 앞줄을 그대로 둬서 글자가 깜빡이지 않게
    const act = activeAt(L, k, t), pick = act.length ? act[act.length - 1] : k;
    const sig = String(pick);
    if (sig === stripIdx) return;
    stripIdx = sig; strip.textContent = pick >= 0 ? L[pick].text : "♪ 음악 모드 열기";
    strip.classList.remove("empty");
  }

  /* ── 작은 알약 ── */
  function buildPill() {
    pill = h("div", "mu-pill glass", `<img alt="" width="32" height="32"><span class="mu-pt"></span><button class="mu-pp" title="재생 / 일시정지" aria-label="재생 또는 일시정지"></button>`);
    pill.hidden = true; pill.title = "음악 모드 열기";
    pill.addEventListener("click", e => { if (e.target.closest(".mu-pp")) { void ctl("toggle"); return; } openMusic(); });
    document.body.append(pill);
  }

  /* ── 큰 화면 ── */
  function build() {
    built = true;
    ov = h("div", "mu-ov", `
      <div class="mu-bg"></div><div class="mu-scrim"></div>
      <button class="mu-x" title="닫기 (Esc)" aria-label="음악 모드 닫기">${ICON.x}</button>
      <div class="mu-date"></div>
      <section class="mu-left">
        <h2 class="mu-title"></h2><p class="mu-artist"></p>
        <div class="mu-lyr" aria-live="polite"><div class="mu-in"></div></div>
      </section>
      <section class="mu-card">
        <img class="mu-art" alt="">
        <div class="mu-eq" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="mu-bar">
          <div class="mu-prog" role="slider" aria-label="재생 위치"><i></i></div>
          <div class="mu-time"><span class="cur">0:00</span><span class="dur">0:00</span></div>
          <div class="mu-ctl">
            <button class="mu-heart" title="즐겨찾기에 담기" aria-label="즐겨찾기에 담기">${ICON.heart}</button>
            <button class="mu-prev" title="이전 곡" aria-label="이전 곡">${ICON.prev}</button>
            <button class="mu-play" title="재생 / 일시정지 (Space)" aria-label="재생 또는 일시정지"></button>
            <button class="mu-next" title="다음 곡" aria-label="다음 곡">${ICON.next}</button>
            <button class="mu-list" title="가사 설정" aria-label="가사 설정">${ICON.list}</button>
          </div>
          <div class="mu-mode">
            <button class="mu-shuf" title="셔플 (재생목록 무작위)" aria-label="셔플">${ICON.shuf}</button>
            <button class="mu-rep" title="반복: 끔 → 전체 → 한 곡" aria-label="반복">${ICON.rep}<i>1</i></button>
          </div>
        </div>
        <div class="mu-menu" hidden></div>
      </section>
      <div class="mu-toast" role="status"></div>`);
    const q = s => ov.querySelector(s);
    refs = { bg: q(".mu-bg"), date: q(".mu-date"), title: q(".mu-title"), artist: q(".mu-artist"), lyr: q(".mu-lyr"), inn: q(".mu-in"), art: q(".mu-art"), eq: q(".mu-eq"),
      prog: q(".mu-prog"), fill: q(".mu-prog i"), cur: q(".mu-time .cur"), dur: q(".mu-time .dur"), play: q(".mu-play"), heart: q(".mu-heart"), menu: q(".mu-menu"), toast: q(".mu-toast") };
    ov.append(refs.menu); // 설정 팝업은 화면 맨 아래에 붙이려고 바깥으로 꺼내 둔다
    q(".mu-x").onclick = closeMusic;
    refs.play.onclick = () => ctl("toggle");
    q(".mu-shuf").onclick = () => ctl("shuffle");
    q(".mu-rep").onclick = () => ctl("repeat");
    refs.shuf = q(".mu-shuf"); refs.rep = q(".mu-rep");
    q(".mu-prev").onclick = () => ctl("prev");
    q(".mu-next").onclick = () => ctl("next");
    refs.heart.onclick = async () => { const r = await send({ type: "ytFavCurrent" }); if (r?.ok) { refs.heart.classList.add("on"); toast("즐겨찾기에 담았어요"); } else toast("담지 못했어요"); };
    q(".mu-list").onclick = () => { refs.menu.hidden ? openMenu() : (refs.menu.hidden = true); };
    // 진행 막대: 누르고 끌어서 이동 (놓을 때 한 번만 이동 요청)
    let dragging = false, dragT = 0;
    const posAt = e => { const r = refs.prog.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (st?.duration || 0); };
    refs.prog.addEventListener("pointerdown", e => { if (!st?.duration) return; dragging = true; refs.prog.setPointerCapture(e.pointerId); dragT = posAt(e); ov.classList.add("drag"); paintProg(dragT); });
    refs.prog.addEventListener("pointermove", e => { if (!dragging) return; dragT = posAt(e); paintProg(dragT); });
    const endDrag = e => { if (!dragging) return; dragging = false; ov.classList.remove("drag"); seek(posAt(e)); };
    refs.prog.addEventListener("pointerup", endDrag);
    refs.prog.addEventListener("pointercancel", () => { dragging = false; ov.classList.remove("drag"); });
    refs.isDrag = () => dragging;
    // 가만히 있으면 커서와 버튼을 숨겨 가사만 보이게
    let idleT = 0;
    const wake = () => { ov.classList.remove("idle"); window.clearTimeout(idleT); idleT = window.setTimeout(() => { if (!refs.menu.hidden) return; ov.classList.add("idle"); }, 3500); };
    ov.addEventListener("pointermove", wake, { passive: true }); wake();
    refs.inn.addEventListener("click", e => { const ln = e.target.closest(".ln[data-t]"); if (ln && lyr.synced) seek(Number(ln.dataset.t)); });
    refs.art.onerror = () => { if (!refs.art.dataset.fb) { refs.art.dataset.fb = "1"; refs.art.src = thumb(id, "hq"); } };
    document.body.append(ov);
  }

  function openMusic() {
    if (!SMALL || !st?.id) return;
    if (!built) build();
    isOpen = true; ov.classList.add("on"); document.body.classList.add("mu-open");
    if (ISL) try { window.parent.postMessage({ isle: "mu", on: true }, "*"); } catch {} // 섬 창을 화면 가득 키워 달라고 부탁해요
    refs.date.textContent = new Date().toISOString().slice(0, 10).replaceAll("-", ".");
    id = st.id; paintInfo(); paintState(); loadFor(id);
    pill.hidden = true;
    tickT = window.setInterval(tick, 90);
    tick();
  }
  if (ISL) window.addEventListener("message", e => { if (e.source === window.parent && e.data?.isle === "hidden" && isOpen) closeMusic(); });
  function closeMusic() {
    isOpen = false; ov?.classList.remove("on"); document.body.classList.remove("mu-open");
    if (ISL) try { window.parent.postMessage({ isle: "mu", on: false }, "*"); } catch {}
    if (refs.menu) refs.menu.hidden = true;
    window.clearInterval(tickT); tickT = 0;
    refs.bg.style.backgroundImage = ""; refs.art.removeAttribute("src"); // 닫으면 그림 메모리 반환
    sync();
  }
  /* ── 앨범 색에서 배경색 뽑기 (스포티파이처럼 · 너무 밝으면 눈이 아파서 어둡게 눌러 줌) ── */
  let palFor = "";
  function paintPalette(vid) {
    if (palFor === vid) return; palFor = vid;
    const img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = 24; c.height = 14;
        const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, 24, 14);
        const d = x.getImageData(0, 0, 24, 14).data; let R = 0, G = 0, B = 0, W = 0;
        for (let i = 0; i < d.length; i += 4) {
          const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
          const w = .15 + (mx - mn) / 255 * (1 - Math.abs(mx + mn - 255) / 255); // 채도 높고 중간 밝기인 색에 가중
          R += d[i] * w; G += d[i + 1] * w; B += d[i + 2] * w; W += w;
        }
        const [hh, ss] = rgb2hsl(R / W, G / W, B / W);
        const s1 = Math.min(.75, Math.max(.4, ss));
        ov.style.setProperty("--mu-c1", `hsl(${hh} ${Math.round(s1 * 100)}% 20%)`);
        ov.style.setProperty("--mu-c2", `hsl(${hh} ${Math.round(Math.min(.9, s1 + .15) * 100)}% 38%)`);
      } catch { /* 색을 못 뽑으면 기본 보라색 그대로 */ }
    };
    img.src = thumb(vid, "mq");
  }
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [260, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [Math.round(((h * 60) + 360) % 360), s, l];
  }

  function paintInfo() {
    if (!st) return;
    refs.title.textContent = st.title || "";
    refs.artist.textContent = (st.channel || "").replace(/ - Topic$/i, "");
    refs.art.dataset.fb = ""; refs.art.src = `https://i.ytimg.com/vi/${st.id}/maxresdefault.jpg`;
    refs.bg.style.backgroundImage = `url(${thumb(st.id, "mq")})`;
    refs.heart.classList.remove("on");
    paintPalette(st.id);
  }
  function paintState() {
    const paused = !st || st.paused;
    refs.play.innerHTML = paused ? ICON.play : ICON.pause;
    refs.eq.classList.toggle("off", paused);
    ov.classList.toggle("paused", paused);
    if (refs.shuf) { refs.shuf.classList.toggle("on", !!st?.shuf); refs.rep.classList.toggle("on", st?.rep === "all" || st?.rep === "one"); refs.rep.classList.toggle("one", st?.rep === "one"); refs.rep.title = st?.rep === "one" ? "반복: 한 곡" : st?.rep === "all" ? "반복: 전체" : "반복: 끔"; }
    if (!st) refs.artist.textContent = "재생 중인 유튜브 곡이 없어요";
  }
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

  function paintLyrics() {
    stripIdx = ""; if (SMALL) paintStrip();
    if (!built) return;
    const inn = refs.inn; inn.textContent = ""; curIdx = ""; prevA = -9; inn.style.transform = "";
    refs.lyr.classList.toggle("plain", !lyr.synced);
    if (lyr.state === "ok") {
      lyr.lines.forEach(l => { const d = h("div", "ln"); d.textContent = l.text; d.dataset.d = "5"; if (lyr.synced) d.dataset.t = l.t; inn.append(d); });
    } else {
      const msg = { loading: "가사를 찾는 중이에요…", none: "이 영상엔 가져올 자막이 없어요.<br><small>오른쪽 아래 ≡ 에서 직접 붙여 넣을 수 있어요</small>" + (lyr.dbg ? `<br><small>진단: ${lyr.dbg.replace(/[<>&]/g, "")}</small>` : ""), error: "가사를 가져오지 못했어요.<br><small>유튜브 탭을 새로 고친 뒤 다시 열어 보세요</small>", idle: "" }[lyr.state] ?? "";
      inn.append(h("div", "ln note", msg));
    }
    tick();
  }

  function paintProg(t) {
    const dur = st?.duration || 0;
    refs.fill.style.transform = `scaleX(${dur ? Math.min(1, t / dur) : 0})`;
    const ct = fmt(t), dt = fmt(dur);
    if (refs.cur.textContent !== ct) refs.cur.textContent = ct;
    if (refs.dur.textContent !== dt) refs.dur.textContent = dt;
  }
  let prevA = -9;
  function tick() {
    if (!isOpen || !built) return;
    const t = nowT();
    if (!refs.isDrag?.()) paintProg(t);
    if (lyr.state !== "ok" || !lyr.synced) return;
    const L = lyr.lines; let lo = 0, hi = L.length - 1, k = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (L[mid].t <= t + 0.45) { k = mid; lo = mid + 1; } else hi = mid - 1; }
    const act = activeAt(L, k, t);
    const sig = k + ":" + act.join(",");
    if (sig === curIdx) return;
    const first = curIdx === "";
    curIdx = sig;
    const kids = refs.inn.children, anchor = act[0] ?? k;
    // 바뀐 곳 주변 줄만 갱신 (애플 뮤직처럼 멀수록 흐리고 작게 · 거리는 data-d)
    const from = first ? 0 : Math.max(0, Math.min(prevA, anchor) - 7), to = first ? kids.length - 1 : Math.min(kids.length - 1, Math.max(prevA, anchor) + 7);
    for (let i = from; i <= to; i++) {
      let d = 5;
      for (const a of act) d = Math.min(d, Math.abs(i - a));
      if (!act.length && k >= 0) d = Math.min(5, Math.abs(i - k) + 1);
      const el = kids[i], ds = String(Math.min(5, d));
      if (el.dataset.d !== ds) el.dataset.d = ds;
    }
    prevA = anchor;
    const el = kids[Math.max(anchor, 0)]; if (!el) return;
    const off = el.offsetTop - (refs.lyr.clientHeight * .42 - el.offsetHeight / 2);
    refs.inn.style.transform = `translate3d(0,${-Math.max(0, off)}px,0)`;
  }

  // 지금 화면에 떠 있어야 하는 줄들 (유튜브 자막 칸 수 그대로). 길이를 모르면 마지막 한 줄
  function activeAt(L, k, t) {
    // 한 번에 한 줄만 강조 (두 줄이 같이 켜졌다 하나만 꺼지면 끊겨 보여요)
    return k < 0 ? [] : [k];
  }

  /* ── 조작 ── */
  async function ctl(action) {
    await send({ type: "yt", action });
    window.setTimeout(poll, 250); window.setTimeout(poll, 900);
  }
  async function seek(sec) {
    if (st) { st.time = sec; stAt = performance.now(); }
    tick();
    const r = await send({ type: "ytSeek", time: sec });
    if (!r?.ok) toast("이 재생에서는 위치를 옮길 수 없어요");
  }
  let toastT = 0;
  function toast(t) { refs.toast.textContent = t; refs.toast.classList.add("on"); window.clearTimeout(toastT); toastT = window.setTimeout(() => refs.toast.classList.remove("on"), 1800); }

  /* ── 가사 설정 ── */
  async function openMenu() {
    const m = refs.menu; m.hidden = false; m.textContent = "";
    // 애니메이션: 항목별로 따로 켜고 끈다 (각각 저장)
    const ITEMS = [["muFlow", "가사 움직임", "mu-noflow"], ["muBlur", "흐림", "mu-noblur"], ["muBg", "앨범·배경", "mu-nobgm"], ["muEq", "막대", "mu-noeq"], ["muFast", "빠르게", "mu-slow"]];
    const cw = h("div", "mu-chips");
    for (const [key, label, cls] of ITEMS) {
      const on0 = !document.documentElement.classList.contains(cls);
      const b = h("button", "mu-anim" + (on0 ? " on" : "")); b.textContent = label;
      b.onclick = async () => {
        const on = document.documentElement.classList.contains(cls); // 지금 꺼져 있으면 켠다
        document.documentElement.classList.toggle(cls, !on); b.classList.toggle("on", on);
        try { const s = (await chrome.storage.local.get("settings")).settings ?? {}; await chrome.storage.local.set({ settings: { ...s, [key]: on } }); } catch {}
      };
      cw.append(b);
    }
    m.append(cw);
    m.append(h("b", "", "가사 · 자막"));
    if (lyr.user) m.append(h("p", "mu-hint", "직접 붙여 넣은 가사를 쓰고 있어요"));
    else if (lyr.tracks.length) {
      const box = h("div", "mu-tracks");
      for (const t of lyr.tracks) {
        const b = h("button", lyr.lang && t.lang === lyr.lang && !t.asr ? "on" : ""); b.textContent = `${t.name}${t.asr && !/자동/.test(t.name) ? " (자동)" : ""}`;
        b.onclick = () => { m.hidden = true; loadFor(id, t.lang); };
        box.append(b);
      }
      m.append(box);
    } else m.append(h("p", "mu-hint", "가져온 자막이 없어요"));
    const ta = h("textarea"); ta.placeholder = "가사를 붙여 넣어요\n시간이 있는 LRC([01:23.45] 가사)면 노래에 맞춰 흘러요";
    ta.value = await getUser(id); ta.rows = 5; ta.spellcheck = false;
    const row = h("div", "mu-row");
    const save = h("button", "pri"); save.textContent = "저장";
    const clr = h("button"); clr.textContent = "지우기";
    save.onclick = async () => { await setUser(id, ta.value.trim()); m.hidden = true; loadFor(id); };
    clr.onclick = async () => { await setUser(id, ""); m.hidden = true; loadFor(id); };
    row.append(save, clr); m.append(ta, row);
  }

  document.addEventListener("keydown", e => {
    if (!isOpen) return;
    if (e.target.closest?.("textarea,input")) { if (e.key === "Escape") { refs.menu.hidden = true; e.stopImmediatePropagation(); } return; }
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); closeMusic(); }
    else if (e.key === " ") { e.preventDefault(); e.stopImmediatePropagation(); void ctl("toggle"); }
    else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); void ctl(e.key === "ArrowRight" ? "next" : "prev"); }
    else if (e.key === "n" || e.key === "N") { e.preventDefault(); e.stopImmediatePropagation(); void ctl("next"); }
    else if (e.key === "p" || e.key === "P") { e.preventDefault(); e.stopImmediatePropagation(); void ctl("prev"); }
    else if (e.key === "s" || e.key === "S") { e.preventDefault(); e.stopImmediatePropagation(); void ctl("shuffle"); }
    else if (e.key === "r" || e.key === "R") { e.preventDefault(); e.stopImmediatePropagation(); void ctl("repeat"); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); e.stopImmediatePropagation(); seek(Math.max(0, nowT() + (e.key === "ArrowRight" ? 5 : -5))); }
  }, true);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void poll(); });
  if (PANEL) window.addEventListener("isle-music", async () => { await poll(); if (st?.id) openMusic(); else { if (!built) build(); } });
  let slow = 0;
  const loop = () => { void poll().finally(() => { pollT = window.setTimeout(loop, isOpen || (st && !st.paused) ? 1000 : 3000); }); };
  loop();
})();
