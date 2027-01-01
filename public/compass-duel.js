/* COMPASS DUEL: players sit around a round table, evenly spaced.
   Spin the compass in the middle; it stops on one random player, the shooter.
   The shooter picks anyone and fires: a hit takes 50%, so two hits knock a player out.
   Each round up to 3 other players secretly hold a power that nobody knows about
   until the bullet arrives: Shield blocks it, Bounce Back sends it to the shooter,
   Turn Away sends it to someone else, Dodge jumps out of the way, Ghost lets it pass
   through to whoever sits behind, Heal turns it into a heart, Split breaks it in two
   for two other players, and Bomb blows it up on both neighbours. Powers work on their own. Last one sitting wins. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createHeroRig, setHeroMode, updateHeroRig } from './maze-heroes.js';

const $ = (id) => document.getElementById(id);
const V3 = THREE.Vector3;
const TAU = Math.PI * 2;
const COLORS = ['#3b82f6', '#f97316', '#ec4899', '#10b981', '#a855f7', '#eab308', '#06b6d4', '#ef4444'];
const HERO_KEYS = ['pirate', 'astronaut', 'robot', 'princess', 'zombie', 'pirate', 'astronaut', 'princess'];
const POWERS = {
  shield: { icon: '🛡️', col: '#38bdf8' },
  reflect: { icon: '🔁', col: '#facc15' },
  redirect: { icon: '↪️', col: '#c084fc' },
  dodge: { icon: '💨', col: '#e2e8f0' },
  ghost: { icon: '👻', col: '#bae6fd' },
  heal: { icon: '💚', col: '#4ade80' },
  split: { icon: '✨', col: '#f472b6' },
  bomb: { icon: '💣', col: '#fb923c' },
};
const SEAT_Y = 0.2, TABLE_TOP = 0.92, CHEST = 1.08;
const rnd = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; };
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const lerpAngle = (a, b, t) => { let d = ((b - a) % TAU + TAU * 1.5) % TAU - TAU / 2; return a + d * t; };

/* ── sound (synthesised) ─────────────────────────────── */
let AC = null;
function tone(f0, f1, dur, type = 'sine', vol = 0.1, delay = 0) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + 0.05);
  } catch (e) { /* no audio */ }
}
function noise(dur, vol = 0.2, freq = 1200) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const n = Math.floor(AC.sampleRate * dur), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f).connect(g).connect(AC.destination); s.start();
  } catch (e) { /* no audio */ }
}
const sfx = {
  tap: () => tone(700, 500, 0.08, 'triangle', 0.08),
  tick: () => tone(1500, 1300, 0.03, 'square', 0.025),
  stop: () => { tone(520, 780, 0.18, 'triangle', 0.1); tone(780, 1170, 0.25, 'sine', 0.07, 0.1); },
  shoot: () => { noise(0.22, 0.35, 2400); tone(900, 180, 0.22, 'sawtooth', 0.06); },
  hit: () => { noise(0.35, 0.45, 700); tone(180, 60, 0.35, 'square', 0.08); },
  shield: () => { tone(1300, 1900, 0.35, 'sine', 0.09); tone(2600, 3200, 0.25, 'sine', 0.04, 0.05); noise(0.15, 0.15, 5000); },
  reflect: () => { tone(600, 1600, 0.25, 'triangle', 0.1); tone(1600, 600, 0.3, 'triangle', 0.07, 0.2); },
  redirect: () => { tone(300, 1200, 0.45, 'sine', 0.09); tone(450, 1800, 0.4, 'sine', 0.05, 0.08); },
  out: () => [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.98, 0.25, 'triangle', 0.09, i * 0.12)),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f * 1.01, 0.3, 'triangle', 0.1, i * 0.1)),
  whoosh: () => { noise(0.35, 0.3, 900); tone(500, 200, 0.3, 'sine', 0.05); },
  ghost: () => { tone(700, 350, 0.6, 'sine', 0.07); tone(1050, 520, 0.6, 'sine', 0.04, 0.05); },
  heal: () => [660, 880, 1100, 1320].forEach((f, i) => tone(f, f * 1.02, 0.2, 'sine', 0.08, i * 0.07)),
  split: () => { tone(1200, 2400, 0.2, 'triangle', 0.08); tone(1200, 600, 0.2, 'triangle', 0.08, 0.06); },
  boom: () => { noise(0.9, 0.7, 500); tone(120, 40, 0.8, 'sawtooth', 0.12); },
  reveal: () => [880, 1175, 1568].forEach((f, i) => tone(f, f, 0.18, 'sine', 0.06, i * 0.08)),
};

/* ── setup screen ────────────────────────────────────── */
const KEY = 'gp-compass-setup';
const setup = Object.assign({ n: 4, names: [] }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
if (!(setup.n >= 3 && setup.n <= 8)) setup.n = 4;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(setup)); } catch (e) { /* fine */ } };
function renderSetup() {
  const c = $('count'); c.innerHTML = '';
  for (let n = 3; n <= 8; n++) {
    const b = document.createElement('button'); b.textContent = n; b.className = n === setup.n ? 'on' : ''; b.dataset.n = n;
    b.onclick = () => { sfx.tap(); setup.n = n; save(); renderSetup(); };
    c.appendChild(b);
  }
  const box = $('names'); box.innerHTML = '';
  for (let i = 0; i < setup.n; i++) {
    const r = document.createElement('label'); r.className = 'nm'; r.style.setProperty('--c', COLORS[i]);
    r.innerHTML = `<i>${i + 1}</i><input maxlength="12">`;
    const inp = r.querySelector('input'); inp.placeholder = 'Player ' + (i + 1); inp.value = setup.names[i] || '';
    inp.oninput = () => { setup.names[i] = inp.value; save(); };
    box.appendChild(r);
  }
}

/* ── renderer & scene ────────────────────────────────── */
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 500);
const ENV = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const HORIZON = new THREE.Color('#dff2ff');
scene.fog = new THREE.Fog(HORIZON, 30, 90);

// sky dome
scene.add(new THREE.Mesh(new THREE.SphereGeometry(240, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color('#5fb6f5') }, hor: { value: HORIZON } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float h = max(vP.y, 0.); gl_FragColor = vec4(mix(hor, top, pow(h, .55)), 1.); }',
})));

scene.add(new THREE.HemisphereLight('#ffffff', '#8fc46a', 1.15));
const sun = new THREE.DirectionalLight('#fff6e6', 2.4);
sun.position.set(7, 14, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
scene.add(sun);

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0 }, o));

// grass
const grassTex = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#7cc95a'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { x.fillStyle = `hsla(${95 + Math.random() * 25},${45 + Math.random() * 20}%,${38 + Math.random() * 22}%,.55)`; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 3 + Math.random() * 3); }
}, 60);
const ground = new THREE.Mesh(new THREE.CircleGeometry(120, 64), std('#ffffff', { map: grassTex, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

// glow sprite texture
const glowTex = canvasTex(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.75)'); g.addColorStop(0.6, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
});
const spiralTex = canvasTex(256, 256, (x) => {
  x.translate(128, 128); x.lineCap = 'round';
  for (let arm = 0; arm < 4; arm++) {
    x.beginPath();
    for (let t = 0; t < 1; t += 0.01) { const a = arm * TAU / 4 + t * 5, r = 10 + t * 112; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 10; x.stroke();
  }
});
const glowMat = (color, op = 1) => new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });

