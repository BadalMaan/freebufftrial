/* ══════════════════════════════════════════════════════════════════════
   SKY BRIDGE — every player owns a bridge. 2–6 players.

   TURNS      Each player gets their own bridge, fixed before the game starts
              (one safe tile per row) and never changed while it runs. When
              your turn comes the boards show YOUR bridge, with the tiles
              you already discovered still green and the duds still missing.
              Fall and you keep every step you earned — you restart on your
              last safe tile, and the turn moves on to the next player.
              Nobody is ever knocked out: you keep walking until you are home.

   POWERS     One power, and it is rare — most bridges hide none at all:
              ⟲ push a rival back one tile

   FINALE     One mode only. Everybody crosses onto a wide field, then the
              rank decides the last stage: 1st climbs straight into the plane,
              2nd sees 2 boxes, 3rd sees 3, 4th sees 4, 5th and 6th see 5. A box
              with the plane seat puts you in the plane; an empty box and the
              others push you off the edge of the field. If only one player is
              in the plane, they win and fly home to Earth; otherwise the plane
              flies everyone to the house field, where the three ways pick the
              champion.
   ══════════════════════════════════════════════════════════════════════ */

import * as THREE from 'three';
import { createHeroRig, setHeroMode, updateHeroRig } from './maze-heroes.js';

/* ── helpers ─────────────────────────────────────────────── */
const $ = (sel) => document.querySelector(sel);
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* one dial for the whole game: every walk, fall, power, re-deal and flight is
   timed off PACE, so each beat can be read instead of flashing past */
const PACE = 1.6;
const beat = (ms) => Math.round(ms * PACE);
const sleep = (ms) => new Promise((r) => setTimeout(r, beat(ms)));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);
const rndInt = (n) => Math.floor(Math.random() * n);

function shuffle(list){
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--){
    const j = rndInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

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

const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/* ── course layout ───────────────────────────────────────── */
const COLS = 6;
const LANE_STEP = 4.0;
/* big, long boards: the bridge runs all the way from the lawn to the far island */
const TILE_W = 3.9, TILE_H = 0.55, TILE_D = 4.1, ROW_PITCH = 4.2;
const COL_Z = Array.from({ length: COLS }, (_, i) => -24.85 + (COLS - 1 - i) * ROW_PITCH);
const START_R = 8.4;
const START_Z = COL_Z[0] + TILE_D / 2 + START_R;   /* the start lawn touches the first row */
const FAR_Z = -41, FAR_R = 13.0;
const START_ROW_Z = START_Z - 6.4;
const CROSS_ROW_Z = -34.5;
const CRATE_Z = -37.8;
/* the plane boxes follow the rank: 1st needs none, then 2, 3, 4, 5 and 5 —
   the earlier you crossed, the better your odds */
const CRATE_POOL = 5;
const RANK_BOXES = [0, 0, 2, 3, 4, 5, 5];
let LANE_X = [-LANE_STEP, 0, LANE_STEP];

const HOME_Z = -126, HOME_R = 11.5;   /* the house stage sits far out in the sky, well behind the plane field */
/* the two big fields: the plane field after the bridge and the house field */
const FIELD_W = 150;
const FAR_FRONT = -27.8, FAR_DEPTH = 56;
/* the house stage is two fields with open sky between them: the gate field in
   front, and the house field behind it. Three stone paths cross the gap, but
   only one really reaches the far side — the other two break off mid-air. */
const GATE_FRONT = -106.5, GATE_DEPTH = 13;
const BACK_FRONT = -136, BACK_DEPTH = 30;
const HOUSE_Z = -142;
const PATH_SLABS = 9, SLAB_PITCH = 2.05, SLAB_START = 1.6;
const PATH_BREAK = 4;   /* on a wrong path, this slab and every one after it fall away */
/* where the plane waits on the plane field, nose to the camera */
const PARK = new THREE.Vector3(0, 0, -46.5);   /* on the runway, in the middle of the field */
const WAYS_Z = HOME_Z + 8.6;            /* three ways home, on the house lawn */
const WAYS_X = [-5.4, 0, 5.4];
const WAY_NAMES = ['left', 'middle', 'right'];

const EARTH_POS = new THREE.Vector3(-56, -44, -230);
const EARTH_R = 42;
const EARTH_LAND = EARTH_POS.clone().add(new THREE.Vector3(0.3, 0.9, 0.32).normalize().multiplyScalar(EARTH_R));

const HEROES = [
  { key: 'pirate',    name: 'Pirate',    tint: '#2f8fe0' },
  { key: 'astronaut', name: 'Astronaut', tint: '#ff9f1c' },
  { key: 'robot',     name: 'Robot',     tint: '#7b879b' },
  { key: 'zombie',    name: 'Zombie',    tint: '#4fc93f' },
  { key: 'princess',  name: 'Princess',  tint: '#ff5fa2' },
  { key: 'robot',     name: 'Knight',    tint: '#5b8def' }
];

/* one difficulty only: normal mixes the lanes of every row */
const DIFFICULTIES = {
  normal: { name: 'NORMAL', note: 'one safe tile per row', hold: [1, 1, 1, 1, 1, 1] }
};

/* one power only, and most bridges hide none at all */
const POWER_LIST = ['push'];
const POWER = {
  push: { icon: '⟲', label: 'Push back 1', color: '#ff8a4c', target: true, blurb: 'one rival goes back a tile' }
};

/* bold, clearly different colours for each lane (green is kept for the safe tiles) */
const LANE_COLORS = ['#0f7bff', '#ff8a00', '#ff2e88', '#9b4dff', '#00b8a9'];
const LANE_TOPS = ['#3d9bff', '#ffa733', '#ff5aa5', '#b37aff', '#2fd3c4'];
const LANE_GLOW = LANE_COLORS.map((c) => new THREE.Color(c));
const LANE_TOP_GLOW = LANE_TOPS.map((c) => new THREE.Color(c));
const COL_LIT = new THREE.Color('#ffb800');
const COL_SAFE = new THREE.Color('#14c46a');
const COL_SAFE_BASE = new THREE.Color('#22c96b');
const COL_CAP_LIT = new THREE.Color('#ffc928');
const COL_CAP_SAFE = new THREE.Color('#4fe08f');
const TINT_CACHE = new Map();
function tintColor(hex, lift = 0){
  const key = hex + '|' + lift;
  let c = TINT_CACHE.get(key);
  if (!c){
    c = new THREE.Color(hex);
    if (lift) c.lerp(new THREE.Color('#ffffff'), lift);
    TINT_CACHE.set(key, c);
  }
  return c;
}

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

/* round badge with a glyph — used by the power tiles and the crates */
const iconCache = new Map();
function iconTexture(glyph, color){
  const key = glyph + '|' + color;
  if (iconCache.has(key)) return iconCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.beginPath();
  x.arc(64, 64, 60, 0, Math.PI * 2);
  x.fillStyle = 'rgba(255,255,255,.96)';
  x.fill();
  x.beginPath();
  x.arc(64, 64, 52, 0, Math.PI * 2);
  x.fillStyle = color;
  x.fill();
  x.beginPath();
  x.arc(64, 54, 44, 0, Math.PI * 2);
  x.fillStyle = 'rgba(255,255,255,.18)';
  x.fill();
  x.fillStyle = '#ffffff';
  x.font = '800 68px "Baloo 2", Inter, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(glyph, 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  iconCache.set(key, tex);
  return tex;
}

function earthTexture(){
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  const sea = x.createLinearGradient(0, 0, 0, 512);
  sea.addColorStop(0, '#1f5fa8');
  sea.addColorStop(0.5, '#1668b8');
  sea.addColorStop(1, '#124e8c');
  x.fillStyle = sea;
  x.fillRect(0, 0, 1024, 512);

  /* soft ocean depth blotches */
  for (let i = 0; i < 40; i++){
    x.fillStyle = `rgba(12,60,120,${rand(0.06, 0.18)})`;
    x.beginPath();
    x.ellipse(Math.random() * 1024, Math.random() * 512, rand(40, 130), rand(25, 80), rand(0, 3), 0, Math.PI * 2);
    x.fill();
  }

  /* continents */
  const land = ['#4f9a4b', '#5fae57', '#78b95f', '#8c9a52'];
  const blobs = [
    [180, 170, 130, 78], [250, 250, 90, 66], [300, 150, 70, 50],
    [560, 190, 110, 74], [620, 260, 80, 60], [700, 150, 90, 55],
    [520, 330, 60, 40], [860, 300, 95, 62], [900, 380, 70, 45],
    [120, 330, 75, 48], [420, 400, 80, 44]
  ];
  blobs.forEach(([cx, cy, rx, ry], i) => {
    x.fillStyle = land[i % land.length];
    x.beginPath();
    for (let a = 0; a < Math.PI * 2; a += 0.24){
      const wob = 0.78 + ((i * 7 + a * 3) % 1) * 0.4 + rand(-0.08, 0.12);
      const px = cx + Math.cos(a) * rx * wob;
      const py = cy + Math.sin(a) * ry * wob;
      if (a === 0) x.moveTo(px, py);
      else x.lineTo(px, py);
    }
    x.closePath();
    x.fill();

    for (let k = 0; k < 16; k++){
      x.fillStyle = `rgba(${Math.floor(rand(90, 160))},${Math.floor(rand(140, 190))},${Math.floor(rand(70, 120))},${rand(0.15, 0.4)})`;
      x.beginPath();
      x.ellipse(cx + rand(-rx, rx) * 0.8, cy + rand(-ry, ry) * 0.8, rand(5, 20), rand(4, 14), 0, 0, Math.PI * 2);
      x.fill();
    }
  });

  /* polar caps */
  x.fillStyle = 'rgba(245,251,255,.92)';
  x.beginPath();
  x.ellipse(512, 6, 640, 70, 0, 0, Math.PI * 2);
  x.fill();
  x.beginPath();
  x.ellipse(512, 508, 700, 78, 0, 0, Math.PI * 2);
  x.fill();

  /* cloud bands */
  for (let i = 0; i < 90; i++){
    x.fillStyle = `rgba(255,255,255,${rand(0.16, 0.44)})`;
    x.beginPath();
    x.ellipse(Math.random() * 1024, 40 + Math.random() * 432, rand(18, 62), rand(6, 18), rand(-0.4, 0.4), 0, Math.PI * 2);
    x.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const STONE_TEX = stoneTexture();
const GRASS_TEX = grassTexture();
const BLOB_TEX = blobTexture();
const EARTH_TEX = earthTexture();

/* ── renderer / scene ────────────────────────────────────── */
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
// resolution follows the frame rate: down quickly when frames run slow, back up
// only after a long smooth stretch
const PR_MAX = Math.min(window.devicePixelRatio || 1, 2), PR_MIN = Math.min(PR_MAX, 0.75);
let prNow = PR_MAX;
const perf = { t: 0, n: 0, good: 0 };
function trackPerf(rawDt){
  perf.t += rawDt; perf.n++;
  if (perf.t < 1) return;
  const fps = perf.n / perf.t; perf.t = 0; perf.n = 0;
  if (fps < 48 && prNow > PR_MIN){ prNow = Math.max(PR_MIN, prNow - 0.2); perf.good = 0; resize(); }
  else if (fps > 58 && prNow < PR_MAX && ++perf.good >= 6){ prNow = Math.min(PR_MAX, prNow + 0.1); perf.good = 0; resize(); }
}
renderer.setPixelRatio(prNow);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
if ('toneMapping' in renderer){
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
}

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#bfe3f9', 110, 380);

const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 900);
camera.position.set(0, 8, 14);

const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(420, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color('#2a8ee6') },
      mid: { value: new THREE.Color('#8fd0f7') },
      low: { value: new THREE.Color('#cfeafb') }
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

scene.add(new THREE.HemisphereLight('#dff2ff', '#8fa878', 0.88));
scene.add(new THREE.AmbientLight('#fff3e2', 0.3));

const sun = new THREE.DirectionalLight('#fff4d9', 1.9);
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
sun.target.position.set(0, 0, -30);
scene.add(sun, sun.target);

const rimLight = new THREE.DirectionalLight('#cfe8ff', 0.5);
rimLight.position.set(-28, 20, -46);
scene.add(rimLight);

/* ── clouds + far rocks ──────────────────────────────────── */
const drifters = [];
function buildSky(){
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.9, depthWrite: false });
  for (let i = 0; i < 9; i++){
    const g = new THREE.Group();
    const blobs = 5 + Math.floor(Math.random() * 4);
    for (let b = 0; b < blobs; b++){
      const s = new THREE.Mesh(new THREE.SphereGeometry(rand(2.2, 5.0), 12, 9), cloudMat);
      s.position.set((b - blobs / 2) * 2.8 + rand(-0.6, 0.6), rand(0, 1.4), rand(-1, 1));
      s.scale.y = 0.58;
      g.add(s);
    }
    /* parked far out around the horizon, never over the walkway */
    const ang = Math.random() * Math.PI * 2;
    const radius = 150 + Math.random() * 90;
    g.position.set(Math.cos(ang) * radius, rand(6, 42), -46 + Math.sin(ang) * radius);
    g.scale.setScalar(rand(0.9, 1.7));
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

/* a wide, flat field that runs from one edge of the screen to the other:
   grass on top, a sand lip, a dirt layer and rocks hanging underneath */
function slabGround(width, depth, cz, grass = '#86b862'){
  const g = new THREE.Group();
  g.position.set(0, 0, cz);

  const tex = GRASS_TEX.clone();
  tex.needsUpdate = true;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(width / 7, depth / 7);
  const top = new THREE.Mesh(new THREE.BoxGeometry(width, 1.15, depth), mat(grass, { rough: 0.95, map: tex }));
  top.position.y = -0.575;
  top.receiveShadow = true;
  g.add(top);

  /* a soft grass bevel along the front, so the edge reads as a rounded lawn */
  const bevel = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, width, 12, 1), mat(grass, { rough: 0.95 }));
  bevel.rotation.z = Math.PI / 2;
  bevel.position.set(0, -0.6, depth / 2 - 0.02);
  g.add(bevel);

  const lip = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, 0.36, depth + 0.2), mat('#d9c9a3', { rough: 0.95 }));
  lip.position.y = -1.33;
  g.add(lip);

  const dirt = new THREE.Mesh(new THREE.BoxGeometry(width - 0.4, 2.2, depth - 0.6), mat('#9c7c56', { rough: 1 }));
  dirt.position.y = -2.6;
  g.add(dirt);

  const rock = mat('#8b8478', { rough: 1 });
  const rockDark = mat('#7a7368', { rough: 1 });
  const count = Math.round(width / 6);
  for (let i = 0; i < count; i++){
    const x = -width / 2 + (i + 0.5) * (width / count) + rand(-1.2, 1.2);
    const r = rand(2.2, 4.2);
    const h = rand(4, 9);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), i % 2 ? rock : rockDark);
    cone.rotation.x = Math.PI;
    cone.position.set(x, -3.6 - h / 2, rand(-depth * 0.3, depth * 0.3));
    g.add(cone);
  }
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

/* ── the bridge stage, as in the picture ───────────────────
   a small floating island at the far end with a checkered finish line, two
   cliffs at the sides, mountains and clouds far below: nothing else */
const BV = { lookY: 0, lookZ: -11.1, offY: 17, offZ: 34.1, fov: 23, fovTall: 50 };

function roundTree(x, z, s){
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 1.3 * s, 8), mat('#8a5a33', { rough: 1 }));
  trunk.position.y = 0.65 * s;
  trunk.castShadow = true;
  g.add(trunk);
  const greens = ['#4caa2e', '#5cbd38', '#6fcd45', '#58b534'];
  [[0, 1.85, 0, 0.95], [-0.62, 1.55, 0.1, 0.7], [0.6, 1.6, -0.1, 0.72], [0.05, 2.5, 0.05, 0.68], [0.1, 1.5, 0.55, 0.62]].forEach(([bx, by, bz, r], i) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r * s, 14, 10), mat(greens[i % greens.length], { rough: 0.9 }));
    b.position.set(bx * s, by * s, bz * s);
    b.castShadow = true;
    g.add(b);
  });
  g.position.set(x, 0, z);
  g.rotation.y = rand(0, 6);
  return g;
}

function greyRock(x, z, s){
  const r = new THREE.Mesh(new THREE.SphereGeometry(0.6 * s, 18, 12), mat('#b9bcc0', { rough: 0.9 }));
  r.position.set(x, 0.2 * s, z);
  r.scale.set(1.3, 0.75, 1);
  r.castShadow = true;
  return r;
}

/* a floating cliff: a soft grass top and brown rock columns hanging below */
function cliffIsland(w, d, cliffH){
  const g = new THREE.Group();
  const top = new THREE.Mesh(slabGeo(w, 0.9, d, 0.45), mat('#93e04f', { rough: 0.95, map: GRASS_TEX }));
  top.position.y = -0.45;
  top.receiveShadow = true;
  g.add(top);
  const browns = [mat('#a8724a', { rough: 1 }), mat('#946240', { rough: 1 }), mat('#b88356', { rough: 1 })];
  const core = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, cliffH * 0.5, d * 0.9), browns[1]);
  core.position.y = -0.9 - cliffH * 0.25;
  g.add(core);
  const per = (len) => Math.max(3, Math.round(len / 1.4));
  const edge = (x0, z0, x1, z1) => {
    const n = per(Math.hypot(x1 - x0, z1 - z0));
    for (let i = 0; i <= n; i++){
      const k = i / n, h = cliffH * rand(0.5, 1), r = rand(1.0, 1.4);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.55, h, 12), browns[i % 3]);
      col.position.set(x0 + (x1 - x0) * k, -0.75 - h / 2, z0 + (z1 - z0) * k);
      col.rotation.y = rand(0, 6);
      g.add(col);
    }
  };
  const hw = w / 2 - 0.7, hd = d / 2 - 0.7;
  edge(-hw, hd, hw, hd); edge(-hw, -hd, hw, -hd); edge(-hw, -hd, -hw, hd); edge(hw, -hd, hw, hd);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, d) * 0.42, cliffH * 1.25, 16), browns[1]);
  tip.rotation.x = Math.PI;
  tip.position.y = -0.9 - cliffH * 0.62;
  g.add(tip);
  return g;
}

function checkerTexture(){
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++){
    x.fillStyle = (i + j) % 2 ? '#1d1f24' : '#ffffff';
    x.fillRect(i * 16, j * 16, 16, 16);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function buildBridgeScenery(){
  /* the end island: about as wide as the picture's, its back edge is the end of the world */
  const endIsle = cliffIsland(17, 6.6, 5);
  endIsle.position.set(0, 0, FAR_FRONT - 3.3);
  const finish = new THREE.Mesh(new THREE.PlaneGeometry(12.1, 2.4), new THREE.MeshStandardMaterial({ map: checkerTexture(), roughness: 0.7 }));
  finish.rotation.x = -Math.PI / 2;
  finish.position.set(0, 0.03, 3.3 - 1.3);
  finish.receiveShadow = true;
  endIsle.add(finish);
  [[-7.3, -1.8, 0.6], [-5.8, -2.6, 0.5], [7.3, -1.9, 0.6], [5.8, -2.6, 0.5]].forEach(([x, z, s]) => endIsle.add(roundTree(x, z, s)));
  [[-7.4, 0.6, 0.55], [7.4, 0.5, 0.55]].forEach(([x, z, s]) => endIsle.add(greyRock(x, z, s)));
  scene.add(endIsle);

  /* the two side cliffs, cut by the edges of the screen */
  [[-1, -19], [1, 19]].forEach(([side, x]) => {
    const c = cliffIsland(7, 5.5, 5);
    c.position.set(x, -7, -56);
    c.scale.setScalar(0.7);
    [[-1.6, -1.2, 0.7], [1.6, 0.8, 0.6]].forEach(([tx, tz, s]) => c.add(roundTree(tx, tz, s)));
    c.add(greyRock(side * -2.2, 1.2, 0.6));
    scene.add(c);
  });

  /* far blue-green mountains under the horizon */
  const hill = new THREE.MeshBasicMaterial({ color: '#8cc3c6', fog: false });
  const hill2 = new THREE.MeshBasicMaterial({ color: '#a2d0d6', fog: false });
  [[-120, -260, 70, 44], [-60, -280, 60, 36], [10, -300, 80, 40], [80, -270, 65, 46], [140, -250, 70, 38], [-170, -220, 60, 34], [180, -215, 60, 30]].forEach(([x, z, r, h], i) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 24), i % 2 ? hill : hill2);
    m.position.set(x, -52 + h / 2, z);
    m.scale.z = 0.5;
    scene.add(m);
  });

  /* big soft cloud banks below and around the bridge, never over it */
  const cloudMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#eef7ff', emissiveIntensity: 0.82 });
  const bank = (x, y, z, s) => {
    const g = new THREE.Group();
    for (let b = 0; b < 7; b++){
      const m = new THREE.Mesh(new THREE.SphereGeometry(rand(2.6, 4.4), 14, 10), cloudMat);
      m.position.set((b - 3) * 3 + rand(-0.8, 0.8), Math.sin(b / 6 * Math.PI) * 2 + rand(-0.4, 0.4), rand(-1.5, 1.5));
      g.add(m);
    }
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    scene.add(g);
  };
  [[-30, -10, -4, 0.9], [31, -10, -6, 0.95], [-40, -14, -34, 1.2], [42, -13, -38, 1.2], [-22, -17, -52, 1.1], [24, -17, -56, 1.1],
   [-64, -16, -84, 1.6], [66, -15, -90, 1.6], [0, -30, -72, 1.8], [-16, -22, -20, 1.0], [17, -22, -18, 1.0]].forEach((c) => bank(...c));
  return { endIsle };
}

