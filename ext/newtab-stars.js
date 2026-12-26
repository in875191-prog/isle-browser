'use strict';

(() => {
  const cv = document.getElementById('stars');
  if (!cv) return;
  const g = cv.getContext('2d', { alpha: true, desynchronized: true });
  const still = false;
  const FPS_MS = 1000 / 15;
  // rAF는 화면이 60번 깨어나 CPU를 먹는다 → 별은 15fps면 충분하니 타이머로 필요할 때만 깨운다
  const req = f => setTimeout(() => f(performance.now()), FPS_MS - 4);
  let W = 0, H = 0, dpr = 1, small = [], big = [], shoot = null, nextShoot = 0, raf = 0, last = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const TINTS = [ '255,255,255', '255,255,255', '200,220,255', '255,214,240', '214,200,255', '255,240,200' ];
  const sprites = new Map();

  // 큰 별의 빛무리·십자 반짝임을 색마다 한 번만 그려 두고 매 프레임 복사만 해요
  function sprite(c) {
    let s = sprites.get(c);
    if (s) return s;
    const R = 2 * 6, S = Math.ceil((R * 2 + 4) * dpr);
    s = document.createElement('canvas');
    s.width = s.height = S;
    const x = s.getContext('2d');
    x.scale(dpr, dpr);
    const m = S / dpr / 2;
    const glow = x.createRadialGradient(m, m, 0, m, m, R);
    glow.addColorStop(0, `rgba(${c},.35)`);
    glow.addColorStop(1, `rgba(${c},0)`);
    x.fillStyle = glow;
    x.beginPath();
    x.arc(m, m, R, 0, 6.283);
    x.fill();
    x.globalAlpha = .55;
    x.strokeStyle = `rgba(${c},1)`;
    x.lineWidth = .6;
    x.beginPath();
    x.moveTo(m - 8, m);
    x.lineTo(m + 8, m);
    x.moveTo(m, m - 8);
    x.lineTo(m, m + 8);
    x.stroke();
    s.half = S / dpr / 2;
    sprites.set(c, s);
    return s;
  }

  function size() {
    // 별은 작은 점이라 1배로 그려도 똑같이 보여요 (레티나에서 2배로 그리면 캔버스만 4배 · 약 20MB)
    dpr = 1;
    W = innerWidth;
    H = innerHeight;
    cv.width = W * dpr;
    cv.height = H * dpr;
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    sprites.clear();
    const n = Math.round(W * H / 4200);
    small = [];
    big = [];
    for (let i = 0; i < n; i++) {
      const isBig = Math.random() < .06;
      const s = {
        x: Math.random() * W,
        y: Math.random() * H,
        r: isBig ? rnd(1.2, 2) : rnd(.3, 1.1),
        a: rnd(.35, 1),
        sp: rnd(.4, 1.6),
        ph: Math.random() * 6.28,
        c: TINTS[Math.floor(Math.random() * TINTS.length)],
        dx: rnd(-.24, .24)
      };
      (isBig ? big : small).push(s);
    }
    // 같은 색끼리 모아 두면 fillStyle을 덜 바꿔요
    small.sort((a, b) => a.c < b.c ? -1 : a.c > b.c ? 1 : 0);
  }

  function paused() {
    return document.hidden || document.body.classList.contains('idle') || document.body.classList.contains('has-wall') || document.body.classList.contains('eco') || document.documentElement.classList.contains('lite') || document.documentElement.classList.contains('no-bg') || document.body.classList.contains('mu-open');
  }

  let once = false;
  const eco = () => document.body.classList.contains('eco') || document.body.classList.contains('mu-open');
  function frame(t) {
    raf = 0;
    if (paused() && !once) return;
    const single = once;
    once = false;
    if (!still && last && t - last < FPS_MS - 2) {
      raf = req(frame);
      return;
    }
    const dt = last ? Math.min(100, t - last) / 16.67 : 1;
    last = t;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const k = t / 1e3;
    let color = '';
    for (const s of small) {
      if (!still) {
        s.x += s.dx * dt / 60;
        if (s.x < -2) s.x = W + 2; else if (s.x > W + 2) s.x = -2;
      }
      g.globalAlpha = s.a * (still ? 1 : .55 + .45 * Math.sin(k * s.sp + s.ph));
      if (s.c !== color) {
        color = s.c;
        g.fillStyle = `rgb(${color})`;
      }
      const d = s.r * 2;
      if (s.r < .75) g.fillRect(s.x - s.r, s.y - s.r, d, d); else {
        g.beginPath();
        g.arc(s.x, s.y, s.r, 0, 6.283);
        g.fill();
      }
    }
    for (const s of big) {
      if (!still) {
        s.x += s.dx * dt / 60;
        if (s.x < -2) s.x = W + 2; else if (s.x > W + 2) s.x = -2;
      }
      const a = s.a * (still ? 1 : .55 + .45 * Math.sin(k * s.sp + s.ph));
      const sp = sprite(s.c);
      const sc = s.r / 2;
      g.globalAlpha = a;
      g.drawImage(sp, s.x - sp.half * sc, s.y - sp.half * sc, sp.half * 2 * sc, sp.half * 2 * sc);
      g.fillStyle = `rgb(${s.c})`;
      g.beginPath();
      g.arc(s.x, s.y, s.r, 0, 6.283);
      g.fill();
    }
    if (!still) {
      if (!shoot && t > nextShoot) {
        shoot = {
          x: rnd(W * .2, W * .95),
          y: rnd(-20, H * .35),
          vx: -rnd(7, 11),
          vy: rnd(3, 5),
          life: 0
        };
        nextShoot = t + rnd(7e3, 15e3);
      }
      if (shoot) {
        shoot.life += dt;
        shoot.x += shoot.vx * dt;
        shoot.y += shoot.vy * dt;
        const fade = Math.max(0, 1 - shoot.life / 70);
        const tail = g.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * 14, shoot.y - shoot.vy * 14);
        tail.addColorStop(0, `rgba(255,255,255,${.9 * fade})`);
        tail.addColorStop(1, 'rgba(180,200,255,0)');
        g.globalAlpha = 1;
        g.strokeStyle = tail;
        g.lineWidth = 1.6;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(shoot.x, shoot.y);
        g.lineTo(shoot.x - shoot.vx * 14, shoot.y - shoot.vy * 14);
        g.stroke();
        if (fade <= 0 || shoot.x < -200 || shoot.y > H + 200) shoot = null;
      }
    }
    g.globalAlpha = 1;
    if (!still && !single && !eco()) raf = req(frame);
  }

  // 배경 사진 · 영상을 쓰거나, 탭을 뒤에 30초 넘게 두면 캔버스 메모리를 비워요. 다시 보이면 새로 그려요.
  let freed = false, freeT = 0;
  const free = () => {
    if (freed) return;
    freed = true;
    clearTimeout(raf);
    raf = 0;
    cv.width = cv.height = 0;
    small = [];
    big = [];
    sprites.clear();
    stillDrawn = false;
  };
  const go = () => {
    clearTimeout(freeT);
    if (document.body.classList.contains('has-wall')) return free();
    if (document.hidden) {
      freeT = setTimeout(free, 3e4);
      return;
    }
    if (freed) {
      freed = false;
      size();
    }
    if (!raf && !paused()) {
      last = 0;
      raf = req(frame);
    } else if (!raf && eco() && !stillDrawn) {
      // 절약 모드: 움직이지 않는 별 그림 한 장만 그려요
      stillDrawn = true;
      once = true;
      last = 0;
      raf = req(frame);
    }
    if (!eco()) stillDrawn = false;
  };
  let stillDrawn = false;
  // 20초 동안 아무것도 하지 않거나 다른 창을 보고 있으면 별과 하늘을 그 자리에 멈춰 둔다 (CPU · 배터리)
  let idleT = 0;
  const rest = () => document.body.classList.add('idle');
  const stir = () => {
    clearTimeout(idleT);
    idleT = setTimeout(rest, 2e4);
    if (document.body.classList.contains('idle') && document.hasFocus()) document.body.classList.remove('idle');
  };
  for (const k of [ 'pointermove', 'pointerdown', 'keydown', 'wheel', 'focus' ]) addEventListener(k, stir, { passive: true });
  addEventListener('blur', rest);
  stir();
  let rz = 0;
  size();
  go();
  addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      if (freed) return go();
      size();
      stillDrawn = false;
      go();
    }, 120);
  });
  document.addEventListener('visibilitychange', go);
  new MutationObserver(go).observe(document.body, {
    attributes: true,
    attributeFilter: [ 'class' ]
  });
  nextShoot = performance.now() + 2500;
})();
