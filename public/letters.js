/* ══════════════════════════════════════════════════════════════
   AKHAR SHUFFLE · Punjabi varnmala class game
   One screen, pass-and-play: pick players, pick how many varnmala
   lines to use, shuffle a letter, show its picture hint, and the
   player shouts the sound. Right sound = points.
   ══════════════════════════════════════════════════════════════ */

const $ = (id) => document.getElementById(id);

const POINTS = 10;
const TURN_MS = 20000;
const RING_C = 2 * Math.PI * 33;

/* ── Player colours ─────────────────────────────────────── */
const COLORS = [
  ['#ff9a3d', '#f2700c'], ['#7b83ff', '#4b55e6'], ['#2fd6a6', '#0c9c74'],
  ['#ff6fa8', '#e03b7c'], ['#a06bff', '#7038e0'], ['#22bfe0', '#0090b0'],
  ['#ffc247', '#d99a00'], ['#ff6b6b', '#d13c3c']
];

/* ── Varnmala: 7 lines × 5 akhar ────────────────────────── */
const LINES = [
  [
    { g: 'ੳ', r: 'Ura', word: 'ਊਠ', scene: 'camel' },
    { g: 'ਅ', r: 'Aira', word: 'ਅੰਬ', scene: 'mango' },
    { g: 'ੲ', r: 'Iri', word: 'ਇੰਜਣ', scene: 'engine' },
    { g: 'ਸ', r: 'Sassa', word: '', scene: 'square' },
    { g: 'ਹ', r: 'Haha', word: 'ਹਾਸਾ', scene: 'laugh' }
  ],
  [
    { g: 'ਕ', r: 'Kakka', word: '', scene: 'cross' },
    { g: 'ਖ', r: 'Khakha', word: 'ਖਾਣਾ', scene: 'eat' },
    { g: 'ਗ', r: 'Gagga', word: 'ਗਾਣਾ', scene: 'sing' },
    { g: 'ਘ', r: 'Ghagga', word: 'ਘਰ', scene: 'house' },
    { g: 'ਙ', r: 'Nga', word: '', scene: 'sound' }
  ],
  [
    { g: 'ਚ', r: 'Chacha', word: 'ਚਾਹ', scene: 'tea' },
    { g: 'ਛ', r: 'Chhachha', word: 'ਸੱਪ', scene: 'snake' },
    { g: 'ਜ', r: 'Jajja', word: 'ਜਾਦੂ', scene: 'magic' },
    { g: 'ਝ', r: 'Jhajja', word: '', scene: 'timer' },
    { g: 'ਞ', r: 'Nya', word: '', scene: 'sound' }
  ],
  [
    { g: 'ਟ', r: 'Tainka', word: 'ਟਰੱਕ', scene: 'truck' },
    { g: 'ਠ', r: 'Thatha', word: '', scene: 'bomb' },
    { g: 'ਡ', r: 'Dadda', word: 'ਡੱਡੂ', scene: 'frog' },
    { g: 'ਢ', r: 'Daddha', word: '', scene: 'sound' },
    { g: 'ਣ', r: 'Nana', word: '', scene: 'sound' }
  ],
  [
    { g: 'ਤ', r: 'Tatta', word: 'ਤਿੰਨ', scene: 'count' },
    { g: 'ਥ', r: 'Thatha', word: 'ਥਾਲੀ', scene: 'thali' },
    { g: 'ਦ', r: 'Dadda', word: 'ਦੰਦ', scene: 'teeth' },
    { g: 'ਧ', r: 'Dhadda', word: 'ਧੋਣਾ', scene: 'wash' },
    { g: 'ਨ', r: 'Nana', word: '', scene: 'sound' }
  ],
  [
    { g: 'ਪ', r: 'Pappa', word: 'ਪਾਪਾ', scene: 'papa' },
    { g: 'ਫ', r: 'Phapha', word: '', scene: 'sound' },
    { g: 'ਬ', r: 'Babba', word: '', scene: 'be' },
    { g: 'ਭ', r: 'Bhabha', word: '', scene: 'bha' },
    { g: 'ਮ', r: 'Mamma', word: 'ਮੰਮੀ', scene: 'mom' }
  ],
  [
    { g: 'ਯ', r: 'Yayya', word: '', scene: 'sound' },
    { g: 'ਰ', r: 'Rara', word: '', scene: 'ra' },
    { g: 'ਲ', r: 'Lalla', word: '', scene: 'la' },
    { g: 'ਵ', r: 'Vava', word: 'ਵਾਹ', scene: 'clap' },
    { g: 'ੜ', r: 'Rarra', word: '', scene: 'rra' }
  ]
];

