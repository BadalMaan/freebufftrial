/* ══════════════════════════════════════════════════════════
   Ludo Garden — Global Punjabi Classes
   2–6 players · 2, 3 or 4 characters each · the classic cross for 2–4 players,
   a garden wheel for five or six · punisher / booster stones, superpower
   boxes that pull a racer back 8–12 squares · no safe cells
   ══════════════════════════════════════════════════════════ */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const alpha = (hex, a) => {
  const n = parseInt(String(hex).slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

let SPEED = 240;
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

/* the same character, placed inside the board drawing */
function heroAt(idx, cx, feetY, heightPx) {
  const wPx = (heightPx * 44) / 58;
  return heroSVG(idx).replace(
    '<svg viewBox="0 0 44 58" aria-hidden="true">',
    `<svg x="${(cx - wPx / 2).toFixed(1)}" y="${(feetY - heightPx).toFixed(1)}" width="${wPx.toFixed(1)}" height="${heightPx.toFixed(1)}" viewBox="0 0 44 58" preserveAspectRatio="xMidYMid meet" aria-hidden="true">`
  );
}

/* ── board constants ──────────────────────────────────────── */
/* glossy red · green · yellow · blue for the four quadrants (violet for a fifth) */
const PALETTE = [
  { c: '#ff5d63', d: '#c31f34', hi: '#ffb2b5', tint: '#ffe9ea' },
  { c: '#38d985', d: '#0b9b56', hi: '#b0f8cd', tint: '#e4fff1' },
  { c: '#ffd23f', d: '#c99500', hi: '#fff5a6', tint: '#fffbe0' },
  { c: '#37a7ff', d: '#0a6fc7', hi: '#a9dbff', tint: '#e6f5ff' },
  { c: '#b478ff', d: '#7a37d4', hi: '#dcc3ff', tint: '#f3e9ff' },
  { c: '#ff9b3d', d: '#c96a00', hi: '#ffd3a3', tint: '#fff2e2' }
];

/* every board colour carries a glossy gradient, so the shades read as polished
   counters instead of flat paint */
function palDefs() {
  return PALETTE.map((pal, i) => `<linearGradient id="pc${i}" x1="0.12" y1="0" x2="0.86" y2="1">
      <stop offset="0" stop-color="${pal.hi}"/><stop offset=".36" stop-color="${pal.c}"/><stop offset="1" stop-color="${pal.d}"/>
    </linearGradient>`).join('') + `<radialGradient id="pcGloss" cx=".32" cy=".14" r=".92">
      <stop offset="0" stop-color="#fff" stop-opacity=".66"/><stop offset=".46" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>`;
}

/* the classic 15 x 15 ludo map, clockwise, 52 track squares */
const CLASSIC_RING = [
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
const CLASSIC_LANES = [
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]]
];
const CLASSIC_YARDS = [{ col: 0, row: 0 }, { col: 9, row: 0 }, { col: 9, row: 9 }, { col: 0, row: 9 }];
const CLASSIC_STARTS = [0, 13, 26, 39];

/* the garden wheel: a ring track around one pie ground per player, one home
   lane each running into the centre. Used from a fifth player up, and it just
   gains a hall, nine more track squares and a wider garden for a sixth. */
function wheelConfig(n) {
  const step = 360 / n;
  const seats = Array.from({ length: n }, (_, i) => i * 9);
  return {
    n,
    starts: seats,
    ringLen: n * 9,
    ringEnd: (n - 1) * 9 + 5,
    padAng: seats.map((_, i) => -90 + step * i),
    laneAng: seats.map((_, i) => -122 + step * i),
    punish: new Set(seats.map((s) => s + 4)),
    boost: new Set(seats.map((s) => s + 7)),
    super: new Set(seats.map((s) => s + 3))
  };
}
let WHEEL = wheelConfig(5);

/* the live map — swapped by applyMap() when the board changes */
let MAP_ID = 4;
let RING_CELLS = CLASSIC_RING;
let HOME_LANES = CLASSIC_LANES;
let YARDS = CLASSIC_YARDS;
let STARTS = CLASSIC_STARTS;
let RING_LEN = 52;
let RING_END = 50;                   // last track square on a player's own route
let HOME_POS = RING_END + 6;         // 51 track squares + 5 home squares + centre
let PUNISH = new Set([5, 18, 31, 44]);
let BOOST = new Set([9, 22, 35, 48]);
let SUPER = new Set([8, 21, 34, 47]);    // superpower boxes

/* a superpower yanks a chosen racer back between these two distances */
const PULL_MIN = 8;
const PULL_MAX = 12;
const pullSteps = () => rnd(PULL_MIN, PULL_MAX);

function applyMap(id) {
  MAP_ID = id >= 5 ? id : 4;
  if (MAP_ID >= 5) {
    WHEEL = wheelConfig(MAP_ID);
    HOME_LANES = WHEEL.starts.map(() => [0, 1, 2, 3, 4]);
    STARTS = WHEEL.starts;
    RING_LEN = WHEEL.ringLen;
    RING_END = WHEEL.ringEnd;
    PUNISH = WHEEL.punish;
    BOOST = WHEEL.boost;
    SUPER = WHEEL.super;
  } else {
    RING_CELLS = CLASSIC_RING;
    HOME_LANES = CLASSIC_LANES;
    YARDS = CLASSIC_YARDS;
    STARTS = CLASSIC_STARTS;
    RING_LEN = 52;
    RING_END = 50;
    PUNISH = new Set([5, 18, 31, 44]);
    BOOST = new Set([9, 22, 35, 48]);
    SUPER = new Set([8, 21, 34, 47]);
  }
  HOME_POS = RING_END + 6;
}

const state = {
  players: [],
  turn: 0,
  phase: 'idle',        // idle | roll | rolling | pick | moving | target | over
  diceCount: 1,
  sixStreak: 0,
  pending: 0,
  pendingSix: false,
  targetExtra: false,
  goti: 2,
  pull: 0,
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
/* the board stretches to the whole game area, so its squares are rectangles */
function computeLayout() {
  const wrap = $('#boardWrap'), shell = $('#boardShell');
  if (!wrap || !shell) return null;
  const aw = wrap.clientWidth, ah = wrap.clientHeight;
  if (aw < 120 || ah < 120) return null;
  /* the board fills the whole game area — a wide rectangle across the screen —
     so the walking path runs wide in every direction and nothing is wasted */
  shell.style.width = `${aw}px`;
  shell.style.height = `${ah}px`;
  const w = aw - 16;                 // .board-frame keeps 8px of wooden edge
  const h = ah - 16;
  if (MAP_ID >= 5) return wheelLayout(w, h);
  const cw = w / 15, ch = h / 15;
  const at = (col, row) => ({ x: (col + 0.5) * cw, y: (row + 0.5) * ch });

  const paths = STARTS.map((s, i) => {
    const p = [];
    for (let k = 0; k <= RING_END; k++) p.push(at(...RING_CELLS[(s + k) % RING_LEN]));
    HOME_LANES[i].forEach((c) => p.push(at(c[0], c[1])));
    p.push(at(7, 7));
    return p;
  });

  return { w, h, cw, ch, at, path: paths, cr: Math.min(cw * 0.62, ch * 0.8) };
}

function ringIndexOf(plIdx, p) {
  return p >= 0 && p <= RING_END ? (STARTS[plIdx] + p) % RING_LEN : -1;
}

/* ══ board art ════════════════════════════════════════════ */
function paintBoard() {
  if (!L) return;
  if (MAP_ID >= 5) return paintBoardWheel();
  const { w, h, cw, ch } = L;
  const m = Math.min(cw, ch);        // unit for strokes, icons and radii
  const X = (c) => c * cw;
  const Y = (r) => r * ch;
  const mid = (c, r) => ({ x: X(c) + cw / 2, y: Y(r) + ch / 2 });
  const out = [];

  out.push(`<defs>
    <filter id="boardShadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="${m * 0.1}" stdDeviation="${m * 0.18}" flood-color="#3d5a35" flood-opacity=".24"/>
    </filter>
    <filter id="supGlow" x="-40%" y="-40%" width="180%" height="180%">
      <feDropShadow dx="0" dy="0" stdDeviation="${m * 0.1}" flood-color="#b98bea" flood-opacity=".75"/>
    </filter>
    <linearGradient id="supGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff6cf"/><stop offset=".45" stop-color="#ffd76e"/><stop offset="1" stop-color="#c79bf0"/>
    </linearGradient>
    ${palDefs()}
    <radialGradient id="centreGlow">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>`);

  /* the plate the whole map sits on */
  out.push(`<rect x="0" y="0" width="${w}" height="${h}" fill="#f7f2e2"/>`);

  /* every square is exactly one cell: the 15x15 grid reads cleanly and the
     track, the lanes and the yards never overlap one another */
  const pad = m * 0.025;
  const box = (c, r) => ({
    x: X(c) + pad,
    y: Y(r) + pad,
    w: cw - pad * 2,
    h: ch - pad * 2
  });
  const pave = (b, fill, stroke, extra, rx) =>
    `<rect x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${b.w.toFixed(1)}" height="${b.h.toFixed(1)}" rx="${(rx === undefined ? m * 0.11 : rx).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="${Math.max(0.8, m * 0.038)}"/>${extra || ''}`;

  /* the four corners: the player's own box is small and tucked into the outer
     corner, and every other cell of the quadrant is paved walkway, so the
     paths run wide instead of being crowded by four big slabs */
  YARDS.forEach((yd, i) => {
    const pal = PALETTE[i];
    const pl = state.players[i];
    const r = yardRectOf(i);
    if (!r) return;

    /* the whole quadrant is this player's open courtyard: one clean paved yard,
       so the wide road running past it reads as a road and not as a tile field */
    out.push(`<rect x="${X(yd.col).toFixed(1)}" y="${Y(yd.row).toFixed(1)}" width="${(cw * 6).toFixed(1)}" height="${(ch * 6).toFixed(1)}" fill="${alpha(pal.c, 0.1)}"/>`);
    const yardInset = m * 0.1;
    out.push(`<rect x="${(X(yd.col) + yardInset).toFixed(1)}" y="${(Y(yd.row) + yardInset).toFixed(1)}" width="${(cw * 6 - yardInset * 2).toFixed(1)}" height="${(ch * 6 - yardInset * 2).toFixed(1)}" rx="${(m * 0.7).toFixed(1)}" fill="${pal.tint}" stroke="${alpha(pal.c, 0.3)}" stroke-width="${Math.max(0.9, m * 0.04)}"/>`);
    out.push(`<rect x="${(X(yd.col) + yardInset * 3).toFixed(1)}" y="${(Y(yd.row) + yardInset * 3).toFixed(1)}" width="${(cw * 6 - yardInset * 6).toFixed(1)}" height="${(ch * 6 - yardInset * 6).toFixed(1)}" rx="${(m * 0.55).toFixed(1)}" fill="none" stroke="${alpha(pal.c, 0.18)}" stroke-width="${Math.max(0.8, m * 0.03)}"/>`);

    /* the player's box */
    out.push(`<rect x="${r.x.toFixed(1)}" y="${r.y.toFixed(1)}" width="${r.w.toFixed(1)}" height="${r.h.toFixed(1)}" rx="${(m * 0.44).toFixed(1)}" fill="url(#pc${i})" filter="url(#boardShadow)"/>`);
    out.push(`<rect x="${r.x.toFixed(1)}" y="${r.y.toFixed(1)}" width="${r.w.toFixed(1)}" height="${r.h.toFixed(1)}" rx="${(m * 0.44).toFixed(1)}" fill="url(#pcGloss)"/>`);

    const cardW = r.w * 0.84, cardH = r.h * 0.84;
    const cX = r.x + (r.w - cardW) / 2, cY = r.y + (r.h - cardH) / 2;
    out.push(`<rect x="${cX.toFixed(1)}" y="${cY.toFixed(1)}" width="${cardW.toFixed(1)}" height="${cardH.toFixed(1)}" rx="${(Math.min(cardW, cardH) * 0.18).toFixed(1)}" fill="#fffdf7" stroke="${pal.d}" stroke-opacity=".26" stroke-width="${Math.max(0.9, m * 0.04)}"/>`);

    if (pl) {
      const cx = cX + cardW / 2;
      const hgt = Math.min(cardH * 0.56, cardW * 0.74);
      out.push(heroAt(pl.hero, cx, cY + cardH * 0.64, hgt));
      const nm = String(pl.name || `Player ${i + 1}`).trim().slice(0, 14).toUpperCase();
      const fs = Math.max(7, Math.min(cardH * 0.15, (cardW * 0.86) / Math.max(4, nm.length * 0.6)));
      out.push(`<text x="${cx.toFixed(1)}" y="${(cY + cardH * 0.9).toFixed(1)}" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-weight="900" font-size="${fs.toFixed(1)}" letter-spacing="${(fs * 0.08).toFixed(1)}" fill="${pal.d}" paint-order="stroke" stroke="#fffdf7" stroke-width="${(fs * 0.18).toFixed(1)}">${esc(nm)}</text>`);
    } else {
      const cx = cX + cardW / 2, cy = cY + cardH / 2;
      out.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(Math.min(cardW, cardH) * 0.2).toFixed(1)}" fill="${pal.tint}" opacity=".75"/>`);
      out.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(Math.min(cardW, cardH) * 0.09).toFixed(1)}" fill="${pal.c}" opacity=".25"/>`);
    }
  });

  /* the road under the track: every walking square sits on a wide paved band,
     so the path the characters travel reads much wider than one row of squares */
  const spread = 0.54;               // how far each step grows into the road
  const bandOf = (c, r, i) => {
    const prev = RING_CELLS[(i - 1 + RING_LEN) % RING_LEN];
    const next = RING_CELLS[(i + 1) % RING_LEN];
    const runsVert = prev[1] !== r || next[1] !== r;
    const runsHorz = prev[0] !== c || next[0] !== c;
    const b = box(c, r);
    const ex = runsVert ? cw * spread : 0;
    const ey = runsHorz ? ch * spread : 0;
    return { x: b.x - ex, y: b.y - ey, w: b.w + ex * 2, h: b.h + ey * 2 };
  };
  /* one continuous road: a thick rounded ribbon through every track square, so
     the path is a proper wide walkway instead of a chain of separate tiles */
  const TH = m * 2.2;
  const road = RING_CELLS.map((pos, i) => {
    const p = mid(pos[0], pos[1]);
    return `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join(' ') + ' Z';
  out.push(`<path d="${road}" fill="none" stroke="#e0d3b3" stroke-width="${(TH + m * 0.14).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"/>`);
  out.push(`<path d="${road}" fill="none" stroke="#fffdf9" stroke-width="${TH.toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"/>`);
  /* everything painted on the road is clipped to it, so a coloured step can
     never bleed across the courtyard */
  out.push(`<defs><clipPath id="roadClip"><path d="${road}" fill="none" stroke="#000" stroke-width="${TH.toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"/></clipPath></defs>`);
  const slabs = [], clipRects = [];

  /* the 52 steps: each one spans the full width of the road, so the path reads
     as one broad pavement with joints rather than a line of pebbles */
  const mark = [];
  RING_CELLS.forEach((pos, i) => {
    const c = pos[0], r = pos[1];
    const b = bandOf(c, r, i);
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const side = Math.min(cw, ch);

    const owner = STARTS.indexOf(i);
    let fill = '#fffdf9', stroke = '#dbcfb2';
    if (owner >= 0) {
      fill = `url(#pc${owner})`;
      stroke = PALETTE[owner].d;
    }
    if (SUPER.has(i)) {
      fill = '#f8f2ff';
      stroke = '#d7c2f2';
    } else if (PUNISH.has(i)) {
      fill = '#ffece2';
      stroke = '#f0b795';
    } else if (BOOST.has(i)) {
      fill = '#e6f5ff';
      stroke = '#a3cfea';
    }
    slabs.push(pave(b, fill, '#e6dabf', '', m * 0.14));

    if (owner >= 0) {
      mark.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(side * 0.17).toFixed(1)}" fill="none" stroke="#fff" stroke-width="${(m * 0.05).toFixed(1)}" opacity=".8"/>`);
    }
    if (SUPER.has(i)) {
      const cardW = cw * 0.72, cardH = ch * 0.72;
      mark.push(`<rect x="${(cx - cardW / 2).toFixed(1)}" y="${(cy - cardH / 2).toFixed(1)}" width="${cardW.toFixed(1)}" height="${cardH.toFixed(1)}" rx="${(m * 0.22).toFixed(1)}" fill="url(#supGrad)" stroke="#a678e0" stroke-width="${(m * 0.055).toFixed(1)}" filter="url(#supGlow)"/>`);
      mark.push(`<text x="${cx.toFixed(1)}" y="${(cy + m * 0.02).toFixed(1)}" font-size="${(side * 0.52).toFixed(1)}" text-anchor="middle" dominant-baseline="central" fill="#5d3a86">⚡</text>`);
    } else if (PUNISH.has(i)) {
      mark.push(`<text x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" font-size="${(side * 0.55).toFixed(1)}" text-anchor="middle" dominant-baseline="central">🌀</text>`);
    } else if (BOOST.has(i)) {
      mark.push(`<text x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" font-size="${(side * 0.55).toFixed(1)}" text-anchor="middle" dominant-baseline="central">🚀</text>`);
    }
  });
  out.push(`<g clip-path="url(#roadClip)">${slabs.join('')}</g>`, ...mark);

  /* arrows pointing into each colour's home lane */
  [[0, 7, 0], [7, 0, 90], [14, 7, 180], [7, 14, 270]].forEach((arrow) => {
    const p = mid(arrow[0], arrow[1]);
    const s = Math.min(cw, ch) * 0.22;
    out.push(`<g transform="translate(${p.x} ${p.y}) rotate(${arrow[2]})">
      <path d="M${-s} ${-s} L${s * 0.6} 0 L${-s} ${s}" fill="none" stroke="#8e8878" stroke-width="${m * 0.08}" stroke-linecap="round" stroke-linejoin="round"/>
    </g>`);
  });

  /* the home columns: a wide colour strip down the middle of the road */
  HOME_LANES.forEach((lane, i) => {
    const horiz = lane.length > 1 && lane[0][1] === lane[1][1];
    lane.forEach((c) => {
      const cellBox = box(c[0], c[1]);
      const ex = horiz ? 0 : cw * 0.34;
      const ey = horiz ? ch * 0.34 : 0;
      const b = { x: cellBox.x - ex, y: cellBox.y - ey, w: cellBox.w + ex * 2, h: cellBox.h + ey * 2 };
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      out.push(pave(b, `url(#pc${i})`, PALETTE[i].d,
        `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${[0, 90, 180, 270][i]})" opacity=".7">
          <path d="M${(-m * 0.13).toFixed(1)} ${(-m * 0.15).toFixed(1)} L${(m * 0.11).toFixed(1)} 0 L${(-m * 0.13).toFixed(1)} ${(m * 0.15).toFixed(1)}" fill="none" stroke="#fff" stroke-width="${(m * 0.06).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>
        </g>`));
    });
  });

  /* centre, split into the four coloured triangles */
  const x0 = X(6), y0 = Y(6), w3 = cw * 3, h3 = ch * 3, mx = x0 + w3 / 2, my = y0 + h3 / 2;
  out.push(`<polygon points="${x0},${y0} ${x0 + w3},${y0} ${mx},${my}" fill="url(#pc1)"/>`);
  out.push(`<polygon points="${x0 + w3},${y0} ${x0 + w3},${y0 + h3} ${mx},${my}" fill="url(#pc2)"/>`);
  out.push(`<polygon points="${x0 + w3},${y0 + h3} ${x0},${y0 + h3} ${mx},${my}" fill="url(#pc3)"/>`);
  out.push(`<polygon points="${x0},${y0 + h3} ${x0},${y0} ${mx},${my}" fill="url(#pc0)"/>`);
  out.push(`<circle cx="${mx}" cy="${my}" r="${m * 1.1}" fill="url(#centreGlow)"/>`);
  out.push(`<rect x="${x0}" y="${y0}" width="${w3}" height="${h3}" fill="none" stroke="#d8d2c2" stroke-width="${Math.max(0.8, m * 0.04)}"/>`);

  $('#art').setAttribute('viewBox', `0 0 ${w} ${h}`);
  $('#art').setAttribute('preserveAspectRatio', 'none');
  $('#art').innerHTML = out.join('');
}

