/* ══════════════════════════════════════════════════════════════════════
   SAY IT · the living stage

   The whole play screen is one real 3D set instead of a picture in a card:
   a lit garden clearing at golden hour, a stone pedestal, the real HDR
   studio light for reflections, and the player's own animated hero standing
   beside the object, cheering when the word is right.

   Lighting   a controlled studio environment for reflections, plus a warm
              key light with soft shadows. Every object drops a real shadow
              onto the stone plinth.
   Heroes     public/models/hero-*.glb — CC0 blocky characters with idle,
              walk, cheer, dance and death clips, driven by AnimationMixer.
   Objects    the same hand-built models as before (say3d-models.js), now
              standing in the set instead of floating on a white card.
   ══════════════════════════════════════════════════════════════════════ */
import * as THREE from '/vendor/three.module.js';
import { GLTFLoader } from '/vendor/addons/loaders/GLTFLoader.js';
import { buildFruit, buildAnimal, buildHero, buildBody, buildWord } from './say3d-models.js';

const PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const clamp01 = (v) => clamp(v, 0, 1);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

const HERO_FILES = ['pirate', 'astronaut', 'robot', 'princess', 'zombie', 'pirate'];
const HERO_URL = (key) => '/models/hero-' + key + '.glb';

/* which move the object makes when the word is right */
const ACTION = {
  lion: 'roar', tiger: 'pounce', elephant: 'stomp', horse: 'gallop', cow: 'moo', dog: 'bark',
  cat: 'pounce', monkey: 'swing', peacock: 'dance', hen: 'flap', goat: 'hop', rabbit: 'hop',
  snake: 'slither', frog: 'jump', fish: 'swim', parrot: 'flap', camel: 'walk', duck: 'swim',
  red: 'dash', blue: 'swim', green: 'flex', yellow: 'dash', orange: 'spin', purple: 'spin',
  pink: 'dance', black: 'smoke', white: 'float', brown: 'stomp',
  eye: 'blink', ear: 'listen', nose: 'sniff', mouth: 'open', teeth: 'brush', tongue: 'wiggle',
  hair: 'swish', head: 'nod', hand: 'wave', finger: 'point', foot: 'stomp', knee: 'bend',
  elbow: 'bend', shoulder: 'shrug', table: 'pop', ball: 'bounce', book: 'pop', water: 'pop',
  door: 'pop', tree: 'sway', flower: 'sway', kite: 'fly', milk: 'pop', sun: 'spin',
  car: 'drive', shoe: 'pop'
};

const V = {
  ready: false, renderer: null, scene: null, camera: null, clock: null, canvas: null,
  pmrem: null, env: null, section: '', token: 0,
  subject: null, model: null, hero: null, heroKey: null, heroRoot: null, mixer: null,
  actions: {}, current: null, heroToken: 0, loading: {},
  particles: [], sparkles: [], shake: 0, flash: 0,
  cam: { x: 0.35, y: 1.75, z: 4.6, lookX: 0.45, lookY: 0.95, goal: null },
  focus: null, enter: 0, action: null, pendingHero: null, heroCache: null,
  heroAnchorNode: null, pedestal: null, halo: null, pedestalTop: 0.49, starTex: null
};

const MAT = new Map();
function mat(color, opts) {
  const key = color + '|' + JSON.stringify(opts || {});
  if (MAT.has(key)) return MAT.get(key);
  const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.72, metalness: 0.03 }, opts || {}));
  MAT.set(key, m);
  return m;
}

