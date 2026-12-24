/* Sniper Island: one team hides behind the walls on its island, the other
   team shoots from its sniper deck across the sea. Two shots each, one hit
   is a kill, and bullets go through walls and leave holes. Then the teams
   swap. The team with the most kills wins. */
import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const UP = new THREE.Vector3(0, 1, 0);

const TEAM = {
  blue: { name: 'Team Blue', shirt: '#2f6fe0', dark: '#1a2f73', ring: '#47a0ff', cloth: ['#2f80ff', '#00c2e0', '#7b5cff'], z: -34, s: 1 },
  red: { name: 'Team Red', shirt: '#d23a4c', dark: '#6a1020', ring: '#ff5a6a', cloth: ['#ff2d3f', '#ff8a00', '#ff3fa4'], z: 34, s: -1 },
};
const other = (t) => (t === 'blue' ? 'red' : 'blue');
const DECK_Y = 3.4;

/* ── sound ─────────────────────────────────────────────── */
let AC = null;
const ac = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { /* no sound */ } return AC; };
function tone(f1, f2, dur, type = 'sine', vol = 0.1, delay = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.2, freq = 1200, delay = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination); src.start(t);
}
const sfx = {
  shot: () => { noise(0.35, 0.5, 2600); tone(140, 40, 0.3, 'sine', 0.25); },
  wall: () => { noise(0.12, 0.25, 3500, 0.12); tone(900, 300, 0.08, 'square', 0.04, 0.12); },
  sand: () => noise(0.2, 0.18, 700, 0.12),
  splash: () => noise(0.4, 0.15, 1500, 0.15),
  kill: () => { tone(220, 110, 0.25, 'sawtooth', 0.08, 0.12); [523, 659, 784].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.08, 0.4 + i * 0.09)); },
  tap: () => tone(600, 900, 0.07, 'sine', 0.06),
  turn: () => tone(520, 780, 0.15, 'sine', 0.06),
};

/* ── renderer, scene, camera ───────────────────────────── */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xcdeeff, 90, 300);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 600);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// sky
scene.background = canvasTex(4, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#2f8fe6'); gr.addColorStop(0.55, '#7cc5f5'); gr.addColorStop(1, '#d6f0ff');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}, false);

scene.add(new THREE.HemisphereLight(0xd8eeff, 0xd9b77a, 1.15));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
sun.position.set(40, 70, 25);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 10, far: 200 });
sun.shadow.bias = -0.0005;
scene.add(sun);

/* ── textures ──────────────────────────────────────────── */
const T = {};
T.brick = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#9b8466'; g.fillRect(0, 0, w, h);
  const bh = 32, bw = 64;
  for (let r = 0; r < h / bh; r++) {
    for (let c = -1; c < w / bw + 1; c++) {
      const x = c * bw + (r % 2 ? bw / 2 : 0) + 2, y = r * bh + 2;
      const l = rand(54, 70), hue = rand(26, 36);
      const gr = g.createLinearGradient(0, y, 0, y + bh);
      gr.addColorStop(0, `hsl(${hue},38%,${l + 6}%)`); gr.addColorStop(1, `hsl(${hue},40%,${l - 6}%)`);
      g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, bw - 4, bh - 4, 4); g.fill();
      for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${rand(0.03, 0.09)})`; g.fillRect(x + rand(0, bw - 6), y + rand(0, bh - 6), rand(2, 6), rand(1, 3)); }
    }
  }
  // moss creeping along the lower bricks
  for (let i = 0; i < 26; i++) {
    const x = rand(0, w), y = rand(h * 0.45, h), r = rand(8, 26);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(98,140,48,.55)'); gr.addColorStop(1, 'rgba(98,140,48,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
});
T.sand = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#e8c98a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '120,80,30' : '255,250,230'},${rand(0.04, 0.14)})`; g.fillRect(rand(0, w), rand(0, h), rand(1, 2.5), rand(1, 2.5)); }
});
T.wood = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#b07a42'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = `hsl(28,${rand(42, 52)}%,${rand(38, 48)}%)`; g.fillRect(0, i * 64 + 3, w, 58);
    for (let k = 0; k < 30; k++) { g.strokeStyle = `rgba(60,30,10,${rand(0.08, 0.2)})`; g.lineWidth = 1; g.beginPath(); const y = i * 64 + rand(6, 58); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rand(-3, 3), w * 0.6, y + rand(-3, 3), w, y + rand(-2, 2)); g.stroke(); }
  }
  g.strokeStyle = '#6b4320'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
  g.beginPath(); g.moveTo(10, 10); g.lineTo(w - 10, h - 10); g.stroke();
});
T.hole = canvasTex(128, 128, (g, w, h) => {
  const c = w / 2;
  let gr = g.createRadialGradient(c, c, 0, c, c, c * 0.62);
  gr.addColorStop(0, 'rgba(225,205,170,.0)'); gr.addColorStop(0.55, 'rgba(235,215,180,.55)'); gr.addColorStop(1, 'rgba(235,215,180,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(30,18,8,.75)'; g.lineWidth = 2.4;
  for (let i = 0; i < 7; i++) {
    let a = (i / 7) * Math.PI * 2 + rand(-0.3, 0.3), r = 10; g.beginPath(); g.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
    while (r < c * 0.85) { r += rand(6, 12); a += rand(-0.35, 0.35); g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); }
    g.stroke();
  }
  gr = g.createRadialGradient(c, c, 0, c, c, 27);
  gr.addColorStop(0, '#000'); gr.addColorStop(0.7, '#120a04'); gr.addColorStop(1, 'rgba(20,12,6,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(c, c, 27, 0, Math.PI * 2); g.fill();
}, false);
T.glow = canvasTex(64, 64, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
}, false);

