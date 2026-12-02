/* ══════════════════════════════════════════════════════════════
   Snakes & Ladders · Punjabi Words
   100 numbered tiles, each hiding a Punjabi word. Roll, land,
   pronounce. Two rules keep the race lively:
     · right  → +5 points (and a ladder if you stand on one)
     · wrong  → 6 steps back
     · snake head → a real snake rises, bites and drags you to
       its tail
     · two 6s in a row, or five correct answers in a row → one
       superpower: push a rival 6 back
   2–6 players on one screen, editable names, first three win.
   ══════════════════════════════════════════════════════════════ */

const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ── the word bank (a fresh word is drawn for every question) ── */
const WORDS = [
  'ਗਾਜਰ', 'ਚਾਦਰ', 'ਪਾਲਕ', 'ਜਾਮਣ', 'ਸਾਬਣ', 'ਦਾਤਣ',
  'ਅਨਾਰ', 'ਜਹਾਜ਼', 'ਫਰਾਕ', 'ਦਵਾਤ', 'ਬਸਤਾ', 'ਚਰਖਾ',
  'ਡਾਕਟਰ', 'ਸਰਦਾਰ', 'ਅਰਦਾਸ', 'ਦਸਤਾਰ', 'ਪਰਸ਼ਾਦ', 'ਬਹਾਦਰ',
  'ਕਿਰਨ', 'ਮਿਰਚ', 'ਕਿਰਤ', 'ਗਿਟਕ', 'ਸਿਹਤ', 'ਫ਼ਿਲਮ',
  'ਬਿਮਾਰ', 'ਕਿਸਾਨ', 'ਨਿਤਾਰ', 'ਵਿਵਾਦ', 'ਸਿਤਾਰ', 'ਵਿਚਾਰ',
  'ਸ਼ਹਿਰ', 'ਲਹਿਰ', 'ਸ਼ਹਿਦ', 'ਗਹਿਣ',
  'ਬਿਕਸ਼', 'ਰਿਸ਼ਤਾ', 'ਸਿਰਕਾ', 'ਚਿਮਟਾ', 'ਕਿਰਪਾ', 'ਕਵਿਤਾ',
  'ਕਿਸਮਤ', 'ਇਨਸਾਨ', 'ਕਿਰਪਾਨ', 'ਮਹਿਮਾਨ', 'ਬਿਸਤਰਾ', 'ਪਰਿਵਾਰ',
  'ਸਰੀਰ', 'ਲਕੀਰ', 'ਪਨੀਰ', 'ਕਮੀਜ਼', 'ਮਸ਼ੀਨ', 'ਜ਼ਮੀਨ',
  'ਪਤਲੀ', 'ਮਦਾਰੀ', 'ਮਲਾਈ', 'ਲਿਖਾਈ', 'ਕਿਆਰੀ',
  'ਵੀਰਵਾਰ', 'ਸਾਈਕਲ', 'ਨਾਰੀਅਲ', 'ਹਲਵਾਈ', 'ਪਟਵਾਰੀ', 'ਪਿਚਕਾਰੀ',
  'ਉਮਰ', 'ਹੁਕਮ', 'ਜਵਾਬ', 'ਦੁਕਾਨ', 'ਜ਼ਖਮ',
  'ਖਰਚਾ', 'ਤਰਨਾ', 'ਕੁੜਤਾ',
  'ਕੁਸ਼ਤੀ', 'ਕੁਰਸੀ', 'ਚਰਾਸੀ', 'ਗੁਲਾਬੀ',
  'ਪੁਸਤਕ', 'ਨੁਕਸਾਨ', 'ਬੁਖਾਰ', 'ਹੁਸ਼ਿਆਰ',
  'ਵੇਲਣਾ', 'ਸ਼ੇਰਨੀ', 'ਕੇਸਰੀ', 'ਪਲੇਟ', 'ਸਲੇਟ', 'ਸਵੇਰ',
  'ਕਰੇਲਾ', 'ਹਨੇਰਾ', 'ਵਢੇਰਾ', 'ਸਪੇਰਾ', 'ਜਲੇਬੀ', 'ਚਮੇਲੀ',
  'ਹਵੇਲੀ', 'ਸਲੋਨੀ', 'ਪਰਦੇਸ', 'ਬੇਸਮਝ',
  'ਬੈਠਕ', 'ਪੈਦਲ', 'ਸੈਡਲ', 'ਪੈਕਟ', 'ਜੈਕਟ',
  'ਸਫੈਦ', 'ਬਨੈਣ', 'ਜ਼ੈਬਰਾ', 'ਫੈਸਲਾ', 'ਹੈਵਾਨ', 'ਮੈਦਾਨ',
  'ਬੈਟਰੀ', 'ਬੈਠਣਾ', 'ਪੈਰਿਸ', 'ਮੈਨੀਕ', 'ਦੈਨਿਕ', 'ਸ਼ੈਤਾਨੀ',
  'ਐਤਵਾਰ', 'ਜਰਨੈਲ', 'ਅਪਰੈਲ', 'ਕਰਨੈਲ', 'ਲਾਲਟੈਨ',
  'ਭੋਜਨ', 'ਜੋਕਰ', 'ਬੋਹੜ', 'ਬੋਤਲ', 'ਗੋਲਕ',
  'ਕਟੋਰਾ', 'ਸੋਹਣਾ', 'ਕੋਟਲਾ', 'ਰਸੋਈ', 'ਕੋਇਲ',
  'ਖੋਪੜੀ', 'ਮੋਰਣੀ', 'ਦੋਸਤੀ', 'ਲੋਹੜੀ',
  'ਸੋਮਵਾਰ', 'ਹੋਣਹਾਰ', 'ਮਨੋਰਥ', 'ਸਰੋਵਰ', 'ਅਖਰੋਟ', 'ਖਰਗੋਸ਼',
  'ਔਰਤ', 'ਨੌਕਰ', 'ਮੌਸਮ', 'ਚੌਰਸ', 'ਰੌਣਕ', 'ਦੌਲਤ',
  'ਜੌਹਰੀ', 'ਅਜਗਰ',
  'ਪਕੌੜਾ', 'ਕਚੌਰੀ', 'ਲਾਹੌਰ',
  'ਚੌਧਰੀ', 'ਦੌੜਾਕ', 'ਬੋਲਣਾ', 'ਸੋਚਣਾ'
];

