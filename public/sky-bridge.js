/* ══════════════════════════════════════════════════════════════════════
   SKY BRIDGE — a bright 3D tile bridge in the clouds, for 2–5 players.

   Round 1  On your turn the camera drops in behind you. Tap one of the
            three candy tiles ahead. Solid tiles hold, duds drop away and
            cost a life — and the turn passes to the next player.
   Round 2  Everyone walks up and taps the path they want. The groups run
            one path at a time in a close chase camera; only one path ends
            at the home, and the first runner there wins.
   ══════════════════════════════════════════════════════════════════════ */

import * as THREE from 'three';
import { createHeroRig, setHeroMode, updateHeroRig } from './maze-heroes.js';

/* ── helpers ─────────────────────────────────────────────── */
const $ = (sel) => document.querySelector(sel);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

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

/* ── world constants ─────────────────────────────────────── */
const COLS = 5;
const LANE_X = [-3.2, 0, 3.2];
const TILE_W = 3.0, TILE_H = 0.55, TILE_D = 3.0;
const COL_Z = Array.from({ length: COLS }, (_, i) => -10.4 - i * 3.25);
const START_R = 8.4;
const FAR_Z = -36, FAR_R = 10.6;
const LOOKOUT_Z = -37.6;

const HEROES = [
  { key: 'pirate',    name: 'Pirate',    tint: '#2f8fe0' },
  { key: 'astronaut', name: 'Astronaut', tint: '#ff9f1c' },
  { key: 'robot',     name: 'Robot',     tint: '#7b879b' },
  { key: 'zombie',    name: 'Zombie',    tint: '#4fc93f' },
  { key: 'princess',  name: 'Princess',  tint: '#ff5fa2' }
];

function farEdgeZ(x){ return FAR_Z - Math.sqrt(Math.max(0, FAR_R * FAR_R - x * x)) + 0.35; }
const MAZE_PTS = [
  [[-6.2, farEdgeZ(-6.2)], [-6.2, -52], [-12.4, -52], [-12.4, -60], [-12.4, -66.5]],
  [[0, farEdgeZ(0)],       [0, -53.4],   [4.6, -53.4],  [4.6, -61.5],  [4.6, -68]],
  [[6.2, farEdgeZ(6.2)],   [6.2, -52],   [12.4, -52],   [12.4, -60],   [12.4, -66.5]]
];

/* ── candy palette ───────────────────────────────────────── */
const LANE_COLORS = ['#5ec8ff', '#8ce6a0', '#ff9fd2'];
const LANE_TOPS = ['#d8f1ff', '#ddffe3', '#ffe0f0'];

/* ── materials + geometry ────────────────────────────────── */
const matCache = new Map();
function mat(color, { rough = 0.72, metal = 0, opacity = 1, emissive = null, emissiveIntensity = 1 } = {}){
  const key = [color, rough, metal, opacity, emissive, emissiveIntensity].join('|');
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color, roughness: rough, metalness: metal,
    transparent: opacity < 1, opacity, depthWrite: opacity >= 0.99
  });
  if (emissive){
    m.emissive = new THREE.Color(emissive);
    m.emissiveIntensity = emissiveIntensity;
  }
  matCache.set(key, m);
  return m;
}

/* Chunky rounded slab — the Stumble Guys block look. */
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
function cylinder(rt, rb, h, color, opts, seg = 40){
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, opts));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/* ── renderer / scene ────────────────────────────────────── */
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
if ('toneMapping' in renderer){
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
}

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#cfeeff', 45, 165);

const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 600);
camera.position.set(0, 9, 16);

const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(300, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color('#3fa8ea') },
      mid: { value: new THREE.Color('#9fdcff') },
      low: { value: new THREE.Color('#e7f8ff') }
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP;',
      'void main(){',
      '  float h = normalize(vP).y;',
      '  vec3 c = mix(low, mid, smoothstep(-0.22, 0.26, h));',
      '  c = mix(c, top, smoothstep(0.22, 0.86, h));',
      '  gl_FragColor = vec4(c, 1.0);',
      '}'
    ].join('\n')
  })
);
scene.add(skyDome);

scene.add(new THREE.HemisphereLight('#dff4ff', '#9fdc8f', 1.05));
scene.add(new THREE.AmbientLight('#fff6e6', 0.35));