/* ── the tile bridge (a view of the active player's own deck) ── */
const tiles = [];
const tileHits = [];
const falling = [];

function buildBridge(laneCount){
  tiles.forEach((row) => row.forEach((t) => {
    scene.remove(t.group);
    t.mat.dispose();
    t.capMat.dispose();
    t.badge.material.dispose();
  }));
  tiles.length = 0;
  tileHits.length = 0;
  falling.length = 0;

  LANE_X = Array.from({ length: laneCount }, (_, i) => (i - (laneCount - 1) / 2) * LANE_STEP);

  for (let c = 0; c < COLS; c++){
    const row = [];
    for (let l = 0; l < laneCount; l++){
      const group = new THREE.Group();
      group.position.set(LANE_X[l], 0, COL_Z[c]);
      group.userData.bridgeSide = true;

      const baseMat = new THREE.MeshStandardMaterial({
        color: LANE_COLORS[l], roughness: 0.42, metalness: 0.02,
        emissive: new THREE.Color(LANE_COLORS[l]), emissiveIntensity: 0.1
      });
      const base = new THREE.Mesh(slabGeo(TILE_W, TILE_H, TILE_D, 0.46), baseMat);
      base.position.y = -0.3;
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      /* the original glossy candy boards: a raised lighter cap on a bright base */
      const capMat = new THREE.MeshStandardMaterial({ color: LANE_TOPS[l], roughness: 0.35 });
      const cap = new THREE.Mesh(slabGeo(TILE_W * 0.7, 0.14, TILE_D * 0.7, 0.36), capMat);
      cap.position.y = -0.055;
      cap.receiveShadow = true;
      group.add(cap);

      const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture('★', '#3fa8f0'), transparent: true, depthWrite: false }));
      badge.scale.set(1.05, 1.05, 1);
      badge.position.set(0, 1.35, 0);
      badge.visible = false;
      group.add(badge);

      scene.add(group);

      const data = {
        col: c, lane: l, seq: c * laneCount + l, group, base, cap, capMat, mat: baseMat, badge,
        safe: false, fallen: false, reveal: false, power: null
      };
      base.userData.tile = data;
      cap.userData.tile = data;
      tileHits.push(base, cap);

      row.push(data);
    }
    tiles.push(row);
  }
}

/* ── the deck of one player ──────────────────────────────── */
function makeDeck(laneCount, difficulty){
  const pattern = (DIFFICULTIES[difficulty] || DIFFICULTIES.normal).hold;
  const safe = [];
  const power = [];
  const broken = [];
  const lanes = Array.from({ length: laneCount }, (_, i) => i);
  for (let c = 0; c < COLS; c++){
    const hold = clamp(pattern[c] || 1, 1, laneCount);
    safe.push(shuffle(lanes).slice(0, hold));
    power.push(null);
    broken.push(new Set());
  }
  const rows = shuffle(Array.from({ length: COLS - 3 }, (_, i) => i + 2));
  if (Math.random() < 0.3) power[rows[0]] = 'push';
  return { safe, power, broken, taken: new Set(), lanes: laneCount };
}

function paintBridge(p){
  const deck = p.deck;
  if (!deck) return;
  tiles.forEach((row) => row.forEach((t) => {
    const c = t.col, l = t.lane;
    // A tile that was tumbling off the bridge belongs to the last player's
    // board: stop its fall here, or it keeps spinning and sinking while the
    // next player walks the fresh deck.
    const drop = falling.findIndex((f) => f.group === t.group);
    if (drop >= 0) falling.splice(drop, 1);
    t.group.position.y = 0;
    const isSafe = deck.safe[c].includes(l);
    const revealed = isSafe && c < p.step;
    const hasPower = revealed && deck.power[c] && !deck.taken.has(c);
    const taken = revealed && deck.power[c] && deck.taken.has(c) ? POWER[deck.power[c]] : null;

    t.safe = isSafe;
    t.fallen = deck.broken[c].has(l);
    t.reveal = revealed;
    t.power = hasPower ? deck.power[c] : null;
    t.group.visible = !t.fallen;
    t.group.position.set(LANE_X[l], 0, COL_Z[c]);
    t.group.rotation.set(0, 0, 0);
    t.group.scale.setScalar(1);
    t.group.scale.setScalar(1);
    t.powerTint = taken ? taken.color : null;
    t.mat.color.set(taken ? taken.color : revealed ? '#22c96b' : LANE_COLORS[l]);
    t.mat.emissive.set(taken ? taken.color : revealed ? '#2bd07a' : LANE_COLORS[l]);
    t.mat.emissiveIntensity = taken ? 0.6 : revealed ? 0.5 : 0.1;
    t.badge.visible = !!hasPower;
    if (hasPower){
      const def = POWER[deck.power[c]];
      t.badge.material.map = iconTexture(def.icon, def.color);
      t.badge.material.needsUpdate = true;
    }
  }));
}

/* the bridge stays where it is: the boards just take on this player's own
   bridge, which was fixed before the game began and never changes */
async function dealBridge(p){
  const list = tiles.flat();
  paintBridge(p);
  const t0 = performance.now();
  while (true){
    const k = Math.min(1, (performance.now() - t0) / beat(140));
    const s = 1 - Math.sin(k * Math.PI) * 0.06;
    list.forEach((t) => { if (t.group.visible) t.group.scale.setScalar(s); });
    await frame();
    if (k >= 1) break;
  }
  list.forEach((t) => { t.group.position.y = 0; t.group.scale.setScalar(1); });
}

/* ── the house island, far behind (scenery) ──────────────── */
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

  [-1, 1].forEach((side) => {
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

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, 0.24), mat('#7a5236', { rough: 0.85 }));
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

  /* a warm terrace, a porch and a soft light, so the house reads at a glance */
  const terrace = slab(7.6, 0.4, 6.6, 0.3, '#e6d8bd', { rough: 0.92 });
  terrace.position.y = -0.16;
  terrace.receiveShadow = true;
  g.add(terrace);

  [-1.85, 1.85].forEach((dx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 2.5, 10), mat('#f2e6cd', { rough: 0.9 }));
    post.position.set(dx, 1.25, 3.25);
    g.add(post);
  });
  const porch = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 1.3), mat('#c96a4a', { rough: 0.9 }));
  porch.position.set(0, 2.6, 3.3);
  porch.castShadow = true;
  g.add(porch);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: BLOB_TEX, color: '#ffe7a6', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  halo.scale.set(16, 16, 1);
  halo.position.set(0, 3.2, -1.4);
  g.add(halo);

  const lamp = new THREE.PointLight('#ffd08a', 0, 26, 2);
  lamp.position.set(0, 3.6, 4.2);
  g.add(lamp);

  g.userData.halo = halo;
  g.userData.lamp = lamp;
  return g;
}

let houseNode = null;
function buildHome(){
  const g = new THREE.Group();
  g.add(slabGround(FIELD_W, GATE_DEPTH, GATE_FRONT - GATE_DEPTH / 2, '#84b85f'));
  g.add(slabGround(FIELD_W, BACK_DEPTH, BACK_FRONT - BACK_DEPTH / 2, '#84b85f'));

  /* the gate field: trees out at both sides, the middle kept clear */
  [[-12.5, -110, 1.1], [-17, -115, 1.2], [-23, -109.5, 1.2], [-31, -116, 1.3], [-40, -111, 1.3],
   [12.5, -110, 1.1], [17, -115.5, 1.2], [23, -109.5, 1.2], [31, -116, 1.3], [40, -111, 1.3]]
    .forEach(([x, z, s]) => g.add(pineTree(x, z, s)));
  /* the house field: a forest behind and beside the three end spots */
  [[-11, -140, 1.2], [11, -140, 1.2], [-15, -148, 1.3], [15, -148, 1.3], [-7.5, -155, 1.2], [0, -157, 1.25], [7.5, -155, 1.2],
   [-21, -142, 1.3], [21, -142, 1.3], [-28, -150, 1.4], [28, -150, 1.4], [-36, -141, 1.35], [36, -141, 1.35], [-45, -152, 1.4], [45, -152, 1.4]]
    .forEach(([x, z, s]) => g.add(pineTree(x, z, s)));

  houseNode = buildHouse(0, HOUSE_Z);
  g.add(houseNode);

  scene.add(g);
  return g;
}

/* ── three ways to the house (extra mode's last stage) ───── */
const ways = [];
const wayHits = [];
const WAY_COLORS = ['#1fb9ee', '#f2a91b', '#9a63f5'];

/* back to the untouched gate: shut silk, no light, no picks */
function resetWay(w){
  w.phase = 'idle';
  w.pickers.length = 0;
  w.curtain.scale.set(1, 1, 1);
  w.curtain.position.y = 2.05;
  w.curtain.material.color.set(w.color);
  w.curtain.material.opacity = 0.74;
  w.badge.visible = true;
  w.badge.scale.setScalar(1.35);
  w.badge.material.map = iconTexture('?', w.color);
  w.badge.material.needsUpdate = true;
  w.column.visible = false;
  w.column.material.color.set(w.color);
  w.column.material.opacity = 0;
  w.trail.visible = false;
  w.trail.scale.z = 0.01;
  w.trail.material.opacity = 0;
  w.trail.material.color.set(w.color);
  w.glow.material.color.set(w.color);
  w.glow.material.opacity = 0.22;
  w.glow.scale.set(5.4, 5.4, 1);
  w.lanterns.forEach((l) => l.material.color.set(w.color));
  w.ring.material.color.set('#ffd75e');
  w.ring.material.opacity = 0.4;
  if (w.slabs) w.slabs.forEach((sl) => {
    const f = falling.findIndex((q) => q.group === sl.group);
    if (f >= 0) falling.splice(f, 1);
    sl.group.visible = true;
    sl.group.position.set(0, 0, sl.z);
    sl.group.rotation.set(0, 0, 0);
  });
  if (w.mist){
    w.mist.visible = true;
    w.mist.scale.setScalar(1);
    w.mist.position.x = 0;
    w.mist.children.forEach((c) => { c.material.opacity = 0.96; });
  }
}

function buildWays(){
  WAYS_X.forEach((x, i) => {
    const hue = WAY_COLORS[i];
    const g = new THREE.Group();
    g.position.set(x, 0, WAYS_Z);
    g.visible = false;

    /* two stone steps, so each gate sits on the grass and not on the sky */
    [[2.8, 0.18, 1.6, 0.09], [2.4, 0.18, 1.4, 0.23]].forEach(([w, h, d, y]) => {
      const s = slab(w, h, d, 0.12, '#cfc7b6', { rough: 0.98 });
      s.position.y = y;
      s.receiveShadow = true;
      g.add(s);
    });

    /* three different paths across the sky: wooden planks on ropes, mossy
       stepping stones, and glowing crystal tiles — each carries its gate's colour */
    const slabs = [];
    const style = i;
    const stone = mat('#e6dcc6', { rough: 0.92 });
    const inlay = mat(hue, { rough: 0.5, emissive: hue, emissiveIntensity: 0.18 });
    const wood = mat('#b9814a', { rough: 0.8 }), woodDark = mat('#7c5130', { rough: 0.85 }), rope = mat('#e8d6a8', { rough: 0.9 });
    const moss = mat('#76c043', { rough: 0.95 }), rock = mat('#a7a091', { rough: 1 });
    const glass = new THREE.MeshStandardMaterial({ color: hue, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.82, emissive: new THREE.Color(hue), emissiveIntensity: 0.55 });
    const glassEdge = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 });
    for (let k = 0; k < PATH_SLABS; k++){
      const sg = new THREE.Group();
      const z0 = -(SLAB_START + k * SLAB_PITCH);
      sg.position.set(0, 0, z0);
      if (style === 0){
        /* a plank bridge: three boards, posts on both sides, rope rails to the next post */
        [-0.62, 0, 0.62].forEach((dz, b) => {
          const pl = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.2, 0.56), b === 1 ? wood : woodDark);
          pl.position.set(rand(-0.05, 0.05), -0.1, dz);
          pl.rotation.y = rand(-0.03, 0.03);
          pl.castShadow = true; pl.receiveShadow = true;
          sg.add(pl);
        });
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 1.8), inlay);
        band.position.y = 0.02;
        sg.add(band);
        [-1.3, 1.3].forEach((dx) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.1, 6), woodDark);
          post.position.set(dx, 0.45, 0);
          sg.add(post);
          const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, SLAB_PITCH, 5), rope);
          r.rotation.x = Math.PI / 2;
          r.position.set(dx, 0.9, -SLAB_PITCH / 2);
          sg.add(r);
          const knot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: hue }));
          knot.position.set(dx, 1.02, 0);
          sg.add(knot);
        });
      } else if (style === 1){
        /* round stepping stones with a mossy top, floating on little rock roots */
        const st = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 0.95, 0.5, 18), rock);
        st.position.y = -0.27;
        st.castShadow = true; st.receiveShadow = true;
        sg.add(st);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.08, 0.08, 18), moss);
        top.position.y = 0.0;
        top.receiveShadow = true;
        sg.add(top);
        const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 16), inlay);
        dot.position.y = 0.05;
        sg.add(dot);
        const root = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.7, 7), rock);
        root.rotation.x = Math.PI;
        root.position.y = -1.35;
        sg.add(root);
        if (k % 2 === 0){
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat(['#ff7aa8', '#ffd75e', '#ffffff'][k % 3], { rough: 0.6 }));
          fl.position.set(0.7, 0.12, 0.35);
          sg.add(fl);
        }
      } else {
        /* hexagon crystal tiles that glow, with a floating shard under each */
        const hex = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.28, 6), glass);
        hex.position.y = -0.14;
        hex.rotation.y = Math.PI / 6;
        hex.castShadow = true;
        sg.add(hex);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.04, 6, 6), glassEdge);
        rim.rotation.x = Math.PI / 2;
        rim.rotation.z = Math.PI / 6;
        rim.position.y = 0.02;
        sg.add(rim);
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), glass);
        shard.position.y = -1.1;
        shard.scale.y = 1.7;
        sg.add(shard);
      }
      g.add(sg);
      slabs.push({ group: sg, z: z0 });
    }

    /* a fluffy mystery cloud where the path meets the house field: the house
       could be hiding behind any of the three */
    const mist = new THREE.Group();
    mist.position.set(0, 2.4, HOUSE_Z - WAYS_Z + 0.5);
    [[0, 0, 0, 7.2], [-2.2, -0.7, 0.6, 5], [2.3, -0.5, 0.4, 5.4], [0.4, 1.6, -0.4, 5.2], [-1.2, 1.1, 1.2, 4], [1.6, 1.0, 1.1, 4.2]]
      .forEach(([dx, dy, dz, sc]) => {
        const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: BLOB_TEX, color: '#ffffff', transparent: true, opacity: 0.96, depthWrite: false }));
        c.position.set(dx, dy, dz);
        c.scale.set(sc, sc * 0.8, 1);
        c.userData.base = c.scale.x;
        mist.add(c);
      });
    const mistBadge = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture('?', hue), transparent: true, depthWrite: false }));
    mistBadge.scale.set(1.6, 1.6, 1);
    mistBadge.position.set(0, 0.4, 2.2);
    mist.add(mistBadge);
    g.add(mist);

    const pathLen = SLAB_START + (PATH_SLABS - 1) * SLAB_PITCH + 1.0;
    const trailGeo = new THREE.BoxGeometry(1.4, 0.05, pathLen);
    trailGeo.translate(0, 0, -pathLen / 2);
    const trail = new THREE.Mesh(
      trailGeo,
      new THREE.MeshBasicMaterial({ color: hue, transparent: true, opacity: 0, depthWrite: false })
    );
    trail.position.set(0, 0.08, -0.6);
    trail.scale.z = 0.01;
    g.add(trail);

    [-1.2, 1.2].forEach((dx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 4.3, 14), mat('#8a6a45', { rough: 0.95 }));
      post.position.set(dx, 2.15, 0);
      post.castShadow = true;
      g.add(post);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 10), mat('#a67c4f', { rough: 0.9 }));
      cap.position.set(dx, 4.35, 0);
      cap.castShadow = true;
      g.add(cap);
    });

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.52, 0.8), mat('#a67c4f', { rough: 0.92 }));
    lintel.position.set(0, 4.4, 0);
    lintel.castShadow = true;
    g.add(lintel);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.24, 1.35), mat('#6f5034', { rough: 0.9 }));
    roof.position.set(0, 4.78, 0);
    roof.castShadow = true;
    g.add(roof);

    /* coloured silk between the posts, with a soft glow behind it */
    const curtain = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 4.0),
      new THREE.MeshBasicMaterial({ color: hue, transparent: true, opacity: 0.74, side: THREE.DoubleSide, depthWrite: false })
    );
    curtain.position.set(0, 2.05, 0);
    g.add(curtain);

    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: BLOB_TEX, color: hue, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    glow.scale.set(5.4, 5.4, 1);
    glow.position.set(0, 2.2, -0.4);
    g.add(glow);

    /* two lanterns under the roof */
    const lanterns = [];
    [-1.26, 1.26].forEach((dx) => {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), new THREE.MeshBasicMaterial({ color: hue }));
      l.position.set(dx, 3.98, 0.45);
      g.add(l);
      lanterns.push(l);
    });

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 1.8, 40),
      new THREE.MeshBasicMaterial({ color: '#ffd75e', transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.2;
    g.add(ring);

    /* a tall shaft of light: it shows while a way is taken and when it opens */
    const column = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 1.15, 24, 22, 1, true),
      new THREE.MeshBasicMaterial({
        color: hue, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
      })
    );
    column.position.set(0, 12, 0);
    column.visible = false;
    g.add(column);

    const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture('?', hue), transparent: true, depthWrite: false }));
    badge.scale.set(1.35, 1.35, 1);
    badge.position.set(0, 5.45, 0);
    g.add(badge);

    scene.add(g);
    /* only the gate answers a tap — never the light shaft or the walk */
    g.traverse((o) => {
      if (o.isMesh && o !== trail && o !== column && !o.isSprite){ o.userData.way = i; wayHits.push(o); }
    });
    ways.push({ index: i, group: g, curtain, ring, badge, glow, lanterns, column, trail, slabs, mist, color: hue, phase: 'idle', pickers: [] });
  });
}

/* trees, bushes and flower beds, so the last stage is a real place */
let waysLawn = null;
function buildWaysLawn(){
  const g = new THREE.Group();
  g.visible = false;

  [[-9, -112.5, 1.0], [9, -112.5, 1.0], [-10.5, -117, 0.9], [10.5, -117, 0.9]].forEach(([x, z, sc]) => g.add(bush(x, z, sc)));

  const petalGeo = new THREE.SphereGeometry(0.12, 8, 6);
  [[-2.7, WAYS_Z + 0.6], [2.7, WAYS_Z + 0.6], [-8.2, WAYS_Z + 0.9], [8.2, WAYS_Z + 0.9]].forEach(([cx, cz]) => {
    for (let k = 0; k < 9; k++){
      const a = (k / 9) * Math.PI * 2;
      const r = 0.45 + (k % 2) * 0.3;
      const m = new THREE.Mesh(petalGeo, mat(['#ff7aa8', '#ffd75e', '#8fe3ff', '#ffffff'][k % 4], { rough: 0.6 }));
      m.position.set(cx + Math.cos(a) * r, 0.16, cz + Math.sin(a) * r);
      g.add(m);
    }
  });

  /* soft clouds down in the gap under the three paths */
  [[-12, -8, -126, 14], [10, -10, -130, 16], [-2, -12, -124, 17], [15, -6.5, -133, 10], [-16, -7, -132, 10], [3, -6, -134, 9]]
    .forEach(([x, y, z, sc]) => {
      const c = new THREE.Sprite(new THREE.SpriteMaterial({
        map: BLOB_TEX, color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false
      }));
      c.position.set(x, y, z);
      c.scale.set(sc, sc * 0.58, 1);
      g.add(c);
    });

  scene.add(g);
  waysLawn = g;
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

function makePlayer(hero, order, name){
  const rig = createHeroRig(hero.key, 1.6);
  scene.add(rig.root);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.1),
    new THREE.MeshBasicMaterial({ map: BLOB_TEX, transparent: true, opacity: 0.34, depthWrite: false, color: new THREE.Color(hero.tint) })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  scene.add(shadow);

  const tag = makeTag(name || hero.name, hero.tint);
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
    name: name || hero.name,
    tint: hero.tint,
    rig,
    shadow,
    tag,
    marker,
    step: 0,
    lane: 1,
    safeLane: 1,
    across: false,
    alive: true,
    rank: 0,
    cratePick: null,
    wayPick: null,
    deck: null,
    powers: [],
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
  mode: 'extra',
  difficulty: 'normal',
  count: 3,
  lanes: 3,
  phase: 'home',
  players: [],
  turn: 0,
  busy: false,
  activeCol: null,
  camMode: 'home',
  follow: null,
  paintedFor: null,
  hint: null,
  planeCrate: 0,
  crateRound: 0,
  finale: false,
  chooser: null,
  pickDone: null,
  arrivals: [],
  crossOrder: [],
  finders: [],
  houseCast: null,
  visibleCrates: [],
  names: [],
  houseWay: 0,
  lastHouseWay: -1,
  houseBag: [],
  waysHouse: null,
  waysPicker: null,
  planeFinder: null,
  cutscene: false,
  cratesOpen: false,
  crateDrop: false,
  picking: null,
  pickFocus: null
};

