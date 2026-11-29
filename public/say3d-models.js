import * as THREE from '/vendor/three.module.js';
import {
  PI, clamp01, lerp, easeOut, easeInOut, rnd,
  M, SPH, HEMI, BOX, CYL, CONE, TOR, CAP, TUBE, mesh, grp, shade, face
} from './say3d-kit.js';

const COLOURS = {
  red: 0xe8483c, blue: 0x3d8bff, green: 0x35b558, yellow: 0xf5c518, orange: 0xf7881f,
  purple: 0x8158e8, pink: 0xff6fa8, black: 0x2c2f36, white: 0xf4f7fb, brown: 0x8a5a2b
};

/* ============ shared bits ============ */
function eyesOn(parent, hr) {
  [-1, 1].forEach(s => {
    parent.add(mesh(SPH(hr * .2), M(0xfdfbf3, { roughness: .3 }), s * hr * .48, hr * .18, hr * .74));
    parent.add(mesh(SPH(hr * .105), M(0x18202b, { roughness: .2 }), s * hr * .5, hr * .18, hr * .89));
  });
}
function earsOn(parent, kind, hr, mat, dark) {
  [-1, 1].forEach(s => {
    if (kind === 'pointy') {
      const e = mesh(CONE(hr * .33, hr * .66, 12), mat, s * hr * .52, hr * .82, 0);
      e.rotation.z = s * -.2;
      parent.add(e);
    } else if (kind === 'round') {
      const e = mesh(SPH(hr * .34), mat, s * hr * .7, hr * .66, -.02);
      e.scale.set(.7, 1, .5);
      parent.add(e);
    } else if (kind === 'floppy') {
      const e = mesh(SPH(hr * .4), dark, s * hr * .74, hr * .22, -.06);
      e.scale.set(.45, 1.4, .5);
      e.rotation.z = s * .45;
      parent.add(e);
    } else if (kind === 'long') {
      const e = mesh(CAP(hr * .2, hr * 1.3), mat, s * hr * .34, hr * 1.25, 0);
      e.rotation.z = s * .12;
      parent.add(e);
      parent.add(mesh(CAP(hr * .11, hr * 1.05), M(0xffb3c3), s * hr * .34, hr * 1.25, .05));
    } else if (kind === 'tiny') {
      parent.add(mesh(SPH(hr * .24), dark, s * hr * .66, hr * .78, 0));
    }
  });
}
function hornsOn(parent, hr, color) {
  [-1, 1].forEach(s => {
    const h = mesh(CONE(hr * .12, hr * .5, 10), M(color || 0xe8dcc6, { roughness: .5 }), s * hr * .42, hr * .88, .04);
    h.rotation.z = s * .5;
    parent.add(h);
  });
}

export { buildAnimal } from './say3d-animals.js';

