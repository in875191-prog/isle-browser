"use strict";
// 섬 브라우저 — 메인 프로세스: 창 · 탭 · 광고 차단 · AI
// 시험용 환경 변수(ISLE_*)는 개발 중에만 읽는다 — 설치된 앱(배포본)에서는 모두 무시
const ENV = require("electron").app.isPackaged ? {} : process.env;
// 판 구분: 패키지에 isleEdition: "lite" 가 들어가면 스텔라이브 기능이 없는 라이트판
const EDITION = (() => { if (ENV.ISLE_LITE) return "lite"; try { return require("./package.json").isleEdition || "full"; } catch { return "full"; } })();
const LITE = EDITION === "lite";
const MAC = process.platform === "darwin", LINUX = process.platform === "linux";
const { net, nativeTheme, app, BrowserWindow, WebContentsView, ipcMain, session, Menu, shell, safeStorage, dialog, clipboard, ClipboardItem, Notification, nativeImage } = require("electron");
const path = require("path");
const fs = require("fs");
const crx = require("./lib/crx");

// 사이트에 보내는 브라우저 정보는 크롬과 같게 — 앱 이름(한글)이 섞이면 인스타그램처럼 요청을 거절하는 사이트가 있다
// 구글 로그인만은 있는 그대로 알린다. 크롬이라고 하면서 크롬 표시가 없으면 구글이 '안전하지 않은 브라우저'로 보고 로그인을 막는다
const REAL_UA = app.userAgentFallback.replace(/(like Gecko\)) .*?(Chrome\/)/, `$1 IsleBrowser/${app.getVersion()} $2`).replace(/[^\x20-\x7e]+/g, "");
const isLogin = (u) => /^https:\/\/accounts\.(google|youtube)\.com\//i.test(u || "");
app.userAgentFallback = app.userAgentFallback.replace(/(like Gecko\)) .*?(Chrome\/)/, "$1 $2").replace(/ Electron\/\S+/, "").replace(/[^\x20-\x7e]+/g, "");

// ── 성능 스위치 (창이 뜨기 전에) ────────────────────────────────
// GPU 가속: 설정에서 끌 수 있다 (영상이 까맣게 나오는 PC 대비). 켜져 있을 땐 크롬 기본 설정을 그대로 쓴다.
try { if (JSON.parse(require("fs").readFileSync(require("path").join(app.getPath("userData"), "settings.json"), "utf8")).hwAccel === false) app.disableHardwareAcceleration(); } catch {}
app.commandLine.appendSwitch("disable-features", "CalculateNativeWinOcclusion,HardwareMediaKeyHandling,MediaRouter,Translate,OptimizationHints,AutofillServerCommunication,InterestFeedContentSuggestions");
app.commandLine.appendSwitch("enable-features", "BackForwardCache,ParallelDownloading");
app.commandLine.appendSwitch("enable-gpu-rasterization");
if (ENV.ISLE_T14 || ENV.ISLE_T15 || ENV.ISLE_T16 || ENV.ISLE_MU || ENV.ISLE_SHOTS || ENV.ISLE_DEMO) { app.commandLine.appendSwitch("host-resolver-rules", "MAP *.youtube.com 127.0.0.1:9443,MAP accounts.google.com 127.0.0.1:9443,MAP chzzk.naver.com 127.0.0.1:9443,MAP i.ytimg.com 127.0.0.1:9443"); app.commandLine.appendSwitch("ignore-certificate-errors"); app.commandLine.appendSwitch("no-proxy-server"); }
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
// 백그라운드 탭 절전은 탭마다 따로 정한다 (throttleTabs)

const HEAD_H = 46, TOP_H = 40, LEFT_W = 288, LEFT_GAP = 10, GAP = 8, SLIM_W = 64, BAR_H = 46, DOCK_H = 64;
// 화면 구성: vertical(세로 탭 막대) · slim(아이콘 막대) · top(가로 탭) · zen(집중 — 화면 꽉 차게, 막대는 가장자리에 대면)
const MODES = ["vertical", "tidy", "duo", "slim", "top", "line", "dock", "zen"];
const isSide = (M) => M === "vertical" || M === "tidy" || M === "duo"; // 옆에 펼쳐 두는 막대
const isBar = (M) => M === "top" || M === "line" || M === "dock";      // 탭과 주소창이 한 줄로 있는 구성 (bar.html)
const leftW = () => { const M = mode(); return M === "tidy" ? 256 : M === "duo" ? 304 : LEFT_W; };
const mode = () => (MODES.includes(settings.layoutMode) ? settings.layoutMode : "vertical");
const leftShown = () => { const M = mode(); return M === "slim" ? true : isSide(M) ? leftEff || leftHover : leftHover; };
const sbW = () => Math.max(320, Math.min(760, Number(settings.sbW) || 400)); // 오른쪽 패널(AI · 섬) 너비 — 끌어서 조절
const onRight = () => settings.layout === "right"; // 화면 구성: 막대를 오른쪽에
process.on("uncaughtException", (e) => { console.error("[uncaught]", e && e.stack || e); }); // 닫힌 화면을 건드리는 오류로 오류창이 뜨지 않게
process.on("unhandledRejection", (e) => { console.error("[unhandled]", e && e.stack || e); });
const DEFAULTS = {
  model: "claude-sonnet-5-5",
  baseUrl: "https://api.anthropic.com",
  searchEngine: "https://www.google.com/search?q=%s",
  adblock: true,
  adAllow: "x.com\ntwitter.com\ntwimg.com\nt.co",
  ytAdskip: true, // 유튜브에도 uBlock Origin 규칙 적용
  ytUbo: true,
  ytRule: "",
  ytPause: 0, // 유튜브가 재생을 막으면 이때까지 유튜브만 쉰다
  chzzkMax: true,
  sleepMin: 15,
  restoreTabs: true,
  lazyTabs: true, // 켤 때 보고 있던 탭만 불러오고 나머지는 누를 때 불러온다
  lang: "auto",
  askDownload: false,
  dlPop: true,
  dlDots: true,
  dlConfirm: true,
  dlNoti: true,
  islandVis: false,
  sysCard: true,
  hwAccel: true,
  zoom: {},
  appIcon: "",
  aiSite: "claude",
  theme: "system",
  leftPinned: false,
  layout: "left",
  layoutMode: "vertical",
  animUi: true,
  animMusic: true,
  sbW: 400,
  suggest: true,
  profiles: [{ id: "default", name: "기본", color: "#7c5cf0" }],
  profile: "default",
  profTabs: {},
  onboarded: false,
  apiKeyEnc: "",
  tabs: [],
};
let settings = { ...DEFAULTS };
let shortcuts = [], aiViews = {};
let sbTab = "ai", split = null, splitGeo = null, sbGeo = null, panelView = null, barView = null, barWC = null, barOpen = false, lineRect = null;
let dlView = null, dlWC = null, dlOpen = false, dlList = [], dlSeq = 0, dlTimer = null, dlHover = false, dlH = 300;
let win = null, shellWC = null, leftView = null, leftWC = null, leftHover = false, leftTimer = null;
let tabs = [];            // { id, view, url, title, favicon, loading, sleeping, lastActive }
let activeId = 0, nextId = 1, sidebarOpen = false, leftOpen = false, fullscreenTab = false, leftEff = false;
// 창이 좁으면 왼쪽 막대를 고정하지 않고 겹쳐서 띄운다 (웹 화면이 너무 좁아지지 않게)
const leftFits = () => { if (!win || win.isDestroyed()) return true; const [w] = win.getContentSize(); return w - leftW() - (sidebarOpen ? sbW() + GAP : GAP) >= 620; };
let extId = null, blocker = null, blocked = 0;
const aborters = new Map();

// ── 설정 저장 ────────────────────────────────────────────────
const sFile = () => path.join(app.getPath("userData"), "settings.json");
function loadSettings() { try { const raw = JSON.parse(fs.readFileSync(sFile(), "utf8")); settings = { ...DEFAULTS, ...raw }; if (!raw.ytUbo) settings.ytAdskip = true; /* 1.5.9 에서 모두 꺼 둔 것을 새 방식으로 한 번 켠다 */ if (raw.onboarded === undefined) settings.onboarded = true; /* 이미 쓰던 사람은 첫 안내를 건너뛴다 */ } catch {} }
function saveSettings() { try { fs.writeFileSync(sFile(), JSON.stringify(settings)); } catch {} }
function getKey() {
  if (!settings.apiKeyEnc) return "";
  try { return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(Buffer.from(settings.apiKeyEnc, "base64")) : Buffer.from(settings.apiKeyEnc, "base64").toString("utf8"); } catch { return ""; }
}
function setKey(k) {
  if (!k) { settings.apiKeyEnc = ""; return; }
  settings.apiKeyEnc = (safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(k) : Buffer.from(k, "utf8")).toString("base64");
}
const publicSettings = () => ({ ...settings, profTabs: undefined, tabInfo: undefined, apiKeyEnc: undefined, hasKey: !!settings.apiKeyEnc, extLoaded: !!extId, blocked });

// ── 주소 해석 ────────────────────────────────────────────────
function newTabUrl() { return extId ? `chrome-extension://${extId}/newtab.html#browser` : "file://" + path.join(__dirname, "shell", "newtab.html"); }
const settingsUrl = () => require("url").pathToFileURL(path.join(__dirname, "shell", "settings.html")).href;
const mtabBounds = () => { const t = tabs.find((x) => x.music); return t ? { b: t.view.getBounds(), v: t.view.getVisible?.() } : null; };
const musicUrl = () => require("url").pathToFileURL(path.join(__dirname, "shell", "music.html")).href;
function openMusicTab() { const t = tabs.find((x) => x.url && x.url.startsWith(musicUrl())); if (t) selectTab(t.id); else createTab(musicUrl(), true); }
function openSettings(sec) {
  const t = tabs.find((x) => x.url && x.url.startsWith(settingsUrl()));
  const h = sec ? "#" + String(sec).replace(/[^\w-]/g, "") : "";
  if (t) { selectTab(t.id); if (h) t.view?.webContents.executeJavaScript(`location.hash=${JSON.stringify(h)};window.goHash&&goHash()`).catch(() => {}); }
  else createTab(settingsUrl() + h, true);
}
function looksLikeUrl(t) {
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(t) || /^(about|chrome-extension|file|data|view-source):/i.test(t)) return true;
  if (/\s/.test(t)) return false;
  return /^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/|$)/.test(t) || /^[^\s/]+\.[a-z]{2,}(:\d+)?([/?#]|$)/i.test(t);
}
const LOCAL = require("./lib/local.js"), PICK = require("./lib/picker.js");
function resolveInput(t) {
  t = t.trim();
  const lf = LOCAL.fromText(t); if (lf) return lf;
  if (!t) return newTabUrl();
  if (/^isle:\/\/settings/i.test(t)) return settingsUrl();
  if (looksLikeUrl(t)) return /^[a-z][a-z0-9+.-]*:\/\//i.test(t) || /^(about|chrome-extension|file|data|view-source):/i.test(t) ? t : (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:|\/|$)/.test(t) ? "http://" : "https://") + t;
  return settings.searchEngine.replace("%s", encodeURIComponent(t));
}
const RISKY_EXT = /\.(exe|msi|msix|msixbundle|appx|appxbundle|bat|cmd|com|scr|pif|cpl|ps1|psm1|vbs|vbe|js|jse|wsf|wsh|hta|jar|lnk|reg|dll|sys|iso|img|vhd|vhdx|dmg|pkg|app|command|deb|rpm|appimage|run|sh)$/i; // 받을 때 한 번 묻는 파일
const AI_PREFIX = /^(?:\?\s*|ai\s+|\/ai\s+|ㅇㅇ\s+)(.+)$/is;

// ── 탭 ──────────────────────────────────────────────────────
const active = () => tabs.find((t) => t.id === activeId);
function snapshot() {
  return {
    music: tabs.some((t) => t.music),
    tabs: tabs.filter((t) => !t.music).map((t) => {
      const wc = t.view?.webContents;
      return { id: t.id, title: t.title || I18N.tr("새 탭"), url: t.url, favicon: t.favicon, loading: t.loading, sleeping: t.sleeping, audible: !!wc && !wc.isDestroyed() && wc.isCurrentlyAudible() };
    }),
    activeId, sidebarOpen, sbTab, aiSite: settings.aiSite, sb: sbGeo, side: onRight() ? "right" : "left", mode: mode(), anim: settings.animUi !== false, profile: curProfile(), profiles: (settings.profiles || []).map((p) => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar || "" })), shortcuts, leftOpen: leftEff, leftHover, extId, blocked, split: split ? { a: split.a, b: split.b, ratio: split.ratio, geo: splitGeo } : null, zoom: Math.round(((active()?.view?.webContents && !active().view.webContents.isDestroyed()) ? active().view.webContents.getZoomFactor() : 1) * 100), onNewTab: /^chrome-extension:.*newtab\.html/.test(active()?.url || ""),
    canBack: !!active()?.view?.webContents && !active().view.webContents.isDestroyed() && active().view.webContents.navigationHistory.canGoBack(),
    canForward: !!active()?.view?.webContents && !active().view.webContents.isDestroyed() && active().view.webContents.navigationHistory.canGoForward(),
  };
}
let pushT = null;
function push() { if (pushT) return; pushT = setTimeout(() => { pushT = null; const sn = snapshot(); for (const w of [shellWC, leftShown() ? leftWC : null, isBar(mode()) ? barWC : null]) if (w && !w.isDestroyed()) w.send("state", sn); }, 40); }

function layout() { try { layoutInner(); } catch (e) { console.error("[layout]", e && e.message); } }
function layoutInner() {
  if (!win || win.isDestroyed()) return;
  const [w, h] = win.getContentSize();
  const M = mode();
  const prevEff = leftEff; leftEff = isSide(M) && leftOpen && leftFits(); if (prevEff !== leftEff) push();
  const SW = sbW(), R = onRight() && (isSide(M) || M === "slim");
  const zen = M === "zen", G = zen ? 0 : GAP;
  const YB = M === "dock" && !fullscreenTab ? DOCK_H : GAP; // 아래에 비워 두는 높이
  const Y0 = TOP_H + (M === "top" ? BAR_H : 0);           // 웹 화면이 시작하는 높이
  // 막대 쪽(lw)과 패널 쪽(rw) 너비 — 오른쪽 구성이면 자리를 바꾼다
  const lw = isSide(M) ? (leftEff ? leftW() : LEFT_GAP) : M === "slim" ? SLIM_W : G;
  const rw = sidebarOpen ? SW + GAP * 2 : G;               // 패널과 화면 사이 틈 = 너비 조절 손잡이
  const x0 = R ? rw : lw, r = R ? lw : rw;
  const sbX = R ? GAP : w - SW - GAP; sbGeo = sidebarOpen && !fullscreenTab ? { x: R ? GAP + SW : w - SW - GAP - GAP, y: Y0, w: GAP, h: Math.max(0, h - Y0 - YB), right: R, sw: SW, sx: sbX } : null;
  const areaW = Math.max(0, w - x0 - r), areaH = Math.max(0, h - Y0 - (M === "dock" ? YB : G)), RAD = zen ? 0 : 12;
  const paneA = split && tabs.find((t) => t.id === split.a), paneB = split && tabs.find((t) => t.id === split.b);
  splitGeo = null;
  if (fullscreenTab) { const t = active(); if (t?.view) t.view.setBounds({ x: 0, y: 0, width: w, height: h }); }
  else if (split && paneA?.view && paneB?.view && areaW < 700) {
    // 창이 좁아 나란히 보기가 너무 작아지면 지금 탭만 크게 보여 준다 (넓히면 다시 나란히)
    const t = active(), other = t && t.id === paneA.id ? paneB : paneA;
    if (t?.view) { t.view.setBounds({ x: x0, y: Y0, width: areaW, height: areaH }); t.view.setBorderRadius?.(RAD); t.view.setVisible(true); }
    if (other?.view && other !== t) other.view.setVisible(false);
  }
  else if (split && paneA?.view && paneB?.view) {
    const w1 = Math.round((areaW - GAP) * split.ratio);
    paneA.view.setBounds({ x: x0, y: Y0, width: w1, height: areaH });
    paneB.view.setBounds({ x: x0 + w1 + GAP, y: Y0, width: Math.max(0, areaW - w1 - GAP), height: areaH });
    for (const p of [paneA, paneB]) { p.view.setBorderRadius?.(RAD); p.view.setVisible(true); }
    splitGeo = { x: x0 + w1, y: Y0, w: GAP, h: areaH, x0, areaW };
  } else {
    const t = active();
    if (t?.view) { t.view.setBounds({ x: x0, y: Y0, width: areaW, height: areaH }); t.view.setBorderRadius?.(RAD); }
  }
  if (panelView) {
    const show = sidebarOpen && sbTab === "isle" && !fullscreenTab;
    panelView.setVisible(show);
    if (show) { panelView.setBounds({ x: sbX, y: Y0, width: SW, height: Math.max(0, h - Y0 - YB) }); win.contentView.addChildView(panelView); }
  }
  for (const [k, v] of Object.entries(aiViews)) {
    const show = sidebarOpen && sbTab === "ai" && settings.aiSite === k && !fullscreenTab;
    v.setVisible(show);
    if (show) { v.setBounds({ x: sbX + 1, y: Y0 + HEAD_H, width: SW - 2, height: Math.max(0, h - Y0 - HEAD_H - YB - 1) }); win.contentView.addChildView(v); }
  }
  if (barView) { // 가로 탭: 탭 줄 + 주소창 (추천이 열리면 아래로 늘어난다)
    const show = isBar(M) && !fullscreenTab && (M !== "line" || !!lineRect);
    barView.setVisible(show);
    if (show) { barView.setBounds(M === "line" ? { x: lineRect.x, y: 0, width: Math.max(0, Math.min(lineRect.w, w - lineRect.x)), height: barOpen ? h : TOP_H }
      : M === "dock" ? (barOpen ? { x: 0, y: TOP_H, width: w, height: Math.max(DOCK_H, h - TOP_H) } : { x: 0, y: h - DOCK_H, width: w, height: DOCK_H })
      : { x: 0, y: TOP_H, width: w, height: barOpen ? Math.max(BAR_H, h - TOP_H) : BAR_H }); win.contentView.addChildView(barView); }
  }
  if (leftView) {
    const wide = M !== "slim" || leftHover;
    const lwv = wide ? leftW() : SLIM_W;
    leftView.setBounds({ x: R ? w - lwv : 0, y: TOP_H, width: lwv, height: Math.max(0, h - TOP_H) });
    leftView.setVisible(leftShown() && !fullscreenTab);
    win.contentView.addChildView(leftView); // 항상 맨 위
  }
  if (dlView) {
    const [ww] = win.getContentSize();
    dlView.setBounds({ x: Math.max(0, ww - 380 - 6), y: TOP_H - 4, width: 380, height: Math.min(dlH, Math.max(0, h - TOP_H)) });
    dlView.setVisible(dlOpen);
    if (dlOpen) win.contentView.addChildView(dlView);
  }
}
function dlSend() {
  const data = dlList.map((d) => ({ id: d.id, name: d.name, total: d.total, received: d.received, state: d.state, paused: d.paused, bps: d.bps || 0, ms: d.ms || 0, gone: !!d.gone, can: d.can !== false, err: d.err || "" }));
  if (dlWC && !dlWC.isDestroyed()) dlWC.send("dl", { list: data, anim: settings.animUi !== false, dots: settings.dlDots !== false, ask: settings.dlConfirm !== false, open: dlOpen });
  if (shellWC && !shellWC.isDestroyed()) shellWC.send("dlstat", { n: data.length, active: data.filter((d) => d.state === "progressing").length, p: (() => { const a = data.filter((d) => d.state === "progressing" && d.total); const t = a.reduce((s, d) => s + d.total, 0); return t ? a.reduce((s, d) => s + d.received, 0) / t : 0; })() });
}
// 받은 파일이 그 자리에 아직 있는지 (밖에서 옮기거나 지웠을 수 있다)
function dlCheck() { for (const d of dlList) if (d.state === "completed") { try { d.gone = !d.path || !fs.existsSync(d.path); } catch { d.gone = false; } } }
function dlAgain(d) {
  let url = ""; try { url = d.item.getURL(); } catch {}
  if (!/^(https?|blob|data):/i.test(url)) return false;
  try { d.ses.downloadURL(url); dlList = dlList.filter((x) => x !== d); return true; } catch { return false; }
}
/** 다운로드 창: 처음 쓸 때 만든다 (안 쓰면 메모리를 차지하지 않게) */
function dlMake() {
  if (dlView || !win || win.isDestroyed()) return;
  dlView = new WebContentsView({ webPreferences: { preload: path.join(__dirname, "preload-shell.js"), sandbox: true, contextIsolation: true } });
  dlView.setBackgroundColor("#00000000"); dlView.setVisible(false); dlWC = dlView.webContents;
  dlWC.on("before-input-event", (e, i) => { if (i.type === "keyDown" && i.key === "Escape") dlShow(false); });
  win.contentView.addChildView(dlView);
  dlWC.once("did-finish-load", () => dlSend());
  dlView.webContents.loadFile(path.join(__dirname, "shell", "downloads.html")).catch(() => {});
  dlWC.on("cursor-changed", () => { dlHover = true; clearTimeout(dlView._h); dlView._h = setTimeout(() => { dlHover = false; }, 1500); });
}
function dlShow(on, auto) {
  if (on) dlMake();
  clearTimeout(dlTimer); const was = dlOpen; dlOpen = on; layout(); if (was !== on) dlSend();
  if (on && auto) dlTimer = setTimeout(() => { if (!dlHover && !dlList.some((d) => d.state === "progressing")) dlShow(false); else dlShow(true, true); }, 6000);
}
function toggleLeftOverlay() { clearTimeout(leftTimer); leftHover = !leftHover; if (leftHover) void refreshShortcuts(); layout(); push(); }
function setLeftHover(on) {
  clearTimeout(leftTimer);
  if (on) { void refreshShortcuts(); if (!leftHover) { leftHover = true; layout(); push(); } }
  else leftTimer = setTimeout(() => { if (leftHover) { leftHover = false; layout(); push(); } }, 280);
}
function focusUrl() {
  if (isBar(mode()) && barWC && !barWC.isDestroyed()) { barWC.focus(); barWC.send("focus-url"); return; }
  if (!leftWC || leftWC.isDestroyed()) return;
  clearTimeout(leftTimer); leftHover = true; layout(); push();
  leftWC.focus(); leftWC.send("focus-url");
}

