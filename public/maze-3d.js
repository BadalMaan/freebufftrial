import * as THREE from 'three';
import { createHeroRig, setHeroMode, updateHeroRig, disposeHeroRig } from './maze-heroes.js';

/* ══════════════════════════════════════════════════════════════
   SENTENCE BANK
   Each item: English sentence + Roman Punjabi answer (teacher key).
   ══════════════════════════════════════════════════════════════ */
const SENTENCES = {
  words: [
    { en: 'This is a car.', pa: 'Eh ik gaadi hai.' },
    { en: 'This is a table.', pa: 'Eh ik mez hai.' },
    { en: 'This is a chair.', pa: 'Eh ik kursi hai.' },
    { en: 'This is a door.', pa: 'Eh ik darwaza hai.' },
    { en: 'This is a window.', pa: 'Eh ik khidki hai.' },
    { en: 'That is a car.', pa: 'Oh ik gaadi hai.' },
    { en: 'That is a table.', pa: 'Oh ik mez hai.' },
    { en: 'That is a chair.', pa: 'Oh ik kursi hai.' },
    { en: 'That is a door.', pa: 'Oh ik darwaza hai.' },
    { en: 'That is a window.', pa: 'Oh ik khidki hai.' },
    { en: 'Give me a pen.', pa: 'Mainu ik kalam deo.' },
    { en: 'Give me a book.', pa: 'Mainu ik kitab deo.' },
    { en: 'Give me water.', pa: 'Mainu paani deo.' },
    { en: 'Give me food.', pa: 'Mainu khaana deo.' },
    { en: 'Give me chocolate.', pa: 'Mainu chocolate deo.' },
    { en: 'Yes, I like milk.', pa: 'Haan, mainu doodh pasand hai.' },
    { en: 'Yes, I like apples.', pa: 'Haan, mainu seb pasand han.' },
    { en: 'Yes, I like bananas.', pa: 'Haan, mainu kele pasand han.' },
    { en: "No, I don't like tea.", pa: 'Nahi, mainu chah pasand nahi.' },
    { en: "No, I don't like pizza.", pa: 'Nahi, mainu pizza pasand nahi.' },
    { en: "No, I don't like burgers.", pa: 'Nahi, mainu burger pasand nahi.' },
    { en: 'Close the door.', pa: 'Darwaza band karo.' },
    { en: 'Close the window.', pa: 'Khidki band karo.' },
    { en: 'Close the bag.', pa: 'Bag band karo.' },
    { en: 'Close the book.', pa: 'Kitab band karo.' },
    { en: 'Open the door.', pa: 'Darwaza kholo.' },
    { en: 'Open the window.', pa: 'Khidki kholo.' },
    { en: 'Open the bag.', pa: 'Bag kholo.' },
    { en: 'Open the book.', pa: 'Kitab kholo.' },
    { en: 'These are my books.', pa: 'Eh meri kitaban han.' },
    { en: 'These are my shoes.', pa: 'Eh mere joote han.' },
    { en: 'These are apples.', pa: 'Eh seb han.' },
    { en: 'Those are my books.', pa: 'Oh meri kitaban han.' },
    { en: 'Those are my shoes.', pa: 'Oh mere joote han.' },
    { en: 'Those are birds.', pa: 'Oh panchi han.' },
    { en: 'Can I drink water?', pa: 'Ki main paani pee sakda haan?' },
    { en: 'Can I go outside?', pa: 'Ki main bahar ja sakda haan?' },
    { en: 'Can I eat food?', pa: 'Ki main khaana kha sakda haan?' },
    { en: 'Can I go to the washroom?', pa: 'Ki main washroom ja sakda haan?' },
    { en: 'Can I go to school?', pa: 'Ki main school ja sakda haan?' },
    { en: 'I am playing.', pa: 'Main khed reha haan.' },
    { en: 'I am watching TV.', pa: 'Main TV dekh reha haan.' },
    { en: 'I am reading a book.', pa: 'Main kitab padh reha haan.' },
    { en: 'I am eating food.', pa: 'Main khaana kha reha haan.' },
    { en: 'I am drinking water.', pa: 'Main paani pee reha haan.' },
    { en: 'I am going to school.', pa: 'Main school ja reha haan.' },
    { en: 'I want food.', pa: 'Mainu khaana chahida hai.' },
    { en: 'I want water.', pa: 'Mainu paani chahida hai.' },
    { en: 'I want a book.', pa: 'Mainu kitab chahidi hai.' },
    { en: 'I want milk.', pa: 'Mainu doodh chahida hai.' },
    { en: 'Today is Monday.', pa: 'Aj somvar hai.' },
    { en: 'Today I am happy.', pa: 'Aj main khush haan.' },
    { en: 'Today is a holiday.', pa: 'Aj chhutti hai.' },
    { en: 'Tomorrow I will go to school.', pa: 'Kal main school javanga.' },
    { en: 'Tomorrow is Tuesday.', pa: 'Kal mangalvar hai.' },
    { en: 'Yesterday was Sunday.', pa: 'Kal aitvar si.' },
    { en: 'Yesterday I was at home.', pa: 'Kal main ghar si.' },
    { en: 'Now I am at home.', pa: 'Hun main ghar haan.' },
    { en: 'Now I am playing.', pa: 'Hun main khed reha haan.' },
    { en: 'He is tall.', pa: 'Oh lamba hai.' },
    { en: 'The tree is tall.', pa: 'Rukh lamba hai.' },
    { en: 'She is short.', pa: 'Oh chhoti hai.' },
    { en: 'The pencil is short.', pa: 'Pencil chhoti hai.' }
  ],
  punjabi: [
    { pa: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ।', roman: 'Sat Sri Akal.', en: 'Hello - God is great.' },
    { pa: 'ਤੁਸੀਂ ਕਿਵੇਂ ਹੋ?', roman: 'Tusi kiven ho?', en: 'How are you?' },
    { pa: 'ਮੈਂ ਠੀਕ ਹਾਂ।', roman: 'Main theek haan.', en: 'I am fine.' },
    { pa: 'ਵਾਹ, ਕੀ ਗੱਲ ਹੈ!', roman: 'Wah, ki gall hai!', en: 'Wow, that is great!' },
    { pa: 'ਚੱਕ ਦੇ ਫੱਟੇ!', roman: 'Chakk de phatte!', en: 'Let us go!' },
    { pa: 'ਅੱਜ ਮੌਸਮ ਬਹੁਤ ਸੋਹਣਾ ਹੈ।', roman: 'Aj mausam bahut sohna hai.', en: 'The weather is lovely today.' },
    { pa: 'ਮੈਨੂੰ ਖੇਡਣਾ ਬਹੁਤ ਪਸੰਦ ਹੈ।', roman: 'Mainu khedna bahut pasand hai.', en: 'I love to play.' },
    { pa: 'ਆਪਾਂ ਮਿਲ ਕੇ ਖੇਡੀਏ।', roman: 'Aapan mil ke khediye.', en: 'Let us play together.' },
    { pa: 'ਧੀਰੇ ਚੱਲ।', roman: 'Dheere chal.', en: 'Walk slowly.' },
    { pa: 'ਪਾਣੀ ਪੀ ਲੈ।', roman: 'Paani pee lai.', en: 'Drink some water.' },
    { pa: 'ਰੋਟੀ ਖਾ ਲੈ।', roman: 'Roti kha lai.', en: 'Eat your food.' },
    { pa: 'ਮੇਰੀ ਗੱਲ ਸੁਣ।', roman: 'Meri gall sun.', en: 'Listen to me.' },
    { pa: 'ਸ਼ਾਬਾਸ਼! ਬਹੁਤ ਵਧੀਆ।', roman: 'Shabash! Bahut vadhia.', en: 'Well done! Excellent.' },
    { pa: 'ਕੱਲ੍ਹ ਮਿਲਦੇ ਹਾਂ।', roman: 'Kal milde haan.', en: 'See you tomorrow.' },
    { pa: 'ਬਹੁਤ ਮਜ਼ਾ ਆਇਆ।', roman: 'Bahut maza aaya.', en: 'I had a lot of fun.' },
    { pa: 'ਸੋਹਣਾ ਦਿਨ ਹੈ।', roman: 'Sohna din hai.', en: 'It is a beautiful day.' },
    { pa: 'ਮੈਂ ਸਕੂਲ ਜਾ ਰਿਹਾ ਹਾਂ।', roman: 'Main school ja reha haan.', en: 'I am going to school.' },
    { pa: 'ਮੇਰਾ ਪਿੰਡ ਬਹੁਤ ਸੋਹਣਾ ਹੈ।', roman: 'Mera pind bahut sohna hai.', en: 'My village is very beautiful.' }
  ],
  tenses: [
    { en: 'I was happy.', pa: 'Main khush si.' },
    { en: 'She was happy.', pa: 'Oh khush si.' },
    { en: 'She was at home.', pa: 'Oh ghar si.' },
    { en: 'I was at home.', pa: 'Main ghar si.' },
    { en: 'He was at school.', pa: 'Oh school si.' },
    { en: 'There was a car.', pa: 'Ik gaadi si.' },
    { en: 'There was a table.', pa: 'Ik mez si.' },
    { en: 'There was a chair.', pa: 'Ik kursi si.' },
    { en: 'We were playing.', pa: 'Asi khed rahe san.' },
    { en: 'They were playing.', pa: 'Oh khed rahe san.' },
    { en: 'We were happy.', pa: 'Asi khush san.' },
    { en: 'Yesterday was Monday.', pa: 'Kal somvar si.' },
    { en: 'I am happy.', pa: 'Main khush haan.' },
    { en: 'We are happy.', pa: 'Asi khush haan.' },
    { en: 'This is an apple.', pa: 'Eh ik seb hai.' },
    { en: 'They are happy.', pa: 'Oh khush han.' },
    { en: 'She is at home.', pa: 'Oh ghar hai.' },
    { en: 'He is my friend.', pa: 'Oh mera dost hai.' },
    { en: 'We are students.', pa: 'Asi vidyarthi haan.' },
    { en: 'They are playing.', pa: 'Oh khed rahe han.' },
    { en: 'He is eating food.', pa: 'Oh khaana kha reha hai.' },
    { en: 'She is reading a book.', pa: 'Oh kitab padh rahi hai.' },
    { en: 'I am at school.', pa: 'Main school haan.' },
    { en: 'He will play.', pa: 'Oh khedega.' },
    { en: 'They will play.', pa: 'Oh khedange.' },
    { en: 'She will sing.', pa: 'Oh gaavegi.' },
    { en: 'I will go home.', pa: 'Main ghar javanga.' },
    { en: 'We will eat food.', pa: 'Asi khaana khavange.' },
    { en: 'He will come tomorrow.', pa: 'Oh kal aavega.' },
    { en: 'I will read a book.', pa: 'Main kitab padhanga.' },
    { en: 'They will go to school.', pa: 'Oh school javange.' },
    { en: 'She will cook food.', pa: 'Oh khaana banaavegi.' },
    { en: 'We will play tomorrow.', pa: 'Asi kal khedange.' },
    { en: 'It was raining.', pa: 'Meenh pai rehi si.' },
    { en: 'I was eating food.', pa: 'Main khaana kha reha si.' },
    { en: 'He was reading a book.', pa: 'Oh kitab padh reha si.' },
    { en: 'They were at home.', pa: 'Oh ghar san.' },
    { en: 'I will drink milk.', pa: 'Main doodh peevanga.' },
    { en: 'We were at school.', pa: 'Asi school san.' }
  ]
};

/* ══════════════════════════════════════════════════════════════
   DOM
   ══════════════════════════════════════════════════════════════ */
const $ = (id) => document.getElementById(id);
const screens = { home: $('home'), play: $('play') };
function showScreen(id){
  state.screen = id;
  Object.entries(screens).forEach(([key, el]) => el.classList.toggle('active', key === id));
}

/* ══════════════════════════════════════════════════════════════
   MAZE
   ══════════════════════════════════════════════════════════════ */
const N = 7;                 // cells per side (7 → a roomy 15×15 maze)
const SIZE = N * 2 + 1;      // grid size (walls included)
const CELL = 2.7;
const HERO_TALL = 1.46;                 // the astronaut — tallest racer on the start line
const HEDGE_H = HERO_TALL * 0.95;       // walls stay just below the racers' heads, so everyone stays in view
const RUN_SPEED = 4.6;       // world units per second

/* The line-up stands at the bottom middle, where three lanes leave it — left,
   straight and right — so the opening call of the race is a real fork. All
   three wander through the hedges and meet again at one gate in the top
   middle, so every lane really is a route to a win. */
const START = { c: (SIZE - 1) / 2, r: SIZE - 2, dir: 0 };
const GOAL = { c: (SIZE - 1) / 2, r: 1 };
const GOALS = [GOAL];

function mulberry32(a){
  return function(){
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* A brand new random maze for every single race. */
let lastSeed = 0;
function nextMaze(){
  let seed = (Math.random() * 2147483647) | 0;
  if (seed === lastSeed) seed = (seed + 7919) % 2147483647;
  lastSeed = seed;
  return buildMaze(seed);
}

function buildMaze(seed){
  const rnd = mulberry32(seed);
  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(1));
  const stack = [{ c: 1, r: 1 }];
  grid[1][1] = 0;
  while (stack.length){
    const cur = stack[stack.length - 1];
    const options = [];
    for (const [dc, dr] of [[0, -2], [2, 0], [0, 2], [-2, 0]]){
      const nc = cur.c + dc, nr = cur.r + dr;
      if (nc > 0 && nc < SIZE - 1 && nr > 0 && nr < SIZE - 1 && grid[nr][nc] === 1){
        options.push({ nc, nr, wc: cur.c + dc / 2, wr: cur.r + dr / 2 });
      }
    }
    if (!options.length){ stack.pop(); continue; }
    const pick = options[Math.floor(rnd() * options.length)];
    grid[pick.wr][pick.wc] = 0;
    grid[pick.nr][pick.nc] = 0;
    stack.push({ c: pick.nc, r: pick.nr });
  }

  // No closed pockets: any lane that would end in a hedge gets one more way
  // out, so the whole garden stays walkable and there is always another way on
  // towards the gate instead of a single corridor you must retrace.
  for (let r = 1; r < SIZE - 1; r += 2){
    for (let c = 1; c < SIZE - 1; c += 2){
      if (grid[r][c] !== 0) continue;
      const exits = [[0, -1], [1, 0], [0, 1], [-1, 0]]
        .filter(([dc, dr]) => grid[r + dr] && grid[r + dr][c + dc] === 0);
      if (exits.length !== 1) continue;
      const walls = [[0, -1], [1, 0], [0, 1], [-1, 0]]
        .map(([dc, dr]) => ({ c: c + dc, r: r + dr, nc: c + dc * 2, nr: r + dr * 2 }))
        .filter(w => w.nc > 0 && w.nc < SIZE - 1 && w.nr > 0 && w.nr < SIZE - 1 && grid[w.r][w.c] === 1);
      if (!walls.length) continue;
      const wall = walls[Math.floor(rnd() * walls.length)];
      grid[wall.r][wall.c] = 0;
    }
  }
  // And a handful of cross-links, so lanes loop round and every side of the
  // garden can work its way to the gate.
  const extra = 18 + Math.floor(rnd() * 10);
  for (let i = 0; i < extra; i++){
    const c = 1 + Math.floor(rnd() * (SIZE - 2));
    const r = 1 + Math.floor(rnd() * (SIZE - 2));
    if (grid[r][c] === 1 && ((c % 2 === 1) !== (r % 2 === 1))) grid[r][c] = 0;
  }

  carveStartPlaza(grid);
  carveGoalPlaza(grid);
  // Each of the three opening lanes has to be able to reach the gate on its own,
  // not by turning straight back through the plaza it just left.
  startMouths().forEach((mouth) => connectLane(grid, mouth));
  return grid;
}

/* One centre cell at the bottom middle with exactly three lanes leaving it —
   left, straight and right — so the opening call of the race is a real fork. */
function carveStartPlaza(grid){
  const openCell = (c, r) => { if (grid[r] && grid[r][c] !== undefined) grid[r][c] = 0; };
  const { c, r, dir } = START;
  openCell(c, r);
  [dir, (dir + 3) % 4, (dir + 1) % 4].forEach((d) => openCell(c + DIRS[d].dc, r + DIRS[d].dr));
}

/* The finish stands in the top middle, where three lanes come back together:
   one from the left, one from below and one from the right. Every race has to
   funnel through this gate, so all three opening paths meet at the same end. */
function carveGoalPlaza(grid){
  const openCell = (c, r) => { if (grid[r] && grid[r][c] !== undefined) grid[r][c] = 0; };
  const { c, r } = GOAL;
  openCell(c, r);
  openCell(c - 1, r);
  openCell(c + 1, r);
  openCell(c, r + 1);
}

/* The three cells the opening lanes run into, in left / straight / right order. */
function startMouths(){
  const { c, r, dir } = START;
  return [dir, (dir + 3) % 4, (dir + 1) % 4].map((d) => ({
    c: c + DIRS[d].dc,
    r: r + DIRS[d].dr
  }));
}

/* Guarantee a lane can reach the gate with the start plaza treated as a hedge:
   the fewest hedge gaps are opened until it gets through, then the plaza is
   put back. So every opening call is a route of its own, never a U-turn. */
function connectLane(grid, mouth){
  const plaza = [{ c: START.c, r: START.r }, ...startMouths()]
    .filter((k) => !(k.c === mouth.c && k.r === mouth.r));
  const saved = plaza.map((k) => grid[k.r][k.c]);
  plaza.forEach((k) => { grid[k.r][k.c] = 1; });
  connectCell(grid, mouth, GOAL);
  plaza.forEach((k, i) => { grid[k.r][k.c] = saved[i]; });
}

/* How many open cells can be walked to from a cell? */
function reachableCount(grid, from){
  const seen = new Uint8Array(SIZE * SIZE);
  const stack = [from];
  seen[from.r * SIZE + from.c] = 1;
  let total = 1;
  while (stack.length){
    const cur = stack.pop();
    for (const d of DIRS){
      const nc = cur.c + d.dc, nr = cur.r + d.dr;
      if (nc < 0 || nc >= SIZE || nr < 0 || nr >= SIZE) continue;
      if (grid[nr][nc] !== 0) continue;
      const k = nr * SIZE + nc;
      if (seen[k]) continue;
      seen[k] = 1;
      total += 1;
      stack.push({ c: nc, r: nr });
    }
  }
  return total;
}

/* Is there a walkable route between two cells? */
function connected(grid, a, b){
  const seen = new Uint8Array(SIZE * SIZE);
  const stack = [a];
  seen[a.r * SIZE + a.c] = 1;
  while (stack.length){
    const cur = stack.pop();
    if (cur.c === b.c && cur.r === b.r) return true;
    for (const d of DIRS){
      const nc = cur.c + d.dc, nr = cur.r + d.dr;
      if (nc < 0 || nc >= SIZE || nr < 0 || nr >= SIZE) continue;
      if (grid[nr][nc] !== 0) continue;
      const k = nr * SIZE + nc;
      if (seen[k]) continue;
      seen[k] = 1;
      stack.push({ c: nc, r: nr });
    }
  }
  return false;
}

/* A gate has to be winnable. If a corner got sealed off, open the fewest hedges
   that reconnect it (0-1 BFS: open cells are free, hedges cost one). */
function connectCell(grid, from, to){
  if (connected(grid, from, to)) return;
  const total = SIZE * SIZE;
  const dist = new Int32Array(total).fill(1 << 20);
  const prev = new Int32Array(total).fill(-1);
  const startK = from.r * SIZE + from.c;
  const goalK = to.r * SIZE + to.c;
  dist[startK] = 0;
  const deque = [startK];
  while (deque.length){
    const curK = deque.shift();
    const cur = { c: curK % SIZE, r: (curK / SIZE) | 0 };
    for (const d of DIRS){
      const nc = cur.c + d.dc, nr = cur.r + d.dr;
      if (nc < 0 || nc >= SIZE || nr < 0 || nr >= SIZE) continue;
      const nk = nr * SIZE + nc;
      const cost = grid[nr][nc] === 0 ? 0 : 1;
      const next = dist[curK] + cost;
      if (next >= dist[nk]) continue;
      dist[nk] = next;
      prev[nk] = curK;
      if (cost) deque.push(nk); else deque.unshift(nk);
    }
  }
  if (dist[goalK] >= (1 << 20)) return;
  let k = goalK;
  while (k !== startK && k >= 0){
    grid[(k / SIZE) | 0][k % SIZE] = 0;
    k = prev[k];
  }
}

/* Kids mode: one friendly road that snakes from the start line to the gate with
   turns only — no forks, no dead ends, no surprises. The hop between turns is
   picked fresh each race, so easy mode is not the same picture every time. */
function buildKidsMaze(){
  const rnd = mulberry32((Math.random() * 1e9) | 0);
  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(1));
  const openCell = (c, r) => { if (grid[r] && grid[r][c] !== undefined) grid[r][c] = 0; };
  const top = 2, bottom = SIZE - 3;
  const gap = rnd() < 0.5 ? 2 : 3;
  const cols = [];
  for (let c = 2; c <= SIZE - 3; c += gap) cols.push(c);
  cols.forEach((c, i) => {
    const down = i % 2 === 0;
    const from = down ? top : bottom;
    const to = down ? bottom : top;
    const step = down ? 1 : -1;
    for (let r = from; r !== to + step; r += step) openCell(c, r);
    if (i < cols.length - 1) openCell(c + 1, to);
  });
  const last = cols[cols.length - 1];
  const goal = { c: last, r: (cols.length - 1) % 2 === 0 ? bottom : top };
  // A wide start line for the line-up, and a little pocket at the gate.
  for (let c = 1; c <= 3; c++){ openCell(c, 1); openCell(c, 2); }
  openCell(goal.c, goal.r + (goal.r === bottom ? 1 : -1));
  return { grid, goal };
}

/* Where the racers line up, and which way they face. */
function startSpot(){
  return state.kids ? { c: 2, r: 2, dir: 2 } : START;
}

/* ══════════════════════════════════════════════════════════════
   HEROES
   ══════════════════════════════════════════════════════════════ */
const HERO_LIST = [
  { id: 'pirate',    label: 'PIRATE',    short: 'PIRATE',   emoji: '🏴‍☠️', color: '#d1483f', url: '/models/hero-pirate.glb?v=1',    height: 1.42 },
  { id: 'astronaut', label: 'ASTRONAUT', short: 'ASTRO',    emoji: '🚀', color: '#3f86d6', url: '/models/hero-astronaut.glb?v=1', height: 1.46 },
  { id: 'robot',     label: 'ROBOT',     short: 'ROBOT',    emoji: '🤖', color: '#7d8b9c', url: '/models/hero-robot.glb?v=1',     height: 1.40 },
  { id: 'zombie',    label: 'ZOMBIE',    short: 'ZOMBIE',   emoji: '🧟', color: '#63a33c', url: '/models/hero-zombie.glb?v=1',    height: 1.40 },
  { id: 'princess',  label: 'PRINCESS',  short: 'PRINCESS', emoji: '👑', color: '#e0598f', url: '/models/hero-princess.glb?v=1',  height: 1.44 }
];
const HERO_BY_ID = HERO_LIST.reduce((map, hero) => { map[hero.id] = hero; return map; }, {});

/* ══════════════════════════════════════════════════════════════
   SCENE
   ══════════════════════════════════════════════════════════════ */
const canvas = $('view');
/* MSAA is expensive, and on a high-DPI screen the extra pixels already keep
   the edges clean — so only ask for multisampling on a 1× display. */
const MSAA = (window.devicePixelRatio || 1) < 1.5;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: MSAA, powerPreference: 'high-performance', stencil: false });
const DPR_CAP = 1.5;
let renderScale = 1;
renderer.setPixelRatio(Math.min(DPR_CAP, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
/* The sun rides along with whoever is running, so a shadow map one frame old
   is invisible — refreshing it every other frame halves the shadow pass. */
renderer.shadowMap.autoUpdate = false;
let shadowTick = 0;
if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
if ('toneMapping' in renderer) renderer.toneMapping = THREE.LinearToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#eaf7e3', 68, 205);

/* Warm garden haze at the horizon lifting into clear blue, like the artwork. */
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(170, 24, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#6fc0ee') },
      midColor: { value: new THREE.Color('#cfeaff') },
      horizonColor: { value: new THREE.Color('#fdf6dc') }
    },
    vertexShader: 'varying float vH; void main(){ vH = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 topColor; uniform vec3 midColor; uniform vec3 horizonColor; varying float vH; void main(){ float t = clamp(vH, 0.0, 1.0); vec3 c = mix(horizonColor, midColor, smoothstep(0.0, 0.2, t)); c = mix(c, topColor, smoothstep(0.16, 0.82, t)); gl_FragColor = vec4(pow(c, vec3(0.4545)), 1.0); }'
  })
);
skyDome.frustumCulled = false;
scene.add(skyDome);

