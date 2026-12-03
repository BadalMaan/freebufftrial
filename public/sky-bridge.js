/* ══════════════════════════════════════════════════════════════════════
   SKY BRIDGE — a 3D course in the clouds, for 2–5 players.

   Round 1  Six rows of three tiles float between the islands. On your turn
            the camera drops in behind you — tap a tile. Duds drop away and
            cost a life, and the turn moves on to the next player.
   Round 2  Everyone walks up and taps the trail they want. All three run
            toward the same house in the middle of the sky; only one trail
            actually reaches it. The others end over open air, and the
            runners fall.
   ══════════════════════════════════════════════════════════════════════ */

import * as THREE from 'three';
import { createHeroRig, setHeroMode, updateHeroRig } from './maze-heroes.js';

/* ── helpers ─────────────────────────────────────────────── */
const $ = (sel) => document.querySelector(sel);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);

function frame(){
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (done) return; done = true; resolve(); };
    const timer = setTimeout(finish, 80);
    requestAnimationFrame(() => { clearTimeout(timer); finish(); });
  });
}

function shortAngle(from, to){
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function roundRect(ctx, x, y, w, h, r){
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ── course layout ───────────────────────────────────────── */
const COLS = 6;
const LANE_STEP = 3.04;          /* tiles sit edge to edge, like stepping stones */
const TILE_W = 2.98, TILE_H = 0.55, TILE_D = 2.98;
const COL_Z = Array.from({ length: COLS }, (_, i) => -9.9 - i * 3.04);
const START_R = 8.4;
const FAR_Z = -41, FAR_R = 13.0;
const START_ROW_Z = -6.4;
let LANE_X = [-LANE_STEP, 0, LANE_STEP];
const CROSS_ROW_Z = -34.5;
const LOOKOUT_Z = -37;
const HOME_Z = -86, HOME_R = 11.5;

const HEROES = [
  { key: 'pirate',    name: 'Pirate',    tint: '#2f8fe0' },
  { key: 'astronaut', name: 'Astronaut', tint: '#ff9f1c' },
  { key: 'robot',     name: 'Robot',     tint: '#7b879b' },
  { key: 'zombie',    name: 'Zombie',    tint: '#4fc93f' },
  { key: 'princess',  name: 'Princess',  tint: '#ff5fa2' }
];

function farEdgeZ(x){ return FAR_Z - Math.sqrt(Math.max(0, FAR_R * FAR_R - x * x)) + 0.35; }

/* Three trails leave the choice platform and run toward the one house. */
const TRAILS = [
  [[-6.4, farEdgeZ(-6.4)], [-6.4, -57], [-11.4, -62], [-11.4, -67.5], [-8.2, -72]],
  [[0, farEdgeZ(0)],       [0, -58.5],  [4.4, -63.5],  [4.4, -69.5],  [1.4, -72]],
  [[6.4, farEdgeZ(6.4)],   [6.4, -57],  [11.4, -62],   [11.4, -67.5], [8.2, -72]]
];

/* Stone links from each trail end to the house (only the home one is built). */
const HOME_LINKS = [
  [[-8.2, -72], [-5.2, -75.5], [-2.2, -79], [0, -82.6]],
  [[1.4, -72], [0.8, -76], [0.2, -80], [0, -82.6]],
  [[8.2, -72], [5.2, -75.5], [2.2, -79], [0, -82.6]]
];

/* ── candy bridge palette ────────────────────────────────── */
const LANE_COLORS = ['#5ec8ff', '#8ce6a0', '#ff9fd2', '#ffca5c', '#b79bff'];
const LANE_TOPS = ['#a9ddff', '#b6f0c4', '#ffc2e0', '#ffe4a8', '#dcd0ff'];

/* ── materials + geometry ────────────────────────────────── */
const matCache = new Map();
function mat(color, { rough = 0.85, metal = 0, opacity = 1, emissive = null, emissiveIntensity = 1, map = null } = {}){
  const key = [color, rough, metal, opacity, emissive, emissiveIntensity, map ? map.uuid : ''].join('|');
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color, roughness: rough, metalness: metal, map,
    transparent: opacity < 1, opacity, depthWrite: opacity >= 0.99
  });
  if (emissive){
    m.emissive = new THREE.Color(emissive);
    m.emissiveIntensity = emissiveIntensity;
  }
  matCache.set(key, m);
  return m;
}

/* Chunky rounded slab. */
const slabCache = new Map();
function slabGeo(w, h, d, r = 0.34){
  const key = [w, h, d, r].map((n) => Math.round(n * 100)).join('|');
  if (slabCache.has(key)) return slabCache.get(key);
  const hw = w / 2, hd = d / 2;
  const rr = Math.min(r, hw - 0.02, hd - 0.02);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + rr, -hd);
  shape.lineTo(hw - rr, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + rr);
  shape.lineTo(hw, hd - rr);
  shape.quadraticCurveTo(hw, hd, hw - rr, hd);
  shape.lineTo(-hw + rr, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - rr);
  shape.lineTo(-hw, -hd + rr);
  shape.quadraticCurveTo(-hw, -hd, -hw + rr, -hd);
  const depth = Math.max(0.03, h - 0.12);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 4
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -depth / 2, 0);
  geo.computeVertexNormals();
  slabCache.set(key, geo);
  return geo;
}

function slab(w, h, d, r, color, opts){
  const m = new THREE.Mesh(slabGeo(w, h, d, r), mat(color, opts));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

const rockGeo = new THREE.IcosahedronGeometry(1, 0);
function boulder(x, y, z, size, color = '#9c9689'){
  const m = new THREE.Mesh(rockGeo, mat(color, { rough: 1 }));
  m.position.set(x, y, z);
  m.scale.set(size * rand(0.85, 1.2), size * rand(0.7, 1.05), size * rand(0.85, 1.2));
  m.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/* ── textures ────────────────────────────────────────────── */
function stoneTexture(){
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#6f6a60';
  x.fillRect(0, 0, 512, 512);
  const cols = 4, rows = 4;
  for (let i = 0; i < cols; i++){
    for (let j = 0; j < rows; j++){
      const w = 512 / cols, h = 512 / rows;
      const px = i * w + rand(3, 7), py = j * h + rand(3, 7);
      const pw = w - rand(9, 14), ph = h - rand(9, 14);
      const g = Math.floor(rand(158, 190));
      x.fillStyle = `rgb(${g},${g - 5},${g - 16})`;
      roundRect(x, px, py, pw, ph, 10);
      x.fill();
      for (let k = 0; k < 20; k++){
        x.fillStyle = `rgba(255,255,255,${rand(0.03, 0.1)})`;
        x.fillRect(px + Math.random() * pw, py + Math.random() * ph, rand(2, 5), rand(2, 4));
      }
      x.strokeStyle = 'rgba(70,66,58,.35)';
      x.lineWidth = 2;
      roundRect(x, px, py, pw, ph, 10);
      x.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.repeat.set(0.55, 0.55);
  return tex;
}

function grassTexture(){
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#79b25b';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++){
    x.fillStyle = `rgba(${Math.floor(rand(90, 150))},${Math.floor(rand(160, 200))},${Math.floor(rand(70, 110))},${rand(0.15, 0.5)})`;
    x.fillRect(Math.random() * 256, Math.random() * 256, rand(1, 3), rand(1, 3));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(8, 8);
  return tex;
}

function blobTexture(){
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,.95)');
  g.addColorStop(0.5, 'rgba(255,255,255,.42)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function signTexture(text){
  const c = document.createElement('canvas');
  c.width = 256; c.height = 104;
  const x = c.getContext('2d');
  x.fillStyle = '#6b4a2f';
  roundRect(x, 0, 8, 256, 88, 16);
  x.fill();
  x.strokeStyle = '#e8cf9c';
  x.lineWidth = 5;
  roundRect(x, 7, 15, 242, 74, 13);
  x.stroke();
  x.fillStyle = '#fff6de';
  x.font = '700 48px "Noto Sans Gurmukhi", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 128, 54);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function numeralTexture(n){
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#57534a';
  roundRect(x, 6, 6, 244, 244, 34);
  x.fill();
  x.strokeStyle = '#8d887c';
  x.lineWidth = 12;
  roundRect(x, 20, 20, 216, 216, 26);
  x.stroke();
  x.fillStyle = '#f3ead6';
  x.font = '800 150px "Baloo 2", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(String(n), 128, 136);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const STONE_TEX = stoneTexture();
const GRASS_TEX = grassTexture();
const BLOB_TEX = blobTexture();

/* ── renderer / scene ────────────────────────────────────── */
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
if ('toneMapping' in renderer){
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
}

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#cfe8f6', 95, 300);

const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 700);
camera.position.set(0, 8, 14);

const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(340, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color('#3f9fdd') },
      mid: { value: new THREE.Color('#a8dcf7') },
      low: { value: new THREE.Color('#e9f4ee') }
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP;',
      'void main(){',
      '  float h = normalize(vP).y;',
      '  vec3 c = mix(low, mid, smoothstep(-0.24, 0.24, h));',
      '  c = mix(c, top, smoothstep(0.2, 0.88, h));',
      '  gl_FragColor = vec4(c, 1.0);',
      '}'
    ].join('\n')
  })
);
scene.add(skyDome);

