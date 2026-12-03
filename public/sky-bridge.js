/* ══════════════════════════════════════════════════════════════════════
   SKY BRIDGE — a 3D tile bridge in the clouds for up to 5 players.

   Phase 1  everyone takes turns stepping onto one of three floating tiles.
            A wrong tile falls and costs a life; the turn passes on.
   Phase 2  everyone picks path 1, 2 or 3. The groups run path by path and
            only the home path gets through — the first runner home wins.
   ══════════════════════════════════════════════════════════════════════ */

import * as THREE from 'three';
import { createHeroRig, setHeroMode, updateHeroRig } from './maze-heroes.js';

/* ── tiny helpers ─────────────────────────────────────────── */
const $ = (sel) => document.querySelector(sel);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* One animation step that never stalls in a hidden tab. */
function frame(){
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (done) return; done = true; resolve(); };
    const timer = setTimeout(finish, 90);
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

/* ── world constants ──────────────────────────────────────── */
const COLS = 5;
const LANE_X = [-3.15, 0, 3.15];
const TILE_W = 2.9, TILE_H = 0.52, TILE_D = 2.9;
const COL_Z = Array.from({ length: COLS }, (_, i) => -10.4 - i * 3.2);
const START_R = 8.2;
const FAR_Z = -36, FAR_R = 10.5;

const HEROES = [
  { key: 'pirate',    name: 'Pirate',    tint: '#3f86d6' },
  { key: 'astronaut', name: 'Astronaut', tint: '#f0a52c' },
  { key: 'robot',     name: 'Robot',     tint: '#7b879b' },
  { key: 'zombie',    name: 'Zombie',    tint: '#5fbb3f' },
  { key: 'princess',  name: 'Princess',  tint: '#e2628f' }
];

/* Three corridors leave the far island. Only one holds the home. */
function farEdgeZ(x){ return FAR_Z - Math.sqrt(Math.max(0, FAR_R * FAR_R - x * x)) + 0.35; }
const MAZE_PTS = [
  [[-6.2, farEdgeZ(-6.2)], [-6.2, -52], [-12.4, -52], [-12.4, -60], [-12.4, -66.5]],
  [[0, farEdgeZ(0)],       [0, -53.4],   [4.6, -53.4],  [4.6, -61.5],  [4.6, -68]],
  [[6.2, farEdgeZ(6.2)],   [6.2, -52],   [12.4, -52],   [12.4, -60],   [12.4, -66.5]]
];

/* ── materials + primitive helpers ───────────────────────── */
const matCache = new Map();
function mat(color, { rough = 0.85, metal = 0, opacity = 1, emissive = null, emissiveIntensity = 1 } = {}){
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

function meshOf(geo, color, opts){
  const m = new THREE.Mesh(geo, mat(color, opts));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function box(w, h, d, color, opts){ return meshOf(new THREE.BoxGeometry(w, h, d), color, opts); }
function cyl(rt, rb, h, color, opts, seg = 32){ return meshOf(new THREE.CylinderGeometry(rt, rb, h, seg), color, opts); }

/* ── renderer / camera / sky ─────────────────────────────── */
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#dff2ff', 62, 210);

const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 700);
camera.position.set(2, 13, 22);

const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(320, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color('#3f9ce0') },
      mid: { value: new THREE.Color('#b7e3fd') },
      low: { value: new THREE.Color('#fdf7e2') }
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP;',
      'void main(){',
      '  float h = normalize(vP).y;',
      '  vec3 c = mix(low, mid, smoothstep(-0.18, 0.30, h));',
      '  c = mix(c, top, smoothstep(0.26, 0.9, h));',
      '  gl_FragColor = vec4(c, 1.0);',
      '}'
    ].join('\n')
  })
);
scene.add(skyDome);

scene.add(new THREE.HemisphereLight('#e8f7ff', '#a9d18a', 0.95));
scene.add(new THREE.AmbientLight('#fff4e2', 0.22));
const fillLight = new THREE.DirectionalLight('#d6ecff', 0.4);
fillLight.position.set(-30, 24, -20);
scene.add(fillLight);