const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 320);
camera.position.set(0, 9, 14);

scene.add(new THREE.HemisphereLight('#e6f7ff', '#a6cf74', 1.0));

/* One warm afternoon sun, casting the soft shadows the artwork has. */
const sun = new THREE.DirectionalLight('#fff3d2', 2.95);
sun.position.set(-14, 24, 12);
sun.castShadow = true;
const shadowSize = (navigator.hardwareConcurrency || 4) <= 4 ? 1024 : 1536;
sun.shadow.mapSize.set(shadowSize, shadowSize);
sun.shadow.camera.left = -24;
sun.shadow.camera.right = 24;
sun.shadow.camera.top = 24;
sun.shadow.camera.bottom = -24;
sun.shadow.camera.near = 2;
sun.shadow.camera.far = 100;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.035;
sun.shadow.radius = 4;
const sunTarget = new THREE.Object3D();
scene.add(sunTarget);
sun.target = sunTarget;
scene.add(sun);

/* Soft halo around the sun, so the sky has a warm focus like the poster. */
const sunGlowTex = (() => {
  const c = makeCanvas(128);
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,246,214,0.95)');
  grad.addColorStop(0.35, 'rgba(255,238,180,0.45)');
  grad.addColorStop(1, 'rgba(255,236,170,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
})();
const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: sunGlowTex, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending
}));
sunGlow.scale.set(46, 46, 1);
scene.add(sunGlow);

const fillLight = new THREE.DirectionalLight('#d8ecff', 0.45);
fillLight.position.set(16, 9, -14);
scene.add(fillLight);
scene.add(new THREE.AmbientLight('#fff3e0', 0.26));

/* Soft ring that marks whose turn it is, right under the runner. */
const activeRing = new THREE.Mesh(
  new THREE.RingGeometry(0.46, 0.6, 44),
  new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })
);
activeRing.rotation.x = -Math.PI / 2;
activeRing.visible = false;
scene.add(activeRing);

/* ── canvas textures ──────────────────────────────────────── */
const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
function makeCanvas(size){
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}
function paintGrass(g, W, density){
  g.fillStyle = '#8acb5c';
  g.fillRect(0, 0, W, W);
  for (let i = 0; i < density * 0.035; i++){
    const x = Math.random() * W, y = Math.random() * W, r = 4 + Math.random() * (W * 0.05);
    g.fillStyle = `rgba(${54 + Math.random() * 50 | 0},${112 + Math.random() * 55 | 0},${50 + Math.random() * 40 | 0},0.13)`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < density; i++){
    const x = Math.random() * W, y = Math.random() * W;
    g.strokeStyle = `rgba(${34 + Math.random() * 55 | 0},${88 + Math.random() * 70 | 0},${36 + Math.random() * 38 | 0},0.4)`;
    g.lineWidth = Math.max(1, W / 512);
    g.beginPath(); g.moveTo(x, y);
    g.lineTo(x + (Math.random() - 0.5) * (W / 170), y - (W / 340) - Math.random() * (W / 170));
    g.stroke();
  }
}

