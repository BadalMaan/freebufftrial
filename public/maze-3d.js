import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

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
const N = 8;                 // cells per side (8 → a 17×17 maze)
const SIZE = N * 2 + 1;      // grid size (walls included)
const CELL = 2.7;
const HEDGE_H = 1.15;
const RUN_SPEED = 4.6;       // world units per second

function mulberry32(a){
  return function(){
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* 15 seeds = 15 different maze maps, shuffled into a bag. */
const MAP_SEEDS = [3187, 9271, 4513, 8029, 1663, 5701, 2749, 6311, 9857, 4093, 7433, 2219, 8821, 5039, 6673];
let mapBag = [];
let mapRound = 0;

function refillBag(){
  mapBag = MAP_SEEDS.map((_, i) => i);
  for (let i = mapBag.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [mapBag[i], mapBag[j]] = [mapBag[j], mapBag[i]];
  }
  mapRound += 1;
}
function nextMaze(){
  if (!mapBag.length) refillBag();
  return buildMaze(MAP_SEEDS[mapBag.pop()] + mapRound * 7919);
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

  // Open many dead ends so the map has loops — more than one way to the gate.
  for (let r = 1; r < SIZE - 1; r += 2){
    for (let c = 1; c < SIZE - 1; c += 2){
      if (grid[r][c] !== 0) continue;
      const exits = [[0, -1], [1, 0], [0, 1], [-1, 0]]
        .filter(([dc, dr]) => grid[r + dr] && grid[r + dr][c + dc] === 0);
      if (exits.length !== 1 || rnd() < 0.55) continue;
      const walls = [[0, -1], [1, 0], [0, 1], [-1, 0]]
        .map(([dc, dr]) => ({ c: c + dc, r: r + dr, nc: c + dc * 2, nr: r + dr * 2 }))
        .filter(w => w.nc > 0 && w.nc < SIZE - 1 && w.nr > 0 && w.nr < SIZE - 1 && grid[w.r][w.c] === 1);
      if (!walls.length) continue;
      const wall = walls[Math.floor(rnd() * walls.length)];
      grid[wall.r][wall.c] = 0;
    }
  }

  // A few extra cross-links make long, open corridors.
  const extra = 8 + Math.floor(rnd() * 6);
  for (let i = 0; i < extra; i++){
    const c = 1 + Math.floor(rnd() * (SIZE - 2));
    const r = 1 + Math.floor(rnd() * (SIZE - 2));
    if (grid[r][c] === 1 && ((c % 2 === 1) !== (r % 2 === 1))) grid[r][c] = 0;
  }
  return grid;
}

/* ══════════════════════════════════════════════════════════════
   HEROES
   ══════════════════════════════════════════════════════════════ */
const HERO_LIST = [
  { id: 'giant',     label: 'GIANT',     short: 'GIANT',  emoji: '👹', color: '#e2663b', url: '/models/animated-ogre-warrior.glb?v=3', height: 1.72 },
  { id: 'superhero', label: 'SUPERHERO', short: 'HERO',   emoji: '🦸', color: '#2f7df6', url: '/models/superhero.glb?v=1',             height: 1.58 },
  { id: 'wizard',    label: 'WIZARD',    short: 'WIZARD', emoji: '🧙', color: '#9b5cf6', url: '/models/wizard.glb?v=3',                height: 1.60 },
  { id: 'spiderman', label: 'SPIDER-MAN',short: 'SPIDER', emoji: '🕷️', color: '#e03131', url: '/models/spiderman-hd.glb?v=7',          height: 1.54,
    paint: {
      mask: '#c1121f', torso: '#c1121f', hands: '#c1121f', boots: '#c1121f',
      legs: '#1d4ed8', upperweb: '#101014', eyeout: '#08080c',
      lensenv: '#f2f7ff', logoenv: '#f2f7ff', Material: '#c1121f'
    } },
  { id: 'warrior',   label: 'WARRIOR',   short: 'KNIGHT', emoji: '🛡️', color: '#b8872f', url: '/models/animated-plate-knight.glb?v=3', height: 1.62 }
];
const HERO_BY_ID = HERO_LIST.reduce((map, hero) => { map[hero.id] = hero; return map; }, {});

/* ══════════════════════════════════════════════════════════════
   SCENE
   ══════════════════════════════════════════════════════════════ */
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
if ('toneMapping' in renderer) renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#c7ebff');
scene.fog = new THREE.Fog('#cfeaff', 40, 96);

const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 180);
camera.position.set(0, 9, 14);

scene.add(new THREE.HemisphereLight('#eef8ff', '#5f8a48', 1.25));
const sun = new THREE.DirectionalLight('#fff1d2', 2.1);
sun.position.set(14, 24, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 80;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;
scene.add(sun);
scene.add(new THREE.AmbientLight('#ffffff', 0.18));

/* ── canvas textures ──────────────────────────────────────── */
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
function makeCanvas(size){
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}
function paintGrass(g, W, density){
  g.fillStyle = '#7cb75a';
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
  tex.repeat.set(17, 17);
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
  m.lineWidth = cell * 0.8;

  for (let r = 0; r < SIZE; r++){
    for (let col = 0; col < SIZE; col++){
      if (state.maze[r][col] !== 0) continue;
      m.beginPath(); m.arc(P(col), P(r), cell * 0.42, 0, Math.PI * 2); m.fill();
      if (col + 1 < SIZE && state.maze[r][col + 1] === 0){
        m.beginPath(); m.moveTo(P(col), P(r)); m.lineTo(P(col + 1), P(r)); m.stroke();
      }
      if (r + 1 < SIZE && state.maze[r + 1][col] === 0){
        m.beginPath(); m.moveTo(P(col), P(r)); m.lineTo(P(col), P(r + 1)); m.stroke();
      }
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
  g.filter = 'blur(11px)';
  g.drawImage(shade, 0, 8);
  g.restore();

  // The soil itself, with pebbles and ruts.
  const dirt = makeCanvas(PX);
  const d = dirt.getContext('2d');
  d.fillStyle = '#bd9061';
  d.fillRect(0, 0, PX, PX);
  for (let i = 0; i < 260; i++){
    const x = rnd() * PX, y = rnd() * PX, r = 8 + rnd() * 46;
    d.fillStyle = `rgba(${130 + rnd() * 45 | 0},${92 + rnd() * 40 | 0},${54 + rnd() * 30 | 0},0.16)`;
    d.beginPath(); d.arc(x, y, r, 0, Math.PI * 2); d.fill();
  }
  for (let i = 0; i < 620; i++){
    const x = rnd() * PX, y = rnd() * PX, r = 0.8 + rnd() * 2.6;
    d.fillStyle = rnd() > 0.5 ? 'rgba(122,88,54,0.55)' : 'rgba(223,196,158,0.6)';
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

/* ── helpers ──────────────────────────────────────────────── */
function cellPos(c, r){
  return { x: (c - (SIZE - 1) / 2) * CELL, z: (r - (SIZE - 1) / 2) * CELL };
}
function isOpen(c, r){
  return state.maze[r] !== undefined && state.maze[r][c] === 0;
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
  new THREE.PlaneGeometry(150, 150),
  new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 1 })
);
grassGround.rotation.x = -Math.PI / 2;
grassGround.position.y = -0.03;
grassGround.receiveShadow = true;
scene.add(grassGround);

function buildMazeMeshes(){
  clearGroup(mazeGroup);
  mazeGroup = new THREE.Group();
  scene.add(mazeGroup);
  fireflies = null;
  fireflyData = [];
  finishGlow = null;

  // Soft soil roads painted over the grass.
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(SIZE * CELL, SIZE * CELL),
    new THREE.MeshStandardMaterial({ map: makeRoadTexture(), roughness: 1, metalness: 0 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.012;
  road.receiveShadow = true;
  mazeGroup.add(road);

  const rnd = mulberry32(5309);
  const bushSpots = [];
  const edges = [];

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

  // An outer hedge line wraps the whole maze, so the board reads as one
  // enclosed garden instead of a maze floating on a lawn.
  const outer = (SIZE * CELL) / 2 - 0.32;
  for (let i = 0; i < SIZE; i++){
    const t = (i - (SIZE - 1) / 2) * CELL;
    for (const [x, z] of [[-outer, t], [outer, t], [t, -outer], [t, outer]]){
      bushSpots.push({ x: x + (rnd() - 0.5) * 0.14, z: z + (rnd() - 0.5) * 0.14, y: 0.36, s: 0.92 + rnd() * 0.18, tone: rnd() });
      bushSpots.push({ x: x + (rnd() - 0.5) * 0.12, z: z + (rnd() - 0.5) * 0.12, y: 0.7, s: 0.64 + rnd() * 0.16, tone: rnd() });
    }
  }

  for (const edge of edges){
    // Two rows of small clipped bushes: a low, dense hedge that still leaves
    // the whole road and the runners' legs in view.
    for (const along of [-0.4, -0.2, 0, 0.2, 0.4]){
      const bx = edge.axis === 'z' ? edge.x : edge.x + along * CELL;
      const bz = edge.axis === 'z' ? edge.z + along * CELL : edge.z;
      bushSpots.push({
        x: bx + (rnd() - 0.5) * 0.12,
        z: bz + (rnd() - 0.5) * 0.12,
        y: 0.34,
        s: 0.8 + rnd() * 0.18,
        tone: rnd()
      });
    }
    for (const along of [-0.31, 0, 0.31]){
      const bx = edge.axis === 'z' ? edge.x : edge.x + along * CELL;
      const bz = edge.axis === 'z' ? edge.z + along * CELL : edge.z;
      bushSpots.push({
        x: bx + (rnd() - 0.5) * 0.1,
        z: bz + (rnd() - 0.5) * 0.1,
        y: 0.64,
        s: 0.6 + rnd() * 0.14,
        tone: rnd()
      });
    }
  }

  const bushGeo = new THREE.IcosahedronGeometry(0.38, 2);
  const bushMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.94, metalness: 0 });
  const hedge = new THREE.InstancedMesh(bushGeo, bushMat, bushSpots.length);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  bushSpots.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.scale.set(b.s * 1.08, b.s * 0.9, b.s * 1.08);
    dummy.rotation.set(rnd() * 0.5, rnd() * Math.PI * 2, rnd() * 0.4);
    dummy.updateMatrix();
    hedge.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.26 + rnd() * 0.05, 0.42 + rnd() * 0.16, 0.27 + rnd() * 0.11);
    hedge.setColorAt(i, tint);
  });
  hedge.instanceMatrix.needsUpdate = true;
  if (hedge.instanceColor) hedge.instanceColor.needsUpdate = true;
  hedge.castShadow = true;
  hedge.receiveShadow = true;
  mazeGroup.add(hedge);

  // Flowers dotted along the hedge tops.
  const flowerPalette = ['#ffd86b', '#ff9ec4', '#fff4e2', '#c9a6ff', '#ff7d6b'];
  const flowers = [];
  for (let i = 0; i < bushSpots.length; i++){
    if (rnd() > 0.16) continue;
    const b = bushSpots[i];
    flowers.push({ x: b.x + (rnd() - 0.5) * 0.5, y: b.y + 0.38 + rnd() * 0.16, z: b.z + (rnd() - 0.5) * 0.5, color: flowerPalette[Math.floor(rnd() * flowerPalette.length)] });
  }
  if (flowers.length){
    const flowerMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 7, 6),
      new THREE.MeshStandardMaterial({ roughness: 0.7 }),
      flowers.length
    );
    flowers.forEach((f, i) => {
      dummy.position.set(f.x, f.y, f.z);
      dummy.scale.setScalar(1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      flowerMesh.setMatrixAt(i, dummy.matrix);
      flowerMesh.setColorAt(i, new THREE.Color(f.color));
    });
    flowerMesh.instanceMatrix.needsUpdate = true;
    if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
    mazeGroup.add(flowerMesh);
  }

  // Little stones tucked against the hedges.
  const stoneSpots = [];
  for (let i = 0; i < 90; i++){
    const edge = edges[Math.floor(rnd() * edges.length)];
    if (!edge) break;
    const along = (rnd() - 0.5) * CELL * 0.7;
    stoneSpots.push({
      x: edge.axis === 'z' ? edge.x + (rnd() - 0.5) * 0.3 : edge.x + along,
      z: edge.axis === 'z' ? edge.z + along : edge.z + (rnd() - 0.5) * 0.3,
      s: 0.12 + rnd() * 0.16,
      rot: rnd() * Math.PI
    });
  }
  if (stoneSpots.length){
    const stones = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: '#9fa79b', roughness: 0.95 }),
      stoneSpots.length
    );
    stoneSpots.forEach((s, i) => {
      dummy.position.set(s.x, s.s * 0.5, s.z);
      dummy.scale.set(s.s * 1.3, s.s * 0.72, s.s);
      dummy.rotation.set(s.rot * 0.4, s.rot, s.rot * 0.3);
      dummy.updateMatrix();
      stones.setMatrixAt(i, dummy.matrix);
    });
    stones.instanceMatrix.needsUpdate = true;
    stones.castShadow = true;
    mazeGroup.add(stones);
  }

  // Trees only outside the maze ring, far enough that the chase camera can
  // never end up inside a canopy.
  const treeSpots = [];
  for (let i = 0; i < 24; i++){
    const a = rnd() * Math.PI * 2;
    const rad = 36 + rnd() * 14;
    treeSpots.push({ x: Math.cos(a) * rad, z: Math.sin(a) * rad, s: 1.5 + rnd() * 1.2 });
  }

  if (treeSpots.length){
    const trunkGeo = new THREE.CylinderGeometry(0.13, 0.24, 2.2, 7);
    const trunkMesh = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: '#7a5334', roughness: 0.95 }), treeSpots.length);
    const canopyGeo = new THREE.IcosahedronGeometry(1, 1);
    const canopyMesh = new THREE.InstancedMesh(canopyGeo, new THREE.MeshStandardMaterial({ roughness: 0.92 }), treeSpots.length * 3);
    let ci = 0;
    treeSpots.forEach((t, i) => {
      dummy.position.set(t.x, 1.1 * t.s, t.z);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.rotation.set(0, rnd() * Math.PI, 0);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);
      for (let k = 0; k < 3; k++){
        dummy.position.set(
          t.x + (rnd() - 0.5) * 0.9 * t.s,
          (2.0 + k * 0.55 + rnd() * 0.2) * t.s,
          t.z + (rnd() - 0.5) * 0.9 * t.s
        );
        const cs = (0.78 + rnd() * 0.35) * t.s;
        dummy.scale.set(cs, cs * 0.9, cs);
        dummy.rotation.set(rnd(), rnd() * Math.PI, rnd() * 0.4);
        dummy.updateMatrix();
        canopyMesh.setMatrixAt(ci, dummy.matrix);
        tint.setHSL(0.27 + rnd() * 0.05, 0.38 + rnd() * 0.14, 0.26 + rnd() * 0.1);
        canopyMesh.setColorAt(ci, tint);
        ci++;
      }
    });
    trunkMesh.instanceMatrix.needsUpdate = true;
    canopyMesh.instanceMatrix.needsUpdate = true;
    if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
    trunkMesh.castShadow = true;
    canopyMesh.castShadow = true;
    canopyMesh.receiveShadow = true;
    mazeGroup.add(trunkMesh, canopyMesh);
  }

  buildStartPad();
  buildFinishGate();
  buildFireflies();
}