/* ── textures painted in a canvas (no downloads, no tiling seams) ──────── */
function grassTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  const base = x.createLinearGradient(0, 0, 512, 512);
  base.addColorStop(0, '#8fc776');
  base.addColorStop(0.45, '#7cbd68');
  base.addColorStop(1, '#69ad59');
  x.fillStyle = base;
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const g = 120 + Math.floor(Math.random() * 80);
    x.fillStyle = 'rgba(' + (70 + Math.floor(Math.random() * 40)) + ',' + g + ',' + (60 + Math.floor(Math.random() * 45)) + ',' + rnd(0.06, 0.26) + ')';
    x.fillRect(Math.random() * 512, Math.random() * 512, rnd(1, 3), rnd(1, 4));
  }
  for (let i = 0; i < 22; i++) {
    x.strokeStyle = 'rgba(255,255,255,' + rnd(0.02, 0.06) + ')';
    x.lineWidth = rnd(6, 18);
    x.beginPath();
    x.moveTo(Math.random() * 512, 0);
    x.lineTo(Math.random() * 512, 512);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(14, 14);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function stoneTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#efe9dc';
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i++) {
    const g = 210 + Math.floor(Math.random() * 40);
    x.fillStyle = 'rgba(' + g + ',' + (g - 6) + ',' + (g - 20) + ',' + rnd(0.05, 0.2) + ')';
    x.beginPath();
    x.ellipse(Math.random() * 512, Math.random() * 512, rnd(2, 22), rnd(2, 14), rnd(0, 3), 0, PI * 2);
    x.fill();
  }
  for (let i = 0; i < 26; i++) {
    x.strokeStyle = 'rgba(150,140,120,' + rnd(0.04, 0.13) + ')';
    x.lineWidth = rnd(0.6, 2.2);
    x.beginPath();
    let px = Math.random() * 512;
    let py = Math.random() * 512;
    x.moveTo(px, py);
    for (let k = 0; k < 5; k++) {
      px += rnd(-50, 50);
      py += rnd(-50, 50);
      x.lineTo(px, py);
    }
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function woodTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#b98457';
  x.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 70; i++) {
    x.strokeStyle = 'rgba(' + Math.floor(rnd(90, 130)) + ',' + Math.floor(rnd(60, 90)) + ',' + Math.floor(rnd(30, 55)) + ',' + rnd(0.08, 0.3) + ')';
    x.lineWidth = rnd(0.7, 2.6);
    x.beginPath();
    const y = Math.random() * 128;
    x.moveTo(0, y);
    x.bezierCurveTo(170, y + rnd(-9, 9), 330, y + rnd(-9, 9), 512, y + rnd(-6, 6));
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function radialTexture(inner, outer) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 2, 128, 128, 126);
  g.addColorStop(0, inner);
  g.addColorStop(0.46, outer);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function starTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,247,214,0.9)');
  g.addColorStop(1, 'rgba(255,230,160,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  x.save();
  x.translate(32, 32);
  x.fillStyle = 'rgba(255,255,255,.95)';
  for (let i = 0; i < 4; i++) {
    x.rotate(PI / 2);
    x.beginPath();
    x.moveTo(0, -30);
    x.lineTo(3.6, -3.6);
    x.lineTo(30, 0);
    x.lineTo(3.6, 3.6);
    x.lineTo(0, 30);
    x.lineTo(-3.6, 3.6);
    x.lineTo(-30, 0);
    x.lineTo(-3.6, -3.6);
    x.closePath();
    x.fill();
  }
  x.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ── the set ─────────────────────────────────────────────────────────── */
const SKY = {
  top: new THREE.Color('#3f86c7'),
  mid: new THREE.Color('#a6d7f2'),
  low: new THREE.Color('#e2eefb')
};

function buildSky() {
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(220, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: SKY.top },
        mid: { value: SKY.mid },
        low: { value: SKY.low },
        sunDir: { value: new THREE.Vector3(0.55, 0.36, -0.75).normalize() }
      },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 sunDir; varying vec3 vP;',
        'void main(){',
        '  vec3 d = normalize(vP);',
        '  float h = d.y;',
        '  vec3 c = mix(low, mid, smoothstep(-0.02, 0.16, h));',
        '  c = mix(c, top, smoothstep(0.1, 0.62, h));',
        '  float s = max(dot(d, sunDir), 0.0);',
        '  c += vec3(1.0, 0.88, 0.66) * pow(s, 60.0) * 0.55;',
        '  c += vec3(1.0, 0.94, 0.82) * pow(s, 6.0) * 0.08;',
        '  gl_FragColor = vec4(c, 1.0);',
        '}'
      ].join('\n')
    })
  );
  dome.renderOrder = -10;
  V.scene.add(dome);
}

function buildGround() {
  const g = new THREE.Mesh(
    new THREE.CircleGeometry(120, 72),
    new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 1, metalness: 0, envMapIntensity: 0.08 })
  );
  g.rotation.x = -PI / 2;
  g.receiveShadow = true;
  V.scene.add(g);

  /* a worn patch of earth where the stand sits, so it belongs to the garden */
  const patch = new THREE.Mesh(
    new THREE.CircleGeometry(1.2, 48),
    new THREE.MeshStandardMaterial({
      map: radialTexture('rgba(122,92,58,1)', 'rgba(122,92,58,.55)'),
      transparent: true, roughness: 1, metalness: 0, envMapIntensity: 0.05, depthWrite: false
    })
  );
  patch.rotation.x = -PI / 2;
  patch.position.y = 0.008;
  patch.receiveShadow = true;
  V.scene.add(patch);
}

