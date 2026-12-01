import * as THREE from 'three';

/* ══════════════════════════════════════════════════════════════
   HERO RIGS — hand-built chibi characters
   Round, soft, big-headed toys like the poster artwork. Every part is
   simple geometry (spheres, capsules, cones) so no model download is
   needed and the silhouettes stay clean at any camera distance.
   ══════════════════════════════════════════════════════════════ */

const NATURAL_HEIGHT = 1.42;

/* ── materials ─────────────────────────────────────────────── */
const matCache = new Map();
function material(color, { rough = 0.82, metal = 0, opacity = 1, emissive = null, emissiveIntensity = 0, side = THREE.FrontSide } = {}){
  const key = `${color}|${rough}|${metal}|${opacity}|${emissive || ''}|${emissiveIntensity}|${side}`;
  let m = matCache.get(key);
  if (m) return m;
  m = new THREE.MeshStandardMaterial({
    color,
    roughness: rough,
    metalness: metal,
    side,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 0.99
  });
  if (emissive){
    m.emissive = new THREE.Color(emissive);
    m.emissiveIntensity = emissiveIntensity;
  }
  matCache.set(key, m);
  return m;
}

/* ── geometry helpers ─────────────────────────────────────── */
function mesh(geo, color, opts){
  const m = new THREE.Mesh(geo, material(color, opts));
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}
function ball(r, color, sx = 1, sy = 1, sz = 1, opts){
  const m = mesh(new THREE.SphereGeometry(r, 20, 14), color, opts);
  m.scale.set(sx, sy, sz);
  return m;
}
function capsule(r, len, color, opts){
  return mesh(new THREE.CapsuleGeometry(r, len, 6, 16), color, opts);
}
function cyl(rt, rb, h, color, opts, seg = 18){
  return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), color, opts);
}
function box(w, h, d, color, opts){
  return mesh(new THREE.BoxGeometry(w, h, d), color, opts);
}
function cone(r, h, color, opts, seg = 18){
  return mesh(new THREE.ConeGeometry(r, h, seg), color, opts);
}
function torus(r, tube, color, opts, arc = Math.PI * 2){
  return mesh(new THREE.TorusGeometry(r, tube, 10, 30, arc), color, opts);
}

/* ── shared face parts ────────────────────────────────────── */
function addFace(head, {
  eyeColor = '#20242b',
  eyeR = 0.053,
  brow = '#3b2a22',
  browTilt = 0.1,
  mouth = 'smile',
  mouthColor = '#7d3232',
  teeth = false,
  blush = true,
  nose = true,
  eyeY = 0.015,
  eyeZ = 0.262
} = {}){
  [-1, 1].forEach((side) => {
    const eye = ball(eyeR, eyeColor, 0.95, 1.18, 0.62);
    eye.position.set(side * 0.104, eyeY, eyeZ);
    head.add(eye);
    const glint = ball(0.017, '#ffffff');
    glint.position.set(side * 0.104 + 0.018, eyeY + 0.034, eyeZ + 0.038);
    head.add(glint);
    const glint2 = ball(0.008, '#ffffff');
    glint2.position.set(side * 0.104 - 0.018, eyeY - 0.028, eyeZ + 0.034);
    head.add(glint2);

    const eyebrow = box(0.082, 0.019, 0.02, brow, { rough: 0.9 });
    eyebrow.position.set(side * 0.108, eyeY + 0.105, eyeZ + 0.012);
    eyebrow.rotation.z = -side * browTilt;
    head.add(eyebrow);

    if (blush){
      const cheek = ball(0.052, '#f2877c', 1, 0.6, 0.32, { rough: 1, opacity: 0.55 });
      cheek.position.set(side * 0.188, -0.052, 0.222);
      head.add(cheek);
    }
  });

  if (nose){
    const n = ball(0.026, '#e8ae8a', 1, 1, 1, { rough: 0.9 });
    n.position.set(0, -0.028, 0.292);
    head.add(n);
  }

  if (mouth === 'smile'){
    const smile = torus(0.045, 0.011, mouthColor, { rough: 0.75 }, Math.PI);
    smile.position.set(0, -0.086, 0.268);
    smile.rotation.z = Math.PI;
    head.add(smile);
  } else if (mouth === 'open' || mouth === 'grin'){
    const open = ball(0.044, mouthColor, 1.05, 0.85, 0.48, { rough: 0.8 });
    open.position.set(0, -0.095, 0.266);
    head.add(open);
    if (teeth){
      const t = box(0.046, 0.016, 0.014, '#fffaf0', { rough: 0.6 });
      t.position.set(0, -0.072, 0.292);
      head.add(t);
    }
  }
}