/* ============ fruits ============ */
export function buildFruit(key, ctx) {
  const g = new THREE.Group();
  const body = grp(g, 0, 0, 0);
  let juice = 0xffb43a, radius = .34, cutY = .38;

  const stemAndLeaf = (y, color) => {
    body.add(mesh(CYL(.018, .025, .18), M(0x6b4a24, { roughness: .9 }), 0, y, 0));
    const leaf = mesh(SPH(.1), M(color || 0x4fa85f, { roughness: .7 }), .1, y + .06, 0);
    leaf.scale.set(1, .25, .55);
    leaf.rotation.z = -.4;
    body.add(leaf);
  };

  switch (key) {
    case 'apple': {
      juice = 0xfff0d0; radius = .34; cutY = .36;
      const f = mesh(SPH(.34, 24, 18), M(0xe23b3b, { roughness: .3, metalness: .05 }), 0, .38, 0);
      f.scale.set(1, .95, 1);
      body.add(f);
      stemAndLeaf(.68, 0x4fa85f);
      break;
    }
    case 'banana': {
      juice = 0xfff3b0; radius = .3; cutY = .36;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-.3, .34, 0), new THREE.Vector3(-.05, .62, 0),
        new THREE.Vector3(.25, .5, 0), new THREE.Vector3(.34, .3, 0)
      ]);
      body.add(mesh(new THREE.TubeGeometry(curve, 26, .09, 12, false), M(0xf7d54a, { roughness: .55 }), 0, 0, 0));
      body.add(mesh(SPH(.05), M(0x6b4a24), -.3, .34, 0));
      break;
    }
    case 'mango': {
      juice = 0xffa726; radius = .32; cutY = .35;
      const f = mesh(SPH(.32, 22, 16), M(0xf0a02c, { roughness: .42 }), 0, .38, 0);
      f.scale.set(1.15, .9, 1);
      body.add(f);
      stemAndLeaf(.66, 0x3f9a53);
      break;
    }
    case 'grapes': {
      juice = 0x9a63e8; radius = .34; cutY = .34;
      const bunch = grp(body, 0, .5, 0);
      for (let row = 0; row < 5; row++) {
        const n = 8 - row;
        const rr = .115 + row * .008;
        for (let i = 0; i < n; i++) {
          const a = i / n * PI * 2 + row * .45;
          bunch.add(mesh(SPH(.082, 14, 11), M(i % 3 ? 0x7b3fbf : 0x6832a8, { roughness: .28 }),
            Math.cos(a) * rr, .3 - row * .1, Math.sin(a) * rr));
        }
      }
      body.add(mesh(CYL(.014, .02, .16), M(0x6b4a24, { roughness: .9 }), 0, .84, 0));
      const gLeaf = mesh(SPH(.12), M(0x4fa85f, { roughness: .7 }), .11, .82, 0);
      gLeaf.scale.set(1, .22, .6); gLeaf.rotation.z = -.45; body.add(gLeaf);
      break;
    }
    case 'orange': {
      juice = 0xffa229; radius = .32; cutY = .36;
      body.add(mesh(SPH(.32, 24, 18), M(0xf58a1f, { roughness: .55 }), 0, .36, 0));
      body.add(mesh(SPH(.05), M(0x3f8a4a), 0, .66, 0));
      break;
    }
    case 'watermelon': {
      juice = 0xff4d6d; radius = .4; cutY = .4;
      const f = mesh(SPH(.4, 24, 18), M(0x3f9a4a, { roughness: .45 }), 0, .42, 0);
      f.scale.set(1, .92, 1.15);
      body.add(f);
      for (let i = 0; i < 8; i++) {
        const phi = i / 8 * PI * 2;
        const stripe = mesh(new THREE.SphereGeometry(.404, 24, 18, phi, .17), M(0x1c5a26, { roughness: .45 }), 0, .42, 0);
        stripe.scale.set(1, .92, 1.15);
        body.add(stripe);
      }
      break;
    }
    case 'pineapple': {
      juice = 0xffd23f; radius = .3; cutY = .36;
      const pf = mesh(SPH(.3, 22, 16), M(0xd9a03a, { roughness: .78 }), 0, .4, 0);
      pf.scale.set(1, 1.22, 1); body.add(pf);
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 8; c++) {
          const a = c / 8 * PI * 2 + r * .4;
          const y = .18 + r * .13;
          const rad = Math.sqrt(Math.max(.02, 1 - Math.pow((y - .4) / .38, 2))) * .285;
          const sc = mesh(SPH(.048, 8, 6), M(0xc2862c, { roughness: .85 }), Math.cos(a) * rad, y, Math.sin(a) * rad);
          sc.scale.set(1, .68, 1); body.add(sc);
        }
      }
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * PI * 2;
        const leaf = mesh(CONE(.05, .4, 6), M(i % 2 ? 0x3f9a4a : 0x357f3d, { roughness: .7 }), Math.cos(a) * .07, .84, Math.sin(a) * .07);
        leaf.rotation.z = Math.cos(a) * .45; leaf.rotation.x = Math.sin(a) * .45;
        body.add(leaf);
      }
      break;
    }
    case 'strawberry': {
      juice = 0xff4d6d; radius = .28; cutY = .3;
      const f = mesh(SPH(.26, 20, 16), M(0xe2323f, { roughness: .42 }), 0, .4, 0);
      f.scale.set(1.08, 1, 1); body.add(f);
      const nose = mesh(CONE(.19, .26, 16), M(0xd42a37, { roughness: .42 }), 0, .17, 0);
      nose.rotation.x = PI; body.add(nose);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 7; c++) {
          const a = c / 7 * PI * 2 + r * .45;
          const y = .3 + r * .09;
          const rad = Math.sqrt(Math.max(.02, 1 - Math.pow((y - .4) / .27, 2))) * .255;
          const seed = mesh(SPH(.017, 6, 5), M(0xffe9a8, { roughness: .35 }), Math.cos(a) * rad, y, Math.sin(a) * rad);
          seed.scale.set(1, 1.4, .7); body.add(seed);
        }
      }
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * PI * 2;
        const leaf = mesh(SPH(.1), M(0x3f9a4a, { roughness: .7 }), Math.cos(a) * .1, .62, Math.sin(a) * .1);
        leaf.scale.set(1, .22, 1.5); leaf.rotation.y = -a - PI / 2; leaf.rotation.x = -.35;
        body.add(leaf);
      }
      body.add(mesh(CYL(.02, .026, .12), M(0x4f8a3f, { roughness: .8 }), 0, .7, 0));
      break;
    }
    case 'pear': {
      juice = 0xf0f5c0; radius = .28; cutY = .34;
      const lower = mesh(SPH(.26, 20, 16), M(0xbcd94a, { roughness: .45 }), 0, .3, 0);
      lower.scale.set(1, 1.05, 1);
      body.add(lower);
      const upper = mesh(SPH(.18), M(0xc9e05a, { roughness: .45 }), 0, .55, 0);
      body.add(upper);
      stemAndLeaf(.72, 0x4f9a3f);
      break;
    }
    case 'pomegranate': {
      juice = 0xe13b5b; radius = .32; cutY = .35;
      body.add(mesh(SPH(.32, 22, 16), M(0xc0303f, { roughness: .38 }), 0, .38, 0));
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * PI * 2;
        const crown = mesh(CONE(.05, .14, 6), M(0x8f2431), Math.cos(a) * .08, .7, Math.sin(a) * .08);
        crown.rotation.z = Math.cos(a) * .4;
        body.add(crown);
      }
      break;
    }
    case 'guava': {
      juice = 0xffe9a8; radius = .3; cutY = .34;
      const low = mesh(SPH(.27, 22, 16), M(0x9fc44a, { roughness: .52 }), 0, .3, 0);
      low.scale.set(1.05, 1, 1); body.add(low);
      const up = mesh(SPH(.22, 20, 14), M(0xb2d055, { roughness: .52 }), 0, .53, 0);
      up.scale.set(.95, .85, .95); body.add(up);
      const blush = mesh(SPH(.11), M(0xe8c85a, { roughness: .5 }), .1, .42, .2);
      blush.scale.set(1.1, 1.3, .5); body.add(blush);
      stemAndLeaf(.7, 0x4f9a3f);
      break;
    }
    case 'papaya': {
      juice = 0xffb04d; radius = .32; cutY = .36;
      const f = mesh(SPH(.32, 22, 16), M(0xd8b13f, { roughness: .55 }), 0, .4, 0);
      f.scale.set(.8, 1.25, .8);
      body.add(f);
      stemAndLeaf(.78, 0x4f9a3f);
      break;
    }
    default: {
      body.add(mesh(SPH(.32, 22, 16), M(0xf09a3c, { roughness: .5 }), 0, .36, 0));
    }
  }

  /* halves for the cutting action */
  let halves = null, cutStarted = false, collected = false;
  const group = g;
  const model = {
    group,
    focus: { y: 1.15, z: 3.3, look: .55 },
    durations: { cut: 2.2 },
    acts: {
      cut(p) {
        if (!halves && !cutStarted) {
          cutStarted = true;
          const planeA = new THREE.Plane(new THREE.Vector3(0, 1, 0), -cutY);
          const planeB = new THREE.Plane(new THREE.Vector3(0, -1, 0), cutY);
          const prep = (obj, plane) => {
            obj.traverse(o => {
              if (o.isMesh) {
                o.material = o.material.clone();
                o.material.clippingPlanes = [plane];
                o.material.clipShadows = true;
                o.material.side = THREE.DoubleSide;
              }
            });
            return obj;
          };
          const a = prep(body.clone(true), planeA);
          const b = prep(body.clone(true), planeB);
          const capA = mesh(new THREE.CircleGeometry(radius * .96, 26), M(juice, { roughness: .45 }), 0, cutY, 0);
          capA.rotation.x = -PI / 2;
          const capB = capA.clone();
          capB.rotation.x = PI / 2;
          a.add(capA);
          b.add(capB);
          halves = { a, b };
          group.add(a, b);
          body.visible = false;
          ctx.puff([0, cutY, 0], juice, 14, { speed: 1.8 });
          ctx.ring([0, cutY, 0], 0xffffff, .3, .55);
        }
        const k = clamp01(p);
        if (!halves) return;
        if (k < .28) {
          const e = k / .28;
          group.rotation.y = e * .6;
          group.position.y = e * .12;
        } else if (k < .7) {
          const e = easeOut((k - .28) / .42);
          group.rotation.y = .6;
          halves.a.position.set(-.28 * e, .12 + .18 * e, .1 * e);
          halves.b.position.set(.28 * e, .12 + .05 * e, .1 * e);
          halves.a.rotation.z = -.7 * e;
          halves.b.rotation.z = .7 * e;
          if (Math.random() < .25) ctx.puff([0, cutY + .1, 0], juice, 2, { speed: 1.2, size: .05 });
        } else {
          const e = easeInOut((k - .7) / .3);
          halves.a.position.lerp(new THREE.Vector3(1.1, .5, .5), e * .28);
          halves.b.position.lerp(new THREE.Vector3(1.2, .45, .45), e * .28);
          halves.a.scale.setScalar(1 - e * .5);
          halves.b.scale.setScalar(1 - e * .5);
          if (!collected && k > .9) { collected = true; ctx.collect(); }
        }
      }
    },
    reset() {
      group.position.set(0, 0, 0);
      group.rotation.set(0, 0, 0);
      group.scale.setScalar(1);
      if (halves) {
        halves.a.position.set(0, 0, 0);
        halves.b.position.set(0, 0, 0);
        halves.a.rotation.set(0, 0, 0);
        halves.b.rotation.set(0, 0, 0);
        halves.a.scale.setScalar(1);
        halves.b.scale.setScalar(1);
      }
    },
    idle(t) {
      body.rotation.y = Math.sin(t * .9) * .18;
      body.position.y = Math.sin(t * 1.6) * .015;
    }
  };
  return model;
}