/* ── board furniture (number → number) ────────────────────── */
const LADDERS = [[4, 25], [13, 46], [21, 42], [33, 58], [45, 67], [52, 74], [63, 81], [71, 92]];
const SNAKES = [[97, 78], [91, 62], [87, 57], [76, 39], [68, 44], [59, 28], [47, 16], [36, 12], [24, 5]];

const COLORS = [
  ['#ff9d3d', '#e76f00'], ['#5b8dff', '#2f5fe0'], ['#38cf95', '#0c8f65'],
  ['#ff6fa8', '#dc3a7a'], ['#9a6bff', '#6c33dd'], ['#25c2df', '#0089a6']
];

const DICE_ROT = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 2: [90, 0] };

/* ── the six little racers ────────────────────────────────── */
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

/* ══════════════════════════════════════════════════════════
   state
   ══════════════════════════════════════════════════════════ */
const state = {
  players: [],
  turn: 0,
  wordPool: [],
  lastWord: '',
  finishers: [],
  phase: 'idle',       // idle | roll | moving | ask | power | over
  locked: true,
  sound: true,
  started: false,
  diceCount: 1
};

const loadJSON = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ?? fb; } catch { return fb; } };
const saveJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ══════════════════════════════════════════════════════════
   background fireflies
   ══════════════════════════════════════════════════════════ */
(function fireflies() {
  const host = $('fireflies');
  if (!host) return;
  let html = '';
  for (let i = 0; i < 26; i++) {
    const left = Math.round(Math.random() * 100);
    const top = Math.round(20 + Math.random() * 78);
    const dur = (9 + Math.random() * 11).toFixed(1);
    const delay = (-Math.random() * 14).toFixed(1);
    const size = (4 + Math.random() * 5).toFixed(1);
    html += `<i class="j-firefly" style="left:${left}%;top:${top}%;width:${size}px;height:${size}px;animation-duration:${dur}s,3.4s;animation-delay:${delay}s,${delay}s"></i>`;
  }
  host.innerHTML = html;
})();

/* ══════════════════════════════════════════════════════════
   board maths
   ══════════════════════════════════════════════════════════ */
function cellOf(n) {
  const i = Math.max(1, Math.min(100, n));
  const r = Math.floor((i - 1) / 10);      // 0 = bottom row
  const k = (i - 1) % 10;
  const col = r % 2 === 0 ? k : 9 - k;     // boustrophedon
  const row = 9 - r;
  return { col, row };
}
const pointOf = (n) => { const { col, row } = cellOf(n); return { x: col + 0.5, y: row + 0.5 }; };

function snakeGeom(head, tail, i) {
  const p = pointOf(head), q = pointOf(tail);
  const dx = q.x - p.x, dy = q.y - p.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const amp = Math.min(0.85, len * 0.16) * (i % 2 ? 1 : -1);
  const c1 = { x: p.x + dx * 0.3 + nx * amp, y: p.y + dy * 0.3 + ny * amp };
  const c2 = { x: p.x + dx * 0.72 - nx * amp * 0.9, y: p.y + dy * 0.72 - ny * amp * 0.9 };
  return { d: `M ${p.x} ${p.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${q.x} ${q.y}`, p, q, c1, c2 };
}

function ladderArt(foot, top) {
  const p = pointOf(foot), q = pointOf(top);
  const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len, w = 0.075;
  const a1 = { x: p.x + nx * w, y: p.y + ny * w }, a2 = { x: p.x - nx * w, y: p.y - ny * w };
  const b1 = { x: q.x + nx * w, y: q.y + ny * w }, b2 = { x: q.x - nx * w, y: q.y - ny * w };
  let rungs = '';
  const n = Math.max(3, Math.round(len / 0.33));
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const x1 = a1.x + (b1.x - a1.x) * k, y1 = a1.y + (b1.y - a1.y) * k;
    const x2 = a2.x + (b2.x - a2.x) * k, y2 = a2.y + (b2.y - a2.y) * k;
    rungs += `<line class="ladder-rung" x1="${x1.toFixed(3)}" y1="${y1.toFixed(3)}" x2="${x2.toFixed(3)}" y2="${y2.toFixed(3)}"/>`;
  }
  return `<g class="ladder">
    <line class="ladder-rail" x1="${a1.x.toFixed(3)}" y1="${a1.y.toFixed(3)}" x2="${b1.x.toFixed(3)}" y2="${b1.y.toFixed(3)}"/>
    <line class="ladder-rail" x1="${a2.x.toFixed(3)}" y1="${a2.y.toFixed(3)}" x2="${b2.x.toFixed(3)}" y2="${b2.y.toFixed(3)}"/>
    <line class="ladder-rail-hi" x1="${(a1.x - nx * 0.06).toFixed(3)}" y1="${(a1.y - ny * 0.06).toFixed(3)}" x2="${(b1.x - nx * 0.06).toFixed(3)}" y2="${(b1.y - ny * 0.06).toFixed(3)}"/>
    ${rungs}
  </g>`;
}