/* ── the fixed garden around the patio ───────────────── */
const world = new THREE.Group(); scene.add(world);
(function garden() {
  const trunkM = std('#8a5a35', { roughness: 0.9 }), leafM = [std('#4caf50'), std('#5cbf52'), std('#3f9e48')];
  const crownG = new THREE.IcosahedronGeometry(1, 2), trunkG = new THREE.CylinderGeometry(0.22, 0.3, 2.2, 10);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + rnd() * 0.2, r = 17 + rnd() * 9, s = 0.9 + rnd() * 0.7;
    const t = new THREE.Group(); t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); t.scale.setScalar(s);
    const tr = new THREE.Mesh(trunkG, trunkM); tr.position.y = 1.1; tr.castShadow = true; t.add(tr);
    [[0, 2.9, 0, 1.5], [0.7, 2.4, 0.3, 1.1], [-0.6, 2.5, -0.3, 1.15]].forEach(([x, y, z, k], j) => {
      const c = new THREE.Mesh(crownG, leafM[(i + j) % 3]); c.position.set(x, y, z); c.scale.setScalar(k); c.castShadow = true; t.add(c);
    });
    world.add(t);
  }
  // little clouds
  const cloudM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, fog: false });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + rnd(), r = 90 + rnd() * 40, g = new THREE.Group();
    g.position.set(Math.cos(a) * r, 28 + rnd() * 18, Math.sin(a) * r);
    for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(crownG, cloudM); b.position.set((k - 2) * 3.2, Math.sin(k) * 1.2, rnd() * 2); b.scale.set(3.4, 2.4, 2.6); g.add(b); }
    g.lookAt(0, g.position.y, 0); world.add(g);
  }
})();

/* ── per-game pieces: patio, table, chairs, string lights ─ */
let stage = null;   // group rebuilt for each player count
let tableR = 1.6, seatR = 1.9, patioR = 4.5;
const compass = new THREE.Group();
const needle = new THREE.Group();
let needleGlow = null, beam = null;

function woodTex(R) {
  return canvasTex(1024, 1024, (x, w) => {
    const c = w / 2;
    x.save(); x.beginPath(); x.arc(c, c, c, 0, TAU); x.clip();
    const planks = 7, pw = w / planks;
    for (let p = 0; p < planks; p++) {
      const l = 50 + Math.random() * 6;
      x.fillStyle = `hsl(${27 + Math.random() * 5},${52 + Math.random() * 8}%,${l}%)`; x.fillRect(p * pw, 0, pw, w);
      for (let k = 0; k < 46; k++) {
        const gx = p * pw + Math.random() * pw; x.beginPath(); x.moveTo(gx, 0);
        for (let y = 0; y <= w; y += 32) x.lineTo(gx + Math.sin(y * 0.01 + k) * 5, y);
        x.strokeStyle = `rgba(90,45,15,${0.05 + Math.random() * 0.09})`; x.lineWidth = 1 + Math.random() * 2; x.stroke();
      }
      x.fillStyle = 'rgba(70,35,12,.45)'; x.fillRect(p * pw, 0, 3, w);
    }
    const g = x.createRadialGradient(c, c, c * 0.2, c, c, c);
    g.addColorStop(0, 'rgba(255,240,210,.18)'); g.addColorStop(1, 'rgba(60,25,5,.25)'); x.fillStyle = g; x.fillRect(0, 0, w, w);
    x.restore();
    // border band and gold inlay around the compass
    x.beginPath(); x.arc(c, c, c - 14, 0, TAU); x.strokeStyle = 'rgba(80,38,12,.55)'; x.lineWidth = 26; x.stroke();
    const ri = c * (0.86 / R);
    x.beginPath(); x.arc(c, c, ri, 0, TAU); x.strokeStyle = '#d9b24c'; x.lineWidth = 7; x.stroke();
    x.beginPath(); x.arc(c, c, ri + 14, 0, TAU); x.strokeStyle = 'rgba(217,178,76,.6)'; x.lineWidth = 3; x.stroke();
  });
}
function patioTex(R) {
  return canvasTex(1024, 1024, (x, w) => {
    const c = w / 2, u = c / R;
    x.fillStyle = '#cdbb9e'; x.beginPath(); x.arc(c, c, c, 0, TAU); x.fill();
    const ring = 0.62;
    for (let r0 = 0, k = 0; r0 < R - 0.05; r0 += ring, k++) {
      const r1 = Math.min(R - 0.35, r0 + ring); if (r1 <= r0) break;
      const n = Math.max(1, Math.round(TAU * (r0 + r1) / 2 / 0.7)), off = k * 0.37;
      for (let i = 0; i < n; i++) {
        const a0 = off + (i / n) * TAU, a1 = off + ((i + 1) / n) * TAU;
        x.beginPath(); x.arc(c, c, r1 * u - 2, a0 + 0.012, a1 - 0.012); x.arc(c, c, r0 * u + 2, a1 - 0.012, a0 + 0.012, true); x.closePath();
        x.fillStyle = `hsl(${34 + Math.random() * 8},${34 + Math.random() * 10}%,${82 + Math.random() * 8}%)`; x.fill();
      }
    }
    x.beginPath(); x.arc(c, c, c - 0.18 * u, 0, TAU); x.strokeStyle = '#b79d78'; x.lineWidth = 0.36 * u; x.stroke();
  });
}
function compassFaceTex() {
  return canvasTex(1024, 1024, (x, w) => {
    const c = w / 2;
    const g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#f1e2bf');
    x.fillStyle = g; x.beginPath(); x.arc(c, c, c, 0, TAU); x.fill();
    x.translate(c, c);
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU, big = i % 9 === 0, r0 = big ? 430 : 455;
      x.beginPath(); x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); x.lineTo(Math.cos(a) * 492, Math.sin(a) * 492);
      x.strokeStyle = '#2b3a5e'; x.lineWidth = big ? 7 : 3; x.stroke();
    }
    x.beginPath(); x.arc(0, 0, 418, 0, TAU); x.strokeStyle = '#c9a14a'; x.lineWidth = 6; x.stroke();
    const star = (n, R, r, rot, c1, c2) => {
      for (let i = 0; i < n; i++) {
        const a = rot + (i / n) * TAU, b1 = a - Math.PI / n, b2 = a + Math.PI / n;
        [[b1, c1], [b2, c2]].forEach(([b, col]) => {
          x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * R, Math.sin(a) * R); x.lineTo(Math.cos(b) * r, Math.sin(b) * r); x.closePath(); x.fillStyle = col; x.fill();
        });
      }
    };
    star(8, 300, 70, Math.PI / 8, '#9fb2d6', '#6f86b8');
    star(4, 390, 80, 0, '#2b3a5e', '#4d6294');
    x.beginPath(); x.arc(0, 0, 44, 0, TAU); x.fillStyle = '#c9a14a'; x.fill();
  });
}