scene.add(new THREE.HemisphereLight('#dff2ff', '#8fa878', 1.0));
scene.add(new THREE.AmbientLight('#fff3e2', 0.3));

const sun = new THREE.DirectionalLight('#fff4d9', 2.15);
sun.position.set(34, 46, 26);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -46;
sun.shadow.camera.right = 46;
sun.shadow.camera.top = 46;
sun.shadow.camera.bottom = -46;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 190;
sun.shadow.bias = -0.0008;
sun.target.position.set(0, 0, -40);
scene.add(sun, sun.target);

const rimLight = new THREE.DirectionalLight('#cfe8ff', 0.5);
rimLight.position.set(-28, 20, -46);
scene.add(rimLight);

/* ── clouds + far rocks ──────────────────────────────────── */
const drifters = [];
function buildSky(){
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.95, depthWrite: false });
  for (let i = 0; i < 26; i++){
    const g = new THREE.Group();
    const blobs = 5 + Math.floor(Math.random() * 4);
    for (let b = 0; b < blobs; b++){
      const s = new THREE.Mesh(new THREE.SphereGeometry(rand(2.2, 5.0), 12, 9), cloudMat);
      s.position.set((b - blobs / 2) * 2.8 + rand(-0.6, 0.6), rand(0, 1.4), rand(-1, 1));
      s.scale.y = 0.58;
      g.add(s);
    }
    const ang = Math.random() * Math.PI * 2;
    const radius = 90 + Math.random() * 110;
    g.position.set(Math.cos(ang) * radius, rand(-6, 40), -46 + Math.sin(ang) * radius);
    g.scale.setScalar(rand(0.9, 2.2));
    g.userData.drift = rand(0.3, 1.1);
    drifters.push(g);
    scene.add(g);
  }
  for (let i = 0; i < 12; i++){
    const r = boulder(rand(-90, 90), rand(-34, -16), rand(-120, -10), rand(1.4, 4));
    r.userData.spin = rand(-0.2, 0.2);
    drifters.push(r);
    scene.add(r);
  }
}

/* ── islands ─────────────────────────────────────────────── */
function island(radius, z, grass = '#86b862'){
  const g = new THREE.Group();
  g.position.set(0, 0, z);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.985, 1.15, 60), mat(grass, { rough: 0.95, map: GRASS_TEX }));
  top.position.y = -0.575;
  top.receiveShadow = true;
  g.add(top);

  const lip = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.004, radius * 1.004, 0.34, 60), mat('#c9bfa9', { rough: 0.95 }));
  lip.position.y = -1.32;
  g.add(lip);

  const dirt = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.98, radius * 0.8, 1.9, 60), mat('#9c7c56', { rough: 1 }));
  dirt.position.y = -2.4;
  g.add(dirt);

  const under = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.8, radius * 1.25, 16), mat('#8b8478', { rough: 1 }));
  under.rotation.x = Math.PI;
  under.position.y = -3.35 - radius * 0.62;
  g.add(under);

  return g;
}

function pineTree(x, z, s){
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.2 * s, 1.1 * s, 8), mat('#7d5a3a', { rough: 1 }));
  trunk.position.y = 0.55 * s;
  trunk.castShadow = true;
  g.add(trunk);
  const greens = ['#3f7f46', '#4b9152', '#57a35e'];
  for (let i = 0; i < 3; i++){
    const cone = new THREE.Mesh(new THREE.ConeGeometry((0.95 - i * 0.22) * s, 1.25 * s, 9), mat(greens[i], { rough: 0.95 }));
    cone.position.y = (1.35 + i * 0.62) * s;
    cone.castShadow = true;
    g.add(cone);
  }
  g.position.set(x, 0, z);
  g.rotation.y = rand(0, 6);
  return g;
}

function bush(x, z, s){
  const b = new THREE.Mesh(rockGeo, mat('#4d8a4b', { rough: 0.95 }));
  b.position.set(x, 0.22 * s, z);
  b.scale.set(0.6 * s, 0.4 * s, 0.6 * s);
  b.castShadow = true;
  return b;
}

/* ── the tile bridge ─────────────────────────────────────── */
const tiles = [];
const falling = [];
const tileHits = [];

function buildBridge(){
  for (let c = 0; c < COLS; c++){
    const row = [];
    for (let l = 0; l < LANE_X.length; l++){
      const group = new THREE.Group();
      group.position.set(LANE_X[l], 0, COL_Z[c]);

      const baseMat = new THREE.MeshStandardMaterial({
        color: LANE_COLORS[l], roughness: 0.42, metalness: 0.02,
        emissive: new THREE.Color(LANE_COLORS[l]), emissiveIntensity: 0.1
      });
      const base = new THREE.Mesh(slabGeo(TILE_W, TILE_H, TILE_D, 0.36), baseMat);
      base.position.y = -0.3;
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      const cap = new THREE.Mesh(slabGeo(TILE_W - 0.9, 0.14, TILE_D - 0.9, 0.28), mat(LANE_TOPS[l], { rough: 0.35 }));
      cap.position.y = -0.055;
      cap.receiveShadow = true;
      group.add(cap);

      scene.add(group);

      const data = { col: c, lane: l, group, base, cap, mat: baseMat, safe: false, fallen: false, reveal: false };
      base.userData.tile = data;
      cap.userData.tile = data;
      tileHits.push(base, cap);

      row.push(data);
    }
    tiles.push(row);
  }
}