/* ══ the garden wheel board (five or six halls) ═════════ */
/* every position is polar, so the wheel keeps its shape at any board size */
function wheelLayout(w, h) {
  const S = Math.min(w, h);
  const cx = w / 2, cy = h / 2;
  const RX = (w / 2) * 0.885;
  const RY = (h / 2) * 0.885;
  const cell = S * 0.056;
  const hubR = S * 0.115;
  const rad = (d) => (d * Math.PI) / 180;
  const polar = (d, kx = RX, ky = RY) => ({
    x: cx + Math.cos(rad(d)) * kx,
    y: cy + Math.sin(rad(d)) * ky
  });
  /* walk the ellipse by arc length, so every track square sits the same
     distance from its neighbours and the ring reads as one paved path */
  const walk = [];
  let perim = 0;
  for (let i = 0; i <= 1440; i++) {
    const a = (i / 1440) * Math.PI * 2 - Math.PI / 2;
    const p = { x: cx + Math.cos(a) * RX, y: cy + Math.sin(a) * RY };
    if (i) perim += Math.hypot(p.x - walk[i - 1].x, p.y - walk[i - 1].y);
    walk.push(p);
  }
  const atLength = (d) => {
    let target = d;
    for (let i = 1; i < walk.length; i++) {
      const seg = Math.hypot(walk[i].x - walk[i - 1].x, walk[i].y - walk[i - 1].y);
      if (target <= seg) {
        const t = seg ? target / seg : 0;
        return {
          x: walk[i - 1].x + (walk[i].x - walk[i - 1].x) * t,
          y: walk[i - 1].y + (walk[i].y - walk[i - 1].y) * t,
          dx: walk[i].x - walk[i - 1].x,
          dy: walk[i].y - walk[i - 1].y
        };
      }
      target -= seg;
    }
    const last = walk[walk.length - 1];
    return { x: last.x, y: last.y, dx: 1, dy: 0 };
  };
  const gap = perim / RING_LEN;
  const ring = [];
  for (let k = 0; k < RING_LEN; k++) {
    const p = atLength(k * gap);
    ring.push({ x: p.x, y: p.y, rot: (Math.atan2(p.dy, p.dx) * 180) / Math.PI });
  }
  const ringSize = gap * 1.16;

  /* home lanes are laid out cell by cell, from their ring square into the hub,
     so the run reads as one continuous walkway */
  const laneSize = cell * 1.3;
  const lanePoints = WHEEL.laneAng.map((ang, i) => {
    const outer = ring[(STARTS[i] + RING_END) % RING_LEN];
    const back = Math.hypot(cx - outer.x, cy - outer.y) || 1;
    const inner = { x: cx - ((cx - outer.x) / back) * hubR, y: cy - ((cy - outer.y) / back) * hubR };
    const ux = inner.x - outer.x, uy = inner.y - outer.y;
    const D = Math.hypot(ux, uy) || 1;
    const n = HOME_LANES[i].length;
    const s0 = Math.min(ringSize / 2 + laneSize / 2, D * 0.5);
    const sLast = Math.max(s0 + laneSize, D - laneSize / 2);
    const stepLen = n > 1 ? (sLast - s0) / (n - 1) : 0;
    return HOME_LANES[i].map((_, j) => {
      const s = s0 + j * stepLen;
      return { x: outer.x + (ux / D) * s, y: outer.y + (uy / D) * s };
    });
  });
  const laneRot = lanePoints.map((pts, i) => {
    const outer = ring[(STARTS[i] + RING_END) % RING_LEN];
    return (Math.atan2(pts[0].y - outer.y, pts[0].x - outer.x) * 180) / Math.PI;
  });
  const pads = WHEEL.padAng.map((ang) => polar(ang, RX * 0.52, RY * 0.52));

  const path = STARTS.map((s, i) => {
    const p = [];
    for (let k = 0; k <= RING_END; k++) p.push(ring[(s + k) % RING_LEN]);
    lanePoints[i].forEach((pt) => p.push(pt));
    p.push({ x: cx, y: cy });
    return p;
  });
  return {
    w, h, cw: cell, ch: cell,
    at: (c, r) => ({ x: c * cell, y: r * cell }),
    path, cr: cell * 0.5,
    wheel: { ring, ringSize, laneSize, lanePoints, laneRot, pads, padR: S * 0.076, hubR, RX, RY, cell, S, cx, cy }
  };
}

