"use strict";
const $ = (s, r = document) => r.querySelector(s);
const mu = window.isleMu;
// 설정 → 애니메이션: 섬 뮤직 움직임
const animApply = () => { try { document.documentElement.classList.toggle("noanim", !!(mu && mu.anim && !mu.anim())); } catch {} };
animApply(); document.addEventListener("visibilitychange", () => { if (!document.hidden) animApply(); });
addEventListener("scroll", () => scrollTo(0, 0), true);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const toast = (m) => { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 1900); };
const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

let S = {}, LIB = { liked: [], playlists: [], recent: [] }, LY = { lines: [], state: "none" }, QUEUE = [], view = "home", libFilter = "all";
let videoOn = ls.get("muVideo", false), rpOpen = true, rpTab = "now";
const isLiked = (vid) => LIB.liked.some((x) => x.vid === vid);
const YTV = /^(mix:|subs|channels|myPl|import|ch:|yp:|search:)/;
const YTN = {};

// ── 대표 색 (재생목록 머리 배경) ──
function tint(url) {
  return new Promise((res) => { if (!url) return res(null); const im = new Image(); im.crossOrigin = "anonymous";
    im.onload = () => { try { const c = document.createElement("canvas"); c.width = c.height = 8; const g = c.getContext("2d"); g.drawImage(im, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let r = 0, gg = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } r /= n; gg /= n; b /= n; const m = Math.max(r, gg, b) || 1, k = Math.min(1.5, 170 / m) * 0.62; res(`rgb(${r * k | 0},${gg * k | 0},${b * k | 0})`); } catch { res(null); } };
    im.onerror = () => res(null); im.src = url; });
}
async function setTint(url) { const c = await tint(url); $("#main").style.setProperty("--hc", c || "#40318a"); }

