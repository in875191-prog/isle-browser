// 섬 브라우저(Electron)에서는 tabs.query 가 빈 값을 돌려줄 때가 있어 항상 배열로 맞춘다
try { if (chrome.tabs && typeof chrome.tabs.query === "function") { const _q = chrome.tabs.query.bind(chrome.tabs); chrome.tabs.query = async (...a) => { try { return (await _q(...a)) || []; } catch { return []; } }; } } catch {}

// ── 섬 브라우저(Electron) 호환: 없는 chrome.* API는 아무 일도 안 하는 껍데기로 채운다 ──
(() => {
  try { if (chrome.tabs && chrome.tabs.TAB_ID_NONE === undefined) chrome.tabs.TAB_ID_NONE = -1; } catch {}
  const LIST = /^(search|query|getAll|getRecent|getTree|getSubTree|get|getVisits|getDevices)$/; const mk = (name) => { const r = () => Promise.resolve(LIST.test(String(name)) ? [] : undefined); const f = function () { return r(); }; return new Proxy(f, { get: (t, k) => (k === "then" ? undefined : k === Symbol.toPrimitive ? () => "" : mk(k)), apply: () => r() }); };
  for (const ns of ["action","sidePanel","contextMenus","downloads","history","bookmarks","search","notifications","browsingData","cookies","topSites","scripting","alarms","commands","idle","tts","windows"]) {
    try { if (!chrome[ns]) chrome[ns] = mk(); } catch {}
  }
})();
import { loadLyrics, loadLrclib } from "./lyrics.js";
const lyricsCache = new Map();
let ytStateMemo = null;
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
  { id: "notebooklm", name: "NotebookLM", home: "https://notebooklm.google.com/", color: "#A8C7FA" }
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
function frameHosts() {
  const base = ["openai.com", "anthropic.com", "x.ai", "microsoft.com", "live.com", "mistral.ai", "meta.ai", "moonshot.cn", "youtube.com", "youtube-nocookie.com", "google.com", "naver.com"];
  const fromAis = allAis().map((a) => hostOf(a.home)).filter(Boolean);
  return [.../* @__PURE__ */ new Set([...base, ...fromAis])];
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
  웹툰: "https://comic.naver.com"
};
var CATEGORIES = {
  이미지: ["jpg", "jpeg", "png", "gif", "bmp", "webp", "heic", "svg", "tif", "tiff", "ico", "psd", "avif"],
  동영상: ["mp4", "mkv", "avi", "mov", "wmv", "webm", "flv", "m4v"],
  음악: ["mp3", "wav", "flac", "m4a", "aac", "ogg", "wma", "opus"],
  문서: ["pdf", "doc", "docx", "hwp", "hwpx", "txt", "rtf", "odt", "md", "ppt", "pptx", "xls", "xlsx", "csv", "key"],
  압축파일: ["zip", "rar", "7z", "tar", "gz", "bz2", "xz", "alz", "egg"],
  설치파일: ["exe", "msi", "msix", "appx", "apk", "dmg", "iso"],
  코드: ["py", "js", "ts", "html", "css", "json", "java", "c", "cpp", "cs", "go", "rs", "ipynb", "sql", "xml", "yml", "yaml"],
  글꼴: ["ttf", "otf", "woff", "woff2"]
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
  기타: "Others"
};
var MIME_HINT = [
  [/^image\//, "이미지"],
  [/^video\//, "동영상"],
  [/^audio\//, "음악"],
  [/^application\/pdf/, "문서"],
  [/^text\//, "문서"],
  [/zip|rar|7z|compressed|tar/, "압축파일"]
];
function categoryOf(filename, mime = "") {
  const base = filename.split(/[\\/]/).pop() ?? filename;
  const ext = base.includes(".") ? base.split(".").pop().toLowerCase() : "";
  for (const [cat, exts] of Object.entries(CATEGORIES)) if (exts.includes(ext)) return cat;
  for (const [re, cat] of MIME_HINT) if (re.test(mime)) return cat;
  return OTHER;
}
function safeName(s) {
  return s.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").replace(/[. ]+$/, "").slice(0, 80) || "기타";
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
  const base = filename.split(/[\\/]/).pop() || filename;
  const now = opts.now ?? /* @__PURE__ */ new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const catKo = categoryOf(base, opts.mime);
  const cat = opts.english ? CATEGORY_EN[catKo] ?? catKo : catKo;
  let dir;
  if (opts.mode === "site") dir = safeName(hostOf(opts.referrer || "") || hostOf(opts.url || "") || OTHER);
  else if (opts.mode === "date") dir = month;
  else if (opts.mode === "type_date") dir = `${cat}/${month}`;
  else dir = cat;
  const root = (opts.root ?? "").trim().replace(/^[\\/]+|[\\/]+$/g, "");
  return [root && root.split(/[\\/]+/).map(safeName).join("/"), dir, base].filter(Boolean).join("/");
}

// src/shared/brain.ts
var AI_WORDS = [
  [/(챗\s*지피티|chat\s*gpt|챗gpt|지피티|gpt)/i, "chatgpt"],
  [/(클로드|claude)/i, "claude"],
  [/(제미나이|제미니|gemini|바드)/i, "gemini"],
  [/(퍼플렉시티|perplexity)/i, "perplexity"]
];
var ENGINE_WORDS = [
  [/^(유튜브|youtube)\s*(에서|로)?\s+/i, "youtube"],
  [/^(네이버|naver)\s*(에서|로)?\s+/i, "naver"],
  [/^(구글|google)\s*(에서|로)?\s+/i, "google"],
  [/^(이미지|사진|그림)\s*(검색)?\s*(에서|로)?\s+/, "images"],
  [/^(뉴스)\s*(에서)?\s+/, "news"],
  [/^(나무위키|나무)\s*(에서)?\s+/, "namu"],
  [/^(위키|위키백과|위키피디아)\s*(에서)?\s+/, "wiki"],
  [/^(지도)\s*(에서)?\s+/, "maps"],
  [/^(깃허브|github)\s*(에서)?\s+/i, "github"],
  [/^(논문|학술)\s*(에서)?\s+/, "scholar"],
  [/^(번역)\s+/, "translate"]
];
var TAIL = /\s*(좀\s*)?(검색\s*해?\s*(줘|줄래|주세요|봐|봐줘|봐요)?|찾아\s*(줘|줄래|주세요|봐|봐줘)|알아\s*봐\s*(줘)?|알려\s*줘|해\s*줘|해\s*주세요|보여\s*줘)\s*[.!?~]*$/;
function cleanQuery(t) {
  let q = t.trim().replace(/[.!?~]+$/, "");
  for (let i = 0; i < 2; i++) q = q.replace(TAIL, "").trim();
  q = q.replace(/^(구글|google|크롬|웹)\s*(에서|으로|로)?\s+/i, "");
  return q.trim() || t.trim();
}
function siteFor(name) {
  const key = name.toLowerCase().replace(/\s+/g, "").replace(/(사이트|홈페이지|홈)$/, "");
  if (SITES[key]) return { url: SITES[key], name: name.trim() };
  if (/^[\w-]+(\.[\w-]+)+$/.test(key)) return { url: "https://" + key, name: key };
  return null;
}
function parse(input) {
  const t = input.trim();
  const low = t.toLowerCase();
  const has = (...w) => w.some((x) => low.includes(x));
  if (!t || /^(도움말|사용법|help|뭐\s*(할|해)\s*수\s*있|뭘\s*할\s*수|기능\s*알려)/.test(low)) return { kind: "help" };
  if (has("중복 탭", "중복된 탭", "같은 탭")) return { kind: "tabs", action: "dedupe" };
  if (has("탭 정리", "탭 묶", "탭 그룹", "탭들 정리")) return { kind: "panel", tab: "tools" };
  if (has("다운로드", "받은 파일", "받은거", "받은 거")) {
    if (has("방금", "최근", "마지막") && has("열어", "실행", "켜")) return { kind: "downloads", action: "latest" };
    if (has("폴더")) return { kind: "downloads", action: "folder" };
    if (has("목록", "보여", "어디", "정리", "기록")) return { kind: "downloads", action: "panel" };
  }
  const yt = [
    [/^(일시\s*정지|잠깐\s*멈춰|멈춰|pause|스톱|정지)(\s*해?\s*줘)?[.!~ ]*$/i, "pause"],
    [/^((노래|음악|영상|유튜브)\s*)?(꺼|꺼줘|그만|끄기)[.!~ ]*$/, "stop"],
    [/^(다시\s*)?(재생|틀어|이어서|계속)(\s*해)?(\s*줘)?[.!~ ]*$/, "play"],
    [/(다음\s*(곡|노래|영상)|넘겨|스킵|skip)/i, "next"],
    [/(이전\s*(곡|노래|영상)|앞\s*(곡|노래))/, "prev"],
    [/(10초|십초)\s*(앞|뒤로\s*감기|건너|넘)/, "fwd"],
    [/(10초|십초)\s*(뒤로|되감|전)/, "back"],
    [/^(음소거|소리\s*꺼)/, "mute"],
    [/^(음소거\s*해제|소리\s*켜)/, "unmute"],
    [/(소리|볼륨)\s*(키워|크게|올려)/, "volup"],
    [/(소리|볼륨)\s*(줄여|작게|낮춰)/, "voldown"]
  ];
  const now = /(이거|이\s*영상|이\s*노래|지금\s*(거|영상|노래|나오는))/;
  if (now.test(t) && /좋아요/.test(t) && /(눌러|해|표시|달아)/.test(t)) return { kind: "ytacct", action: "like" };
  if (now.test(t) && /나중에\s*볼/.test(t)) return { kind: "ytacct", action: "addLater" };
  if (/좋아요\s*(한|누른|표시한)\s*(영상|노래|동영상|거|것)?(들)?\s*(좀\s*)?(틀어|재생|들려)/.test(t)) return { kind: "ytacct", action: "playLiked" };
  if (/나중에\s*볼\s*(동영상|영상|거|것)?(들)?\s*(좀\s*)?(틀어|재생|보여|볼래)/.test(t) && /(틀어|재생)/.test(t)) return { kind: "ytacct", action: "playLater" };
  const pl = t.match(/^(내\s*)?재생\s*목록\s*(에서\s*)?(.+?)\s*(좀\s*)?(틀어|재생해|들려)\s*(줘|줄래|주세요)?[.!~ ]*$/);
  if (pl && pl[3].trim()) return { kind: "ytacct", action: "playPlaylist", name: pl[3].trim() };
  if (/^(내\s*)?(재생\s*목록|구독|유튜브\s*계정|좋아요\s*(목록|영상)|나중에\s*볼\s*(동영상|영상)?)\s*(보여|열어|목록)?\s*(줘)?[.!~ ]*$/.test(t)) return { kind: "ytacct", action: "show" };
  for (const [re, action] of yt) if (re.test(t)) return { kind: "yt", action };
  if (/(이거|이\s*영상|이\s*노래|지금\s*(거|영상|노래))\s*.*(즐겨찾기|저장해|찜)/.test(t)) return { kind: "ytfav" };
  const pageWord = /(이\s*페이지|이\s*글|이\s*기사|이\s*사이트|지금\s*(페이지|화면|글)|현재\s*페이지|이\s*화면)/;
  if (pageWord.test(t) && has("번역")) return { kind: "translatePage" };
  let ai = null;
  for (const [re, id] of AI_WORDS) if (re.test(t)) {
    ai = id;
    break;
  }
  if (pageWord.test(t) && has("요약", "정리", "핵심")) return { kind: "ai", ai, prompt: t, page: "summary" };
  if (pageWord.test(t) && has("설명", "쉽게", "뭐야", "무슨 내용")) return { kind: "ai", ai, prompt: t, page: "explain" };
  if (ai && /(물어|질문|에게|한테|보내|대화|채팅|\?|알려|해줘|써줘|만들어)/.test(t)) {
    const prompt = t.replace(/^(.*?)(챗\s*지피티|chat\s*gpt|챗gpt|지피티|gpt|클로드|claude|제미나이|제미니|gemini|퍼플렉시티|perplexity)\s*(에게|한테|로|에|으로|:)?\s*/i, "").replace(/\s*(물어\s*(봐|봐줘|줘|봐\s*줘)|질문\s*해\s*(줘|봐)|보내\s*줘)\s*[.!~]*$/, "").replace(/(해\s*)?달라고$/, "해줘").replace(/냐고$/, "냐?").replace(/(이)?라고$/, "").trim();
    if (prompt) return { kind: "ai", ai, prompt, page: pageWord.test(t) ? "ask" : void 0 };
    return { kind: "open", url: { chatgpt: "https://chatgpt.com", claude: "https://claude.ai/new", gemini: "https://gemini.google.com/app", perplexity: "https://www.perplexity.ai" }[ai], name: ai };
  }
  const open = t.match(/^(.+?)\s*(열어|들어가|켜|접속해|띄워)\s*(줘|줄래|주세요|봐)?[.!~ ]*$/);
  if (open) {
    const s = siteFor(open[1]);
    if (s) return { kind: "open", ...s };
  }
  const play = t.match(/^(.+?)\s*(좀\s*)?(틀어|재생해|들려|틀어\s*봐)\s*(줘|줄래|주세요)?[.!~ ]*$/);
  if (play) {
    const q = play[1].replace(/^(유튜브|youtube)\s*(에서|로)?\s*/i, "").trim();
    if (q) return { kind: "ytplay", query: q };
  }
  const mine = t.match(/^(내\s*)?(기록|방문\s*기록|히스토리|북마크|즐겨찾기|전에\s*본)\s*(에서|중에)?\s*(.+)$/);
  if (mine && mine[4]) return { kind: "mine", query: cleanQuery(mine[4]) };
  for (const [re, engine] of ENGINE_WORDS) {
    if (re.test(t)) return { kind: "search", engine, query: cleanQuery(t.replace(re, "")) };
  }
  if (/(가는\s*길|길\s*찾|위치|어디\s*있)/.test(t) && !has("파일")) {
    return { kind: "search", engine: "maps", query: cleanQuery(t.replace(/(까지\s*)?(가는\s*길|길\s*찾기?|위치|어디\s*있어?)/, "")) };
  }
  const tr = t.match(/^(.+?)\s*(영어로|한국어로|일본어로|중국어로)?\s*번역\s*(해\s*줘|해줘|해)?[.!~ ]*$/);
  if (tr) return { kind: "search", engine: "translate", query: tr[1].trim() };
  return { kind: "search", engine: "google", query: cleanQuery(t) };
}
var HELP = [
  "이런 말을 알아들어요 🙂",
  "• 로파이 틀어줘 · 일시정지 · 다음 곡 · 10초 앞으로",
  "• 좋아요한 영상 틀어줘 · 이 영상 나중에 볼 동영상에 넣어줘 · 재생목록 운동 틀어줘",
  "• 이 페이지 요약해줘 · gpt에게 OO 물어봐 · 이 페이지 번역해줘",
  "• 중복 탭 닫아줘",
  "• 다운로드 폴더 열어줘 · 방금 받은 파일 열어줘",
  "• 기록에서 OO · 네이버 열어줘 · 클로드에게 OO 물어봐"
].join("\n");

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
  moodOn: true,
  outfit: "auto",
  ytAccount: true,
  aiList: ["chatgpt", "claude", "gemini", "perplexity", "grok", "deepseek", "copilot"],
  customAis: [],
  askBeforeDelete: true,
  chatResearch: true,
  askBeforeResearch: true,
  launch: "island",
  aiWhere: "panel",
  ytWhere: "panel",
  newtabIsland: "notch",
  notchEverywhere: false, // 페이지 위에 뜨는 섬(노치·둥근 버튼)은 쓰지 않는다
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
  ytFeed: true,
  feedEvery: 5
};
async function getSettings() {
  const r = await chrome.storage.local.get("settings");
  return { ...DEFAULT_SETTINGS, ...r.settings ?? {} };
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
    await setList("favorites", (await this.all()).filter((x) => x.id !== id));
  },
  async move(id, folder) {
    await setList("favorites", (await this.all()).map((x) => x.id === id ? { ...x, folder } : x));
  },
  async folders() {
    return [...new Set((await this.all()).map((v) => v.folder || "기본"))];
  }
};
var History = {
  all: () => getList("ytHistory"),
  async add(v) {
    const list = (await this.all()).filter((x) => x.id !== v.id);
    list.unshift({ ...v, thumb: v.thumb || thumbOf(v.id), at: Date.now() });
    await setList("ytHistory", list.slice(0, 500));
  },
  async remove(id) {
    await setList("ytHistory", (await this.all()).filter((x) => x.id !== id));
  },
  async clear(olderThanDays) {
    if (olderThanDays == null) return setList("ytHistory", []);
    const cut = Date.now() - olderThanDays * 864e5;
    await setList("ytHistory", (await this.all()).filter((x) => (x.at ?? 0) >= cut));
  }
};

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
  const walk2 = (node, depth) => {
    if (out.length >= limit || depth > 40 || !node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const x of node) walk2(x, depth + 1);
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
        thumb: thumbOf(vr.videoId)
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
    for (const k of Object.keys(o)) walk2(o[k], depth + 1);
  };
  walk2(data, 0);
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
var watchUrl = (id) => `https://www.youtube.com/watch?v=${id}`;
function queueUrl(ids) {
  return `https://www.youtube.com/watch_videos?video_ids=${ids.slice(0, 50).join(",")}`;
}

// src/shared/ytaccount.ts
function listPath(kind, id) {
  switch (kind) {
    case "playlists":
      return "/feed/playlists";
    case "liked":
      return "/playlist?list=LL";
    case "later":
      return "/playlist?list=WL";
    case "subs":
      return "/feed/subscriptions";
    case "history":
      return "/feed/history";
    case "playlist":
      return `/playlist?list=${encodeURIComponent(id ?? "")}`;
  }
}
var LIST_TITLE = {
  playlists: "내 재생목록",
  liked: "좋아요 표시한 동영상",
  later: "나중에 볼 동영상",
  subs: "구독 새 영상",
  history: "유튜브 시청 기록",
  playlist: "재생목록"
};
function text2(v) {
  if (!v || typeof v !== "object") return typeof v === "string" ? v : "";
  const o = v;
  if (typeof o.simpleText === "string") return o.simpleText;
  if (Array.isArray(o.runs)) return o.runs.map((r) => String(r.text ?? "")).join("");
  if (typeof o.content === "string") return o.content;
  return "";
}
function loggedInFromHtml(html) {
  return /"LOGGED_IN"\s*:\s*true/.test(html);
}
function walk(node, fn, depth = 0) {
  if (depth > 60 || !node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const x of node) walk(x, fn, depth + 1);
    return;
  }
  const o = node;
  if (fn(o)) return;
  for (const k of Object.keys(o)) walk(o[k], fn, depth + 1);
}
function firstUrl(node) {
  let found;
  walk(node, (o) => {
    if (found) return true;
    if (typeof o.url === "string" && /^(https?:)?\/\//.test(o.url) && /ytimg|ggpht|googleusercontent/.test(o.url)) {
      found = o.url.startsWith("//") ? `https:${o.url}` : o.url;
      return true;
    }
  });
  return found;
}
function biggestThumb(t) {
  const list = t?.thumbnails ?? [];
  const u = list.length ? String(list[list.length - 1].url ?? "") : "";
  return u ? u.startsWith("//") ? `https:${u}` : u : void 0;
}
function parseVideos(data, limit = 200) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  const push = (v) => {
    if (out.length >= limit || seen.has(v.id)) return;
    seen.add(v.id);
    out.push(v);
  };
  walk(data, (o) => {
    if (out.length >= limit) return true;
    for (const key of ["videoRenderer", "gridVideoRenderer", "compactVideoRenderer", "playlistVideoRenderer", "playlistPanelVideoRenderer"]) {
      const r = o[key];
      if (r && typeof r.videoId === "string") {
        if (key === "playlistVideoRenderer" && r.isPlayable === false) return true;
        push({
          id: r.videoId,
          title: text2(r.title),
          channel: text2(r.shortBylineText) || text2(r.ownerText) || text2(r.longBylineText),
          duration: text2(r.lengthText) || lengthFromOverlays(r.thumbnailOverlays),
          views: text2(r.shortViewCountText) || text2(r.viewCountText) || text2(r.publishedTimeText),
          thumb: thumbOf(r.videoId),
          ...typeof r.setVideoId === "string" ? { setVideoId: r.setVideoId } : {}
        });
        return true;
      }
    }
    const lv = o.lockupViewModel;
    if (lv && typeof lv.contentId === "string") {
      if (lv.contentType !== "LOCKUP_CONTENT_TYPE_VIDEO") return true;
      const id = lv.contentId;
      const meta = lv.metadata?.lockupMetadataViewModel ?? {};
      const rows = meta.metadata?.contentMetadataViewModel?.metadataRows ?? [];
      const parts = rows.flatMap((r) => (r.metadataParts ?? []).map((p) => text2(p.text))).filter(Boolean);
      push({ id, title: text2(meta.title), channel: parts[0] ?? "", views: parts.slice(1).join(" · "), duration: badgeText(lv.contentImage), thumb: thumbOf(id) });
      return true;
    }
  });
  return out;
}
function lengthFromOverlays(ov) {
  let s = "";
  walk(ov, (o) => {
    if (s) return true;
    const t = o.thumbnailOverlayTimeStatusRenderer;
    if (t) {
      s = text2(t.text);
      return true;
    }
  });
  return s;
}
function badgeText(node) {
  let s = "";
  walk(node, (o) => {
    if (s) return true;
    const b = o.thumbnailBadgeViewModel;
    if (b && typeof b.text === "string") {
      s = b.text;
      return true;
    }
  });
  return s;
}
function parsePlaylists(data, limit = 200) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  const push = (p) => {
    if (!p.id || seen.has(p.id) || out.length >= limit) return;
    seen.add(p.id);
    out.push(p);
  };
  walk(data, (o) => {
    const lv = o.lockupViewModel;
    if (lv && typeof lv.contentId === "string") {
      if (lv.contentType === "LOCKUP_CONTENT_TYPE_PLAYLIST" || lv.contentType === "LOCKUP_CONTENT_TYPE_PODCAST") {
        const meta = lv.metadata?.lockupMetadataViewModel ?? {};
        const blob = JSON.stringify(lv.metadata ?? {});
        push({
          id: lv.contentId,
          title: text2(meta.title),
          count: badgeText(lv.contentImage) || void 0,
          thumb: firstUrl(lv.contentImage),
          // '비공개'·'공개' 같은 글자가 보이면 내 것
          mine: /비공개|일부\s*공개|Private|Unlisted/.test(blob) || void 0
        });
      }
      return true;
    }
    for (const key of ["gridPlaylistRenderer", "playlistRenderer"]) {
      const r = o[key];
      if (r && typeof r.playlistId === "string") {
        push({
          id: r.playlistId,
          title: text2(r.title),
          count: text2(r.videoCountShortText) || text2(r.videoCountText) || (r.videoCount ? `${r.videoCount}개` : void 0),
          thumb: biggestThumb(r.thumbnail) ?? firstUrl(r.thumbnails)
        });
        return true;
      }
    }
  });
  return out.filter((p) => p.id !== "LL" && p.id !== "WL");
}
function playlistTitle(data) {
  let t = "";
  walk(data, (o) => {
    if (t) return true;
    const ph = o.playlistHeaderRenderer;
    if (ph) {
      t = text2(ph.title);
      return true;
    }
    const pv = o.pageHeaderViewModel;
    if (pv) {
      t = text2(pv.title?.dynamicTextViewModel ? pv.title.dynamicTextViewModel.text : pv.title);
      return true;
    }
  });
  if (!t) {
    const m = data?.metadata;
    t = String(m?.playlistMetadataRenderer?.title ?? "");
  }
  return t;
}
function avatarFromData(data) {
  let url;
  walk(data, (o) => {
    if (url) return true;
    const t = o.topbarMenuButtonRenderer;
    if (t && t.avatar) {
      url = biggestThumb(t.avatar);
      return true;
    }
  });
  return url;
}
function parseAccountSwitcher(raw) {
  let data;
  try {
    data = JSON.parse(raw.replace(/^\)\]\}'\s*/, ""));
  } catch {
    return null;
  }
  let pick = null;
  let first = null;
  walk(data, (o) => {
    const a2 = o.accountItem;
    if (a2) {
      first ??= a2;
      if (a2.isSelected) pick = a2;
      return true;
    }
  });
  const a = pick ?? first;
  if (!a) return null;
  return {
    name: text2(a.accountName) || void 0,
    handle: text2(a.channelHandle) || void 0,
    avatar: biggestThumb(a.accountPhoto)
  };
}
function playlistPlayUrl(listId, firstVideo) {
  return firstVideo ? `https://www.youtube.com/watch?v=${firstVideo}&list=${encodeURIComponent(listId)}` : `https://www.youtube.com/playlist?list=${encodeURIComponent(listId)}`;
}

