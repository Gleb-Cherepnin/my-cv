// The neck of the ESP: 24 frets in real proportions, standard tuning, playable
// with a mouse (drag to slide or strum), several fingers, or the computer keyboard.
window.Fretboard = (() => {
  const el = document.getElementById('frets'), out = document.getElementById('note'), posOut = document.getElementById('pos');
  const OPEN = [40, 45, 50, 55, 59, 64], NAME = ['E', 'A', 'D', 'G', 'B', 'e'];            // low to high
  const TONES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const NUT = 4, END = 99.4;                                                              // percent of the width
  const X = n => NUT + (1 - 2 ** (-n / 12)) / .75 * (END - NUT);                            // where fret n is
  const mid = f => f ? (X(f - 1) + X(f)) / 2 : NUT / 2;
  const Y = s => (5.5 - s) / 6 * 100;                                                     // high string on top, as in tabs
  const KEYS = [                                                                          // by physical key, so any layout works
    [5, ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'], '1234567890'],
    [4, ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'], 'QWERTYUIOP'],
    [3, ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'], 'ASDFGHJKL;'],
    [2, ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'], 'ZXCVBNM,./']
  ];
  let pos = 12, words = window.EN, last = null;
  const api = { hit() { }, wake() { }, words(w) { words = w; label(); }, key };

  const make = (cls, css, text = '') => { const e = document.createElement('i'); e.className = cls; e.style.cssText = css; e.textContent = text; el.append(e); return e; };
  for (const n of [1, 3, 5, 7, 9, 12, 15, 17, 19, 21, 24]) {
    make('fin', `left:${X(n - 1) + .25}%;width:${X(n) - X(n - 1) - .5}%`);
    make('num', `left:${mid(n)}%`, n);
  }
  for (let n = 1; n <= 24; n++) make('fret', `left:${X(n)}%`);
  make('nut', `left:${NUT}%`);
  NAME.forEach((t, s) => make('open', `left:${NUT * .28}%;top:${Y(s)}%`, t));
  const caps = KEYS.map(([s, , chars]) => [...chars].map(ch => make('cap', `top:${Y(s)}%`, ch)));
  const fingers = OPEN.map((_, s) => make('finger', `top:${Y(s)}%`));

  function label() {
    if (last) out.textContent = `${TONES[last.midi % 12]}${(last.midi / 12 | 0) - 1}, ${last.f ? last.f + ' ' + words.fret : words.openS}`;
    posOut.textContent = `${words.frets} ${pos}–${Math.min(24, pos + 9)}`;
  }
  function place() {
    caps.forEach(row => row.forEach((c, i) => { c.hidden = pos + i > 24; c.style.left = mid(pos + i) + '%'; }));
    // On a phone the neck is wider than the screen, and the position picks the part you see.
    const view = el.parentElement.clientWidth, w = el.offsetWidth;
    const x = w > view ? Math.min(w - view, Math.max(0, w * X(Math.max(0, pos - 1)) / 100 - 14)) : 0;
    el.style.transform = `translateX(${-x}px)`;
    label();
  }
  function move(d) { pos = Math.min(15, Math.max(0, pos + d)); place(); }
  document.getElementById('down').onclick = () => move(-3);
  document.getElementById('up').onclick = () => move(3);
  addEventListener('resize', place);

  function press(s, f, how, vel = .8) {
    const midi = OPEN[s] + f;
    api.wake();
    how === 'slide' ? Sound.slide(midi, 's' + s) : Sound.play(midi, vel, 's' + s);
    last = { midi, f }; label(); api.hit(s);
    const d = fingers[s]; d.style.left = mid(f) + '%'; d.classList.remove('on'); void d.offsetWidth; d.classList.add('on');
  }

  const held = new Map();
  function spot(e) {
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height;
    let f = 0; while (f < 24 && x > X(f)) f++;
    return { s: 5 - Math.min(5, Math.max(0, y * 6 | 0)), f };
  }
  el.addEventListener('pointerdown', e => {
    if (e.button) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    const p = spot(e); held.set(e.pointerId, p); press(p.s, p.f, 'pick');
  });
  el.addEventListener('pointermove', e => {
    const was = held.get(e.pointerId); if (!was) return;
    const p = spot(e); if (p.s === was.s && p.f === was.f) return;
    held.set(e.pointerId, p); press(p.s, p.f, p.s === was.s ? 'slide' : 'pick', .65);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, e => held.delete(e.pointerId));

  function key(e) {
    for (const [s, codes] of KEYS) {
      const i = codes.indexOf(e.code);
      if (i < 0) continue;
      if (!e.repeat && pos + i <= 24) { e.preventDefault(); press(s, pos + i, 'pick'); }
      return true;
    }
    return false;
  }
  for (const id of ['drive', 'room']) {
    const r = document.getElementById(id); r.value = Sound.knobs[id] * 100;
    const show = () => { r.nextElementSibling.textContent = r.value; };
    r.oninput = () => { Sound.set(id, r.value / 100); show(); }; show();
  }
  api.place = place;
  return api;
})();
