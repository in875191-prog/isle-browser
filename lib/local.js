"use strict";
// 이 컴퓨터에 있는 파일 열기 (index.html · PDF · 그림 …)
const fs = require("fs"), path = require("path"), { pathToFileURL, fileURLToPath } = require("url");
const EXT = /\.(x?html?|mht(ml)?|svg|pdf|txt|md|json|xml|png|jpe?g|gif|webp|avif|bmp|mp4|webm|mp3|ogg|wav)$/i;
const EXTS = ["html", "htm", "xhtml", "mhtml", "svg", "pdf", "txt", "md", "json", "xml", "png", "jpg", "jpeg", "gif", "webp", "avif", "bmp", "mp4", "webm", "mp3", "ogg", "wav"];
const isFile = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };
/** 주소창에 적은 것이 파일 경로면 file:// 주소로. 폴더면 그 안의 index.html. 아니면 "" */
exports.fromText = (t) => {
  t = String(t || "").trim().replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1");
  if (/^file:\/\//i.test(t)) return t;
  if (process.platform === "win32" ? !/^[a-z]:[\\/]/i.test(t) : !/^\/[^/]/.test(t)) return "";
  try { if (fs.statSync(t).isDirectory()) { const i = ["index.html", "index.htm"].map((f) => path.join(t, f)).find(isFile); return pathToFileURL(i || t).href; } } catch { if (process.platform !== "win32") return ""; }
  return pathToFileURL(t).href; // 없는 파일이면 '페이지를 열 수 없어요' 로 알려 준다
};
/** 더블클릭 · '연결 프로그램' 으로 받은 실행 인자에서 파일 찾기 */
exports.fromArgs = (argv, cwd) => { for (const a of argv.slice(1)) { if (!a || a.startsWith("-")) continue; let p = a; if (/^file:/i.test(a)) { try { p = fileURLToPath(a); } catch { continue; } } if (!EXT.test(p)) continue; p = path.resolve(cwd || process.cwd(), p); if (isFile(p)) return pathToFileURL(p).href; } return ""; };
exports.fromPath = (p) => (p && EXT.test(p) && isFile(p) ? pathToFileURL(p).href : "");
exports.EXTS = EXTS;
/** 연 html 이 컴퓨터의 다른 파일을 읽어 가지 못하게 한다 (크롬과 같음). 스크립트 · 그림 · 스타일은 되고, 읽기 요청은 막고, 안쪽 화면은 같은 폴더 아래의 문서만 */
exports.blocked = (d, page, appBase) => {
  if (!/^file:/i.test(d.url) || d.resourceType === "mainFrame" || !/^file:/i.test(page) || page.startsWith(appBase)) return false;
  if (["script", "stylesheet", "image", "font", "media"].includes(d.resourceType)) return false;
  if (d.resourceType === "subFrame" || d.resourceType === "object") { const u = d.url.split(/[?#]/)[0], dir = page.split(/[?#]/)[0].replace(/[^/]*$/, ""); return !(u.startsWith(dir) && /\.(x?html?|svg|pdf|png|jpe?g|gif|webp)$/i.test(u)); }
  return true;
};
