'use strict';
const hasChrome = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
const store = {
  async get(k){ if(hasChrome){ return (await chrome.storage.local.get(k))[k]; }
    try{ return JSON.parse(localStorage.getItem(k)); }catch{ return null; } },
  async set(k,v){ if(hasChrome) return chrome.storage.local.set({[k]:v});
    try{ localStorage.setItem(k, JSON.stringify(v)); }catch{} },
  async del(k){ if(hasChrome) return chrome.storage.local.remove(k); localStorage.removeItem(k); }
};

/* 원본 이미지는 IndexedDB에 파일 그대로(Blob) 저장 → 재압축·변환 없음 */
const idb = {
  _db:null,
  open(){ return this._db ??= new Promise((res,rej)=>{ const r=indexedDB.open('cleartab',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('kv'); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); },
  async run(mode, fn){ const db=await this.open(); return new Promise((res,rej)=>{
    const tx=db.transaction('kv',mode); const q=fn(tx.objectStore('kv'));
    tx.oncomplete=()=>res(q.result); tx.onerror=()=>rej(tx.error); }); },
  get(k){ return this.run('readonly', st=>st.get(k)); },
  set(k,v){ return this.run('readwrite', st=>st.put(v,k)); },
  del(k){ return this.run('readwrite', st=>st.delete(k)); }
};

const DEFAULTS = {
  fit:'cover', posX:50, posY:50, dim:0,
  headPos:'center', dockPos:'bottom',
  showClock:true, showSearch:true, showLabels:false, showGbar:true,
  glass:30, autoHide:0,
  ytUrl:'', ytSound:false, ytVol:60, ytEnd:'next', ytMode:'auto',
  shortcuts:[],
  sideMode:'auto', scWhere:'side', pinCount:8, topbar:true, eco:false, hero:true, engine:'google', sideFold:{memo:true}
};

const $ = id => document.getElementById(id);
const body = document.body;
let S = structuredClone(DEFAULTS);

/* ---------- 적용 ---------- */
function apply(){
  body.dataset.head = S.headPos;
  const side = ['auto','pin','off'].includes(S.sideMode) ? S.sideMode : 'auto';
  const inB = document.documentElement.classList.contains('in-browser');
  const scSide = !inB && S.scWhere !== 'bottom' && side !== 'off';
  body.dataset.side = side;
  body.dataset.dock = scSide ? 'hidden' : 'bottom';
  body.classList.toggle('sc-side', scSide);
  body.classList.toggle('show-topbar', S.topbar !== false && !document.documentElement.classList.contains('in-browser'));
  body.classList.toggle('eco', !!S.eco);
  body.classList.toggle('hero', S.hero !== false);
  body.classList.toggle('show-clock', S.showClock);
  body.classList.toggle('show-search', S.showSearch);
  body.classList.toggle('show-labels', S.showLabels);
  body.classList.toggle('show-gbar', S.showGbar);
  const r = document.documentElement.style;
  r.setProperty('--glass-a', S.glass/100);
  r.setProperty('--dim', S.dim/100);
  const dockGap = S.showLabels ? 118 : 96;
  void dockGap;
  for (const k of ['--pad-t','--pad-b','--pad-l','--pad-r']) r.setProperty(k, '28px');
  if(S.topbar !== false) r.setProperty('--pad-t', '58px');
  if(side === 'pin') r.setProperty('--pad-l', '296px');
  window.shellApply?.(); window.heroApply?.();
  r.setProperty('--px', S.posX/100);
  r.setProperty('--py', S.posY/100);
  body.classList.toggle('yt-contain', S.fit==='contain');
  for(const m of document.querySelectorAll('.media')){
    m.style.objectFit = S.fit;
    m.style.objectPosition = `${S.posX}% ${S.posY}%`;
  }
  updateInfo();
  resetIdle();
  const pv=$('wallPrev')?.querySelector('img,video'); if(pv){ pv.style.objectFit=S.fit; pv.style.objectPosition=`${S.posX}% ${S.posY}%`; }
}
let saveT;
function save(){ clearTimeout(saveT); saveT = setTimeout(()=>store.set('newtabSettings', S), 200); }

/* ---------- 배경 ---------- */
let wallUrl = null;
async function setWallpaper(blob){
  const img = $('wall'), vid = $('wallVid');
  if(wallUrl){ URL.revokeObjectURL(wallUrl); wallUrl=null; }
  body.classList.remove('has-wall','is-img','is-vid');
  img.removeAttribute('src'); vid.pause(); vid.removeAttribute('src'); vid.load();
  if(body.classList.contains('is-yt')) body.classList.add('has-wall');
  if(!blob){ updateInfo(); drawWallPrev(); return; }
  wallUrl = URL.createObjectURL(blob);
  if(blob.type.startsWith('video/')){
    body.classList.add('is-vid');
    vid.src = wallUrl;
    await new Promise(r=>{ vid.onloadeddata=r; vid.onerror=r; });
    if(!body.classList.contains('is-yt')) vid.play().catch(()=>{});
  } else {
    body.classList.add('is-img');
    img.src = wallUrl;
    try{ await img.decode(); }catch{}
  }
  body.classList.add('has-wall'); updateInfo(); drawWallPrev();
}
/* 영상: 끝나면 즉시 처음부터 (loop 속성 + 안전장치) */
$('wallVid').addEventListener('ended', e=>{ e.target.currentTime=0; e.target.play().catch(()=>{}); });
/* 탭이 안 보일 땐 영상 멈춰서 CPU·배터리 아끼기 */
document.addEventListener('visibilitychange', ()=>{
  const v=$('wallVid'); if(!body.classList.contains('is-vid') || body.classList.contains('is-yt')) return;
  document.hidden ? v.pause() : v.play().catch(()=>{});
});
async function loadFile(file){
  if(!file || !(file.type.startsWith('image/') || file.type.startsWith('video/'))) return;
  await idb.set('wall', file);          // 원본 파일 그대로 저장
  if(S.ytUrl) ytOff(false);             // 새 이미지·영상을 올리면 유튜브 배경은 끈다
  setWallpaper(file);
}
function updateInfo(){
  const el = $('wallInfo');
  if(!el) return;
  if(body.classList.contains('is-yt')){ el.classList.remove('warn'); el.textContent = ytInfoText(); return; }
  const isVid = body.classList.contains('is-vid');
  const m = isVid ? $('wallVid') : $('wall');
  const w = isVid ? m.videoWidth : m.naturalWidth, h = isVid ? m.videoHeight : m.naturalHeight;
  if(!body.classList.contains('has-wall') || !w){ el.textContent=''; el.classList.remove('warn'); return; }
  const dpr = devicePixelRatio || 1;
  const sw = Math.round(innerWidth*dpr), sh = Math.round(innerHeight*dpr);
  const scale = S.fit==='cover' ? Math.max(sw/w, sh/h) : Math.min(sw/w, sh/h);
  let msg = `${isVid?'영상':'원본'} ${w}×${h} · 화면 실제 픽셀 ${sw}×${sh}`;
  if(scale > 1.05){
    msg += ` — ${isVid?'영상':'이미지'}이 화면보다 작아서 ${Math.round(scale*100)}%로 늘려 보여주고 있어요. 더 큰 원본을 쓰면 선명해져요.`;
    el.classList.add('warn');
  } else { msg += ' — 원본 화질 그대로 표시 중'; el.classList.remove('warn'); }
  el.textContent = msg;
}
addEventListener('resize', updateInfo);

/* ---------- 시계 ---------- */
const fTime = new Intl.DateTimeFormat('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false});
const fDate = new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric',weekday:'long'});
let tickWas='';
function tick(){
  if(document.hidden && tickWas) return;
  const d=new Date(), t=fTime.format(d), dt=fDate.format(d);
  if(t+dt===tickWas) return;          // 글자가 바뀔 때만 다시 그려요
  tickWas=t+dt; $('time').textContent=t; $('date').textContent=dt;
}
document.addEventListener('visibilitychange',()=>{ if(!document.hidden) tick(); });

/* ---------- 바로가기 ---------- */
function hostOf(url){ try{ return new URL(url).hostname; }catch{ return ''; } }
function letterColor(s){ let h=0; for(const c of s) h=(h*31+c.charCodeAt(0))%360; return `hsl(${h} 45% 42%)`; }
function renderDock(){
  const dock = $('dock'); dock.textContent='';
  S.shortcuts.forEach(sc=>{
    const host = hostOf(sc.url); if(!host) return;
    const a = document.createElement('a'); a.className='sc'; a.href=sc.url;
    const ic = document.createElement('span'); ic.className='ic';
    const img = document.createElement('img'); img.alt=''; img.loading='lazy';
    img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;
    img.onerror = () => { ic.classList.add('letter'); ic.style.background=letterColor(host); ic.textContent=(sc.name||host)[0].toUpperCase(); };
    ic.appendChild(img);
    const lb = document.createElement('span'); lb.className='lb'; lb.textContent=sc.name||host;
    a.append(ic, lb); dock.appendChild(a);
  });
  window.shellRender?.();
}
function renderEditor(){
  const list = $('scList'); list.textContent='';
  S.shortcuts.forEach((sc,i)=>{
    const row = document.createElement('div'); row.className='sc-row';
    const fav = document.createElement('span'); fav.className='sc-fav';
    const drawFav = ()=>{
      const host = hostOf(sc.url); fav.textContent=''; fav.style.background='';
      if(!host){ fav.textContent='?'; fav.style.background='rgba(255,255,255,.15)'; return; }
      const img = document.createElement('img'); img.alt='';
      img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;
      img.onerror = ()=>{ fav.textContent=(sc.name||host)[0].toUpperCase(); fav.style.background=letterColor(host); };
      fav.appendChild(img);
    };
    drawFav();
    const f = document.createElement('div'); f.className='sc-fields';
    const n = Object.assign(document.createElement('input'),{value:sc.name,placeholder:'이름',className:'n'});
    const u = Object.assign(document.createElement('input'),{value:sc.url,placeholder:'https://',className:'u'});
    n.oninput = ()=>{ sc.name=n.value; renderDock(); save(); };
    u.onchange = ()=>{ let v=u.value.trim(); if(v && !/^https?:\/\//.test(v)) v='https://'+v; sc.url=u.value=v; drawFav(); renderDock(); save(); };
    f.append(n,u);
    const ops = document.createElement('div'); ops.className='sc-ops';
    const mk=(t,title,fn,cls='',off=false)=>{ const b=document.createElement('button'); b.textContent=t; b.title=title; b.className=cls; b.disabled=off; b.onclick=fn; return b; };
    ops.append(
      mk('↑','위로',()=>{ [S.shortcuts[i-1],S.shortcuts[i]]=[S.shortcuts[i],S.shortcuts[i-1]]; refresh(); },'',i===0),
      mk('↓','아래로',()=>{ [S.shortcuts[i+1],S.shortcuts[i]]=[S.shortcuts[i],S.shortcuts[i+1]]; refresh(); },'',i===S.shortcuts.length-1),
      mk('✕','삭제',()=>{ S.shortcuts.splice(i,1); refresh(); },'del')
    );
    row.append(fav,f,ops); list.appendChild(row);
  });
}
function refresh(){ renderDock(); renderEditor(); save(); }

/* ---------- 검색 ---------- */
$('search').addEventListener('submit', e=>{
  e.preventDefault();
  const q = $('q').value.trim(); if(!q) return;
  const looksUrl = !/\s/.test(q) && /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(:\d+)?(\/.*)?$/.test(q);
  if(looksUrl){ location.href = /^https?:\/\//.test(q) ? q : 'https://'+q; return; }
  if(hasChrome && chrome.search?.query) chrome.search.query({text:q, disposition:'CURRENT_TAB'});
  else location.href = 'https://www.google.com/search?q='+encodeURIComponent(q);
});

/* ---------- 자동 숨김 / 배경만 보기 ---------- */
let idleT;
function resetIdle(){
  body.classList.remove('idle'); clearTimeout(idleT);
  if(S.autoHide>0) idleT = setTimeout(()=>{
    if(!body.classList.contains('panel-open') && !body.classList.contains('ring-open') && $('apps').hidden && document.activeElement!==$('q')) body.classList.add('idle');
  }, S.autoHide*1000);
}
['mousemove','keydown','wheel'].forEach(ev=>addEventListener(ev, resetIdle, {passive:true}));
const togglePeek = ()=> body.classList.toggle('peek');
$('btnPeek').onclick = togglePeek;
document.addEventListener('dblclick', e=>{ if(e.target.id==='bg'||e.target.classList?.contains('media')||e.target.id==='dim'||e.target===body) togglePeek(); });
document.addEventListener('keydown', e=>{
  if(e.altKey && (e.key==='h'||e.key==='H'||e.key==='ㅗ')){ e.preventDefault(); togglePeek(); }
  if(e.key==='Escape'){ if(body.classList.contains('panel-open')) openRing(); else body.classList.remove('peek','ring-open'); }
  if(e.key==='/' && document.activeElement.tagName!=='INPUT'){ e.preventDefault(); body.classList.remove('peek'); $('q').focus(); }
});

/* ---------- 설정 패널 ---------- */
/* ⚙ 설정 = 둘레 메뉴: 설정 버튼을 누르면 가운데 설정 버튼 둘레에 항목들 → 누르면 그 항목만 열림 (‹ · Esc 로 다시 둘레) */
const KEY_SVG = '<svg viewBox="0 0 24 24"><path d="M3 7h18v10H3zM7 11h.01M11 11h.01M15 11h.01M8 14h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const SEC = [...document.querySelectorAll('#panel [data-sec]')].map(el=>{
  const ico = el.querySelector('.pcard-h .ico');
  return { id: el.dataset.sec, el, name: el.dataset.name, color: ico?.style.getPropertyValue('--c').trim() || '#94a3b8', svg: ico?.innerHTML || KEY_SVG };
});
function buildRing(){
  const box = $('ringBox'); box.textContent = '';
  const orbit = document.createElement('i'); orbit.className = 'ring-orbit'; box.append(orbit);
  SEC.forEach((s,i)=>{
    const a = -Math.PI/2 + i*2*Math.PI/SEC.length;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ring-it';
    b.style.cssText = `--c:${s.color};--x:${Math.cos(a).toFixed(3)};--y:${Math.sin(a).toFixed(3)};--i:${i}`;
    b.innerHTML = `<span class="ring-ic">${s.svg}</span><b></b>`; b.querySelector('b').textContent = s.name;
    b.onclick = ()=> openSec(s.id);
    box.append(b);
  });
  const hub = document.createElement('button'); hub.type = 'button'; hub.className = 'ring-hub'; hub.title = '닫기 (Esc)';
  hub.innerHTML = $('btnSettings').innerHTML + '<b>설정</b>'; hub.onclick = closeSettings;
  box.append(hub);
}
function openRing(){ body.classList.remove('panel-open'); buildRing(); body.classList.add('ring-open'); }
function closeSettings(){ body.classList.remove('ring-open','panel-open'); }
function openSec(id){
  const s = SEC.find(x=>x.id===id); if(!s) return;
  SEC.forEach(x=>x.el.classList.toggle('on', x===s));
  $('panel').classList.add('one'); $('panelTitle').textContent = s.name;
  body.classList.remove('ring-open'); body.classList.add('panel-open'); $('panel').scrollTop = 0;
}
$('btnSettings').onclick = ()=> (body.classList.contains('ring-open') || body.classList.contains('panel-open')) ? closeSettings() : openRing();
$('btnRingBack').onclick = openRing;
$('ring').addEventListener('click', e=>{ if(e.target.id==='ring' || e.target.id==='ringBox') closeSettings(); });
$('btnClose').onclick = closeSettings;
$('btnUpload').onclick = ()=> $('file').click();
$('file').onchange = e=> loadFile(e.target.files[0]);
$('btnRemove').onclick = async ()=>{ await idb.del('wall'); if(S.ytUrl) ytOff(false); setWallpaper(null); };
$('btnAdd').onclick = ()=>{ S.shortcuts.push({name:{en:'New shortcut',ja:'新しいショートカット'}[document.documentElement.lang]||'새 바로가기', url:'https://'}); renderEditor(); save();
  $('scList').lastChild?.querySelector('input')?.select(); };

const bind = [
  ['fit','fit','value'],['posX','posX','num'],['posY','posY','num'],['dimR','dim','num'],
  ['headPos','headPos','value'],['sideMode','sideMode','value'],['scWhere','scWhere','value'],['pinCount','pinCount','value'],
  ['showTopbar','topbar','check'],['eco','eco','check'],['hero','hero','check'],
  ['showClock','showClock','check'],['showSearch','showSearch','check'],['showLabels','showLabels','check'],['showGbar','showGbar','check'],
  ['glass','glass','num'],['autoHide','autoHide','num'],
  ['ytSound','ytSound','check'],['ytVol','ytVol','num'],['ytEnd','ytEnd','value'],['ytMode','ytMode','value']
];
function fillPanel(){ bind.forEach(([id,k,t])=>{ const el=$(id); if(t==='check') el.checked=S[k]; else el.value=S[k]; }); syncUi(); }
bind.forEach(([id,k,t])=>{
  const el=$(id);
  el.addEventListener(t==='check'||el.tagName==='SELECT'?'change':'input', ()=>{
    S[k] = t==='check' ? el.checked : t==='num' ? Number(el.value) : el.value;
    apply(); save(); syncUi();
  });
});


/* ---------- 설정 패널 꾸미기: 바꾸기 버튼 · 위치 칸 · 슬라이더 값 · 배경 미리보기 ---------- */
function buildSegs(){
  document.querySelectorAll('select.seg-src').forEach(sel=>{
    const seg = document.createElement('div'); seg.className='seg'; seg.setAttribute('role','radiogroup');
    [...sel.options].forEach(o=>{
      const b=document.createElement('button'); b.type='button'; b.textContent=o.textContent; b.dataset.v=o.value;
      b.onclick=()=>{ if(sel.value===o.value) return; sel.value=o.value; sel.dispatchEvent(new Event('change')); syncUi(); };
      seg.appendChild(b);
    });
    sel.after(seg); sel._seg=seg;
  });
  const grid=$('posGrid'), sel=$('headPos');
  const cells=['top-left','top-center','top-right',null,'center',null,'bottom-left','bottom-center','bottom-right'];
  cells.forEach(v=>{
    if(!v){ grid.appendChild(document.createElement('i')); return; }
    const b=document.createElement('button'); b.type='button'; b.dataset.v=v; b.title=[...sel.options].find(o=>o.value===v)?.textContent??v;
    b.onclick=()=>{ sel.value=v; sel.dispatchEvent(new Event('change')); syncUi(); };
    grid.appendChild(b);
  });
  document.querySelectorAll('.rng input').forEach(r=>r.addEventListener('input', syncUi));
}
function syncUi(){
  document.querySelectorAll('select.seg-src').forEach(sel=>sel._seg?.querySelectorAll('button').forEach(b=>b.classList.toggle('on', b.dataset.v===sel.value)));
  $('posGrid').querySelectorAll('button').forEach(b=>b.classList.toggle('on', b.dataset.v===$('headPos').value));
  document.querySelectorAll('.rng input').forEach(r=>{
    const p=(r.value-r.min)/(r.max-r.min)*100; r.style.setProperty('--p', p+'%');
    const o=document.querySelector(`output[data-for="${r.id}"]`); if(o) o.textContent=r.value+(o.dataset.unit||'');
  });
}
/* 섬 설정은 newtab-isle.js 가 나중에 값을 넣는다 → 그때도 맞추기 */
$('islandMode').addEventListener('segsync', syncUi);
function drawWallPrev(){
  const box=$('wallPrev'); box.querySelectorAll('img,video,.kind').forEach(x=>x.remove());
  if(body.classList.contains('is-yt')){
    const id=yt.vid||yt.src?.v; box.classList.toggle('has', !!id); if(!id) return;
    const m=document.createElement('img'); m.alt=''; m.src=`https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    const k=document.createElement('span'); k.className='kind'; k.textContent=yt.src?.list?'유튜브 · 플레이리스트':'유튜브';
    box.append(m,k); return;
  }
  const has=body.classList.contains('has-wall') && wallUrl;
  box.classList.toggle('has', !!has);
  if(!has) return;
  const vid=body.classList.contains('is-vid');
  const m=document.createElement(vid?'video':'img');
  m.src=wallUrl; if(vid){ m.muted=true; m.loop=true; m.autoplay=true; m.playsInline=true; }
  m.style.objectFit=S.fit; m.style.objectPosition=`${S.posX}% ${S.posY}%`;
  const k=document.createElement('span'); k.className='kind'; k.textContent=vid?'영상':'이미지';
  box.append(m,k);
}
/* 크롬에서 가져오기: 자주 가는 사이트 · 북마크바 (이미 있는 주소는 건너뜀) */
async function importFrom(kind){
  const info=$('importInfo'); info.textContent='가져오는 중…';
  try{
    let list=[];
    if(kind==='top'){
      if(!chrome.topSites) throw new Error('자주 가는 사이트 권한이 없어요');
      list=(await chrome.topSites.get()).map(x=>({name:x.title, url:x.url}));
    }else{
      const bar=(await chrome.bookmarks.getTree())[0]?.children?.[0];
      list=(bar?.children??[]).filter(x=>x.url).map(x=>({name:x.title, url:x.url}));
    }
    const have=new Set(S.shortcuts.map(s=>hostOf(s.url)+new URL(s.url,'https://x').pathname.replace(/\/$/,'')));
    let added=0;
    for(const it of list){
      if(!/^https?:/.test(it.url)) continue;
      const key=hostOf(it.url)+new URL(it.url).pathname.replace(/\/$/,'');
      if(have.has(key)) continue;
      have.add(key);
      S.shortcuts.push({name:(it.name||hostOf(it.url)).slice(0,24), url:it.url}); added++;
      if(added>=12) break;
    }
    refresh();
    info.textContent = added ? `${added}개 가져왔어요 · 필요 없는 건 ✕ 로 지우세요` : '새로 가져올 사이트가 없어요 (이미 다 있어요)';
  }catch(e){ info.textContent='못 가져왔어요 · '+(e.message||e); }
  setTimeout(()=>{ info.textContent=''; }, 6000);
}
$('btnImportTop').onclick=()=>importFrom('top');
$('btnImportBar').onclick=()=>importFrom('bar');
buildSegs();

/* ---------- Google 앱 메뉴 ---------- */
const GAPPS = [
  ['계정','https://myaccount.google.com','myaccount.google.com'],
  ['드라이브','https://drive.google.com','drive.google.com'],
  ['Gmail','https://mail.google.com','mail.google.com'],
  ['YouTube','https://www.youtube.com','youtube.com'],
  ['캘린더','https://calendar.google.com','calendar.google.com'],
  ['지도','https://maps.google.com','maps.google.com'],
  ['문서','https://docs.google.com/document','docs.google.com/document'],
  ['스프레드시트','https://docs.google.com/spreadsheets','sheets.google.com'],
  ['프레젠테이션','https://docs.google.com/presentation','slides.google.com'],
  ['포토','https://photos.google.com','photos.google.com'],
  ['번역','https://translate.google.com','translate.google.com'],
  ['Meet','https://meet.google.com','meet.google.com'],
  ['Keep','https://keep.google.com','keep.google.com'],
  ['Gemini','https://gemini.google.com','gemini.google.com'],
  ['Play','https://play.google.com','play.google.com'],
  ['뉴스','https://news.google.com','news.google.com'],
  ['설문지','https://docs.google.com/forms','forms.google.com'],
  ['연락처','https://contacts.google.com','contacts.google.com']
];
(function buildApps(){
  const box = $('apps');
  GAPPS.forEach(([name,url,dom])=>{
    const a=document.createElement('a'); a.href=url;
    const img=document.createElement('img'); img.alt=''; img.loading='lazy';
    img.src=`https://www.google.com/s2/favicons?domain=${encodeURIComponent(dom)}&sz=64`;
    const t=document.createElement('span'); t.textContent=name;
    a.append(img,t); box.appendChild(a);
  });
})();
function setApps(open){ $('apps').hidden=!open; $('btnApps').setAttribute('aria-expanded', open); }
$('btnApps').onclick = e=>{ e.stopPropagation(); setApps($('apps').hidden); };
document.addEventListener('click', e=>{ if(!$('apps').hidden && !$('apps').contains(e.target)) setApps(false); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape') setApps(false); });

/* ---------- 드래그 앤 드롭 ---------- */
addEventListener('dragover', e=>{ e.preventDefault(); body.classList.add('dragging'); });
addEventListener('dragleave', e=>{ if(!e.relatedTarget) body.classList.remove('dragging'); });
addEventListener('drop', e=>{
  e.preventDefault(); body.classList.remove('dragging');
  const f=e.dataTransfer.files[0];
  if(f) return loadFile(f);
  const link=(e.dataTransfer.getData('text/uri-list')||e.dataTransfer.getData('text/plain')||'').split('\n').find(x=>x.trim() && !x.startsWith('#'));
  if(link && parseYt(link)) ytSet(link.trim());
});

/* ---------- 유튜브 배경 ----------
   두 가지 방식:
   · 퍼가기(embed) — 유튜브 공식 postMessage(플레이어 API)로 조종. 가볍고 깔끔.
   · 유튜브 화면(watch) — 퍼가기가 막힐 때(오류 153 등). 섬의 유튜브 도우미(content-youtube.js)가 영상만 꽉 채우고 조종.
   조종 길(채널)은 '답하는 쪽'을 쓴다: 플레이어 API → 섬 도우미 → (둘 다 없으면) 탭 음소거로 소리만이라도.
   · 끝나면 처음부터 · 플레이리스트면 다음 영상(또는 같은 영상 다시) · 소리 켜기/끄기 · 탭 안 보이면 멈춤 · 이어 보기 */
const YT_ORIGIN = 'https://www.youtube.com';
const YT_FRESH = {frame:null, ready:false, api:false, isle:false, state:-1, idx:-1, count:0, vid:'', title:'', time:0, dur:0,
  shown:false, wantPause:false, needGesture:false, errors:0, hold:null, kickAt:0, homeAt:0, unmuteAt:0, loopAt:0,
  bgSent:false, err:'', inject:'', legacy:false, muteAt:0, seekAt:0};
const yt = { ...YT_FRESH, why:'', src:null, key:'', mode:'embed', resume:null, timers:[], saveAt:0, tabId:null, tabMuted:false };

function parseYt(raw){
  let s=String(raw||'').trim(); if(!s) return null;
  if(/^[\w-]{11}$/.test(s)) return {v:s, list:''};
  if(/^(PL|UU|LL|FL|OL|RD|OLAK)[\w-]{10,}$/.test(s)) return {v:'', list:s};
  if(!/^https?:\/\//i.test(s)) s='https://'+s;
  let u; try{ u=new URL(s); }catch{ return null; }
  const h=u.hostname.replace(/^(www|m|music)\./,'');
  let v='', list=u.searchParams.get('list')||'';
  if(h==='youtu.be') v=u.pathname.slice(1,12);
  else if(h==='youtube.com'||h==='youtube-nocookie.com')
    v=u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|live|embed|v)\/([\w-]{11})/)?.[1] ?? '');
  else return null;
  if(!/^[\w-]{11}$/.test(v)) v='';
  if(list && !/^[\w-]{10,}$/.test(list)) list='';
  return (v||list) ? {v, list} : null;
}
function ytLater(fn, ms){ const t=setTimeout(fn, ms); yt.timers.push(t); return t; }
function ytLoopWanted(){ return !yt.src?.list || S.ytEnd==='repeat'; }

/* 탭 전체 음소거 — 유튜브와 연결이 안 될 때 '소리 끄기'가 확실히 먹게 하는 마지막 장치 */
async function ytTabMute(on){
  if(!hasChrome || !chrome.tabs?.update) return;
  if(!on && !yt.tabMuted) return;             // 우리가 끈 게 아니면 건드리지 않음
  try{
    yt.tabId ??= (await chrome.tabs.getCurrent())?.id;
    if(yt.tabId==null) return;
    await chrome.tabs.update(yt.tabId, {muted:on}); yt.tabMuted=on;
  }catch{}
}

/* 명령 보내기 */
function ytWidget(func, args=[]){
  yt.frame?.contentWindow?.postMessage(JSON.stringify({event:'command', func, args, id:'isle-wall', channel:'widget'}), YT_ORIGIN);
}
function ytIsle(m){ yt.frame?.contentWindow?.postMessage(m, YT_ORIGIN); }
function ytBg(o){ ytIsle({isleYT:'bg', ...o}); }
function ytCmd(func, args=[]){
  if(!yt.frame) return;
  // 소리·음량은 두 길 모두에 (도우미가 1초마다 지키는 값도 같이 바꿔야 서로 안 싸움)
  if(func==='mute' || func==='unMute' || func==='setVolume'){
    if(yt.api) ytWidget(func, args);
    if(func==='setVolume') ytBg({volume:args[0]/100});
    else { ytBg({muted:func==='mute'}); if(yt.isle) ytIsle({isleYT:'cmd', action:func==='mute'?'mute':'unmute'}); yt.muteAt=Date.now(); }
    if(!yt.api && !yt.isle && func!=='setVolume') ytTabMute(func==='mute');
    return;
  }
  if(yt.api) return ytWidget(func, args);
  if(!yt.isle) return;
  if(func==='playVideo') ytIsle({isleYT:'cmd', action:'play'});
  else if(func==='pauseVideo') ytIsle({isleYT:'cmd', action:'pause'});
  else if(func==='seekTo') ytIsle({isleYT:'seek', time:args[0]});
  else if(func==='nextVideo') ytBg({go:'next'});
  else if(func==='previousVideo') ytBg({go:'prev'});
}

function ytStop(){
  yt.timers.forEach(clearTimeout); yt.timers=[];
  yt.frame?.remove();
  Object.assign(yt, structuredClone(YT_FRESH));
  body.classList.remove('is-yt','yt-on','yt-list','yt-wait','yt-sound');
  $('ytBox').textContent='';
}

/* 예전 버전이 '본 영상' 목록에 넣어 둔 배경 영상을 한 번만 지운다 */
async function ytForget(v){
  if(!v) return;
  try{
    if(await store.get('ytBgForgot')) return;
    const l=await store.get('ytHistory'); if(Array.isArray(l) && l.some(x=>x.id===v)) await store.set('ytHistory', l.filter(x=>x.id!==v));
    await store.set('ytBgForgot', 1);
  }catch{}
}

async function ytStart(force){
  ytStop();
  const src=parseYt(S.ytUrl); if(!src){ ytTabMute(false); return false; }
  yt.src=src; yt.key=src.list||src.v;
  ytForget(src.v);
  body.classList.add('is-yt','has-wall');
  body.classList.toggle('yt-list', !!src.list);
  $('wallVid').pause();
  ytSoundUi(); updateInfo(); drawWallPrev(); ytDiag();
  if(!S.ytSound) ytTabMute(true);          // 연결 확인 전까지는 탭째로 조용히

  const pos=await store.get('ytWallPos').catch(()=>null);
  yt.resume = pos && pos.key===yt.key && pos.v ? pos : null;
  const first = yt.resume?.v || src.v;
  if(force) yt.mode=force;
  else if(S.ytMode==='watch' || await ytIsBlocked(yt.key)) yt.mode='watch';   // 퍼가기가 막힌 영상은 처음부터 유튜브 화면으로
  else if(S.ytMode==='embed') yt.mode='embed';
  else {                                      // 자동: 퍼가기가 이 컴퓨터에서 막혔던 적 있으면 사흘 동안 바로 유튜브 화면
    const m=await store.get('ytWallMode2').catch(()=>null);
    yt.mode = m?.mode==='watch' && Date.now()-m.at < 3*864e5 ? 'watch' : 'embed';
  }
  // 이 탭에 '유튜브 창 허용 · Referer 붙이기' 규칙을 걸어 달라고 배경에 알림
  if(hasChrome && chrome.runtime?.sendMessage)
    await Promise.race([chrome.runtime.sendMessage({type:'frameTab'}).catch(()=>null), new Promise(r=>setTimeout(r,1500))]);
  if(yt.src!==src) return false;

  const f=document.createElement('iframe');
  f.title='유튜브 배경'; f.tabIndex=-1;
  f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
  // 이름표: 섬 도우미가 이걸 보고 처음부터 음소거 · 영상만 꽉 차게 시작한다
  f.name='isle-bg'+JSON.stringify({fit:S.fit, loop:ytLoopWanted(), muted:true, volume:S.ytVol/100});
  if(yt.mode==='embed'){
    const p=new URLSearchParams({autoplay:'1', mute:'1', controls:'0', disablekb:'1', fs:'0', iv_load_policy:'3',
      rel:'0', playsinline:'1', modestbranding:'1', enablejsapi:'1', origin:location.origin, widget_referrer:'https://kr.isle.browser/'});
    if(src.list){ p.set('list', src.list); p.set('loop','1'); }
    else { p.set('playlist', first); p.set('loop','1'); }   // 한 영상: 유튜브 자체 반복
    f.referrerPolicy='strict-origin-when-cross-origin';
    f.src=`${YT_ORIGIN}/embed/${first||'videoseries'}?${p}`;
    f.addEventListener('load', ytListen);
  } else {
    f.src=ytWatchUrl(first);
  }
  yt.frame=f; $('ytBox').appendChild(f);

  // 연결 점검: 4초 — 아무 답이 없으면 도우미를 직접 넣어 봄 · 9초 — 그래도 없으면 알려 줌
  ytLater(()=>{ if(!yt.api && !yt.isle) ytInject(); }, 4000);
  ytLater(()=>{
    if(yt.api || yt.isle) return;
    if(yt.mode==='embed'){ ytToWatch('연결이 안 돼서', false, true); return; }
    yt.err='유튜브에 연결하지 못했어요'; ytToast('유튜브 배경을 불러오지 못했어요 · 인터넷 연결을 확인해 주세요');
    ytDiag();
  }, 9000);
  return true;
}
function ytWatchUrl(v){
  const l=yt.src?.list;
  if(v) return `${YT_ORIGIN}/watch?v=${v}${l?'&list='+encodeURIComponent(l):''}`;
  return `${YT_ORIGIN}/watch?list=${encodeURIComponent(l)}&index=1`;
}
/* 섬 도우미가 자동으로 안 들어갔으면 직접 넣어 보기 (실패하면 이유를 상태 줄에) */
async function ytInject(){
  if(!yt.frame || !hasChrome) return;
  try{
    if(typeof chrome.runtime.getFrameId!=='function') throw new Error('브라우저가 너무 오래됐어요');
    const fid=chrome.runtime.getFrameId(yt.frame);
    yt.tabId ??= (await chrome.tabs.getCurrent())?.id;
    if(fid==null || fid<0 || yt.tabId==null) throw new Error('창 번호를 못 찾음');
    await chrome.scripting.executeScript({target:{tabId:yt.tabId, frameIds:[fid]}, files:['content-youtube.js']});
    yt.inject='넣음';
  }catch(e){ yt.inject='실패('+String(e?.message||e).slice(0,60)+')'; }
  ytDiag();
}
/* 퍼가기가 안 될 때 → 유튜브 화면 방식으로 */
async function ytIsBlocked(key){ const m=await store.get('ytBlocked').catch(()=>null); return !!m && Date.now()-(m[key]||0) < 30*864e5; }
async function ytBlock(key){                 // 막힌 영상 기억 (최근 60개 · 30일)
  const m=await store.get('ytBlocked').catch(()=>null)||{}; m[key]=Date.now();
  store.set('ytBlocked', Object.fromEntries(Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,60)));
}
function ytToWatch(why, remember=true, always=false){
  if(!yt.src || yt.mode==='watch' || (S.ytMode==='embed' && !always)) return;
  if(remember) store.set('ytWallMode2', {mode:'watch', at:Date.now()});
  yt.why=why||'';                            // 화면에는 띄우지 않고 설정의 상태에만 적는다
  const keep={key:yt.key, v:yt.vid||yt.resume?.v||yt.src.v, t:Math.floor(yt.time||yt.resume?.t||0)};
  if(keep.v) store.set('ytWallPos', keep);
  ytStart('watch');
}

/* 플레이어 API 연결: 'listening' 을 보내면 onReady · infoDelivery 로 답함 */
function ytListen(){
  let n=0;
  const ping=()=>{
    if(yt.api || !yt.frame) return;
    yt.frame.contentWindow?.postMessage(JSON.stringify({event:'listening', id:'isle-wall', channel:'widget'}), YT_ORIGIN);
    if(++n<40) ytLater(ping, 250);
  };
  ping();
}

addEventListener('message', e=>{
  if(!yt.frame || e.source!==yt.frame.contentWindow) return;
  let d=e.data;
  if(d && d.isleYT==='state'){ ytFromIsle(d.state||{}); return; }
  if(typeof d==='string'){ try{ d=JSON.parse(d); }catch{ return; } }
  if(!d || !d.event) return;
  if(!yt.api && (d.event==='onReady' || d.event==='initialDelivery' || d.event==='infoDelivery')) ytApiUp();
  if(d.event==='initialDelivery' || d.event==='infoDelivery') ytInfo(d.info||{});
  else if(d.event==='onStateChange') ytOnState(Number(d.info));
  else if(d.event==='onError') ytOnError(Number(d.info));
});

// 배경에는 자막을 띄우지 않는다. 계정에서 '항상 자막 표시'를 켜 두었어도 끈다 (곡이 바뀌면 다시 켜지므로 그때마다)
function ytNoCaps(){ if(yt.mode!=='embed') return; for(const m of ['captions','cc']){ ytWidget('setOption',[m,'track',{}]); ytWidget('unloadModule',[m]); } }
function ytApiUp(){
  yt.api=true; ytDiag(); ytNoCaps();
  ytWidget('setVolume',[S.ytVol]);
  ytWidget('playVideo');
  if(S.ytSound) ytTrySound(); else { ytWidget('mute'); ytLater(()=>ytTabMute(false), 1200); }
}

function ytInfo(i){
  if('muted' in i && !S.ytSound){
    if(i.muted===false && Date.now()-yt.muteAt>2000){ ytWidget('mute'); ytTabMute(true); }
    else if(i.muted) ytTabMute(false);
  }
  if(typeof i.currentTime==='number') yt.time=i.currentTime;
  if(typeof i.duration==='number' && i.duration>0) yt.dur=i.duration;
  if(Array.isArray(i.playlist)) yt.count=i.playlist.length;
  if(typeof i.playlistIndex==='number') yt.idx=i.playlistIndex;
  let changed=false;
  const vd=i.videoData;
  if(vd){
    if(vd.video_id && vd.video_id!==yt.vid){ yt.vid=vd.video_id; changed=true; }
    if(typeof vd.title==='string' && vd.title && vd.title!==yt.title){ yt.title=vd.title; changed=true; }
  }
  if(changed) ytLater(ytNoCaps, 300);
  if(typeof i.playerState==='number' && i.playerState!==yt.state) ytOnState(i.playerState);
  if(S.ytEnd==='repeat' && yt.src?.list && yt.state===1 && yt.dur>2 && yt.time>=yt.dur-0.35 && Date.now()-yt.loopAt>1500){
    yt.loopAt=Date.now(); ytCmd('seekTo',[0,true]);
  }
  if(changed && yt.hold && Date.now()<yt.hold.until && yt.vid!==yt.hold.vid){ const h=yt.hold; yt.hold=null; ytCmd('playVideoAt',[h.idx]); }
  if(changed) ytChanged();
  ytSoundUi(); ytSavePos();
}
function ytChanged(){ updateInfo(); drawWallPrev(); if(yt.shown && yt.title) ytToast('▶ '+yt.title); }

/* 섬 도우미가 1초마다 보내는 상태 */
function ytFromIsle(st){
  if(!yt.isle){ yt.isle=true; ytDiag(); }
  if(st.bg===undefined && !yt.legacy){       // 예전 버전 도우미 (확장을 새로고침 안 함) → 예전 명령으로라도
    yt.legacy=true; ytDiag(); ytStaleBar();
    // 도우미가 예전 버전이면 배경 규칙(Referer)도 예전 버전 → 퍼가기는 153 이 날 테니 바로 유튜브 화면으로
    if(yt.mode==='embed' && !yt.api && S.ytMode!=='embed'){ ytToWatch('', false); return; }
  }
  if(yt.legacy && !yt.bgSent){ ytIsle({isleYT:'fill', on:true}); ytIsle({isleYT:'cmd', action:S.ytSound?'unmute':'mute'}); }
  if(!yt.bgSent || st.bg===false){                // 도우미에게 배경 모드 설정 (이름표로 이미 켜졌어도 최신 값으로)
    yt.bgSent=true;
    ytBg({fit:S.fit, loop:ytLoopWanted(), muted:!(S.ytSound && !yt.needGesture && yt.unmuteAt), volume:S.ytVol/100});
  }
  if(st.error){
    if(yt.err!==st.error){ yt.err=st.error; ytDiag(); }
    const cfg=/15[23]/.test(st.error);       // 153 = Referer 문제 → 이 컴퓨터에선 계속 안 될 테니 기억
    if(yt.mode==='embed' && !yt.shown){
      const own=!cfg && /소유자|다른 웹사이트|owner|other websites|embedd/i.test(st.error);
      if(own) ytBlock(yt.key);
      ytToWatch(cfg?'오류 153':own?'퍼가기가 막힌 영상이라':'퍼가기가 안 돼서', cfg, true); return;
    }
  }
  // 소리 지킴이: 끄라고 했는데 2초 넘게 소리가 나면 탭째로 음소거 · 조용해진 게 확인되면 풀어 줌(섬 효과음은 들리게)
  if(!S.ytSound && st.muted===false && Date.now()-yt.muteAt>2000){ ytIsle({isleYT:'cmd', action:'mute'}); ytTabMute(true); }
  else if(st.muted && !S.ytSound) ytTabMute(false);
  if(yt.api) return;                       // 플레이어 API 가 살아 있으면 나머지는 그쪽 정보로

  if(!yt.ready){ yt.ready=true; ytCmd('playVideo'); if(S.ytSound) ytTrySound(); }
  yt.time=st.time||0; yt.dur=st.duration||0;
  if(st.plCount){ yt.count=st.plCount; yt.idx=st.plIndex-1; }
  let changed=false;
  if(st.id && st.id!==yt.vid){ yt.vid=st.id; changed=true; }
  const title=st.title && st.title!=='YouTube' ? st.title : '';
  if(title && title!==yt.title){ yt.title=title; changed=true; }
  const s = st.paused ? 2 : (yt.time>0 ? 1 : 3);
  if(s!==yt.state) ytOnState(s);
  if(s===1 && !yt.shown && (yt.mode==='embed' || st.bg || yt.legacy)) ytLater(ytShow, 600);
  // 예전 도우미는 반복 기능이 없어서 끝나기 직전에 처음으로
  if(yt.legacy && ytLoopWanted() && yt.dur>3 && yt.time>=yt.dur-1.3 && Date.now()-yt.seekAt>3000){ yt.seekAt=Date.now(); ytCmd('seekTo',[0]); }
  if(st.paused && !yt.wantPause && !document.hidden && Date.now()-yt.kickAt>2000){ yt.kickAt=Date.now(); ytCmd('playVideo'); }
  if(yt.mode==='watch' && yt.src?.list && /\/watch/.test(st.url||'') && Date.now()-yt.homeAt>8000){
    let l=''; try{ l=new URL(st.url).searchParams.get('list')||''; }catch{}
    if(l!==yt.src.list){ yt.homeAt=Date.now(); yt.isle=false; yt.ready=false; yt.bgSent=false; yt.frame.src=ytWatchUrl(''); }
  }
  if(changed) ytChanged();
  ytSoundUi(); ytSavePos();
}

function ytOnState(s){
  const was=yt.state; yt.state=s;
  if(s===1){
    yt.errors=0;
    if(yt.resume){
      const r=yt.resume; yt.resume=null;
      if((!yt.vid || r.v===yt.vid) && r.t>3 && (!yt.dur || r.t<yt.dur-8)) ytCmd('seekTo',[r.t,true]);
    }
    if(yt.api && !yt.shown) ytLater(ytShow, 700);
  } else if(s===0 && yt.api){
    if(yt.src?.list){
      if(S.ytEnd==='repeat' && yt.idx>=0){ yt.hold={idx:yt.idx, vid:yt.vid, until:Date.now()+4000}; ytCmd('playVideoAt',[yt.idx]); }
      else {
        const v=yt.vid, last=yt.count && yt.idx>=yt.count-1;
        ytLater(()=>{ if(yt.state===0 && yt.vid===v) ytCmd(last?'playVideoAt':'nextVideo', last?[0]:[]); }, 2500);
      }
    } else { ytCmd('seekTo',[0,true]); ytCmd('playVideo'); }
  } else if(s===2 && was!==2){
    if(yt.wantPause || document.hidden) return;
    if(Date.now()-yt.unmuteAt<2500){       // 소리를 켜자마자 멈춤 = 크롬이 '한 번 눌러야 소리'로 막음
      yt.needGesture=true; ytCmd('mute'); ytCmd('playVideo'); ytSoundUi();
      ytToast('화면을 한 번 누르면 소리가 켜져요');
    } else if(yt.api) ytLater(()=>{ if(yt.state===2 && !yt.wantPause && !document.hidden) ytCmd('playVideo'); }, 400);
  }
}

const YT_ERR = {2:'링크가 이상해요', 5:'이 영상은 여기서 못 틀어요', 100:'없어졌거나 비공개인 영상이에요',
  101:'올린 사람이 다른 곳에서 못 틀게 막아 둔 영상이에요', 150:'올린 사람이 다른 곳에서 못 틀게 막아 둔 영상이에요',
  152:'유튜브 플레이어 오류(152)', 153:'유튜브가 플레이어 설정 오류(153)를 냈어요'};
function ytOnError(code){
  const msg=YT_ERR[code]||`유튜브 오류 ${code}`;
  yt.err=msg; ytDiag();
  if(yt.mode==='embed' && (code===101 || code===150)){ ytBlock(yt.key); ytToWatch('퍼가기가 막힌 영상이라', false, true); return; }
  if(yt.mode==='embed' && (code===152 || code===153)){ ytToWatch(`오류 ${code}`, true, true); return; }
  yt.errors++;
  if(yt.src?.list && yt.errors<=Math.max(3, yt.count||0)){ ytToast(msg+' → 다음 영상으로'); ytLater(()=>ytCmd('nextVideo'), 1200); }
  else ytToast(msg);
}

function ytShow(){ if(!yt.frame || yt.shown) return; yt.shown=true; body.classList.add('yt-on'); }

/* 소리 */
function ytTrySound(){
  if(!yt.frame) return;
  yt.needGesture=false;
  if(S.ytSound){
    ytTabMute(false);
    ytCmd('setVolume',[S.ytVol]); ytCmd('unMute'); yt.unmuteAt=Date.now();
  } else {
    ytCmd('mute');
    if(!yt.api && !yt.isle) ytTabMute(true);
  }
  ytSoundUi();
}
function ytSetSound(on){
  S.ytSound=on; save();
  const box=$('ytSound'); if(box) box.checked=on;
  ytTrySound();
  ytToast(on?'배경 소리 켬 · '+S.ytVol+'%':'배경 소리 끔');
}
function ytSoundUi(){
  const on=S.ytSound && !yt.needGesture;
  body.classList.toggle('yt-sound', on);
  body.classList.toggle('yt-wait', S.ytSound && yt.needGesture);
  const b=$('btnYtSound');
  const t = S.ytSound && yt.needGesture ? '화면을 한 번 누르면 소리가 켜져요' : on ? '소리 끄기 (M)' : '소리 켜기 (M)';
  b.title=t; b.setAttribute('aria-label', t); b.setAttribute('aria-pressed', String(on));
}
const ytKick=()=>{ if(yt.needGesture && S.ytSound) ytTrySound(); };
addEventListener('pointerdown', ytKick, true);
addEventListener('keydown', ytKick, true);

function ytNext(){ if(yt.src?.list){ yt.errors=0; yt.hold=null; ytCmd('nextVideo'); } }
function ytPrev(){ if(yt.src?.list){ yt.errors=0; yt.hold=null; ytCmd('previousVideo'); } }

function ytInfoText(){
  if(!yt.src) return '';
  const n = yt.src.list && yt.count ? ` · ${yt.idx+1}/${yt.count}` : '';
  return `유튜브 배경${n}${yt.title ? ' · '+yt.title : ' · 불러오는 중…'}`;
}
/* 상태 줄: 어디서 막혔는지 한눈에 */
function ytDiag(){
  const el=$('ytDiag'); if(!el) return;
  clearTimeout(ytDiag.t); ytDiag.t=setTimeout(()=>store.set('ytWallState', !yt.src ? '' : (yt.mode==='embed'?'퍼가기':'유튜브 화면')+' 방식으로 재생'+(yt.mode==='watch' && yt.why?` (${yt.why} 자동으로 바꿨어요)`:'')), 400);
  if(!yt.src){ el.textContent=''; return; }
  const ok=b=>b?'✓':'✕';
  el.textContent = `상태 · ${yt.mode==='embed'?'퍼가기':'유튜브 화면'} 방식 · 플레이어 연결 ${ok(yt.api)} · 섬 도우미 연결 ${ok(yt.isle)}`
    + (yt.legacy?' (예전 버전 — 확장 새로고침 필요)':'') + (yt.inject?` · 도우미 넣기 ${yt.inject}`:'') + (yt.tabMuted?' · 탭 음소거 중':'') + (yt.err?` · ${yt.err}`:'');
}
/* 압축만 풀어 덮어쓰고 chrome://extensions 에서 새로고침을 안 하면, 새 탭 화면만 새 버전이고
   유튜브 도우미 · 배경 규칙은 예전 버전 그대로 돈다 → 알아차리고 버튼 하나로 새로고침 */
async function ytStaleCheck(){
  if(!hasChrome || !chrome.runtime?.getManifest) return;
  try{
    const disk=(await (await fetch('manifest.json',{cache:'no-store'})).json()).version;
    const run=chrome.runtime.getManifest().version;
    if(disk && run && disk!==run) ytStaleBar(run, disk);
  }catch{}
}
function ytStaleBar(run, disk){
  if($('staleBar')) return;
  const bar=document.createElement('div'); bar.id='staleBar'; bar.className='glass'; bar.setAttribute('role','alert');
  const t=document.createElement('span');
  t.textContent = run ? `섬이 아직 예전 버전(${run})으로 돌고 있어요. 새로 넣은 ${disk} 를 쓰려면 새로고침이 필요해요.`
                      : '섬의 유튜브 도우미가 예전 버전이에요. 확장을 새로고침해야 유튜브 배경이 제대로 돼요.';
  const b=document.createElement('button'); b.textContent='지금 새로고침'; b.className='primary';
  b.onclick=()=>{ t.textContent='새로고침 중… 끝나면 새 탭을 다시 열어 주세요'; b.remove(); setTimeout(()=>chrome.runtime.reload(), 300); };
  bar.append(t,b); document.body.appendChild(bar);
}
let ytToastT;
function ytToast(text){
  const el=$('ytMsg'); el.textContent=text; el.classList.add('on');
  clearTimeout(ytToastT); ytToastT=setTimeout(()=>el.classList.remove('on'), 3600);
}
function ytSavePos(){
  if(!yt.vid || yt.state!==1 || Date.now()-yt.saveAt<5000) return;
  yt.saveAt=Date.now();
  store.set('ytWallPos', {key:yt.key, v:yt.vid, t:Math.floor(yt.time)});
}

async function ytSet(url){
  const src=parseYt(url);
  if(!src){ ytToast('유튜브 영상이나 플레이리스트 링크를 넣어 주세요'); return; }
  S.ytUrl=url; save(); $('ytUrl').value=url; yt.why='';
  await ytStart();
}
function ytOff(restore=true){
  S.ytUrl=''; save(); $('ytUrl').value='';
  ytStop(); ytTabMute(false); updateInfo(); drawWallPrev(); ytDiag();
  if(restore){ idb.get('wall').catch(()=>null).then(b=>setWallpaper(b||null)); }
}

/* 설정 화면에서 소리 · 음량을 바꾸면 새로고침 없이 바로 적용. 설정을 보는 동안은 잠깐 틀어서 들려 준다 */
let ytPrevT=0, ytPrevEnd=null;
function ytPreview(){
  if(!yt.frame || !document.hidden) return;
  const stop=()=>{ if(document.hidden) ytCmd('pauseVideo'); ytPrevEnd?.(); ytPrevEnd=null; };
  clearTimeout(ytPrevT); ytPrevT=setTimeout(stop, 4000);
  if(ytPrevEnd) return;
  navigator.locks.request('isle-yt-preview', {ifAvailable:true}, l=> l && new Promise(r=>{ ytPrevEnd=r; ytCmd('playVideo'); }));
}
if(hasChrome) chrome.storage.onChanged.addListener((ch, area)=>{
  const n=area==='local' && ch.newtabSettings?.newValue; if(!n) return;
  const snd='ytSound' in n && n.ytSound!==S.ytSound, vol='ytVol' in n && n.ytVol!==S.ytVol; if(!snd && !vol) return;
  if(vol) S.ytVol=n.ytVol; if(snd) S.ytSound=n.ytSound; fillPanel();
  if(snd) ytTrySound(); else ytCmd('setVolume',[S.ytVol]);
  if(S.ytSound) ytPreview();
});
document.addEventListener('visibilitychange', ()=>{
  if(!yt.frame) return;
  if(document.hidden){ yt.wantPause=true; ytCmd('pauseVideo'); }
  else { yt.wantPause=false; ytCmd('playVideo'); }
});

$('ytForm').addEventListener('submit', e=>{ e.preventDefault(); const v=$('ytUrl').value.trim(); if(v) ytSet(v); else ytOff(); });
$('btnYtOff').onclick = ()=> ytOff();
$('btnYtSound').onclick = ()=> ytSetSound(!S.ytSound);
$('btnYtNext').onclick = $('btnYtNext2').onclick = ytNext;
$('btnYtPrev').onclick = $('btnYtPrev2').onclick = ytPrev;
$('ytSound').addEventListener('change', ytTrySound);
$('ytVol').addEventListener('input', ()=>ytCmd('setVolume',[S.ytVol]));
$('ytEnd').addEventListener('change', ()=>ytBg({loop:ytLoopWanted()}));
$('fit').addEventListener('change', ()=>ytBg({fit:S.fit}));
$('ytMode').addEventListener('change', ()=>{ if(S.ytUrl){ store.del('ytWallMode2'); ytStart(); } });
document.addEventListener('keydown', e=>{
  if(!yt.frame || e.ctrlKey || e.metaKey || e.altKey) return;
  const a=document.activeElement;
  if(a && a!==body && a!==document.documentElement && a.tagName!=='BUTTON') return;
  const k=e.key.toLowerCase();
  if(!e.shiftKey && (k==='m'||k==='ㅡ')){ e.preventDefault(); ytSetSound(!S.ytSound); }
  else if(e.shiftKey && (k==='n'||k==='ㅜ')){ e.preventDefault(); ytNext(); }
  else if(e.shiftKey && (k==='p'||k==='ㅔ')){ e.preventDefault(); ytPrev(); }
});

/* ---------- 바로가기 목록 불러오기 (계정마다 한 번 골라 두면 그 계정에 계속) ---------- */
const SC_PRESETS = {
  b: [
    {name:'Google', url:'https://www.google.com'},
    {name:'유튜브', url:'https://www.youtube.com'},
    {name:'네이버', url:'https://www.naver.com'},
    {name:'Gmail', url:'https://mail.google.com'},
    {name:'치지직', url:'https://chzzk.naver.com'},
    {name:'X', url:'https://x.com'},
    {name:'ChatGPT', url:'https://chatgpt.com'},
    {name:'Claude', url:'https://claude.ai'}
  ],
  a: [
    {name:'Gmail', url:'https://mail.google.com'},
    {name:'Google 드라이브', url:'https://drive.google.com'},
    {name:'Google 문서', url:'https://docs.google.com'},
    {name:'Notion', url:'https://www.notion.so'},
    {name:'GitHub', url:'https://github.com'},
    {name:'파파고', url:'https://papago.naver.com'},
    {name:'ChatGPT', url:'https://chatgpt.com'},
    {name:'Gemini', url:'https://gemini.google.com'},
    {name:'Claude', url:'https://claude.ai'}
  ]
};
document.querySelectorAll('[data-preset]').forEach(b=> b.onclick = ()=>{
  const list = SC_PRESETS[b.dataset.preset]; if(!list) return;
  S.shortcuts = structuredClone(list); refresh();
  clearTimeout(saveT); store.set('newtabSettings', S);   // 바로 저장
  const info = $('importInfo'); info.textContent = '바꿨어요 · 아래에서 하나씩 고칠 수도 있어요'; setTimeout(()=>{ info.textContent=''; }, 5000);
});

/* ---------- 시작 ---------- */
(async ()=>{
  const saved = await store.get('newtabSettings');
  if(saved) S = Object.assign(structuredClone(DEFAULTS), saved);
  // 0.41 — 바로가기 목록을 한 번 되돌리고, 그동안 생긴 값들 정리
  // 0.45.1 — 0.45.0 에서 비워진 바로가기를 원래 목록으로 되돌려요 (직접 넣은 게 있으면 그대로 둬요)
  if(S.scV !== 5){
    if(!Array.isArray(S.shortcuts) || !S.shortcuts.length) S.shortcuts = structuredClone(DEFAULTS.shortcuts);
    for(const k of ['manualShortcuts','autoTop','scNames','chromeLinks','chromeProfile']) delete S[k];
    S.scV = 5; save();
    if(hasChrome) chrome.storage.local.remove(['seomProfileToken','seomProbe']).catch(()=>{});
  }
  if(S.noScV !== 1){ S.shortcuts = []; S.noScV = 1; save(); }
  if(S.shellV !== 1){ S.hero = true; S.topbar = true; S.sideMode = 'auto'; S.scWhere = 'side'; S.shellV = 1; save(); }
  apply(); fillPanel(); renderDock(); renderEditor();
  tick(); setInterval(() => { if (!document.hidden) tick(); }, 1000); document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  let blob = await idb.get('wall').catch(()=>null);
  if(!blob){                              // 이전 버전(dataURL 저장) 자동 이전
    const old = await store.get('wallpaper');
    if(old){ blob = await (await fetch(old)).blob(); await idb.set('wall', blob); await store.del('wallpaper'); }
  }
  setWallpaper(blob);
  ytStaleCheck();
  $('ytUrl').value = S.ytUrl || '';
  if(S.ytUrl) ytStart();
})();