/* ── base body (shared skeleton of the rig) ───────────────── */
function buildBase({ skin, shirt, hip, shoe, legSkin, slim = 1, core = true, boxy = false }){
  const root = new THREE.Group();
  const swing = new THREE.Group();
  const body = new THREE.Group();
  root.add(swing);
  swing.add(body);

  const shoulderX = 0.228 * slim;

  const mkLeg = (side) => {
    const g = new THREE.Group();
    g.position.set(side * 0.105, 0.44, 0);
    if (boxy){
      const leg = box(0.15, 0.27, 0.17, legSkin, { rough: 0.45, metal: 0.3 });
      leg.position.y = -0.19;
      g.add(leg);
      const foot = box(0.17, 0.11, 0.27, shoe, { rough: 0.45, metal: 0.3 });
      foot.position.set(0, -0.355, 0.04);
      g.add(foot);
    } else {
      const leg = capsule(0.072, 0.20, legSkin, { rough: 0.9 });
      leg.position.y = -0.18;
      g.add(leg);
      const foot = ball(0.088, shoe, 1.08, 0.72, 1.5, { rough: 0.75 });
      foot.position.set(0, -0.36, 0.048);
      g.add(foot);
    }
    body.add(g);
    return g;
  };
  const legL = mkLeg(-1);
  const legR = mkLeg(1);

  let torso = null;
  if (core){
    const hips = ball(0.196, hip, 1.06, 0.86, 0.98, { rough: 0.9 });
    hips.position.y = 0.44;
    body.add(hips);

    torso = capsule(0.205, 0.14, shirt, { rough: 0.86 });
    torso.position.y = 0.64;
    body.add(torso);
  }

  [-1, 1].forEach((side) => {
    const shoulder = ball(0.09, shirt, 1, 1, 1, { rough: 0.86 });
    shoulder.position.set(side * 0.19 * slim, 0.79, 0);
    body.add(shoulder);
  });

  const mkArm = (side) => {
    const g = new THREE.Group();
    g.position.set(side * shoulderX, 0.795, 0);
    const arm = boxy
      ? cyl(0.058, 0.058, 0.235, legSkin, { rough: 0.45, metal: 0.3 }, 14)
      : capsule(0.062, 0.17, legSkin, { rough: 0.9 });
    arm.position.y = -0.15;
    g.add(arm);
    const hand = ball(0.078, skin, 1, 0.98, 1, { rough: 0.85 });
    hand.position.set(0, -0.302, 0.012);
    g.add(hand);
    body.add(g);
    return g;
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);

  const head = new THREE.Group();
  head.position.y = 1.10;
  body.add(head);
  const skull = ball(0.30, skin, 1, 1.02, 0.98, { rough: 0.85 });
  head.add(skull);

  [-1, 1].forEach((side) => {
    const ear = ball(0.055, skin, 0.7, 1, 1, { rough: 0.85 });
    ear.position.set(side * 0.292, -0.008, 0);
    head.add(ear);
  });

  return { root, swing, body, head, armL, armR, legL, legR, torso };
}

function hairCap(head, color, opts = {}){
  const cap = ball(0.292, color, 1.03, 0.86, 1.03, { rough: 0.92 });
  cap.position.set(0, 0.17, -0.02);
  head.add(cap);
  const back = ball(0.265, color, 1.0, 1.0, 0.8, { rough: 0.92 });
  back.position.set(0, -0.05, -0.15);
  head.add(back);
  // One smooth fringe instead of a row of blobs.
  const fringe = ball(0.245, color, 1.02, 0.45, 0.62, { rough: 0.92 });
  fringe.position.set(0, 0.2, 0.115);
  head.add(fringe);
  [-1, 1].forEach((side) => {
    const wisp = ball(0.1, color, 0.9, 1.45, 0.8, { rough: 0.92 });
    wisp.position.set(side * 0.235, 0.02, 0.13);
    head.add(wisp);
  });
  return cap;
}

/* ══════════════════════════════════════════════════════════════
   PIRATE
   ══════════════════════════════════════════════════════════════ */