/* ============ colour heroes ============ */
export function buildHero(key, ctx) {
  const hex = COLOURS[key] || 0x888888;
  const g = new THREE.Group();
  const suit = M(hex, { roughness: .42, metalness: .12 });
  const dark = M(shade(hex, .6), { roughness: .5 });
  const skinTone = M(0xf2c49c, { roughness: .8 });
  const giant = key === 'green';
  g.userData.baseScale = giant ? 1.25 : 1;
  if (giant) g.scale.setScalar(1.25);
  const bodyMat = giant ? M(hex, { roughness: .55 }) : suit;
  const legs = [];
  [-1, 1].forEach(s => {
    const hip = grp(g, s * .11, .74, 0);
    hip.add(mesh(CAP(.09, .5), suit, 0, -.28, 0));
    hip.add(mesh(BOX(.15, .1, .26), dark, 0, -.57, .03));
    legs.push(hip);
  });
  const pelvis = mesh(SPH(.19), suit, 0, .78, 0);
  pelvis.scale.set(1.15, .72, .85);
  g.add(pelvis);
  const torso = mesh(CAP(.2, .34), bodyMat, 0, 1.06, 0);
  torso.scale.set(1.06, 1.02, .82);
  g.add(torso);
  const chest = mesh(SPH(.21), bodyMat, 0, 1.24, 0);
  chest.scale.set(1.24, .82, .78);
  g.add(chest);
  g.add(mesh(CYL(.085, .095, .13, 12), giant ? bodyMat : skinTone, 0, 1.45, 0));
  const arms = [];
  [-1, 1].forEach(s => {
    const sh = grp(g, s * .27, 1.27, 0);
    sh.add(mesh(SPH(.1), bodyMat, 0, 0, 0));
    sh.add(mesh(CAP(.07, .44), bodyMat, 0, -.27, 0));
    sh.add(mesh(SPH(.088), giant ? bodyMat : skinTone, 0, -.52, 0));
    arms.push(sh);
  });
  const head = grp(g, 0, 1.63, 0);
  const skull = mesh(SPH(.19), key === 'green' ? M(hex, { roughness: .55 }) : M(0xf2c49c, { roughness: .8 }));
  head.add(skull);
  g.add(head);
  const lids = [];

  const maskKeys = ['red', 'blue', 'yellow', 'black'];
  if (maskKeys.includes(key)) {
    const mask = mesh(SPH(.205), M(hex === 0x2c2f36 ? 0x1f2126 : hex, { roughness: .35 }));
    mask.scale.set(1.02, 1.04, 1.02);
    head.add(mask);
    [-1, 1].forEach(s => {
      const eye = mesh(SPH(.07), M(0xffffff, { roughness: .2 }), s * .075, .03, .175);
      eye.scale.set(1, 1.25, .35);
      eye.rotation.z = s * .35;
      head.add(eye);
    });
  } else {
    [-1, 1].forEach(s => {
      head.add(mesh(SPH(.045), M(0xfdfbf3, { roughness: .3 }), s * .075, .02, .175));
      head.add(mesh(SPH(.024), M(0x1c2028, { roughness: .2 }), s * .075, .02, .207));
    });
  }
  head.add(mesh(SPH(.03), M(0xd89a76), 0, -.04, .21));

  // accessories
  const extra = new THREE.Group();
  g.add(extra);
  if (key === 'red' || key === 'blue' || key === 'yellow' || key === 'purple' || key === 'black') {
    const cape = mesh(new THREE.CylinderGeometry(.3, .55, 1.05, 16, 1, true, 0, PI), M(shade(hex, .82), { side: THREE.DoubleSide, roughness: .7 }), 0, 1.02, -.16);
    cape.rotation.y = PI;
    extra.add(cape);
  }
  if (key === 'orange') {
    const hat = mesh(CYL(.16, .18, .22, 16), M(0xffffff, { roughness: .8 }), 0, .24, 0);
    head.add(hat);
    const puff = mesh(SPH(.17), M(0xffffff, { roughness: .9 }), 0, .36, 0);
    puff.scale.set(1, .8, 1);
    head.add(puff);
    extra.add(mesh(BOX(.34, .4, .05), M(0xffffff, { roughness: .85 }), 0, 1.0, .18));
  }
  if (key === 'purple') {
    const hat = mesh(CONE(.2, .55, 16), M(0x6a3fc0, { roughness: .6 }), 0, .4, 0);
    hat.rotation.z = .12;
    head.add(hat);
    const wand = mesh(CYL(.02, .02, .5), M(0x8a5a2b), .32, 1.05, .1);
    wand.rotation.z = -.4;
    extra.add(wand);
    const tip = mesh(SPH(.05), M(0xfff3a8, { emissive: 0xffd45c, emissiveIntensity: .8 }), .44, 1.28, .1);
    extra.add(tip);
  }
  if (key === 'pink') {
    const dress = mesh(CONE(.4, .5, 20), M(0xff8fbe, { roughness: .6 }), 0, .72, 0);
    g.add(dress);
    [-1, 1].forEach(s => {
      const bun = mesh(SPH(.1), M(0x3a2a22, { roughness: .9 }), s * .18, .18, -.02);
      head.add(bun);
    });
  }
  if (key === 'black') {
    const hood = mesh(SPH(.215), M(0x23262c, { roughness: .9 }), 0, .01, -.02);
    hood.scale.set(1.05, 1.08, 1.05);
    head.add(hood);
  }
  if (key === 'white') {
    const scarf = mesh(TOR(.14, .05, 8, 20), M(0xff8f8f, { roughness: .8 }), 0, 1.34, 0);
    scarf.rotation.x = PI / 2;
    g.add(scarf);
    const pom = mesh(SPH(.06), M(0xffffff), 0, 1.27, .22);
    g.add(pom);
  }
  if (key === 'brown') {
    [-1, 1].forEach(s => {
      const ear = mesh(SPH(.075), M(0x6b4423, { roughness: .9 }), s * .14, .2, 0);
      head.add(ear);
    });
    const muzzle = mesh(SPH(.09), M(0xd9b382, { roughness: .8 }), 0, -.07, .18);
    muzzle.scale.set(1.1, .8, .8);
    head.add(muzzle);
  }
  if (key === 'green') {
    [-1, 1].forEach(s => {
      const brow = mesh(BOX(.09, .022, .02), M(0x1f6b30), s * .075, .1, .19);
      head.add(brow);
    });
  }
  // chest emblem
  const emblem = mesh(new THREE.CylinderGeometry(.062, .062, .02, 18), M(0xffffff, { roughness: .35 }), 0, 1.22, .178);
  emblem.rotation.x = PI / 2;
  g.add(emblem);

  return {
    group: g,
    focus: { y: 1.3, z: 4.1, look: .95 },
    acts: {
      dash(p) {
        const k = clamp01(p);
        g.position.x = Math.sin(k * PI * 1.2) * 2.2;
        g.rotation.z = -.3 * Math.sin(k * PI);
        arms.forEach((a, i) => { a.rotation.x = i ? -1.2 : 1.4; });
        legs.forEach((l, i) => { l.rotation.x = Math.sin(k * PI * 8 + i * PI) * .8; });
        if (Math.random() < .3) ctx.puff([0, .6, 0], 0xffffff, 2, { speed: 1.4 });
      },
      flex(p) {
        const k = clamp01(p);
        const e = Math.sin(k * PI);
        arms.forEach((a, i) => {
          a.rotation.z = (i ? 1 : -1) * (1.5 + e * .5);
          a.rotation.x = -.4;
          a.scale.setScalar(1 + e * .18);
        });
        torso.scale.set(1.08 + e * .16, 1 + e * .1, .86 + e * .12);
        g.position.y = e * .06;
        head.rotation.x = -.12;
        if (k < .15) ctx.ring([0, 1.2, 0], 0x8ef0b6, .5, .8);
      },
      spin(p) {
        const k = clamp01(p);
        g.rotation.y = easeInOut(k) * PI * 2;
        g.position.y = Math.sin(k * PI) * .35;
        arms.forEach(a => { a.rotation.z = Math.sin(k * PI * 4) * .6 + (a.position.x > 0 ? .9 : -.9); });
        if (Math.random() < .3) ctx.puff([0, 1.1, 0], 0xd6c2ff, 2, { speed: 1.2 });
      },
      dance(p) {
        const k = clamp01(p);
        g.rotation.y = Math.sin(k * PI * 4) * .4;
        g.position.y = Math.abs(Math.sin(k * PI * 4)) * .14;
        arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (1.1 + Math.sin(k * PI * 4 + i) * .4); });
        legs.forEach((l, i) => { l.rotation.x = Math.sin(k * PI * 6 + i * PI) * .3; });
      },
      smoke(p) {
        const k = clamp01(p);
        g.position.y = Math.sin(k * PI) * .55;
        g.rotation.y = easeInOut(k) * PI * .8;
        g.scale.setScalar(1 - k * .25);
        ctx.puff([0, .3, 0], 0xc9ced8, 6, { speed: 2, size: .16, grav: -.4 });
      },
      float(p) {
        const k = clamp01(p);
        g.position.y = Math.sin(k * PI * 1.4) * .5;
        arms.forEach(a => { a.rotation.z = (a.position.x > 0 ? 1 : -1) * .9; });
        if (Math.random() < .25) ctx.puff([0, 1.4, 0], 0xffffff, 2, { speed: .6, grav: -.6 });
      },
      stomp(p) {
        const e = Math.sin(clamp01(p) * PI);
        g.position.y = e * .4;
        g.scale.set(1 + e * .06, 1 - e * .08, 1 + e * .06);
        arms.forEach(a => { a.rotation.x = -.5; });
        if (p > .45 && p < .5) ctx.ring([0, .05, 0], hex, .5, .9);
      },
      swim(p) {
        const k = clamp01(p);
        g.position.x = Math.sin(k * PI * 1.2) * 1.6;
        g.rotation.z = Math.sin(k * PI * 3) * .18;
        arms.forEach((a, i) => { a.rotation.x = Math.sin(k * PI * 6 + i * PI) * 1.2; });
        if (Math.random() < .3) ctx.puff([0, .8, 0], 0x7fd0ff, 2, { speed: 1.4 });
      },
      pop(p) {
        const e = Math.sin(clamp01(p) * PI);
        g.position.y = e * .4;
        arms.forEach(a => { a.rotation.z = (a.position.x > 0 ? 1 : -1) * e * 1.4; });
      }
    },
    reset() {
      g.position.set(0, 0, 0);
      g.rotation.set(0, 0, 0);
      g.scale.setScalar(giant ? 1.25 : 1);
      head.rotation.set(0, 0, 0);
      torso.scale.set(1.08, 1, .86);
      arms.forEach(a => { a.rotation.set(0, 0, 0); a.scale.setScalar(1); });
      legs.forEach(l => l.rotation.set(0, 0, 0));
    },
    idle(t) {
      g.position.y = Math.sin(t * 2) * .012;
      head.rotation.y = Math.sin(t * .8) * .12;
      arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (.06 + Math.sin(t * 1.6 + i) * .04); });
    }
  };
}