const sun = new THREE.DirectionalLight('#fff6dd', 2.2);
sun.position.set(26, 40, 22);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -40;
sun.shadow.camera.right = 40;
sun.shadow.camera.top = 40;
sun.shadow.camera.bottom = -40;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 140;
sun.shadow.bias = -0.0008;
sun.target.position.set(0, 0, -26);
scene.add(sun, sun.target);

const rimLight = new THREE.DirectionalLight('#c9ecff', 0.55);
rimLight.position.set(-24, 16, -30);
scene.add(rimLight);

/* ── textures ────────────────────────────────────────────── */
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

function signTexture(text, bg = '#8a5a34'){
  const c = document.createElement('canvas');
  c.width = 256; c.height = 104;
  const x = c.getContext('2d');
  x.fillStyle = bg;
  roundRect(x, 0, 8, 256, 88, 18);
  x.fill();
  x.strokeStyle = '#ffe6ad';
  x.lineWidth = 6;
  roundRect(x, 7, 15, 242, 74, 14);
  x.stroke();
  x.fillStyle = '#fff8e6';
  x.font = '700 48px "Noto Sans Gurmukhi", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 128, 54);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const blobTex = blobTexture();

/* ── clouds + floating rocks ─────────────────────────────── */
const drifters = [];
function buildSky(){
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.97, depthWrite: false });
  for (let i = 0; i < 24; i++){
    const g = new THREE.Group();
    const blobs = 5 + Math.floor(Math.random() * 4);
    for (let b = 0; b < blobs; b++){
      const r = 2.2 + Math.random() * 2.8;
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), cloudMat);
      s.position.set((b - blobs / 2) * 2.8 + Math.random(), Math.random() * 1.4, Math.random() * 2.2);
      s.scale.y = 0.58;
      g.add(s);
    }
    /* keep the puffs out of the course so nothing blocks the run */
    const ang = Math.random() * Math.PI * 2;
    const radius = 78 + Math.random() * 80;
    g.position.set(Math.cos(ang) * radius, 2 + Math.random() * 34, -30 + Math.sin(ang) * radius);
    g.scale.setScalar(0.9 + Math.random() * 1.4);
    g.userData.drift = 0.3 + Math.random() * 0.7;
    drifters.push(g);
    scene.add(g);
  }
  const rockMat = mat('#b3c4d8', { rough: 1 });
  for (let i = 0; i < 10; i++){
    const r = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 + Math.random() * 2.4, 0), rockMat);
    r.position.set(-60 + Math.random() * 120, -18 - Math.random() * 14, -90 + Math.random() * 90);
    r.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    r.userData.spin = (Math.random() - 0.5) * 0.4;
    drifters.push(r);
    scene.add(r);
  }
}

/* ── islands ─────────────────────────────────────────────── */
function island(radius, z, grass){
  const g = new THREE.Group();
  g.position.set(0, 0, z);

  const top = cylinder(radius, radius * 0.985, 1.15, grass, { rough: 0.95 }, 56);
  top.position.y = -0.575;
  g.add(top);

  const lip = cylinder(radius * 1.005, radius * 1.005, 0.32, '#ffffff', { rough: 0.6 }, 56);
  lip.position.y = -1.3;
  g.add(lip);

  const dirt = cylinder(radius * 0.985, radius * 0.82, 1.7, '#cf9560', { rough: 1 }, 56);
  dirt.position.y = -2.3;
  g.add(dirt);

  const under = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.82, radius * 1.2, 14), mat('#b3c4d8', { rough: 1 }));
  under.rotation.x = Math.PI;
  under.position.y = -3.15 - radius * 0.6;
  g.add(under);

  return g;
}

function tree(x, z, s){
  const g = new THREE.Group();
  const trunk = cylinder(0.16 * s, 0.2 * s, 1.0 * s, '#b07a45', { rough: 1 }, 10);
  trunk.position.y = 0.5 * s;
  g.add(trunk);
  const ball1 = new THREE.Mesh(new THREE.SphereGeometry(1.0 * s, 16, 12), mat('#4fc464', { rough: 0.9 }));
  ball1.position.y = 1.55 * s;
  ball1.scale.y = 0.92;
  ball1.castShadow = true;
  g.add(ball1);
  const ball2 = new THREE.Mesh(new THREE.SphereGeometry(0.68 * s, 14, 10), mat('#63d977', { rough: 0.9 }));
  ball2.position.set(0.42 * s, 2.2 * s, 0.1 * s);
  ball2.castShadow = true;
  g.add(ball2);
  g.position.set(x, 0, z);
  g.rotation.y = x * 0.4;
  return g;
}

