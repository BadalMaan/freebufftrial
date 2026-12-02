/* ══════════════════════════════════════════════════════════
   Ludo Garden — Global Punjabi Classes
   2–5 players · 2 characters each · no safe cells ·
   punisher stones throw you back, booster stones push you on
   ══════════════════════════════════════════════════════════ */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let SPEED = 115;
/* short dramatic beats shrink when the board is played in fast-forward */
const pause = (ms) => sleep(Math.min(ms, SPEED * 2));

/* ── the six characters ───────────────────────────────────── */
const HEROES = [
  { id: 'pirate',   name: 'Pirate',    skin: '#f7c9a2', cloth: '#e0574b', dark: '#b23a30', pants: '#3b4c72', shoe: '#2a2f45', hair: '#2f2a28' },
  { id: 'astro',    name: 'Astronaut', skin: '#f7c9a2', cloth: '#4f83d6', dark: '#3560a8', pants: '#3f6cbb', shoe: '#2c4d88', hair: '#33507a' },
  { id: 'robot',    name: 'Robot',     skin: '#d5e6f5', cloth: '#9fb4c9', dark: '#71889e', pants: '#7f93a8', shoe: '#4d5f72', hair: '#3d5468' },
  { id: 'zombie',   name: 'Zombie',    skin: '#b7dd97', cloth: '#7dbb52', dark: '#5d9639', pants: '#557a45', shoe: '#3f5b34', hair: '#3f6b2f' },
  { id: 'princess', name: 'Princess',  skin: '#fbd3b4', cloth: '#f272a6', dark: '#cf4a7f', pants: '#f7a9c8', shoe: '#b8356a', hair: '#7a4a2a' },
  { id: 'ninja',    name: 'Ninja',     skin: '#f0c39c', cloth: '#3d4a63', dark: '#283246', pants: '#333e54', shoe: '#1f2733', hair: '#1f2733' }
];