function buildStage(n) {
  if (stage) { stage.remove(compass); scene.remove(stage); stage.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  stage = new THREE.Group(); scene.add(stage);
  tableR = n <= 4 ? 1.55 : 1.55 + (n - 4) * 0.3;
  seatR = tableR + 0.3;
  patioR = seatR + 2.3;
  const shadowR = patioR + 1.5;
  Object.assign(sun.shadow.camera, { left: -shadowR, right: shadowR, top: shadowR, bottom: -shadowR }); sun.shadow.camera.updateProjectionMatrix();

  const patio = new THREE.Mesh(new THREE.CircleGeometry(patioR, 96), std('#ffffff', { map: patioTex(patioR), roughness: 0.92 }));
  patio.rotation.x = -Math.PI / 2; patio.position.y = 0.01; patio.receiveShadow = true; stage.add(patio);
  const curb = new THREE.Mesh(new THREE.TorusGeometry(patioR, 0.12, 10, 120), std('#b99f7a', { roughness: 0.9 }));
  curb.rotation.x = Math.PI / 2; curb.position.y = 0.04; curb.receiveShadow = true; stage.add(curb);

  // hedge and flowers around the patio
  const hedgeG = new THREE.IcosahedronGeometry(1, 2), hedgeM = [std('#4fae4e'), std('#5dbb55'), std('#45a14a')];
  const bushes = Math.round(TAU * (patioR + 0.9) / 1.15);
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 1), std('#ffffff', { roughness: 0.5 }), bushes * 6);
  const fc = ['#ff6b9a', '#ffd23f', '#ffffff', '#ff8a3d', '#c084fc'].map((c) => new THREE.Color(c)); let fi = 0;
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < bushes; i++) {
    const a = (i / bushes) * TAU, r = patioR + 0.85 + Math.sin(i * 1.7) * 0.12, s = 0.55 + rnd() * 0.18;
    const b = new THREE.Mesh(hedgeG, hedgeM[i % 3]); b.position.set(Math.cos(a) * r, s * 0.55, Math.sin(a) * r); b.scale.set(s * 1.15, s, s * 1.15);
    b.castShadow = true; b.receiveShadow = true; stage.add(b);
    for (let k = 0; k < 6; k++) {
      const fa = rnd() * TAU, fy = rnd() * 0.7 + 0.2, d = new V3(Math.cos(fa) * Math.sin(fy * 2), Math.cos(fy * 2) * 0.5 + 0.5, Math.sin(fa) * Math.sin(fy * 2)).normalize();
      m4.makeTranslation(b.position.x + d.x * s * 1.1, b.position.y + d.y * s, b.position.z + d.z * s * 1.1);
      flowers.setMatrixAt(fi, m4); flowers.setColorAt(fi, fc[(i + k) % fc.length]); fi++;
    }
  }
  stage.add(flowers);

  // table
  const topM = std('#ffffff', { map: woodTex(tableR), roughness: 0.48 }), sideM = std('#8a4f26', { roughness: 0.55 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(tableR, tableR, 0.09, 128), [sideM, topM, sideM]);
  top.position.y = TABLE_TOP - 0.045; top.castShadow = true; top.receiveShadow = true; stage.add(top);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(tableR, 0.05, 12, 140), std('#6e3b1b', { roughness: 0.45 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = TABLE_TOP - 0.04; rim.castShadow = true; stage.add(rim);
  const legM = std('#6e3b1b', { roughness: 0.45 });
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, TABLE_TOP - 0.15, 24), legM); col.position.y = (TABLE_TOP - 0.15) / 2 + 0.08; col.castShadow = true; stage.add(col);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.75, 0.12, 40), legM); foot.position.y = 0.07; foot.castShadow = true; foot.receiveShadow = true; stage.add(foot);

  // compass in the middle of the table
  compass.position.set(0, TABLE_TOP, 0); stage.add(compass);
  if (!compass.children.length) buildCompass();
  // the beam that points from the compass to the shooter
  beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({
    map: canvasTex(256, 64, (x) => { const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(255,220,120,.0)'); g.addColorStop(0.15, 'rgba(255,220,120,.9)'); g.addColorStop(1, 'rgba(255,255,255,.0)'); x.fillStyle = g; const v = x.createLinearGradient(0, 0, 0, 64); x.fillRect(0, 0, 256, 64); x.globalCompositeOperation = 'destination-in'; v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.5, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = v; x.fillRect(0, 0, 256, 64); }),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0,
  }));
  beam.rotation.x = -Math.PI / 2; beam.position.y = TABLE_TOP + 0.012; stage.add(beam);
}

function buildCompass() {
  const brass = std('#c9a14a', { metalness: 0.85, roughness: 0.28, envMap: ENV }), brassHi = std('#e7c86b', { metalness: 0.9, roughness: 0.2, envMap: ENV });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.7, 0.08, 72), brass); base.position.y = 0.04; base.castShadow = true; base.receiveShadow = true; compass.add(base);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 16, 96), brassHi); bezel.rotation.x = Math.PI / 2; bezel.position.y = 0.09; compass.add(bezel);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.6, 72), std('#ffffff', { map: compassFaceTex(), roughness: 0.55 }));
  face.rotation.x = -Math.PI / 2; face.position.y = 0.083; face.receiveShadow = true; compass.add(face);
  // needle: red tip points at the shooter, white tail behind
  const half = (len, w, color, emissive) => {
    const s = new THREE.Shape(); s.moveTo(0, -w); s.lineTo(len, 0); s.lineTo(0, w); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, std(color, { roughness: 0.35, metalness: 0.2, emissive, emissiveIntensity: 0 })); m.castShadow = true; return m;
  };
  const red = half(0.54, 0.075, '#e3263b', '#ff2a3f'), white = half(-0.4, 0.075, '#f4f6fb', '#ffffff');
  needle.add(red, white); needle.userData.red = red;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), brassHi); cap.position.y = 0.035; needle.add(cap);
  needle.position.y = 0.11; compass.add(needle);
  needleGlow = new THREE.Sprite(glowMat('#ff6a7a', 0)); needleGlow.position.set(0.32, 0.14, 0); needleGlow.scale.setScalar(0.7); needle.add(needleGlow);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.62, 48, 12, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1, depthWrite: false }));
  glass.scale.y = 0.22; glass.position.y = 0.09; compass.add(glass);
}

/* ── players ─────────────────────────────────────────── */
let players = [];
function makeChair(color) {
  const g = new THREE.Group(), wood = std('#9a5b2c', { roughness: 0.55 }), cush = std(color, { roughness: 0.7 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.52), wood); seat.position.y = 0.42; g.add(seat);
  const cu = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.46), cush); cu.position.y = 0.48; g.add(cu);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.7, 0.06), wood); back.position.set(0, 0.82, -0.27); g.add(back);
  const bc = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.03), cush); bc.position.set(0, 0.86, -0.235); g.add(bc);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.06), wood); l.position.set(sx * 0.24, 0.21, sz * 0.22); g.add(l); });
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
function makeBlaster(color) {
  const g = new THREE.Group();
  const bodyM = std(color, { roughness: 0.35, metalness: 0.2 }), whiteM = std('#f4f6fb', { roughness: 0.3 }), darkM = std('#2a3142', { roughness: 0.4, metalness: 0.3 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.13), bodyM); body.position.set(0, -0.36, 0.02); g.add(body);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.2, 14), whiteM); barrel.position.set(0, -0.5, 0.03); g.add(barrel);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 8, 18), darkM); ring.rotation.x = Math.PI / 2; ring.position.set(0, -0.58, 0.03); g.add(ring);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.16), darkM); grip.position.set(0, -0.33, -0.08); g.add(grip);
  const tip = new THREE.Object3D(); tip.position.set(0, -0.62, 0.03); g.add(tip);
  g.userData.tip = tip; g.visible = false;
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function clearPlayers() {
  players.forEach((p) => { scene.remove(p.seat); p.tag.remove(); });
  players = [];
}
function makePlayers(n) {
  clearPlayers();
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (i / n) * TAU;   // player 1 sits at the far side
    const dir = new V3(Math.cos(ang), 0, Math.sin(ang));
    const seat = new THREE.Group(); seat.position.copy(dir).multiplyScalar(seatR);
    const yaw0 = Math.atan2(-dir.x, -dir.z);
    seat.rotation.y = yaw0; scene.add(seat);
    const chair = makeChair(COLORS[i]); chair.position.z = -0.02; seat.add(chair);
    const holder = new THREE.Group(); seat.add(holder);
    const rig = createHeroRig(HERO_KEYS[i], 1.6);
    rig.root.position.y = SEAT_Y; holder.add(rig.root);
    rig.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    const blaster = makeBlaster(COLORS[i]); rig.armR.add(blaster);
    // player colour mat on the table in front of them
    const mat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 40), std(COLORS[i], { roughness: 0.5 }));
    mat.position.set(0, TABLE_TOP + 0.012, 0.66); mat.receiveShadow = true; seat.add(mat);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 40), std('#fbfbf7', { roughness: 0.3 }));
    plate.position.set(0, TABLE_TOP + 0.016, 0.66); plate.receiveShadow = true; seat.add(plate);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 48), new THREE.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: 0, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; seat.add(ring);
    // invisible body to tap on
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.8, 10), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.0; seat.add(hit);
    const tag = document.createElement('div'); tag.className = 'tag'; tag.style.setProperty('--c', COLORS[i]);
    const name = (setup.names[i] || '').trim() || 'Player ' + (i + 1);
    tag.innerHTML = '<span class="pw"></span><b></b><div class="hp"><i></i></div>'; tag.querySelector('b').textContent = name;
    $('tags').appendChild(tag);
    const p = { i, name, color: COLORS[i], ang, dir, seat, holder, rig, blaster, ring, hit, tag, hp: 100, dead: false,
      yaw0, yaw: 0, yawT: 0, dodgeT: -1, dodgeSide: 1, aimK: 0, aimT: 0, fallT: -1, stars: null, power: null };
    hit.userData.p = p;
    players.push(p);
  }
}
const alive = () => players.filter((p) => !p.dead);
const chestOf = (p) => p.seat.position.clone().setY(CHEST);
function updateTag(p) {
  const bar = p.tag.querySelector('.hp i');
  bar.style.width = p.hp + '%'; bar.classList.toggle('half', p.hp <= 50);
  p.tag.classList.toggle('dead', p.dead);
  if (p.dead) p.tag.querySelector('b').textContent = '💫 ' + p.name;
}