function buildPirate(){
  const rig = buildBase({
    skin: '#ffc397', shirt: '#f6f1e3', hip: '#2c3550', shoe: '#22252c', legSkin: '#ffc397'
  });

  // Striped shirt painted flat onto the torso.
  const stripes = document.createElement('canvas');
  stripes.width = stripes.height = 64;
  const sg = stripes.getContext('2d');
  sg.fillStyle = '#f7f2e6';
  sg.fillRect(0, 0, 64, 64);
  sg.fillStyle = '#2f3d5c';
  for (let i = 0; i < 4; i++) sg.fillRect(0, i * 16 + 4, 64, 8);
  const stripeTex = new THREE.CanvasTexture(stripes);
  stripeTex.wrapS = stripeTex.wrapT = THREE.RepeatWrapping;
  stripeTex.repeat.set(3, 2);
  stripeTex.colorSpace = THREE.SRGBColorSpace;
  stripeTex.anisotropy = 4;
  rig.torso.material = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.87, metalness: 0 });
  // Short sleeves.
  [-1, 1].forEach((side) => {
    const sleeve = capsule(0.085, 0.06, '#2f3d5c', { rough: 0.88 });
    sleeve.position.set(side * 0.228, 0.755, 0);
    rig.body.add(sleeve);
  });
  // Leather belt + buckle.
  const belt = torus(0.196, 0.022, '#7d4f2c', { rough: 0.85 });
  belt.position.y = 0.468;
  belt.rotation.x = Math.PI / 2;
  rig.body.add(belt);
  const buckle = box(0.07, 0.06, 0.03, '#e9c367', { rough: 0.4, metal: 0.6 });
  buckle.position.set(0, 0.468, 0.198);
  rig.body.add(buckle);

  // Boots over the shoes.
  [rig.legL, rig.legR].forEach((leg) => {
    const boot = capsule(0.078, 0.1, '#22252c', { rough: 0.6 });
    boot.position.y = -0.3;
    leg.add(boot);
  });

  const head = rig.head;
  hairCap(head, '#4a2f20');
  addFace(head, { mouth: 'grin', teeth: true, brow: '#3d2618', browTilt: 0.06 });

  // Tricorn hat: wide soft brim with a rolled edge.
  const brim = cyl(0.345, 0.435, 0.045, '#232633', { rough: 0.72 }, 28);
  brim.position.y = 0.235;
  brim.scale.set(1, 1, 1.05);
  head.add(brim);
  const roll = torus(0.40, 0.048, '#1b1e29', { rough: 0.7 });
  roll.position.y = 0.238;
  roll.rotation.x = Math.PI / 2;
  roll.scale.set(1, 1, 1.06);
  head.add(roll);
  const crown = cyl(0.175, 0.245, 0.23, '#232633', { rough: 0.72 }, 24);
  crown.position.y = 0.35;
  head.add(crown);
  const top = ball(0.182, '#232633', 1.05, 0.52, 1.05, { rough: 0.72 });
  top.position.y = 0.455;
  head.add(top);
  const hatBand = torus(0.232, 0.022, '#a8332f', { rough: 0.75 });
  hatBand.position.y = 0.282;
  hatBand.rotation.x = Math.PI / 2;
  head.add(hatBand);

  // Little skull badge on the front of the hat.
  const skull = ball(0.058, '#f3efe2', 1, 1.05, 0.45, { rough: 0.6 });
  skull.position.set(0, 0.345, 0.222);
  head.add(skull);
  [-1, 1].forEach((side) => {
    const socket = ball(0.016, '#2a2b30', 1, 1, 0.6);
    socket.position.set(side * 0.021, 0.352, 0.253);
    head.add(socket);
  });
  [-1, 1].forEach((side) => {
    const bone = box(0.085, 0.016, 0.014, '#f3efe2', { rough: 0.6 });
    bone.position.set(0, 0.292, 0.242);
    bone.rotation.z = side * 0.7;
    head.add(bone);
  });

  return rig;
}

/* ══════════════════════════════════════════════════════════════
   ASTRONAUT
   ══════════════════════════════════════════════════════════════ */