/* ── the tile bridge ─────────────────────────────────────── */
const tiles = [];
const falling = [];
const tileHits = [];

function buildBridge(){
  for (let c = 0; c < COLS; c++){
    const row = [];
    for (let l = 0; l < 3; l++){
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

      const cap = new THREE.Mesh(slabGeo(TILE_W - 0.42, 0.14, TILE_D - 0.42, 0.3), mat(LANE_TOPS[l], { rough: 0.35 }));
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
    const safeLane = Math.floor(Math.random() * 3);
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

/* ── paths, houses and tap gates ─────────────────────────── */
const paths = [];
const gates = [];

function buildHouse(x, z){
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const base = slab(5.4, 3.3, 4.6, 0.5, '#fff3d8', { rough: 0.8 });
  base.position.y = 1.65;
  g.add(base);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.2, 4), mat('#ff7a59', { rough: 0.75 }));
  roof.position.y = 4.35;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  g.add(roof);

  const doorMat = new THREE.MeshStandardMaterial({
    color: '#ffe08a', emissive: new THREE.Color('#ffb92e'), emissiveIntensity: 0.75, roughness: 0.5
  });
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.3, 0.2), doorMat);
  door.position.set(0, 1.15, 2.32);
  g.add(door);

  const winMat = new THREE.MeshStandardMaterial({
    color: '#d6f3ff', emissive: new THREE.Color('#7fd4ff'), emissiveIntensity: 0.5, roughness: 0.3
  });
  [-1.8, 1.8].forEach((dx) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 0.18), winMat);
    w.position.set(dx, 2.2, 2.31);
    g.add(w);
  });

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 0.94),
    new THREE.MeshBasicMaterial({ map: signTexture('ਘਰ'), transparent: true })
  );
  sign.position.set(0, 3.1, 2.34);
  g.add(sign);

  g.visible = false;
  g.userData.pop = 0;
  return g;
}

function buildCorridor(pts){
  const g = new THREE.Group();

  for (let i = 0; i < pts.length - 1; i++){
    const a = pts[i], b = pts[i + 1];
    const horiz = Math.abs(b[0] - a[0]) > 0.01;
    const len = horiz ? Math.abs(b[0] - a[0]) : Math.abs(b[1] - a[1]);
    const n = Math.max(1, Math.round(len / 2.7));
    const seg = len / n;

    for (let k = 0; k < n; k++){
      const f = (k + 0.5) / n;
      const cx = a[0] + (b[0] - a[0]) * f;
      const cz = a[1] + (b[1] - a[1]) * f;

      const plank = slab(horiz ? seg + 0.1 : 2.95, 0.42, horiz ? 2.95 : seg + 0.1, 0.24, '#f0faff', { rough: 0.55 });
      plank.position.set(cx, -0.21, cz);
      g.add(plank);

      const hedgeColor = k % 2 ? '#48b95c' : '#57cb68';
      if (horiz){
        [a[1] - 1.66, a[1] + 1.66].forEach((zz) => {
          const wall = slab(seg + 0.08, 1.8, 0.56, 0.22, hedgeColor, { rough: 0.95 });
          wall.position.set(cx, 0.9, zz);
          g.add(wall);
        });
      } else {
        [a[0] - 1.66, a[0] + 1.66].forEach((xx) => {
          const wall = slab(0.56, 1.8, seg + 0.08, 0.22, hedgeColor, { rough: 0.95 });
          wall.position.set(xx, 0.9, cz);
          g.add(wall);
        });
      }
    }
  }

  pts.slice(1).forEach(([x, z]) => {
    const r = new THREE.Mesh(new THREE.ConeGeometry(1.8, 5.4, 9), mat('#b3c4d8', { rough: 1 }));
    r.rotation.x = Math.PI;
    r.position.set(x, -3.0, z);
    g.add(r);
  });

  /* the far end: same closed gate for every path so the home stays a secret */
  const end = pts[pts.length - 1];
  [-1.8, 1.8].forEach((dx) => {
    const pillar = slab(0.62, 2.9, 0.62, 0.2, '#e2eef8', { rough: 0.85 });
    pillar.position.set(end[0] + dx, 1.45, end[1]);
    g.add(pillar);
  });
  const lintel = slab(4.5, 0.6, 0.72, 0.2, '#e2eef8', { rough: 0.85 });
  lintel.position.set(end[0], 3.05, end[1]);
  g.add(lintel);

  const door = slab(3.2, 2.5, 0.4, 0.16, '#c98f5c', { rough: 0.95 });
  door.position.set(end[0], 1.25, end[1] - 0.1);
  g.add(door);

  return g;
}