function posePlayer(p, dt) {
  const r = p.rig;
  updateHeroRig(r, dt);
  p.yaw = lerpAngle(p.yaw, p.yawT, damp(7, dt));
  p.holder.rotation.y = p.yaw;
  if (p.dodgeT >= 0) {
    p.dodgeT = Math.min(1, p.dodgeT + dt * 1.5);
    const k = Math.sin(p.dodgeT * Math.PI);
    p.holder.position.set(p.dodgeSide * k * 0.75, k * 0.45, -k * 0.2);
    p.holder.rotation.z = -p.dodgeSide * k * 0.35;
    if (p.dodgeT >= 1) { p.dodgeT = -1; p.holder.position.set(0, 0, 0); p.holder.rotation.z = 0; }
  }
  p.aimK += (p.aimT - p.aimK) * damp(9, dt);
  if (p.fallT >= 0) {
    // knocked off the chair, onto the patio behind it
    p.fallT = Math.min(1, p.fallT + dt * 1.25);
    const t = p.fallT, e = 1 - Math.pow(1 - t, 3);
    r.root.position.set(0, SEAT_Y + Math.sin(t * Math.PI) * 1.0 * (1 - t * 0.35) + (0.26 - SEAT_Y) * e, -0.9 * e);
    r.root.rotation.x = -Math.PI / 2 * e;
    r.legL.rotation.x = r.legR.rotation.x = -0.3 * (1 - e);
    r.armL.rotation.z = -1.3 * e; r.armR.rotation.z = 1.3 * e;
    if (p.stars) { p.stars.position.set(0, 0.5, -0.9 * e - 1.15); p.stars.rotation.y += dt * 3; p.stars.visible = t > 0.8; }
    return;
  }
  if (r.mode === 'cheer') { r.root.position.y += (SEAT_Y + 0.31 - r.root.position.y) * damp(6, dt); return; }
  r.root.position.y = SEAT_Y;
  r.legL.rotation.x = r.legR.rotation.x = -Math.PI / 2 * 0.94;
  r.armL.rotation.x = -1.18 + Math.sin(r.t * 1.3 + p.i) * 0.03;
  r.armR.rotation.x = -1.18 + (-Math.PI / 2 + 1.18) * p.aimK;
  r.armR.rotation.z *= 1 - p.aimK;
  if (p.aimK > 0.5) r.head.rotation.x = -0.05;
}

