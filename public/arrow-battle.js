/* ARROW BATTLE: stickman archers on floating islands, Team Blue against Team Red,
   1 vs 1, 2 vs 2 or 3 vs 3 on one device. Turns go Blue 1, Red 1, Blue 2, Red 2 …
   Drag anywhere to aim (the direction) and pull (the length is the power), then
   press SHOOT. The camera only shows your own side until the arrow flies.
   Damage: 3 vs 3 head 70 / body 40, 2 vs 2 head 60 / body 30, 1 vs 1 head 50 / body 20.
   The team that knocks out every rival wins. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, k) => a + (b - a) * k;

  const WW = 4200, WH = 1500;
  const G = 820, VMIN = 420, VMAX = 2050;
  const DMG = { 1: [50, 20], 2: [60, 30], 3: [70, 40], 4: [75, 45] };     // [head, body] per team size
  const TEAM = {
    blue: { name: 'Team Blue', dark: '#1f3f9e', ring: '#3d7bff', cloth: ['#2f80ff', '#00c2e0', '#7b5cff', '#22c55e'] },
    red: { name: 'Team Red', dark: '#7c1426', ring: '#ff3b4f', cloth: ['#ff2d3f', '#ff8a00', '#ff3fa4', '#facc15'] },
  };

  /* ── setup ─────────────────────────────────────────────── */
  const setup = Object.assign({ n: 3, blue: [], red: [] }, (() => { try { return JSON.parse(localStorage.getItem('gp-arrow-setup')) || {}; } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem('gp-arrow-setup', JSON.stringify(setup)); } catch (e) { /* fine */ } };
  function renderSetup() {
    const m = $('modes'); m.innerHTML = '';
    [1, 2, 3, 4].forEach((n) => { const b = document.createElement('button'); b.textContent = `${n} vs ${n}`; b.className = setup.n === n ? 'on' : ''; b.onclick = () => { setup.n = n; save(); renderSetup(); }; m.appendChild(b); });
    ['blue', 'red'].forEach((t) => {
      const box = $(t === 'blue' ? 'nb' : 'nr'); box.innerHTML = '';
      for (let i = 0; i < setup.n; i++) {
        const r = document.createElement('label'); r.className = 'nm'; r.style.setProperty('--c', TEAM[t].cloth[i]); r.style.marginBottom = '8px';
        r.innerHTML = '<i></i><input maxlength="10">';
        const inp = r.querySelector('input'); inp.placeholder = (t === 'blue' ? 'Blue' : 'Red') + (i + 1); inp.value = setup[t][i] || '';
        inp.oninput = () => { setup[t][i] = inp.value; save(); };
        box.appendChild(r);
      }
    });
  }

  /* ── state ─────────────────────────────────────────────── */
  const S = { phase: 'setup', players: [], order: [], turn: -1, arrows: [], fx: [], pops: [], cam: { x: 900, y: 800, s: 0.6 }, aim: null, fly: null, t: 0, hold: 0 };
  const me = () => S.order[S.turn];

  function islandsFor(n, side) {
    // spread over this team's half of the sky, each one at its own height
    const x0 = side === 'blue' ? 330 : WW - 330 - 1250, span = 1250, w = span / n;
    // the one furthest back stands highest and the one nearest the middle lowest,
    // so nobody stands in a teammate's way
    const heights = n === 4 ? [rand(310, 370), rand(500, 560), rand(680, 740), rand(840, 890)] : n === 3 ? [rand(330, 410), rand(580, 650), rand(830, 900)] : [rand(380, 470), rand(780, 870)];
    const isl = Array.from({ length: n }, (_, i) => {
      const x = x0 + w * i + rand(140, Math.max(160, w - 140));
      return { x, y: rand(520, 820), w: rand(190, 240), d: rand(120, 170), seed: Math.random() * 100 };
    });
    if (n > 1) isl.slice().sort((a, b) => Math.abs(b.x - WW / 2) - Math.abs(a.x - WW / 2)).forEach((q, k) => { q.y = heights[k]; });
    return isl;
  }
  function startGame() {
    $('heal').hidden = true; if (typeof closeAsk === 'function') closeAsk();
    const n = setup.n;
    S.players = [];
    ['blue', 'red'].forEach((team) => {
      const isl = islandsFor(n, team);
      for (let i = 0; i < n; i++) {
        const name = (setup[team][i] || '').trim() || (team === 'blue' ? 'Blue' : 'Red') + (i + 1);
        S.players.push({ team, i, name, cloth: TEAM[team].cloth[i], isl: isl[i], x: isl[i].x, y: isl[i].y, hp: 100, shown: 100,
          shields: 0, shieldOn: false, face: team === 'blue' ? 1 : -1, aim: team === 'blue' ? -0.2 : Math.PI + 0.2, pull: 0, dead: false, fall: null, hurt: 0, sway: Math.random() * 6 });
      }
    });
    const B = S.players.filter((p) => p.team === 'blue'), R = S.players.filter((p) => p.team === 'red');
    S.order = []; for (let i = 0; i < n; i++) S.order.push(B[i], R[i]);
    S.arrows = []; S.fx = []; S.pops = []; S.turn = -1; S.lastTeam = null; S.ptr = { blue: -1, red: -1 }; S.aim = null; S.fly = null;
    buildHud();
    document.body.classList.toggle('four', n === 4);
    $('setup').hidden = true; $('over').hidden = true; $('tb').hidden = $('tr').hidden = false;
    S.phase = 'aim';
    S.cam.x = B[0].x + 300; S.cam.y = B[0].y - 100;
    nextTurn();
  }
  function nextTurn() {
    const alive = (t) => S.players.some((p) => p.team === t && !p.dead);
    if (!alive('blue') || !alive('red')) { S.phase = 'over'; setTimeout(() => showWin(alive('blue') ? 'blue' : 'red'), 900); updateHud(); return; }
    // always one Blue turn, then one Red turn; each team takes its own living players in turn
    const team = !S.lastTeam || S.lastTeam === 'red' ? 'blue' : 'red';
    const mates = S.players.filter((q) => q.team === team);
    let k = S.ptr[team];
    do { k = (k + 1) % mates.length; } while (mates[k].dead);
    S.ptr[team] = k; S.lastTeam = team;
    S.turn = S.order.indexOf(mates[k]);
    const p = me();
    // every arrow is gone once the next turn starts, hits included
    S.arrows = [];
    S.players.forEach((q) => { q.shieldOn = false; });
    closeAsk();
    p.pull = 0; p.aim = p.team === 'blue' ? -0.2 : Math.PI + 0.2; p.face = p.team === 'blue' ? 1 : -1;
    S.aim = null; S.phase = 'aim';
    $('shoot').classList.remove('on');
    updateHud();
    sfx.turn();
  }

  /* ── the top: team names, rings of power and names ────── */
  function iconSvg(p) {
    const C = 2 * Math.PI * 24, k = p.hp / 100;
    const col = p.hp > 50 ? TEAM[p.team].ring : p.hp > 25 ? '#ffb020' : '#ff3b3b';
    return `<svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="27" fill="${TEAM[p.team].dark}"/>
      <circle cx="28" cy="28" r="24" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="5"/>
      <circle cx="28" cy="28" r="24" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C * k} ${C}" transform="rotate(-90 28 28)"/>
      <circle cx="28" cy="28" r="19" fill="${p.team === 'blue' ? '#3f7af0' : '#d23a4c'}"/>
      <clipPath id="c${p.team}${p.i}"><circle cx="28" cy="28" r="19"/></clipPath>
      <g clip-path="url(#c${p.team}${p.i})"><ellipse cx="28" cy="49" rx="15" ry="13" fill="#111"/><circle cx="28" cy="25" r="9" fill="#111"/><rect x="18" y="21" width="20" height="4" fill="${p.cloth}"/></g>
      <text x="28" y="53" text-anchor="middle" font-family="Baloo 2,sans-serif" font-weight="800" font-size="11" fill="#fff" stroke="#000" stroke-width="2.5" paint-order="stroke">${Math.ceil(p.hp)}</text></svg>`;
  }
  const hudEls = new Map();
  function buildHud() {
    ['blue', 'red'].forEach((t) => {
      const box = $(t === 'blue' ? 'ib' : 'ir'); box.innerHTML = '';
      S.players.filter((p) => p.team === t).forEach((p) => {
        const d = document.createElement('div'); d.className = 'pl';
        d.innerHTML = '<span></span><i class="sh" hidden>🛡️</i><b></b>'; d.querySelector('b').textContent = p.name;
        d.addEventListener('click', () => askShield(p));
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
      const sh = d.querySelector('.sh');
      sh.hidden = !(p.shields > 0) || p.dead;
      sh.textContent = p.shields > 1 ? '🛡️' + p.shields : '🛡️';
      d.classList.toggle('canshield', p.shields > 0 && !p.dead && canShield(p));
      d.classList.toggle('shielded', !!p.shieldOn);
    });
  }

  /* ── aiming: drag anywhere, the line shows direction and pull ── */
  let drag = null;
  cv.addEventListener('pointerdown', (e) => { ac(); if (S.phase !== 'aim' || asking) return; drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    if (!drag || S.phase !== 'aim') return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, L = Math.hypot(dx, dy);
    if (L < 10) return;
    const p = me();
    // pull back like a bow: the arrow flies the opposite way to the drag
    p.aim = Math.atan2(-dy, -dx); p.face = -dx >= 0 ? 1 : -1;
    p.pull = clamp(L / Math.min(260, innerWidth * 0.32), 0.08, 1);
    S.aim = true;
    $('shoot').classList.add('on');
  });
  const endDrag = () => { drag = null; };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  $('shoot').addEventListener('click', () => { if (S.phase === 'aim' && S.aim) shoot(); });

  const shoulder = (p) => ({ x: p.x + p.face * 2, y: p.y - 70 });
  function shoot() {
    const p = me(), sh = shoulder(p), v = lerp(VMIN, VMAX, p.pull);
    const a = { x: sh.x + Math.cos(p.aim) * 40, y: sh.y + Math.sin(p.aim) * 40, vx: Math.cos(p.aim) * v, vy: Math.sin(p.aim) * v, by: p, stuck: null, ang: p.aim, t: 0, trail: [] };
    S.arrows.push(a); S.fly = a;
    p.pull = 0; S.aim = null; S.phase = 'fly';
    $('shoot').classList.remove('on');
    sfx.twang();
  }

  /* ── hits ──────────────────────────────────────────────── */
  const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, k = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(px - ax - dx * k, py - ay - dy * k); };
  function hitPart(p, x, y) {
    if (p.dead) return null;
    if (Math.hypot(x - p.x, y - (p.y - 92)) < 15) return 'head';
    if (segDist(x, y, p.x, p.y - 34, p.x, p.y - 78) < 9) return 'body';
    if (segDist(x, y, p.x, p.y - 34, p.x - 11, p.y) < 7 || segDist(x, y, p.x, p.y - 34, p.x + 11, p.y) < 7) return 'body';
    return null;
  }
  function inIsland(isl, x, y) {
    const dx = (x - isl.x) / (isl.w / 2);
    if (Math.abs(dx) > 1 || y < isl.y - 4) return false;
    return y < isl.y + 16 + isl.d * (1 - dx * dx) * (0.75 + 0.25 * Math.cos(dx * 9 + isl.seed));
  }
  const groundY = (x) => 1340 + Math.sin(x * 0.0021) * 50 + Math.sin(x * 0.0057 + 1.3) * 22;

  function stepArrow(a, dt) {
    if (a.stuck) return;
    const n = Math.max(1, Math.ceil(Math.hypot(a.vx, a.vy) * dt / 6)), h = dt / n;
    for (let i = 0; i < n; i++) {
      a.vy += G * h;
      const x = a.x + a.vx * h, y = a.y + a.vy * h;
      a.t += h;
      for (const p of S.players) {
        if (p.team === a.by.team) continue;   // no hitting your own team
        if (p.shieldOn && !p.dead && Math.hypot(x - p.x, y - (p.y - 55)) < 74) { a.x = x; a.y = y; return blocked(a, p); }
        const part = hitPart(p, x, y);
        if (part) { a.x = x; a.y = y; return hit(a, p, part); }
      }
      for (const p of S.players) if (p.team !== a.by.team && inIsland(p.isl, x, y)) { a.x = x; a.y = y; a.stuck = { isl: true }; dust(x, y); sfx.thunk(); return islandPrize(a); }
      if (y > groundY(x)) { a.x = x; a.y = groundY(x); a.stuck = { ground: true }; dust(a.x, a.y); sfx.thunk(); return endShot(); }
      a.x = x; a.y = y;
    }
    a.ang = Math.atan2(a.vy, a.vx);
    a.trail.push({ x: a.x, y: a.y }); if (a.trail.length > 14) a.trail.shift();
    if (a.x < -400 || a.x > WW + 400 || a.y > WH + 300 || a.t > 9) { a.gone = true; endShot(); }
  }
  function hit(a, p, part) {
    const [hd, bd] = DMG[setup.n] || DMG[3];
    const dmg = part === 'head' ? hd : bd;
    a.stuck = { p, ox: a.x - p.x, oy: a.y - p.y, face: p.face };
    p.hp = Math.max(0, p.hp - dmg); p.hurt = 0.6;
    S.pops.push({ text: (part === 'head' ? '🎯 -' : '-') + dmg, x: a.x, y: a.y - 40, t: 0, c: part === 'head' ? '#ffcf3a' : '#ffffff' });
    sparks(a.x, a.y, part === 'head' ? '#ffcf3a' : '#ff5a5a', part === 'head' ? 26 : 16);
    sfx.hit(part === 'head');
    if (p.hp <= 0) {
      p.dead = true;
      p.fall = { vx: Math.cos(a.ang) * 160, vy: -260, rot: 0, vr: Math.sign(Math.cos(a.ang) || 1) * 3.2 };
      S.pops.push({ text: '💥 OUT', x: p.x, y: p.y - 150, t: 0, c: '#fff' });
    }
    updateHud();
    endShot(p.dead ? 2.2 : 1.3);
  }
  /* ── powers: an arrow in another player's island may win one ── */
  function islandPrize(a) {
    const p = a.by;
    if (Math.random() >= 0.5) return endShot();          // nothing this time
    const kind = Math.random() < 0.5 ? 'heal' : 'shield';
    sparks(a.x, a.y, kind === 'heal' ? '#4ee37a' : '#5fd0ff', 24);
    sfx.power();
    if (kind === 'shield') {
      p.shields = (p.shields || 0) + 1;
      S.pops.push({ text: '🛡️ SHIELD', x: a.x, y: a.y - 50, t: 0, c: '#9be7ff' });
      updateHud();
      return endShot(1.6);
    }
    S.pops.push({ text: '💚 +15', x: a.x, y: a.y - 50, t: 0, c: '#7dffa0' });
    const team = S.players.filter((q) => q.team === p.team && !q.dead);
    if (team.length === 1) { heal(p); return endShot(1.6); }
    // give it to yourself or to a teammate
    S.phase = 'prize';
    setTimeout(() => {
      const box = $('healWho'); box.innerHTML = '';
      team.forEach((q) => {
        const b = document.createElement('button'); b.className = 'who'; b.style.setProperty('--c', q.cloth);
        b.innerHTML = '<i></i><span></span>'; b.querySelector('span').textContent = q.name + ' · ' + Math.ceil(q.hp);
        b.onclick = () => { $('heal').hidden = true; heal(q); endShot(1.2); };
        box.appendChild(b);
      });
      $('heal').hidden = false;
    }, 700);
  }
  function heal(q) {
    q.hp = Math.min(100, q.hp + 15);
    S.pops.push({ text: '💚 +15', x: q.x, y: q.y - 150, t: 0, c: '#7dffa0' });
    sparks(q.x, q.y - 60, '#4ee37a', 18);
    updateHud();
  }
  function blocked(a, p) {
    a.gone = true;
    p.shieldOn = false; p.shields = Math.max(0, p.shields || 0);
    S.pops.push({ text: '🛡️ BLOCKED', x: p.x, y: p.y - 150, t: 0, c: '#9be7ff' });
    sparks(a.x, a.y, '#9be7ff', 26);
    sfx.block();
    updateHud();
    endShot(1.3);
  }
  // a stored shield can be used on a rival's turn, before they shoot
  const canShield = (p) => S.phase === 'aim' && me() && me().team !== p.team && !p.shieldOn;
  let asking = null;
  function askShield(p) {
    if (!(p.shields > 0) || p.dead || !canShield(p)) return;
    asking = p; $('askName').textContent = p.name; $('ask').hidden = false;
  }
  function closeAsk() { asking = null; $('ask').hidden = true; }
  $('askUse').onclick = () => {
    const p = asking; closeAsk();
    if (!p || !canShield(p) || !(p.shields > 0)) return;
    p.shields--; p.shieldOn = true; sfx.block(); updateHud();
  };
  $('askSkip').onclick = closeAsk;

  function endShot(hold = 1.1) { S.phase = 'hold'; S.hold = hold; }
  function dust(x, y) { for (let i = 0; i < 12; i++) S.fx.push({ k: 'dust', x, y, vx: rand(-90, 90), vy: rand(-140, -20), t: 0, r: rand(4, 9) }); }
  function sparks(x, y, c, n) { for (let i = 0; i < n; i++) { const a = rand(0, Math.PI * 2), v = rand(80, 360); S.fx.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, c }); } }

  /* ── camera: your own side while aiming, the arrow while it flies ── */
  function viewScale() { return Math.max(Math.min(innerWidth / 1500, innerHeight / 980), innerHeight / 1500); }
  function updateCam(dt) {
    const p = me(); let tx = S.cam.x, ty = S.cam.y, s = viewScale(), k = 3;
    if (S.phase === 'aim' && p) {
      // the shooter on one side of the screen, looking out over their own half only
      const hw = innerWidth / 2 / s;
      tx = p.x + p.face * hw * 0.42; ty = p.y - 90;
      // never let the other team's half show while aiming
      if (p.team === 'blue') tx = Math.min(tx, WW / 2 - hw - 40); else tx = Math.max(tx, WW / 2 + hw + 40);
    } else if ((S.phase === 'fly' || S.phase === 'hold') && S.fly) {
      const a = S.fly; tx = a.x + (a.stuck ? 0 : a.vx * 0.12); ty = a.y; s *= 0.92; k = a.stuck ? 3 : 7;
      if (a.stuck && a.stuck.p) { tx = a.stuck.p.x; ty = a.stuck.p.y - 90; }
    } else if (S.phase === 'over' || S.phase === 'setup') { tx = WW / 2; ty = 820; s = Math.max(innerWidth / WW, innerHeight / WH) * 1.4; k = 1; }
    S.cam.s = lerp(S.cam.s, s, Math.min(1, dt * 3));
    const hw = innerWidth / 2 / S.cam.s, hh = innerHeight / 2 / S.cam.s;
    tx = clamp(tx, hw, WW - hw); ty = clamp(ty, Math.min(hh, WH - hh), WH - hh);
    S.cam.x = lerp(S.cam.x, tx, Math.min(1, dt * k)); S.cam.y = lerp(S.cam.y, ty, Math.min(1, dt * k));
  }

  /* ── the painted world ─────────────────────────────────── */
  let DPR = 1;
  function resize() { DPR = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * DPR; cv.height = innerHeight * DPR; }
  addEventListener('resize', resize); resize();

  // the Hill Race sky: soft light-blue mountains and blue hills, painted once
  const layers = {};
  const MTN_W = 2400, HILL_W = 2600;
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
  }

  // the near ground and the islands, painted once in world space
  let worldCv = null;
  function paintWorld() {
    // the Hill Race ground: brown dirt with darker layers under a scalloped grass band
    worldCv = document.createElement('canvas'); worldCv.width = WW / 2; worldCv.height = WH / 2;
    const g = worldCv.getContext('2d'); g.scale(0.5, 0.5); g.lineJoin = 'round';
    const line = (off, scallop) => { g.beginPath(); for (let x = 0; x <= WW; x += 5) { const y = groundY(x) + off + (scallop ? 7 * Math.sqrt(Math.abs(Math.sin(x * Math.PI / 34))) : 0); x ? g.lineTo(x, y) : g.moveTo(x, y); } };
    line(10); g.lineTo(WW, WH + 20); g.lineTo(0, WH + 20); g.closePath(); g.fillStyle = '#ad643b'; g.fill();
    line(90); g.lineWidth = 46; g.strokeStyle = '#9c5733'; g.stroke();
    line(200); g.lineWidth = 70; g.strokeStyle = '#96522f'; g.stroke();
    g.beginPath(); for (let x = 0; x <= WW; x += 5) x ? g.lineTo(x, groundY(x) - 8) : g.moveTo(x, groundY(x) - 8);
    for (let x = WW; x >= 0; x -= 5) g.lineTo(x, groundY(x) + 34 + 7 * Math.sqrt(Math.abs(Math.sin(x * Math.PI / 34))));
    g.closePath(); g.fillStyle = '#7ccd2a'; g.fill();
    line(34, true); g.lineWidth = 3.5; g.strokeStyle = '#3f7a17'; g.stroke();
    line(-4); g.lineWidth = 9; g.strokeStyle = '#a6e43c'; g.stroke();
  }
  function islandPath(g, isl) {
    const { x, y, w, d, seed } = isl;
    g.beginPath(); g.moveTo(x - w / 2, y + 8);
    for (let k = 0; k <= 24; k++) {
      const dx = -1 + k / 12, yy = y + 16 + d * (1 - dx * dx) * (0.75 + 0.25 * Math.cos(dx * 9 + seed));
      g.lineTo(x + dx * w / 2, yy);
    }
    g.closePath();
  }
  function drawIsland(isl) {
    const g = ctx;
    islandPath(g, isl);
    const rg = g.createLinearGradient(0, isl.y, 0, isl.y + isl.d + 16); rg.addColorStop(0, '#9b6b4a'); rg.addColorStop(1, '#5c3c2e');
    g.fillStyle = rg; g.fill();
    g.save(); g.clip();
    g.strokeStyle = 'rgba(40,20,10,.25)'; g.lineWidth = 3;
    for (let k = 0; k < 5; k++) { const xx = isl.x - isl.w / 2 + (k + 0.5) * isl.w / 5; g.beginPath(); g.moveTo(xx, isl.y + 20); g.lineTo(xx + Math.sin(isl.seed + k) * 14, isl.y + isl.d * 0.9); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(isl.x - isl.w / 2, isl.y + 14, isl.w * 0.35, isl.d);
    g.restore();
    // a thick mossy top hanging over the edge
    g.fillStyle = '#5f9e2f';
    g.beginPath(); g.ellipse(isl.x, isl.y + 6, isl.w / 2 + 10, 18, 0, 0, Math.PI * 2); g.fill();
    for (let k = 0; k < 9; k++) { const xx = isl.x - isl.w / 2 + k * isl.w / 8; g.beginPath(); g.ellipse(xx, isl.y + 18, 9, 10 + (k * 7 + isl.seed) % 9, 0, 0, Math.PI); g.fill(); }
    g.fillStyle = '#86c943'; g.beginPath(); g.ellipse(isl.x, isl.y + 1, isl.w / 2 + 4, 13, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#b4e86a'; g.beginPath(); g.ellipse(isl.x - isl.w * 0.12, isl.y - 3, isl.w * 0.3, 5, 0, 0, Math.PI * 2); g.fill();
    // tufts of grass
    g.strokeStyle = '#4f8a2a'; g.lineWidth = 3;
    for (let k = 0; k < 7; k++) { const xx = isl.x - isl.w * 0.4 + k * isl.w * 0.13; g.beginPath(); g.moveTo(xx, isl.y + 2); g.lineTo(xx - 4, isl.y - 9); g.moveTo(xx + 3, isl.y + 2); g.lineTo(xx + 6, isl.y - 7); g.stroke(); }
  }

  function drawBackdrop() {
    const W = innerWidth, H = innerHeight;
    // the horizon sits where the far field meets the mountains, moving gently with the camera
    const hy = clamp(H * 0.84 - (S.cam.y - 900) * S.cam.s * 0.3, H * 0.55, H * 0.97);
    const sky = ctx.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, '#4daef0'); sky.addColorStop(0.7, '#8fd0f7'); sky.addColorStop(1, '#cdeeff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hy + 2);
    const k = Math.max(1, H / 600);
    const tile = (c, Wd, off, y) => { const w = Wd * k, h = 200 * k; let x = -((off * k) % w); if (x > 0) x -= w; for (; x < W; x += w) ctx.drawImage(c, x, y, w + 1, h); };
    tile(layers.mtn, MTN_W, S.cam.x * S.cam.s * 0.08, hy - 196 * k);
    tile(layers.hill, HILL_W, S.cam.x * S.cam.s * 0.14, hy - 196 * k);
    const field = ctx.createLinearGradient(0, hy, 0, hy + 260);
    field.addColorStop(0, '#a8e05a'); field.addColorStop(1, '#8fd145');
    ctx.fillStyle = field; ctx.fillRect(0, hy - 2, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, hy - 2, W, 3);
  }

  /* ── the stickman archer ───────────────────────────────── */
  function drawArcher(p) {
    const g = ctx;
    g.save(); g.translate(p.x, p.y);
    if (p.fall) g.rotate(p.fall.rot);
    if (p.hurt > 0) g.translate(Math.sin(S.t * 60) * 3 * p.hurt, 0);
    const ink = '#15131f';
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = ink; g.fillStyle = ink;
    const breathe = Math.sin(S.t * 2.4 + p.sway) * 1.2;
    // legs in an archer's stance
    g.lineWidth = 7;
    g.beginPath(); g.moveTo(0, -34); g.lineTo(-6 * p.face, -17); g.lineTo(-13 * p.face, 0); g.stroke();
    g.beginPath(); g.moveTo(0, -34); g.lineTo(9 * p.face, -18); g.lineTo(13 * p.face, 0); g.stroke();
    // body
    g.lineWidth = 8; g.beginPath(); g.moveTo(0, -34); g.lineTo(p.face * 2, -78 + breathe); g.stroke();
    // a colored sash on the chest
    g.strokeStyle = p.cloth; g.lineWidth = 5; g.beginPath(); g.moveTo(-6, -74 + breathe); g.lineTo(7, -50); g.stroke();
    // head
    const hy = -93 + breathe;
    g.fillStyle = ink; g.beginPath(); g.arc(p.face * 2, hy, 14, 0, Math.PI * 2); g.fill();
    // the headband, with its tails flying out behind
    g.save(); g.beginPath(); g.arc(p.face * 2, hy, 14, 0, Math.PI * 2); g.clip();
    g.fillStyle = p.cloth; g.fillRect(-16, hy - 7, 36, 7); g.restore();
    g.strokeStyle = p.cloth; g.lineWidth = 4;
    for (let k = 0; k < 2; k++) {
      const w = Math.sin(S.t * 7 + k * 1.7 + p.sway) * 5, bx = -p.face * 11;
      g.beginPath(); g.moveTo(bx, hy - 4); g.quadraticCurveTo(bx - p.face * 12, hy - 6 + w + k * 6, bx - p.face * (24 - k * 4), hy - 1 + w * 1.4 + k * 7); g.stroke();
    }
    // eyes: a white slit on the facing side
    g.fillStyle = '#fff'; g.fillRect(p.face > 0 ? 5 : -12, hy + 1, 7, 2.5);
    // arms, bow and arrow, turned to the aim
    if (!p.fall) {
      g.save(); g.translate(p.face * 2, -70 + breathe);
      g.rotate(p.aim); if (Math.cos(p.aim) < 0) g.scale(1, -1);
      const pull = p === me() && S.phase === 'aim' ? p.pull : 0;
      const hand = 14 - pull * 14;
      g.strokeStyle = ink; g.lineWidth = 6;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(30, 0); g.stroke();                  // bow arm
      g.beginPath(); g.moveTo(0, 0); g.lineTo(hand * 0.5, -9); g.lineTo(hand, 0); g.stroke();  // draw arm
      // the bow
      g.strokeStyle = '#7a4a22'; g.lineWidth = 5;
      g.beginPath(); g.arc(10, 0, 24, -1.15, 1.15); g.stroke();
      g.strokeStyle = '#c98a4a'; g.lineWidth = 2; g.beginPath(); g.arc(10, 0, 24, -1.0, 1.0); g.stroke();
      g.fillStyle = p.cloth; g.fillRect(29, -5, 6, 10);
      const tx = 10 + 24 * Math.cos(1.15), ty = 24 * Math.sin(1.15);
      g.strokeStyle = '#f2efe6'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(tx, -ty); g.lineTo(hand, 0); g.lineTo(tx, ty); g.stroke();
      if (p === me() && S.phase === 'aim') drawArrowShape(g, hand, 0, 0, p.cloth, 52);
      g.restore();
      // a quiver on the back
      g.save(); g.translate(-p.face * 9, -66); g.rotate(-p.face * 0.4);
      g.fillStyle = '#6b3f1f'; g.fillRect(-4, -16, 8, 26);
      g.strokeStyle = p.cloth; g.lineWidth = 2; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(k * 3, -16); g.lineTo(k * 3, -24); g.stroke(); }
      g.restore();
    }
    g.restore();
  }
  function drawArrowShape(g, x, y, ang, col, len = 52) {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.strokeStyle = '#6b4423'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(len - 8, 0); g.stroke();
    g.fillStyle = '#c7ccd6'; g.beginPath(); g.moveTo(len + 4, 0); g.lineTo(len - 9, -5); g.lineTo(len - 9, 5); g.closePath(); g.fill();
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(-8, -6); g.lineTo(6, -1); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, 0); g.lineTo(-8, 6); g.lineTo(6, 1); g.closePath(); g.fill();
    g.restore();
  }
  function drawArrow(a) {
    let x = a.x, y = a.y, ang = a.ang;
    if (a.stuck && a.stuck.p) { const p = a.stuck.p; if (p.fall) return; x = p.x + a.stuck.ox; y = p.y + a.stuck.oy; }
    if (!a.stuck) {
      for (let i = 1; i < a.trail.length; i++) { const u = a.trail[i - 1], v = a.trail[i]; ctx.strokeStyle = `rgba(255,255,255,${0.5 * i / a.trail.length})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke(); }
    }
    // the tip sits at (x, y); the shaft trails back along the angle (sunk in a little when stuck)
    const len = 52, sink = a.stuck ? 14 : 0;
    drawArrowShape(ctx, x - Math.cos(ang) * (len + 4 - sink), y - Math.sin(ang) * (len + 4 - sink), ang, a.by.cloth, len);
  }
  function drawAimLine() {
    const p = me(); if (!p || S.phase !== 'aim' || !S.aim) return;
    const sh = shoulder(p), L = 70 + p.pull * 230;
    const x0 = sh.x + Math.cos(p.aim) * 60, y0 = sh.y + Math.sin(p.aim) * 60, x1 = x0 + Math.cos(p.aim) * L, y1 = y0 + Math.sin(p.aim) * L;
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 5; ctx.setLineDash([16, 12]); ctx.lineDashOffset = -S.t * 40; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fff'; ctx.translate(x1, y1); ctx.rotate(p.aim); ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -11); ctx.lineTo(-8, 11); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawShield(p) {
    const x = p.x, y = p.y - 55, r = 72 + Math.sin(S.t * 4) * 2;
    const g = ctx.createRadialGradient(x, y, r * 0.55, x, y, r);
    g.addColorStop(0, 'rgba(120,220,255,0)'); g.addColorStop(0.8, 'rgba(120,220,255,.25)'); g.addColorStop(1, 'rgba(180,240,255,.7)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(220,250,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r - 10, -2.4 + S.t, -1.6 + S.t); ctx.stroke();
  }
  function drawTag(p) {
    if (p.dead) return;
    const x = p.x, y = p.y - 132 + Math.sin(S.t * 3 + p.sway) * 2;
    ctx.font = '800 17px "Baloo 2", sans-serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(p.name).width + 18;
    ctx.fillStyle = TEAM[p.team].dark; roundRect(x - w / 2, y - 18, w, 24, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(p.name, x, y + 1);
    ctx.fillStyle = TEAM[p.team].ring; ctx.beginPath(); ctx.moveTo(x - 9, y + 9); ctx.lineTo(x + 9, y + 9); ctx.lineTo(x, y + 20); ctx.closePath(); ctx.fill();
  }
  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function drawFx(dt) {
    for (let i = S.fx.length - 1; i >= 0; i--) {
      const f = S.fx[i]; f.t += dt;
      if (f.k === 'spark') { f.vy += 700 * dt; f.x += f.vx * dt; f.y += f.vy * dt; const k = f.t / 0.55; if (k >= 1) { S.fx.splice(i, 1); continue; } ctx.globalAlpha = 1 - k; ctx.fillStyle = f.c; ctx.fillRect(f.x - 3, f.y - 3, 6, 6); ctx.globalAlpha = 1; }
      else { f.vy += 200 * dt; f.x += f.vx * dt; f.y += f.vy * dt; const k = f.t / 0.7; if (k >= 1) { S.fx.splice(i, 1); continue; } ctx.fillStyle = `rgba(160,120,90,${0.6 * (1 - k)})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1 + k), 0, Math.PI * 2); ctx.fill(); }
    }
    for (let i = S.pops.length - 1; i >= 0; i--) {
      const q = S.pops[i]; q.t += dt; const k = q.t / 1.4; if (k >= 1) { S.pops.splice(i, 1); continue; }
      const sc = k < 0.12 ? k / 0.12 * 1.2 : 1;
      ctx.save(); ctx.translate(q.x, q.y - k * 60); ctx.scale(sc, sc); ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
      ctx.font = '800 40px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 7; ctx.strokeStyle = '#1a1030'; ctx.strokeText(q.text, 0, 0); ctx.fillStyle = q.c; ctx.fillText(q.text, 0, 0);
      ctx.restore();
    }
  }

  /* ── loop ──────────────────────────────────────────────── */
  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.033, (now - last) / 1000); last = now; S.t += dt;
    if (S.phase === 'fly') S.arrows.forEach((a) => stepArrow(a, dt));
    S.players.forEach((p) => {
      p.hurt = Math.max(0, p.hurt - dt);
      if (p.fall) { p.fall.vy += G * dt; p.x += p.fall.vx * dt; p.y += p.fall.vy * dt; p.fall.rot += p.fall.vr * dt; }
    });
    if (S.phase === 'hold') { S.hold -= dt; if (S.hold <= 0) { S.phase = 'next'; nextTurn(); } }
    if (S.phase !== 'setup') updateCam(dt);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawBackdrop();
    if (!S.players.length && S.phase === 'setup') return;
    ctx.save();
    ctx.translate(innerWidth / 2, innerHeight / 2); ctx.scale(S.cam.s, S.cam.s); ctx.translate(-S.cam.x, -S.cam.y);
    ctx.drawImage(worldCv, 0, 0, WW, WH);
    S.players.forEach((p) => drawIsland(p.isl));
    S.arrows.forEach((a) => { if (a.stuck && !a.stuck.p && !a.gone) drawArrow(a); });
    S.players.forEach((p) => { if (p.y < WH + 300) drawArcher(p); });
    S.players.forEach((p) => { if (p.shieldOn && !p.dead) drawShield(p); });
    S.arrows.forEach((a) => { if (!a.gone && (!a.stuck || a.stuck.p)) drawArrow(a); });
    S.players.forEach(drawTag);
    drawAimLine();
    drawFx(dt);
    ctx.restore();
  }

  /* ── sound ─────────────────────────────────────────────── */
  let AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); }
  function tone(f1, f2, dur, type = 'sine', vol = 0.1, delay = 0) { if (!AC) return; const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + 0.05); }
  function noise(dur, vol, freq) { if (!AC) return; const b = AC.createBuffer(1, AC.sampleRate * dur, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(AC.destination); s.start(); }
  const sfx = {
    twang: () => { tone(180, 90, 0.25, 'triangle', 0.12); noise(0.2, 0.25, 3000); },
    thunk: () => { noise(0.12, 0.4, 700); tone(160, 70, 0.1, 'square', 0.05); },
    hit: (head) => { tone(head ? 900 : 500, 150, 0.25, 'square', 0.08); noise(0.15, 0.35, 1600); if (head) tone(1320, 1320, 0.15, 'triangle', 0.08, 0.08); },
    turn: () => tone(520, 780, 0.15, 'sine', 0.06),
    power: () => [660, 990, 1320].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.09, i * 0.08)),
    block: () => { tone(1400, 700, 0.25, 'sine', 0.09); noise(0.15, 0.2, 4000); },
    win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.1, i * 0.12)),
  };

  /* ── the end ───────────────────────────────────────────── */
  function showWin(team) {
    sfx.win();
    $('wteam').textContent = `🏆 ${TEAM[team].name} wins!`;
    $('wteam').style.color = TEAM[team].dark;
    $('wnames').textContent = S.players.filter((p) => p.team === team).map((p) => p.name).join(' · ');
    $('over').hidden = false; $('shoot').classList.remove('on');
  }
  function toMenu() { S.phase = 'setup'; S.players = []; $('over').hidden = true; $('tb').hidden = $('tr').hidden = true; $('shoot').classList.remove('on'); renderSetup(); $('setup').hidden = false; }
  $('start').onclick = () => { ac(); save(); startGame(); };
  $('again').onclick = () => { ac(); startGame(); };
  $('menu').onclick = toMenu;
  $('sback').onclick = () => { if (history.length > 1) history.back(); else location.href = '/'; };

  paintLayers(); paintWorld(); renderSetup();
  requestAnimationFrame(loop);
  window.__arrow = { S, islandHit: () => { const p = me(), t = S.players.find((q) => q.team !== p.team); const a = { x: t.isl.x, y: t.isl.y + 30, vx: 0, vy: 0, by: p, stuck: { isl: true }, ang: 0, t: 0, trail: [] }; S.arrows.push(a); S.fly = a; S.phase = 'fly'; islandPrize(a); }, shootAt: (ang, pull) => { const p = me(); p.aim = ang; p.pull = pull; p.face = Math.cos(ang) >= 0 ? 1 : -1; S.aim = true; shoot(); } };
})();
