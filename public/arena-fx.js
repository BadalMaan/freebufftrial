// Superhero Fight — elemental power effects.
// Every power is drawn as its own element (flame torrent, water jet, forked
// lightning, ice lance, cyclone, plasma helix, shadow smoke, acid stream, solar
// ray, mega blast, boulder barrage, phoenix) on an overlay canvas that sits in
// front of the 3D fighters, with a live particle system for embers, spray,
// sparks, shards, rocks and smoke. The game rules never touch this file: it only
// paints what the arena tells it to.
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  function rgb(hex) {
    let h = (hex || '#ffffff').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h.slice(0, 6), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgba = (hex, a) => { const c = rgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

  // ---- Sprite cache: soft radial blobs stamped with drawImage are far cheaper
  // than building gradients every frame.
  const SPR = new Map();
  function sprite(key, size, stops) {
    let c = SPR.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    SPR.set(key, c);
    return c;
  }
  const glow = (hex) => sprite('g' + hex, 128, [[0, rgba(hex, 1)], [.22, rgba(hex, .62)], [.55, rgba(hex, .18)], [1, rgba(hex, 0)]]);
  const hot = (hex) => sprite('h' + hex, 128, [[0, 'rgba(255,255,255,1)'], [.16, rgba(hex, .95)], [.5, rgba(hex, .3)], [1, rgba(hex, 0)]]);
  const FIRE = () => sprite('fire', 128, [[0, 'rgba(255,250,215,1)'], [.2, 'rgba(255,214,90,.95)'], [.45, 'rgba(255,120,24,.7)'], [.72, 'rgba(210,40,8,.28)'], [1, 'rgba(120,10,0,0)']]);
  const SMOKE = (hex) => sprite('s' + hex, 96, [[0, rgba(hex, .55)], [.5, rgba(hex, .3)], [1, rgba(hex, 0)]]);
  function stamp(ctx, img, x, y, s, a) {
    if (a <= 0.004 || s <= 1) return;
    ctx.globalAlpha = (a > 1 ? 1 : a) * FX.am;
    ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
  }

  // ---- Overlay canvas ------------------------------------------------------
  const FX = { am: 1, canvas: null, ctx: null, w: 0, h: 0, dpr: 1, dt: 1 / 60, last: 0, tier: 0, flashA: 0, flashC: '#ffffff', parts: [] };

  function ensureCanvas() {
    if (FX.canvas) return FX.canvas;
    const host = document.getElementById('battleCanvas');
    if (!host || !host.parentElement) return null;
    const c = document.createElement('canvas');
    c.id = 'fxCanvas';
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;z-index:3;pointer-events:none;';
    host.parentElement.appendChild(c);
    FX.canvas = c; FX.ctx = c.getContext('2d');
    return c;
  }

  // Called once per arena paint. Clears the overlay, applies the same camera
  // shake as the terrace, and advances the effect clock.
  FX.begin = function (w, h, dpr, ox, oy, tier, frozen) {
    const c = ensureCanvas();
    if (!c) return null;
    const now = performance.now();
    FX.dt = FX.last ? clamp((now - FX.last) / 1000, 0, .05) : 1 / 60;
    FX.last = now;
    // Hit-stop: the debris hangs in the air with the rest of the frame.
    if (frozen) FX.dt = 0;
    FX.tier = tier || 0;
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
    FX.w = w; FX.h = h; FX.dpr = dpr;
    const ctx = FX.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
    return ctx;
  };
  FX.clear = function () {
    if (!FX.canvas) return;
    FX.parts.length = 0; FX.flashA = 0;
    FX.ctx.setTransform(1, 0, 0, 1, 0, 0);
    FX.ctx.clearRect(0, 0, FX.canvas.width, FX.canvas.height);
  };
  // One extra paint after the last particle dies so the overlay ends clean.
  FX.tail = 0;
  FX.busy = () => FX.parts.length > 0 || FX.flashA > .01 || FX.tail > 0;
  const W0 = () => clamp(FX.h * .052, 20, 50);
  const budget = (n) => Math.max(1, Math.round(n * (FX.tier >= 2 ? .45 : FX.tier === 1 ? .7 : 1)));

  // ---- Particles -----------------------------------------------------------
  function emit(p) {
    if (FX.parts.length > 900) return;
    p.age = 0; p.max = p.life;
    p.rot = p.rot || 0; p.vr = p.vr || 0; p.g = p.g || 0; p.drag = p.drag || 0; p.grow = p.grow || 0;
    FX.parts.push(p);
  }
  // Emit by rate so the stream looks the same on any frame rate.
  function rateCount(rate) {
    const n = rate * FX.dt * (FX.tier >= 2 ? .5 : FX.tier === 1 ? .75 : 1);
    return Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
  }

  const ROCKS = [];
  for (let k = 0; k < 8; k++) {
    const pts = [], n = 7 + (k % 3);
    for (let i = 0; i < n; i++) pts.push(.68 + hash(k * 13 + i) * .42);
    ROCKS.push(pts);
  }
  function rockPath(ctx, r, shape) {
    const pts = ROCKS[shape % ROCKS.length];
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const a = (i / pts.length) * TAU;
      const x = Math.cos(a) * r * pts[i], y = Math.sin(a) * r * pts[i];
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
  function drawRock(ctx, r, shape, lava) {
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, '#a08868'); g.addColorStop(.5, '#6b5640'); g.addColorStop(1, '#2f241a');
    ctx.fillStyle = g; rockPath(ctx, r, shape); ctx.fill();
    ctx.strokeStyle = 'rgba(30,20,12,.7)'; ctx.lineWidth = Math.max(1, r * .08); ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,210,.22)';
    ctx.beginPath(); ctx.ellipse(-r * .3, -r * .32, r * .34, r * .2, -.6, 0, TAU); ctx.fill();
    if (lava) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,140,30,.9)'; ctx.lineWidth = Math.max(1, r * .1);
      ctx.beginPath(); ctx.moveTo(-r * .62, -r * .18); ctx.lineTo(-r * .3, -r * .05); ctx.lineTo(-r * .12, r * .14); ctx.lineTo(r * .18, r * .08); ctx.lineTo(r * .42, r * .3);
      ctx.moveTo(-r * .12, r * .14); ctx.lineTo(-r * .2, r * .45); ctx.moveTo(r * .18, r * .08); ctx.lineTo(r * .3, -r * .3); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  function shardPath(ctx, s) {
    ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(s * .1, -s * .28); ctx.lineTo(-s * .6, -s * .1); ctx.lineTo(-s * .45, s * .18); ctx.lineTo(s * .05, s * .26); ctx.closePath();
  }
  function bolt(ctx, x0, y0, x1, y1, seed, rough, segs) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    ctx.moveTo(x0, y0);
    for (let i = 1; i < segs; i++) {
      const u = i / segs, j = (hash(seed + i * 7.3) - .5) * rough * Math.sin(u * Math.PI);
      ctx.lineTo(x0 + dx * u + nx * j, y0 + dy * u + ny * j);
    }
    ctx.lineTo(x1, y1);
  }

  function drawParts(ctx) {
    const dt = FX.dt, list = FX.parts;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.age += dt;
      if (p.age >= p.max) { list[i] = list[list.length - 1]; list.pop(); continue; }
      const dk = p.drag ? Math.exp(-p.drag * dt) : 1;
      p.vx *= dk; p.vy = p.vy * dk + p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const u = p.age / p.max, fade = 1 - u;
      const s = p.size * (1 + p.grow * u);
      switch (p.k) {
        case 'glow':
          ctx.globalCompositeOperation = 'lighter';
          stamp(ctx, p.hot ? hot(p.c) : glow(p.c), p.x, p.y, s, fade * (p.a || 1)); break;
        case 'fire':
          ctx.globalCompositeOperation = 'lighter';
          stamp(ctx, FIRE(), p.x, p.y, s, Math.min(1, fade * 1.4) * (p.a || 1)); break;
        case 'smoke':
          ctx.globalCompositeOperation = 'source-over';
          stamp(ctx, SMOKE(p.c), p.x, p.y, s, Math.sin(u * Math.PI) * (p.a || .6)); break;
        case 'ember': {
          ctx.globalCompositeOperation = 'lighter';
          stamp(ctx, glow(p.c), p.x, p.y, s * 3.2, fade * .5);
          ctx.globalAlpha = fade; ctx.fillStyle = p.core || '#fff3b0';
          ctx.beginPath(); ctx.arc(p.x, p.y, s * .45, 0, TAU); ctx.fill(); break;
        }
        case 'spark': {
          ctx.globalCompositeOperation = 'lighter';
          const sp = Math.hypot(p.vx, p.vy) || 1, l = Math.min(42, sp * .045) * (p.len || 1);
          ctx.globalAlpha = fade; ctx.strokeStyle = p.c; ctx.lineWidth = s;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / sp * l, p.y - p.vy / sp * l); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * .4; ctx.stroke(); break;
        }
        case 'drop': {
          ctx.globalCompositeOperation = 'source-over';
          const ang = Math.atan2(p.vy, p.vx), sp = Math.hypot(p.vx, p.vy);
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang);
          ctx.globalAlpha = Math.min(1, fade * 1.5) * (p.a || .9);
          ctx.fillStyle = p.c;
          ctx.beginPath(); ctx.ellipse(0, 0, s * (1 + Math.min(1.6, sp / 500)), s * .62, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.75)';
          ctx.beginPath(); ctx.arc(s * .3, -s * .2, s * .22, 0, TAU); ctx.fill();
          ctx.restore(); break;
        }
        case 'bubble':
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = fade * .85; ctx.strokeStyle = p.c; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(p.x - s * .35, p.y - s * .35, s * .25, 0, TAU); ctx.fill(); break;
        case 'shard': {
          ctx.globalCompositeOperation = 'source-over';
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.globalAlpha = Math.min(1, fade * 1.6);
          const g = ctx.createLinearGradient(-s, -s, s, s);
          g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#bff6ff'); g.addColorStop(1, '#1b8fb8');
          ctx.fillStyle = g; shardPath(ctx, s); ctx.fill();
          ctx.strokeStyle = 'rgba(230,252,255,.9)'; ctx.lineWidth = 1; ctx.stroke();
          ctx.restore(); break;
        }
        case 'rock':
          ctx.globalCompositeOperation = 'source-over';
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.min(1, fade * 2.2);
          drawRock(ctx, s, p.shape || 0, p.lava); ctx.restore(); break;
        case 'leaf': {
          ctx.globalCompositeOperation = 'source-over';
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.age * 9 + p.x * .01));
          ctx.globalAlpha = Math.min(1, fade * 1.6); ctx.fillStyle = p.c;
          ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * .8, s, 0); ctx.quadraticCurveTo(0, s * .8, -s, 0); ctx.fill();
          ctx.strokeStyle = 'rgba(20,70,30,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.stroke();
          ctx.restore(); break;
        }
        case 'snow':
          ctx.globalCompositeOperation = 'lighter';
          stamp(ctx, glow('#bdf4ff'), p.x, p.y, s * 3, fade * .45);
          ctx.globalAlpha = fade; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath();
          for (let a = 0; a < 3; a++) { const c = Math.cos(a * Math.PI / 3) * s, d = Math.sin(a * Math.PI / 3) * s; ctx.moveTo(-c, -d); ctx.lineTo(c, d); }
          ctx.stroke(); ctx.restore(); break;
        case 'ring': {
          ctx.globalCompositeOperation = 'lighter';
          const r = p.size + (p.to - p.size) * (1 - Math.pow(1 - u, 3));
          ctx.globalAlpha = fade * (p.a || 1); ctx.strokeStyle = p.c; ctx.lineWidth = Math.max(1, (p.lw || 6) * fade);
          ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * (p.flat || 1), 0, 0, TAU); ctx.stroke(); break;
        }
        case 'bolt': {
          ctx.globalCompositeOperation = 'lighter';
          const seed = p.seed + Math.floor(p.age * 30);
          ctx.beginPath(); bolt(ctx, p.x, p.y, p.x + Math.cos(p.rot) * p.size, p.y + Math.sin(p.rot) * p.size, seed, p.size * .35, 7);
          ctx.globalAlpha = fade * .35; ctx.strokeStyle = p.c; ctx.lineWidth = 9; ctx.stroke();
          ctx.globalAlpha = fade; ctx.lineWidth = 3; ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; ctx.stroke(); break;
        }
        case 'headburst': {
          ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.dir || 1, 1);
          FX.am = Math.pow(fade, 1.3);
          (HEADS[p.style] || HEADS.default)(ctx, s, p.age * 1.6 + p.seed);
          FX.am = 1; ctx.restore(); break;
        }
        case 'strike': {
          ctx.globalCompositeOperation = 'lighter';
          const seed = p.seed + Math.floor(p.age * 26), fl = .55 + .45 * Math.sin(p.age * 60);
          ctx.beginPath(); bolt(ctx, p.x + (hash(seed) - .5) * 60, p.y - p.size, p.x, p.y, seed, p.size * .22, 12);
          ctx.globalAlpha = fade * .3 * fl; ctx.strokeStyle = p.c; ctx.lineWidth = 22; ctx.stroke();
          ctx.globalAlpha = fade * fl; ctx.lineWidth = 7; ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke(); break;
        }
        case 'flash':
          ctx.globalCompositeOperation = 'lighter';
          stamp(ctx, hot(p.c), p.x, p.y, s, Math.pow(fade, 1.6) * (p.a || 1)); break;
        case 'feather': {
          ctx.globalCompositeOperation = 'lighter';
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = fade;
          const g = ctx.createLinearGradient(-s, 0, s, 0); g.addColorStop(0, 'rgba(255,80,40,0)'); g.addColorStop(.6, '#ff7a2a'); g.addColorStop(1, '#ffe27a');
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * .45, s, 0); ctx.quadraticCurveTo(0, s * .3, -s, 0); ctx.fill();
          ctx.restore(); break;
        }
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  // ---- Stream building blocks ---------------------------------------------
  // Local frame: origin at the hand, +x toward the target, y down.
  function taper(x, len, W) { return .42 + .58 * smooth(0, Math.min(len, W * 5), x); }
  function bodyPath(ctx, len, W, t, wob, k) {
    const n = Math.max(6, Math.ceil(len / 12));
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const x = len * i / n, hw = W * .5 * taper(x, len, W) * k * (1 + wob * (Math.sin(x * .05 - t * 17) * .16 + Math.sin(x * .13 + t * 9.3) * .08));
      if (i) ctx.lineTo(x, -hw); else ctx.moveTo(x, -hw);
    }
    for (let i = n; i >= 0; i--) {
      const x = len * i / n, hw = W * .5 * taper(x, len, W) * k * (1 + wob * (Math.sin(x * .05 - t * 17 + 2.1) * .16 + Math.sin(x * .11 - t * 7.7) * .08));
      ctx.lineTo(x, hw);
    }
    ctx.closePath();
  }
  function energyBody(ctx, len, W, t, c, p, core, wob, k, glowA) {
    k = k || 1;
    ctx.globalCompositeOperation = 'lighter';
    const step = Math.max(10, W * .7), g = glow(c);
    for (let x = 0; x <= len; x += step) stamp(ctx, g, x, 0, W * 3.2 * k * taper(x, len, W), glowA == null ? .26 : glowA);
    ctx.globalCompositeOperation = 'source-over';
    const gr = ctx.createLinearGradient(0, -W * .55 * k, 0, W * .55 * k);
    gr.addColorStop(0, rgba(p, 0)); gr.addColorStop(.16, rgba(p, .85)); gr.addColorStop(.36, c);
    gr.addColorStop(.5, core); gr.addColorStop(.64, c); gr.addColorStop(.84, rgba(p, .85)); gr.addColorStop(1, rgba(p, 0));
    ctx.globalAlpha = .94; ctx.fillStyle = gr; bodyPath(ctx, len, W, t, wob, k); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = .9; ctx.fillStyle = rgba(core, .85); bodyPath(ctx, len, W * .3, t * 1.3, wob * 1.4, k); ctx.fill();
  }
  function streaks(ctx, len, W, t, col, n, speed, spread) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = (t * speed + hash(i) * len * 3) % Math.max(1, len);
      const y = (hash(i * 3.1) - .5) * W * spread * taper(x, len, W);
      const l = 18 + hash(i * 5.7) * 40;
      ctx.globalAlpha = .55 * smooth(0, 30, x) * smooth(0, 30, len - x);
      ctx.lineWidth = 1.5 + hash(i * 2.2) * 2;
      ctx.beginPath(); ctx.moveTo(x - l, y); ctx.lineTo(x, y); ctx.stroke();
    }
  }
  // World-space point on the stream for particle emission.
  const onStream = (o, len, f, yoff) => ({ x: o.sx + o.dir * len * f, y: o.y + (yoff || 0) });

  // ---- Element heads (drawn at origin facing +x, scaled by W) --------------
  const HEADS = {
    fire(ctx, W, t) {
      ctx.globalCompositeOperation = 'lighter';
      const f = FIRE();
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i - 3) * .32 + Math.sin(t * 9 + i) * .12, l = W * (1.1 + hash(i) * 1.1) * (1 + .2 * Math.sin(t * 13 + i * 2));
        stamp(ctx, f, Math.cos(a) * l * .7, Math.sin(a) * l * .5, W * (1.3 - i % 2 * .3), .75);
      }
      stamp(ctx, f, 0, 0, W * 3.6 * (1 + .06 * Math.sin(t * 21)), 1);
      stamp(ctx, hot('#ffd25a'), 0, 0, W * 1.7, 1);
    },
    phoenix(ctx, W, t) {
      HEADS.fire(ctx, W * .7, t);
      const flap = Math.sin(t * 9), s = W * 1.5;
      ctx.save(); ctx.scale(s / 40, s / 40);
      const wing = (side) => {
        ctx.save(); ctx.scale(1, side); ctx.rotate(.1 - flap * .5);
        const g = ctx.createLinearGradient(0, 0, -60, -60);
        g.addColorStop(0, '#fff6c8'); g.addColorStop(.35, '#ffb330'); g.addColorStop(.75, '#ff4a1c'); g.addColorStop(1, 'rgba(200,20,40,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(6, -2);
        ctx.bezierCurveTo(2, -36, -18, -72, -46, -92);
        for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(-52 + i * 5, -76 + i * 15, -40 + i * 6, -72 + i * 14);
        ctx.quadraticCurveTo(-24, -10, 6, -2); ctx.fill(); ctx.restore();
      };
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = .92 * FX.am;
      wing(1); wing(-1);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .5 * FX.am;
      wing(1); wing(-1);
      ctx.globalAlpha = FX.am;
      // Tail: three streaming plumes.
      for (let i = -1; i <= 1; i++) {
        const g = ctx.createLinearGradient(0, 0, -110, 0); g.addColorStop(0, '#ffd86a'); g.addColorStop(.5, 'rgba(255,90,30,.75)'); g.addColorStop(1, 'rgba(255,40,40,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 7 - Math.abs(i) * 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-14, 0);
        ctx.bezierCurveTo(-45, i * 14 + Math.sin(t * 7 + i) * 8, -75, i * 22 - Math.sin(t * 6 + i) * 10, -112, i * 30 + Math.sin(t * 5 + i) * 12); ctx.stroke();
      }
      // Body, head and beak.
      const b = ctx.createLinearGradient(-20, 0, 24, 0); b.addColorStop(0, '#ff5a1f'); b.addColorStop(.6, '#ffc23d'); b.addColorStop(1, '#fffbe0');
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = b; ctx.beginPath(); ctx.ellipse(0, 0, 22, 9, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(20, -5, 7, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.moveTo(26, -7); ctx.lineTo(36, -3); ctx.lineTo(26, -1); ctx.fill();
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#5a1200';
      ctx.beginPath(); ctx.arc(22, -6.5, 1.6, 0, TAU); ctx.fill();
      ctx.restore();
    },
    water(ctx, W, t) {
      ctx.globalCompositeOperation = 'lighter';
      stamp(ctx, glow('#38bdf8'), 0, 0, W * 4, .55);
      ctx.globalCompositeOperation = 'source-over';
      const r = W * .95;
      const g = ctx.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r);
      g.addColorStop(0, '#e9fbff'); g.addColorStop(.35, '#56c8f5'); g.addColorStop(.8, '#0c6fc2'); g.addColorStop(1, 'rgba(8,70,150,.85)');
      ctx.fillStyle = g; ctx.beginPath();
      for (let i = 0; i <= 28; i++) {
        const a = i / 28 * TAU, rr = r * (1 + Math.sin(a * 5 + t * 11) * .07 + Math.sin(a * 3 - t * 7) * .05);
        if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, r * (.45 + i * .17), t * (4 + i) + i, t * (4 + i) + i + 1.6); ctx.stroke(); }
      // Splash crown on the leading face.
      ctx.fillStyle = '#c9f3ff';
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * .32, l = r * (1.25 + .35 * Math.sin(t * 14 + i * 1.9));
        ctx.beginPath(); ctx.moveTo(Math.cos(a - .1) * r * .9, Math.sin(a - .1) * r * .9);
        ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); ctx.lineTo(Math.cos(a + .1) * r * .9, Math.sin(a + .1) * r * .9); ctx.fill();
      }
    },
    thunder(ctx, W, t) {
      ctx.globalCompositeOperation = 'lighter';
      stamp(ctx, glow('#facc15'), 0, 0, W * 4.4 * (1 + .15 * Math.sin(t * 40)), .7);
      stamp(ctx, hot('#fde047'), 0, 0, W * 1.8, 1);
      const seed = Math.floor(t * 24);
      for (let i = 0; i < 7; i++) {
        const a = hash(seed + i) * TAU, l = W * (1 + hash(seed * 3 + i) * 1.3);
        ctx.beginPath(); bolt(ctx, 0, 0, Math.cos(a) * l, Math.sin(a) * l, seed * 11 + i, l * .4, 5);
        ctx.globalAlpha = .4; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6; ctx.stroke();
        ctx.globalAlpha = 1; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
      }
    },
    frost(ctx, W, t) {
      ctx.globalCompositeOperation = 'lighter';
      stamp(ctx, glow('#67e8f9'), 0, 0, W * 4, .55);
      ctx.globalCompositeOperation = 'source-over';
      const s = W * 1.5;
      const facet = (pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)); ctx.closePath(); ctx.fill(); ctx.stroke(); };
      ctx.strokeStyle = 'rgba(235,253,255,.95)'; ctx.lineWidth = 1.2; ctx.lineJoin = 'round';
      // Side shards, then the lance point.
      facet([[-.2, -.2], [.2, -.75], [.25, -.1]], '#8fe6f7');
      facet([[-.2, .2], [.25, .72], [.25, .1]], '#6fd3ec');
      facet([[-.55, -.12], [-.35, -.55], [-.15, -.1]], '#b8f4ff');
      facet([[-.55, .12], [-.35, .5], [-.15, .1]], '#7dd8ef');
      facet([[-.6, 0], [0, -.3], [1, 0]], '#e9fdff');
      facet([[-.6, 0], [0, .3], [1, 0]], '#46b9db');
      ctx.globalCompositeOperation = 'lighter';
      const tw = .5 + .5 * Math.sin(t * 7);
      stamp(ctx, hot('#cffafe'), s * .85, -s * .02, W * (.8 + tw * .6), .9);
    },
    wind(ctx, W, t) {
      ctx.globalCompositeOperation = 'lighter';
      stamp(ctx, glow('#6ee7b7'), 0, 0, W * 3.6, .35);
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const r = W * (.35 + i * .2), a0 = -t * (9 - i) + i * 1.3;
        ctx.globalAlpha = .75 - i * .09; ctx.strokeStyle = i % 2 ? '#d1fae5' : '#34d399'; ctx.lineWidth = 3.2 - i * .35;
        ctx.beginPath(); ctx.ellipse(-i * W * .18, 0, r * .45, r, 0, a0, a0 + 4.2); ctx.stroke();
      }
    },
    plasma(ctx, W, t) {
      ctx.globalCompositeOperation = 'lighter';
      stamp(ctx, glow('#d946ef'), 0, 0, W * 4.2, .65);
      stamp(ctx, hot('#f0abfc'), 0, 0, W * 1.9, 1);
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 3; i++) {
        ctx.save(); ctx.rotate(i * Math.PI / 3 + t * 1.5);
        ctx.strokeStyle = i % 2 ? '#fae8ff' : '#e879f9'; ctx.globalAlpha = .85;
        ctx.beginPath(); ctx.ellipse(0, 0, W * 1.15, W * .38, 0, 0, TAU); ctx.stroke();
        const a = t * 6 + i * 2;
        stamp(ctx, hot('#f5d0fe'), Math.cos(a) * W * 1.15, Math.sin(a) * W * .38, W * .55, 1);
        ctx.restore();
      }
    },
    shadow(ctx, W, t) {
      ctx.globalCompositeOperation = 'source-over';
      const sm = SMOKE('#140a26');
      for (let i = 0; i < 6; i++) stamp(ctx, sm, Math.cos(t * 2 + i) * W * .4, Math.sin(t * 2.6 + i * 2) * W * .4, W * 2.4, .7);
      ctx.globalCompositeOperation = 'lighter';
      stamp(ctx, glow('#7c3aed'), 0, 0, W * 3.6, .4);
      // Reaching claws.
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        const sway = Math.sin(t * 5 + i) * .18;
        ctx.strokeStyle = 'rgba(167,139,250,.75)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(W * .2, i * W * .18);
        ctx.quadraticCurveTo(W * .9, i * W * .32 + sway * W, W * 1.4, i * W * .26 + sway * W * 1.5); ctx.stroke();
      }
      // Two violet eyes in the dark.
      stamp(ctx, hot('#c084fc'), W * .25, -W * .18, W * .55, 1);
      stamp(ctx, hot('#c084fc'), W * .25, W * .14, W * .55, 1);
    },
    venom(ctx, W, t) {
      ctx.globalCompositeOperation = 'lighter';
      stamp(ctx, glow('#84cc16'), 0, 0, W * 3.6, .5);
      ctx.globalCompositeOperation = 'source-over';
      const r = W * .9;
      const g = ctx.createRadialGradient(-r * .3, -r * .3, r * .1, 0, 0, r * 1.1);
      g.addColorStop(0, '#efffc2'); g.addColorStop(.35, '#a3e635'); g.addColorStop(.8, '#3f7a0c'); g.addColorStop(1, '#244a05');
      ctx.fillStyle = g; ctx.beginPath();
      for (let i = 0; i <= 30; i++) {
        const a = i / 30 * TAU, drip = Math.max(0, Math.sin(a)) * Math.pow(Math.abs(Math.sin(a * 4 + t)), 6) * .5;
        const rr = r * (1 + Math.sin(a * 4 + t * 5) * .08 + drip);
        if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-r * .35, -r * .4, r * .25, r * .13, -.5, 0, TAU); ctx.fill();
      // Skull mark of the poison.
      ctx.fillStyle = 'rgba(20,45,5,.8)';
      ctx.beginPath(); ctx.arc(r * .05, -r * .05, r * .3, 0, TAU); ctx.fill();
      ctx.fillRect(-r * .1, r * .15, r * .3, r * .16);
      ctx.fillStyle = '#d9f99d'; ctx.beginPath(); ctx.arc(-r * .06, -r * .08, r * .08, 0, TAU); ctx.arc(r * .16, -r * .08, r * .08, 0, TAU); ctx.fill();
    },
    solar(ctx, W, t) {
      ctx.globalCompositeOperation = 'lighter';
      stamp(ctx, glow('#f59e0b'), 0, 0, W * 6, .55);
      ctx.save(); ctx.rotate(t * .8);
      for (let i = 0; i < 12; i++) {
        ctx.rotate(TAU / 12);
        const l = W * (1.4 + .35 * Math.sin(t * 6 + i * 1.7));
        const g = ctx.createLinearGradient(0, 0, l, 0); g.addColorStop(0, 'rgba(255,245,200,.95)'); g.addColorStop(1, 'rgba(245,158,11,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(W * .5, -W * .12); ctx.lineTo(l, 0); ctx.lineTo(W * .5, W * .12); ctx.fill();
      }
      ctx.restore();
      stamp(ctx, hot('#fde68a'), 0, 0, W * 2.4, 1);
      // Anamorphic flare.
      ctx.save(); ctx.scale(4, .16); stamp(ctx, hot('#fff7d6'), 0, 0, W * 2.4, .75); ctx.restore();
    },
    megapower(ctx, W, t) {
      ctx.globalCompositeOperation = 'lighter';
      stamp(ctx, glow('#c084fc'), 0, 0, W * 6, .65);
      stamp(ctx, glow('#f472b6'), 0, 0, W * 3.6, .5);
      ctx.save(); ctx.rotate(t * 2.2);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(TAU / 8);
        const l = W * (i % 2 ? 1.5 : 2.3) * (1 + .12 * Math.sin(t * 14 + i));
        ctx.fillStyle = i % 2 ? 'rgba(244,114,182,.9)' : 'rgba(245,208,254,.95)';
        ctx.beginPath(); ctx.moveTo(0, -W * .2); ctx.lineTo(l, 0); ctx.lineTo(0, W * .2); ctx.fill();
      }
      ctx.restore();
      stamp(ctx, hot('#f5d0fe'), 0, 0, W * 2.2, 1);
      ctx.strokeStyle = '#fae8ff'; ctx.lineWidth = 2.5; ctx.globalAlpha = .8;
      const r = W * (1.6 + (t * 2 % 1) * 1.2);
      ctx.globalAlpha = 1 - (t * 2 % 1); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    },
    earth(ctx, W, t) {
      ctx.globalCompositeOperation = 'lighter';
      stamp(ctx, glow('#f97316'), 0, 0, W * 3.2, .45);
      ctx.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.rotate(t * 3.2); drawRock(ctx, W * 1.05, 3, true); ctx.restore();
      ctx.globalCompositeOperation = 'lighter';
      stamp(ctx, hot('#fb923c'), 0, 0, W * .9, .55);
    }
  };
  HEADS.default = HEADS.plasma;

  // ---- Element streams -----------------------------------------------------
  const STREAMS = {
    fire(ctx, o) {
      const { len, W, t } = o, f = FIRE();
      energyBody(ctx, len, W * .72, t, '#ff8a1f', '#c2410c', '#ffe9a8', 1.1, 1, .18);
      ctx.globalCompositeOperation = 'lighter';
      const n = budget(Math.ceil(len / W * 2.4));
      for (let i = 0; i < n; i++) {
        const u = (i / n + t * 1.5) % 1, x = u * len, tp = taper(x, len, W);
        const s = W * (1 + hash(i) * .9) * tp * (1 + u * .35);
        const y = Math.sin(i * 2.3 + t * 7) * W * .14 - u * W * .1;
        stamp(ctx, f, x, y, s, .8 * smooth(0, .08, u));
      }
      ctx.globalCompositeOperation = 'source-over';
      const sm = SMOKE('#2b1a12');
      for (let i = 0; i < budget(6); i++) {
        const u = (i / 6 + t * .7) % 1;
        stamp(ctx, sm, u * len, -W * (.55 + u * .5), W * (1 + u), .3 * Math.sin(u * Math.PI));
      }
      for (let i = rateCount(len * .09); i > 0; i--) {
        const q = onStream(o, len, Math.random(), (Math.random() - .5) * W * .6);
        emit({ k: 'ember', x: q.x, y: q.y, vx: o.dir * (40 + Math.random() * 120), vy: -60 - Math.random() * 140, g: -20, drag: 1.2, life: .5 + Math.random() * .6, size: 1.6 + Math.random() * 2.2, c: '#ff7a1a' });
      }
    },
    phoenix(ctx, o) {
      STREAMS.fire(ctx, o);
      for (let i = rateCount(14); i > 0; i--) {
        const q = onStream(o, o.len, .4 + Math.random() * .55, (Math.random() - .5) * o.W);
        emit({ k: 'feather', x: q.x, y: q.y, vx: -o.dir * (30 + Math.random() * 60), vy: (Math.random() - .5) * 60, drag: 1, life: .7, size: 8 + Math.random() * 7, rot: o.dir > 0 ? Math.PI : 0, vr: (Math.random() - .5) * 3 });
      }
    },
    water(ctx, o) {
      const { len, W, t } = o;
      ctx.globalCompositeOperation = 'lighter';
      for (let x = 0; x <= len; x += W * .8) stamp(ctx, glow('#0ea5e9'), x, 0, W * 3.2 * taper(x, len, W), .3);
      ctx.globalCompositeOperation = 'source-over';
      const cols = ['rgba(4,62,150,.97)', 'rgba(14,132,225,.95)', 'rgba(110,214,255,.92)'];
      const n = Math.max(8, Math.ceil(len / 10));
      for (let k = 0; k < 3; k++) {
        const amp = W * (.26 - k * .05), thick = W * (.62 - k * .15);
        const yc = (x) => Math.sin(x * .034 - t * (10 + k * 2) + k * 2.1) * amp * taper(x, len, W);
        ctx.fillStyle = cols[k]; ctx.beginPath();
        for (let i = 0; i <= n; i++) { const x = len * i / n; ctx[i ? 'lineTo' : 'moveTo'](x, yc(x) - thick * taper(x, len, W)); }
        for (let i = n; i >= 0; i--) { const x = len * i / n; ctx.lineTo(x, yc(x) + thick * taper(x, len, W)); }
        ctx.fill();
        if (k === 1) {
          ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.setLineDash([22, 16]); ctx.lineDashOffset = -t * 380;
          ctx.beginPath(); for (let i = 0; i <= n; i++) { const x = len * i / n; ctx[i ? 'lineTo' : 'moveTo'](x, yc(x) - thick * .55 * taper(x, len, W)); } ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      // White water churning down the middle of the jet.
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .55; ctx.fillStyle = 'rgba(200,245,255,.8)';
      bodyPath(ctx, len, W * .26, t * 1.4, 1.6, 1); ctx.fill();
      streaks(ctx, len, W, t, 'rgba(240,252,255,.95)', budget(16), 560, .8);
      for (let i = rateCount(len * .12); i > 0; i--) {
        const up = Math.random() < .5 ? -1 : 1, q = onStream(o, len, Math.random(), up * W * .4);
        emit({ k: 'drop', x: q.x, y: q.y, vx: o.dir * (60 + Math.random() * 160), vy: up * (40 + Math.random() * 120), g: 520, life: .55 + Math.random() * .3, size: 2 + Math.random() * 2.8, c: Math.random() < .5 ? '#7dd3fc' : '#0ea5e9' });
      }
    },
    thunder(ctx, o) {
      const { len, W, t } = o, seed = Math.floor(t * 22);
      ctx.globalCompositeOperation = 'lighter';
      for (let x = 0; x <= len; x += W) stamp(ctx, glow('#facc15'), x, 0, W * 2.8 * taper(x, len, W), .22 + .1 * hash(seed + x));
      const segs = Math.max(6, Math.round(len / 26));
      for (let b = 0; b < 3; b++) {
        ctx.beginPath(); bolt(ctx, 0, 0, len, 0, seed * 17 + b * 101, W * (1.1 - b * .25), segs);
        ctx.globalAlpha = b ? .25 : .3; ctx.strokeStyle = '#facc15'; ctx.lineWidth = b ? 8 : 16; ctx.stroke();
        ctx.globalAlpha = b ? .6 : 1; ctx.strokeStyle = '#fde047'; ctx.lineWidth = b ? 3 : 6; ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = b ? 1.2 : 2.4; ctx.stroke();
      }
      // Forks peeling off the main channel.
      for (let i = 0; i < 4; i++) {
        const x = len * (.2 + hash(seed + i * 3) * .7), up = hash(seed * 2 + i) < .5 ? -1 : 1, l = W * (1 + hash(i + seed) * 1.6);
        ctx.beginPath(); bolt(ctx, x, 0, x + l * .8, up * l, seed + i * 31, l * .4, 4);
        ctx.globalAlpha = .8; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2; ctx.stroke();
      }
      for (let i = rateCount(len * .06); i > 0; i--) {
        const q = onStream(o, len, Math.random(), 0), a = Math.random() * TAU, sp = 160 + Math.random() * 260;
        emit({ k: 'spark', x: q.x, y: q.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 300, drag: 2, life: .3 + Math.random() * .25, size: 1.6, c: '#fde047' });
      }
    },
    frost(ctx, o) {
      const { len, W, t } = o;
      energyBody(ctx, len, W * .82, t, '#67e8f9', '#0e7490', '#f0fdff', .4, 1, .22);
      // Ice crystals grow out of the beam as it passes.
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = 'rgba(236,254,255,.9)'; ctx.lineWidth = 1; ctx.lineJoin = 'round';
      const step = W * .75;
      for (let i = 0, x = W * .8; x < len - W * .3; i++, x += step) {
        const up = i % 2 ? -1 : 1, tp = taper(x, len, W), grow = smooth(0, W * 1.2, len - x);
        const l = W * (.55 + hash(i * 3.3) * .75) * tp * grow, b = W * .14 * tp, lean = (hash(i) - .6) * W * .5;
        if (l < 2) continue;
        const g = ctx.createLinearGradient(x, 0, x + lean, up * (W * .3 + l));
        g.addColorStop(0, '#2aa8cf'); g.addColorStop(.55, '#bdf5ff'); g.addColorStop(1, '#ffffff');
        ctx.fillStyle = g; ctx.beginPath();
        ctx.moveTo(x - b, up * W * .22); ctx.lineTo(x + lean, up * (W * .3 + l)); ctx.lineTo(x + b, up * W * .22); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
      const m = glow('#e0f7ff');
      for (let i = 0; i < budget(7); i++) { const u = (i / 7 + t * .4) % 1; stamp(ctx, m, u * len, Math.sin(i * 3 + t) * W * .4, W * 2.2, .16); }
      for (let i = rateCount(len * .05); i > 0; i--) {
        const q = onStream(o, len, Math.random(), (Math.random() - .5) * W);
        emit({ k: 'snow', x: q.x, y: q.y, vx: o.dir * (20 + Math.random() * 50), vy: 10 + Math.random() * 40, drag: .8, life: .9 + Math.random() * .6, size: 2.5 + Math.random() * 2.5, vr: (Math.random() - .5) * 4 });
      }
    },
    wind(ctx, o) {
      const { len, W, t } = o;
      ctx.globalCompositeOperation = 'lighter';
      for (let x = 0; x <= len; x += W) stamp(ctx, glow('#34d399'), x, 0, W * 2.6 * taper(x, len, W), .14);
      // The cyclone tube: rings spinning down the funnel and three helix strands.
      const n = budget(Math.ceil(len / (W * .42)));
      ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const u = (i / n + t * 1.1) % 1, x = u * len, tp = taper(x, len, W);
        ctx.globalAlpha = .55 * smooth(0, .06, u) * smooth(0, .06, 1 - u);
        ctx.strokeStyle = i % 3 ? 'rgba(209,250,229,.95)' : 'rgba(52,211,153,.95)'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(x, 0, W * .17 * tp, W * .62 * tp * (1 + .15 * Math.sin(t * 8 + i)), .25, t * 14 + i, t * 14 + i + 4.4); ctx.stroke();
      }
      const m = Math.max(8, Math.ceil(len / 8));
      for (let s = 0; s < 3; s++) {
        ctx.globalAlpha = .7; ctx.strokeStyle = s === 1 ? '#ecfdf5' : '#10b981'; ctx.lineWidth = s === 1 ? 2.5 : 2;
        ctx.beginPath();
        for (let i = 0; i <= m; i++) { const x = len * i / m; ctx[i ? 'lineTo' : 'moveTo'](x, Math.sin(x * .06 - t * 16 + s * 2.1) * W * .5 * taper(x, len, W)); }
        ctx.stroke();
      }
      streaks(ctx, len, W, t, 'rgba(240,255,248,.9)', budget(14), 700, 1.3);
      for (let i = rateCount(len * .025); i > 0; i--) {
        const q = onStream(o, len, Math.random(), (Math.random() - .5) * W);
        emit({ k: 'leaf', x: q.x, y: q.y, vx: o.dir * (120 + Math.random() * 160), vy: (Math.random() - .5) * 140, drag: .6, life: .8 + Math.random() * .5, size: 4 + Math.random() * 4, c: Math.random() < .5 ? '#65a30d' : '#a3e635', vr: (Math.random() - .5) * 10 });
      }
    },
    plasma(ctx, o) {
      const { len, W, t } = o;
      energyBody(ctx, len, W * .78, t, '#e879f9', '#86198f', '#fdf4ff', .9);
      const n = Math.max(8, Math.ceil(len / 7));
      ctx.globalCompositeOperation = 'lighter';
      for (let s = 0; s < 2; s++) {
        ctx.strokeStyle = s ? '#f5d0fe' : '#c026d3'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let i = 0; i <= n; i++) { const x = len * i / n; ctx[i ? 'lineTo' : 'moveTo'](x, Math.sin(x * .07 - t * 14 + s * Math.PI) * W * .62 * taper(x, len, W)); }
        ctx.stroke();
      }
      for (let i = 0; i < budget(5); i++) {
        const u = (i / 5 + t * .9) % 1, x = u * len;
        ctx.globalAlpha = .8 * Math.sin(u * Math.PI); ctx.strokeStyle = '#fae8ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, 0, W * .14, W * .7 * taper(x, len, W), 0, 0, TAU); ctx.stroke();
      }
      const seed = Math.floor(t * 20);
      for (let i = 0; i < 3; i++) {
        const x = len * hash(seed + i), up = i % 2 ? -1 : 1;
        ctx.beginPath(); bolt(ctx, x, up * W * .3, x + W * .9, up * W * .9, seed + i * 9, W * .4, 4);
        ctx.globalAlpha = .85; ctx.strokeStyle = '#f0abfc'; ctx.lineWidth = 1.6; ctx.stroke();
      }
    },
    shadow(ctx, o) {
      const { len, W, t } = o;
      ctx.globalCompositeOperation = 'source-over';
      const dark = SMOKE('#160b2b'), n = budget(Math.ceil(len / W * 2.6));
      for (let i = 0; i < n; i++) {
        const u = (i / n + t * .8) % 1, x = u * len, tp = taper(x, len, W);
        stamp(ctx, dark, x, Math.sin(i * 1.7 + t * 4) * W * .2, W * (1.6 + hash(i) * .8) * tp, .8);
      }
      ctx.globalCompositeOperation = 'lighter';
      const v = glow('#7c3aed');
      for (let x = 0; x <= len; x += W * .7) stamp(ctx, v, x, 0, W * 2.4 * taper(x, len, W), .22);
      ctx.strokeStyle = 'rgba(196,181,253,.9)'; ctx.lineWidth = 2;
      const m = Math.max(8, Math.ceil(len / 9));
      ctx.beginPath(); for (let i = 0; i <= m; i++) { const x = len * i / m; ctx[i ? 'lineTo' : 'moveTo'](x, Math.sin(x * .05 - t * 9) * W * .14); } ctx.stroke();
      // Tendrils writhing off the stream.
      ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round';
      for (let i = 0; i < budget(6); i++) {
        const x = len * (.12 + i * .14), up = i % 2 ? -1 : 1, w = Math.sin(t * 4 + i * 1.3);
        ctx.strokeStyle = 'rgba(40,18,70,.8)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x, up * W * .2);
        ctx.quadraticCurveTo(x + W * .4, up * W * (.9 + w * .3), x + W * (1 + w * .3), up * W * (1.1 + .4 * w)); ctx.stroke();
        ctx.strokeStyle = 'rgba(167,139,250,.45)'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      for (let i = rateCount(len * .04); i > 0; i--) {
        const q = onStream(o, len, Math.random(), (Math.random() - .5) * W * .8);
        emit({ k: 'smoke', x: q.x, y: q.y, vx: o.dir * 30, vy: -20 - Math.random() * 30, drag: .5, life: .9, size: W * .9, grow: 1.2, c: '#1a0d33', a: .55 });
      }
    },
    venom(ctx, o) {
      const { len, W, t } = o;
      energyBody(ctx, len, W * .85, t, '#84cc16', '#365314', '#ecfccb', 1.5, 1, .2);
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < budget(10); i++) {
        const u = (i / 10 + t * .85) % 1, x = u * len, r = W * (.1 + hash(i) * .12) * taper(x, len, W);
        const y = (hash(i * 4.4) - .5) * W * .4;
        ctx.globalAlpha = .9 * Math.sin(u * Math.PI); ctx.strokeStyle = '#ecfccb'; ctx.lineWidth = 1.5; ctx.fillStyle = 'rgba(163,230,53,.6)';
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
      const m = glow('#a3e635');
      for (let i = 0; i < budget(5); i++) { const u = (i / 5 + t * .5) % 1; stamp(ctx, m, u * len, -W * .5, W * 2, .12); }
      for (let i = rateCount(len * .07); i > 0; i--) {
        const q = onStream(o, len, Math.random(), W * .3);
        emit({ k: 'drop', x: q.x, y: q.y, vx: o.dir * (10 + Math.random() * 40), vy: 20 + Math.random() * 40, g: 640, life: .6, size: 2.2 + Math.random() * 2.2, c: '#65a30d', a: .95 });
      }
    },
    solar(ctx, o) {
      const { len, W, t } = o;
      energyBody(ctx, len, W * 1.05, t, '#fbbf24', '#b45309', '#ffffff', .35, 1, .34);
      streaks(ctx, len, W, t, 'rgba(255,250,220,.95)', budget(14), 640, .7);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < budget(4); i++) {
        const u = (i / 4 + t * .6) % 1, x = u * len;
        ctx.globalAlpha = .6 * Math.sin(u * Math.PI); ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(x, 0, W * .12, W * .8 * taper(x, len, W), 0, 0, TAU); ctx.stroke();
      }
      for (let i = rateCount(len * .04); i > 0; i--) {
        const q = onStream(o, len, Math.random(), (Math.random() - .5) * W * .5);
        emit({ k: 'ember', x: q.x, y: q.y, vx: o.dir * (80 + Math.random() * 120), vy: (Math.random() - .5) * 80, drag: 1.5, life: .4 + Math.random() * .3, size: 1.5 + Math.random() * 1.5, c: '#fbbf24', core: '#ffffff' });
      }
    },
    megapower(ctx, o) {
      const { len, W, t } = o;
      energyBody(ctx, len, W * 1.25, t, '#c084fc', '#6b21a8', '#ffffff', .7, 1, .32);
      ctx.globalCompositeOperation = 'lighter';
      // Pink outer sheath pulsing over the violet core.
      ctx.globalAlpha = .35; ctx.fillStyle = 'rgba(244,114,182,.7)'; bodyPath(ctx, len, W * 1.7, t * .7, 1.2, 1); ctx.fill();
      for (let i = 0; i < budget(6); i++) {
        const u = (i / 6 + t * 1.2) % 1, x = u * len;
        ctx.globalAlpha = .9 * Math.sin(u * Math.PI); ctx.strokeStyle = i % 2 ? '#f5d0fe' : '#f472b6'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(x, 0, W * .18, W * (.7 + u * .5) * taper(x, len, W), 0, 0, TAU); ctx.stroke();
      }
      const seed = Math.floor(t * 22), segs = Math.max(6, Math.round(len / 30));
      for (let s = -1; s <= 1; s += 2) {
        ctx.beginPath(); bolt(ctx, 0, s * W * .45, len, s * W * .5, seed * 7 + s, W * .6, segs);
        ctx.globalAlpha = .9; ctx.strokeStyle = '#fae8ff'; ctx.lineWidth = 1.8; ctx.stroke();
      }
      streaks(ctx, len, W, t, 'rgba(255,240,255,.95)', budget(12), 760, .8);
      for (let i = rateCount(len * .06); i > 0; i--) {
        const q = onStream(o, len, Math.random(), 0), a = Math.random() * TAU, sp = 120 + Math.random() * 200;
        emit({ k: 'spark', x: q.x, y: q.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 2.5, life: .35, size: 1.8, c: Math.random() < .5 ? '#f472b6' : '#c084fc' });
      }
    },
    earth(ctx, o) {
      const { len, W, t } = o;
      ctx.globalCompositeOperation = 'source-over';
      const dust = SMOKE('#6f5b43');
      for (let i = 0; i < budget(16); i++) { const u = (i / 16 + t * .7) % 1; stamp(ctx, dust, u * len, Math.sin(i * 1.3 + t * 2) * W * .35, W * (1.6 + u * 1.2), .75 * Math.sin(u * Math.PI)); }
      ctx.globalCompositeOperation = 'lighter';
      for (let x = 0; x <= len; x += W) stamp(ctx, glow('#f97316'), x, 0, W * 1.8 * taper(x, len, W), .1);
      ctx.globalCompositeOperation = 'source-over';
      const n = budget(Math.max(4, Math.ceil(len / (W * 1.1))));
      for (let i = 0; i < n; i++) {
        const u = (i / n + t * 1.05) % 1, x = u * len;
        const r = W * (.3 + hash(i) * .38) * taper(x, len, W);
        const y = Math.sin(i * 2.7) * W * .3 - Math.sin(u * Math.PI) * W * .15;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * (3 + hash(i) * 4) + i); ctx.globalAlpha = smooth(0, .05, u);
        drawRock(ctx, r, i, i % 3 === 0); ctx.restore();
      }
      for (let i = rateCount(len * .03); i > 0; i--) {
        const q = onStream(o, len, Math.random(), W * .2);
        emit({ k: 'rock', x: q.x, y: q.y, vx: o.dir * (60 + Math.random() * 80), vy: -40 - Math.random() * 60, g: 900, life: .7, size: 2 + Math.random() * 3.5, shape: (Math.random() * 8) | 0, vr: (Math.random() - .5) * 12 });
      }
    }
  };

  // Main power stream from the hand (sx) toward ex at height y. Draws the
  // element's body and its head at the leading edge.
  FX.stream = function (ctx, sx, ex, y, power, t) {
    if (!ctx || !power) return;
    const len = Math.abs(ex - sx);
    if (len < 4) return;
    const dir = ex >= sx ? 1 : -1, W = W0();
    const style = STREAMS[power.style] ? power.style : 'plasma';
    const o = { sx, y, dir, len, W, t, power };
    ctx.save();
    ctx.translate(sx, y); ctx.scale(dir, 1);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    STREAMS[style](ctx, o);
    ctx.globalAlpha = 1;
    ctx.translate(len, 0);
    (HEADS[style] || HEADS.default)(ctx, W * clamp(.55 + len / (W * 10), .55, 1), t);
    ctx.restore();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  };

  // The power gathering in the champion's fist before release (and kept in the
  // hand while the stream flows).
  FX.charge = function (ctx, x, y, power, t, charge, dir) {
    if (!ctx || !power) return;
    const g = clamp(charge, 0, 1), W = W0(), style = HEADS[power.style] ? power.style : 'default';
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 6) * 1.5); ctx.scale(dir || 1, 1);
    ctx.globalCompositeOperation = 'lighter';
    stamp(ctx, glow(power.color), 0, 0, W * (2 + 4 * g), .35 + .45 * g);
    // Energy pulled in from all round the fist.
    ctx.lineCap = 'round';
    for (let i = 0; i < budget(12); i++) {
      const u = ((t * (1.2 + g) + hash(i) ) % 1), a = hash(i * 7.7) * TAU + t * .6;
      const r0 = W * (3.4 - 2.6 * u) * (.8 + hash(i * 2) * .4), r1 = r0 + W * .5 * (1 - u);
      ctx.globalAlpha = (.25 + .6 * g) * Math.sin(u * Math.PI);
      ctx.strokeStyle = i % 2 ? power.core : power.color; ctx.lineWidth = 1.5 + g * 1.5;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    HEADS[style](ctx, W * (.32 + .55 * g), t);
    ctx.restore();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (g > .2) {
      for (let i = rateCount(10 + 30 * g); i > 0; i--) {
        const a = Math.random() * TAU, r = W * (2.6 + Math.random() * 1.6);
        emit({ k: 'glow', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.4, vy: -Math.sin(a) * r * 2.4, life: .38, size: 6 + 6 * g, c: power.color, a: .9 });
      }
    }
  };

  // The two forces meeting dead centre. `lead` is the power winning the push.
  FX.clash = function (ctx, cx, cy, lead, trail, radius, alpha, t, phase) {
    if (!ctx || radius < 2 || alpha < .02) return;
    const R = radius;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Floor bounce light.
    ctx.save(); ctx.translate(cx, FX.h * .86); ctx.scale(3.2, .35);
    stamp(ctx, glow(lead.color), 0, 0, R * 5, .35 * alpha); ctx.restore();
    stamp(ctx, glow(trail.color), cx, cy, R * 5.6, .45 * alpha);
    stamp(ctx, glow(lead.color), cx, cy, R * 4.6 * (1 + .08 * Math.sin(t * 23)), .55 * alpha);
    // Rotating star rays.
    ctx.save(); ctx.translate(cx, cy);
    const rays = budget(14);
    for (let i = 0; i < rays; i++) {
      const a = i / rays * TAU + t * (i % 2 ? .9 : -.6);
      const l = R * (1.6 + 1.3 * hash(i + Math.floor(t * 12))) * (i % 2 ? .8 : 1.25);
      const g = ctx.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l);
      const col = i % 2 ? trail.color : lead.color;
      g.addColorStop(0, rgba(lead.core || '#ffffff', .95)); g.addColorStop(.35, rgba(col, .8)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.globalAlpha = alpha;
      const w = R * .1;
      ctx.beginPath(); ctx.moveTo(Math.cos(a + Math.PI / 2) * w, Math.sin(a + Math.PI / 2) * w);
      ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); ctx.lineTo(Math.cos(a - Math.PI / 2) * w, Math.sin(a - Math.PI / 2) * w); ctx.fill();
    }
    // Pressure rings rolling out of the deadlock.
    for (let i = 0; i < 3; i++) {
      const u = (t * 1.6 + i / 3) % 1;
      ctx.globalAlpha = alpha * (1 - u) * .8; ctx.strokeStyle = i % 2 ? trail.color : lead.color; ctx.lineWidth = 4 * (1 - u) + 1;
      ctx.beginPath(); ctx.ellipse(0, 0, R * (.8 + u * 2.4) * .55, R * (.8 + u * 2.4), 0, 0, TAU); ctx.stroke();
    }
    // Anamorphic flare across the screen.
    ctx.save(); ctx.scale(6, .14); stamp(ctx, hot(lead.color), 0, 0, R * 3, .8 * alpha); ctx.restore();
    stamp(ctx, hot(lead.color), 0, 0, R * 1.5, alpha * .85);
    ctx.restore();
    ctx.restore();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (phase === 'CENTER_CLASH') {
      for (let i = rateCount(70 * alpha); i > 0; i--) {
        const a = Math.random() * TAU, sp = 220 + Math.random() * 420, pw = Math.random() < .5 ? lead : trail;
        emit({ k: 'spark', x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .7 - 60, g: 520, drag: 1.4, life: .35 + Math.random() * .35, size: 1.4 + Math.random() * 1.6, c: pw.color });
      }
      if (Math.random() < FX.dt * 6) emit({ k: 'bolt', x: cx, y: cy, rot: Math.random() * TAU, size: R * (1.8 + Math.random() * 1.6), life: .14, c: lead.color, seed: Math.random() * 1000 });
      if (Math.random() < FX.dt * 2.2) emit({ k: 'ring', x: cx, y: cy, size: R * .5, to: R * 3.2, life: .5, c: lead.color, lw: 5, a: .8 });
    }
  };

  // Element-specific explosion where a power lands on a fighter.
  FX.impact = function (x, y, power, big) {
    if (!power) return;
    const k = big ? 1.4 : 1, W = W0() * 1.45 * k, style = power.style, c = power.color;
    const n = (v) => budget(v * k * 1.3);
    // The element itself bursts on the body (fireball, water sphere, ice lance...).
    emit({ k: 'headburst', x, y, vx: 0, vy: 0, life: .6, size: W * .9, grow: 1.4, style: HEADS[style] ? style : 'default', seed: Math.random() * 9 });
    if (style === 'thunder' || style === 'megapower') {
      emit({ k: 'strike', x, y, vx: 0, vy: 0, life: .42, size: Math.max(260, y + 40), c: style === 'thunder' ? '#facc15' : '#e879f9', seed: Math.random() * 999 });
    }
    if (style === 'earth') {
      // Rock spikes erupt from the terrace under the victim.
      for (let i = 0; i < budget(14); i++) emit({ k: 'rock', x: x + (Math.random() - .5) * W * 3, y: FX.h * .86, vx: (Math.random() - .5) * 160, vy: -380 - Math.random() * 420, g: 1300, life: 1, size: 4 + Math.random() * 9, shape: (Math.random() * 8) | 0, vr: (Math.random() - .5) * 10, lava: Math.random() < .3 });
    }
    emit({ k: 'flash', x, y, vx: 0, vy: 0, life: .45, size: W * 4, grow: 1.6, c, a: 1 });
    emit({ k: 'flash', x, y, vx: 0, vy: 0, life: .2, size: W * 2.2, grow: 1, c: '#ffffff', a: 1 });
    emit({ k: 'ring', x, y, size: W * .4, to: W * 5.5, life: .55, c, lw: 7 });
    emit({ k: 'ring', x, y, size: W * .3, to: W * 3.4, life: .4, c: power.core || '#fff', lw: 4 });
    emit({ k: 'ring', x, y: FX.h * .86, size: W * .5, to: W * 6, life: .7, c, lw: 5, flat: .18, a: .8 });
    FX.flashA = Math.max(FX.flashA, big ? .38 : .26); FX.flashC = c;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const burst = (count, make) => { for (let i = 0; i < count; i++) { const a = Math.random() * TAU; make(a, Math.cos(a), Math.sin(a), i); } };
    switch (style) {
      case 'fire': case 'phoenix': case 'solar':
        burst(n(16), (a, cx, sy) => { const sp = rnd(120, 360); emit({ k: 'fire', x, y, vx: cx * sp, vy: sy * sp - 40, g: -60, drag: 3, life: rnd(.45, .8), size: W * rnd(1, 1.8), grow: .8 }); });
        burst(n(34), (a, cx, sy) => { const sp = rnd(150, 520); emit({ k: 'ember', x, y, vx: cx * sp, vy: sy * sp - 80, g: 260, drag: 1.2, life: rnd(.6, 1.2), size: rnd(1.5, 3.2), c: style === 'solar' ? '#fbbf24' : '#ff7a1a' }); });
        burst(n(7), (a, cx, sy) => emit({ k: 'smoke', x, y, vx: cx * 60, vy: sy * 40 - 60, drag: .8, life: 1.5, size: W * 1.4, grow: 1.5, c: '#2a1d18', a: .55 }));
        if (style === 'phoenix') burst(n(14), (a, cx, sy) => emit({ k: 'feather', x, y, vx: cx * rnd(100, 300), vy: sy * rnd(100, 300), drag: 1.5, life: 1, size: rnd(8, 14), rot: a, vr: rnd(-6, 6) }));
        break;
      case 'water':
        burst(n(50), (a, cx, sy) => { const sp = rnd(160, 520); emit({ k: 'drop', x, y, vx: cx * sp, vy: sy * sp - 160, g: 900, life: rnd(.6, 1.1), size: rnd(2.2, 5), c: Math.random() < .5 ? '#7dd3fc' : '#0ea5e9' }); });
        burst(n(6), (a, cx, sy) => emit({ k: 'glow', x, y, vx: cx * 80, vy: sy * 80, drag: 1, life: .8, size: W * 2, grow: 1, c: '#bae6fd', a: .4 }));
        burst(n(10), (a, cx, sy) => emit({ k: 'bubble', x, y, vx: cx * 90, vy: sy * 90 - 50, g: -40, drag: 1, life: 1.1, size: rnd(3, 7), c: '#e0f2fe' }));
        break;
      case 'thunder':
        burst(n(8), (a) => emit({ k: 'bolt', x, y, rot: a, size: W * rnd(2.5, 4.5), life: rnd(.18, .32), c: '#facc15', seed: Math.random() * 999 }));
        burst(n(40), (a, cx, sy) => { const sp = rnd(220, 640); emit({ k: 'spark', x, y, vx: cx * sp, vy: sy * sp, g: 500, drag: 1.6, life: rnd(.3, .7), size: rnd(1.4, 2.4), c: '#fde047' }); });
        break;
      case 'frost':
        burst(n(22), (a, cx, sy) => { const sp = rnd(160, 460); emit({ k: 'shard', x, y, vx: cx * sp, vy: sy * sp - 120, g: 800, drag: .5, life: rnd(.7, 1.2), size: rnd(5, 12), rot: a, vr: rnd(-9, 9) }); });
        burst(n(24), (a, cx, sy) => emit({ k: 'snow', x, y, vx: cx * rnd(60, 240), vy: sy * rnd(60, 240), drag: 1.4, life: rnd(1, 1.6), size: rnd(2.5, 5), vr: rnd(-4, 4) }));
        burst(n(6), (a, cx, sy) => emit({ k: 'glow', x, y, vx: cx * 50, vy: sy * 50, drag: 1, life: 1, size: W * 2.4, grow: 1, c: '#e0f7ff', a: .35 }));
        break;
      case 'wind':
        for (let i = 0; i < 3; i++) emit({ k: 'ring', x, y, size: W * .4, to: W * (3 + i * 1.4), life: .5 + i * .12, c: i % 2 ? '#d1fae5' : '#34d399', lw: 4, flat: .45 });
        burst(n(26), (a, cx, sy) => emit({ k: 'leaf', x, y, vx: cx * rnd(150, 420), vy: sy * rnd(150, 420) - 60, g: 200, drag: 1.2, life: rnd(.9, 1.4), size: rnd(4, 8), c: Math.random() < .5 ? '#65a30d' : '#a3e635', vr: rnd(-12, 12) }));
        burst(n(18), (a, cx, sy) => { const sp = rnd(300, 700); emit({ k: 'spark', x, y, vx: cx * sp, vy: sy * sp * .4, drag: 2, life: .35, size: 1.4, c: '#ecfdf5', len: 1.6 }); });
        break;
      case 'shadow':
        burst(n(14), (a, cx, sy) => emit({ k: 'smoke', x, y, vx: cx * rnd(60, 200), vy: sy * rnd(60, 200) - 30, drag: 1.4, life: rnd(1, 1.6), size: W * rnd(1, 1.6), grow: 1.4, c: '#150a2a', a: .75 }));
        burst(n(26), (a, cx, sy) => { const sp = rnd(160, 460); emit({ k: 'spark', x, y, vx: cx * sp, vy: sy * sp, drag: 2, life: .5, size: 1.6, c: '#a78bfa' }); });
        break;
      case 'venom':
        burst(n(40), (a, cx, sy) => { const sp = rnd(140, 440); emit({ k: 'drop', x, y, vx: cx * sp, vy: sy * sp - 140, g: 900, life: rnd(.6, 1.1), size: rnd(2.4, 5.5), c: Math.random() < .5 ? '#84cc16' : '#4d7c0f', a: .95 }); });
        burst(n(8), (a, cx, sy) => emit({ k: 'smoke', x, y, vx: cx * 60, vy: sy * 50 - 40, drag: .8, life: 1.4, size: W * 1.5, grow: 1.4, c: '#4d7c0f', a: .45 }));
        burst(n(10), (a, cx, sy) => emit({ k: 'bubble', x, y, vx: cx * 70, vy: sy * 70 - 40, g: -50, drag: 1, life: 1.2, size: rnd(3, 7), c: '#d9f99d' }));
        break;
      case 'earth':
        burst(n(24), (a, cx, sy) => { const sp = rnd(160, 520); emit({ k: 'rock', x, y, vx: cx * sp, vy: sy * sp - 220, g: 1100, life: rnd(.8, 1.3), size: rnd(3.5, 10), shape: (Math.random() * 8) | 0, vr: rnd(-12, 12), lava: Math.random() < .25 }); });
        burst(n(10), (a, cx, sy) => emit({ k: 'smoke', x, y, vx: cx * 110, vy: sy * 60 - 40, drag: 1.2, life: 1.6, size: W * 1.6, grow: 1.5, c: '#8a7558', a: .6 }));
        break;
      default: // plasma, megapower
        burst(n(3), (a, cx, sy, i) => emit({ k: 'ring', x, y, size: W * .3, to: W * (2.6 + i * 1.6), life: .5 + i * .1, c: i % 2 ? power.core || '#fff' : c, lw: 5 }));
        burst(n(46), (a, cx, sy) => { const sp = rnd(220, 640); emit({ k: 'spark', x, y, vx: cx * sp, vy: sy * sp, g: 300, drag: 1.8, life: rnd(.35, .7), size: rnd(1.4, 2.6), c: Math.random() < .5 ? c : '#f5d0fe' }); });
        burst(n(8), (a, cx, sy) => emit({ k: 'glow', x, y, vx: cx * 120, vy: sy * 120, drag: 2, life: .7, size: W * 1.6, grow: 1, c, a: .6 }));
        if (style === 'megapower') burst(n(6), (a) => emit({ k: 'bolt', x, y, rot: a, size: W * rnd(2.5, 4), life: .25, c: '#f0abfc', seed: Math.random() * 999 }));
    }
  };

  // Particles and the screen flash, drawn last over everything else.
  FX.finish = function (ctx) {
    if (!ctx) return;
    drawParts(ctx);
    if (FX.flashA > .01) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = FX.flashA;
      ctx.fillStyle = FX.flashC; ctx.fillRect(0, 0, FX.canvas.width, FX.canvas.height);
      ctx.restore();
      FX.flashA *= Math.exp(-FX.dt * 9);
    }
    if (FX.parts.length || FX.flashA > .01) FX.tail = 2; else if (FX.tail > 0) FX.tail--;
  };

  window.ArenaFX = FX;
})();