function snakeHeadArt(p, q, i) {
  const a = Math.atan2(p.y - q.y, p.x - q.x) * 180 / Math.PI;
  const t = `translate(${p.x.toFixed(3)} ${p.y.toFixed(3)}) rotate(${a.toFixed(1)})`;
  return `<g transform="${t}">
    <ellipse class="snake-head" rx=".155" ry=".12" fill="url(#snakeG${i % 3})"/>
    <ellipse class="snake-head-hi" cx="-.015" cy="-.04" rx=".075" ry=".028"/>
    <circle class="snake-eye" cx=".042" cy="-.058" r=".038"/>
    <circle class="snake-eye" cx=".042" cy=".058" r=".038"/>
    <circle class="snake-pupil" cx=".054" cy="-.058" r=".019"/>
    <circle class="snake-pupil" cx=".054" cy=".058" r=".019"/>
    <path class="snake-tongue" d="M .155 0 l .1 -.04 M .155 0 l .1 .04"/>
  </g>`;
}

/* ══════════════════════════════════════════════════════════
   setup screen
   ══════════════════════════════════════════════════════════ */
let draft = loadJSON('snakes_names_v1', ['Player 1', 'Player 2']);
if (!Array.isArray(draft) || draft.length < 2 || draft.length > 6) draft = ['Player 1', 'Player 2'];
draft = draft.map((s) => String(s).slice(0, 16));

function renderNames() {
  const grid = $('nameGrid');
  grid.innerHTML = draft.map((n, i) => `
    <label class="name-card">
      <span class="nc-avatar">${heroSVG(i)}</span>
      <input data-i="${i}" maxlength="16" value="${esc(n)}" placeholder="Name" aria-label="Player ${i + 1}" />
    </label>`).join('');
  grid.querySelectorAll('input').forEach((el) => {
    el.addEventListener('input', () => { draft[+el.dataset.i] = el.value; saveJSON('snakes_names_v1', draft); });
    el.addEventListener('focus', () => el.select());
  });
  $('pCountLabel').textContent = `${draft.length} players`;
  $('btnAdd').disabled = draft.length >= 6;
  $('btnRemove').disabled = draft.length <= 2;
}

$('btnAdd').addEventListener('click', () => { if (draft.length < 6) { draft.push('Player ' + (draft.length + 1)); saveJSON('snakes_names_v1', draft); renderNames(); } });
$('btnRemove').addEventListener('click', () => { if (draft.length > 2) { draft.pop(); saveJSON('snakes_names_v1', draft); renderNames(); } });
renderNames();

/* one die or two, chosen before the race */
try {
  state.diceCount = JSON.parse(localStorage.getItem('snakes_dice_v1') || '1') === 2 ? 2 : 1;
} catch { state.diceCount = 1; }

function renderDiceMode() {
  document.querySelectorAll('#diceMode .mini-btn').forEach((b) => {
    b.classList.toggle('on', +b.dataset.dice === state.diceCount);
  });
  const wrap = $('diceWrapB');
  if (wrap) wrap.hidden = state.diceCount < 2;
}

document.querySelectorAll('#diceMode .mini-btn').forEach((b) => {
  b.addEventListener('click', () => {
    state.diceCount = +b.dataset.dice === 2 ? 2 : 1;
    saveJSON('snakes_dice_v1', state.diceCount);
    renderDiceMode();
    sfx('pop');
  });
});
renderDiceMode();

/* ══════════════════════════════════════════════════════════
   build the board
   ══════════════════════════════════════════════════════════ */
function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* every question draws a fresh word — never the same twice in a row */
function pickWord() {
  if (!state.wordPool.length) {
    state.wordPool = shuffle(WORDS);
    if (state.wordPool.length > 1 && state.wordPool[0] === state.lastWord) {
      const last = state.wordPool.length - 1;
      [state.wordPool[0], state.wordPool[last]] = [state.wordPool[last], state.wordPool[0]];
    }
  }
  const i = Math.floor(Math.random() * state.wordPool.length);
  const word = state.wordPool.splice(i, 1)[0];
  state.lastWord = word;
  return word;
}

const ladderFeet = new Set(LADDERS.map(([f]) => f));
const ladderTops = new Set(LADDERS.map(([, t]) => t));
const snakeHeads = new Set(SNAKES.map(([h]) => h));

function boardDefs() {
  const palettes = [['#8ce6bd', '#2f9b73'], ['#b7ea8f', '#4f9d43'], ['#8fdcea', '#2b8ba3']];
  return `<defs>
    ${palettes.map(([a, b], i) => `<linearGradient id="snakeG${i}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/>
    </linearGradient>`).join('')}
    <linearGradient id="liveSnake" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#7fe0b6"/><stop offset="1" stop-color="#2e9c74"/>
    </linearGradient>
  </defs>`;
}

function buildBoard() {
  const grid = $('grid');
  let html = '';
  for (let n = 1; n <= 100; n++) {
    const { col, row } = cellOf(n);
    const alt = (col + row) % 2;
    const cls = [
      'tile',
      ladderFeet.has(n) ? 'is-ladder' : '',
      snakeHeads.has(n) ? 'is-snake' : '',
      ladderTops.has(n) ? 'ladder-top' : ''
    ].filter(Boolean).join(' ');
    html += `<div class="${cls}" data-n="${n}" data-alt="${alt}" style="grid-column:${col + 1};grid-row:${row + 1}">
      <div class="tile-in"><span class="tile-txt">${n}</span></div>
    </div>`;
  }
  grid.innerHTML = html;

  /* numbers drawn again above the snakes, so all 1–100 stay readable */
  const nums = $('numLayer');
  let numHtml = '';
  for (let n = 1; n <= 100; n++) {
    const { col, row } = cellOf(n);
    /* every number sits dead centre: the art shrinks around it instead of
       the number being moved out of the way */
    const x = col + 0.5;
    const y = row + 0.5;
    numHtml += `<span data-n="${n}" style="left:${x * 10}%;top:${y * 10}%">${n}</span>`;
  }
  nums.innerHTML = numHtml;

  const art = $('boardArt');
  art.innerHTML =
    boardDefs() +
    `<g class="ladders">${LADDERS.map(([f, t]) => ladderArt(f, t)).join('')}</g>` +
    `<g class="snakes">${SNAKES.map(([h, t], i) => {
      const g = snakeGeom(h, t, i);
      return `<path class="snake-ink" d="${g.d}"/>` +
        `<path class="snake-skin" d="${g.d}" stroke="url(#snakeG${i % 3})"/>` +
        `<path class="snake-shine" d="${g.d}"/>` +
        snakeHeadArt(g.p, g.q, i);
    }).join('')}</g>` +
    `<g id="strikeLayer"></g>`;
}