const setPopupHandler = (wc) => wc.setWindowOpenHandler(({ url: u, disposition, features }) => {
  if (/^naverliveconnector:/i.test(u)) return { action: "deny" };
  if (/^mailto:/i.test(u)) { shell.openExternal(u).catch(() => {}); return { action: "deny" }; }
  const from = (() => { try { return wc.getURL(); } catch { return ""; } })();
  if (!/^(https?:|about:blank)/i.test(u) && /^https?:/i.test(from)) return { action: "deny" }; // 웹페이지 → file:// · 내부 페이지 열기 차단
  if (/width=|height=/.test(features || "")) return { action: "allow", overrideBrowserWindowOptions: { autoHideMenuBar: true, parent: win, width: 520, height: 720 } }; // 로그인 팝업(구글 등)은 그대로 팝업으로
  if (disposition === "background-tab") createTab(u, false); else createTab(u, true); return { action: "deny" };
});
// 치지직 '확장 프로그램 설치' 연결 프로그램(naverliveconnector:) 호출은 윈도우 '앱 다운로드' 창만 띄우므로 막는다
app.on("web-contents-created", (_e, wc) => {
  const blk = (e, u) => { const s = typeof u === "string" ? u : (u && u.url) || ""; if (/^naverliveconnector:/i.test(s)) e.preventDefault(); else if (/^mailto:/i.test(s) && (!e.isMainFrame || e.isMainFrame)) { e.preventDefault(); shell.openExternal(s).catch(() => {}); } };
  PICK.contents(wc);
  wc.on("will-navigate", blk); wc.on("will-frame-navigate", blk); wc.on("will-redirect", blk);
});
// ── 계정(프로필): 계정마다 쿠키 · 로그인이 따로인 저장 공간. 앱 화면(새 탭 · 설정)은 늘 기본 공간에서 연다 ──
const DEF_PROFILE = { id: "default", name: "기본", color: "#7c5cf0" };
const curProfile = () => { const ps = settings.profiles && settings.profiles.length ? settings.profiles : [DEF_PROFILE]; return ps.find((p) => p.id === settings.profile) || ps[0]; };
const isWebUrl = (u) => /^https?:/i.test(u || "");
let setupSession = () => {}; const sesReady = new Set();
function webSession() {
  const id = curProfile().id; if (id === "default") return session.defaultSession;
  const s = session.fromPartition("persist:p_" + id);
  if (!sesReady.has(s)) { sesReady.add(s); try { setupSession(s); } catch (e) { console.error("[profile]", e?.message); } }
  return s;
}
const sessionFor = (u) => (isWebUrl(u) ? webSession() : session.defaultSession);
const needSwap = (wc, u) => { try { return isWebUrl(u) ? wc.session !== webSession() : /^chrome-extension:/i.test(u || "") && wc.session !== session.defaultSession; } catch { return false; } };
// 새 탭(기본 공간)에서 웹사이트로 가면, 지금 계정 공간의 화면으로 갈아 끼운다
function swapView(tab, url) {
  const old = tab.view; const { view } = makeView(url);
  tab.view = view; tab.url = url; wire(tab);
  if (old) { detach({ view: old }); setTimeout(() => { try { old.webContents.close(); } catch {} }, 0); }
  attach(tab); view.setVisible(tab.id === activeId || (split && (tab.id === split.a || tab.id === split.b)));
  view.webContents.loadURL(url).catch(() => {}); layout(); push();
}
function loadInTab(tab, url) { if (needSwap(tab.view.webContents, url)) swapView(tab, url); else tab.view.webContents.loadURL(url).catch(() => {}); }
function makeView(url) {
  const view = new WebContentsView({ webPreferences: { preload: path.join(__dirname, "preload-page.js"), sandbox: true, contextIsolation: true, spellcheck: true, navigateOnDragDrop: true, session: sessionFor(url) } });
  // Ctrl+휠 확대: 브라우저가 알려 주는 신호를 쓴다. 페이지에 휠 감지를 걸면 바쁜 사이트에서 스크롤이 멈춘다
  const zw = view.webContents; let zt = 0; zw.on("zoom-changed", (_e, d) => { if (zw.isDestroyed() || Date.now() - zt < 50) return; zt = Date.now(); setZoom(zw, zw.getZoomFactor() + (d === "in" ? 0.1 : -0.1)); });
  const wc = view.webContents;
  setPopupHandler(wc);
  return { view, wc, url };
}

function applyIslandFlag(wc) { try { if (wc && !wc.isDestroyed()) wc.executeJavaScript(`document.documentElement.dataset.isleHide=${settings.islandVis ? '"0"' : '"1"'};document.documentElement.dataset.isleLang="${I18N.lang}";window.dispatchEvent(new Event("isle-apply"))`).catch(() => {}); } catch {} }
function wire(tab) {
  const wc = tab.view.webContents;
  const upd = () => { tab.url = wc.getURL() || tab.url; tab.title = wc.getTitle() || tab.title; push(); };
  wc.on("page-title-updated", (_e, title) => { tab.title = title; push(); });
  wc.on("did-navigate", upd); wc.on("did-navigate-in-page", upd);
  wc.on("page-favicon-updated", (_e, f) => { tab.favicon = f[0]; push(); });
  wc.on("did-start-loading", () => { tab.loading = true; push(); });
  wc.on("did-stop-loading", () => { tab.loading = false; upd(); });
  wc.on("audio-state-changed", () => { tab.heard = Date.now(); push(); });
  wc.on("dom-ready", () => { applyIslandFlag(wc); applyZoom(wc); });
  wc.on("did-navigate", () => applyZoom(wc));
  wc.on("focus", () => { if (split && (tab.id === split.a || tab.id === split.b) && activeId !== tab.id) { activeId = tab.id; tab.lastActive = Date.now(); push(); } });
  wc.on("render-process-gone", () => { tab.title = "문제가 생겼어요 · 새로고침해 주세요"; push(); });
  wc.on("before-input-event", (e, input) => onKey(input, e));
  wc.on("will-navigate", (e, u) => { if (tab.view && tab.view.webContents === wc && needSwap(wc, u)) { e.preventDefault(); swapView(tab, u); } });
  wc.on("enter-html-full-screen", () => { fullscreenTab = true; win.setFullScreen(true); layout(); });
  wc.on("leave-html-full-screen", () => { fullscreenTab = false; win.setFullScreen(false); layout(); });
  wc.on("context-menu", (_e, p) => pageMenu(tab, p));
  wc.on("did-fail-load", (_e, code, desc, u, main) => {
    if (!main || code === -3) return;
    wc.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(`<meta charset=utf-8><title>${I18N.tr("페이지를 열 수 없어요")}</title><body style="font:15px system-ui;padding:12vh 12vw;color:#2a2550;background:#f6f4ff"><h2>${I18N.tr("페이지를 열 수 없어요")}</h2><p>${desc} (${code})</p><p style="color:#8a85b0;word-break:break-all">${u}</p>`));
  });
}

function attach(tab) { win.contentView.addChildView(tab.view); }
function detach(tab) { try { win.contentView.removeChildView(tab.view); } catch {} }

function createTab(input, select = true) {
  const url = input ? (looksLikeUrl(input) || /^data:/.test(input) || LOCAL.fromText(input) ? resolveInput(input) : input) : newTabUrl();
  const { view } = makeView(url);
  const tab = { id: nextId++, view, url, title: "", favicon: "", loading: true, sleeping: false, lastActive: Date.now() };
  tabs.push(tab); wire(tab);
  tab.view.webContents.loadURL(url).catch(() => {});
  if (select) selectTab(tab.id); else { attach(tab); tab.view.setVisible(false); }
  push();
  return tab;
}

/** 아직 불러오지 않은 탭: 이름과 아이콘만 있고, 누르면 wake() 가 연다 */
function restTab(url, info) { tabs.push({ id: nextId++, view: null, url, title: (info && info.t) || hnOf(url).replace(/^www\./, ""), favicon: (info && info.f) || "", loading: false, sleeping: true, lastActive: Date.now() }); push(); }
const tabInfo = () => Object.fromEntries(tabs.filter((t) => !t.music && /^https?:/.test(t.url || "")).slice(0, 200).map((t) => [t.url, { t: String(t.title || "").slice(0, 120), f: String(t.favicon || "").length < 2000 ? t.favicon : "" }]));
/** 저장해 둔 탭을 다시 연다. 마지막 것만 바로 불러온다 */
function restore(list, info) { list.forEach((u, i) => { const last = i === list.length - 1; if (last || settings.lazyTabs === false || !/^https?:/.test(u)) createTab(u, last); else restTab(u, info && info[u]); }); }
function wake(tab) {
  if (!tab.sleeping) return;
  const { view } = makeView(tab.url);
  tab.view = view; tab.sleeping = false; wire(tab); attach(tab);
  view.webContents.loadURL(tab.url).catch(() => {});
}

function selectTab(id) {
  const tab = tabs.find((t) => t.id === id);
  if (!tab) return;
  if (split && id !== split.a && id !== split.b) { if (activeId === split.b) split.b = id; else split.a = id; }
  if (tab.sleeping) wake(tab);
  for (const t of tabs) if (t.view && t !== tab && !(split && (t.id === split.a || t.id === split.b))) t.view.setVisible(false);
  if (!tab.view.webContents || !win.contentView.children.includes(tab.view)) attach(tab);
  tab.view.setVisible(true);
  activeId = id; tab.lastActive = Date.now();
  win.contentView.addChildView(tab.view); // 맨 위로
  if (split) for (const sid of [split.a, split.b]) { const o = tabs.find((x) => x.id === sid); if (!o || o === tab) continue; if (o.sleeping) wake(o); if (!win.contentView.children.includes(o.view)) attach(o); o.view.setVisible(true); win.contentView.addChildView(o.view); }
  layout(); tab.view.webContents.focus(); push();
}

const closedTabs = [];
function closeTab(id) {
  const i = tabs.findIndex((t) => t.id === id);
  if (i < 0) return;
  const [tab] = tabs.splice(i, 1);
  if (tab.url && !tab.music && /^(https?|file):/.test(tab.url)) { closedTabs.push(tab.url); if (closedTabs.length > 20) closedTabs.shift(); }
  if (tab.view) { detach(tab); try { tab.view.webContents.close(); } catch {} }
  let pref = null;
  if (split && (id === split.a || id === split.b)) { pref = id === split.a ? split.b : split.a; split = null; if (!tabs.some((x) => x.id === pref)) pref = null; }
  const vt = tabs.filter((q) => !q.music);
  if (!vt.length) { createTab(null, true); return; }
  if (id === activeId) selectTab(pref ?? vt[Math.min(i, vt.length - 1)].id); else { layout(); push(); }
}

// 안 보는 탭은 타이머·그리기를 줄이고, 소리 나는 탭·음악·분할 화면 탭은 그대로 둔다
function throttleTabs() {
  for (const t of tabs) {
    const wc = t.view && t.view.webContents; if (!wc || wc.isDestroyed()) continue;
    // 새 탭은 항상 평소대로 둔다 — 끄면 다른 탭으로 가도 '보이는 중'으로 남아 배경 영상과 소리가 계속 나온다
    const keep = !/newtab\.html/.test(t.url || "") && (t.id === activeId || t.music || (split && (t.id === split.a || t.id === split.b)) || wc.isCurrentlyAudible());
    try { wc.setBackgroundThrottling(!keep); } catch {}
  }
}
function sleepTabs() {
  const lim = (settings.sleepMin || 0) * 60000;
  if (!lim) return;
  for (const t of tabs) {
    if (t.id === activeId || t.music || t.sleeping || !t.view || (split && (t.id === split.a || t.id === split.b))) continue;
    const wc = t.view.webContents;
    if (wc.isDestroyed() || wc.isCurrentlyAudible() || wc.isLoading()) continue;
    if (Date.now() - Math.max(t.lastActive, t.heard || 0) < lim) continue; // 방금까지 소리가 났으면 곡과 곡 사이일 수 있다
    if (/^chrome-extension:/.test(t.url)) continue;
    detach(t); try { wc.close(); } catch {}
    t.view = null; t.sleeping = true;
  }
  push();
}

function navigate(text) {
  const m = AI_PREFIX.exec(text.trim());
  if (m) { void askSite({ q: m[1] }); return; }
  const t = active(); if (!t) return;
  const url = resolveInput(text);
  if (t.sleeping) wake(t);
  loadInTab(t, url);
  t.view.webContents.focus();
}

function switchProfile(id) {
  const ps = settings.profiles || []; if (!ps.some((p) => p.id === id) || id === curProfile().id) return false;
  const keep = (u) => u && !/^(data:|chrome-extension:)/.test(u) && !/shell\/settings\.html/.test(u);
  settings.tabInfo = { ...(settings.tabInfo || {}), ...tabInfo() }; settings.profTabs = { ...(settings.profTabs || {}), [curProfile().id]: tabs.filter((t) => !t.music).map((t) => t.url).filter(keep) };
  if (split) exitSplit();
  const old = tabs.filter((t) => !t.music && !/shell\/settings\.html/.test(t.url || "")).map((t) => t.id); // 설정 화면은 그대로 둔다
  settings.profile = id;
  const urls = (settings.profTabs[id] || []).filter(keep);
  if (urls.length) restore(urls, settings.tabInfo); else createTab(null, true);
  for (const tid of old) { const i = tabs.findIndex((t) => t.id === tid); if (i < 0) continue; const [t] = tabs.splice(i, 1); if (t.view) { detach(t); try { t.view.webContents.close(); } catch {} } }
  saveSettings(); layout(); push(); return true;
}
// ── 처음 켰을 때: 환영 · 화면 구성 · 쓰임새별 추천 설정 · 로그인 ──
let welcomeWin = null;
function openWelcome() {
  if (welcomeWin && !welcomeWin.isDestroyed()) { welcomeWin.focus(); return; }
  welcomeWin = new BrowserWindow({ parent: win, modal: true, width: 880, height: 600, resizable: false, minimizable: false, maximizable: false, frame: false, show: false, backgroundColor: nativeTheme.shouldUseDarkColors ? "#17151f" : "#fbfaff", icon: currentIcon(), webPreferences: { preload: path.join(__dirname, "preload-shell.js"), sandbox: true, contextIsolation: true } });
  welcomeWin.removeMenu();
  welcomeWin.once("ready-to-show", () => welcomeWin.show());
  welcomeWin.on("closed", () => { welcomeWin = null; if (!settings.onboarded) { settings.onboarded = true; saveSettings(); } });
  welcomeWin.loadFile(path.join(__dirname, "shell", "welcome.html")).catch(() => {});
}
function applyWelcome(ch) {
  ch = ch && typeof ch === "object" ? ch : {};
  const b = (k) => (typeof ch[k] === "boolean" ? ch[k] : undefined);
  for (const k of ["adblock", "ytAdskip", "chzzkMax", "restoreTabs", "lazyTabs", "suggest", "sysCard"]) if (b(k) !== undefined) settings[k] = b(k);
  if (typeof ch.sleep === "boolean") settings.sleepMin = ch.sleep ? 15 : 0;
  if (["claude", "chatgpt", "gemini"].includes(ch.aiSite)) settings.aiSite = ch.aiSite;
  if (["system", "light", "dark"].includes(ch.theme)) { settings.theme = ch.theme; applyTheme(); }
  if (["left", "right"].includes(ch.side)) settings.layout = ch.side;
  if (MODES.includes(ch.layout)) setLayoutMode(ch.layout);
  if (typeof ch.name === "string" && ch.name.trim()) { const ps = settings.profiles && settings.profiles.length ? settings.profiles : [DEF_PROFILE]; settings.profiles = ps.map((p) => p.id === "default" ? { ...p, name: ch.name.trim().slice(0, 20) } : p); }
  settings.onboarded = true; saveSettings(); layout(); push();
  const LOGIN = { google: "https://accounts.google.com/ServiceLogin?continue=https://www.youtube.com/", naver: "https://nid.naver.com/nidlogin.login?url=https://chzzk.naver.com/" };
  const ls = Array.isArray(ch.logins) ? ch.logins.filter((k) => LOGIN[k]) : [];
  ls.forEach((k, i) => createTab(LOGIN[k], i === 0));
  return true;
}
function setLayoutMode(m) {
  if (m === "left" || m === "right") { settings.layout = m; m = "vertical"; } else if (m === "auto") m = "zen";
  if (!MODES.includes(m)) return;
  settings.layoutMode = m; leftHover = false; barOpen = false;
  if (isSide(m)) { leftOpen = true; settings.leftPinned = true; }
  saveSettings(); layout(); push();
}
function openLeft(on) { leftOpen = on; settings.leftPinned = on; saveSettings(); layout(); push(); }
function openSidebar(on, tab) { sidebarOpen = on; if (tab) sbTab = tab; if (on && sbTab === "ai") ensureAI(settings.aiSite || "claude"); layout(); push(); }