function buildStartPad(){
  const start = cellPos(1, 1);
  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(CELL * 0.36, 32),
    new THREE.MeshStandardMaterial({ color: '#cab88f', roughness: 0.97 })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(start.x, 0.025, start.z);
  pad.receiveShadow = true;
  mazeGroup.add(pad);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(CELL * 0.32, CELL * 0.4, 40),
    new THREE.MeshBasicMaterial({ color: '#fff3c2', transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(start.x, 0.03, start.z);
  mazeGroup.add(ring);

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

function buildFinishGate(){
  const goal = cellPos(state.goal.c, state.goal.r);
  const gold = new THREE.MeshStandardMaterial({ color: '#e6b44a', metalness: 0.45, roughness: 0.35 });
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.8 });

  // Face the gate across the corridor the racers arrive from.
  const fromLeft = isOpen(state.goal.c - 1, state.goal.r);
  const gate = new THREE.Group();
  gate.position.set(goal.x, 0, goal.z);
  gate.rotation.y = fromLeft ? Math.PI / 2 : 0;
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
  bg.fillText('FINISH', 256, 86);
  const bannerTex = new THREE.CanvasTexture(bannerCanvas);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.84, 0.58),
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.75, side: THREE.DoubleSide })
  );
  banner.position.set(0, 1.92, 0);
  gate.add(banner);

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
  finishGlow = { crystal, ring: finishRing };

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
}

