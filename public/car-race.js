/* ══════════════════════════════════════════════════════════════════
   CAR RACE — up to 6 players, 12 cars, 6 maps.
   Every gate is a wall of doors, one per lane (painted "?" walls, ice
   blocks, walls of fire or wooden crates): tap a door. Behind the painted
   walls traps hide a hazard (cutters, hammers, spikes, fire, crusher). Pick a lane: a clear
   lane drives you on to the next gate, a hazard costs 15–18 % power and
   keeps you behind. First car over the finish line wins.
   ══════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const $ = (s) => document.querySelector(s);
const QS = new URLSearchParams(location.search);

/* ── data ─────────────────────────────────────────────────────────── */
const CARS = [
  { id: 'ferrari-f40', name: 'Ferrari F40', credit: '“Ferrari f40” by Black Snow · CC BY 4.0' },
  { id: 'lamborghini-aventador', name: 'Lamborghini', credit: '“Lamborghini Aventador SVJ SDC ( FREE )” by SDC PERFORMANCE · CC BY 4.0' },
  { id: 'porsche-911-gt3', name: 'Porsche 911', credit: '“Porsche 911 GT3” by ChevroletSS · CC BY 4.0' },
  { id: 'bmw-m4', name: 'BMW M4', credit: '“BMW m4 CSL 2023” by Black Snow · CC BY 4.0' },
  { id: 'ford-mustang', name: 'Mustang', credit: '“Ford Mustang Shelby GT500” by Jiaxing · CC BY 4.0' },
  { id: 'nissan-gtr', name: 'Nissan GT-R', credit: '“Nissan Skyline GTR r35” by Black Snow · CC BY 4.0' },
  { id: 'mclaren-720s', name: 'McLaren 720S', credit: '“2017 McLaren 720s LB★WORKS” by Ddiaz Design · CC BY 4.0' },
  { id: 'toyota-supra', name: 'Toyota Supra', credit: '“Toyota Supra mk4” by Black Snow · CC BY 4.0' },
  { id: 'land-rover-defender', name: 'Defender', credit: '“2021 Land Rover Defender 110” by David_Holiday · CC BY 4.0' },
  { id: 'lamborghini-urus', name: 'Urus', credit: '“2019_Lamborghini_Urus_LOW” by desins · CC BY 4.0' },
  { id: 'mercedes-g-wagon', name: 'G-Wagon', credit: '“Mercedes-Benz G-Class G63 AMG” by pranav27 · CC BY 4.0' },
  { id: 'tesla-model-3', name: 'Tesla', credit: '“Tesla M3 model” by wintrez · CC BY 4.0' },
];
CARS.forEach((c) => { c.url = `/models/cars-race/${c.id}.glb`; c.img = `/images/race-cars/${c.id}.png?v=2`; });

const COLORS = ['#2f7cf6', '#ef4444', '#16a34a', '#f59e0b', '#9333ea', '#ec4899'];
const MAPS = [
  { id: 'bridge', name: 'Sea Bridge' },
  { id: 'city', name: 'City' },
  { id: 'desert', name: 'Desert' },
  { id: 'snow', name: 'Snow Hills' },
  { id: 'jungle', name: 'Jungle' },
  { id: 'beach', name: 'Beach' },
];

const NG_MAX = 9;
let NG = 7;              // levels (gates) before the finish: Easy 9, Hard 7
const GAP = 150;         // a long run of open road between levels
const X0 = 40;           // first gate
// Easy: 3 doors (2 traps), 9 levels. Hard: 4 doors (3 traps), 7 levels. Set before a world is built.
// a wide road: 22 across, lanes between the white edge lines at ±9.6
const ROAD_W = 22, RH = ROAD_W / 2, EDGE = 9.6;
let LANES = 4, LANE = 2 * EDGE / 4;
let FINX = X0 + (NG - 1) * GAP + 42, PODX = FINX + 95;
function setLanes(n) { LANES = n; LANE = 2 * EDGE / n; NG = n === 3 ? 9 : 7; FINX = X0 + (NG - 1) * GAP + 42; PODX = FINX + 95; }
const ROAD_START = -90, ROAD_END = X0 + (NG_MAX - 1) * GAP + 42 + 175, ROAD_LEN = ROAD_END - ROAD_START;
const gateX = (i) => X0 + i * GAP;
const laneZ = (i) => (i - (LANES - 1) / 2) * LANE;

/* ── saved setup ──────────────────────────────────────────────────── */
const SAVE_KEY = 'gp-car-race-v1';
const setup = Object.assign({ count: 2, names: [], cars: [0, 1, 2, 3, 4, 5], map: 0, mode: 'easy' }, (() => {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; }
})());
for (let i = 0; i < 6; i++) if (!setup.names[i]) setup.names[i] = 'Player ' + (i + 1);
const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(setup)); } catch (e) { /* private mode */ } };

/* ── renderer ─────────────────────────────────────────────────────── */
const stage = $('#stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: QS.has('thumb') || QS.has('shot') });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
stage.appendChild(renderer.domElement);
const gl = renderer.getContext();
const dbg = gl.getExtension('WEBGL_debug_renderer_info');
const GPU = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
const WEAK = /mali|powervr|adreno[^0-9]*[2-6]\d\d|intel.*(hd|uhd)|swiftshader|llvmpipe|software|videocore/i.test(GPU) || (navigator.hardwareConcurrency || 8) <= 4;

const MAXANISO = Math.min(16, renderer.capabilities.getMaxAnisotropy() || 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(52, 1, 0.3, 1000);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

// sharp first: full device resolution (up to 2x; 1.5x on weak chips). Only if the
// game keeps running really slow for several seconds does it step down once in a
// while, and never below the screen's own pixels, so it never turns blurry and
// never flips back and forth (each change costs a hitch)
const DPR = devicePixelRatio || 1;
const PR_MAX = Math.min(DPR, WEAK ? 1.5 : 2), PR_MIN = Math.min(PR_MAX, 1);
let prNow = PR_MAX;
const perf = { t: 0, n: 0, slow: 0, calm: 0 };
function trackPerf(rawDt) {
  if (perf.calm > 0) { perf.calm -= rawDt; return; }
  perf.t += rawDt; perf.n++;
  if (perf.t < 2) return;
  const fps = perf.n / perf.t; perf.t = 0; perf.n = 0;
  perf.slow = fps < 38 ? perf.slow + 1 : 0;
  if (perf.slow >= 2 && prNow > PR_MIN) { prNow = Math.max(PR_MIN, prNow - 0.25); perf.slow = 0; perf.calm = 3; resize(); }
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(prNow);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 1 ? 70 : 52;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

/* ── little helpers ───────────────────────────────────────────────── */
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8, metalness: 0 }, o));
const flat = (o = {}) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.9, flatShading: true }, o));
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAXANISO;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
const M4 = (x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

/* one geometry, many coloured parts → a single draw call when instanced */
function prefab(parts) {
  const geos = parts.map(([geo, color, m]) => {
    let g = geo.clone(); if (m) g.applyMatrix4(m);
    g = g.index ? g.toNonIndexed() : g;
    g.deleteAttribute('uv');
    const col = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  });
  const out = mergeGeometries(geos); out.computeVertexNormals();
  return out;
}
function instances(geo, mat, list) {
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((m, i) => im.setMatrixAt(i, m));
  im.instanceMatrix.needsUpdate = true;
  return im;
}
/* spots beside the road: x along the track, z away from it */
function scatter(r, n, zMin, zMax, both = true, side = 1) {
  const out = [];
  n = Math.round(n * ROAD_LEN / 484);   // same density however long the track is
  for (let i = 0; i < n; i++) {
    const s = both ? (r() < 0.5 ? -1 : 1) : side;
    out.push({ x: ROAD_START - 40 + r() * (ROAD_LEN + 120), z: s * (zMin + 3.5 + r() * (zMax - zMin)), s: 0.7 + r() * 0.7, ry: r() * Math.PI * 2 });
  }
  return out;
}

/* ── world ────────────────────────────────────────────────────────── */
let world = null;          // everything of the current map
let gates = [];            // per gate: { x, shutters: [] }
let obstacleGroup = null, obstacleTick = [];
const animated = [];       // per-frame updaters for the map (water, flags)

function skyDome(top, mid, bottom) {
  const geo = new THREE.SphereGeometry(950, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top, mid, bottom; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0. ? mix(mid, top, pow(clamp(h*2.8,0.,1.), .65)) : mix(mid, bottom, clamp(-h*4.,0.,1.)); gl_FragColor = vec4(c,1.); }',
  });
  const m = new THREE.Mesh(geo, mat); m.position.x = 150; m.renderOrder = -10; m.frustumCulled = false;
  m.onBeforeRender = (r, sc, cam) => { m.position.set(cam.position.x, 0, cam.position.z); };
  return m;
}