function shuffleBridge(){
  falling.length = 0;
  tiles.forEach((row, c) => {
    const safeLane = Math.floor(Math.random() * LANE_X.length);
    row.forEach((t, l) => {
      t.safe = l === safeLane;
      t.fallen = false;
      t.reveal = false;
      t.group.visible = true;
      t.group.position.set(LANE_X[l], 0, COL_Z[c]);
      t.group.rotation.set(0, 0, 0);
      t.group.scale.setScalar(1);
      t.mat.color.set(LANE_COLORS[l]);
      t.mat.emissive.set(LANE_COLORS[l]);
      t.mat.emissiveIntensity = 0.1;
    });
  });
}

/* ── stone trails ────────────────────────────────────────── */
const paths = [];
const gates = [];

function trailFloor(parent, a, b, width){
  const horiz = Math.abs(b[0] - a[0]) > 0.01;
  const len = horiz ? Math.abs(b[0] - a[0]) : Math.abs(b[1] - a[1]);
  const n = Math.max(1, Math.round(len / 4.6));
  const seg = len / n;
  for (let k = 0; k < n; k++){
    const f = (k + 0.5) / n;
    const cx = a[0] + (b[0] - a[0]) * f;
    const cz = a[1] + (b[1] - a[1]) * f;
    const w = (horiz ? seg : width) + 0.12;
    const d = (horiz ? width : seg) + 0.12;
    const floor = new THREE.Mesh(slabGeo(w, 0.5, d, 0.22), mat('#d3ccbe', { rough: 0.9, map: STONE_TEX }));
    floor.position.set(cx, -0.25, cz);
    floor.receiveShadow = true;
    floor.castShadow = true;
    parent.add(floor);
  }
}

function trailEdges(parent, a, b, width){
  const horiz = Math.abs(b[0] - a[0]) > 0.01;
  const len = horiz ? Math.abs(b[0] - a[0]) : Math.abs(b[1] - a[1]);
  const n = Math.max(1, Math.round(len / 4.6));
  const seg = len / n;
  for (let k = 0; k < n; k++){
    const f = (k + 0.5) / n;
    const cx = a[0] + (b[0] - a[0]) * f;
    const cz = a[1] + (b[1] - a[1]) * f;
    const off = width / 2 + 0.32;
    for (const side of [-1, 1]){
      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(horiz ? seg + 0.2 : 0.62, 0.5, horiz ? 0.62 : seg + 0.2),
        mat('#8f8779', { rough: 1 })
      );
      curb.position.set(cx + (horiz ? 0 : side * off), 0.22, cz + (horiz ? side * off : 0));
      curb.castShadow = true;
      curb.receiveShadow = true;
      parent.add(curb);

      if (Math.random() < 0.75){
        const gx = cx + (horiz ? rand(-seg / 2, seg / 2) : side * (off + rand(-0.1, 0.35)));
        const gz = cz + (horiz ? side * (off + rand(-0.1, 0.35)) : rand(-seg / 2, seg / 2));
        const tuft = new THREE.Mesh(rockGeo, mat('#5f9a53', { rough: 0.95 }));
        tuft.position.set(gx, 0.44, gz);
        tuft.scale.set(rand(0.3, 0.55), rand(0.18, 0.3), rand(0.3, 0.55));
        parent.add(tuft);
      }
    }
  }
}

function buildTrail(pts, width = 3.0){
  const g = new THREE.Group();
  for (let i = 0; i < pts.length - 1; i++){
    trailFloor(g, pts[i], pts[i + 1], width);
    trailEdges(g, pts[i], pts[i + 1], width);
  }
  /* a few boulders and pines just off the edge */
  pts.forEach(([x, z], i) => {
    if (i === 0) return;
    if (Math.random() < 0.8) g.add(boulder(x + rand(-3.6, 3.6), 0.1, z + rand(-2.5, 2.5), rand(0.5, 1.1)));
    if (Math.random() < 0.35) g.add(pineTree(x + rand(-3.4, 3.4), z + rand(-2.5, 2.5), rand(0.55, 0.85)));
  });
  /* rock hangers under the corners so the trail feels anchored */
  pts.slice(1).forEach(([x, z]) => {
    const r = new THREE.Mesh(new THREE.ConeGeometry(1.7, 5.4, 8), mat('#7e776c', { rough: 1 }));
    r.rotation.x = Math.PI;
    r.position.set(x, -3.05, z);
    g.add(r);
  });
  return g;
}

/* ── the house in the middle ─────────────────────────────── */
function buildHouse(x, z){
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.5, 5.4), mat('#efe3cd', { rough: 0.9 }));
  walls.position.y = 1.75;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.5, 5.8), mat('#9a9184', { rough: 1 }));
  plinth.position.y = 0.25;
  plinth.receiveShadow = true;
  g.add(plinth);

  /* gable roof from two panels */
  const panels = [-1, 1];
  panels.forEach((side) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.3, 6.4), mat('#b0553c', { rough: 0.9 }));
    panel.position.set(side * 1.55, 4.15, 0);
    panel.rotation.z = -side * 0.46;
    panel.castShadow = true;
    g.add(panel);
    const tile = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.08, 6.4), mat('#c96a4a', { rough: 0.95 }));
    tile.position.set(side * 1.55, 4.32, 0);
    tile.rotation.z = -side * 0.46;
    g.add(tile);
  });
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 6.5), mat('#8f4430', { rough: 0.9 }));
  ridge.position.y = 5.02;
  ridge.castShadow = true;
  g.add(ridge);

  /* gable ends */
  [-1, 1].forEach((side) => {
    const shape = new THREE.Shape();
    shape.moveTo(-3.2, 3.45);
    shape.lineTo(3.2, 3.45);
    shape.lineTo(0, 5.0);
    shape.lineTo(-3.2, 3.45);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false });
    const end = new THREE.Mesh(geo, mat('#e7d9c1', { rough: 0.9 }));
    end.position.set(0, 0, side * 2.6);
    g.add(end);
  });

  const doorMat = new THREE.MeshStandardMaterial({ color: '#7a5236', roughness: 0.85 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, 0.24), doorMat);
  door.position.set(0, 1.2, 2.72);
  g.add(door);
  const doorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.7),
    new THREE.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: 0.85 })
  );
  doorGlow.position.set(0, 1.15, 2.86);
  g.add(doorGlow);

  [-2.0, 2.0].forEach((dx) => {
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.0, 0.16),
      new THREE.MeshStandardMaterial({ color: '#ffe9ae', emissive: new THREE.Color('#ffb347'), emissiveIntensity: 0.55, roughness: 0.4 })
    );
    win.position.set(dx, 2.25, 2.72);
    g.add(win);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.16, 0.3), mat('#8f8779', { rough: 1 }));
    sill.position.set(dx, 1.72, 2.72);
    g.add(sill);
  });

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.9, 0.85), mat('#8c8074', { rough: 1 }));
  chimney.position.set(1.9, 5.4, -1.3);
  chimney.castShadow = true;
  g.add(chimney);

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.9),
    new THREE.MeshBasicMaterial({ map: signTexture('ਘਰ'), transparent: true })
  );
  sign.position.set(0, 3.55, 2.75);
  g.add(sign);

  return g;
}

