import * as THREE from '/vendor/three.module.js';

export const PI = Math.PI;
export const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = t => 1 - Math.pow(1 - t, 3);
export const easeIn = t => t * t * t;
export const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeBack = t => {
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
export const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];

export const M = (color, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .62, metalness: .04 }, extra || {}));
export const SPH = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);
export const HEMI = (r, w = 18) => new THREE.SphereGeometry(r, w, Math.max(6, Math.round(w / 2)), 0, PI * 2, 0, PI / 2);
export const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const CYL = (rt, rb, h, s = 18) => new THREE.CylinderGeometry(rt, rb, h, s);
export const CONE = (r, h, s = 16) => new THREE.ConeGeometry(r, h, s);
export const TOR = (r, t, s = 10, rs = 36) => new THREE.TorusGeometry(r, t, s, rs);
export const CAP = (r, l) => new THREE.CapsuleGeometry(Math.max(.004, r), Math.max(.004, l), 5, 12);
export const TUBE = (pts, r, seg = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 8, false);

export function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
export function grp(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (parent) parent.add(g);
  return g;
}
export function shade(hex, f) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(f);
  return c.getHex();
}
export function face(parent, hr, o = {}) {
  // eyes + nose + mouth shared by creatures and the head model
  const eyeW = o.white || 0xfdfbf3;
  [-1, 1].forEach(s => {
    parent.add(mesh(SPH(hr * .2), M(eyeW, { roughness: .3 }), s * hr * .5, hr * .2, hr * .72));
    parent.add(mesh(SPH(hr * .11), M(0x1d222b, { roughness: .2 }), s * hr * .52, hr * .2, hr * .87));
    parent.add(mesh(SPH(hr * .04), M(0xffffff, { emissive: 0xffffff, emissiveIntensity: .7 }), s * hr * .57, hr * .28, hr * .93));
  });
}