// ── 가사 컴포넌트 ──
let LVs = [];
function lyView(host, full) {
  const root = el("div", "lyc"), inner = el("div", "lyin"); root.append(inner); host.append(root);
  const v = { root, inner, last: -2 }; LVs.push(v);
  const li = inner; if (!S.cur || LY.state === 'loading' || !LY.lines.length) { inner.classList.add('empty'); root.style.overflow = 'auto'; }
  if (!S.cur) li.append(el("div", "lmsg", "곡을 틀면 가사가 여기에 나와요"));
  else if (LY.state === "loading") li.append(el("div", "lmsg", "가사를 찾는 중…"));
  else if (!LY.lines.length) {
    const box = el("div", "lmsg"); if (!full) box.style.paddingTop = "20px";
    if (LY.plain) { const p = el("div", "", LY.plain); p.style.cssText = "white-space:pre-wrap;text-align:left;font-size:17px;line-height:1.9;margin-bottom:20px"; box.append(p); } else box.append(el("div", "", "시간 맞춘 가사를 못 찾았어요"));
    if (full) {
      const sr = el("div", "lsearch"); const f = el("div", "add"), inp = el("input"); inp.value = S.cur.title.replace(/[\[(【].*$/, "").trim(); inp.placeholder = "곡 제목 · 가수로 직접 검색"; const b = el("button", "pill", "가사 검색"); const res = el("div", "lres");
      const go3 = async () => { res.textContent = ""; res.append(el("div", "spin", "찾는 중…")); const r = await mu.lyricsSearch(inp.value); res.textContent = ""; if (!r.length) res.append(el("div", "spin", "결과가 없어요")); for (const it of r) { const bt = el("button", "", it.title); bt.append(el("small", "", it.artist + " · " + fmt(it.dur))); bt.onclick = () => mu.lyricsPick(S.cur.vid, it); res.append(bt); } };
      b.onclick = go3; inp.onkeydown = (e) => { if (e.key === "Enter") go3(); }; f.append(inp, b); sr.append(f, res); box.append(sr);
    } else { const bt = el("button", "pill", "가사 직접 검색"); bt.style.marginTop = "10px"; bt.onclick = () => go("now"); box.append(bt); }
    li.append(box);
  } else LY.lines.forEach((l, i) => { const d = el("div", "ln", l.text); d.onclick = () => mu.cmd({ act: "seek", t: l.t }); li.append(d); });
  return v;
}
function lyTick() {
  LVs = LVs.filter((v) => document.contains(v.root));
  for (const v of LVs) {
    if (!LY.lines.length) continue;
    let k = -1; for (let i = 0; i < LY.lines.length; i++) { if (LY.lines[i].t <= (S.pos || 0) + 0.25) k = i; else break; }
    if (k === v.last) continue; v.last = k; const kids = v.inner.children;
    for (let i = 0; i < kids.length; i++) { kids[i].classList.toggle("on", i === k); kids[i].classList.toggle("past", i < k); }
    if (k >= 0 && kids[k]) v.inner.style.transform = `translateY(${v.root.clientHeight * 0.4 - kids[k].offsetTop - kids[k].offsetHeight / 2}px)`;
  }
}

// ── 영상 자리 ──
function vbox() { const b = el("div", "vbox", S.cur ? "영상을 불러오는 중…" : "재생 중인 곡이 없어요"); return b; }
let vRaf = 0;
function syncVideo() {
  cancelAnimationFrame(vRaf); vRaf = requestAnimationFrame(() => {
    const b = videoOn && S.cur ? [...document.querySelectorAll(".vbox")].find((x) => x.offsetParent) : null;
    if (!b) return mu.video(false);
    const r = b.getBoundingClientRect(); mu.video(true, { x: r.left, y: r.top, w: r.width, h: r.height });
  });
}
addEventListener("resize", syncVideo);
new ResizeObserver(syncVideo).observe(document.body);
addEventListener("scroll", syncVideo, true);

// ── 목록 위의 큰 재생 단추: 이 목록의 곡이 재생 중이면 일시중지로 바뀐다 ──
const inList = (l) => !!(S.cur && l.some((t) => t.vid === S.cur.vid));
function bigBtn(list) { const b = el("button", "bigplay"); b._list = list; b.onclick = () => { if (inList(list)) mu.cmd({ act: "toggle" }); else if (list.length) mu.cmd({ act: "play", tracks: list, idx: 0 }); }; bigSync(b); return b; }
function bigSync(b) { const on = S.playing && inList(b._list), x = on ? "⏸" : "▶"; if (b.textContent !== x) { b.textContent = x; b.title = on ? "일시정지" : "재생"; } }
// ── 하단 바 ──
function bar() {
  const c = S.cur;
  $("#bTitle").textContent = c ? c.title : "재생 중인 곡이 없어요"; $("#bArtist").textContent = c ? c.artist : "";
  const a = $("#bArt"); if (c && a.dataset.v !== c.vid) { a.src = c.thumb; a.dataset.v = c.vid; } if (!c) { a.removeAttribute("src"); a.dataset.v = ""; }
  $("#bPlay").textContent = S.playing ? "⏸" : "▶";
  $("#bLike").textContent = S.liked ? "♥" : "♡"; $("#bLike").style.color = S.liked ? "var(--ac2)" : "";
  $("#bShuf").classList.toggle("on", !!S.shuffle); $("#bMix").hidden = !c;
  const r = $("#bRep"); r.classList.toggle("on", S.repeat !== "off"); r.textContent = S.repeat === "one" ? "⟲" : "⟳"; r.title = S.repeat === "one" ? "한 곡 반복" : S.repeat === "all" ? "전체 반복" : "반복 끄기";
  $("#bVid").classList.toggle("on", videoOn); $("#bQ").classList.toggle("on", rpOpen);
  document.querySelectorAll(".bigplay").forEach((b) => b._list && bigSync(b)); document.querySelectorAll("#main .row").forEach((r) => { if (!r._vid) return; const on = !!c && r._vid === c.vid, x = on && S.playing ? "♪" : String(r._i + 1); r.classList.toggle("cur", on); if (r.firstChild.textContent !== x) r.firstChild.textContent = x; });
  tickBar();
}
function tickBar() {
  $("#tCur").textContent = fmt(S.pos); $("#tDur").textContent = fmt(S.dur);
  const sk = $("#seek"); if (!sk._drag) { const p = S.dur ? S.pos / S.dur * 1000 : 0; sk.value = p; sk.style.setProperty("--p", p / 10 + "%"); }
  const v = $("#vol"); if (!v._drag && S.vol != null) { v.value = Math.round(S.vol * 100); v.style.setProperty("--p", v.value + "%"); }
  lyTick();
}

// ── 메뉴 · 입력창 ──
function ask(msg, def) {
  return new Promise((res) => {
    const bg = el("div"); bg.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.6);display:grid;place-items:center;z-index:20";
    const box = el("div"); box.style.cssText = "background:#282828;border-radius:14px;padding:22px;width:360px;box-shadow:0 20px 60px rgba(0,0,0,.7)";
    const t = el("b", "", msg); const inp = el("input"); inp.value = def || ""; inp.style.cssText = "display:block;width:100%;margin:14px 0;padding:11px 14px;border-radius:8px;border:1px solid #555;background:#121212;user-select:text;outline:0";
    const row = el("div"); row.style.cssText = "display:flex;gap:8px;justify-content:flex-end"; const no = el("button", "pill", "취소"), ok = el("button", "pill pri", "확인");
    const done = (v) => { bg.remove(); res(v); }; no.onclick = () => done(""); ok.onclick = () => done(inp.value.trim()); inp.onkeydown = (e) => { if (e.key === "Enter") done(inp.value.trim()); else if (e.key === "Escape") done(""); };
    row.append(no, ok); box.append(t, inp, row); bg.append(box); document.body.append(bg); inp.focus(); inp.select();
  });
}
function menu(e, t, ctx) {
  const m = $("#menu"); m.textContent = ""; m.hidden = false;
  const add = (label, fn) => { const b = el("button", "", label); b.onclick = () => { m.hidden = true; fn(); }; m.append(b); };
  add("▶ 재생", () => mu.cmd({ act: "play", tracks: [t], idx: 0 }));
  add("이 곡으로 믹스 만들기", () => goMix(t));
  add("대기열에 추가", () => { mu.cmd({ act: "enqueue", track: t }); toast("대기열에 넣었어요"); });
  m.append(document.createElement("hr"));
  add("♥ 좋아요 한 곡에 추가", () => mu.lib("addTo", { id: "liked", track: t }));
  for (const p of LIB.playlists) add("＋ " + p.name, () => { mu.lib("addTo", { id: p.id, track: t }); toast(p.name + "에 넣었어요"); });
  add("＋ 새 재생목록 만들기", async () => { const n = await ask("새 재생목록 이름"); if (n) mu.lib("newPl", { name: n, track: t }); });
  if (ctx) { m.append(document.createElement("hr")); add("🗑 이 목록에서 빼기", () => mu.lib("remove", { id: ctx, vid: t.vid })); }
  const x = Math.min(e.clientX, innerWidth - 230), y = Math.min(e.clientY, innerHeight - m.offsetHeight - 10);
  m.style.left = x + "px"; m.style.top = Math.max(10, y) + "px";
}
document.addEventListener("click", (e) => { if (!e.target.closest("#menu")) $("#menu").hidden = true; });

// ── 라이브러리 패널 ──
const cover = (t) => { const c = el("div", "cv"); if (t && t.thumb) { const i = el("img"); i.src = t.thumb; i.loading = "lazy"; c.append(i); } return c; };
function libRender() {
  const box = $("#libList"); box.textContent = "";
  const item = (id, cv, name, sub, extra) => { const b = el("button", "li" + (view === id ? " on" : "")); b.append(cv); const tx = el("div", "tx"); tx.append(el("b", "", name), el("span", "", sub)); b.append(tx); b.onclick = () => go(id); if (extra) extra(b); box.append(b); };
  const emoji = (e, bg) => { const c = el("div", "cv", e); if (bg) c.style.background = bg; return c; };
  if (libFilter !== "yt") {
    item("liked", emoji("♥", "linear-gradient(135deg,#6a4cff,#b69cff)"), "좋아요 한 곡", "플레이리스트 · " + LIB.liked.length + "곡");
    item("recent", emoji("🕘", "#2a2a2a"), "최근 재생", "플레이리스트 · " + LIB.recent.length + "곡");
    for (const p of LIB.playlists) item("pl:" + p.id, cover(p.tracks[0]) || emoji("♫"), p.name, "플레이리스트 · " + p.tracks.length + "곡");
  }
  if (libFilter !== "pl") {
    box.append(el("div", "lsep", "YOUTUBE"));
    item("subs", emoji("📺", "#2a2a2a"), "구독 최신 영상", "내 구독 채널의 새 영상");
    item("channels", emoji("👥", "#2a2a2a"), "구독 채널", "구독 중인 채널");
    item("myPl", emoji("📚", "#2a2a2a"), "내 유튜브 재생목록", "만들거나 저장한 재생목록");
    item("import", emoji("＋", "#2a2a2a"), "주소로 가져오기", "재생목록 주소 붙여넣기");
  }
  document.querySelectorAll("#chips button").forEach((b) => b.classList.toggle("on", b.dataset.f === libFilter));
}

// ── 목록 줄 ──
function rowFor(t, i, list, ctx) {
  const cur = S.cur && S.cur.vid === t.vid; const r = el("div", "row" + (cur ? " cur" : "")); r._vid = t.vid; r._i = i;
  r.append(el("div", "n", cur && S.playing ? "♪" : String(i + 1)));
  const tt = el("div", "tt"); const im = el("img"); im.src = t.thumb; im.loading = "lazy"; const bx = el("div"); bx.style.minWidth = "0"; bx.append(el("b", "", t.title)); tt.append(im, bx); r.append(tt);
  r.append(el("div", "ch", t.artist));
  const lk = el("button", "lk" + (isLiked(t.vid) ? " on" : ""), isLiked(t.vid) ? "♥" : "♡"); lk.title = "좋아요"; lk.onclick = (e) => { e.stopPropagation(); mu.lib("like", t); }; r.append(lk);
  const mo = el("button", "", "⋯"); mo.onclick = (e) => { e.stopPropagation(); menu(e, t, ctx); }; r.append(mo);
  r.onclick = () => mu.cmd({ act: "play", tracks: list, idx: i });
  return r;
}
const thead = () => { const h = el("div", "th"); h.append(el("div", "", "#"), el("div", "", "제목"), el("div", "", "채널"), el("div"), el("div")); return h; };
function header(m, kind, title, sub, coverTrack, emojiCover) {
  const hd = el("div", "hd"); const cv = el("div", "cover"); if (coverTrack && coverTrack.thumb) { const i = el("img"); i.src = coverTrack.thumb; cv.append(i); } else cv.textContent = emojiCover || "♫";
  const mt = el("div", "meta"); mt.append(el("div", "kind", kind), el("h1", "", title), el("div", "sub", sub)); hd.append(cv, mt); m.append(hd);
  setTint(coverTrack && coverTrack.thumb);
}
function actionBar(m, list, extra) {
  const a = el("div", "bar2"); const pl = bigBtn(list);
  const sh = el("button", "ghost", "⤮"); sh.title = "셔플 재생"; sh.onclick = () => list.length && mu.cmd({ act: "play", tracks: list, idx: 0, shuffle: true }); a.append(pl, sh); if (extra) extra(a); m.append(a);
}

// ── 화면 ──
function go(v) { view = v; libRender(); main(); }
function main() {
  const m = $("#main"); m.textContent = ""; m.scrollTop = 0; LVs = [];
  if (view === "now") nowView(m); else if (view === "home") homeView(m);
  else if (YTV.test(view)) ytView(m);
  else listView(m);
  renderRp(); syncVideo();
}
function homeView(m) {
  setTint(null); $("#main").style.setProperty("--hc", "#40318a");
  const p = el("div", "pad"); const h = new Date().getHours();
  p.append(el("div", "hello", h < 6 ? "늦은 밤이에요" : h < 12 ? "좋은 아침이에요" : h < 18 ? "좋은 오후예요" : "좋은 저녁이에요"));
  const gridOf = (title, items, mk) => { if (!items.length) return; p.append(el("h2", "sec", title)); const g = el("div", "grid"); items.forEach((x, i) => g.append(mk(x, i))); p.append(g); };
  const trackCard = (list) => (t, i) => { const c = el("div", "gc"); const im = el("div", "im"); const ii = el("img"); ii.src = t.thumb; im.append(ii); c.append(im, el("b", "", t.title), el("span", "", t.artist)); const pp = el("button", "pp", "▶"); c.append(pp); c.onclick = () => mu.cmd({ act: "play", tracks: list, idx: i }); return c; };
  gridOf("나를 위한 믹스", mixCards(), (x) => { const c = el("div", "gc mix"), im = el("div", "im"); for (const t of x.pics) { const ii = el("img"); ii.src = t.thumb; im.append(ii); } if (x.pics.length > 1) im.classList.add("four"); im.append(el("i", "", "믹스")); c.append(im, el("b", "", x.name), el("span", "", x.sub)); const pp = el("button", "pp", "▶"); pp.onclick = (e) => { e.stopPropagation(); playMix(x, pp); }; c.append(pp); c.onclick = () => go(x.id); return c; });
  gridOf("최근 재생", LIB.recent.slice(0, 12), trackCard(LIB.recent));
  gridOf("내 재생목록", LIB.playlists, (pl) => { const c = el("div", "gc"); const im = el("div", "im"); if (pl.tracks[0]) { const ii = el("img"); ii.src = pl.tracks[0].thumb; im.append(ii); } else im.textContent = "♫"; c.append(im, el("b", "", pl.name), el("span", "", pl.tracks.length + "곡")); const pp = el("button", "pp", "▶"); pp.onclick = (e) => { e.stopPropagation(); pl.tracks.length && mu.cmd({ act: "play", tracks: pl.tracks, idx: 0 }); }; c.append(pp); c.onclick = () => go("pl:" + pl.id); return c; });
  gridOf("좋아요 한 곡", LIB.liked.slice(0, 12), trackCard(LIB.liked));
  if (!LIB.recent.length && !LIB.playlists.length && !LIB.liked.length) p.append(el("div", "empty", "위 검색창에서 듣고 싶은 곡을 검색해 보세요\n또는 왼쪽 YOUTUBE 메뉴에서 구독·재생목록을 가져올 수 있어요"));
  m.append(p);
}
// ── 믹스: 좋아요 · 최근에 들은 곡을 바탕으로 어울리는 곡을 골라 준다 ──
const MIXS = {}; let mixTurn = 0;
const dayRnd = (n) => { const d = new Date(); let s = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate() + n * 7919; return () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; };
const mixPool = () => { const seen = new Set(); return [...LIB.liked, ...LIB.recent, ...LIB.playlists.flatMap((p) => p.tracks)].filter((t) => t.title && !seen.has(t.vid) && seen.add(t.vid)); };
const mixPick = (l, n, k) => { const r = dayRnd(k); r(); r(); l = l.map((t) => [r(), t]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); const by = new Set(), out = l.filter((t) => { const a = t.artist || t.vid; return !by.has(a) && by.add(a); }).slice(0, n); for (const t of l) if (out.length < n && !out.includes(t)) out.push(t); return out; };
const setMix = (id, x) => (MIXS[id] = Object.assign({ id }, x));
const songMix = (t) => setMix("mix:" + t.vid, { vids: [t.vid], name: t.title + " 믹스", sub: t.artist, pics: [t] });
function mixCards() {
  const pool = mixPool(); if (!pool.length) return []; const four = mixPick(pool, 4, mixTurn);
  const top = setMix("mix:me", { vids: four.map((t) => t.vid), name: "오늘의 믹스", sub: "좋아요 · 최근에 들은 곡으로 매일 새로 골라요", pics: four.length === 4 ? four : four.slice(0, 1) });
  return [top, ...mixPick(pool.slice(0, 80), 5, 1).map(songMix)];
}
function goMix(t) { songMix(t); go("mix:" + t.vid); }
async function playMix(x, b) { if (b) { b.disabled = true; b.textContent = "…"; } const r = await mu.mix(x.vids); if (b) { b.disabled = false; b.textContent = "▶"; } if (r && r.items) mu.cmd({ act: "play", tracks: r.items, idx: 0 }); else toast("믹스를 만들지 못했어요. 잠시 뒤 다시 눌러 주세요"); }
async function mixView(m, fresh) {
  const my = ++ytSeq, id = view, x = MIXS[id]; if (!x) { go("home"); return; }
  m.textContent = ""; header(m, "믹스", x.name, "어울리는 곡을 고르는 중…", x.pics[0]); const sub = m.querySelector(".sub"), h = el("div"); m.append(h); h.append(el("div", "spin", "어울리는 곡을 고르는 중…"));
  const r = await mu.mix(x.vids, fresh).catch(() => null); if (my !== ytSeq || view !== id) return; h.textContent = "";
  if (!r || !r.items) { sub.textContent = ""; const b = el("button", "pill", "다시 시도"); b.style.margin = "0 28px"; b.onclick = () => mixView(m, true); h.append(el("div", "empty", "믹스를 만들지 못했어요"), b); return; }
  const list = r.items; sub.textContent = list.length + "곡";
  actionBar(h, list, (a) => {
    const sv = el("button", "pill", "＋ 재생목록으로 저장"); sv.onclick = async () => { const n = await ask("새 재생목록 이름", x.name.slice(0, 40)); if (n) { await mu.lib("newPl", { name: n, tracks: list }); toast("저장했어요 (" + list.length + "곡)"); } };
    const re = el("button", "pill", "↻ 새로 섞기"); re.onclick = () => { if (id === "mix:me") { mixTurn++; mixCards(); } mixView(m, true); }; a.append(sv, re);
  });
  h.append(thead()); list.forEach((t, i) => h.append(rowFor(t, i, list, null)));
}
function listView(m) {
  const pl = LIB.playlists.find((p) => "pl:" + p.id === view);
  const list = view === "liked" ? LIB.liked : view === "recent" ? LIB.recent : pl ? pl.tracks : [];
  const ctx = view === "liked" ? "liked" : view === "recent" ? "recent" : pl && pl.id;
  header(m, pl ? "플레이리스트" : "플레이리스트", view === "liked" ? "좋아요 한 곡" : view === "recent" ? "최근 재생" : pl ? pl.name : "", list.length + "곡", list[0], view === "liked" ? "♥" : view === "recent" ? "🕘" : "♫");
  actionBar(m, list, (a) => {
    if (pl) { const rn = el("button", "pill", "이름 바꾸기"); rn.onclick = async () => { const n = await ask("재생목록 이름", pl.name); if (n) mu.lib("renamePl", { id: pl.id, name: n }); }; const dl = el("button", "pill", "삭제"); dl.onclick = async () => { if (/^\s*(삭제|delete|削除)\s*$/i.test((await ask(document.documentElement.lang === "ko" ? "지우려면 삭제 라고 써 주세요" : "지우려면 delete 라고 써 주세요")) || "")) { mu.lib("delPl", { id: pl.id }); go("home"); } }; a.append(rn, dl); }
    if (pl && pl.yt) { const rf = el("button", "pill", "↻ 유튜브에서 갱신"); rf.onclick = async () => { const r = await mu.importPl("list=" + pl.yt, pl.name); toast(r.ok ? "갱신했어요 (" + r.n + "곡)" : r.msg); }; a.append(rf); }
  });
  if (pl || view === "liked") {
    const f = el("div", "add"), inp = el("input"); inp.placeholder = "유튜브 영상 주소를 붙여 넣어 곡 추가"; const b = el("button", "pill", "추가");
    const go2 = async () => { const r = await mu.addUrl(pl ? pl.id : "liked", inp.value); if (r.ok) { inp.value = ""; toast("추가했어요"); } else toast("유튜브 영상 주소가 아니에요"); };
    b.onclick = go2; inp.onkeydown = (e) => { if (e.key === "Enter") go2(); }; f.append(inp, b); m.append(f);
  }
  if (!list.length) { m.append(el("div", "empty", view === "recent" ? "아직 들은 곡이 없어요" : "비어 있어요\n곡의 ⋯ 메뉴에서 넣거나, 위에 유튜브 주소를 붙여 넣어 보세요")); return; }
  m.append(thead()); list.forEach((t, i) => m.append(rowFor(t, i, list, ctx)));
}
function nowView(m) {
  setTint(S.cur && S.cur.thumb);
  const w = el("div"); w.id = "now"; const l = el("div", "l");
  if (videoOn && S.cur) l.append(vbox()); else { const a = el("img", "art"); if (S.cur) a.src = S.cur.thumb; l.append(a); }
  l.append(el("h2", "", S.cur ? S.cur.title : "재생 중인 곡이 없어요"), el("p", "", S.cur ? S.cur.artist : "검색하거나 라이브러리에서 곡을 골라 보세요"));
  w.append(l);
  // 가사는 언제나 맨 오른쪽 칸(재생 중)에만 보여 준다
  m.append(w);
}
// ── 오른쪽 패널 ──
function renderRp() {
  const rp = $("#rp"); rp.hidden = !rpOpen; $("#bQ").classList.toggle("on", rpOpen); if (!rpOpen) return;
  rp.textContent = "";
  const tabs = el("div", "rtabs"); const t1 = el("button", rpTab === "now" ? "on" : "", "재생 중"), t2 = el("button", rpTab === "queue" ? "on" : "", "대기열"), x = el("button", "x", "✕");
  t1.onclick = () => { rpTab = "now"; renderRp(); }; t2.onclick = () => { rpTab = "queue"; renderRp(); }; x.onclick = () => { rpOpen = false; ls.set("muRp2", false); renderRp(); relayout(); }; tabs.append(t1, t2, x); rp.append(tabs);
  const body = el("div", "rbody"); rp.append(body);
  if (rpTab === "queue") {
    const au = el("button", "auto" + (S.auto === false ? "" : " on")); au.setAttribute("role", "switch"); au.setAttribute("aria-checked", String(S.auto !== false)); const at = el("div"); at.append(el("b", "", "비슷한 곡 이어서 재생"), el("span", "", "목록이 끝나면 어울리는 곡을 찾아 이어 틀어요")); au.append(at, el("i")); au.onclick = async () => { S = await mu.cmd({ act: "auto" }); renderRp(); }; body.append(au);
    if (!QUEUE.length) body.append(el("div", "empty", "대기열이 비어 있어요"));
    QUEUE.forEach((t, i) => { const r = el("div", "qrow" + (S.cur && S.cur.vid === t.vid ? " cur" : "")); const im = el("img"); im.src = t.thumb; const d = el("div"); d.append(el("b", "", t.title), el("span", "", t.artist)); r.append(im, d); r.onclick = () => mu.cmd({ act: "play", tracks: QUEUE, idx: i }); body.append(r); });
    return;
  }
  body.classList.add("lyr");
  if (!S.cur) { body.append(el("div", "empty", "재생 중인 곡이 없어요")); return; }
  if (view !== "now") {
    const top = el("div", "rtop"); if (videoOn) top.append(vbox()); else { const a = el("img", "art"); a.src = S.cur.thumb; top.append(a); }
    top.append(el("h3", "", S.cur.title), el("div", "ar", S.cur.artist)); body.append(top);
  }
  const card = el("div", "rly"); body.append(card); lyView(card, true);
  const src = { youtube: "YouTube 자막", "youtube-auto": "YouTube 자동 자막", lrclib: "lrclib", "youtube-music": "YouTube 뮤직", manual: "직접 고른 가사" }[LY.src];
  if (LY.lines.length && src) card.append(el("div", "lsrc", "가사 출처 · " + src + (LY.src === "lrclib" && LY.dbg ? "  (" + LY.dbg + ")" : "")));
  syncVideo();
}
const relayout = () => requestAnimationFrame(syncVideo);

// ── 유튜브 화면 ──
const YT = {}; let ytSeq = 0;
async function ytLoad(kind, arg, fresh) { const k = kind + ":" + (arg || ""); if (!fresh && YT[k] && Date.now() - YT[k].t < 300000) return YT[k].v; const v = await mu.yt(kind, arg, fresh); if (v && v.items) YT[k] = { t: Date.now(), v }; return v; }
function loginBox(m, again) {
  const n = el("div", "note"); n.append(el("b", "", "유튜브에 로그인이 필요해요"), document.createElement("br"), "섬 브라우저에서 한 번 유튜브(구글 계정)에 로그인하면 구독 목록과 내 재생목록을 가져와요. 구글이 로그인을 막으면 왼쪽 \"주소로 가져오기\"를 쓰세요.");
  const a = el("div", "bar2"); a.style.padding = "0"; const lg = el("button", "pill pri", "유튜브 로그인 열기"); lg.onclick = () => mu.ytLogin(); const rf = el("button", "pill", "로그인했어요 · 새로고침"); rf.onclick = again; a.append(lg, rf); m.append(n, a);
}
async function ytView(m) {
  if (view.startsWith("mix:")) return mixView(m);
  const my = ++ytSeq, guard = () => my === ytSeq && !!$("#main");
  const pad = el("div", "pad"); 
  if (view === "import") {
    setTint(null); pad.append(el("div", "hello", "재생목록 주소로 가져오기"), el("div", "sub", "다른 사람이 만든 공개 재생목록이나 내가 저장한 재생목록 주소를 붙여 넣으세요"));
    pad.querySelector(".sub").style.cssText = "color:var(--mut);margin-bottom:16px";
    const f = el("div", "imp"), inp = el("input"); inp.placeholder = "https://www.youtube.com/playlist?list=…"; const nm = el("input"); nm.placeholder = "이름 (비우면 원래 이름)"; nm.style.maxWidth = "220px"; const b = el("button", "pill pri", "가져오기");
    b.onclick = async () => { b.disabled = true; b.textContent = "가져오는 중…"; const r = await mu.importPl(inp.value, nm.value); b.disabled = false; b.textContent = "가져오기"; toast(r.ok ? r.n + "곡을 가져왔어요" : r.msg); if (r.ok) inp.value = ""; };
    inp.onkeydown = (e) => { if (e.key === "Enter") b.click(); }; f.append(inp, nm, b); pad.append(f, el("div", "note", "가져온 재생목록은 왼쪽 라이브러리에 저장돼요. 같은 주소를 다시 가져오면 최신 곡으로 갱신돼요.")); m.append(pad); return;
  }
  const kind = view === "subs" ? "subs" : view === "channels" ? "channels" : view === "myPl" ? "myPl" : view.startsWith("ch:") ? "channel" : view.startsWith("search:") ? "search" : "playlist";
  const arg = /^(ch:|yp:)/.test(view) ? view.slice(3) : view.startsWith("search:") ? view.slice(7) : "";
  const head = view === "subs" ? "구독 최신 영상" : view === "channels" ? "구독 채널" : view === "myPl" ? "내 유튜브 재생목록" : view.startsWith("search:") ? "“" + arg + "” 검색 결과" : (YTN[view] || "");
  const holder = el("div"); 
  const draw = async (fresh) => {
    m.textContent = ""; setTint(null); m.style.setProperty("--hc", "#40318a");
    const hp = el("div", "pad"); hp.style.paddingBottom = "0"; hp.append(el("div", "hello", head)); m.append(hp, holder); holder.textContent = ""; holder.append(el("div", "spin", kind === "playlist" ? "유튜브에서 불러오는 중… (긴 목록은 1분 가까이 걸릴 수 있어요)" : "유튜브에서 불러오는 중…"));
    const r = await ytLoad(kind, arg, fresh); if (!guard()) return; holder.textContent = "";
    if (r.login) { const w = el("div", "pad"); loginBox(w, () => draw(true)); holder.append(w); return; }
    if (r.err || !r.items) { holder.append(el("div", "empty", "불러오지 못했어요 (" + (r.err || "?") + ")")); const rf = el("button", "pill", "다시 시도"); rf.style.margin = "0 28px"; rf.onclick = () => draw(true); holder.append(rf); return; }
    if (kind === "channels" || kind === "myPl") {
      const g = el("div", "grid"); g.style.padding = "0 28px 40px";
      r.items.forEach((c) => { const isCh = kind === "channels"; const key = isCh ? "ch:" + c.id : "yp:" + c.id; YTN[key] = isCh ? c.name : c.title; const card = el("div", "gc" + (isCh ? " round" : "")); const im = el("div", "im"); if (c.thumb) { const ii = el("img"); ii.src = c.thumb; im.append(ii); } else im.textContent = "♫"; card.append(im, el("b", "", isCh ? c.name : c.title), el("span", "", isCh ? c.subs : (c.count || ""))); card.onclick = () => go(key); g.append(card); });
      holder.append(g); if (!r.items.length) holder.append(el("div", "empty", "비어 있어요")); return;
    }
    const list = r.items; if (r.title && !YTN[view] && kind !== "search") { YTN[view] = r.title; hp.firstChild.textContent = r.title; }
    const bar2 = el("div", "bar2"); const pa = bigBtn(list);
    const sh = el("button", "ghost", "⤮"); sh.onclick = () => list.length && mu.cmd({ act: "play", tracks: list, idx: 0, shuffle: true }); bar2.append(pa, sh);
    if (kind === "playlist") { const sv = el("button", "pill", "＋ 내 라이브러리에 저장"); sv.onclick = async () => { const r2 = await mu.importPl("list=" + arg, YTN[view] || ""); toast(r2.ok ? "저장했어요 (" + r2.n + "곡)" : r2.msg); }; bar2.append(sv); }
    const rf = el("button", "pill", "↻ 새로고침"); rf.onclick = () => draw(true); bar2.append(rf); holder.append(bar2);
    if (!list.length) { holder.append(el("div", "empty", "곡이 없어요")); return; }
    // 재생목록만 전부 보여 주고, 나머지는 30개씩 — 더 있으면 아래 '더 보기'로
    const all = kind === "playlist", STEP = 30; let shown = 0;
    const put = () => { const to = all ? list.length : Math.min(list.length, shown + STEP); for (; shown < to; shown++) holder.insertBefore(rowFor(list[shown], shown, list, null), foot); mb.hidden = !(shown < list.length || r.more); };
    const foot = el("div", "morebox"), mb = el("button", "pill", "더 보기"); foot.append(mb); holder.append(thead(), foot); put();
    mb.onclick = async () => {
      if (shown >= list.length && r.more) {
        mb.disabled = true; mb.textContent = "가져오는 중…"; const x = await mu.ytMore(kind, arg).catch(() => ({ err: "?" })); mb.disabled = false; mb.textContent = "더 보기"; if (!guard()) return;
        if (x.err) { toast("더 가져오지 못했어요. 잠시 뒤 다시 눌러 주세요"); return; }
        list.push(...x.items.filter((t) => !list.some((y) => y.vid === t.vid))); r.more = x.more; if (!x.items.length && !x.more) toast("더 가져올 영상이 없어요");
      }
      put();
    };
  };
  draw(false);
}

// ── 이벤트 ──
$("#chips").onclick = (e) => { const b = e.target.closest("button"); if (b) { libFilter = b.dataset.f; libRender(); } };
$("#newPl").onclick = async () => { const n = await ask("새 재생목록 이름"); if (n) mu.lib("newPl", { name: n }); };
$("#home").onclick = () => go("home");
$("#mini").onclick = () => mu.cmd({ act: "mini" });
const q = $("#q"); q.onkeydown = (e) => { if (e.key === "Enter" && q.value.trim()) go("search:" + q.value.trim()); }; q.oninput = () => ($("#qx").hidden = !q.value); $("#qx").onclick = () => { q.value = ""; $("#qx").hidden = true; q.focus(); };
$("#bPlay").onclick = () => mu.cmd({ act: "toggle" });
$("#bNext").onclick = () => mu.cmd({ act: "next" }); $("#bPrev").onclick = () => mu.cmd({ act: "prev" });
$("#bShuf").onclick = () => mu.cmd({ act: "shuffle" }); $("#bRep").onclick = () => mu.cmd({ act: "repeat" });
$("#bMix").onclick = () => S.cur && goMix(S.cur);
$("#bLike").onclick = () => S.cur && mu.lib("like", S.cur);
$("#bStop").onclick = () => mu.cmd({ act: "stop" });
$("#bArt").onclick = $(".np .t").onclick = () => go("now");
$("#bLyr").onclick = () => { rpOpen = true; rpTab = "now"; ls.set("muRp2", true); bar(); if (view === "now") main(); renderRp(); relayout(); };
$("#bVid").onclick = () => { videoOn = !videoOn; ls.set("muVideo", videoOn); bar(); main(); };
$("#bQ").onclick = () => { rpOpen = !rpOpen; ls.set("muRp2", rpOpen); bar(); renderRp(); relayout(); };
const sk = $("#seek"); sk.oninput = () => { sk._drag = true; sk.style.setProperty("--p", sk.value / 10 + "%"); $("#tCur").textContent = fmt(sk.value / 1000 * S.dur); }; sk.onchange = () => { mu.cmd({ act: "seek", t: sk.value / 1000 * S.dur }); setTimeout(() => (sk._drag = false), 300); };
const vo = $("#vol"); vo.oninput = () => { vo._drag = true; vo.style.setProperty("--p", vo.value + "%"); mu.cmd({ act: "vol", v: vo.value / 100 }); }; vo.onchange = () => setTimeout(() => (vo._drag = false), 400);
document.addEventListener("keydown", (e) => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === "Space") { e.preventDefault(); mu.cmd({ act: "toggle" }); } else if (e.key === "ArrowRight" && e.shiftKey) mu.cmd({ act: "next" }); else if (e.key === "ArrowLeft" && e.shiftKey) mu.cmd({ act: "prev" }); });

