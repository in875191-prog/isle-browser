// 새 탭 아래: 스텔라이브 방송 중인 멤버 · 새 영상을 앨범 카드로 보여 준다 (섬 브라우저 전용)
(() => {
  if (!window.isleHome) return;
  const box = document.createElement("section");
  box.id = "stel"; box.hidden = true; box.setAttribute("aria-label", "스텔라이브");
  box.innerHTML = '<div class="sHead"><b>STELLIVE</b><button type="button" class="tab" data-k="live">방송 중 <i id="nL">0</i></button><button type="button" class="tab" data-k="vid">새 영상 <i id="nV">0</i></button></div><div id="sRow"></div>';
  document.body.append(box);
  const row = box.querySelector("#sRow");
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const ago = (t) => { const m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? m + "분 전" : m < 1440 ? Math.round(m / 60) + "시간 전" : Math.round(m / 1440) + "일 전"; };
  function card(o) {
    const a = el("button", "it" + (o.live ? " live" : ""));
    a.type = "button"; a.style.setProperty("--c", o.color || "#8b7cff"); a.title = o.title;
    const th = el("span", o.live ? "av" : "th");
    if (o.img) { const i = new Image(); i.alt = ""; i.referrerPolicy = "no-referrer"; i.src = o.img; i.onerror = () => i.remove(); th.append(i); }
    th.append(el("span", "ini", (o.who || "")[0] || "·"));
    const tx = el("span", "tx");
    tx.append(el("b", "t", o.title || ""), el("small", "w", o.live ? o.who + (o.viewers ? " · " + o.viewers.toLocaleString() + "명 시청" : "") : o.who + " · " + ago(o.at)));
    a.append(th, tx);
    if (o.live) a.append(el("i", "dot"));
    a.onclick = () => window.isleHome.open(o.url);
    return a;
  }
  let last = "", D = null, kind = "", picked = false;
  const tabs = [...box.querySelectorAll(".tab")];
  tabs.forEach((b) => (b.onclick = () => { kind = b.dataset.k; picked = true; draw(); }));
  function draw() {
    if (!D) return;
    const live = D.live.map((m) => ({ live: true, who: m.name, color: m.color, img: m.img, title: m.title || m.name + " 방송 중", viewers: m.viewers, url: m.url }));
    const vids = D.videos.map((v) => ({ ...v }));
    box.querySelector("#nL").textContent = live.length; box.querySelector("#nV").textContent = vids.length;
    if (!picked || !(kind === "live" ? live : vids).length) kind = live.length ? "live" : "vid";
    tabs.forEach((b) => b.classList.toggle("on", b.dataset.k === kind));
    const items = (kind === "live" ? live : vids).slice(0, 6);
    const key = kind + JSON.stringify(items.map((x) => [x.who, x.title, x.viewers]));
    if (key !== last) { last = key; row.textContent = ""; items.forEach((o) => row.append(card(o))); }
    box.hidden = !(live.length || vids.length);
  }
  let iv = 0;
  async function load() { if (document.hidden) return; try { D = await window.isleHome.get(); } catch {} if (D && D.off) { clearInterval(iv); box.remove(); return; } draw(); }
  load(); iv = setInterval(load, 60000); document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
})();
