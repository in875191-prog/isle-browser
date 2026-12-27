"use strict";
// 처음 켰을 때 안내: 환영 → 화면 구성 → 쓰임새 → 추천 설정 → 계정·로그인 → 준비 끝
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const api = window.isle;
const N = 6;
let step = 0;
const ch = { layout: "vertical", side: "left", theme: "system", uses: new Set(), aiSite: "claude", logins: new Set(), name: "" };
const REC = [
  { k: "adblock", t: "광고 · 추적기 차단", d: "웹 광고와 추적기를 막아요", on: () => true },
  { k: "ytAdskip", t: "유튜브 광고 건너뛰기", d: "영상 광고를 자동으로 넘겨요", on: (u) => u.has("video") || u.has("music"), why: ["video", "music"] },
  { k: "chzzkMax", t: "치지직 최고 화질", d: "방송을 열면 가장 높은 화질로", on: (u) => u.has("video"), why: ["video"] },
  { k: "restoreTabs", t: "지난 탭 다시 열기", d: "껐다 켜도 하던 작업이 그대로", on: () => true },
  { k: "sleep", t: "안 보는 탭 재우기", d: "15분 안 본 탭은 메모리에서 내려요", on: (u) => u.has("work") || u.has("light") || u.has("study"), why: ["work", "light"] },
  { k: "suggest", t: "검색어 추천", d: "주소창에 쓰는 동안 추천 검색어를 보여 줘요", on: (u) => !u.has("light") || u.has("study"), why: ["study"] },
  { k: "sysCard", t: "CPU · 메모리 보기", d: "왼쪽 막대 아래에 사용량을 보여 줘요", on: (u) => u.has("light"), why: ["light"] },
];
const UNAME = { work: "업무", study: "공부", music: "음악", video: "영상", ai: "AI", light: "가벼움" };
const recVal = {};
let recTouched = new Set();
const AIS = { claude: ["Claude", "#d97757"], chatgpt: ["ChatGPT", "#10a37f"], gemini: ["Gemini", "#4285f4"] };

function show(n) {
  step = Math.max(0, Math.min(N - 1, n));
  $$(".page").forEach((p) => p.classList.toggle("on", +p.dataset.p === step));
  $$("#steps li").forEach((li) => { const i = +li.dataset.p; li.classList.toggle("on", i === step); li.classList.toggle("done", i < step); });
  $("#prev").hidden = step === 0; $("#skip").hidden = step === N - 1;
  $("#next").textContent = step === 0 ? "시작해 볼까요" : step === N - 1 ? "섬 브라우저 시작하기" : "다음";
  if (step === 3) drawRecs();
  if (step === 4) drawLogins();
  if (step === 5) drawSum();
  const f = $(".page.on .field"); if (f) setTimeout(() => f.focus(), 60);
}
function drawRecs() {
  const box = $("#recs"); box.textContent = "";
  for (const r of REC) {
    if (!recTouched.has(r.k)) recVal[r.k] = !!r.on(ch.uses);
    const why = (r.why || []).filter((u) => ch.uses.has(u)).map((u) => UNAME[u]);
    const row = document.createElement("div"); row.className = "rec";
    row.innerHTML = `<div class="t"><b>${r.t}${why.length ? `<span class="why">${why.join(" · ")}</span>` : ""}</b><small>${r.d}</small></div><label class="sw"><input type="checkbox"${recVal[r.k] ? " checked" : ""}><i></i></label>`;
    row.querySelector("input").addEventListener("change", (e) => { recVal[r.k] = e.target.checked; recTouched.add(r.k); });
    box.append(row);
  }
  $("#aiRow").style.display = ch.uses.has("ai") || ch.uses.has("study") || ch.uses.has("work") ? "" : "none";
  $$("#aiSeg button").forEach((b) => b.classList.toggle("on", b.dataset.a === ch.aiSite));
}
function drawLogins() {
  if (!ch.logins.size && !drawLogins.done) { drawLogins.done = true; if (ch.uses.has("video") || ch.uses.has("music")) ch.logins.add("google"); if (ch.uses.has("video")) ch.logins.add("naver");}
  $$(".login").forEach((b) => b.classList.toggle("on", ch.logins.has(b.dataset.k)));
}
function drawSum() {
  const L = { vertical: "세로 탭", tidy: "깔끔", duo: "앱 · 탭 나눔", slim: "아이콘 막대", top: "가로 탭", line: "한 줄", dock: "아래 독", zen: "집중" }, T = { system: "컴퓨터 설정", light: "밝게", dark: "어둡게" };
  const on = REC.filter((r) => recVal[r.k] ?? r.on(ch.uses)).map((r) => r.t);
  const lg = [...ch.logins].map((k) => (k === "google" ? "Google" : "네이버"));
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  $("#sum").innerHTML = `화면: <b>${L[ch.layout]}${["vertical", "tidy", "duo", "slim"].includes(ch.layout) ? (ch.side === "right" ? " (오른쪽)" : "") : ""}</b> · 테마: <b>${T[ch.theme]}</b><br>켜 둘 것: <b>${on.join(", ") || "없음"}</b><br>계정 이름: <b>${esc(($("#pname").value || "").trim() || "기본")}</b>${lg.length ? `<br>열어 줄 로그인: <b>${lg.join(", ")}</b>` : ""}`;
}
async function finish() {
  const out = { layout: ch.layout, side: ch.side, theme: ch.theme, aiSite: ch.aiSite, name: ($("#pname").value || "").trim(), logins: [...ch.logins] };
  for (const r of REC) out[r.k] = !!(recVal[r.k] ?? r.on(ch.uses));
  $("#next").disabled = true;
  try { await api.welcomeDone(out); } catch {}
  window.close();
}