function buildAstronaut(){
  const rig = buildBase({
    skin: '#ffc99c', shirt: '#f4f3ec', hip: '#e9e8e0', shoe: '#c3c6cb', legSkin: '#f4f3ec'
  });
  const white = { rough: 0.62 };
  const grey = { rough: 0.55, metal: 0.15 };

  // Suit details: chest panel, belt, knee pads, gloves, boots.
  const panel = box(0.15, 0.115, 0.03, '#d7d9dc', grey);
  panel.position.set(0, 0.665, 0.196);
  rig.body.add(panel);
  const lights = [['#e2483f', -0.042], ['#3f86d6', 0], ['#f0a52c', 0.042]];
  lights.forEach(([col, x]) => {
    const dot = box(0.026, 0.026, 0.012, col, { rough: 0.35 });
    dot.position.set(x, 0.69, 0.215);
    rig.body.add(dot);
  });
  const belt = torus(0.198, 0.033, '#d9dbde', grey);
  belt.position.y = 0.462;
  belt.rotation.x = Math.PI / 2;
  rig.body.add(belt);
  const buckle = box(0.075, 0.06, 0.028, '#aeb2b8', grey);
  buckle.position.set(0, 0.462, 0.2);
  rig.body.add(buckle);

  [rig.legL, rig.legR].forEach((leg) => {
    const pad = ball(0.088, '#e6e5dd', 1, 0.9, 1.05, white);
    pad.position.set(0, -0.23, 0.03);
    leg.add(pad);
    const boot = capsule(0.085, 0.11, '#c9ccd1', grey);
    boot.position.y = -0.315;
    leg.add(boot);
  });
  [rig.armL, rig.armR].forEach((arm) => {
    const glove = ball(0.084, '#c9ccd1', 1, 0.98, 1, grey);
    glove.position.set(0, -0.30, 0.012);
    arm.add(glove);
    const ring = torus(0.072, 0.018, '#b9bcc2', grey);
    ring.position.y = -0.245;
    ring.rotation.x = Math.PI / 2;
    arm.add(ring);
  });

  // Life-support pack.
  const pack = box(0.34, 0.36, 0.17, '#eeece4', white);
  pack.position.set(0, 0.66, -0.225);
  rig.body.add(pack);
  [-1, 1].forEach((side) => {
    const tank = cyl(0.045, 0.045, 0.26, '#cfd2d5', grey, 14);
    tank.position.set(side * 0.1, 0.66, -0.325);
    rig.body.add(tank);
  });

  const head = rig.head;
  hairCap(head, '#3b2b22');
  addFace(head, { mouth: 'smile', blush: true, brow: '#3b2b22' });

  // Glass dome.
  const domeMat = new THREE.MeshPhysicalMaterial({
    color: '#e6f7ff', roughness: 0.06, metalness: 0, transparent: true,
    opacity: 0.34, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.05
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.345, 26, 20), domeMat);
  dome.position.y = 0.02;
  head.add(dome);
  const shine = ball(0.1, '#ffffff', 1.35, 0.7, 0.32, { rough: 0.15, opacity: 0.45 });
  shine.position.set(-0.13, 0.14, 0.235);
  head.add(shine);
  const collar = torus(0.3, 0.055, '#f1efe7', white);
  collar.position.y = -0.235;
  collar.rotation.x = Math.PI / 2;
  head.add(collar);
  const rim = torus(0.20, 0.024, '#b9bec4', grey);
  rim.position.set(0, 0.01, 0.285);
  head.add(rim);
  [-1, 1].forEach((side) => {
    const pod = cyl(0.062, 0.062, 0.075, '#d3d6d9', grey, 14);
    pod.position.set(side * 0.325, 0.01, 0);
    pod.rotation.z = Math.PI / 2;
    head.add(pod);
    const dot = cyl(0.026, 0.026, 0.016, '#f0a52c', { rough: 0.4 }, 12);
    dot.position.set(side * 0.365, 0.01, 0);
    dot.rotation.z = Math.PI / 2;
    head.add(dot);
  });

  return rig;
}

/* ══════════════════════════════════════════════════════════════
   ROBOT
   ══════════════════════════════════════════════════════════════ */