/* ============ body parts ============ */
function headRig() {
  const g = new THREE.Group();
  const skin = M(0xf0c294, { roughness: .85 });
  const dark = M(0x2f2a2a, { roughness: .95 });
  g.add(mesh(CYL(.14, .17, .32, 18), skin, 0, .16, -.02));
  const head = grp(g, 0, .58, 0);
  const skull = mesh(SPH(.34, 26, 20), skin);
  skull.scale.set(.92, 1.06, .96);
  head.add(skull);
  const ears = [];
  [-1, 1].forEach(s => {
    const ear = grp(head, s * .31, -.01, -.01);
    const outer = mesh(SPH(.1), skin, 0, 0, 0);
    outer.scale.set(.42, 1.05, .62);
    ear.add(outer);
    const inner = mesh(SPH(.055), M(0xdb9a8c, { roughness: .8 }), s * -.03, 0, .03);
    inner.scale.set(.5, 1, .5);
    ear.add(inner);
    ears.push(ear);
  });
  const eyes = [], lids = [];
  [-1, 1].forEach(s => {
    head.add(mesh(SPH(.085), M(0xfdfbf3, { roughness: .3 }), s * .12, .06, .285));
    head.add(mesh(SPH(.045), M(0x2f5f8f, { roughness: .2 }), s * .12, .06, .345));
    head.add(mesh(SPH(.022), M(0x101418), s * .12, .06, .375));
    const lid = mesh(SPH(.088), skin, s * .12, .06, .285);
    lid.scale.set(1, .01, .4);
    head.add(lid);
    lids.push(lid);
    eyes.push(head);
  });
  const nose = grp(head, 0, -.03, .32);
  const noseMesh = mesh(SPH(.075), M(0xe2ab84, { roughness: .75 }), 0, 0, 0);
  noseMesh.scale.set(.9, 1.15, .8);
  nose.add(noseMesh);
  const jaw = grp(head, 0, -.19, .08);
  const mouth = mesh(SPH(.13), M(0x8f3a44, { roughness: .6 }), 0, -.02, .19);
  mouth.scale.set(1.15, .5, .7);
  jaw.add(mouth);
  const teeth = mesh(BOX(.19, .045, .02), M(0xfdfbf3, { roughness: .25 }), 0, .015, .265);
  jaw.add(teeth);
  const tongue = mesh(SPH(.07), M(0xe8738c, { roughness: .7 }), 0, -.03, .23);
  tongue.scale.set(1, .45, 1);
  jaw.add(tongue);
  const hair = grp(head, 0, .03, -.02);
  const cap = mesh(HEMI(.352, 22), dark, 0, 0, 0);
  cap.scale.set(.95, 1.04, 1);
  cap.rotation.x = -.16;
  hair.add(cap);
  for (let i = 0; i < 5; i++) {
    const clump = mesh(SPH(.075), dark, -.19 + i * .095, .2 + Math.sin(i * 1.4) * .03, .2);
    clump.scale.set(1, .95, .8);
    hair.add(clump);
  }
  const brush = new THREE.Group();
  const handle = mesh(BOX(.05, .03, .3), M(0x3f8fd8, { roughness: .5 }), 0, 0, -.12);
  brush.add(handle);
  const bristles = mesh(BOX(.09, .05, .11), M(0xf4f7fb, { roughness: .9 }), 0, 0, .08);
  brush.add(bristles);
  brush.visible = false;
  head.add(brush);
  return { g, head, ears, lids, nose, noseMesh, jaw, teeth, tongue, hair, brush, skull };
}
function headModel(ctx) {
  const r = headRig();
  const g = r.g;
  let brushed = false;
  return {
    group: g,
    focus: { y: 1.15, z: 2.6, look: .62 },
    durations: { brush: 1.8 },
    acts: {
      blink(p) {
        const k = clamp01(p);
        const close = Math.sin(k * PI * 2);
        r.lids.forEach(l => { l.scale.y = Math.max(.01, close); });
      },
      listen(p) {
        const k = clamp01(p);
        r.ears.forEach((e, i) => {
          e.rotation.z = (i ? 1 : -1) * Math.sin(k * PI * 6) * .22;
          e.scale.setScalar(1 + Math.sin(k * PI * 3) * .12);
        });
        if (k < .2) { ctx.ring([.36, .58, 0], 0x38c39a, .22, .8); ctx.ring([-.36, .58, 0], 0x38c39a, .22, .8); }
      },
      sniff(p) {
        const k = clamp01(p);
        r.noseMesh.scale.set(.9 + Math.sin(k * PI * 8) * .1, 1.15, .8 + Math.sin(k * PI * 8) * .1);
        r.head.rotation.x = -.06 + Math.sin(k * PI * 6) * .03;
        if (k < .5) ctx.puff([0, .55, .42], 0xcfe9ff, 3, { speed: .9, size: .04 });
      },
      open(p) {
        const k = clamp01(p);
        r.jaw.rotation.x = Math.sin(k * PI) * .5;
        if (k < .2) ctx.ring([0, .42, .3], 0xffcf5c, .2, .7);
      },
      brush(p) {
        const k = clamp01(p);
        r.brush.visible = true;
        const sweep = Math.sin(k * PI * 6);
        r.brush.position.set(sweep * .12, -.16, .3);
        r.brush.rotation.z = sweep * .3;
        r.jaw.rotation.x = .28;
        if (Math.random() < .5) ctx.puff([sweep * .12, -.18, .34], 0xeaf7ff, 2, { speed: .8, size: .035, grav: .8 });
        if (k > .95) { r.brush.visible = false; brushed = true; }
      },
      wiggle(p) {
        const k = clamp01(p);
        r.jaw.rotation.x = .35;
        r.tongue.position.x = Math.sin(k * PI * 8) * .07;
        r.tongue.scale.set(1 + Math.sin(k * PI * 6) * .2, .45, 1);
      },
      swish(p) {
        const k = clamp01(p);
        r.hair.rotation.z = Math.sin(k * PI * 7) * .18;
        r.hair.position.x = Math.sin(k * PI * 7) * .03;
        if (k < .5) ctx.puff([0, .95, 0], 0xbfe3ff, 3, { speed: 1.2, size: .04 });
      },
      nod(p) {
        const k = clamp01(p);
        r.head.rotation.x = Math.sin(k * PI * 4) * .22;
        r.head.rotation.z = Math.sin(k * PI * 2) * .08;
      }
    },
    reset() {
      g.position.set(0, 0, 0);
      g.rotation.set(0, 0, 0);
      g.scale.setScalar(1);
      r.head.rotation.set(0, 0, 0);
      r.ears.forEach(e => { e.rotation.set(0, 0, 0); e.scale.setScalar(1); });
      r.lids.forEach(l => { l.scale.y = .01; });
      r.jaw.rotation.x = 0;
      r.tongue.position.x = 0;
      r.tongue.scale.set(1, .45, 1);
      r.hair.rotation.z = 0;
      r.hair.position.x = 0;
      r.brush.visible = false;
      r.noseMesh.scale.set(.9, 1.15, .8);
    },
    idle(t) {
      r.head.rotation.y = Math.sin(t * .7) * .18;
      r.head.position.y = .58 + Math.sin(t * 1.5) * .008;
      r.lids.forEach((l, i) => {
        const blink = Math.sin(t * 1.1 + i) > .985 ? 1 : .01;
        l.scale.y = blink;
      });
    }
  };
}