// src/shared/innertube.ts
async function innertubeInPage(endpoint, body) {
  const w = window;
  for (let i = 0; i < 60 && !w.ytcfg?.get?.("INNERTUBE_CONTEXT"); i++) await new Promise((r2) => setTimeout(r2, 100));
  const cfg = w.ytcfg;
  if (!cfg) return { ok: false, status: 0, error: "유튜브 페이지가 아직 준비되지 않았어요" };
  if (!cfg.get("LOGGED_IN")) return { ok: false, status: 401, error: "유튜브에 로그인되어 있지 않아요" };
  const jar = {};
  for (const c of document.cookie.split("; ")) {
    const i = c.indexOf("=");
    if (i > 0) jar[c.slice(0, i)] = c.slice(i + 1);
  }
  const sapisid = jar.SAPISID || jar["__Secure-3PAPISID"] || "";
  const origin = location.origin;
  const ts = Math.floor(Date.now() / 1e3);
  const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(`${ts} ${sapisid} ${origin}`));
  const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const headers = {
    "content-type": "application/json",
    authorization: `SAPISIDHASH ${ts}_${hex}`,
    "x-origin": origin,
    "x-goog-authuser": String(cfg.get("SESSION_INDEX") ?? 0),
    "x-youtube-client-name": String(cfg.get("INNERTUBE_CONTEXT_CLIENT_NAME") ?? 1),
    "x-youtube-client-version": String(cfg.get("INNERTUBE_CONTEXT_CLIENT_VERSION") ?? "")
  };
  const page = cfg.get("DELEGATED_SESSION_ID");
  if (page) headers["x-goog-pageid"] = String(page);
  const r = await fetch(`/youtubei/v1/${endpoint}?prettyPrint=false`, {
    method: "POST",
    credentials: "include",
    headers,
    body: JSON.stringify({ context: cfg.get("INNERTUBE_CONTEXT"), ...body })
  });
  let data = null;
  try {
    data = await r.json();
  } catch {
  }
  return { ok: r.ok, status: r.status, data, error: r.ok ? void 0 : data?.error?.message || `유튜브가 거절했어요 (${r.status})` };
}

