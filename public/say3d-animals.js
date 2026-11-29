import * as THREE from '/vendor/three.module.js';
import {
  PI, clamp01, lerp, rnd,
  M, SPH, BOX, CYL, CONE, TOR, CAP, TUBE, mesh, grp, shade
} from './say3d-kit.js';

/* ============================================================
   shared anatomy helpers
   ============================================================ */

function eyesOn(head, hr, o = {}) {
  const ex = o.eyeX != null ? o.eyeX : hr * .5;
  const ey = o.eyeY != null ? o.eyeY : hr * .2;
  const ez = o.eyeZ != null ? o.eyeZ : hr * .8;
  const er = o.eyeR || hr * .19;
  [-1, 1].forEach(s => {
    head.add(mesh(SPH(er), M(0xfdfbf3, { roughness: .22 }), s * ex, ey, ez));
    head.add(mesh(SPH(er * .56), M(o.pupil || 0x141b24, { roughness: .1 }), s * ex, ey, ez + er * .58));
  });
}

function earPair(head, kind, hr, skin, dark) {
  [-1, 1].forEach(s => {
    if (kind === 'pointy') {
      const e = mesh(CONE(hr * .3, hr * .6, 12), skin, s * hr * .56, hr * .8, -.02);
      e.rotation.z = s * -.2; head.add(e);
      const inner = mesh(CONE(hr * .17, hr * .38, 10), M(0xdf9f96, { roughness: .9 }), s * hr * .56, hr * .76, hr * .08);
      inner.rotation.z = s * -.2; head.add(inner);
    } else if (kind === 'round') {
      const e = mesh(SPH(hr * .32), skin, s * hr * .74, hr * .56, -.04);
      e.scale.set(.72, 1, .4); head.add(e);
      head.add(mesh(SPH(hr * .16), M(0xdfa99c, { roughness: .9 }), s * hr * .74, hr * .56, hr * .06));
    } else if (kind === 'floppy') {
      const e = grp(head, s * hr * .62, hr * .34, -.02);
      const m = mesh(SPH(hr * .4), dark, 0, -hr * .34, 0);
      m.scale.set(.4, 1.2, .48);
      e.add(m); e.rotation.z = s * .26;
    } else if (kind === 'long') {
      const e = mesh(CAP(hr * .18, hr * 1.3), skin, s * hr * .32, hr * 1.28, 0);
      e.rotation.z = s * .12; head.add(e);
      head.add(mesh(CAP(hr * .1, hr * 1.05), M(0xffb3c3), s * hr * .32, hr * 1.28, hr * .06));
    } else if (kind === 'side') {
      const e = mesh(SPH(hr * .36), skin, s * hr * .9, hr * .3, 0);
      e.scale.set(1.1, .44, .58); e.rotation.z = s * .34; head.add(e);
    } else if (kind === 'big') {
      // big flappy fan ear, hinged high on the skull and cupped forward
      const e = mesh(SPH(hr * 1.02), skin, s * hr * .84, hr * .08, -.06);
      e.scale.set(.1, 1.16, .9);
      e.rotation.z = s * .28; e.rotation.y = s * -.52; e.rotation.x = -.12;
      head.add(e);
      const inner = mesh(SPH(hr * .78), M(0xbf8f96, { roughness: .95 }), s * hr * .81, hr * .08, hr * .01);
      inner.scale.set(.07, 1.05, .84);
      inner.rotation.z = s * .28; inner.rotation.y = s * -.52; inner.rotation.x = -.12;
      head.add(inner);
      // lobe tying the ear into the skull so nothing floats
      head.add(mesh(SPH(hr * .3), skin, s * hr * .66, hr * .26, -.02));
    } else if (kind === 'tiny') {
      head.add(mesh(SPH(hr * .2), dark, s * hr * .68, hr * .7, 0));
    }
  });
}

function horns(head, hr, color, curve) {
  const mat = M(color || 0xe8dcc6, { roughness: .45 });
  [-1, 1].forEach(s => {
    if (curve) {
      // long ridged horn sweeping up and back over the skull
      const h = mesh(CONE(hr * .11, hr * 1.55, 10), mat, s * hr * .38, hr * 1.0, hr * .04);
      h.rotation.z = s * 1.22; h.rotation.x = -.78;
      head.add(h);
    } else {
      const h = mesh(CONE(hr * .14, hr * .5, 10), mat, s * hr * .42, hr * 1.02, hr * .1);
      h.rotation.z = s * .55;
      head.add(h);
    }
  });
}
/* ============================================================
   quadruped skeleton: chest + rump + neck + jointed legs
   ============================================================ */