function heroSVG(idx) {
  const h = HEROES[idx % HEROES.length];
  const face = `
    <ellipse cx="18.4" cy="17.3" rx="2.05" ry="2.45" fill="#fff"/>
    <ellipse cx="25.6" cy="17.3" rx="2.05" ry="2.45" fill="#fff"/>
    <circle cx="18.8" cy="17.7" r="1.15" fill="#243b2c"/>
    <circle cx="26" cy="17.7" r="1.15" fill="#243b2c"/>
    <circle cx="18.4" cy="17.1" r=".42" fill="#fff"/>
    <circle cx="25.6" cy="17.1" r=".42" fill="#fff"/>
    <path d="M19.7 21.6 q2.3 1.7 4.6 0" stroke="#243b2c" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".55"/>
    <ellipse cx="15.9" cy="20.6" rx="1.7" ry="1" fill="#ef8f9e" opacity=".35"/>
    <ellipse cx="28.1" cy="20.6" rx="1.7" ry="1" fill="#ef8f9e" opacity=".35"/>`;

  const gear = {
    pirate: `
      <path d="M11 12.4 q11 -7 22 0 l-.8 3.6 q-10.2 -4.2 -20.4 0 z" fill="${h.dark}"/>
      <path d="M11 12.4 q11 -7 22 0" stroke="#fff" stroke-width=".7" fill="none" opacity=".45"/>
      <path d="M11.4 13.4 l4.4 1.4" stroke="#2f2a28" stroke-width="1"/>
      <path d="M26.4 14.6 l5.6 1.8" stroke="#2f2a28" stroke-width="1"/>
      <path d="M25.9 14.5 a3.2 3.2 0 1 0 .1 0 z" fill="#2f2a28"/>`,
    astro: `
      <circle cx="22" cy="16.8" r="13.4" fill="#ffffff" opacity=".28" stroke="#eaf2fb" stroke-width="3.4"/>
      <circle cx="22" cy="16.8" r="13.4" fill="none" stroke="#cddcec" stroke-width=".8"/>
      <path d="M13.5 12.6 q8.5 -6 17 0 q-1.5 8.4 -8.5 8.6 q-7 -.2 -8.5 -8.6 z" fill="#bfe4ff" opacity=".35"/>
      <path d="M15 11.4 q7 -4.6 14 0" stroke="#fff" stroke-width="1.6" fill="none" opacity=".85" stroke-linecap="round"/>`,
    robot: `
      <rect x="10.4" y="6.4" width="23.2" height="9" rx="4.5" fill="#c3d6e8"/>
      <rect x="10.4" y="6.4" width="23.2" height="4" rx="2" fill="#e2edf8"/>
      <path d="M22 6.4 V2.6" stroke="#8fa4bd" stroke-width="1.2" stroke-linecap="round"/>
      <circle cx="22" cy="2.2" r="1.7" fill="#ffb03a"/>
      <rect x="16.6" y="22.2" width="10.8" height="1.8" rx=".9" fill="#6b8199"/>
      <circle cx="11.4" cy="16.8" r="2" fill="#8fa4bd"/><circle cx="32.6" cy="16.8" r="2" fill="#8fa4bd"/>`,
    zombie: `
      <path d="M12 11.6 q3 -7 10 -6.4 q7 .4 9.6 6 q-4-2.6-9.8-2.4 q-6 .2-9.8 2.8 z" fill="${h.hair}"/>
      <path d="M20.4 20.4 v2.6 M24 20.4 v2.6 M17.4 22 h10.4" stroke="#3d5c2a" stroke-width=".9" stroke-linecap="round"/>
      <path d="M30.4 15.4 l2.4 -1.6" stroke="#3d5c2a" stroke-width=".9" stroke-linecap="round"/>`,
    princess: `
      <path d="M11.6 15.4 q-1.6 8.4 3 12 q-2.4-6 1-10 z" fill="${h.hair}"/>
      <path d="M32.4 15.4 q1.6 8.4 -3 12 q2.4-6 -1-10 z" fill="${h.hair}"/>
      <path d="M11.8 10.4 q10 -5 20.4 0 q-1 2.4-2 3.4 q-8 -3.4-16.4 0 q-1-1-2-3.4 z" fill="${h.hair}"/>
      <path d="M14.6 6.8 l2 3.6 l2.4-4.4 l2.4 4.4 l2.2-4 l2.2 4 l2.4-4.4 l2.4 4.4 l2-3.6 l.6 4.2 q-10 4-19.8 0 z" fill="#ffcd4d" stroke="#e0a92a" stroke-width=".6"/>
      <circle cx="22" cy="8.8" r="1" fill="#ff86b0"/>`,
    ninja: `
      <path d="M11 17.4 q0-12.4 11-12.4 q11 0 11 12.4 q-1.6-3.4-4.4-5.2 q-6.6 2.6-13.2 0 q-2.8 1.8-4.4 5.2 z" fill="${h.hair}"/>
      <rect x="10.6" y="19.4" width="22.8" height="6.6" rx="3" fill="#283246"/>
      <path d="M10.6 21.2 q11.4 -1.6 22.8 0" stroke="#4d5a74" stroke-width=".7" fill="none"/>`
  }[h.id] || '';

  return `<svg viewBox="0 0 44 58" aria-hidden="true">
    <ellipse cx="22" cy="54.6" rx="11.4" ry="3" fill="rgba(40,70,40,.26)"/>
    <rect x="14.6" y="38.4" width="6.2" height="12.8" rx="3" fill="${h.pants}"/>
    <rect x="23.2" y="38.4" width="6.2" height="12.8" rx="3" fill="${h.pants}"/>
    <ellipse cx="17.6" cy="52" rx="4" ry="2.5" fill="${h.shoe}"/>
    <ellipse cx="26.4" cy="52" rx="4" ry="2.5" fill="${h.shoe}"/>
    <rect x="7.8" y="26.4" width="5.8" height="15" rx="2.9" fill="${h.cloth}" transform="rotate(9 10.7 26.4)"/>
    <rect x="30.4" y="26.4" width="5.8" height="15" rx="2.9" fill="${h.cloth}" transform="rotate(-9 33.3 26.4)"/>
    <circle cx="9.4" cy="42.6" r="2.9" fill="${h.skin}"/>
    <circle cx="34.6" cy="42.6" r="2.9" fill="${h.skin}"/>
    <path d="M13.4 26.6 q8.6 -3.2 17.2 0 l2.4 14 q-11 3.6 -22 0 z" fill="${h.cloth}"/>
    <path d="M22 24.6 q4.8 .4 8.6 2 l2.4 14 q-5.6 1.8 -11 2 z" fill="${h.dark}" opacity=".5"/>
    <path d="M15.6 28.4 q6.4 -2 12.8 0" stroke="#fff" stroke-width=".9" fill="none" opacity=".28"/>
    <circle cx="22" cy="16.6" r="11" fill="${h.skin}"/>
    ${face}
    <path d="M14.6 11.6 q3.6 -4 9 -4" stroke="#fff" stroke-width="1.5" fill="none" opacity=".4" stroke-linecap="round"/>
    ${gear}
  </svg>`;
}

