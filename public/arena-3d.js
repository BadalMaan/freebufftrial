import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

// Every champion is a downloaded, textured character. Four ship their own
// Idle / Walk / Run / Attack clips; SPIDER is a Mixamo scan painted by material
// name; SUPERHERO drives the same Mixamo skeleton; KRATOS is a high-poly scan
// with no skeleton at all, so he is acted as a rigid body (see applyRigidBody).
const CHAR_FILES = {
  giant:    { url: '/models/opt/ogre.glb?v=4',            height: 5.15 },
  wizard:   { url: '/models/opt/wizard.glb?v=4',                           height: 4.98 },
  warrior:  { url: '/models/opt/knight.glb?v=4',            height: 4.92 },
  captain:  { url: '/models/opt/spiderman.glb?v=8',                     height: 4.88 },
  spartan:  { url: '/models/opt/superhero.glb?v=2',                        height: 5.10 },
  reaper:   { url: '/models/opt/kratos.glb?v=3',                        height: 5.20 },
  zombie:   { url: '/models/opt/zombie.glb?v=1',                        height: 4.95 },
  soldier:  { url: '/models/opt/soldier.glb?v=1',                       height: 5.05 }
};


// Six different bodies at six different sizes: the ogre towers over the rest,
// the spider is the lightest and shortest.
const LOOKS = {
  giant:   { model: 'giant',   height: 5.20 },
  wizard:  { model: 'wizard',  height: 4.98 },
  warrior: { model: 'warrior', height: 4.92 },
  // The web-slinger ships four unnamed Mixamo clips; its clips tell us nothing,
  // so the rig layer acts every pose and the model stays clean. The GLB carries
  // no image data, so the suit is painted from its own material names.
  captain: {
    model: 'captain', height: 4.88, restOnly: true,
    paint: {
      mask: '#c1121f', torso: '#c1121f', hands: '#c1121f', boots: '#c1121f',
      legs: '#1d4ed8', upperweb: '#101014', eyeout: '#08080c',
      lensenv: '#f2f7ff', logoenv: '#f2f7ff', Material: '#c1121f'
    }
  },
  // SUPERHERO: the full-body scan, 83k tris with its own painted texture set and
  // a Mixamo skeleton, so the rig layer acts its stance and every move.
  spartan: { model: 'spartan', height: 5.10, restOnly: true },
  // KRATOS: a 144k-tri, 22-texture scan. No skeleton and no clips: the export's
  // own node chain already stands it upright, and its baked T-pose was relaxed
  // into an A-pose in the model file itself, so the body is driven as a rigid
  // fighter with nothing posed at load time.
  reaper:  { model: 'reaper', height: 5.20, restOnly: true, rigid: true },
  // ZOMBIE: a full-body scan on a Mixamo skeleton; the rig layer acts every pose.
  zombie:  { model: 'zombie', height: 4.95, restOnly: true },
  // SOLDIER: tactical commando with a cybernetic arm, same skeleton family.
  soldier: { model: 'soldier', height: 5.05, restOnly: true }
};
const lookOf = (id) => LOOKS[id] || LOOKS.warrior;
const modelOf = (id) => lookOf(id).model;

// Per-champion action flavour: how far they lunge, how high they leap, how they
// react to a hit and how they celebrate. Keeps every fighter's motion distinct.
const STYLES = {
  giant:   { lean: 1.20, lunge: 1.22, jump: 1.10, lap: 1.10, recoil: 1.25, taunt: 'roar' },
  wizard:  { lean: 0.82, lunge: 0.68, jump: 0.80, lap: 0.72, recoil: 0.90, taunt: 'spin' },
  warrior: { lean: 0.95, lunge: 1.05, jump: 0.95, lap: 1.00, recoil: 1.00, taunt: 'salute' },
  // SPIDER: light, springy, leaps twice as high and lands in a crouch.
  captain: { lean: 0.84, lunge: 1.26, jump: 1.30, lap: 1.18, recoil: 0.90, taunt: 'fly' },
  // SUPERHERO: athletic and springy, leaps high and lands in a deep crouch.
  spartan: { lean: 1.02, lunge: 1.18, jump: 1.20, lap: 1.12, recoil: 0.94, taunt: 'fly' },
  // KRATOS: heavy, forward-driving, holds the centre and roars.
  reaper:  { lean: 0.96, lunge: 1.14, jump: 0.94, lap: 1.02, recoil: 0.90, taunt: 'roar' },
  // ZOMBIE: slow, lurching, shrugs off hits and keeps coming.
  zombie:  { lean: 1.10, lunge: 0.86, jump: 0.70, lap: 0.80, recoil: 0.80, taunt: 'lurch' },
  // SOLDIER: drilled and precise, short sharp lunges, marches on the spot.
  soldier: { lean: 0.92, lunge: 1.08, jump: 1.00, lap: 1.06, recoil: 0.96, taunt: 'march' }
};

// How each champion goes down and comes back. air: seconds thrown; fly/slide:
// distance thrown and slid; lift: height of the throw; lie: how flat; flip/spin:
// a backflip or a pirouette on the way down; front: lands face down; kip: springs
// up; crawl: pace, distance and how far the chest lifts; rise: share of the
// recovery window the stand-up takes (smaller is quicker).
const TAU = Math.PI * 2;
const KO = {
  // Ogre: a felled tree. Slow topple, huge bounce, drags himself back, heavy rise.
  giant:   { air: .62, fly: .30, slide: .16, lift: .12, lie: 1.0, heavy: true, bounce: 1.6, twist: .6, whip: .6, crawl: { rate: .85, dist: .26, prop: .34 }, rise: 1.0 },
  // Wizard: spun round by the blast, robes flying, scoots back on his elbows.
  wizard:  { air: .58, fly: .50, slide: .12, lift: .35, lie: .98, spin: true, bounce: 1.0, twist: 1.2, whip: 1.0, crawl: { rate: 1.25, dist: .30, prop: .42 }, rise: .9 },
  // Knight: armour crashes down flat, slides, crawls back, rises shield-first.
  warrior: { air: .52, fly: .42, slide: .24, lift: .22, lie: 1.0, heavy: true, bounce: 1.2, twist: .8, whip: .8, crawl: { rate: 1.05, dist: .28, prop: .38 }, rise: .95 },
  // Spider: flips backwards through the hit, lands face down, scuttles on all
  // fours and springs up.
  captain: { air: .62, fly: .62, slide: .10, lift: .85, lie: .9, flip: true, front: true, bounce: .7, twist: .9, whip: 1.4, kip: true, crawl: { rate: 2.3, dist: .44, prop: .3 }, rise: .6 },
  // Superhero: blasted through the air, skids face down, pushes up, kips to his feet.
  spartan: { air: .66, fly: .78, slide: .30, lift: .60, lie: .95, front: true, bounce: .9, twist: .7, whip: 1.2, kip: true, crawl: { rate: 1.6, dist: .32, prop: .38 }, rise: .7 },
  // God of war: falls like a statue, slams hard, claws back and rises slowly.
  reaper:  { air: .5, fly: .34, slide: .14, lift: .1, lie: .96, heavy: true, bounce: 1.4, twist: .5, whip: .5, crawl: { rate: .9, dist: .24, prop: .34 }, rise: .95 },
  // Zombie: pitches forward onto its face, drags itself along on its arms,
  // then lurches upright as if nothing happened.
  zombie:  { air: .55, fly: .30, slide: .18, lift: .12, lie: .95, front: true, heavy: true, bounce: .9, twist: 1.1, whip: .7, crawl: { rate: .7, dist: .20, prop: .26 }, rise: 1.0 },
  // Soldier: blown off his feet, rolls with it, crawls to cover fast, back up drilled.
  soldier: { air: .56, fly: .55, slide: .22, lift: .40, lie: 1.0, bounce: 1.0, twist: .8, whip: 1.0, crawl: { rate: 1.9, dist: .36, prop: .44 }, rise: .75 }
};

// ---- Skeleton control ---------------------------------------------------
// Both rig families are addressed through one set of slots (Mixamo style names
// for the four new champions, lowercase names for the ogre and the knight).
const RIG_SLOTS = {
  pelvis: [/^Hips$/, /pelvis/i],
  // Mixamo scans name the stack Spine, Spine1, Spine2 (no zero padding); the
  // Blender exports use spine1/spine2. Both families have to answer, or the
  // spider and superhero lose every torso bend in the movelist.
  spineA: [/^Spine02$/, /^Spine2$/, /^spine1$/],
  spineB: [/^Spine01$/, /^Spine1$/, /^spine2$/],
  spineC: [/^Spine$/, /^chest$/],
  neck:   [/^neck$/i],
  head:   [/^Head$/i],
  armL:   [/^LeftArm$/, /^upperarm_L$/],
  armR:   [/^RightArm$/, /^upperarm_R$/],
  foreL:  [/^LeftForeArm$/, /^forearm_L$/],
  foreR:  [/^RightForeArm$/, /^forearm_R$/],
  handL:  [/^LeftHand$/, /^hand_L$/],
  handR:  [/^RightHand$/, /^hand_R$/],
  legL:   [/^LeftUpLeg$/, /^thigh_L$/],
  legR:   [/^RightUpLeg$/, /^thigh_R$/],
  shinL:  [/^LeftLeg$/, /^shin_L$/],
  shinR:  [/^RightLeg$/, /^shin_R$/],
  footL:  [/^LeftFoot$/, /^foot_L$/],
  footR:  [/^RightFoot$/, /^foot_R$/]
};

// Resting posture: each champion stands differently before anything happens.
const STANCE = {
  giant:     { spineB: [.05, 0, 0], armL: [-.12, 0, -.22], armR: [-.12, 0, .22], head: [.02, 0, 0] },
  warrior:   { spineB: [.02, .06, 0], armL: [-.22, 0, -.30], armR: [-.10, 0, .16], head: [0, .05, 0] },
  zombie:    { spineB: [.13, 0, 0], spineC: [.10, 0, .05], head: [.09, .04, 0], armL: [-.48, 0, -.14], armR: [-.42, 0, .14] },
  wizard:    { spineB: [-.02, 0, 0], armL: [-.16, 0, -.30], armR: [-.20, 0, .18], head: [-.02, 0, 0] },
  soldier:   { spineB: [.03, -.05, 0], armL: [-.16, 0, -.14], armR: [-.28, 0, .10], foreR: [-.55, 0, 0], head: [0, -.04, 0] },
  superhero: { spineB: [-.04, 0, 0], armL: [-.10, 0, -.30], armR: [-.10, 0, .30], head: [-.03, 0, 0] },
  // SPIDER: knees loaded, arms out and low, weight forward — a perched stance
  // even before the first bell, so he never reads as a mannequin.
  captain:   { spineB: [.10, 0, 0], spineC: [.06, 0, 0], head: [-.06, 0, 0], armL: [-.18, 0, -.52], armR: [-.18, 0, .52], foreL: [-.45, 0, 0], foreR: [-.45, 0, 0], legL: [-.16, 0, 0], legR: [.12, 0, 0], shinL: [.26, 0, 0], shinR: [.18, 0, 0] },
  // Shoulders square, fists loose, chin up: a hero waiting for the bell.
  spartan:   { spineB: [-.05, 0, 0], armL: [-.14, 0, -.34], armR: [-.14, 0, .34], head: [-.04, 0, 0], legL: [-.06, 0, 0], legR: [.05, 0, 0] },
  // Blade forward, off shoulder dropped, weight on the back foot.
  reaper:    { spineB: [.03, .10, 0], armL: [-.20, 0, -.28], armR: [-.55, .16, .34], foreR: [-1.05, 0, 0], head: [.01, -.08, 0], legL: [-.09, 0, 0], legR: [.07, 0, 0], shinL: [.12, 0, 0] }
};

// Shared knockdown shape; per-champion parameters keep the sprawl different.
function makeFall(c) {
  const sp = c.spread == null ? 1.2 : c.spread;
  const head = c.head == null ? .24 : c.head;
  const legL = c.legL == null ? -.34 : c.legL;
  const legR = c.legR == null ? -.22 : c.legR;
  const knee = c.knee == null ? .45 : c.knee;
  // Lying on the back, a knee bent further than its thigh is raised drives the
  // foot down through the terrace: keep each shin at or above the floor line.
  const kL = Math.min(knee, -legL * .9 + .04), kR = Math.min(knee * .7, -legR * .9 + .04);
  return { dur: 1.15, keys: [
    { t: 0, p: { armL: [-.9, 0, -sp * .7], armR: [-.9, 0, sp * .7], spineB: [-.22, 0, 0], head: [-.28, 0, 0] } },
    { t: .5, p: { armL: [-1.9 - sp * .2, 0, -sp], armR: [-1.9 - sp * .2, 0, sp], foreL: [-.4, 0, 0], foreR: [-.3, 0, 0], spineB: [.16, 0, 0], head: [head, 0, 0], legL: [legL, 0, 0], legR: [legR, 0, 0], shinL: [kL, 0, 0], shinR: [kR, 0, 0] } },
    { t: 1, p: { armL: [-2.0 - sp * .15, 0, -sp * 1.05], armR: [-2.0 - sp * .15, 0, sp * 1.05], foreL: [-.35, 0, 0], foreR: [-.25, 0, 0], spineB: [.1, 0, 0], head: [head * 1.1, 0, 0], legL: [legL * .9, 0, 0], legR: [legR * .9, 0, 0], shinL: [kL * .85, 0, 0], shinR: [kR * .85, 0, 0] } }
  ] };
}

// Shared recoil shape (arm spread and torso arch are per champion).
function makeHurt(c) {
  const sp = c.spread == null ? 1.0 : c.spread;
  const arch = c.arch == null ? -.28 : c.arch;
  const head = c.head == null ? -.3 : c.head;
  const twist = c.twist == null ? .08 : c.twist;
  return { dur: .8, keys: [
    { t: 0, p: { armL: [-1.1, 0, -sp], armR: [-1.1, 0, sp], foreL: [-.5, 0, 0], foreR: [-.5, 0, 0], spineB: [arch, 0, twist], spineC: [arch * .6, 0, twist * .5], head: [head, 0, 0], legL: [-.16, 0, 0], legR: [.12, 0, 0], shinL: [.28, 0, 0] } },
    { t: .34, p: { armL: [-.75, 0, -sp * .8], armR: [-.75, 0, sp * .8], foreL: [-.45, 0, 0], foreR: [-.45, 0, 0], spineB: [arch * .55, 0, twist * .6], head: [head * .6, 0, 0], legL: [-.08, 0, 0], legR: [.05, 0, 0], shinL: [.14, 0, 0] } },
    { t: 1, p: { armL: [-.4, 0, -sp * .35], armR: [-.4, 0, sp * .35], spineB: [.06, 0, 0], head: [.05, 0, 0] } }
  ] };
}

// Shared airborne, recovery and stride shapes. Every champion feeds its own
// amplitudes in, so the leap, the push off the floor and the victory run all
// stay recognisable per fighter.
function makeJump(c) {
  const arm = c.arm == null ? 1 : c.arm;
  const stride = c.stride == null ? .55 : c.stride;
  return { dur: .68, keys: [
    { t: 0, p: { legL: [-.3, 0, 0], legR: [-.3, 0, 0], shinL: [.5, 0, 0], shinR: [.5, 0, 0], spineB: [.16, 0, 0], armL: [-.25, 0, -.22], armR: [-.25, 0, .22] } },
    { t: .3, p: { legL: [stride * .5, 0, 0], legR: [-stride, 0, 0], shinL: [.85, 0, 0], shinR: [.2, 0, 0], spineB: [-.1, 0, 0], armL: [-1.35 * arm, 0, -.5], armR: [-1.35 * arm, 0, .5], foreL: [-.3, 0, 0], foreR: [-.3, 0, 0], head: [-.12, 0, 0] } },
    { t: .66, p: { legL: [-stride * .4, 0, 0], legR: [.18, 0, 0], shinL: [.3, 0, 0], shinR: [.62, 0, 0], spineB: [.1, 0, 0], armL: [-.5, 0, -.4], armR: [-.5, 0, .4] } },
    { t: 1, p: { legL: [-.1, 0, 0], legR: [-.1, 0, 0], shinL: [.18, 0, 0], shinR: [.18, 0, 0], armL: [-.2, 0, -.2], armR: [-.2, 0, .2] } }
  ] };
}

function makeGetup(c) {
  const brace = c.brace == null ? .6 : c.brace;
  return { dur: .95, keys: [
    // Lying: one arm tucked under the chest, the near knee already drawn up.
    { t: 0, p: { spineB: [.44, 0, .10], spineC: [.22, 0, .06], head: [.30, 0, .06], legL: [-.95, 0, 0], legR: [-.30, 0, 0], shinL: [1.40, 0, 0], shinR: [.55, 0, 0], armL: [-1.55, 0, -.55], armR: [-1.30, 0, .45], foreL: [-.55, 0, 0], foreR: [-.45, 0, 0] } },
    // Hands planted, chest peeling off the floor.
    { t: .28, p: { spineB: [.60, 0, .06], spineC: [.34, 0, 0], head: [.10, 0, 0], legL: [-1.20 * brace, 0, 0], legR: [-.42, 0, 0], shinL: [1.55 * brace, 0, 0], shinR: [.80, 0, 0], armL: [-1.72, 0, -.35], armR: [-1.72, 0, .35], foreL: [-1.05, 0, 0], foreR: [-1.05, 0, 0] } },
    // Hands and knees: hips up over the front foot.
    { t: .54, p: { spineB: [.50, 0, 0], spineC: [.24, 0, 0], head: [.02, 0, 0], legL: [-1.32 * brace, 0, 0], legR: [-.30, 0, 0], shinL: [1.50 * brace, 0, 0], shinR: [.62, 0, 0], armL: [-1.05, 0, -.45], armR: [-1.00, 0, .42], foreL: [-.50, 0, 0], foreR: [-.46, 0, 0] } },
    // Weight over the feet, hands leave the floor.
    { t: .78, p: { spineB: [.32, 0, 0], spineC: [.14, 0, 0], head: [-.04, 0, 0], legL: [-.52, 0, 0], legR: [-.16, 0, 0], shinL: [.78, 0, 0], shinR: [.22, 0, 0], armL: [-.45, 0, -.40], armR: [-.40, 0, .38] } },
    // Upright, carrying the last of the sway.
    { t: 1, p: { spineB: [.04, 0, 0], spineC: [0, 0, 0], head: [-.02, 0, 0], legL: [-.06, 0, 0], shinL: [.10, 0, 0], armL: [-.10, 0, -.12], armR: [-.10, 0, .12] } }
  ] };
}

// Crawling clear after a knockdown. Face down: hands and knees, opposite limbs
// reaching together. On the back: propped on the elbows, heels digging in turn
// to scoot the body away. One loop is two steps; the root adds the pulses.
function makeCrawl(front) {
  const pose = front
    ? (a) => ({ spineB: [-.2, 0, 0], spineC: [-.12, 0, 0], head: [-.55, 0, 0],
      armL: [-1.45 - .35 * a, 0, -.18], armR: [-1.45 + .35 * a, 0, .18], foreL: [-.25 + .2 * a, 0, 0], foreR: [-.25 - .2 * a, 0, 0],
      legL: [-1.25 + .3 * a, 0, 0], legR: [-1.25 - .3 * a, 0, 0], shinL: [1.7, 0, 0], shinR: [1.7, 0, 0] })
    : (a) => ({ spineB: [.38, 0, 0], spineC: [.2, 0, 0], head: [.32, 0, 0],
      armL: [.55, 0, -.38], armR: [.55, 0, .38], foreL: [-1.25, 0, 0], foreR: [-1.25, 0, 0],
      legL: [-.25 - .75 * Math.max(0, a), 0, 0], legR: [-.25 - .75 * Math.max(0, -a), 0, 0],
      shinL: [.35 + 1.2 * Math.max(0, a), 0, 0], shinR: [.35 + 1.2 * Math.max(0, -a), 0, 0] });
  return { dur: 2, loop: true, keys: [{ t: 0, p: pose(1) }, { t: .5, p: pose(-1) }, { t: 1, p: pose(1) }] };
}

// Deep coil: the anticipation beat. Everything sinks, the arms swing back, the
// chest drops over the knees. Per champion depth and arm draw (heavy = the ogre
// and the brute, floaty = the wizard and the superhero).
function makeCrouch(c) {
  const deep = Math.min(c.deep == null ? 1 : c.deep, 1.2);
  const back = c.back == null ? 1 : c.back;
  // A real squat, not a waist hinge: the hips travel down between the heels,
  // the thighs fold and the knees pass ninety degrees. The ankle takes back the
  // shin's angle so the soles stay flat, and footPlant then sinks the body by
  // exactly the amount the folded legs lift it — the feet never leave the floor.
  const thigh = .5 * deep, knee = .9 * deep, ankle = knee - thigh;
  return { dur: .62, keys: [
    { t: 0, p: {} },
    { t: .55, p: {
      spineA: [.05 * deep, 0, 0], spineB: [.22 * deep, 0, 0], spineC: [.12 * deep, 0, 0],
      head: [-.20 * deep, 0, 0],
      legL: [-thigh, 0, 0], legR: [-thigh, 0, 0],
      shinL: [knee, 0, 0], shinR: [knee, 0, 0],
      footL: [-ankle, 0, 0], footR: [-ankle, 0, 0],
      armL: [.55 * back, 0, -.42 * back], armR: [.55 * back, 0, .42 * back],
      foreL: [-.5, 0, 0], foreR: [-.5, 0, 0]
    } },
    { t: 1, p: {
      spineA: [.06 * deep, 0, 0], spineB: [.28 * deep, 0, 0], spineC: [.15 * deep, 0, 0],
      head: [-.26 * deep, 0, 0],
      legL: [-thigh * 1.1, 0, 0], legR: [-thigh * 1.1, 0, 0],
      shinL: [knee * 1.06, 0, 0], shinR: [knee * 1.06, 0, 0],
      footL: [-ankle * 1.07, 0, 0], footR: [-ankle * 1.07, 0, 0],
      armL: [.68 * back, 0, -.50 * back], armR: [.68 * back, 0, .50 * back],
      foreL: [-.55, 0, 0], foreR: [-.55, 0, 0]
    } }
  ] };
}

// Airborne: arms thrown wide, front knee tucked, trailing leg extended, chest
// lifted into the leap. Loops while the fighter is in the air.
function makeFly(c) {
  const arm = c.arm == null ? 1 : c.arm;
  const tuck = c.tuck == null ? 1 : c.tuck;
  const lift = c.lift == null ? 1 : c.lift;
  const a = (t) => ({
    armL: [-(1.5 + t * .15) * arm, 0, -(0.95 + t * .1) * arm],
    armR: [-(1.5 + t * .15) * arm, 0, (0.95 + t * .1) * arm],
    foreL: [-.25, 0, 0], foreR: [-.25, 0, 0],
    legL: [-.5 * tuck + t * .18 * tuck, 0, 0], legR: [.3 * tuck + t * .16 * tuck, 0, 0],
    shinL: [.85 * tuck - t * .25 * tuck, 0, 0], shinR: [.35 * tuck + t * .2 * tuck, 0, 0],
    spineB: [-.18 * lift - t * .08], spineC: [-.12 * lift - t * .04],
    head: [-.22 * lift - t * .08, 0, 0]
  });
  return { dur: .9, loop: true, keys: [
    { t: 0, p: a(0) }, { t: .5, p: a(1) }, { t: 1, p: a(0) }
  ] };
}

function makeRun(c) {
  const s = c.stride == null ? .9 : c.stride;
  const lean = c.lean == null ? .16 : c.lean;
  const stride = (lead) => ({
    legL: [-lead * s, 0, 0], legR: [lead * s * .8, 0, 0],
    shinL: [lead > 0 ? s * .5 : s * .12, 0, 0], shinR: [lead > 0 ? s * .12 : s * .5, 0, 0],
    armL: [lead * .62, 0, -.12], armR: [-lead * .62, 0, .12],
    foreL: [-.55, 0, 0], foreR: [-.55, 0, 0], spineB: [lean, 0, 0], spineC: [lean * .4, 0, 0]
  });
  return { dur: .58, loop: true, keys: [
    { t: 0, p: stride(1) },
    { t: .5, p: stride(-1) },
    { t: 1, p: stride(1) }
  ] };
}

// Per-champion choreography. Keys are normalised time with bone offsets in
// radians around model-space axes: X pitch (negative swings a limb forward),
// Y yaw (twist), Z roll (negative lifts an arm out to the side).
const MOVES = {
  giant: {
    charge: { dur: 1.8, keys: [
      { t: 0, p: {} },
      { t: .55, p: { armL: [-.55, 0, -.35], armR: [-.55, 0, .35], foreL: [-.6, 0, 0], foreR: [-.6, 0, 0], spineB: [-.12, 0, 0], head: [-.12, 0, 0] } },
      { t: 1, p: { armL: [-1.05, 0, -.5], armR: [-1.05, 0, .5], foreL: [-.95, 0, 0], foreR: [-.95, 0, 0], spineB: [-.24, 0, 0], spineC: [-.14, .1, 0], head: [-.22, 0, 0] } }
    ] },
    attack: { dur: .92, keys: [
      { t: 0, p: { armL: [-1.05, 0, -.5], armR: [-1.05, 0, .5], foreL: [-.95, 0, 0], foreR: [-.95, 0, 0], spineB: [-.24, 0, 0], head: [-.22, 0, 0] } },
      { t: .28, p: { armL: [-2.25, 0, -.34], armR: [-2.25, 0, .34], foreL: [-.3, 0, 0], foreR: [-.3, 0, 0], spineB: [-.42, 0, 0], spineC: [-.26, 0, 0], head: [-.38, 0, 0], legL: [-.18, 0, 0], legR: [.14, 0, 0], shinL: [.3, 0, 0] } },
      { t: .56, p: { armL: [.42, 0, -.2], armR: [.42, 0, .2], foreL: [-.12, 0, 0], foreR: [-.12, 0, 0], spineB: [.5, 0, 0], spineC: [.32, 0, 0], head: [.3, 0, 0], legL: [-.3, 0, 0], legR: [.2, 0, 0], shinL: [.45, 0, 0] } },
      { t: 1, p: { armL: [-.3, 0, -.3], armR: [-.3, 0, .3], foreL: [-.55, 0, 0], foreR: [-.55, 0, 0], spineB: [.12, 0, 0], head: [.06, 0, 0] } }
    ] },
    hurt: makeHurt({ spread: 1.15, arch: -.32, head: -.36, twist: .12 }),
    fall: makeFall({ spread: 1.25, head: .22, legL: -.36, legR: -.24, knee: .5 }),
    win: { dur: 2.1, keys: [
      { t: 0, p: { armL: [-1.6, 0, -.9], armR: [-1.6, 0, .9], spineB: [-.22, 0, 0], head: [-.28, 0, 0] } },
      { t: .3, p: { armL: [-2.65, 0, -.55], armR: [-2.65, 0, .55], foreL: [-.28, 0, 0], foreR: [-.28, 0, 0], spineB: [-.42, 0, 0], spineC: [-.28, 0, 0], head: [-.46, 0, 0], legL: [-.1, 0, 0], legR: [.08, 0, 0] } },
      { t: .62, p: { armL: [-2.35, 0, -.75], armR: [-2.35, 0, .75], foreL: [-.5, 0, 0], foreR: [-.5, 0, 0], spineB: [-.28, 0, 0], spineC: [-.18, 0, 0], head: [-.34, 0, 0] } },
      { t: 1, p: { armL: [-2.65, 0, -.55], armR: [-2.65, 0, .55], foreL: [-.28, 0, 0], foreR: [-.28, 0, 0], spineB: [-.42, 0, 0], spineC: [-.28, 0, 0], head: [-.46, 0, 0], legL: [-.1, 0, 0], legR: [.08, 0, 0] } }
    ] }
  },
  warrior: {
    charge: { dur: 1.8, keys: [
      { t: 0, p: {} },
      { t: 1, p: { armR: [-1.5, .2, .35], foreR: [-.7, 0, 0], armL: [-.4, 0, -.5], spineC: [0, .34, 0], spineB: [-.06, .18, 0], head: [0, .2, 0] } }
    ] },
    attack: { dur: .88, keys: [
      { t: 0, p: { armR: [-1.5, .2, .35], foreR: [-.7, 0, 0], armL: [-.4, 0, -.5], spineC: [0, .34, 0] } },
      { t: .3, p: { armR: [-2.35, .3, .75], foreR: [-.45, 0, 0], armL: [-.55, 0, -.65], spineC: [-.12, .56, 0], spineB: [-.08, .22, 0], head: [-.12, .24, 0], legR: [.16, 0, 0] } },
      { t: .58, p: { armR: [-.32, -.2, -.5], foreR: [-.15, 0, 0], armL: [-.2, 0, -.95], spineC: [.24, -.55, 0], spineB: [.16, -.26, 0], head: [.18, -.26, 0], legR: [-.2, 0, 0], legL: [.16, 0, 0] } },
      { t: 1, p: { armR: [-.45, .1, .15], foreR: [-.6, 0, 0], armL: [-.24, 0, -.34], spineC: [.05, .08, 0] } }
    ] },
    hurt: makeHurt({ spread: .85, arch: -.18, head: -.22, twist: -.16 }),
    fall: makeFall({ spread: .95, head: .3, legL: -.28, legR: -.34, knee: .38 }),
    win: { dur: 2.0, keys: [
      { t: 0, p: { armR: [-.9, 0, .3], foreR: [-.9, 0, 0], armL: [-.3, 0, -.4] } },
      { t: .26, p: { armR: [-1.5, .35, .55], foreR: [-1.7, 0, 0], spineC: [.06, .2, 0], head: [.04, .16, 0] } },
      { t: .52, p: { armR: [-2.9, 0, .15], foreR: [-.2, 0, 0], armL: [-.35, 0, -.75], spineB: [-.18, 0, 0], spineC: [-.1, 0, 0], head: [-.3, 0, 0] } },
      { t: 1, p: { armR: [-2.75, 0, .1], foreR: [-.3, 0, 0], armL: [-.4, 0, -.85], spineB: [-.14, 0, 0], spineC: [-.06, 0, 0], head: [-.26, 0, 0] } }
    ] }
  },
  zombie: {
    charge: { dur: 1.8, keys: [
      { t: 0, p: {} },
      { t: 1, p: { armL: [-.9, 0, -.25], armR: [-.85, 0, .2], foreL: [-.6, 0, 0], foreR: [-.55, 0, 0], spineB: [.3, 0, 0], spineC: [.24, .1, 0], head: [.24, 0, 0], legL: [-.14, 0, 0], shinL: [.24, 0, 0] } }
    ] },
    attack: { dur: .96, keys: [
      { t: 0, p: { armL: [-.95, 0, -.3], armR: [-.9, 0, .25], foreL: [-.65, 0, 0], foreR: [-.6, 0, 0], spineB: [.32, 0, 0], spineC: [.26, .1, 0], head: [.26, 0, 0] } },
      { t: .26, p: { armL: [-.35, 0, -.6], armR: [-.3, 0, .55], foreL: [-1.0, 0, 0], foreR: [-.95, 0, 0], spineB: [.5, 0, 0], spineC: [.34, .16, 0], head: [.36, .1, 0], legL: [-.24, 0, 0], shinL: [.4, 0, 0] } },
      { t: .54, p: { armL: [-1.65, 0, -.15], armR: [-1.55, 0, .1], foreL: [-.25, 0, 0], foreR: [-.2, 0, 0], spineB: [.16, 0, 0], spineC: [.06, -.12, 0], head: [-.32, -.06, 0], legL: [-.1, 0, 0], shinL: [.18, 0, 0] } },
      { t: 1, p: { armL: [-.7, 0, -.2], armR: [-.65, 0, .18], foreL: [-.5, 0, 0], foreR: [-.45, 0, 0], spineB: [.2, 0, 0], head: [.12, 0, 0] } }
    ] },
    hurt: makeHurt({ spread: .55, arch: -.14, head: .42, twist: .2 }),
    fall: makeFall({ spread: .8, head: .38, legL: -.16, legR: -.3, knee: .3 }),
    win: { dur: 2.3, keys: [
      { t: 0, p: { armL: [-.9, 0, -.3], armR: [-.8, 0, .25], spineB: [.24, 0, 0], head: [.2, 0, 0] } },
      { t: .3, p: { armL: [-2.5, 0, -.7], armR: [-2.2, 0, .95], foreL: [-.5, 0, 0], foreR: [-.7, 0, 0], spineB: [-.18, .14, .06], spineC: [-.12, .1, 0], head: [-.3, .2, .12], legL: [-.12, 0, 0] } },
      { t: .6, p: { armL: [-2.25, 0, -.95], armR: [-2.45, 0, .7], foreL: [-.7, 0, 0], foreR: [-.45, 0, 0], spineB: [-.1, -.16, -.05], head: [-.24, -.2, -.1], legR: [-.1, 0, 0] } },
      { t: 1, p: { armL: [-2.5, 0, -.7], armR: [-2.2, 0, .95], foreL: [-.5, 0, 0], foreR: [-.7, 0, 0], spineB: [-.18, .14, .06], spineC: [-.12, .1, 0], head: [-.3, .2, .12], legL: [-.12, 0, 0] } }
    ] }
  },
  wizard: {
    charge: { dur: 1.8, keys: [
      { t: 0, p: {} },
      { t: 1, p: { armR: [-1.05, .15, .3], foreR: [-1.15, 0, 0], armL: [-.45, 0, -.7], spineC: [0, -.3, 0], spineB: [-.05, -.16, 0], head: [-.08, -.2, 0] } }
    ] },
    attack: { dur: .95, keys: [
      { t: 0, p: { armR: [-1.05, .15, .3], foreR: [-1.15, 0, 0], armL: [-.45, 0, -.7], spineC: [0, -.3, 0] } },
      { t: .28, p: { armR: [-.5, .5, .5], foreR: [-1.7, 0, 0], armL: [-.9, 0, -.95], spineC: [.1, -.5, 0], spineB: [.06, -.24, 0], head: [.08, -.3, 0], legR: [.14, 0, 0] } },
      { t: .56, p: { armR: [-1.75, -.3, -.2], foreR: [-.15, 0, 0], armL: [-1.75, 0, -.85], spineC: [-.08, .42, 0], spineB: [-.1, .2, 0], head: [-.2, .28, 0], legR: [-.18, 0, 0], legL: [.1, 0, 0] } },
      { t: 1, p: { armR: [-.6, 0, .18], foreR: [-.8, 0, 0], armL: [-.35, 0, -.35], spineC: [0, .1, 0] } }
    ] },
    hurt: makeHurt({ spread: .6, arch: .2, head: .28, twist: -.14 }),
    fall: makeFall({ spread: .9, head: .3, legL: -.4, legR: -.16, knee: .55 }),
    win: { dur: 2.4, keys: [
      { t: 0, p: { armR: [-1.0, 0, .2], foreR: [-.9, 0, 0], armL: [-.4, 0, -.4] } },
      { t: .25, p: { armL: [-2.9, 0, -.35], foreL: [-.2, 0, 0], armR: [-.35, 0, .85], foreR: [-1.3, 0, 0], spineB: [-.2, 0, 0], spineC: [-.14, .12, 0], head: [-.34, .1, 0] } },
      { t: .58, p: { armL: [-2.6, 0, -.6], armR: [-.3, 0, 1.0], foreR: [-1.45, 0, 0], spineB: [-.12, 0, 0], head: [-.2, -.12, 0] } },
      { t: 1, p: { armL: [-2.9, 0, -.35], foreL: [-.2, 0, 0], armR: [-.35, 0, .85], foreR: [-1.3, 0, 0], spineB: [-.2, 0, 0], spineC: [-.14, .12, 0], head: [-.34, .1, 0] } }
    ] }
  },
  soldier: {
    charge: { dur: 1.8, keys: [
      { t: 0, p: {} },
      { t: 1, p: { armR: [-.72, .1, .12], foreR: [-.55, 0, 0], armL: [-.62, 0, .45], foreL: [-.9, 0, 0], spineC: [0, -.18, 0], head: [-.08, -.08, 0], legL: [-.1, 0, 0], shinL: [.2, 0, 0] } }
    ] },
    attack: { dur: .8, keys: [
      { t: 0, p: { armR: [-.72, .1, .12], foreR: [-.55, 0, 0], armL: [-.62, 0, .45], foreL: [-.9, 0, 0], spineC: [0, -.18, 0] } },
      { t: .2, p: { armR: [-.8, .06, .08], foreR: [-.45, 0, 0], armL: [-.7, 0, .38], foreL: [-.8, 0, 0], spineC: [-.05, -.2, 0], head: [-.06, -.06, 0] } },
      { t: .3, p: { armR: [-.98, .04, .02], foreR: [-.72, 0, 0], armL: [-.82, 0, .32], foreL: [-.95, 0, 0], spineC: [-.14, -.22, 0], spineB: [-.08, -.1, 0], head: [.06, -.06, 0], legR: [.12, 0, 0] } },
      { t: .48, p: { armR: [-.76, .08, .1], foreR: [-.5, 0, 0], armL: [-.66, 0, .42], foreL: [-.86, 0, 0], spineC: [-.02, -.18, 0], head: [-.02, -.06, 0] } },
      { t: 1, p: { armR: [-.6, .1, .14], foreR: [-.42, 0, 0], armL: [-.55, 0, .3], foreL: [-.9, 0, 0], spineC: [0, -.1, 0] } }
    ] },
    hurt: makeHurt({ spread: .7, arch: .22, head: .24, twist: .1 }),
    fall: makeFall({ spread: 1.0, head: .26, legL: -.22, legR: -.36, knee: .42 }),
    win: { dur: 1.9, keys: [
      { t: 0, p: { armR: [-.7, 0, .14], foreR: [-.5, 0, 0], armL: [-.5, 0, -.4] } },
      { t: .24, p: { armR: [-1.65, .1, .05], foreR: [-.25, 0, 0], armL: [-.55, 0, -.45], spineB: [-.2, 0, 0], spineC: [-.12, 0, 0], head: [-.34, 0, 0], legL: [-.12, 0, 0], shinL: [.22, 0, 0] } },
      { t: .5, p: { armR: [-1.3, .1, .18], foreR: [-.45, 0, 0], spineB: [-.06, 0, 0], head: [-.14, 0, 0], legR: [-.1, 0, 0], shinR: [.2, 0, 0] } },
      { t: 1, p: { armR: [-1.65, .1, .05], foreR: [-.25, 0, 0], armL: [-.55, 0, -.45], spineB: [-.2, 0, 0], spineC: [-.12, 0, 0], head: [-.34, 0, 0], legL: [-.12, 0, 0], shinL: [.22, 0, 0] } }
    ] }
  },
  superhero: {
    charge: { dur: 1.8, keys: [
      { t: 0, p: {} },
      { t: 1, p: { armR: [.55, 0, .3], foreR: [-1.4, 0, 0], armL: [-.55, 0, -.55], spineC: [0, .42, 0], spineB: [-.12, .2, 0], head: [-.14, .24, 0], legL: [-.3, 0, 0], shinL: [.36, 0, 0] } }
    ] },
    attack: { dur: .86, keys: [
      { t: 0, p: { armR: [.55, 0, .3], foreR: [-1.4, 0, 0], armL: [-.55, 0, -.55], spineC: [0, .42, 0], legL: [-.3, 0, 0], shinL: [.36, 0, 0] } },
      { t: .26, p: { armR: [.9, -.2, .5], foreR: [-1.75, 0, 0], armL: [-.85, 0, -.9], spineC: [-.1, .6, 0], spineB: [-.16, .3, 0], head: [-.2, .34, 0], legL: [-.55, 0, 0], shinL: [.6, 0, 0] } },
      { t: .54, p: { armR: [-1.85, -.25, -.05], foreR: [-.1, 0, 0], armL: [.35, 0, -.7], spineC: [.12, -.5, 0], spineB: [.1, -.28, 0], head: [.1, -.3, 0], legL: [-1.15, 0, 0], shinL: [1.25, 0, 0], legR: [.2, 0, 0] } },
      { t: 1, p: { armR: [-.55, 0, -.1], foreR: [-.6, 0, 0], armL: [-.2, 0, -.35], spineC: [.02, -.1, 0], legL: [-.2, 0, 0], shinL: [.2, 0, 0] } }
    ] },
    hurt: makeHurt({ spread: 1.35, arch: -.42, head: -.14, twist: -.1 }),
    fall: makeFall({ spread: 1.4, head: .18, legL: -.46, legR: -.12, knee: .62 }),
    win: { dur: 2.2, keys: [
      { t: 0, p: { armL: [-.6, 0, -.3], armR: [-.6, 0, .2] } },
      { t: .28, p: { armR: [-1.95, .18, .12], foreR: [-.25, 0, 0], armL: [-.35, 0, -.95], foreL: [-.35, 0, 0], spineB: [-.24, -.1, 0], spineC: [-.14, -.14, 0], head: [-.38, -.12, 0], legL: [-.16, 0, 0], legR: [.12, 0, 0] } },
      { t: .58, p: { armR: [-1.6, .18, .28], armL: [-.45, 0, -1.15], spineB: [-.1, -.16, 0], head: [-.2, -.18, 0] } },
      { t: 1, p: { armR: [-1.95, .18, .12], foreR: [-.25, 0, 0], armL: [-.35, 0, -.95], foreL: [-.35, 0, 0], spineB: [-.24, -.1, 0], spineC: [-.14, -.14, 0], head: [-.38, -.12, 0], legL: [-.16, 0, 0], legR: [.12, 0, 0] } }
    ] }
  }
};