function quadruped(o) {
  const g = new THREE.Group();
  const skin = M(o.color, { roughness: .84 });
  const bellyMat = M(o.belly || shade(o.color, 1.17), { roughness: .9 });
  const dark = M(o.dark || shade(o.color, .74), { roughness: .88 });
  const legMat = M(o.legColor || shade(o.color, .96), { roughness: .88 });
  const bw = o.bw || .5, bh = o.bh || .44, bl = o.bl || .95;
  const legH = o.legH || .48, legR = o.legR || .075;

  const torso = new THREE.Group();
  torso.position.y = legH + bh * .9;
  g.add(torso);

  const bodyH = bh * .86;
  // one continuous barrel surface: round rump, slim waist, deep chest
  const prof = [];
  const PN = 30;
  for (let i = 0; i <= PN; i++) {
    const t = i / PN;
    const shut = Math.pow(Math.sin(PI * t), .34);
    let rr = 1;
    rr += .09 * Math.exp(-Math.pow((t - .18) / .22, 2));
    rr -= .15 * Math.exp(-Math.pow((t - .52) / .19, 2));
    rr += .12 * Math.exp(-Math.pow((t - .82) / .2, 2));
    prof.push(new THREE.Vector2(Math.max(.004, rr * shut), (t - .5) * bl));
  }
  const bodyGeo = new THREE.LatheGeometry(prof, 28);
  bodyGeo.rotateX(PI / 2);
  const bodyMesh = mesh(bodyGeo, skin, 0, 0, 0);
  bodyMesh.scale.set(bw, bodyH, 1);
  torso.add(bodyMesh);
  // shoulder mass so the neck grows out of the chest instead of sitting on it
  const withers = mesh(SPH(1), skin, 0, bodyH * .04, bl * .42);
  withers.scale.set(bw * .82, bodyH * .86, bl * .21);
  torso.add(withers);
  // paler underside, tucked so only a soft pale band shows under the ribs
  const belly = mesh(SPH(1), bellyMat, 0, -bodyH * .58, -bl * .02);
  belly.scale.set(bw * .7, bodyH * .3, bl * .34); belly.castShadow = false; torso.add(belly);

  const legs = [];
  const track = o.track || bw * .58;
  const fz = bl * .34, bz = -bl * .34;
  [[-1, fz, true], [1, fz, true], [-1, bz, false], [1, bz, false]].forEach(p => {
    const s = p[0], z = p[1], front = p[2];
    const hip = grp(g, s * track, legH - .01, z);
    const thigh = mesh(SPH(1), skin, 0, legH * .1, 0);
    thigh.scale.set(legR * 2.1, legH * .38, legR * 2.2);
    thigh.castShadow = false;
    hip.add(thigh);
    const up = legH * .52, lo = legH * .4;
    hip.add(mesh(CAP(legR * 1.05, up), legMat, 0, -up * .5, 0));
    hip.add(mesh(CYL(legR * 1.02, legR * .84, up * .55, 10), legMat, 0, -up * .62, 0));
    const knee = grp(hip, 0, -up, 0);
    knee.add(mesh(SPH(legR * .95), legMat, 0, 0, 0));
    knee.add(mesh(CAP(legR * .72, lo), legMat, 0, -lo * .5, 0));
    if (o.hoof) {
      knee.add(mesh(CYL(legR * .82, legR * 1.0, legH * .09, 12), M(o.hoof, { roughness: .55 }), 0, -lo - legH * .045, 0));
    } else {
      const pawH = legH * .1;
      const paw = mesh(SPH(legR), legMat, 0, -lo - pawH * .4, legR * .4);
      paw.scale.set(1.2, .66, 1.6); knee.add(paw);
      for (let t = -1; t <= 1; t++) {
        knee.add(mesh(SPH(legR * .3), dark, t * legR * .55, -lo - pawH * .34, legR * 1.2));
      }
    }
    legs.push({ hip, knee, front });
  });

  const hr = o.headR || .26;
  const neckLen = o.neckLen != null ? o.neckLen : hr * .9;
  const neck = grp(torso, 0, o.neckY != null ? o.neckY : bh * .48, bl * .46);
  neck.rotation.x = o.neckTilt != null ? o.neckTilt : -.25;
  neck.add(mesh(CAP(o.neckR || bw * .6, neckLen), skin, 0, neckLen * .42, 0));

  const head = grp(neck, 0, neckLen * .86, 0);
  head.rotation.x = -neck.rotation.x + (o.headTilt || 0);

  const skull = mesh(SPH(hr), skin);
  skull.scale.set(1, o.headH || 1, o.headL || 1.06); head.add(skull);

  const sn = o.snout != null ? o.snout : hr * .6;
  const snoutZ = hr * (o.headL || 1.06) * (o.snoutOut || .72);
  const snout = mesh(SPH(sn), M(o.snoutColor || shade(o.color, 1.1), { roughness: .84 }), 0, -hr * (o.snoutDrop || .2), snoutZ);
  snout.scale.set(o.snoutW || .92, o.snoutH || .7, o.snoutL || 1.0);
  head.add(snout);

  if (o.nose !== false) {
    const nr = o.noseR || sn * .17;
    [-1, 1].forEach(s => head.add(mesh(SPH(nr), M(0x2a1d21, { roughness: .35 }), s * sn * .34, -hr * (o.snoutDrop || .2) + sn * .18, snoutZ + sn * .82)));
  }
  eyesOn(head, hr, o.eyes || {});

  const jaw = grp(head, 0, -hr * .44, hr * .16);
  const mouth = mesh(SPH(hr * .44), M(0x5e1f28, { roughness: .7 }), 0, 0, hr * .3);
  mouth.scale.set(.64, .32, .54); jaw.add(mouth);
  if (o.teeth) {
    [-1, 1].forEach(s => jaw.add(mesh(BOX(hr * .07, hr * .12, hr * .05), M(0xf8f4e8, { roughness: .3 }), s * hr * .18, hr * .16, hr * .5)));
  }

  if (o.ears) earPair(head, o.ears, hr, skin, dark);
  if (o.horns) horns(head, hr, o.hornColor, o.horns === 'curve');

  const tail = grp(torso, 0, bh * .26, -bl * .56);
  const tailParts = [];
  const tt = o.tail || 'tuft';
  if (tt === 'tuft') {
    const s1 = grp(tail, 0, 0, 0);
    s1.add(mesh(CAP(hr * .07, bl * .34), legMat, 0, bl * .17, 0));
    s1.add(mesh(SPH(hr * .18), dark, 0, bl * .35, 0));
    tailParts.push(s1);
  } else if (tt === 'dock') {
    const s1 = grp(tail, 0, 0, 0);
    s1.add(mesh(CAP(hr * .09, bl * .2), legMat, 0, bl * .1, 0));
    for (let i = 0; i < 7; i++) {
      const a = (i / 6 - .5) * .6;
      const strand = mesh(CAP(hr * .055, bl * .44), M(o.tailColor || 0x2f2118, { roughness: .95 }), a * hr * 1.1, -bl * .3, -bl * .1);
      strand.rotation.x = -.3; strand.rotation.z = a * .55;
      s1.add(strand);
    }
    tailParts.push(s1);
  } else if (tt === 'long') {
    const s1 = grp(tail, 0, 0, 0);
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, bl * .04, -bl * .22),
      new THREE.Vector3(0, bl * .2, -bl * .34),
      new THREE.Vector3(0, bl * .4, -bl * .3),
      new THREE.Vector3(0, bl * .48, -bl * .12)
    ]);
    s1.add(mesh(TUBE(c.getPoints(12), hr * .1, 26), legMat));
    s1.add(mesh(SPH(hr * .13), dark, 0, bl * .48, -bl * .12));
    tailParts.push(s1);
  } else if (tt === 'upright') {
    const s1 = grp(tail, 0, 0, 0);
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, bl * .08, -bl * .14),
      new THREE.Vector3(0, bl * .24, -bl * .08),
      new THREE.Vector3(0, bl * .36, bl * .08)
    ]);
    s1.add(mesh(TUBE(c.getPoints(10), hr * .085, 20), M(o.tailColor || legMat.color, { roughness: .88 })));
    tailParts.push(s1);
  } else if (tt === 'bush') {
    const s1 = grp(tail, 0, 0, 0);
    s1.add(mesh(SPH(hr * .3), M(o.tailColor || 0xfffdf7, { roughness: .95 }), 0, bl * .08, -bl * .12));
    tailParts.push(s1);
  } else if (tt === 'tiny') {
    const s1 = grp(tail, 0, 0, 0);
    s1.add(mesh(SPH(hr * .13), dark, 0, bl * .05, -bl * .05));
    tailParts.push(s1);
  }

  return { group: g, torso, torsoY: torso.position.y, body: bodyMesh, legs, head, hr, jaw, tail, tailParts, neck, neckLen, belly, bodyH, bw, bh, bl, legH, skin, dark };
}

/* ============================================================
   movement library (all take the rig b, ctx, progress 0..1)
   ============================================================ */

const legsSwing = (b, amp, k, freq) => {
  b.legs.forEach((l, i) => {
    const ph = i < 2 ? 0 : PI;
    l.hip.rotation.x = Math.sin(k * PI * freq + ph) * amp;
    l.knee.rotation.x = Math.max(0, Math.sin(k * PI * freq + ph + .7)) * amp * .8;
  });
};

function gallop(b, ctx, p, dir = -1, dist = 1.6) {
  const k = clamp01(p);
  b.group.position.x = dir * k * dist;
  b.group.position.y = Math.abs(Math.sin(k * PI * 5)) * .09;
  legsSwing(b, .95, k, 5);
  b.torso.rotation.x = -.06 + Math.sin(k * PI * 5) * .04;
  b.head.rotation.x = .16 + Math.sin(k * PI * 5) * .06;
  b.tailParts.forEach((t, i) => { t.rotation.x = .5 + Math.sin(k * PI * 5 + i) * .12; });
  if (k < .85) ctx.puff([dir * .5, .05, -.2], 0xd9c6a6, 2, { speed: .8, size: .08, grav: .45 });
}

function walk(b, p) {
  const k = clamp01(p);
  b.group.position.x = k * 1.1;
  legsSwing(b, .42, k, 3);
  b.torso.position.y = b.torsoY + Math.abs(Math.sin(k * PI * 3)) * .03;
  b.torso.rotation.z = Math.sin(k * PI * 3) * .03;
}

function stomp(b, ctx, p) {
  const k = clamp01(p);
  const lift = Math.sin(clamp01(k * .55) * PI);
  b.group.position.y = lift * .3;
  b.group.rotation.x = -lift * .12;
  b.legs.filter(l => l.front).forEach(l => { l.hip.rotation.x = -lift * .5; l.knee.rotation.x = lift * .8; });
  if (k > .55 && k < .62) {
    b.group.position.y = 0;
    ctx.ring([0, .05, 0], 0xffffff, .8, .95);
    ctx.puff([0, .06, .25], 0xd9c9ab, 12, { speed: 2, grav: .7 });
  }
  if (k > .62) b.head.rotation.x = -.18;
}

function roar(b, ctx, p) {
  const k = clamp01(p);
  const e = Math.sin(clamp01(k * 1.15) * PI);
  b.head.rotation.x = -e * .55;
  b.jaw.rotation.x = e * .75;
  b.torso.rotation.x = -e * .12;
  b.group.position.y = e * .05;
  b.legs.forEach((l, i) => { l.hip.rotation.x = (i % 2 ? 1 : -1) * e * .18; });
  if (k < .1) {
    const hz = b.head.getWorldPosition(new THREE.Vector3());
    ctx.ring([0, hz.y - .1, 0], 0xffcf5c, .35, .9);
    ctx.puff([0, hz.y, .4], 0xffd68a, 8, { speed: 1.1 });
  }
}

function moo(b, ctx, p) {
  const k = clamp01(p);
  const e = Math.sin(k * PI);
  b.head.rotation.x = e * .28;
  b.jaw.rotation.x = e * .5;
  if (k < .12) ctx.ring([0, 1.0, 0], 0xffe2a8, .3, .85);
}