function buildPedestal() {
  /* one solid slate plinth: dark stone reads as a real object and never
     turns into the white card this game used to sit in */
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTexture(), roughness: 0.95, metalness: 0,
    envMapIntensity: 0.1, color: new THREE.Color('#5c564b')
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.66, 0.3, 56), stoneMat);
  body.position.y = 0.15;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.035, 56), stoneMat);
  lip.position.y = 0.3;
  lip.castShadow = true;
  lip.receiveShadow = true;
  g.add(lip);

  const inlay = new THREE.Mesh(
    new THREE.TorusGeometry(0.6, 0.012, 10, 72),
    mat('#c9a86a', { roughness: 0.28, metalness: 0.8 })
  );
  inlay.rotation.x = -PI / 2;
  inlay.position.y = 0.315;
  g.add(inlay);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.9, 0.008, 8, 80),
    new THREE.MeshBasicMaterial({ color: '#ffe2a6', transparent: true, opacity: 0.35, depthWrite: false })
  );
  halo.rotation.x = -PI / 2;
  halo.position.y = 0.02;
  g.add(halo);

  V.scene.add(g);
  V.pedestal = g;
  V.halo = halo;
  V.pedestalTop = 0.32;
  return g;
}

function buildScenery() {
  /* soft hills on the horizon, layered by distance so the fog does the work */
  const hillMat = (color) => mat(color, { roughness: 1, metalness: 0, envMapIntensity: 0.08 });
  const add = (color, x, z, r, h) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 26, 16), hillMat(color));
    m.position.set(x, -r + h, z);
    m.scale.set(1.35, 0.42, 1);
    m.receiveShadow = false;
    V.scene.add(m);
  };
  add('#8fbf7a', -26, -34, 20, 1.1);
  add('#84b872', 26, -30, 18, 0.9);
  add('#9acb84', -8, -46, 30, 1.6);
  add('#7fb26c', 42, -52, 26, 1.3);
  add('#8ec37a', -50, -48, 24, 1.2);

  /* a few tall trees to frame the clearing */
  const tree = (x, z, s, tint) => {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 1.5 * s, 10), mat('#8a6440', { roughness: 1, envMapIntensity: 0.08 }));
    trunk.position.y = 0.75 * s;
    trunk.castShadow = true;
    t.add(trunk);
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry((1.15 - i * 0.24) * s, 1.5 * s, 12),
        mat(tint, { roughness: 0.92 })
      );
      cone.position.y = (1.5 + i * 0.78) * s;
      cone.castShadow = true;
      cone.material.envMapIntensity = 0.08;
      t.add(cone);
    }
    t.position.set(x, 0, z);
    V.scene.add(t);
    return t;
  };
  tree(-7.6, -9.5, 1.2, '#4e9155');
  tree(8.8, -11, 1.05, '#589b5c');
  tree(-12.5, -17, 1.5, '#437d4c');
  tree(15, -19, 1.35, '#4b8850');

  /* bushes close to the apron */
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2 + 0.3;
    const r = rnd(3.5, 5.0);
    const b = new THREE.Mesh(new THREE.SphereGeometry(rnd(0.34, 0.62), 14, 10), mat(i % 2 ? '#5fa864' : '#6ab46c', { roughness: 1, envMapIntensity: 0.08 }));
    b.position.set(Math.cos(a) * r, rnd(0.15, 0.3), Math.sin(a) * r);
    b.scale.y = 0.72;
    b.castShadow = true;
    b.receiveShadow = true;
    V.scene.add(b);
  }
}