/* garden dressing: grass tufts and daisies in the lawn between the grounds and
   the road, seeded so the beds do not jump around on every repaint */
function gardenArt(cx, cy, RX, RY, cell) {
  let seed = 11;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const out = [];
  for (let i = 0; i < 74; i++) {
    const r = 0.71 + next() * 0.13;
    const a = next() * Math.PI * 2;
    const x = cx + Math.cos(a) * RX * r;
    const y = cy + Math.sin(a) * RY * r;
    if (next() < 0.58) {
      const s = cell * (0.26 + next() * 0.18);
      out.push(`<path d="M${x.toFixed(1)} ${y.toFixed(1)} q${(-s * 0.45).toFixed(1)} ${(-s * 0.75).toFixed(1)} ${(-s * 0.12).toFixed(1)} ${(-s).toFixed(1)} M${x.toFixed(1)} ${y.toFixed(1)} q${(s * 0.05).toFixed(1)} ${(-s * 0.6).toFixed(1)} ${(s * 0.34).toFixed(1)} ${(-s * 0.92).toFixed(1)} M${x.toFixed(1)} ${y.toFixed(1)} q${(s * 0.42).toFixed(1)} ${(-s * 0.66).toFixed(1)} ${(s * 0.82).toFixed(1)} ${(-s * 0.74).toFixed(1)}" stroke="#79b055" stroke-width="${(cell * 0.055).toFixed(1)}" fill="none" stroke-linecap="round" opacity=".6"/>`);
    } else {
      const s = cell * (0.15 + next() * 0.1);
      const petal = ['#fffaf2', '#ffe7f2', '#fff7cd'][Math.floor(next() * 3) % 3];
      const petals = [];
      for (let k = 0; k < 5; k++) {
        const pa = (k / 5) * Math.PI * 2;
        petals.push(`<circle cx="${(x + Math.cos(pa) * s * 0.78).toFixed(1)}" cy="${(y + Math.sin(pa) * s * 0.78).toFixed(1)}" r="${(s * 0.6).toFixed(1)}" fill="${petal}"/>`);
      }
      out.push(`<g opacity=".92">${petals.join('')}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(s * 0.5).toFixed(1)}" fill="#ffcf4a"/></g>`);
    }
  }
  return out;
}