function handRig() {
  const g = new THREE.Group();
  const skin = M(0xf0c294, { roughness: .8 });
  const wrist = grp(g, 0, .34, 0);
  wrist.add(mesh(CYL(.11, .13, .3, 16), skin, 0, .05, 0));
  const palm = mesh(SPH(.2), skin, 0, .38, 0);
  palm.scale.set(1.15, 1.05, .45);
  g.add(palm);
  const fingers = [];
  const xs = [-.15, -.05, .05, .15];
  xs.forEach((x, i) => {
    const f = grp(g, x, .5, 0);
    const len = i === 0 || i === 3 ? .17 : .2;
    f.add(mesh(CAP(.035, len), skin, 0, len * .6, 0));
    fingers.push(f);
  });
  const thumb = grp(g, .2, .36, .02);
  const tm = mesh(CAP(.04, .17), skin, .05, .05, .02);
  tm.rotation.z = -.9;
  thumb.add(tm);
  fingers.push(thumb);
  return { g, wrist, palm, fingers, thumb };
}
function handModel(ctx) {
  const r = handRig();
  const g = r.g;
  g.rotation.x = -.2;
  return {
    group: g,
    focus: { y: 1.2, z: 2.5, look: .55 },
    acts: {
      wave(p) {
        const k = clamp01(p);
        r.wrist.rotation.z = Math.sin(k * PI * 8) * .5;
        r.fingers.forEach((f, i) => { f.rotation.z = Math.sin(k * PI * 8 + i * .4) * .18; });
        if (k < .3) ctx.ring([0, .55, 0], 0x9fd0ff, .2, .7);
      },
      point(p) {
        const k = clamp01(p);
        r.fingers[1].rotation.x = -Math.sin(k * PI) * .1;
        r.fingers[2].rotation.x = 1.4;
        r.fingers[3].rotation.x = 1.4;
        r.fingers[0].rotation.x = 1.1;
        r.wrist.rotation.z = -.2;
        if (k < .2) ctx.ring([0, .7, 0], 0xffd166, .16, .7);
      },
      pop(p) {
        const e = Math.sin(clamp01(p) * PI);
        g.rotation.z = e * .4;
        g.position.y = e * .2;
      }
    },
    reset() {
      g.position.set(0, 0, 0);
      g.rotation.set(-.2, 0, 0);
      g.scale.setScalar(1);
      r.wrist.rotation.set(0, 0, 0);
      r.fingers.forEach(f => f.rotation.set(0, 0, 0));
    },
    idle(t) {
      g.rotation.y = Math.sin(t * .9) * .2;
      g.position.y = Math.sin(t * 1.6) * .02;
    }
  };
}