// ♪ 음악 모드: 지금 보던 유튜브 영상을 '보이지 않는 재생 탭'으로 넘겨서, 다른 사이트로 가도 음악이 계속 나오게 한다
const ytId = (u) => { try { const x = new URL(u); return x.searchParams.get("v") || (x.pathname.match(/\/shorts\/([\w-]{11})/) || [])[1] || ""; } catch { return ""; } };
async function startMusic() {
  const t = active(), wc = t?.view?.webContents;
  let fresh = false;
  if (wc && !wc.isDestroyed() && /^https:\/\/(www\.|m\.|music\.)?youtube\.com\/(watch|shorts)/.test(t.url || "")) {
    const id = ytId(t.url), mt = tabs.find((x) => x.music);
    let cur = null;
    try { cur = await wc.executeJavaScript("(()=>{const v=document.querySelector('video');if(!v)return null;const r={t:Math.floor(v.currentTime||0)};v.pause();return r})()"); } catch {}
    if (!mt || ytId(mt.url) !== id) {
      if (mt) closeTab(mt.id);
      const u = new URL(t.url); u.searchParams.set("t", (cur?.t || 0) + "s");
      const nt = createTab(u.href, false); nt.music = true; nt.view.setVisible(false); fresh = true;
      const mark = () => { try { nt.view.webContents.executeJavaScript("document.documentElement.setAttribute('data-isle-music','1')").catch(() => {}); } catch {} };
      nt.view.webContents.on("dom-ready", mark); nt.view.webContents.on("did-navigate", mark); nt.view.webContents.on("did-navigate-in-page", mark);
      push();
    } else { try { mt.view.webContents.executeJavaScript("document.querySelector('video')?.play()"); } catch {} }
  }
  openSidebar(true, "isle");
  setTimeout(() => { try { panelView?.webContents.executeJavaScript("window.dispatchEvent(new Event('isle-music'))"); } catch {} }, fresh ? 3500 : 350);
}