// ---------------------------------------------------------------------------
// SPIDER and KRATOS own every beat below: SPIDER fights like an acrobat (sink,
// leap-punch, twist away, land on his hip, finish crouched on all fours) and
// KRATOS swings a two-handed blade (coil behind, wide sweep, heavy stagger).
// ---------------------------------------------------------------------------
MOVES.captain = {
  charge: { dur: 1.75, keys: [
    { t: 0, p: {} },
    { t: .5, p: { armL: [-.15, 0, -.95], armR: [-.55, .2, .55], foreL: [-.75, 0, 0], foreR: [-1.05, 0, 0], spineB: [.22, 0, 0], spineC: [.12, 0, 0], head: [-.12, 0, 0], legL: [-.32, 0, 0], legR: [.18, 0, 0], shinL: [.62, 0, 0], shinR: [.3, 0, 0] } },
    { t: 1, p: { armL: [-.1, 0, -1.25], armR: [-1.05, .35, .35], foreL: [-.35, 0, 0], foreR: [-1.5, 0, 0], spineB: [.38, -.14, 0], spineC: [.2, 0, 0], head: [-.24, .16, 0], legL: [-.52, 0, 0], legR: [.26, 0, 0], shinL: [.95, 0, 0], shinR: [.45, 0, 0] } }
  ] },
  attack: { dur: .84, keys: [
    { t: 0, p: { armL: [-.1, 0, -1.25], armR: [-1.05, .35, .35], foreL: [-.35, 0, 0], foreR: [-1.5, 0, 0], spineB: [.38, -.14, 0], legL: [-.52, 0, 0], shinL: [.95, 0, 0] } },
    { t: .26, p: { armR: [-1.85, -.25, -.1], foreR: [-.15, 0, 0], armL: [.35, 0, -.85], spineB: [.1, .42, 0], spineC: [0, .3, 0], head: [0, .22, 0], legL: [-1.2, 0, 0], shinL: [1.35, 0, 0], legR: [.35, 0, 0], shinR: [.5, 0, 0] } },
    { t: .55, p: { armR: [-1.35, -.1, -.55], foreR: [-.6, 0, 0], armL: [-.25, 0, -1.15], spineB: [.5, -.3, 0], spineC: [.24, -.2, 0], head: [.3, -.18, 0], legL: [-.75, 0, 0], shinL: [1.1, 0, 0], legR: [-.1, 0, 0], shinR: [.55, 0, 0] } },
    { t: 1, p: { armL: [-.2, 0, -.7], armR: [-.45, 0, .5], foreL: [-.5, 0, 0], foreR: [-.6, 0, 0], spineB: [.2, 0, 0], head: [-.05, 0, 0], legL: [-.22, 0, 0], shinL: [.4, 0, 0] } }
  ] },
  hurt: { dur: .88, keys: [
    { t: 0, p: { armL: [-2.1, 0, -.9], armR: [-2.1, 0, .9], foreL: [-.25, 0, 0], foreR: [-.25, 0, 0], spineB: [-.3, .2, 0], spineC: [-.16, .16, 0], head: [-.34, .2, 0], legL: [-.35, 0, 0], shinL: [.5, 0, 0] } },
    { t: .3, p: { armL: [-1.6, 0, -1.25], armR: [-1.7, 0, 1.1], spineB: [-.05, -.1, .08], head: [-.1, -.1, .1], legR: [.2, 0, 0], shinR: [.45, 0, 0] } },
    { t: .66, p: { armL: [-.7, 0, -.85], armR: [-.6, 0, .75], spineB: [.18, 0, 0], head: [.2, 0, 0] } },
    { t: 1, p: { spineB: [.05, 0, 0], head: [.04, 0, 0] } }
  ] },
  fall: { dur: 1.25, keys: [
    { t: 0, p: { spineB: [-.25, .12, 0], armL: [-1.7, 0, -.95], armR: [-1.5, 0, .8], head: [-.3, .1, 0] } },
    { t: .45, p: { spineB: [.35, .2, .25], spineC: [.2, .1, .15], head: [.35, .1, .1], armL: [-2.3, 0, -.75], armR: [-1.1, 0, 1.2], legL: [-1.35, 0, 0], shinL: [1.5, 0, 0], legR: [-.55, 0, 0], shinR: [1.2, 0, 0] } },
    { t: 1, p: { spineB: [.28, .22, .3], spineC: [.16, .1, .2], head: [.3, .12, .12], armL: [-2.45, 0, -.7], armR: [-.9, 0, 1.3], legL: [-1.4, 0, 0], shinL: [1.4, 0, 0], legR: [-.5, 0, 0], shinR: [1.1, 0, 0] } }
  ] },
  win: { dur: 2.2, keys: [
    { t: 0, p: { spineB: [.55, 0, 0], spineC: [.28, 0, 0], head: [-.55, 0, 0], armL: [-.35, 0, -.55], armR: [-.35, 0, .55], foreL: [-.2, 0, 0], foreR: [-.2, 0, 0], legL: [-.95, 0, 0], legR: [-.85, 0, 0], shinL: [1.5, 0, 0], shinR: [1.45, 0, 0] } },
    { t: .42, p: { spineB: [-.1, 0, 0], spineC: [-.06, 0, 0], head: [-.3, 0, 0], armR: [-2.6, .2, .35], foreR: [-.3, 0, 0], armL: [-.3, 0, -.9], legL: [-.5, 0, 0], shinL: [.8, 0, 0] } },
    { t: .75, p: { armR: [-2.2, .2, .5], spineB: [.05, .12, 0], head: [-.15, .14, 0], legL: [-.2, 0, 0], shinL: [.3, 0, 0] } },
    { t: 1, p: { spineB: [.55, 0, 0], spineC: [.28, 0, 0], head: [-.55, 0, 0], armL: [-.35, 0, -.55], armR: [-.35, 0, .55], foreL: [-.2, 0, 0], foreR: [-.2, 0, 0], legL: [-.95, 0, 0], legR: [-.85, 0, 0], shinL: [1.5, 0, 0], shinR: [1.45, 0, 0] } }
  ] },
  clash: { dur: 6, keys: [
    { t: 0, p: { armL: [-1.5, 0, -.35], armR: [-1.55, 0, .3], foreL: [-.4, 0, 0], foreR: [-.4, 0, 0], spineB: [.34, 0, 0], spineC: [.16, 0, 0], head: [-.1, 0, 0], legL: [-.55, 0, 0], legR: [.35, 0, 0], shinL: [.75, 0, 0] } },
    { t: .5, p: { armL: [-1.66, 0, -.28], armR: [-1.7, 0, .22], spineB: [.44, 0, 0], spineC: [.22, 0, 0], head: [-.02, 0, 0], legL: [-.65, 0, 0], legR: [.42, 0, 0], shinL: [.85, 0, 0] } },
    { t: 1, p: { armL: [-1.5, 0, -.35], armR: [-1.55, 0, .3], foreL: [-.4, 0, 0], foreR: [-.4, 0, 0], spineB: [.34, 0, 0], spineC: [.16, 0, 0], head: [-.1, 0, 0], legL: [-.55, 0, 0], legR: [.35, 0, 0], shinL: [.75, 0, 0] } }
  ] }
};

MOVES.reaper = {
  charge: { dur: 1.8, keys: [
    { t: 0, p: {} },
    { t: 1, p: { armR: [.45, -.35, .55], foreR: [-1.55, 0, 0], armL: [-.35, .2, -.35], foreL: [-1.1, 0, 0], spineB: [-.05, .48, 0], spineC: [-.02, .34, 0], head: [.04, .3, 0], legL: [-.2, 0, 0], legR: [.14, 0, 0], shinL: [.3, 0, 0] } }
  ] },
  attack: { dur: .95, keys: [
    { t: 0, p: { armR: [.45, -.35, .55], foreR: [-1.55, 0, 0], armL: [-.35, .2, -.35], spineB: [-.05, .48, 0], spineC: [-.02, .34, 0] } },
    { t: .22, p: { armR: [.7, -.6, .7], foreR: [-1.7, 0, 0], spineB: [-.12, .66, 0], spineC: [-.08, .46, 0], head: [.06, .38, 0] } },
    { t: .48, p: { armR: [-1.35, .55, -.35], foreR: [-.3, 0, 0], armL: [-.9, -.3, -.9], spineB: [.18, -.6, 0], spineC: [.1, -.44, 0], head: [.1, -.34, 0], legR: [-.3, 0, 0], legL: [.22, 0, 0], shinR: [.4, 0, 0] } },
    { t: 1, p: { armR: [-.7, .1, .2], foreR: [-.8, 0, 0], armL: [-.3, 0, -.4], spineB: [.04, -.16, 0], head: [.02, -.1, 0] } }
  ] },
  hurt: { dur: 1.0, keys: [
    { t: 0, p: { armR: [-1.2, .3, .8], foreR: [-1.5, 0, 0], armL: [-1.4, 0, -.5], foreL: [-.6, 0, 0], spineB: [-.34, .18, 0], spineC: [-.2, .12, 0], head: [-.34, .16, 0], legL: [-.28, 0, 0], shinL: [.42, 0, 0] } },
    { t: .32, p: { armR: [-.7, .2, 1.2], armL: [-.9, 0, -.95], spineB: [.12, -.1, 0], head: [.16, -.08, 0], legL: [-.45, 0, 0], shinL: [.7, 0, 0], legR: [.3, 0, 0] } },
    { t: .68, p: { armR: [-.55, .1, .5], spineB: [.06, 0, 0], head: [.08, 0, 0] } },
    { t: 1, p: { spineB: [0, 0, 0], head: [0, 0, 0] } }
  ] },
  fall: { dur: 1.55, keys: [
    { t: 0, p: { spineB: [-.3, .1, 0], armL: [-1.5, 0, -1.0], armR: [-1.3, 0, .9], head: [-.36, .1, 0] } },
    { t: .4, p: { spineB: [.24, .2, .3], spineC: [.14, .1, .2], head: [.3, .16, .14], armL: [-2.1, 0, -1.3], armR: [-1.2, 0, 1.35], legL: [-1.0, 0, 0], shinL: [1.55, 0, 0], legR: [.3, 0, 0], shinR: [1.0, 0, 0] } },
    { t: 1, p: { spineB: [.18, .26, .42], spineC: [.1, .12, .26], head: [.22, .18, .2], armL: [-1.7, 0, -1.45], armR: [-.9, 0, 1.5], legL: [-1.1, 0, 0], shinL: [1.6, 0, 0], legR: [.25, 0, 0], shinR: [.9, 0, 0] } }
  ] },
  win: { dur: 2.3, keys: [
    { t: 0, p: { armR: [-.5, 0, .3], foreR: [-.9, 0, 0], armL: [-.3, 0, -.4] } },
    { t: .28, p: { armR: [-2.9, .25, .2], armL: [-2.9, -.2, -.2], foreR: [-.15, 0, 0], foreL: [-.15, 0, 0], spineB: [-.28, 0, 0], spineC: [-.2, 0, 0], head: [-.5, 0, 0], legL: [-.14, 0, 0], legR: [.12, 0, 0] } },
    { t: .6, p: { armR: [-2.6, .3, .45], armL: [-2.6, -.2, -.3], spineB: [-.12, .14, 0], spineC: [-.14, .1, 0], head: [-.34, .16, 0], legL: [-.1, 0, 0] } },
    { t: 1, p: { armR: [-2.9, .25, .2], armL: [-2.9, -.2, -.2], foreR: [-.15, 0, 0], foreL: [-.15, 0, 0], spineB: [-.28, 0, 0], spineC: [-.2, 0, 0], head: [-.5, 0, 0], legL: [-.14, 0, 0], legR: [.12, 0, 0] } }
  ] },
  clash: { dur: 6, keys: [
    { t: 0, p: { armR: [-1.9, .3, .6], foreR: [-.8, 0, 0], armL: [-1.1, -.2, -.5], foreL: [-.7, 0, 0], spineB: [.12, .24, 0], spineC: [.08, .18, 0], head: [.06, .16, 0], legL: [-.34, 0, 0], legR: [.24, 0, 0], shinL: [.44, 0, 0] } },
    { t: .5, p: { armR: [-2.12, .34, .66], foreR: [-.62, 0, 0], armL: [-1.25, -.24, -.58], spineB: [.18, .3, 0], spineC: [.12, .22, 0], head: [.1, .2, 0], legL: [-.42, 0, 0], legR: [.3, 0, 0], shinL: [.54, 0, 0] } },
    { t: 1, p: { armR: [-1.9, .3, .6], foreR: [-.8, 0, 0], armL: [-1.1, -.2, -.5], foreL: [-.7, 0, 0], spineB: [.12, .24, 0], spineC: [.08, .18, 0], head: [.06, .16, 0], legL: [-.34, 0, 0], legR: [.24, 0, 0], shinL: [.44, 0, 0] } }
  ] }
};

// Every champion's leap, floor recovery and run get their own amplitudes too.
const AUX = {
  giant:     { jump: { arm: 1.05, stride: .46 }, getup: { brace: .45 }, run: { stride: .95, lean: .2 }, crouch: { deep: 1.15, back: 1.15 }, fly: { arm: 1.0, tuck: 1.0, lift: .9 } },
  warrior:   { jump: { arm: .95, stride: .55 }, getup: { brace: .7 }, run: { stride: .85, lean: .12 }, crouch: { deep: .9, back: .85 }, fly: { arm: 1.0, tuck: .9, lift: 1.05 } },
  zombie:    { jump: { arm: .68, stride: .3 }, getup: { brace: .5 }, run: { stride: .6, lean: .32 }, crouch: { deep: .55, back: .5 }, fly: { arm: .6, tuck: .55, lift: .7 } },
  wizard:    { jump: { arm: .85, stride: .44 }, getup: { brace: .75 }, run: { stride: .7, lean: .08 }, crouch: { deep: .7, back: 1.3 }, fly: { arm: 1.15, tuck: .55, lift: 1.25 } },
  soldier:   { jump: { arm: .9, stride: .6 }, getup: { brace: .65 }, run: { stride: .95, lean: .18 }, crouch: { deep: .95, back: .7 }, fly: { arm: .9, tuck: 1.1, lift: 1.0 } },
  captain:   { jump: { arm: 1.1, stride: .62 }, getup: { brace: .6 }, run: { stride: 1.0, lean: .12 }, crouch: { deep: 1.15, back: 1.05 }, fly: { arm: 1.3, tuck: .75, lift: 1.35 } },
  superhero: { jump: { arm: 1.2, stride: .7 }, getup: { brace: .55 }, run: { stride: 1.05, lean: .1 }, crouch: { deep: .85, back: 1.0 }, fly: { arm: 1.35, tuck: .5, lift: 1.4 } },
  spartan:   { jump: { arm: 1.2, stride: .7 }, getup: { brace: .55 }, run: { stride: 1.05, lean: .1 }, crouch: { deep: 1.2, back: .9 }, fly: { arm: 1.1, tuck: 1.2, lift: 1.1 } },
  reaper:    { jump: { arm: 1.0, stride: .58 }, getup: { brace: .68 }, run: { stride: .92, lean: .14 }, crouch: { deep: 1.0, back: 1.1 }, fly: { arm: 1.2, tuck: .8, lift: 1.15 } }
};
// SUPERHERO ships only walk/run clips, so every beat of his is acted by the rig
// layer from the metahuman choreography written for him above -- and KRATOS and
// SPIDER each got a set of their own, so no fighter borrows another's.
MOVES.spartan = MOVES.superhero;
Object.keys(MOVES).forEach((id) => {
  const aux = AUX[id] || AUX.giant;
  MOVES[id].jump = makeJump(aux.jump);
  MOVES[id].getup = makeGetup(aux.getup);
  MOVES[id].crawl = makeCrawl(!!(KO[id] || (id === 'superhero' ? KO.spartan : KO.warrior)).front);
  MOVES[id].run = makeRun(aux.run);
  // The crouch measured the shallowest beat on every champion, so the coil is
  // deepened: the extra depth now comes from the waist hinge in makeCrouch, which
  // keeps the soles on the floor.
  MOVES[id].crouch = makeCrouch({
    ...(aux.crouch || {}),
    deep: ((aux.crouch && aux.crouch.deep) || .9) * 1.25,
    back: ((aux.crouch && aux.crouch.back) || .9) * 1.3
  });
  MOVES[id].fly = makeFly(aux.fly || {});
});

// ---------------------------------------------------------------------------
// Per-champion reactions. Every fighter now braces the power struggle, takes a
// hit and hits the floor in its own way, instead of sharing one generic recoil
// shape with different amplitude.
// ---------------------------------------------------------------------------
const CLASH = {
  giant: { dur: 6, keys: [
    { t: 0, p: { armL: [-1.35, 0, -.42], armR: [-1.35, 0, .42], foreL: [-.55, 0, 0], foreR: [-.55, 0, 0], spineB: [-.30, 0, 0], spineC: [-.20, 0, 0], head: [-.26, 0, 0], legL: [-.30, 0, 0], legR: [.24, 0, 0], shinL: [.42, 0, 0] } },
    { t: .5, p: { armL: [-1.52, 0, -.30], armR: [-1.52, 0, .30], foreL: [-.38, 0, 0], foreR: [-.38, 0, 0], spineB: [-.38, 0, 0], spineC: [-.26, 0, 0], head: [-.34, 0, 0], legL: [-.36, 0, 0], legR: [.28, 0, 0], shinL: [.50, 0, 0] } },
    { t: 1, p: { armL: [-1.35, 0, -.42], armR: [-1.35, 0, .42], foreL: [-.55, 0, 0], foreR: [-.55, 0, 0], spineB: [-.30, 0, 0], spineC: [-.20, 0, 0], head: [-.26, 0, 0], legL: [-.30, 0, 0], legR: [.24, 0, 0], shinL: [.42, 0, 0] } }
  ] },
  warrior: { dur: 6, keys: [
    { t: 0, p: { armR: [-1.90, .25, .55], foreR: [-.75, 0, 0], armL: [-.70, 0, -.55], spineC: [.08, .42, 0], spineB: [.06, .20, 0], head: [.06, .20, 0], legR: [.22, 0, 0], legL: [-.22, 0, 0], shinL: [.30, 0, 0] } },
    { t: .5, p: { armR: [-2.10, .30, .60], foreR: [-.55, 0, 0], armL: [-.85, 0, -.70], spineC: [.14, .50, 0], spineB: [.10, .24, 0], head: [.10, .26, 0], legR: [.30, 0, 0], legL: [-.30, 0, 0], shinL: [.40, 0, 0] } },
    { t: 1, p: { armR: [-1.90, .25, .55], foreR: [-.75, 0, 0], armL: [-.70, 0, -.55], spineC: [.08, .42, 0], spineB: [.06, .20, 0], head: [.06, .20, 0], legR: [.22, 0, 0], legL: [-.22, 0, 0], shinL: [.30, 0, 0] } }
  ] },
  zombie: { dur: 6, keys: [
    { t: 0, p: { armL: [-1.60, 0, -.18], armR: [-1.50, 0, .16], foreL: [-.20, 0, 0], foreR: [-.18, 0, 0], spineB: [.42, 0, 0], spineC: [.30, .12, 0], head: [.30, 0, 0], legL: [-.24, 0, 0], shinL: [.42, 0, 0] } },
    { t: .5, p: { armL: [-1.75, 0, -.10], armR: [-1.62, 0, .08], foreL: [-.10, 0, 0], foreR: [-.10, 0, 0], spineB: [.50, 0, 0], spineC: [.36, .16, 0], head: [.36, .04, 0], legL: [-.30, 0, 0], shinL: [.50, 0, 0] } },
    { t: 1, p: { armL: [-1.60, 0, -.18], armR: [-1.50, 0, .16], foreL: [-.20, 0, 0], foreR: [-.18, 0, 0], spineB: [.42, 0, 0], spineC: [.30, .12, 0], head: [.30, 0, 0], legL: [-.24, 0, 0], shinL: [.42, 0, 0] } }
  ] },
  wizard: { dur: 6, keys: [
    { t: 0, p: { armL: [-2.50, 0, -.50], foreL: [-.30, 0, 0], armR: [-.60, .25, .75], foreR: [-1.50, 0, 0], spineB: [-.12, 0, 0], spineC: [-.08, -.30, 0], head: [-.20, -.24, 0], legR: [.18, 0, 0] } },
    { t: .5, p: { armL: [-2.75, 0, -.35], foreL: [-.18, 0, 0], armR: [-.45, .30, .90], foreR: [-1.62, 0, 0], spineB: [-.20, 0, 0], spineC: [-.14, -.38, 0], head: [-.30, -.30, 0], legR: [.26, 0, 0] } },
    { t: 1, p: { armL: [-2.50, 0, -.50], foreL: [-.30, 0, 0], armR: [-.60, .25, .75], foreR: [-1.50, 0, 0], spineB: [-.12, 0, 0], spineC: [-.08, -.30, 0], head: [-.20, -.24, 0], legR: [.18, 0, 0] } }
  ] },
  soldier: { dur: 6, keys: [
    { t: 0, p: { armR: [-1.15, .08, .12], foreR: [-.70, 0, 0], armL: [-1.20, 0, .20], foreL: [-.60, 0, 0], spineC: [-.08, -.20, 0], spineB: [-.10, 0, 0], head: [.04, -.06, 0], legL: [-.30, 0, 0], shinL: [.40, 0, 0], legR: [.20, 0, 0] } },
    { t: .5, p: { armR: [-1.30, .06, .10], foreR: [-.55, 0, 0], armL: [-1.35, 0, .16], foreL: [-.45, 0, 0], spineC: [-.14, -.24, 0], spineB: [-.16, 0, 0], head: [.10, -.04, 0], legL: [-.40, 0, 0], shinL: [.52, 0, 0], legR: [.26, 0, 0] } },
    { t: 1, p: { armR: [-1.15, .08, .12], foreR: [-.70, 0, 0], armL: [-1.20, 0, .20], foreL: [-.60, 0, 0], spineC: [-.08, -.20, 0], spineB: [-.10, 0, 0], head: [.04, -.06, 0], legL: [-.30, 0, 0], shinL: [.40, 0, 0], legR: [.20, 0, 0] } }
  ] },
  superhero: { dur: 6, keys: [
    { t: 0, p: { armR: [-1.95, 0, .05], foreR: [-.15, 0, 0], armL: [.50, 0, -.70], foreL: [-.40, 0, 0], spineC: [.05, .35, 0], spineB: [-.16, .18, 0], head: [-.16, .20, 0], legL: [-.60, 0, 0], shinL: [.70, 0, 0], legR: [.30, 0, 0] } },
    { t: .5, p: { armR: [-2.10, 0, .02], foreR: [-.05, 0, 0], armL: [.62, 0, -.82], foreL: [-.30, 0, 0], spineC: [.10, .42, 0], spineB: [-.24, .22, 0], head: [-.24, .26, 0], legL: [-.75, 0, 0], shinL: [.85, 0, 0], legR: [.38, 0, 0] } },
    { t: 1, p: { armR: [-1.95, 0, .05], foreR: [-.15, 0, 0], armL: [.50, 0, -.70], foreL: [-.40, 0, 0], spineC: [.05, .35, 0], spineB: [-.16, .18, 0], head: [-.16, .20, 0], legL: [-.60, 0, 0], shinL: [.70, 0, 0], legR: [.30, 0, 0] } }
  ] }
};

const REACTIONS = {
  giant: {
    hurt: { dur: 1.0, keys: [
      { t: 0, p: { armL: [-1.20, 0, -1.30], armR: [-1.20, 0, 1.30], foreL: [-.50, 0, 0], foreR: [-.50, 0, 0], spineB: [-.34, 0, .10], spineC: [-.20, 0, .06], head: [-.40, 0, .06], legL: [-.20, 0, 0], legR: [.14, 0, 0], shinL: [.34, 0, 0] } },
      { t: .30, p: { armL: [-.90, 0, -1.50], armR: [-.90, 0, 1.50], foreL: [-.60, 0, 0], foreR: [-.60, 0, 0], spineB: [-.10, 0, -.06], spineC: [.04, 0, 0], head: [-.10, 0, -.08], legL: [-.34, 0, 0], shinL: [.55, 0, 0] } },
      { t: .62, p: { armL: [-.50, 0, -.55], armR: [-.50, 0, .55], foreL: [-.45, 0, 0], foreR: [-.45, 0, 0], spineB: [.30, 0, 0], spineC: [.18, 0, 0], head: [.28, 0, 0], legL: [-.40, 0, 0], legR: [.20, 0, 0], shinL: [.60, 0, 0] } },
      { t: 1, p: { spineB: [.06, 0, 0], head: [.05, 0, 0] } }
    ] },
    fall: { dur: 1.5, keys: [
      { t: 0, p: { spineB: [-.30, 0, 0], head: [-.40, 0, 0], armL: [-1.40, 0, -1.00], armR: [-1.40, 0, 1.00], legL: [-.20, 0, 0], shinL: [.40, 0, 0] } },
      { t: .35, p: { spineB: [-.50, 0, 0], head: [-.50, 0, 0], armL: [-2.20, 0, -1.30], armR: [-2.20, 0, 1.30], foreL: [-.30, 0, 0], foreR: [-.30, 0, 0], legL: [-.10, 0, 0], legR: [.30, 0, 0], shinL: [.90, 0, 0], shinR: [.50, 0, 0] } },
      { t: .70, p: { spineB: [.20, 0, 0], head: [.35, 0, 0], armL: [-2.40, 0, -1.10], armR: [-2.00, 0, 1.20], legL: [-.50, 0, 0], shinL: [1.00, 0, 0], legR: [-.10, 0, 0] } },
      { t: 1, p: { spineB: [.10, 0, 0], head: [.40, 0, 0], armL: [-2.50, 0, -1.00], armR: [-1.90, 0, 1.10], foreL: [-.30, 0, 0], foreR: [-.40, 0, 0], legL: [-.45, 0, 0], shinL: [.95, 0, 0], legR: [-.05, 0, 0] } }
    ] }
  },
  warrior: {
    hurt: { dur: .95, keys: [
      { t: 0, p: { armR: [-1.60, .30, .90], foreR: [-1.40, 0, 0], armL: [-.90, 0, -.70], spineC: [.10, .50, 0], head: [.05, .30, 0], legR: [.30, 0, 0], legL: [-.20, 0, 0] } },
      { t: .32, p: { armR: [-1.20, .20, .60], foreR: [-1.60, 0, 0], armL: [-.70, 0, -.55], spineC: [.22, .30, 0], spineB: [.24, -.10, 0], head: [.20, .10, 0], legR: [.10, 0, 0], legL: [-.35, 0, 0], shinL: [.40, 0, 0] } },
      { t: .68, p: { armR: [-.60, 0, .30], foreR: [-.90, 0, 0], armL: [-.50, 0, -.40], spineB: [-.06, .04, 0], head: [-.04, .04, 0] } },
      { t: 1, p: { spineB: [0, 0, 0], head: [0, 0, 0] } }
    ] },
    fall: { dur: 1.5, keys: [
      { t: 0, p: { spineB: [-.20, .10, 0], armR: [-1.80, .30, .80], armL: [-.90, 0, -.60], legR: [.30, 0, 0], shinR: [.40, 0, 0] } },
      { t: .40, p: { spineB: [.30, .20, 0], spineC: [.20, .30, 0], head: [.30, .20, 0], legL: [-.90, 0, 0], shinL: [1.50, 0, 0], legR: [-.45, 0, 0], shinR: [.42, 0, 0], armR: [-1.20, .20, 1.20], armL: [-.60, 0, -.90] } },
      { t: .75, p: { spineB: [.20, .30, .40], head: [.20, .30, .30], legL: [-1.10, 0, 0], shinL: [1.60, 0, 0], legR: [-.55, 0, 0], shinR: [.48, 0, 0], armR: [-.80, 0, 1.40] } },
      { t: 1, p: { spineB: [.15, .40, .50], head: [.15, .30, .35], legL: [-1.15, 0, 0], shinL: [1.55, 0, 0], legR: [-.6, 0, 0], shinR: [.5, 0, 0], armR: [-.60, 0, 1.50], armL: [-.40, 0, -.90] } }
    ] }
  },
  zombie: {
    hurt: { dur: .95, keys: [
      { t: 0, p: { armL: [-2.20, 0, -.60], armR: [-2.00, 0, .55], foreL: [-.30, 0, 0], foreR: [-.30, 0, 0], spineB: [-.20, 0, .12], spineC: [-.16, 0, .10], head: [-.50, 0, .15], shinR: [.40, 0, 0] } },
      { t: .35, p: { armL: [-1.00, 0, -.90], armR: [-.80, 0, .85], foreL: [-.50, 0, 0], foreR: [-.45, 0, 0], spineB: [.32, 0, -.10], spineC: [.30, 0, -.12], head: [.45, 0, -.10] } },
      { t: .70, p: { armL: [-1.40, 0, -.40], armR: [-1.30, 0, .30], spineB: [.10, 0, .05], head: [.20, 0, .05] } },
      { t: 1, p: { spineB: [.06, 0, 0], head: [.10, 0, 0] } }
    ] },
    fall: { dur: 1.6, keys: [
      { t: 0, p: { spineB: [.50, 0, 0], head: [.50, 0, 0], armL: [-.60, 0, -.50], armR: [-.50, 0, .50], legL: [-.30, 0, 0], shinL: [.50, 0, 0] } },
      { t: .40, p: { spineB: [.90, .10, 0], spineC: [.60, 0, 0], head: [.70, 0, 0], armL: [-1.00, 0, -1.20], armR: [-.90, 0, 1.10], legL: [-.70, 0, 0], shinL: [1.20, 0, 0], legR: [-.20, 0, 0], shinR: [.60, 0, 0] } },
      { t: .75, p: { spineB: [1.10, .10, 0], spineC: [.65, 0, 0], head: [.80, 0, 0], armL: [-.40, 0, -1.50], armR: [-.30, 0, 1.50], legL: [-.90, 0, 0], shinL: [1.30, 0, 0], legR: [-.40, 0, 0], shinR: [.70, 0, 0] } },
      { t: 1, p: { spineB: [1.15, .10, 0], spineC: [.65, 0, 0], head: [.85, 0, 0], armL: [-.20, 0, -1.60], armR: [-.20, 0, 1.55], legL: [-.95, 0, 0], shinL: [1.35, 0, 0], legR: [-.45, 0, 0], shinR: [.75, 0, 0] } }
    ] }
  },
  wizard: {
    hurt: { dur: 1.0, keys: [
      { t: 0, p: { armL: [-1.90, 0, .50], armR: [-1.70, 0, -.40], foreL: [-1.20, 0, 0], foreR: [-1.00, 0, 0], spineC: [0, -.55, 0], spineB: [-.10, -.30, 0], head: [-.20, -.40, 0] } },
      { t: .35, p: { armL: [-1.40, 0, .90], armR: [-1.20, 0, -.80], foreL: [-.90, 0, 0], foreR: [-.70, 0, 0], spineC: [.10, -.30, 0], spineB: [.10, -.16, 0], head: [.10, -.20, 0], legR: [-.20, 0, 0], shinR: [.30, 0, 0] } },
      { t: .70, p: { armL: [-.70, 0, .30], armR: [-.60, 0, -.30], spineC: [0, -.08, 0], head: [0, -.06, 0] } },
      { t: 1, p: { spineC: [0, 0, 0], head: [0, 0, 0] } }
    ] },
    fall: { dur: 1.7, keys: [
      { t: 0, p: { armL: [-1.20, 0, -.70], armR: [-1.00, 0, .60], spineC: [0, -.40, 0], head: [0, -.30, 0] } },
      { t: .38, p: { spineC: [.10, -.90, 0], spineB: [.30, -.30, 0], head: [.20, -.60, 0], armL: [-1.60, 0, -1.00], armR: [-1.40, 0, .90], legL: [-1.00, 0, 0], shinL: [1.50, 0, 0], legR: [-.80, 0, 0], shinR: [1.30, 0, 0] } },
      { t: .72, p: { spineC: [0, -1.30, 0], spineB: [.40, -.20, 0], head: [.10, -.80, 0], legL: [-1.20, 0, 0], shinL: [1.60, 0, 0], legR: [-1.00, 0, 0], shinR: [1.40, 0, 0] } },
      { t: 1, p: { spineC: [0, -1.50, 0], spineB: [.35, -.10, 0], head: [0, -.85, 0], armL: [-.50, 0, -1.10], armR: [-.40, 0, 1.00], legL: [-1.25, 0, 0], shinL: [1.60, 0, 0], legR: [-1.05, 0, 0], shinR: [1.40, 0, 0] } }
    ] }
  },
  soldier: {
    hurt: { dur: .9, keys: [
      { t: 0, p: { armR: [-1.50, 0, .50], foreR: [-1.50, 0, 0], armL: [-1.20, 0, .35], foreL: [-1.10, 0, 0], spineC: [.12, .35, 0], spineB: [.14, 0, 0], head: [.12, .20, 0], legL: [-.10, 0, 0], legR: [.30, 0, 0], shinR: [.45, 0, 0] } },
      { t: .32, p: { armR: [-1.10, 0, .35], foreR: [-1.70, 0, 0], armL: [-.90, 0, .25], foreL: [-1.30, 0, 0], spineC: [.20, .20, 0], spineB: [.30, 0, 0], head: [.26, .10, 0], legR: [.40, 0, 0], shinR: [.70, 0, 0], legL: [-.20, 0, 0] } },
      { t: .68, p: { armR: [-.80, 0, .20], foreR: [-1.10, 0, 0], spineB: [.12, 0, 0], head: [.10, .04, 0] } },
      { t: 1, p: { spineB: [0, 0, 0], head: [0, 0, 0] } }
    ] },
    fall: { dur: 1.5, keys: [
      { t: 0, p: { spineC: [-.20, .30, 0], armR: [-1.60, .10, .60], foreR: [-1.40, 0, 0], armL: [-1.20, 0, .40], legR: [.30, 0, 0], shinR: [.50, 0, 0] } },
      { t: .35, p: { spineB: [-.30, .20, .30], head: [-.30, .20, .20], legL: [-.40, 0, 0], shinL: [.70, 0, 0], legR: [.50, 0, 0], shinR: [.90, 0, 0], armR: [-1.10, 0, 1.20] } },
      { t: .70, p: { spineB: [.10, .30, .70], head: [.10, .30, .50], legL: [-.60, 0, 0], shinL: [.90, 0, 0], legR: [.20, 0, 0], shinR: [.60, 0, 0], armR: [-.70, 0, 1.40], armL: [-.30, 0, .60] } },
      { t: 1, p: { spineB: [.05, .35, .80], head: [.05, .30, .60], legL: [-.65, 0, 0], shinL: [.95, 0, 0], legR: [.15, 0, 0], shinR: [.55, 0, 0], armR: [-.50, 0, 1.45], armL: [-.20, 0, .70] } }
    ] }
  },
  superhero: {
    hurt: { dur: 1.05, keys: [
      { t: 0, p: { armL: [-2.40, 0, -1.10], armR: [-2.40, 0, 1.10], foreL: [-.20, 0, 0], foreR: [-.20, 0, 0], spineB: [-.45, 0, 0], spineC: [-.30, 0, 0], head: [-.45, 0, 0], legL: [-.50, 0, 0], shinL: [.60, 0, 0], legR: [.20, 0, 0] } },
      { t: .30, p: { armL: [-2.20, 0, -.80], armR: [-2.20, 0, .80], spineB: [-.20, 0, .08], head: [-.20, 0, .10], legL: [-.90, 0, 0], shinL: [1.00, 0, 0], legR: [.30, 0, 0] } },
      { t: .65, p: { armL: [-1.20, 0, -.50], armR: [-1.20, 0, .50], foreL: [-.40, 0, 0], foreR: [-.40, 0, 0], spineB: [.20, 0, 0], head: [.25, 0, 0], legL: [-.30, 0, 0], shinL: [.35, 0, 0] } },
      { t: 1, p: { spineB: [.05, 0, 0], head: [.06, 0, 0] } }
    ] },
    fall: { dur: 1.6, keys: [
      { t: 0, p: { spineB: [-.50, 0, 0], head: [-.50, 0, 0], armL: [-2.60, 0, -1.30], armR: [-2.60, 0, 1.30], legL: [-.60, 0, 0], shinL: [.70, 0, 0] } },
      { t: .32, p: { spineB: [-.45, 0, 0], head: [-.30, 0, 0], armL: [-2.80, 0, -1.10], armR: [-2.80, 0, 1.10], legL: [-1.00, 0, 0], shinL: [.90, 0, 0], legR: [-.20, 0, 0], shinR: [.40, 0, 0] } },
      { t: .68, p: { spineB: [.10, 0, 0], head: [.20, 0, 0], armL: [-2.20, 0, -1.40], armR: [-1.80, 0, 1.20], legL: [-1.10, 0, 0], shinL: [1.40, 0, 0], legR: [-.30, 0, 0], shinR: [.60, 0, 0] } },
      { t: 1, p: { spineB: [.05, 0, 0], head: [.25, 0, 0], armL: [-2.00, 0, -1.45], armR: [-1.60, 0, 1.25], legL: [-1.05, 0, 0], shinL: [1.35, 0, 0], legR: [-.25, 0, 0], shinR: [.55, 0, 0] } }
    ] }
  }
};