function pounce(b, ctx, p) {
  const k = clamp01(p);
  const e = Math.sin(clamp01(k * 1.1) * PI);
  b.group.position.z = e * .9;
  b.group.position.y = Math.sin(clamp01(k * 1.15) * PI) * .5;
  b.group.rotation.x = -e * .2;
  b.legs.filter(l => l.front).forEach(l => { l.hip.rotation.x = -e * .85; l.knee.rotation.x = e * .5; });
  b.legs.filter(l => !l.front).forEach(l => { l.hip.rotation.x = e * .7; l.knee.rotation.x = e * .4; });
  b.jaw.rotation.x = e * .45;
}

function hop(b, p) {
  const k = clamp01(p);
  const arc = Math.abs(Math.sin(k * PI * 2.2));
  b.group.position.y = arc * .6;
  b.group.position.z = k * .45;
  b.legs.forEach(l => { l.hip.rotation.x = -arc * .5; l.knee.rotation.x = arc * .8; });
  const sq = 1 + Math.sin(k * PI * 4.4) * .07;
  b.torso.scale.set(1 / sq, sq, 1 / sq);
}

function bark(b, ctx, p) {
  const k = clamp01(p);
  b.group.position.y = Math.abs(Math.sin(k * PI * 2)) * .2;
  b.head.rotation.z = Math.sin(k * PI * 4) * .14;
  b.head.rotation.x = -Math.abs(Math.sin(k * PI * 3)) * .2;
  b.jaw.rotation.x = Math.abs(Math.sin(k * PI * 3)) * .5;
  legsSwing(b, .18, k, 2);
  if (k < .18) ctx.ring([0, 1.0, .2], 0xbfe4ff, .25, .7);
}

function pop(b, p) {
  const e = Math.sin(clamp01(p) * PI);
  b.group.position.y = e * .28;
  b.head.rotation.z = Math.sin(clamp01(p) * PI * 2) * .16;
}

function animalModel(b, acts, focusOverride, extra = {}) {
  // every creature is shown on a three-quarter turn: the game camera is almost
  // head-on, and a straight-on barrel body reads as a shapeless blob
  const pivot = new THREE.Group();
  pivot.rotation.y = -.52;
  pivot.add(b.group);
  const box = new THREE.Box3().setFromObject(b.group);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const focus = focusOverride || {
    y: Math.max(.7, center.y),
    z: Math.max(2.7, Math.max(size.y, size.x, size.z) * 1.45 + 1.2),
    look: Math.max(.15, box.min.y + size.y * .46)
  };
  return {
    group: pivot,
    focus,
    acts,
    reset() {
      b.group.position.set(0, 0, 0);
      b.group.rotation.set(0, 0, 0);
      b.group.scale.setScalar(1);
      b.torso.position.y = b.torsoY;
      b.torso.rotation.set(0, 0, 0);
      b.torso.scale.setScalar(1);
      b.head.rotation.set(0, 0, 0);
      b.jaw.rotation.x = 0;
      b.legs.forEach(l => { l.hip.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); });
      b.tailParts.forEach(t => t.rotation.set(0, 0, 0));
      if (extra.reset) extra.reset();
    },
    idle(t) {
      b.torso.position.y = b.torsoY + Math.sin(t * 2.1) * .012;
      b.head.rotation.y = Math.sin(t * .75) * .18;
      b.head.rotation.x = Math.sin(t * 1.25) * .045;
      b.tailParts.forEach((s, i) => { s.rotation.y = Math.sin(t * 2.4 + i * .5) * .16; });
      b.legs.forEach((l, i) => { l.hip.rotation.z = Math.sin(t * 1.3 + i) * .012; });
      if (extra.idle) extra.idle(t);
    }
  };
}

/* ============================================================
   birds
   ============================================================ */

function bird(o) {
  const g = new THREE.Group();
  const bodyY = o.bodyY || .5;
  const feather = M(o.color, { roughness: .82 });
  const body = mesh(SPH(1), feather, 0, bodyY, 0);
  body.scale.set(o.bw || .3, o.bh || .3, o.bl || .38);
  g.add(body);
  const breast = mesh(SPH(1), M(o.breast || shade(o.color, 1.18), { roughness: .85 }), 0, bodyY - (o.bh || .3) * .18, (o.bl || .38) * .3);
  breast.scale.set((o.bw || .3) * .8, (o.bh || .3) * .62, (o.bl || .38) * .55);
  breast.castShadow = false; g.add(breast);

  const hr = o.headR || .15;
  const neck = grp(g, 0, bodyY + (o.bh || .3) * .78, (o.bl || .38) * .5);
  neck.rotation.x = o.neckTilt != null ? o.neckTilt : .1;
  neck.add(mesh(CAP(hr * .82, (o.neckLen || hr * 1.5)), feather, 0, hr * .5, 0));
  const head = grp(neck, 0, (o.neckLen || hr * 1.5) * .82, 0);
  const skull = mesh(SPH(hr), M(o.headColor || o.color, { roughness: .82 }));
  skull.scale.set(1, o.headH || 1, o.headL || 1);
  head.add(skull);

  eyesOn(head, hr, { eyeX: hr * .58, eyeY: hr * .16, eyeZ: hr * .62, eyeR: hr * .2 });

  const beakType = o.beakType || 'cone';
  const beakMat = M(o.beak || 0xf0a83c, { roughness: .4, metalness: .05 });
  if (beakType === 'hooked') {
    const upper = mesh(CONE(hr * .34, hr * .62, 12), beakMat, 0, -hr * .05, hr * .78);
    upper.rotation.x = PI * .62; head.add(upper);
    const hook = mesh(SPH(hr * .2), beakMat, 0, -hr * .38, hr * 1.02);
    hook.scale.set(1, 1.1, .9); head.add(hook);
    const lower = mesh(CONE(hr * .22, hr * .3, 10), M(shade(o.beak || 0xf0a83c, .82), { roughness: .45 }), 0, -hr * .34, hr * .72);
    lower.rotation.x = PI * .55; head.add(lower);
  } else if (beakType === 'flat') {
    const bill = mesh(SPH(hr * .5), beakMat, 0, -hr * .18, hr * .82);
    bill.scale.set(1, .38, 1.35); head.add(bill);
  } else {
    const beak = mesh(CONE(hr * .34, hr * .7, 10), beakMat, 0, -hr * .08, hr * .8);
    beak.rotation.x = PI * .5; head.add(beak);
  }

  if (o.crest) {
    for (let i = 0; i < 3; i++) {
      const f = mesh(CONE(hr * .14, hr * .5, 6), M(o.crestColor || 0xffc93c, { roughness: .5 }), (i - 1) * hr * .16, hr * .95, -.04);
      f.rotation.z = (i - 1) * .3; f.rotation.x = -.25; head.add(f);
    }
  }
  if (o.comb) {
    head.add(mesh(SPH(hr * .22), M(0xe23b3b, { roughness: .5 }), 0, hr * .92, hr * .1));
    head.add(mesh(SPH(hr * .18), M(0xe23b3b, { roughness: .5 }), 0, hr * .82, -hr * .18));
    const wattle = mesh(SPH(hr * .14), M(0xe23b3b, { roughness: .5 }), 0, -hr * .75, hr * .6);
    wattle.scale.set(.7, 1.1, .7); head.add(wattle);
  }

  const wings = [];
  const bwf = o.bw || .3, bhf = o.bh || .3, blf = o.bl || .38;
  [-1, 1].forEach(s => {
    const w = grp(g, s * bwf * .84, bodyY + bhf * .2, blf * .04);
    w.rotation.y = s * .1; w.rotation.z = s * .08;
    // rounded shoulder covert
    const cov = mesh(SPH(1), M(o.wing || shade(o.color, .92), { roughness: .88 }), s * .015, -bhf * .04, 0);
    cov.scale.set(.06, bhf * .74, blf * .66);
    w.add(cov);
    // four trailing feathers, each shorter and lower, so the wing layers
    for (let i = 0; i < 4; i++) {
      const t = i / 3;
      const f = mesh(SPH(1), M(i === 3 ? (o.tip || o.wing || shade(o.color, .9)) : (o.wing || shade(o.color, .92)), { roughness: .9 }),
        s * (.035 + t * .022), -bhf * (.12 + t * .17), -blf * (.1 + t * .19));
      f.scale.set(.045, bhf * (.54 - t * .2), blf * (.58 - t * .12));
      f.rotation.x = .1 + t * .12;
      w.add(f);
    }
    wings.push(w);
  });

  const tailParts = [];
  const tr = grp(g, 0, bodyY - (o.bh || .3) * .1, -(o.bl || .38) * .92);
  const tn = o.tailCount || 3;
  for (let i = 0; i < tn; i++) {
    const spread = (i - (tn - 1) / 2);
    const len = (o.tailLen || o.bl || .38) * (1.1 + (o.tailLong ? .9 : 0));
    const f = mesh(BOX((o.tailW || .04), (o.tailH || .05), len), M(o.tailColor || o.color, { roughness: .9 }), spread * (o.tailW || .04) * 1.2, -.02, -len * .45);
    f.rotation.y = spread * .12;
    f.rotation.x = -.32;
    tr.add(f);
  }
  tailParts.push(tr);

  const legs = [];
  [-1, 1].forEach(s => {
    const leg = grp(g, s * (o.bw || .3) * .38, bodyY - (o.bh || .3) * .82, (o.bl || .38) * .06);
    leg.add(mesh(CYL(.02, .024, .3), M(o.legColor || 0xe3a13a, { roughness: .7 }), 0, -.15, 0));
    for (let t = -1; t <= 1; t++) {
      leg.add(mesh(BOX(.05, .025, .13), M(o.legColor || 0xe3a13a, { roughness: .7 }), t * .03, -.3, .04));
    }
    legs.push(leg);
  });

  return { group: g, body, bodyY, bh: o.bh || .3, head, hr, wings, legs, tailParts, fan: null };
}