/* ── board constants ──────────────────────────────────────── */
/* red · green · yellow · blue — the four classic quadrants */
const PALETTE = [
  { c: '#e9433f', d: '#b32a27', tint: '#ffe3e2' },
  { c: '#2fa457', d: '#1c7a3d', tint: '#e2f7e7' },
  { c: '#e8c02f', d: '#b8930f', tint: '#fdf5d5' },
  { c: '#3b9ee6', d: '#2172b3', tint: '#e2f1fd' }
];

/* the classic 15 x 15 ludo map, clockwise, 52 track squares */
const RING_CELLS = [
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  [7, 0],
  [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
  [14, 7],
  [14, 8], [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
  [7, 14],
  [6, 14], [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  [0, 7],
  [0, 6]
];

/* each colour owns the five squares that lead from the track into the centre */
const HOME_LANES = [
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]]
];
const YARDS = [{ col: 0, row: 0 }, { col: 9, row: 0 }, { col: 9, row: 9 }, { col: 0, row: 9 }];
const STARTS = [0, 13, 26, 39];

const RING_END = 50;                 // last track square on a player's own route
const HOME_POS = RING_END + 6;       // 56 — 51 track squares + 5 home squares + centre
const PUNISH = new Set([5, 18, 31, 44]);
const BOOST = new Set([9, 22, 35, 48]);
const STARS = new Set([8, 21, 34, 47]);

const state = {
  players: [],
  turn: 0,
  phase: 'idle',        // idle | roll | rolling | pick | moving | over
  diceCount: 1,
  sixStreak: 0,
  pending: 0,
  pendingSix: false,
  started: false
};

let L = null;
let busy = false;
let forcedDice = null;   // set by the automated checks only

/* ══ geometry ═════════════════════════════════════════════ */
function computeLayout() {
  const board = $('#board');
  const w = board.clientWidth, h = board.clientHeight;
  if (w < 80 || h < 80) return null;
  const size = Math.min(w, h) - Math.max(8, Math.min(w, h) * 0.02);
  const cell = size / 15;
  const ox = (w - size) / 2, oy = (h - size) / 2;
  const at = (col, row) => ({ x: ox + (col + 0.5) * cell, y: oy + (row + 0.5) * cell });

  const paths = STARTS.map((s, i) => {
    const p = [];
    for (let k = 0; k <= RING_END; k++) p.push(at(...RING_CELLS[(s + k) % RING_CELLS.length]));
    HOME_LANES[i].forEach((c) => p.push(at(c[0], c[1])));
    p.push(at(7, 7));
    return p;
  });

  return { w, h, size, cell, ox, oy, at, path: paths, cr: cell * 0.5 };
}

function ringIndexOf(plIdx, p) {
  return p >= 0 && p <= RING_END ? (STARTS[plIdx] + p) % RING_CELLS.length : -1;
}

/* ══ board art ════════════════════════════════════════════ */
function starPath(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.44 : r;
    const A = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + Math.cos(A) * rad).toFixed(2)},${(cy + Math.sin(A) * rad).toFixed(2)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="none" stroke="#c6c0ad" stroke-width="${Math.max(1, r * 0.2)}" stroke-linejoin="round"/>`;
}

function paintBoard() {
  if (!L) return;
  const { w, h, cell, ox, oy } = L;
  const X = (c) => ox + c * cell;
  const Y = (r) => oy + r * cell;
  const mid = (c, r) => ({ x: X(c) + cell / 2, y: Y(r) + cell / 2 });
  const out = [];

  out.push(`<defs><filter id="boardShadow" x="-15%" y="-15%" width="130%" height="130%">
    <feDropShadow dx="0" dy="${cell * 0.12}" stdDeviation="${cell * 0.16}" flood-color="#3d5a35" flood-opacity=".22"/>
  </filter></defs>`);

  /* the white plate the whole map sits on */
  out.push(`<rect x="${X(0) - cell * 0.16}" y="${Y(0) - cell * 0.16}" width="${cell * 15.32}" height="${cell * 15.32}" rx="${cell * 0.42}" fill="#fffdf6" filter="url(#boardShadow)"/>`);

  const sq = (c, r, fill, stroke, extra) =>
    `<rect x="${X(c)}" y="${Y(r)}" width="${cell}" height="${cell}" fill="${fill}" stroke="${stroke}" stroke-width="${Math.max(0.7, cell * 0.03)}"/>${extra || ''}`;

  /* the four yards with their pegs */
  YARDS.forEach((yd, i) => {
    const pal = PALETTE[i];
    const x = X(yd.col), y = Y(yd.row), s = cell * 6;
    out.push(`<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${cell * 0.5}" fill="${pal.c}"/>`);
    out.push(`<rect x="${x + cell * 0.8}" y="${y + cell * 0.8}" width="${s - cell * 1.6}" height="${s - cell * 1.6}" rx="${cell * 0.4}" fill="#fffdf7" stroke="${pal.d}" stroke-width="${cell * 0.05}" stroke-opacity=".35"/>`);
    [[2.05, 2.05], [3.95, 2.05], [2.05, 3.95], [3.95, 3.95]].forEach((peg) => {
      const px = x + peg[0] * cell, py = y + peg[1] * cell;
      const r = cell * 0.42;
      /* the classic pin-shaped pegs, like the printed board */
      out.push(`<path d="M${px} ${py + r} C${px - r * 0.85} ${py + r * 0.15} ${px - r} ${py - r * 0.25} ${px - r} ${py - r * 0.4} A${r} ${r} 0 1 1 ${px + r} ${py - r * 0.4} C${px + r} ${py - r * 0.25} ${px + r * 0.85} ${py + r * 0.15} ${px} ${py + r} Z" fill="${pal.c}" stroke="${pal.d}" stroke-width="${cell * 0.06}"/>`);
      out.push(`<circle cx="${px}" cy="${py - r * 0.42}" r="${r * 0.5}" fill="#fffdf7"/>`);
      out.push(`<circle cx="${px}" cy="${py - r * 0.42}" r="${r * 0.22}" fill="${pal.c}"/>`);
    });
  });

  /* the 52 track squares */
  RING_CELLS.forEach((pos, i) => {
    const c = pos[0], r = pos[1];
    const owner = STARTS.indexOf(i);
    let fill = '#fffdf7', stroke = '#dad4c4', extra = '';
    if (STARS.has(i)) fill = '#f7f5ec';
    if (owner >= 0) { fill = PALETTE[owner].c; stroke = PALETTE[owner].d; }
    if (STARS.has(i)) { const p = mid(c, r); extra += starPath(p.x, p.y, cell * 0.32); }
    if (PUNISH.has(i)) { const p = mid(c, r); fill = '#ffe7d8'; stroke = '#e2a37c'; extra += `<text x="${p.x}" y="${p.y}" font-size="${cell * 0.58}" text-anchor="middle" dominant-baseline="central">🌀</text>`; }
    if (BOOST.has(i)) { const p = mid(c, r); fill = '#ddf1ff'; stroke = '#8dc3e2'; extra += `<text x="${p.x}" y="${p.y}" font-size="${cell * 0.58}" text-anchor="middle" dominant-baseline="central">🚀</text>`; }
    out.push(sq(c, r, fill, stroke, extra));
  });

  /* arrows pointing into each colour's home lane */
  [[0, 7, 0], [7, 0, 90], [14, 7, 180], [7, 14, 270]].forEach((arrow) => {
    const p = mid(arrow[0], arrow[1]);
    const s = cell * 0.26;
    out.push(`<g transform="translate(${p.x} ${p.y}) rotate(${arrow[2]})">
      <path d="M${-s} ${-s} L${s * 0.6} 0 L${-s} ${s}" fill="none" stroke="#8e8878" stroke-width="${cell * 0.08}" stroke-linecap="round" stroke-linejoin="round"/>
    </g>`);
  });

  /* the home columns */
  HOME_LANES.forEach((lane, i) => {
    lane.forEach((c) => out.push(sq(c[0], c[1], PALETTE[i].c, PALETTE[i].d)));
  });

  /* centre, split into the four coloured triangles */
  const x0 = X(6), y0 = Y(6), s3 = cell * 3, mx = x0 + s3 / 2, my = y0 + s3 / 2;
  out.push(`<polygon points="${x0},${y0} ${x0 + s3},${y0} ${mx},${my}" fill="${PALETTE[1].c}"/>`);
  out.push(`<polygon points="${x0 + s3},${y0} ${x0 + s3},${y0 + s3} ${mx},${my}" fill="${PALETTE[2].c}"/>`);
  out.push(`<polygon points="${x0 + s3},${y0 + s3} ${x0},${y0 + s3} ${mx},${my}" fill="${PALETTE[3].c}"/>`);
  out.push(`<polygon points="${x0},${y0 + s3} ${x0},${y0} ${mx},${my}" fill="${PALETTE[0].c}"/>`);
  out.push(`<rect x="${x0}" y="${y0}" width="${s3}" height="${s3}" fill="none" stroke="#c6c0ad" stroke-width="${Math.max(0.8, cell * 0.04)}"/>`);

  $('#art').setAttribute('viewBox', `0 0 ${w} ${h}`);
  $('#art').setAttribute('preserveAspectRatio', 'xMidYMid meet');
  $('#art').innerHTML = out.join('');
}