const sun = new THREE.DirectionalLight('#fff4d8', 2.05);
sun.position.set(30, 46, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -58;
sun.shadow.camera.right = 58;
sun.shadow.camera.top = 58;
sun.shadow.camera.bottom = -58;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 170;
sun.shadow.bias = -0.0007;
sun.target.position.set(0, 0, -34);
scene.add(sun);
scene.add(sun.target);

/* ── textures ────────────────────────────────────────────── */
function makeTileTexture(){
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#f6fcff';
  x.fillRect(0, 0, 256, 256);
  x.strokeStyle = '#8ed0ee';
  x.lineWidth = 20;
  x.strokeRect(10, 10, 236, 236);
  x.strokeStyle = '#d3ecfb';
  x.lineWidth = 8;
  x.strokeRect(44, 44, 168, 168);
  const g = x.createRadialGradient(120, 104, 6, 128, 128, 176);
  g.addColorStop(0, 'rgba(255,255,255,.95)');
  g.addColorStop(1, 'rgba(192,230,250,.6)');
  x.fillStyle = g;
  x.fillRect(28, 28, 200, 200);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function blobTexture(){
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,.96)');
  g.addColorStop(0.55, 'rgba(255,255,255,.42)');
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
  x.fillStyle = '#8a5a34';
  roundRect(x, 0, 8, 256, 88, 18);
  x.fill();
  x.strokeStyle = '#f6d79a';
  x.lineWidth = 5;
  roundRect(x, 7, 15, 242, 74, 14);
  x.stroke();
  x.fillStyle = '#fff7e2';
  x.font = '700 50px "Noto Sans Gurmukhi", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 128, 54);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const tileTex = makeTileTexture();
const blobTex = blobTexture();

const TILE_GEO = new THREE.BoxGeometry(TILE_W, TILE_H, TILE_D);
const TILE_STAND = new THREE.MeshStandardMaterial({
  map: tileTex, color: '#ffffff', roughness: 0.5, metalness: 0.06,
  emissive: new THREE.Color('#5fb8e8'), emissiveIntensity: 0.1
});
const TILE_SAFE = new THREE.MeshStandardMaterial({
  map: tileTex, color: '#dcffe8', roughness: 0.38, metalness: 0.04,
  emissive: new THREE.Color('#2ecb84'), emissiveIntensity: 0.55
});

/* ── clouds + floating rocks ─────────────────────────────── */
const clouds = [];
function makeCloud(scale){
  const g = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 1, transparent: true, opacity: 0.93, depthWrite: false
  });
  const blobs = 4 + Math.floor(Math.random() * 4);
  for (let i = 0; i < blobs; i++){
    const r = 2.2 + Math.random() * 2.6;
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), cloudMat);
    b.position.set((i - blobs / 2) * 2.6 + Math.random(), Math.random() * 1.4, Math.random() * 2.4);
    b.scale.y = 0.66;
    g.add(b);
  }
  g.scale.setScalar(scale);
  return g;
}
function buildSky(){
  for (let i = 0; i < 18; i++){
    const c = makeCloud(0.8 + Math.random() * 1.5);
    c.position.set(
      -150 + Math.random() * 300,
      -18 + Math.random() * 54,
      -190 + Math.random() * 200
    );
    c.userData.drift = 0.35 + Math.random() * 0.8;
    clouds.push(c);
    scene.add(c);
  }
  const rockMat = mat('#8c9cb2', { rough: 1 });
  for (let i = 0; i < 14; i++){
    const r = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 + Math.random() * 2.2, 0), rockMat);
    r.position.set(
      -70 + Math.random() * 140,
      -26 - Math.random() * 18,
      -110 + Math.random() * 110
    );
    r.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    r.userData.spin = (Math.random() - 0.5) * 0.3;
    clouds.push(r);
    scene.add(r);
  }
}

/* ── sky islands ─────────────────────────────────────────── */
function island(radius, z, grass){
  const g = new THREE.Group();
  g.position.set(0, 0, z);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.99, 1.1, 52), mat(grass, { rough: 0.96 }));
  top.position.y = -0.55;
  top.receiveShadow = true;
  g.add(top);

  const dirt = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.99, radius * 0.84, 2.0, 52), mat('#b4815a', { rough: 1 }));
  dirt.position.y = -2.05;
  dirt.receiveShadow = true;
  g.add(dirt);

  const under = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.84, radius * 1.25, 12), mat('#93a3b8', { rough: 1 }));
  under.rotation.x = Math.PI;
  under.position.y = -3.05 - radius * 0.625;
  g.add(under);

  const edge = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.985, 0.14, 6, 64), mat('#eaf8f0', { rough: 0.9 }));
  edge.rotation.x = Math.PI / 2;
  edge.position.y = -1.06;
  g.add(edge);

  return g;
}

function tree(x, z, s){
  const g = new THREE.Group();
  const trunk = cyl(0.13 * s, 0.19 * s, 1.1 * s, '#a9793f', { rough: 1 }, 10);
  trunk.position.y = 0.55 * s;
  g.add(trunk);
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.95 * s, 1.5 * s, 12), mat('#3f9e5f', { rough: 0.95 }));
  c1.position.y = 1.5 * s;
  c1.castShadow = true;
  g.add(c1);
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.7 * s, 1.15 * s, 12), mat('#4cb271', { rough: 0.95 }));
  c2.position.y = 2.05 * s;
  c2.castShadow = true;
  g.add(c2);
  g.position.set(x, 0, z);
  return g;
}