function createTokens() {
  const host = $('tokens');
  host.innerHTML = '';
  state.players.forEach((p) => {
    p.el = document.createElement('div');
    p.el.className = 'hero snap';
    p.el.title = p.name;
    p.el.innerHTML = heroSVG(p.idx) + '<span class="marker"></span>';
    host.appendChild(p.el);
  });
  placeTokens();
  requestAnimationFrame(() => {
    state.players.forEach((p) => p.el && p.el.classList.remove('snap'));
  });
}

let boardBox = { w: 1, h: 1 };
function measureBoard() {
  const inner = document.querySelector('.board-inner');
  if (!inner) return;
  boardBox = { w: inner.clientWidth || 1, h: inner.clientHeight || 1 };
}

/* Board units (0–10) → pixels, so a racer moves with a transform and the
   board underneath is never laid out or repainted again. */
function setHeroPos(p, x, y) {
  if (!p.el) return;
  const tf = `translate3d(${((x / 10) * boardBox.w).toFixed(1)}px, ${((y / 10) * boardBox.h).toFixed(1)}px, 0) translate(-50%, -84%)`;
  if (p.el.style.transform === tf) return;   // nothing moved: no style write
  p.el.style.transform = tf;
}

function placeTokens() {
  const groups = new Map();
  state.players.forEach((p) => {
    if (p.finished) { if (p.el) p.el.style.display = 'none'; return; }
    const key = p.pos;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  });
  groups.forEach((list, pos) => {
    const n = list.length;
    list.forEach((p, i) => {
      if (!p.el) return;
      const shift = (i - (n - 1) / 2) * 0.36;
      let x, y;
      if (pos === 0) { x = 0.55 + shift; y = 9.58; }
      else { const pt = pointOf(pos); x = pt.x + shift; y = pt.y; }
      setHeroPos(p, x, y);
      p.el.style.zIndex = String(10 + i);
    });
  });
}

/* ══════════════════════════════════════════════════════════
   side panel
   ══════════════════════════════════════════════════════════ */
function renderTurn() {
  const p = state.players[state.turn];
  if (!p) return;
  $('turnName').textContent = p.name;
  $('turnAvatar').innerHTML = heroSVG(p.idx);
  document.querySelectorAll('.hero').forEach((t) => t.classList.remove('turn'));
  if (p.el) p.el.classList.add('turn');
}

function renderSidePlayers() {
  $('sidePlayers').innerHTML = state.players.map((p) => {
    const active = !p.finished && state.players[state.turn] === p;
    return `<div class="p-row ${active ? 'on' : ''} ${p.finished ? 'out' : ''}" data-p="${p.idx}">
      <span class="p-dot">${heroSVG(p.idx)}</span>
      <span class="p-info"><b>${esc(p.name)}${p.power ? ' <span class="p-zap">⚡</span>' : ''}</b><span>${p.finished ? 'Winner' : (p.pos === 0 ? 'Start' : 'Tile ' + p.pos)} · ${p.score} pts</span></span>
      <span class="p-pos">${p.finished ? '✓' : p.pos}</span>
    </div>`;
  }).join('');
}

/* Update one player's tile readout in place. Rebuilding the whole side panel
   on every step was the main source of jank while a racer ran. */
function syncPos(p) {
  const row = document.querySelector(`.p-row[data-p="${p.idx}"]`);
  if (!row) return;
  const pos = row.querySelector('.p-pos');
  const info = row.querySelector('.p-info span');
  if (pos) pos.textContent = p.finished ? '✓' : p.pos;
  if (info) info.textContent = `${p.finished ? 'Winner' : (p.pos === 0 ? 'Start' : 'Tile ' + p.pos)} · ${p.score} pts`;
}

function renderWinners() {
  const medals = ['🥇', '🥈', '🥉'];
  $('winStrip').innerHTML = [0, 1, 2].map((i) => {
    const p = state.finishers[i];
    return `<div class="win-slot ${p ? 'filled' : ''}"><span class="medal">${medals[i]}</span><b>${p ? esc(p.name) : '—'}</b></div>`;
  }).join('');
}
renderWinners();

/* ══════════════════════════════════════════════════════════
   sound
   ══════════════════════════════════════════════════════════ */
let ac = null;
function audioCtx() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ac = new C();
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
function tone(freq, dur, type = 'sine', gain = 0.07, delay = 0) {
  if (!state.sound) return;
  const c = audioCtx(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  o.connect(g); g.connect(c.destination);
  const t = c.currentTime + delay;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o.stop(t + dur + 0.04);
}
function noiseBurst(dur = 0.5, gain = 0.1, from = 2600, to = 700) {
  if (!state.sound) return;
  const c = audioCtx(); if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1;
  bp.frequency.setValueAtTime(from, c.currentTime);
  bp.frequency.exponentialRampToValueAtTime(to, c.currentTime + dur);
  const g = c.createGain(); g.gain.value = gain;
  src.connect(bp); bp.connect(g); g.connect(c.destination);
  src.start();
}
function sfx(kind) {
  if (!state.sound) return;
  switch (kind) {
    case 'roll': noiseBurst(0.28, 0.09, 1400, 500); tone(180, 0.1, 'square', 0.03); break;
    case 'step': tone(660, 0.07, 'triangle', 0.035); break;
    case 'back': tone(320, 0.1, 'triangle', 0.04); break;
    case 'right': tone(660, 0.13, 'sine', 0.07); tone(880, 0.16, 'sine', 0.06, 0.11); tone(1180, 0.22, 'sine', 0.05, 0.22); break;
    case 'wrong': tone(220, 0.2, 'sawtooth', 0.05); tone(150, 0.34, 'sawtooth', 0.05, 0.12); break;
    case 'hiss': noiseBurst(0.55, 0.16, 4200, 1200); break;
    case 'bite': tone(130, 0.18, 'sawtooth', 0.09); tone(90, 0.26, 'sawtooth', 0.08, 0.06); break;
    case 'ladder': [520, 620, 740, 900].forEach((f, i) => tone(f, 0.14, 'triangle', 0.05, i * 0.08)); break;
    case 'power': [420, 560, 740, 980].forEach((f, i) => tone(f, 0.22, 'square', 0.035, i * 0.07)); break;
    case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, 'sine', 0.06, i * 0.11)); break;
    case 'pop': tone(440, 0.09, 'sine', 0.05); break;
  }
}