function buildFireflies(){
  const pts = [];
  const rnd = mulberry32(90210);
  for (let r = 0; r < SIZE; r++){
    for (let c = 0; c < SIZE; c++){
      if (state.maze[r][c] !== 0) continue;
      if (rnd() > 0.34) continue;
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
   HERO ASSETS
   ══════════════════════════════════════════════════════════════ */
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const heroAssets = new Map();

function measureModel(model){
  const box = new THREE.Box3().setFromObject(model);
  const boxH = box.max.y - box.min.y;
  const boneBox = new THREE.Box3();
  const v = new THREE.Vector3();
  let hasSkin = false;
  model.traverse((o) => {
    if (!o.isSkinnedMesh || !o.skeleton) return;
    hasSkin = true;
    o.skeleton.bones.forEach((b) => boneBox.expandByPoint(b.getWorldPosition(v)));
  });
  const centre = { cx: (box.min.x + box.max.x) * 0.5, cz: (box.min.z + box.max.z) * 0.5 };
  if (hasSkin && !boneBox.isEmpty()){
    const boneH = boneBox.max.y - boneBox.min.y;
    if (boneH > boxH) return { height: boneH * 1.06, minY: boneBox.min.y - boneH * 0.04, ...centre };
  }
  return { height: Math.max(boxH, 0.001), minY: box.min.y, ...centre };
}

function loadHero(id){
  if (heroAssets.has(id)) return heroAssets.get(id);
  const spec = HERO_BY_ID[id] || HERO_LIST[0];
  const job = loader.loadAsync(spec.url).then((gltf) => {
    const model = gltf.scene;
    model.updateMatrixWorld(true);
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = !o.isSkinnedMesh;
      if (o.material){
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((mat) => {
          mat.side = THREE.FrontSide;
          ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap'].forEach((slot) => {
            if (mat[slot] && mat[slot].isTexture){
              mat[slot].anisotropy = maxAniso;
              mat[slot].needsUpdate = true;
            }
          });
        });
      }
    });
    if (spec.paint){
      model.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const painted = mats.map((mat) => {
          const key = Object.keys(spec.paint).find((k) => mat.name && mat.name.includes(k));
          if (!key) return mat;
          const next = mat.clone();
          if (next.color) next.color.set(spec.paint[key]);
          next.metalness = 0.12;
          next.roughness = 0.58;
          return next;
        });
        o.material = Array.isArray(o.material) ? painted : painted[0];
      });
    }
    const measured = measureModel(model);
    return { scene: model, clips: gltf.animations || [], rawHeight: measured.height, spec };
  }).catch((err) => {
    heroAssets.delete(id);
    console.error('Hero model failed:', id, err);
    throw err;
  });
  heroAssets.set(id, job);
  return job;
}