function footModel(ctx) {
  const g = new THREE.Group();
  const skin = M(0xf0c294, { roughness: .8 });
  g.add(mesh(CYL(.12, .14, .34, 16), skin, 0, .55, -.02));
  const foot = mesh(SPH(.22), skin, 0, .3, .06);
  foot.scale.set(1, .62, 1.5);
  g.add(foot);
  for (let i = 0; i < 4; i++) {
    g.add(mesh(SPH(.05), M(0xe8a888), -.15 + i * .1, .28, .38));
  }
  return {
    group: g,
    focus: { y: 1.1, z: 2.3, look: .5 },
    acts: {
      stomp(p) {
        const k = clamp01(p);
        g.position.y = Math.abs(Math.sin(k * PI * 2)) * .45;
        g.rotation.x = Math.sin(k * PI * 2) * .2;
        if (k > .48 && k < .54) ctx.ring([0, .05, 0], 0xffffff, .45, .8);
      },
      pop(p) { const e = Math.sin(clamp01(p) * PI); g.position.y = e * .3; }
    },
    reset() { g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); },
    idle(t) { g.rotation.y = Math.sin(t * .8) * .16; }
  };
}

function armModel(ctx) {
  const g = new THREE.Group();
  const skin = M(0xf0c294, { roughness: .8 });
  const shoulder = mesh(SPH(.19), skin, 0, 1.34, 0);
  g.add(shoulder);
  g.add(mesh(CYL(.22, .25, .18, 16), M(0xdfe8f2, { roughness: .8 }), 0, 1.46, 0));
  const upper = grp(g, 0, 1.3, 0);
  upper.add(mesh(CAP(.1, .42), skin, 0, -.24, 0));
  const elbowJoint = grp(upper, 0, -.52, 0);
  const ball = mesh(SPH(.11), M(0xe8b48e), 0, 0, 0);
  elbowJoint.add(ball);
  const fore = grp(elbowJoint, 0, 0, 0);
  fore.add(mesh(CAP(.085, .38), skin, 0, -.22, 0));
  const hand = mesh(SPH(.1), skin, 0, -.46, 0);
  hand.scale.set(1, 1.1, .6);
  fore.add(hand);
  return { g, shoulder, upper, elbowJoint, fore, hand };
}
function limbModel(ctx, kind) {
  const r = armModel(ctx);
  const g = r.g;
  if (kind === 'knee') {
    g.rotation.z = 0;
    g.scale.setScalar(.9);
  }
  return {
    group: g,
    focus: { y: 1.3, z: 2.8, look: .85 },
    acts: {
      bend(p) {
        const k = clamp01(p);
        const ang = Math.sin(k * PI) * (kind === 'elbow' ? 1.4 : 1.1);
        r.fore.rotation.x = -ang;
        r.upper.rotation.x = ang * .25;
        if (k < .15) ctx.ring([0, .8, 0], 0xffd166, .22, .7);
      },
      shrug(p) {
        const k = clamp01(p);
        g.position.y = Math.sin(k * PI) * .16;
        r.upper.rotation.z = Math.sin(k * PI) * .5;
        r.shoulder.scale.setScalar(1 + Math.sin(k * PI) * .15);
        if (k < .2) ctx.ring([0, 1.4, 0], 0x9fd0ff, .2, .7);
      },
      wave(p) {
        const k = clamp01(p);
        r.fore.rotation.z = Math.sin(k * PI * 8) * .5;
        if (k < .2) ctx.ring([0, 1.5, 0], 0x9fd0ff, .2, .7);
      },
      pop(p) { const e = Math.sin(clamp01(p) * PI); g.position.y = e * .25; }
    },
    reset() {
      g.position.set(0, 0, 0);
      g.rotation.set(0, 0, 0);
      g.scale.setScalar(kind === 'knee' ? .9 : 1);
      r.fore.rotation.set(0, 0, 0);
      r.upper.rotation.set(0, 0, 0);
      r.shoulder.scale.setScalar(1);
    },
    idle(t) {
      g.rotation.y = Math.sin(t * .8) * .16;
      r.fore.rotation.z = Math.sin(t * 1.4) * .05;
    }
  };
}

