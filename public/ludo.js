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
const PALETTE = [
  { c: '#f2607a', d: '#c33f57', tint: '#ffe6ec' },
  { c: '#3b8fe0', d: '#2566ab', tint: '#e2eefc' },
  { c: '#34b678', d: '#1d8a55', tint: '#e1f6e9' },
  { c: '#9a6bff', d: '#6f3fd6', tint: '#ede4ff' },
  { c: '#f2a93b', d: '#c07d12', tint: '#fff1d9' }
];

const N_CELLS = 48;
const RING_END = 23;      // last ring position on a player's own route
const LANE_STEPS = 5;
const HOME_POS = RING_END + LANE_STEPS + 1;   // 29

const GATES = [0, 1, 2, 3, 4].map((i) => Math.round(((i + 0.5) / 5) * N_CELLS) % N_CELLS);
const STARTS = GATES.map((g) => (g + 25) % N_CELLS);
const PUNISH = new Set([2, 12, 22, 32, 42].filter((i) => !STARTS.includes(i) && !GATES.includes(i)));
const BOOST = new Set([7, 17, 27, 41, 46].filter((i) => !STARTS.includes(i) && !GATES.includes(i)));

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
  if (w < 60 || h < 60) return null;
  const minD = Math.min(w, h);
  const inset = Math.max(12, minD * 0.05);
  const a = w / 2 - inset, b = h / 2 - inset;
  const rad = Math.max(10, Math.min(minD * 0.16, a * 0.82, b * 0.82));
  const C = { x: w / 2, y: h / 2 };

  const segs = [];
  const addLine = (x1, y1, x2, y2) => segs.push({
    len: Math.hypot(x2 - x1, y2 - y1),
    at: (u) => ({ x: x1 + (x2 - x1) * u, y: y1 + (y2 - y1) * u })
  });
  const addArc = (cx, cy, a0, a1) => segs.push({
    len: Math.abs(a1 - a0) * rad,
    at: (u) => { const A = a0 + (a1 - a0) * u; return { x: cx + Math.cos(A) * rad, y: cy + Math.sin(A) * rad }; }
  });

  addLine(a, -b + rad, a, b - rad);
  addArc(a - rad, b - rad, 0, Math.PI / 2);
  addLine(a - rad, b, -a + rad, b);
  addArc(-a + rad, b - rad, Math.PI / 2, Math.PI);
  addLine(-a, b - rad, -a, -b + rad);
  addArc(-a + rad, -b + rad, Math.PI, Math.PI * 1.5);
  addLine(-a + rad, -b, a - rad, -b);
  addArc(a - rad, -b + rad, Math.PI * 1.5, Math.PI * 2);

  const total = segs.reduce((s, g) => s + g.len, 0);
  const at = (u) => {
    let d = (((u % 1) + 1) % 1) * total;
    for (let i = 0; i < segs.length; i++) {
      const g = segs[i];
      if (d <= g.len || i === segs.length - 1) {
        const t = g.len ? Math.max(0, Math.min(1, d / g.len)) : 0;
        const pt = g.at(t);
        return { x: C.x + pt.x, y: C.y + pt.y };
      }
      d -= g.len;
    }
    return { x: C.x, y: C.y };
  };

  const ring = [];
  for (let i = 0; i < N_CELLS; i++) ring.push(at(i / N_CELLS));
  const cr = Math.max(7, (total / N_CELLS) * 0.42);

  const R = Math.min(minD * 0.19, Math.min(a, b) * 0.66);
  const padR = R * 0.33;
  const gates = GATES.map((g) => ring[g]);
  const padC = gates.map((g) => {
    const dx = g.x - C.x, dy = g.y - C.y, len = Math.hypot(dx, dy) || 1;
    return { x: C.x + (dx / len) * R * 0.55, y: C.y + (dy / len) * R * 0.55 };
  });
  const laneT = [0.20, 0.36, 0.52, 0.68, 0.84];
  const lanes = gates.map((g, i) => laneT.map((t) => ({ x: g.x + (padC[i].x - g.x) * t, y: g.y + (padC[i].y - g.y) * t })));

  const paths = STARTS.map((s, i) => {
    const p = [];
    for (let k = 0; k < RING_END + 1; k++) p.push(ring[(s + k) % N_CELLS]);
    lanes[i].forEach((pt) => p.push(pt));
    p.push(padC[i]);
    return p;
  });

  return { w, h, cr, C, R, padR, ring, gates, padC, lanes, path: paths };
}

function ringIndexOf(plIdx, p) {
  return p >= 0 && p <= RING_END ? (STARTS[plIdx] + p) % N_CELLS : -1;
}

