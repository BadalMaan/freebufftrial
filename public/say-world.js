/* ══════════════════════════════════════════════════════════════════════
   SAY IT · photo-real game worlds

   Every card is a real photograph, cut out of its white background
   (public/images/say/cut/*.webp), living inside a painted, animated world:

   FRUITS   a long wooden table rolls toward the player and brings one fruit
            at a time. Right answer: a blade slices it in two, the halves
            show their juicy inside and ride off the table. Wrong answer: the
            fruit flies at the screen and SPLATS on the glass, juice drips
            down, then a wiper cleans the screen for the next fruit.
   ANIMALS  each animal walks into its own habitat (savanna, farm, jungle,
            pond, desert, underwater) and keeps doing its thing: the lion
            roars, the elephant stomps, the rabbit hops. Right answer: it
            calms down and SITS. Wrong answer: it charges the camera and
            claws, bites or cracks the screen.
   COLOURS  a colour superhero lands on a rooftop in a night city and uses
            its colour power: red flies, blue makes a wave, green smashes,
            yellow throws lightning, orange burns, purple casts magic...
   BODY     a hologram body-scanner lab: the photo materialises under the
            scan beam. Right answer: MATCH, and the part acts (the eye
            blinks, teeth get brushed, feet walk). Wrong: the scanner glitches.
   WORDS    a theatre stage with a spotlight.

   Exposes the same window.SAY3D API the page already speaks:
   mount(canvas, opts) · show(section, item) · act(item) → ms · wrong() → ms
   clear() · setHero()
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const c01 = (v) => clamp(v, 0, 1);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const eOut = (t) => 1 - Math.pow(1 - c01(t), 3);
  const eIn = (t) => Math.pow(c01(t), 3);
  const eInOut = (t) => { t = c01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const eBack = (t) => { t = c01(t); const s = 1.9; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); };
  const FONT = (px) => '900 ' + Math.round(px) + 'px Manrope, system-ui, -apple-system, "Segoe UI", sans-serif';

  const CUT_DIR = '/images/say/cut/';
  const PHOTO_DIR = '/images/say/';
  const CUTS = new Set(('apple ball banana book c-black c-blue c-brown c-green c-orange c-pink c-purple c-red c-white ' +
    'c-yellow camel car cat cow dog door duck elephant finger fish flower frog goat grapes guava hand hen horse kite ' +
    'lion mango milk monkey orange papaya parrot peacock pear pineapple pomegranate rabbit shoe snake strawberry sun ' +
    'table tiger tree water watermelon').split(' '));
  const BODY_PHOTOS = new Set('eye ear nose mouth hand foot head hair teeth tongue finger knee shoulder elbow'.split(' '));

  const E = { ready: false };
  let cv = null, ctx = null, DPR = 1, Wd = 0, Ht = 0;
  let box = { top: 120, bottom: 500, cx: 0, S: 380 };
  let sfx = () => {};
  let scene = 'stage', subj = null, last = 0, T = 0;
  let shake = 0, flash = null, danger = 0;
  let parts = [], texts = [];
  let glass = null, gctx = null, glassA = 0, glassOn = false, drips = [], wiper = null;
  let bgCanvas = null, bgKey = '';
  const off = document.createElement('canvas');
  const offx = off.getContext('2d');

  /* ── images ──────────────────────────────────────────────────────────── */
  const IMG = {};
  function img(url) {
    if (IMG[url]) return IMG[url];
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => { im.ok = true; };
    im.onerror = () => { im.bad = true; };
    im.src = url;
    IMG[url] = im;
    return im;
  }
  function emojiImg(ch) {
    const key = 'emoji:' + ch;
    if (IMG[key]) return IMG[key];
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = '200px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    x.fillText(ch, 128, 140);
    c.ok = true;
    IMG[key] = c;
    return c;
  }
  const ready = (im) => im && (im.ok || im.tagName === 'CANVAS');
  const iw = (im) => im.naturalWidth || im.width;
  const ih = (im) => im.naturalHeight || im.height;
  function fit(im, mw, mh) {
    const w = iw(im) || 1, h = ih(im) || 1;
    const k = Math.min(mw / w, mh / h);
    return { w: w * k, h: h * k };
  }
  const keyOf = (item) => String((item && item.en) || '').trim().toLowerCase();
  function subjectImage(sec, item) {
    if (item && item.img) return img(item.img);
    const k = keyOf(item);
    if (sec === 'body' && BODY_PHOTOS.has(k)) return img(PHOTO_DIR + k + '.jpg');
    if (sec === 'colours') { if (CUTS.has('c-' + k)) return img(CUT_DIR + 'c-' + k + '.webp'); }
    else if (CUTS.has(k)) return img(CUT_DIR + k + '.webp');
    return emojiImg((item && item.emoji) || '⭐');
  }
  function sceneFor(sec) {
    if (sec === 'fruits') return 'fruit';
    if (sec === 'animals') return 'animal';
    if (sec === 'colours') return 'hero';
    if (sec === 'body') return 'lab';
    return 'stage';
  }

  /* ── small drawing helpers ───────────────────────────────────────────── */
  function heartPath(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y + s * 0.3);
    c.bezierCurveTo(x, y, x - s * 0.5, y - s * 0.05, x - s * 0.5, y + s * 0.3);
    c.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.75, x, y + s);
    c.bezierCurveTo(x, y + s * 0.75, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
    c.bezierCurveTo(x + s * 0.5, y - s * 0.05, x, y, x, y + s * 0.3);
    c.closePath();
  }
  function starPath(c, x, y, r1, r2, n) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? r2 : r1, a = -PI / 2 + i * PI / n;
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.closePath();
  }
  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function hexA(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function shadowEllipse(x, y, rx, ry, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, 'rgba(0,0,0,' + a + ')');
    g.addColorStop(0.6, 'rgba(0,0,0,' + a * 0.45 + ')');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.translate(-x, -y);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  /* draw an image into the scratch canvas, let fn paint over it (source-atop),
     then draw the result. Used for shine sweeps and grey-out tints. */
  function drawTinted(im, x, y, w, h, fn) {
    const pw = Math.max(2, Math.ceil(w * DPR)), ph = Math.max(2, Math.ceil(h * DPR));
    if (off.width < pw || off.height < ph) { off.width = Math.max(off.width, pw); off.height = Math.max(off.height, ph); }
    offx.setTransform(1, 0, 0, 1, 0, 0);
    offx.globalCompositeOperation = 'source-over';
    offx.clearRect(0, 0, pw + 2, ph + 2);
    offx.drawImage(im, 0, 0, pw, ph);
    offx.globalCompositeOperation = 'source-atop';
    offx.setTransform(DPR, 0, 0, DPR, 0, 0);
    fn(offx, w, h);
    offx.setTransform(1, 0, 0, 1, 0, 0);
    offx.globalCompositeOperation = 'source-over';
    ctx.drawImage(off, 0, 0, pw, ph, x, y, w, h);
  }
  /* image drawn as horizontal strips: f(v) → {y, dx} in local px. */
  function drawHStrips(im, x, y, w, h, n, f) {
    const sw = iw(im), sh = ih(im);
    for (let i = 0; i < n; i++) {
      const v0 = i / n, v1 = (i + 1) / n;
      const a = f(v0), b = f(v1);
      ctx.drawImage(im, 0, v0 * sh, sw, (v1 - v0) * sh, x + a.dx, y + a.y, w, Math.max(0.5, b.y - a.y) + 0.7);
    }
  }
  /* image drawn as vertical strips: f(u) → dy. For swimming / slithering. */
  function drawVStrips(im, x, y, w, h, n, f) {
    const sw = iw(im), sh = ih(im);
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n;
      ctx.drawImage(im, u0 * sw, 0, (u1 - u0) * sw, sh, x + u0 * w, y + f((u0 + u1) / 2), (u1 - u0) * w + 0.7, h);
    }
  }

  /* ── particles ───────────────────────────────────────────────────────── */
  function P(o) {
    if (parts.length > 700) parts.shift();
    parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, t: 0, size: 6, rot: 0, vr: 0,
      color: '#fff', kind: 'dot', drag: 0, a: 1, grow: 0 }, o));
  }
  function burst(kind, x, y, n, o) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), sp = rnd(o.sp0 || 60, o.sp1 || 260);
      P(Object.assign({ kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + (o.up || 0),
        life: rnd(o.l0 || 0.6, o.l1 || 1.1), size: rnd(o.s0 || 4, o.s1 || 9), rot: rnd(0, TAU), vr: rnd(-6, 6),
        color: Array.isArray(o.color) ? pick(o.color) : o.color }, o.extra || {}));
    }
  }
  function ring(x, y, color, r0, r1, life, flat, width) {
    P({ kind: 'ring', x, y, size: r0, grow: (r1 - r0) / life, life, color, flat: flat || 1, w: width || 4 });
  }
  function stepParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += dt;
      if (p.t >= p.life) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt;
      if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.size += p.grow * dt;
      if (p.sway) p.x += Math.sin(T * p.sway + p.seed) * 30 * dt;
      const k = p.t / p.life;
      const a = p.a * (p.fadeIn ? Math.min(1, p.t / p.fadeIn) : 1) * (k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1);
      if (a <= 0.01 || p.size <= 0.2) continue;
      ctx.globalAlpha = a;
      const s = p.size;
      switch (p.kind) {
        case 'drop': {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          const sp = Math.hypot(p.vx, p.vy);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.atan2(p.vy, p.vx));
          ctx.ellipse(0, 0, s * (1 + Math.min(1.4, sp / 500)), s, 0, 0, TAU);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.55)';
          ctx.beginPath();
          ctx.arc(-s * 0.2, -s * 0.35, s * 0.3, 0, TAU);
          ctx.fill();
          ctx.restore();
          break;
        }
        case 'spark': {
          ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s * 2.2);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.25, p.color);
          g.addColorStop(1, hexA(p.color.length === 7 ? p.color : '#ffffff', 0));
          ctx.fillStyle = g;
          ctx.fillRect(p.x - s * 2.2, p.y - s * 2.2, s * 4.4, s * 4.4);
          ctx.globalCompositeOperation = 'source-over';
          break;
        }
        case 'star':
          ctx.fillStyle = p.color;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          starPath(ctx, 0, 0, s, s * 0.45, 5); ctx.fill();
          ctx.restore();
          break;
        case 'heart':
          ctx.fillStyle = p.color;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.t * 4 + p.rot) * 0.25);
          heartPath(ctx, 0, -s / 2, s); ctx.fill();
          ctx.restore();
          break;
        case 'dust':
        case 'smoke': {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s);
          g.addColorStop(0, hexA(p.color, p.kind === 'smoke' ? 0.85 : 0.55));
          g.addColorStop(1, hexA(p.color, 0));
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill();
          break;
        }
        case 'flame': {
          ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s);
          const hot = 1 - k;
          g.addColorStop(0, 'rgba(255,' + Math.round(200 + 55 * hot) + ',' + Math.round(120 * hot) + ',0.95)');
          g.addColorStop(0.45, 'rgba(255,' + Math.round(90 + 60 * hot) + ',20,0.55)');
          g.addColorStop(1, 'rgba(200,30,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
          break;
        }
        case 'ring':
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.w * (1 - k * 0.7);
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, Math.max(0.1, s), Math.max(0.1, s * p.flat), 0, 0, TAU);
          ctx.stroke();
          break;
        case 'arc':
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 5 * (1 - k * 0.6);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.1, s), p.dir - 0.7, p.dir + 0.7);
          ctx.stroke();
          break;
        case 'bubble':
          ctx.strokeStyle = 'rgba(255,255,255,.85)';
          ctx.lineWidth = 1.6;
          ctx.fillStyle = 'rgba(190,235,255,.18)';
          ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,.8)';
          ctx.beginPath(); ctx.arc(p.x - s * 0.35, p.y - s * 0.35, s * 0.22, 0, TAU); ctx.fill();
          break;
        case 'snow':
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill();
          break;
        case 'petal':
        case 'feather':
        case 'confetti':
          ctx.fillStyle = p.color;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          if (p.kind === 'confetti') { ctx.scale(1, Math.cos(p.t * 9 + p.rot)); ctx.fillRect(-s / 2, -s * 0.3, s, s * 0.6); }
          else {
            ctx.beginPath(); ctx.ellipse(0, 0, s, s * (p.kind === 'feather' ? 0.32 : 0.55), 0, 0, TAU); ctx.fill();
            if (p.kind === 'feather') { ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.stroke(); }
          }
          ctx.restore();
          break;
        case 'shard':
          ctx.fillStyle = p.color;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.beginPath(); ctx.moveTo(-s, -s * 0.4); ctx.lineTo(s * 0.2, -s); ctx.lineTo(s, s * 0.2); ctx.lineTo(-s * 0.3, s * 0.8); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.18)';
          ctx.beginPath(); ctx.moveTo(-s, -s * 0.4); ctx.lineTo(s * 0.2, -s); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
          ctx.restore();
          break;
        case 'chunk':
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.drawImage(p.im, p.sx, p.sy, p.sw, p.sh, -s / 2, -s / 2, s, s);
          ctx.restore();
          break;
        case 'glyph':
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.t * 3 + p.rot) * 0.2);
          ctx.font = (p.bold ? '900 ' : '') + Math.round(s) + 'px Manrope, "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          if (p.stroke) { ctx.lineWidth = s * 0.14; ctx.strokeStyle = p.stroke; ctx.strokeText(p.ch, 0, 0); }
          ctx.fillStyle = p.color; ctx.fillText(p.ch, 0, 0);
          ctx.restore();
          break;
        default:
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ── comic word bursts ───────────────────────────────────────────────── */
  function say(text, x, y, color, size, opt) {
    texts.push(Object.assign({ text, x, y, color, size: size || 54, t: 0, life: 1.25, rot: rnd(-0.12, 0.12) }, opt || {}));
  }
  function stepTexts(dt) {
    for (let i = texts.length - 1; i >= 0; i--) {
      const s = texts[i];
      s.t += dt;
      if (s.t > s.life) { texts.splice(i, 1); continue; }
      const k = s.t / s.life;
      if (!s.free) s.y = Math.max(s.y, box.top + s.size * 0.5 + 96);
      const sc = s.t < 0.28 ? eBack(s.t / 0.28) : 1 + (s.t - 0.28) * 0.06;
      const a = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(s.x, s.y - k * 26);
      ctx.rotate(s.rot);
      ctx.scale(sc, sc);
      ctx.font = FONT(s.size);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = s.size * 0.26;
      ctx.strokeStyle = 'rgba(10,14,30,.55)';
      ctx.strokeText(s.text, 3, 5);
      ctx.lineWidth = s.size * 0.2;
      ctx.strokeStyle = s.stroke || '#ffffff';
      ctx.strokeText(s.text, 0, 0);
      const g = ctx.createLinearGradient(0, -s.size / 2, 0, s.size / 2);
      g.addColorStop(0, s.color2 || '#ffffff');
      g.addColorStop(0.35, s.color);
      g.addColorStop(1, s.color);
      ctx.fillStyle = g;
      ctx.fillText(s.text, 0, 0);
      ctx.restore();
    }
  }

  /* ── the glass: what sticks to the screen (juice, claws, cracks) ────── */
  function ensureGlass() {
    if (!glass) { glass = document.createElement('canvas'); gctx = glass.getContext('2d'); }
    if (glass.width !== Math.round(Wd * DPR) || glass.height !== Math.round(Ht * DPR)) {
      glass.width = Math.round(Wd * DPR);
      glass.height = Math.round(Ht * DPR);
    }
    gctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  function clearGlass() {
    if (gctx) { gctx.setTransform(1, 0, 0, 1, 0, 0); gctx.clearRect(0, 0, glass.width, glass.height); gctx.setTransform(DPR, 0, 0, DPR, 0, 0); }
    glassOn = false; glassA = 0; drips = []; wiper = null;
  }
  function glassUse() { ensureGlass(); glassOn = true; glassA = 1; }
  function drawGlass(dt) {
    if (!glassOn) return;
    for (let i = drips.length - 1; i >= 0; i--) {
      const d = drips[i];
      d.t += dt;
      if (d.t > d.life) { drips.splice(i, 1); continue; }
      const v = d.v * (1 - d.t / d.life * 0.8);
      d.y += v * dt;
      d.x += Math.sin(d.t * 3 + d.seed) * 4 * dt;
      d.r = Math.max(1.2, d.r - dt * d.shrink);
      gctx.fillStyle = d.color;
      gctx.beginPath();
      gctx.arc(d.x, d.y, d.r, 0, TAU);
      gctx.fill();
      if (d.shine) { gctx.fillStyle = 'rgba(255,255,255,.35)'; gctx.beginPath(); gctx.arc(d.x - d.r * 0.3, d.y - d.r * 0.2, d.r * 0.35, 0, TAU); gctx.fill(); }
    }
    if (wiper) stepWiper(dt);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = glassA;
    ctx.drawImage(glass, 0, 0);
    ctx.restore();
    if (wiper) drawWiper();
  }
  function addDrips(x, y, R, color, n, shine) {
    for (let i = 0; i < n; i++) {
      drips.push({ x: x + rnd(-R, R) * 0.85, y: y + rnd(0.1, 0.6) * R, v: rnd(40, 120), r: rnd(3.5, 8), shrink: rnd(1, 3),
        life: rnd(1.0, 2.2), t: 0, color, seed: rnd(0, 9), shine });
    }
  }
  function splat(x, y, R, color, flesh, seeds) {
    const g = gctx;
    g.save();
    // radiating streaks
    for (let i = 0; i < 16; i++) {
      const a = rnd(0, TAU), len = R * rnd(0.9, 1.9), w = R * rnd(0.06, 0.16);
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(x + Math.cos(a + PI / 2) * w, y + Math.sin(a + PI / 2) * w);
      g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      g.lineTo(x + Math.cos(a - PI / 2) * w, y + Math.sin(a - PI / 2) * w);
      g.fill();
      g.beginPath();
      g.arc(x + Math.cos(a) * len, y + Math.sin(a) * len, w * rnd(0.8, 1.6), 0, TAU);
      g.fill();
    }
    // the main blob
    g.beginPath();
    const n = 22;
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU, r = R * (0.62 + Math.random() * 0.35);
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.92;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fillStyle = color;
    g.fill();
    // flesh mush in the middle
    const fg = g.createRadialGradient(x, y, 0, x, y, R * 0.55);
    fg.addColorStop(0, flesh || color);
    fg.addColorStop(1, hexA(flesh || color, 0));
    g.fillStyle = fg;
    g.beginPath(); g.arc(x, y, R * 0.55, 0, TAU); g.fill();
    // droplets around
    for (let i = 0; i < 40; i++) {
      const a = rnd(0, TAU), d = R * rnd(0.8, 2.2), r = rnd(2, R * 0.09);
      g.fillStyle = color;
      g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r, 0, TAU); g.fill();
    }
    if (seeds) {
      for (let i = 0; i < 12; i++) {
        const a = rnd(0, TAU), d = R * rnd(0, 0.7);
        g.fillStyle = seeds;
        g.save(); g.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); g.rotate(rnd(0, TAU));
        g.beginPath(); g.ellipse(0, 0, R * 0.05, R * 0.03, 0, 0, TAU); g.fill(); g.restore();
      }
    }
    // wet highlights
    g.strokeStyle = 'rgba(255,255,255,.45)';
    g.lineWidth = Math.max(2, R * 0.03);
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = rnd(PI * 1.05, PI * 1.6), r = R * rnd(0.3, 0.6);
      g.beginPath(); g.arc(x, y, r, a, a + rnd(0.2, 0.5)); g.stroke();
    }
    g.restore();
  }
  function crackAt(x, y, R, glow) {
    const g = gctx;
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const rays = 13;
    const ends = [];
    for (let i = 0; i < rays; i++) {
      const a = i / rays * TAU + rnd(-0.15, 0.15);
      const len = R * rnd(0.7, 1.6);
      const pts = [[x, y]];
      let px = x, py = y;
      const seg = 7;
      for (let s = 1; s <= seg; s++) {
        const d = len * s / seg;
        px = x + Math.cos(a) * d + rnd(-1, 1) * R * 0.04;
        py = y + Math.sin(a) * d + rnd(-1, 1) * R * 0.04;
        pts.push([px, py]);
      }
      ends.push(pts);
      [[3.4, 'rgba(0,0,0,.45)', 1.5], [1.6, glow || 'rgba(255,255,255,.95)', 0]].forEach(([w, c, o]) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        pts.forEach((p, k) => (k ? g.lineTo(p[0] + o, p[1] + o) : g.moveTo(p[0] + o, p[1] + o)));
        g.stroke();
      });
      // a branch
      const b = pts[Math.floor(rnd(2, 5))];
      const ba = a + rnd(-0.8, 0.8);
      g.strokeStyle = 'rgba(255,255,255,.8)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(b[0], b[1]);
      g.lineTo(b[0] + Math.cos(ba) * R * 0.3, b[1] + Math.sin(ba) * R * 0.3);
      g.stroke();
    }
    // concentric rings between rays
    for (const rr of [0.25, 0.5, 0.8]) {
      g.strokeStyle = 'rgba(255,255,255,.7)';
      g.lineWidth = 1.2;
      g.beginPath();
      ends.forEach((pts, i) => {
        const idx = Math.min(pts.length - 1, Math.round(rr * 7));
        const p = pts[idx];
        if (i === 0) g.moveTo(p[0], p[1]); else g.lineTo(p[0] + rnd(-2, 2), p[1] + rnd(-2, 2));
      });
      g.closePath();
      g.stroke();
    }
    // shattered centre
    const cg = g.createRadialGradient(x, y, 0, x, y, R * 0.22);
    cg.addColorStop(0, 'rgba(255,255,255,.75)');
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = cg;
    g.beginPath(); g.arc(x, y, R * 0.22, 0, TAU); g.fill();
    g.restore();
  }
  function clawAt(x, y, R) {
    const g = gctx;
    g.save();
    const ang = rnd(-0.5, -0.25) + PI / 2;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const nx = -dy, ny = dx;
    for (let i = 0; i < 4; i++) {
      const off = (i - 1.5) * R * 0.32;
      const len = R * (1.7 - Math.abs(i - 1.5) * 0.25);
      const sx = x + nx * off - dx * len / 2, sy = y + ny * off - dy * len / 2;
      const bend = R * 0.18;
      const N = 24;
      const left = [], right = [];
      for (let k = 0; k <= N; k++) {
        const t = k / N;
        const w = R * 0.07 * Math.pow(Math.sin(PI * t), 0.7) + 0.5;
        const cx = sx + dx * len * t + nx * Math.sin(PI * t) * bend;
        const cy = sy + dy * len * t + ny * Math.sin(PI * t) * bend;
        left.push([cx + nx * w, cy + ny * w]);
        right.push([cx - nx * w, cy - ny * w]);
      }
      const poly = (pts, c) => {
        g.fillStyle = c;
        g.beginPath();
        pts.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.closePath();
        g.fill();
      };
      const outline = left.concat(right.slice().reverse());
      g.save(); g.translate(4, 6); poly(outline, 'rgba(0,0,0,.35)'); g.restore();
      poly(outline, '#2a0707');
      const inner = left.map((p, k) => [lerp(p[0], right[k][0], 0.3), lerp(p[1], right[k][1], 0.3)])
        .concat(right.map((p, k) => [lerp(p[0], left[k][0], 0.3), lerp(p[1], left[k][1], 0.3)]).reverse());
      poly(inner, '#8e1212');
      g.strokeStyle = 'rgba(255,255,255,.75)';
      g.lineWidth = 1.4;
      g.beginPath();
      left.forEach((p, k) => (k ? g.lineTo(p[0] + rnd(-1.5, 1.5), p[1] + rnd(-1.5, 1.5)) : g.moveTo(p[0], p[1])));
      g.stroke();
    }
    g.restore();
  }
  function biteAt(x, y, R, venom) {
    const g = gctx;
    g.save();
    [-1, 1].forEach((s) => {
      const fx = x + s * R * 0.35, fy = y;
      crackAt(fx, fy, R * 0.45);
      const hg = g.createRadialGradient(fx, fy, 0, fx, fy, R * 0.12);
      hg.addColorStop(0, '#000');
      hg.addColorStop(0.7, '#2a0404');
      hg.addColorStop(1, 'rgba(60,0,0,0)');
      g.fillStyle = hg;
      g.beginPath(); g.ellipse(fx, fy, R * 0.1, R * 0.14, 0, 0, TAU); g.fill();
    });
    g.restore();
    addDrips(x, y + R * 0.05, R * 0.45, venom || '#7dd63a', 6, true);
  }
  function waterAt(x, y, R) {
    const g = gctx;
    for (let i = 0; i < 46; i++) {
      const a = rnd(0, TAU), d = Math.pow(Math.random(), 0.6) * R * 1.6, r = rnd(4, R * 0.13);
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      g.fillStyle = 'rgba(170,215,255,.28)';
      g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.35)';
      g.lineWidth = 1.2;
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,.7)';
      g.beginPath(); g.arc(px - r * 0.35, py - r * 0.35, r * 0.25, 0, TAU); g.fill();
    }
    addDrips(x, y, R, 'rgba(190,225,255,.45)', 12, true);
  }
  function frostCorners() {
    const g = gctx;
    const corners = [[0, 0], [Wd, 0], [0, Ht], [Wd, Ht]];
    corners.forEach(([x, y]) => {
      const R = Math.min(Wd, Ht) * 0.42;
      const rg = g.createRadialGradient(x, y, 0, x, y, R);
      rg.addColorStop(0, 'rgba(235,248,255,.85)');
      rg.addColorStop(0.5, 'rgba(210,238,255,.35)');
      rg.addColorStop(1, 'rgba(210,238,255,0)');
      g.fillStyle = rg;
      g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.8)';
      g.lineWidth = 1.2;
      for (let i = 0; i < 14; i++) {
        const a = rnd(0, TAU), d = rnd(0.1, 0.55) * R;
        const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, s = rnd(5, 14);
        for (let k = 0; k < 3; k++) {
          const b = k * PI / 3;
          g.beginPath(); g.moveTo(px - Math.cos(b) * s, py - Math.sin(b) * s); g.lineTo(px + Math.cos(b) * s, py + Math.sin(b) * s); g.stroke();
        }
      }
    });
  }

  /* the windscreen wiper that cleans the glass */
  function startWiper(dur) { wiper = { t: 0, dur: dur || 1.05, phi: -1.62, prev: -1.62 }; sfx('wipe'); }
  function wiperGeom() {
    const px = Wd / 2, py = Ht + Ht * 0.14;
    const L = Math.hypot(Wd / 2, Ht * 1.14) * 1.04;
    return { px, py, L };
  }
  function stepWiper(dt) {
    const w = wiper;
    w.t += dt;
    const half = w.dur * 0.55;
    w.prev = w.phi;
    if (w.t < half) w.phi = lerp(-1.62, 1.62, eInOut(w.t / half));
    else w.phi = lerp(1.62, -1.62, eInOut((w.t - half) / (w.dur - half)));
    if (w.t < half) {
      const { px, py, L } = wiperGeom();
      gctx.save();
      gctx.globalCompositeOperation = 'destination-out';
      gctx.beginPath();
      gctx.moveTo(px, py);
      gctx.arc(px, py, L * 1.05, w.prev - PI / 2 - 0.02, w.phi - PI / 2 + 0.02);
      gctx.closePath();
      gctx.fill();
      gctx.restore();
      drips = drips.filter((d) => Math.atan2(d.x - px, -(d.y - py)) > w.phi);
    } else if (w.t >= half && !w.cleared) {
      w.cleared = true;
      gctx.setTransform(1, 0, 0, 1, 0, 0);
      gctx.clearRect(0, 0, glass.width, glass.height);
      gctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      drips = [];
      sfx('wipe');
    }
    if (w.t >= w.dur) { wiper = null; glassOn = false; }
  }
  function drawWiper() {
    const w = wiper;
    if (!w) return;
    const { px, py, L } = wiperGeom();
    const a = w.phi - PI / 2;
    const ux = Math.cos(a), uy = Math.sin(a);
    ctx.save();
    ctx.lineCap = 'round';
    // arm
    ctx.strokeStyle = '#1b1f27';
    ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + ux * L * 0.98, py + uy * L * 0.98); ctx.stroke();
    ctx.strokeStyle = '#4a5160';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px + ux * 20, py + uy * 20); ctx.lineTo(px + ux * L * 0.97, py + uy * L * 0.97); ctx.stroke();
    // rubber blade, slightly offset from the arm
    const nx = -uy, ny = ux;
    ctx.strokeStyle = '#08090c';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(px + ux * L * 0.12 + nx * 12, py + uy * L * 0.12 + ny * 12);
    ctx.lineTo(px + ux * L + nx * 12, py + uy * L + ny * 12);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200,230,255,.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px + ux * L * 0.12 + nx * 19, py + uy * L * 0.12 + ny * 19);
    ctx.lineTo(px + ux * L + nx * 19, py + uy * L + ny * 19);
    ctx.stroke();
    ctx.restore();
  }

  /* ══════════════════════════════════════════════════════════════════════
     BACKGROUNDS — painted once per size into an offscreen canvas
     ══════════════════════════════════════════════════════════════════════ */
  function ridge(c, y0, amp, color, seed, step) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, Ht);
    for (let x = 0; x <= Wd + step; x += step) {
      const y = y0 - amp * (0.5 + 0.3 * Math.sin(x * 0.006 + seed) + 0.15 * Math.sin(x * 0.017 + seed * 2.3) + 0.05 * Math.sin(x * 0.05 + seed * 5));
      c.lineTo(x, y);
    }
    c.lineTo(Wd, Ht);
    c.closePath();
    c.fill();
  }
  function grassField(c, y0, y1, cols, density) {
    const n = Math.round(Wd * (y1 - y0) / 1000 * (density || 6));
    for (let i = 0; i < n; i++) {
      const t = Math.pow(Math.random(), 0.7);
      const y = lerp(y0, y1, t);
      const x = Math.random() * Wd;
      const h = lerp(2, 16, t);
      c.strokeStyle = pick(cols);
      c.globalAlpha = rnd(0.25, 0.7);
      c.lineWidth = lerp(0.6, 2, t);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + rnd(-3, 3), y - h * 0.6, x + rnd(-5, 5), y - h);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  function softCloud(c, x, y, s, a) {
    c.save();
    c.globalAlpha = a;
    for (let i = 0; i < 6; i++) {
      const cx = x + (i - 2.5) * s * 0.32, cy = y + Math.sin(i * 1.7) * s * 0.08;
      const r = s * (0.22 + 0.1 * Math.sin(i * 2.1 + 1));
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(255,255,255,.95)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
    }
    c.restore();
  }
  function acacia(c, x, y, s, col) {
    c.fillStyle = col;
    c.strokeStyle = col;
    c.lineWidth = s * 0.05;
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - s * 0.05, y - s * 0.4, x - s * 0.18, y - s * 0.62); c.stroke();
    c.beginPath(); c.moveTo(x - s * 0.02, y - s * 0.3); c.quadraticCurveTo(x + s * 0.1, y - s * 0.5, x + s * 0.24, y - s * 0.6); c.stroke();
    c.beginPath(); c.ellipse(x, y - s * 0.68, s * 0.55, s * 0.12, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(x - s * 0.22, y - s * 0.74, s * 0.3, s * 0.08, 0, 0, TAU); c.fill();
  }
  function palm(c, x, y, s, col) {
    c.strokeStyle = col;
    c.fillStyle = col;
    c.lineCap = 'round';
    c.lineWidth = s * 0.05;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * 0.12, y - s * 0.5, x + s * 0.05, y - s); c.stroke();
    for (let i = 0; i < 7; i++) {
      const a = -PI / 2 + (i - 3) * 0.45;
      c.beginPath();
      c.moveTo(x + s * 0.05, y - s);
      c.quadraticCurveTo(x + s * 0.05 + Math.cos(a) * s * 0.35, y - s + Math.sin(a) * s * 0.35 - s * 0.05,
        x + s * 0.05 + Math.cos(a) * s * 0.55, y - s + Math.sin(a) * s * 0.3 + s * 0.15);
      c.lineWidth = s * 0.035;
      c.stroke();
    }
  }
  function roundTree(c, x, y, s, col, dark) {
    c.fillStyle = dark;
    c.fillRect(x - s * 0.04, y - s * 0.4, s * 0.08, s * 0.4);
    [[0, -0.62, 0.32], [-0.2, -0.5, 0.24], [0.2, -0.52, 0.25], [0, -0.8, 0.22]].forEach(([dx, dy, r], i) => {
      c.fillStyle = i % 2 ? dark : col;
      c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fill();
    });
  }

  const BIOMES = {
    savanna: { sky: ['#4f8fd0', '#f3c486', '#ffd9a0'], sun: '#fff2c9', far: '#c79a7c', mid: '#c8a160', g0: '#d9b46a', g1: '#9b7a3a', grass: ['#7d6a2e', '#b39550', '#6b5a26', '#c9ad66'] },
    jungle: { sky: ['#2c6a63', '#86c2a0', '#d9f2c6'], sun: '#f6ffe0', far: '#4f8f72', mid: '#2f6b48', g0: '#4c8a3e', g1: '#244f1f', grass: ['#2e6b2a', '#4f9b3e', '#1f4f1c', '#6db35a'] },
    farm: { sky: ['#4f9fe2', '#a6d8f6', '#eef8ff'], sun: '#ffffff', far: '#8fb8a3', mid: '#7cc06a', g0: '#8ed06a', g1: '#4b9437', grass: ['#3f8a2e', '#6dbb4c', '#2f6e24', '#9ad66e'] },
    desert: { sky: ['#3f83cc', '#f2c07c', '#ffe3b0'], sun: '#fff4d0', far: '#dba468', mid: '#e8b675', g0: '#f0c88a', g1: '#cf9552', grass: ['#c99254', '#e2b273', '#b77f42'] },
    pond: { sky: ['#5aa7e6', '#b2def5', '#effaff'], sun: '#ffffff', far: '#89b8a0', mid: '#6db866', g0: '#86c962', g1: '#3f8a32', grass: ['#3f8a2e', '#6dbb4c', '#2f6e24', '#9ad66e'] },
    water: { sky: ['#06314f', '#0d5f8c', '#3db3d6'], sun: '#bff3ff', far: '#0a4a6c', mid: '#0b3d5a', g0: '#e6cd92', g1: '#b99a5c', grass: [] }
  };

  function paintSky(c, b, hz) {
    const g = c.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, b.sky[0]);
    g.addColorStop(0.62, b.sky[1]);
    g.addColorStop(1, b.sky[2]);
    c.fillStyle = g;
    c.fillRect(0, 0, Wd, hz + 2);
  }
  function paintNature(c, biome) {
    const b = BIOMES[biome];
    const S = box.S;
    const hz = box.top + S * 0.5;
    if (biome === 'water') return paintUnderwater(c, b);
    paintSky(c, b, hz);
    // sun glow
    const sx = Wd * 0.76, sy = hz - S * 0.18;
    const sg = c.createRadialGradient(sx, sy, 0, sx, sy, S * 1.1);
    sg.addColorStop(0, hexA(b.sun, 0.95));
    sg.addColorStop(0.08, hexA(b.sun, 0.75));
    sg.addColorStop(0.3, hexA(b.sun, 0.18));
    sg.addColorStop(1, hexA(b.sun, 0));
    c.fillStyle = sg;
    c.fillRect(0, 0, Wd, hz + 4);
    for (let i = 0; i < 4; i++) softCloud(c, rnd(0, Wd), rnd(box.top * 0.3, hz - S * 0.25), rnd(140, 260), rnd(0.3, 0.6));
    ridge(c, hz - S * 0.02, S * 0.28, hexA(b.far, 0.75), 1.3, 8);
    // haze
    const hg = c.createLinearGradient(0, hz - S * 0.2, 0, hz + 8);
    hg.addColorStop(0, hexA(b.sky[2], 0));
    hg.addColorStop(1, hexA(b.sky[2], 0.55));
    c.fillStyle = hg;
    c.fillRect(0, hz - S * 0.2, Wd, S * 0.2 + 8);
    if (biome === 'farm' || biome === 'pond') {
      // barn on the far hill
      const bx = Wd * 0.16, by = hz - S * 0.04, bs = S * 0.16;
      c.fillStyle = '#a8322a';
      c.fillRect(bx, by - bs * 0.6, bs, bs * 0.6);
      c.beginPath(); c.moveTo(bx - bs * 0.08, by - bs * 0.6); c.lineTo(bx + bs / 2, by - bs); c.lineTo(bx + bs * 1.08, by - bs * 0.6); c.fill();
      c.fillStyle = '#f2ece0';
      c.fillRect(bx + bs * 0.38, by - bs * 0.38, bs * 0.24, bs * 0.38);
      for (let i = 0; i < 5; i++) roundTree(c, Wd * (0.35 + i * 0.14) + rnd(-20, 20), hz + rnd(-4, 4), S * rnd(0.16, 0.24), '#4e9a45', '#3a7a35');
    }
    if (biome === 'savanna') {
      acacia(c, Wd * 0.1, hz + 2, S * 0.5, '#5a3f27');
      acacia(c, Wd * 0.88, hz + 4, S * 0.36, '#6a4a2c');
      acacia(c, Wd * 0.62, hz - 2, S * 0.2, 'rgba(110,80,50,.7)');
    }
    if (biome === 'desert') {
      palm(c, Wd * 0.12, hz + 6, S * 0.55, '#4f6b2c');
      palm(c, Wd * 0.18, hz + 2, S * 0.4, '#5d7a34');
      palm(c, Wd * 0.9, hz + 4, S * 0.45, '#4f6b2c');
    }
    // ground
    ridge(c, hz + S * 0.06, S * 0.12, b.mid, 4.1, 10);
    const gg = c.createLinearGradient(0, hz, 0, Ht);
    gg.addColorStop(0, b.g0);
    gg.addColorStop(1, b.g1);
    c.fillStyle = gg;
    c.beginPath();
    c.moveTo(0, Ht);
    for (let x = 0; x <= Wd + 10; x += 10) c.lineTo(x, hz + S * 0.1 + Math.sin(x * 0.004 + 2) * S * 0.03);
    c.lineTo(Wd, Ht);
    c.fill();
    if (biome === 'desert') {
      c.strokeStyle = 'rgba(255,240,210,.35)';
      c.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const y = lerp(hz + S * 0.15, Ht, i / 9);
        c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(Wd * 0.3, y - 18, Wd * 0.6, y + 18, Wd, y - 8); c.stroke();
      }
    } else grassField(c, hz + S * 0.08, Ht, b.grass, 9);
    if (biome === 'pond') {
      const px = Wd * 0.5, py = hz + S * 0.2;
      const pg = c.createLinearGradient(0, py - S * 0.06, 0, py + S * 0.08);
      pg.addColorStop(0, '#9fd8f2');
      pg.addColorStop(1, '#4f9fc8');
      c.fillStyle = pg;
      c.beginPath(); c.ellipse(px, py, Wd * 0.42, S * 0.075, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.5)';
      c.lineWidth = 2;
      for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(px + rnd(-Wd * 0.3, Wd * 0.3), py + rnd(-6, 8), rnd(20, 60), 2, 0, 0, TAU); c.stroke(); }
      for (let i = 0; i < 6; i++) {
        c.fillStyle = '#4f9a3e';
        const lx = px + rnd(-Wd * 0.36, Wd * 0.36), ly = py + rnd(-S * 0.04, S * 0.05);
        c.beginPath(); c.ellipse(lx, ly, 16, 5, 0, 0.3, TAU); c.lineTo(lx, ly); c.fill();
      }
    }
    if (biome === 'farm') {
      // wooden fence across the mid ground
      const fy = hz + S * 0.22;
      c.fillStyle = '#8a5a34';
      for (let x = -10; x < Wd + 40; x += S * 0.2) {
        c.fillRect(x, fy - S * 0.12, S * 0.025, S * 0.14);
      }
      c.fillRect(0, fy - S * 0.1, Wd, S * 0.018);
      c.fillRect(0, fy - S * 0.05, Wd, S * 0.018);
      c.fillStyle = 'rgba(255,230,190,.25)';
      c.fillRect(0, fy - S * 0.1, Wd, 2);
    }
    if (biome === 'jungle') {
      // hanging vines and big framing leaves
      for (let i = 0; i < 9; i++) {
        const x = rnd(0, Wd);
        c.strokeStyle = 'rgba(30,70,40,.6)';
        c.lineWidth = rnd(2, 4);
        c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + rnd(-30, 30), box.top + rnd(20, 140), x + rnd(-10, 10), box.top + rnd(60, 220)); c.stroke();
      }
      const leaf = (x, y, s, a, col) => {
        c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col;
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 0.5, -s * 0.3, s, 0); c.quadraticCurveTo(s * 0.5, s * 0.3, 0, 0); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(s, 0); c.stroke();
        c.restore();
      };
      for (let i = 0; i < 7; i++) leaf(-20, Ht * rnd(0.1, 0.8), S * rnd(0.35, 0.6), rnd(-0.6, 0.6), pick(['#1f4f2a', '#2a643a', '#173f22']));
      for (let i = 0; i < 7; i++) leaf(Wd + 20, Ht * rnd(0.1, 0.8), S * rnd(0.35, 0.6), PI + rnd(-0.6, 0.6), pick(['#1f4f2a', '#2a643a', '#173f22']));
      const mg = c.createLinearGradient(0, hz - S * 0.1, 0, hz + S * 0.2);
      mg.addColorStop(0, 'rgba(220,255,230,0)');
      mg.addColorStop(0.5, 'rgba(220,255,230,.28)');
      mg.addColorStop(1, 'rgba(220,255,230,0)');
      c.fillStyle = mg;
      c.fillRect(0, hz - S * 0.1, Wd, S * 0.3);
    }
    vignette(c, 'rgba(10,20,10,.38)');
  }
  function paintUnderwater(c, b) {
    const g = c.createLinearGradient(0, 0, 0, Ht);
    g.addColorStop(0, b.sky[2]);
    g.addColorStop(0.45, b.sky[1]);
    g.addColorStop(1, b.sky[0]);
    c.fillStyle = g;
    c.fillRect(0, 0, Wd, Ht);
    const fy = box.bottom - box.S * 0.05;
    ridge(c, fy - box.S * 0.08, box.S * 0.2, 'rgba(8,60,90,.6)', 2.2, 8);
    const sg = c.createLinearGradient(0, fy, 0, Ht);
    sg.addColorStop(0, b.g0);
    sg.addColorStop(1, b.g1);
    c.fillStyle = sg;
    c.beginPath();
    c.moveTo(0, Ht);
    for (let x = 0; x <= Wd + 10; x += 10) c.lineTo(x, fy + Math.sin(x * 0.01) * 6);
    c.lineTo(Wd, Ht);
    c.fill();
    for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(120,90,40,.25)'; c.fillRect(rnd(0, Wd), rnd(fy, Ht), 2, 2); }
    // coral and rocks
    const corals = ['#ff7a6b', '#ffb35c', '#c86bff', '#ff5fa2'];
    for (let i = 0; i < 9; i++) {
      const x = rnd(0, Wd), y = fy + rnd(0, 20), s = rnd(20, 60);
      if (Math.abs(x - Wd / 2) < Wd * 0.18) continue;
      c.fillStyle = pick(corals);
      for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + rnd(-s, s) * 0.5, y - rnd(0, s), s * 0.12, s * 0.35, rnd(-0.5, 0.5), 0, TAU); c.fill(); }
      c.fillStyle = '#5a6e7a';
      c.beginPath(); c.ellipse(x + s * 0.6, y + 6, s * 0.5, s * 0.25, 0, 0, TAU); c.fill();
    }
    vignette(c, 'rgba(0,20,40,.5)');
  }
  function vignette(c, col) {
    const g = c.createRadialGradient(Wd / 2, Ht * 0.48, Math.min(Wd, Ht) * 0.35, Wd / 2, Ht * 0.5, Math.max(Wd, Ht) * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, col);
    c.fillStyle = g;
    c.fillRect(0, 0, Wd, Ht);
  }
  function paintKitchen(c) {
    const g = c.createLinearGradient(0, 0, 0, Ht);
    g.addColorStop(0, '#20140f');
    g.addColorStop(0.45, '#4a2c1c');
    g.addColorStop(1, '#170d08');
    c.fillStyle = g;
    c.fillRect(0, 0, Wd, Ht);
    // brick wall texture
    c.globalAlpha = 0.16;
    const bh = 26, bw = 64;
    for (let y = 0, r = 0; y < Ht * 0.7; y += bh, r++) {
      for (let x = (r % 2) * -bw / 2; x < Wd; x += bw) {
        c.fillStyle = pick(['#8a4a30', '#7a3f28', '#9a5638', '#6e3822']);
        c.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      }
    }
    c.globalAlpha = 1;
    // warm window glow
    const wg = c.createRadialGradient(Wd * 0.5, box.top + box.S * 0.1, 0, Wd * 0.5, box.top + box.S * 0.1, Wd * 0.5);
    wg.addColorStop(0, 'rgba(255,190,110,.42)');
    wg.addColorStop(1, 'rgba(255,190,110,0)');
    c.fillStyle = wg;
    c.fillRect(0, 0, Wd, Ht);
    // string lights (bokeh)
    for (let row = 0; row < 2; row++) {
      const y0 = Ht * (0.06 + row * 0.1);
      c.strokeStyle = 'rgba(40,25,15,.8)';
      c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(0, y0); c.quadraticCurveTo(Wd / 2, y0 + Ht * 0.12, Wd, y0); c.stroke();
      for (let i = 0; i <= 14; i++) {
        const t = i / 14, x = t * Wd;
        const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + Ht * 0.12) + t * t * y0;
        const r = row ? 26 : 16;
        const bg = c.createRadialGradient(x, y + 6, 0, x, y + 6, r);
        bg.addColorStop(0, 'rgba(255,236,180,.95)');
        bg.addColorStop(0.25, 'rgba(255,190,90,.55)');
        bg.addColorStop(1, 'rgba(255,160,60,0)');
        c.fillStyle = bg;
        c.beginPath(); c.arc(x, y + 6, r, 0, TAU); c.fill();
      }
    }
    // crates of fruit at the far sides (soft, out of focus)
    [[Wd * 0.06, '#c0392b'], [Wd * 0.94, '#f39c12']].forEach(([x, col]) => {
      const y = box.top + box.S * 0.45;
      c.fillStyle = 'rgba(70,40,22,.9)';
      c.fillRect(x - 70, y, 140, 90);
      for (let i = 0; i < 9; i++) {
        const fg = c.createRadialGradient(x - 50 + (i % 5) * 25, y - 2 + Math.floor(i / 5) * 14, 0, x - 50 + (i % 5) * 25, y + Math.floor(i / 5) * 14, 16);
        fg.addColorStop(0, '#fff3');
        fg.addColorStop(0.2, col);
        fg.addColorStop(1, 'rgba(0,0,0,.6)');
        c.fillStyle = fg;
        c.beginPath(); c.arc(x - 50 + (i % 5) * 25, y + Math.floor(i / 5) * 14, 15, 0, TAU); c.fill();
      }
    });
  }
  function paintCity(c) {
    const S = box.S;
    const hz = box.bottom - S * 0.1;
    const g = c.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, '#070b24');
    g.addColorStop(0.55, '#2a1d5a');
    g.addColorStop(0.85, '#7a3d78');
    g.addColorStop(1, '#ff8a6a');
    c.fillStyle = g;
    c.fillRect(0, 0, Wd, Ht);
    for (let i = 0; i < 160; i++) {
      c.fillStyle = 'rgba(255,255,255,' + rnd(0.2, 0.9) + ')';
      const s = rnd(0.6, 1.8);
      c.fillRect(rnd(0, Wd), rnd(0, hz * 0.7), s, s);
    }
    const mx = Wd * 0.18, my = Ht * 0.16;
    const mg = c.createRadialGradient(mx, my, 0, mx, my, 120);
    mg.addColorStop(0, 'rgba(255,250,230,1)');
    mg.addColorStop(0.2, 'rgba(255,245,220,.95)');
    mg.addColorStop(0.22, 'rgba(255,240,210,.35)');
    mg.addColorStop(1, 'rgba(255,240,210,0)');
    c.fillStyle = mg;
    c.beginPath(); c.arc(mx, my, 120, 0, TAU); c.fill();
    const sky = (y0, hmin, hmax, col, lit) => {
      let x = -20;
      while (x < Wd + 20) {
        const w = rnd(40, 110), h = rnd(hmin, hmax);
        c.fillStyle = col;
        c.fillRect(x, y0 - h, w, h + Ht);
        if (Math.random() < 0.3) c.fillRect(x + w * 0.45, y0 - h - 30, 3, 30);
        if (lit) {
          for (let wy = y0 - h + 10; wy < y0 - 6; wy += 14) {
            for (let wx = x + 6; wx < x + w - 8; wx += 12) {
              if (Math.random() < 0.38) {
                c.fillStyle = pick(['rgba(255,214,120,.85)', 'rgba(255,240,200,.7)', 'rgba(140,200,255,.6)']);
                c.fillRect(wx, wy, 6, 8);
              }
            }
          }
          c.fillStyle = col;
        }
        x += w + rnd(2, 10);
      }
    };
    sky(hz, S * 0.3, S * 0.9, '#251d4f', false);
    sky(hz + 6, S * 0.15, S * 0.6, '#140f2e', true);
    // rooftop
    const rg = c.createLinearGradient(0, hz, 0, Ht);
    rg.addColorStop(0, '#2b2a3f');
    rg.addColorStop(1, '#0c0b16');
    c.fillStyle = rg;
    c.fillRect(0, hz + 4, Wd, Ht);
    c.strokeStyle = 'rgba(255,255,255,.08)';
    c.lineWidth = 1;
    for (let i = 1; i < 14; i++) {
      c.beginPath(); c.moveTo(Wd / 2, hz + 4); c.lineTo(Wd / 2 + (i - 7) * Wd * 0.25, Ht); c.stroke();
    }
    c.fillStyle = '#3a3956';
    c.fillRect(0, hz + 2, Wd, 4);
    vignette(c, 'rgba(0,0,10,.55)');
  }
  function paintLab(c) {
    const g = c.createLinearGradient(0, 0, 0, Ht);
    g.addColorStop(0, '#04101f');
    g.addColorStop(0.6, '#0a2442');
    g.addColorStop(1, '#030a14');
    c.fillStyle = g;
    c.fillRect(0, 0, Wd, Ht);
    // hex pattern on the wall
    c.strokeStyle = 'rgba(80,200,255,.07)';
    c.lineWidth = 1;
    const r = 26;
    for (let y = 0; y < Ht * 0.75; y += r * 1.5) {
      for (let x = ((y / (r * 1.5)) % 2) * r * 0.87; x < Wd + r; x += r * 1.73) {
        c.beginPath();
        for (let k = 0; k < 6; k++) { const a = PI / 6 + k * PI / 3; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
        c.closePath(); c.stroke();
      }
    }
    const cg = c.createRadialGradient(Wd / 2, box.top + box.S * 0.5, 0, Wd / 2, box.top + box.S * 0.5, box.S);
    cg.addColorStop(0, 'rgba(60,180,255,.22)');
    cg.addColorStop(1, 'rgba(60,180,255,0)');
    c.fillStyle = cg;
    c.fillRect(0, 0, Wd, Ht);
    vignette(c, 'rgba(0,0,0,.55)');
  }
  function paintTheatre(c) {
    const g = c.createLinearGradient(0, 0, 0, Ht);
    g.addColorStop(0, '#120a1c');
    g.addColorStop(0.6, '#2b1630');
    g.addColorStop(1, '#0d0710');
    c.fillStyle = g;
    c.fillRect(0, 0, Wd, Ht);
    const fy = box.bottom - box.S * 0.12;
    const fg = c.createLinearGradient(0, fy, 0, Ht);
    fg.addColorStop(0, '#6b3d22');
    fg.addColorStop(1, '#2a160b');
    c.fillStyle = fg;
    c.fillRect(0, fy, Wd, Ht - fy);
    c.strokeStyle = 'rgba(0,0,0,.35)';
    for (let i = -12; i <= 12; i++) { c.beginPath(); c.moveTo(Wd / 2 + i * 30, fy); c.lineTo(Wd / 2 + i * 120, Ht); c.stroke(); }
    const curtain = (x0, x1) => {
      const w = x1 - x0, folds = 7;
      for (let i = 0; i < folds; i++) {
        const fx = x0 + (i / folds) * w, fw = w / folds;
        const cg = c.createLinearGradient(fx, 0, fx + fw, 0);
        cg.addColorStop(0, '#5a0a16');
        cg.addColorStop(0.5, '#b0182c');
        cg.addColorStop(1, '#4a0812');
        c.fillStyle = cg;
        c.fillRect(fx, 0, fw + 1, Ht);
      }
    };
    curtain(0, Wd * 0.14);
    curtain(Wd * 0.86, Wd);
    c.fillStyle = '#8e1022';
    c.beginPath();
    c.moveTo(0, 0); c.lineTo(Wd, 0); c.lineTo(Wd, Ht * 0.07);
    for (let i = 10; i >= 0; i--) c.quadraticCurveTo(Wd * (i + 0.5) / 10, Ht * 0.11, Wd * i / 10, Ht * 0.07);
    c.fill();
    c.fillStyle = '#e0b04a';
    c.fillRect(0, Ht * 0.07 - 3, Wd, 3);
    vignette(c, 'rgba(0,0,0,.5)');
  }

  function bgFor() {
    const biome = scene === 'animal' && subj ? subj.cfg.b : '';
    const key = scene + '|' + biome + '|' + Wd + 'x' + Ht + '|' + Math.round(box.top) + '|' + Math.round(box.bottom);
    if (bgKey === key && bgCanvas) return bgCanvas;
    bgKey = key;
    bgCanvas = bgCanvas || document.createElement('canvas');
    bgCanvas.width = Math.round(Wd * DPR);
    bgCanvas.height = Math.round(Ht * DPR);
    const c = bgCanvas.getContext('2d');
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (scene === 'fruit') paintKitchen(c);
    else if (scene === 'animal') paintNature(c, biome || 'savanna');
    else if (scene === 'hero') paintCity(c);
    else if (scene === 'lab') paintLab(c);
    else paintTheatre(c);
    softenBg(c);
    return bgCanvas;
  }
  /* Out-of-focus backdrop: the item is the star, the world is just mood.
     Down-scale twice and back up (a cheap, everywhere-supported blur),
     then mute the colours and darken the edges. */
  const blurA = document.createElement('canvas'), blurB = document.createElement('canvas');
  function softenBg(c) {
    const W = bgCanvas.width, H = bgCanvas.height;
    const strong = scene === 'lab' ? 10 : 12;
    blurA.width = Math.max(8, Math.round(W / 3)); blurA.height = Math.max(8, Math.round(H / 3));
    blurB.width = Math.max(4, Math.round(W / strong)); blurB.height = Math.max(4, Math.round(H / strong));
    const a = blurA.getContext('2d'), b = blurB.getContext('2d');
    a.imageSmoothingQuality = b.imageSmoothingQuality = c.imageSmoothingQuality = 'high';
    a.drawImage(bgCanvas, 0, 0, blurA.width, blurA.height);
    b.drawImage(blurA, 0, 0, blurB.width, blurB.height);
    a.clearRect(0, 0, blurA.width, blurA.height);
    a.drawImage(blurB, 0, 0, blurA.width, blurA.height);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    c.drawImage(blurA, 0, 0, W, H);
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.save();
    c.globalCompositeOperation = 'saturation';
    c.fillStyle = 'rgba(128,128,128,.45)';
    c.fillRect(0, 0, Wd, Ht);
    c.restore();
    c.fillStyle = 'rgba(0,0,0,.16)';
    c.fillRect(0, 0, Wd, Ht);
    vignette(c, 'rgba(0,0,0,.5)');
  }
  /* soft light pool behind the item so the eye goes straight to it */
  const FOCUS_TINT = { fruit: '255,214,160', animal: '255,250,232', hero: '255,255,255', lab: '120,220,255', stage: '255,240,210' };
  function focusLight() {
    const cx = Wd / 2, cy = box.top + box.S * 0.52, r = box.S * 0.82;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const t = FOCUS_TINT[scene] || '255,255,255';
    g.addColorStop(0, 'rgba(' + t + ',.30)');
    g.addColorStop(0.55, 'rgba(' + t + ',.10)');
    g.addColorStop(1, 'rgba(' + t + ',0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
  }
  function drawBg() {
    const b = bgFor();
    ctx.drawImage(b, 0, 0, b.width, b.height, 0, 0, Wd, Ht);
  }

  /* ══════════════════════════════════════════════════════════════════════
     FRUITS · the rolling table
     ══════════════════════════════════════════════════════════════════════ */
  const FRUITS = {
    apple: { juice: '#f6e6a4', flesh: ['#fffbe6', '#f1e1a2'], skin: '#b3121c', type: 'apple', seed: '#4a2a12' },
    banana: { juice: '#fff0a8', flesh: ['#fffbe0', '#f4e3a0'], skin: '#f2c831', type: 'banana' },
    mango: { juice: '#ffb320', flesh: ['#ffd25a', '#ff9f1c'], skin: '#c8402f', type: 'mango' },
    grapes: { juice: '#a46be8', flesh: ['#eef9d0', '#c4e396'], skin: '#4a1f5e', type: 'grape' },
    orange: { juice: '#ff9d1e', flesh: ['#ffc552', '#ff8a00'], skin: '#ff8a00', type: 'citrus' },
    watermelon: { juice: '#ff3d5a', flesh: ['#ff7a8c', '#ec2a48'], skin: '#2f7a2c', type: 'melon', seed: '#1a1a1a' },
    pineapple: { juice: '#ffd23a', flesh: ['#fff2a4', '#ffd23a'], skin: '#b5832b', type: 'pine' },
    strawberry: { juice: '#ff2d4b', flesh: ['#ffe0e4', '#ff3a55'], skin: '#e3132f', type: 'straw' },
    pear: { juice: '#eef3b8', flesh: ['#fffbe8', '#efeabc'], skin: '#9ccc3c', type: 'apple', seed: '#3a2410' },
    pomegranate: { juice: '#d10f3a', flesh: ['#fff1e0', '#f3d9c0'], skin: '#b0102c', type: 'pome' },
    guava: { juice: '#ff8fa0', flesh: ['#ffc6cd', '#ff7a8f'], skin: '#9fc84a', type: 'guava' },
    papaya: { juice: '#ff8c33', flesh: ['#ffb066', '#ff7a1f'], skin: '#e4a030', type: 'papaya', seed: '#1d1410' }
  };
  const FR = { hy: 0, K: 0, hw1: 0, zr: 2, s1: 100, shift: 0, tex: null, yRest: 0 };
  const yOfZ = (z) => FR.hy + FR.K / z;
  function fruitGeom() {
    const S = box.S;
    FR.hy = box.top + S * 0.02;
    FR.K = Ht * 1.02 - FR.hy;
    FR.hw1 = Math.max(Wd * 0.56, Ht * 0.42);
    FR.yRest = box.bottom - S * 0.1;
    FR.zr = FR.K / (FR.yRest - FR.hy);
    FR.s1 = Math.min(S * 0.6, Wd * 0.5) * FR.zr;
  }
  function woodTex() {
    if (FR.tex) return FR.tex;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const x = c.getContext('2d');
    const planks = 6, pw = 256 / planks;
    for (let p = 0; p < planks; p++) {
      const base = pick(['#a76b3b', '#b57843', '#9c6233', '#bd8250', '#a46a3c']);
      x.fillStyle = base;
      x.fillRect(p * pw, 0, pw, 512);
      for (let i = 0; i < 26; i++) {
        x.strokeStyle = 'rgba(' + Math.round(rnd(60, 100)) + ',' + Math.round(rnd(34, 60)) + ',' + Math.round(rnd(14, 30)) + ',' + rnd(0.12, 0.35) + ')';
        x.lineWidth = rnd(0.5, 1.6);
        const gx = p * pw + rnd(2, pw - 2), amp = rnd(1, 4), k = Math.round(rnd(1, 3));
        x.beginPath();
        for (let y = 0; y <= 512; y += 8) x.lineTo(gx + Math.sin(y / 512 * TAU * k + i) * amp, y);
        x.stroke();
      }
      x.fillStyle = 'rgba(40,20,8,.65)';
      x.fillRect(p * pw, 0, 1.6, 512);
      const seam = (p % 2 ? 128 : 384);
      x.fillRect(p * pw, seam, pw, 2);
      x.fillStyle = 'rgba(255,220,170,.18)';
      x.fillRect(p * pw + 2, 0, 1, 512);
      if (Math.random() < 0.6) {
        const kx = p * pw + pw / 2 + rnd(-6, 6), ky = rnd(40, 470);
        x.fillStyle = 'rgba(70,36,14,.5)';
        x.beginPath(); x.ellipse(kx, ky, 3.5, 7, 0, 0, TAU); x.fill();
      }
    }
    FR.tex = c;
    return c;
  }
  function drawTable() {
    const tex = woodTex();
    const zFar = 34;
    const yFar = yOfZ(zFar);
    const cx = Wd / 2;
    // legs-side / thickness of the table
    ctx.fillStyle = '#3a2112';
    ctx.beginPath();
    ctx.moveTo(cx - FR.hw1 / zFar, yFar);
    ctx.lineTo(cx - FR.hw1 * 1.02, Ht + 40);
    ctx.lineTo(cx + FR.hw1 * 1.02, Ht + 40);
    ctx.lineTo(cx + FR.hw1 / zFar, yFar);
    ctx.fill();
    const TS = 512 / 5;
    for (let y = Math.floor(yFar); y < Ht; y += 2) {
      const z = FR.K / Math.max(0.5, y - FR.hy);
      const hw = FR.hw1 / z;
      let v = ((z + FR.shift) * TS) % 512;
      if (v < 0) v += 512;
      ctx.drawImage(tex, 0, Math.min(511, v), 256, 1, cx - hw, y, hw * 2, 2.4);
    }
    // depth haze
    const hg = ctx.createLinearGradient(0, yFar, 0, FR.yRest);
    hg.addColorStop(0, 'rgba(30,16,8,.85)');
    hg.addColorStop(0.5, 'rgba(30,16,8,.25)');
    hg.addColorStop(1, 'rgba(30,16,8,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(cx - FR.hw1 / zFar, yFar);
    ctx.lineTo(cx - FR.hw1 / FR.zr, FR.yRest);
    ctx.lineTo(cx + FR.hw1 / FR.zr, FR.yRest);
    ctx.lineTo(cx + FR.hw1 / zFar, yFar);
    ctx.fill();
    // polished edge highlight
    ctx.strokeStyle = 'rgba(255,214,160,.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - FR.hw1 / zFar, yFar); ctx.lineTo(cx - FR.hw1, Ht * 1.02); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + FR.hw1 / zFar, yFar); ctx.lineTo(cx + FR.hw1, Ht * 1.02); ctx.stroke();
    // keep the table quiet: dark edges, light only where the fruit sits
    const eg = ctx.createRadialGradient(cx, FR.yRest - box.S * 0.2, box.S * 0.35, cx, FR.yRest - box.S * 0.2, Math.max(Wd, Ht) * 0.75);
    eg.addColorStop(0, 'rgba(20,10,4,0)');
    eg.addColorStop(1, 'rgba(20,10,4,.72)');
    ctx.fillStyle = eg;
    ctx.fillRect(0, yFar, Wd, Ht - yFar);
    // lamp light on the table
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createRadialGradient(cx, FR.yRest - box.S * 0.1, 0, cx, FR.yRest - box.S * 0.1, box.S * 0.95);
    lg.addColorStop(0, 'rgba(255,200,130,.28)');
    lg.addColorStop(1, 'rgba(255,200,130,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, Wd, Ht);
    ctx.restore();
  }
  function drawFlesh(cfg, rx) {
    const t = cfg.type;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, TAU);
    ctx.clip();
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, cfg.flesh[0]);
    g.addColorStop(1, cfg.flesh[1]);
    ctx.fillStyle = g;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    if (t === 'citrus') {
      ctx.strokeStyle = 'rgba(255,250,230,.85)';
      ctx.lineWidth = rx * 0.04;
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * rx, Math.sin(a) * rx); ctx.stroke(); }
      ctx.fillStyle = '#fff7e0';
      ctx.beginPath(); ctx.arc(0, 0, rx * 0.12, 0, TAU); ctx.fill();
    } else if (t === 'melon') {
      ctx.fillStyle = cfg.seed;
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * TAU + rnd(-0.1, 0.1), d = rx * rnd(0.45, 0.62);
        ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d); ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.06, rx * 0.035, 0, 0, TAU); ctx.fill(); ctx.restore();
      }
    } else if (t === 'apple') {
      ctx.fillStyle = 'rgba(200,170,90,.5)';
      starPath(ctx, 0, 0, rx * 0.32, rx * 0.16, 5); ctx.fill();
      ctx.fillStyle = cfg.seed;
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - PI / 2; ctx.save(); ctx.translate(Math.cos(a) * rx * 0.18, Math.sin(a) * rx * 0.18); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.08, rx * 0.04, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    } else if (t === 'mango') {
      ctx.fillStyle = 'rgba(255,245,200,.55)';
      ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.55, rx * 0.22, 0, 0, TAU); ctx.fill();
    } else if (t === 'pine') {
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath(); ctx.arc(0, 0, rx * 0.22, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(230,170,40,.5)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * rx * 0.24, Math.sin(a) * rx * 0.24); ctx.lineTo(Math.cos(a) * rx, Math.sin(a) * rx); ctx.stroke(); }
    } else if (t === 'straw') {
      ctx.strokeStyle = 'rgba(255,255,255,.6)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * rx * 0.7, Math.sin(a) * rx * 0.7); ctx.stroke(); }
    } else if (t === 'pome') {
      for (let i = 0; i < 70; i++) {
        const a = rnd(0, TAU), d = Math.sqrt(Math.random()) * rx * 0.92;
        const sg = ctx.createRadialGradient(Math.cos(a) * d - 1, Math.sin(a) * d - 1, 0, Math.cos(a) * d, Math.sin(a) * d, rx * 0.08);
        sg.addColorStop(0, '#ff8aa0'); sg.addColorStop(0.5, '#d4103a'); sg.addColorStop(1, '#7a0620');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, rx * 0.075, 0, TAU); ctx.fill();
      }
    } else if (t === 'guava') {
      ctx.fillStyle = '#fff0d0';
      for (let i = 0; i < 40; i++) { const a = rnd(0, TAU), d = Math.sqrt(Math.random()) * rx * 0.45; ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, rx * 0.025, 0, TAU); ctx.fill(); }
    } else if (t === 'papaya') {
      ctx.fillStyle = cfg.seed;
      for (let i = 0; i < 34; i++) { const a = rnd(0, TAU), d = Math.sqrt(Math.random()) * rx * 0.32; ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, rx * 0.045, 0, TAU); ctx.fill(); }
    } else if (t === 'banana') {
      ctx.fillStyle = 'rgba(160,120,60,.35)';
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * rx * 0.12, Math.sin(a) * rx * 0.12, rx * 0.05, 0, TAU); ctx.fill(); }
    } else if (t === 'grape') {
      ctx.fillStyle = 'rgba(160,190,90,.5)';
      ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.15, rx * 0.25, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // skin rim
    ctx.lineWidth = Math.max(2, rx * 0.07);
    ctx.strokeStyle = cfg.skin;
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.stroke();
    if (t === 'melon') {
      ctx.lineWidth = rx * 0.07;
      ctx.strokeStyle = '#eaf5c9';
      ctx.beginPath(); ctx.arc(0, 0, rx * 0.9, 0, TAU); ctx.stroke();
    }
  }
  function fruitShow(s) {
    s.z = 16;
    s.cfg = FRUITS[s.key] || { juice: '#ffb43a', flesh: ['#fff2c8', '#ffcf6a'], skin: '#d98a2b', type: 'apple', seed: '#4a2a12' };
    sfx('run');
  }
  function fruitDims(s, z) {
    const size = FR.s1 / z;
    return fit(s.img, size * 1.05, size);
  }
  function fruitFrame(s, dt) {
    drawTable();
    const im = s.img;
    if (!ready(im)) return;
    const cx = Wd / 2;
    if (s.phase === 'enter') {
      const q = eOut(s.pt / 1.5);
      const z = lerp(16, FR.zr, q);
      FR.shift += s.z - z;
      s.z = z;
      if (s.pt >= 1.5) { setPhase(s, 'idle'); sfx('thud'); burst('dust', cx, FR.yRest, 8, { color: '#e8c9a0', sp0: 30, sp1: 90, s0: 8, s1: 18, l0: 0.4, l1: 0.8 }); }
    }
    if (s.phase === 'enter' || s.phase === 'idle') {
      const d = fruitDims(s, s.z);
      const by = yOfZ(s.z);
      const wob = s.phase === 'idle' ? Math.sin(s.pt * 2.2) * 0.025 : Math.sin(s.pt * 9) * 0.04 * (1 - s.pt / 1.5);
      const land = s.phase === 'idle' ? Math.max(0, 1 - s.pt * 4) : 0;
      shadowEllipse(cx, by - d.h * 0.02, d.w * 0.5, d.w * 0.1, 0.55);
      ctx.save();
      ctx.translate(cx, by);
      ctx.rotate(wob);
      ctx.scale(1 + land * 0.08, 1 - land * 0.08);
      const sweep = ((s.pt * 0.42) % 1.3) - 0.15;
      drawTinted(im, -d.w / 2, -d.h, d.w, d.h, (c, w, h) => {
        const gx = sweep * w * 1.6 - w * 0.3;
        const g = c.createLinearGradient(gx - w * 0.25, 0, gx + w * 0.25, h);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, 'rgba(255,255,255,.32)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        const rim = c.createLinearGradient(0, 0, 0, h);
        rim.addColorStop(0, 'rgba(255,214,150,.14)');
        rim.addColorStop(1, 'rgba(40,20,0,.18)');
        c.fillStyle = rim;
        c.fillRect(0, 0, w, h);
      });
      ctx.restore();
    } else if (s.phase === 'win') {
      fruitSlice(s, dt);
    } else if (s.phase === 'lose') {
      fruitSplat(s, dt);
    }
  }
  function fruitWin(s) {
    setPhase(s, 'win');
    s.ang = (Math.random() < 0.5 ? -1 : 1) * rnd(0.32, 0.62);
    s.d0 = fruitDims(s, FR.zr);
    sfx('cut');
    return 2000;
  }
  function fruitSlice(s, dt) {
    const im = s.img;
    const cx = Wd / 2;
    const d = s.d0;
    const a = s.ang;
    const ux = Math.cos(a), uy = Math.sin(a);
    const nx = -uy, ny = ux;
    const pt = s.pt;
    // the conveyor carries the halves toward the player once they land
    let zh = FR.zr;
    if (pt > 0.95) {
      const zNew = Math.max(0.35, FR.zr - Math.pow(pt - 0.95, 1.6) * 3.2);
      FR.shift += (s.zh || FR.zr) - zNew;
      zh = zNew;
    }
    s.zh = zh;
    const k = FR.zr / zh;
    const by = yOfZ(zh);
    const ccy = -d.h * 0.5; // fruit centre relative to its base
    if (!s.split && pt >= 0.07) {
      s.split = true;
      const wx = cx, wy = FR.yRest + ccy;
      burst('drop', wx, wy, 34, { color: s.cfg.juice, sp0: 160, sp1: 520, s0: 3, s1: 8, up: -160, l0: 0.6, l1: 1.1, extra: { g: 1500 } });
      burst('spark', wx, wy, 12, { color: '#fff4c4', sp0: 60, sp1: 220, s0: 4, s1: 9, l0: 0.3, l1: 0.6 });
      say(pick(['SLICED!', 'CHOP!', 'SWISH!']), clamp(wx + d.w * 0.75, 110, Wd - 110), FR.yRest - d.h * 0.7, s.cfg.juice, Math.min(64, box.S * 0.16));
    }
    shadowEllipse(cx, by, d.w * 0.6 * k, d.w * 0.12 * k, 0.5);
    if (!s.split) {
      ctx.drawImage(im, cx - d.w / 2, FR.yRest - d.h, d.w, d.h);
    } else {
      const p2 = pt - 0.07;
      const sep = eOut(p2 / 0.35) * d.w * 0.26;
      const chord = 0.46 * (d.w * Math.abs(ux) + d.h * Math.abs(uy));
      [-1, 1].forEach((side) => {
        const lift = side < 0 ? Math.sin(PI * c01(p2 / 0.62)) * d.h * 0.32 : Math.sin(PI * c01(p2 / 0.5)) * d.h * 0.1;
        const rot = side * 0.42 * eOut(p2 / 0.6);
        const ox = nx * sep * side, oy = ny * sep * side - lift;
        ctx.save();
        ctx.translate(cx + ox * k, by + (ccy + oy) * k);
        ctx.scale(k, k);
        ctx.rotate(rot);
        ctx.save();
        ctx.beginPath();
        const L = Math.max(d.w, d.h) * 1.5;
        ctx.moveTo(-ux * L, -uy * L);
        ctx.lineTo(ux * L, uy * L);
        ctx.lineTo(ux * L + nx * L * side, uy * L + ny * L * side);
        ctx.lineTo(-ux * L + nx * L * side, -uy * L + ny * L * side);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(im, -d.w / 2, -d.h / 2, d.w, d.h);
        ctx.restore();
        // the juicy inside, seen at an angle
        ctx.save();
        ctx.rotate(a);
        ctx.scale(1, 0.34);
        drawFlesh(s.cfg, chord);
        ctx.restore();
        ctx.restore();
      });
    }
    // the blade
    if (pt < 0.3) {
      const q = eOut(pt / 0.14), fade = 1 - c01((pt - 0.12) / 0.18);
      const L = Math.max(d.w, d.h) * 0.95;
      const x0 = cx - ux * L, y0 = FR.yRest + ccy - uy * L;
      const x1 = cx + ux * L * (q * 2 - 1), y1 = FR.yRest + ccy + uy * L * (q * 2 - 1);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.lineCap = 'round';
      ctx.shadowColor = '#bfe8ff';
      ctx.shadowBlur = 24;
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(255,255,255,1)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(lerp(x0, x1, 0.6), lerp(y0, y1, 0.6)); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.restore();
    }
  }
  function fruitLose(s) {
    setPhase(s, 'lose');
    s.d0 = fruitDims(s, s.z || FR.zr);
    s.spin = (Math.random() < 0.5 ? -1 : 1) * rnd(1.6, 2.6);
    s.tx = Wd / 2 + rnd(-Wd * 0.12, Wd * 0.12);
    s.ty = Ht * rnd(0.38, 0.5);
    return 2750;
  }
  function fruitSplat(s) {
    const pt = s.pt, d = s.d0, cx = Wd / 2;
    if (pt < 0.55) {
      let x = cx, y = FR.yRest - d.h / 2, k = 1, r = 0;
      if (pt < 0.15) {
        const q = pt / 0.15;
        y -= Math.sin(q * PI) * d.h * 0.12;
        k = 1 - Math.sin(q * PI) * 0.06;
      } else {
        if (!s.whoosh) { s.whoosh = true; sfx('whoosh'); }
        const q = eIn((pt - 0.15) / 0.4);
        x = lerp(cx, s.tx, q);
        y = lerp(FR.yRest - d.h / 2, s.ty, q);
        k = 1 + q * 4.6;
        r = s.spin * q;
      }
      if (pt < 0.2) shadowEllipse(cx, FR.yRest, d.w * 0.5, d.w * 0.1, 0.5);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r);
      ctx.drawImage(s.img, -d.w * k / 2, -d.h * k / 2, d.w * k, d.h * k);
      ctx.restore();
      return;
    }
    if (!s.splatted) {
      s.splatted = true;
      glassUse();
      const R = Math.min(Wd, Ht) * 0.22;
      splat(s.tx, s.ty, R, s.cfg.juice, s.cfg.flesh[1], s.cfg.seed);
      splat(s.tx + rnd(-1, 1) * R * 1.6, s.ty + rnd(-1, 1) * R, R * 0.45, s.cfg.juice, s.cfg.flesh[0]);
      splat(s.tx + rnd(-1, 1) * R * 1.8, s.ty + rnd(-1, 1) * R * 1.2, R * 0.3, s.cfg.juice, s.cfg.flesh[0]);
      // pieces of the real fruit stuck to the glass
      const sw = iw(s.img), sh = ih(s.img);
      for (let i = 0; i < 6; i++) {
        const a = rnd(0, TAU), dd = R * rnd(0.2, 0.9), ps = R * rnd(0.22, 0.4);
        gctx.save();
        gctx.translate(s.tx + Math.cos(a) * dd, s.ty + Math.sin(a) * dd);
        gctx.rotate(rnd(0, TAU));
        gctx.beginPath();
        for (let k = 0; k < 6; k++) { const b = k / 6 * TAU; const rr = ps * rnd(0.3, 0.55); gctx.lineTo(Math.cos(b) * rr, Math.sin(b) * rr); }
        gctx.closePath();
        gctx.clip();
        gctx.drawImage(s.img, rnd(0, sw * 0.5), rnd(0, sh * 0.5), sw * 0.45, sh * 0.45, -ps / 2, -ps / 2, ps, ps);
        gctx.restore();
      }
      addDrips(s.tx, s.ty, R, s.cfg.juice, 14, true);
      shake = 1;
      flash = { color: s.cfg.juice, a: 0.35 };
      sfx('splat');
      say('SPLAT!', s.tx, s.ty, s.cfg.juice, Math.min(84, box.S * 0.22), { color2: '#ffffff', life: 1.4 });
      burst('drop', s.tx, s.ty, 20, { color: s.cfg.juice, sp0: 200, sp1: 600, s0: 4, s1: 10, l0: 0.4, l1: 0.7, extra: { g: 900 } });
    }
    if (pt > 1.55 && !s.wiped) { s.wiped = true; startWiper(1.1); }
  }

  /* ══════════════════════════════════════════════════════════════════════
     ANIMALS · living habitats
     ══════════════════════════════════════════════════════════════════════ */
  const ANIMALS = {
    lion: { b: 'savanna', face: -1, head: [0.3, 0.18], legs: 0.36, idle: 'roar', word: 'ROAR!', snd: 'roar', atk: 'claw', h: 0.84 },
    tiger: { b: 'jungle', face: -1, head: [0.25, 0.25], legs: 0.36, idle: 'roar', word: 'GRRR!', snd: 'roar', atk: 'claw', h: 0.8 },
    elephant: { b: 'savanna', face: 1, head: [0.78, 0.3], legs: 0.34, idle: 'stomp', word: 'PAWOO!', snd: 'thud', atk: 'crack', h: 0.88 },
    horse: { b: 'farm', face: -1, head: [0.18, 0.16], legs: 0.42, idle: 'gallop', word: 'NEIGH!', snd: 'run', atk: 'crack', h: 0.8 },
    cow: { b: 'farm', face: 1, head: [0.86, 0.24], legs: 0.34, idle: 'moo', word: 'MOOO!', snd: 'moo', atk: 'crack', h: 0.78 },
    dog: { b: 'farm', face: 1, head: [0.68, 0.14], legs: 0.38, idle: 'bark', word: 'WOOF!', snd: 'bark', atk: 'bite', h: 0.8 },
    cat: { b: 'farm', face: 0, head: [0.52, 0.15], legs: 0.12, idle: 'meow', word: 'MEOW!', snd: 'meow', atk: 'claw', h: 0.74 },
    monkey: { b: 'jungle', face: -1, head: [0.2, 0.28], legs: 0.34, idle: 'swing', word: 'OOH AAH!', snd: 'pop', atk: 'claw', h: 0.72 },
    peacock: { b: 'jungle', face: 0, head: [0.5, 0.42], legs: 0.16, idle: 'fan', word: 'DANCE!', snd: 'magic', atk: 'peck', h: 0.92 },
    hen: { b: 'farm', face: 1, head: [0.78, 0.13], legs: 0.22, idle: 'peck', word: 'BAK BAK!', snd: 'pop', atk: 'peck', h: 0.66 },
    goat: { b: 'farm', face: 1, head: [0.82, 0.12], legs: 0.4, idle: 'hop', word: 'MEHH!', snd: 'pop', atk: 'crack', h: 0.76 },
    rabbit: { b: 'farm', face: 1, head: [0.6, 0.15], legs: 0.18, idle: 'hop', word: 'BOING!', snd: 'pop', atk: 'crack', h: 0.66 },
    snake: { b: 'jungle', face: 1, head: [0.62, 0.22], legs: 0, idle: 'slither', word: 'HISSS!', snd: 'hiss', atk: 'bite', h: 0.56 },
    frog: { b: 'pond', face: 1, head: [0.72, 0.32], legs: 0.2, idle: 'hop', word: 'RIBBIT!', snd: 'pop', atk: 'splash', h: 0.5 },
    fish: { b: 'water', face: 1, head: [0.86, 0.45], legs: 0, idle: 'swim', word: 'BLUB!', snd: 'splash', atk: 'splash', h: 0.52, float: true },
    parrot: { b: 'jungle', face: 1, head: [0.82, 0.13], legs: 0.14, idle: 'flap', word: 'SQUAWK!', snd: 'pop', atk: 'peck', h: 0.82 },
    camel: { b: 'desert', face: 1, head: [0.86, 0.14], legs: 0.46, idle: 'walk', word: 'HUMPH!', snd: 'thud', atk: 'crack', h: 0.88 },
    duck: { b: 'pond', face: 1, head: [0.82, 0.12], legs: 0.14, idle: 'waddle', word: 'QUACK!', snd: 'pop', atk: 'peck', h: 0.68 }
  };
  const ANIMAL_DEFAULT = { b: 'farm', face: 0, head: [0.5, 0.2], legs: 0.25, idle: 'hop', word: 'HELLO!', snd: 'pop', atk: 'crack', h: 0.7 };

  function animalShow(s) {
    s.cfg = ANIMALS[s.key] || ANIMAL_DEFAULT;
    s.nextPerf = 0.6;
    s.perf = -1;
    s.dustT = 0;
    sfx(s.cfg.idle === 'swim' ? 'splash' : 'run');
  }
  function animalDims(s) {
    const S = box.S;
    return fit(s.img, Wd * 0.72, S * s.cfg.h);
  }
  function groundY() { return box.bottom - box.S * 0.03; }
  function animalPose(s, dt) {
    const c = s.cfg, d = animalDims(s);
    const cx = Wd / 2;
    let x = cx, y = c.float ? box.top + box.S * 0.5 + d.h / 2 : groundY();
    let rot = 0, sx = 1, sy = 1, a = 1, wave = c.idle === 'slither' ? 0.04 : c.idle === 'swim' ? 0.05 : 0, sit = 0, ghost = 0, k = 1;
    const breathe = Math.sin(T * 2.3) * 0.012;
    const pt = s.pt;
    if (s.phase === 'enter') {
      const q = eOut(pt / 1.4);
      const step = Math.sin(pt * 13);
      if (c.face) {
        x = lerp(cx - c.face * (Wd / 2 + d.w * 0.7), cx, q);
        if (!c.float) { y -= Math.abs(step) * d.h * 0.035 * (1 - q); rot = step * 0.035 * (1 - q); }
      } else {
        k = lerp(0.45, 1, q);
        y -= (1 - q) * box.S * 0.14;
        a = c01(pt / 0.5);
        y -= Math.abs(step) * d.h * 0.03 * (1 - q);
      }
      if (c.idle === 'flap') { y -= Math.sin(PI * q) * box.S * 0.25; rot = Math.sin(pt * 30) * 0.06 * (1 - q); }
      s.dustT -= dt;
      if (!c.float && s.dustT <= 0 && q < 0.9) {
        s.dustT = 0.09;
        P({ kind: 'dust', x: x - c.face * d.w * 0.3 + rnd(-10, 10), y: y - 4, vx: -c.face * rnd(10, 50), vy: rnd(-30, -10), size: rnd(10, 22), grow: 30, life: 0.7, color: dustColor(c) });
      }
      if (pt >= 1.4) setPhase(s, 'idle');
    } else if (s.phase === 'idle') {
      sy = 1 + breathe;
      if (s.perf < 0 && pt >= s.nextPerf) { s.perf = 0; s.fired = {}; }
      if (s.perf >= 0) {
        s.perf += dt / 1.25;
        const r = perform(s, c, d, x, y, Math.min(1, s.perf));
        x += r.dx || 0; y += r.dy || 0; rot += r.rot || 0; sx *= r.sx || 1; sy *= r.sy || 1;
        if (r.wave) wave = r.wave;
        if (s.perf >= 1) { s.perf = -1; s.nextPerf = pt + rnd(1.6, 2.4); }
      }
      if (c.float) y += Math.sin(T * 1.6) * box.S * 0.025;
    } else if (s.phase === 'win') {
      sit = eOut(pt / 0.55);
      sy = 1 + Math.sin(T * 1.6) * 0.008;
      if (c.float) { y += Math.sin(T * 1.2) * box.S * 0.015; rot = Math.sin(pt * 8) * 0.05 * (1 - c01(pt)); }
      if (c.idle === 'slither') { sx = 1 - 0.1 * sit; sit = 0; }
      if (!s.fired.sit && pt > 0.25) {
        s.fired.sit = true;
        const hp = headPos(s, d, x, y);
        for (let i = 0; i < 7; i++) {
          P({ kind: 'heart', x: hp.x + rnd(-30, 30), y: hp.y + rnd(-10, 10), vx: rnd(-40, 40), vy: rnd(-120, -60), size: rnd(14, 26), life: rnd(1.1, 1.6), color: pick(['#ff4d79', '#ff7aa2', '#ff2e63']), rot: rnd(0, 6), fadeIn: 0.15 });
        }
        burst('spark', hp.x, hp.y, 10, { color: '#fff2b0', sp0: 40, sp1: 160, l0: 0.5, l1: 0.9 });
        ring(x, y - 2, 'rgba(120,255,170,.85)', 20, d.w * 0.7, 0.9, 0.22, 5);
        say(c.float ? 'GOOD!' : 'SIT!', clamp(x + d.w * 0.55, 100, Wd - 100), y - d.h * 0.55, '#25c26a', Math.min(72, box.S * 0.2), { color2: '#d9ffe8' });
        sfx('good');
      }
    } else if (s.phase === 'lose') {
      if (pt < 0.4) {
        const q = pt / 0.4;
        sy = 1 - 0.08 * Math.sin(q * PI * 0.5);
        x += rnd(-1, 1) * 3 * q;
        danger = Math.max(danger, q * 0.45);
        if (!s.fired.grr) {
          s.fired.grr = true;
          sfx(c.snd === 'roar' ? 'roar' : 'bad');
          const hp = headPos(s, d, x, y);
          say(c.atk === 'peck' ? 'SQUAWK!' : c.atk === 'splash' ? 'SPLASH!' : 'GRRR!', hp.x, Math.max(box.top + 30, hp.y - 40), '#ff3b2f', Math.min(64, box.S * 0.18), { color2: '#ffd0c8' });
        }
      } else if (pt < 0.95) {
        if (!s.fired.charge) { s.fired.charge = true; sfx('whoosh'); }
        const q = eIn((pt - 0.4) / 0.55);
        k = 1 + q * 5.2;
        x = lerp(x, cx, q);
        const yTarget = Ht * 0.5 + d.h * k * 0.5;
        y = lerp(y, yTarget, q);
        y -= Math.abs(Math.sin(pt * 28)) * d.h * 0.05 * k;
        rot = Math.sin(pt * 28) * 0.04;
        ghost = q;
        danger = Math.max(danger, 0.45 + q * 0.55);
      } else {
        a = 0;
        if (!s.fired.hit) {
          s.fired.hit = true;
          attackMarks(c.atk);
        }
      }
    }
    return { x, y, rot, sx, sy, a, wave, sit, ghost, k, d };
  }
  function dustColor(c) {
    return { savanna: '#d9b77a', farm: '#b89a6a', jungle: '#7a8a5a', desert: '#e8c48c', pond: '#a8b88a', water: '#cfefff' }[c.b] || '#c9b08a';
  }
  function headPos(s, d, x, y) {
    const c = s.cfg;
    return { x: x + (c.head[0] - 0.5) * d.w, y: y - d.h + c.head[1] * d.h };
  }
  function perform(s, c, d, x, y, p) {
    const f = s.fired;
    const hp = headPos(s, d, x, y);
    const tx = Math.max(box.top + 30, hp.y - d.h * 0.12);
    const once = (k, fn) => { if (!f[k]) { f[k] = true; fn(); } };
    const shout = (sz) => once('word', () => { say(c.word, clamp(hp.x + c.face * 30, 90, Wd - 90), tx, wordColor(c), Math.min(sz || 58, box.S * 0.17)); sfx(c.snd); });
    const r = {};
    switch (c.idle) {
      case 'roar': {
        const kk = Math.sin(PI * Math.min(1, p * 1.5));
        r.sx = r.sy = 1 + 0.07 * kk;
        r.rot = -c.face * 0.04 * kk;
        if (p > 0.12) {
          shout(64);
          once('r1', () => { shake = Math.max(shake, 0.4); for (let i = 0; i < 3; i++) setTimeout(() => ring(hp.x, hp.y, 'rgba(255,220,150,.8)', 10, box.S * 0.5, 0.7, 1, 4), i * 110); });
        }
        break;
      }
      case 'stomp': {
        if (p < 0.45) { const q = eOut(p / 0.45); r.rot = -c.face * 0.09 * q; r.dy = -d.h * 0.05 * q; }
        else if (p < 0.55) { const q = (p - 0.45) / 0.1; r.rot = -c.face * 0.09 * (1 - q); r.dy = -d.h * 0.05 * (1 - q); }
        if (p > 0.15) shout();
        if (p > 0.54) once('slam', () => {
          shake = Math.max(shake, 0.75); sfx('thud');
          burst('dust', x, y, 16, { color: dustColor(c), sp0: 60, sp1: 200, s0: 12, s1: 26, l0: 0.6, l1: 1.0, extra: { grow: 30, drag: 3 } });
          ring(x, y, 'rgba(255,240,210,.7)', 20, d.w * 0.9, 0.7, 0.22, 6);
        });
        break;
      }
      case 'gallop': {
        r.dy = -Math.abs(Math.sin(p * PI * 6)) * d.h * 0.06;
        r.rot = Math.sin(p * PI * 6) * 0.05;
        shout();
        if (Math.random() < 0.4) P({ kind: 'dust', x: x - c.face * d.w * 0.4, y: y - 4, vx: -c.face * rnd(40, 120), vy: rnd(-40, -10), size: rnd(10, 20), grow: 40, life: 0.7, color: dustColor(c) });
        break;
      }
      case 'moo': {
        r.rot = c.face * 0.05 * Math.sin(p * PI * 2);
        if (p > 0.1) { shout(); once('arcs', () => { for (let i = 0; i < 3; i++) setTimeout(() => P({ kind: 'arc', x: hp.x, y: hp.y, size: 20, grow: 120, life: 0.9, color: 'rgba(255,255,255,.9)', dir: c.face >= 0 ? 0 : PI }), i * 150); }); }
        break;
      }
      case 'bark': {
        r.dy = -Math.abs(Math.sin(p * PI * 3)) * d.h * 0.05;
        r.dx = c.face * Math.sin(p * PI * 3) * d.w * 0.02;
        shout();
        break;
      }
      case 'meow': {
        r.sy = 1 + 0.05 * Math.sin(PI * p);
        r.sx = 1 - 0.03 * Math.sin(PI * p);
        if (p > 0.15) shout();
        break;
      }
      case 'swing': {
        r.dy = -Math.sin(PI * p) * d.h * 0.28;
        r.rot = c.face * -0.35 * Math.sin(TAU * p);
        shout();
        break;
      }
      case 'fan': {
        const kk = Math.sin(PI * p);
        r.sx = 1 + 0.08 * kk;
        r.sy = 1 + 0.03 * kk;
        shout();
        if (Math.random() < 0.5) P({ kind: 'spark', x: x + rnd(-d.w, d.w) * 0.45, y: y - d.h * rnd(0.4, 0.95), vx: 0, vy: -20, size: rnd(3, 7), life: 0.6, color: pick(['#7af0d8', '#5fb7ff', '#ffe07a']) });
        break;
      }
      case 'peck': {
        r.rot = c.face * 0.32 * Math.pow(Math.max(0, Math.sin(p * PI * 4)), 2);
        shout();
        if (Math.sin(p * PI * 4) > 0.95 && Math.random() < 0.3) P({ kind: 'dot', x: x + c.face * d.w * 0.4, y: y - 3, vx: rnd(-40, 40), vy: rnd(-120, -60), g: 500, size: 2.5, life: 0.6, color: '#e8c97a' });
        break;
      }
      case 'hop': {
        const ph = (p * 2) % 1;
        r.dy = -Math.sin(PI * ph) * d.h * 0.22;
        if (ph < 0.08 || ph > 0.94) { r.sy = 0.92; r.sx = 1.05; }
        shout();
        if (ph > 0.94) once('land' + Math.floor(p * 2), () => burst('dust', x, y, 6, { color: dustColor(c), sp0: 30, sp1: 90, s0: 8, s1: 16, l0: 0.4, l1: 0.7 }));
        break;
      }
      case 'slither': {
        r.wave = 0.06 + 0.05 * Math.sin(PI * p);
        r.dx = Math.sin(TAU * p) * d.w * 0.05;
        shout();
        break;
      }
      case 'swim': {
        r.dx = c.face * Math.sin(PI * p) * d.w * 0.14;
        r.wave = 0.09;
        shout();
        if (Math.random() < 0.3) P({ kind: 'bubble', x: hp.x + c.face * 10, y: hp.y, vx: rnd(-10, 10), vy: rnd(-90, -50), size: rnd(3, 8), life: 1.2 });
        break;
      }
      case 'flap': {
        r.dy = -Math.sin(PI * p) * d.h * 0.2;
        r.rot = Math.sin(p * PI * 12) * 0.07;
        r.sy = 1 + Math.sin(p * PI * 12) * 0.03;
        shout();
        if (Math.random() < 0.15) P({ kind: 'feather', x: x + rnd(-d.w, d.w) * 0.3, y: y - d.h * 0.5, vx: rnd(-30, 30), vy: rnd(10, 40), size: rnd(6, 10), vr: rnd(-3, 3), life: 1.4, color: pick(['#3fae4a', '#e0443a', '#3a7be0']), sway: 3, seed: rnd(0, 9) });
        break;
      }
      case 'walk': {
        r.rot = Math.sin(p * TAU * 2) * 0.03;
        r.dx = c.face * Math.sin(PI * p) * d.w * 0.05;
        r.dy = -Math.abs(Math.sin(p * TAU * 2)) * d.h * 0.015;
        shout();
        break;
      }
      case 'waddle': {
        r.rot = Math.sin(p * PI * 6) * 0.12;
        r.dy = -Math.abs(Math.sin(p * PI * 6)) * d.h * 0.025;
        shout();
        break;
      }
    }
    return r;
  }
  function wordColor(c) {
    return { roar: '#ff9d1e', stomp: '#9aa6b8', gallop: '#c8763a', moo: '#7c5cff', bark: '#ff7a3d', meow: '#ff6fb5', swing: '#c98a2b',
      fan: '#1fb6a6', peck: '#e0443a', hop: '#3ec26b', slither: '#3fbf4a', swim: '#2f8bff', flap: '#2fbf5a', walk: '#d49a58', waddle: '#ffb02e' }[c.idle] || '#ff7a3d';
  }
  function attackMarks(kind) {
    glassUse();
    const x = Wd / 2 + rnd(-Wd * 0.08, Wd * 0.08), y = Ht * rnd(0.38, 0.5), R = Math.min(Wd, Ht) * 0.3;
    shake = 1.3;
    flash = { color: '#ffffff', a: 0.7 };
    sfx('crack');
    if (kind === 'claw') clawAt(x, y, R);
    else if (kind === 'bite') biteAt(x, y, R * 0.9, '#9be15a');
    else if (kind === 'splash') { waterAt(x, y, R); sfx('splash'); }
    else if (kind === 'peck') {
      for (let i = 0; i < 3; i++) crackAt(x + rnd(-R, R) * 0.8, y + rnd(-R, R) * 0.6, R * 0.35);
      burst('feather', x, y, 18, { color: ['#ffffff', '#f2e6c8', '#3fae4a', '#e0443a'], sp0: 100, sp1: 400, s0: 7, s1: 12, l0: 1.2, l1: 1.9, extra: { g: 120, drag: 1.5, vr: 4 } });
    } else crackAt(x, y, R);
    say('OUCH!', x, y + R * 0.15, '#ff3b2f', Math.min(84, box.S * 0.22), { color2: '#ffe0d8', life: 1.3 });
  }
  function animalFrame(s, dt) {
    const im = s.img;
    if (!ready(im)) return;
    const c = s.cfg;
    const p = animalPose(s, dt);
    const d = p.d;
    if (c.b === 'water') drawWaterFx(dt);
    if (p.a <= 0) return;
    const w = d.w * p.k, h = d.h * p.k;
    if (!c.float && p.k < 1.6) shadowEllipse(p.x, groundY() + 2, w * 0.5, w * 0.09, 0.55 * p.a);
    if (c.float) shadowEllipse(p.x, box.bottom, w * 0.35, w * 0.05, 0.18);
    const drawIt = (alpha, kk, dy) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y + (dy || 0));
      ctx.rotate(p.rot);
      ctx.scale(p.sx * kk * p.k, p.sy * kk * p.k);
      if (p.sit > 0 && c.legs > 0) {
        const L = c.legs, sk = p.sit * 0.62;
        const tot = d.h * (1 - L * sk);
        ctx.rotate(-c.face * 0.03 * p.sit);
        drawHStrips(im, -d.w / 2, -tot, d.w, d.h, 28, (v) => {
          const yy = v <= 1 - L ? v * d.h : (1 - L) * d.h + (v - (1 - L)) * d.h * (1 - sk);
          return { y: yy, dx: 0 };
        });
      } else if (p.wave) {
        const amp = d.h * p.wave;
        drawVStrips(im, -d.w / 2, -d.h, d.w, d.h, 26, (u) => Math.sin(u * TAU * 1.3 - T * 7 * (c.face || 1)) * amp * (0.3 + 0.7 * Math.abs(u - 0.5) * 2));
      } else {
        ctx.drawImage(im, -d.w / 2, -d.h, d.w, d.h);
      }
      ctx.restore();
    };
    if (p.ghost > 0.05) {
      drawIt(0.18 * p.a, 0.78, d.h * 0.25);
      drawIt(0.3 * p.a, 0.9, d.h * 0.1);
    }
    drawIt(p.a, 1, 0);
  }
  function drawWaterFx(dt) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const x = Wd * (0.15 + i * 0.18) + Math.sin(T * 0.4 + i) * 40;
      const g = ctx.createLinearGradient(x, 0, x + 60, Ht);
      g.addColorStop(0, 'rgba(180,240,255,.07)');
      g.addColorStop(1, 'rgba(180,240,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x - 20, 0); ctx.lineTo(x + 30, 0); ctx.lineTo(x + 160, Ht); ctx.lineTo(x + 40, Ht); ctx.fill();
    }
    ctx.restore();
    if (Math.random() < dt * 6) P({ kind: 'bubble', x: rnd(0, Wd), y: Ht + 10, vx: rnd(-8, 8), vy: rnd(-90, -40), size: rnd(2, 7), life: rnd(4, 8) });
    // swaying seaweed
    ctx.strokeStyle = 'rgba(30,100,70,.35)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const bx = (i < 4 ? Wd * 0.04 : Wd * 0.72) + (i % 4) * Wd * 0.07, by = Ht;
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(bx, by);
      for (let k = 1; k <= 6; k++) ctx.lineTo(bx + Math.sin(T * 1.2 + k * 0.7 + i) * k * 5, by - k * box.S * 0.07);
      ctx.stroke();
    }
  }
  function grassFront() {
    return; // foreground grass removed: nothing may compete with the animal
    if (scene !== 'animal' || !subj || subj.cfg.b === 'water' || subj.cfg.b === 'desert') return;
    const cols = subj.cfg.b === 'savanna' ? ['#8a6f2e', '#a88a44', '#6e5a24'] : ['#2f7a2c', '#4f9b3e', '#3a8a30'];
    ctx.lineCap = 'round';
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < 26; i++) {
        const bx = side ? Wd - i * 7 - 4 : i * 7 + 4;
        const h = box.S * (0.12 + ((i * 37) % 11) / 40) * (1 - i / 34);
        const sway = Math.sin(T * 1.8 + i * 0.6) * h * 0.18;
        ctx.strokeStyle = cols[i % cols.length];
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(bx, Ht + 2);
        ctx.quadraticCurveTo(bx + sway * 0.4, Ht - h * 0.5, bx + sway + (side ? -h * 0.15 : h * 0.15), Ht - h);
        ctx.stroke();
      }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════
     COLOURS · superheroes in the night city
     ══════════════════════════════════════════════════════════════════════ */
  const HEROES = {
    red: { hex: '#ff3b3b', power: 'fly' }, blue: { hex: '#2f8bff', power: 'wave' }, green: { hex: '#2fd15f', power: 'smash' },
    yellow: { hex: '#ffd21f', power: 'bolt' }, orange: { hex: '#ff8a1a', power: 'fire' }, purple: { hex: '#9b5cff', power: 'magic' },
    pink: { hex: '#ff6fb5', power: 'twirl' }, black: { hex: '#8c97b8', power: 'smoke' }, white: { hex: '#d8f1ff', power: 'snow' },
    brown: { hex: '#b9763d', power: 'stomp' }
  };
  function heroShow(s) {
    s.cfg = HEROES[s.key] || { hex: '#7b61ff', power: 'magic' };
    s.fx = { cracks: null, bolts: [], wave: 0, circle: 0 };
    sfx('whoosh');
  }
  function heroBase() { return box.bottom - box.S * 0.06; }
  function heroDims(s) { return fit(s.img, Wd * 0.6, box.S * 0.88); }
  function heroFrame(s, dt) {
    const im = s.img;
    if (!ready(im)) return;
    const c = s.cfg, d = heroDims(s), pt = s.pt;
    const cx = Wd / 2, base = heroBase();
    let x = cx, y = base - box.S * 0.03 + Math.sin(T * 2) * box.S * 0.012, rot = 0, sx = 1, sy = 1, a = 1, grey = 0, k = 1;
    // searchlights
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    [-1, 1].forEach((side) => {
      const ang = side * 0.35 + Math.sin(T * 0.5 + side) * 0.25;
      const ox = cx + side * Wd * 0.35, oy = Ht;
      const g = ctx.createLinearGradient(ox, oy, ox + Math.sin(ang) * Ht, oy - Math.cos(ang) * Ht);
      g.addColorStop(0, hexA(c.hex, 0.07));
      g.addColorStop(1, hexA(c.hex, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.sin(ang - 0.08) * Ht * 1.3, oy - Math.cos(ang - 0.08) * Ht * 1.3);
      ctx.lineTo(ox + Math.sin(ang + 0.08) * Ht * 1.3, oy - Math.cos(ang + 0.08) * Ht * 1.3);
      ctx.fill();
    });
    ctx.restore();
    // glowing hero pad
    const pulse = 0.7 + 0.3 * Math.sin(T * 3);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pg = ctx.createRadialGradient(cx, base, 0, cx, base, d.w * 0.75);
    pg.addColorStop(0, hexA(c.hex, 0.55 * pulse));
    pg.addColorStop(1, hexA(c.hex, 0));
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(cx, base, d.w * 0.75, d.w * 0.16, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = hexA(c.hex, 0.9);
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, base, d.w * 0.48, d.w * 0.1, 0, 0, TAU); ctx.stroke();
    ctx.restore();
    if (s.fx.cracks) drawCracks(s, dt);
    if (s.fx.circle > 0) magicCircle(cx, base, d.w * 0.75 * s.fx.circle, c.hex);

    if (s.phase === 'enter') {
      const q = eOut(pt / 0.9);
      y = lerp(-d.h * 0.2, y, q);
      if (pt >= 0.9) {
        setPhase(s, 'idle');
        ring(cx, base, hexA(c.hex, 0.9), 10, d.w, 0.6, 0.22, 6);
        burst('spark', cx, base, 18, { color: c.hex, sp0: 80, sp1: 260, l0: 0.4, l1: 0.8 });
        shake = Math.max(shake, 0.35);
        sfx('thud');
      }
    } else if (s.phase === 'idle') {
      if (Math.random() < dt * 14) P({ kind: 'spark', x: cx + rnd(-d.w, d.w) * 0.5, y: base - rnd(0, 10), vx: rnd(-10, 10), vy: rnd(-90, -40), size: rnd(2, 5), life: rnd(0.8, 1.6), color: c.hex });
    } else if (s.phase === 'win') {
      const r = heroPower(s, c, d, x, y, base, pt, dt);
      x = r.x; y = r.y; rot = r.rot || 0; sx = r.sx || 1; sy = r.sy || 1; a = r.a == null ? 1 : r.a; k = r.k || 1;
    } else if (s.phase === 'lose') {
      const q = c01(pt / 1.1);
      x += Math.sin(pt * 30) * 9 * (1 - q);
      y += eOut(q) * box.S * 0.04;
      sy = 1 - 0.04 * eOut(q);
      grey = Math.min(1, pt * 3);
      if (!s.fired.q) {
        s.fired.q = true;
        for (let i = 0; i < 3; i++) P({ kind: 'glyph', ch: '?', bold: true, x: cx + (i - 1) * 40, y: y - d.h - 10, vx: (i - 1) * 20, vy: -50, size: 44, life: 1.2, color: '#ffffff', stroke: '#2a2f45', rot: i });
        say('OOPS!', cx, Math.max(box.top + 30, y - d.h * 0.9), '#9aa6c2', Math.min(60, box.S * 0.17));
      }
    }
    // aura
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ag = ctx.createRadialGradient(x, y - d.h * 0.5, 0, x, y - d.h * 0.5, d.h * 0.7 * k);
    ag.addColorStop(0, hexA(c.hex, (grey ? 0.1 : 0.42) * pulse * a));
    ag.addColorStop(1, hexA(c.hex, 0));
    ctx.fillStyle = ag;
    ctx.fillRect(x - d.h, y - d.h * 1.4, d.h * 2, d.h * 1.6);
    ctx.restore();
    if (a > 0.01) {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(sx * k, sy * k);
      if (grey > 0) {
        drawTinted(im, -d.w / 2, -d.h, d.w, d.h, (cc, w, h) => { cc.fillStyle = 'rgba(70,76,92,' + (0.55 * grey) + ')'; cc.fillRect(0, 0, w, h); });
      } else {
        drawTinted(im, -d.w / 2, -d.h, d.w, d.h, (cc, w, h) => {
          const g = cc.createLinearGradient(0, 0, w, 0);
          g.addColorStop(0, hexA(c.hex, 0.22));
          g.addColorStop(0.3, 'rgba(0,0,0,0)');
          g.addColorStop(0.7, 'rgba(0,0,0,0)');
          g.addColorStop(1, hexA(c.hex, 0.22));
          cc.fillStyle = g;
          cc.fillRect(0, 0, w, h);
        });
      }
      ctx.restore();
    }
    if (s.fx.wave > 0) drawHeroWave(s.fx.wave, c.hex);
    if (s.fx.bolts.length) drawBolts(s, dt);
  }
  function heroPower(s, c, d, x, y, base, pt, dt) {
    const f = s.fired;
    const once = (k, fn) => { if (!f[k]) { f[k] = true; fn(); } };
    const cx = Wd / 2;
    once('title', () => {
      const wide = Wd > 760;
      const tx = wide ? cx + (Math.random() < 0.5 ? -1 : 1) * Math.min(Wd * 0.3, d.w * 0.5 + 200) : cx;
      say(String(s.item.en || '').toUpperCase() + '!', tx, wide ? box.top + box.S * 0.42 : box.top + box.S * 0.14, c.hex, Math.min(wide ? 92 : 64, box.S * 0.24), { color2: '#ffffff', life: 1.8, rot: rnd(-0.08, 0.08) });
      flash = { color: c.hex, a: 0.4 };
    });
    const r = { x, y };
    switch (c.power) {
      case 'fly': {
        once('s', () => { sfx('whoosh'); ring(cx, base, hexA(c.hex, 0.9), 10, d.w * 1.1, 0.6, 0.22, 7); });
        if (pt < 0.35) { r.y = y - eIn(pt / 0.35) * Ht * 1.2; r.sy = 1.08; }
        else if (pt < 1.15) {
          const q = (pt - 0.35) / 0.8;
          r.x = lerp(-d.w, Wd + d.w, q);
          r.y = box.top + box.S * 0.62 + Math.sin(q * TAU) * box.S * 0.12;
          r.k = 0.62; r.rot = 0.35;
          once('w2', () => sfx('whoosh'));
          for (let i = 0; i < 3; i++) P({ kind: 'spark', x: r.x - rnd(0, 40), y: r.y - d.h * 0.35 + rnd(-20, 20), vx: rnd(-60, -20), vy: rnd(-10, 10), size: rnd(4, 8), life: 0.6, color: c.hex });
        } else {
          const q = eOut((pt - 1.15) / 0.5);
          r.y = lerp(-d.h, y, q);
          if (pt > 1.6) once('land', () => { ring(cx, base, hexA(c.hex, 0.9), 10, d.w, 0.6, 0.22, 6); shake = 0.5; sfx('thud'); });
        }
        break;
      }
      case 'wave': {
        once('s', () => sfx('splash'));
        s.fx.wave = Math.sin(PI * c01(pt / 1.8));
        r.y = y - s.fx.wave * box.S * 0.18;
        r.rot = Math.sin(pt * 4) * 0.05;
        if (Math.random() < 0.5) P({ kind: 'drop', x: rnd(0, Wd), y: Ht - s.fx.wave * box.S * 0.55, vx: rnd(-60, 60), vy: rnd(-260, -120), g: 700, size: rnd(3, 6), life: 0.8, color: 'rgba(150,210,255,.9)' });
        break;
      }
      case 'smash':
      case 'stomp': {
        if (pt < 0.42) { r.y = y - Math.sin(PI * (pt / 0.84)) * box.S * 0.34; r.sy = 1.05; }
        else if (pt < 0.55) { r.y = lerp(y - box.S * 0.34, y, eIn((pt - 0.42) / 0.13)); }
        else { const q = (pt - 0.55); r.sy = 1 - 0.08 * Math.max(0, 1 - q * 5); r.sx = 1 + 0.06 * Math.max(0, 1 - q * 5); }
        if (pt > 0.55) once('slam', () => {
          shake = 1.1; sfx('thud'); sfx(c.power === 'stomp' ? 'roar' : 'crack');
          ring(cx, base, hexA(c.hex, 0.95), 10, Wd * 0.6, 0.8, 0.2, 8);
          ring(cx, base, 'rgba(255,255,255,.7)', 10, Wd * 0.4, 0.6, 0.2, 4);
          burst('shard', cx, base, 22, { color: c.power === 'stomp' ? ['#7a5232', '#a87a4a', '#5a3a22'] : ['#4a4f63', '#2fd15f', '#6b7088'], sp0: 200, sp1: 520, up: -320, s0: 5, s1: 12, l0: 0.8, l1: 1.3, extra: { g: 1300, vr: 8 } });
          burst('dust', cx, base, 14, { color: c.power === 'stomp' ? '#b9905e' : '#9fb0c8', sp0: 60, sp1: 220, s0: 14, s1: 30, l0: 0.7, l1: 1.1, extra: { grow: 40, drag: 2 } });
          if (c.power === 'smash') s.fx.cracks = { t: 0, lines: makeCracks(cx, base) };
          else say('ROAR!', cx + d.w * 0.4, base - d.h * 0.9, '#b9763d', Math.min(56, box.S * 0.16));
        });
        break;
      }
      case 'bolt': {
        r.x = x + (pt < 1.4 ? Math.sin(pt * 40) * 4 : 0);
        [0.1, 0.32, 0.55, 0.78, 1.0].forEach((tt, i) => {
          if (pt > tt) once('b' + i, () => {
            const tx = i === 2 ? cx : rnd(Wd * 0.1, Wd * 0.9);
            s.fx.bolts.push({ t: 0, pts: makeBolt(tx + rnd(-60, 60), -10, tx, i === 2 ? y - d.h * 0.6 : rnd(box.top + box.S * 0.5, base)) });
            flash = { color: '#fff7c0', a: 0.45 };
            sfx('zap');
            burst('spark', tx, i === 2 ? y - d.h * 0.6 : base, 12, { color: '#ffe85a', sp0: 80, sp1: 300, l0: 0.3, l1: 0.6 });
          });
        });
        break;
      }
      case 'fire': {
        once('s', () => { sfx('fire'); ring(cx, y - d.h * 0.5, 'rgba(255,150,40,.95)', 10, Wd * 0.55, 0.9, 1, 10); });
        if (pt < 1.3) {
          for (let i = 0; i < 4; i++) {
            const a = rnd(0, TAU), sp = rnd(80, 380);
            P({ kind: 'flame', x: cx + rnd(-d.w, d.w) * 0.2, y: y - d.h * rnd(0.3, 0.7), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, size: rnd(16, 34), grow: -14, life: rnd(0.5, 0.9) });
          }
        }
        r.sy = 1 + Math.sin(pt * 20) * 0.01;
        break;
      }
      case 'magic': {
        once('s', () => sfx('magic'));
        s.fx.circle = pt < 0.3 ? eBack(pt / 0.3) : pt > 1.5 ? Math.max(0, 1 - (pt - 1.5) / 0.3) : 1;
        r.y = y - Math.sin(PI * c01(pt / 1.8)) * box.S * 0.08;
        if (Math.random() < 0.6) {
          const a = T * 6 + rnd(0, 0.5), rr = d.w * 0.55;
          P({ kind: 'star', x: cx + Math.cos(a) * rr, y: y - d.h * 0.3 + Math.sin(a) * rr * 0.3, vx: 0, vy: rnd(-120, -60), size: rnd(4, 9), vr: 4, life: 1, color: pick([c.hex, '#e8d8ff', '#ffd6ff']) });
        }
        break;
      }
      case 'twirl': {
        once('s', () => sfx('magic'));
        if (pt > 0.1 && pt < 1.1) r.sx = Math.cos((pt - 0.1) * TAU * 2.5);
        r.y = y - Math.sin(PI * c01((pt - 0.1) / 1.0)) * box.S * 0.08;
        if (Math.random() < 0.7) P({ kind: 'petal', x: rnd(0, Wd), y: box.top - 20, vx: rnd(-30, 30), vy: rnd(60, 140), size: rnd(5, 9), vr: rnd(-4, 4), life: 2.2, color: pick(['#ff8cc6', '#ffb3d9', '#ff5fa2', '#ffffff']), sway: 2, seed: rnd(0, 9) });
        if (pt > 0.6) once('h', () => { for (let i = 0; i < 10; i++) P({ kind: 'heart', x: cx + rnd(-d.w, d.w) * 0.5, y: y - d.h * 0.6, vx: rnd(-80, 80), vy: rnd(-160, -60), size: rnd(12, 22), life: 1.3, color: pick(['#ff4d94', '#ff8cc6']), rot: rnd(0, 6) }); });
        break;
      }
      case 'smoke': {
        once('s', () => { sfx('whoosh'); burst('smoke', cx, y - d.h * 0.5, 30, { color: ['#2a2d3a', '#4a4f63', '#1a1c24'], sp0: 40, sp1: 200, s0: 20, s1: 46, l0: 0.8, l1: 1.3, extra: { grow: 40, drag: 2 } }); });
        r.a = pt < 0.15 ? 1 - pt / 0.15 : pt < 0.95 ? 0 : Math.min(1, (pt - 0.95) / 0.12);
        if (pt > 0.95) once('back', () => { burst('smoke', cx, y - d.h * 0.5, 18, { color: ['#2a2d3a', '#4a4f63'], sp0: 40, sp1: 160, s0: 16, s1: 36, l0: 0.6, l1: 1.0, extra: { grow: 40, drag: 2 } }); sfx('whoosh'); });
        [0.3, 0.45, 0.6].forEach((tt, i) => { if (pt > tt) once('sh' + i, () => shuriken(i)); });
        break;
      }
      case 'snow': {
        once('s', () => { sfx('magic'); sfx('whoosh'); glassUse(); frostCorners(); });
        if (pt < 1.4) for (let i = 0; i < 6; i++) P({ kind: 'snow', x: rnd(-Wd * 0.3, Wd), y: rnd(-20, Ht * 0.8), vx: rnd(380, 620), vy: rnd(40, 140), size: rnd(1.5, 4), life: rnd(0.8, 1.4), color: '#ffffff' });
        r.y = y - Math.sin(PI * c01(pt / 1.8)) * box.S * 0.06;
        if (pt > 1.5) glassA = Math.max(0, 1 - (pt - 1.5) / 0.45);
        break;
      }
    }
    return r;
  }
  function shuriken(i) {
    const y = box.top + box.S * (0.25 + i * 0.22);
    const dir = i % 2 ? -1 : 1;
    P({ kind: 'glyph', ch: '✦', bold: true, x: dir > 0 ? -30 : Wd + 30, y, vx: dir * Wd * 1.6, vy: 0, size: 44, life: 0.8, color: '#c9d2e8', stroke: '#1a1c24', rot: 0 });
    sfx('cut');
  }
  function makeCracks(x, y) {
    const lines = [];
    for (let i = 0; i < 9; i++) {
      const a = PI + (i / 8) * PI * 0 + rnd(-PI, 0) * 0 + (i - 4) * 0.36;
      const pts = [[x, y]];
      let px = x, py = y;
      for (let k = 0; k < 6; k++) { px += Math.cos(a + rnd(-0.4, 0.4)) * rnd(20, 50) * (i % 2 ? 1 : -1); py += Math.abs(Math.sin(a)) * rnd(4, 14) + rnd(-4, 8); pts.push([px, py]); }
      lines.push(pts);
    }
    return lines;
  }
  function drawCracks(s, dt) {
    const cr = s.fx.cracks;
    cr.t += dt;
    const a = Math.max(0, 1 - Math.max(0, cr.t - 0.9) / 0.6);
    if (a <= 0) { s.fx.cracks = null; return; }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = hexA(s.cfg.hex, 0.9 * a);
    ctx.shadowColor = s.cfg.hex;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    cr.lines.forEach((pts) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); });
    ctx.restore();
  }
  function makeBolt(x0, y0, x1, y1) {
    const pts = [[x0, y0]];
    const n = 12;
    for (let i = 1; i < n; i++) { const t = i / n; pts.push([lerp(x0, x1, t) + rnd(-40, 40), lerp(y0, y1, t)]); }
    pts.push([x1, y1]);
    return pts;
  }
  function drawBolts(s, dt) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineJoin = 'round';
    for (let i = s.fx.bolts.length - 1; i >= 0; i--) {
      const b = s.fx.bolts[i];
      b.t += dt;
      if (b.t > 0.28) { s.fx.bolts.splice(i, 1); continue; }
      const a = 1 - b.t / 0.28;
      [[14, 'rgba(255,230,90,' + 0.35 * a + ')'], [5, 'rgba(255,250,200,' + a + ')'], [2, 'rgba(255,255,255,' + a + ')']].forEach(([w, col]) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.beginPath();
        b.pts.forEach((p, k) => (k ? ctx.lineTo(p[0] + rnd(-2, 2), p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.stroke();
      });
    }
    ctx.restore();
  }
  function drawHeroWave(level, hex) {
    const top = Ht - level * box.S * 0.6;
    for (let layer = 0; layer < 2; layer++) {
      const g = ctx.createLinearGradient(0, top, 0, Ht);
      g.addColorStop(0, layer ? 'rgba(120,200,255,.75)' : 'rgba(40,120,230,.55)');
      g.addColorStop(1, 'rgba(10,50,140,.85)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, Ht);
      for (let x = 0; x <= Wd + 12; x += 12) ctx.lineTo(x, top + layer * 18 + Math.sin(x * 0.012 + T * (layer ? 4 : -3)) * 16 + Math.sin(x * 0.03 + T * 5) * 6);
      ctx.lineTo(Wd, Ht);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= Wd + 12; x += 12) ctx.lineTo(x, top + 18 + Math.sin(x * 0.012 + T * 4) * 16 + Math.sin(x * 0.03 + T * 5) * 6);
    ctx.stroke();
  }
  function magicCircle(x, y, r, hex) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.32);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = hexA(hex, 0.95);
    ctx.shadowColor = hex;
    ctx.shadowBlur = 16;
    ctx.lineWidth = 3;
    ctx.save(); ctx.rotate(T * 1.4);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    starPath(ctx, 0, 0, r * 0.8, r * 0.32, 6); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.rotate(-T * 2.2);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, TAU); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, r * 0.04, 0, TAU); ctx.stroke(); }
    ctx.restore();
    ctx.restore();
  }

  /* ══════════════════════════════════════════════════════════════════════
     BODY · the hologram scanner lab
     ══════════════════════════════════════════════════════════════════════ */
  const BODY_ACT = {
    eye: { act: 'blink', word: 'BLINK!' }, ear: { act: 'listen', word: 'LISTEN!' }, nose: { act: 'sniff', word: 'SNIFF!' },
    mouth: { act: 'open', word: 'AAAH!' }, teeth: { act: 'brush', word: 'BRUSH!' }, tongue: { act: 'taste', word: 'YUM!' },
    hand: { act: 'wave', word: 'HI!' }, finger: { act: 'point', word: 'POINT!' }, foot: { act: 'walk', word: 'STEP!' },
    hair: { act: 'wind', word: 'SWISH!' }, head: { act: 'think', word: 'THINK!' }, knee: { act: 'bend', word: 'BEND!' },
    elbow: { act: 'bend', word: 'BEND!' }, shoulder: { act: 'bend', word: 'SHRUG!' }
  };
  const pix = document.createElement('canvas');
  function labShow(s) {
    s.cfg = BODY_ACT[s.key] || { act: 'sparkle', word: 'YES!' };
    sfx('scan');
  }
  function labFrame(s, dt) {
    const im = s.img;
    const S = box.S;
    // perspective grid floor
    const hz = box.top + S * 0.72;
    ctx.save();
    ctx.strokeStyle = 'rgba(70,200,255,.1)';
    ctx.lineWidth = 1;
    for (let i = -14; i <= 14; i++) { ctx.beginPath(); ctx.moveTo(Wd / 2 + i * 18, hz); ctx.lineTo(Wd / 2 + i * Wd * 0.14, Ht); ctx.stroke(); }
    for (let i = 0; i < 12; i++) {
      const z = ((i + (T * 0.6) % 1) / 12);
      const yy = hz + Math.pow(z, 2.2) * (Ht - hz);
      ctx.globalAlpha = 0.25 + z * 0.5;
      ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(Wd, yy); ctx.stroke();
    }
    ctx.restore();
    // floating motes
    if (Math.random() < dt * 10) P({ kind: 'spark', x: rnd(0, Wd), y: Ht, vx: 0, vy: rnd(-60, -20), size: rnd(1.5, 3), life: rnd(3, 6), color: '#5fd4ff' });
    // side HUD panels
    hudPanels(s);
    if (!ready(im)) return;
    const F = Math.min(S * 0.84, Wd * 0.74, 560);
    const fx = Wd / 2 - F / 2, fy = box.top + S * 0.5 - F / 2;
    const pt = s.pt;
    let scale = 1, rot = 0, border = '#4fd6ff', glitch = 0;
    if (s.phase === 'enter') {
      scale = 0.9 + 0.1 * eBack(pt / 0.5);
      if (pt >= 1.3) setPhase(s, 'idle');
    } else if (s.phase === 'win') {
      border = '#3dff9a';
      scale = 1 + 0.06 * Math.sin(PI * c01(pt / 0.5));
      if (s.cfg.act === 'wave') rot = Math.sin(pt * 12) * 0.07 * (1 - c01(pt / 1.6));
    } else if (s.phase === 'lose') {
      border = '#ff4d5e';
      glitch = pt < 1.0 ? 1 : 0;
    }
    // rotating holo rings behind
    ctx.save();
    ctx.translate(Wd / 2, fy + F / 2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = hexA(border, 0.25);
    ctx.lineWidth = 2;
    ctx.setLineDash([20, 14]);
    ctx.rotate(T * 0.4);
    ctx.beginPath(); ctx.arc(0, 0, F * 0.7, 0, TAU); ctx.stroke();
    ctx.rotate(-T * 0.9);
    ctx.setLineDash([4, 10]);
    ctx.beginPath(); ctx.arc(0, 0, F * 0.78, 0, TAU); ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(Wd / 2, fy + F / 2);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.translate(-F / 2, -F / 2);
    // glass panel
    ctx.save();
    ctx.shadowColor = border;
    ctx.shadowBlur = 30;
    rrect(ctx, 0, 0, F, F, 26);
    ctx.fillStyle = 'rgba(8,30,55,.85)';
    ctx.fill();
    ctx.restore();
    // photo (cover fit)
    ctx.save();
    rrect(ctx, 8, 8, F - 16, F - 16, 20);
    ctx.clip();
    const sw = iw(im), sh = ih(im);
    const cs = Math.min(sw, sh);
    const sx0 = (sw - cs) / 2, sy0 = (sh - cs) / 2;
    if (s.phase === 'enter') {
      const beam = eInOut(pt / 1.2) * (F - 16) + 8;
      // pixelated hologram below the beam
      pix.width = pix.height = 22;
      const px = pix.getContext('2d');
      px.drawImage(im, sx0, sy0, cs, cs, 0, 0, 22, 22);
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.9;
      ctx.drawImage(pix, 0, 0, 22, 22, 8, 8, F - 16, F - 16);
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(40,190,255,.35)';
      ctx.fillRect(8, 8, F - 16, F - 16);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, F, beam); ctx.clip();
      ctx.drawImage(im, sx0, sy0, cs, cs, 8, 8, F - 16, F - 16);
      ctx.restore();
      scanBeam(beam, F, '#6fe3ff');
    } else if (glitch) {
      const n = 14;
      const seed = Math.floor(pt * 18);
      for (let i = 0; i < n; i++) {
        const off = (((i * 73 + seed * 31) % 17) - 8) * 4 * (pt < 0.7 ? 1 : 0.4);
        ctx.drawImage(im, sx0, sy0 + cs * i / n, cs, cs / n, 8 + off, 8 + (F - 16) * i / n, F - 16, (F - 16) / n + 1);
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.35;
      ctx.drawImage(im, sx0, sy0, cs, cs, 14, 8, F - 16, F - 16);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(255,40,70,' + (0.18 + 0.15 * Math.sin(pt * 40)) + ')';
      ctx.fillRect(8, 8, F - 16, F - 16);
      for (let i = 0; i < 60; i++) { ctx.fillStyle = 'rgba(255,255,255,' + rnd(0.1, 0.5) + ')'; ctx.fillRect(rnd(8, F - 8), rnd(8, F - 8), rnd(2, 12), 2); }
    } else {
      ctx.drawImage(im, sx0, sy0, cs, cs, 8, 8, F - 16, F - 16);
      if (s.phase === 'idle') {
        const beam = 8 + ((pt * 0.45) % 1) * (F - 16);
        scanBeam(beam, F, '#6fe3ff');
      }
      if (s.phase === 'win') bodyAction(s, F, pt);
    }
    // scanlines
    ctx.fillStyle = 'rgba(0,20,40,.08)';
    for (let y = 8; y < F - 8; y += 4) ctx.fillRect(8, y, F - 16, 1.5);
    ctx.restore();
    // frame border + corner brackets
    ctx.strokeStyle = hexA(border, 0.85);
    ctx.lineWidth = 2;
    rrect(ctx, 4, 4, F - 8, F - 8, 24);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const bl = F * 0.12, pulse = 4 * Math.sin(T * 4);
    [[0, 0, 1, 1], [F, 0, -1, 1], [0, F, 1, -1], [F, F, -1, -1]].forEach(([x, y, dx, dy]) => {
      const ox = x - dx * (6 + pulse), oy = y - dy * (6 + pulse);
      ctx.beginPath(); ctx.moveTo(ox, oy + dy * bl); ctx.lineTo(ox, oy); ctx.lineTo(ox + dx * bl, oy); ctx.stroke();
    });
    // label tabs
    ctx.font = FONT(12);
    ctx.textAlign = 'left';
    ctx.fillStyle = hexA(border, 0.95);
    const label = s.phase === 'win' ? 'MATCH FOUND ✓' : s.phase === 'lose' ? 'SCAN ERROR ✕' : s.phase === 'enter' ? 'SCANNING…' : 'BODY SCAN · NAME THIS PART';
    ctx.fillText(label, 14, -12);
    ctx.textAlign = 'right';
    ctx.fillText(s.phase === 'enter' ? Math.round(c01(pt / 1.2) * 100) + '%' : 'ID-' + String(Math.abs(hashStr(s.key)) % 9000 + 1000), F - 14, -12);
    if (s.phase === 'idle') reticle(F / 2, F / 2, F * 0.14, border);
    ctx.restore();
    if (s.phase === 'win' && !s.fired.w) {
      s.fired.w = true;
      const cx = Wd / 2, cy = fy + F / 2;
      ring(cx, cy, 'rgba(61,255,154,.9)', F * 0.45, F * 0.9, 0.8, 1, 5);
      setTimeout(() => ring(cx, cy, 'rgba(61,255,154,.7)', F * 0.45, F, 0.8, 1, 3), 160);
      burst('spark', cx, cy, 18, { color: '#7dffb8', sp0: 120, sp1: 380, l0: 0.5, l1: 0.9 });
      say(s.cfg.word, cx, fy - 30, '#2fe08a', Math.min(66, S * 0.18), { color2: '#e6fff2', life: 1.5 });
      sfx('scan');
    }
    if (s.phase === 'lose' && !s.fired.l) {
      s.fired.l = true;
      say('ERROR!', Wd / 2, fy - 30, '#ff3b4f', Math.min(66, S * 0.18), { color2: '#ffd8dc' });
      shake = 0.5;
      sfx('error');
    }
  }
  function hashStr(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
  function scanBeam(y, F, col) {
    const g = ctx.createLinearGradient(0, y - 60, 0, y);
    g.addColorStop(0, hexA(col, 0));
    g.addColorStop(1, hexA(col, 0.35));
    ctx.fillStyle = g;
    ctx.fillRect(8, y - 60, F - 16, 60);
    ctx.save();
    ctx.shadowColor = col;
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#e6fbff';
    ctx.fillRect(8, y - 1.5, F - 16, 3);
    ctx.restore();
  }
  function reticle(x, y, r, col) {
    const k = 1 + 0.08 * Math.sin(T * 5);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(T * 0.8);
    ctx.strokeStyle = hexA(col, 0.75);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r * k, 0.2, PI / 2 - 0.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * k, PI + 0.2, PI * 1.5 - 0.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * k, PI / 2 + 0.2, PI - 0.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * k, PI * 1.5 + 0.2, TAU - 0.2); ctx.stroke();
    ctx.restore();
  }
  function hudPanels(s) {
    const S = box.S;
    if (Wd < 760) return;
    ctx.globalAlpha = 0.45;
    const pw = Math.min(170, Wd * 0.15), ph = S * 0.7;
    const y0 = box.top + S * 0.12;
    [[Wd * 0.04, 'L'], [Wd * 0.96 - pw, 'R']].forEach(([x, side]) => {
      ctx.save();
      rrect(ctx, x, y0, pw, ph, 14);
      ctx.fillStyle = 'rgba(10,40,70,.55)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(80,210,255,.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.font = FONT(10);
      ctx.fillStyle = 'rgba(140,230,255,.9)';
      ctx.textAlign = 'left';
      if (side === 'L') {
        ctx.fillText('VITALS', x + 12, y0 + 22);
        // heartbeat line
        ctx.strokeStyle = '#3dff9a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const u = i / 60, ph2 = (u * 2 + T * 0.9) % 1;
          const beat = ph2 > 0.45 && ph2 < 0.55 ? Math.sin((ph2 - 0.45) / 0.1 * TAU) * 22 : 0;
          ctx.lineTo(x + 10 + u * (pw - 20), y0 + 60 - beat);
        }
        ctx.stroke();
        ['HEART  92', 'TEMP  36.6°', 'O₂  99%'].forEach((t, i) => { ctx.fillStyle = 'rgba(180,240,255,.85)'; ctx.fillText(t, x + 12, y0 + 110 + i * 22); });
      } else {
        ctx.fillText('ANALYSIS', x + 12, y0 + 22);
        for (let i = 0; i < 7; i++) {
          const v = 0.3 + 0.6 * Math.abs(Math.sin(T * (0.8 + i * 0.3) + i));
          ctx.fillStyle = 'rgba(80,210,255,.2)';
          ctx.fillRect(x + 12, y0 + 40 + i * 20, pw - 24, 8);
          ctx.fillStyle = s.phase === 'lose' ? '#ff5d6e' : s.phase === 'win' ? '#3dff9a' : '#4fd6ff';
          ctx.fillRect(x + 12, y0 + 40 + i * 20, (pw - 24) * v, 8);
        }
      }
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }
  function bodyAction(s, F, pt) {
    const a = s.cfg.act;
    const c = F / 2;
    ctx.save();
    switch (a) {
      case 'blink': {
        const b1 = Math.sin(PI * c01((pt - 0.15) / 0.3)), b2 = Math.sin(PI * c01((pt - 0.6) / 0.3));
        const lid = Math.max(b1, b2) * (F / 2);
        const lg = ctx.createLinearGradient(0, 0, 0, lid);
        lg.addColorStop(0, '#d8a88a'); lg.addColorStop(1, '#b57a5e');
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, F, lid);
        ctx.fillStyle = '#b57a5e';
        ctx.fillRect(0, F - lid, F, lid);
        ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 4;
        if (lid > 2) { ctx.beginPath(); ctx.moveTo(0, lid); ctx.quadraticCurveTo(c, lid + 18, F, lid); ctx.stroke(); }
        break;
      }
      case 'listen':
        if (!s.fired.n) { s.fired.n = true; for (let i = 0; i < 4; i++) setTimeout(() => P({ kind: 'arc', x: Wd / 2 + F * 0.55, y: box.top + box.S * 0.5, size: 20, grow: 160, life: 0.9, color: 'rgba(110,230,255,.9)', dir: 0 }), i * 160); }
        if (Math.random() < 0.15) P({ kind: 'glyph', ch: pick(['♪', '♫']), bold: true, x: Wd / 2 + rnd(-F, F) * 0.6, y: box.top + box.S * 0.8, vx: rnd(-20, 20), vy: -90, size: rnd(26, 40), life: 1.4, color: pick(['#ffe07a', '#7dffb8', '#ff9ad5']), rot: rnd(0, 6) });
        break;
      case 'sniff':
        ctx.strokeStyle = 'rgba(255,255,255,.75)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          for (let k = 0; k <= 20; k++) { const u = k / 20; ctx.lineTo(F * 0.1 + u * F * 0.5, F * (0.35 + i * 0.15) + Math.sin(u * 10 - pt * 8 + i) * 10); }
          ctx.stroke();
        }
        if (Math.random() < 0.1) P({ kind: 'glyph', ch: '🌸', x: Wd / 2 - F * 0.6, y: box.top + box.S * 0.5 + rnd(-F, F) * 0.3, vx: 120, vy: rnd(-20, 20), size: 30, life: 1.2, color: '#fff', rot: 0 });
        break;
      case 'brush': {
        const bx = c + Math.sin(pt * 16) * F * 0.25, by = F * 0.55;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(-0.15);
        ctx.fillStyle = '#2f8bff';
        rrect(ctx, -F * 0.05, -F * 0.02, F * 0.5, F * 0.05, 10); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-F * 0.18, -F * 0.07, F * 0.14, F * 0.06);
        ctx.fillStyle = '#7fd4ff';
        ctx.fillRect(-F * 0.18, -F * 0.07, F * 0.14, F * 0.015);
        ctx.restore();
        if (Math.random() < 0.5) P({ kind: 'bubble', x: Wd / 2 - F / 2 + bx + rnd(-30, 0), y: box.top + box.S * 0.5 - F / 2 + by + rnd(-20, 10), vx: rnd(-40, 40), vy: rnd(-60, -20), size: rnd(4, 10), life: 0.9 });
        if (pt > 1.1 && !s.fired.shine) { s.fired.shine = true; burst('spark', Wd / 2, box.top + box.S * 0.5 + F * 0.05, 14, { color: '#ffffff', sp0: 40, sp1: 200, l0: 0.5, l1: 0.9 }); sfx('good'); }
        break;
      }
      case 'taste':
      case 'open':
        if (!s.fired.e) { s.fired.e = true; for (let i = 0; i < 5; i++) P({ kind: 'glyph', ch: a === 'taste' ? pick(['🍭', '🍦', '🍓']) : pick(['💬', '🎵']), x: Wd / 2 + rnd(-F, F) * 0.5, y: box.top + box.S * 0.6, vx: rnd(-60, 60), vy: rnd(-160, -80), size: 34, life: 1.4, color: '#fff', rot: rnd(0, 6) }); }
        break;
      case 'point':
        if (!s.fired.p) { s.fired.p = true; for (let i = 0; i < 3; i++) setTimeout(() => ring(Wd / 2, box.top + box.S * 0.5 - F * 0.36, 'rgba(110,230,255,.9)', 6, 90, 0.7, 1, 4), i * 180); }
        break;
      case 'walk':
        if (!s.fired.f) {
          s.fired.f = true;
          for (let i = 0; i < 6; i++) setTimeout(() => { P({ kind: 'glyph', ch: '👣', x: Wd * (0.12 + i * 0.15), y: box.bottom - box.S * 0.02 - (i % 2) * 18, vx: 0, vy: 0, size: 34, life: 1.4, color: '#fff', rot: 0.6 }); sfx('pop'); }, i * 160);
        }
        break;
      case 'wind':
        ctx.strokeStyle = 'rgba(255,255,255,.7)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const x0 = ((pt * 1.4 + i * 0.17) % 1) * F * 1.4 - F * 0.2;
          const y = F * (0.15 + i * 0.13);
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo(x0 + 40, y - 10, x0 + 90, y); ctx.stroke();
        }
        break;
      case 'think':
        if (!s.fired.t) { s.fired.t = true; P({ kind: 'glyph', ch: '💡', x: Wd / 2, y: box.top + box.S * 0.5 - F * 0.62, vx: 0, vy: -20, size: 64, life: 1.6, color: '#fff', rot: 0 }); burst('spark', Wd / 2, box.top + box.S * 0.5 - F * 0.62, 12, { color: '#ffe07a', sp0: 60, sp1: 200 }); }
        break;
      case 'bend': {
        const k = Math.sin(PI * c01(pt / 1.4));
        ctx.strokeStyle = '#3dff9a';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.shadowColor = '#3dff9a';
        ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(c, c, F * 0.3, -PI * 0.8, -PI * 0.8 + k * PI * 0.9); ctx.stroke();
        ctx.beginPath(); ctx.arc(c, c, F * 0.06 + 6 * Math.sin(T * 8), 0, TAU); ctx.stroke();
        break;
      }
      default:
        if (Math.random() < 0.3) P({ kind: 'star', x: Wd / 2 + rnd(-F, F) * 0.5, y: box.top + box.S * 0.5 + rnd(-F, F) * 0.5, vx: 0, vy: -40, size: rnd(5, 10), life: 0.8, color: '#ffe07a', vr: 3 });
    }
    ctx.restore();
  }

  /* ══════════════════════════════════════════════════════════════════════
     WORDS · the theatre stage
     ══════════════════════════════════════════════════════════════════════ */
  function stageShow(s) { s.cfg = {}; sfx('pop'); }
  function stageFrame(s, dt) {
    const im = s.img;
    const cx = Wd / 2, base = box.bottom - box.S * 0.1;
    const pt = s.pt;
    const flick = s.phase === 'lose' && pt < 0.8 ? (Math.sin(pt * 60) > 0 ? 0.35 : 1) : 1;
    // spotlight cone
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gold = s.phase === 'win';
    const g = ctx.createLinearGradient(cx, 0, cx, base);
    g.addColorStop(0, gold ? 'rgba(255,220,120,.35)' : 'rgba(255,245,220,.28)');
    g.addColorStop(1, 'rgba(255,240,200,.05)');
    ctx.fillStyle = g;
    ctx.globalAlpha = flick;
    ctx.beginPath();
    ctx.moveTo(cx - 30, 0); ctx.lineTo(cx + 30, 0);
    ctx.lineTo(cx + box.S * 0.6, base); ctx.lineTo(cx - box.S * 0.6, base);
    ctx.fill();
    const pg = ctx.createRadialGradient(cx, base, 0, cx, base, box.S * 0.62);
    pg.addColorStop(0, gold ? 'rgba(255,220,120,.55)' : 'rgba(255,245,220,.45)');
    pg.addColorStop(1, 'rgba(255,245,220,0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(cx, base, box.S * 0.62, box.S * 0.12, 0, 0, TAU); ctx.fill();
    ctx.restore();
    if (Math.random() < dt * 8) P({ kind: 'spark', x: cx + rnd(-box.S * 0.4, box.S * 0.4), y: rnd(box.top, base), vx: rnd(-5, 5), vy: rnd(-12, 12), size: rnd(1, 2.5), life: 2, color: '#fff2c8' });
    if (!ready(im)) return;
    const d = fit(im, Wd * 0.5, box.S * 0.7);
    let y = base - box.S * 0.04 + Math.sin(T * 2) * 5, rot = 0, k = 1;
    if (s.phase === 'enter') {
      k = eBack(pt / 0.6);
      if (pt >= 0.6) setPhase(s, 'idle');
    } else if (s.phase === 'win') {
      y -= Math.sin(PI * c01(pt / 0.8)) * box.S * 0.25;
      rot = eInOut(c01(pt / 0.8)) * TAU;
      if (!s.fired.c) {
        s.fired.c = true;
        for (let i = 0; i < 70; i++) P({ kind: 'confetti', x: rnd(0, Wd), y: rnd(-60, box.top), vx: rnd(-40, 40), vy: rnd(80, 220), size: rnd(7, 12), vr: rnd(-6, 6), life: rnd(1.6, 2.4), color: pick(['#ff5f6d', '#ffc371', '#2fd15f', '#2f8bff', '#b06bff', '#ff6fb5']) });
        say(pick(['WOW!', 'SUPER!', 'YES!']), cx, box.top + box.S * 0.12, '#ffb02e', Math.min(80, box.S * 0.22), { color2: '#fff4c8' });
      }
    } else if (s.phase === 'lose') {
      rot = Math.sin(pt * 22) * 0.12 * (1 - c01(pt));
    }
    shadowEllipse(cx, base, d.w * 0.45, d.w * 0.08, 0.45);
    ctx.save();
    ctx.translate(cx, y - d.h / 2);
    ctx.rotate(rot);
    ctx.scale(k, k);
    ctx.drawImage(im, -d.w / 2, -d.h / 2, d.w, d.h);
    ctx.restore();
  }

  /* ══════════════════════════════════════════════════════════════════════
     engine
     ══════════════════════════════════════════════════════════════════════ */
  function setPhase(s, ph) { s.phase = ph; s.pt = 0; s.fired = {}; }
  function measure() {
    const play = document.getElementById('play');
    const pr = play ? play.getBoundingClientRect() : { top: 0, left: 0, width: innerWidth, height: innerHeight };
    Wd = Math.max(320, pr.width || innerWidth);
    Ht = Math.max(400, pr.height || innerHeight);
    const sw = document.querySelector('#play .scale-wrap');
    const wd = document.getElementById('cardWord');
    let top = Ht * 0.2, bottom = Ht * 0.66;
    if (sw) { const r = sw.getBoundingClientRect(); if (r.height) top = r.bottom - pr.top + 6; }
    if (wd) { const r = wd.getBoundingClientRect(); if (r.height) bottom = r.top - pr.top + r.height * 0.25; }
    if (bottom - top < 180) bottom = top + 180;
    box = { top, bottom, cx: Wd / 2, S: bottom - top };
  }
  function resize() {
    if (!cv) return;
    measure();
    DPR = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(Wd * DPR), h = Math.round(Ht * DPR);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    bgKey = '';
    fruitGeom();
    if (glassOn) ensureGlass();
  }
  function visible() {
    const play = document.getElementById('play');
    return !play || play.classList.contains('is-on');
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!cv) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000 || 0));
    last = now;
    if (!visible()) return;
    T += dt;
    const pr = document.getElementById('play');
    if (pr) {
      const r = pr.getBoundingClientRect();
      if (Math.abs(r.width - Wd) > 1 || Math.abs(r.height - Ht) > 1) resize();
    }
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    let sx = 0, sy = 0;
    if (shake > 0) { sx = rnd(-1, 1) * shake * 16; sy = rnd(-1, 1) * shake * 11; shake = Math.max(0, shake - dt * 2.4); }
    ctx.save();
    ctx.translate(sx, sy);
    drawBg();
    if (scene !== 'fruit') focusLight();
    if (subj) {
      subj.pt += dt;
      if (scene === 'fruit') fruitFrame(subj, dt);
      else if (scene === 'animal') animalFrame(subj, dt);
      else if (scene === 'hero') heroFrame(subj, dt);
      else if (scene === 'lab') labFrame(subj, dt);
      else stageFrame(subj, dt);
    } else if (scene === 'fruit') drawTable();
    stepParts(dt);
    grassFront();
    ctx.restore();
    if (danger > 0.01) {
      const g = ctx.createRadialGradient(Wd / 2, Ht / 2, Math.min(Wd, Ht) * 0.25, Wd / 2, Ht / 2, Math.max(Wd, Ht) * 0.75);
      g.addColorStop(0, 'rgba(120,0,0,0)');
      g.addColorStop(1, 'rgba(150,0,0,' + 0.65 * danger + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, Wd, Ht);
      if (!(subj && subj.phase === 'lose' && subj.pt < 0.95)) danger = Math.max(0, danger - dt * 0.9);
    }
    drawGlass(dt);
    if (glassOn && subj && subj.phase === 'lose' && scene === 'animal' && subj.pt > 2.0) {
      glassA = Math.max(0, 1 - (subj.pt - 2.0) / 0.45);
      if (glassA <= 0) clearGlass();
    }
    stepTexts(dt);
    if (flash && flash.a > 0.005) {
      ctx.fillStyle = hexA(flash.color.startsWith('#') ? flash.color : '#ffffff', flash.a);
      ctx.fillRect(0, 0, Wd, Ht);
      flash.a = Math.max(0, flash.a - dt * 1.8);
    }
  }

  E.mount = function (canvas, opts) {
    if (E.ready) return true;
    try {
      cv = canvas;
      ctx = cv.getContext('2d');
      if (!ctx) return false;
      if (opts && typeof opts.sfx === 'function') sfx = opts.sfx;
      resize();
      window.addEventListener('resize', resize);
      requestAnimationFrame(frame);
      E.ready = true;
      // warm the photo cache
      CUTS.forEach((k) => img(CUT_DIR + k + '.webp'));
      return true;
    } catch (e) {
      return false;
    }
  };
  E.show = function (section, item) {
    measure();
    resize();
    const sc = sceneFor(section);
    if (sc !== scene) { scene = sc; bgKey = ''; }
    clearGlass();
    danger = 0;
    texts = [];
    parts = parts.filter((p) => p.kind === 'heart' || p.kind === 'confetti');
    subj = { item, key: keyOf(item), img: subjectImage(section, item), phase: 'enter', pt: 0, fired: {} };
    if (scene === 'fruit') fruitShow(subj);
    else if (scene === 'animal') { animalShow(subj); bgKey = ''; }
    else if (scene === 'hero') heroShow(subj);
    else if (scene === 'lab') labShow(subj);
    else stageShow(subj);
  };
  E.act = function () {
    const s = subj;
    if (!s) return 1200;
    texts = [];
    if (scene === 'fruit') return fruitWin(s);
    setPhase(s, 'win');
    if (scene === 'animal') return 1900;
    if (scene === 'hero') return 2100;
    if (scene === 'lab') return 1900;
    return 1250;
  };
  E.wrong = function () {
    const s = subj;
    if (!s) return 950;
    texts = [];
    if (scene === 'fruit') return fruitLose(s);
    setPhase(s, 'lose');
    if (scene === 'animal') return 2550;
    if (scene === 'hero') return 1300;
    if (scene === 'lab') return 1400;
    return 1000;
  };
  E.clear = function () { subj = null; parts = []; texts = []; clearGlass(); danger = 0; };
  E.setHero = function () {};
  window.SAY3D = E;
})();