// a box whose texture keeps the same scale whatever its size (u, v in world units / tile)
function boxGeo(w, h, d, tu = 4, tv = 2) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * size[f][0] / tu, uv.getY(k) * size[f][1] / tv); }
  return g;
}
const M = {
  brick: new THREE.MeshStandardMaterial({ map: T.brick, roughness: 0.92, transparent: true, opacity: 1 }),
  cap: new THREE.MeshStandardMaterial({ color: '#d8c3a0', roughness: 0.9, transparent: true, opacity: 1 }),
  sand: new THREE.MeshStandardMaterial({ map: T.sand, roughness: 1 }),
  wet: new THREE.MeshStandardMaterial({ color: '#cfae72', roughness: 0.8 }),
  wood: new THREE.MeshStandardMaterial({ map: T.wood, roughness: 0.85, transparent: true, opacity: 1 }),
  plank: new THREE.MeshStandardMaterial({ color: '#9a6a3a', roughness: 0.85 }),
  metal: new THREE.MeshStandardMaterial({ color: '#c0463a', roughness: 0.5, metalness: 0.4 }),
  trunk: new THREE.MeshStandardMaterial({ color: '#8a6440', roughness: 0.95 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#3f9a3a', roughness: 0.8, side: THREE.DoubleSide }),
};
T.sand.repeat.set(6, 6);

/* ── the sea ───────────────────────────────────────────── */
const seaGeo = new THREE.PlaneGeometry(600, 600, 90, 90); seaGeo.rotateX(-Math.PI / 2);
const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#1e8fe0', roughness: 0.28, metalness: 0.15 }));
sea.position.y = -0.35; sea.receiveShadow = true; sea.userData.kind = 'water'; scene.add(sea);
const seaBase = seaGeo.attributes.position.array.slice();
function stepSea(t) {
  const p = seaGeo.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) { const x = seaBase[i], z = seaBase[i + 2]; p[i + 1] = Math.sin(x * 0.12 + t * 1.1) * 0.13 + Math.cos(z * 0.1 + t * 1.4) * 0.11; }
  seaGeo.attributes.position.needsUpdate = true; seaGeo.computeVertexNormals();
}
// clouds
for (let i = 0; i < 16; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffffff, transparent: true, opacity: rand(0.55, 0.85), depthWrite: false, fog: false }));
  const a = rand(0, Math.PI * 2), r = rand(140, 220);
  sp.position.set(Math.cos(a) * r, rand(35, 70), Math.sin(a) * r); sp.scale.set(rand(40, 80), rand(14, 22), 1); scene.add(sp);
}

/* ── islands: sand, walls, crates, palm trees, the sniper deck ── */
const solids = [];   // meshes the bullet can hit
const covers = [];   // xz boxes the hiders walk around
const ISL = {};
function addMesh(geo, mat, x, y, z, kind, parent = scene) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; m.userData.kind = kind;
  parent.add(m); if (kind) solids.push(m); return m;
}
let coverTeam = null;
function addCover(x, z, w, d) { covers.push({ team: coverTeam, x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }); }

function wall(x, z, len, withWindow, group) {
  const H = 2.5, D = 0.5;
  if (!withWindow) addMesh(boxGeo(len, H, D), M.brick, x, H / 2, z, 'wall', group);
  else {
    const ww = 1.0, y0 = 1.15, y1 = 1.85, side = (len - ww) / 2;
    addMesh(boxGeo(len, y0, D), M.brick, x, y0 / 2, z, 'wall', group);
    addMesh(boxGeo(len, H - y1, D), M.brick, x, (H + y1) / 2, z, 'wall', group);
    addMesh(boxGeo(side, y1 - y0, D), M.brick, x - (ww + side) / 2, (y0 + y1) / 2, z, 'wall', group);
    addMesh(boxGeo(side, y1 - y0, D), M.brick, x + (ww + side) / 2, (y0 + y1) / 2, z, 'wall', group);
  }
  addMesh(new THREE.BoxGeometry(len + 0.12, 0.14, D + 0.14), M.cap, x, H + 0.07, z, 'wall', group);
  addCover(x, z, len, D);
}
function crate(x, z, stack, group) {
  const s = 1.15;
  for (let i = 0; i < stack; i++) { const m = addMesh(boxGeo(s, s, s, 1.15, 1.15), M.wood, x, s / 2 + i * s, z, 'wood', group); m.rotation.y = rand(-0.2, 0.2); }
  addCover(x, z, s + 0.1, s + 0.1);
}
function barrel(x, z, group) {
  addMesh(new THREE.CylinderGeometry(0.42, 0.42, 1.25, 18), M.metal, x, 0.625, z, 'solid', group);
  addCover(x, z, 0.9, 0.9);
}
function palm(x, z, lean, group) {
  const g = new THREE.Group(); g.position.set(x, 0, z); group.add(g);
  let px = 0, py = 0;
  for (let i = 0; i < 7; i++) {
    const seg = addMesh(new THREE.CylinderGeometry(0.2 - i * 0.015, 0.24 - i * 0.015, 1.05, 10), M.trunk, px, py + 0.5, 0, 'solid', g);
    seg.rotation.z = -lean * 0.9; px += Math.sin(lean) * 1.0 * (i / 6 + 0.4); py += 0.98;
  }
  for (let i = 0; i < 8; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.2, 4, 1, true), M.leaf);
    leaf.castShadow = true; leaf.position.set(px, py + 0.2, 0);
    leaf.rotation.set(0, (i / 8) * Math.PI * 2, 0); leaf.rotateX(Math.PI / 2 - 0.35); leaf.translateY(1.4); g.add(leaf);
  }
  addCover(x, z, 0.6, 0.6);
}

