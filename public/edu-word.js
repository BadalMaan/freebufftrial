/* Say-the-word popup for the education copies of the race games.
   window.eduAsk({ name, color }) shows one Punjabi word; the teacher taps
   ✓ Right or ✗ Wrong and the promise answers true or false.
   The words come from a shuffled deck so none repeats until all are used. */
(() => {
  'use strict';
  const WORDS = [
    ['ਘਰ', 'ghar', '🏠'], ['ਕਮਲ', 'kamal', '🪷'], ['ਪਾਣੀ', 'paani', '💧'], ['ਰੋਟੀ', 'roti', '🫓'], ['ਦੁੱਧ', 'duddh', '🥛'],
    ['ਸੇਬ', 'seb', '🍎'], ['ਕੇਲਾ', 'kela', '🍌'], ['ਅੰਬ', 'amb', '🥭'], ['ਬਿੱਲੀ', 'billi', '🐱'], ['ਕੁੱਤਾ', 'kutta', '🐶'],
    ['ਗਾਂ', 'gaan', '🐄'], ['ਘੋੜਾ', 'ghora', '🐴'], ['ਹਾਥੀ', 'haathi', '🐘'], ['ਸ਼ੇਰ', 'sher', '🦁'], ['ਬਾਂਦਰ', 'baandar', '🐒'],
    ['ਮੱਛੀ', 'machhi', '🐟'], ['ਚਿੜੀ', 'chiri', '🐦'], ['ਤੋਤਾ', 'tota', '🦜'], ['ਮੋਰ', 'mor', '🦚'], ['ਸੂਰਜ', 'sooraj', '☀️'],
    ['ਚੰਨ', 'chann', '🌙'], ['ਤਾਰਾ', 'taara', '⭐'], ['ਫੁੱਲ', 'phull', '🌸'], ['ਰੁੱਖ', 'rukkh', '🌳'], ['ਪੱਤਾ', 'patta', '🍃'],
    ['ਕਿਤਾਬ', 'kitaab', '📖'], ['ਕਲਮ', 'kalam', '🖊️'], ['ਬਸਤਾ', 'basta', '🎒'], ['ਸਕੂਲ', 'school', '🏫'], ['ਮੇਜ਼', 'mez', '🪑'],
    ['ਕੁਰਸੀ', 'kursi', '🪑'], ['ਬੱਸ', 'bass', '🚌'], ['ਕਾਰ', 'kaar', '🚗'], ['ਰੇਲ', 'rel', '🚆'], ['ਜਹਾਜ਼', 'jahaaz', '✈️'],
    ['ਮਾਤਾ', 'maata', '👩'], ['ਪਿਤਾ', 'pita', '👨'], ['ਭੈਣ', 'bhain', '👧'], ['ਭਰਾ', 'bhra', '👦'], ['ਦਾਦੀ', 'daadi', '👵'],
    ['ਅੱਖ', 'akkh', '👁️'], ['ਕੰਨ', 'kann', '👂'], ['ਨੱਕ', 'nakk', '👃'], ['ਹੱਥ', 'hatth', '✋'], ['ਪੈਰ', 'pair', '🦶'],
    ['ਲਾਲ', 'laal', '🔴'], ['ਹਰਾ', 'hara', '🟢'], ['ਪੀਲਾ', 'peela', '🟡'], ['ਨੀਲਾ', 'neela', '🔵'], ['ਗਾਜਰ', 'gaajar', '🥕'],
    ['ਅਨਾਰ', 'anaar', '🍎'], ['ਪਨੀਰ', 'paneer', '🧀'], ['ਮਿਰਚ', 'mirch', '🌶️'], ['ਕਿਸਾਨ', 'kisaan', '👨‍🌾'], ['ਬੱਦਲ', 'baddal', '☁️'],
    ['ਮੀਂਹ', 'meenh', '🌧️'], ['ਅੱਗ', 'agg', '🔥'], ['ਤਿਤਲੀ', 'titli', '🦋'], ['ਊਠ', 'ooth', '🐫'], ['ਖ਼ਰਗੋਸ਼', 'khargosh', '🐰'],
    ['ਗੇਂਦ', 'gend', '⚽'], ['ਘੜੀ', 'ghari', '⏰'], ['ਦਰਵਾਜ਼ਾ', 'darvaaza', '🚪'], ['ਚਾਬੀ', 'chaabi', '🔑'], ['ਟੋਪੀ', 'topi', '🧢'],
    ['ਜੁੱਤੀ', 'jutti', '👞'], ['ਦੰਦ', 'dand', '🦷'], ['ਬਰਫ਼', 'baraf', '❄️'], ['ਛਤਰੀ', 'chhatri', '☂️'], ['ਕਿਸ਼ਤੀ', 'kishti', '⛵'],
  ];
  const KEY = 'gp-edu-words-v1';
  let words = WORDS;
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v) && v.length) words = v; } catch (e) { /* default list */ }
  const saveWords = () => { try { localStorage.setItem(KEY, JSON.stringify(words)); } catch (e) { /* private mode */ } };
  let deck = [];
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const next = () => { if (!deck.length) deck = shuffle(words.slice()); return deck.pop(); };

  const css = `
  #eduW{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;padding:16px;background:rgba(30,20,70,.38);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);opacity:0;transition:opacity .2s;font-family:"Baloo 2","Segoe UI",system-ui,sans-serif}
  #eduW.on{opacity:1}
  #eduW .card{position:relative;width:min(460px,94vw);padding:22px 22px 20px;border-radius:34px;text-align:center;background:linear-gradient(170deg,#fff 0%,#fff8e6 100%);
    box-shadow:0 0 0 6px #fff,0 0 0 11px var(--c),0 40px 80px -24px rgba(30,20,70,.7);transform:scale(.6) rotate(-4deg);transition:transform .45s cubic-bezier(.3,1.6,.5,1)}
  #eduW.on .card{transform:none}
  #eduW .who{display:inline-flex;align-items:center;gap:8px;padding:6px 18px 3px;border-radius:99px;background:var(--c);color:#fff;font-weight:800;font-size:18px;text-shadow:0 2px 0 rgba(0,0,0,.18);box-shadow:0 8px 18px -8px var(--c)}
  #eduW .ask{margin-top:10px;font-weight:800;font-size:17px;color:#6b6290;letter-spacing:.02em}
  #eduW .ask b{font-family:"Baloo Paaji 2","Baloo 2",sans-serif;color:#4c1d95}
  #eduW .em{font-size:clamp(46px,9vh,72px);line-height:1.15;margin-top:12px;filter:drop-shadow(0 6px 8px rgba(0,0,0,.18));animation:eduBob 1.6s ease-in-out infinite}
  @keyframes eduBob{50%{transform:translateY(-6px) rotate(3deg)}}
  #eduW .word{font-family:"Baloo Paaji 2","Baloo 2",sans-serif;font-weight:800;font-size:clamp(64px,15vh,124px);line-height:1.1;padding-top:.06em;color:#3b0f8a;
    text-shadow:0 4px 0 #ffd84d,0 8px 18px rgba(76,29,149,.25)}
  #eduW .hint{display:inline-block;margin-top:2px;padding:2px 14px 0;border-radius:99px;font-weight:800;font-size:18px;color:#7c6aa8;background:#f1ecff;cursor:pointer}
  #eduW .hint.hid span{filter:blur(6px)}
  #eduW .btns{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px}
  #eduW button{border:0;cursor:pointer;font-family:inherit;font-weight:800;font-size:24px;color:#fff;padding:14px 10px 10px;border-radius:22px;transition:transform .12s}
  #eduW button:active{transform:translateY(4px)}
  #eduW .ok{background:linear-gradient(160deg,#4ade80,#16a34a);box-shadow:0 6px 0 #15803d,0 18px 26px -12px rgba(22,163,74,.8)}
  #eduW .no{background:linear-gradient(160deg,#fb7185,#e11d48);box-shadow:0 6px 0 #be123c,0 18px 26px -12px rgba(225,29,72,.8)}
  #eduW .res{position:absolute;inset:0;display:grid;place-items:center;border-radius:34px;font-weight:800;font-size:clamp(34px,7vh,54px);color:#fff;opacity:0;transform:scale(.7);transition:all .3s cubic-bezier(.3,1.6,.5,1);pointer-events:none}
  #eduW .res.good{background:linear-gradient(160deg,#4ade80ee,#16a34aee);opacity:1;transform:none}
  #eduW .res.bad{background:linear-gradient(160deg,#fb7185ee,#e11d48ee);opacity:1;transform:none}
  #eduT{position:fixed;left:14px;bottom:14px;z-index:8000;border:0;cursor:pointer;padding:9px 16px 6px;border-radius:16px;font:800 16px "Baloo 2",sans-serif;color:#4c1d95;background:#fff;box-shadow:0 0 0 2px #e4dcff,0 10px 22px -10px rgba(76,29,149,.6)}
  #eduE{position:fixed;inset:0;z-index:9200;display:flex;padding:14px;overflow:auto;background:rgba(30,20,70,.4);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font-family:"Baloo 2","Segoe UI",system-ui,sans-serif}
  #eduE .sh{margin:auto;width:min(860px,100%);padding:20px;border-radius:30px;background:#fff;box-shadow:0 40px 80px -24px rgba(30,20,70,.7)}
  #eduE h2{margin:0 0 2px;font-size:28px;font-weight:800;color:#3b2a7a}
  #eduE .in{margin:0 0 10px;font-weight:700;color:#7a7499}
  #eduE .ls{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;max-height:52vh;overflow:auto;padding:3px}
  #eduE .r{display:flex;align-items:center;gap:6px;padding:5px;border-radius:14px;background:#faf9ff;box-shadow:inset 0 0 0 2px #ebe8ff}
  #eduE .r:focus-within{box-shadow:inset 0 0 0 2px #8b7cf6}
  #eduE input{min-width:0;border:0;outline:none;background:none;font:800 16px "Baloo 2",sans-serif;color:#1e2447}
  #eduE .r .e{width:34px;text-align:center;font-size:20px}
  #eduE .r .w{flex:1.3;font-family:"Baloo Paaji 2","Baloo 2",sans-serif;font-size:21px}
  #eduE .r .s{flex:1;color:#7a7499}
  #eduE .r button{flex:none;width:30px;height:30px;border:0;border-radius:9px;background:none;color:#e11d48;font-weight:800;font-size:16px;cursor:pointer}
  #eduE .r button:hover{background:#ffe4ea}
  #eduE .ad{display:flex;gap:8px;margin:12px 0;flex-wrap:wrap}
  #eduE .ad input{height:48px;padding:0 12px;border-radius:14px;border:2.5px solid #e4e1fb;background:#fff}
  #eduE .ad .w{flex:2;min-width:140px;font-family:"Baloo Paaji 2","Baloo 2",sans-serif;font-size:22px}
  #eduE .ad .s{flex:1.4;min-width:110px}
  #eduE .ad .e{width:64px;text-align:center;font-size:22px}
  #eduE .bb{border:0;cursor:pointer;font:800 18px "Baloo 2",sans-serif;padding:10px 18px 7px;border-radius:16px}
  #eduE .go{color:#fff;background:linear-gradient(150deg,#a78bfa,#6d28d9);box-shadow:0 5px 0 #4c1d95}
  #eduE .gh{background:#f1effc;color:#4c3d91}
  #eduE .ft{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}
  @media (max-height:520px){#eduW .card{padding:12px 16px}#eduW .em{font-size:38px}#eduW .word{font-size:64px}#eduW .btns{margin-top:10px}#eduW button{padding:9px 8px 6px;font-size:20px}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  if (!document.querySelector('link[href*="Baloo+Paaji"]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Baloo+Paaji+2:wght@700;800&display=swap';
    document.head.appendChild(l);
  }

  /* ── teacher words: add, edit and delete (behind the teacher password) ── */
  function editor() {
    const el = document.createElement('div'); el.id = 'eduE';
    el.innerHTML = `<div class="sh"><h2>🧑‍🏫 Teacher words</h2><p class="in"></p><div class="ls"></div>
      <div class="ad"><input class="w" placeholder="ਨਵਾਂ ਸ਼ਬਦ · new word" maxlength="20"><input class="s" placeholder="sound (e.g. ghar)" maxlength="24"><input class="e" placeholder="🙂" maxlength="8"><button class="bb go ab">+ Add</button></div>
      <div class="ft"><button class="bb gh rs">↺ Default list</button><button class="bb go dn">✓ Done</button></div></div>`;
    document.body.appendChild(el);
    el.addEventListener('keydown', (e) => e.stopPropagation());
    const ls = el.querySelector('.ls');
    const draw = () => {
      el.querySelector('.in').textContent = `${words.length} words · one pops up on every turn`;
      ls.innerHTML = '';
      words.forEach((wd, i) => {
        const r = document.createElement('div'); r.className = 'r';
        r.innerHTML = '<input class="e" maxlength="8"><input class="w" maxlength="20"><input class="s" maxlength="24"><button title="Delete">✕</button>';
        const [e, w, so] = r.querySelectorAll('input');
        e.value = wd[2] || ''; w.value = wd[0]; so.value = wd[1] || '';
        const upd = () => { const v = w.value.trim(); if (!v) return; words[i] = [v, so.value.trim(), e.value.trim()]; saveWords(); deck = []; };
        [e, w, so].forEach((x) => { x.onchange = upd; });
        r.querySelector('button').onclick = () => { if (words.length <= 1) return; words.splice(i, 1); saveWords(); deck = []; draw(); };
        ls.appendChild(r);
      });
    };
    const [aw, as, ae] = el.querySelectorAll('.ad input');
    const add = () => {
      const v = aw.value.trim(); if (!v) { aw.focus(); return; }
      if (words.some((x) => x[0] === v)) { aw.select(); return; }
      words = words.concat([[v, as.value.trim(), ae.value.trim()]]); saveWords(); deck = [];
      aw.value = as.value = ae.value = ''; draw(); ls.scrollTop = ls.scrollHeight; aw.focus();
    };
    el.querySelector('.ab').onclick = add;
    [aw, as, ae].forEach((x) => x.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); }));
    el.querySelector('.rs').onclick = () => { if (confirm('Go back to the default word list?')) { words = WORDS.slice(); saveWords(); deck = []; draw(); } };
    el.querySelector('.dn').onclick = () => el.remove();
    draw();
  }
  // the 🔒 Teacher words button shows on the start screen only
  const tb = document.createElement('button'); tb.id = 'eduT'; tb.textContent = '🔒 Teacher words'; tb.hidden = true;
  tb.onclick = async () => { if (window.teacherUnlock && !(await window.teacherUnlock())) return; editor(); };
  const onSetup = () => { const s = document.getElementById('setup'); tb.hidden = !s || s.hidden || getComputedStyle(s).display === 'none'; };
  addEventListener('DOMContentLoaded', () => { document.body.appendChild(tb); onSetup(); setInterval(onSetup, 400); });
  window.__eduWords = () => words;

  let open = null;
  function tone(ok) {
    try {
      const a = window.__eduAC || (window.__eduAC = new (window.AudioContext || window.webkitAudioContext)());
      (ok ? [523, 659, 784, 1047] : [330, 247]).forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * 0.09;
        o.type = ok ? 'triangle' : 'sawtooth'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ok ? 0.13 : 0.07, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.3);
      });
    } catch (e) { /* no sound */ }
  }
  window.eduCancel = () => { if (open) { open.el.remove(); const r = open.res; open = null; r(false); } };
  window.eduAsk = ({ name = 'Player', color = '#7c3aed' } = {}) => new Promise((res) => {
    window.eduCancel();
    const [w, roman, em] = next();
    const el = document.createElement('div'); el.id = 'eduW';
    el.innerHTML = `<div class="card" style="--c:${color}"><span class="who"></span><div class="ask">Say this word · <b>ਇਹ ਸ਼ਬਦ ਬੋਲੋ</b></div>
      <div class="em"></div><div class="word"></div><span class="hint hid" title="Show the sound"><span></span></span>
      <div class="btns"><button class="no">✗ Wrong</button><button class="ok">✓ Right</button></div><div class="res"></div></div>`;
    el.querySelector('.who').textContent = '🎤 ' + name;
    el.querySelector('.em').textContent = em || '🗣️';
    el.querySelector('.word').textContent = w;
    el.querySelector('.hint span').textContent = roman || '·';
    if (!roman) el.querySelector('.hint').style.display = 'none';
    el.querySelector('.hint').onclick = (e) => e.currentTarget.classList.toggle('hid');
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    open = { el, res };
    const done = (ok) => {
      if (!open || open.el !== el) return;
      open = null; tone(ok);
      const r = el.querySelector('.res'); r.className = 'res ' + (ok ? 'good' : 'bad');
      r.textContent = ok ? '🎉 Shabaash! Go!' : '😕 Turn skipped';
      setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 220); res(ok); }, 900);
    };
    el.querySelector('.ok').onclick = () => done(true);
    el.querySelector('.no').onclick = () => done(false);
  });
})();