function buildLights() {
  V.scene.add(new THREE.HemisphereLight('#e8f6ff', '#8fae7c', 0.2));

  const key = new THREE.DirectionalLight('#fff1d8', 1.35);
  key.position.set(4.2, 6.6, 5.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0009;
  key.shadow.normalBias = 0.022;
  const c = key.shadow.camera;
  c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; c.near = 0.5; c.far = 26;
  V.scene.add(key);
  V.key = key;

  const rim = new THREE.DirectionalLight('#cde2ff', 0.5);
  rim.position.set(-5.4, 4.2, -5.6);
  V.scene.add(rim);

  /* a gallery spot on the object: it is the thing the child has to name */
  const spot = new THREE.SpotLight('#fff4df', 26, 16, 0.4, 0.6, 2);
  spot.position.set(2.6, 6.2, 3.2);
  spot.target.position.set(-0.15, 0.45, 0);
  V.scene.add(spot);
  V.scene.add(spot.target);
  V.spot = spot;

  const warm = new THREE.PointLight('#ffd9a0', 0.55, 14, 2);
  warm.position.set(1.2, 3.2, 2.6);
  V.scene.add(warm);
  V.warm = warm;
}

/* ── environment ─────────────────────────────────────────────────────── */
function roomEnvironment() {
  /* a tiny emissive room, used if the HDRI cannot load: still gives real
     reflections instead of flat plastic */
  const s = new THREE.Scene();
  const box = new THREE.BoxGeometry();
  const side = new THREE.MeshStandardMaterial({ color: 0xd9e6f2, side: THREE.BackSide });
  const room = new THREE.Mesh(box, side);
  room.scale.set(12, 8, 12);
  s.add(room);
  const glow = (x, y, z, w, h, color, power) => {
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    );
    p.position.set(x, y, z);
    p.lookAt(0, 1, 0);
    p.material.color.multiplyScalar(power);
    s.add(p);
  };
  glow(0, 6.4, 0, 9, 6, 0xfff4e2, 0.85);
  glow(-5.4, 2.4, 1.6, 4, 5, 0xdfeeff, 0.6);
  glow(5.4, 2.2, -1.4, 3, 4, 0xffe0b8, 0.5);
  return s;
}

function setEnvironment() {
  /* a small controlled studio: bright enough to give glass, gold and skin a
     believable reflection, dim enough that the set keeps its colours */
  const pmrem = new THREE.PMREMGenerator(V.renderer);
  V.pmrem = pmrem;
  try {
    const env = pmrem.fromScene(roomEnvironment(), 0.03).texture;
    V.scene.environment = env;
    V.env = env;
  } catch (e) { /* without it everything is simply flat-lit */ }
}

/* ── camera ──────────────────────────────────────────────────────────── */
function cameraGoal(focus) {
  const aspect = V.camera ? V.camera.aspect : 1.7;
  const fit = clamp(1.55 / Math.max(0.5, aspect), 1, 1.85);
  const wide = aspect > 1.25;
  const dist = Math.max(V.fitDist || 6.0, (focus && focus.z ? focus.z * 1.24 : 0)) * fit;
  return {
    x: 0.26,
    y: 1.62,
    z: dist,
    lookX: wide ? 0.44 : 0.2,
    lookY: 1.0,
    lookZ: 0
  };
}

function applyCamera(dt) {
  const c = V.cam;
  if (!c.goal) return;
  const g = c.goal;
  const k = 1 - Math.pow(0.0016, dt);
  c.x = lerp(c.x, g.x, k);
  c.y = lerp(c.y, g.y, k);
  c.z = lerp(c.z, g.z, k);
  c.lookX = lerp(c.lookX, g.lookX, k);
  c.lookY = lerp(c.lookY, g.lookY, k);

  const t = V.clock ? V.clock.elapsedTime : 0;
  const orbit = Math.sin(t * 0.34) * 0.055;
  const bob = Math.sin(t * 0.27) * 0.02;
  V.camera.position.set(c.x + orbit, c.y + bob, c.z);
  V.camera.lookAt(c.lookX, c.lookY, 0);

  if (V.shake > 0) {
    V.shake = Math.max(0, V.shake - dt * 2.6);
    V.camera.position.x += Math.sin(t * 61) * 0.05 * V.shake;
    V.camera.position.y += Math.sin(t * 47) * 0.04 * V.shake;
  }
}

/* ── the object on the pedestal ──────────────────────────────────────── */
function dispose(obj) {
  if (!obj) return;
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const list = Array.isArray(o.material) ? o.material : [o.material];
      list.forEach((m) => { if (m.map && m.map.dispose) m.map.dispose(); m.dispose(); });
    }
  });
}

function clearModel() {
  if (!V.model) return;
  if (V.subject) V.subject.remove(V.model.group);
  dispose(V.model.group);
  V.model = null;
  V.action = null;
}

function buildSubject() {
  const g = new THREE.Group();
  g.position.set(-0.16, 0.34, 0.06);
  V.scene.add(g);
  V.subject = g;
  return g;
}