/* ══ characters on the board ═════════════════════════════ */
function buildTokens() {
  const wrap = $('#tokens');
  wrap.innerHTML = '';
  state.players.forEach((pl, i) => {
    pl.els = [];
    pl.tokens.forEach((_, ti) => {
      const el = document.createElement('div');
      el.className = 'tok';
      el.dataset.pl = i;
      el.dataset.tk = ti;
      el.style.setProperty('--pc', PALETTE[i].c);
      el.innerHTML = `<span class="tok-base"></span>${heroSVG(pl.hero)}`;
      el.addEventListener('click', () => onTokenClick(i, ti));
      wrap.appendChild(el);
      pl.els[ti] = el;
    });
  });
}

function placeToken(pi, ti, snap) {
  if (!L) return;
  const pl = state.players[pi];
  const el = pl.els[ti];
  if (!el) return;
  const p = pl.tokens[ti];
  const pos = L.path[pi][p];
  let dx = 0, dy = 0;
  if (pl.tokens[1 - ti] === p) {
    dx = (ti === 0 ? -1 : 1) * L.cr * 0.5;
    dy = (ti === 0 ? -1 : 1) * L.cr * 0.1;
  }
  if (snap) el.classList.add('snap');
  el.style.transform = `translate3d(${pos.x + dx}px, ${pos.y + dy}px, 0) translate(-50%, -78%)`;
  if (snap) requestAnimationFrame(() => el.classList.remove('snap'));
}

