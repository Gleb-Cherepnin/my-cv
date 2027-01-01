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
      pts.push([i % w, i / w | 0, d[i * 4] > 128 ? 0 : d[i * 4 + 1] > 128 ? 2 : 1]);
    return pts;
  }

  const guitar = (() => {
    const S = 800, RED = '#f00', DARK = '#000', LIGHT = '#0f0';
    const pts = sample(S, S, g => {
      g.translate(S / 2, S / 2); g.scale(S / 2 * .97, S / 2 * .97); g.rotate(.62);
      const fill = (c, p) => { g.fillStyle = c; g.fill(new Path2D(p)); };
      const box = (c, x, y, w, h, r = .01) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
      fill(RED, 'M-.07 .24C-.1 .28-.15 .25-.18 .15C-.21 .04-.33 .07-.32 .21C-.31 .36-.23 .43-.27 .55C-.32 .67-.4 .72-.38 .84C-.35 1-.14 .99 0 .99C.18 1 .37 .98 .38 .82C.39 .69 .27 .64 .25 .54C.23 .44 .31 .38 .3 .27C.29 .17 .2 .16 .175 .24C.15 .31 .1 .31 .07 .27Z');
      fill(LIGHT, 'M-.06 .3C-.16 .33-.2 .28-.22 .24C-.24 .34-.16 .42-.17 .53C-.17 .62-.15 .7-.07 .71C.05 .72 .1 .74 .2 .83C.28 .86 .32 .78 .27 .71C.19 .62 .18 .5 .2 .42C.22 .36 .22 .3 .17 .33C.12 .37 .09 .35 .06 .32Z');
      fill(DARK, 'M-.036-.7L-.075-.79C-.1-.86-.09-.99-.02-.99C.06-.99 .07-.9 .036-.82L.036-.7Z');
      box(DARK, -.036, -.72, .072, 1.07);
      g.fillStyle = LIGHT;
      for (let f = 0, y = -.7, d = .1; f < 15; f++) { g.fillRect(-.036, y, .072, .007); y += d; d *= .935; }
      for (let i = 0; i < 6; i++) box(RED, -.125, -.945 + i * .034, .03, .02);
      box(DARK, -.085, .4, .17, .045, .02); box(DARK, -.085, .5, .17, .045, .02); box(DARK, -.085, .6, .17, .045, .02);
      box(DARK, -.075, .72, .15, .07);
      for (const [x, y] of [[.15, .6], [.2, .68], [.25, .76]]) { g.fillStyle = DARK; g.beginPath(); g.arc(x, y, .026, 0, TAU); g.fill(); }
    });
    return make((i, s) => {
      if (i % 9 === 0) { // the six strings keep running past the headstock
        const u = R(), a = .62, t = u * 2.2 - 1.45, o = (s - 2.5) * .0105, k = .97;
        const px = o, py = t; // guitar space, y down
        return [(px * Math.cos(a) - py * Math.sin(a)) * k, -(px * Math.sin(a) + py * Math.cos(a)) * k, .13, -1, 21.1];
      }
      const [x, y, c] = pts[R() * pts.length | 0];
      const z = c === 0 ? (R() - .5) * .2 : c === 2 ? .105 : .12;
      return [x / S * 2 - 1, 1 - y / S * 2, z, -1, c * 10 + 1.35];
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

  return { heroY, TUNNEL, list: [hero, portrait, guitar, steam, crema, sphere, board, tunnel, text('2023'), text('2026'), languages, contacts], scatter };
};