/* ── particles ───────────────────────────────────────── */
const MAXP = 900;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(MAXP * 3), pCol = new Float32Array(MAXP * 3);
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.13, map: glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
pts.frustumCulled = false; scene.add(pts);
const parts = [];
function burst(pos, color, n = 40, speed = 3, life = 0.8, grav = -4) {
  const c = new THREE.Color(color);
  for (let k = 0; k < n; k++) {
    if (parts.length >= MAXP) parts.shift();
    const d = new V3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(speed * (0.35 + rnd() * 0.65));
    parts.push({ p: pos.clone(), v: d, c: c.clone().offsetHSL(0, 0, (rnd() - 0.5) * 0.2), life: life * (0.6 + rnd() * 0.5), t: 0, g: grav });
  }
}
function confetti(center) {
  for (let k = 0; k < 260; k++) {
    if (parts.length >= MAXP) parts.shift();
    parts.push({ p: center.clone().add(new V3((rnd() - 0.5) * 3, 3 + rnd() * 2, (rnd() - 0.5) * 3)), v: new V3((rnd() - 0.5) * 2, rnd() * 2, (rnd() - 0.5) * 2),
      c: new THREE.Color(pick(COLORS)), life: 2.5 + rnd() * 1.5, t: 0, g: -1.6 });
  }
}
function updateParticles(dt) {
  for (let k = parts.length - 1; k >= 0; k--) {
    const q = parts[k]; q.t += dt; if (q.t >= q.life) { parts.splice(k, 1); continue; }
    q.v.y += q.g * dt; q.v.multiplyScalar(1 - dt * 1.2); q.p.addScaledVector(q.v, dt);
  }
  for (let k = 0; k < MAXP; k++) {
    const q = parts[k];
    if (!q) { pPos[k * 3 + 1] = -99; continue; }
    const f = 1 - q.t / q.life;
    pPos[k * 3] = q.p.x; pPos[k * 3 + 1] = q.p.y; pPos[k * 3 + 2] = q.p.z;
    pCol[k * 3] = q.c.r * f; pCol[k * 3 + 1] = q.c.g * f; pCol[k * 3 + 2] = q.c.b * f;
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}

/* ── the bullet ──────────────────────────────────────── */
const bullet = new THREE.Group(); scene.add(bullet); bullet.visible = false;
const bCore = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' })); bullet.add(bCore);
const bGlow = new THREE.Sprite(glowMat('#ffb340', 1)); bGlow.scale.setScalar(0.55); bullet.add(bGlow);
const TRAIL = 26, trail = [];
for (let k = 0; k < TRAIL; k++) { const s = new THREE.Sprite(glowMat('#ffb340', 0.6)); s.visible = false; scene.add(s); trail.push(s); }
const trailPts = [];
const flash = new THREE.Sprite(glowMat('#fff2b0', 0)); flash.scale.setScalar(1.2); scene.add(flash);
let flight = null;   // { a, c, b, len, s, speed, done, stop }
function fly(from, to, stop, ctrl) {
  return new Promise((done) => {
    const c = ctrl || from.clone().lerp(to, 0.5);
    let len = 0, prev = from.clone();
    for (let k = 1; k <= 24; k++) { const p = bez(from, c, to, k / 24); len += p.distanceTo(prev); prev = p; }
    flight = { a: from.clone(), c, b: to.clone(), len, s: 0, stop, done };
    bullet.position.copy(from); bullet.visible = true;
  });
}
function bez(a, c, b, t) { const u = 1 - t; return new V3(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y, u * u * a.z + 2 * u * t * c.z + t * t * b.z); }
function setBulletColor(col) { bGlow.material.color.set(col); trail.forEach((s) => s.material.color.set(col)); }
function updateBullet(dt) {
  if (flight) {
    const left = flight.len - flight.s - flight.stop;
    const sp = 11 * (0.22 + 0.78 * clamp((left - 0.3) / 2.2, 0, 1));
    flight.s = Math.min(flight.len - flight.stop, flight.s + sp * dt);
    const t = flight.s / flight.len, p = bez(flight.a, flight.c, flight.b, t);
    bullet.userData.dir = p.clone().sub(bullet.position).normalize();
    bullet.position.copy(p);
    if (flight.s >= flight.len - flight.stop - 1e-4) { const d = flight.done; flight = null; d(); }
  }
  if (bullet.visible) { trailPts.unshift(bullet.position.clone()); }
  else if (trailPts.length) trailPts.pop();
  if (trailPts.length > TRAIL) trailPts.length = TRAIL;
  trail.forEach((s, k) => {
    const q = trailPts[k]; s.visible = !!q && k > 0;
    if (q) { s.position.copy(q); const f = 1 - k / TRAIL; s.scale.setScalar(0.42 * f + 0.04); s.material.opacity = 0.55 * f; }
  });
  bGlow.scale.setScalar(0.5 + Math.sin(performance.now() * 0.03) * 0.06);
  if (flash.material.opacity > 0) flash.material.opacity = Math.max(0, flash.material.opacity - dt * 5);
}

/* ── power effects ───────────────────────────────────── */
const fx = [];
function fresnelMat(color) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { col: { value: new THREE.Color(color) }, op: { value: 0 }, hit: { value: new V3(0, 0, 1) }, t: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vL; void main(){ vL = normalize(position); vec4 w = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-w.xyz); gl_Position = projectionMatrix * w; }',
    fragmentShader: `uniform vec3 col; uniform float op; uniform vec3 hit; uniform float t; varying vec3 vN; varying vec3 vV; varying vec3 vL;
      void main(){ float f = pow(1. - abs(dot(vN, vV)), 2.2);
        float hx = abs(sin(vL.x * 26.) * sin(vL.y * 26.) * sin(vL.z * 26.));
        float d = distance(vL, hit); float rip = smoothstep(.12, 0., abs(d - t * 1.6)) * (1. - t);
        float a = (f * .95 + .12 + hx * .08 + rip * 1.4) * op; gl_FragColor = vec4(col * (1. + rip), a); }`,
  });
}
function shieldFx(p, from) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.85, 48, 32), fresnelMat(POWERS.shield.col));
  m.position.copy(chestOf(p)); m.scale.setScalar(0.01); scene.add(m);
  m.material.uniforms.hit.value.copy(from.clone().sub(m.position).normalize());
  fx.push({ obj: m, t: 0, life: 2.2, upd: (e, k) => {
    const grow = clamp(e.t / 0.3, 0, 1);
    m.scale.setScalar(0.01 + (1 - Math.pow(1 - grow, 3)) * 1.0 * (1 + Math.sin(e.t * 20) * 0.02 * (1 - k)));
    m.material.uniforms.op.value = e.t < 1.6 ? grow : Math.max(0, 1 - (e.t - 1.6) / 0.6);
    m.material.uniforms.t.value = clamp((e.t - 0.3) / 0.9, 0, 1);
  } });
}
function mirrorFx(p, from) {
  const g = new THREE.Group(); g.position.copy(chestOf(p)).add(from.clone().sub(chestOf(p)).normalize().multiplyScalar(0.7)); g.lookAt(from.clone().lerp(cam.tPos, 0.65));
  const hex = new THREE.Mesh(new THREE.CircleGeometry(0.45, 6), new THREE.MeshStandardMaterial({ color: '#fff4c2', emissive: '#ffcf33', emissiveIntensity: 1.2, metalness: 0.9, roughness: 0.15, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
  const edge = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe066' }));
  g.add(hex, edge); const gl = new THREE.Sprite(glowMat('#ffd84d', 0.7)); gl.scale.setScalar(1.3); g.add(gl);
  g.scale.setScalar(0.01); scene.add(g);
  fx.push({ obj: g, t: 0, life: 1.9, upd: (e) => {
    const s = e.t < 0.25 ? e.t / 0.25 : e.t > 1.5 ? Math.max(0.01, 1 - (e.t - 1.5) / 0.4) : 1;
    g.scale.setScalar(0.01 + s); hex.rotation.z += 0.05; edge.rotation.z = hex.rotation.z;
  } });
}
function portalFx(p, from) {
  const g = new THREE.Group(); g.position.copy(chestOf(p)).add(from.clone().sub(chestOf(p)).normalize().multiplyScalar(0.7)); g.lookAt(from.clone().lerp(cam.tPos, 0.65));
  const sw = new THREE.Mesh(new THREE.CircleGeometry(0.6, 48), new THREE.MeshBasicMaterial({ map: spiralTex, color: POWERS.redirect.col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 10, 48), new THREE.MeshBasicMaterial({ color: '#e9d5ff' }));
  g.add(sw, ring); const gl = new THREE.Sprite(glowMat('#c084fc', 0.9)); gl.scale.setScalar(2); g.add(gl);
  g.scale.setScalar(0.01); scene.add(g);
  fx.push({ obj: g, t: 0, life: 1.9, upd: (e) => {
    const s = e.t < 0.25 ? e.t / 0.25 : e.t > 1.5 ? Math.max(0.01, 1 - (e.t - 1.5) / 0.4) : 1;
    g.scale.setScalar(0.01 + s); sw.rotation.z -= 0.12;
  } });
}
const heartTex = canvasTex(128, 128, (x) => {
  x.translate(64, 70); x.beginPath();
  x.moveTo(0, 38); x.bezierCurveTo(-70, -8, -40, -62, 0, -26); x.bezierCurveTo(40, -62, 70, -8, 0, 38); x.closePath();
  const g = x.createLinearGradient(0, -50, 0, 40); g.addColorStop(0, '#86efac'); g.addColorStop(1, '#16a34a');
  x.fillStyle = g; x.fill(); x.lineWidth = 6; x.strokeStyle = '#fff'; x.stroke();
});
function heartFx(p) {
  const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false }));
  const gl = new THREE.Sprite(glowMat('#4ade80', 0.8));
  const c = chestOf(p); h.position.copy(c); gl.position.copy(c); scene.add(gl); scene.add(h);
  fx.push({ obj: h, t: 0, life: 1.8, upd: (e, k) => {
    const pop = Math.min(1, e.t / 0.25), s = (0.3 + pop * 0.9) * (1 + Math.sin(e.t * 14) * 0.06);
    h.scale.setScalar(s); h.position.y = c.y + k * 0.9; h.material.opacity = k < 0.7 ? 1 : (1 - k) / 0.3;
    gl.position.copy(h.position); gl.scale.setScalar(s * 2.2); gl.material.opacity = 0.8 * (1 - k);
    if (k >= 1) scene.remove(gl);
  } });
}
function ghostFx(p) {
  const saved = [];
  p.rig.root.traverse((o) => { if (o.isMesh) { saved.push([o, o.material]); o.material = o.material.clone(); o.material.transparent = true; o.material.depthWrite = false; } });
  const gl = new THREE.Sprite(glowMat('#dbeafe', 0.7)); gl.position.copy(chestOf(p)); gl.scale.setScalar(1.8); scene.add(gl);
  fx.push({ obj: gl, t: 0, life: 2.0, upd: (e, k) => {
    const a = k < 0.15 ? 1 - k / 0.15 * 0.78 : k > 0.8 ? 0.22 + (k - 0.8) / 0.2 * 0.78 : 0.22 + Math.sin(e.t * 18) * 0.05;
    saved.forEach(([o]) => { o.material.opacity = a; });
    gl.material.opacity = 0.7 * Math.sin(k * Math.PI);
    if (k >= 1) saved.forEach(([o, m]) => { o.material.dispose(); o.material = m; });
  } });
}
function boomFx(c) {
  burst(c, '#fb923c', 120, 6, 1.0, -2); burst(c, '#fde047', 80, 4, 0.8, -1); burst(c, '#78716c', 40, 2, 1.4, 1.2);
  const f = new THREE.Sprite(glowMat('#ff8a3d', 1)); f.position.copy(c); scene.add(f);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48), new THREE.MeshBasicMaterial({ color: '#ffb36b', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.copy(c).setY(TABLE_TOP + 0.05); scene.add(ring);
  fx.push({ obj: f, t: 0, life: 0.9, upd: (e, k) => { f.scale.setScalar(0.5 + Math.sqrt(k) * 5); f.material.opacity = 1 - k;
    ring.scale.setScalar(0.3 + k * 3.2); ring.material.opacity = 1 - k; if (k >= 1) { scene.remove(ring); ring.geometry.dispose(); } } });
}
function miniShot(from, q, side) {
  return new Promise((done) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' })));
    const gl = new THREE.Sprite(glowMat(POWERS.split.col, 1)); gl.scale.setScalar(0.45); g.add(gl);
    g.position.copy(from); scene.add(g);
    const to = chestOf(q), mid = from.clone().lerp(to, 0.5);
    const off = new V3(-(to.z - from.z), 0, to.x - from.x).normalize().multiplyScalar(side * 0.9); mid.add(off).setY(mid.y + 0.7);
    const dur = Math.max(0.7, from.distanceTo(to) / 6);
    let lastP = from.clone();
    fx.push({ obj: g, t: 0, life: dur, upd: (e, k) => {
      const t = 1 - Math.pow(1 - k, 1.6); g.position.copy(bez(from, mid, to, t));
      if (g.position.distanceTo(lastP) > 0.12) { burst(g.position.clone(), POWERS.split.col, 2, 0.3, 0.35, 0); lastP.copy(g.position); }
      if (k >= 1) done();
    } });
  });
}
function hitFx(p, from) {
  const c = chestOf(p);
  burst(c, '#ffb340', 60, 4.2, 0.7); burst(c, '#ff3b4f', 30, 2.4, 0.9);
  const f = new THREE.Sprite(glowMat('#ff5a3c', 1)); f.position.copy(c); scene.add(f);
  fx.push({ obj: f, t: 0, life: 0.5, upd: (e, k) => { f.scale.setScalar(0.4 + k * 2.6); f.material.opacity = 1 - k; } });
}
function updateFx(dt) {
  for (let k = fx.length - 1; k >= 0; k--) {
    const e = fx[k]; e.t += dt; e.upd(e, clamp(e.t / e.life, 0, 1));
    if (e.t >= e.life) { scene.remove(e.obj); e.obj.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); fx.splice(k, 1); }
  }
}