function tameEnv(root, k) {
  /* the studio HDRI is bright: keep it for reflections, not for blasting light.
     Also make the object a real solid thing: it casts and catches shadows. */
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    if (!o.material) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    list.forEach((m) => {
      if (!('envMapIntensity' in m)) return;
      m.envMapIntensity = k == null ? 0.4 : k;
      /* flat, matte surfaces should never turn into a mirror at a shallow angle */
      if (!o.isSkinnedMesh && m.roughness > 0.85) m.envMapIntensity = Math.min(m.envMapIntensity, 0.1);
    });
  });
}

function dimWorld() {
  tameEnv(V.scene, 0.5);
}

function objectContext() {
  return {
    collect: () => {},
    puff: (p, color, n) => dust(p, color, n),
    ring: (p, color, size) => ringPulse(p, color, size)
  };
}

/* ── particles ───────────────────────────────────────────────────────── */
const CONF_GEO = new THREE.BoxGeometry(0.075, 0.075, 0.016);
const CONF_MATS = ['#ff7a4d', '#ffce4d', '#2f9fe6', '#2ecf8b', '#ff6fa8', '#a88bff'].map(
  (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.1, emissive: new THREE.Color(c), emissiveIntensity: 0.18 })
);

function worldPoint(local) {
  const v = new THREE.Vector3(local[0] || 0, local[1] || 0, local[2] || 0);
  if (V.model) V.model.group.localToWorld(v);
  else v.add(V.subject ? V.subject.position : new THREE.Vector3());
  return v;
}

function confetti(at, count) {
  const origin = worldPoint(at || [0, 0.8, 0]);
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(CONF_GEO, CONF_MATS[i % CONF_MATS.length]);
    m.position.copy(origin);
    m.castShadow = false;
    V.scene.add(m);
    V.particles.push({
      m,
      vel: new THREE.Vector3(rnd(-2.6, 2.6), rnd(2.4, 5.6), rnd(-2.2, 2.2)),
      spin: new THREE.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)),
      life: 0,
      ttl: rnd(1.5, 2.5),
      grav: 6.4,
      confetti: true
    });
  }
  while (V.particles.length > 220) {
    const p = V.particles.shift();
    V.scene.remove(p.m);
    if (p.own) p.m.material.dispose();
  }
}

function dust(at, color, count) {
  const origin = worldPoint(at);
  for (let i = 0; i < (count || 8); i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: V.starTex, color: color || '#fff3d0', transparent: true, depthWrite: false, opacity: 0.9 }));
    s.position.copy(origin);
    s.scale.setScalar(rnd(0.06, 0.14));
    V.scene.add(s);
    V.sparkles.push({ s, vel: new THREE.Vector3(rnd(-1.2, 1.2), rnd(0.4, 2.2), rnd(-1.2, 1.2)), life: 0, ttl: rnd(0.5, 0.95) });
  }
}

function sparkleBurst(at, color, count) {
  const origin = worldPoint(at);
  for (let i = 0; i < (count || 16); i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: V.starTex, color: color || '#ffe9a8', transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 1
    }));
    s.position.copy(origin);
    s.scale.setScalar(rnd(0.1, 0.2));
    V.scene.add(s);
    const a = Math.random() * PI * 2;
    const d = rnd(0.8, 2.4);
    V.sparkles.push({
      s,
      vel: new THREE.Vector3(Math.cos(a) * d, rnd(0.8, 2.6), Math.sin(a) * d),
      life: 0, ttl: rnd(0.7, 1.2)
    });
  }
}

function ringPulse(at, color, size) {
  const origin = worldPoint(at);
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.52, 48),
    new THREE.MeshBasicMaterial({ color: color || '#fff1c4', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
  );
  m.rotation.x = -PI / 2;
  m.position.set(origin.x, origin.y + 0.012, origin.z);
  m.scale.setScalar(size ? size / 0.5 : 1);
  V.scene.add(m);
  V.particles.push({ m, vel: new THREE.Vector3(), spin: new THREE.Vector3(), life: 0, ttl: 0.85, grav: 0, ring: true, base: m.scale.x, own: true });
}