let noteSeen = -1;
mu.on("mu:state", async (s2) => {
  const nid = s2.note ? s2.note.id : 0; if (noteSeen < 0) noteSeen = nid; else if (nid > noteSeen) { noteSeen = nid; toast(s2.note.text); clearTimeout(toast._t); toast._t = setTimeout(() => ($("#toast").hidden = true), 5200); }
  const ch = !S.cur || !s2.cur || S.cur.vid !== s2.cur.vid || S.cur.title !== s2.cur.title; const pc = S.playing !== s2.playing; const qc = S.qv !== s2.qv; const lc = S.liked !== s2.liked;
  S = s2; bar();
  if (qc) { try { QUEUE = (await mu.snap()).q || []; } catch {} }
  if (ch) { if (view === "now" || view === "home") main(); else renderRp(); }
  else if (qc && rpOpen && rpTab === "queue") renderRp();
  else if ((pc || lc) && !YTV.test(view) && view !== "now" && view !== "home") { const sc = $("#main").scrollTop; main(); $("#main").scrollTop = sc; }
});
mu.on("mu:lyrics", (l) => { LY = l; if (view === "now") main(); else renderRp(); });
mu.on("mu:lib", (l) => { LIB = l; libRender(); if (view.startsWith("pl:") && !LIB.playlists.some((p) => "pl:" + p.id === view)) view = "home"; if (!YTV.test(view)) { const sc = $("#main").scrollTop; main(); $("#main").scrollTop = sc; } });
const snap = mu.sub(); S = snap.s; LIB = snap.lib; LY = snap.lyrics; QUEUE = snap.q || [];
libRender(); bar(); main();

// 앨범 그림을 못 불러오면 깨진 그림 대신 빈 칸
(() => { const a = document.getElementById("bArt"); if (!a) return; a.addEventListener("error", () => { a.style.visibility = "hidden"; }); a.addEventListener("load", () => { a.style.visibility = ""; }); })();