/* ── tile bridge ─────────────────────────────────────────── */
const tiles = [];         // tiles[col][lane]
const falling = [];       // tiles currently dropping
const tileMeshes = [];

function buildBridge(){
  for (let c = 0; c < COLS; c++){
    const row = [];
    for (let l = 0; l < 3; l++){
      const m = new THREE.Mesh(TILE_GEO, TILE_STAND.clone());
      m.position.set(LANE_X[l], -TILE_H / 2, COL_Z[c]);
      m.castShadow = true;
      m.receiveShadow = true;
      const data = { col: c, lane: l, mesh: m, safe: false, fallen: false, reveal: false };
      m.userData.tile = data;
      scene.add(m);
      tileMeshes.push(m);
      row.push(data);
    }
    tiles.push(row);
  }
}

const padMat = new THREE.MeshBasicMaterial({ color: '#66d4ff', transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide });
const pad = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 4.6), padMat);
pad.rotation.x = -Math.PI / 2;
pad.position.set(0, -0.42, COL_Z[0]);
pad.visible = false;
scene.add(pad);

function shuffleBridge(){
  falling.length = 0;
  tiles.forEach((row, c) => {
    const safeLane = Math.floor(Math.random() * 3);
    row.forEach((t, l) => {
      t.safe = l === safeLane;
      t.fallen = false;
      t.reveal = false;
      t.mesh.visible = true;
      t.mesh.material = TILE_STAND.clone();
      t.mesh.scale.setScalar(1);
      t.mesh.position.set(LANE_X[l], -TILE_H / 2, COL_Z[c]);
      t.mesh.rotation.set(0, 0, 0);
    });
  });
}

/* ── the three paths ─────────────────────────────────────── */
const paths = [];

function buildHouse(x, z){
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const base = box(5.4, 3.2, 4.6, '#fff3da', { rough: 0.9 });
  base.position.y = 1.6;
  g.add(base);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.3, 2.1, 4), mat('#e07a52', { rough: 0.85 }));
  roof.position.y = 4.25;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  g.add(roof);

  const doorMat = new THREE.MeshStandardMaterial({
    color: '#ffe08a', emissive: new THREE.Color('#ffc247'), emissiveIntensity: 0.85, roughness: 0.5
  });
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 0.2), doorMat);
  door.position.set(0, 1.1, 2.32);
  g.add(door);

  const winMat = new THREE.MeshStandardMaterial({
    color: '#c6ecff', emissive: new THREE.Color('#7fd4ff'), emissiveIntensity: 0.45, roughness: 0.3
  });
  [-1.75, 1.75].forEach((dx) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 0.18), winMat);
    w.position.set(dx, 2.15, 2.31);
    g.add(w);
  });

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.9),
    new THREE.MeshBasicMaterial({ map: signTexture('ਘਰ'), transparent: true })
  );
  sign.position.set(0, 3.05, 2.34);
  g.add(sign);

  g.visible = false;
  return g;
}

function buildCorridor(id, pts){
  const g = new THREE.Group();
  const floorMat = mat('#e4f5fe', { rough: 0.62, metal: 0.04 });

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

      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(horiz ? seg + 0.06 : 2.9, 0.34, horiz ? 2.9 : seg + 0.06),
        floorMat
      );
      slab.position.set(cx, -0.17, cz);
      slab.receiveShadow = true;
      g.add(slab);

      const hedgeMat = mat(k % 2 ? '#4a9a5e' : '#58ac6c', { rough: 0.96 });
      if (horiz){
        [a[1] - 1.62, a[1] + 1.62].forEach((zz) => {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(seg, 1.7, 0.5), hedgeMat);
          wall.position.set(cx, 0.85, zz);
          wall.castShadow = true;
          g.add(wall);
        });
      } else {
        [a[0] - 1.62, a[0] + 1.62].forEach((xx) => {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.7, seg), hedgeMat);
          wall.position.set(xx, 0.85, cz);
          wall.castShadow = true;
          g.add(wall);
        });
      }
    }
  }

  /* hanging rock supports at every corner */
  pts.slice(1).forEach(([x, z]) => {
    const r = new THREE.Mesh(new THREE.ConeGeometry(1.7, 5.2, 8), mat('#8fa0b5', { rough: 1 }));
    r.rotation.x = Math.PI;
    r.position.set(x, -2.9, z);
    g.add(r);
  });

  /* stone gate at the far end of the corridor */
  const end = pts[pts.length - 1];
  const stone = mat('#cfd9e2', { rough: 0.9 });
  [-1.78, 1.78].forEach((dx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.8, 0.6), stone);
    pillar.position.set(end[0] + dx, 1.4, end[1]);
    pillar.castShadow = true;
    g.add(pillar);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, 0.7), stone);
  lintel.position.set(end[0], 3.0, end[1]);
  lintel.castShadow = true;
  g.add(lintel);

  return g;
}