/* ══════════════════════════════════════════════════════════
   float points + toast
   ══════════════════════════════════════════════════════════ */
function floatPoints(text, x, y, color = '#0f9d6d') {
  const el = document.createElement('div');
  el.className = 'float-pts';
  el.textContent = text;
  el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.color = color;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}
function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = '0'; }, 1500);
  setTimeout(() => el.remove(), 1900);
}

/* ══════════════════════════════════════════════════════════
   confetti
   ══════════════════════════════════════════════════════════ */
const fx = $('fx');
const fxc = fx.getContext('2d');
let parts = [], fxRunning = false, dpr = 1;
function sizeFx() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  fx.width = Math.floor(innerWidth * dpr);
  fx.height = Math.floor(innerHeight * dpr);
  fxc.setTransform(dpr, 0, 0, dpr, 0, 0);
}
sizeFx();
window.addEventListener('resize', sizeFx);

function confettiBurst() {
  const cols = ['#ffd15c', '#ff8a3d', '#39d79b', '#5b8dff', '#ff6fa8', '#fff4cf'];
  for (let i = 0; i < 90; i++) {
    parts.push({
      x: innerWidth / 2 + (Math.random() - 0.5) * 220,
      y: innerHeight * 0.32 + (Math.random() - 0.5) * 80,
      vx: (Math.random() - 0.5) * 9,
      vy: -6 - Math.random() * 8,
      w: 5 + Math.random() * 7,
      h: 8 + Math.random() * 9,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      color: cols[i % cols.length],
      life: 1
    });
  }
  if (!fxRunning) { fxRunning = true; requestAnimationFrame(fxLoop); }
}
function fxLoop() {
  fxc.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 60);
  parts.forEach((p) => {
    p.vy += 0.22; p.vx *= 0.995;
    p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    p.life -= 0.004;
    fxc.save();
    fxc.translate(p.x, p.y);
    fxc.rotate(p.rot);
    fxc.globalAlpha = Math.max(0, Math.min(1, p.life));
    fxc.fillStyle = p.color;
    fxc.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    fxc.restore();
  });
  if (parts.length) requestAnimationFrame(fxLoop);
  else { fxc.clearRect(0, 0, innerWidth, innerHeight); fxRunning = false; }
}

/* ══════════════════════════════════════════════════════════
   the word — the tile spins 360° and its card slides out
   ══════════════════════════════════════════════════════════ */
const ask = { resolve: null, num: 0, word: '', openT: 0 };

function askWord(player, num, word) {
  return new Promise((resolve) => {
    ask.resolve = resolve;
    ask.num = num; ask.word = word;

    const tile = document.querySelector(`.tile[data-n="${num}"]`);
    const numEl = document.querySelector(`#numLayer span[data-n="${num}"]`);
    const card = $('askCard');

    $('askTile').textContent = 'Tile ' + num;
    $('askNum').textContent = num;
    $('askWord').textContent = word;

    if (tile) {
      const txt = tile.querySelector('.tile-txt');
      tile.classList.remove('spin', 'word');
      void tile.offsetWidth;
      tile.classList.add('spin');
      if (numEl) numEl.style.opacity = '0';
      setTimeout(() => {
        if (txt) txt.textContent = word;
        tile.classList.add('word');
        if (numEl) numEl.style.opacity = '0';
      }, 440);

      const r = tile.getBoundingClientRect();
      card.style.setProperty('--ox', (r.left + r.width / 2 - innerWidth / 2) + 'px');
      card.style.setProperty('--oy', (r.top + r.height / 2 - innerHeight / 2) + 'px');
    } else {
      card.style.setProperty('--ox', '0px');
      card.style.setProperty('--oy', '0px');
    }

    card.classList.remove('in', 'out');
    clearTimeout(ask.openT);
    ask.openT = setTimeout(() => {
      if (!ask.resolve) return;
      $('ask').hidden = false;
      card.classList.add('in');
      sfx('pop');
    }, 320);
  });
}

function answer(verdict) {
  if (!ask.resolve) return;
  const resolve = ask.resolve;
  ask.resolve = null;
  clearTimeout(ask.openT);
  $('askCard').classList.add('out');
  setTimeout(() => {
    $('ask').hidden = true;
    $('askCard').classList.remove('out', 'in');
  }, 250);
  resolve(verdict);
}

$('btnRight').addEventListener('click', () => answer('right'));
$('btnWrong').addEventListener('click', () => answer('wrong'));

/* put the tile’s number back once the card has gone */
function resetTile(num) {
  setTimeout(() => {
    const tile = document.querySelector(`.tile[data-n="${num}"]`);
    const numEl = document.querySelector(`#numLayer span[data-n="${num}"]`);
    if (!tile) return;
    const txt = tile.querySelector('.tile-txt');
    if (txt) txt.textContent = num;
    tile.classList.remove('spin', 'word');
    if (numEl) numEl.style.opacity = '';
  }, 820);
}

