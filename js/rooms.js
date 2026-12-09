/* ============================================================
   rooms.js  (PER DECK — part 1 of 2; rooms2.js adds the rest)
   Personal Games: every "room" is an authoring tool's own
   screen, painted and animated in code at 320x180 (shown 4x).

   Rooms here:  quilt (title / framing / ending), logo (1967),
                hypercard (1987), flash (1996), ags (1997)
   rooms2.js:   inform (2006), twine (2009), bitsy (2017),
                lineup, terminal (2025), outputs

   Each room stages its set pieces from named cues. A scene's
   `cue` array fires one per step; the room reads this.cue and
   the seconds since it fired, and treats every earlier cue in
   its `order` list as already finished, so stepping backward
   or landing mid-scene always shows a coherent screen.
   ============================================================ */

const RK = {
  clamp: (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  ease: (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); },
  lerp: (a, b, u) => a + (b - a) * u,
  /** seconds since the room's current cue fired, minus a short lead so the transition can open */
  since: (room, t, lead = 0.5) => (room.cueAt == null ? 99 : Math.max(0, t - room.cueAt - lead)),
  idx: (room) => (room.order ? room.order.indexOf(room.cue) : -1),
  frame(g, P, x, y, w, h, c) { P.rect(g, x, y, w, 1, c); P.rect(g, x, y + h - 1, w, 1, c); P.rect(g, x, y, 1, h, c); P.rect(g, x + w - 1, y, 1, h, c); },
  bitmap(g, P, rows, x, y, c, s = 1) {
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][i];
      if (ch !== '.' && ch !== ' ') P.rect(g, x + i * s, y + j * s, s, s, c);
    }
  },
  dashed(g, P, x0, y0, x1, y1, c, phase = 0, on = 2, off = 2) {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) if (((i + Math.floor(phase)) % (on + off)) < on) P.px(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c);
  },
  arrow(g, P, x0, y0, x1, y1, c, u = 1) {
    const ex = x0 + (x1 - x0) * u, ey = y0 + (y1 - y0) * u;
    P.line(g, x0, y0, ex, ey, c);
    if (u >= 1) {
      const a = Math.atan2(y1 - y0, x1 - x0);
      P.line(g, x1, y1, x1 - Math.cos(a - 0.5) * 4, y1 - Math.sin(a - 0.5) * 4, c);
      P.line(g, x1, y1, x1 - Math.cos(a + 0.5) * 4, y1 - Math.sin(a + 0.5) * 4, c);
    }
  },
  clip(p, x, y, w, h, fn) { const c = p.drawingContext; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); try { fn(); } finally { c.restore(); } },
  // 8x8 sprites shared by the bitsy room, the quilt and the line-up
  AV1: ['..XXXX..', '.XXXXXX.', '.X.XX.X.', '.XXXXXX.', '..XXXX..', '.XXXXXX.', '..X..X..', '.XX..XX.'],
  AV2: ['..XXXX..', '.XXXXXX.', '.X.XX.X.', '.XXXXXX.', '.XXXXXX.', '..XXXX..', '..X..X..', '..X..X..'],
  CAT1: ['........', '.X...X..', '.XXXXX..', '.X.X.X.X', '.XXXXX.X', '..XXXXXX', '..XXXXX.', '..X..X..'],
  CAT2: ['........', '.X...X..', '.XXXXX.X', '.X.X.X.X', '.XXXXX.X', '..XXXXX.', '..XXXXX.', '..X..X..'],
  HAND: ['...XX....', '..X..X...', '..X..X...', '..X..XXX.', '..X..X.XX', 'XXX..X..X', 'X.X.....X', 'X.......X', '.X......X', '..X....X.', '..XXXXXX.'],
  TOOLS: ['LOGO 1967', 'HYPERCARD 1987', 'FLASH 1996', 'AGS 1997', 'INFORM 7 2006', 'TWINE 2009', 'BITSY 2017', 'AGENTS 2025'],

  /** Turtle geometry: turn a little program into line segments. cmds: [['F', n] | ['R', deg] | ['C', color]] */
  turtle(x, y, heading, cmds, color = '#7dffa0') {
    const segs = []; let c = color;
    for (const [op, v] of cmds) {
      if (op === 'R') heading += v;
      else if (op === 'C') c = v;
      else { const a = heading * Math.PI / 180, nx = x + Math.cos(a) * v, ny = y + Math.sin(a) * v; segs.push({ x0: x, y0: y, x1: nx, y1: ny, len: Math.abs(v), c, h: heading }); x = nx; y = ny; }
    }
    return segs;
  },
  flower(L, n, colors) {
    const cmds = [];
    for (let i = 0; i < n; i++) { cmds.push(['C', colors[Math.floor(i * colors.length / n) % colors.length]]); for (let s = 0; s < 4; s++) cmds.push(['F', L], ['R', 90]); cmds.push(['R', 360 / n]); }
    return cmds;
  },
  turtleShape(g, P, x, y, heading, c) {
    const a = heading * Math.PI / 180, pt = (d, r) => [x + Math.cos(a + d) * r, y + Math.sin(a + d) * r];
    const A = pt(0, 5), B = pt(2.5, 4), C = pt(-2.5, 4);
    P.line(g, A[0], A[1], B[0], B[1], c); P.line(g, B[0], B[1], C[0], C[1], c); P.line(g, C[0], C[1], A[0], A[1], c);
  },

  // ---------- tiny living versions of each tool, for the quilt (70x58 tiles) ----------
  minis: [
    // 0 — Logo: a turtle that never stops drawing its rosette
    (p, P, x, y, t) => {
      P.rect(p, x, y, 70, 58, '#03100a');
      const n = 12, segs = RK.turtle(x + 35, y + 30, -90, RK.flower(13, n, ['#7dffa0', '#6fe8ff', '#b79bff']));
      const u = Math.min(1, (t * 0.11) % 1.25), upto = u * segs.length;
      for (let i = 0; i < segs.length && i < upto; i++) {
        const s = segs[i], f = Math.min(1, upto - i);
        P.line(p, s.x0, s.y0, s.x0 + (s.x1 - s.x0) * f, s.y0 + (s.y1 - s.y0) * f, s.c);
        if (f < 1 || i === segs.length - 1) RK.turtleShape(p, P, s.x0 + (s.x1 - s.x0) * f, s.y0 + (s.y1 - s.y0) * f, s.h, '#eafff0');
      }
    },
    // 1 — HyperCard: a card that keeps turning into the next card
    (p, P, x, y, t) => {
      P.rect(p, x, y, 70, 58, '#ffffff');
      for (let j = 0; j < 58; j += 2) for (let i = (j / 2) % 2; i < 70; i += 2) P.px(p, x + i, y + j, '#000');
      for (let k = 3; k >= 1; k--) { P.rect(p, x + 8 + k * 2, y + 8 + k * 2, 52, 38, '#000'); P.rect(p, x + 9 + k * 2, y + 9 + k * 2, 50, 36, '#fff'); }
      P.rect(p, x + 8, y + 8, 52, 38, '#000'); P.rect(p, x + 9, y + 9, 50, 36, '#fff');
      for (let j = 11; j < 15; j += 2) P.rect(p, x + 11, y + j, 46, 1, '#000');
      const n = Math.floor(t / 2.4) % 3, cx = x + 34, cy = y + 31;
      if (n === 0) { P.disc(p, cx + 14, cy - 8, 4, '#000'); P.disc(p, cx + 14, cy - 8, 3, '#fff'); P.rect(p, cx - 14, cy - 2, 16, 12, '#000'); P.rect(p, cx - 13, cy - 1, 14, 10, '#fff'); P.line(p, cx - 16, cy - 2, cx - 6, cy - 10, '#000'); P.line(p, cx - 6, cy - 10, cx + 4, cy - 2, '#000'); P.rect(p, cx - 8, cy + 4, 4, 6, '#000'); }
      else if (n === 1) { P.rect(p, cx - 2, cy, 4, 12, '#000'); P.disc(p, cx, cy - 6, 9, '#000'); P.dither2(p, cx - 7, cy - 12, 14, 12, '#000', '#fff', 0.5); }
      else { for (let i = 0; i < 44; i++) P.px(p, x + 12 + i, cy + 8 + Math.round(Math.sin(i * 0.6 + t * 3)), '#000'); P.rect(p, cx - 10, cy + 2, 20, 4, '#000'); P.line(p, cx, cy + 2, cx, cy - 12, '#000'); P.line(p, cx, cy - 12, cx + 9, cy, '#000'); P.line(p, cx + 9, cy, cx, cy, '#000'); }
      if ((t % 2.4) > 2.1) P.dither2(p, x + 9, y + 17, 50, 28, 'rgba(0,0,0,0)', '#000', ((t % 2.4) - 2.1) / 0.3);
    },
    // 2 — Flash: a ball, a timeline, a playhead
    (p, P, x, y, t) => {
      P.rect(p, x, y, 70, 58, '#c6c6ce'); P.rect(p, x + 2, y + 3, 66, 10, '#eeeef4');
      for (let i = 0; i < 16; i++) P.rect(p, x + 3 + i * 4, y + 4, 1, 8, '#d0d0da');
      P.rect(p, x + 3, y + 6, 64, 4, '#c9c4f2'); P.disc(p, x + 5, y + 8, 1, '#111'); P.disc(p, x + 64, y + 8, 1, '#111');
      const u = (t * 0.45) % 1;
      P.rect(p, x + 3 + Math.round(u * 61), y + 3, 1, 10, '#e03030');
      P.rect(p, x + 5, y + 16, 60, 38, '#ffffff');
      for (let k = 3; k >= 0; k--) { const v = Math.max(0, u - k * 0.05); P.disc(p, x + 12 + v * 46, y + 47 - Math.abs(Math.sin(Math.PI * v * 2)) * 22, 4, k ? `rgba(255,106,61,${0.5 - k * 0.12})` : '#ff6a3d'); }
    },
    // 3 — Adventure Game Studio: a room with someone in it
    (p, P, x, y, t) => {
      P.rect(p, x, y, 70, 40, '#3a2858'); P.rect(p, x, y + 38, 70, 20, '#5a3a24'); P.rect(p, x, y + 38, 70, 1, '#7a5234');
      for (let i = 0; i < 70; i += 9) P.rect(p, x + i, y + 39, 1, 19, '#44291a');
      P.rect(p, x + 40, y + 8, 18, 18, '#7a5a3a'); P.rect(p, x + 42, y + 10, 14, 14, '#101838'); P.disc(p, x + 52, y + 14, 2, '#f4ecc8');
      P.rect(p, x + 6, y + 6, 16, 32, '#4a2c18'); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) P.rect(p, x + 8 + i * 2, y + 8 + j * 10, 1, 7, ['#8a2f2f', '#2f5a8a', '#b08a3a'][(i + j) % 3]);
      const wx = x + 34 + Math.sin(t * 0.7) * 20, leg = Math.floor(t * 6) % 2;
      P.rect(p, wx - 1, y + 38, 3, 6, '#2e7a78'); P.rect(p, wx - 1, y + 34, 3, 4, '#f0c8a0'); P.rect(p, wx - 1, y + 33, 3, 2, '#2a1c2e');
      P.rect(p, wx - 1 + leg, y + 44, 1, 4, '#2c2c48'); P.rect(p, wx + 1 - leg, y + 44, 1, 4, '#2c2c48');
    },
    // 4 — Inform 7: sentences on the left, a world on the right
    (p, P, x, y, t) => {
      P.rect(p, x, y, 70, 58, '#f4ecd8'); P.rect(p, x + 34, y, 2, 58, '#d8ccb0');
      const r = P.rng(44), u = (t * 0.25) % 1.4;
      for (let j = 0; j < 8; j++) { const w = 12 + Math.floor(r() * 16), shown = RK.clamp(u * 8 - j) * w; if (shown > 0) P.rect(p, x + 4, y + 7 + j * 6, shown, 2, '#6a5a48'); }
      if (u > 0.2) { RK.frame(p, P, x + 40, y + 12, 12, 9, '#6a4a3a'); P.rect(p, x + 41, y + 13, 10, 7, '#fff8e8'); }
      if (u > 0.55) { RK.frame(p, P, x + 56, y + 12, 12, 9, '#6a4a3a'); P.rect(p, x + 57, y + 13, 10, 7, '#e8f4e0'); P.rect(p, x + 52, y + 16, 4, 1, '#6a4a3a'); }
      if (u > 0.9) { RK.frame(p, P, x + 40, y + 28, 12, 9, '#6a4a3a'); P.rect(p, x + 41, y + 29, 10, 7, '#e8ecf8'); P.rect(p, x + 46, y + 21, 1, 7, '#6a4a3a'); P.rect(p, x + 60, y + 15 + (Math.floor(t * 2) % 2), 3, 3, '#c8452e'); }
    },
    // 5 — Twine: passages and the arrows between them
    (p, P, x, y, t) => {
      P.rect(p, x, y, 70, 58, '#1d3557');
      for (let j = 6; j < 58; j += 10) for (let i = 5; i < 70; i += 10) P.px(p, x + i, y + j, '#2e4a73');
      const N = [[8, 8], [30, 6], [52, 14], [18, 28], [44, 34], [26, 46]], L = [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [2, 4]];
      for (const [a, b] of L) P.line(p, x + N[a][0] + 6, y + N[a][1] + 4, x + N[b][0] + 6, y + N[b][1] + 4, '#8fb4e8');
      for (const [nx, ny] of N) { P.rect(p, x + nx, y + ny, 12, 8, '#ffffff'); P.rect(p, x + nx, y + ny, 12, 2, '#a8c8f0'); P.rect(p, x + nx + 2, y + ny + 4, 7, 1, '#8a94a8'); }
      const k = (t * 0.8) % L.length, [a, b] = L[Math.floor(k)], f = k % 1;
      P.disc(p, x + 6 + RK.lerp(N[a][0], N[b][0], f), y + 4 + RK.lerp(N[a][1], N[b][1], f), 2, '#ffd23f');
    },
    // 6 — Bitsy: a tiny room, an avatar, a cat
    (p, P, x, y, t) => {
      P.rect(p, x, y, 70, 58, '#0052cc');
      for (let i = 0; i < 70; i += 8) { RK.frame(p, P, x + i, y, 7, 7, '#809fff'); RK.frame(p, P, x + i, y + 51, 7, 7, '#809fff'); }
      for (let j = 8; j < 50; j += 8) { RK.frame(p, P, x, y + j, 7, 7, '#809fff'); RK.frame(p, P, x + 63, y + j, 7, 7, '#809fff'); }
      const path = [[16, 16], [24, 16], [32, 16], [32, 24], [32, 32], [24, 32], [16, 32], [16, 24]], s = path[Math.floor(t * 2) % path.length];
      RK.bitmap(p, P, Math.floor(t * 2) % 2 ? RK.AV1 : RK.AV2, x + s[0], y + s[1], '#ffffff');
      RK.bitmap(p, P, Math.floor(t * 1.5) % 2 ? RK.CAT1 : RK.CAT2, x + 48, y + 36, '#ffffff');
    },
    // 7 — the agent: code seen from far enough away to be a pattern
    (p, P, x, y, t) => {
      P.rect(p, x, y, 70, 58, '#0c0c10');
      const off = Math.floor(t * 5);
      for (let j = 0; j < 9; j++) {
        const r = P.rng(7 + j + off), ind = Math.floor(r() * 3) * 4; let cx = x + 4 + ind;
        for (let k = 0; k < 4 && cx < x + 62; k++) { const w = 3 + Math.floor(r() * 9); P.rect(p, cx, y + 4 + j * 5, w, 2, ['#c792ea', '#e8e6e0', '#9ece6a', '#7aa2f7', '#565f89'][Math.floor(r() * 5)]); cx += w + 2; }
      }
      P.rect(p, x + 3, y + 49, 64, 7, '#17171f'); RK.frame(p, P, x + 3, y + 49, 64, 7, '#4a4a5c');
      P.text(p, '>', x + 6, y + 50, '#e0a070'); if (Math.floor(t * 2) % 2) P.rect(p, x + 11, y + 50, 3, 5, '#e8e6e0');
    },
  ],
};