/* ── Hint scenes (the picture mnemonic for every akhar) ──── */
const fig = (inner) => `<div class="sn"><div class="fig">${inner}</div></div>`;
const swap = (a, b) => fig(`<div class="swapBox"><span class="a g xl">${a}</span><span class="b g xl">${b}</span></div>`);

const SCENE_HTML = {
  camel: fig(`<span class="e xl camelArt">🐪</span><span class="shadow"></span>`),
  mango: fig(`<div class="hang"><span class="e xl">🥭</span></div><span class="e md leaf">🍃</span><span class="shadow"></span>`),
  engine: fig(`<span class="e xl chug">🚂</span><span class="e sm puff">💨</span><span class="e sm puff p2">💨</span><div class="rail-line"></div>`),
  square: fig(`<div class="swapBox"><span class="a boxShape"></span><span class="b g xl">ਸ</span></div>`),
  laugh: fig(`<span class="e xl wobble">😄</span><span class="ha h1">ਹਾ</span><span class="ha h2">ਹਾ</span><span class="ha h3">ਹਾ</span>`),
  cross: fig(`<span class="e xl car">🚗</span><span class="xmark">✕</span>`),
  eat: fig(`<span class="e xl">😋</span><div class="foodFly"><span class="e md">🍛</span></div>`),
  sing: fig(`<span class="e xl">🧑‍🎤</span><span class="note n1">♪</span><span class="note n2">♫</span>`),
  house: fig(`<span class="glowDot"></span><span class="e xl softBounce">🏠</span><span class="e sm smokePuff">💨</span>`),
  sound: fig(`<span class="ring"></span><span class="ring r2"></span><span class="ring r3"></span><span class="e xl soundCore">🔊</span>`),
  tea: fig(`<span class="e xl">☕</span><span class="steam s1"></span><span class="steam s2"></span>`),
  snake: fig(`<span class="e xl strike">🐍</span>`),
  magic: fig(`<span class="e xl">🎩</span><span class="e lg wand">🪄</span><span class="spark sp1">✨</span><span class="spark sp2">✨</span><span class="spark sp3">✨</span>`),
  timer: fig(`<span class="tickRing"></span><span class="e xl">⏱️</span>`),
  truck: fig(`<span class="e xl truckArt">🚚</span><div class="roadLine"></div>`),
  bomb: fig(`<span class="e xl bombArt">💣</span><span class="e md fuse">🔥</span><span class="e lg blast">💥</span>`),
  frog: fig(`<span class="e xl hop">🐸</span><span class="shadow"></span>`),
  count: fig(`<div class="countScene"><span class="num n1">1</span><span class="num n2">2</span><span class="num n3">3</span></div>`),
  thali: fig(`<div class="plate"><span class="e lg">🍛</span><span class="e md roti">🫓</span></div><span class="e sm shine">✨</span>`),
  teeth: fig(`<span class="e xl teethArt">😁</span><span class="sheen"></span>`),
  wash: fig(`<div class="plate washArt"><span class="e md">🍛</span></div><span class="e md scrub">🧼</span><span class="bubble b1">💧</span><span class="bubble b2">💧</span>`),
  papa: fig(`<span class="e xl softBounce">👨</span><span class="e md heartPulse">❤️</span>`),
  mom: fig(`<span class="e xl softBounce">👩</span><span class="e md heartPulse">❤️</span>`),
  be: fig(`<span class="glyphB">B</span>`),
  bha: swap('੩', 'ਭ'),
  ra: swap('ਹ', 'ਰ'),
  la: fig(`<div class="swapBox"><span class="a glyphV">V</span><span class="b g xl">ਲ</span></div>`),
  rra: swap('੩', 'ੜ'),
  clap: fig(`<span class="e xl clapArt">👏</span><span class="star s1">✨</span><span class="star s2">⭐</span><span class="star s3">✨</span>`)
};

