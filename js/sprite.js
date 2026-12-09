/* ============================================================
   sprite.js  (STABLE — shared by every deck)
   Turns a CHARACTERS definition (pixel maps written as strings)
   into outlined, animated sprite frames, and runs "actors":
   the guide who walks room to room, plus any NPCs.

   A character is authored facing RIGHT. Two ways to define one:
   1. Parts (recommended): head + torso rows, and the engine
      rasterizes legs, boots and a swinging arm for each pose.
   2. Explicit frames: { idle, walk1..walk4, blink } row arrays.
   See references/scene-schema.md → "Characters".
   ============================================================ */

const Sprite = (() => {
  // foot offsets from hipX, lifts, and hand swing for each pose
  //           [backDX, frontDX, backLift, frontLift, handDX]
  const POSES = {
    idle:  [-1, 1, 0, 0, 0],
    walk1: [-4, 3, 0, 0, 2],
    walk2: [-1, 0, 1, 0, 0],
    walk3: [3, -3, 0, 0, -2],
    walk4: [0, -1, 0, 1, 0],
  };
  const WALK = ['walk1', 'walk2', 'walk3', 'walk4'];
  const warned = new Set();

  function warnOnce(msg) {
    if (warned.has(msg)) return;
    warned.add(msg);
    console.warn('[sprite] ' + msg);
  }

  function gridFrom(rows, W, H) {
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    rows.forEach((row, r) => [...row].forEach((ch, c) => { if (r < H && c < W && ch !== '.' && ch !== ' ') g[r][c] = ch; }));
    return g;
  }

  function stamp(grid, rows, top, left = 0) {
    rows.forEach((row, r) => [...row].forEach((ch, c) => {
      const y = top + r, x = left + c;
      if (ch !== '.' && ch !== ' ' && grid[y] && x >= 0 && x < grid[y].length) grid[y][x] = ch;
    }));
  }

  function geometry(def) {
    const W = def.width || Math.max(...def.head.map(r => r.length), ...def.torso.map(r => r.length));
    const torsoTop = def.torsoTop ?? def.head.length;
    const hipY = torsoTop + def.torso.length;
    const legs = def.legs === null ? null : Object.assign({ length: 8, hipX: Math.round(W * 0.6), width: 3, back: 'p', front: 'P', shade: 'p', boot: 'O', bootHi: 'o', bootHeight: 3, stride: 1 }, def.legs || {});
    const H = legs ? hipY + legs.length + legs.bootHeight + 1 : hipY;
    return { W, H, torsoTop, hipY, legs };
  }

  function drawLeg(grid, geo, footDX, lift, fill, shadeKey) {
    const { W, H, hipY, legs } = geo;
    const footX = legs.hipX + Math.round(footDX * legs.stride);
    const bottom = hipY + legs.length - lift;
    const half = Math.floor(legs.width / 2);
    for (let y = hipY; y <= bottom; y++) {
      const t = (y - hipY) / Math.max(1, bottom - hipY);
      const x = Math.round(legs.hipX + (footX - legs.hipX) * t);
      for (let dx = -half; dx <= legs.width - half - 1; dx++) {
        const xx = x + dx;
        if (xx >= 0 && xx < W && grid[y]) grid[y][xx] = dx === legs.width - half - 1 ? shadeKey : fill;
      }
    }
    for (let y = bottom + 1; y <= bottom + legs.bootHeight && y < H; y++) {
      for (let xx = footX - half; xx <= footX + half + 1; xx++) {
        if (xx >= 0 && xx < W) grid[y][xx] = (y === bottom + 1 && xx === footX) ? legs.bootHi : legs.boot;
      }
    }
  }

  function drawArm(grid, def, handDX) {
    const a = def.arm;
    if (!a) return;
    const [sx, sy] = a.shoulder;
    const len = a.length ?? 6;
    for (let y = sy; y <= sy + len; y++) {
      const t = (y - sy) / Math.max(1, len);
      const x = Math.round(sx + handDX * t);
      if (!grid[y]) continue;
      grid[y][x] = a.sleeve;
      if (grid[y][x + 1] !== undefined) grid[y][x + 1] = a.sleeve;
      if (a.edge && x - 1 >= 0 && grid[y][x - 1] !== '.') grid[y][x - 1] = a.edge;
    }
    const hx = Math.round(sx + handDX), hy = sy + len + 1;
    if (grid[hy]) { grid[hy][hx] = a.hand; if (grid[hy][hx + 1] !== undefined) grid[hy][hx + 1] = a.handShade || a.hand; }
  }

  function compose(def, pose, blink) {
    if (def.frames) {
      const rows = (blink && def.frames.blink) || def.frames[pose] || def.frames.idle;
      const W = def.width || Math.max(...rows.map(r => r.length));
      return gridFrom(rows, W, rows.length);
    }
    const geo = geometry(def);
    const grid = Array.from({ length: geo.H }, () => Array(geo.W).fill('.'));
    const [b, f, bl, fl, hand] = POSES[pose] || POSES.idle;
    if (geo.legs) {
      drawLeg(grid, geo, b, bl, geo.legs.back, geo.legs.shade);
      drawLeg(grid, geo, f, fl, geo.legs.front, geo.legs.shade);
    }
    stamp(grid, def.torso, geo.torsoTop);
    stamp(grid, def.head, 0);
    drawArm(grid, def, hand);
    if (blink && def.blink) def.blink.forEach(([x, y, k]) => { if (grid[y]) grid[y][x] = k; });
    return grid;
  }

  /** Paint a grid into a 1px-padded canvas, adding an automatic outline. */
  function paint(def, grid, mode) {
    const H = grid.length, W = grid[0].length;
    const { canvas, ctx } = Pixel.offscreen(W + 2, H + 2);
    const pal = def.palette || {};
    const outline = pal[def.outline || 'K'] || '#0a0a10';
    const accent = def.ghostColor || '#5dffa8';
    const filled = (y, x) => y >= 0 && y < H && x >= 0 && x < W && grid[y][x] !== '.';
    for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) {
      if (filled(y, x)) {
        const k = grid[y][x];
        let c = pal[k];
        if (!c) { warnOnce(`character "${def.name || '?'}" uses palette key "${k}" with no color`); c = outline; }
        if (mode === 'ghost') {
          if ((x + y) % 3 === 0) { ctx.globalAlpha = 0.4; ctx.fillStyle = accent; ctx.fillRect(x + 1, y + 1, 1, 1); ctx.globalAlpha = 1; }
        } else if (mode === 'shadow') {
          ctx.fillStyle = def.shadowColor || '#0b0a12'; ctx.fillRect(x + 1, y + 1, 1, 1);
        } else {
          ctx.fillStyle = c; ctx.fillRect(x + 1, y + 1, 1, 1);
        }
      } else if (filled(y - 1, x) || filled(y + 1, x) || filled(y, x - 1) || filled(y, x + 1)) {
        ctx.fillStyle = mode === 'ghost' ? accent : mode === 'shadow' ? (def.rimColor || '#2b2840') : outline;
        ctx.fillRect(x + 1, y + 1, 1, 1);
      }
    }
    return canvas;
  }

  const frameCache = new Map();
  function frames(id, def, mode) {
    const key = id + '|' + mode;
    if (!frameCache.has(key)) {
      const set = {};
      for (const pose of Object.keys(POSES)) set[pose] = paint(def, compose(def, pose, false), mode);
      set.blink = paint(def, compose(def, 'idle', true), mode);
      frameCache.set(key, set);
    }
    return frameCache.get(key);
  }

  /** Fallback figure so a typo in a character id never blanks the stage. */
  const FALLBACK = {
    name: 'fallback',
    palette: { K: '#0a0a10', S: '#e8c4a0', s: '#b88a70', C: '#7a7aa0', P: '#33334a', p: '#25253a', O: '#151520', o: '#40405a', H: '#3a2a20' },
    head: ['...HHHH...', '..HHHHHH..', '..HSSSSH..', '..SSSSSS..', '...SSSS...'],
    torso: ['..CCCCCC..', '.CCCCCCCC.', '.CCCCCCCC.', '.CCCCCCCC.', '..CCCCCC..'],
    width: 10, legs: { length: 6, hipX: 5 },
  };

  class Actor {
    constructor(id, def) {
      if (!def) { warnOnce(`no character "${id}" in CHARACTERS — drawing a stand-in`); def = FALLBACK; }
      this.id = id; this.def = def;
      this.x = 40; this.targetX = 40;
      this.y = null; this.targetY = null;   // null = stand on the room's floor line
      this.queue = [];                      // pending waypoints [[x, y|null], ...]
      this.facing = 1; this.walkT = 0;
      this.visible = true; this.alpha = 1; this.alphaTarget = 1;
      this.speed = def.speed || 30; this.walkSpeed = this.speed;
      this.fixedFacing = null;
    }
    /** Walk (or jump, if instant) to x — and optionally to a y (feet line) for 2D rooms and maps. */
    setTarget(x, instant, durationMs, y) {
      this.queue = [];
      this.targetX = x;
      if (y !== undefined) this.targetY = y;
      if (instant) { this.x = x; if (y !== undefined) this.y = y; this.walkT = 0; }
      const dy = this.targetY !== null && this.y !== null ? this.targetY - this.y : 0;
      const d = Math.hypot(this.targetX - this.x, dy);
      this.walkSpeed = durationMs ? Math.max(this.speed, d / (durationMs / 1000)) : this.speed;
    }
    /** Walk through waypoints [[x, y], ...] in order (overworld travel, stairs, desktop hops). */
    walkPath(points, durationMs) {
      if (!points || !points.length) return;
      let px = this.x, py = this.y ?? points[0][1] ?? 0, total = 0;
      for (const [x, y] of points) { const ny = y ?? py; total += Math.hypot(x - px, ny - py); px = x; py = ny; }
      this.walkSpeed = durationMs ? Math.max(this.speed, total / (durationMs / 1000)) : this.speed;
      this.queue = points.slice(1).map(([x, y]) => [x, y ?? null]);
      this.targetX = points[0][0];
      this.targetY = points[0][1] ?? null;
    }
    face(dir) { this.fixedFacing = dir; if (dir) this.facing = dir; }
    isWalking() {
      if (this.queue.length) return true;
      if (Math.abs(this.targetX - this.x) > 0.5) return true;
      return this.targetY !== null && this.y !== null && Math.abs(this.targetY - this.y) > 0.5;
    }
    fadeTo(a) { this.alphaTarget = a; }
    update(dt, floor) {
      const ty = this.targetY ?? floor;
      if (this.y === null || this.y === undefined) this.y = ty;
      const dx = this.targetX - this.x, dy = ty - this.y, dist = Math.hypot(dx, dy);
      if (dist > 0.5) {
        if (Math.abs(dx) > 0.3) this.facing = dx > 0 ? 1 : -1;
        const step = Math.min(dist, this.walkSpeed * dt);
        this.x += dx / dist * step; this.y += dy / dist * step;
        this.walkT += dt * (this.walkSpeed / this.speed);
      } else {
        this.x = this.targetX; this.y = ty;
        if (this.queue.length) { const [nx, ny] = this.queue.shift(); this.targetX = nx; this.targetY = ny; }
        else { this.walkT = 0; if (this.fixedFacing) this.facing = this.fixedFacing; }
      }
      const da = this.alphaTarget - this.alpha;
      this.alpha += Math.sign(da) * Math.min(Math.abs(da), dt * 3);
    }
    size() { const f = frames(this.id, this.def, 'normal').idle; return { w: f.width, h: f.height }; }
    /** Feet position where the actor will end up (after any queued waypoints). */
    destination(floorY) {
      const last = this.queue.length ? this.queue[this.queue.length - 1] : [this.targetX, this.targetY];
      return { x: last[0], y: last[1] ?? floorY };
    }
    /** Top-center of the head (at its destination) in world pixels — where speech bubbles point. */
    anchor(floorY) { const s = this.size(), d = this.destination(floorY); return { x: d.x, y: d.y - s.h + 1 }; }
    feet(floorY) { return this.y ?? floorY; }
    draw(ctx, floorY, t, mode) {
      if (!this.visible || this.alpha <= 0.02) return;
      const set = frames(this.id, this.def, mode || 'normal');
      let pose = 'idle';
      if (this.isWalking()) pose = WALK[Math.floor(this.walkT * (this.def.cadence || 6)) % 4];
      else if ((t + this.x * 0.37) % 4.2 < 0.14) pose = 'blink';
      const img = set[pose] || set.idle;
      const bob = (!this.isWalking() && this.def.bob && Math.floor(t * 1.1 + this.x) % 2) ? 1 : 0;
      const dx = Math.round(this.x - img.width / 2);
      const dy = Math.round(this.feet(floorY) - img.height + 1 + bob);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, this.alpha));
      if (this.facing < 0) { ctx.translate(dx + img.width, dy); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); }
      else ctx.drawImage(img, dx, dy);
      ctx.restore();
    }
  }

  return { Actor, compose, paint, POSES };
})();
