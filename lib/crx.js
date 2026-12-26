"use strict";
// 크롬 확장(.crx / .zip)을 폴더로 풀어 준다 — 외부 패키지 없이 zlib 만 사용
const fs = require("fs"), path = require("path"), zlib = require("zlib");
function zipStart(buf) {
  if (buf.slice(0, 4).toString() === "Cr24") { // CRX
    const v = buf.readUInt32LE(4);
    if (v === 2) return 16 + buf.readUInt32LE(8) + buf.readUInt32LE(12);
    if (v === 3) return 12 + buf.readUInt32LE(8);
    throw new Error("지원하지 않는 CRX 버전");
  }
  return 0;
}
function unzip(buf, dest) {
  buf = buf.slice(zipStart(buf));
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error("zip 형식이 아니에요");
  const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  fs.mkdirSync(dest, { recursive: true });
  for (let i = 0; i < n; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nl).toString("utf8"); p += 46 + nl + xl + cl;
    const out = path.resolve(dest, name);
    if (!out.startsWith(path.resolve(dest) + path.sep)) continue; // 경로 탈출 방지
    if (name.endsWith("/")) { fs.mkdirSync(out, { recursive: true }); continue; }
    const lnl = buf.readUInt16LE(lo + 26), lxl = buf.readUInt16LE(lo + 28), ds = lo + 30 + lnl + lxl;
    const raw = buf.slice(ds, ds + csize);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, method === 0 ? raw : zlib.inflateRawSync(raw));
  }
}
const idFrom = (s) => { const m = /([a-p]{32})/.exec(String(s || "")); return m ? m[1] : null; };
module.exports = { unzip, idFrom };