Object.keys(CLASH).forEach((id) => { if (MOVES[id]) MOVES[id].clash = CLASH[id]; });
Object.keys(REACTIONS).forEach((id) => {
  if (!MOVES[id]) return;
  MOVES[id].hurt = REACTIONS[id].hurt;
  MOVES[id].fall = REACTIONS[id].fall;
});
// The metahuman keeps his own power-struggle stance too.
if (MOVES.spartan) MOVES.spartan.clash = CLASH.superhero;

// ---------------------------------------------------------------------------
// POWER ACTIONS — every power in every champion's arsenal owns a different
// action. A power move is authored across the charge + travel window (3.15 s):
// read → wind-up (held through the charge) → release → follow-through (held
// through the clash). The shape vocabulary is shared, but no champion repeats a
// shape inside its own five powers; the per-champion FLAVOR offsets below keep
// even a shape two champions share from reading the same in two hands, so the
// table below yields 30 distinct (champion, power) actions on top of each
// champion's own crouch, leap, run, recovery, hit, knockdown and win.
//   act = { lean, sink, yaw, roll }: the same beat ridden by a rig-less body.
// ---------------------------------------------------------------------------
const POWER_SPAN = 3.15;
const pk = (t, p) => ({ t, p });
const ps = (tell, coil, strike, settle, extra) => ({
  dur: POWER_SPAN,
  keys: [pk(0, {}), pk(.22, tell), pk(.46, coil), pk(.70, coil), pk(.88, strike), pk(1, settle)],
  ...(extra || {})
});
const P = {
  // Both fists overhead, then straight down into the floor.
  slam: () => ps(
    { armL: [-2.2, 0, -.34], armR: [-2.2, 0, .34], foreL: [-.42, 0, 0], foreR: [-.42, 0, 0], spineB: [-.22, 0, 0], spineC: [-.14, 0, 0], head: [-.34, 0, 0], legL: [-.18, 0, 0], shinL: [.22, 0, 0], legR: [.12, 0, 0], shinR: [.14, 0, 0] },
    { armL: [-3.05, 0, -.22], armR: [-3.05, 0, .22], foreL: [-.16, 0, 0], foreR: [-.16, 0, 0], spineB: [-.52, 0, 0], spineC: [-.30, 0, 0], head: [-.60, 0, 0], legL: [-.36, 0, 0], shinL: [.52, 0, 0], legR: [.18, 0, 0], shinR: [.26, 0, 0] },
    { armL: [.62, 0, -.16], armR: [.62, 0, .16], foreL: [-.08, 0, 0], foreR: [-.08, 0, 0], spineB: [.70, 0, 0], spineC: [.42, 0, 0], head: [.46, 0, 0], legL: [-.42, 0, 0], shinL: [.72, 0, 0], legR: [.26, 0, 0], shinR: [.40, 0, 0] },
    { armL: [.48, 0, -.22], armR: [.48, 0, .22], foreL: [-.20, 0, 0], foreR: [-.20, 0, 0], spineB: [.56, 0, 0], spineC: [.34, 0, 0], head: [.36, 0, 0], legL: [-.30, 0, 0], shinL: [.56, 0, 0], legR: [.20, 0, 0], shinR: [.30, 0, 0] },
    { act: { lean: .40, sink: -.05, yaw: 0, roll: 0 } }
  ),
  // One fist driven into the floor from a kneeling crouch.
  pound: () => ps(
    { armR: [-.55, 0, .45], foreR: [-1.50, 0, 0], armL: [-.45, 0, -.50], foreL: [-.70, 0, 0], spineB: [.16, 0, 0], spineC: [.08, 0, 0], head: [.14, 0, 0], legL: [-.30, 0, 0], shinL: [.85, 0, 0], legR: [-.40, 0, 0], shinR: [1.05, 0, 0] },
    { armR: [-2.50, .20, .35], foreR: [-.55, 0, 0], armL: [-.50, 0, -.60], foreL: [-.80, 0, 0], spineB: [-.30, 0, 0], spineC: [-.18, 0, 0], head: [-.36, 0, 0], legL: [-.42, 0, 0], shinL: [1.00, 0, 0], legR: [-.52, 0, 0], shinR: [1.30, 0, 0] },
    { armR: [.62, .15, -.05], foreR: [-.06, 0, 0], armL: [.35, 0, -.40], foreL: [-.30, 0, 0], spineB: [.74, 0, 0], spineC: [.44, 0, 0], head: [.52, 0, 0], legL: [-.50, 0, 0], shinL: [1.10, 0, 0], legR: [-.62, 0, 0], shinR: [1.45, 0, 0] },
    { armR: [.50, .12, -.10], foreR: [-.18, 0, 0], armL: [.25, 0, -.45], foreL: [-.40, 0, 0], spineB: [.58, 0, 0], spineC: [.34, 0, 0], head: [.40, 0, 0], legL: [-.42, 0, 0], shinL: [.95, 0, 0], legR: [-.55, 0, 0], shinR: [1.30, 0, 0] },
    { act: { lean: .50, sink: -.15, yaw: 0, roll: 0 } }
  ),
  // Arms wide open, then slammed together in front of the chest.
  clap: () => ps(
    { armL: [-.20, 0, -1.40], armR: [-.20, 0, 1.40], foreL: [-.45, 0, 0], foreR: [-.45, 0, 0], spineB: [-.14, 0, 0], spineC: [-.08, 0, 0], head: [-.22, 0, 0], legL: [-.18, 0, 0], shinL: [.22, 0, 0], legR: [.12, 0, 0], shinR: [.16, 0, 0] },
    { armL: [-.05, 0, -1.90], armR: [-.05, 0, 1.90], foreL: [-.30, 0, 0], foreR: [-.30, 0, 0], spineB: [-.34, 0, 0], spineC: [-.20, 0, 0], head: [-.42, 0, 0], legL: [-.30, 0, 0], shinL: [.40, 0, 0], legR: [.20, 0, 0], shinR: [.30, 0, 0] },
    { armL: [-1.30, .55, -.05], armR: [-1.30, -.55, .05], foreL: [-1.35, 0, 0], foreR: [-1.35, 0, 0], spineB: [.26, 0, 0], spineC: [.14, 0, 0], head: [.12, 0, 0], legL: [-.26, 0, 0], shinL: [.36, 0, 0], legR: [.18, 0, 0], shinR: [.24, 0, 0] },
    { armL: [-1.15, .45, -.10], armR: [-1.15, -.45, .10], foreL: [-1.20, 0, 0], foreR: [-1.20, 0, 0], spineB: [.16, 0, 0], spineC: [.08, 0, 0], head: [.04, 0, 0], legL: [-.18, 0, 0], shinL: [.26, 0, 0], legR: [.12, 0, 0], shinR: [.18, 0, 0] },
    { act: { lean: .20, sink: -.04, yaw: 0, roll: 0 } }
  ),
  // Shoulder charge: the whole torso turns and drives behind the lead pauldron.
  charge: () => ps(
    { spineB: [.12, .25, 0], spineC: [0, .45, 0], head: [.02, -.24, 0], armR: [-.50, .45, .20], foreR: [-1.55, 0, 0], armL: [-.30, 0, -.35], foreL: [-.70, 0, 0], legL: [-.20, 0, 0], shinL: [.35, 0, 0], legR: [.16, 0, 0], shinR: [.20, 0, 0] },
    { spineB: [.30, .40, 0], spineC: [0, .85, 0], head: [.06, -.40, 0], armR: [-.25, .65, .15], foreR: [-1.95, 0, 0], armL: [-.25, 0, -.50], foreL: [-.85, 0, 0], legL: [-.45, 0, 0], shinL: [.70, 0, 0], legR: [.32, 0, 0], shinR: [.34, 0, 0] },
    { spineB: [.50, .10, 0], spineC: [0, .15, 0], head: [.12, -.05, 0], armR: [.15, .30, -.10], foreR: [-.60, 0, 0], armL: [-.55, 0, -.50], foreL: [-.50, 0, 0], legL: [-.85, 0, 0], shinL: [.95, 0, 0], legR: [.50, 0, 0], shinR: [.40, 0, 0] },
    { spineB: [.38, .12, 0], spineC: [0, .20, 0], head: [.08, -.08, 0], armR: [-.15, .20, -.05], foreR: [-.80, 0, 0], armL: [-.45, 0, -.40], foreL: [-.60, 0, 0], legL: [-.65, 0, 0], shinL: [.80, 0, 0], legR: [.38, 0, 0], shinR: [.34, 0, 0] },
    { act: { lean: .45, sink: -.06, yaw: .35, roll: .05 } }
  ),
  // Head-first lunge, arms flung back out of the way.
  headbutt: () => ps(
    { spineB: [.20, 0, 0], spineC: [.12, 0, 0], head: [.30, 0, 0], armL: [.40, 0, -.35], armR: [.40, 0, .35], foreL: [-.40, 0, 0], foreR: [-.40, 0, 0], legL: [-.25, 0, 0], shinL: [.40, 0, 0], legR: [.20, 0, 0], shinR: [.26, 0, 0] },
    { spineB: [-.20, 0, 0], spineC: [-.12, 0, 0], head: [-.18, 0, 0], armL: [.75, 0, -.45], armR: [.75, 0, .45], foreL: [-.30, 0, 0], foreR: [-.30, 0, 0], legL: [-.45, 0, 0], shinL: [.60, 0, 0], legR: [.35, 0, 0], shinR: [.35, 0, 0] },
    { spineB: [.78, 0, 0], spineC: [.48, 0, 0], head: [.62, 0, 0], armL: [.90, 0, -.55], armR: [.90, 0, .55], foreL: [-.15, 0, 0], foreR: [-.15, 0, 0], legL: [-.75, 0, 0], shinL: [.85, 0, 0], legR: [.45, 0, 0], shinR: [.40, 0, 0] },
    { spineB: [.60, 0, 0], spineC: [.36, 0, 0], head: [.46, 0, 0], armL: [.70, 0, -.45], armR: [.70, 0, .45], foreL: [-.30, 0, 0], foreR: [-.30, 0, 0], legL: [-.60, 0, 0], shinL: [.70, 0, 0], legR: [.36, 0, 0], shinR: [.35, 0, 0] },
    { act: { lean: .52, sink: -.05, yaw: 0, roll: 0 } }
  ),
  // Knee up, then stamped into the terrace.
  stomp: () => ps(
    { legR: [-1.00, 0, 0], shinR: [1.50, 0, 0], legL: [-.05, 0, 0], shinL: [.10, 0, 0], spineB: [-.10, 0, 0], spineC: [-.06, 0, 0], head: [-.12, 0, 0], armL: [-.40, 0, -.80], armR: [-.40, 0, .80], foreL: [-.60, 0, 0], foreR: [-.60, 0, 0] },
    { legR: [-1.45, 0, 0], shinR: [1.90, 0, 0], legL: [-.08, 0, 0], shinL: [.14, 0, 0], spineB: [-.22, 0, 0], spineC: [-.14, 0, 0], head: [-.26, 0, 0], armL: [-.15, 0, -1.15], armR: [-.15, 0, 1.15], foreL: [-.45, 0, 0], foreR: [-.45, 0, 0] },
    { legR: [.12, 0, 0], shinR: [.18, 0, 0], legL: [-.40, 0, 0], shinL: [.70, 0, 0], spineB: [.42, 0, 0], spineC: [.24, 0, 0], head: [.30, 0, 0], armL: [-.60, 0, -.70], armR: [-.60, 0, .70], foreL: [-.70, 0, 0], foreR: [-.70, 0, 0] },
    { legR: [-.05, 0, 0], shinR: [.24, 0, 0], legL: [-.30, 0, 0], shinL: [.55, 0, 0], spineB: [.30, 0, 0], spineC: [.18, 0, 0], head: [.20, 0, 0], armL: [-.45, 0, -.60], armR: [-.45, 0, .60], foreL: [-.60, 0, 0], foreR: [-.60, 0, 0] },
    { act: { lean: .16, sink: -.12, yaw: 0, roll: 0 } }
  ),
  // A full turn with the arms out: the body spins, not just the shoulders.
  storm: () => ps(
    { armL: [-.30, 0, -1.35], armR: [-.30, 0, 1.35], foreL: [-.40, 0, 0], foreR: [-.40, 0, 0], spineB: [.05, .35, 0], spineC: [0, .50, 0], head: [0, .35, 0], legL: [-.20, 0, 0], shinL: [.25, 0, 0], legR: [.16, 0, 0], shinR: [.20, 0, 0] },
    { armL: [-.10, 0, -1.70], armR: [-.10, 0, 1.70], foreL: [-.20, 0, 0], foreR: [-.20, 0, 0], spineB: [.05, .70, 0], spineC: [0, 1.10, 0], head: [0, .80, 0], legL: [-.30, 0, 0], shinL: [.40, 0, 0], legR: [.20, 0, 0], shinR: [.26, 0, 0] },
    { armL: [-.15, 0, -1.80], armR: [-.15, 0, 1.80], foreL: [-.10, 0, 0], foreR: [-.10, 0, 0], spineB: [.05, 1.10, 0], spineC: [0, 2.00, 0], head: [0, 1.35, 0], legL: [-.40, 0, 0], shinL: [.45, 0, 0], legR: [.28, 0, 0], shinR: [.30, 0, 0] },
    { armL: [-.25, 0, -1.60], armR: [-.25, 0, 1.60], foreL: [-.20, 0, 0], foreR: [-.20, 0, 0], spineB: [.05, .90, 0], spineC: [0, 2.60, 0], head: [0, 1.70, 0], legL: [-.32, 0, 0], shinL: [.40, 0, 0], legR: [.22, 0, 0], shinR: [.26, 0, 0] },
    { act: { lean: .10, sink: -.05, yaw: 2.60, roll: .06 } }
  ),
  // Both arms locked together, driven straight forward with a deep lunge.
  spear: () => ps(
    { armL: [-.45, -.25, .20], armR: [-.45, .25, -.20], foreL: [-1.50, 0, 0], foreR: [-1.50, 0, 0], spineB: [-.08, 0, 0], spineC: [0, 0, 0], head: [-.06, 0, 0], legL: [-.25, 0, 0], shinL: [.40, 0, 0], legR: [.25, 0, 0], shinR: [.20, 0, 0] },
    { armL: [-.25, -.35, .15], armR: [-.25, .35, -.15], foreL: [-1.95, 0, 0], foreR: [-1.95, 0, 0], spineB: [-.22, 0, 0], spineC: [0, 0, 0], head: [-.16, 0, 0], legL: [-.50, 0, 0], shinL: [.70, 0, 0], legR: [.40, 0, 0], shinR: [.30, 0, 0] },
    { armL: [-1.62, -.18, .06], armR: [-1.62, .18, -.06], foreL: [-.06, 0, 0], foreR: [-.06, 0, 0], spineB: [.44, 0, 0], spineC: [.22, 0, 0], head: [.22, 0, 0], legL: [-.90, 0, 0], shinL: [.55, 0, 0], legR: [.60, 0, 0], shinR: [.30, 0, 0] },
    { armL: [-1.35, -.15, .10], armR: [-1.35, .15, -.10], foreL: [-.25, 0, 0], foreR: [-.25, 0, 0], spineB: [.30, 0, 0], spineC: [.14, 0, 0], head: [.12, 0, 0], legL: [-.70, 0, 0], shinL: [.45, 0, 0], legR: [.45, 0, 0], shinR: [.28, 0, 0] },
    { act: { lean: .50, sink: -.02, yaw: 0, roll: 0 } }
  ),
  // Crossed forearms, sunk behind them: a guard that takes the hit.
  barrier: () => ps(
    { armL: [-1.15, 0, -.30], armR: [-1.15, 0, .30], foreL: [-1.50, 0, 0], foreR: [-1.50, 0, 0], spineB: [.14, 0, 0], spineC: [.06, 0, 0], head: [-.02, 0, 0], legL: [-.22, 0, 0], shinL: [.42, 0, 0], legR: [.16, 0, 0], shinR: [.30, 0, 0] },
    { armL: [-1.40, -.30, -.10], armR: [-1.40, .30, .10], foreL: [-1.80, 0, 0], foreR: [-1.80, 0, 0], spineB: [.28, 0, 0], spineC: [.14, 0, 0], head: [.14, 0, 0], legL: [-.38, 0, 0], shinL: [.66, 0, 0], legR: [.26, 0, 0], shinR: [.50, 0, 0] },
    { armL: [-1.55, -.35, -.06], armR: [-1.55, .35, .06], foreL: [-1.95, 0, 0], foreR: [-1.95, 0, 0], spineB: [.36, 0, 0], spineC: [.20, 0, 0], head: [.20, 0, 0], legL: [-.46, 0, 0], shinL: [.80, 0, 0], legR: [.30, 0, 0], shinR: [.60, 0, 0] },
    { armL: [-1.50, -.32, -.08], armR: [-1.50, .32, .08], foreL: [-1.90, 0, 0], foreR: [-1.90, 0, 0], spineB: [.34, 0, 0], spineC: [.18, 0, 0], head: [.18, 0, 0], legL: [-.44, 0, 0], shinL: [.76, 0, 0], legR: [.28, 0, 0], shinR: [.56, 0, 0] },
    { act: { lean: .22, sink: -.10, yaw: 0, roll: 0 } }
  ),
  // Arms flung wide and up, chest open, head back: calling something down.
  summon: () => ps(
    { armL: [-1.10, 0, -1.00], armR: [-1.10, 0, 1.00], foreL: [-.60, 0, 0], foreR: [-.60, 0, 0], spineB: [-.12, 0, 0], spineC: [-.08, 0, 0], head: [-.20, 0, 0], legL: [-.16, 0, 0], shinL: [.20, 0, 0], legR: [.14, 0, 0], shinR: [.18, 0, 0] },
    { armL: [-1.50, 0, -1.50], armR: [-1.50, 0, 1.50], foreL: [-.35, 0, 0], foreR: [-.35, 0, 0], spineB: [-.26, 0, 0], spineC: [-.16, 0, 0], head: [-.36, 0, 0], legL: [-.26, 0, 0], shinL: [.32, 0, 0], legR: [.20, 0, 0], shinR: [.26, 0, 0] },
    { armL: [-2.30, 0, -1.15], armR: [-2.30, 0, 1.15], foreL: [-.12, 0, 0], foreR: [-.12, 0, 0], spineB: [-.38, 0, 0], spineC: [-.24, 0, 0], head: [-.50, 0, 0], legL: [-.34, 0, 0], shinL: [.40, 0, 0], legR: [.24, 0, 0], shinR: [.30, 0, 0] },
    { armL: [-2.10, 0, -1.05], armR: [-2.10, 0, 1.05], foreL: [-.20, 0, 0], foreR: [-.20, 0, 0], spineB: [-.30, 0, 0], spineC: [-.18, 0, 0], head: [-.40, 0, 0], legL: [-.28, 0, 0], shinL: [.34, 0, 0], legR: [.20, 0, 0], shinR: [.26, 0, 0] },
    { act: { lean: -.16, sink: 0, yaw: 0, roll: 0 } }
  ),
  // Both palms forward, torso braced back, then the recoil rolls through.
  blast: () => ps(
    { armL: [-1.20, .25, -.20], armR: [-1.20, -.25, .20], foreL: [-1.40, 0, 0], foreR: [-1.40, 0, 0], spineB: [-.14, 0, 0], spineC: [-.08, 0, 0], head: [-.10, 0, 0], legL: [-.28, 0, 0], shinL: [.40, 0, 0], legR: [.22, 0, 0], shinR: [.26, 0, 0] },
    { armL: [-1.35, .40, -.12], armR: [-1.35, -.40, .12], foreL: [-1.75, 0, 0], foreR: [-1.75, 0, 0], spineB: [-.30, 0, 0], spineC: [-.18, 0, 0], head: [-.22, 0, 0], legL: [-.45, 0, 0], shinL: [.60, 0, 0], legR: [.34, 0, 0], shinR: [.40, 0, 0] },
    { armL: [-1.60, .15, -.10], armR: [-1.60, -.15, .10], foreL: [-.05, 0, 0], foreR: [-.05, 0, 0], spineB: [.30, 0, 0], spineC: [.16, 0, 0], head: [.16, 0, 0], legL: [-.60, 0, 0], shinL: [.50, 0, 0], legR: [.45, 0, 0], shinR: [.30, 0, 0] },
    { armL: [-1.45, .20, -.15], armR: [-1.45, -.20, .15], foreL: [-.25, 0, 0], foreR: [-.25, 0, 0], spineB: [.18, 0, 0], spineC: [.10, 0, 0], head: [.06, 0, 0], legL: [-.45, 0, 0], shinL: [.42, 0, 0], legR: [.32, 0, 0], shinR: [.26, 0, 0] },
    { act: { lean: -.12, sink: -.03, yaw: 0, roll: 0 } }
  ),
  // One arm extended, the other bracing the wrist: a beam from the gauntlet.
  point: () => ps(
    { armR: [-1.00, .35, .30], foreR: [-1.60, 0, 0], armL: [-.50, 0, -.40], foreL: [-1.00, 0, 0], spineC: [0, .35, 0], spineB: [-.05, .10, 0], head: [0, .30, 0], legL: [-.20, 0, 0], shinL: [.30, 0, 0], legR: [.16, 0, 0], shinR: [.20, 0, 0] },
    { armR: [-.85, .50, .42], foreR: [-1.90, 0, 0], armL: [-.45, 0, -.50], foreL: [-1.15, 0, 0], spineC: [0, .55, 0], spineB: [-.10, .16, 0], head: [0, .45, 0], legL: [-.34, 0, 0], shinL: [.45, 0, 0], legR: [.24, 0, 0], shinR: [.28, 0, 0] },
    { armR: [-1.62, .12, .04], foreR: [-.02, 0, 0], armL: [-.55, -.10, -.55], foreL: [-1.20, 0, 0], spineC: [0, -.20, 0], spineB: [.18, -.06, 0], head: [0, -.15, 0], legL: [-.50, 0, 0], shinL: [.55, 0, 0], legR: [.30, 0, 0], shinR: [.30, 0, 0] },
    { armR: [-1.40, .15, .10], foreR: [-.20, 0, 0], armL: [-.50, -.08, -.50], foreL: [-1.05, 0, 0], spineC: [0, -.10, 0], spineB: [.10, -.02, 0], head: [0, -.06, 0], legL: [-.40, 0, 0], shinL: [.45, 0, 0], legR: [.24, 0, 0], shinR: [.26, 0, 0] },
    { act: { lean: .05, sink: -.02, yaw: .20, roll: 0 } }
  ),
  // Feet leave the floor: the body straightens and lifts.
  rise: () => ps(
    { armL: [-.90, 0, -.70], armR: [-.90, 0, .70], foreL: [-.50, 0, 0], foreR: [-.50, 0, 0], spineB: [-.08, 0, 0], spineC: [-.05, 0, 0], head: [-.12, 0, 0], legL: [-.10, 0, 0], shinL: [.25, 0, 0], legR: [.06, 0, 0], shinR: [.18, 0, 0] },
    { armL: [-1.30, 0, -1.05], armR: [-1.30, 0, 1.05], foreL: [-.35, 0, 0], foreR: [-.35, 0, 0], spineB: [-.20, 0, 0], spineC: [-.12, 0, 0], head: [-.28, 0, 0], legL: [-.20, 0, 0], shinL: [.50, 0, 0], legR: [.10, 0, 0], shinR: [.35, 0, 0] },
    { armL: [-1.75, 0, -1.35], armR: [-1.75, 0, 1.35], foreL: [-.20, 0, 0], foreR: [-.20, 0, 0], spineB: [-.30, 0, 0], spineC: [-.20, 0, 0], head: [-.40, 0, 0], legL: [-.30, 0, 0], shinL: [.75, 0, 0], legR: [.16, 0, 0], shinR: [.55, 0, 0] },
    { armL: [-1.70, 0, -1.30], armR: [-1.70, 0, 1.30], foreL: [-.22, 0, 0], foreR: [-.22, 0, 0], spineB: [-.28, 0, 0], spineC: [-.18, 0, 0], head: [-.36, 0, 0], legL: [-.26, 0, 0], shinL: [.65, 0, 0], legR: [.14, 0, 0], shinR: [.48, 0, 0] },
    { air: true, act: { lean: -.10, sink: 0, yaw: 0, roll: 0 } }
  ),
  // Weight back over the rear foot, guard up: slipping the blow.
  evade: () => ps(
    { spineB: [-.20, .15, 0], spineC: [-.12, .10, 0], head: [-.24, .12, 0], armL: [-1.30, 0, -.55], armR: [-1.30, 0, .55], foreL: [-1.20, 0, 0], foreR: [-1.20, 0, 0], legL: [-.20, 0, 0], shinL: [.35, 0, 0], legR: [.30, 0, 0], shinR: [.40, 0, 0] },
    { spineB: [-.34, .22, 0], spineC: [-.20, .15, 0], head: [-.38, .18, 0], armL: [-1.50, 0, -.85], armR: [-1.50, 0, .85], foreL: [-1.40, 0, 0], foreR: [-1.40, 0, 0], legL: [-.28, 0, 0], shinL: [.50, 0, 0], legR: [.45, 0, 0], shinR: [.60, 0, 0] },
    { spineB: [-.42, .30, 0], spineC: [-.24, .20, 0], head: [-.48, .26, 0], armL: [-1.60, 0, -1.10], armR: [-1.60, 0, 1.10], foreL: [-1.55, 0, 0], foreR: [-1.55, 0, 0], legL: [-.34, 0, 0], shinL: [.60, 0, 0], legR: [.55, 0, 0], shinR: [.75, 0, 0] },
    { spineB: [-.24, .18, 0], spineC: [-.14, .12, 0], head: [-.28, .16, 0], armL: [-1.20, 0, -.70], armR: [-1.20, 0, .70], foreL: [-1.20, 0, 0], foreR: [-1.20, 0, 0], legL: [-.24, 0, 0], shinL: [.45, 0, 0], legR: [.40, 0, 0], shinR: [.55, 0, 0] },
    { act: { lean: -.35, sink: -.02, yaw: -.12, roll: .05 } }
  ),
  // Sink, then drive the lead fist straight up through the guard.
  uppercut: () => ps(
    { armR: [-.40, .20, .50], foreR: [-1.70, 0, 0], armL: [-.45, 0, -.50], foreL: [-.90, 0, 0], spineB: [.22, -.08, 0], spineC: [.12, -.06, 0], head: [.16, -.05, 0], legL: [-.30, 0, 0], shinL: [.65, 0, 0], legR: [.22, 0, 0], shinR: [.35, 0, 0] },
    { armR: [.35, .30, .40], foreR: [-2.00, 0, 0], armL: [-.40, 0, -.55], foreL: [-1.00, 0, 0], spineB: [.40, -.14, 0], spineC: [.22, -.10, 0], head: [.28, -.08, 0], legL: [-.50, 0, 0], shinL: [1.00, 0, 0], legR: [.30, 0, 0], shinR: [.50, 0, 0] },
    { armR: [-2.55, .10, .18], foreR: [-.15, 0, 0], armL: [-.60, 0, -.55], foreL: [-.50, 0, 0], spineB: [-.38, .12, 0], spineC: [-.22, .10, 0], head: [-.46, .10, 0], legL: [-.25, 0, 0], shinL: [.35, 0, 0], legR: [.10, 0, 0], shinR: [.15, 0, 0] },
    { armR: [-2.20, .10, .25], foreR: [-.30, 0, 0], armL: [-.50, 0, -.45], foreL: [-.60, 0, 0], spineB: [-.24, .08, 0], spineC: [-.14, .06, 0], head: [-.30, .06, 0], legL: [-.18, 0, 0], shinL: [.28, 0, 0], legR: [.08, 0, 0], shinR: [.14, 0, 0] },
    { act: { lean: .10, sink: -.10, yaw: .15, roll: 0 } }
  ),
  // Both fists overhead on one side, then hammered down across the body.
  hammer: () => ps(
    { armL: [-2.40, 0, -.50], armR: [-2.40, 0, .50], foreL: [-.50, 0, 0], foreR: [-.50, 0, 0], spineB: [-.16, .25, 0], spineC: [-.10, .20, 0], head: [-.20, .20, 0], legL: [-.24, 0, 0], shinL: [.35, 0, 0], legR: [.18, 0, 0], shinR: [.24, 0, 0] },
    { armL: [-2.95, .20, -.35], armR: [-2.95, -.20, .35], foreL: [-.30, 0, 0], foreR: [-.30, 0, 0], spineB: [-.30, .45, 0], spineC: [-.18, .35, 0], head: [-.34, .35, 0], legL: [-.40, 0, 0], shinL: [.55, 0, 0], legR: [.28, 0, 0], shinR: [.36, 0, 0] },
    { armL: [-1.30, -.35, -.40], armR: [-1.30, .35, .40], foreL: [-.20, 0, 0], foreR: [-.20, 0, 0], spineB: [.42, -.30, 0], spineC: [.26, -.24, 0], head: [.34, -.20, 0], legL: [-.60, 0, 0], shinL: [.70, 0, 0], legR: [.40, 0, 0], shinR: [.40, 0, 0] },
    { armL: [-1.10, -.20, -.35], armR: [-1.10, .20, .35], foreL: [-.40, 0, 0], foreR: [-.40, 0, 0], spineB: [.28, -.16, 0], spineC: [.16, -.12, 0], head: [.22, -.10, 0], legL: [-.45, 0, 0], shinL: [.55, 0, 0], legR: [.30, 0, 0], shinR: [.32, 0, 0] },
    { act: { lean: .35, sink: -.05, yaw: .20, roll: .10 } }
  ),
  // Coil across the chest, then whip the back of the lead fist out.
  backfist: () => ps(
    { armR: [-1.10, -.50, .50], foreR: [-1.40, 0, 0], armL: [-.40, 0, -.40], foreL: [-1.00, 0, 0], spineC: [0, .45, 0], spineB: [.05, .20, 0], head: [0, .35, 0], legL: [-.24, 0, 0], shinL: [.35, 0, 0], legR: [.18, 0, 0], shinR: [.24, 0, 0] },
    { armR: [-1.20, -.80, .60], foreR: [-1.70, 0, 0], armL: [-.60, 0, -.30], foreL: [-1.20, 0, 0], spineC: [0, .75, 0], spineB: [.05, .32, 0], head: [0, .55, 0], legL: [-.40, 0, 0], shinL: [.50, 0, 0], legR: [.28, 0, 0], shinR: [.30, 0, 0] },
    { armR: [-1.45, .55, .05], foreR: [-.25, 0, 0], armL: [-.50, 0, -.50], foreL: [-.80, 0, 0], spineC: [0, -.55, 0], spineB: [.10, -.20, 0], head: [0, -.40, 0], legL: [-.55, 0, 0], shinL: [.60, 0, 0], legR: [.35, 0, 0], shinR: [.34, 0, 0] },
    { armR: [-1.20, .30, .10], foreR: [-.50, 0, 0], armL: [-.40, 0, -.40], foreL: [-.70, 0, 0], spineC: [0, -.30, 0], spineB: [.05, -.10, 0], head: [0, -.20, 0], legL: [-.42, 0, 0], shinL: [.50, 0, 0], legR: [.28, 0, 0], shinR: [.28, 0, 0] },
    { act: { lean: .10, sink: -.03, yaw: .55, roll: 0 } }
  ),
  // Pivot, then the lead leg swings through at head height.
  roundhouse: () => ps(
    { legR: [-.55, 0, .20], shinR: [.70, 0, 0], legL: [-.06, 0, 0], shinL: [.10, 0, 0], spineC: [0, .35, 0], spineB: [-.10, 0, 0], head: [0, .20, 0], armL: [-.40, 0, -.90], armR: [-.40, 0, .60], foreL: [-.50, 0, 0], foreR: [-.50, 0, 0] },
    { legR: [-.95, 0, .45], shinR: [1.15, 0, 0], legL: [-.10, 0, 0], shinL: [.14, 0, 0], spineC: [0, .70, 0], spineB: [-.20, -.10, 0], head: [0, .40, 0], armL: [-.20, 0, -1.25], armR: [-.20, 0, .85], foreL: [-.35, 0, 0], foreR: [-.35, 0, 0] },
    { legR: [-1.35, 0, -.35], shinR: [.25, 0, 0], legL: [-.14, 0, 0], shinL: [.20, 0, 0], spineC: [0, -.50, 0], spineB: [.10, -.25, 0], head: [0, -.30, 0], armL: [-.80, 0, -1.00], armR: [-.90, 0, 1.00], foreL: [-.50, 0, 0], foreR: [-.50, 0, 0] },
    { legR: [-.70, 0, -.10], shinR: [.50, 0, 0], legL: [-.10, 0, 0], shinL: [.16, 0, 0], spineC: [0, -.20, 0], spineB: [.05, -.12, 0], head: [0, -.14, 0], armL: [-.50, 0, -.60], armR: [-.50, 0, .60], foreL: [-.50, 0, 0], foreR: [-.50, 0, 0] },
    { act: { lean: .10, sink: -.04, yaw: .45, roll: .06 } }
  ),
  // The lead knee drives up while both arms pull down.
  knee: () => ps(
    { legR: [-.90, 0, 0], shinR: [1.35, 0, 0], legL: [-.08, 0, 0], shinL: [.12, 0, 0], spineB: [.12, 0, 0], spineC: [.06, 0, 0], head: [.10, 0, 0], armL: [-.80, 0, -.50], armR: [-.80, 0, .50], foreL: [-1.10, 0, 0], foreR: [-1.10, 0, 0] },
    { legR: [-1.30, 0, 0], shinR: [1.70, 0, 0], legL: [-.12, 0, 0], shinL: [.16, 0, 0], spineB: [.26, 0, 0], spineC: [.16, 0, 0], head: [.20, 0, 0], armL: [-.60, 0, -.40], armR: [-.60, 0, .40], foreL: [-1.30, 0, 0], foreR: [-1.30, 0, 0] },
    { legR: [-1.70, 0, 0], shinR: [1.90, 0, 0], legL: [-.16, 0, 0], shinL: [.20, 0, 0], spineB: [.46, 0, 0], spineC: [.30, 0, 0], head: [.34, 0, 0], armL: [.30, 0, -.35], armR: [.30, 0, .35], foreL: [-.80, 0, 0], foreR: [-.80, 0, 0] },
    { legR: [-1.10, 0, 0], shinR: [1.50, 0, 0], legL: [-.12, 0, 0], shinL: [.16, 0, 0], spineB: [.30, 0, 0], spineC: [.20, 0, 0], head: [.22, 0, 0], armL: [.10, 0, -.40], armR: [.10, 0, .40], foreL: [-1.00, 0, 0], foreR: [-1.00, 0, 0] },
    { act: { lean: .30, sink: -.06, yaw: 0, roll: 0 } }
  ),
  // A full backflip: the spine arches and both knees come over the head.
  flip: () => ps(
    { spineB: [-.30, 0, 0], spineC: [-.20, 0, 0], head: [-.35, 0, 0], legL: [-.90, 0, 0], shinL: [1.20, 0, 0], legR: [-.80, 0, 0], shinR: [1.10, 0, 0], armL: [.50, 0, -.50], armR: [.50, 0, .50], foreL: [-.60, 0, 0], foreR: [-.60, 0, 0] },
    { spineB: [-.55, 0, 0], spineC: [-.35, 0, 0], head: [-.60, 0, 0], legL: [-1.50, 0, 0], shinL: [1.60, 0, 0], legR: [-1.40, 0, 0], shinR: [1.50, 0, 0], armL: [1.00, 0, -.45], armR: [1.00, 0, .45], foreL: [-.40, 0, 0], foreR: [-.40, 0, 0] },
    { spineB: [-.90, 0, 0], spineC: [-.50, 0, 0], head: [-.90, 0, 0], legL: [-2.10, 0, 0], shinL: [1.90, 0, 0], legR: [-2.00, 0, 0], shinR: [1.80, 0, 0], armL: [1.60, 0, -.40], armR: [1.60, 0, .40], foreL: [-.20, 0, 0], foreR: [-.20, 0, 0] },
    { spineB: [-.50, 0, 0], spineC: [-.30, 0, 0], head: [-.50, 0, 0], legL: [-1.20, 0, 0], shinL: [1.30, 0, 0], legR: [-1.10, 0, 0], shinR: [1.20, 0, 0], armL: [.80, 0, -.40], armR: [.80, 0, .40], foreL: [-.50, 0, 0], foreR: [-.50, 0, 0] },
    { air: true, act: { lean: -.30, sink: 0, yaw: 0, roll: 0 } }
  ),
  // Airborne, fist first, straight down at the rival.
  dive: () => ps(
    { spineB: [.30, 0, 0], spineC: [.20, 0, 0], head: [.30, 0, 0], armR: [-2.30, .10, .20], foreR: [-.40, 0, 0], armL: [-.50, 0, -1.00], foreL: [-.60, 0, 0], legL: [.50, 0, 0], shinL: [1.20, 0, 0], legR: [.40, 0, 0], shinR: [1.00, 0, 0] },
    { spineB: [.55, 0, 0], spineC: [.35, 0, 0], head: [.50, 0, 0], armR: [-2.90, .10, .12], foreR: [-.20, 0, 0], armL: [-.30, 0, -1.30], foreL: [-.40, 0, 0], legL: [.80, 0, 0], shinL: [1.60, 0, 0], legR: [.70, 0, 0], shinR: [1.40, 0, 0] },
    { spineB: [.80, 0, 0], spineC: [.50, 0, 0], head: [.70, 0, 0], armR: [-3.00, .06, .08], foreR: [-.05, 0, 0], armL: [-.10, 0, -1.50], foreL: [-.20, 0, 0], legL: [1.00, 0, 0], shinL: [1.80, 0, 0], legR: [.90, 0, 0], shinR: [1.60, 0, 0] },
    { spineB: [.55, 0, 0], spineC: [.35, 0, 0], head: [.50, 0, 0], armR: [-2.40, .10, .15], foreR: [-.25, 0, 0], armL: [-.30, 0, -1.20], foreL: [-.40, 0, 0], legL: [.70, 0, 0], shinL: [1.40, 0, 0], legR: [.60, 0, 0], shinR: [1.25, 0, 0] },
    { air: true, act: { lean: .55, sink: -.04, yaw: 0, roll: 0 } }
  ),
  // Sink onto the back leg, then sweep the lead leg through the rival's ankles.
  sweep: () => ps(
    { legL: [-1.10, 0, 0], shinL: [.90, 0, 0], legR: [-.60, 0, 0], shinR: [1.10, 0, 0], spineB: [.35, 0, 0], spineC: [.20, 0, 0], head: [.10, 0, 0], armL: [-.90, 0, -.80], armR: [-.60, 0, .90], foreL: [-.50, 0, 0], foreR: [-.50, 0, 0] },
    { legL: [-1.50, 0, 0], shinL: [.60, 0, 0], legR: [-.80, 0, 0], shinR: [1.40, 0, 0], spineB: [.50, 0, 0], spineC: [.30, 0, 0], head: [.20, 0, 0], armL: [-1.10, 0, -1.00], armR: [-.80, 0, 1.10], foreL: [-.30, 0, 0], foreR: [-.30, 0, 0] },
    { legL: [-.90, 0, 0], shinL: [.12, 0, 0], legR: [-1.00, 0, 0], shinR: [1.50, 0, 0], spineB: [.60, .50, 0], spineC: [.36, .40, 0], head: [.24, .30, 0], armL: [-1.30, 0, -1.30], armR: [-1.00, 0, 1.35], foreL: [-.20, 0, 0], foreR: [-.20, 0, 0] },
    { legL: [-.60, 0, 0], shinL: [.30, 0, 0], legR: [-.90, 0, 0], shinR: [1.30, 0, 0], spineB: [.48, .30, 0], spineC: [.30, .24, 0], head: [.18, .18, 0], armL: [-1.00, 0, -1.00], armR: [-.80, 0, 1.05], foreL: [-.35, 0, 0], foreR: [-.35, 0, 0] },
    { act: { lean: .30, sink: -.14, yaw: .30, roll: 0 } }
  ),
  // One gauntlet raised, palm out — and the whole body goes still.
  freeze: () => ps(
    { armR: [-1.90, 0, .20], foreR: [-.25, 0, 0], armL: [-.90, -.50, -.10], foreL: [-1.60, 0, 0], spineB: [-.06, 0, 0], spineC: [-.04, 0, 0], head: [-.08, 0, 0], legL: [-.10, 0, 0], shinL: [.16, 0, 0], legR: [.08, 0, 0], shinR: [.12, 0, 0] },
    { armR: [-2.55, 0, .12], foreR: [-.12, 0, 0], armL: [-1.00, -.60, -.10], foreL: [-1.75, 0, 0], spineB: [-.16, 0, 0], spineC: [-.10, 0, 0], head: [-.20, 0, 0], legL: [-.16, 0, 0], shinL: [.22, 0, 0], legR: [.12, 0, 0], shinR: [.16, 0, 0] },
    { armR: [-2.35, .18, .35], foreR: [-.55, 0, 0], armL: [-1.05, -.65, -.08], foreL: [-1.85, 0, 0], spineB: [-.14, 0, 0], spineC: [-.09, 0, 0], head: [-.22, -.12, 0], legL: [-.20, 0, 0], shinL: [.26, 0, 0], legR: [.14, 0, 0], shinR: [.18, 0, 0] },
    { armR: [-2.35, .18, .35], foreR: [-.55, 0, 0], armL: [-1.05, -.65, -.08], foreL: [-1.85, 0, 0], spineB: [-.14, 0, 0], spineC: [-.09, 0, 0], head: [-.22, -.12, 0], legL: [-.20, 0, 0], shinL: [.26, 0, 0], legR: [.14, 0, 0], shinR: [.18, 0, 0] },
    { act: { lean: -.05, sink: 0, yaw: 0, roll: 0 } }
  ),
  // One gauntlet levelled, the other bracing it, and the beam runs through.
  beam: () => ps(
    { armR: [-1.15, .30, .35], foreR: [-1.50, 0, 0], armL: [-1.00, -.40, -.10], foreL: [-1.60, 0, 0], spineB: [-.14, -.20, 0], spineC: [-.08, -.14, 0], head: [0, -.12, 0], legL: [-.30, 0, 0], shinL: [.40, 0, 0], legR: [.24, 0, 0], shinR: [.30, 0, 0] },
    { armR: [-1.00, .40, .45], foreR: [-1.90, 0, 0], armL: [-1.05, -.50, -.08], foreL: [-1.75, 0, 0], spineB: [-.26, -.30, 0], spineC: [-.16, -.20, 0], head: [0, -.20, 0], legL: [-.45, 0, 0], shinL: [.60, 0, 0], legR: [.34, 0, 0], shinR: [.40, 0, 0] },
    { armR: [-1.60, .08, .05], foreR: [-.02, 0, 0], armL: [-1.15, -.55, -.05], foreL: [-1.65, 0, 0], spineB: [.14, .20, 0], spineC: [.08, .14, 0], head: [0, .10, 0], legL: [-.55, 0, 0], shinL: [.50, 0, 0], legR: [.40, 0, 0], shinR: [.30, 0, 0] },
    { armR: [-1.50, .10, .12], foreR: [-.15, 0, 0], armL: [-1.10, -.50, -.08], foreL: [-1.60, 0, 0], spineB: [-.02, .12, 0], spineC: [0, .08, 0], head: [0, .06, 0], legL: [-.45, 0, 0], shinL: [.42, 0, 0], legR: [.32, 0, 0], shinR: [.26, 0, 0] },
    { act: { lean: .10, sink: -.03, yaw: .20, roll: 0 } }
  )
};