function buildGate(index, pts){
  const [gx, gz] = pts[0];
  const g = new THREE.Group();
  g.position.set(gx, 0, gz + 0.5);

  const padMat = new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.4, emissive: new THREE.Color('#59d4ff'), emissiveIntensity: 0.18
  });
  const pad = new THREE.Mesh(slabGeo(3.6, 0.3, 3.0, 0.34), padMat);
  pad.position.y = 0.15;
  pad.receiveShadow = true;
  g.add(pad);

  const archMat = new THREE.MeshStandardMaterial({
    color: '#6fd0ff', roughness: 0.35, metalness: 0.05,
    emissive: new THREE.Color('#38b6ff'), emissiveIntensity: 0.15
  });
  [-1.62, 1.62].forEach((dx) => {
    const p = new THREE.Mesh(slabGeo(0.62, 3.0, 0.62, 0.22), archMat);
    p.position.set(dx, 1.5, 0);
    p.castShadow = true;
    g.add(p);
  });
  const top = new THREE.Mesh(slabGeo(4.0, 0.62, 0.74, 0.24), archMat);
  top.position.set(0, 3.18, 0);
  top.castShadow = true;
  g.add(top);

  const badge = makeBadge(String(index));
  badge.position.set(0, 4.15, 0);
  g.add(badge);

  scene.add(g);

  const hit = [];
  g.traverse((o) => { if (o.isMesh) { o.userData.gate = index; hit.push(o); } });

  gates.push({ id: index, x: gx, z: gz + 0.5, group: g, hit, padMat, archMat, pickable: false, chosen: 0 });
}

function buildPaths(){
  MAZE_PTS.forEach((pts, i) => {
    const g = buildCorridor(pts);
    const house = buildHouse(pts[pts.length - 1][0], pts[pts.length - 1][1] - 4.3);
    g.add(house);
    scene.add(g);

    const lengths = [];
    let acc = 0;
    for (let k = 0; k < pts.length - 1; k++){
      acc += Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
      lengths.push(acc);
    }

    paths.push({ id: i + 1, pts, house, lengths, total: acc });
  });

  MAZE_PTS.forEach((pts, i) => buildGate(i + 1, pts));
}

function pointAt(path, s){
  const { pts, lengths, total } = path;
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
function makeBadge(text){
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.beginPath();
  x.arc(64, 64, 56, 0, Math.PI * 2);
  x.fillStyle = '#ffffff';
  x.fill();
  x.lineWidth = 10;
  x.strokeStyle = '#2fa8e8';
  x.stroke();
  x.fillStyle = '#14618f';
  x.font = '800 74px "Baloo 2", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(1.5, 1.5, 1);
  return sp;
}

function makeTag(text, color){
  const c = document.createElement('canvas');
  c.width = 320; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(255,255,255,.97)';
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
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0.34, depthWrite: false, color: new THREE.Color(hero.tint) })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  scene.add(shadow);

  const tag = makeTag(hero.name, hero.tint);
  tag.position.set(0, 2.62, 0);
  rig.root.add(tag);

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
    target: new THREE.Vector3(0, 0, -3.4),
    moving: false,
    spin: false,
    yaw: 0
  };
}

