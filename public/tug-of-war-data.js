/* ══════════════════════════════════════════════════════════════
   ਰੱਸਾ ਕਸ਼ੀ · TUG OF WAR — word data
   Nine matra groups, 18 words each, every word with its Roman
   spelling. Pure data + akshar helpers, no DOM.
   ══════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const ADDHAK = 'ੱ', NUKTA = '਼', VIRAMA = '੍', BINDI = 'ਂ', TIPPI = 'ੰ';
  const MATRAS = 'ਾਿੀੁੂੇੈੋੌ';

  function normalizeWord(text) {
    return String(text == null ? '' : text)
      .normalize('NFC')
      .replace(/[\s\u200c\u200d]/g, '')
      .trim();
  }

  /** Split a word into akshar units; a vowel sign stays with its consonant. */
  function splitAkshar(word) {
    const chars = Array.from(normalizeWord(word));
    const units = [];
    let cur = '';
    for (const ch of chars) {
      if (ch === ADDHAK) { cur += ch; continue; }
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

  /** Teacher-added word check. Returns an error message or null. */
  function validateWord(text) {
    const word = normalizeWord(text);
    if (!word) return 'Enter a word.';
    if (!/^[\u0A00-\u0A7F]+$/.test(word)) return 'Use Gurmukhi letters only.';
    const units = splitAkshar(word);
    if (units.length < 2) return 'Use a word with at least 2 akshar.';
    if (units.length > 5) return 'Use a word with at most 5 akshar.';
    return null;
  }

  /* ── the nine matra groups ─────────────────────────────────── */
  const GROUPS = [
    { name: 'ਮੁਕਤਾ', words: [
      ['ਗਾਜਰ', 'gaajar'], ['ਚਾਦਰ', 'chaadar'], ['ਸਾਬਣ', 'saaban'],
      ['ਦਾਤਣ', 'daatan'], ['ਅਨਾਰ', 'anaar'], ['ਬਸਤਾ', 'basta'],
      ['ਚਰਖਾ', 'charkha'], ['ਡਾਕਟਰ', 'daaktar'], ['ਸਰਦਾਰ', 'sardaar'],
      ['ਅਰਦਾਸ', 'ardaas'], ['ਦਸਤਾਰ', 'dastaar'], ['ਬਹਾਦਰ', 'bahaadar'],
      ['ਮਕਾਨ', 'makaan'], ['ਬਾਜਰਾ', 'baajra'], ['ਕਮਰਾ', 'kamra'],
      ['ਅਖਬਾਰ', 'akhbaar'], ['ਦਰਵਾਜਾ', 'darwaaja'], ['ਨਵਾਬ', 'nawaab']
    ] },
    { name: 'ਸਿਹਾਰੀ', words: [
      ['ਕਿਰਨ', 'kiran'], ['ਮਿਰਚ', 'mirch'], ['ਕਿਤਾਬ', 'kitaab'],
      ['ਕਿਸਾਨ', 'kisaan'], ['ਸਿਤਾਰ', 'sitaar'], ['ਵਿਚਾਰ', 'vichaar'],
      ['ਸਿਰਕਾ', 'sirka'], ['ਕਿਰਪਾ', 'kirpa'], ['ਮਿਲਾਪ', 'milaap'],
      ['ਸਿਮਰਨ', 'simran'], ['ਵਿਦਿਆ', 'vidia'], ['ਗਿਣਤੀ', 'ginti'],
      ['ਸਿਖਰ', 'sikhar'], ['ਵਿਕਾਸ', 'vikaas'], ['ਨਿਵਾਸ', 'nivaas'],
      ['ਵਿਸ਼ਾਲ', 'vishaal'], ['ਵਿਦੇਸ਼', 'videsh'], ['ਨਿਪਟਾਰਾ', 'nipTaara']
    ] },
    { name: 'ਬਿਹਾਰੀ', words: [
      ['ਸਰੀਰ', 'sareer'], ['ਲਕੀਰ', 'lakeer'], ['ਪਨੀਰ', 'paneer'],
      ['ਕੀਮਤ', 'keemat'], ['ਤਰੀਕ', 'tareek'], ['ਦੀਵਾਰ', 'deewaar'],
      ['ਜੀਵਨ', 'jeevan'], ['ਵੀਰਤਾ', 'veerta'], ['ਨੀਰਜ', 'neeraj'],
      ['ਸਮੀਰ', 'sameer'], ['ਅਮੀਰ', 'ameer'], ['ਕਰੀਬ', 'kareeb'],
      ['ਗਰੀਬ', 'gareeb'], ['ਖਰੀਦ', 'khareed'], ['ਸੀਮਤ', 'seemat'],
      ['ਬਗੀਚੀ', 'bageechi'], ['ਪੀੜਤ', 'peeRat'], ['ਸ਼ਰੀਰ', 'shareer']
    ] },
    { name: 'ਔਂਕੜ', words: [
      ['ਕੁਦਰਤ', 'kudrat'], ['ਸੁਮਨ', 'suman'], ['ਸੁਗਮ', 'sugam'],
      ['ਕੁਲਚਾ', 'kulcha'], ['ਪੁਸਤਕ', 'pustak'], ['ਪੁਤਲਾ', 'putla'],
      ['ਮੁਕਟ', 'mukaT'], ['ਗੁਲਾਬ', 'gulaab'], ['ਕੁਹਾੜਾ', 'kuhaaRa'],
      ['ਕੁਲਦੀਪ', 'kuldeep'], ['ਮੁਕਾਬਲਾ', 'mukaabla'], ['ਗੁਰਮਤ', 'gurmat'],
      ['ਪੁਰਾਣਾ', 'puraaNa'], ['ਮੁਸਾਫਰ', 'musaafar'], ['ਦੁਕਾਨ', 'dukaan'],
      ['ਦੁਪਹਿਰ', 'dupahar'], ['ਗੁਲਦਾਨ', 'guldaan'], ['ਮੁਲਾਕਾਤ', 'mulaakaat']
    ] },
    { name: 'ਦੁਲੈਂਕੜ', words: [
      ['ਸੂਰਜ', 'sooraj'], ['ਸੂਰਮਾ', 'soorma'], ['ਸੂਚਨਾ', 'soochna'],
      ['ਸੂਝਵਾਨ', 'soojhvaan'], ['ਧੂਮਕੇਤੂ', 'dhoomketu'], ['ਭੂਚਾਲ', 'bhoochaal'],
      ['ਭੂਗੋਲ', 'bhoogol'], ['ਭੂਮਿਕਾ', 'bhoomika'], ['ਪੂਰਨ', 'pooran'],
      ['ਸੂਬੇਦਾਰ', 'soobedaar'], ['ਮੂਲਧਨ', 'mooldhan'], ['ਰੂਪਕ', 'roopak'],
      ['ਰੂਪਾਲੀ', 'roopaali'], ['ਝੂਲਣਾ', 'jhoolNa'], ['ਪੂਜਾਰੀ', 'poojaari'],
      ['ਸੂਚਕ', 'soochak'], ['ਭੂਪਾਲ', 'bhoopaal'], ['ਧੂਪਦਾਨ', 'dhoopdaan']
    ] },
    { name: 'ਲਾਵਾਂ', words: [
      ['ਸੇਵਕ', 'sevak'], ['ਸੇਵਾਦਾਰ', 'sevaadaar'], ['ਕੇਸਰੀ', 'kesri'],
      ['ਵੇਦਨਾ', 'vedna'], ['ਦੇਵਤਾ', 'devta'], ['ਵੇਦਿਕ', 'vedik'],
      ['ਵੇਦਾਂਤ', 'vedaant'], ['ਲੇਖਕ', 'lekhak'], ['ਲੇਖਿਕਾ', 'lekhika'],
      ['ਖੇਡਣਾ', 'kheDNa'], ['ਬੇਸਹਾਰਾ', 'besahaara'], ['ਬੇਮਿਸਾਲ', 'bemisaal'],
      ['ਬੇਰਹਿਮ', 'beraham'], ['ਮੇਲਜੋਲ', 'meljol'], ['ਦੇਖਭਾਲ', 'dekhbhaal'],
      ['ਪੇਸ਼ਕਾਰ', 'peshkaar'], ['ਸੇਵਾਮੁਕਤ', 'sevaamukt'], ['ਬੇਕਾਰ', 'bekaar']
    ] },
    { name: 'ਦਿਤੈਣ', words: [
      ['ਪੈਸਾ', 'paisaa'], ['ਪੈਦਲ', 'paidal'], ['ਕੈਦੀ', 'kaidi'],
      ['ਮੈਨਾ', 'maina'], ['ਨੈਣਾ', 'naiNa'], ['ਤੈਰਾਕ', 'tairaak'],
      ['ਪੈਦਾ', 'paida'], ['ਹੈਰਾਨ', 'hairaan'], ['ਕੈਮਰਾ', 'kaimra'],
      ['ਮੈਦਾਨ', 'maidaan'], ['ਫੈਸਲਾ', 'phaisla'], ['ਜੈਕਾਰਾ', 'jaikaara'],
      ['ਸੈਲਾਨੀ', 'sailaani'], ['ਪੈਮਾਨਾ', 'paimaana'], ['ਬੈਠਕ', 'baiThak'],
      ['ਬੈਠਣਾ', 'baiThNa'], ['ਪੈਰਵੀ', 'pairvi'], ['ਵੈਰਾਗ', 'vairaag']
    ] },
    { name: 'ਦੋਲਾਵਾਂ', words: [
      ['ਮੋਟਰ', 'moTar'], ['ਕੋਠੜੀ', 'koThRi'], ['ਸੋਹਣਾ', 'sohNa'],
      ['ਬੋਤਲ', 'botal'], ['ਹੋਟਲ', 'hoTal'], ['ਗੋਦਾਮ', 'godaam'],
      ['ਗੋਪਾਲ', 'gopaal'], ['ਮੋਹਰਾ', 'mohra'], ['ਸੋਚਣਾ', 'sochNa'],
      ['ਬੋਲਣਾ', 'bolNa'], ['ਖੋਲਣਾ', 'kholNa'], ['ਜੋਤਸ਼ੀ', 'jotshi'],
      ['ਚੋਣਵਾਂ', 'choNvaan'], ['ਮੋਹਰੀ', 'mohri'], ['ਕੋਠੜਾ', 'koThRa'],
      ['ਘੋੜਸਵਾਰ', 'ghoRsvaar'], ['ਗੋਲਕ', 'golak'], ['ਰੋਮਾਲ', 'romaal']
    ] },
    { name: 'ਕਨੌੜਾ', words: [
      ['ਕੌਤਕ', 'kautak'], ['ਚੌਪਾਲ', 'chaupaal'], ['ਚੌਕਸੀ', 'chauksi'],
      ['ਨੌਜਵਾਨ', 'naujvaan'], ['ਨੌਕਰੀ', 'naukri'], ['ਸੌਦਾਗਰ', 'saudagar'],
      ['ਸੌਗਾਤ', 'saugaat'], ['ਚੌਧਰੀ', 'chaudhri'], ['ਗੌਰਵ', 'gaurav'],
      ['ਦੌੜਾਕ', 'dauRaak'], ['ਮੌਲਵੀ', 'maulvi'], ['ਨੌਸੈਨਾ', 'nausainaa'],
      ['ਕੌਰਵ', 'kaurav'], ['ਭੌਤਿਕ', 'bhautik'], ['ਚੌਕਦਾਰ', 'chaukdaar'],
      ['ਕੌਸ਼ਲ', 'kaushal'], ['ਚੌਰਾਹਾ', 'chauraaha'], ['ਸੌਖਾਲਾ', 'saukhaala']
    ] }
  ];

  const WORDS = [];
  for (const group of GROUPS) {
    for (const pair of group.words) {
      WORDS.push({ g: pair[0], r: pair[1], group: group.name });
    }
  }

  /* Distractor akshar for the shuffled letter tray. */
  const LETTERS = [
    'ਕ', 'ਖ', 'ਗ', 'ਘ', 'ਚ', 'ਛ', 'ਜ', 'ਝ', 'ਟ', 'ਠ', 'ਡ', 'ਢ', 'ਤ', 'ਥ', 'ਦ', 'ਧ',
    'ਨ', 'ਪ', 'ਫ', 'ਬ', 'ਭ', 'ਮ', 'ਰ', 'ਲ', 'ਵ', 'ਸ', 'ਹ', 'ਸ਼', 'ਅ',
    'ਕਾ', 'ਕਿ', 'ਕੀ', 'ਕੁ', 'ਕੇ', 'ਕੋ',
    'ਗਾ', 'ਗਿ', 'ਗੀ', 'ਗੁ', 'ਗੇ', 'ਗੋ',
    'ਚਾ', 'ਚਿ', 'ਚੀ', 'ਚੁ', 'ਚੇ', 'ਚੋ',
    'ਜਾ', 'ਜਿ', 'ਜੀ', 'ਜੁ', 'ਜੇ', 'ਜੋ',
    'ਤਾ', 'ਤਿ', 'ਤੀ', 'ਤੁ', 'ਤੇ', 'ਤੋ',
    'ਦਾ', 'ਦਿ', 'ਦੀ', 'ਦੁ', 'ਦੇ', 'ਦੋ',
    'ਨਾ', 'ਨਿ', 'ਨੀ', 'ਨੁ', 'ਨੇ', 'ਨੋ',
    'ਪਾ', 'ਪਿ', 'ਪੀ', 'ਪੁ', 'ਪੇ', 'ਪੋ',
    'ਬਾ', 'ਬਿ', 'ਬੀ', 'ਬੁ', 'ਬੇ', 'ਬੋ',
    'ਮਾ', 'ਮਿ', 'ਮੀ', 'ਮੁ', 'ਮੇ', 'ਮੋ',
    'ਰਾ', 'ਰਿ', 'ਰੀ', 'ਰੁ', 'ਰੇ', 'ਰੋ',
    'ਲਾ', 'ਲਿ', 'ਲੀ', 'ਲੁ', 'ਲੇ', 'ਲੋ',
    'ਸਾ', 'ਸਿ', 'ਸੀ', 'ਸੁ', 'ਸੇ', 'ਸੋ',
    'ਹਾ', 'ਹਿ', 'ਹੀ', 'ਹੁ', 'ਹੇ', 'ਹੋ',
    'ਵਾ', 'ਵਿ', 'ਵੀ', 'ਵੁ', 'ਵੇ', 'ਵੋ',
    'ਟਾ', 'ਟੀ', 'ਟੇ', 'ਡਾ', 'ਡੀ', 'ਭਾ', 'ਭੀ', 'ਧਾ', 'ਧੀ', 'ਥਾ', 'ਥੀ', 'ਖਾ', 'ਖੀ'
  ];

  root.TOWData = {
    GROUPS: GROUPS,
    WORDS: WORDS,
    LETTERS: LETTERS,
    splitAkshar: splitAkshar,
    normalizeWord: normalizeWord,
    validateWord: validateWord
  };
})(typeof window !== 'undefined' ? window : globalThis);
