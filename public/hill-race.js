/* Hill Race: a 2D side-view race for 2–6 players.
   Every 100 m stands a stack of three "?" boxes. The player whose turn it is
   taps one. Every stack holds exactly one BOOST (+2 stops) or FUEL (+1 stop), never
   both, plus two of: HIT (back 1 stop), BOMB (another player goes back 1 stop) and
   SHOCK (2 shocks and that player misses 1 turn). A BOMB or a SHOCK can be thrown
   now or saved in the bag and thrown on a later turn instead of opening a box.
   Whoever throws one moves forward 50 m and gets the boxes again next turn. What every player finds in the boxes is planned
   for that player when the race starts; it never changes with who is ahead. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const cv = $('#cv'), ctx = cv.getContext('2d');
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  const NAVY = '#1b2547';
  const FONT = '"Baloo 2", "Segoe UI", system-ui, sans-serif';

  const COLORS = [
    { c: '#2f80e6', d: '#1957b8', l: '#5fa8ff' },
    { c: '#e53a3a', d: '#ab1f24', l: '#ff6f69' },
    { c: '#2db34e', d: '#1b8237', l: '#63d97c' },
    { c: '#f68b1f', d: '#c2620b', l: '#ffb653' },
    { c: '#8a52e6', d: '#5f32b3', l: '#b388ff' },
    { c: '#14a9a3', d: '#0c7b77', l: '#47d3cb' },
  ];
  const LOOKS = ['boy', 'girl', 'patka'];
  const ITEMS = {
    boost: { label: 'BOOST +2', color: '#1e88e5', dark: '#1561a8', steps: 2 },
    fuel: { label: 'FUEL +1', color: '#22a855', dark: '#177a3a', steps: 1 },
    hit: { label: 'HIT −1', color: '#e5393a', dark: '#a91f22', steps: -1 },
    bomb: { label: 'BOMB!', color: '#ff6a00', dark: '#b84a00', steps: 0, other: true },
    shock: { label: 'SHOCK!', color: '#8a52e6', dark: '#5f32b3', steps: 0, other: true },
  };
  // every box: 45 % FUEL, 20 % BOOST, 35 % a power (hit back, bomb or shock)
  const REST = ['hit', 'bomb', 'shock'];
  const pickItem = () => { const r = Math.random(); return r < 0.45 ? 'fuel' : r < 0.65 ? 'boost' : REST[Math.floor(Math.random() * 3)]; };
  const planSet = () => [pickItem(), pickItem(), pickItem()];

  /* ── the road ─────────────────────────────────────────────────── */
  const N = 10;               // stops: 0 m … 1000 m
  const GAP = 2700;           // world units between stops: a proper run
  const PARK = 640;           // a car waits this far before the boxes
  const QGAP = 215;           // cars waiting at the same stop line up
  const R = 36, WB = 78;      // wheel radius, half wheelbase
  const BOX = 104;
  const stationX = (i) => 600 + i * GAP;
  const sm = (t) => t * t * (3 - 2 * t);
  const raw = (x) => 60 * Math.sin(x / 330) + 28 * Math.sin(x / 150 + 2) + 40 * Math.sin(x / 620 + 1) + 110 * Math.sin(x / 1400 + 0.5);
  // hills between the stops, level ground where the cars wait and the boxes stand
  function height(x) {
    const c0 = stationX(0) - 300, cN = stationX(N) - 300;
    let c, f;
    if (x <= c0) { c = c0; f = 1; } else if (x >= cN) { c = cN; f = 1; } else {
      c = c0 + Math.round((x - c0) / GAP) * GAP;
      const d = Math.abs(x - c);
      f = d < 520 ? 1 : d > 860 ? 0 : sm(1 - (d - 520) / 340);
    }
    return raw(x) * (1 - f) + raw(c) * f;
  }
  const Y = (x) => -height(x);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const hash = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  /* ── saved setup ──────────────────────────────────────────────── */
  const SAVE = 'gp-hill-race-v1';
  const setup = { count: 2, players: [] };
  try { Object.assign(setup, JSON.parse(localStorage.getItem(SAVE)) || {}); } catch (e) { /* none yet */ }
  for (let i = 0; i < 6; i++) {
    setup.players[i] = Object.assign({ name: 'Player ' + (i + 1), look: LOOKS[i % 3] }, setup.players[i] || {});
  }
  setup.count = Math.max(2, Math.min(6, setup.count | 0 || 2));
  const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(setup)); } catch (e) { /* private mode */ } };

  /* ── size ─────────────────────────────────────────────────────── */
  let W = 1, H = 1, S = 1, VW = 1, VH = 1, G = 500, K = 1;
  const layers = {};
  const sprites = { cars: [], wheel: null };
  function resize() {
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    S = Math.min(H / 720, W / 1000);
    VW = W / S; VH = H / S; K = S * DPR;
    G = VH * (W < H ? 0.62 : 0.72);
    buildLayers();
    buildSprites();
  }

  /* ── drawing helpers ──────────────────────────────────────────── */
  function makeCanvas(wu, hu, draw) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(wu * K)); c.height = Math.max(1, Math.ceil(hu * K));
    const g = c.getContext('2d'); g.scale(K, K); draw(g);
    c.wu = wu; c.hu = hu;
    return c;
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  const blob = (g, list) => { g.beginPath(); list.forEach(([x, y, r]) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); }); };

  /* ── background strips (made once per size, tiled while moving) ─ */
  const MTN_W = 2400, HILL_W = 2600, MEAD_W = 2000;
  function buildLayers() {
    const per = (P) => (x, k, ph) => Math.sin(2 * Math.PI * k * x / P + ph);
    // three soft grass hills, far to near: no trees, no clouds, only smooth grass
    const hills = (Wd, Hd, top, c0, c1, rim) => makeCanvas(Wd, Hd, (g) => {
      g.beginPath(); g.moveTo(0, Hd);
      for (let x = 0; x <= Wd; x += 4) g.lineTo(x, top(x));
      g.lineTo(Wd, Hd); g.closePath();
      const gr = g.createLinearGradient(0, 30, 0, Hd); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
      g.fillStyle = gr; g.fill();
      g.beginPath(); for (let x = 0; x <= Wd; x += 4) x ? g.lineTo(x, top(x) + 1.5) : g.moveTo(x, top(x) + 1.5);
      g.lineWidth = 3; g.strokeStyle = rim; g.stroke();
    });
    const fm = per(MTN_W), fh = per(HILL_W), fd = per(MEAD_W);
    // soft light-blue mountains far away, a flat grass field in front of them
    layers.mtn = hills(MTN_W, 200, (x) => 100 - 40 * fm(x, 3, 0.4) - 18 * fm(x, 7, 1.3), '#b3daf6', '#cbe7fa', 'rgba(255,255,255,.35)');
    layers.hill = hills(HILL_W, 200, (x) => 130 - 34 * fh(x, 4, 0.5) - 14 * fh(x, 9, 2.2), '#7fbbe8', '#a3d0f2', 'rgba(255,255,255,.35)');
  }
  function tile(img, TW, off, y) {
    const o = ((off % TW) + TW) % TW;
    for (let x = -o; x < VW; x += TW) {
      const xs = Math.round(x * K) / K;
      ctx.drawImage(img, xs, y, TW + 1 / K, img.hu);
    }
  }

  /* ── people: avatar faces and the drivers ─────────────────────── */
  const SKIN = '#f6c39a', SKIN_D = '#e9a77a';
  const HAIR = { boy: '#5b3317', girl: '#3e2312', patka: '#3e2312' };
  function drawFace(g, look, col) {
    // front view, head centre at 0,0, radius 30
    if (look === 'girl') { // long hair behind the head
      g.fillStyle = HAIR.girl; g.beginPath(); g.moveTo(-36, -6); g.quadraticCurveTo(-42, 34, -26, 46); g.lineTo(26, 46); g.quadraticCurveTo(42, 34, 36, -6); g.closePath(); g.fill();
      g.lineWidth = 3; g.strokeStyle = NAVY; g.stroke();
    }
    g.lineWidth = 3; g.strokeStyle = NAVY;
    g.fillStyle = SKIN; g.beginPath(); g.arc(-30, 4, 7, 0, Math.PI * 2); g.arc(30, 4, 7, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(0, 2, 30, 32, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    if (look === 'boy') {
      g.fillStyle = HAIR.boy; g.beginPath();
      g.moveTo(-31, 4); g.bezierCurveTo(-36, -30, -10, -40, 6, -36); g.bezierCurveTo(26, -34, 36, -20, 31, 2);
      g.quadraticCurveTo(26, -12, 18, -14); g.quadraticCurveTo(6, -6, -8, -14); g.quadraticCurveTo(-18, -6, -24, -10); g.quadraticCurveTo(-28, -4, -31, 4);
      g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-4, -32); g.quadraticCurveTo(10, -26, 12, -16); g.strokeStyle = '#7a4a26'; g.lineWidth = 2.5; g.stroke();
    } else if (look === 'girl') {
      g.fillStyle = HAIR.girl; g.beginPath();
      g.moveTo(-31, 6); g.bezierCurveTo(-36, -30, -8, -40, 4, -36); g.bezierCurveTo(28, -34, 36, -16, 31, 6);
      g.quadraticCurveTo(20, -14, 2, -16); g.quadraticCurveTo(-16, -14, -31, 6); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = col.l; g.beginPath(); g.ellipse(22, -22, 8, 5, -0.6, 0, Math.PI * 2); g.fill(); g.strokeStyle = NAVY; g.lineWidth = 2; g.stroke();
    } else { // patka: a cloth over the hair with a knot on top
      g.fillStyle = col.d; g.beginPath(); g.arc(0, -38, 11, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-31, 2); g.bezierCurveTo(-34, -34, 34, -34, 31, 2); g.quadraticCurveTo(0, -18, -31, 2); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = col.l; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-20, -14); g.quadraticCurveTo(0, -26, 20, -14); g.stroke();
      g.beginPath(); g.moveTo(-14, -24); g.quadraticCurveTo(0, -32, 14, -24); g.stroke();
    }
    // eyes, brows, smile, cheeks
    g.fillStyle = NAVY;
    g.beginPath(); g.ellipse(-11, 4, 4.2, 6, 0, 0, Math.PI * 2); g.ellipse(11, 4, 4.2, 6, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-9.6, 1.6, 1.6, 0, Math.PI * 2); g.arc(12.4, 1.6, 1.6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = HAIR[look]; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-17, -7); g.quadraticCurveTo(-11, -11, -5, -8); g.moveTo(5, -8); g.quadraticCurveTo(11, -11, 17, -7); g.stroke();
    g.fillStyle = 'rgba(255,120,120,.35)'; g.beginPath(); g.ellipse(-19, 14, 6, 4, 0, 0, Math.PI * 2); g.ellipse(19, 14, 6, 4, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = NAVY; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-9, 17); g.quadraticCurveTo(0, 25, 9, 17); g.stroke();
    g.fillStyle = SKIN_D; g.beginPath(); g.ellipse(0, 10, 3, 2.4, 0, 0, Math.PI * 2); g.fill();
  }
  function avatarURL(i, look) {
    const col = COLORS[i], c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); g.scale(128 / 100, 128 / 100);
    const bg = g.createLinearGradient(0, 0, 0, 100); bg.addColorStop(0, '#d9efff'); bg.addColorStop(1, '#a9d8fb');
    g.fillStyle = bg; g.fillRect(0, 0, 100, 100);
    // hoodie shoulders
    g.fillStyle = col.c; g.strokeStyle = NAVY; g.lineWidth = 3;
    g.beginPath(); g.moveTo(14, 104); g.quadraticCurveTo(16, 78, 50, 76); g.quadraticCurveTo(84, 78, 86, 104); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = col.d; g.beginPath(); g.moveTo(36, 79); g.quadraticCurveTo(50, 92, 64, 79); g.closePath(); g.fill();
    g.fillStyle = SKIN; g.fillRect(44, 66, 12, 13);
    g.save(); g.translate(50, 46); g.scale(0.92, 0.92); drawFace(g, look, col); g.restore();
    return c.toDataURL();
  }
  // the driver, side view, facing right; local frame of the car
  function drawDriver(g, look, col) {
    // torso in a hoodie
    g.lineWidth = 3; g.strokeStyle = NAVY; g.lineJoin = 'round';
    g.fillStyle = col.c;
    g.beginPath(); g.moveTo(-66, -40); g.lineTo(-64, -82); g.quadraticCurveTo(-60, -96, -44, -98); g.quadraticCurveTo(-24, -96, -18, -80); g.lineTo(-12, -40); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = col.d; g.beginPath(); g.moveTo(-60, -92); g.quadraticCurveTo(-66, -104, -54, -106); g.lineTo(-46, -96); g.closePath(); g.fill();
    // head
    const hx = -40, hy = -122;
    g.fillStyle = SKIN; g.beginPath(); g.rect(hx - 6, hy + 14, 12, 12); g.fill();
    if (look === 'girl') {
      g.fillStyle = HAIR.girl; g.beginPath(); g.moveTo(hx - 20, hy - 10); g.quadraticCurveTo(hx - 34, hy + 18, hx - 26, hy + 34); g.lineTo(hx - 8, hy + 22); g.closePath(); g.fill(); g.stroke();
    }
    g.fillStyle = SKIN; g.beginPath(); g.arc(hx, hy, 24, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(hx + 22, hy - 2); g.quadraticCurveTo(hx + 30, hy + 4, hx + 23, hy + 8); g.fill(); g.stroke(); // nose
    if (look === 'boy') {
      g.fillStyle = HAIR.boy; g.beginPath();
      g.moveTo(hx - 24, hy + 6); g.bezierCurveTo(hx - 30, hy - 26, hx - 4, hy - 34, hx + 14, hy - 26);
      g.quadraticCurveTo(hx + 28, hy - 22, hx + 26, hy - 10); g.quadraticCurveTo(hx + 14, hy - 16, hx + 4, hy - 10);
      g.quadraticCurveTo(hx - 6, hy - 6, hx - 10, hy + 6); g.closePath(); g.fill(); g.stroke();
    } else if (look === 'girl') {
      g.fillStyle = HAIR.girl; g.beginPath();
      g.moveTo(hx - 24, hy + 8); g.bezierCurveTo(hx - 30, hy - 26, hx, hy - 34, hx + 18, hy - 24);
      g.quadraticCurveTo(hx + 26, hy - 16, hx + 24, hy - 8); g.quadraticCurveTo(hx + 8, hy - 14, hx - 8, hy - 4); g.lineTo(hx - 12, hy + 10); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = col.l; g.beginPath(); g.ellipse(hx - 4, hy - 22, 7, 4, -0.5, 0, Math.PI * 2); g.fill(); g.lineWidth = 2; g.stroke(); g.lineWidth = 3;
    } else {
      g.fillStyle = col.d; g.beginPath(); g.arc(hx - 2, hy - 28, 9, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(hx - 25, hy + 4); g.bezierCurveTo(hx - 28, hy - 30, hx + 16, hy - 34, hx + 22, hy - 12); g.quadraticCurveTo(hx + 4, hy - 16, hx - 10, hy + 4); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = col.l; g.lineWidth = 2.2; g.beginPath(); g.moveTo(hx - 16, hy - 14); g.quadraticCurveTo(hx, hy - 24, hx + 16, hy - 14); g.stroke(); g.strokeStyle = NAVY; g.lineWidth = 3;
    }
    g.fillStyle = SKIN; g.beginPath(); g.ellipse(hx - 6, hy + 2, 5, 7, 0, 0, Math.PI * 2); g.fill(); g.stroke(); // ear
    g.fillStyle = NAVY; g.beginPath(); g.ellipse(hx + 12, hy - 2, 3.2, 4.6, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(hx + 13, hy - 3.5, 1.3, 0, Math.PI * 2); g.fill();
    g.strokeStyle = NAVY; g.lineWidth = 2.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(hx + 8, hy + 12); g.quadraticCurveTo(hx + 15, hy + 15, hx + 20, hy + 10); g.stroke();
    g.fillStyle = 'rgba(255,120,120,.4)'; g.beginPath(); g.ellipse(hx + 6, hy + 8, 5, 3.4, 0, 0, Math.PI * 2); g.fill();
  }

  /* ── the cars ─────────────────────────────────────────────────── */
  const CAR_X0 = -150, CAR_Y0 = -170, CAR_W = 300, CAR_H = 205;
  function bodyPath(g) {
    g.beginPath();
    g.moveTo(-116, 4);
    g.lineTo(-120, -44); g.quadraticCurveTo(-120, -56, -108, -56);
    g.lineTo(-44, -56); g.lineTo(-34, -42); g.lineTo(24, -42); g.lineTo(36, -54);
    g.lineTo(104, -50); g.quadraticCurveTo(124, -48, 126, -30); g.lineTo(126, -6); g.quadraticCurveTo(126, 4, 118, 4);
    g.arc(WB, 2, 45, 0, Math.PI, true);
    g.lineTo(-WB + 45, 4);
    g.arc(-WB, 2, 45, 0, Math.PI, true);
    g.closePath();
  }
  function drawCarBody(g, col, look, driver) {
    g.lineJoin = 'round'; g.lineCap = 'round';
    // roll bar and seat behind the driver
    g.strokeStyle = NAVY; g.lineWidth = 11;
    g.beginPath(); g.moveTo(-96, -54); g.lineTo(-92, -100); g.quadraticCurveTo(-90, -110, -78, -110); g.lineTo(-70, -110); g.lineTo(-66, -54); g.stroke();
    g.strokeStyle = '#4a5266'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#3a3f4f'; rr(g, -82, -92, 18, 46, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = NAVY; g.stroke();
    if (driver) drawDriver(g, look, col);
    // body
    const grad = g.createLinearGradient(0, -56, 0, 6); grad.addColorStop(0, col.l); grad.addColorStop(0.45, col.c); grad.addColorStop(1, col.d);
    bodyPath(g); g.fillStyle = grad; g.fill();
    g.save(); bodyPath(g); g.clip();
    g.fillStyle = col.d; g.fillRect(-130, -10, 260, 20);
    // white flame decal
    g.beginPath(); g.moveTo(34, -28);
    g.bezierCurveTo(14, -44, -16, -40, -36, -46); g.bezierCurveTo(-24, -36, -30, -34, -58, -38);
    g.bezierCurveTo(-36, -28, -42, -24, -70, -22); g.bezierCurveTo(-40, -16, -18, -10, 34, -18); g.quadraticCurveTo(42, -23, 34, -28);
    g.fillStyle = '#f3f8ff'; g.fill();
    g.beginPath(); g.moveTo(26, -26); g.bezierCurveTo(10, -34, -8, -32, -22, -34); g.bezierCurveTo(-12, -28, -16, -26, -36, -26); g.bezierCurveTo(-14, -20, 0, -18, 26, -21); g.closePath();
    g.fillStyle = col.l; g.globalAlpha = 0.55; g.fill(); g.globalAlpha = 1;
    // shine along the top
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-130, -55, 260, 5);
    g.restore();
    bodyPath(g); g.lineWidth = 4.5; g.strokeStyle = NAVY; g.stroke();
    // dark fender flares
    g.lineWidth = 10; g.strokeStyle = '#272c3a';
    g.beginPath(); g.arc(WB, 2, 47, Math.PI + 0.12, -0.12); g.stroke();
    g.beginPath(); g.arc(-WB, 2, 47, Math.PI + 0.12, -0.12); g.stroke();
    // bumpers, lights, grille
    g.lineWidth = 3; g.strokeStyle = NAVY;
    g.fillStyle = '#2b3140'; rr(g, 112, -16, 24, 16, 6); g.fill(); g.stroke();
    rr(g, -130, -18, 18, 16, 6); g.fill(); g.stroke();
    g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(116, -36, 7.5, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#ff5a4f'; rr(g, -124, -48, 8, 14, 3); g.fill(); g.stroke();
    g.strokeStyle = '#2b3140'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(40, -46); g.lineTo(98, -43); g.stroke();
    // exhaust pipe
    g.fillStyle = '#8b93a1'; rr(g, -140, -10, 18, 8, 3); g.fill(); g.lineWidth = 2.5; g.strokeStyle = NAVY; g.stroke();
    if (driver) {
      // steering wheel and the arm on it
      g.strokeStyle = NAVY; g.lineWidth = 4; g.beginPath(); g.moveTo(24, -46); g.lineTo(10, -74); g.stroke();
      g.lineWidth = 5.5; g.strokeStyle = '#2b3140'; g.beginPath(); g.ellipse(8, -78, 5, 15, -0.45, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 17; g.strokeStyle = NAVY; g.beginPath(); g.moveTo(-40, -86); g.quadraticCurveTo(-16, -70, 4, -80); g.stroke();
      g.lineWidth = 11; g.strokeStyle = col.c; g.stroke();
      g.fillStyle = SKIN; g.beginPath(); g.arc(6, -80, 7, 0, Math.PI * 2); g.fill(); g.lineWidth = 2.5; g.strokeStyle = NAVY; g.stroke();
    }
    // windshield
    g.beginPath(); g.moveTo(36, -54); g.lineTo(16, -108); g.lineTo(27, -110); g.lineTo(46, -55); g.closePath();
    g.fillStyle = 'rgba(200,236,255,.85)'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = NAVY; g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(16, -108); g.lineTo(27, -110); g.stroke();
  }
  function drawWheel(g) {
    g.lineWidth = 3; g.strokeStyle = NAVY;
    g.fillStyle = '#262a33'; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#3d4351';
    for (let k = 0; k < 14; k++) { g.save(); g.rotate(k * Math.PI * 2 / 14); rr(g, -4, -R + 1, 8, 7, 2); g.fill(); g.restore(); }
    g.fillStyle = '#cfd5de'; g.beginPath(); g.arc(0, 0, 19, 0, Math.PI * 2); g.fill(); g.lineWidth = 2.5; g.stroke();
    g.fillStyle = '#9aa3b0'; g.beginPath(); g.arc(0, 0, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5d6573'; g.beginPath(); g.arc(0, 0, 4.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#6f7887';
    for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5; g.beginPath(); g.arc(Math.cos(a) * 14.5, Math.sin(a) * 14.5, 2.4, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, R - 9, Math.PI * 1.05, Math.PI * 1.45); g.stroke();
  }
  function buildSprites() {
    sprites.wheel = makeCanvas(2 * R + 8, 2 * R + 8, (g) => { g.translate(R + 4, R + 4); drawWheel(g); });
    sprites.cars = players.map((p) => makeCanvas(CAR_W, CAR_H, (g) => { g.translate(-CAR_X0, -CAR_Y0); drawCarBody(g, COLORS[p.i], p.look, true); }));
  }
  function iconURL(i) {
    const c = document.createElement('canvas'); c.width = 116; c.height = 68;
    const g = c.getContext('2d'); g.scale(0.36, 0.36); g.translate(160, 140);
    drawCarBody(g, COLORS[i], 'boy', false);
    [-WB, WB].forEach((x) => { g.save(); g.translate(x, 0); drawWheel(g); g.restore(); });
    return c.toDataURL();
  }

  /* ── game state ───────────────────────────────────────────────── */
  let players = [];
  let cur = 0, phase = 'idle', focus = null, running = false, arriveN = 0;
  let camX = 0, camY = -500, shake = 0, clock = 0;
  let boxes = null, pickResolve = null, hover = -1;
  const parts = [], pops = [], flyers = [];
  let bomb = null, bolt = null, party = 0;

  function mkCar(x) {
    return { x, tx: x, v: 0, vmax: 640, acc: 900, pitch: 0, pv: 0, spin: 0, sv: 0, hop: 0, hv: 0, wr: 0, susp: 0, suv: 0, lastV: 0, lastSlope: 0, boost: 0, dustT: 0, zap: 0 };
  }
  function makePlayers() {
    players = Array.from({ length: setup.count }, (_, i) => ({
      i, name: (setup.players[i].name || '').trim() || 'Player ' + (i + 1), look: setup.players[i].look,
      step: 0, arrive: i, car: mkCar(0), turns: 0, shocks: 0, skip: 0, bag: { bomb: 0, shock: 0 },
      // what this player will find in the boxes, visit by visit: decided now, never changed later
      plan: Array.from({ length: 80 }, planSet),
    }));
    arriveN = players.length;
    layout(true);
    buildSprites();
  }
  // where every car should stand: cars at the same stop queue up, the one whose turn it is in front
  function layout(snap) {
    const by = {};
    players.forEach((p) => (by[p.step] = by[p.step] || []).push(p));
    Object.values(by).forEach((list) => {
      list.sort((a, b) => (b === players[cur] && phase !== 'over') - (a === players[cur] && phase !== 'over') || a.arrive - b.arrive);
      list.forEach((p, q) => {
        p.car.tx = p.step >= N ? stationX(N) + 640 - q * QGAP : stationX(p.step) - PARK - q * QGAP;
        if (snap) { p.car.x = p.car.tx; p.car.v = 0; }
      });
    });
  }

  /* ── physics ──────────────────────────────────────────────────── */
  const slopeAt = (x) => (Y(x + 6) - Y(x - 6)) / 12;
  function updCar(c, dt) {
    const d = c.tx - c.x;
    const want = Math.sign(d) * Math.min(c.vmax, Math.sqrt(2 * c.acc * Math.abs(d)));
    const lim = c.acc * dt * (Math.abs(c.v) > c.vmax + 1 ? 1.6 : 1);
    c.v += Math.max(-lim, Math.min(lim, want - c.v));
    c.x += c.v * dt;
    if (Math.abs(c.tx - c.x) < 0.8 && Math.abs(c.v) < 12) { c.x = c.tx; c.v = 0; }
    const a = (c.v - c.lastV) / Math.max(dt, 1e-3); c.lastV = c.v;
    const pt = Math.max(-0.17, Math.min(0.1, -a * 0.00008)) - (c.boost > 0 ? 0.14 : 0);
    c.pv += ((pt - c.pitch) * 80 - c.pv * 11) * dt; c.pitch += c.pv * dt;
    c.hv -= 2600 * dt; c.hop += c.hv * dt;
    if (c.hop <= 0) { if (c.hv < -380) { c.hv = -c.hv * 0.32; dust(c, 6, 1.4); } else { c.hv = 0; } c.hop = 0; }
    c.sv += (-c.spin * 50 - c.sv * 8) * dt; c.spin += c.sv * dt;
    const sl = slopeAt(c.x); c.suv -= (sl - c.lastSlope) * Math.min(1, Math.abs(c.v) / 300) * 260; c.lastSlope = sl;
    c.suv += (-c.susp * 260 - c.suv * 13) * dt; c.susp += c.suv * dt;
    c.wr += c.v * dt / R;
    if (c.zap > 0) c.zap -= dt;
    if (c.boost > 0) {
      c.boost -= dt;
      for (let k = 0; k < 3; k++) flame(c);
    }
    c.dustT -= dt;
    if (Math.abs(c.v) > 120 && c.hop < 2 && c.dustT <= 0) { c.dustT = 0.05; dust(c, 1, Math.abs(c.v) / 700); }
  }
  const settled = (c) => c.v === 0 && c.x === c.tx;

  /* ── particles ────────────────────────────────────────────────── */
  function part(o) { if (parts.length < 500) parts.push(Object.assign({ t: 0, life: 1, vx: 0, vy: 0, g: 0, r: 8, grow: 1, color: '#fff', a: 1, kind: 'dot' }, o)); }
  function dust(c, n, k) {
    const x = c.x - WB - (c.v >= 0 ? 20 : -40), y = Y(x) - 6;
    for (let i = 0; i < n; i++) part({ x, y, vx: -Math.sign(c.v || 1) * (40 + Math.random() * 120) * k, vy: -30 - Math.random() * 60, life: 0.6 + Math.random() * 0.4, r: 8 + Math.random() * 8 * k, grow: 2.2, color: '#eedfc4', a: 0.75 });
  }
  function flame(c) {
    const x = c.x - 140, y = Y(c.x - WB) - R - 4 - c.hop;
    part({ x: x + Math.random() * 6, y: y + (Math.random() - 0.5) * 8, vx: -260 - Math.random() * 200, vy: (Math.random() - 0.5) * 60, life: 0.28, r: 12 + Math.random() * 8, grow: 0.3, color: Math.random() < 0.5 ? '#ffd23f' : '#ff7a1a', a: 0.95, kind: 'glow' });
  }
  function burst(x, y, n, colors, speed, life, kind) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.35 + Math.random() * 0.65);
      part({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.3, g: kind === 'confetti' ? 500 : 900, life: life * (0.6 + Math.random() * 0.4), r: kind === 'confetti' ? 7 : 6 + Math.random() * 6, grow: kind === 'confetti' ? 1 : 0.4, color: colors[i % colors.length], kind: kind || 'dot', rot: Math.random() * 6, a: 1 });
    }
  }
  function smoke(x, y, n) {
    for (let i = 0; i < n; i++) part({ x: x + (Math.random() - 0.5) * 60, y: y - Math.random() * 40, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 120, life: 1 + Math.random() * 0.6, r: 22 + Math.random() * 18, grow: 2, color: Math.random() < 0.5 ? '#6b7180' : '#9aa0aa', a: 0.7 });
  }
  function popText(text, x, y, color) { pops.push({ text, x, y, color, t: 0 }); }

  /* ── sound ────────────────────────────────────────────────────── */
  let AC = null, eng = null;
  function ac() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
    if (AC && AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(f1, f2, dur, type = 'sine', vol = 0.14, delay = 0) {
    const a = ac(); if (!a) return;
    const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol = 0.3, freq = 1200) {
    const a = ac(); if (!a) return;
    const len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
    s.buffer = buf; s.connect(f).connect(g).connect(a.destination); s.start();
  }
  const sfx = {
    tap: () => tone(500, 760, 0.09, 'triangle', 0.12),
    drop: () => tone(300, 160, 0.12, 'triangle', 0.1),
    open: () => { tone(520, 1040, 0.16, 'triangle', 0.13); tone(780, 1560, 0.2, 'sine', 0.08, 0.06); },
    fuel: () => { [660, 880, 1100].forEach((f, i) => tone(f, f * 1.01, 0.16, 'sine', 0.13, i * 0.09)); },
    boost: () => { noise(0.9, 0.22, 2400); tone(180, 900, 0.8, 'sawtooth', 0.06); },
    boom: () => { noise(1.1, 0.5, 600); tone(120, 40, 0.6, 'sine', 0.3); },
    zap: () => { noise(0.7, 0.28, 5000); tone(900, 120, 0.5, 'square', 0.05); tone(1500, 300, 0.35, 'sawtooth', 0.04, 0.1); },
    whistle: () => tone(1500, 420, 0.9, 'sine', 0.07),
    win: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.13, i * 0.14)); },
  };
  function engine(speed) {
    const a = AC; if (!a) return;
    if (!eng) {
      const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
      o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0;
      o.connect(f).connect(g).connect(a.destination); o.start();
      eng = { o, g };
    }
    const k = Math.min(1, Math.abs(speed) / 900);
    eng.o.frequency.setTargetAtTime(48 + k * 90, a.currentTime, 0.08);
    eng.g.gain.setTargetAtTime(running && !document.hidden ? 0.012 + k * 0.05 : 0, a.currentTime, 0.1);
  }

  /* ── HUD ──────────────────────────────────────────────────────── */
  const avatars = [], icons = [];
  function buildHud() {
    const pills = $('#pills'), ic = $('#icons');
    pills.classList.toggle('many', players.length > 3);
    pills.innerHTML = ''; ic.innerHTML = '';
    players.forEach((p) => {
      const col = COLORS[p.i];
      avatars[p.i] = avatarURL(p.i, p.look);
      icons[p.i] = icons[p.i] || iconURL(p.i);
      const el = document.createElement('div');
      el.className = 'pill'; el.style.cssText = `--c:${col.c};--d:${col.d};--l:${col.l}`;
      el.innerHTML = `<div class="av"><img alt="" src="${avatars[p.i]}"></div><div class="bd"><span class="no">P${p.i + 1}</span><span class="nm"></span><span class="zp"></span></div>`;
      el.querySelector('.nm').textContent = p.name;
      pills.appendChild(el); p.pill = el;
      const im = document.createElement('img'); im.src = icons[p.i]; im.alt = ''; ic.appendChild(im); p.icon = im;
    });
  }
  function renderPills() {
    players.forEach((p, k) => {
      p.pill.classList.toggle('on', k === cur && phase !== 'over'); p.pill.classList.toggle('wait', k !== cur);
      const z = p.pill.querySelector('.zp');
      z.textContent = (p.skip > 0 ? '💤' + p.skip : '⚡'.repeat(p.shocks)) + (p.bag.bomb || p.bag.shock ? ' 🎒' + '💣'.repeat(p.bag.bomb) + '🌩️'.repeat(p.bag.shock) : '');
      z.hidden = !p.skip && !p.shocks && !p.bag.bomb && !p.bag.shock;
    });
  }
  function updIcons() {
    const span = stationX(N) - PARK - (stationX(0) - PARK);
    // cars at the same place show as one car: the one whose turn it is, if it is there
    const groups = {};
    players.forEach((p) => {
      const f = Math.max(0, Math.min(1, (p.car.x - (stationX(0) - PARK)) / span));
      p.icon.style.left = (f * 100).toFixed(2) + '%';
      (groups[Math.round(f * 30)] = groups[Math.round(f * 30)] || []).push(p);
    });
    Object.values(groups).forEach((list) => {
      const show = list.find((p) => p === players[cur]) || list[0];
      list.forEach((p) => { p.icon.style.visibility = p === show ? 'visible' : 'hidden'; });
    });
  }

  /* ── boxes ────────────────────────────────────────────────────── */
  function showBoxes(p) {
    const items = p.plan[p.turns % p.plan.length];
    p.turns++;
    boxes = { x: stationX(p.step), items, t: 0, pick: -1, pickT: 0, gone: -1, rects: [] };
    [0, 1, 2].forEach((k) => setTimeout(sfx.drop, 120 + (2 - k) * 110));
  }
  const easeBack = (t) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  function drawBoxFace(g, x, y, s, hot) {
    // a gold block in a purple frame with bolted corners and a big "?"
    g.save(); g.translate(x, y); g.scale(s, s);
    const h = BOX / 2;
    g.fillStyle = 'rgba(20,30,60,.18)'; rr(g, -h + 4, -h + 8, BOX, BOX, 16); g.fill();
    g.fillStyle = '#7b4ddb'; rr(g, -h, -h, BOX, BOX, 16); g.fill();
    g.lineWidth = 4; g.strokeStyle = '#3a2470'; g.stroke();
    const gr = g.createLinearGradient(0, -h, 0, h); gr.addColorStop(0, hot ? '#ffe783' : '#ffd84a'); gr.addColorStop(1, hot ? '#ffbf2e' : '#f4a40c');
    g.fillStyle = gr; rr(g, -h + 9, -h + 9, BOX - 18, BOX - 18, 10); g.fill();
    g.lineWidth = 3; g.strokeStyle = '#b3730a'; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-h + 16, h - 22); g.lineTo(-h + 16, -h + 16); g.lineTo(h - 22, -h + 16); g.stroke();
    // corner plates
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
      g.save(); g.translate(sx * (h - 2), sy * (h - 2)); g.scale(sx, sy);
      g.beginPath(); g.moveTo(2, 2); g.lineTo(-24, 2); g.quadraticCurveTo(-24, -6, -18, -8); g.lineTo(-8, -18); g.quadraticCurveTo(-6, -24, 2, -24); g.closePath();
      g.fillStyle = '#9469ee'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#3a2470'; g.stroke();
      g.beginPath(); g.arc(-8, -8, 3.6, 0, Math.PI * 2); g.fillStyle = '#d9c8ff'; g.fill(); g.lineWidth = 2; g.stroke();
      g.restore();
    });
    g.font = `800 86px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 11; g.strokeStyle = NAVY; g.lineJoin = 'round'; g.strokeText('?', 0, 6);
    g.fillStyle = '#fff'; g.fillText('?', 0, 6);
    g.restore();
  }
  function drawItem(g, kind, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
    g.lineWidth = 4; g.strokeStyle = NAVY;
    const disc = (c0, c1) => {
      const gr = g.createLinearGradient(0, -40, 0, 40); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 40, 0, Math.PI * 2); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3.5; g.beginPath(); g.arc(0, 0, 32, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = NAVY; g.lineWidth = 4;
    };
    if (kind === 'boost') {
      disc('#4fb0ff', '#1565c0');
      // double arrows forward
      [-14, 8].forEach((o) => {
        g.beginPath(); g.moveTo(o - 6, -20); g.lineTo(o + 14, 0); g.lineTo(o - 6, 20); g.lineTo(o - 16, 20); g.lineTo(o + 4, 0); g.lineTo(o - 16, -20); g.closePath();
        g.fillStyle = '#ffd23f'; g.fill(); g.lineWidth = 3; g.stroke();
      });
    } else if (kind === 'fuel') {
      g.fillStyle = '#e53935';
      g.beginPath(); g.moveTo(-26, -24); g.lineTo(12, -24); g.lineTo(30, -6); g.lineTo(30, 34); g.quadraticCurveTo(30, 40, 24, 40); g.lineTo(-26, 40); g.quadraticCurveTo(-32, 40, -32, 34); g.lineTo(-32, -18); g.quadraticCurveTo(-32, -24, -26, -24); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#ffd23f'; rr(g, 14, -40, 12, 22, 3); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-20, -24); g.lineTo(-20, -36); g.lineTo(4, -36); g.lineTo(4, -24); g.lineWidth = 6; g.stroke();
      g.lineWidth = 4; g.strokeStyle = '#a3201d'; g.beginPath(); g.moveTo(-20, -4); g.lineTo(18, 30); g.moveTo(18, -4); g.lineTo(-20, 30); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.35)'; rr(g, -26, -16, 6, 46, 3); g.fill();
    } else if (kind === 'hit') {
      disc('#ff6b6b', '#c62828');
      // a thick arrow pointing back
      g.beginPath(); g.moveTo(-24, 0); g.lineTo(-4, -20); g.lineTo(-4, -9); g.lineTo(22, -9); g.lineTo(22, 9); g.lineTo(-4, 9); g.lineTo(-4, 20); g.closePath();
      g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.stroke();
    } else if (kind === 'shock') {
      disc('#b08cff', '#5f32b3');
      g.beginPath(); g.moveTo(8, -30); g.lineTo(-16, 4); g.lineTo(0, 4); g.lineTo(-8, 30); g.lineTo(18, -6); g.lineTo(2, -6); g.closePath();
      g.fillStyle = '#ffe14a'; g.fill(); g.lineWidth = 3.5; g.stroke();
    } else {
      // bomb
      g.fillStyle = '#2b3140'; g.beginPath(); g.arc(-4, 8, 32, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#4a5266'; rr(g, 6, -30, 18, 14, 3); g.save(); g.translate(15, -23); g.rotate(0.6); g.translate(-15, 23); g.fill(); g.stroke(); g.restore();
      g.strokeStyle = '#a07a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(20, -30); g.quadraticCurveTo(30, -44, 38, -36); g.stroke();
      const t = clock * 20;
      g.fillStyle = '#ffd23f'; g.beginPath();
      for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + t, r = k % 2 ? 6 : 13; g.lineTo(38 + Math.cos(a) * r, -38 + Math.sin(a) * r); }
      g.closePath(); g.fill(); g.fillStyle = '#ff7a1a'; g.beginPath(); g.arc(38, -38, 5, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(-16, -6, 9, 6, -0.7, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }
  function drawLabel(g, text, x, y, color, dark, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.font = `800 30px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(text).width + 34;
    g.fillStyle = color; rr(g, -w / 2, -22, w, 44, 22); g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
    g.lineWidth = 2.5; g.strokeStyle = dark; rr(g, -w / 2 - 3, -25, w + 6, 50, 25); g.stroke();
    g.fillStyle = '#fff'; g.fillText(text, 0, 2);
    g.restore();
  }
  function drawBoxes(dt) {
    if (!boxes) return;
    const B = boxes; B.t += dt;
    const gy = Y(B.x), sx = B.x - camX;
    B.rects = [];
    const order = [0, 1, 2].filter((k) => k !== B.pick); if (B.pick >= 0) order.push(B.pick);
    for (const k of order) {
      // k = 0 is the top box
      const restY = gy - (3 - k) * BOX + BOX / 2 - camY;
      const drop = Math.max(0, Math.min(1, (B.t - (2 - k) * 0.11) / 0.42));
      if (drop <= 0) continue;
      let y = restY - (1 - easeBack(drop)) * 420, s = 1, alpha = 1;
      const isPick = k === B.pick;
      if (B.pick < 0 && phase === 'choose') {
        s = 1 + Math.sin(clock * 5 + k * 1.3) * 0.025 + (hover === k ? 0.07 : 0);
      }
      const pt = B.pick >= 0 ? B.t - B.pickT : -1;
      if (B.gone >= 0) { const gt = Math.min(1, (B.t - B.gone) / 0.4); alpha = 1 - gt; s *= 1 - gt * 0.5; y -= gt * 80; if (isPick) continue; }
      ctx.globalAlpha = Math.max(0, alpha);
      if (pt >= 0 && isPick) {
        // the chosen box bursts open: its prize pops out
        if (pt < 0.22) { const q = pt / 0.22; drawBoxFace(ctx, sx + Math.sin(pt * 90) * 5 * q, y, 1 + q * 0.16, true); }
        else {
          const q = Math.min(1, (pt - 0.22) / 0.45);
          const it = ITEMS[B.items[k]];
          ctx.fillStyle = 'rgba(255,255,255,' + (0.7 * (1 - q)) + ')'; ctx.beginPath(); ctx.arc(sx, y, 70 + q * 50, 0, Math.PI * 2); ctx.fill();
          drawItem(ctx, B.items[k], sx, y, easeBack(q) * 1.25);
          drawLabel(ctx, it.label, sx, y + 72, it.color, it.dark, Math.min(1, q * 1.6));
        }
      } else if (pt >= 0.75) {
        // the other two flip round to show what they held
        const q = Math.min(1, (pt - 0.75) / 0.3);
        const sxk = Math.abs(Math.cos(q * Math.PI));
        if (q < 0.5) { ctx.save(); ctx.translate(sx, y); ctx.scale(sxk, 1); drawBoxFace(ctx, 0, 0, s, false); ctx.restore(); }
        else {
          ctx.save(); ctx.translate(sx, y); ctx.scale(sxk, 1);
          ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(ctx, -BOX / 2, -BOX / 2, BOX, BOX, 16); ctx.fill();
          ctx.lineWidth = 4; ctx.strokeStyle = '#b9c6d8'; ctx.stroke();
          ctx.globalAlpha *= 0.8; drawItem(ctx, B.items[k], 0, -4, 0.85); ctx.restore();
        }
      } else {
        drawBoxFace(ctx, sx, y, s, hover === k && B.pick < 0);
      }
      ctx.globalAlpha = 1;
      B.rects[k] = [sx - BOX / 2, y - BOX / 2, BOX, BOX];
    }
  }

  /* ── turns ────────────────────────────────────────────────────── */
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = (fn, max = 8000) => new Promise((res) => { const t0 = performance.now(); const tick = () => (fn() || performance.now() - t0 > max ? res() : requestAnimationFrame(tick)); tick(); });
  let gameId = 0;

  // the player whose turn it is picks who gets the bomb or the shock
  function pickTarget(p, kind, canSave) {
    const others = players.filter((q) => q !== p);
    const box = $('#target'), list = $('#tlist');
    $('#ttitle').textContent = kind === 'bomb' ? '💣 Bomb who?' : '⚡ Shock who?';
    $('#target').style.setProperty('--c', ITEMS[kind].color);
    list.innerHTML = '';
    return new Promise((res) => {
      others.forEach((q) => {
        const b = document.createElement('button'), col = COLORS[q.i];
        b.style.cssText = `--c:${col.c};--d:${col.d};--l:${col.l}`;
        b.innerHTML = `<img alt="" src="${avatars[q.i]}"><span></span>`;
        b.querySelector('span').textContent = q.name;
        b.onclick = () => { sfx.tap(); box.hidden = true; targetResolve = null; res(q); };
        list.appendChild(b);
      });
      if (canSave) {
        // keep it in the bag and throw it on a later turn
        const s = document.createElement('button');
        s.className = 'save';
        s.innerHTML = '<span>🎒 Save for later</span>';
        s.onclick = () => { sfx.tap(); box.hidden = true; targetResolve = null; res(null); };
        list.appendChild(s);
      }
      targetResolve = (q) => { box.hidden = true; targetResolve = null; res(q); };
      box.hidden = false;
    });
  }
  let targetResolve = null;
  // the saved bombs and shocks of the player whose turn it is: tap one to throw it instead of a box
  function showBag(p) {
    const el = $('#bag');
    el.innerHTML = '';
    if (!p || !(p.bag.bomb || p.bag.shock)) { el.hidden = true; return; }
    [['bomb', '💣', 'Throw bomb'], ['shock', '⚡', 'Throw shock']].forEach(([kind, icon, label]) => {
      if (!p.bag[kind]) return;
      const b = document.createElement('button');
      b.style.setProperty('--c', ITEMS[kind].color);
      b.innerHTML = `<b>${icon}</b><span>${label}</span>${p.bag[kind] > 1 ? `<i>×${p.bag[kind]}</i>` : ''}`;
      b.onclick = () => { if (pickResolve) { el.hidden = true; pickResolve(kind); } };
      el.appendChild(b);
    });
    el.hidden = false;
  }
  function nextTurn() {
    cur = (cur + 1) % players.length;
    turn();
  }

  async function turn() {
    const id = gameId;
    const p = players[cur];
    focus = p.car; phase = 'move';
    layout(); renderPills();
    await until(() => players.every((q) => settled(q.car)), 7000);
    if (id !== gameId) return;
    if (p.skip > 0) {
      // shocked twice: this turn is missed
      await wait(600); if (id !== gameId) return;
      p.skip--; renderPills();
      p.car.zap = 0.8; sfx.zap();
      popText('MISSES TURN', p.car.x, Y(p.car.x) - 240, ITEMS.shock.color);
      await wait(1700); if (id !== gameId) return;
      return nextTurn();
    }
    await wait(200);
    showBoxes(p);
    await wait(650);
    if (id !== gameId) return;
    phase = 'choose';
    showBag(p);
    const k = await new Promise((r) => { pickResolve = r; });
    showBag(null);
    if (id !== gameId) return;
    pickResolve = null; phase = 'reveal'; hover = -1;
    const fromBag = typeof k === 'string';
    if (window.GP_EDU && window.eduAsk) {
      // education copy: say the word first; a wrong answer spends the turn
      sfx.tap();
      const ok = await window.eduAsk({ name: p.name, color: COLORS[p.i].c });
      if (id !== gameId) return;
      if (!ok) {
        boxes.gone = boxes.t;
        popText('TURN SKIPPED', p.car.x, Y(p.car.x) - 240, '#e11d48');
        await wait(1300); if (id !== gameId) return;
        return nextTurn();
      }
    }
    let kind;
    if (fromBag) {
      // a bomb or shock saved earlier: thrown now instead of opening a box
      kind = k; p.bag[kind]--; renderPills();
      sfx.tap(); boxes.gone = boxes.t;
      await wait(400);
    } else {
      boxes.pick = k; boxes.pickT = boxes.t;
      sfx.tap();
      await wait(230); sfx.open(); burst(boxes.x, boxes.rects[k] ? boxes.rects[k][1] + camY + BOX / 2 : Y(boxes.x) - 160, 26, ['#ffd23f', '#fff', '#ffb02e'], 520, 0.7, 'star');
      kind = boxes.items[k];
      await wait(1700);
    }
    const it = ITEMS[kind];
    if (id !== gameId) return;
    boxes.gone = boxes.t;
    const from = { x: boxes.x, y: (!fromBag && boxes.rects[k] ? boxes.rects[k][1] + BOX / 2 + camY : Y(boxes.x) - 150) };
    const c = p.car;
    if (it.other) {
      await wait(350); if (id !== gameId) return;
      phase = 'target';
      const q = await pickTarget(p, kind, !fromBag);
      if (id !== gameId) return;
      if (!q) {
        // saved in the bag for a later turn, and the saver moves forward 50 m too
        boxes = null; phase = 'move';
        p.bag[kind]++; renderPills();
        sfx.fuel();
        popText(kind === 'bomb' ? '🎒 BOMB SAVED' : '🎒 SHOCK SAVED', c.x, Y(c.x) - 230, it.color);
        await wait(900); if (id !== gameId) return;
        const before = p.step;
        p.step = Math.min(N, p.step + 0.5);
        p.arrive = ++arriveN;
        popText(`+${Math.round((p.step - before) * 100)} m`, c.x, Y(c.x) - 230, it.color);
        sfx.fuel(); c.vmax = 720; c.acc = 950;
        layout();
        await until(() => settled(c), 12000);
        c.vmax = 640; c.acc = 900;
        if (id !== gameId) return;
        if (p.step >= N) return finish(p);
        await wait(250);
        return nextTurn();
      }
      boxes = null; phase = 'strike';
      const qc = q.car;
      focus = qc;
      await wait(1300); if (id !== gameId) return;
      if (kind === 'bomb') {
        sfx.whistle();
        bomb = { x: qc.x + 420, y: Y(qc.x) - 900, tx: qc.x + 175, t: 0 };
        await wait(1100); if (id !== gameId) return;
        const bx = bomb.tx; bomb = null;
        sfx.boom(); shake = 0.6;
        burst(bx, Y(bx) - 30, 36, ['#ffd23f', '#ff7a1a', '#ff3d2e', '#fff'], 700, 0.7, 'glow');
        smoke(bx, Y(bx) - 20, 14);
        qc.v = -950; qc.hv = 720; qc.sv = -7;
        popText(q.step > 0 ? '−100 m' : 'OOPS!', qc.x, Y(qc.x) - 230, it.color);
        q.step = Math.max(0, q.step - 1);
        layout();
        await wait(300);
        await until(() => settled(qc), 9000);
      } else {
        bolt = { x: qc.x, t: 0 };
        sfx.zap(); shake = 0.3; qc.zap = 1.4; qc.hv = 340;
        burst(qc.x, Y(qc.x) - 120, 30, ['#ffe14a', '#b08cff', '#fff'], 520, 0.6, 'glow');
        q.shocks++;
        renderPills();
        popText(`⚡ ${q.shocks} / 2`, qc.x, Y(qc.x) - 240, it.color);
        await wait(1700); if (id !== gameId) return;
        if (q.shocks >= 2) {
          q.shocks = 0; q.skip = 1; renderPills();
          popText('MISSES 1 TURN', qc.x, Y(qc.x) - 240, it.color);
          await wait(1700);
        }
      }
      if (id !== gameId) return;
      // the thrower moves forward 50 m, and gets the boxes again there next turn
      focus = c; phase = 'move';
      await wait(900); if (id !== gameId) return;
      const before = p.step;
      p.step = Math.min(N, p.step + 0.5);
      p.arrive = ++arriveN;
      popText(`+${Math.round((p.step - before) * 100)} m`, c.x, Y(c.x) - 230, it.color);
      sfx.fuel(); c.vmax = 720; c.acc = 950;
      layout();
    } else if (kind === 'hit') {
      await wait(200);
      // a bomb drops onto the road in front of the car and blows it back
      bomb = { x: from.x, y: from.y, tx: c.x + 175, t: 0 };
      await wait(1100);
      if (id !== gameId) return;
      const bx = bomb.tx; bomb = null;
      sfx.boom(); shake = 0.6;
      burst(bx, Y(bx) - 30, 36, ['#ffd23f', '#ff7a1a', '#ff3d2e', '#fff'], 700, 0.7, 'glow');
      smoke(bx, Y(bx) - 20, 14);
      c.v = -950; c.hv = 720; c.sv = -7;
      popText(p.step > 0 ? '−100 m' : 'OOPS!', c.x, Y(c.x) - 230, it.color);
      p.step = Math.max(0, p.step - 1);
      layout();
      await wait(400);
    } else {
      // the prize flies into the car
      flyers.push({ kind, x: from.x, y: from.y, t: 0, c });
      await wait(520);
      if (id !== gameId) return;
      const before = p.step;
      p.step = Math.min(N, p.step + it.steps);
      p.arrive = ++arriveN;
      popText(`+${Math.round((p.step - before) * 100)} m`, c.x, Y(c.x) - 230, it.color);
      if (kind === 'boost') { sfx.boost(); c.vmax = 1500; c.acc = 1700; c.boost = 1.1; c.hv = 260; shake = 0.25; }
      else { sfx.fuel(); c.vmax = 720; c.acc = 950; }
      layout();
    }
    boxes = null;
    await until(() => settled(c), 12000);
    c.vmax = 640; c.acc = 900;
    if (id !== gameId) return;
    if (p.step >= N) return finish(p);
    await wait(250);
    nextTurn();
  }

  async function finish(p) {
    const id = gameId;
    phase = 'over'; renderPills();
    sfx.win(); party = 4;
    const fx = stationX(N) - 300;
    for (let k = 0; k < 4; k++) setTimeout(() => burst(fx + (Math.random() - 0.5) * 300, Y(fx) - 300 - Math.random() * 120, 60, ['#ff5d5d', '#ffd23f', '#4fc3ff', '#7bd35a', '#ff7eb3', '#b388ff'], 650, 2.2, 'confetti'), k * 380);
    await wait(2200);
    if (id !== gameId) return;
    const order = players.slice().sort((a, b) => (b === p) - (a === p) || b.step - a.step || a.arrive - b.arrive);
    $('#champ').textContent = `🏆 ${p.name} wins!`;
    const medal = ['🥇', '🥈', '🥉'];
    $('#ranks').innerHTML = '';
    order.forEach((q, k) => {
      const col = COLORS[q.i], el = document.createElement('div');
      el.className = 'rk'; el.style.cssText = `--c:${col.c};--d:${col.d}`;
      el.innerHTML = `<span class="pl">${medal[k] || k + 1}</span><img alt="" src="${avatars[q.i]}"><span class="n"></span><span class="m">${Math.round(q.step * 100)} m</span>`;
      el.querySelector('.n').textContent = q.name;
      $('#ranks').appendChild(el);
    });
    $('#result').hidden = false;
  }

  function startGame() {
    gameId++;
    ac();
    $('#setup').hidden = true; $('#result').hidden = true; $('#hud').hidden = false;
    boxes = null; bomb = null; bolt = null; $('#target').hidden = true; showBag(null); targetResolve = null; parts.length = 0; pops.length = 0; flyers.length = 0; party = 0;
    cur = 0; phase = 'move'; running = true;
    makePlayers();
    buildHud();
    focus = players[0].car;
    camX = focus.x - VW * 0.3; camY = Y(focus.x) - G;
    turn();
  }
  function toSetup() {
    gameId++;
    running = false; phase = 'idle'; boxes = null; bomb = null; bolt = null; pickResolve = null; targetResolve = null; $('#target').hidden = true; showBag(null); if (window.eduCancel) window.eduCancel();
    $('#hud').hidden = true; $('#result').hidden = true; $('#setup').hidden = false;
    renderSetup();
  }

  /* ── input ────────────────────────────────────────────────────── */
  function boxAt(e) {
    if (!boxes || phase !== 'choose') return -1;
    const ux = e.clientX / S, uy = e.clientY / S;
    for (let k = 0; k < 3; k++) {
      const r = boxes.rects[k]; if (!r) continue;
      if (ux >= r[0] - 10 && ux <= r[0] + r[2] + 10 && uy >= r[1] - 6 && uy <= r[1] + r[3] + 6) return k;
    }
    return -1;
  }
  cv.addEventListener('pointerdown', (e) => { ac(); const k = boxAt(e); if (k >= 0 && pickResolve) pickResolve(k); });
  cv.addEventListener('pointermove', (e) => { const k = boxAt(e); hover = k; cv.style.cursor = k >= 0 ? 'pointer' : ''; });
  addEventListener('keydown', (e) => { if (/^[1-3]$/.test(e.key) && pickResolve && phase === 'choose') pickResolve(+e.key - 1); });
  $('#quit').addEventListener('click', toSetup);
  $('#again').addEventListener('click', startGame);
  $('#newGame').addEventListener('click', toSetup);
  $('#go').addEventListener('click', () => { save(); startGame(); });

  /* ── setup screen ─────────────────────────────────────────────── */
  function renderSetup() {
    const cnt = $('#count'); cnt.innerHTML = '';
    for (let n = 2; n <= 6; n++) {
      const b = document.createElement('button'); b.textContent = n; b.className = n === setup.count ? 'on' : '';
      b.onclick = () => { setup.count = n; save(); renderSetup(); previewPlayers(); };
      cnt.appendChild(b);
    }
    const list = $('#plist'); list.innerHTML = '';
    for (let i = 0; i < setup.count; i++) {
      const sp = setup.players[i], col = COLORS[i];
      const row = document.createElement('div'); row.className = 'prow'; row.style.cssText = `--c:${col.c};--d:${col.d};--l:${col.l}`;
      row.innerHTML = `<button class="face" title="Change"><img alt=""></button><span class="no">P${i + 1}</span><input maxlength="14" placeholder="Name">`;
      const img = row.querySelector('img'); img.src = avatarURL(i, sp.look);
      row.querySelector('.face').onclick = () => { sp.look = LOOKS[(LOOKS.indexOf(sp.look) + 1) % LOOKS.length]; img.src = avatarURL(i, sp.look); save(); previewPlayers(); };
      const inp = row.querySelector('input'); inp.value = sp.name;
      inp.oninput = () => { sp.name = inp.value; save(); };
      list.appendChild(row);
    }
  }
  // the cars wait at the start behind the setup card
  function previewPlayers() {
    makePlayers();
    focus = players[0].car;
  }

  /* ── frame ────────────────────────────────────────────────────── */
  let last = performance.now();
  function drawSky() {
    const gy = (G - 340) * 1;
    const sky = ctx.createLinearGradient(0, 0, 0, Math.max(10, G));
    sky.addColorStop(0, '#4daef0'); sky.addColorStop(Math.max(0, Math.min(1, gy / G)), '#8fd0f7'); sky.addColorStop(1, '#cdeeff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, VW, VH);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    clock += dt;
    if (document.hidden) return;

    players.forEach((p) => updCar(p.car, dt));
    // camera
    if (focus) {
      const portrait = W < H;
      const lead = focus.v > 300 ? 0.22 : focus.v < -300 ? 0.42 : portrait ? 0.24 : 0.3;
      const parked = Math.abs(focus.v) < 60 && Math.abs(focus.tx - focus.x) < 40 && phase !== 'over';
      const tx = parked ? focus.x - (VW - PARK) / 2 + 30 : focus.x - VW * lead;
      const kx = 1 - Math.exp(-dt * (2.6 + Math.abs(focus.v) / 260));
      camX += (tx - camX) * kx;
      const gref = parked ? Y(focus.x) : (Y(focus.x - 200) + Y(focus.x + 150) + Y(focus.x + 450)) / 3;
      camY += (gref - G - camY) * (1 - Math.exp(-dt * 2.4));
    }
    let cx = camX, cy = camY;
    if (shake > 0) { shake = Math.max(0, shake - dt); cx += (Math.random() - 0.5) * shake * 40; cy += (Math.random() - 0.5) * shake * 40; }
    const realX = camX, realY = camY; camX = cx; camY = cy;

    ctx.setTransform(K, 0, 0, K, 0, 0);
    drawSky();
    const vshift = (p) => (-(realY + G)) * p;
    const hy = G - 70 + vshift(0.3);   // where the field meets the mountains
    tile(layers.mtn, MTN_W, realX * 0.08, hy - 196);
    tile(layers.hill, HILL_W, realX * 0.14, hy - 196);
    const field = ctx.createLinearGradient(0, hy, 0, hy + 260);
    field.addColorStop(0, '#a8e05a'); field.addColorStop(1, '#8fd145');
    ctx.fillStyle = field; ctx.fillRect(0, hy - 2, VW, VH);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, hy - 2, VW, 3);

    drawGround();
    drawFinish();
    // cars: the one whose turn it is in front
    players.forEach((p) => { if (p.car !== focus) drawShadow(p.car); });
    if (focus) drawShadow(focus);
    players.forEach((p) => { if (p.car !== focus) drawCar(p); });
    const fp = players.find((p) => p.car === focus); if (fp) drawCar(fp);
    if (running) players.forEach((p) => { if (p.car !== focus) drawTag(p); });
    if (running && fp) drawTag(fp);
    drawBoxes(dt);
    drawBomb(dt);
    drawBolt(dt);
    drawFlyers(dt);
    drawParts(dt);
    drawPops(dt);
    if (focus && focus.boost > 0) speedLines();
    camX = realX; camY = realY;
    if (running) updIcons();
    engine(focus && running ? focus.v : 0);
  }

  function drawGround() {
    const x0 = Math.floor((camX - 60) / 5) * 5, x1 = camX + VW + 60;
    const xs = [], ys = [];
    for (let x = x0; x <= x1; x += 5) { xs.push(x - camX); ys.push(Y(x) - camY); }
    const n = xs.length;
    const line = (off, close, scallop) => {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const yy = ys[i] + off + (scallop ? 7 * Math.sqrt(Math.abs(Math.sin((xs[i] + camX) * Math.PI / 34))) : 0);
        i ? ctx.lineTo(xs[i], yy) : ctx.moveTo(xs[i], yy);
      }
      if (close) { ctx.lineTo(xs[n - 1], VH + 20); ctx.lineTo(xs[0], VH + 20); ctx.closePath(); }
    };
    ctx.lineJoin = 'round';
    // dirt with darker layers
    line(30, true); ctx.fillStyle = '#ad643b'; ctx.fill();
    line(110, false); ctx.lineWidth = 46; ctx.strokeStyle = '#9c5733'; ctx.stroke();
    line(250, false); ctx.lineWidth = 70; ctx.strokeStyle = '#96522f'; ctx.stroke();
    // grass band with a scalloped edge
    ctx.beginPath();
    for (let i = 0; i < n; i++) i ? ctx.lineTo(xs[i], ys[i] + 18) : ctx.moveTo(xs[i], ys[i] + 18);
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(xs[i], ys[i] + 54 + 7 * Math.sqrt(Math.abs(Math.sin((xs[i] + camX) * Math.PI / 34))));
    ctx.closePath(); ctx.fillStyle = '#7ccd2a'; ctx.fill();
    line(54, false, true); ctx.lineWidth = 3.5; ctx.strokeStyle = '#3f7a17'; ctx.stroke();
    line(25, false); ctx.lineWidth = 9; ctx.strokeStyle = '#a6e43c'; ctx.stroke();
    // the dirt road on top
    ctx.beginPath();
    for (let i = 0; i < n; i++) i ? ctx.lineTo(xs[i], ys[i] - 2) : ctx.moveTo(xs[i], ys[i] - 2);
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(xs[i], ys[i] + 20);
    ctx.closePath(); ctx.fillStyle = '#ebcd8e'; ctx.fill();
    line(-1, false); ctx.lineWidth = 3; ctx.strokeStyle = '#f8e7bd'; ctx.stroke();
    line(19, false); ctx.lineWidth = 2.5; ctx.strokeStyle = '#cfa964'; ctx.stroke();
    // distance posts beside the road at every stop
    for (let i = 0; i < N; i++) {
      const x = stationX(i) + 140 - camX; if (x < -80 || x > VW + 80) continue;
      const y = Y(stationX(i) + 140) - camY;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = NAVY; ctx.lineWidth = 3;
      rr(ctx, x - 4, y - 70, 8, 70, 3); ctx.fill(); ctx.stroke();
      rr(ctx, x - 34, y - 104, 68, 36, 10); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = NAVY; ctx.font = `800 22px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${i * 100} m`, x, y - 85);
    }
  }
  function drawFinish() {
    const fx = stationX(N) - 300, x = fx - camX;
    if (x < -300 || x > VW + 300) return;
    const y = Y(fx) - camY;
    ctx.lineWidth = 4; ctx.strokeStyle = NAVY;
    [-150, 150].forEach((o) => {
      ctx.fillStyle = '#fff'; rr(ctx, x + o - 9, y - 300, 18, 300, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e53935'; for (let k = 0; k < 5; k++) ctx.fillRect(x + o - 7, y - 290 + k * 60, 14, 26);
    });
    const bw = 340, bh = 70, by = y - 330;
    ctx.save(); rr(ctx, x - bw / 2, by, bw, bh, 12); ctx.clip();
    for (let r = 0; r < 4; r++) for (let c = 0; c < 20; c++) { ctx.fillStyle = (r + c) % 2 ? '#fff' : NAVY; ctx.fillRect(x - bw / 2 + c * 17, by + r * 17.5, 17, 17.5); }
    ctx.restore(); rr(ctx, x - bw / 2, by, bw, bh, 12); ctx.stroke();
    ctx.font = `800 44px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    rr(ctx, x - 100, by + 12, 200, 46, 14); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = NAVY; ctx.fillText('FINISH', x, by + 37);
  }
  function carFrame(c) {
    const xr = c.x - WB, xf = c.x + WB, yr = Y(xr) - R, yf = Y(xf) - R;
    const base = Math.atan2(yf - yr, xf - xr), ang = base + c.pitch + c.spin;
    const rearPivot = c.pitch + c.spin < 0;
    return { px: (rearPivot ? xr : xf) - camX, py: (rearPivot ? yr : yf) - camY - c.hop, pl: rearPivot ? -WB : WB, ang, top: Math.min(yr, yf) };
  }
  function drawShadow(c) {
    const y = Y(c.x) - camY + 2, k = Math.max(0.4, 1 - c.hop / 300);
    ctx.fillStyle = `rgba(40,30,10,${0.22 * k})`; ctx.beginPath(); ctx.ellipse(c.x - camX, y, 128 * k, 11 * k, Math.atan(slopeAt(c.x)), 0, Math.PI * 2); ctx.fill();
  }
  // cars are drawn as shapes every frame: sharp at any size, and nothing can drop out of memory
  function drawCar(p) {
    const c = p.car;
    if (c.x - camX < -260 || c.x - camX > VW + 260) return;
    const f = carFrame(c);
    ctx.save(); ctx.translate(f.px, f.py); ctx.rotate(f.ang); ctx.translate(-f.pl, 0);
    [-WB, WB].forEach((x) => { ctx.save(); ctx.translate(x, 0); ctx.rotate(c.wr); drawWheel(ctx); ctx.restore(); });
    ctx.translate(0, c.susp);
    if (c.zap > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6);
    drawCarBody(ctx, COLORS[p.i], p.look, true);
    if (c.zap > 0 && Math.sin(clock * 60) > 0) {
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; ctx.fillStyle = '#b9a2ff';
      bodyPath(ctx); ctx.fill(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }
  function drawTag(p) {
    const c = p.car, col = COLORS[p.i];
    const x = c.x - 30 - camX, y = Math.min(Y(c.x - WB), Y(c.x + WB)) - R - 196 - c.hop - camY;
    const on = p === players[cur] && phase !== 'over';
    ctx.save(); ctx.translate(x, y + (on ? Math.sin(clock * 5) * 4 : 0)); if (on) ctx.scale(1.12, 1.12);
    ctx.lineJoin = 'round';
    ctx.beginPath(); rr(ctx, -36, -24, 72, 44, 12); ctx.fillStyle = col.c; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-10, 19); ctx.lineTo(0, 33); ctx.lineTo(10, 19); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = col.d;
    ctx.beginPath(); ctx.moveTo(-24, -24); ctx.lineTo(24, -24); ctx.arcTo(36, -24, 36, 20, 12); ctx.arcTo(36, 20, -36, 20, 12); ctx.lineTo(10, 20); ctx.lineTo(0, 33); ctx.lineTo(-10, 20); ctx.arcTo(-36, 20, -36, -24, 12); ctx.arcTo(-36, -24, 36, -24, 12); ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(ctx, -30, -19, 60, 12, 6); ctx.fill();
    ctx.font = `italic 800 30px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillText('P' + (p.i + 1), 0, 2);
    ctx.fillStyle = '#fff'; ctx.fillText('P' + (p.i + 1), 0, 0);
    ctx.restore();
  }
  function drawBomb(dt) {
    if (!bomb) return;
    bomb.t += dt;
    const q = Math.min(1, bomb.t / 0.5), gy = Y(bomb.tx) - 34;
    const x = bomb.x + (bomb.tx - bomb.x) * q, y = bomb.y + (gy - bomb.y) * q - Math.sin(q * Math.PI) * 140;
    if (bomb.t > 0.5 && Math.random() < 0.5) part({ x: bomb.tx + 34, y: gy - 40, vx: (Math.random() - 0.5) * 80, vy: -80, life: 0.3, r: 4, color: '#ffd23f', kind: 'glow' });
    const pulse = bomb.t > 0.5 ? 1 + Math.sin(bomb.t * 30) * 0.06 : 1;
    drawItem(ctx, 'bomb', x - camX, y - camY, 0.9 * pulse);
  }
  function drawBolt(dt) {
    if (!bolt) return;
    bolt.t += dt;
    if (bolt.t > 0.75) { bolt = null; return; }
    if (Math.sin(bolt.t * 70) < -0.3) return;
    const x = bolt.x - camX, y1 = Y(bolt.x) - camY - 120;
    const pts = [[x + 60, -20]];
    for (let k = 1; k < 9; k++) pts.push([x + 60 - k * 7 + (Math.random() - 0.5) * 70, -20 + (y1 + 20) * k / 9]);
    pts.push([x, y1]);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalCompositeOperation = 'lighter';
    [[26, 'rgba(150,110,255,.35)'], [12, 'rgba(190,160,255,.8)'], [5, '#fff']].forEach(([w, c]) => {
      ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke();
    });
    ctx.globalCompositeOperation = 'source-over';
  }
  function drawFlyers(dt) {
    for (let i = flyers.length - 1; i >= 0; i--) {
      const f = flyers[i]; f.t += dt;
      const q = Math.min(1, f.t / 0.45), e = q * q;
      const tx = f.c.x, ty = Y(f.c.x) - 90;
      const x = f.x + (tx - f.x) * e, y = f.y + (ty - f.y) * e - Math.sin(q * Math.PI) * 80;
      drawItem(ctx, f.kind, x - camX, y - camY, 1.1 * (1 - q * 0.6));
      if (q >= 1) { flyers.splice(i, 1); burst(tx, ty, 18, f.kind === 'boost' ? ['#4fc3ff', '#ffd23f', '#fff'] : ['#7bd35a', '#ffd23f', '#fff'], 380, 0.6, 'star'); }
    }
  }
  function drawParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt;
      if (p.t >= p.life) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const k = p.t / p.life, r = p.r * (1 + (p.grow - 1) * k);
      ctx.globalAlpha = p.a * (1 - k);
      ctx.fillStyle = p.color;
      const x = p.x - camX, y = p.y - camY;
      if (p.kind === 'confetti') {
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot + p.t * 8); ctx.fillRect(-r, -r * 0.45, r * 2, r * 0.9); ctx.restore();
      } else if (p.kind === 'star') {
        ctx.beginPath();
        for (let s = 0; s < 10; s++) { const a = s * Math.PI / 5 + p.t * 4, rr2 = s % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
        ctx.closePath(); ctx.fill();
      } else {
        if (p.kind === 'glow') ctx.globalCompositeOperation = 'lighter';
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.globalAlpha = 1;
  }
  function drawPops(dt) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i]; p.t += dt;
      if (p.t > 1.6) { pops.splice(i, 1); continue; }
      const s = p.t < 0.25 ? easeBack(p.t / 0.25) : 1;
      ctx.globalAlpha = p.t > 1.1 ? 1 - (p.t - 1.1) / 0.5 : 1;
      ctx.save(); ctx.translate(p.x - camX, p.y - camY - p.t * 50); ctx.scale(s, s);
      ctx.font = `italic 800 56px ${FONT}`;
      ctx.lineWidth = 12; ctx.strokeStyle = '#fff'; ctx.strokeText(p.text, 0, 0);
      ctx.lineWidth = 5; ctx.strokeStyle = p.color; ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = '#fff'; ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  function speedLines() {
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineCap = 'round';
    for (let k = 0; k < 9; k++) {
      const y = (hash(k + Math.floor(clock * 14)) * 0.8 + 0.08) * VH, x = ((hash(k * 3.3) * VW) - clock * 2600) % VW;
      const xx = x < 0 ? x + VW : x;
      ctx.lineWidth = 3 + hash(k) * 3; ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx + 120 + hash(k + 1) * 160, y); ctx.stroke();
    }
  }

  /* ── start ────────────────────────────────────────────────────── */
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); buildLayers(); } });
  resize();
  renderSetup();
  previewPlayers();
  camX = focus.x - VW * 0.3; camY = Y(focus.x) - G;
  const ready = document.fonts && document.fonts.load ? Promise.all([document.fonts.load(`800 40px "Baloo 2"`), document.fonts.load(`italic 800 40px "Baloo 2"`)]).catch(() => {}) : Promise.resolve();
  ready.then(() => { buildSprites(); renderSetup(); });
  requestAnimationFrame(frame);
  // a quick way to start for checks: ?play
  if (/[?&]play\b/.test(location.search)) startGame();
  window.__hill = { get players() { return players; }, get phase() { return phase; }, get boxes() { return boxes; }, pick: (k) => pickResolve && pickResolve(k), target: (k) => targetResolve && targetResolve(players[k]) };
})();