function buildRobot(){
  const rig = buildBase({
    skin: '#a9aeb5', shirt: '#a9aeb5', hip: '#8e949c', shoe: '#7b818a', legSkin: '#9aa0a8',
    core: false, boxy: true
  });
  const steel = { rough: 0.42, metal: 0.35 };
  const dark = { rough: 0.5, metal: 0.3 };

  // Boxier torso with a vented chest plate.
  const waist = box(0.32, 0.16, 0.24, '#8e949c', steel);
  waist.position.y = 0.46;
  rig.body.add(waist);
  const chest = box(0.42, 0.36, 0.3, '#a9aeb5', steel);
  chest.position.y = 0.66;
  rig.body.add(chest);
  const neck = cyl(0.11, 0.11, 0.08, '#8e949c', steel, 12);
  neck.position.y = 0.86;
  rig.body.add(neck);
  const plate = box(0.24, 0.16, 0.03, '#8f959d', steel);
  plate.position.set(0, 0.6, 0.14);
  rig.body.add(plate);
  for (let i = 0; i < 3; i++){
    const vent = box(0.19, 0.018, 0.014, '#6f757e', dark);
    vent.position.set(0, 0.635 - i * 0.033, 0.158);
    rig.body.add(vent);
  }
  [-1, 1].forEach((side) => {
    const rivet = cyl(0.022, 0.022, 0.02, '#7b818a', steel, 12);
    rivet.position.set(side * 0.135, 0.78, 0.135);
    rivet.rotation.x = Math.PI / 2;
    rig.body.add(rivet);
  });

  // Jointed tube arms.
  [rig.armL, rig.armR].forEach((arm) => {
    const joint = ball(0.07, '#8e949c', 1, 1, 1, steel);
    joint.position.y = -0.02;
    arm.add(joint);
    const elbow = ball(0.068, '#8e949c', 1, 1, 1, steel);
    elbow.position.y = -0.265;
    arm.add(elbow);
  });

  const head = rig.head;
  head.children.length = 0;   // replace the human head with a robot head
  const skull = box(0.44, 0.38, 0.36, '#b7bcc2', steel);
  skull.position.y = 0.02;
  head.add(skull);
  const jaw = box(0.3, 0.08, 0.3, '#9aa0a8', steel);
  jaw.position.y = -0.16;
  head.add(jaw);
  // Face screen.
  const screen = box(0.36, 0.26, 0.03, '#c9ced4', { rough: 0.3, metal: 0.2 });
  screen.position.set(0, 0.03, 0.18);
  head.add(screen);
  [-1, 1].forEach((side) => {
    const eye = ball(0.082, '#22262d', 1, 1, 0.45, { rough: 0.25 });
    eye.position.set(side * 0.1, 0.06, 0.2);
    head.add(eye);
    const glint = ball(0.02, '#ffffff');
    glint.position.set(side * 0.1 + 0.022, 0.083, 0.232);
    head.add(glint);
    const ear = cyl(0.072, 0.072, 0.07, '#93999f', steel, 14);
    ear.position.set(side * 0.245, 0.02, 0);
    ear.rotation.z = Math.PI / 2;
    head.add(ear);
  });
  for (let i = 0; i < 3; i++){
    const slot = box(0.19, 0.022, 0.016, '#6f757e', dark);
    slot.position.set(0, -0.05 - i * 0.032, 0.198);
    head.add(slot);
  }
  const antenna = cyl(0.014, 0.018, 0.17, '#8b9199', steel, 10);
  antenna.position.set(0, 0.29, 0);
  head.add(antenna);
  const bulb = ball(0.055, '#e2483f', 1, 1, 1, { rough: 0.35, emissive: '#e2483f', emissiveIntensity: 0.35 });
  bulb.position.set(0, 0.39, 0);
  head.add(bulb);

  return rig;
}

/* ══════════════════════════════════════════════════════════════
   ZOMBIE
   ══════════════════════════════════════════════════════════════ */
