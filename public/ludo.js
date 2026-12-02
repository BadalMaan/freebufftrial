/* ══════════════════════════════════════════════════════════
   Ludo Garden — Global Punjabi Classes
   2–4 players · 2 characters each · classic 15 × 15 map
   punisher / booster stones · superpower boxes · no safe cells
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
    <g class="lg lg-a">
      <rect x="14.6" y="38.4" width="6.2" height="12.8" rx="3" fill="${h.pants}"/>
      <ellipse cx="17.6" cy="52" rx="4" ry="2.5" fill="${h.shoe}"/>
    </g>
    <g class="lg lg-b">
      <rect x="23.2" y="38.4" width="6.2" height="12.8" rx="3" fill="${h.pants}"/>
      <ellipse cx="26.4" cy="52" rx="4" ry="2.5" fill="${h.shoe}"/>
    </g>
    <g class="ar ar-a">
      <rect x="7.8" y="26.4" width="5.8" height="15" rx="2.9" fill="${h.cloth}" transform="rotate(9 10.7 26.4)"/>
      <circle cx="9.4" cy="42.6" r="2.9" fill="${h.skin}"/>
    </g>
    <g class="ar ar-b">
      <rect x="30.4" y="26.4" width="5.8" height="15" rx="2.9" fill="${h.cloth}" transform="rotate(-9 33.3 26.4)"/>
      <circle cx="34.6" cy="42.6" r="2.9" fill="${h.skin}"/>
    </g>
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
const SUPER = new Set([8, 21, 34, 47]);   // superpower boxes
const PUSH_STEPS = 6;

const state = {
  players: [],
  turn: 0,
  phase: 'idle',        // idle | roll | rolling | pick | moving | target | over
  diceCount: 1,
  sixStreak: 0,
  pending: 0,
  pendingSix: false,
  targetExtra: false,
  started: false
};

let L = null;
let busy = false;
let forcedDice = null;   // set by the automated checks only

/* ══ toast ════════════════════════════════════════════════ */
let toastTimer = 0;
function toast(text, kind = 'good') {
  const el = $('#toast');
  if (!el) return;
  $('#toastTxt').textContent = text;
  el.dataset.kind = kind;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1700);
}