function makeGrassTexture(){
  const W = 512;
  const c = makeCanvas(W);
  paintGrass(c.getContext('2d'), W, 7000);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(26, 26);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeRoadTexture(){
  const PX = 1024;
  const cell = PX / SIZE;
  const P = (i) => (i + 0.5) * cell;
  const rnd = mulberry32(7177);

  const c = makeCanvas(PX);
  const g = c.getContext('2d');
  paintGrass(g, PX, 17000);

  const mask = makeCanvas(PX);
  const m = mask.getContext('2d');
  m.lineCap = 'round';
  m.lineJoin = 'round';
  m.strokeStyle = '#fff';
  m.fillStyle = '#fff';
  m.lineWidth = cell * 0.9;

  // Solid dirt under every open cell, so the runway never breaks up.
  for (let r = 0; r < SIZE; r++){
    for (let col = 0; col < SIZE; col++){
      if (state.maze[r][col] !== 0) continue;
      m.fillRect(P(col) - cell * 0.5 - 0.5, P(r) - cell * 0.5 - 0.5, cell + 1, cell + 1);
    }
  }

  // Soft shade under the road edge, so the soil sits into the grass.
  const shade = makeCanvas(PX);
  const sh = shade.getContext('2d');
  sh.fillStyle = '#2c4a20';
  sh.fillRect(0, 0, PX, PX);
  sh.globalCompositeOperation = 'destination-in';
  sh.drawImage(mask, 0, 0);
  g.save();
  g.globalAlpha = 0.42;
  g.filter = 'blur(16px)';
  g.drawImage(shade, 0, 8);
  g.restore();

  // The soil itself, with pebbles and ruts.
  const dirt = makeCanvas(PX);
  const d = dirt.getContext('2d');
  d.fillStyle = '#e9c9a0';
  d.fillRect(0, 0, PX, PX);
  for (let i = 0; i < 300; i++){
    const x = rnd() * PX, y = rnd() * PX, r = 6 + rnd() * 26;
    d.fillStyle = `rgba(${150 + rnd() * 45 | 0},${112 + rnd() * 40 | 0},${70 + rnd() * 30 | 0},0.1)`;
    d.beginPath(); d.arc(x, y, r, 0, Math.PI * 2); d.fill();
  }
  // Broad sun-bleached patches, so the soil still reads as soil up close.
  for (let i = 0; i < 520; i++){
    const x = rnd() * PX, y = rnd() * PX, r = 10 + rnd() * 26;
    d.fillStyle = rnd() > 0.5 ? 'rgba(186,148,106,0.07)' : 'rgba(255,236,206,0.09)';
    d.beginPath(); d.ellipse(x, y, r * 1.4, r, rnd() * 3, 0, Math.PI * 2); d.fill();
  }
  for (let i = 0; i < 3200; i++){
    const x = rnd() * PX, y = rnd() * PX, r = 1.5 + rnd() * 4;
    d.fillStyle = rnd() > 0.5 ? 'rgba(158,118,76,0.32)' : 'rgba(250,232,202,0.42)';
    d.beginPath(); d.ellipse(x, y, r * 1.5, r, rnd() * 3, 0, Math.PI * 2); d.fill();
  }
  d.globalCompositeOperation = 'destination-in';
  d.drawImage(mask, 0, 0);
  g.drawImage(dirt, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/* Chunky painted arrows that mark the three lanes of the start plaza. */
function makeArrowTexture(){
  const c = makeCanvas(128);
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(255,255,255,0.94)';
  g.beginPath();
  g.moveTo(64, 6); g.lineTo(114, 62); g.lineTo(84, 62); g.lineTo(84, 122);
  g.lineTo(44, 122); g.lineTo(44, 62); g.lineTo(14, 62); g.closePath(); g.fill();
  g.fillStyle = 'rgba(238,163,36,0.92)';
  g.beginPath();
  g.moveTo(64, 20); g.lineTo(102, 62); g.lineTo(77, 62); g.lineTo(77, 114);
  g.lineTo(51, 114); g.lineTo(51, 62); g.lineTo(26, 62); g.closePath(); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeLeafTexture(){
  const W = 512;
  const c = makeCanvas(W);
  const g = c.getContext('2d');
  const rnd = mulberry32(4242);
  g.fillStyle = '#66b03c';
  g.fillRect(0, 0, W, W);
  for (let i = 0; i < 1400; i++){
    const x = rnd() * W, y = rnd() * W;
    const r = 5 + rnd() * 9;
    g.fillStyle = `hsl(${94 + rnd() * 18}, ${48 + rnd() * 18}%, ${36 + rnd() * 16}%)`;
    g.beginPath();
    g.ellipse(x, y, r * 1.2, r, rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 2600; i++){
    const x = rnd() * W, y = rnd() * W;
    const r = 2 + rnd() * 5;
    g.fillStyle = `hsl(${90 + rnd() * 22}, ${54 + rnd() * 18}%, ${46 + rnd() * 18}%)`;
    g.beginPath();
    g.ellipse(x, y, r * 1.7, r, rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 240; i++){
    const x = rnd() * W, y = rnd() * W;
    const r = 1.5 + rnd() * 4;
    g.fillStyle = `hsla(${96 + rnd() * 18}, 50%, 30%, 0.2)`;
    g.beginPath();
    g.ellipse(x, y, r * 1.4, r, rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.6, 1.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

const sparkCanvas = (() => {
  const c = makeCanvas(64);
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,235,170,.9)');
  grad.addColorStop(1, 'rgba(255,200,90,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
})();
const sparkTexture = new THREE.CanvasTexture(sparkCanvas);
sparkTexture.colorSpace = THREE.SRGBColorSpace;

/* Soft round contact shadow, used instead of a real shadow map. */
const blobTexture = (() => {
  const c = makeCanvas(64);
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  grad.addColorStop(0, 'rgba(26,48,22,0.55)');
  grad.addColorStop(0.55, 'rgba(26,48,22,0.26)');
  grad.addColorStop(1, 'rgba(26,48,22,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
})();

/* ── helpers ──────────────────────────────────────────────── */
function cellPos(c, r){
  return { x: (c - (SIZE - 1) / 2) * CELL, z: (r - (SIZE - 1) / 2) * CELL };
}
function isOpen(c, r){
  return state.maze[r] !== undefined && state.maze[r][c] === 0;
}
/* Any of the finish gates? */
function isGoalCell(c, r){
  return (state.goals || []).some((g) => g.c === c && g.r === r);
}
function atGoal(p){
  return isGoalCell(p.c, p.r);
}
function nearestGoal(p){
  let dist = Infinity, goal = null;
  (state.goals || []).forEach((g) => {
    const d = Math.abs(p.c - g.c) + Math.abs(p.r - g.r);
    if (d < dist){ dist = d; goal = g; }
  });
  return { goal, dist };
}
const DIRS = [{ dc: 0, dr: -1 }, { dc: 1, dr: 0 }, { dc: 0, dr: 1 }, { dc: -1, dr: 0 }];

let mazeGroup = null;
let finishGlow = null;
let fireflies = null;
let fireflyData = [];

function disposeObject(obj){
  if (!obj) return;
  obj.parent && obj.parent.remove(obj);
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material){
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((mat) => {
        if (mat.map && mat.map !== sparkTexture) mat.map.dispose();
        mat.dispose();
      });
    }
  });
}
function clearGroup(group){
  if (!group) return;
  scene.remove(group);
  group.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material){
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((mat) => {
        if (mat.map && mat.map !== sparkTexture) mat.map.dispose();
        mat.dispose();
      });
    }
  });
}

/* ── world ────────────────────────────────────────────────── */
const grassGround = new THREE.Mesh(
  new THREE.PlaneGeometry(220, 220),
  new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 1 })
);
grassGround.rotation.x = -Math.PI / 2;
grassGround.position.y = -0.03;
grassGround.receiveShadow = true;
scene.add(grassGround);

function makeHedgeGeometry(){
  const geo = new THREE.BoxGeometry(1, 1, 0.82, 18, 12, 6);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++){
    v.fromBufferAttribute(pos, i);
    const t = v.y + 0.5;                                   // 0 = foot, 1 = top
    // Fat rounded crown, like the clipped bushes in the artwork.
    const top = Math.max(0, Math.min(1, t > 0.42 ? 1 - (t - 0.42) / 0.58 : 1));
    const taper = 0.52 + 0.48 * Math.sqrt(top);
    const bulge = 1 + Math.sin(Math.PI * t) * 0.11;
    const wobble = 1 + Math.sin(v.x * 9.4 + t * 4.1) * 0.05 + Math.sin(v.x * 23.7 + 1.3) * 0.024;
    const clumps = 1 + (Math.sin(v.x * 11.3 + 1.2) * 0.55 + Math.sin(v.x * 22.7 - v.y * 6.1) * 0.45) * 0.058;
    v.z *= taper * bulge * wobble * clumps;
    v.x *= 1 + Math.sin(v.z * 7.7 + t * 3.2) * 0.025;
    v.y += Math.sin(v.x * 7.1) * 0.075 * t * t + Math.sin(v.x * 15.3 + 0.7) * 0.03 * t * t;   // scalloped clipped top
    pos.setXYZ(i, v.x, v.y, v.z);
    // Baked leaf shading: sunlit crown, deeper green down inside the wall.
    const shade = 0.82 + t * 0.36 + Math.sin(v.x * 17 + v.z * 11) * 0.06 + Math.sin(v.z * 23 + v.x * 5) * 0.035;
    colors[i * 3] = shade * 0.92;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade * 0.8;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildMazeMeshes(){
  clearGroup(mazeGroup);
  mazeGroup = new THREE.Group();
  scene.add(mazeGroup);
  fireflies = null;
  fireflyData = [];
  finishGlow = [];

  // Soft soil roads painted over the grass.
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(SIZE * CELL, SIZE * CELL),
    new THREE.MeshStandardMaterial({ map: makeRoadTexture(), roughness: 1, metalness: 0 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.012;
  road.receiveShadow = true;
  mazeGroup.add(road);

  // Left / straight / right painted on the start plaza, so the fork reads at a glance.
  if (!state.kids){
    const arrowTex = makeArrowTexture();
    [START.dir, (START.dir + 3) % 4, (START.dir + 1) % 4].forEach((d) => {
              const at = cellPos(START.c + DIRS[d].dc, START.r + DIRS[d].dr);
        const arrow = new THREE.Mesh(
          new THREE.PlaneGeometry(1.15, 2.1),
        new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, opacity: 0.8, depthWrite: false })
      );
      arrow.rotation.x = -Math.PI / 2;
      arrow.position.set(at.x, 0.035, at.z);
      arrow.rotation.z = -Math.atan2(DIRS[d].dc, -DIRS[d].dr);
      arrow.renderOrder = 2;
      mazeGroup.add(arrow);
    });
  }

  const rnd = mulberry32(5309);
  const walls = [];
  const edges = [];
  const addWall = (x, z, axis) => walls.push({ x, z, axis, tone: rnd() });

  for (let r = 0; r < SIZE; r++){
    for (let c = 0; c < SIZE; c++){
      if (state.maze[r][c] === 1) continue;
      const p = cellPos(c, r);
      if (!isOpen(c + 1, r)) edges.push({ x: p.x + CELL * 0.5, z: p.z, axis: 'z' });
      if (!isOpen(c - 1, r)) edges.push({ x: p.x - CELL * 0.5, z: p.z, axis: 'z' });
      if (!isOpen(c, r + 1)) edges.push({ x: p.x, z: p.z + CELL * 0.5, axis: 'x' });
      if (!isOpen(c, r - 1)) edges.push({ x: p.x, z: p.z - CELL * 0.5, axis: 'x' });
    }
  }
  edges.forEach((e) => addWall(e.x, e.z, e.axis));

  // One hedge ring wraps the whole garden.
  const outer = (SIZE * CELL) / 2 - 0.1;
  for (let i = 0; i < SIZE; i++){
    const t = (i - (SIZE - 1) / 2) * CELL;
    addWall(-outer, t, 'z');
    addWall(outer, t, 'z');
    addWall(t, -outer, 'x');
    addWall(t, outer, 'x');
  }

  // Continuous clipped hedge walls — one draw call, ~60 tris each.
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const wallLeaf = makeLeafTexture();
  const wallMesh = new THREE.InstancedMesh(
    makeHedgeGeometry(),
    new THREE.MeshStandardMaterial({ map: wallLeaf, bumpMap: wallLeaf, bumpScale: 0.03, roughness: 0.76, metalness: 0, vertexColors: true }),
    walls.length
  );
  walls.forEach((w, i) => {
    const wallH = HEDGE_H * (0.88 + w.tone * 0.1);
    dummy.position.set(w.x, wallH * 0.5, w.z);
    dummy.rotation.set(0, w.axis === 'z' ? Math.PI / 2 : 0, 0);
    dummy.scale.set(CELL * 1.06, wallH, 0.9 + w.tone * 0.2);
    dummy.updateMatrix();
    wallMesh.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.255 + w.tone * 0.035, 0.44 + w.tone * 0.14, 0.53 + w.tone * 0.1);
    wallMesh.setColorAt(i, tint);
  });
  wallMesh.instanceMatrix.needsUpdate = true;
  if (wallMesh.instanceColor) wallMesh.instanceColor.needsUpdate = true;
  wallMesh.receiveShadow = true;
  wallMesh.castShadow = true;
  mazeGroup.add(wallMesh);

  // Bushy rounded crowns along the top of every hedge run, like the artwork.
  const crownMesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 2),
    new THREE.MeshStandardMaterial({ map: wallLeaf, roughness: 0.8, metalness: 0 }),
    walls.length * 2
  );
  let crownI = 0;
  walls.forEach((w) => {
    const wallH = HEDGE_H * (0.88 + w.tone * 0.1);
    for (let k = 0; k < 2; k++){
      const along = (k ? 1 : -1) * CELL * 0.24;
      const sc = 0.46 + w.tone * 0.08;
      dummy.position.set(
        w.x + (w.axis === 'z' ? 0 : along),
        wallH - 0.3,
        w.z + (w.axis === 'z' ? along : 0)
      );
      dummy.rotation.set(0, w.tone * 3.1 + k * 1.7, 0);
      dummy.scale.set(
        w.axis === 'z' ? sc : sc * 1.3,
        sc * 0.62,
        w.axis === 'z' ? sc * 1.3 : sc
      );
      dummy.updateMatrix();
      crownMesh.setMatrixAt(crownI, dummy.matrix);
      tint.setHSL(0.255 + w.tone * 0.03, 0.46 + w.tone * 0.1, 0.55 + w.tone * 0.08);
      crownMesh.setColorAt(crownI, tint);
      crownI++;
    }
  });
  crownMesh.instanceMatrix.needsUpdate = true;
  if (crownMesh.instanceColor) crownMesh.instanceColor.needsUpdate = true;
  crownMesh.castShadow = true;
  crownMesh.receiveShadow = true;
  mazeGroup.add(crownMesh);

  // Little stones tucked against the hedges.
  const stoneSpots = [];
  for (let i = 0; i < 170; i++){
    const edge = edges[Math.floor(rnd() * edges.length)];
    if (!edge) break;
    const along = (rnd() - 0.5) * CELL * 0.7;
    stoneSpots.push({
      x: edge.axis === 'z' ? edge.x + (rnd() - 0.5) * 0.3 : edge.x + along,
      z: edge.axis === 'z' ? edge.z + along : edge.z + (rnd() - 0.5) * 0.3,
      s: 0.14 + rnd() * 0.2,
      rot: rnd() * Math.PI
    });
  }
  if (stoneSpots.length){
    const stones = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: '#9fa79b', roughness: 0.95 }),
      stoneSpots.length
    );
    stoneSpots.forEach((st, i) => {
      dummy.position.set(st.x, st.s * 0.5, st.z);
      dummy.scale.set(st.s * 1.3, st.s * 0.72, st.s);
      dummy.rotation.set(st.rot * 0.4, st.rot, st.rot * 0.3);
      dummy.updateMatrix();
      stones.setMatrixAt(i, dummy.matrix);
    });
    stones.instanceMatrix.needsUpdate = true;
    mazeGroup.add(stones);
  }

  // Trees only outside the maze ring, far enough that the chase camera can
  // never end up inside a canopy.
  const treeSpots = [];
  for (let i = 0; i < 30; i++){
    const a = (i / 30) * Math.PI * 2 + rnd() * 0.16;
    const rad = (SIZE * CELL) / 2 + 11.5 + rnd() * 15;
    treeSpots.push({ x: Math.cos(a) * rad, z: Math.sin(a) * rad, s: 1.15 + rnd() * 0.7 });
  }
  // Distant hedge line wrapping the whole garden, so the horizon is enclosed.
  const gardenLeafTex = makeLeafTexture();
  gardenLeafTex.repeat.set(34, 2);
  const gardenRing = (SIZE * CELL) / 2 + 19;
  const gardenWall = new THREE.Mesh(
    new THREE.CylinderGeometry(gardenRing, gardenRing, 1.45, 64, 1, true),
    new THREE.MeshStandardMaterial({ map: gardenLeafTex, roughness: 0.95, side: THREE.DoubleSide })
  );
  gardenWall.position.y = 0.72;
  mazeGroup.add(gardenWall);

  // Far treeline that closes the horizon the way the artwork does.
  const farSpots = [];
  for (let i = 0; i < 60; i++){
    const a = rnd() * Math.PI * 2;
    const rad = (SIZE * CELL) / 2 + 27 + rnd() * 30;
    farSpots.push({ x: Math.cos(a) * rad, z: Math.sin(a) * rad, s: 2.2 + rnd() * 1.6 });
  }
  if (farSpots.length){
    const farTrunks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.16, 0.3, 2.4, 6),
      new THREE.MeshStandardMaterial({ color: '#6f4d2e', roughness: 0.95 }),
      farSpots.length
    );
    const farLeafTex = makeLeafTexture();
    farLeafTex.repeat.set(3, 1.6);
    const farCanopies = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ map: farLeafTex, roughness: 0.95 }),
      farSpots.length
    );
    farSpots.forEach((t, i) => {
      dummy.position.set(t.x, 1.2 * t.s, t.z);
      dummy.rotation.set(0, rnd() * 3.14, 0);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.updateMatrix();
      farTrunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(t.x, (2.0 + rnd() * 0.5) * t.s, t.z);
      const cs = (1.25 + rnd() * 0.5) * t.s;
      dummy.scale.set(cs, cs * 0.95, cs);
      dummy.rotation.set(rnd(), rnd() * 3.14, rnd() * 0.3);
      dummy.updateMatrix();
      farCanopies.setMatrixAt(i, dummy.matrix);
      tint.setHSL(0.26 + rnd() * 0.05, 0.42 + rnd() * 0.14, 0.52 + rnd() * 0.13);
      farCanopies.setColorAt(i, tint);
    });
    farTrunks.instanceMatrix.needsUpdate = true;
    farCanopies.instanceMatrix.needsUpdate = true;
    if (farCanopies.instanceColor) farCanopies.instanceColor.needsUpdate = true;
    mazeGroup.add(farTrunks, farCanopies);
  }

  if (treeSpots.length){
    const trunkMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.22, 0.42, 3.6, 9),
      new THREE.MeshStandardMaterial({ color: '#6b4728', roughness: 0.95 }),
      treeSpots.length
    );
    const treeLeafTex = makeLeafTexture();
    treeLeafTex.repeat.set(2, 1.2);
    const canopyMesh = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ map: treeLeafTex, roughness: 0.92 }),
      treeSpots.length * 3
    );
    let ci = 0;
    treeSpots.forEach((t, i) => {
      dummy.position.set(t.x, 1.8 * t.s, t.z);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.rotation.set(0, rnd() * Math.PI, 0);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);
      for (let k = 0; k < 3; k++){
        dummy.position.set(
          t.x + (rnd() - 0.5) * 1.1 * t.s,
          (3.2 + k * 0.8 + rnd() * 0.2) * t.s,
          t.z + (rnd() - 0.5) * 1.1 * t.s
        );
        const cs = (1.55 + rnd() * 0.5) * t.s;
        dummy.scale.set(cs, cs * 0.92, cs);
        dummy.rotation.set(rnd(), rnd() * Math.PI, rnd() * 0.4);
        dummy.updateMatrix();
        canopyMesh.setMatrixAt(ci, dummy.matrix);
        tint.setHSL(0.26 + rnd() * 0.05, 0.44 + rnd() * 0.14, 0.56 + rnd() * 0.13);
        canopyMesh.setColorAt(ci, tint);
        ci++;
      }
    });
    trunkMesh.instanceMatrix.needsUpdate = true;
    canopyMesh.instanceMatrix.needsUpdate = true;
    if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
    mazeGroup.add(trunkMesh, canopyMesh);
  }

  // Formal garden hedges framing the maze, so the grounds feel planted.
  const decor = [];
  [(SIZE * CELL) / 2 + 6, (SIZE * CELL) / 2 + 10, (SIZE * CELL) / 2 + 14].forEach((rad) => {
    const span = Math.ceil(rad / CELL);
    for (let t = -span; t <= span; t++){
      if (rnd() < 0.22) continue;
      const off = t * CELL;
      decor.push({ x: -rad, z: off, axis: 'z' }, { x: rad, z: off, axis: 'z' });
      decor.push({ x: off, z: -rad, axis: 'x' }, { x: off, z: rad, axis: 'x' });
    }
  });
  const decorTex = makeLeafTexture();
  decorTex.repeat.set(2.2, 1.1);
  const decorMesh = new THREE.InstancedMesh(
    makeHedgeGeometry(),
    new THREE.MeshStandardMaterial({ map: decorTex, roughness: 0.8, metalness: 0 }),
    decor.length
  );
  decor.forEach((w, i) => {
    const decorH = HEDGE_H * (0.82 + rnd() * 0.1);
    dummy.position.set(w.x, decorH * 0.5, w.z);
    dummy.rotation.set(0, w.axis === 'z' ? Math.PI / 2 : 0, 0);
    dummy.scale.set(CELL * 1.03, decorH, 0.9);
    dummy.updateMatrix();
    decorMesh.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.26, 0.42, 0.55 + rnd() * 0.1);
    decorMesh.setColorAt(i, tint);
  });
  decorMesh.instanceMatrix.needsUpdate = true;
  if (decorMesh.instanceColor) decorMesh.instanceColor.needsUpdate = true;
  mazeGroup.add(decorMesh);

  // Flowers tucked along the path edges, like the garden in the artwork.
  const bedFlowers = [];
  const petalColors = ['#ff9ac6', '#ffd45e', '#fff6ea', '#c9a6ff', '#ff8f7a'];
  for (let r = 0; r < SIZE; r++){
    for (let c = 0; c < SIZE; c++){
      if (state.maze[r][c] !== 0) continue;
      const p = cellPos(c, r);
      DIRS.forEach((d) => {
        if (isOpen(c + d.dc, r + d.dr)) return;
        if (rnd() > 0.74) return;
        bedFlowers.push({
          x: p.x + d.dc * 1.26 + (rnd() - 0.5) * 0.14,
          z: p.z + d.dr * 1.26 + (rnd() - 0.5) * 0.14,
          color: petalColors[(rnd() * petalColors.length) | 0],
          s: 0.72 + rnd() * 0.5
        });
      });
    }
  }
  // A ring of flowers around the start plaza, so the opening shot has a garden.
  const startSpotNow = startSpot();
  const plaza = cellPos(startSpotNow.c, startSpotNow.r);
  for (let i = 0; i < 30; i++){
    const a = (i / 30) * Math.PI * 2 + rnd() * 0.18;
    const rad = CELL * (1.62 + rnd() * 0.32);
    bedFlowers.push({
      x: plaza.x + Math.cos(a) * rad,
      z: plaza.z + Math.sin(a) * rad,
      color: petalColors[(rnd() * petalColors.length) | 0],
      s: 0.72 + rnd() * 0.3
    });
  }
  // Little beds in the plaza corners, framing the line-up like the artwork.
  for (const sx of [-1, 1]){
    for (const sz of [-1, 1]){
      for (let i = 0; i < 10; i++){
        const cx = plaza.x + sx * CELL * 1.05 + (rnd() - 0.5) * 1.15;
        const cz = plaza.z + sz * CELL * 1.05 + (rnd() - 0.5) * 1.15;
        bedFlowers.push({
          x: cx,
          z: cz,
          color: petalColors[(rnd() * petalColors.length) | 0],
          s: 0.9 + rnd() * 0.4
        });
      }
    }
  }
  if (bedFlowers.length){
    const petalMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 5, 4),
      new THREE.MeshStandardMaterial({ roughness: 0.66, metalness: 0 }),
      bedFlowers.length * 6
    );
    const stemMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.018, 0.026, 1, 4),
      new THREE.MeshStandardMaterial({ color: '#4f9136', roughness: 0.9 }),
      bedFlowers.length
    );
    let fi = 0;
    bedFlowers.forEach((f, idx) => {
      const headY = 0.46 * f.s;
      dummy.position.set(f.x, headY * 0.5, f.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, headY, 1);
      dummy.updateMatrix();
      stemMesh.setMatrixAt(idx, dummy.matrix);
      for (let k = 0; k < 5; k++){
        const a = (k / 5) * Math.PI * 2 + f.s * 2;
        dummy.position.set(f.x + Math.cos(a) * 0.092 * f.s, headY, f.z + Math.sin(a) * 0.092 * f.s);
        dummy.scale.set(0.112 * f.s, 0.04 * f.s, 0.1 * f.s);
        dummy.rotation.set(0, -a, 0.26);
        dummy.updateMatrix();
        petalMesh.setMatrixAt(fi, dummy.matrix);
        petalMesh.setColorAt(fi, new THREE.Color(f.color));
        fi++;
      }
      dummy.position.set(f.x, headY + 0.02 * f.s, f.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.058 * f.s, 0.034 * f.s, 0.058 * f.s);
      dummy.updateMatrix();
      petalMesh.setMatrixAt(fi, dummy.matrix);
      petalMesh.setColorAt(fi, new THREE.Color('#ffe45c'));
      fi++;
    });
    stemMesh.instanceMatrix.needsUpdate = true;
    petalMesh.instanceMatrix.needsUpdate = true;
    if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
    mazeGroup.add(stemMesh, petalMesh);
  }

  buildStartPad();
  buildFinishGates();
  buildFireflies();
}