function placeAll(snap) {
  state.players.forEach((pl, i) => pl.tokens.forEach((_, ti) => placeToken(i, ti, snap)));
}

function layoutAll(snap) {
  L = computeLayout();
  if (!L) return;
  $('#board').style.setProperty('--cr', `${L.cr}px`);
  paintBoard();
  placeAll(snap);
}

/* ══ turn UI ═════════════════════════════════════════════ */
function updateUI() {
  const pl = state.players[state.turn];
  if (!pl) return;
  const pal = PALETTE[state.turn];
  const card = $('#turnCard');
  card.style.setProperty('--pc', pal.c);
  card.style.setProperty('--pc-d', pal.d);
  card.style.setProperty('--tint', pal.tint);
  $('#turnName').textContent = pl.name;
  $('#turnAvatar').innerHTML = heroSVG(pl.hero);
  $('#btnRoll').disabled = state.phase !== 'roll';
  if (state.phase === 'roll') {
    $('#rollNum').textContent = 'ROLL';
    $('#rollSub').textContent = state.diceCount === 1 ? '1 die' : '2 dice';
  }

  $('#playersBox').innerHTML = state.players.map((p, i) => {
    const home = p.tokens.filter((v) => v === HOME_POS).length;
    return `<div class="pl-row${i === state.turn ? ' turn' : ''}" style="--pc:${PALETTE[i].c};--tint:${PALETTE[i].tint}">
      <span class="pl-dot"></span>
      <span class="pl-av">${heroSVG(p.hero)}</span>
      <span class="pl-name">${esc(p.name)}</span>
      <span class="pl-home"><i class="${home > 0 ? 'done' : ''}"></i><i class="${home > 1 ? 'done' : ''}"></i></span>
    </div>`;
  }).join('');

  $$('.tok').forEach((el) => el.classList.remove('can'));
  if (state.phase === 'pick') {
    pl.tokens.forEach((p, ti) => { if (p < HOME_POS) pl.els[ti].classList.add('can'); });
  }
  state.players.forEach((p, i) => p.tokens.forEach((v, ti) => p.els[ti] && p.els[ti].classList.toggle('lift', i === state.turn)));
}