// Each champion's five powers -> five different shapes. Read the tables as the
// champion's own style: the ogre works the floor, the wizard channels, the
// knight fights with a line, the spider is airborne, the metahuman is athletic
// and Kratos turns his whole body into the blow.
const POWER_ACTS = {};
// A champion stamps its own signature onto every power it throws, so the same
// shape never looks like the same action in two hands: the ogre sinks into the
// floor, the wizard floats up and wide, the knight blades his stance, the spider
// loads his knees, the metahuman opens his chest, Kratos turns his whole torso.
const FLAVOR = {
  giant:   { spineB: .10, spineC: .05, head: .06, legR: -.07, shinR: .12 },
  wizard:  { spineB: -.11, spineC: .04, armLZ: -.16, armRZ: .16, head: -.04 },
  warrior: { spineC_Y: .10, legL: -.06, shinL: .09, headY: .05 },
  captain: { spineB: .12, legL: -.10, shinL: .17, head: .05 },
  spartan: { spineB: -.07, armLZ: -.10, armRZ: .10, head: -.05 },
  reaper:  { spineC_Y: .15, headY: .09, legR: -.06, spineB: .05 },
  zombie:  { spineB: .14, head: .10, headY: -.08, armLZ: -.06, armRZ: .06 },
  soldier: { spineC_Y: .06, legL: -.05, shinL: .08, head: -.03 }
};
function flavorMove(move, f) {
  if (!f) return move;
  const seen = new Set();
  const add = (p, bone, axis, v) => {
    const cur = p[bone] ? p[bone].slice() : [0, 0, 0];
    cur[axis] += v;
    p[bone] = cur;
  };
  for (const k of move.keys) {
    if (seen.has(k)) continue;   // the coil key is reused for its hold
    seen.add(k);
    if (!k.p) continue;
    const p = k.p;
    if (f.spineB) add(p, 'spineB', 0, f.spineB);
    if (f.spineC) add(p, 'spineC', 0, f.spineC);
    if (f.spineC_Y) add(p, 'spineC', 1, f.spineC_Y);
    if (f.head) add(p, 'head', 0, f.head);
    if (f.headY) add(p, 'head', 1, f.headY);
    if (f.legL) add(p, 'legL', 0, f.legL);
    if (f.legR) add(p, 'legR', 0, f.legR);
    if (f.shinL) add(p, 'shinL', 0, f.shinL);
    if (f.shinR) add(p, 'shinR', 0, f.shinR);
    if (f.armLZ) add(p, 'armL', 2, f.armLZ);
    if (f.armRZ) add(p, 'armR', 2, f.armRZ);
    if (f.armLY) add(p, 'armL', 1, f.armLY);
  }
  return move;
}
const bindPowers = (charId, list) => {
  POWER_ACTS[charId] = {};
  list.forEach(([power, fn, opts]) => {
    const move = fn(opts);
    move.power = power;
    move.name = opts.name;
    POWER_ACTS[charId][power] = flavorMove(move, FLAVOR[charId]);
  });
};

bindPowers('giant', [
  ['earth', P.slam, { name: 'TECTONIC SLAM' }],
  ['fire', P.pound, { name: 'MAGMA POUND' }],
  ['thunder', P.clap, { name: 'THUNDER CLAP' }],
  ['megapower', P.charge, { name: 'TITAN CHARGE' }],
  ['venom', P.headbutt, { name: 'PLAGUE HEADBUTT' }],
]);

bindPowers('wizard', [
  ['plasma', P.blast, { name: 'ARCANE BEAM' }],
  ['frost', P.summon, { name: 'FROST NOVA' }],
  ['solar', P.point, { name: 'SUN LANCE' }],
  ['megapower', P.rise, { name: 'ARCHMAGE LEVITATION' }],
  ['venom', P.barrier, { name: 'HEX WARD' }],
]);

bindPowers('warrior', [
  ['frost', P.hammer, { name: 'FROST HAMMER' }],
  ['wind', P.backfist, { name: 'WIND CUT' }],
  ['phoenix', P.uppercut, { name: 'RISING BLADE' }],
  ['megapower', P.roundhouse, { name: 'KNIGHT ROUNDHOUSE' }],
  ['venom', P.barrier, { name: 'SHIELD WALL' }],
]);

bindPowers('captain', [
  ['thunder', P.flip, { name: 'WEB FLIP KICK' }],
  ['shadow', P.dive, { name: 'SHADOW DIVE' }],
  ['water', P.sweep, { name: 'SNAP SWEEP' }],
  ['megapower', P.roundhouse, { name: 'SPIDER ROUNDHOUSE' }],
  ['venom', P.point, { name: 'VENOM STING' }],
]);

bindPowers('spartan', [
  ['wind', P.blast, { name: 'GALE BLAST' }],
  ['earth', P.uppercut, { name: 'ATLAS UPPERCUT' }],
  ['water', P.dive, { name: 'TIDE DIVE' }],
  ['megapower', P.charge, { name: 'HERO CHARGE' }],
  ['venom', P.barrier, { name: 'LAST STAND' }],
]);

bindPowers('reaper', [
  ['shadow', P.slam, { name: 'BLADE OF CHAOS' }],
  ['venom', P.headbutt, { name: 'SPARTAN RAGE' }],
  ['fire', P.spear, { name: 'FLAME OF OLYMPUS' }],
  ['megapower', P.sweep, { name: 'GOD OF WAR SWEEP' }],
  ['phoenix', P.summon, { name: 'RAGE ROAR' }],
]);

// ---------------------------------------------------------------------------
// SIGNATURE MOVES — the movelist engine.
//
// A special is compiled from three things instead of being hand-drawn once:
//   * a gesture primitive — which limb travels, in which plane, and what the
//     body does against it (a jab is not a hook; a knee is not a kick);
//   * the champion's own amplitude, side and tempo;
//   * the beat grid of the clash, so the release always lands on the same frame.
// Twenty-eight primitives give six champions twelve specials each: no primitive
// repeats inside a champion's own list except the wizard's two casts, and those
// travel on different arm paths — one levelled at the chest, one raised overhead.
// Three specials are bound to every power and
// the round picks one, so a power is never the same animation twice in a row.
// ---------------------------------------------------------------------------
const RAD = Math.PI / 180;
const mix = (...parts) => Object.assign({}, ...parts);
// Side-aware limb helpers. side > 0 is the fighter's right limb; the left one is
// the mirror, because a left arm and a left leg lift out on the opposite roll.
const armOn = (side, x, y, z, elbow = 0) => side > 0
  ? { armR: [x, y, z], foreR: [elbow, 0, 0] }
  : { armL: [x, -y, -z], foreL: [elbow, 0, 0] };
const legOn = (side, thigh, shin, z = 0) => side > 0
  ? { legR: [thigh, 0, z], shinR: [shin, 0, 0] }
  : { legL: [thigh, 0, -z], shinL: [shin, 0, 0] };
// bend > 0 folds the chest forward, twist > 0 carries the trailing shoulder
// through, roll > 0 drops one shoulder. The head counters part of the bend so a
// champion never stares at his own chest mid-move.
const torso = (bend = 0, twist = 0, roll = 0) => ({
  spineB: [bend * .55, twist * .35, roll * .30],
  spineC: [bend * .45, twist * .65, roll * .70],
  head: [bend * .40, twist * .30, roll * .20]
});