function buildStartPad(){
  const spot = startSpot();
  const start = cellPos(spot.c, spot.r);
  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(CELL * 0.36, 32),
    new THREE.MeshStandardMaterial({ color: '#c6ac82', roughness: 0.98 })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(start.x, 0.025, start.z);
  pad.receiveShadow = true;
  mazeGroup.add(pad);

  for (let i = 0; i < 8; i++){
    const a = (i / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.13 + Math.random() * 0.05, 0),
      new THREE.MeshStandardMaterial({ color: '#a9ad9e', roughness: 0.95 })
    );
    stone.position.set(start.x + Math.cos(a) * CELL * 0.47, 0.1, start.z + Math.sin(a) * CELL * 0.47);
    stone.rotation.set(Math.random(), Math.random(), Math.random());
    stone.castShadow = true;
    mazeGroup.add(stone);
  }
}

function buildGateAt(g, index){
  const goal = cellPos(g.c, g.r);
  const gold = new THREE.MeshStandardMaterial({ color: '#e6b44a', metalness: 0.45, roughness: 0.35 });
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.8 });

  // Face the gate across the corridor the racers arrive from.
  const fromBelow = isOpen(g.c, g.r + 1);
  const fromLeft = isOpen(g.c - 1, g.r);
  const gate = new THREE.Group();
  gate.position.set(goal.x, 0, goal.z);
  gate.rotation.y = fromBelow ? 0 : (fromLeft ? Math.PI / 2 : 0);
  mazeGroup.add(gate);

  const postGeo = new THREE.CylinderGeometry(0.075, 0.095, 2.35, 10);
  [-1, 1].forEach((side) => {
    const post = new THREE.Mesh(postGeo, gold);
    post.position.set(side * 0.92, 1.175, 0);
    post.castShadow = true;
    gate.add(post);
  });

  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.075, 10, 28, Math.PI), gold);
  arch.position.set(0, 2.34, 0);
  arch.castShadow = true;
  gate.add(arch);

  const bannerCanvas = makeCanvas(512);
  bannerCanvas.height = 160;
  const bg = bannerCanvas.getContext('2d');
  bg.fillStyle = '#8a3d1c';
  bg.fillRect(0, 0, 512, 160);
  bg.strokeStyle = '#f1c76b';
  bg.lineWidth = 12;
  bg.strokeRect(8, 8, 496, 144);
  bg.fillStyle = '#ffe9b0';
  bg.font = '900 84px Chakra Petch, Inter, sans-serif';
  bg.textAlign = 'center';
  bg.textBaseline = 'middle';
  bg.fillText(state.goals.length > 1 ? `FINISH ${index + 1}` : 'FINISH', 256, 86);
  const bannerTex = new THREE.CanvasTexture(bannerCanvas);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  const bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.75 });
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 0.58), bannerMat);
  banner.position.set(0, 1.92, 0.014);
  gate.add(banner);
  const bannerBack = banner.clone();
  bannerBack.position.z = -0.014;
  bannerBack.rotation.y = Math.PI;
  gate.add(bannerBack);

  const mat = new THREE.MeshBasicMaterial({ color: '#ffd873', transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  const finishRing = new THREE.Mesh(new THREE.RingGeometry(CELL * 0.28, CELL * 0.46, 40), mat);
  finishRing.rotation.x = -Math.PI / 2;
  finishRing.position.set(goal.x, 0.035, goal.z);
  mazeGroup.add(finishRing);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24),
    new THREE.MeshStandardMaterial({ color: '#ffe28a', emissive: '#ffb52e', emissiveIntensity: 0.8, roughness: 0.3 })
  );
  crystal.position.set(goal.x, 1.32, goal.z);
  mazeGroup.add(crystal);
  const glow = { crystal, ring: finishRing, phase: index * 1.7 };

  const light = new THREE.PointLight('#ffcf6b', 2.2, 8);
  light.position.set(goal.x, 2.1, goal.z);
  mazeGroup.add(light);

  // Warm little ground pad under the gate.
  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(CELL * 0.44, 36),
    new THREE.MeshStandardMaterial({ color: '#e9d49b', roughness: 0.9 })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(goal.x, 0.024, goal.z);
  pad.receiveShadow = true;
  mazeGroup.add(pad);

  // Side torches for a finish-line glow.
  [-1, 1].forEach((side) => {
    const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.7, 8), wood);
    torch.position.set(side * 1.15, 0.35, 0.35);
    torch.castShadow = true;
    gate.add(torch);
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#ffb347' })
    );
    flame.position.set(side * 1.15, 0.78, 0.35);
    gate.add(flame);
  });
  return glow;
}

/* One gate at the top middle: the three opening lanes all end at it. */
function buildFinishGates(){
  finishGlow = [];
  (state.goals || []).forEach((g, i) => {
    const glow = buildGateAt(g, i);
    if (glow) finishGlow.push(glow);
  });
}

function buildFireflies(){
  const pts = [];
  const rnd = mulberry32(90210);
  for (let r = 0; r < SIZE; r++){
    for (let c = 0; c < SIZE; c++){
      if (state.maze[r][c] !== 0) continue;
      if (rnd() > 0.2) continue;
      const p = cellPos(c, r);
      fireflyData.push({
        x: p.x + (rnd() - 0.5) * CELL * 0.7,
        y: 0.7 + rnd() * 1.1,
        z: p.z + (rnd() - 0.5) * CELL * 0.7,
        phase: rnd() * Math.PI * 2,
        speed: 0.5 + rnd() * 0.7
      });
    }
  }
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(fireflyData.length * 3);
  fireflyData.forEach((f, i) => {
    positions[i * 3] = f.x;
    positions[i * 3 + 1] = f.y;
    positions[i * 3 + 2] = f.z;
  });
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.11, map: sparkTexture, color: '#ffe9a8', transparent: true,
    opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  });
  fireflies = new THREE.Points(geo, mat);
  mazeGroup.add(fireflies);
}

/* ══════════════════════════════════════════════════════════════
   HERO RIGS — built in ./maze-heroes.js
   ══════════════════════════════════════════════════════════════ */
function makeNameTag(name, color, height){
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.globalAlpha = 0.92;
  g.beginPath();
  g.roundRect ? g.roundRect(10, 12, 236, 40, 18) : g.rect(10, 12, 236, 40);
  g.fill();
  g.globalAlpha = 1;
  g.strokeStyle = 'rgba(255,255,255,.75)';
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = '#ffffff';
  g.font = '800 24px Inter, system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(name.length > 12 ? name.slice(0, 11) + '…' : name, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(0.44, 0.11, 1);
  sprite.position.y = height + 0.16;
  return sprite;
}

function instantiateHero(id, name, color){
  const spec = HERO_BY_ID[id] || HERO_LIST[0];
  const rig = createHeroRig(spec.id, spec.height);
  const tag = makeNameTag(name, color, spec.height + 0.3);
  rig.root.add(tag);
  return { ...rig, tag, height: spec.height };
}

function playIdle(p){
  if (p && p.hero) setHeroMode(p.hero, 'idle');
}

function playRun(p){
  if (p && p.hero) setHeroMode(p.hero, 'run');
}

function playHit(p){
  if (p && p.hero) setHeroMode(p.hero, 'hit');
}

/* ══════════════════════════════════════════════════════════════
   STATE
   ══════════════════════════════════════════════════════════════ */
const state = {
  screen: 'home',
  mode: 'words',
  maze: [],
  goals: [],
  players: [],
  turn: 0,
  busy: false,
  over: false,
  pending: null,
  deck: [],
  lastSentence: '',
  moveBudget: 0,
  loading: false,
  kids: false
};

const DEFAULT_HEROES = ['pirate', 'astronaut', 'robot', 'zombie', 'princess', 'pirate'];
const setup = {
  count: 1,
  kids: false,
  players: Array.from({ length: 6 }, (_, i) => ({ name: `Player ${i + 1}`, hero: DEFAULT_HEROES[i] }))
};

/* ══════════════════════════════════════════════════════════════
   EDITABLE SENTENCE BANK (saved on this device)
   ══════════════════════════════════════════════════════════════ */
const BANK_KEY = 'gpa_maze_sentences_v2';
const bank = {
  words: SENTENCES.words.slice(),
  tenses: SENTENCES.tenses.slice(),
  punjabi: SENTENCES.punjabi.slice()
};
let bankMode = 'words';
try {
  const saved = JSON.parse(localStorage.getItem(BANK_KEY) || 'null');
  ['words', 'tenses', 'punjabi'].forEach((k) => {
    if (saved && Array.isArray(saved[k])) bank[k] = saved[k].filter((x) => x && x.en && x.pa);
  });
} catch {}
function saveBank(){
  try { localStorage.setItem(BANK_KEY, JSON.stringify(bank)); } catch {}
}
function updateCounts(){
  $('countWords').textContent = `${bank.words.length} sentences`;
  $('countTenses').textContent = `${bank.tenses.length} sentences`;
  $('countPunjabi').textContent = `${bank.punjabi.length} sentences`;
}
function syncEditorFields(){
  const paMode = bankMode === 'punjabi';
  $('newA').placeholder = paMode ? 'Punjabi sentence (Gurmukhi)' : 'English sentence';
  $('newB').placeholder = paMode ? 'English meaning' : 'Punjabi answer (Roman)';
  $('newA').classList.toggle('pa', paMode);
  $('newRoman').classList.toggle('hide', !paMode);
  document.querySelector('.editor-add').classList.toggle('pa-mode', paMode);
}
function renderEditor(){
  document.querySelectorAll('.editor-tab').forEach((t) => t.classList.toggle('active', t.dataset.bank === bankMode));
  const list = $('editorList');
  const items = bank[bankMode];
  list.innerHTML = '';
  if (!items.length){
    list.innerHTML = '<p class="editor-empty">Nothing here yet. Add one below.</p>';
    return;
  }
  items.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'editor-row';
    const box = document.createElement('div');
    const main = document.createElement('b');
    main.textContent = bankMode === 'punjabi' ? item.pa : item.en;
    if (bankMode === 'punjabi') main.classList.add('pa');
    const sub = document.createElement('small');
    sub.textContent = bankMode === 'punjabi'
      ? [item.roman, item.en].filter(Boolean).join(' · ')
      : item.pa;
    box.append(main, sub);
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'edit';
    edit.title = 'Edit this line';
    edit.textContent = '✎';
    edit.addEventListener('click', () => startEdit(row, idx));
    const del = document.createElement('button');
    del.type = 'button';
    del.title = 'Remove';
    del.textContent = '✕';
    del.addEventListener('click', () => {
      bank[bankMode].splice(idx, 1);
      saveBank();
      updateCounts();
      renderEditor();
      $('editorMsg').textContent = 'Removed.';
    });
    row.append(box, edit, del);
    list.append(row);
  });
}

/* Tap ✎ on a line and fix the words in place. */
function startEdit(row, idx){
  const item = bank[bankMode][idx];
  const paMode = bankMode === 'punjabi';
  row.innerHTML = '';
  const form = document.createElement('div');
  form.className = 'editor-edit';
  const first = document.createElement('input');
  first.value = paMode ? item.pa : item.en;
  first.placeholder = paMode ? 'Punjabi sentence (Gurmukhi)' : 'English sentence';
  if (paMode) first.className = 'pa';
  const second = document.createElement('input');
  second.value = paMode ? item.en : item.pa;
  second.placeholder = paMode ? 'English meaning' : 'Punjabi answer (Roman)';
  form.append(first, second);
  const roman = document.createElement('input');
  roman.className = 'pa';
  roman.value = item.roman || '';
  roman.placeholder = 'Roman reading (optional)';
  if (paMode) form.append(roman);
  const actions = document.createElement('div');
  actions.className = 'edit-actions';
  const save = document.createElement('button');
  save.type = 'button';
  save.className = 'save';
  save.textContent = 'SAVE';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'cancel';
  cancel.textContent = 'CANCEL';
  actions.append(save, cancel);
  form.append(actions);
  row.append(form);
  cancel.addEventListener('click', renderEditor);
  save.addEventListener('click', () => {
    const a = first.value.trim(), b = second.value.trim();
    if (!a || !b){ $('editorMsg').textContent = 'Both lines are needed.'; return; }
    bank[bankMode][idx] = paMode ? { pa: a, en: b, roman: roman.value.trim() } : { en: a, pa: b };
    saveBank();
    updateCounts();
    renderEditor();
    $('editorMsg').textContent = 'Saved.';
  });
  first.focus();
}

/* ══════════════════════════════════════════════════════════════
   SETUP UI
   ══════════════════════════════════════════════════════════════ */
function renderRacers(){
  const wrap = $('racers');
  wrap.innerHTML = '';
  setup.players.forEach((slot, i) => {
    const row = document.createElement('div');
    row.className = 'racer' + (i >= setup.count ? ' off' : '');

    const dot = document.createElement('i');
    dot.className = 'racer-dot';
    dot.style.background = HERO_BY_ID[slot.hero].color;

    const input = document.createElement('input');
    input.className = 'racer-name';
    input.maxLength = 14;
    input.value = slot.name;
    input.setAttribute('aria-label', `Player ${i + 1} name`);
    input.addEventListener('input', () => { slot.name = input.value; });

    const picks = document.createElement('div');
    picks.className = 'hero-picks';
    HERO_LIST.forEach((hero) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'hero-chip' + (slot.hero === hero.id ? ' selected' : '');
      chip.title = `${hero.label} · ${hero.emoji}`;
      chip.innerHTML = `<span>${hero.emoji}</span>${hero.short}`;
      chip.addEventListener('click', () => {
        const owner = setup.players.findIndex((s, idx) => idx < setup.count && idx !== i && s.hero === hero.id);
        if (owner >= 0){
          const old = setup.players[i].hero;
          setup.players[owner].hero = old;
        }
        setup.players[i].hero = hero.id;
        renderRacers();
      });
      picks.append(chip);
    });

    row.append(dot, input, picks);
    wrap.append(row);
  });
}