function buildIsland(team, solo) {
  // rebuilding: take away the old island first
  const old = ISL[team];
  if (old) {
    scene.remove(old.group);
    const mine = new Set(); old.group.traverse((o) => mine.add(o));
    for (let i = solids.length - 1; i >= 0; i--) if (mine.has(solids[i])) solids.splice(i, 1);
    for (let i = covers.length - 1; i >= 0; i--) if (covers[i].team === team) covers.splice(i, 1);
  }
  coverTeam = team;
  const { z: c, s } = TEAM[team], g = new THREE.Group(); scene.add(g);
  const ground = addMesh(new THREE.CylinderGeometry(1, 1.06, 1, 72), M.sand, 0, -0.5, c, 'ground', g);
  ground.scale.set(18, 1, 12);
  const rim = addMesh(new THREE.CylinderGeometry(1, 1.1, 1, 72), M.wet, 0, -0.62, c, 'ground', g);
  rim.scale.set(19.3, 1, 13.2);
  const shallow = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: '#68e0dc', transparent: true, opacity: 0.55, depthWrite: false }));
  shallow.rotation.x = -Math.PI / 2; shallow.scale.set(23, 16.5, 1); shallow.position.set(0, -0.28, c); g.add(shallow);

  // front row of walls, facing the other island, with gaps between them
  const zf = c + s * 3.5;
  let x = -14.5;
  if (solo) {
    // 1 vs 1: just this one row of walls, with some open gaps and a few crates in the gaps
    let n = 0;
    while (x < 13.5) {
      const len = rand(3.6, 5.4); if (x + len > 14.5) break;
      wall(x + len / 2, zf, len, len > 4.2 && Math.random() < 0.35, g);
      x += len;
      const gap = rand(1.6, 2.6);
      if (n % 2 === 1 && x + gap < 14) crate(x + gap / 2, zf, Math.random() < 0.5 ? 2 : 1, g);
      x += gap; n++;
    }
  }
  while (!solo && x < 13.5) {
    const len = rand(3.4, 5.6); if (x + len > 14.5) break;
    wall(x + len / 2, zf, len, len > 4 && Math.random() < 0.45, g);
    x += len + rand(1.1, 2.3);
  }
  // a second, broken row and some crates and barrels behind
  const z2 = c - s * 0.6;
  if (!solo) [-9.5, 0.5, 9].forEach((bx) => { const len = rand(2.2, 3.4); wall(bx + rand(-1.5, 1.5), z2 + rand(-0.4, 0.4), len, false, g); });
  const extras = solo ? [] : [[-5, 0.9], [4.8, 1.6], [-12.4, -2.2], [12.2, -2.4], [-2.2, -3.2], [7.6, -3.6]];
  extras.forEach(([ex, ez], i) => {
    const px = ex + rand(-0.6, 0.6), pz = c + s * ez;
    if (i % 3 === 2) barrel(px, pz, g); else crate(px, pz, Math.random() < 0.5 ? 2 : 1, g);
  });
  palm(-15.6, c - s * 3, 0.25, g); palm(15.4, c - s * 4.5, -0.3, g);

  // the sniper deck at the back, raised above the walls
  const dz = c - s * 8.6, deckFrom = g.children.length;
  addMesh(boxGeo(10, 0.3, 2.8, 2, 2), M.plank, 0, DECK_Y - 0.15, dz, 'solid', g);
  for (const lx of [-4.7, 4.7]) for (const lz of [-1.2, 1.2]) addMesh(new THREE.CylinderGeometry(0.13, 0.13, DECK_Y, 8), M.plank, lx, DECK_Y / 2 - 0.3, dz + lz, 'solid', g);
  addMesh(new THREE.BoxGeometry(10, 0.12, 0.12), M.plank, 0, DECK_Y + 0.75, dz + s * 1.35, 'solid', g);
  for (let i = 0; i < 6; i++) addMesh(new THREE.BoxGeometry(0.1, 0.75, 0.1), M.plank, -4.8 + i * 1.92, DECK_Y + 0.37, dz + s * 1.35, 'solid', g);

  const deck = g.children.slice(deckFrom);
  ISL[team] = { solo, deck, c, s, zf, dz, group: g, spawn: new THREE.Vector3(0, 0, c - s * 6.2) };
  coverTeam = null;
}
buildIsland('blue'); buildIsland('red');

