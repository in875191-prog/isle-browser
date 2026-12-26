// 치지직 최고 화질 (네트워크 쪽): 플레이어가 낮은 화질의 영상 목록(chunklist)을 부르면 더 높은 화질의 목록으로 돌려보낸다.
// 화면 안에서 화질을 고르는 방법(preload-page.js)이 듣지 않을 때를 받쳐 준다. 더 높은 화질이 실제로 있는지 먼저 확인하고, 없으면 그대로 둔다
const HOST = /(^|\.)(pstatic\.net|navercdn\.com|akamaized\.net)$/i, LEVELS = [1080, 720];
const PAT = [/^(.*\/chunklist_)(\d{3,4})(p\.m3u8.*)$/, /^(.*\/)(\d{3,4})(p\/(?:[^?]*\/)?[^/?]*chunklist[^/?]*\.m3u8.*)$/];

/** 더 높은 화질의 주소들. 바꿀 것이 없으면 빈 목록 */
function better(url) {
  let u; try { u = new URL(url); } catch { return []; }
  if (!HOST.test(u.hostname)) return [];
  for (const p of PAT) { const m = p.exec(url); if (m) return LEVELS.filter((n) => n > Number(m[2])).map((n) => m[1] + n + m[3]); }
  return [];
}
const plain = (url) => url.replace(/([?&])_HLS_[^=&]+=[^&]*/g, "$1").replace(/[?&]+$/, "").replace(/([?&])&+/g, "$1"); // 다음 조각을 기다리라는 표시는 빼고 확인한다
const keyOf = (url) => url.replace(/[?#].*$/, "");

/** get(url) → 목록 글 또는 null */
function make(get) {
  const memo = new Map();
  /** 돌려보낼 주소. 없으면 "" */
  return async function pick(url) {
    const list = better(url); if (!list.length) return "";
    const k = keyOf(url), old = memo.get(k); let n;
    if (old && (await old.p) >= 0) n = await old.p; // 한 번 정한 화질은 방송이 끝날 때까지 바꾸지 않는다 (도중에 바뀌면 끊긴다)
    else if (old && Date.now() - old.at < 60000) return "";
    else {
      const p = (async () => { for (let i = 0; i < list.length; i++) { const t = await get(plain(list[i])).catch(() => null); if (typeof t === "string" && t.trimStart().startsWith("#EXTM3U")) return i; } return -1; })();
      memo.set(k, { p, at: Date.now() }); if (memo.size > 60) memo.delete(memo.keys().next().value); n = await p;
    }
    return n >= 0 ? list[n] : "";
  };
}
module.exports = { better, make, plain };