document.querySelectorAll('#countPicker button').forEach((btn) => {
  btn.addEventListener('click', () => {
    setup.count = Number(btn.dataset.count);
    document.querySelectorAll('#countPicker button').forEach((b) => b.classList.toggle('selected', b === btn));
    renderRacers();
    $('homeMsg').textContent = '';
  });
});
renderRacers();

/* ══════════════════════════════════════════════════════════════
   PLAYERS
   ══════════════════════════════════════════════════════════════ */
function disposePlayers(){
  state.players.forEach((p) => {
    if (p.shadow){
      scene.remove(p.shadow);
      p.shadow.geometry.dispose();
      p.shadow.material.dispose();
    }
    if (p.hero) disposeHeroRig(p.hero);
    if (p.root){
      scene.remove(p.root);
      p.root.traverse((o) => {
        if (o.isSprite && o.material){
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      });
    }
  });
  state.players = [];
}

async function createPlayers(){
  const specs = setup.players.slice(0, setup.count);
  // two racers cannot be the same hero, so a sixth slot borrows one hero of
  // its own from the list before falling back to a repeat
  const picking = specs.map((s) => s.hero);
  specs.forEach((s, i) => {
    if (picking.indexOf(s.hero) !== i){
      const free = HERO_LIST.find((h) => !picking.slice(0, i).includes(h.id) && !picking.slice(i + 1).includes(h.id));
      if (free) picking[i] = free.id;
    }
  });
  const built = [];
  for (let i = 0; i < specs.length; i++){
    const slot = specs[i];
    const heroId = HERO_BY_ID[picking[i]] ? picking[i] : HERO_LIST[i % HERO_LIST.length].id;
    const spec = HERO_BY_ID[heroId];
    const name = (slot.name || '').trim() || `Player ${i + 1}`;
    const hero = await instantiateHero(heroId, name, spec.color);
    hero.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(hero.root);

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({ map: blobTexture, transparent: true, opacity: 0.4, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(hero.root.position.x, 0.03, hero.root.position.z);
    scene.add(shadow);

    // Stand in the start plaza, facing down the centre lane.
    const spot = startSpot();
    const dir = spot.dir;
    let run = 0;
    {
      let cc = spot.c, rr = spot.r;
      while (isOpen(cc + DIRS[dir].dc, rr + DIRS[dir].dr) && run < 10){
        cc += DIRS[dir].dc;
        rr += DIRS[dir].dr;
        run += 1;
      }
    }
    const yaw = Math.atan2(DIRS[dir].dc, DIRS[dir].dr);
    const start = cellPos(spot.c, spot.r);
    // Line the racers up shoulder to shoulder, the hero on turn in the middle.
    const spread = 0.55;
    const side = (i - (specs.length - 1) / 2) * spread;
    // A group-photo arc, so nobody hides behind a neighbour.
    const back = Math.abs(side) * 0.5;
    hero.root.position.set(
      start.x + DIRS[dir].dr * side - DIRS[dir].dc * back,
      0,
      start.z - DIRS[dir].dc * side - DIRS[dir].dr * back
    );
    // Face down the runway at the start line, like the artwork's line-up.
    hero.root.rotation.y = yaw;

    const p = {
      name, heroId, color: spec.color, hero, root: hero.root,
      c: spot.c, r: spot.r, dir, yaw, targetYaw: yaw,
      history: [{ c: spot.c, r: spot.r }], startChosen: false,
      correct: 0, wrong: 0, streak: 0, power: 0, score: 0,
      motion: null, shadow, bobPhase: Math.random() * Math.PI * 2,
      startShot: Math.max(2.7, run * CELL - 1.0),
      finished: false
    };
    built.push(p);
  }
  state.players = built;
  state.players.forEach((p) => playIdle(p));
}

function activePlayer(){
  return state.players[state.turn] || null;
}

/* ══════════════════════════════════════════════════════════════
   GAME FLOW
   ══════════════════════════════════════════════════════════════ */
function shuffle(list){
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function toast(msg, big){
  const el = $('toast');
  el.textContent = msg;
  el.classList.toggle('big', !!big);
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), big ? 2400 : 1900);
}
function setHint(html){ $('hintbar').innerHTML = html; }

function startTurn(immediate){
  const p = activePlayer();
  if (!p) return;
  state.busy = false;
  state.pending = null;
  updateHUD();
  syncControls();
  setHint('');
  if (!immediate) toast(`${p.name}'s turn`);
  if (immediate){
    // Open behind the line-up looking down the runway: screen left is the
    // racer's left, so LEFT / STRAIGHT / RIGHT match what the player sees.
    const d = DIRS[p.dir];
    const bound = (SIZE * CELL) / 2 - 0.7;
    lookTarget.set(p.root.position.x + d.dc * 2.6, 0.9, p.root.position.z + d.dr * 2.6);
    camera.position.set(
      THREE.MathUtils.clamp(p.root.position.x - d.dc * 3.4, -bound, bound),
      4.6,
      THREE.MathUtils.clamp(p.root.position.z - d.dr * 3.4, -bound, bound)
    );
    camera.lookAt(lookTarget);
  }
  const exits = exitDirs(p);
  if (exits.length && !exits.includes(p.dir)) setFacing(p, exits[0]);
  // The opening call of the race: left, straight or right out of the plaza.
  if (!state.kids && !p.startChosen && p.history.length === 1 && exits.length >= 2){
    openDirChoice(p, exits, false, true);
    return;
  }
  if (state.kids){
    setHint(`<b>${escapeHTML(p.name)}</b> · tap RUN to answer & race`);
  } else {
    // The two steps were taken, so the next turn opens straight on its
    // sentence: answer it and this racer gets the same two steps.
    askQuestion();
  }
  syncControls();
}

async function startGame(){
  if (state.loading) return;
  if (!bank[state.mode].length){
    $('homeMsg').textContent = 'Add at least one sentence or tense first — tap EDIT · TEACHER.';
    return;
  }
  $('homeMsg').textContent = '';
  state.loading = true;
  $('btnStart').disabled = true;
  $('btnStart').textContent = 'LOADING HEROES…';

  try {
        disposePlayers();
    state.kids = !!setup.kids;
    if (state.kids){
      const kidMaze = buildKidsMaze();
      state.maze = kidMaze.grid;
      state.goals = [kidMaze.goal];
    } else {
      state.maze = nextMaze();
      state.goals = GOALS.map((g) => ({ c: g.c, r: g.r }));
    }
    $('play').classList.toggle('kids', state.kids);
    state.over = false;
    state.busy = false;
    state.choosing = false;
    dirPick = null;
    $('dirBar').classList.remove('show');
    state.pending = null;
    state.walk = null;
    state.deck = [];
    state.lastSentence = '';
    state.turn = 0;
    $('result').classList.remove('show');
    $('qmodal').classList.remove('show');
    $('powerModal').classList.remove('show');
    $('btnPower').classList.remove('ready');
    buildMazeMeshes();
    await createPlayers();
    showScreen('play');
    buildPlayerCards();
    resizeRenderer();
    camIntro = 1;
    startTurn(true);
    if (state.kids) toast('Easy path · follow the road to the gate', true);
    updateMinimap();
  } catch (err) {
    console.error('Could not start the race:', err);
    $('homeMsg').textContent = 'Could not load the heroes. Check the connection and try again.';
  } finally {
    state.loading = false;
    $('btnStart').disabled = false;
    $('btnStart').textContent = 'START THE RACE →';
  }
}

function syncControls(){
  const p = activePlayer();
  const busy = state.busy || state.over || state.choosing || !p;
  document.querySelectorAll('.pad-btn[data-act]').forEach((b) => { b.disabled = busy; });
  const backBtn = $('btnBack');
  if (backBtn) backBtn.disabled = busy || !p || p.history.length < 2;
  const ready = !!p && p.power > 0 && !busy && state.players.length > 1;
  const powerBtn = $('btnPower');
  powerBtn.disabled = !ready;
  powerBtn.classList.toggle('ready', ready);
  $('powerCount').textContent = p ? p.power : 0;
}

/* Cells the racer could step into from where they stand, ignoring the cell
   they just came from (they never walk back unless it is a dead end). */
function exitDirs(p){
  const back = p.history.length > 1 ? p.history[p.history.length - 2] : null;
  const out = [];
  let backDir = -1;
  for (let k = 0; k < 4; k++){
    const dc = DIRS[k].dc, dr = DIRS[k].dr;
    const c = p.c + dc, r = p.r + dr;
    if (!isOpen(c, r)) continue;
    if (back && back.c === c && back.r === r){ backDir = k; continue; }
    out.push(k);
  }
  // A hedge pocket is not a trap: the racer turns round and walks back out of
  // it, spending the steps, rather than standing in it forever.
  if (!out.length && !state.kids && backDir >= 0) out.push(backDir);
  return out;
}

function setFacing(p, dir){
  p.dir = dir;
  p.targetYaw = Math.atan2(DIRS[dir].dc, DIRS[dir].dr);
}

/* At the start of a turn the racer stops: if the path forks, the player picks
   the way; a single open path is followed automatically. */
let dirPick = null;
/* One-shot: set when the player answers a fork, so the run actually leaves the
   junction before the bar can ask again at the same cell. */
let pickedHere = false;

/* The fork bar: three buttons docked along the bottom, maze left visible. */
function openDirChoice(p, exits, resume, opening){
  if (state.kids) return;
  state.choosing = true;
  state.busy = true;
  syncControls();
  let map = { left: (p.dir + 3) % 4, straight: p.dir, right: (p.dir + 1) % 4 };
  // If the racer is facing off the road (after a knock-back), spin them to the
  // heading that covers the most open lanes, so every lane has a live button.
  if (exits.some((d) => d !== map.left && d !== map.straight && d !== map.right)){
    let best = p.dir, bestScore = -1;
    exits.forEach((d) => {
      const score = [d, (d + 3) % 4, (d + 1) % 4].filter((x) => exits.includes(x)).length;
      if (score > bestScore){ bestScore = score; best = d; }
    });
    p.dir = best;
    p.targetYaw = Math.atan2(DIRS[best].dc, DIRS[best].dr);
    map = { left: (best + 3) % 4, straight: best, right: (best + 1) % 4 };
  }
  dirPick = { p, map, exits, resume: !!resume };
  $('dirWho').textContent = opening
    ? `${p.name.toUpperCase()} · 3 PATHS · PICK ONE`
    : `${p.name.toUpperCase()} · WHICH WAY?`;
  document.querySelectorAll('#dirBar .dir-btn').forEach((b) => {
    const dir = map[b.dataset.dir];
    const ok = exits.includes(dir);
    b.disabled = !ok;
    b.classList.toggle('on', b.dataset.dir === 'straight' && ok);
  });
  $('dirBar').classList.add('show');
  setHint(opening
    ? `<b>${escapeHTML(p.name)}</b> · left, straight or right?`
    : `<b>${escapeHTML(p.name)}</b> · choose the path`);
}

function pickDirection(which){
  if (!dirPick) return;
  const { p, map, exits, resume } = dirPick;
  const dir = map[which];
  if (!exits.includes(dir)) return;
  if (p.history.length === 1) p.startChosen = true;
  dirPick = null;
  pickedHere = true;
  $('dirBar').classList.remove('show');
  state.choosing = false;
  setFacing(p, dir);
  updateMinimap();
  setHint(`<b>${escapeHTML(p.name)}</b> · ${which.toUpperCase()}`);
  // A path call is steering, not a fresh turn: it spends the steps already
  // left this turn, so a player can never keep choosing and walking forever.
  // Only the opening call of the race, which came before any steps, seeds it.
  if ((state.moveBudget || 0) <= 0) state.moveBudget = 2;
  advanceRun(p);
}

/* Ask for a path only where the road really splits: three ways, or a corner
   where straight is closed. A fork that still runs straight ahead is followed
   automatically, so the bar stays rare and the racing stays smooth. */
function choiceNeeded(p, exits){
  if (state.kids) return false;
  // The opening call is already made: race out of the plaza the way they chose.
  if (p.startChosen && p.history.length === 1 && exits.includes(p.dir)) return false;
  // Every real fork asks, not just the crossroad ones: a T where the straight
  // lane runs on still has a left or right worth choosing.
  return exits.length >= 2;
}

function autoDir(p, exits){
  return exits.includes(p.dir) ? p.dir : exits[0];
}

/* Spend the racer's remaining steps, stopping only at a real choice. */
function advanceRun(p){
  if (!p || state.over) return;
  if (atGoal(p)){ finish(p); return; }
  const budget = state.moveBudget || 0;
  const exits = exitDirs(p);
  if (!exits.length){ endTurn(); return; }

  // Steps used up: hand over, and ask the next path only when they set off.
  if (budget <= 0){ endTurn(); return; }

  // The lane they just picked is settled for this cell. Without this the bar
  // re-opened on the same three-lane junction forever, and since choosing
  // keeps the game busy, RUN and the turn buttons never came back.
  const justChosen = pickedHere;
  pickedHere = false;

  if (!justChosen && choiceNeeded(p, exits)){ openDirChoice(p, exits, true); return; }

  const go = autoDir(p, exits);
  if (go !== p.dir) setFacing(p, go);

  const cells = forwardCells(p, budget);
  if (!cells.length){
    // Hedge dead ahead with nowhere to step: pass the turn on rather than
    // recursing into this same frame, which overflowed the stack and left
    // every button disabled with no way back.
    endTurn();
    return;
  }

  state.moveBudget = budget - cells.length;
  state.busy = true;
  syncControls();
  runPlayer(p, cells, () => {
    if (state.over) return;
    if (atGoal(p)){ finish(p); return; }
    const outs = exitDirs(p);
    if (!outs.length){ endTurn(); return; }
    if ((state.moveBudget || 0) <= 0){ endTurn(); return; }
    if (choiceNeeded(p, outs)){ openDirChoice(p, outs, true); return; }
    const next = autoDir(p, outs);
    if (next !== p.dir) setFacing(p, next);
    advanceRun(p);
  });
}

/* Move up to `max` cells straight ahead, but stop at a fork, at a corner or
   at the finish, so every decision is the player's. */
function forwardCells(p, max){
  const cells = [];
  let c = p.c, r = p.r;
  const dir = p.dir;
  const d = DIRS[dir];
  while (cells.length < max){
    const nc = c + d.dc, nr = r + d.dr;
    if (!isOpen(nc, nr)) break;
    c = nc; r = nr;
    cells.push({ c, r });
    if (isGoalCell(c, r)) break;
    const outs = [];
    for (let k = 0; k < 4; k++){
      const ex = c + DIRS[k].dc, ey = r + DIRS[k].dr;
      if (!isOpen(ex, ey)) continue;
      if (ex === c - d.dc && ey === r - d.dr) continue;
      outs.push(k);
    }
    if (outs.length !== 1) break;      // fork (or dead end) — ask next turn
    if (outs[0] !== dir) break;        // corridor bends — turn next turn
  }
  return cells;
}

function turnPlayer(action){
  if (state.busy || state.over || state.choosing) return;
  const p = activePlayer();
  if (!p) return;
  p.dir = (p.dir + (action === 'left' ? 3 : 1)) % 4;
  p.targetYaw = Math.atan2(DIRS[p.dir].dc, DIRS[p.dir].dr);
  const open = isOpen(p.c + DIRS[p.dir].dc, p.r + DIRS[p.dir].dr);
  setHint(`${escapeHTML(p.name)} · ${action === 'left' ? '⟲' : '⟳'}`);
  if (!open) toast('Hedge ahead');
  updateMinimap();
}

/* Kids mode: one friendly step back down the path, no question needed. */
function dirToCell(p, cell){
  const dc = Math.sign(cell.c - p.c), dr = Math.sign(cell.r - p.r);
  const k = DIRS.findIndex((d) => d.dc === dc && d.dr === dr);
  return k < 0 ? p.dir : k;
}
function stepBack(){
  const p = activePlayer();
  if (!p || state.busy || state.over || state.choosing) return;
  if (p.history.length < 2){ toast('This is the start of the path'); return; }
  const prev = p.history[p.history.length - 2];
  p.history.pop();
  setFacing(p, dirToCell(p, prev));
  state.busy = true;
  syncControls();
  runPlayer(p, [prev], () => {
    state.busy = false;
    syncControls();
    updateMinimap();
    toast('One step back ↩');
  });
}

function askQuestion(){
  if (state.busy || state.over || state.choosing) return;
  const p = activePlayer();
  if (!p) return;
  const d = DIRS[p.dir];
  if (!isOpen(p.c + d.dc, p.r + d.dr)){
    setHint(`<b>${escapeHTML(p.name)}</b> · hedge ahead`);
    toast('That way is closed');
    return;
  }

  state.busy = true;
  state.pending = { player: p };
  syncControls();

  const item = nextSentence();
  const spec = HERO_BY_ID[p.heroId];
  const punjabi = state.mode === 'punjabi';
  $('qWho').textContent = `${p.name.toUpperCase()} · ${spec.label} · ${punjabi ? 'SAY IT IN ENGLISH' : 'SAY IT IN PUNJABI'}`;
  $('qSentence').textContent = punjabi ? item.pa : item.en;
  $('qSentence').classList.toggle('pa', punjabi);
  $('qRoman').textContent = punjabi ? (item.roman || '') : '';
  $('qAnswerText').textContent = punjabi ? item.en : item.pa;
  $('qAnswer').querySelector('small').textContent = punjabi ? 'ENGLISH ANSWER' : 'ROMAN PUNJABI ANSWER';
  $('qAnswer').hidden = true;
  $('btnReveal').textContent = 'SHOW ANSWER';
  const dots = $('qStreak').querySelectorAll('i');
  dots.forEach((dot, i) => dot.classList.toggle('on', i < p.streak));
  $('qmodal').classList.add('show');
}

function nextSentence(){
  if (!state.deck.length){
    state.deck = shuffle(bank[state.mode]);
    if (state.deck.length > 1 && state.deck[state.deck.length - 1].en === state.lastSentence){
      const tmp = state.deck.pop();
      state.deck.unshift(tmp);
    }
  }
  const item = state.deck.pop();
  state.lastSentence = item.en;
  return item;
}

function resolveQuestion(ok){
  if (!state.pending) return;
  const p = state.pending.player;
  state.pending = null;
  $('qmodal').classList.remove('show');

  if (!ok){
    p.wrong += 1;
    p.streak = 0;
    updateHUD();
    state.busy = true;
    syncControls();
    const kinds = ['dragon', 'bolt', 'sword'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    // Wind-up: red danger wash, the world holds its breath, then the strike lands.
    dangerFlash(860);
    timeScale = 0.55;
    playHit(p);
    setTimeout(() => {
      if (state.over){ state.busy = false; syncControls(); return; }
      timeScale = 1;
      strike(p, kind, () => {
        const cells = computeBack(p, 2);
        if (!cells.length){
          toast('No room to fall back', false);
          state.busy = false;
          endTurn();
          return;
        }
        tossPlayer(p, cells, () => {
          state.busy = false;
          toast(`↩ ${p.name} · 2 steps back`);
          endTurn();
        });
      });
    }, 360);
    return;
  }

  p.correct += 1;
  p.streak += 1;
  p.score += 10;
  let awarded = false;
  if (p.streak >= 3){
    p.streak = 0;
    p.power += 1;
    awarded = true;
  }
  updateHUD();
  toast(awarded ? `⚡ ${p.name} earned a POWER!` : 'Correct! +10', awarded);
  if (awarded){
    const at = p.root.position.clone().setY(1.1);
    spawnBurst(at, ['#ffd76a', '#ffe9b0', '#ffb347', '#ffffff'], 46);
    shockRing(new THREE.Vector3(p.root.position.x, 0, p.root.position.z), '#ffd873', 0.85);
    screenFlash('rgba(255,214,110,.75)');
    cameraShake = Math.max(cameraShake, 0.5);
  }

  // One sentence buys exactly two steps: say it, walk two tiles, and the next
  // racer takes the line.
  state.moveBudget = 2;
  state.busy = true;
  syncControls();
  advanceRun(p);
}

function endTurn(){
  if (state.over) return;
  state.busy = false;
  state.turn = (state.turn + 1) % state.players.length;
  startTurn(false);
}

function finish(winner){
  state.over = true;
  state.busy = true;
  state.pending = null;
  winner.score += 50;
  winner.finished = true;
  updateHUD();
  syncControls();
  setHint(`🏁 <b>${escapeHTML(winner.name)}</b>`);
  toast(`🏆 ${winner.name} wins the race!`, true);
  cameraShake = 0.5;
  if (winner.hero) setHeroMode(winner.hero, 'cheer');
  spawnBurst(winner.root.position.clone().setY(1.2), ['#ffd76a', '#ff8f4d', '#6ee7b7', '#8ecbff', '#ff9ec4'], 60);
  shockRing(new THREE.Vector3(winner.root.position.x, 0, winner.root.position.z), '#ffd873', 1);
  screenFlash('rgba(255,235,160,.8)');
  setTimeout(() => {
    spawnBurst(winner.root.position.clone().setY(1.6), ['#ffd76a', '#ffffff', '#8ecbff'], 44);
  }, 240);
  setTimeout(() => showResult(winner), 850);
}

function showResult(winner){
  $('resultKicker').textContent = 'RACE FINISHED';
  $('resultTitle').textContent = `${winner.name} wins!`;
  $('resultSub').textContent = state.goals.length > 1
    ? `First to one of the ${state.goals.length} gates wins.`
    : 'First to the gate wins.';
  const rows = $('resultRows');
  rows.innerHTML = '';
  const maxDist = (SIZE - 2) + (SIZE - 2);
  const ranked = state.players.slice().sort((a, b) => {
    if (a === winner) return -1;
    if (b === winner) return 1;
    const da = nearestGoal(a).dist;
    const db = nearestGoal(b).dist;
    return da / maxDist - db / maxDist;
  });
  ranked.forEach((p, idx) => {
    const row = document.createElement('div');
    row.className = 'result-row' + (p === winner ? ' win' : '');
    const medal = ['🥇', '🥈', '🥉'][idx] || `${idx + 1}.`;
    row.innerHTML = `<i style="background:${p.color}"></i>
      <div><b>${medal} ${escapeHTML(p.name)}</b><br><small>${HERO_BY_ID[p.heroId].label} · ${p.correct} correct · ${p.wrong} hit</small></div>
      <span>${p.score}</span>`;
    rows.appendChild(row);
  });
  $('result').classList.add('show');
}

function escapeHTML(str){
  return String(str).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

/* ══════════════════════════════════════════════════════════════
   MOVEMENT
   ══════════════════════════════════════════════════════════════ */
function startMotion(p, motion){
  p.motion = motion;
}

function runPlayer(p, cells, done){
  playRun(p);
  startMotion(p, {
    type: 'walk', cells, idx: 0, speed: RUN_SPEED, t: 0, done
  });
}

function tossPlayer(p, cells, done){
  if (!cells.length){
    p.root.position.y = 0;
    if (done) done();
    return;
  }
  const from = p.root.position.clone();
  const to = cellPos(cells[cells.length - 1].c, cells[cells.length - 1].r);
  playHit(p);
  startMotion(p, {
    type: 'toss', cells, t: 0,
    dur: Math.max(0.5, cells.length * 0.26),
    from, to, done
  });
}

function computeBack(p, n){
  const cells = [];
  let list = p.history.slice();
  for (let i = 0; i < n && list.length > 1; i++){
    const cell = list[list.length - 2];
    list = list.slice(0, list.length - 1);
    cells.push(cell);
  }
  p.history = list;
  return cells;
}

function updatePlayerMotion(p, dt){
  const mo = p.motion;
  if (!mo) return;

  if (mo.type === 'walk'){
    mo.t = (mo.t || 0) + dt;
    // Gentle ramp-in, so a run eases away instead of snapping into top speed.
    const ramp = Math.min(1, 0.42 + mo.t * 2.4);
    let budget = dt * mo.speed * ramp;
    let guard = 0;
    while (budget > 0.0001 && mo.idx < mo.cells.length && guard++ < 12){
      const target = cellPos(mo.cells[mo.idx].c, mo.cells[mo.idx].r);
      const dx = target.x - p.root.position.x;
      const dz = target.z - p.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.004){
        const cell = mo.cells[mo.idx++];
        p.c = cell.c; p.r = cell.r;
        const last = p.history[p.history.length - 1];
        if (!last || last.c !== cell.c || last.r !== cell.r) p.history.push({ c: cell.c, r: cell.r });
        updateMinimap();
        if (isGoalCell(p.c, p.r)){ mo.idx = mo.cells.length; break; }
        continue;
      }
      const step = Math.min(budget, dist);
      p.root.position.x += (dx / dist) * step;
      p.root.position.z += (dz / dist) * step;
      p.targetYaw = Math.atan2(dx, dz);
      budget -= step;
      if (step >= dist - 0.004){
        const cell = mo.cells[mo.idx++];
        p.c = cell.c; p.r = cell.r;
        const last = p.history[p.history.length - 1];
        if (!last || last.c !== cell.c || last.r !== cell.r) p.history.push({ c: cell.c, r: cell.r });
        updateMinimap();
        if (isGoalCell(p.c, p.r)){ mo.idx = mo.cells.length; break; }
      }
    }
    if (mo.idx >= mo.cells.length){
      p.motion = null;
      p.root.position.y = 0;
      playIdle(p);
      updateMinimap();
      if (mo.done) mo.done();
    }
    return;
  }

  if (mo.type === 'toss'){
    mo.t += dt;
    const k = Math.min(1, mo.t / mo.dur);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    p.root.position.x = mo.from.x + (mo.to.x - mo.from.x) * e;
    p.root.position.z = mo.from.z + (mo.to.z - mo.from.z) * e;
    p.root.position.y = Math.sin(Math.PI * k) * 0.78;
    p.root.rotation.x = -Math.PI * 2 * e;
    p.root.rotation.z = 0.3 * Math.sin(Math.PI * k * 2) * (1 - k);
    if (k >= 1){
      p.root.position.y = 0;
      p.root.rotation.x = 0;
      p.root.rotation.z = 0;
      const cells = mo.cells;
      const last = cells[cells.length - 1];
      p.c = last.c;
      p.r = last.r;
      p.motion = null;
      playIdle(p);
      dustBurst(p.root.position);
      updateMinimap();
      if (mo.done) mo.done();
    }
  }
}

/* ══════════════════════════════════════════════════════════════
   STRIKE EFFECTS
   ══════════════════════════════════════════════════════════════ */
let cameraShake = 0;
let timeScale = 1;
const fxList = [];
const particles = [];

/* Persistent impact lights: reusing two lights avoids a shader rebuild
   on every strike, which used to stutter the frame. */
const fxWarmLight = new THREE.PointLight('#ffce7a', 0, 16);
const fxCooLight = new THREE.PointLight('#bfe9ff', 0, 16);
scene.add(fxWarmLight, fxCooLight);
let fxWarmLevel = 0;
let fxCooLevel = 0;

function dangerFlash(ms = 700){
  const el = $('danger');
  if (!el) return;
  el.classList.add('on');
  clearTimeout(dangerFlash._t);
  dangerFlash._t = setTimeout(() => el.classList.remove('on'), ms);
}

function screenFlash(color){
  const el = $('flash');
  if (!el) return;
  el.style.background = `radial-gradient(95% 75% at 50% 55%, ${color}, rgba(255,255,255,0) 68%)`;
  el.classList.add('on');
  clearTimeout(screenFlash._t);
  screenFlash._t = setTimeout(() => el.classList.remove('on'), 95);
}

function spawnBurst(pos, palette, count = 26){
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const vels = [];
  const col = new THREE.Color();
  for (let i = 0; i < count; i++){
    positions[i * 3] = pos.x + (Math.random() - 0.5) * 0.3;
    positions[i * 3 + 1] = pos.y + (Math.random() - 0.5) * 0.3;
    positions[i * 3 + 2] = pos.z + (Math.random() - 0.5) * 0.3;
    col.set(palette[Math.floor(Math.random() * palette.length)]);
    colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
    const a = Math.random() * Math.PI * 2;
    const up = 1 + Math.random() * 3.5;
    const sp = 1.2 + Math.random() * 3.2;
    vels.push({ x: Math.cos(a) * sp, y: up, z: Math.sin(a) * sp });
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.16, map: sparkTexture, vertexColors: true, transparent: true,
    opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  particles.push({ points: pts, vels, life: 0, max: 0.95 });
}

function dustBurst(pos){
  spawnBurst(new THREE.Vector3(pos.x, 0.16, pos.z), ['#d9c19a', '#b98f60', '#efe0c2'], 18);
}

/* Dragon breath: a hot cone of embers where the racer is standing. */
function fireBreath(pos){
  spawnBurst(new THREE.Vector3(pos.x, 1.5, pos.z), ['#ffd166', '#ff8a3d', '#ff4d1f', '#ffe9b0'], 46);
  spawnBurst(new THREE.Vector3(pos.x, 0.85, pos.z), ['#ff7a2f', '#ffb347', '#fff2cc'], 30);
  shockRing(new THREE.Vector3(pos.x, 0, pos.z), '#ffb347', 1.4);
  fxWarmLight.position.set(pos.x, 2.2, pos.z);
  fxWarmLevel = Math.max(fxWarmLevel, 12);
}

function shockRing(pos, color, strength = 1){
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.24, 40), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(pos.x, 0.09, pos.z);
  scene.add(ring);
  fxList.push({ kind: 'ring', mesh: ring, mat, t: 0, dur: 0.75, strength });
}

function makeDragon(){
  const group = new THREE.Group();
  const hide = new THREE.MeshStandardMaterial({ color: '#8d2430', roughness: 0.45, metalness: 0.12, emissive: '#2a0509', emissiveIntensity: 0.6 });
  const hideLight = new THREE.MeshStandardMaterial({ color: '#b8454a', roughness: 0.42, metalness: 0.1, emissive: '#2d0709', emissiveIntensity: 0.5 });
  const belly = new THREE.MeshStandardMaterial({ color: '#e7b374', roughness: 0.62 });
  const membrane = new THREE.MeshStandardMaterial({
    color: '#6d1a24', roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide, transparent: true, opacity: 0.96,
    emissive: '#240509', emissiveIntensity: 0.5
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#ffe86a' });
  const toothMat = new THREE.MeshBasicMaterial({ color: '#fff7e2' });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 18), hide);
  body.scale.set(0.92, 0.8, 1.55);
  group.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 14), belly);
  chest.scale.set(0.62, 0.55, 1.02);
  chest.position.set(0, -0.22, 0.18);
  group.add(chest);

  const neck = new THREE.Group();
  neck.position.set(0, 0.18, 0.5);
  group.add(neck);
  const neckMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.3, 8, 16), hide);
  neckMesh.rotation.x = 1.05;
  neckMesh.position.set(0, 0.12, 0.12);
  neck.add(neckMesh);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 16), hideLight);
  head.scale.set(1, 0.92, 1.1);
  head.position.set(0, 0.32, 0.36);
  neck.add(head);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 12), hideLight);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.24, 0.72);
  neck.add(snout);

  const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.4, 10), hide);
  jaw.rotation.x = Math.PI / 2;
  jaw.position.set(0, 0.1, 0.66);
  neck.add(jaw);

  for (let i = 0; i < 3; i++){
    [-1, 1].forEach((side) => {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.1, 5), toothMat);
      tooth.position.set(side * 0.085, 0.16, 0.55 + i * 0.06);
      tooth.rotation.x = Math.PI;
      neck.add(tooth);
    });
  }

  [-1, 1].forEach((side) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.46, 8), hide);
    horn.position.set(side * 0.17, 0.58, 0.22);
    horn.rotation.z = side * 0.38;
    horn.rotation.x = -0.25;
    neck.add(horn);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), eyeMat);
    eye.position.set(side * 0.145, 0.35, 0.58);
    neck.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.1), hide);
    brow.position.set(side * 0.15, 0.44, 0.54);
    brow.rotation.z = side * 0.3;
    neck.add(brow);
  });

  for (let i = 0; i < 7; i++){
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08 - i * 0.007, 0.26 - i * 0.02, 5), hide);
    spike.position.set(0, 0.42 - i * 0.045, 0.34 - i * 0.26);
    spike.rotation.x = -0.45;
    group.add(spike);
  }

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(0.4, 0.42, 1.0, 0.55, 1.45, 0.3);
  wingShape.lineTo(1.18, 0.02);
  wingShape.lineTo(1.32, -0.3);
  wingShape.lineTo(0.86, -0.22);
  wingShape.lineTo(0.92, -0.55);
  wingShape.lineTo(0.42, -0.3);
  wingShape.lineTo(0, 0);
  const wingGeo = new THREE.ShapeGeometry(wingShape, 12);
  const wings = [];
  [-1, 1].forEach((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.26, 0.34, 0.05);
    pivot.rotation.y = side > 0 ? 0 : Math.PI;
    const wing = new THREE.Mesh(wingGeo, membrane);
    pivot.add(wing);
    const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, 1.3, 6), hide);
    bone.rotation.z = Math.PI / 2;
    bone.position.set(0.62, 0.12, 0.01);
    pivot.add(bone);
    group.add(pivot);
    wings.push(pivot);
  });

  const tail = new THREE.Group();
  tail.position.set(0, 0.02, -0.9);
  group.add(tail);
  for (let i = 0; i < 3; i++){
    const seg = new THREE.Mesh(new THREE.ConeGeometry(0.22 - i * 0.055, 0.75, 8), hide);
    seg.rotation.x = -Math.PI / 2;
    seg.position.set(0, 0.02 * i, -i * 0.6);
    tail.add(seg);
  }
  const spade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 5), hideLight);
  spade.rotation.x = -Math.PI / 2;
  spade.position.set(0, 0.04, -1.85);
  spade.scale.set(1.5, 1, 0.4);
  tail.add(spade);

  [-1, 1].forEach((side) => {
    [[0.45, 0.5], [-0.35, 0.55]].forEach(([z, len]) => {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, len, 6, 10), hide);
      leg.position.set(side * 0.34, -0.5, z * 0.9);
      leg.rotation.z = side * 0.18;
      group.add(leg);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 6), hideLight);
      claw.position.set(side * 0.36, -0.74, z * 0.9 + 0.06);
      claw.rotation.x = Math.PI;
      group.add(claw);
    });
  });

  const glow = new THREE.PointLight('#ff7a35', 5, 7);
  glow.position.set(0, 0.2, 1.0);
  group.add(glow);

  group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  group.scale.setScalar(1.05);
  return { group, wings, tail, neck };
}