// src/background.ts
var YT_MATCH = ["https://www.youtube.com/*", "https://music.youtube.com/*"];
chrome.runtime.onInstalled.addListener(() => {
  void applyLaunch();
  buildMenus();
});
chrome.runtime.onStartup.addListener(() => {
  void applyLaunch();
  void chrome.storage.local.set({ islandHidden: false });
});
chrome.storage.onChanged.addListener((ch, area) => {
  if (area === "local" && ch.settings && ch.settings.newValue?.launch !== ch.settings.oldValue?.launch) void applyLaunch();
});
async function applyLaunch() {
  const { launch } = await getSettings();
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: launch === "panel" }).catch(() => {
  });
}
chrome.action.onClicked.addListener((tab) => {
  if (isNewTab(tab.url) && tab.id != null) {
    void chrome.runtime.sendMessage({ type: "newtab-island", tabId: tab.id, mode: "toggle" }).catch(() => {
    });
    return;
  }
  if (!scriptable(tab.url) && tab.windowId != null) {
    void chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {
    });
    return;
  }
  void injectIsland(tab, "toggle");
});
var menuJob = Promise.resolve();
function buildMenus() {
  menuJob = menuJob.then(() => new Promise((done) => buildMenusNow(done)));
}
function buildMenusNow(done) {
  chrome.contextMenus.removeAll(() => {
    const add = (id, title, contexts, extra = {}) => chrome.contextMenus.create({ id, title, contexts, ...extra });
    add("page-island", "섬 열기 (Alt+M)", ["page"]);
    add("link-ytfav", "유튜브 즐겨찾기에 넣기", ["link"], { targetUrlPatterns: ["*://www.youtube.com/watch*", "*://youtu.be/*", "*://www.youtube.com/shorts/*"] });
    add("link-ytplay", "유튜브에서 지금 틀기", ["link"], { targetUrlPatterns: ["*://www.youtube.com/watch*", "*://youtu.be/*"] });
    done();
  });
}
var FRAME_STRIP = () => ["x-frame-options", "content-security-policy", "content-security-policy-report-only", "cross-origin-embedder-policy", "cross-origin-opener-policy", "cross-origin-resource-policy"].map((header) => ({ header, operation: chrome.declarativeNetRequest.HeaderOperation.REMOVE }));
// 섬이 떠 있는 탭 — '요청을 보낸 쪽이 ' 로 알아보는 규칙(7002)이 어떤 크롬에서는 안 걸려서,
// 섬이 있는 탭 번호로도 한 번 더 허용한다 (탭이 닫히면 빠짐)
var frameTabs = /* @__PURE__ */ new Set();
async function syncFrameTabs() {
  const ids = [...frameTabs];
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [7005],
    addRules: ids.length ? [{
      id: 7005,
      priority: 1,
      action: { type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS, responseHeaders: FRAME_STRIP() },
      condition: { requestDomains: frameHosts(), resourceTypes: [chrome.declarativeNetRequest.ResourceType.SUB_FRAME], tabIds: ids }
    }] : []
  }).catch((e) => console.warn("frame tabs", e));
  void ytEmbedRules();
}
// ▶️ 새 탭 유튜브 배경: 확장 페이지에서 띄운 유튜브 '퍼가기(embed)' 창은 크롬이 Referer 를 비워 보내서
// 유튜브가 '오류 153 (플레이어 설정 오류)' 로 막는다 → embed 창을 열 때만 Referer 를 붙인다 (다른 요청엔 안 걸림)
async function ytEmbedRules() {
  const T = chrome.declarativeNetRequest.ResourceType;
  const rule = (id, cond) => ({
    id,
    priority: 1,
    // 크롬 확장 개발자 모임에서 '된다' 고 확인된 값: 확장 ID 를 그대로 Referer 로 (youtube.com 주소를 넣으면 153 이 그대로 남)
    action: { type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS, requestHeaders: [{ header: "referer", operation: chrome.declarativeNetRequest.HeaderOperation.SET, value: chrome.runtime.id }] },
    condition: { requestDomains: ["www.youtube.com", "youtube.com", "www.youtube-nocookie.com"], urlFilter: "/embed/", resourceTypes: [T.SUB_FRAME], ...cond }
  });
  const ids = [...frameTabs];
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [7030, 7031],
    addRules: [rule(7030, { initiatorDomains: [chrome.runtime.id] }), ...ids.length ? [rule(7031, { tabIds: ids })] : []]
  }).catch((e) => console.warn("yt embed rules", e));
}
void ytEmbedRules();
// 바로가기를 누른 그 탭에서 이동 (섬 · 새 탭은 그 탭, 사이드바는 지금 보고 있는 탭)
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m?.type !== "navHere" || typeof m.url !== "string" || !/^https?:\/\//.test(m.url)) return false;
  void (async () => {
    try {
      let id = sender.tab?.id;
      if (id == null || id < 0) id = (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0]?.id;
      if (id == null) return reply({ ok: false });
      await chrome.tabs.update(id, { url: m.url });
      reply({ ok: true });
    } catch {
      reply({ ok: false });
    }
  })();
  return true;
});
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m?.type !== "frameTab") return false;
  const id = sender.tab?.id;
  if (id == null || id < 0 || frameTabs.has(id)) {
    reply({ ok: true });
    return false;
  }
  frameTabs.add(id);
  void syncFrameTabs().then(() => reply({ ok: true }));
  return true;
});
chrome.tabs.onRemoved.addListener((id) => {
  if (frameTabs.delete(id)) void syncFrameTabs();
});
async function allowAiFrames() {
  const AI_FRAME_HOSTS = frameHosts();
  const strip = FRAME_STRIP();
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [7001, 7002, 7006],
    addRules: [
      {
        id: 7001,
        priority: 1,
        action: { type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS, responseHeaders: strip },
        condition: { requestDomains: AI_FRAME_HOSTS, resourceTypes: [chrome.declarativeNetRequest.ResourceType.SUB_FRAME], tabIds: [chrome.tabs.TAB_ID_NONE] }
      },
      {
        id: 7002,
        priority: 1,
        action: { type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS, responseHeaders: strip },
        condition: { requestDomains: AI_FRAME_HOSTS, resourceTypes: [chrome.declarativeNetRequest.ResourceType.SUB_FRAME], initiatorDomains: [chrome.runtime.id] }
      },
      {
        // 사이트의 서비스 워커가 페이지를 대신 받아 오면 위 규칙(SUB_FRAME)이 안 걸린다.
        // → 서비스 워커가 받는 응답에서도 X-Frame-Options 하나만 뗀다 (다른 보안 헤더는 그대로)
        id: 7006,
        priority: 1,
        action: { type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS, responseHeaders: [{ header: "x-frame-options", operation: chrome.declarativeNetRequest.HeaderOperation.REMOVE }] },
        condition: { requestDomains: ["youtube.com", "chzzk.naver.com"], resourceTypes: [chrome.declarativeNetRequest.ResourceType.OTHER, chrome.declarativeNetRequest.ResourceType.XMLHTTPREQUEST], tabIds: [chrome.tabs.TAB_ID_NONE] }
      }
    ]
  }).catch((e) => console.warn("AI frame rules", e));
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [7003],
    addRules: [{
      id: 7003,
      priority: 1,
      action: {
        type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS,
        requestHeaders: [{ header: "origin", operation: chrome.declarativeNetRequest.HeaderOperation.REMOVE }]
      },
      condition: { requestDomains: ["127.0.0.1", "localhost"], urlFilter: "/api/", resourceTypes: [chrome.declarativeNetRequest.ResourceType.XMLHTTPREQUEST, chrome.declarativeNetRequest.ResourceType.OTHER], initiatorDomains: [chrome.runtime.id] }
    }]
  }).catch(() => {
  });
  await syncCustomAiScripts();
}
// 🔎 섬 · 사이드바 안의 유튜브/AI 창이 '연결 거부' 될 때 원인을 남긴다 (보기만 함 — 막거나 바꾸지 않음)
var frameDiag = null;
var frameDiagStop = 0;
function stopFrameLoads() {
  if (!frameDiag) return;
  for (const [ev, fn] of frameDiag) try {
    ev.removeListener(fn);
  } catch {
  }
  frameDiag = null;
}
// 섬이 창을 띄울 때만 잠깐 켜요 (늘 켜 두면 모든 사이트의 구글·유튜브 프레임마다 배경이 깨어나요)
function watchFrameLoads() {
  clearTimeout(frameDiagStop);
  frameDiagStop = setTimeout(stopFrameLoads, 9e4);
  if (frameDiag) return;
  if (!chrome.webRequest?.onHeadersReceived) return;
  frameDiag = [];
  const OURS = `chrome-extension://${chrome.runtime.id}`;
  const filter = { urls: ["*://*.youtube.com/*", "*://*.google.com/*", "*://*.youtube-nocookie.com/*", "*://chatgpt.com/*", "*://claude.ai/*", "*://gemini.google.com/*"], types: ["sub_frame"] };
  let log = [];
  const push = (e) => {
    log = [...log.slice(-9), { ...e, at: Date.now() }];
    void chrome.storage.session.set({ frameDiag: log }).catch(() => {
    });
  };
  const ours = (d) => d.initiator === OURS || (d.initiator ?? "").startsWith("chrome-extension://") || d.tabId === -1;
  try {
    const onHead = (d) => {
      if (!ours(d)) return;
      const hv = (n) => d.responseHeaders?.find((x) => x.name.toLowerCase() === n)?.value ?? "";
      push({ k: "headers", url: d.url.slice(0, 160), status: d.statusCode, xfo: hv("x-frame-options"), fa: (hv("content-security-policy").match(/frame-ancestors[^;]*/) ?? [""])[0], coep: hv("cross-origin-embedder-policy") });
    };
    const onErr = (d) => {
      if (!ours(d)) return;
      push({ k: "error", url: d.url.slice(0, 160), error: d.error });
    };
    const onDone = (d) => {
      if (!ours(d)) return;
      push({ k: "done", url: d.url.slice(0, 160), status: d.statusCode });
    };
    chrome.webRequest.onHeadersReceived.addListener(onHead, filter, ["responseHeaders", "extraHeaders"]);
    chrome.webRequest.onErrorOccurred.addListener(onErr, filter);
    chrome.webRequest.onCompleted.addListener(onDone, filter);
    frameDiag.push([chrome.webRequest.onHeadersReceived, onHead], [chrome.webRequest.onErrorOccurred, onErr], [chrome.webRequest.onCompleted, onDone]);
  } catch (e) {
    console.warn("frame diag", e);
  }
}
chrome.runtime.onMessage.addListener((m) => {
  if (m?.type === "frameDiag-on") watchFrameLoads();
  return false;
});
// 섬 안 창에 깔려 버린 서비스 워커 치우기 (→ 다시 띄우면 열린다). 사이트 로그인·쿠키는 건드리지 않는다.
var FRAME_SW_ORIGINS = ["https://www.youtube.com", "https://music.youtube.com", "https://chatgpt.com", "https://claude.ai", "https://gemini.google.com", "https://chzzk.naver.com"];
async function clearFrameSW() {
  if (!chrome.browsingData?.remove) return false;
  try {
    await chrome.browsingData.remove({ origins: FRAME_SW_ORIGINS }, { serviceWorkers: true });
    return true;
  } catch (e) {
    console.warn("clear sw", e);
    return false;
  }
}
chrome.runtime.onInstalled.addListener(() => void clearFrameSW());
// 지금 버전은 '고정 규칙'(dynamic)을 쓰지 않는다. 예전 버전이 남긴 규칙(허용·차단 등)이 있으면
// 유튜브 창 허용 규칙보다 앞서서 막을 수 있어서 깨끗이 치운다.
async function clearOldDynamicRules() {
  try {
    const old = await chrome.declarativeNetRequest.getDynamicRules();
    if (old.length) await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: old.map((r) => r.id) });
  } catch {
  }
}
void clearOldDynamicRules();
chrome.runtime.onMessage.addListener((m, _s, reply) => {
  if (m?.type !== "clearFrameSW") return false;
  void clearFrameSW().then((ok) => reply({ ok }));
  return true;
});
async function syncYtNoAds() {
  await chrome.scripting.unregisterContentScripts({ ids: ["isle-yt-noads"] }).catch(() => {
  });
  if (!live.ytNoAds) return;
  const reg = () => chrome.scripting.registerContentScripts([{ id: "isle-yt-noads", js: ["yt-noads.js"], matches: ["https://www.youtube.com/*"], allFrames: true, runAt: "document_start", world: "MAIN" }]);
  // 확장 폴더를 막 바꾼 직후에는 파일을 잠깐 못 읽을 때가 있어서 한 번 더
  await reg().catch(() => new Promise((r) => setTimeout(r, 2e3)).then(() => chrome.scripting.unregisterContentScripts({ ids: ["isle-yt-noads"] }).catch(() => {
  })).then(reg)).catch((e) => console.warn("yt noads", e));
}
async function syncNotch(applyToOpenTabs = false) {
  live.notchEverywhere = false;
  // 서비스 워커가 깰 때마다 지웠다 다시 달면, 그 사이에 열린 페이지는 노치를 못 받는다
  if (!applyToOpenTabs && live.notchEverywhere) {
    const had = await chrome.scripting.getRegisteredContentScripts({ ids: ["isle-notch"] }).catch(() => []);
    if (had.length) return;
  }
  await chrome.scripting.unregisterContentScripts({ ids: ["isle-notch"] }).catch(() => {
  });
  if (live.notchEverywhere) {
    await chrome.scripting.registerContentScripts([{
      id: "isle-notch",
      js: ["island-boot.js", "island.js"],
      matches: ["http://*/*", "https://*/*"],
      excludeMatches: ["https://chromewebstore.google.com/*", "https://chrome.google.com/webstore/*"],
      runAt: "document_idle",
      allFrames: false
    }]).catch((e) => console.warn("notch", e));
  }
  if (!applyToOpenTabs) return;
  const tabs = await chrome.tabs.query({}).catch(() => []);
  for (const t of tabs) {
    if (t.id == null || !scriptable(t.url) || t.discarded) continue;
    if (live.notchEverywhere) {
      void chrome.scripting.executeScript({ target: { tabId: t.id }, files: ["island-boot.js", "island.js"] }).catch(() => {
      });
    } else {
      void chrome.scripting.executeScript({ target: { tabId: t.id }, func: () => {
        const w = window;
        document.querySelector("isle-island")?.remove();
        w.__isleIsland = void 0;
        w.__islePinned = false;
      } }).catch(() => {
      });
    }
  }
}
async function syncCustomAiScripts() {
  // AI 사이트에 질문을 넣던 스크립트는 뺐어요 · 예전에 등록된 것만 치운다
  const old = await chrome.scripting.getRegisteredContentScripts().catch(() => []);
  const stale = old.map((x) => x.id).filter((id) => !id.startsWith("isle-"));
  if (stale.length) await chrome.scripting.unregisterContentScripts({ ids: stale }).catch(() => {
  });
}
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const id = String(info.menuItemId);
  if (id === "page-island") return toggleIsland(tab);
  const vid = info.linkUrl ? videoIdOf(info.linkUrl) : null;
  if (vid && id === "link-ytfav") {
    await Favorites.add({ id: vid, title: info.selectionText || "유튜브 영상", channel: "", thumb: thumbOf(vid) });
    notifyPanel();
  }
  if (vid && id === "link-ytplay") await playYouTube({ id: vid, title: "", channel: "" });
});
function videoIdOf(url) {
  const m = url.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "yt-host") return;
  let last = null;
  const fromTab = port.sender?.tab?.id;
  port.onMessage.addListener((m) => {
    last = { ...m, at: Date.now() };
  });
  port.onDisconnect.addListener(() => {
    if (!last?.url || Date.now() - last.at > 4e3) return;
    if (last.back) return void backFromFullscreen(last);
    if (last.playing) void resumeYt(last, last.island ? fromTab : void 0);
  });
});
async function backFromFullscreen(st) {
  const url = withTime(st.url, st.time);
  if (st.back === "panel") {
    const r = await chrome.runtime.sendMessage({ type: "yt-frame-open", url }).catch(() => null);
    if (r?.shown) return;
  }
  await resumeYt(st);
}
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitTabLoaded(tabId) {
  for (let i = 0; i < 50; i++) {
    const t = await chrome.tabs.get(tabId).catch(() => null);
    if (!t) return null;
    if (t.status === "complete") return t;
    await sleep(300);
  }
  return chrome.tabs.get(tabId).catch(() => null);
}
function withTime(url, time) {
  try {
    const u = new URL(url);
    if (time >= 2) u.searchParams.set("t", `${Math.floor(time)}s`);
    return u.toString();
  } catch {
    return url;
  }
}
async function resumeYt(st, fromTab) {
  const url = withTime(st.url, st.time);
  try {
    let t;
    if (fromTab != null) {
      await sleep(400);
      const same = await chrome.tabs.get(fromTab).catch(() => null);
      if (!same) return;
      const loaded = await waitTabLoaded(fromTab);
      if (!loaded) return;
      st.windowId = loaded.windowId;
      if (loaded.active) t = loaded;
    }
    if (st.windowId != null) await chrome.windows.get(st.windowId);
    if (!t) [t] = await chrome.tabs.query(st.windowId != null ? { active: true, windowId: st.windowId } : { active: true, lastFocusedWindow: true });
    await chrome.storage.session.set({ ytResume: { url, at: Date.now() } });
    if (t?.id != null && isNewTab(t.url)) {
      const r = await chrome.runtime.sendMessage({ type: "newtab-island", tabId: t.id, mode: "resume" }).catch(() => null);
      if (r?.ok) return;
    }
    if (await injectIsland(t, "resume")) return;
    await chrome.storage.session.remove("ytResume");
    await chrome.tabs.create({ url, active: false, windowId: st.windowId, index: t ? t.index + 1 : void 0 });
  } catch {
  }
}
chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command === "toggle-island") return toggleIsland(tab);
  if (command === "yt-toggle") return void controlYouTube("toggle");
  if (command === "yt-next") return void controlYouTube("next");
});
async function activeTab() {
  const [t] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  return t;
}
function scriptable(url) {
  return !!url && /^(https?|file):/.test(url) && !/^https:\/\/chromewebstore\.google\.com/.test(url) && !/^https:\/\/chrome\.google\.com\/webstore/.test(url);
}
async function injectIsland(t, mode) {
  return false; // 페이지 위에 섬을 띄우지 않는다
  if (!t?.id || !scriptable(t.url)) return false;
  try {
    await chrome.scripting.executeScript({ target: { tabId: t.id }, func: (m) => {
      window.__isleWant = m;
    }, args: [mode] });
    await chrome.scripting.executeScript({ target: { tabId: t.id }, files: ["island.js"] });
    return true;
  } catch {
    return false;
  }
}
function isNewTab(url) {
  return !!url && (url.startsWith("chrome://newtab") || url.startsWith(chrome.runtime.getURL("newtab.html")));
}
async function toggleIsland(tab) {
  return;
  const t = tab?.id ? tab : await activeTab();
  if (t?.id != null && isNewTab(t.url)) {
    const r = await chrome.runtime.sendMessage({ type: "newtab-island", tabId: t.id, mode: "toggle" }).catch(() => null);
    if (r?.ok) return;
  }
  if (await injectIsland(t, "toggle")) return;
  if (t?.windowId != null) {
    try {
      await chrome.sidePanel.open({ windowId: t.windowId });
    } catch {
    }
  }
}
async function openIslandFrom(view, windowId) {
  const [t] = await chrome.tabs.query(windowId != null ? { active: true, windowId } : { active: true, lastFocusedWindow: true });
  if (t?.id != null && isNewTab(t.url)) {
    await chrome.storage.session.set({ handoff: { view: view ?? "home", at: Date.now() } });
    const r = await chrome.runtime.sendMessage({ type: "newtab-island", tabId: t.id, mode: "open" }).catch(() => null);
    if (r?.ok) return { ok: true };
  }
  if (!t?.id || !scriptable(t.url)) return { ok: false, error: "이 페이지(설정·새 탭 등)에는 섬을 띄울 수 없어요. 보통 웹페이지에서 해 보세요." };
  await chrome.storage.session.set({ handoff: { view: view ?? "home", at: Date.now() } });
  return await injectIsland(t, "open") ? { ok: true } : { ok: false, error: "이 페이지에는 섬을 띄울 수 없어요." };
}
var YT_LABEL = {
  pause: "일시정지",
  play: "재생",
  toggle: "재생/일시정지",
  next: "다음 곡",
  prev: "이전 곡",
  stop: "멈춤",
  fwd: "10초 앞으로",
  back: "10초 뒤로",
  mute: "음소거",
  unmute: "음소거 해제",
  volup: "소리 크게",
  voldown: "소리 작게"
};
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg?.type === "yt-take") return false;
  handle(msg, sender).then(reply, (err) => reply({ error: String(err?.message ?? err) }));
  return true;
});
// ✉️📎 섬에서 쓴 메일: Gmail 쓰기 창을 열고, 고른 파일을 그 창에 붙여 넣는다 (보내기는 사용자가 Gmail 에서 직접)
async function composeWithFiles(url, files) {
  if (typeof url !== "string" || !/^https:\/\/mail\.google\.com\//.test(url)) return { ok: false };
  const tab = await chrome.tabs.create({ url, active: true });
  if (!files.length || tab.id == null) return { ok: true };
  await new Promise((res) => {
    const done = () => {
      chrome.tabs.onUpdated.removeListener(onUp);
      res();
    };
    const onUp = (id, info) => {
      if (id === tab.id && info.status === "complete") done();
    };
    chrome.tabs.onUpdated.addListener(onUp);
    setTimeout(done, 2e4);
  });
  try {
    const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, world: "MAIN", func: gmailAttach, args: [files] });
    return { ok: r?.result !== "fail", how: r?.result };
  } catch (e) {
    return { ok: false, error: String(e?.message ?? e) };
  }
}
/** Gmail 페이지 안에서 돈다: 쓰기 창의 파일 칸(Filedata)에 파일을 넣는다 · 안 되면 본문에 끌어다 놓기 */
async function gmailAttach(files) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const list = files.map((f) => {
    const bin = atob(f.b64);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new File([u], f.name, { type: f.type || "application/octet-stream" });
  });
  const pack = () => {
    const dt = new DataTransfer();
    list.forEach((f) => dt.items.add(f));
    return dt;
  };
  for (let t = 0; t < 60; t++) {
    const inp = [...document.querySelectorAll('input[type="file"][name="Filedata"]')].pop();
    const editor = document.querySelector('div[role="textbox"][contenteditable="true"]');
    if (inp && editor) {
      inp.files = pack().files;
      inp.dispatchEvent(new Event("change", { bubbles: true }));
      return "input";
    }
    if (editor && t > 16) {
      for (const type of ["dragenter", "dragover", "drop"]) editor.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: pack() }));
      return "drop";
    }
    await sleep(500);
  }
  return "fail";
}
async function handle(msg, sender) {
  switch (msg.type) {
    case "yt":
      return controlYouTube(msg.action);
     case "ytState":
      {
        // 여러 화면(새 탭 · 섬 · 패널)이 동시에 물어도 0.8초 안에는 한 번만 조회
        const now = Date.now();
        if (!ytStateMemo || now - ytStateMemo.at > 800) ytStateMemo = {
          at: now,
          p: youTubeState()
        };
        return ytStateMemo.p;
      }

     case "ytSeek":
      {
        // 새 탭 음악 모드: 눌러 둔 가사 줄 / 진행 막대 위치로 이동
        const st = await youTubeState();
        if (st?.tabId === -1) {
          const fr = await chrome.runtime.sendMessage({ type: "yt-frame-seek", time: Number(msg.time) || 0 }).catch(() => null);
          return { ok: !!fr?.ok };
        }
        if (!st || st.tabId == null || st.tabId < 0) return {
          ok: false
        };
        const r = await tellTab(st.tabId, {
          type: "yt-seek",
          time: Number(msg.time) || 0
        });
        return {
          ok: !!r?.ok
        };
      }

     case "ytLyrics":
      {
        // 유튜브 자막을 가사로 (영상마다 한 번만 받아 와요)
        const key = `${msg.id}|${msg.lang ?? ""}`;
        if (lyricsCache.has(key)) return lyricsCache.get(key);
        // 1순위: 유튜브 화면에 뜨는 그 자막 (재생 중인 탭/섬 안에서 받음)
        let res = null;
        let tabDbg = "";
        const yst = await youTubeState();
        const tid = Number(msg.tabId) > 0 ? Number(msg.tabId) : (yst?.tabId > 0 ? yst.tabId : 0);
        if (!tid && yst?.tabId === -1) {
          // 영상이 섬/사이드패널 안의 프레임에서 재생 중
          const r = await chrome.runtime.sendMessage({ type: "yt-frame-lyrics", id: msg.id, lang: msg.lang || "" }).catch(() => null);
          if (r?.ok) res = r; else tabDbg = r?.dbg || "섬 화면에서 응답 없음";
        } else if (tid) {
          const r = await tellTab(tid, { type: "yt-lyrics", id: msg.id, lang: msg.lang || "" });
          if (r?.ok) res = r; else tabDbg = r ? r.dbg : "탭에서 응답 없음 (유튜브 탭을 새로고침해 주세요)";
        } else tabDbg = "유튜브 탭을 찾지 못함";
        // 2순위: 가사 DB(LRCLIB) — 유튜브 자막을 못 받았을 때만 (원곡 가사라 자막과 언어가 다를 수 있음)
        if (!res) {
          const lr = await loadLrclib({ title: msg.title, channel: msg.channel, duration: msg.duration }).catch(() => null);
          if (lr?.ok) res = { ...lr, dbg: (tabDbg ? tabDbg + " › " : "") + "가사 DB 사용" };
        }
        // 2순위: 영상 페이지의 자막 목록에서 직접 받기
        const page = res ?? await loadLyrics(String(msg.id ?? ""), msg.lang || undefined).catch(() => ({
          ok: false,
          reason: "error",
          tracks: [],
          lines: []
        }));
        res = res ? page : (tabDbg ? { ...page, dbg: tabDbg } : page);
        if (res.ok) {
          lyricsCache.set(key, res);
          if (lyricsCache.size > 12) lyricsCache.delete(lyricsCache.keys().next().value);
        }
        return res;
      }
    case "ytFullscreen": {
      const u = chrome.runtime.getURL(`player.html?u=${encodeURIComponent(msg.url)}&back=${msg.back}&w=${msg.windowId ?? ""}`);
      const w = await chrome.windows.create({ url: u, type: "popup", state: "fullscreen" }).catch(() => chrome.windows.create({ url: u, type: "popup" })).catch(() => null);
      if (w?.id != null && w.state !== "fullscreen") await chrome.windows.update(w.id, { state: "fullscreen" }).catch(() => {
      });
      return { ok: !!w };
    }
    case "ytPlay":
      if (msg.ids?.length) return playQueue(msg.ids);
      if (msg.video) return playYouTube(msg.video);
      return null;
    case "ytSearch":
      return searchYouTube(msg.query);
    case "ytFavCurrent": {
      const s = await youTubeState();
      if (!s) return { ok: false };
      await Favorites.add({ id: s.id, title: s.title, channel: s.channel }, msg.folder);
      return { ok: true, title: s.title };
    }
    case "tabs":
      return tidyTabs(msg.action);
    case "mine":
      return searchMine(msg.query);
    case "openUrl":
      return chrome.tabs.create({ url: msg.url, active: msg.active ?? true });
    case "yt-history":
      await History.add(msg.video);
      notifyPanel();
      return null;
    case "yt-changed":
      notifyPanel();
      return null;
    case "ytAccount":
      return ytAccountStatus(msg.fresh);
    case "ytList":
      return ytList(msg.kind, msg.id, msg.fresh);
    case "ytEdit":
      return ytEdit(msg.edit);
    case "ytOpen":
      await openInYouTubeTab(msg.url);
      return null;
    case "island-open":
      return openIslandFrom(msg.view, msg.windowId);
    case "feed-refresh":
      return runFeed(!!msg.force);
    case "mail-refresh":
      return mailFeed().catch((e) => ({ ok: false, error: String(e?.message ?? e) }));
    case "mail-compose":
      return composeWithFiles(msg.url, msg.files ?? []);
    case "focusTab":
      if (msg.tabId != null) {
        const t = await chrome.tabs.update(msg.tabId, { active: true });
        if (t?.windowId != null) await chrome.windows.update(t.windowId, { focused: true });
      }
      return null;
    default:
      return null;
  }
}
function notifyPanel() {
  chrome.runtime.sendMessage({ type: "refresh" }).catch(() => {
  });
}
async function execute(intent, fromTab) {
  switch (intent.kind) {
    case "help":
      return { text: HELP, state: "idle" };
    case "search":
      return { text: "그건 검색창에서 찾아 주세요", state: "idle" };
    case "open":
      await chrome.tabs.create({ url: intent.url });
      return { text: `${intent.name} 열었어요.`, state: "finished" };
    case "ytplay": {
      const list = await searchYouTube(intent.query, 8);
      if (!list.length) return { text: `유튜브에서 '${intent.query}' 를 못 찾았어요.`, state: "error" };
      await playYouTube(list[0]);
      return { text: `♪ ${list[0].title}`, state: "finished", tab: "youtube" };
    }
    case "yt": {
      const ok = await controlYouTube(intent.action);
      return ok ? { text: `${YT_LABEL[intent.action]} 했어요.`, state: "finished" } : { text: "열려 있는 유튜브가 없어요. '○○ 틀어줘' 라고 해 보세요.", state: "question" };
    }
    case "ytfav": {
      const s = await youTubeState();
      if (!s) return { text: "지금 나오는 유튜브가 없어요.", state: "question" };
      await Favorites.add({ id: s.id, title: s.title, channel: s.channel });
      notifyPanel();
      return { text: `즐겨찾기에 넣었어요 ♥ ${s.title}`, state: "finished" };
    }
    case "ai": {
      const ai = intent.ai ?? (await getSettings()).ai;
      const where = await askAI(ai, intent.prompt, intent.page, fromTab);
      const at = where === "app" ? "앱의 ✨ AI 화면에" : where === "panel" ? "사이드바 ✨ AI 화면에" : "새 탭에";
      return { text: `${aiDef(ai).name} 에게 물어봤어요. 답은 ${at} 나와요.`, state: "finished" };
    }
    case "translatePage":
      await translatePage(fromTab);
      return { text: "구글 번역으로 이 페이지를 열었어요.", state: "finished" };
    case "tabs":
      return tidyTabs(intent.action);
    case "downloads":
      return downloadsIntent(intent.action);
    case "mine": {
      const items = await searchMine(intent.query);
      return {
        text: items.length ? `'${intent.query}' — 내 기록·북마크에서 ${items.length}개 찾았어요.` : `'${intent.query}' 는 기록·북마크에 없어요.`,
        state: items.length ? "finished" : "question",
        items: items.slice(0, 8)
      };
    }
    case "panel":
      if (intent.tab === "tools") return { text: "탭 묶기는 뺐어요. 똑같은 탭을 닫으려면 '중복 탭 닫아줘' 라고 해 주세요.", state: "idle" };
      return { text: "", state: "idle", tab: intent.tab };
    case "ytacct":
      return ytAcctIntent(intent.action, intent.name);
  }
}
async function translatePage(tab) {
  const t = tab?.url ? tab : await activeTab();
  if (!t?.url || !/^https?:/.test(t.url)) return;
  const u = new URL(t.url);
  const host = u.hostname.replace(/-/g, "--").replace(/\./g, "-");
  const sep = u.search ? "&" : "?";
  const url = `https://${host}.translate.goog${u.pathname}${u.search}${sep}_x_tr_sl=auto&_x_tr_tl=ko&_x_tr_hl=ko`;
  await chrome.tabs.create({ url, index: (t.index ?? 0) + 1 });
}
async function readPage(tab) {
  const t = tab?.id && tab.url && !tab.url.startsWith("chrome-extension:") ? tab : await activeTab();
  if (!t?.id || !scriptable(t.url)) return null;
  try {
    const [r] = await chrome.scripting.executeScript({
      target: { tabId: t.id },
      func: () => {
        const pick = document.querySelector("article, main, [role=main]");
        const raw = (pick && pick.innerText.length > 400 ? pick : document.body)?.innerText ?? "";
        return {
          title: document.title,
          url: location.href,
          selection: String(getSelection() ?? "").trim(),
          text: raw.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, 14e3)
        };
      }
    });
    return r?.result ?? null;
  } catch {
    return null;
  }
}
function pagePrompt(kind, page, extra) {
  const body = `제목: ${page.title}
주소: ${page.url}

본문:
${page.text}`;
  if (kind === "summary") return `다음 웹페이지를 한국어로 요약해 줘. 맨 위에 한 줄 요약, 그 아래 핵심을 5개 이내 글머리표로.

${body}`;
  if (kind === "explain") return `다음 웹페이지 내용을 중학생도 알 수 있게 한국어로 쉽게 설명해 줘.

${body}`;
  if (kind === "translate") return `다음 웹페이지 본문을 자연스러운 한국어로 번역해 줘.

${body}`;
  const sel = page.selection ? `

내가 고른 부분:
${page.selection}` : "";
  return `${extra}

(참고 — 지금 보고 있는 페이지)${sel}
${body}`;
}
async function askAI(ai, prompt, page, fromTab) {
  const s = await getSettings();
  const def = aiDef(ai ?? s.ai);
  let text3 = prompt.trim();
  if (page) {
    const p = await readPage(fromTab);
    if (!p) {
      text3 = text3 || "이 페이지를 요약해 줘";
    } else {
      text3 = pagePrompt(page, p, text3);
    }
  }
  if (s.aiWhere === "panel") {
    const shown = await chrome.runtime.sendMessage({ type: "ai-open", ai: def.id, prompt: text3, send: s.aiSend }).catch(() => null);
    if (shown?.shown) return "panel";
    await chrome.storage.session.set({ aiAsk: { ai: def.id, prompt: text3, send: s.aiSend, at: Date.now() } });
    const t = fromTab ?? await activeTab();
    let opened = false;
    if (t?.windowId != null) opened = await chrome.sidePanel.open({ windowId: t.windowId }).then(() => true, () => false);
    await new Promise((r) => setTimeout(r, 1200));
    const left = (await chrome.storage.session.get("aiAsk")).aiAsk;
    if (!left) return "panel";
    if (opened) return "panel";
    await chrome.storage.session.remove("aiAsk");
  }
  if (!text3) {
    await chrome.tabs.create({ url: def.home });
    return "tab";
  }
  if (def.url && text3.length < 1500) {
    await chrome.tabs.create({ url: def.url.replace("{q}", encodeURIComponent(text3)) });
    return "tab";
  }
  const tab = await chrome.tabs.create({ url: def.home });
  if (tab.id != null) {
    await chrome.storage.session.set({ [`pending:${tab.id}`]: { text: text3, send: s.aiSend, at: Date.now() } });
  }
  return "tab";
}
async function takePending(tabId) {
  if (tabId == null) return null;
  const key = `pending:${tabId}`;
  const r = await chrome.storage.session.get(key);
  const p = r[key];
  if (!p || Date.now() - p.at > 5 * 6e4) return null;
  await chrome.storage.session.remove(key);
  return p;
}
async function youTubeTabs() {
  const tabs = await chrome.tabs.query({ url: YT_MATCH });
  return tabs.sort((a, b) => Number(!!b.audible) - Number(!!a.audible) || Number(/watch|shorts/.test(b.url ?? "")) - Number(/watch|shorts/.test(a.url ?? "")) || (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0));
}
async function tellTab(tabId, msg) {
  try {
    return await chrome.tabs.sendMessage(tabId, msg);
  } catch {
    try {
      await chrome.scripting.executeScript({ target: { tabId }, files: ["content-youtube.js"] });
      return await chrome.tabs.sendMessage(tabId, msg);
    } catch {
      return null;
    }
  }
}
// 음악 탭(보이지 않는 재생 탭)이 있으면 늘 그 탭이 우선
async function pickYt(needWatch) {
  const tabs = await youTubeTabs(), found = [];
  for (const t of tabs) {
    if (t.id == null) continue;
    if (needWatch && !/watch|shorts/.test(t.url ?? "")) continue;
    const s = await tellTab(t.id, { type: "yt-get" });
    if (s && s.id) found.push({ t, s });
  }
  return found.find((x) => x.s.music) ?? found[0] ?? null;
}
async function youTubeState() {
  const p = await pickYt(false);
  if (p) return { ...p.s, tabId: p.t.id };
  const f = await chrome.runtime.sendMessage({ type: "yt-frame-state" }).catch(() => null);
  if (f?.id) return { ...f, tabId: -1 };
  return null;
}
async function controlYouTube(action) {
  const p = await pickYt(true);
  const t = p?.t ?? (await youTubeTabs())[0];
  if (!t?.id) {
    const r2 = await chrome.runtime.sendMessage({ type: "yt-frame-cmd", action }).catch(() => null);
    return !!r2?.ok;
  }
  const r = await tellTab(t.id, { type: "yt-cmd", action });
  notifyPanel();
  return !!r?.ok;
}
async function openInYouTubeTab(url) {
  const s = await getSettings();
  if (s.ytWhere === "panel") {
    const shown = await chrome.runtime.sendMessage({ type: "yt-frame-open", url }).catch(() => null);
    if (shown?.shown) return;
    await chrome.storage.session.set({ ytAsk: { url, at: Date.now() } });
    const at = await activeTab();
    const opened = at?.windowId != null && await chrome.sidePanel.open({ windowId: at.windowId }).then(() => true, () => false);
    if (opened) return;
    await chrome.storage.session.remove("ytAsk");
  }
  const tabs = await youTubeTabs();
  const t = tabs.find((x) => /watch|shorts/.test(x.url ?? "")) ?? tabs[0];
  if (t?.id) {
    await chrome.tabs.update(t.id, { url, active: s.ytFocus || void 0 });
    if (s.ytFocus && t.windowId != null) await chrome.windows.update(t.windowId, { focused: true });
  } else {
    await chrome.tabs.create({ url, active: true });
  }
}
async function playYouTube(v) {
  await openInYouTubeTab(watchUrl(v.id));
  if (v.title) await History.add(v);
  notifyPanel();
}
async function playQueue(ids) {
  await openInYouTubeTab(queueUrl(ids));
}
async function tidyTabs(action) {
  const win = await chrome.windows.getLastFocused({ windowTypes: ["normal"] });
  const tabs = await chrome.tabs.query({ windowId: win.id, pinned: false });
  if (action === "dedupe") {
    const seen = /* @__PURE__ */ new Map();
    const close = [];
    for (const t of tabs) {
      if (!t.url || t.id == null) continue;
      const key = t.url.replace(/#.*$/, "");
      const prev = seen.get(key);
      if (!prev) seen.set(key, t);
      else close.push(t.active ? prev.id : t.id);
      if (prev && t.active) seen.set(key, t);
    }
    if (close.length) await chrome.tabs.remove(close);
    return { text: close.length ? `똑같은 탭 ${close.length}개를 닫았어요.` : "똑같은 탭이 없어요.", state: "finished" };
  }
  return { text: "", state: "idle" };
}
async function searchMine(query) {
  const [bm, hist] = await Promise.all([
    chrome.bookmarks.search(query).catch(() => []),
    chrome.history.search({ text: query, startTime: Date.now() - 365 * 864e5, maxResults: 40 }).catch(() => [])
  ]);
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const b of bm) {
    if (!b.url || seen.has(b.url)) continue;
    seen.add(b.url);
    out.push({ title: b.title || b.url, url: b.url, sub: `★ 북마크 · ${hostOf(b.url)}` });
  }
  for (const h of hist) {
    if (!h.url || seen.has(h.url)) continue;
    seen.add(h.url);
    const when = h.lastVisitTime ? new Date(h.lastVisitTime).toLocaleDateString("ko-KR") : "";
    out.push({ title: h.title || h.url, url: h.url, sub: `기록 · ${hostOf(h.url)} · ${when}` });
  }
  return out.slice(0, 40);
}
async function downloadsIntent(action) {
  if (action === "folder") {
    chrome.downloads.showDefaultFolder();
    return { text: "다운로드 폴더를 열었어요.", state: "finished" };
  }
  if (action === "latest") {
    const [d] = await chrome.downloads.search({ orderBy: ["-startTime"], limit: 1, state: "complete", exists: true });
    if (!d) return { text: "받은 파일이 없어요.", state: "question" };
    try {
      await chrome.downloads.open(d.id);
    } catch {
      chrome.downloads.show(d.id);
    }
    const name = d.filename.split(/[\\/]/).pop();
    return { text: `${name} 열었어요.`, state: "finished" };
  }
  return { text: "다운로드 목록은 사이드 패널 ⬇ 탭에 있어요.", state: "idle", tab: "downloads" };
}
void ((item, suggest) => {
  void getSettings().then((s) => {
    const already = /[\\/]/.test(item.filename);
    const path = already ? null : sortedPath(item.filename, {
      mode: s.sortMode,
      mime: item.mime,
      url: item.finalUrl || item.url,
      referrer: item.referrer,
      root: s.sortRoot,
      english: s.sortEnglish
    });
    if (path) suggest({ filename: path, conflictAction: "uniquify" });
    else suggest();
  });
  return true;
});
chrome.downloads.onChanged.addListener((d) => {
  if (d.state?.current === "complete" || d.filename) notifyPanel();
  if (d.state?.current === "complete") void dlNotify(d.id, true);
  else if (d.state?.current === "interrupted" && d.error?.current !== "USER_CANCELED") void dlNotify(d.id, false);
});
// ⬇ 다운로드 알림 (자동 정리는 뺐고, 다 받으면 알림만)
var DL = "dl:";
async function dlNotify(id, ok) {
  const [it] = await chrome.downloads.search({ id }).catch(() => []);
  if (!it) return;
  const parts = (it.filename || "").split(/[\\/]/);
  const name = parts.pop() || "파일";
  const folder = parts.slice(-1)[0] || "다운로드";
  chrome.notifications.create(DL + id, {
    type: "basic",
    iconUrl: "icons/icon128.png",
    title: ok ? "⬇ 다 받았어요" : "⚠ 못 받았어요",
    message: name,
    contextMessage: ok ? `📁 ${folder}` : "다시 받아 보세요",
    buttons: ok ? [{ title: "열기" }, { title: "폴더에서 보기" }] : [],
    priority: 0
  }, () => void chrome.runtime.lastError);
}
function dlAct(nid, how) {
  if (!nid.startsWith(DL)) return;
  const id = Number(nid.slice(DL.length));
  chrome.notifications.clear(nid);
  if (how === "show") return chrome.downloads.show(id);
  try {
    chrome.downloads.open(id);
  } catch {
    chrome.downloads.show(id);
  }
}
chrome.notifications.onClicked.addListener((nid) => dlAct(nid, "open"));
chrome.notifications.onButtonClicked.addListener((nid, i) => dlAct(nid, i === 1 ? "show" : "open"));
var ytCache = /* @__PURE__ */ new Map();
var YT_CACHE_MS = 2 * 6e4;
function cached(key, fresh, make) {
  const hit = ytCache.get(key);
  if (!fresh && hit && Date.now() - hit.at < YT_CACHE_MS) return Promise.resolve(hit.value);
  return make().then((value) => {
    ytCache.set(key, { at: Date.now(), value });
    return value;
  });
}
async function ytHtml(path) {
  const url = `https://www.youtube.com${path}${path.includes("?") ? "&" : "?"}hl=ko&gl=KR`;
  let html = "";
  try {
    const r = await fetch(url, { credentials: "include" });
    html = await r.text();
    if (loggedInFromHtml(html)) return html;
  } catch {
  }
  const tab = (await chrome.tabs.query({ url: "https://www.youtube.com/*" }))[0];
  if (tab?.id != null) {
    try {
      const [r] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (u) => fetch(u, { credentials: "include" }).then((x) => x.text()),
        args: [url]
      });
      if (typeof r?.result === "string") return r.result;
    } catch {
    }
  }
  return html;
}
async function ytAccountStatus(fresh = false) {
  return cached("status", fresh, async () => {
    const html = await ytHtml("/feed/playlists");
    if (!loggedInFromHtml(html)) return { loggedIn: false };
    const data = extractInitialData(html);
    ytCache.set("list:playlists:", { at: Date.now(), value: { title: LIST_TITLE.playlists, playlists: parsePlaylists(data), loggedIn: true } });
    const acc = { loggedIn: true, avatar: avatarFromData(data) };
    try {
      const r = await fetch("https://www.youtube.com/getAccountSwitcherEndpoint", { credentials: "include" });
      const info = parseAccountSwitcher(await r.text());
      if (info) Object.assign(acc, Object.fromEntries(Object.entries(info).filter(([, v]) => v)));
    } catch {
    }
    return acc;
  });
}
async function ytList(kind, id, fresh = false) {
  return cached(`list:${kind}:${id ?? ""}`, fresh, async () => {
    const html = await ytHtml(listPath(kind, id));
    if (!loggedInFromHtml(html)) return { loggedIn: false, title: LIST_TITLE[kind] };
    const data = extractInitialData(html);
    if (kind === "playlists") return { loggedIn: true, title: LIST_TITLE.playlists, playlists: parsePlaylists(data) };
    return { loggedIn: true, title: kind === "playlist" ? playlistTitle(data) || LIST_TITLE.playlist : LIST_TITLE[kind], videos: parseVideos(data) };
  });
}
async function waitLoaded(tabId, ms = 15e3) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const t = await chrome.tabs.get(tabId).catch(() => null);
    if (!t) return;
    if (t.status === "complete") return;
    await new Promise((r) => setTimeout(r, 300));
  }
}
async function innertube(endpoint, body) {
  let tab = (await chrome.tabs.query({ url: "https://www.youtube.com/*" })).sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))[0];
  let made = false;
  if (!tab?.id) {
    tab = await chrome.tabs.create({ url: "https://www.youtube.com/feed/library", active: false });
    made = true;
    await waitLoaded(tab.id);
  }
  try {
    const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, world: "MAIN", func: innertubeInPage, args: [endpoint, body] });
    return r?.result ?? { ok: false, error: "유튜브 탭에서 답이 없어요" };
  } catch (err) {
    return { ok: false, error: String(err.message ?? err) };
  } finally {
    if (made && tab.id != null) void chrome.tabs.remove(tab.id).catch(() => {
    });
  }
}
async function ytEdit(e) {
  const edit = (playlistId, actions) => innertube("browse/edit_playlist", { playlistId, actions });
  let r;
  let text3 = "";
  switch (e.action) {
    case "like":
      r = await innertube("like/like", { target: { videoId: e.videoId } });
      text3 = "좋아요 눌렀어요 👍";
      break;
    case "unlike":
      r = await innertube("like/removelike", { target: { videoId: e.videoId } });
      text3 = "좋아요를 취소했어요";
      break;
    case "addLater":
      r = await edit("WL", [{ action: "ACTION_ADD_VIDEO", addedVideoId: e.videoId }]);
      text3 = "나중에 볼 동영상에 넣었어요";
      break;
    case "removeLater":
      r = await edit("WL", [{ action: "ACTION_REMOVE_VIDEO_BY_VIDEO_ID", removedVideoId: e.videoId }]);
      text3 = "나중에 볼 동영상에서 뺐어요";
      break;
    case "addTo":
      r = await edit(e.playlistId, [{ action: "ACTION_ADD_VIDEO", addedVideoId: e.videoId }]);
      text3 = "재생목록에 넣었어요";
      break;
    case "removeFrom":
      r = await edit(e.playlistId, [e.setVideoId ? { action: "ACTION_REMOVE_VIDEO", setVideoId: e.setVideoId } : { action: "ACTION_REMOVE_VIDEO_BY_VIDEO_ID", removedVideoId: e.videoId }]);
      text3 = "재생목록에서 뺐어요";
      break;
    case "create":
      r = await innertube("playlist/create", { title: e.title, privacyStatus: "PRIVATE", ...e.videoId ? { videoIds: [e.videoId] } : {} });
      text3 = `'${e.title}' 재생목록을 만들었어요 (비공개)`;
      break;
    case "deletePlaylist":
      r = await innertube("playlist/delete", { playlistId: e.playlistId });
      text3 = "재생목록을 지웠어요";
      break;
  }
  const status = r.data?.status;
  if (r.ok && status && status !== "STATUS_SUCCEEDED") r = { ok: false, error: `유튜브가 거절했어요 (${status})` };
  if (r.ok) {
    for (const k of [...ytCache.keys()]) if (k.startsWith("list:")) ytCache.delete(k);
    notifyPanel();
  }
  return r.ok ? { ok: true, text: text3 } : { ok: false, error: r.error ?? "실패했어요" };
}
async function ytAcctIntent(action, name) {
  const acc = await ytAccountStatus();
  if (!acc.loggedIn) return { text: "유튜브 계정이 연결되어 있지 않아요. 섬 브라우저에서 유튜브에 로그인하면 바로 연결돼요.", state: "question", tab: "youtube" };
  if (action === "show") return { text: "유튜브 ▶ 탭의 '내 계정' 에서 볼 수 있어요.", state: "idle", tab: "youtube" };
  if (action === "like" || action === "addLater") {
    const s = await youTubeState();
    if (!s) return { text: "지금 나오는 유튜브가 없어요.", state: "question" };
    const r = await ytEdit({ action, videoId: s.id });
    return r.ok ? { text: `${r.text} · ${s.title}`, state: "finished" } : { text: r.error ?? "실패했어요", state: "error" };
  }
  if (action === "playLiked" || action === "playLater") {
    const list = await ytList(action === "playLiked" ? "liked" : "later");
    const first = list.videos?.[0];
    if (!first) return { text: `${list.title}이 비어 있어요.`, state: "question" };
    await openInYouTubeTab(playlistPlayUrl(action === "playLiked" ? "LL" : "WL", first.id));
    return { text: `▶ ${list.title} (${list.videos.length}개) 틀었어요.`, state: "finished", tab: "youtube" };
  }
  const all = (await ytList("playlists")).playlists ?? [];
  const want = (name ?? "").replace(/\s+/g, "").toLowerCase();
  const pick = all.find((p) => p.title.replace(/\s+/g, "").toLowerCase() === want) ?? all.find((p) => p.title.replace(/\s+/g, "").toLowerCase().includes(want));
  if (!pick) return { text: `'${name}' 재생목록을 못 찾았어요. 내 재생목록: ${all.slice(0, 6).map((p) => p.title).join(", ") || "없음"}`, state: "question", tab: "youtube" };
  const vids = (await ytList("playlist", pick.id)).videos ?? [];
  await openInYouTubeTab(playlistPlayUrl(pick.id, vids[0]?.id));
  return { text: `▶ ${pick.title} 틀었어요.`, state: "finished", tab: "youtube" };
}
var live = DEFAULT_SETTINGS;
void getSettings().then((v) => {
  live = v;
  setCustomAis(v.customAis);
  void allowAiFrames();
  void syncYtNoAds();
  void syncNotch(true);
  buildMenus();
});
chrome.runtime.onInstalled.addListener(() => {
  void getSettings().then((v) => {
    live = v;
    return syncNotch(true);
  });
});
chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== "local" || !ch.settings) return;
  const before = JSON.stringify([live.aiList, live.customAis]);
  const adsBefore = live.ytNoAds;
  const notchBefore = live.notchEverywhere;
  live = { ...DEFAULT_SETTINGS, ...ch.settings.newValue ?? {} };
  if (live.ytNoAds !== adsBefore) void syncYtNoAds();
  if (live.notchEverywhere !== notchBefore) void syncNotch(true);
  setCustomAis(live.customAis);
  if (JSON.stringify([live.aiList, live.customAis]) !== before) {
    buildMenus();
    void allowAiFrames();
  }
});
var REM = "rem:";
async function syncReminders() {
  const { reminders = [] } = await chrome.storage.local.get("reminders");
  const alarms = await chrome.alarms.getAll();
  const want = new Set(reminders.map((r) => REM + r.id));
  for (const a of alarms) if (a.name.startsWith(REM) && !want.has(a.name)) await chrome.alarms.clear(a.name);
  const have = new Set(alarms.map((a) => a.name));
  for (const r of reminders) {
    if (have.has(REM + r.id)) continue;
    await chrome.alarms.create(REM + r.id, { when: Math.max(r.at, Date.now() + 300) });
  }
}
async function ringReminder(id) {
  const { reminders = [], ringing = [] } = await chrome.storage.local.get(["reminders", "ringing"]);
  const it = reminders.find((r) => r.id === id);
  if (!it) return;
  await chrome.storage.local.set({ reminders: reminders.filter((r) => r.id !== id), ringing: [...ringing.filter((r) => r.id !== id), { ...it, rang: Date.now() }] });
  const win = await chrome.windows.getLastFocused().catch(() => null);
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }).catch(() => []);
  let notch = false;
  if (tab?.id != null) notch = await chrome.tabs.sendMessage(tab.id, { type: "isle-ping" }).then((r) => r === "notch", () => false);
  if (!notch && tab?.id != null && isNewTab(tab.url)) notch = true;
  if (!notch || !win?.focused) {
    chrome.notifications.create(REM + it.id, {
      type: "basic",
      iconUrl: "icons/icon128.png",
      title: "⏰ 섬 알림",
      message: it.text,
      priority: 2,
      requireInteraction: true,
      buttons: [{ title: "확인" }, { title: "5분 뒤에 다시" }]
    }, () => void chrome.runtime.lastError);
  }
}
async function ackFromNotification(nid, snooze) {
  if (!nid.startsWith(REM)) return;
  const id = nid.slice(REM.length);
  const { ringing = [], reminders = [] } = await chrome.storage.local.get(["ringing", "reminders"]);
  const it = ringing.find((r) => r.id === id);
  const next = snooze && it ? [...reminders, { ...it, id: `${it.id}z${Date.now().toString(36)}`, at: Date.now() + 5 * 6e4, rang: void 0, first: it.first ?? it.at, snoozed: (it.snoozed ?? 0) + 1 }] : reminders;
  await chrome.storage.local.set({ ringing: ringing.filter((r) => r.id !== id), reminders: next });
  chrome.notifications.clear(nid);
}
chrome.alarms.onAlarm.addListener((a) => {
  if (a.name.startsWith(REM)) void ringReminder(a.name.slice(REM.length));
});
chrome.notifications.onButtonClicked.addListener((nid, i) => void ackFromNotification(nid, i === 1));
chrome.notifications.onClicked.addListener((nid) => void ackFromNotification(nid, false));
chrome.notifications.onClosed.addListener((nid, byUser) => {
  if (byUser) void ackFromNotification(nid, false);
});
chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== "local") return;
  if (ch.reminders) void syncReminders();
  if (ch.ringing) {
    const now = new Set((ch.ringing.newValue ?? []).map((r) => r.id));
    for (const r of ch.ringing.oldValue ?? []) if (!now.has(r.id)) chrome.notifications.clear(REM + r.id);
  }
});
chrome.runtime.onStartup.addListener(() => void syncReminders());
chrome.runtime.onInstalled.addListener(() => void syncReminders());
// src/feed.ts — 🔔 유튜브 · 치지직 알림을 받아서 storage(feedYT · feedChzzk)에 둔다. 크롬에 로그인된 계정 그대로 · API 키 없음
// · 유튜브: 유튜브 웹이 종 모양 알림을 받을 때 쓰는 그 요청(InnerTube)을 그대로
// · X: 로그인된 X 알림 화면을 숨은 창(offscreen)에 띄워서, X 가 스스로 받아 오는 알림을 옆에서 읽기만 한다.
//   숨은 창에서는 '읽음 처리' 같은 쓰기 요청(POST)을 전부 막아서, 폰의 X 알림 표시는 그대로 남는다.
var FEED_ALARM = "isle-feed";
var FEED_KEEP = 50;
var FEED_MAX_AGE = 14 * 864e5;
var lastFeedRun = 0;
async function scheduleFeed() {
  const s = await getSettings();
  const every = Math.max(1, Number(s.feedEvery) || 5);
  const on = s.ytFeed !== false || s.mailFeed !== false || s.chzzkFeed !== false;
  const cur = await chrome.alarms.get(FEED_ALARM).catch(() => null);
  if (!on) {
    if (cur) await chrome.alarms.clear(FEED_ALARM);
    return;
  }
  if (!cur || cur.periodInMinutes !== every) await chrome.alarms.create(FEED_ALARM, { delayInMinutes: 0.2, periodInMinutes: every });
}
async function runFeed(force = false) {
  if (!force && Date.now() - lastFeedRun < 6e4) return { ok: true, skipped: true };
  lastFeedRun = Date.now();
  const s = await getSettings();
  const jobs = [];
  if (s.ytFeed !== false) jobs.push(ytFeed().catch((e) => console.warn("yt feed", e)));
  if (s.mailFeed !== false) jobs.push(mailFeed().catch((e) => console.warn("mail feed", e)));
  if (s.chzzkFeed !== false) jobs.push(chzzkFeed().catch((e) => console.warn("chzzk feed", e)));
  await Promise.all(jobs);
  return { ok: true };
}
/** 새로 받은 것과 전에 받은 것을 합친다 · 처음 본 시각(got)은 그대로 둔다 */
function mergeItems(prev, next) {
  const old = new Map((prev ?? []).map((it) => [it.id, it]));
  const now = Date.now();
  const all = new Map(old);
  for (const it of next) {
    const o = old.get(it.id);
    all.set(it.id, { ...o, ...it, time: o?.time && it.approx ? o.time : it.time, got: o?.got ?? now });
  }
  return [...all.values()].filter((it) => !it.time || now - it.time < FEED_MAX_AGE).sort((a, b) => (b.time ?? 0) - (a.time ?? 0)).slice(0, FEED_KEEP);
}
var feedLock = Promise.resolve();
function saveFeed(key, src, patch, items) {
  const job = feedLock.then(async () => {
    const r = await chrome.storage.local.get([key, "feedSeen"]);
    const prev = r[key] ?? {};
    const next = { ...prev, ...patch, at: Date.now() };
    if (items) next.items = mergeItems(prev.items, items);
    const out = { [key]: next };
    // 맨 처음 받은 알림은 '이미 본 것' 으로 (그 뒤에 오는 것부터 새 알림)
    if (r.feedSeen?.[src] == null && items) out.feedSeen = { ...r.feedSeen ?? {}, [src]: Date.now() + 1 };
    await chrome.storage.local.set(out);
    return next;
  });
  feedLock = job.catch(() => {
  });
  return job;
}
// ── 📺 치지직: 팔로우한 채널 중 지금 방송 중인 것 (치지직 웹이 쓰는 그 요청 · 네이버에 로그인된 그대로 · 읽기만) ──
var CHZ_NOTE = "isle-chz-";
async function chzzkFeed() {
  const aut = await chrome.cookies.get({ url: "https://chzzk.naver.com", name: "NID_AUT" }).catch(() => null);
  if (!aut) return saveChzzk({ state: "login", error: null }, null);
  let j = null;
  try {
    const r = await fetch("https://api.chzzk.naver.com/service/v1/channels/followings/live", { credentials: "include", headers: { accept: "application/json" } });
    j = await r.json().catch(() => null);
    if (!j) throw new Error(`HTTP ${r.status}`);
    if (r.status === 401 || r.status === 403) return saveChzzk({ state: "login", error: null }, null);
  } catch (e) {
    return saveChzzk({ state: "error", error: String(e?.message ?? e) }, null);
  }
  const list = j?.content?.followingList;
  if (!Array.isArray(list)) {
    if (j?.code === 401 || /로그인|login|auth/i.test(String(j?.message ?? ""))) return saveChzzk({ state: "login", error: null }, null);
    return saveChzzk({ state: "error", error: String(j?.message || "목록을 못 읽었어요") }, null);
  }
  const live = list.filter((x) => x && x.streamer?.openLive !== false).map((x) => {
    const L = x.liveInfo ?? {};
    return {
      cid: String(x.channelId ?? x.channel?.channelId ?? ""),
      name: String(x.channel?.channelName ?? ""),
      avatar: String(x.channel?.channelImageUrl ?? ""),
      title: String(L.liveTitle ?? ""),
      cat: String(L.liveCategoryValue ?? ""),
      viewers: typeof L.concurrentUserCount === "number" ? L.concurrentUserCount : null
    };
  }).filter((x) => x.cid);
  return saveChzzk({ state: "ok", error: null }, live);
}
function saveChzzk(patch, live) {
  const job = feedLock.then(async () => {
    const r = await chrome.storage.local.get(["feedChzzk", "feedSeen"]);
    const prev = r.feedChzzk ?? {};
    const next = { ...prev, ...patch, at: Date.now() };
    const out = { feedChzzk: next };
    let fresh = [];
    if (live) {
      const now = Date.now();
      const old = new Map((prev.items ?? []).map((it) => [it.cid, it]));
      // 방송 하나 = 알림 하나 (계속 켜져 있는 동안은 같은 알림 · 껐다 다시 켜면 새 알림)
      next.items = live.map((l) => {
        const o = old.get(l.cid);
        const it = {
          id: o?.id ?? `chz-${l.cid}-${now.toString(36)}`,
          cid: l.cid,
          kind: "live",
          text: `${l.name || "스트리머"} 방송 중`,
          title: l.title,
          detail: [l.title, l.cat, l.viewers != null ? `${l.viewers.toLocaleString("ko-KR")}명 시청` : ""].filter(Boolean).join(" · "),
          avatar: l.avatar,
          url: `https://chzzk.naver.com/live/${l.cid}`,
          time: o?.time ?? now,
          got: o?.got ?? now
        };
        if (!o) fresh.push(it);
        return it;
      });
      // 맨 처음 받은 방송들은 '이미 본 것' 으로 (그 뒤에 켜지는 것부터 새 알림)
      if (r.feedSeen?.chzzk == null || !prev.items) {
        out.feedSeen = { ...r.feedSeen ?? {}, chzzk: now + 1 };
        fresh = [];
      }
    }
    await chrome.storage.local.set(out);
    for (const it of fresh) {
      chrome.notifications.create(CHZ_NOTE + it.cid, {
        type: "basic",
        iconUrl: "icons/icon128.png",
        title: `📺 ${it.text.replace(/ 방송 중$/, "")} 방송 시작`,
        message: it.title || "치지직에서 방송을 켰어요",
        contextMessage: "치지직",
        priority: 1
      });
    }
    return next;
  });
  feedLock = job.catch(() => {
  });
  return job;
}
chrome.notifications.onClicked.addListener((nid) => {
  if (!nid.startsWith(CHZ_NOTE)) return;
  chrome.notifications.clear(nid);
  void chrome.tabs.create({ url: `https://chzzk.naver.com/live/${nid.slice(CHZ_NOTE.length)}` });
});
// ── 유튜브 ───────────────────────────────────────────────────────────────
var ytCfgCache = null;
async function ytConfig() {
  if (ytCfgCache && Date.now() - ytCfgCache.at < 6 * 36e5) return ytCfgCache;
  const html = await ytHtml("/");
  const g = (re) => html.match(re)?.[1];
  const cfg = {
    at: Date.now(),
    loggedIn: loggedInFromHtml(html),
    version: g(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/) || g(/"INNERTUBE_CONTEXT_CLIENT_VERSION":"([^"]+)"/) || "2.20261015.01.00",
    session: g(/"SESSION_INDEX":"?(\d+)/) ?? "0",
    page: g(/"DELEGATED_SESSION_ID":"([^"]+)"/),
    visitor: g(/"VISITOR_DATA":"([^"]+)"/)
  };
  if (cfg.loggedIn) ytCfgCache = cfg;
  return cfg;
}
async function sapisidHash(origin) {
  const get = (name) => chrome.cookies.get({ url: "https://www.youtube.com", name }).catch(() => null);
  const c = await get("SAPISID") ?? await get("__Secure-3PAPISID");
  if (!c?.value) return null;
  const ts = Math.floor(Date.now() / 1e3);
  const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(`${ts} ${c.value} ${origin}`));
  return `SAPISIDHASH ${ts}_${[...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}
async function ytNotifRaw() {
  const body = { notificationsMenuRequestType: "NOTIFICATIONS_MENU_REQUEST_TYPE_INBOX" };
  const auth = await sapisidHash("https://www.youtube.com");
  if (!auth) return { ok: false, login: true };
  const cfg = await ytConfig().catch(() => null);
  if (cfg && !cfg.loggedIn) return { ok: false, login: true };
  if (cfg) {
    try {
      const headers = {
        "content-type": "application/json",
        authorization: auth,
        "x-origin": "https://www.youtube.com",
        "x-goog-authuser": cfg.session,
        "x-youtube-client-name": "1",
        "x-youtube-client-version": cfg.version
      };
      if (cfg.page) headers["x-goog-pageid"] = cfg.page;
      const r = await fetch("https://www.youtube.com/youtubei/v1/notification/get_notification_menu?prettyPrint=false", {
        method: "POST",
        credentials: "include",
        headers,
        body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: cfg.version, hl: "ko", gl: "KR", visitorData: cfg.visitor } }, ...body })
      });
      if (r.ok) return { ok: true, data: await r.json() };
      ytCfgCache = null;
    } catch {
    }
  }
  // 안 되면: 이미 열려 있는 유튜브 탭 안에서 (새 탭을 만들지는 않는다)
  const tab = (await chrome.tabs.query({ url: "https://www.youtube.com/*" })).filter((t) => !t.discarded).sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))[0];
  if (tab?.id != null) {
    try {
      const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, world: "MAIN", func: innertubeInPage, args: ["notification/get_notification_menu", body] });
      if (res?.result?.ok) return { ok: true, data: res.result.data };
      if (res?.result?.status === 401) return { ok: false, login: true };
      return { ok: false, error: res?.result?.error };
    } catch {
    }
  }
  return { ok: false, error: "유튜브 알림을 못 받았어요" };
}
function ytRuns(v) {
  if (!v) return "";
  if (typeof v.simpleText === "string") return v.simpleText;
  return (v.runs ?? []).map((r) => r.text ?? "").join("");
}
var AGO_UNIT = { 초: 1, second: 1, 분: 60, minute: 60, 시간: 3600, hour: 3600, 일: 86400, day: 86400, 주: 604800, week: 604800, 개월: 2592e3, 달: 2592e3, month: 2592e3, 년: 31536e3, year: 31536e3 };
function agoMs(text3) {
  const m = String(text3 ?? "").match(/(\d+)\s*(초|분|시간|일|주|개월|달|년|second|minute|hour|day|week|month|year)/i);
  return m ? Number(m[1]) * (AGO_UNIT[m[2].toLowerCase()] ?? 0) * 1e3 : 0;
}
function parseYtNotifs(data) {
  const out = [];
  walk(data, (o) => {
    const r = o.notificationRenderer;
    if (!r) return false;
    const text3 = ytRuns(r.shortMessage).trim();
    if (!text3) return true;
    const ep = r.navigationEndpoint ?? {};
    const vid = ep.watchEndpoint?.videoId;
    let path = ep.commandMetadata?.webCommandMetadata?.url ?? (vid ? `/watch?v=${vid}` : "");
    if (path && !/^https?:/.test(path)) path = `https://www.youtube.com${path}`;
    const when = ytRuns(r.sentTimeText);
    const thumbs = r.videoThumbnail?.thumbnails ?? [];
    out.push({
      id: `yt:${r.notificationId ?? `${path}|${text3}`}`,
      text: text3,
      url: path || "https://www.youtube.com/",
      when,
      time: Date.now() - agoMs(when),
      approx: true,
      thumb: thumbs[thumbs.length - 1]?.url ?? "",
      avatar: r.thumbnail?.thumbnails?.[0]?.url ?? "",
      read: !!r.read
    });
    return true;
  });
  return out;
}
async function ytFeed() {
  const r = await ytNotifRaw();
  if (r.login) return saveFeed("feedYT", "yt", { state: "login", error: null });
  if (!r.ok) return saveFeed("feedYT", "yt", { state: "error", error: r.error ?? "못 받았어요" });
  return saveFeed("feedYT", "yt", { state: "ok", error: null, unread: 0 }, parseYtNotifs(r.data));
}
// 배경에서 보내는 유튜브 요청이 '그 사이트에서 보낸 것' 처럼 보이게 (Origin 만 바꿈 · 다른 사이트에는 안 걸림)
async function feedHeaderRules() {
  const H = chrome.declarativeNetRequest.HeaderOperation;
  const T = chrome.declarativeNetRequest.ResourceType;
  const rule = (id, host, path, origin) => ({
    id,
    priority: 1,
    action: { type: chrome.declarativeNetRequest.RuleActionType.MODIFY_HEADERS, requestHeaders: [{ header: "origin", operation: H.SET, value: origin }, { header: "referer", operation: H.SET, value: `${origin}/` }] },
    condition: { urlFilter: `|https://${host}${path}`, initiatorDomains: [chrome.runtime.id], resourceTypes: [T.XMLHTTPREQUEST, T.OTHER] }
  });
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [7010, 7011, 7012, 7021],
    addRules: [rule(7010, "www.youtube.com", "/youtubei/", "https://www.youtube.com")]
  }).catch((e) => console.warn("feed rules", e));
}
void feedHeaderRules();
// ── ✉️ 메일 (Coucou 의 메일 기능을 Gmail 로) ─────────────────────────────────
// 크롬에 로그인된 Gmail 의 '안 읽은 메일' 피드(Atom)를 그대로 읽는다 · API 키 없음 · 읽기만 (메일을 보내거나 바꾸지 않아요)
var MAIL_NOTE = "isle-mail-";
var mailBusy = null;
function mailUnescape(t) {
  return String(t ?? "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, "&").trim();
}
function mailTag(xml, tag) {
  const m = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`));
  return m ? mailUnescape(m[1]) : "";
}
function parseMailAtom(xml) {
  const head = xml.split("<entry")[0];
  const email = (mailTag(head, "title").match(/[^\s<>]+@[^\s<>]+/) ?? [""])[0];
  const full = Number(mailTag(head, "fullcount"));
  const items = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const e = m[1];
    const author = (e.match(/<author>([\s\S]*?)<\/author>/) ?? ["", ""])[1];
    const href = mailUnescape((e.match(/<link[^>]*href="([^"]+)"/) ?? ["", ""])[1]);
    const rawId = mailTag(e, "id");
    const msgId = (href.match(/message_id=([0-9a-f]+)/i) ?? ["", ""])[1];
    const from = mailTag(author, "name");
    const address = mailTag(author, "email").toLowerCase();
    const subject = mailTag(e, "title");
    const summary = mailTag(e, "summary");
    const time = Date.parse(mailTag(e, "issued") || mailTag(e, "modified")) || Date.now();
    items.push({ id: `mail-${msgId || rawId}`, msgId, from: from || address.split("@")[0], address, subject: subject || "(제목 없음)", summary, time, url: href, text: `${from || address}: ${subject || "(제목 없음)"}`, detail: summary });
  }
  return { email, unread: isFinite(full) ? full : items.length, items };
}
async function mailFetch(acct, label) {
  const url = `https://mail.google.com/mail/u/${acct}/feed/atom/${label}`;
  const r = await fetch(url, { credentials: "include", cache: "no-store", redirect: "follow" });
  if (r.status === 401 || r.status === 403 || /accounts\.google\.com/.test(r.url)) return { login: true };
  if (!r.ok) return { error: `Gmail 응답 ${r.status}` };
  const xml = await r.text();
  if (!/<feed[\s>]/.test(xml)) return { login: true };
  return { feed: parseMailAtom(xml) };
}
async function mailFeed() {
  if (mailBusy) return mailBusy;
  mailBusy = (async () => {
    const s = await getSettings();
    if (s.mailFeed === false) return { ok: true, off: true };
    const acct = Math.max(0, Math.min(9, Number(s.mailAccount) || 0));
    const [inbox, imp] = await Promise.all([mailFetch(acct, ""), mailFetch(acct, "important").catch(() => ({}))]);
    const r = await chrome.storage.local.get(["feedMail", "feedSeen"]);
    const prev = r.feedMail ?? {};
    if (inbox.login || inbox.error) {
      await chrome.storage.local.set({ feedMail: { ...prev, state: inbox.login ? "login" : "error", error: inbox.error ?? null, at: Date.now(), account: acct, items: inbox.login ? [] : prev.items ?? [], unread: inbox.login ? 0 : prev.unread ?? 0 } });
      return { ok: false, login: !!inbox.login };
    }
    const impIds = new Set((imp.feed?.items ?? []).map((it) => it.id));
    const old = new Map((prev.account === acct ? prev.items ?? [] : []).map((it) => [it.id, it]));
    const now = Date.now();
    const first = prev.account !== acct || !prev.items;
    const items = inbox.feed.items.map((it) => ({ ...it, important: impIds.has(it.id), got: old.get(it.id)?.got ?? now }));
    const out = { feedMail: { state: "ok", error: null, at: now, account: acct, email: inbox.feed.email, unread: inbox.feed.unread, items } };
    if (r.feedSeen?.mail == null || first) out.feedSeen = { ...r.feedSeen ?? {}, mail: now + 1 };
    await chrome.storage.local.set(out);
    // 새로 온 메일 알림 — VIP 만 (기본) · 모두 · 끔. 처음 받을 때는 조용히
    const mode = s.mailNotify ?? "vip";
    if (!first && mode !== "off") {
      const vip = new Set((s.mailVip ?? []).map((v) => String(v).toLowerCase()));
      const ignore = new Set((s.mailIgnore ?? []).map((v) => String(v).toLowerCase()));
      for (const it of items) {
        if (old.has(it.id) || ignore.has(it.address)) continue;
        const isVip = vip.has(it.address);
        if (mode === "vip" && !isVip) continue;
        chrome.notifications.create(MAIL_NOTE + it.id, {
          type: "basic",
          iconUrl: "icons/icon128.png",
          title: `${isVip ? "★ " : ""}${it.from}`,
          message: it.subject,
          contextMessage: it.summary.slice(0, 120),
          priority: isVip ? 2 : 0
        });
      }
    }
    return { ok: true, unread: inbox.feed.unread };
  })().finally(() => {
    mailBusy = null;
  });
  return mailBusy;
}
chrome.notifications.onClicked.addListener((nid) => {
  if (!nid.startsWith(MAIL_NOTE)) return;
  chrome.notifications.clear(nid);
  const id = nid.slice(MAIL_NOTE.length);
  void chrome.storage.local.get("feedMail").then(({ feedMail }) => {
    const it = (feedMail?.items ?? []).find((x) => x.id === id);
    const acct = feedMail?.account ?? 0;
    void chrome.tabs.create({ url: it?.url || `https://mail.google.com/mail/u/${acct}/#inbox` });
  });
});
void scheduleFeed();
chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === FEED_ALARM) void runFeed(true);
});
chrome.runtime.onStartup.addListener(() => void scheduleFeed());
chrome.runtime.onInstalled.addListener(() => {
  void scheduleFeed();
  // 인스타그램 알림은 뺐어요 · 남은 기록 치우기
  void chrome.storage.local.remove("feedIG").catch(() => {
  });
});
chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== "local" || !ch.settings) return;
  const a = ch.settings.oldValue ?? {};
  const b = ch.settings.newValue ?? {};
  if (a.ytFeed !== b.ytFeed || a.mailFeed !== b.mailFeed || a.chzzkFeed !== b.chzzkFeed || a.feedEvery !== b.feedEvery) void scheduleFeed();
  if (a.chzzkFeed !== b.chzzkFeed && b.chzzkFeed !== false) void chzzkFeed().catch(() => {
  });
  if (a.mailFeed !== b.mailFeed || a.mailAccount !== b.mailAccount) void mailFeed().catch(() => {
  });
});
export {
  withTime
};