const activePlayer = () => state.players[state.turn] || null;

/* ── UI ──────────────────────────────────────────────────── */
const bannerEl = $('#banner');
const promptEl = $('#prompt');
const targetsEl = $('#targets');
const hudEl = $('#hud');
let bannerTimer = 0;
let warnTimer = 0;

function show(id){ document.getElementById(id).classList.add('on'); }
function hide(id){ document.getElementById(id).classList.remove('on'); }

function banner(text, kind, hold){
  bannerEl.textContent = text;
  bannerEl.className = 'banner show ' + (kind || 'info');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => bannerEl.classList.remove('show'), beat(hold || 1900));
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
    if (state.phase === 'bridge') setPrompt('Tap the glowing tile');
    if (state.phase === 'search') setPrompt('Tap a mystery crate');
  }, beat(1300));
}

/* the big card in the middle of the screen for a power */
let fxTimer = 0;
function powerCard(def, kicker){
  const el = $('#powerfx');
  if (!el) return;
  el.innerHTML = `<div class="fxcard" style="--fx:${def.color}">`
    + `<span class="fxicon">${def.icon}</span>`
    + `<b>${def.label}</b>`
    + `<span class="fxnote">${kicker}</span>`
    + `<span class="fxtask">${def.blurb}</span></div>`;
  el.classList.add('on');
  clearTimeout(fxTimer);
  fxTimer = setTimeout(() => el.classList.remove('on'), beat(1800));
}

function powerCardOff(){
  clearTimeout(fxTimer);
  const el = $('#powerfx');
  if (el) el.classList.remove('on');
}

function setPhase(text){ $('#phase').textContent = text; }

/* the one chip in the top middle: the name of whoever has to play right now */
let turnShown = null;
function whoseTurn(){
  if (state.cutscene || state.phase === 'over' || state.phase === 'home') return null;
  if (state.phase === 'bridge') return activePlayer();
  if (state.phase === 'search') return state.chooser || (state.finale ? state.follow : null);
  if (state.phase === 'ways') return state.waysPicker;
  return null;
}
function updateTurnChip(){
  const p = whoseTurn();
  if (p === turnShown) return;
  turnShown = p;
  const chip = $('#turnChip');
  if (!p){ chip.classList.remove('on'); return; }
  $('#turnDot').style.background = p.tint;
  $('#turnName').textContent = p.name;
  chip.classList.remove('on');
  void chip.offsetWidth;
  chip.classList.add('on');
}

function renderCards(){
  $('#players').innerHTML = state.players.map((p, i) => {
    const on = state.turn === i && state.phase !== 'home' && state.phase !== 'over';
    const tag = p.across ? '<span class="tag">SAFE</span>' : '';
    const pw = p.powers.length ? `<span class="pwcount">⟲${p.powers.length}</span>` : '';
    const walked = `<span class="steps${on ? '' : ' dim'}">${p.step}/${COLS}</span>`;
    return `<div class="pcard${on ? ' turn' : ''}" data-pid="${p.id}">`
      + `<span class="dot" style="background:${p.tint}"></span><b>${escapeHtml(p.name)}</b>`
      + `${p.rank ? `<span class="rank">#${p.rank}</span>` : ''}${pw}${walked}${tag}</div>`;
  }).join('');
}

function renderPowers(){
  const box = $('#powers');
  const p = activePlayer();
  if (!p || !state.players.length){ box.innerHTML = ''; return; }
  if (!p.powers.length){
    box.innerHTML = '';
    return;
  }
  const usable = p.alive && !state.busy && !state.picking && state.phase === 'bridge';
  box.innerHTML = p.powers.map((type, i) => {
    const def = POWER[type];
    return `<button class="pw" data-i="${i}" style="--pw:${def.color}" ${usable ? '' : 'disabled'}>`
      + `<span>${def.icon}</span>${def.label}</button>`;
  }).join('');
  box.querySelectorAll('button').forEach((b) => {
    b.onclick = () => tryUsePower(Number(b.dataset.i));
  });
}

function flashCard(p){
  const el = document.querySelector(`.pcard[data-pid="${p.id}"]`);
  if (!el) return;
  el.classList.remove('flash');
  void el.offsetWidth;
  el.classList.add('flash');
}

function setMarker(p){
  state.players.forEach((q) => { if (q.marker) q.marker.visible = q === p; });
}

/* rivals stay out on the bridge, so everyone can see where the others stand */
function parkRivals(){
  const active = activePlayer();
  const n = state.players.length;
  state.players.forEach((p) => {
    if (p === active) return;
    p.rig.root.visible = true;
    p.shadow.visible = true;
    p.tag.visible = true;
    p.marker.visible = false;
    p.moving = false;
    p.rig.root.rotation.set(0, 0, 0);
    setHeroMode(p.rig, 'idle');
    if (p.across){
      p.rig.root.position.copy(shoreSpot(p));
      p.yaw = Math.PI;
    } else if (p.step > 0){
      p.rig.root.position.copy(deckSpot(p));
      p.yaw = Math.PI;
    } else {
      p.rig.root.position.copy(waitSpot(p.order, n));
      p.yaw = Math.PI;   /* the crew stands with their backs to us, looking at the bridge */
    }
    p.target.copy(p.rig.root.position);
  });
}

/* ── camera ──────────────────────────────────────────────── */
const camGoal = new THREE.Vector3();
const lookGoal = new THREE.Vector3();
const lookCur = new THREE.Vector3(0, 1, -20);
const camLook = new THREE.Vector3();
const camOffset = new THREE.Vector3();

function updateCamera(dt, elapsed){
  if (state.camMode === 'still') return;

  const aspect = camera.aspect;
  const fit = clamp(0.95 / Math.max(0.55, aspect), 1, 1.22);
  const p = state.follow ? state.follow.rig.root.position : null;

  if (state.camMode === 'pick' && state.pickFocus){
    /* pull back far enough that every character you can push is on screen */
    const c = state.pickFocus.center;
    const span = state.pickFocus.span;
    const away = clamp(span * 1.1 + 11, 15, 52);
    camLook.set(c.x * 0.55, 0.9, c.z + span * 0.26);
    camOffset.set(0, away * 0.74, away * 0.95);
  } else if (state.camMode === 'ways'){
    if (state.waysHouse != null){
      /* the last look: the winning way, its lit path and the house */
      const hx = WAYS_X[state.waysHouse] || 0;
      /* high enough to see the house over the roof of its gate */
      camLook.set(hx * 0.6, 2.4, HOUSE_Z + 6);
      camOffset.set(hx * 0.16, 8.8, 15.5);
    } else {
      /* frame all three gates on any screen shape, narrow phones included */
      const halfSpan = 7.5;
      const vFov = (camera.fov * Math.PI) / 180;
      const need = clamp(halfSpan / (Math.tan(vFov / 2) * aspect), 15, 40) / fit;
      camLook.set(0, 2.1, WAYS_Z - 2.6);
      camOffset.set(0, need * 0.78, need * 0.94);
    }
  } else if (state.camMode === 'race'){
    /* high behind the gates: the three paths, the gap and the house field */
    const vFov = (camera.fov * Math.PI) / 180;
    const need = clamp(9.5 / (Math.tan(vFov / 2) * aspect), 13, 34) / fit;
    camLook.set(0, -0.5, (WAYS_Z + BACK_FRONT) / 2 - 1.5);
    camOffset.set(0, need * 1.3, need * 0.78);
  } else if (state.camMode === 'runway' && state.runWay){
    /* the camera runs beside one path: just its runners, the path ahead and the drop */
    const w = state.runWay;
    const wx = w.group.position.x;
    const one = state.runOne && state.runOne.rig.root.visible ? [state.runOne] : null;
    const live = one || w.pickers.filter((q) => q.rig.root.visible);
    let z = WAYS_Z + 2, y = 0;
    if (live.length){
      z = Math.min(...live.map((q) => q.rig.root.position.z));
      y = Math.min(...live.map((q) => q.rig.root.position.y));
    }
    const side = state.runSide || (w.index === 0 ? -1 : 1);
    const rx = one ? one[0].rig.root.position.x : wx;
    camLook.set(rx, Math.max(-5, y * 0.75) + 0.9, z - 4.5);
    camOffset.set(one ? side * 2.2 : side * 5.0 + wx * 0.15, one ? 7.2 : 6.6, one ? 7.0 : 8.6);
  } else if (state.camMode === 'fight' && state.fight){
    /* from the side of the ring, so the edge and the drop are in view */
    const f = state.fight;
    const ps = [f.a, f.v].filter((q) => q && q.rig.root.visible).map((q) => q.rig.root.position);
    const c = ps.length ? ps.reduce((m, q) => m.add(q), new THREE.Vector3()).multiplyScalar(1 / ps.length) : f.center.clone();
    camLook.set(c.x * 0.6, Math.max(-4, Math.min(1, c.y)) + 0.9, c.z);
    camOffset.set(8.4, 5.4, 7.6);
  } else if (state.camMode === 'shuffle'){
    camLook.set(0, 1.1, WAYS_Z + 4.6);
    camOffset.set(0, 5.6, 11.5);
  } else if (state.camMode === 'home' || !p){
    const a = elapsed * 0.13;
    camLook.set(0, 3.0, -30);
    camOffset.set(Math.sin(a) * 15 + 10, 8.5 + Math.sin(a * 0.8) * 1.4, Math.cos(a) * 15 + 17);
  } else if (state.camMode === 'bridge'){
    /* far enough back that the hero, the row ahead and the next two rows are
       all in frame — the runner used to sit below the bottom edge */
    /* phones held upright look down more steeply, so the bridge still fills the height */
    /* the same framing, carried along with the player as they cross: the camera
       slides forward row by row and leans toward the player's lane */
    /* the original angle, scaled up with the bigger boards so they read the same size */
    const K = LANE_STEP / 3.04;
    camLook.set(p.x * 0.5, 0.9, p.z - 3.1 * K);
    camOffset.set(0, 8.5 * K, 12.5 * K);
  } else if (state.camMode === 'boxes'){
    /* close on the chests, so the gold trim and the gem read on a big panel */
    camLook.set(0, 0.9, CRATE_Z - 1.2);
    camOffset.set(0, 7.2, 12.2);
  } else if (state.camMode === 'park'){
    /* the plane on its pad, with the player climbing in */
    camLook.set(PARK.x * 0.7, 1.1, PARK.z + 4.2);
    camOffset.set(-2.6, 6.2, 11.5);
  } else if (state.camMode === 'search'){
    camLook.set(p.x * 0.4, 1.0, p.z - 3.6);
    camOffset.set(0, 8.2, 13.4);
  } else if (state.camMode === 'result'){
    camLook.set(p.x, p.y + 1.35, p.z - 1.2);
    camOffset.set(0, 1.3, 6.2);
  } else {
    camLook.set(p.x, p.y + 0.6, p.z - 5.5);
    camOffset.set(0, 4.6, 13.5);
  }

  lookGoal.copy(camLook);
  camGoal.copy(camLook).addScaledVector(camOffset, fit);

  const k = 1 - Math.pow(0.0008, dt);
  /* the bridge view is a long lens: the bridge fills the screen top to bottom */
  const wantFov = aspect < 1 ? 66 : 55;
  if (Math.abs(camera.fov - wantFov) > 0.01){
    camera.fov += (wantFov - camera.fov) * k;
    camera.updateProjectionMatrix();
  }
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
  const from = p.rig.root.position.clone();
  const t0 = performance.now();
  while (true){
    const t = Math.min(1, (performance.now() - t0) / beat(dur));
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
  p.target.copy(dest);
  p.moving = false;
}

async function beamIn(p){
  const root = p.rig.root;
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 6.5, 22, 1, true),
    new THREE.MeshBasicMaterial({ color: '#a9e6ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.position.set(root.position.x, 3.1, root.position.z);
  scene.add(ring);
  const t0 = performance.now();
  while (true){
    const k = Math.min(1, (performance.now() - t0) / beat(400));
    const e = easeOut(k);
    root.scale.setScalar(0.3 + 0.7 * e);
    ring.material.opacity = 0.55 * (1 - k);
    ring.scale.set(1, 1 - k * 0.55, 1);
    await frame();
    if (k >= 1) break;
  }
  root.scale.setScalar(1);
  scene.remove(ring);
  ring.geometry.dispose();
  ring.material.dispose();
  sparkleBurst(root.position.x, 0.4, root.position.z, '#cdefff', 10);
}


/* ── little effects: sparks, rings, smoke ────────────────── */
const sparkGeo = new THREE.OctahedronGeometry(1, 0);
const sparks = [];
function sparkleBurst(x, y, z, color, count = 12, spread = 1.3){
  for (let i = 0; i < count; i++){
    const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, depthWrite: false }));
    m.position.set(x + rand(-0.55, 0.55), y + rand(0, 0.7), z + rand(-0.55, 0.55));
    m.scale.setScalar(rand(0.06, 0.15));
    scene.add(m);
    sparks.push({
      m,
      vx: rand(-spread, spread),
      vy: rand(1.4, 3.4),
      vz: rand(-spread, spread),
      spin: rand(-6, 6),
      t: 0,
      life: rand(0.5, 0.95)
    });
  }
}

const rings = [];
function ringPulse(pos, color){
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 0.88, 36),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(pos.x, 0.14, pos.z);
  scene.add(m);
  rings.push({ m, t: 0 });
}

/* a tornado of the power's own colour, wrapped around whoever stepped on it */
const twisters = [];
function tornadoBurst(x, z, color){
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const blades = [];
  for (let i = 0; i < 3; i++){
    const m = new THREE.Mesh(
      new THREE.ConeGeometry(0.52 + i * 0.26, 2.5 + i * 0.75, 22, 1, true),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4 - i * 0.08, side: THREE.DoubleSide, depthWrite: false })
    );
    m.position.y = 1.3 + i * 0.5;
    m.userData.o = 0.4 - i * 0.08;
    group.add(m);
    blades.push(m);
  }

  const bits = [];
  for (let i = 0; i < 24; i++){
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(rand(0.07, 0.13), 8, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, depthWrite: false })
    );
    const a = (i / 24) * Math.PI * 2;
    const r = rand(0.65, 1.55);
    b.position.set(Math.cos(a) * r, rand(0.05, 0.5), Math.sin(a) * r);
    group.add(b);
    bits.push({ m: b, a, r, spin: rand(2.4, 4.8), rise: rand(0.5, 1.0), y0: rand(0, 0.4) });
  }

  scene.add(group);
  twisters.push({ group, blades, bits, t: 0, life: 1.5 });
}

const puffs = [];
function makePuff(x, y, z, scale = 1){
  const g = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false });
  for (let i = 0; i < 6; i++){
    const s = new THREE.Mesh(new THREE.SphereGeometry(rand(0.35, 0.7) * scale, 10, 8), cloudMat.clone());
    s.position.set(rand(-0.7, 0.7) * scale, rand(-0.3, 0.3) * scale, rand(-0.7, 0.7) * scale);
    g.add(s);
  }
  g.position.set(x, y, z);
  scene.add(g);
  puffs.push({ group: g, t: 0 });
}

/* ── crates, plane and Earth ─────────────────────────────── */
const crates = [];
const crateHits = [];

/* a soft round glow that sits behind each mystery chest */
function haloTexture(){
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,.9)');
  g.addColorStop(0.42, 'rgba(255,226,150,.36)');
  g.addColorStop(1, 'rgba(255,226,150,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const HALO_TEX = haloTexture();

function buildCrates(){
  /* five premium chests; every rank sees its own slice of the pool */
  const gold = () => mat('#ffd766', { rough: 0.34, metal: 0.22, emissive: '#a5761a', emissiveIntensity: 0.55 });

  for (let i = 0; i < CRATE_POOL; i++) {
    const g = new THREE.Group();
    g.position.set((i - (CRATE_POOL - 1) / 2) * 3.4, 0.85, CRATE_Z);
    g.visible = false;

    /* plinth and body */
    const plinth = slab(2.02, 0.22, 1.92, 0.18, '#a5702f', { rough: 0.9 });
    plinth.position.y = -0.68;
    g.add(plinth);

    const body = slab(1.84, 1.12, 1.76, 0.28, '#c98a41', { rough: 0.8 });
    body.position.y = -0.04;
    g.add(body);

    /* a gold band right round the chest, plus corner brackets */
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.17, 1.82), gold());
    band.position.y = -0.18;
    g.add(band);

    [-0.6, 0.6].forEach((x) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.17, 1.16, 1.8), gold());
      strap.position.set(x, -0.04, 0);
      g.add(strap);
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), gold());
      stud.position.set(x, 0.48, 0.9);
      g.add(stud);
    });
    [-0.9, 0.9].forEach((x) => [-0.86, 0.86].forEach((z) => {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.14, 0.14), gold());
      bracket.position.set(x, -0.04, z);
      g.add(bracket);
    }));

    /* the lid sits on the far hinge, so it swings up and away from the camera */
    const hinge = new THREE.Group();
    hinge.position.set(0, 0.52, -0.88);
    const lid = slab(1.94, 0.42, 1.82, 0.2, '#e8b268', { rough: 0.72 });
    lid.position.set(0, 0.15, 0.88);
    hinge.add(lid);
    const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.12, 0.18), gold());
    lidTrim.position.set(0, 0.33, 1.76);
    hinge.add(lidTrim);
    [-0.6, 0.6].forEach((x) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 1.84), gold());
      strap.position.set(x, 0.15, 0.88);
      hinge.add(strap);
    });
    g.add(hinge);

    /* the gem lock holds the warm light, on the face the player sees */
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.1), gold());
    plate.position.set(0, 0.3, 0.9);
    g.add(plate);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.3, 0),
      new THREE.MeshStandardMaterial({ color: '#fff4d0', roughness: 0.18, metalness: 0.2, emissive: '#ffcb3d', emissiveIntensity: 1.5 })
    );
    gem.scale.set(1, 1.3, 0.62);
    gem.position.set(0, 0.3, 1.0);
    g.add(gem);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO_TEX, color: '#ffe7a6', transparent: true, opacity: 0.55, depthWrite: false }));
    halo.scale.set(4.4, 4.4, 1);
    halo.position.y = 0.15;
    g.add(halo);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.28, 1.52, 36),
      new THREE.MeshBasicMaterial({ color: '#ffd75e', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.78;
    g.add(ring);

    const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture('?', '#ff9d2e'), transparent: true, depthWrite: false }));
    badge.scale.set(0.95, 0.95, 1);
    badge.position.set(0, 1.62, 0);
    g.add(badge);

    scene.add(g);
    g.traverse((o) => { if (o.isMesh){ o.userData.crate = i; crateHits.push(o); } });
    crates.push({ index: i, group: g, ring, badge, halo, hinge, gem, opened: false, wrong: false });
  }
}

function buildPlanePad(){
  /* a short runway down the middle of the field, pointing at the house island */
  const z0 = -40.6, z1 = FAR_FRONT - FAR_DEPTH + 0.3;
  const len = z0 - z1, cz = (z0 + z1) / 2;
  const strip = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.12, len), mat('#4b535c', { rough: 0.95 }));
  strip.position.set(0, 0.06, cz);
  strip.receiveShadow = true;
  scene.add(strip);
  const white = new THREE.MeshBasicMaterial({ color: '#f4f1e8' });
  const yellow = new THREE.MeshBasicMaterial({ color: '#ffcf3d' });
  for (let z = z0 - 2.4; z > z1 + 0.8; z -= 2.2){
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 1.2), white);
    dash.position.set(0, 0.13, z);
    scene.add(dash);
  }
  [-3.0, 3.0].forEach((x) => {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, len - 0.2), yellow);
    edge.position.set(x, 0.13, cz);
    scene.add(edge);
    for (let z = z0 - 0.5; z > z1; z -= 2.6){
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: '#7fd4ff' }));
      light.position.set(x * 1.12, 0.2, z);
      scene.add(light);
    }
  });
  /* threshold stripes at the near end */
  for (let i = 0; i < 6; i++){
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 1.4), white);
    st.position.set(-2.2 + i * 0.88, 0.13, z0 - 0.9);
    scene.add(st);
  }

  /* windsock beside the runway */
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.4, 8), mat('#d8d2c4', { rough: 0.9 }));
  post.position.set(6.4, 1.7, -44);
  scene.add(post);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.7, 10, 1, true), mat('#ff7a45', { rough: 0.8 }));
  sock.rotation.z = Math.PI / 2;
  sock.position.set(7.4, 3.2, -44);
  scene.add(sock);
}