function fallbackHero(color){
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.26, 0.62, 6, 12),
    new THREE.MeshStandardMaterial({ color, roughness: 0.55 })
  );
  body.position.y = 0.72;
  body.castShadow = true;
  group.add(body);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 16, 12),
    new THREE.MeshStandardMaterial({ color: '#f2c9a2', roughness: 0.7 })
  );
  head.position.y = 1.32;
  head.castShadow = true;
  group.add(head);
  return group;
}

function chooseClip(clips, patterns){
  return clips.find((clip) => patterns.some((p) => p.test(clip.name || ''))) || null;
}
function clipByDuration(clips, longest){
  if (!clips.length) return null;
  return clips.reduce((best, clip) => {
    if (!best) return clip;
    return longest ? (clip.duration > best.duration ? clip : best) : (clip.duration < best.duration ? clip : best);
  }, null);
}

function makeNameTag(name, color, height){
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.beginPath();
  const r = 20;
  g.roundRect ? g.roundRect(4, 8, 248, 48, r) : g.rect(4, 8, 248, 48);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,.85)';
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = '#ffffff';
  g.font = '800 27px Inter, system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(name.length > 14 ? name.slice(0, 13) + '…' : name, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(0.72, 0.18, 1);
  sprite.position.y = height + 0.22;
  return sprite;
}

async function instantiateHero(id, name, color){
  const spec = HERO_BY_ID[id] || HERO_LIST[0];
  let asset = null;
  try {
    asset = await loadHero(spec.id);
  } catch {
    asset = null;
  }

  const root = new THREE.Group();
  const swing = new THREE.Group();
  root.add(swing);

  let model;
  let clips = [];
  let mixer = null;

  if (asset){
    model = cloneSkeleton(asset.scene);
    model.scale.setScalar(spec.height / asset.rawHeight);
    model.updateMatrixWorld(true);
    const m = measureModel(model);
    model.position.set(-m.cx, -m.minY, -m.cz);
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = false;
      o.frustumCulled = false;
      if (o.material){
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((mat) => {
          ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'].forEach((slot) => {
            if (mat[slot] && mat[slot].isTexture && mat[slot].anisotropy !== maxAniso){
              mat[slot].anisotropy = maxAniso;
              mat[slot].needsUpdate = true;
            }
          });
        });
      }
    });
    clips = asset.clips;
    if (clips.length) mixer = new THREE.AnimationMixer(model);
  } else {
    model = fallbackHero(spec.color);
  }

  swing.add(model);
  const tag = makeNameTag(name, color, spec.height);
  root.add(tag);

  const named = clips.filter((clip) => !/mixamo|armature/i.test(clip.name || ''));
  const idleNamed = chooseClip(clips, [/^idle$/i]);
  const idle = idleNamed || (named.length ? chooseClip(named, [/walk/i]) : clipByDuration(clips, true));
  const idleIsWalk = !idleNamed && named.length > 0;
  const run = named.length
    ? (chooseClip(named, [/^run$/i]) || chooseClip(named, [/run/i]) || chooseClip(named, [/walk/i]))
    : (clipByDuration(clips, false) || idle);
  const hit = chooseClip(clips, [/^hit$|hurt/i]);

  return {
    root, swing, model, mixer, clips, idle, run, hit, idleIsWalk,
    action: null, currentClip: null, frozenAt: null,
    tag, height: spec.height
  };
}

