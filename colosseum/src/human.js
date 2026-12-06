// A real 3D human with a procedural skeleton: pelvis, spine, neck, head, two-bone IK arms and legs (3D, with pole vectors),
// planted-foot gait (feet are fixed on the ground during stance and the cycle is driven by distance travelled, so nothing slides),
// pelvis bob / sway / rotation with counter-rotating shoulders, weight shift, breathing, blinking, eyes that look at the job.
// Character space: +y up, +z forward, +x = the character's LEFT. Root sits at the ground under the feet midpoint.
import * as THREE from 'three';
import {linenTexture, jarTexture, woodTextures} from './tex.js';

const V3 = THREE.Vector3, Qt = THREE.Quaternion;
const TH = 0.43, SHN = 0.41, UA = 0.29, FA = 0.26, FOOT_H = 0.075;   // thigh, shin, upper arm, forearm
const Y = new V3(0, 1, 0);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sstep = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;

const gc = new Map();
const G = (key, f) => { if (!gc.has(key)) gc.set(key, f()); return gc.get(key); };
const sphere = () => G('sph', () => new THREE.SphereGeometry(1, 20, 14));
const tube = (rt, rb) => G(`tb${rt}_${rb}`, () => { const g = new THREE.CylinderGeometry(rt, rb, 1, 16, 1); g.translate(0, 0.5, 0); return g; });

const mc = new Map();
const MAT = (key, f) => { if (!mc.has(key)) mc.set(key, f()); return mc.get(key); };
const std = (color, rough = 0.6, extra = {}) => MAT(`std${color}${rough}${JSON.stringify(extra)}`, () => new THREE.MeshStandardMaterial({color, roughness: rough, metalness: 0, ...extra}));

function mk(geo, mat, parent, {cast = true, recv = true} = {}) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m; }
const _d = new V3();
function place(m, a, b) { _d.subVectors(b, a); const L = _d.length() || 1e-4; m.position.copy(a); m.quaternion.setFromUnitVectors(Y, _d.multiplyScalar(1 / L)); m.scale.set(1, L, 1); }

// two-bone IK: shoulder/hip S, target T, bone lengths A,B, elbow/knee pole hint (direction). Writes the joint into E and the end into H.
const _n = new V3(), _p = new V3();
function ik(S, T, A, B, hint, E, H) {
  _n.subVectors(T, S); const d = _n.length() || 1e-4; _n.multiplyScalar(1 / d);
  const dm = clamp(d, Math.abs(A - B) + 0.01, A + B - 0.004);
  const a = (A * A + dm * dm - B * B) / (2 * dm), h = Math.sqrt(Math.max(A * A - a * a, 0));
  _p.copy(hint); _p.addScaledVector(_n, -_p.dot(_n)); if (_p.lengthSq() < 1e-6) _p.set(0, 0, 1); _p.normalize();
  E.copy(S).addScaledVector(_n, a).addScaledVector(_p, h); H.copy(S).addScaledVector(_n, dm);
  return d - dm;   // shortfall: > 0 means the target was out of reach
}

// ---- gait: foot position in the body frame for a cycle phase (0..1). Stance: the foot slides back at body speed (planted); swing: arcs forward.
export function gaitFoot(phi, a, duty, lift) {
  const p = ((phi % 1) + 1) % 1;
  if (p < duty) { const u = p / duty; return {z: a * (1 - 2 * u), y: 0, pitch: u < 0.1 ? -0.3 * (1 - u / 0.1) : u > 0.72 ? 0.7 * sstep((u - 0.72) / 0.28) : 0}; }
  const u = (p - duty) / (1 - duty), e = u * u * (3 - 2 * u);
  return {z: -a + 2 * a * e, y: lift * Math.sin(Math.PI * u) ** 0.8, pitch: lerp(0.55, -0.3, sstep(u * 1.15))};
}