/* ══ dice ════════════════════════════════════════════════ */
async function roll() {
  if (busy || state.phase !== 'roll') return;
  busy = true;
  state.phase = 'rolling';
  const btn = $('#btnRoll');
  btn.disabled = true;
  const pl = state.players[state.turn];

  const dice = [];
  for (let i = 0; i < state.diceCount; i++) dice.push(forcedDice ? forcedDice[i % forcedDice.length] : rnd(1, 6));
  const total = dice.reduce((s, v) => s + v, 0);

  btn.classList.add('rolling');
  for (let i = 0; i < 8; i++) {
    $('#rollNum').textContent = String(rnd(1, 6));
    await sleep(Math.min(52, SPEED));
  }
  btn.classList.remove('rolling');
  $('#rollNum').textContent = String(total);
  $('#rollSub').textContent = dice.length > 1 ? dice.join(' + ') : '1 die';

  const six = dice.includes(6);
  const movable = pl.tokens.map((p, ti) => ({ p, ti })).filter((o) => o.p < HOME_POS);

  if (!movable.length) {
    await pause(320);
    await endTurn({ six, captured: false });
    busy = false;
    return;
  }
  if (movable.length === 1 || movable[0].p === movable[1].p) {
    await pause(240);
    const res = await moveToken(movable[0].ti, total);
    await endTurn({ six, captured: res.captured });
    busy = false;
    return;
  }
  state.pending = total;
  state.pendingSix = six;
  state.phase = 'pick';
  updateUI();
  busy = false;
}

function onTokenClick(pi, ti) {
  if (pi !== state.turn || state.phase !== 'pick') return;
  pickToken(ti);
}

async function pickToken(ti) {
  if (busy || state.phase !== 'pick') return;
  busy = true;
  const total = state.pending, six = state.pendingSix;
  state.phase = 'moving';
  const res = await moveToken(ti, total);
  await endTurn({ six, captured: res.captured });
  busy = false;
}

async function jump(pi, ti, delta) {
  const pl = state.players[pi];
  const to = Math.max(0, Math.min(HOME_POS, pl.tokens[ti] + delta));
  const dir = to > pl.tokens[ti] ? 1 : -1;
  pl.els[ti].classList.add('lift');
  while (pl.tokens[ti] !== to) {
    pl.tokens[ti] += dir;
    placeToken(pi, ti);
    await sleep(SPEED * 0.72);
  }
}

function captureAt(pi, ring) {
  if (ring < 0) return false;
  let hit = false;
  state.players.forEach((op, oi) => {
    if (oi === pi) return;
    op.tokens.forEach((p, ti) => {
      if (p > 0 && p <= RING_END && ringIndexOf(oi, p) === ring) {
        op.tokens[ti] = 0;
        placeToken(oi, ti);
        const el = op.els[ti];
        if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
        hit = true;
      }
    });
  });
  return hit;
}

async function moveToken(ti, steps) {
  state.phase = 'moving';
  const pi = state.turn, pl = state.players[pi];
  const from = pl.tokens[ti];
  const target = Math.min(HOME_POS, from + steps);
  pl.els[ti].classList.add('lift');

  for (let p = from + 1; p <= target; p++) {
    pl.tokens[ti] = p;
    placeToken(pi, ti);
    await sleep(SPEED);
  }

  let captured = false;
  if (pl.tokens[ti] <= RING_END) {
    captured = captureAt(pi, ringIndexOf(pi, pl.tokens[ti]));
  }

  /* punisher / booster stone under the character */
  if (pl.tokens[ti] <= RING_END) {
    const r = ringIndexOf(pi, pl.tokens[ti]);
    const el = pl.els[ti];
    if (PUNISH.has(r)) {
      el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
      await pause(150);
      await jump(pi, ti, -rnd(1, 6));
    } else if (BOOST.has(r)) {
      el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
      await pause(150);
      await jump(pi, ti, rnd(5, 11));
    }
    if (pl.tokens[ti] <= RING_END) {
      captured = captureAt(pi, ringIndexOf(pi, pl.tokens[ti])) || captured;
    }
  }

  if (pl.tokens[ti] === HOME_POS) pl.els[ti].classList.add('home');
  updateUI();
  return { captured };
}

