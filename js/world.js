/* ============================================================
   world.js  (STABLE — shared by every deck)
   The p5.js sketch. Renders the current room at low resolution
   (320 wide, shown 4x with crisp pixels: 320x140 above a console,
   or 320x180 full-bleed), the actors, pixel transitions (iris,
   dither fade, wipes, mosaic, CRT, barn doors, checkerboard…),
   and handles hover/click on room hotspots and characters.

   Rooms live in rooms.js (per deck). Each room:
     { label, floor, actorMode, hotspots, zone,
       build(g, P),            // paint the static layer once (p5.Graphics)
       init(p, P),             // optional: set up particles on `this`
       animate(p, t, dt, P),   // draw moving things every frame
       front(p, t, dt, P),     // optional: drawn over the actors
       onCue(name, p, P) }     // optional: a scene fired a cue (start a set piece)
   `this` inside every room method is the room itself, and has:
     this.mood   the scene's `mood` string (or null)
     this.cue    the current cue name (or null); this.cueAt = clock time it fired
     this.step   the scene's current step (0, 1, 2…)
     this.layer  the room's painted static p5.Graphics
   ============================================================ */

const World = (() => {
  // deck.js / rooms.js / characters.js declare top-level consts, which are globals but not window.* properties
  const CFG = typeof DECK !== 'undefined' ? DECK : {};
  const roomsTable = () => (typeof ROOMS !== 'undefined' ? ROOMS : {});
  const charTable = () => (typeof CHARACTERS !== 'undefined' ? CHARACTERS : {});
  const WCFG = (CFG.layout && CFG.layout.world) || CFG.world || {};
  const W = WCFG.w || 320;
  const H = WCFG.h || 140;
  const SCALE = 1280 / W;
  const P = Pixel;

  let p = null, ctx = null, readyResolve;
  const ready = new Promise(r => (readyResolve = r));
  const cache = {};
  const failed = new Set();
  let key = null, cur = null, clock = 0, hurry = false, debug = false;
  const actors = new Map();
  let guideId = CFG.guide || 'guide';
  let fx = null;          // active transition
  let cover = { kind: 'none', amount: 0, cx: W / 2, cy: H / 2 };
  let hover = null;

  // ---------------- fallback room ----------------
  const VOID = {
    label: '???', floor: H - 12,
    build(g) {
      P.ditherV(g, 0, 0, W, H - 12, ['#05040c', '#120c28', '#24163e']);
      P.rect(g, 0, H - 12, W, 12, '#0d0b16'); P.rect(g, 0, H - 12, W, 1, '#3a3458');
    },
    init() { const r = P.rng(3); this.stars = Array.from({ length: 50 }, () => ({ x: r() * W, y: r() * (H - 20), p: r() * 9 })); },
    animate(p, t) { for (const s of this.stars) if (Math.sin(t * 2 + s.p) > 0.3) P.px(p, s.x, s.y, '#b8b0ff'); },
  };

  function roomDef(k) {
    const rooms = roomsTable();
    if (rooms[k]) return rooms[k];
    console.warn(`[world] no room "${k}" in ROOMS — showing a placeholder`);
    return VOID;
  }

  function guard(k, what, fn) {
    if (failed.has(k + what)) return;
    try { fn(); } catch (e) { failed.add(k + what); console.error(`[room ${k}] ${what}() failed:`, e); }
  }

  function load(k, mood) {
    if (!cache[k]) {
      const room = roomDef(k);
      const g = p.createGraphics(W, H);
      g.pixelDensity(1); g.noSmooth(); g.noStroke();
      g.drawingContext.imageSmoothingEnabled = false;
      guard(k, 'build', () => room.build && room.build.call(room, g, P));
      room.layer = g;   // rooms may sample their own static layer (reflections, ripples)
      guard(k, 'init', () => room.init && room.init.call(room, p, P));
      cache[k] = { room, layer: g };
    }
    key = k; cur = cache[k];
    cur.room.mood = mood || null;
    cur.room.cue = null; cur.room.step = 0;
  }

  /** Fire a cue on the current room (set pieces: a battle starts, the lights fail, books fly). */
  function cue(name) {
    if (!cur) return;
    const room = cur.room;
    if ((name || null) === room.cue) return;
    room.cue = name || null; room.cueAt = clock;
    if (name && room.onCue) guard(key, 'onCue', () => room.onCue.call(room, name, p, P));
  }

  // ---------------- actors ----------------
  function actor(id) {
    if (!actors.has(id)) actors.set(id, new Sprite.Actor(id, charTable()[id]));
    return actors.get(id);
  }
  const guide = () => actor(guideId);

  /** Place the NPCs for a scene. list: [{ id, x, y, face, enter, say }]
      NPCs already on screen walk to their new spot; new ones appear (or walk in if enter:true). */
  function setNPCs(list = [], instant = true) {
    for (const [id] of [...actors]) if (id !== guideId && !list.find(n => n.id === id)) actors.delete(id);
    for (const n of list) {
      const existed = actors.has(n.id);
      const a = actor(n.id);
      a.say = n.say; a.visible = true;
      const x = n.x ?? W - 60, y = n.y ?? n.floor ?? null;
      if (!existed && n.enter && !instant) {
        if (n.enter === 'appear') { a.setTarget(x, true, undefined, y); a.alpha = 0; }
        else { a.setTarget(n.enter === 'left' ? -14 : W + 14, true, undefined, y); a.setTarget(x, false, undefined, y); }
      } else a.setTarget(x, instant || !existed, undefined, y);
      a.face(n.face || -1);
      a.fadeTo(1); if ((instant || !existed) && n.enter !== 'appear') a.alpha = 1;
    }
  }

  function floorFor(a) { return a.floorOverride ?? (cur ? cur.room.floor : H - 10); }

  /** Stage-pixel position (within the 1280-wide viewport) of an actor's head. */
  function anchorOf(id) {
    if (!actors.has(id)) return null;
    const a = actors.get(id);
    if (!a.visible) return null;
    const w = a.anchor(floorFor(a));
    return { x: w.x * SCALE, y: w.y * SCALE };
  }

  // ---------------- transitions ----------------
  // Dither patterns: level 0..16 → 4x4 Bayer tile with that many black cells.
  let patterns = null, noisePatterns = null;
  function buildPatterns() {
    patterns = []; noisePatterns = [];
    for (let L = 0; L <= 16; L++) {
      const { canvas, ctx: c } = P.offscreen(4, 4);
      c.fillStyle = '#000';
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (P.BAYER[y][x] < L) c.fillRect(x, y, 1, 1);
      patterns.push(ctx.createPattern(canvas, 'repeat'));
    }
    const r = P.rng(99), N = 16, thr = Array.from({ length: N * N }, () => r());
    for (let L = 0; L <= 32; L++) {
      const { canvas, ctx: c } = P.offscreen(N, N);
      c.fillStyle = '#000';
      thr.forEach((v, i) => { if (v < L / 32) c.fillRect(i % N, Math.floor(i / N), 1, 1); });
      noisePatterns.push(ctx.createPattern(canvas, 'repeat'));
    }
  }

  let mosaic = null;
  function drawCover() {
    const a = Math.max(0, Math.min(1, cover.amount));
    if (a <= 0) return;
    const k = cover.kind;
    ctx.fillStyle = '#000';
    if (a >= 1 && k !== 'pixelate') { ctx.fillRect(0, 0, W, H); return; }
    switch (k) {
      case 'iris': case 'diamond': {
        const maxR = Math.hypot(Math.max(cover.cx, W - cover.cx), Math.max(cover.cy, H - cover.cy)) * (k === 'diamond' ? 1.45 : 1);
        const r = (1 - a) * maxR;
        for (let y = 0; y < H; y++) {
          const dy = Math.abs(y - cover.cy);
          const half = k === 'iris' ? (dy > r ? -1 : Math.sqrt(r * r - dy * dy)) : r - dy;
          if (half < 0) { ctx.fillRect(0, y, W, 1); continue; }
          const l = Math.round(cover.cx - half), rr = Math.round(cover.cx + half);
          if (l > 0) ctx.fillRect(0, y, l, 1);
          if (rr < W) ctx.fillRect(rr, y, W - rr, 1);
        }
        break;
      }
      case 'wipe-left': case 'wipe-right': case 'walk-left': case 'walk-right': {
        const fromLeft = k.endsWith('right') ? !cover.opening : cover.opening;
        const w = Math.round(a * (W + 8));
        const edge = fromLeft ? w - 8 : W - w;
        ctx.fillRect(fromLeft ? 0 : W - w + 8, 0, Math.max(0, w - 8), H);
        ctx.fillStyle = patterns[8]; ctx.fillRect(edge, 0, 8, H);
        break;
      }
      case 'wipe-down': case 'wipe-up': {
        const h = Math.round(a * (H + 6));
        const fromTop = k === 'wipe-down' ? !cover.opening : cover.opening;
        ctx.fillRect(0, fromTop ? 0 : H - h + 6, W, Math.max(0, h - 6));
        ctx.fillStyle = patterns[8]; ctx.fillRect(0, fromTop ? h - 6 : H - h, W, 6);
        break;
      }
      case 'barn': {                          // HyperCard "barn door": two halves meet in the middle
        const w = Math.round(a * W / 2);
        ctx.fillRect(0, 0, w, H); ctx.fillRect(W - w, 0, w, H);
        break;
      }
      case 'checker': {                       // HyperCard "checkerboard": alternate cells, then the rest
        const c = 10;
        for (let y = 0; y < H; y += c) for (let x = 0; x < W; x += c) {
          const f = Math.max(0, Math.min(1, ((x + y) / c) % 2 ? a * 2 - 1 : a * 2));
          if (f > 0) ctx.fillRect(x, y, c, Math.ceil(c * f));
        }
        break;
      }
      case 'blinds': {
        const bh = 10, filled = Math.round(a * bh);
        for (let y = 0; y < H; y += bh) ctx.fillRect(0, y, W, filled);
        break;
      }
      case 'crt': {
        const band = Math.max(1, Math.round((1 - a) * H));
        const top = Math.round((H - band) / 2);
        ctx.fillRect(0, 0, W, top); ctx.fillRect(0, top + band, W, H - top - band);
        if (a > 0.8) {
          const w = Math.round((1 - (a - 0.8) / 0.2) * W);
          ctx.fillRect(0, top, (W - w) / 2, band); ctx.fillRect((W + w) / 2, top, (W - w) / 2, band);
          ctx.fillStyle = '#e8fff8'; ctx.fillRect((W - w) / 2, Math.round(H / 2), w, 1);
        }
        break;
      }
      case 'pixelate': {
        const block = Math.max(1, Math.round(1 + a * 15));
        if (!mosaic) mosaic = P.offscreen(W, H);
        const sw = Math.ceil(W / block), sh = Math.ceil(H / block);
        mosaic.ctx.clearRect(0, 0, W, H);
        mosaic.ctx.drawImage(p.canvas, 0, 0, W, H, 0, 0, sw, sh);
        ctx.drawImage(mosaic.canvas, 0, 0, sw, sh, 0, 0, sw * block, sh * block);
        if (a > 0.6) { ctx.fillStyle = patterns[Math.round((a - 0.6) / 0.4 * 16)]; ctx.fillRect(0, 0, W, H); }
        break;
      }
      case 'dissolve':
        ctx.fillStyle = noisePatterns[Math.round(a * 32)]; ctx.fillRect(0, 0, W, H);
        break;
      default: // 'fade' and anything unknown: ordered-dither fade
        ctx.fillStyle = patterns[Math.round(a * 16)]; ctx.fillRect(0, 0, W, H);
    }
  }

  /** Run half of a transition. phase 'close' covers the screen, 'open' reveals it. */
  function transition(kind, phase, ms = 420) {
    if (!kind || kind === 'none' || kind === 'cut') { cover.amount = phase === 'close' ? 1 : 0; return Promise.resolve(); }
    return new Promise(resolve => {
      const g = guide(), s = g.size();
      cover.kind = kind; cover.opening = phase === 'open';
      cover.cx = Math.max(10, Math.min(W - 10, g.x)); cover.cy = g.feet(floorFor(g)) - s.h * 0.55;
      fx = { phase, t: 0, ms, resolve };
    });
  }

  function stepFx(dt) {
    if (!fx) return;
    fx.t += dt * 1000 * (hurry ? 4 : 1);
    const k = Math.min(1, fx.t / fx.ms);
    const e = k * k * (3 - 2 * k);
    cover.amount = fx.phase === 'close' ? e : 1 - e;
    if (cover.kind === 'iris' || cover.kind === 'diamond') {
      const g = guide(); cover.cx = Math.max(10, Math.min(W - 10, g.x));
    }
    if (k >= 1) { const r = fx.resolve; fx = null; r(); }
  }

  // ---------------- hotspots ----------------
  function toWorld(clientX, clientY) {
    if (!p) return null;
    const r = p.canvas.getBoundingClientRect();
    return { x: (clientX - r.left) / r.width * W, y: (clientY - r.top) / r.height * H };
  }

  function hitTest(clientX, clientY) {
    const w = toWorld(clientX, clientY);
    if (!w || !cur || cover.amount > 0.05) return null;
    for (const [id, a] of actors) {
      if (!a.visible || a.alpha < 0.5) continue;
      const s = a.size(), fl = a.feet(floorFor(a));
      if (Math.abs(w.x - a.x) < s.w / 2 + 1 && w.y > fl - s.h && w.y < fl + 1) {
        const def = a.def || {};
        const say = id === guideId ? (CFG.guideQuips || def.quips || []) : (a.say || def.quips || []);
        if (!say || (Array.isArray(say) && !say.length)) continue;
        return { kind: 'actor', id, name: def.name || id, verb: id === guideId ? 'Look at' : 'Talk to', say };
      }
    }
    for (const h of cur.room.hotspots || []) {
      if (w.x >= h.x && w.x < h.x + h.w && w.y >= h.y && w.y < h.y + h.h) return Object.assign({ kind: 'hotspot' }, h);
    }
    return null;
  }

  function setHover(h) { hover = h; if (p) p.canvas.style.cursor = h ? 'pointer' : ''; }

  // ---------------- the sketch ----------------
  function sketch(_p) {
    p = _p;
    p.setup = () => {
      const c = p.createCanvas(W, H);
      c.parent('viewport'); c.id('world');
      p.pixelDensity(1); p.noSmooth(); p.noStroke();
      c.elt.style.width = (W * SCALE) + 'px';
      c.elt.style.height = (H * SCALE) + 'px';
      c.elt.setAttribute('aria-hidden', 'true');
      ctx = p.drawingContext; ctx.imageSmoothingEnabled = false;
      buildPatterns();
      readyResolve();
    };
    p.draw = () => {
      const dt = Math.min(0.05, (p.deltaTime || 16) / 1000);
      clock += dt;
      // forget p5's cached fill/stroke so room code always gets the color it asks for
      if (p._renderer) { p._renderer._cachedFillStyle = undefined; p._renderer._cachedStrokeStyle = undefined; }
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);   // unpainted pixels show black, never the last room
      if (!cur) return;
      ctx.drawImage(cur.layer.elt, 0, 0);
      const room = cur.room;
      if (room.animate) guard(key, 'animate', () => room.animate.call(room, p, clock, dt, P));
      for (const [, a] of actors) a.update(dt * (hurry ? 3 : 1), floorFor(a));
      // draw back-to-front by feet position, guide last among equals
      const order = [...actors.values()].sort((a, b) => (a.feet(floorFor(a)) - b.feet(floorFor(b))) || ((a.id === guideId) - (b.id === guideId)));
      for (const a of order) a.draw(ctx, floorFor(a), clock, room.actorMode);
      if (room.front) guard(key, 'front', () => room.front.call(room, p, clock, dt, P));
      stepFx(dt);
      ctx.save();
      drawCover();
      if (hover && hover.kind === 'hotspot' && cover.amount === 0 && Math.floor(clock * 3) % 2) {
        ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(hover.x, hover.y, hover.w, hover.h);
      }
      if (debug) {
        ctx.fillStyle = 'rgba(255,0,255,0.6)';
        for (const h of room.hotspots || []) { ctx.fillRect(h.x, h.y, h.w, 1); ctx.fillRect(h.x, h.y + h.h - 1, h.w, 1); ctx.fillRect(h.x, h.y, 1, h.h); ctx.fillRect(h.x + h.w - 1, h.y, 1, h.h); }
        ctx.fillStyle = 'rgba(0,255,255,0.5)'; ctx.fillRect(0, room.floor, W, 1);
      }
      ctx.restore();
    };
  }

  function start() { new p5(sketch); return ready; }

  return {
    W, H, SCALE, ready, start, load, cue, transition, actor, guide, setNPCs, anchorOf, hitTest, setHover,
    floor: () => (cur ? cur.room.floor : H - 10),
    room: () => (cur ? cur.room : null),
    get key() { return key; },
    get clock() { return clock; },
    get covered() { return cover.amount; },
    setStep(s) { if (cur) cur.room.step = s; },
    setHurry(v) { hurry = v; },
    setDebug(v) { debug = v; },
    setGuide(id) { guideId = id; },
  };
})();
