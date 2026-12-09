/* ============================================================
   pixel.js  (STABLE — shared by every deck; edit with care)
   Fast pixel-art helpers for p5 graphics at low resolution.
   Every helper takes `g`: a p5 instance or a p5.Graphics.
   They draw through g.drawingContext so thousands of calls
   per frame stay cheap. Mix freely with ordinary p5 calls.
   ============================================================ */

const Pixel = (() => {
  const ctxOf = (g) => g.drawingContext || g;
  // p5 caches the last fill() color and skips re-setting it. These helpers write
  // ctx.fillStyle directly, so each one puts the previous value back when done —
  // otherwise a later g.fill('#same') would silently draw in the helper's color.
  const keep = (fn) => function (g, ...args) {
    const ctx = ctxOf(g); const prev = ctx.fillStyle;
    try { return fn(g, ...args); } finally { ctx.fillStyle = prev; }
  };

  /** Seeded random (mulberry32). Same seed → same skyline every load. */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rect(g, x, y, w, h, c) {
    const ctx = ctxOf(g);
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function px(g, x, y, c) {
    const ctx = ctxOf(g);
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }

  function line(g, x0, y0, x1, y1, c) {
    const ctx = ctxOf(g);
    ctx.fillStyle = c;
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (let guard = 0; guard < 4000; guard++) {
      ctx.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  /** Filled pixel circle with no anti-aliasing. */
  function disc(g, cx, cy, r, c) {
    const ctx = ctxOf(g);
    ctx.fillStyle = c;
    for (let y = -r; y <= r; y++) {
      const w = Math.floor(Math.sqrt(r * r - y * y));
      ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1);
    }
  }

  const BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  /** Vertical gradient through a list of colors with 4x4 ordered dithering (the 90s sky). */
  function ditherV(g, x, y, w, h, colors) {
    const ctx = ctxOf(g);
    const bands = colors.length - 1;
    for (let j = 0; j < h; j++) {
      const f = (j / Math.max(1, h - 1)) * bands;
      const i = Math.min(bands - 1, Math.floor(f));
      const frac = f - i;
      for (let k = 0; k < w; k++) {
        const threshold = (BAYER[(y + j) & 3][(x + k) & 3] + 0.5) / 16;
        ctx.fillStyle = frac > threshold ? colors[i + 1] : colors[i];
        ctx.fillRect(x + k, y + j, 1, 1);
      }
    }
  }

  /** Horizontal version of ditherV. */
  function ditherH(g, x, y, w, h, colors) {
    const ctx = ctxOf(g);
    const bands = colors.length - 1;
    for (let k = 0; k < w; k++) {
      const f = (k / Math.max(1, w - 1)) * bands;
      const i = Math.min(bands - 1, Math.floor(f));
      const frac = f - i;
      for (let j = 0; j < h; j++) {
        const threshold = (BAYER[(y + j) & 3][(x + k) & 3] + 0.5) / 16;
        ctx.fillStyle = frac > threshold ? colors[i + 1] : colors[i];
        ctx.fillRect(x + k, y + j, 1, 1);
      }
    }
  }

  /** Fill a rect with a 50/50 (or `amount`) dither of two colors — fabric, glass, shadow. */
  function dither2(g, x, y, w, h, a, b, amount = 0.5) {
    const ctx = ctxOf(g);
    for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) {
      ctx.fillStyle = amount > (BAYER[(y + j) & 3][(x + k) & 3] + 0.5) / 16 ? b : a;
      ctx.fillRect(x + k, y + j, 1, 1);
    }
  }

  /** Soft light that stays pixel-crisp: stepped rings of translucent color (lamps, screens, moons).
      Pass dither=true for the older look: a dithered halo of single pixels (sparkly, harsher). */
  function glow(g, cx, cy, r, color, strength = 0.5, dither = false) {
    const ctx = ctxOf(g);
    cx = Math.round(cx); cy = Math.round(cy); r = Math.max(1, Math.round(r));
    if (dither) {
      ctx.fillStyle = color;
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
        const d = Math.sqrt(x * x + y * y) / r;
        if (d > 1) continue;
        const amt = (1 - d) * strength;
        if (amt > (BAYER[(cy + y) & 3][(cx + x) & 3] + 0.5) / 16) ctx.fillRect(cx + x, cy + y, 1, 1);
      }
      return;
    }
    const rings = Math.min(5, Math.max(2, Math.round(r / 4)));
    const prevAlpha = ctx.globalAlpha;
    ctx.fillStyle = color;
    for (let k = 0; k < rings; k++) {
      const rr = Math.round(r * (1 - k / rings));
      ctx.globalAlpha = prevAlpha * strength * 0.32;
      for (let y = -rr; y <= rr; y++) {
        const w = Math.floor(Math.sqrt(rr * rr - y * y));
        ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1);
      }
    }
    ctx.globalAlpha = prevAlpha;
  }

  // ---- 3x5 pixel font, for signs painted INTO the world (not for slide text) ----
  const FONT = {
    A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6],
    E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5],
    I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 2], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7],
    M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [2, 5, 5, 5, 2], P: [6, 5, 6, 4, 4],
    Q: [2, 5, 5, 6, 3], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2],
    U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5],
    Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7],
    0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [6, 1, 2, 4, 7], 3: [6, 1, 2, 1, 6],
    4: [5, 5, 7, 1, 1], 5: [7, 4, 6, 1, 6], 6: [3, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2],
    8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 6],
    '/': [1, 1, 2, 4, 4], '-': [0, 0, 7, 0, 0], '.': [0, 0, 0, 0, 2], ':': [0, 2, 0, 2, 0],
    '>': [4, 2, 1, 2, 4], '<': [1, 2, 4, 2, 1], '!': [2, 2, 2, 0, 2], '?': [6, 1, 2, 0, 2],
    '#': [5, 7, 5, 7, 5], '+': [0, 2, 7, 2, 0], '=': [0, 7, 0, 7, 0], "'": [2, 2, 0, 0, 0],
    '&': [2, 5, 2, 5, 3], '*': [5, 2, 7, 2, 5], ' ': [0, 0, 0, 0, 0],
  };

  function text(g, str, x, y, c) {
    const ctx = ctxOf(g);
    ctx.fillStyle = c;
    let cx = Math.round(x);
    for (const ch of String(str).toUpperCase()) {
      const glyph = FONT[ch] || FONT[' '];
      for (let r = 0; r < 5; r++) for (let b = 0; b < 3; b++) {
        if (glyph[r] & (4 >> b)) ctx.fillRect(cx + b, Math.round(y) + r, 1, 1);
      }
      cx += 4;
    }
  }

  const textWidth = (str) => String(str).length * 4 - 1;

  function vtext(g, str, x, y, c) {
    let cy = y;
    for (const ch of String(str)) { text(g, ch, x, cy, c); cy += 6; }
  }

  /** A neon/box sign: dark plate, glow border, pixel letters. */
  function sign(g, label, x, y, color, plate = '#0a0710', edge = null) {
    const w = textWidth(label) + 4;
    if (edge) rect(g, x - 1, y - 1, w + 2, 9, edge);
    rect(g, x, y, w, 7, plate);
    text(g, label, x + 2, y + 1, color);
    return w;
  }

  /** Color utility: lighten (amt>0) or darken (amt<0) a #rrggbb by a fraction. */
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
    const f = (v) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
    r = f(r); gg = f(gg); b = f(b);
    return '#' + ((1 << 24) | (r << 16) | (gg << 8) | b).toString(16).slice(1);
  }

  /** Plain offscreen canvas (crisp), for sprites and caches. */
  function offscreen(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { canvas: c, ctx };
  }

  return {
    rng, shade, offscreen, textWidth, BAYER,
    rect: keep(rect), px: keep(px), line: keep(line), disc: keep(disc), ditherV: keep(ditherV), ditherH: keep(ditherH),
    dither2: keep(dither2), glow: keep(glow), text: keep(text), vtext: keep(vtext), sign: keep(sign),
  };
})();