/* ── State ──────────────────────────────────────────────── */
const state = {
  players: [],
  lineCount: 1,
  playerCount: 2,
  timerOn: true,
  pool: [],
  bag: [],
  last: null,
  round: 0,
  turn: 0,
  current: null,
  phase: 'setup'
};

const timer = { left: TURN_MS, running: false, paused: false, last: 0, lastSec: 20 };
let rafOn = false;
let soundOn = true;

/* ── Setup screen ───────────────────────────────────────── */
function playerColor(i) {
  const [a, b] = COLORS[i % COLORS.length];
  return `linear-gradient(160deg, ${a}, ${b})`;
}

function buildPlayerCount() {
  const wrap = $('playerCount');
  wrap.innerHTML = '<small>PLAYERS</small>';
  for (let n = 2; n <= 8; n++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = n;
    b.dataset.count = n;
    b.className = n === state.playerCount ? 'on' : '';
    b.addEventListener('click', () => {
      readNames();
      state.playerCount = n;
      buildPlayerCount();
      buildNames();
    });
    wrap.appendChild(b);
  }
}

function buildNames() {
  const grid = $('nameGrid');
  const old = state.players.map((p) => p.name);
  grid.innerHTML = '';
  state.players = [];
  for (let i = 0; i < state.playerCount; i++) {
    const name = old[i] && !/^Player \d+$/.test(old[i]) ? old[i] : '';
    state.players.push({ name: name || `Player ${i + 1}`, score: 0, correct: 0, wrong: 0 });
    const label = document.createElement('label');
    label.className = 'name-field';
    label.innerHTML = `<span class="avatar" style="background:${playerColor(i)}">${i + 1}</span>`;
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 14;
    input.placeholder = `Player ${i + 1}`;
    input.value = name;
    input.dataset.index = i;
    input.addEventListener('input', () => {
      const p = state.players[+input.dataset.index];
      if (p) p.name = input.value.trim() || `Player ${+input.dataset.index + 1}`;
    });
    label.appendChild(input);
    grid.appendChild(label);
  }
}

function readNames() {
  document.querySelectorAll('#nameGrid input').forEach((input) => {
    const p = state.players[+input.dataset.index];
    if (p) p.name = input.value.trim() || `Player ${+input.dataset.index + 1}`;
  });
}

function buildLines() {
  const wrap = $('lineChips');
  wrap.innerHTML = '';
  for (let n = 1; n <= 7; n++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'line-chip' + (n === state.lineCount ? ' on' : '');
    b.innerHTML = `<b>${n}</b> line${n > 1 ? 's' : ''}`;
    b.addEventListener('click', () => {
      state.lineCount = n;
      buildLines();
      buildPreview();
    });
    wrap.appendChild(b);
  }
  buildPreview();
}

function buildPreview() {
  const wrap = $('linePreview');
  wrap.innerHTML = '';
  const total = state.lineCount * 5;
  $('lineCountLabel').textContent = `${state.lineCount} line${state.lineCount > 1 ? 's' : ''} · ${total} akhar`;
  LINES.forEach((line, i) => {
    const row = document.createElement('div');
    row.className = 'preview-row' + (i < state.lineCount ? '' : ' faded');
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = `Line ${i + 1}`;
    const glyphs = document.createElement('span');
    glyphs.className = 'glyphs gur';
    glyphs.innerHTML = line.map((l) => `<span>${l.g}</span>`).join('');
    row.append(tag, glyphs);
    wrap.appendChild(row);
  });
}

function setupTimerToggle() {
  const btn = $('btnTimerSetup');
  const paint = () => {
    btn.classList.toggle('on', state.timerOn);
    btn.setAttribute('aria-pressed', String(state.timerOn));
    $('timerSetupLabel').textContent = state.timerOn ? '20 sec per player' : 'Timer off';
    $('timerSetupNote').textContent = state.timerOn
      ? 'Every player gets 20 seconds for every letter. Pause or stop it mid-class from the top bar.'
      : 'No clock — players take their time. You can still turn the timer on by starting a new class.';
  };
  btn.onclick = () => { state.timerOn = !state.timerOn; paint(); };
  paint();
}