/* ══════════════════════════════════════════════════════════
   dice
   ══════════════════════════════════════════════════════════ */
let spinBonus = 0;
async function animateDice(values) {
  const els = [$('dice'), $('diceB')].slice(0, values.length).filter(Boolean);
  spinBonus += 360;
  els.forEach((el) => {
    el.style.transition = 'transform .22s ease-out';
    el.style.transform = `rotateX(${spinBonus + 150}deg) rotateY(${spinBonus + 240}deg)`;
  });
  await sleep(220);
  els.forEach((el, i) => {
    const [rx, ry] = DICE_ROT[values[i]];
    el.style.transition = 'transform .46s cubic-bezier(.22,1.25,.4,1)';
    el.style.transform = `rotateX(${spinBonus + rx}deg) rotateY(${spinBonus + ry}deg)`;
  });
  await sleep(470);
}

/* ══════════════════════════════════════════════════════════
   movement
   ══════════════════════════════════════════════════════════ */
function hopToken(p) {
  if (!p.el) return;
  p.el.classList.remove('hop');
  void p.el.offsetWidth;
  p.el.classList.add('hop');
  setTimeout(() => p.el && p.el.classList.remove('hop'), 200);
}

/* No exact roll needed: anything that reaches or passes 100 stops on 100. */
function pathFor(from, steps) {
  const target = Math.min(100, from + steps);
  const out = [];
  for (let n = from + 1; n <= target; n++) out.push(n);
  return out;
}

async function moveSteps(p, steps) {
  const path = pathFor(p.pos, steps);
  for (const n of path) {
    p.pos = n;
    hopToken(p);
    placeTokens();
    syncPos(p);
    sfx('step');
    await sleep(105);   // long enough for each slide to land before the next
  }
  const tile = document.querySelector(`.tile[data-n="${p.pos}"]`);
  if (tile) {
    tile.classList.add('landed');
    setTimeout(() => tile.classList.remove('landed'), 760);
  }
  if (path.length && path[path.length - 1] === 100) sfx('pop');
}

/* six steps back, one tile at a time */
async function backSteps(p, steps) {
  const target = Math.max(1, p.pos - steps);
  if (p.el) {
    p.el.classList.add('hit');
    setTimeout(() => p.el && p.el.classList.remove('hit'), 900);
  }
  while (p.pos > target) {
    p.pos -= 1;
    hopToken(p);
    placeTokens();
    syncPos(p);
    sfx('back');
    await sleep(95);
  }
  placeTokens();
}

const animate = (ms, fn) => new Promise((resolve) => {
  const t0 = performance.now();
  const frame = (now) => {
    const t = Math.min(1, (now - t0) / ms);
    fn(t);
    if (t < 1) requestAnimationFrame(frame); else resolve();
  };
  requestAnimationFrame(frame);
});

async function travelPath(p, pathEl, ms) {
  const len = pathEl.getTotalLength();
  if (!p.el) return;
  p.el.style.transition = 'none';
  await animate(ms, (t) => {
    const pt = pathEl.getPointAtLength(len * t);
    setHeroPos(p, pt.x, pt.y);
  });
  p.el.style.transition = '';
}

/* ══════════════════════════════════════════════════════════
   the real snake — it rises out of its head, bites, drags you
   ══════════════════════════════════════════════════════════ */
function liveSnakeHead() {
  const g = document.createElementNS(NS, 'g');
  g.innerHTML = `<ellipse class="lh-glow" rx=".95" ry=".95"/>
    <g class="lh-anim">
      <ellipse class="lh-head" rx=".42" ry=".33"/>
      <path class="lh-mouth" d="M .16 -.07 q .3 .07 0 .14 q -.06 -.07 0 -.14 z"/>
      <path class="lh-fang" d="M .33 -.06 l .11 .13 l -.03 -.14 z"/>
      <path class="lh-fang" d="M .33 .06 l .11 -.13 l -.03 .14 z"/>
      <circle class="lh-eye" cx=".08" cy="-.14" r=".075"/>
      <circle class="lh-eye" cx=".08" cy=".14" r=".075"/>
      <circle class="lh-pupil" cx=".11" cy="-.14" r=".035"/>
      <circle class="lh-pupil" cx=".11" cy=".14" r=".035"/>
      <path class="lh-tongue" d="M .46 0 q .2 .02 .26 -.08 M .46 0 q .2 .02 .26 .08"/>
    </g>`;
  return g;
}

async function snakeStrike(p, [head, tail]) {
  const idx = Math.max(0, SNAKES.findIndex((s) => s[0] === head && s[1] === tail));
  const layer = $('strikeLayer');
  const hp = pointOf(head);
  const tp = pointOf(tail);
  const ang = Math.atan2(hp.y - tp.y, hp.x - tp.x) * 180 / Math.PI;
  const geom = snakeGeom(head, tail, idx);

  const wrap = document.createElementNS(NS, 'g');
  wrap.setAttribute('transform', `translate(${hp.x.toFixed(3)} ${hp.y.toFixed(3)}) rotate(${ang.toFixed(1)})`);
  wrap.appendChild(liveSnakeHead());
  if (layer) layer.appendChild(wrap);

  $('sideNote').textContent = 'Ssss… snake!';
  sfx('hiss');
  document.body.classList.add('bitten');
  setTimeout(() => document.body.classList.remove('bitten'), 540);
      await sleep(420);

  document.body.classList.add('shake');
  sfx('bite');
  if (p.el) {
    const r = p.el.getBoundingClientRect();
    floatPoints('BITE!', r.left + r.width / 2, r.top + 6, '#d43152');
  }
  await sleep(360);
  document.body.classList.remove('shake');

  /* drag the racer down the body to the tail */
  const ghost = document.createElementNS(NS, 'path');
  ghost.setAttribute('d', geom.d);
  ghost.setAttribute('fill', 'none');
  ghost.setAttribute('stroke', 'none');
  $('boardArt').appendChild(ghost);

  sfx('hiss');
  await travelPath(p, ghost, 720);
  ghost.remove();

  p.pos = tail;
  placeTokens();
  syncPos(p);

  wrap.style.transition = 'opacity .3s';
  wrap.style.opacity = '0';
  setTimeout(() => wrap.remove(), 340);
  toast(`Snake bite! Down to ${tail}`);
  await sleep(520);
}