const birdActs = (b, ctx) => ({
  flap(p) {
    const k = clamp01(p);
    b.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.sin(k * PI * 7) * .95; });
    b.group.position.y = Math.abs(Math.sin(k * PI * 2)) * .45;
    b.legs.forEach(l => { l.rotation.x = -.4 * Math.abs(Math.sin(k * PI * 4)); });
    if (k < .7) ctx.puff([0, .08, 0], 0xfff2cf, 2, { speed: .8, size: .06, grav: .4 });
  },
  walk(p) {
    const k = clamp01(p);
    b.legs.forEach((l, i) => { l.rotation.x = Math.sin(k * PI * 6 + i * PI) * .55; });
    b.group.position.x = k * 1.1;
    b.head.rotation.x = Math.sin(k * PI * 6) * .14;
    b.head.position.z = Math.sin(k * PI * 6) * .03;
  },
  swim(p) {
    const k = clamp01(p);
    b.group.rotation.z = Math.sin(k * PI * 4) * .12;
    b.group.position.y = Math.sin(k * PI * 4) * .07;
    b.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * .18; });
  },
  dance(p) {
    const k = clamp01(p);
    const open = easeOut(clamp01(k * 1.5));
    if (b.fan) {
      const sc = .62 + open * .48;
      b.fan.scale.set(sc, sc, 1);
      b.fan.rotation.z = Math.sin(k * PI * 5) * .12;
      b.fan.children.forEach((f, i) => { f.rotation.z = f.userData.base + Math.sin(k * PI * 5 + i * .35) * .045; });
    }
    b.head.rotation.z = Math.sin(k * PI * 8) * .2;
    b.group.position.y = Math.abs(Math.sin(k * PI * 4)) * .05;
    b.group.rotation.y = Math.sin(k * PI * 4) * .18;
    if (k < .4 && Math.random() < .4) ctx.puff([0, .5, -.2], 0x49d3b4, 3, { speed: 1.2 });
  },
  pop(p) {
    const e = Math.sin(clamp01(p) * PI);
    b.group.position.y = e * .3;
    b.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * e * .7; });
  }
});

function birdModel(b, ctx, focusOverride, extra = {}) {
  const pivot = new THREE.Group();
  pivot.rotation.y = -.44;
  pivot.add(b.group);
  const acts = { ...birdActs(b, ctx), ...(extra.acts || {}) };
  const box = new THREE.Box3().setFromObject(b.group);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const focus = focusOverride || {
    y: Math.max(.7, center.y),
    z: Math.max(2.5, Math.max(size.y, size.x) * 1.5 + 1.2),
    look: Math.max(.2, box.min.y + size.y * .45)
  };
  return {
    group: pivot,
    focus,
    acts,
    reset() {
      b.group.position.set(0, 0, 0);
      b.group.rotation.set(0, 0, 0);
      b.group.scale.setScalar(1);
      b.head.rotation.set(0, 0, 0);
      b.wings.forEach(w => w.rotation.set(0, 0, 0));
      b.legs.forEach(l => l.rotation.set(0, 0, 0));
      if (b.fan) { b.fan.scale.set(1, 1, 1); b.fan.rotation.set(-.16, .06, 0); }
      if (extra.reset) extra.reset();
    },
    idle(t) {
      b.body.position.y = b.bodyY + Math.sin(t * 2.4) * .01;
      b.head.rotation.y = Math.sin(t * 1.0) * .22;
      b.head.rotation.x = Math.sin(t * 1.7) * .06;
      b.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.sin(t * 1.6) * .05; });
      if (extra.idle) extra.idle(t);
    }
  };
}

/* ============================================================
   monkey (long arms, straight face, curling tail)
   ============================================================ */

