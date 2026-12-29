'use strict';

// 가운데 큰 검색창 — 어디에 물어볼지(구글 · ChatGPT · Gemini · Claude) · 추천 목록
(() => {
  const HAS = typeof chrome !== 'undefined' && !!chrome.storage?.local;
  const ENG = {
    google: { name: 'Google', ask: 'Google 검색', ph: 'Google 검색 또는 주소 입력', color: '#4285F4',
      ico: '<path d="M21.6 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.2z" fill="#4285F4"/><path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" fill="#34A853"/><path d="M6.4 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9z" fill="#FBBC05"/><path d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5l3.3 2.6C7.2 7.7 9.4 5.9 12 5.9z" fill="#EA4335"/>' },
    naver: { name: '네이버', ask: '네이버 검색', ph: '네이버 검색 또는 주소 입력', color: '#03C75A',
      url: q => `https://search.naver.com/search.naver?query=${encodeURIComponent(q)}`,
      ico: '<rect x="3" y="3" width="18" height="18" rx="4" fill="#03C75A"/><path d="M8 7.5h2.6l2.8 4.2V7.5H16v9h-2.6l-2.8-4.2v4.2H8z" fill="#fff"/>' },
    papago: { name: '번역', ask: '번역하기', ph: '번역할 문장 입력 (한↔영 자동)', color: '#14B8A6',
      url: q => `https://papago.naver.com/?sk=auto&tk=${/[가-힣]/.test(q) ? 'en' : 'ko'}&st=${encodeURIComponent(q)}`,
      ico: '<path d="M4 5h8M8 3v2M5.5 5c.5 3 2.5 5.5 5.5 6.5M10.5 5c-.5 3-2.5 5.5-5.5 6.5M12.5 20l4-9 4 9M14 17h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' },
    chatgpt: { name: 'ChatGPT', ask: 'ChatGPT에게 묻기', ph: 'ChatGPT에게 묻거나 주소 입력', color: '#10A37F',
      url: q => `https://chatgpt.com/?q=${encodeURIComponent(q)}`,
      ico: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 12a3.5 3.5 0 0 1 7 0M12 8.5v7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' },
    gemini: { name: 'Gemini', ask: 'Gemini에게 묻기', ph: 'Gemini에게 묻거나 주소 입력', color: '#4285F4',
      url: q => `https://gemini.google.com/app#isle-q=${encodeURIComponent(q)}`,
      ico: '<path d="M12 2.5c.6 5.2 4.3 8.9 9.5 9.5-5.2.6-8.9 4.3-9.5 9.5-.6-5.2-4.3-8.9-9.5-9.5 5.2-.6 8.9-4.3 9.5-9.5z" fill="currentColor"/>' },
    claude: { name: 'Claude', ask: 'Claude에게 묻기', ph: 'Claude에게 묻거나 주소 입력', color: '#D97757',
      url: q => `https://claude.ai/new?q=${encodeURIComponent(q)}`,
      ico: '<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' }
  };
  const ORDER = [ 'google', 'naver', 'chatgpt', 'gemini', 'claude', 'papago' ];
  const icon = (k, w = 18) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" aria-hidden="true">${ENG[k].ico}</svg>`;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const isUrl = q => !/\s/.test(q) && /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(:\d+)?(\/.*)?$/.test(q);
  const fav = url => HAS ? chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(url)}&size=32`) : '';
  const q = $('q'), form = $('search'), sugg = $('sugg'), menu = $('engMenu');
  const on = () => body.classList.contains('hero');
  const eng = () => ENG[S.engine] ? S.engine : 'google';

  // ---------- 어디에 물어볼지 ----------
  function paintEngine() {
    const k = eng(), e = ENG[k];
    q.placeholder = on() ? e.ph : '검색어 또는 주소 입력';
    const chip = $('engChip');
    chip.innerHTML = k === 'google'
      ? `<span class="eg plain">${icon(k, 16)}Google 검색</span>`
      : `<span class="eg" style="--c:${e.color}">${icon(k, 16)}${esc(e.ask)}<button type="button" class="egx" title="Google 검색으로 (Esc)" aria-label="Google 검색으로">✕</button></span>`;
    chip.querySelector('.egx')?.addEventListener('click', () => setEngine('google'));
  }
  function setEngine(k) {
    S.engine = k;
    save();
    paintEngine();
    closeMenu();
    q.focus();
    if (q.value.trim()) update();
  }
  function openMenu() {
    menu.innerHTML = ORDER.map(k => `<button type="button" data-k="${k}" class="${k === eng() ? 'on' : ''}" style="--c:${ENG[k].color}">${icon(k)}<span>${esc(ENG[k].ask)}</span></button>`).join('')
      + '<p>Tab 으로 바로 바꿀 수 있어요</p>';
    menu.hidden = false;
  }
  function closeMenu() {
    menu.hidden = true;
  }
  $('engPlus').onclick = e => {
    e.stopPropagation();
    menu.hidden ? openMenu() : closeMenu();
  };
  menu.addEventListener('click', e => {
    const b = e.target.closest('[data-k]');
    if (b) setEngine(b.dataset.k);
  });
  document.addEventListener('mousedown', e => {
    if (!menu.hidden && !menu.contains(e.target) && e.target.closest('#engPlus') == null) closeMenu();
    if (!sugg.contains(e.target) && e.target !== q) showSugg(false);
  });

  // ---------- 알림 말풍선 (평소엔 숨김, 알릴 것이 있을 때만 잠깐) ----------
  const ST = window.Study;
  let sayT = 0;
  function say(t) {
    $('helloText').textContent = t;
    $('hello').hidden = false;
    clearTimeout(sayT);
    sayT = setTimeout(() => { $('hello').hidden = true; }, 3500);
  }
  window.heroStudy = () => {
    if (on() && !q.value.trim() && sugg.classList.contains('open')) update();
  };

  // ---------- 최근 기록 ----------
  let recent = [];
  async function loadRecent() {
    if (!HAS || !chrome.history) return;
    const items = await chrome.history.search({ text: '', startTime: Date.now() - 3 * 864e5, maxResults: 60 }).catch(() => []);
    const seen = new Set();
    recent = [];
    for (const it of items) {
      if (!/^https?:/.test(it.url) || !it.title) continue;
      const host = hostOf(it.url);
      if (seen.has(host)) continue;
      seen.add(host);
      recent.push(it);
      if (recent.length >= 4) break;
    }
  }

  // ---------- 최근 검색어 (이 컴퓨터에만 저장) ----------
  const APP = window.isleHome && window.isleHome.suggest ? window.isleHome : null;
  const RK = 'isleRecentQ';
  let sugOff = false;
  const recentQ = () => { try { const v = JSON.parse(localStorage.getItem(RK)); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch { return []; } };
  const saveQ = v => { try { v.length ? localStorage.setItem(RK, JSON.stringify(v.slice(0, 8))) : localStorage.removeItem(RK); } catch {} };
  const remember = t => { if (APP && !sugOff && t.length <= 100) saveQ([ t, ...recentQ().filter(x => x !== t) ]); };
  const checkOff = async () => { if (APP) try { sugOff = !!(await APP.suggest('')).off; } catch {} };
  checkOff();

  // ---------- 추천 목록 ----------
  let rows = [], sel = -1, upT = 0, seq = 0;
  const ICO = {
    ask: k => `<span class="ri eng" style="--c:${ENG[k].color}">${icon(k, 16)}</span>`,
    go: '<span class="ri plain"><svg viewBox="0 0 24 24" width="15" height="15"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>',
    find: '<span class="ri plain"><svg viewBox="0 0 24 24" width="15" height="15"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M20 20l-4.2-4.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg></span>',
    tab: '<span class="ri plain"><svg viewBox="0 0 24 24" width="15" height="15"><rect x="3.5" y="5" width="17" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 9.5h17" stroke="currentColor" stroke-width="1.8"/></svg></span>',
    clock: '<span class="ri plain"><svg viewBox="0 0 24 24" width="15" height="15"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v4l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>',
    cls: '<span class="ri plain"><svg viewBox="0 0 24 24" width="15" height="15"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></span>',
    todo: '<span class="ri plain"><svg viewBox="0 0 24 24" width="15" height="15"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 12l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>',
    calc: '<span class="ri plain"><svg viewBox="0 0 24 24" width="15" height="15"><rect x="5" y="3" width="14" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>',
    star: '<span class="ri plain"><svg viewBox="0 0 24 24" width="15" height="15"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" fill="currentColor"/></svg></span>'
  };
  const favIco = url => HAS ? `<span class="ri fav"><img src="${esc(fav(url))}" alt="" width="16" height="16"></span>` : ICO.go;

  function idleRows() {
    const out = [];
    if (ST) {
      const nc = ST.nextClass();
      if (nc) out.push({ ico: ICO.cls, html: `<b>${nc.now ? '지금 수업' : `${nc.c.start} 다음 수업`}</b> ${esc(nc.c.name)}${nc.c.room ? ` <em>· ${esc(nc.c.room)}</em>` : ''}`, run: () => ST.open('class') });
      for (const t of ST.openTodos().filter(x => x.due && ST.dLeft(x.due) <= 1).slice(0, 2)) out.push({ ico: ICO.todo, html: `${esc(t.t)} <em>· ${ST.dueLabel(t.due)}까지</em>`, run: () => ST.open('todo') });
    }
    if (APP && !sugOff) for (const t of recentQ().slice(0, 6)) out.push({ ico: ICO.clock, html: `<span class="ut">${esc(t)}</span>`, del: t, run: () => send(t, eng()) });
    for (const it of recent) {
      if (out.length >= 4) break;
      out.push({ ico: favIco(it.url), html: `${esc(it.title)} <em>· ${esc(hostOf(it.url))}</em>`, go: it.url });
    }
    return out;
  }
  // 빠른 계산 — 숫자 · 연산자만 있을 때만 계산해요
  function evalExpr(src) {
    const tk = src.match(/\d+\.?\d*|\.\d+|\*\*|[-+*/%()]/g) || [];
    if (tk.join('') !== src.replace(/\s+/g, '')) throw 0;
    let i = 0;
    const add = () => { let v = mul(); while (tk[i] === '+' || tk[i] === '-') v = tk[i++] === '+' ? v + mul() : v - mul(); return v; };
    const mul = () => { let v = una(); while (tk[i] === '*' || tk[i] === '/' || tk[i] === '%') { const o = tk[i++], r = una(); v = o === '*' ? v * r : o === '/' ? v / r : v % r; } return v; };
    const una = () => tk[i] === '-' ? (i++, -una()) : tk[i] === '+' ? (i++, una()) : pow();
    const pow = () => { const v = atom(); return tk[i] === '**' ? (i++, v ** una()) : v; };
    const atom = () => {
      const x = tk[i++];
      if (x === '(') { const v = add(); if (tk[i++] !== ')') throw 0; return v; }
      if (x === undefined || !/^[\d.]/.test(x)) throw 0;
      return Number(x);
    };
    const v = add();
    if (i < tk.length) throw 0;
    return v;
  }
  function calc(text) {
    const t = text.replace(/[×x]/g, '*').replace(/÷/g, '/').replace(/,/g, '').replace(/\^/g, '**').replace(/=$/, '').trim();
    if (/^\d{2,4}-\d{1,4}-\d{1,4}$/.test(t)) return null; // 전화번호 · 날짜
    if (!/^[\d\s+\-*/().%]+$/.test(t) || !/\d/.test(t) || !/[+\-*/%]/.test(t.replace(/^-/, ''))) return null;
    try {
      const v = evalExpr(t);
      return typeof v === 'number' && isFinite(v) ? Math.round(v * 1e10) / 1e10 : null;
    } catch {
      return null;
    }
  }
  // 앱이 알려 주는 추천: 열린 탭 · 바로가기 · 추천 검색어
  const mark = (t, w) => {
    const i = t.toLowerCase().indexOf(w.toLowerCase());
    return i === 0 ? `${esc(t.slice(0, w.length))}<b>${esc(t.slice(w.length))}</b>` : esc(t);
  };
  function appRows(items, text) {
    const k = eng(), out = [];
    for (const it of items) {
      if (it.type === 'q') {
        if (k !== 'papago') out.push({ ico: ICO.find, html: `<span class="ut">${mark(it.text, text)}</span>`, run: () => send(it.text, k) });
      } else out.push({ ico: it.type === 'tab' ? ICO.tab : ICO.star, html: `<span class="ut">${esc(it.title)}</span> <em>· ${it.type === 'tab' ? '열린 탭' : '바로가기'}</em>`, ...(it.type === 'tab' ? { run: () => APP.selectTab(it.id) } : { go: it.url }) });
    }
    return out;
  }
  let lastItems = [], rowsFor = null;
  async function typedRows(text) {
    const k = eng(), out = [];
    const v = calc(text);
    if (v != null) out.push({ ico: ICO.calc, html: `<b>= ${v.toLocaleString('ko-KR', { maximumFractionDigits: 10 })}</b> <em>· 눌러서 복사</em>`, run: () => {
      navigator.clipboard?.writeText(String(v));
      q.value = String(v);
      say(`${v.toLocaleString('ko-KR')} 복사했어요`);
    } });
    if (isUrl(text)) out.push({ ico: ICO.go, html: `<b>${esc(text)}</b> 로 가기`, go: /^https?:\/\//.test(text) ? text : 'https://' + text });
    out.push({ ico: ICO.ask(k), html: `<span class="ut">${esc(text)}</span> <em>· ${esc(ENG[k].ask)}</em>`, run: () => send(text, k) });
    if (k !== 'google') out.push({ ico: ICO.ask('google'), html: `<span class="ut">${esc(text)}</span> <em>· Google 검색</em>`, run: () => send(text, 'google') });
    if (HAS) {
      const [ bm, hs ] = await Promise.all([
        chrome.bookmarks?.search(text).catch(() => []) ?? [],
        chrome.history?.search({ text, startTime: Date.now() - 180 * 864e5, maxResults: 12 }).catch(() => []) ?? []
      ]);
      const seen = new Set();
      const add = (title, url, ico) => {
        if (!url || !/^https?:/.test(url) || seen.has(url) || out.length >= 7) return;
        seen.add(url);
        out.push({ ico, html: `${esc(title || url)} <em>· ${esc(hostOf(url))}</em>`, go: url });
      };
      bm.slice(0, 3).forEach(b => add(b.title, b.url, ICO.star));
      hs.sort((a, b) => (b.visitCount ?? 0) - (a.visitCount ?? 0)).forEach(h => add(h.title, h.url, ICO.clock));
    }
    if (ST && v == null && !isUrl(text)) out.push({ ico: ICO.todo, html: `${esc(text)} <em>· 할 일에 넣기</em>`, run: () => {
      ST.addTodo(text);
      q.value = '';
      say('할 일에 넣었어요 ✓');
      update();
    } });
    return out;
  }
  function paint() {
    sugg.innerHTML = rows.map((r, i) => `<div class="sg${i === sel ? ' on' : ''}" role="option" data-i="${i}" aria-selected="${i === sel}">${r.ico}<span class="st">${r.html}</span>${r.del ? `<button type="button" class="sgx" tabindex="-1" title="지우기" aria-label="지우기">✕</button>` : ''}</div>`).join('');
    q.setAttribute('aria-expanded', String(rows.length > 0));
    const cur = sugg.querySelector('.sg.on');
    if (cur && sugg.scrollHeight > sugg.clientHeight) cur.scrollIntoView({ block: 'nearest' });
  }
  function showSugg(v) {
    if (v && APP) sugg.style.maxHeight = Math.max(120, Math.min(440, innerHeight - sugg.getBoundingClientRect().top - 16)) + 'px'; // 창 아래로 넘치지 않게
    sugg.classList.toggle('open', !!v && rows.length > 0);
  }
  async function update() {
    if (!on()) return;
    const text = q.value.trim(), my = ++seq;
    const base = text ? await typedRows(text) : idleRows();
    if (my !== seq) return;
    const put = (r, keep) => {
      rows = r;
      rowsFor = text;
      if (!keep) sel = text ? 0 : -1;
      paint();
      showSugg(document.activeElement === q);
    };
    if (!text || !APP) return put(base);
    // 새 추천이 올 때까지는 앞서 받은 것 중 맞는 것만 남겨 목록이 깜빡이지 않게 한다
    const low = text.toLowerCase();
    put([ ...base, ...appRows(lastItems.filter(x => (x.text || x.title || '').toLowerCase().includes(low) && x.text !== text), text) ]);
    let res = null;
    try { res = await APP.suggest(text); } catch {}
    if (my !== seq || !res) return;
    sugOff = !!res.off;
    lastItems = res.items || [];
    put([ ...base, ...appRows(lastItems, text) ], sel < base.length);
  }
  q.addEventListener('input', () => {
    clearTimeout(upT);
    upT = setTimeout(update, 110);
  });
  q.addEventListener('focus', () => {
    if (!on()) return;
    if (APP) { if (q.value.trim()) showSugg(true); return; } // 빈 칸은 눌렀을 때만 펼친다
    if (!q.value.trim()) loadRecent().then(update); else showSugg(true);
  });
  if (APP) {
    q.addEventListener('click', () => { if (on() && !q.value.trim()) checkOff().then(update); });
    q.addEventListener('blur', () => { seq++; clearTimeout(upT); showSugg(false); });
  }
  sugg.addEventListener('mousedown', e => e.preventDefault());
  sugg.addEventListener('click', e => {
    if (e.target.closest('.sgx')) {
      const d = rows[Number(e.target.closest('.sg').dataset.i)];
      if (d?.del) saveQ(recentQ().filter(x => x !== d.del));
      update();
      return;
    }
    const r = rows[Number(e.target.closest('.sg')?.dataset.i)];
    if (r) pick(r);
  });
  sugg.addEventListener('mousemove', e => {
    const i = Number(e.target.closest('.sg')?.dataset.i);
    if (!Number.isNaN(i) && i !== sel) {
      sel = i;
      sugg.querySelectorAll('.sg').forEach((el, j) => el.classList.toggle('on', j === sel));
    }
  });
  function pick(r) {
    showSugg(false);
    if (r.run) r.run(); else location.href = r.go;
  }

  q.addEventListener('keydown', e => {
    if (!on()) return;
    if (e.key === 'Tab' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      setEngine(ORDER[(ORDER.indexOf(eng()) + 1) % ORDER.length]);
      return;
    }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && rows.length) {
      e.preventDefault();
      if (!sugg.classList.contains('open')) { showSugg(true); return; }
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + rows.length + 1) % (rows.length + 1);
      if (sel === rows.length) sel = -1;
      paint();
      return;
    }
    if (e.key === 'Escape') {
      if (sugg.classList.contains('open')) {
        showSugg(false);
        e.stopPropagation();
      } else if (eng() !== 'google') {
        setEngine('google');
        e.stopPropagation();
      }
    }
  }, true);

  const isPath = t => !!(APP && APP.openPath && /^["']?([a-z]:[\\/]|file:)/i.test(t));
  function send(text, k) {
    if (isPath(text)) { APP.openPath(text); return; } // C:\\… 같은 내 컴퓨터의 파일
    if (isUrl(text)) {
      location.href = /^https?:\/\//.test(text) ? text : 'https://' + text;
      return;
    }
    if (k !== 'papago') remember(text);
    if (k === 'google' || !ENG[k]?.url) {
      q.value = text;
      // submit 처리 중에는 requestSubmit 이 무시되므로 한 박자 뒤에 보낸다
      setTimeout(() => {
        busy = true;
        form.requestSubmit();
        busy = false;
      }, 0);
      return;
    }
    location.href = ENG[k].url(text);
  }
  let busy = false;
  form.addEventListener('submit', e => {
    if (!on() || busy) return;
    const text = q.value.trim();
    if (!text) return;
    const r = sel >= 0 && rowsFor === text && sugg.classList.contains('open') ? rows[sel] : null;
    if (r) {
      e.preventDefault();
      e.stopImmediatePropagation();
      pick(r);
      return;
    }
    if (isPath(text)) { e.preventDefault(); e.stopImmediatePropagation(); send(text, eng()); return; }
    if (eng() === 'google' && !isUrl(text)) remember(text);
    if (eng() !== 'google' && !isUrl(text)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      send(text, eng());
    }
  }, true);

  // ---------- 말로 입력 ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) $('btnMic').hidden = true; else {
    let rec = null;
    $('btnMic').onclick = () => {
      if (rec) return rec.stop();
      rec = new SR();
      rec.lang = 'ko-KR';
      rec.interimResults = true;
      $('btnMic').classList.add('rec');
      rec.onresult = ev => {
        q.value = [ ...ev.results ].map(x => x[0].transcript).join('');
        if (ev.results[ev.results.length - 1].isFinal) update();
      };
      rec.onerror = ev => {
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') say('마이크를 허용해야 말로 입력할 수 있어요');
      };
      rec.onend = () => {
        rec = null;
        $('btnMic').classList.remove('rec');
        q.focus();
      };
      try {
        rec.start();
      } catch {
        rec = null;
        $('btnMic').classList.remove('rec');
      }
    };
  }

  window.heroApply = () => {
    paintEngine();
    if (!on()) showSugg(false);
  };
  paintEngine();
})();