function strike(target, kind, onImpact){
  const pos = new THREE.Vector3(target.root.position.x, 1.0, target.root.position.z);
  cameraShake = Math.max(cameraShake, 0.45);
  const cool = kind === 'bolt';
  const go = () => {
    spawnBurst(pos, cool ? ['#bff0ff', '#7fd6ff', '#ffffff', '#9be8ff'] : ['#ffd166', '#ff8a3d', '#ffe9b0', '#ffffff'], 54);
    spawnBurst(new THREE.Vector3(pos.x, 0.35, pos.z), ['#fff4d0', '#ffffff', '#ff9a4d'], 26);
    dustBurst(pos);
    shockRing(new THREE.Vector3(pos.x, 0, pos.z), cool ? '#9be8ff' : '#ffd27a', 1);
    shockRing(new THREE.Vector3(pos.x, 0, pos.z), cool ? '#eaf9ff' : '#fff0b8', 0.55);
    screenFlash(cool ? 'rgba(150,225,255,.85)' : 'rgba(255,226,150,.9)');
    cameraShake = Math.max(cameraShake, 1.35);
    timeScale = 0.32;
    if (cool){
      fxCooLight.position.set(pos.x, 2.6, pos.z);
      fxCooLevel = 12;
    } else {
      fxWarmLight.position.set(pos.x, 2.4, pos.z);
      fxWarmLevel = 10;
    }
    if (onImpact) onImpact();
  };

  if (kind === 'dragon'){
    const { group, wings, tail, neck } = makeDragon();
    const dd = DIRS[target.dir] || DIRS[2];
    const start = new THREE.Vector3(
      pos.x + dd.dc * 10.5 - dd.dr * 1.4,
      3.6,
      pos.z + dd.dr * 10.5 + dd.dc * 1.4
    );
    group.position.copy(start);
    group.lookAt(pos.x, 1.1, pos.z);
    scene.add(group);
    toast('🐉 DRAGON STRIKE!', true);
    fxList.push({
      kind: 'dragon', group, wings, tail, neck, dd, t: 0, dur: 2.0, start, target: pos, impacted: false,
      onImpact: () => { fireBreath(pos); go(); }
    });
    return;
  }

  if (kind === 'bolt'){
    toast('⚡ STORM STRIKE!', true);
    const geo = new THREE.BufferGeometry();
    const mat = new THREE.LineBasicMaterial({ color: '#cfeeff', transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
    const positions = new Float32Array(11 * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const line = new THREE.Line(geo, mat);
    scene.add(line);
    fxCooLight.position.set(pos.x, 2.8, pos.z);
    fxCooLevel = 10;
    fxList.push({ kind: 'bolt', line, mat, t: 0, dur: 0.9, pos, impacted: false, onImpact: go, nextFlicker: 0 });
    return;
  }

  toast('⚔️ BLADE STRIKE!', true);
  const pivot = new THREE.Group();
  pivot.position.copy(pos);
  const bladeMat = new THREE.MeshStandardMaterial({ color: '#eef8ff', metalness: 0.85, roughness: 0.18, emissive: '#8ec8ff', emissiveIntensity: 0.55 });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.7, 0.035), bladeMat);
  blade.position.y = 0.85;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 4), bladeMat);
  tip.position.y = 1.85;
  tip.rotation.y = Math.PI / 4;
  pivot.add(blade, tip);
  pivot.rotation.z = -1.35;
  scene.add(pivot);

  const trailMat = new THREE.MeshBasicMaterial({ color: '#bfe4ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const trail = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.5, 30, 1, 0, Math.PI * 1.1), trailMat);
  trail.position.copy(pos).add(new THREE.Vector3(0, 0.2, 0));
  trail.rotation.set(-0.25, 0, -0.5);
  scene.add(trail);

  fxList.push({ kind: 'sword', pivot, bladeMat, trail, trailMat, t: 0, dur: 0.8, impacted: false, onImpact: go });
}

function updateFx(dt){
  for (let i = fxList.length - 1; i >= 0; i--){
    const fx = fxList[i];
    fx.t += dt;

    if (fx.kind === 'ring'){
      const k = Math.min(1, fx.t / fx.dur);
      const s = 1 + k * 9 * (fx.strength || 1);
      fx.mesh.scale.setScalar(s);
      fx.mat.opacity = Math.min(1, 0.85 * (fx.strength || 1)) * (1 - k);
      if (k >= 1){
        scene.remove(fx.mesh);
        fx.mesh.geometry.dispose();
        fx.mat.dispose();
        fxList.splice(i, 1);
      }
      continue;
    }

    if (fx.kind === 'dragon'){
      const k = fx.t / fx.dur;
      const dd = fx.dd || DIRS[2];
      const hover = new THREE.Vector3(fx.target.x + dd.dc * 3.1, 1.9, fx.target.z + dd.dr * 3.1);
      let p;
      if (k < 0.5){
        const s = k / 0.5;
        const e = s * s * (3 - 2 * s);
        p = new THREE.Vector3().lerpVectors(fx.start, hover, e);
        p.y += Math.sin(e * Math.PI) * 0.8;
      } else if (k < 0.74){
        const s = (k - 0.5) / 0.24;
        p = new THREE.Vector3(hover.x - dd.dc * s * 0.4, hover.y + Math.sin(fx.t * 9) * 0.07, hover.z - dd.dr * s * 0.4);
      } else {
        const s = Math.min(1, (k - 0.74) / 0.26);
        const e = s * s;
        p = new THREE.Vector3().lerpVectors(hover, fx.start, e);
        p.y += e * 1.4;
      }
      fx.group.position.copy(p);
      fx.group.lookAt(fx.target.x, 1.15, fx.target.z);
      fx.group.rotation.z = Math.sin(fx.t * 8) * 0.1;
      fx.wings.forEach((wing, wi) => {
        wing.rotation.z = (wi === 0 ? 1 : -1) * (0.15 + Math.sin(fx.t * 17) * 0.5);
      });
      if (fx.tail) fx.tail.rotation.y = Math.sin(fx.t * 6) * 0.24;
      if (fx.neck) fx.neck.rotation.x = Math.sin(fx.t * 4.2) * 0.12 - 0.08;
      if (!fx.impacted && k >= 0.5){
        fx.impacted = true;
        if (fx.onImpact) fx.onImpact();
      }
      if (k >= 1){
        scene.remove(fx.group);
        fx.group.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
        fxList.splice(i, 1);
      }
      continue;
    }

    if (fx.kind === 'bolt'){
      const k = fx.t / fx.dur;
      fx.nextFlicker -= dt;
      if (fx.nextFlicker <= 0){
        fx.nextFlicker = 0.055;
        const arr = fx.line.geometry.attributes.position.array;
        const top = new THREE.Vector3(fx.pos.x + (Math.random() - 0.5) * 1.2, 8.5, fx.pos.z + (Math.random() - 0.5) * 1.2);
        for (let s = 0; s < 11; s++){
          const t = s / 10;
          const jitter = s === 0 || s === 10 ? 0 : 0.45;
          arr[s * 3] = THREE.MathUtils.lerp(top.x, fx.pos.x, t) + (Math.random() - 0.5) * jitter;
          arr[s * 3 + 1] = THREE.MathUtils.lerp(top.y, fx.pos.y, t);
          arr[s * 3 + 2] = THREE.MathUtils.lerp(top.z, fx.pos.z, t) + (Math.random() - 0.5) * jitter;
        }
        fx.line.geometry.attributes.position.needsUpdate = true;
        fx.mat.opacity = 0.55 + Math.random() * 0.45;
        fxCooLevel = Math.max(fxCooLevel, 4 + Math.random() * 7);
      }
      if (!fx.impacted && k >= 0.34){
        fx.impacted = true;
        if (fx.onImpact) fx.onImpact();
      }
      if (k >= 1){
        scene.remove(fx.line);
        fx.line.geometry.dispose();
        fx.mat.dispose();
        fxList.splice(i, 1);
      }
      continue;
    }

    if (fx.kind === 'sword'){
      const k = fx.t / fx.dur;
      const swing = Math.min(1, k / 0.42);
      fx.pivot.rotation.z = -1.35 + swing * 2.75;
      fx.pivot.rotation.x = Math.sin(swing * Math.PI) * 0.35;
      fx.pivot.scale.setScalar(1 + Math.sin(swing * Math.PI) * 0.2);
      fx.trail.rotation.z = -1.1 + swing * 2.2;
      fx.trailMat.opacity = 0.55 * (1 - Math.max(0, k - 0.4));
      fx.bladeMat.emissiveIntensity = 0.3 + Math.random() * 0.8;
      if (!fx.impacted && k >= 0.3){
        fx.impacted = true;
        if (fx.onImpact) fx.onImpact();
      }
      if (k >= 1){
        scene.remove(fx.pivot);
        scene.remove(fx.trail);
        fx.pivot.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        fx.trail.geometry.dispose();
        fx.trailMat.dispose();
        fxList.splice(i, 1);
      }
    }
  }

  for (let i = particles.length - 1; i >= 0; i--){
    const burst = particles[i];
    burst.life += dt;
    const arr = burst.points.geometry.attributes.position.array;
    for (let j = 0; j < burst.vels.length; j++){
      const v = burst.vels[j];
      v.y -= 7.5 * dt;
      arr[j * 3] += v.x * dt;
      arr[j * 3 + 1] += v.y * dt;
      arr[j * 3 + 2] += v.z * dt;
      if (arr[j * 3 + 1] < 0.03){
        arr[j * 3 + 1] = 0.03;
        v.y *= -0.25;
        v.x *= 0.6;
        v.z *= 0.6;
      }
    }
    burst.points.geometry.attributes.position.needsUpdate = true;
    burst.points.material.opacity = Math.max(0, 1 - burst.life / burst.max);
    if (burst.life >= burst.max){
      scene.remove(burst.points);
      burst.points.geometry.dispose();
      burst.points.material.dispose();
      particles.splice(i, 1);
    }
  }

  fxWarmLevel = Math.max(0, fxWarmLevel - dt * 22);
  fxCooLevel = Math.max(0, fxCooLevel - dt * 26);
  fxWarmLight.intensity = fxWarmLevel;
  fxCooLight.intensity = fxCooLevel;
}

/* ══════════════════════════════════════════════════════════════
   HUD + MINIMAP
   ══════════════════════════════════════════════════════════════ */
let cards = [];

function buildPlayerCards(){
  const wrap = $('playersMini');
  wrap.innerHTML = '';
  cards = state.players.map((p) => {
    const spec = HERO_BY_ID[p.heroId];
    const card = document.createElement('div');
    card.className = 'pmini';
    card.innerHTML = `<span class="pm-face">${spec.emoji}</span>
      <div class="pm-body">
        <div class="pm-name"></div>
        <div class="pm-track"><div class="pm-fill" style="width:0%;background:${p.color}"></div></div>
      </div>
      <div class="pm-mark">
        <span class="pm-streak"><i></i><i></i><i></i></span>
        <span class="pm-power">⚡ 0</span>
      </div>`;
    wrap.appendChild(card);
    return card;
  });
  updateHUD();
}

function updateHUD(){
  // Ground covered, not distance-to-a-gate: with three gates the nearest one is
  // already close at the start line, which made the bars look done before the run.
  const maxSteps = Math.round(SIZE * 2.2);
  state.players.forEach((p, i) => {
    const card = cards[i];
    if (!card) return;
    card.classList.toggle('active', i === state.turn && !state.over);
    card.querySelector('.pm-name').textContent = p.name;
    const progress = Math.max(0, Math.min(1, (p.history.length - 1) / maxSteps));
    card.querySelector('.pm-fill').style.width = `${Math.round(progress * 100)}%`;
    const dots = card.querySelectorAll('.pm-streak i');
    dots.forEach((dot, k) => dot.classList.toggle('on', k < p.streak));
    const power = card.querySelector('.pm-power');
    power.textContent = `⚡ ${p.power}`;
    power.classList.toggle('on', p.power > 0);
  });

  const p = activePlayer();
  if (p){
    const spec = HERO_BY_ID[p.heroId];
    $('turnEmoji').textContent = spec.emoji;
    $('turnName').textContent = p.name;
    $('turnMeta').textContent = p.power > 0 ? `⚡ ${p.power} POWER READY` : 'YOUR TURN';
  }
  syncControls();
}

const mm = $('mm');
const mmx = mm.getContext('2d');

function updateMinimap(){
  if (!state.maze.length) return;
  const S = mm.width / SIZE;
  mmx.clearRect(0, 0, mm.width, mm.height);
  mmx.fillStyle = '#88bf66';
  mmx.fillRect(0, 0, mm.width, mm.height);

  // Hedge blocks, softly rounded so the map feels organic too.
  for (let r = 0; r < SIZE; r++){
    for (let c = 0; c < SIZE; c++){
      if (state.maze[r][c] !== 1) continue;
      mmx.fillStyle = 'rgba(61,108,52,.82)';
      const pad = 0.6;
      mmx.beginPath();
      mmx.roundRect ? mmx.roundRect(c * S + pad, r * S + pad, S - pad * 2, S - pad * 2, S * 0.28)
        : mmx.rect(c * S, r * S, S, S);
      mmx.fill();
    }
  }

  // Soil roads.
  mmx.strokeStyle = '#c9a071';
  mmx.fillStyle = '#c9a071';
  mmx.lineCap = 'round';
  mmx.lineJoin = 'round';
  mmx.lineWidth = S * 0.74;
  for (let r = 0; r < SIZE; r++){
    for (let c = 0; c < SIZE; c++){
      if (state.maze[r][c] !== 0) continue;
      const x = c * S + S / 2, y = r * S + S / 2;
      mmx.beginPath(); mmx.arc(x, y, S * 0.38, 0, Math.PI * 2); mmx.fill();
      if (c + 1 < SIZE && state.maze[r][c + 1] === 0){
        mmx.beginPath(); mmx.moveTo(x, y); mmx.lineTo(x + S, y); mmx.stroke();
      }
      if (r + 1 < SIZE && state.maze[r + 1][c] === 0){
        mmx.beginPath(); mmx.moveTo(x, y); mmx.lineTo(x, y + S); mmx.stroke();
      }
    }
  }

  (state.goals || []).forEach((g, gi) => {
    const gx = g.c * S + S / 2, gy = g.r * S + S / 2;
    mmx.fillStyle = '#ffc651';
    mmx.beginPath(); mmx.arc(gx, gy, S * 0.48, 0, Math.PI * 2); mmx.fill();
        mmx.fillStyle = '#fff8dc';
    mmx.beginPath();
    mmx.arc(gx, gy, S * 0.28, 0, Math.PI * 2); mmx.fill();
    if ((state.goals || []).length > 1){
      mmx.fillStyle = '#a8630f';
      mmx.font = `800 ${Math.round(S * 0.5)}px Inter, sans-serif`;
      mmx.textAlign = 'center';
      mmx.textBaseline = 'middle';
      mmx.fillText(String(gi + 1), gx, gy + S * 0.04);
    }
  });

  state.players.forEach((p, i) => {
    const x = p.c * S + S / 2, y = p.r * S + S / 2;
    mmx.beginPath();
    mmx.arc(x, y, S * (i === state.turn ? 0.5 : 0.4), 0, Math.PI * 2);
    mmx.fillStyle = p.color;
    mmx.fill();
    mmx.lineWidth = 2;
    mmx.strokeStyle = i === state.turn ? '#fff3c9' : '#ffffff';
    mmx.stroke();
  });
}

/* ══════════════════════════════════════════════════════════════
   POWER
   ══════════════════════════════════════════════════════════════ */
function openPower(){
  const p = activePlayer();
  if (!p || p.power <= 0 || state.busy || state.over || state.players.length < 2) return;
  const list = $('powerTargets');
  list.innerHTML = '';
  state.players.forEach((target, idx) => {
    if (target === p) return;
    const spec = HERO_BY_ID[target.heroId];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'power-target';
    const dist = target.history.length - 1;
    btn.innerHTML = `<span>${spec.emoji}</span><div><b>${escapeHTML(target.name)}</b><br><small style="font-size:9.5px;color:#7d917f">${spec.label} · step ${dist}</small></div><small>BACK 2 ↓</small>`;
    btn.addEventListener('click', () => usePower(target));
    list.appendChild(btn);
  });
  $('powerSub').textContent = `${p.name} — choose one racer to knock 2 steps back.`;
  $('powerModal').classList.add('show');
}

function usePower(target){
  const p = activePlayer();
  if (!p || p.power <= 0 || state.over) return;
  $('powerModal').classList.remove('show');
  p.power -= 1;
  updateHUD();
  state.busy = true;
  syncControls();
  const kinds = ['dragon', 'bolt', 'sword'];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  playHit(target);
  strike(target, kind, () => {
    const cells = computeBack(target, 2);
    if (!cells.length){
      toast(`${target.name} has nowhere to fall back`);
      state.busy = false;
      syncControls();
      return;
    }
    tossPlayer(target, cells, () => {
      state.busy = false;
      updateHUD();
      setHint(`⚡ <b>${escapeHTML(p.name)}</b>`);
      toast(`⚡ ${target.name} knocked back 2 steps!`);
      updateMinimap();
    });
  });
}

/* ══════════════════════════════════════════════════════════════
   RENDER LOOP
   ══════════════════════════════════════════════════════════════ */
const lookTarget = new THREE.Vector3();
const camGoal = new THREE.Vector3();
const lookGoal = new THREE.Vector3();
let last = performance.now();
let elapsed = 0;

/* Is this world point inside an open maze cell? */
function cellOpenAt(x, z){
  const c = Math.round(x / CELL + (SIZE - 1) / 2);
  const r = Math.round(z / CELL + (SIZE - 1) / 2);
  return !!(state.maze[r] && state.maze[r][c] === 0);
}

/* Never let the chase camera sit inside a hedge: slide it toward the racer
   until it is back over the walkable path. */
function keepCameraOnPath(target, pos){
  const dx = pos.x - target.x, dz = pos.z - target.z;
  for (let k = 1; k >= 0.45; k -= 0.05){
    const x = target.x + dx * k, z = target.z + dz * k;
    if (!cellOpenAt(x, z)) continue;
    let clear = true;
    for (let s = 0.12; s < 1; s += 0.1){
      if (!cellOpenAt(target.x + (x - target.x) * s, target.z + (z - target.z) * s)){
        clear = false;
        break;
      }
    }
    if (clear){
      pos.x = x;
      pos.z = z;
      return;
    }
  }
  pos.x = target.x + dx * 0.45;
  pos.z = target.z + dz * 0.45;
}

function resizeRenderer(){
  const stage = $('stage');
  const w = Math.max(1, stage.clientWidth);
  const h = Math.max(1, stage.clientHeight);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // Tall phone screens get a wider lens and a longer shot, so the racers and
  // the garden still fit instead of filling the frame.
  camNarrow = Math.max(0, Math.min(0.55, 1 - camera.aspect));
  camera.fov = 60 + camNarrow * 36;
  camera.updateProjectionMatrix();
}

let qualityTime = 0;
let qualityFrames = 0;
let camIntro = 0;
let camNarrow = 0;
let choiceEase = 0;

function setRenderScale(scale){
  renderScale = scale;
  renderer.setPixelRatio(Math.min(DPR_CAP, window.devicePixelRatio || 1) * scale);
}

function tick(now){
  requestAnimationFrame(tick);
  const rawDt = Math.min(0.05, (now - last) / 1000);
  last = now;
  timeScale += (1 - timeScale) * (1 - Math.exp(-4.5 * rawDt));
  const dt = rawDt * timeScale;
  elapsed += dt;

  // Keep the frame rate high on big screens: drop the render resolution
  // step by step when frames get heavy, and climb back when there is room.
  qualityTime += dt;
  qualityFrames += 1;
  if (qualityTime > 1.1){
    const fps = qualityFrames / qualityTime;
    if (fps < 42 && renderScale > 0.7) setRenderScale(renderScale - 0.1);
    else if (fps > 56 && renderScale < 1) setRenderScale(Math.min(1, renderScale + 0.05));
    qualityTime = 0;
    qualityFrames = 0;
  }

  let active = null;

  if (state.players.length){
    state.players.forEach((p) => {
      if (p.motion) updatePlayerMotion(p, dt);

      let diff = p.targetYaw - p.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.yaw += diff * (1 - Math.exp(-10 * dt));
      p.root.rotation.y = p.yaw;

      if (p.hero) updateHeroRig(p.hero, dt);

      if (p.shadow){
        const airborne = Math.max(0, p.root.position.y);
        p.shadow.position.set(p.root.position.x, 0.03, p.root.position.z);
        p.shadow.material.opacity = 0.4 * Math.max(0.22, 1 - airborne * 1.5);
        p.shadow.scale.setScalar(1 + airborne * 0.45);
      }
    });

    if (state.screen === 'play') active = activePlayer();
    if (active){
      // Keep the sun (and its shadow box) parked over whoever is running.
      sunTarget.position.set(active.root.position.x, 0, active.root.position.z);
      sun.position.set(active.root.position.x - 13, 22, active.root.position.z + 11);
      sunGlow.position.set(active.root.position.x - 42, 88, active.root.position.z + 36);
      const d = DIRS[active.dir];
      const bound = (SIZE * CELL) / 2 - 0.7;
      const lift = active.root.position.y * 0.35;
      const intro = camIntro;
      camIntro = Math.max(0, camIntro - dt * 0.85);
      // At the very start, frame the whole line-up face-on, like the artwork.
      const atStart = state.players.length > 0 && state.players.every((p) => p.history.length === 1);
      // The opening fork is framed from higher up, so all three lanes show.
      const opening = atStart && state.choosing;
      if (atStart){
        const cx = state.players.reduce((sum, p) => sum + p.root.position.x, 0) / state.players.length;
        const cz = state.players.reduce((sum, p) => sum + p.root.position.z, 0) / state.players.length;
        const faceX = Math.sin(active.yaw), faceZ = Math.cos(active.yaw);
        if (opening){
          // The line-up stands on the bottom edge of the garden, so the way to
          // show the hub and all three lanes at once is to look down on the
          // fork from outside the hedge line — back and up over the border.
          const back = 7.6 + camNarrow * 2.2 + intro * 0.6;
          const wide = bound + 9;
          camGoal.set(
            THREE.MathUtils.clamp(cx - faceX * back, -wide, wide),
            8.2 + camNarrow * 1.2 + intro * 0.4,
            THREE.MathUtils.clamp(cz - faceZ * back, -wide, wide)
          );
          lookGoal.set(cx + faceX * 0.4, 0.1, cz + faceZ * 0.4);
        } else {
          const shot = 3.2 + intro * 0.5;
          camGoal.set(
            THREE.MathUtils.clamp(cx - faceX * shot, -bound, bound),
            3.4 + camNarrow * 0.3 + intro * 0.4,
            THREE.MathUtils.clamp(cz - faceZ * shot, -bound, bound)
          );
          lookGoal.set(cx + faceX * 1.6, 1.0, cz + faceZ * 1.6);
        }
      } else {
        // At a fork the camera eases back so the whole choice is in frame.
        choiceEase += ((state.choosing ? 1 : 0) - choiceEase) * (1 - Math.exp(-7 * dt));
        const choice = choiceEase * 1.15;
        const dist = 4.9 + intro * 1.0 + camNarrow * 1.0 + choice;
        camGoal.set(
          THREE.MathUtils.clamp(active.root.position.x - d.dc * dist, -bound, bound),
          2.6 + camNarrow * 0.35 + choice * 0.1 + lift + intro * 0.5,
          THREE.MathUtils.clamp(active.root.position.z - d.dr * dist, -bound, bound)
        );
        lookGoal.set(active.root.position.x + d.dc * 5.2, 0.9 + choice * 0.1, active.root.position.z + d.dr * 5.2);
        keepCameraOnPath(active.root.position, camGoal);
      }
      const camK = 1 - Math.exp(-4.1 * dt);
      camera.position.lerp(camGoal, camK);
      lookTarget.lerp(lookGoal, 1 - Math.exp(-5.6 * dt));
      if (cameraShake > 0.001){
        camera.position.x += (Math.random() - 0.5) * cameraShake * 0.24;
        camera.position.y += (Math.random() - 0.5) * cameraShake * 0.16;
        cameraShake *= Math.exp(-6 * dt);
      }
      camera.lookAt(lookTarget);
    }
  }

  if (active){
    activeRing.visible = true;
    activeRing.position.set(active.root.position.x, 0.06, active.root.position.z);
    activeRing.material.color.set(HERO_BY_ID[active.heroId].color);
    activeRing.material.opacity = 0.3 + Math.sin(elapsed * 3.2) * 0.12;
    activeRing.rotation.z = elapsed * 0.7;
  } else {
    activeRing.visible = false;
  }

  updateFx(dt);

  if (finishGlow){
    finishGlow.forEach((glow) => {
      const t = elapsed * 1.8 + glow.phase;
      glow.crystal.rotation.y += dt * 1.5;
      glow.crystal.position.y = 1.32 + Math.sin(t) * 0.06;
      glow.ring.material.opacity = 0.6 + Math.sin(t * 1.2) * 0.22;
    });
  }

  if (fireflies && fireflyData.length){
    const arr = fireflies.geometry.attributes.position.array;
    fireflyData.forEach((f, i) => {
      arr[i * 3] = f.x + Math.sin(elapsed * f.speed + f.phase) * 0.24;
      arr[i * 3 + 1] = f.y + Math.sin(elapsed * f.speed * 1.5 + f.phase) * 0.16;
      arr[i * 3 + 2] = f.z + Math.cos(elapsed * f.speed + f.phase) * 0.24;
    });
    fireflies.geometry.attributes.position.needsUpdate = true;
  }

  shadowTick ^= 1;
  renderer.shadowMap.needsUpdate = shadowTick === 0;

  renderer.render(scene, camera);
}

/* ══════════════════════════════════════════════════════════════
   UI WIRING
   ══════════════════════════════════════════════════════════════ */
document.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn[data-mode]').forEach((b) => b.classList.toggle('selected', b === btn));
    state.mode = btn.dataset.mode;
    $('homeMsg').textContent = '';
  });
});
$('btnKids').addEventListener('click', () => {
  setup.kids = !setup.kids;
  $('btnKids').classList.toggle('selected', setup.kids);
  $('btnKids').setAttribute('aria-pressed', String(setup.kids));
  $('homeMsg').textContent = setup.kids
    ? 'Easy mode on: one simple road with turns, no forks, no power.'
    : '';
});
updateCounts();