function buildMonkey() {
  const g = new THREE.Group();
  const fur = M(0x7a4a28, { roughness: .92 });
  const furLight = M(0xa9713f, { roughness: .9 });
  const face = M(0xe0b48a, { roughness: .85 });
  const dark = M(0x4e2f19, { roughness: .9 });

  const torso = grp(g, 0, .52, 0);
  const chest = mesh(SPH(1), fur, 0, .06, 0);
  chest.scale.set(.27, .32, .23); torso.add(chest);
  const bell = mesh(SPH(1), furLight, 0, -.02, .04);
  bell.scale.set(.2, .24, .19); bell.castShadow = false; torso.add(bell);

  const head = grp(torso, 0, .42, .02);
  const skull = mesh(SPH(.26), fur);
  skull.scale.set(1, .95, .92); head.add(skull);
  // face disc
  const disc = mesh(SPH(.21), face, 0, -.02, .13);
  disc.scale.set(1, 1.05, .62); head.add(disc);
  const brow = mesh(BOX(.3, .045, .06), fur, 0, .12, .19);
  head.add(brow);
  const muzzle = mesh(SPH(.13), M(0xd3a377, { roughness: .85 }), 0, -.11, .2);
  muzzle.scale.set(1, .8, .8); head.add(muzzle);
  [-1, 1].forEach(s => {
    head.add(mesh(SPH(.028), M(0x2b1a0f, { roughness: .4 }), s * .05, -.06, .3));
    head.add(mesh(SPH(.05), M(0xfdfbf3, { roughness: .25 }), s * .11, .045, .2));
    head.add(mesh(SPH(.026), M(0x1a1109, { roughness: .2 }), s * .11, .045, .245));
    // big ears with inner cup
    const ear = mesh(SPH(.085), fur, s * .25, .05, -.02);
    ear.scale.set(.35, 1, .8); head.add(ear);
    head.add(mesh(SPH(.05), face, s * .28, .05, .01));
  });
  head.add(mesh(SPH(.06), M(0x8a5a34, { roughness: .9 }), 0, .24, -.02));

  const arms = [];
  [-1, 1].forEach(s => {
    const sh = grp(torso, s * .24, .14, 0);
    sh.add(mesh(SPH(.085), fur, 0, 0, 0));
    const up = .34, lo = .32;
    sh.add(mesh(CAP(.062, up), fur, 0, -up * .5, 0));
    const elbow = grp(sh, 0, -up, 0);
    elbow.add(mesh(SPH(.06), furLight, 0, 0, 0));
    elbow.add(mesh(CAP(.052, lo), fur, 0, -lo * .5, 0));
    const hand = grp(elbow, 0, -lo, 0);
    hand.add(mesh(SPH(.062), dark, 0, -.02, 0));
    for (let f = -1; f <= 1; f++) {
      hand.add(mesh(CAP(.017, .1), dark, f * .032, -.1, .02));
    }
    hand.rotation.x = .35;
    armAngle(sh, s);
    arms.push({ sh, elbow, hand });
  });

  const legs = [];
  [-1, 1].forEach(s => {
    const hip = grp(g, s * .14, .4, 0);
    hip.add(mesh(CAP(.075, .26), fur, 0, -.14, 0));
    const knee = grp(hip, 0, -.28, 0);
    knee.add(mesh(CAP(.062, .22), fur, 0, -.11, 0));
    const foot = mesh(SPH(.08), dark, 0, -.24, .05);
    foot.scale.set(1, .6, 1.5); knee.add(foot);
    hip.rotation.x = .18; knee.rotation.x = -.28;
    legs.push({ hip, knee });
  });

  // long curling tail (tube)
  const tailPts = [
    new THREE.Vector3(0, .5, -.2),
    new THREE.Vector3(0, .62, -.42),
    new THREE.Vector3(0, .86, -.52),
    new THREE.Vector3(0, 1.06, -.38),
    new THREE.Vector3(0, 1.12, -.12),
    new THREE.Vector3(0, 1.04, .1)
  ];
  const tail = mesh(TUBE(tailPts, .032), fur, 0, 0, 0);
  g.add(tail);

  const b = { group: g, torso, torsoY: .52, body: chest, legs, head, hr: .26, jaw: head, tail, tailParts: [], monkey: true, arms };

  const acts = {
    swing(p) {
      const k = clamp01(p);
      const sw = Math.sin(k * PI * 2.2);
      g.rotation.z = sw * .28;
      g.position.x = sw * .55;
      g.position.y = Math.abs(sw) * .3;
      arms.forEach((a, i) => {
        a.sh.rotation.x = -1.9 + Math.sin(k * PI * 4.4 + i * PI) * .55;
        a.elbow.rotation.x = .5 + Math.cos(k * PI * 4.4 + i * PI) * .4;
      });
      head.rotation.y = Math.sin(k * PI * 4) * .22;
      if (k < .25) ctx.puff([0, .95, 0], 0x8fbf6a, 3, { speed: .9 });
    },
    jump(p) {
      const k = clamp01(p);
      g.position.y = Math.abs(Math.sin(k * PI * 1.5)) * .7;
      arms.forEach(a => { a.sh.rotation.x = -1.1 * Math.sin(k * PI); });
      legs.forEach(l => { l.hip.rotation.x = -.5 * Math.sin(k * PI); });
      head.rotation.x = -.2 * Math.sin(k * PI);
    },
    pop(p) {
      const e = Math.sin(clamp01(p) * PI);
      g.position.y = e * .24;
      g.scale.setScalar(1 + e * .06);
      head.rotation.z = Math.sin(clamp01(p) * PI * 2) * .15;
    }
  };

  return animalModel(b, acts, { y: 1.0, z: 2.9, look: .62 }, {
    reset() {
      arms.forEach(a => { a.sh.rotation.set(0, 0, 0); a.elbow.rotation.set(0, 0, 0); });
      legs.forEach(l => { l.hip.rotation.set(.18, 0, 0); l.knee.rotation.set(-.28, 0, 0); });
    },
    idle(t) {
      arms.forEach((a, i) => {
        a.sh.rotation.x = Math.sin(t * 1.3 + i) * .05;
        a.sh.rotation.z = (i ? 1 : -1) * (.16 + Math.sin(t * 1.1 + i) * .04);
      });
      legs.forEach((l, i) => { l.hip.rotation.x = .18 + Math.sin(t * 1.4 + i) * .03; });
      head.rotation.z = Math.sin(t * .9) * .07;
      tail.rotation.y = Math.sin(t * 1.1) * .16;
    }
  });
}

function armAngle(sh, s) {
  sh.rotation.z = s * .3;
  sh.rotation.x = -.12;
}

/* ============================================================
   fish / snake / frog
   ============================================================ */

function buildFish() {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  inner.rotation.y = .92;
  g.add(inner);
  const skin = M(0xff8a2b, { roughness: .32, metalness: .26 });
  const finMat = M(0xffab5c, { roughness: .52 });
  const bellyMat = M(0xffe0b0, { roughness: .45 });

  // body: fat middle tapering to the tail wrist
  const body = mesh(SPH(1), skin, 0, .55, 0);
  body.scale.set(.15, .22, .5);
  inner.add(body);
  const shoulder = mesh(SPH(.21), skin, 0, .56, .14);
  shoulder.scale.set(.86, .9, .95); inner.add(shoulder);
  const wrist = mesh(SPH(.12), skin, 0, .55, -.34);
  wrist.scale.set(1, 1.15, 1); inner.add(wrist);
  const belly = mesh(SPH(1), bellyMat, 0, .44, .03);
  belly.scale.set(.16, .16, .32); belly.castShadow = false; inner.add(belly);

  // forked tail
  const tail = grp(inner, 0, .55, -.4);
  [-1, 1].forEach(s => {
    const lobe = mesh(SPH(.23), finMat, 0, s * .09, -.14);
    lobe.scale.set(.085, .52, .95);
    lobe.rotation.x = s * .55;
    tail.add(lobe);
  });
  const tailMid = mesh(SPH(.09), skin, 0, 0, -.05);
  tailMid.scale.set(1, 1, 1.5); tail.add(tailMid);

  // dorsal and anal fins
  const dorsal = mesh(SPH(.26), finMat, 0, .8, -.04);
  dorsal.scale.set(.055, .5, .9); dorsal.rotation.x = -.22; inner.add(dorsal);
  const anal = mesh(SPH(.17), finMat, 0, .32, -.12);
  anal.scale.set(.05, .45, .78); inner.add(anal);

  // head with tapered snout and big eyes
  const head = grp(inner, 0, .57, .28);
  const skull = mesh(SPH(.145), skin);
  skull.scale.set(1.05, 1, 1.3); head.add(skull);
  const snout = mesh(SPH(.095), skin, 0, -.03, .15);
  snout.scale.set(1.1, .8, 1.2); head.add(snout);
  const lips = mesh(TOR(.05, .016, 6, 16), M(0xe06a1f, { roughness: .5 }), 0, -.085, .22);
  head.add(lips);
  [-1, 1].forEach(s => {
    head.add(mesh(SPH(.062), M(0xfdfbf3, { roughness: .2 }), s * .09, .045, .1));
    head.add(mesh(SPH(.034), M(0x11161c, { roughness: .1 }), s * .095, .045, .145));
    const gill = mesh(TOR(.115, .012, 6, 18), M(0xe07a22, { roughness: .45 }), s * .02, -.03, .02);
    gill.rotation.y = PI / 2; head.add(gill);
    const pec = mesh(SPH(.14), finMat, s * .19, -.07, .05);
    pec.scale.set(.2, .3, .95); pec.rotation.z = s * -.5; inner.add(pec);
  });

  const b = { group: g, torso: inner, torsoY: 0, body, legs: [], head, hr: .17, jaw: inner, tail, tailParts: [] };
  const acts = {
    swim(p) {
      const k = clamp01(p);
      g.position.x = Math.sin(k * PI * 1.1) * 1.3;
      g.position.y = .12 + Math.sin(k * PI * 3.2) * .14;
      g.rotation.y = Math.cos(k * PI * 1.1) * .35;
      tail.rotation.y = Math.sin(k * PI * 11) * .5;
      head.rotation.y = Math.sin(k * PI * 3) * .14;
      inner.rotation.z = Math.sin(k * PI * 3.2) * .1;
    },
    pop(p) { const e = Math.sin(clamp01(p) * PI); g.position.y = e * .3; g.rotation.y = e * 1.1; }
  };
  return animalModel(b, acts, null, {
    reset() { tail.rotation.set(0, 0, 0); inner.rotation.z = 0; },
    idle(t) {
      body.position.y = .55 + Math.sin(t * 1.8) * .015;
      tail.rotation.y = Math.sin(t * 2.2) * .22;
      g.position.y = Math.sin(t * 1.2) * .03;
      inner.rotation.z = Math.sin(t * 1.4) * .03;
    }
  });
}
function ctxPuff() {}