async function climbLadder(p, foot, top) {
  const a = pointOf(foot), b = pointOf(top);
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  sfx('ladder');
  if (!p.el) return;
  p.el.style.transition = 'none';
  await animate(640, (t) => {
    const wob = Math.sin(t * Math.PI * 5) * 0.09 * (1 - t);
    const x = a.x + dx * t + nx * wob;
    const y = a.y + dy * t + ny * wob;
    setHeroPos(p, x, y);
  });
  p.el.style.transition = '';
  p.pos = top;
  placeTokens();
  syncPos(p);
  sfx('pop');
  toast(`Ladder! Up to ${top}`);
  await sleep(500);
}

/* ══════════════════════════════════════════════════════════
   the superpower — two 6s in a row push a rival 6 back
   ══════════════════════════════════════════════════════════ */
const current = () => state.players[state.turn];

function updatePowerBar() {
  const bar = $('powerBar');
  const p = current();
  const rivals = p ? state.players.filter((x) => x !== p && !x.finished) : [];
  if (!state.started || !p || !p.power || state.phase !== 'roll' || !rivals.length) {
    bar.hidden = true;
    return;
  }
  $('powerText').textContent = `${p.name}: push a player back 6`;
  $('powerTargets').innerHTML = rivals.map((x) => `
    <button class="power-btn" data-i="${x.idx}" title="Push ${esc(x.name)} back 6">
      <span class="pd">${heroSVG(x.idx)}</span>${esc(x.name)}
    </button>`).join('');
  $('powerTargets').querySelectorAll('button').forEach((b) => {
    b.addEventListener('click', () => usePower(+b.dataset.i));
  });
  bar.hidden = false;
}

function grantPower(p) {
  p.power = 1;
  p.sixes = 0;
  p.streak = 0;
  sfx('power');
  toast(`⚡ ${p.name} earned a superpower!`);
  renderSidePlayers();
}

async function usePower(targetIdx) {
  const owner = current();
  const target = state.players[targetIdx];
  if (!owner || !owner.power || state.locked || !target || target.finished || target === owner) return;
  state.locked = true;
  state.phase = 'power';
  $('rollBtn').disabled = true;
  $('powerBar').hidden = true;
  owner.power = 0;
  renderSidePlayers();

  sfx('power');
  toast(`⚡ ${owner.name} pushes ${target.name} back 6`);
  $('sideNote').textContent = 'Superpower!';
  await backSteps(target, 6);
  if (target.el) {
    const r = target.el.getBoundingClientRect();
    floatPoints('-6', r.left + r.width / 2, r.top, '#e04363');
  }
  await sleep(300);

  state.phase = 'roll';
  state.locked = false;
  $('rollBtn').disabled = false;
  $('sideNote').textContent = 'Roll the dice or press Space';
  updatePowerBar();
}

/* ══════════════════════════════════════════════════════════
   turn flow
   ══════════════════════════════════════════════════════════ */
async function roll() {
  if (state.locked || state.phase !== 'roll' || !state.started) return;
  state.locked = true;
  state.phase = 'moving';
  $('rollBtn').disabled = true;
  $('powerBar').hidden = true;
  $('sideNote').textContent = 'Rolling…';

  const p = current();
  const dice = Array.from({ length: state.diceCount || 1 }, () => 1 + Math.floor(Math.random() * 6));
  const value = dice.reduce((a, b) => a + b, 0);

  if (dice.includes(6)) {
    p.sixes = (p.sixes || 0) + 1;
    if (p.sixes >= 2 && !p.power) grantPower(p);
  } else {
    p.sixes = 0;
  }

  sfx('roll');
  await animateDice(dice);
  $('sideNote').textContent = dice.length > 1
    ? `${p.name} → ${dice.join(' + ')} = ${value}`
    : `${p.name} → ${value}`;
  await sleep(80);

  await moveSteps(p, value);

  if (p.pos >= 100) { await finishPlayer(p); return; }
  await askPhase(p, value);
}

async function askPhase(p) {
  state.phase = 'ask';
  const num = p.pos;
  const word = pickWord();

  const verdict = await askWord(p, num, word);
  resetTile(num);
  await sleep(230);   // let the question card close before the board answers

  if (verdict === 'right') {
    p.score += 5;
    p.streak = (p.streak || 0) + 1;
    if (p.streak >= 5 && !p.power) grantPower(p);
    renderSidePlayers();
    sfx('right');
    const r = $('rollBtn').getBoundingClientRect();
    floatPoints('+5', r.left + r.width / 2, r.top - 8, '#0f9d6d');
    toast('Correct!');
    await sleep(190);

    const ladder = LADDERS.find(([f]) => f === num);
    if (ladder) {
      $('sideNote').textContent = 'Ladder!';
      await climbLadder(p, ladder[0], ladder[1]);
      if (p.pos >= 100) { await finishPlayer(p); return; }
    }
  } else {
    p.streak = 0;
    sfx('wrong');
    $('sideNote').textContent = 'Wrong — 6 steps back';
    toast('Wrong — 6 steps back');
    if (p.el) {
      const r = p.el.getBoundingClientRect();
      floatPoints('-6', r.left + r.width / 2, r.top, '#e04363');
    }
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 460);
    await backSteps(p, 6);
    await sleep(190);
  }

  /* stepped onto a snake head with the dice: the snake bites.
     A wrong answer never costs a second, snake-sized penalty. */
  const snake = p.pos === num ? SNAKES.find(([h]) => h === p.pos) : null;
  if (snake) {
    await snakeStrike(p, snake);
    if (p.pos >= 100) { await finishPlayer(p); return; }
  }

  nextTurn();
}