// 새 탭에서 넣은 바로가기를 왼쪽 바에서도 쓰려고, 확장 저장소(섬 패널 화면)에서 읽어 온다
async function refreshShortcuts() {
  try {
    if (!panelView || panelView.webContents.isDestroyed()) return;
    const r = await panelView.webContents.executeJavaScript("chrome.storage.local.get('newtabSettings').then(r=>(r.newtabSettings&&r.newtabSettings.shortcuts)||[])");
    const list = (Array.isArray(r) ? r : []).filter((x) => x && /^https?:\/\//i.test(x.url || "")).map((x) => ({ name: String(x.name || "").slice(0, 24), url: x.url }));
    if (JSON.stringify(list) !== JSON.stringify(shortcuts)) { shortcuts = list; push(); }
  } catch {}
}
async function addShortcut() {
  const t = active(); if (!t || !/^https?:\/\//i.test(t.url || "")) return false;
  const name = (t.title || new URL(t.url).hostname).replace(/\s*[-|·]\s*.*$/, "").slice(0, 24) || new URL(t.url).hostname;
  try {
    await panelView.webContents.executeJavaScript(`chrome.storage.local.get('newtabSettings').then(r=>{const s=r.newtabSettings||{};s.shortcuts=Array.isArray(s.shortcuts)?s.shortcuts:[];if(!s.shortcuts.some(x=>x.url===${JSON.stringify(t.url)}))s.shortcuts.push({name:${JSON.stringify(name)},url:${JSON.stringify(t.url)}});return chrome.storage.local.set({newtabSettings:s})})`);
    await refreshShortcuts(); return true;
  } catch { return false; }
}

// ── AI: Claude · ChatGPT · Gemini 사이트를 오른쪽 사이드바에 그대로 띄운다 ──
const AI_SITES = { claude: "https://claude.ai/new", chatgpt: "https://chatgpt.com/", gemini: "https://gemini.google.com/app" };
function ensureAI(site) {
  if (!AI_SITES[site]) site = "claude";
  if (!aiViews[site]) {
    const v = new WebContentsView({ webPreferences: { sandbox: true, contextIsolation: true, spellcheck: true } });
    v.setVisible(false); v.setBorderRadius?.(10);
    setPopupHandler(v.webContents);
    v.webContents.on("before-input-event", (e, i) => onKey(i, e));
    v.webContents.loadURL(AI_SITES[site]).catch(() => {});
    win.contentView.addChildView(v); aiViews[site] = v;
  }
  return aiViews[site];
}
function showAI(site) {
  if (!AI_SITES[site]) site = settings.aiSite || "claude";
  settings.aiSite = site; saveSettings(); ensureAI(site); openSidebar(true, "ai");
}
const AI_MODE = { explain: "다음 글을 쉽게 설명해 줘.", translate: "다음 글을 자연스럽게 번역해 줘 (한국어면 영어로, 그 외는 한국어로).", summarize: "다음 글을 핵심만 요약해 줘.", polish: "다음 글을 의미는 그대로 두고 자연스럽게 다듬어 줘. 다듬은 글만 보여 줘." };
async function askSite(req) {
  const t = active(), pg = t && /^https?:/.test(t.url || "") ? `${t.title ? t.title + " — " : ""}${t.url}` : "";
  let text = req.q || "";
  if (req.mode === "yt") text = `${I18N.tr("이 유튜브 영상을 요약해 줘. 맨 위에 한 줄 결론, 이어서 핵심 5~8개를 시간과 함께 불릿으로 정리해 줘.")}\n${t?.url || ""}`;
  else if (req.selection) text = `${AI_MODE[req.mode] || AI_MODE.explain}\n\n"""\n${req.selection}\n"""`;
  else if (req.mode === "page") text = I18N.tr(`이 페이지를 요약해 줘: ${pg}`);
  if (!text) return showAI();
  const site = settings.aiSite || "claude";
  showAI(site);
  const v = aiViews[site], wc = v.webContents;
  if (site !== "gemini" && text.length < 1500) { wc.loadURL((site === "claude" ? "https://claude.ai/new?q=" : "https://chatgpt.com/?q=") + encodeURIComponent(text)).catch(() => {}); return; }
  // 긴 글 · 제미나이: 사이트를 열고 붙여 넣기
  clipboard.writeText(text);
  const go = () => setTimeout(() => { try { wc.focus(); wc.paste(); } catch {} }, 2500);
  if (!/^https:\/\/(claude\.ai|chatgpt\.com|gemini\.google\.com)/.test(wc.getURL())) { wc.loadURL(AI_SITES[site]).catch(() => {}); wc.once("did-finish-load", go); } else { wc.loadURL(AI_SITES[site]).catch(() => {}); wc.once("did-finish-load", go); }
}
function exitSplit() {
  if (!split) return;
  const keep = activeId, other = tabs.find((t) => t.id === (split.a === keep ? split.b : split.a));
  split = null;
  if (other?.view) other.view.setVisible(false);
  layout(); push();
}
function startSplit(partnerId) {
  let p = tabs.find((t) => t.id === partnerId && t.id !== activeId);
  if (!p) p = tabs.filter((t) => t.id !== activeId && !t.music).sort((x, y) => y.lastActive - x.lastActive)[0];
  if (!p) p = createTab(null, false);
  split = { a: activeId, b: p.id, ratio: 0.5 };
  selectTab(activeId);
}
function openLinkSplit(url) { const t = createTab(url, false); split = { a: activeId, b: t.id, ratio: 0.5 }; selectTab(activeId); }
const hostOf = (u) => { try { return new URL(u).host; } catch { return ""; } };
function applyZoom(wc) { try { if (wc.isDestroyed()) return; const z = (settings.zoom || {})[hostOf(wc.getURL())]; wc.setZoomFactor(z || 1); } catch {} }
function setZoom(wc, f) {
  if (!wc || wc.isDestroyed()) return;
  f = Math.min(3, Math.max(0.25, Math.round(f * 100) / 100)); wc.setZoomFactor(f);
  const h = hostOf(wc.getURL());
  if (h) { settings.zoom = { ...(settings.zoom || {}) }; if (f === 1) delete settings.zoom[h]; else settings.zoom[h] = f; saveSettings(); }
  push();
}

// ── 단축키 ───────────────────────────────────────────────────
function onKey(input, e) {
  if (input.type !== "keyDown") return;
  const c = input.control || input.meta, k = input.key.toLowerCase();
  const t = active();
  const wc = t?.view?.webContents;
  const stop = () => e.preventDefault();
  if (c && !input.shift && k === "t") { stop(); createTab(null, true); focusUrl(); }
  else if (c && input.shift && k === "t") { stop(); const u = closedTabs.pop(); if (u) createTab(u, true); }
  else if (c && !input.shift && k === "w") { stop(); closeTab(activeId); }
  else if (c && !input.shift && k === "o") { stop(); void openFile(); }
  else if (c && !input.shift && k === "l") { stop(); focusUrl(); }
  else if ((c && k === "r") || k === "f5") { stop(); if (input.shift) wc?.reloadIgnoringCache(); else wc?.reload(); }
  else if (c && k === "b") { stop(); if (!isSide(mode()) || !leftFits()) toggleLeftOverlay(); else openLeft(!leftOpen); }
  else if (c && input.shift && k === "a") { stop(); openSidebar(!(sidebarOpen && sbTab === "ai"), "ai"); }
  else if (input.alt && k === "arrowleft") { stop(); wc?.navigationHistory.goBack(); }
  else if (input.alt && k === "arrowright") { stop(); wc?.navigationHistory.goForward(); }
  else if (c && k === "tab") { stop(); const vt = tabs.filter((x) => !x.music), i = vt.findIndex((x) => x.id === activeId); selectTab(vt[(i + (input.shift ? vt.length - 1 : 1)) % vt.length].id); }
  else if (c && /^[1-8]$/.test(k)) { stop(); const x = tabs.filter((q) => !q.music)[Number(k) - 1]; if (x) selectTab(x.id); }
  else if (c && k === "9") { stop(); { const vt = tabs.filter((q) => !q.music); selectTab(vt[vt.length - 1].id); } }
  else if (k === "f12" || (c && input.shift && k === "i")) { stop(); wc?.toggleDevTools(); }
  else if (c && k === "f") { stop(); if (shellWC && !shellWC.isDestroyed()) { shellWC.focus(); shellWC.send("find-open"); } }
  else if (c && (k === "+" || k === "=")) { stop(); setZoom(wc, (wc?.getZoomFactor() || 1) + 0.1); }
  else if (c && k === "-") { stop(); setZoom(wc, (wc?.getZoomFactor() || 1) - 0.1); }
  else if (c && k === "0") { stop(); setZoom(wc, 1); }
  else if (c && input.shift && k === "s") { stop(); split ? exitSplit() : startSplit(); }
  else if (c && input.shift && k === "m") { stop(); openSidebar(!(sidebarOpen && sbTab === "isle"), "isle"); }
}

// ── 우클릭 메뉴 (선택한 글 → AI) ────────────────────────────
/** 글자나 단추에 덮인 그림(썸네일 · 게시물 사진)도 찾는다: 누른 자리 아래에 있는 그림의 주소 */
const IMG_UNDER = (x, y) => `(()=>{for(const e of document.elementsFromPoint(${x},${y})){const r=e.getBoundingClientRect();if(r.width<48||r.height<48)continue;if(e.tagName==="IMG"&&(e.currentSrc||e.src))return e.currentSrc||e.src;const m=/url\\(["']?(https?:[^"')]+)/.exec(getComputedStyle(e).backgroundImage);if(m&&e!==document.body&&e!==document.documentElement&&r.width<innerWidth*.95)return m[1]}return ""})()`;
/** 그림을 클립보드로. 원본을 받아 PNG 로 넣고, 받지 못하면(blob · SVG …) 화면에 보이는 것을 그대로 복사한다 */
async function copyImage(wc, p, src, direct) {
  try {
    const r = await wc.session.fetch(src, { credentials: "include", headers: { Referer: wc.getURL() } }); if (!r.ok) throw new Error("http " + r.status);
    const b = Buffer.from(await r.arrayBuffer()); if (b.length > 40e6) throw new Error("size");
    let im = nativeImage.createFromBuffer(b); // PNG · JPEG 는 바로, WebP · AVIF 는 화면 엔진으로 푼다
    if (im.isEmpty()) im = nativeImage.createFromDataURL(await shellWC.executeJavaScript(`(async()=>{const u=Uint8Array.from(atob(${JSON.stringify(b.toString("base64"))}),c=>c.charCodeAt(0)),i=await createImageBitmap(new Blob([u])),c=document.createElement("canvas");c.width=i.width;c.height=i.height;c.getContext("2d").drawImage(i,0,0);return c.toDataURL("image/png")})()`));
    if (im.isEmpty()) throw new Error("decode");
    await clipboard.write([new ClipboardItem({ "image/png": new Blob([im.toPNG()], { type: "image/png" }) })]); return true;
  } catch (e) { if (direct && !wc.isDestroyed()) { wc.copyImageAt(p.x, p.y); return true; }
    dialog.showMessageBox(win, { type: "info", message: "이 이미지는 복사하지 못했어요.", detail: "사이트가 막아 둔 이미지일 수 있어요. 이미지 저장을 써 보세요." }).catch(() => {}); return false; }
}
async function openFile() { // Ctrl+O · 우클릭 메뉴
  const r = await dialog.showOpenDialog(win, { title: "파일 열기", properties: ["openFile"], filters: [{ name: "웹페이지 · 문서 · 그림", extensions: LOCAL.EXTS }] });
  if (!r.canceled) openLocal(LOCAL.fromPath(r.filePaths[0]));
}
function openLocal(u) { if (!u) return false; const a = active(); if (a && a.view && /newtab\.html/.test(a.url || "")) loadInTab(a, u); else createTab(u, true); return true; }
async function pageMenu(tab, p) {
  const wc = tab.view.webContents, direct = p.mediaType === "image" && !!p.srcURL && p.hasImageContents !== false;
  let img = p.mediaType === "image" ? p.srcURL : "";
  if (!img && /^(none|image)$/.test(p.mediaType) && !p.isEditable && !(p.selectionText || "").trim()) try { const z = wc.getZoomFactor() || 1; img = await Promise.race([wc.executeJavaScript(IMG_UNDER(p.x / z, p.y / z)), new Promise((ok) => setTimeout(ok, 250, ""))]) || ""; } catch {}
  if (wc.isDestroyed()) return;
  const items = [];
  const sel = (p.selectionText || "").trim();
  if (sel) {
    const ask = (mode) => { void askSite({ mode, selection: sel.slice(0, 8000) }); };
    items.push({ label: "AI로 설명", click: () => ask("explain") }, { label: "AI로 번역", click: () => ask("translate") }, { label: "AI로 요약", click: () => ask("summarize") }, { label: "AI로 다듬기", click: () => ask("polish") }, { type: "separator" });
    items.push({ label: "복사", role: "copy" }, { label: `"${sel.slice(0, 18)}${sel.length > 18 ? "…" : ""}" 검색`, click: () => createTab(settings.searchEngine.replace("%s", encodeURIComponent(sel)), true) }, { type: "separator" });
  }
  if (p.linkURL) items.push({ label: "새 탭에서 링크 열기", click: () => createTab(p.linkURL, false) }, { label: "링크 주소 복사", click: () => clipboard.writeText(p.linkURL) }, { type: "separator" });
  if (img) items.push({ label: "이미지 복사", click: () => { void copyImage(wc, p, img, direct); } }, { label: "이미지 저장", click: () => wc.downloadURL(img) }, { label: "이미지 주소 복사", click: () => clipboard.writeText(img) }, { label: "새 탭에서 이미지 열기", click: () => createTab(img, true) }, { type: "separator" });
  if (p.isEditable) items.push({ role: "cut", label: "잘라내기" }, { role: "copy", label: "복사" }, { role: "paste", label: "붙여넣기" }, { role: "selectAll", label: "전체 선택" }, { type: "separator" });
  if (!sel && !p.linkURL && !p.isEditable) items.push({ label: "뒤로", enabled: wc.navigationHistory.canGoBack(), click: () => wc.navigationHistory.goBack() }, { label: "앞으로", enabled: wc.navigationHistory.canGoForward(), click: () => wc.navigationHistory.goForward() }, { label: "새로고침", click: () => wc.reload() }, { label: "파일 열기", accelerator: "Ctrl+O", registerAccelerator: false, click: () => { void openFile(); } }, { type: "separator" });
  if (p.linkURL) items.unshift({ label: "링크를 옆 화면에서 열기", click: () => openLinkSplit(p.linkURL) }, { type: "separator" });
  if (!sel) items.push({ label: "이 페이지를 AI에게 물어보기", click: () => { void askSite({ mode: "page" }); } });
  items.push({ label: "검사", click: () => wc.inspectElement(p.x, p.y) });
  Menu.buildFromTemplate(items).popup({ window: win });
}


// ── 네트워크 규칙: 확장 페이지의 유튜브 퍼가기(Referer) · 프레임 차단 해제 + 광고 차단을 한 곳에서 ──
const STRIP = new Set(["x-frame-options", "content-security-policy", "content-security-policy-report-only", "cross-origin-embedder-policy", "cross-origin-opener-policy", "cross-origin-resource-policy"]);
const isExtUrl = (u) => typeof u === "string" && u.startsWith("chrome-extension://");
const FRAME_HOSTS = /(^|\.)(youtube\.com|youtube-nocookie\.com|chatgpt\.com|openai\.com|claude\.ai|gemini\.google\.com|google\.com|perplexity\.ai|grok\.com|deepseek\.com|copilot\.microsoft\.com|mistral\.ai|wrtn\.ai|meta\.ai|qwen\.ai|kimi\.com|poe\.com|huggingface\.co|naver\.com|chzzk\.naver\.com)$/;
const hnOf = (u) => { try { return new URL(u).hostname.toLowerCase(); } catch { return ""; } };
let allowCache = { raw: null, list: [] };
function adAllowed(d) { // 광고 차단 예외 사이트 (설정에서 편집) — 그 사이트의 페이지가 보내는 요청은 차단하지 않는다
  const raw = settings.adAllow || ""; if (allowCache.raw !== raw) allowCache = { raw, list: raw.split(/[\s,]+/).map((x) => x.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "")).filter(Boolean) };
  if (!allowCache.list.length) return false;
  let page = ""; try { page = hnOf(d.webContents && d.webContents.getURL && d.webContents.getURL()); } catch {}
  const hs = [page, hnOf(d.referrer), d.resourceType === "mainFrame" ? hnOf(d.url) : ""];
  return hs.some((h) => h && allowCache.list.some((a) => h === a || h.endsWith("." + a)));
}
// 유튜브 페이지(다른 사이트에 넣은 유튜브 포함)가 보내는 요청 — '유튜브 광고 제거'가 꺼져 있거나 쉬는 중이면 하나도 막지 않는다
const YTH = /(^|\.)(youtube(-nocookie)?\.com|youtu\.be)$/;
function ytFree(d) {
  if (settings.ytAdskip && !ytPaused()) return false;
  try { if (YTH.test(hnOf(d.url)) || YTH.test(hnOf(d.referrer))) return true; } catch {}
  try { for (let f = d.frame; f; f = f.parent) if (YTH.test(hnOf(f.url))) return true; } catch {}
  try { return YTH.test(hnOf(d.webContents && d.webContents.getURL && d.webContents.getURL())); } catch { return false; }
}
const CHZ = /(^|\.)chzzk\.naver\.com$/i;
function fromChzzk(d) { // 치지직 페이지가 보낸 요청(광고 감지용 요청 포함)은 막지 않는다 — 막히면 '광고 차단' 안내·저화질이 된다
  try { if (CHZ.test(hnOf(d.url))) return true; if (CHZ.test(hnOf(d.referrer))) return true; return CHZ.test(hnOf(d.webContents && d.webContents.getURL && d.webContents.getURL())); } catch { return false; }
}
const APP_REFERER = "https://kr.isle.browser/";
const FILE_BASE = require("url").pathToFileURL(__dirname).href + "/";
function installNet(ses = session.defaultSession) {
  const wr = ses.webRequest;
  const fromExt = (d) => { try { return isExtUrl(d.frame?.parent?.url) || isExtUrl(d.referrer) || isExtUrl(d.webContents?.getURL()); } catch { return false; } };
  // 새 탭 배경으로 튼 유튜브 영상이 유튜브 계정의 시청 기록에 남지 않게, 배경 창에서 보내는 시청 알림만 막는다
  const bgWatch = (d) => { if (!/^https:\/\/[\w.-]*youtube\.com\/api\/stats\/(playback|delayplay|watchtime)\b/.test(d.url)) return false; try { for (let f = d.frame; f; f = f.parent) if (String(f.name).startsWith("isle-bg")) return true; } catch {} return false; };
  // 치지직 낮은 화질 → 최고 화질 (lib/chzq.js)
  const chzPick = require("./lib/chzq.js").make(async (u) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 1200); try { const r = await ses.fetch(u, { signal: c.signal, headers: { Referer: "https://chzzk.naver.com/" } }); return r.ok ? await r.text() : null; } finally { clearTimeout(t); } });
  const VIDEO = /^https:\/\/[\w.-]+\.googlevideo\.com\/videoplayback/;
  wr.onBeforeRequest({ urls: ["<all_urls>"] }, (d, cb) => {
    if (VIDEO.test(d.url)) return cb({}); // 유튜브 영상 조각은 바로 보낸다
    if (/^file:/i.test(d.url)) { let pg = ""; try { pg = d.webContents.getURL(); } catch {} return cb(LOCAL.blocked(d, pg, FILE_BASE) ? { cancel: true } : {}); }
    if (bgWatch(d)) return cb({ cancel: true });
    if (settings.chzzkMax !== false && /chunklist[^/]*\.m3u8/.test(d.url) && fromChzzk(d)) return void chzPick(d.url).then((u) => cb(u ? { redirectURL: u } : {}), () => cb({}));
    // 치지직은 광고 요청이 막히면 '광고 차단' 안내를 띄운다 — 요청은 통과시키고 광고 응답만 crackle 이 광고 없는 응답으로 바꾼다
    if (settings.chzzkMax !== false && fromChzzk(d)) return cb({});
    return blocker && settings.adblock !== false && !adAllowed(d) && !ytFree(d) ? blocker.onBeforeRequest(d, cb) : cb({});
  });
  // Electron 은 이 자리에 함수를 하나만 둔다(두 번째를 걸면 첫 번째가 사라짐) → 치지직 · 유튜브 퍼가기를 한 함수에서 처리
  wr.onBeforeSendHeaders({ urls: ["https://accounts.google.com/*", "https://accounts.youtube.com/*", "*://chzzk.naver.com/*", "*://*.chzzk.naver.com/*", "*://*.pstatic.net/*", "*://*.navercdn.com/*", "*://www.youtube.com/embed/*", "*://youtube.com/embed/*", "*://www.youtube-nocookie.com/embed/*"] }, (d, cb) => {
    if (isLogin(d.url)) { const h = { ...d.requestHeaders }; for (const k of Object.keys(h)) if (k.toLowerCase() === "user-agent") delete h[k]; h["User-Agent"] = REAL_UA; return cb({ requestHeaders: h }); }
    if (/(^|\.)youtube(-nocookie)?\.com$/i.test(hnOf(d.url))) {
      // 유튜브 안내대로 앱 이름(appId)을 주소 모양으로 보낸다. 비어 있거나 주소가 아니면 '오류 153'
      if (d.resourceType === "subFrame" && fromExt(d)) { const h = {}; for (const [k, v] of Object.entries(d.requestHeaders)) if (k.toLowerCase() !== "referer") h[k] = v; h.Referer = APP_REFERER; return cb({ requestHeaders: h }); }
      return cb({});
    }
    if (settings.chzzkMax === false) return cb({});
    const h = { ...d.requestHeaders }, cr = (/Chrome\/([\d.]+)/.exec(h["User-Agent"] || "") || [0, "130.0.0.0"])[1], cm = cr.split(".")[0];
    // 치지직은 Chrome·Edge·Whale 에만 '그리드(확장 프로그램) 설치'를 요구한다 → 같은 엔진의 Opera 로 보이게 한다
    h["User-Agent"] = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${cr} Safari/537.36 OPR/${Math.max(100, cm - 15)}.0.0.0`;
    if (h["sec-ch-ua"]) h["sec-ch-ua"] = `"Chromium";v="${cm}", "Not.A/Brand";v="24", "Opera";v="${Math.max(100, cm - 15)}"`;
    if (h["sec-ch-ua-platform"]) h["sec-ch-ua-platform"] = '"Windows"';
    cb({ requestHeaders: h });
  });
  // 문서 응답만 본다. 영상 조각 · 그림 · 스크립트까지 모두 거치면 요청마다 늦어진다
  wr.onHeadersReceived({ urls: ["<all_urls>"], types: ["mainFrame", "subFrame"] }, (d, cb) => {
    // 내려받는 파일(첨부 · 실행 파일 등) 응답은 손대지 않는다 — 헤더를 고치면 ERR_INVALID_RESPONSE 로 다운로드가 깨진다
    const h = d.responseHeaders || {}, hv = (k) => { for (const x of Object.keys(h)) if (x.toLowerCase() === k) return String((h[x] || [])[0] || ""); return ""; };
    if (/attachment/i.test(hv("content-disposition")) || /^application\/(octet-stream|x-msdownload|x-msi|zip|x-zip-compressed|x-7z-compressed|x-rar)/i.test(hv("content-type")) || /(^|\.)githubusercontent\.com$/i.test(hnOf(d.url))) return cb({});
    let mine = null;
    if (d.resourceType === "subFrame" && fromExt(d)) {
      let host = ""; try { host = new URL(d.url).hostname; } catch {}
      if (FRAME_HOSTS.test(host)) { mine = {}; for (const [k, v] of Object.entries(d.responseHeaders || {})) if (!STRIP.has(k.toLowerCase())) mine[k] = v; }
    }
    if (blocker && settings.adblock !== false && !adAllowed(d) && !ytFree(d) && !(settings.chzzkMax !== false && fromChzzk(d))) {
      const d2 = mine ? { ...d, responseHeaders: mine } : d;
      return blocker.onHeadersReceived(d2, (r) => cb(r && r.responseHeaders ? r : mine ? { responseHeaders: mine } : r || {}));
    }
    cb(mine ? { responseHeaders: mine } : {});
  });
}


// ── 테마 (시스템 / 밝게 / 어둡게) ──
const I18N = require("./lib/i18n");
// 언어를 바꾸면 열려 있는 우리 화면(막대 · 새 탭 · 설정 · 음악 …)만 다시 그린다. 웹사이트 탭은 건드리지 않는다
function applyLang() {
  const was = I18N.lang; if (I18N.set(settings.lang, app.getLocale()) === was) return;
  const own = /^file:.*\/shell\/(settings|stellive|music|mini|newtab)\.html|^chrome-extension:.*\/newtab\.html/;
  for (const w of [shellWC, leftWC, barWC, dlWC, panelView && panelView.webContents, ...tabs.map((t) => t.view && t.view.webContents)]) { try { if (w && !w.isDestroyed() && (own.test(w.getURL()) || w === shellWC || w === leftWC || w === barWC || w === dlWC || (panelView && w === panelView.webContents))) w.reload(); } catch {} }
  for (const t of tabs) applyIslandFlag(t.view?.webContents);
  setTimeout(push, 400); setTimeout(push, 1200);
}
function applyTheme() {
  nativeTheme.themeSource = ["light", "dark"].includes(settings.theme) ? settings.theme : "system";
  try { win?.setTitleBarOverlay({ color: "#00000000", symbolColor: nativeTheme.shouldUseDarkColors ? "#e6e2ff" : "#2a2550", height: TOP_H }); } catch {}
}
nativeTheme.on("updated", () => applyTheme());

// ── 앱 아이콘 (바꿀 수 있어요) ──────────────────────────────
const ICON_DEFAULT = () => path.join(__dirname, "shell", "icon.png");
const ICON_USER = () => path.join(app.getPath("userData"), "app-icon.png");
function currentIcon() {
  try { if (settings.appIcon && fs.existsSync(ICON_USER())) { const i = nativeImage.createFromPath(ICON_USER()); if (!i.isEmpty()) return i; } } catch {}
  return nativeImage.createFromPath(ICON_DEFAULT());
}
function iconInfo() { const i = currentIcon(); return { custom: !!settings.appIcon, dataUrl: i.resize({ width: 96, height: 96 }).toDataURL() }; }

// ── 기본 브라우저 등록 ────────────────────────────
const { execFile } = require("child_process");
const reg = (...a) => new Promise((res) => execFile("reg", a, { windowsHide: true }, (e) => res(!e)));
async function registerDefaultBrowser() {
  if (MAC) { // macOS 가 바꿀지 한 번 더 묻는다
    const ok = app.setAsDefaultProtocolClient("http"); app.setAsDefaultProtocolClient("https");
    return { ok, msg: ok ? "macOS 확인 창에서 '섬 브라우저 사용'을 눌러 주세요" : "등록 중 오류가 났어요" };
  }
  if (LINUX) { // deb 로 설치했을 때만 시스템에 등록 파일(isle-browser.desktop)이 있다
    if (!["/usr/share/applications", "/usr/local/share/applications"].some((d) => fs.existsSync(path.join(d, "isle-browser.desktop")))) return { ok: false, msg: "deb 파일로 설치했을 때만 쓸 수 있어요" };
    const ok = await new Promise((res) => execFile("xdg-settings", ["set", "default-web-browser", "isle-browser.desktop"], (e) => res(!e)));
    return { ok, msg: ok ? "기본 브라우저로 설정했어요" : "등록 중 오류가 났어요" };
  }
  const exe = process.execPath, packaged = app.isPackaged;
  const cmd = packaged ? `"${exe}" "%1"` : `"${exe}" "${__dirname}" "%1"`;
  const ico = packaged ? `${exe},0` : `${exe},0`;
  const K = "HKCU\\Software";
  const ops = [
    [`${K}\\Classes\\IsleBrowserURL`, "/ve", "/d", "섬 브라우저 URL"], [`${K}\\Classes\\IsleBrowserURL`, "/v", "URL Protocol", "/d", ""],
    [`${K}\\Classes\\IsleBrowserURL\\DefaultIcon`, "/ve", "/d", ico],
    [`${K}\\Classes\\IsleBrowserURL\\shell\\open\\command`, "/ve", "/d", cmd],
    [`${K}\\Classes\\IsleBrowserHTML`, "/ve", "/d", "섬 브라우저 문서"],
    [`${K}\\Classes\\IsleBrowserHTML\\shell\\open\\command`, "/ve", "/d", cmd],
    [`${K}\\Clients\\StartMenuInternet\\IsleBrowser`, "/ve", "/d", "섬 브라우저"],
    [`${K}\\Clients\\StartMenuInternet\\IsleBrowser\\DefaultIcon`, "/ve", "/d", ico],
    [`${K}\\Clients\\StartMenuInternet\\IsleBrowser\\shell\\open\\command`, "/ve", "/d", packaged ? `"${exe}"` : `"${exe}" "${__dirname}"`],
    [`${K}\\Clients\\StartMenuInternet\\IsleBrowser\\Capabilities`, "/v", "ApplicationName", "/d", "섬 브라우저"],
    [`${K}\\Clients\\StartMenuInternet\\IsleBrowser\\Capabilities`, "/v", "ApplicationDescription", "/d", "섬 브라우저"],
    [`${K}\\Clients\\StartMenuInternet\\IsleBrowser\\Capabilities\\URLAssociations`, "/v", "http", "/d", "IsleBrowserURL"],
    [`${K}\\Clients\\StartMenuInternet\\IsleBrowser\\Capabilities\\URLAssociations`, "/v", "https", "/d", "IsleBrowserURL"],
    [`${K}\\Clients\\StartMenuInternet\\IsleBrowser\\Capabilities\\FileAssociations`, "/v", ".html", "/d", "IsleBrowserHTML"],
    [`${K}\\Clients\\StartMenuInternet\\IsleBrowser\\Capabilities\\FileAssociations`, "/v", ".htm", "/d", "IsleBrowserHTML"],
    [`${K}\\RegisteredApplications`, "/v", "IsleBrowser", "/d", "Software\\Clients\\StartMenuInternet\\IsleBrowser\\Capabilities"],
  ];
  let ok = true;
  for (const o of ops) ok = (await reg("add", o[0], ...o.slice(1), "/f")) && ok;
  try { app.setAsDefaultProtocolClient("http"); app.setAsDefaultProtocolClient("https"); } catch {}
  shell.openExternal("ms-settings:defaultapps");
  return { ok, msg: ok ? "등록했어요. 열린 Windows 설정에서 '섬 브라우저'를 기본 웹 브라우저로 골라 주세요" : "등록 중 오류가 났어요" };
}

// ── 광고 차단 (규칙: uBlock Origin · EasyList, 받기와 갱신은 lib/ubo.js) ──────
let uboTimer = null, uboBusy = false;
const uboFile = () => path.join(app.getPath("userData"), "adblock-rules3.bin");
function uboUse() {
  const { ElectronBlocker } = require("@ghostery/adblocker-electron");
  const b = require("./lib/ubo.js").load(uboFile(), ElectronBlocker);
  let bt = null; b.on("request-blocked", () => { blocked++; if (!bt) bt = setTimeout(() => { bt = null; push(); }, 1000); });
  if (settings.adblock) blocker = b;
}
async function uboUpdate(force) { // 12시간마다 새 규칙을 받는다. 유튜브처럼 자주 바뀌는 곳은 규칙이 오래되면 막힌다
  if (uboBusy || !settings.adblock) return; const U = require("./lib/ubo.js");
  if (U.age(uboFile()) < (force ? 30 * 60e3 : 12 * 3600e3)) return;
  uboBusy = true;
  try {
    const yt = await U.update(uboFile(), (u, o) => net.fetch(u, o)); uboUse();
    if (yt && yt !== settings.ytRule) { settings.ytRule = yt; settings.ytPause = 0; saveSettings(); } // 유튜브 규칙이 새로 나왔으면 쉬는 것을 끝내고 다시 해 본다
  } catch (e) { console.error("[adblock]", e?.message || e); } finally { uboBusy = false; }
}
async function setupAdblock() {
  if (!settings.adblock) return;
  try { uboUse(); } catch (e) { if (e?.code !== "ENOENT") { console.error("[adblock]", e?.message || e); try { fs.unlinkSync(uboFile()); } catch {} } }
  for (const f of ["adblock-engine.bin", "adblock-ubo.bin", "adblock-rules2.bin"]) fs.unlink(path.join(app.getPath("userData"), f), () => {}); // 갱신되지 않던 목록 · 1.6.0 의 잘못된 목록
  if (!uboTimer) uboTimer = setInterval(() => void uboUpdate(), 3600e3);
  await uboUpdate();
}
// 페이지에 넣을 숨김 규칙과 처리 스크립트. 페이지가 시작되기 전에 넣어야 해서 바로 돌려준다
function uboPage(url) {
  try {
    if (!blocker || settings.adblock === false || !YTH.test(hnOf(url))) return null; // 유튜브에만 넣는다. 다른 사이트는 요청 차단만
    const h = hnOf(url), d = { url, referrer: "", resourceType: "mainFrame" };
    if (adAllowed(d) || ytFree(d)) return null;
    const { parse } = require("tldts-experimental");
    const r = blocker.getCosmeticsFilters({ domain: parse(url).domain || "", hostname: h, url, getBaseRules: false, getInjectionRules: true, getExtendedRules: false, getRulesFromHostname: true, getRulesFromDOM: false });
    return r.active === false ? null : { css: r.styles, js: r.scripts.map((x) => x.replace(".map((a) => decodeURIComponent(a))", ".map((a) => { try { return decodeURIComponent(a); } catch { return a; } })")) }; // 값에 % 가 든 규칙이 통째로 빠지지 않게
  } catch (e) { console.error("[ubo]", e?.message || e); return null; }
}
const ytPaused = () => Number(settings.ytPause) > Date.now();
function ytBlocked(f) { // 유튜브가 광고 차단 안내로 재생을 막거나 화면이 비어 있으면, 하루 동안 유튜브에서만 차단을 멈추고 다시 연다
  if (!f || ytPaused() || !settings.ytAdskip || !YTH.test(hnOf(f.url))) return;
  settings.ytPause = Date.now() + 24 * 3600e3; saveSettings(); void uboUpdate(true); f.reload();
}

// ── AI ──────────────────────────────────────────────────────
const SYS = "당신은 브라우저 안에 들어 있는 한국어 AI 도우미입니다. 사용자가 다른 언어를 쓰지 않는 한 한국어로, 군더더기 없이 바로 결론부터 답합니다. 페이지 내용이 주어지면 그 내용에 근거해 답하고, 없는 내용은 지어내지 않습니다.";
async function pageContext(tab) {
  if (!tab?.view || tab.view.webContents.isDestroyed()) return null;
  try {
    return await tab.view.webContents.executeJavaScript(`(()=>{const t=document.body?document.body.innerText:'';return{title:document.title,url:location.href,text:t.replace(/\\n{3,}/g,'\\n\\n').slice(0,24000)}})()`);
  } catch { return null; }
}
const YT_TRANSCRIPT = `(async()=>{
  const fmt=s=>{s=Math.floor(s);const m=Math.floor(s/60);return String(m).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
  const mp=document.getElementById('movie_player');
  let pr=null; try{pr=mp&&mp.getPlayerResponse&&mp.getPlayerResponse()}catch{}
  pr=pr||window.ytInitialPlayerResponse;
  const title=pr?.videoDetails?.title||document.title;
  const tracks=pr?.captions?.playerCaptionsTracklistRenderer?.captionTracks||[];
  if(!tracks.length) return {ok:false,title,error:'이 영상에는 자막이 없어요'};
  const pick=tracks.find(t=>t.languageCode==='ko'&&t.kind!=='asr')||tracks.find(t=>t.languageCode==='ko')||tracks.find(t=>t.languageCode==='en'&&t.kind!=='asr')||tracks[0];
  const r=await fetch(pick.baseUrl+'&fmt=json3',{credentials:'include'});
  const txt=await r.text(); if(!txt) return {ok:false,title,error:'자막을 가져오지 못했어요 (잠시 뒤 다시 시도)'};
  const j=JSON.parse(txt); let out=[],last=-99;
  for(const e of j.events||[]){ if(!e.segs) continue; const s=e.segs.map(x=>x.utf8).join('').replace(/\\n/g,' ').trim(); if(!s) continue; const t=(e.tStartMs||0)/1000; if(t-last>=25){out.push('\\n['+fmt(t)+'] ');last=t} out.push(s+' ') }
  return {ok:true,title,lang:pick.languageCode,text:out.join('').slice(0,60000),duration:Number(pr?.videoDetails?.lengthSeconds)||0};
})()`;
function buildPrompt(req, ctx, yt) {
  const parts = [];
  if (yt?.ok) parts.push(`[YouTube 영상 자막: ${yt.title}]\n${yt.text}`);
  else if (ctx) parts.push(`[현재 페이지: ${ctx.title} — ${ctx.url}]\n${ctx.text}`);
  const q = req.q || "";
  const MODE = { explain: "다음 글을 쉽게 설명해 줘.", translate: "다음 글을 자연스럽게 번역해 줘 (한국어면 영어로, 그 외는 한국어로).", summarize: "다음 글을 핵심만 요약해 줘.", polish: "다음 글을 의미는 그대로 두고 자연스럽게 다듬어 줘. 다듬은 글만 보여 줘.", page: q || "이 페이지의 핵심을 요약해 줘." }; for (const k in MODE) if (k !== "page" || !q) MODE[k] = I18N.tr(MODE[k]);
  const ask = req.mode === "yt" ? I18N.tr("이 영상을 요약해 줘. 맨 위에 한 줄 결론, 이어서 핵심 5~8개를 [mm:ss] 시간과 함께 불릿으로 정리해 줘.") : req.selection ? `${MODE[req.mode] || MODE.explain}\n\n"""\n${req.selection}\n"""` : MODE[req.mode] || q;
  return (parts.length ? parts.join("\n\n") + "\n\n---\n" : "") + ask;
}
async function aiStream(id, system, messages, send) {
  const key = getKey();
  if (!key) throw new Error("API 키가 없어요. 오른쪽 위 ⚙ 설정에서 Anthropic API 키를 넣어 주세요.");
  const ctrl = new AbortController(); aborters.set(id, ctrl);
  try {
    const res = await fetch(settings.baseUrl.replace(/\/$/, "") + "/v1/messages", {
      method: "POST", signal: ctrl.signal,
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: settings.model, max_tokens: 4096, stream: true, system, messages }),
    });
    if (!res.ok) { let m = ""; try { m = (await res.json())?.error?.message || ""; } catch {} throw new Error(`AI 요청 실패 (${res.status}) ${m}`); }
    const dec = new TextDecoder(); let buf = "";
    for await (const chunk of res.body) {
      buf += dec.decode(chunk, { stream: true });
      let i;
      while ((i = buf.indexOf("\n\n")) >= 0) {
        const block = buf.slice(0, i); buf = buf.slice(i + 2);
        const line = block.split("\n").find((l) => l.startsWith("data:"));
        if (!line) continue;
        try { const ev = JSON.parse(line.slice(5)); if (ev.type === "content_block_delta" && ev.delta?.type === "text_delta") send("ai-chunk", { id, text: ev.delta.text }); else if (ev.type === "error") throw new Error(ev.error?.message || "AI 오류"); } catch (e) { if (e.message && !/JSON/.test(e.message)) throw e; }
      }
    }
    send("ai-done", { id });
  } finally { aborters.delete(id); }
}

function ipc() {
  ipcMain.on("chz:log", (_e, msg) => { try { const lf = path.join(app.getPath("userData"), "chzzk.log"); try { if (fs.statSync(lf).size > 300000) fs.unlinkSync(lf); } catch {} fs.appendFileSync(lf, new Date().toISOString().slice(11, 19) + " " + String(msg).slice(0, 300) + "\n"); } catch {} });
  ipcMain.on("crackle:get", (e) => { try { e.returnValue = fs.readFileSync(path.join(__dirname, "lib", "crackle.user.js"), "utf8"); } catch { e.returnValue = ""; } });
  ipcMain.handle("dl:toggle", () => { dlCheck(); dlShow(!dlOpen); dlSend(); });
  ipcMain.handle("dl:act", async (e, id, act) => {
    if (e.sender !== dlWC) return; // 다운로드 창에서 온 요청만 받는다 (웹페이지는 부를 수 없음)
    const d = dlList.find((x) => x.id === id), live = (x) => x.state === "progressing" || x.state === "interrupted";
    const pause = (x) => { if (x.state === "progressing" && !x.paused) { x.item.pause(); x.paused = true; x.bps = 0; } };
    const resume = (x) => {
      if (!live(x)) return;
      if (x.item.canResume()) { x.item.resume(); x.paused = false; x.state = "progressing"; x.mark = 0; }
      else if (x.state === "interrupted" && dlAgain(x)) { try { x.item.cancel(); } catch {} }
    };
    if (act === "sync") { dlCheck(); return dlSend(); }
    if (act === "size") { const n = Math.round(Number(id) || 0); if (n >= 120 && n <= 640 && n !== dlH) { dlH = n; if (dlOpen) layout(); } return; }
    if (act === "close") return dlShow(false);
    if (act === "folder") return shell.openPath(app.getPath("downloads"));
    if (act === "clear") { dlList = dlList.filter(live); return dlSend(); }
    if (act === "pauseAll") { dlList.forEach(pause); return dlSend(); }
    if (act === "resumeAll") { dlList.filter((x) => x.paused || x.state === "interrupted").forEach(resume); return dlSend(); }
    if (!d) return;
    if (act === "pause") pause(d); else if (act === "resume") resume(d);
    else if (act === "cancel") { if (d.state === "interrupted") d.state = "cancelled"; d.item.cancel(); }
    else if (act === "retry") { if (!live(d) && !dlAgain(d)) d.err = "다시 받을 수 없는 파일이에요"; }
    else if (act === "open") { dlCheck(); if (!d.gone) { const m = await shell.openPath(d.path); if (m) d.err = "열 수 있는 프로그램이 없어요"; } }
    else if (act === "show") { dlCheck(); if (!d.gone) shell.showItemInFolder(d.path); }
    else if (act === "remove") { if (!live(d)) dlList = dlList.filter((x) => x !== d); }
    else if (act === "trash") {
      if (d.state !== "completed") return;
      try { if (d.path && fs.existsSync(d.path)) await shell.trashItem(d.path); dlList = dlList.filter((x) => x !== d); }
      catch { d.err = "지우지 못했어요. 파일이 열려 있는지 확인해 주세요"; }
    }
    dlSend();
  });
  const SHELL_BASE = require("url").pathToFileURL(path.join(__dirname, "shell")).href + "/";
  const SENS = /^(prof:|welcome:|sb:width|layout:(set|side)|settings:(set|get)|data:clear|blocked:reset|ext:(store|pickDir|pickFile|remove|list)|isle:ext|icon:(pick|reset)|default:set|app:relaunch|perms:|file:|chz:logOpen)/;
  const trusted = (e) => { let u = ""; try { u = (e.senderFrame && e.senderFrame.url) || e.sender.getURL(); } catch {} return u.startsWith(SHELL_BASE) || (!!extId && u.startsWith("chrome-extension://" + extId + "/")); };
  const on = (ch, fn) => ipcMain.handle(ch, (e, ...a) => { if (SENS.test(ch) && !trusted(e)) throw new Error("허용되지 않은 요청"); return fn(...a); });
  on("chz:logOpen", () => { const lf = path.join(app.getPath("userData"), "chzzk.log"); if (!fs.existsSync(lf)) return false; try { const g = app.getGPUFeatureStatus(); fs.appendFileSync(lf, `섬 ${app.getVersion()} · GPU 가속 ${settings.hwAccel === false ? "끔" : "켬"} · 그리기 ${g.gpu_compositing} · 영상 ${g.video_decode} · 화질 고정 ${settings.chzzkMax}\n`); } catch {} shell.showItemInFolder(lf); return true; });
  // 사이트 권한 목록 (설정 화면)
  on("perms:get", () => settings.perms || {});
  on("perms:clear", (k) => { const P = { ...(settings.perms || {}) }; if (k) delete P[k]; else for (const x of Object.keys(P)) delete P[x]; settings.perms = P; saveSettings(); return P; });
  on("tab:new", (u) => { createTab(u || null, true); return true; });
  on("tab:close", (id) => closeTab(id));
  on("tab:select", (id) => selectTab(id));
  on("tab:move", (id, target, after) => { const i = tabs.findIndex((t) => t.id === id); if (i < 0 || id === target) return; const [t] = tabs.splice(i, 1); let j = tabs.findIndex((x) => x.id === target); if (j < 0) { tabs.splice(i, 0, t); return; } if (after) j++; tabs.splice(j, 0, t); push(); });
  on("nav", (t) => navigate(t));
  on("file:open", (p) => openLocal(LOCAL.fromPath(String(p || "")) || LOCAL.fromText(p)));
  // 왼쪽 바 바로가기: 새 탭이나 빈 탭이면 그 자리에, 아니면 새 탭으로 열어서 보던 사이트를 덮어쓰지 않는다
  on("quick:open", (u) => {
    const a = active(), cur = (a && a.url) || "";
    const blank = !a || !cur || cur === "about:blank" || /newtab\.html|shell\/newtab\.html/.test(cur);
    if (blank) navigate(u); else createTab(u, true);
    return true;
  });
  on("back", () => active()?.view?.webContents.navigationHistory.goBack());
  on("forward", () => active()?.view?.webContents.navigationHistory.goForward());
  on("reload", () => { const w = active()?.view?.webContents; if (w?.isLoading()) w.stop(); else w?.reload(); });
  on("sidebar", (o, tab) => openSidebar(!!o, tab));
  on("music:open", () => startMusic());
  ipcMain.on("isle:edition", (e) => { e.returnValue = EDITION; });
  on("st:openTab", () => { if (LITE) return; const u = require("url").pathToFileURL(path.join(__dirname, "shell", "stellive.html")).href; const t = tabs.find((x) => x.url && x.url.startsWith(u)); if (t) selectTab(t.id); else createTab(u, true); return true; });
  on("mu:openTab", () => { openMusicTab(); return true; });
  on("music:stop", () => { const mt = tabs.find((x) => x.music); if (mt) closeTab(mt.id); push(); });
  on("shortcut:add", () => addShortcut());
  on("shortcut:refresh", () => refreshShortcuts());
  on("split:toggle", () => { split ? exitSplit() : startSplit(); return !!split; });
  on("split:with", (id) => { startSplit(id); });
  // 오른쪽 패널 너비 (가장자리를 끌어서)
  let sbSave = null;
  on("welcome:done", (ch) => { const ok = applyWelcome(ch); try { welcomeWin && welcomeWin.close(); } catch {} return ok; });
  on("welcome:skip", () => { settings.onboarded = true; saveSettings(); try { welcomeWin && welcomeWin.close(); } catch {} return true; });
  on("welcome:open", () => { openWelcome(); return true; });
  on("welcome:lang", (l) => { settings.lang = I18N.LANGS[l] ? l : "auto"; saveSettings(); applyLang(); if (welcomeWin && !welcomeWin.isDestroyed()) welcomeWin.webContents.reload(); return true; });
  on("welcome:get", () => ({ lang: I18N.lang, theme: settings.theme, aiSite: settings.aiSite, edition: EDITION, version: app.getVersion() }));
  on("sb:width", (px) => { const v = Math.round(Number(px)); if (!isFinite(v)) return; settings.sbW = Math.max(320, Math.min(760, v)); layout(); push(); clearTimeout(sbSave); sbSave = setTimeout(saveSettings, 400); });
  // 화면 구성: left(왼쪽 고정) · right(오른쪽 고정) · auto(자동 숨김)
  on("layout:set", (m) => { setLayoutMode(m); return true; });
  on("layout:side", (s) => { settings.layout = s === "right" ? "right" : "left"; saveSettings(); layout(); push(); return true; });
  on("bar:open", (o) => { barOpen = !!o; layout(); return true; });
  on("line:rect", (r) => { const n = r && r.w > 0 ? { x: Math.round(r.x), w: Math.round(r.w) } : null; if (JSON.stringify(n) !== JSON.stringify(lineRect)) { lineRect = n; if (mode() === "line") layout(); } return true; }); // 한 줄: 위쪽 단추 사이의 빈자리
  // 계정
  const PCOL = ["#7c5cf0", "#e0679b", "#2f9e8f", "#e08a3c", "#3c7be0", "#8a8f9c"];
  on("prof:list", () => ({ profiles: settings.profiles && settings.profiles.length ? settings.profiles : [DEF_PROFILE], current: curProfile().id }));
  on("prof:switch", (id) => switchProfile(String(id)));
  on("prof:add", (name) => {
    const ps = settings.profiles && settings.profiles.length ? [...settings.profiles] : [DEF_PROFILE];
    if (ps.length >= 8) return { ok: false, m: "계정은 8개까지 만들 수 있어요" };
    const id = "p" + Date.now().toString(36), nm = String(name || "").trim().slice(0, 20) || "새 계정 " + ps.length;
    ps.push({ id, name: nm, color: PCOL[ps.length % PCOL.length] }); settings.profiles = ps; saveSettings(); push(); return { ok: true, id };
  });
  // 계정 사진: 설정 화면에서 작게 줄인 그림(data URL)만 받는다
  on("prof:avatar", (id, url) => {
    if (url !== null && !(typeof url === "string" && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(url) && url.length < 400000)) return { ok: false, m: "그림을 읽지 못했어요" };
    const ps = (settings.profiles && settings.profiles.length ? settings.profiles : [DEF_PROFILE]).map((p) => (p.id === id ? { ...p, avatar: url || undefined } : p));
    settings.profiles = ps; saveSettings(); push(); return { ok: true };
  });
  on("prof:edit", (id, name, color) => {
    const ps = (settings.profiles && settings.profiles.length ? settings.profiles : [DEF_PROFILE]).map((p) => p.id === id ? { ...p, name: String(name || p.name).trim().slice(0, 20) || p.name, color: /^#[0-9a-f]{6}$/i.test(color || "") ? color : p.color } : p);
    settings.profiles = ps; saveSettings(); push(); return true;
  });
  on("prof:remove", async (id) => {
    if (id === "default") return { ok: false, m: "기본 계정은 지울 수 없어요" };
    if (curProfile().id === id) switchProfile("default");
    settings.profiles = (settings.profiles || []).filter((p) => p.id !== id);
    if (settings.profTabs) delete settings.profTabs[id];
    try { const s = session.fromPartition("persist:p_" + id); await s.clearStorageData(); await s.clearCache(); } catch {}
    saveSettings(); push(); return { ok: true };
  });
  // 주소창 추천: 열린 탭 · 바로가기 · 검색어 추천(구글)
  const sugCache = new Map();
  on("suggest", async (q) => {
    const off = settings.suggest === false; q = String(q || "").trim(); if (!q || q.length > 200) return { items: [], off };
    const lq = q.toLowerCase(), items = [];
    for (const t of tabs) if (!t.music && t.url && items.length < 3 && ((t.title || "").toLowerCase().includes(lq) || t.url.toLowerCase().includes(lq)) && /^https?:/.test(t.url)) items.push({ type: "tab", id: t.id, title: t.title || t.url, url: t.url });
    for (const s of shortcuts || []) if (items.length < 5 && s.url && ((s.name || "").toLowerCase().includes(lq) || s.url.toLowerCase().includes(lq))) items.push({ type: "site", title: s.name || s.url, url: s.url });
    if (settings.suggest !== false && !/^[a-z]+:\/\//i.test(q)) {
      let list = sugCache.get(q);
      if (!list) {
        try {
          const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 1500);
          const res = await net.fetch("https://suggestqueries.google.com/complete/search?client=chrome&hl=ko&ie=UTF-8&oe=UTF-8&q=" + encodeURIComponent(q), { signal: ctl.signal });
          clearTimeout(tm); const j = JSON.parse(await res.text()); list = Array.isArray(j[1]) ? j[1].filter((x) => typeof x === "string").slice(0, 7) : [];
        } catch { list = []; }
        sugCache.set(q, list); if (sugCache.size > 200) sugCache.delete(sugCache.keys().next().value);
      }
      for (const s of list) if (s.toLowerCase() !== lq) items.push({ type: "q", text: s });
    }
    return { items: items.slice(0, 10), off };
  });
  on("tab:select2", (id) => { selectTab(Number(id)); return true; });
  on("split:ratio", (r) => { if (split) { split.ratio = Math.min(0.8, Math.max(0.2, r)); layout(); push(); } });
  on("zoom", (op) => { const w = active()?.view?.webContents; if (!w) return; const f = w.getZoomFactor(); setZoom(w, op === "reset" ? 1 : op === "in" ? f + 0.1 : f - 0.1); });
  // 페이지에서 찾기 (Ctrl+F)
  let findWC = null;
  on("find", (q, fwd, next) => { const wc = active()?.view?.webContents; if (!wc || !q) { if (findWC && !findWC.isDestroyed()) findWC.stopFindInPage("clearSelection"); return; } if (findWC !== wc) { findWC = wc; wc.removeAllListeners("found-in-page"); wc.on("found-in-page", (_e, r) => { if (shellWC && !shellWC.isDestroyed()) shellWC.send("find-res", { n: r.matches, i: r.activeMatchOrdinal }); }); } wc.findInPage(q, { forward: fwd !== false, findNext: !!next }); });
  on("find:stop", () => { if (findWC && !findWC.isDestroyed()) findWC.stopFindInPage("clearSelection"); findWC = null; const wc = active()?.view?.webContents; if (wc) wc.focus(); });
  on("leftbar", (o) => { if (!isSide(mode()) || !leftFits()) toggleLeftOverlay(); else openLeft(!!o); });
  on("leftHover", (o) => setLeftHover(!!o));
  on("default:set", () => registerDefaultBrowser());
  on("icon:get", () => iconInfo());
  on("icon:pick", async () => {
    const r = await dialog.showOpenDialog(win, { title: "앱 아이콘으로 쓸 그림", properties: ["openFile"], filters: [{ name: "그림", extensions: ["png", "jpg", "jpeg", "ico", "bmp", "webp"] }] });
    if (r.canceled || !r.filePaths[0]) return iconInfo();
    const img = nativeImage.createFromPath(r.filePaths[0]);
    if (img.isEmpty()) return { ...iconInfo(), error: "그림을 읽지 못했어요" };
    const sz = img.getSize(), side = Math.min(sz.width, sz.height);
    const sq = img.crop({ x: Math.floor((sz.width - side) / 2), y: Math.floor((sz.height - side) / 2), width: side, height: side }).resize({ width: 256, height: 256, quality: "best" });
    fs.writeFileSync(ICON_USER(), sq.toPNG()); settings.appIcon = "custom"; saveSettings(); win.setIcon(currentIcon()); return iconInfo();
  });
  on("icon:reset", () => { settings.appIcon = ""; saveSettings(); try { fs.unlinkSync(ICON_USER()); } catch {} win.setIcon(currentIcon()); return iconInfo(); });
  on("app:relaunch", () => { app.relaunch(); app.exit(0); });
  on("island:toggle", () => { const w = active()?.view?.webContents; if (w) { w.executeJavaScript(`window.dispatchEvent(new Event("isle-fan-toggle"))`).catch(() => {}); w.focus(); } });
  on("newtab:act", (id) => { if (id === "btnSettings") { openSettings("newtab"); return; } const w = active()?.view?.webContents; if (w && /^(btnPeek|btnSettings)$/.test(id)) w.executeJavaScript(`document.getElementById(${JSON.stringify(id)})?.click()`).catch(() => {}); });
  on("settings:open", (sec) => { openSettings(sec); return true; });
  // 새 탭 위쪽 메뉴 막대의 CPU · 메모리
  let cpuPrev = null;
  on("home:sys", () => { const os = require("os"); let busy = 0, total = 0; for (const c of os.cpus()) { const t = c.times; const all = t.user + t.nice + t.sys + t.idle + t.irq; busy += all - t.idle; total += all; } let cpu = null; if (cpuPrev && total > cpuPrev.total) cpu = Math.round(((busy - cpuPrev.busy) / (total - cpuPrev.total)) * 100); cpuPrev = { busy, total }; const tot = os.totalmem(); return { cpu, total: tot, used: tot - os.freemem(), on: settings.sysCard !== false }; });
  // 섬 확장(새 탭 · 바로가기 · 섬 패널) 설정을 브라우저 설정 화면에서 읽고 쓴다 — 확장 저장소는 섬 패널 화면을 통해 접근
  const extRun = (js) => { if (!panelView || panelView.webContents.isDestroyed()) return Promise.reject(new Error("panel")); return panelView.webContents.executeJavaScript(js); };
  const reloadNewtabs = () => { for (const t of tabs) if (t.view && !t.view.webContents.isDestroyed() && /newtab\.html/.test(t.url || "")) t.view.webContents.reload(); };
  const IDB = `new Promise((res,rej)=>{const r=indexedDB.open('cleartab',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})`;
  on("isle:extGet", async (k) => { try { return await extRun(`chrome.storage.local.get(${JSON.stringify(k)}).then(r=>r[${JSON.stringify(k)}]??null)`); } catch { return { error: 1 }; } });
  // 읽고 고쳐 쓰는 일이 겹치면 앞의 값이 뒤의 값을 덮으므로 한 번에 하나씩
  let extQ = Promise.resolve();
  on("isle:extSet", (k, patch) => (extQ = extQ.then(() => extSet(k, patch), () => extSet(k, patch))));
  const extSet = async (k, patch) => {
    try {
      const r = await extRun(`(async()=>{const k=${JSON.stringify(k)};const o=Object.assign({},(await chrome.storage.local.get(k))[k]||{},${JSON.stringify(patch || {})});await chrome.storage.local.set({[k]:o});return o})()`);
      if (k === "newtabSettings") { if (!patch || Object.keys(patch).some((x) => x !== "ytSound" && x !== "ytVol")) reloadNewtabs(); // 소리 · 음량은 새 탭이 바로 따라 바꾼다
        void refreshShortcuts(); }
      return r;
    } catch { return { error: 1 }; }
  };
  on("isle:extWall", async (dataUrl) => {
    try {
      if (dataUrl && !/^data:(image|video)\//.test(dataUrl)) return false;
      await extRun(`(async()=>{const db=await ${IDB};const v=${dataUrl ? `await (await fetch(${JSON.stringify(dataUrl)})).blob()` : "null"};await new Promise((res,rej)=>{const tx=db.transaction('kv','readwrite');const st=tx.objectStore('kv');if(v)st.put(v,'wall');else st.delete('wall');tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});db.close();return true})()`);
      reloadNewtabs(); return true;
    } catch { return false; }
  });
  on("isle:extWallHas", async () => { try { return await extRun(`(async()=>{const db=await ${IDB};const v=await new Promise((res)=>{const q=db.transaction('kv').objectStore('kv').get('wall');q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)});db.close();return !!v})()`); } catch { return false; } });
  on("data:clear", async () => { const ses = session.defaultSession; await ses.clearCache(); await ses.clearStorageData({ storages: ["cookies", "localstorage", "indexdb", "serviceworkers", "cachestorage"] }); return true; });
  on("blocked:reset", () => { blocked = 0; push(); return true; });
  on("app:info", () => ({ version: app.getVersion(), electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node, extLoaded: !!extId, userData: app.getPath("userData") }));
  on("settings:get", () => publicSettings());
  const userExtList = () => (session.defaultSession.extensions.getAllExtensions() || []).filter((x) => x.id !== extId).map((x) => ({ id: x.id, name: x.name, version: x.version, path: x.path, desc: (x.manifest && x.manifest.description) || "" }));
  const loadUser = async (dir) => {
    const ses = session.defaultSession;
    let e;
    try { e = await ses.extensions.loadExtension(dir, { allowFileAccess: true }); }
    catch (err) { // 일부 항목을 Electron이 몰라서 거부하면 걸리는 키를 빼고 다시 시도
      const mf = path.join(dir, "manifest.json"); let m;
      try { m = JSON.parse(fs.readFileSync(mf, "utf8").replace(/^\uFEFF/, "")); } catch { throw err; }
      for (const k of ["update_url", "minimum_chrome_version", "externally_connectable", "chrome_url_overrides", "incognito", "side_panel", "commands", "omnibox", "declarative_net_request"]) delete m[k];
      const ok = new Set(["activeTab", "alarms", "clipboardRead", "clipboardWrite", "contextMenus", "cookies", "downloads", "idle", "notifications", "scripting", "storage", "tabs", "unlimitedStorage", "webNavigation", "webRequest", "webRequestBlocking"]);
      m.permissions = (m.permissions || []).filter((x) => ok.has(x));
      if (m.manifest_version === 3) m.host_permissions = m.host_permissions || [];
      fs.writeFileSync(mf, JSON.stringify(m, null, 2));
      e = await ses.extensions.loadExtension(dir, { allowFileAccess: true });
    }
    settings.userExts = [...new Set([...(settings.userExts || []), dir])]; saveSettings(); return e;
  };
  on("ext:list", () => userExtList());
  on("ext:pickDir", async () => {
    const r = await dialog.showOpenDialog(win, { title: "압축을 푼 확장 프로그램 폴더 선택 (manifest.json 이 든 폴더)", properties: ["openDirectory"] });
    if (r.canceled || !r.filePaths[0]) return { ok: false, msg: "취소했어요" };
    try { const e = await loadUser(r.filePaths[0]); return { ok: true, msg: `"${e.name}" 추가했어요`, list: userExtList() }; } catch (e) { return { ok: false, msg: "추가하지 못했어요: " + (e.message || e) }; }
  });
  on("ext:pickFile", async () => {
    const r = await dialog.showOpenDialog(win, { title: "확장 프로그램 파일 선택 (.crx / .zip)", properties: ["openFile"], filters: [{ name: "확장 프로그램", extensions: ["crx", "zip"] }] });
    if (r.canceled || !r.filePaths[0]) return { ok: false, msg: "취소했어요" };
    try {
      const dest = path.join(app.getPath("userData"), "extensions", "f" + Date.now());
      crx.unzip(fs.readFileSync(r.filePaths[0]), dest);
      const e = await loadUser(dest); return { ok: true, msg: `"${e.name}" 추가했어요`, list: userExtList() };
    } catch (e) { return { ok: false, msg: "추가하지 못했어요: " + (e.message || e) }; }
  });
  on("ext:store", async (text) => {
    let id = crx.idFrom(text);
    if (!id) { try { id = crx.idFrom(await clipboard.readText()); } catch {} } // 입력칸이 비었거나 붙여넣기가 안 됐으면 클립보드에서 찾는다
    if (!id) return { ok: false, msg: "웹스토어 주소나 확장 ID(영문 32자)를 넣어 주세요" };
    try {
      const ver = process.versions.chrome;
      const res = await net.fetch(`https://clients2.google.com/service/update2/crx?response=redirect&prodversion=${ver}&acceptformat=crx2,crx3&x=${encodeURIComponent("id=" + id + "&uc")}`);
      if (!res.ok) return { ok: false, msg: "웹스토어에서 받지 못했어요 (" + res.status + ")" };
      const buf = Buffer.from(await res.arrayBuffer());
      const dest = path.join(app.getPath("userData"), "extensions", id);
      fs.rmSync(dest, { recursive: true, force: true });
      crx.unzip(buf, dest);
      const e = await loadUser(dest); return { ok: true, msg: `"${e.name}" 설치했어요`, list: userExtList() };
    } catch (e) { return { ok: false, msg: "설치하지 못했어요: " + (e.message || e) }; }
  });
  on("ext:remove", async (id) => {
    const ses = session.defaultSession; const x = ses.extensions.getExtension(id);
    if (x) { try { await ses.extensions.removeExtension(id); } catch {} settings.userExts = (settings.userExts || []).filter((d) => path.resolve(d) !== path.resolve(x.path)); saveSettings(); if (x.path.startsWith(path.join(app.getPath("userData"), "extensions"))) fs.rmSync(x.path, { recursive: true, force: true }); }
    return userExtList();
  });
  on("settings:set", (p) => {
    const { apiKey, ...rest } = p || {};
    if (typeof apiKey === "string" && apiKey.trim()) setKey(apiKey.trim());
    if (p?.clearKey) setKey("");
    for (const k of Object.keys(DEFAULTS)) if (k in rest && !["apiKeyEnc", "tabs", "profiles", "profile", "profTabs", "layout", "layoutMode"].includes(k)) settings[k] = rest[k];
    saveSettings(); push(); dlSend();
    for (const t of tabs) applyIslandFlag(t.view?.webContents);
    if ("lang" in rest) applyLang();
    applyTheme();
    if (sidebarOpen && sbTab === "ai") ensureAI(settings.aiSite);
    layout(); push();
    if ("ytAdskip" in rest) { settings.ytPause = 0; saveSettings(); }
    if (blocker && settings.adblock === false) { blocker = null; }
    else if (!blocker && settings.adblock) void setupAdblock();
    return publicSettings();
  });
  on("ai:ask", (req) => askSite(req || {}));
  on("ai:site", (site) => showAI(site));
  on("ai:abort", (id) => { aborters.get(id)?.abort(); });
  on("yt:seek", (sec) => active()?.view?.webContents.executeJavaScript(`(()=>{const v=document.querySelector('video');if(v){v.currentTime=${Number(sec) || 0};v.play&&v.play()}})()`));
  on("yt:is", () => /(^|\.)youtube\.com$/.test(new URL(active()?.url || "about:blank").hostname));
  ipcMain.on("ubo", (e, url) => { e.returnValue = uboPage(String(url || "")); });
  ipcMain.on("yt:blocked", (e) => ytBlocked(e.senderFrame));
  ipcMain.on("flags", (e) => { e.returnValue = { ytAdskip: settings.ytAdskip, chzzkMax: settings.chzzkMax, music: tabs.some((t) => t.music && t.view && t.view.webContents === e.sender), shellBase: require("url").pathToFileURL(path.join(__dirname, "shell")).href + "/", extId, edition: EDITION, animMusic: settings.animMusic !== false }; });
}