/* ── characters: chunky soldiers in team colours ───────── */
function makeSoldier(pl) {
  const shirt = new THREE.MeshStandardMaterial({ color: TEAM[pl.team].shirt, roughness: 0.75 });
  const band = new THREE.MeshStandardMaterial({ color: pl.cloth, roughness: 0.6 });
  const pants = new THREE.MeshStandardMaterial({ color: '#2d3340', roughness: 0.85 });
  const skin = new THREE.MeshStandardMaterial({ color: ['#f1c7a0', '#d9a37a', '#b07a52'][pl.i % 3], roughness: 0.7 });
  const boot = new THREE.MeshStandardMaterial({ color: '#3b2a1e', roughness: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: '#23262c', roughness: 0.45, metalness: 0.5 });
  const stock = new THREE.MeshStandardMaterial({ color: '#6b4222', roughness: 0.7 });
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const mesh = (geo, mat, x, y, z, parent = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.userData.pl = pl; parent.add(m); return m; };
  const limb = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); body.add(p); return p; };
  const legL = limb(-0.13, 0.9), legR = limb(0.13, 0.9);
  for (const leg of [legL, legR]) { mesh(new THREE.CapsuleGeometry(0.12, 0.55, 4, 10), pants, 0, -0.4, 0, leg); mesh(new THREE.BoxGeometry(0.2, 0.14, 0.32), boot, 0, -0.84, 0.05, leg); }
  const torso = mesh(new THREE.CapsuleGeometry(0.26, 0.38, 6, 14), shirt, 0, 1.22, 0); torso.scale.z = 0.75;
  mesh(new THREE.TorusGeometry(0.235, 0.04, 8, 20), boot, 0, 0.98, 0).rotation.x = Math.PI / 2;
  const head = new THREE.Group(); head.position.set(0, 1.66, 0); body.add(head);
  mesh(new THREE.SphereGeometry(0.21, 20, 16), skin, 0, 0, 0, head);
  const hb = mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.08, 20, 1, true), band, 0, 0.07, 0, head); hb.material = band;
  [-0.075, 0.075].forEach((ex) => mesh(new THREE.SphereGeometry(0.03, 8, 8), dark, ex, 0.0, 0.19, head));
  const hair = mesh(new THREE.SphereGeometry(0.22, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.3), new THREE.MeshStandardMaterial({ color: '#2a1d14', roughness: 0.9 }), 0, 0.03, -0.01, head);
  hair.scale.set(1, 0.9, 1.02);
  // the band's tails
  const tail = mesh(new THREE.BoxGeometry(0.05, 0.22, 0.03), band, 0.06, -0.02, -0.22, head); tail.rotation.z = 0.4;
  const arm = (x) => { const p = limb(x, 1.45); mesh(new THREE.CapsuleGeometry(0.075, 0.42, 4, 8), shirt, 0, -0.26, 0, p); mesh(new THREE.SphereGeometry(0.075, 10, 8), skin, 0, -0.54, 0, p); return p; };
  const armL = arm(-0.34), armR = arm(0.34);
  // the rifle, held in front of the chest
  const gun = new THREE.Group(); body.add(gun);
  mesh(new THREE.BoxGeometry(0.08, 0.13, 0.48), dark, 0, 0, 0.05, gun);
  mesh(new THREE.BoxGeometry(0.07, 0.15, 0.3), stock, 0, -0.02, -0.33, gun);
  const bar = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8), dark, 0, 0.02, 0.6, gun); bar.rotation.x = Math.PI / 2;
  const sc = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 10), dark, 0, 0.11, 0.08, gun); sc.rotation.x = Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.05, 0.16, 0.08), dark, 0, -0.12, 0.12, gun);
  const tip = new THREE.Object3D(); tip.position.set(0, 0.02, 0.92); gun.add(tip);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; root.add(shadow);
  root.traverse((o) => { if (o.isMesh && o !== shadow) o.userData.pl = pl; });
  head.traverse((o) => { if (o.isMesh) o.userData.part = 'head'; });
  return { root, body, head, legL, legR, armL, armR, gun, tip, mode: 'idle', t: rand(0, 5), path: null, yawT: null, aim: 0, fall: 0, sit: false, sitK: 0, hitT: 1 };
}
function stepRig(r, dt) {
  r.t += dt;
  if (r.path) {
    const pos = r.root.position, tgt = r.path[0], d = tgt.clone().sub(pos); d.y = 0;
    const len = d.length(), step = 4.6 * dt;
    if (len > 0.01) r.yawT = Math.atan2(d.x, d.z);
    if (len <= step) { pos.x = tgt.x; pos.z = tgt.z; r.path.shift(); if (!r.path.length) { r.path = null; r.mode = 'idle'; r.onArrive && r.onArrive(); } }
    else pos.addScaledVector(d, step / len);
  }
  if (r.yawT != null) { let dy = r.yawT - r.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); r.root.rotation.y += dy * Math.min(1, dt * 12); }
  const run = r.mode === 'run' ? 1 : 0, sw = Math.sin(r.t * 11) * run;
  r.sitK += ((r.sit ? 1 : 0) - r.sitK) * Math.min(1, dt * 9);
  const sk = r.sitK;
  // sitting on the sand: hips down, legs out in front
  r.legL.rotation.set(THREE.MathUtils.lerp(sw * 0.85, -1.45, sk), 0, -0.12 * sk);
  r.legR.rotation.set(THREE.MathUtils.lerp(-sw * 0.85, -1.45, sk), 0, 0.12 * sk);
  r.body.position.y = Math.abs(Math.sin(r.t * 11)) * 0.06 * run + Math.sin(r.t * 2) * 0.01 - sk * 0.76;
  if (r.hitT < 1) { r.hitT = Math.min(1, r.hitT + dt * 2.2); r.body.rotation.z = Math.sin(r.hitT * 24) * 0.22 * (1 - r.hitT); } else r.body.rotation.z *= 0.8;
  r.aim += ((r.mode === 'aim' ? 1 : 0) - r.aim) * Math.min(1, dt * 10);
  const a = r.aim;
  // arms: holding the rifle low, or up at the shoulder when aiming
  r.armR.rotation.set(THREE.MathUtils.lerp(-0.75 + sw * 0.3, -1.5, a), 0, THREE.MathUtils.lerp(0.35, 0.08, a));
  r.armL.rotation.set(THREE.MathUtils.lerp(-0.95 - sw * 0.3, -1.45, a), 0, THREE.MathUtils.lerp(-0.6, -0.45, a));
  r.gun.position.set(THREE.MathUtils.lerp(0.05, 0.12, a), THREE.MathUtils.lerp(1.08, 1.43, a), THREE.MathUtils.lerp(0.32, 0.42, a));
  r.gun.rotation.set(THREE.MathUtils.lerp(0.5, 0, a), THREE.MathUtils.lerp(-0.6, 0, a), THREE.MathUtils.lerp(0.25, 0, a));
  r.head.rotation.x = THREE.MathUtils.lerp(Math.sin(r.t * 1.3) * 0.03, 0.05, a);
  if (r.mode === 'dead') { r.fall = Math.min(1, r.fall + dt * 2.6); const k = 1 - Math.pow(1 - r.fall, 3); r.root.rotation.x = -k * 1.5; r.root.position.y = (r.baseY || 0) + k * 0.25; }
}

/* ── setup ─────────────────────────────────────────────── */
const setup = Object.assign({ n: 2, blue: [], red: [] }, (() => { try { return JSON.parse(localStorage.getItem('gp-sniper-setup')) || {}; } catch (e) { return {}; } })());
const save = () => { try { localStorage.setItem('gp-sniper-setup', JSON.stringify(setup)); } catch (e) { /* fine */ } };
function renderSetup() {
  const m = $('modes'); m.innerHTML = '';
  [1, 2, 3].forEach((n) => { const b = document.createElement('button'); b.textContent = `${n} vs ${n}`; b.className = setup.n === n ? 'on' : ''; b.onclick = () => { setup.n = n; save(); renderSetup(); }; m.appendChild(b); });
  ['blue', 'red'].forEach((t) => {
    const box = $(t === 'blue' ? 'nb' : 'nr'); box.innerHTML = '';
    for (let i = 0; i < setup.n; i++) {
      const r = document.createElement('label'); r.className = 'nm'; r.style.setProperty('--c', TEAM[t].cloth[i]);
      r.innerHTML = '<i></i><input maxlength="10">';
      const inp = r.querySelector('input'); inp.placeholder = (t === 'blue' ? 'Blue' : 'Red') + (i + 1); inp.value = setup[t][i] || '';
      inp.oninput = () => { setup[t][i] = inp.value; save(); };
      box.appendChild(r);
    }
  });
}
renderSetup();

/* ── state ─────────────────────────────────────────────── */
const S = { phase: 'setup', players: [], round: 0, half: 0, hideTeam: 'blue', queue: [], cur: null, shots: 0, busy: false, holes: [], zoom: 0, zoomT: 0, yaw: 0, pitch: 0, yaw0: 0, pitch0: 0, camPos: new THREE.Vector3(0, 30, 80), camLook: new THREE.Vector3(), reveal: 0 };
const teamOf = (t) => S.players.filter((p) => p.team === t);
const kills = (t) => teamOf(t).reduce((n, p) => n + p.kills, 0);