/* ── Screens ────────────────────────────────────────────── */
function showScreen(name) {
  ['setup', 'play', 'over'].forEach((s) => $(s).classList.toggle('active', s === name));
  $('roundPill').hidden = name !== 'play';
}

/* ── Rail / turn display ────────────────────────────────── */
function initials(name) {
  const clean = (name || '?').trim();
  return clean.slice(0, 1).toUpperCase() || '?';
}

function renderRail(bumpIndex = -1) {
  const rail = $('rail');
  rail.innerHTML = '';
  state.players.forEach((p, i) => {
    const card = document.createElement('div');
    card.className = 'rail-card' + (i === state.turn ? ' active' : ' dim') + (i === bumpIndex ? ' bump' : '');
    card.dataset.index = i;
    card.innerHTML = `
      <span class="rail-avatar" style="background:${playerColor(i)}">${initials(p.name)}</span>
      <div>
        <b>${escapeHtml(p.name)}</b>
        <span class="rail-score">${p.score}<small>PTS</small></span>
      </div>`;
    rail.appendChild(card);
  });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function paintTurn() {
  const p = state.players[state.turn];
  if (!p) return;
  $('turnAvatar').textContent = initials(p.name);
  $('turnAvatar').style.background = playerColor(state.turn);
  $('turnName').textContent = p.name;
  $('roundPill').textContent = `Letter ${state.round}`;
  renderRail();
}

/* ── Timer ──────────────────────────────────────────────── */
function paintTimer() {
  const wrap = $('timerWrap');
  const frac = timer.running || timer.paused ? Math.max(0, timer.left / TURN_MS) : 1;
  $('ringFg').style.strokeDasharray = RING_C.toFixed(1);
  $('ringFg').style.strokeDashoffset = (RING_C * (1 - frac)).toFixed(1);
  const secs = timer.left / 1000;
  $('timerNum').textContent = timer.paused ? 'PAUSE' : Math.ceil(secs);
  wrap.classList.toggle('paused', timer.paused);
  wrap.classList.toggle('warn', !timer.paused && secs <= 10 && secs > 5);
  wrap.classList.toggle('danger', !timer.paused && secs <= 5 && secs > 0);
}

function startTurnTimer() {
  const wrap = $('timerWrap');
  wrap.classList.toggle('hidden', !state.timerOn);
  $('btnPause').style.display = state.timerOn ? '' : 'none';
  timer.left = TURN_MS;
  timer.paused = false;
  timer.lastSec = 20;
  timer.last = performance.now();
  timer.running = state.timerOn;
  $('btnPause').textContent = '⏸ Pause timer';
  paintTimer();
  if (state.timerOn && !rafOn) {
    rafOn = true;
    requestAnimationFrame(tickTimer);
  }
}

function stopTurnTimer() {
  timer.running = false;
  timer.paused = false;
  paintTimer();
}

function togglePause() {
  if (!state.timerOn || !timer.running) return;
  timer.paused = !timer.paused;
  timer.last = performance.now();
  $('btnPause').textContent = timer.paused ? '▶ Resume timer' : '⏸ Pause timer';
  paintTimer();
}

function tickTimer(now) {
  if (!timer.running) { rafOn = false; return; }
  // Clamp: a backgrounded tab pauses rAF, and a resumed tab must not
  // swallow the whole 20 seconds in a single frame.
  const dt = Math.min(250, now - timer.last);
  timer.last = now;
  if (!timer.paused) timer.left = Math.max(0, timer.left - dt);
  paintTimer();
  const secs = Math.ceil(timer.left / 1000);
  if (!timer.paused && secs !== timer.lastSec) {
    timer.lastSec = secs;
    if (secs <= 5 && secs > 0) tick();
  }
  if (timer.running && timer.left <= 0 && !timer.paused) {
    timer.running = false;
    rafOn = false;
    judge('timeout');
    return;
  }
  if (timer.running) requestAnimationFrame(tickTimer);
  else rafOn = false;
}

/* ── Letter pool / shuffle ──────────────────────────────── */
function buildPool() {
  state.pool = LINES.slice(0, state.lineCount).flat();
}

function shuffled(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function drawLetter() {
  if (!state.bag.length) {
    state.bag = shuffled(state.pool);
    if (state.bag.length > 1 && state.last && state.bag[state.bag.length - 1].g === state.last.g) {
      [state.bag[0], state.bag[state.bag.length - 1]] = [state.bag[state.bag.length - 1], state.bag[0]];
    }
  }
  const letter = state.bag.pop();
  state.last = letter;
  return letter;
}

function shuffleFx() {
  return new Promise((resolve) => {
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.textContent = '?';
    $('hintStage').innerHTML = '';
    $('hintStage').appendChild(slot);
    let n = 0;
    const rounds = 13;
    const step = () => {
      n++;
      const pick = state.pool[Math.floor(Math.random() * state.pool.length)];
      slot.textContent = pick ? pick.g : '?';
      slot.classList.remove('flip');
      void slot.offsetWidth;
      slot.classList.add('flip');
      if (n < rounds) setTimeout(step, 34 + n * 9);
      else setTimeout(resolve, 130);
    };
    whoosh();
    step();
  });
}

/* ── Game flow ──────────────────────────────────────────── */
function startGame(keepScores) {
  readNames();
  buildPool();
  state.bag = [];
  state.last = null;
  state.round = 0;
  state.turn = 0;
  state.current = null;
  state.phase = 'ready';
  if (!keepScores) {
    state.players.forEach((p) => { p.score = 0; p.correct = 0; p.wrong = 0; });
  }
  $('poolPill').textContent = `Line 1${state.lineCount > 1 ? `–${state.lineCount}` : ''}`;
  showScreen('play');
  renderRail();
  nextLetter(false);
}

async function nextLetter(advance) {
  if (state.phase === 'shuffling') return;
  state.phase = 'shuffling';
  if (advance) state.turn = (state.turn + 1) % state.players.length;
  state.round++;
  hideReveal();
  setJudgeAsk();
  paintTurn();
  const letter = drawLetter();
  state.current = letter;
  $('stageFoot').innerHTML = 'Look at the picture · shout the sound';
  await shuffleFx();
  renderHint(letter);
  state.phase = 'ask';
  startTurnTimer();
}

function renderHint(letter) {
  const html = SCENE_HTML[letter.scene] || SCENE_HTML.sound;
  $('stageHint').textContent = letter.scene === 'sound' ? 'Just the sound' : 'Picture hint';
  $('hintStage').innerHTML = `<div class="hintPop" style="position:absolute;inset:0">${html}</div>`;
}

function setJudgeAsk() {
  $('btnCorrect').hidden = false;
  $('btnWrong').hidden = false;
  $('btnShow').hidden = false;
  $('btnNext').hidden = true;
  $('btnCorrect').disabled = false;
  $('btnWrong').disabled = false;
  const p = state.players[state.turn];
  $('judgeTitle').textContent = `${p ? p.name : 'Player'}, shout the akhar!`;
  $('stageFoot').innerHTML = 'Look at the picture · shout the sound';
}

function hideReveal() {
  $('reveal').hidden = true;
  $('revealCard').innerHTML = '';
}

function judge(kind) {
  if (state.phase !== 'ask') return;
  stopTurnTimer();
  const p = state.players[state.turn];
  const letter = state.current;
  let verdict = '';
  let cls = 'neutral';
  let earned = 0;

  if (kind === 'correct') {
    earned = POINTS;
    p.score += POINTS;
    p.correct++;
    verdict = `${p.name} +${POINTS} points`;
    cls = '';
    chime();
    celebrate();
    floatPoints(state.turn, `+${POINTS}`);
  } else if (kind === 'wrong') {
    p.wrong++;
    verdict = 'No points this time';
    cls = 'bad';
    buzz();
    $('hintStage').classList.add('shake');
    setTimeout(() => $('hintStage').classList.remove('shake'), 400);
  } else if (kind === 'timeout') {
    p.wrong++;
    verdict = "Time up — no points";
    cls = 'bad';
    buzz();
  } else {
    verdict = 'Answer revealed';
    cls = 'neutral';
  }

  state.phase = 'reveal';
  showReveal(letter, verdict, cls);
  paintTurn();
  if (earned) renderRail(state.turn);

  $('btnCorrect').hidden = true;
  $('btnWrong').hidden = true;
  $('btnShow').hidden = true;
  $('btnNext').hidden = false;
  $('judgeTitle').textContent = earned ? 'Correct! Next player…' : 'Next player…';
  $('stageFoot').innerHTML = `<b>${escapeHtml(letter.g)}</b> · ${escapeHtml(letter.r)}${letter.word ? ` · ${escapeHtml(letter.word)}` : ''}`;
}

function showReveal(letter, verdict, cls) {
  const card = $('revealCard');
  card.innerHTML = `
    <span class="reveal-glyph gur">${escapeHtml(letter.g)}</span>
    <span class="reveal-roman">${escapeHtml(letter.r)}</span>
    <span class="reveal-word gur">${letter.word ? escapeHtml(letter.word) : ''}</span>
    <span class="reveal-verdict ${cls}">${escapeHtml(verdict)}</span>`;
  $('reveal').hidden = false;
}

/* ── End of class ───────────────────────────────────────── */
function endClass() {
  stopTurnTimer();
  state.phase = 'over';
  showScreen('over');
  const sorted = state.players.slice().sort((a, b) => b.score - a.score || b.correct - a.correct);
  const top = sorted[0];
  const winners = sorted.filter((p) => p.score === top.score && p.score > 0);
  const maxScore = Math.max(1, top.score);
  const played = top ? top.correct + top.wrong : 0;

  $('winnerTitle').textContent = !top || top.score === 0
    ? 'Class over!'
    : winners.length > 1
      ? `${winners.map((w) => w.name).join(' & ')} tie!`
      : `${top.name} wins!`;
  $('winnerSub').innerHTML = !top || top.score === 0
    ? 'Nobody scored this round — shuffle again and sing those akhar out loud.'
    : `<b>${top.score}</b> points · ${top.correct} correct out of ${played} letter${played === 1 ? '' : 's'}`;

  const podium = $('podium');
  podium.innerHTML = '';
  sorted.forEach((p, i) => {
    const row = document.createElement('div');
    row.className = 'podium-row' + (i === 0 && p.score > 0 ? ' win' : '');
    const idx = state.players.indexOf(p);
    row.innerHTML = `
      <span class="rank">${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</span>
      <span class="pavatar" style="background:${playerColor(idx)}">${initials(p.name)}</span>
      <div style="min-width:0">
        <div class="pname">${escapeHtml(p.name)}</div>
        <div class="pstat">${p.correct} correct · ${p.wrong} missed</div>
      </div>
      <div class="pbar"><i style="width:${Math.max(4, Math.round((p.score / maxScore) * 100))}%"></i></div>
      <span class="pscore">${p.score}</span>`;
    podium.appendChild(row);
  });

  celebrate(true);
}

/* ── Confetti ───────────────────────────────────────────── */
const fxCanvas = $('fx');
const fxCtx = fxCanvas.getContext('2d');
let particles = [];
let fxRaf = 0;
const FX_COLORS = ['#ffb23e', '#ff8a2b', '#23c99a', '#6a73ff', '#ff5f9e', '#ffd76a', '#22bfe0'];

function sizeFx() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  fxCanvas.width = Math.floor(window.innerWidth * dpr);
  fxCanvas.height = Math.floor(window.innerHeight * dpr);
  fxCanvas.style.width = '100%';
  fxCanvas.style.height = '100%';
  fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function burst(x, y, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * 7;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3,
      g: 0.16 + Math.random() * 0.1,
      size: 4 + Math.random() * 7,
      color: FX_COLORS[(Math.random() * FX_COLORS.length) | 0],
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      life: 90 + Math.random() * 50,
      max: 140
    });
  }
  if (!fxRaf) fxRaf = requestAnimationFrame(fxStep);
}