// ── 시작 ────────────────────────────────────────────────────
async function start() {
  require("./lib/stellive").init({ createTab, lite: LITE });
  require("./lib/player").init({ dir: __dirname, active, win: () => win, musicUrl, tabs: () => tabs, createTab, closeTab, ytId, push, openMusicTab, settings: () => settings, icon: () => ICON_DEFAULT() });
  loadSettings();
  I18N.set(settings.lang, app.getLocale()); I18N.patch(require("electron"));
  ipc(); PICK.init({ dir: __dirname, win: () => win, settings: () => settings, save: saveSettings });
  if (MAC) macMenu();
  setupSession = (ses) => {
  ses.setUserAgent(app.userAgentFallback);
  // 사이트 권한: 카메라·마이크·위치·알림 등은 사이트마다 한 번 묻고 기억한다 (앱 내부 화면은 그대로 허용)
  const PERM_AUTO = new Set(["fullscreen", "clipboard-sanitized-write", "pointerLock", "keyboardLock", "speaker-selection", "storage-access", "top-level-storage-access"]);
  const PERM_NAME = { media: "카메라 · 마이크", geolocation: "위치", notifications: "알림", "clipboard-read": "클립보드 읽기", "display-capture": "화면 공유", midi: "MIDI 장치", midiSysex: "MIDI 장치", hid: "USB 기기", serial: "시리얼 기기", usb: "USB 기기", "idle-detection": "사용 중 감지", "window-management": "창 배치", openExternal: "다른 프로그램 열기", mediaKeySystem: "보호된 영상 재생" };
  // 앱 화면(설정 · 새 탭 · 섬 패널)만 자동 허용 — data:, file: 등 다른 주소는 웹사이트처럼 묻는다
  const APP_BASE = require("url").pathToFileURL(path.join(__dirname, "shell")).href + "/";
  const internal = (u) => { u = u || ""; return u.startsWith(APP_BASE) || (!!extId && u.startsWith("chrome-extension://" + extId + "/")); };
  const permKey = (origin, perm, d) => origin + "|" + perm + (perm === "media" && d && d.mediaTypes && d.mediaTypes.length ? ":" + [...d.mediaTypes].sort().join(",") : "");
  const fileKey = (u) => u.split(/[?#]/)[0];
  const asking = new Map();
  PICK.session(ses);
  ses.setPermissionRequestHandler((wc, perm, cb, d) => {
    const url = (d && d.requestingUrl) || (wc && !wc.isDestroyed() ? wc.getURL() : "");
    if (internal(url) || PERM_AUTO.has(perm) || perm === "mediaKeySystem") return cb(true);
    if (perm === "display-capture") return cb(/^(https?|file):/i.test(url)); // 무엇을 보여 줄지는 화면 고르기 창에서 정한다
    const local = /^file:/i.test(url); if (!/^https?:/i.test(url) && !local) return cb(false); // data: 등 출처를 알 수 없는 곳은 묻지 않고 거부
    let origin = ""; try { origin = local ? fileKey(url) : new URL(url).origin; } catch { return cb(false); } // 내 파일은 파일마다 따로 묻는다
    const key = permKey(origin, perm, d), saved = (settings.perms || {})[key];
    if (saved === true || saved === false) return cb(saved);
    if (asking.has(key)) { asking.get(key).push(cb); return; }
    asking.set(key, [cb]);
    const what = perm === "media" && d && d.mediaTypes ? d.mediaTypes.map((t) => (t === "video" ? "카메라" : "마이크")).join(" · ") : PERM_NAME[perm] || perm;
    dialog.showMessageBox(win, { type: "question", buttons: ["허용", "차단"], defaultId: 1, cancelId: 1, noLink: true, title: "권한 요청", message: `${local ? decodeURIComponent(origin.split("/").pop()) : new URL(origin).hostname} 에서 ${what} 사용을 요청해요`, detail: "허용하면 이 사이트가 해당 기능을 쓸 수 있어요. 나중에 설정 → 광고 · 개인정보 → 사이트 권한에서 바꿀 수 있어요.", checkboxLabel: "이 사이트에 대해 기억하기", checkboxChecked: true })
      .then((r) => { const ok = r.response === 0; if (r.checkboxChecked) { settings.perms = { ...(settings.perms || {}), [key]: ok }; saveSettings(); } for (const f of asking.get(key) || []) f(ok); asking.delete(key); })
      .catch(() => { for (const f of asking.get(key) || []) f(false); asking.delete(key); });
  });
  ses.setPermissionCheckHandler((wc, perm, origin, d) => {
    const ru = (d && (d.requestingUrl || d.embeddingOrigin)) || "";
    if (internal(ru) || internal((origin || "") + "/") || PERM_AUTO.has(perm) || perm === "mediaKeySystem") return true;
    if (/^(hid|serial|usb|display-capture)$/.test(perm)) return /^(https?|file):/i.test(ru || origin || ""); // 기기는 기기 고르기 창에서 고른 것만 쓸 수 있다
    if (/^file:/i.test(origin || "") || /^file:/i.test(ru)) origin = fileKey(ru || (wc && !wc.isDestroyed() ? wc.getURL() : ""));
    const P = settings.perms || {}; return Object.keys(P).some((k) => P[k] === true && k.startsWith(origin + "|" + perm));
  });
  ses.on("will-download", (_e, item) => {
    // 실행할 수 있는 파일(.exe 등)은 바로 저장하지 않고 저장 창을 띄워 한 번 확인받는다
    const risky = RISKY_EXT.test(item.getFilename() || "");
    if (risky) item.setSaveDialogOptions({ title: "실행 파일 저장 확인", message: `"${item.getFilename()}" 은(는) 컴퓨터에서 실행될 수 있는 파일입니다. 믿을 수 있는 곳에서 받은 파일일 때만 저장하세요.`, buttonLabel: "저장", defaultPath: path.join(app.getPath("downloads"), item.getFilename()) });
    if (!settings.askDownload && !risky) {
      let sp = path.join(app.getPath("downloads"), item.getFilename());
      if (fs.existsSync(sp)) { const o = path.parse(sp); let k = 1; while (fs.existsSync(path.join(o.dir, `${o.name} (${k})${o.ext}`))) k++; sp = path.join(o.dir, `${o.name} (${k})${o.ext}`); }
      item.setSavePath(sp);
    }
    const d = { id: ++dlSeq, item, name: item.getFilename(), path: "", total: item.getTotalBytes(), received: 0, state: "progressing", paused: false, ses, bps: 0, ms: 0, mark: Date.now(), mb: 0 };
    dlList.unshift(d); if (dlList.length > 40) { let k = dlList.length - 1; while (k > 0 && dlList[k].state === "progressing") k--; dlList.splice(k, 1); }
    if (settings.dlPop !== false) dlShow(true, true); dlSend();
    let last = 0;
    item.on("updated", (_ev, st) => {
      d.received = item.getReceivedBytes(); d.total = item.getTotalBytes(); d.paused = item.isPaused(); d.name = item.getFilename(); d.path = item.getSavePath() || d.path;
      d.state = st === "interrupted" ? "interrupted" : "progressing"; d.can = item.canResume();
      const now = Date.now();
      // 속도: 0.4초마다 재고 부드럽게 섞는다. 멈춘 동안은 재지 않는다
      if (d.paused || st === "interrupted") { d.bps = 0; d.mark = 0; }
      else if (!d.mark) { d.mark = now; d.mb = d.received; }
      else if (now - d.mark >= 400) { const v = Math.max(0, d.received - d.mb) / (now - d.mark) * 1000; d.bps = d.bps ? d.bps * .6 + v * .4 : v; d.ms += now - d.mark; d.mark = now; d.mb = d.received; }
      if (now - last > 250 || st === "interrupted") { last = now; dlSend(); }
    });
    item.once("done", (_ev, st) => {
      if (d.mark) d.ms += Date.now() - d.mark; d.bps = 0; d.paused = false;
      d.state = st; d.received = item.getReceivedBytes(); d.total = item.getTotalBytes() || d.received; d.path = item.getSavePath() || d.path; d.name = path.basename(d.path || d.name);
      if (dlList.includes(d)) { dlSend(); if (settings.dlPop !== false) dlShow(true, true); }
      if (st === "completed" && settings.dlNoti !== false) new Notification({ title: I18N.tr("다운로드 완료"), body: d.name }).show();
    });
  });
    if (ses !== session.defaultSession) installNet(ses);
  };
  const ses = session.defaultSession;
  setupSession(ses);

  try { const ext = await ses.extensions.loadExtension(path.join(__dirname, "ext").replace("app.asar" + path.sep, "app.asar.unpacked" + path.sep), { allowFileAccess: true }); extId = ext.id; } catch (e) { console.error("[ext]", e?.message || e); }

  for (const d of settings.userExts || []) { try { if (fs.existsSync(d)) await ses.extensions.loadExtension(d, { allowFileAccess: true }); } catch (e) { console.error("[user-ext]", e?.message || e); } }

  win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 720, minHeight: 480, backgroundColor: "#f6f4ff", title: "섬 브라우저", icon: currentIcon(), autoHideMenuBar: true,
    titleBarStyle: "hidden", titleBarOverlay: { color: "#00000000", symbolColor: "#2a2550", height: TOP_H },
    webPreferences: { preload: path.join(__dirname, "preload-shell.js"), sandbox: true, contextIsolation: true },
  });
  if (!MAC) win.removeMenu(); // macOS 메뉴는 화면 맨 위 막대라 macMenu() 에서 따로 만든다
  let quitting = false; app.on("before-quit", () => { quitting = true; });
  win.on("close", (e) => { try { if (!quitting && require("./lib/player").miniOpen()) { e.preventDefault(); win.hide(); } } catch {} }); // 미니 플레이어가 떠 있으면 창만 숨기고 음악은 계속
  applyTheme();
  shellWC = win.webContents;
  shellWC.on("before-input-event", (e, i) => onKey(i, e));
  win.on("resize", layout); win.on("maximize", layout); win.on("unmaximize", layout);
  win.on("enter-full-screen", layout); win.on("leave-full-screen", layout);
  const base = win.loadFile(path.join(__dirname, "shell", "index.html"));
  leftOpen = !!settings.leftPinned;
  leftView = new WebContentsView({ webPreferences: { preload: path.join(__dirname, "preload-shell.js"), sandbox: true, contextIsolation: true } });
  leftView.setBackgroundColor("#00000000");
  leftWC = leftView.webContents;
  leftWC.on("before-input-event", (e, i) => onKey(i, e));
  win.contentView.addChildView(leftView);
  const left = leftWC.loadFile(path.join(__dirname, "shell", "left.html"));
  // 가로 탭 구성용 막대 (주소창 + 탭 줄)
  barView = new WebContentsView({ webPreferences: { preload: path.join(__dirname, "preload-shell.js"), sandbox: true, contextIsolation: true } });
  barView.setBackgroundColor("#00000000"); barView.setVisible(false); barWC = barView.webContents;
  barWC.on("before-input-event", (e, i) => onKey(i, e));
  barWC.on("did-finish-load", () => push());
  win.contentView.addChildView(barView);
  barWC.loadFile(path.join(__dirname, "shell", "bar.html")).catch(() => {});
  if (extId) {
    panelView = new WebContentsView({ webPreferences: { preload: path.join(__dirname, "preload-panel.js"), nodeIntegrationInSubFrames: true, sandbox: true, contextIsolation: true } });
    panelView.setBackgroundColor("#00000000"); panelView.setBorderRadius?.(12); panelView.setVisible(false);
    win.contentView.addChildView(panelView);
    panelView.webContents.on("before-input-event", (e, i) => onKey(i, e));
    setPopupHandler(panelView.webContents); // 섬 패널에서 여는 링크 · 로그인 → 섬 브라우저 새 탭
    require("./lib/player").bindPanel(panelView.webContents);
    // 섬 패널의 ⚙ → 브라우저 설정의 '섬 패널' 칸
    panelView.webContents.on("console-message", (e, ...r) => { const msg = e && e.message !== undefined ? e.message : r[1]; if (typeof msg === "string" && msg.startsWith("\u0001ISLE_OPEN\u0001")) openSettings(msg.slice(11)); });
    panelView.webContents.loadURL(`chrome-extension://${extId}/sidepanel.html`).catch(() => {});
    panelView.webContents.once("did-finish-load", () => setTimeout(refreshShortcuts, 1500));
    win.contentView.addChildView(leftView);
  }

  await base; await left;
  const saved = settings.restoreTabs === false ? [] : (settings.tabs || []).filter((u) => u && !/^data:/.test(u));
  const argUrl = process.argv.slice(1).find((a) => /^https?:\/\//i.test(a)) || LOCAL.fromArgs(process.argv);
  if (ENV.ISLE_OPEN) createTab(ENV.ISLE_OPEN, true);
  else if (argUrl) { createTab(argUrl, true); }
  else if (saved.length) restore(saved, settings.tabInfo); else createTab(null, true);
  setInterval(sleepTabs, 60000);
  setInterval(throttleTabs, 4000);
  installNet();
  void setupAdblock();
  if (!settings.onboarded && (!ENV.ISLE_SELFTEST || ENV.ISLE_WELCOME)) setTimeout(openWelcome, 700);
  if (ENV.ISLE_SELFTEST) setTimeout(selfTest, Number(ENV.ISLE_SELFTEST) || 8000);
}

async function selfTest() {
  if (ENV.ISLE_QA) { try { await require(ENV.ISLE_QA)({ setLayoutMode, sleepTabs, createTab, closeTab, selectTab, openLeft, openSidebar, startSplit, exitSplit, openSettings, openWelcome, openMusicTab, layout, setZoom, dlShow, focusUrl, showAI, onKey, push, get tabs() { return tabs; }, get activeId() { return activeId; }, active, get win() { return win; }, get shellWC() { return shellWC; }, get leftWC() { return leftWC; }, get panelView() { return panelView; }, get split() { return split; }, get sidebarOpen() { return sidebarOpen; }, get leftOpen() { return leftOpen; }, settings, switchProfile, openWelcome, get welcomeWin() { return welcomeWin; }, setLayoutMode, get barView() { return barView; }, get leftView() { return leftView; } }); } catch (e) { console.log("QAERR", e && e.stack); } return; }
  if (ENV.ISLE_PROBE) { await new Promise((r) => setTimeout(r, 500)); const r = await active().view.webContents.executeJavaScript(ENV.ISLE_PROBE); fs.writeFileSync('/tmp/probe.json', JSON.stringify(r, null, 1)); app.quit(); return; }
  if (ENV.ISLE_T16) { createTab('https://www.youtube.com/watch?v=aaaaaaaaaaa&list=PL1', true); await new Promise((r) => setTimeout(r, 4000)); await startMusic(); await new Promise((r) => setTimeout(r, 4500)); const P = (js) => panelView.webContents.executeJavaScript(js); const S = () => P(`new Promise(r=>chrome.runtime.sendMessage({type:'ytState'}).then(x=>r(x&&[x.id,x.shuf,x.rep,x.music])))`); const A = (a) => P(`chrome.runtime.sendMessage({type:'yt',action:'${a}'})`); const out = [await S()]; await A('next'); await new Promise((r) => setTimeout(r, 2500)); out.push(await S()); await A('shuffle'); await A('repeat'); await new Promise((r) => setTimeout(r, 1500)); out.push(await S()); await A('repeat'); await new Promise((r) => setTimeout(r, 1500)); out.push(await S()); await A('prev'); await new Promise((r) => setTimeout(r, 2500)); out.push(await S()); fs.writeFileSync('/tmp/t16.json', JSON.stringify(out)); app.quit(); return; }
  if (ENV.ISLE_T15) { createTab('https://www.youtube.com/watch?v=dQw4w9WgXcQ', true); await new Promise((r) => setTimeout(r, 4000)); console.log('PRE', active()?.url); await startMusic(); console.log('POST', tabs.map((t) => t.id + ':' + !!t.music)); await new Promise((r) => setTimeout(r, 5000)); active().view.webContents.loadURL('http://localhost:9001/'); await new Promise((r) => setTimeout(r, 3000)); const out = { tabs: tabs.map((t) => [t.id, t.url, !!t.music]), snap: snapshot().tabs.length, music: snapshot().music }; out.state = await panelView.webContents.executeJavaScript(`new Promise(r=>{chrome.runtime.sendMessage({type:'ytState'}).then(r,e=>r('ERR '+e))})`); fs.writeFileSync('/tmp/t15.json', JSON.stringify(out, null, 1)); app.quit(); return; }
  if (ENV.ISLE_T14) { createTab('https://www.youtube.com/watch?v=dQw4w9WgXcQ', true); await new Promise((r) => setTimeout(r, 5000)); const out = {}; try { out.state = await panelView.webContents.executeJavaScript(`new Promise(r=>{chrome.runtime.sendMessage({type:'ytState'}).then(r,e=>r('ERR '+e))})`); } catch (e) { out.e = String(e); } try { out.tabs = await panelView.webContents.executeJavaScript(`chrome.tabs.query({}).then(t=>t.map(x=>x.url))`); out.direct = await panelView.webContents.executeJavaScript(`chrome.tabs.query({}).then(async t=>{const y=t.find(x=>/youtube/.test(x.url||''));if(!y)return 'no yt tab';try{return await chrome.tabs.sendMessage(y.id,{type:'yt-get'})}catch(e){return 'ERR '+e}})`); } catch (e) { out.e2 = String(e); } sbTab='isle'; sidebarOpen=true; layout(); push(); await new Promise((r) => setTimeout(r, 3500)); if (ENV.ISLE_DOM) { fs.writeFileSync('/tmp/dom.json', JSON.stringify(await panelView.webContents.executeJavaScript(`(()=>{const r=[];for(const e of document.querySelectorAll('.home-wrap *, .home-wrap')){const c=getComputedStyle(e),b=e.getBoundingClientRect();if(b.y<200&&b.height>40&&(c.backgroundColor!=='rgba(0, 0, 0, 0)'||c.backgroundImage!=='none'||c.boxShadow!=='none')&&!/orb/.test(e.className))r.push([e.tagName+'.'+e.className,Math.round(b.y),Math.round(b.height),c.backgroundColor,c.borderRadius])}for(const e of [document.querySelector('.orbit')]){for(const k of ['::before','::after']){const c=getComputedStyle(e,k);r.push(['orbit'+k,c.content,c.height,c.backgroundImage.slice(0,60)])}}return r})()`))); }
  if (ENV.ISLE_MUSIC) { panelView.webContents.executeJavaScript("window.dispatchEvent(new Event('isle-music'))"); await new Promise((r) => setTimeout(r, 2500)); if (ENV.ISLE_MENU) { await panelView.webContents.executeJavaScript("document.querySelector('.mu-list').click()"); await new Promise((r) => setTimeout(r, 800)); } } fs.writeFileSync('/tmp/t14s.png', (await win.webContents.capturePage()).toPNG()); fs.writeFileSync('/tmp/t14p.png', (await panelView.webContents.capturePage()).toPNG()); fs.writeFileSync('/tmp/t14.json', JSON.stringify(out, null, 1)); app.quit(); return; }
  if (ENV.ISLE_T13) { sbTab = 'isle'; sidebarOpen = true; createTab('http://localhost:9001/', false); await new Promise((r) => setTimeout(r, 1500)); startSplit(); setZoom(active().view.webContents, 1.25); layout(); push(); await new Promise((r) => setTimeout(r, 4000)); fs.writeFileSync('/tmp/t13.png', (await win.webContents.capturePage()).toPNG()); const pv = panelView && await panelView.webContents.capturePage(); if (pv) fs.writeFileSync('/tmp/t13p.png', pv.toPNG()); fs.writeFileSync('/tmp/t13.json', JSON.stringify({ split, splitGeo, zoom: active().view.webContents.getZoomFactor(), ps: settings.zoom })); app.quit(); return; }
  if (ENV.ISLE_ICON) { openSettings(); await new Promise((r) => setTimeout(r, 2500)); const wc = active().view.webContents; const r = await wc.executeJavaScript(`isleSet.iconGet().then(r=>[r.custom,r.dataUrl.length]).then(async a=>{document.querySelector('[data-t=s-app]').click();return a})`); await new Promise((r2) => setTimeout(r2, 600)); fs.writeFileSync('/tmp/ico.png', (await wc.capturePage()).toPNG()); fs.writeFileSync('/tmp/ico.json', JSON.stringify(r)); app.quit(); return; }
  if (ENV.ISLE_AI) { showAI('chatgpt'); await new Promise((r) => setTimeout(r, 3500)); fs.writeFileSync('/tmp/ai-s.png', (await win.webContents.capturePage()).toPNG()); const v = aiViews.chatgpt; fs.writeFileSync('/tmp/ai-v.json', JSON.stringify({ b: v.getBounds(), vis: v.getVisible?.(), url: v.webContents.getURL() })); app.quit(); return; }
  if (ENV.ISLE_SC) { await new Promise((r) => setTimeout(r, 2500)); await panelView.webContents.executeJavaScript("chrome.storage.local.set({newtabSettings:{shortcuts:[{name:'네이버',url:'https://naver.com'},{name:'깃허브',url:'https://github.com'},{name:'노션',url:'https://notion.so'},{name:'유튜브 뮤직',url:'https://music.youtube.com'},{name:'디스코드',url:'https://discord.com'},{name:'치지직',url:'https://chzzk.naver.com'}]}})"); leftHover = true; await refreshShortcuts(); layout(); push(); await new Promise((r) => setTimeout(r, 2500)); fs.writeFileSync('/tmp/sc-left.png', (await leftWC.capturePage()).toPNG()); app.quit(); return; }
  if (ENV.ISLE_LPROBE) { leftHover = true; layout(); push(); await new Promise((r) => setTimeout(r, 3500)); const r = await leftWC.executeJavaScript(ENV.ISLE_LPROBE); try { const fr = leftWC.mainFrame.frames.map((f) => f.url); r.frames = fr; fs.writeFileSync('/tmp/lp.png', (await leftWC.capturePage()).toPNG()); const sub = leftWC.mainFrame.frames[0]; if (sub) r.sub = await sub.executeJavaScript('({bot:(()=>{const b=document.querySelector(\"#bot\");if(!b)return null;const r=b.getBoundingClientRect(),s=getComputedStyle(b);return {x:r.x,y:r.y,w:r.width,h:r.height,d:s.display,v:s.visibility,o:s.opacity,t:s.transform,p:s.position,cls:b.className}})(),cv:[...document.querySelectorAll(\"#bot canvas\")].map(c=>{const r=c.getBoundingClientRect();return [c.width,c.height,r.x,r.y,r.width,r.height]}),c:document.querySelectorAll("canvas").length,err:window.__err||null,w:innerWidth})').catch((e)=>String(e)); } catch (e) { r.e = String(e); } fs.writeFileSync('/tmp/lprobe.json', JSON.stringify(r, null, 1)); app.quit(); return; }
  if (ENV.ISLE_PRE) { await active().view.webContents.executeJavaScript(ENV.ISLE_PRE); await new Promise((r) => setTimeout(r, 900)); }
  if (ENV.ISLE_SETTINGS) { openSettings(); await new Promise((r) => setTimeout(r, 1500)); }
  if (ENV.ISLE_LEFT) { leftHover = true; layout(); push(); await new Promise((r) => setTimeout(r, 2500)); }
  const out = { extId, tabs: tabs.map((t) => ({ url: t.url, title: t.title })), blocker: !!blocker };
  try {
    const wc = active().view.webContents;
    out.island = await wc.executeJavaScript("!!document.querySelector('isle-island')");
    out.pageUrl = wc.getURL();
    const ses = session.defaultSession.extensions;
    out.exts = ses.getAllExtensions().map((e) => e.name);
    out.swRunning = (await session.defaultSession.serviceWorkers.getAllRunning?.()) ? Object.keys(session.defaultSession.serviceWorkers.getAllRunning()).length : 0;
  } catch (e) { out.err = String(e); }
  fs.writeFileSync(ENV.ISLE_REPORT || "/tmp/isle-report.json", JSON.stringify(out, null, 2));
  if (ENV.ISLE_XT) { const e = await session.defaultSession.extensions.loadExtension(ENV.ISLE_XT, { allowFileAccess: true }); createTab('http://127.0.0.1:9557/', true); await new Promise((r) => setTimeout(r, 2500)); console.log('XTRES', e.name, active().view.webContents.getTitle()); app.quit(); return; }
  if (ENV.ISLE_MU) {
    const pl = require("./lib/player"); openMusicTab(); await new Promise((r) => setTimeout(r, 1500));
    const page = active().view.webContents;
    await page.executeJavaScript("isleMu.cmd({act:'play',tracks:[{vid:'aaaaaaaaaaa',title:'발랄라이카 [ BALALAIKA / 9Lana ] / 하나코 나나 COVER 아주아주 긴 제목 테스트 테스트 테스트',artist:'Tester'},{vid:'bbbbbbbbbbb',title:'Second',artist:'X'}],idx:0})");
    await new Promise((r) => setTimeout(r, 4500));
    console.log('MU1', JSON.stringify(pl.pub()));
    await page.executeJavaScript("isleMu.cmd({act:'next'})"); await new Promise((r) => setTimeout(r, 4000));
    console.log('MU2', JSON.stringify(pl.pub()));
    fs.writeFileSync('/tmp/mu-page.png', (await page.capturePage()).toPNG());
    const J = (c) => page.executeJavaScript(c), W = (ms) => new Promise((r) => setTimeout(r, ms));
    await J("document.querySelector('#bLike').click()"); await W(900); console.log('LK', JSON.stringify(pl.pub().liked));
    await J("[...document.querySelectorAll('#libList .li')].find(x=>x.textContent.includes('좋아요 한 곡')).click()"); await W(500);
    fs.writeFileSync('/tmp/mu-liked.png', (await page.capturePage()).toPNG());
    await J("document.querySelector('#bVid').click()"); await W(300); await J("document.querySelector('#bLyr').click()"); await W(1500);
    console.log('VBOX', await J("JSON.stringify([...document.querySelectorAll('.vbox')].map(b=>b.getBoundingClientRect()))"), JSON.stringify(mtabBounds()));
    fs.writeFileSync('/tmp/mu-video.png', (await win.webContents.capturePage()).toPNG());
    await J("document.querySelector('#home').click()"); await W(1500);
    console.log('VBOX2', await J("JSON.stringify([...document.querySelectorAll('.vbox')].map(b=>b.getBoundingClientRect()))"), JSON.stringify(mtabBounds()));
    fs.writeFileSync('/tmp/mu-home.png', (await win.webContents.capturePage()).toPNG());
    try { await J("var qq=document.querySelector('#q');qq.value='lofi';qq.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));0"); } catch (e) { console.log('SRCHERR', e.message); } await W(1500);
    fs.writeFileSync('/tmp/mu-subs.png', (await page.capturePage()).toPNG());
    console.log('LIKED', await J("document.querySelector('#libList').textContent")); console.log('ERRS', await J("document.body.scrollWidth+','+innerWidth"));
    pl.toggleMini(true); await new Promise((r) => setTimeout(r, 1500));
    const w = BrowserWindow.getAllWindows().find((x) => x.getTitle().includes("미니")); if (w) fs.writeFileSync('/tmp/mu-mini.png', (await w.webContents.capturePage()).toPNG());
    win.close(); await new Promise((r) => setTimeout(r, 500)); console.log('AFTERCLOSE', win.isDestroyed(), win.isVisible());
    { const mw = BrowserWindow.getAllWindows().find((x) => x.getTitle().includes("미니")); if (mw) { await mw.webContents.executeJavaScript("isleMu.cmd({act:'openTab'})").catch(() => {}); await new Promise((r) => setTimeout(r, 800)); console.log('OPENTAB', win.isVisible(), win.isFocused(), (active().url||'').slice(-12), mw.isDestroyed()); } }
    app.quit(); return;
  }
  if (ENV.ISLE_SRCH) { await new Promise((r) => setTimeout(r, 2500)); const wc = active().view.webContents; await wc.executeJavaScript("document.getElementById('q').value='asdf';document.getElementById('search').requestSubmit();0").catch((e) => console.log('ERR', e)); await new Promise((r) => setTimeout(r, 1500)); console.log('URLAFTER', wc.getURL()); app.quit(); return; }
  if (ENV.ISLE_ST) { const pp = require('url').pathToFileURL(path.join(__dirname, 'shell', 'stellive.html')).href; createTab(pp, true); await new Promise((r) => setTimeout(r, 2500)); fs.writeFileSync('/tmp/st-page.png', (await active().view.webContents.capturePage()).toPNG()); console.log('ST', await active().view.webContents.executeJavaScript("document.querySelectorAll('.lc').length+','+document.querySelectorAll('.mc').length")); app.quit(); return; }
  if (ENV.ISLE_DEMO) {
    const cp = require("child_process"), W = (ms) => new Promise((r) => setTimeout(r, ms));
    const U = (f) => require("url").pathToFileURL(path.join(__dirname, "shell", f)).href;
    const act0 = () => active().view.webContents;
    try { fs.mkdirSync("/tmp/dl", { recursive: true }); app.setPath("downloads", "/tmp/dl"); settings.askDownload = false; } catch {}
    for (const s of [session.defaultSession, act0().session]) s.on("will-download", (_e, it) => { try { if (!it.getSavePath()) it.setSavePath("/tmp/dl/" + Date.now() + "-" + it.getFilename()); } catch {} });
    const ev = []; let t0 = 0; const T = () => Date.now() - t0;
    const rec = cp.spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "x11grab", "-draw_mouse", "0", "-framerate", "30", "-video_size", "1600x900", "-i", process.env.DISPLAY, "-c:v", "libx264", "-preset", "ultrafast", "-crf", "16", "-pix_fmt", "yuv420p", "/tmp/demo_raw.mp4"], { stdio: ["pipe", "inherit", "inherit"] });
    win.setSize(1520, 855); win.center(); const ox = Math.round((1600 - 1520) / 2), oy = Math.round((900 - 855) / 2);
    await W(600); t0 = Date.now() - 350;
    const cap = (s) => ev.push({ t: T(), k: "cap", s });
    const snd = (n) => ev.push({ t: T(), k: "snd", n });
    const R = (wc, sel, i) => wc.executeJavaScript(`(()=>{const e=document.querySelectorAll(${JSON.stringify(sel)})[${i || 0}];if(!e)return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`).catch(() => null);
    const mv = async (wc, view, sel, i, d = 750) => { const r = await R(wc, sel, i); if (!r) { console.log("NOSEL", sel); return null; } const b = view ? view.getBounds() : { x: 0, y: 0 }; const x = ox + b.x + r[0], y = oy + b.y + r[1]; ev.push({ t: T(), k: "move", x, y, d }); await W(d + 80); return [x, y]; };
    const clk = async (wc, view, sel, i, d) => { const p = await mv(wc, view, sel, i, d); if (!p) return; ev.push({ t: T(), k: "click", x: p[0], y: p[1] }); snd("click"); await W(110); await wc.executeJavaScript(`document.querySelectorAll(${JSON.stringify(sel)})[${i || 0}].click()`).catch(() => {}); };
    const typ = async (wc, s) => { for (const ch of s) { ev.push({ t: T(), k: "key" }); await wc.insertText(ch); await W(120 + Math.random() * 60); } };
    const act = () => active().view.webContents;
    // 1 새 탭
    openLeft(true); await W(1800);
    cap("새 탭|시계와 검색창에서 바로 시작하세요"); await W(700);
    await clk(act(), active().view, "#q"); act().executeJavaScript("document.querySelector('#q').focus()"); await W(300);
    await typ(act(), "내일 발표 자료 정리"); await W(900);
    cap("스텔라이브 카드|방송 중인 멤버와 새 영상을 새 탭에서"); await mv(act(), active().view, "#stel .it", 0, 800); await W(900);
    await clk(act(), active().view, "#stel .tab", 1); await W(1800); await mv(act(), active().view, "#stel .it", 2, 700); await W(900);
    await clk(act(), active().view, "#stel .tab", 0); await W(1400);
    cap("새 탭 꾸미기|배경 이미지 · 영상 · 유튜브로 바꾸기"); await W(500);
    await clk(shellWC, null, "#ntSet"); await W(1500);
    await mv(act(), active().view, "#btnUpload", 0, 800); await W(600);
    await act().executeJavaScript(`(async()=>{const c=document.createElement('canvas');c.width=1920;c.height=1080;const x=c.getContext('2d');let g=x.createLinearGradient(0,0,0,1080);g.addColorStop(0,'#0b1d3a');g.addColorStop(.55,'#d9576b');g.addColorStop(1,'#ffb36b');x.fillStyle=g;x.fillRect(0,0,1920,1080);x.fillStyle='#ffe3a3';x.beginPath();x.arc(1330,640,120,0,7);x.fill();for(let i=0;i<3;i++){x.fillStyle=['#5a2e63','#34224f','#1a1233'][i];x.beginPath();x.moveTo(0,1080);for(let k=0;k<=1920;k+=40)x.lineTo(k,760+i*90+Math.sin(k/170+i*2)*70);x.lineTo(1920,1080);x.fill();}const b=await new Promise(r=>c.toBlob(r,'image/png'));const dt=new DataTransfer();dt.items.add(new File([b],'w.png',{type:'image/png'}));const f=document.getElementById('file');f.files=dt.files;f.dispatchEvent(new Event('change',{bubbles:true}));})()`); snd("click"); await W(2200);
    await mv(act(), active().view, "#panel input[type=range]", 2, 700); await W(600);
    await clk(act(), active().view, "#btnClose"); await W(900);
    await clk(shellWC, null, "#ntPeek"); await W(1800); await clk(shellWC, null, "#ntPeek"); await W(900);

    // 2 왼쪽 막대
    cap("왼쪽 막대|앱 · 탭 · 달력을 한곳에서"); await W(500);
    await mv(leftWC, leftView, "#quick > *", 1, 600); await W(500); await mv(leftWC, leftView, "#quick > *", 3, 500); await W(400);
    await clk(leftWC, leftView, "#cGrid > *", 10); await W(500);
    await clk(leftWC, leftView, "#cAdd"); await leftWC.executeJavaScript("document.querySelector('#cAdd').focus()"); await typ(leftWC, "팀 회의 3시");
    leftWC.sendInputEvent({ type: "keyDown", keyCode: "Enter" }); leftWC.sendInputEvent({ type: "keyUp", keyCode: "Enter" }); await W(900);
    await clk(leftWC, leftView, "#cFold"); await W(1500); await clk(leftWC, leftView, "#cFold"); await W(800);
    // 3 섬 패널
    cap("섬 패널|앱 바로가기와 알림을 한 번에"); snd("whoosh"); await clk(shellWC, null, "#isleBtn"); sidebarOpen = true; sbTab = "isle"; layout(); await W(1600);
    for (let i = 0; i < 5; i++) { await mv(panelView.webContents, panelView, ".orb", i, 450); await W(250); } await W(600);
    snd("whoosh"); await clk(shellWC, null, "#isleBtn"); sidebarOpen = false; layout(); await W(800);
    // 4 스텔라이브
    cap("스텔라이브|방송 중인 멤버를 한눈에"); createTab(U("stellive.html"), true); await W(2300);
    await mv(act(), active().view, "#live > *", 1, 700); await W(700); await mv(act(), active().view, "#mem button", 9, 700); await W(500);
    await clk(act(), active().view, "#ntf"); await W(1200);
    // 5 설정
    cap("설정|각종 설정을 확인해보세요"); createTab(U("settings.html"), true); await W(2200);
    await clk(act(), active().view, ".sw", 0); await W(700); await clk(act(), active().view, ".sw", 1); await W(1200);
    // 6 뮤직
    cap("섬 뮤직|검색 · 재생 · 가사까지"); openMusicTab(); await W(2200);
    const pg = act(); await pg.executeJavaScript("isleMu.cmd({act:'play',tracks:[{vid:'aaaaaaaaaaa',title:'Alice in Musicland | StelLive Cover',artist:'시라유키 히나'},{vid:'bbbbbbbbbbb',title:'Second song',artist:'X'}],idx:0})"); await W(2500);
    await clk(pg, active().view, "#bLike"); await W(900);
    await clk(pg, active().view, "#libList .li", 1); await W(1500);
    cap("미니 플레이어|창을 닫아도 음악은 계속"); require("./lib/player").toggleMini(true); await W(2600); require("./lib/player").toggleMini(false); await W(800);
    // 7 다운로드
    cap("다운로드|진행률과 속도를 한눈에"); act().downloadURL("http://127.0.0.1:9556/slow"); await W(900);
    snd("whoosh"); await clk(shellWC, null, "#dlBtn"); await W(3800);
    await clk(shellWC, null, "#dlBtn"); await W(600);
    // 8 화면 분할
    cap("화면 분할|두 탭을 나란히"); createTab(null, true); await W(1800);
    await clk(shellWC, null, "#splitBtn"); await W(3000); await clk(shellWC, null, "#splitBtn"); await W(1000);
    // 9 AI 패널
    cap("광고 차단과 AI는 상단 막대에서"); await mv(shellWC, null, "#shield", 0, 800); await W(900); await mv(shellWC, null, "#aiBtn", 0, 600); await W(1200);
    ev.push({ t: T(), k: "end", ox, oy }); fs.writeFileSync("/tmp/demo_ev.json", JSON.stringify(ev));
    rec.stdin.write("q"); await W(1500); app.quit(); return;
  }
  if (ENV.ISLE_SHOTS) {
    const cp = require("child_process"), W = (ms) => new Promise((r) => setTimeout(r, ms)), shot = (n) => { try { cp.execSync("import -window root /tmp/shots/" + n + ".png"); } catch (e) { console.log("SHOTERR", e.message); } };
    fs.mkdirSync("/tmp/shots", { recursive: true });
    const U = (f) => require("url").pathToFileURL(path.join(__dirname, "shell", f)).href;
    win.setSize(1360, 860); win.center(); openLeft(true); await W(1500); shot("1-newtab");
    sidebarOpen = true; sbTab = "isle"; layout(); await W(2500); shot("8-island"); sidebarOpen = false; layout();
    createTab(U("stellive.html"), true); await W(2500); shot("2-stellive");
    createTab(U("settings.html"), true); await W(2500); shot("3-settings");
    const pl = require("./lib/player"); openMusicTab(); await W(1800);
    const pg = active().view.webContents;
    await pg.executeJavaScript("isleMu.cmd({act:'play',tracks:[{vid:'aaaaaaaaaaa',title:'Alice in Musicland | StelLive Cover',artist:'시라유키 히나'},{vid:'bbbbbbbbbbb',title:'Second song',artist:'X'}],idx:0})"); await W(4000);
    await pg.executeJavaScript("document.querySelector('#bLike').click()"); await W(600); shot("4-music-home");
    await pg.executeJavaScript("[...document.querySelectorAll('#libList .li')].find(x=>x.textContent.includes('최근 재생')).click()"); await W(700); shot("5-music-playlist");
    shot("5b-music-wide"); dlShow(true, false); await W(700); shot("6-downloads");
    dlShow(false); pl.toggleMini(true); await W(1500); shot("7-mini");
    app.quit(); return;
  }
  if (ENV.ISLE_DL2) { active().view.webContents.downloadURL('http://127.0.0.1:9556/a.zip'); await new Promise((r) => setTimeout(r, 1500)); active().view.webContents.downloadURL('http://127.0.0.1:9556/slow'); await new Promise((r) => setTimeout(r, 3500)); try { fs.writeFileSync('/tmp/dl-panel.png', (await dlWC.capturePage()).toPNG()); } catch (e) { console.log('DLERR', e.message); } app.quit(); return; }
  if (ENV.ISLE_DL) { active().view.webContents.downloadURL(ENV.ISLE_DL); await new Promise((r) => setTimeout(r, 3500)); try { fs.writeFileSync("/tmp/dl-panel.png", (await dlWC.capturePage()).toPNG()); } catch {} }
  if (ENV.ISLE_SHOT) { const img = await win.webContents.capturePage(); fs.writeFileSync(ENV.ISLE_SHOT, img.toPNG()); try { const l = await leftWC.capturePage(); fs.writeFileSync(ENV.ISLE_SHOT.replace(/\.png$/, "-left.png"), l.toPNG()); } catch {} try { const v = await active().view.webContents.capturePage(); fs.writeFileSync(ENV.ISLE_SHOT.replace(/\.png$/, "-page.png"), v.toPNG()); } catch {} }
  app.quit();
}