function kneeModel(ctx) {
  const g = new THREE.Group();
  const skin = M(0xf0c294, { roughness: .8 });
  const shorts = M(0x3d6fb8, { roughness: .75 });
  g.add(mesh(CYL(.2, .19, .3, 16), shorts, 0, 1.3, 0));
  const thigh = grp(g, 0, 1.15, 0);
  thigh.add(mesh(CAP(.145, .44), skin, 0, -.22, 0));
  thigh.add(mesh(SPH(.155), M(0xe8b48e, { roughness: .78 }), 0, -.5, 0));
  const shin = grp(thigh, 0, -.5, 0);
  shin.add(mesh(CAP(.12, .46), skin, 0, -.24, 0));
  const foot = mesh(SPH(.13), skin, 0, -.5, .09);
  foot.scale.set(.9, .55, 1.8); shin.add(foot);
  return {
    group: g,
    focus: { y: 1.0, z: 3.0, look: .68 },
    acts: {
      bend(p) {
        const k = clamp01(p);
        const a = Math.sin(k * PI) * 1.2;
        shin.rotation.x = -a; thigh.rotation.x = a * .22;
        if (k < .15) ctx.ring([0, .66, .1], 0xffd166, .22, .7);
      },
      kick(p) { shin.rotation.x = -Math.sin(clamp01(p) * PI) * 1.5; },
      pop(p) { g.position.y = Math.sin(clamp01(p) * PI) * .22; }
    },
    reset() {
      g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1);
      thigh.rotation.set(0, 0, 0); shin.rotation.set(0, 0, 0);
    },
    idle(t) { g.rotation.y = Math.sin(t * .8) * .16; shin.rotation.x = Math.sin(t * 1.3) * .05; }
  };
}

function shoulderModel(ctx) {
  const g = new THREE.Group();
  const skin = M(0xf0c294, { roughness: .8 });
  const shirt = M(0x3d6fb8, { roughness: .75 });
  g.add(mesh(BOX(.54, .8, .34), shirt, -.2, 1.02, 0));
  g.add(mesh(CYL(.16, .17, .1, 16), shirt, -.2, 1.44, 0));
  const sh = grp(g, .09, 1.36, 0);
  sh.add(mesh(SPH(.19), skin, 0, 0, 0));
  const arm = grp(sh, .04, -.08, 0);
  arm.add(mesh(CAP(.115, .5), skin, 0, -.3, 0));
  const elbow = grp(arm, 0, -.56, 0);
  elbow.add(mesh(SPH(.115), M(0xe8b48e, { roughness: .78 }), 0, 0, 0));
  elbow.add(mesh(CAP(.095, .44), skin, 0, -.24, 0));
  const hand = mesh(SPH(.1), skin, 0, -.5, 0);
  hand.scale.set(1, 1.1, .6); elbow.add(hand);
  return {
    group: g,
    focus: { y: 1.2, z: 3.1, look: .92 },
    acts: {
      shrug(p) {
        const k = clamp01(p);
        sh.position.y = 1.36 + Math.sin(k * PI) * .14;
        sh.rotation.z = -Math.sin(k * PI) * .45;
        if (k < .2) ctx.ring([.1, 1.5, 0], 0x9fd0ff, .22, .7);
      },
      wave(p) { arm.rotation.z = -1.15 + Math.sin(clamp01(p) * PI * 8) * .35; },
      pop(p) { g.position.y = Math.sin(clamp01(p) * PI) * .2; }
    },
    reset() {
      g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1);
      sh.position.set(.09, 1.36, 0); sh.rotation.set(0, 0, 0);
      arm.rotation.set(0, 0, 0); elbow.rotation.set(0, 0, 0);
    },
    idle(t) { g.rotation.y = Math.sin(t * .8) * .14; sh.rotation.z = Math.sin(t * 1.1) * .03; }
  };
}

export function buildBody(key, ctx) {
  if (key === 'finger') {
    const m = handModel(ctx);
    m.acts.point = m.acts.point || m.acts.wave;
    return m;
  }
  if (key === 'foot') return footModel(ctx);
  if (key === 'knee') return kneeModel(ctx);
  if (key === 'elbow') return limbModel(ctx, 'elbow');
  if (key === 'shoulder') return shoulderModel(ctx);
  return headModel(ctx);
}