function roadTexture(base, line = '#ffffff') {
  return canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    const r = rng(7);
    for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${0.03 + r() * 0.05})`; x.fillRect(r() * w, r() * h, 2, 2); }
    const vy = (z) => (z + RH) / ROAD_W * h;   // texture v runs across the road
    x.fillStyle = line;
    [-EDGE, EDGE].forEach((z) => x.fillRect(0, vy(z) - 5, w, 10));
    for (let k = 1; k < LANES; k++) { const z = -EDGE + k * LANE; for (let u = 0; u < w; u += 128) x.fillRect(u, vy(z) - 3.5, 70, 7); }
  }, true);
}

function buildRoad(o) {
  const g = new THREE.Group();
  const tex = roadTexture(o.road || '#5d636d', o.line);
  tex.repeat.set(ROAD_LEN / 16, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_LEN, ROAD_W), std(0xffffff, { map: tex, roughness: 0.85 }));
  road.rotation.x = -Math.PI / 2; road.position.set(ROAD_START + ROAD_LEN / 2, 0.02, 0);
  g.add(road);
  // start line and finish line: checkered strips across the road
  const checks = canvasTex(256, 64, (x, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 16, j * 16, 16, 16); } });
  [FINX].forEach((px) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2.4, ROAD_W), std(0xffffff, { map: checks }));
    s.rotation.x = -Math.PI / 2; s.position.set(px, 0.03, 0); g.add(s);
  });
  // the finish arch
  const archMat = std('#ffffff', { roughness: 0.4 });
  [-RH - 1.4, RH + 1.4].forEach((z) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 9, 0.9), archMat); p.position.set(FINX, 4.5, z); g.add(p); });
  const banner = canvasTex(1024, 128, (x, w, h) => {
    for (let i = 0; i < 64; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 16, j * 16, 16, 16); }
    x.fillStyle = '#ff3b30'; x.fillRect(200, 14, 624, 100);
    x.fillStyle = '#fff'; x.font = '900 84px Onest, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('FINISH', 512, 68);
  });
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.4, ROAD_W + 3.7), [archMat, archMat, archMat, archMat, std(0xffffff, { map: banner }), std(0xffffff, { map: banner })]);
  b.position.set(FINX, 8.6, 0); g.add(b);
  // the start arch
  const sb = canvasTex(1024, 128, (x, w, h) => {
    x.fillStyle = '#1e88e5'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff'; x.font = '900 84px Onest, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('START', 512, 68);
  });
  [-RH - 1.4, RH + 1.4].forEach((z) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 8, 0.7), archMat); p.position.set(10, 4, z); g.add(p); });
  const sbm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.8, ROAD_W + 3.4), [archMat, archMat, archMat, archMat, std(0xffffff, { map: sb }), std(0xffffff, { map: sb })]);
  sbm.position.set(10, 7.8, 0); g.add(sbm);
  return g;
}

/* ── the walls in every gate: one door per lane ───────────────────────
   Each gate gets a look for the race: painted "?" walls, ice blocks,
   walls of fire or wooden crates. A safe door: the car smashes or drives
   through it. A trap door: the car is hit (a hazard, solid ice, the fire
   flares, the crate is TNT). */
const SHUTTER_COLS = ['#f0302e', '#ffbd0a', '#1e88e5', '#22a855'];
const GATE_STYLES = ['color', 'ice', 'fire', 'crate'];
const BH = 5.3;                       // door height: wide, nearly square doors
const doorW = () => LANE - 0.24;
const texW = () => Math.round(512 * doorW() / BH / 8) * 8;
const FONT = 'Onest, "Segoe UI", system-ui, sans-serif';
let doorCache = {}, fontAtBuild = false;
function cacheFor() {
  const ok = document.fonts ? document.fonts.check(`900 40px Onest`) : true;
  if (ok && !fontAtBuild) { doorCache = {}; }
  fontAtBuild = ok;
  return doorCache[LANES] || (doorCache[LANES] = {});
}
function bigNumber(x, n, cx, cy, size, fill, stroke, sw) {
  x.font = `900 ${size}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.lineWidth = sw + 8; x.strokeStyle = 'rgba(10,30,60,.25)'; x.strokeText(String(n), cx, cy + 8);
  x.lineWidth = sw; x.strokeStyle = stroke; x.strokeText(String(n), cx, cy);
  x.fillStyle = fill; x.fillText(String(n), cx, cy);
}
function shutterMat(l) {
  const C = cacheFor();
  if (!C.color) C.color = SHUTTER_COLS.map((c, i) => std(0xffffff, { roughness: 0.55, map: canvasTex(texW(), 512, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, new THREE.Color(c).offsetHSL(0, 0, 0.04).getStyle()); gr.addColorStop(1, new THREE.Color(c).multiplyScalar(0.84).getStyle());
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const sh = x.createLinearGradient(0, 0, w, 0); sh.addColorStop(0, 'rgba(0,0,0,.12)'); sh.addColorStop(0.1, 'rgba(0,0,0,0)'); sh.addColorStop(0.9, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.14)');
    x.fillStyle = sh; x.fillRect(0, 0, w, h);
    const ow = Math.min(w * 0.44, 104);
    x.fillStyle = 'rgba(0,0,0,.12)'; x.beginPath(); x.ellipse(w / 2, 150, ow, 72, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(w / 2, 144, ow, 72, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = c; x.font = `900 122px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), w / 2, 150);
    bigNumber(x, '?', w / 2, 318, 150, '#ffffff', 'rgba(0,0,0,.22)', 10);
  }) }));
  return C.color[l];
}
function iceMats() {
  const C = cacheFor();
  if (C.ice) return C.ice;
  const face = [0, 1, 2, 3].map((i) => new THREE.MeshBasicMaterial({ map: canvasTex(texW(), 512, (x, w, h) => {
    const r = rng(91 + i * 13);
    const gr = x.createLinearGradient(0, 0, w * 0.35, h); gr.addColorStop(0, '#bdeeff'); gr.addColorStop(0.4, '#6fcdf6'); gr.addColorStop(1, '#2f9be0');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    // facets and light streaks inside the ice
    for (let k = 0; k < 16; k++) { x.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.16})`; x.beginPath(); const px = r() * w, py = 60 + r() * h; x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * w * 0.8, py + (r() - 0.5) * 180); x.lineTo(px + (r() - 0.5) * w * 0.8, py + (r() - 0.5) * 180); x.fill(); }
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2.5;
    for (let k = 0; k < 5; k++) { let px = r() * w, py = 90 + r() * (h - 160); x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 4; s++) { px += (r() - 0.5) * 90; py += 20 + r() * 50; x.lineTo(px, py); } x.stroke(); }
    // frosted rim
    const rim = (a, b, c, d, gx0, gy0, gx1, gy1) => { const g = x.createLinearGradient(gx0, gy0, gx1, gy1); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(a, b, c, d); };
    rim(0, 0, 22, h, 0, 0, 22, 0); rim(w - 22, 0, 22, h, w, 0, w - 22, 0); rim(0, h - 40, w, 40, 0, h, 0, h - 40);
    // snow on top with icicles, snow heaped at the foot
    x.fillStyle = '#ffffff';
    x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, 34);
    for (let px = w; px > 0; px -= 16 + r() * 18) { const d = 22 + r() * 46; x.lineTo(px - 4, 34); x.lineTo(px - 10, 34 + d); x.lineTo(px - 16, 34); }
    x.lineTo(0, 40); x.closePath(); x.fill();
    x.fillStyle = 'rgba(160,205,235,.55)'; x.fillRect(0, 30, w, 6);
    x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(0, h);
    for (let px = 0; px <= w; px += 36) x.quadraticCurveTo(px + 18, h - 30 - r() * 22, px + 36, h - 8);
    x.lineTo(w, h); x.closePath(); x.fill();
    bigNumber(x, i + 1, w / 2, 268, 210, '#ffffff', '#21416e', 16);
  }) }));
  const side = new THREE.MeshBasicMaterial({ color: '#7fd2f5' });
  const snow = std('#ffffff', { roughness: 1 });
  const crack = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0, map: canvasTex(256, 256, (x, w, h) => {
    x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineCap = 'round';
    const r = rng(5);
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + r() * 0.4; let px = w / 2, py = h / 2; x.lineWidth = 5; x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 4; s++) { px += Math.cos(a + (r() - 0.5) * 0.7) * 30; py += Math.sin(a + (r() - 0.5) * 0.7) * 30; x.lineTo(px, py); x.lineWidth = 5 - s; } x.stroke(); }
    x.lineWidth = 3; x.beginPath(); x.arc(w / 2, h / 2, 34, 0, Math.PI * 2); x.stroke();
  }) });
  return (C.ice = { face, side, snow, crack });
}
function crateMats() {
  const C = cacheFor();
  if (C.crate) return C.crate;
  const wood = (x, w, h, r) => {
    const n = 6, ph = h / n;
    for (let k = 0; k < n; k++) {
      const base = new THREE.Color('#c98b47').offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.08);
      x.fillStyle = base.getStyle(); x.fillRect(0, k * ph, w, ph);
      for (let g = 0; g < 14; g++) { x.strokeStyle = `rgba(110,60,20,${0.08 + r() * 0.14})`; x.lineWidth = 1 + r() * 2; x.beginPath(); const y0 = k * ph + r() * ph; x.moveTo(0, y0); x.bezierCurveTo(w * 0.3, y0 + (r() - 0.5) * 10, w * 0.7, y0 + (r() - 0.5) * 10, w, y0 + (r() - 0.5) * 8); x.stroke(); }
      x.fillStyle = 'rgba(80,40,10,.55)'; x.fillRect(0, k * ph, w, 4);
      x.fillStyle = 'rgba(255,230,190,.25)'; x.fillRect(0, k * ph + 4, w, 3);
    }
  };
  const side = std(0xffffff, { roughness: 0.85, map: canvasTex(256, 512, (x, w, h) => wood(x, w, h, rng(3))) });
  const face = [0, 1, 2, 3].map((i) => std(0xffffff, { roughness: 0.8, map: canvasTex(texW(), 512, (x, w, h) => {
    const r = rng(40 + i);
    wood(x, w, h, r);
    // the frame and the cross brace
    const fw = 34;
    x.fillStyle = '#9a5f28';
    x.fillRect(0, 0, w, fw); x.fillRect(0, h - fw, w, fw); x.fillRect(0, 0, fw, h); x.fillRect(w - fw, 0, fw, h);
    x.save(); x.beginPath(); x.rect(fw, fw, w - fw * 2, h - fw * 2); x.clip();
    x.strokeStyle = '#9a5f28'; x.lineWidth = 30; x.beginPath(); x.moveTo(fw, fw); x.lineTo(w - fw, h - fw); x.moveTo(w - fw, fw); x.lineTo(fw, h - fw); x.stroke();
    x.restore();
    x.strokeStyle = 'rgba(60,30,8,.6)'; x.lineWidth = 3; x.strokeRect(fw, fw, w - fw * 2, h - fw * 2); x.strokeRect(1.5, 1.5, w - 3, h - 3);
    x.fillStyle = '#4a4f57'; [[fw / 2, fw / 2], [w - fw / 2, fw / 2], [fw / 2, h - fw / 2], [w - fw / 2, h - fw / 2]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 7, 0, Math.PI * 2); x.fill(); });
    const R = Math.min(w * 0.36, 92);
    x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.arc(w / 2, h / 2 + 6, R, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#fff8ec'; x.beginPath(); x.arc(w / 2, h / 2, R, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#7a4417'; x.font = `900 ${R * 1.45}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), w / 2, h / 2 + 6);
  }) }));
  return (C.crate = { face, side });
}
function fireMats() {
  const C = cacheFor();
  if (C.fire) return C.fire;
  const wall = canvasTex(256, 512, (x, w, h) => {
    const gr = x.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#ffe36b'); gr.addColorStop(0.35, '#ff9a1f'); gr.addColorStop(0.75, '#ff4b14'); gr.addColorStop(1, '#d8230f');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const r = rng(17);
    for (let k = 0; k < 26; k++) {
      const px = r() * w, py = r() * h, s = 30 + r() * 60;
      const g = x.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, r() < 0.5 ? 'rgba(255,240,150,.7)' : 'rgba(255,120,20,.6)'); g.addColorStop(1, 'rgba(255,120,20,0)');
      x.fillStyle = g; x.beginPath(); x.ellipse(px, py, s * 0.55, s * 1.4, 0, 0, Math.PI * 2); x.fill();
    }
  }, true);
  wall.repeat.set(1, 1);
  const face = new THREE.MeshBasicMaterial({ map: wall, transparent: true, opacity: 0.96 });
  const plates = [0, 1, 2, 3].map((i) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = 'rgba(80,10,0,.35)'; x.beginPath(); x.arc(w / 2, h / 2 + 8, 112, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2, h / 2, 110, 0, Math.PI * 2); x.fill();
    x.lineWidth = 10; x.strokeStyle = '#ffb21f'; x.stroke();
    x.fillStyle = '#e8400f'; x.font = `900 150px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), w / 2, h / 2 + 8);
  }) }));
  const outer = new THREE.MeshBasicMaterial({ color: '#ff6a00', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
  const inner = new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const burner = std('#2f343c', { metalness: 0.7, roughness: 0.35 });
  return (C.fire = { wall, face, plates, outer, inner, burner });
}
const xMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = 'rgba(20,24,32,.55)'; x.beginPath(); x.arc(w / 2, h / 2, 116, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#ff4747'; x.lineWidth = 34; x.lineCap = 'round'; x.beginPath(); x.moveTo(78, 78); x.lineTo(178, 178); x.moveTo(178, 78); x.lineTo(78, 178); x.stroke();
}) });
const geoCache = {};
function doorGeos() {
  if (geoCache[LANES]) return geoCache[LANES];
  const w = doorW();
  const face = new THREE.PlaneGeometry(w, BH); face.rotateY(-Math.PI / 2);   // faces the cars (-x)
  const shutter = new THREE.PlaneGeometry(w, BH); shutter.translate(0, -BH / 2, 0); shutter.rotateY(-Math.PI / 2); shutter.translate(-0.12, 0, 0);
  const sbox = new THREE.BoxGeometry(0.2, BH, w).translate(0, -BH / 2, 0);
  return (geoCache[LANES] = {
    face, shutter: mergeGeometries([shutter.toNonIndexed(), sbox.toNonIndexed()]),
    block: new THREE.BoxGeometry(1.5, BH, w), cap: new THREE.BoxGeometry(1.8, 0.5, w + 0.2),
    plate: new THREE.PlaneGeometry(Math.min(w * 0.7, 2.6), Math.min(w * 0.7, 2.6)).rotateY(-Math.PI / 2),
    x: new THREE.PlaneGeometry(2.2, 2.2).rotateY(-Math.PI / 2),
    burner: new THREE.BoxGeometry(1.4, 0.45, w), flame: new THREE.ConeGeometry(0.5, 2.6, 9, 1, true), core: new THREE.ConeGeometry(0.28, 1.5, 9, 1, true),
  });
}
let gateTick = [];
function makeDoor(style, gi, l) {
  const s = new THREE.Group(), G2 = doorGeos(), w = doorW();
  const ud = { lane: l, gate: gi, style, hover: 0 };
  const xs = new THREE.Mesh(G2.x, xMat); xs.visible = false; xs.renderOrder = 3;
  if (style === 'color') {
    const face = new THREE.Mesh(G2.shutter, shutterMat(l)); face.userData = ud; s.add(face);
    s.position.set(gateX(gi), BH + 0.25, laneZ(l));
    xs.position.set(-0.3, -BH / 2, 0);
  } else {
    s.position.set(gateX(gi), 0, laneZ(l));
    const y = BH / 2 + 0.02;
    if (style === 'ice') {
      const M = iceMats();
      const body = new THREE.Mesh(G2.block, M.side); body.position.y = y;
      const face = new THREE.Mesh(G2.face, M.face[l]); face.position.set(-0.76, y, 0);
      const cap = new THREE.Mesh(G2.cap, M.snow); cap.position.y = BH + 0.2;
      const crack = new THREE.Mesh(G2.plate, M.crack); crack.position.set(-0.8, BH * 0.42, 0); crack.visible = false; crack.renderOrder = 2;
      s.add(body, face, cap, crack); ud.crack = crack;
      [body, face, cap].forEach((m) => { m.userData = ud; });
    } else if (style === 'crate') {
      const M = crateMats();
      const body = new THREE.Mesh(G2.block, M.side); body.position.y = y;
      const face = new THREE.Mesh(G2.face, M.face[l]); face.position.set(-0.76, y, 0);
      s.add(body, face); [body, face].forEach((m) => { m.userData = ud; });
    } else {
      const M = fireMats();
      const burner = new THREE.Mesh(G2.burner, M.burner); burner.position.y = 0.22; s.add(burner);
      const fire = new THREE.Group(); s.add(fire);
      const face = new THREE.Mesh(G2.face, M.face); face.position.set(0, y, 0); face.scale.set(1, 1, 1); fire.add(face);
      const plate = new THREE.Mesh(G2.plate, M.plates[l]); plate.position.set(-0.08, BH * 0.56, 0); plate.renderOrder = 2; fire.add(plate);
      const flames = [];
      const n = Math.max(2, Math.round(w / 1.25));
      // flames licking up the front, so the wall looks alive
      for (let k = 0; k < n; k++) {
        const f = new THREE.Group();
        f.add(new THREE.Mesh(G2.flame, M.outer)); const c = new THREE.Mesh(G2.core, M.inner); c.position.y = -0.5; f.add(c);
        f.position.set(-0.55, 1.5, (k + 0.5 - n / 2) * (w / n)); fire.add(f); flames.push(f);
      }
      [burner, face, plate].forEach((m) => { m.userData = ud; });
      ud.fire = fire; ud.flames = flames; ud.heat = 1;
      const seed = gi * 7 + l * 3;
      gateTick.push((t) => {
        if (!fire.visible) return;
        flames.forEach((f, k) => { const base = 1; const fl = 0.75 + Math.abs(Math.sin(t * 8.5 + k * 1.9 + seed)) * 0.55; f.scale.set(base, base * fl * ud.heat, base); });
      });
    }
    xs.position.set(-1.0, BH / 2, 0);
  }
  xs.userData = ud;
  s.add(xs); ud.x = xs;
  s.userData = ud;
  return s;
}
function pickStyles() {
  const out = [];
  for (let i = 0; i < NG; i++) {
    const pool = GATE_STYLES.filter((s) => s !== out[i - 1]);
    // every look shows up before any repeats
    const unseen = pool.filter((s) => !out.includes(s));
    const from = unseen.length ? unseen : pool;
    out.push(i === 0 ? 'color' : from[Math.floor(rand() * from.length)]);
  }
  return out;
}
function styleGates(styles = pickStyles()) {
  gateTick = [];
  gates.forEach((g, i) => {
    g.doors.clear();
    g.style = styles[i];
    g.shutters = [];
    for (let l = 0; l < LANES; l++) { const d = makeDoor(g.style, i, l); g.doors.add(d); g.shutters.push(d); }
  });
  const fm = doorCache[LANES] && doorCache[LANES].fire;
  if (fm) gateTick.push((t) => { fm.wall.offset.y = -t * 0.45; });
}
function buildGates() {
  const g = new THREE.Group();
  gates = [];
  const frame = std('#e9ecef', { roughness: 0.5, metalness: 0.05 });
  const stripe = canvasTex(256, 64, (x, w, h) => { for (let i = -2; i < 12; i++) { x.fillStyle = i % 2 ? '#ffcc00' : '#1b1b1b'; x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32, h); x.lineTo(i * 32 - 32, h); x.fill(); } }, true);
  const stripeMat = std(0xffffff, { map: stripe });
  for (let i = 0; i < NG; i++) {
    const gx = gateX(i), gr = new THREE.Group();
    const PH = BH + 1.65;
    [-RH - 0.7, RH + 0.7].forEach((z) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, PH, 1.2), frame); p.position.set(gx, PH / 2, z); gr.add(p);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.6, 1.5), stripeMat); base.position.set(gx, 0.8, z); gr.add(base);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, ROAD_W + 2.6), frame);
    beam.position.set(gx, BH + 0.95, 0); gr.add(beam);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.35, ROAD_W + 3.2), frame); lip.position.set(gx, BH + 1.8, 0); gr.add(lip);
    // the beam's dark underside line, as on a real gantry
    const under = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, ROAD_W + 1.6), std('#b9bec5', { roughness: 0.7 })); under.position.set(gx, BH + 0.24, 0); gr.add(under);
    const doors = new THREE.Group(); doors.userData.dyn = true; gr.add(doors);
    g.add(gr);
    gates.push({ x: gx, doors, shutters: [], style: 'color' });
  }
  styleGates();
  return g;
}

/* ── map builders ─────────────────────────────────────────────────── */
function groundPlane(color, tint, size = 2400) {
  const tex = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = color; x.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let i = 0; i < 1600; i++) { x.fillStyle = r() < 0.5 ? tint : 'rgba(255,255,255,.18)'; x.globalAlpha = 0.25 + r() * 0.3; x.beginPath(); x.arc(r() * w, r() * h, 2 + r() * 9, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }, true);
  tex.repeat.set(size / 30, size / 30);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), std(0xffffff, { map: tex, roughness: 1 }));
  m.rotation.x = -Math.PI / 2; m.position.set(150, -0.06, 0);
  return m;
}
function water(color, y, w = 2600, h = 2600, z = 0) {
  const tex = canvasTex(512, 512, (x, W, H) => {
    x.fillStyle = color; x.fillRect(0, 0, W, H);
    const r = rng(3);
    for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(255,255,255,${0.15 + r() * 0.35})`; x.lineWidth = 2 + r() * 3; const px = r() * W, py = r() * H, l = 20 + r() * 50; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + l / 2, py - 5, px + l, py); x.stroke(); }
  }, true);
  tex.repeat.set(w / 40, h / 40);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(0xffffff, { map: tex, roughness: 0.25, metalness: 0.05 }));
  m.rotation.x = -Math.PI / 2; m.position.set(150, y, z);
  animated.push((t) => { tex.offset.set(t * 0.01, t * 0.006); });
  return m;
}
function mountains(r, n, zMin, zMax, colorFn, hMin, hMax, rMin, rMax, sides = [-1, 1]) {
  const geos = [];
  for (let i = 0; i < n; i++) {
    const h = hMin + r() * (hMax - hMin), rad = rMin + r() * (rMax - rMin);
    let g = new THREE.ConeGeometry(rad, h, 9, 5).toNonIndexed();
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k), f = (y + h / 2) / h;
      if (f < 0.98) { p.setX(k, p.getX(k) * (0.85 + Math.sin(k * 12.9 + i) * 0.15)); p.setZ(k, p.getZ(k) * (0.85 + Math.cos(k * 7.3 + i) * 0.15)); }
      c.set(colorFn(f, r)); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const s = sides[i % sides.length];
    g.applyMatrix4(M4(-200 + r() * (ROAD_LEN + 400), h / 2 - 2, s * (zMin + r() * (zMax - zMin)), 1, 1, 1, r() * 6));
    g.computeVertexNormals();
    geos.push(g);
  }
  return new THREE.Mesh(mergeGeometries(geos), flat());
}
const TRUNK = new THREE.CylinderGeometry(0.28, 0.4, 3, 6);
const roundTree = (leaf, leaf2) => prefab([
  [TRUNK, '#8a5a32', M4(0, 1.5, 0)],
  [new THREE.IcosahedronGeometry(2.2, 0), leaf, M4(0, 4.4, 0)],
  [new THREE.IcosahedronGeometry(1.6, 0), leaf2 || leaf, M4(0.9, 5.6, 0.4)],
]);
const pineTree = (snow) => prefab([
  [TRUNK, '#7a4b2a', M4(0, 1.2, 0, 0.8, 0.8, 0.8)],
  [new THREE.ConeGeometry(2.4, 3.4, 7), '#2f7d4f', M4(0, 3.4, 0)],
  [new THREE.ConeGeometry(1.9, 3, 7), '#348a57', M4(0, 5.2, 0)],
  [new THREE.ConeGeometry(1.3, 2.6, 7), '#3b9660', M4(0, 6.9, 0)],
  ...(snow ? [[new THREE.ConeGeometry(1.35, 1.2, 7), '#ffffff', M4(0, 7.6, 0)], [new THREE.ConeGeometry(2.0, 0.7, 7), '#f4fbff', M4(0, 5.9, 0)]] : []),
]);
function palmTree() {
  const parts = [];
  for (let i = 0; i < 6; i++) parts.push([new THREE.CylinderGeometry(0.3 - i * 0.02, 0.36 - i * 0.02, 1.4, 6), i % 2 ? '#a0703f' : '#8b5e34', M4(i * 0.18, 0.7 + i * 1.3, 0, 1, 1, 1, 0, 0, -0.08)]);
  for (let k = 0; k < 7; k++) {
    const a = k / 7 * Math.PI * 2;
    parts.push([new THREE.BoxGeometry(3.6, 0.12, 0.9), k % 2 ? '#2fa84f' : '#43bf5e', M4(1.1 + Math.cos(a) * 1.7, 8.2, Math.sin(a) * 1.7, 1, 1, 1, -a, 0, -0.45).premultiply(new THREE.Matrix4()).multiply(new THREE.Matrix4())]);
  }
  parts.push([new THREE.SphereGeometry(0.4, 6, 4), '#6b4a2a', M4(1.1, 7.9, 0.3)], [new THREE.SphereGeometry(0.4, 6, 4), '#6b4a2a', M4(0.8, 7.9, -0.3)]);
  return prefab(parts);
}
function cactus() {
  return prefab([
    [new THREE.CylinderGeometry(0.55, 0.6, 5, 8), '#3d9a4c', M4(0, 2.5, 0)],
    [new THREE.SphereGeometry(0.55, 8, 6), '#3d9a4c', M4(0, 5, 0)],
    [new THREE.CylinderGeometry(0.35, 0.35, 1.4, 8), '#46a857', M4(0.9, 2.4, 0, 1, 1, 1, 0, 0, Math.PI / 2)],
    [new THREE.CylinderGeometry(0.35, 0.35, 1.8, 8), '#46a857', M4(1.55, 3.1, 0)],
    [new THREE.CylinderGeometry(0.32, 0.32, 1.2, 8), '#46a857', M4(-0.8, 3.0, 0, 1, 1, 1, 0, 0, Math.PI / 2)],
    [new THREE.CylinderGeometry(0.32, 0.32, 1.4, 8), '#46a857', M4(-1.3, 3.6, 0)],
  ]);
}
function placeInstanced(group, geo, list, mat = flat()) {
  group.add(instances(geo, mat, list.map((p) => M4(p.x, p.y || 0, p.z, p.s, p.s, p.s, p.ry))));
}
function rails(group, color) {
  const posts = [], m = std(color, { roughness: 0.4, metalness: 0.3 });
  for (let x = ROAD_START; x < ROAD_END; x += 4) [-RH - 0.6, RH + 0.6].forEach((z) => posts.push(M4(x, 0.6, z)));
  group.add(instances(new THREE.BoxGeometry(0.25, 1.2, 0.25), m, posts));
  [-RH - 0.6, RH + 0.6].forEach((z) => { const r = new THREE.Mesh(new THREE.BoxGeometry(ROAD_LEN, 0.3, 0.3), m); r.position.set(ROAD_START + ROAD_LEN / 2, 1.2, z); group.add(r); });
}
function shoulders(group, color) {
  [-1, 1].forEach((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(ROAD_LEN, 0.1, 2.4), std(color, { roughness: 1 })); m.position.set(ROAD_START + ROAD_LEN / 2, 0.0, s * (RH + 1.2)); group.add(m); });
}