function playClip(hero, clip, { loop = true, fade = 0.24, frozenAt = null, timeScale = 1 } = {}){
  if (!hero.mixer || !clip) return;
  if (hero.currentClip === clip && hero.frozenAt === frozenAt && hero.action) return;
  const next = hero.mixer.clipAction(clip);
  next.reset();
  next.enabled = true;
  next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
  next.clampWhenFinished = !loop;
  next.setEffectiveWeight(1);
  next.setEffectiveTimeScale(frozenAt == null ? timeScale : 0);
  if (frozenAt == null){
    next.paused = false;
  } else {
    next.paused = true;
    next.time = clip.duration * frozenAt;
  }
  next.play();
  if (hero.action && hero.action !== next) next.crossFadeFrom(hero.action, fade, false);
  hero.action = next;
  hero.currentClip = clip;
  hero.frozenAt = frozenAt;
}

function playIdle(p){
  const hero = p.hero;
  if (!hero) return;
  playClip(hero, hero.idle, { frozenAt: hero.idleIsWalk ? 0.18 : null });
}

function playRun(p){
  if (!p.hero) return;
  playClip(p.hero, p.hero.run, { timeScale: 1.15 });
}

function playHit(p){
  if (!p.hero || !p.hero.hit) return;
  playClip(p.hero, p.hero.hit, { loop: false, fade: 0.08 });
}

/* ══════════════════════════════════════════════════════════════
   STATE
   ══════════════════════════════════════════════════════════════ */
const state = {
  screen: 'home',
  mode: 'words',
  maze: [],
  goal: { c: SIZE - 2, r: SIZE - 2 },
  players: [],
  turn: 0,
  busy: false,
  over: false,
  pending: null,
  deck: [],
  lastSentence: '',
  loading: false
};

const DEFAULT_HEROES = ['giant', 'superhero', 'wizard', 'spiderman', 'warrior'];
const setup = {
  count: 1,
  players: Array.from({ length: 5 }, (_, i) => ({ name: `Player ${i + 1}`, hero: DEFAULT_HEROES[i] }))
};

/* ══════════════════════════════════════════════════════════════
   EDITABLE SENTENCE BANK (saved on this device)
   ══════════════════════════════════════════════════════════════ */
