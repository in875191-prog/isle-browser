"use strict";
const $ = (i) => document.getElementById(i), T = { usb: "USB 기기 선택", hid: "연결할 기기 선택", serial: "시리얼 포트 선택", bluetooth: "블루투스 기기 선택", screen: "공유할 화면 선택" };
const EMPTY = { bluetooth: "주변 기기를 찾는 중이에요. 기기의 블루투스가 켜져 있는지 확인해 주세요.", screen: "공유할 수 있는 화면이 없어요." };
let sel = "";
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const done = (id) => isle.pickDone(id, { audio: $("snd").checked });
function draw(s) {
  if (!s) return;
  document.body.className = s.kind; $("h").textContent = T[s.kind]; $("host").textContent = s.host; $("why").hidden = s.kind === "screen"; $("aud").hidden = !s.audio; $("ok").textContent = s.kind === "screen" ? "공유" : "연결";
  if (!s.items.some((x) => x.id === sel)) sel = "";
  const L = $("list"), top = L.scrollTop; L.textContent = "";
  for (const it of s.items) {
    const b = el("button", "it" + (it.id === sel ? " on" : "")); b.setAttribute("role", "option"); b.setAttribute("aria-selected", String(it.id === sel));
    if (it.img) { const i = el("img"); i.src = it.img; i.alt = ""; b.append(i); }
    const t = el("span"); t.append(el("b", it.name ? "ttl" : "", it.name || "이름 없는 기기")); if (it.sub) t.append(el("small", s.kind === "screen" ? "" : "ttl", s.kind === "screen" ? (it.sub === "screen" ? "전체 화면" : "창") : it.sub)); b.append(t);
    b.onclick = () => { sel = it.id; draw(s); }; b.ondblclick = () => done(it.id); L.append(b);
  }
  if (!s.items.length) L.append(el("div", "", EMPTY[s.kind] || "연결된 기기가 없어요. 기기를 꽂으면 여기에 바로 나타나요.")), L.lastChild.id = "empty";
  L.scrollTop = top; $("ok").disabled = !sel;
}
$("ok").onclick = () => sel && done(sel); $("no").onclick = () => done("");
addEventListener("keydown", (e) => { if (e.key === "Escape") done(""); else if (e.key === "Enter" && sel) { e.preventDefault(); done(sel); } });
isle.on("pick:state", draw); isle.pickGet().then(draw);