function buildSnake() {
  const g = new THREE.Group();
  const skin = M(0x3fae62, { roughness: .34 });
  const dark = M(0x2e8f4d, { roughness: .4 });
  const bellyMat = M(0xdbe08a, { roughness: .5 });

  // baked S-curve lying on the ground
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    pts.push(new THREE.Vector3(Math.sin(t * PI * 1.95) * .38, .1, -.92 + t * 1.88));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const path = curve.getPoints(72);

  const body = mesh(TUBE(path.slice(0, 58), .105, 80), skin);
  g.add(body);
  const tail = mesh(TUBE(path.slice(56), .052, 40), skin);
  g.add(tail);

  // banded pattern wrapping the tube
  for (let i = 0; i < 15; i++) {
    const t = .08 + i * .056;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const band = mesh(TOR(.104 - (t > .72 ? (t - .72) * .12 : 0), .016, 6, 14), dark, p.x, p.y, p.z);
    band.lookAt(p.x + tan.x, p.y + tan.y, p.z + tan.z);
    g.add(band);
  }

  const tip = curve.getPointAt(1);
  const head = grp(g, tip.x, tip.y + .04, tip.z);
  const skull = mesh(SPH(.155, 16, 12), skin);
  skull.scale.set(1.2, .84, 1.4); head.add(skull);
  const jawline = mesh(SPH(.125), bellyMat, 0, -.055, .02);
  jawline.scale.set(1.05, .4, 1.15); head.add(jawline);
  [-1, 1].forEach(s => {
    head.add(mesh(SPH(.055), M(0xffd34a, { roughness: .3 }), s * .088, .05, .085));
    head.add(mesh(BOX(.014, .042, .015), M(0x101418), s * .092, .05, .132));
  });
  const tongue = mesh(BOX(.016, .01, .2), M(0xff4d6d, { roughness: .5 }), 0, -.05, .3);
  head.add(tongue);
  const forkL = mesh(BOX(.014, .008, .05), M(0xff4d6d), -.014, -.05, .4);
  const forkR = mesh(BOX(.014, .008, .05), M(0xff4d6d), .014, -.05, .4);
  head.add(forkL); head.add(forkR);

  const acts = {
    slither(p) {
      const k = clamp01(p);
      g.position.x = Math.sin(k * PI * 1.1) * 1.2;
      g.rotation.y = Math.sin(k * PI * 1.1) * .16;
      head.rotation.y = Math.sin(k * PI * 4.6) * .32;
      head.position.y = tip.y + .04 + Math.sin(k * PI * 5.4) * .04;
      tongue.scale.z = .5 + Math.abs(Math.sin(k * PI * 8)) * 1.5;
      forkL.position.z = .4 + Math.abs(Math.sin(k * PI * 8)) * .3;
      forkR.position.z = forkL.position.z;
    },
    pop(p) { const e = Math.sin(clamp01(p) * PI); g.position.y = e * .22; head.rotation.z = e * .22; }
  };

  return animalModel({ group: g, torso: g, torsoY: 0, body, legs: [], head, hr: .2, jaw: g, tail, tailParts: [] }, acts, null, {
    reset() {
      head.position.set(tip.x, tip.y + .04, tip.z);
      head.rotation.set(0, 0, 0);
      tongue.scale.z = 1; forkL.position.z = .4; forkR.position.z = .4;
    },
    idle(t) {
      head.rotation.y = Math.sin(t * .8) * .2;
      head.rotation.z = Math.cos(t * .6) * .05;
      tongue.scale.z = 1 + Math.max(0, Math.sin(t * 2.2)) * .4;
    }
  });
}

function buildFrog() {
  const g = new THREE.Group();
  const skin = M(0x5fbf4f, { roughness: .55 });
  const bellyMat = M(0xe4f0a8, { roughness: .6 });
  const dark = M(0x2f7a2a, { roughness: .6 });
  const body = mesh(SPH(1), skin, 0, .26, 0);
  body.scale.set(.32, .24, .32); g.add(body);
  const belly = mesh(SPH(1), bellyMat, 0, .19, .06);
  belly.scale.set(.26, .16, .26); belly.castShadow = false; g.add(belly);
  const head = grp(g, 0, .36, .1);
  const skull = mesh(SPH(.2), skin);
  skull.scale.set(1.2, .82, 1.05); head.add(skull);
  [-1, 1].forEach(s => {
    const eye = mesh(SPH(.085), M(0xfdfbf3, { roughness: .25 }), s * .12, .13, .06);
    head.add(eye);
    head.add(mesh(SPH(.045), M(0x11170f), s * .12, .13, .13));
    head.add(mesh(SPH(.02), M(0xffffff), s * .1, .15, .16));
  });
  const mouth = mesh(TOR(.1, .012, 6, 20, PI), dark, 0, -.02, .16);
  mouth.rotation.z = PI; head.add(mouth);

  const legs = [];
  [-1, 1].forEach(s => {
    const thigh = grp(g, s * .2, .24, -.1);
    thigh.add(mesh(CAP(.07, .24), skin, 0, -.1, 0));
    const shin = grp(thigh, 0, -.2, 0);
    shin.add(mesh(CAP(.055, .2), skin, 0, -.09, .02));
    shin.add(mesh(BOX(.16, .03, .24), dark, 0, -.19, .1));
    thigh.rotation.x = .3;
    legs.push({ hip: thigh, knee: shin, front: false });
    const arm = grp(g, s * .16, .24, .12);
    arm.add(mesh(CAP(.045, .2), skin, 0, -.09, 0));
    legs.push({ hip: arm, knee: grp(arm, 0, 0, 0), front: true });
  });

  const b = { group: g, torso: g, torsoY: 0, body, legs, head, hr: .2, jaw: g, tail: g, tailParts: [] };
  const acts = {
    jump(p) {
      const k = clamp01(p);
      const arc = Math.sin(clamp01(k * 1.25) * PI);
      g.position.y = arc * 1.05;
      g.position.z = k * .45;
      legs.forEach(l => { l.hip.rotation.x = -arc * .9; });
      const sq = 1 + Math.sin(k * PI * 3) * .1;
      g.scale.set(1 / sq, sq, 1 / sq);
      head.rotation.x = -arc * .18;
    },
    pop(p) { const e = Math.sin(clamp01(p) * PI); g.position.y = e * .28; }
  };
  return animalModel(b, acts, null, {
    reset() {
      legs.forEach(l => { l.hip.rotation.set(0, 0, 0); });
      g.scale.setScalar(1);
    },
    idle(t) {
      body.position.y = .26 + Math.sin(t * 3) * .012;
      head.position.y = .36 + Math.sin(t * 3) * .012;
      head.rotation.y = Math.sin(t * .9) * .16;
    }
  });
}

/* ============================================================
   species
   ============================================================ */