$('btnStart').addEventListener('click', () => { startGame(); });
$('btnPower').addEventListener('click', openPower);
$('btnBack').addEventListener('click', stepBack);
$('btnPowerCancel').addEventListener('click', () => $('powerModal').classList.remove('show'));

/* ── teacher gate ───────────────────────────────────────────── */
const ADMIN_PASSWORD = 'Arena001';
function openEditor(){
  bankMode = state.mode;
  $('editorMsg').textContent = '';
  updateCounts();
  syncEditorFields();
  renderEditor();
  $('editor').classList.add('show');
}
function checkPassword(){
  if ($('pwInput').value.trim() !== ADMIN_PASSWORD){
    $('pwMsg').textContent = 'Wrong password. Ask the teacher.';
    $('pwInput').select();
    return;
  }
  $('pwgate').classList.remove('show');
  openEditor();
}
$('btnEdit').addEventListener('click', () => {
  $('pwInput').value = '';
  $('pwMsg').textContent = '';
  $('pwgate').classList.add('show');
  setTimeout(() => $('pwInput').focus(), 60);
});
$('btnPwOk').addEventListener('click', checkPassword);
$('btnPwCancel').addEventListener('click', () => $('pwgate').classList.remove('show'));
$('pwInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') checkPassword(); });
$('btnCloseEditor').addEventListener('click', () => $('editor').classList.remove('show'));
document.querySelectorAll('.editor-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    bankMode = tab.dataset.bank;
    $('editorMsg').textContent = '';
    syncEditorFields();
    renderEditor();
  });
});
function addSentence(){
  const a = $('newA').value.trim();
  const b = $('newB').value.trim();
  const roman = $('newRoman').value.trim();
  if (!a || !b){
    $('editorMsg').textContent = bankMode === 'punjabi'
      ? 'Write the Punjabi sentence and its English meaning.'
      : 'Write the English sentence and the Punjabi answer.';
    return;
  }
  bank[bankMode].push(bankMode === 'punjabi' ? { pa: a, en: b, roman } : { en: a, pa: b });
  saveBank();
  updateCounts();
  renderEditor();
  $('newA').value = '';
  $('newB').value = '';
  $('newRoman').value = '';
  $('editorMsg').textContent = 'Added.';
  $('newA').focus();
}
$('btnAddSentence').addEventListener('click', addSentence);
[$('newA'), $('newB'), $('newRoman')].forEach((input) => {
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') addSentence(); });
});