function fxStep() {
  fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  particles = particles.filter((p) => p.life > 0 && p.y < window.innerHeight + 60);
  particles.forEach((p) => {
    p.life--;
    p.vy += p.g;
    p.vx *= 0.995;
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    fxCtx.save();
    fxCtx.translate(p.x, p.y);
    fxCtx.rotate(p.rot);
    fxCtx.globalAlpha = Math.max(0, Math.min(1, p.life / 45));
    fxCtx.fillStyle = p.color;
    fxCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
    fxCtx.restore();
  });
  if (particles.length) fxRaf = requestAnimationFrame(fxStep);
  else {
    fxRaf = 0;
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }
}

function celebrate(big) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (big) {
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        burst(w * (0.2 + Math.random() * 0.6), h * (0.22 + Math.random() * 0.24), 60);
      }, i * 180);
    }
  } else {
    burst(w * 0.32, h * 0.42, 55);
    burst(w * 0.68, h * 0.42, 55);
  }
}

function floatPoints(index, text) {
  const card = document.querySelector(`.rail-card[data-index="${index}"]`);
  if (!card) return;
  const r = card.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'float-pts';
  el.textContent = text;
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${r.top}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

/* ── Audio ──────────────────────────────────────────────── */
let ac = null;

function audioCtx() {
  if (!soundOn) return null;
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    return ac;
  } catch {
    return null;
  }
}