function buildPlane(){
  const g = new THREE.Group();
  g.position.set(0, 0.62, -41.5);
  g.visible = false;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.72, 5.6, 16), mat('#f6f2e8', { rough: 0.5, metal: 0.1 }));
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  g.add(body);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.5, 16), mat('#e8553f', { rough: 0.45 }));
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -3.3;
  nose.castShadow = true;
  g.add(nose);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.1, 16), mat('#f6f2e8', { rough: 0.5 }));
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.z = 3.2;
  g.add(tailCone);

  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 1.1, 16), mat('#e8553f', { rough: 0.5 }));
  stripe.rotation.x = Math.PI / 2;
  stripe.position.z = -0.4;
  g.add(stripe);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.22, 1.9), mat('#f6f2e8', { rough: 0.55 }));
  wing.position.set(0, 0.34, 0.15);
  wing.castShadow = true;
  g.add(wing);

  [-1, 1].forEach((side) => {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 1.5), mat('#e8553f', { rough: 0.55 }));
    tip.position.set(side * 4.7, 0.36, 0.35);
    g.add(tip);
  });

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.7, 1.5), mat('#e8553f', { rough: 0.55 }));
  fin.position.set(0, 1.15, 2.5);
  fin.castShadow = true;
  g.add(fin);

  const stabiliser = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.95), mat('#f6f2e8', { rough: 0.55 }));
  stabiliser.position.set(0, 0.62, 2.7);
  g.add(stabiliser);

  const cockpit = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#2b4c6f', roughness: 0.15, metalness: 0.4, emissive: new THREE.Color('#1d3550'), emissiveIntensity: 0.3 })
  );
  /* a windscreen at the front and an open cabin behind it, so the riders show */
  cockpit.scale.set(0.95, 0.7, 0.55);
  cockpit.position.set(0, 0.7, -2.25);
  g.add(cockpit);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.1, 3.6), mat('#3a4a5c', { rough: 0.8 }));
  cabin.position.set(0, 0.72, -0.05);
  g.add(cabin);
  const rimMat = mat('#e8553f', { rough: 0.5 });
  [-0.72, 0.72].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 3.7), rimMat);
    rail.position.set(x, 0.82, -0.05);
    g.add(rail);
  });

  const propGroup = new THREE.Group();
  propGroup.position.z = -4.15;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 10), mat('#4a4f55', { rough: 0.5, metal: 0.5 }));
  hub.rotation.x = Math.PI / 2;
  propGroup.add(hub);
  [0, 1].forEach((i) => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.09), mat('#3b4046', { rough: 0.6 }));
    blade.rotation.z = (i * Math.PI) / 2;
    propGroup.add(blade);
  });
  g.add(propGroup);

  [[-1.7, -0.9], [1.7, -0.9], [0, 2.2]].forEach(([x, z]) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 8), mat('#8a9098', { rough: 0.6 }));
    strut.position.set(x, -0.62, z);
    g.add(strut);
    const wheel = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), mat('#2e3136', { rough: 0.85 }));
    wheel.scale.set(1, 0.85, 1);
    wheel.position.set(x, -0.92, z);
    g.add(wheel);
  });

  const planeShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 9),
    new THREE.MeshBasicMaterial({ map: BLOB_TEX, transparent: true, opacity: 0.3, depthWrite: false, color: '#24405a' })
  );
  planeShadow.rotation.x = -Math.PI / 2;
  planeShadow.position.y = -0.55;
  g.add(planeShadow);

  scene.add(g);
  return { group: g, prop: propGroup };
}

/* six seats in the open cabin, two by two, front row first */
const SEATS = [[-0.36, -1.35], [0.36, -1.35], [-0.36, -0.1], [0.36, -0.1], [-0.36, 1.15], [0.36, 1.15]]
  .map(([x, z]) => new THREE.Vector3(x, 0.3, z));
const RIDER_SCALE = 0.56;
/* heroes look down +z; riders turn round to look over the nose (-z in the plane) */
const FACE_NOSE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
function seatWorld(i){
  plane.group.updateMatrixWorld(true);
  return plane.group.localToWorld(SEATS[clamp(i, 0, SEATS.length - 1)].clone());
}
/* a rider moves with the plane: kept in its seat every frame by tick() */
function seat(p, i){
  p.seat = i;
  p.moving = false;
  p.spin = false;
  p.rig.root.visible = true;
  p.rig.root.scale.setScalar(RIDER_SCALE);
  p.marker.visible = false;
  setHeroMode(p.rig, 'idle');
}
function unseat(p){
  if (p.seat == null) return;
  const at = seatWorld(p.seat);
  p.seat = null;
  p.rig.root.scale.setScalar(1);
  p.rig.root.rotation.set(0, 0, 0);
  p.rig.root.position.copy(at);
  p.target.copy(at);
}

function buildEarth(){
  const g = new THREE.Group();
  g.position.copy(EARTH_POS);
  g.visible = false;

  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_R, 64, 44),
    new THREE.MeshStandardMaterial({
      map: EARTH_TEX, roughness: 0.9, metalness: 0.02,
      emissive: new THREE.Color('#0d2c52'), emissiveIntensity: 0.35
    })
  );
  globe.receiveShadow = false;
  globe.rotation.set(0.32, 2.1, 0);
  g.add(globe);

  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_R * 1.06, 48, 32),
    new THREE.MeshBasicMaterial({ color: '#8fd7ff', transparent: true, opacity: 0.16, side: THREE.BackSide, depthWrite: false })
  );
  g.add(glow);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(EARTH_R * 1.02, EARTH_R * 1.18, 64),
    new THREE.MeshBasicMaterial({ color: '#9fe4ff', transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
  );
  halo.rotation.x = -Math.PI / 2;
  g.add(halo);

  /* a couple of cloud sprites floating over the globe */
  for (let i = 0; i < 14; i++){
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: BLOB_TEX, color: '#ffffff', transparent: true, opacity: rand(0.35, 0.65), depthWrite: false
    }));
    const dir = new THREE.Vector3(rand(-1, 1), rand(-0.2, 1), rand(-1, 1)).normalize();
    s.position.copy(dir.multiplyScalar(EARTH_R * 1.03));
    s.scale.set(rand(12, 26), rand(6, 13), 1);
    g.add(s);
  }

  scene.add(g);
  return { group: g, globe };
}

/* ── deck helpers ────────────────────────────────────────── */
function deckSpot(p){
  if (!p.deck || p.step <= 0) return new THREE.Vector3(0, 0, START_ROW_Z);
  const lane = p.safeLane;
  return new THREE.Vector3(LANE_X[lane], 0, COL_Z[p.step - 1]);
}

/* the holding lane of a row that is closest to where the player stands */
function nearestSafe(p, col){
  const options = p.deck.safe[col] || [];
  if (!options.length) return p.safeLane;
  return options.reduce((best, l) => (Math.abs(l - p.safeLane) < Math.abs(best - p.safeLane) ? l : best), options[0]);
}

function waitSpot(i, total){
  const k = i - (total - 1) / 2;
  return new THREE.Vector3(k * 1.9, 0, START_ROW_Z + 2.0);
}

/* the second point past the bridge, where everyone waits for the rest */
function shoreSpot(p){
  const n = state.players.length;
  return new THREE.Vector3((p.order - (n - 1) / 2) * 1.9, 0, CROSS_ROW_Z + 1.3);
}

/* ── turn flow ───────────────────────────────────────────── */
async function beginTurn(){
  const p = activePlayer();
  if (!p){ return; }
  state.busy = true;
  state.hint = null;
  renderPowers();
  clearPrompt();
  setMarker(p);
  parkRivals();
  renderCards();

  /* an across player has finished the bridge; the finale runs on ranks */
  if (p.across){
    endTurn();
    return;
  }

  state.phase = 'bridge';
  state.activeCol = p.step;
  state.follow = p;
  state.camMode = 'bridge';
  setPhase('BRIDGE · ' + p.name);

  if (state.paintedFor !== p){
    await dealBridge(p);
    state.paintedFor = p;
  } else {
    paintBridge(p);
  }

  const spot = deckSpot(p);
  p.rig.root.position.set(spot.x, 0, spot.z);
  p.target.copy(spot);
  p.rig.root.rotation.set(0, Math.PI, 0);
  p.rig.root.visible = true;
  p.shadow.visible = true;
  p.yaw = Math.PI;
  setHeroMode(p.rig, 'idle');
  snapCamera();
  await beamIn(p);

  state.busy = false;
  renderPowers();
  renderCards();
  setPrompt('Tap the glowing tile');
  banner(`${p.name}'s turn`, 'info', 1100);
}

function endTurn(){
  if (state.phase === 'over' || state.finale) return;
  state.busy = false;
  state.hint = null;
  state.activeCol = null;
  clearPrompt();
  renderPowers();

  const n = state.players.length;
  for (let k = 1; k <= n; k++){
    const idx = (state.turn + k) % n;
    const p = state.players[idx];
    if (!p.alive || p.across) continue;
    state.turn = idx;
    beginTurn();
    return;
  }
  /* every bridge is crossed: the ranked finale starts */
  startFinale();
}

async function attempt(tile){
  if (state.phase !== 'bridge' || state.busy) return;
  const p = activePlayer();
  if (!p || !p.alive || p.across) return;
  if (tile.fallen){ warn('That tile already fell'); return; }
  if (tile.col !== p.step){ warn('Tap the glowing row'); return; }

  state.busy = true;
  clearPrompt();
  renderPowers();

  p.lane = tile.lane;
  const dest = new THREE.Vector3(LANE_X[tile.lane], 0, COL_Z[tile.col]);
  setHeroMode(p.rig, 'run');
  await moveTo(p, dest, 540 + Math.abs(p.step - tile.col) * 120, 0.5);

  if (tile.safe) await heroSafe(p, tile);
  else await tileFalls(p, tile);
}

async function heroSafe(p, tile){
  p.step = tile.col + 1;
  p.safeLane = tile.lane;
  tile.reveal = true;
  tile.mat.color.set('#22c96b');
  tile.mat.emissive.set('#2bd07a');
  tile.mat.emissiveIntensity = 0.8;
  ringPulse(tile.group.position, '#8dffbe');
  sparkleBurst(tile.group.position.x, 0.55, tile.group.position.z, '#b9ffd1', 8, 0.9);
  setHeroMode(p.rig, 'cheer');
  setTimeout(() => { if (p.rig) setHeroMode(p.rig, 'idle'); }, 520);

  const row = tile.col;
  if (p.deck.power[row] && !p.deck.taken.has(row)){
    await collectPower(p, row);
  }

  paintBridge(p);

  if (p.step >= COLS){
    await crossBridge(p);
    return;
  }

  await sleep(320);
  keepTurn(p);
}

/* a player keeps the turn for as long as the bridge holds them */
function keepTurn(p){
  if (state.phase !== 'bridge') return;
  state.busy = false;
  state.activeCol = p.step;
  state.follow = p;
  state.camMode = 'bridge';
  state.hint = null;
  setPhase('BRIDGE · ' + p.name);
  paintBridge(p);
  renderPowers();
  renderCards();
  setPrompt('Still your turn — tap the glowing tile');
}

async function collectPower(p, row){
  const type = p.deck.power[row];
  const def = POWER[type];
  p.deck.taken.add(row);

  const tile = tiles[row].find((t) => t.lane === p.safeLane);
  if (tile) tile.badge.visible = false;

  /* the tile keeps the power's colour from now on */
  if (tile){
    tile.powerTint = def.color;
    tile.mat.color.set(def.color);
    tile.mat.emissive.set(def.color);
    tile.mat.emissiveIntensity = 1.15;
    ringPulse(tile.group.position, def.color);
  }

  const hero = p.rig.root.position;
  tornadoBurst(hero.x, hero.z, def.color);
  sparkleBurst(hero.x, 1.05, hero.z, def.color, 18, 1.5);
  powerCard(def, 'POWER FOUND');

  const t0 = performance.now();
  let lastSpark = 0;
  while (true){
    const now = performance.now();
    const k = Math.min(1, (now - t0) / beat(760));
    if (tile){
      tile.mat.emissiveIntensity = 1.15 - k * 0.5;
      tile.group.position.y = Math.sin(k * Math.PI) * 0.3;
    }
    if (now - lastSpark > beat(140)){
      lastSpark = now;
      sparkleBurst(hero.x + rand(-0.5, 0.5), rand(0.3, 1.6), hero.z + rand(-0.5, 0.5), def.color, 4, 0.7);
    }
    p.rig.root.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.09);
    await frame();
    if (k >= 1) break;
  }
  p.rig.root.scale.setScalar(1);
  banner(`Power! ${def.label}`, 'good', 1500);

  p.powers.push(type);
  if (p.powers.length > 4) p.powers.shift();
  renderPowers();
  renderCards();
  flashCard(p);
  await sleep(260);
}

async function tileFalls(p, tile){
  tile.fallen = true;
  p.deck.broken[tile.col].add(tile.lane);
  falling.push({
    group: tile.group,
    vy: -1.2,
    spin: new THREE.Vector3(rand(-2.5, 2.5), rand(-2, 2), rand(-2.5, 2.5))
  });
  makePuff(tile.group.position.x, 0.1, tile.group.position.z, 0.8);
  sparkleBurst(tile.group.position.x, 0.35, tile.group.position.z, '#ffd0a1', 6, 0.8);

  p.spin = true;
  const from = p.rig.root.position.clone();
  const t0 = performance.now();
  while (true){
    const t = Math.min(1, (performance.now() - t0) / beat(950));
    p.rig.root.position.set(from.x, from.y - t * t * 12, from.z + t * 0.9);
    p.rig.root.rotation.z = t * 1.7;
    p.rig.root.rotation.x = t * 0.9;
    await frame();
    if (t >= 1) break;
  }
  makePuff(from.x, -3.5, from.z, 1.1);
  p.rig.root.visible = false;
  p.spin = false;
  renderCards();

  banner(`${p.name} fell — back to the last safe tile`, 'bad', 1600);
  await sleep(420);

  const spot = deckSpot(p);
  p.rig.root.rotation.set(0, 0, 0);
  p.rig.root.position.set(spot.x, 7, spot.z);
  p.rig.root.visible = true;
  p.shadow.visible = true;
  p.spin = true;
  await moveTo(p, spot, 520, 0);
  p.spin = false;
  p.rig.root.rotation.set(0, 0, 0);
  setHeroMode(p.rig, 'idle');
  await beamIn(p);
  paintBridge(p);
  await sleep(120);
  endTurn();
}

async function crossBridge(p){
  p.across = true;
  p.step = COLS;
  /* the order you cross in is the rank that decides your boxes */
  if (!p.rank){
    state.crossOrder.push(p);
    p.rank = state.crossOrder.length;
  }
  endPowerUI();
  setHeroMode(p.rig, 'run');
  const dest = shoreSpot(p);
  await moveTo(p, dest, 1100, 0.9);
  p.target.copy(dest);
  p.yaw = Math.PI;
  setHeroMode(p.rig, 'cheer');
  ringPulse(dest, '#ffd75e');
  sparkleBurst(dest.x, 0.8, dest.z, '#ffe9a8', 18, 1.6);
  renderCards();
  setPhase('ON THE FAR SHORE');

  const rest = state.players.filter((q) => !q.across);
  if (rest.length){
    const who = rest.length === 1 ? rest[0].name : 'the others';
    banner(`${p.name} is across — waiting for ${who}`, 'good', 1800);
    await sleep(1000);
    endTurn();
    return;
  }

  const ranks = state.players.filter((q) => q.rank).map((q) => `#${q.rank} ${q.name}`).join(' · ');
  banner(`${p.name} crossed — the crew is on the shore! ${ranks}`, 'good', 2200);
  await sleep(700);
  await startFinale();
}

/* how many boxes this rank may open: 1st needs none, then 2 · 3 · 4 · 5 */
const boxesForRank = (rank) => RANK_BOXES[clamp(rank, 1, 6)];

function rankList(){
  return state.players.filter((p) => p.rank).sort((a, b) => a.rank - b.rank);
}

/* a fresh set for this round — always including the one with the plane, so
   every turn is a real chance and the game can never dead-end */
function crateSet(n){
  const others = shuffle(crates.map((c) => c.index).filter((i) => i !== state.planeCrate));
  return shuffle([state.planeCrate].concat(others.slice(0, Math.max(0, n - 1))));
}

function paintCrate(c){
  c.opened = false;
  c.wrong = false;
  c.pickTint = null;
  if (c.hinge) c.hinge.rotation.x = 0;
  if (c.gem){
    c.gem.visible = true;
    c.gem.material.color.set('#fff0c2');
    c.gem.material.emissive.set('#ffcb3d');
    c.gem.material.emissiveIntensity = 1.2;
  }
      if (c.halo){
    c.halo.visible = true;
    c.halo.material.opacity = 0.55;
    c.halo.material.color.set('#ffe7a6');
  }
  c.ring.material.color.set('#ffd75e');
  c.ring.material.opacity = 0.5;
  c.badge.material.map = iconTexture('?', '#ff9d2e');
  c.badge.material.needsUpdate = true;
  c.badge.visible = true;
  c.group.rotation.set(0, 0, 0);
}

/* the boxes shuffle away and the next, bigger set drops in */
async function dealCrates(n){
  state.visibleCrates = crateSet(n);
  const ids = state.visibleCrates;
  crates.forEach((c) => { c.group.visible = false; });
  ids.forEach((id, i) => {
    const c = crates[id];
    paintCrate(c);
    c.group.visible = true;
    c.group.position.set((i - (ids.length - 1) / 2) * 3.4, 9.5, CRATE_Z);
    c.group.scale.setScalar(0.6);
  });
  state.crateDrop = true;

  const t0 = performance.now();
  while (true){
    const k = Math.min(1, (performance.now() - t0) / beat(1100));
    ids.forEach((id, i) => {
      const c = crates[id];
      const kk = clamp((k - i * 0.12) / 0.62, 0, 1);
      const e = easeOut(kk);
      c.group.position.y = 0.85 + 8.65 * (1 - e);
      c.group.scale.setScalar(0.6 + 0.4 * e);
      c.group.rotation.y = (1 - e) * 1.8;
    });
    await frame();
    if (k >= 1) break;
  }

  ids.forEach((id) => {
    const c = crates[id];
    c.group.position.y = 0.85;
    c.group.scale.setScalar(1);
    c.group.rotation.set(0, 0, 0);
    makePuff(c.group.position.x, 0.25, c.group.position.z, 1.1);
    ringPulse(new THREE.Vector3(c.group.position.x, 0, c.group.position.z), '#ffd75e');
  });
  sparkleBurst(0, 1.2, CRATE_Z, '#ffe9a8', 18, 2.4);
  state.crateDrop = false;
}

/* the boxes lift away once the round is decided */
async function clearCrates(){
  const live = state.visibleCrates.map((i) => crates[i]).filter(Boolean);
  if (!live.length) return;
  state.crateDrop = true;
  const t0 = performance.now();
  while (true){
    const k = Math.min(1, (performance.now() - t0) / beat(420));
    const e = easeOut(k);
    live.forEach((c) => {
      c.group.position.y = 0.85 + e * 1.6;
      c.group.scale.setScalar(1 - e * 0.86);
      if (c.halo) c.halo.material.opacity = 0.4 * (1 - e);
    });
    await frame();
    if (k >= 1) break;
  }
  live.forEach((c) => {
    c.group.visible = false;
    c.group.scale.setScalar(1);
    c.group.position.y = 0.85;
  });
  state.visibleCrates = [];
  state.crateDrop = false;
}

/* ── the ranked finale ───────────────────────────────────── */
/* the crew waits in a line on the left of the field while one player picks */
function queueSpot(i){
  return new THREE.Vector3(-2.9 - i * 1.45, 0, -32.6 + i * 0.4);
}
const CHOOSER_SPOT = new THREE.Vector3(0, 0, CRATE_Z + 4.4);

async function startFinale(){
  if (state.finale) return;
  state.finale = true;
  state.busy = true;
  state.cratesOpen = true;
  state.arrivals = [];
  state.houseCast = null;
  state.chooser = null;
  state.turn = -1;
  state.activeCol = null;
  clearPrompt();
  endPowerUI();
  renderPowers();
  renderCards();
  setPhase('THE FINAL STAGE');
  state.showField = true;
  state.showHome = false;

  const ranked = rankList();
  if (!ranked.length){ showResult(null); return; }

  /* everybody steps off the bridge end and lines up on the field */
  state.camMode = 'boxes';
  state.follow = ranked[0];
  await Promise.all(ranked.map((p, i) => {
    p.rig.root.visible = true;
    setHeroMode(p.rig, 'run');
    p.yaw = Math.PI;
    const spot = i === 0 ? new THREE.Vector3(-1.4, 0, -31.4) : queueSpot(i - 1);
    return moveTo(p, spot, 700, 0.3).then(() => { setHeroMode(p.rig, 'idle'); p.yaw = 0; });
  }));

  await parkPlane();
  banner('Every bridge is crossed — the plane is waiting!', 'info', 2400);
  await sleep(700);

  for (let i = 0; i < ranked.length; i++){
    const p = ranked[i];
    state.waiting = ranked.slice(i + 1);
    state.follow = p;
    if (boxesForRank(p.rank) === 0){
      await freePlane(p);
    } else {
      await boxRound(p, boxesForRank(p.rank));
    }
    if (i < ranked.length - 1){
      state.cutscene = false;
      state.phase = 'search';
      state.camMode = 'boxes';
      state.follow = ranked[i + 1];
      await sleep(500);
    }
  }
  state.waiting = [];
  await finishFinale();
}

/* the plane drops onto its pad on the right of the field and waits there */
async function parkPlane(){
  plane.group.visible = true;
  plane.group.position.set(PARK.x, 0.62 + 9, PARK.z);
  plane.group.rotation.set(0, 0, 0);
  plane.group.scale.setScalar(1);
  const t0 = performance.now();
  while (true){
    const k = Math.min(1, (performance.now() - t0) / beat(900));
    const e = easeOut(k);
    plane.group.position.y = 0.62 + 9 * (1 - e) + Math.sin(Math.PI * k) * 0.4;
    plane.group.rotation.z = Math.sin(k * 9) * 0.06 * (1 - k);
    await frame();
    if (k >= 1) break;
  }
  plane.group.position.y = 0.62;
  plane.group.rotation.z = 0;
  makePuff(PARK.x, 0.3, PARK.z, 1.8);
  ringPulse(PARK, '#ffd75e');
}