const MAP_BUILD = {
  bridge(g, r) {
    scene.fog = new THREE.Fog('#d7efff', 220, 900);
    g.add(skyDome('#3f9cf0', '#d7efff', '#bfe3f5'));
    g.add(water('#3aa7d8', -16));
    const deck = new THREE.Mesh(new THREE.BoxGeometry(ROAD_LEN, 1.8, ROAD_W + 3), std('#d8d2c8', { roughness: 0.9 }));
    deck.position.set(ROAD_START + ROAD_LEN / 2, -0.9, 0); g.add(deck);
    rails(g, '#f2f2f2');
    const red = std('#e2553b', { roughness: 0.5 });
    const towersX = []; for (let tx = -50; tx < ROAD_END + 120; tx += 160) towersX.push(tx);
    towersX.forEach((tx) => {
      [-RH - 2.6, RH + 2.6].forEach((z) => { const l = new THREE.Mesh(new THREE.BoxGeometry(2, 52, 2), red); l.position.set(tx, 10, z); g.add(l); });
      [12, 28, 34].forEach((y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, ROAD_W + 7), red); b.position.set(tx, y, 0); g.add(b); });
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(5, 6, 16, 12), std('#cfc6b8')); pier.position.set(tx, -10, 0); g.add(pier);
    });
    const cableMat = std('#e2553b', { roughness: 0.4 });
    const hangers = [];
    for (let k = 0; k < towersX.length - 1; k++) {
      const a = towersX[k], b = towersX[k + 1];
      [-RH - 2.6, RH + 2.6].forEach((z) => {
        const pts = [];
        for (let i = 0; i <= 30; i++) { const t = i / 30, x = a + (b - a) * t, y = 35 - 31 * (1 - Math.pow(2 * t - 1, 2)); pts.push(new THREE.Vector3(x, y, z)); if (i % 1 === 0 && i > 0 && i < 30) hangers.push({ x, y, z }); }
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.3, 6), cableMat));
      });
    }
    g.add(instances(new THREE.CylinderGeometry(0.07, 0.07, 1, 4), std('#bbbbbb'), hangers.map((h) => M4(h.x, h.y / 2 + 0.6, h.z, 1, h.y - 1, 1))));
    for (let x = ROAD_START; x < ROAD_END; x += 40) { if (towersX.some((t) => Math.abs(t - x) < 20)) continue; const p = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.6, 15, 10), std('#cfc6b8')); p.position.set(x, -9, 0); g.add(p); }
    // islands, a lighthouse and boats
    const isl = [];
    for (let i = 0; i < 22; i++) isl.push({ x: -200 + r() * (ROAD_LEN + 400), z: (r() < 0.5 ? -1 : 1) * (150 + r() * 300), s: 20 + r() * 40 });
    isl.forEach((p) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), std(r() < 0.5 ? '#7cc35b' : '#5aab4a', { flatShading: true })); m.scale.set(p.s * 1.6, p.s * 0.35, p.s); m.position.set(p.x, -16, p.z); g.add(m); });
    const boat = prefab([[new THREE.BoxGeometry(6, 1.2, 2.2), '#ffffff', M4(0, 0.6, 0)], [new THREE.BoxGeometry(2.4, 1, 1.6), '#ffd54a', M4(-0.6, 1.6, 0)], [new THREE.ConeGeometry(1.6, 5, 3), '#ffffff', M4(1, 4, 0, 1, 1, 0.12)]]);
    const boats = []; for (let i = 0; i < 18; i++) boats.push({ x: -150 + r() * (ROAD_LEN + 200), y: -16, z: (r() < 0.5 ? -1 : 1) * (40 + r() * 150), s: 1.2 + r(), ry: r() * 6 });
    const bm = instances(boat, flat(), boats.map((p) => M4(p.x, p.y, p.z, p.s, p.s, p.s, p.ry))); g.add(bm);
    g.add(mountains(r, 12, 420, 700, (f) => (f > 0.8 ? '#e9f3f7' : f > 0.4 ? '#8fb6a0' : '#79a988'), 80, 170, 70, 130));
  },
  city(g, r) {
    scene.fog = new THREE.Fog('#e6f2fb', 200, 800);
    g.add(skyDome('#4aa2f0', '#e6f2fb', '#e6f2fb'));
    g.add(groundPlane('#cfd6dc', 'rgba(150,160,170,.6)'));
    [-1, 1].forEach((s) => { const w = new THREE.Mesh(new THREE.BoxGeometry(ROAD_LEN, 0.4, 6), std('#e9e3d8', { roughness: 1 })); w.position.set(ROAD_START + ROAD_LEN / 2, 0.2, s * (RH + 3)); g.add(w); });
    const winTex = canvasTex(256, 512, (x, w, h) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
      for (let yy = 18; yy < h - 10; yy += 40) for (let xx = 16; xx < w - 10; xx += 46) { x.fillStyle = '#9fd0f2'; x.fillRect(xx, yy, 30, 26); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(xx, yy, 10, 26); }
    });
    const pal = ['#ffd6a5', '#bde0fe', '#ffc8dd', '#caffbf', '#fdffb6', '#e0c3fc', '#ffffff', '#ffadad'];
    const sizes = [[14, 22, 14], [12, 40, 12], [18, 30, 16], [10, 58, 10]];
    sizes.forEach((sz, k) => {
      const list = [];
      for (let x = ROAD_START - 40; x < ROAD_END + 40; x += 18 + r() * 8) {
        [-1, 1].forEach((s) => { if (r() < 0.55) list.push({ x: x + r() * 6, z: s * (24 + r() * 26 + k * 4) }); });
      }
      const far = []; for (let i = 0; i < 30; i++) far.push({ x: -200 + r() * (ROAD_LEN + 400), z: (r() < 0.5 ? -1 : 1) * (110 + r() * 160) });
      const all = list.filter(() => r() < 0.45).concat(far.slice(0, 8));
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(sz[0], sz[1], sz[2]), std(0xffffff, { map: winTex, roughness: 0.6, metalness: 0.05 }), all.length);
      all.forEach((p, i) => { im.setMatrixAt(i, M4(p.x, sz[1] / 2, p.z)); im.setColorAt(i, new THREE.Color(pal[(i + k) % pal.length])); });
      g.add(im);
    });
    const lamp = prefab([[new THREE.CylinderGeometry(0.15, 0.2, 7, 6), '#5b6570', M4(0, 3.5, 0)], [new THREE.BoxGeometry(2.4, 0.18, 0.18), '#5b6570', M4(1.1, 7, 0)], [new THREE.BoxGeometry(0.9, 0.3, 0.5), '#fff6c8', M4(2.1, 6.85, 0)]]);
    const lamps = []; for (let x = ROAD_START; x < ROAD_END; x += 22) { lamps.push({ x, z: -RH - 2, ry: Math.PI / 2, s: 1 }); lamps.push({ x: x + 11, z: RH + 2, ry: -Math.PI / 2, s: 1 }); }
    placeInstanced(g, lamp, lamps);
    const tree = roundTree('#5cbf5a', '#79d06a'); const trees = []; for (let x = ROAD_START; x < ROAD_END; x += 16) [-RH - 4.5, RH + 4.5].forEach((z) => trees.push({ x: x + 6, z, s: 0.65, ry: r() * 6 }));
    placeInstanced(g, tree, trees);
  },
  desert(g, r) {
    scene.fog = new THREE.Fog('#fff1da', 220, 900);
    g.add(skyDome('#4fa6ef', '#fff1da', '#f6dcb0'));
    g.add(groundPlane('#f2cf95', 'rgba(214,160,92,.7)'));
    shoulders(g, '#e8bf80');
    const geos = [];
    for (let i = 0; i < 40; i++) {
      const h = 18 + r() * 40, rad = 14 + r() * 30, s = r() < 0.5 ? -1 : 1;
      const parts = [];
      const layers = 4;
      for (let k = 0; k < layers; k++) parts.push([new THREE.CylinderGeometry(rad * (1 - k * 0.06), rad * (1.04 - k * 0.06), h / layers, 9), ['#d9824a', '#e7a064', '#c96f3d', '#efb37a'][k], M4(0, h / layers * (k + 0.5), 0)]);
      const g2 = prefab(parts); g2.applyMatrix4(M4(-150 + r() * (ROAD_LEN + 300), 0, s * (60 + r() * 260), 1, 1, 1, r() * 6)); geos.push(g2);
    }
    g.add(new THREE.Mesh(mergeGeometries(geos), flat()));
    placeInstanced(g, cactus(), scatter(r, 70, 14, 70).map((p) => ({ ...p, s: p.s * 0.9 })));
    const rock = prefab([[new THREE.DodecahedronGeometry(1.4, 0), '#c98b55', M4(0, 0.6, 0, 1.3, 0.8, 1)]]);
    placeInstanced(g, rock, scatter(r, 60, 13, 90));
    g.add(mountains(r, 10, 420, 700, (f) => (f > 0.7 ? '#e9b27c' : '#d48a52'), 60, 120, 80, 140));
  },
  snow(g, r) {
    scene.fog = new THREE.Fog('#eef6ff', 180, 780);
    g.add(skyDome('#3f93e8', '#d4ecfc', '#ffffff'));
    g.add(groundPlane('#eef6ff', 'rgba(150,190,230,.75)'));
    [-1, 1].forEach((s) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, ROAD_LEN, 10, 1), std('#ffffff', { roughness: 1 })); b.rotation.z = Math.PI / 2; b.scale.set(1, 1, 0.5); b.position.set(ROAD_START + ROAD_LEN / 2, -0.2, s * (RH + 1.6)); g.add(b); });
    placeInstanced(g, pineTree(true), scatter(r, 160, 14, 120));
    g.add(mountains(r, 22, 140, 520, (f) => (f > 0.5 ? '#ffffff' : f > 0.3 ? '#cfe0ee' : '#9fb7cc'), 70, 190, 50, 120));
    const snowman = prefab([[new THREE.SphereGeometry(1.2, 10, 8), '#ffffff', M4(0, 1.1, 0)], [new THREE.SphereGeometry(0.85, 10, 8), '#ffffff', M4(0, 2.7, 0)], [new THREE.SphereGeometry(0.6, 10, 8), '#ffffff', M4(0, 3.9, 0)], [new THREE.ConeGeometry(0.14, 0.7, 6), '#ff8a1f', M4(0.6, 3.9, 0, 1, 1, 1, 0, 0, -Math.PI / 2)], [new THREE.CylinderGeometry(0.5, 0.5, 0.6, 8), '#e53935', M4(0, 4.5, 0)]]);
    placeInstanced(g, snowman, scatter(r, 10, 13, 22).map((p) => ({ ...p, s: 1, ry: 0 })));
  },
  jungle(g, r) {
    scene.fog = new THREE.Fog('#e3f8ea', 160, 700);
    g.add(skyDome('#48a6ee', '#e3f8ea', '#cdeccd'));
    g.add(groundPlane('#7cc65a', 'rgba(60,140,60,.7)'));
    shoulders(g, '#b7915c');
    placeInstanced(g, roundTree('#3fa64a', '#58c05c'), scatter(r, 140, 14, 120).map((p) => ({ ...p, s: p.s * 1.4 })));
    placeInstanced(g, palmTree(), scatter(r, 60, 13, 60));
    const bush = prefab([[new THREE.IcosahedronGeometry(1.4, 0), '#4fb04e', M4(0, 0.8, 0, 1.3, 0.8, 1)], [new THREE.SphereGeometry(0.25, 6, 4), '#ff5d8f', M4(0.6, 1.5, 0.5)], [new THREE.SphereGeometry(0.25, 6, 4), '#ffd54a', M4(-0.7, 1.3, -0.3)]]);
    placeInstanced(g, bush, scatter(r, 120, 11, 40));
    g.add(mountains(r, 18, 160, 600, (f) => (f > 0.75 ? '#69b86a' : '#4f9e55'), 50, 120, 60, 120));
  },
  beach(g, r) {
    scene.fog = new THREE.Fog('#e8f7ff', 220, 900);
    g.add(skyDome('#3fa6f0', '#e8f7ff', '#bfeaf8'));
    const sand = groundPlane('#f6e0b0', 'rgba(220,180,120,.6)', 1400); sand.position.z = 640; g.add(sand);
    const beachStrip = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_LEN + 800, 70), std('#f8e6bd', { roughness: 1 })); beachStrip.rotation.x = -Math.PI / 2; beachStrip.position.set(150, -0.05, -40); g.add(beachStrip);
    g.add(water('#36c0e0', -0.4, 2600, 1300, -720));
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_LEN + 800, 3), std('#ffffff', { transparent: true, opacity: 0.75 })); foam.rotation.x = -Math.PI / 2; foam.position.set(150, -0.3, -74); foam.userData.dyn = true; g.add(foam);
    animated.push((t) => { foam.position.z = -74 + Math.sin(t * 0.8) * 1.4; });
    placeInstanced(g, palmTree(), scatter(r, 50, 12, 30, false, -1).concat(scatter(r, 60, 14, 90, false, 1)));
    const umb = ['#ff5d5d', '#ffd54a', '#4fc3ff', '#ff7eb3'].map((c) => prefab([[new THREE.CylinderGeometry(0.08, 0.08, 3.2, 5), '#ffffff', M4(0, 1.6, 0)], [new THREE.ConeGeometry(2, 0.9, 10), c, M4(0, 3.2, 0)], [new THREE.BoxGeometry(1, 0.15, 2.2), '#ffffff', M4(1.4, 0.3, 0)]]));
    umb.forEach((u) => placeInstanced(g, u, scatter(r, 10, 22, 60, false, -1).map((p) => ({ ...p, s: 1 }))));
    const hut = prefab([[new THREE.BoxGeometry(5, 3, 4), '#f3d29a', M4(0, 1.5, 0)], [new THREE.ConeGeometry(4.2, 2.6, 4), '#c8873f', M4(0, 4.2, 0, 1, 1, 1, Math.PI / 4)]]);
    placeInstanced(g, hut, scatter(r, 14, 20, 50, false, 1).map((p) => ({ ...p, s: 1 })));
    g.add(mountains(r, 10, 300, 600, (f) => (f > 0.7 ? '#7fcf72' : '#5fb35e'), 50, 110, 70, 120, [1]));
  },
};

/* the winners' podium past the finish line: 1 2 3 on the steps, 4 5 6 in front */
function numberTex(n, bg, fg = '#ffffff') {
  return canvasTex(256, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, 0, w, 18);
    x.fillStyle = fg; x.font = '900 190px Onest, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 14; x.strokeStyle = 'rgba(0,0,0,.18)'; x.strokeText(String(n), w / 2, h / 2 + 12); x.fillText(String(n), w / 2, h / 2 + 12);
  });
}
const PODIUM_BASE = 0.4;
const PODIUM_STEPS = [{ z: 0, h: 2.7, c: ['#ffe27a', '#f2b300'] }, { z: -6.4, h: 1.9, c: ['#eef3f8', '#aab8c8'] }, { z: 6.4, h: 1.2, c: ['#ffc58f', '#cf7a35'] }];
const PODIUM_FRONT = [-6.6, 0, 6.6];
function podiumSpot(r) {
  if (r < 3) { const st = PODIUM_STEPS[r]; return new THREE.Vector3(PODX, PODIUM_BASE + st.h, st.z); }
  return new THREE.Vector3(PODX - 11, 0.32, PODIUM_FRONT[r - 3]);
}
function buildPodium() {
  const g = new THREE.Group();
  const white = std('#ffffff', { roughness: 0.5 }), trim = std('#1e88e5', { roughness: 0.5 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(9.5, PODIUM_BASE, 21), white); base.position.set(PODX, PODIUM_BASE / 2, 0); g.add(base);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.12, 21.2), trim); edge.position.set(PODX, PODIUM_BASE - 0.02, 0); g.add(edge);
  PODIUM_STEPS.forEach((st, i) => {
    const side = std(st.c[1], { roughness: 0.35, metalness: 0.35 });
    const front = std(0xffffff, { map: numberTex(i + 1, st.c), roughness: 0.4 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(6.6, st.h, 5.8), [side, front, std(st.c[0], { roughness: 0.4, metalness: 0.3 }), side, side, side]);
    b.position.set(PODX, PODIUM_BASE + st.h / 2, st.z); g.add(b);
  });
  PODIUM_FRONT.forEach((z, i) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 0.32, 32), [std('#dfe9f3', { roughness: 0.5 }), std(0xffffff, { map: numberTex(i + 4, ['#4fc3ff', '#1e88e5']) }), white]);
    pad.position.set(PODX - 11, 0.16, z); g.add(pad);
  });
  // a big light banner behind the podium
  const banner = canvasTex(1024, 256, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#4fc3ff'); gr.addColorStop(0.5, '#7b6cff'); gr.addColorStop(1, '#ff6fa8'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 64; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 16, j * 16, 16, 16); x.fillRect(i * 16, h - 32 + j * 16, 16, 16); }
    x.fillStyle = '#fff'; x.font = '900 128px Onest, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowOffsetY = 6; x.fillText('WINNERS', w / 2, h / 2 + 6);
    x.shadowColor = 'transparent'; x.fillStyle = '#ffe27a';
    [[120, 128], [w - 120, 128]].forEach(([cx, cy]) => { x.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 22 : 52, a = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.fill(); });
  });
  const bm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6, 24), [white, std(0xffffff, { map: banner }), white, white, white, white]);
  bm.position.set(PODX + 9, 9.5, 0); g.add(bm);
  [-11.6, 11.6].forEach((z) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 12.5, 0.7), white); p.position.set(PODX + 9, 6.25, z); g.add(p); });
  // balloon bunches
  const bal = ['#ff5d5d', '#ffd54a', '#4fc3ff', '#7bd35a', '#ff7eb3', '#9b7bff'];
  [-14, 14].forEach((z) => {
    for (let k = 0; k < 7; k++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), std(bal[(k + (z > 0 ? 3 : 0)) % 6], { roughness: 0.25 }));
      m.scale.y = 1.2; m.position.set(PODX + 6 + (k % 3) * 1.2, 9 + Math.floor(k / 3) * 1.6 + (k % 2) * 0.5, z + ((k % 3) - 1) * 1.1); g.add(m);
    }
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 9, 4), std('#ffffff')); st.position.set(PODX + 7.2, 4.5, z); g.add(st);
  });
  return g;
}

function buildWorld(mapIndex) {
  if (world) { scene.remove(world); world.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  animated.length = 0;
  world = new THREE.Group();
  const map = MAPS[mapIndex];
  const r = rng(1234 + mapIndex * 77);
  MAP_BUILD[map.id](world, r);
  world.add(buildRoad(map.id === 'desert' ? { road: '#6b6a6a' } : map.id === 'snow' ? { road: '#858c97' } : {}));
  world.add(buildGates());
  world.add(buildPodium());
  const hemi = new THREE.HemisphereLight('#ffffff', map.id === 'jungle' ? '#5d9e4f' : '#d8c8a8', 1.2);
  const sun = new THREE.DirectionalLight('#fff4e0', 2.2); sun.position.set(-60, 120, -40);
  world.add(hemi, sun);
  obstacleGroup = new THREE.Group(); world.add(obstacleGroup);
  fx.group = new THREE.Group(); world.add(fx.group);
  scene.add(world);
}

/* everything that never moves, merged into one mesh per material: a few dozen
   draw calls for the whole map instead of hundreds */
function mergeStatic(root, skip) {
  root.updateMatrixWorld(true);
  const buckets = new Map(), drop = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.renderOrder || o.userData.dyn) return;
    for (let a = o; a && a !== root; a = a.parent) if (skip.includes(a) || a.userData.lane != null || a.userData.dyn) return;
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    if (!geo.attributes.normal) geo.computeVertexNormals();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k);
    geo.morphAttributes = {};
    geo.applyMatrix4(o.matrixWorld);
    const m = o.material;
    // look-alike materials share one bucket even when they were made separately
    const key = [m.type, m.color && m.color.getHex(), m.map && m.map.uuid, m.emissiveMap && m.emissiveMap.uuid, m.emissive && m.emissive.getHex(), m.emissiveIntensity,
      m.roughness, m.metalness, m.transparent, m.opacity, m.vertexColors, m.flatShading, m.side, m.depthWrite, Object.keys(geo.attributes).sort().join()].join('|');
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, geos: [] });
    buckets.get(key).geos.push(geo); drop.push(o);
  });
  drop.forEach((o) => o.removeFromParent());
  const out = new THREE.Group(); out.name = 'merged';
  root.updateMatrixWorld(true);
  buckets.forEach(({ mat, geos }) => {
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos);
    if (!merged) return;
    out.add(new THREE.Mesh(merged, mat));
  });
  // the merged pieces are already in world space
  const inv = root.matrixWorld.clone().invert(); out.children.forEach((m) => m.geometry.applyMatrix4(inv));
  root.add(out);
}

