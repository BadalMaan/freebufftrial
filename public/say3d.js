import * as THREE from '/vendor/three.module.js';
import { PI, clamp01, lerp, rnd, M, mesh, grp, TOR } from './say3d-kit.js';
import { buildFruit, buildAnimal, buildHero, buildBody, buildWord } from './say3d-models.js';

const THEME = {
  fruits:  { ground: 0xc99a63, ring: 0xffc45c },
  animals: { ground: 0x74cb8d, ring: 0x2fbb84 },
  body:    { ground: 0xf6d9e3, ring: 0xef6f96 },
  colours: { ground: 0xc7c0ff, ring: 0x7b61ff },
  words:   { ground: 0xbfe2f7, ring: 0x2f8fd8 }
};

const ACTION = {
  lion: 'roar', tiger: 'pounce', elephant: 'stomp', horse: 'gallop', cow: 'moo', dog: 'bark', cat: 'pounce',
  monkey: 'swing', peacock: 'dance', hen: 'flap', goat: 'hop', rabbit: 'hop', snake: 'slither', frog: 'jump',
  fish: 'swim', parrot: 'flap', camel: 'walk', duck: 'swim',
  red: 'dash', blue: 'swim', green: 'flex', yellow: 'dash', orange: 'spin', purple: 'spin', pink: 'dance',
  black: 'smoke', white: 'float', brown: 'stomp',
  eye: 'blink', ear: 'listen', nose: 'sniff', mouth: 'open', teeth: 'brush', tongue: 'wiggle', hair: 'swish',
  head: 'nod', hand: 'wave', finger: 'point', foot: 'stomp', knee: 'bend', elbow: 'bend', shoulder: 'shrug',
  table: 'pop', ball: 'bounce', book: 'pop', water: 'pop', door: 'pop', tree: 'sway', flower: 'sway', kite: 'fly',
  milk: 'pop', sun: 'spin', car: 'drive', shoe: 'pop'
};

const V = {
  renderer: null, scene: null, camera: null, clock: null, canvas: null, ready: false,
  model: null, action: null, section: '', stage: null, belt: null, basket: null,
  focus: { y: 1.4, z: 4.4, look: .9 }, enter: 0, shake: 0, particles: [], ro: null
};

/* ---------------- particles ---------------- */
function spawn(o) {
  const geo = o.ring ? new THREE.TorusGeometry(1, .05, 6, 26) : new THREE.SphereGeometry(1, 8, 6);
  const mat = new THREE.MeshBasicMaterial({ color: o.color, transparent: true, opacity: 1, depthWrite: false });
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(o.pos);
  if (o.ring) { m.rotation.x = -PI / 2; m.scale.setScalar(o.size); }
  else m.scale.setScalar(o.size);
  V.scene.add(m);
  V.particles.push({
    m, vel: o.vel || new THREE.Vector3(), life: 0, ttl: o.ttl || .8,
    grav: o.grav == null ? 3.2 : o.grav, grow: o.grow || 0, base: o.size, ring: !!o.ring
  });
}
function updateParticles(dt) {
  for (let i = V.particles.length - 1; i >= 0; i--) {
    const p = V.particles[i];
    p.life += dt;
    const k = p.life / p.ttl;
    if (k >= 1) {
      V.scene.remove(p.m);
      p.m.geometry.dispose();
      p.m.material.dispose();
      V.particles.splice(i, 1);
      continue;
    }
    p.vel.y -= p.grav * dt;
    p.m.position.addScaledVector(p.vel, dt);
    p.m.material.opacity = 1 - k;
    p.m.scale.setScalar(p.base * (1 + p.grow * k));
  }
  while (V.particles.length > 220) {
    const p = V.particles.shift();
    V.scene.remove(p.m);
    p.m.geometry.dispose();
    p.m.material.dispose();
  }
}
function puff(local, color, count = 8, opts = {}) {
  if (!V.model || !V.model.group) return;
  const base = new THREE.Vector3(local[0] || 0, local[1] || 0, local[2] || 0);
  V.model.group.localToWorld(base);
  for (let i = 0; i < count; i++) {
    spawn({
      pos: base.clone(),
      vel: new THREE.Vector3(rnd(-1, 1), rnd(.2, 1.4), rnd(-1, 1)).multiplyScalar((opts.speed || 1.5) * rnd(.5, 1.1)),
      color, size: (opts.size || .07) * rnd(.7, 1.3), ttl: (opts.ttl || .7) * rnd(.8, 1.2),
      grav: opts.grav == null ? 3.2 : opts.grav
    });
  }
}
function ringFx(local, color, size = .3, ttl = .7) {
  if (!V.model) return;
  const base = new THREE.Vector3(local[0] || 0, local[1] || 0, local[2] || 0);
  V.model.group.localToWorld(base);
  spawn({ pos: base, color, size, ttl, ring: true, grav: 0, grow: 4.5 });
}