function paintBoardWheel() {
  const { w, h, wheel } = L;
  const { ring, ringSize, laneSize, lanePoints, laneRot, pads, padR, hubR, RX, RY, cell, S, cx, cy } = wheel;
  const out = [];

  out.push(`<defs>
    <filter id="boardShadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="${(cell * 0.16).toFixed(1)}" stdDeviation="${(cell * 0.24).toFixed(1)}" flood-color="#3d5a35" flood-opacity=".26"/>
    </filter>
    <filter id="supGlow" x="-40%" y="-40%" width="180%" height="180%">
      <feDropShadow dx="0" dy="0" stdDeviation="${(cell * 0.12).toFixed(1)}" flood-color="#b98bea" flood-opacity=".8"/>
    </filter>
    <linearGradient id="supGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff6cf"/><stop offset=".45" stop-color="#ffd76e"/><stop offset="1" stop-color="#c79bf0"/>
    </linearGradient>
    ${palDefs()}
    <linearGradient id="lawnGrad" x1="0" y1="0" x2=".3" y2="1">
      <stop offset="0" stop-color="#eaf8d8"/><stop offset=".5" stop-color="#d6efba"/><stop offset="1" stop-color="#bfe29a"/>
    </linearGradient>
    <radialGradient id="lawnLight">
      <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="hubGlow">
      <stop offset="0" stop-color="#fff"/><stop offset=".65" stop-color="#fff9e2"/><stop offset="1" stop-color="#f4ecda"/>
    </radialGradient>
  </defs>`);

  /* a lawn, not a plain plate: the wheel sits in a walled garden */
  out.push(`<rect x="0" y="0" width="${w}" height="${h}" fill="url(#lawnGrad)"/>`);
  out.push(`<ellipse cx="${cx}" cy="${cy}" rx="${(w * 0.5).toFixed(1)}" ry="${(h * 0.5).toFixed(1)}" fill="url(#lawnLight)"/>`);
  out.push(...gardenArt(cx, cy, RX, RY, cell));

  /* the wide road bed the ring track sits on */
  out.push(`<ellipse cx="${cx}" cy="${cy}" rx="${RX.toFixed(1)}" ry="${RY.toFixed(1)}" fill="none" stroke="#ece0c0" stroke-width="${(cell * 2.15).toFixed(1)}"/>`);
  out.push(`<ellipse cx="${cx}" cy="${cy}" rx="${RX.toFixed(1)}" ry="${RY.toFixed(1)}" fill="none" stroke="#fffdf6" stroke-width="${(cell * 1.45).toFixed(1)}" opacity=".66"/>`);

  /* the grounds go down after the lanes, so a lane never covers a name */
  const groundsFrom = out.length;
  /* a hero and a name in each pie */
  pads.forEach((pad, i) => {
    const px = pad.x, py = pad.y;
    const rp = padR;
    const pal = PALETTE[i];
    const pl = state.players[i];
    out.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${rp.toFixed(1)}" fill="url(#pc${i})" filter="url(#boardShadow)"/>`);
    out.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${rp.toFixed(1)}" fill="url(#pcGloss)"/>`);
    out.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(rp * 0.9).toFixed(1)}" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="${(rp * 0.1).toFixed(1)}"/>`);
    out.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(rp * 0.79).toFixed(1)}" fill="#fffdf7" stroke="${pal.d}" stroke-opacity=".22" stroke-width="${(rp * 0.055).toFixed(1)}"/>`);
    if (pl) {
      out.push(heroAt(pl.hero, px, py + rp * 0.24, rp * 0.8));
      const nm = String(pl.name || `Player ${i + 1}`).trim().slice(0, 12).toUpperCase();
      const fs = Math.max(7, Math.min(rp * 0.27, (rp * 1.3) / Math.max(4, nm.length * 0.6)));
      out.push(`<text x="${px.toFixed(1)}" y="${(py + rp * 0.8).toFixed(1)}" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-weight="900" font-size="${fs.toFixed(1)}" letter-spacing="${(fs * 0.06).toFixed(1)}" fill="${pal.d}" paint-order="stroke" stroke="#fffdf7" stroke-width="${(fs * 0.16).toFixed(1)}">${esc(nm)}</text>`);
    }
  });

  const grounds = out.splice(groundsFrom);

  /* the home lanes, each cell pointing at the centre */
  const lc = laneSize;
  lanePoints.forEach((cells, i) => {
    cells.forEach((p) => {
      out.push(`<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${laneRot[i].toFixed(1)})">
        <rect x="${(-lc / 2).toFixed(1)}" y="${(-lc / 2).toFixed(1)}" width="${lc.toFixed(1)}" height="${lc.toFixed(1)}" rx="${(lc * 0.22).toFixed(1)}" fill="url(#pc${i})" stroke="${PALETTE[i].d}" stroke-width="${(lc * 0.06).toFixed(1)}"/>
        <path d="M${(-lc * 0.17).toFixed(1)} ${(-lc * 0.19).toFixed(1)} L${(lc * 0.17).toFixed(1)} 0 L${(-lc * 0.17).toFixed(1)} ${(lc * 0.19).toFixed(1)}" fill="none" stroke="#fff" stroke-width="${(lc * 0.075).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>
      </g>`);
    });
  });

  out.push(...grounds);

  /* the ring squares, turned to follow the wheel */
  const cs = ringSize;
  ring.forEach((p, i) => {
    const owner = STARTS.indexOf(i);
    let fill = '#fff8e9', stroke = '#e2d4b2', extra = '', icon = '';
    if (owner >= 0) {
      fill = `url(#pc${owner})`;
      stroke = PALETTE[owner].d;
      extra = `<circle r="${(cs * 0.2).toFixed(1)}" fill="none" stroke="#fff" stroke-width="${(cs * 0.075).toFixed(1)}" opacity=".85"/>`;
    }
    if (SUPER.has(i)) {
      fill = '#f8f2ff';
      stroke = '#d7c2f2';
      extra = `<rect x="${(-cs * 0.33).toFixed(1)}" y="${(-cs * 0.33).toFixed(1)}" width="${(cs * 0.66).toFixed(1)}" height="${(cs * 0.66).toFixed(1)}" rx="${(cs * 0.2).toFixed(1)}" fill="url(#supGrad)" stroke="#a678e0" stroke-width="${(cs * 0.06).toFixed(1)}" filter="url(#supGlow)"/>`;
      icon = '⚡';
    } else if (PUNISH.has(i)) {
      fill = '#ffece2';
      stroke = '#f0b795';
      icon = '🌀';
    } else if (BOOST.has(i)) {
      fill = '#e6f5ff';
      stroke = '#a3cfea';
      icon = '🚀';
    }
    out.push(`<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(1)})">
      <rect x="${(-cs / 2).toFixed(1)}" y="${(-cs / 2).toFixed(1)}" width="${cs.toFixed(1)}" height="${cs.toFixed(1)}" rx="${(cs * 0.24).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="${(cs * 0.07).toFixed(1)}"/>${extra}</g>`);
    if (icon) out.push(`<text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" font-size="${(cs * 0.6).toFixed(1)}" text-anchor="middle" dominant-baseline="central">${icon}</text>`);
  });

  /* the five-pointed centre the racers come home to */
  out.push(`<circle cx="${cx}" cy="${cy}" r="${(hubR * 1.2).toFixed(1)}" fill="#f4ecda" opacity=".55"/>`);
  const slice = 360 / STARTS.length;
  WHEEL.laneAng.forEach((ang, i) => {
    const a0 = (ang * Math.PI) / 180, a1 = ((ang + slice) * Math.PI) / 180;
    const p0 = { x: cx + Math.cos(a0) * hubR, y: cy + Math.sin(a0) * hubR };
    const p1 = { x: cx + Math.cos(a1) * hubR, y: cy + Math.sin(a1) * hubR };
    out.push(`<polygon points="${cx.toFixed(1)},${cy.toFixed(1)} ${p0.x.toFixed(1)},${p0.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}" fill="url(#pc${i})" opacity=".95"/>`);
  });
  out.push(`<circle cx="${cx}" cy="${cy}" r="${hubR.toFixed(1)}" fill="none" stroke="#fff" stroke-width="${(S * 0.008).toFixed(1)}" opacity=".85"/>`);
  out.push(`<circle cx="${cx}" cy="${cy}" r="${(hubR * 0.36).toFixed(1)}" fill="url(#hubGlow)"/>`);

  $('#art').setAttribute('viewBox', `0 0 ${w} ${h}`);
  $('#art').setAttribute('preserveAspectRatio', 'none');
  $('#art').innerHTML = out.join('');
}

