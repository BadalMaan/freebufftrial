/* ══════════════════════════════════════════════════════════════
   WORD HUNT · Punjabi classroom word search — UI
   16 words (8 hinted + 8 secret) · 2–6 players · teacher judging
   ══════════════════════════════════════════════════════════════ */
'use strict';

(function () {
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const Engine = window.WHEngine;
  const ROWS = Engine ? Engine.ROWS : 9;
  const COLS = Engine ? Engine.COLS : 14;
  const TARGET_WORDS = 16;
  const POINTS = 10;
  const ADMIN_HASH = '741a7b32e99a9db456948cc6bbd4e66ba6c3760587ab49e1e6817c3fbe6fa48c';
  const LS = { players: 'gpa.wh.players.v2', custom: 'gpa.wh.words.v1', sound: 'gpa.wh.sound.v1' };

  const THEMES = [
    { color: '#0891b2', soft: '#d7f5fb' },
    { color: '#db2777', soft: '#fde2f0' },
    { color: '#d97706', soft: '#fdf0d3' },
    { color: '#059669', soft: '#d9f7ea' },
    { color: '#7c3aed', soft: '#ece4ff' },
    { color: '#0369a1', soft: '#d8ecfb' }
  ];

  /* One distinct colour per word (16 words per board). */
  const WORD_COLORS = [
    '#0891b2', '#db2777', '#b45309', '#059669',
    '#7c3aed', '#dc2626', '#2563eb', '#c026d3',
    '#65a30d', '#ea580c', '#0d9488', '#9333ea',
    '#e11d48', '#0369a1', '#854d0e', '#4338ca'
  ];

  const state = {
    players: [],
    active: 0,
    round: 0,
    puzzle: null,
    pending: null,
    sound: true,
    custom: [],
    admin: false
  };

  let cellEls = [];
  let selPath = [];
  let anchor = null;
  let dragFrom = null;
  let moveFrame = 0;
  let pendingMove = null;
  let lastCellKey = '';
  let playerCount = 2;
  let savedNames = [];
  let toastTimer = 0;

  /* ── storage ─────────────────────────────────────────────── */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) {}
  }
  function allWords() {
    return Engine.BASE_WORDS.concat(state.custom);
  }

  /* ── sound (WebAudio, no files needed) ───────────────────── */
  const Sound = {
    ctx: null,
    master: null,
    on: true,
    unlock() {
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = 0.32;
          this.master.connect(this.ctx.destination);
        }
        if (this.ctx.state === 'suspended') void this.ctx.resume();
      } catch (err) {}
    },
    tone(freq, dur, type, delay, vol, slide) {
      if (!this.on) return;
      this.unlock();
      if (!this.ctx || !this.master) return;
      const t0 = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.14, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);
    },
    tick() { this.tone(780, 0.05, 'sine', 0, 0.05); },
    correct() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.22, 'triangle', i * 0.075, 0.16));
    },
    wrong() {
      this.tone(196, 0.36, 'sawtooth', 0, 0.16, 92);
      this.tone(207, 0.36, 'square', 0.02, 0.1, 97);
      this.tone(98, 0.28, 'sine', 0.02, 0.12, 60);
    },
    win() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, 0.42, 'triangle', i * 0.11, 0.15));
    }
  };

  /* ── helpers ─────────────────────────────────────────────── */
  function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.classList.remove('show'), 2400);
  }

  function setVerdict(kind, text) {
    const badge = $('#vBadge');
    badge.className = 'v-badge' + (kind && kind !== 'idle' ? ' ' + kind : '');
    badge.textContent = text;
  }

  function updateJudge() {
    const can = Boolean(state.pending && state.pending.path.length >= 2 && state.players[state.active]);
    $('#btnRight').disabled = !can;
    $('#btnWrong').disabled = !can;
  }

  function updateClear() {
    const has = selPath.length > 0;
    $('#btnClear').disabled = !has;
    $('#btnClearAll').disabled = !has;
  }

  function pathBetween(a, b) {
    if (!a || !b) return null;
    const dr = b.r - a.r;
    const dc = b.c - a.c;
    if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null;
    const steps = Math.max(Math.abs(dr), Math.abs(dc));
    const sr = Math.sign(dr);
    const sc = Math.sign(dc);
    const path = [];
    for (let i = 0; i <= steps; i++) path.push([a.r + sr * i, a.c + sc * i]);
    return path;
  }

  /* ── setup screen ────────────────────────────────────────── */
  function renderCountPills() {
    const wrap = $('#countPills');
    wrap.innerHTML = '';
    for (let n = 2; n <= 6; n++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill' + (n === playerCount ? ' active' : '');
      b.textContent = String(n);
      b.setAttribute('aria-pressed', n === playerCount ? 'true' : 'false');
      b.title = n + ' players';
      b.addEventListener('click', () => {
        playerCount = n;
        renderCountPills();
        renderNameFields();
        Sound.tick();
      });
      wrap.appendChild(b);
    }
  }

  function renderNameFields() {
    const wrap = $('#nameFields');
    const current = $$('#nameFields input').map((inp) => inp.value);
    wrap.innerHTML = '';
    for (let i = 0; i < playerCount; i++) {
      const label = document.createElement('label');
      label.className = 'name-field';
      label.style.setProperty('--pc', THEMES[i].color);
      const badge = document.createElement('span');
      badge.className = 'nf-badge';
      badge.textContent = String(i + 1);
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 18;
      input.spellcheck = false;
      input.value = current[i] || savedNames[i] || ('Player ' + (i + 1));
      input.placeholder = 'Name';
      input.setAttribute('aria-label', 'Player ' + (i + 1) + ' name');
      label.append(badge, input);
      wrap.appendChild(label);
    }
  }

  function loadSetup() {
    const saved = readJSON(LS.players, {});
    if (saved && Number(saved.count)) playerCount = Math.min(6, Math.max(2, Number(saved.count)));
    savedNames = saved && Array.isArray(saved.names) ? saved.names : [];
    renderCountPills();
    renderNameFields();
  }

  /* ── game flow ───────────────────────────────────────────── */
  function startGame() {
    const names = $$('#nameFields input').map((inp, i) => (inp.value || '').trim() || ('Player ' + (i + 1)));
    state.players = names.slice(0, playerCount).map((name, i) => ({
      name: name.slice(0, 18),
      score: 0,
      theme: THEMES[i]
    }));
    writeJSON(LS.players, { count: playerCount, names: state.players.map((p) => p.name) });
    state.active = 0;
    state.round = 0;
    state.pending = null;
    anchor = null;
    dragFrom = null;
    selPath = [];
    $('#screenStart').classList.remove('active');
    $('#screenGame').classList.add('active');
    closeOverlays();
    Sound.unlock();
    newRound();
  }

  function newRound() {
    const puzzle = Engine.buildPuzzle(allWords(), TARGET_WORDS);
    if (!puzzle) {
      toast('Could not build a board. Add a few more words.');
      return;
    }
    puzzle.words.forEach((item, i) => {
      item.color = WORD_COLORS[i % WORD_COLORS.length];
    });
    state.round += 1;
    state.puzzle = puzzle;
    state.pending = null;
    state.active = 0;
    anchor = null;
    dragFrom = null;
    selPath = [];
    $('#ovWin').classList.remove('show');
    $('#stamp').classList.remove('show');
    $('#praise').classList.remove('show');
    renderBoard();
    renderWords();
    renderPlayers();
    updateProgress();
    clearSel();
    toast('New board ready — ' + puzzle.words.length + ' words to find');
  }

  function renderBoard() {
    const board = $('#board');
    board.innerHTML = '';
    cellEls = [];
    const frag = document.createDocumentFragment();
    for (let r = 0; r < ROWS; r++) {
      cellEls[r] = [];
      for (let c = 0; c < COLS; c++) {
        const ch = state.puzzle.grid[r][c];
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cell';
        b.dataset.r = String(r);
        b.dataset.c = String(c);
        b.style.setProperty('--i', String(r * COLS + c));
        const num = document.createElement('span');
        num.className = 'cell-num';
        num.textContent = String(r * COLS + c + 1);
        num.setAttribute('aria-hidden', 'true');
        const glyph = document.createElement('span');
        glyph.className = 'cell-glyph';
        glyph.textContent = ch;
        b.append(num, glyph);
        b.setAttribute('aria-label', ch + ', box ' + (r * COLS + c + 1));
        cellEls[r][c] = b;
        frag.appendChild(b);
      }
    }
    board.appendChild(frag);
  }

  function renderWords() {
    const list = $('#wordList');
    list.innerHTML = '';
    if (!state.puzzle) return;
    const words = state.puzzle.words;
    const hinted = words.filter((w) => w.hinted);
    const secret = words.filter((w) => !w.hinted);
    const visible = hinted.concat(secret.filter((w) => w.found));

    visible.forEach((item) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'word-chip' + (item.found ? ' found' : '') + (item.hinted ? '' : ' secret');
      chip.style.setProperty('--pc', item.color);
      chip.title = item.hinted ? item.units.length + ' letters' : 'Secret word';
      const word = document.createElement('span');
      word.textContent = item.word;
      const tick = document.createElement('i');
      tick.textContent = '✓';
      chip.append(word, tick);
      chip.addEventListener('click', () => {
        if (item.found) return;
        if (!state.admin) { toast('🔒 Only the teacher can reveal a word path'); return; }
        selectPath(item.path);
      });
      list.appendChild(chip);
    });

    const hintsFound = hinted.filter((w) => w.found).length;
    const secretsFound = secret.filter((w) => w.found).length;
    $('#wordCount').textContent = hintsFound + '/' + hinted.length;
    $('#secretCount').textContent = secretsFound + '/' + secret.length;
  }

  function renderPlayers() {
    const rail = $('#playerRail');
    rail.innerHTML = '';
    state.players.forEach((p, i) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'p-card' + (i === state.active ? ' active' : '');
      card.style.setProperty('--pc', p.theme.color);
      card.style.setProperty('--soft', p.theme.soft);
      card.setAttribute('aria-pressed', i === state.active ? 'true' : 'false');
      card.title = 'Pick ' + p.name;
      const av = document.createElement('span');
      av.className = 'p-av';
      av.textContent = String(i + 1);
      const meta = document.createElement('span');
      meta.className = 'p-meta';
      const nm = document.createElement('b');
      nm.textContent = p.name;
      const sub = document.createElement('small');
      sub.textContent = i === state.active ? 'Selected' : 'Tap to pick';
      meta.append(nm, sub);
      const score = document.createElement('strong');
      score.className = 'p-score';
      score.textContent = String(p.score);
      card.append(av, meta, score);
      card.addEventListener('click', () => {
        state.active = i;
        renderPlayers();
        updateJudge();
        Sound.tick();
      });
      rail.appendChild(card);
    });
    updateJudge();
  }

  function updateProgress() {
    if (!state.puzzle) return;
    const total = state.puzzle.words.length;
    const found = state.puzzle.words.filter((w) => w.found).length;
    $('#roundNo').textContent = 'Game ' + state.round;
    $('#roundProgress').textContent = found + ' / ' + total + ' words';
  }

  /* ── selecting letters ───────────────────────────────────── */
  /* only the cells that actually changed are touched: on a fast drag the
     whole path used to be re-classed on every single pointer event */
  function setSel(path) {
    const next = path || [];
    const prev = selPath;
    const keep = new Set();
    next.forEach(([r, c]) => keep.add(r * COLS + c));
    const had = new Set();
    prev.forEach(([r, c]) => had.add(r * COLS + c));
    prev.forEach(([r, c]) => {
      if (keep.has(r * COLS + c)) return;
      const el = cellEls[r] && cellEls[r][c];
      if (el) el.classList.remove('sel');
    });
    next.forEach(([r, c]) => {
      if (had.has(r * COLS + c)) return;
      const el = cellEls[r] && cellEls[r][c];
      if (el) el.classList.add('sel');
    });
    if (next.length !== prev.length) Sound.tick();
    selPath = next;
    $('#vWord').textContent = selPath.length
      ? selPath.map(([r, c]) => state.puzzle.grid[r][c]).join('')
      : '—';
    updateClear();
  }

  function clearSel() {
    selPath.forEach(([r, c]) => {
      if (cellEls[r] && cellEls[r][c]) cellEls[r][c].classList.remove('sel');
    });
    selPath = [];
    anchor = null;
    dragFrom = null;
    state.pending = null;
    $('#vWord').textContent = '—';
    setVerdict('idle', 'No word selected');
    $('#railHint').textContent = 'Pick a player, then drag across the letters';
    updateJudge();
    updateClear();
  }

  function clearOne() {
    if (!selPath.length) return;
    const next = selPath.slice(0, -1);
    anchor = next.length ? { r: next[0][0], c: next[0][1] } : null;
    dragFrom = null;
    setSel(next);
    if (next.length >= 2) {
      evaluate();
    } else {
      state.pending = null;
      setVerdict('idle', next.length ? 'One letter selected' : 'No word selected');
      $('#railHint').textContent = 'Pick a player, then drag across the letters';
      updateJudge();
      updateClear();
    }
  }

  function evaluate() {
    if (!state.puzzle) return;
    if (selPath.length < 2) {
      state.pending = null;
      setVerdict('idle', 'Select at least 2 letters');
      updateJudge();
      return;
    }
    const text = selPath.map(([r, c]) => state.puzzle.grid[r][c]).join('');
    const norm = Engine.normalizeWord(text);
    const item = state.puzzle.words.find((w) => w.units.join('') === norm) || null;
    state.pending = { path: selPath.slice(), text: norm, item: item };
    $('#vWord').textContent = text;
    if (item && item.found) {
      setVerdict('warn', 'Already found');
      $('#railHint').textContent = 'This word already belongs to someone else';
    } else if (item && !item.hinted) {
      setVerdict('secret', 'Secret word ✓');
      $('#railHint').textContent = 'Secret word — press ✅ CORRECT to reveal it';
    } else if (item) {
      setVerdict('ok', 'Correct word ✓');
      $('#railHint').textContent = 'Now press ✅ CORRECT — +10 points';
    } else {
      setVerdict('bad', 'Not a word');
      $('#railHint').textContent = 'The teacher can still mark it correct';
    }
    updateJudge();
    updateClear();
  }

  function selectPath(path) {
    if (!state.puzzle) return;
    anchor = null;
    dragFrom = null;
    setSel(path.slice());
    evaluate();
  }

  /* ── judging ─────────────────────────────────────────────── */
  function paintFound(path, color) {
    path.forEach(([r, c], i) => {
      const el = cellEls[r][c];
      if (!el) return;
      el.classList.remove('sel');
      el.classList.add('found');
      el.style.animationDelay = (i * 45) + 'ms';
      if (!el.style.getPropertyValue('--pc')) el.style.setProperty('--pc', color);
    });
  }

  function floatPoints(index) {
    const card = $$('#playerRail .p-card')[index];
    if (!card) return;
    const fly = document.createElement('span');
    fly.className = 'float-pts';
    fly.textContent = '+' + POINTS;
    card.appendChild(fly);
    window.setTimeout(() => fly.remove(), 1000);
    card.classList.add('bump');
    window.setTimeout(() => card.classList.remove('bump'), 460);
  }

  function praise(text) {
    const el = $('#praise');
    el.textContent = text;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  function burst(path, color) {
    const wrap = $('.board-wrap');
    if (!wrap) return;
    const wrapRect = wrap.getBoundingClientRect();
    const mid = path[Math.floor(path.length / 2)];
    const midCell = cellEls[mid[0]][mid[1]];
    if (!midCell) return;
    const rect = midCell.getBoundingClientRect();
    const ox = rect.left + rect.width / 2 - wrapRect.left;
    const oy = rect.top + rect.height / 2 - wrapRect.top;
    for (let i = 0; i < 22; i++) {
      const spark = document.createElement('i');
      spark.className = 'spark';
      spark.style.left = ox + 'px';
      spark.style.top = oy + 'px';
      spark.style.background = i % 3 ? color : '#ffffff';
      wrap.appendChild(spark);
      const angle = Math.random() * Math.PI * 2;
      const dist = 46 + Math.random() * 120;
      const anim = spark.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        {
          transform: 'translate(calc(-50% + ' + Math.cos(angle) * dist + 'px), calc(-50% + ' + Math.sin(angle) * dist + 'px)) scale(.2)',
          opacity: 0
        }
      ], { duration: 520 + Math.random() * 380, easing: 'cubic-bezier(.2,.8,.3,1)' });
      anim.onfinish = () => spark.remove();
    }
  }

  function accept() {
    if (!state.pending) return;
    const player = state.players[state.active];
    if (!player) { toast('Pick a player first'); return; }
    const item = state.pending.item;
    if (item && item.found) {
      Sound.wrong();
      toast('This word is already found');
      return;
    }
    const path = state.pending.path.slice();
    const color = item ? item.color : player.theme.color;
    player.score += POINTS;
    paintFound(path, color);
    if (item) {
      item.found = true;
      item.by = player.name;
    }
    Sound.correct();
    praise(item ? (item.hinted ? 'NICE!' : 'SECRET WORD!') : 'TEACHER SAID YES');
    burst(path, color);
    renderPlayers();
    floatPoints(state.active);
    renderWords();
    updateProgress();
    clearSel();
    if (item && !item.hinted) toast('Secret word found: ' + item.word);
    else if (item) toast('Found: ' + item.word);
    else toast('Not in the list — the teacher accepted it');
    if (state.puzzle.words.every((w) => w.found)) window.setTimeout(finishRound, 720);
  }

  function reject() {
    if (!state.pending) return;
    const path = state.pending.path.slice();
    Sound.wrong();
    setVerdict('bad', 'Wrong ❌');
    $('#stamp').classList.remove('show');
    void $('#stamp').offsetWidth;
    $('#stamp').classList.add('show');
    $('#board').classList.remove('shake');
    void $('#board').offsetWidth;
    $('#board').classList.add('shake');
    toast('Wrong! No points');
    clearSel();
    path.forEach(([r, c]) => {
      const el = cellEls[r][c];
      if (!el) return;
      el.classList.add('bad');
      window.setTimeout(() => el.classList.remove('bad'), 850);
    });
    window.setTimeout(() => {
      $('#stamp').classList.remove('show');
      $('#board').classList.remove('shake');
    }, 850);
  }

  /* ── round complete ──────────────────────────────────────── */
  function finishRound(celebrate) {
    const sorted = state.players.slice().sort((a, b) => b.score - a.score);
    const board = $('#winBoard');
    board.innerHTML = '';
    sorted.forEach((p, i) => {
      const row = document.createElement('div');
      row.className = 'win-row';
      row.style.setProperty('--pc', p.theme.color);
      const rank = document.createElement('span');
      rank.className = 'win-rank';
      rank.textContent = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : String(i + 1);
      const name = document.createElement('span');
      name.className = 'win-name';
      name.textContent = p.name;
      const score = document.createElement('strong');
      score.textContent = p.score + ' points';
      row.append(rank, name, score);
      board.appendChild(row);
    });
    $('#winTitle').textContent = '🎉 All words found!';
    $('#ovWin').classList.add('show');
    if (celebrate !== false) {
      Sound.win();
      confetti(150);
    }
  }

  /* ── confetti ────────────────────────────────────────────── */
  const canvas = $('#confetti');
  const c2d = canvas ? canvas.getContext('2d') : null;
  let particles = [];
  let confettiRaf = 0;
  let dpr = 1;

  function fitCanvas() {
    if (!canvas || !c2d) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function confetti(count) {
    if (!c2d) return;
    const colors = WORD_COLORS;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: window.innerWidth / 2 + (Math.random() - 0.5) * window.innerWidth * 0.6,
        y: window.innerHeight * 0.26,
        vx: (Math.random() - 0.5) * 9,
        vy: -5 - Math.random() * 10,
        g: 0.16 + Math.random() * 0.1,
        s: 4 + Math.random() * 7,
        r: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 0.3,
        c: colors[i % colors.length],
        life: 120 + Math.random() * 80
      });
    }
    if (!confettiRaf) confettiRaf = window.requestAnimationFrame(stepConfetti);
  }

  function stepConfetti() {
    if (!c2d) return;
    c2d.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles = particles.filter((p) => p.life > 0 && p.y < window.innerHeight + 50);
    for (const p of particles) {
      p.vy += p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.995;
      p.r += p.vr;
      p.life -= 1;
      c2d.save();
      c2d.translate(p.x, p.y);
      c2d.rotate(p.r);
      c2d.globalAlpha = Math.min(1, p.life / 40);
      c2d.fillStyle = p.c;
      c2d.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.62);
      c2d.restore();
    }
    if (particles.length) {
      confettiRaf = window.requestAnimationFrame(stepConfetti);
    } else {
      confettiRaf = 0;
      c2d.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  /* ── teacher access ──────────────────────────────────────── */
  async function sha256Hex(text) {
    try {
      const data = new TextEncoder().encode(text);
      if (window.crypto && window.crypto.subtle) {
        const buf = await window.crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (err) {}
    return '';
  }

  function setAdminMsg(message, bad) {
    const el = $('#adminMsg');
    el.textContent = message || '';
    el.className = 'bank-msg ' + (bad ? 'bad' : 'ok');
  }

  function openLock() {
    $('#adminPass').value = '';
    setAdminMsg('', false);
    $('#ovLock').classList.add('show');
    window.setTimeout(() => $('#adminPass').focus(), 120);
  }

  async function tryUnlock() {
    const pass = $('#adminPass').value;
    if (!pass) { setAdminMsg('Enter the password.', true); return; }
    const hash = await sha256Hex('pww::admin::v1::' + pass);
    if (!hash || hash !== ADMIN_HASH) {
      setAdminMsg('Wrong password.', true);
      $('#adminPass').select();
      return;
    }
    state.admin = true;
    try { sessionStorage.setItem('gpa.wh.admin.v1', '1'); } catch (err) {}
    $('#ovLock').classList.remove('show');
    openBank();
  }

  function openBank() {
    if (!state.admin) { openLock(); return; }
    $('#bankMsg').textContent = '';
    $('#bankMsg').className = 'bank-msg';
    $('#bankSearch').value = '';
    $('#bankInput').value = '';
    renderBank();
    $('#ovBank').classList.add('show');
    window.setTimeout(() => $('#bankInput').focus(), 120);
  }

  function bankNote(message, bad) {
    const el = $('#bankMsg');
    el.textContent = message || '';
    el.className = 'bank-msg ' + (bad ? 'bad' : 'ok');
  }

  function renderBank() {
    const list = $('#bankList');
    list.innerHTML = '';
    const query = ($('#bankSearch').value || '').trim();
    const customSet = new Set(state.custom);
    const seen = new Set();
    let shown = 0;
    for (const word of Engine.BASE_WORDS.concat(state.custom)) {
      if (seen.has(word)) continue;
      seen.add(word);
      if (query && !word.includes(query)) continue;
      shown += 1;
      const row = document.createElement('div');
      row.className = 'bank-row';
      const b = document.createElement('b');
      b.textContent = word;
      const len = document.createElement('small');
      len.textContent = Engine.splitAkshar(word).length + ' akshar';
      row.append(b, len);
      if (customSet.has(word)) {
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'bank-del';
        del.textContent = '✕';
        del.title = 'Remove';
        del.addEventListener('click', () => {
          state.custom = state.custom.filter((w) => w !== word);
          writeJSON(LS.custom, state.custom);
          renderBank();
          bankNote('Removed “' + word + '”.', false);
        });
        row.appendChild(del);
      } else {
        const tag = document.createElement('span');
        tag.className = 'bank-tag';
        tag.textContent = 'BANK';
        row.appendChild(tag);
      }
      list.appendChild(row);
    }
    $('#bankCount').textContent = shown + ' words';
  }

  function addBankWord() {
    const input = $('#bankInput');
    const error = Engine.validateWord(input.value);
    if (error) { bankNote(error, true); return; }
    const word = Engine.normalizeWord(input.value);
    if (allWords().includes(word)) { bankNote('“' + word + '” is already in the list.', true); return; }
    state.custom.push(word);
    writeJSON(LS.custom, state.custom);
    input.value = '';
    renderBank();
    bankNote('“' + word + '” added — it will appear in a later game.', false);
    Sound.tick();
  }

  /* ── misc ────────────────────────────────────────────────── */
  function closeOverlays() {
    ['#ovHow', '#ovLock', '#ovBank', '#ovWin'].forEach((sel) => $(sel).classList.remove('show'));
  }

  function goDashboard() {
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
    } catch (err) {}
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'GPA_EXIT_WORD_HUNT' }, window.location.origin);
    } else {
      window.location.href = '/';
    }
  }

  function toggleFull() {
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen();
    } catch (err) {}
  }

  function syncSound() {
    const btn = $('#btnSound');
    btn.textContent = state.sound ? '🔊' : '🔇';
    btn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
    btn.title = state.sound ? 'Mute sound' : 'Turn sound on';
  }

  /* ── board interactions ──────────────────────────────────── */
  function bindBoard() {
    const board = $('#board');

    board.addEventListener('pointerdown', (e) => {
      const el = e.target.closest ? e.target.closest('.cell') : null;
      if (!el) return;
      e.preventDefault();
      Sound.unlock();
      lastCellKey = '';
      board.classList.add('dragging');
      const point = { r: Number(el.dataset.r), c: Number(el.dataset.c) };
      const extended = anchor && (anchor.r !== point.r || anchor.c !== point.c)
        ? pathBetween(anchor, point)
        : null;
      dragFrom = extended ? anchor : point;
      if (!extended) anchor = point;
      setSel(extended || [[point.r, point.c]]);
      try { board.setPointerCapture(e.pointerId); } catch (err) {}
    });

    board.addEventListener('pointermove', (e) => {
      if (!dragFrom) return;
      pendingMove = e;
      if (moveFrame) return;
      moveFrame = window.requestAnimationFrame(() => {
        moveFrame = 0;
        const ev = pendingMove;
        if (!ev || !dragFrom) return;
        const el = document.elementFromPoint(ev.clientX, ev.clientY);
        const cell = el && el.closest ? el.closest('.cell') : null;
        if (!cell || !board.contains(cell)) return;
        const point = { r: Number(cell.dataset.r), c: Number(cell.dataset.c) };
        const key = point.r + ':' + point.c;
        if (key === lastCellKey) return;
        lastCellKey = key;
        const path = pathBetween(dragFrom, point);
        if (path) setSel(path);
      });
    });

    board.addEventListener('pointerup', () => {
      if (moveFrame) { window.cancelAnimationFrame(moveFrame); moveFrame = 0; }
      pendingMove = null;
      lastCellKey = '';
      board.classList.remove('dragging');
      if (!dragFrom) return;
      dragFrom = null;
      evaluate();
    });
    board.addEventListener('pointercancel', () => {
      if (moveFrame) { window.cancelAnimationFrame(moveFrame); moveFrame = 0; }
      pendingMove = null;
      lastCellKey = '';
      board.classList.remove('dragging');
      dragFrom = null;
    });
    board.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /* ── wiring ──────────────────────────────────────────────── */
  function bind() {
    $('#btnStart').addEventListener('click', startGame);
    $('#btnHow').addEventListener('click', () => $('#ovHow').classList.add('show'));
    $('#howClose').addEventListener('click', () => $('#ovHow').classList.remove('show'));
    $('#howOk').addEventListener('click', () => $('#ovHow').classList.remove('show'));
    $('#ovHow').addEventListener('click', (e) => { if (e.target.id === 'ovHow') e.currentTarget.classList.remove('show'); });

    $('#btnNew').addEventListener('click', newRound);
    $('#btnBank').addEventListener('click', openBank);
    $('#btnBankStart').addEventListener('click', openBank);
    $('#btnSound').addEventListener('click', () => {
      state.sound = !state.sound;
      Sound.on = state.sound;
      writeJSON(LS.sound, state.sound);
      syncSound();
      if (state.sound) Sound.tick();
    });
    $('#btnFull').addEventListener('click', toggleFull);
    $('#btnExit').addEventListener('click', goDashboard);
    $('#btnExitStart').addEventListener('click', goDashboard);

    $('#btnRight').addEventListener('click', accept);
    $('#btnWrong').addEventListener('click', reject);
    $('#btnClear').addEventListener('click', clearOne);
    $('#btnClearAll').addEventListener('click', clearSel);

    $('#lockClose').addEventListener('click', () => $('#ovLock').classList.remove('show'));
    $('#ovLock').addEventListener('click', (e) => { if (e.target.id === 'ovLock') e.currentTarget.classList.remove('show'); });
    $('#adminUnlock').addEventListener('click', tryUnlock);
    $('#adminPass').addEventListener('keydown', (e) => { if (e.key === 'Enter') tryUnlock(); });

    $('#bankClose').addEventListener('click', () => $('#ovBank').classList.remove('show'));
    $('#bankDone').addEventListener('click', () => $('#ovBank').classList.remove('show'));
    $('#ovBank').addEventListener('click', (e) => { if (e.target.id === 'ovBank') e.currentTarget.classList.remove('show'); });
    $('#bankAdd').addEventListener('click', addBankWord);
    $('#bankInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') addBankWord(); });
    $('#bankSearch').addEventListener('input', renderBank);
    $('#bankReset').addEventListener('click', () => {
      if (!state.custom.length) { bankNote('You have no added words.', true); return; }
      if (!window.confirm('All of your added words will be removed. Continue?')) return;
      state.custom = [];
      writeJSON(LS.custom, state.custom);
      renderBank();
      bankNote('Your added words were removed.', false);
    });

    $('#btnNextRound').addEventListener('click', newRound);
    $('#btnNewPlayers').addEventListener('click', () => {
      $('#ovWin').classList.remove('show');
      $('#screenGame').classList.remove('active');
      $('#screenStart').classList.add('active');
      playerCount = Math.max(2, state.players.length || 2);
      savedNames = state.players.map((p) => p.name);
      renderCountPills();
      renderNameFields();
    });
    $('#btnResetScores').addEventListener('click', () => {
      state.players.forEach((p) => { p.score = 0; });
      renderPlayers();
      finishRound(false);
      toast('All scores reset');
    });

    document.addEventListener('keydown', (e) => {
      if (!state.puzzle || !$('#screenGame').classList.contains('active')) return;
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      if (e.key === 'Escape') { clearSel(); return; }
      if (e.key === 'Backspace') { e.preventDefault(); clearOne(); return; }
      if (/^[1-6]$/.test(e.key)) {
        const index = Number(e.key) - 1;
        if (state.players[index]) {
          state.active = index;
          renderPlayers();
          updateJudge();
          Sound.tick();
        }
      }
    });

    window.addEventListener('resize', fitCanvas);
    bindBoard();
  }

  function init() {
    if (!Engine) {
      document.body.innerHTML = '<p style="padding:40px;font:16px sans-serif">Game engine missing.</p>';
      return;
    }
    const custom = readJSON(LS.custom, []);
    state.custom = Array.isArray(custom)
      ? custom.filter((w) => typeof w === 'string' && !Engine.validateWord(w))
      : [];
    const soundPref = readJSON(LS.sound, true);
    state.sound = soundPref !== false;
    Sound.on = state.sound;
    try { state.admin = sessionStorage.getItem('gpa.wh.admin.v1') === '1'; } catch (err) {}
    syncSound();
    fitCanvas();
    loadSetup();
    bind();
  }

  init();
})();
