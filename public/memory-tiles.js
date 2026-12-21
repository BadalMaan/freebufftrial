/* Memory Match: numbered cards hide Punjabi letters (level 1)
   or words (level 2), two of each. A player calls a number, that tile turns
   over, then they look for its twin. Three tries a turn, then the next player.
   The tiles keep the same places game after game until the teacher mixes them. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);

  const LETTERS = ['ੳ', 'ਅ', 'ੲ', 'ਸ', 'ਹ', 'ਕ', 'ਖ', 'ਗ', 'ਘ', 'ਙ', 'ਚ', 'ਛ', 'ਜ', 'ਝ', 'ਞ', 'ਟ', 'ਠ', 'ਡ', 'ਢ', 'ਣ', 'ਤ', 'ਥ', 'ਦ', 'ਧ', 'ਨ',
    'ਪ', 'ਫ', 'ਬ', 'ਭ', 'ਮ', 'ਯ', 'ਰ', 'ਲ', 'ਵ', 'ੜ', 'ਸ਼', 'ਖ਼', 'ਗ਼', 'ਜ਼', 'ਫ਼', 'ਲ਼'];
  const WORDS = ['ਘਰ', 'ਕਮਲ', 'ਪਾਣੀ', 'ਰੋਟੀ', 'ਦੁੱਧ', 'ਸੇਬ', 'ਕੇਲਾ', 'ਅੰਬ', 'ਬਿੱਲੀ', 'ਕੁੱਤਾ', 'ਗਾਂ', 'ਘੋੜਾ', 'ਹਾਥੀ', 'ਸ਼ੇਰ', 'ਬਾਂਦਰ',
    'ਮੱਛੀ', 'ਚਿੜੀ', 'ਤੋਤਾ', 'ਮੋਰ', 'ਸੂਰਜ', 'ਚੰਨ', 'ਤਾਰਾ', 'ਫੁੱਲ', 'ਰੁੱਖ', 'ਪੱਤਾ', 'ਕਿਤਾਬ', 'ਕਲਮ', 'ਬਸਤਾ', 'ਸਕੂਲ', 'ਮੇਜ਼',
    'ਕੁਰਸੀ', 'ਬੱਸ', 'ਕਾਰ', 'ਰੇਲ', 'ਜਹਾਜ਼', 'ਮਾਤਾ', 'ਪਿਤਾ', 'ਭੈਣ', 'ਭਰਾ', 'ਦਾਦੀ', 'ਨਾਨੀ', 'ਅੱਖ', 'ਕੰਨ', 'ਨੱਕ', 'ਹੱਥ',
    'ਪੈਰ', 'ਲਾਲ', 'ਹਰਾ', 'ਪੀਲਾ', 'ਨੀਲਾ', 'ਗਾਜਰ', 'ਅਨਾਰ', 'ਪਨੀਰ', 'ਤਿਤਲੀ', 'ਬੱਦਲ', 'ਘੜੀ', 'ਚਾਬੀ', 'ਟੋਪੀ', 'ਛਤਰੀ', 'ਕਿਸ਼ਤੀ'];
  const DEFAULTS = { letters: LETTERS, words: WORDS };
  // player colours; a player is shown by the first letter of their name
  const STYLE = [
    { c1: '#60a5fa', c2: '#2563eb', t: '#eaf2ff' }, { c1: '#fb7185', c2: '#e11d48', t: '#ffecef' },
    { c1: '#34d399', c2: '#059669', t: '#e6faf2' }, { c1: '#fbbf24', c2: '#d97706', t: '#fff6df' },
    { c1: '#c084fc', c2: '#9333ea', t: '#f5ecff' }, { c1: '#2dd4bf', c2: '#0d9488', t: '#e3f9f6' },
  ];
  const THEMES = ['fire', 'bolt', 'water', 'leaf', 'star', 'sun'];   // card backs
  const ini = (n) => ([...String(n || '').trim()][0] || '?').toUpperCase();
  const GEMS = ['#7c3aed', '#2563eb', '#0891b2', '#059669', '#d97706', '#e11d48', '#c026d3', '#4f46e5'];   // card back colours, a rainbow board
  const INKS = ['#5b21b6', '#be123c', '#0f5f57', '#1e40af', '#9d174d', '#7c2d12'];   // rich inks for the card faces

  /* ── saved things: the teacher's lists, the tile places, the players ── */
  const KEY_ITEMS = 'gp-memory-items-v1', KEY_PLACES = 'gp-memory-places-v1', KEY_SETUP = 'gp-memory-setup-v1';
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
  const items = Object.assign({ letters: LETTERS.slice(), words: WORDS.slice() }, load(KEY_ITEMS, {}));
  const places = load(KEY_PLACES, {});
  const setup = Object.assign({ level: 'letters', count: 2, names: [], lines: [0, 1], words: 25 }, load(KEY_SETUP, {}));
  if (!Array.isArray(setup.lines) || !setup.lines.length) setup.lines = [0, 1];
  const saveSetup = () => store(KEY_SETUP, setup);

  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // the alphabet in rows of five, as children learn it (the last row keeps the leftovers)
  function letterLines() {
    const L = items.letters, rows = [];
    for (let i = 0; i < L.length; i += 5) rows.push(L.slice(i, i + 5));
    if (rows.length > 1 && rows[rows.length - 1].length < 3) rows[rows.length - 2].push(...rows.pop());
    return rows;
  }
  const pickedLines = () => { const n = letterLines().length; const l = setup.lines.filter((i) => i < n); return l.length ? l : [0]; };
  const lettersChosen = () => { const rows = letterLines(); return pickedLines().sort((a, b) => a - b).flatMap((i) => rows[i]); };
  // words: a mixed order of the list that stays the same until the teacher mixes again
  function wordsChosen() {
    const list = items.words;
    let perm = (places.pick || []).filter((w) => list.includes(w));
    list.forEach((w) => { if (!perm.includes(w)) perm.push(w); });
    if (!places.pick || perm.length !== places.pick.length) { places.pick = perm; store(KEY_PLACES, places); }
    return perm.slice(0, Math.max(2, Math.min(setup.words, list.length)));
  }
  const chosen = (level) => (level === 'letters' ? lettersChosen() : wordsChosen());
  // the tile order for a set of cards: kept as long as the set is unchanged
  function orderFor(level, list) {
    const sig = list.join('|');
    const box = (places[level] && !places[level].sig) ? places[level] : (places[level] = {});
    const o = box[sig];
    if (o && o.length === list.length * 2) return o;
    const keys = Object.keys(box); if (keys.length > 24) delete box[keys[0]];
    box[sig] = shuffle([...list.keys(), ...list.keys()]); store(KEY_PLACES, places);
    return box[sig];
  }

  /* ── sound ── */
  let AC = null, soundOn = true;
  const ac = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); return AC; };
  function tone(f1, f2, dur, type = 'sine', vol = 0.12, delay = 0) {
    const a = soundOn && ac(); if (!a) return;
    const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const sfx = {
    flip: () => { tone(900, 500, 0.07, 'triangle', 0.1); tone(1400, 1200, 0.05, 'sine', 0.05, 0.03); },
    match: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.12, i * 0.08)),
    miss: () => { tone(300, 200, 0.18, 'sawtooth', 0.06); tone(240, 160, 0.22, 'sawtooth', 0.05, 0.12); },
    turn: () => tone(440, 880, 0.18, 'sine', 0.1),
    win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.13, i * 0.12)),
  };
  $('soundBtn').onclick = () => { soundOn = !soundOn; $('soundBtn').textContent = soundOn ? '🔊' : '🔇'; };

  /* ── game state ── */
  const G = { level: 'letters', list: [], order: [], tiles: [], players: [], cur: 0, tries: 3, open: [], busy: true, matched: 0, playing: false };

  function fsFor(text, tw, th) {
    // letters fill the tile; longer words get smaller so they fit on one or two lines
    const n = [...text.normalize('NFC')].length;
    if (G.level === 'letters') return Math.min(th * 0.64, tw * 0.5);
    return Math.max(9, Math.min(th * 0.44, (tw * 0.95) / Math.max(2, n * 0.62)));
  }
  function buildBoard() {
    const grid = $('grid'); grid.innerHTML = '';
    G.tiles = G.order.map((idx, pos) => {
      const el = document.createElement('div');
      el.className = 'tile'; el.dataset.pos = pos;
      el.style.setProperty('--h', GEMS[pos % GEMS.length]);
      el.innerHTML = `<div class="in"><div class="face back"><i class="gl"></i><b${pos >= 99 ? ' class="l3"' : ''}>${pos + 1}</b></div><div class="face front"><span class="no">${pos + 1}</span><span class="no b">${pos + 1}</span><span class="tx"></span></div><span class="stamp"></span></div>`;
      el.querySelector('.tx').textContent = G.list[idx];
      el.style.setProperty('--ink', INKS[idx % INKS.length]);
      grid.appendChild(el);
      return el;
    });
    layout();
  }
  // the biggest tiles that fit the screen
  function layout() {
    const n = G.order.length; if (!n) return;
    const pad = Math.round(Math.max(4, Math.min(10, innerWidth * 0.008)));
    const W = innerWidth - 20 - pad * 2 - 4, H = innerHeight - 50 - 12 - pad * 2 - 4, ratio = 1.42;   // wide rectangle cards
    let best = { tw: 0 };
    for (let cols = 4; cols <= 26; cols++) {
      const rows = Math.ceil(n / cols);
      const gap = Math.max(4, Math.min(9, W / cols * 0.06));
      const tw = Math.min((W - gap * (cols - 1)) / cols, ((H - gap * (rows - 1)) / rows / 1.05) * ratio);
      const lastRow = n - (rows - 1) * cols;           // a nearly empty last row looks untidy
      const score = tw * (lastRow < cols * 0.5 ? 0.9 : 1);
      if (score > (best.score || 0)) best = { tw, cols, gap, score };
    }
    const th = best.tw / ratio;
    const grid = $('grid');
    grid.style.width = (best.cols * best.tw + (best.cols - 1) * best.gap + pad * 2 + 3) + 'px'; grid.style.setProperty('--gap', best.gap + 'px');
    grid.style.setProperty('--pad', pad + 'px');
    grid.style.setProperty('--tw', best.tw + 'px'); grid.style.setProperty('--th', th + 'px'); grid.style.setProperty('--u', th + 'px');
    grid.style.rowGap = (best.gap + th * 0.04) + 'px';
    G.tiles.forEach((el) => { el.style.setProperty('--fs', fsFor(el.querySelector('.tx').textContent, best.tw, th) + 'px'); });
  }
  addEventListener('resize', layout);

  /* ── turns ── */
  function renderWho() {
    const p = G.players[G.cur], st = STYLE[G.cur];
    const who = $('who'); who.style.setProperty('--c1', st.c1); who.style.setProperty('--c2', st.c2);
    $('whoAv').textContent = ini(p.name); $('whoName').textContent = p.name;
    [...$('tries').children].forEach((d, i) => d.classList.toggle('used', i >= G.tries));
    $('pairsN').textContent = `${G.matched} / ${G.list.length}`;
    $('total').innerHTML = `${G.list.length * 2} Cards <small>(${G.list.length} Pairs)</small>`;
  }
  function renderPlayers() {
    renderWho();
    const box = $('players'); box.innerHTML = '';
    const top = Math.max(...G.players.map((p) => p.score));
    G.players.forEach((p, i) => {
      const st = STYLE[i], el = document.createElement('button');
      el.className = 'pl' + (i === G.cur ? ' sel' : '');
      el.style.setProperty('--c1', st.c1); el.style.setProperty('--c2', st.c2);
      el.innerHTML = `${top > 0 && p.score === top ? '<span class="crown">👑</span>' : ''}<span class="av"></span><span class="nm"><small>${i === G.cur ? 'Playing' : 'Player ' + (i + 1)}</small><span class="t"></span></span><span class="sc">${p.score}</span>`;
      el.querySelector('.t').textContent = p.name; el.querySelector('.av').textContent = ini(p.name);
      el.onclick = () => {
        if (G.busy && G.open.length) return;
        if (i !== G.cur) { G.cur = i; G.tries = 3; sfx.turn(); }
        renderPlayers(); setTimeout(() => setDrawer(false), 260);
      };
      box.appendChild(el);
    });
  }
  function setDrawer(open) { $('side').classList.toggle('open', open); $('drawerArrow').textContent = open ? '›' : '‹'; }
  $('drawerBtn').onclick = () => setDrawer(!$('side').classList.contains('open'));
  $('who').onclick = () => setDrawer(true);

  let toastT = 0;
  function toast(text, st) {
    const t = $('toast'); t.textContent = text;
    t.style.setProperty('--c1', st.c1); t.style.setProperty('--c2', st.c2);
    t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1300);
  }
  function nextTurn() {
    if (G.players.length > 1) { G.cur = (G.cur + 1) % G.players.length; toast(G.players[G.cur].name, STYLE[G.cur]); sfx.turn(); }
    G.tries = 3;
    renderPlayers();
  }

  function flip(pos) {
    if (!G.playing || G.busy || pos < 0 || pos >= G.tiles.length) return;
    const el = G.tiles[pos];
    if (el.classList.contains('won') || G.open.includes(pos)) { el.classList.remove('ping'); void el.offsetWidth; el.classList.add('ping'); return; }
    ac(); sfx.flip();
    el.classList.add('open'); G.open.push(pos);
    if (G.open.length < 2) return;
    G.busy = true;
    const [a, b] = G.open, same = G.order[a] === G.order[b];
    G.tries -= 1; renderWho();
    if (same) {
      setTimeout(() => {
        const st = STYLE[G.cur];
        [a, b].forEach((p) => {
          const t = G.tiles[p]; t.classList.remove('open'); t.classList.add('won');
          t.style.setProperty('--wc', st.c2); t.style.setProperty('--wt', st.t); t.querySelector('.stamp').textContent = ini(G.players[G.cur].name);
        });
        sfx.match(); G.players[G.cur].score += 1; G.matched += 1; G.open = [];
        confettiAt(G.tiles[b], st, G.tiles[a]);
        renderPlayers();
        if (G.matched === G.list.length) return setTimeout(finish, 900);
        setTimeout(() => { G.busy = false; if (G.tries <= 0) nextTurn(); }, 500);
      }, 550);
    } else {
      setTimeout(() => { [a, b].forEach((p) => G.tiles[p].classList.add('miss')); sfx.miss(); }, 700);
      setTimeout(() => {
        [a, b].forEach((p) => G.tiles[p].classList.remove('open', 'miss'));
        G.open = [];
        setTimeout(() => { G.busy = false; if (G.tries <= 0) nextTurn(); }, 450);
      }, 1800);
    }
  }
  $('grid').addEventListener('click', (e) => { const t = e.target.closest('.tile'); if (t) flip(+t.dataset.pos); });

  // a number typed on the keyboard turns that tile over
  let typed = '', typedT = 0;
  addEventListener('keydown', (e) => {
    if (!G.playing || e.target.tagName === 'INPUT') return;
    if (/^[0-9]$/.test(e.key)) {
      typed = (typed + e.key).slice(-3);
      const pop = $('numPop'); pop.textContent = typed; pop.hidden = false;
      clearTimeout(typedT);
      typedT = setTimeout(go, typed.length >= String(G.tiles.length).length ? 450 : 1200);
    } else if (e.key === 'Enter' && typed) { clearTimeout(typedT); go(); }
    else if (e.key === 'Backspace' && typed) { typed = typed.slice(0, -1); $('numPop').textContent = typed; if (!typed) $('numPop').hidden = true; }
    function go() { const n = parseInt(typed, 10); typed = ''; $('numPop').hidden = true; if (n >= 1) flip(n - 1); }
  });

  /* ── the match: rings, stars and a MATCH +1 pop ── */
  function confettiAt(el, st, other) {
    st = st || STYLE[G.cur];
    const colors = [st.c1, st.c2, '#ffc83d', '#ffffff', '#fb7185', '#34d399'];
    [el, other].filter(Boolean).forEach((t, n) => {
      const r = t.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const ring = document.createElement('i'); ring.className = 'fxRing';
      ring.style.cssText = `left:${cx}px;top:${cy}px;--c:${st.c2};animation-delay:${n * 0.08}s`;
      document.body.appendChild(ring); setTimeout(() => ring.remove(), 1000);
      for (let i = 0; i < 18; i++) {
        const d = document.createElement('i'); d.className = 'fxStar';
        const a = Math.random() * Math.PI * 2, s = 50 + Math.random() * 120, sc = 0.6 + Math.random() * 1.1;
        d.style.cssText = `left:${cx}px;top:${cy}px;--c:${colors[i % colors.length]};transform:scale(${sc})`;
        document.body.appendChild(d);
        requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transform = `translate(${Math.cos(a) * s}px,${Math.sin(a) * s + 30}px) rotate(${Math.random() * 540}deg) scale(${sc * 0.4})`; d.style.opacity = '0'; }));
        setTimeout(() => d.remove(), 1050);
      }
    });
    const r = el.getBoundingClientRect();
    const w = document.createElement('div'); w.className = 'fxWord'; w.textContent = '✨ MATCH +1';
    w.style.cssText = `left:${Math.min(innerWidth - 120, Math.max(120, r.left + r.width / 2))}px;top:${Math.max(60, r.top)}px;--c1:${st.c1};--c2:${st.c2}`;
    document.body.appendChild(w); setTimeout(() => w.remove(), 1350);
  }

  /* ── start and end ── */
  function startGame() {
    ac();
    G.level = setup.level;
    G.list = chosen(G.level);
    G.order = orderFor(G.level, G.list);
    G.players = Array.from({ length: setup.count }, (_, i) => ({ name: (setup.names[i] || '').trim() || 'Player ' + (i + 1), score: 0 }));
    G.cur = 0; G.tries = 3; G.open = []; G.matched = 0; G.busy = false; G.playing = true;
    buildBoard(); renderPlayers();
    $('setup').hidden = true; $('results').hidden = true; document.body.classList.add('playing');
    if (G.players.length > 1) toast(G.players[0].name, STYLE[0]);
  }
  function finish() {
    G.playing = false; sfx.win();
    const order = G.players.map((p, i) => ({ ...p, i })).sort((a, b) => b.score - a.score);
    const best = order[0].score, winners = order.filter((p) => p.score === best);
    $('resTitle').textContent = G.players.length === 1 ? '🎉 All pairs found!' : winners.length > 1 ? '🤝 It’s a tie!' : `🏆 ${winners[0].name} wins!`;
    const pod = $('podium'); pod.innerHTML = '';
    const medal = ['🥇', '🥈', '🥉'];
    order.forEach((p, k) => {
      const st = STYLE[p.i], el = document.createElement('div');
      el.className = 'rk'; el.style.setProperty('--c1', st.c1); el.style.setProperty('--c2', st.c2);
      el.innerHTML = `<span>${medal[k] || k + 1}</span><span class="av"></span><span class="n"></span><span class="ps">${p.score} ${p.score === 1 ? 'pair' : 'pairs'}</span>`;
      el.querySelector('.n').textContent = p.name; el.querySelector('.av').textContent = ini(p.name);
      pod.appendChild(el);
    });
    $('results').hidden = false;
  }
  function toSetup() { G.playing = false; document.body.classList.remove('playing'); setDrawer(false); $('results').hidden = true; renderSetup(); $('setup').hidden = false; }
  $('stopBtn').onclick = () => { if (confirm('Stop this game?')) toSetup(); };
  $('againBtn').onclick = startGame;
  $('newBtn').onclick = toSetup;
  $('startBtn').onclick = () => { saveSetup(); startGame(); };

  /* ── setup screen ── */
  function renderSetup() {
    document.querySelectorAll('.lv').forEach((b) => { b.classList.toggle('on', b.dataset.level === setup.level); b.onclick = () => { setup.level = b.dataset.level; saveSetup(); renderSetup(); }; });
    $('optLetters').hidden = setup.level !== 'letters'; $('optWords').hidden = setup.level !== 'words';
    // letters: quick "first 5 / 10 / 15 …" buttons, and every row of the alphabet to switch on or off
    const rows = letterLines(), on = pickedLines();
    const ql = $('qLetters'); ql.innerHTML = '';
    rows.forEach((r, k) => {
      const upto = rows.slice(0, k + 1).reduce((n, x) => n + x.length, 0);
      const b = document.createElement('button');
      const sel = on.length === k + 1 && on.every((i) => i <= k);
      b.className = 'chip' + (sel ? ' on' : '');
      b.innerHTML = k === rows.length - 1 ? `All <small>${upto}</small>` : `${upto}`;
      b.onclick = () => { setup.lines = [...Array(k + 1).keys()]; saveSetup(); renderSetup(); };
      ql.appendChild(b);
    });
    const lw = $('lines'); lw.innerHTML = '';
    rows.forEach((r, k) => {
      const b = document.createElement('button');
      b.className = 'line' + (on.includes(k) ? ' on' : '');
      b.innerHTML = `<i>${k + 1}</i><span class="pa"></span>`;
      b.querySelector('span').textContent = r.join(' ');
      b.onclick = () => {
        const has = setup.lines.includes(k);
        if (has && pickedLines().length === 1) return;
        setup.lines = has ? setup.lines.filter((i) => i !== k) : [...setup.lines, k].sort((a, c) => a - c);
        saveSetup(); renderSetup();
      };
      lw.appendChild(b);
    });
    // words: how many
    const qw = $('qWords'); qw.innerHTML = '';
    const total = items.words.length;
    [10, 15, 25, 35, 50].filter((n) => n < total).concat([total]).forEach((n) => {
      const b = document.createElement('button');
      b.className = 'chip' + (Math.min(setup.words, total) === n ? ' on' : '');
      b.innerHTML = n === total ? `All <small>${n}</small>` : `${n}`;
      b.onclick = () => { setup.words = n; saveSetup(); renderSetup(); };
      qw.appendChild(b);
    });
    const nCards = chosen(setup.level).length;
    $('cardsInfo').innerHTML = `<b>${nCards * 2}</b> cards · ${nCards} pairs`;
    const cb = $('count'); cb.innerHTML = '';
    for (let n = 1; n <= 6; n++) {
      const b = document.createElement('button'); b.textContent = n; b.className = n === setup.count ? 'on' : '';
      b.onclick = () => { setup.count = n; saveSetup(); renderSetup(); };
      cb.appendChild(b);
    }
    const nr = $('names'); nr.innerHTML = '';
    for (let i = 0; i < setup.count; i++) {
      const st = STYLE[i], row = document.createElement('label');
      row.className = 'nameRow'; row.style.setProperty('--c1', st.c1); row.style.setProperty('--c2', st.c2);
      row.innerHTML = `<span class="av"></span><input maxlength="16" placeholder="Player ${i + 1}">`;
      const inp = row.querySelector('input'), av = row.querySelector('.av'); inp.value = setup.names[i] || '';
      av.textContent = ini(inp.value || 'P' + (i + 1));
      inp.oninput = () => { setup.names[i] = inp.value; av.textContent = ini(inp.value || 'P' + (i + 1)); saveSetup(); };
      nr.appendChild(row);
    }
  }

  /* ── teacher corner: add, edit and remove the letters and words ── */
  let tab = 'letters';
  const saveItems = () => store(KEY_ITEMS, items);
  function cleanList(list) { const seen = new Set(); return list.map((s) => s.trim()).filter((s) => s && !seen.has(s) && seen.add(s)); }
  function renderTeacher() {
    document.querySelectorAll('.tabs button').forEach((b) => { b.classList.toggle('on', b.dataset.tab === tab); b.onclick = () => { commit(); tab = b.dataset.tab; renderTeacher(); }; });
    const list = items[tab];
    $('tinfo').textContent = `${list.length} ${tab === 'letters' ? 'letters' : 'words'} → ${list.length * 2} tiles`;
    const box = $('items'); box.innerHTML = '';
    list.forEach((txt, i) => {
      const el = document.createElement('div'); el.className = 'it';
      el.innerHTML = '<input maxlength="16"><button title="Remove">✕</button>';
      const inp = el.querySelector('input'); inp.value = txt;
      inp.onchange = () => { items[tab][i] = inp.value; commit(); renderTeacher(); };
      el.querySelector('button').onclick = () => { items[tab].splice(i, 1); commit(); renderTeacher(); };
      box.appendChild(el);
    });
  }
  function commit() { items.letters = cleanList(items.letters); items.words = cleanList(items.words); saveItems(); }
  function add() {
    const v = $('addInp').value.trim(); if (!v) return;
    if (items[tab].includes(v)) { $('addInp').select(); return; }
    items[tab].push(v); $('addInp').value = ''; commit(); renderTeacher();
    const box = $('items'); box.scrollTop = box.scrollHeight; $('addInp').focus();
  }
  $('addBtn').onclick = add;
  $('addInp').addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
  $('mixBtn').onclick = () => { delete places[tab]; if (tab === 'words') places.pick = shuffle(items.words.slice()); store(KEY_PLACES, places); $('mixBtn').textContent = '✓ Mixed'; setTimeout(() => { $('mixBtn').textContent = '🔀 Mix the cards'; }, 1200); };
  $('resetBtn').onclick = () => { if (confirm('Go back to the default list?')) { items[tab] = DEFAULTS[tab].slice(); commit(); renderTeacher(); } };
  $('teacherBtn').onclick = async () => { if (window.teacherUnlock && !(await window.teacherUnlock())) return; tab = setup.level; renderTeacher(); $('teacher').hidden = false; };
  $('doneBtn').onclick = () => {
    document.querySelectorAll('#items input').forEach((inp, i) => { items[tab][i] = inp.value; });
    commit();
    if (!items[tab].length) items[tab] = DEFAULTS[tab].slice();
    commit(); $('teacher').hidden = true; renderSetup();
  };

  // a few soft bubbles in the background
  const FLOAT = ['ੳ', 'ਅ', 'ੲ', 'ਕ', 'ਖ', 'ਗ', 'ਘ', 'ਚ', 'ਜ', 'ਟ', 'ਤ', 'ਪ', 'ਮ', 'ਰ', 'ਲ', 'ਵ'];
  for (let i = 0; i < 16; i++) {
    const b = document.createElement('i'), z = 34 + Math.random() * 70;
    b.className = 'fl pa'; b.textContent = FLOAT[i];
    b.style.cssText = `left:${(i / 16) * 100 + Math.random() * 5}%;font-size:${z}px;color:${GEMS[i % GEMS.length]};animation-duration:${18 + Math.random() * 16}s;animation-delay:${-Math.random() * 30}s`;
    $('bg').appendChild(b);
  }
  renderSetup();
  window.__mt = { G, flip };
})();
