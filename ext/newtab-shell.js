'use strict';

// 새 탭 위쪽 메뉴 막대 + 왼쪽 사이드바
// newtab.js 의 S · $ · body · save · apply · hostOf · letterColor · openRing · openSec · togglePeek 를 같이 써요.
(() => {
  const HAS = typeof chrome !== 'undefined' && !!chrome.storage?.local;
  const ST = window.Study;

  const svg = (d, w = 16, extra = '') => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" aria-hidden="true" ${extra}>${d}</svg>`;
  const I = {
    star: svg('<path d="M12 2.5l2.8 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.8 3.3 1.3-6.5-4.9-4.5 6.6-.8z" fill="currentColor"/>', 14),
    leaf: svg('<path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15M5 19l7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 15),
    dl: svg('<path d="M12 4v11M7 10l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 15),
    gear: svg('<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', 15),
    pin: svg('<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>', 15),
    search: svg('<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', 14),
    folder: svg('<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>', 15),
    check: svg('<rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 12l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 15),
    cal: svg('<rect x="3.5" y="5" width="17" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>', 15),
    flag: svg('<path d="M5 21V4M5 4h11l-2 4 2 4H5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>', 15),
    note: svg('<path d="M6 3.5h9l4 4V20a.5.5 0 0 1-.5.5h-12A.5.5 0 0 1 6 20zM15 3.5V8h4M9 12h6M9 16h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>', 15),
    timer: svg('<circle cx="12" cy="13" r="7.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 9v4l2.5 2M9.5 2.8h5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>', 15),
    book: svg('<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>', 15),
    chev: svg('<path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 14),
    plus: svg('<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', 15),
    x: svg('<path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>', 12),
    moon: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor"/>', 11),
    tidy: svg('<path d="M12 5v13M7 13l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 12)
  };

  const h = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const favUrl = url => HAS && chrome.runtime?.getURL
    ? chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(url)}&size=32`)
    : `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostOf(url) || url)}&sz=32`;
  // 바로가기 아이콘: 아래 바와 같은 Google 아이콘 → 안 되면 크롬 저장 아이콘 → 그것도 안 되면 첫 글자
  const siteIcon = url => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostOf(url) || url)}&sz=64`;
  function iconImg(url, name, px, letterCls) {
    const img = new Image(px, px);
    img.alt = '';
    img.src = siteIcon(url);
    img.onerror = () => {
      if (!img.dataset.local && HAS) {
        img.dataset.local = '1';
        img.src = favUrl(url);
        return;
      }
      img.replaceWith(Object.assign(h('i', letterCls, esc((name || '?')[0].toUpperCase())), { style: `background:${letterColor(hostOf(url) || url)}` }));
    };
    return img;
  }
  const open = (url, newTab) => {
    if (newTab && HAS) chrome.tabs.create({ url }); else location.href = url;
  };
  const openInternal = url => HAS ? chrome.tabs.create({ url }) : null;
  const fmtN = n => Number(n).toLocaleString('ko-KR');

  // ---------- 알림 한 줄 ----------
  const toastEl = h('div', 'sh-toast');
  toastEl.setAttribute('role', 'status');
  document.body.appendChild(toastEl);
  let toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('on'), 2600);
  }

  // =====================================================================
  // 공부 · 일상 (newtab-study.js 의 데이터를 보여 줘요)
  // =====================================================================
  const mmss = ms => {
    const t = Math.ceil(ms / 1e3);
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  };
  let focusT = 0, focusDone = 0;
  function paintChips() {
    if (!ST) return;
    const nc = ST.nextClass(), cl = $('tbClass');
    if (cl) {
      cl.hidden = !nc;
      if (nc) {
        const c = nc.c;
        cl.querySelector('span').textContent = nc.now ? `${c.name} · ${nc.left}분 남음` : nc.left <= 90 ? `${c.name} · ${nc.left}분 뒤` : `${c.start} ${c.name}`;
        cl.title = `${nc.now ? '지금 수업' : '다음 수업'} · ${c.full || c.name} ${c.start}~${c.end}${c.room ? ' · ' + c.room : ''}${c.prof ? ' · ' + c.prof + ' 교수님' : ''}`;
        cl.classList.toggle('soon', !nc.now && nc.left <= 15);
      }
    }
    const dd = ST.upcomingDdays().find(x => ST.dLeft(x.date) <= 30), de = $('tbDday');
    if (de) {
      de.hidden = !dd;
      if (dd) {
        de.querySelector('span').textContent = `${dd.t} ${ST.dLabel(ST.dLeft(dd.date))}`;
        de.classList.toggle('soon', ST.dLeft(dd.date) <= 3);
      }
    }
    paintFocus();
  }
  // 타이머가 돌 때만, 화면이 보일 때만 1초마다 고쳐요
  function paintFocus() {
    clearTimeout(focusT);
    focusT = 0;
    const el = $('tbFocus');
    if (!el || !ST) return;
    const f = ST.data.focus, left = ST.focusLeft();
    el.classList.toggle('run', !!f && left > 0);
    el.classList.toggle('brk', f?.kind === 'break');
    if (f && left > 0) {
      el.querySelector('span').textContent = (f.kind === 'break' ? '쉬는 중 ' : '') + mmss(left);
      if (!document.hidden) focusT = setTimeout(paintFocus, 1e3 - (Date.now() % 1e3) + 15);
    } else {
      el.querySelector('span').textContent = '집중';
      if (f && f.end && focusDone !== f.end) {
        focusDone = f.end;
        toast(f.kind === 'break' ? '쉬는 시간 끝! 다시 시작해 볼까요?' : `${f.len}분 집중 끝! 잠깐 쉬어요`);
        ST.focusStop();
      }
    }
    if (menuKind === 'focus') {
      const hd = pop.querySelector('.mh');
      if (hd && f && left > 0) hd.textContent = `${f.kind === 'break' ? '쉬는 시간' : '집중'} · ${mmss(left)} 남음`;
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) paintChips();
  });
  function studyChanged() {
    paintChips();
    dirty.study = true;
    paintSide();
    window.heroStudy?.();
    if (menuKind === 'study' || menuKind === 'focus') showMenu(menuKind, menuAnchor);
  }
  if (HAS) chrome.storage.onChanged.addListener((ch, area) => {
    if (area === 'local' && ch.autoSleepMin && menuKind === 'sys') showMenu('sys', menuAnchor);
  });

  // =====================================================================
  // CPU · 메모리 (보일 때만 2초마다, 절약 모드면 5초마다)
  // =====================================================================
  const sys = { cpu: null, mem: null, used: 0, total: 0, hist: [], prev: null };
  let sysT = 0;
  async function pollSys() {
    sysT = 0;
    if (!HAS || document.hidden || S.topbar === false || document.documentElement.classList.contains('in-browser')) return;
    if (!chrome.system?.cpu && window.isleHome?.sys) { // 섬 브라우저: 컴퓨터 CPU · 메모리를 브라우저가 대신 알려 준다
      try { const r = await window.isleHome.sys(); if (r) { if (r.cpu != null) { sys.cpu = r.cpu; sys.hist.push(r.cpu); if (sys.hist.length > 40) sys.hist.shift(); } sys.total = r.total; sys.used = r.used; sys.mem = Math.round(r.used / r.total * 100); paintSys(); } } catch {}
      sysT = setTimeout(pollSys, S.eco ? 5e3 : 2e3); return;
    }
    if (!chrome.system?.cpu) return;
    try {
      const [ c, m ] = await Promise.all([ chrome.system.cpu.getInfo(), chrome.system.memory.getInfo() ]);
      let busy = 0, total = 0;
      for (const p of c.processors) {
        busy += p.usage.user + p.usage.kernel;
        total += p.usage.total;
      }
      if (sys.prev && total > sys.prev.total) sys.cpu = Math.round((busy - sys.prev.busy) / (total - sys.prev.total) * 100);
      sys.prev = { busy, total };
      sys.total = m.capacity;
      sys.used = m.capacity - m.availableCapacity;
      sys.mem = Math.round(sys.used / m.capacity * 100);
      if (sys.cpu != null) {
        sys.hist.push(sys.cpu);
        if (sys.hist.length > 40) sys.hist.shift();
      }
      paintSys();
    } catch {}
    sysT = setTimeout(pollSys, S.eco ? 5e3 : 2e3);
  }
  function kickSys() {
    if (!sysT && !document.hidden && S.topbar !== false && !document.documentElement.classList.contains('in-browser')) pollSys();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimeout(sysT);
      sysT = 0;
      sys.prev = null;
    } else kickSys();
  });
  const level = p => p >= 85 ? 'hot' : p >= 65 ? 'warm' : '';
  function paintSys() {
    const cpu = $('tbCpu'), mem = $('tbMem');
    if (!cpu) return;
    if (sys.cpu != null) {
      cpu.textContent = `CPU ${sys.cpu}%`;
      $('tbCpuBar').style.width = sys.cpu + '%';
      $('tbCpuBar').className = level(sys.cpu);
    }
    if (sys.mem != null) {
      mem.textContent = `메모리 ${sys.mem}%`;
      $('tbMemBar').style.width = sys.mem + '%';
      $('tbMemBar').className = level(sys.mem);
    }
    if (menuKind === 'sys') paintSysPop();
  }

  // ---------- 탭 잠재우기 ----------
  const sleepable = t => !t.active && !t.discarded && !t.audible && !t.pinned && /^https?:/.test(t.url || '');
  async function sleepTabs() {
    const tabs = await chrome.tabs.query({});
    let n = 0;
    for (const t of tabs) {
      if (!sleepable(t)) continue;
      try {
        await chrome.tabs.discard(t.id);
        n++;
      } catch {}
    }
    toast(n ? `탭 ${n}개를 재웠어요 · 누르면 다시 불러와요` : '재울 탭이 없어요');
  }
  async function dedupeTabs() {
    const tabs = await chrome.tabs.query({ currentWindow: true, pinned: false });
    const seen = new Map(), close = [];
    for (const t of tabs) {
      if (!t.url || /^chrome:\/\/newtab|^chrome-extension:/.test(t.url)) continue;
      const key = t.url.replace(/#.*$/, '');
      const prev = seen.get(key);
      if (!prev) seen.set(key, t); else {
        close.push(t.active ? prev.id : t.id);
        if (t.active) seen.set(key, t);
      }
    }
    if (close.length) await chrome.tabs.remove(close);
    toast(close.length ? `똑같은 탭 ${close.length}개를 닫았어요` : '똑같은 탭이 없어요');
  }

  // =====================================================================
  // 위쪽 메뉴 막대
  // =====================================================================
  function buildTop() {
    const tb = $('topbar');
    tb.innerHTML = `
      <div class="tb-l">
        <button class="tb-m tb-logo" data-menu="isle">${I.star}<b>섬</b></button>
        <button class="tb-m" data-menu="tabs">탭</button>
        <button class="tb-m" data-menu="view">보기</button>
      </div>
      <div class="tb-r">
        <button class="tb-i tb-sys" id="tbSys" data-menu="sys" title="CPU · 메모리 · 탭 잠재우기">
          <span class="meter"><i id="tbCpuBar"></i></span><span id="tbCpu">CPU –</span>
          <span class="meter"><i id="tbMemBar"></i></span><span id="tbMem">메모리 –</span>
        </button>
        <button class="tb-i" id="tbEco" title="절약 모드" aria-pressed="false">${I.leaf}</button>
        <button class="tb-i" id="tbDl" title="다운로드">${I.dl}</button>
        <span class="tb-clock" id="tbClock"></span>
      </div>`;
    tb.addEventListener('click', e => {
      const o = e.target.closest('[data-open]');
      if (o) {
        ST?.open(o.dataset.open);
        return;
      }
      const b = e.target.closest('[data-menu]');
      if (b) {
        e.stopPropagation();
        if (menuKind === b.dataset.menu && menuAnchor === b) closeMenu(); else showMenu(b.dataset.menu, b);
      }
    });
    tb.addEventListener('mouseover', e => {
      const b = e.target.closest('.tb-m');
      if (b && menuKind && menuAnchor !== b && menuAnchor?.classList.contains('tb-m')) showMenu(b.dataset.menu, b);
    });
    $('tbEco').onclick = () => setEco(!S.eco);
    $('tbDl').onclick = () => openInternal('chrome://downloads');
    clock();
  }
  function clock() {
    const d = new Date();
    const day = '일월화수목금토'[d.getDay()];
    const hh = d.getHours(), mm = String(d.getMinutes()).padStart(2, '0');
    const el = $('tbClock');
    if (el) el.textContent = `${d.getMonth() + 1}월 ${d.getDate()}일 (${day}) ${hh < 12 ? '오전' : '오후'} ${hh % 12 || 12}:${mm}`;
    if (!document.hidden) paintChips();
    setTimeout(clock, 60e3 - d.getSeconds() * 1e3 - d.getMilliseconds() + 20);
  }
  function setEco(on) {
    S.eco = on;
    apply();
    save();
    fillPanel();
    toast(on ? '절약 모드 켬 · 별 움직임과 흐림 효과를 껐어요' : '절약 모드 끔');
  }

  // ---------- 펼침 메뉴 ----------
  let menuKind = '', menuAnchor = null;
  const pop = $('menuPop');
  function item(label, act, o = {}) {
    const b = h('button', 'mi' + (o.check ? ' check' : '') + (o.on ? ' on' : ''),
      `${o.dot ? `<i class="dot" style="--c:${o.dot}"></i>` : ''}<span>${esc(label)}</span>${o.key ? `<kbd>${esc(o.key)}</kbd>` : ''}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}`);
    b.type = 'button';
    if (o.disabled) b.disabled = true;
    b.onclick = () => {
      if (!o.keep) closeMenu();
      act();
    };
    return b;
  }
  const sep = () => h('hr');
  const head = t => h('div', 'mh', esc(t));

  const MENUS = {
    isle: () => [
      item('새 탭 설정…', () => openRing()),
      item('배경만 보기', () => togglePeek(), { key: 'Alt+H' }),
      item('검색창으로', () => { body.classList.remove('peek'); $('q').focus(); }, { key: '/' }),
      sep(),
      item('섬 열기', () => {
        if (window.__isleIsland) window.__isleIsland.open(); else if (HAS) chrome.runtime.sendMessage({ type: 'island-open' }).catch(() => {});
      }, { key: 'Alt+M' }),
      item('확장 프로그램 관리', () => openInternal(`chrome://extensions/?id=${HAS ? chrome.runtime.id : ''}`), { disabled: !HAS })
    ],
    tabs: () => [
      item('새 탭', () => openInternal('chrome://newtab'), { disabled: !HAS }),
      item('안 쓰는 탭 재우기', sleepTabs, { sub: '메모리 아끼기', disabled: !HAS }),
      item('똑같은 탭 닫기', dedupeTabs, { disabled: !HAS }),
      sep(),
      item('다운로드', () => openInternal('chrome://downloads'), { disabled: !HAS }),
      item('방문 기록', () => openInternal('chrome://history'), { disabled: !HAS }),
      item('북마크 관리', () => openInternal('chrome://bookmarks'), { disabled: !HAS })
    ],
    study: () => {
      const todos = ST ? ST.openTodos() : [], nc = ST?.nextClass();
      return [
        head(nc ? `${nc.now ? '지금' : '다음'} 수업 · ${nc.c.name} ${nc.c.start}` : '오늘 남은 수업이 없어요'),
        item('할 일', () => ST.open('todo'), { sub: todos.length ? `남은 일 ${todos.length}개` : '다 끝냈어요!', disabled: !ST }),
        item('시간표', () => ST.open('class'), { sub: '주간 시간표 · 교수님 연락처 · 수업 10분 전 알림', disabled: !ST }),
        item('링크', () => ST.open('link'), { sub: '학교 포털 · e캠퍼스 같은 자주 여는 곳', disabled: !ST }),
        item('D-day', () => ST.open('dday'), { sub: '시험 · 마감 · 약속까지 남은 날', disabled: !ST }),
        item('메모', () => ST.open('memo'), { sub: '저절로 저장되는 빠른 메모', disabled: !ST }),
        sep(),
        item('25분 집중 시작', () => ST.focusStart(25), { disabled: !ST }),
        item('50분 집중 시작', () => ST.focusStart(50), { disabled: !ST }),
        sep(),
        item('번역 (파파고)', () => open('https://papago.naver.com/', true)),
        item('맞춤법 검사', () => open('https://search.naver.com/search.naver?query=%EB%A7%9E%EC%B6%A4%EB%B2%95+%EA%B2%80%EC%82%AC%EA%B8%B0', true)),
        item('계산기', () => { body.classList.remove('peek'); $('q').focus(); toast('검색창에 12*3+4 처럼 치면 바로 계산해요'); })
      ];
    },
    focus: () => {
      const f = ST?.data.focus, left = ST ? ST.focusLeft() : 0, on = !!f && left > 0;
      const out = [ head(on ? `${f.kind === 'break' ? '쉬는 시간' : '집중'} · ${mmss(left)} 남음` : '집중 타이머') ];
      if (on) out.push(item('멈추기', () => ST.focusStop()), item('5분 더', () => ST.focusStart(Math.ceil(left / 6e4) + 5, f.kind)), sep());
      out.push(
        item('25분 집중', () => ST.focusStart(25), { disabled: !ST }),
        item('50분 집중', () => ST.focusStart(50), { disabled: !ST }),
        item('5분 쉬기', () => ST.focusStart(5, 'break'), { disabled: !ST }),
        item('10분 쉬기', () => ST.focusStart(10, 'break'), { disabled: !ST }),
        h('p', 'mnote', '끝나면 새 탭을 닫아 둬도 컴퓨터 알림이 떠요')
      );
      return out;
    },
    view: () => [
      item('사이드바 고정', () => setKey('sideMode', S.sideMode === 'pin' ? 'auto' : 'pin'), { check: true, on: S.sideMode === 'pin' }),
      item('사이드바 열기', () => openSide(true), { key: 'Alt+S', disabled: body.dataset.side !== 'auto' }),
      item('사이드바 끄기', () => setKey('sideMode', S.sideMode === 'off' ? 'auto' : 'off'), { check: true, on: S.sideMode === 'off' }),
      item('자주 가는 사이트를 아래 바에', () => setKey('scWhere', S.scWhere === 'bottom' ? 'side' : 'bottom'), { check: true, on: S.scWhere === 'bottom' }),
      sep(),
      item('시계', () => toggleKey('showClock'), { check: true, on: S.showClock }),
      item('검색창', () => toggleKey('showSearch'), { check: true, on: S.showSearch }),
      item('Google 앱 메뉴', () => toggleKey('showGbar'), { check: true, on: S.showGbar }),
      item('절약 모드', () => setEco(!S.eco), { check: true, on: !!S.eco }),
      sep(),
      item('위쪽 메뉴 막대 숨기기', () => { toggleKey('topbar'); toast('설정 → 배치에서 다시 켤 수 있어요'); })
    ],
    sys: () => {
      const box = h('div', 'sysbox');
      box.innerHTML = `
        <div class="sys-row"><span>CPU</span><b id="spCpu">–</b></div>
        <svg class="spark" viewBox="0 0 120 28" preserveAspectRatio="none"><polyline id="spLine" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
        <div class="sys-row"><span>메모리</span><b id="spMem">–</b></div>
        <div class="bar"><i id="spMemBar"></i></div>
        <div class="sys-row"><span>탭</span><b id="spTabs">–</b></div>
        <div class="sys-btns">
          <button type="button" class="primary" id="spSleep">안 쓰는 탭 재우기</button>
          <button type="button" id="spDedupe">똑같은 탭 닫기</button>
        </div>
        <div class="sys-row auto"><span>안 본 탭 자동으로 재우기</span></div>
        <div class="seg sm" id="spAuto">${[ [ 0, '끔' ], [ 30, '30분' ], [ 60, '1시간' ], [ 180, '3시간' ] ].map(([ v, t ]) => `<button type="button" data-v="${v}">${t}</button>`).join('')}</div>
        <label class="sys-eco"><input type="checkbox" id="spEco" ${S.eco ? 'checked' : ''}> 절약 모드<small>별 움직임 · 흐림 효과 끄기</small></label>
        <p class="sys-note">재운 탭은 누르면 다시 불러와요. 소리 나는 탭 · 고정 탭은 안 건드려요.</p>`;
      box.querySelector('#spSleep').onclick = () => sleepTabs().then(paintSysPop);
      box.querySelector('#spDedupe').onclick = () => dedupeTabs().then(paintSysPop);
      box.querySelector('#spEco').onchange = e => setEco(e.target.checked);
      box.querySelector('#spAuto').onclick = e => {
        const b = e.target.closest('button');
        if (!b || !HAS) return;
        const v = Number(b.dataset.v);
        chrome.storage.local.set({ autoSleepMin: v });
        toast(v ? `${b.textContent} 동안 안 본 탭을 알아서 재울게요` : '자동으로 재우기를 껐어요');
        markAuto(v);
      };
      if (HAS) chrome.storage.local.get('autoSleepMin').then(r => markAuto(r.autoSleepMin ?? 0));
      setTimeout(paintSysPop);
      return [ box ];
    }
  };
  function markAuto(v) {
    pop.querySelectorAll('#spAuto button').forEach(b => b.classList.toggle('on', Number(b.dataset.v) === v));
  }
  async function paintSysPop() {
    if (menuKind !== 'sys') return;
    const gb = b => (b / 1073741824).toFixed(1);
    if (sys.cpu != null) $('spCpu').textContent = `${sys.cpu}%`;
    if (sys.mem != null) {
      $('spMem').textContent = `${gb(sys.used)} / ${gb(sys.total)} GB · ${sys.mem}%`;
      $('spMemBar').style.width = sys.mem + '%';
      $('spMemBar').className = level(sys.mem);
    }
    const n = sys.hist.length;
    if (n > 1) $('spLine').setAttribute('points', sys.hist.map((v, i) => `${(i / (n - 1) * 120).toFixed(1)},${(27 - v / 100 * 26).toFixed(1)}`).join(' '));
    if (HAS) {
      const tabs = await chrome.tabs.query({});
      const sleeping = tabs.filter(t => t.discarded).length, can = tabs.filter(sleepable).length;
      if (menuKind !== 'sys') return;
      $('spTabs').textContent = `${tabs.length}개 열림 · ${sleeping}개 자는 중`;
      $('spSleep').textContent = can ? `안 쓰는 탭 ${can}개 재우기` : '재울 탭 없음';
      $('spSleep').disabled = !can;
    }
  }

  function showMenu(kind, anchor) {
    const make = MENUS[kind];
    if (!make || !anchor) return;
    menuKind = kind;
    menuAnchor = anchor;
    pop.textContent = '';
    pop.className = 'mpop' + (kind === 'sys' ? ' wide' : '');
    make().forEach(x => pop.appendChild(x));
    pop.hidden = false;
    document.querySelectorAll('#topbar .open').forEach(b => b.classList.remove('open'));
    anchor.classList.add('open');
    const r = anchor.getBoundingClientRect(), w = pop.offsetWidth;
    pop.style.top = (r.bottom + 4) + 'px';
    pop.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left)) + 'px';
  }
  function closeMenu() {
    if (!menuKind) return;
    menuKind = '';
    menuAnchor?.classList.remove('open');
    menuAnchor = null;
    pop.hidden = true;
  }
  document.addEventListener('mousedown', e => {
    if (menuKind && !pop.contains(e.target) && !e.target.closest?.('#topbar [data-menu]')) closeMenu();
  });
  addEventListener('blur', closeMenu);
  addEventListener('resize', closeMenu);

  function toggleKey(k) {
    S[k] = !(S[k] !== false);
    apply();
    save();
    fillPanel();
  }
  function setKey(k, v) {
    S[k] = v;
    apply();
    save();
    fillPanel();
  }

  // =====================================================================
  // 왼쪽 사이드바
  // =====================================================================
  const side = $('side');
  const dirty = { links: true, study: true, tabs: true };
  let tabsHooked = false;
  const fold = () => (S.sideFold && typeof S.sideFold === 'object' ? S.sideFold : (S.sideFold = {}));

  function buildSide() {
    side.innerHTML = `
      <div class="sd-top">
        <form class="sd-url" autocomplete="off">${I.search}<input type="text" placeholder="검색하거나 URL 입력" aria-label="검색하거나 URL 입력" spellcheck="false"></form>
      </div>
      <div class="sd-pins"></div>
      <div class="sd-scroll">
        <section class="sd-sec" data-k="sites"><button type="button" class="sd-h">${I.folder}<span>유용한 사이트</span>${I.chev}</button><div class="sd-b"></div></section>
        <div class="sd-div"><span></span><button type="button" class="sd-tidy" title="똑같은 탭 닫기">${I.tidy} 정리</button></div>
        <button type="button" class="sd-new">${I.plus}<span>새 탭</span></button>
        <div class="sd-tabs"></div>
      </div>
      <footer class="sd-foot">
        <button type="button" data-act="dl" title="다운로드">${I.dl}</button>
        <span class="sp"></span>
        <button type="button" data-act="eco" title="절약 모드">${I.leaf}</button>
        <button type="button" data-act="pin" title="사이드바 고정">${I.pin}</button>
        <button type="button" data-act="set" title="새 탭 설정">${I.gear}</button>
      </footer>`;
    side.querySelector('.sd-url').addEventListener('submit', e => {
      e.preventDefault();
      const inp = e.target.querySelector('input');
      if (!inp.value.trim()) return;
      $('q').value = inp.value;
      $('search').requestSubmit();
    });
    side.addEventListener('click', e => {
      const ck = e.target.closest('.sd-todo input');
      if (ck) {
        ST?.toggleTodo(ck.closest('.sd-todo').dataset.id);
        return;
      }
      if (e.target.closest('.sd-cls')) {
        ST?.open('class');
        return;
      }
      const more = e.target.closest('[data-open]');
      if (more) {
        ST?.open(more.dataset.open);
        return;
      }
      const hd = e.target.closest('.sd-h');
      if (hd) {
        const k = hd.parentElement.dataset.k;
        const F = fold();
        F[k] = !F[k];
        hd.parentElement.classList.toggle('fold', F[k]);
        save();
        return;
      }
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'dl') openInternal('chrome://downloads');
      if (act === 'eco') setEco(!S.eco);
      if (act === 'pin') setKey('sideMode', S.sideMode === 'pin' ? 'auto' : 'pin');
      if (act === 'set') openRing();
      if (e.target.closest('.sd-tidy') && HAS) dedupeTabs();
      if (e.target.closest('.sd-new') && HAS) chrome.tabs.create({});
      const tab = e.target.closest('.sd-tab');
      if (tab && HAS) {
        const id = Number(tab.dataset.id);
        if (e.target.closest('.x')) chrome.tabs.remove(id); else chrome.tabs.update(id, { active: true });
      }
    });
    side.addEventListener('auxclick', e => {
      const tab = e.target.closest('.sd-tab');
      if (e.button === 1 && tab && HAS) chrome.tabs.remove(Number(tab.dataset.id));
    });
  }

  const visible = () => body.dataset.side === 'pin' || (body.dataset.side === 'auto' && body.classList.contains('side-open'));

  function linkRow(name, url) {
    const a = h('a', 'sd-link');
    a.href = url;
    const sp = h('span');
    sp.textContent = name;
    a.append(iconImg(url, name, 16, 'lt'), sp);
    return a;
  }
  function paintLinks() {
    const pins = side.querySelector('.sd-pins'), sites = side.querySelector('[data-k="sites"] .sd-b');
    pins.textContent = sites.textContent = '';
    const list = S.shortcuts.filter(x => hostOf(x.url));
    // 큰 칸 개수: 설정 → 배치 (4 · 8 · 12 · 모두). 넘치는 건 '유용한 사이트'로 가요
    const P = S.pinCount === 'all' ? list.length : Math.max(0, Number(S.pinCount) || 8);
    list.slice(0, P).forEach(sc => {
      const a = h('a', 'sd-pin');
      a.href = sc.url;
      a.title = sc.name || hostOf(sc.url);
      a.appendChild(iconImg(sc.url, sc.name, 20, 'lt'));
      pins.appendChild(a);
    });
    const rest = list.slice(P);
    rest.forEach(sc => sites.appendChild(linkRow(sc.name || hostOf(sc.url), sc.url)));
    side.querySelector('[data-k="sites"]').hidden = !rest.length;
  }
  function paintStudy() {
    if (!ST) return;
    const D = ST.data, esc2 = esc;
    // 할 일: 남은 일 + 오늘 끝낸 일
    const box = side.querySelector('.sd-todos'), todos = ST.openTodos();
    const doneToday = D.todos.filter(t => t.done && t.doneAt && new Date(t.doneAt).toDateString() === new Date().toDateString());
    side.querySelector('[data-k="todo"] .cnt').textContent = todos.length || '';
    box.innerHTML = [ ...todos.slice(0, 8), ...doneToday.slice(0, 3) ].map(t => {
      const n = t.due ? ST.dLeft(t.due) : null;
      return `<label class="sd-todo${t.done ? ' done' : ''}" data-id="${t.id}"><input type="checkbox" ${t.done ? 'checked' : ''}><span>${esc2(t.t)}</span>${t.due && !t.done ? `<em class="${n < 0 ? 'late' : n <= 1 ? 'soon' : ''}">${ST.dueLabel(t.due)}</em>` : ''}${t.tag ? `<i class="tag" style="--c:${t.tagColor || '#94a3b8'}">${esc2(t.tag)}</i>` : ''}</label>`;
    }).join('') + (todos.length > 8 ? `<button type="button" class="sd-more" data-open="todo">${todos.length - 8}개 더 보기</button>` : '')
      + (!todos.length && !doneToday.length ? '<p class="sd-empty">할 일이 없어요 🎉</p>' : '');
    // 학교 링크
    const sl = ST.links(), slSec = side.querySelector('[data-k="slinks"]');
    slSec.hidden = !sl.length;
    if (sl.length) {
      const b = slSec.querySelector('.sd-b');
      b.textContent = '';
      sl.forEach(l => b.appendChild(linkRow(l.name || hostOf(l.url), l.url)));
      b.insertAdjacentHTML('beforeend', '<button type="button" class="sd-more" data-open="link">링크 고치기</button>');
    }
    // 오늘 수업
    const tb = side.querySelector('[data-k="today"] .sd-b'), cls = ST.todayClasses(), nc = ST.nextClass();
    side.querySelector('[data-k="today"] .cnt').textContent = cls.length ? `${cls.length}개` : '';
    tb.innerHTML = cls.length ? cls.map(c => `<div class="sd-cls${nc?.c.id === c.id ? (nc.now ? ' now' : ' next') : ''}${ST.toMin(c.end) <= new Date().getHours() * 60 + new Date().getMinutes() ? ' past' : ''}" style="--c:${c.color || hueOf(c.name)}" title="${esc2((c.full || c.name) + (c.prof ? ` · ${c.prof} 교수님` : ''))}"><b>${c.start}</b><span>${esc2(c.name)}${c.room ? `<small>${esc2(c.room)}</small>` : ''}</span></div>`).join('')
      : `<p class="sd-empty">${ST.allClasses().length ? '오늘은 수업이 없어요' : '시간표를 넣으면 오늘 수업이 떠요'}</p>`;
    tb.insertAdjacentHTML('beforeend', `<button type="button" class="sd-more" data-open="class">시간표 열기</button>`);
    // D-day
    const db = side.querySelector('[data-k="dday"] .sd-b'), dd = ST.upcomingDdays();
    db.innerHTML = dd.length ? dd.slice(0, 5).map(x => {
      const n = ST.dLeft(x.date);
      return `<div class="sd-dd"><b class="${n <= 7 ? 'soon' : ''}">${ST.dLabel(n)}</b><span>${esc2(x.t)}</span></div>`;
    }).join('') : '<p class="sd-empty">시험 · 마감 날짜를 넣어 보세요</p>';
    db.insertAdjacentHTML('beforeend', '<button type="button" class="sd-more" data-open="dday">D-day 고치기</button>');
    // 메모 (쓰는 중이면 건드리지 않아요)
    const memo = side.querySelector('.sd-memo');
    if (document.activeElement !== memo && memo.value !== (D.memo || '')) memo.value = D.memo || '';
  }
  function hueOf(s) {
    let h = 0;
    for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360;
    return `hsl(${h} 70% 50%)`;
  }
  async function paintTabs() {
    if (!HAS) return;
    const box = side.querySelector('.sd-tabs');
    const tabs = await chrome.tabs.query({ currentWindow: true });
    box.textContent = '';
    for (const t of tabs) {
      const row = h('div', 'sd-tab' + (t.active ? ' on' : '') + (t.discarded ? ' zz' : ''));
      row.dataset.id = t.id;
      row.title = (t.title || t.url || '') + (t.discarded ? ' · 자는 중 (누르면 다시 불러와요)' : '');
      const img = new Image(16, 16);
      img.alt = '';
      img.src = t.favIconUrl && !/^chrome:/.test(t.favIconUrl) ? t.favIconUrl : favUrl(t.url || t.pendingUrl || 'about:blank');
      img.onerror = () => { img.style.visibility = 'hidden'; };
      const s = h('span');
      s.textContent = t.title || t.url || '새 탭';
      row.append(img, s);
      if (t.discarded) row.appendChild(h('i', 'zz-ic', I.moon));
      if (t.audible) row.appendChild(h('i', 'au', '♪'));
      const x = h('button', 'x', I.x);
      x.type = 'button';
      x.title = '탭 닫기';
      row.appendChild(x);
      box.appendChild(row);
    }
  }
  let tabsT = 0;
  function tabsChanged() {
    dirty.tabs = true;
    clearTimeout(tabsT);
    tabsT = setTimeout(paintSide, 150);
  }
  function hookTabs() {
    if (tabsHooked || !HAS) return;
    tabsHooked = true;
    for (const ev of [ 'onCreated', 'onRemoved', 'onActivated', 'onMoved', 'onAttached', 'onDetached', 'onReplaced' ]) chrome.tabs[ev].addListener(tabsChanged);
    chrome.tabs.onUpdated.addListener((_id, ch) => {
      if ('title' in ch || 'favIconUrl' in ch || 'discarded' in ch || 'audible' in ch || 'url' in ch) tabsChanged();
    });
  }
  // 안 보일 땐 그리지 않고 표시만 해 둬요
  function paintSide() {
    if (!visible() || document.hidden) return;
    hookTabs();
    if (dirty.links && body.classList.contains('sc-side')) paintLinks(); else if (!body.classList.contains('sc-side')) dirty.links = true;
    if (dirty.study) paintStudy();
    if (dirty.tabs) paintTabs();
    dirty.links = dirty.study = dirty.tabs = false;
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      dirty.tabs = true;
      paintSide();
    }
  });

  // ---------- 왼쪽 끝에 마우스를 대면 나와요 ----------
  let sideT;
  function openSide(on) {
    clearTimeout(sideT);
    if (on) {
      if (!body.classList.contains('side-open')) {
        body.classList.add('side-open');
        paintSide();
      }
    } else sideT = setTimeout(() => {
      if (!side.matches(':focus-within')) body.classList.remove('side-open');
    }, 380);
  }
  addEventListener('mousemove', e => {
    if (body.dataset.side !== 'auto' || body.classList.contains('peek') || body.classList.contains('ring-open') || body.classList.contains('panel-open')) return;
    if (e.clientX <= 8 || (e.clientX <= 26 && e.clientY > 40)) return openSide(true);
    if (!body.classList.contains('side-open')) return;
    if (menuKind) return;
    const r = side.getBoundingClientRect();
    openSide(e.clientX <= r.right + 48);
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => {
    if (body.dataset.side === 'auto') openSide(false);
  });
  side.addEventListener('focusin', () => {
    if (body.dataset.side === 'auto') openSide(true);
  });
  side.addEventListener('focusout', () => {
    if (body.dataset.side === 'auto') openSide(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menuKind) {
      closeMenu();
      e.stopPropagation();
    }
    if (e.altKey && (e.key === 's' || e.key === 'S' || e.key === 'ㄴ') && body.dataset.side === 'auto') {
      e.preventDefault();
      if (body.classList.contains('side-open')) {
        clearTimeout(sideT);
        body.classList.remove('side-open');
      } else {
        openSide(true);
        side.querySelector('.sd-url input')?.focus();
      }
    }
  }, true);

  // =====================================================================
  window.shellApply = () => {
    if (body.dataset.side !== 'auto') body.classList.remove('side-open');
    $('tbEco')?.setAttribute('aria-pressed', String(!!S.eco));
    side.querySelector('[data-act="pin"]')?.classList.toggle('on', S.sideMode === 'pin');
    side.querySelector('[data-act="eco"]')?.classList.toggle('on', !!S.eco);
    $('tbEco')?.classList.toggle('on', !!S.eco);
    dirty.links = true;
    for (const sec of side.querySelectorAll('.sd-sec')) sec.classList.toggle('fold', !!fold()[sec.dataset.k]);
    if (S.topbar !== false) kickSys(); else closeMenu();
    paintSide();
  };
  window.shellRender = () => {
    dirty.links = true;
    paintSide();
  };

  buildTop();
  buildSide();
  window.shellApply();
  ST?.on(studyChanged);
})();