/* ---------------- stage ---------------- */
function disposeGroup(obj) {
  if (!obj) return;
  obj.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(m => { if (m.map && m.map.dispose) m.map.dispose(); m.dispose(); });
    }
  });
}
function beltTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#40699e'; x.fillRect(0, 0, 128, 64);
  x.fillStyle = '#5286c4';
  for (let i = 0; i < 3; i++) x.fillRect(i * 42 + 4, 0, 22, 64);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}
function makeBasket() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(.44, .3, .44, 22, 1, true), M(0xbb8450, { side: THREE.DoubleSide, roughness: .9 }), 0, .22, 0));
  const rim = mesh(TOR(.44, .04, 8, 30), M(0x8d5f31), 0, .44, 0);
  rim.rotation.x = -PI / 2;
  g.add(rim);
  g.add(mesh(new THREE.CylinderGeometry(.3, .32, .06, 22), M(0x8d5f31), 0, .03, 0));
  g.userData.items = grp(g, 0, .28, 0);
  g.userData.bump = 0;
  return g;
}
function buildStage(section) {
  if (V.stage) { V.scene.remove(V.stage); disposeGroup(V.stage); V.stage = null; }
  V.basket = null; V.belt = null;
  const T = THEME[section] || THEME.animals;
  const g = new THREE.Group();
  const disc = mesh(new THREE.CylinderGeometry(2.65, 2.8, .18, 64), M(T.ground, { roughness: .92 }), 0, -.09, 0);
  disc.castShadow = false;
  g.add(disc);
  const ring = mesh(TOR(2.02, .05, 8, 80), M(T.ring, { emissive: T.ring, emissiveIntensity: .5, roughness: .35, metalness: .4 }), 0, .02, 0);
  ring.rotation.x = -PI / 2;
  g.add(ring);
  const glow = mesh(new THREE.CircleGeometry(1.55, 48), M(0xffffff, { transparent: true, opacity: .3, roughness: 1 }), 0, .012, 0);
  glow.rotation.x = -PI / 2;
  glow.castShadow = false;
  g.add(glow);
  if (section === 'fruits') {
    V.belt = beltTexture();
    g.add(mesh(new THREE.BoxGeometry(1.35, .12, 2.3), new THREE.MeshStandardMaterial({ map: V.belt, roughness: .85 }), 0, .06, -.25));
    const rail = mesh(new THREE.BoxGeometry(.09, .16, 2.3), M(0x2f547f), -.68, .07, -.25);
    g.add(rail);
    const rail2 = mesh(new THREE.BoxGeometry(.09, .16, 2.3), M(0x2f547f), .68, .07, -.25);
    g.add(rail2);
    V.basket = makeBasket();
    V.basket.position.set(.92, .12, -.02);
    V.basket.scale.setScalar(.85);
    g.add(V.basket);
  }
  if (section === 'animals') {
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * PI * 2 + .4;
      const bush = mesh(new THREE.SphereGeometry(rnd(.12, .2), 10, 8), M(i % 2 ? 0x63bb7d : 0x4fa86b, { roughness: .95 }), Math.cos(a) * rnd(1.7, 2.3), rnd(.02, .08), Math.sin(a) * rnd(1.7, 2.3));
      bush.scale.y = .8;
      g.add(bush);
    }
  }
  V.stage = g;
  V.scene.add(g);
  V.theme = section;
}

/* ---------------- scene ---------------- */
function initScene(canvas) {
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return false; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 60);
  camera.position.set(0, 1.4, 4.4);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x93aecb, 1.2));
  const key = new THREE.DirectionalLight(0xfff4e6, 2.4);
  key.position.set(2.4, 4.4, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const cam = key.shadow.camera;
  cam.left = -3.4; cam.right = 3.4; cam.top = 3.4; cam.bottom = -3.4; cam.near = .5; cam.far = 14;
  key.shadow.bias = -0.0009;
  key.shadow.normalBias = .02;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xd6e8ff, .85);
  fill.position.set(-3.2, 2.2, -1.4);
  scene.add(fill);
  const rim = new THREE.PointLight(0xffffff, 16, 11, 2);
  rim.position.set(-1.4, 2.8, -2.2);
  scene.add(rim);
  V.renderer = renderer; V.scene = scene; V.camera = camera;
  V.key = key; V.fill = fill; V.rim = rim; V.canvas = canvas;
  V.clock = new THREE.Clock();
  return true;
}
function resize() {
  if (!V.renderer || !V.canvas) return;
  const el = V.canvas.parentElement || V.canvas;
  const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight);
  V.renderer.setSize(w, h, false);
  V.camera.aspect = w / h;
  V.camera.updateProjectionMatrix();
}
function loop() {
  requestAnimationFrame(loop);
  if (!V.renderer) return;
  const dt = Math.min(.05, V.clock.getDelta());
  const t = V.clock.elapsedTime;
  if (V.belt) V.belt.offset.x = (V.belt.offset.x - dt * .35) % 1;
  if (V.basket && V.basket.userData.bump > 0) {
    V.basket.userData.bump = Math.max(0, V.basket.userData.bump - dt * 2.2);
    V.basket.scale.setScalar(1 + V.basket.userData.bump * .16);
  }
  const m = V.model;
  if (m) {
    const ent = clamp01((t - V.enter) / .55);
    const base = (m.group.userData && m.group.userData.baseScale) || 1;
    m.group.scale.setScalar(base * Math.max(.001, ent) * (1 + Math.max(0, Math.sin(ent * PI)) * .06));
    if (m.idle) m.idle(t, dt);
    if (V.action) {
      const p = clamp01((t - V.action.t0) / V.action.dur);
      const fn = m.acts && m.acts[V.action.name];
      if (fn) fn(p, t);
      if (p >= 1) { V.action = null; if (m.reset) m.reset(); }
    }
    if (V.shake > 0) {
      V.shake = Math.max(0, V.shake - dt * 2.4);
      m.group.rotation.z = Math.sin(t * 46) * .07 * V.shake;
      m.group.position.x = Math.sin(t * 39) * .05 * V.shake;
    } else {
      m.group.rotation.z = 0;
      m.group.position.x = 0;
    }
  }
  updateParticles(dt);
  V.camera.position.z = lerp(V.camera.position.z, V.focus.z, .08);
  V.camera.position.y = lerp(V.camera.position.y, V.focus.y, .08);
  V.camera.position.x = Math.sin(t * .33) * .16;
  V.camera.lookAt(0, V.focus.look, 0);
  V.key.position.x = 2.4 + Math.sin(t * .22) * .25;
  V.renderer.render(V.scene, V.camera);
}

