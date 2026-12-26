"use strict";
// 앱 언어: 한국어(원본) · 영어 · 일본어. 메뉴 · 대화상자 · 알림은 여기서, 화면 글은 preload 에서 바꾼다.
const fs = require("fs"), path = require("path");
// ── 언어 (lib/i18n.js 와 같은 내용) ──
// 화면 글 번역기. 원본은 한국어이고, 고른 언어의 사전(lib/lang/*.json)으로 바꾼다.
// 사전에 없는 글과 사이트 제목 · 곡 이름처럼 사용자의 글은 그대로 둔다.
function isleI18n(lang, D) {
  const K = /[가-힣]/, en = lang === "en", cache = new Map(), norm = (s) => s.replace(/\s+/g, " ").trim();
  const WD = "일월화수목금토", WE = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], WL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], WJ = "日月火水木金土";
  const MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pats = (D.p || []).map(([k, v]) => { const kinds = []; const src = esc(norm(k)).replace(/#|@/g, (c) => { kinds.push(c); return c === "#" ? "([-–]?[\\d.,:]+)" : "(.+?)"; }); return [new RegExp("^" + src + "$"), kinds, v]; });
  const time = (s) => { const m = /^(오전|오후) (\d{1,2}:\d\d)$/.exec(s); return m ? (en ? m[2].replace(/^0/, "") + (m[1] === "오전" ? " AM" : " PM") : (m[1] === "오전" ? "午前" : "午後") + m[2]) : null; };
  function special(s) {
    let m;
    if (s.length === 1 && WD.includes(s)) return en ? WE[WD.indexOf(s)][0] : WJ[WD.indexOf(s)];
    if ((m = /^(\d+)년 (\d+)월$/.exec(s))) return en ? MO[m[2] - 1] + " " + m[1] : m[1] + "年" + m[2] + "月";
    if ((m = /^(\d+)월 (\d+)일(?: \(([일월화수목금토])\)| ([일월화수목금토])요일)?(?: (.+))?$/.exec(s))) {
      const i = WD.indexOf(m[3] || m[4] || "?"), t = m[5] ? time(m[5]) || (K.test(m[5]) ? null : m[5]) : ""; if (t === null) return null;
      const d = en ? (i < 0 ? "" : (m[4] ? WL[i] : WE[i]) + ", ") + (m[4] ? MO[m[1] - 1] : MO[m[1] - 1].slice(0, 3)) + " " + m[2] : m[1] + "月" + m[2] + "日" + (i < 0 ? "" : m[4] ? " " + WJ[i] + "曜日" : " (" + WJ[i] + ")");
      return d + (t ? " " + t : "");
    }
    if ((m = time(s))) return m;
    if (/\d/.test(s) && (m = /^(?:(\d+)일)?\s*(?:(\d+)시간)?\s*(?:(\d+)분)?\s*(?:(\d+)초)?\s*(남음|걸림|전|뒤)?$/.exec(s)) && (m[1] || m[2] || m[3] || m[4])) {
      const p = [m[1], m[2], m[3], m[4]], n = p.filter(Boolean).length, U = en ? (n > 1 || m[5] ? ["d", "h", "m", "s"] : [" day", " hour", " min", " sec"]) : ["日", "時間", "分", "秒"];
      const t = p.map((x, i) => (x ? x + U[i] + (en && n === 1 && !m[5] && i < 2 && x !== "1" ? "s" : "") : "")).filter(Boolean).join(en ? " " : "");
      return !m[5] ? t : en ? { 남음: t + " left", 걸림: "took " + t, 전: t + " ago", 뒤: "in " + t }[m[5]] : { 남음: "残り" + t, 걸림: "所要" + t, 전: t + "前", 뒤: t + "後" }[m[5]];
    }
    return null;
  }
  function one(s, d) {
    if (!K.test(s)) return s;
    if (Object.prototype.hasOwnProperty.call(D.d, s)) return D.d[s];
    const x = special(s); if (x !== null) return x;
    for (const [re, kinds, v] of pats) {
      const m = re.exec(s); if (!m) continue;
      const at = [], nu = []; kinds.forEach((k, i) => (k === "@" ? at : nu).push(k === "@" && d < 3 ? tr(m[i + 1], d + 1) : m[i + 1]));
      return v.replace(/([#@])(\d)?/g, (_, k, i) => (k === "#" ? nu : at)[(i || 1) - 1] ?? "");
    }
    for (const sep of [" · ", ", "]) if (s.includes(sep) && d < 3) {
      const a = s.split(sep), b = a.map((y) => tr(y, d + 1)); if (b.some((y, i) => y !== a[i])) return b.join(sep);
    }
    const w = /^([^\p{L}\p{N}]+ )(.+)$/u.exec(s) || /^()(.+?)( [^\p{L}\p{N}]+)$/u.exec(s); // 앞뒤의 기호는 두고 글만
    if (w && d < 3) { const y = tr(w[2], d + 1); if (y !== w[2]) return w[1] + y + (w[3] || ""); }
    return s;
  }
  function tr(s, d = 0) {
    if (typeof s !== "string" || !s || !K.test(s)) return s;
    const hit = cache.get(s); if (hit !== undefined) return hit;
    const n = norm(s), y = one(n, d), out = y === n ? s : /^\s*/.exec(s)[0] + y + /\s*$/.exec(s)[0];
    if (cache.size > 4000) cache.clear(); cache.set(s, out); return out;
  }
  // 화면을 지켜보며 바뀐 글만 고친다 (그리기 전에 끝나므로 한국어가 번쩍이지 않는다)
  const SKIP = "[data-notr],script,style,code:not(.i18n),pre,textarea,[contenteditable=true]", ATTR = ["title", "placeholder", "aria-label", "alt", "data-w", "data-ph", "data-tip"];
  function watch(doc, skip) {
    const no = SKIP + (skip ? "," + skip : ""), skipEl = (e) => e && e.closest && e.closest(no);
    const text = (n) => { const v = n.data; if (v && K.test(v) && !skipEl(n.parentElement)) { const y = tr(v); if (y !== v) n.data = y; } };
    const attrs = (e) => { if (e.matches(".it")) return; for (const a of ATTR) { const v = e.getAttribute(a); if (v && K.test(v)) { const y = tr(v); if (y !== v) e.setAttribute(a, y); } } if (e.tagName === "OPTION" && e.label && K.test(e.getAttribute("label") || "")) e.label = tr(e.label); };
    const walk = (r) => { if (r.nodeType === 3) return text(r); if (r.nodeType !== 1) return; attrs(r); const w = doc.createTreeWalker(r, 5); let n; while ((n = w.nextNode())) n.nodeType === 3 ? text(n) : attrs(n); };
    new MutationObserver((ms) => { for (const m of ms) { if (m.type === "childList") m.addedNodes.forEach(walk); else if (m.type === "characterData") text(m.target); else attrs(m.target); } })
      .observe(doc, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
    if (doc.documentElement) walk(doc.documentElement);
    doc.addEventListener("DOMContentLoaded", () => { doc.documentElement.lang = lang; });
  }
  return { tr, watch };
}
// ── 언어 끝 ──

const LANGS = { ko: "한국어", en: "English", ja: "日本語" };
let cur = "ko", T = null, data = null;
function pick(pref, sys) { if (LANGS[pref]) return pref; const s = String(sys || "").slice(0, 2).toLowerCase(); return LANGS[s] ? s : "en"; }
function set(pref, sys) {
  cur = pick(pref, sys); T = data = null;
  if (cur !== "ko") { try { data = JSON.parse(fs.readFileSync(path.join(__dirname, "lang", cur + ".json"), "utf8")); T = isleI18n(cur, data); } catch (e) { console.error("[i18n]", e.message); cur = "ko"; } }
  return cur;
}
const tr = (s) => (T ? T.tr(s) : s);
// Electron 의 메뉴 · 대화상자 · 알림에 들어가는 글을 한곳에서 바꾼다
function patch(electron) {
  const { Menu, dialog, ipcMain } = electron, bt = Menu.buildFromTemplate;
  const items = (a) => a.map((i) => (i && typeof i === "object" && !(i instanceof electron.MenuItem) ? { ...i, ...(i.label ? { label: tr(i.label) } : {}), ...(Array.isArray(i.submenu) ? { submenu: items(i.submenu) } : {}) } : i));
  Menu.buildFromTemplate = (a) => bt.call(Menu, items(a));
  const opt = (o) => { if (!o || !T) return o; const n = { ...o }; for (const k of ["title", "message", "detail", "checkboxLabel", "buttonLabel"]) if (n[k]) n[k] = tr(n[k]); if (n.buttons) n.buttons = n.buttons.map(tr); if (n.filters) n.filters = n.filters.map((f) => ({ ...f, name: tr(f.name) })); return n; };
  for (const k of ["showMessageBox", "showMessageBoxSync", "showOpenDialog", "showSaveDialog"]) { const f = dialog[k].bind(dialog); dialog[k] = (...a) => f(...a.map((x) => (x && Object.getPrototypeOf(x) === Object.prototype ? opt(x) : x))); }
  ipcMain.on("i18n", (e) => { e.returnValue = { lang: cur, data }; });
}
module.exports = { LANGS, set, tr, patch, get lang() { return cur; }, note: (o) => ({ ...o, title: tr(o.title), body: tr(o.body) }) };