function newGame() {
  ['blue', 'red'].forEach((t) => { if (ISL[t].solo !== (setup.n === 1)) buildIsland(t, setup.n === 1); });
  S.players.forEach((p) => scene.remove(p.rig.root));
  S.players = [];
  ['blue', 'red'].forEach((team) => {
    for (let i = 0; i < setup.n; i++) {
      const p = { team, i, name: (setup[team][i] || '').trim() || (team === 'blue' ? 'Blue' : 'Red') + (i + 1), cloth: TEAM[team].cloth[i], hp: 100, kills: 0, dead: false };
      p.rig = makeSoldier(p); scene.add(p.rig.root); S.players.push(p);
    }
  });
  S.round = 0; buildHud(); startRound();
}
function deckSpot(p) {
  const isl = ISL[p.team], n = setup.n, xs = n === 1 ? [0] : n === 2 ? [-1.8, 1.8] : [-3, 0, 3];
  return new THREE.Vector3(xs[p.i] * isl.s, DECK_Y, isl.dz);
}
function placeOnDeck(p) {
  const r = p.rig, v = deckSpot(p);
  r.root.position.copy(v); r.baseY = DECK_Y; r.root.rotation.set(0, ISL[p.team].s > 0 ? 0 : Math.PI, 0); r.yawT = r.root.rotation.y;
  r.mode = 'idle'; r.path = null; r.fall = 0; r.root.visible = true; r.sit = false; r.root.rotation.x = 0;
}
function startRound() {
  S.holes.forEach((h) => scene.remove(h)); S.holes = [];
  S.players.forEach((p) => { p.hp = 100; p.dead = false; placeOnDeck(p); });
  S.half = 0;
  S.hideTeam = S.round % 2 === 0 ? 'blue' : 'red';
  updateHud(); startHalf();
}
function startHalf() {
  // nobody left to shoot: the round is decided
  if (!teamOf(other(S.hideTeam)).some((p) => !p.dead)) return endRound();
  S.phase = 'cover';
  showCover(S.hideTeam, 'HIDE', () => beginHiding());
}
function showCover(team, word, go) {
  $('sit').classList.remove('on');
  $('cover').className = team; $('cvT').textContent = TEAM[team].name; $('cvS').textContent = word;
  $('cover').hidden = false; $('act').classList.remove('on'); $('banner').hidden = true;
  $('cvGo').onclick = () => { ac(); sfx.turn(); $('cover').hidden = true; go(); };
}

/* ── hiding ────────────────────────────────────────────── */
function beginHiding() {
  S.queue = teamOf(S.hideTeam).filter((p) => !p.dead);
  nextHider();
}
function nextHider() {
  const p = S.queue.shift();
  if (!p) { S.phase = 'cover'; showCover(other(S.hideTeam), 'SHOOT', beginShooting); return; }
  S.cur = p; S.phase = 'hide';
  const r = p.rig, isl = ISL[p.team];
  r.root.position.copy(isl.spawn); r.baseY = 0; r.root.rotation.set(0, isl.s > 0 ? 0 : Math.PI, 0); r.yawT = r.root.rotation.y; r.mode = 'idle'; r.path = null;
  r.sit = false; S.orb = { yaw: ISL[p.team].s > 0 ? Math.PI : 0, pitch: 0.32, dist: innerWidth < innerHeight ? 5.8 : 4.8 }; setBanner(p.name, 'Hiding'); setAct('HIDE', true); setSit(true); updateHud();
}
function inIsland(x, z, c) { return (x / 16.4) ** 2 + ((z - c) / 10.6) ** 2 <= 1; }
function blockedAt(x, z, pad = 0.45) { return covers.find((b) => x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad); }
function segHits(ax, az, bx, bz, b, pad = 0.4) {
  for (let i = 1; i < 20; i++) { const t = i / 20, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad) return true; }
  return false;
}
function hideTap(pt) {
  const p = S.cur, r = p.rig, isl = ISL[p.team];
  let x = clamp(pt.x, -15, 15), z = pt.z;
  // stay behind the front walls and on the sand, away from the deck
  if (isl.s * (z - isl.zf) > -0.6) z = isl.zf - isl.s * 0.6;
  if (isl.s * (z - (isl.c - isl.s * 7)) < 0) z = isl.c - isl.s * 7;
  if (!inIsland(x, z, isl.c)) return;
  const b = blockedAt(x, z);
  if (b) z = isl.s > 0 ? b.z0 - 0.5 : b.z1 + 0.5;
  // walk round anything in the way
  const from = r.root.position, path = [];
  // go round each wall in the way: along its near side to the end, then past it
  let cx = from.x, cz = from.z;
  for (let k = 0; k < 3; k++) {
    const hit = covers.find((c) => segHits(cx, cz, x, z, c));
    if (!hit) break;
    const left = hit.x0 - 0.7, right = hit.x1 + 0.7;
    const side = Math.abs(cx - left) + Math.abs(x - left) < Math.abs(cx - right) + Math.abs(x - right) ? left : right;
    const near = cz < hit.z0 ? hit.z0 - 0.6 : hit.z1 + 0.6, far = cz < hit.z0 ? hit.z1 + 0.6 : hit.z0 - 0.6;
    path.push(new THREE.Vector3(side, 0, near), new THREE.Vector3(side, 0, far));
    cx = side; cz = far;
  }
  path.push(new THREE.Vector3(x, 0, z));
  r.sit = false; setSit(true);
  r.path = path; r.mode = 'run'; r.onArrive = () => { r.yawT = isl.s > 0 ? 0 : Math.PI; };
  marker(x, z, p.cloth); sfx.tap();
}
const markers = [];
function marker(x, z, col) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.45, 28), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.04, z); scene.add(m); markers.push({ m, t: 0 });
}