/* ══ move effects ════════════════════════════════════════ */
/* short-lived sprites: shockwaves, sparks, flames and flying numbers make a
   booster, a punisher and a power pull read as real events */
function fxNode(cls, x, y, vars, html) {
  const layer = $('#fx');
  if (!layer) return null;
  const el = document.createElement('div');
  el.className = cls;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  if (vars) Object.entries(vars).forEach(([k, v]) => el.style.setProperty(k, v));
  if (html) el.innerHTML = html;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1300);
  return el;
}

const spark = (x, y, color, n = 9, spread = 58) => {
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.6;
    const d = spread * (0.55 + Math.random() * 0.85);
    fxNode('fx-spark', x, y, {
      '--dx': `${(Math.cos(a) * d).toFixed(1)}px`,
      '--dy': `${(Math.sin(a) * d).toFixed(1)}px`,
      background: color,
      'animation-delay': `${Math.round(Math.random() * 90)}ms`
    });
  }
};
const shock = (x, y, color) => fxNode('fx-ring', x, y, { 'border-color': color });
const floatText = (x, y, text, color) => fxNode('fx-text', x, y, { color }, esc(text));
const flame = (x, y) => fxNode('fx-flame', x, y, null, '');
const puff = (x, y) => fxNode('fx-puff', x, y, null, '');
const shakeBoard = () => {
  const b = $('#board');
  if (!b) return;
  b.classList.remove('shake');
  void b.offsetWidth;
  b.classList.add('shake');
  setTimeout(() => b.classList.remove('shake'), 540);
};
const dust = (x, y) => fxNode('fx-dust', x, y, null, '');
const swirl = (x, y) => fxNode('fx-swirl', x, y, null, '');
const trail = (x, y, color, size) => fxNode('fx-trail', x, y, { background: color, width: `${size}px`, height: `${size}px` });
const streak = (x, y) => trail(x, y, 'rgba(255, 172, 74, .8)', 30);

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
      el.style.setProperty('--pc-hi', PALETTE[i].hi);
      el.style.setProperty('--pc-d', PALETTE[i].d);
      el.innerHTML = `<span class="tok-base"></span>${heroSVG(pl.hero)}`;
      el.addEventListener('click', () => onTokenClick(i, ti));
      wrap.appendChild(el);
      pl.els[ti] = el;
    });
  });
}