// 0.38 — 네브트(Ollama · 크롬 안 AI 도우미)를 뺐어요. 예전에 크롬 안에 받아 둔 AI 모델 파일(수 GB)과 도우미 설정을 한 번 정리한다
chrome.runtime.onInstalled.addListener(() => {
  void (async () => {
    try {
      await caches.delete("transformers-cache");
    } catch {
    }
    try {
      const { settings } = await chrome.storage.local.get("settings");
      if (settings && typeof settings === "object") {
        for (const k of ["ollamaUrl", "ollamaModel", "calendarIcs", "sttEngine", "whisperUrl", "brain", "localLlm", "localStt", "chatResearch", "askBeforeResearch"]) delete settings[k];
        await chrome.storage.local.set({ settings });
      }
    } catch {
    }
  })();
});
// 0.43 — X(트위터)를 뺐어요: X 알림 기록 · X 전용 규칙(확인 값 · Origin) 정리
chrome.runtime.onInstalled.addListener(() => {
  void chrome.storage.local.remove("feedX").catch(() => {
  });
  void chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [7011, 7020] }).catch(() => {
  });
});


// ---------- 안 본 탭 자동으로 재우기 (새 탭 위쪽 막대에서 켜요) ----------
const SLEEP_ALARM = "isle-autosleep";