async function endTurn({ six, captured }) {
  await pause(180);
  const pi = state.turn, pl = state.players[pi];
  if (pl.tokens.filter((p) => p === HOME_POS).length >= 2) { finish(pi); return; }

  let extra = Boolean(six || captured);
  if (six) {
    state.sixStreak += 1;
    if (state.sixStreak >= 3) { state.sixStreak = 0; extra = false; }
  } else {
    state.sixStreak = 0;
  }

  if (extra) {
    state.phase = 'roll';
    updateUI();
    return;
  }
  state.turn = (state.turn + 1) % state.players.length;
  state.phase = 'roll';
  updateUI();
}

function finish(pi) {
  state.phase = 'over';
  const pl = state.players[pi], pal = PALETTE[pi];
  const card = $('#resCard');
  card.style.setProperty('--pc', pal.c);
  card.style.setProperty('--tint', pal.tint);
  $('#resAv').innerHTML = heroSVG(pl.hero);
  $('#resName').textContent = pl.name;
  $('#result').classList.add('show');
  updateUI();
}

/* ══ setup ═══════════════════════════════════════════════ */
let playerCount = 2;
const DICE_KEY = 'ludo_dice_v1';

function readNames() {
  return $$('#nameGrid input').map((inp, i) => inp.value.trim() || `Player ${i + 1}`);
}

function renderNames(names) {
  const grid = $('#nameGrid');
  grid.innerHTML = '';
  for (let i = 0; i < playerCount; i++) {
    const card = document.createElement('label');
    card.className = 'name-card';
    card.style.setProperty('--pc', PALETTE[i].c);
    const value = names && names[i] ? names[i] : `Player ${i + 1}`;
    card.innerHTML = `<span class="nc-avatar">${heroSVG(i)}</span><input maxlength="12" value="${esc(value)}" placeholder="Player ${i + 1}"/>`;
    grid.appendChild(card);
  }
}

function startGame() {
  const names = readNames();
  state.players = names.map((name, i) => ({ name, hero: i, tokens: [0, 0], els: [] }));
  state.turn = 0;
  state.phase = 'roll';
  state.sixStreak = 0;
  state.started = true;
  busy = false;
  $('#result').classList.remove('show');
  $('#setup').classList.remove('active');
  $('#play').classList.add('active');
  buildTokens();
  layoutAll(true);
  updateUI();
}

function backToSetup() {
  state.players = [];
  state.phase = 'idle';
  state.started = false;
  $('#result').classList.remove('show');
  $('#play').classList.remove('active');
  $('#setup').classList.add('active');
  renderNames([]);
}

/* ══ wiring ══════════════════════════════════════════════ */
$$('#countRow .mini-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const names = readNames();
    playerCount = Number(btn.dataset.count);
    $$('#countRow .mini-btn').forEach((b) => b.classList.toggle('on', b === btn));
    $('#countLabel').textContent = `${playerCount} players`;
    renderNames(names);
  });
});

$$('#diceMode .mini-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.diceCount = Number(btn.dataset.dice);
    $$('#diceMode .mini-btn').forEach((b) => b.classList.toggle('on', b === btn));
    try { localStorage.setItem(DICE_KEY, String(state.diceCount)); } catch { /* ignore */ }
  });
});

$('#btnStart').addEventListener('click', startGame);
$('#btnRoll').addEventListener('click', () => { if (state.phase === 'roll') roll(); });
$('#btnAgain').addEventListener('click', backToSetup);
$('#btnFull').addEventListener('click', () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.().catch(() => {});
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && state.phase === 'roll') { e.preventDefault(); roll(); }
});

let rzTimer = 0;
const relayout = () => {
  clearTimeout(rzTimer);
  rzTimer = setTimeout(() => { if (state.started && L) layoutAll(false); }, 120);
};
window.addEventListener('resize', relayout);

/* ── boot ───────────────────────────────────────────────── */
try {
  const saved = Number(localStorage.getItem(DICE_KEY) || '1');
  if (saved === 2) {
    state.diceCount = 2;
    $$('#diceMode .mini-btn').forEach((b) => b.classList.toggle('on', b.dataset.dice === '2'));
  }
} catch { /* ignore */ }

renderNames([]);

/* handy for automated checks */
window.ludoInternals = {
  state,
  roll,
  pickToken,
  startGame,
  layoutAll,
  setSpeed: (ms) => { SPEED = ms; },
  forceDice: (vals) => { forcedDice = vals; }
};