function stepParticles(dt) {
  for (let i = V.particles.length - 1; i >= 0; i--) {
    const p = V.particles[i];
    p.life += dt;
    const k = clamp01(p.life / p.ttl);
    if (k >= 1) {
      V.scene.remove(p.m);
      /* confetti shares one material between many pieces — never dispose it */
      if (p.own) {
        p.m.geometry.dispose();
        p.m.material.dispose();
      }
      V.particles.splice(i, 1);
      continue;
    }
    if (p.ring) {
      p.m.scale.setScalar(p.base * (1 + k * 5.2));
      p.m.material.opacity = 0.85 * (1 - k);
      continue;
    }
    p.vel.y -= p.grav * dt;
    p.m.position.addScaledVector(p.vel, dt);
    p.m.rotation.x += p.spin.x * dt;
    p.m.rotation.y += p.spin.y * dt;
    p.m.rotation.z += p.spin.z * dt;
    if (p.m.position.y < 0.02) {
      p.m.position.y = 0.02;
      p.vel.set(p.vel.x * 0.55, Math.abs(p.vel.y) * 0.28, p.vel.z * 0.55);
      p.vel.y = Math.abs(p.vel.y) * 0.32;
      p.spin.multiplyScalar(0.6);
    }
    if (k > 0.72) p.m.scale.setScalar(1 - (k - 0.72) / 0.28);
  }

  for (let i = V.sparkles.length - 1; i >= 0; i--) {
    const s = V.sparkles[i];
    s.life += dt;
    const k = clamp01(s.life / s.ttl);
    if (k >= 1) {
      V.scene.remove(s.s);
      s.s.material.dispose();
      V.sparkles.splice(i, 1);
      continue;
    }
    s.vel.y -= 1.6 * dt;
    s.s.position.addScaledVector(s.vel, dt);
    s.s.material.opacity = 1 - k;
    s.s.scale.setScalar(s.s.scale.x * (1 + dt * 0.6));
  }
}

/* ── the player's hero ──────────────────────────────────────────────── */
const gltfLoader = new GLTFLoader();

function loadHero(key) {
  if (V.heroCache && V.heroCache[key]) return Promise.resolve(V.heroCache[key]);
  V.heroCache = V.heroCache || {};
  if (V.loading[key]) return V.loading[key];
  V.loading[key] = new Promise((resolve) => {
    gltfLoader.load(
      HERO_URL(key),
      (gltf) => { V.heroCache[key] = gltf; resolve(gltf); },
      undefined,
      () => resolve(null)
    );
  });
  return V.loading[key];
}

function heroAnchor() {
  if (V.heroAnchorNode) return V.heroAnchorNode;
  const g = new THREE.Group();
  g.position.set(1.62, 0.03, -0.16);
  g.rotation.y = -0.55;
  V.scene.add(g);
  V.heroAnchorNode = g;
  return g;
}

function playClip(name, opts) {
  if (!V.mixer) return;
  const clip = V.actions[name];
  if (!clip) return;
  const once = opts && opts.once;
  if (V.current === clip && !once) return;
  clip.reset();
  clip.enabled = true;
  clip.setEffectiveTimeScale(1);
  clip.setEffectiveWeight(1);
  if (once) {
    clip.setLoop(THREE.LoopOnce, 1);
    clip.clampWhenFinished = true;
  } else {
    clip.setLoop(THREE.LoopRepeat, Infinity);
    clip.clampWhenFinished = false;
  }
  if (V.current && V.current !== clip) {
    clip.crossFadeFrom(V.current, 0.24, false);
  }
  clip.play();
  V.current = clip;
}

function fallbackHero() {
  /* if a GLB is missing the stage still gets a character */
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.62, 6, 16), mat('#3f8fd8', { roughness: 0.6 }));
  body.position.y = 0.72;
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 22, 16), mat('#f6d3b0', { roughness: 0.75 }));
  head.position.y = 1.32;
  head.castShadow = true;
  g.add(head);
  return { scene: g, animations: [] };
}

