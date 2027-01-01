// Every figure on the site is the same set of dots. Each builder returns
// [x, y, z, w, code] per dot, in a box from -1 to 1 with y pointing up.
//   w    : -1 rigid; 0..1 position along a playable string; 2..3 a string that always rings; 4..5 rising steam
//   code : colour index * 10 + dot size
window.Shapes = (N) => {
  const R = Math.random, TAU = Math.PI * 2;
  const gauss = () => (R() + R() + R() - 1.5) / 1.5;
  const make = fn => {
    const a = new Float32Array(N * 5);
    for (let i = 0; i < N; i++) a.set(fn(i, i % 6), i * 5); // dot i belongs to string i % 6
    return a;
  };
  const gauge = s => 1 - s * .13; // low strings are thicker

  // Where the hero strings run; main.js uses the same line for picking.
  const heroY = (s, x) => {
    const k = (x + 1) / 2;
    return (2.5 - s) * (.165 - .06 * k) + .02 + .24 * k;
  };

  const scatter = make((i, s) => [(R() * 2 - 1) * 1.6, 1.3 + R() * 1.5, (R() - .5) * 3, -1, 2]);

  const hero = make((i, s) => {
    const u = R(), x = (u * 2 - 1) * 1.15;
    return [x, heroY(s, x) + gauss() * .0075 * gauge(s), 0, u, 1.9 + gauge(s) * 1.3];
  });

  const portrait = (() => {
    const raw = atob(window.PORTRAIT), n = 160, cells = [];
    for (let i = 0; i < n * n; i++) { const v = raw.charCodeAt(i); if (v) cells.push([i % n, i / n | 0, v / 255]); }
    for (let i = cells.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0;[cells[i], cells[j]] = [cells[j], cells[i]]; }
    return make(i => {
      const [x, y, l] = cells[i % cells.length];
      return [x / n * 2 - 1, 1 - y / n * 2, l * .22, -1, .12 + 1.02 * Math.pow(l, .62)];
    });
  })();

  // Draw with canvas 2D, then sample the pixels.
  function sample(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); draw(x);
    const d = x.getImageData(0, 0, w, h).data, pts = [];
    for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 128)
      pts.push([i % w, i / w | 0, d[i * 4] > 128 ? 0 : d[i * 4 + 1] > 128 ? 2 : d[i * 4 + 2] > 128 ? 3 : 1]);
    return pts;
  }

  // An ESP V: black, violet pinstripes, shark-fin inlays. Drawn in the
  // coordinates of a 700 px photo with the neck pointing right, then tilted.
  const guitar = (() => {
    const S = 1100, K = 1 / 292, TILT = -.9, CX = 350, CY = 365, DX = .15, DY = -.01;
    const VIOLET = '#f00', BLACK = '#000', SILVER = '#0f0', SMOKE = '#00f'; // smoke: half silver, half black
    const fret = n => 185 + 405 * 2 ** (-n / 12);
    const pts = sample(S, S, g => {
      g.translate(S / 2 * (1 + DX), S / 2 * (1 + DY)); g.scale(S / 2 * K, S / 2 * K); g.rotate(TILT); g.translate(-CX, -CY);
      g.lineJoin = 'miter'; g.miterLimit = 12;
      const fill = (c, p) => { g.fillStyle = c; g.fill(new Path2D(p)); };
      const line = (c, w, p) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(p)); };
      const dot = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
      // body: bevelled edge, black top, two nested pinstripes
      fill(SMOKE, 'M5 222L150 282Q250 324 300 351L336 355V387L300 395Q268 419 200 447L105 481L147 358Q149 347 139 338Z');
      fill(BLACK, 'M40 246L150 292Q246 332 298 357L336 359V384L298 389Q262 411 196 437L122 466L159 358Q162 346 150 335Z');
      line(VIOLET, 5.5, 'M292 362Q240 339 150 301L66 264L158 339Q169 349 165 362L134 454L200 427Q262 402 292 385');
      line(VIOLET, 3.5, 'M268 364Q228 346 166 320L112 295L170 342Q181 352 177 366L155 435L204 413Q246 396 268 385');
      // pickup, tremolo with its arm, volume knob
      line(SMOKE, 3, 'M222 350H258V390H222Z');
      fill(SILVER, 'M176 350H194V392H176Z'); line(BLACK, 2, 'M185 350V392');
      line(SILVER, 4, 'M188 394Q226 432 292 408'); dot(SILVER, 208, 414, 8); dot(BLACK, 208, 414, 4);
      // neck, frets, inlays
      fill(BLACK, 'M284 354H596V388H284Z');
      for (let n = 1; n <= 24; n++) line(SMOKE, 1.5, `M${fret(n)} 355V387`);
      for (const n of [1, 3, 5, 7, 9, 12, 15, 17, 19, 21, 24]) {
        const l = fret(n) + 2, r = fret(n - 1) - 2;
        fill(VIOLET, `M${l} 384H${r}V358Z`);
      }
      line(SILVER, 2.5, 'M284 354H594M284 388H594'); line(SILVER, 6, 'M594 353V389');
      // headstock
      for (let i = 0; i < 6; i++) dot(SILVER, 621 + i * 11.5, 333 + i * 7.6, 5.5);
      fill(SMOKE, 'M596 354L612 331L697 388L627 409L596 389Z');
      fill(BLACK, 'M597 357L613 336L688 387L627 405L597 387Z');
      g.fillStyle = VIOLET; g.font = 'italic 900 21px "Arial Black",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('ESP', 634, 383);
    });
    const c = Math.cos(TILT), n = Math.sin(TILT), paint = pts.filter(p => p[2] !== 1);
    const fat = Math.sqrt(78000 / N), base = N * .56, top = N * .955;
    return make((i, s) => { // dots draw in order: solid black first, then the paint, strings last
      if (i >= top) {
        const u = R(), x = (186 + u * 408 - CX) * K, y = (358 + s * 5 + u * (s * -1.1 + 3) - CY) * K;
        return [x * c - y * n + DX, -(x * n + y * c + DY), .115, -1, 20.9];
      }
      const black = i < base, from = black ? pts : paint, k = black ? i / base : (i - base) / (top - base);
      const [x, y, kind] = from[Math.min(from.length - 1, (k + R() * .002) * from.length | 0)];
      const px = x / S * 2 - 1, py = 1 - y / S * 2;
      if (black) return [px, py, i % 4 ? .09 : .09 - R() * .13, -1, 10 + 2.9 * fat];
      return [px, py, .1, -1, kind === 0 ? 1.7 * fat : kind === 2 || R() < .5 ? 20 + 1.5 * fat : 10 + 1.5 * fat];
    });
  })();

  // Six plumes over the cup warmer, one per string. The shader makes them rise.
  const steam = make((i, s) => {
    const u = R(), w = .02 + u * .07;
    return [(s - 2.5) * .33 + gauss() * w, 0, (R() - .5) * .3, 4 + u * .999, 1.1 + R() * 1.1];
  });

  // Latte art seen from above: a milk heart inside six swirling arms of crema.
  const crema = make((i, s) => {
    if (i % 12 < 5) {
      for (;;) {
        const x = R() * 2.6 - 1.3, y = R() * 2.6 - 1.3, q = x * x + y * y - 1;
        const v = q * q * q - x * x * y * y * y;
        if (v > 0 || (v > -.035 && R() < .5) || Math.abs(Math.sin(v * 26)) < .22) continue; // thin lines left by the pour
        return [x * .44, y * .44 + .02, .02, -1, 11.5];
      }
    }
    if (i % 12 === 5) { const a = R() * TAU, r = 1 + gauss() * .012; return [Math.cos(a) * r, Math.sin(a) * r, .03, -1, 11.7]; } // the rim
    const r = Math.sqrt(.32 + R() * .58), a = s / 6 * TAU + r * 3.6 + gauss() * .34;
    return [Math.cos(a) * r, Math.sin(a) * r, 0, -1, (R() < .2 ? 20 : 0) + 1.35];
  });

  const sphere = make((i, s) => {
    if (i % 5 < 3) { // six great circles, one per string
      const a = R() * TAU, t = s * Math.PI / 6, r = 1 + gauss() * .006;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      return [x * Math.cos(t), y, x * Math.sin(t), -1, (s % 3 === 0 ? 10 : 0) + 1.5];
    }
    const k = i / N * 2 - 1, r = Math.sqrt(1 - k * k), a = i * 2.39996;
    return [r * Math.cos(a) * .99, k * .99, r * Math.sin(a) * .99, -1, .85];
  });

  const board = make((i, s) => {
    const t = (R() * 2 - 1), o = s % 2 ? 1 / 3 : -1 / 3, j = gauss() * .014, wob = Math.sin(t * 5 + s) * .008;
    if (s < 4) { const k = t * (1 - (s > 1 ? .02 : .05)); return s < 2 ? [o + j + wob, k, 0, -1, 2] : [k, o + j + wob, 0, -1, 2]; }
    const a = R() * TAU, r = 1.14 + R() * R() * .5; // dust around the board
    return [Math.cos(a) * r, Math.sin(a) * r, (R() - .5) * .5, -1, 10.9];
  });

  const TUNNEL = 30;
  const tunnel = make((i, s) => {
    const z = -R() * TUNNEL;
    if (i % 4) { const a = s / 6 * TAU + z * TAU / TUNNEL * 2, r = 2.7 + gauss() * .03; return [Math.cos(a) * r, Math.sin(a) * r, z, -1, (s % 2) * 10 + 2]; }
    const q = Math.round(z / 2.5) * 2.5, a = R() * TAU;
    return [Math.cos(a) * 2.9, Math.sin(a) * 2.9, q, -1, 1.2];
  });

  const text = str => {
    const W = 1000, H = 340;
    const pts = sample(W, H, g => {
      g.fillStyle = '#f00'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = 420; do { g.font = (fs -= 6) + 'px "Dela Gothic One","Arial Black",Impact,sans-serif'; } while (g.measureText(str).width > W * .98);
      const m = g.measureText(str);
      g.fillText(str, W / 2, H / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    });
    return make(() => {
      const [x, y] = pts[R() * pts.length | 0], back = R() < .35;
      return [x / W * 2 - 1, (H / 2 - y) / W * 2, back ? -.05 - R() * .14 : .05, -1, (back ? 10 : 0) + 1.5];
    });
  };

  const languages = make((i, s) => {
    const u = R(), top = (i / 6 | 0) % 2 === 0, x = (u * 2 - 1) * 1.1;
    const y = (top ? .5 : -.5) + (2.5 - s) * .115 + gauss() * .0045 * gauge(s);
    const rings = top || s < 3;
    return [x, y, 0, rings ? 2 + u : -1, rings ? 1.7 + gauge(s) : 10.9];
  });

  const contacts = make((i, s) => {
    const u = R();
    return [(u * 2 - 1) * 1.0, 1 - (s + 1) / 3 + gauss() * .004 * gauge(s), 0, u, 1.5 + gauge(s)];
  });

  // The strings of the playable neck: thick E at the bottom, as in tabs.
  const solo = make((i, s) => {
    const u = R();
    return [u * 2 - 1, -1 + (s + .5) / 3 + gauss() * .007 * gauge(s), 0, u, 1.1 + gauge(s) * .8];
  });

  return { heroY, TUNNEL, list: [hero, portrait, guitar, steam, crema, sphere, board, tunnel, text('2023'), text('2026'), languages, contacts, solo], scatter };
};