function buildHome(){
  const g = new THREE.Group();
  const isle = island(HOME_R, HOME_Z, '#84b85f');
  g.add(isle);
  const house = buildHouse(0, HOME_Z);
  g.add(house);

  [[-6.4, 2.6, 1.15], [6.2, 3.2, 1.0], [-3.0, 5.6, 0.9], [4.8, 5.9, 0.85], [-7.6, -1.4, 0.95], [7.4, -1.2, 1.05]]
    .forEach(([x, z, s]) => g.add(pineTree(x, HOME_Z + z, s)));

  /* lanterns either side of the door */
  [-1.9, 1.9].forEach((dx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.5, 8), mat('#6b5136', { rough: 0.95 }));
    post.position.set(dx, 0.75, HOME_Z + 3.4);
    g.add(post);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#ffe9a8', emissive: new THREE.Color('#ffc04a'), emissiveIntensity: 1.1, roughness: 0.4 })
    );
    bulb.position.set(dx, 1.6, HOME_Z + 3.4);
    g.add(bulb);
  });

  scene.add(g);
  return g;
}

/* ── the three trail gates ───────────────────────────────── */
const torchMat = () => new THREE.MeshStandardMaterial({
  color: '#ffd28a', emissive: new THREE.Color('#ff9d2e'), emissiveIntensity: 0.9, roughness: 0.5
});

function buildGate(index, pts){
  const [gx, gz] = pts[0];
  const g = new THREE.Group();
  g.position.set(gx, 0, gz + 0.4);

  const pad = new THREE.Mesh(slabGeo(4.0, 0.44, 3.4, 0.3), mat('#ded7c9', { rough: 0.92, map: STONE_TEX }));
  pad.position.y = -0.2;
  pad.receiveShadow = true;
  pad.castShadow = true;
  g.add(pad);

  /* rough stone pillars, built from stacked blocks */
  [-1.75, 1.75].forEach((dx) => {
    for (let k = 0; k < 3; k++){
      const blk = slab(rand(0.95, 1.15), 0.85, rand(0.95, 1.15), 0.16, '#dcd5c8', { rough: 0.95, map: STONE_TEX });
      blk.position.set(dx + rand(-0.08, 0.08), 0.85 + k * 0.82, rand(-0.06, 0.06));
      blk.rotation.y = rand(-0.09, 0.09);
      g.add(blk);
    }
  });
  const lintel = slab(4.6, 0.72, 1.0, 0.18, '#dcd5c8', { rough: 0.95, map: STONE_TEX });
  lintel.position.set(0, 3.1, 0);
  lintel.rotation.y = rand(-0.02, 0.02);
  g.add(lintel);

  /* torches */
  const torches = [];
  [-2.5, 2.5].forEach((dx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.3, 8), mat('#6b5136', { rough: 0.95 }));
    post.position.set(dx, 0.65, 0.5);
    g.add(post);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), torchMat());
    flame.position.set(dx, 1.45, 0.5);
    g.add(flame);
    torches.push(flame.material);
  });

  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 1.25),
    new THREE.MeshBasicMaterial({ map: numeralTexture(index), transparent: true })
  );
  plaque.position.set(0, 3.95, 0.2);
  g.add(plaque);

  scene.add(g);

  const hit = [];
  g.traverse((o) => { if (o.isMesh) { o.userData.gate = index; hit.push(o); } });

  gates.push({ id: index, x: gx, z: gz + 0.4, group: g, hit, torches, pickable: false, chosen: 0 });
}

function buildTrails(){
  TRAILS.forEach((pts, i) => {
    const group = buildTrail(pts);
    scene.add(group);

    const lengths = [];
    let acc = 0;
    for (let k = 0; k < pts.length - 1; k++){
      acc += Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
      lengths.push(acc);
    }

    paths.push({
      id: i + 1,
      pts,
      lengths,
      total: acc,
      group,
      link: null,
      ptsFull: null,
      lengthsFull: null,
      totalFull: 0
    });
  });

  TRAILS.forEach((pts, i) => buildGate(i + 1, pts));
}

/* a stone bridge from the trail end to the house — built only for the home path */
function buildHomeLink(path){
  if (path.link) return;
  const extra = HOME_LINKS[path.id - 1];
  const g = new THREE.Group();
  for (let i = 0; i < extra.length - 1; i++){
    trailFloor(g, extra[i], extra[i + 1], 2.6);
  }
  scene.add(g);
  path.link = g;

  const pts = [...path.pts, ...extra.slice(1)];
  const lengths = [];
  let acc = 0;
  for (let k = 0; k < pts.length - 1; k++){
    acc += Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
    lengths.push(acc);
  }
  path.ptsFull = pts;
  path.lengthsFull = lengths;
  path.totalFull = acc;
}

function pointAt(pts, lengths, total, s){
  const at = clamp(s, 0, total);
  for (let i = 0; i < lengths.length; i++){
    if (at <= lengths[i] + 0.0001){
      const prev = i === 0 ? 0 : lengths[i - 1];
      const f = (at - prev) / Math.max(0.0001, lengths[i] - prev);
      const a = pts[i], b = pts[i + 1];
      return {
        x: a[0] + (b[0] - a[0]) * f,
        z: a[1] + (b[1] - a[1]) * f,
        yaw: Math.atan2(b[0] - a[0], b[1] - a[1])
      };
    }
  }
  const last = pts[pts.length - 1];
  return { x: last[0], z: last[1], yaw: Math.PI };
}

/* ── sprites + player rigs ───────────────────────────────── */
function makeTag(text, color){
  const c = document.createElement('canvas');
  c.width = 320; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(255,255,255,.96)';
  roundRect(x, 8, 12, 304, 70, 34);
  x.fill();
  x.strokeStyle = color;
  x.lineWidth = 7;
  x.stroke();
  x.fillStyle = '#123a58';
  x.font = '800 38px Inter, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 160, 49);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
  sprite.scale.set(1.05, 0.315, 1);
  sprite.renderOrder = 12;
  return sprite;
}

function makePlayer(hero, order){
  const rig = createHeroRig(hero.key, 1.6);
  scene.add(rig.root);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.1),
    new THREE.MeshBasicMaterial({ map: BLOB_TEX, transparent: true, opacity: 0.34, depthWrite: false, color: new THREE.Color(hero.tint) })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  scene.add(shadow);

  const tag = makeTag(hero.name, hero.tint);
  scene.add(tag);

  const marker = new THREE.Mesh(
    new THREE.TorusGeometry(0.8, 0.075, 8, 28),
    mat('#ffd23d', { rough: 0.35, emissive: '#ffb300', emissiveIntensity: 0.6 })
  );
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.08;
  marker.visible = false;
  rig.root.add(marker);

  return {
    id: order + 1,
    order,
    hero,
    name: hero.name,
    tint: hero.tint,
    rig,
    shadow,
    tag,
    marker,
    lives: 3,
    step: 0,
    lane: 1,
    across: false,
    alive: true,
    chosen: false,
    path: 0,
    target: new THREE.Vector3(0, 0, START_ROW_Z),
    moving: false,
    spin: false,
    yaw: 0
  };
}