async function scheduleAutoSleep() {
  const { autoSleepMin: min = 0 } = await chrome.storage.local.get("autoSleepMin").catch(() => ({}));
  if (!min) return chrome.alarms.clear(SLEEP_ALARM);
  const cur = await chrome.alarms.get(SLEEP_ALARM);
  if (!cur) await chrome.alarms.create(SLEEP_ALARM, { periodInMinutes: 5 });
}

async function autoSleep() {
  const { autoSleepMin: min = 0 } = await chrome.storage.local.get("autoSleepMin").catch(() => ({}));
  if (!min) return;
  const cut = Date.now() - min * 6e4;
  const tabs = await chrome.tabs.query({ active: false, discarded: false, pinned: false, audible: false }).catch(() => []);
  for (const t of tabs) {
    if (t.id == null || !/^https?:/.test(t.url || "") || (t.lastAccessed ?? Date.now()) > cut) continue;
    await chrome.tabs.discard(t.id).catch(() => {});
  }
}

// ---------- 공부 도구: 집중 타이머 끝 알림 · 수업 10분 전 알림 ----------
const FOCUS_ALARM = "isle-focus";
const CLASS_ALARM = "isle-class";
const studyIcon = () => chrome.runtime.getURL("icons/icon128.png");

async function study() {
  return (await chrome.storage.local.get("study").catch(() => ({}))).study ?? {};
}