/* racers that share a square stand in a little ring, and racers waiting in the
   centre spread across their slice of the hub — 2, 3 or 4 characters all fit */
function drawToken(pi, ti, snap) {
  const pl = state.players[pi];
  const el = pl && pl.els[ti];
  if (!el) return;
  const p = pl.tokens[ti];
  const pos = L.path[pi][p];
  const mates = pl.tokens.reduce((acc, v, i) => (v === p ? acc.concat(i) : acc), []);
  const n = mates.length;
  const k = Math.max(0, mates.indexOf(ti));
  let dx = 0, dy = 0;
  if (p === HOME_POS) {
    const base = (Math.PI * 2 * pi) / state.players.length;
    const a = base + (k - (n - 1) / 2) * 0.46;
    const r = L.cr * (n > 1 ? 1.06 : 0.95);
    dx = Math.cos(a) * r;
    dy = Math.sin(a) * r;
  } else if (n > 1) {
    const a = (Math.PI * 2 * k) / n - Math.PI / 2;
    const r = L.cr * (n === 2 ? 0.64 : 0.82);
    dx = Math.cos(a) * r;
    dy = Math.sin(a) * r * 0.6 + L.cr * 0.08;
  }
  if (snap) el.classList.add('snap');
  el.style.transform = `translate3d(${pos.x + dx}px, ${pos.y + dy}px, 0) translate(-50%, -78%)`;
  if (snap) requestAnimationFrame(() => el.classList.remove('snap'));
}

function placeToken(pi, ti, snap) {
  if (!L) return;
  drawToken(pi, ti, snap);
  /* the friends already on that square re-spread around it */
  const pl = state.players[pi];
  const p = pl.tokens[ti];
  pl.tokens.forEach((v, i) => { if (i !== ti && v === p) drawToken(pi, i, false); });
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
  syncRollBox();
}

/* ── the player's box: small, sitting in the outer corner of its quadrant ── */
function yardRectOf(pi) {
  const yd = YARDS[pi];
  if (!L || !yd) return null;
  const { cw, ch } = L;
  const padX = cw * 0.16, padY = ch * 0.16;
  const bw = cw * 3, bh = ch * 3;
  return {
    x: yd.col > 7 ? (yd.col + 6) * cw - bw - padX : yd.col * cw + padX,
    /* the bottom boxes leave room for the full-screen pill under them */
    y: yd.row > 7 ? (yd.row + 6) * ch - bh - Math.max(padY, 58) : yd.row * ch + padY,
    w: bw,
    h: bh
  };
}