function clearPlayers(){
  state.players.forEach((p) => {
    scene.remove(p.rig.root);
    scene.remove(p.shadow);
    scene.remove(p.tag);
    p.shadow.geometry.dispose();
    p.shadow.material.dispose();
    p.tag.material.map.dispose();
    p.tag.material.dispose();
  });
  state.players = [];
}

/* ── state ───────────────────────────────────────────────── */
const state = {
  count: 3,
  phase: 'home',
  players: [],
  turn: 0,
  busy: false,
  activeCol: null,
  homePath: 2,
  queue: [],
  chooser: 0,
  camMode: 'home',
  follow: null
};

const activePlayer = () => state.players[state.turn] || null;

/* ── layout ──────────────────────────────────────────────── */
function spotFor(p, list, i){
  const k = i - (list.length - 1) / 2;
  if (p.across) return new THREE.Vector3(k * 1.95, 0, CROSS_ROW_Z);
  if (p.step === 0) return new THREE.Vector3(k * 1.9, 0, START_ROW_Z);
  return new THREE.Vector3(LANE_X[p.lane] + k * 0.62, 0, COL_Z[p.step - 1] + (k ? -0.16 * Math.abs(k) : 0));
}

function relayout(){
  const groups = new Map();
  state.players.forEach((p) => {
    if (!p.alive) return;
    const key = p.across ? 'far' : 'step' + p.step;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  });
  groups.forEach((list) => list.forEach((p, i) => p.target.copy(spotFor(p, list, i))));
}

/* ── UI ──────────────────────────────────────────────────── */
const bannerEl = $('#banner');
const promptEl = $('#prompt');
const hudEl = $('#hud');
let bannerTimer = 0;
let warnTimer = 0;

function show(id){ document.getElementById(id).classList.add('on'); }
function hide(id){ document.getElementById(id).classList.remove('on'); }

function banner(text, kind, hold){
  bannerEl.textContent = text;
  bannerEl.className = 'banner show ' + (kind || 'info');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => bannerEl.classList.remove('show'), hold || 1900);
}

function setPrompt(text){
  promptEl.textContent = text;
  promptEl.classList.add('on');
  promptEl.classList.remove('warn');
}

function clearPrompt(){ promptEl.classList.remove('on'); }

function warn(text){
  promptEl.textContent = text;
  promptEl.classList.add('on', 'warn');
  clearTimeout(warnTimer);
  warnTimer = setTimeout(() => {
    promptEl.classList.remove('warn');
    if (state.phase === 'bridge') setPrompt('Tap a tile');
    if (state.phase === 'pick') setPrompt('Tap a trail');
  }, 1300);
}

function setPhase(text){ $('#phase').textContent = text; }

function hearts(n){
  return [0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">♥</i>`).join('');
}

function renderCards(){
  $('#players').innerHTML = state.players.map((p, i) => {
    const turn = state.phase === 'bridge' && i === state.turn && p.alive && !p.across;
    const tag = !p.alive ? '<span class="tag">OUT</span>' : p.across ? '<span class="tag">SAFE</span>' : '';
    return `<div class="pcard${turn ? ' turn' : ''}${p.alive ? '' : ' out'}">`
      + `<span class="dot" style="background:${p.tint}"></span><b>${p.name}</b>`
      + `<span class="hearts">${hearts(p.lives)}</span>${tag}</div>`;
  }).join('');
}

function setMarker(p){
  state.players.forEach((q) => { if (q.marker) q.marker.visible = q === p; });
}

/* ── camera ──────────────────────────────────────────────── */
const camGoal = new THREE.Vector3();
const lookGoal = new THREE.Vector3();
const lookCur = new THREE.Vector3(0, 1, -20);
const camLook = new THREE.Vector3();
const camOffset = new THREE.Vector3();

function updateCamera(dt, elapsed){
  const aspect = camera.aspect;
  const fit = clamp(0.95 / Math.max(0.55, aspect), 1, 1.22);
  const p = state.follow ? state.follow.rig.root.position : null;

  if (state.camMode === 'home' || !p){
    const a = elapsed * 0.13;
    camLook.set(0, 3.0, -34);
    camOffset.set(Math.sin(a) * 15 + 10, 8.5 + Math.sin(a * 0.8) * 1.4, Math.cos(a) * 15 + 17);
  } else if (state.camMode === 'pick'){
    camLook.set(p.x * 0.3, 0.9, p.z - 6.0);
    camOffset.set(0, 3.2, 11.0);
  } else if (state.camMode === 'run'){
    camLook.set(p.x, p.y + 1.4, p.z - 3.2);
    camOffset.set(0, 1.2, 10.2);
  } else if (state.camMode === 'result'){
    camLook.set(p.x, p.y + 1.35, p.z - 1.2);
    camOffset.set(0, 1.3, 6.2);
  } else {
    camLook.set(p.x, p.y + 0.6, p.z - 5.5);
    camOffset.set(0, 4.6, 13.5);
  }

  lookGoal.copy(camLook);
  camGoal.copy(camLook).addScaledVector(camOffset, fit);

  const k = 1 - Math.pow(0.00004, dt);
  camera.position.lerp(camGoal, k);
  lookCur.lerp(lookGoal, k);
  camera.lookAt(lookCur);
}

function snapCamera(){
  updateCamera(1, elapsed);
  camera.position.copy(camGoal);
  lookCur.copy(lookGoal);
  camera.lookAt(lookCur);
  renderer.render(scene, camera);
}

/* ── movement ────────────────────────────────────────────── */
async function moveTo(p, dest, dur, arc = 0.4){
  p.moving = true;
  p.yaw = Math.PI;
  const from = p.rig.root.position.clone();
  const t0 = performance.now();
  while (true){
    const t = Math.min(1, (performance.now() - t0) / dur);
    const e = t * t * (3 - 2 * t);
    p.rig.root.position.set(
      from.x + (dest.x - from.x) * e,
      from.y + (dest.y - from.y) * e + Math.sin(Math.PI * t) * arc,
      from.z + (dest.z - from.z) * e
    );
    await frame();
    if (t >= 1) break;
  }
  p.rig.root.position.copy(dest);
  p.moving = false;
}

/* ── puffs of cloud where a runner disappears ────────────── */
const puffs = [];
function makePuff(x, y, z){
  const g = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false });
  for (let i = 0; i < 6; i++){
    const s = new THREE.Mesh(new THREE.SphereGeometry(rand(0.35, 0.7), 10, 8), cloudMat.clone());
    s.position.set(rand(-0.7, 0.7), rand(-0.3, 0.3), rand(-0.7, 0.7));
    g.add(s);
  }
  g.position.set(x, y, z);
  scene.add(g);
  puffs.push({ group: g, t: 0 });
}

/* ── round 1: the bridge ─────────────────────────────────── */
function nextTurn(){
  if (state.phase !== 'bridge') return;
  const n = state.players.length;
  for (let k = 0; k < n; k++){
    const idx = (state.turn + k) % n;
    const p = state.players[idx];
    if (p.alive && !p.across){
      state.turn = idx;
      state.activeCol = p.step;
      state.follow = p;
      state.camMode = 'bridge';
      p.yaw = p.step === 0 ? 0 : Math.PI;
      renderCards();
      setMarker(p);
      setPrompt('Tap a tile');
      return;
    }
  }
  state.activeCol = null;
  state.busy = true;
  state.phase = 'interlude';
  setMarker(null);
  clearPrompt();
  banner('Bridge crossed!', 'good', 1400);
  setTimeout(() => { if (state.phase === 'interlude') beginPick(); }, 1100);
}