function buildZombie(){
  const rig = buildBase({
    skin: '#8cbd52', shirt: '#4f7f49', hip: '#3c5c38', shoe: '#33472f', legSkin: '#8cbd52'
  });

  // Messy swamp hair: short leaves leaning outward, not a spiked crown.
  const spikes = [
    [0, 0.26, 0.08, 0.075, 0.15, 0], [-0.13, 0.25, 0.06, 0.07, 0.14, -0.35],
    [0.13, 0.25, 0.06, 0.07, 0.14, 0.35], [-0.22, 0.18, 0.02, 0.065, 0.12, -0.75],
    [0.22, 0.18, 0.02, 0.065, 0.12, 0.75], [-0.1, 0.26, -0.1, 0.06, 0.13, -0.25],
    [0.1, 0.26, -0.1, 0.06, 0.13, 0.25], [0, 0.22, 0.2, 0.06, 0.11, 0],
    [-0.18, 0.22, -0.14, 0.055, 0.11, -0.5], [0.18, 0.22, -0.14, 0.055, 0.11, 0.5]
  ];
  spikes.forEach(([x, y, z, r, h, tilt]) => {
    const spike = cone(r, h, '#3f7a37', { rough: 0.92 }, 7);
    spike.position.set(x, y, z);
    spike.rotation.z = tilt;
    spike.rotation.x = -z * 1.4;
    rig.head.add(spike);
  });

  addFace(rig.head, {
    mouth: 'open', teeth: true, brow: '#2a4a26', browTilt: -0.22,
    eyeR: 0.056, blush: false, eyeY: 0.012
  });

  // Torn shirt badge.
  const badge = box(0.075, 0.11, 0.02, '#3f86d6', { rough: 0.5 });
  badge.position.set(0.11, 0.7, 0.19);
  badge.rotation.z = 0.2;
  rig.body.add(badge);
  const badge2 = box(0.05, 0.06, 0.018, '#ffe45c', { rough: 0.5 });
  badge2.position.set(0.095, 0.72, 0.2);
  badge2.rotation.z = 0.6;
  rig.body.add(badge2);

  // Bare, slightly uneven arms.
  [rig.armL, rig.armR].forEach((arm, i) => {
    arm.rotation.z = (i ? 1 : -1) * 0.12;
  });

  return rig;
}

/* ══════════════════════════════════════════════════════════════
   PRINCESS
   ══════════════════════════════════════════════════════════════ */
function buildPrincess(){
  const rig = buildBase({
    skin: '#ffcb9f', shirt: '#ff9ec4', hip: '#ff9ec4', shoe: '#e2628f', legSkin: '#ffcb9f'
  });
  const pink = { rough: 0.72 };
  const white = { rough: 0.7 };

  // Ball gown: a wide skirt hiding the legs, with a white apron front.
  const skirt = cyl(0.225, 0.44, 0.5, '#ff9ec4', pink, 26);
  skirt.position.y = 0.3;
  rig.body.add(skirt);
  const hem = torus(0.428, 0.035, '#ffd6e6', white);
  hem.position.y = 0.058;
  hem.rotation.x = Math.PI / 2;
  rig.body.add(hem);
  const apron = mesh(
    new THREE.CylinderGeometry(0.2, 0.405, 0.46, 26, 1, true, -0.86, 1.72),
    '#fff6f7',
    { rough: 0.72, side: THREE.DoubleSide }
  );
  apron.position.set(0, 0.32, 0.008);
  rig.body.add(apron);
  const apronHem = torus(0.398, 0.018, '#ffe7ef', white, 1.7);
  apronHem.position.y = 0.1;
  apronHem.rotation.set(Math.PI / 2, 0, -Math.PI / 2 - 0.86);
  rig.body.add(apronHem);
  const bodice = capsule(0.19, 0.10, '#ff92bb', pink);
  bodice.position.y = 0.66;
  rig.body.add(bodice);
  const sash = torus(0.192, 0.028, '#fff2f6', white);
  sash.position.y = 0.545;
  sash.rotation.x = Math.PI / 2;
  rig.body.add(sash);
  const bow = ball(0.055, '#fff2f6', 1, 0.8, 0.5, white);
  bow.position.set(0, 0.545, 0.2);
  rig.body.add(bow);

  // Puff sleeves.
  [-1, 1].forEach((side) => {
    const puff = ball(0.115, '#fff4f6', 1, 1, 1, white);
    puff.position.set(side * 0.215, 0.79, 0);
    rig.body.add(puff);
  });
  [rig.armL, rig.armR].forEach((arm) => {
    const glove = ball(0.077, '#fff4f6', 1, 0.98, 1, white);
    glove.position.set(0, -0.302, 0.012);
    arm.add(glove);
  });

  const head = rig.head;
  // Long golden hair.
  const hair = hairCap(head, '#f7c95f');
  hair.scale.set(1.05, 0.82, 1.05);
  const backHair = ball(0.26, '#f7c95f', 1.02, 1.3, 0.82, { rough: 0.92 });
  backHair.position.set(0, -0.19, -0.16);
  head.add(backHair);
  [-1, 1].forEach((side) => {
    const lock = capsule(0.075, 0.24, '#f7c95f', { rough: 0.92 });
    lock.position.set(side * 0.245, -0.13, 0.06);
    lock.rotation.z = side * 0.12;
    head.add(lock);
  });

  addFace(head, { mouth: 'smile', brow: '#c79a4e', browTilt: 0.02, eyeR: 0.055 });

  // Gold crown.
  const band = torus(0.175, 0.028, '#ffcf4a', { rough: 0.3, metal: 0.65 });
  band.position.y = 0.435;
  band.rotation.x = Math.PI / 2;
  head.add(band);
  for (let i = 0; i < 5; i++){
    const a = (i / 5) * Math.PI * 2;
    const spike = cone(0.038, 0.12, '#ffcf4a', { rough: 0.3, metal: 0.65 }, 10);
    spike.position.set(Math.cos(a) * 0.175, 0.505, Math.sin(a) * 0.175);
    head.add(spike);
  }
  const gem = ball(0.032, '#ff5c8a', 1, 1, 0.7, { rough: 0.25 });
  gem.position.set(0, 0.44, 0.178);
  head.add(gem);

  return rig;
}

