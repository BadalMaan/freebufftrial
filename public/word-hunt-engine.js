/* ══════════════════════════════════════════════════════════════
   ਸ਼ਬਦ ਖੋਜ · PUNJABI WORD HUNT — puzzle engine
   Pure logic, no DOM. A 12 × 8 rectangular grid is packed with
   Punjabi words split into akshar (a consonant keeps its vowel
   sign, so ਕਿਤਾਬ is ਕਿ · ਤਾ · ਬ). Every call to buildPuzzle()
   picks a new random set of words and a new random layout.
   ══════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const ROWS = 9;
  const COLS = 14;
  const DEFAULT_WORDS = 16;
  const HINTED_WORDS = 8;

  const ADDHAK = 'ੱ', NUKTA = '਼', VIRAMA = '੍', BINDI = 'ਂ', TIPPI = 'ੰ';
  const MATRAS = 'ਾਿੀੁੂੇੈੋੌ';

  /* ── Gurmukhi helpers ─────────────────────────────────────── */
  function normalizeWord(text) {
    return String(text == null ? '' : text)
      .normalize('NFC')
      .replace(/[\s\u200c\u200d]/g, '')
      .trim();
  }

  /** Split a word into akshar units; vowel signs stay on their consonant. */
  function splitAkshar(word) {
    const chars = Array.from(normalizeWord(word));
    const units = [];
    let cur = '';
    for (const ch of chars) {
      if (ch === ADDHAK) {
        cur += ch;
        continue;
      }
      if (ch === VIRAMA || ch === NUKTA || ch === BINDI || ch === TIPPI || MATRAS.includes(ch)) {
        cur += ch;
        continue;
      }
      if (!cur) { cur = ch; continue; }
      if (cur.endsWith(VIRAMA)) { cur += ch; continue; }
      units.push(cur);
      cur = ch;
    }
    if (cur) units.push(cur);
    return units;
  }

  /** Returns an error message for a teacher-added word, or null when usable. */
  function validateWord(text) {
    const word = normalizeWord(text);
    if (!word) return 'Enter a word.';
    if (!/^[\u0A00-\u0A7F]+$/.test(word)) return 'Use Gurmukhi letters only.';
    const units = splitAkshar(word);
    if (units.length < 3 || units.length > 5) return 'Use a word with 3 to 5 akshar.';
    return null;
  }

  /* ── The teacher's Punjabi word bank ───────────────────────── */
  const BASE_WORDS = [
    /* ਘਰ */
    'ਕਮਰਾ', 'ਗਮਲਾ', 'ਖਿੜਕੀ', 'ਦਰਵਾਜ਼ਾ', 'ਚਾਬੀ', 'ਥਾਲੀ', 'ਗਿਲਾਸ', 'ਬਾਲਟੀ', 'ਚਾਦਰ', 'ਤਕੀਆ',
    'ਅਲਮਾਰੀ', 'ਸ਼ੀਸ਼ੀ', 'ਪੱਖਾ', 'ਬਿਸਤਰਾ', 'ਚੂੜੀ', 'ਟੋਕਰੀ', 'ਥੈਲਾ', 'ਮੋਮਬੱਤੀ',
    /* ਖਾਣਾ */
    'ਰੋਟੀ', 'ਪਨੀਰ', 'ਖੀਰ', 'ਹਲਵਾ', 'ਚਾਹ', 'ਦੁੱਧ', 'ਮੱਖਣ', 'ਕੇਲਾ', 'ਸੇਬ', 'ਅਨਾਰ',
    'ਬਦਾਮ', 'ਪਿਆਜ਼', 'ਮਿਰਚ', 'ਗਾਜਰ', 'ਟਮਾਟਰ', 'ਖੀਰਾ', 'ਆਲੂ', 'ਭਿੰਡੀ', 'ਸੰਤਰਾ', 'ਅੰਗੂਰ',
    'ਤਰਬੂਜ਼', 'ਪਿਸਤਾ', 'ਲੱਡੂ', 'ਜਲੇਬੀ', 'ਕੜਾਹ', 'ਛੋਲੇ', 'ਪੁਲਾਵ', 'ਦਹੀਂ',
    /* ਜਾਨਵਰ */
    'ਘੋੜਾ', 'ਬਕਰੀ', 'ਮੁਰਗਾ', 'ਮੁਰਗੀ', 'ਹਿਰਨ', 'ਸ਼ੇਰ', 'ਹਾਥੀ', 'ਬੰਦਰ', 'ਚੂਹਾ', 'ਸੱਪ',
    'ਮੱਛੀ', 'ਤੋਤਾ', 'ਕਬੂਤਰ', 'ਚਿੜੀ', 'ਮੋਰ', 'ਕੁੱਤਾ', 'ਬਿੱਲੀ', 'ਗਾਂ', 'ਮੱਝ', 'ਊਠ',
    'ਬਘਿਆੜ', 'ਲੂਮੜੀ', 'ਖਰਗੋਸ਼', 'ਜਿਰਾਫ', 'ਕਿਰਲੀ', 'ਤਿਤਲੀ', 'ਬੁਲਬੁਲ',
    /* ਕੁਦਰਤ */
    'ਸੂਰਜ', 'ਚੰਨ', 'ਤਾਰਾ', 'ਬਾਦਲ', 'ਬਾਰਿਸ਼', 'ਹਵਾ', 'ਧੂਪ', 'ਰੁੱਖ', 'ਫੁੱਲ', 'ਪੱਤਾ',
    'ਘਾਹ', 'ਨਦੀ', 'ਪਹਾੜ', 'ਸਮੁੰਦਰ', 'ਜੰਗਲ', 'ਖੇਤ', 'ਬੂਟਾ', 'ਝਰਨਾ', 'ਤੂਫਾਨ', 'ਸਾਗਰ',
    'ਮੀਂਹ', 'ਧਰਤੀ', 'ਅਕਾਸ਼',
    /* ਸਕੂਲ */
    'ਕਿਤਾਬ', 'ਕਲਮ', 'ਪੈਨਸਿਲ', 'ਬਸਤਾ', 'ਸਕੂਲ', 'ਟੇਬਲ', 'ਕੁਰਸੀ', 'ਅਧਿਆਪਕ', 'ਘੰਟੀ', 'ਕਾਪੀ',
    'ਚਿੱਤਰ', 'ਖੇਡ', 'ਕਲਾਸ', 'ਬੋਰਡ', 'ਪਾਠਸ਼ਾਲਾ',
    /* ਸ਼ਰੀਰ */
    'ਅੱਖ', 'ਕੰਨ', 'ਨੱਕ', 'ਹੱਥ', 'ਪੈਰ', 'ਮੂੰਹ', 'ਦੰਦ', 'ਜੀਭ', 'ਸਿਰ', 'ਦਿਲ', 'ਵਾਲ',
    /* ਰਿਸ਼ਤੇ */
    'ਮਾਂ', 'ਪਿਤਾ', 'ਭੈਣ', 'ਭਰਾ', 'ਦਾਦੀ', 'ਦਾਦਾ', 'ਨਾਨੀ', 'ਨਾਨਾ', 'ਮਾਮਾ', 'ਮਾਮੀ',
    'ਚਾਚਾ', 'ਚਾਚੀ', 'ਬੇਟਾ', 'ਬੇਟੀ', 'ਦੋਸਤ', 'ਪਰਿਵਾਰ', 'ਗੁਰੂ', 'ਉਸਤਾਦ',
    /* ਰੰਗ */
    'ਲਾਲ', 'ਨੀਲਾ', 'ਹਰਾ', 'ਪੀਲਾ', 'ਕਾਲਾ', 'ਚਿੱਟਾ', 'ਗੁਲਾਬੀ', 'ਭੂਰਾ', 'ਸੰਤਰੀ',
    /* ਸ਼ਹਿਰ */
    'ਗੱਡੀ', 'ਬੱਸ', 'ਰੇਲ', 'ਟਰੱਕ', 'ਸਾਈਕਲ', 'ਰਿਕਸ਼ਾ', 'ਟੈਕਸੀ', 'ਜਹਾਜ਼', 'ਸੜਕ', 'ਬਜ਼ਾਰ',
    'ਦੁਕਾਨ', 'ਹਸਪਤਾਲ', 'ਮੰਦਰ', 'ਗੁਰਦੁਆਰਾ', 'ਪੁਲਿਸ', 'ਅਖਬਾਰ',
    /* ਸਮਾਂ */
    'ਸਵੇਰ', 'ਦੁਪਹਿਰ', 'ਸ਼ਾਮ', 'ਰਾਤ', 'ਹਫਤਾ', 'ਮਹੀਨਾ', 'ਸਾਲ', 'ਘੜੀ',
    /* ਖੇਡ */
    'ਗੇਂਦ', 'ਬੱਲਾ', 'ਦੌੜ', 'ਛਾਲ', 'ਤੈਰਨਾ', 'ਜਿੱਤ', 'ਹਾਰ', 'ਸੀਟੀ', 'ਖਿਡਾਰੀ'
  ];

  /* Filler akshar for the cells no word uses. */
  const FILLERS = [
    'ਕ', 'ਖ', 'ਗ', 'ਘ', 'ਚ', 'ਛ', 'ਜ', 'ਝ', 'ਟ', 'ਠ', 'ਡ', 'ਢ', 'ਤ', 'ਥ', 'ਦ', 'ਧ',
    'ਨ', 'ਪ', 'ਫ', 'ਬ', 'ਭ', 'ਮ', 'ਯ', 'ਰ', 'ਲ', 'ਵ', 'ਸ', 'ਹ', 'ਅ', 'ਆ', 'ਇ', 'ਈ',
    'ਉ', 'ਏ', 'ਓ', 'ਕਾ', 'ਕਿ', 'ਕੀ', 'ਕੁ', 'ਕੇ', 'ਕੋ', 'ਰਾ', 'ਰੀ', 'ਰੇ', 'ਰੋ', 'ਲਾ',
    'ਲੀ', 'ਲੇ', 'ਲੋ', 'ਮਾ', 'ਮੀ', 'ਮੇ', 'ਮੋ', 'ਨਾ', 'ਨੀ', 'ਨੇ', 'ਸਾ', 'ਸੀ', 'ਸੇ', 'ਸੋ',
    'ਤਾ', 'ਤੀ', 'ਤੇ', 'ਤੋ', 'ਪਾ', 'ਪੀ', 'ਪੇ', 'ਬਾ', 'ਬੀ', 'ਬੇ', 'ਹਾ', 'ਹੀ', 'ਹੇ', 'ਜਾ',
    'ਜੀ', 'ਜੇ', 'ਗਾ', 'ਗੀ', 'ਗੇ', 'ਦਾ', 'ਦੀ', 'ਦੇ', 'ਵਾ', 'ਵੀ', 'ਵੇ', 'ਚਾ', 'ਚੀ', 'ਚੇ',
    'ਟਾ', 'ਟੀ', 'ਟੇ', 'ਡਾ', 'ਡੀ', 'ਡੇ', 'ਖਾ', 'ਖੀ', 'ਖੇ', 'ਭਾ', 'ਭੀ', 'ਭੇ', 'ਧਾ', 'ਧੀ',
    'ਧੇ', 'ਘਾ', 'ਘੀ', 'ਝਾ', 'ਝੀ', 'ਠਾ', 'ਠੀ', 'ਥਾ', 'ਥੀ', 'ਫਾ', 'ਫੀ', 'ਛਾ', 'ਛੀ'
  ];

  const DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1]];

  function shuffle(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }

  function emptyGrid() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  }

  /** Try to place units somewhere legal; returns { row, col, dr, dc, path }. */
  function placeUnits(grid, units) {
    const spots = [];
    for (const dir of DIRS) {
      const dr = dir[0], dc = dir[1];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const endR = r + dr * (units.length - 1);
          const endC = c + dc * (units.length - 1);
          if (endR < 0 || endR >= ROWS || endC < 0 || endC >= COLS) continue;
          let fits = true;
          for (let i = 0; i < units.length; i++) {
            const cell = grid[r + dr * i][c + dc * i];
            if (cell !== null && cell !== units[i]) { fits = false; break; }
          }
          if (fits) spots.push({ row: r, col: c, dr: dr, dc: dc });
        }
      }
    }
    if (!spots.length) return null;
    const spot = spots[Math.floor(Math.random() * spots.length)];
    const path = [];
    for (let i = 0; i < units.length; i++) {
      const r = spot.row + spot.dr * i;
      const c = spot.col + spot.dc * i;
      grid[r][c] = units[i];
      path.push([r, c]);
    }
    spot.path = path;
    return spot;
  }

  function fillGrid(grid) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (grid[r][c] === null) {
          grid[r][c] = FILLERS[Math.floor(Math.random() * FILLERS.length)];
        }
      }
    }
  }

  /** How many times does this exact word run appear on the finished grid? */
  function countRuns(grid, units) {
    const target = units.join('');
    let total = 0;
    for (const dir of DIRS) {
      const dr = dir[0], dc = dir[1];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const endR = r + dr * (units.length - 1);
          const endC = c + dc * (units.length - 1);
          if (endR < 0 || endR >= ROWS || endC < 0 || endC >= COLS) continue;
          let text = '';
          for (let i = 0; i < units.length; i++) text += grid[r + dr * i][c + dc * i];
          if (text === target) total += 1;
        }
      }
    }
    return total;
  }

  /**
   * Build one fresh puzzle.
   * @param {string[]} sourceWords
   * @param {number} target how many words to place (default 8)
   */
  function buildPuzzle(sourceWords, target) {
    const wanted = Math.max(8, Math.min(20, target || DEFAULT_WORDS));
    const seen = new Set();
    const pool = [];
    for (const raw of sourceWords || []) {
      const word = normalizeWord(raw);
      if (!word || seen.has(word)) continue;
      const units = splitAkshar(word);
      if (units.length < 3 || units.length > 5) continue;
      seen.add(word);
      pool.push(word);
    }
    if (pool.length < 6) return null;

    for (let goal = Math.min(wanted, pool.length); goal >= 10; goal--) {
      for (let attempt = 0; attempt < 110; attempt++) {
        const grid = emptyGrid();
        const words = [];
        for (const word of shuffle(pool)) {
          if (words.length >= goal) break;
          const units = splitAkshar(word);
          const spot = placeUnits(grid, units);
          if (spot) {
            words.push({
              word: word,
              units: units,
              row: spot.row,
              col: spot.col,
              dr: spot.dr,
              dc: spot.dc,
              path: spot.path,
              found: false,
              by: '',
              byColor: ''
            });
          }
        }
        if (words.length < goal) continue;
        fillGrid(grid);
        /* The same word must not appear twice, or the teacher's pick is ambiguous. */
        let clean = true;
        for (const item of words) {
          if (countRuns(grid, item.units) !== 1) { clean = false; break; }
        }
        if (!clean) continue;
        /* Eight words are listed as hints; the rest stay secret until found. */
        const hinted = shuffle(words.map((_, i) => i)).slice(0, Math.min(HINTED_WORDS, words.length));
        const hintSet = new Set(hinted);
        words.forEach((item, i) => { item.hinted = hintSet.has(i); });
        return { grid: grid, words: words, rows: ROWS, cols: COLS, goal: goal };
      }
    }
    return null;
  }

  root.WHEngine = {
    ROWS: ROWS,
    COLS: COLS,
    DEFAULT_WORDS: DEFAULT_WORDS,
    HINTED_WORDS: HINTED_WORDS,
    BASE_WORDS: BASE_WORDS,
    splitAkshar: splitAkshar,
    normalizeWord: normalizeWord,
    validateWord: validateWord,
    buildPuzzle: buildPuzzle
  };
})(typeof window !== 'undefined' ? window : globalThis);