export function makeHuman(o = {}) {
  const {skin = '#b07a52', wig = 'short', wigColor = '#15100d', kilt = '#f2e9d2', build = 1, height = 1, seed = 1, collar = false, headcloth = null, tan = 0, tunic = null, shoes = false} = o;
  const SC = 0.93 * height;
  const root = new THREE.Group(); root.scale.setScalar(SC);
  const skinM = std(skin, 0.58), skinD = std(new THREE.Color(skin).multiplyScalar(0.72).getStyle(), 0.6);
  const P = {};   // parts
  const body = new THREE.Group(); root.add(body);

  const torsoGeo = G('torso', () => new THREE.LatheGeometry([[0.0, -0.07], [0.115, -0.06], [0.13, 0.0], [0.133, 0.08], [0.148, 0.18], [0.172, 0.29], [0.194, 0.385], [0.196, 0.44], [0.17, 0.495], [0.1, 0.53], [0.0, 0.54]].map(([r, y]) => new THREE.Vector2(r, y)), 36));
  P.pelvis = mk(sphere(), skinM, body); P.torso = mk(torsoGeo, skinM, body);
  P.pecL = mk(sphere(), skinM, body); P.pecR = mk(sphere(), skinM, body); P.trap = mk(sphere(), skinM, body);
  P.neck = mk(tube(0.046, 0.052), skinM, body);
  P.sh = [mk(sphere(), skinM, body), mk(sphere(), skinM, body)];
  P.ua = [mk(tube(0.037, 0.052), skinM, body), mk(tube(0.037, 0.052), skinM, body)];
  P.el = [mk(sphere(), skinM, body), mk(sphere(), skinM, body)];
  P.fa = [mk(tube(0.03, 0.037), skinM, body), mk(tube(0.03, 0.037), skinM, body)];
  P.hand = [new THREE.Group(), new THREE.Group()]; P.fing = [[], []];
  P.hand.forEach((hg, i) => { body.add(hg); const palm = mk(sphere(), skinM, hg); palm.scale.set(0.036, 0.046, 0.021);
    for (let k = 0; k < 4; k++) { const f1 = new THREE.Group(); f1.position.set(-0.0255 + k * 0.017, 0.04, 0); hg.add(f1); const a = mk(tube(0.0085, 0.0095), skinM, f1); a.scale.y = 0.03; const f2 = new THREE.Group(); f2.position.y = 0.03; f1.add(f2); const b = mk(tube(0.0075, 0.0085), skinM, f2); b.scale.y = 0.026; P.fing[i].push([f1, f2]); }
    const th = new THREE.Group(); th.position.set(i ? -0.03 : 0.03, 0.0, 0.012); th.rotation.z = i ? 0.7 : -0.7; hg.add(th); const t1 = mk(tube(0.0095, 0.011), skinM, th); t1.scale.y = 0.03; const t2 = new THREE.Group(); t2.position.y = 0.03; th.add(t2); const t2m = mk(tube(0.008, 0.0095), skinM, t2); t2m.scale.y = 0.025; P.fing[i].push([th, t2]); });
  P.th = [mk(tube(0.05, 0.085), skinM, body), mk(tube(0.05, 0.085), skinM, body)];
  P.kn = [mk(sphere(), skinM, body), mk(sphere(), skinM, body)];
  P.sk = [mk(tube(0.034, 0.05), skinM, body), mk(tube(0.034, 0.05), skinM, body)];
  P.calf = [mk(sphere(), skinM, body), mk(sphere(), skinM, body)];
  P.foot = [new THREE.Group(), new THREE.Group()];
  const footM = shoes ? std('#5a3d2a', 0.7) : skinD;
  for (const f of P.foot) { body.add(f); const fb = mk(new THREE.BoxGeometry(0.08, 0.05, 0.17), footM, f); fb.position.set(0, -0.045, 0.045); const toe = mk(sphere(), footM, f); toe.scale.set(0.043, 0.026, 0.05); toe.position.set(0, -0.056, 0.125); const heel = mk(sphere(), footM, f); heel.scale.set(0.04, 0.034, 0.04); heel.position.set(0, -0.045, -0.035); }

  // kilt (shendyt): pleated linen skirt + stiff triangular front + waistband
  const kiltG = new THREE.Group(); body.add(kiltG);
  const lin = linenTexture(); lin.repeat.set(2, 1);
  const kiltM = new THREE.MeshStandardMaterial({color: kilt, map: lin, roughness: 0.9, side: THREE.DoubleSide});
  const k1 = mk(new THREE.CylinderGeometry(0.192, 0.245, 0.44, 32, 1, true), kiltM, kiltG); k1.position.y = -0.17;
  const kf = mk(new THREE.BoxGeometry(0.17, 0.36, 0.022), kiltM, kiltG); kf.position.set(0, -0.2, 0.245); kf.rotation.x = 0.16;
  const kb = mk(new THREE.CylinderGeometry(0.2, 0.2, 0.055, 28, 1, true), std('#e9dcbb', 0.8, {side: THREE.DoubleSide}), kiltG); kb.position.y = 0.06;

  let tunTorso = null, sleeves = [];
  if (tunic) { const tm = new THREE.MeshStandardMaterial({color: tunic, map: lin, roughness: 0.93});
    tunTorso = mk(torsoGeo, tm, body); sleeves = [mk(tube(0.058, 0.066), tm, body), mk(tube(0.058, 0.066), tm, body)];
    k1.geometry = new THREE.CylinderGeometry(0.205, 0.255, 0.46, 32, 1, true); k1.position.y = -0.2; k1.material = tm; kf.visible = false; kb.material = std('#4a3020', 0.75, {side: THREE.DoubleSide}); kb.scale.set(1.04, 1.1, 1.04);
    P.sh.forEach((m) => { m.material = tm; }); P.pecL.visible = P.pecR.visible = false; }
  // head
  const head = new THREE.Group(); body.add(head);
  const sk = mk(sphere(), skinM, head); sk.scale.set(0.088, 0.106, 0.098);
  const jaw = mk(sphere(), skinM, head); jaw.scale.set(0.07, 0.064, 0.076); jaw.position.set(0, -0.066, 0.026);
  const nose = mk(sphere(), skinM, head); nose.scale.set(0.017, 0.032, 0.024); nose.position.set(0, -0.016, 0.098); nose.rotation.x = -0.35;
  const eyes = [];
  for (const s of [1, -1]) {
    const e = new THREE.Group(); e.position.set(s * 0.036, 0.018, 0.081); head.add(e);
    const kohl = mk(sphere(), std('#120c0a', 0.5), e, {cast: false}); kohl.scale.set(0.021, 0.0105, 0.01); kohl.position.z = 0.002;
    const wh = mk(sphere(), std('#f3efe6', 0.35), e, {cast: false}); wh.scale.set(0.0145, 0.0085, 0.01); wh.position.z = 0.004;
    const ir = mk(sphere(), std('#1a0f0a', 0.25), e, {cast: false}); ir.scale.set(0.0075, 0.0075, 0.006); ir.position.z = 0.0095;
    const lid = mk(sphere(), skinM, e, {cast: false}); lid.scale.set(0.017, 0.0095, 0.011); lid.position.set(0, 0.0, 0.0045); lid.visible = false;
    const br = mk(new THREE.BoxGeometry(0.036, 0.0075, 0.012), std(wigColor, 0.7), head, {cast: false}); br.position.set(s * 0.037, 0.046, 0.088); br.rotation.z = -s * 0.12; br.rotation.x = -0.25;
    const ear = mk(sphere(), skinM, head); ear.scale.set(0.011, 0.03, 0.019); ear.position.set(s * 0.089, -0.002, -0.004);
    eyes.push({e, lid});
  }
  const mouth = mk(new THREE.BoxGeometry(0.034, 0.0055, 0.012), std('#6a3328', 0.5), head, {cast: false}); mouth.position.set(0, -0.058, 0.093);
  const lipU = mk(sphere(), std('#a05a45', 0.5), head, {cast: false}); lipU.scale.set(0.017, 0.0065, 0.008); lipU.position.set(0, -0.052, 0.093);
  // hair / wig / headcloth
  const wm = std(wigColor, 0.62);
  if (wig === 'short') { const w = mk(sphere(), wm, head); w.scale.set(0.095, 0.108, 0.108); w.position.set(0, 0.012, -0.014); w.geometry = G('wigcap', () => new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, 1.95)); w.rotation.x = -0.12;
    const bk = mk(sphere(), wm, head); bk.scale.set(0.088, 0.075, 0.07); bk.position.set(0, -0.045, -0.062); }
  else if (wig === 'long') { const w = mk(sphere(), wm, head); w.geometry = G('wigcap', () => new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, 1.95)); w.scale.set(0.1, 0.113, 0.112); w.position.set(0, 0.012, -0.014); w.rotation.x = -0.12;
    const bk = mk(sphere(), wm, head); bk.scale.set(0.095, 0.15, 0.07); bk.position.set(0, -0.08, -0.06);
    for (const s of [1, -1]) { const l = mk(sphere(), wm, head); l.scale.set(0.03, 0.11, 0.055); l.position.set(s * 0.097, -0.085, -0.02); } }
  else if (wig === 'cloth') { const hc = headcloth || '#ece3cb'; const w = mk(sphere(), std(hc, 0.85), head); w.geometry = G('wigcap', () => new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, 1.95)); w.scale.set(0.1, 0.113, 0.114); w.position.set(0, 0.014, -0.012); w.rotation.x = -0.1;
    for (const s of [1, -1]) { const l = mk(new THREE.BoxGeometry(0.035, 0.12, 0.085), std(hc, 0.85), head); l.position.set(s * 0.098, -0.06, -0.005); } }
  else { const w = mk(sphere(), wm, head); w.geometry = G('wigcap', () => new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, 1.6)); w.scale.set(0.092, 0.108, 0.1); w.position.set(0, 0.008, -0.008); }
  let collarM = null;
  if (collar) { collarM = mk(new THREE.TorusGeometry(0.14, 0.03, 10, 28), std('#2a8f9a', 0.35, {metalness: 0.4}), body); }

  // objects held in the hands
  const jar = new THREE.Group(); jar.visible = false; body.add(jar);
  const jarGeo = G('jar', () => { const pts = [[0, 0], [0.06, 0.005], [0.11, 0.05], [0.145, 0.14], [0.15, 0.22], [0.125, 0.31], [0.07, 0.39], [0.052, 0.44], [0.062, 0.475], [0.07, 0.49], [0.052, 0.49], [0, 0.48]].map(([r, y]) => new THREE.Vector2(r, y)); return new THREE.LatheGeometry(pts, 28); });
  const jm = new THREE.MeshStandardMaterial({map: jarTexture(), roughness: 0.55, side: THREE.DoubleSide}); const jb = mk(jarGeo, jm, jar); jb.position.y = -0.245;
  const water = mk(new THREE.CylinderGeometry(0.052, 0.052, 0.004, 14), new THREE.MeshStandardMaterial({color: '#7fb6d0', roughness: 0.05, metalness: 0.2}), jar); water.position.y = 0.2;
  const mallet = new THREE.Group(); mallet.visible = false; body.add(mallet);
  const wt = woodTextures('#a77a45'); const mh = mk(new THREE.CylinderGeometry(0.013, 0.015, 0.3, 10), new THREE.MeshStandardMaterial({map: wt.map, roughness: 0.8}), mallet); mh.position.y = 0.0;
  const mhead = mk(new THREE.CylinderGeometry(0.045, 0.05, 0.14, 14), new THREE.MeshStandardMaterial({map: wt.map, color: '#d8c3a0', roughness: 0.75}), mallet); mhead.rotation.z = Math.PI / 2; mhead.position.y = 0.15;
  const chisel = new THREE.Group(); chisel.visible = false; body.add(chisel);
  const cuM = new THREE.MeshStandardMaterial({color: '#c06a3e', roughness: 0.32, metalness: 0.85});
  const cs = mk(new THREE.BoxGeometry(0.018, 0.3, 0.012), cuM, chisel); cs.position.y = 0.15; const ct = mk(new THREE.BoxGeometry(0.026, 0.03, 0.006), cuM, chisel); ct.position.y = -0.003;

  const board = new THREE.Group(); board.visible = false; body.add(board);
  const bd = mk(new THREE.BoxGeometry(0.34, 0.012, 0.26), std('#a9794a', 0.8), board); const pap = mk(new THREE.BoxGeometry(0.3, 0.004, 0.22), std('#f1e6c2', 0.9), board); pap.position.y = 0.008;
  for (let k = 0; k < 5; k++) { const ln = mk(new THREE.BoxGeometry(0.22 - (k % 2) * 0.05, 0.002, 0.006), std('#2a1a14', 0.8), board, {cast: false}); ln.position.set(-0.03, 0.011, -0.07 + k * 0.035); }
  const pole = mk(new THREE.CylinderGeometry(0.03, 0.036, 1, 10), new THREE.MeshStandardMaterial({map: woodTextures('#9a6c3c').map, roughness: 0.85}), root); pole.visible = false;
  const bp = new THREE.Vector3();
  const phase = (seed * 0.6180339) % 1;
  const out = {mouth: new V3(), jarTilt: 0, tip: new V3(), shortfall: 0};
  const tmp = {hipL: new V3(), hipR: new V3(), C0: new V3(), L: new V3(), chC: new V3(), nB: new V3(), hC: new V3(), shL: new V3(), shR: new V3(), E: new V3(), H: new V3(), A: new V3(), v: new V3(), w: new V3(), hint: new V3(), hd: new V3()};
  const qy = new Qt(), qz = new Qt(), qx = new Qt(), Qp = new Qt(), Qc = new Qt(), Qh = new Qt(), Qf = new Qt();
  const ax = new V3(1, 0, 0), az = new V3(0, 0, 1), WL = new V3(), WR = new V3();

  // pose spec filled by the mode functions
  const S = {pelH: 0.93, pelX: 0, pelZ: 0, pelYaw: 0, pelRoll: 0, pitch: 0, twist: 0, side: 0, hp: 0, hy: 0,
    foot: [{x: 0.1, y: 0, z: 0, yaw: 0, pitch: 0}, {x: -0.1, y: 0, z: 0, yaw: 0, pitch: 0}],
    curl: 0.35, eff: 0, shrug: [0, 0], hand: [new V3(), new V3()], hint: [new V3(0.7, -0.5, -0.3), new V3(-0.7, -0.5, -0.3)], kneeHint: [new V3(0.15, 0, 1), new V3(-0.15, 0, 1)], held: null};

  function reset() { S.pelH = 0.93; S.pelX = S.pelZ = S.pelYaw = S.pelRoll = S.pitch = S.twist = S.side = S.hp = S.hy = 0; S.held = null; S.rel = false; S.curl = 0.35; S.eff = 0; S.shrug[0] = S.shrug[1] = 0;
    S.hint[0].set(0.7, -0.5, -0.3); S.hint[1].set(-0.7, -0.5, -0.3); S.kneeHint[0].set(0.15, 0, 1); S.kneeHint[1].set(-0.15, 0, 1); }

  const ph = () => phase * 6.283;
  const idleBreath = (t) => Math.sin(t * 1.9 + ph()) * 0.5 + 0.5;

  // ----------------------------------------------------------------------------------------------------------------------------
  const MODES = {
    // standing, weight shifting, breathing
    stand(P) { const t = P.t, w = Math.sin(t * 0.55 + ph()) * 0.5;
      S.pelH = 0.925; S.pelX = w * 0.025; S.pelRoll = w * 0.03; S.pelYaw = Math.sin(t * 0.3 + ph()) * 0.04; S.twist = -S.pelYaw * 0.6; S.pitch = 0.02 + 0.01 * idleBreath(t);
      S.foot[0].x = 0.11; S.foot[1].x = -0.11; S.foot[0].z = 0.03; S.foot[1].z = -0.04; S.foot[0].yaw = 0.15; S.foot[1].yaw = -0.15;
      S.rel = true; S.hand[0].set(0.05, -0.52 + Math.sin(t * 1.9 + ph()) * 0.004, 0.02); S.hand[1].set(-0.05, -0.52, 0.02); S.hint[0].set(0.5, -0.3, -0.7); S.hint[1].set(-0.5, -0.3, -0.7); },

    // plain walk with free-swinging arms
    walk(P) { const Lc = P.Lc || 1.15, duty = 0.6, a = Lc * duty / 2, phi = P.s / (Lc * SC) + phase, c = Math.cos(2 * Math.PI * phi), s = Math.sin(2 * Math.PI * phi);
      const f0 = gaitFoot(phi, a, duty, 0.1), f1 = gaitFoot(phi + 0.5, a, duty, 0.1);
      S.pelH = 0.935 - 0.03 * (0.5 + 0.5 * Math.cos(4 * Math.PI * phi)); S.pelX = 0.022 * s; S.pelYaw = -0.1 * c; S.pelRoll = -0.035 * s; S.twist = 0.19 * c; S.pitch = 0.05; S.side = 0.02 * s;
      S.foot[0] = {x: 0.095, y: f0.y, z: f0.z, yaw: 0.08, pitch: f0.pitch}; S.foot[1] = {x: -0.095, y: f1.y, z: f1.z, yaw: -0.08, pitch: f1.pitch};
      S.rel = true; const sw = 0.27, z0 = -sw * c, z1 = sw * c; S.hand[0].set(0.05, -Math.sqrt(Math.max(0.01, 0.2209 - z0 * z0)), z0); S.hand[1].set(-0.05, -Math.sqrt(Math.max(0.01, 0.2209 - z1 * z1)), z1);
      S.hint[0].set(0.5, -0.3, -0.7); S.hint[1].set(-0.5, -0.3, -0.7); },

    // walking inside a treadwheel: feet planted on the moving rim (s = rim distance), hands braced on the cross-bars ahead
    tread(P) { const Lc = 0.95, duty = 0.64, a = Lc * duty / 2, phi = P.s / (Lc * SC) + phase, c = Math.cos(2 * Math.PI * phi), s = Math.sin(2 * Math.PI * phi);
      const f0 = gaitFoot(phi, a, duty, 0.1), f1 = gaitFoot(phi + 0.5, a, duty, 0.1), R = P.R || 2.4; f0.y += f0.z * f0.z / (2 * R); f1.y += f1.z * f1.z / (2 * R);
      const heave = 0.5 + 0.5 * Math.cos(4 * Math.PI * phi);
      S.pelH = 0.915 - 0.03 * heave; S.pelZ = 0.04; S.pelX = 0.018 * s; S.pelYaw = -0.07 * c; S.pelRoll = -0.03 * s; S.twist = 0.12 * c; S.pitch = 0.2 + 0.03 * heave; S.side = 0.02 * s; S.hp = -0.12;
      S.foot[0] = {x: 0.1, y: f0.y, z: f0.z, yaw: 0.06, pitch: f0.pitch}; S.foot[1] = {x: -0.1, y: f1.y, z: f1.z, yaw: -0.06, pitch: f1.pitch};
      S.rel = true; S.hand[0].set(0.13, -0.1 + 0.025 * c, 0.34); S.hand[1].set(-0.13, -0.1 - 0.025 * c, 0.34); S.hint[0].set(0.6, -0.4, -0.5); S.hint[1].set(-0.6, -0.4, -0.5); S.curl = 0.95; S.eff = 0.55 + 0.2 * heave; S.shrug = [0.3 * (0.5 + 0.5 * c), 0.3 * (0.5 - 0.5 * c)]; },

    // hauling a rope: strong forward lean, short heavy steps, both hands on the rope (world grips given in P.grip[0..1])
    pull(P) { const Lc = 1.0, duty = 0.66, a = Lc * duty / 2, phi = P.s / (Lc * SC) + phase * 0.12, c = Math.cos(2 * Math.PI * phi), s = Math.sin(2 * Math.PI * phi);
      const f0 = gaitFoot(phi, a, duty, 0.075), f1 = gaitFoot(phi + 0.5, a, duty, 0.075);
      const heave = 0.5 + 0.5 * Math.cos(4 * Math.PI * phi); const sl = P.slope || 0; f0.y += f0.z * sl; f1.y += f1.z * sl;
      S.pelH = 0.905 - 0.03 * heave; S.pelZ = 0.07; S.pelX = 0.02 * s; S.pelYaw = -0.06 * c; S.pelRoll = -0.03 * s;
      S.pitch = 0.4 + 0.045 * heave; S.twist = 0.07 * c; S.side = 0.025 * s; S.hp = -0.34; S.hy = 0.0;
      S.foot[0] = {x: 0.11, y: f0.y, z: f0.z, yaw: 0.14, pitch: f0.pitch}; S.foot[1] = {x: -0.11, y: f1.y, z: f1.z, yaw: -0.14, pitch: f1.pitch};
      S.hand[0].copy(P.gripL); S.hand[1].copy(P.gripR); S.hint[0].set(0.35, -0.75, -0.35); S.hint[1].set(-0.35, -0.75, -0.35); S.world = true; S.curl = 1; S.eff = 0.7 + 0.3 * heave; S.shrug = [0.4 * heave, 0.4 * heave]; },

    // squat cutting a block with a copper chisel and a wooden mallet. P.tip = chisel point (world), strike cycle at P.hz
    chisel(P) { const t = P.t, hz = P.hz || 2.2, u = (((t + phase * 3) * hz) % 1 + 1) % 1;
      // raise 0..0.55 (slow), strike 0.55..0.68 (fast), contact, small rebound
      const raise = u < 0.55 ? sstep(u / 0.55) : u < 0.68 ? 1 - Math.pow((u - 0.55) / 0.13, 2) : Math.max(0, 0.12 * (1 - (u - 0.68) / 0.12)) * (u < 0.8 ? 1 : 0);
      const hit = u >= 0.66 && u < 0.76 ? Math.sin((u - 0.66) / 0.1 * Math.PI) : 0;
      S.pelH = 0.5 + 0.004 * Math.sin(t * 1.5 + ph()); S.pelZ = -0.2; S.pitch = 0.78 + 0.03 * raise - 0.025 * hit; S.twist = 0.1; S.side = 0.04; S.hp = 0.25;
      S.foot[0] = {x: 0.2, y: 0, z: 0.1, yaw: 0.45, pitch: 0.0}; S.foot[1] = {x: -0.2, y: 0, z: 0.0, yaw: -0.45, pitch: 0.0};
      S.kneeHint[0].set(0.5, 0, 1); S.kneeHint[1].set(-0.5, 0, 1);
      const tip = P.tipL; const axis = tmp.v.set(0, 0.93, -0.36).normalize();
      // left hand holds the chisel, right hand drives the mallet
      const grip = tmp.A.copy(tip).addScaledVector(axis, 0.12); S.hand[0].copy(grip); const butt = tmp.w.copy(tip).addScaledVector(axis, 0.27);
      const lift = 0.02 + 0.17 * raise; const headP = tmp.hd.copy(butt); headP.y += lift; headP.z += 0.0;
      const dir = tmp.hint.set(0, -0.45 + 0.95 * raise, 0.89 - 0.35 * raise).normalize();
      S.hand[1].copy(headP).addScaledVector(dir, -0.23); S.hint[0].set(0.5, -0.7, -0.3); S.hint[1].set(-0.5, -0.7, -0.3);
      S.held = {mallet: {pos: S.hand[1].clone(), dir: dir.clone()}, chisel: {tip: tip.clone(), axis: axis.clone()}}; out.hit = hit; out.strike = u; out.tip.copy(tip); S.curl = 1; S.eff = 0.45 + 0.3 * raise; S.shrug = [0.1 * hit, 0.8 * raise]; S.hy = 0.0; },

    // writing on a papyrus board while squatting (the scribe)
    write(P) { const t = P.t; S.pelH = 0.44 + 0.004 * Math.sin(t * 1.4 + ph()); S.pelZ = -0.2; S.pitch = 0.62; S.twist = -0.08; S.side = 0.03; S.hp = 0.3;
      S.foot[0] = {x: 0.2, y: 0, z: 0.08, yaw: 0.5, pitch: 0}; S.foot[1] = {x: -0.2, y: 0, z: 0.0, yaw: -0.5, pitch: 0}; S.kneeHint[0].set(0.5, 0, 1); S.kneeHint[1].set(-0.5, 0, 1);
      const J = tmp.A.set(-0.04, 0.6, 0.34); const stroke = Math.sin(t * 2.4 + ph()) * 0.5 + 0.5, line = (Math.floor((t * 0.3 + phase) % 1 * 5)) * 0.01;
      S.hand[0].set(-0.1, 0.55, 0.34).add(new V3(0, 0.01 * Math.sin(t * 1.1), 0)); S.hand[1].set(0.07 + 0.06 * stroke, 0.66 + 0.012 * Math.sin(t * 9), 0.37 + line - 0.03 * Math.sin(t * 2.4 + ph() + 1));
      S.held = {board: {pos: J.clone()}}; S.hint[0].set(-0.6, -0.6, -0.3); S.hint[1].set(0.6, -0.6, -0.3);
      const dz = tmp.hd.set(0.0, -0.45, 0.4); P.lookL = null; S.hy = -0.1; S.hp = 0.55; },

    // heave on a lever: both hands on the pole (world grips), body drops into the push. P.push 0..1
    lever(P) { const p = P.push || 0; S.pelH = 0.82 - 0.07 * p; S.pelZ = 0.02 + 0.03 * p; S.pitch = 0.26 + 0.3 * p; S.twist = 0.05; S.side = 0.03 * p; S.hp = -0.18 - 0.2 * p; S.hy = 0;
      S.foot[0] = {x: 0.17, y: 0, z: 0.22, yaw: 0.15, pitch: 0}; S.foot[1] = {x: -0.15, y: 0, z: -0.2, yaw: -0.15, pitch: 0}; S.kneeHint[0].set(0.1, 0, 1); S.kneeHint[1].set(-0.1, 0, 1);
      S.hand[0].copy(P.gripL); S.hand[1].copy(P.gripR); S.hint[0].set(0.6, -0.6, -0.25); S.hint[1].set(-0.6, -0.6, -0.25); S.curl = 1; S.eff = 0.3 + 0.7 * p; S.shrug = [0.7 * p, 0.7 * p]; S.pelX = 0.012 * Math.sin(P.t * 17) * p; },

    // standing on the sledge, pouring water from a jar held in both hands. P.tilt = jar tilt (rad)
    pour(P) { const t = P.t, tl = P.tilt || 0, sway = Math.sin(t * 2.1 + ph()) * 0.005;
      S.pelH = 0.885 + sway; S.pelZ = -0.02 + 0.03 * tl / 1.4; S.pitch = 0.1 + 0.1 * tl / 1.4; S.twist = 0.0; S.hp = -0.1 - 0.3 * tl / 1.4; S.side = 0.01 * Math.sin(t * 0.9 + ph());
      S.foot[0] = {x: 0.17, y: 0, z: 0.13, yaw: 0.2, pitch: 0}; S.foot[1] = {x: -0.15, y: 0, z: -0.12, yaw: -0.25, pitch: 0}; S.kneeHint[0].set(0.15, 0, 1); S.kneeHint[1].set(-0.3, 0, 1);
      const J = tmp.A.set(0.02, 0.97 - 0.1 * tl / 1.4, 0.36 + 0.03 * tl / 1.4);
      qx.setFromAxisAngle(ax, tl);
      S.hand[0].set(0.15, 0.0, 0.0).applyQuaternion(qx).add(J); S.hand[1].set(-0.15, 0.0, 0.0).applyQuaternion(qx).add(J);
      S.held = {jar: {pos: J.clone(), q: qx.clone()}}; S.hint[0].set(0.8, -0.5, -0.1); S.hint[1].set(-0.8, -0.5, -0.1); out.jarTilt = tl;
      out.mouth.set(0.0, 0.245, 0.0).applyQuaternion(qx).add(J); out.axis = new V3(0, 1, 0).applyQuaternion(qx); },
  };

  function apply(P) {
    const t = P.t, C0 = tmp.C0.set(S.pelX, S.pelH, S.pelZ);
    qy.setFromAxisAngle(Y, S.pelYaw); qz.setFromAxisAngle(az, S.pelRoll); Qp.copy(qy).multiply(qz);
    qx.setFromAxisAngle(ax, S.pitch); qy.setFromAxisAngle(Y, S.twist); qz.setFromAxisAngle(az, S.side); Qc.copy(Qp).multiply(qx).multiply(qy).multiply(qz);
    const L = tmp.L.set(0, 0.09, 0).applyQuaternion(Qp).add(C0);
    const chC = tmp.chC.set(0, 0.26, 0.005).applyQuaternion(Qc).add(L);
    const nB = tmp.nB.set(0, 0.5, -0.012).applyQuaternion(Qc).add(L);
    // head orientation: relative to the chest, looking at P.look (character-space point) or straight ahead, with a small idle motion
    let hy = S.hy, hp = S.hp;
    if (P.lookL) { const d = new V3().subVectors(P.lookL, nB.clone().add(new V3(0, 0.17, 0))); const yawBody = S.pelYaw + S.twist; hy = clamp(Math.atan2(d.x, d.z) - yawBody, -0.95, 0.95); hp = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)) - S.pitch, -0.7, 0.8); }
    hy += Math.sin(t * 0.7 + ph()) * 0.03; hp += Math.sin(t * 0.9 + ph() * 1.3) * 0.015;
    qx.setFromAxisAngle(ax, hp); qy.setFromAxisAngle(Y, hy); Qh.copy(Qc).multiply(qy).multiply(qx);
    const hC = tmp.hC.set(0, 0.17, 0.018).applyQuaternion(Qh).add(nB);
    // blink
    const bpp = ((t + phase * 5) % 3.7 + 3.7) % 3.7, bl = bpp < 0.15 ? Math.sin(bpp / 0.15 * Math.PI) : 0; for (const e of eyes) { e.lid.visible = bl > 0.3; }
    // pelvis & torso
    P_.pelvis.position.copy(C0).add(bp.set(0, 0.0, 0.0)); P_.pelvis.quaternion.copy(Qp); P_.pelvis.scale.set(0.158 * build, 0.108, 0.112);
    const eff = S.eff, br = 1 + (0.012 + 0.022 * eff) * Math.sin(t * (1.9 + 2.4 * eff) + ph());
    P_.torso.position.copy(L); P_.torso.quaternion.copy(Qc); P_.torso.scale.set(build * br, 1, 0.66 * br);
    if (tunTorso) { tunTorso.position.copy(L); tunTorso.quaternion.copy(Qc); tunTorso.scale.set(build * br * 1.075, 1.01, 0.66 * br * 1.13); }
    for (const s of [1, -1]) { const m = s > 0 ? P_.pecL : P_.pecR; m.position.set(s * 0.09, 0.36, 0.086).applyQuaternion(Qc).add(L); m.quaternion.copy(Qc); m.scale.set(0.09 * build, 0.065, 0.045); }
    P_.trap.position.set(0, 0.5, -0.015).applyQuaternion(Qc).add(L); P_.trap.quaternion.copy(Qc); P_.trap.scale.set(0.15 * build, 0.06, 0.075);
    const hb = tmp.v.set(0, 0.09, 0.004).applyQuaternion(Qh).add(nB); place(P_.neck, tmp.w.set(0, -0.03, -0.01).applyQuaternion(Qc).add(nB), hb);
    head.position.copy(hC); head.quaternion.copy(Qh);
    if (collarM) { collarM.position.set(0, 0.5, 0.01).applyQuaternion(Qc).add(L); collarM.quaternion.copy(Qc).multiply(qx.setFromAxisAngle(ax, Math.PI / 2 - 0.25)); collarM.scale.set(1.05, 1.15, 0.45); }
    // arms
    const hands = [], elb = [];
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, sh = (i ? tmp.shR : tmp.shL).set(s * 0.2 * build, 0.455 + 0.025 * S.shrug[i], 0).applyQuaternion(Qc).add(L);
      const T = S.hand[i]; const Tl = S.rel ? T.clone().applyQuaternion(Qp).add(sh) : T.clone();
      const E = new V3(), H = new V3(); out.shortfall = Math.max(out.shortfall, ik(sh, Tl, UA, FA, S.hint[i], E, H)); hands.push(H); elb.push(E);
      P_.sh[i].position.copy(sh); P_.sh[i].scale.setScalar(0.064 * Math.sqrt(build)); place(P_.ua[i], sh, E); P_.el[i].position.copy(E); P_.el[i].scale.setScalar(0.037);
      place(P_.fa[i], E, H); const dir = H.clone().sub(E).normalize(); P_.hand[i].position.copy(H).addScaledVector(dir, 0.055);
      { const zc = new V3(0, -1, 0); zc.addScaledVector(dir, -zc.dot(dir)); if (zc.lengthSq() < 0.05) zc.set(0, 0, 1).addScaledVector(dir, -dir.z); zc.normalize(); const xc = new V3().crossVectors(dir, zc).normalize(); P_.hand[i].quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xc, dir, zc));
        const cu = S.curl + 0.08 * Math.sin(t * 1.3 + i + ph()); P_.fing[i].forEach(([f1, f2], k) => { const kk = k < 4 ? 1 - Math.abs(k - 1.5) * 0.08 : 0.55; f1.rotation.x = (k < 4 ? cu * 1.0 * kk : -cu * 0.5); f2.rotation.x = (k < 4 ? cu * 1.15 * kk : -cu * 0.6); }); }
      if (sleeves.length) place(sleeves[i], sh, sh.clone().lerp(E, 0.62));
    }
    // legs: hips from the pelvis, ankles from the foot targets
    const feetPos = [];
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, hip = tmp.hipL.set(s * 0.088, -0.058, 0).applyQuaternion(Qp).add(C0).clone(), f = S.foot[i];
      const lift = FOOT_H + 0.12 * Math.max(0, Math.sin(f.pitch)) + 0.05 * Math.max(0, -Math.sin(f.pitch));
      const A = new V3(f.x, f.y + lift, f.z), E = new V3(), H = new V3(); out.shortfall = Math.max(out.shortfall, ik(hip, A, TH, SHN, S.kneeHint[i], E, H));
      P_.th[i].position.copy(hip); place(P_.th[i], hip, E); P_.kn[i].position.copy(E); P_.kn[i].scale.setScalar(0.05); place(P_.sk[i], E, H);
      const cp = E.clone().lerp(H, 0.28); P_.calf[i].position.copy(cp).add(new V3(0, 0, -0.018)); P_.calf[i].scale.set(0.05, 0.075, 0.05); P_.calf[i].quaternion.setFromUnitVectors(Y, H.clone().sub(E).normalize());
      Qf.setFromEuler(new THREE.Euler(f.pitch, f.yaw, 0, 'YXZ')); P_.foot[i].position.copy(H); P_.foot[i].quaternion.copy(Qf); feetPos.push(H);
    }
    // kilt hangs from the pelvis, swinging with the legs
    const swing = (feetPos[0].z + feetPos[1].z) * 0.5; kiltG.position.copy(C0).add(tmp.v.set(0, 0.035, 0).applyQuaternion(Qp)); kiltG.quaternion.copy(Qp).multiply(qx.setFromAxisAngle(ax, -swing * 0.35 + S.pitch * 0.25));
    kf.rotation.x = 0.16 + Math.max(0, feetPos[0].z - feetPos[1].z) * 0.2 + Math.max(0, -(feetPos[0].z - feetPos[1].z)) * 0.0;
    // held objects
    board.visible = !!(S.held && S.held.board); if (board.visible) { board.position.copy(S.held.board.pos); board.rotation.set(-0.85, 0, 0.1); }
    jar.visible = !!(S.held && S.held.jar); mallet.visible = !!(S.held && S.held.mallet); chisel.visible = !!(S.held && S.held.chisel);
    if (S.held && S.held.jar) { jar.position.copy(S.held.jar.pos); jar.quaternion.copy(S.held.jar.q); }
    if (S.held && S.held.mallet) { const m = S.held.mallet; mallet.position.copy(m.pos); mallet.quaternion.setFromUnitVectors(Y, m.dir); mallet.position.addScaledVector(m.dir, -0.0); }
    if (S.held && S.held.chisel) { const c = S.held.chisel; chisel.position.copy(c.tip); chisel.quaternion.setFromUnitVectors(Y, c.axis); }
  }
  const P_ = P;

  function update(Pm) {
    root.position.set(Pm.x, Pm.y || 0, Pm.z); root.rotation.y = Pm.heading; root.updateMatrixWorld(true);
    reset(); S.world = false; out.shortfall = 0; out.hit = 0; Pm.mode = Pm.mode || 'stand';
    if (Pm.mode === 'pull') { Pm.gripL = root.worldToLocal(Pm.gripW[0].clone()); Pm.gripR = root.worldToLocal(Pm.gripW[1].clone()); }
    if (Pm.mode === 'lever') { Pm.gripL = root.worldToLocal(Pm.gripW[0].clone()); Pm.gripR = root.worldToLocal(Pm.gripW[1].clone()); }
    if (Pm.mode === 'chisel') Pm.tipL = root.worldToLocal(Pm.tipW.clone());
    if (Pm.lookW) Pm.lookL = root.worldToLocal(Pm.lookW.clone()); else Pm.lookL = null;
    (MODES[Pm.mode] || MODES.stand)(Pm);
    apply(Pm);
    root.updateMatrixWorld(true);
    return out;
  }
  return {root, update, out, SC, phase, pole, parts: P, state: S, handLocal: (i) => P.hand[i].position};
}