/* ── the ROLL control lives in the player's own box ─────── */
function yardBoxRect(pi) {
  if (!L) return null;
  if (MAP_ID >= 5) {
    const pad = L.wheel && L.wheel.pads && L.wheel.pads[pi];
    if (!pad) return null;
    const r = L.wheel.padR;
    return { x: pad.x - r, y: pad.y - r, w: r * 2, h: r * 2 };
  }
  const r = yardRectOf(pi);
  if (!r) return null;
  const g = Math.min(L.cw, L.ch) * 0.04;
  return { x: r.x - g, y: r.y - g, w: r.w + g * 2, h: r.h + g * 2 };
}

function syncRollBox() {
  const el = $('#yardRoll');
  if (!el) return;
  const pl = state.players[state.turn];
  const canRoll = pl && (state.phase === 'roll' || state.phase === 'rolling');
  const box = state.started && canRoll && L ? yardBoxRect(state.turn) : null;
  if (!box) { el.classList.remove('show'); return; }
  el.style.left = `${box.x}px`;
  el.style.top = `${box.y}px`;
  el.style.width = `${box.w}px`;
  el.style.height = `${box.h}px`;
  el.style.setProperty('--rb', `${Math.min(box.w, box.h)}px`);
  const pal = PALETTE[state.turn];
  el.style.setProperty('--rc', pal.c);
  el.style.setProperty('--rcd', pal.d);
  if (state.phase === 'roll') {
    $('#yardRollNum').textContent = 'ROLL';
    $('#yardRollSub').textContent = state.diceCount === 1 ? 'tap to roll' : '2 dice · tap';
  }
  el.classList.add('show');
}