/* 1st place never gambles: the plane is already waiting on the field */
async function freePlane(p){
  state.phase = 'plane';
  state.busy = true;
  state.chooser = null;
  setPhase(`#1 · ${p.name}`);
  clearPrompt();
  banner(`${p.name} crossed first — straight into the plane!`, 'good', 2600);
  await sleep(500);
  await boardPlane(p);
}

/* one ranked chooser: the boxes drop in, they tap one */
async function boxRound(p, n){
  state.phase = 'search';
  state.cutscene = false;
  state.busy = true;
  state.chooser = null;
  clearPrompt();
  setPhase(`#${p.rank} · ${p.name}`);
  state.follow = p;
  state.camMode = 'boxes';

  setHeroMode(p.rig, 'run');
  p.yaw = Math.atan2(CHOOSER_SPOT.x - p.rig.root.position.x, CHOOSER_SPOT.z - p.rig.root.position.z);
  await moveTo(p, CHOOSER_SPOT, 650, 0.3);
  p.yaw = Math.PI;
  setHeroMode(p.rig, 'idle');

  state.planeCrate = rndInt(n);
  await dealCrates(n);
  await sleep(420);

  state.chooser = p;
  state.busy = false;
  setPrompt(`Tap one box — ${n} to choose from`);
  banner(`${p.name} — ${n} boxes, one holds a plane seat ✈`, 'info', 2400);

  /* the ranked order waits for this pick before the next player starts */
  await new Promise((resolve) => { state.pickDone = resolve; });
  state.pickDone = null;
}

/* the player runs to the plane and hops up into the next free seat */
async function boardPlane(p){
  const i = state.arrivals.length;
  state.arrivals.push(p);
  state.camMode = 'park';
  state.follow = p;
  setHeroMode(p.rig, 'run');
  const side = new THREE.Vector3(PARK.x - 1.9, 0, PARK.z + 2.7);
  p.yaw = Math.atan2(side.x - p.rig.root.position.x, side.z - p.rig.root.position.z);
  await moveTo(p, side, 900, 0.3);

  /* the hop: up and into the cabin, shrinking to fit the seat */
  const to = seatWorld(i);
  const from = p.rig.root.position.clone();
  p.moving = true;
  const t0 = performance.now();
  while (true){
    const k = Math.min(1, (performance.now() - t0) / beat(520));
    const e = easeInOut(k);
    p.rig.root.position.set(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e + Math.sin(Math.PI * k) * 1.6, from.z + (to.z - from.z) * e);
    p.rig.root.scale.setScalar(1 - (1 - RIDER_SCALE) * e);
    await frame();
    if (k >= 1) break;
  }
  seat(p, i);
  setHeroMode(p.rig, 'cheer');
  sparkleBurst(to.x, to.y + 0.8, to.z, p.tint, 16, 1.4);
  ringPulse(PARK, p.tint);
  banner(`${p.name} is in the plane! ✈`, 'good', 1800);
  await sleep(900);
  setHeroMode(p.rig, 'idle');
}

/* a wrong box: the others run up and push the player right off the field */
async function pushOff(loser){
  state.busy = true;
  state.chooser = null;
  clearPrompt();
  loser.out = true;
  loser.marker.visible = false;
  const riders = state.arrivals.slice();
  const fromPlane = !(state.waiting && state.waiting.length);
  const pushers = (fromPlane ? riders : state.waiting).slice(0, 3);

  /* the camera swings out to the side so the edge of the field is in view */
  state.cutscene = true;
  state.camMode = 'still';
  const L = loser.rig.root.position.clone();
  const edge = new THREE.Vector3(7.8, 0, FAR_FRONT + 0.2);
  const dir = new THREE.Vector3(edge.x - L.x, 0, edge.z - L.z).normalize();
  const side = new THREE.Vector3(-dir.z, 0, dir.x);
  /* right behind the pushers, looking the way the loser will fly: over the edge */
  const camAt = L.clone().addScaledVector(dir, -7.2).add(new THREE.Vector3(0, 3.6, 0));
  const lookAt = edge.clone().add(new THREE.Vector3(0, -0.6, 0));
  const glide = (async () => {
    const t0 = performance.now();
    const c0 = camera.position.clone(), l0 = lookCur.clone();
    while (true){
      const k = Math.min(1, (performance.now() - t0) / beat(700));
      const e = easeInOut(k);
      camera.position.lerpVectors(c0, camAt, e);
      lookCur.lerpVectors(l0, lookAt, e);
      camera.lookAt(lookCur);
      await frame();
      if (k >= 1) break;
    }
  })();

  setHeroMode(loser.rig, 'hit');
  banner(`${loser.name} — empty box! Push them off! 💨`, 'bad', 2200);

  /* riders jump down from the plane to do the pushing */
  if (fromPlane){
    pushers.forEach((q) => { unseat(q); q.rig.root.position.y = 0.6; });
  }
  /* everyone runs up behind the loser, shoulder to shoulder */
  const spots = pushers.map((q, k) => L.clone()
    .addScaledVector(dir, -1.25)
    .addScaledVector(side, (k - (pushers.length - 1) / 2) * 0.95));
  const face = Math.atan2(dir.x, dir.z);
  await Promise.all([glide].concat(pushers.map((q, k) => {
    setHeroMode(q.rig, 'run');
    q.yaw = Math.atan2(spots[k].x - q.rig.root.position.x, spots[k].z - q.rig.root.position.z);
    return moveTo(q, spots[k], 850, 0.25).then(() => { q.yaw = face; setHeroMode(q.rig, 'idle'); });
  })));
  loser.yaw = face + Math.PI;
  await sleep(380);

  /* wind up … and SHOVE */
  await Promise.all(pushers.map((q, k) => moveTo(q, spots[k].clone().addScaledVector(dir, -0.45), 200, 0)));
  pushers.forEach((q) => setHeroMode(q.rig, 'cheer'));
  await Promise.all(pushers.map((q, k) => moveTo(q, spots[k].clone().addScaledVector(dir, 0.55), 140, 0)));
  makePuff(L.x - dir.x * 0.6, 0.9, L.z - dir.z * 0.6, 0.45);
  sparkleBurst(L.x, 1.2, L.z, '#ffe27a', 14, 1.8);

  /* the loser sails over the edge, tumbling, and drops away into the sky */
  loser.spin = true;
  loser.moving = true;
  const root = loser.rig.root;
  let t0 = performance.now();
  while (true){
    const k = Math.min(1, (performance.now() - t0) / beat(620));
    root.position.set(L.x + (edge.x - L.x) * k, Math.sin(Math.PI * k) * 2.4 + 0.2 * k, L.z + (edge.z - L.z) * k);
    root.rotation.set(-k * 1.4, face + Math.PI, k * 1.1);
    await frame();
    if (k >= 1) break;
  }
  const vx = dir.x * 7, vz = dir.z * 7;
  let vy = 2.5, last = performance.now();
  t0 = last;
  while (performance.now() - t0 < beat(1500)){
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    vy -= 22 * dt;
    root.position.x += vx * dt * 0.6;
    root.position.z += vz * dt * 0.6;
    root.position.y += vy * dt;
    root.rotation.x -= dt * 5;
    root.rotation.z += dt * 3.5;
    lookCur.lerp(new THREE.Vector3(root.position.x, Math.max(-7, root.position.y * 0.6), root.position.z), 0.08);
    camera.lookAt(lookCur);
    await frame();
  }
  makePuff(root.position.x, root.position.y, root.position.z, 1.4);
  root.visible = false;
  loser.shadow.visible = false;
  loser.tag.visible = false;
  loser.spin = false;
  loser.moving = false;
  root.rotation.set(0, 0, 0);
  banner(`${loser.name} is out of the race!`, 'bad', 1800);

  /* the pushers cheer, then go back: riders to their seats, the rest to the line */
  await sleep(600);
  pushers.forEach((q) => setHeroMode(q.rig, 'idle'));
  state.cutscene = false;
  state.camMode = 'boxes';
  if (fromPlane){
    await Promise.all(pushers.map(async (q) => {
      setHeroMode(q.rig, 'run');
      await moveTo(q, new THREE.Vector3(PARK.x - 1.9, 0, PARK.z + 2.7), 800, 0.3);
      const to = seatWorld(riders.indexOf(q));
      await moveTo(q, to, 380, 1.4);
      seat(q, riders.indexOf(q));
    }));
  } else {
    await Promise.all(pushers.map((q) => {
      const i = state.waiting.indexOf(q);
      setHeroMode(q.rig, 'run');
      return moveTo(q, queueSpot(i), 750, 0.25).then(() => { q.yaw = 0; setHeroMode(q.rig, 'idle'); });
    }));
  }
  await sleep(200);
}

/* after the last rank: the house round, or a lone pilot wins */
async function finishFinale(){
  const arrivals = state.arrivals.slice();
  if (!arrivals.length){ showResult(null); return; }

  if (arrivals.length > 1){
    state.houseCast = arrivals.slice();
    state.busy = true;
    banner(`${arrivals.length} in the plane — off to the house island!`, 'good', 2400);
    await sleep(900);
    await flyVillage(new THREE.Vector3(PARK.x, 0.62, PARK.z));
    await villageStage();
    return;
  }

  const p = arrivals[0];
  endKind = 'solo';
  state.phase = 'plane';
  setPhase('TO EARTH');
  banner(`Only ${p.name} is in the plane — ${p.name} wins!`, 'good', 2800);
  await sleep(900);
  await flyHome(p, new THREE.Vector3(PARK.x, 0.62, PARK.z));
  state.cutscene = false;
  showResult([p]);
}

function endPowerUI(){
  state.picking = null;
  clearPickRings();
  hudEl.classList.remove('picking');
  targetsEl.classList.remove('on');
  targetsEl.innerHTML = '';
}

/* back to the runner's own camera once the push is done */
function restoreCam(){
  if (state.camMode !== 'pick') return;
  state.pickFocus = null;
  state.camMode = state.phase === 'bridge' ? 'bridge' : 'search';
}

/* ── powers ──────────────────────────────────────────────── */
function tryUsePower(index){
  const p = activePlayer();
  if (!p || !p.alive || state.busy || state.phase !== 'bridge') return;
  const type = p.powers[index];
  if (!type) return;
  const def = POWER[type];

  if (state.picking) return;
  if (def.target){
    const others = state.players.filter((q) => q.alive && q !== p && !q.across);
    if (!others.length){ warn('Nobody to use it on'); return; }
    openTargets(def, type, index, others);
    return;
  }
  usePower(index, type, null);
}

let pickRings = [];

function clearPickRings(){
  pickRings.forEach(({ ring, beam }) => {
    scene.remove(ring);
    ring.geometry.dispose();
    ring.material.dispose();
    scene.remove(beam);
    beam.geometry.dispose();
    beam.material.dispose();
  });
  pickRings = [];
}

/* the rivals stand where they stand: light each one up and let the player tap
   that character on the bridge — no name list */
function openTargets(def, type, index, others){
  clearPickRings();
  state.picking = { def, type, index, others };

  /* an overview that holds the runner and every rival in one frame */
  const cast = [state.players[state.turn], ...others].filter(Boolean);
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  cast.forEach((q) => {
    const at = q.rig.root.position;
    minX = Math.min(minX, at.x);
    maxX = Math.max(maxX, at.x);
    minZ = Math.min(minZ, at.z);
    maxZ = Math.max(maxZ, at.z);
  });
  state.pickFocus = {
    center: new THREE.Vector3((minX + maxX) / 2, 0, (minZ + maxZ) / 2),
    span: Math.max(6, Math.hypot(maxX - minX, maxZ - minZ))
  };
  state.camMode = 'pick';
  hudEl.classList.add('picking');

  others.forEach((q) => {
    const at = q.rig.root.position;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.02, 0.095, 10, 36),
      new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.9, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(at.x, 0.14, at.z);
    ring.renderOrder = 10;
    scene.add(ring);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.12, 3.4, 22, 1, true),
      new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.set(at.x, 1.75, at.z);
    scene.add(beam);

    pickRings.push({ ring, beam, player: q });
  });

  targetsEl.innerHTML = `<div class="pickbar" style="--fx:${def.color}">`
    + `<b>${def.icon} ${def.label}</b><em>tap the player to push</em>`
    + '<button class="tcancel">CANCEL</button></div>';
  targetsEl.classList.add('on');
  const cancel = targetsEl.querySelector('.tcancel');
  if (cancel) cancel.onclick = () => { endPowerUI(); restoreCam(); renderPowers(); };
  renderPowers();
}

/* which lit character is under the finger? */
function pickAt(cx, cy){
  const pk = state.picking;
  if (!pk) return null;
  const rect = canvas.getBoundingClientRect();
  const reach = Math.max(54, rect.width * 0.1);
  let best = null;
  let bestD = Infinity;
  pk.others.forEach((q) => {
    const at = q.rig.root.position.clone();
    at.y += 1.05;
    at.project(camera);
    if (at.z > 1) return;
    const sx = rect.left + (at.x * 0.5 + 0.5) * rect.width;
    const sy = rect.top + (-at.y * 0.5 + 0.5) * rect.height;
    const d = Math.hypot(cx - sx, cy - sy);
    if (d <= reach && d < bestD){ bestD = d; best = q; }
  });
  return best;
}

function pickUnder(event){
  const target = pickAt(event.clientX, event.clientY);
  if (!target) return;
  const pk = state.picking;
  endPowerUI();
  usePower(pk.index, pk.type, target);
}

function usePower(index, type, target){
  const p = activePlayer();
  if (!p) return;
  const type2 = p.powers[index];
  if (!type2) return;
  p.powers.splice(index, 1);
  renderPowers();
  renderCards();
  runPower(p, type2, target);
}

async function runPower(p, type, target){
  state.busy = true;
  renderPowers();
  clearPrompt();

  const def = POWER[type];
  powerCard(def, target ? `on ${target.name}` : 'POWER USED');

  if (target){
    const at = target.rig.root.position;
    tornadoBurst(at.x, at.z, def.color);
  }

  if (type === 'push' && target){
    await pushPlayer(p, target);
  }

  restoreCam();
  state.busy = false;
  renderPowers();
  renderCards();
  if (state.phase === 'bridge') setPrompt('Tap the glowing tile');
}



async function pushPlayer(actor, target){
  const from = target.step > 0 ? deckSpot(target) : new THREE.Vector3(0, 0, START_ROW_Z);
  target.rig.root.visible = true;
  target.shadow.visible = true;
  target.rig.root.position.copy(from);
  target.rig.root.rotation.set(0, 0, 0);
  setHeroMode(target.rig, 'idle');
  await sleep(180);

  target.step = Math.max(0, target.step - 1);
  const to = target.step > 0 ? deckSpot(target) : new THREE.Vector3(0, 0, START_ROW_Z);
  banner(`${target.name} pushed back one`, 'bad', 1500);
  setHeroMode(target.rig, 'run');
  await moveTo(target, to, 720, 1.2);
  target.target.copy(to);
  makePuff(to.x, 0.3, to.z, 0.8);
  ringPulse(to, '#ff9d6a');
  setHeroMode(target.rig, 'idle');
  if (state.paintedFor === target) paintBridge(target);
  await sleep(320);
}


/* ── the ranked box round ────────────────────────────────── */
async function openCrate(p, crate){
  if (state.phase !== 'search' || state.busy) return;
  if (!p || p !== state.chooser || !crate || crate.wrong) return;
  if (!crate.group.visible) return;
  state.busy = true;
  state.chooser = null;
  clearPrompt();

  await openBoxFx(crate, p);
  const right = crate.index === state.planeCrate;

  if (right){
    crate.badge.material.map = iconTexture('✈', '#ff9d2e');
    crate.badge.material.needsUpdate = true;
    crate.badge.visible = true;
    crate.ring.material.color.set('#ffd75e');
    crate.ring.material.opacity = 0.9;
    if (crate.gem){
      crate.gem.material.color.set('#fff8d8');
      crate.gem.material.emissiveIntensity = 2.4;
    }
    if (crate.halo){
      crate.halo.material.color.set('#fff2c4');
      crate.halo.material.opacity = 0.85;
    }
    banner(`${p.name} found the plane! ✈`, 'good', 2200);
    sparkleBurst(crate.group.position.x, 1.7, crate.group.position.z, '#ffe9a8', 26, 2.2);
    setHeroMode(p.rig, 'cheer');
    await sleep(940);
    await clearCrates();
    await boardPlane(p);
    state.busy = false;
    if (state.pickDone) state.pickDone();
    return;
  }

  crate.wrong = true;
  crate.badge.material.map = iconTexture('✕', '#8a94a3');
  crate.badge.material.needsUpdate = true;
  crate.badge.visible = true;
  crate.ring.material.color.set('#8a94a3');
  crate.ring.material.opacity = 0.4;
  if (crate.gem){
    crate.gem.material.color.set('#c9d2dc');
    crate.gem.material.emissive.set('#5d6773');
    crate.gem.material.emissiveIntensity = 0.35;
  }
  if (crate.halo){
    crate.halo.material.color.set('#c9d2dc');
    crate.halo.material.opacity = 0.14;
  }
  makePuff(crate.group.position.x, 0.5, crate.group.position.z, 0.5);
  setHeroMode(p.rig, 'hit');
  await sleep(700);
  await clearCrates();
  await pushOff(p);
  state.busy = false;
  if (state.pickDone) state.pickDone();
}

/* the chest shakes, the lid swings back and the light spills out */
async function openBoxFx(crate, p){
  const baseY = crate.group.position.y;
  const t0 = performance.now();
  while (true){
    const k = Math.min(1, (performance.now() - t0) / beat(400));
    crate.group.rotation.z = Math.sin(k * 30) * 0.08 * (1 - k);
    crate.group.position.y = baseY + Math.abs(Math.sin(k * 16)) * 0.16 * (1 - k);
    await frame();
    if (k >= 1) break;
  }
  crate.group.rotation.z = 0;
  crate.group.position.y = baseY;
  crate.ring.material.color.set(p.tint);
  crate.ring.material.opacity = 0.95;
  makePuff(crate.group.position.x, baseY, crate.group.position.z, 1.2);
  ringPulse(new THREE.Vector3(crate.group.position.x, 0, crate.group.position.z), p.tint);

  if (crate.hinge){
    const t1 = performance.now();
    while (true){
      const k = Math.min(1, (performance.now() - t1) / beat(520));
      const e = easeOut(k);
      crate.hinge.rotation.x = -e * 1.95;
      crate.group.scale.setScalar(1 + Math.sin(Math.PI * k) * 0.05);
      if (crate.halo){
        crate.halo.material.opacity = 0.4 + 0.5 * Math.sin(Math.PI * k);
        crate.halo.material.color.set('#fff2c4');
      }
      await frame();
      if (k >= 1) break;
    }
    crate.group.scale.setScalar(1);
  }
  sparkleBurst(crate.group.position.x, baseY + 0.8, crate.group.position.z, '#fff0bd', 16, 1.5);
  await sleep(280);
}

/* the plane lifts the whole crew off to the house island */
/* ── the long flight: up through the clouds, round the Earth, down to the house ── */
function buildFieldClouds(){
  /* a soft sea of cloud just past the back of the plane field: the field fills
     the screen and nothing else shows behind it but sky and cloud */
  const g = new THREE.Group();
  const cm = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#dfefff', emissiveIntensity: 0.55 });
  const back = FAR_FRONT - FAR_DEPTH;
  for (let i = 0; i < 26; i++){
    const c = new THREE.Group();
    const blobs = 5 + rndInt(4);
    for (let b = 0; b < blobs; b++){
      const m = new THREE.Mesh(new THREE.SphereGeometry(rand(3.2, 6.4), 14, 10), cm);
      m.position.set((b - blobs / 2) * 4.2 + rand(-1, 1), rand(-0.6, 1.8), rand(-2, 2));
      m.scale.y = 0.62;
      c.add(m);
    }
    const row = i % 2;
    c.position.set(-78 + (i / 25) * 156 + rand(-4, 4), rand(-5, 1.5) + row * 2.5, back - 8 - row * 12 - rand(0, 6));
    c.scale.setScalar(rand(1.0, 1.6));
    g.add(c);
  }
  scene.add(g);
  return g;
}