export function buildAnimal(key, ctx) {
  switch (key) {
    case 'lion': {
      const b = quadruped({
        color: 0xc99a56, belly: 0xe0b779, dark: 0xa8762f, legColor: 0xd3a765,
        legH: .5, legR: .08, bw: .44, bh: .35, bl: 1.02, track: .3,
        headR: .33, headL: 1.0, snout: .18, snoutColor: 0xe3bb86, snoutOut: .8, snoutW: 1.2, snoutH: .8,
        ears: 'round', tail: 'long', tailColor: 0x8a5f28, teeth: true
      });
      // mane collar framing the face
      const mane = mesh(SPH(1), M(0x9b6b28, { roughness: .95 }), 0, 0, -.05);
      mane.scale.set(b.hr * 1.42, b.hr * 1.38, b.hr * .86);
      b.head.add(mane);
      for (let i = 0; i < 20; i++) {
        const a = i / 20 * PI * 2;
        const r = b.hr * 1.5;
        const tuft = mesh(CONE(b.hr * .17, b.hr * .42, 7), M(i % 2 ? 0x8a5c22 : 0xa8762f, { roughness: .96 }),
          Math.cos(a) * r * .82, Math.sin(a) * r * .92, -.02);
        tuft.rotation.z = -a + PI / 2;
        tuft.rotation.x = -.25;
        b.head.add(tuft);
      }
      return animalModel(b, { roar: p => roar(b, ctx, p), stomp: p => stomp(b, ctx, p), walk: p => walk(b, p), pop: p => pop(b, p) });
    }

    case 'tiger': {
      const b = quadruped({
        color: 0xe08a34, belly: 0xf6d9b0, dark: 0x2c2118, legColor: 0xe8963f,
        legH: .5, legR: .075, bw: .44, bh: .35, bl: 1.0, track: .3,
        headR: .31, headL: 1.02, snout: .16, snoutColor: 0xf3d3a4, snoutW: 1.25, snoutH: .8,
        ears: 'round', tail: 'long', tailColor: 0x2c2118, teeth: true
      });
      // visible stripes on back and face
      for (let i = 0; i < 7; i++) {
        const z = .5 - i * .18;
        const stripe = mesh(BOX(.34 - Math.abs(i - 3) * .03, .022, .05), M(0x2c2118, { roughness: .9 }), 0, b.bodyH * .94, z);
        stripe.rotation.x = .08;
        b.torso.add(stripe);
      }
      // flank stripes running down the sides so the cat is unmistakable
      [-1, 1].forEach(s => {
        for (let i = 0; i < 5; i++) {
          const z = .4 - i * .2;
          const st = mesh(SPH(.08, 10, 8), M(0x2c2118, { roughness: .9 }), s * b.bw * .9, b.bodyH * (.2 - i * .05), z);
          st.scale.set(.3, 2.1, .6);
          st.rotation.z = s * .12;
          b.torso.add(st);
        }
        for (let i = 0; i < 3; i++) {
          b.head.add(mesh(BOX(.03, b.hr * .3, .02), M(0x2c2118), s * b.hr * (.5 + i * .03), b.hr * .5, b.hr * .55 - i * b.hr * .18));
        }
      });
      return animalModel(b, { roar: p => roar(b, ctx, p), pounce: p => pounce(b, ctx, p), walk: p => walk(b, p), pop: p => pop(b, p) });
    }

    case 'horse': {
      const b = quadruped({
        color: 0x8a5a35, belly: 0xb07d4f, dark: 0x4a2f1c, legColor: 0x8a5a35,
        legH: .88, legR: .052, bw: .29, bh: .34, bl: 1.16, track: .23,
        hoof: 0x2f2118, neckLen: .78, neckR: .17, neckTilt: -.74, neckY: .24,
        headR: .2, headL: 1.8, headH: .95, snout: .16, snoutColor: 0x74492c,
        snoutW: .92, snoutH: .8, snoutL: 1.5, snoutOut: 1.02, snoutDrop: .4,
        ears: 'pointy', tail: 'dock', tailColor: 0x2f2118, eyes: { eyeX: .11, eyeY: .05, eyeZ: .16, eyeR: .05 }
      });
      // mane running up the back of the neck
      for (let i = 0; i < 11; i++) {
        const t = i / 10;
        const tuft = mesh(CONE(.05 - t * .011, .15 - t * .04, 6), M(0x2f2118, { roughness: .95 }), 0, 0, 0);
        tuft.position.set(0, t * (b.neckLen || .78) + .02, -b.hr * .95);
        tuft.rotation.x = -1.25;
        tuft.rotation.z = (i % 2 ? .12 : -.12);
        b.neck.add(tuft);
      }
      // forelock + blaze
      b.head.add(mesh(CONE(.05, .16, 6), M(0x2f2118, { roughness: .95 }), 0, b.hr * .95, b.hr * .35));
      b.head.add(mesh(BOX(.05, .09, .2), M(0xf3ece0, { roughness: .7 }), 0, b.hr * .35, b.hr * 1.32));
      // saddle
      const saddle = mesh(SPH(1), M(0x6b3f26, { roughness: .6 }), 0, b.bodyH * .92, -.02);
      saddle.scale.set(.24, .1, .3); b.torso.add(saddle);
      return animalModel(b, {
        gallop: p => gallop(b, ctx, p, -1, 1.5),
        walk: p => walk(b, p),
        roar: p => roar(b, ctx, p),
        pop: p => pop(b, p)
      });
    }

    case 'cow': {
      const b = quadruped({
        color: 0xf7f3ea, belly: 0xfffdf7, dark: 0x33363d, legColor: 0xece5d8,
        legH: .52, legR: .085, bw: .44, bh: .36, bl: .92, track: .27,
        headR: .28, headL: 1.05, snout: .2, snoutColor: 0xf0b7b7, snoutW: 1.35, snoutH: .9, snoutDrop: .26,
        ears: 'side', horns: true, hornColor: 0xd9c9a8, tail: 'tuft', tailColor: 0x33363d
      });
      // black spots pressed onto the flank so they actually show
      [[.86, .3, .3, .13], [-.84, -.02, .14, .11], [.82, -.16, -.26, .1], [-.86, .26, -.12, .095], [.66, .44, -.32, .085]].forEach(p => {
        const zf = 1 - Math.pow(Math.abs(p[2]), 2) * .35;
        const spot = mesh(SPH(p[3], 12, 9), M(0x33363d, { roughness: .9 }), p[0] * b.bw * zf, p[1] * b.bodyH, p[2] * b.bl);
        spot.scale.set(.18, 1.35, 1.2);
        b.torso.add(spot);
      });

      const udder = mesh(SPH(.13), M(0xf0c0b6, { roughness: .8 }), 0, -b.bodyH * .82, -.14);
      udder.scale.set(1, .7, 1.15); b.torso.add(udder);
      return animalModel(b, { moo: p => moo(b, ctx, p), walk: p => walk(b, p), stomp: p => stomp(b, ctx, p), pop: p => pop(b, p) });
    }

    case 'dog': {
      const b = quadruped({
        color: 0xd8a25c, belly: 0xefd3a6, dark: 0xa87a3e, legColor: 0xcf9a55,
        legH: .46, legR: .06, bw: .34, bh: .32, bl: .82, track: .23,
        headR: .27, headL: 1.32, snout: .22, snoutColor: 0xe8c495, snoutW: 1.0, snoutH: .82, snoutOut: 1.12, snoutDrop: .3,
        ears: 'floppy', tail: 'upright', tailColor: 0xa87a3e, teeth: true
      });
      const collar = mesh(TOR(.12, .028, 8, 22), M(0xe23b3b), 0, -.16, .02);
      collar.rotation.x = PI / 2; b.head.add(collar);
      b.head.add(mesh(SPH(.035), M(0x2a1d21, { roughness: .3 }), 0, -.02, b.hr * 1.2));
      return animalModel(b, { bark: p => bark(b, ctx, p), walk: p => walk(b, p), hop: p => hop(b, p), pop: p => pop(b, p) });
    }

    case 'cat': {
      const b = quadruped({
        color: 0xe0a05a, belly: 0xf6dcc0, dark: 0xb97c3c, legColor: 0xdaa05c,
        legH: .38, legR: .045, bw: .25, bh: .26, bl: .64, track: .17,
        headR: .24, headL: .98, snout: .11, snoutColor: 0xf2cfae, snoutW: 1.15, snoutH: .85,
        ears: 'pointy', tail: 'upright', tailColor: 0xb97c3c, teeth: true
      });
      [-1, 1].forEach(s => {
        for (let i = 0; i < 3; i++) {
          b.head.add(mesh(BOX(.03, .05, .012), M(0xb97c3c), s * b.hr * .52, -b.hr * .1 + i * b.hr * .13, b.hr * .82));
        }
      });
      return animalModel(b, { pounce: p => pounce(b, ctx, p), walk: p => walk(b, p), bark: p => bark(b, ctx, p), pop: p => pop(b, p) });
    }

    case 'goat': {
      const b = quadruped({
        color: 0xece9df, belly: 0xf8f6ee, dark: 0xcfc9ba, legColor: 0xe2ded2,
        legH: .5, legR: .052, bw: .28, bh: .3, bl: .74, track: .2,
        headR: .22, headL: 1.15, snout: .11, snoutColor: 0xe0dccf, snoutW: 1.05, snoutH: .85,
        ears: 'side', horns: 'curve', hornColor: 0xa89a7c, tail: 'tiny'
      });
      const beard = mesh(CONE(.05, .2, 8), M(0xdcd6c6), 0, -b.hr * 1.0, b.hr * 1.0);
      beard.rotation.x = .35; b.head.add(beard);
      return animalModel(b, { hop: p => hop(b, p), walk: p => walk(b, p), moo: p => moo(b, ctx, p), pop: p => pop(b, p) });
    }

    case 'camel': {
      const b = quadruped({
        color: 0xd2ad76, belly: 0xe3c79b, dark: 0xa8845a, legColor: 0xcaa671,
        legH: .86, legR: .058, bw: .33, bh: .34, bl: 1.0, track: .22,
        headR: .22, headL: 1.15, snout: .13, snoutColor: 0xc09a66, snoutOut: .9,
        neckLen: .5, neckR: .14, neckTilt: -.62, neckY: .2,
        ears: 'tiny', tail: 'tuft', tailColor: 0xa8845a
      });
      [-.24, .26].forEach(z => {
        const hump = mesh(SPH(.3), M(0xc9a06c, { roughness: .92 }), 0, b.bodyH * .3, z);
        hump.scale.set(.88, 1, .8); b.torso.add(hump);
      });
      return animalModel(b, { walk: p => walk(b, p), stomp: p => stomp(b, ctx, p), gallop: p => gallop(b, ctx, p, 1, 1.2), pop: p => pop(b, p) });
    }

    case 'elephant': {
      const b = quadruped({
        color: 0x9aa5b0, belly: 0xaab4bd, dark: 0x7f8a95, legColor: 0x95a0ab,
        legH: .5, legR: .12, bw: .46, bh: .4, bl: 1.0, track: .31,
        hoof: 0xc5ccd3, neckLen: .1, neckR: .3, neckTilt: -.12, neckY: .04,
        headR: .34, headL: .92, headH: .95, snout: .1, snoutColor: 0x9aa5b0, snoutOut: .9,
        ears: 'big', tail: 'tiny', tailColor: 0x7f8a95, eyes: { eyeX: .24, eyeY: .05, eyeZ: .2, eyeR: .05 }
      });
      // trunk: thick at the face, curling down and back up at the tip
      const trunkPts = [
        new THREE.Vector3(0, -.1, .26),
        new THREE.Vector3(0, -.26, .44),
        new THREE.Vector3(0, -.46, .52),
        new THREE.Vector3(0, -.66, .48),
        new THREE.Vector3(0, -.82, .34),
        new THREE.Vector3(0, -.88, .14)
      ];
      const trunk = mesh(TUBE(trunkPts, .1), M(0x8f9aa4, { roughness: .92 }), 0, 0, 0);
      b.head.add(trunk);
      for (let i = 0; i < 4; i++) {
        const ring = mesh(TOR(.1 - i * .008, .012, 6, 16), M(0x87929c, { roughness: .9 }), 0, -.2 - i * .12, .44 + i * .02);
        ring.rotation.x = .35; b.head.add(ring);
      }
      const trunkTip = mesh(SPH(.09), M(0x8f9aa4, { roughness: .92 }), 0, -.88, .16);
      b.head.add(trunkTip);
      [-1, 1].forEach(s => {
        const tusk = mesh(CONE(.05, .32, 10), M(0xf6f1e4, { roughness: .35 }), s * .17, -.3, .3);
        tusk.rotation.x = .95; tusk.rotation.z = s * .18; b.head.add(tusk);
      });
      return animalModel(b, {
        stomp: p => stomp(b, ctx, p),
        walk: p => walk(b, p),
        flap: p => stomp(b, ctx, p),
        pop: p => pop(b, p)
      });
    }

    case 'monkey':
      return buildMonkey();

    case 'rabbit': {
      const b = quadruped({
        color: 0xf4f0e6, belly: 0xfffdf7, dark: 0xd9d2c4, legColor: 0xefeade,
        legH: .22, legR: .06, bw: .3, bh: .32, bl: .55, track: .2,
        headR: .23, headL: 1.0, snout: .12, snoutColor: 0xfffdf7, snoutW: 1.1, snoutH: .9,
        ears: 'long', tail: 'bush', tailColor: 0xfffdf7, eyes: { eyeZ: .2 }
      });
      // strong hind legs
      b.legs.filter(l => !l.front).forEach(l => { l.hip.scale.set(1.1, .95, 1.05); l.hip.position.y += .01; });
      return animalModel(b, { hop: p => hop(b, p), walk: p => walk(b, p), jump: p => hop(b, p), pop: p => pop(b, p) },
        { y: .95, z: 2.9, look: .55 });
    }

    case 'hen': {
      const b = bird({
        color: 0xd8843f, breast: 0xe8a05c, wing: 0xc97a37, tip: 0xb4612a, tailColor: 0xb4612a,
        bodyY: .42, bw: .3, bh: .32, bl: .42, headR: .13, neckLen: .2, neckTilt: -.12,
        beak: 0xf0a83c, comb: true, tailCount: 5, tailLen: .44, tailW: .055, legs: true
      });
      return birdModel(b, ctx, { y: 1.05, z: 3.1, look: .62 });
    }

    case 'peacock': {
      const b = bird({
        color: 0x2f7ec4, headColor: 0x2c8fd0, breast: 0x2b8ed0, wing: 0x2668a8, tip: 0x1f5f96,
        bodyY: .5, bw: .26, bh: .3, bl: .42, headR: .13, neckLen: .3, neckTilt: -.1,
        beak: 0xd6a33c, tailColor: 0x1f5f96, crest: true, crestColor: 0x49d3b4
      });
      const fan = grp(b.group, 0, .5, -.36);
      fan.rotation.set(-.16, .06, 0);
      const n = 23;
      for (let i = 0; i < n; i++) {
        const a = -PI * .5 + (i / (n - 1)) * PI;
        const f = grp(fan, 0, 0, 0);
        f.userData.base = a;
        const quill = mesh(BOX(.025, .62, .015), M(0x2e9f74, { roughness: .55 }), 0, .3, 0);
        f.add(quill);
        const feather = mesh(SPH(.085), M(i % 2 ? 0x2fb0c0 : 0x2f8fd8, { emissive: 0x1f7a9c, emissiveIntensity: .22, roughness: .4 }), 0, .62, 0);
        feather.scale.set(1.9, 1.2, .3); f.add(feather);
        const ring1 = mesh(SPH(.05), M(0x2f9f74), 0, .62, .03);
        ring1.scale.set(1.4, 1, .2); f.add(ring1);
        const spot = mesh(SPH(.032), M(0xffd45c, { emissive: 0xffb02e, emissiveIntensity: .45 }), 0, .62, .05);
        f.add(spot);
        f.rotation.z = a;
        fan.add(f);
      }
      fan.scale.set(1, 1, 1);
      b.fan = fan;
      return birdModel(b, ctx, { y: 1.35, z: 4.0, look: .95 });
    }

    case 'parrot': {
      const b = bird({
        color: 0x3fbf5f, breast: 0x5fd07a, headColor: 0x35b356, wing: 0xd8423f, tip: 0x2f8fd8,
        bodyY: .52, bw: .24, bh: .3, bl: .34, headR: .145, neckLen: .1, neckTilt: -.05,
        beak: 0xe8b23c, beakType: 'hooked', crest: true, crestColor: 0xffc93c,
        tailColor: 0xd8423f, tailCount: 3, tailLen: .3, tailLong: true, tailW: .045,
        legColor: 0x9aa5b0, eyes: { eyeX: .085, eyeY: .03, eyeZ: .1, eyeR: .03 }
      });
      // white eye patch
      [-1, 1].forEach(s => {
        b.head.add(mesh(SPH(.06), M(0xf4f2e8, { roughness: .8 }), s * .075, .02, .1));
        b.head.add(mesh(SPH(.028), M(0x141b22), s * .085, .02, .145));
      });
      return birdModel(b, ctx, { y: 1.1, z: 3.2, look: .72 });
    }

    case 'duck': {
      const b = bird({
        color: 0xf2c93c, breast: 0xf8dd7c, headColor: 0x2f9f4f, wing: 0xe0b834,
        bodyY: .44, bw: .3, bh: .24, bl: .42, headR: .15, neckLen: .12, neckTilt: -.06,
        beak: 0xf08a2e, beakType: 'flat', tailColor: 0xe0b834, tailCount: 2, tailLen: .22,
        legColor: 0xf08a2e
      });
      return birdModel(b, ctx, { y: .9, z: 3.0, look: .55 });
    }

    case 'fish':
      return buildFish();
    case 'snake':
      return buildSnake();
    case 'frog':
      return buildFrog();

    default: {
      const b = quadruped({ color: 0xc9a06c, legH: .42, bw: .42, bh: .38, bl: .8, headR: .24, ears: 'round', tail: 'tuft' });
      return animalModel(b, { walk: p => walk(b, p), pop: p => pop(b, p) });
    }
  }
}