function buildPaths(){
  MAZE_PTS.forEach((pts, i) => {
    const g = buildCorridor(i + 1, pts);
    const house = buildHouse(pts[pts.length - 1][0], pts[pts.length - 1][1] - 4.3);
    g.add(house);
    scene.add(g);

    const lengths = [];
    let acc = 0;
    for (let k = 0; k < pts.length - 1; k++){
      const a = pts[k], b = pts[k + 1];
      acc += Math.hypot(b[0] - a[0], b[1] - a[1]);
      lengths.push(acc);
    }

    paths.push({ id: i + 1, pts, group: g, house, lengths, total: acc });
  });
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

/* ── player rigs ─────────────────────────────────────────── */
function makeTag(text, color){
  const c = document.createElement('canvas');
  c.width = 320; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(255,255,255,.95)';
  roundRect(x, 8, 14, 304, 66, 33);
  x.fill();
  x.strokeStyle = color;
  x.lineWidth = 6;
  x.stroke();
  x.fillStyle = '#12334c';
  x.font = '800 37px Inter, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 160, 49);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
  sprite.scale.set(1.8, 0.54, 1);
  sprite.renderOrder = 12;
  return sprite;
}

function makePlayer(hero, order){
  const rig = createHeroRig(hero.key, 1.55);
  scene.add(rig.root);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 2.0),
    new THREE.MeshBasicMaterial({
      map: blobTex, transparent: true, opacity: 0.38, depthWrite: false,
      color: new THREE.Color(hero.tint)
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  scene.add(shadow);

  const tag = makeTag(hero.name, hero.tint);
  tag.position.set(0, 2.42, 0);
  rig.root.add(tag);

  return {
    id: order + 1,
    order,
    hero,
    name: hero.name,
    tint: hero.tint,
    rig,
    shadow,
    tag,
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

/* ── layout on platforms and tiles ───────────────────────── */
function spotFor(p, list, i){
  const k = i - (list.length - 1) / 2;
  if (p.across) return new THREE.Vector3(k * 1.85, 0, -30.4);
  if (p.step === 0) return new THREE.Vector3(k * 1.75, 0, -3.4);
  return new THREE.Vector3(LANE_X[p.lane] + k * 0.6, 0, COL_Z[p.step - 1] + (k ? -0.14 * Math.abs(k) : 0));
}

function relayout(){
  const groups = new Map();
  state.players.forEach((p) => {
    if (!p.alive) return;
    const key = p.across ? 'far' : 'step' + p.step;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  });
  groups.forEach((list) => {
    list.forEach((p, i) => { p.target.copy(spotFor(p, list, i)); });
  });
}

/* ── UI ──────────────────────────────────────────────────── */
const bannerEl = $('#banner');
const promptEl = $('#prompt');
const hudEl = $('#hud');
const gates = Array.from(document.querySelectorAll('#gates .gate'));
let bannerTimer = 0;
let warnTimer = 0;

function show(id){ document.getElementById(id).classList.add('on'); }
function hide(id){ document.getElementById(id).classList.remove('on'); }

function banner(text, kind, hold){
  bannerEl.textContent = text;
  bannerEl.className = 'banner show ' + (kind || 'info');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => bannerEl.classList.remove('show'), hold || 2300);
}

function setPrompt(html){
  promptEl.innerHTML = html;
  promptEl.classList.add('on');
  promptEl.classList.remove('warn');
}

function clearPrompt(){
  promptEl.classList.remove('on');
}

function warn(text){
  promptEl.innerHTML = text;
  promptEl.classList.add('on', 'warn');
  clearTimeout(warnTimer);
  warnTimer = setTimeout(() => {
    promptEl.classList.remove('warn');
    const p = activePlayer();
    if (state.phase === 'bridge' && p) updatePrompt(p);
  }, 1500);
}

function setPhase(text){
  $('#phase').textContent = text;
}

function hearts(n){
  return [0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">♥</i>`).join('');
}

function renderCards(){
  const wrap = $('#players');
  wrap.innerHTML = state.players.map((p, i) => {
    const turn = state.phase === 'bridge' && i === state.turn && p.alive && !p.across;
    const tag = !p.alive ? '<span class="tag">OUT</span>' : p.across ? '<span class="tag">SAFE</span>' : '';
    return `<div class="pcard${turn ? ' turn' : ''}${p.alive ? '' : ' out'}${p.across ? ' across' : ''}">`
      + `<span class="dot" style="background:${p.tint}"></span><b>${p.name}</b>`
      + `<span class="hearts">${hearts(p.lives)}</span>${tag}</div>`;
  }).join('');
}

function updatePrompt(p){
  const standing = tiles[p.step].filter((t) => !t.fallen);
  const keys = standing.map((_, i) => `<kbd>${i + 1}</kbd>`).join(' ');
  setPrompt(`${p.name}, step ${p.step + 1} of ${COLS} — tap a tile or press ${keys}`);
}

/* ── camera ──────────────────────────────────────────────── */
const camGoal = new THREE.Vector3(0, 12, 18);
const lookGoal = new THREE.Vector3(0, 1, -18);
const lookCur = new THREE.Vector3(0, 1, -18);
const camLook = new THREE.Vector3();
const camOffset = new THREE.Vector3();

function updateCamera(dt, elapsed){
  /* Pull the camera back on tall/narrow screens so the whole bridge fits. */
  const fit = clamp(1.0 / Math.max(0.42, camera.aspect), 1, 1.7);

  if (state.camMode === 'follow' && state.follow){
    const p = state.follow.rig.root.position;
    camLook.set(p.x, p.y + 1.1, p.z - 5.5);
    camOffset.set(0, 6.4, 15.4);
  } else if (state.camMode === 'overview'){
    camLook.set(0, 0.4, -50);
    camOffset.set(0, 16, 30);
  } else if (state.camMode === 'home'){
    const a = elapsed * 0.16;
    camLook.set(0, 1.6, -26);
    camOffset.set(Math.sin(a) * 18 + 10, 13 + Math.sin(a * 0.7) * 2, Math.cos(a) * 18 + 14);
  } else {
    camLook.set(0, 1.0, -12);
    camOffset.set(0, 12, 22);
  }

  lookGoal.copy(camLook);
  camGoal.copy(camLook).addScaledVector(camOffset, fit);

  const k = 1 - Math.pow(0.0025, dt);
  camera.position.lerp(camGoal, k);
  lookCur.lerp(lookGoal, k);
  camera.lookAt(lookCur);
}

/* Jump straight to a new camera view (no long fly-in at phase changes). */
function snapCamera(){
  updateCamera(1, elapsed);
  camera.position.copy(camGoal);
  lookCur.copy(lookGoal);
  camera.lookAt(lookCur);
  renderer.render(scene, camera);
}

/* ── movement helpers ────────────────────────────────────── */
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

/* ── phase 1: the bridge ─────────────────────────────────── */
function nextTurn(){
  if (state.phase !== 'bridge') return;
  const n = state.players.length;
  for (let k = 0; k < n; k++){
    const idx = (state.turn + k) % n;
    const p = state.players[idx];
    if (p.alive && !p.across){
      state.turn = idx;
      state.activeCol = p.step;
      p.yaw = p.step === 0 ? 0 : Math.PI;
      renderCards();
      updatePrompt(p);
      return;
    }
  }
  /* every survivor is across (or out) */
  state.activeCol = null;
  state.busy = true;
  state.phase = 'interlude';
  banner('Bridge complete! Everyone still standing picks a path.', 'good', 2000);
  setTimeout(() => { if (state.phase === 'interlude') beginChoose(); }, 1500);
}

async function attempt(tile){
  if (state.phase !== 'bridge' || state.busy) return;
  const p = activePlayer();
  if (!p || !p.alive || p.across) return;
  if (tile.fallen){ warn('That tile already fell — pick another one.'); return; }
  if (tile.col !== p.step){ warn(`Step ${p.step + 1} is highlighted.`); return; }

  state.busy = true;
  clearPrompt();
  p.lane = tile.lane;
  p.target.set(LANE_X[tile.lane], 0, COL_Z[tile.col]);

  const dest = new THREE.Vector3(LANE_X[tile.lane], 0, COL_Z[tile.col]);
  const dist = p.rig.root.position.distanceTo(dest);
  setHeroMode(p.rig, 'run');
  await moveTo(p, dest, 320 + dist * 14, 0.45 + dist * 0.05);

  if (tile.safe){
    tile.reveal = true;
    tile.mesh.material = TILE_SAFE.clone();
    p.step = tile.col + 1;
    setHeroMode(p.rig, 'idle');

    if (p.step >= COLS){
      await sleep(200);
      p.across = true;
      p.target.set(0, 0, -27.4);
      setHeroMode(p.rig, 'run');
      await moveTo(p, new THREE.Vector3(0, 0, -27.4), 640, 0.9);
      setHeroMode(p.rig, 'cheer');
      setTimeout(() => { if (p.rig) setHeroMode(p.rig, 'idle'); }, 1200);
      banner(`${p.name} crossed the sky bridge!`, 'good');
      await sleep(600);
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
    mesh: tile.mesh,
    vy: -1.5,
    spin: new THREE.Vector3((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 5)
  });

  p.spin = true;
  const from = p.rig.root.position.clone();
  const t0 = performance.now();
  while (true){
    const t = Math.min(1, (performance.now() - t0) / 950);
    p.rig.root.position.set(from.x, from.y - t * t * 11, from.z + t * 0.9);
    p.rig.root.rotation.z = t * 1.5;
    p.rig.root.rotation.x = t * 0.9;
    await frame();
    if (t >= 1) break;
  }
  p.rig.root.visible = false;
  p.spin = false;
  p.lives = Math.max(0, p.lives - 1);
  renderCards();

  if (p.lives > 0){
    banner(`${p.name} fell! ${p.lives} ${p.lives === 1 ? 'life' : 'lives'} left — next player`, 'bad');
  } else {
    banner(`${p.name} is out of lives`, 'bad');
  }
  await sleep(850);

  if (p.lives > 0){
    const spot = spotFor(p, [p], 0);
    p.rig.root.rotation.set(0, 0, 0);
    p.rig.root.position.set(spot.x, 6, spot.z + 1.4);
    p.rig.root.visible = true;
    p.yaw = 0;
    setHeroMode(p.rig, 'idle');
    await moveTo(p, new THREE.Vector3(spot.x, 0, spot.z), 560, 0);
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

/* ── phase 2: choose a path ──────────────────────────────── */
function beginChoose(){
  state.phase = 'choose';
  state.homePath = 1 + Math.floor(Math.random() * 3);
  state.activeCol = null;

  state.players.forEach((p) => {
    if (!p.alive) return;
    p.across = true;
    p.step = COLS;
    p.yaw = 0;
    setHeroMode(p.rig, 'idle');
  });
  relayout();

  state.camMode = 'overview';
  setPhase('PHASE 2 · CHOOSE A PATH');
  clearPrompt();
  snapCamera();

  state.queue = state.players.filter((p) => p.alive);
  state.chooser = 0;
  if (!state.queue.length){ showResult(null); return; }

  renderCards();
  showChoose();
}

function renderPicks(){
  $('#picks').innerHTML = state.queue.map((q, i) => {
    const cls = i < state.chooser ? 'locked' : i === state.chooser ? 'now' : '';
    const note = q.chosen ? 'path locked in ✓' : i === state.chooser ? 'choosing…' : 'waiting';
    return `<div class="pickrow ${cls}"><span class="chip" style="background:${q.tint}">${q.name}</span>${note}</div>`;
  }).join('');
}

function showChoose(){
  const p = state.queue[state.chooser];
  if (!p){ closeChoose(); return; }
  $('#chooseWho').textContent = `${p.name}, pick your path`;
  $('#chooseSub').textContent = 'All three paths look the same. Only one of them leads home.';
  gates.forEach((g) => { g.disabled = false; g.style.display = ''; });
  renderPicks();
  show('choose');
}

function pickPath(id){
  if (state.phase !== 'choose') return;
  const p = state.queue[state.chooser];
  if (!p || p.chosen) return;
  p.path = id;
  p.chosen = true;
  state.chooser++;
  if (state.chooser < state.queue.length) showChoose();
  else closeChoose();
}

async function closeChoose(){
  $('#chooseWho').textContent = 'Paths chosen!';
  $('#chooseSub').textContent = 'The groups run one path at a time. Only the home path gets through.';
  gates.forEach((g) => { g.disabled = true; g.style.display = 'none'; });
  $('#picks').innerHTML = [1, 2, 3].map((id) => {
    const list = state.queue.filter((q) => q.path === id);
    return `<div class="pickrow"><span class="chip" style="background:#1f8fd0">PATH ${id}</span>`
      + (list.length ? list.map((q) => q.name).join(', ') : 'nobody') + '</div>';
  }).join('');
  banner('Everyone has chosen. Let the run begin!', 'good', 2000);
  await sleep(1700);
  hide('choose');
  runPhase();
}

/* ── phase 2: the run ────────────────────────────────────── */
async function runPhase(){
  state.phase = 'run';
  setPhase('PHASE 2 · RUN TO THE HOME');
  clearPrompt();

  for (const id of [1, 2, 3]){
    const finished = await runPath(id);
    if (finished) return;
  }

  const rest = state.players.filter((p) => p.alive);
  if (!rest.length){ showResult(null); return; }

  banner('Nobody picked the home path — everyone races it now!', 'info', 2400);
  await sleep(1500);
  await runPath(state.homePath, rest, true);
}

async function runPath(id, group, isFinal){
  const home = id === state.homePath;
  const runners = group || state.players.filter((p) => p.alive && p.path === id);
  const path = paths[id - 1];
  const letter = ['1', '2', '3'][id - 1];

  if (!runners.length){
    banner(`Path ${letter} — nobody chose it`, 'info', 1500);
    await sleep(900);
    return false;
  }

  if (home) path.house.visible = true;

  runners.forEach((p, i) => {
    p.rig.root.visible = true;
    p.shadow.visible = true;
    p.rig.root.rotation.set(0, Math.PI, 0);
    p.rig.root.position.set(path.pts[0][0], 0, path.pts[0][1] + 1.4 + i * 0.95);
    p.yaw = Math.PI;
    setHeroMode(p.rig, 'run');
  });
  state.camMode = 'follow';
  state.follow = runners[0];
  snapCamera();

  banner(`Path ${letter}: ${runners.map((p) => p.name).join(' & ')} ${runners.length > 1 ? 'are' : 'is'} running…`, 'info', 1800);
  await sleep(750);

  const total = path.total;
  const race = runners.map((p, i) => ({ p, s: -1.2 * i, v: 9.2 + i * 0.45 }));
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
      const pos = pointAt(path, r.s);
      r.p.rig.root.position.set(pos.x, 0, pos.z);
      r.p.yaw = pos.yaw;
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
    banner(`${champ.name} reached the home!`, 'good', 2600);
    await sleep(1100);
    showResult(champ);
    return true;
  }

  banner(`Dead end! Path ${letter} is not the home path.`, 'bad', 2200);
  runners.forEach((p) => setHeroMode(p.rig, 'idle'));
  await sleep(1600);

  state.camMode = 'overview';
  state.follow = null;
  await sleep(500);
  runners.forEach((p) => {
    p.rig.root.position.set(0, 0, -30.4);
    p.target.set(0, 0, -30.4);
    p.yaw = 0;
  });
  relayout();
  await sleep(600);
  return false;
}

/* ── result ──────────────────────────────────────────────── */
function showResult(winner){
  state.phase = 'over';
  state.activeCol = null;
  clearPrompt();
  setPhase('GAME OVER');

  if (winner){
    state.camMode = 'follow';
    state.follow = winner;
    setHeroMode(winner.rig, 'cheer');
    $('#resTrophy').textContent = '🏆';
    $('#resKicker').textContent = 'Game over';
    $('#resName').textContent = winner.name;
    $('#resSub').textContent = `found the home on path ${state.homePath}!`;
  } else {
    $('#resTrophy').textContent = '☁️';
    $('#resKicker').textContent = 'Game over';
    $('#resName').textContent = 'No winner';
    $('#resSub').textContent = 'Everyone ran out of lives on the bridge.';
  }

  $('#resRows').innerHTML = state.players.map((p) => {
    const win = winner && p.id === winner.id;
    const note = win ? '🏆 Home' : !p.alive ? 'Out of lives' : p.across ? 'Crossed the bridge' : 'Fell on the bridge';
    return `<div class="res-row${win ? ' win' : ''}"><span class="dot" style="background:${p.tint}"></span>${p.name}<b>${note}</b></div>`;
  }).join('');

  renderCards();
  show('result');
  snapCamera();
}

/* ── setup screen ────────────────────────────────────────── */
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

function startGame(){
  clearPlayers();
  state.players = HEROES.slice(0, state.count).map((h, i) => makePlayer(h, i));
  state.players.forEach((p) => {
    const spot = new THREE.Vector3(p.order * 1.75 - (state.count - 1) * 0.875, 0, -3.4);
    p.rig.root.position.copy(spot);
    p.target.copy(spot);
    p.yaw = 0;
  });

  shuffleBridge();
  paths.forEach((p) => { p.house.visible = false; });

  hide('home');
  hide('result');
  hide('choose');
  hudEl.classList.add('on');

  state.phase = 'bridge';
  state.turn = 0;
  state.busy = false;
  state.follow = null;
  state.camMode = 'bridge';
  setPhase('PHASE 1 · CROSS THE SKY BRIDGE');
  renderCards();
  banner(`Bridge shuffled — ${state.count} players, 3 lives each.`, 'info', 2000);
  snapCamera();
  setTimeout(nextTurn, 450);
}

function resetToHome(){
  clearPlayers();
  state.phase = 'home';
  state.camMode = 'home';
  state.turn = 0;
  state.busy = false;
  state.activeCol = null;
  state.follow = null;
  shuffleBridge();
  paths.forEach((p) => { p.house.visible = false; });
  hudEl.classList.remove('on');
  $('#players').innerHTML = '';
  hide('result');
  hide('choose');
  show('home');
}

/* ── input ───────────────────────────────────────────────── */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let hoverTile = null;

function pickTile(event){
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(tileMeshes, false);
  for (const hit of hits){
    const tile = hit.object.userData.tile;
    if (tile && !tile.fallen && hit.object.visible) return tile;
  }
  return null;
}

canvas.addEventListener('pointerdown', (event) => {
  if (state.phase !== 'bridge' || state.busy) return;
  const tile = pickTile(event);
  if (tile) attempt(tile);
});

canvas.addEventListener('pointermove', (event) => {
  if (state.phase !== 'bridge' || state.busy){ hoverTile = null; canvas.style.cursor = 'default'; return; }
  hoverTile = pickTile(event);
  canvas.style.cursor = hoverTile ? 'pointer' : 'default';
});

canvas.addEventListener('pointerleave', () => {
  hoverTile = null;
  canvas.style.cursor = 'default';
});

window.addEventListener('keydown', (event) => {
  const n = parseInt(event.key, 10);
  if (!n || n < 1 || n > 3) return;
  if (state.phase === 'choose'){ pickPath(n); return; }
  if (state.phase !== 'bridge' || state.busy) return;
  const p = activePlayer();
  if (!p) return;
  const standing = tiles[p.step].filter((t) => !t.fallen);
  const tile = standing[n - 1];
  if (tile) attempt(tile);
});

$('#exit').addEventListener('click', () => {
  try { window.parent.postMessage({ type: 'GPA_EXIT_SKY' }, window.location.origin); }
  catch (err) { /* standalone page */ }
});

gates.forEach((g) => {
  g.addEventListener('click', () => pickPath(Number(g.dataset.path)));
});

$('#start').addEventListener('click', startGame);
$('#again').addEventListener('click', () => { hide('result'); startGame(); });

/* ── resize ──────────────────────────────────────────────── */
function resize(){
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(1, h);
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

  clouds.forEach((c) => {
    c.position.x += (c.userData.drift || 0.4) * dt;
    if (c.userData.spin){
      c.rotation.y += c.userData.spin * dt;
      c.rotation.x += c.userData.spin * 0.6 * dt;
    }
    if (c.position.x > 170) c.position.x = -170;
  });

  /* dropping tiles */
  for (let i = falling.length - 1; i >= 0; i--){
    const f = falling[i];
    f.vy -= 16 * dt;
    f.mesh.position.y += f.vy * dt;
    f.mesh.rotation.x += f.spin.x * dt;
    f.mesh.rotation.y += f.spin.y * dt;
    f.mesh.rotation.z += f.spin.z * dt;
    if (f.mesh.position.y < -60){
      f.mesh.visible = false;
      falling.splice(i, 1);
    }
  }

  /* players */
  state.players.forEach((p) => {
    if (!p.rig.root.visible){
      p.shadow.visible = false;
      return;
    }
    p.shadow.visible = true;
    updateHeroRig(p.rig, dt);

    if (!p.moving && !p.spin){
      const k = Math.min(1, dt * 7);
      p.rig.root.position.x += (p.target.x - p.rig.root.position.x) * k;
      p.rig.root.position.z += (p.target.z - p.rig.root.position.z) * k;
      p.rig.root.position.y += (p.target.y - p.rig.root.position.y) * k;
    }
    if (!p.spin){
      p.rig.root.rotation.y += shortAngle(p.rig.root.rotation.y, p.yaw) * Math.min(1, dt * 9);
    }
    p.shadow.position.set(p.rig.root.position.x, 0.03, p.rig.root.position.z);
    p.shadow.material.opacity = 0.36 * clamp(1 - p.rig.root.position.y * 0.15, 0.2, 1);
  });

  /* highlighted bridge row */
  if (state.phase === 'bridge' && state.activeCol !== null){
    pad.visible = true;
    pad.position.z = COL_Z[clamp(state.activeCol, 0, COLS - 1)];
    padMat.opacity = 0.12 + Math.sin(elapsed * 3) * 0.05;
  } else {
    pad.visible = false;
  }

  /* glow on the row the current player must cross + hover feedback */
  const active = state.phase === 'bridge' && !state.busy;
  const pulse = 0.3 + Math.sin(elapsed * 4) * 0.18;
  tiles.forEach((row) => row.forEach((t) => {
    if (t.fallen) return;
    const lit = active && t.col === state.activeCol;
    const glow = t.reveal ? 0.5 + Math.sin(elapsed * 3) * 0.12 : lit ? pulse : 0.08;
    t.mesh.material.emissiveIntensity = glow + (active && t === hoverTile ? 0.3 : 0);
    const want = active && t === hoverTile ? 1.06 : 1;
    const s = t.mesh.scale.x + (want - t.mesh.scale.x) * Math.min(1, dt * 12);
    t.mesh.scale.setScalar(s);
  }));

  updateCamera(dt, elapsed);
  renderer.render(scene, camera);
}

/* ── boot ────────────────────────────────────────────────── */
buildSky();
scene.add(island(START_R, 0, '#8ee29a'));
[[-5.6, 3.2, 1.0], [5.3, 4.1, 1.1], [-3.1, 5.9, 0.82], [2.9, 6.3, 0.9]].forEach(([x, z, s]) => {
  scene.add(tree(x, z, s));
});

const farIsland = island(FAR_R, FAR_Z, '#9ae6b4');
[[-7.4, 1.6, 1.05], [7.2, 2.4, 0.95], [0, -1.2, 0.85]].forEach(([x, z, s]) => {
  farIsland.add(tree(x, z, s));
});
scene.add(farIsland);

buildBridge();
buildPaths();
renderCounts();
renderRoster();
resize();
tick();