/* ══════════════════════════════════════════════════════════════
   PUBLIC API
   ══════════════════════════════════════════════════════════════ */
const BUILDERS = {
  pirate: buildPirate,
  astronaut: buildAstronaut,
  robot: buildRobot,
  zombie: buildZombie,
  princess: buildPrincess
};

export function createHeroRig(id, height = 1.42){
  const build = BUILDERS[id] || BUILDERS.pirate;
  const rig = build();
  rig.swing.scale.setScalar(height / NATURAL_HEIGHT);
  rig.mode = 'idle';
  rig.t = Math.random() * 6;
  rig.blend = 0;
  rig.hitT = 1;
  rig.height = height;
  return rig;
}

export function setHeroMode(rig, mode){
  if (!rig) return;
  if (rig.mode === mode && mode !== 'hit') return;
  rig.mode = mode;
  if (mode === 'hit') rig.hitT = 0;
}

export function updateHeroRig(rig, dt){
  if (!rig) return;
  rig.t += dt;
  const wantRun = rig.mode === 'run' ? 1 : 0;
  rig.blend += (wantRun - rig.blend) * Math.min(1, dt * 8.5);
  const b = rig.blend;
  const phase = rig.t * (7.5 + b * 4);
  const swing = Math.sin(phase);
  const swing2 = Math.sin(phase * 2);

  rig.legL.rotation.x = swing * 0.9 * b;
  rig.legR.rotation.x = -swing * 0.9 * b;
  rig.armL.rotation.x = -swing * 0.72 * b;
  rig.armR.rotation.x = swing * 0.72 * b;

  if (rig.mode === 'cheer'){
    const hop = Math.abs(Math.sin(rig.t * 4.6));
    rig.body.position.y = hop * 0.17;
    rig.body.rotation.x = 0;
    rig.armL.rotation.z = -2.15;
    rig.armR.rotation.z = 2.15;
    rig.armL.rotation.x = -0.35 + Math.sin(rig.t * 9) * 0.18;
    rig.armR.rotation.x = -0.35 - Math.sin(rig.t * 9) * 0.18;
    rig.head.rotation.z = Math.sin(rig.t * 6) * 0.09;
    rig.head.rotation.x = -0.08;
  } else {
    rig.body.position.y = Math.abs(swing2) * 0.055 * b + Math.sin(rig.t * 2.0) * 0.012 * (1 - b);
    rig.body.rotation.x = 0.12 * b;
    const spread = 0.1 + 0.06 * (1 - b) + Math.sin(rig.t * 1.7) * 0.03 * (1 - b);
    rig.armL.rotation.z = -spread;
    rig.armR.rotation.z = spread;
    rig.head.rotation.z = Math.sin(rig.t * 1.25) * 0.035 * (1 - b);
    rig.head.rotation.x = -0.07 * b;
  }

  if (rig.hitT < 1){
    rig.hitT = Math.min(1, rig.hitT + dt * 2.4);
    const k = 1 - rig.hitT;
    rig.body.rotation.z = Math.sin(rig.hitT * 26) * 0.16 * k;
    rig.body.position.y += Math.sin(rig.hitT * Math.PI) * 0.04;
  } else {
    rig.body.rotation.z *= 0.82;
  }
}

export function disposeHeroRig(rig){
  if (!rig || !rig.root) return;
  rig.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
}