/* ── cars ─────────────────────────────────────────────────────────── */
const draco = new DRACOLoader(); draco.setDecoderPath('/vendor/addons/libs/draco/gltf/');
const loader = new GLTFLoader(); loader.setDRACOLoader(draco); loader.setMeshoptDecoder(MeshoptDecoder);
const carCache = new Map();
function loadCar(i, onProgress) {
  if (carCache.has(i)) return carCache.get(i);
  const p = new Promise((res, rej) => loader.load(CARS[i].url, (g) => { g.scene.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'].forEach((k) => { if (m && m[k]) m[k].anisotropy = MAXANISO; })); }); res(g.scene); }, (e) => onProgress && e.total && onProgress(e.loaded / e.total), rej));
  carCache.set(i, p);
  p.catch(() => carCache.delete(i));
  return p;
}
function robustBox(root) {
  const xs = [], ys = [], zs = [], v = new THREE.Vector3();
  let total = 0; root.traverse((o) => { if (o.isMesh) total += o.geometry.attributes.position.count; });
  const step = Math.max(1, Math.floor(total / 40000));
  root.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += step) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); xs.push(v.x); ys.push(v.y); zs.push(v.z); } });
  const q = (a, f) => { a.sort((m, n) => m - n); return a[Math.min(a.length - 1, Math.max(0, Math.round(f * (a.length - 1))))]; };
  return new THREE.Box3(new THREE.Vector3(q(xs, 0.002), q(ys, 0.001), q(zs, 0.002)), new THREE.Vector3(q(xs, 0.998), q(ys, 0.998), q(zs, 0.998)));
}
const shadowTex = canvasTex(128, 128, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(0.6, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
const carEnv = (() => {
  const sc = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = vP.y; vec3 top = vec3(.62,.80,1.), hor = vec3(1.,1.,1.), gr = vec3(.42,.45,.52); vec3 c = h > 0. ? mix(hor, top, pow(h, .6)) : mix(hor, gr, pow(-h, .35)); gl_FragColor = vec4(c * 1.15, 1.); }',
  }));
  sc.add(sky);
  // one broad soft light overhead gives a clean highlight along the roof and bonnet
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(40, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.2), side: THREE.DoubleSide }));
  panel.position.set(0, 30, 0); panel.rotation.x = Math.PI / 2; sc.add(panel);
  const pm = new THREE.PMREMGenerator(renderer);
  const t = pm.fromScene(sc, 0.03).texture; pm.dispose();
  return t;
})();
function buildCar(src) {
  const model = src.clone(true);
  model.traverse((o) => {
    if (o.isLine || o.isPoints) o.visible = false;
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    o.material = mats.map((m) => {
      if (!m) return m;
      if (m.isMeshPhysicalMaterial) {
        const n = new THREE.MeshStandardMaterial();
        ['name', 'color', 'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissive', 'emissiveMap', 'aoMap', 'alphaMap', 'alphaTest', 'transparent', 'opacity', 'side', 'vertexColors', 'metalness', 'roughness']
          .forEach((k) => { if (m[k] !== undefined) n[k] = m[k] && m[k].isColor ? m[k].clone() : m[k]; });
        if (m.transmission > 0) { n.transparent = true; n.opacity = Math.min(n.opacity, 0.35); n.depthWrite = false; }
        m = n;
      }
      m.envMap = carEnv;
      m.envMapIntensity = 1.0;
      // glossy paint: coloured, not see-through, not a dark rubber/plastic part
      if (m.color && !m.transparent) {
        const hsl = {}; m.color.getHSL(hsl);
        if (hsl.l > 0.08 && (hsl.s > 0.15 || hsl.l > 0.55 || (m.metalness || 0) > 0.3)) {
          // bright, colourful paint with a soft sheen (no mirror chrome)
          m.roughness = 0.3;
          m.metalness = 0.05;
          m.envMapIntensity = 0.85;
          if (hsl.s > 0.15) m.color.setHSL(hsl.h, Math.min(1, hsl.s * 1.15 + 0.08), Math.min(0.62, hsl.l * 1.12 + 0.02));
        }
      }
      return m;
    });
    if (o.material.length === 1) o.material = o.material[0];
  });
  model.updateMatrixWorld(true);
  let box = robustBox(model), size = box.getSize(new THREE.Vector3());
  if (size.z > size.x) model.rotation.y = Math.PI / 2;
  model.updateMatrixWorld(true);
  box = robustBox(model); size = box.getSize(new THREE.Vector3());
  model.scale.multiplyScalar(4.45 / Math.max(size.x, size.z));
  model.updateMatrixWorld(true);
  box = robustBox(model);
  const c = box.getCenter(new THREE.Vector3());
  model.position.x -= c.x; model.position.z -= c.z; model.position.y -= box.min.y;
  const body = new THREE.Group(); body.add(model);
  const root = new THREE.Group(); root.add(body);
  model.updateMatrixWorld(true);
  const sz = robustBox(model).getSize(new THREE.Vector3());
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.scale.set(sz.x * 1.25, sz.z * 1.6, 1); sh.position.y = 0.04; root.add(sh);
  root.userData.body = body; root.userData.h = sz.y;
  return root;
}
function nameTag(text, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  x.font = '900 64px Onest, sans-serif';
  const w = Math.min(500, x.measureText(text).width + 70);
  x.fillStyle = color; x.beginPath(); x.roundRect((512 - w) / 2, 14, w, 96, 48); x.fill();
  x.lineWidth = 8; x.strokeStyle = '#fff'; x.stroke();
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 64, 460);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false }));
  s.scale.set(0.2, 0.05, 1); s.renderOrder = 20;
  return s;
}

/* ── effects ──────────────────────────────────────────────────────── */
const dotTex = canvasTex(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
const fx = { group: null, list: [] };
function sparks(pos, n = 70, colors = ['#ffd54a', '#ff8a1f', '#ffffff']) {
  const geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3), col = new Float32Array(n * 3), v = [];
  for (let i = 0; i < n; i++) {
    p.set([pos.x, pos.y, pos.z], i * 3);
    const c = new THREE.Color(colors[i % colors.length]); col.set([c.r, c.g, c.b], i * 3);
    v.push(new THREE.Vector3(-2 - Math.random() * 8, 2 + Math.random() * 8, (Math.random() - 0.5) * 12));
  }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.45, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  fx.group.add(pts);
  fx.list.push({ life: 1.1, t: 0, step(dt) { const a = geo.attributes.position; for (let i = 0; i < n; i++) { v[i].y -= 18 * dt; a.array[i * 3] += v[i].x * dt; a.array[i * 3 + 1] = Math.max(0.05, a.array[i * 3 + 1] + v[i].y * dt); a.array[i * 3 + 2] += v[i].z * dt; } a.needsUpdate = true; pts.material.opacity = 1 - this.t / this.life; }, done() { fx.group.remove(pts); geo.dispose(); pts.material.dispose(); } });
}
const puffPool = [];
function puff(pos, color = '#9aa3ad', size = 2.2, life = 1.4, rise = 2.5) {
  if (fx.list.length > 220) return;
  const s = puffPool.pop() || new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, transparent: true, depthWrite: false }));
  s.material.color.set(color); s.material.opacity = 0.8;
  s.position.copy(pos); s.scale.setScalar(size * 0.4); fx.group.add(s);
  const vx = -1 - Math.random() * 2, vz = (Math.random() - 0.5) * 2;
  fx.list.push({ life, t: 0, step(dt) { const k = this.t / this.life; s.position.x += vx * dt; s.position.z += vz * dt; s.position.y += rise * dt; s.scale.setScalar(size * (0.4 + k)); s.material.opacity = 0.8 * (1 - k); }, done() { fx.group.remove(s); if (puffPool.length < 120) puffPool.push(s); else s.material.dispose(); } });
}
function confetti() {
  const center = camera.position.clone().add(new THREE.Vector3(10, 4, 0));
  for (let k = 0; k < 3; k++) sparks(center.clone().add(new THREE.Vector3(6, 4, (k - 1) * 6)), 90, ['#ff5d5d', '#ffd54a', '#4fc3ff', '#7bd35a', '#ff7eb3']);
}

/* ── sound ────────────────────────────────────────────────────────── */
let AC = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(f1, f2, dur, type = 'sine', vol = 0.15, delay = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.3, freq = 1800) {
  const a = ac(); if (!a) return;
  const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start();
}
const sfx = {
  tap: () => tone(600, 900, 0.08, 'triangle', 0.08),
  rev: () => { tone(70, 220, 0.9, 'sawtooth', 0.07); tone(140, 420, 0.9, 'square', 0.025); },
  open: () => noise(0.5, 0.18, 900),
  good: () => { tone(523, 1046, 0.18, 'triangle', 0.14); tone(784, 1568, 0.25, 'triangle', 0.12, 0.12); },
  crash: () => { noise(0.6, 0.45, 2600); tone(180, 50, 0.5, 'square', 0.12); },
  shuffle: () => [0, 1, 2, 3].forEach((i) => tone(500 + i * 120, 700 + i * 120, 0.08, 'triangle', 0.06, i * 0.09)),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.14, i * 0.14)),
};

/* ── obstacles ────────────────────────────────────────────────────── */
const metal = std('#d9dee5', { metalness: 1, roughness: 0.25 });
const darkMetal = std('#3b4350', { metalness: 0.7, roughness: 0.4 });
const hazardTex = canvasTex(256, 64, (x, w, h) => { for (let i = -2; i < 12; i++) { x.fillStyle = i % 2 ? '#ffcc00' : '#1b1b1b'; x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32, h); x.lineTo(i * 32 - 32, h); x.fill(); } }, true);
const hazard = std(0xffffff, { map: hazardTex });
const sawGeo = (() => {
  const s = new THREE.Shape(), teeth = 22, R = 1.55, r = 1.3;
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2, a1 = ((i + 0.55) / teeth) * Math.PI * 2;
    const p0 = [Math.cos(a0) * r, Math.sin(a0) * r], p1 = [Math.cos(a1) * R, Math.sin(a1) * R];
    if (i === 0) s.moveTo(...p0); else s.lineTo(...p0);
    s.lineTo(...p1);
  }
  s.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, 0.3, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); g.translate(0, 0, -0.06);
  return g;
})();
const OBSTACLES = {
  cutter(x, z) {
    const g = new THREE.Group(), blades = [];
    [x + 1.5, x + 5].forEach((bx) => {
      const house = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.45, 0.9), hazard); house.position.set(bx, 0.22, z); g.add(house);
      const blade = new THREE.Group();
      const b = new THREE.Mesh(sawGeo, metal); blade.add(b);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14), std('#e53935', { metalness: 0.4, roughness: 0.3 })); hub.rotation.x = Math.PI / 2; blade.add(hub);
      blade.position.set(bx, 0.55, z); g.add(blade); blades.push(blade);
    });
    return { g, hit: x + 1, tick: (t, dt) => blades.forEach((b, i) => { b.rotation.z -= dt * 14 * (i ? 1 : -1); b.position.y = 0.45 + Math.sin(t * 3 + i * 2) * 0.12; }) };
  },
  hammer(x, z) {
    const g = new THREE.Group(), piv = new THREE.Group();
    piv.position.set(x + 4, 8.2, z);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 6, 8), darkMetal); arm.position.y = -3; piv.add(arm);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.8, 16), std('#e53935', { roughness: 0.4, metalness: 0.2 })); head.rotation.x = Math.PI / 2; head.position.y = -6.4; piv.add(head);
    [-1.1, 1.1].forEach((dz) => { const band = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.3, 16), metal); band.rotation.x = Math.PI / 2; band.position.set(0, -6.4, dz); piv.add(band); });
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 3.4), hazard); top.position.set(x + 4, 8.3, z);
    [-1.6, 1.6].forEach((dz) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 8.3, 0.4), darkMetal); p.position.set(x + 4, 4.15, z + dz); g.add(p); });
    g.add(piv, top);
    return { g, hit: x + 2, tick: (t) => { piv.rotation.z = Math.sin(t * 3.2) * 1.05; } };
  },
  spikes(x, z) {
    const g = new THREE.Group(), plate = new THREE.Mesh(new THREE.BoxGeometry(5, 0.3, 3.2), hazard); plate.position.set(x + 3, 0.15, z); g.add(plate);
    const spikes = new THREE.InstancedMesh(new THREE.ConeGeometry(0.28, 1.4, 8), metal, 24);
    const sp = new THREE.Group(); sp.add(spikes); sp.position.set(x + 3, 0, z); g.add(sp);
    let k = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) spikes.setMatrixAt(k++, M4(-2 + i * 0.8, 0.7, -1.2 + j * 0.8));
    return { g, hit: x + 1, tick: (t) => { sp.position.y = -0.6 + Math.max(0, Math.sin(t * 4)) * 0.75; } };
  },
  fire(x, z) {
    const g = new THREE.Group(), flames = [];
    const outer = new THREE.MeshBasicMaterial({ color: '#ff6a00', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const inner = new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    [x + 1.6, x + 3.8, x + 6].forEach((fx_, i) => {
      [-0.8, 0.8].forEach((dz, j) => {
        const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.3, 10), darkMetal); vent.position.set(fx_, 0.15, z + dz); g.add(vent);
        const f = new THREE.Group();
        const o = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3, 10, 1, true), outer); o.position.y = 1.5; f.add(o);
        const n = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.8, 10, 1, true), inner); n.position.y = 0.9; f.add(n);
        f.position.set(fx_, 0.3, z + dz); g.add(f); flames.push([f, i * 2 + j]);
      });
    });
    return { g, hit: x + 1, tick: (t) => flames.forEach(([f, i]) => { f.scale.set(1, 0.7 + Math.abs(Math.sin(t * 9 + i * 1.7)) * 0.7, 1); }) };
  },
  crusher(x, z) {
    const g = new THREE.Group();
    [-1.7, 1.7].forEach((dz) => [x + 1.5, x + 5.5].forEach((px) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7, 0.4), darkMetal); p.position.set(px, 3.5, z + dz); g.add(p); }));
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.5, 3.8), darkMetal); roof.position.set(x + 3.5, 7.1, z); g.add(roof);
    const block = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.8, 3), [darkMetal, darkMetal, darkMetal, darkMetal, hazard, hazard]); block.add(b);
    const teeth = new THREE.InstancedMesh(new THREE.ConeGeometry(0.25, 0.7, 6), metal, 15);
    let k = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) teeth.setMatrixAt(k++, M4(-1.5 + i * 0.75, -1.2, -1 + j * 1, 1, 1, 1, 0, Math.PI));
    block.add(teeth);
    block.position.set(x + 3.5, 5, z); g.add(block);
    return { g, hit: x + 1.2, tick: (t) => { const c = (t * 0.9) % 1; block.position.y = c < 0.15 ? 5.5 - (c / 0.15) * 4.2 : 1.3 + Math.min(1, (c - 0.15) / 0.6) * 4.2; } };
  },
};
const OB_TYPES = Object.keys(OBSTACLES);
const arrowTex = canvasTex(256, 128, (x, w, h) => {
  x.fillStyle = 'rgba(34,197,94,.0)'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#2bd96b'; x.strokeStyle = '#ffffff'; x.lineWidth = 8;
  for (let i = 0; i < 3; i++) { const ox = 20 + i * 76; x.beginPath(); x.moveTo(ox, 14); x.lineTo(ox + 50, 64); x.lineTo(ox, 114); x.lineTo(ox + 22, 114); x.lineTo(ox + 72, 64); x.lineTo(ox + 22, 14); x.closePath(); x.fill(); x.stroke(); }
});
function safeMarks(x, z) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x + 4, 0.06, z); g.add(m);
  return { g, tick: (t) => { m.material.opacity = 0.6 + Math.sin(t * 6) * 0.4; } };
}

/* ── tweening ─────────────────────────────────────────────────────── */
const tweens = [];
const ease = { io: (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2), out: (k) => 1 - Math.pow(1 - k, 3), in: (k) => k * k * k, lin: (k) => k };
const tween = (dur, fn, e = ease.io) => new Promise((res) => tweens.push({ t: 0, dur, fn, e, res }));
const wait = (s) => tween(s, () => {});

function driveTo(car, x, z, dur, e = ease.io, reverse = false) {
  const o = car.obj, x0 = o.position.x, z0 = o.position.z;
  let px = x0, pz = z0;
  return tween(dur, (k) => {
    const nx = x0 + (x - x0) * k, nz = z0 + (z - z0) * e(Math.min(1, k * 1.6));
    o.position.set(nx, 0, nz);
    const dx = nx - px, dz = nz - pz;
    if (Math.abs(dx) + Math.abs(dz) > 1e-4) {
      const yaw = reverse ? Math.atan2(dz, -dx) : Math.atan2(-dz, dx);
      o.rotation.y += (THREE.MathUtils.clamp(yaw, -0.6, 0.6) - o.rotation.y) * 0.25;
    }
    px = nx; pz = nz;
    if (k >= 1) o.rotation.y = 0;
  }, e);
}

function driveAlong(car, pts, dur, e = ease.io) {
  const o = car.obj;
  const curve = new THREE.CatmullRomCurve3([o.position.clone(), ...pts.map(([x, z]) => new THREE.Vector3(x, 0, z))], false, 'centripetal');
  const tan = new THREE.Vector3();
  return tween(dur, (k) => {
    const q = curve.getPointAt(Math.min(1, k)); o.position.set(q.x, 0, q.z);
    curve.getTangentAt(Math.min(0.999, k), tan);
    o.rotation.y = THREE.MathUtils.clamp(Math.atan2(-tan.z, tan.x), -0.7, 0.7);
    if (k >= 1) o.rotation.y = 0;
  }, e);
}

/* ── fair randomness: a fresh, even shuffle every time ────────────── */
function rand() { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; }
function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