// Each gesture returns the four acted beats of a power window plus the whole-body
// drive a rig-less statue rides instead (act) and whether he is airborne.
const G = {
  // Lead straight punch: the fist leaves the guard on a straight line.
  jab: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    const guard = armOn(-s, -.50 * a, .10, .50 * a, -1.35);
    return {
      tell: mix(armOn(s, -.30 * a, .15, .28 * a, -1.60), guard, torso(.08, .10 * s), legOn(s, -.06, .14), legOn(-s, .05, .10)),
      coil: mix(armOn(s, -.12 * a, .30 * a, .22 * a, -1.90), guard, torso(.12 * a, .18 * s), legOn(s, -.10 * a, .20 * a), legOn(-s, .06, .12)),
      strike: mix(armOn(s, -1.66 * a, .05, .02, -.04), armOn(-s, -.55 * a, .12, .55 * a, -1.50), torso(.26 * a, -.24 * s), legOn(s, -.32 * a, .34 * a), legOn(-s, .14 * a, .16)),
      settle: mix(armOn(s, -.85 * a, .10, .22 * a, -.55), guard, torso(.12 * a, -.06 * s), legOn(s, -.15, .20)),
      act: { lean: .22 * a, sink: -.03, yaw: -.14 * s, roll: 0 }
    };
  },
  // Rear straight: the hip turns the whole torso behind the punch.
  cross: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    const guard = armOn(-s, -.55 * a, .10, .45 * a, -1.40);
    return {
      tell: mix(armOn(s, .10, .35 * a, .35 * a, -1.70), guard, torso(.10, .26 * s), legOn(s, -.10, .18), legOn(-s, .08, .12)),
      coil: mix(armOn(s, .30, .50 * a, .45 * a, -1.95), guard, torso(.16 * a, .42 * s), legOn(s, -.16, .26), legOn(-s, .10, .14)),
      strike: mix(armOn(s, -1.72 * a, -.10, -.10, -.02), armOn(-s, -.45, .10, .50, -1.55), torso(.30 * a, -.48 * s), legOn(s, -.42 * a, .40), legOn(-s, .20, .18)),
      settle: mix(armOn(s, -.90, .05, .20, -.50), guard, torso(.14, -.15 * s), legOn(s, -.20, .26), legOn(-s, .10, .12)),
      act: { lean: .28 * a, sink: -.04, yaw: -.45 * s, roll: .04 }
    };
  },
  // Hook: the elbow stays bent and the fist travels on a horizontal arc.
  hook: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    const guard = armOn(-s, -.50, .10, .50, -1.30);
    return {
      tell: mix(armOn(s, -.55 * a, 0, .55 * a, -1.20), guard, torso(.05, .18 * s), legOn(s, -.08, .14)),
      coil: mix(armOn(s, -.70 * a, -.35 * a, .85 * a, -1.50), guard, torso(.06, .38 * s), legOn(s, -.14, .20)),
      strike: mix(armOn(s, -1.25 * a, .55 * a, -.15, -1.15 * a), armOn(-s, -.45, .10, .45, -1.20), torso(.14, -.55 * s), legOn(s, -.34, .30), legOn(-s, .12, .10)),
      settle: mix(armOn(s, -.95 * a, .30 * a, .20, -.70), guard, torso(.08, -.20 * s), legOn(s, -.18, .24)),
      act: { lean: .12, sink: -.04, yaw: -.50 * s, roll: .05 }
    };
  },
  // Elbow: the fist comes back to the shoulder and the point of the elbow drives.
  elbow: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    const guard = armOn(-s, -.50, .10, .45, -1.30);
    return {
      tell: mix(armOn(s, -.80 * a, -.40 * a, .70 * a, -2.00), guard, torso(.06, .40 * s), legOn(s, -.12, .20)),
      coil: mix(armOn(s, -.95 * a, -.55 * a, .95 * a, -2.30), guard, torso(.08, .62 * s), legOn(s, -.20, .28), legOn(-s, .10, .12)),
      strike: mix(armOn(s, -1.15 * a, .80 * a, .15, -2.45), armOn(-s, -.40, .10, .40, -1.20), torso(.22 * a, -.70 * s), legOn(s, -.38, .34), legOn(-s, .16, .14)),
      settle: mix(armOn(s, -.90 * a, .30 * a, .30 * a, -1.60), armOn(-s, -.50, .10, .50, -1.30), torso(.10, -.25 * s), legOn(s, -.20, .24)),
      act: { lean: .24, sink: -.05, yaw: -.60 * s, roll: .08 }
    };
  },
  // Rising fist: sink, then drive up through the guard with the whole back.
  uppercut: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(armOn(s, -.45, .30 * a, .45 * a, -1.75), armOn(-s, -.50, .10, .45, -1.20), torso(.24, -.18 * s), legOn(s, -.30, .60), legOn(-s, .20, .30)),
      coil: mix(armOn(s, .30, .45 * a, .38 * a, -2.05), armOn(-s, -.45, .10, .45, -1.25), torso(.44, -.30 * s), legOn(s, -.50, .95), legOn(-s, .30, .45)),
      strike: mix(armOn(s, -2.60 * a, .10, .18, -.12), armOn(-s, -.60, .10, .55, -.50), torso(-.40 * a, .18 * s), legOn(s, -.20, .30), legOn(-s, .10, .12)),
      settle: mix(armOn(s, -2.20 * a, .10, .26, -.30), armOn(-s, -.50, .10, .45, -.60), torso(-.24 * a, .08 * s), legOn(s, -.14, .24)),
      act: { lean: -.22 * a, sink: -.12, yaw: .14 * s, roll: 0 }
    };
  },
  // Both fists overhead, hammered down across the body.
  hammer: (p = {}) => {
    const a = p.amp == null ? 1 : p.amp, tw = p.twist == null ? 1 : p.twist;
    return {
      tell: mix({ armL: [-2.30 * a, 0, -.50], armR: [-2.30 * a, 0, .50], foreL: [-.50, 0, 0], foreR: [-.50, 0, 0] }, torso(-.16, .22 * tw), legOn(1, -.24, .35), legOn(-1, .18, .24)),
      coil: mix({ armL: [-2.95 * a, .20, -.35], armR: [-2.95 * a, -.20, .35], foreL: [-.30, 0, 0], foreR: [-.30, 0, 0] }, torso(-.30, .45 * tw), legOn(1, -.40, .55), legOn(-1, .28, .36)),
      strike: mix({ armL: [-1.15 * a, -.30, -.30], armR: [-1.15 * a, .30, .30], foreL: [-.20, 0, 0], foreR: [-.20, 0, 0] }, torso(.50 * a, -.35 * tw), legOn(1, -.60, .70), legOn(-1, .40, .40)),
      settle: mix({ armL: [-.95 * a, -.15, -.30], armR: [-.95 * a, .15, .30], foreL: [-.45, 0, 0], foreR: [-.45, 0, 0] }, torso(.32 * a, -.16 * tw), legOn(1, -.42, .52), legOn(-1, .28, .30)),
      act: { lean: .38 * a, sink: -.06, yaw: .20 * tw, roll: .08 }
    };
  },
  // Both palms thrust out, the recoil rolling back through the chest.
  doublePalm: (p = {}) => {
    const a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix({ armL: [-1.15, .25 * a, -.25], armR: [-1.15, -.25 * a, .25], foreL: [-1.45, 0, 0], foreR: [-1.45, 0, 0] }, torso(-.12, 0), legOn(1, -.26, .38), legOn(-1, .20, .26)),
      coil: mix({ armL: [-1.35, .42 * a, -.12], armR: [-1.35, -.42 * a, .12], foreL: [-1.80, 0, 0], foreR: [-1.80, 0, 0] }, torso(-.30, 0), legOn(1, -.44, .60), legOn(-1, .32, .40)),
      strike: mix({ armL: [-1.62, .12, -.08], armR: [-1.62, -.12, .08], foreL: [-.04, 0, 0], foreR: [-.04, 0, 0] }, torso(.30 * a, 0), legOn(1, -.58, .50), legOn(-1, .42, .32)),
      settle: mix({ armL: [-1.42, .18, -.14], armR: [-1.42, -.18, .14], foreL: [-.24, 0, 0], foreR: [-.24, 0, 0] }, torso(.16, 0), legOn(1, -.40, .40), legOn(-1, .28, .26)),
      act: { lean: -.14 * a, sink: -.04, yaw: 0, roll: 0 }
    };
  },
  // Clothesline: the lead arm swings across at shoulder height on a body turn.
  lariat: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(armOn(s, -.40, -.30 * s, 1.10 * a, -.90), armOn(-s, -.55, .10, .45, -1.30), torso(.06, .50 * s), legOn(s, -.14, .22)),
      coil: mix(armOn(s, -.30, -.50 * s, 1.45 * a, -.70), armOn(-s, -.55, .10, .45, -1.30), torso(.08, .80 * s), legOn(s, -.24, .32), legOn(-s, .14, .16)),
      strike: mix(armOn(s, -.95, .60 * s, -.35, -.35), armOn(-s, -.35, .10, .30, -1.10), torso(.18, -.85 * s), legOn(s, -.42, .36), legOn(-s, .22, .20)),
      settle: mix(armOn(s, -.75, .35 * s, .10, -.60), armOn(-s, -.45, .10, .40, -1.20), torso(.10, -.40 * s), legOn(s, -.24, .26)),
      act: { lean: .14, sink: -.05, yaw: -.80 * s, roll: .10 }
    };
  },
  // Coil across the chest, then whip the back of the fist out.
  backfist: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(armOn(s, -1.05, -.55 * a, .50 * a, -1.45), armOn(-s, -.50, .10, .45, -1.30), torso(.05, .45 * s), legOn(s, -.14, .20)),
      coil: mix(armOn(s, -1.15, -.85 * a, .60 * a, -1.75), armOn(-s, -.55, .10, .45, -1.30), torso(.06, .75 * s), legOn(s, -.24, .30)),
      strike: mix(armOn(s, -1.45, .55 * a, .02, -.20), armOn(-s, -.45, .10, .45, -1.20), torso(.14, -.60 * s), legOn(s, -.38, .34), legOn(-s, .20, .18)),
      settle: mix(armOn(s, -1.15, .25 * a, .10, -.50), armOn(-s, -.50, .10, .45, -1.25), torso(.08, -.25 * s), legOn(s, -.20, .26)),
      act: { lean: .10, sink: -.03, yaw: -.60 * s, roll: 0 }
    };
  },
  // Shoulder charge: the torso turns and the lead pauldron goes first.
  shoulderBash: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(torso(.10, .28 * s), armOn(s, -.50, .45 * a, .22, -1.55), armOn(-s, -.40, 0, .50, -.80), legOn(s, -.20, .32), legOn(-s, .16, .20)),
      coil: mix(torso(.30, .46 * s), armOn(s, -.30, .68 * a, .15, -1.95), armOn(-s, -.32, 0, .55, -.90), legOn(s, -.46, .70), legOn(-s, .34, .34)),
      strike: mix(torso(.50 * a, .10 * s), armOn(s, .20, .30 * a, -.10, -.60), armOn(-s, -.55, 0, .50, -.55), legOn(s, -.85, .95), legOn(-s, .52, .40)),
      settle: mix(torso(.38 * a, .14 * s), armOn(s, -.10, .20, -.05, -.80), armOn(-s, -.45, 0, .40, -.60), legOn(s, -.62, .80), legOn(-s, .38, .34)),
      act: { lean: .45 * a, sink: -.06, yaw: .35 * s, roll: .06 }
    };
  },
  // Head-first lunge with the arms flung back out of the way.
  headbutt: (p = {}) => {
    const a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(torso(.30, 0), { head: [.30 * a, 0, 0], armL: [.40, 0, -.35], armR: [.40, 0, .35], foreL: [-.40, 0, 0], foreR: [-.40, 0, 0] }, legOn(1, -.25, .40), legOn(-1, .20, .26)),
      coil: mix(torso(-.20, 0), { head: [-.20, 0, 0], armL: [.80, 0, -.50], armR: [.80, 0, .50], foreL: [-.30, 0, 0], foreR: [-.30, 0, 0] }, legOn(1, -.45, .60), legOn(-1, .34, .35)),
      strike: mix(torso(.85 * a, 0), { head: [.65 * a, 0, 0], armL: [.95, 0, -.55], armR: [.95, 0, .55], foreL: [-.12, 0, 0], foreR: [-.12, 0, 0] }, legOn(1, -.75, .85), legOn(-1, .46, .40)),
      settle: mix(torso(.62 * a, 0), { head: [.50 * a, 0, 0], armL: [.70, 0, -.45], armR: [.70, 0, .45], foreL: [-.30, 0, 0], foreR: [-.30, 0, 0] }, legOn(1, -.58, .70), legOn(-1, .36, .35)),
      act: { lean: .52 * a, sink: -.05, yaw: 0, roll: 0 }
    };
  },
  // Knee drive while both hands pull the rival's guard down.
  knee: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(legOn(s, -.85 * a, 1.30 * a), legOn(-s, -.06, .12), torso(.14, 0), armOn(s, -.75, 0, .50, -1.20), armOn(-s, -.75, 0, .50, -1.20)),
      coil: mix(legOn(s, -1.25 * a, 1.70 * a), legOn(-s, -.10, .15), torso(.30 * a, 0), armOn(s, -.55, 0, .40, -1.40), armOn(-s, -.55, 0, .40, -1.40)),
      strike: mix(legOn(s, -1.70 * a, 1.95 * a), legOn(-s, -.14, .18), torso(.48 * a, 0), armOn(s, .35, 0, .30, -.90), armOn(-s, .35, 0, .30, -.90)),
      settle: mix(legOn(s, -1.05 * a, 1.50 * a), legOn(-s, -.10, .14), torso(.30 * a, 0), armOn(s, .10, 0, .40, -1.00), armOn(-s, .10, 0, .40, -1.00)),
      act: { lean: .32 * a, sink: -.08, yaw: 0, roll: 0 }
    };
  },
  // Front kick: chamber the knee, then snap the heel through.
  frontKick: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(legOn(s, -.45 * a, .95 * a), legOn(-s, -.08, .16), torso(-.06, 0), armOn(s, -.35, 0, .55, -1.30), armOn(-s, -.35, 0, .55, -1.30)),
      coil: mix(legOn(s, -1.10 * a, 1.75 * a), legOn(-s, -.12, .20), torso(-.14, 0), armOn(s, -.20, 0, .75, -1.10), armOn(-s, -.30, 0, .60, -1.15)),
      strike: mix(legOn(s, -1.50 * a, .12), legOn(-s, -.16, .24), torso(-.32 * a, 0), armOn(s, -.25, 0, .95, -.70), armOn(-s, -.35, 0, .70, -.90)),
      settle: mix(legOn(s, -.50 * a, .50 * a), legOn(-s, -.10, .16), torso(-.10, 0), armOn(s, -.30, 0, .60, -1.10), armOn(-s, -.30, 0, .55, -1.20)),
      act: { lean: -.30 * a, sink: -.03, yaw: 0, roll: .05 }
    };
  },
  // Side kick: the body leans away and the leg travels out on the flat.
  sideKick: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(legOn(s, -.50 * a, .80 * a, .35 * a), legOn(-s, -.10, .20), torso(.08, -.20 * s), armOn(s, -.20, 0, .80, -1.20), armOn(-s, -.40, 0, .50, -1.20)),
      coil: mix(legOn(s, -1.00 * a, 1.60 * a, .60 * a), legOn(-s, -.16, .26), torso(.14, -.35 * s), armOn(s, -.10, 0, 1.00, -1.00), armOn(-s, -.45, 0, .45, -1.20)),
      strike: mix(legOn(s, -1.25 * a, .10, 1.15 * a), legOn(-s, -.20, .30), torso(.10, -.60 * s), armOn(s, -.10, 0, 1.35 * a, -.80), armOn(-s, -.50, 0, .40, -1.10)),
      settle: mix(legOn(s, -.60 * a, .55 * a, .35), legOn(-s, -.14, .22), torso(.06, -.25 * s), armOn(s, -.20, 0, .70, -1.00), armOn(-s, -.40, 0, .45, -1.15)),
      act: { lean: .10, sink: -.06, yaw: .50 * s, roll: .20 * s }
    };
  },
  // Roundhouse: pivot on the standing foot, the lead leg swings through.
  roundhouse: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(legOn(s, -.50 * a, .70 * a, .20 * a), legOn(-s, -.06, .10), torso(-.10, .35 * s), armOn(s, -.40, 0, .70, -.60), armOn(-s, -.35, 0, .55, -1.00)),
      coil: mix(legOn(s, -.95 * a, 1.15 * a, .45 * a), legOn(-s, -.10, .14), torso(-.20, .70 * s), armOn(s, -.20, 0, .90, -.45), armOn(-s, -.20, 0, .75, -.80)),
      strike: mix(legOn(s, -1.35 * a, .25, -1.00 * a), legOn(-s, -.14, .20), torso(.10, -.55 * s), armOn(s, -.80, 0, .75, -.50), armOn(-s, -.90, 0, .85, -.50)),
      settle: mix(legOn(s, -.70 * a, .50 * a, -.25), legOn(-s, -.10, .16), torso(.05, -.20 * s), armOn(s, -.50, 0, .60, -.60), armOn(-s, -.50, 0, .60, -.60)),
      act: { lean: .10, sink: -.04, yaw: -.50 * s, roll: .08 }
    };
  },
  // Axe kick: the leg goes straight up over the head, then chops down.
  axeKick: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(legOn(s, -.70 * a, 1.00 * a), legOn(-s, -.06, .12), torso(.10, .10 * s), armOn(s, -.90, 0, .60, -.80), armOn(-s, -.80, 0, .60, -.90)),
      coil: mix(legOn(s, -2.25 * a, .35), legOn(-s, -.10, .16), torso(-.20, .18 * s), armOn(s, -1.50, 0, .70, -.50), armOn(-s, -1.30, 0, .70, -.60)),
      strike: mix(legOn(s, -.20, .10), legOn(-s, -.24, .34), torso(.55 * a, -.10 * s), armOn(s, -.60, 0, .50, -.90), armOn(-s, -.50, 0, .50, -1.00)),
      settle: mix(legOn(s, -.35, .45), legOn(-s, -.16, .24), torso(.30 * a, 0), armOn(s, -.50, 0, .50, -1.00), armOn(-s, -.45, 0, .50, -1.05)),
      act: { lean: .40 * a, sink: -.10, yaw: 0, roll: 0 }
    };
  },
  // Low sweep: sink onto the back leg, then whip the lead leg through the floor.
  sweep: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(legOn(s, -1.10 * a, .90 * a), legOn(-s, -.60, 1.10), torso(.35, 0), armOn(s, -.90, 0, .80, -.50), armOn(-s, -.60, 0, .90, -.50)),
      coil: mix(legOn(s, -1.50 * a, .60 * a), legOn(-s, -.80, 1.40), torso(.50, .20 * s), armOn(s, -1.10, 0, 1.00, -.30), armOn(-s, -.80, 0, 1.10, -.30)),
      // The sweep leg rolls out on the hip instead of twisting through it: a
      // roll past ~.6 rad tears the hip skin away from the sash on the heavy
      // champions, so the reach comes from the thigh and the torso turn.
      strike: mix(legOn(s, -.78 * a, .16, -.58 * a), legOn(-s, -1.00, 1.50), torso(.60, -.70 * s), armOn(s, -1.30, 0, 1.30, -.20), armOn(-s, -1.00, 0, 1.35, -.20)),
      settle: mix(legOn(s, -.60, .30, -.30), legOn(-s, -.90, 1.30), torso(.48, -.30 * s), armOn(s, -1.00, 0, 1.00, -.35), armOn(-s, -.80, 0, 1.05, -.35)),
      act: { lean: .30 * a, sink: -.14, yaw: -.35 * s, roll: 0 }
    };
  },
  // Spinning kick: a full turn with the leg out, arms trailing the rotation.
  spinKick: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(legOn(s, -.40, .60), legOn(-s, -.10, .16), torso(0, .50 * s), armOn(s, -.30, 0, 1.20, -.40), armOn(-s, -.30, 0, 1.20, -.40)),
      coil: mix(legOn(s, -.70 * a, 1.20 * a, .30), legOn(-s, -.14, .20), torso(-.10, 1.50 * s), armOn(s, -.20, 0, 1.50, -.30), armOn(-s, -.20, 0, 1.50, -.30)),
      strike: mix(legOn(s, -1.45 * a, .20, -.60 * a), legOn(-s, -.16, .22), torso(.10, -.90 * s), armOn(s, -.40, 0, 1.40, -.40), armOn(-s, -.40, 0, 1.40, -.40)),
      settle: mix(legOn(s, -.60 * a, .50 * a), legOn(-s, -.12, .18), torso(.05, -.30 * s), armOn(s, -.30, 0, 1.00, -.50), armOn(-s, -.30, 0, 1.00, -.50)),
      act: { lean: .08, sink: -.05, yaw: -1.10 * s, roll: .12 }
    };
  },
  // Ground pound: drop to a knee and drive one fist into the terrace.
  groundPound: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(armOn(s, -.50, 0, .45, -1.50), armOn(-s, -.45, 0, .50, -.70), torso(.16, 0), legOn(s, -.30 * a, .85 * a), legOn(-s, -.40 * a, 1.05 * a)),
      coil: mix(armOn(s, -2.40 * a, .20, .30, -.60), armOn(-s, -.50, 0, .60, -.80), torso(-.30, 0), legOn(s, -.42, 1.00), legOn(-s, -.52, 1.30)),
      strike: mix(armOn(s, -.34 * a, .12, -.02, -.10), armOn(-s, -.16, 0, -.30, -.30), torso(.75 * a, 0), legOn(s, -.50, 1.10), legOn(-s, -.62, 1.45)),
      settle: mix(armOn(s, -.18 * a, .10, .02, -.28), armOn(-s, -.10, 0, -.32, -.42), torso(.58 * a, 0), legOn(s, -.42, .95), legOn(-s, -.55, 1.30)),
      act: { lean: .50 * a, sink: -.15, yaw: 0, roll: 0 }
    };
  },
  // Grapple: reach, clamp both hands on the rival and throw him over the hip.
  grabThrow: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(armOn(s, -1.30, -.15, .10, -.40), armOn(-s, -1.25, .15, -.10, -.40), torso(.18, 0), legOn(s, -.30, .45), legOn(-s, .22, .30)),
      coil: mix(armOn(s, -1.55, -.35, .15, -.25), armOn(-s, -1.50, .35, -.15, -.25), torso(.40 * a, .25 * s), legOn(s, -.55, .70), legOn(-s, .36, .45)),
      strike: mix(armOn(s, -2.50 * a, .45, .50, -.35), armOn(-s, -2.40 * a, -.45, -.50, -.35), torso(-.35 * a, -.50 * s), legOn(s, -.35, .50), legOn(-s, .24, .30)),
      settle: mix(armOn(s, -1.80 * a, .30, .30, -.50), armOn(-s, -1.70 * a, -.30, -.30, -.50), torso(-.15, -.25 * s), legOn(s, -.24, .35)),
      act: { lean: -.30 * a, sink: -.03, yaw: .45 * s, roll: 0 }
    };
  },
  // Cast: one arm braces, the other levels a gauntlet and fires.
  castBeam: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp, hi = p.high || 0;
    return {
      tell: mix(armOn(s, -.85 - hi * .50, .30, .30, -1.50), armOn(-s, -.60, -.30, -.10, -1.40), torso(-.08, .35 * s), legOn(s, -.26, .36), legOn(-s, .20, .24)),
      coil: mix(armOn(s, -.65 - hi * .60, .50, .42, -1.90), armOn(-s, -.50, -.40, -.08, -1.60), torso(-.20, .55 * s), legOn(s, -.42, .58), legOn(-s, .30, .36)),
      strike: mix(armOn(s, -1.65 - hi * .35, .10, .02, -.02), armOn(-s, -.55, -.30, -.06, -1.50), torso(.16 * a, -.25 * s), legOn(s, -.55, .50), legOn(-s, .36, .30)),
      settle: mix(armOn(s, -1.42 - hi * .20, .12, .10, -.20), armOn(-s, -.50, -.25, -.08, -1.45), torso(.06, -.10 * s), legOn(s, -.38, .40), legOn(-s, .24, .24)),
      act: { lean: .10 * a, sink: -.03, yaw: .20 * s, roll: 0 }
    };
  },
  // Summon: arms thrown wide and up, chest open, head back, something called down.
  summon: (p = {}) => {
    const a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix({ armL: [-1.10 * a, 0, -1.00 * a], armR: [-1.10 * a, 0, 1.00 * a], foreL: [-.60, 0, 0], foreR: [-.60, 0, 0] }, torso(-.12, 0), legOn(1, -.16, .20), legOn(-1, .14, .18)),
      coil: mix({ armL: [-1.50 * a, 0, -1.55 * a], armR: [-1.50 * a, 0, 1.55 * a], foreL: [-.35, 0, 0], foreR: [-.35, 0, 0] }, torso(-.28 * a, 0), legOn(1, -.26, .32), legOn(-1, .20, .26)),
      strike: mix({ armL: [-2.35 * a, 0, -1.20 * a], armR: [-2.35 * a, 0, 1.20 * a], foreL: [-.10, 0, 0], foreR: [-.10, 0, 0] }, torso(-.40 * a, 0), legOn(1, -.34, .40), legOn(-1, .24, .30)),
      settle: mix({ armL: [-2.10 * a, 0, -1.05 * a], armR: [-2.10 * a, 0, 1.05 * a], foreL: [-.20, 0, 0], foreR: [-.20, 0, 0] }, torso(-.30 * a, 0), legOn(1, -.28, .34), legOn(-1, .20, .26)),
      act: { lean: -.16 * a, sink: 0, yaw: 0, roll: 0 }
    };
  },
  // Guard: crossed forearms, sunk behind them, taking the hit on the vambraces.
  guardBrace: (p = {}) => {
    const a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix({ armL: [-1.15, 0, -.30], armR: [-1.15, 0, .30], foreL: [-1.50, 0, 0], foreR: [-1.50, 0, 0] }, torso(.14, 0), legOn(1, -.22, .42), legOn(-1, .16, .30)),
      coil: mix({ armL: [-1.40, -.30, -.10], armR: [-1.40, .30, .10], foreL: [-1.80, 0, 0], foreR: [-1.80, 0, 0] }, torso(.30 * a, 0), legOn(1, -.42, .72), legOn(-1, .30, .50)),
      strike: mix({ armL: [-1.58, -.36, -.06], armR: [-1.58, .36, .06], foreL: [-1.95, 0, 0], foreR: [-1.95, 0, 0] }, torso(.40 * a, 0), legOn(1, -.52, .86), legOn(-1, .34, .62)),
      settle: mix({ armL: [-1.50, -.30, -.08], armR: [-1.50, .30, .08], foreL: [-1.90, 0, 0], foreR: [-1.90, 0, 0] }, torso(.34 * a, 0), legOn(1, -.46, .78), legOn(-1, .30, .56)),
      act: { lean: .22 * a, sink: -.12, yaw: 0, roll: 0 }
    };
  },
  // Roar: sink, then throw the chest open and the arms wide, head back.
  roar: (p = {}) => {
    const a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix({ armL: [-.60, 0, -.70], armR: [-.60, 0, .70], foreL: [-.90, 0, 0], foreR: [-.90, 0, 0] }, torso(.20, 0), legOn(1, -.20, .30), legOn(-1, .16, .24)),
      coil: mix({ armL: [-.20, 0, -1.35 * a], armR: [-.20, 0, 1.35 * a], foreL: [-1.20, 0, 0], foreR: [-1.20, 0, 0] }, torso(.40 * a, 0), legOn(1, -.34, .50), legOn(-1, .26, .40)),
      strike: mix({ armL: [-1.90 * a, 0, -1.50 * a], armR: [-1.90 * a, 0, 1.50 * a], foreL: [-.25, 0, 0], foreR: [-.25, 0, 0] }, torso(-.42 * a, 0), legOn(1, -.28, .40), legOn(-1, .20, .30)),
      settle: mix({ armL: [-1.65 * a, 0, -1.25 * a], armR: [-1.65 * a, 0, 1.25 * a], foreL: [-.40, 0, 0], foreR: [-.40, 0, 0] }, torso(-.30 * a, 0), legOn(1, -.24, .34), legOn(-1, .18, .26)),
      act: { lean: -.34 * a, sink: 0, yaw: 0, roll: 0 }
    };
  },
  // Stomp: knee up, then stamped into the terrace with both arms dropped.
  stompShock: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(legOn(s, -.95 * a, 1.45 * a), legOn(-s, -.05, .10), torso(-.10, 0), armOn(s, -.40, 0, .80, -.60), armOn(-s, -.40, 0, .80, -.60)),
      coil: mix(legOn(s, -1.45 * a, 1.90 * a), legOn(-s, -.08, .14), torso(-.24, 0), armOn(s, -.15, 0, 1.15, -.45), armOn(-s, -.15, 0, 1.15, -.45)),
      strike: mix(legOn(s, .10, .18), legOn(-s, -.40, .70), torso(.42 * a, 0), armOn(s, -.60, 0, .70, -.70), armOn(-s, -.60, 0, .70, -.70)),
      settle: mix(legOn(s, -.05, .24), legOn(-s, -.30, .55), torso(.30 * a, 0), armOn(s, -.45, 0, .60, -.60), armOn(-s, -.45, 0, .60, -.60)),
      act: { lean: .16, sink: -.12, yaw: 0, roll: 0 }
    };
  },
  // Backflip kick: the spine arches and both knees come over the head.
  flipKick: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(torso(-.30, 0), legOn(s, -.90 * a, 1.20), legOn(-s, -.80, 1.10), armOn(s, .50, 0, .50, -.60), armOn(-s, .50, 0, .50, -.60)),
      coil: mix(torso(-.90 * a, 0), legOn(s, -2.10 * a, 1.90), legOn(-s, -2.00, 1.80), armOn(s, 1.60, 0, .40, -.20), armOn(-s, 1.60, 0, .40, -.20)),
      strike: mix(torso(-1.40 * a, 0), legOn(s, -2.40 * a, .30), legOn(-s, -1.60, 1.60), armOn(s, 1.90, 0, .40, -.15), armOn(-s, 1.90, 0, .40, -.15)),
      settle: mix(torso(-.60, 0), legOn(s, -1.00, .80), legOn(-s, -.90, 1.00), armOn(s, .80, 0, .50, -.40), armOn(-s, .80, 0, .50, -.40)),
      air: { lift: .92, pitch: -.62 },
      act: { lean: -.30 * a, sink: 0, yaw: 0, roll: 0 }
    };
  },
  // Airborne dive: fist first, knees tucked, straight down at the rival.
  divePunch: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(torso(.30, 0), armOn(s, -1.85 * a, .10, .20, -.60), armOn(-s, -.50, 0, 1.00, -.60), legOn(s, .50, 1.20), legOn(-s, .40, 1.00)),
      coil: mix(torso(.55, 0), armOn(s, -2.05 * a, .10, .12, -.50), armOn(-s, -.30, 0, 1.30, -.40), legOn(s, .80, 1.60), legOn(-s, .70, 1.40)),
      strike: mix(torso(.80 * a, 0), armOn(s, -1.62 * a, .06, .08, -.18), armOn(-s, -.10, 0, 1.50, -.20), legOn(s, 1.00, 1.80), legOn(-s, .90, 1.60)),
      settle: mix(torso(.55, 0), armOn(s, -1.50 * a, .10, .15, -.30), armOn(-s, -.30, 0, 1.20, -.40), legOn(s, .70, 1.40), legOn(-s, .60, 1.25)),
      air: { lift: .85, pitch: .78 },
      act: { lean: .55 * a, sink: -.04, yaw: 0, roll: 0 }
    };
  },
  // Dash cut: coil behind the shoulder, then drive through with the blade arm.
  dashSlash: (p = {}) => {
    const s = p.side || 1, a = p.amp == null ? 1 : p.amp;
    return {
      tell: mix(armOn(s, .45, -.35, .55, -1.55), armOn(-s, -.35, .20, -.35, -1.10), torso(-.05, .48 * s), legOn(s, -.20, .30), legOn(-s, .14, .20)),
      coil: mix(armOn(s, .70, -.60, .70, -1.70), armOn(-s, -.35, .20, -.35, -1.10), torso(-.12, .70 * s), legOn(s, -.42, .60), legOn(-s, .28, .35)),
      strike: mix(armOn(s, -1.45 * a, .55, -.35, -.30), armOn(-s, -.90, -.30, -.90, -.40), torso(.18, -.65 * s), legOn(s, -.85 * a, .90), legOn(-s, .55, .40)),
      settle: mix(armOn(s, -1.10 * a, .30, -.10, -.60), armOn(-s, -.60, -.15, -.50, -.70), torso(.08, -.30 * s), legOn(s, -.55, .70), legOn(-s, .35, .35)),
      act: { lean: .38 * a, sink: -.05, yaw: -.55 * s, roll: .08 }
    };
  }
};

// The beat grid is the clash's own: tell, hold, release on the same frame the
// powers meet, then the follow-through held through the struggle.
const SIG_KEYS = (b) => [pk(0, {}), pk(.22, b.tell), pk(.46, b.coil), pk(.70, b.coil), pk(.88, b.strike), pk(1, b.settle)];
const SIGNATURES = {};
const SIG_FOR_POWER = {};
function bindSignatures(charId, list) {
  SIGNATURES[charId] = {};
  SIG_FOR_POWER[charId] = {};
  list.forEach(([key, gesture, opts]) => {
    const beat = G[gesture](opts);
    SIGNATURES[charId][key] = {
      dur: POWER_SPAN, keys: SIG_KEYS(beat), act: beat.act, air: beat.air || false,
      name: opts.name, gesture, power: opts.power
    };
    const bucket = SIG_FOR_POWER[charId][opts.power] || (SIG_FOR_POWER[charId][opts.power] = []);
    bucket.push(key);
  });
}
// Three specials per power, picked by the round, so firing the same power twice
// never plays the same technique twice.
function pickSignature(charId, powerId, round) {
  const bucket = SIG_FOR_POWER[charId] && SIG_FOR_POWER[charId][powerId];
  if (!bucket || !bucket.length) return null;
  const i = Math.abs((Number(round) || 1) - 1) % bucket.length;
  return bucket[i];
}
function signatureInfo(charId, powerId, round) {
  const id = pickSignature(charId, powerId, round);
  const move = id && SIGNATURES[charId] && SIGNATURES[charId][id];
  return move ? { id, name: move.name, gesture: move.gesture } : null;
}

// GIANT — the ogre works the ground: hammers, pounds, stomps, lariats, grips.
bindSignatures('giant', [
  ['quake-hammer', 'hammer',     { power: 'earth',   name: 'QUAKE HAMMER', side: 1, amp: 1.25, twist: 1.1 }],
  ['seismic-palm', 'groundPound', { power: 'earth',   name: 'SEISMIC PALM', side: 1, amp: 1.20 }],
  ['titan-stomp',  'stompShock',  { power: 'earth',   name: 'TITAN STOMP', side: 1, amp: 1.25 }],
  ['magma-lariat', 'lariat',      { power: 'fire',    name: 'MAGMA LARIAT', side: 1, amp: 1.20 }],
  ['cinder-grip',  'grabThrow',   { power: 'fire',    name: 'CINDER GRIP', side: -1, amp: 1.15 }],
  ['pyre-knee',    'knee',        { power: 'fire',    name: 'PYRE KNEE', side: 1, amp: 1.20 }],
  ['thunder-clap', 'doublePalm',  { power: 'thunder', name: 'THUNDER CLAP', side: 1, amp: 1.20 }],
  ['storm-breaker', 'shoulderBash', { power: 'thunder', name: 'STORM BREAKER', side: 1, amp: 1.25 }],
  ['skull-quake',  'headbutt',    { power: 'thunder', name: 'SKULL QUAKE', side: 1, amp: 1.20 }],
  ['plague-elbow', 'elbow',       { power: 'venom',   name: 'PLAGUE ELBOW', side: 1, amp: 1.20 }],
  ['brute-sweep',  'sweep',       { power: 'venom',   name: 'BRUTE SWEEP', side: 1, amp: 1.20 }],
  ['heel-quake',   'axeKick',     { power: 'venom',   name: 'HEEL QUAKE', side: 1, amp: 1.20 }]
]);

// WIZARD — a channeler: lances, novas, wards, spirals; no champion shares his
// cast or his levelled palm.
bindSignatures('wizard', [
  ['arc-lance',     'castBeam',   { power: 'plasma', name: 'ARC LANCE', side: 1, amp: .95 }],
  ['plasma-spiral', 'spinKick',   { power: 'plasma', name: 'PLASMA SPIRAL', side: -1, amp: .85 }],
  ['channel-surge', 'summon',     { power: 'plasma', name: 'CHANNEL SURGE', amp: .90 }],
  ['frost-nova',    'doublePalm', { power: 'frost',  name: 'FROST NOVA', amp: .90 }],
  ['rime-wall',     'guardBrace', { power: 'frost',  name: 'RIME WALL', amp: .95 }],
  ['glacier-spike', 'uppercut',   { power: 'frost',  name: 'GLACIER SPIKE', side: 1, amp: .85 }],
  ['sun-lance',     'castBeam',   { power: 'solar',  name: 'SUN LANCE', side: 1, amp: .90, high: 1 }],
  ['solar-flare',   'divePunch',  { power: 'solar',  name: 'SOLAR FLARE', side: 1, amp: .80 }],
  ['daybreak-cut',  'dashSlash',  { power: 'solar',  name: 'DAYBREAK CUT', side: -1, amp: .85 }],
  ['hex-bind',      'cross',      { power: 'venom',  name: 'HEX BIND', side: 1, amp: .80 }],
  ['curse-sweep',   'sweep',      { power: 'venom',  name: 'CURSE SWEEP', side: -1, amp: .85 }],
  ['venom-dart',    'jab',        { power: 'venom',  name: 'VENOM DART', side: 1, amp: .80 }]
]);

// WARRIOR — a blade line: everything is an edge travelling through the guard.
bindSignatures('warrior', [
  ['frost-edge',    'hammer',      { power: 'frost',   name: 'FROST EDGE', side: 1, amp: 1.0, twist: .9 }],
  ['rime-guard',    'guardBrace',  { power: 'frost',   name: 'RIME GUARD', amp: 1.0 }],
  ['ice-pick',      'axeKick',     { power: 'frost',   name: 'ICE PICK', side: 1, amp: 1.0 }],
  ['wind-cut',      'backfist',    { power: 'wind',    name: 'WIND CUT', side: 1, amp: 1.0 }],
  ['gale-ripper',   'lariat',      { power: 'wind',    name: 'GALE RIPPER', side: -1, amp: 1.0 }],
  ['cyclone-round', 'roundhouse',  { power: 'wind',    name: 'CYCLONE ROUND', side: 1, amp: 1.05 }],
  ['rising-blade',  'uppercut',    { power: 'phoenix', name: 'RISING BLADE', side: 1, amp: 1.0 }],
  ['ash-drive',     'knee',        { power: 'phoenix', name: 'ASH DRIVE', side: 1, amp: 1.0 }],
  ['ember-stamp',   'stompShock',  { power: 'phoenix', name: 'EMBER STAMP', side: 1, amp: 1.05 }],
  ['viper-thrust',  'jab',         { power: 'venom',   name: 'VIPER THRUST', side: 1, amp: .95 }],
  ['serpent-bite',  'cross',       { power: 'venom',   name: 'SERPENT BITE', side: 1, amp: .95 }],
  ['plague-pauldron', 'shoulderBash', { power: 'venom', name: 'PLAGUE PAULDRON', side: 1, amp: 1.0 }]
]);

// SPIDER — an acrobat: everything leaves the floor or arrives from above it.
bindSignatures('captain', [
  ['static-jab',   'jab',        { power: 'thunder', name: 'STATIC JAB', side: 1, amp: 1.0 }],
  ['arc-flip',     'flipKick',   { power: 'thunder', name: 'ARC FLIP', side: 1, amp: 1.1 }],
  ['volt-upper',   'uppercut',   { power: 'thunder', name: 'VOLT UPPER', side: -1, amp: 1.0 }],
  ['shadow-dive',  'divePunch',  { power: 'shadow',  name: 'SHADOW DIVE', side: 1, amp: 1.05 }],
  ['night-zip',    'dashSlash',  { power: 'shadow',  name: 'NIGHT ZIP', side: 1, amp: 1.05 }],
  ['umbra-spin',   'spinKick',   { power: 'shadow',  name: 'UMBRA SPIN', side: 1, amp: 1.1 }],
  ['snap-sweep',   'sweep',      { power: 'water',   name: 'SNAP SWEEP', side: 1, amp: 1.05 }],
  ['tide-hook',    'hook',       { power: 'water',   name: 'TIDE HOOK', side: -1, amp: 1.0 }],
  ['riptide-kick', 'frontKick',  { power: 'water',   name: 'RIPTIDE KICK', side: 1, amp: 1.05 }],
  ['venom-knee',   'knee',       { power: 'venom',   name: 'VENOM KNEE', side: -1, amp: 1.0 }],
  ['sting-kick',   'sideKick',   { power: 'venom',   name: 'STING KICK', side: 1, amp: 1.0 }],
  ['web-reel',     'grabThrow',  { power: 'venom',   name: 'WEB REEL', side: 1, amp: 1.0 }]
]);

// SUPERHERO — an athlete: chest open, both feet off the floor, everything driven
// from the hips.
bindSignatures('spartan', [
  ['gale-blast',     'doublePalm',    { power: 'wind',  name: 'GALE BLAST', amp: 1.1 }],
  ['cyclone-kick',   'spinKick',      { power: 'wind',  name: 'CYCLONE KICK', side: 1, amp: 1.15 }],
  ['sky-flip',       'flipKick',      { power: 'wind',  name: 'SKY FLIP', side: -1, amp: 1.15 }],
  ['atlas-hammer',   'hammer',        { power: 'earth', name: 'ATLAS HAMMER', side: 1, amp: 1.15, twist: 1.0 }],
  ['bedrock-upper',  'uppercut',      { power: 'earth', name: 'BEDROCK UPPER', side: 1, amp: 1.15 }],
  ['mountain-charge', 'shoulderBash', { power: 'earth', name: 'MOUNTAIN CHARGE', side: 1, amp: 1.2 }],
  ['tide-dive',      'divePunch',     { power: 'water', name: 'TIDE DIVE', side: 1, amp: 1.1 }],
  ['surge-kick',     'frontKick',     { power: 'water', name: 'SURGE KICK', side: 1, amp: 1.1 }],
  ['wave-breaker',   'lariat',        { power: 'water', name: 'WAVE BREAKER', side: 1, amp: 1.1 }],
  ['hero-knee',      'knee',          { power: 'venom', name: 'HERO KNEE', side: 1, amp: 1.1 }],
  ['last-stand',     'guardBrace',    { power: 'venom', name: 'LAST STAND', amp: 1.1 }],
  ['hero-roundhouse', 'roundhouse',   { power: 'venom', name: 'HERO ROUNDHOUSE', side: -1, amp: 1.15 }]
]);

// KRATOS — the whole body is the weapon: blade arcs, rage grips, roars.
bindSignatures('reaper', [
  ['chaos-arc',      'lariat',      { power: 'shadow',  name: 'BLADE OF CHAOS', side: -1, amp: 1.1 }],
  ['void-sever',     'dashSlash',   { power: 'shadow',  name: 'VOID SEVER', side: 1, amp: 1.1 }],
  ['night-reap',     'sweep',       { power: 'shadow',  name: 'NIGHT REAP', side: -1, amp: 1.1 }],
  ['spartan-fury',   'elbow',       { power: 'venom',   name: 'SPARTAN FURY', side: 1, amp: 1.05 }],
  ['rage-grip',      'grabThrow',   { power: 'venom',   name: 'RAGE GRIP', side: 1, amp: 1.05 }],
  ['wrath-knee',     'knee',        { power: 'venom',   name: 'WRATH KNEE', side: -1, amp: 1.05 }],
  ['olympus-upper',  'uppercut',    { power: 'fire',    name: 'OLYMPUS UPPER', side: 1, amp: 1.05 }],
  ['flame-backfist', 'backfist',    { power: 'fire',    name: 'FLAME BACKFIST', side: 1, amp: 1.05 }],
  ['pyre-hammer',    'hammer',      { power: 'fire',    name: 'PYRE HAMMER', side: 1, amp: 1.05, twist: 1.2 }],
  ['ash-roar',       'roar',        { power: 'phoenix', name: 'ASH ROAR', amp: 1.05 }],
  ['phoenix-axe',    'axeKick',     { power: 'phoenix', name: 'PHOENIX AXE', side: 1, amp: 1.05 }],
  ['god-charge',     'shoulderBash', { power: 'phoenix', name: 'GOD CHARGE', side: 1, amp: 1.05 }]
]);

bindPowers('zombie', [
  ['shadow', P.headbutt, { name: 'GRAVE BITE' }],
  ['earth', P.slam, { name: 'TOMB BREAKER' }],
  ['frost', P.summon, { name: 'DEATH CHILL' }],
  ['megapower', P.charge, { name: 'HORDE RUSH' }],
  ['venom', P.pound, { name: 'ROT CLAW' }],
]);
bindPowers('soldier', [
  ['thunder', P.point, { name: 'RAIL SHOT' }],
  ['fire', P.blast, { name: 'NAPALM BURST' }],
  ['plasma', P.spear, { name: 'PLASMA LANCE' }],
  ['megapower', P.roundhouse, { name: 'OVERDRIVE' }],
  ['venom', P.barrier, { name: 'TOXIN SHIELD' }],
]);

// ZOMBIE — claws, bites, grabs and stomps; nothing graceful, all weight.
bindSignatures('zombie', [
  ['grave-grab',    'grabThrow',    { power: 'shadow', name: 'GRAVE GRAB', side: 1, amp: 1.0 }],
  ['night-maul',    'hammer',       { power: 'shadow', name: 'NIGHT MAUL', side: -1, amp: 1.05 }],
  ['ghoul-butt',    'headbutt',     { power: 'shadow', name: 'GHOUL HEADBUTT', amp: 1.05 }],
  ['tomb-stomp',    'stompShock',   { power: 'earth',  name: 'TOMB STOMP', side: 1, amp: 1.1 }],
  ['crypt-pound',   'groundPound',  { power: 'earth',  name: 'CRYPT POUND', amp: 1.1 }],
  ['bone-bash',     'shoulderBash', { power: 'earth',  name: 'BONE BASH', side: 1, amp: 1.05 }],
  ['death-howl',    'roar',         { power: 'frost',  name: 'DEATH HOWL', amp: 1.1 }],
  ['cold-claw',     'hook',         { power: 'frost',  name: 'COLD CLAW', side: -1, amp: 1.05 }],
  ['frozen-swipe',  'lariat',       { power: 'frost',  name: 'FROZEN SWIPE', side: 1, amp: 1.05 }],
  ['rot-claw',      'backfist',     { power: 'venom',  name: 'ROT CLAW', side: 1, amp: 1.0 }],
  ['plague-knee',   'knee',         { power: 'venom',  name: 'PLAGUE KNEE', side: -1, amp: 1.0 }],
  ['infect-slam',   'doublePalm',   { power: 'venom',  name: 'INFECT SLAM', amp: 1.05 }]
]);

// SOLDIER — combat drills: tight strikes, a commando kick, and the cyber arm
// that channels his weapons tech.
bindSignatures('soldier', [
  ['rail-jab',      'jab',          { power: 'thunder', name: 'RAIL JAB', side: 1, amp: 1.0 }],
  ['shock-cross',   'cross',        { power: 'thunder', name: 'SHOCK CROSS', side: 1, amp: 1.05 }],
  ['emp-palm',      'castBeam',     { power: 'thunder', name: 'EMP BLAST', amp: 1.05 }],
  ['napalm-kick',   'sideKick',     { power: 'fire',    name: 'NAPALM KICK', side: 1, amp: 1.05 }],
  ['flare-upper',   'uppercut',     { power: 'fire',    name: 'FLARE UPPER', side: -1, amp: 1.05 }],
  ['blast-elbow',   'elbow',        { power: 'fire',    name: 'BLAST ELBOW', side: 1, amp: 1.0 }],
  ['plasma-lance',  'dashSlash',    { power: 'plasma',  name: 'PLASMA LANCE', side: 1, amp: 1.05 }],
  ['ion-kick',      'frontKick',    { power: 'plasma',  name: 'ION KICK', side: 1, amp: 1.05 }],
  ['cyber-hook',    'hook',         { power: 'plasma',  name: 'CYBER HOOK', side: 1, amp: 1.05 }],
  ['toxin-guard',   'guardBrace',   { power: 'venom',   name: 'TOXIN GUARD', amp: 1.0 }],
  ['commando-sweep','sweep',        { power: 'venom',   name: 'COMMANDO SWEEP', side: 1, amp: 1.05 }],
  ['breach-kick',   'roundhouse',   { power: 'venom',   name: 'BREACH KICK', side: -1, amp: 1.05 }]
]);

// Which bone choreography an animation pose maps to.
const POSE_MOVE = {
  charge: 'charge', thrust: 'attack', strike: 'attack', clash: 'clash',
  hurt: 'hurt', recoil: 'hurt', fall: 'fall', down: 'fall',
  getup: 'getup', crawl: 'crawl', jump: 'jump', run: 'run', celebrate: 'win',
  crouch: 'crouch', fly: 'fly'
};

// Poses where a real baked clip is already working the torso and legs: the rig
// only adds flavour there, otherwise the two combine into a folded-over crouch.
const CLIP_BLEND_POSES = new Set(['thrust', 'strike', 'clash', 'hurt', 'recoil', 'fall', 'jump', 'fly', 'down']);

const AXIS_VECTORS = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
const RIG_GAIN = { spineA: .62, spineB: .62, spineC: .66, head: .92, foreL: .82, foreR: .82, neck: .78, pelvis: .5 };