/* ---------------- api ---------------- */
function mount(canvas) {
  if (V.ready) return true;
  if (!canvas) return false;
  if (!initScene(canvas)) return false;
  resize();
  if (window.ResizeObserver && canvas.parentElement) {
    V.ro = new ResizeObserver(() => resize());
    V.ro.observe(canvas.parentElement);
  }
  V.ready = true;
  V.clock.start();
  loop();
  return true;
}
function collect(key) {
  if (!V.basket) return;
  let mini = null;
  try {
    mini = buildFruit(key, { collect() {}, puff() {}, ring() {} });
  } catch (e) { mini = null; }
  if (!mini) return;
  mini.group.scale.setScalar(.26);
  mini.group.position.set(rnd(-.16, .16), rnd(0, .2), rnd(-.16, .16));
  mini.group.rotation.y = rnd(0, PI * 2);
  V.basket.userData.items.add(mini.group);
  const items = V.basket.userData.items;
  if (items.children.length > 6) {
    const first = items.children[0];
    items.remove(first);
    disposeGroup(first);
  }
  V.basket.userData.bump = 1;
}
function show(section, item) {
  if (!V.ready || !item) return;
  const key = String(item.en || '').trim().toLowerCase();
  if (V.section !== section) { buildStage(section); V.section = section; }
  if (V.model) { V.scene.remove(V.model.group); disposeGroup(V.model.group); V.model = null; }
  V.action = null;
  V.shake = 0;
  const ctx = {
    section,
    collect: () => collect(key),
    puff: (p, color, n, opts) => puff(p, color, n, opts),
    ring: (p, color, size, ttl) => ringFx(p, color, size, ttl)
  };
  let model = null;
  if (section === 'fruits') model = buildFruit(key, ctx);
  else if (section === 'animals') model = buildAnimal(key, ctx);
  else if (section === 'colours') model = buildHero(key, ctx);
  else if (section === 'body') model = buildBody(key, ctx);
  else model = buildWord(key, ctx);
  if (!model) return;
  V.model = model;
  V.scene.add(model.group);
  model.group.position.set(0, 0, 0);
  model.group.scale.setScalar(.001);
  V.enter = V.clock.elapsedTime;
  V.focus = Object.assign({ y: 1.4, z: 4.4, look: .9 }, model.focus || {});
}
function act(item) {
  if (!V.ready || !V.model) return;
  const key = String(item.en || '').trim().toLowerCase();
  const name = V.section === 'fruits' ? 'cut' : (ACTION[key] || 'pop');
  const acts = V.model.acts || {};
  const use = acts[name] ? name : (acts.pop ? 'pop' : null);
  if (!use) return;
  V.action = {
    name: use,
    t0: V.clock.elapsedTime,
    dur: (V.model.durations && V.model.durations[use]) || 1.3
  };
}
function clear() {
  if (V.model) { V.scene.remove(V.model.group); disposeGroup(V.model.group); V.model = null; }
  V.action = null;
  V.shake = 0;
}
function debug() {
  return {
    ready: V.ready,
    section: V.section,
    hasModel: !!V.model,
    children: V.scene ? V.scene.children.length : 0,
    action: V.action ? V.action.name : null,
    canvas: V.canvas ? [V.canvas.width, V.canvas.height] : null
  };
}

const api = { mount, show, act, clear, resize, debug, wrong: () => { V.shake = 1; } };
Object.defineProperty(api, 'ready', { get: () => V.ready });
window.SAY3D = api;
export default api;
