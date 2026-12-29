"use strict";
// 기기 고르기 창: 사이트가 USB · HID · 시리얼 · 블루투스 기기나 공유할 화면을 고르게 할 때 뜬다. Electron 에는 이 창이 없어서 직접 만든다
const path = require("path");
const { BrowserWindow, ipcMain, desktopCapturer, nativeTheme } = require("electron");
let cur = null, C = null, bt = null, hidList = [], usbList = [], serList = [];
const send = () => { if (cur && !cur.w.isDestroyed()) cur.w.webContents.send("pick:state", view()); };
const view = () => cur && { kind: cur.kind, host: cur.host, items: cur.items, audio: !!cur.audio };
function finish(id, extra) { const c = cur; if (!c) return; cur = null; try { c.done(id || "", extra || {}); } catch {} if (!c.w.isDestroyed()) c.w.destroy(); }
/** kind: usb · hid · serial · bluetooth · screen */
function open(kind, url, items, done, opt = {}) {
  finish("");
  let host = ""; try { const u = new URL(url); host = u.protocol === "file:" ? decodeURIComponent(u.pathname.split("/").pop() || "") : u.hostname; } catch {}
  const big = kind === "screen", p = C.win();
  const w = new BrowserWindow({ parent: p, modal: true, width: big ? 700 : 440, height: big ? 540 : 430, resizable: false, minimizable: false, maximizable: false, frame: false, show: false, backgroundColor: nativeTheme.shouldUseDarkColors ? "#171920" : "#ffffff", webPreferences: { preload: path.join(C.dir, "preload-shell.js"), sandbox: true, contextIsolation: true } });
  w.removeMenu(); cur = { kind, host, items, done, w, ...opt }; const me = cur;
  w.once("ready-to-show", () => { if (!w.isDestroyed()) w.show(); });
  w.on("closed", () => { if (cur === me) finish(""); });
  w.loadFile(path.join(C.dir, "shell", "picker.html")).catch(() => finish(""));
}
const update = (kind, f) => { if (cur && cur.kind === kind) { cur.items = f(cur.items); send(); } };
const hex = (n) => (n == null ? "" : Number(n).toString(16).padStart(4, "0").toUpperCase());
const usbIt = (d) => ({ id: d.deviceId, name: d.productName || d.name || "", sub: [d.manufacturerName, d.vendorId != null ? hex(d.vendorId) + ":" + hex(d.productId) : ""].filter(Boolean).join(" · ") });
const serIt = (d) => ({ id: d.portId, name: d.displayName || d.portName || "", sub: d.displayName && d.portName ? d.portName : "" });
const add = (it) => (l) => (l.some((x) => x.id === it.id) ? l : [...l, it]), del = (id) => (l) => l.filter((x) => x.id !== id);
const uniq = (l) => l.filter((x, i) => l.findIndex((y) => y.id === x.id) === i);
const urlOf = (f, wc) => { try { return (f && f.url) || (wc && wc.getURL()) || ""; } catch { return ""; } };

// 고른 기기 기억하기: 크롬처럼 다음에 그 사이트를 열면 창 없이 바로 쓴다. 설정 → 사이트 권한에 나오고 거기서 지울 수 있다
const once = new Set(); // 번호가 없는 기기 · 내 파일에서 고른 기기는 앱을 끌 때까지만
const orig = (u) => { try { const x = new URL(u); return x.protocol === "file:" ? "file:" : x.origin; } catch { return ""; } };
const num = (v) => { const n = typeof v === "string" ? parseInt(v, /^0x/i.test(v) ? 16 : 10) : v; return Number.isFinite(n) ? hex(n) : ""; };
const devKey = (o, kind, d) => { const v = num(d.vendorId), p = num(d.productId); return o && o !== "file:" && v && p ? `${o}|${kind}:${v}-${p}` : ""; };
function remember(url, kind, d) {
  if (!d) return; const o = orig(url), k = devKey(o, kind, d); once.add([o, kind, d.deviceId || d.portId].join("|")); if (!k) return;
  const name = String(d.productName || d.name || d.displayName || "").replace(/[|:]/g, " ").trim().slice(0, 60), s = C.settings();
  if (!allowed(k)) { s.perms = { ...(s.perms || {}), [k + " " + name]: true }; C.save(); }
}
const allowed = (k) => { const P = C.settings().perms || {}; return Object.keys(P).some((x) => P[x] === true && x.startsWith(k + " ")); };