async function scheduleFocus() {
  const { focus } = await study();
  await chrome.alarms.clear(FOCUS_ALARM);
  if (focus?.end && focus.end > Date.now()) await chrome.alarms.create(FOCUS_ALARM, { when: focus.end });
}

async function focusDone() {
  const s = await study();
  const f = s.focus;
  if (!f?.end) return;
  chrome.notifications.create("isle-focus-" + f.end, {
    type: "basic", iconUrl: studyIcon(), priority: 2,
    title: f.kind === "break" ? "쉬는 시간 끝!" : `${f.len}분 집중 끝!`,
    message: f.kind === "break" ? "다시 시작해 볼까요?" : "수고했어요. 잠깐 쉬어요."
  });
  await chrome.storage.local.set({ study: { ...s, focus: null } });
}

const toMin = t => {
  const m = String(t || "").match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
};

// 앞으로 7일 안에서 '수업 10분 전'이 가장 빠른 수업을 찾아요
function nextReminder(classes) {
  const now = Date.now();
  let best = null;
  for (let add = 0; add < 8; add++) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + add);
    for (const c of classes) {
      if (Number(c.day) !== d.getDay()) continue;
      const m = toMin(c.start);
      if (isNaN(m)) continue;
      const at = d.getTime() + (m - 10) * 6e4;
      if (at > now + 3e4 && (!best || at < best.at)) best = { at, c };
    }
    if (best) break;
  }
  return best;
}

