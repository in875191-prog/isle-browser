// 유튜브 자막 → 가사 줄로 바꾸는 순수 함수 모음 (background.js가 불러 써요)

const NOISE = /^[\s\[\(\{♪♫#*]*(music|instrumental|applause|laughter|음악|연주|박수|웃음|효과음|노래)[\s\]\)\}♪♫#*]*$/i;

/** 페이지 HTML 안의 "captionTracks":[...] 를 찾아 트랙 목록으로 */
export function extractCaptionTracks(html) {
  const key = '"captionTracks":';
  const i = html.indexOf(key);
  if (i < 0) return [];
  const s = html.indexOf("[", i + key.length);
  if (s < 0 || s - i > key.length + 3) return [];
  let depth = 0, inStr = false, esc = false, j = s;
  for (; j < html.length; j++) {
    const c = html[j];
    if (inStr) {
      if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "[") depth++;
    else if (c === "]" && --depth === 0) break;
  }
  if (depth !== 0) return [];
  let arr;
  try { arr = JSON.parse(html.slice(s, j + 1)); } catch { return []; }
  const out = [];
  for (const t of arr) {
    const url = String(t?.baseUrl ?? "");
    // 유튜브 자막 주소만 허용
    if (!/^https:\/\/www\.youtube\.com\/api\/timedtext\?/.test(url)) continue;
    out.push({
      lang: String(t.languageCode ?? ""),
      name: String(t.name?.simpleText ?? t.name?.runs?.map(r => r.text).join("") ?? t.languageCode ?? ""),
      asr: t.kind === "asr",
      url
    });
  }
  return out;
}

/** 어떤 트랙을 쓸지: 원하는 언어 > 한국어 직접 올린 자막 > 직접 올린 자막 > 한국어 자동 > 첫 번째 */
export function pickTrack(tracks, wantLang) {
  if (!tracks.length) return null;
  const by = f => tracks.find(f);
  return (wantLang && by(t => t.lang === wantLang && !t.asr)) || (wantLang && by(t => t.lang === wantLang)) ||
    by(t => t.lang.startsWith("ko") && !t.asr) || by(t => !t.asr) || by(t => t.lang.startsWith("ko")) || tracks[0];
}

/** json3 자막 → [{t(초), text}] */
export function parseJson3(data) {
  const ev = Array.isArray(data?.events) ? data.events : [];
  const lines = [];
  for (const e of ev) {
    if (!Array.isArray(e.segs) || e.aAppend) continue;
    const t = Math.round(Math.max(0, (e.tStartMs ?? 0) / 1000) * 100) / 100;
    const d = e.dDurationMs > 0 ? Math.round(e.dDurationMs / 10) / 100 : 0;
    for (const part of e.segs.map(s => s.utf8 ?? "").join("").split(/\n/)) {
      const text = part.replace(/\s+/g, " ").trim();
      if (!text || NOISE.test(text) || !/[\p{L}\p{N}]/u.test(text)) continue;
      const prev = lines[lines.length - 1];
      if (prev && prev.text === text && t - prev.t < 0.5) continue;
      lines.push(d ? { t, d, text } : { t, text });
    }
  }
  lines.sort((a, b) => a.t - b.t);
  return lines;
}

export async function loadLyrics(id, wantLang, fetchFn = fetch) {
  if (!/^[\w-]{11}$/.test(String(id))) return { ok: false, reason: "bad-id", tracks: [], lines: [] };
  const page = await fetchFn(`https://www.youtube.com/watch?v=${id}&hl=ko&bpctr=9999999999&has_verified=1`, { credentials: "include" });
  const tracks = extractCaptionTracks(await page.text());
  const tr = pickTrack(tracks, wantLang);
  const info = tracks.map(({ lang, name, asr }) => ({ lang, name, asr }));
  if (!tr) return { ok: false, reason: "no-captions", tracks: info, lines: [] };
  let lines = [];
  try {
    const r = await fetchFn(tr.url + (tr.url.includes("fmt=") ? "" : "&fmt=json3"), { credentials: "include" });
    const txt = await r.text();
    lines = txt ? parseJson3(JSON.parse(txt)) : [];
  } catch { lines = []; }
  return { ok: lines.length > 0, reason: lines.length ? "" : "empty", tracks: info, lang: tr.lang, asr: tr.asr, lines };
}

/* ───── LRCLIB (무료 가사 DB, 시간 맞춘 가사) ───── */

/** 유튜브 제목/채널 → 검색용 곡명·가수 */
export function cleanTitle(title, channel) {
  let t = String(title ?? "").replace(/[\(\[【「『][^\)\]】」』]*[\)\]】」』]/g, " ")
    .replace(/\b(official|music video|mv|m\/v|lyrics?|lyric video|audio|visualizer|hd|4k|live|가사|뮤직비디오|공식)\b/gi, " ")
    .replace(/\s+/g, " ").trim();
  let artist = String(channel ?? "").replace(/ - Topic$/i, "").replace(/\s*(VEVO|Official|공식)\s*$/i, "").trim();
  const m = t.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (m) { artist = m[1].trim(); t = m[2].trim(); }
  t = t.replace(/^["'“”]|["'“”]$/g, "").trim();
  return { track: t, artist };
}

/** [mm:ss.xx] 가사 → [{t,text}] */
export function parseLrc(lrc) {
  const out = [];
  for (const raw of String(lrc ?? "").split(/\r?\n/)) {
    const m = [...raw.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
    const text = raw.replace(/\[[^\]]*\]/g, "").trim();
    if (!m.length || !text) continue;
    for (const x of m) out.push({ t: Number(x[1]) * 60 + Number(x[2]) + (x[3] ? Number("0." + x[3]) : 0), text });
  }
  return out.sort((a, b) => a.t - b.t);
}

export async function loadLrclib({ title, channel, duration }, fetchFn = fetch) {
  const { track, artist } = cleanTitle(title, channel);
  if (!track) return { ok: false, reason: "no-title", lines: [], tracks: [] };
  const base = "https://lrclib.net/api/";
  const get = async url => { try { const r = await fetchFn(url); if (r.ok === false) return null; return JSON.parse(await r.text()); } catch { return null; } };
  const dur = Math.round(Number(duration) || 0);
  let hit = null;
  if (artist && dur) hit = await get(`${base}get?track_name=${encodeURIComponent(track)}&artist_name=${encodeURIComponent(artist)}&duration=${dur}`);
  if (!hit?.syncedLyrics) {
    const list = await get(`${base}search?q=${encodeURIComponent(`${artist} ${track}`.trim())}`) ?? [];
    const cand = (Array.isArray(list) ? list : []).filter(x => x?.syncedLyrics);
    cand.sort((a, b) => Math.abs((a.duration || 0) - dur) - Math.abs((b.duration || 0) - dur));
    // 길이가 크게 다르면 다른 곡일 가능성이 커서 버림
    hit = cand.find(x => !dur || Math.abs((x.duration || 0) - dur) <= 8) ?? null;
  }
  const lines = hit?.syncedLyrics ? parseLrc(hit.syncedLyrics) : [];
  return { ok: lines.length > 0, reason: lines.length ? "" : "none", source: "lrclib", lines, tracks: [] };
}