function buildStars(){
  const n = 1600, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++){
    const v = new THREE.Vector3(rand(-1, 1), rand(-0.25, 1), rand(-1, 1)).normalize().multiplyScalar(rand(330, 395));
    pos.set([v.x, v.y, v.z - 60], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#fff6d8', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  pts.visible = false;
  scene.add(pts);
  return pts;
}

/* a glowing trail of sparkles behind the plane while it flies through the dark */
function buildTrail(){
  const g = new THREE.Group();
  const bits = [];
  for (let i = 0; i < 46; i++){
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO_TEX, color: i % 3 ? '#9fe4ff' : '#ffd6f5', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.visible = false;
    g.add(sp);
    bits.push({ sp, life: 0 });
  }
  scene.add(g);
  let next = 0, acc = 0;
  const t = {
    live: false,
    emit(at){
      const b = bits[next]; next = (next + 1) % bits.length;
      b.sp.position.copy(at).add(new THREE.Vector3(rand(-0.3, 0.3), rand(-0.3, 0.3), rand(-0.3, 0.3)));
      b.life = 1; b.sp.visible = true;
    },
    tick(dt){
      acc += dt;
      bits.forEach((b) => {
        if (b.life <= 0) return;
        b.life -= dt * 0.9;
        const k = Math.max(0, b.life);
        b.sp.material.opacity = k * 0.85;
        b.sp.scale.setScalar(0.6 + (1 - k) * 2.2);
        if (k <= 0) b.sp.visible = false;
      });
      if (t.live && acc > 0.025){
        acc = 0;
        const tail = new THREE.Vector3(0, 0.1, 2.6).applyQuaternion(plane.group.quaternion).add(plane.group.position);
        t.emit(tail);
      }
    }
  };
  return t;
}

const SKY_DAY = { top: new THREE.Color('#2a8ee6'), mid: new THREE.Color('#8fd0f7'), low: new THREE.Color('#cfeafb'), fog: new THREE.Color('#bfe3f9') };
const SKY_NIGHT = { top: new THREE.Color('#090624'), mid: new THREE.Color('#2c1660'), low: new THREE.Color('#6a3a8c'), fog: new THREE.Color('#22184c') };
/* 0 = a bright day, 1 = the deep, starry, mysterious sky high above the clouds */
function setMystery(k){
  k = clamp(k, 0, 1);
  const u = skyDome.material.uniforms;
  u.top.value.copy(SKY_DAY.top).lerp(SKY_NIGHT.top, k);
  u.mid.value.copy(SKY_DAY.mid).lerp(SKY_NIGHT.mid, k);
  u.low.value.copy(SKY_DAY.low).lerp(SKY_NIGHT.low, k);
  scene.fog.color.copy(SKY_DAY.fog).lerp(SKY_NIGHT.fog, k);
  scene.fog.far = 380 + k * 260;
  stars.visible = k > 0.01;
  stars.material.opacity = k;
}

/* the house stage shows its own ground only: the bridge side is put away */
function bridgeSide(on){
  scene.children.forEach((o) => {
    if (!o.userData.bridgeSide) return;
    if (!on){ if (o.visible){ o.userData.hid = true; o.visible = false; } }
    else if (o.userData.hid){ o.visible = true; o.userData.hid = false; }
  });
  state.homeStage = !on;
}

/* fly the plane along a curve; the camera chases it (or follows `cam`) */
async function flyAlong(curve, ms, { cam = null, onK = null, ease = easeInOut, back = 15, up = 5.6 } = {}){
  const t0 = performance.now();
  const dur = beat(ms);
  while (true){
    const k = Math.min(1, (performance.now() - t0) / dur);
    const e = ease(k);
    const at = curve.getPoint(e);
    const ahead = curve.getPoint(Math.min(1, e + 0.01));
    const d = ahead.clone().sub(at);
    plane.group.position.copy(at);
    if (d.lengthSq() > 1e-6){
      plane.group.rotation.y = Math.atan2(d.x, d.z) + Math.PI;
      const flat = Math.hypot(d.x, d.z);
      plane.group.rotation.x = clamp(Math.atan2(d.y, flat), -0.5, 0.5);
      /* bank into the turn */
      const side = curve.getPoint(Math.min(1, e + 0.03)).sub(ahead);
      const turn = d.x * side.z - d.z * side.x;
      plane.group.rotation.z = clamp(plane.group.rotation.z * 0.9 + clamp(turn * 6, -0.7, 0.7) * 0.1, -0.7, 0.7);
    }
    plane.prop.rotation.z += 1.6;
    if (onK) onK(k, at);
    const dir = d.lengthSq() > 1e-6 ? d.clone().normalize() : new THREE.Vector3(0, 0, -1);
    if (cam){
      const c = cam(k, at, dir);
      camera.position.lerp(c.pos, c.lerp || 0.12);
      lookCur.lerp(c.look, c.lookLerp || 0.16);
    } else {
      const follow = at.clone().sub(dir.clone().multiplyScalar(back)).add(new THREE.Vector3(0, up, 0));
      camera.position.lerp(follow, 0.12);
      lookCur.lerp(at.clone().add(dir.clone().multiplyScalar(5)), 0.16);
    }
    camera.lookAt(lookCur);
    await frame();
    if (k >= 1) break;
  }
}

async function flyVillage(from){
  state.cutscene = true;
  state.camMode = 'still';
  state.phase = 'plane';
  setPhase('INTO THE SKY');
  const land = new THREE.Vector3(0, 0.62, WAYS_Z + 6.4);

  /* 1 · take off down the runway and climb up through the clouds */
  const spinT0 = performance.now();
  while (performance.now() - spinT0 < beat(420)){ plane.prop.rotation.z += 0.9; await frame(); }
  makePuff(from.x, 0.4, from.z + 1.5, 1.4);
  const climb = new THREE.CatmullRomCurve3([
    from.clone(),
    new THREE.Vector3(from.x, from.y, from.z - 7),
    new THREE.Vector3(0, 2.6, from.z - 15),
    new THREE.Vector3(0, 12, -80),
    new THREE.Vector3(-10, 30, -112),
    new THREE.Vector3(-30, 40, -150),
    new THREE.Vector3(-52, 36, -178)
  ]);
  revealEarth();
  await flyAlong(climb, 3000, {
    ease: (k) => k * k * (3 - 2 * k) * 0.6 + k * 0.4,
    onK: (k) => {
      if (k > 0.5 && state.showField !== false){ state.showField = false; bridgeSide(false); }
      setMystery((k - 0.35) / 0.65);
      if (k > 0.5) trail.live = true;
    }
  });
  banner('Up above the clouds… round the Earth! 🌍✨', 'good', 2600);

  /* 2 · one slow, mysterious loop around the Earth */
  const R = EARTH_R + 22;
  const axis = new THREE.Vector3(0.22, 1, 0.12).normalize();
  const start = plane.group.position.clone();
  const u = start.clone().sub(EARTH_POS).projectOnPlane(axis).normalize();
  const v = new THREE.Vector3().crossVectors(axis, u).normalize();
  const ring = (a, r = R) => EARTH_POS.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r);
  const pts = [start];
  for (let k = 1; k <= 26; k++) pts.push(ring((k / 26) * Math.PI * 2.15, R + Math.sin(k / 26 * Math.PI) * 4));
  const orbit = new THREE.CatmullRomCurve3(pts);
  await flyAlong(orbit, 2500, {
    ease: (k) => k,
    cam: (k, at, dir) => {
      const out = at.clone().sub(EARTH_POS).normalize();
      return { pos: at.clone().addScaledVector(dir, -17).addScaledVector(out, 11), look: at.clone().lerp(EARTH_POS, 0.1), lerp: 0.22, lookLerp: 0.3 };
    }
  });

  /* 3 · out of the orbit, down through the dusk to the house ground */
  state.showHome = true;
  bridgeSide(false);
  sunOver(HOME_Z);
  banner('There — the house island!', 'info', 2200);
  const p0 = plane.group.position.clone();
  const down = new THREE.CatmullRomCurve3([
    p0,
    new THREE.Vector3(-96, p0.y * 0.5 + 6, -205),
    new THREE.Vector3(-86, 44, -172),
    new THREE.Vector3(-40, 48, -152),
    new THREE.Vector3(-14, 38, -140),
    new THREE.Vector3(4, 28, -118),
    new THREE.Vector3(18, 20, -88),
    new THREE.Vector3(10, 12, -78),
    new THREE.Vector3(1, 6, land.z + 18),
    new THREE.Vector3(0, 2, land.z + 6),
    land.clone()
  ]);
  await flyAlong(down, 3900, {
    onK: (k) => {
      setMystery(1 - k * 1.8);
      if (k > 0.45){ earth.group.visible = false; trail.live = false; }
    }
  });
  trail.live = false;
  setMystery(0);

  plane.group.position.copy(land);
  plane.group.rotation.set(0, 0, 0);
  makePuff(land.x, land.y + 0.4, land.z, 1.8);
  sparkleBurst(land.x, land.y + 1.4, land.z, '#ffe9a8', 18, 2);
  banner('The house island!', 'good', 2000);
  await sleep(600);

  /* everyone hops down from the cabin onto the grass beside the nose */
  const riders = state.players.filter((p) => p.seat != null);
  riders.forEach((p, i) => {
    unseat(p);
    const sideX = (i % 2 ? 1 : -1) * (1.6 + Math.floor(i / 2) * 1.45);
    const spot = new THREE.Vector3(land.x + sideX, 0, land.z + 2.6);
    setHeroMode(p.rig, 'cheer');
    moveTo(p, spot, 520, 1.3).then(() => makePuff(spot.x, 0.25, spot.z, 0.3));
    p.yaw = 0;
  });
  await sleep(700);

  /* the plane lifts away and is gone, leaving the crew at the three ways */
  const taxi = new THREE.Vector3(land.x + 2, land.y + 14, land.z - 40);
  const t1 = performance.now();
  while (true){
    const k = Math.min(1, (performance.now() - t1) / beat(1300));
    const e = k * k;
    plane.group.position.set(land.x + (taxi.x - land.x) * e, land.y + (taxi.y - land.y) * e, land.z + (taxi.z - land.z) * e);
    plane.group.rotation.x = 0.25 * k;
    plane.prop.rotation.z += 1.2;
    await frame();
    if (k >= 1) break;
  }
  plane.group.visible = false;
  plane.group.rotation.set(0, 0, 0);
  await sleep(300);
}

/* everyone is on the lawn: each hero picks one of the three ways */
function sunOver(z){
  sun.position.set(34, 46, z + 56);
  sun.target.position.set(0, 0, z);
  sun.target.updateMatrixWorld();
}

async function villageStage(){
  sunOver(HOME_Z);
  state.showHome = true;
  state.showField = false;
  state.phase = 'ways';
  state.busy = true;
  state.cutscene = false;
  state.camMode = 'ways';
  state.waysPicker = null;
  state.houseWay = rndInt(3);
  setPhase('FIND THE HOUSE');
  /* only the champions who found a plane hunt the house */
  const cast = (state.houseCast && state.houseCast.length ? state.houseCast : state.players).slice();
  state.houseCast = cast;
  if (houseNode){
    houseNode.visible = false;
    houseNode.position.set(0, 0, HOUSE_Z);
    houseNode.scale.setScalar(1);
  }
  ways.forEach((w) => {
    w.group.visible = true;
    w.group.scale.setScalar(0.02);
    w.phase = 'idle';
    resetWay(w);
  });
  if (waysLawn) waysLawn.visible = true;
  state.waysHouse = null;
  snapCamera();
  banner('Three ways — only one leads to the house!', 'info', 2600);

  /* the rest of the crew stays behind at the shore */
  state.players.forEach((p) => {
    if (cast.includes(p)) return;
    p.rig.root.visible = false;
    p.shadow.visible = false;
    p.tag.visible = false;
    p.marker.visible = false;
  });

  const n = cast.length;
  cast.forEach((p, i) => {
    p.rig.root.visible = true;
    p.shadow.visible = true;
    p.tag.visible = true;
    p.marker.visible = false;
    p.wayPick = null;
    /* they walk up from the plane to a line in front of the three gates */
    setHeroMode(p.rig, 'run');
    p.yaw = Math.PI;
    moveTo(p, new THREE.Vector3((i - (n - 1) / 2) * 2.9, 0, WAYS_Z + 3.4), 900, 0.25)
      .then(() => { setHeroMode(p.rig, 'idle'); p.yaw = Math.PI; });
  });

  const t0 = performance.now();
  while (true){
    const k = Math.min(1, (performance.now() - t0) / beat(800));
    ways.forEach((w) => w.group.scale.setScalar(0.02 + easeOut(k) * 0.98));
    await frame();
    if (k >= 1) break;
  }
  makePuff(0, 0.4, WAYS_Z + 4, 0.6);
  await sleep(650);
  nextWayTurn();
}

function nextWayTurn(){
  const cast = state.houseCast || state.players;
  const pending = cast.filter((p) => p.wayPick == null);
  if (!pending.length){
    raceStage();
    return;
  }
  const p = pending[0];
  state.waysPicker = p;
  state.busy = false;
  state.phase = 'ways';
  /* a crown over the hero whose turn it is, so nobody guesses */
  cast.forEach((q) => { q.marker.visible = q === p; });
  setPhase(`WAY · ${p.name}`);
  banner(`${p.name} — choose a way`, 'info', 1500);
  setPrompt('Tap a way to the house');
}

async function chooseWay(way){
  if (state.phase !== 'ways' || state.busy) return;
  const p = state.waysPicker;
  if (!p || p.wayPick != null) return;
  state.busy = true;
  clearPrompt();
  p.wayPick = way.index;
  way.pickers.push(p);
  banner(`${p.name} takes the ${WAY_NAMES[way.index]} way`, 'info', 1500);

  /* the hero walks up under the arch */
  setHeroMode(p.rig, 'run');
  p.yaw = Math.PI;
  const slot = way.pickers.length - 1;
  const gx = [0, -0.8, 0.8, -0.4, 0.4, 0][slot % 6], gz = slot >= 3 ? 0.9 : 0;
  await moveTo(p, new THREE.Vector3(way.group.position.x + gx, 0, WAYS_Z + 2.7 + gz), 620, 0.3);

  /* the silk shivers open and closes again in the hero's colour */
  way.phase = 'pick';
  way.curtain.material.color.set(p.tint);
  way.trail.material.color.set(p.tint);
  way.glow.material.color.set(p.tint);
  way.column.material.color.set(p.tint);
  way.column.visible = true;
  const t0 = performance.now();
  while (true){
    const k = Math.min(1, (performance.now() - t0) / beat(820));
    const split = Math.sin(Math.PI * k);
    way.curtain.scale.x = 1 - split * 0.88;
    way.column.material.opacity = 0.2 * split;
    way.glow.material.opacity = 0.35 + split * 0.45;
    await frame();
    if (k >= 1) break;
  }
  way.curtain.scale.x = 1;
  way.column.visible = false;
  way.column.material.opacity = 0;
  way.phase = 'idle';

  way.badge.material.map = iconTexture((p.name.trim()[0] || '?').toUpperCase(), p.tint);
  way.badge.material.needsUpdate = true;
  setHeroMode(p.rig, 'cheer');
  ringPulse(new THREE.Vector3(way.group.position.x, 0.12, way.group.position.z), p.tint);
  sparkleBurst(way.group.position.x, 2.3, way.group.position.z, p.tint, 16, 1.7);
  makePuff(way.group.position.x, 0.25, way.group.position.z + 1.6, 0.9);
  await sleep(600);
  nextWayTurn();
}

/* The three ways are shuffled into a bag before every game, so the house is
   not always the middle one: it can be 1, 2 or 3. The bag makes sure all three
   come up over a few games, and the next game never repeats the last way. */
function dealHouseWays(){
  const bag = [0, 1, 2];
  for (let i = bag.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    const t = bag[i]; bag[i] = bag[j]; bag[j] = t;
  }
  state.houseBag = bag;
}

/* The house hides behind one of the three ways at random — it may be a way
   nobody picked, and then the lucky shuffle decides the winner. */
function chooseHouseWay(){
  if (!state.houseBag || !state.houseBag.length) dealHouseWays();
  let k = state.houseBag.findIndex((w) => w !== state.lastHouseWay);
  if (k < 0) k = 0;
  const way = state.houseBag.splice(k, 1)[0];
  if (!state.houseBag.length) dealHouseWays();
  state.lastHouseWay = way;
  return way;
}

/* a little grey rain cloud over a way that leads nowhere */
async function rainCloud(x, y, z){
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#8d99a8', roughness: 1, transparent: true, opacity: 0 });
  [[0, 0, 0, 0.9], [-0.85, -0.15, 0.1, 0.65], [0.85, -0.12, 0, 0.7], [0.3, 0.38, -0.1, 0.62]].forEach(([dx, dy, dz, r]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), cloudMat);
    b.position.set(dx, dy, dz);
    g.add(b);
  });
  const dropMat = new THREE.MeshBasicMaterial({ color: '#7fc8ff', transparent: true, opacity: 0 });
  const drops = [];
  for (let i = 0; i < 14; i++){
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 5), dropMat);
    d.position.set(rand(-1.2, 1.2), rand(-3.2, -0.4), rand(-0.4, 0.4));
    g.add(d);
    drops.push(d);
  }
  scene.add(g);
  const t0 = performance.now();
  let last = t0;
  while (true){
    const now = performance.now();
    const k = Math.min(1, (now - t0) / beat(2200));
    const dt = (now - last) / 1000;
    last = now;
    const fade = Math.min(1, k * 6) * Math.min(1, (1 - k) * 5);
    cloudMat.opacity = 0.95 * fade;
    dropMat.opacity = 0.85 * fade;
    drops.forEach((d) => {
      d.position.y -= dt * 7;
      if (d.position.y < -3.4) d.position.y = -0.4;
    });
    await frame();
    if (k >= 1) break;
  }
  scene.remove(g);
  g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  cloudMat.dispose();
  dropMat.dispose();
}

/* bursts of coloured sparks high in the sky */
async function fireworks(x, y, z, bursts = 5){
  const colors = ['#ff5fa2', '#ffd23d', '#5ec8ff', '#8ce6a0', '#b79bff', '#ff9f1c'];
  for (let i = 0; i < bursts; i++){
    const bx = x + rand(-4.5, 4.5), by = y + rand(-0.6, 2.4), bz = z + rand(-1.5, 1.5);
    sparkleBurst(bx, by, bz, colors[i % colors.length], 26, 3.4);
    sparkleBurst(bx, by, bz, '#ffffff', 8, 1.6);
    ringPulse(new THREE.Vector3(bx, 0.1, bz), colors[i % colors.length]);
    await sleep(230);
  }
}

const tween = async (ms, fn) => {
  const t0 = performance.now();
  while (true){
    const k = Math.min(1, (performance.now() - t0) / beat(ms));
    fn(k);
    await frame();
    if (k >= 1) break;
  }
};

/* the end of a wrong path: the slabs past the break shake and drop into the sky */
async function crumblePath(w){
  if (w.crumbled) return;
  w.crumbled = true;
  const gone = w.slabs.slice(PATH_BREAK);
  await tween(260, (k) => gone.forEach((sl, i) => { sl.group.position.x = Math.sin(k * 40 + i) * 0.08 * (1 - k); }));
  for (const sl of gone){
    sl.group.position.x = 0;
    falling.push({ group: sl.group, vy: -0.6, spin: new THREE.Vector3(rand(-1.6, 1.6), rand(-1, 1), rand(-1.6, 1.6)) });
    const wp = w.group.position;
    makePuff(wp.x, -0.2, wp.z + sl.z, 0.45);
    sparkleBurst(wp.x, 0, wp.z + sl.z, '#d9c9a3', 5, 0.8);
    await sleep(70);
  }
}

/* the cloud at the end of the right path bursts and the house pops up behind it */
async function raiseHouse(win){
  state.houseUp = true;
  const hx = win.group.position.x;
  const mist = win.mist;
  tween(520, (k) => {
    mist.scale.setScalar(1 + k * 1.4);
    mist.children.forEach((c) => { c.material.opacity = 0.96 * (1 - k); });
  }).then(() => { mist.visible = false; });

  win.trail.visible = true;
  win.trail.material.color.set('#ffe9a8');
  const lamp = houseNode && houseNode.userData.lamp;
  const halo = houseNode && houseNode.userData.halo;
  if (houseNode){
    houseNode.visible = true;
    houseNode.position.set(hx, -4.2, HOUSE_Z);
    houseNode.scale.setScalar(0.02);
  }
  await tween(1050, (k) => {
    const e = 1 - Math.pow(1 - k, 3);
    const pop = 1 + Math.sin(Math.PI * Math.min(1, k * 1.12)) * 0.08;
    if (houseNode){
      houseNode.scale.setScalar((0.02 + e * 0.98) * pop);
      houseNode.position.y = -4.2 * (1 - e);
      if (halo) halo.material.opacity = 0.5 * e;
      if (lamp) lamp.intensity = 2.4 * e;
    }
    win.trail.scale.z = 0.01 + e * 0.99;
    win.trail.material.opacity = 0.5 * e;
  });
  if (houseNode){ houseNode.scale.setScalar(1); houseNode.position.y = 0; }
  makePuff(hx, 1.0, HOUSE_Z + 4, 1.6);
  sparkleBurst(hx, 3.4, HOUSE_Z + 3.5, '#ffe9a8', 28, 2.9);
  fireworks(hx, 10, HOUSE_Z, 6);
}

/* an empty end spot: its cloud just drifts away */
function mistAway(w){
  if (!w.mist.visible) return;
  const x0 = w.mist.position.x;
  tween(1100, (k) => {
    w.mist.position.x = x0 + k * 7 * (w.index === 0 ? -1 : 1);
    w.mist.children.forEach((c) => { c.material.opacity = 0.96 * (1 - k); });
  }).then(() => { w.mist.visible = false; });
}