/* ============ words ============ */
export function buildWord(key, ctx) {
  const g = new THREE.Group();
  const spin = new THREE.Group();
  g.add(spin);
  let focus = { y: 1.15, z: 3.3, look: .55 };
  switch (key) {
    case 'table': {
      const wood = M(0xb07a44, { roughness: .7 });
      const top = mesh(BOX(1.5, .1, .9), wood, 0, .66, 0);
      spin.add(top);
      [[-.62, -.35], [.62, -.35], [-.62, .35], [.62, .35]].forEach(p => {
        spin.add(mesh(BOX(.1, .62, .1), M(0x9a6738, { roughness: .75 }), p[0], .33, p[1]));
      });
      break;
    }
    case 'ball': {
      const b = mesh(SPH(.42, 26, 20), M(0xef4b5c, { roughness: .35 }), 0, .48, 0);
      spin.add(b);
      for (let i = 0; i < 3; i++) {
        const ring = mesh(TOR(.42, .035, 6, 30), M(i === 1 ? 0x2f8fd8 : 0xf5c518, { roughness: .4 }), 0, .48, 0);
        ring.rotation.set(i * .9, i * 1.2, 0);
        spin.add(ring);
      }
      break;
    }
    case 'book': {
      spin.add(mesh(BOX(.9, .1, .64), M(0x3f7fc4, { roughness: .6 }), 0, .3, 0));
      spin.add(mesh(BOX(.84, .09, .6), M(0xf7f3e6, { roughness: .8 }), .03, .33, 0));
      spin.add(mesh(BOX(.9, .1, .64), M(0x2f6aa8, { roughness: .6 }), 0, .4, 0));
      spin.add(mesh(BOX(.12, .24, .68), M(0x24527e), -.42, .35, 0));
      break;
    }
    case 'water':
    case 'milk': {
      const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .35, roughness: .05, metalness: 0, transmission: .6 });
      spin.add(mesh(CYL(.24, .2, .6, 20, 1, true), glassMat, 0, .42, 0));
      const liquid = mesh(CYL(.22, .19, .46, 20), M(key === 'milk' ? 0xfdfbf3 : 0x8fd0ff, { roughness: key === 'milk' ? .8 : .15 }), 0, .38, 0);
      spin.add(liquid);
      break;
    }
    case 'door': {
      const frame = M(0xd8b98a, { roughness: .7 });
      spin.add(mesh(BOX(.9, 1.3, .16), frame, 0, .65, 0));
      const panel = mesh(BOX(.74, 1.14, .06), M(0xb98f5f, { roughness: .7 }), 0, .65, .1);
      spin.add(panel);
      spin.add(mesh(SPH(.07), M(0xf0d98a, { metalness: .6, roughness: .3 }), .28, .62, .16));
      focus = { y: 1.25, z: 3.4, look: .75 };
      break;
    }
    case 'tree': {
      spin.add(mesh(CYL(.11, .16, .9, 12), M(0x8a5c33, { roughness: .9 }), 0, .45, 0));
      [[0, 1.15, 0, .5], [-.3, .95, .1, .34], [.32, 1.0, -.08, .36], [.05, 1.4, .05, .3]].forEach(p => {
        spin.add(mesh(SPH(p[3], 16, 12), M(0x3f9a4a, { roughness: .85 }), p[0], p[1], p[2]));
      });
      focus = { y: 1.3, z: 3.8, look: .95 };
      break;
    }
    case 'flower': {
      spin.add(mesh(CYL(.03, .04, .9), M(0x3f8a3f), 0, .45, 0));
      const leaf = mesh(SPH(.14), M(0x4f9a4a), .12, .5, 0);
      leaf.scale.set(1, .3, .6);
      spin.add(leaf);
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * PI * 2;
        const petal = mesh(SPH(.12), M(0xff6fa8, { roughness: .5 }), Math.cos(a) * .19, .95 + Math.sin(a) * .19 * .2, Math.sin(a) * .19);
        petal.scale.set(1, .45, 1.55);
        petal.rotation.y = -a;
        spin.add(petal);
      }
      spin.add(mesh(SPH(.1), M(0xf5c518, { roughness: .5 }), 0, .95, 0));
      break;
    }
    case 'kite': {
      const body = mesh(BOX(.6, .6, .03), M(0xef4b5c, { roughness: .5 }), 0, .95, 0);
      body.rotation.z = PI / 4;
      spin.add(body);
      for (let i = 0; i < 4; i++) {
        spin.add(mesh(BOX(.12, .1, .02), M(i % 2 ? 0xf5c518 : 0x3f8fd8), 0, .6 - i * .16, 0));
      }
      break;
    }
    case 'sun': {
      const core = mesh(SPH(.34, 22, 16), M(0xffd23f, { emissive: 0xffb02e, emissiveIntensity: .8, roughness: .4 }), 0, .8, 0);
      spin.add(core);
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * PI * 2;
        const ray = mesh(CONE(.07, .28, 8), M(0xffb02e, { emissive: 0xff9a1f, emissiveIntensity: .5 }), Math.cos(a) * .5, .8 + Math.sin(a) * .5, 0);
        ray.rotation.z = -a - PI / 2;
        spin.add(ray);
      }
      focus = { y: 1.25, z: 3.0, look: .8 };
      break;
    }
    case 'car': {
      spin.add(mesh(BOX(1.3, .34, .6), M(0xe8483c, { roughness: .35, metalness: .25 }), 0, .42, 0));
      spin.add(mesh(BOX(.66, .32, .55), M(0xd83a2f, { roughness: .35 }), -.05, .7, 0));
      spin.add(mesh(BOX(.5, .2, .56), M(0xbfe6ff, { roughness: .1, metalness: .3 }), -.05, .72, .01));
      [[-.42, .22], [.42, .22], [-.42, -.22], [.42, -.22]].forEach(p => {
        const w = mesh(CYL(.14, .14, .1, 14), M(0x2a2f38, { roughness: .8 }), p[0], .28, p[1]);
        w.rotation.x = PI / 2;
        spin.add(w);
      });
      focus = { y: 1.15, z: 3.2, look: .45 };
      break;
    }
    case 'shoe': {
      const sole = mesh(BOX(.7, .1, .26), M(0xf4f7fb, { roughness: .7 }), 0, .22, 0);
      spin.add(sole);
      const upper = mesh(SPH(.3), M(0x3d8bff, { roughness: .5 }), -.02, .32, 0);
      upper.scale.set(1.15, .55, .45);
      spin.add(upper);
      spin.add(mesh(BOX(.14, .1, .24), M(0xf4f7fb), .22, .3, 0));
      focus = { y: 1.05, z: 2.9, look: .35 };
      break;
    }
    default: {
      spin.add(mesh(SPH(.34, 20, 16), M(0x3f8fd8, { roughness: .5 }), 0, .5, 0));
    }
  }
  return {
    group: g,
    focus,
    acts: {
      pop(p) {
        const e = Math.sin(clamp01(p) * PI);
        spin.position.y = e * .35;
        spin.rotation.y = e * PI * .5;
        spin.scale.setScalar(1 + e * .1);
      },
      bounce(p) {
        const k = clamp01(p);
        spin.position.y = Math.abs(Math.sin(k * PI * 3)) * .6;
        spin.rotation.x = Math.sin(k * PI * 3) * .3;
        if (k < .2) ctx.ring([0, .05, 0], 0xffffff, .35, .7);
      },
      sway(p) {
        const k = clamp01(p);
        spin.rotation.z = Math.sin(k * PI * 4) * .12;
        spin.rotation.y = Math.sin(k * PI * 3) * .3;
      },
      fly(p) {
        const k = clamp01(p);
        spin.position.y = Math.sin(k * PI * 1.5) * 1.1;
        spin.rotation.z = Math.sin(k * PI * 4) * .25;
        spin.rotation.y = k * PI * .8;
      },
      drive(p) {
        const k = clamp01(p);
        spin.position.x = Math.sin(k * PI * 1.2) * 1.7;
        spin.rotation.z = Math.sin(k * PI * 4) * .06;
        if (Math.random() < .4) ctx.puff([-.6, .15, 0], 0xc9ced8, 1, { speed: .7, size: .06, grav: .2 });
      },
      spin(p) {
        spin.rotation.z = clamp01(p) * PI * 2;
        spin.position.y = Math.sin(clamp01(p) * PI) * .3;
      }
    },
    reset() {
      g.position.set(0, 0, 0);
      g.rotation.set(0, 0, 0);
      g.scale.setScalar(1);
      spin.position.set(0, 0, 0);
      spin.rotation.set(0, 0, 0);
      spin.scale.setScalar(1);
    },
    idle(t) {
      spin.rotation.y = Math.sin(t * .8) * .35;
      spin.position.y = Math.sin(t * 1.4) * .025;
    }
  };
}
