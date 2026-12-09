/* ============================================================
   engine.js  (STABLE — shared by every deck)
   Stage scaling, preloading, scene changes (exit → pixel
   transition → entrance → content), steps inside a scene, DOM
   panels, narration in five layouts, HUD, hotspot interaction,
   hooks for genre chrome, autoplay, a presenter window, and
   input: keys, clickers, click/tap, swipe, #hash links.

   Keys: → ↓ Space PageDown Enter = next · ← ↑ PageUp Backspace = back
         Home/End · F fullscreen · B or . blackout · P autoplay
         N presenter notes window · D debug overlay
   ============================================================ */

const Engine = (() => {
  const $ = (id) => document.getElementById(id);
  const stage = $('stage'), viewport = $('viewport'), panelsEl = $('panels');
  const dialogueEl = $('dialogue-text');
  const VW = 1280;
  const VH = World.H * World.SCALE;
  const LAYOUT = Object.assign({ narration: 'console' }, DECK.layout || {});
  const MODE = LAYOUT.narration;        // console | window | overhead | caption | notes
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.style.setProperty('--vp-h', VH + 'px');
  document.body.classList.add('narration-' + MODE);
  if (VH >= 720) document.body.classList.add('fullbleed');

  // speech-over-the-head element (overhead narration, and quips in notes mode)
  let overhead = $('overhead');
  if (!overhead) {
    overhead = document.createElement('div');
    overhead.id = 'overhead'; overhead.className = 'hidden';
    overhead.innerHTML = '<div id="overhead-text"></div>';
    viewport.appendChild(overhead);
  }
  const overheadText = overhead.querySelector('#overhead-text') || overhead;

  let index = -1, step = 0, busy = false, pending = null, typer = null, typed = null, debug = false, quipTimer = null;
  const missing = new Set();
  const issues = {};   // scene index → [strings], read by scripts/check_deck.py
  let api = null;

  const note = (i, msg) => { (issues[i] = issues[i] || []).push(msg); console.warn(`[deck] scene ${i}: ${msg}`); };
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const frame = () => new Promise(r => requestAnimationFrame(r));
  async function waitFor(test, maxMs) {
    const t0 = performance.now();
    while (!test() && performance.now() - t0 < maxMs) await frame();
  }
  const chars = () => (typeof CHARACTERS !== 'undefined' ? CHARACTERS : {});

  // ---------------- scaling ----------------
  function fit() {
    const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.transform = `scale(${s})`;
    stage.style.left = ((window.innerWidth - 1280 * s) / 2) + 'px';
    stage.style.top = ((window.innerHeight - 720 * s) / 2) + 'px';
  }

  // ---------------- steps inside a scene ----------------
  // Panels, NPCs, dialogue lines and cues can belong to a step (0, 1, 2…). Each press reveals the next step
  // before the deck moves to the next scene: builds, battle sequences, windows opening one at a time.
  const panelsOf = (sc) => sc.panels || (sc.panel ? [sc.panel] : []);
  const inStep = (o, s) => (o.step || 0) <= s && (o.until === undefined || s <= o.until);
  function lastStep(sc) {
    if (!sc) return 0;
    return Math.max(0, (sc.steps || 1) - 1,
      ...panelsOf(sc).map(p => Math.max(p.step || 0, ...(p.items || []).map(it => (it && typeof it === 'object' && it.step) || 0))),
      ...(sc.npcs || []).map(n => n.step || 0),
      Array.isArray(sc.dialogue) ? sc.dialogue.length - 1 : 0,
      Array.isArray(sc.cue) ? sc.cue.length - 1 : 0);
  }
  const lineFor = (sc, s) => (Array.isArray(sc.dialogue) ? (sc.dialogue[Math.min(s, sc.dialogue.length - 1)] ?? '') : (sc.dialogue || ''));
  const cueFor = (sc, s) => (Array.isArray(sc.cue) ? (sc.cue[Math.min(s, sc.cue.length - 1)] ?? null) : (sc.cue || null));
  const npcsFor = (sc, s) => (sc.npcs || []).filter(n => inStep(n, s));

  // ---------------- preloading ----------------
  function imageSources() {
    const out = new Set();
    for (const sc of SCENES) for (const p of panelsOf(sc)) {
      if (p.src && (p.type === 'image' || p.type === 'figure')) out.add(p.src);
      if (p.poster) out.add(p.poster);
      if (p.items) p.items.forEach(it => it && it.src && out.add(it.src));
    }
    return [...out];
  }

  function preload() {
    const list = imageSources();
    const bar = $('preload-bar'), status = $('preload-status');
    let done = 0;
    if (!list.length) return Promise.resolve();
    return new Promise(resolve => {
      const tick = () => {
        done++;
        if (bar) bar.style.width = Math.round(done / list.length * 100) + '%';
        if (status) status.textContent = `LOADING ${done}/${list.length}`;
        if (done >= list.length) resolve();
      };
      for (const src of list) {
        const img = new Image();
        img.onload = tick;
        img.onerror = () => { missing.add(src); console.warn(`[deck] missing image: ${src}`); tick(); };
        img.src = src;
      }
      setTimeout(resolve, 15000); // never hang the talk on a slow network
    });
  }

  // ---------------- panels ----------------
  const attr = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const frameOf = (p, dflt) => 'frame-' + (p.frame || (DECK.frames && DECK.frames[p.type]) || dflt);

  function zone(scene) {
    const room = World.room() || {};
    const dflt = VH >= 720 ? { x: 400, y: 52, w: 830, h: 460 } : { x: 400, y: 52, w: 830, h: 440 };
    return Object.assign(dflt, DECK.zone || {}, room.zone || {}, scene.zone || {});
  }

  function boxStyle(p, scene, fixedHeight) {
    const z = zone(scene);
    const b = Object.assign({}, z, p.box || {});
    const auto = p.box && 'h' in p.box ? false : !fixedHeight;
    let s = `left:${b.x}px;top:${b.y}px;width:${b.w}px;`;
    s += auto ? `max-height:${Math.max(120, VH - b.y - 10)}px;` : `height:${b.h}px;`;
    return s;
  }

  function tag(p) {
    if (!p.tag && !p.tagRight) return '';
    return `<div class="tag"><span>${p.tag || ''}</span><span class="right">${p.tagRight || ''}</span></div>`;
  }
  const heading = (p) => (p.heading ? `<h2>${p.heading}</h2>` : '');

  function img(src, alt) {
    if (missing.has(src)) return `<div class="missing">MISSING IMAGE<br><span>${attr(src)}</span></div>`;
    return `<img src="${attr(src)}" alt="${attr(alt)}" draggable="false">`;
  }

  const RENDER = {
    title: (p, sc) => `<section class="panel title ${frameOf(p, 'title')}" style="${boxStyle(p, sc)}">
        ${p.kicker ? `<div class="kicker">${p.kicker}</div>` : ''}<h1>${p.title || DECK.title || ''}</h1>
        ${p.sub ? `<div class="sub">${p.sub}</div>` : ''}${p.byline ? `<div class="byline">${p.byline}</div>` : ''}
        <div class="start">${p.prompt || DECK.startPrompt || 'PRESS ANY KEY'}</div></section>`,

    sign: (p, sc) => `<section class="panel sign ${frameOf(p, 'sign')}" style="${boxStyle(p, sc)}">
        ${p.kicker ? `<div class="kicker">${p.kicker}</div>` : ''}<div class="sign-text">${p.text}</div>
        ${p.sub ? `<div class="sub">${p.sub}</div>` : ''}</section>`,

    quote: (p, sc) => `<section class="panel quote ${/^\s*["\u201c'\u2018]/.test(p.text || '') ? 'marked' : ''} ${frameOf(p, 'panel')}" style="${boxStyle(p, sc)}">${tag(p)}${heading(p)}
        <blockquote>${p.text}</blockquote>${p.cite ? `<cite>${p.cite}</cite>` : ''}
        ${p.note ? `<p class="note">${p.note}</p>` : ''}</section>`,

    text: (p, sc) => `<section class="panel text ${frameOf(p, 'panel')}" style="${boxStyle(p, sc)}">${tag(p)}${heading(p)}
        <div class="body">${p.body || ''}</div></section>`,

    list: (p, sc) => {
      const t = p.ordered ? 'ol' : 'ul';
      return `<section class="panel list ${frameOf(p, 'panel')}" style="${boxStyle(p, sc)}">${tag(p)}${heading(p)}
        <${t}>${(p.items || []).filter(it => typeof it !== 'object' || (it.step || 0) <= step).map(it => (typeof it === 'object'
          ? `<li class="${it.step && it.step === step ? 'fresh' : ''}">${it.text}</li>` : `<li>${it}</li>`)).join('')}</${t}>${p.after || ''}</section>`;
    },

    image: (p, sc) => `<section class="panel media ${frameOf(p, 'monitor')}" style="${boxStyle(p, sc, true)}">
        ${p.label ? `<div class="bar"><span>${p.label}</span>${p.href ? `<a href="${attr(p.href)}" target="_blank" rel="noopener">OPEN &#8599;</a>` : ''}</div>` : ''}
        <div class="screen fit-${p.fit || 'contain'}">${img(p.src, p.alt || p.label || '')}</div>
        ${p.caption ? `<div class="caption">${p.caption}</div>` : ''}</section>`,

    gallery: (p, sc) => `<section class="panel gallery ${frameOf(p, 'none')}" style="${boxStyle(p, sc, true)}">
        <div class="tiles" style="grid-template-columns:repeat(${p.cols || (p.items || []).length || 2},1fr)">
        ${(p.items || []).map(it => `<figure class="tile ${frameOf(it, 'monitor')}">
          ${it.label ? `<div class="bar"><span>${it.label}</span></div>` : ''}
          <div class="screen fit-${it.fit || 'contain'}">${img(it.src, it.alt || it.label || '')}</div></figure>`).join('')}</div>
        ${p.caption ? `<div class="caption">${p.caption}</div>` : ''}</section>`,

    embed: (p, sc) => `<section class="panel media embed ${p.fullscreen ? 'fullscreen' : ''} ${frameOf(p, 'monitor')}" style="${p.fullscreen ? '' : boxStyle(p, sc, true)}" data-zoom="${p.zoom || 1}" ${p.grow ? `data-grow="${p.grow}"` : ''} data-start="${p.start === false ? '' : (p.start || 'autoplay-start')}">
        ${p.fullscreen ? '' : `<div class="bar"><span><span class="live">&#9679; LIVE</span> ${p.label || ''}</span><a href="${attr(p.src)}" target="_blank" rel="noopener">OPEN &#8599;</a></div>`}
        <div class="screen"><iframe src="${attr(p.src)}" title="${attr(p.label || 'embedded work')}" allow="${attr(p.allow || 'autoplay; fullscreen')}" referrerpolicy="no-referrer"></iframe></div>
        ${p.caption && !p.fullscreen ? `<div class="caption">${p.caption}</div>` : ''}</section>`,

    video: (p, sc) => `<section class="panel media ${frameOf(p, 'monitor')}" style="${boxStyle(p, sc, true)}">
        ${p.label ? `<div class="bar"><span>${p.label}</span></div>` : ''}
        <div class="screen"><video src="${attr(p.src)}" ${p.poster ? `poster="${attr(p.poster)}"` : ''} ${p.autoplay ? 'autoplay muted' : ''} ${p.loop ? 'loop' : ''} controls playsinline preload="metadata"></video></div>
        ${p.caption ? `<div class="caption">${p.caption}</div>` : ''}</section>`,

    speech: (p) => `<section class="panel speech ${frameOf(p, 'bubble')}" data-who="${attr(p.who || '')}" style="width:${p.w || 560}px;">
        ${p.name !== false ? `<div class="who">${p.name || (((typeof CHARACTERS !== 'undefined' ? CHARACTERS : {})[p.who || DECK.guide || 'guide'] || {}).name) || ''}</div>` : ''}
        <blockquote>${p.text}</blockquote>${p.cite ? `<cite>${p.cite}</cite>` : ''}<div class="tail"></div></section>`,

    stats: (p, sc) => `<section class="panel stats-panel ${frameOf(p, 'panel')}" style="${boxStyle(p, sc)}">${tag(p)}${heading(p)}
        <div class="stats" style="grid-template-columns:repeat(${p.cols || 2},1fr)">${(p.items || []).map(s => `<div class="stat${s.flag ? ' flag' : ''}"><div class="k">${s.k}</div><div class="v">${s.v}</div></div>`).join('')}</div>${p.after || ''}</section>`,

    cards: (p, sc) => `<section class="panel cards-panel ${frameOf(p, 'panel')}" style="${boxStyle(p, sc)}">${tag(p)}${heading(p)}
        <div class="cards" style="grid-template-columns:repeat(${p.cols || 2},1fr)">${(p.items || []).map(c =>
          `<div class="card ${c.cls || ''}"><div class="name">${c.name || ''}</div>${c.meta ? `<div class="meta">${c.meta}</div>` : ''}<p>${c.text || ''}</p></div>`).join('')}</div>${p.after || ''}</section>`,

    compare: (p, sc) => `<section class="panel compare-panel ${frameOf(p, 'panel')}" style="${boxStyle(p, sc)}">${tag(p)}${heading(p)}
        <div class="compare"><div class="h"></div><div class="h">${p.left || ''}</div><div class="h">${p.right || ''}</div>
        ${(p.rows || []).map(r => `<div class="k">${r[0]}</div><div class="a">${r[1]}</div><div class="b">${r[2]}</div>`).join('')}</div>${p.after || ''}</section>`,

    links: (p, sc) => `<section class="panel links ${frameOf(p, 'panel')}" style="${boxStyle(p, sc)}">${tag(p)}${heading(p)}
        <ul>${(p.items || []).map(l => `<li><a href="${attr(l.url)}" target="_blank" rel="noopener">${l.text || l.url}</a>${l.note ? ` <span class="small">${l.note}</span>` : ''}</li>`).join('')}</ul>${p.after || ''}</section>`,
  };


  /** Render the panels visible at step s. animate: 'all' (scene entry), a step number (only that step's
      panels animate in), or 'none' (stepping back). */
  function renderPanels(scene, s, animate) {
    document.body.classList.remove('embed-full');
    const list = panelsOf(scene).filter(p => inStep(p, s));
    panelsEl.innerHTML = list.map((p) => {
      const r = RENDER[p.type];
      if (!r) { note(index, `unknown panel type "${p.type}" — rendered as text`); return RENDER.text(Object.assign({ body: p.text || p.body || '' }, p), scene); }
      return r(p, scene);
    }).join('');
    const els = [...panelsEl.querySelectorAll(':scope > .panel')];
    let k = 0;
    els.forEach((el, n) => {
      const p = list[n] || {};
      if (p.cls) el.classList.add(...String(p.cls).split(/\s+/).filter(Boolean));
      if (p.id) el.id = p.id;
      const fresh = animate === 'all' || animate === (p.step || 0) && !(p.items || []).some(it => it && it.step === animate);
      if (!fresh || reduced) el.classList.add('shown');
      else el.style.animationDelay = (k++ * 0.18) + 's';
      if (el.classList.contains('speech')) placeSpeech(el);
      if (el.classList.contains('embed')) sizeEmbed(el);
      if (el.classList.contains('fullscreen') && el.classList.contains('embed')) document.body.classList.add('embed-full');
      if (fresh && p.from && !reduced) {               // close-up: zoom out of a spot in the room
        const fx = p.from[0] * World.SCALE - el.offsetLeft, fy = p.from[1] * World.SCALE - el.offsetTop;
        el.style.transformOrigin = `${fx}px ${fy}px`;
        el.classList.add('zoomfrom');
      }
      if (el.dataset.grow) {                           // start framed, then take over the room
        const at = index;
        setTimeout(() => {
          if (index !== at || !el.isConnected) return;
          el.classList.add('growing', 'fullscreen');
          document.body.classList.add('embed-full');
          el.dataset.zoom = '1';
          setTimeout(() => sizeEmbed(el), 850);
        }, parseFloat(el.dataset.grow) * 1000);
      }
    });
    els.forEach(el => el.querySelectorAll('img').forEach(im => im.addEventListener('error', () => {
      im.replaceWith(Object.assign(document.createElement('div'), { className: 'missing', innerHTML: `MISSING IMAGE<br><span>${attr(im.getAttribute('src'))}</span>` }));
      note(index, `image failed to load: ${im.getAttribute('src')}`);
    })));
    requestAnimationFrame(() => els.forEach(fitText));
  }

  /** Shrink text in a panel that overflows its box, down to 72%; report it if that wasn't enough. */
  function fitText(el) {
    if (el.classList.contains('media') || el.classList.contains('gallery')) return;
    if (el.classList.contains('speech')) {           // bubbles size to their text; only shrink if taller than the room
      let scale = 1;
      while (el.offsetHeight > VH * 0.62 && scale > 0.72) { scale -= 0.04; el.style.setProperty('--fit', scale.toFixed(2)); }
      if (scale < 0.88) note(index, `speech bubble text shrunk to ${Math.round(scale * 100)}% — the quote is long; widen it (w) or trim it`);
      placeSpeech(el);
      return;
    }
    let scale = 1;
    const over = () => el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2;
    while (over() && scale > 0.72) { scale -= 0.04; el.style.setProperty('--fit', scale.toFixed(2)); }
    if (scale < 0.88) note(index, `panel text shrunk to ${Math.round(scale * 100)}% to fit — consider splitting it or widening the box`);
    if (over()) { el.classList.add('overflow'); note(index, `panel still overflows its box (${el.className.split(' ')[1] || 'panel'})`); }
  }

  function placeSpeech(el) {
    const who = el.dataset.who || (DECK.guide || 'guide');
    const a = World.anchorOf(who) || World.anchorOf(DECK.guide || 'guide');
    if (!a) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    const left = Math.max(12, Math.min(VW - w - 12, a.x - w / 2));
    const top = Math.max(40, a.y - h - 18);
    el.style.left = left + 'px';
    el.style.top = top + 'px';
    const tail = el.querySelector('.tail');
    if (tail) tail.style.left = Math.max(16, Math.min(w - 28, a.x - left - 8)) + 'px';
    if (a.y - h - 18 < 40) el.classList.add('cramped');
  }

  // Embeds render at desktop size and scale down; keep focus so the clicker still works.
  let engaged = false;
  function sizeEmbed(panel) {
    const screen = panel.querySelector('.screen'), frameEl = panel.querySelector('iframe');
    const z = parseFloat(panel.dataset.zoom) || 1;
    requestAnimationFrame(() => {
      frameEl.style.width = (screen.clientWidth / z) + 'px';
      frameEl.style.height = (screen.clientHeight / z) + 'px';
      frameEl.style.transform = `scale(${z})`;
    });
    if (frameEl.dataset.bound) return;
    frameEl.dataset.bound = '1';
    frameEl.addEventListener('mouseenter', () => { engaged = true; });
    frameEl.addEventListener('mouseleave', () => { engaged = false; releaseFocus(); });
    // many sketches wait for a click; tell them the deck has started them (the classic decks send 'autoplay-start')
    // Send the start message once the sketch is ready: for a same-origin p5 sketch, after its first frame
    // (a message that lands during preload() can be swallowed, e.g. by a noLoop() in setup()); otherwise on a
    // short timer. It is sent twice, so sketches should treat it as idempotent.
    frameEl.addEventListener('load', () => {
      const msg = panel.dataset.start;
      const t0 = performance.now();
      const post = () => { try { frameEl.contentWindow.postMessage(msg, '*'); } catch (e) { /* cross-origin is fine */ } };
      const trySend = () => {
        if (!msg || !frameEl.isConnected) return;
        let ready = performance.now() - t0 > 400;
        try { const w = frameEl.contentWindow; if (w.p5 && typeof w.frameCount === 'number') ready = w.frameCount >= 1; } catch (e) { /* cross-origin */ }
        if (ready || performance.now() - t0 > 8000) { post(); setTimeout(() => frameEl.isConnected && post(), 1500); }
        else setTimeout(trySend, 120);
      };
      trySend();
      setTimeout(releaseFocus, 50);
    });
  }
  function releaseFocus() {
    if (document.activeElement && document.activeElement.tagName === 'IFRAME') document.activeElement.blur();
    window.focus();
  }
  window.addEventListener('blur', () => setTimeout(() => {
    const el = document.activeElement;
    if (el && el.tagName === 'IFRAME' && !engaged) releaseFocus();
  }, 0));

  // ---------------- narration ----------------
  /** Fit text into its box by shrinking the font (down to 66%). */
  function fitInto(el, html, quiet) {
    el.style.removeProperty('--dfit');
    el.innerHTML = html;
    let s = 1;
    while (el.scrollHeight > el.clientHeight + 1 && s > 0.66) { s -= 0.04; el.style.setProperty('--dfit', s.toFixed(2)); }
    if (!quiet && s < 0.86) note(index, `narration is long for its box (shown at ${Math.round(s * 100)}%) — trim it, split it into steps, or split the scene`);
    if (!quiet && el.scrollHeight > el.clientHeight + 1) note(index, 'narration is cut off even at the smallest size');
  }

  function placeOverhead(speakerId) {
    const id = speakerId || DECK.guide || 'guide';
    const a = World.anchorOf(id) || World.anchorOf(DECK.guide || 'guide') || { x: VW / 2, y: VH * 0.6 };
    const def = chars()[id] || {};
    overhead.style.color = def.textColor || DECK.textColor || '';
    overhead.style.width = '';
    const w = Math.min(overhead.offsetWidth, LAYOUT.overheadWidth || 640);
    overhead.style.width = w + 'px';
    overhead.style.left = Math.max(12, Math.min(VW - w - 12, a.x - w / 2)) + 'px';
    overhead.style.bottom = Math.max(8, VH - a.y + 14) + 'px';
  }

  /** Type a line. Where it appears depends on DECK.layout.narration. quiet = a quip, not the talk's narration. */
  function type(text, speaker, quiet, speakerId) {
    clearInterval(typer); clearTimeout(quipTimer);
    const html = String(text || '');
    const toOverhead = MODE === 'overhead' || (MODE === 'notes' && quiet);
    if (MODE === 'notes' && !quiet) { overhead.classList.add('hidden'); dialogueEl.innerHTML = ''; return; }
    const el = toOverhead ? overheadText : dialogueEl;
    if ($('speaker')) $('speaker').textContent = speaker ?? DECK.speaker ?? '';
    if (toOverhead) {
      overhead.classList.toggle('hidden', !html);
      overhead.style.width = '';
      el.innerHTML = html;
      placeOverhead(speakerId);
    }
    fitInto(el, html, quiet);
    if (toOverhead) placeOverhead(speakerId);
    if (MODE === 'notes' && quiet) quipTimer = setTimeout(() => overhead.classList.add('hidden'), 5000);
    const plain = html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ');
    typed = { el, html };
    if (reduced || !plain) { el.innerHTML = html; el.classList.remove('typing'); return; }
    el.textContent = '';
    el.classList.add('typing');
    const stepN = DECK.typeSpeed || 2;
    let i = 0;
    typer = setInterval(() => {
      i += stepN;
      el.textContent = plain.slice(0, i);
      if (i >= plain.length) finishTyping();
    }, 16);
  }

  function finishTyping() {
    clearInterval(typer);
    if (typed) { typed.el.innerHTML = typed.html; typed.el.classList.remove('typing'); }
  }

  function clearNarration() {
    clearInterval(typer); clearTimeout(quipTimer);
    dialogueEl.textContent = ''; dialogueEl.classList.remove('typing');
    overheadText.textContent = ''; overhead.classList.add('hidden');
  }

  // ---------------- HUD ----------------
  function buildNav() {
    const nav = $('section-nav');
    if (!nav || typeof SECTIONS === 'undefined') return;
    nav.innerHTML = SECTIONS.map(s => `<button data-s="${attr(s.id)}" title="${attr(s.name || s.label)}">${s.label}</button>`).join('');
    nav.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      e.stopPropagation();
      const t = SCENES.findIndex(sc => sc.section === b.dataset.s);
      if (t >= 0) go(t);
    });
  }

  function sectionOf(scene) { return (typeof SECTIONS !== 'undefined' ? SECTIONS : []).find(s => s.id === scene.section); }

  function updateHud(scene) {
    const sec = sectionOf(scene);
    const room = World.room() || {};
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set('room-name', scene.place || room.label || '');
    set('section-name', sec ? (sec.name || sec.label) : (DECK.short || DECK.title || ''));
    const fmt = DECK.counter || '{n}/{total}';
    set('counter', fmt.replace('{nn}', String(index).padStart(2, '0')).replace('{n}', index).replace('{total}', SCENES.length - 1));
    document.querySelectorAll('#section-nav button').forEach(b => b.classList.toggle('active', !!sec && b.dataset.s === sec.id));
    const nb = $('next-btn'); if (nb) nb.style.visibility = index === SCENES.length - 1 && step >= lastStep(scene) ? 'hidden' : '';
    document.body.dataset.room = World.key || '';
    document.body.dataset.section = scene.section || '';
    flashVerb(scene.verb);
    if (debug) showDebug();
  }

  function flashVerb(v) {
    const bar = $('verbs');
    if (!bar) return;
    bar.querySelectorAll('[data-verb]').forEach(b => b.classList.remove('active'));
    const el = bar.querySelector(`[data-verb="${v || DECK.defaultVerb || 'look'}"]`);
    if (el) { el.classList.add('active'); setTimeout(() => el.classList.remove('active'), 1600); }
  }

  function showDebug() {
    const sc = SCENES[index] || {};
    const g = World.guide();
    $('debug').textContent = `scene ${index}/${SCENES.length - 1} · step ${step}/${lastStep(sc)} · room ${World.key} · guide ${Math.round(g.targetX)},${g.targetY ?? 'floor'}${sc.mood ? ' · mood ' + sc.mood : ''}${issues[index] ? ' · ⚠ ' + issues[index].join(' | ') : ''}`;
  }

  // ---------------- hooks (per-deck chrome: inventory, party HP, taskbar…) ----------------
  function hook(name) {
    const fn = DECK[name];
    if (typeof fn !== 'function') return;
    try { fn({ scene: SCENES[index], index, step, World, Engine: api, $ }); }
    catch (e) { note(index, `DECK.${name} hook failed: ${e.message}`); console.error(e); }
  }

  // ---------------- scene changes ----------------
  const mirror = (kind) => kind.replace(/-(left|right)$/, (m, d) => (d === 'left' ? '-right' : '-left'));
  function setHash() { try { history.replaceState(null, '', '#' + index + (step ? '.' + step : '')); } catch (e) { /* file:// */ } }

  async function go(i, instant = false, landing = 0) {
    if (i < 0 || i >= SCENES.length) return;
    if (busy) { pending = { i, landing }; World.setHurry(true); return; }
    if (i === index && !instant) return;
    busy = true;
    World.setHurry(false);
    const scene = SCENES[i], prev = SCENES[index], forward = i > index;
    if (prev) hook('onLeave');
    index = i;
    step = landing === 'last' ? lastStep(scene) : Math.min(Number(landing) || 0, lastStep(scene));
    setHash();
    clearNarration();
    clearHover();
    panelsEl.querySelectorAll('.panel').forEach(p => p.classList.add('out'));
    document.body.classList.remove('embed-full');

    const g = World.guide();
    const showGuide = scene.guide !== false;
    const baseX = scene.x ?? DECK.guideX ?? 40;
    const baseY = scene.y ?? null;
    const pathEnd = scene.path && scene.path.length ? scene.path[scene.path.length - 1] : null;
    const roomChanges = !prev || prev.room !== scene.room;
    let kind = scene.transition || DECK.transition || 'iris';
    if (!forward && prev) kind = mirror(prev.transition || DECK.transition || 'iris');
    if (instant || reduced || !prev) kind = 'none';
    let entry = scene.entry || DECK.entry || 'side';
    if (entry === 'side') entry = forward ? 'left' : 'right';
    else if (!forward && (entry === 'left' || entry === 'right')) entry = entry === 'left' ? 'right' : 'left';
    const walkMs = DECK.walkInMs || 1300;

    if (roomChanges && kind !== 'none') {
      const walkOut = kind.startsWith('walk');
      const exitStyle = (prev && (prev.entry || DECK.entry)) === 'appear' || entry === 'appear' ? 'fade' : 'walk';
      if (g.visible && g.alpha > 0.5) {
        if (exitStyle === 'fade') { g.fadeTo(0); await wait(260); }
        else {
          g.setTarget(forward ? World.W + 18 : -18, false, walkOut ? 900 : 1100);
          await (walkOut ? waitFor(() => !g.isWalking(), 1000) : wait(260));
        }
      }
      await World.transition(kind, 'close', DECK.transitionMs || 420);
      World.load(scene.room, scene.mood);
      World.setStep(step);
      updateHud(scene);
      World.setNPCs([], true);
      World.setNPCs(npcsFor(scene, step), false);
      World.cue(cueFor(scene, step));
      g.visible = showGuide;
      g.face(null);
      const tx = pathEnd ? pathEnd[0] : baseX, ty = pathEnd ? (pathEnd[1] ?? null) : baseY;
      if (entry === 'appear' || entry === 'none') {
        g.setTarget(tx, true, undefined, ty);
        if (entry === 'appear') { g.alpha = 0; g.fadeTo(1); } else { g.alpha = 1; g.fadeTo(1); }
      } else {
        const sx = entry === 'left' ? -14 : entry === 'right' ? World.W + 14 : (scene.path ? scene.path[0][0] : baseX);
        const sy = entry === 'top' ? -2 : entry === 'bottom' ? World.H + 40 : (scene.path ? (scene.path[0][1] ?? null) : baseY);
        g.setTarget(sx, true, undefined, sy);
        g.alpha = 1; g.fadeTo(1);
        if (scene.path) g.walkPath(scene.path, scene.pathMs || walkMs * 1.6);
        else g.setTarget(tx, false, walkMs, ty);
      }
      await World.transition(kind, 'open', DECK.transitionMs || 420);
      await waitFor(() => !g.isWalking() || pending !== null, scene.path ? 5000 : 2400);
      g.setTarget(tx, true, undefined, ty);
    } else {
      if (roomChanges) World.load(scene.room, scene.mood);
      else if (World.room()) World.room().mood = scene.mood || null;
      World.setStep(step);
      World.setNPCs(npcsFor(scene, step), instant || roomChanges);
      World.cue(cueFor(scene, step));
      g.visible = showGuide;
      g.fadeTo(1); if (instant || roomChanges) g.alpha = 1;
      if (scene.path && !instant && !roomChanges) {
        g.walkPath(scene.path, scene.pathMs);
        await waitFor(() => !g.isWalking() || pending !== null, 6000);
        g.setTarget(pathEnd[0], true, undefined, pathEnd[1] ?? null);
      } else {
        const pace = scene.x !== undefined && scene.pace === false ? 0 : (DECK.pace ?? 10);
        const x = pathEnd ? pathEnd[0] : instant || roomChanges ? baseX : baseX + (i % 2 ? pace : 0);
        g.setTarget(x, instant || roomChanges || !!pathEnd, undefined, pathEnd ? (pathEnd[1] ?? null) : baseY);
        if (!instant) await wait(170);
      }
    }
    g.face(scene.face || DECK.face || 1);

    renderPanels(scene, step, 'all');
    updateHud(scene);
    type(lineFor(scene, step), scene.speaker, false, scene.speakerId);
    hook('onScene');
    presenterSync();
    busy = false;
    World.setHurry(false);
    Autoplay.onScene();
    if (pending !== null) { const n = pending; pending = null; go(n.i, false, n.landing); }
  }

  /** Reveal or hide steps inside the current scene. */
  function setStep(s) {
    const sc = SCENES[index];
    if (!sc) return;
    s = Math.max(0, Math.min(s, lastStep(sc)));
    if (s === step) return;
    const before = step;
    step = s;
    setHash();
    World.setStep(s);
    World.setNPCs(npcsFor(sc, s), false);
    World.cue(cueFor(sc, s));
    renderPanels(sc, s, s > before ? s : 'none');
    if (Array.isArray(sc.dialogue) && lineFor(sc, s) !== lineFor(sc, before)) type(lineFor(sc, s), sc.speaker, false, sc.speakerId);
    if (Array.isArray(sc.verbs)) flashVerb(sc.verbs[Math.min(s, sc.verbs.length - 1)]);
    updateHud(sc);
    hook('onStep');
    presenterSync();
    Autoplay.onScene();
  }

  function next() {
    if (busy) { go(index + 1); return; }
    const sc = SCENES[index];
    if (sc && step < lastStep(sc)) setStep(step + 1); else go(index + 1);
  }
  function prev() {
    if (busy) { go(index - 1, false, 'last'); return; }
    if (step > 0) setStep(step - 1); else go(index - 1, false, 'last');
  }

  // ---------------- interaction ----------------
  function clearHover() {
    World.setHover(null);
    const line = $('hover-line'); if (line) line.textContent = DECK.hoverDefault || '';
  }

  const rotation = {};
  function interact(h) {
    const lines = Array.isArray(h.say) ? h.say : [h.say];
    const k = (rotation[h.id || h.name] = ((rotation[h.id || h.name] ?? -1) + 1) % lines.length);
    const isNpc = h.kind === 'actor' && h.id !== (DECK.guide || 'guide');
    type(lines[k], isNpc ? h.name : (DECK.speaker || ''), true, isNpc ? h.id : (DECK.guide || 'guide'));
    flashVerb(h.verbKey || (h.kind === 'actor' ? 'talk' : 'look'));
  }

  // ---------------- autoplay ----------------
  function sceneSeconds(i) {
    const holds = SCENES.reduce((a, s) => a + (s.hold || 0), 0);
    const free = SCENES.filter(s => !s.hold).length || 1;
    const total = (DECK.talkMinutes || 20) * 60;
    return SCENES[i].hold || Math.max(6, (total - holds) / free);
  }
  const expectedAt = (i) => SCENES.slice(0, i).reduce((a, _, k) => a + sceneSeconds(k), 0);

  const Autoplay = (() => {
    let on = false, timer = null;
    function schedule() {
      clearTimeout(timer);
      if (!on) return;
      if (index >= SCENES.length - 1 && step >= lastStep(SCENES[index])) { toggle(false); return; }
      const ms = 1000 * sceneSeconds(index) / (lastStep(SCENES[index]) + 1);
      timer = setTimeout(() => (busy ? schedule() : next()), ms);
    }
    function toggle(v = !on) {
      on = v;
      document.body.classList.toggle('autoplay', on);
      const b = $('play-btn'); if (b) b.textContent = on ? (DECK.pauseLabel || 'Pause') : (DECK.playLabel || 'Play');
      const badge = $('badge');
      if (badge && on) { badge.classList.remove('hidden'); badge.classList.remove('show'); void badge.offsetWidth; badge.classList.add('show'); setTimeout(() => badge.classList.add('hidden'), 3200); }
      if (on && index <= 0) next(); else schedule();
    }
    return { toggle, onScene: schedule, get on() { return on; } };
  })();

  // ---------------- presenter window (N) ----------------
  let presenter = null;
  const plain = (h) => String(h || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ');
  function summary(sc) {
    if (!sc) return null;
    const p = panelsOf(sc)[0] || {};
    return { room: sc.room, section: (sectionOf(sc) || {}).label || '', what: plain(p.title || p.heading || p.label || p.text || p.body || (p.items && p.items[0] && (p.items[0].label || p.items[0])) || p.type || ''), line: plain(lineFor(sc, 0)).slice(0, 160) };
  }
  function presenterSync() {
    if (!presenter || presenter.closed) return;
    const sc = SCENES[index] || {};
    try {
      presenter.postMessage({
        type: 'deck-state', title: DECK.title || '', index, total: SCENES.length - 1, step, steps: lastStep(sc) + 1,
        section: (sectionOf(sc) || {}).name || '', room: (World.room() || {}).label || World.key,
        narration: plain(lineFor(sc, step)), lines: Array.isArray(sc.dialogue) ? sc.dialogue.map(plain) : null,
        notes: sc.notes || '', next: summary(SCENES[index + 1]), talkMinutes: DECK.talkMinutes || null,
        expectedAt: expectedAt(index), mode: MODE,
      }, '*');
    } catch (e) { presenter = null; }
  }
  function openPresenter() {
    presenter = window.open(DECK.presenterUrl || 'presenter.html', 'deck-presenter', 'width=1000,height=660');
    setTimeout(presenterSync, 700);
  }

  window.addEventListener('message', (e) => {
    const d = e.data;
    if (d && d.type === 'deck-nav') {
      if (e.source && e.source !== window) presenter = e.source;
      if (d.dir === 'next') next(); else if (d.dir === 'prev') prev();
      else if (d.dir === 'go') go(d.index); else if (d.dir === 'blackout') { const b = $('blackout'); if (b) b.classList.toggle('hidden'); }
      presenterSync();
      return;
    }
    const sc = SCENES[index];
    if (d === 'animation-complete' && sc && sc.autoAdvance === 'message' && !busy) next();
  });

  // ---------------- input ----------------
  function bind() {
    document.addEventListener('keydown', (e) => {
      if (e.target.closest && e.target.closest('input, textarea, [contenteditable]')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const sc = SCENES[index] || {};
      const blackout = $('blackout');
      if (blackout && !blackout.classList.contains('hidden') && !['b', 'B', '.'].includes(e.key)) {
        blackout.classList.add('hidden'); e.preventDefault(); return;
      }
      switch (e.key) {
        case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'Enter':
          e.preventDefault(); next(); return;
        case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace':
          e.preventDefault(); prev(); return;
        case 'Home': e.preventDefault(); go(0); return;
        case 'End': e.preventDefault(); go(SCENES.length - 1, false, 'last'); return;
        case 'f': case 'F':
          if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
          return;
        case 'b': case 'B': case '.': if (blackout) blackout.classList.toggle('hidden'); return;
        case 'p': case 'P': Autoplay.toggle(); return;
        case 'n': case 'N': openPresenter(); return;
        case 'd': case 'D':
          debug = !debug; document.body.classList.toggle('debug', debug);
          $('debug').classList.toggle('hidden', !debug); World.setDebug(debug); if (debug) showDebug();
          return;
      }
      if (sc.title && e.key.length === 1) next();   // title screen: any key starts
    });

    viewport.addEventListener('click', (e) => {
      if (e.target.closest('a, button, iframe, video, input, .no-advance, .panel.media, #hud')) return;
      const h = World.hitTest(e.clientX, e.clientY);
      if (h) { interact(h); return; }
      next();
    });
    viewport.addEventListener('mousemove', (e) => {
      const h = e.target.closest('.panel, #hud') ? null : World.hitTest(e.clientX, e.clientY);
      World.setHover(h);
      const line = $('hover-line');
      if (line) line.textContent = h ? `${h.verb || 'Look at'} ${h.name}` : (DECK.hoverDefault || '');
    });
    viewport.addEventListener('mouseleave', clearHover);
    let tx = null;
    viewport.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
    viewport.addEventListener('touchend', (e) => {
      if (tx === null) return;
      const dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 50) { e.preventDefault(); dx < 0 ? next() : prev(); }
    });
    const nb = $('next-btn'), pb = $('prev-btn'), play = $('play-btn');
    if (nb) nb.addEventListener('click', (e) => { e.stopPropagation(); next(); });
    if (pb) pb.addEventListener('click', (e) => { e.stopPropagation(); prev(); });
    if (play) play.addEventListener('click', (e) => { e.stopPropagation(); Autoplay.toggle(); });
    document.querySelectorAll('#verbs [data-verb]').forEach(b => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const v = (DECK.verbQuips || {})[b.dataset.verb];
      if (v) type(Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v, undefined, true);
      flashVerb(b.dataset.verb);
    }));
    window.addEventListener('hashchange', () => {
      const [h, s] = location.hash.slice(1).split('.').map(n => parseInt(n, 10));
      if (!isNaN(h) && (h !== index || (s || 0) !== step)) go(h, true, s || 0);
    });
    window.addEventListener('resize', () => { fit(); panelsEl.querySelectorAll('.embed').forEach(sizeEmbed); });
  }

  // ---------------- boot ----------------
  async function start() {
    fit();
    if (typeof SCENES === 'undefined' || !SCENES.length) { console.error('[deck] SCENES is empty'); return; }
    if (DECK.guide) World.setGuide(DECK.guide);
    buildNav();
    await Promise.all([World.start(), preload()]);
    const pre = $('preloader'); if (pre) pre.classList.add('hidden');
    bind();
    hook('onStart');
    const [h, s] = location.hash.slice(1).split('.').map(n => parseInt(n, 10));
    await go(!isNaN(h) && h >= 0 && h < SCENES.length ? h : 0, true, s || 0);
    document.body.classList.add('ready');
  }

  api = {
    start, go, next, prev, setStep, say: type, finishTyping, openPresenter, lastStep: (i) => lastStep(SCENES[i]),
    get index() { return index; }, get step() { return step; }, get count() { return SCENES.length; }, get busy() { return busy; },
    get issues() { return issues; }, get missing() { return [...missing]; }, get layout() { return LAYOUT; },
  };
  return api;
})();

(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => Engine.start());