$$(".lay").forEach((b) => b.addEventListener("click", () => { ch.layout = b.dataset.l; $$(".lay").forEach((x) => x.classList.toggle("on", x === b)); }));
$$("#sideSeg button").forEach((b) => b.addEventListener("click", () => { ch.side = b.dataset.s; $$("#sideSeg button").forEach((x) => x.classList.toggle("on", x === b)); }));
$$("#langSeg button").forEach((b) => b.addEventListener("click", () => { if (!b.classList.contains("on")) api.welcomeLang(b.dataset.g); }));
$$("#themeSeg button").forEach((b) => b.addEventListener("click", () => { ch.theme = b.dataset.t; $$("#themeSeg button").forEach((x) => x.classList.toggle("on", x === b)); }));
$$(".use").forEach((b) => b.addEventListener("click", () => { const u = b.dataset.u; ch.uses.has(u) ? ch.uses.delete(u) : ch.uses.add(u); b.classList.toggle("on", ch.uses.has(u)); }));
$$("#aiSeg button").forEach((b) => b.addEventListener("click", () => { ch.aiSite = b.dataset.a; $$("#aiSeg button").forEach((x) => x.classList.toggle("on", x === b)); }));
$$(".login").forEach((b) => b.addEventListener("click", () => { const k = b.dataset.k; ch.logins.has(k) ? ch.logins.delete(k) : ch.logins.add(k); b.classList.toggle("on", ch.logins.has(k)); }));
$$("#steps li").forEach((li) => li.addEventListener("click", () => { if (+li.dataset.p <= step) show(+li.dataset.p); }));
$("#next").addEventListener("click", () => (step === N - 1 ? finish() : show(step + 1)));
$("#prev").addEventListener("click", () => show(step - 1));
$("#skip").addEventListener("click", async () => { try { await api.welcomeSkip(); } catch {} window.close(); });
$("#close").addEventListener("click", async () => { try { await api.welcomeSkip(); } catch {} window.close(); });
document.addEventListener("keydown", (e) => {
  if (e.isComposing) return;
  if (e.key === "Escape") $("#close").click();
  else if (e.key === "Enter" && !(e.target && e.target.closest && e.target.closest("button"))) $("#next").click();
});

(async () => {
  try { const g = await api.welcomeGet(); if (g) { ch.theme = g.theme || "system"; ch.aiSite = g.aiSite || "claude"; $$("#langSeg button").forEach((x) => x.classList.toggle("on", x.dataset.g === g.lang)); } } catch {}
  $$(".lay").forEach((x) => x.classList.toggle("on", x.dataset.l === ch.layout));
  $$("#themeSeg button").forEach((x) => x.classList.toggle("on", x.dataset.t === ch.theme));
  $$("#sideSeg button").forEach((x) => x.classList.toggle("on", x.dataset.s === ch.side));
  $$("[data-i]").forEach((e) => { e.innerHTML = window.ICON ? ICON(e.dataset.i, +e.dataset.s || 16) : ""; });
  show(0);
})();