exports.init = (tools) => {
  C = tools;
  const mine = (e) => cur && !cur.w.isDestroyed() && e.sender === cur.w.webContents;
  ipcMain.handle("pick:get", (e) => (mine(e) ? view() : null));
  ipcMain.handle("pick:done", (e, id, extra) => { if (!mine(e)) return; id = String(id || ""); finish(!id || cur.items.some((x) => x.id === id) ? id : "", { audio: !!(extra && extra.audio) }); });
};
/** 계정(세션)마다 한 번 */
exports.session = (ses) => {
  ses.setDevicePermissionHandler(({ deviceType, origin, device }) => { const o = orig(origin), k = devKey(o, deviceType, device); return once.has([o, deviceType, device.deviceId || device.portId].join("|")) && !(k && !allowed(k)) || !!k && allowed(k); });
  ses.on("select-hid-device", (e, d, cb) => { e.preventDefault(); const u = urlOf(d.frame), all = [...d.deviceList]; hidList = all; open("hid", u, uniq(all.map(usbIt)), (id) => { remember(u, "hid", all.find((x) => x.deviceId === id)); cb(id || null); }); });
  ses.on("hid-device-added", (_e, d) => { hidList.push(d.device); update("hid", add(usbIt(d.device))); }); ses.on("hid-device-removed", (_e, d) => update("hid", del(d.device.deviceId)));
  ses.on("select-usb-device", (e, d, cb) => { e.preventDefault(); const u = urlOf(d.frame), all = [...d.deviceList]; usbList = all; open("usb", u, all.map(usbIt), (id) => { remember(u, "usb", all.find((x) => x.deviceId === id)); if (id) cb(id); else cb(); }); });
  ses.on("usb-device-added", (_e, d) => { if (!d) return; usbList.push(d.device || d); update("usb", add(usbIt(d.device || d))); }); ses.on("usb-device-removed", (_e, d) => d && update("usb", del((d.device || d).deviceId)));
  ses.on("select-serial-port", (e, list, wc, cb) => { e.preventDefault(); const u = urlOf(null, wc), all = [...list]; serList = all; open("serial", u, all.map(serIt), (id) => { remember(u, "serial", all.find((x) => x.portId === id)); cb(id); }); });
  ses.on("serial-port-added", (_e, p) => { serList.push(p); update("serial", add(serIt(p))); }); ses.on("serial-port-removed", (_e, p) => update("serial", del(p.portId)));
  ses.setDisplayMediaRequestHandler(async (req, cb) => {
    const no = () => { try { cb(null); } catch {} };
    try {
      if (!req.videoRequested) return no();
      const get = () => desktopCapturer.getSources({ types: ["screen", "window"], thumbnailSize: { width: 320, height: 200 } });
      let src = await get(); for (let i = 0; i < 2 && !src.length; i++) { await new Promise((r) => setTimeout(r, 400)); src = await get(); }
      const items = src.map((s) => ({ id: s.id, name: s.name, sub: s.id.startsWith("screen:") ? "screen" : "window", img: s.thumbnail.isEmpty() ? "" : s.thumbnail.toDataURL() }));
      open("screen", urlOf(req.frame) || req.securityOrigin, items, (id, x) => { const s = src.find((y) => y.id === id); if (!s) return no(); cb(x.audio && process.platform === "win32" ? { video: s, audio: "loopback" } : { video: s }); }, { audio: req.audioRequested && process.platform === "win32" });
    } catch (e) { console.error("[pick]", e?.message || e); no(); }
  });
};
/** 블루투스는 찾는 동안 같은 신호가 여러 번 온다 → 창은 하나만 두고 목록만 늘린다 */
exports.contents = (wc) => wc.on("select-bluetooth-device", (e, list, cb) => {
  e.preventDefault(); const items = list.map((d) => ({ id: d.deviceId, name: d.deviceName || "", sub: d.deviceId }));
  if (cur && cur.kind === "bluetooth" && cur.wc === wc) { cur.items = items; bt.cb = cb; send(); return; }
  const me = { wc, cb, last: (id) => (bt === me ? bt.cb : cb)(id) }; bt = me; open("bluetooth", urlOf(null, wc), items, (id) => me.last(id), me);
});