function hideRollBox() {
  $('#yardRoll')?.classList.remove('show');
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
    $('#rollSub').textContent = state.diceCount === 1 ? '1 dice' : '2 dice';
  } else if (state.phase === 'target') {
    $('#rollNum').textContent = '⚡';
    $('#rollSub').textContent = 'tap a foe';
  }

  $('#playersBox').innerHTML = state.players.map((p, i) => {
    const dots = p.tokens.map((v) => `<i class="${v === HOME_POS ? 'done' : ''}"></i>`).join('');
    return `<div class="pl-row${i === state.turn ? ' turn' : ''}" style="--pc:${PALETTE[i].c};--tint:${PALETTE[i].tint}">
      <span class="pl-dot"></span>
      <span class="pl-av">${heroSVG(p.hero)}</span>
      <span class="pl-name">${esc(p.name)}</span>
      <span class="pl-home">${dots}</span>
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
  syncRollBox();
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
  const yardBtn = $('#yardRoll');
  yardBtn?.classList.add('rolling');
  syncRollBox();
  for (let i = 0; i < 8; i++) {
    const face = String(rnd(1, 6));
    $('#rollNum').textContent = face;
    if ($('#yardRollNum')) $('#yardRollNum').textContent = face;
    if ($('#yardRollSub')) $('#yardRollSub').textContent = 'rolling'; 
    await sleep(Math.min(52, SPEED));
  }
  btn.classList.remove('rolling');
  yardBtn?.classList.remove('rolling');
  btn.classList.remove('pop');
  void btn.offsetWidth;
  btn.classList.add('pop');
  $('#rollNum').textContent = String(total);
  $('#rollSub').textContent = dice.length > 1 ? dice.join(' + ') : '1 dice';
  if ($('#yardRollNum')) $('#yardRollNum').textContent = String(total);
  if ($('#yardRollSub')) $('#yardRollSub').textContent = dice.length > 1 ? dice.join(' + ') : 'rolled';

  /* the number lingers in the box for a beat, then the character comes back */
  await pause(620);
  hideRollBox();

  const six = dice.includes(6);
  const movable = pl.tokens.map((p, ti) => ({ p, ti })).filter((o) => o.p < HOME_POS);

  if (!movable.length) {
    await pause(300);
    await afterMove({ captured: false, power: null, home: false }, six);
    busy = false;
    return;
  }
  if (movable.length === 1 || movable.every((o) => o.p === movable[0].p)) {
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
  state.pull = pullSteps();
  if (!powerTargets(pi).length) {
    toast('No target ⚡ Roll again', 'good');
    await pause(420);
    state.phase = 'roll';
    updateUI();
    return;
  }
  state.targetExtra = Boolean(extra);
  state.phase = 'target';
  toast(`Power ⚡ tap a foe — back ${state.pull}`, 'good');
  updateUI();
}

async function pickTarget(oi, ti) {
  if (busy || state.phase !== 'target') return;
  busy = true;
  const extra = state.targetExtra;
  state.phase = 'moving';
  updateUI();
  const op = state.players[oi];
  const pulled = state.pull || pullSteps();
  toast(`${op.name} pulled back ${pulled}! 💥`, 'bad');
  await jump(oi, ti, -pulled);
  await finishTurn(extra);
  busy = false;
}

/* one beat per square: a hop on a walk, flames on a boost, a drag on a pull */
async function walkTo(pi, ti, to, mode = 'walk') {
  const pl = state.players[pi];
  const el = pl.els[ti];
  const dir = Math.sign(to - pl.tokens[ti]);
  if (!dir) return;
  let guard = 0;
  while (pl.tokens[ti] !== to && guard++ < 60) {
    const from = L.path[pi][pl.tokens[ti]];
    pl.tokens[ti] += dir;
    const at = L.path[pi][pl.tokens[ti]];
    if (mode === 'boost') {
      flame(at.x, at.y + L.cr * 0.5);
      streak(from.x, from.y);
    } else if (mode === 'pull') {
      puff(at.x, at.y);
      trail(from.x, from.y, 'rgba(255, 96, 128, .7)', L.cr * 1.3);
    } else {
      dust(from.x, from.y);
      el.classList.remove('hop');
      void el.offsetWidth;
      el.classList.add('hop');
    }
    placeToken(pi, ti);
    await sleep(mode === 'boost' ? 145 : mode === 'pull' ? 110 : Math.max(180, SPEED));
  }
  el.classList.remove('hop');
}

/* backwards moves are dragged back with a red wake, forwards moves rocket */
async function jump(pi, ti, delta) {
  const pl = state.players[pi];
  const from = pl.tokens[ti];
  const to = Math.max(0, Math.min(HOME_POS, from + delta));
  const dir = Math.sign(to - from);
  if (!dir) return;
  const el = pl.els[ti];
  const forward = dir > 0;
  const start = L.path[pi][from];

  el.classList.add('lift', forward ? 'boost' : 'yank');
  if (forward) {
    spark(start.x, start.y, '#ffc44d', 12, 58);
    shock(start.x, start.y, '#ffc44d');
    floatText(start.x, start.y - L.cr * 0.6, `+${Math.abs(to - from)}`, '#2f9e64');
  } else {
    shock(start.x, start.y, '#ff4a63');
    spark(start.x, start.y, '#ff5c7a', 12, 54);
    floatText(start.x, start.y - L.cr * 0.6, `${to - from}`, '#f0324f');
    shakeBoard();
  }

  await walkTo(pi, ti, to, forward ? 'boost' : 'pull');
  el.classList.remove('boost', 'yank');

  const end = L.path[pi][pl.tokens[ti]];
  if (forward) spark(end.x, end.y, '#ffe089', 10, 52);
  else { shock(end.x, end.y, '#ff4a63'); spark(end.x, end.y, '#ff8a9e', 10, 48); }
}

function captureAt(pi, ring) {
  if (ring < 0) return false;
  let hit = false;
  state.players.forEach((op, oi) => {
    if (oi === pi) return;
    op.tokens.forEach((p, ti) => {
      if (p > 0 && p <= RING_END && ringIndexOf(oi, p) === ring) {
        const spot = L.path[oi][p];
        op.tokens[ti] = 0;
        placeToken(oi, ti);
        const el = op.els[ti];
        if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
        shock(spot.x, spot.y, '#ff3f63');
        spark(spot.x, spot.y, '#ff93a8', 14, 68);
        floatText(spot.x, spot.y - L.cr * 0.7, 'BACK!', '#e02a4c');
        shakeBoard();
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
  el.classList.add('lift');
  await walkTo(pi, ti, target, 'walk');
  el.classList.remove('lift');

  const res = { captured: false, power: null, home: false };

  if (pl.tokens[ti] <= RING_END) {
    res.captured = captureAt(pi, ringIndexOf(pi, pl.tokens[ti]));
  }

  /* punisher / booster / superpower box under the character */
  if (pl.tokens[ti] <= RING_END) {
    const r = ringIndexOf(pi, pl.tokens[ti]);
    const pop = () => { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };
    const here = L.path[pi][pl.tokens[ti]];
    if (PUNISH.has(r)) {
      const back = rnd(1, 6);
      pop();
      swirl(here.x, here.y);
      spark(here.x, here.y, '#d08a5c', 10, 50);
      toast(`Punisher 🌀 back ${back}`, 'bad');
      await pause(180);
      await jump(pi, ti, -back);
    } else if (BOOST.has(r)) {
      const on = rnd(5, 11);
      pop();
      toast(`Booster 🚀 ahead ${on}`, 'good');
      await pause(160);
      await jump(pi, ti, on);
    } else if (SUPER.has(r)) {
      res.power = Math.random() < 0.5 ? 'pull' : 'again';
      pop();
      shock(here.x, here.y, '#a678e0');
      spark(here.x, here.y, '#c79bf0', 12, 62);
      toast(res.power === 'pull' ? 'Superpower ⚡ pull a foe back 8–12' : 'Superpower ⚡ extra roll', 'good');
      await pause(340);
    }
    if (pl.tokens[ti] <= RING_END) {
      res.captured = captureAt(pi, ringIndexOf(pi, pl.tokens[ti])) || res.captured;
    }
  }

  if (pl.tokens[ti] === HOME_POS) {
    el.classList.add('home');
    const end = L.path[pi][HOME_POS];
    shock(end.x, end.y, '#ffd75e');
    spark(end.x, end.y, '#ffe089', 16, 86);
    floatText(end.x, end.y - L.cr * 0.9, 'HOME!', '#c98a12');
    res.home = true;
  }
  updateUI();
  return res;
}

/* applies turn rules, home powers, double-six powers and superpower boxes */
async function afterMove(res, six) {
  const pi = state.turn, pl = state.players[pi];
  if (!pl) return;
  if (pl.tokens.every((p) => p === HOME_POS)) { finish(pi); return; }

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
  if (res.home) { toast('Home! ⚡ power earned', 'good'); power = 'pull'; }
  else if (streakPower) { toast('Double six! ⚡ power earned', 'good'); power = 'pull'; }
  if (power) { await beginPower(power, extra); return; }

  await finishTurn(extra);
}

async function finishTurn(extra) {
  await pause(170);
  const pi = state.turn, pl = state.players[pi];
  if (!pl) return;
  if (pl.tokens.every((p) => p === HOME_POS)) { finish(pi); return; }
  if (extra) { state.phase = 'roll'; updateUI(); return; }
  state.turn = (state.turn + 1) % state.players.length;
  state.sixStreak = 0;
  state.phase = 'roll';
  updateUI();
  const tc = $('#turnCard');
  if (tc) { tc.classList.remove('turn-flash'); void tc.offsetWidth; tc.classList.add('turn-flash'); }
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
let gotis = 2;
const DICE_KEY = 'ludo_dice_v1';
const GOTI_KEY = 'ludo_goti_v1';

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
  applyMap(names.length >= 5 ? names.length : 4);
  state.players = names.map((name, i) => ({ name, hero: i, tokens: Array.from({ length: gotis }, () => 0), els: [] }));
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
  hideRollBox();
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
    $('#countLabel').textContent = playerCount >= 5 ? `${playerCount} players · wheel board` : `${playerCount} players`;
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

$$('#gotiMode .mini-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    gotis = Number(btn.dataset.goti);
    state.goti = gotis;
    $$('#gotiMode .mini-btn').forEach((b) => b.classList.toggle('on', b === btn));
    try { localStorage.setItem(GOTI_KEY, String(gotis)); } catch { /* ignore */ }
  });
});

/* leave the game and go back to the dashboard shell */
function goDashboard() {
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  if (window.parent !== window) window.parent.postMessage({ type: 'GPA_EXIT_LUDO' }, window.location.origin);
  else window.location.href = '/';
}

function toggleFull() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.().catch(() => {});
}

$('#btnStart').addEventListener('click', startGame);
$('#btnRoll').addEventListener('click', () => { if (state.phase === 'roll') roll(); });
$('#yardRoll')?.addEventListener('click', () => { if (state.phase === 'roll' && !busy) roll(); });
$('#btnAgain').addEventListener('click', backToSetup);
$('#btnFull').addEventListener('click', toggleFull);
$('#btnFull2')?.addEventListener('click', toggleFull);
['btnExit', 'btnExitSetup', 'btnExit2', 'btnExitPlay'].forEach((id) => $('#' + id)?.addEventListener('click', goDashboard));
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

try {
  const saved = Number(localStorage.getItem(GOTI_KEY) || '2');
  if (saved >= 2 && saved <= 4) {
    gotis = saved;
    state.goti = saved;
    $$('#gotiMode .mini-btn').forEach((b) => b.classList.toggle('on', Number(b.dataset.goti) === saved));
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
  getGoti: () => gotis,
  setSpeed: (ms) => { SPEED = ms; },
  forceDice: (vals) => { forcedDice = vals; }
};
