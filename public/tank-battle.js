/* TANK BATTLE: Team Blue against Team Red, 1 vs 1, 2 vs 2 or 3 vs 3 on one device.
   Every tank stands on the Hill Race ground. Turns go Blue 1, Red 1, Blue 2, Red 2 …
   Drag anywhere to aim (pull back: the length is the power), then press FIRE.
   A hit takes 45 off a rival tank. Tanks can drive back and forth inside their own half. Teammates never take damage.
   Every blast digs a real crater in the ground, and tanks above it drop into the hole.
   Powers lie hidden under the ground, where nobody can see them: blast the ground near one to dig it up and win it:
   health (+30), a shield (blocks the next hit) or, rarely, a double missile
   (two missiles back to back on the same path: 90 if both land, nothing if they miss). */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, k) => a + (b - a) * k;
  const POSTER = new URLSearchParams(location.search).has('poster');

  const WW = 3000, WH = 1500;            // the world
  const G = 760, VMIN = 380, VMAX = 1560; // gravity and shell speeds
  const DMG = 45, BLAST = 64, HITR = 82;  // damage, crater radius, how near a blast must be to hurt a tank
  const TEAM = {
    blue: { name: 'Team Blue', dark: '#1f3f9e', ring: '#3d7bff', body: ['#2f6fe8', '#1aa7d8', '#6a5cf0'] },
    red: { name: 'Team Red', dark: '#7c1426', ring: '#ff3b4f', body: ['#e0303f', '#f07a12', '#e0357f'] },
  };

  /* ── setup ─────────────────────────────────────────────── */
  const setup = Object.assign({ n: 2, blue: [], red: [] }, (() => { try { return JSON.parse(localStorage.getItem('gp-tank-setup')) || {}; } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem('gp-tank-setup', JSON.stringify(setup)); } catch (e) { /* fine */ } };
  function renderSetup() {
    const m = $('modes'); m.innerHTML = '';
    [1, 2, 3].forEach((n) => { const b = document.createElement('button'); b.textContent = `${n} vs ${n}`; b.className = setup.n === n ? 'on' : ''; b.onclick = () => { setup.n = n; save(); renderSetup(); }; m.appendChild(b); });
    ['blue', 'red'].forEach((t) => {
      const box = $(t === 'blue' ? 'nb' : 'nr'); box.innerHTML = '';
      for (let i = 0; i < setup.n; i++) {
        const r = document.createElement('label'); r.className = 'nm'; r.style.setProperty('--c', TEAM[t].body[i]); r.style.marginBottom = '8px';
        r.innerHTML = '<i></i><input maxlength="10">';
        const inp = r.querySelector('input'); inp.placeholder = (t === 'blue' ? 'Blue' : 'Red') + (i + 1); inp.value = setup[t][i] || '';
        inp.oninput = () => { setup[t][i] = inp.value; save(); };
        box.appendChild(r);
      }
    });
  }

  /* ── the ground: painted once, then blasts cut real holes in it ── */
  const TS = 0.5, TW = WW * TS, TH = WH * TS;        // the ground is kept at half size
  const BED = WH - 70;                               // bedrock: never dug away
  let terr = null, tg = null, mask = null;
  let seed = 7; const srnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const hillY = (x) => 1040 - 120 * Math.sin(x * 0.0016 + 0.7) - 55 * Math.sin(x * 0.0041 + 2.1) - 22 * Math.sin(x * 0.0113 + 0.4)
    - 220 * Math.exp(-(((x - WW / 2) / 340) ** 2));   // a big hill in the middle, so shots have to arc
  function paintGround() {
    terr = document.createElement('canvas'); terr.width = TW; terr.height = TH;
    tg = terr.getContext('2d'); tg.setTransform(TS, 0, 0, TS, 0, 0); tg.lineJoin = 'round';
    const line = (off, scallop) => { tg.beginPath(); for (let x = -10; x <= WW + 10; x += 6) { const y = hillY(x) + off + (scallop ? 7 * Math.sqrt(Math.abs(Math.sin(x * Math.PI / 34))) : 0); x > -10 ? tg.lineTo(x, y) : tg.moveTo(x, y); } };
    // brown dirt with darker layers, like the Hill Race ground
    line(0); tg.lineTo(WW + 10, WH); tg.lineTo(-10, WH); tg.closePath(); tg.fillStyle = '#ad643b'; tg.fill();
    line(120); tg.lineWidth = 50; tg.strokeStyle = '#9c5733'; tg.stroke();
    line(260); tg.lineWidth = 80; tg.strokeStyle = '#96522f'; tg.stroke();
    line(420); tg.lineWidth = 120; tg.strokeStyle = '#8a4a2a'; tg.stroke();
    // stones in the dirt
    for (let i = 0; i < 520; i++) { const x = srnd() * WW, y = hillY(x) + 70 + srnd() * 700; if (y > BED) continue; tg.fillStyle = srnd() < 0.5 ? 'rgba(120,64,34,.8)' : 'rgba(196,128,84,.55)'; tg.beginPath(); tg.ellipse(x, y, 4 + srnd() * 9, 3 + srnd() * 5, srnd() * 3, 0, 7); tg.fill(); }
    // the grass band with a scalloped edge, then the light dirt road on top
    tg.beginPath(); for (let x = -10; x <= WW + 10; x += 6) tg.lineTo(x, hillY(x) + 16);
    for (let x = WW + 10; x >= -10; x -= 6) tg.lineTo(x, hillY(x) + 52 + 7 * Math.sqrt(Math.abs(Math.sin(x * Math.PI / 34))));
    tg.closePath(); tg.fillStyle = '#7ccd2a'; tg.fill();
    line(52, true); tg.lineWidth = 3.5; tg.strokeStyle = '#3f7a17'; tg.stroke();
    line(23); tg.lineWidth = 9; tg.strokeStyle = '#a6e43c'; tg.stroke();
    tg.beginPath(); for (let x = -10; x <= WW + 10; x += 6) tg.lineTo(x, hillY(x) - 1);
    for (let x = WW + 10; x >= -10; x -= 6) tg.lineTo(x, hillY(x) + 18);
    tg.closePath(); tg.fillStyle = '#ebcd8e'; tg.fill();
    line(0); tg.lineWidth = 3; tg.strokeStyle = '#f8e7bd'; tg.stroke();
    line(17); tg.lineWidth = 2.5; tg.strokeStyle = '#cfa964'; tg.stroke();
    // grass tufts along the top
    for (let i = 0; i < 260; i++) { const x = srnd() * WW, y = hillY(x); tg.strokeStyle = srnd() < 0.5 ? '#5fae20' : '#8fdc3a'; tg.lineWidth = 3; tg.beginPath(); tg.moveTo(x, y + 2); tg.quadraticCurveTo(x - 4, y - 8, x - 2 + srnd() * 8, y - 12 - srnd() * 6); tg.stroke(); }
    paintBedrock();
    const d = tg.getImageData(0, 0, TW, TH).data; mask = new Uint8Array(TW * TH);
    for (let i = 0; i < mask.length; i++) mask[i] = d[i * 4 + 3] > 120 ? 1 : 0;
  }
  function paintBedrock() {
    const gr = tg.createLinearGradient(0, BED, 0, WH); gr.addColorStop(0, '#6e3d22'); gr.addColorStop(1, '#4a2614');
    tg.fillStyle = gr; tg.fillRect(0, BED, WW, WH - BED);
  }
  const solid = (x, y) => { if (y >= BED) return true; if (x < 0 || x >= WW || y < 0) return false; return mask[((y * TS) | 0) * TW + ((x * TS) | 0)] === 1; };
  // the first solid point at or below y
  function groundAt(x, y) { for (let yy = Math.max(0, y); yy < WH; yy += 2) if (solid(x, yy)) return yy; return BED; }
  function dig(x, y, r) {
    tg.save();
    tg.globalCompositeOperation = 'destination-out';
    tg.beginPath(); tg.arc(x, y, r, 0, Math.PI * 2);
    // a rough edge, like real torn earth
    for (let i = 0; i < 9; i++) { const a = rand(0, Math.PI * 2), d = r * rand(0.7, 0.95); tg.moveTo(x + Math.cos(a) * d + r * 0.3, y + Math.sin(a) * d); tg.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * rand(0.25, 0.38), 0, Math.PI * 2); }
    tg.fill();
    // scorched, darker earth round the hole
    tg.globalCompositeOperation = 'source-atop';
    const gr = tg.createRadialGradient(x, y, r * 0.8, x, y, r * 1.45);
    gr.addColorStop(0, 'rgba(40,20,10,.85)'); gr.addColorStop(0.45, 'rgba(70,36,18,.45)'); gr.addColorStop(1, 'rgba(70,36,18,0)');
    tg.fillStyle = gr; tg.beginPath(); tg.arc(x, y, r * 1.5, 0, Math.PI * 2); tg.fill();
    tg.restore();
    paintBedrock();
    // keep the hit map in step with the picture, only round the hole
    const x0 = clamp(Math.floor((x - r * 1.6) * TS), 0, TW - 1), y0 = clamp(Math.floor((y - r * 1.6) * TS), 0, TH - 1);
    const x1 = clamp(Math.ceil((x + r * 1.6) * TS), 1, TW), y1 = clamp(Math.ceil((y + r * 1.6) * TS), 1, TH);
    const d = tg.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) mask[j * TW + i] = d[((j - y0) * (x1 - x0) + (i - x0)) * 4 + 3] > 120 ? 1 : 0;
  }

  /* ── state ─────────────────────────────────────────────── */
  const S = { hidden: [], phase: 'setup', players: [], order: [], turn: -1, shells: [], fx: [], boxes: [], cam: { x: 900, y: 800, s: 0.6 }, shake: 0, aim: null, follow: null, hold: 0, t: 0, double: false, salvo: null };
  const me = () => S.order[S.turn];
  function spotsFor(n, side) {
    // each team on its own half, spread out, never on the big hill in the middle
    const x0 = side === 'blue' ? 200 : WW - 200 - 820, w = 820 / n;
    return Array.from({ length: n }, (_, i) => x0 + w * i + rand(w * 0.3, w * 0.7));
  }
  function startGame() {
    seed = 7 + Math.floor(Math.random() * 1000); paintGround();
    const n = setup.n; S.players = [];
    ['blue', 'red'].forEach((team) => {
      spotsFor(n, team).forEach((x, i) => {
        const name = (setup[team][i] || '').trim() || (team === 'blue' ? 'Blue' : 'Red') + (i + 1);
        const face = team === 'blue' ? 1 : -1;
        S.players.push({ team, i, name, body: TEAM[team].body[i], x, y: groundAt(x, 0), vy: 0, tilt: 0, hp: 100, shown: 100, face,
          aim: face > 0 ? -0.6 : Math.PI + 0.6, pull: 0.5, dead: false, hurt: 0, recoil: 0, shield: false,
          pw: { heal: 0, shield: 0, double: 0 }, smoke: 0, roll: 0 });
      });
    });
    const B = S.players.filter((p) => p.team === 'blue'), R = S.players.filter((p) => p.team === 'red');
    S.order = []; for (let i = 0; i < n; i++) S.order.push(B[i], R[i]);
    S.shells = []; S.fx = []; S.boxes = []; S.turn = -1; S.lastTeam = null; S.ptr = { blue: -1, red: -1 };
    S.hidden = []; for (let i = 0; i < 6; i++) hide();
    buildHud();
    $('setup').hidden = true; $('over').hidden = true; $('tb').hidden = $('tr').hidden = false;
    S.cam.x = B[0].x + 300; S.cam.y = B[0].y - 150;
    nextTurn();
  }
  function addBox(high) {
    // a supply crate on a parachute, drifting down over the field, away from the other crates
    for (let k = 0; k < 30; k++) {
      const x = rand(WW * 0.22, WW * 0.78);
      if (S.boxes.every((b) => Math.abs(b.x - x) > 240)) { S.boxes.push({ x, y: hillY(x) - (high ? rand(500, 1100) : 1300), vy: 0, chute: 1, landed: false, ph: rand(0, 6), pop: 0, tilt: 0 }); return; }
    }
  }
  // a power buried somewhere in the field, a little under the surface, out of sight
  function hide() {
    for (let k = 0; k < 40; k++) {
      const x = rand(WW * 0.08, WW * 0.92);
      if (S.players.some((p) => Math.abs(p.x - x) < 110) || S.hidden.some((h) => Math.abs(h.x - x) < 200)) continue;
      const r = Math.random(); S.hidden.push({ x, y: groundAt(x, 0) + rand(20, 60), key: r < 0.4 ? 'heal' : r < 0.82 ? 'shield' : 'double' }); return;
    }
  }
  function dugUp(h, p) {
    S.hidden = S.hidden.filter((q) => q !== h); hide();
    p.pw[h.key]++;
    const icon = h.key === 'heal' ? '💚' : h.key === 'shield' ? '🛡️' : '🚀';
    S.fx.push({ k: 'prize', x: h.x, y: h.y, t: 0, life: 1.8, icon });
    pop(h.x, h.y - 150, h.key === 'heal' ? 'HEALTH' : h.key === 'shield' ? 'SHIELD' : 'DOUBLE MISSILE', h.key === 'double' ? '#ff7a1a' : '#1c1a2e');
    sparkle(h.x, h.y - 40, '#ffe066'); sfx.power(); updateHud();
  }
  function stepBox(b, dt) {
    if (b.pop) { b.pop += dt; return; }
    const g = groundAt(b.x, b.y - 30);
    if (b.y < g - 1) {
      // under the canopy it sinks slowly and sways; without one it drops
      b.vy = b.chute > 0.5 ? lerp(b.vy, 70, Math.min(1, dt * 2)) : b.vy + G * dt;
      b.y = Math.min(g, b.y + b.vy * dt); b.tilt = b.chute > 0.5 ? Math.sin(S.t * 1.3 + b.ph) * 0.12 : b.tilt * 0.9;
      b.x += b.chute > 0.5 ? Math.sin(S.t * 0.7 + b.ph) * 12 * dt : 0;
      if (b.y >= g) { if (!b.landed) { dust(b.x, g); sfx.thud(); } b.landed = true; b.vy = 0; }
    } else { b.y = g; b.vy = 0; b.landed = true; }
    if (b.landed) { b.chute = Math.max(0, b.chute - dt * 1.4); b.tilt *= 0.9; }
  }
  function dust(x, y) { for (let i = 0; i < 12; i++) S.fx.push({ k: 'smoke', x: x + rand(-26, 26), y: y - 4, vx: rand(-70, 70), vy: -rand(10, 50), t: 0, life: rand(0.6, 1), r: rand(8, 14), c: 210 }); }
  function nextTurn() {
    const alive = (t) => S.players.some((p) => p.team === t && !p.dead);
    if (!alive('blue') || !alive('red')) { mvShow(false); S.phase = 'over'; updateHud(); setTimeout(() => showWin(alive('blue') ? 'blue' : 'red'), 1200); return; }
    const team = !S.lastTeam || S.lastTeam === 'red' ? 'blue' : 'red';
    const mates = S.players.filter((q) => q.team === team);
    let k = S.ptr[team];
    do { k = (k + 1) % mates.length; } while (mates[k].dead);
    S.ptr[team] = k; S.lastTeam = team; S.turn = S.order.indexOf(mates[k]);
    const p = me();
    p.shield = false;            // a shield lasts until its owner's next turn
    S.double = false; S.aim = null; S.aimT = null; S.phase = 'aim'; S.follow = null;
    $('shoot').classList.remove('on');
    updateHud(); renderPowers(); mvShow(true);
    const tp = $('turnPop'); tp.style.setProperty('--c', TEAM[p.team].ring); tp.querySelector('b').textContent = `${p.name}'s turn`;
    tp.classList.add('show'); clearTimeout(S.tpT); S.tpT = setTimeout(() => tp.classList.remove('show'), 1100);
    sfx.turn();
  }

  /* ── the top: team names, health rings and names ───────── */
  function iconSvg(p) {
    const C = 2 * Math.PI * 24, k = Math.max(0, p.hp) / 100;
    const col = p.hp > 50 ? TEAM[p.team].ring : p.hp > 25 ? '#ffb020' : '#ff3b3b';
    return `<svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="27" fill="${TEAM[p.team].dark}"/>
      <circle cx="28" cy="28" r="24" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="5"/>
      <circle cx="28" cy="28" r="24" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C * k} ${C}" transform="rotate(-90 28 28)"/>
      <circle cx="28" cy="28" r="19" fill="${p.body}"/>
      <rect x="15" y="29" width="26" height="8" rx="3" fill="#2d3138"/><rect x="17" y="23" width="22" height="7" rx="2" fill="#fff" opacity=".9"/>
      <path d="M22 23 a6 6 0 0 1 12 0z" fill="#fff"/><rect x="29" y="18.5" width="13" height="3" rx="1.5" fill="#fff" transform="rotate(-20 29 20)"/>
      <text x="28" y="53" text-anchor="middle" font-family="Baloo 2,sans-serif" font-weight="800" font-size="11" fill="#fff" stroke="#000" stroke-width="2.5" paint-order="stroke">${Math.max(0, Math.ceil(p.hp))}</text></svg>`;
  }
  const hudEls = new Map();
  function buildHud() {
    hudEls.clear();
    ['blue', 'red'].forEach((t) => {
      const box = $(t === 'blue' ? 'ib' : 'ir'); box.innerHTML = '';
      S.players.filter((p) => p.team === t).forEach((p) => {
        const d = document.createElement('div'); d.className = 'pl';
        d.innerHTML = '<span></span><em class="pw"></em><b></b>'; d.querySelector('b').textContent = p.name;
        box.appendChild(d); hudEls.set(p, d);
      });
    });
    updateHud();
  }
  function updateHud() {
    S.players.forEach((p) => {
      const d = hudEls.get(p); if (!d) return;
      d.querySelector('span').innerHTML = iconSvg(p);
      d.classList.toggle('now', p === me() && S.phase !== 'over');
      d.classList.toggle('dead', p.dead);
      d.classList.toggle('shielded', p.shield);
      d.querySelector('.pw').textContent = p.dead ? '' : (p.pw.heal ? '💚' : '') + (p.pw.shield ? '🛡️' : '') + (p.pw.double ? '🚀' : '');
    });
  }
  // the powers the current player holds, as buttons
  function renderPowers() {
    const box = $('powers'), p = me(); box.innerHTML = '';
    if (!p || S.phase !== 'aim' || POSTER) return;
    const add = (key, icon, cls, use) => {
      if (!p.pw[key]) return;
      const b = document.createElement('button'); b.className = cls; b.innerHTML = `${icon}${p.pw[key] > 1 ? `<i>${p.pw[key]}</i>` : ''}`;
      b.onclick = () => { if (S.phase === 'aim') { ac(); use(b); } };
      box.appendChild(b);
    };
    add('heal', '💚', '', () => { p.pw.heal--; p.hp = Math.min(100, p.hp + 30); pop(p.x, p.y - 110, '+30', '#1fa84a'); sfx.power(); sparkle(p.x, p.y - 40, '#7dff9a'); updateHud(); renderPowers(); });
    add('shield', '🛡️', '', () => { p.pw.shield--; p.shield = true; sfx.shield(); updateHud(); renderPowers(); });
    add('double', '🚀', 'rare' + (S.double ? ' on' : ''), () => { S.double = !S.double; sfx.tap(); renderPowers(); });
    if (S.double) { const on = box.querySelector('.rare'); if (on) on.classList.add('on'); }
  }

  /* ── aiming: pull back anywhere, the dots show the start of the path ── */
  let drag = null;
  cv.addEventListener('pointerdown', (e) => { ac(); if (S.phase !== 'aim') return; drag = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } });
  cv.addEventListener('pointermove', (e) => {
    if (!drag || S.phase !== 'aim') return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, L = Math.hypot(dx, dy);
    if (L < 18) return;
    const p = me();
    let a = Math.atan2(-dy, -dx);
    // the barrel can't point into the ground
    if (Math.sin(a) > 0.15) a = Math.atan2(-0.15, Math.cos(a));
    S.aimT = { a, pull: clamp((L - 18) / Math.min(400, innerWidth * 0.5), 0.05, 1) };
    if (!S.aim) { p.aim = a; p.pull = S.aimT.pull; }
    S.aim = true; $('shoot').classList.add('on');
  });
  const endDrag = () => { drag = null; };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  $('shoot').addEventListener('click', () => { if (S.phase === 'aim' && S.aim) fire(); });
  S.move = 0;
  [['mvL', -1], ['mvR', 1]].forEach(([id, d]) => {
    const b = $(id);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); ac(); if (S.phase === 'aim') { S.move = d; try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } } });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => b.addEventListener(ev, () => { if (S.move === d) S.move = 0; }));
  });
  const mvShow = (on) => { ['mvL', 'mvR'].forEach((id) => { $(id).style.display = on && !POSTER ? '' : 'none'; }); };
  mvShow(false);
  const area = (p) => p.team === 'blue' ? [110, WW / 2 - 330] : [WW / 2 + 330, WW - 110];
  function drive(p, dt) {
    S.vel = lerp(S.vel || 0, S.move * 165, Math.min(1, dt * 6));   // eases in and out, never jerks
    if (Math.abs(S.vel) < 1) { S.vel = 0; return; }
    const [a, b] = area(p), nx = clamp(p.x + S.vel * dt, a, b);
    // too steep a wall (a crater side) stops the tank
    if (groundAt(nx + Math.sign(S.vel) * 40, p.y - 60) < p.y - 30) { S.vel = 0; return; }
    p.roll += (nx - p.x) / 6.5; p.x = nx;
    if (Math.random() < dt * 18) S.fx.push({ k: 'smoke', x: p.x - Math.sign(S.vel) * 50, y: p.y - 4, vx: -S.vel * 0.2, vy: -rand(10, 30), t: 0, life: 0.8, r: rand(6, 10), c: 200 });
  }

  // the gun's pivot, in the turret's mantlet, turned with the hull's tilt
  const pivot = (p) => { const c = Math.cos(p.tilt), sn = Math.sin(p.tilt), lx = p.face * 22, ly = -54; return { x: p.x + lx * c - ly * sn, y: p.y + lx * sn + ly * c }; };
  const muzzle = (p) => { const q = pivot(p); return { x: q.x + Math.cos(p.aim) * 74, y: q.y + Math.sin(p.aim) * 74 }; };
  function fire() {
    const p = me(); S.phase = 'fly'; $('shoot').classList.remove('on'); $('powers').innerHTML = ''; mvShow(false); S.move = 0; S.vel = 0;
    const n = S.double ? 2 : 1;
    if (S.double) p.pw.double--;
    S.salvo = { left: n, hits: 0, by: p };
    for (let i = 0; i < n; i++) setTimeout(() => launch(p, i), i * 380);
    updateHud();
  }
  function launch(p, i) {
    const m = muzzle(p), v = lerp(VMIN, VMAX, p.pull);
    const s = { x: m.x, y: m.y, vx: Math.cos(p.aim) * v, vy: Math.sin(p.aim) * v, by: p, trail: [], t: 0, k: i, dead: false };
    S.shells.push(s); S.follow = s; p.recoil = 1; S.shake = Math.max(S.shake, 4);
    for (let j = 0; j < 14; j++) S.fx.push({ k: 'smoke', x: m.x, y: m.y, vx: Math.cos(p.aim) * rand(40, 160) + rand(-40, 40), vy: Math.sin(p.aim) * rand(40, 160) + rand(-50, 10), t: 0, life: rand(0.7, 1.2), r: rand(10, 20), c: 200 });
    S.fx.push({ k: 'flash', x: m.x, y: m.y, t: 0, life: 0.12, r: 34 });
    sfx.fire();
  }
  function stepShell(s, dt) {
    const N = 4, h = dt / N;
    for (let k = 0; k < N && !s.dead; k++) {
      s.vy += G * h; s.x += s.vx * h; s.y += s.vy * h; s.t += h;
      // a mystery box it flies through gives its power to the shooter
      S.boxes.forEach((b) => { if (!b.pop && Math.abs(s.x - b.x) < 30 && s.y > b.y - 50 && s.y < b.y + 4) openBox(b, s.by); });
      if (s.x < -200 || s.x > WW + 200 || s.y > WH) { s.dead = true; shellGone(s, false); return; }
      const hitTank = S.players.find((q) => !q.dead && q !== s.by && Math.abs(s.x - q.x) < 58 && s.y > q.y - 64 && s.y < q.y + 4);
      if (hitTank || solid(s.x, s.y)) { s.dead = true; explode(s.x, s.y, s); return; }
    }
    s.trail.push({ x: s.x, y: s.y }); if (s.trail.length > 26) s.trail.shift();
    if (Math.random() < 0.6) S.fx.push({ k: 'smoke', x: s.x, y: s.y, vx: rand(-15, 15), vy: rand(-25, 0), t: 0, life: rand(0.6, 1), r: rand(5, 9), c: 225 });
  }
  function explode(x, y, s) {
    dig(x, y, BLAST);
    S.shake = 16; sfx.boom();
    // fire, smoke and flying earth
    S.fx.push({ k: 'flash', x, y, t: 0, life: 0.18, r: 120 });
    S.fx.push({ k: 'ball', x, y, t: 0, life: 0.65, r: 118 });
    for (let i = 0; i < 26; i++) { const a = rand(0, Math.PI * 2), v = rand(60, 320); S.fx.push({ k: 'fire', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, t: 0, life: rand(0.35, 0.7), r: rand(14, 30) }); }
    for (let i = 0; i < 22; i++) { const a = rand(0, Math.PI * 2), v = rand(20, 120); S.fx.push({ k: 'smoke', x: x + rand(-30, 30), y: y + rand(-30, 20), vx: Math.cos(a) * v, vy: -rand(30, 110), t: 0, life: rand(1.4, 2.6), r: rand(20, 42), c: rand(70, 120) }); }
    for (let i = 0; i < 34; i++) { const a = rand(-Math.PI, 0), v = rand(220, 620); S.fx.push({ k: 'dirt', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rand(1, 1.8), r: rand(3, 8), c: ['#ad643b', '#8a4a2a', '#7ccd2a', '#ebcd8e', '#5b3317'][i % 5], rot: rand(0, 6), vr: rand(-12, 12) }); }
    // damage: rival tanks near the blast; teammates are always safe
    let hit = false;
    S.players.forEach((q) => {
      if (q.dead || q.team === s.by.team) return;
      if (Math.hypot(q.x - x, q.y - 30 - y) > HITR) return;
      if (q.shield) { q.shield = false; pop(q.x, q.y - 140, 'BLOCKED', '#1e9be0'); sfx.shield(); return; }
      hit = true; q.hp -= DMG; q.hurt = 1; pop(q.x, q.y - 140, `-${DMG}`, '#ff3b3b');
      if (q.hp <= 0) setTimeout(() => destroy(q), 250);
    });
    // a box caught in the blast pops open too
    S.hidden.slice().forEach((h) => { if (Math.hypot(h.x - x, h.y - y) < BLAST + 26) dugUp(h, s.by); });
    updateHud();
    shellGone(s, hit);
  }
  function destroy(q) {
    q.dead = true; q.hp = 0; q.smoke = 1; S.shake = 22; sfx.boom(); sfx.boom(0.12);
    dig(q.x, q.y + 6, 44);
    for (let i = 0; i < 40; i++) { const a = rand(0, Math.PI * 2), v = rand(80, 420); S.fx.push({ k: 'fire', x: q.x, y: q.y - 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: 0, life: rand(0.5, 0.9), r: rand(18, 36) }); }
    for (let i = 0; i < 10; i++) S.fx.push({ k: 'dirt', x: q.x, y: q.y - 20, vx: rand(-380, 380), vy: rand(-620, -260), t: 0, life: 1.8, r: rand(5, 9), c: '#3a3d44', rot: 0, vr: rand(-14, 14) });
    updateHud();
  }
  function shellGone(s, hit) {
    if (hit) S.salvo.hits++;
    S.salvo.left--;
    if (S.salvo.left <= 0) { S.phase = 'hold'; S.hold = 1.7; S.follow = { x: s.x, y: s.y, stop: true }; }
  }
  function openBox(b, p) {
    b.pop = 0.001;
    const r = Math.random(), key = r < 0.4 ? 'heal' : r < 0.8 ? 'shield' : 'double';
    p.pw[key]++;
    pop(b.x, b.y - 80, key === 'heal' ? '💚 HEALTH' : key === 'shield' ? '🛡️ SHIELD' : '🚀🚀 DOUBLE MISSILE', key === 'double' ? '#ff7a1a' : '#1c1a2e');
    sparkle(b.x, b.y - 22, '#ffe066'); sfx.power(); updateHud();
    setTimeout(() => { S.boxes = S.boxes.filter((q) => q !== b); addBox(); }, 900);
  }
  function pop(x, y, text, c) { S.fx.push({ k: 'text', x, y, t: 0, life: 1.5, text, c }); }
  function sparkle(x, y, c) { for (let i = 0; i < 24; i++) { const a = rand(0, Math.PI * 2), v = rand(80, 300); S.fx.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, life: rand(0.5, 0.9), c }); } }

  /* ── tanks settle on the ground, and drop into new holes ── */
  function settle(p, dt) {
    const gl = groundAt(p.x - 40, p.y - 60), gr = groundAt(p.x + 40, p.y - 60), gc = groundAt(p.x, p.y - 60);
    const rest = Math.min(Math.max(gl, gr), gc + 6);
    if (rest > p.y + 1) { p.vy += G * dt; p.y = Math.min(rest, p.y + p.vy * dt); if (p.y >= rest) { if (p.vy > 300) { S.shake = Math.max(S.shake, 6); sfx.thud(); } p.vy = 0; } }
    else { p.y = lerp(p.y, rest, Math.min(1, dt * 22)); p.vy = 0; }
    p.tilt = lerp(p.tilt, clamp(Math.atan2(gr - gl, 80), -0.5, 0.5), Math.min(1, dt * 8));
  }

  /* ── camera: your tank and the field ahead while aiming, the shell while it flies ── */
  function viewScale() { return Math.max(Math.min(innerWidth / 1150, innerHeight / 720), innerHeight / 1150); }
  function updateCam(dt) {
    const p = me(); let tx = S.cam.x, ty = S.cam.y, s = viewScale(), k = 3;
    if (S.phase === 'aim' && p) {
      const foe = S.players.filter((q) => q.team !== p.team && !q.dead).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
      if (foe) { const dx = Math.abs(foe.x - p.x) + 300, top = Math.min(p.y, foe.y) - 190, bot = Math.max(p.y, foe.y) + 80;
        const fit = Math.min(s, innerWidth / dx, (innerHeight - 150) / (bot - top));
        if (fit >= 0.38) { s = fit; tx = (p.x + foe.x) / 2; ty = (top + bot) / 2 - 40 / s; }
        else { s = Math.max(0.42, Math.min(s, innerWidth / 900)); const hw = innerWidth / 2 / s; tx = p.x + p.face * hw * 0.45; ty = p.y - 160; }   // too far to fit: your tank stays in view, arrows point to the rivals
        k = 2.5; }
      else { const hw = innerWidth / 2 / s; tx = p.x + p.face * hw * 0.45; ty = p.y - 200; }
    }
    else if (S.follow && isFinite(S.follow.x)) { const f = S.follow; tx = f.x + (f.stop ? 0 : f.vx * 0.15); ty = f.y - (f.stop ? 60 : 0); s *= 0.9; k = f.stop ? 3 : 6; }
    if (S.phase === 'over') { tx = WW / 2; ty = 900; s = Math.max(innerWidth / WW, innerHeight / WH) * 1.3; k = 1; }
    S.cam.s = lerp(S.cam.s, s, Math.min(1, dt * 3));
    const hw = innerWidth / 2 / S.cam.s, hh = innerHeight / 2 / S.cam.s;
    tx = clamp(tx, hw, WW - hw); ty = clamp(ty, Math.min(hh, WH - hh), WH - hh);
    S.cam.x = lerp(S.cam.x, tx, Math.min(1, dt * k)); S.cam.y = lerp(S.cam.y, ty, Math.min(1, dt * k));
  }

  /* ── drawing ───────────────────────────────────────────── */
  let DPR = 1;
  function resize() { DPR = Math.min(window.devicePixelRatio || 1, innerWidth * innerHeight > 1.2e6 ? 1 : 1.5); cv.width = innerWidth * DPR; cv.height = innerHeight * DPR; }
  addEventListener('resize', resize); resize();
  // the Hill Race sky: soft light-blue mountains and blue hills, painted once
  const layers = {}; const MTN_W = 2400, HILL_W = 2600;
  const SPR = {};
  function sprite(stops) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), gr = g.createRadialGradient(48, 48, 0, 48, 48, 48); stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 96, 96); return c; }
  SPR.fire = sprite([[0, 'rgba(255,250,210,1)'], [0.35, 'rgba(255,190,70,.95)'], [0.7, 'rgba(240,90,20,.55)'], [1, 'rgba(200,40,10,0)']]);
  SPR.ball = sprite([[0, 'rgba(255,255,235,1)'], [0.38, 'rgba(255,214,90,1)'], [0.78, 'rgba(255,120,30,.92)'], [1, 'rgba(200,40,10,0)']]);
  SPR.flash = sprite([[0, 'rgba(255,255,230,1)'], [1, 'rgba(255,220,120,0)']]);
  SPR.smokeL = sprite([[0, 'rgba(235,235,235,.9)'], [0.6, 'rgba(225,225,225,.5)'], [1, 'rgba(220,220,220,0)']]);
  SPR.smokeD = sprite([[0, 'rgba(95,90,88,.9)'], [0.6, 'rgba(90,85,82,.5)'], [1, 'rgba(80,76,74,0)']]);
  const blit = (img, x, y, r, a) => { if (a <= 0.01) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(img, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; };
  function paintLayers() {
    const per = (P) => (x, k, ph) => Math.sin(2 * Math.PI * k * x / P + ph);
    const hills = (Wd, Hd, top, c0, c1, rim) => { const c = document.createElement('canvas'); c.width = Wd; c.height = Hd; const g = c.getContext('2d');
      g.beginPath(); g.moveTo(0, Hd); for (let x = 0; x <= Wd; x += 4) g.lineTo(x, top(x)); g.lineTo(Wd, Hd); g.closePath();
      const gr = g.createLinearGradient(0, 30, 0, Hd); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fill();
      g.beginPath(); for (let x = 0; x <= Wd; x += 4) x ? g.lineTo(x, top(x) + 1.5) : g.moveTo(x, top(x) + 1.5); g.lineWidth = 3; g.strokeStyle = rim; g.stroke();
      return c; };
    const fm = per(MTN_W), fh = per(HILL_W);
    layers.mtn = hills(MTN_W, 200, (x) => 100 - 40 * fm(x, 3, 0.4) - 18 * fm(x, 7, 1.3), '#b3daf6', '#cbe7fa', 'rgba(255,255,255,.35)');
    layers.hill = hills(HILL_W, 200, (x) => 130 - 34 * fh(x, 4, 0.5) - 14 * fh(x, 9, 2.2), '#7fbbe8', '#a3d0f2', 'rgba(255,255,255,.35)');
    // a few soft clouds
    layers.cloud = (() => { const c = document.createElement('canvas'); c.width = 360; c.height = 150; const g = c.getContext('2d'); g.fillStyle = '#fff';
      [[90, 95, 50], [160, 70, 62], [235, 92, 48], [290, 105, 34], [60, 110, 30]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); g.fillRect(60, 100, 240, 40); return c; })();
  }
  function drawBackdrop() {
    const W = innerWidth, H = innerHeight;
    const hy = clamp(H * 0.8 - (S.cam.y - 950) * S.cam.s * 0.3, H * 0.5, H * 0.97);
    const sky = ctx.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, '#4daef0'); sky.addColorStop(0.7, '#8fd0f7'); sky.addColorStop(1, '#cdeeff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hy + 2);
    const k = Math.max(1, H / 600);
    const tile = (c, Wd, off, y) => { const w = Wd * k, h = 200 * k; let x = -((off * k) % w); if (x > 0) x -= w; for (; x < W; x += w) ctx.drawImage(c, x, y, w + 1, h); };
    tile(layers.mtn, MTN_W, S.cam.x * S.cam.s * 0.08, hy - 196 * k);
    tile(layers.hill, HILL_W, S.cam.x * S.cam.s * 0.14, hy - 196 * k);
    const field = ctx.createLinearGradient(0, hy, 0, hy + 260); field.addColorStop(0, '#a8e05a'); field.addColorStop(1, '#8fd145');
    ctx.fillStyle = field; ctx.fillRect(0, hy - 2, W, H);
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function shade(hex, f) { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => clamp(Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f), 0, 255)); return `rgb(${c})`; }
  function drawTank(p) {
    const dead = p.dead, body = dead ? '#4a4d55' : p.body, f = p.face;
    const hi = shade(body, 0.28), mid = body, lo = shade(body, -0.28), edge = shade(body, -0.55);
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(40,25,10,.28)'; ctx.beginPath(); ctx.ellipse(0, 2, 66, 9, 0, 0, 7); ctx.fill();
    ctx.rotate(p.tilt);
    if (p.hurt > 0 && !dead) ctx.translate(Math.sin(S.t * 70) * 3 * p.hurt, 0);
    // the gun barrel, behind the turret, at its own angle
    ctx.save(); ctx.rotate(-p.tilt); const q = pivot(p); ctx.translate(q.x - p.x, q.y - p.y); ctx.rotate(p.aim);
    const rc = -p.recoil * 12, bgr = ctx.createLinearGradient(0, -4, 0, 4); bgr.addColorStop(0, dead ? '#55585e' : '#5d636d'); bgr.addColorStop(0.5, dead ? '#3d4046' : '#3a3f47'); bgr.addColorStop(1, '#1f2329');
    ctx.fillStyle = bgr; rr(rc, -4, 66, 8, 3); ctx.fill();
    ctx.fillStyle = '#2a2e35'; rr(rc + 28, -5.5, 12, 11, 4); ctx.fill();          // fume extractor
    ctx.fillStyle = '#23272d'; rr(rc + 63, -6.5, 12, 13, 2); ctx.fill();          // muzzle brake
    ctx.fillStyle = '#111'; ctx.fillRect(rc + 66, -6.5, 2, 13); ctx.fillRect(rc + 70, -6.5, 2, 13);
    ctx.restore();
    ctx.scale(f, 1);
    // tracks: the belt round the wheels, with tread links that run as it drives
    const tr = ((p.roll * 9) % 8 + 8) % 8;
    ctx.fillStyle = '#26292e'; ctx.beginPath(); ctx.moveTo(-50, -27); ctx.lineTo(50, -27); ctx.arc(50, -14, 13, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-50, -1); ctx.arc(-50, -14, 13, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3b3f46'; for (let x = -52 + tr * f; x < 52; x += 8) { ctx.fillRect(x, -3, 5, 3); ctx.fillRect(x, -28, 5, 2.5); }
    // road wheels, drive sprocket and idler, turning with the tracks
    const wheel = (x, y, r, teeth) => {
      ctx.fillStyle = '#1c1f23'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      const wg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r); wg.addColorStop(0, '#9aa1ab'); wg.addColorStop(1, '#5b616b');
      ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(x, y, r - 2, 0, 7); ctx.fill();
      ctx.strokeStyle = '#3a3f47'; ctx.lineWidth = 1.8; ctx.beginPath();
      for (let j = 0; j < (teeth ? 6 : 5); j++) { const a = p.roll * f + j * Math.PI * 2 / (teeth ? 6 : 5); ctx.moveTo(x + Math.cos(a) * 2.5, y + Math.sin(a) * 2.5); ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3)); }
      ctx.stroke(); ctx.fillStyle = '#2d3138'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
    };
    for (let i = 0; i < 6; i++) wheel(-38 + i * 15.2, -11, 8.5);
    wheel(52, -16, 7.5, true); wheel(-52, -16, 7.5, true);
    // side skirt over the top of the tracks
    ctx.fillStyle = lo; ctx.beginPath(); ctx.moveTo(-60, -33); ctx.lineTo(58, -33); ctx.lineTo(62, -24); ctx.lineTo(-58, -24); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.stroke(); for (let x = -40; x < 60; x += 20) { ctx.beginPath(); ctx.moveTo(x, -32); ctx.lineTo(x + 1, -25); ctx.stroke(); }
    // the hull: sloped front armour, flat deck
    const hg = ctx.createLinearGradient(0, -48, 0, -32); hg.addColorStop(0, hi); hg.addColorStop(1, mid);
    ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(-60, -33); ctx.lineTo(-56, -46); ctx.lineTo(30, -47); ctx.lineTo(60, -36); ctx.lineTo(58, -33); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.moveTo(30, -47); ctx.lineTo(60, -36); ctx.lineTo(55, -35); ctx.lineTo(28, -44); ctx.fill();   // light on the front slope
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(53, -37, 2.5, 0, 7); ctx.fill();                   // headlight
    ctx.fillStyle = '#3a3f47'; rr(-54, -51, 12, 5, 2); ctx.fill();                                          // exhaust box at the back
    // the turret: a low angled shape with the gun mantlet in front
    const tg2 = ctx.createLinearGradient(0, -70, 0, -46); tg2.addColorStop(0, hi); tg2.addColorStop(0.6, mid); tg2.addColorStop(1, lo);
    ctx.fillStyle = tg2; ctx.beginPath(); ctx.moveTo(-36, -47); ctx.lineTo(-32, -63); ctx.lineTo(4, -68); ctx.lineTo(22, -63); ctx.lineTo(30, -52); ctx.lineTo(24, -47); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.moveTo(-32, -63); ctx.lineTo(4, -68); ctx.lineTo(4, -65); ctx.lineTo(-31, -60); ctx.fill();
    ctx.fillStyle = lo; ctx.beginPath(); ctx.arc(22, -54, 8, 0, 7); ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.stroke();   // mantlet
    // commander's hatch and its machine gun
    ctx.fillStyle = mid; rr(-22, -74, 18, 7, 3); ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = '#2a2e35'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-8, -75); ctx.lineTo(10, -79); ctx.stroke();
    // the team badge: a white star in a ring
    if (!dead) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-10, -56, 6.5, 0, 7); ctx.fill(); ctx.fillStyle = TEAM[p.team].dark; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.2 : 5.2; ctx.lineTo(-10 + Math.cos(a) * r, -56 + Math.sin(a) * r); } ctx.fill(); }
    // antenna with a team flag
    ctx.strokeStyle = '#2a2e35'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-30, -62); ctx.lineTo(-34, -104); ctx.stroke();
    if (!dead) { ctx.fillStyle = TEAM[p.team].ring; ctx.beginPath(); ctx.moveTo(-34, -104); ctx.lineTo(-52 + Math.sin(S.t * 6) * 2, -98); ctx.lineTo(-34, -92); ctx.fill(); }
    if (dead) { ctx.fillStyle = 'rgba(15,15,15,.4)'; ctx.fillRect(-64, -80, 128, 82); }
    ctx.restore();
    if (p.shield && !dead) {
      ctx.save(); const a = 0.55 + 0.15 * Math.sin(S.t * 5), R = 92, cy = p.y - 34;
      const sg = ctx.createRadialGradient(p.x, cy, 36, p.x, cy, R); sg.addColorStop(0, 'rgba(120,220,255,0)'); sg.addColorStop(0.8, `rgba(120,220,255,${a * 0.45})`); sg.addColorStop(1, `rgba(200,245,255,${a})`);
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(p.x, cy, R, Math.PI, 0); ctx.lineTo(p.x + R, p.y + 4); ctx.lineTo(p.x - R, p.y + 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, cy, R, Math.PI, 0); ctx.stroke(); ctx.restore();
    }
  }
  function drawTag(p) {
    if (p.dead) return;
    p.shown = lerp(p.shown, Math.max(0, p.hp), 0.12);
    const x = p.x, y = p.y - 128, w = 96;
    ctx.font = '800 20px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.fillStyle = '#fff';
    ctx.strokeText(p.name, x, y - 8); ctx.fillText(p.name, x, y - 8);
    ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(x - w / 2 - 3, y - 3, w + 6, 14, 7); ctx.fill();
    ctx.fillStyle = p.hp > 50 ? TEAM[p.team].ring : p.hp > 25 ? '#ffb020' : '#ff3b3b'; rr(x - w / 2, y, w * p.shown / 100, 8, 4); ctx.fill();
    if (p === me() && S.phase === 'aim') { ctx.fillStyle = '#fff'; ctx.beginPath(); const by = y - 44 + Math.sin(S.t * 5) * 4; ctx.moveTo(x - 9, by); ctx.lineTo(x + 9, by); ctx.lineTo(x, by + 11); ctx.fill(); }
  }
  function drawAim() {
    const p = me(); if (S.phase !== 'aim' || !p || !S.aim) return;
    // the first part of the real path, as clear evenly spaced dots
    const m = muzzle(p), v = lerp(VMIN, VMAX, p.pull); let x = m.x, y = m.y, vx = Math.cos(p.aim) * v, vy = Math.sin(p.aim) * v, acc = 0;
    const n = Math.round(10 + p.pull * 20), GAP = 32; let drawn = 0;
    for (let i = 0; i < 600 && drawn < n; i++) {
      const h = 1 / 240, nx = x + vx * h, ny = y + (vy + G * h) * h; vy += G * h; acc += Math.hypot(nx - x, ny - y); x = nx; y = ny;
      if (solid(x, y)) break;
      if (acc >= GAP) { acc = 0; drawn++; const k = drawn / n, r = 7.5 - k * 3, a = 1 - k * 0.6;
        ctx.globalAlpha = a; ctx.fillStyle = 'rgba(30,20,10,.5)'; ctx.beginPath(); ctx.arc(x, y + 1.5, r + 2.5, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
        ctx.fillStyle = TEAM[p.team].ring; ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    }
  }
  function drawBox(b) {
    const sc = b.pop ? 1 + b.pop * 2.5 : 1, al = b.pop ? Math.max(0, 1 - b.pop * 3) : 1;
    ctx.save(); ctx.globalAlpha = al; ctx.translate(b.x, b.y); ctx.rotate(b.tilt); ctx.scale(sc, sc);
    // the parachute: a striped canopy and its lines, folding away once the crate lands
    if (b.chute > 0.02 && !b.pop) {
      const c = b.chute, cy = -40 - 120 * c, w = 64 * (0.35 + 0.65 * c), h = 46 * c;
      ctx.strokeStyle = 'rgba(70,60,50,.7)'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (const sx of [-1, -0.35, 0.35, 1]) { ctx.moveTo(sx * 20, -40); ctx.lineTo(sx * w, cy); } ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const x0 = -w + i * (w / 3), x1 = x0 + w / 3;
        ctx.fillStyle = i % 2 ? '#ffffff' : '#ff7a1a'; ctx.beginPath(); ctx.moveTo(x0, cy); ctx.quadraticCurveTo((x0 + x1) / 2, cy - h * 2.1 * (1 - Math.abs((x0 + x1) / 2) / (w * 1.3)), x1, cy);
        ctx.quadraticCurveTo((x0 + x1) / 2, cy - 7 * c, x0, cy); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(120,50,10,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, cy, w, 6 * c, 0, Math.PI, 0, true); ctx.stroke();
    }
    // the wooden crate with steel corners
    ctx.fillStyle = 'rgba(40,25,10,.25)'; ctx.beginPath(); ctx.ellipse(0, 1, 30, 5, 0, 0, 7); ctx.fill();
    const wg = ctx.createLinearGradient(0, -44, 0, 0); wg.addColorStop(0, '#c98d4f'); wg.addColorStop(1, '#9b6331');
    ctx.fillStyle = wg; rr(-24, -44, 48, 44, 4); ctx.fill();
    ctx.strokeStyle = '#6e4220'; ctx.lineWidth = 2; for (const y of [-33, -22, -11]) { ctx.beginPath(); ctx.moveTo(-23, y); ctx.lineTo(23, y); ctx.stroke(); }
    ctx.lineWidth = 5; ctx.strokeStyle = '#8a5a2b'; ctx.beginPath(); ctx.moveTo(-20, -40); ctx.lineTo(20, -4); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#5a3416'; rr(-24, -44, 48, 44, 4); ctx.stroke();
    ctx.fillStyle = '#9aa3ad'; for (const [x, y] of [[-24, -44], [16, -44], [-24, -8], [16, -8]]) { rr(x, y, 8, 8, 2); ctx.fill(); }
    ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(0, -22, 11, 0, 7); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#7c2d12'; ctx.stroke();
    ctx.font = '800 18px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#7c2d12'; ctx.fillText('?', 0, -20);
    ctx.textBaseline = 'alphabetic'; ctx.restore();
  }
  function drawShell(s) {
    if (s.dead) return;
    ctx.lineCap = 'round';
    for (let i = 1; i < s.trail.length; i++) { const a = s.trail[i - 1], b = s.trail[i], k = i / s.trail.length; ctx.strokeStyle = `rgba(255,${150 + k * 90},${60 + k * 120},${k * 0.55})`; ctx.lineWidth = 1 + k * 5; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx));
    const fl = 16 + Math.random() * 10;
    blit(SPR.fire, -24, 0, 14, 0.9);
    ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.moveTo(-17, -4); ctx.lineTo(-17 - fl, 0); ctx.lineTo(-17, 4); ctx.fill();
    ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.moveTo(-17, -2); ctx.lineTo(-17 - fl * 0.5, 0); ctx.lineTo(-17, 2); ctx.fill();
    // fins
    ctx.fillStyle = '#c0282f'; ctx.beginPath(); ctx.moveTo(-16, -4); ctx.lineTo(-22, -11); ctx.lineTo(-9, -4); ctx.fill(); ctx.beginPath(); ctx.moveTo(-16, 4); ctx.lineTo(-22, 11); ctx.lineTo(-9, 4); ctx.fill();
    // body and nose
    const bg = ctx.createLinearGradient(0, -5, 0, 5); bg.addColorStop(0, '#f4f6f8'); bg.addColorStop(0.5, '#c9ced5'); bg.addColorStop(1, '#7d848f');
    ctx.fillStyle = bg; rr(-17, -5, 26, 10, 3); ctx.fill();
    ctx.fillStyle = '#c0282f'; ctx.beginPath(); ctx.moveTo(9, -5); ctx.quadraticCurveTo(22, -3, 24, 0); ctx.quadraticCurveTo(22, 3, 9, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2d3138'; ctx.fillRect(-4, -5, 3, 10);
    ctx.restore();
  }
  function drawFx(dt) {
    S.fx = S.fx.filter((f) => (f.t += dt) < f.life);
    // smoke first, then fire and earth over it
    for (const f of S.fx) {
      const k = f.t / f.life;
      if (f.k === 'smoke') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - dt * 1.5; f.vy -= 20 * dt; blit(f.c < 150 ? SPR.smokeD : SPR.smokeL, f.x, f.y, f.r * (1 + k * 1.6) * 1.25, (1 - k) * 0.6 * Math.min(1, f.t / (f.c < 150 ? 0.35 : 0.05))); }
    }
    for (const f of S.fx) {
      const k = f.t / f.life;
      if (f.k === 'fire') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - dt * 3; f.vy = f.vy * (1 - dt * 3) - 60 * dt; blit(SPR.fire, f.x, f.y, f.r * (1 - k * 0.5), 1 - k); }
      else if (f.k === 'dirt') { f.vy += G * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt; if (solid(f.x, f.y) && f.vy > 0) { f.vy *= -0.25; f.vx *= 0.5; f.vr *= 0.5; } ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.fillStyle = f.c; ctx.fillRect(-f.r, -f.r * 0.7, f.r * 2, f.r * 1.4); ctx.restore(); }
      else if (f.k === 'ball') blit(SPR.ball, f.x, f.y, f.r * (0.45 + Math.sqrt(k) * 0.75), 1 - k);
      else if (f.k === 'dirt') { f.vy += G * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt; if (solid(f.x, f.y) && f.vy > 0) { f.vy *= -0.25; f.vx *= 0.5; f.vr *= 0.5; } ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.fillStyle = f.c; ctx.fillRect(-f.r, -f.r * 0.7, f.r * 2, f.r * 1.4); ctx.restore(); }
      else if (f.k === 'ball') { const r = f.r * (0.45 + Math.sqrt(k) * 0.75), a = 1 - k; const g = ctx.createRadialGradient(f.x, f.y - r * 0.1, 0, f.x, f.y, r); g.addColorStop(0, `rgba(255,255,235,${a})`); g.addColorStop(0.38, `rgba(255,214,90,${a})`); g.addColorStop(0.78, `rgba(255,120,30,${a * 0.92})`); g.addColorStop(1, 'rgba(200,40,10,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 7); ctx.fill(); }
      else if (f.k === 'flash') blit(SPR.flash, f.x, f.y, f.r, 1 - k);
      else if (f.k === 'spark') { f.vy += 300 * dt; f.x += f.vx * dt; f.y += f.vy * dt; ctx.fillStyle = f.c; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(f.x, f.y, 4, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      else if (f.k === 'prize') { const up = Math.min(1, k * 3), y = f.y - 40 - up * 110 + Math.sin(k * 9) * 4, sc = 0.6 + up * 0.6;
        ctx.globalAlpha = Math.min(1, (1 - k) * 3); blit(SPR.flash, f.x, y, 70 * sc, 0.8 * (1 - k));
        ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.font = `${Math.round(54 * sc)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(f.icon, f.x, y); ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1; }
      else if (f.k === 'text') { const y = f.y - k * 60; ctx.globalAlpha = Math.min(1, (1 - k) * 2.5); ctx.font = '800 34px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 7; ctx.strokeStyle = '#fff'; ctx.strokeText(f.text, f.x, y); ctx.fillStyle = f.c; ctx.fillText(f.text, f.x, y); ctx.globalAlpha = 1; }
    }
  }

  let last = performance.now();
  function frame(dt) {
    S.t += dt;
    if (S.phase === 'fly' || S.phase === 'hold') S.shells.forEach((s) => { if (!s.dead) stepShell(s, dt); });
    S.shells = S.shells.filter((s) => !s.dead || S.follow === s);
    S.players.forEach((p) => {
      if (S.phase === 'aim' && p === me()) {
        drive(p, dt);
        if (S.aimT) { let d = S.aimT.a - p.aim; d = Math.atan2(Math.sin(d), Math.cos(d)); p.aim += d * Math.min(1, dt * 7); p.pull += (S.aimT.pull - p.pull) * Math.min(1, dt * 7); p.face = Math.cos(p.aim) >= 0 ? 1 : -1; }
      }
      settle(p, dt); p.hurt = Math.max(0, p.hurt - dt * 1.5); p.recoil = Math.max(0, p.recoil - dt * 4);
      if (p.dead && Math.random() < dt * 14) S.fx.push({ k: 'smoke', x: p.x + rand(-14, 14), y: p.y - 40, vx: rand(-10, 10), vy: -rand(30, 60), t: 0, life: rand(1.6, 2.4), r: rand(10, 18), c: 70 });
    });
    S.boxes.forEach((b) => stepBox(b, dt));
    if (S.phase === 'hold') { S.hold -= dt; if (S.hold <= 0) { S.phase = 'next'; S.shells = []; nextTurn(); } }
    if (S.phase !== 'setup') updateCam(dt);
    S.shake *= Math.pow(0.004, dt);
  }
  function render(dt) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawBackdrop();
    if (!terr) return;
    ctx.save();
    const sx = (Math.random() - 0.5) * S.shake, sy = (Math.random() - 0.5) * S.shake;
    ctx.translate(innerWidth / 2 + sx, innerHeight / 2 + sy); ctx.scale(S.cam.s, S.cam.s); ctx.translate(-S.cam.x, -S.cam.y);
    S.boxes.forEach(drawBox);
    ctx.drawImage(terr, 0, 0, WW, WH);
    S.players.forEach(drawTank);
    S.players.forEach(drawTag);
    S.shells.forEach(drawShell);
    drawAim();
    drawFx(dt);
    ctx.restore();
    const used = [];
    if (S.phase === 'aim' && me()) S.players.forEach((q) => {
      if (q.dead || q.team === me().team) return;
      const sx = (q.x - S.cam.x) * S.cam.s + innerWidth / 2, sy = (q.y - 30 - S.cam.y) * S.cam.s + innerHeight / 2;
      if (sx > 10 && sx < innerWidth - 10 && sy > 10 && sy < innerHeight - 10) return;
      const ex = clamp(sx, 34, innerWidth - 34); let ey = clamp(sy, 120, innerHeight - 110); while (used.some((u) => Math.abs(u[0] - ex) < 60 && Math.abs(u[1] - ey) < 48)) ey -= 50; used.push([ex, ey]); const a = Math.atan2(sy - ey, sx - ex);
      ctx.save(); ctx.translate(ex, ey); ctx.fillStyle = TEAM[q.team].ring; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(4, -13); ctx.lineTo(4, 13); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.font = '800 14px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeText(q.name, -Math.cos(a) * 14, 26); ctx.fillStyle = '#fff'; ctx.fillText(q.name, -Math.cos(a) * 14, 26);
      ctx.restore();
    });
  }
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    if (S.frozen) { render(0); return; }
    frame(dt); render(dt);
  }

  /* ── sound ─────────────────────────────────────────────── */
  let AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); }
  function tone(f1, f2, dur, type = 'sine', vol = 0.1, delay = 0) { if (!AC) return; const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + 0.05); }
  function noise(dur, vol, freq, delay = 0) { if (!AC) return; const b = AC.createBuffer(1, AC.sampleRate * dur, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(AC.destination); s.start(AC.currentTime + delay); }
  const sfx = {
    fire: () => { noise(0.35, 0.5, 900); tone(140, 50, 0.3, 'sine', 0.3); },
    boom: (d = 0) => { noise(1.2, 0.7, 500, d); tone(90, 30, 0.6, 'sine', 0.4, d); },
    thud: () => { noise(0.2, 0.3, 300); tone(70, 40, 0.2, 'sine', 0.25); },
    turn: () => tone(520, 780, 0.15, 'sine', 0.06),
    tap: () => tone(700, 520, 0.08, 'triangle', 0.08),
    power: () => [660, 990, 1320].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.09, i * 0.08)),
    shield: () => { tone(1400, 700, 0.3, 'sine', 0.09); noise(0.15, 0.2, 4000); },
    win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.1, i * 0.12)),
  };

  /* ── the end ───────────────────────────────────────────── */
  function showWin(team) {
    sfx.win();
    $('wteam').textContent = `🏆 ${TEAM[team].name} wins!`; $('wteam').style.color = TEAM[team].dark;
    $('wnames').textContent = S.players.filter((p) => p.team === team).map((p) => p.name).join(' · ');
    $('over').hidden = false; $('shoot').classList.remove('on'); $('powers').innerHTML = '';
  }
  function toMenu() { mvShow(false); S.phase = 'setup'; S.players = []; $('over').hidden = true; $('tb').hidden = $('tr').hidden = true; $('shoot').classList.remove('on'); $('powers').innerHTML = ''; renderSetup(); $('setup').hidden = false; }
  $('start').onclick = () => { ac(); save(); startGame(); };
  $('again').onclick = () => { ac(); startGame(); };
  $('menu').onclick = toMenu;
  $('sback').onclick = () => { if (history.length > 1) history.back(); else location.href = '/'; };

  paintLayers(); paintGround(); renderSetup();
  requestAnimationFrame(loop);
  window.__tank = { S, startGame, setup, fire, me, frame, render, dig, explode, launch, get boxes() { return S.boxes; } };
})();