// ---------------------------------------------------------------------------
// REAPER — authored here, not downloaded.
// A layered plate duelist on a hand-built skeleton. Bone names follow the rig
// slot patterns, so the same acting system drives its blade, its knees, its
// torso and its knockdown as the scanned champions. Rigid armour plates are
// parented to bones (no skinning), which reads as articulated steel.
// ---------------------------------------------------------------------------
function buildReaper() {
  // Blackened crimson plate, gold trim and ember light: the fallen king.
  const iron = new THREE.MeshStandardMaterial({ color: 0x6d121b, metalness: .68, roughness: .34 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x24100f, metalness: .45, roughness: .62 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xe0bd68, metalness: .82, roughness: .24 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x5c0a0c, metalness: .02, roughness: .92, side: THREE.DoubleSide });
  const glow = new THREE.MeshStandardMaterial({ color: 0x2a0505, emissive: 0xff2a12, emissiveIntensity: 2.6, roughness: .5 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xd8dee8, metalness: 1, roughness: .16 });

  const root = new THREE.Group();
  root.name = 'reaper';
  const bone = (name, parent, x, y, z) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    parent.add(b);
    return b;
  };
  const part = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const boxGeo = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cylGeo = (rt, rb, h, seg = 12) => new THREE.CylinderGeometry(rt, rb, h, seg);
  const sphGeo = (r, seg = 16) => new THREE.SphereGeometry(r, seg, Math.round(seg * .6));

  // ---- Hips, belt and hanging plates ----
  const pelvis = bone('pelvis', root, 0, .96, 0);
  part(pelvis, boxGeo(.32, .16, .24), iron, 0, .01, 0);
  part(pelvis, boxGeo(.335, .06, .25), trim, 0, .10, 0);
  part(pelvis, boxGeo(.12, .28, .17), iron, -.17, -.14, .01, 0, .10, .14);
  part(pelvis, boxGeo(.12, .28, .17), iron, .17, -.14, .01, 0, -.10, -.14);
  part(pelvis, boxGeo(.17, .44, .02), cloth, 0, -.22, .13, .05, 0, 0);
  part(pelvis, boxGeo(.24, .50, .02), cloth, 0, -.26, -.14, -.06, 0, 0);

  // ---- Spine: waist chain, mid plate, chest ----
  const spine1 = bone('spine1', pelvis, 0, .10, 0);
  part(spine1, cylGeo(.125, .115, .15, 12), dark, 0, .05, 0);

  const spine2 = bone('spine2', spine1, 0, .14, 0);
  part(spine2, boxGeo(.29, .16, .22), iron, 0, .05, 0);

  const chest = bone('chest', spine2, 0, .16, 0);
  part(chest, boxGeo(.38, .27, .25), iron, 0, .09, 0);
  part(chest, boxGeo(.30, .05, .26), trim, 0, .21, 0);
  part(chest, boxGeo(.10, .19, .03), dark, 0, .10, .127);
  part(chest, sphGeo(.045), glow, 0, .11, .145);
  part(chest, new THREE.PlaneGeometry(.58, .98), cloth, 0, -.44, -.15, .16, 0, 0);

  // ---- Neck and helm ----
  const neck = bone('neck', chest, 0, .23, 0);
  part(neck, cylGeo(.058, .07, .10, 10), dark, 0, .03, 0);

  const head = bone('head', neck, 0, .10, 0);
  const helm = part(head, sphGeo(.115), iron, 0, .07, 0);
  helm.scale.set(1.05, 1.14, 1.05);
  part(head, boxGeo(.17, .13, .06), dark, 0, .05, .10);
  part(head, boxGeo(.155, .028, .02), glow, 0, .065, .132);
  part(head, boxGeo(.035, .17, .22), trim, 0, .20, -.01);
  part(head, cylGeo(0, .030, .18, 8), dark, -.10, .14, 0, 0, 0, -.55);
  part(head, cylGeo(0, .030, .18, 8), dark, .10, .14, 0, 0, 0, .55);
  // Crown horns sweeping back from the brow — reads as a demon king in silhouette.
  for (const side of [-1, 1]) {
    part(head, cylGeo(0, .040, .24, 8), trim, side * .105, .17, -.015, -.30, 0, -side * .30);
    part(head, cylGeo(0, .026, .20, 8), trim, side * .175, .30, -.11, -.70, 0, -side * .52);
  }

  // ---- Arms: pauldron, upper arm, vambrace, fist ----
  const buildArm = (side) => {
    const s = side > 0 ? 'R' : 'L';
    const up = bone('upperarm_' + s, chest, side * .235, .15, 0);
    const pauldron = part(up, sphGeo(.115), iron, 0, .015, 0);
    pauldron.scale.set(1.12, .82, 1.05);
    part(up, boxGeo(.19, .05, .19), trim, 0, -.055, 0);
    part(up, cylGeo(.055, .048, .28, 10), dark, 0, -.15, 0);
    const fore = bone('forearm_' + s, up, 0, -.30, 0);
    part(fore, cylGeo(.05, .042, .26, 10), iron, 0, -.14, 0);
    part(fore, boxGeo(.10, .20, .11), iron, 0, -.14, .012);
    const hand = bone('hand_' + s, fore, 0, -.28, 0);
    part(hand, boxGeo(.08, .11, .09), dark, 0, -.05, 0);
    return { up, fore, hand };
  };
  const armL = buildArm(-1);
  const armR = buildArm(1);

  // ---- Weapons: a long blade in the right fist, a short blade in the left ----
  const weapon = new THREE.Group();
  weapon.position.set(0, -.06, 0);
  weapon.rotation.x = -.16;
  armR.hand.add(weapon);
  part(weapon, cylGeo(.017, .017, .20, 8), dark, 0, 0, -.02, Math.PI / 2, 0, 0);
  part(weapon, sphGeo(.032), trim, 0, 0, -.13);
  part(weapon, boxGeo(.24, .035, .05), trim, 0, 0, .09);
  part(weapon, cylGeo(.004, .028, .92, 4), steel, 0, 0, .56, Math.PI / 2, 0, 0);
  part(weapon, boxGeo(.012, .008, .55), glow, 0, 0, .42);

  const offhand = new THREE.Group();
  offhand.position.set(0, -.05, 0);
  offhand.rotation.x = -.16;
  armL.hand.add(offhand);
  part(offhand, boxGeo(.17, .03, .045), trim, 0, 0, .06);
  part(offhand, cylGeo(.003, .018, .40, 4), steel, 0, 0, .25, Math.PI / 2, 0, 0);

  // ---- Legs: thigh plate, greave, armoured boot ----
  const buildLeg = (side) => {
    const s = side > 0 ? 'R' : 'L';
    const thigh = bone('thigh_' + s, pelvis, side * .115, -.06, 0);
    part(thigh, cylGeo(.078, .062, .40, 10), dark, 0, -.20, 0);
    part(thigh, boxGeo(.15, .26, .17), iron, 0, -.17, .015);
    const shin = bone('shin_' + s, thigh, 0, -.42, 0);
    part(shin, sphGeo(.072), iron, 0, 0, .012);
    part(shin, cylGeo(.062, .05, .38, 10), iron, 0, -.19, 0);
    part(shin, boxGeo(.115, .30, .14), iron, 0, -.20, .02);
    const foot = bone('foot_' + s, shin, 0, -.40, 0);
    part(foot, boxGeo(.13, .10, .27), dark, 0, -.05, .06);
    part(foot, boxGeo(.11, .04, .10), trim, 0, -.09, .15);
    return { thigh, shin, foot };
  };
  buildLeg(-1);
  buildLeg(1);

  return root;
}

// LUCIFER — the fallen king. Built on the same plate skeleton, then crowned with
// sweeping horns and a pair of bat wings so the silhouette reads as a demon lord
// from across the arena instead of another knight.
function buildDemon() {
  const root = buildReaper();
  const head = root.getObjectByName('head');
  const chest = root.getObjectByName('chest');
  const horn = new THREE.MeshStandardMaterial({ color: 0x1a0c10, metalness: .35, roughness: .5 });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x3d0a12, metalness: .18, roughness: .82, side: THREE.DoubleSide
  });
  const ember = new THREE.MeshStandardMaterial({ color: 0x2a0505, emissive: 0xff5a1f, emissiveIntensity: 2.2, roughness: .45 });

  if (head) {
    const hornGeo = new THREE.CylinderGeometry(0, .055, .40, 8);
    for (const side of [-1, 1]) {
      const h1 = new THREE.Mesh(hornGeo, horn);
      h1.position.set(side * .09, .18, -.01);
      h1.rotation.set(-.42, 0, -side * .38);
      head.add(h1);
      const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0, .030, .26, 8), horn);
      h2.position.set(side * .17, .34, -.13);
      h2.rotation.set(-.95, 0, -side * .70);
      head.add(h2);
    }
    const eye = new THREE.Mesh(new THREE.BoxGeometry(.09, .022, .02), ember);
    eye.position.set(0, .10, .135);
    head.add(eye);
  }

  if (chest) {
    // Bat wings: three finger spars per side under one membrane, angled back.
    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(side * .20, .16, -.10);
      wing.rotation.set(.18, side * .55, side * .10);
      // Scalloped bat membrane instead of a flat rectangle.
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.quadraticCurveTo(.30, .24, .66, .08);
      shape.quadraticCurveTo(.54, -.10, .62, -.28);
      shape.quadraticCurveTo(.44, -.16, .36, -.36);
      shape.quadraticCurveTo(.24, -.14, .12, -.32);
      shape.lineTo(0, -.12);
      shape.closePath();
      const mem = new THREE.Mesh(new THREE.ShapeGeometry(shape, 12), wingMat);
      mem.scale.set(side, 1, 1);
      mem.position.set(0, .16, -.02);
      mem.rotation.y = side * .16;
      wing.add(mem);
      const spar = new THREE.Mesh(new THREE.CylinderGeometry(.012, .022, .95, 6), horn);
      spar.position.set(side * .48, .40, -.02);
      spar.rotation.z = side * (Math.PI / 2 - .28);
      wing.add(spar);
      const spar2 = new THREE.Mesh(new THREE.CylinderGeometry(.010, .018, .80, 6), horn);
      spar2.position.set(side * .42, -.05, -.02);
      spar2.rotation.z = side * (Math.PI / 2 + .18);
      wing.add(spar2);
      chest.add(wing);
    }
    // A molten crown ember on the breastplate.
    const core = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), ember);
    core.position.set(0, .11, .16);
    chest.add(core);
  }
  root.name = 'demon';
  return root;
}

// MONSTER — a hunched, long-armed brute with tusks and a spiked back. Same slot
// names as every other champion, so the acting and knockdown systems just work.
function buildBrute() {
  const skin = new THREE.MeshStandardMaterial({ color: 0x6e7a4e, roughness: .86, metalness: .04 });
  const hide = new THREE.MeshStandardMaterial({ color: 0x2e3822, roughness: .92 });
  const claw = new THREE.MeshStandardMaterial({ color: 0xe6dcc2, roughness: .55, metalness: .08 });
  const eye = new THREE.MeshStandardMaterial({ color: 0x1a0505, emissive: 0xffb020, emissiveIntensity: 1.8, roughness: .4 });

  const root = new THREE.Group();
  const bone = (name, parent, x, y, z) => {
    const b = new THREE.Bone();
    b.name = name; b.position.set(x, y, z); parent.add(b); return b;
  };
  const part = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
  };
  const boxGeo = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cylGeo = (rt, rb, h, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg);
  const sphGeo = (r, seg = 14) => new THREE.SphereGeometry(r, seg, Math.round(seg * .62));

  const pelvis = bone('pelvis', root, 0, .92, 0);
  part(pelvis, boxGeo(.42, .22, .30), hide, 0, .02, 0);
  const spine1 = bone('spine1', pelvis, 0, .14, 0);
  part(spine1, cylGeo(.19, .17, .18, 12), skin, 0, .05, 0);
  const spine2 = bone('spine2', spine1, 0, .18, 0);
  part(spine2, boxGeo(.50, .22, .34), skin, 0, .04, 0);
  const chest = bone('chest', spine2, 0, .20, 0);
  // Barrel chest, sloping shoulders and a ridge of back spikes.
  const barrel = part(chest, sphGeo(.30), skin, 0, .10, .01);
  barrel.scale.set(1.28, .96, .92);
  part(chest, boxGeo(.70, .16, .34), skin, 0, .26, 0, .06, 0, 0);
  for (let i = 0; i < 5; i++) {
    const sp = part(chest, cylGeo(0, .035, .16, 6), claw, 0, .20 - i * .07, -.17, -.9, 0, 0);
    sp.position.x = (i % 2 ? .07 : -.07);
  }
  const neck = bone('neck', chest, 0, .30, 0);
  part(neck, cylGeo(.10, .13, .10, 10), skin, 0, .02, .05);
  const head = bone('head', neck, 0, .10, 0);
  const skull = part(head, sphGeo(.155), skin, 0, .06, .03);
  skull.scale.set(1.0, .88, 1.08);
  part(head, boxGeo(.20, .10, .12), skin, 0, -.02, .12, .18, 0, 0);       // jaw
  for (const side of [-1, 1]) {
    part(head, cylGeo(0, .028, .13, 6), claw, side * .07, .01, .15, -1.9, 0, side * .18); // tusks
    part(head, sphGeo(.026, 8), eye, side * .055, .085, .155);
  }

  const arm = (side) => {
    const s = side > 0 ? 'R' : 'L';
    const up = bone('upperarm_' + s, chest, side * .30, .18, 0);
    const delt = part(up, sphGeo(.15), skin, 0, .02, 0);
    delt.scale.set(1.05, .9, 1.0);
    part(up, cylGeo(.115, .095, .46, 10), skin, 0, -.24, 0);
    const fore = bone('forearm_' + s, up, 0, -.50, 0);
    part(fore, cylGeo(.10, .12, .48, 10), skin, 0, -.24, 0);
    const hand = bone('hand_' + s, fore, 0, -.50, 0);
    part(hand, sphGeo(.10, 10), skin, 0, -.06, 0);
    for (let i = 0; i < 3; i++) {
      part(hand, cylGeo(0, .022, .14, 5), claw, (i - 1) * .05, -.15, .02, .25, 0, (i - 1) * .2);
    }
    return { up, fore, hand };
  };
  arm(-1); arm(1);

  const leg = (side) => {
    const s = side > 0 ? 'R' : 'L';
    const thigh = bone('thigh_' + s, pelvis, side * .14, -.08, 0);
    part(thigh, cylGeo(.13, .11, .40, 10), skin, 0, -.20, 0);
    const shin = bone('shin_' + s, thigh, 0, -.42, 0);
    part(shin, cylGeo(.10, .085, .40, 10), skin, 0, -.20, 0);
    const foot = bone('foot_' + s, shin, 0, -.42, 0);
    part(foot, boxGeo(.16, .11, .30), hide, 0, -.05, .07);
    for (let i = 0; i < 3; i++) {
      part(foot, cylGeo(0, .022, .10, 5), claw, (i - 1) * .05, -.03, .22, 1.35, 0, 0);
    }
  };
  leg(-1); leg(1);

  root.name = 'brute';
  return root;
}