const BANK_KEY = 'gpa_maze_sentences_v1';
const bank = { words: SENTENCES.words.slice(), tenses: SENTENCES.tenses.slice() };
let bankMode = 'words';
try {
  const saved = JSON.parse(localStorage.getItem(BANK_KEY) || 'null');
  ['words', 'tenses'].forEach((k) => {
    if (saved && Array.isArray(saved[k])) bank[k] = saved[k].filter((x) => x && x.en && x.pa);
  });
} catch {}
function saveBank(){
  try { localStorage.setItem(BANK_KEY, JSON.stringify(bank)); } catch {}
}
function updateCounts(){
  $('countWords').textContent = `${bank.words.length} sentences`;
  $('countTenses').textContent = `${bank.tenses.length} sentences`;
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
    const en = document.createElement('b');
    en.textContent = item.en;
    const pa = document.createElement('small');
    pa.textContent = item.pa;
    box.append(en, pa);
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
    row.append(box, del);
    list.append(row);
  });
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
    if (p.hero && p.hero.mixer) p.hero.mixer.stopAllAction();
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
  const built = [];
  for (let i = 0; i < specs.length; i++){
    const slot = specs[i];
    const heroId = HERO_BY_ID[slot.hero] ? slot.hero : HERO_LIST[i % HERO_LIST.length].id;
    const spec = HERO_BY_ID[heroId];
    const name = (slot.name || '').trim() || `Player ${i + 1}`;
    const hero = await instantiateHero(heroId, name, spec.color);
    scene.add(hero.root);

    let dir = 2;
    for (let k = 0; k < 4; k++){
      if (isOpen(1 + DIRS[k].dc, 1 + DIRS[k].dr)){ dir = k; break; }
    }
    const yaw = Math.atan2(DIRS[dir].dc, DIRS[dir].dr);
    const start = cellPos(1, 1);
    const ring = i * (Math.PI * 2 / Math.max(3, specs.length));
    hero.root.position.set(start.x + Math.cos(ring) * 0.8, 0, start.z + Math.sin(ring) * 0.8);
    hero.root.rotation.y = yaw;

    const p = {
      name, heroId, color: spec.color, hero, root: hero.root,
      c: 1, r: 1, dir, yaw, targetYaw: yaw,
      history: [{ c: 1, r: 1 }],
      correct: 0, wrong: 0, streak: 0, power: 0, score: 0,
      motion: null, bobPhase: Math.random() * Math.PI * 2,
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
  setHint(`<b>${escapeHTML(p.name)}</b> · ${HERO_BY_ID[p.heroId].label}. Turn, then press <b>RUN</b> — up to 3 steps.`);
  if (!immediate) toast(`${p.name}'s turn`);
  if (immediate){
    const d = DIRS[p.dir];
    const bound = (SIZE * CELL) / 2 - 0.7;
    lookTarget.set(p.root.position.x + d.dc * 2.4, 1, p.root.position.z + d.dr * 2.4);
    camera.position.set(
      THREE.MathUtils.clamp(p.root.position.x - d.dc * 5.1, -bound, bound),
      5.55,
      THREE.MathUtils.clamp(p.root.position.z - d.dr * 5.1, -bound, bound)
    );
    camera.lookAt(lookTarget);
  }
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
    const ids = setup.players.slice(0, setup.count).map((s) => s.hero);
    await Promise.all(ids.map((id) => loadHero(id).catch(() => null)));
    disposePlayers();
    state.maze = nextMaze();
    state.goal = { c: SIZE - 2, r: SIZE - 2 };
    state.over = false;
    state.busy = false;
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
    startTurn(true);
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
  const busy = state.busy || state.over || !p;
  document.querySelectorAll('.pad-btn[data-act]').forEach((b) => { b.disabled = busy; });
  const ready = !!p && p.power > 0 && !busy && state.players.length > 1;
  const powerBtn = $('btnPower');
  powerBtn.disabled = !ready;
  powerBtn.classList.toggle('ready', ready);
  $('powerCount').textContent = p ? p.power : 0;
}

function forwardCells(p, max){
  const d = DIRS[p.dir];
  const cells = [];
  let c = p.c, r = p.r;
  while (cells.length < max && isOpen(c + d.dc, r + d.dr)){
    c += d.dc;
    r += d.dr;
    cells.push({ c, r });
  }
  return cells;
}

function turnPlayer(action){
  if (state.busy || state.over) return;
  const p = activePlayer();
  if (!p) return;
  p.dir = (p.dir + (action === 'left' ? 3 : 1)) % 4;
  p.targetYaw = Math.atan2(DIRS[p.dir].dc, DIRS[p.dir].dr);
  const open = isOpen(p.c + DIRS[p.dir].dc, p.r + DIRS[p.dir].dr);
  setHint(`${escapeHTML(p.name)} turned ${action}. ${open ? 'Now press <b>RUN</b>.' : 'That way is closed — turn again.'}`);
  updateMinimap();
}

function askQuestion(){
  if (state.busy || state.over) return;
  const p = activePlayer();
  if (!p) return;
  const d = DIRS[p.dir];
  if (!isOpen(p.c + d.dc, p.r + d.dr)){
    setHint(`Hedge ahead, <b>${escapeHTML(p.name)}</b>. Turn with <b>LEFT</b> or <b>RIGHT</b>.`);
    toast('That way is closed');
    return;
  }

  state.busy = true;
  state.pending = { player: p };
  syncControls();

  const item = nextSentence();
  const spec = HERO_BY_ID[p.heroId];
  $('qWho').textContent = `${p.name.toUpperCase()} · ${spec.label} · SAY IT IN PUNJABI`;
  $('qSentence').textContent = item.en;
  $('qAnswerText').textContent = item.pa;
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
    playHit(p);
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
        endTurn();
      });
    });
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

  const cells = forwardCells(p, 3);
  if (!cells.length){
    state.busy = false;
    endTurn();
    return;
  }
  state.busy = true;
  syncControls();
  runPlayer(p, cells, () => {
    if (p.c === state.goal.c && p.r === state.goal.r){
      finish(p);
    } else {
      state.busy = false;
      endTurn();
    }
  });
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
  setHint(`🏁 <b>${escapeHTML(winner.name)}</b> reached the gate!`);
  toast(`🏆 ${winner.name} wins the race!`, true);
  cameraShake = 0.5;
  spawnBurst(winner.root.position.clone().setY(1.2), ['#ffd76a', '#ff8f4d', '#6ee7b7', '#8ecbff', '#ff9ec4'], 46);
  setTimeout(() => showResult(winner), 850);
}