/* ══ board art ════════════════════════════════════════════ */
function paintBoard() {
  if (!L) return;
  const { w, h, cr, C, R, padR, ring, gates, padC, lanes } = L;
  const out = [];

  out.push(`<defs>
    <radialGradient id="stone" cx="45%" cy="32%" r="72%">
      <stop offset="0%" stop-color="#fffef8"/><stop offset="68%" stop-color="#f8f2e0"/><stop offset="100%" stop-color="#e8dfc4"/>
    </radialGradient>
    <radialGradient id="hub" cx="50%" cy="28%" r="85%">
      <stop offset="0%" stop-color="#f4ffdd"/><stop offset="58%" stop-color="#dcf5b6"/><stop offset="100%" stop-color="#bfe697"/>
    </radialGradient>
  </defs>`);

  /* lawn flowers */
  const deco = [
    [0.14, 0.24, '#ffd05c'], [0.28, 0.12, '#ff9ec3'], [0.44, 0.08, '#ffffff'], [0.62, 0.12, '#c9a7ff'],
    [0.82, 0.2, '#ffd05c'], [0.9, 0.46, '#ff9ec3'], [0.86, 0.78, '#ffffff'], [0.7, 0.9, '#ffd05c'],
    [0.5, 0.94, '#c9a7ff'], [0.3, 0.9, '#ff9ec3'], [0.14, 0.7, '#ffffff'], [0.08, 0.46, '#ffd05c'],
    [0.2, 0.56, '#ff9ec3'], [0.78, 0.58, '#ffffff']
  ];
  deco.forEach(([x, y, c]) => {
    const px = x * w, py = y * h, r = Math.max(2, cr * 0.16);
    out.push(`<g opacity=".55"><circle cx="${px}" cy="${py}" r="${r}" fill="${c}"/><circle cx="${px}" cy="${py}" r="${r * 2.1}" fill="${c}" opacity=".22"/></g>`);
  });

  /* centre garden */
  out.push(`<circle cx="${C.x}" cy="${C.y}" r="${R}" fill="url(#hub)" stroke="#b6dd8b" stroke-width="${Math.max(1.6, cr * 0.1)}"/>`);
  out.push(`<circle cx="${C.x}" cy="${C.y}" r="${R * 0.88}" fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width="${Math.max(1, cr * 0.07)}" stroke-dasharray="${cr * 0.32} ${cr * 0.36}"/>`);
  for (let i = 0; i < 8; i++) {
    const A = (i / 8) * Math.PI * 2 + 0.4;
    const gx = C.x + Math.cos(A) * R * 0.74, gy = C.y + Math.sin(A) * R * 0.74;
    out.push(`<circle cx="${gx}" cy="${gy}" r="${Math.max(1.6, cr * 0.11)}" fill="#8fc96a" opacity=".65"/>`);
  }

  /* lanes: a soft coloured garden path under the stepping stones */
  state.players.forEach((pl, i) => {
    const g = gates[i];
    const p = padC[i];
    out.push(`<path d="M${g.x} ${g.y} L${p.x} ${p.y}" fill="none" stroke="${PALETTE[i].c}" stroke-opacity=".16" stroke-width="${cr * 1.45}" stroke-linecap="round"/>`);
  });

  /* the ring of stepping stones */
  for (let i = 0; i < N_CELLS; i++) {
    const p = ring[i];
    const gi = GATES.indexOf(i);
    const si = STARTS.indexOf(i);
    let fill = 'url(#stone)', stroke = '#dbd1b2', sw = Math.max(1, cr * 0.08), icon = '';
    if (si >= 0) { fill = PALETTE[si].tint; stroke = PALETTE[si].c; sw = Math.max(1.8, cr * 0.15); }
    if (gi >= 0) { fill = PALETTE[gi].c; stroke = '#ffffff'; sw = Math.max(1.8, cr * 0.15); }
    if (PUNISH.has(i)) { fill = '#ffe3d3'; stroke = '#e79a68'; icon = '🌀'; }
    if (BOOST.has(i)) { fill = '#dcf2ff'; stroke = '#6cb9dd'; icon = '🚀'; }
    out.push(`<circle cx="${p.x}" cy="${p.y}" r="${cr}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`);
    if (icon) {
      out.push(`<text x="${p.x}" y="${p.y + cr * 0.04}" font-size="${cr * 1.1}" text-anchor="middle" dominant-baseline="central">${icon}</text>`);
    }
  }

  /* home lanes */
  state.players.forEach((pl, i) => {
    lanes[i].forEach((pt) => {
      out.push(`<circle cx="${pt.x}" cy="${pt.y}" r="${cr * 1.02}" fill="${PALETTE[i].tint}" stroke="${PALETTE[i].c}" stroke-width="${Math.max(1.1, cr * 0.1)}" stroke-opacity=".85"/>`);
      out.push(`<circle cx="${pt.x}" cy="${pt.y}" r="${cr * 0.28}" fill="${PALETTE[i].c}" opacity=".35"/>`);
    });
    const pad = padC[i];
    out.push(`<circle cx="${pad.x}" cy="${pad.y}" r="${padR}" fill="${PALETTE[i].c}" stroke="#ffffff" stroke-width="${Math.max(2, padR * 0.16)}"/>`);
    out.push(`<circle cx="${pad.x}" cy="${pad.y}" r="${padR * 0.72}" fill="none" stroke="#ffffff" stroke-opacity=".62" stroke-width="${Math.max(1, padR * 0.08)}" stroke-dasharray="${padR * 0.24} ${padR * 0.22}"/>`);
    out.push(`<text x="${pad.x}" y="${pad.y + padR * 0.04}" font-size="${padR * 0.82}" text-anchor="middle" dominant-baseline="central">🏡</text>`);
  });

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
