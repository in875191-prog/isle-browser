"use strict";
// 광고 차단 규칙 받기 · 갱신. uBlock Origin 과 EasyList 의 공개 목록을 받아 차단 엔진 파일로 만들어 둔다.
// 목록은 앱에 넣지 않고 사용자의 컴퓨터가 원래 배포 주소에서 직접 받는다. 읽어 들이는 일은 무거워 따로 도는 작업자(worker)가 한다.
const path = require("path"), fs = require("fs"), wt = require("worker_threads");
const U = "https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/", G = "https://raw.githubusercontent.com/ghostery/adblocker/master/packages/adblocker/assets/";
const LISTS = ["filters", "filters-general", "filters-2020", "filters-2021", "filters-2022", "filters-2023", "filters-2024", "filters-2025", "filters-2026", "quick-fixes", "unbreak", "badware", "privacy", "resource-abuse"].map((n) => U + n + ".txt")
  .concat([G + "easylist/easylist.txt", G + "easylist/easyprivacy.txt", G + "peter-lowe/serverlist.txt"]);
const RES = G + "ublock-origin/resources.json"; // uBlock Origin 의 처리 스크립트
const MUST = [U + "filters.txt", U + "quick-fixes.txt", G + "easylist/easylist.txt"];
const ENVS = [["ext_ublock", true], ["ext_ubol", false], ["env_chromium", true], ["env_firefox", false], ["env_mobile", false], ["env_safari", false], ["env_mv3", false], ["cap_html_filtering", false], ["cap_user_stylesheet", true], ["false", false], ["adguard", false]];

if (!wt.isMainThread && wt.workerData && wt.workerData.isleUbo) {
  const { texts, res, out } = wt.workerData; // out 은 임시 파일. 다 쓴 뒤 이름을 바꿔 반쪽 파일이 남지 않게 한다
  const { FiltersEngine } = require("@ghostery/adblocker");
  const e = FiltersEngine.parse(texts.join("\n"), { loadCosmeticFilters: true, loadNetworkFilters: true, enableCompression: false });
  e.updateResources(res, String(res.length));
  fs.writeFileSync(out + ".tmp", e.serialize()); fs.renameSync(out + ".tmp", out);
  wt.parentPort.postMessage({ ok: true });
} else {
  const env = (e) => { try { e.updateEnv(new Map(ENVS)); } catch {} return e; };
  exports.load = (file, Engine) => env(Engine.deserialize(new Uint8Array(fs.readFileSync(file))));
  exports.age = (file) => { try { return Date.now() - fs.statSync(file).mtimeMs; } catch { return Infinity; } };
  exports.update = async (file, fetch) => {
    const get = async (u) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 40000); try { const r = await fetch(u, { signal: c.signal, cache: "no-cache" }); if (!r.ok) throw new Error(r.status + " " + u); return await r.text(); } finally { clearTimeout(t); } };
    const res = await get(RES); JSON.parse(res);
    const texts = await Promise.all(LISTS.map((u) => get(u).catch((e) => { if (MUST.includes(u)) throw e; return ""; }))); // 덜 중요한 목록은 못 받아도 넘어간다
    await new Promise((ok, no) => { const w = new wt.Worker(__filename, { workerData: { isleUbo: 1, texts, res, out: file } }); let done = false; w.on("message", () => { done = true; ok(); }); w.on("error", no); w.on("exit", (c) => { if (!done) no(new Error("worker " + c)); }); });
  };
}