(() => {
  const host = document.getElementById('warrior3DLayer');
  if (!host) return;

  let renderer;
  // MSAA on a full-screen transparent overlay costs real bandwidth, and at 4K it
  // buys nothing: the pixels are already smaller than the eye resolves from a
  // sofa. It stays on for smaller panels, where it is the cheapest edge quality
  // there is, and is skipped on the 4K layer.
  const PANEL_DPR = window.devicePixelRatio || 1;
  const UHD_PIXELS = 3840 * 2160;
  // ---- Panel resolution: true 4K first, pixel-budgeted ---------------------
  // The layer is full-screen, so its cost is shaded pixels and nothing else. A
  // 75" 4K panel is 3840x2160 CSS px; supersampling that backing store would be
  // 5760x3240 (18.7M pixels) and halve the frame rate for sharpness nobody can
  // resolve from across a room. So the store is budgeted in pixels: it starts at
  // native 4K, supersamples only when the panel is smaller than the budget, and
  // steps down if the GPU genuinely drops frames.
  const HD_SUPER = PANEL_DPR < 1.5 ? 1.5 : 1;
  const MAX_PR = Math.min(PANEL_DPR * HD_SUPER, 3);
  const ANTI_ALIAS = PANEL_DPR * (window.innerWidth || 1920) < 3200;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: ANTI_ALIAS, powerPreference: 'high-performance', stencil: false, depth: true });
  } catch (e) {
    console.error('3D renderer unavailable', e);
    return;
  }
  // Steps are fractions of the tier budget, not raw ratios, so the same step
  // means the same pixel cost on a laptop and on the 75" panel.
  const SCALE_STEPS = [0.32, 0.42, 0.55, 0.70, 0.85, 1.0];
  // The floor is deliberately high: a fighter is the whole point of the layer, and
  // stepping down to 40% of 4K turned them to mush on the 75" panel. Better a
  // slightly softer frame than champions nobody can recognise.
  const TIER_FRACTION = [1, .85, .72];       // 4K, ~1650p, ~1400p worth of pixels
  let qualityTier = 0;
  let scaleStep = SCALE_STEPS.length - 1;
  const budgetPixels = () => UHD_PIXELS * Math.min(TIER_FRACTION[qualityTier], SCALE_STEPS[scaleStep]);
  renderer.setPixelRatio(MAX_PR);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // Studio reflections, generated from a canvas: metal armour that has nothing
  // to reflect renders as a black blob, which is what made the plate champions
  // read as silhouettes. No extra download, one PMREM pass at boot.
  (function studioEnvironment() {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 128;
    const g = cv.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#e8f1ff');
    grad.addColorStop(.46, '#a9bccf');
    grad.addColorStop(.52, '#5c6b7d');
    grad.addColorStop(1, '#20262f');
    g.fillStyle = grad; g.fillRect(0, 0, 256, 128);
    // Two soft boxes give the polished plates a highlight to catch.
    const box = g.createRadialGradient(70, 34, 2, 70, 34, 44);
    box.addColorStop(0, 'rgba(255,255,255,1)');
    box.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = box; g.fillRect(10, 0, 120, 90);
    const box2 = g.createRadialGradient(186, 46, 2, 186, 46, 34);
    box2.addColorStop(0, 'rgba(210,235,255,.95)');
    box2.addColorStop(1, 'rgba(210,235,255,0)');
    g.fillStyle = box2; g.fillRect(140, 8, 110, 84);
    const tex = new THREE.CanvasTexture(cv);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromEquirectangular(tex).texture;
    if ('environmentIntensity' in scene) scene.environmentIntensity = .62;
    pmrem.dispose();
    tex.dispose();
  })();
  const camera = new THREE.PerspectiveCamera(44, 1, .1, 100);
  camera.position.set(0, 3.2, 12.6);
  camera.lookAt(0, 3.72, 0);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x59677d, 2.05); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff4e2, 2.45); key.position.set(-3, 7, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xb9dcff, 1.15); rim.position.set(4, 4, -4); scene.add(rim);
  // Warm bounce from the terrace so faces are never lit from one side only.
  const bounce = new THREE.DirectionalLight(0xffd9a8, .55); bounce.position.set(2, -1.5, 5); scene.add(bounce);

  // The painted backdrop owns the palette; the champions are relit with it so a
  // night or lava arena does not leave daylight figures floating on top.
  function applySceneTheme(t) {
    if (!t) return;
    if (t.hemiSky) hemi.color.set(t.hemiSky);
    if (t.hemiGround) hemi.groundColor.set(t.hemiGround);
    if (t.key) key.color.set(t.key);
    if (t.rim) rim.color.set(t.rim);
    if (t.exposure) renderer.toneMappingExposure = t.exposure;
  }
  applySceneTheme(window.gshArenaTheme && window.gshArenaTheme.three);
  window.addEventListener('gsh:theme', (e) => applySceneTheme(e.detail));

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  const FACE_TURN = 1.12;
  const FIGHTER_Z = 1.2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  // Piecewise smooth interpolation: the get-up is a sequence of real beats, not
  // one long ease, so the body pauses where a body would pause.
  function knot(u, ts, vs) {
    for (let i = 1; i < ts.length; i++) {
      if (u <= ts[i] || i === ts.length - 1) {
        const k = clamp((u - ts[i - 1]) / Math.max(1e-4, ts[i] - ts[i - 1]), 0, 1);
        return vs[i - 1] + (vs[i] - vs[i - 1]) * (k * k * (3 - 2 * k));
      }
    }
    return vs[vs.length - 1];
  }

  // ---- Model cache: each champion is downloaded once, then cloned per use ----
  const assets = new Map();
  const controllers = new Map();
  // Boot progress: bytes actually received per GLB, so the loading chip can show
  // a real percentage instead of an indeterminate spinner.
  const PROGRESS = new Map();
  function reportProgress(url, loaded, total) {
    if (!total) return;
    PROGRESS.set(url, [loaded, total]);
    let got = 0, sum = 0;
    PROGRESS.forEach(([l, t]) => { got += l; sum += t; });
    if (sum > 0) window.gsh3dProgress = Math.min(.95, got / sum);
  }

  // A plain fetch keeps the download abortable: clicking through champions used
  // to leave every previous model downloading in parallel, so on a slow link the
  // one you actually wanted arrived last.
  async function fetchGlb(url, signal, low) {
    const res = await fetch(url, { signal, credentials: 'same-origin', priority: low ? 'low' : 'high' });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' loading ' + url);
    const total = Number(res.headers.get('content-length') || 0);
    const reader = res.body.getReader();
    const chunks = [];
    let loaded = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.length;
      reportProgress(url, loaded, total);
    }
    const out = new Uint8Array(loaded);
    let off = 0;
    for (const c of chunks) { out.set(c, off); off += c.length; }
    return out.buffer;
  }

  // Drop downloads for champions that are no longer selected.
  function abortUnused(keepIds) {
    controllers.forEach((ctrl, id) => {
      if (keepIds.indexOf(id) === -1 && assets.has(id)) {
        try { ctrl.abort(); } catch (_) { /* already finished */ }
        assets.delete(id);
        controllers.delete(id);
      }
    });
  }

  // Skinned meshes report their bind-pose bounds, and Mixamo exports often carry
  // a 0.01 armature scale, so that box can be a couple of centimetres tall while
  // the character is 1.8 m. Measure the bones as well and trust the larger one:
  // a champion then keeps the height the roster asks for instead of being blown
  // up to giant size and thrown off screen.
  const _measureV = new THREE.Vector3();
  function measureModel(model) {
    model.updateMatrixWorld(true);
    const boneBox = new THREE.Box3();
    let hasSkin = false;
    model.traverse((o) => {
      if (!o.isSkinnedMesh || !o.skeleton) return;
      hasSkin = true;
      for (const b of o.skeleton.bones) boneBox.expandByPoint(b.getWorldPosition(_measureV));
    });
    const box = new THREE.Box3().setFromObject(model);
    const boxH = box.max.y - box.min.y;
    const centre = { cx: (box.min.x + box.max.x) * .5, cz: (box.min.z + box.max.z) * .5 };
    if (hasSkin && !boneBox.isEmpty()) {
      const boneH = boneBox.max.y - boneBox.min.y;
      if (boneH > boxH) return { height: boneH * 1.06, minY: boneBox.min.y - boneH * .04, ...centre };
    }
    return { height: Math.max(boxH, .001), minY: box.min.y, ...centre };
  }

  function loadCharacter(id, low) {
    const spec = CHAR_FILES[id] || CHAR_FILES.warrior;
    if (assets.has(id)) return assets.get(id);
    if (spec.build) {
      // Built in code: measure it once, then treat it exactly like a GLB asset.
      const scene = spec.build();
      scene.updateMatrixWorld(true);
      const size = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3());
      const job = Promise.resolve({
        scene, clips: [],
        rawHeight: Math.max(size.y, .001),
        targetHeight: spec.height
      });
      assets.set(id, job);
      return job;
    }
    const ctrl = new AbortController();
    controllers.set(id, ctrl);
    const job = fetchGlb(spec.url, ctrl.signal, low)
      .then((buffer) => {
        // Downloaded: from here the asset is kept even if another champion is
        // picked, so switching back never downloads it a second time.
        controllers.delete(id);
        return loader.parseAsync(buffer, '');
      })
      .then(async (gltf) => {
        const model = gltf.scene;
        const maxAniso = renderer.capabilities.getMaxAnisotropy();
        // Upload every texture to the GPU now, while the page is still loading,
        // instead of on the first frame the champion is drawn (that was a hitch).
        const seenTex = new Set();
        model.traverse((o) => {
          if (!o.isMesh || !o.material) return;
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
            for (const k in m) { const t = m[k]; if (t && t.isTexture && !seenTex.has(t)) { seenTex.add(t); try { renderer.initTexture(t); } catch (_) {} } }
          });
        });
        model.traverse((o) => {
          if (!o.isMesh) return;
          // Skinned bounds are computed from the bind pose, so a big attack pose
          // can cull a limb-readable chunk of the champion. Never cull a skinned
          // mesh; there are only six fighters on screen.
          o.frustumCulled = !o.isSkinnedMesh;
          if (o.material) {
            o.material.side = THREE.FrontSide;
            // Super HD: full anisotropic filtering where the driver offers it, so
            // detail on the armour and faces survives when the model is turned.
            const aniso = maxAniso;
            ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap'].forEach((k) => {
              const t = o.material[k];
              if (t && t.isTexture) { t.anisotropy = aniso; t.needsUpdate = true; }
            });
          }
        });
        // Skinned meshes need resolved world matrices before measuring, otherwise
        // the bind-pose bounds are tiny and the fighter gets blown up to giant size.
        const paintMap = lookOf(id).paint;
        if (paintMap) {
          model.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            const painted = mats.map((mat) => {
              const key = Object.keys(paintMap).find((k) => mat.name && mat.name.includes(k));
              if (!key) return mat;
              const next = mat.clone();
              if (next.color) next.color.set(paintMap[key]);
              next.metalness = .12;
              next.roughness = .58;
              return next;
            });
            o.material = Array.isArray(o.material) ? painted : painted[0];
          });
        }
        const measured = measureModel(model);
        return {
          scene: model,
          clips: gltf.animations || [],
          rawHeight: measured.height,
          targetHeight: spec.height
        };
      })
      .catch((e) => {
        assets.delete(id);
        controllers.delete(id);
        if (!e || e.name !== 'AbortError') {
          console.error('Character GLB load failed:', id, e);
          window.gsh3dError = (e && e.message) || String(e);
        }
        throw e;
      });
    assets.set(id, job);
    return job;
  }

  // Armour tint: the same rig is worn in a different colour by two champions,
  // so every fighter stays recognisable at a glance from across the arena.
  function tintMaterial(mat, tint) {
    const next = mat.clone();
    if (next.color) next.color.lerp(tint, .34);
    return next;
  }
  function tintModel(model, hex) {
    const tint = new THREE.Color(hex);
    model.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      o.material = Array.isArray(o.material)
        ? o.material.map((m) => tintMaterial(m, tint))
        : tintMaterial(o.material, tint);
    });
  }

  function instantiate(asset, charId) {
    const look = lookOf(charId);
    const model = cloneSkeleton(asset.scene);
    if (look.tint) tintModel(model, look.tint);
    model.scale.setScalar((look.height || asset.targetHeight) / asset.rawHeight);
    // Some exports carry their mesh far from the root origin; re-centre it so the
    // champion stands on its own mark instead of hovering off screen.
    const m = measureModel(model);
    // measureModel already reports world units (it runs after the scale), so
    // these offsets are applied as-is: a Mixamo export can put the mesh several
    // metres from its own root, and that offset has to be removed for the
    // champion to stand on the mark.
    model.position.set(-m.cx, -m.minY, -m.cz);
    model.updateMatrixWorld(true);
    // Anisotropic filtering: on a 75" panel armour is seen at grazing angles,
    // and 8x anisotropy is what keeps those plates readable instead of smeared,
    // for almost no per-frame cost.
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    model.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((mat) => {
        ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'].forEach((slot) => {
          if (mat[slot] && mat[slot].anisotropy !== maxAniso) {
            mat[slot].anisotropy = maxAniso;
            mat[slot].needsUpdate = true;
          }
        });
      });
    });
    return model;
  }

  // ---- Animation helpers -------------------------------------------------
  // Every clip change is a crossfade of this length. A cut between two poses is
  // the single biggest source of "snappy" motion: the mixer is always blending
  // from something, it just needs to be told to.
  const FADE_CLIP = .26;
  function chooseClip(clips, patterns) {
    return clips.find((c) => patterns.some((p) => p.test(c.name))) || null;
  }
  function setPose(f, clip, freeze) {
    // The four champion models only ship locomotion clips, and their walk poses
    // are strongly stylised (hunched shamble, strutting wizard). For them a
    // frozen clip reads as a broken stance, so they stand in their own rest pose
    // and every limb is animated by the rig layer instead.
    if (f.restOnly && freeze != null) {
      if (f.action) { f.action.stop(); f.action = null; }
      f.currentClip = null; f.poseKey = 'rest';
      return;
    }
    if (!clip) return;
    const key = `${clip.name}|${freeze == null ? 'live' : freeze}`;
    if (f.poseKey === key) return;
    const next = f.mixer.clipAction(clip);
    next.reset(); next.enabled = true;
    next.setLoop(THREE.LoopRepeat, Infinity);
    if (freeze == null) {
      next.paused = false; next.setEffectiveTimeScale(1);
    } else {
      // A frozen mid-stride frame reads as a stance; root motion carries the action.
      next.paused = true; next.setEffectiveTimeScale(0); next.time = clip.duration * freeze;
    }
    next.play();
    // Blend, never cut: the outgoing stance keeps its weight and bleeds out
    // while the new one comes up.
    next.setEffectiveWeight(1);
    if (f.action && f.action !== next) { next.fadeIn(FADE_CLIP); f.action.fadeOut(FADE_CLIP); }
    f.action = next;
    f.currentClip = clip;
    f.poseKey = key;
  }
  // No clip at all: the skeleton is left to the rig layer, which restores the
  // bind rotation every frame and layers the authored acting on top. Used by the
  // knockdown, where a baked clip would fight the hand-authored fall.
  function setStill(f) {
    if (f.action) { f.action.stop(); f.action = null; }
    f.currentClip = null; f.poseKey = 'still';
  }
  function setAction(f, clip, freezeFallback) {
    if (clip) {
      const key = `${clip.name}|once`;
      if (f.poseKey === key) return;
      const next = f.mixer.clipAction(clip);
      next.reset(); next.enabled = true;
      next.setLoop(THREE.LoopOnce, 1); next.clampWhenFinished = true;
      next.paused = false; next.setEffectiveTimeScale(1);
      next.play();
      next.setEffectiveWeight(1);
      if (f.action && f.action !== next) { next.fadeIn(FADE_CLIP); f.action.fadeOut(FADE_CLIP); }
      f.action = next; f.currentClip = clip; f.poseKey = key;
    } else {
      setPose(f, f.walk || f.run, freezeFallback);
    }
  }

  // Sustained poses (the clash hold is over two seconds) must not freeze the
  // attack halfway through: the clip loops so the champion keeps driving into the
  // deadlock instead of standing there mid-windup.
  function setActionLoop(f, clip, freezeFallback) {
    if (clip) {
      const key = `${clip.name}|loop`;
      if (f.poseKey === key) return;
      const next = f.mixer.clipAction(clip);
      next.reset(); next.enabled = true;
      next.setLoop(THREE.LoopRepeat, Infinity); next.clampWhenFinished = false;
      next.paused = false; next.setEffectiveTimeScale(1);
      next.play();
      next.setEffectiveWeight(1);
      if (f.action && f.action !== next) { next.fadeIn(FADE_CLIP); f.action.fadeOut(FADE_CLIP); }
      f.action = next; f.currentClip = clip; f.poseKey = key;
    } else {
      setPose(f, f.idle || f.walk, freezeFallback);
    }
  }

  // ---- Skeletal acting ---------------------------------------------------
  // Each champion's skeleton is driven in model space so the limbs really move:
  // a negative pitch swings an arm or leg forward, a negative roll lifts an arm
  // out to the side, and yaw twists the torso. Offsets are layered on top of the
  // mixer pose every frame, then eased, so motion stays smooth and never snaps.
  // Fixed slot layout with flat typed buffers. The old path built a fresh
  // object, array and Set for every bone on every frame, which is exactly the
  // kind of garbage that turns a locked 60 fps into a visible hitch.
  const RIG_SLOT_NAMES = Object.keys(RIG_SLOTS);
  const SLOT_COUNT = RIG_SLOT_NAMES.length;
  const SLOT_INDEX = {};
  RIG_SLOT_NAMES.forEach((n, i) => { SLOT_INDEX[n] = i; });
  const I_SPINE_B = SLOT_INDEX.spineB, I_SPINE_C = SLOT_INDEX.spineC;
  const I_HEAD = SLOT_INDEX.head, I_ARM_L = SLOT_INDEX.armL, I_ARM_R = SLOT_INDEX.armR;
  const RIG_GAIN_BUF = new Float32Array(SLOT_COUNT).fill(1);
  RIG_SLOT_NAMES.forEach((n, i) => { if (RIG_GAIN[n] != null) RIG_GAIN_BUF[i] = RIG_GAIN[n]; });
  const STANCE_BUF = {};
  Object.keys(STANCE).forEach((id) => {
    const buf = new Float32Array(SLOT_COUNT * 3);
    const src = STANCE[id];
    Object.keys(src).forEach((slot) => {
      const i = SLOT_INDEX[slot];
      if (i == null) return;
      buf[i * 3] = src[slot][0];
      buf[i * 3 + 1] = src[slot][1];
      buf[i * 3 + 2] = src[slot][2];
    });
    STANCE_BUF[id] = buf;
  });

  // Limbs are authored as "swing forward" (X), "twist" (Y) and "swing out"
  // (Z), but a bone only obeys that reading if the axis is derived from the way
  // the limb actually hangs. The giant stands with his arms down, where world X
  // really is the forward swing; the wizard stands in a T-pose, where world X is
  // a twist along his own sleeve and the arm never leaves the side. So the swing
  // axes are computed from each limb's bind direction: cross(forward, limb) is
  // always the axis that carries the limb forward, and cross(limb, that) always
  // carries it out to the side. Down, A-pose and T-pose all read the same then.
  const FWD_V = new THREE.Vector3(0, 0, 1);
  // The limb direction is taken from the joint the rig already knows, never from
  // "first child": armour plates are parented to the same bone and would report
  // a shoulder offset as if it were an arm pointing sideways.
  const LIMB_CHILD = {
    armL: 'foreL', armR: 'foreR', legL: 'shinL', legR: 'shinR',
    foreL: 'handL', foreR: 'handR', shinL: 'footL', shinR: 'footR'
  };
  const LIMB_SLOTS = new Set(Object.keys(LIMB_CHILD));
  function buildLimbAxes(f) {
    f.limbAxes = new Array(SLOT_COUNT).fill(null);
    RIG_SLOT_NAMES.forEach((name, i) => {
      if (!LIMB_SLOTS.has(name)) return;
      const bone = f.rigBones[i];
      if (!bone) return;
      const child = f.rigBones[SLOT_INDEX[LIMB_CHILD[name]]];
      const a = new THREE.Vector3(), b = new THREE.Vector3();
      bone.getWorldPosition(a);
      if (child) child.getWorldPosition(b);
      else b.set(0, 1, 0).applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion())).add(a);
      const limb = b.sub(a);
      if (limb.lengthSq() < 1e-8) return;
      limb.normalize();
      const swing = new THREE.Vector3().crossVectors(FWD_V, limb);
      if (swing.lengthSq() < 1e-4) swing.copy(AXIS_VECTORS[0]);
      swing.normalize();
      const out = new THREE.Vector3().crossVectors(limb, swing).normalize();
      f.limbAxes[i] = [swing, limb.clone(), out];
    });
  }

  function buildRig(f) {
    f.model.updateMatrixWorld(true);
    f.rigBones = new Array(SLOT_COUNT).fill(null);
    f.restQ = new Array(SLOT_COUNT).fill(null);
    f.rigInvQ = new Array(SLOT_COUNT).fill(null);
    f.targetBuf = new Float32Array(SLOT_COUNT * 3);
    f.curBuf = new Float32Array(SLOT_COUNT * 3);
    f.sampleBuf = new Float32Array(SLOT_COUNT * 3);
    f.pose = '';
    f.moveT = 0;
    RIG_SLOT_NAMES.forEach((name, i) => {
      const bone = findBone(f.model, RIG_SLOTS[name]);
      if (!bone) return;
      f.rigBones[i] = bone;
      f.restQ[i] = bone.quaternion.clone();
      f.rigInvQ[i] = bone.getWorldQuaternion(new THREE.Quaternion()).invert();
    });
    f.hasRig = !!(f.rigBones[SLOT_INDEX.armR] || f.rigBones[SLOT_INDEX.armL]);
    buildLimbAxes(f);
  }

  // Samples the keyframe track straight into a reusable buffer.
  function sampleMoveInto(move, u, out) {
    out.fill(0);
    const keys = move.keys;
    let a = keys[0], b = keys[keys.length - 1];
    for (let i = 0; i < keys.length - 1; i++) {
      if (u >= keys[i].t && u <= keys[i + 1].t) { a = keys[i]; b = keys[i + 1]; break; }
    }
    const span = Math.max(1e-4, b.t - a.t);
    const k = ease((u - a.t) / span);
    const pa = a.p, pb = b.p;
    for (let i = 0; i < SLOT_COUNT; i++) {
      const name = RIG_SLOT_NAMES[i];
      const A = pa && pa[name], B = pb && pb[name];
      if (!A && !B) continue;
      const o = i * 3;
      const ax = A ? A[0] : 0, ay = A ? A[1] : 0, az = A ? A[2] : 0;
      const bx = B ? B[0] : 0, by = B ? B[1] : 0, bz = B ? B[2] : 0;
      out[o] = ax + (bx - ax) * k;
      out[o + 1] = ay + (by - ay) * k;
      out[o + 2] = az + (bz - az) * k;
    }
  }

  const tmpAxis = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion();
  function applyRig(f, pose, elapsed, dt) {
    // No skeleton (a scanned statue): act the whole body instead of the bones.
    if (!f.hasRig) { applyRigidBody(f, pose, elapsed, dt); return; }
    const lib = MOVES[f.modelId] || MOVES.warrior;
    const t = f.targetBuf;
    t.set(STANCE_BUF[f.modelId] || STANCE_BUF.warrior);

    // Constant breathing keeps every stance alive between moves.
    const breath = Math.sin(elapsed * 2.05 + f.seed);
    const sway = Math.sin(elapsed * 1.15 + f.seed * 1.7);
    t[I_SPINE_B * 3] += breath * .014; t[I_SPINE_B * 3 + 1] += sway * .012; t[I_SPINE_B * 3 + 2] += sway * .01;
    t[I_SPINE_C * 3] += breath * .008; t[I_SPINE_C * 3 + 1] += sway * .016;
    t[I_HEAD * 3] -= breath * .012; t[I_HEAD * 3 + 1] += sway * .03;
    t[I_ARM_L * 3] += breath * .012; t[I_ARM_L * 3 + 2] -= Math.abs(breath) * .012;
    t[I_ARM_R * 3] -= breath * .012; t[I_ARM_R * 3 + 2] += Math.abs(breath) * .012;

    const kind = POSE_MOVE[pose];
    // A released power plays the special this champion has bound to it. The
    // signature table is the movelist layer; the power table is the finisher
    // fallback (MEGAPOWER), and the base moves cover everything else.
    const powerId = pose.startsWith('pw:') ? pose.slice(3) : null;
    const sigId = pose.startsWith('mv:') ? pose.slice(3) : null;
    const powerMove = powerId ? ((POWER_ACTS[f.modelId] || {})[powerId] || null) : null;
    const sigMove = sigId ? ((SIGNATURES[f.modelId] || {})[sigId] || null) : null;
    f.powerMove = sigMove || powerMove;
    // The baked locomotion already carries the four new champions' baked Run;
    // the ogre and knight have a real Run clip too, so the stride layer is only
    // used by the posed champions.
    const move = sigMove || powerMove || (kind && lib[kind] && !(kind === 'run' && !f.restOnly) ? lib[kind] : null);
    if (move) {
      const raw = f.moveT / move.dur;
      const u = (kind === 'win' || kind === 'run' || kind === 'crawl') ? raw % 1 : clamp(raw, 0, 1);
      // Half-strength on the champions whose clip is already acting the pose;
      // all of a power action is the rig's, so it plays at full weight.
      const blend = (sigMove || powerMove) ? 1 : (!f.restOnly && f.action && CLIP_BLEND_POSES.has(pose) ? .78 : 1);
      sampleMoveInto(move, u, f.sampleBuf);
      const s = f.sampleBuf;
      for (let i = 0, n = s.length; i < n; i++) t[i] += s[i] * blend;
    }

    // Stacked spine bones compound quickly: scale them so a full bend reads as a
    // lean instead of folding the champion over.
    for (let i = 0; i < SLOT_COUNT; i++) {
      const g = RIG_GAIN_BUF[i];
      if (g === 1) continue;
      t[i * 3] *= g; t[i * 3 + 1] *= g; t[i * 3 + 2] *= g;
    }

    // Slower than a cut but still decisive: at 13 the acting limbs arrive in
    // ~75 ms, which reads as muscle rather than a snap; idle settles at 4.
    const rate = (kind || sigMove || powerMove) ? 13 : 4.2;
    const k = 1 - Math.exp(-dt * rate);
    const cur = f.curBuf;
    for (let i = 0; i < SLOT_COUNT; i++) {
      const bone = f.rigBones[i];
      if (!bone) continue;
      // Without an active clip nothing resets the skeleton, so restore the bind
      // rotation before layering the acting offsets on top of it.
      if (!f.action) bone.quaternion.copy(f.restQ[i]);
      const o = i * 3;
      cur[o] += (t[o] - cur[o]) * k;
      cur[o + 1] += (t[o + 1] - cur[o + 1]) * k;
      cur[o + 2] += (t[o + 2] - cur[o + 2]) * k;
      const cx = cur[o], cy = cur[o + 1], cz = cur[o + 2];
      if (Math.abs(cx) + Math.abs(cy) + Math.abs(cz) < 1e-5) continue;
      const inv = f.rigInvQ[i];
      const axes = f.limbAxes && f.limbAxes[i];
      tmpQ.set(0, 0, 0, 1);
      for (let axis = 0; axis < 3; axis++) {
        const angle = axis === 0 ? cx : axis === 1 ? cy : cz;
        if (!angle) continue;
        tmpAxis.copy(axes ? axes[axis] : AXIS_VECTORS[axis]).applyQuaternion(inv).normalize();
        tmpQ2.setFromAxisAngle(tmpAxis, angle);
        tmpQ.multiply(tmpQ2);
      }
      bone.quaternion.multiply(tmpQ);
    }
    footPlant(f, pose, dt);
  }

  // No IK means a bent knee swings the soles off the floor instead of dropping the
  // hips. The clamp reads the soles by name (slot order differs per export), finds
  // how far the lower one has floated above the idle stance, and sinks the body by
  // that much so a deep squat still plants both feet. Poses that leave the ground
  // keep their root arc untouched.
  const PLANTED = new Set(['idle', 'charge', 'thrust', 'strike', 'clash', 'hurt', 'recoil', 'crouch', 'run', 'celebrate', 'win']);
  const footV = new THREE.Vector3();
  function footPlant(f, pose, dt) {
    if (!f.modelBase || !f.hasRig) return;
    if (f.footRefs === undefined) {
      f.footRefs = [
        findBone(f.model, [/^LeftFoot$/i, /foot_l$/i, /LeftToeBase$/i]),
        findBone(f.model, [/^RightFoot$/i, /foot_r$/i, /RightToeBase$/i])
      ];
    }
    let low = Infinity;
    // A knockdown still has its weight on the soles while the knees fold, so the
    // clamp holds through the buckle and fades out as the body tips past its
    // heels — a falling body is airborne from that moment on. Without this the
    // folded legs lifted the whole champion into the air and he hovered.
    const fallWeight = pose === 'fall' ? clamp(1 - (f.fallTopple || 0), 0, 1) : 1;
    const grounded = fallWeight > .02 && (PLANTED.has(pose) || pose === 'fall')
      || ((pose.startsWith('pw:') || pose.startsWith('mv:')) && !(f.powerMove && f.powerMove.air));
    if (grounded) {
      for (let i = 0; i < f.footRefs.length; i++) {
        const b = f.footRefs[i];
        if (!b) continue;
        b.getWorldPosition(footV);
        if (footV.y < low) low = footV.y;
      }
      if (low < Infinity && pose === 'idle') f.floorY = low;
    }
    if (f.floorY != null && low < Infinity) f.plantY = Math.max(0, low - f.floorY);
    else f.plantY = 0;
    if (f.plant == null) f.plant = 0;
    f.plant += (f.plantY - f.plant) * (1 - Math.exp(-dt * 14));
    f.model.position.y = f.modelBase.y - f.plant * fallWeight;
  }

  // ---- Rigid-body acting -------------------------------------------------
  // A statue cannot bend an arm, so its performance comes from the whole body:
  // a live weight shift and breath while idle, a lean into the lunge, a brace at
  // the clash, a snap back on impact and a settle after landing. The root still
  // carries the knockdown, so the fall and the get-up stay as real as the rest.
  // lean = pitch into the blow, sink = how far the body drops, yaw = a turn of
  // the whole frame, roll = a shoulder tip. Every pose owns its own numbers, so
  // the statue still coils, drives, staggers, ducks and turns for the lap.
  const RIGID_ACT = {
    idle:      { lean: 0,    sink: 0,     yaw: 0,    roll: 0 },
    charge:    { lean: -.21, sink: -.045, yaw: .12,  roll: 0 },
    thrust:    { lean: .23,  sink: -.02,  yaw: -.16, roll: .02 },
    strike:    { lean: .25,  sink: -.015, yaw: -.18, roll: .02 },
    clash:     { lean: .15,  sink: -.035, yaw: .05,  roll: 0 },
    jump:      { lean: .09,  sink: 0,     yaw: 0,    roll: 0 },
    fly:       { lean: -.13, sink: 0,     yaw: .08,  roll: .07 },
    crouch:    { lean: .19,  sink: -.10,  yaw: 0,    roll: 0 },
    hurt:      { lean: -.25, sink: -.03,  yaw: -.09, roll: .06 },
    recoil:    { lean: -.20, sink: -.025, yaw: .08,  roll: -.06 },
    fall:      { lean: -.15, sink: -.05,  yaw: -.06, roll: .10 },
    down:      { lean: -.10, sink: -.07,  yaw: -.04, roll: .04 },
    getup:     { lean: .12,  sink: -.05,  yaw: 0,    roll: 0 },
    crawl:     { lean: .08,  sink: -.06,  yaw: 0,    roll: .05 },
    run:       { lean: .12,  sink: 0,     yaw: 0,    roll: 0 },
    win:       { lean: -.11, sink: 0,     yaw: .30,  roll: 0 },
    celebrate: { lean: -.11, sink: 0,     yaw: .30,  roll: 0 }
  };
  function applyRigidBody(f, pose, elapsed, dt) {
    const base = f.modelBase;
    if (!base) return;
    let act = RIGID_ACT[pose] || RIGID_ACT.idle;
    // A statue cannot swing its arms, so its power action rides the whole body:
    // each shape carries an act, and the drive peaks through the release.
    if (pose.startsWith('pw:') || pose.startsWith('mv:')) {
      const pm = pose.startsWith('pw:')
        ? (POWER_ACTS[f.modelId] || {})[pose.slice(3)]
        : (SIGNATURES[f.modelId] || {})[pose.slice(3)];
      const a = pm && pm.act;
      if (a) {
        const u = clamp(f.moveT / pm.dur, 0, 1);
        const drive = Math.sin(clamp((u - .40) / .50, 0, 1) * Math.PI);
        act = { lean: a.lean * drive, sink: a.sink * drive, yaw: a.yaw * drive, roll: a.roll * drive };
      }
    }
    const breath = Math.sin(elapsed * 1.85 + f.seed);
    const sway = Math.sin(elapsed * .95 + f.seed * 1.6);
    const shift = Math.sin(elapsed * 1.32 + f.seed * .7);
    const active = act.lean || act.sink || act.yaw;
    const k = 1 - Math.exp(-dt * (active ? 15 : 5));
    const kSlow = 1 - Math.exp(-dt * 9);
    if (f.rigidSink == null) { f.rigidSink = 0; f.rigidYaw = 0; f.rigidRoll = 0; }
    // A hit rattles him: a fast tremble on top of the recoil.
    const jolt = pose === 'hurt' || pose === 'recoil' ? Math.sin(elapsed * 26) * .012 : 0;
    f.rigidLean += ((act.lean + breath * .012) - f.rigidLean) * k;
    f.rigidSink += (act.sink - f.rigidSink) * k;
    f.rigidYaw += (act.yaw - f.rigidYaw) * kSlow;
    f.rigidRoll += (act.roll - f.rigidRoll) * kSlow;
    f.model.rotation.x = base.rx + f.rigidLean + jolt;
    f.model.rotation.y = base.ry + f.rigidYaw + sway * .022 + (act.yaw > .2 ? shift * .18 : 0);
    f.model.rotation.z = base.rz + f.rigidRoll + shift * .014;
    f.model.position.x = base.x + shift * .012;
    f.model.position.y = base.y + Math.max(0, breath) * .014 + f.rigidSink * f.bodyH;
  }

  // ---- Character props (rifle for the soldier, cape for the superhero) ----
  function findBone(root, patterns) {
    let hit = null;
    root.traverse((o) => {
      // Mixamo/Blender exports sometimes ship joints as plain Object3D nodes, so
      // the name is what matters, not the Bone flag.
      if (hit || !o.name) return;
      // Mixamo exports prefix every bone with "mixamorig:", so the same slot
      // patterns have to see the bare name too.
      const bare = o.name.replace(/^mixamorig[:_]*/i, '');
      if (patterns.some((p) => p.test(bare) || p.test(o.name))) hit = o;
    });
    return hit;
  }
  function attachProps(f) {
    if (f.charId === 'soldier' && false) { // rifle retired: the cyber arm channels his powers
      // The rifle is parented to the fighter root (world-sized) and then glued
      // to the right hand every frame, so no bone-space surprises.
      const hand = findBone(f.model, [/right.*hand/i, /hand.*r\b/i, /hand_r/i]);
      if (!hand) return;
      const L = f.bodyH * .40, T = f.bodyH * .026;
      const rifle = new THREE.Group();
      const gunmetal = new THREE.MeshStandardMaterial({ color: 0x1b2430, metalness: .85, roughness: .38 });
      const steel = new THREE.MeshStandardMaterial({ color: 0x0a1119, metalness: .95, roughness: .28 });
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(T * 2.2, T * 3.0, L * .46), gunmetal);
      receiver.position.z = L * .10;
      rifle.add(receiver);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(T * .5, T * .5, L * .46, 8), steel);
      barrel.rotation.x = Math.PI / 2; barrel.position.set(0, T * .2, L * .55);
      rifle.add(barrel);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(T * 1.5, T * 4.2, T * 2.2), gunmetal);
      mag.position.set(0, -T * 3.4, L * .06);
      mag.rotation.x = .22;
      rifle.add(mag);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(T * 1.9, T * 2.6, L * .26), gunmetal);
      stock.position.set(0, -T * .3, -L * .28);
      rifle.add(stock);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(T * 1.4, T * 3.2, T * 1.6), gunmetal);
      grip.position.set(0, -T * 2.4, -L * .06);
      rifle.add(grip);
      rifle.rotation.x = -.12;
      f.root.add(rifle);
      f.prop = rifle;
      f.propBone = hand;
    }

  }

  // ---- Fighters ----------------------------------------------------------
  const fighters = [];
  let spread = 3.35;
  // How far inside its leader the partner stands, as a share of the spread,
  // and how far back it steps. A wide panel sets a tight pair and a wide
  // centre channel; a portrait phone needs more room between the two bodies.
  let mateOffset = .66;
  let mateZ = .55;
  function applySpread(f) {
    // 2 vs 2 holds each pair tight and sets the two pairs wide apart, so the
    // middle of the terrace stays open for both power beams. A duel keeps the
    // classic face-off.
    const rank = f.rank || 0;
    if (f.paired) {
      // The lead champion stands wide on the outside and the partner steps in
      // and one step back: the two read as one team, and the centre channel —
      // the widest gap on a 75" panel — stays clear.
      f.baseX = -f.toward * spread * (rank ? mateOffset : 1);
      f.baseZ = FIGHTER_Z + (rank ? mateZ : 0);
    } else {
      f.baseX = -f.toward * spread * .94;
      f.baseZ = FIGHTER_Z;
    }
    f.baseRot = f.toward * FACE_TURN;
    f.root.position.set(f.baseX, 0, f.baseZ);
    f.root.rotation.set(0, f.baseRot, 0);
    f.sX = f.baseX; f.sY = 0; f.sRz = 0; f.sRx = 0; f.sRy = f.baseRot;
  }
  // Soft contact shadow so the champions sit on the terrace instead of floating.
  const PLANE_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const SHADOW_Q = new THREE.Quaternion();
  const SHADOW_TEX = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grd.addColorStop(0, 'rgba(6, 10, 16, .62)');
    grd.addColorStop(.5, 'rgba(6, 10, 16, .26)');
    grd.addColorStop(1, 'rgba(6, 10, 16, 0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();

  function makeFighter(index, charId, asset, role) {
    const model = instantiate(asset, charId);
    const root = new THREE.Group();
    // Yaw first, then pitch and roll around the fighter's own axes. With the
    // default XYZ order the ±FACE_TURN yaw turned the knockdown pitch into a
    // diagonal topple, so a champion dropped onto his hip instead of his back.
    root.rotation.order = 'YXZ';
    root.add(model);
    scene.add(root);
    const clips = asset.clips;
    const toward = role ? role[0] : (index === 0 ? 1 : -1);
    const rank = role ? role[1] : 0;
    const f = {
      root, model, index, charId, modelId: modelOf(charId), clips, rank, baseZ: FIGHTER_Z,
      paired: !!(role && role[2]),
      mixer: new THREE.AnimationMixer(model),
      action: null, currentClip: null, poseKey: '', pose: '',
      idle: chooseClip(clips, [/^idle$/i]),
      walk: chooseClip(clips, [/walk/i]),
      run: chooseClip(clips, [/^run$/i, /run/i]),
      jump: chooseClip(clips, [/jump/i]),
      attack: chooseClip(clips, [/^atk0?1$|^attack$/i]),
      special: chooseClip(clips, [/groundslam|special|slam/i]),
      kick: chooseClip(clips, [/^kick$/i]),
      hit: chooseClip(clips, [/^hit$|hurt/i]),
      death: chooseClip(clips, [/^death$|fall|ground/i]),
      win: chooseClip(clips, [/^win$|victory/i]),
      toward, bodyH: lookOf(charId).height || asset.targetHeight, rawHeight: asset.rawHeight,
      baseX: 0, baseRot: toward * FACE_TURN, seed: index * 1.9,
      restOnly: lookOf(charId).restOnly != null ? lookOf(charId).restOnly : !chooseClip(clips, [/^idle$/i]),
      victoryAt: 0, wasVictory: false,
      sX: 0, sY: 0, sRz: 0, sRy: toward * FACE_TURN
    };
    // Rigid-body fighters lean around the transform they were placed with.
    f.modelBase = {
      x: model.position.x, y: model.position.y, z: model.position.z,
      rx: model.rotation.x, ry: model.rotation.y, rz: model.rotation.z
    };
    f.rigidLean = 0;
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(f.bodyH * .95, f.bodyH * .95),
      new THREE.MeshBasicMaterial({ map: SHADOW_TEX, transparent: true, depthWrite: false, opacity: .9 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = .015;
    root.add(shadow);
    f.shadow = shadow;
    buildRig(f);
    attachProps(f);
    applySpread(f);
    setPose(f, f.idle || f.walk, f.idle ? null : .18);
    return f;
  }

  let baseCamY = 3.2, baseCamZ = 12.6, baseLookY = 2.95, cineZoom = 0, fallZoom = 0;
  function resize() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    // Pixel-budgeted backing store: native 4K on the 75" panel, 1.5x supersample
    // on a smaller panel, never past the budget and never under half scale.
    const fit = Math.sqrt(budgetPixels() / (w * h));
    const pr = Math.max(.78, Math.min(MAX_PR, fit));
    if (Math.abs(renderer.getPixelRatio() - pr) > 1e-3) renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const aspect = w / h;
    camera.fov = aspect < 1 ? 48 : 44;
    camera.position.set(0, aspect < 1 ? 3.4 : 3.2, aspect < 1 ? 13.6 : 12.6);
    baseCamY = aspect < 1 ? 3.4 : 3.2;
    baseCamZ = aspect < 1 ? 13.6 : 12.6;
    // The aim point sits below the chest line, so the champions lift in the
    // frame and their feet stay clear of the slot strip at the bottom.
    baseLookY = aspect < 1 ? 2.86 : 2.95;
    camera.lookAt(0, baseLookY, 0);
    camera.updateProjectionMatrix();
    const halfW = Math.tan(camera.fov * Math.PI / 360) * (camera.position.z - FIGHTER_Z) * aspect;
    // Four champions need a wider frame than a duel: the same spread would push
    // the partners out of shot.
    const four = fighters.length > 2;
    const stance = four ? (aspect >= 1.6 ? .70 : .60) : (aspect >= 1.6 ? .68 : .6);
    spread = Math.max(1.2, Math.min(9.5, halfW * stance));
    // A portrait phone has less width to spend, so the partner keeps more of
    // the pair's share and the pair does not fold into one body.
    mateOffset = aspect < 1 ? .88 : .66;
    mateZ = aspect < 1 ? 1.0 : .55;
    // Four champions at duel size would fill the terrace edge to edge, so a
    // team clash draws them smaller: every body, every beam and the gap
    // between the teams stay readable.
    const teamScale = four ? .78 : 1;
    fighters.forEach((f) => {
      if (!f) return;
      if (f.root.scale.x !== teamScale) f.root.scale.setScalar(teamScale);
      applySpread(f);
    });
  }

  // ---- Champion-select previews -----------------------------------------
  const previewViews = [];
  function fitPreview(v) {
    const w = Math.max(1, v.holder.clientWidth), h = Math.max(1, v.holder.clientHeight);
    if (w === v.w && h === v.h) return;
    v.w = w; v.h = h;
    v.pr.setSize(w, h, false);
    const aspect = w / h, dist = 6.9 * (aspect < 1.4 ? 1.24 : 1) * (v.bodyH / 3.9);
    v.cam.aspect = aspect;
    v.cam.position.set(0, v.bodyH * .5, dist);
    v.cam.lookAt(0, v.bodyH * .48, 0);
    v.cam.updateProjectionMatrix();
  }
  function buildPreviews() {
    [['p1PreviewCanvas', 0], ['p2PreviewCanvas', 1]].forEach(([canvasId, side]) => {
      const canvas = document.getElementById(canvasId);
      if (!canvas) return;
      const holder = canvas.parentElement;
      if (!holder) return;
      let pr;
      // Portrait canvases: native resolution with MSAA so the champion cards are
      // as crisp as the arena layer.
      try { pr = new THREE.WebGLRenderer({ alpha: true, antialias: true, stencil: false }); } catch (e) { return; }
      pr.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      pr.outputColorSpace = THREE.SRGBColorSpace;
      pr.toneMapping = THREE.ACESFilmicToneMapping;
      pr.toneMappingExposure = 1.08;
      pr.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
      holder.appendChild(pr.domElement);
      const sc = new THREE.Scene();
      sc.add(new THREE.HemisphereLight(0xffffff, 0x59677d, 2.0));
      const k = new THREE.DirectionalLight(0xffffff, 2.6); k.position.set(-2.5, 5, 4); sc.add(k);
      const cam = new THREE.PerspectiveCamera(34, 1, .1, 40);
      previewViews.push({ pr, sc, cam, holder, side, canvas, body: null, mixer: null, w: 0, h: 0, bodyH: 4.95, charId: null });
      // The painted champion stays on the card until the 3D body is in: an empty
      // card while a multi-megabyte model downloads reads as a broken screen.
      window.gshPreview3d = true;
    });
  }
  async function setPreviewCharacter(view, charId) {
    if (view.charId === charId) return;
    // Claim the slot immediately so a slower earlier download cannot win the race
    // and repaint an old champion over the one the player just picked.
    view.charId = charId;
    const asset = await loadCharacter(modelOf(charId));
    if (view.charId !== charId) return;
    if (view.body) view.sc.remove(view.body);
    const model = instantiate(asset, charId);
    model.rotation.y = view.side === 0 ? .5 : -.5;
    view.sc.add(model);
    view.body = model;
    view.charId = charId;
    // The real model is drawing now, so retire the painted stand-in.
    if (view.canvas) view.canvas.style.display = 'none';
    view.bodyH = lookOf(charId).height || asset.targetHeight;
    view.mixer = new THREE.AnimationMixer(model);
    if (asset.clips.length) {
      const idle = asset.clips.find((c) => /^idle$/i.test(c.name));
      const walk = asset.clips.find((c) => /walk/i.test(c.name));
      if (idle) view.mixer.clipAction(idle).play();
      else if (walk) {
        const a = view.mixer.clipAction(walk);
        a.play(); a.paused = true; a.time = walk.duration * .18;
      }
    }
    fitPreview(view);
  }

  // ---- Selection sync ----------------------------------------------------
  function currentIds() {
    try {
      if (typeof window.gshGetCharacters === 'function') return window.gshGetCharacters();
    } catch (_) { /* fall through */ }
    return ['giant', 'wizard'];
  }
  let fighterToken = 0;
  async function refreshFighters(ids) {
    const models = ids.map(modelOf);
    abortUnused(models);
    const same = fighters.length === ids.length && ids.every((id, i) => fighters[i] && fighters[i].charId === id);
    if (same) return;
    const token = ++fighterToken;
    let loaded;
    try { loaded = await Promise.all(models.map(loadCharacter)); } catch (e) {
      if (!e || e.name !== 'AbortError') console.error(e);
      return;
    }
    if (token !== fighterToken) return; // a newer selection already took over
    fighters.forEach((f) => { if (f) scene.remove(f.root); });
    fighters.length = 0;
    // Two ids are a duel (left, right); four are a 2 vs 2 (left lead, left
    // partner, right lead, right partner).
    const roles = ids.length > 2 ? [[1, 0, 1], [1, 1, 1], [-1, 0, 1], [-1, 1, 1]] : [[1, 0], [-1, 0]];
    ids.forEach((id, i) => { fighters[i] = makeFighter(i, id, loaded[i], roles[i]); });
    resize();
    // Build every shader before the first frame so the champions appear smoothly.
    try { renderer.compile(scene, camera); } catch (_) { /* compiled on first draw instead */ }
    window.gsh3dReady = true;
    window.gsh3dProgress = 1;
    prefetchOthers();
  }
  // Once the chosen fighters are on screen, quietly download the rest one at a
  // time, so picking any other champion later is instant.
  let prefetching = false;
  function prefetchOthers() {
    if (prefetching) return;
    prefetching = true;
    const queue = Object.keys(CHAR_FILES).filter((id) => !CHAR_FILES[id].build && !assets.has(id));
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 400));
    const next = () => {
      const id = queue.shift();
      if (!id) { prefetching = false; return; }
      if (assets.has(id)) { next(); return; }
      idle(() => loadCharacter(id, true).catch(() => {}).then(() => setTimeout(next, 150)), { timeout: 2500 });
    };
    setTimeout(next, 1200);
  }
  async function refreshAll() {
    const ids = currentIds();
    abortUnused(ids.map(modelOf));
    window.gsh3dError = null;
    await Promise.all(previewViews.map((v) => setPreviewCharacter(v, ids[v.side]).catch(() => {})));
    await refreshFighters(currentIds());
  }
  // Serialise refresh requests so two quick champion picks cannot interleave.
  let refreshQueue = Promise.resolve();
  window.gshRefresh3D = () => {
    refreshQueue = refreshQueue.then(refreshAll).catch((e) => console.error('3D refresh failed', e));
  };

  // Framing diagnostic: where the camera is, how wide the frame is and how far
  // apart the champions stand, so a knockdown can be checked against the edge.
  window.gsh3dCamera = () => ({
    camera: camera.position.toArray().map((n) => +n.toFixed(2)),
    aspect: +camera.aspect.toFixed(2), spread: +spread.toFixed(2), fallZoom: +fallZoom.toFixed(2),
    size: [renderer.domElement.clientWidth, renderer.domElement.clientHeight]
  });
  // Small diagnostic hook used while tuning the champion-select cards.
  window.gshFighterDebug = () => fighters.map((f) => ({
    charId: f.charId, modelId: f.modelId, scale: +f.model.scale.x.toFixed(4),
    rawHeight: +(f.rawHeight || 0).toFixed(3), bodyH: f.bodyH,
    posX: +f.model.position.x.toFixed(2), posY: +f.model.position.y.toFixed(3), posZ: +f.model.position.z.toFixed(2),
    hasRig: !!f.hasRig, pose: f.pose,
    visible: f.model.visible, clip: f.currentClip && f.currentClip.name
  }));
  // Diagnostic: world-space landmarks for the pose on screen right now, so a rig
  // that folds a fighter double or drives a hand through the floor shows up as a
  // number instead of a guess. fold = head height over the lower foot, in body
  // heights (a standing fighter is near 0.8); hand drop under 0 means clipping.
  window.gsh3dAudit = () => fighters.map((f) => {
    const look = {
      head: [/^Head$/i], hips: [/^Hips$/i, /pelvis/i],
      handL: [/^LeftHand$/i, /hand_L/i], handR: [/^RightHand$/i, /hand_R/i],
      footL: [/^LeftFoot$/i, /foot_L/i], footR: [/^RightFoot$/i, /foot_R/i]
    };
    const v = new THREE.Vector3();
    const at = {};
    for (const k in look) {
      const b = findBone(f.model, look[k]);
      if (!b) { at[k] = null; continue; }
      b.getWorldPosition(v);
      at[k] = [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)];
    }
    // A scanned statue has no joints to read, so its pose is measured from the
    // box it occupies plus the root transform the rigid acting writes.
    if (!f.hasRig) {
      const box = new THREE.Box3().setFromObject(f.model);
      at.head = [+((box.min.x + box.max.x) * .5).toFixed(3), +box.max.y.toFixed(3), +((box.min.z + box.max.z) * .5).toFixed(3)];
      at.footL = [+box.min.x.toFixed(3), +box.min.y.toFixed(3), +box.min.z.toFixed(3)];
      at.footR = [+box.max.x.toFixed(3), +box.min.y.toFixed(3), +box.max.z.toFixed(3)];
      at.hips = [+((box.min.x + box.max.x) * .5).toFixed(3), +((box.min.y + box.max.y) * .5).toFixed(3), +((box.min.z + box.max.z) * .5).toFixed(3)];
      at.handL = at.handR = null;
    }
    return {
      id: f.charId, pose: f.pose, bodyH: +f.bodyH.toFixed(2), hasRig: !!f.hasRig, at,
      root: [+f.model.position.x.toFixed(3), +f.model.position.y.toFixed(3), +f.model.position.z.toFixed(3)],
      rot: [+f.root.rotation.x.toFixed(3), +f.root.rotation.y.toFixed(3), +f.root.rotation.z.toFixed(3)],
      floor: +(f.floorY == null ? 0 : f.floorY).toFixed(3), plant: +(f.plant || 0).toFixed(3),
      down: +(f.fallTopple || 0).toFixed(2), clip: f.currentClip && f.currentClip.name
    };
  });
  // Every (champion, power) action, by name: the ruler the 70 moves can be
  // checked against without watching each round play out.
  window.gsh3dPowerMoves = () => {
    const out = {};
    Object.keys(POWER_ACTS).forEach((id) => {
      out[id] = Object.keys(POWER_ACTS[id]).map((power) => {
        const move = POWER_ACTS[id][power];
        // A fingerprint of the authored joint track: two actions with the same
        // signature would look the same, so the check can prove they do not.
        const sig = move.keys.map((k) => Object.keys(k.p || {}).sort()
          .map((b) => b + ':' + k.p[b].map((n) => n.toFixed(2)).join(',')).join('|')).join(';');
        return { power, name: move.name, keys: move.keys.length, sig };
      });
    });
    return out;
  };
  // The whole movelist, champion by champion: every special with its gesture,
  // the power it answers and a fingerprint of its joint track. Two moves that
  // shared a fingerprint would look the same, so this is the check the roster is
  // verified against instead of watching 72 actions play out.
  window.gsh3dSignatures = () => {
    const out = {};
    Object.keys(SIGNATURES).forEach((id) => {
      out[id] = Object.keys(SIGNATURES[id]).map((key) => {
        const move = SIGNATURES[id][key];
        const sig = move.keys.map((k) => Object.keys(k.p || {}).sort()
          .map((b) => b + ':' + k.p[b].map((n) => n.toFixed(2)).join(',')).join('|')).join(';');
        return { key, name: move.name, gesture: move.gesture, power: move.power, keys: move.keys.length, sig };
      });
    });
    return out;
  };
  // Which special a champion would throw for this power on this round. The page
  // uses it to name the move on the HUD before the rig plays it.
  window.gsh3dMoveFor = (charId, powerId, round) => signatureInfo(charId, powerId, round);

  // ---- Movelist contact sheet -------------------------------------------
  // One champion, all twelve specials, each frozen on its release beat and drawn
  // into a 4x3 grid. It drives the same signature table and the same rig as the
  // arena, so a folded joint, a fist through the chest or a leg that never leaves
  // the floor shows up exactly as it would mid-match. Debug only: the page calls
  // it from the console, it never runs during play.
  // One sheet view at a time, and its WebGL context is released when it is
  // replaced: eight sheets in a row used to open eight contexts, and the browser
  // evicting them is a visible hitch in the middle of a match.
  let sheetView = null;
  function closeSheet() {
    if (sheetView) {
      try { sheetView.renderer.dispose(); } catch (_) { /* already gone */ }
      if (sheetView.wrap && sheetView.wrap.parentNode) sheetView.wrap.remove();
      sheetView = null;
    }
    const stale = document.getElementById('gshMoveSheet');
    if (stale) stale.remove();
  }
  window.gsh3dMoveSheet = async (charId, opts = {}) => {
    const id = charId && SIGNATURES[charId] ? charId : 'giant';
    closeSheet();
    const asset = await loadCharacter(modelOf(id));
    const keys = Object.keys(SIGNATURES[id]);
    const cols = 4, rows = Math.ceil(keys.length / cols), cell = opts.cell || 420;
    const wrap = document.createElement('div');
    wrap.id = 'gshMoveSheet';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#070b12;display:flex;align-items:center;justify-content:center';
    const inner = document.createElement('div');
    inner.style.cssText = `position:relative;width:min(98vw,${((cols / rows) * 94).toFixed(1)}vh);aspect-ratio:${cols}/${rows}`;
    const cv = document.createElement('canvas');
    cv.width = cols * cell; cv.height = rows * cell;
    cv.style.cssText = 'width:100%;height:100%;display:block';
    inner.appendChild(cv);
    wrap.appendChild(inner);
    document.body.appendChild(wrap);

    const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false });
    r.setPixelRatio(1);
    r.setSize(cols * cell, rows * cell, false);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.12;
    const sc = new THREE.Scene();
    sc.background = new THREE.Color(0x0b111b);
    sc.environment = scene.environment;
    sc.add(new THREE.HemisphereLight(0xffffff, 0x59677d, 2.1));
    const kd = new THREE.DirectionalLight(0xfff4e2, 2.5); kd.position.set(-3, 7, 6); sc.add(kd);
    const kr = new THREE.DirectionalLight(0xb9dcff, 1.3); kr.position.set(4, 4, -4); sc.add(kr);

    const model = instantiate(asset, id);
    sc.add(model);
    const bodyH = lookOf(id).height || asset.targetHeight;
    const f = {
      model, charId: id, modelId: modelOf(id), hasRig: false, seed: 0, restOnly: true,
      modelBase: { x: model.position.x, y: model.position.y, z: model.position.z, rx: 0, ry: 0, rz: 0 },
      moveT: 0, plant: 0, floorY: null, pose: ''
    };
    buildRig(f);
    // Three-quarter view: a punch thrown at the camera is foreshortened into a
    // fist at the shoulder, so the sheet looks in from 28 degrees off the line.
    const cam = new THREE.PerspectiveCamera(32, 1, .1, 100);
    const az = .49, camDist = bodyH * 2.05;
    cam.position.set(Math.sin(az) * camDist, bodyH * .62, Math.cos(az) * camDist);
    cam.lookAt(0, bodyH * .50, 0);
    cam.updateProjectionMatrix();

    const point = (pats) => {
      const b = findBone(model, pats);
      return b ? b.getWorldPosition(new THREE.Vector3()) : null;
    };
    const dist = (a, b) => (a && b ? +a.distanceTo(b).toFixed(3) : null);
    const moves = [];
    r.setScissorTest(true);
    keys.forEach((key, i) => {
      const move = SIGNATURES[id][key];
      f.pose = 'mv:' + key;
      f.moveT = move.dur * .88;
      // Two passes so the eased buffers arrive at the key exactly.
      applyRig(f, f.pose, 0, .4);
      applyRig(f, f.pose, 0, .4);
      model.updateMatrixWorld(true);
      // Joint telemetry: how far the acting fist reaches from its own shoulder,
      // and how close it passes to the chest and head. A hand inside either is
      // the folded pose this sheet exists to catch.
      const hR = point([/^RightHand$|hand_r/i]), hL = point([/^LeftHand$|hand_l/i]);
      const sR = point([/^RightArm$|upperarm_R|upperarm_r/i]), sL = point([/^LeftArm$|upperarm_L|upperarm_l/i]);
      const head = point([/^Head$|head$/i]), chest = point([/^Spine2$|chest/i]);
      const footR = point([/^RightFoot$|foot_r|RightToeBase/i]);
      const footL = point([/^LeftFoot$|foot_l|LeftToeBase/i]);
      const col = i % cols, row = Math.floor(i / cols);
      const vx = col * cell, vy = (rows - 1 - row) * cell;
      r.setViewport(vx, vy, cell, cell);
      r.setScissor(vx, vy, cell, cell);
      r.render(sc, cam);
      moves.push({
        key, name: move.name, gesture: move.gesture,
        reach: Math.max(dist(hR, sR) || 0, dist(hL, sL) || 0),
        chest: Math.min(+((hR && chest ? hR.distanceTo(chest) : 9).toFixed(2)), +((hL && chest ? hL.distanceTo(chest) : 9).toFixed(2))),
        head: Math.min(+((hR && head ? hR.distanceTo(head) : 9).toFixed(2)), +((hL && head ? hL.distanceTo(head) : 9).toFixed(2))),
        // How high the higher foot sits, in body heights: a kick, a knee and a
        // stomp read as a lifted foot, and a straight zero means the leg slots
        // never moved at all.
        foot: +(Math.max(footR ? footR.y : 0, footL ? footL.y : 0) / bodyH).toFixed(2),
        // The eased acting angles actually on the shoulder and hip at this beat.
        armR: Array.from(f.curBuf.slice(SLOT_INDEX.armR * 3, SLOT_INDEX.armR * 3 + 3)).map((n) => +n.toFixed(2)),
        legR: Array.from(f.curBuf.slice(SLOT_INDEX.legR * 3, SLOT_INDEX.legR * 3 + 3)).map((n) => +n.toFixed(2))
      });
    });

    // Names over each cell, so the sheet reads like a move list.
    const labels = document.createElement('div');
    labels.style.cssText = 'position:absolute;inset:0';
    keys.forEach((key, i) => {
      const el = document.createElement('div');
      el.style.cssText = `position:absolute;left:${(i % cols) * 25}%;top:${(Math.floor(i / cols) * 100 / rows).toFixed(2)}%;width:25%;padding:.5em .6em;color:#cfe4ff;font:600 clamp(9px,1.05vw,18px)/1.2 ui-monospace,monospace;letter-spacing:.06em;text-shadow:0 1px 3px #000`;
      el.textContent = SIGNATURES[id][key].name;
      labels.appendChild(el);
    });
    inner.appendChild(labels);
    sheetView = { renderer: r, wrap };
    return {
      id, count: keys.length, moves,
      // Which rig slots the model actually answered to; an empty leg slot is why
      // a kick would draw as a standing pose.
      missing: RIG_SLOT_NAMES.filter((n, i) => !f.rigBones[i]),
      slots: RIG_SLOT_NAMES.map((n, i) => (f.rigBones[i] ? n + '=' + f.rigBones[i].name : n + '=')),
      axes: RIG_SLOT_NAMES.map((n, i) => (f.limbAxes && f.limbAxes[i]
        ? n + ':' + f.limbAxes[i].map((v) => v.toArray().map((x) => +x.toFixed(2)).join(',')).join(' | ')
        : null)).filter(Boolean)
    };
  };
  window.gsh3dMoveSheetHide = () => closeSheet();
  window.gshPreviewDebug = () => previewViews.map((v) => ({
    charId: v.charId, hasBody: !!v.body, w: v.w, h: v.h, bodyH: v.bodyH,
    frames: v.pr.info.render.frame,
    rect: v.pr.domElement.isConnected ? [v.pr.domElement.clientWidth, v.pr.domElement.clientHeight] : null
  }));

  const ro = new ResizeObserver(resize);
  ro.observe(host);
  buildPreviews();
  resize();

  // ---- Adaptive 3D resolution ------------------------------------------
  // The scene is a full-screen transparent layer over a full-screen 2D canvas, so
  // fill rate is the whole frame budget. One pixel-ratio step changes the number of
  // shaded pixels quadratically. The scaler steps down at once on a slow window and
  // creeps back up only after several fast ones, so it can never flap.
  // The scaler steps through SCALE_STEPS (declared with the pixel budget at
  // boot), and resize() re-derives the pixel ratio from the panel size on every
  // change, so a 4K screen and a laptop share one set of tiers.
  function applyRenderScale() { resize(); }
  window.gshSetQuality = (tier) => {
    qualityTier = Math.max(0, Math.min(2, Number(tier) || 0));
    applyRenderScale();
  };
  refreshAll().catch((e) => { console.error('Initial 3D load failed', e); window.gsh3dReady = false; window.gsh3dAnchors = null; });

  // ---- Render loop -------------------------------------------------------
  const clock = new THREE.Clock();
  let elapsed = 0;
  const handLocal = new THREE.Vector3(), handWorld = new THREE.Vector3();
  const propWorld = new THREE.Vector3(), propQuat = new THREE.Quaternion(), rootQuat = new THREE.Quaternion();
  const handY = new THREE.Vector3(), barrelAxis = new THREE.Vector3(0, 0, 1);
  const anchors = { p1: { x: 0, y: 0 }, p1m: { x: 0, y: 0 }, p2: { x: 0, y: 0 }, p2m: { x: 0, y: 0 } };

  const arenaScreenEl = document.getElementById('arenaScreen');
  const onArenaScreen = () => !!arenaScreenEl && !arenaScreenEl.classList.contains('hidden');

  let perfAcc = 0, perfFrames = 0, fastWindows = 0;
  let previewAcc = 0, sinceArenaRender = 0;
  // The panel's own frame interval, learned from the fastest frames it produces.
  // A fixed millisecond target made the scaler fight vsync: on a 60 Hz screen
  // every frame is 16.7 ms, so a 13.4 ms budget could never be met, the scale
  // ratcheted down to the floor and stayed there — soft models and no extra fps.
  let frameFloor = 1 / 60;
  // Highest scale step worth trying: after a step back, stop climbing past it for
  // a while, so resolution cannot oscillate every couple of seconds.
  let stepCeiling = SCALE_STEPS.length - 1, ceilingUntil = 0;
  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden) { clock.getDelta(); return; }
    const rawDt = clock.getDelta();
    elapsed += Math.min(rawDt, .05);

    // Only step and draw the arena while it is on screen. The champion-select
    // cards keep their own tiny canvases; the arena renderer costs nothing
    // while the player is on another screen.
    if (!onArenaScreen()) {
      if (previewViews.length) {
        const selectScreenEl = document.getElementById('selectScreen');
        if (selectScreenEl && !selectScreenEl.classList.contains('hidden')) {
          // Idle preview loops at ~16 fps: a standing pose reads the same and this
          // keeps the two extra WebGL contexts nearly free.
          previewAcc += rawDt;
          if (previewAcc >= 1 / 16) {
            const pdt = Math.min(previewAcc, .1);
            previewAcc = 0;
            for (const v of previewViews) {
              if (!v.body) continue;
              fitPreview(v);
              v.mixer.update(pdt);
              v.pr.render(v.sc, v.cam);
            }
          }
        }
      }
      return;
    }

    // Draw on every animation frame. The old 10 ms throttle was a hard 100 fps
    // ceiling that made a 120 Hz panel stutter between dropped frames; the
    // adaptive scaler below keeps the frame budget instead.
    const dt = Math.min(rawDt, .05);
    sinceArenaRender = rawDt;

    const state = window.gsh3dFrame;

    if (state && fighters[0] && fighters[1]) {
      const phase = state.phase || 'PICKING', timer = state.timer || 0, victory = phase === 'VICTORY';
      // Hit-stop: the page freezes its own clocks at the moment of impact and asks
      // the rig to do the same, so the champions hang dead still for a beat while
      // the screen shakes. A tiny tremble keeps it from looking like a dropped frame.
      const freeze = Math.max(0, Math.min(.4, state.hitStop || 0));
      const adt = freeze > 0 ? dt * .045 : dt;

      // Cinematic push-in while the powers grind together, plus a slow handheld
      // drift so the arena never looks like a frozen camera.
      const wantZoom = phase === 'CENTER_CLASH' || phase === 'SURGE_HIT' ? 1 : 0;
      cineZoom += (wantZoom - cineZoom) * Math.min(1, dt * 2.6);
      // A fallen champion lies a whole body long, so the camera eases back while
      // anyone is down (or being demoed) and the sprawl stays inside the frame.
      const demoFall = typeof window.gsh3dFallDemo === 'number' ? window.gsh3dFallDemo : null;
      const anyDown = demoFall !== null || victory
        || !!((state.p1 && state.p1.fall > .02) || (state.p2 && state.p2.fall > .02));
      fallZoom += ((anyDown ? 1 : 0) - fallZoom) * Math.min(1, dt * 2.4);
      camera.position.set(
        Math.sin(elapsed * .55) * .07 * (1 - cineZoom),
        baseCamY + cineZoom * .24 + fallZoom * .55 + Math.cos(elapsed * .47) * .045,
        baseCamZ - cineZoom * 1.3 + fallZoom * 5.0
      );
      camera.lookAt(0, baseLookY + cineZoom * .06 + fallZoom * .22, 0);
      // The hit-stop jolt: a small kick that settles as the freeze ends.
      if (freeze > 0) camera.position.x += Math.sin(elapsed * 90) * .02;
      // The page owns the cinematic tempo; read it here so both stay in sync.
      const DURS = state.durs || { charge: 1.85, travel: 1.28, draw: 1.15 };
      const FT = state.fallTimings || { stagger: .30, riseStart: 1.86, riseEnd: 2.55 };
      if (victory) {
        if (!fighters[0].wasVictory) fighters.forEach((f) => { f.victoryAt = elapsed; f.wasVictory = true; });
      } else if (fighters[0].wasVictory) {
        fighters.forEach((f) => { f.wasVictory = false; f.vDown = false; });
      }

      fighters.forEach((f, i) => {
        // Each body reads the beat of its own team's champion: the partner mirrors
        // the team's fall and hurt, but plays its own released power.
        const sideKey = f.toward === 1 ? 'p1' : 'p2';
        const qState = (f.rank === 1
          ? (state[sideKey + 'm'] || state[sideKey])
          : state[sideKey]) || {};
        // Debug hook: window.gsh3dFallDemo = <seconds since the blow> replays the
        // knockdown frozen at that instant, so the collapse can be judged beat by
        // beat without waiting for a match. Set it to null to hand control back.
        const q = demoFall === null ? qState : Object.assign({}, qState, {
          fallMax: (qState.fallMax || 3.95), fall: Math.max(.01, (qState.fallMax || 3.95) - demoFall)
        });
        const toward = f.toward;
        const sig = STYLES[f.charId] || STYLES[modelOf(f.charId)] || STYLES.warrior;
        const winner = state.winnerSide === (f.toward === 1 ? 1 : 2);
        let x = f.baseX, y = 0, rx = 0, rz = 0, ry = f.baseRot, pose = 'idle';
        // The knockdown and the recovery are clocked by the page's fall timer so
        // the authored limb track cannot slide out of step with the body's arc.
        let fallClock = -1, fallRate = 1;

        if (victory && winner) {
          // Champion's lap: crouch → leap → sprint at the fallen rival → air strike
          // → second leap → jog back → signature taunt, looping under the sparks.
          const vt = Math.max(0, elapsed - (f.victoryAt || elapsed));
          const t = vt % 6.2;
          const lap = sig.lap, jump = sig.jump;
          if (t < .42) {
            // Coil before the leap instead of a free-standing hop.
            pose = 'crouch';
            const k = ease(t / .42); y = -.13 * k * lap; rz = toward * .04 * k;
          } else if (t < 1.35) {
            const u = (t - .42) / .93, a = Math.sin(u * Math.PI);
            pose = 'fly'; y = a * .92 * jump; rz = -toward * .06 * a;
            x += toward * .14 * ease(Math.min(1, u * 1.8)) * lap;
          } else if (t < 2.5) {
            const u = ease((t - 1.35) / 1.15);
            pose = 'run'; x += toward * (.14 + 1.00 * u) * lap;
            y = Math.abs(Math.sin(elapsed * 13)) * .09; rz = -toward * .09 * u;
          } else if (t < 3.16) {
            const u = (t - 2.5) / .66;
            pose = 'strike'; x += toward * (1.14 - .34 * ease(u)) * lap;
            y = Math.max(0, Math.sin(u * Math.PI)) * .06; rz = -toward * .05;
          } else if (t < 4.06) {
            const u = (t - 3.16) / .90, a = Math.sin(u * Math.PI);
            pose = 'fly'; x += toward * .80 * lap; y = a * .64 * jump; rz = toward * .05 * a;
          } else if (t < 5.02) {
            const u = ease((t - 4.06) / .96);
            pose = 'run'; x += toward * .80 * lap * (1 - u);
            y = Math.abs(Math.sin(elapsed * 13)) * .09; rz = -toward * .09 * (1 - u);
          } else {
            pose = 'celebrate';
            const b = Math.sin(elapsed * 3.1);
            y = Math.max(0, b) * .05; rz = toward * .03 * b; x += toward * .06;
            if (sig.taunt === 'spin') ry = f.baseRot + (elapsed * 2.4) % (Math.PI * 2);
            else if (sig.taunt === 'roar') { rz += toward * .10 * Math.abs(Math.sin(elapsed * 2.2)); y += Math.abs(Math.sin(elapsed * 2.6)) * .03; }
            else if (sig.taunt === 'march') { y += Math.abs(Math.sin(elapsed * 6)) * .05; }
            else if (sig.taunt === 'lurch') { ry = f.baseRot + Math.sin(elapsed * 1.3) * .18; x += toward * Math.sin(elapsed * 1.3) * .10; }
            else if (sig.taunt === 'fly') { y += Math.abs(Math.sin(elapsed * 1.7)) * .22 * jump; rz += -toward * .05; }
          }
        } else if (victory) {
          const vt = Math.max(0, elapsed - (f.victoryAt || elapsed));
          // A champion already on the floor from the final blow stays there.
          if (f.pose === 'fall' || f.pose === 'crawl') f.vDown = true;
          const kd = f.vDown ? 1 : ease(clamp(vt / .85, 0, 1));
          const koV = KO[f.modelId] || KO.warrior;
          pose = 'down';
          y = .03 + .02 * kd;
          // Thrown away from the winner and laid out — on the back, or face down
          // for the champions who land that way.
          x -= toward * (f.vDown ? .26 + koV.fly + koV.slide : .62) * kd;
          rx = (f.vDown ? (koV.front ? 1.36 : -1.4) : -1.12) * kd;
          if (kd >= 1) rx += Math.sin(elapsed * 1.3) * .012;
        } else if ((q.fall || 0) > .02) {
          // Full knockdown, acted per champion: the hit jolts the body, it is
          // thrown (a heavy topple, a spinning fall, a backflip, a flight across
          // the terrace), slams and slides, lies stunned, crawls clear, and gets
          // back up in its own way. Clocked by the page's fall timer so the limb
          // tracks never drift from the body's arc.
          const ko = KO[f.modelId] || KO[f.charId] || KO.warrior;
          const since = Math.max(0, (q.fallMax || state.fallMax || 3.95) - (q.fall || 0));
          const lieEnd = FT.lieEnd || (FT.riseStart - .9), riseStart = FT.riseStart, riseEnd = FT.riseEnd;
          const face = ko.front ? 1 : -1;            // -1 lands on the back, +1 face down
          const LIE = 1.44 * ko.lie;
          const H = f.bodyH || 2.9;
          if (since < FT.stagger) {
            // The blow lands: a hard snap backwards, then the knees start to go.
            pose = 'hurt';
            const u = since / FT.stagger;
            const snap = Math.sin(clamp(u / .35, 0, 1) * Math.PI * .5);
            const amt = sig.recoil;
            x -= toward * (.10 + .26 * snap) * amt;
            y = Math.sin(u * Math.PI) * .05 * ko.lift * 2 + Math.sin(elapsed * 46) * .012 * (1 - u);
            rz = toward * .2 * snap * amt * ko.twist;
            rx = -.22 * snap * ko.whip;
            ry = f.baseRot - toward * .18 * snap * amt;
          } else if (since < lieEnd) {
            const t = since - FT.stagger;
            const air = ko.air;                      // seconds in the air
            const g = Math.pow(clamp(t / air, 0, 1), ko.heavy ? 2.2 : 1.6);
            const arc = Math.sin(clamp(t / air, 0, 1) * Math.PI);
            const impact = clamp((t - air) / .2, 0, 1);
            const slide = ease(clamp((t - air) / .45, 0, 1));
            const rest = clamp((t - air - .25) / .4, 0, 1);
            pose = 'fall';
            fallClock = t;
            if (f.fallDur == null) f.fallDur = ((MOVES[f.modelId] || MOVES.warrior).fall || {}).dur || 1.15;
            fallRate = f.fallDur / Math.max(.5, air + .2);
            f.fallTopple = clamp(t / (air * .6), 0, 1);
            // Thrown away from the rival and up, then down onto the terrace.
            x -= toward * (.26 + ko.fly * g + ko.slide * slide);
            y = arc * ko.lift * H * .18 - .02 * (1 - g) * (t < .15 ? 1 : 0);
            rx = face * LIE * g;
            // Signature flourishes in the air.
            if (ko.flip) {
              // Backflip about the hips, not the heels, so the head clears the floor.
              const fa = TAU * ease(clamp(t / air, 0, 1));
              rx -= fa;
              y += H * .5 * (1 - Math.cos(fa));
            }
            if (ko.spin) ry = f.baseRot + toward * TAU * ease(clamp(t / air, 0, 1)); // pirouette fall
            else ry = f.baseRot - toward * .1 * (1 - g);
            rz = toward * .12 * arc * ko.twist;
            if (impact > 0) {
              // Slam: one bounce off the shoulders (or chest), bigger for the heavies.
              const hit = Math.sin(impact * Math.PI) * (1 - impact * .4);
              rx = face * (LIE + .1 * hit * ko.bounce);
              if (ko.flip) rx -= TAU;
              if (ko.spin) ry = f.baseRot + toward * TAU;
              y = .07 * hit * ko.bounce;
            }
            if (rest > 0) {
              // Stunned on the floor: chest heaving, a small twitch.
              rx += face * Math.sin(elapsed * 1.6 + f.seed) * .016 * rest;
              rz = Math.sin(elapsed * 1.1 + f.seed) * .02 * rest;
              y = .012;
            }
          } else if (since < riseStart) {
            // Crawl clear of the rival before trying to stand: on the elbows
            // scooting backwards, or on hands and knees, at the champion's pace.
            pose = 'crawl';
            const t = since - lieEnd, win = Math.max(.3, riseStart - lieEnd);
            fallClock = t; fallRate = ko.crawl.rate;
            f.fallTopple = 1;
            const ease0 = ease(clamp(t / .3, 0, 1));
            const steps = t * ko.crawl.rate;
            const stepPhase = steps % 1;
            const prog = (Math.floor(steps) + ease(stepPhase)) / Math.max(1, win * ko.crawl.rate);
            const bob = Math.sin(stepPhase * Math.PI);
            const prop = ko.crawl.prop;               // how far the chest lifts off the floor
            x -= toward * (.26 + ko.fly + ko.slide + ko.crawl.dist * prog);
            rx = face * (LIE - prop * ease0) + face * bob * .04;
            if (ko.flip) rx -= TAU;
            ry = (ko.spin ? f.baseRot + toward * TAU : f.baseRot) + Math.sin(steps * Math.PI) * .08;
            rz = Math.sin(steps * Math.PI) * .06 * ko.twist;
            y = .04 * ease0 + bob * .03;
          } else {
            // Up again: plant, push, hips over the front knee, stand — the heavy
            // ones in slow beats, the acrobats spring straight up.
            const span = Math.max(.2, (riseEnd - riseStart) * ko.rise);
            const u = clamp((since - riseStart) / span, 0, 1);
            pose = 'getup';
            fallClock = (since - riseStart) / ko.rise;
            fallRate = 1;
            f.fallTopple = 0;
            const from = LIE - ko.crawl.prop;
            const roll = knot(u, [0, .2, .45, .7, .88, 1], [from, from * .86, from * .55, from * .22, -.03, 0]);
            const push = Math.sin(clamp(u / .62, 0, 1) * Math.PI);
            rx = face * roll;
            if (ko.flip) rx -= TAU;
            const spring = ko.kip ? Math.sin(clamp((u - .25) / .6, 0, 1) * Math.PI) * H * .12 : 0;
            y = push * .055 + spring - (1 - ease(u)) * .01;
            x -= toward * (.26 + ko.fly + ko.slide + ko.crawl.dist) * (1 - ease(clamp((u - .2) / .8, 0, 1)) * .55);
            rz = toward * .06 * (1 - knot(u, [0, .45, 1], [1, .48, 0]));
            ry = (ko.spin ? f.baseRot + toward * TAU : f.baseRot) - toward * .06 * (1 - ease(u));
            if (u >= 1) {
              // Back on the feet: shake it off and square up again.
              const after = since - riseStart - span;
              const sh = Math.exp(-after * 3) * Math.sin(after * 14);
              rz += sh * .05; y += Math.abs(sh) * .02;
              pose = 'idle';
            }
          }
        } else if ((q.hurt || 0) > .02) {
          pose = 'hurt';
          const amt = clamp((q.hurt || 0) / 1.2, 0, 1) * sig.recoil;
          x -= toward * (.10 + .18 * amt); y = Math.sin(elapsed * 42) * .012 * amt;
          rz = toward * .13 * amt; ry = f.baseRot - toward * .10 * amt;
        } else if (phase === 'CHARGING') {
          // Both fighters coil back and channel power into their raised fists.
          // Wind-up, then coil: the last quarter sinks into a crouch so the
          // release has somewhere to come from.
          const t = clamp(timer / DURS.charge, 0, 1), gather = ease(t);
          const coil = clamp((t - .7) / .3, 0, 1);
          pose = coil > .2 ? 'crouch' : 'charge';
          x -= toward * (.16 * gather + .1 * ease(coil)) * sig.lean;
          y = Math.sin(elapsed * 22) * .014 * gather - .06 * ease(coil);
          rz = toward * .055 * gather * sig.lean; ry = f.baseRot + toward * .03 * gather;
        } else if (phase === 'SURGE_HIT' && state.applied) {
          // The winner stays thrown forward while the power is still landing.
          pose = 'thrust';
          const ss = clamp(state.surge || 0, 0, 1);
          x += toward * (.3 + .3 * ss); y = Math.max(0, Math.sin(elapsed * 2.6)) * .012;
        } else if (phase === 'TRAVEL_TO_CENTER' || phase === 'CENTER_CLASH' || phase === 'SURGE_HIT') {
          // Release: both fighters thrust forward and stay locked in the clash.
          // At the centre each champion braces in its own posture instead of
          // replaying its attack swing.
          pose = phase === 'CENTER_CLASH' ? 'clash' : 'thrust';
          const push = ease(phase === 'TRAVEL_TO_CENTER' ? clamp(timer / DURS.travel, 0, 1) : 1);
          x += toward * .58 * push * sig.lunge; y = Math.max(0, Math.sin(push * Math.PI)) * .05;
          rz = -toward * .11 * push; ry = f.baseRot + toward * .06 * push;
          // Both champions brace into the deadlock: the strain shows as a tremble
          // that grows until the breakthrough fires.
          if (phase === 'CENTER_CLASH') {
            const strain = Math.min(1, timer / 1.2);
            x += toward * Math.sin(elapsed * 27) * .022 * strain;
            rz += Math.sin(elapsed * 21) * .016 * strain;
            y += Math.abs(Math.sin(elapsed * 17)) * .012 * strain;
          }
        } else if (phase === 'DRAW_PULSE') {
          pose = 'recoil';
          const t = ease(clamp(timer / DURS.draw, 0, 1));
          x -= toward * .34 * t; rz = toward * .14 * t;
        } else {
          const b = Math.sin(elapsed * 1.9 + f.seed);
          y = Math.max(0, b) * .014; ry = f.baseRot + toward * .03 * b;
        }


        // Each released power plays the champion's own signature special: the
        // wind-up through the charge, the release as the two travel in, and the
        // follow-through held through the clash. Three specials are bound to
        // every power and the round picks one, so the same power is a different
        // technique on the next exchange instead of a looping animation.
        // A champion who is on the floor is not attacking any more. The released
        // power used to keep the signature pose on screen through the whole
        // aftermath, so the loser stood in a frozen wind-up instead of falling.
        const knocked = (q.fall || 0) > .02;
        const powerId = knocked ? null : q.power;
        if (powerId && (phase === 'CHARGING' || phase === 'TRAVEL_TO_CENTER' || phase === 'CENTER_CLASH' || phase === 'SURGE_HIT')) {
          const sigId = pickSignature(f.modelId, powerId, state.exchange || state.round);
          const sig = sigId && SIGNATURES[f.modelId] && SIGNATURES[f.modelId][sigId];
          if (sig) { pose = 'mv:' + sigId; f.moveName = sig.name; }
          else if ((POWER_ACTS[f.modelId] || {})[powerId]) {
            pose = 'pw:' + powerId;
            f.moveName = POWER_ACTS[f.modelId][powerId].name;
          } else f.moveName = null;
        } else f.moveName = null;

        // Debug hook: pin a pose so the acting can be inspected without playing
        // a match. window.gshForcedPose = { p1: 'crouch', p2: 'fly' }
        if (window.gshForcedPose) {
          const forced = window.gshForcedPose[i === 0 ? 'p1' : 'p2'];
          if (forced) pose = forced;
        }

        // Aerial specials need the floor to leave: the backflip kick and the dive
        // only read as those moves if the whole body lifts and pitches with them.
        // The lift rides the same u the rig samples, so take-off, strike and
        // landing stay locked to the beats instead of drifting apart.
        const sigNow = pose.startsWith('mv:') ? ((SIGNATURES[f.modelId] || {})[pose.slice(3)] || null) : null;
        if (sigNow && sigNow.air) {
          const u = clamp(f.moveT / sigNow.dur, 0, 1);
          const rise = ease(clamp((u - .18) / .26, 0, 1));
          const fall = ease(clamp((u - .74) / .24, 0, 1));
          const arc = rise * (1 - fall);
          y += arc * f.bodyH * (sigNow.air.lift || .6);
          rx += arc * (sigNow.air.pitch || 0);
        }

        // Every action starts exactly once per pose so attack, hurt and fall read cleanly.
        if (pose !== f.pose) {
          // Charge from a standing base: freezing a deep crouch frame of the baked
          // GroundSlam made the giant and knight fold to half height mid-attack.
          if (pose === 'charge') setPose(f, f.idle || f.walk, f.idle ? null : .18);
          else if (pose === 'thrust') setActionLoop(f, f.attack || f.special, .45);
          else if (pose === 'clash') setActionLoop(f, f.special || f.attack, .28);
          else if (pose === 'hurt') setAction(f, f.hit, .55);
          // The knockdown is authored joint by joint: no baked clip plays under
          // it. `death` used to match the GroundSlam animation on this cast, so
          // the champion folded into a crouch and hung in the air while the root
          // was already tipping him over. An empty clip leaves the bind pose as
          // the base, which is the only pose the authored fall can rely on.
          else if (pose === 'fall' || pose === 'down' || pose === 'crawl') setStill(f);
          else if (pose === 'getup') setPose(f, f.idle || f.walk, f.idle ? null : .22);
          else if (pose === 'recoil') setAction(f, f.hit, .55);
          else if (pose === 'run') setPose(f, f.run || f.walk, null);
          else if (pose === 'jump') setAction(f, f.jump || f.kick || f.attack, .40);
          else if (pose === 'fly') setAction(f, f.jump || f.kick || f.attack, .26);
          else if (pose === 'crouch') setPose(f, f.idle || f.walk, f.idle ? null : .10);
          else if (pose === 'strike') setAction(f, f.attack || f.special, .55);
          else if (pose === 'celebrate') setPose(f, f.win || f.walk, f.win ? null : .20);
          else setPose(f, f.idle || f.walk, f.idle ? null : .18);
          f.pose = pose;
          f.moveT = 0;
        }

        x = clamp(x, -8, 8);
        // Ease the placed root so phase changes never snap the whole fighter.
        const kRoot = 1 - Math.exp(-adt * 13);
        // Flips and pirouettes end a full turn away from where they started:
        // keep the eased angles within half a turn of the target so the body
        // never unwinds backwards afterwards.
        while (ry - f.sRy > Math.PI) f.sRy += TAU;
        while (f.sRy - ry > Math.PI) f.sRy -= TAU;
        while (rx - f.sRx > Math.PI) f.sRx += TAU;
        while (f.sRx - rx > Math.PI) f.sRx -= TAU;
        f.sX += (x - f.sX) * kRoot;
        f.sY += (y - f.sY) * kRoot;
        f.sRz += (rz - f.sRz) * kRoot;
        f.sRx += (rx - f.sRx) * kRoot;
        f.sRy += (ry - f.sRy) * Math.min(1, kRoot * .85);
        f.root.position.set(f.sX, f.sY, f.baseZ == null ? FIGHTER_Z : f.baseZ);
        f.root.rotation.set(f.sRx, f.sRy, f.sRz);
        if (f.shadow) {
          // The blob is a child of the root, so cancel the root's rotation and
          // re-place it at the floor point: a fallen body needs its shadow on the
          // terrace, not hanging in the air with it.
          SHADOW_Q.copy(f.root.quaternion).invert();
          f.shadow.quaternion.copy(SHADOW_Q).multiply(PLANE_Q);
          f.shadow.position.set(0, .014 - f.sY, 0).applyQuaternion(SHADOW_Q);
          const lie = Math.min(1, Math.abs(rx) / 1.4 + Math.abs(rz) / 1.5);
          const sc = 1 + lie * .4;
          f.shadow.scale.set(sc, sc * .92, sc);
          f.shadow.material.opacity = .9 - lie * .3;
        }
        if (freeze > 0) {
          f.root.position.x += Math.sin(elapsed * 130 + f.seed) * .022;
          f.root.position.y += Math.cos(elapsed * 105 + f.seed) * .012;
        }
        f.mixer.update(adt);
        f.moveT = pose === f.pose ? f.moveT + adt : 0;
        if (fallClock >= 0) f.moveT = fallClock * fallRate;
        applyRig(f, pose, elapsed, adt);
        // Only the fighter carrying a prop needs its children's world matrices
        // before the render. Every other champion was walked twice per frame (once
        // here, once by the renderer) for nothing; the root matrix alone is enough
        // to place the fist anchor below.
        f.root.updateWorldMatrix(false, false);
        if (f.prop) f.model.updateMatrixWorld(true);

        if (f.prop && f.propBone) {
          f.propBone.getWorldPosition(propWorld);
          f.root.worldToLocal(propWorld);
          f.prop.position.copy(propWorld);
          f.prop.position.y += f.bodyH * .03;
          // The rifle rides along the hand's own axis, so raising the arm aims it.
          f.propBone.getWorldQuaternion(propQuat);
          handY.set(0, 0, 1).applyQuaternion(propQuat).normalize();
          f.root.getWorldQuaternion(rootQuat).invert();
          handY.applyQuaternion(rootQuat);
          f.prop.quaternion.setFromUnitVectors(barrelAxis, handY);
        }

        // Publish each fist's screen position so powers launch from the real gauntlets.
        const bodyScale = f.bodyH / 2.9;
        handLocal.set(toward * .18 * bodyScale, 1.92 * bodyScale, .62 * bodyScale);
        // Reuse the published anchor objects: a fresh {x,y} pair per fighter per
        // frame is small, but it is still steady garbage on a 60-120 Hz loop.
        handWorld.copy(handLocal).applyMatrix4(f.root.matrixWorld).project(camera);
        const anchor = f.toward === 1
          ? (f.rank === 1 ? anchors.p1m : anchors.p1)
          : (f.rank === 1 ? anchors.p2m : anchors.p2);
        anchor.x = clamp(handWorld.x * .5 + .5, 0, 1);
        anchor.y = clamp(-handWorld.y * .5 + .5, 0, 1);
      });
      window.gsh3dAnchors = anchors;
    }

    // Keep the layer honest about its own cost, measured against the panel rather
    // than a guess: a window that overruns the refresh steps the scale down, a
    // long run of clean windows earns one step back up to the last good value.
    perfAcc += dt; perfFrames += 1;
    if (perfFrames >= 24) {
      const avg = perfAcc / perfFrames;
      // Learn the refresh from the window average, not a single delta: one stray
      // fast frame from a timer glitch would otherwise pin the floor at a few
      // milliseconds and drag the resolution down for the rest of the match.
      if (avg < frameFloor * .96) frameFloor += (avg - frameFloor) * .5;
      else frameFloor += (avg - frameFloor) * .0006;
      frameFloor = Math.max(1 / 240, Math.min(1 / 30, frameFloor));
      const budget = frameFloor;
      perfAcc = 0; perfFrames = 0;
      if (avg > budget * 1.45 && scaleStep > 0) {
        // Only a genuinely blown budget gives up a step, and two at once only when
        // the GPU is far past it: the model detail matters more than a few frames.
        scaleStep = Math.max(0, scaleStep - (avg > budget * 2.6 ? 2 : 1));
        stepCeiling = scaleStep;
        ceilingUntil = elapsed + 25;
        fastWindows = 0; applyRenderScale();
      } else if (avg < budget * 1.18) {
        fastWindows += 1;
        if (fastWindows >= 4) {
          fastWindows = 0;
          if (elapsed > ceilingUntil) stepCeiling = SCALE_STEPS.length - 1;
          if (scaleStep < Math.min(stepCeiling, SCALE_STEPS.length - 1)) {
            scaleStep += 1; applyRenderScale();
          }
        }
      } else {
        fastWindows = 0;
      }
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
})();