/* ── camera ──────────────────────────────────────────── */
const cam = { pos: new V3(0, 14, 10), look: new V3(), tPos: new V3(0, 14, 10), tLook: new V3(), k: 2.6, orbit: 0, mode: 'top', shake: 0 };
function topView(close = false) {
  const aspect = innerWidth / innerHeight, fv = THREE.MathUtils.degToRad(camera.fov);
  const fh = 2 * Math.atan(Math.tan(fv / 2) * aspect);
  const R = (close ? seatR + 0.2 : seatR + 0.65);
  const d = R / Math.tan(Math.min(fv, fh) / 2) * (aspect < 1 ? 1.02 : 1.05);
  const tilt = THREE.MathUtils.degToRad(close ? 70 : 58);
  cam.mode = 'top';
  cam.tPos.set(Math.sin(cam.orbit) * Math.cos(tilt) * d, Math.sin(tilt) * d + 0.5, Math.cos(cam.orbit) * Math.cos(tilt) * d);
  cam.tLook.set(0, 0.5, 0.2);
  cam.k = 2.4;
}
function shooterView(p, target) {
  const S = p.seat.position.clone();
  cam.mode = 'shooter'; cam.k = 2.8;
  if (!target) {
    const out = p.dir.clone(), right = new V3(-out.z, 0, out.x);
    const far = innerWidth < innerHeight ? 1.3 : 0;
    cam.tPos.copy(S).addScaledVector(out, 1.75 + far).addScaledVector(right, 0.55).setY(2.15 + far * 0.6);
    cam.tLook.set(0, 0.95, 0).addScaledVector(out, -0.6);
  } else {
    const T = chestOf(target), d = T.clone().sub(S).setY(0).normalize(), right = new V3(-d.z, 0, d.x);
    const far = innerWidth < innerHeight ? 1.2 : 0;
    cam.tPos.copy(S).addScaledVector(d, -1.35 - far).addScaledVector(right, 0.5 + far * 0.2).setY(1.85 + far * 0.55);
    cam.tLook.copy(T).setY(1.2);
  }
}
function updateCamera(dt) {
  if (cam.mode === 'bullet' && bullet.visible) {
    const d = bullet.userData.dir || new V3(0, 0, 1), right = new V3(-d.z, 0, d.x).normalize();
    cam.tPos.copy(bullet.position).addScaledVector(d, -1.25).addScaledVector(right, 0.32).add(new V3(0, 0.42, 0));
    cam.tLook.copy(bullet.position).addScaledVector(d, 2.2);
    cam.k = 9;
  }
  if (cam.mode === 'top' && G.phase === 'ready') { cam.orbit += dt * 0.04; topView(); }
  if (cam.mode === 'win' && G.winner) {
    cam.orbit += dt * 0.35; const w = G.winner.seat.position;
    cam.tPos.set(w.x + Math.sin(cam.orbit) * 3.2, 2.5, w.z + Math.cos(cam.orbit) * 3.2); cam.tLook.set(w.x, 1.4, w.z); cam.k = 2.5;
  }
  cam.pos.lerp(cam.tPos, damp(cam.k, dt)); cam.look.lerp(cam.tLook, damp(cam.k * 1.2, dt));
  camera.position.copy(cam.pos);
  if (cam.shake > 0) { cam.shake = Math.max(0, cam.shake - dt * 2.2); camera.position.add(new V3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(cam.shake * 0.25)); }
  camera.lookAt(cam.look);
}

/* ── HUD helpers ─────────────────────────────────────── */
function banner(text, color) {
  const b = $('banner');
  if (!text) { b.classList.remove('on'); return; }
  b.style.setProperty('--c', color || '#ff7a1a'); $('btxt').textContent = text; b.classList.add('on');
}
function dmgPop(p, text, color) {
  const v = chestOf(p).setY(1.55).project(camera);
  const d = document.createElement('div'); d.className = 'dmg'; d.textContent = text; if (color) d.style.color = color;
  d.style.left = ((v.x * 0.5 + 0.5) * innerWidth) + 'px'; d.style.top = ((-v.y * 0.5 + 0.5) * innerHeight) + 'px';
  document.body.appendChild(d); setTimeout(() => d.remove(), 1400);
}
const tagV = new V3();
function updateTags() {
  players.forEach((p) => {
    if (p.fallT >= 0) tagV.copy(p.rig.root.getWorldPosition(tagV)).setY(0.9);
    else tagV.copy(p.seat.position).setY(p.rig.mode === 'cheer' ? 2.35 : 2.02);
    tagV.project(camera);
    const vis = tagV.z < 1 && G.phase !== 'setup';
    p.tag.style.opacity = vis ? (cam.mode === 'bullet' ? 0.35 : 1) : 0;
    p.tag.style.transform = `translate(${(tagV.x * 0.5 + 0.5) * innerWidth}px, ${(-tagV.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -100%)`;
  });
}