async function attempt(tile){
  if (state.phase !== 'bridge' || state.busy) return;
  const p = activePlayer();
  if (!p || !p.alive || p.across) return;
  if (tile.fallen){ warn('That tile fell!'); return; }
  if (tile.col !== p.step){ warn('Tap the glowing row'); return; }

  state.busy = true;
  clearPrompt();
  p.lane = tile.lane;
  p.target.set(LANE_X[tile.lane], 0, COL_Z[tile.col]);

  const dest = new THREE.Vector3(LANE_X[tile.lane], 0, COL_Z[tile.col]);
  const dist = p.rig.root.position.distanceTo(dest);
  setHeroMode(p.rig, 'run');
  tile.group.scale.set(1.03, 0.94, 1.03);
  await moveTo(p, dest, 620 + dist * 18, 0.5 + dist * 0.06);
  tile.group.scale.set(1, 1, 1);

  if (tile.safe){
    tile.reveal = true;
    tile.mat.color.set('#49e58c');
    tile.mat.emissive.set('#2bd07a');
    tile.mat.emissiveIntensity = 0.55;
    p.step = tile.col + 1;
    setHeroMode(p.rig, 'idle');

    if (p.step >= COLS){
      await sleep(260);
      p.across = true;
      p.target.set(0, 0, -32.4);
      setHeroMode(p.rig, 'run');
      await moveTo(p, new THREE.Vector3(0, 0, -32.4), 950, 0.8);
      setHeroMode(p.rig, 'cheer');
      setTimeout(() => { if (p.rig) setHeroMode(p.rig, 'idle'); }, 1200);
      banner(`${p.name} made it!`, 'good', 1500);
      await sleep(700);
    }

    relayout();
    p.yaw = Math.PI;
    state.busy = false;
    state.turn = (state.turn + 1) % state.players.length;
    nextTurn();
    return;
  }

  await fallOffBridge(p, tile);
}

async function fallOffBridge(p, tile){
  tile.fallen = true;
  falling.push({
    group: tile.group,
    vy: -1.2,
    spin: new THREE.Vector3(rand(-2.5, 2.5), rand(-2, 2), rand(-2.5, 2.5))
  });

  p.spin = true;
  const from = p.rig.root.position.clone();
  const t0 = performance.now();
  while (true){
    const t = Math.min(1, (performance.now() - t0) / 1000);
    p.rig.root.position.set(from.x, from.y - t * t * 11, from.z + t * 0.9);
    p.rig.root.rotation.z = t * 1.6;
    p.rig.root.rotation.x = t * 0.9;
    await frame();
    if (t >= 1) break;
  }
  p.rig.root.visible = false;
  p.spin = false;
  p.lives = Math.max(0, p.lives - 1);
  renderCards();

  banner(p.lives > 0
    ? `${p.name} fell — back to the start`
    : `${p.name} is out!`, 'bad', 1600);
  await sleep(800);

  if (p.lives > 0){
    /* a fall sends you right back to the start of the bridge */
    p.step = 0;
    p.lane = Math.floor(LANE_X.length / 2);
    const spot = spotFor(p, [p], 0);
    p.rig.root.rotation.set(0, 0, 0);
    p.rig.root.position.set(spot.x, 5.5, spot.z + 1.3);
    p.rig.root.visible = true;
    p.yaw = 0;
    setHeroMode(p.rig, 'idle');
    await moveTo(p, new THREE.Vector3(spot.x, 0, spot.z), 620, 0);
  } else {
    p.alive = false;
    p.shadow.visible = false;
  }

  relayout();
  renderCards();
  state.busy = false;
  state.turn = (state.turn + 1) % state.players.length;
  nextTurn();
}

/* ── round 2: tap a trail ────────────────────────────────── */
function beginPick(){
  state.phase = 'pick';
  state.busy = false;
  state.homePath = 1 + Math.floor(Math.random() * 3);
  gates.forEach((g) => { g.pickable = true; g.chosen = 0; });
  state.queue = state.players.filter((p) => p.alive);
  state.chooser = 0;

  /* everyone waits at the sides of the platform, out of the camera's way */
  const alive = state.players.filter((p) => p.alive);
  alive.forEach((p, i) => {
    const rank = Math.floor(i / 2);
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (7.2 + rank * 1.5);
    const z = -35.4 - rank * 1.4;
    p.across = true;
    p.step = COLS;
    p.target.set(x, 0, z);
    p.rig.root.position.set(x, 0, z);
    p.yaw = 0;
    setHeroMode(p.rig, 'idle');
  });

  state.camMode = 'pick';
  setPhase('CHOOSE A TRAIL');
  if (!state.queue.length){ showResult(null); return; }
  focusChooser();
  snapCamera();
}

async function focusChooser(){
  const p = state.queue[state.chooser];
  if (!p){ startRun(); return; }
  state.busy = true;
  state.follow = p;
  state.camMode = 'pick';
  setMarker(p);
  renderCards();
  clearPrompt();

  setHeroMode(p.rig, 'run');
  await moveTo(p, new THREE.Vector3(0, 0, LOOKOUT_Z), 700, 0.15);
  setHeroMode(p.rig, 'idle');
  p.target.set(0, 0, LOOKOUT_Z);
  p.yaw = Math.PI;

  state.busy = false;
  banner(`${p.name} — tap a trail`, 'info', 1400);
  setPrompt('Tap a trail');
  snapCamera();
}

async function chooseTrail(id){
  if (state.phase !== 'pick' || state.busy) return;
  const p = state.queue[state.chooser];
  if (!p || p.chosen) return;
  const gate = gates[id - 1];
  if (!gate || !gate.pickable) return;

  state.busy = true;
  clearPrompt();
  p.path = id;
  p.chosen = true;
  const slot = gate.chosen++;

  setHeroMode(p.rig, 'run');
  await moveTo(p, new THREE.Vector3(gate.x * 0.62, 0, gate.z + 3.0 + slot * 1.2), 950, 0.45);
  setHeroMode(p.rig, 'idle');
  p.target.copy(p.rig.root.position);

  state.busy = false;
  state.chooser++;
  if (state.chooser < state.queue.length) focusChooser();
  else startRun();
}

/* ── round 2: the run ────────────────────────────────────── */
async function startRun(){
  state.phase = 'run';
  state.busy = false;
  gates.forEach((g) => { g.pickable = false; });
  setMarker(null);
  clearPrompt();
  setPhase('RUN HOME');
  banner('Run!', 'good', 800);
  buildHomeLink(paths[state.homePath - 1]);
  await sleep(600);

  for (const id of [1, 2, 3]){
    const done = await runTrail(id);
    if (done) return;
  }

  const rest = state.players.filter((p) => p.alive);
  if (!rest.length){ showResult(null); return; }
  banner('Everyone races the home trail!', 'info', 1600);
  await sleep(1000);
  await runTrail(state.homePath, rest, true);
}