async function classList() {
  const s = await study();
  return { s, classes: Array.isArray(s.classes) ? s.classes : [] };
}

async function scheduleClass() {
  const { s, classes } = await classList();
  await chrome.alarms.clear(CLASS_ALARM);
  if (s.classRemind === false || !classes.length) return;
  const n = nextReminder(classes);
  if (n) await chrome.alarms.create(CLASS_ALARM, { when: n.at });
}

async function classDue() {
  const { s, classes } = await classList();
  const now = new Date(), m = now.getHours() * 60 + now.getMinutes();
  const c = classes.filter(c => Number(c.day) === now.getDay()).map(c => ({ c, d: toMin(c.start) - m })).filter(x => x.d >= 0 && x.d <= 15).sort((a, b) => a.d - b.d)[0];
  if (c && s.classRemind !== false) chrome.notifications.create("isle-class-" + c.c.id + "-" + now.toDateString(), {
    type: "basic", iconUrl: studyIcon(), priority: 1,
    title: `${c.d}분 뒤 ${c.c.name}`,
    message: `${c.c.start} ~ ${c.c.end}${c.c.room ? " · " + c.c.room : ""}`
  });
  await scheduleClass();
}

chrome.alarms.onAlarm.addListener(a => {
  if (a.name === SLEEP_ALARM) void autoSleep();
  if (a.name === FOCUS_ALARM) void focusDone();
  if (a.name === CLASS_ALARM) void classDue();
});

chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== "local") return;
  if (ch.autoSleepMin) void scheduleAutoSleep();
  if (ch.study) {
    const a = ch.study.oldValue ?? {}, b = ch.study.newValue ?? {};
    if (JSON.stringify(a.focus) !== JSON.stringify(b.focus)) void scheduleFocus();
    if (JSON.stringify(a.classes) !== JSON.stringify(b.classes) || a.classRemind !== b.classRemind) void scheduleClass();
  }
});

const studyBoot = () => {
  void scheduleAutoSleep();
};
chrome.runtime.onStartup.addListener(studyBoot);
chrome.runtime.onInstalled.addListener(studyBoot);