/* ── road blocks between the gates: always in view, the cars steer round them ── */
const BLOCKS = {
  cones(x, z) {
    const g = new THREE.Group(), cone = prefab([[new THREE.ConeGeometry(0.45, 1.3, 12), '#ff6d1f', M4(0, 0.75, 0)], [new THREE.CylinderGeometry(0.3, 0.36, 0.22, 12), '#ffffff', M4(0, 0.75, 0)], [new THREE.BoxGeometry(1, 0.12, 1), '#ff6d1f', M4(0, 0.06, 0)]]);
    [-2.2, 0, 2.2].forEach((dx, i) => { const m = new THREE.Mesh(cone, flat({ flatShading: false })); m.position.set(x + dx, 0, z + (i - 1) * 0.9); g.add(m); });
    return g;
  },
  barrels(x, z) {
    const g = new THREE.Group();
    const cols = ['#e53935', '#1e88e5', '#e53935'];
    [[-1, -0.7], [0.4, 0.8], [1.6, -0.5]].forEach(([dx, dz], i) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.5, 16), std(cols[i], { roughness: 0.4, metalness: 0.3 }));
      b.position.set(x + dx, 0.75, z + dz); g.add(b);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.15, 16), std('#ffffff')); ring.position.set(x + dx, 1.05, z + dz); g.add(ring);
    });
    return g;
  },
  barrier(x, z) {
    const g = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1, 3.2), [hazard, hazard, std('#ffffff'), std('#ffffff'), hazard, hazard]);
    board.position.set(x, 1.1, z); g.add(board);
    [-1.3, 1.3].forEach((dz) => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.2), std('#e9e9e9')); leg.position.set(x, 0.35, z + dz); g.add(leg); });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffb300' })); lamp.position.set(x, 1.8, z); lamp.userData.dyn = true; g.add(lamp);
    animated.push((t) => { lamp.visible = Math.sin(t * 8) > 0; });
    return g;
  },
  tyres(x, z) {
    const g = new THREE.Group(), tyre = new THREE.TorusGeometry(0.55, 0.24, 8, 18), m = std('#26292e', { roughness: 0.9 });
    [[0, 0, 0], [0, 0.42, 0], [0, 0.84, 0], [1.3, 0, 0.6], [1.3, 0.42, 0.6], [-1.2, 0, 0.5]].forEach(([dx, dy, dz]) => { const t = new THREE.Mesh(tyre, m); t.rotation.x = Math.PI / 2; t.position.set(x + dx, 0.25 + dy, z + dz); g.add(t); });
    return g;
  },
};
function buildBlocks() {
  const g = new THREE.Group();
  G.sections = [];
  const kinds = Object.keys(BLOCKS);
  for (let i = 0; i < NG; i++) {
    const x = gateX(i) + 14;
    const blocked = new Set(shuffle([...Array(LANES).keys()]).slice(0, LANES === 3 || rand() < 0.5 ? 1 : 2));
    blocked.forEach((l) => g.add(BLOCKS[kinds[Math.floor(rand() * kinds.length)]](x, laneZ(l))));
    G.sections.push({ x, blocked });
  }
  return g;
}

/* ── game state ───────────────────────────────────────────────────── */
const G = { players: [], turn: -1, phase: 'idle', running: false, clock: 0, shake: 0, camPos: new THREE.Vector3(), camLook: new THREE.Vector3(), focus: null, winner: null, sections: [], shotView: null };
const HAZARD_DMG = 15, SHOT_DMG = 20, BONUS = 15;

// the car whose turn it is waits PARK behind its wall; the camera sits CAM_BACK behind the car,
// low and level, and keeps that same angle while the car drives on to the next wall
const PARK = 26, CAM_Y = 5.0;
const camBack = () => (innerWidth / innerHeight < 1 ? 13 : 10);
function parkSpots() {
  // waiting cars line up in the two outside lanes behind their next gate, leaving the middle free;
  // the car whose turn it is waits in the middle at the front
  const groups = new Map();
  G.players.forEach((p, i) => {
    if (p.finished) return;
    const key = p.p; if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(i);
  });
  const spots = [];
  groups.forEach((list, gIndex) => {
    const gx = gateX(Math.min(gIndex, NG - 1));
    let k = 0;
    list.forEach((i) => {
      if (i === G.turn && G.phase !== 'idle') { spots[i] = { x: gx - PARK, z: 0 }; return; }
      spots[i] = { x: gx - PARK - 0.5 - Math.floor(k / 2) * 6.5, z: laneZ(k % 2 ? LANES - 1 : 0) }; k++;
    });
  });
  return spots;
}
async function arrangeCars(dur = 0.9) {
  const spots = parkSpots();
  await Promise.all(G.players.map((p, i) => {
    const s = spots[i]; if (!s) return null;
    const o = p.obj.position;
    if (Math.abs(o.x - s.x) < 0.05 && Math.abs(o.z - s.z) < 0.05) return null;
    return driveTo(p, s.x, s.z, dur, ease.io, s.x < o.x - 0.5);
  }));
}