$('btnExit').addEventListener('click', () => {
  if (window.parent !== window){
    window.parent.postMessage({ type: 'GPA_EXIT_MAZE' }, window.location.origin);
  } else {
    showScreen('home');
  }
});
$('btnQuit').addEventListener('click', () => {
  state.over = true;
  state.busy = false;
  state.choosing = false;
  dirPick = null;
  $('dirBar').classList.remove('show');
  state.pending = null;
  $('qmodal').classList.remove('show');
  $('powerModal').classList.remove('show');
  $('result').classList.remove('show');
  disposePlayers();
  showScreen('home');
});
$('btnAgain').addEventListener('click', () => {
  $('result').classList.remove('show');
  startGame();
});
$('btnHome').addEventListener('click', () => {
  $('result').classList.remove('show');
  state.over = true;
  state.busy = false;
  disposePlayers();
  showScreen('home');
});

document.querySelectorAll('.pad-btn[data-act]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const act = btn.dataset.act;
    if (act === 'forward') askQuestion();
    else turnPlayer(act);
  });
});

// Left / straight / right gate at every fork.
document.querySelectorAll('#dirBar .dir-btn').forEach((btn) => {
  btn.addEventListener('click', () => pickDirection(btn.dataset.dir));
});

$('btnReveal').addEventListener('click', () => {
  const ans = $('qAnswer');
  ans.hidden = !ans.hidden;
  $('btnReveal').textContent = ans.hidden ? 'SHOW ANSWER' : 'HIDE ANSWER';
});
$('btnCancel').addEventListener('click', () => {
  if (!state.pending) return;
  state.pending = null;
  state.busy = false;
  $('qmodal').classList.remove('show');
  syncControls();
  setHint('Skipped');
});
$('btnRight').addEventListener('click', () => resolveQuestion(true));
$('btnWrong').addEventListener('click', () => resolveQuestion(false));

// Keyboard: arrows turn/move, R reveals, Y correct, N wrong, P power.
document.addEventListener('keydown', (e) => {
  if (state.screen !== 'play') return;
  if ($('result').classList.contains('show')) return;
  if ($('qmodal').classList.contains('show')){
    if (e.key.toLowerCase() === 'r') $('btnReveal').click();
    if (e.key.toLowerCase() === 'y') resolveQuestion(true);
    if (e.key.toLowerCase() === 'n') resolveQuestion(false);
    if (e.key === 'Escape') $('btnCancel').click();
    return;
  }
  if ($('dirBar').classList.contains('show')){
    if (e.key === 'ArrowLeft') pickDirection('left');
    if (e.key === 'ArrowUp') pickDirection('straight');
    if (e.key === 'ArrowRight') pickDirection('right');
    return;
  }
  if ($('powerModal').classList.contains('show')) return;
  if (e.key === 'ArrowLeft') turnPlayer('left');
  if (e.key === 'ArrowRight') turnPlayer('right');
  if (e.key === 'ArrowUp') askQuestion();
  if (e.key.toLowerCase() === 'p') openPower();
});

$('btnFull').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {}
});

window.addEventListener('resize', () => { resizeRenderer(); updateMinimap(); });
if ('ResizeObserver' in window){
  new ResizeObserver(() => resizeRenderer()).observe($('stage'));
}

/* ══════════════════════════════════════════════════════════════
   BOOT
   ══════════════════════════════════════════════════════════════ */
state.maze = buildMaze(1337);
buildMazeMeshes();
updateMinimap();
resizeRenderer();
requestAnimationFrame(tick);

try {
  if (window.parent !== window) window.parent.postMessage({ type: 'GPA_MAZE_READY' }, window.location.origin);
} catch {}