/* ── game flow ───────────────────────────────────────── */
const G = { phase: 'setup', shooter: null, winner: null, busy: false, spin: null };
function startGame() {
  buildStage(setup.n);
  makePlayers(setup.n);
  G.winner = null; G.shooter = null;
  $('setup').hidden = true; $('over').hidden = true;
  cam.orbit = 0; topView();
  cam.pos.copy(cam.tPos).add(new V3(0, 6, 6)); cam.look.copy(cam.tLook);
  banner('');
  players.forEach(updateTag);
  G.phase = 'ready'; setTimeout(() => { if (G.phase === 'ready') $('spin').classList.add('on'); }, 700);
}
function toSetup() {
  G.phase = 'setup'; G.busy = false; flight = null; bullet.visible = false;
  $('spin').classList.remove('on'); $('targets').hidden = true; $('over').hidden = true; banner('');
  renderSetup(); $('setup').hidden = false;
}

function assignPowers(shooter) {
  players.forEach((p) => { p.power = null; });
  const others = alive().filter((p) => p !== shooter);
  const count = Math.min(3, Math.max(0, others.length - 1));
  const kinds = Object.keys(POWERS);
  shuffle(others).slice(0, count).forEach((p) => { p.power = pick(kinds); });
}

async function spinCompass() {
  if (G.phase !== 'ready') return;
  G.phase = 'spin'; $('spin').classList.remove('on'); sfx.tap();
  const live = alive(), shooter = pick(live);
  G.shooter = shooter;
  assignPowers(shooter);
  topView(true); cam.k = 2;
  // needle: rotation -ang points the red tip at the player
  const from = needle.rotation.y, goal = -shooter.ang;
  let delta = ((goal - from) % TAU + TAU) % TAU; delta += TAU * (4 + Math.floor(rnd() * 3));
  const dur = 3.6 + rnd() * 0.8;
  await new Promise((done) => { G.spin = { from, delta, t: 0, dur, done, lastTick: from }; });
  sfx.stop();
  highlight(shooter, true);
  banner('🎯 ' + shooter.name, shooter.color);
  await wait(1100);
  // the camera comes to the shooter
  shooterView(shooter);
  await wait(900);
  G.phase = 'choose';
  showTargets();
}
function updateSpin(dt) {
  const s = G.spin; if (!s) return;
  s.t = Math.min(s.dur, s.t + dt);
  const k = s.t / s.dur, e = 1 - Math.pow(1 - k, 4);
  const wob = k > 0.85 ? Math.sin((k - 0.85) / 0.15 * Math.PI * 2) * 0.03 * (1 - k) / 0.15 : 0;
  needle.rotation.y = s.from + s.delta * e + wob;
  const speed = s.delta * 4 * Math.pow(1 - k, 3) / s.dur;
  needle.userData.red.material.emissiveIntensity = clamp(speed / 12, 0, 1) * 0.9;
  needleGlow.material.opacity = clamp(speed / 10, 0, 0.9);
  // a tick each time the red tip passes a player
  const step = TAU / players.length;
  if (Math.floor((needle.rotation.y) / step) !== Math.floor(s.lastTick / step)) sfx.tick();
  s.lastTick = needle.rotation.y;
  if (s.t >= s.dur) { needle.rotation.y = s.from + s.delta; needle.userData.red.material.emissiveIntensity = 0; needleGlow.material.opacity = 0; G.spin = null; s.done(); }
}
function highlight(p, on) {
  players.forEach((q) => { q.tag.classList.toggle('now', on && q === p); });
  G.hl = on ? p : null;
  if (on) {
    const len = seatR - 0.7;
    beam.scale.set(len, 1, 1); beam.position.set(p.dir.x * (0.62 + len / 2), TABLE_TOP + 0.012, p.dir.z * (0.62 + len / 2));
    beam.rotation.z = -p.ang; beam.rotation.order = 'XYZ';
    beam.rotation.set(-Math.PI / 2, 0, -p.ang);
  }
}
function showTargets() {
  const box = $('targets'); box.innerHTML = '';
  alive().filter((p) => p !== G.shooter).forEach((p) => {
    const b = document.createElement('button'); b.style.setProperty('--c', p.color);
    b.innerHTML = '<i>🎯</i><span></span>'; b.querySelector('span').textContent = p.name;
    b.onclick = () => shootAt(p);
    box.appendChild(b);
  });
  box.hidden = false;
}