/* ══ geometry ═════════════════════════════════════════════ */
function computeLayout() {
  const wrap = $('#boardWrap'), shell = $('#boardShell');
  if (!wrap || !shell) return null;
  const aw = wrap.clientWidth, ah = wrap.clientHeight;
  if (aw < 120 || ah < 120) return null;
  const box = Math.floor(Math.min(aw, ah));
  shell.style.width = `${box}px`;
  shell.style.height = `${box}px`;
  const size = box - 16;             // .board-frame keeps 8px of wooden edge
  const cell = size / 15;
  const w = size, h = size, ox = 0, oy = 0;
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
function paintBoard() {
  if (!L) return;
  const { w, h, cell, ox, oy } = L;
  const X = (c) => ox + c * cell;
  const Y = (r) => oy + r * cell;
  const mid = (c, r) => ({ x: X(c) + cell / 2, y: Y(r) + cell / 2 });
  const out = [];

  out.push(`<defs>
    <filter id="boardShadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="${cell * 0.1}" stdDeviation="${cell * 0.18}" flood-color="#3d5a35" flood-opacity=".24"/>
    </filter>
    <filter id="supGlow" x="-40%" y="-40%" width="180%" height="180%">
      <feDropShadow dx="0" dy="0" stdDeviation="${cell * 0.1}" flood-color="#b98bea" flood-opacity=".75"/>
    </filter>
    <linearGradient id="supGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff6cf"/><stop offset=".45" stop-color="#ffd76e"/><stop offset="1" stop-color="#c79bf0"/>
    </linearGradient>
    <radialGradient id="centreGlow">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>`);

  /* the white plate the whole map sits on */
  out.push(`<rect x="${X(0) - cell * 0.16}" y="${Y(0) - cell * 0.16}" width="${cell * 15.32}" height="${cell * 15.32}" rx="${cell * 0.36}" fill="#fffdf6" filter="url(#boardShadow)"/>`);

  const sq = (c, r, fill, stroke, extra) =>
    `<rect x="${X(c)}" y="${Y(r)}" width="${cell}" height="${cell}" fill="${fill}" stroke="${stroke}" stroke-width="${Math.max(0.7, cell * 0.028)}"/>${extra || ''}`;

  /* the four yards: a home plate with four glowing seats */
  YARDS.forEach((yd, i) => {
    const pal = PALETTE[i];
    const x = X(yd.col), y = Y(yd.row), s = cell * 6;
    out.push(`<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${cell * 0.5}" fill="${pal.c}"/>`);
    out.push(`<rect x="${x + cell * 0.45}" y="${y + cell * 0.45}" width="${s - cell * 0.9}" height="${s - cell * 0.9}" rx="${cell * 0.36}" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="${cell * 0.11}"/>`);
    out.push(`<rect x="${x + cell * 0.85}" y="${y + cell * 0.85}" width="${s - cell * 1.7}" height="${s - cell * 1.7}" rx="${cell * 0.4}" fill="#fffdf7" stroke="${pal.d}" stroke-width="${cell * 0.05}" stroke-opacity=".3"/>`);
    [[2.1, 2.1], [3.9, 2.1], [2.1, 3.9], [3.9, 3.9]].forEach((slot) => {
      const px = x + slot[0] * cell, py = y + slot[1] * cell;
      const rr = cell * 0.5;
      out.push(`<circle cx="${px}" cy="${py}" r="${rr}" fill="${pal.tint}" stroke="${pal.d}" stroke-opacity=".42" stroke-width="${cell * 0.065}"/>`);
      out.push(`<circle cx="${px}" cy="${py}" r="${rr * 0.7}" fill="${pal.c}" opacity=".2"/>`);
      out.push(`<circle cx="${px}" cy="${py}" r="${rr * 0.3}" fill="${pal.c}" opacity=".62"/>`);
      out.push(`<circle cx="${px - rr * 0.3}" cy="${py - rr * 0.36}" r="${rr * 0.16}" fill="#fff" opacity=".85"/>`);
    });
  });

  /* the 52 track squares */
  RING_CELLS.forEach((pos, i) => {
    const c = pos[0], r = pos[1];
    const owner = STARTS.indexOf(i);
    let fill = '#fffdf7', stroke = '#e4dece', extra = '';
    if (owner >= 0) {
      fill = PALETTE[owner].c;
      stroke = PALETTE[owner].d;
      const p = mid(c, r);
      extra += `<circle cx="${p.x}" cy="${p.y}" r="${cell * 0.19}" fill="none" stroke="#fff" stroke-width="${cell * 0.06}" opacity=".8"/>`;
    }
    if (SUPER.has(i)) {
      const p = mid(c, r);
      fill = '#f8f2ff';
      stroke = '#d7c2f2';
      extra += `<rect x="${X(c) + cell * 0.08}" y="${Y(r) + cell * 0.08}" width="${cell * 0.84}" height="${cell * 0.84}" rx="${cell * 0.22}" fill="url(#supGrad)" stroke="#a678e0" stroke-width="${cell * 0.055}" filter="url(#supGlow)"/>`;
      extra += `<text x="${p.x}" y="${p.y + cell * 0.02}" font-size="${cell * 0.5}" text-anchor="middle" dominant-baseline="central" fill="#5d3a86">⚡</text>`;
    } else if (PUNISH.has(i)) {
      const p = mid(c, r);
      fill = '#ffe8db';
      stroke = '#e5a880';
      extra += `<text x="${p.x}" y="${p.y}" font-size="${cell * 0.55}" text-anchor="middle" dominant-baseline="central">🌀</text>`;
    } else if (BOOST.has(i)) {
      const p = mid(c, r);
      fill = '#e1f3ff';
      stroke = '#93c7e6';
      extra += `<text x="${p.x}" y="${p.y}" font-size="${cell * 0.55}" text-anchor="middle" dominant-baseline="central">🚀</text>`;
    }
    out.push(sq(c, r, fill, stroke, extra));
  });

  /* arrows pointing into each colour's home lane */
  [[0, 7, 0], [7, 0, 90], [14, 7, 180], [7, 14, 270]].forEach((arrow) => {
    const p = mid(arrow[0], arrow[1]);
    const s = cell * 0.26;
    out.push(`<g transform="translate(${p.x} ${p.y}) rotate(${arrow[2]})">
      <path d="M${-s} ${-s} L${s * 0.6} 0 L${-s} ${s}" fill="none" stroke="#8e8878" stroke-width="${cell * 0.085}" stroke-linecap="round" stroke-linejoin="round"/>
    </g>`);
  });

  /* the home columns, with faint chevrons running to the centre */
  HOME_LANES.forEach((lane, i) => {
    lane.forEach((c) => {
      const p = mid(c[0], c[1]);
      out.push(sq(c[0], c[1], PALETTE[i].c, PALETTE[i].d,
        `<g transform="translate(${p.x} ${p.y}) rotate(${[0, 90, 180, 270][i]})" opacity=".6">
          <path d="M${-cell * 0.15} ${-cell * 0.17} L${cell * 0.13} 0 L${-cell * 0.15} ${cell * 0.17}" fill="none" stroke="#fff" stroke-width="${cell * 0.07}" stroke-linecap="round" stroke-linejoin="round"/>
        </g>`));
    });
  });

  /* centre, split into the four coloured triangles */
  const x0 = X(6), y0 = Y(6), s3 = cell * 3, mx = x0 + s3 / 2, my = y0 + s3 / 2;
  out.push(`<polygon points="${x0},${y0} ${x0 + s3},${y0} ${mx},${my}" fill="${PALETTE[1].c}"/>`);
  out.push(`<polygon points="${x0 + s3},${y0} ${x0 + s3},${y0 + s3} ${mx},${my}" fill="${PALETTE[2].c}"/>`);
  out.push(`<polygon points="${x0 + s3},${y0 + s3} ${x0},${y0 + s3} ${mx},${my}" fill="${PALETTE[3].c}"/>`);
  out.push(`<polygon points="${x0},${y0 + s3} ${x0},${y0} ${mx},${my}" fill="${PALETTE[0].c}"/>`);
  out.push(`<circle cx="${mx}" cy="${my}" r="${cell * 1.1}" fill="url(#centreGlow)"/>`);
  out.push(`<rect x="${x0}" y="${y0}" width="${s3}" height="${s3}" fill="none" stroke="#c6c0ad" stroke-width="${Math.max(0.8, cell * 0.04)}"/>`);

  /* crisp outer edge */
  out.push(`<rect x="${X(0) - cell * 0.16}" y="${Y(0) - cell * 0.16}" width="${cell * 15.32}" height="${cell * 15.32}" rx="${cell * 0.36}" fill="none" stroke="#e7dfc9" stroke-width="${cell * 0.05}"/>`);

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
    dx = (ti === 0 ? -1 : 1) * L.cr * 0.58;
    dy = (ti === 0 ? -1 : 1) * L.cr * 0.18;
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
  } else if (state.phase === 'target') {
    $('#rollNum').textContent = '⚡';
    $('#rollSub').textContent = 'tap a foe';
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

  $$('.tok').forEach((el) => el.classList.remove('can', 'foe'));
  if (state.phase === 'pick') {
    pl.tokens.forEach((p, ti) => { if (p < HOME_POS) pl.els[ti].classList.add('can'); });
  }
  if (state.phase === 'target') {
    powerTargets(state.turn).forEach((t) => state.players[t.oi].els[t.ti].classList.add('foe'));
  }
  state.players.forEach((p, i) => p.tokens.forEach((v, ti) => p.els[ti] && p.els[ti].classList.toggle('lift', i === state.turn)));
}

/* the opponents a push power can reach */
function powerTargets(pi) {
  const out = [];
  state.players.forEach((op, oi) => {
    if (oi === pi) return;
    op.tokens.forEach((p, ti) => {
      if (p > 0 && p <= RING_END) out.push({ oi, ti });
    });
  });
  return out;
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
    await pause(300);
    await afterMove({ captured: false, power: null, home: false }, six);
    busy = false;
    return;
  }
  if (movable.length === 1 || movable[0].p === movable[1].p) {
    await pause(220);
    const res = await moveToken(movable[0].ti, total);
    await afterMove(res, six);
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
  if (state.phase === 'target') {
    if (pi !== state.turn) pickTarget(pi, ti);
    return;
  }
  if (pi !== state.turn || state.phase !== 'pick') return;
  pickToken(ti);
}

async function pickToken(ti) {
  if (busy || state.phase !== 'pick') return;
  busy = true;
  const total = state.pending, six = state.pendingSix;
  state.phase = 'moving';
  const res = await moveToken(ti, total);
  await afterMove(res, six);
  busy = false;
}

/* ══ powers ══════════════════════════════════════════════ */
async function beginPower(power, extra) {
  const pi = state.turn;
  if (power === 'again') {
    toast('Superpower ⚡ Extra roll!', 'good');
    await pause(420);
    state.phase = 'roll';
    updateUI();
    return;
  }
  if (!powerTargets(pi).length) {
    toast('No target ⚡ Roll again', 'good');
    await pause(420);
    state.phase = 'roll';
    updateUI();
    return;
  }
  state.targetExtra = Boolean(extra);
  state.phase = 'target';
  toast(`Power ⚡ tap a foe to push back ${PUSH_STEPS}`, 'good');
  updateUI();
}

async function pickTarget(oi, ti) {
  if (busy || state.phase !== 'target') return;
  busy = true;
  const extra = state.targetExtra;
  state.phase = 'moving';
  updateUI();
  const op = state.players[oi];
  const el = op.els[ti];
  el.classList.add('foe-hit');
  toast(`Pushed ${op.name} back ${PUSH_STEPS}! 💥`, 'bad');
  await jump(oi, ti, -PUSH_STEPS);
  el.classList.remove('foe-hit');
  await finishTurn(extra);
  busy = false;
}

async function jump(pi, ti, delta) {
  const pl = state.players[pi];
  const to = Math.max(0, Math.min(HOME_POS, pl.tokens[ti] + delta));
  const dir = Math.sign(to - pl.tokens[ti]);
  if (!dir) return;
  const el = pl.els[ti];
  el.classList.add('lift', 'run');
  while (pl.tokens[ti] !== to) {
    pl.tokens[ti] += dir;
    placeToken(pi, ti);
    await sleep(Math.max(55, SPEED * 0.6));
  }
  el.classList.remove('run');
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
  if (hit) toast('Captured! 💥', 'good');
  return hit;
}

async function moveToken(ti, steps) {
  state.phase = 'moving';
  const pi = state.turn, pl = state.players[pi];
  const from = pl.tokens[ti];
  const target = Math.min(HOME_POS, from + steps);
  const el = pl.els[ti];
  el.classList.add('lift', 'run');

  for (let p = from + 1; p <= target; p++) {
    pl.tokens[ti] = p;
    placeToken(pi, ti);
    await sleep(Math.max(68, SPEED * 0.9));
  }
  el.classList.remove('run');

  const res = { captured: false, power: null, home: false };

  if (pl.tokens[ti] <= RING_END) {
    res.captured = captureAt(pi, ringIndexOf(pi, pl.tokens[ti]));
  }

  /* punisher / booster / superpower box under the character */
  if (pl.tokens[ti] <= RING_END) {
    const r = ringIndexOf(pi, pl.tokens[ti]);
    const pop = () => { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };
    if (PUNISH.has(r)) {
      const back = rnd(1, 6);
      pop();
      toast(`Punisher 🌀 back ${back}`, 'bad');
      await pause(180);
      await jump(pi, ti, -back);
    } else if (BOOST.has(r)) {
      const on = rnd(5, 11);
      pop();
      toast(`Booster 🚀 ahead ${on}`, 'good');
      await pause(180);
      await jump(pi, ti, on);
    } else if (SUPER.has(r)) {
      res.power = Math.random() < 0.5 ? 'push' : 'again';
      pop();
      toast(res.power === 'push' ? `Superpower ⚡ push back ${PUSH_STEPS}` : 'Superpower ⚡ extra roll', 'good');
      await pause(320);
    }
    if (pl.tokens[ti] <= RING_END) {
      res.captured = captureAt(pi, ringIndexOf(pi, pl.tokens[ti])) || res.captured;
    }
  }

  if (pl.tokens[ti] === HOME_POS) { el.classList.add('home'); res.home = true; }
  updateUI();
  return res;
}

/* applies turn rules, home powers, double-six powers and superpower boxes */
async function afterMove(res, six) {
  const pi = state.turn, pl = state.players[pi];
  if (!pl) return;
  if (pl.tokens.filter((p) => p === HOME_POS).length >= 2) { finish(pi); return; }

  let extra = Boolean(six || res.captured);
  let streakPower = false;
  if (six) {
    state.sixStreak += 1;
    if (state.sixStreak >= 3) {
      state.sixStreak = 0;
      extra = false;
      toast('Three sixes — turn lost', 'bad');
      await pause(320);
    } else if (state.sixStreak === 2) {
      streakPower = true;
    }
  } else {
    state.sixStreak = 0;
  }

  let power = res.power;
  if (res.home) { toast('Home! ⚡ power earned', 'good'); power = 'push'; }
  else if (streakPower) { toast('Double six! ⚡ power earned', 'good'); power = 'push'; }
  if (power) { await beginPower(power, extra); return; }

  await finishTurn(extra);
}

async function finishTurn(extra) {
  await pause(170);
  const pi = state.turn, pl = state.players[pi];
  if (!pl) return;
  if (pl.tokens.filter((p) => p === HOME_POS).length >= 2) { finish(pi); return; }
  if (extra) { state.phase = 'roll'; updateUI(); return; }
  state.turn = (state.turn + 1) % state.players.length;
  state.sixStreak = 0;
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
  state.targetExtra = false;
  state.started = true;
  busy = false;
  $('#result').classList.remove('show');
  $('#setup').classList.remove('active');
  $('#play').classList.add('active');
  document.body.classList.add('playing');
  buildTokens();
  layoutAll(true);
  requestAnimationFrame(() => { if (state.started) layoutAll(true); });
  updateUI();
}

function backToSetup() {
  state.players = [];
  state.phase = 'idle';
  state.started = false;
  document.body.classList.remove('playing');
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

function toggleFull() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.().catch(() => {});
}

$('#btnStart').addEventListener('click', startGame);
$('#btnRoll').addEventListener('click', () => { if (state.phase === 'roll') roll(); });
$('#btnAgain').addEventListener('click', backToSetup);
$('#btnFull').addEventListener('click', toggleFull);
$('#btnFull2')?.addEventListener('click', toggleFull);
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && state.phase === 'roll') { e.preventDefault(); roll(); }
});

let rzTimer = 0;
const relayout = () => {
  clearTimeout(rzTimer);
  rzTimer = setTimeout(() => { if (state.started && L) layoutAll(false); }, 120);
};
window.addEventListener('resize', relayout);

/* the board re-measures itself whenever its slot changes size */
if (window.ResizeObserver) {
  const wrap = $('#boardWrap');
  if (wrap) new ResizeObserver(() => { if (state.started && L) layoutAll(false); }).observe(wrap);
}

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
  pickTarget,
  startGame,
  layoutAll,
  powerTargets,
  afterMove,
  finishTurn,
  toast,
  setSpeed: (ms) => { SPEED = ms; },
  forceDice: (vals) => { forcedDice = vals; }
};