function tone(freq, dur, { type = 'sine', gain = 0.07, delay = 0, slide = 0 } = {}) {
  const c = audioCtx();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

function chime() {
  tone(784, 0.18, { gain: 0.06 });
  tone(1046, 0.22, { gain: 0.055, delay: 0.09 });
  tone(1318, 0.3, { gain: 0.05, delay: 0.18 });
}

function buzz() {
  tone(150, 0.2, { type: 'square', gain: 0.045 });
  tone(108, 0.26, { type: 'square', gain: 0.035, delay: 0.1 });
}

function tick() {
  tone(1180, 0.05, { type: 'triangle', gain: 0.02 });
}

function whoosh() {
  tone(320, 0.14, { type: 'triangle', gain: 0.03, slide: 260 });
  tone(480, 0.12, { type: 'triangle', gain: 0.025, delay: 0.07, slide: 320 });
}

/* ── Wiring ─────────────────────────────────────────────── */
buildPlayerCount();
buildNames();
buildLines();
setupTimerToggle();
sizeFx();
window.addEventListener('resize', sizeFx);

$('btnStartGame').addEventListener('click', () => startGame(false));
$('btnCorrect').addEventListener('click', () => judge('correct'));
$('btnWrong').addEventListener('click', () => judge('wrong'));
$('btnShow').addEventListener('click', () => judge('show'));
$('btnNext').addEventListener('click', () => nextLetter(true));
$('btnShuffle').addEventListener('click', () => {
  if (state.phase === 'over') return;
  nextLetter(state.phase !== 'ask');
});
$('btnPause').addEventListener('click', togglePause);
$('btnEndClass').addEventListener('click', () => {
  if (state.phase === 'over') return;
  endClass();
});
$('btnReplay').addEventListener('click', () => startGame(false));
$('btnNewClass').addEventListener('click', () => {
  showScreen('setup');
  state.phase = 'setup';
});

$('btnSound').addEventListener('click', () => {
  soundOn = !soundOn;
  $('btnSound').textContent = soundOn ? '🔊' : '🔇';
  $('btnSound').classList.toggle('off', !soundOn);
  if (soundOn) tick();
});

$('btnFull').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {}
});

document.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (state.phase === 'reveal') nextLetter(true);
    else if (state.phase === 'ask') nextLetter(true);
    return;
  }
  const k = e.key.toLowerCase();
  if (k === 'c' && state.phase === 'ask') judge('correct');
  else if (k === 'x' && state.phase === 'ask') judge('wrong');
  else if (k === 's' && state.phase === 'ask') judge('show');
  else if (k === 'p') togglePause();
});

try {
  if (window.parent !== window) window.parent.postMessage({ type: 'GPA_LETTERS_READY' }, window.location.origin);
} catch {}