async function runTrail(id, group, isFinal){
  const home = id === state.homePath;
  const runners = group || state.players.filter((p) => p.alive && p.path === id);
  const path = paths[id - 1];
  const pts = home ? path.ptsFull : path.pts;
  const lengths = home ? path.lengthsFull : path.lengths;
  const total = home ? path.totalFull : path.total;

  if (!runners.length){
    banner(`Trail ${id} — empty`, 'info', 900);
    await sleep(500);
    return false;
  }

  runners.forEach((p, i) => {
    p.rig.root.visible = true;
    p.shadow.visible = true;
    p.rig.root.rotation.set(0, Math.PI, 0);
    p.rig.root.position.set(pts[0][0] + (i - (runners.length - 1) / 2) * 0.5, 0, pts[0][1] + 1.6 + i * 1.0);
    p.yaw = Math.PI;
    setHeroMode(p.rig, 'run');
  });

  state.phase = 'run';
  state.camMode = 'run';
  state.follow = runners[0];
  snapCamera();
  banner(`Trail ${id}`, 'info', 800);
  await sleep(450);

  const race = runners.map((p, i) => ({ p, s: -1.7 * (i + 1), v: 4.3 + i * 0.15 }));
  let winner = null;
  let prev = performance.now();

  while (true){
    const now = performance.now();
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    let running = false;

    race.forEach((r) => {
      if (r.s >= total) return;
      running = true;
      r.s += r.v * dt;
      if (r.s >= 0){
        const pos = pointAt(pts, lengths, total, r.s);
        r.p.rig.root.position.set(pos.x, 0, pos.z);
        r.p.yaw = pos.yaw;
      }
      if (r.s >= total && !winner) winner = r.p;
    });

    const leader = race.find((r) => r.s < total);
    state.follow = leader ? leader.p : (winner || runners[0]);
    await frame();
    if (!running) break;
  }

  if (home){
    const champ = winner || runners[0];
    champ.yaw = 0;
    setHeroMode(champ.rig, 'cheer');
    state.follow = champ;
    state.camMode = 'result';
    banner(`${champ.name} wins!`, 'good', 2200);
    await sleep(900);
    showResult(champ);
    return true;
  }

  /* the trail stops over open air — everyone on it goes over the edge */
  banner('Dead end!', 'bad', 1700);
  for (let i = 0; i < runners.length; i++){
    setHeroMode(runners[i].rig, 'run');
    dropIntoClouds(runners[i]);
    await sleep(240);
  }
  await sleep(1500);

  runners.forEach((p) => {
    p.rig.root.rotation.set(0, 0, 0);
    p.rig.root.position.set(0, 0, CROSS_ROW_Z + 1.2);
    p.target.set(0, 0, CROSS_ROW_Z + 1.2);
    p.yaw = 0;
    p.rig.root.visible = false;
    p.shadow.visible = false;
  });
  state.camMode = 'pick';
  state.follow = state.players.find((p) => p.alive) || null;
  return false;
}

/* a runner steps off the end of the trail and drops, tumbling */
async function dropIntoClouds(p){
  p.spin = true;
  let vy = 0.6;
  let prev = performance.now();
  const startY = p.rig.root.position.y;

  while (true){
    const now = performance.now();
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    vy -= 17 * dt;
    p.rig.root.position.y += vy * dt;
    p.rig.root.position.z -= 0.9 * dt;
    p.rig.root.rotation.x += dt * 3.2;
    p.rig.root.rotation.z += dt * 2.1;

    await frame();
    if (startY - p.rig.root.position.y < 12) continue;
    break;
  }

  const at = p.rig.root.position;
  makePuff(at.x, -3.5, at.z);
  p.rig.root.visible = false;
  p.shadow.visible = false;
  p.spin = false;
}

/* ── result ──────────────────────────────────────────────── */
function showResult(winner){
  state.phase = 'over';
  state.activeCol = null;
  clearPrompt();
  setMarker(null);
  setPhase('GAME OVER');

  if (winner){
    state.camMode = 'result';
    state.follow = winner;
    winner.rig.root.visible = true;
    winner.shadow.visible = true;
    setHeroMode(winner.rig, 'cheer');
    $('#resTrophy').textContent = '🏆';
    $('#resName').textContent = winner.name;
    $('#resSub').textContent = `reached the house on trail ${state.homePath}!`;
  } else {
    $('#resTrophy').textContent = '☁️';
    $('#resName').textContent = 'Nobody home';
    $('#resSub').textContent = 'everyone fell on the bridge.';
  }

  $('#resRows').innerHTML = state.players.map((p) => {
    const win = winner && p.id === winner.id;
    const note = win ? '🏆 Home' : !p.alive ? 'Out' : p.across ? 'Crossed' : 'Fell';
    return `<div class="res-row${win ? ' win' : ''}"><span class="dot" style="background:${p.tint}"></span>${p.name}<b>${note}</b></div>`;
  }).join('');

  renderCards();
  show('result');
  snapCamera();
}

/* ── setup ───────────────────────────────────────────────── */
function renderCounts(){
  $('#counts').innerHTML = [2, 3, 4, 5].map((n) =>
    `<button data-n="${n}" class="${state.count === n ? 'sel' : ''}">${n}<span>PLAYERS</span></button>`
  ).join('');
  $('#counts').querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      state.count = Number(b.dataset.n);
      renderCounts();
      renderRoster();
    };
  });
}

function renderRoster(){
  $('#roster').innerHTML = HEROES.map((h, i) =>
    `<span class="rc${i < state.count ? '' : ' off'}"><span class="dot" style="background:${h.tint}"></span>${h.name}</span>`
  ).join('');
}

/* the bridge is as wide as the table: 3 lanes for 2–3 players, 4 for four, 5 for five */
function rebuildBridge(lanes){
  tiles.forEach((row) => row.forEach((t) => {
    scene.remove(t.group);
    t.mat.dispose();
  }));
  tiles.length = 0;
  tileHits.length = 0;
  falling.length = 0;

  const n = clamp(Math.round(lanes), 3, 5);
  LANE_X = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * LANE_STEP);
  buildBridge();
  shuffleBridge();
}

function resetRound(lanes){
  if (lanes) rebuildBridge(lanes);
  shuffleBridge();
  gates.forEach((g) => { g.pickable = false; g.chosen = 0; });
  paths.forEach((path) => {
    if (path.link){ scene.remove(path.link); path.link = null; }
    path.ptsFull = null;
    path.lengthsFull = null;
    path.totalFull = 0;
  });
}

function startGame(){
  clearPlayers();
  state.players = HEROES.slice(0, state.count).map((h, i) => makePlayer(h, i));
  const n = state.count;
  state.players.forEach((p) => {
    const spot = new THREE.Vector3((p.order - (n - 1) / 2) * 1.9, 0, START_ROW_Z);
    p.rig.root.position.copy(spot);
    p.target.copy(spot);
    p.yaw = 0;
  });

  resetRound(Math.max(3, state.count));

  hide('home');
  hide('result');
  hudEl.classList.add('on');

  state.phase = 'bridge';
  state.turn = 0;
  state.busy = false;
  state.activeCol = 0;
  state.camMode = 'bridge';
  state.follow = state.players[0];
  setPhase('CROSS THE BRIDGE');
  renderCards();
  banner('Cross the bridge!', 'info', 1400);
  snapCamera();
  setTimeout(nextTurn, 500);
}