function nextTurn() {
  const n = state.players.length;
  for (let i = 1; i <= n; i++) {
    const idx = (state.turn + i) % n;
    if (!state.players[idx].finished) { state.turn = idx; break; }
  }
  state.phase = 'roll';
  state.locked = false;
  $('rollBtn').disabled = false;
  $('sideNote').textContent = 'Roll the dice or press Space';
  renderTurn();
  renderSidePlayers();
  updatePowerBar();
}

async function finishPlayer(p) {
  if (p.finished) return;
  p.finished = true;
  p.score += 25;
  p.power = 0;
  state.finishers.push(p);
  const place = state.finishers.length;
  const medal = ['1st', '2nd', '3rd'][place - 1] || 'Finisher';

  sfx('win');
  confettiBurst();
  toast(`${medal} place — ${p.name}!`);
  const tile = document.querySelector('.tile[data-n="100"]');
  if (tile) tile.classList.add('victory');
  if (p.el) p.el.style.display = 'none';
  $('powerBar').hidden = true;

  renderWinners();
  renderSidePlayers();
  $('sideNote').textContent = `${p.name} finished!`;
  await sleep(1100);

  const need = Math.min(3, state.players.length);
  if (state.finishers.length >= need) { endGame(); return; }
  nextTurn();
}

function endGame() {
  state.phase = 'over';
  state.locked = true;
  $('rollBtn').disabled = true;
  $('powerBar').hidden = true;

  const rest = state.players.filter((p) => !p.finished).sort((a, b) => b.pos - a.pos || b.score - a.score);
  const order = state.finishers.concat(rest);
  const medals = ['🥇', '🥈', '🥉'];

  $('podium').innerHTML = order.slice(0, 6).map((p, i) => `
    <div class="pod-row ${i === 0 ? 'first' : ''}">
      <span class="pod-medal">${medals[i] || ''}</span>
      <span class="pod-dot">${heroSVG(p.idx)}</span>
      <span class="pod-name">${esc(p.name)}<br><span class="pod-stat">${p.finished ? 'Tile 100 · Winner' : (p.pos === 0 ? 'Start' : 'Tile ' + p.pos) + ' · ' + p.score + ' pts'}</span></span>
      <span class="pod-pos">${p.finished ? '🏁' : p.pos}</span>
    </div>`).join('');

  const winners = state.finishers.slice(0, 3).map((p) => p.name).join(' · ');
  $('overSub').textContent = winners ? `Winners: ${winners}` : 'Nobody reached 100.';
  $('overTitle').textContent = 'Race over';

  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $('over').classList.add('active');
  confettiBurst();
}

/* ══════════════════════════════════════════════════════════
   start / restart
   ══════════════════════════════════════════════════════════ */
function startGame() {
  const names = draft.map((n, i) => (String(n || '').trim() || 'Player ' + (i + 1)).slice(0, 16));
  state.players = names.map((name, i) => ({ name, idx: i, pos: 0, score: 0, finished: false, el: null, sixes: 0, power: 0, streak: 0 }));
  state.turn = 0;
  state.finishers = [];
  state.wordPool = shuffle(WORDS);
  state.lastWord = '';
  state.started = true;
  state.phase = 'roll';
  state.locked = false;
  spinBonus = 0;
  ['dice', 'diceB'].forEach((id) => {
    const el = $(id);
    if (!el) return;
    el.style.transition = 'transform .6s cubic-bezier(.2, 1.2, .4, 1)';
    el.style.transform = '';
  });
  renderDiceMode();
  $('powerBar').hidden = true;
  document.querySelectorAll('.tile').forEach((t) => t.classList.remove('victory', 'word', 'spin'));

  buildBoard();
  createTokens();
  renderTurn();
  renderSidePlayers();
  renderWinners();
  $('rollBtn').disabled = false;
  $('sideNote').textContent = 'Roll the dice or press Space';

  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $('play').classList.add('active');
  measureBoard();
  placeTokens();
}

$('btnStart').addEventListener('click', startGame);
$('btnAgain').addEventListener('click', () => {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $('play').classList.add('active');
  startGame();
});
$('btnMenu').addEventListener('click', () => {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $('setup').classList.add('active');
  $('powerBar').hidden = true;
  renderNames();
});

/* ══════════════════════════════════════════════════════════
   controls
   ══════════════════════════════════════════════════════════ */
$('rollBtn').addEventListener('click', roll);
$('dice').addEventListener('click', roll);
$('diceB').addEventListener('click', roll);

/* keep the racers on their tiles when the window changes size */
let resizeT = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => { measureBoard(); placeTokens(); }, 120);
});

/* leave the game and go back to the dashboard shell */
function goDashboard() {
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  if (window.parent !== window) window.parent.postMessage({ type: 'GPA_EXIT_SNAKES' }, window.location.origin);
  else window.location.href = '/';
}
['btnExit', 'btnExitSetup', 'btnExit2'].forEach((id) => {
  const el = $(id);
  if (el) el.addEventListener('click', goDashboard);
});

$('btnSound').addEventListener('click', () => {
  state.sound = !state.sound;
  $('btnSound').textContent = state.sound ? '🔊' : '🔇';
  if (state.sound) sfx('pop');
});
$('btnFull').addEventListener('click', () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.().catch(() => {});
});

document.addEventListener('keydown', (e) => {
  const typing = e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
  if (typing) return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (state.phase === 'roll' && !state.locked) roll();
    return;
  }
  if (!ask.resolve) return;
  if (e.key === '1' || e.key === 'y' || e.key === 'Y') { e.preventDefault(); answer('right'); }
  if (e.key === '2' || e.key === 'n' || e.key === 'N') { e.preventDefault(); answer('wrong'); }
});