function showResult(winner){
  $('resultKicker').textContent = 'RACE FINISHED';
  $('resultTitle').textContent = `${winner.name} wins!`;
  $('resultSub').textContent = 'First through the finish gate. New maze, new sentences, same rules.';
  const rows = $('resultRows');
  rows.innerHTML = '';
  const maxDist = (SIZE - 2) + (SIZE - 2);
  const ranked = state.players.slice().sort((a, b) => {
    if (a === winner) return -1;
    if (b === winner) return 1;
    const da = Math.abs(a.c - state.goal.c) + Math.abs(a.r - state.goal.r);
    const db = Math.abs(b.c - state.goal.c) + Math.abs(b.r - state.goal.r);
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
    type: 'walk', cells, idx: 0, speed: RUN_SPEED, done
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
    let budget = dt * mo.speed;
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
        if (p.c === state.goal.c && p.r === state.goal.r){ mo.idx = mo.cells.length; break; }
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
        if (p.c === state.goal.c && p.r === state.goal.r){ mo.idx = mo.cells.length; break; }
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
    p.root.position.y = Math.sin(Math.PI * k) * 0.55;
    p.root.rotation.x = -1.1 * Math.sin(Math.PI * Math.min(1, k * 1.2));
    p.root.rotation.z = 0.24 * Math.sin(Math.PI * k * 2) * (1 - k);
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
const fxList = [];
const particles = [];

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

function shockRing(pos, color){
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.24, 40), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(pos.x, 0.09, pos.z);
  scene.add(ring);
  fxList.push({ kind: 'ring', mesh: ring, mat, t: 0, dur: 0.75 });
}

function makeDragon(){
  const group = new THREE.Group();
  const hide = new THREE.MeshStandardMaterial({ color: '#7d1f2d', roughness: 0.55, metalness: 0.1 });
  const hideLight = new THREE.MeshStandardMaterial({ color: '#b0393f', roughness: 0.5 });
  const belly = new THREE.MeshStandardMaterial({ color: '#e0a35b', roughness: 0.7 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#ffe45c' });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), hide);
  body.scale.set(0.85, 0.72, 1.5);
  group.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), belly);
  chest.scale.set(0.7, 0.5, 1.1);
  chest.position.set(0, -0.14, 0.1);
  group.add(chest);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), hideLight);
  head.scale.set(1, 0.9, 1.15);
  head.position.set(0, 0.18, 0.72);
  group.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.4), hideLight);
  snout.position.set(0, 0.09, 0.98);
  group.add(snout);

  [-1, 1].forEach((side) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.3, 6), hide);
    horn.position.set(side * 0.12, 0.38, 0.68);
    horn.rotation.z = side * 0.3;
    group.add(horn);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), eyeMat);
    eye.position.set(side * 0.11, 0.22, 0.9);
    group.add(eye);
  });

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(0.9, 0.55);
  wingShape.lineTo(1.25, 0.15);
  wingShape.lineTo(0.75, -0.08);
  wingShape.lineTo(0.95, -0.42);
  wingShape.lineTo(0.35, -0.26);
  wingShape.lineTo(0, 0);
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  const wingMat = new THREE.MeshStandardMaterial({ color: '#5a1420', roughness: 0.72, side: THREE.DoubleSide, transparent: true, opacity: 0.95 });
  const wings = [];
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(wingGeo, wingMat);
    wing.position.set(side * 0.22, 0.15, 0.05);
    wing.rotation.y = side > 0 ? 0 : Math.PI;
    wing.rotation.z = side * 0.1;
    group.add(wing);
    wings.push(wing);
  });

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.1, 8), hide);
  tail.position.set(0, -0.02, -0.85);
  tail.rotation.x = -Math.PI / 2;
  group.add(tail);

  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.35, 6), hideLight);
  tailTip.position.set(0, 0.08, -1.5);
  tailTip.rotation.x = -Math.PI / 2;
  group.add(tailTip);

  group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group, wings };
}