/* one runner, flat out down the path they chose */
async function runPath(p, way, race){
  const wx = way.group.position.x;
  const lane = way.pickers.indexOf(p);
  const off = (lane - (way.pickers.length - 1) / 2) * 0.72;
  const right = way.index === state.houseWay;
  const breakZ = WAYS_Z + way.slabs[PATH_BREAK].z + 0.95;
  const pts = [p.rig.root.position.clone(), new THREE.Vector3(wx + off, 0, WAYS_Z - 0.6)];
  pts.push(right ? new THREE.Vector3(wx + off, 0, BACK_FRONT - 0.6) : new THREE.Vector3(wx + off, 0, breakZ - 0.7));
  const segs = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++){ const d = pts[i].distanceTo(pts[i - 1]); segs.push(d); total += d; }

  const speed = 8.2 * rand(0.84, 1.16) / PACE;
  setHeroMode(p.rig, 'run');
  p.yaw = Math.PI;
  p.moving = true;
  let dist = 0, last = performance.now();
  while (dist < total){
    const now = performance.now();
    dist = Math.min(total, dist + speed * Math.min(0.05, (now - last) / 1000));
    last = now;
    let d = dist, i = 0;
    while (i < segs.length - 1 && d > segs[i]){ d -= segs[i]; i++; }
    const at = pts[i].clone().lerp(pts[i + 1], segs[i] ? d / segs[i] : 1);
    at.y = Math.abs(Math.sin(dist * 2.2)) * 0.12;
    p.rig.root.position.copy(at);
    if (!right && at.z < breakZ + 4.2) crumblePath(way);
    await frame();
  }
  p.moving = false;

  if (right){
    p.rig.root.position.y = 0;
    p.target.copy(p.rig.root.position);
    if (!race.winner){
      race.winner = p;
      setHeroMode(p.rig, 'cheer');
      banner(`${p.name} found the house first! 🏠`, 'good', 2400);
      race.house = raiseHouse(way);
    } else {
      setHeroMode(p.rig, 'idle');
      banner(`${p.name} made it too — but ${race.winner.name} was first!`, 'info', 2000);
    }
    return;
  }

  /* the path ran out: one step into thin air … and down */
  setHeroMode(p.rig, 'hit');
  banner(`${p.name} — the path broke! 😱`, 'bad', 1800);
  p.spin = true;
  const root = p.rig.root;
  let vy = 1.6, vz = -speed * 0.6;
  last = performance.now();
  const t0 = last;
  while (performance.now() - t0 < beat(1300)){
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    vy -= 20 * dt;
    root.position.y += vy * dt;
    root.position.z += vz * dt;
    root.rotation.x -= dt * 4.5;
    root.rotation.z += dt * 2.5;
    await frame();
  }
  makePuff(root.position.x, root.position.y, root.position.z, 0.9);
  root.visible = false;
  root.rotation.set(0, 0, 0);
  p.spin = false;
  p.fell = true;
}

/* every hero has picked a door: the gates open and everybody runs at once */
async function raceStage(){
  state.busy = true;
  state.phase = 'reveal';
  state.cutscene = false;
  state.waysPicker = null;
  setPhase('THE RACE');
  clearPrompt();
  const cast = state.houseCast || state.players;
  state.houseWay = chooseHouseWay();
  state.houseUp = false;
  const win = ways[state.houseWay];
  cast.forEach((q) => { q.marker.visible = false; q.fell = false; setHeroMode(q.rig, 'idle'); });
  ways.forEach((w) => { w.crumbled = false; w.badge.visible = false; });
  if (houseNode) houseNode.visible = false;
  state.waysHouse = null;
  state.camMode = 'race';

  banner('Everybody has a door — ready?', 'info', 1100);
  await sleep(900);
  for (const n of ['3', '2', '1']){
    banner(n, 'info', 420);
    await sleep(540);
  }
  banner('GO! 🏃', 'good', 900);

  /* all three silks fly up together */
  tween(560, (k) => ways.forEach((w) => {
    const e = easeInOut(k);
    w.curtain.scale.y = 1 - e;
    w.curtain.position.y = 2.05 + e * 2.06;
  })).then(() => ways.forEach((w) => { w.curtain.material.opacity = 0; }));
  await sleep(160);

  /* one path at a time, left to right, each with its own camera running beside it */
  const race = { winner: null, house: null };
  for (const w of ways.filter((q) => q.pickers.length)){
    state.runWay = w;
    state.camMode = 'runway';
    /* one runner at a time, each with their own camera angle */
    for (let r = 0; r < w.pickers.length; r++){
      const p = w.pickers[r];
      state.follow = p;
      state.runOne = p;
      state.runSide = (r % 2 ? 1 : -1) * (w.index === 0 ? 1 : -1);
      banner(`${p.name} — the ${['plank', 'stone', 'crystal'][w.index]} path!`, 'info', 1500);
      await sleep(850);
      await runPath(p, w, race);
      if (race.house){ await race.house; race.house = null; }
      await sleep(450);
    }
    state.runOne = null; state.runSide = 0;
    if (w !== win){
      mistAway(w);
      rainCloud(w.group.position.x, 4.2, WAYS_Z + w.slabs[PATH_BREAK - 1].z);
    }
    await sleep(900);
  }
  state.runWay = null;
  ways.forEach((w) => { if (w !== win && !w.pickers.length) mistAway(w); });

  if (race.winner){
    const w = race.winner;
    state.waysHouse = state.houseWay;
    state.camMode = 'ways';
    state.follow = w;
    await sleep(700);
    setHeroMode(w.rig, 'cheer');
    w.yaw = 0;
    const lamp = houseNode && houseNode.userData.lamp;
    if (lamp) lamp.intensity = 4.2;
    ringPulse(w.rig.root.position, '#ffe9a8');
    await fireworks(win.group.position.x, 9, HOUSE_Z + 1, 5);
    await sleep(500);
    endKind = 'house';
    showResult([w]);
    return;
  }

  /* nobody chose the right door: show where the house was, then they fight for it */
  state.camMode = 'ways';
  state.waysHouse = state.houseWay;
  banner(`The house was behind the ${WAY_NAMES[state.houseWay]} door — nobody found it!`, 'info', 2400);
  await raiseHouse(win);
  await sleep(1300);
  state.waysHouse = null;
  await fightStage(cast);
}

/* nobody found the house: no lucky draw — they fight for it. One at a time a
   random hero charges another and shoves them off the edge, until one is left */
async function fightStage(cast){
  state.phase = 'reveal';
  state.camMode = 'fight';
  setPhase('PUSH FIGHT');
  banner('Nobody found the house — PUSH FIGHT! 💥', 'bad', 2600);
  const C = new THREE.Vector3(0, 0, GATE_FRONT - 4.6);
  const edgeZ = GATE_FRONT;
  state.fight = { center: C.clone(), a: null, v: null };

  /* a gold ring on the grass by the edge marks the fighting ground */
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.7, 4.1, 64),
    new THREE.MeshBasicMaterial({ color: '#ffd23d', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(C.x, 0.06, C.z);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(3.7, 64),
    new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.28, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.set(C.x, 0.05, C.z);
  scene.add(ring, disc);

  /* everyone floats back up onto the field and stands round the ring */
  const spot = (i, n) => {
    const a = Math.PI * 0.15 + (i / Math.max(1, n)) * Math.PI * 2;
    return C.clone().add(new THREE.Vector3(Math.cos(a) * 2.5, 0, Math.sin(a) * 2.1 - 0.5));
  };
  cast.forEach((p, i) => {
    const s0 = spot(i, cast.length);
    p.rig.root.visible = true;
    p.shadow.visible = true;
    p.tag.visible = true;
    p.rig.root.rotation.set(0, 0, 0);
    p.rig.root.position.set(s0.x, -9, s0.z);
    p.rig.root.scale.setScalar(1);
    p.spin = false;
    p.fell = false;
    setHeroMode(p.rig, 'idle');
  });
  await Promise.all(cast.map(async (p, i) => {
    await sleep(i * 140);
    const s0 = spot(i, cast.length);
    await moveTo(p, s0, 900, 0);
    p.yaw = Math.atan2(C.x - s0.x, C.z - s0.z);
    makePuff(s0.x, 0.2, s0.z, 0.55);
  }));
  await sleep(500);

  let alive = cast.slice();
  while (alive.length > 1){
    const a = alive[rndInt(alive.length)];
    const others = alive.filter((q) => q !== a);
    const v = others[rndInt(others.length)];
    await pushDuel(a, v, C, edgeZ);
    alive = alive.filter((q) => q !== v);
    if (alive.length > 1){
      banner(`${alive.length} left — keep fighting!`, 'info', 1400);
      await Promise.all(alive.map((p, i) => {
        const s0 = spot(i, alive.length);
        setHeroMode(p.rig, 'run');
        p.yaw = Math.atan2(s0.x - p.rig.root.position.x, s0.z - p.rig.root.position.z);
        return moveTo(p, s0, 650, 0.2).then(() => { setHeroMode(p.rig, 'idle'); p.yaw = Math.atan2(C.x - s0.x, C.z - s0.z); });
      }));
      await sleep(400);
    }
  }

  const w = alive[0];
  state.fight.a = w; state.fight.v = null;
  setHeroMode(w.rig, 'cheer');
  w.yaw = 0;
  banner(`${w.name} is the last one standing! 🏆`, 'good', 2600);
  ringPulse(w.rig.root.position, '#ffd23d');
  await fireworks(w.rig.root.position.x, 7, w.rig.root.position.z - 3, 6);
  await sleep(700);
  scene.remove(ring, disc);
  ring.geometry.dispose(); ring.material.dispose();
  disc.geometry.dispose(); disc.material.dispose();
  state.fight = null;
  state.follow = w;
  endKind = 'fight';
  showResult([w]);
}

/* one shove: the victim backs to the edge, the attacker charges, and over they go */
async function pushDuel(a, v, C, edgeZ){
  state.fight.a = a;
  state.fight.v = v;
  banner(`${a.name} charges at ${v.name}! 💨`, 'info', 1600);
  const V = new THREE.Vector3(clamp(v.rig.root.position.x, -2.6, 2.6), 0, edgeZ - 1.6);
  const S = V.clone().add(new THREE.Vector3(rand(-0.8, 0.8), 0, -4.6));
  setHeroMode(v.rig, 'run');
  setHeroMode(a.rig, 'run');
  v.yaw = Math.atan2(V.x - v.rig.root.position.x, V.z - v.rig.root.position.z);
  a.yaw = Math.atan2(S.x - a.rig.root.position.x, S.z - a.rig.root.position.z);
  await Promise.all([moveTo(v, V, 700, 0.2), moveTo(a, S, 700, 0.2)]);
  v.yaw = Math.PI;
  a.yaw = Math.atan2(V.x - S.x, V.z - S.z);
  setHeroMode(v.rig, 'hit');
  setHeroMode(a.rig, 'idle');
  await sleep(520);

  /* the charge */
  setHeroMode(a.rig, 'run');
  const hitAt = V.clone().add(new THREE.Vector3(0, 0, -0.85));
  await moveTo(a, hitAt, 300, 0.05);
  setHeroMode(a.rig, 'cheer');
  makePuff(V.x, 0.9, V.z - 0.4, 0.6);
  sparkleBurst(V.x, 1.2, V.z, '#ffe27a', 16, 1.9);
  ringPulse(V, '#ff7a45');
  /* a little camera shake on the hit */
  const sh0 = performance.now();
  (async () => { while (performance.now() - sh0 < 260){ camera.position.x += rand(-0.12, 0.12); camera.position.y += rand(-0.08, 0.08); await frame(); } })();

  /* the victim sails over the edge, tumbling, and drops into the sky */
  v.spin = true;
  v.moving = true;
  const root = v.rig.root;
  const E = new THREE.Vector3(V.x + rand(-0.6, 0.6), 0, edgeZ + 1.8);
  let t0 = performance.now();
  while (true){
    const k = Math.min(1, (performance.now() - t0) / beat(560));
    root.position.set(V.x + (E.x - V.x) * k, Math.sin(Math.PI * k) * 2.2 + 0.1 * k, V.z + (E.z - V.z) * k);
    root.rotation.set(k * 1.5, Math.PI, k * 0.9);
    await frame();
    if (k >= 1) break;
  }
  banner(`${a.name} pushed ${v.name} off! 😱`, 'bad', 1800);
  let vy = 1.8, last = performance.now();
  t0 = last;
  while (performance.now() - t0 < beat(1400)){
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    vy -= 22 * dt;
    root.position.z += 3.2 * dt;
    root.position.y += vy * dt;
    root.rotation.x += dt * 5;
    root.rotation.z += dt * 3;
    await frame();
  }
  makePuff(root.position.x, root.position.y, root.position.z, 1.2);
  root.visible = false;
  v.shadow.visible = false;
  v.tag.visible = false;
  v.spin = false;
  v.moving = false;
  v.fell = true;
  root.rotation.set(0, 0, 0);
  setHeroMode(a.rig, 'idle');
  await sleep(500);
}

/* nobody found the house: a spotlight hops between everyone and picks a winner */
async function luckyShuffle(cast){
  state.phase = 'reveal';
  state.camMode = 'shuffle';
  state.waysHouse = null;
  setPhase('LUCKY SHUFFLE');
  banner('LUCKY SHUFFLE! 🍀', 'good', 2200);

  /* everybody floats back up onto the gate field on a little cloud */
  const n = cast.length;
  const spot = (i) => new THREE.Vector3((i - (n - 1) / 2) * 2.4, 0, WAYS_Z + 4.6);
  cast.forEach((p, i) => {
    const s0 = spot(i);
    p.rig.root.visible = true;
    p.rig.root.rotation.set(0, 0, 0);
    p.rig.root.position.set(s0.x, -9, s0.z);
    p.spin = false;
    p.yaw = 0;
    setHeroMode(p.rig, 'idle');
  });
  await Promise.all(cast.map(async (p, i) => {
    await sleep(i * 120);
    await moveTo(p, spot(i), 900, 0);
    makePuff(spot(i).x, 0.2, spot(i).z, 0.55);
  }));
  await sleep(400);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 1.25, 16, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.8, 1.15, 40),
    new THREE.MeshBasicMaterial({ color: '#ffd23d', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  scene.add(beam, ring);

  const winIdx = rndInt(n);
  const hops = n * 4 + winIdx;
  let wait = 70;
  for (let h = 0; h <= hops; h++){
    const i = h % n;
    const q = cast[i];
    const at = spot(i);
    beam.position.set(at.x, 8, at.z);
    ring.position.set(at.x, 0.08, at.z);
    q.rig.root.position.y = 0.35;
    setTimeout(() => { q.rig.root.position.y = 0; }, 90);
    sparkleBurst(at.x, 1.2, at.z, '#fff0bd', 4, 0.6);
    await new Promise((r) => setTimeout(r, wait));
    wait = Math.min(620, wait * (h > hops - 6 ? 1.35 : 1.09));
  }

  const w = cast[winIdx];
  await tween(700, (k) => {
    beam.material.opacity = 0.32 + Math.abs(Math.sin(k * Math.PI * 3)) * 0.4;
    ring.scale.setScalar(1 + k * 0.6);
  });
  setHeroMode(w.rig, 'cheer');
  cast.forEach((q) => { if (q !== w) setHeroMode(q.rig, 'idle'); });
  banner(`${w.name} wins the lucky shuffle! 🍀`, 'good', 2600);
  ringPulse(w.rig.root.position, '#ffd23d');
  await fireworks(w.rig.root.position.x, 6.5, w.rig.root.position.z - 2, 6);
  await sleep(700);
  scene.remove(beam, ring);
  beam.geometry.dispose(); beam.material.dispose();
  ring.geometry.dispose(); ring.material.dispose();
  endKind = 'lucky';
  showResult([w]);
}

function planeCurve(from){
  const start = from ? from.clone() : new THREE.Vector3(0, 0.62, -41.5);
  start.y = Math.max(0.62, start.y);
  return new THREE.CatmullRomCurve3([
    start,
    new THREE.Vector3(start.x * 0.5, start.y + 2.4, Math.min(start.z, -41.5) - 5.5),
    new THREE.Vector3(0, 4.6, -50),
    new THREE.Vector3(0.5, 8, -56),
    new THREE.Vector3(0, 15, -70),
    new THREE.Vector3(-6, 18, -88),
    new THREE.Vector3(-14, 18, -112),
    new THREE.Vector3(-24, 20, -140),
    new THREE.Vector3(-34, 16, -170),
    new THREE.Vector3(-40, 8, -196),
    EARTH_LAND.clone()
  ]);
}

async function flyHome(p, from){
  state.cutscene = true;
  state.camMode = 'still';

  const curve = planeCurve(from);

  const spinT0 = performance.now();
  while (performance.now() - spinT0 < beat(480)){
    plane.prop.rotation.z += 0.9;
    await frame();
  }

  makePuff(0, 0.4, -41.5, 1.6);
  const t0 = performance.now();
  const dur = beat(3800);

  while (true){
    const k = Math.min(1, (performance.now() - t0) / dur);
    const e = easeInOut(k);
    const at = curve.getPoint(e);
    const ahead = curve.getPoint(Math.min(1, e + 0.015));
    plane.group.position.copy(at);
    plane.group.position.y += Math.sin(k * Math.PI) * 2.2;
    plane.group.rotation.y = Math.atan2(ahead.x - at.x, ahead.z - at.z) + Math.PI;
    const bank = clamp((ahead.x - at.x) * 4, -0.5, 0.5);
    plane.group.rotation.z = -bank;
    plane.prop.rotation.z += 1.6;

    const dir = ahead.clone().sub(at);
    if (dir.lengthSq() < 0.0001) dir.set(0, -0.2, -1);
    dir.normalize();
    const follow = at.clone().sub(dir.clone().multiplyScalar(15)).add(new THREE.Vector3(0, 6.2, 0));
    camera.position.lerp(follow, 0.14);
    lookCur.lerp(at.clone().add(dir.clone().multiplyScalar(5)), 0.18);
    camera.lookAt(lookCur);

    await frame();
    if (k >= 1) break;
  }

  plane.group.position.copy(EARTH_LAND);
  makePuff(EARTH_LAND.x, EARTH_LAND.y + 0.5, EARTH_LAND.z, 2);

  /* a slow orbit around the plane on the planet */
  const t1 = performance.now();
  while (true){
    const k = Math.min(1, (performance.now() - t1) / beat(1800));
    const a = -0.6 + k * 1.2;
    const radius = 15 - k * 2;
    camera.position.set(
      EARTH_LAND.x + Math.sin(a) * radius,
      EARTH_LAND.y + 4.6,
      EARTH_LAND.z + Math.cos(a) * radius
    );
    lookCur.lerp(EARTH_LAND, 0.12);
    camera.lookAt(lookCur);
    plane.prop.rotation.z += 0.6;
    if (k >= 1) break;
    await frame();
  }

  sparkleBurst(EARTH_LAND.x, EARTH_LAND.y + 2, EARTH_LAND.z, '#ffe9a8', 20, 2.2);
  banner('Home on Earth!', 'good', 2000);
  await sleep(700);
  void p;
}

function revealEarth(){
  if (earth.group.visible) return;
  earth.group.visible = true;
  const targetY = EARTH_POS.y;
  const t0 = performance.now();
  (async () => {
    while (true){
      const k = Math.min(1, (performance.now() - t0) / beat(2600));
      const e = easeOut(k);
      earth.group.position.y = targetY - 70 * (1 - e);
      earth.group.scale.setScalar(0.82 + 0.18 * e);
      if (k >= 1) break;
      await frame();
    }
  })();
}

/* ── result ──────────────────────────────────────────────── */
function showResult(winnersIn){
  // one winner, two winners who shared a box, or nobody at all
  const winners = (Array.isArray(winnersIn) ? winnersIn : winnersIn ? [winnersIn] : []).filter(Boolean);
  const winner = winners[0] || null;
  state.phase = 'over';
  state.activeCol = null;
  state.busy = true;
  state.cutscene = false;
  clearPrompt();
  setMarker(null);
  endPowerUI();
  setPhase('GAME OVER');
  renderPowers();

  if (winners.length){
    winners.forEach((w) => {
      setHeroMode(w.rig, 'cheer');
      w.rig.root.visible = true;
      w.shadow.visible = true;
    });
    $('#resTrophy').textContent = winners.length > 1 ? '🏆🏆' : '🏆';
    $('#resName').textContent = winners.map((w) => w.name).join(' + ');
    if (endKind === 'house'){
      $('#resSub').textContent = 'raced down the right path and reached the house first!';
    } else if (endKind === 'lucky'){
      $('#resSub').textContent = 'nobody found the house — won the lucky shuffle!';
    } else if (endKind === 'fight'){
      $('#resSub').textContent = 'nobody found the house — pushed everyone off and won the fight!';
    } else if (endKind === 'solo'){
      $('#resSub').textContent = 'nobody else found a plane — #1 flew home to Earth!';
    } else {
      $('#resSub').textContent = winners.length > 1
        ? 'both picked the plane box — two winners reached Earth!'
        : 'picked the plane box and flew home to Earth!';
    }
  } else {
    $('#resTrophy').textContent = '☁️';
    $('#resName').textContent = endKind === 'house' ? 'Nobody found it' : 'Nobody home';
    $('#resSub').textContent = endKind === 'house'
      ? 'nobody chose the way to the house.'
      : 'everyone fell off the bridge.';
  }

  $('#resRows').innerHTML = state.players.map((p) => {
    const win = winners.some((w) => w.id === p.id);
    const note = win
      ? (endKind === 'house' ? '🏠 House' : endKind === 'lucky' ? '🍀 Lucky' : endKind === 'fight' ? '💥 Fight' : '🏆 Home')
      : p.across
        ? 'Crossed'
        : `Step ${p.step}/${COLS}`;
    return `<div class="res-row${win ? ' win' : ''}"><span class="dot" style="background:${p.tint}"></span>${escapeHtml(p.name)}<b>${note}</b></div>`;
  }).join('');

  renderCards();
  show('result');
}

/* ── setup screens ───────────────────────────────────────── */
function renderCounts(){
  $('#counts').innerHTML = [2, 3, 4, 5, 6].map((n) =>
    `<button data-n="${n}" class="${state.count === n ? 'sel' : ''}">${n}</button>`
  ).join('');
  $('#counts').querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      state.count = Number(b.dataset.n);
      renderCounts();
      renderRoster();
    };
  });
}