app.on("before-quit", () => { const keepInfo = new Set(Object.values(settings.profTabs || {}).flat()); settings.tabInfo = { ...Object.fromEntries(Object.entries(settings.tabInfo || {}).filter(([u]) => keepInfo.has(u))), ...tabInfo() }; settings.tabs = tabs.filter((t) => !t.music).map((t) => t.url).filter((u) => u && !/^(data:|chrome-extension:)/.test(u) && !/shell\/settings\.html/.test(u)); saveSettings(); });
app.on("window-all-closed", () => app.quit());
// ── macOS ──
// 복사·붙여넣기(⌘C/⌘V)는 메뉴가 있어야 동작한다. 탭·주소창 단축키는 onKey 가 맡으므로 겹치는 항목은 넣지 않는다
function macMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: "섬 브라우저", submenu: [{ role: "about", label: "섬 브라우저 정보" }, { type: "separator" }, { label: "설정", accelerator: "Cmd+,", click: () => { if (win && !win.isDestroyed()) { win.show(); openSettings(); } } }, { type: "separator" }, { role: "hide", label: "가리기" }, { role: "hideOthers", label: "다른 앱 가리기" }, { role: "unhide", label: "모두 보기" }, { type: "separator" }, { role: "quit", label: "종료" }] },
    { label: "편집", submenu: [{ role: "undo", label: "실행 취소" }, { role: "redo", label: "다시 실행" }, { type: "separator" }, { role: "cut", label: "잘라내기" }, { role: "copy", label: "복사" }, { role: "paste", label: "붙여넣기" }, { role: "selectAll", label: "전체 선택" }] },
    { label: "창", role: "window", submenu: [{ role: "minimize", label: "최소화" }, { role: "zoom", label: "확대/축소" }, { role: "togglefullscreen", label: "전체 화면" }] },
  ]));
}
// 다른 앱에서 누른 링크: macOS 는 실행 인자가 아니라 이 이벤트로 준다 (창이 뜨기 전이면 기다렸다가 연다)
let openLater = [], ready = false;
app.on("open-url", (e, u) => { e.preventDefault(); if (!/^https?:\/\//i.test(u)) return; if (ready && win && !win.isDestroyed()) { win.show(); win.focus(); createTab(u, true); } else openLater.push(u); });
app.on("open-file", (e, p) => { e.preventDefault(); const u = LOCAL.fromPath(p); if (!u) return; if (ready && win && !win.isDestroyed()) { win.show(); win.focus(); createTab(u, true); } else openLater.push(u); });
app.on("activate", () => { if (ready && win && !win.isDestroyed()) { win.show(); win.focus(); } });
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();
else {
  app.on("second-instance", (_e, argv, cwd) => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); const u = argv.find((a) => /^https?:\/\//.test(a)) || LOCAL.fromArgs(argv, cwd); if (u) createTab(u, true); } });
  app.whenReady().then(start).then(() => { ready = true; openLater.splice(0).forEach((u) => createTab(u, true)); }).then(setupAutoUpdate);
}

// ── 자동 업데이트 (GitHub Releases) ──
// 설치 파일로 설치한 앱에서만 동작합니다. npm start 개발 실행에서는 꺼져 있습니다.
function setupAutoUpdate() {
  if (!app.isPackaged) return;
  if (MAC || (LINUX && !process.env.APPIMAGE)) return updateNotice();
  let autoUpdater;
  try { ({ autoUpdater } = require("electron-updater")); } catch { return; }
  autoUpdater.on("update-downloaded", (info) => {
    dialog.showMessageBox(win && !win.isDestroyed() ? win : undefined, {
      type: "info", buttons: ["지금 다시 시작", "나중에"], defaultId: 0, cancelId: 1,
      title: "섬 브라우저 업데이트", message: `새 버전 ${info.version}이 준비됐어요.`, detail: "다시 시작하면 적용돼요. '나중에'를 눌러도 앱을 끌 때 자동으로 설치돼요.",
    }).then((r) => { if (r.response === 0) autoUpdater.quitAndInstall(); }).catch(() => {});
  });
  autoUpdater.on("error", (e) => console.log("update error", e && e.message));
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  setTimeout(check, 8000);
  setInterval(check, 3 * 60 * 60 * 1000);
}

// macOS(애플 서명 없음)와 deb 설치본은 스스로 바꿔 끼울 수 없어서, 새 버전이 나오면 받는 곳만 알려 준다
function updateNotice() {
  const repo = LITE ? "myakho/isle-browser-lite-apps" : "in875191-prog/isle-browser-apps", want = MAC ? /\.dmg$/i : /\.deb$/i;
  const num = (v) => String(v || "").replace(/^v/, "").split(".").map(Number);
  let told = "";
  const check = async () => {
    try {
      const r = await net.fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } });
      if (!r.ok) return;
      const d = await r.json(), a = num(d.tag_name), b = num(app.getVersion());
      if (a.length !== 3 || a.some(Number.isNaN) || !((a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0)) return;
      if (told === d.tag_name || !(d.assets || []).some((x) => want.test(x.name))) return;
      told = d.tag_name;
      const x = await dialog.showMessageBox(win && !win.isDestroyed() ? win : undefined, { type: "info", buttons: ["받으러 가기", "나중에"], defaultId: 0, cancelId: 1, title: "섬 브라우저 업데이트", message: `새 버전 ${a.join(".")}이 나왔어요.`, detail: "새 파일을 받아 다시 설치하면 적용돼요. 설정과 탭은 그대로 남아요." });
      if (x.response === 0) createTab(`https://github.com/${repo}/releases/latest`, true);
    } catch {}
  };
  setTimeout(check, 8000);
  setInterval(check, 3 * 60 * 60 * 1000);
}