const ROOMS = {

  // ============================================================
  // QUILT — eight tools pieced together. Title, framing, ending.
  // cues: (none) = all dark · hc · three · all · end
  // ============================================================
  quilt: {
    label: 'EIGHT TOOLS', floor: 150,
    order: ['hc', 'three', 'all', 'end'],
    tile: (i) => ({ x: 11 + (i % 4) * 76, y: i < 4 ? 12 : 84 }),
    build(g, P) {
      P.ditherV(g, 0, 0, 320, 180, ['#0a0814', '#120e24', '#1a1430']);
      for (let i = 0; i < 8; i++) { const { x, y } = this.tile(i); P.rect(g, x - 2, y - 2, 74, 62, '#06050c'); P.rect(g, x - 1, y - 1, 72, 60, '#2a2444'); }
    },
    litAt(i, k) {
      const n = RK.idx(this);
      if (n < 0) return -1;
      if (this.cue === 'hc') return i === 1 ? 0 : -1;
      if (this.cue === 'three') return i === 1 ? -9 : i === 2 ? 0 : i === 5 ? 0.9 : -1;
      if (this.cue === 'all') return [1, 2, 5].includes(i) ? -9 : [0.1, 0, 0, 0.5, 0.9, 0, 1.3, 1.9][i];
      return -9;
    },
    animate(p, t, dt, P) {
      const k = RK.since(this, t, 0.3);
      for (let i = 0; i < 8; i++) {
        const { x, y } = this.tile(i), at = this.litAt(i, k), lit = at !== -1 && k >= at;
        RK.clip(p, x, y, 70, 58, () => RK.minis[i](p, P, x, y, t + i * 1.7));
        if (!lit) {
          P.rect(p, x, y, 70, 58, 'rgba(8,6,18,0.84)');
          P.text(p, RK.TOOLS[i].split(' ').pop(), x + 3, y + 50, '#4a4470');
        } else {
          const age = at < 0 ? 9 : k - at;
          if (age < 0.25) P.rect(p, x, y, 70, 58, `rgba(255,255,255,${0.8 - age * 3.2})`);
          RK.frame(p, P, x - 1, y - 1, 72, 60, age < 0.6 ? '#ffffff' : '#ffcc44');
          P.text(p, RK.TOOLS[i], x + 35 - P.textWidth(RK.TOOLS[i]) / 2, y + 60, '#ffcc44');
        }
      }
      if (this.cue === 'end') {          // running stitches around every block: the tools as a pieced quilt
        for (let i = 0; i < 8; i++) {
          const { x, y } = this.tile(i), ph = t * 6 + i * 3;
          RK.dashed(p, P, x - 4, y - 4, x + 73, y - 4, '#ffe9a8', ph); RK.dashed(p, P, x + 73, y - 4, x + 73, y + 67, '#ffe9a8', ph);
          RK.dashed(p, P, x - 4, y - 4, x - 4, y + 67, '#ffe9a8', -ph);
        }
      }
    },
  },

  // ============================================================
  // LOGO (1967) — a phosphor screen and a turtle.
  // cues: fd · square · repeat · flower · garden
  // ============================================================
  logo: {
    label: 'LOGO · 1967', floor: 140,
    order: ['fd', 'square', 'repeat', 'flower', 'garden'],
    hotspots: [{ x: 0, y: 10, w: 320, h: 130, name: 'turtle', verb: 'Be', say: ['To debug the turtle, you walk the shape yourself.', 'FORWARD. No, your other forward.'] }],
    build(g, P) {
      P.rect(g, 0, 0, 320, 180, '#020a04');
      for (let y = 0; y < 180; y += 3) P.rect(g, 0, y, 320, 1, '#03100a');
      P.glow(g, 160, 80, 150, '#0a3a1c', 0.5);
    },
    init(p, P) { this.ink = P.offscreen(320, 180); this.progs = []; },
    onCue(name) {
      const G = '#7dffa0', sq = (L) => [['F', L], ['R', 90], ['F', L], ['R', 90], ['F', L], ['R', 90], ['F', L], ['R', 90]];
      this.ink.ctx.clearRect(0, 0, 320, 180);
      const all = RK.turtle(140, 104, -90, sq(44), G);
      const prog = (segs, speed, delay = 0) => ({ segs, speed, delay, done: 0 });
      if (name === 'fd') this.progs = [prog(all.slice(0, 1), 34)];
      else if (name === 'square') { this.pre(all.slice(0, 1)); this.progs = [prog(all.slice(1), 46)]; }
      else if (name === 'repeat') this.progs = [prog(all, 190)];
      else if (name === 'flower') this.progs = [prog(RK.turtle(160, 80, -90, RK.flower(34, 36, ['#7dffa0', '#6fe8ff', '#8fa8ff', '#c79bff', '#ff9bd0', '#ffd27a'])), 620)];
      else if (name === 'garden') {
        const spots = [[38, 70, 13, 12, 0], [96, 52, 17, 18, 0.5], [160, 76, 15, 24, 0.2], [224, 48, 18, 15, 0.8], [284, 72, 13, 10, 0.4]];
        const pal = [['#7dffa0', '#6fe8ff'], ['#ff9bd0', '#ffd27a'], ['#c79bff', '#8fa8ff'], ['#ffd27a', '#7dffa0'], ['#6fe8ff', '#ff9bd0']];
        this.progs = spots.map(([x, y, L, n, d], i) => prog(RK.turtle(x, 142, -90, [['C', '#3fbf6a'], ['F', 142 - y]].concat(RK.flower(L, n, pal[i]))), 300, d));
      } else this.progs = [];
    },
    pre(segs) { for (const s of segs) Pixel.line(this.ink.ctx, s.x0, s.y0, s.x1, s.y1, s.c); },
    animate(p, t, dt, P) {
      const k = RK.since(this, t, 0.7), ctx = p.drawingContext, heads = [];
      if (!this.cue && this.progs.length) { this.progs = []; this.ink.ctx.clearRect(0, 0, 320, 180); }
      for (const pr of this.progs) {
        let dist = Math.max(0, k - pr.delay) * pr.speed, i = 0, head = null;
        for (; i < pr.segs.length; i++) {
          const s = pr.segs[i];
          if (dist >= s.len) { if (i >= pr.done) { P.line(this.ink.ctx, s.x0, s.y0, s.x1, s.y1, s.c); pr.done = i + 1; } dist -= s.len; continue; }
          const f = dist / s.len; head = { x: s.x0 + (s.x1 - s.x0) * f, y: s.y0 + (s.y1 - s.y0) * f, h: s.h, part: s };
          break;
        }
        if (!head) { const s = pr.segs[pr.segs.length - 1]; head = { x: s.x1, y: s.y1, h: s.h + 90 }; }
        heads.push(head);
      }
      ctx.globalAlpha = 0.22;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ctx.drawImage(this.ink.canvas, dx, dy);
      ctx.globalAlpha = 1; ctx.drawImage(this.ink.canvas, 0, 0);
      for (const h of heads) { if (h.part) P.line(p, h.part.x0, h.part.y0, h.x, h.y, h.part.c); RK.turtleShape(p, P, h.x, h.y, h.h, '#eafff0'); }
      if (!this.progs.length) { RK.turtleShape(p, P, 160, 84, -90, Math.floor(t * 2) % 2 ? '#eafff0' : '#3fbf6a'); heads.push({ x: 160, y: 84, h: -90 }); }
      const h0 = heads[0];
      P.text(p, `X ${String(Math.round(h0.x)).padStart(3, '0')}  Y ${String(Math.round(h0.y)).padStart(3, '0')}  HEADING ${String(((Math.round(h0.h) % 360) + 360) % 360).padStart(3, '0')}`, 196, 137, '#2f8f4c');
    },
  },

  // ============================================================
  // HYPERCARD (1987) — a 1-bit stack of cards.
  // cues: stack · button · flip · web
  // ============================================================
  hypercard: {
    label: 'HYPERCARD · 1987', floor: 127,
    order: ['stack', 'button', 'flip', 'web'],
    hotspots: [{ x: 44, y: 14, w: 232, h: 9, name: 'title bar', say: 'A stack: no compiler, no project file, just cards.' }],
    CX: 46, CY: 24, CW: 228, CH: 106,
    build(g, P) {
      for (let y = 0; y < 180; y++) for (let x = y % 2; x < 320; x += 2) P.px(g, x, y, '#000');
      for (let y = 0; y < 180; y++) for (let x = (y + 1) % 2; x < 320; x += 2) P.px(g, x, y, '#fff');
    },
    picture(c, P, n) {          // four little 1-bit cards, each 228x106
      const B = '#000', W = '#fff';
      P.rect(c, 0, 0, 228, 106, W);
      if (n === 0) {              // home: sun, hills, a house
        P.disc(c, 186, 26, 13, B); P.disc(c, 186, 26, 11, W);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P.line(c, 186 + Math.cos(a) * 16, 26 + Math.sin(a) * 16, 186 + Math.cos(a) * 21, 26 + Math.sin(a) * 21, B); }
        for (let x = 0; x < 228; x++) { const h = 70 + Math.round(Math.sin(x * 0.035) * 9); P.px(c, x, h, B); for (let y = h + 1; y < 106; y++) if ((x + y) % 2 === 0 && (y - h) % 4 < 2) P.px(c, x, y, B); }
        P.rect(c, 78, 44, 46, 34, B); P.rect(c, 80, 46, 42, 32, W);
        for (let i = 0; i <= 28; i++) P.rect(c, 73 + i, 44 - i, 56 - i * 2, 1, i % 2 ? B : W);
        P.line(c, 73, 44, 101, 16, B); P.line(c, 129, 44, 101, 16, B);
        P.rect(c, 96, 58, 12, 20, B); P.rect(c, 98, 60, 8, 18, W); P.px(c, 104, 69, B);
        RK.frame(c, P, 84, 50, 9, 9, B); RK.frame(c, P, 111, 50, 9, 9, B);
      } else if (n === 1) {       // a tree
        P.rect(c, 108, 52, 10, 40, B); P.rect(c, 110, 52, 3, 40, W);
        for (const [x, y, r] of [[112, 36, 22], [94, 44, 15], [132, 44, 15], [112, 22, 14]]) { P.disc(c, x, y, r, B); }
        for (let y = 6; y < 62; y++) for (let x = 78; x < 150; x++) if ((x + y) % 2 === 0 && (x * 7 + y * 3) % 5 < 2 && Math.hypot(x - 108, y - 34) < 20) P.px(c, x, y, W);
        P.rect(c, 0, 92, 228, 1, B); for (let x = 4; x < 228; x += 9) { P.px(c, x, 95, B); P.px(c, x + 4, 99, B); }
      } else if (n === 2) {       // a boat under a moon
        P.disc(c, 44, 24, 11, B); P.disc(c, 49, 21, 10, W);
        for (let j = 0; j < 5; j++) for (let x = 0; x < 228; x++) P.px(c, x, 72 + j * 7 + Math.round(Math.sin(x * 0.2 + j * 2) * 1.5), B);
        for (let i = 0; i < 8; i++) P.rect(c, 96 + i, 62 + i, 70 - i * 2, 1, B);
        P.rect(c, 130, 18, 2, 44, B);
        for (let i = 0; i < 38; i++) { P.rect(c, 133, 20 + i, Math.round(i * 0.7), 1, i % 2 ? B : W); P.px(c, 133 + Math.round(i * 0.7), 20 + i, B); }
        P.rect(c, 133, 58, 28, 1, B);
      } else {                    // mountains and stars
        for (const [px0, w, top] of [[20, 110, 22], [96, 120, 36]]) for (let i = 0; i < 106 - top; i++) {
          const half = Math.round(i * w / 2 / (106 - top)), cx = px0 + w / 2;
          P.px(c, cx - half, top + i, B); P.px(c, cx + half, top + i, B);
          for (let x = cx; x < cx + half; x++) if ((x + top + i) % 2 === 0) P.px(c, x, top + i, B);
          for (let x = cx - half + 1; x < cx; x++) P.px(c, x, top + i, W);
        }
        const r = P.rng(31); for (let i = 0; i < 26; i++) { const x = Math.floor(r() * 228), y = Math.floor(r() * 30); P.px(c, x, y, B); if (i % 5 === 0) { P.px(c, x + 1, y, B); P.px(c, x, y + 1, B); P.px(c, x - 1, y, B); P.px(c, x, y - 1, B); } }
      }
    },
    init(p, P) {
      this.cards = [0, 1, 2, 3].map(n => { const o = P.offscreen(228, 106); this.picture(o.ctx, P, n); return o.canvas; });
      const r = P.rng(17); this.mask = Array.from({ length: 29 * 14 }, () => r());
      this.nodes = [[70, 14], [128, 6], [186, 18], [44, 52], [104, 44], [160, 54], [200, 70], [76, 82], [138, 84]];
      this.links = [[0, 1], [1, 2], [0, 3], [1, 4], [4, 5], [2, 5], [5, 6], [3, 7], [4, 7], [7, 8], [8, 6], [4, 8]];
    },
    blend(p, a, b, u) {         // a card dissolving into the next, in 8x8 blocks
      const c = p.drawingContext, { CX, CY } = this;
      c.drawImage(this.cards[a], CX, CY);
      if (u <= 0) return;
      for (let j = 0; j < 14; j++) for (let i = 0; i < 29; i++) if (this.mask[j * 29 + i] < u) {
        const w = Math.min(8, 228 - i * 8), h = Math.min(8, 106 - j * 8);
        c.drawImage(this.cards[b], i * 8, j * 8, w, h, CX + i * 8, CY + j * 8, w, h);
      }
    },
    animate(p, t, dt, P) {
      const B = '#000', W = '#fff', n = RK.idx(this), k = RK.since(this, t), { CX, CY, CW, CH } = this;
      // the stack behind the top card
      const depth = n < 0 ? 0 : n === 0 ? Math.min(5, Math.floor(k * 3)) : 5;
      for (let d = depth; d >= 1; d--) { P.rect(p, 44 + d * 2, 14 + d * 2, 232, 118, B); P.rect(p, 45 + d * 2, 15 + d * 2, 230, 116, W); }
      P.rect(p, 44, 14, 232, 118, B); P.rect(p, 45, 15, 230, 116, W);
      for (let y = 16; y < 22; y += 2) P.rect(p, 47, y, 226, 1, B);
      const title = n === 3 ? 'HYPERMEDIA' : 'MY STACK';
      P.rect(p, 160 - P.textWidth(title) / 2 - 4, 15, P.textWidth(title) + 8, 8, W); P.text(p, title, 160 - P.textWidth(title) / 2, 16, B);
      P.rect(p, 45, 23, 230, 1, B);

      if (n === 3) {              // the stack opens out into a web of linked cards
        P.rect(p, CX, CY, CW, CH, W);
        const N = this.nodes, born = (i) => i * 0.28;
        this.links.forEach(([a, b], i) => {
          const start = Math.max(born(a), born(b)) + 0.2, u = RK.clamp((k - start) / 0.5);
          if (u <= 0) return;
          const x0 = CX + N[a][0] + 10, y0 = CY + N[a][1] + 7, x1 = CX + N[b][0] + 10, y1 = CY + N[b][1] + 7;
          P.line(p, x0, y0, RK.lerp(x0, x1, u), RK.lerp(y0, y1, u), B);
          if (u >= 1) { const f = (t * 0.5 + i * 0.37) % 1; P.rect(p, RK.lerp(x0, x1, f) - 1, RK.lerp(y0, y1, f) - 1, 3, 3, B); }
        });
        N.forEach(([x, y], i) => {
          if (k < born(i)) return;
          const pop = k - born(i) < 0.12 ? 1 : 0;
          P.rect(p, CX + x + 2, CY + y + 2, 20 + pop, 14 + pop, B); P.rect(p, CX + x - pop, CY + y - pop, 20 + pop * 2, 14 + pop * 2, B); P.rect(p, CX + x + 1, CY + y + 1, 18, 12, W);
          P.rect(p, CX + x + 1, CY + y + 3, 18, 1, B);
          if (i % 3 === 0) P.disc(p, CX + x + 10, CY + y + 9, 2, B); else if (i % 3 === 1) { P.rect(p, CX + x + 4, CY + y + 6, 12, 1, B); P.rect(p, CX + x + 4, CY + y + 9, 8, 1, B); } else P.dither2(p, CX + x + 4, CY + y + 6, 12, 6, W, B, 0.5);
        });
        return;
      }

      // the top card's picture
      if (n < 0) { if (Math.floor(t * 2) % 2) P.rect(p, 56, 34, 1, 9, B); }
      else if (n === 0) this.blend(p, 0, 0, 0), k < 1.9 && this.cover(p, P, RK.clamp((k - 0.5) / 1.2));
      else if (n === 1) this.blend(p, 0, 0, 0);
      else {
        const period = 3.4, kk = Math.max(0, k - 0.5), turn = Math.floor(kk / period), u = RK.clamp((kk % period) / 0.8);
        this.blend(p, turn % 4, (turn + 1) % 4, kk < 0.01 ? 0 : u);
      }

      // the button
      const bx = 216, by = 106, bw = 46, bh = 15;
      if (n === 1 && k < 1.3) {
        const u = RK.ease(k / 1.1), w = Math.round(bw * u), h = Math.round(bh * u);
        if (w > 2) for (const [x0, y0, x1, y1] of [[bx, by, bx + w, by], [bx + w, by, bx + w, by + h], [bx + w, by + h, bx, by + h], [bx, by + h, bx, by]]) RK.dashed(p, P, x0, y0, x1, y1, B, t * 10);
        P.rect(p, bx + w - 3, by + h, 7, 1, B); P.rect(p, bx + w, by + h - 3, 1, 7, B);
      } else if (n >= 1) {
        const click = n === 2 && ((Math.max(0, k - 0.5) % 3.4) < 0.22) && k > 0.3;
        P.rect(p, bx + 2, by + 2, bw, bh, B); P.rect(p, bx, by, bw, bh, B); P.rect(p, bx + 1, by + 1, bw - 2, bh - 2, click ? B : W);
        P.px(p, bx, by, W); P.px(p, bx + bw - 1, by, W); P.px(p, bx, by + bh - 1, W);
        P.text(p, 'NEXT >', bx + 12, by + 5, click ? W : B);
        // the browse hand
        const u = n === 1 ? RK.ease((k - 1.5) / 1.0) : 1, hx = RK.lerp(150, bx + 26, u), hy = RK.lerp(60, by + 6, u) + (click ? 1 : 0);
        if (n === 2 || k > 1.4) { P.rect(p, hx + 3, hy + 1, 3, 9, W); P.rect(p, hx + 1, hy + 5, 7, 5, W); RK.bitmap(p, P, RK.HAND, hx, hy, B); }
      }

      // the script: three lines of something very close to English
      if (n === 2 && k > 1.6) {
        const lines = ['ON MOUSEUP', '  GO TO NEXT CARD', 'END MOUSEUP'], sx = 54, sy = 32, typed = Math.floor((k - 2.0) * 16);
        P.rect(p, sx + 2, sy + 2, 104, 42, B); P.rect(p, sx, sy, 104, 42, B); P.rect(p, sx + 1, sy + 1, 102, 40, W);
        for (let y = sy + 2; y < sy + 8; y += 2) P.rect(p, sx + 2, y, 100, 1, B);
        P.rect(p, sx + 17, sy + 1, 70, 8, W); P.text(p, 'SCRIPT OF BUTTON', sx + 21, sy + 2, B); P.rect(p, sx + 1, sy + 9, 102, 1, B);
        let used = 0;
        lines.forEach((ln, i) => { const show = Math.max(0, Math.min(ln.length, typed - used)); used += ln.length; if (show > 0) P.text(p, ln.slice(0, show), sx + 6, sy + 14 + i * 8, B); });
        if (typed >= used && Math.floor(t * 2) % 2) P.rect(p, sx + 6 + 11 * 4, sy + 30, 1, 5, B);
      }
      if (n >= 0) P.text(p, n === 2 ? `${(Math.floor(Math.max(0, k - 0.5) / 3.4) + (((Math.max(0, k - 0.5)) % 3.4) > 0.8 ? 1 : 0)) % 4 + 1}/4` : '1/4', 258, 26, B);
    },
    cover(p, P, u) {            // the first card paints itself in, block by block
      const { CX, CY } = this;
      for (let j = 0; j < 14; j++) for (let i = 0; i < 29; i++) if (this.mask[j * 29 + i] >= u) P.rect(p, CX + i * 8, CY + j * 8, Math.min(8, 228 - i * 8), Math.min(8, 106 - j * 8), '#fff');
    },
  },

  // ============================================================
  // FLASH (1996–2020) — a timeline, a stage, and then nothing.
  // cues: tween · shape · weird · dead
  // ============================================================
  flash: {
    label: 'FLASH · 1996', floor: 138,
    order: ['tween', 'shape', 'weird', 'dead'],
    hotspots: [{ x: 0, y: 9, w: 320, h: 40, name: 'timeline', say: ['Everything is a frame. Even your argument.', 'F6. F6. F6. F6.'] }],
    FX: 60, SX: 44, SY: 56, SW: 240, SH: 84,
    build(g, P) {
      P.rect(g, 0, 0, 320, 180, '#b4b4bc');
      // timeline
      P.rect(g, 0, 9, 320, 40, '#e8e8ee'); P.rect(g, 0, 48, 320, 1, '#77777f'); P.rect(g, 0, 9, 58, 40, '#d4d4dc'); P.rect(g, 58, 9, 1, 40, '#8a8a94');
      P.rect(g, 59, 10, 261, 8, '#dadae2');
      for (let f = 0; f < 65; f++) {
        const x = this.FX + f * 4;
        P.rect(g, x, 16, 1, 2, '#8a8a94');
        if (f % 5 === 4) { P.rect(g, x - 3, 19, 4, 27, '#dcdce6'); if (f < 60) P.text(g, String(f + 1), x - 3, 10, '#555560'); }
      }
      ['GUIDE', 'SYMBOL', 'SHAPE'].forEach((nm, i) => { P.text(g, nm, 12, 21 + i * 9, '#33333c'); P.rect(g, 0, 27 + i * 9, 320, 1, '#c0c0ca'); P.rect(g, 4, 21 + i * 9, 5, 5, ['#58c87a', '#6a7cff', '#ff8a4a'][i]); });
      for (let f = 0; f < 65; f++) P.rect(g, this.FX + f * 4 + 3, 19, 1, 27, '#d0d0da');
      // tools
      P.rect(g, 2, 52, 28, 90, '#d6d6de'); RK.frame(g, P, 2, 52, 28, 90, '#8a8a94');
      for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) {
        const x = 5 + c * 12, y = 56 + r * 14, n = r * 2 + c; RK.frame(g, P, x, y, 11, 12, '#a8a8b2'); P.rect(g, x + 1, y + 1, 9, 10, '#ececf2');
        if (n === 0) P.line(g, x + 3, y + 2, x + 7, y + 9, '#111'); else if (n === 1) RK.frame(g, P, x + 2, y + 3, 7, 6, '#111');
        else if (n === 2) { P.disc(g, x + 5, y + 6, 3, '#111'); P.disc(g, x + 5, y + 6, 2, '#ececf2'); } else if (n === 3) P.text(g, 'A', x + 4, y + 4, '#111');
        else if (n === 4) P.line(g, x + 2, y + 9, x + 8, y + 3, '#111'); else if (n === 5) { P.rect(g, x + 3, y + 3, 5, 6, '#2f6fde'); }
        else if (n === 6) P.disc(g, x + 5, y + 6, 3, '#ff6a3d'); else if (n === 7) { P.line(g, x + 2, y + 3, x + 8, y + 3, '#111'); P.line(g, x + 2, y + 9, x + 8, y + 9, '#111'); P.line(g, x + 2, y + 3, x + 8, y + 9, '#111'); }
        else P.rect(g, x + 2 + (n % 3), y + 3 + (n % 2) * 2, 5, 4, ['#ffd23f', '#58c87a', '#e0567a', '#333'][n - 8]);
      }
      // pasteboard, stage, swatches
      P.rect(g, 36, 52, 256, 92, '#8c8c96'); P.rect(g, this.SX + 2, this.SY + 2, this.SW, this.SH, '#6c6c76'); P.rect(g, this.SX, this.SY, this.SW, this.SH, '#ffffff');
      P.rect(g, 296, 52, 22, 90, '#d6d6de'); RK.frame(g, P, 296, 52, 22, 90, '#8a8a94');
      const sw = ['#000', '#444', '#888', '#fff', '#e03030', '#ff6a3d', '#ffd23f', '#58c87a', '#2fb8c8', '#2f6fde', '#6a4ade', '#e0567a'];
      sw.forEach((c, i) => P.rect(g, 299 + (i % 3) * 6, 56 + Math.floor(i / 3) * 6, 5, 5, c));
    },
    init(p, P) {
      const r = P.rng(96);
      this.things = Array.from({ length: 13 }, (_, i) => ({ kind: i % 3, x: 60 + r() * 200, y: 64 + r() * 50, vx: (r() - 0.5) * 70, vy: (r() - 0.5) * 60, r: 3 + r() * 5, c: ['#e03030', '#ff6a3d', '#ffd23f', '#58c87a', '#2fb8c8', '#2f6fde', '#6a4ade', '#e0567a'][i % 8], ph: r() * 6 }));
      this.dots = Array.from({ length: 40 }, () => ({ f: Math.floor(r() * 60), row: Math.floor(r() * 3), d: r() * 1.6 }));
      this.frozen = 0;
    },
    onCue(name, p, P) {
      if (name === 'dead') { this.frozen = Math.floor((World.clock * 12) % 60); const r = P.rng(5); this.things.forEach(o => { o.dy = 0; o.fy = o.y; o.fall = r() * 0.7; }); }
    },
    star(p, P, cx, cy, R, m, rot, c) {      // circle (m=0) to five-pointed star (m=1), scan-filled
      const R2 = Math.ceil(R);
      for (let y = -R2; y <= R2; y++) for (let x = -R2; x <= R2; x++) {
        const d = Math.hypot(x, y); if (d > R) continue;
        const a = Math.atan2(y, x) - rot, w = Math.abs((((a / (Math.PI * 2 / 5)) % 1) + 1) % 1 - 0.5) * 2;
        if (d <= R * RK.lerp(1, 0.42 + 0.58 * w * w, m)) P.px(p, cx + x, cy + y, c);
      }
    },
    animate(p, t, dt, P) {
      const n = RK.idx(this), k = RK.since(this, t), { FX, SX, SY, SW, SH } = this, dead = n === 3;
      const f = dead ? this.frozen : Math.floor((t * 12) % 60), u = f / 59;
      const A = [84, 128], Bp = [262, 128], pos = (v) => [RK.lerp(A[0], Bp[0], v), A[1] - Math.sin(Math.PI * v) * 54];
      const stage1 = n > 0 ? 9 : n === 0 ? k : -1;     // how far the first tween has been built

      // ---- timeline spans + keyframes ----
      if (stage1 >= 2) { const w = Math.round(RK.clamp(stage1 - 2) * 236); P.rect(p, FX, 28, w, 8, '#c9c4f2'); if (w > 12) { P.rect(p, FX + 4, 32, w - 8, 1, '#4a3ad0'); P.px(p, FX + w - 5, 31, '#4a3ad0'); P.px(p, FX + w - 5, 33, '#4a3ad0'); } }
      if (stage1 >= 0) P.disc(p, FX + 1, 32, 1, '#111');
      if (stage1 >= 1) { P.disc(p, FX + 237, 32, 1, '#111'); P.rect(p, FX, 19, 240, 8, 'rgba(88,200,122,0.25)'); P.disc(p, FX + 1, 23, 1, '#111'); }
      if (n >= 1) { const w = n > 1 ? 236 : Math.round(RK.clamp(k - 0.4) * 236); P.rect(p, FX, 37, w, 8, '#c4eccb'); if (w > 12) P.rect(p, FX + 4, 41, w - 8, 1, '#1f8a3c'); P.disc(p, FX + 1, 41, 1, '#111'); if (w >= 236) P.disc(p, FX + 237, 41, 1, '#111'); }
      if (n >= 2) for (const d of this.dots) {
        let y = 23 + d.row * 9;
        if (dead) { const kk = Math.max(0, k - 0.6 - d.d); y += kk * kk * 160; if (y > 176) continue; }
        else if (n === 2 && k < d.d) continue;
        P.disc(p, FX + d.f * 4 + 1, y, 1, dead ? '#55555c' : '#111');
      }
      if (n >= 0 && (stage1 >= 3 || n > 0)) { P.rect(p, FX + f * 4, 10, 4, 8, 'rgba(224,48,48,0.5)'); P.rect(p, FX + f * 4 + 1, 10, 1, 38, '#e03030'); }

      // ---- the stage ----
      RK.clip(p, SX, SY, SW, SH, () => {
        if (n === 2) { const hue = ['#fff4d6', '#e4f4ff', '#ffe4f0', '#e8ffe4'][Math.floor(t * 1.5) % 4]; P.rect(p, SX, SY, SW, SH, hue); for (let i = 0; i < 12; i++) P.rect(p, SX + ((i * 40 + t * 30) % 280) - 20, SY, 8, SH, 'rgba(255,255,255,0.5)'); }
        if (stage1 >= 2) for (let i = 0; i <= 40; i++) { const [x, y] = pos(i / 40); if (i % 2 === 0) P.px(p, x, y, '#58c87a'); }
        if (stage1 >= 0 && stage1 < 3) { P.disc(p, A[0], A[1], 7, '#ff6a3d'); if (stage1 >= 1) { P.disc(p, Bp[0], Bp[1], 7, '#ffb69e'); P.disc(p, Bp[0], Bp[1], 6, '#fff'); } }
        else if (stage1 >= 3 && !dead) {
          for (let g = 4; g >= 1; g--) { const [x, y] = pos(Math.max(0, u - g * 0.035)); P.disc(p, x, y, 7, `rgba(255,106,61,${0.36 - g * 0.07})`); }
          const [x, y] = pos(u), sq = u < 0.06 || u > 0.94 ? 2 : 0;
          P.disc(p, x, y + sq, 7, '#ff6a3d'); P.rect(p, x - 8, y + 5 + sq, 17, sq, '#ff6a3d'); P.px(p, x - 2, y - 3 + sq, '#ffd0bd'); P.px(p, x - 3, y - 2 + sq, '#ffd0bd');
        }
        if (n >= 1 && !dead) { const m = n === 1 && k < 0.6 ? 0 : (Math.sin(u * Math.PI * 2 - Math.PI / 2) + 1) / 2; this.star(p, P, 190, 86, 15, m, t * 0.6, m > 0.5 ? '#e0567a' : '#6a4ade'); }
        if (n >= 2) for (const o of this.things) {
          if (dead) {
            const kk = Math.max(0, k - o.fall); o.fy = Math.min(SY + SH - o.r - 1, o.y + kk * kk * 120);
          } else {
            o.x += o.vx * dt; o.y += o.vy * dt;
            if (o.x < SX + o.r || o.x > SX + SW - o.r) { o.vx *= -1; o.x = RK.clamp(o.x, SX + o.r, SX + SW - o.r); }
            if (o.y < SY + o.r || o.y > SY + SH - o.r) { o.vy *= -1; o.y = RK.clamp(o.y, SY + o.r, SY + SH - o.r); }
            if (n === 2 && k < o.ph * 0.25) continue;
          }
          const yy = dead ? o.fy : o.y, col = dead ? '#8a8a92' : o.c;
          if (o.kind === 0) { P.disc(p, o.x, yy, o.r, col); P.px(p, o.x - 1, yy - 1, '#fff'); }
          else if (o.kind === 1) this.star(p, P, o.x, yy, o.r + 2, 1, dead ? o.ph : t * 2 + o.ph, col);
          else {                 // a dancing stick figure, the mascot of a thousand loading screens
            const s = dead ? 0 : Math.round(Math.sin(t * 8 + o.ph) * 3);
            P.disc(p, o.x, yy - 7, 2, col); P.line(p, o.x, yy - 5, o.x, yy + 1, col); P.line(p, o.x, yy - 3, o.x - 4, yy - 3 - s, col); P.line(p, o.x, yy - 3, o.x + 4, yy - 3 + s, col);
            P.line(p, o.x, yy + 1, o.x - 3 - (s > 0), yy + 6, col); P.line(p, o.x, yy + 1, o.x + 3 + (s < 0), yy + 6, col);
          }
        }
        if (n === 2 && k > 1.2) {  // the preloader that every site had
          const pc = Math.min(99, Math.floor(((t * 22) % 130)));
          P.rect(p, 124, 126, 82, 9, '#222'); P.rect(p, 125, 127, 80, 7, '#fff'); P.rect(p, 126, 128, Math.round(78 * pc / 100), 5, '#2f6fde'); P.text(p, `LOADING ${pc}%`, 140, 118, '#222');
        }
        if (dead) {
          const d = RK.clamp((k - 1.5) / 1.2);
          if (d > 0) P.dither2(p, SX, SY, SW, SH, 'rgba(0,0,0,0)', '#77777f', d);
          if (k > 2.9) {
            P.rect(p, 110, 70, 108, 54, '#3a3a42'); RK.frame(p, P, 110, 70, 108, 54, '#c8c8d0');
            // a plug pulled out of its socket
            P.rect(p, 132, 80, 10, 12, '#c8c8d0'); P.rect(p, 134, 76, 2, 4, '#c8c8d0'); P.rect(p, 138, 76, 2, 4, '#c8c8d0'); P.rect(p, 136, 92, 2, 5, '#c8c8d0');
            P.rect(p, 186, 80, 12, 12, '#c8c8d0'); P.rect(p, 189, 83, 2, 5, '#3a3a42'); P.rect(p, 193, 83, 2, 5, '#3a3a42');
            for (let i = 0; i < 5; i++) if (Math.floor(t * 3 + i) % 3) P.px(p, 150 + i * 7, 86 + (i % 2) * 2, '#ffd23f');
            P.text(p, 'THIS CONTENT IS', 134, 100, '#e8e8ee'); P.text(p, 'NO LONGER SUPPORTED', 126, 108, '#e8e8ee'); P.text(p, '1996 - 2020', 142, 116, '#ffb0a0');
          }
        }
      });

      // the symbol's bounding box follows the author around the stage
      const an = World.anchorOf('authorflat');      // null unless the scene has put her on the stage
      if (an && !dead) {
        const ax = Math.round(an.x / 4), s = { w: 18, h: 36 }, x0 = ax - 10, y0 = this.floor - s.h - 1;
        RK.frame(p, P, x0, y0, s.w + 2, s.h + 3, '#2f9bff');
        for (const [hx, hy] of [[x0, y0], [x0 + s.w + 1, y0], [x0, y0 + s.h + 2], [x0 + s.w + 1, y0 + s.h + 2]]) P.rect(p, hx - 1, hy - 1, 3, 3, '#2f9bff');
        P.rect(p, ax - 3, this.floor, 7, 1, '#111'); P.rect(p, ax, this.floor - 3, 1, 7, '#111');
      }
      if (dead) P.rect(p, 0, 9, 320, 171, `rgba(120,120,128,${0.4 * RK.clamp(k / 1.5)})`);
    },
  },

  // ============================================================
  // ADVENTURE GAME STUDIO (1997) — a room editor.
  // cues: room · walk · hotspot · community
  // ============================================================
  ags: {
    label: 'ADVENTURE GAME STUDIO · 1997', floor: 131,
    order: ['room', 'walk', 'hotspot', 'community'],
    hotspots: [{ x: 0, y: 12, w: 62, h: 130, name: 'project tree', say: 'Rooms, characters, dialogs, inventory. The nouns of a genre, already waiting.' }],
    RX: 66, RY: 12, RW: 250, RH: 128,
    build(g, P) {
      P.rect(g, 0, 0, 320, 180, '#1b1d26');
      P.rect(g, 0, 9, 62, 171, '#272a37'); P.rect(g, 62, 9, 1, 171, '#3c4156');
      const tree = [['GAME', 0, 0], ['ROOMS', 1, 0], ['1 STUDY', 2, 1], ['2 GARDEN', 2, 0], ['CHARACTERS', 1, 0], ['EGO', 2, 0], ['DIALOGS', 1, 0], ['GUIS', 1, 0], ['INVENTORY', 1, 0], ['VIEWS', 1, 0], ['SCRIPTS', 1, 0]];
      tree.forEach(([s, ind, sel], i) => {
        const y = 15 + i * 9;
        if (sel) P.rect(g, 2, y - 2, 58, 9, '#3d5a9e');
        P.rect(g, 4 + ind * 5, y, 3, 3, ind === 2 ? '#e0b040' : '#7f8ab0'); P.text(g, s, 10 + ind * 5, y - 1, sel ? '#ffffff' : '#9aa3c0');
      });
      // empty room canvas: the transparent-checker of a file with nothing in it yet
      const { RX, RY, RW, RH } = this;
      for (let y = 0; y < RH; y += 8) for (let x = 0; x < RW; x += 8) P.rect(g, RX + x, RY + y, Math.min(8, RW - x), 8, ((x + y) / 8) % 2 ? '#2a2d3a' : '#22242f');
      RK.frame(g, P, RX - 1, RY - 1, RW + 2, RH + 2, '#555c78');
    },
    init(p, P) {
      const { RW, RH } = this, mk = () => P.offscreen(RW, RH);
      const L = this.layers = [mk(), mk(), mk(), mk(), mk()];
      let c = L[0].ctx;       // wall and floor
      P.ditherV(c, 0, 0, RW, 84, ['#241840', '#33225a', '#43306c']);
      for (let y = 6; y < 78; y += 12) for (let x = (y / 12) % 2 ? 4 : 10; x < RW; x += 12) { P.px(c, x, y, '#4d3a78'); P.px(c, x, y + 2, '#4d3a78'); P.px(c, x - 1, y + 1, '#4d3a78'); P.px(c, x + 1, y + 1, '#4d3a78'); }
      P.rect(c, 0, 76, RW, 8, '#3b2414'); P.rect(c, 0, 76, RW, 1, '#6a4428');
      P.rect(c, 0, 84, RW, 44, '#5a3a24');
      for (let i = 0, y = 84; y < 128; i++, y += 4 + i) { P.rect(c, 0, y, RW, 1, '#44291a'); for (let x = (i % 2) * 20 - 10; x < RW; x += 44 + i * 6) P.rect(c, x, y, 1, 5 + i, '#44291a'); }
      c = L[1].ctx;           // window
      P.rect(c, 150, 12, 60, 50, '#7a5a3a'); P.ditherV(c, 154, 16, 52, 42, ['#070a22', '#141a48', '#2a2a66']);
      P.disc(c, 192, 28, 6, '#f4ecc8'); P.px(c, 190, 26, '#d8ceaa'); P.px(c, 194, 30, '#d8ceaa');
      for (const [x, y] of [[160, 22], [172, 34], [166, 46], [182, 50], [200, 44], [178, 20]]) P.px(c, x, y, '#c8d0ff');
      P.rect(c, 179, 16, 2, 42, '#7a5a3a'); P.rect(c, 154, 36, 52, 2, '#7a5a3a');
      for (let i = 0; i < 9; i++) { P.rect(c, 144 + i, 10, 1, 56 - i * 2, i % 2 ? '#8a2a3a' : '#a83a4a'); P.rect(c, 215 - i, 10, 1, 56 - i * 2, i % 2 ? '#8a2a3a' : '#a83a4a'); }
      P.rect(c, 142, 8, 76, 3, '#b08a3a');
      c = L[2].ctx;           // door
      P.rect(c, 220, 20, 26, 64, '#2a1a10'); P.rect(c, 222, 22, 22, 62, '#6a4428'); RK.frame(c, P, 225, 26, 16, 22, '#4a2c18'); RK.frame(c, P, 225, 52, 16, 26, '#4a2c18'); P.rect(c, 239, 54, 2, 3, '#e0b040');
      c = L[3].ctx;           // bookshelf
      const r = P.rng(12);
      P.rect(c, 6, 12, 50, 72, '#4a2c18'); P.rect(c, 8, 14, 46, 68, '#21120a');
      for (let y = 15; y < 76; y += 17) { let x = 9; while (x < 51) { const bw = 2 + Math.floor(r() * 3), bh = 10 + Math.floor(r() * 5); P.rect(c, x, y + 14 - bh, bw, bh, ['#8a2f2f', '#2f5a8a', '#6a8a2f', '#b08a3a', '#5a2f7a', '#2f7a6a'][Math.floor(r() * 6)]); x += bw + (r() < 0.15 ? 2 : 0); } P.rect(c, 8, y + 14, 46, 2, '#4a2c18'); }
      c = L[4].ctx;           // rug, desk, beige computer, lamp
      for (let y = -8; y <= 8; y++) { const w = Math.round(Math.sqrt(64 - y * y) * 6); P.rect(c, 150 - w, 108 + y, w * 2, 1, Math.abs(y) > 5 ? '#7a2a3a' : y % 2 ? '#9a3a4a' : '#b04a5a'); }
      P.rect(c, 70, 66, 62, 4, '#6a4428'); P.rect(c, 70, 66, 62, 1, '#8a5c38'); P.rect(c, 72, 70, 3, 22, '#4a2c18'); P.rect(c, 127, 70, 3, 22, '#4a2c18'); P.rect(c, 76, 70, 20, 12, '#5a3820');
      P.rect(c, 96, 46, 22, 18, '#cfc8b0'); P.rect(c, 98, 48, 18, 13, '#0c1a14'); P.rect(c, 102, 64, 10, 2, '#a8a090'); P.rect(c, 94, 62, 26, 2, '#b8b09c');
      P.rect(c, 80, 58, 6, 8, '#3a3a46'); P.rect(c, 82, 48, 2, 10, '#3a3a46'); P.rect(c, 78, 44, 10, 5, '#e0b040');
      // walkable area, pre-dithered
      const w = this.walkable = mk();
      for (let y = 88; y < 126; y++) { const inset = Math.round(10 + (126 - y) * 0.5); for (let x = inset; x < RW - inset; x++) if ((x + y) % 2 === 0) P.px(w.ctx, x, y, '#4f8dff'); }
      for (let x = 30; x < RW - 30; x++) P.px(w.ctx, x, 88, '#bcd6ff');
      // other people's rooms, for the community shot
      const th = this.thumbs = P.offscreen(RW, RH), rr = P.rng(77);
      this.thumbAt = [];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
        const x = 4 + i * 41, y = 4 + j * 31, wall = ['#3a2858', '#1c4a4a', '#5a2a2a', '#22324e', '#4a4420', '#2a4a2a', '#4a2a4a'][Math.floor(rr() * 7)], fl = ['#5a3a24', '#3a3a46', '#6a5a3a', '#2a3a2a'][Math.floor(rr() * 4)];
        P.rect(th.ctx, x, y, 38, 28, '#000'); P.rect(th.ctx, x + 1, y + 1, 36, 17, wall); P.rect(th.ctx, x + 1, y + 18, 36, 9, fl);
        const wx = x + 4 + Math.floor(rr() * 22); P.rect(th.ctx, wx, y + 4, 9, 9, rr() < 0.5 ? '#101838' : '#8ac8ff'); if (rr() < 0.6) P.rect(th.ctx, x + 28 - Math.floor(rr() * 20), y + 8, 6, 10, '#2a1a10');
        const cx = x + 6 + Math.floor(rr() * 26), cc = ['#d8434a', '#2e7a78', '#e0b040', '#7fd8ff', '#c79bff'][Math.floor(rr() * 5)];
        P.rect(th.ctx, cx, y + 17, 3, 5, cc); P.rect(th.ctx, cx, y + 14, 3, 3, '#f0c8a0'); P.rect(th.ctx, cx, y + 22, 1, 3, '#222'); P.rect(th.ctx, cx + 2, y + 22, 1, 3, '#222');
        this.thumbAt.push({ x, y, d: rr() * 2.6 });
      }
    },
    animate(p, t, dt, P) {
      const n = RK.idx(this), k = RK.since(this, t), { RX, RY, RW, RH } = this, ctx = p.drawingContext;
      if (n < 0) { if (Math.floor(t * 2) % 2) RK.frame(p, P, RX + 96, RY + 50, 58, 28, '#6a7090'); P.text(p, 'NEW ROOM', RX + 110, RY + 62, '#6a7090'); return; }
      RK.clip(p, RX, RY, RW, RH, () => {
        this.layers.forEach((L, i) => {
          const u = n > 0 ? 1 : RK.ease((k - i * 0.8) / 0.6);
          if (u <= 0) return;
          ctx.globalAlpha = u; ctx.drawImage(L.canvas, RX, RY - Math.round((1 - u) * 14)); ctx.globalAlpha = 1;
        });
        if (n > 0 || k > 4.2) {     // the lamp and the monitor come on once the room is furnished
          P.glow(p, RX + 83, RY + 52, 16 + Math.round(p.noise(t * 5) * 2), '#ffcc66', 0.32);
          for (let i = 0; i < 4; i++) P.rect(p, RX + 100, RY + 50 + i * 3, 4 + ((Math.floor(t * 3) + i * 5) % 11), 1, '#3ff0a0');
          if (Math.floor(t * 2) % 2) P.rect(p, RX + 100, RY + 59, 2, 1, '#3ff0a0');
        }
        if (n >= 1 && n < 3) {
          const u = n > 1 ? 1 : RK.ease(k / 1.6);
          ctx.globalAlpha = n > 1 ? 0.35 : 0.75; ctx.drawImage(this.walkable.canvas, 0, 0, Math.round(RW * u), RH, RX, RY, Math.round(RW * u), RH); ctx.globalAlpha = 1;
          if (n === 1 && u < 1) P.rect(p, RX + Math.round(RW * u), RY + 86, 1, 42, '#ffffff');
          if (n === 1 && k > 1.6) P.sign(p, 'WALKABLE AREA 1', RX + 92, RY + 116, '#bcd6ff', '#0a1430', '#4f8dff');
        }
        if (n === 2) {
          const spots = [[6, 12, 50, 72, 'BOOKSHELF', '#58c87a'], [96, 46, 22, 18, 'COMPUTER', '#2fd8e8'], [150, 12, 60, 50, 'WINDOW', '#ffd23f'], [220, 20, 26, 64, 'DOOR', '#ff6a5a']];
          const cur = Math.floor(Math.max(0, k - 2.6) / 1.4) % 4;
          spots.forEach(([x, y, w, h, name, c], i) => {
            if (k < i * 0.55) return;
            const hot = k > 2.6 && i === cur;
            ctx.globalAlpha = hot ? 0.5 : 0.28; P.rect(p, RX + x, RY + y, w, h, c); ctx.globalAlpha = 1;
            RK.frame(p, P, RX + x, RY + y, w, h, c);
            P.sign(p, `${i + 1} ${name}`, RX + x + 1, RY + y + h - 8, hot && Math.floor(t * 4) % 2 ? '#ffffff' : c, '#0a0710');
          });
          if (k > 2.2) {              // the cursor makes its rounds
            const kk = Math.max(0, k - 2.6), a = spots[cur], b = spots[(cur + 1) % 4], u = RK.ease(((kk % 1.4) - 0.9) / 0.5);
            const cx = RX + RK.lerp(a[0] + a[2] / 2, b[0] + b[2] / 2, u), cy = RY + RK.lerp(a[1] + a[3] / 2, b[1] + b[3] / 2, u);
            P.rect(p, cx - 4, cy, 9, 1, '#fff'); P.rect(p, cx, cy - 4, 1, 9, '#fff'); P.rect(p, cx, cy, 1, 1, '#000');
          }
        }
        if (n === 3) {
          P.rect(p, RX, RY, RW, RH, `rgba(12,12,20,${0.75 * RK.clamp(k / 0.6)})`);
          for (const th of this.thumbAt) {
            if (k < th.d + 0.4) continue;
            ctx.drawImage(this.thumbs.canvas, th.x, th.y, 38, 28, RX + th.x, RY + th.y, 38, 28);
            if (k - th.d - 0.4 < 0.15) P.rect(p, RX + th.x, RY + th.y, 38, 28, 'rgba(255,255,255,0.8)');
          }
        }
      });
    },
  },
};
