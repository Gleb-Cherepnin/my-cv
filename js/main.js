(async () => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
  const RED = '#e5391f', CREAM = '#fff3dc', INK = '#15110f', GOLD = '#f2a93b', BLUE = '#0f5fa8', GREEN = '#9fd8c3', PINK = '#f4b8ae', WINE = '#5c1020', SHOT = '#2b140a';

  // One row per scene: ground, text colour, three dot colours, hold length in screens, a short lick (MIDI notes)
  const SCENES = [
    { bg: RED, ink: CREAM, dots: [INK, INK, INK], hold: .35, lick: [71, 74, 76], kind: 'stretch' },
    { bg: INK, ink: CREAM, dots: [CREAM, RED, CREAM], hold: .5, lick: [64, 67, 69], kind: 'fit', sway: .32 },
    { bg: GOLD, ink: INK, dots: ['#b81fa6', INK, '#d8d2da'], hold: .5, lick: [69, 71, 74], kind: 'fit', sway: .6 },
    { bg: CREAM, ink: INK, dots: ['#c79a6b', INK, INK], hold: 2.6, lick: [67, 69, 71], kind: 'stretch' },
    { bg: SHOT, ink: CREAM, dots: ['#c8823a', CREAM, '#8a4a1c'], hold: .6, lick: [71, 69, 67], kind: 'fit', sway: .3, grow: .9 },
    { bg: BLUE, ink: CREAM, dots: [CREAM, GOLD, CREAM], hold: .9, lick: [69, 71, 74], kind: 'fit', grow: .86 },
    { bg: GREEN, ink: INK, dots: [INK, RED, INK], hold: .7, lick: [74, 71, 69], kind: 'fit' },
    { bg: INK, ink: CREAM, dots: [CREAM, RED, GOLD], hold: 3.3, lick: [76, 74, 71], kind: 'tunnel' },
    { bg: PINK, ink: INK, dots: [INK, RED, INK], hold: .4, lick: [71, 74, 76], kind: 'fit', grow: .92, sway: .3 },
    { bg: GOLD, ink: INK, dots: [INK, RED, INK], hold: .4, lick: [74, 76, 79], kind: 'fit', grow: .92, sway: .3 },
    { bg: WINE, ink: CREAM, dots: [GOLD, CREAM, GOLD], hold: .5, lick: [79, 76, 74], kind: 'stretch' },
    { bg: RED, ink: CREAM, dots: [INK, INK, INK], hold: .3, lick: [71, 74, 76], kind: 'stretch' },
    { bg: '#4a1463', ink: CREAM, dots: ['#e9e4ec', INK, INK], hold: .1, lick: [74, 76], kind: 'stretch' }
  ];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const els = $$('.scene');
  let total = 0;
  SCENES.forEach((s, i) => {
    Object.assign(s, { i, id: els[i].id, el: els[i], fx: els[i].dataset.fx, cols: s.dots.flatMap(rgb), start: total, end: total + s.hold, anchor: $('.anchor', els[i]) });
    total = s.end + 1;
  });
  total -= 1;
  const by = id => SCENES.find(s => s.id === id), P = by('projects'), C = by('coffee'), cards = $$('.card');
  const cardAt = j => P.start + .15 + j; // scroll position where project j is in front

  /* ---------- language, and headings cut into letters ---------- */
  const EN = { ...window.EN };
  $$('[data-i]').forEach(e => EN[e.dataset.i] ??= e.textContent);
  let words = EN;
  const neck = $('#neck'), run = Object.assign(document.createElement('div'), { className: 'run' });
  neck.append(run);
  const frets = SCENES.map((s, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.append(document.createElement('span'));
    b.onclick = () => go(s === P ? cardAt(0) : s.start + (i ? .05 : 0)); neck.append(b); return b;
  });
  function split(el) {
    const txt = el.textContent; el.textContent = '';
    const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = txt; el.append(sr);
    const vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true'); el.append(vis);
    txt.split(' ').forEach((w, n) => {
      if (n) vis.append(' ');
      const s = document.createElement('span'); s.className = 'w';
      for (const ch of w) { const i = document.createElement('i'); i.textContent = ch; s.append(i); }
      vis.append(s);
    });
  }
  function setLang(l) {
    words = l === 'ru' ? { ...EN, ...window.RU } : EN;
    root.lang = l;
    $$('[data-i]').forEach(e => { e.textContent = words[e.dataset.i]; });
    $$('[data-l]').forEach(split);
    SCENES.forEach(s => { s.letters = $$('.w i', s.el); s.blocks = $$('[data-b]', s.el); });
    frets.forEach((b, i) => { b.firstChild.textContent = words.nav[i]; b.setAttribute('aria-label', words.nav[i]); });
    $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
    Game.words(words); Fretboard.words(words);
    $('#brew').setAttribute('aria-label', words.brew);
    try { localStorage.lang = l; } catch { }
    dirty = true;
  }
  let dirty = true, saved; try { saved = localStorage.lang; } catch { }
  $$('[data-lang]').forEach(b => b.onclick = () => { setLang(b.dataset.lang); layout(); });

  /* ---------- how headings come and go: e enters 0..1, x leaves 0..1 ---------- */
  const FX = {
    fly(i, n, e, x) { // out of the depth, then past your head
      const m = i - (n - 1) / 2, r = Math.sin(i * 12.9) , q = 1 - e;
      return `perspective(900px) translate3d(${m * x * 90 - m * q * 30}px,${r * (q * 160 + x * 260)}px,${-1900 * q + 760 * x * x}px) rotate(${r * (q * 70 + x * 50)}deg)`;
    },
    pluck(i, n, e, x) { // swings like a plucked string
      const w = Math.sin((i + 1) / (n + 1) * Math.PI), q = 1 - e;
      return `translateY(${Math.cos(e * 11) * q * 210 * w + q * 46 - x * 420 * (.4 + w)}px) scaleY(${1 + q * 1.3 * w + x * 1.6})`;
    },
    flip(i, n, e, x) { return `perspective(700px) translateY(${(1 - e) * 70 - x * 90}px) rotateX(${(1 - e) * -108 + x * 108}deg)`; }
  };
  function pose(s, e, x) {
    const n = s.letters.length;
    s.letters.forEach((l, i) => {
      const d = i / Math.max(1, n - 1) * .45, a = 1 - Math.pow(1 - clamp((e - d) / .55), 3), b = clamp((x - d * .6) / .73);
      const wob = s.i === 0 && e === 1 ? Math.sin(time * 42 + i) * buzz * 26 : 0;
      l.style.transform = calm && (a < 1 || b > 0 || wob) ? FX[s.fx](i, n, a, b) + (wob ? ` translateY(${wob}px)` : '') : 'none';
      l.style.opacity = clamp(a * 2.2) * clamp((1 - b) * 1.8);
    });
    s.blocks.forEach((b, i) => {
      const a = smooth((e - .3 - i / s.blocks.length * .3) / .4), o = smooth(x * 2 - i * .1);
      b.style.transform = calm && (a < 1 || o > 0) ? `translate3d(0,${(1 - a) * 70 - o * 90}px,0)` : 'none';
      b.style.opacity = a * (1 - o);
    });
  }

  /* ---------- size and placement ---------- */
  const small = innerWidth < 800, N = small ? 36000 : 78000;
  try { await Promise.race([document.fonts.load('40px "Dela Gothic One"', '2026'), new Promise(r => setTimeout(r, 2500))]); } catch { }
  const shapes = window.Shapes(N), stage = window.Stage($('#strings'), N, shapes);
  const paint = $('#paint'), pc = paint.getContext('2d');
  const WORLD = 2 * 5 * Math.tan(25 * Math.PI / 180); // height of the view at z = 0
  let bench, W, H, dpr = Math.min(devicePixelRatio || 1, 2), unit;
  function layout() {
    W = innerWidth; H = innerHeight; unit = WORLD / H;
    paint.width = W * dpr; paint.height = H * dpr;
    stage?.size(W, H, dpr);
    $('#track').style.height = (total + 1) * H + 'px';
    for (const s of SCENES) {
      s.rot = [0, 0]; s.tun = s.kind === 'tunnel'; s.sz = dpr * clamp(H / 900, .72, 1.5);
      if (s.tun) { s.off = [0, 0, 0]; s.scl = [1, 1, 1]; continue; }
      let x = 0, y = 0, e = s.anchor;
      const w = e.offsetWidth, h = e.offsetHeight;
      while (e && e !== s.el) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      s.cx = x + w / 2; s.cy = y + h / 2;
      s.off = [(s.cx - W / 2) * unit, (H / 2 - s.cy) * unit, 0];
      if (s.kind === 'stretch') s.scl = [w / 2 * unit, h / 2 * unit, 1];
      else {
        const text = s.id === 'education' || s.id === 'college';
        s.r = (text ? Math.min(w / 2, h / 2 / .36) : Math.min(w, h) / 2) * (s.grow || 1);
        s.scl = Array(3).fill(s.r * unit);
        if (s.i === 1) s.sz = s.r * 2 / 160 * dpr * 1.12; // halftone dots touch at full light
        else s.sz *= clamp(s.r / 330, .62, 1.5);
      }
    }
    C.sz0 = C.sz; Fretboard.place();
    const m = $('.machine');
    bench = { w: m.offsetWidth, x: m.offsetLeft, y: m.offsetTop };
    for (let e = m.offsetParent; e && e !== C.el; e = e.offsetParent) { bench.x += e.offsetLeft; bench.y += e.offsetTop; }
    dirty = true;
  }

  /* ---------- the ground is painted by six strokes ---------- */
  function ground(a, b, t) {
    const w = paint.width, h = paint.height;
    pc.fillStyle = a.bg; pc.fillRect(0, 0, w, h);
    if (t <= 0) return;
    pc.fillStyle = b.bg;
    if (t >= 1 || a === C) return pc.fillRect(0, 0, w, h); // out of the cup we are already inside the coffee
    if (!calm) { pc.globalAlpha = t; pc.fillRect(0, 0, w, h); pc.globalAlpha = 1; return; }
    const up = b.i % 3 === 2, L = up ? h : w, B = (up ? w : h) / 6;
    for (let s = 0; s < 6; s++) {
      const k = smooth(t * 1.7 - s * .12), bulge = Math.sin(k * Math.PI) * L * .2, x = k * (L + 2);
      const back = (s + b.i) % 2, p = (u, v) => { const q = back ? L - u : u; return up ? [v, q] : [q, v]; };
      const y0 = s * B - .6, y1 = (s + 1) * B + .6;
      pc.beginPath(); pc.moveTo(...p(0, y0)); pc.lineTo(...p(x, y0));
      pc.quadraticCurveTo(...p(x + bulge, (y0 + y1) / 2), ...p(x, y1)); pc.lineTo(...p(0, y1)); pc.fill();
    }
  }

  /* ---------- scrolling ---------- */
  let auto = null, target = 0, pos = 0, vel = 0, dir = 1, lastMove = 0, touching = false, snapped = true;
  const read = () => clamp(scrollY / (root.scrollHeight - innerHeight) * total, 0, total);
  const go = p => { snapped = true; auto = null; scrollTo({ top: p / total * (root.scrollHeight - innerHeight), behavior: calm ? 'smooth' : 'auto' }); };
  const stops = SCENES.flatMap((s, i) => s === P ? cards.map((_, j) => cardAt(j)) : [i ? s.start + .05 : 0]);
  addEventListener('scroll', () => { const t = read(); if (t !== target) dir = Math.sign(t - target); target = t; lastMove = performance.now(); }, { passive: true });
  for (const ev of ['wheel', 'touchmove']) addEventListener(ev, () => { snapped = false; auto = null; }, { passive: true });
  addEventListener('touchstart', () => touching = true, { passive: true });
  for (const ev of ['touchend', 'touchcancel']) addEventListener(ev, () => { touching = false; lastMove = performance.now(); }, { passive: true });
  // The button only drives the same timeline you can scroll by hand.
  const SERVED = C.end + 1.05;
  function brew() {
    if (!calm) return go(SERVED);
    if (auto) return;
    snapped = true;
    auto = { from: target, t: 0, len: 1.2 + 6.3 * (SERVED - target) / (SERVED - C.start) };
  }
  function pour(dt) {
    if (!auto) return;
    auto.t += dt / auto.len;
    const p = auto.from + (SERVED - auto.from) * clamp(auto.t);
    if (auto.t >= 1) auto = null;
    scrollTo(0, p / total * (root.scrollHeight - innerHeight));
  }
  $('#brew').onclick = () => { Sound.pluck(5, .5); brew(); };
  // Nobody should be left standing halfway between two scenes.
  function settle(now) {
    if (snapped || touching || now - lastMove < 170) return;
    snapped = true;
    const s = SCENES.findLast(s => s.start <= target + 1e-4);
    if (s === P && target < s.end) {
      const q = target - cardAt(0), f = q - Math.floor(q);
      if (q > 0 && q < 3 && f > .04 && f < .96) go(cardAt(Math.floor(q) + (dir > 0 ? f > .2 : f > .8)));
      return;
    }
    if (s === C && target < s.end) { // past the middle the cup pulls you in
      if (target > s.start + s.hold * .52) dir > 0 ? brew() : go(s.start + .05);
      return;
    }
    if (target <= s.end + .002 || !SCENES[s.i + 1]) return;
    const t = target - s.end, next = dir > 0 ? t > .15 : t > .85, n = SCENES[s.i + 1];
    go(next ? (n === P ? cardAt(0) : n.start + .05) : s === P ? cardAt(3) : s === C ? s.start + .05 : Math.max(s.start, s.end - .05));
  }
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.type === 'range' && e.key.startsWith('Arrow')) return;
    if (cur.id === 'solo' && Fretboard.key(e)) return;
    if (e.key >= '1' && e.key <= '6') return pluck(+e.key - 1, .9);
    const onControl = e.target.closest?.('button,a,pre');
    const d = ['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key) || (e.key === ' ' && !onControl && !e.shiftKey) ? 1
      : ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key) || (e.key === ' ' && !onControl) ? -1 : 0;
    if (!d || e.target.id === 'src') return;
    e.preventDefault();
    const n = d > 0 ? stops.find(s => s > target + .06) : stops.findLast(s => s < target - .06);
    if (d > 0 && !auto && target >= C.start - .01 && target < C.end) return brew();
    if (n !== undefined) go(n);
  });
  $('.brand').onclick = e => { e.preventDefault(); go(0); };

  /* ---------- strings under your hand ---------- */
  const amp = new Float32Array(6); let buzz = 0, cur = SCENES[0], held = true;
  function pluck(i, v = .6) { amp[i] = Math.min(.2, amp[i] + .05 + v * .13); Sound.pluck(i, v); }
  const mouse = { x: -9, y: -9, px: null, py: null, tx: 0, ty: 0, f: 0 };
  function hand(x, y) {
    if (mouse.px !== null && cur.i === 0 && held) {
      const ny = (v => 1 - v / H * 2), nx = (v => v / W * 2 - 1);
      for (let s = 0; s < 6; s++) {
        const a = ny(mouse.py) - shapes.heroY(s, nx(mouse.px)), b = ny(y) - shapes.heroY(s, nx(x));
        if (a * b < 0) pluck(s, clamp(Math.hypot(x - mouse.px, y - mouse.py) / 90, .25, 1));
      }
    }
    mouse.px = x; mouse.py = y;
    mouse.x = (x - W / 2) * unit; mouse.y = (H / 2 - y) * unit;
    mouse.tx = x / W * 2 - 1; mouse.ty = y / H * 2 - 1; mouse.f = 1;
  }
  const pick = $('#pick');
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    root.classList.toggle('picking', !e.target.closest('button,a'));
    pick.style.transform = `translate(${e.clientX}px,${e.clientY}px) rotate(${clamp((e.movementY || 0) * 2, -40, 40)}deg)`;
    hand(e.clientX, e.clientY);
  });
  addEventListener('touchmove', e => hand(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  addEventListener('touchend', () => { mouse.px = null; mouse.f = 0; mouse.x = -9; }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.px = null; mouse.f = 0; root.classList.remove('picking'); });
  $$('.list a').forEach((a, i) => { for (const ev of ['pointerenter', 'focus']) a.addEventListener(ev, () => pluck(i, .8)); });
  Fretboard.hit = s => { amp[s] = .03; };
  Fretboard.wake = () => { if (!Sound.on) { Sound.toggle(); $('#sound').setAttribute('aria-pressed', true); } }; // touching the neck is asking for sound
  $('#sound').onclick = e => {
    const on = Sound.toggle(); e.currentTarget.setAttribute('aria-pressed', on);
    if (on) { Sound.lick(cur.lick); amp.fill(.12); }
  };

  /* ---------- skills ride on the sphere ---------- */
  const skills = $$('#orbit li').map((el, i, all) => {
    const y = 1 - (i + .5) / all.length * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    return { el, p: [r * Math.cos(a), y, r * Math.sin(a)] };
  });
  function orbit(s, show) {
    const [yaw, pit] = s.rot, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit), R = s.scl[0] * 1.04;
    for (const { el, p: [x, y, z] } of skills) {
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      const per = 5 / (5 - z2 * R), X = ((s.off[0] + x1 * R) * per - s.off[0]) / unit, Y = -((s.off[1] + y2 * R) * per - s.off[1]) / unit;
      const half = el.offsetWidth * .5, lim = W / 2 - 8 - half * .9, k = (z2 + 1) / 2;
      el.style.transform = `translate(${clamp(X, -lim, lim)}px,${Y}px) translate(-50%,-50%) scale(${(.5 + .62 * k) * (.3 + .7 * show)})`;
      el.style.opacity = (.28 + .72 * k) * show; el.style.zIndex = k * 100 | 0;
    }
  }

  function fly(q, show) { // q: which project is in front, fractional while moving
    cards.forEach((c, j) => {
      const d = q - j, f = Math.floor(d), e = f + smooth(smooth(d - f)), side = j % 2 ? 1 : -1;
      const z = e < 0 ? e * 1700 : e * 1150, vis = e > -2.2 && e < .85;
      c.style.visibility = vis ? '' : 'hidden';
      if (!vis) return;
      c.style.transform = calm ? `translate3d(${side * (e < 0 ? -e * 520 : e * 300)}px,-50%,${z}px) rotateY(${side * e * 34 + mouse.sx * 5}deg) rotateX(${-mouse.sy * 4}deg) rotateZ(${side * e * 9}deg)` : 'translateY(-50%)';
      c.style.opacity = (calm ? clamp(1.25 + e * .55) * clamp((.85 - e) * 2.4) : +(Math.abs(e) < .5)) * show;
      c.style.zIndex = 10 - j; c.style.pointerEvents = Math.abs(e) < .3 ? '' : 'none';
      $('div', c).style.opacity = clamp(1 - Math.abs(e) * 2.2);
    });
  }

  /* ---------- espresso: k is the brew, t is the way out of the cup ---------- */
  const machine = $('.machine'), dive = $('.dive'), flow = $('#flow'), level = $('#level'), needle = $('#needle');
  let brewed = 0;
  function espresso(k, t, e) {
    const w = bench.w, h = w * .7, cx = bench.x + w * .6, cy = bench.y + h * .71;
    const z = smooth((k - .48) / .4), sc = 1 + z * z * 4, d = clamp((k - .7) / .3);
    const tx = (W / 2 - cx) * z, ty = (H / 2 - cy) * z + (1 - smooth(e)) * H;
    brewed = d;
    C.sz = C.sz0 * (1 - d); // no steam once we are in the cup
    machine.style.transform = `translate(${tx}px,${ty}px) scale(${sc})`;
    machine.style.visibility = d > .9 || t > 0 ? 'hidden' : '';
    machine.classList.toggle('busy', k > .04);
    needle.setAttribute('transform', `rotate(${-120 + 165 * smooth((k - .05) / .12) + (k > .17 ? Math.sin(time * 23) * 2 * calm : 0)})`);
    const fall = clamp((k - .13) / .06), fill = clamp((k - .18) / .5);
    flow.style.transform = `translateX(${Math.sin(time * 19) * .8 * calm}px) scaleY(${fall * fall})`;
    level.style.transform = `translateY(${(1 - fill) * 30}px) scale(${.72 + .28 * fill})`;
    // the camera tips over the rim: a flat ellipse opens into a circle and swallows the screen
    const w0 = w * .128 * sc, full = Math.hypot(W, H) / .56, size = w0 * Math.pow(Math.max(1, full / w0), Math.pow(d, 1.5));
    dive.style.visibility = d > 0 ? '' : 'hidden';
    dive.style.width = dive.style.height = size + 'px';
    dive.style.transform = `translate(${cx + tx - size / 2}px,${cy + ty - size / 2}px) scaleY(${.25 + .75 * smooth(d * 1.5)})`;
    dive.style.opacity = clamp(d * 7) * (1 - smooth((t - .1) / .35));
    Sound.brew(auto && k > .05 && k < .97 ? .5 + .5 * clamp((k - .05) * 8) : 0);
  }

  /* ---------- the loop ---------- */
  let time = 0, prev = performance.now(), intro = calm ? 0 : 1, strummed = 0, slow = 0, frames = 0, key = '', hud = '';
  mouse.sx = mouse.sy = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - prev) / 1000), raw = now - prev; prev = now; time += dt;
    settle(now); pour(dt);
    const before = pos;
    pos += (target - pos) * (calm ? 1 - Math.exp(-dt * 6.5) : 1);
    if (Math.abs(target - pos) < 1e-4) pos = target;
    vel += ((pos - before) / Math.max(dt, .004) - vel) * .15;
    intro = Math.min(1, intro + dt / 2.1);
    mouse.sx += (mouse.tx - mouse.sx) * .06; mouse.sy += (mouse.ty - mouse.sy) * .06;

    const s = SCENES.findLast(s => s.start <= pos) || SCENES[0], t = clamp(pos - s.end, 0, 1), n = SCENES[s.i + 1];
    held = t === 0 || !n;
    const near = !held && t > .5 ? n : s;
    if (near !== cur || dirty) {
      if (near !== cur) { cur = near; if (Math.abs(vel) < 9) Sound.lick(cur.lick); for (let i = 0; i < 6; i++) amp[i] = Math.max(amp[i], .07); }
      root.classList.toggle('at-hero', cur.i === 0);
      $('meta[name=theme-color]').content = cur.bg;
      frets.forEach((b, i) => i === cur.i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
      $('#strings').classList.toggle('front', cur.i === 0 || cur.id === 'solo');
    }

    const ink = s === C && cur === C && brewed > .62 ? CREAM : cur.ink; // the controls stay readable inside the cup
    if (ink !== hud) root.style.setProperty('--hud', hud = ink);

    buzz = 0;
    for (let i = 0; i < 6; i++) { amp[i] *= Math.exp(-dt * 1.9); if (amp[i] < .0008) amp[i] = 0; buzz = Math.max(buzz, amp[i] * calm); }
    const shake = amp.map(a => calm * (a + Math.min(.05, Math.abs(vel) * .02)));

    for (const c of SCENES) {
      const on = c === s || (!held && c === n);
      c.el.classList.toggle('on', on);
      if (!on) continue;
      if (c.sway) c.rot = [calm * (Math.sin(time * .55) * c.sway * .6 + mouse.sx * c.sway), calm * (mouse.sy * .18)];
      if (c.id === 'skills') c.rot = [calm * time * .16 + pos * 1.5 + mouse.sx * .9, .32 + mouse.sy * .5];
      if (c.id === 'crema') c.rot[1] = -.42 * calm + mouse.sy * .2;
      const e = c === s ? (c.i === 0 ? intro : 1) : clamp((t - .42) / .58), b = c === C ? (c === s ? clamp((pos - C.start) / C.hold) : 0) : 0,
        x = c === C && b > .42 ? clamp((b - .42) / .16) : c === s && !held ? clamp(t / .5) : 0;
      const k = [c.i, e, x, c.i === 0 && buzz ? time : 0].join();
      if (k !== c.key || dirty) { pose(c, e, x); c.key = k; }
      if (c === C) espresso(b, c === s ? t : 0, e);
      if (c.id === 'skills') orbit(c, e === 1 ? 1 - smooth(x * 1.4) : smooth((e - .2) / .7));
      if (c === P) fly(pos - cardAt(0), Math.min(1, e * 2) * (1 - smooth(x * 1.3)));
      c.el.style.pointerEvents = held ? '' : 'none';
    }

    const gk = held ? s.i + '' : s.i + ':' + t.toFixed(4);
    if (gk !== key || dirty) { ground(s, n || s, held ? 0 : t); key = gk; }
    run.style.transform = `scaleX(${((held ? s.i + clamp((pos - s.start) / s.hold) * .5 : s.i + .5 + t * .5) + .02) / SCENES.length})`;

    stage?.draw({
      A: intro < 1 && s.i === 0 && held ? { ...SCENES[0], i: -1 } : s, B: held || !n ? s : n,
      t: held ? (s.i === 0 && intro < 1 ? intro : 0) : t,
      time, asp: W / H, flow: pos * 7 + time * .5 * calm, turb: calm * Math.min(.5, Math.abs(vel) * .05),
      mForce: mouse.f * calm, calm, mouse: [mouse.x, mouse.y], amp: shake
    });
    dirty = false;

    // Weak GPU: trade sharpness for smoothness.
    if (raw < 200 && intro === 1) { slow += raw; if (++frames === 60) { if (slow / 60 > 26 && dpr > 1) { dpr = Math.max(1, dpr - .5); layout(); } slow = frames = 0; } }
  }

  history.scrollRestoration = 'auto';
  setLang(saved || ((navigator.language || '').startsWith('ru') ? 'ru' : 'en'));
  layout();
  addEventListener('resize', layout);
  document.fonts?.ready.then(layout);
  target = pos = read(); if (pos > .2) intro = 1;
  const hash = SCENES.find(s => s.i && '#' + s.el.id === location.hash);
  if (hash) { go(hash === P ? cardAt(0) : hash.start + .05); target = pos = read(); intro = 1; }
  requestAnimationFrame(frame);
})();