/* ── shooting ──────────────────────────────────────────── */
function beginShooting() {
  const team = other(S.hideTeam);
  S.queue = teamOf(team).filter((p) => !p.dead);
  // hiders face the enemy and wait
  teamOf(S.hideTeam).forEach((p) => { if (!p.dead) { p.rig.path = null; p.rig.mode = 'idle'; p.rig.yawT = ISL[p.team].s > 0 ? 0 : Math.PI; } });
  nextShooter();
}
function nextShooter() {
  const alive = teamOf(S.hideTeam).filter((p) => !p.dead);
  const p = alive.length ? S.queue.shift() : null;
  if (!p) return endHalf();
  S.cur = p; S.shots = 2; S.phase = 'shoot'; S.busy = false;
  placeOnDeck(p);
  // look straight at the other island
  const eye = shooterEye(p), target = new THREE.Vector3(0, 1.2, ISL[S.hideTeam].c + ISL[S.hideTeam].s * 2);
  const d = target.clone().sub(eye);
  S.yaw0 = S.yaw = Math.atan2(d.x, d.z); S.pitch0 = S.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
  S.zoomT = 0;
  setBanner(p.name, ''); setAct('SHOOT', true); updateHud(); sfx.turn();
}
function shooterEye(p) { return p.rig.root.position.clone().add(new THREE.Vector3(0, 1.55, 0)); }
function aimDir() { return new THREE.Vector3(Math.sin(S.yaw) * Math.cos(S.pitch), Math.sin(S.pitch), Math.cos(S.yaw) * Math.cos(S.pitch)); }

const ray = new THREE.Raycaster();
function fire() {
  if (S.phase !== 'shoot' || S.busy) return;
  S.busy = true; S.shots--; setBanner(S.cur.name, ''); sfx.shot();
  S.cur.rig.mode = 'aim';
  $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 70);
  S.kick = 1;
  // from the eye, straight through the crosshair
  const from = camera.position.clone(), dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  ray.set(from, dir); ray.far = 400;
  const targets = solids.concat([sea]);
  S.players.forEach((p) => { if (p !== S.cur) p.rig.root.traverse((o) => { if (o.isMesh && o.userData.pl) targets.push(o); }); });
  const hits = ray.intersectObjects(targets, false);
  let killed = null, hurt = null, head = false, endPoint = from.clone().addScaledVector(dir, 200);
  for (const h of hits) {
    const pl = h.object.userData.pl;
    if (pl) {
      if (pl.team === S.hideTeam && !pl.dead) {
        head = h.object.userData.part === 'head';
        pl.hp = 0; // one bullet touch kills
        if (pl.hp <= 0) killed = pl; else hurt = pl;
        endPoint = h.point; break;
      }
      if (pl.team === S.hideTeam) { endPoint = h.point; break; } // a body stops it
      continue; // the shooter's own team on the deck
    }
    const kind = h.object.userData.kind;
    if (kind === 'wall' || kind === 'wood') { addHole(h); setTimeout(sfx.wall, 0); continue; } // through the wall, leaving a hole
    endPoint = h.point;
    if (kind === 'water') { splash(h.point); sfx.splash(); } else { addHole(h, kind === 'ground' ? 0.7 : 1); puff(h.point); sfx.sand(); }
    break;
  }
  if (killed) {
    killed.dead = true; killed.hp = 0; S.cur.kills++;
    killed.rig.mode = 'dead'; killed.rig.fall = 0; killed.rig.baseY = 0; killed.rig.path = null;
    burst(endPoint); sfx.kill(); showMsg(head ? 'HEADSHOT!' : 'ELIMINATED!', true);
  } else if (hurt) {
    hurt.rig.hitT = 0; burst(endPoint); sfx.wall(); showMsg('-70', true);
  }
  updateHud();
  setTimeout(() => {
    S.zoomT = 0; S.cur.rig.mode = 'idle';
    setTimeout(() => {
      const left = teamOf(S.hideTeam).some((p) => !p.dead);
      if (!left) return endHalf();
      if (S.shots > 0) { S.busy = false; setBanner(S.cur.name, ''); return; }
      nextShooter();
    }, 550);
  }, killed || hurt ? 1300 : 900);
}
function addHole(h, scale = 1) {
  if (!h.face) return;
  const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62 * scale, 0.62 * scale), new THREE.MeshBasicMaterial({ map: T.hole, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.position.copy(h.point).addScaledVector(n, 0.015); m.lookAt(h.point.clone().add(n)); m.rotateZ(rand(0, 6.3));
  scene.add(m); S.holes.push(m);
  for (let i = 0; i < 5; i++) spark(h.point, n, '#d9c3a0', 0.12);
}

/* ── effects ───────────────────────────────────────────── */
const fx = [];
function sprite(col, size) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: col, transparent: true, depthWrite: false })); s.scale.setScalar(size); scene.add(s); return s; }
function spark(p, n, col, size) {
  const s = sprite(col, size), v = n.clone().multiplyScalar(rand(1, 2.5)).add(new THREE.Vector3(rand(-1, 1), rand(0, 1.5), rand(-1, 1)));
  s.position.copy(p); fx.push({ s, v, t: 0, life: rand(0.4, 0.7), g: 6, size });
}
function puff(p) { for (let i = 0; i < 10; i++) spark(p, UP, '#e7cf9a', 0.5); }
function splash(p) { for (let i = 0; i < 16; i++) { const s = sprite('#ffffff', 0.4); s.position.copy(p); fx.push({ s, v: new THREE.Vector3(rand(-1, 1), rand(3, 6), rand(-1, 1)), t: 0, life: rand(0.6, 1), g: 9, size: 0.4 }); } }
function burst(p) { ['#ffd34d', '#ff6a3d', '#ffffff'].forEach((c) => { for (let i = 0; i < 8; i++) spark(p, UP, c, 0.4); }); }
function stepFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t += dt; f.v.y -= f.g * dt; f.s.position.addScaledVector(f.v, dt);
    const k = f.t / f.life; f.s.material.opacity = 1 - k; f.s.scale.setScalar(f.size * (1 + k));
    if (k >= 1) { scene.remove(f.s); f.s.material.dispose(); fx.splice(i, 1); }
  }
  for (let i = markers.length - 1; i >= 0; i--) { const mk = markers[i]; mk.t += dt; mk.m.scale.setScalar(1 + mk.t * 1.5); mk.m.material.opacity = 1 - mk.t / 0.8; if (mk.t > 0.8) { scene.remove(mk.m); markers.splice(i, 1); } }
}
function showMsg(text, kill) {
  const m = $('msg'); m.textContent = text; m.className = kill ? 'kill' : '';
  requestAnimationFrame(() => m.classList.add('on')); clearTimeout(showMsg.t); showMsg.t = setTimeout(() => m.classList.remove('on'), 1200);
}