function clearPlayers(){
  state.players.forEach((p) => {
    scene.remove(p.rig.root);
    scene.remove(p.shadow);
    p.shadow.geometry.dispose();
    p.shadow.material.dispose();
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
  if (p.across) return new THREE.Vector3(k * 1.95, 0, -30.4);
  if (p.step === 0) return new THREE.Vector3(k * 1.9, 0, -3.2);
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
    if (state.phase === 'pick') setPrompt('Tap a path');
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
  const fit = clamp(0.95 / Math.max(0.55, aspect), 1, 1.28);
  const p = state.follow ? state.follow.rig.root.position : null;

  if (state.camMode === 'home' || !p){
    const a = elapsed * 0.13;
    camLook.set(0, 2.0, -30);
    camOffset.set(Math.sin(a) * 13 + 9, 9.5 + Math.sin(a * 0.8) * 1.5, Math.cos(a) * 13 + 15);
  } else if (state.camMode === 'pick'){
    camLook.set(p.x * 0.4, 1.5, LOOKOUT_Z - 2.0);
    camOffset.set(0, 3.2, 9.6);
  } else if (state.camMode === 'run'){
    camLook.set(p.x, p.y + 1.2, p.z - 2.9);
    camOffset.set(0, 1.7, 8.3);
  } else if (state.camMode === 'result'){
    camLook.set(p.x, p.y + 1.3, p.z - 0.7);
    camOffset.set(0, 1.7, 5.2);
  } else {
    camLook.set(p.x, p.y + 1.15, p.z - 2.3);
    camOffset.set(0, 1.9, 9.4);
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
      p.target.set(0, 0, -27.6);
      setHeroMode(p.rig, 'run');
      await moveTo(p, new THREE.Vector3(0, 0, -27.6), 900, 0.8);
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

  await fallOff(p, tile);
}

async function fallOff(p, tile){
  tile.fallen = true;
  falling.push({
    group: tile.group,
    vy: -1.2,
    spin: new THREE.Vector3((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 5)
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
    ? `${p.name} fell! ${p.lives} ${p.lives === 1 ? 'life' : 'lives'} left`
    : `${p.name} is out!`, 'bad', 1500);
  await sleep(800);

  if (p.lives > 0){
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

/* ── round 2: tap a path ─────────────────────────────────── */
function beginPick(){
  state.phase = 'pick';
  state.busy = false;
  state.homePath = 1 + Math.floor(Math.random() * 3);
  gates.forEach((g) => { g.pickable = true; g.chosen = 0; });
  state.queue = state.players.filter((p) => p.alive);
  state.chooser = 0;

  const n = state.players.length;
  state.players.forEach((p, i) => {
    if (!p.alive) return;
    p.across = true;
    p.step = COLS;
    p.target.set((i - (n - 1) / 2) * 1.95, 0, -28.6);
    p.yaw = Math.PI;
    setHeroMode(p.rig, 'idle');
  });

  state.camMode = 'pick';
  setPhase('CHOOSE A PATH');
  if (!state.queue.length){ showResult(null); return; }
  focusChooser();
  snapCamera();
}

function focusChooser(){
  const p = state.queue[state.chooser];
  if (!p){ startRun(); return; }
  state.follow = p;
  state.camMode = 'pick';
  p.target.set(0, 0, LOOKOUT_Z);
  p.yaw = Math.PI;
  setMarker(p);
  banner(`${p.name} — tap a path`, 'info', 1400);
  setPrompt('Tap a path');
  renderCards();
  snapCamera();
}

async function choosePath(id){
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
  gate.padMat.emissiveIntensity = 0.85;

  setHeroMode(p.rig, 'run');
  await moveTo(p, new THREE.Vector3(gate.x * 0.62, 0, gate.z + 3.4 + slot * 1.25), 950, 0.45);
  setHeroMode(p.rig, 'idle');
  p.target.copy(p.rig.root.position);
  gate.padMat.emissiveIntensity = 0.18;

  state.busy = false;
  state.chooser++;
  if (state.chooser < state.queue.length) focusChooser();
  else startRun();
}

/* ── round 2: the run ────────────────────────────────────── */
function revealHouse(path){
  if (!path.house) return;
  path.house.visible = true;
  path.house.scale.setScalar(0.02);
  path.house.userData.pop = 0.02;
}

async function startRun(){
  state.phase = 'run';
  state.busy = false;
  gates.forEach((g) => { g.pickable = false; });
  setMarker(null);
  clearPrompt();
  setPhase('RUN HOME');
  banner('Run!', 'good', 800);
  await sleep(600);

  for (const id of [1, 2, 3]){
    const done = await runPath(id);
    if (done) return;
  }

  const rest = state.players.filter((p) => p.alive);
  if (!rest.length){ showResult(null); return; }
  banner('Everyone races the home path!', 'info', 1600);
  await sleep(1000);
  await runPath(state.homePath, rest, true);
}

async function runPath(id, group, isFinal){
  const home = id === state.homePath;
  const runners = group || state.players.filter((p) => p.alive && p.path === id);
  const path = paths[id - 1];

  if (!runners.length){
    banner(`Path ${id} — empty`, 'info', 900);
    await sleep(500);
    return false;
  }

  if (home) revealHouse(path);

  runners.forEach((p, i) => {
    p.rig.root.visible = true;
    p.shadow.visible = true;
    p.rig.root.rotation.set(0, Math.PI, 0);
    p.rig.root.position.set(path.pts[0][0] + (i - (runners.length - 1) / 2) * 0.5, 0, path.pts[0][1] + 1.6 + i * 1.0);
    p.yaw = Math.PI;
    setHeroMode(p.rig, 'run');
  });

  state.phase = 'run';
  state.camMode = 'run';
  state.follow = runners[0];
  snapCamera();
  banner(`Path ${id}`, 'info', 800);
  await sleep(450);

  const total = path.total;
  const race = runners.map((p, i) => ({ p, s: -1.7 * (i + 1), v: 4.1 + i * 0.16 }));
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
        const pos = pointAt(path, r.s);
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

  banner('Dead end!', 'bad', 1500);
  runners.forEach((p) => setHeroMode(p.rig, 'idle'));
  await sleep(1300);
  runners.forEach((p) => {
    p.rig.root.position.set(0, 0, -30.4);
    p.target.set(0, 0, -30.4);
    p.yaw = 0;
  });
  return false;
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
    setHeroMode(winner.rig, 'cheer');
    $('#resTrophy').textContent = '🏆';
    $('#resName').textContent = winner.name;
    $('#resSub').textContent = `reached the home on path ${state.homePath}!`;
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

function resetRound(){
  shuffleBridge();
  paths.forEach((p) => {
    if (!p.house) return;
    p.house.visible = false;
    p.house.scale.setScalar(1);
    p.house.userData.pop = 0;
  });
  gates.forEach((g) => { g.pickable = false; g.chosen = 0; g.padMat.emissiveIntensity = 0.18; });
}

function startGame(){
  clearPlayers();
  state.players = HEROES.slice(0, state.count).map((h, i) => makePlayer(h, i));
  const n = state.count;
  state.players.forEach((p) => {
    const spot = new THREE.Vector3((p.order - (n - 1) / 2) * 1.9, 0, -3.2);
    p.rig.root.position.copy(spot);
    p.target.copy(spot);
    p.yaw = 0;
  });

  resetRound();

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
    if (id) choosePath(id);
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
  camera.fov = camera.aspect < 1 ? 68 : 56;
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
    if (d.position.x > 160) d.position.x = -160;
  });

  /* dropped tiles */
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

  /* houses popping in */
  paths.forEach((path) => {
    const h = path.house;
    if (!h || !h.visible || !h.userData.pop) return;
    if (h.userData.pop < 1){
      h.userData.pop = Math.min(1, h.userData.pop + dt * 2.6);
      const e = 1 - Math.pow(1 - h.userData.pop, 3);
      h.scale.setScalar(0.02 + e * 0.98);
    }
  });

  /* characters */
  state.players.forEach((p) => {
    if (!p.rig.root.visible){
      p.shadow.visible = false;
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
    p.tag.visible = p !== state.follow;
    if (p.marker.visible){
      const s = 1 + Math.sin(elapsed * 3.6) * 0.08;
      p.marker.scale.set(s, s, 1);
    }
  });

  /* tile glow: active row, hovered tile, revealed safe tiles */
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

  /* gate glow while picking */
  gates.forEach((g) => {
    const on = g.pickable && state.phase === 'pick';
    g.padMat.emissiveIntensity = on ? 0.4 + Math.sin(elapsed * 4) * 0.22 : 0.16;
    g.archMat.emissiveIntensity = on ? 0.35 + (g.id === hoverGate ? 0.4 : 0) : 0.12;
  });

  updateCamera(dt, elapsed);
  renderer.render(scene, camera);
}

/* ── boot ────────────────────────────────────────────────── */
buildSky();
scene.add(island(START_R, 0, '#7bdc6f'));
[[-5.8, 3.0, 0.9], [5.5, 4.0, 1.0], [-2.8, 6.1, 0.78], [3.2, 6.4, 0.86]].forEach(([x, z, s]) => {
  scene.add(tree(x, z, s));
});

const farIsland = island(FAR_R, FAR_Z, '#86e07a');
[[-7.6, 2.4, 1.0], [7.4, 3.2, 0.92], [-3.5, 5.5, 0.8]].forEach(([x, z, s]) => {
  farIsland.add(tree(x, z, s));
});
scene.add(farIsland);

buildBridge();
buildPaths();
renderCounts();
renderRoster();
resize();
tick();