async function setHero(key) {
  const want = HERO_FILES[key] || 'pirate';
  if (V.heroKey === want && V.heroRoot) return;
  const token = ++V.heroToken;
  if (!V.ready) { V.heroKey = want; return; }
  const gltf = (await loadHero(want)) || fallbackHero();
  if (token !== V.heroToken) return;

  if (V.heroRoot) {
    V.scene.remove(V.heroRoot);
    V.heroRoot = null;
    V.mixer = null;
    V.actions = {};
    V.current = null;
  }

  const root = gltf.scene;
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      if (o.material) {
        o.material = o.material.clone();
        o.material.roughness = 0.62;
        o.material.metalness = 0.04;
        if ('envMapIntensity' in o.material) o.material.envMapIntensity = 0.5;
      }
    }
  });

  /* a skinned mesh's bounding box ignores the bones that actually place it,
     so measure the geometry in world units instead and normalise from that */
  root.scale.setScalar(1);
  root.position.set(0, 0, 0);
  root.updateMatrixWorld(true);
  const ws = new THREE.Vector3();
  let top = 0, bottom = 0;
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox;
    o.getWorldScale(ws);
    top = Math.max(top, b.max.y * ws.y);
    bottom = Math.min(bottom, b.min.y * ws.y);
  });
  const rawH = Math.max(0.05, top - bottom);
  const scale = 1.46 / rawH;
  root.scale.setScalar(scale);
  root.position.y = -bottom * scale;
  V.heroBaseY = root.position.y;

  const anchor = heroAnchor();
  anchor.add(root);
  V.heroRoot = root;
  V.heroKey = want;

  if (gltf.animations && gltf.animations.length) {
    V.mixer = new THREE.AnimationMixer(root);
    V.actions = {};
    gltf.animations.forEach((clip) => { V.actions[clip.name] = V.mixer.clipAction(clip); });
    V.mixer.addEventListener('finished', () => {
      if (V.current && V.current.getClip().name !== 'idle') playClip('idle');
    });
    playClip('idle');
  }

  /* a little arrival: pop in and wave hello */
  root.scale.setScalar(scale * 0.001);
  const t0 = performance.now();
  const wantScale = scale;
  const grow = () => {
    const k = clamp01((performance.now() - t0) / (1000 * 0.62));
    root.scale.setScalar(wantScale * Math.max(0.001, easeBack(k)));
    if (k < 1) requestAnimationFrame(grow);
    else { root.scale.setScalar(wantScale); playClip('wave', { once: true }); }
  };
  grow();
  sparkleBurst([0, 0, 0], '#ffe9a8', 8);
}

/* ── scene bootstrap ─────────────────────────────────────────────────── */
function buildScene() {
  buildSky();
  buildGround();
  buildPedestal();
  buildScenery();
  buildLights();
  buildSubject();
  V.starTex = starTexture();
  dimWorld();

  V.scene.fog = new THREE.Fog('#e4f1e6', 72, 240);
  V.camera = new THREE.PerspectiveCamera(33, 1.7, 0.1, 400);
  V.camera.position.set(0.3, 1.75, 4.7);
  V.cam.goal = cameraGoal(null);
}

function render() {
  requestAnimationFrame(render);
  if (!V.renderer || !V.ready) return;
  const dt = Math.min(0.05, V.clock.getDelta());
  const t = V.clock.elapsedTime;

  const m = V.model;
  if (m) {
    const ent = clamp01((t - V.enter) / 0.52);
    const base = (m.group.userData && m.group.userData.baseScale) || 1;
    const pop = easeBack(ent);
    m.group.scale.setScalar(base * Math.max(0.001, pop));
    if (m.idle) m.idle(t, dt);
    if (V.action) {
      const p = clamp01((t - V.action.t0) / V.action.dur);
      const fn = m.acts && m.acts[V.action.name];
      if (fn) fn(p, t);
      if (p >= 1) {
        V.action = null;
        if (m.reset) m.reset();
      }
    }
    if (V.shake > 0.02 && !V.action) {
      m.group.rotation.z = Math.sin(t * 42) * 0.045 * V.shake;
    } else if (!V.action) {
      m.group.rotation.z = 0;
    }
  }

  if (V.mixer) V.mixer.update(dt);
  if (V.heroRoot) {
    const breathe = (V.heroBaseY || 0) + Math.sin(t * 1.7) * 0.006;
    V.heroRoot.position.y += (breathe - V.heroRoot.position.y) * 0.12;
  }
  if (V.halo) {
    V.halo.material.opacity = 0.34 + Math.sin(t * 1.9) * 0.16;
    V.halo.rotation.z = t * 0.22;
  }
  if (V.warm) V.warm.intensity = 0.5 + Math.sin(t * 1.3) * 0.06;

  stepParticles(dt);
  applyCamera(dt);
  V.renderer.render(V.scene, V.camera);
}

function resize() {
  if (!V.renderer || !V.canvas) return;
  const host = V.canvas.parentElement || V.canvas;
  const w = Math.max(1, host.clientWidth);
  const h = Math.max(1, host.clientHeight);
  V.renderer.setSize(w, h, false);
  V.camera.aspect = w / h;
  V.camera.updateProjectionMatrix();
  if (V.heroAnchorNode) V.heroAnchorNode.position.x = V.camera.aspect < 1.15 ? 1.15 : 1.62;
  V.cam.goal = cameraGoal(V.focus);
}