function resetToHome(){
  clearPlayers();
  state.phase = 'home';
  state.camMode = 'home';
  state.follow = null;
  state.turn = 0;
  state.busy = false;
  state.activeCol = null;
  resetRound();
  hudEl.classList.remove('on');
  $('#players').innerHTML = '';
  hide('result');
  show('home');
}

/* ── input (touch / mouse only) ──────────────────────────── */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let hoverTile = null;
let hoverGate = null;

function aim(event){
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}

function tileUnder(event){
  aim(event);
  const hits = raycaster.intersectObjects(tileHits, false);
  for (const hit of hits){
    const tile = hit.object.userData.tile;
    if (tile && !tile.fallen && tile.group.visible) return tile;
  }
  return null;
}

function gateUnder(event){
  aim(event);
  const hits = raycaster.intersectObjects(gates.flatMap((g) => g.hit), false);
  for (const hit of hits){
    const id = hit.object.userData.gate;
    if (id) return id;
  }
  return null;
}

canvas.addEventListener('pointerdown', (event) => {
  if (state.busy) return;
  if (state.phase === 'bridge'){
    const tile = tileUnder(event);
    if (tile) attempt(tile);
  } else if (state.phase === 'pick'){
    const id = gateUnder(event);
    if (id) chooseTrail(id);
  }
});

canvas.addEventListener('pointermove', (event) => {
  if (state.phase === 'bridge' && !state.busy){
    hoverTile = tileUnder(event);
    hoverGate = null;
    canvas.style.cursor = hoverTile ? 'pointer' : 'default';
  } else if (state.phase === 'pick' && !state.busy){
    hoverGate = gateUnder(event);
    hoverTile = null;
    canvas.style.cursor = hoverGate ? 'pointer' : 'default';
  } else {
    hoverTile = null;
    hoverGate = null;
    canvas.style.cursor = 'default';
  }
});

canvas.addEventListener('pointerleave', () => {
  hoverTile = null;
  hoverGate = null;
  canvas.style.cursor = 'default';
});

$('#exit').addEventListener('click', () => {
  try { window.parent.postMessage({ type: 'GPA_EXIT_SKY' }, window.location.origin); }
  catch (err) { /* standalone */ }
});

$('#start').addEventListener('click', startGame);
$('#again').addEventListener('click', () => { hide('result'); startGame(); });

/* ── resize ──────────────────────────────────────────────── */
function resize(){
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(1, h);
  camera.fov = camera.aspect < 1 ? 66 : 55;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

/* ── main loop ───────────────────────────────────────────── */
let lastT = performance.now();
let elapsed = 0;

function tick(){
  requestAnimationFrame(tick);
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  elapsed += dt;

  drifters.forEach((d) => {
    d.position.x += (d.userData.drift || 0.4) * dt;
    if (d.userData.spin){
      d.rotation.y += d.userData.spin * dt;
      d.rotation.x += d.userData.spin * 0.6 * dt;
    }
    if (d.position.x > 180) d.position.x = -180;
  });

  for (let i = falling.length - 1; i >= 0; i--){
    const f = falling[i];
    f.vy -= 16 * dt;
    f.group.position.y += f.vy * dt;
    f.group.rotation.x += f.spin.x * dt;
    f.group.rotation.y += f.spin.y * dt;
    f.group.rotation.z += f.spin.z * dt;
    if (f.group.position.y < -55){
      f.group.visible = false;
      falling.splice(i, 1);
    }
  }

  for (let i = puffs.length - 1; i >= 0; i--){
    const pf = puffs[i];
    pf.t += dt;
    const k = Math.min(1, pf.t / 0.9);
    pf.group.scale.setScalar(0.6 + k * 2.6);
    pf.group.children.forEach((c) => { c.material.opacity = 0.75 * (1 - k); });
    if (k >= 1){
      scene.remove(pf.group);
      pf.group.children.forEach((c) => { c.geometry.dispose(); c.material.dispose(); });
      puffs.splice(i, 1);
    }
  }

  state.players.forEach((p) => {
    if (!p.rig.root.visible){
      p.shadow.visible = false;
      p.tag.visible = false;
      return;
    }
    p.shadow.visible = true;
    updateHeroRig(p.rig, dt * 0.68);

    if (!p.moving && !p.spin){
      const k = Math.min(1, dt * 7);
      p.rig.root.position.x += (p.target.x - p.rig.root.position.x) * k;
      p.rig.root.position.z += (p.target.z - p.rig.root.position.z) * k;
      p.rig.root.position.y += (p.target.y - p.rig.root.position.y) * k;
    }
    if (!p.spin){
      p.rig.root.rotation.y += shortAngle(p.rig.root.rotation.y, p.yaw) * Math.min(1, dt * 9);
    }
    p.shadow.position.set(p.rig.root.position.x, 0.04, p.rig.root.position.z);
    p.shadow.material.opacity = 0.32 * clamp(1 - p.rig.root.position.y * 0.15, 0.2, 1);
    p.tag.visible = p !== state.follow && p.rig.root.visible && state.camMode !== 'pick';
    p.tag.position.set(p.rig.root.position.x, p.rig.root.position.y + 2.2, p.rig.root.position.z);
    if (p.marker.visible){
      const s = 1 + Math.sin(elapsed * 3.6) * 0.08;
      p.marker.scale.set(s, s, 1);
    }
  });

  const live = (state.phase === 'bridge' || state.phase === 'pick') && !state.busy;
  const pulse = 0.28 + Math.sin(elapsed * 4) * 0.16;
  tiles.forEach((row) => row.forEach((t) => {
    if (t.fallen) return;
    const lit = live && t.col === state.activeCol;
    const glow = t.reveal ? 0.5 + Math.sin(elapsed * 3) * 0.1 : lit ? pulse : 0.08;
    t.mat.emissiveIntensity = glow + (live && t === hoverTile ? 0.35 : 0);
    const want = live && t === hoverTile ? 1.05 : 1;
    const s = t.group.scale.x + (want - t.group.scale.x) * Math.min(1, dt * 12);
    if (!t.reveal) t.group.scale.setScalar(s);
  }));

  gates.forEach((g) => {
    const on = g.pickable && state.phase === 'pick';
    const flicker = 0.55 + Math.sin(elapsed * 7 + g.id) * 0.18;
    g.torches.forEach((m) => { m.emissiveIntensity = on ? flicker + (g.id === hoverGate ? 0.5 : 0) : 0.35; });
  });

  updateCamera(dt, elapsed);
  renderer.render(scene, camera);
}

/* ── boot ────────────────────────────────────────────────── */
buildSky();
scene.add(island(START_R, 0, '#86b862'));
[[-5.8, 3.0, 0.9], [5.5, 4.0, 1.0], [-2.8, 6.2, 0.78], [3.2, 6.5, 0.86]].forEach(([x, z, s]) => {
  scene.add(pineTree(x, z, s));
});
scene.add(bush(-6.6, -1.2, 1.2));
scene.add(bush(6.4, -0.6, 1.0));

const farIsland = island(FAR_R, FAR_Z, '#86b862');
[[-7.6, 2.4, 1.0], [7.4, 3.2, 0.92], [-3.5, 5.6, 0.8], [4.2, 6.0, 0.85]].forEach(([x, z, s]) => {
  farIsland.add(pineTree(x, z, s));
});
scene.add(farIsland);

buildBridge();
buildHome();
buildTrails();
renderCounts();
renderRoster();
resize();
tick();