/* ── end of a half, a round, the game ──────────────────── */
function endHalf() {
  S.phase = 'reveal'; S.busy = true; setAct('', false); $('banner').hidden = true;
  S.zoomT = 0; S.reveal = 1; // walls turn see-through: where was everyone?
  setTimeout(() => {
    S.reveal = 0;
    if (S.half === 0) {
      S.half = 1; S.hideTeam = other(S.hideTeam);
      // survivors of the first half go back to their deck to shoot later
      teamOf(other(S.hideTeam)).forEach((p) => { if (!p.dead) placeOnDeck(p); });
      startHalf();
    } else endRound();
  }, 2600);
}
function endRound() {
  const b = kills('blue'), r = kills('red');
  if (b === r) { S.round++; showMsg('DRAW!', false); setTimeout(startRound, 1300); return; }
  const win = b > r ? 'blue' : 'red';
  S.phase = 'over';
  $('wteam').textContent = '🏆 ' + TEAM[win].name; $('wteam').style.color = TEAM[win].shirt;
  const wk = $('wk'); wk.innerHTML = '';
  S.players.forEach((p) => { const s = document.createElement('span'); s.style.setProperty('--c', p.cloth); s.textContent = `${p.name} · ${p.kills}`; wk.appendChild(s); });
  $('over').hidden = false; teamOf(win).forEach((p) => { if (!p.dead) p.rig.mode = 'idle'; });
}

/* ── HUD ───────────────────────────────────────────────── */
function iconSvg(p) {
  const C = 2 * Math.PI * 24, k = p.hp / 100, t = TEAM[p.team];
  return `<svg class="ic" viewBox="0 0 56 56"><circle cx="28" cy="28" r="27" fill="${t.dark}"/>
    <circle cx="28" cy="28" r="24" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="5"/>
    <circle cx="28" cy="28" r="24" fill="none" stroke="${k > 0 ? t.ring : '#ff3b3b'}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C * k} ${C}" transform="rotate(-90 28 28)"/>
    <circle cx="28" cy="28" r="19" fill="${t.shirt}"/>
    <clipPath id="c${p.team}${p.i}"><circle cx="28" cy="28" r="19"/></clipPath>
    <g clip-path="url(#c${p.team}${p.i})"><ellipse cx="28" cy="49" rx="15" ry="13" fill="#1d1f26"/><circle cx="28" cy="25" r="9" fill="#f1c7a0"/><path d="M19 24a9 9 0 0 1 18 0z" fill="#2a1d14"/><rect x="18.5" y="22" width="19" height="3.5" fill="${p.cloth}"/></g>
    <text x="28" y="53" text-anchor="middle" font-family="Baloo 2,sans-serif" font-weight="800" font-size="11" fill="#fff" stroke="#000" stroke-width="2.5" paint-order="stroke">${Math.ceil(p.hp)}</text></svg>`;
}
const KSVG = '<svg viewBox="0 0 24 24" fill="none" stroke="#3b2200" stroke-width="2.6" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg>';
const hudEls = new Map();
function buildHud() {
  hudEls.clear();
  ['blue', 'red'].forEach((t) => {
    const box = $(t === 'blue' ? 'ib' : 'ir'); box.innerHTML = '';
    teamOf(t).forEach((p) => { const d = document.createElement('div'); d.className = 'pl'; d.innerHTML = '<span></span><i class="k"></i><b></b>'; d.querySelector('b').textContent = p.name; box.appendChild(d); hudEls.set(p, d); });
  });
  $('tb').hidden = $('tr').hidden = false;
}
function updateHud() {
  S.players.forEach((p) => {
    const d = hudEls.get(p); if (!d) return;
    d.querySelector('span').innerHTML = iconSvg(p);
    d.querySelector('.k').innerHTML = KSVG + p.kills;
    d.classList.toggle('now', p === S.cur && (S.phase === 'hide' || S.phase === 'shoot'));
    d.classList.toggle('dead', p.dead);
  });
}
function setBanner(name, sub) {
  $('banner').hidden = false; $('bn').textContent = name; $('bs').textContent = sub;
  const bb = $('bb'); bb.innerHTML = '';
  if (S.phase === 'shoot') for (let i = 0; i < 2; i++) { const b = document.createElement('i'); if (i >= S.shots) b.className = 'used'; bb.appendChild(b); }
}
function setSit(on) {
  const b = $('sit'); b.classList.toggle('on', on && S.phase === 'hide');
  if (S.cur) b.textContent = S.cur.rig.sit ? 'STAND' : 'SIT';
}
function setAct(text, on) { if (text) $('actT').textContent = text; $('act').classList.toggle('on', on); }

/* ── input ─────────────────────────────────────────────── */
let drag = null, pinch = null;
const cv = renderer.domElement, touches = new Map();
S.orb = { yaw: 0, pitch: 0.32, dist: 4.8 }; S.scopeFov = 9;
function zoomBy(f) { // f > 1 = zoom out
  if (S.phase === 'hide') S.orb.dist = clamp(S.orb.dist * f, 2.4, 34);
  else if (S.phase === 'shoot' && !S.busy) { S.zoomT = 1; S.scopeFov = clamp(S.scopeFov * f, 4, 40); }
}
const pinchLen = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
cv.addEventListener('pointerdown', (e) => {
  ac();
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  cv.setPointerCapture(e.pointerId);
  if (touches.size === 2) { pinch = pinchLen(); if (drag) drag.moved = 99; return; }
  drag = { x: e.clientX, y: e.clientY, moved: 0 };
  if (S.phase === 'shoot' && !S.busy) S.zoomT = 1;
});
cv.addEventListener('pointermove', (e) => {
  if (!touches.has(e.pointerId)) return;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touches.size >= 2 && pinch) { const l = pinchLen(); zoomBy(pinch / l); pinch = l; return; }
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  if (S.phase === 'shoot' && !S.busy) {
    const k = (camera.fov * Math.PI / 180) / innerHeight * 0.9;
    S.yaw -= dx * k; // full 360 turn
    S.pitch = clamp(S.pitch - dy * k, -0.6, 0.6);
  } else if (S.phase === 'hide' && drag.moved > 6) {
    S.orb.yaw -= dx * 0.008;
    S.orb.pitch = clamp(S.orb.pitch + dy * 0.006, 0.04, 1.45);
  }
});
cv.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
const lift = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; if (!touches.size) drag = null; };
cv.addEventListener('pointercancel', lift);
cv.addEventListener('pointerup', (e) => {
  const d = drag; lift(e);
  if (!d || touches.size) return;
  const tap = d.moved < 10;
  if (tap && S.phase === 'hide' && !S.cur.rig.path) {
    const ndc = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const p = new THREE.Vector3();
    if (ray.ray.intersectPlane(new THREE.Plane(UP, 0), p)) hideTap(p);
  }
});
$('act').onclick = () => {
  ac();
  if (S.phase === 'hide') { if (S.cur.rig.path) return; setAct('', false); setSit(false); sfx.tap(); setTimeout(nextHider, 250); }
  else if (S.phase === 'shoot') fire();
};
$('sit').onclick = () => { if (S.phase !== 'hide' || S.cur.rig.path) return; S.cur.rig.sit = !S.cur.rig.sit; sfx.tap(); setSit(true); };
$('start').onclick = () => { ac(); $('setup').hidden = true; newGame(); };
$('again').onclick = () => { $('over').hidden = true; newGame(); };
$('menu').onclick = () => { $('over').hidden = true; $('tb').hidden = $('tr').hidden = true; $('banner').hidden = true; S.phase = 'setup'; renderSetup(); $('setup').hidden = false; };
$('sback').onclick = () => { if (history.length > 1) history.back(); else location.href = '/'; };