/* ── api ─────────────────────────────────────────────────────────────── */
function mount(canvas) {
  if (V.ready) return true;
  if (!canvas) return false;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return false; }
  renderer.setPixelRatio(Math.min(1.85, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.62;
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

  V.renderer = renderer;
  V.scene = new THREE.Scene();
  V.canvas = canvas;
  V.clock = new THREE.Clock();
  buildScene();
  setEnvironment();
  V.ready = true;
  resize();
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas.parentElement || canvas);
  }
  V.clock.start();
  render();
  if (V.pendingHero != null) setHero(V.pendingHero);
  return true;
}

function show(section, item) {
  if (!V.ready || !item) return;
  const key = String(item.en || '').trim().toLowerCase();
  const token = ++V.token;
  clearModel();
  V.section = section;

  const ctx = objectContext();
  let model = null;
  try {
    if (section === 'fruits') model = buildFruit(key, ctx);
    else if (section === 'animals') model = buildAnimal(key, ctx);
    else if (section === 'colours') model = buildHero(key, ctx);
    else if (section === 'body') model = buildBody(key, ctx);
    else model = buildWord(key, ctx);
  } catch (e) { model = null; }
  if (token !== V.token) return;
  if (!model) return;

  V.model = model;
  model.group.position.set(0, 0, 0);
  model.group.scale.setScalar(1);

  /* measure it while it is still detached, so world space is its own space */
  let box = null;
  try { box = new THREE.Box3().setFromObject(model.group); } catch (e) { box = null; }
  if (!V.subject) buildSubject();
  V.subject.add(model.group);
  if (box) {
    const size = box.getSize(new THREE.Vector3());
    V.fitDist = clamp(Math.max(size.y * 1.95, size.x * 1.2) + 0.9, 5.35, 8.6);
    /* sit it exactly on the stand instead of hovering a few centimetres up */
    V.subject.position.y = V.pedestalTop - box.min.y + 0.004;
  }
  V.enter = V.clock.elapsedTime;
  V.focus = model.focus || null;
  tameEnv(model.group);
  V.cam.goal = cameraGoal(V.focus);
  V.shake = 0;

  ringPulse([0, 0.02, 0], '#ffe6b0', 1.1);
  dust([0, 0.06, 0], '#fff6e0', 10);
}

function act(item) {
  if (!V.ready || !V.model) return;
  const key = String(item && item.en ? item.en : '').trim().toLowerCase();
  const want = V.section === 'fruits' ? 'cut' : (ACTION[key] || 'pop');
  const acts = V.model.acts || {};
  const use = acts[want] ? want : (acts.pop ? 'pop' : null);

  if (use) {
    V.action = {
      name: use,
      t0: V.clock.elapsedTime,
      dur: (V.model.durations && V.model.durations[use]) || 1.35
    };
  }
  confetti([0, 0.75, 0], 34);
  sparkleBurst([0, 0.85, 0], '#ffe9a8', 20);
  ringPulse([0, 0.02, 0], '#ffe6b0', 1.3);
  if (V.heroRoot) {
    playClip(V.actions.dance && Math.random() < 0.34 ? 'dance' : 'cheer', { once: true });
  }
}

function wrong() {
  if (!V.ready) return;
  V.shake = 1;
  if (V.heroRoot) {
    const root = V.heroRoot;
    const t0 = performance.now();
    const shake = () => {
      const k = (performance.now() - t0) / 520;
      if (k >= 1) { root.rotation.z = 0; return; }
      root.rotation.z = Math.sin(k * PI * 8) * 0.12 * (1 - k);
      requestAnimationFrame(shake);
    };
    shake();
  }
}

function clear() {
  if (!V.model) return;
  clearModel();
}

function setHeroFor(index) {
  if (!V.ready) { V.pendingHero = index; return; }
  setHero(index);
  V.cam.goal = cameraGoal(V.focus);
}

function debug() {
  return {
    ready: V.ready,
    section: V.section,
    model: !!V.model,
    hero: V.heroKey,
    particles: V.particles.length,
    cam: V.camera ? [V.camera.position.x.toFixed(2), V.camera.position.y.toFixed(2), V.camera.position.z.toFixed(2)] : null
  };
}

const api = {
  mount, show, act, clear, resize, debug, wrong,
  setHero: setHeroFor,
  get ready() { return V.ready; },
  _v: V
};
window.SAY3D = api;
export default api;
