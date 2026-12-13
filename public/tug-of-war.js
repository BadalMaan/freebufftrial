/* ══════════════════════════════════════════════════════════════
   TUG OF WAR — Blue team vs Red team
     · arrange the letters  → boxes + exactly those letters
     · find the word        → a big Roman clue over 12/15 words
   Both modes use the same word list. A correct answer pulls
   the rope automatically. First to 3 pulls wins.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const D = window.TOWData;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const WIN_AT = 3;
  const ADMIN_HASH = '741a7b32e99a9db456948cc6bbd4e66ba6c3760587ab49e1e6817c3fbe6fa48c';
  const SALT = 'pww::admin::v1::';

  const LS = {
    words: 'gpa.tow.custom.v1',
    removed: 'gpa.tow.removed.v1',
    sound: 'gpa.tow.sound.v1'
  };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => D.normalizeWord(s);
  function shuffle(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }
  const store = {
    get(key, fallback) {
      try { const raw = JSON.parse(localStorage.getItem(key) || 'null'); return raw == null ? fallback : raw; }
      catch (e) { return fallback; }
    },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ } }
  };

  /* ── sound ────────────────────────────────────────────────── */
  let ac = null;
  let muted = store.get(LS.sound, false) === true;
  let noiseBuf = null;

  function ctx() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, dur, type, vol, when) {
    if (muted) return;
    const a = ctx(); if (!a) return;
    const t = a.currentTime + (when || 0);
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol == null ? 0.1 : vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(a.destination);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  function slide(freq, to, dur, type, vol) {
    if (muted) return;
    const a = ctx(); if (!a) return;
    const t = a.currentTime;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type || 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol == null ? 0.07 : vol, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(a.destination);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  function noiseBuffer(a) {
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, Math.floor(a.sampleRate * 1.2), a.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }
  function noise(dur, vol, when, freq, q) {
    if (muted) return;
    const a = ctx(); if (!a) return;
    const t = a.currentTime + (when || 0);
    const src = a.createBufferSource();
    src.buffer = noiseBuffer(a);
    const bp = a.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq || 900;
    bp.Q.value = q || 1.1;
    const gain = a.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol == null ? 0.1 : vol, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(gain).connect(a.destination);
    src.start(t); src.stop(t + dur + 0.05);
  }

  const sfx = {
    tap() { tone(640, 0.05, 'triangle', 0.045); },
    back() { tone(340, 0.07, 'triangle', 0.04); },
    good() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.19, 'sine', 0.085, i * 0.06)); noise(0.28, 0.025, 0, 2400, 0.9); },
    bad() { tone(155, 0.18, 'sawtooth', 0.055); tone(112, 0.22, 'sawtooth', 0.045, 0.08); },
    creak() { slide(120, 62, 0.55, 'sawtooth', 0.055); noise(0.42, 0.05, 0, 700, 0.8); },
    pull() {
      sfx.creak();
      noise(0.34, 0.08, 0.02, 1700, 1.2);
      tone(150, 0.16, 'square', 0.04, 0.06);
      slide(115, 44, 0.3, 'sine', 0.12);
      noise(0.5, 0.04, 0.16, 2300, 1.5);
      tone(392, 0.2, 'triangle', 0.055, 0.2);
    },
    draw() { tone(392, 0.12, 'triangle', 0.05); tone(330, 0.15, 'triangle', 0.05, 0.13); },
    cheer() {
      [0, 0.09, 0.18, 0.3, 0.42].forEach((d) => noise(0.55, 0.05, d, 1500 + Math.random() * 1100, 1.5));
      [784, 988, 1175].forEach((f, i) => tone(f, 0.42, 'sine', 0.045, i * 0.09));
    },
    win() {
      [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.26, 'sine', 0.085, i * 0.11));
      sfx.cheer();
    }
  };

  /* ── background music: generated loop, plays continuously ──── */
  const CHORDS = [
    [220.00, 261.63, 329.63],
    [174.61, 220.00, 261.63],
    [196.00, 246.94, 293.66],
    [164.81, 207.65, 246.94]
  ];
  const STEP = 0.3;
  const music = { on: false, timer: null, step: 0, next: 0 };

  function pad(freq, when, dur, vol) {
    const a = ac; if (!a) return;
    const osc = a.createOscillator();
    const filter = a.createBiquadFilter();
    const gain = a.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    filter.type = 'lowpass';
    filter.frequency.value = 1100;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(vol, when + 0.4);
    gain.gain.linearRampToValueAtTime(0.0001, when + dur);
    osc.connect(filter).connect(gain).connect(a.destination);
    osc.start(when); osc.stop(when + dur + 0.08);
  }
  function drum(when, kind) {
    const a = ac; if (!a) return;
    if (kind === 'kick') {
      const osc = a.createOscillator(); const g = a.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, when);
      osc.frequency.exponentialRampToValueAtTime(46, when + 0.2);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(0.11, when + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);
      osc.connect(g).connect(a.destination);
      osc.start(when); osc.stop(when + 0.3);
      return;
    }
    const src = a.createBufferSource(); src.buffer = noiseBuffer(a);
    const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4600;
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.028, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.085);
    src.connect(hp).connect(g).connect(a.destination);
    src.start(when); src.stop(when + 0.1);
  }
  function pluck(freq, when) {
    const a = ac; if (!a) return;
    const osc = a.createOscillator(); const g = a.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.05, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.3);
    osc.connect(g).connect(a.destination);
    osc.start(when); osc.stop(when + 0.32);
  }
  function musicTick() {
    if (!music.on || muted) return;
    const a = ac; if (!a) return;
    if (music.next < a.currentTime - 0.5) music.next = a.currentTime + 0.1;
    while (music.next < a.currentTime + 0.8) {
      const s = music.step % 16;
      const when = music.next;
      const chord = CHORDS[Math.floor(music.step / 16) % CHORDS.length];
      if (s === 0) {
        chord.forEach((f, i) => pad(f, when, 4.4, 0.026 + i * 0.003));
        pad(chord[0] / 2, when, 2.2, 0.05);
      }
      if (s === 0 || s === 6 || s === 8 || s === 14) drum(when, 'kick');
      if (s % 2 === 1) drum(when, 'shaker');
      if (s === 4 || s === 11) pluck(chord[1] * 2, when);
      music.step += 1;
      music.next += STEP;
    }
  }
  function startMusic() {
    if (muted || music.on || state.screen !== 'play') return;
    const a = ctx(); if (!a) return;
    music.on = true;
    music.step = 0;
    music.next = a.currentTime + 0.2;
    music.timer = window.setInterval(musicTick, 250);
    musicTick();
  }
  function stopMusic() {
    music.on = false;
    if (music.timer) window.clearInterval(music.timer);
    music.timer = null;
  }

  let bannerTimer = null;
  function showBanner(text, tone) {
    const banner = $('#pullBanner');
    banner.textContent = text;
    banner.className = `pull-banner ${tone} show`;
    if (bannerTimer) window.clearTimeout(bannerTimer);
    bannerTimer = window.setTimeout(() => { banner.className = `pull-banner ${tone}`; }, 1150);
  }

  /* ── the pullers ──────────────────────────────────────────── */
  const SKINS = ['#f7cba4', '#e7b183', '#cd9059', '#fbd7b6'];
  const SKIN_DARK = ['#dfa877', '#cf9464', '#ad7040', '#e3b48b'];
  const TEES = {
    blue: { shirt: '#1f6fd0', pattern: '#a9d2ff', dot: '#ffd166', trim: '#0f4a94', dark: '#175aa8', shoe: '#2f8ae0', shoeDark: '#1d63aa', hair: '#1b1b1b' },
    red: { shirt: '#e0342f', pattern: '#ffcf5c', dot: '#ffe9a8', trim: '#9e1f1b', dark: '#b8271f', shoe: '#e8483f', shoeDark: '#b32a24', hair: '#1b1b1b' }
  };

  let heroId = 0;
  function heroSVG(side, i) {
    const t = TEES[side];
    const skin = SKINS[i % SKINS.length];
    const skinDark = SKIN_DARK[i % SKIN_DARK.length];
    const pid = 'tee' + (++heroId);
    const hair = ['#1b1b1b', '#3b2416', '#1b1b1b', '#5a3a1e'][i % 4];
    const girl = i === 1;
    /* a side-on puller facing right: leaning far back, front heel dug in,
       both arms straight out, fists closed round the rope at y=104 */
    return `<svg viewBox="0 0 130 176" aria-hidden="true">
      <defs>
        <pattern id="${pid}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
          <rect width="14" height="14" fill="${t.shirt}"></rect>
          <rect y="9" width="14" height="3" fill="${t.pattern}" opacity=".55"></rect>
        </pattern>
        <linearGradient id="${pid}s" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"></stop><stop offset=".6" stop-color="#000" stop-opacity="0"></stop></linearGradient>
      </defs>
      <ellipse cx="72" cy="170" rx="52" ry="5" fill="rgba(40,60,20,.22)"></ellipse>
      <!-- far arm (behind the body), hand further along the rope -->
      <path d="M40 72 L60 86" stroke="${t.dark}" stroke-width="11" stroke-linecap="round" fill="none"></path>
      <path d="M58 85 L98 103" stroke="${skinDark}" stroke-width="8.5" stroke-linecap="round" fill="none"></path>
      <!-- far leg: knee bent, pushing back -->
      <path d="M52 112 L40 136 L32 158" stroke="#1d2740" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
      <path d="M18 156 q2 -6 12 -6 l10 1 q5 1 5 7 v4 h-27 z" fill="${t.shoeDark}"></path>
      <rect x="18" y="160" width="27" height="4" rx="2" fill="#fff" opacity=".85"></rect>
      <!-- near leg: straight and braced, heel in the grass -->
      <path d="M60 110 L82 130 L100 152" stroke="#26314d" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>
      <g transform="rotate(-24 103 158)">
        <path d="M92 152 q2 -6 12 -6 l12 1 q8 2 8 9 v4 h-32 z" fill="${t.shoe}"></path>
        <rect x="92" y="156" width="32" height="5" rx="2.5" fill="#fff" opacity=".9"></rect>
      </g>
      <!-- shorts -->
      <path d="M44 104 q10 -6 24 -2 l4 12 q-14 8 -28 2 z" fill="#26314d"></path>
      <!-- torso, leaning back from the hips -->
      <path d="M46 114 C 36 100, 26 88, 22 76 Q 24 60, 42 60 C 52 76, 62 92, 70 106 Q 60 116, 46 114 Z" fill="url(#${pid})" stroke="${t.trim}" stroke-width="2.2" stroke-linejoin="round"></path>
      <path d="M46 114 C 36 100, 26 88, 22 76 Q 24 60, 42 60 C 52 76, 62 92, 70 106 Q 60 116, 46 114 Z" fill="url(#${pid}s)"></path>
      <!-- head, chin up, gritted teeth -->
      <rect x="30" y="52" width="11" height="12" rx="4" fill="${skin}" transform="rotate(-30 35 58)"></rect>
      <circle cx="31" cy="42" r="16" fill="${skin}"></circle>
      <path d="M15 40 q-1 -20 18 -20 q14 1 15 12 q-8 -5 -15 -2 q-7 3 -10 14 z" fill="${hair}"></path>
      ${girl ? `<path d="M16 36 q-12 6 -10 22 q4 -6 9 -8 z" fill="${hair}"></path><circle cx="15" cy="34" r="3.2" fill="${t.pattern}"></circle>` : ''}
      <path d="M16 32 q16 -9 32 -1" stroke="${t.shirt}" stroke-width="5" fill="none" stroke-linecap="round"></path>
      <circle cx="24" cy="45" r="3.6" fill="${skinDark}"></circle>
      <path d="M38 35 l7 2.5" stroke="#1b1b1b" stroke-width="2.2" stroke-linecap="round"></path>
      <ellipse cx="41" cy="40.5" rx="2.6" ry="3" fill="#fff"></ellipse>
      <circle cx="42" cy="40.7" r="1.7" fill="#1b1b1b"></circle>
      <path d="M46 44 q2.5 3 -.5 5" stroke="${skinDark}" stroke-width="2" fill="none" stroke-linecap="round"></path>
      <path d="M36 50.5 h9 q0 4 -4.5 4 q-4.5 0 -4.5 -4 z" fill="#fff" stroke="#8a3b2a" stroke-width="1.4" stroke-linejoin="round"></path>
      <path d="M38.5 50.6 v3.4 M41.2 50.6 v3.8" stroke="#c9b9b0" stroke-width=".8"></path>
      <circle cx="35" cy="47" r="3.4" fill="#ef8f7a" opacity=".3"></circle>
      <path d="M17 50 q-2 4 0 6" stroke="#7fc7ff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"></path>
      <!-- near arm, straight to the rope -->
      <path d="M42 70 L60 84" stroke="url(#${pid})" stroke-width="13" stroke-linecap="round" fill="none"></path>
      <path d="M58 83 L80 101" stroke="${skin}" stroke-width="9.5" stroke-linecap="round" fill="none"></path>
      <!-- fists wrapped round the rope -->
      <rect x="92" y="96.5" width="12" height="15" rx="5" fill="${skinDark}"></rect>
      <path d="M95 99 v10 M98.5 99 v10" stroke="rgba(0,0,0,.18)" stroke-width="1"></path>
      <rect x="75" y="96" width="13" height="16" rx="5.5" fill="${skin}"></rect>
      <path d="M78.5 98.5 v11 M82 98.5 v11 M85.2 99 v9.5" stroke="${skinDark}" stroke-width="1.1" opacity=".8"></path>
    </svg>`;
  }

  function heroRow(side, n) {
    return Array.from({ length: n }, (_, i) => `<div class="hero" style="--d:${(i * 0.21).toFixed(2)}s;--tilt:${i % 2 ? -1.5 : -3}deg;${side === 'red' ? 'transform:scaleX(-1)' : ''}"><div class="hero__bob">${heroSVG(side, i)}</div></div>`).join('');
  }

  function buildTeams() {
    $('#figBlue').innerHTML = heroRow('blue', 3);
    $('#figRed').innerHTML = heroRow('red', 3);
    const art = $('#startArt');
    if (art) {
      const tail = $('.rope-tail--l').outerHTML + $('.rope-tail--r').outerHTML;
      art.innerHTML = `<div class="world"><div class="rope-line"></div>${tail}<i class="knot"></i><div class="team-figures blue">${heroRow('blue', 2)}</div><div class="team-figures red">${heroRow('red', 2)}</div></div>`;
    }
  }

  /* ── state ────────────────────────────────────────────────── */
  function blankTeam() {
    return { words: [], index: 0, target: null, tiles: [], choices: [], wrong: new Set(), built: [], solved: false };
  }

  const state = {
    screen: 'menu',
    mode: 'arrange',
    blue: 0,
    red: 0,
    hh: 180,
    resolving: false,
    pending: null,
    resolveTimer: null,
    teams: { blue: blankTeam(), red: blankTeam() },
    clock: { on: false, sec: 0, id: null }
  };

  let customWords = store.get(LS.words, []);
  let removedWords = new Set(store.get(LS.removed, []));

  /* ── word bank (one list for both modes) ──────────────────── */
  function bankWords() {
    const out = [];
    const seen = new Set();
    for (const w of D.WORDS) {
      if (removedWords.has(w.g) || seen.has(w.g)) continue;
      seen.add(w.g);
      out.push(w);
    }
    for (const w of customWords) {
      const g = norm(w.g);
      if (!g || seen.has(g)) continue;
      seen.add(g);
      out.push({ g: g, r: w.r || g, custom: true });
    }
    return out;
  }

  const els = (side) => {
    const S = side[0].toUpperCase() + side.slice(1);
    return {
      panel: $('#panel' + S),
      clue: $('#clue' + S),
      hint: $('#hint' + S),
      grid: $('#grid' + S),
      answer: $('#answer' + S),
      letters: $('#letters' + S)
    };
  };

  /* ── words for both teams ─────────────────────────────────── */
  function assignWords() {
    const bank = shuffle(bankWords());
    const half = Math.max(1, Math.ceil(bank.length / 2));
    state.teams.blue.words = bank.slice(0, half);
    state.teams.blue.index = 0;
    state.teams.red.words = bank.slice(half);
    state.teams.red.index = 0;
    if (!state.teams.red.words.length) {
      state.teams.red.words = bank.slice();
      state.teams.red.index = 0;
    }
  }

  /* arrange: exactly the letters of the word, nothing extra */
  function makeTiles(word) {
    return shuffle(D.splitAkshar(word)).map((unit, i) => ({ id: i, unit: unit }));
  }

  /* find: the target word among 12 (phone) or 15 (wide) written words */
  function makeChoices(target) {
    const count = (window.innerWidth < 620 ? 12 : 15) - 1;
    const others = shuffle(bankWords().filter((w) => w.g !== target.g)).slice(0, Math.max(0, count));
    return shuffle([target].concat(others));
  }

  function loadTeams() {
    for (const side of ['blue', 'red']) {
      const team = state.teams[side];
      const target = team.words[team.index];
      team.target = target || null;
      team.built = [];
      team.solved = false;
      team.wrong = new Set();
      team.tiles = target && state.mode === 'arrange' ? makeTiles(target.g) : [];
      team.choices = target && state.mode === 'find' ? makeChoices(target) : [];
      renderSide(side);
    }
  }

  function advanceTeams() {
    for (const side of ['blue', 'red']) {
      const team = state.teams[side];
      team.index += 1;
      if (team.index >= team.words.length) team.words = [];
    }
    if (!state.teams.blue.words.length || !state.teams.red.words.length) assignWords();
    loadTeams();
  }

  /* ── rendering ────────────────────────────────────────────── */
  function renderSide(side) {
    const team = state.teams[side];
    const el = els(side);
    const find = state.mode === 'find';

    el.panel.classList.toggle('solved', Boolean(team.solved));

    if (!team.target) {
      el.clue.hidden = true;
      el.grid.hidden = true;
      el.answer.hidden = false;
      el.letters.hidden = false;
      el.answer.className = 'side__word';
      el.answer.innerHTML = `<span class="loading">${side === 'blue' ? 'BLUE' : 'RED'}</span>`;
      el.letters.innerHTML = '';
      el.grid.innerHTML = '';
      return;
    }

    if (find) {
      el.clue.hidden = false;
      el.hint.textContent = team.target.r;
      el.grid.hidden = false;
      el.answer.hidden = true;
      el.letters.hidden = true;
      el.answer.innerHTML = '';
      el.letters.innerHTML = '';
      el.grid.innerHTML = team.choices.map((w, i) => {
        const right = team.solved && w.g === team.target.g;
        const wrong = team.wrong.has(w.g);
        return `<button type="button" class="choice${right ? ' right' : ''}${wrong ? ' wrong' : ''}" data-i="${i}"${team.solved ? ' disabled' : ''}>`
          + `<span class="choice-n">${i + 1}</span>${esc(w.g)}</button>`;
      }).join('');
      $$('.choice', el.grid).forEach((btn) => {
        btn.addEventListener('click', (event) => {
          event.stopPropagation();
          onChoice(side, Number(btn.dataset.i));
        });
      });
      return;
    }

    el.clue.hidden = true;
    el.grid.hidden = true;
    el.answer.hidden = false;
    el.letters.hidden = false;

    const units = D.splitAkshar(team.target.g);
    el.answer.className = 'side__word' + (team.solved ? ' ok' : '');
    const cells = [];
    for (let i = 0; i < units.length; i++) {
      const tile = team.built[i];
      if (tile) cells.push(`<div class="slot filled"><button type="button" data-i="${i}">${esc(tile.unit)}</button></div>`);
      else cells.push('<div class="slot"></div>');
    }
    el.answer.innerHTML = cells.join('');
    $$('.slot button', el.answer).forEach((btn) => {
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        if (team.solved || state.resolving) return;
        team.built.splice(Number(btn.dataset.i), 1);
        sfx.back();
        renderSide(side);
      });
    });

    el.letters.innerHTML = '';
    for (const tile of team.tiles) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tile' + (team.built.includes(tile) ? ' used' : '');
      btn.textContent = tile.unit;
      btn.disabled = team.solved;
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        onTile(side, tile);
      });
      el.letters.appendChild(btn);
    }
  }

  function onChoice(side, index) {
    const team = state.teams[side];
    if (team.solved || state.resolving || !team.target) return;
    const picked = team.choices[index];
    if (!picked) return;
    if (picked.g === team.target.g) {
      onSolve(side);
      return;
    }
    team.wrong.add(picked.g);
    sfx.bad();
    renderSide(side);
  }

  function onTile(side, tile) {
    const team = state.teams[side];
    if (team.solved || !team.target || state.resolving) return;
    const at = team.built.indexOf(tile);
    if (at >= 0) { team.built.splice(at, 1); sfx.back(); }
    else { team.built.push(tile); sfx.tap(); }
    renderSide(side);
    check(side);
  }

  function check(side) {
    const team = state.teams[side];
    if (!team.target || team.solved) return;
    const units = D.splitAkshar(team.target.g);
    if (team.built.length !== units.length) return;
    if (team.built.map((t) => t.unit).join('') === units.join('')) {
      onSolve(side);
      return;
    }
    const answer = els(side).answer;
    answer.classList.add('bad');
    sfx.bad();
    window.setTimeout(() => {
      if (!team.solved) {
        team.built = [];
        renderSide(side);
      }
    }, 560);
  }

  /* ── solve → automatic pull ───────────────────────────────── */
  function onSolve(side) {
    const team = state.teams[side];
    if (team.solved || state.resolving) return;
    team.solved = true;
    sfx.good();
    renderSide(side);

    const other = side === 'blue' ? 'red' : 'blue';
    if (state.teams[other].solved) {
      // both answered inside the same window → nobody pulls
      if (state.resolveTimer) window.clearTimeout(state.resolveTimer);
      state.resolveTimer = null;
      state.pending = null;
      pull('none');
      return;
    }
    if (state.pending) return;
    state.pending = side;
    state.resolveTimer = window.setTimeout(() => {
      state.resolveTimer = null;
      state.pending = null;
      pull(side);
    }, 900);
  }

  function manualPull(side) {
    if (state.resolveTimer) { window.clearTimeout(state.resolveTimer); state.resolveTimer = null; }
    state.pending = null;
    pull(side);
  }

  /* ── clock ────────────────────────────────────────────────── */
  function fmt(sec) {
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  }
  function renderClock() {
    $('#clock').textContent = fmt(state.clock.sec);
    $('#clockIcon').textContent = state.clock.on ? '⏸' : '▶';
  }
  function startClock() {
    if (state.clock.on || state.screen !== 'play') return;
    state.clock.on = true;
    state.clock.id = window.setInterval(() => { state.clock.sec += 1; renderClock(); }, 1000);
    renderClock();
  }
  function stopClock() {
    if (state.clock.id) window.clearInterval(state.clock.id);
    state.clock.id = null;
    state.clock.on = false;
    renderClock();
  }
  function resetClock() {
    stopClock();
    state.clock.sec = 0;
    renderClock();
  }

  /* ── rope ─────────────────────────────────────────────────── */
  function stepPx() {
    return Math.max(22, Math.min(64, Math.round(state.hh * 0.32)));
  }

  function applyRope(animate) {
    const world = $('#world');
    if (!animate) world.style.transition = 'none';
    world.style.setProperty('--pull', `${(state.red - state.blue) * stepPx()}px`);
    if (!animate) { void world.offsetWidth; world.style.transition = ''; }
  }

  function layout() {
    const board = $('#board');
    if (!board) return;
    const W = board.clientWidth;
    const H = board.clientHeight;
    if (!W || !H) return;
    const hh = Math.max(44, Math.min(H * 0.3, W / (W < 700 ? 5.4 : 6.4), 230));
    state.hh = hh;
    board.style.setProperty('--hh', `${hh.toFixed(1)}px`);
    board.style.setProperty('--winx', `${(WIN_AT * stepPx()).toFixed(1)}px`);
    applyRope(false);
  }

  function updateScores() {
    $('#badgeBlue').textContent = state.blue;
    $('#badgeRed').textContent = state.red;
  }

  /* ── award the pull ───────────────────────────────────────── */
  function pull(side) {
    if (state.screen !== 'play' || state.resolving) return;
    if (state.blue >= WIN_AT || state.red >= WIN_AT) return;
    state.resolving = true;

    const world = $('#world');
    const figBlue = $('#figBlue');
    const figRed = $('#figRed');

    if (side === 'blue' || side === 'red') {
      if (side === 'blue') state.blue += 1; else state.red += 1;
      applyRope(true);
      world.classList.remove('strain');
      void world.offsetWidth;
      world.classList.add('strain');
      const loser = side === 'blue' ? figRed : figBlue;
      const winner = side === 'blue' ? figBlue : figRed;
      loser.classList.remove('dragged');
      void loser.offsetWidth;
      loser.classList.add('dragged');
      winner.classList.add('lean');
      const badge = side === 'blue' ? $('#badgeBlue') : $('#badgeRed');
      badge.classList.remove('bump');
      void badge.offsetWidth;
      badge.classList.add('bump');
      sfx.pull();
      updateScores();
      showBanner(side === 'blue' ? 'BLUE TEAM PULLS' : 'RED TEAM PULLS', side);
    } else {
      sfx.draw();
      showBanner('NO PULL', 'draw');
      world.classList.remove('strain');
      void world.offsetWidth;
      world.classList.add('strain');
    }

    const done = state.blue >= WIN_AT || state.red >= WIN_AT;
    window.setTimeout(() => {
      state.resolving = false;
      figBlue.classList.remove('lean');
      figRed.classList.remove('lean');
      if (done) finish(state.blue >= WIN_AT ? 'blue' : 'red');
      else advanceTeams();
    }, done ? 950 : 1000);
  }

  function finish(side) {
    state.screen = 'over';
    stopClock();
    stopMusic();
    const winner = side === 'blue' ? $('#figBlue') : $('#figRed');
    const loser = side === 'blue' ? $('#figRed') : $('#figBlue');
    [winner, loser].forEach((fig) => fig.classList.remove('win', 'lose', 'dragged', 'lean'));
    winner.classList.add('win');
    loser.classList.add('lose');
    const title = $('#resultTitle');
    title.textContent = side === 'blue' ? 'Blue team' : 'Red team';
    title.className = `winner ${side}`;
    $('#resultWho').textContent = 'Winner!';
    $('#finalBlue').textContent = state.blue;
    $('#finalRed').textContent = state.red;
    $('#resultModal').hidden = false;
    sfx.win();
    confetti(side);
  }

  function confetti(side) {
    const wrap = document.createElement('div');
    wrap.className = 'confetti';
    const colors = side === 'blue'
      ? ['#0088cc', '#4fc3f7', '#006ba3', '#ffd54f', '#fff']
      : ['#e74c3c', '#ff8a80', '#c0392b', '#ffd54f', '#fff'];
    for (let i = 0; i < 56; i++) {
      const bit = document.createElement('i');
      bit.style.left = `${Math.random() * 100}%`;
      bit.style.background = colors[i % colors.length];
      bit.style.animationDuration = `${2 + Math.random() * 1.6}s`;
      bit.style.animationDelay = `${Math.random() * 0.6}s`;
      wrap.appendChild(bit);
    }
    document.body.appendChild(wrap);
    window.setTimeout(() => wrap.remove(), 4600);
  }

  /* ── screens ──────────────────────────────────────────────── */
  function setScreen(screen) {
    state.screen = screen;
    document.body.classList.toggle('menu', screen === 'menu');
  }

  function showMenu() {
    setScreen('menu');
    stopMusic();
    if (state.resolveTimer) { window.clearTimeout(state.resolveTimer); state.resolveTimer = null; }
    state.pending = null;
    state.resolving = false;
    stopClock();
    $('#resultModal').hidden = true;
  }

  function startGame(mode) {
    if (state.resolveTimer) { window.clearTimeout(state.resolveTimer); state.resolveTimer = null; }
    state.pending = null;
    state.resolving = false;
    state.mode = mode;
    state.blue = 0;
    state.red = 0;
    setScreen('play');
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        const req = document.documentElement.requestFullscreen();
        if (req && req.catch) req.catch(() => {});
      }
    } catch (e) { /* fullscreen not allowed here */ }
    $$('.team-figures').forEach((t) => t.classList.remove('win', 'lose', 'dragged', 'lean'));
    updateScores();
    $('#resultModal').hidden = true;
    resetClock();
    startClock();
    assignWords();
    loadTeams();
    layout();
    applyRope(false);
    startMusic();
  }

  /* ── teacher ──────────────────────────────────────────────── */
  function renderTeacher() {
    const words = bankWords();
    $('#wordTotal').textContent = String(words.length);
    $('#wordList').innerHTML = words.map((w) => `<div class="wordrow"><div><div>${esc(w.g)}</div><small>${esc(w.r)}</small></div><button type="button" data-word="${esc(w.g)}" title="Remove">✕</button></div>`).join('');
    $$('#wordList button').forEach((btn) => btn.addEventListener('click', () => removeWord(btn.dataset.word)));
  }

  function removeWord(word) {
    if (customWords.some((w) => norm(w.g) === norm(word))) {
      customWords = customWords.filter((w) => norm(w.g) !== norm(word));
      store.set(LS.words, customWords);
    } else {
      removedWords.add(word);
      store.set(LS.removed, Array.from(removedWords));
    }
    renderTeacher();
  }

  function addWord() {
    const err = $('#wordErr');
    const problem = D.validateWord($('#newWord').value);
    if (problem) { err.textContent = problem; return; }
    const word = norm($('#newWord').value);
    if (bankWords().some((w) => w.g === word)) { err.textContent = 'That word is already in the bank.'; return; }
    customWords.push({ g: word, r: $('#newRoman').value.trim() || word });
    store.set(LS.words, customWords);
    removedWords.delete(word);
    store.set(LS.removed, Array.from(removedWords));
    $('#newWord').value = '';
    $('#newRoman').value = '';
    err.textContent = `Added ${word}.`;
    err.style.color = '#2e7d32';
    window.setTimeout(() => { err.style.color = ''; err.textContent = ''; }, 2000);
    renderTeacher();
    if (state.screen === 'play') { assignWords(); loadTeams(); }
  }

  async function sha256(text) {
    if (!window.crypto || !window.crypto.subtle) return null;
    const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function unlock() {
    const err = $('#teacherErr');
    const hash = await sha256(SALT + $('#teacherPw').value);
    if (!hash) { err.textContent = 'Password check needs https.'; return; }
    if (hash !== ADMIN_HASH) { err.textContent = 'Wrong password.'; sfx.bad(); return; }
    err.textContent = '';
    $('#teacherPw').value = '';
    $('#teacherLock').hidden = true;
    $('#teacherTools').hidden = false;
    renderTeacher();
    sfx.good();
  }

  /* ── sounds on/off ────────────────────────────────────────── */
  function renderSound() {
    $('#btnSound').textContent = muted ? '🔇' : '🔊';
    $('#btnSound').title = muted ? 'Sound off' : 'Sound on';
  }

  function toggleFullscreen() {
    const el = document.documentElement;
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        (document.exitFullscreen || document.webkitExitFullscreen || function () {}).call(document);
        return;
      }
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!req) return;
      const result = req.call(el);
      if (result && result.catch) result.catch(() => {});
    } catch (e) { /* ignore */ }
  }

  /* ── wiring ───────────────────────────────────────────────── */
  function leave() {
    if (window.parent && window.parent !== window) {
      try { window.parent.postMessage({ type: 'GPA_EXIT_TUG' }, '*'); } catch (e) { /* ignore */ }
    } else {
      window.location.href = '/';
    }
  }

  function bind() {
    buildTeams();
    updateScores();
    renderClock();
    renderSound();
    layout();
    setScreen('menu');

    $$('[data-mode]').forEach((btn) => btn.addEventListener('click', () => { ctx(); startGame(btn.dataset.mode); }));

    $('#scoreBlue').addEventListener('click', () => { ctx(); manualPull('blue'); });
    $('#scoreRed').addEventListener('click', () => { ctx(); manualPull('red'); });
    $('#btnNone').addEventListener('click', () => { ctx(); manualPull('none'); });

    $('#btnClock').addEventListener('click', () => {
      if (state.screen !== 'play') return;
      if (state.clock.on) stopClock(); else startClock();
      sfx.tap();
    });

    $('#btnSound').addEventListener('click', () => {
      muted = !muted;
      store.set(LS.sound, muted);
      renderSound();
      if (muted) stopMusic();
      else { sfx.tap(); startMusic(); }
    });

    $('#btnFull').addEventListener('click', toggleFullscreen);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopMusic();
      else if (state.screen === 'play') startMusic();
    });

    $('#btnExit').addEventListener('click', leave);
    $('#btnMenu').addEventListener('click', showMenu);
    $('#btnLock').addEventListener('click', () => { $('#teacherModal').hidden = false; });
    $$('[data-close]').forEach((btn) => btn.addEventListener('click', () => { $('#' + btn.dataset.close).hidden = true; }));
    $$('.modal').forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal && modal.id === 'teacherModal') modal.hidden = true;
      });
    });

    $('#btnUnlock').addEventListener('click', unlock);
    $('#teacherPw').addEventListener('keydown', (e) => { if (e.key === 'Enter') unlock(); });
    $('#btnAddWord').addEventListener('click', addWord);
    $('#newRoman').addEventListener('keydown', (e) => { if (e.key === 'Enter') addWord(); });
    $('#btnResetBank').addEventListener('click', () => {
      removedWords = new Set();
      store.set(LS.removed, []);
      renderTeacher();
    });

    $('#btnAgain').addEventListener('click', () => startGame(state.mode));
    $('#btnChange').addEventListener('click', showMenu);

    window.addEventListener('resize', layout);
    if (window.ResizeObserver) new ResizeObserver(layout).observe($('#board'));
  }

  bind();
})();