/* names are typed by the teacher and remembered on this device */
const NAME_KEY = 'gpa.sky.names.v1';
function loadNames(){
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(NAME_KEY) || '[]'); } catch (err) { saved = []; }
  state.names = HEROES.map((h, i) => {
    const v = Array.isArray(saved) ? saved[i] : null;
    return typeof v === 'string' && v.trim() ? v.trim().slice(0, 14) : h.name;
  });
}
function saveNames(){
  try { localStorage.setItem(NAME_KEY, JSON.stringify(state.names)); } catch (err) { /* private mode */ }
}

function renderRoster(){
  $('#roster').innerHTML = HEROES.map((h, i) =>
    `<label class="rc${i < state.count ? '' : ' off'}">`
    + `<span class="dot" style="background:${h.tint}"></span>`
    + `<input data-i="${i}" maxlength="14" spellcheck="false" value="${escapeHtml(state.names[i] || h.name)}" aria-label="Player ${i + 1} name">`
    + '</label>'
  ).join('');
  $('#roster').querySelectorAll('input').forEach((inp) => {
    inp.addEventListener('input', () => {
      state.names[Number(inp.dataset.i)] = inp.value.slice(0, 14);
      saveNames();
    });
  });
}

/* ── game start ──────────────────────────────────────────── */
function startGame(){
  clearPlayers();
  state.players = HEROES.slice(0, state.count).map((h, i) => {
    const typed = (state.names[i] || '').trim();
    return makePlayer(h, i, typed || h.name);
  });

  // Every field is the same 3 x 6 grid, however many players are on the sky:
  // three lanes wide, six rows deep.
  const lanes = 3;
  state.lanes = lanes;
  buildBridge(lanes);
  // ONE bridge for everyone, fixed before the game starts: the same safe tile in every row
  // for all players (e.g. 1 3 2 2 2 3 2), and a tile that breaks stays broken for the rest
  const bridge = makeDeck(lanes, state.difficulty);
  state.bridgePattern = bridge.safe.map((r) => r[0]);
  state.players.forEach((p) => { const own = makeDeck(lanes, state.difficulty); own.safe = bridge.safe; own.broken = bridge.broken; p.deck = own; });

  state.players.forEach((p, i) => {
    const spot = waitSpot(i, state.players.length);
    p.rig.root.position.copy(spot);
    p.target.copy(spot);
    p.yaw = 0;
    p.shadow.visible = true;
    p.tag.visible = true;
  });

  crates.forEach((c) => {
    paintCrate(c);
    c.group.visible = false;
    c.group.scale.setScalar(1);
    c.group.position.y = 0.85;
  });
  ways.forEach((w) => {
    w.group.visible = false;
    w.group.scale.setScalar(1);
    w.phase = 'idle';
    resetWay(w);
  });
  if (waysLawn) waysLawn.visible = false;
  state.waysHouse = null;
  if (houseNode){ houseNode.visible = true; houseNode.position.x = 0; }
  state.houseCast = null;
  state.finders = [];
  endKind = 'plane';
  state.finale = false;
  state.chooser = null;
  state.arrivals = [];
  state.crossOrder = [];
  state.waysPicker = null;
  state.houseWay = rndInt(3);
  /* a fresh shuffle of the three ways at the start of every game */
  state.lastHouseWay = -1;
  dealHouseWays();
  state.players.forEach((p) => { p.cratePick = null; p.wayPick = null; p.rank = 0; });
  plane.group.visible = false;
  plane.group.scale.setScalar(1);
  plane.group.rotation.set(0, 0, 0);
  state.showHome = false;
  state.showField = true;
  state.runWay = null; state.runOne = null; state.runSide = 0;
  state.fight = null;
  bridgeSide(true);
  setMystery(0);
  trail.live = false;
  earth.group.visible = false;
  earth.group.position.copy(EARTH_POS);
  earth.group.scale.setScalar(1);

  hide('home');
  hide('result');
  hudEl.classList.add('on');
  sunOver(-30);

  state.phase = 'bridge';
  state.turn = 0;
  state.busy = false;
  state.activeCol = 0;
  state.paintedFor = null;
  state.hint = null;
  state.cutscene = false;
  state.planeCrate = rndInt(CRATE_POOL);
  state.crateRound = 0;
  state.visibleCrates = [];
  state.cratesOpen = false;
  state.crateDrop = false;
  state.picking = null;
  state.pickFocus = null;
  clearPickRings();
  endPowerUI();
  state.camMode = 'bridge';
  state.follow = state.players[0];

  setPhase('CROSS THE BRIDGE');
  renderCards();
  renderPowers();
  banner(`${state.players[0].name} starts!`, 'info', 1500);
  snapCamera();
  setTimeout(() => beginTurn(), beat(700));
}

/* ── input ───────────────────────────────────────────────── */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let hoverTile = null;
let hoverCrate = null;
let hoverWay = null;
let endKind = 'plane';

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

function crateUnder(event){
  aim(event);
  const hits = raycaster.intersectObjects(crateHits, false);
  for (const hit of hits){
    const id = hit.object.userData.crate;
    const crate = crates[id];
    // A box another player already chose can still be chosen again — sharing a
    // box is exactly how two players both get to Earth.
    if (crate && crate.group.visible && !crate.wrong) return crate;
  }
  return null;
}

function wayUnder(event){
  aim(event);
  const hits = raycaster.intersectObjects(wayHits, false);
  for (const hit of hits){
    const id = hit.object.userData.way;
    const way = ways[id];
    if (way && way.group.visible) return way;
  }
  return null;
}

canvas.addEventListener('pointerdown', (event) => {
  if (state.picking){ pickUnder(event); return; }
  if (state.busy) return;
  if (state.phase === 'bridge'){
    const tile = tileUnder(event);
    if (tile) attempt(tile);
  } else if (state.phase === 'search'){
    const crate = crateUnder(event);
    if (crate) openCrate(state.chooser, crate);
  } else if (state.phase === 'ways'){
    const way = wayUnder(event);
    if (way) chooseWay(way);
  }
});

canvas.addEventListener('pointermove', (event) => {
  if (state.picking){
    hoverTile = null;
    hoverCrate = null;
    canvas.style.cursor = pickAt(event.clientX, event.clientY) ? 'pointer' : 'default';
    return;
  }
  if (state.phase === 'bridge' && !state.busy){
    hoverTile = tileUnder(event);
    hoverCrate = null;
    canvas.style.cursor = hoverTile ? 'pointer' : 'default';
  } else if (state.phase === 'search' && !state.busy){
    hoverCrate = crateUnder(event);
    hoverTile = null;
    hoverWay = null;
    canvas.style.cursor = hoverCrate ? 'pointer' : 'default';
  } else if (state.phase === 'ways' && !state.busy){
    hoverWay = wayUnder(event);
    hoverTile = null;
    hoverCrate = null;
    canvas.style.cursor = hoverWay ? 'pointer' : 'default';
  } else {
    hoverTile = null;
    hoverCrate = null;
    hoverWay = null;
    canvas.style.cursor = 'default';
  }
});

canvas.addEventListener('pointerleave', () => {
  hoverTile = null;
  hoverCrate = null;
  hoverWay = null;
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
  renderer.setPixelRatio(prNow);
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
  const rawDt = (now - lastT) / 1000;
  const dt = Math.min(0.05, rawDt);
  lastT = now;
  if (rawDt < 0.5 && !document.hidden) trackPerf(rawDt);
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
    const k = Math.min(1, pf.t / (0.9 * PACE));
    pf.group.scale.setScalar(0.6 + k * 2.6);
    pf.group.children.forEach((c) => { c.material.opacity = 0.75 * (1 - k); });
    if (k >= 1){
      scene.remove(pf.group);
      pf.group.children.forEach((c) => { c.geometry.dispose(); c.material.dispose(); });
      puffs.splice(i, 1);
    }
  }

  for (let i = sparks.length - 1; i >= 0; i--){
    const s = sparks[i];
    s.t += dt;
    s.vy -= 6.5 * dt;
    s.m.position.x += s.vx * dt;
    s.m.position.y += s.vy * dt;
    s.m.position.z += s.vz * dt;
    s.m.rotation.y += s.spin * dt;
    const k = clamp(s.t / s.life, 0, 1);
    s.m.material.opacity = 1 - k;
    s.m.scale.setScalar((0.06 + 0.1 * (1 - k)) * (1 - k * 0.4));
    if (k >= 1){
      scene.remove(s.m);
      s.m.material.dispose();
      sparks.splice(i, 1);
    }
  }

  for (let i = rings.length - 1; i >= 0; i--){
    const r = rings[i];
    r.t += dt;
    const k = Math.min(1, r.t / (0.75 * PACE));
    const s = 1 + k * 3.2;
    r.m.scale.set(s, s, s);
    r.m.material.opacity = 0.85 * (1 - k);
    if (k >= 1){
      scene.remove(r.m);
      r.m.geometry.dispose();
      r.m.material.dispose();
      rings.splice(i, 1);
    }
  }

  updateTurnChip();

  state.players.forEach((p) => {
    if (p.seat != null && p.rig.root.visible){
      p.rig.root.position.copy(seatWorld(p.seat));
      p.rig.root.quaternion.copy(plane.group.quaternion).multiply(FACE_NOSE);
      p.shadow.visible = false;
      p.tag.visible = false;
      updateHeroRig(p.rig, dt * 0.46);
      return;
    }
    if (!p.rig.root.visible){
      p.shadow.visible = false;
      p.tag.visible = false;
      return;
    }
    p.shadow.visible = true;
    updateHeroRig(p.rig, dt * 0.46);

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
    if (p.rig.root.position.y < -0.4) p.shadow.visible = false;
    p.shadow.material.opacity = 0.32 * clamp(1 - p.rig.root.position.y * 0.12, 0.2, 1);
    p.tag.visible = p !== state.follow && p.rig.root.visible;
    p.tag.position.set(p.rig.root.position.x, p.rig.root.position.y + 2.2, p.rig.root.position.z);
    if (p.marker.visible){
      const s = 1 + Math.sin(elapsed * 3.6) * 0.08;
      p.marker.scale.set(s, s, 1);
    }
  });

  const active = activePlayer();
  const live = (state.phase === 'bridge' || state.phase === 'search') && !state.busy;
  const liveRow = live && active ? active.step : -1;
  const pulse = 0.3 + Math.sin(elapsed * 4) * 0.18;
  tiles.forEach((row) => row.forEach((t) => {
    if (t.fallen || !t.group.visible) return;
    const lit = t.col === liveRow;
    const glow = t.reveal ? 0.16 + Math.sin(elapsed * 3 + t.col) * 0.06 : lit ? pulse * 0.9 + 0.3 : 0.08;
    t.mat.emissiveIntensity = glow + (lit && t === hoverTile ? 0.6 : 0);
    t.mat.emissive.copy(lit ? COL_LIT : t.powerTint ? tintColor(t.powerTint) : t.reveal ? COL_SAFE : LANE_GLOW[t.lane]);
    t.mat.color.copy(lit ? COL_LIT : t.powerTint ? tintColor(t.powerTint) : t.reveal ? COL_SAFE_BASE : LANE_GLOW[t.lane]);
    t.capMat.color.copy(lit ? COL_CAP_LIT : t.powerTint ? tintColor(t.powerTint, 0.72) : t.reveal ? COL_CAP_SAFE : LANE_TOP_GLOW[t.lane]);
    const want = lit && t === hoverTile ? 1.06 : 1;
    const s = t.group.scale.x + (want - t.group.scale.x) * Math.min(1, dt * 12);
    if (!t.reveal) t.group.scale.setScalar(s);
    if (!state.busy) t.group.position.y = lit ? 0.16 + Math.sin(elapsed * 3.4 + t.col) * 0.05 : 0;
    if (t.badge.visible) t.badge.position.y = 1.35 + Math.sin(elapsed * 2.4 + t.col) * 0.12;
  }));

  if (state.picking){
    pickRings.forEach(({ ring, beam }, i) => {
      const s = 1 + Math.sin(elapsed * 4.2 + i) * 0.11;
      ring.scale.set(s, s, 1);
      ring.rotation.z = elapsed * 1.6;
      ring.material.opacity = 0.55 + Math.sin(elapsed * 5 + i) * 0.28;
      beam.rotation.y = elapsed * 0.9;
      beam.material.opacity = 0.13 + Math.sin(elapsed * 3.2 + i) * 0.07;
      beam.position.set(ring.position.x, 1.75, ring.position.z);
    });
  }

  crates.forEach((c, i) => {
    if (!c.group.visible || state.crateDrop || state.busy) return;
    const on = state.phase === 'search' && !!state.chooser;
    const near = on && c === hoverCrate;
    c.group.position.y = 0.85 + (near ? 0.16 : 0) + (on ? Math.sin(elapsed * 1.6 + i * 1.4) * 0.06 : 0);
    c.group.rotation.y = near ? Math.sin(elapsed * 1.4) * 0.06 : Math.sin(elapsed * 0.7 + i) * 0.04;
    c.ring.material.opacity = on ? 0.35 + Math.sin(elapsed * 3 + i) * 0.16 : 0.16;
    c.ring.rotation.z += dt * 0.4;
    c.badge.position.y = 1.62 + Math.sin(elapsed * 2.2 + i) * 0.09;
    c.badge.scale.setScalar(near ? 1.15 : 0.95);
    if (c.gem) c.gem.rotation.y += dt * 1.5;
    if (c.halo) c.halo.material.opacity = (c.opened ? 0.2 : 0.48) + Math.sin(elapsed * 2.4 + i) * 0.1;
  });

  ways.forEach((w, i) => {
    if (!w.group.visible) return;
    const on = state.phase === 'ways' && !state.busy;
    w.ring.material.opacity = on ? 0.32 + Math.sin(elapsed * 3 + i) * 0.16 : 0.22;
    w.ring.rotation.z += dt * 0.5;
    w.badge.position.y = 5.45 + Math.sin(elapsed * 2.2 + i) * 0.12;
    if (on) w.badge.scale.setScalar(w === hoverWay ? 1.55 : 1.35);
    if (w.curtain.scale.y > 0.05){
      w.curtain.material.opacity = (w.pickers.length ? 0.86 : 0.74) + Math.sin(elapsed * 1.8 + i) * 0.06;
    }
    if (w.phase !== 'open' && w.phase !== 'dim'){
      w.glow.material.opacity = (w.pickers.length ? 0.45 : 0.22) + Math.sin(elapsed * 2.1 + i) * 0.08;
    }
    w.lanterns.forEach((l, k) => { l.scale.setScalar(1 + Math.sin(elapsed * 2.6 + i + k) * 0.09); });
    if (w.column.visible) w.column.rotation.y += dt * 0.7;
    if (w.mist && w.mist.visible) w.mist.position.y = 2.4 + Math.sin(elapsed * 1.3 + i) * 0.18;
  });

  for (let i = twisters.length - 1; i >= 0; i--){
    const w = twisters[i];
    w.t += dt;
    const k = Math.min(1, w.t / w.life);
    w.group.rotation.y += dt * 10 * (1 - k * 0.35);
    w.group.scale.set(1 + k * 0.45, 1 + k * 0.3, 1 + k * 0.45);
    w.bits.forEach((b) => {
      b.a += b.spin * dt;
      const r = b.r * (1 + k * 0.55);
      b.m.position.set(Math.cos(b.a) * r, b.y0 + k * 2.7 * b.rise, Math.sin(b.a) * r);
      b.m.material.opacity = 1 - k;
    });
    w.blades.forEach((m) => { m.material.opacity = m.userData.o * (1 - k); });
    if (k >= 1){
      scene.remove(w.group);
      w.group.traverse((c) => { if (c.isMesh){ c.material.dispose(); } });
      twisters.splice(i, 1);
    }
  }

  const bridgeView = state.phase === 'bridge' && state.camMode !== 'home' && !state.finale;
  farWorld.visible = !bridgeView;
  bridgeScenery.endIsle.visible = bridgeView && !state.homeStage;
  homeWorld.visible = !!state.showHome;
  planeWorld.visible = state.showField !== false;
  if (trail.live) trail.tick(dt);
  if (plane.group.visible) plane.prop.rotation.z += dt * 9;
  if (earth.group.visible) earth.globe.rotation.y += dt * 0.03;

  if (!state.cutscene) updateCamera(dt, elapsed);
  renderer.render(scene, camera);
}

/* ── boot ────────────────────────────────────────────────── */
/* the sky keeps only the far-away scenery clouds: nothing drifts near the
   bridge, so no weather ever crosses the path or hides a tile */
buildSky();
scene.add(island(START_R, START_Z, '#8fdc4c'));
{
  const edgeLine = new THREE.Mesh(new THREE.TorusGeometry(START_R - 0.45, 0.13, 10, 120), mat('#f4d92c', { rough: 0.6 }));
  edgeLine.rotation.x = -Math.PI / 2;
  edgeLine.position.set(0, 0.02, START_Z);
  scene.add(edgeLine);
}
/* round bushes and grey rocks at the lawn's corners, as in the picture */
[[-6.9, -1.6, 1.0], [6.9, -1.4, 1.0], [-7.4, 1.2, 0.8], [7.3, 1.5, 0.85]].forEach(([x, z, s]) => {
  const g = new THREE.Group();
  [[0, 0.5, 0, 0.75], [-0.7, 0.4, 0.2, 0.55], [0.7, 0.4, 0.1, 0.58], [0.1, 0.95, 0, 0.5]].forEach(([bx, by, bz, r], i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat(['#4fae30', '#5fc03a', '#6dcb45', '#59b836'][i], { rough: 0.9 }));
    m.position.set(bx, by, bz);
    m.castShadow = true;
    g.add(m);
  });
  g.position.set(x, 0, z + START_Z);
  g.scale.setScalar(s);
  scene.add(g);
});
[[-5.4, -3.6, 0.9], [5.6, -3.4, 1.0], [-6.2, -0.2, 0.6]].forEach(([x, z, s]) => scene.add(greyRock(x, z + START_Z, s)));

const farIsland = slabGround(FIELD_W, FAR_DEPTH, FAR_FRONT - FAR_DEPTH / 2, '#86b862');
/* trees along the back and both sides, leaving the middle clear for the boxes and the plane */
[[-11.5, 9.5, 1.0], [-15.5, 4.5, 1.1], [-20, 8, 1.2], [-26, 2, 1.15], [-31, 9, 1.25], [-38, 4, 1.2], [-46, 8, 1.3],
 [16.5, 4, 1.05], [21, 9.5, 1.2], [27, 3, 1.15], [33, 8.5, 1.25], [40, 4, 1.2], [47, 9, 1.3],
 [-7, -11.5, 1.0], [-10.5, -12, 0.9], [10, -11.2, 1.0], [15, -11, 1.1], [-17, -10.5, 1.1], [24, -11.5, 1.2], [-28, -11, 1.2]
].forEach(([x, z, s]) => {
  farIsland.add(pineTree(x, z, s));
});
[[-9, 11.6, 1.1], [13, 11.2, 1.0], [-23, 11.4, 1.2], [30, 11.6, 1.2], [11.5, -8.5, 0.9]].forEach(([x, z, s]) => {
  farIsland.add(bush(x, z, s));
});
scene.add(farIsland);

buildBridge(3);
/* everything on the bridge side, so the house stage can show its own ground only */
scene.children.forEach((o) => { if (!o.isLight && o !== skyDome && o !== sun.target && !drifters.includes(o) && o !== farIsland) o.userData.bridgeSide = true; });
const farStart = new Set(scene.children);
/* the house island: hidden until the plane brings the crew there */
buildHome();
buildWays();
buildWaysLawn();
const homeWorld = new THREE.Group();
scene.children.filter((o) => !farStart.has(o)).forEach((o) => homeWorld.add(o));
scene.add(homeWorld);
/* the plane field: its pad, the boxes, and a sea of cloud behind it */
const fieldStart = new Set(scene.children);
buildPlanePad();
buildCrates();
buildFieldClouds();
const planeWorld = new THREE.Group();
scene.children.filter((o) => !fieldStart.has(o)).forEach((o) => planeWorld.add(o));
planeWorld.add(farIsland);
scene.add(planeWorld);
const plane = buildPlane();
plane.group.rotation.order = 'YXZ';
const earth = buildEarth();
const stars = buildStars();
const trail = buildTrail();
/* everything past the bridge's end island lives in one group, hidden while the
   bridge is played: the camera sees only the bridge, its island and the sky */
const farWorld = new THREE.Group();
scene.children.filter((o) => !farStart.has(o) && !o.userData.bridgeSide).forEach((o) => farWorld.add(o));
drifters.filter((d) => d.userData.spin != null).forEach((d) => farWorld.add(d));
scene.add(farWorld);
const sceneryStart = new Set(scene.children);
const bridgeScenery = buildBridgeScenery();
scene.children.forEach((o) => { if (!sceneryStart.has(o)) o.userData.bridgeSide = true; });

loadNames();
renderCounts();
renderRoster();
resize();
tick();


/* a small hook for automated play-tests; the game never reads it */
window.__sky = { state, tiles, crates, ways, attempt, openCrate, chooseWay };