function strike(target, kind, onImpact){
  const pos = new THREE.Vector3(target.root.position.x, 1.0, target.root.position.z);
  cameraShake = Math.max(cameraShake, 0.45);
  const go = () => {
    spawnBurst(pos, ['#ffd166', '#ff8a3d', '#ffe9b0', '#ffffff'], 34);
    dustBurst(pos);
    shockRing(new THREE.Vector3(pos.x, 0, pos.z), kind === 'bolt' ? '#9be8ff' : '#ffd27a');
    cameraShake = Math.max(cameraShake, 0.9);
    if (onImpact) onImpact();
  };

  if (kind === 'dragon'){
    const { group, wings } = makeDragon();
    const start = new THREE.Vector3(pos.x + 7, 8.5, pos.z + 5);
    group.position.copy(start);
    scene.add(group);
    toast('🐉 DRAGON STRIKE!', true);
    fxList.push({ kind: 'dragon', group, wings, t: 0, dur: 1.55, start, target: pos, impacted: false, onImpact: go });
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
    const flash = new THREE.PointLight('#bfe9ff', 0, 8);
    flash.position.set(pos.x, 3, pos.z);
    scene.add(flash);
    fxList.push({ kind: 'bolt', line, mat, flash, t: 0, dur: 0.9, pos, impacted: false, onImpact: go, nextFlicker: 0 });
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
      const s = 1 + k * 9;
      fx.mesh.scale.setScalar(s);
      fx.mat.opacity = 0.85 * (1 - k);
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
      let p;
      if (k < 0.34){
        const s = k / 0.34;
        const e = s * s * (3 - 2 * s);
        p = new THREE.Vector3(
          THREE.MathUtils.lerp(fx.start.x, fx.target.x + 0.4, e),
          THREE.MathUtils.lerp(fx.start.y, fx.target.y + 1.25, e),
          THREE.MathUtils.lerp(fx.start.z, fx.target.z + 0.2, e)
        );
        fx.group.lookAt(fx.target.x, fx.target.y + 1.0, fx.target.z);
      } else if (k < 0.6){
        const s = (k - 0.34) / 0.26;
        p = new THREE.Vector3(fx.target.x + 0.4 - s * 0.4, fx.target.y + 1.25 + Math.sin(fx.t * 9) * 0.08, fx.target.z + 0.2);
        fx.group.lookAt(fx.target.x, fx.target.y + 1.0, fx.target.z);
      } else {
        const s = (k - 0.6) / 0.4;
        const e = s * s;
        p = new THREE.Vector3(
          THREE.MathUtils.lerp(fx.target.x, fx.target.x - 8, e),
          THREE.MathUtils.lerp(fx.target.y + 1.25, fx.target.y + 10, e),
          THREE.MathUtils.lerp(fx.target.z, fx.target.z - 6, e)
        );
      }
      fx.group.position.copy(p);
      fx.group.rotation.z = Math.sin(fx.t * 8) * 0.12;
      fx.wings.forEach((wing, wi) => {
        wing.rotation.z = (wi === 0 ? 1 : -1) * (0.15 + Math.sin(fx.t * 17) * 0.5);
      });
      if (!fx.impacted && k >= 0.36){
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
        fx.flash.intensity = 4 + Math.random() * 7;
      }
      if (!fx.impacted && k >= 0.34){
        fx.impacted = true;
        if (fx.onImpact) fx.onImpact();
      }
      if (k >= 1){
        scene.remove(fx.line);
        scene.remove(fx.flash);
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
  const maxDist = (SIZE - 2) + (SIZE - 2);
  state.players.forEach((p, i) => {
    const card = cards[i];
    if (!card) return;
    card.classList.toggle('active', i === state.turn && !state.over);
    card.querySelector('.pm-name').textContent = p.name;
    const dist = Math.abs(p.c - state.goal.c) + Math.abs(p.r - state.goal.r);
    const progress = Math.max(0, Math.min(1, 1 - dist / maxDist));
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

  const gx = state.goal.c * S + S / 2, gy = state.goal.r * S + S / 2;
  mmx.fillStyle = '#ffc651';
  mmx.beginPath(); mmx.arc(gx, gy, S * 0.46, 0, Math.PI * 2); mmx.fill();
  mmx.fillStyle = '#fff8dc';
  mmx.beginPath(); mmx.arc(gx, gy, S * 0.22, 0, Math.PI * 2); mmx.fill();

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
      setHint(`⚡ Power used on <b>${escapeHTML(target.name)}</b>. <b>${escapeHTML(p.name)}</b>, press <b>RUN</b>.`);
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

function resizeRenderer(){
  const stage = $('stage');
  const w = Math.max(1, stage.clientWidth);
  const h = Math.max(1, stage.clientHeight);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

function tick(now){
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;

  if (state.players.length){
    state.players.forEach((p) => {
      const swing = p.hero && p.hero.swing;
      if (p.motion){
        updatePlayerMotion(p, dt);
        if (swing){ swing.position.y = 0; swing.rotation.z = 0; }
      } else if (swing){
        swing.position.y = Math.sin(elapsed * 2.1 + p.bobPhase) * 0.012;
        swing.rotation.z = Math.sin(elapsed * 1.35 + p.bobPhase) * 0.008;
      }

      let diff = p.targetYaw - p.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.yaw += diff * (1 - Math.exp(-10 * dt));
      p.root.rotation.y = p.yaw;

      if (p.hero && p.hero.mixer) p.hero.mixer.update(dt);
    });

    const active = activePlayer();
    if (active && state.screen === 'play'){
      const d = DIRS[active.dir];
      const bound = (SIZE * CELL) / 2 - 0.7;
      camGoal.set(
        THREE.MathUtils.clamp(active.root.position.x - d.dc * 5.1, -bound, bound),
        5.55,
        THREE.MathUtils.clamp(active.root.position.z - d.dr * 5.1, -bound, bound)
      );
      lookGoal.set(active.root.position.x + d.dc * 2.4, 1.0, active.root.position.z + d.dr * 2.4);
      const camK = 1 - Math.exp(-2.9 * dt);
      camera.position.lerp(camGoal, camK);
      lookTarget.lerp(lookGoal, 1 - Math.exp(-4.2 * dt));
      if (cameraShake > 0.001){
        camera.position.x += (Math.random() - 0.5) * cameraShake * 0.24;
        camera.position.y += (Math.random() - 0.5) * cameraShake * 0.16;
        cameraShake *= Math.exp(-6 * dt);
      }
      camera.lookAt(lookTarget);
    }
  }

  updateFx(dt);

  if (finishGlow){
    finishGlow.crystal.rotation.y += dt * 1.5;
    finishGlow.crystal.position.y = 1.32 + Math.sin(elapsed * 1.8) * 0.06;
    finishGlow.ring.material.opacity = 0.6 + Math.sin(elapsed * 2.2) * 0.22;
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

  renderer.render(scene, camera);
}

/* ══════════════════════════════════════════════════════════════
   UI WIRING
   ══════════════════════════════════════════════════════════════ */
document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('selected', b === btn));
    state.mode = btn.dataset.mode;
    $('homeMsg').textContent = '';
  });
});
updateCounts();

$('btnStart').addEventListener('click', () => { startGame(); });
$('btnPower').addEventListener('click', openPower);
$('btnPowerCancel').addEventListener('click', () => $('powerModal').classList.remove('show'));

/* ── teacher gate ───────────────────────────────────────────── */
const ADMIN_PASSWORD = 'Arena001';
function openEditor(){
  bankMode = state.mode;
  $('editorMsg').textContent = '';
  updateCounts();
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
    renderEditor();
  });
});
function addSentence(){
  const en = $('newEn').value.trim();
  const pa = $('newPa').value.trim();
  if (!en || !pa){
    $('editorMsg').textContent = 'Write the English sentence and the Punjabi answer.';
    return;
  }
  bank[bankMode].push({ en, pa });
  saveBank();
  updateCounts();
  renderEditor();
  $('newEn').value = '';
  $('newPa').value = '';
  $('editorMsg').textContent = 'Added.';
  $('newEn').focus();
}
$('btnAddSentence').addEventListener('click', addSentence);
[$('newEn'), $('newPa')].forEach((input) => {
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
  setHint('Question skipped. Turn with <b>LEFT</b> or <b>RIGHT</b>, then press <b>RUN</b>.');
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
state.maze = buildMaze(MAP_SEEDS[0]);
buildMazeMeshes();
updateMinimap();
resizeRenderer();
requestAnimationFrame(tick);
HERO_LIST.forEach((hero) => { loadHero(hero.id).catch(() => {}); });

try {
  if (window.parent !== window) window.parent.postMessage({ type: 'GPA_MAZE_READY' }, window.location.origin);
} catch {}