async function shootAt(target) {
  if (G.phase !== 'choose' || target === G.shooter || target.dead) return;
  G.phase = 'fire'; $('targets').hidden = true; sfx.tap();
  const S = G.shooter;
  // turn, raise the blaster, aim
  const d = target.seat.position.clone().sub(S.seat.position);
  S.yawT = Math.atan2(d.x, d.z) - S.yaw0; S.aimT = 1; S.blaster.visible = true;
  shooterView(S, target);
  await wait(1150);
  const muzzle = S.blaster.userData.tip.getWorldPosition(new V3());
  flash.position.copy(muzzle); flash.material.opacity = 1; burst(muzzle, '#ffe08a', 24, 2.2, 0.35, 0);
  S.rig.body.position.z = -0.06;
  sfx.shoot(); setBulletColor('#ffb340');
  cam.mode = 'bullet';
  let from = muzzle, to = target, prev = S, legs = 0;
  const used = new Set();
  let ctrl = null;
  while (true) {
    const end = chestOf(to);
    const pw = to !== S && to.power && !used.has(to) ? to.power : null;
    const stop = !pw ? 0.05 : pw === 'dodge' ? 1.5 : pw === 'heal' || pw === 'bomb' ? 0.55 : 0.85;
    await fly(from, end, stop, ctrl);
    from = bullet.position.clone(); ctrl = null; legs++;
    if (!pw || legs > 5) { await hitPlayer(to, prev); break; }
    used.add(to);
    showPower(to);
    const dIn = bullet.userData.dir ? bullet.userData.dir.clone() : end.clone().sub(from).normalize();
    if (pw === 'shield') {
      bullet.visible = false; cam.shake = 0.4;
      burst(from, POWERS.shield.col, 50, 3, 0.7); shieldFx(to, from); sfx.shield();
      sideView(to, prev); banner('🛡️ ' + to.name, POWERS.shield.col);
      await wait(1800); break;
    }
    if (pw === 'heal') {
      bullet.visible = false; sideView(to, prev); banner('💚 ' + to.name, POWERS.heal.col); sfx.heal();
      heartFx(to); burst(chestOf(to), '#4ade80', 60, 2.2, 1.0, 1.5);
      const gain = Math.min(50, 100 - to.hp); to.hp += gain; updateTag(to);
      dmgPop(to, '+' + gain + '%', '#16a34a');
      await wait(1900); break;
    }
    if (pw === 'dodge' || pw === 'ghost') {
      banner(POWERS[pw].icon + ' ' + to.name, POWERS[pw].col);
      sideView(to, prev); cam.k = 5;
      let behind = null;
      if (pw === 'dodge') {
        const right = new V3(-dIn.z, 0, dIn.x);
        to.dodgeSide = rnd() < 0.5 ? 1 : -1; to.dodgeT = 0; sfx.whoosh();
        burst(to.seat.position.clone().setY(0.3), '#f1f5f9', 30, 1.6, 0.8, 0.5);
        void right;
      } else {
        ghostFx(to); sfx.ghost();
        // the bullet passes through to whoever sits straight behind
        const T = chestOf(to);
        let best = 1.0;
        alive().forEach((q) => {
          if (q === to || q === S) return;
          const v = chestOf(q).sub(T), t = v.dot(dIn); if (t < 0.4) return;
          const perp = v.clone().addScaledVector(dIn, -t).length(); if (perp < best) { best = perp; behind = q; }
        });
      }
      await wait(pw === 'dodge' ? 380 : 650);
      if (behind) { prev = to; to = behind; cam.mode = 'bullet'; continue; }
      // no one there: it flies on into the hedge
      const miss = end.clone().addScaledVector(dIn, patioR + 0.6 - seatR).setY(0.75);
      await fly(bullet.position.clone(), miss, 0.05);
      burst(bullet.position.clone(), '#a3e635', 40, 2.4, 0.8); sfx.hit(); bullet.visible = false;
      sideView(to, prev);
      await wait(1500); break;
    }
    if (pw === 'split') {
      bullet.visible = false; banner('✨ ' + to.name, POWERS.split.col); sfx.split(); cam.shake = 0.3;
      burst(from, POWERS.split.col, 60, 3, 0.7, 0);
      const pool = shuffle(alive().filter((q) => q !== to)).slice(0, 2);
      cam.mode = 'side'; cam.k = 2.6; topView(true); cam.k = 2.6;
      await Promise.all(pool.map((q, k) => miniShot(from, q, k ? 1 : -1)));
      sfx.hit(); cam.shake = 0.7;
      const outs = pool.filter((q) => damage(q));
      await wait(500); outs.forEach(knockOut); if (outs.length) sfx.out();
      await wait(1600); break;
    }
    if (pw === 'bomb') {
      bullet.visible = false; banner('💣 ' + to.name, POWERS.bomb.col); sfx.boom(); cam.shake = 1.4;
      boomFx(chestOf(to));
      const ring = alive().sort((a, b) => a.i - b.i), k = ring.indexOf(to);
      const near = [...new Set([ring[(k + 1) % ring.length], ring[(k - 1 + ring.length) % ring.length]])].filter((q) => q !== to);
      cam.mode = 'side'; cam.k = 2.4;
      cam.tPos.copy(to.seat.position).multiplyScalar(0.2).setY(seatR * 1.5 + 2.6).addScaledVector(to.dir, -0.2);
      cam.tLook.copy(to.seat.position).setY(0.9);
      await wait(350);
      const outs = near.filter((q) => damage(q));
      await wait(700); outs.forEach(knockOut); if (outs.length) sfx.out();
      await wait(1700); break;
    }
    const next = pw === 'reflect' ? S : pick(alive().filter((q) => q !== S && q !== to)) || S;
    sideView(to, S);
    if (pw === 'reflect') { mirrorFx(to, from); sfx.reflect(); setBulletColor(POWERS.reflect.col); banner('🔁 ' + to.name, POWERS.reflect.col); }
    else { portalFx(to, from); sfx.redirect(); setBulletColor(POWERS.redirect.col); banner('↪️ ' + to.name, POWERS.redirect.col); }
    burst(from, POWERS[pw].col, 40, 2.6, 0.6, 0);
    // a short freeze to see what happened, then the bullet sets off again
    const keep = bullet.position.clone(); cam.mode = 'hold'; sideView(to, S); flight = null;
    await wait(900);
    bullet.position.copy(keep);
    const tgt = chestOf(next);
    ctrl = pw === 'reflect' ? from.clone().addScaledVector(dIn, -0.3).add(new V3(0, 0.6, 0)) : from.clone().addScaledVector(dIn, 0.9).add(new V3(0, 0.3, 0));
    if (pw === 'reflect') ctrl.lerp(tgt, 0.35);
    prev = to; to = next;
    cam.mode = 'bullet';
  }
  bullet.visible = false;
  S.aimT = 0; S.rig.body.position.z = 0;
  await wait(500);
  // reveal every secret power of this round
  banner('');
  topView(); cam.k = 1.8;
  S.blaster.visible = false; S.yawT = 0; highlight(null, false);
  await wait(700);
  players.forEach((p) => { if (p.power && !p.dead) showPower(p); });
  if (players.some((p) => p.power)) sfx.reveal();
  await wait(2300);
  players.forEach((p) => { p.tag.querySelector('.pw').classList.remove('on'); p.power = null; });
  const live = alive();
  if (live.length <= 1) { win(live[0]); return; }
  G.phase = 'ready'; $('spin').classList.add('on');
}
function showPower(p) {
  const el = p.tag.querySelector('.pw'); el.textContent = POWERS[p.power].icon; el.classList.add('on');
}
function sideView(p, S) {
  const T = chestOf(p), d = T.clone().sub(S.seat.position).setY(0).normalize(), right = new V3(-d.z, 0, d.x);
  cam.mode = 'side'; cam.k = 3.5;
  const far = innerWidth < innerHeight ? 1.6 : 1;
  cam.tPos.copy(T).addScaledVector(right, 2.3 * far).addScaledVector(d, -1.6 * far).setY(1.9 + (far - 1) * 0.5);
  cam.tLook.copy(T).addScaledVector(d, -0.4);
}
function damage(p) {
  hitFx(p); setHeroMode(p.rig, 'hit');
  p.hp = Math.max(0, p.hp - 50); updateTag(p); dmgPop(p, '-50%');
  return p.hp <= 0;
}
function knockOut(p) {
  p.dead = true; p.fallT = 0; p.aimT = 0; p.blaster.visible = false; updateTag(p);
  const st = new THREE.Group();
  for (let k = 0; k < 5; k++) { const s = new THREE.Sprite(glowMat('#ffe45c', 1)); const a = k / 5 * TAU; s.position.set(Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32); s.scale.setScalar(0.22); st.add(s); }
  st.visible = false; p.holder.add(st); p.stars = st;
}
async function hitPlayer(p, by) {
  bullet.visible = false;
  sideView(p, by === p ? G.shooter : by);
  sfx.hit(); cam.shake = 0.9;
  if (damage(p)) {
    await wait(500);
    knockOut(p); sfx.out();
    await wait(1500);
  } else await wait(1500);
}
async function win(p) {
  G.phase = 'over'; G.winner = p;
  if (!p) { toSetup(); return; }
  setHeroMode(p.rig, 'cheer'); p.yawT = 0;
  cam.mode = 'win'; cam.orbit = Math.atan2(p.seat.position.x, p.seat.position.z) + Math.PI;
  banner('🏆 ' + p.name, p.color); sfx.win();
  confetti(p.seat.position.clone());
  setTimeout(() => confetti(p.seat.position.clone()), 900);
  await wait(1600);
  $('wname').textContent = '🏆 ' + p.name;
  $('over').hidden = false;
}

/* ── input ───────────────────────────────────────────── */
$('start').onclick = () => { sfx.tap(); startGame(); };
$('again').onclick = () => { sfx.tap(); startGame(); };
$('menu').onclick = () => { sfx.tap(); toSetup(); };
$('quit').onclick = () => { sfx.tap(); toSetup(); };
$('spin').onclick = spinCompass;
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
canvas.addEventListener('pointerup', (e) => {
  if (G.phase !== 'choose') return;
  mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const h = ray.intersectObjects(players.filter((p) => !p.dead && p !== G.shooter).map((p) => p.hit))[0];
  if (h) shootAt(h.object.userData.p);
});

/* ── loop ────────────────────────────────────────────── */
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  if (cam.mode === 'top') topView(G.phase === 'spin');
}
addEventListener('resize', resize);
resize();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  updateSpin(dt);
  players.forEach((p) => posePlayer(p, dt));
  // the chosen player's floor ring and the beam pulse
  const pulse = 0.5 + Math.sin(now * 0.006) * 0.5;
  players.forEach((p) => { p.ring.material.opacity += ((G.hl === p ? 0.55 + pulse * 0.35 : 0) - p.ring.material.opacity) * damp(6, dt); });
  if (beam) beam.material.opacity += ((G.hl ? 0.7 + pulse * 0.3 : 0) - beam.material.opacity) * damp(5, dt);
  updateBullet(dt);
  updateFx(dt);
  updateParticles(dt);
  updateCamera(dt);
  updateTags();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
renderSetup();
buildStage(setup.n);
makePlayers(setup.n);
topView();
cam.pos.copy(cam.tPos); cam.look.copy(cam.tLook);
requestAnimationFrame(frame);

window.__cd = { G, players: () => players, start: (n) => { setup.n = n; startGame(); }, spin: spinCompass, shoot: (i) => shootAt(players[i]) };