function standings() {
  return G.players.map((p, i) => i).sort((a, b) => {
    const A = G.players[a], B = G.players[b];
    if (G.winner != null && (a === G.winner || b === G.winner)) return a === G.winner ? -1 : 1;
    if (A.finished !== B.finished) return A.finished ? -1 : 1;
    if (B.p !== A.p) return B.p - A.p;
    return B.power - A.power;
  });
}
function renderHud() {
  const order = standings();
  $('#board').innerHTML = order.map((i, r) => {
    const p = G.players[i], cls = p.power > 55 ? '' : p.power > 25 ? 'mid' : 'low';
    return `<div class="row ${i === G.turn ? 'now' : ''} ${p.out ? 'out' : ''}" style="--c:${p.color}"><span class="rk">${r + 1}</span><b>${esc(p.name)}</b><div class="pw ${cls}"><i style="width:${p.power}%"></i><span>${p.out ? '🔧' : p.power + '%'}</span></div></div>`;
  }).join('');
  const track = $('#track');
  if (!track.dataset.built) {
    track.dataset.built = 1;
    track.innerHTML = Array.from({ length: NG }, (_, i) => `<i class="tick" style="left:${((i + 1) / (NG + 1)) * 100}%"></i>`).join('') + '<span class="flag">🏁</span>' + G.players.map((p, i) => `<i class="dot" data-i="${i}" style="--c:${p.color}"></i>`).join('');
  }
  const seen = {};
  G.players.forEach((p, i) => {
    const d = track.querySelector(`.dot[data-i="${i}"]`); if (!d) return;
    const v = p.finished ? NG + 1 : p.p;
    seen[v] = (seen[v] || 0) + 1;
    d.style.left = `${(v / (NG + 1)) * 100}%`;
    d.style.top = `${3 - (seen[v] - 1) * 7}px`;
    d.style.zIndex = i === G.turn ? 5 : 1;
  });
  const cur = G.players[G.turn];
  if (cur) $('#lvl').textContent = `${Math.min(cur.p + 1, NG)} / ${NG}`;
  $('#turnStreak').textContent = cur && cur.streak ? '🔥'.repeat(Math.min(cur.streak, 4)) : '';
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function popText(text, cls, worldPos) {
  const v = worldPos.clone().project(camera);
  const el = document.createElement('div');
  el.className = 'pop ' + cls; el.textContent = text;
  el.style.left = `${THREE.MathUtils.clamp((v.x + 1) / 2 * innerWidth, 90, innerWidth - 90)}px`;
  el.style.top = `${THREE.MathUtils.clamp((1 - v.y) / 2 * innerHeight, 120, innerHeight - 120)}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

function lanesOn(on) { $('#lanes').classList.toggle('off', !on); }

function advance() {
  if (!G.running) return;
  const n = G.players.length;
  let i = G.turn;
  for (let k = 0; k < n; k++) {
    i = (i + 1) % n;
    const q = G.players[i];
    if (q.finished) continue;
    if (G.endAt != null && (q.turns || 0) >= G.endAt) break; // the round is complete
    return beginTurn(i);
  }
  if (G.finishers.length) {
    // all who crossed in the same round: the one with more power left wins
    G.winner = G.finishers.slice().sort((a, b) => G.players[b].power - G.players[a].power)[0];
    return endRace();
  }
}

async function beginTurn(i) {
  if (!G.running) return;
  G.turn = i;
  G.phase = 'move';
  const p = G.players[i];
  p.turns = (p.turns || 0) + 1;
  $('#turn').hidden = false;
  $('#turn').style.setProperty('--c', p.color);
  $('#turnName').textContent = p.name;
  $('#turnImg').src = CARS[p.car].img;
  G.focus = p;
  G.view = { x: gateX(Math.min(p.p, NG - 1)) };
  renderHud();
  lanesOn(false);
  await arrangeCars(0.7);
  if (!G.running) return;
  if (p.out) {
    // pit stop: this turn is spent repairing, then back in the race with 40 %
    popText('🔧 PIT STOP', 'good', p.obj.position.clone().add(new THREE.Vector3(0, 3, 0)));
    sfx.open();
    await tween(1.4, (k) => { p.power = Math.round(k * 40); renderHud(); });
    p.out = false; p.power = 40;
    renderHud();
    await wait(0.5);
    return advance();
  }
  G.phase = 'choose';
  // a door that already hit this player on this level stays shut for them
  const shut = p.hit[p.p] || [];
  document.querySelectorAll('#lanes [data-lane]').forEach((b) => {
    const no = shut.includes(+b.dataset.lane);
    b.classList.toggle('used', no); b.disabled = no;
  });
  markUsed(p);
  lanesOn(true);
}

async function choose(lane) {
  if (lane >= LANES) return;
  if (G.phase !== 'choose' || !G.running) return;
  if ((G.players[G.turn].hit[G.players[G.turn].p] || []).includes(lane)) return;
  G.phase = 'reveal';
  lanesOn(false); markUsed(null); hoverDoor(null);
  sfx.tap();
  const p = G.players[G.turn], gi = p.p, gate = gates[gi], gx = gate.x, z = laneZ(lane);
  if (window.GP_EDU && window.eduAsk) {
    // education copy: say the word first; a wrong answer spends the turn
    const rid = G.raceId;
    const ok = await window.eduAsk({ name: p.name, color: p.color });
    if (!G.running || rid !== G.raceId) return;
    if (!ok) {
      popText('TURN SKIPPED', 'bad', p.obj.position.clone().add(new THREE.Vector3(0, 3, 0)));
      await wait(1.1);
      return advance();
    }
  }
  const style = gate.style || 'color';
  // nothing is planned ahead: the trap is drawn the moment the door is picked. Every level always
  // keeps 2 safe paths (Easy 1 trap in 3, Hard 2 in 4), and a level can hit a player only once
  const hitHere = (p.hit[gi] || []).length;
  const isBad = hitHere === 0 && rand() < (LANES - 2) / LANES;
  if (isBad) (p.hit[gi] = p.hit[gi] || []).includes(lane) || p.hit[gi].push(lane);
  const type = p.traps[gi][lane];
  obstacleTick = [];
  obstacleGroup.clear();
  let pop = null, hitX = gx + 1;
  if (isBad && style === 'color') {
    const o = OBSTACLES[type](gx, z);
    pop = new THREE.Group(); pop.position.set(gx + 3.5, 0, z);
    o.g.position.set(-(gx + 3.5), 0, -z);
    pop.add(o.g); pop.scale.set(1, 0.001, 1); pop.visible = false;
    obstacleGroup.add(pop);
    // each hazard's motion is timed from its pop so it strikes just as the car arrives
    const off = { crusher: 0.78, hammer: 0.68, spikes: 0.09 }[type] || 0;
    let t0 = null;
    obstacleTick.push((t, dt) => { if (!pop.visible) return; if (t0 == null) t0 = t; o.tick(t - t0 + off, dt); });
    hitX = o.hit;
  }
  const door = gate.shutters[lane];
  if (style === 'color') {
    sfx.open();
    await Promise.all([driveTo(p, gx - PARK + 3, z, 0.6), tween(0.6, (k) => { door.scale.y = 1 - k * 0.94; }, ease.out)]);
  } else {
    await driveTo(p, gx - PARK + 3, z, 0.6);
  }
  await wait(0.3);
  if (!G.running) return;
  sfx.rev();
  // suspense: every door looks the same until the car reaches it. The car always charges right
  // up to the wall with the camera held still; only then does the door give way or hit back.
  const RUSH = 0.7, rushFrom = p.obj.position.x, revealX = gx - 7.5;
  await driveTo(p, revealX, z, RUSH, ease.in);
  if (!G.running) return;
  if (!isBad) {
    // clear lane: race on through the gate, round the road blocks, to the next gate
    const last = gi === NG - 1;
    const sec = G.sections[gi];
    let fl = lane;
    if (sec.blocked.has(lane)) {
      const free = [...Array(LANES).keys()].filter((l) => !sec.blocked.has(l)).sort((a, b) => Math.abs(a - lane) - Math.abs(b - lane) || rand() - 0.5);
      fl = free[0];
    }
    const zf = laneZ(fl);
    const end = last ? FINX - 16 : gateX(gi + 1) - PARK;
    const pts = [[gx + 5, z], [sec.x - 5, zf], [sec.x + 5, zf], [sec.x + 13, 0], [end, 0]];
    G.driving = true; G.view = null; G.follow = p;
    const runLen = end - revealX, T = 1.3 + runLen / 62;
    // carry on at the speed of the charge, then ease into the next wall
    const v0 = (3 * (revealX - rushFrom) / RUSH) * T / runLen, s0 = Math.min(2.4, Math.max(0, v0));
    const carry = (k) => s0 * k + (3 - 2 * s0) * k * k + (s0 - 2) * k * k * k;
    const drive = driveAlong(p, pts, T, carry);
    G.runUntil = G.clock + T;
    if (style === 'ice' || style === 'crate') {
      // the car smashes straight through the block
      await until(() => p.obj.position.x > gx - 3.3, 3);
      smash(door, style);
    } else if (style === 'fire') {
      douse(door, 0.25);
      await wait(0.3);
    } else await wait(0.3);
    popText('SAFE!', 'good', new THREE.Vector3(gx + 2, 3, z));
    sfx.good();
    p.p += 1;
    p.streak = (p.streak || 0) + 1;
    renderHud();
    await drive;
    G.driving = false; G.follow = null;
    if (style === 'color') tween(0.45, (k) => { door.scale.y = 0.06 + k * 0.94; }, ease.in);
    else restoreDoor(door);
    if (last) {
      p.finished = true; G.finishers.push(G.turn); if (G.endAt == null) G.endAt = p.turns;
      // wait at the side before the line while the rest of the round plays
      const k = G.finishers.length - 1;
      await driveTo(p, FINX - 16 - Math.floor(k / 2) * 7, laneZ(k % 2 ? LANES - 1 : 0), 0.7, ease.io);
    }
    // rewards for a run of safe gates
    if (p.streak % 4 === 0) {
      const before = p.power;
      p.power = Math.min(100, p.power + BONUS);
      popText(`+${p.power - before || 0}% ❤️`, 'good', p.obj.position.clone().add(new THREE.Vector3(0, 3, 0)));
      sfx.good(); renderHud();
      await wait(1);
    }
    if (!last && p.streak % 3 === 0) await shootTurn(G.turn);
    obstacleGroup.clear(); obstacleTick = [];
    // one door a turn: everyone gets the same number of tries
    return advance();
  }
  if (style !== 'color') {
    await blockHit(p, door, style, lane, gx, z);
    if (!G.running) return;
    advance();
    return;
  }
  // hazard: it springs out of the road right in front of the car and hits it
  const drive = driveTo(p, hitX - 2.2, z, 0.28, ease.lin);
  pop.visible = true;
  noise(0.25, 0.35, 500); tone(300, 90, 0.25, 'square', 0.1);
  puff(new THREE.Vector3(gx + 3.5, 0.5, z), '#b9a58a', 4, 0.8, 1);
  const backOut = (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
  tween(0.28, (k) => { pop.scale.y = Math.max(0.001, k); }, backOut);
  await drive;
  p.streak = 0;
  hurt(p, HAZARD_DMG, new THREE.Vector3(hitX - 0.4, 1.2, z), type === 'fire' ? ['#ff6a00', '#ffd54a', '#ff3b30'] : undefined);
  await tween(0.8, (k) => { p.obj.position.x = hitX - 2.2 - k * 8; p.obj.rotation.y = Math.sin(k * Math.PI) * 0.5 * (lane < 2 ? 1 : -1); }, ease.out);
  p.obj.rotation.y = 0;
  await tween(0.35, (k) => { pop.scale.y = Math.max(0.001, 1 - k); }, ease.in);
  renderHud();
  await wait(0.3);
  await tween(0.45, (k) => { door.scale.y = 0.06 + k * 0.94; }, ease.in);
  obstacleGroup.clear(); obstacleTick = [];
  advance();
}

/* ── ice, fire and crate doors ────────────────────────────────────── */
async function until(fn, max = 4) { let t = 0; while (!fn() && t < max && G.running) { await wait(0.016); t += 0.016; } }
const shardGeo = new THREE.IcosahedronGeometry(0.42, 0);
const plankGeo = new THREE.BoxGeometry(0.16, 0.34, 1.4);
const shardMat = std('#c8f1ff', { roughness: 0.08, metalness: 0.1, emissive: '#8fdcff', emissiveIntensity: 0.4, flatShading: true });
const plankMat = std('#c08143', { roughness: 0.8, flatShading: true });
const charMat = std('#3a2a20', { roughness: 0.9, flatShading: true });
function debris(at, kind, n, push = 1) {
  if (fx.list.length > 200) n = Math.ceil(n / 2);
  const geo = kind === 'ice' ? shardGeo : plankGeo, mat = kind === 'ice' ? shardMat : kind === 'burnt' ? charMat : plankMat;
  const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; fx.group.add(im);
  const w = doorW(), P = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
  for (let i = 0; i < n; i++) P.push({
    p: new THREE.Vector3(at.x + (Math.random() - 0.5) * 1.2, 0.3 + Math.random() * BH * 0.95, at.z + (Math.random() - 0.5) * w),
    v: new THREE.Vector3((3 + Math.random() * 11) * push, 2 + Math.random() * 8, (Math.random() - 0.5) * 11),
    r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
    w: new THREE.Vector3((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16),
    s: kind === 'ice' ? 0.45 + Math.random() * 1.2 : 0.6 + Math.random() * 0.8,
  });
  fx.list.push({ life: 2, t: 0, step(dt) {
    const fade = Math.min(1, (this.life - this.t) / 0.5);
    for (let i = 0; i < n; i++) {
      const d = P[i];
      d.v.y -= 22 * dt; d.p.addScaledVector(d.v, dt);
      if (d.p.y < 0.12) { d.p.y = 0.12; d.v.y *= -0.32; d.v.x *= 0.65; d.v.z *= 0.65; d.w.multiplyScalar(0.6); }
      d.r.addScaledVector(d.w, dt);
      q.setFromEuler(e.set(d.r.x, d.r.y, d.r.z));
      im.setMatrixAt(i, m4.compose(d.p, q, sc.setScalar(Math.max(0.001, d.s * fade))));
    }
    im.instanceMatrix.needsUpdate = true;
  }, done() { fx.group.remove(im); im.dispose(); } });
}
function smash(door, style) {
  const at = door.position.clone();
  door.visible = false;
  G.shake = 0.45;
  if (style === 'ice') {
    debris(at, 'ice', 34, 1);
    sparks(at.clone().setY(3), 60, ['#ffffff', '#bdefff', '#7fd4f6']);
    for (let k = 0; k < 4; k++) puff(at.clone().add(new THREE.Vector3(1, 0.6 + k, (Math.random() - 0.5) * 3)), '#eaf8ff', 3, 0.9, 1.2);
    noise(0.45, 0.55, 4200); tone(2200, 700, 0.3, 'triangle', 0.08); tone(3100, 1200, 0.22, 'sine', 0.06, 0.05);
  } else {
    debris(at, 'wood', 26, 1);
    for (let k = 0; k < 4; k++) puff(at.clone().add(new THREE.Vector3(1, 0.5 + k * 0.8, (Math.random() - 0.5) * 3)), '#c9a77f', 2.6, 0.9, 1);
    noise(0.35, 0.55, 700); tone(170, 55, 0.25, 'square', 0.1);
  }
}
async function douse(door, dur = 0.6) {
  // safe fire: the flames die down and the way is clear
  const ud = door.userData;
  noise(0.7, 0.25, 2600);
  for (let k = 0; k < 6; k++) setTimeout(() => puff(door.position.clone().add(new THREE.Vector3(0, 1 + Math.random() * 4, (Math.random() - 0.5) * doorW())), '#d7dbe0', 3, 1.4, 2.5), k * 80);
  await tween(dur, (k) => { ud.heat = 1 - k; ud.fire.scale.set(1, Math.max(0.001, 1 - k), 1); }, ease.in);
  ud.fire.visible = false;
}
function restoreDoor(door) {
  const ud = door.userData;
  if (ud.style === 'fire') {
    ud.fire.visible = true; ud.heat = 1;
    tween(0.5, (k) => { ud.fire.scale.set(1, Math.max(0.001, k), 1); }, ease.out);
    return;
  }
  door.visible = true;
  const backOut = (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
  tween(0.5, (k) => { door.scale.set(1, Math.max(0.001, k), 1); }, backOut);
}
async function blockHit(p, door, style, lane, gx, z) {
  const ud = door.userData;
  const stopX = gx - 0.76 - (p.obj.userData.len || 4.4) / 2 - 0.1;
  if (style === 'fire') {
    // the car drives into the fire: it flares up and burns the car
    await driveTo(p, gx - 3.6, z, 0.12, ease.lin);
    tween(0.25, (k) => { ud.heat = 1 + k * 0.9; });
    noise(0.8, 0.45, 600); tone(120, 60, 0.4, 'sawtooth', 0.06);
    for (let k = 0; k < 8; k++) setTimeout(() => puff(p.obj.position.clone().add(new THREE.Vector3(0.5, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 2)), k % 2 ? '#ff8a2a' : '#4b5058', 2.2, 1, 2.5), k * 60);
    p.streak = 0;
    hurt(p, HAZARD_DMG, new THREE.Vector3(gx - 1.6, 1.4, z), ['#ff6a00', '#ffd54a', '#ff3b30']);
    await tween(0.8, (k) => { p.obj.position.x = gx - 3.6 - k * 7; p.obj.rotation.y = Math.sin(k * Math.PI) * 0.45 * (lane < LANES / 2 ? 1 : -1); }, ease.out);
    p.obj.rotation.y = 0;
    await tween(0.5, (k) => { ud.heat = 1.9 - k * 0.9; });
  } else if (style === 'ice') {
    // solid ice: the car slams into it and bounces off
    await driveTo(p, stopX, z, 0.14, ease.lin);
    ud.crack.visible = true; ud.crack.material.opacity = 1;
    debris(door.position.clone().add(new THREE.Vector3(-0.9, 0, 0)), 'ice', 10, -0.6);
    tween(0.5, (k) => { door.position.z = z + Math.sin(k * Math.PI * 7) * 0.09 * (1 - k); });
    tone(900, 300, 0.2, 'triangle', 0.08);
    p.streak = 0;
    hurt(p, HAZARD_DMG, new THREE.Vector3(stopX + 2, 1.3, z), ['#ffffff', '#bdefff', '#7fd4f6']);
    await tween(0.8, (k) => { p.obj.position.x = stopX - k * 7; p.obj.rotation.y = Math.sin(k * Math.PI) * 0.45 * (lane < LANES / 2 ? 1 : -1); }, ease.out);
    p.obj.rotation.y = 0;
    await wait(0.3);
    await tween(0.5, (k) => { ud.crack.material.opacity = 1 - k; });
    ud.crack.visible = false; door.position.z = z;
  } else {
    // a TNT crate: it blows up in the car's face
    await driveTo(p, stopX, z, 0.14, ease.lin);
    const at = door.position.clone();
    door.visible = false;
    debris(at, 'burnt', 22, -0.8);
    sparks(at.clone().setY(2.5), 120, ['#ffd54a', '#ff8a1f', '#ff3b30', '#ffffff']);
    for (let k = 0; k < 10; k++) puff(at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, 0.6 + Math.random() * 4, (Math.random() - 0.5) * 4)), k % 3 ? '#4b5058' : '#ff8a2a', 4, 1.3, 2);
    noise(0.9, 0.6, 320); tone(90, 30, 0.6, 'sawtooth', 0.12);
    p.streak = 0;
    hurt(p, HAZARD_DMG, new THREE.Vector3(stopX + 2, 1.3, z), ['#ff6a00', '#ffd54a', '#ff3b30']);
    G.shake = 0.9;
    await tween(0.85, (k) => { p.obj.position.x = stopX - k * 8; p.obj.rotation.y = Math.sin(k * Math.PI) * 0.55 * (lane < LANES / 2 ? 1 : -1); }, ease.out);
    p.obj.rotation.y = 0;
    await wait(0.3);
    restoreDoor(door);
    await wait(0.4);
  }
  renderHud();
  await wait(0.3);
}
function markUsed(p) {
  gates.forEach((g) => g.shutters.forEach((d) => { d.userData.x.visible = false; }));
  if (!p || p.p >= NG) return;
  (p.hit[p.p] || []).forEach((l) => { const d = gates[p.p].shutters[l]; if (d) d.userData.x.visible = true; });
}
let hovered = null;
function hoverDoor(d) {
  if (hovered === d) return;
  if (hovered) hovered.userData.hover = 0;
  hovered = d;
  if (d) d.userData.hover = 1;
  renderer.domElement.style.cursor = d ? 'pointer' : '';
}

function hurt(p, dmg, at, colors) {
  p.power = Math.max(0, p.power - dmg);
  sparks(at, 90, colors);
  puff(at.clone(), '#8b939c', 3);
  sfx.crash();
  G.shake = 0.6;
  popText(`−${dmg}%`, 'bad', at.clone().add(new THREE.Vector3(0, 2.5, 0)));
  const body = p.obj.userData.body;
  tween(0.7, (k) => { body.rotation.z = Math.sin(k * Math.PI * 3) * 0.12 * (1 - k); body.rotation.x = Math.sin(k * Math.PI * 4) * 0.08 * (1 - k); });
  if (p.power <= 0 && !p.out) { p.out = true; setTimeout(() => popText('0% · PIT STOP', 'bad', p.obj.position.clone().add(new THREE.Vector3(0, 3, 0))), 700); }
  renderHud();
}

/* ── 3 safe gates in a row: shoot another car ─────────────────────── */
function pickTarget(si) {
  return new Promise((res) => {
    const list = $('#shootList');
    list.innerHTML = G.players.map((q, i) => (i === si || q.finished ? '' : `<button data-t="${i}" style="--c:${q.color}"><img src="${CARS[q.car].img}" alt=""><b>${esc(q.name)}</b><span>${q.power}%</span></button>`)).join('');
    $('#shoot').hidden = false;
    list.onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; sfx.tap(); $('#shoot').hidden = true; res(+b.dataset.t); };
  });
}
/* a roof-mounted 6-barrel gun: it rises from the roof, locks on with a laser,
   and fires a long burst; every round is a tracer with a muzzle flash and a
   brass shell, and it leaves a real hole where it hits the other car */
const gunDark = std('#262b33', { metalness: 0.85, roughness: 0.35 });
const gunSteel = std('#6b7685', { metalness: 0.95, roughness: 0.22 });
const gunOlive = std('#4d5a3a', { roughness: 0.65, metalness: 0.2 });
const flashTex = canvasTex(128, 128, (x, w, h) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,235,1)'); g.addColorStop(0.22, 'rgba(255,226,130,.95)'); g.addColorStop(0.55, 'rgba(255,140,40,.35)'); g.addColorStop(1, 'rgba(255,90,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,244,200,.95)';
  for (let i = 0; i < 6; i++) { x.save(); x.translate(64, 64); x.rotate(i * Math.PI / 3 + (i % 2) * 0.2); x.beginPath(); x.moveTo(0, -5); x.lineTo(i % 2 ? 44 : 63, 0); x.lineTo(0, 5); x.fill(); x.restore(); }
});
const holeTex = canvasTex(64, 64, (x) => {
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(8,8,8,1)'); g.addColorStop(0.3, 'rgba(22,22,22,.97)'); g.addColorStop(0.42, 'rgba(90,90,90,.85)'); g.addColorStop(0.55, 'rgba(210,210,210,.55)'); g.addColorStop(0.75, 'rgba(60,60,60,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = 'rgba(30,30,30,.6)'; x.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + Math.random() * 0.4; x.beginPath(); x.moveTo(32 + Math.cos(a) * 9, 32 + Math.sin(a) * 9); x.lineTo(32 + Math.cos(a) * 24, 32 + Math.sin(a) * 24); x.stroke(); }
});
const tracerGeo = new THREE.BoxGeometry(0.06, 0.06, 1);
const tracerMat = new THREE.MeshBasicMaterial({ color: '#ffcf6a', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
const laserMat = new THREE.MeshBasicMaterial({ color: '#ff2a2a', transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
const shellGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.16, 6);
const shellMat = std('#d9a93a', { metalness: 1, roughness: 0.3 });
const holeGeo = new THREE.PlaneGeometry(0.26, 0.26);
const holeMat = new THREE.MeshBasicMaterial({ map: holeTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });

function buildGun(color) {
  const g = new THREE.Group();                      // turns left / right
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.2, 20), gunSteel); ring.position.y = 0.1; g.add(ring);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.5, 12), gunDark); post.position.y = 0.45; g.add(post);
  const pitch = new THREE.Group(); pitch.position.y = 0.74; g.add(pitch);   // tilts up / down
  const kick = new THREE.Group(); pitch.add(kick);                            // recoil
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.4, 0.42), gunDark); body.position.x = 0.05; kick.add(body);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.44), std(color, { roughness: 0.4 })); stripe.position.set(0.05, 0.08, 0); kick.add(stripe);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.12), gunSteel); rail.position.set(0.05, 0.23, 0); kick.add(rail);
  const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.4, 12), gunSteel); scope.rotation.z = Math.PI / 2; scope.position.set(0.05, 0.33, 0); kick.add(scope);
  [-0.13, 0.13].forEach((z) => { const h = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.07), gunDark); h.position.set(-0.52, -0.05, z); h.rotation.z = 0.35; kick.add(h); });
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.28, 18), gunOlive); drum.rotation.x = Math.PI / 2; drum.position.set(-0.05, -0.08, 0.38); kick.add(drum);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.22), std('#b08a2e', { metalness: 0.8, roughness: 0.4 })); belt.position.set(0.18, 0.02, 0.26); kick.add(belt);
  const spin = new THREE.Group(); spin.position.x = 0.55; kick.add(spin);   // the barrels spin
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.35, 8), gunSteel);
    br.rotation.z = Math.PI / 2; br.position.set(0.68, Math.cos(a) * 0.1, Math.sin(a) * 0.1); spin.add(br);
  }
  [0.15, 0.9, 1.3].forEach((x) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 16), gunDark); c.rotation.z = Math.PI / 2; c.position.x = x; spin.add(c); });
  const muzzle = new THREE.Object3D(); muzzle.position.x = 1.95; kick.add(muzzle);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  flash.position.x = 2.15; flash.visible = false; kick.add(flash);
  const eject = new THREE.Object3D(); eject.position.set(0.1, 0.05, -0.24); kick.add(eject);
  return { g, pitch, kick, spin, muzzle, flash, eject };
}
function disposeTree(o) { o.traverse((c) => { if (c.geometry && c.geometry !== tracerGeo && c.geometry !== shellGeo && c.geometry !== holeGeo) c.geometry.dispose(); }); }
function gunshot() { noise(0.09, 0.55, 1100); noise(0.05, 0.3, 3800); tone(170, 42, 0.11, 'square', 0.09); }
function shell(from, side) {
  const m = new THREE.Mesh(shellGeo, shellMat); m.position.copy(from); fx.group.add(m);
  const v = new THREE.Vector3(side.x * 3 + (rand() - 0.5), 3 + rand() * 2, side.z * 3 + (rand() - 0.5)), spinV = 10 + rand() * 20;
  fx.list.push({ life: 1.6, t: 0, step(dt) {
    v.y -= 16 * dt; m.position.addScaledVector(v, dt); m.rotation.x += spinV * dt; m.rotation.z += spinV * 0.7 * dt;
    if (m.position.y < 0.05) { m.position.y = 0.05; v.y = Math.abs(v.y) * 0.35; v.x *= 0.6; v.z *= 0.6; if (Math.abs(v.y) > 1) tone(4200, 3600, 0.04, 'sine', 0.015); }
  }, done() { fx.group.remove(m); } });
}
function bulletHole(t, hit) {
  const body = t.obj.userData.body;
  const n = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(-1, 0, 0);
  const m = new THREE.Mesh(holeGeo, holeMat);
  m.position.copy(hit.point).addScaledVector(n, 0.012);
  scene.add(m); m.lookAt(hit.point.clone().add(n)); m.rotateZ(rand() * 6.28); m.scale.setScalar(0.7 + rand() * 0.6);
  body.attach(m); m.userData.hole = true;
  const holes = body.children.filter((c) => c.userData.hole);
  if (holes.length > 60) body.remove(holes[0]);
}

async function shootTurn(si) {
  const s = G.players[si];
  if (!G.players.some((q, i) => i !== si && !q.finished)) return;
  G.phase = 'shoot';
  popText('🔫 SHOOT!', 'good', s.obj.position.clone().add(new THREE.Vector3(0, 3, 0)));
  const ti = await pickTarget(si);
  if (!G.running) return;
  const t = G.players[ti];
  const gun = buildGun(s.color);
  const roof = (s.obj.userData.h || 1.2);
  gun.g.position.set(-0.35, roof - 0.9, 0);
  s.obj.userData.body.add(gun.g);
  const sp = s.obj.position, tp = t.obj.position;
  const far = sp.distanceTo(tp) > 26;
  G.shotView = { a: s, b: t, mode: 'a', roof };
  // the hatch opens and the gun rises out of the roof
  noise(0.4, 0.12, 600); tone(180, 420, 0.55, 'sawtooth', 0.035);
  await tween(0.65, (k) => { gun.g.position.y = roof - 0.9 + k * 0.92; }, ease.out);
  // turn and lock on: a red laser finds the target
  const laser = new THREE.Mesh(tracerGeo, laserMat); fx.group.add(laser);
  const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: '#ff2020', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); dot.scale.setScalar(0.5); fx.group.add(dot);
  const mz = new THREE.Vector3(), aimPt = new THREE.Vector3(), gp = new THREE.Vector3();
  const tBox = () => new THREE.Box3().setFromObject(t.obj.userData.body);
  let box = tBox();
  const aimAngles = (pt) => {
    gun.pitch.getWorldPosition(gp);
    const d = pt.clone().sub(gp);
    return [Math.atan2(-d.z, d.x) - s.obj.rotation.y, Math.atan2(d.y, Math.hypot(d.x, d.z))];
  };
  const laserTo = (pt) => {
    gun.muzzle.getWorldPosition(mz);
    const len = mz.distanceTo(pt);
    laser.position.lerpVectors(mz, pt, 0.5); laser.lookAt(pt); laser.scale.set(0.35, 0.35, len);
    laserMat.opacity = 0.45 + Math.random() * 0.35;
    dot.position.copy(pt); dot.scale.setScalar(0.45 + Math.random() * 0.2);
  };
  box.getCenter(aimPt);
  const [yaw, pit] = aimAngles(aimPt);
  tone(300, 600, 0.6, 'sawtooth', 0.025);
  await tween(0.75, (k) => { gun.g.rotation.y = yaw * k; gun.pitch.rotation.z = pit * k; laserTo(aimPt); }, ease.io);
  noise(0.05, 0.35, 3000); await wait(0.12); noise(0.05, 0.35, 2400);   // click, clack
  await tween(0.55, () => laserTo(aimPt), ease.lin);
  // fire: a long burst
  const N = 24, RATE = 0.07, ray = new THREE.Raycaster();
  const side = new THREE.Vector3(), ej = new THREE.Vector3();
  let spinSpeed = 0;
  const spinner = { life: 99, t: 0, step(dt) { gun.spin.rotation.x += spinSpeed * dt; if (!G.shotView) this.t = this.life; }, done() {} };
  fx.list.push(spinner);
  await tween(0.3, (k) => { spinSpeed = k * 40; laserTo(aimPt); }, ease.in);
  const rounds = [];
  for (let n = 0; n < N; n++) {
    rounds.push(wait(n * RATE).then(async () => {
      if (!G.running) return;
      box = tBox();
      // each round goes to a random spot on the target car; a ray finds the exact point on its body
      const want = new THREE.Vector3(
        THREE.MathUtils.lerp(box.min.x, box.max.x, 0.12 + rand() * 0.76),
        THREE.MathUtils.lerp(box.min.y, box.max.y, 0.25 + rand() * 0.65),
        THREE.MathUtils.lerp(box.min.z, box.max.z, 0.12 + rand() * 0.76));
      gun.muzzle.getWorldPosition(mz);
      const from = mz.clone();
      ray.set(from, want.clone().sub(from).normalize());
      const hit = ray.intersectObject(t.obj.userData.body, true).find((h) => h.object.isMesh && !h.object.userData.hole);
      const end = hit ? hit.point.clone() : want;
      laserTo(end);
      // muzzle flash, recoil, brass
      gun.flash.visible = true; gun.flash.material.rotation = rand() * 6.28; gun.flash.scale.setScalar(0.9 + rand() * 0.8);
      wait(0.04).then(() => { gun.flash.visible = false; });
      gun.kick.position.x = -0.12; tween(0.06, (k) => { gun.kick.position.x = -0.12 * (1 - k); }, ease.out);
      gunshot();
      if (G.shotView && G.shotView.mode === 'a') G.shake = Math.max(G.shake, 0.12);
      gun.eject.getWorldPosition(ej);
      side.set(0, 0, -1).applyQuaternion(gun.g.getWorldQuaternion(new THREE.Quaternion()));
      shell(ej, side);
      if (n % 3 === 0) puff(from.clone(), '#d9dde2', 0.9, 0.5, 1.2);
      // the tracer
      const tr = new THREE.Mesh(tracerGeo, tracerMat); tr.scale.set(1, 1, 3.2); tr.position.copy(from); tr.lookAt(end); fx.group.add(tr);
      const dist = from.distanceTo(end);
      await tween(Math.max(0.04, dist / 240), (k) => tr.position.lerpVectors(from, end, k), ease.lin);
      fx.group.remove(tr);
      // impact: sparks, a hole in the body, a shudder
      sparks(end, 12, ['#fff6c8', '#ffd54a', '#ff9a3c']);
      if (rand() < 0.5) puff(end.clone(), '#7c8590', 0.9, 0.6, 1.2);
      if (hit) bulletHole(t, hit);
      if (rand() < 0.35) tone(2600 + rand() * 1200, 1300, 0.12, 'sine', 0.03); else noise(0.05, 0.25, 4200);
      const b = t.obj.userData.body;
      b.rotation.z = (rand() - 0.5) * 0.06; b.rotation.x = (rand() - 0.5) * 0.05;
      if (G.shotView && G.shotView.mode !== 'a') G.shake = Math.max(G.shake, 0.18);
    }));
  }
  // the camera follows the bullets to the target
  wait(far ? 0.45 : 0.25).then(() => { if (G.shotView) G.shotView.mode = far ? 'b' : 'mid'; });
  await Promise.all(rounds);
  laser.visible = false; dot.visible = false;
  // the last hit: the car is thrown sideways, smoking
  hurt(t, SHOT_DMG, t.obj.position.clone().add(new THREE.Vector3(0, 1.2, 0)));
  const z0 = t.obj.position.z, dir = z0 > 0 ? -1 : 1;
  tween(0.9, (k) => { t.obj.rotation.y = Math.sin(k * Math.PI) * 0.45 * dir; t.obj.position.z = z0 + Math.sin(k * Math.PI) * 0.7 * dir; }, ease.out)
    .then(() => { t.obj.rotation.y = 0; t.obj.position.z = z0; });
  for (let k = 0; k < 4; k++) puff(t.obj.position.clone().add(new THREE.Vector3(-1.6, 0.3, (k - 1.5) * 0.6)), '#c9ced4', 2.4, 1.2, 1);
  await tween(0.6, (k) => { spinSpeed = 40 * (1 - k); }, ease.out);
  await wait(0.8);
  fx.group.remove(laser); fx.group.remove(dot); dot.material.dispose();
  await tween(0.45, (k) => { gun.g.rotation.y = yaw * (1 - k); gun.pitch.rotation.z = pit * (1 - k); gun.g.position.y = roof + 0.02 - k * 0.92; }, ease.in);
  gun.g.removeFromParent(); disposeTree(gun.g); gun.flash.material.dispose();
  G.shotView = null;
  await wait(0.4);
}

/* the finish: the winner races through the line, then every car takes its
   place on the podium, 6 to 1, and the winner gets the trophy */
function firework(pos) {
  const n = 80, cols = [['#ff5d5d', '#ffd54a'], ['#4fc3ff', '#ffffff'], ['#7bd35a', '#ffd54a'], ['#ff7eb3', '#9b7bff']][Math.floor(rand() * 4)];
  const geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3), col = new Float32Array(n * 3), v = [];
  for (let i = 0; i < n; i++) {
    p.set([pos.x, pos.y, pos.z], i * 3);
    const c = new THREE.Color(cols[i % 2]); col.set([c.r, c.g, c.b], i * 3);
    const d = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(7 + rand() * 4);
    v.push(d);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.7, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  fx.group.add(pts);
  noise(0.5, 0.18, 380); tone(90, 40, 0.4, 'sine', 0.12);
  fx.list.push({ life: 1.7, t: 0, step(dt) { const a = geo.attributes.position; for (let i = 0; i < n; i++) { v[i].multiplyScalar(1 - dt * 1.6); v[i].y -= 5 * dt; a.array[i * 3] += v[i].x * dt; a.array[i * 3 + 1] += v[i].y * dt; a.array[i * 3 + 2] += v[i].z * dt; } a.needsUpdate = true; pts.material.opacity = 1 - Math.pow(this.t / this.life, 2); }, done() { fx.group.remove(pts); geo.dispose(); pts.material.dispose(); } });
}
function confettiRain() {
  const n = 500, geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3), col = new Float32Array(n * 3), sp = [];
  const cols = ['#ff5d5d', '#ffd54a', '#4fc3ff', '#7bd35a', '#ff7eb3', '#9b7bff', '#ffffff'];
  for (let i = 0; i < n; i++) {
    p.set([PODX - 14 + rand() * 26, rand() * 22, -15 + rand() * 30], i * 3);
    const c = new THREE.Color(cols[i % cols.length]); col.set([c.r, c.g, c.b], i * 3);
    sp.push(1.5 + rand() * 2.5);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.28, vertexColors: true }));
  fx.group.add(pts);
  return { pts, step(dt, t) { const a = geo.attributes.position.array; for (let i = 0; i < n; i++) { a[i * 3 + 1] -= sp[i] * dt; a[i * 3 + 2] += Math.sin(t * 2 + i) * dt * 0.8; if (a[i * 3 + 1] < 0.1) a[i * 3 + 1] = 20 + rand() * 4; } geo.attributes.position.needsUpdate = true; }, dispose() { fx.group.remove(pts); geo.dispose(); pts.material.dispose(); } };
}
function buildTrophy() {
  const gold = std('#ffc93a', { metalness: 0.55, roughness: 0.28, emissive: '#7a5200', emissiveIntensity: 0.35 });
  const g = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.55, 0], [0.55, 0.12], [0.16, 0.22], [0.12, 0.7], [0.3, 0.85], [0.75, 1.15], [0.85, 1.9], [0.8, 1.95], [0.7, 1.3], [0, 1.25]].map(([x, y]) => new THREE.Vector2(x, y)), 32), gold);
  g.add(cup);
  [-1, 1].forEach((sd) => { const h = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 10, 24, Math.PI), gold); h.position.set(0, 1.5, sd * 0.85); h.rotation.set(0, Math.PI / 2, -Math.PI / 2 * sd); g.add(h); });
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.25), std('#ffffff', { metalness: 0.6, roughness: 0.2, emissive: '#fff2b0', emissiveIntensity: 0.6 })); star.position.y = 2.3; g.add(star);
  return g;
}
function cineFrame() {
  // keep the whole podium in view, on wide screens and phones
  const wide = innerWidth / innerHeight < 1;
  camera.fov = wide ? 64 : 46; camera.updateProjectionMatrix();
  const hf = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
  return Math.min(40, Math.max(22, (wide ? 10.2 : 15.5) / Math.tan(hf)));
}
async function endRace() {
  G.running = false; G.phase = 'over';
  const race = G.raceId;
  lanesOn(false);
  renderHud();
  $('#lanes').style.visibility = 'hidden';
  $('#turn').hidden = true;
  const w = G.players[G.winner];
  const order = standings();
  // 1. full speed through the finish line, seen from beside the line
  G.cine = { pos: new THREE.Vector3(FINX + 7, 2.2, -12.5), look: () => w.obj.position.clone().add(new THREE.Vector3(0, 1, 0)), kp: 50, kl: 10 };
  G.camPos.copy(G.cine.pos);
  sfx.rev();
  let crossed = false;
  const x0 = w.obj.position.x;
  await tween(2.3, (k) => {
    w.obj.position.x = x0 + (FINX + 62 - x0) * k; w.obj.position.z *= 0.95;
    if (Math.random() < 0.5) puff(w.obj.position.clone().add(new THREE.Vector3(-2.2, 0.3, (Math.random() - 0.5) * 1.4)), '#e3e6ea', 1.6, 0.8, 0.6);
    if (!crossed && w.obj.position.x > FINX) {
      crossed = true;
      sfx.win(); G.shake = 0.3;
      [-9, 9].forEach((z) => firework(new THREE.Vector3(FINX, 11, z)));
      sparks(new THREE.Vector3(FINX + 2, 2, 0), 120, ['#ff5d5d', '#ffd54a', '#4fc3ff', '#7bd35a', '#ff7eb3']);
      popText('🏁 ' + w.name + '!', 'good', new THREE.Vector3(FINX + 4, 5, 0));
    }
  }, (k) => k * (0.75 + 0.25 * k));
  if (G.raceId !== race) return;
  // 2. a white flash, and everyone is on the podium
  const fl = $('#flash'); fl.classList.add('on');
  await wait(0.35);
  if (G.raceId !== race) return;
  $('#hud').hidden = true;
  fx.list.forEach((f) => f.done && f.done()); fx.list.length = 0;
  order.forEach((pi, r) => {
    const p = G.players[pi], at = podiumSpot(r);
    p.obj.position.copy(at); p.obj.rotation.set(0, Math.PI, 0); p.obj.visible = false;
    p.obj.userData.body.rotation.set(0, 0, 0);
  });
  const d = cineFrame();
  const tall = innerWidth / innerHeight < 1;
  G.cine = { pos: new THREE.Vector3(PODX - d - (tall ? 4 : 14), tall ? 13 : 12, 0), look: () => new THREE.Vector3(PODX - (tall ? 3 : 6), tall ? -1.5 : -2.6, 0), kp: 1.2, kl: 3 };
  G.camPos.set(PODX - d - 20, 12, 0); G.camLook.set(PODX - 5, 1.2, 0);
  G.party = { w, rain: confettiRain(), trophy: null, next: 0.6 };
  fl.classList.remove('on');
  await wait(0.5);
  // 3. cars drop in, last place first
  for (let r = order.length - 1; r >= 0; r--) {
    if (G.raceId !== race) return;
    const p = G.players[order[r]], at = podiumSpot(r);
    p.obj.visible = true;
    tone(300 + (order.length - r) * 90, 500 + (order.length - r) * 120, 0.2, 'triangle', 0.1);
    await tween(r === 0 ? 0.7 : 0.45, (k) => { p.obj.position.y = at.y + (1 - k) * 9; }, (k) => { const n1 = 7.5625, d1 = 2.75; if (k < 1 / d1) return n1 * k * k; if (k < 2 / d1) return n1 * (k -= 1.5 / d1) * k + 0.75; if (k < 2.5 / d1) return n1 * (k -= 2.25 / d1) * k + 0.9375; return n1 * (k -= 2.625 / d1) * k + 0.984375; });
    puff(at.clone().add(new THREE.Vector3(0, 0.2, 1.4)), '#ffffff', 2.4, 0.8, 0.8); puff(at.clone().add(new THREE.Vector3(0, 0.2, -1.4)), '#ffffff', 2.4, 0.8, 0.8);
    noise(0.15, 0.25, 500);
    popText(r === 0 ? '🥇 ' + p.name : (['🥈', '🥉'][r - 1] || r + 1 + '.') + ' ' + p.name, r === 0 ? 'good' : 'mid', at.clone().add(new THREE.Vector3(0, 3.5, 0)));
    await wait(r === 0 ? 0.2 : 0.35);
  }
  if (G.raceId !== race) return;
  // 4. the trophy comes down to the winner
  sfx.win(); confetti();
  const tr = buildTrophy(); const top = podiumSpot(0).y + (w.obj.userData.h || 1.2) + 1.2;
  tr.position.set(PODX, top + 8, 0); fx.group.add(tr); G.party.trophy = tr;
  await tween(1.1, (k) => { tr.position.y = top + 8 * (1 - k); }, ease.out);
  for (let k = 0; k < 3; k++) firework(new THREE.Vector3(PODX + 4, 13 + k, (k - 1) * 8));
  $('#champ').textContent = w.name;
  $('#champ').style.color = w.color;
  $('#ranks').innerHTML = order.map((i, r) => {
    const p = G.players[i];
    return `<div style="--c:${p.color}"><span>${['🥇', '🥈', '🥉'][r] || r + 1}</span><img src="${CARS[p.car].img}" alt=""><b>${esc(p.name)}</b></div>`;
  }).join('');
  await wait(1.4);
  if (G.raceId !== race) return;
  $('#result').hidden = false;
}

function goFull() {
  try {
    const d = document; let pd = null;
    try { if (window.parent !== window) pd = window.parent.document; } catch (e) { pd = null; }
    if (d.fullscreenElement || d.webkitFullscreenElement || (pd && (pd.fullscreenElement || pd.webkitFullscreenElement))) return;
    const el = d.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) { const r = req.call(el, { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => {}); }
  } catch (e) { /* full screen is optional */ }
}

/* every player's road is decided before the race starts and never changes while
   it runs: one safe door per level (e.g. 1 3 2 1 4 2 3), and a fixed trap behind
   each of the other doors. It is never shown; a new race rolls a new one. */
function makePlan(others = []) {
  let bad;
  if (LANES === 3) {
    // easy (3 doors): always 2 safe doors and 1 trap; the trap moves to a new door on every
    // level, so the road is never the same lane all the way, and no two players share one
    const key = (b) => b.map((x) => x[0]).join('');
    for (let tries = 0; tries < 50; tries++) {
      const trap = [];
      for (let g = 0; g < NG; g++) { let t; do { t = Math.floor(rand() * 3); } while (g && t === trap[g - 1]); trap.push(t); }
      bad = trap.map((t) => [t]);
      if (!others.some((o) => key(o) === key(bad))) break;
    }
  } else {
    // hard: only ONE door is safe on every level, and its place jumps about (e.g. 1 3 2 2 2 3 2)
    const safe = Array.from({ length: NG }, () => Math.floor(rand() * LANES));
    bad = safe.map((k) => [...Array(LANES).keys()].filter((l) => l !== k));
  }
  const traps = bad.map(() => [...Array(LANES).keys()].map(() => OB_TYPES[Math.floor(rand() * OB_TYPES.length)]));
  return { bad, traps };
}

/* the map is built (and its shaders warmed up) while the players are still
   choosing, so RACE starts at once; only the road blocks are new each race */
let worldKey = '', baseAnimated = 0, blocksGroup = null, prepTimer = 0;
const wantKey = () => setup.map + '|' + setup.mode;
function prepareWorld() {
  clearTimeout(prepTimer);
  if (worldKey === wantKey()) return;
  setLanes(setup.mode === 'hard' ? 4 : 3);
  blocksGroup = null;
  buildWorld(setup.map);
  mergeStatic(world, [obstacleGroup, fx.group]);
  baseAnimated = animated.length;
  worldKey = wantKey();
  try { camera.position.set(gateX(0) - 20, 8, 0); camera.lookAt(gateX(0), 2, 0); renderer.compile(scene, camera); } catch (e) { /* warm-up is optional */ }
}
function schedulePrepare(ms = 450) {
  clearTimeout(prepTimer);
  prepTimer = setTimeout(() => { if (!G.running && !$('#setup').hidden) warmUp(); }, ms);
}
/* each car is built once and kept, so a new race reuses it */
const builtCars = new Map();
function carObj(i, src) {
  let o = builtCars.get(i);
  if (!o) { o = buildCar(src); builtCars.set(i, o); }
  if (o.userData.tag) { o.remove(o.userData.tag); o.userData.tag.material.map.dispose(); o.userData.tag.material.dispose(); o.userData.tag = null; }
  o.rotation.set(0, 0, 0); o.userData.body.rotation.set(0, 0, 0); o.userData.body.position.set(0, 0, 0); o.visible = true;
  o.userData.body.children.filter((c) => c.userData.hole).forEach((c) => o.userData.body.remove(c));
  return o;
}
/* while the players are still choosing: build the map, build the chosen cars,
   and draw one hidden frame so every shader and texture is ready for RACE */
let warming = null;
async function warmUp() {
  if (warming) return warming;
  warming = (async () => {
    prepareWorld();
    const ids = setup.cars.slice(0, setup.count);
    let srcs;
    try { srcs = await Promise.all(ids.map((i) => loadCar(i))); } catch (e) { return; }
    if (G.running || $('#setup').hidden || worldKey !== wantKey()) return;
    const objs = ids.map((i, k) => carObj(i + ':' + k, srcs[k]));
    objs.forEach((o, k) => { o.position.set(gateX(0) - 12 - k * 5, 0, 0); scene.add(o); });
    camera.position.set(gateX(0) - 34, 8, 0); camera.lookAt(gateX(0), 2, 0);
    try { if (renderer.compileAsync) await renderer.compileAsync(scene, camera); } catch (e) { /* optional */ }
    if (!G.running) { try { renderer.render(scene, camera); } catch (e) { /* optional */ } objs.forEach((o) => o.removeFromParent()); }
  })().finally(() => { warming = null; });
  return warming;
}
function resetWorld() {
  gates.forEach((g) => g.shutters.forEach((sh) => { sh.scale.set(1, 1, 1); sh.rotation.y = 0; sh.visible = true; }));
  G.view = null; G.follow = null; hoverDoor(null);
  obstacleGroup.clear(); obstacleTick = [];
  fx.list.forEach((f) => f.done && f.done()); fx.list.length = 0; fx.group.clear();
  animated.length = baseAnimated;
  if (G.party) { G.party.rain.dispose(); if (G.party.trophy) { G.party.trophy.removeFromParent(); disposeTree(G.party.trophy); } G.party = null; }
  G.cine = null; $('#flash').classList.remove('on');
  if (blocksGroup) { blocksGroup.removeFromParent(); blocksGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); blocksGroup = null; }
}
function preloadCars() { setup.cars.slice(0, setup.count).forEach((c) => loadCar(c).catch(() => {})); }

async function startRace() {
  ac();
  goFull();
  $('#setup').hidden = true; $('#result').hidden = true; $('#shoot').hidden = true; $('#loading').hidden = false;
  const ids = setup.cars.slice(0, setup.count);
  const prog = ids.map(() => 0);
  const bar = $('#loadBar');
  const upd = () => { bar.style.width = `${(prog.reduce((a, b) => a + b, 0) / ids.length) * 100}%`; };
  let srcs;
  try {
    srcs = await Promise.all(ids.map((id, k) => loadCar(id, (f) => { prog[k] = f; upd(); }).then((s) => { prog[k] = 1; upd(); return s; })));
  } catch (e) {
    $('#loading').hidden = true; $('#setup').hidden = false; return;
  }
  if (G.players.length) G.players.forEach((p) => p.obj.removeFromParent());
  builtCars.forEach((o) => o.removeFromParent());
  prepareWorld();
  setLanes(setup.mode === 'hard' ? 4 : 3);
  resetWorld();
  if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, wait(1)]);
  styleGates();
  blocksGroup = buildBlocks();
  mergeStatic(blocksGroup, []);
  world.add(blocksGroup);
  $('#lanes').classList.toggle('three', LANES === 3);
  const plans = [];
  G.players = ids.map((carIndex, i) => {
    const obj = carObj(carIndex + ':' + i, srcs[i]);
    const tag = nameTag(setup.names[i], COLORS[i]); tag.position.y = (obj.userData.h || 1.3) + 0.9; obj.add(tag); obj.userData.tag = tag;
    scene.add(obj);
    return { name: setup.names[i], car: carIndex, color: COLORS[i], power: 100, p: 0, out: false, finished: false, streak: 0, hit: {}, obj, ...(() => { const pl = makePlan(plans.map((x) => x.bad)); plans.push(pl); return pl; })() };
  });
  G.turn = Math.floor(rand() * ids.length) - 1; G.finishers = []; G.endAt = null; G.phase = 'idle'; G.winner = null; G.running = true; G.shotView = null; G.raceId = (G.raceId || 0) + 1;
  $('#lanes').style.visibility = '';
  $('#track').dataset.built = '';
  // start grid
  G.players.forEach((p, i) => { p.obj.position.set(16 - Math.floor(i / LANES) * 7, 0, laneZ(i % LANES)); p.obj.rotation.y = 0; });
  G.focus = G.players[G.turn + 1];
  // the camera starts right behind the first car: no long fly-in
  G.camPos.set(G.focus.obj.position.x - 15, 7.2, G.focus.obj.position.z * 0.35); G.camLook.set(G.focus.obj.position.x + 14, 2.4, 0);
  camera.position.copy(G.camPos); camera.lookAt(G.camLook);
  $('#loading').hidden = true; $('#hud').hidden = false; $('#turn').hidden = true;
  renderHud();
  lanesOn(false);
  running = true;
  await wait(0.2);
  advance();
}
function quitRace() {
  G.driving = false;
  setTimeout(() => schedulePrepare(0), 100);
  G.running = false; G.phase = 'idle'; G.shotView = null; G.raceId = (G.raceId || 0) + 1;
  if (window.eduCancel) window.eduCancel();
  tweens.length = 0;
  resetWorld();
  $('#hud').hidden = true; $('#result').hidden = true; $('#shoot').hidden = true; $('#setup').hidden = false;
  running = false;
  renderSetup();
}

/* ── setup screen ─────────────────────────────────────────────────── */
let pickFor = -1;
function renderSetup() {
  $('#modes').innerHTML = [['easy', 'EASY', 3], ['hard', 'HARD', 4]].map(([id, label, n]) =>
    `<button class="${setup.mode === id ? 'on' : ''}" data-mode="${id}"><b>${label}</b><i>${'<s></s>'.repeat(n)}</i></button>`).join('');
  $('#count').innerHTML = [2, 3, 4, 5, 6].map((n) => `<button class="${n === setup.count ? 'on' : ''}" data-n="${n}">${n}</button>`).join('');
  $('#players').innerHTML = Array.from({ length: setup.count }, (_, i) => `
    <div class="pl" style="--c:${COLORS[i]}">
      <button class="car-btn" data-pick="${i}" style="background-image:url(${CARS[setup.cars[i]].img})" title="${esc(CARS[setup.cars[i]].name)}"></button>
      <input data-name="${i}" maxlength="14" value="${esc(setup.names[i])}" aria-label="Player ${i + 1} name">
    </div>`).join('');
  $('#maps').innerHTML = MAPS.map((m, i) => `<button class="map ${i === setup.map ? 'on' : ''}" data-map="${i}" style="background-image:url(/images/race-maps/${m.id}.jpg)"><b>${m.name}</b></button>`).join('');
}
function renderPicker() {
  $('#cars').innerHTML = CARS.map((c, i) => {
    const owner = setup.cars.slice(0, setup.count).indexOf(i);
    const cls = owner === pickFor ? 'mine' : owner >= 0 ? 'taken' : '';
    return `<button class="${cls}" data-car="${i}" title="${esc(c.credit)}">${owner >= 0 ? `<i style="--c:${COLORS[owner]}">${esc(setup.names[owner])}</i>` : ''}<img src="${c.img}" alt="">${esc(c.name)}</button>`;
  }).join('');
}
$('#count').addEventListener('click', (e) => {
  const b = e.target.closest('[data-n]'); if (!b) return;
  setup.count = +b.dataset.n;
  // every player keeps a car of their own
  for (let i = 0; i < setup.count; i++) {
    if (setup.cars.slice(0, i).includes(setup.cars[i])) setup.cars[i] = CARS.findIndex((_, k) => !setup.cars.slice(0, i).includes(k));
  }
  save(); renderSetup(); sfx.tap(); preloadCars(); schedulePrepare(600);
});
$('#players').addEventListener('input', (e) => {
  const i = e.target.dataset.name; if (i == null) return;
  setup.names[+i] = e.target.value.trim() || 'Player ' + (+i + 1); save();
});
$('#players').addEventListener('click', (e) => {
  const b = e.target.closest('[data-pick]'); if (!b) return;
  pickFor = +b.dataset.pick; renderPicker(); $('#picker').hidden = false; sfx.tap();
});
$('#cars').addEventListener('click', (e) => {
  const b = e.target.closest('[data-car]'); if (!b) return;
  const c = +b.dataset.car, owner = setup.cars.slice(0, setup.count).indexOf(c);
  if (owner >= 0 && owner !== pickFor) setup.cars[owner] = setup.cars[pickFor];   // swap with the other player
  setup.cars[pickFor] = c;
  save(); $('#picker').hidden = true; renderSetup(); sfx.tap();
  loadCar(c).catch(() => {}); schedulePrepare(300);
});
$('#picker').addEventListener('click', (e) => { if (e.target.id === 'picker') $('#picker').hidden = true; });
$('#maps').addEventListener('click', (e) => { const b = e.target.closest('[data-map]'); if (!b) return; setup.map = +b.dataset.map; save(); renderSetup(); sfx.tap(); schedulePrepare(); });
$('#modes').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (!b) return; setup.mode = b.dataset.mode; save(); renderSetup(); sfx.tap(); schedulePrepare(); });
$('#go').addEventListener('click', startRace);
$('#quit').addEventListener('click', quitRace);
$('#again').addEventListener('click', startRace);
$('#newRace').addEventListener('click', quitRace);
$('#lanes').addEventListener('click', (e) => { const b = e.target.closest('[data-lane]'); if (b) choose(+b.dataset.lane); });
addEventListener('keydown', (e) => { if (/^[1-4]$/.test(e.key) && +e.key <= LANES && !$('#hud').hidden && $('#shoot').hidden) choose(+e.key - 1); });
// tap a shutter in the 3D view
const ray = new THREE.Raycaster();
renderer.domElement.addEventListener('pointermove', (e) => {
  if (G.phase !== 'choose' || e.pointerType === 'touch') { hoverDoor(null); return; }
  const p = G.players[G.turn]; if (!p) return;
  ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
  const hit = ray.intersectObjects(gates[p.p].shutters, true)[0];
  let o = hit && hit.object; while (o && !(o.userData.lane != null && o.parent && o.parent.userData.dyn)) o = o.parent;
  hoverDoor(o && !(p.hit[p.p] || []).includes(o.userData.lane) ? o : null);
});
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (G.phase !== 'choose') return;
  const p = G.players[G.turn]; if (!p) return;
  ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
  const hit = ray.intersectObjects(gates[p.p].shutters, true)[0];
  if (hit) { let o = hit.object; while (o && o.userData.lane == null) o = o.parent; if (o) choose(o.userData.lane); }
});

/* ── main loop ────────────────────────────────────────────────────── */
let running = false, last = performance.now();
const tmpV = new THREE.Vector3();
function frame(now) {
  requestAnimationFrame(frame);
  const rawDt = (now - last) / 1000, dt = Math.min(0.1, rawDt); last = now;
  if (!running) return;
  if (rawDt < 0.5) trackPerf(rawDt);
  G.clock += dt;
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i]; tw.t += dt;
    const k = Math.min(1, tw.t / tw.dur);
    tw.fn(tw.e(k));
    if (k >= 1) { tweens.splice(i, 1); tw.res(); }
  }
  obstacleTick.forEach((f) => f && f(G.clock, dt));
  gateTick.forEach((f) => f(G.clock, dt));
  if (G.running && gates.length) {
    const cg = G.players[G.turn] && gates[Math.min(G.players[G.turn].p, NG - 1)];
    if (cg) cg.shutters.forEach((d, i) => {
      const ud = d.userData, want = G.phase === 'choose' ? 1 + ud.hover * 0.05 + Math.sin(G.clock * 3 + i * 0.9) * 0.012 : 1;
      ud.pop = (ud.pop || 1) + (want - (ud.pop || 1)) * Math.min(1, dt * 10);
      d.scale.z = ud.pop; if (ud.style !== 'color') d.scale.x = ud.pop;
    });
  }
  animated.forEach((f) => f(G.clock));
  for (let i = fx.list.length - 1; i >= 0; i--) { const f = fx.list[i]; f.t += dt; f.step(dt); if (f.t >= f.life) { f.done(); fx.list.splice(i, 1); } }
  // cars idle: a little engine shake; knocked-out cars smoke
  G.players.forEach((p, i) => {
    const b = p.obj.userData.body;
    b.position.y = Math.abs(Math.sin(G.clock * 30 + i)) * 0.015;
    const tg = p.obj.userData.tag;
    if (tg) { const cur = G.players[G.turn]; tg.visible = !(G.view && cur && p.p !== cur.p && !G.driving); const d = camera.position.distanceTo(p.obj.position); tg.material.opacity = THREE.MathUtils.clamp((d - 9) / 5, 0, 1); const sc = (innerWidth / innerHeight < 1 ? 0.3 : 0.2) * (G.party ? 0.6 : 1); tg.scale.set(sc, sc / 4, 1); }
    if (p.out && Math.random() < dt * 6) puff(p.obj.position.clone().add(new THREE.Vector3(1.6, 1, 0)), '#6b7280', 2, 1.8, 2);
    else if (!p.out && !G.party && p.obj.visible && p.power <= 60) {
      // a damaged car keeps smoking from the bonnet; badly damaged, it burns
      if (Math.random() < dt * (p.power <= 30 ? 6 : 3)) puff(p.obj.localToWorld(tmpV.set(1.2, (p.obj.userData.h || 1.2) * 0.75, 0)).clone(), p.power <= 30 ? '#4b5058' : '#a3a9b1', 1.5, 1.5, 2.2);
      if (p.power <= 30 && Math.random() < dt * 5) puff(p.obj.localToWorld(tmpV.set(1.3, (p.obj.userData.h || 1.2) * 0.7, 0)).clone(), '#ff8a2a', 0.8, 0.45, 2.4);
    }
  });
  // podium party: fireworks, confetti, the trophy spins and the winner bounces
  if (G.party) {
    const P = G.party;
    P.rain.step(dt, G.clock);
    if (P.trophy) P.trophy.rotation.y += dt * 1.4;
    P.next -= dt;
    if (P.trophy && P.next <= 0) { P.next = 0.7 + rand() * 0.6; firework(new THREE.Vector3(PODX + 3 + rand() * 6, 12 + rand() * 6, (rand() - 0.5) * 24)); }
    const wb = P.w.obj.userData.body;
    if (P.trophy) { wb.position.y = Math.abs(Math.sin(G.clock * 4)) * 0.45; wb.rotation.x = Math.sin(G.clock * 4) * 0.05; }
  }
  // chase camera
  if (G.cine) {
    const c = G.cine;
    G.camPos.lerp(c.pos, 1 - Math.exp(-dt * c.kp));
    G.camLook.lerp(c.look(), 1 - Math.exp(-dt * c.kl));
    if (G.party && c.pos.x < PODX - 24) c.pos.x += dt * 0.4;   // a slow push in
    camera.position.copy(G.camPos);
    if (G.shake > 0) { G.shake = Math.max(0, G.shake - dt); camera.position.x += (Math.random() - 0.5) * G.shake; camera.position.y += (Math.random() - 0.5) * G.shake; }
    camera.lookAt(G.camLook);
  } else if (G.shotView) {
    const A = G.shotView.a.obj.position, B = G.shotView.b.obj.position;
    const mid = A.clone().add(B).multiplyScalar(0.5), d = A.distanceTo(B);
    const dir = B.clone().sub(A).setY(0).normalize(), side = new THREE.Vector3(-dir.z, 0, dir.x);
    if (side.z > 0) side.negate();
    const mode = G.shotView.mode, k = 1 - Math.exp(-dt * (mode === 'b' ? 4 : 2.6));
    if (mode === 'a') {        // over the gunner's shoulder, looking down the line of fire
      G.camPos.lerp(tmpV.copy(A).addScaledVector(dir, -6.5).addScaledVector(side, 1.8).setY((G.shotView.roof || 1.2) + 2.6), k);
      G.camLook.lerp(B.clone().setY(1), k);
    } else if (mode === 'b') { // beside the target, as the bullets arrive
      G.camPos.lerp(tmpV.copy(B).addScaledVector(dir, -9).addScaledVector(side, 7).setY(4.2), k);
      G.camLook.lerp(B.clone().setY(1), k);
    } else {
      G.camPos.lerp(tmpV.set(mid.x - 4, 5 + d * 0.32, mid.z - 12 - d * 0.55), k);
      G.camLook.lerp(new THREE.Vector3(mid.x, 0.8, mid.z), k);
    }
    camera.position.copy(G.camPos);
    if (G.shake > 0) { G.shake = Math.max(0, G.shake - dt); camera.position.x += (Math.random() - 0.5) * G.shake; camera.position.y += (Math.random() - 0.5) * G.shake; }
    camera.lookAt(G.camLook);
  } else if (G.follow && G.driving) {
    // the same low view as at the wall, sliding straight along behind the car (lower than the gate roof,
    // in the car's own lane as it passes the open door)
    const o = G.follow.obj.position, port = innerWidth / innerHeight < 1, back = PARK + camBack();
    const k = 1 - Math.exp(-dt * 5), kz = 1 - Math.exp(-dt * 8);
    const cx = Math.max(G.camPos.x, o.x - camBack());
    G.camPos.x += (cx - G.camPos.x) * k; G.camPos.y += (CAM_Y - G.camPos.y) * k; G.camPos.z += (o.z - G.camPos.z) * kz;
    G.camLook.set(G.camPos.x + back, port ? 0.4 : -0.6, G.camPos.z);
    camera.position.copy(G.camPos);
    if (G.shake > 0) { G.shake = Math.max(0, G.shake - dt); camera.position.x += (Math.random() - 0.5) * G.shake; camera.position.y += (Math.random() - 0.5) * G.shake; }
    camera.lookAt(G.camLook);
  } else if (G.view && !G.driving && G.phase !== 'over') {
    const gx = G.view.x, port = innerWidth / innerHeight < 1;
    const k = 1 - Math.exp(-dt * 3.2);
    // a tall phone screen needs a wider lens to fit the whole wall; the camera never backs into the START arch
    const fovT = port ? 74 : 52;
    if (Math.abs(camera.fov - fovT) > 0.05) { camera.fov += (fovT - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
    const back = PARK + camBack();
    G.camPos.lerp(tmpV.set(Math.max(ROAD_START + 10, gx - back), CAM_Y, 0), k);
    G.camLook.lerp(new THREE.Vector3(Math.max(ROAD_START + 10, gx - back) + back, port ? 0.4 : -0.6, 0), k);
    camera.position.copy(G.camPos);
    if (G.shake > 0) { G.shake = Math.max(0, G.shake - dt); camera.position.x += (Math.random() - 0.5) * G.shake; camera.position.y += (Math.random() - 0.5) * G.shake; }
    camera.lookAt(G.camLook);
  } else if (G.focus) {
    const o = G.focus.obj.position;
    const wide = innerWidth / innerHeight < 1;
    const target = G.phase === 'over' ? tmpV.set(o.x + 8, 2.6, o.z - 7) : tmpV.set(o.x - (wide ? 19 : 15), G.driving ? (wide ? 13 : 11.5) : (wide ? 10.5 : 7.2), o.z * 0.35);
    const k = 1 - Math.exp(-dt * (G.driving ? 7 : G.phase === 'idle' ? 1.2 : 2.6));
    const fovT = (wide ? 70 : 52) + (G.driving ? 10 : 0);
    if (Math.abs(camera.fov - fovT) > 0.05) { camera.fov += (fovT - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
    const cy = G.camPos.y; G.camPos.lerp(target, k);
    if (G.driving) G.camPos.y = cy + (target.y - cy) * (1 - Math.exp(-dt * 10));
    const wide2 = wide;
    const look = G.phase === 'over' ? new THREE.Vector3(o.x - 1, -2.6, o.z + 1) : new THREE.Vector3(o.x + 14, wide ? 0.2 : 2.4, o.z * 0.2);
    G.camLook.lerp(look, k);
    camera.position.copy(G.camPos);
    if (G.shake > 0) { G.shake = Math.max(0, G.shake - dt); camera.position.x += (Math.random() - 0.5) * G.shake; camera.position.y += (Math.random() - 0.5) * G.shake; }
    camera.lookAt(G.camLook);
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

/* ── picture modes for the menu images (?thumb=i, ?shot=i) ────────── */
if (QS.has('thumb')) {
  document.body.innerHTML = ''; document.body.appendChild(stage); document.body.style.background = 'transparent';
  const i = +QS.get('thumb');
  scene.add(new THREE.HemisphereLight('#ffffff', '#c8c0b0', 1.3));
  const sun = new THREE.DirectionalLight('#ffffff', 2.4); sun.position.set(10, 20, 12); scene.add(sun);
  loadCar(i).then((src) => {
    const car = buildCar(src); scene.add(car);
    camera.fov = 30; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    camera.position.set(5.6, 2.0, 6.4); camera.lookAt(0.1, 0.6, 0);
    renderer.render(scene, camera); window.READY = true;
  });
} else if (QS.has('shot')) {
  document.body.innerHTML = ''; document.body.appendChild(stage);
  const i = +QS.get('shot');
  buildWorld(i);
  Promise.all([0, 1, 2].map((k) => loadCar([3, 0, 7][k]))).then((srcs) => {
    srcs.forEach((s, k) => { const c = buildCar(s); c.position.set(gateX(0) - 10 - k * 6, 0, laneZ([1, 2, 0][k])); scene.add(c); });
    camera.position.set(gateX(0) - 32, 9, -14); camera.lookAt(gateX(0) + 10, 2, 4);
    renderer.render(scene, camera); window.READY = true;
  });
} else {
  if (!['easy', 'hard'].includes(setup.mode)) setup.mode = 'easy';
  renderSetup();
  // cars download and the map is built while names are typed
  setTimeout(() => { preloadCars(); schedulePrepare(0); }, 250);
}
if (QS.has('debug')) Object.assign(window, { __G: G, __choose: choose, __gates: () => gates, __cam: camera, __T: THREE, __shoot: shootTurn, __r: renderer, __scene: scene });
