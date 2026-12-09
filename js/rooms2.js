/* ============================================================
   rooms2.js  (PER DECK — part 2 of 2, loaded after rooms.js)
   inform (2006) · twine (2009) · bitsy (2017) · lineup ·
   terminal (2025) · outputs
   ============================================================ */

Object.assign(ROOMS, {

  // ============================================================
  // INFORM 7 (2006) — an open book: sentences on the left page
  // (the narration box sits there), the world they make on the right.
  // cues: i1 · i2 · i3 · problem · genre
  // ============================================================
  inform: {
    label: 'INFORM 7 · 2006', floor: 168,
    order: ['i1', 'i2', 'i3', 'problem', 'genre'],
    ROBOT: ['..XXXXX..', '..X.X.X..', '..XXXXX..', '...XXX...', '.XXXXXXX.', 'X.XXXXX.X', 'X.XXXXX.X', '..XXXXX..', '..X...X..', '.XX...XX.'],
    build(g, P) {
      P.ditherV(g, 0, 0, 320, 180, ['#2a1a12', '#3c2618', '#2a1a12']);
      for (let y = 4; y < 180; y += 7) P.rect(g, 0, y, 320, 1, '#33201a');
      P.rect(g, 6, 11, 308, 164, '#1a0e0a'); P.rect(g, 8, 12, 304, 161, '#6a2a2a');
      for (let i = 0; i < 3; i++) { P.rect(g, 11 + i, 14 + i, 148 - i, 156, i === 2 ? '#f6eed8' : '#d8ccae'); P.rect(g, 161, 14 + i, 148 - i, 156, i === 2 ? '#f6eed8' : '#d8ccae'); }
      P.ditherH(g, 146, 16, 13, 154, ['#f6eed8', '#cfc2a0']); P.ditherH(g, 161, 16, 13, 154, ['#cfc2a0', '#f6eed8']);
      P.rect(g, 159, 14, 2, 158, '#8a7a5a');
      P.text(g, 'SOURCE', 20, 19, '#8a6a4a'); P.text(g, 'WORLD', 176, 19, '#8a6a4a'); P.rect(g, 176, 27, 122, 1, '#c8b890');
      ['#c8452e', '#e0a030', '#58a070', '#4a78b8', '#8a5aa8'].forEach((c, i) => { P.rect(g, 308, 22 + i * 16, 5, 12, c); P.rect(g, 308, 22 + i * 16, 5, 1, '#fff8e8'); });
    },
    init(p, P) { const r = P.rng(6); this.motes = Array.from({ length: 18 }, () => ({ x: r() * 320, y: r() * 180, v: 2 + r() * 4 })); },
    box(p, P, x, y, w, h, label, u, fill = '#fffaf0') {
      if (u <= 0) return;
      const ww = Math.round(w * u), hh = Math.round(h * u), x0 = Math.round(x + (w - ww) / 2), y0 = Math.round(y + (h - hh) / 2);
      P.rect(p, x0 + 2, y0 + 2, ww, hh, '#d8ccae'); P.rect(p, x0, y0, ww, hh, '#5a3a2a'); P.rect(p, x0 + 1, y0 + 1, ww - 2, hh - 2, fill);
      if (u >= 1) P.text(p, label, x + w / 2 - P.textWidth(label) / 2, y + 3, '#5a3a2a');
    },
    animate(p, t, dt, P) {
      const n = RK.idx(this), k = RK.since(this, t), ink = '#5a3a2a';
      // a ribbon bookmark and the dust in the lamplight
      for (let i = 0; i < 26; i++) P.rect(p, 244 + Math.round(Math.sin(t * 1.2 + i * 0.25) * (i / 14)), 150 + i, 4, 1, i % 2 ? '#b83a3a' : '#c8452e');
      for (const m of this.motes) { m.y -= m.v * dt; if (m.y < 0) m.y = 180; P.px(p, m.x + Math.sin(t + m.y * 0.1) * 2, m.y, 'rgba(255,230,180,0.35)'); }
      if (n < 0) { if (Math.floor(t * 2) % 2) P.rect(p, 178, 36, 1, 7, ink); return; }
      const pop = (d) => (n > 0 && d === 0 ? 1 : RK.ease((k - d) / 0.35));
      const shake = n === 3 && k < 0.5 ? Math.round(Math.sin(k * 50) * 2 * (1 - k / 0.5)) : 0;
      const u1 = n > 0 ? 1 : pop(0.9), u2 = n > 1 ? 1 : n === 1 ? pop(1.5) : 0, u3 = n > 2 ? 1 : n === 2 ? RK.clamp((k - 1.3) / 0.7) : 0;
      // the map the sentences have made so far
      if (n === 4) {
        const ug = RK.ease((k - 0.4) / 0.4), uc = RK.ease((k - 0.9) / 0.4);
        if (ug > 0) P.rect(p, 197, 54, 1, 8, ink); if (uc > 0) P.rect(p, 197, 84, 1, 8, ink);
        this.box(p, P, 176, 34, 44, 20, 'LIBRARY', ug, '#eef0fa'); this.box(p, P, 176, 92, 44, 20, 'CELLAR', uc, '#e8e4dc');
      }
      this.box(p, P, 176 + shake, 62, 44, 22, 'STUDY', u1);
      if (u2 > 0) { const w = Math.round(32 * RK.clamp((n > 1 ? 9 : k - 1.0) / 0.5)); P.rect(p, 220, 72, w, 1, ink); if (w >= 32) P.text(p, 'E', 234, 65, '#8a6a4a'); }
      this.box(p, P, 252 + shake, 62, 44, 22, 'GARDEN', u2, '#eef6e4');
      if (u3 > 0) {
        const drop = u3 >= 1 ? 0 : Math.round((1 - u3) * (1 - u3) * -40), bob = u3 >= 1 ? Math.round(Math.sin(t * 2.5)) * 0 + (Math.floor(t * 1.5) % 2) : 0;
        RK.bitmap(p, P, this.ROBOT, 270 + shake, 71 + drop - bob + (n === 3 ? 0 : 0), '#c8452e');
        if (Math.floor(t * 3) % 2) P.px(p, 273 + shake, 72 + drop - bob, '#ffe08a');
        if (n === 2 && k > 2.0 && k < 2.5) for (let i = 0; i < 6; i++) P.px(p, 274 + Math.cos(i) * (k - 2) * 24, 76 + Math.sin(i) * (k - 2) * 24, '#e0a030');
      }
      if (n === 3) {                 // the compiler reads like English right up until it doesn't
        P.dither2(p, 164, 30, 144, 100, 'rgba(0,0,0,0)', '#f6eed8', 0.5);
        const u = RK.ease(k / 0.25), x = 178 + shake, y = 42;
        if (u > 0) {
          P.rect(p, x + 2, y + 2, 116, 62, '#d8ccae'); P.rect(p, x, y, 116, 62, '#b82a1a'); P.rect(p, x + 2, y + 2, 112, 58, '#fff4ea'); RK.frame(p, P, x + 3, y + 3, 110, 56, '#b82a1a');
          P.text(p, 'PROBLEM.', x + 9, y + 9, '#b82a1a');
          P.rect(p, x + 96, y + 8, 9, 9, '#b82a1a'); P.text(p, '!', x + 99, y + 10, '#fff4ea');
          const r = P.rng(9);
          for (let j = 0; j < 5; j++) { let cx = x + 9; const shown = RK.clamp((k - 0.4 - j * 0.25) / 0.25); for (let w = 0; w < 6 && cx < x + 100; w++) { const ww = 4 + Math.floor(r() * 12); if (shown > w / 6) P.rect(p, cx, y + 22 + j * 7, Math.min(ww, x + 104 - cx), 2, j === 1 && w > 0 && w < 4 ? '#b82a1a' : '#9a8a78'); cx += ww + 3; } }
        }
      }
      if (n === 4) {                 // …and what all of it compiles to: a parser, a prompt, one genre
        P.rect(p, 176, 118, 122, 1, '#c8b890'); P.text(p, 'STORY', 176, 122, '#8a6a4a');
        const cmds = ['> GREET ROBOT', '> ASK ROBOT WHY', '> EXAMINE ROBOT'], kk = Math.max(0, k - 1.4), turn = Math.floor(kk / 3.2) % 3, tk = kk % 3.2, r = P.rng(20 + turn);
        const typed = Math.floor(tk * 12);
        P.text(p, cmds[turn].slice(0, typed), 176, 132, '#2a1a10');
        if (typed < cmds[turn].length ? true : Math.floor(t * 2) % 2 && tk > 2.6) P.rect(p, 176 + Math.min(typed, cmds[turn].length) * 4, 132, 3, 5, '#2a1a10');
        for (let j = 0; j < 3; j++) if (tk > 1.5 + j * 0.25) { let cx = 176; for (let w = 0; w < 7 && cx < 286; w++) { const ww = 5 + Math.floor(r() * 14); P.rect(p, cx, 142 + j * 6, Math.min(ww, 296 - cx), 2, '#9a8a78'); cx += ww + 3; } }
      }
    },
  },

  // ============================================================
  // TWINE (2009) — the story is the map.
  // cues: start · link · web · publish
  // ============================================================
  twine: {
    label: 'TWINE · 2009', floor: 134,
    order: ['start', 'link', 'web', 'publish'],
    hotspots: [{ x: 0, y: 10, w: 320, h: 124, name: 'story map', say: ['Every box is a passage. Every arrow is a decision somebody wrote.', 'It looks like a conspiracy wall because it is one.'] }],
    build(g, P) {
      P.rect(g, 0, 0, 320, 180, '#15273d');
      for (let x = 0; x < 320; x += 16) P.rect(g, x, 0, 1, 180, '#1b3250');
      for (let y = 0; y < 180; y += 16) P.rect(g, 0, y, 320, 1, '#1b3250');
    },
    init(p, P) {
      const r = P.rng(2009), cell = (c, rw) => ({ x: 14 + c * 38, y: 14 + rw * 24 });
      const N = this.nodes = [
        Object.assign(cell(0, 2), { label: 'START', parent: -1, cue: 0, at: 0.2 }),
        Object.assign(cell(1, 2), { label: 'DOOR', parent: 0, cue: 1, at: 0.8 }),
        Object.assign(cell(2, 1), { label: 'HALL', parent: 1, cue: 1, at: 2.0 }),
        Object.assign(cell(2, 3), { label: 'WINDOW', parent: 1, cue: 1, at: 2.6 }),
      ];
      const used = new Set(['0,2', '1,2', '2,1', '2,3']), free = [];
      for (let c = 0; c < 8; c++) for (let rw = 0; rw < 5; rw++) if (!used.has(c + ',' + rw) && r() < 0.74) free.push(cell(c, rw));
      free.sort((a, b) => Math.hypot(a.x - 14, a.y - 62) - Math.hypot(b.x - 14, b.y - 62));
      free.forEach((c, i) => {
        let best = 0, bd = 1e9;
        N.forEach((m, j) => { const d = Math.hypot(m.x - c.x, m.y - c.y) + r() * 14; if (d < bd) { bd = d; best = j; } });
        N.push({ x: c.x + Math.round(r() * 6 - 3), y: c.y + Math.round(r() * 6 - 3), label: '', parent: best, cue: 2, at: 0.3 + i * 0.17, broken: i === 9, w1: 6 + Math.floor(r() * 16), w2: 4 + Math.floor(r() * 14) });
      });
      this.extra = []; for (let i = 0; i < 7; i++) { const a = 4 + Math.floor(r() * (N.length - 4)), b = 4 + Math.floor(r() * (N.length - 4)); if (a !== b) this.extra.push([a, b]); }
      this.copies = Array.from({ length: 9 }, (_, i) => ({ a: i * 0.7 + r(), d: r() * 3 }));
    },
    animate(p, t, dt, P) {
      const n = RK.idx(this), k = RK.since(this, t), N = this.nodes;
      if (n < 0) return;
      const fold = n === 3 ? RK.ease((k - 0.2) / 1.5) : 0;
      const born = (m) => (m.cue < n ? 1 : m.cue > n ? 0 : RK.clamp((k - m.at) / 0.18));
      const pos = (m) => ({ x: RK.lerp(m.x, 145, fold), y: RK.lerp(m.y, 62, fold) });
      if (fold < 1) {
        const link = (a, b, u, c) => { const A = pos(a), B = pos(b); if (u > 0) { P.line(p, A.x + 15, A.y + 9, RK.lerp(A.x + 15, B.x + 15, u), RK.lerp(A.y + 9, B.y + 9, u), c); if (u >= 1 && fold === 0) { const mx = (A.x + B.x) / 2 + 15, my = (A.y + B.y) / 2 + 9, an = Math.atan2(B.y - A.y, B.x - A.x); P.line(p, mx, my, mx - Math.cos(an - 0.6) * 4, my - Math.sin(an - 0.6) * 4, c); P.line(p, mx, my, mx - Math.cos(an + 0.6) * 4, my - Math.sin(an + 0.6) * 4, c); } } };
        N.forEach((m) => { if (m.parent >= 0) link(N[m.parent], m, m.cue < n ? 1 : m.cue > n ? 0 : RK.clamp((k - m.at + 0.45) / 0.4), m.broken ? '#ff6a5a' : '#8fb4e8'); });
        if (n >= 2) this.extra.forEach(([a, b], i) => link(N[a], N[b], n > 2 ? 1 : RK.clamp((k - 4.6 - i * 0.2) / 0.4), '#5a80b8'));
        N.forEach((m, i) => {
          const u = born(m); if (u <= 0) return;
          const q = pos(m), s = 1 - fold * 0.7, w = Math.max(3, Math.round(30 * s)), h = Math.max(2, Math.round(18 * s)), fresh = m.cue === n && k - m.at < 0.5;
          P.rect(p, q.x + 2, q.y + 2, w, h, '#0c1828'); P.rect(p, q.x, q.y, w, h, m.broken ? '#ff6a5a' : fresh ? '#ffd23f' : '#5f7fa8'); P.rect(p, q.x + 1, q.y + 1, w - 2, h - 2, '#ffffff');
          if (fold > 0.2) return;
          P.rect(p, q.x + 1, q.y + 1, w - 2, 6, m.broken ? '#ffd0c8' : '#cfe0f6');
          if (m.label) P.text(p, m.label, q.x + 3, q.y + 2, '#1b3250'); else P.rect(p, q.x + 3, q.y + 3, 12, 2, '#6f8fb8');
          P.rect(p, q.x + 3, q.y + 9, m.w1 || 20, 1, '#9aa4b8'); P.rect(p, q.x + 3, q.y + 12, m.w2 || 14, 1, '#9aa4b8'); if (m.label) P.rect(p, q.x + 3, q.y + 15, 9, 1, '#2f6fde');
          if (i === 0) { P.rect(p, q.x - 3, q.y - 3, 7, 7, '#58c87a'); P.rect(p, q.x - 1, q.y - 1, 3, 3, '#fff'); }
        });
        if (n === 2 && k > 2) {       // a reader, finding one way through
          const kk = (k - 2) * 1.6, hop = Math.floor(kk), f = RK.ease(kk % 1);
          let cur = 0; const r = P.rng(5 + Math.floor(hop / 9));
          const step = (c) => { const kids = N.map((m, i) => (m.parent === c ? i : -1)).filter(i => i >= 0 && born(N[i]) >= 1); return kids.length ? kids[Math.floor(r() * kids.length)] : 0; };
          for (let i = 0; i < hop % 9; i++) cur = step(cur);
          const nx = step(cur), A = N[cur], B = N[nx];
          P.disc(p, RK.lerp(A.x, B.x, f) + 15, RK.lerp(A.y, B.y, f) + 9, 3, '#ffd23f'); P.disc(p, RK.lerp(A.x, B.x, f) + 15, RK.lerp(A.y, B.y, f) + 9, 1, '#fff');
        }
      }
      if (n === 3 && k > 1.5) {       // the whole map folds into one file you can hand to anyone
        const u = RK.ease((k - 1.5) / 0.4), x = 144, y = 44 - Math.round(Math.sin(t * 2) * 2), w = Math.round(32 * u), h = Math.round(40 * u);
        for (const c of this.copies) {
          const life = ((k - 2.2 - c.d) % 4 + 4) % 4; if (k < 2.2 + c.d) continue;
          const d = life * 34, cx = 160 + Math.cos(c.a) * d, cy = 64 + Math.sin(c.a) * d * 0.55;
          P.rect(p, cx - 3, cy - 4, 7, 9, '#8fb4e8'); P.rect(p, cx - 2, cy - 3, 5, 7, '#fff'); P.rect(p, cx - 1, cy - 1, 3, 1, '#2f6fde'); P.rect(p, cx - 1, cy + 1, 3, 1, '#9aa4b8');
        }
        P.rect(p, x + 3, y + 3, w, h, '#0c1828'); P.rect(p, x, y, w, h, '#ffd23f'); P.rect(p, x + 1, y + 1, w - 2, h - 2, '#ffffff');
        if (u >= 1) {
          P.rect(p, x + 22, y, 10, 10, '#15273d'); for (let i = 0; i < 10; i++) P.rect(p, x + 22, y + i, i + 1, 1, '#cfe0f6'); P.line(p, x + 22, y, x + 31, y + 9, '#ffd23f');
          P.text(p, '<>', x + 5, y + 6, '#2f6fde');
          for (let j = 0; j < 5; j++) P.rect(p, x + 5, y + 15 + j * 4, [20, 14, 22, 10, 18][j], 1, j % 2 ? '#2f6fde' : '#9aa4b8');
          P.sign(p, 'STORY.HTML', 141, y + 46, '#ffd23f', '#0c1828', '#5f7fa8');
        }
      }
    },
  },

  // ============================================================
  // BITSY (2017) — 8x8 pixels, 16x16 tiles, three colours.
  // cues: draw · walk · talk · palette
  // ============================================================
  bitsy: {
    label: 'BITSY · 2017', floor: 150,
    order: ['draw', 'walk', 'talk', 'palette'],
    GX: 24, GY: 26,
    MAP: ['################', '#..............#', '#.pp........bb.#', '#..............#', '#......tt......#', '#..............#', '#..............#', '#..............#', '#..............#', '#.pp...........#', '#..........pp..#', '#..............#', '#..............#', '#..............#', '#..............#', '#######d########'],
    TILES: {
      '#': ['XXXXXXXX', 'X...X...', 'X...X...', 'XXXXXXXX', '..X...X.', '..X...X.', 'XXXXXXXX', 'X...X...'],
      p: ['...X....', '.X.X.X..', '..XXX...', '.X.X.X..', '...X....', '..XXX...', '..XXX...', '..XXX...'],
      b: ['XXXXXXXX', 'X.X.XX.X', 'X.X.XX.X', 'XXXXXXXX', 'XX.X.X.X', 'XX.X.X.X', 'XXXXXXXX', 'X......X'],
      t: ['........', '........', 'XXXXXXXX', 'XXXXXXXX', '.X....X.', '.X....X.', '.X....X.', '........'],
      d: ['XXXXXXXX', 'X......X', 'X......X', 'X......X', 'X....X.X', 'X......X', 'X......X', 'X......X'],
    },
    PALS: [['#0052cc', '#809fff', '#ffffff'], ['#2b1a3a', '#c86bb0', '#ffe9a8'], ['#103a2a', '#5fbf7f', '#fff5d0'], ['#3a1a10', '#e08040', '#ffffff'], ['#1a1a1a', '#8a8a8a', '#ffd23f']],
    PATH: [[3, 6], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6], [9, 6], [10, 6], [10, 7]],
    build(g, P) {
      P.rect(g, 0, 0, 320, 180, '#dcdcf0');
      const panel = (x, y, w, h, title) => { P.rect(g, x + 2, y + 2, w, h, '#b8b8d4'); P.rect(g, x, y, w, h, '#ffffff'); P.rect(g, x, y, w, 9, '#6767b2'); P.text(g, title, x + 3, y + 2, '#ffffff'); P.rect(g, x + w - 8, y + 2, 5, 5, '#a8a8e0'); };
      panel(20, 14, 136, 144, 'ROOM'); panel(168, 14, 86, 98, 'PAINT'); panel(262, 14, 50, 98, 'COLORS'); panel(168, 118, 144, 44, 'FIND ROOM');
      P.text(g, 'BG', 268, 46, '#6767b2'); P.text(g, 'TILE', 284, 46, '#6767b2'); P.text(g, 'SPRITE', 268, 80, '#6767b2');
    },
    room(p, P, x, y, s, pal, withTiles) {
      P.rect(p, x, y, 16 * s, 16 * s, pal[0]);
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
        const ch = this.MAP[j][i]; if (ch === '.') continue;
        if (withTiles) RK.bitmap(p, P, this.TILES[ch], x + i * 8, y + j * 8, pal[1]); else P.rect(p, x + i * s, y + j * s, s, s, pal[1]);
      }
    },
    animate(p, t, dt, P) {
      const n = RK.idx(this), k = RK.since(this, t), { GX, GY } = this;
      const pi = n === 3 ? Math.floor(k / 1.5) % this.PALS.length : 0, pal = this.PALS[pi], beat = Math.floor(t * 2.5) % 2;
      this.room(p, P, GX, GY, 8, pal, true);
      // which sprite the paint tool is showing, and how much of it exists yet
      const bits = []; RK.AV1.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'X') bits.push([i, j]); }));
      const drawn = n < 0 ? 0 : n === 0 ? Math.min(bits.length, Math.floor(k / 0.085)) : bits.length;
      const showCat = n === 2, sprite = showCat ? (beat ? RK.CAT1 : RK.CAT2) : (n >= 1 && beat ? RK.AV2 : RK.AV1);
      // paint grid
      const px = 176, py = 30;
      P.rect(p, px, py, 73, 73, '#c8c8e0');
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        let on = sprite[j][i] === 'X';
        if (n <= 0) on = bits.findIndex(b => b[0] === i && b[1] === j) > -1 && bits.findIndex(b => b[0] === i && b[1] === j) < drawn;
        P.rect(p, px + 1 + i * 9, py + 1 + j * 9, 8, 8, on ? pal[2] : pal[0]);
      }
      if (n === 0 && drawn < bits.length) { const [i, j] = bits[drawn]; RK.frame(p, P, px + i * 9, py + j * 9, 10, 10, '#ffd23f'); P.line(p, px + i * 9 + 6, py + j * 9 + 4, px + i * 9 + 13, py + j * 9 - 3, '#333'); }
      // palette
      P.rect(p, 268, 30, 13, 13, '#333'); P.rect(p, 269, 31, 11, 11, pal[0]); P.rect(p, 284, 30, 13, 13, '#333'); P.rect(p, 285, 31, 11, 11, pal[1]); P.rect(p, 268, 64, 13, 13, '#333'); P.rect(p, 269, 65, 11, 11, pal[2]);
      if (n === 3) RK.frame(p, P, 266, 28 + (Math.floor(t * 3) % 2), 33, 17, '#ffd23f');
      // other tiny rooms
      for (let i = 0; i < 4; i++) { const q = this.PALS[(pi + i + 1) % this.PALS.length]; this.room(p, P, 174 + i * 35, 129, 2, q, false); P.rect(p, 174 + i * 35 + 6 + ((Math.floor(t + i) * 4) % 18), 129 + 12 + (i * 5) % 12, 2, 2, q[2]); RK.frame(p, P, 173 + i * 35, 128, 34, 34, i === 0 && n === 3 ? '#ffd23f' : '#6767b2'); }
      // the cat, and the avatar, in the room
      const cx = GX + 11 * 8, cy = GY + 7 * 8;
      if (n >= 1) { RK.bitmap(p, P, beat ? RK.CAT1 : RK.CAT2, cx, cy, pal[2]); if (n === 2 && Math.floor(t * 3) % 2) P.text(p, '!', cx + 3, cy - 7, pal[2]); }
      if (drawn > 0) {
        let tile = this.PATH[0];
        if (n === 1) tile = this.PATH[Math.min(this.PATH.length - 1, Math.floor(Math.max(0, k - 0.6) / 0.32))];
        else if (n === 2) tile = this.PATH[this.PATH.length - 1];
        else if (n === 3) { const loop = [[10, 7], [10, 6], [9, 6], [8, 6], [8, 5], [9, 5], [10, 5], [10, 6]]; tile = loop[Math.floor(k / 0.5) % loop.length]; }
        const ax = GX + tile[0] * 8, ay = GY + tile[1] * 8;
        if (n === 0) bits.slice(0, drawn).forEach(([i, j]) => P.px(p, ax + i, ay + j, pal[2])); else RK.bitmap(p, P, beat ? RK.AV2 : RK.AV1, ax, ay, pal[2]);
      }
    },
  },

  // ============================================================
  // LINE-UP — the same author, as each tool draws her.
  // cues: line · afford · blank
  // ============================================================
  lineup: {
    label: 'THE AUTHOR, EIGHT WAYS', floor: 96,
    order: ['line', 'afford', 'blank'],
    NAMES: ['LOGO', 'CARD', 'FLASH', 'AGS', 'INFORM', 'TWINE', 'BITSY', 'AGENT'],
    YEARS: ['1967', '1987', '1996', '1997', '2006', '2009', '2017', '2025'],
    UNITS: ['A TURTLE', 'A CARD', 'A FRAME', 'A ROOM', 'A NOUN', 'A PASSAGE', 'A TILE', '?'],
    fx: (i) => 6 + i * 39,
    build(g, P) {
      P.ditherV(g, 0, 0, 320, 180, ['#07060f', '#0e0c1e', '#16122a', '#0e0c1e']);
      P.rect(g, 0, 118, 320, 1, '#2a2444');
      for (let x = 0; x < 320; x += 4) P.px(g, x, 120, '#1c1834');
    },
    inside(p, P, i, x, y, t) {
      if (i === 0) { P.rect(p, x, y, 34, 60, '#03100a'); for (let a = 0; a < 40; a++) { const an = a / 40 * Math.PI * 2; if (a / 40 < (t * 0.25) % 1.2) P.px(p, x + 17 + Math.cos(an) * 10, y + 34 + Math.sin(an) * 10, '#7dffa0'); } const an = Math.min(1, (t * 0.25) % 1.2) * Math.PI * 2; RK.turtleShape(p, P, x + 17 + Math.cos(an) * 10, y + 34 + Math.sin(an) * 10, an * 180 / Math.PI + 90, '#eafff0'); }
      else if (i === 1) { P.rect(p, x, y, 34, 60, '#ffffff'); for (let yy = 2; yy < 8; yy += 2) P.rect(p, x + 2, y + yy, 30, 1, '#000'); P.dither2(p, x, y + 56, 34, 4, '#fff', '#000', 0.5); P.rect(p, x, y + 56, 34, 1, '#000'); }
      else if (i === 2) { P.rect(p, x, y, 34, 60, '#ffffff'); P.rect(p, x, y, 34, 7, '#e4e4ec'); P.rect(p, x + 2, y + 2, 30, 3, '#c9c4f2'); P.rect(p, x + 2 + Math.floor((t * 8) % 30), y, 1, 7, '#e03030'); }
      else if (i === 3) { P.rect(p, x, y, 34, 44, '#33225a'); P.rect(p, x, y + 44, 34, 16, '#5a3a24'); P.rect(p, x, y + 44, 34, 1, '#7a5234'); P.rect(p, x + 20, y + 8, 10, 12, '#101838'); P.px(p, x + 26, y + 11, '#f4ecc8'); }
      else if (i === 4) { P.rect(p, x, y, 34, 60, '#f6eed8'); for (let j = 0; j < 4; j++) P.rect(p, x + 3, y + 8 + j * 5, [24, 18, 26, 12][j], 1, '#c8b890'); P.text(p, 'YOURSELF', x + 2, y + 34, '#5a3a2a'); P.rect(p, x + 2, y + 41, 31, 1, '#c8452e'); P.text(p, '>', x + 3, y + 48, '#5a3a2a'); if (Math.floor(t * 2) % 2) P.rect(p, x + 8, y + 48, 3, 5, '#5a3a2a'); }
      else if (i === 5) { P.rect(p, x, y, 34, 60, '#15273d'); P.line(p, x + 17, y + 36, x + 6, y + 54, '#8fb4e8'); P.line(p, x + 17, y + 36, x + 28, y + 54, '#8fb4e8'); P.rect(p, x + 4, y + 22, 26, 16, '#5f7fa8'); P.rect(p, x + 5, y + 23, 24, 14, '#fff'); P.rect(p, x + 5, y + 23, 24, 6, '#cfe0f6'); P.text(p, 'YOU', x + 11, y + 24, '#1b3250'); P.rect(p, x + 7, y + 31, 16, 1, '#9aa4b8'); P.rect(p, x + 7, y + 34, 10, 1, '#2f6fde'); P.rect(p, x + 2, y + 52, 9, 6, '#fff'); P.rect(p, x + 23, y + 52, 9, 6, '#fff'); }
      else if (i === 6) { P.rect(p, x, y, 34, 60, '#0052cc'); for (let a = 0; a < 34; a += 8) { RK.frame(p, P, x + a + 1, y + 52, 7, 7, '#809fff'); } RK.bitmap(p, P, Math.floor(t * 2.5) % 2 ? RK.AV1 : RK.AV2, x + 9, y + 34, '#ffffff', 2); }
      else { P.rect(p, x, y, 34, 60, '#0c0c11'); P.rect(p, x + 3, y + 46, 28, 9, '#17171f'); RK.frame(p, P, x + 3, y + 46, 28, 9, '#4a4a5c'); P.text(p, '>', x + 6, y + 48, '#e0a070'); if (Math.floor(t * 2) % 2) P.rect(p, x + 11, y + 48, 3, 5, '#e8e6e0'); }
    },
    animate(p, t, dt, P) {
      const n = RK.idx(this), k = RK.since(this, t, 0.3);
      if (n < 0) return;
      for (let i = 0; i < 8; i++) {
        const x = this.fx(i), y = 40, shown = i < 7 ? (n > 0 || k > i * 0.3) : n === 2;
        if (!shown) { if (i === 7) { for (const [x0, y0, x1, y1] of [[x, y, x + 33, y], [x + 33, y, x + 33, y + 59], [x + 33, y + 59, x, y + 59], [x, y + 59, x, y]]) RK.dashed(p, P, x0, y0, x1, y1, '#3a3458', t * 4); } continue; }
        RK.clip(p, x, y, 34, 60, () => this.inside(p, P, i, x, y, t + i));
        if (i === 7) {               // no canvas of its own: faint ghosts of every other form pass through
          const g = Math.floor(t * 1.6) % 7, c = 'rgba(232,230,224,0.35)', cx = x + 17, cy = y + 24;
          if (g === 0) RK.turtleShape(p, P, cx, cy, t * 90, c); else if (g === 1) RK.frame(p, P, cx - 9, cy - 7, 18, 14, c); else if (g === 2) P.disc(p, cx, cy, 6, c);
          else if (g === 3) { P.rect(p, cx - 2, cy - 8, 4, 4, c); P.rect(p, cx - 3, cy - 3, 6, 9, c); } else if (g === 4) P.text(p, 'YOU', cx - 5, cy - 2, c); else if (g === 5) { RK.frame(p, P, cx - 8, cy - 5, 16, 10, c); P.rect(p, cx - 8, cy - 5, 16, 3, c); } else RK.bitmap(p, P, RK.AV1, cx - 4, cy - 4, c);
        }
        const hot = n === 1 && Math.floor(k / 0.45) % 7 === i, col = n === 2 ? (i === 7 ? '#ffcc44' : '#4a4470') : hot ? '#ffffff' : n === 1 ? '#ffcc44' : '#8a7ac8';
        RK.frame(p, P, x - 1, y - 1, 36, 62, col); if (n >= 1 && (i < 7 || n === 2)) RK.frame(p, P, x - 2, y - 2, 38, 64, col);
        P.text(p, this.NAMES[i], x + 17 - P.textWidth(this.NAMES[i]) / 2, y - 10, col); P.text(p, this.YEARS[i], x + 9, y + 66, n === 2 && i < 7 ? '#3a3458' : '#6a5fa0');
        if (n >= 1 && (i < 7 || n === 2) && (n === 2 || k > i * 0.25)) { const u = this.UNITS[i], w = P.textWidth(u) + 4; P.rect(p, x + 17 - w / 2, y + 76, w, 9, i === 7 ? '#ffcc44' : n === 2 ? '#2a2444' : '#f2eadb'); P.text(p, u, x + 19 - w / 2, y + 78, i === 7 ? '#0a0814' : n === 2 ? '#6a5fa0' : '#0a0814'); }
      }
    },
    front(p, t, dt, P) {
      const an = World.anchorOf('authorflat');
      if (an && this.cue) { const ax = Math.round(an.x / 4); RK.frame(p, P, ax - 10, 59, 20, 39, '#2f9bff'); P.rect(p, ax - 3, 96, 7, 1, '#111'); }
      if (this.cue === 'blank') for (let i = 0; i < 7; i++) P.rect(p, this.fx(i), 40, 34, 60, 'rgba(7,6,15,0.66)');
    },
  },

  // ============================================================
  // THE AGENT (2025) — a terminal, and code seen from a distance.
  // cues: prompt · docs · build · loop · near · far · tree · menu
  // ============================================================
  terminal: {
    label: 'CLAUDE CODE / CODEX · 2025', floor: 140,
    order: ['prompt', 'docs', 'build', 'loop', 'near', 'far', 'tree', 'menu'],
    hotspots: [{ x: 0, y: 9, w: 320, h: 10, name: 'title bar', say: 'A terminal. The oldest interface in the building, back as the newest.' }],
    COL: ['#c792ea', '#e8e6e0', '#9ece6a', '#7aa2f7', '#565f89', '#e0af68'],
    DOCS: ['PROMPT', 'DRAFT', 'NOTES', 'ART REFS'],
    build(g, P) {
      P.rect(g, 0, 0, 320, 180, '#0c0c11');
      P.rect(g, 0, 9, 320, 10, '#17171f'); P.rect(g, 0, 19, 320, 1, '#2a2a38');
      P.disc(g, 8, 14, 2, '#5a5a6c'); P.disc(g, 16, 14, 2, '#5a5a6c'); P.disc(g, 24, 14, 2, '#5a5a6c');
      P.text(g, '~/PERSONAL-GAMES', 128, 12, '#6a6a80');
    },
    init(p, P) {
      const r = P.rng(2025);
      // one "file" of code as token runs: [indent, [[width, colour], …]]
      const line = () => { const ind = Math.floor(r() * 4), toks = []; if (r() < 0.12) return [0, []]; for (let i = 0, nn = 1 + Math.floor(r() * 5); i < nn; i++) toks.push([1 + Math.floor(r() * 9), Math.floor(r() * 5)]); return [ind, toks]; };
      this.code = Array.from({ length: 64 }, line);
      this.files = Array.from({ length: 7 }, () => Array.from({ length: 54 }, line));
      this.fnames = ['MAIN', 'SEA', 'MONSTER', 'INBOX', 'HUD', 'AUDIO', 'TESTS'];
      this.acts = Array.from({ length: 40 }, () => ({ kind: Math.floor(r() * 3), w: 14 + Math.floor(r() * 50), rows: 1 + Math.floor(r() * 3) }));
      this.bub = Array.from({ length: 14 }, () => ({ x: r() * 130, y: r() * 90, v: 5 + r() * 9 }));
      this.env = Array.from({ length: 5 }, (_, i) => ({ x: r() * 140, y: 30 + i * 13, v: 9 + r() * 12, ph: r() * 6 }));
      this.tree = { kids: ['SCENES', 'ENGINE', 'GAME', 'GFX', 'AUDIO', 'TESTS'], leaves: [3, 2, 4, 3, 2, 5] };
    },
    doc(p, P, x, y, label, c = '#e8e6e0') {
      P.rect(p, x, y, 16, 20, c); P.rect(p, x + 11, y, 5, 5, '#0c0c11'); for (let i = 0; i < 5; i++) P.rect(p, x + 11, y + i, i + 1, 1, '#9a98a0');
      for (let j = 0; j < 4; j++) P.rect(p, x + 3, y + 7 + j * 3, [10, 8, 10, 6][j], 1, '#6a6a80');
      if (label) P.text(p, label, x + 20, y + 8, '#9a98a8');
    },
    stream(p, P, x, y, w, rows, t, speed = 2.2) {        // the transcript of an agent at work, as marks rather than words
      const head = Math.floor(t * speed), start = Math.max(0, head - rows + 1);
      let yy = y;
      for (let i = start; i <= head && yy < y + rows * 8; i++) {
        const a = this.acts[i % this.acts.length], c = ['#7aa2f7', '#9ece6a', '#e0af68'][a.kind], fresh = i === head;
        P.disc(p, x + 2, yy + 2, 1, fresh && Math.floor(t * 6) % 2 ? '#ffffff' : c);
        P.rect(p, x + 7, yy + 1, Math.min(w - 8, a.w), 2, '#8a8aa0');
        if (a.kind === 1) for (let j = 0; j < a.rows; j++) { yy += 4; P.rect(p, x + 7, yy + 1, 2, 2, '#9ece6a'); P.rect(p, x + 11, yy + 1, Math.min(w - 14, 10 + ((i * 7 + j * 13) % 40)), 2, '#3f6a3a'); }
        else if (a.kind === 2 && !fresh) { P.px(p, x + w - 6, yy + 3, '#9ece6a'); P.px(p, x + w - 5, yy + 4, '#9ece6a'); P.px(p, x + w - 4, yy + 3, '#9ece6a'); P.px(p, x + w - 3, yy + 2, '#9ece6a'); }
        yy += 7;
      }
    },
    game(p, P, x, y, t, reveal) {           // the thing being made: a small sea, an inbox, some monsters
      const w = 140, h = 100, rows = Math.round(h * reveal);
      P.rect(p, x - 2, y - 10, w + 4, h + 12, '#2a2a38'); P.text(p, 'PREVIEW', x + 1, y - 8, '#8a8aa0'); P.rect(p, x, y, w, h, '#05050a');
      if (rows <= 0) return;
      RK.clip(p, x, y, w, rows, () => {
        P.ditherV(p, x, y, w, h, ['#0a2a4a', '#0a1e3c', '#081430', '#050a1e']);
        for (let i = 0; i < w; i++) P.px(p, x + i, y + 12 + Math.round(Math.sin(i * 0.18 + t * 2) * 1.5), '#6fb8e8');
        const bx = x + 26 + Math.sin(t * 0.8) * 8, by = y + 8 + Math.round(Math.sin(t * 2) * 1.5);
        P.rect(p, bx, by, 16, 4, '#e8c070'); P.rect(p, bx + 2, by + 4, 12, 2, '#b8904a'); P.rect(p, bx + 7, by - 8, 1, 8, '#e8e6e0'); P.rect(p, bx + 8, by - 7, 5, 4, '#e0567a');
        for (const b of this.bub) { b.y -= b.v * 0.016; if (b.y < 14) b.y = 96; P.px(p, x + b.x + Math.sin(t * 3 + b.y) * 1.5, y + b.y, 'rgba(180,220,255,0.5)'); }
        for (const e of this.env) {
          const ex = x + ((e.x - t * e.v) % 170 + 170) % 170 - 15, ey = y + e.y + Math.round(Math.sin(t * 2 + e.ph) * 3);
          P.rect(p, ex, ey, 11, 7, '#f2eadb'); P.line(p, ex, ey, ex + 5, ey + 3, '#a85a6a'); P.line(p, ex + 10, ey, ex + 5, ey + 3, '#a85a6a');
          for (let j = 0; j < 3; j++) for (let s = 0; s < 6; s++) P.px(p, ex + 2 + j * 3 + Math.round(Math.sin(t * 4 + s * 0.8 + j + e.ph)), ey + 7 + s, '#c86bb0');
          P.px(p, ex + 3, ey + 4, '#111'); P.px(p, ex + 7, ey + 4, '#111');
        }
        P.rect(p, x + 2, y + h - 9, 60, 7, 'rgba(0,0,0,0.6)'); P.text(p, 'UNREAD 1024', x + 4, y + h - 8, '#ffd23f');
      });
      if (reveal < 1) P.rect(p, x, y + rows, w, 1, '#9ece6a');
    },
    codeLine(p, P, ln, x, y, s, h, alpha = 1) {
      let cx = x + ln[0] * 2 * s;
      for (const [w, c] of ln[1]) { if (cx > 320) break; p.drawingContext.globalAlpha = alpha; P.rect(p, cx, y, Math.max(1, Math.round(w * s)), h, this.COL[c]); cx += (w + 1) * s; }
      p.drawingContext.globalAlpha = 1;
    },
    minimap(p, P, t, alpha, hi) {
      for (let f = 0; f < 7; f++) {
        const x = 14 + f * 43;
        p.drawingContext.globalAlpha = alpha; P.text(p, this.fnames[f], x, 24, '#8a8aa0'); P.rect(p, x, 31, 36, 1, '#2a2a38'); p.drawingContext.globalAlpha = 1;
        this.files[f].forEach((ln, j) => {
          const pat = (j + f * 7) % 18 < 5 ? ((j + f * 7 - (j + f * 7) % 18) / 18 + f) % 3 : -1;
          if (hi >= 0 && pat === hi) P.rect(p, x - 1, 34 + j * 2, 38, 2, ['rgba(255,210,63,0.35)', 'rgba(111,232,255,0.35)', 'rgba(255,155,208,0.35)'][hi]);
          this.codeLine(p, P, ln, x, 34 + j * 2, 1, 1, alpha * (hi >= 0 && pat !== hi ? 0.4 : 1));
        });
      }
    },
    graph(p, P, t, k, dim) {
      const T = this.tree, root = [160, 30], kx = (i) => 30 + i * 52, ink = dim ? '#3a3a4c' : '#8a8aa0';
      T.kids.forEach((nm, i) => {
        const u = RK.ease((k - 0.3 - i * 0.12) / 0.4); if (u <= 0) return;
        P.line(p, root[0], root[1] + 5, RK.lerp(root[0], kx(i), u), RK.lerp(root[1] + 5, 58, u), ink);
        if (u < 1) return;
        const w = P.textWidth(nm) + 6; P.rect(p, kx(i) - w / 2, 58, w, 9, dim ? '#17171f' : '#22222e'); RK.frame(p, P, kx(i) - w / 2, 58, w, 9, ink); P.text(p, nm, kx(i) - w / 2 + 3, 60, dim ? '#5a5a6c' : '#e8e6e0');
        for (let j = 0; j < T.leaves[i]; j++) {
          const lx = kx(i) - (T.leaves[i] - 1) * 5 + j * 10, ly = 84 + (j % 2) * 12, lu = RK.clamp((k - 1.2 - i * 0.1 - j * 0.08) / 0.3);
          if (lu <= 0) continue;
          P.line(p, kx(i), 67, lx, ly, dim ? '#2a2a38' : '#4a4a5c');
          const tested = k > 2.6 + (i * 3 + j) * 0.16, bad = i === 2 && j === 1, fixed = k > 7.2;
          const c = dim ? '#3a3a4c' : !tested ? '#6a6a80' : bad && !fixed ? '#f7768e' : '#9ece6a';
          P.rect(p, lx - 3, ly - 3, 7, 7, c); P.rect(p, lx - 2, ly - 2, 5, 5, '#0c0c11'); if (tested) P.rect(p, lx - 1, ly - 1, 3, 3, c);
          if (bad && tested && !fixed && !dim) {   // one red leaf: the place where a person has to read, judge, and say more
            if (Math.floor(t * 4) % 2) RK.frame(p, P, lx - 5, ly - 5, 11, 11, '#f7768e');
            if (k > 5.4) { const hx = RK.lerp(250, lx + 2, RK.ease((k - 5.4) / 1.0)), hy = RK.lerp(124, ly + 4, RK.ease((k - 5.4) / 1.0)); P.rect(p, hx + 3, hy + 1, 3, 9, '#0c0c11'); RK.bitmap(p, P, RK.HAND, hx, hy, '#ffd23f'); }
          }
        }
      });
      P.rect(p, root[0] - 13, root[1] - 5, 27, 11, dim ? '#17171f' : '#ffcc44'); P.text(p, 'GAME', root[0] - 7, root[1] - 2, dim ? '#5a5a6c' : '#0c0c11');
      if (!dim) { const total = 19, done = Math.min(total, Math.max(0, Math.floor((k - 2.6) / 0.16))), pass = k > 7.2 ? done : Math.max(0, done - (done > 7 ? 1 : 0)); P.text(p, `TESTS ${String(pass).padStart(2, '0')}/${total}`, 132, 124, pass === total ? '#9ece6a' : '#8a8aa0'); }
    },
    animate(p, t, dt, P) {
      const n = RK.idx(this), k = RK.since(this, t), ctx = p.drawingContext;
      if (n <= 0) {                   // an empty prompt, waiting
        const a = Math.floor(t * 6) % 6; for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3; P.px(p, 20 + Math.cos(an) * 4, 132 + Math.sin(an) * 4, i === a ? '#e0a070' : '#3a3a4c'); }
        P.text(p, n === 0 ? 'READY' : '', 30, 130, '#5a5a6c');
        return;
      }
      if (n === 1 || n === 2) {       // what goes in: prompts, drafts, documentation
        this.DOCS.forEach((d, i) => { const u = n > 1 ? 1 : RK.ease((k - 0.3 - i * 0.55) / 0.5); if (u > 0) this.doc(p, P, Math.round(RK.lerp(-60, 12, u)), 28 + i * 27, d); });
        if (n === 1 && k > 2.6) for (let i = 0; i < 4; i++) for (let s = 0; s < 5; s++) { const f = ((t * 0.9 + s * 0.2 + i * 0.13) % 1); P.px(p, RK.lerp(78, 150, f), 38 + i * 27 + Math.sin(f * 6 + i) * 2, `rgba(224,160,112,${1 - f})`); }
      }
      if (n === 2) {                  // what comes out: a playable prototype
        this.stream(p, P, 78, 26, 78, 14, Math.max(0, k - 0.3));
        this.game(p, P, 168, 34, t, RK.clamp((k - 1.2) / 5));
      }
      if (n === 1) { P.rect(p, 166, 24, 144, 112, '#101016'); RK.frame(p, P, 166, 24, 144, 112, '#2a2a38'); if (Math.floor(t * 2) % 2) P.rect(p, 172, 30, 3, 5, '#5a5a6c'); }
      if (n === 3) {                  // tools, in a loop, toward a goal
        this.stream(p, P, 12, 26, 120, 14, k);
        const N = [[232, 40, 'READ', '#7aa2f7'], [284, 112, 'WRITE', '#9ece6a'], [180, 112, 'RUN', '#e0af68']], per = 0.9, kk = k / per, leg = Math.floor(kk) % 3, f = RK.ease(kk % 1);
        for (let i = 0; i < 3; i++) { const A = N[i], B = N[(i + 1) % 3]; RK.dashed(p, P, A[0], A[1], B[0], B[1], '#3a3a4c', -t * 8, 3, 3); }
        N.forEach(([x, y, nm, c], i) => { const hit = i === leg && (kk % 1) < 0.3, w = P.textWidth(nm) + 10; P.rect(p, x - w / 2, y - 7, w, 15, hit ? c : '#17171f'); RK.frame(p, P, x - w / 2, y - 7, w, 15, c); P.text(p, nm, x - w / 2 + 5, y - 2, hit ? '#0c0c11' : c); });
        const A = N[leg], B = N[(leg + 1) % 3]; P.disc(p, RK.lerp(A[0], B[0], f), RK.lerp(A[1], B[1], f), 3, '#ffffff'); P.glow(p, RK.lerp(A[0], B[0], f), RK.lerp(A[1], B[1], f), 9, '#ffcc44', 0.5);
        P.disc(p, 232, 88, 9, '#2a2418'); RK.frame(p, P, 220, 83, 25, 11, '#ffcc44'); P.rect(p, 221, 84, 23, 9, '#17140c'); P.text(p, 'GOAL', 225, 86, '#ffcc44');
        P.text(p, `LOOP ${String(Math.floor(kk / 3) + 1).padStart(2, '0')}`, 216, 26, '#6a6a80');
      }
      if (n === 4) {                  // close reading: one line, every token
        const s = 10, y0 = 72;
        for (let j = -3; j <= 3; j++) this.codeLine(p, P, this.code[10 + j], 14, y0 + j * 17, s / 3.2, 9, j === 0 ? 1 : 0.22);
        RK.frame(p, P, 8, y0 - 4, 304, 17, '#ffcc44');
        if (Math.floor(t * 2) % 2) P.rect(p, 14 + Math.round(((t * 14) % 280)), y0 - 2, 2, 13, '#ffffff');
        P.text(p, 'LINE 011', 12, y0 - 13, '#ffcc44');
      }
      if (n === 5) {                  // …and then step back until the file is a texture and the project is a pattern
        const z = RK.ease(k / 2.6);
        if (z < 1) {
          const s = RK.lerp(3.1, 0.5, z), pitch = RK.lerp(17, 2, z), y0 = RK.lerp(72, 34 + 20, z), x0 = RK.lerp(14, 14, z);
          ctx.globalAlpha = 1 - RK.clamp((z - 0.8) / 0.2);
          this.code.forEach((ln, j) => { const y = y0 + (j - 10) * pitch; if (y > 20 && y < 140) this.codeLine(p, P, ln, x0, y, s, Math.max(1, Math.round(pitch * 0.55)), 1); });
          ctx.globalAlpha = 1;
        }
        if (z > 0.8) this.minimap(p, P, t, RK.clamp((z - 0.8) / 0.2), k > 4.2 ? Math.floor((k - 4.2) / 1.6) % 3 : -1);
      }
      if (n === 6) this.graph(p, P, t, k, false);
      if (n === 7) this.graph(p, P, t, 99, true);
    },
  },

  // ============================================================
  // OUTPUTS — the most predictable thing, eight times; then not.
  // cues: same · shape      mood: gallery (dimmed behind images)
  // ============================================================
  outputs: {
    label: 'DEFAULTS', floor: 140,
    order: ['same', 'shape'],
    tile: (i) => ({ x: 16 + (i % 4) * 74, y: i < 4 ? 20 : 76 }),
    build(g, P) {
      P.ditherV(g, 0, 0, 320, 180, ['#1a1a22', '#22222c', '#1a1a22']);
      for (let x = 0; x < 320; x += 8) for (let y = 0; y < 180; y += 8) P.px(g, x, y, '#2c2c38');
    },
    init(p, P) { const r = P.rng(8); this.conf = Array.from({ length: 16 }, () => ({ x: r() * 64, y: r() * 44, v: 6 + r() * 10, c: Math.floor(r() * 4) })); },
    dflt(p, P, x, y, t) {            // the house style of no one in particular
      P.ditherV(p, x, y, 64, 44, ['#7b5cff', '#6a6cff', '#5a8cff']);
      P.rect(p, x + 3, y + 3, 6, 2, '#fff'); P.rect(p, x + 44, y + 3, 5, 2, 'rgba(255,255,255,0.6)'); P.rect(p, x + 52, y + 2, 9, 4, '#fff');
      P.rect(p, x + 14, y + 11, 36, 4, '#fff'); P.rect(p, x + 20, y + 17, 24, 2, 'rgba(255,255,255,0.7)');
      P.rect(p, x + 24, y + 22, 16, 6, '#fff'); P.rect(p, x + 23, y + 23, 18, 4, '#fff'); P.rect(p, x + 28, y + 24, 8, 2, '#7b5cff');
      for (let i = 0; i < 3; i++) { P.rect(p, x + 5 + i * 19, y + 32, 16, 9, 'rgba(255,255,255,0.85)'); P.rect(p, x + 7 + i * 19, y + 34, 3, 3, '#7b5cff'); P.rect(p, x + 7 + i * 19, y + 38, 10, 1, '#a8a8d8'); }
      const s = Math.floor(t * 2) % 2; P.px(p, x + 11, y + 12 - s, '#ffe9a8'); P.px(p, x + 10, y + 13 - s, '#ffe9a8'); P.px(p, x + 12, y + 13 - s, '#ffe9a8'); P.px(p, x + 11, y + 14 - s, '#ffe9a8');
    },
    mine: [
      (p, P, x, y, t) => {            // a sea of unread mail
        P.ditherV(p, x, y, 64, 44, ['#0a2a4a', '#081430', '#050a1e']);
        for (let i = 0; i < 64; i++) P.px(p, x + i, y + 8 + Math.round(Math.sin(i * 0.3 + t * 2)), '#6fb8e8');
        const bx = x + 12 + Math.sin(t) * 5; P.rect(p, bx, y + 4, 10, 3, '#e8c070'); P.rect(p, bx + 4, y, 1, 4, '#fff'); P.rect(p, bx + 5, y + 1, 3, 2, '#e0567a');
        for (let i = 0; i < 3; i++) { const ex = x + ((70 + i * 26 - t * (8 + i * 3)) % 80 + 80) % 80 - 8, ey = y + 16 + i * 8; P.rect(p, ex, ey, 8, 5, '#f2eadb'); P.px(p, ex + 4, ey + 2, '#a85a6a'); for (let s = 0; s < 4; s++) { P.px(p, ex + 1 + Math.round(Math.sin(t * 4 + s)), ey + 5 + s, '#c86bb0'); P.px(p, ex + 6 + Math.round(Math.sin(t * 4 + s + 2)), ey + 5 + s, '#c86bb0'); } }
      },
      (p, P, x, y, t) => {            // a bookshop that is secretly a filesystem
        P.rect(p, x, y, 64, 44, '#3a2416'); const r = P.rng(3);
        for (let j = 0; j < 3; j++) { for (let i = 2; i < 62;) { const w = 2 + Math.floor(r() * 2); P.rect(p, x + i, y + 3 + j * 11, w, 8, ['#8a2f2f', '#2f5a8a', '#6a8a2f', '#b08a3a', '#5a2f7a', '#2f7a6a'][Math.floor(r() * 6)]); i += w + (r() < 0.2 ? 2 : 0); } P.rect(p, x, y + 11 + j * 11, 64, 2, '#5a3820'); }
        P.rect(p, x, y + 36, 64, 8, '#22140c'); RK.bitmap(p, P, Math.floor(t * 1.5) % 2 ? RK.CAT1 : RK.CAT2, x + 44, y + 28, '#f2eadb'); P.glow(p, x + 14, y + 30, 10, '#ffcc66', 0.4); P.text(p, '$ LS', x + 3, y + 38, '#9ece6a');
      },
      function (p, P, x, y, t) {      // a birthday game for exactly one person
        P.rect(p, x, y, 64, 44, '#14323a');
        for (let i = 0; i < 9; i++) { const c = ['#e0567a', '#ffd23f', '#58c87a', '#7fd8ff'][i % 4]; P.rect(p, x + 2 + i * 7, y + 2 + (i % 2), 5, 1, c); P.rect(p, x + 3 + i * 7, y + 3 + (i % 2), 3, 1, c); P.px(p, x + 4 + i * 7, y + 4 + (i % 2), c); }
        P.rect(p, x + 18, y + 30, 28, 9, '#f2eadb'); P.rect(p, x + 18, y + 33, 28, 2, '#e0567a'); P.rect(p, x + 23, y + 23, 18, 7, '#f2eadb'); P.rect(p, x + 23, y + 26, 18, 1, '#ffd23f');
        for (let i = 0; i < 4; i++) { P.rect(p, x + 25 + i * 4, y + 19, 1, 4, '#7fd8ff'); P.px(p, x + 25 + i * 4, y + 18 - (Math.floor(t * 5 + i) % 2), '#ffd23f'); }
        for (const c of this.conf) { const yy = (c.y + t * c.v) % 44; P.px(p, x + c.x + Math.sin(t * 2 + c.y) * 2, y + yy, ['#e0567a', '#ffd23f', '#58c87a', '#7fd8ff'][c.c]); }
      },
      (p, P, x, y, t) => {            // a quilt
        const pal = ['#c8452e', '#e0a030', '#f2eadb', '#2e7a78', '#5a2f7a'];
        for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const a = pal[(i + j * 2 + Math.floor(t * 0.7 + (i * 3 + j) * 0.3)) % 5], b = pal[(i * 2 + j + 3) % 5]; P.rect(p, x + 2 + i * 10, y + 2 + j * 10, 10, 10, a); for (let d = 0; d < 10; d++) P.rect(p, x + 2 + i * 10 + ((i + j) % 2 ? d : 0), y + 2 + j * 10 + d, (i + j) % 2 ? 10 - d : d, 1, b); }
        for (let i = 0; i <= 6; i++) RK.dashed(p, P, x + 2 + i * 10, y + 2, x + 2 + i * 10, y + 42, '#fff8e8', t * 3);
      },
      (p, P, x, y, t) => {            // a scrub-jay's day
        P.ditherV(p, x, y, 64, 30, ['#8fd0f0', '#c8e8f4', '#f4ecc8']); P.rect(p, x, y + 30, 64, 14, '#e8d8a8');
        for (const [bx, bw] of [[4, 14], [26, 10], [44, 16]]) { P.disc(p, x + bx + bw / 2, y + 28, bw / 2, '#5a8a4a'); P.disc(p, x + bx + bw / 2 - 2, y + 26, bw / 3, '#7aa85a'); }
        const hop = Math.abs(Math.sin(t * 3)) * 4, jx = x + 12 + ((t * 6) % 44);
        P.rect(p, jx, y + 31 - hop, 5, 3, '#3a78d8'); P.rect(p, jx + 4, y + 29 - hop, 3, 3, '#3a78d8'); P.px(p, jx + 7, y + 30 - hop, '#333'); P.rect(p, jx - 3, y + 32 - hop, 3, 1, '#2a58a8'); P.rect(p, jx + 1, y + 33 - hop, 3, 1, '#c8c8d0');
      },
      (p, P, x, y, t) => {            // a map made for one household
        P.rect(p, x, y, 64, 44, '#e8e0c8');
        for (let c = 0; c < 4; c++) for (let a = 0; a < 40; a++) { const an = a / 40 * Math.PI * 2; P.px(p, x + 22 + Math.cos(an) * (5 + c * 5) * 1.3, y + 22 + Math.sin(an) * (4 + c * 4), '#b8a880'); }
        P.dither2(p, x + 36, y + 6, 20, 14, 'rgba(0,0,0,0)', '#58a070', 0.5); P.dither2(p, x + 8, y + 28, 16, 10, 'rgba(0,0,0,0)', '#58a070', 0.5);
        for (let i = 0; i < 3; i++) { const px = x + [44, 14, 30][i], drop = Math.max(0, 1 - ((t * 0.6 + i * 0.4) % 2)) * 10; P.disc(p, px, y + [12, 32, 24][i] - 3 - drop, 2, '#c8452e'); P.px(p, px, y + [12, 32, 24][i] - drop, '#c8452e'); }
      },
      (p, P, x, y, t) => {            // a parser game
        P.rect(p, x, y, 64, 44, '#f6eed8'); const r = P.rng(12);
        for (let j = 0; j < 4; j++) { let cx = x + 4; for (let w = 0; w < 5 && cx < x + 56; w++) { const ww = 4 + Math.floor(r() * 9); P.rect(p, cx, y + 5 + j * 5, Math.min(ww, x + 60 - cx), 2, '#9a8a78'); cx += ww + 2; } }
        const cmd = '> ASK ROBOT WHY', n = Math.floor((t * 5) % 24); P.text(p, cmd.slice(0, n), x + 4, y + 30, '#2a1a10'); if (Math.floor(t * 2) % 2) P.rect(p, x + 4 + Math.min(n, cmd.length) * 4, y + 30, 3, 5, '#2a1a10');
      },
      (p, P, x, y, t) => {            // a very model of a modern narrator bot
        P.rect(p, x, y, 64, 44, '#1a1020'); P.rect(p, x, y + 36, 64, 8, '#5a3820'); P.glow(p, x + 32, y + 22, 18, '#ffe9a8', 0.35);
        const open = 8 + Math.round((Math.sin(t * 0.8) + 1) * 9);
        for (let i = 0; i < 32 - open; i++) { const c = i % 3 ? '#a82a3a' : '#7a1a2a'; P.rect(p, x + i, y, 1, 36, c); P.rect(p, x + 63 - i, y, 1, 36, c); }
        P.rect(p, x, y, 64, 4, '#e0b040');
        for (let i = 0; i < 3; i++) { const ny = y + 28 - ((t * 7 + i * 9) % 22), nx = x + 26 + i * 6 + Math.round(Math.sin(t * 2 + i) * 2); P.rect(p, nx, ny, 2, 2, '#ffe9a8'); P.rect(p, nx + 1, ny - 4, 1, 4, '#ffe9a8'); P.px(p, nx + 2, ny - 4, '#ffe9a8'); }
      },
    ],
    animate(p, t, dt, P) {
      const n = RK.idx(this), k = RK.since(this, t);
      if (n < 0) return;
      for (let i = 0; i < 8; i++) {
        const { x, y } = this.tile(i);
        if (n === 0 && k < i * 0.32) continue;
        const arrive = 0.5 + i * 0.5, u = n > 0 ? RK.clamp((k - arrive) / 0.45) : 0;
        P.rect(p, x + 2, y + 2, 64, 44, '#0a0a10');
        RK.clip(p, x, y, 64, 44, () => {
          if (u < 1) this.dflt(p, P, x, y, t + i * 0.01);
          if (u > 0) RK.clip(p, x, y, 64, Math.round(44 * u), () => this.mine[i].call(this, p, P, x, y, t + i));
        });
        if (u > 0 && u < 1) P.rect(p, x, y + Math.round(44 * u), 64, 1, '#ffffff');
        RK.frame(p, P, x - 1, y - 1, 66, 46, u >= 1 ? '#ffcc44' : n === 0 && k - i * 0.32 < 0.2 ? '#ffffff' : '#4a4a5c');
        if (n === 1 && k > arrive - 0.6 && k < arrive) {       // a page of intention on its way in
          const f = RK.ease((k - arrive + 0.6) / 0.6), dx = RK.lerp(150, x + 28, f), dy = RK.lerp(150, y + 16, f) - Math.sin(f * Math.PI) * 14;
          P.rect(p, dx, dy, 8, 10, '#f2eadb'); P.rect(p, dx + 2, dy + 3, 4, 1, '#6a6a80'); P.rect(p, dx + 2, dy + 6, 4, 1, '#6a6a80');
        }
      }
      if (n === 0 && k > 3) P.text(p, 'SAME   SAME   SAME   SAME', 112, 128, Math.floor(t * 2) % 2 ? '#6a6cff' : '#4a4a5c');
      if (this.mood === 'gallery') P.rect(p, 0, 9, 320, 171, 'rgba(10,10,16,0.72)');
    },
  },
});