/* ── camera and loop ───────────────────────────────────── */
const hiddenCover = new Set(), viewRay = new THREE.Raycaster();
function clearView(cam, target) {
  hiddenCover.forEach((m) => { m.visible = true; }); hiddenCover.clear();
  if (!cam) return;
  const to = target.clone().add(new THREE.Vector3(0, 1, 0)), d = to.clone().sub(cam), len = d.length();
  viewRay.set(cam, d.normalize()); viewRay.far = len - 0.4;
  viewRay.intersectObjects(solids, false).forEach((h) => { if (h.object.userData.kind !== 'ground') { h.object.visible = false; hiddenCover.add(h.object); } });
}
const tmp = new THREE.Vector3();
function placeCamera(dt) {
  const f = 1 - Math.pow(0.0015, dt);
  let pos, look, fov = 50;
  if (S.phase === 'hide' && S.cur) {
    const isl = ISL[S.cur.team], hp = S.cur.rig.root.position, narrow = innerWidth < innerHeight;
    const o = S.orb, hd = o.dist * Math.cos(o.pitch);
    look = new THREE.Vector3(hp.x, 0.9, hp.z);
    pos = tmp.set(hp.x + Math.sin(o.yaw) * hd, 0.9 + o.dist * Math.sin(o.pitch), hp.z + Math.cos(o.yaw) * hd);
    fov = narrow ? 72 : 60;
    clearView(pos, hp);
  } else if ((S.phase === 'shoot' || S.phase === 'reveal') && S.cur && S.cur.team !== S.hideTeam) {
    S.zoom += (S.zoomT - S.zoom) * Math.min(1, dt * 9);
    const z = S.zoom, eye = shooterEye(S.cur), d = aimDir();
    const right = new THREE.Vector3().crossVectors(d, UP).normalize();
    const shoulder = eye.clone().addScaledVector(d, -2.1).addScaledVector(right, 0.7).add(new THREE.Vector3(0, 0.45, 0));
    pos = shoulder.lerp(eye.clone().addScaledVector(d, 0.4), z);
    if (S.kick) { pos.y += S.kick * 0.08; S.kick = Math.max(0, S.kick - dt * 6); }
    look = pos.clone().addScaledVector(d, 50);
    fov = THREE.MathUtils.lerp(50, S.scopeFov, z);
    S.cur.rig.root.visible = z < 0.15;
    S.cur.rig.yawT = S.yaw; if (!S.busy) S.cur.rig.mode = z > 0.05 || drag ? 'aim' : 'idle';
    S.camPos.copy(pos); S.camLook.copy(look);
    camera.position.copy(pos); camera.lookAt(look);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    $('scope').style.opacity = clamp((z - 0.55) / 0.35, 0, 1);
    $('cross').style.opacity = S.phase === 'shoot' ? 1 - clamp(z * 3, 0, 1) : 0;
    return;
  } else {
    // menu / cover: a slow sweep over both islands
    const a = performance.now() / 9000;
    pos = tmp.set(Math.sin(a) * 70, 26, Math.cos(a) * 70); look = new THREE.Vector3(0, 0, 0);
  }
  if (S.phase !== 'hide') clearView(null);
  S.players.forEach((p) => { if (p === S.cur) return; p.rig.root.visible = !(S.phase === 'hide' && p.team === S.hideTeam && p.rig.root.position.y > 1); });
  ['blue', 'red'].forEach((t) => { const show = !(S.phase === 'hide' && S.cur && S.cur.team === t); ISL[t].deck.forEach((m) => { m.visible = show; }); });
  S.camPos.lerp(pos, f); S.camLook.lerp(look, f);
  camera.position.copy(S.camPos); camera.lookAt(S.camLook);
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov += (fov - camera.fov) * f; camera.updateProjectionMatrix(); }
  $('scope').style.opacity = 0; $('cross').style.opacity = 0;
}
let last = performance.now(), seaT = 0, frame = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; seaT += dt; frame++;
  if (frame % 2 === 0) stepSea(seaT);
  S.players.forEach((p) => stepRig(p.rig, dt));
  // reveal: the walls fade so everyone can see who was where
  const op = 1 - S.reveal * 0.7;
  if (Math.abs(M.brick.opacity - op) > 0.005) { M.brick.opacity += (op - M.brick.opacity) * Math.min(1, dt * 6); M.cap.opacity = M.wood.opacity = M.brick.opacity; M.brick.depthWrite = M.brick.opacity > 0.95; M.wood.depthWrite = M.brick.depthWrite; }
  stepFx(dt);
  placeCamera(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
S.camPos.set(0, 26, 70);
requestAnimationFrame(loop);
$('loading').hidden = true;

// test hook
window.__sniper = { S, hideTap: (x, z) => hideTap(new THREE.Vector3(x, 0, z)), fire, aimAt: (x, y, z) => { const e = shooterEye(S.cur), d = new THREE.Vector3(x, y, z).sub(e); S.yaw = Math.atan2(d.x, d.z); S.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); S.zoomT = 1; }, ISL };
