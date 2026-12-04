// Abu Simbel 1964-1968: one geography. The old temple carved in the river cliff (shots 0 and 1, same place, the
// dive into Ramses' face is the time jump to the cutting works), the new site on the plateau above (shot 2).
import * as THREE from 'three';
import {
  scatterGround, paintTex, MAT, initMats, M, B, C, toon, painted, crate, barrel, signBoard, banner, rowboat,
  ground, waterSurface, waveH, skyDome, cloud, textTex, rng, heightTex,
} from './kit.js';
import {makeCharacter} from './char.js';
import {makeFX} from './work.js';
import {wheelbarrow} from './props.js';
import {CUTS, TOTAL, S, wordTime, ramp, ease} from './timing.js';

// 3 shots: river (s0-2) | cutting + crane at the old temple (s3-7) | new site on the plateau (s8-12)
export const SHOT_T = [0, CUTS[3], CUTS[8], TOTAL];
export const SHOT_LOC = [0, 1, 2];
export const STORM = {key: '#fff', ki: 1, sky: '#fff', skyBot: '#fff', fog: '#fff', hemiS: '#fff', hemiG: '#fff', hi: 1, near: 1, far: 2};
export const stormK = () => 0;
// new site on the plateau
const NX = 85, NY = 40, NZ = -58;
export const LOC = [4, 4, NX];
export const LOCP = [[4, 0, 2], [4, 0, 2], [NX, NY, NZ + 6]];

// desert light: deep blue sky, sandy horizon haze, strong warm sun, warm sand bounce
export const LOOK = [
  {key: '#fff0d4', ki: 3.0, sky: '#3d8bd2', skyBot: '#f1e3c6', fog: '#eadcc0', hemiS: '#e6eef2', hemiG: '#b48d5c', hi: 1.3, near: 90, far: 520},
  {key: '#fff0d4', ki: 3.0, sky: '#3d8bd2', skyBot: '#f1e3c6', fog: '#eadcc0', hemiS: '#e6eef2', hemiG: '#b48d5c', hi: 1.3, near: 90, far: 520},
  {key: '#ffecc8', ki: 3.0, sky: '#3b88d0', skyBot: '#f0e0c0', fog: '#e8d8b8', hemiS: '#e6eef2', hemiG: '#b48d5c', hi: 1.3, near: 110, far: 560},
];

function anchor(obj, local, nLocal) {
  obj.updateWorldMatrix(true, true);
  const pt = new THREE.Vector3(...local).applyMatrix4(obj.matrixWorld);
  const n = new THREE.Vector3(...nLocal).transformDirection(obj.matrixWorld);
  return {pt, n};
}

// ---------- materials ----------
const drawStrata = (g, w, h, r) => {
  for (let i = 0; i < 70; i++) { // broken bedding: short soft lenses, not continuous bands (reads as stone, not wood)
    const x = r() * w, y = r() * h, L = 40 + r() * 160;
    g.fillStyle = `rgba(${r() > 0.5 ? '140,90,50' : '255,238,205'},${0.05 + r() * 0.07})`;
    g.beginPath(); g.ellipse(x, y, L, 3 + r() * 7, (r() - 0.5) * 0.08, 0, 7); g.fill();
  }
  for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h, rr = 20 + r() * 90; // weathering blotches
    const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${r() > 0.5 ? '120,75,40' : '250,230,195'},${0.08 + r() * 0.08})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '110,70,38' : '255,240,210'},${0.12 + r() * 0.22})`; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); } // grain
  g.strokeStyle = 'rgba(90,55,30,0.4)'; g.lineWidth = 1.4;
  for (let i = 0; i < 18; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 26; y += 8 + r() * 16; g.lineTo(x, y); } g.stroke(); } // cracks
  for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(80,50,28,0.25)'; g.beginPath(); g.arc(r() * w, r() * h, 1.5 + r() * 4, 0, 7); g.fill(); } // pits
};
const drawSeams = (g, w, h, r) => { drawStrata(g, w, h, r); g.strokeStyle = 'rgba(70,40,22,0.55)'; g.lineWidth = 2.2;
  for (let y = 0; y < h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); let x = (y / 128) % 2 ? 0 : 90; for (; x < w; x += 180) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 128); g.stroke(); } } };
const drawGlyphs = (g, w, h, r) => {
  drawStrata(g, w, h, r);
  g.fillStyle = 'rgba(95,58,30,0.55)'; g.strokeStyle = 'rgba(95,58,30,0.6)'; g.lineWidth = 3;
  for (let cx = 20; cx < w - 20; cx += 46) { g.fillRect(cx - 21, 0, 2, h); for (let y = 12; y < h - 30; y += 34 + r() * 8) { const k = Math.floor(r() * 6), x = cx;
    if (k === 0) { g.beginPath(); g.arc(x, y + 12, 9, 0, 7); g.stroke(); }
    else if (k === 1) { g.beginPath(); g.moveTo(x - 10, y + 22); g.lineTo(x, y); g.lineTo(x + 10, y + 22); g.stroke(); }
    else if (k === 2) { g.beginPath(); for (let i = 0; i < 4; i++) g.lineTo(x - 12 + i * 8, y + 10 + (i % 2) * 8); g.stroke(); }
    else if (k === 3) { g.fillRect(x - 10, y + 4, 20, 14); }
    else if (k === 4) { g.beginPath(); g.ellipse(x, y + 12, 6, 11, 0.4, 0, 7); g.fill(); g.fillRect(x + 3, y + 16, 9, 3); } // bird-like
    else { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 24); g.moveTo(x - 8, y + 6); g.lineTo(x + 8, y + 6); g.stroke(); } } }
};
let SAND, SANDSEAM, GLYPH, ROCK, CONCRETE, DARK, STEEL, YELLOW;
function stoneMats() {
  SAND = painted('#d9a46a', 501, [0.35, 0.35], drawStrata, 0.8, {bumpScale: 5, w: 1024});
  SANDSEAM = painted('#dcaa70', 502, [0.08, 0.08], drawSeams, 0.8, {bumpScale: 5, w: 1024});
  GLYPH = painted('#d7a368', 503, [0.12, 0.12], drawGlyphs, 0.8, {bumpScale: 6, w: 1024});
  ROCK = painted('#c4976a', 504, [12, 1.4], (g, w, h, r) => { drawStrata(g, w, h, r); g.strokeStyle = 'rgba(85,52,30,0.35)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { let x = r() * w, y = 0; g.beginPath(); g.moveTo(x, y); while (y < h) { x += (r() - 0.5) * 30; y += 20 + r() * 40; g.lineTo(x, y); } g.stroke(); } for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '100,62,35' : '235,205,165'},${0.1 + r() * 0.15})`; g.beginPath(); g.ellipse(r() * w, r() * h, 8 + r() * 40, 8 + r() * 30, r() * 3, 0, 7); g.fill(); } }, 1, {bumpScale: 9, w: 1024});
  CONCRETE = painted('#b9b6ae', 505, [0.3, 0.3], (g, w, h, r) => { for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(60,60,60,0.15)'; g.fillRect(0, y, w, 2); } }, 1, {bumpScale: 2});
  DARK = toon('#2b1a12', {rough: 1});
  STEEL = painted('#c9472f', 506, [1, 1], null, 0.7, {rough: 0.5, metal: 0.3});
  YELLOW = painted('#e0a91f', 507, [1, 1], null, 0.8, {rough: 0.55, metal: 0.2});
}
const BIG = {hull: 0.07, lw: 1.6, thresh: 40};
const SOFT = {hull: 0.07, edges: false};

// ---------- the colossus: seated Ramses, ~21 m. Origin: ground, back plane of the statue (z forward) ----------
function colossus(mat, {broken = false} = {}) {
  const g = new THREE.Group(), parts = {base: new THREE.Group(), thighs: new THREE.Group(), torso: new THREE.Group(), head: new THREE.Group()};
  for (const k in parts) g.add(parts[k]);
  const P = parts;
  // throne + seat
  P.base.add(M(B(7.6, 7.5, 7.0), mat, [0, 3.75, 3.4], [0, 0, 0], BIG));
  P.base.add(M(B(7.6, 8.5, 1.6), mat, [0, 11.75, 0.8], [0, 0, 0], BIG));
  // feet and shins
  for (const s of [-1, 1]) {
    P.base.add(M(B(1.35, 0.9, 2.7), mat, [s * 1.0, 0.45, 8.6], [0, 0, 0], BIG));
    P.base.add(M(C(0.62, 0.75, 6.8, 16), mat, [s * 1.0, 4.3, 8.05], [0, 0, 0], SOFT));
  }
  // thighs, kilt, forearms and fists resting on the knees
  for (const s of [-1, 1]) {
    P.thighs.add(M(B(1.65, 1.5, 6.6), mat, [s * 1.05, 8.2, 5.2], [0, 0, 0], BIG));
    P.thighs.add(M(B(1.25, 1.05, 5.4), mat, [s * 2.65, 9.45, 5.3], [0, 0, 0], BIG));
    P.thighs.add(M(new THREE.SphereGeometry(0.7, 14, 10), mat, [s * 2.6, 9.4, 8.2], [0, 0, 0], SOFT));
  }
  P.thighs.add(M(B(4.0, 2.3, 4.2), mat, [0, 8.6, 3.0], [0, 0, 0], BIG));
  P.thighs.add(M(B(1.6, 3.0, 0.4), mat, [0, 7.8, 5.2], [0.12, 0, 0], BIG)); // kilt apron
  // torso: trapezoid (narrow waist, broad shoulders)
  const ts = new THREE.Shape([new THREE.Vector2(-1.8, 0), new THREE.Vector2(1.8, 0), new THREE.Vector2(3.1, 5.6), new THREE.Vector2(2.6, 6.5), new THREE.Vector2(-2.6, 6.5), new THREE.Vector2(-3.1, 5.6)]);
  const tg = new THREE.ExtrudeGeometry(ts, {depth: 2.8, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 3}); tg.translate(0, 9.6, 0.7);
  P.torso.add(M(tg, mat, [0, 0, 0], [0, 0, 0], {hull: 0.07, lw: 1.6, thresh: 50}));
  for (const s of [-1, 1]) { // upper arms down the sides, pecs
    const ua = M(C(0.72, 0.62, 5.6, 14), mat, [s * 3.05, 12.9, 2.4], [0, 0, s * 0.06], SOFT); P.torso.add(ua);
    const pec = M(new THREE.SphereGeometry(1.25, 16, 10), mat, [s * 1.2, 14.2, 3.55], [0, 0, 0], SOFT); pec.scale.set(1, 0.7, 0.45); P.torso.add(pec);
  }
  const collar = M(new THREE.TorusGeometry(1.9, 0.28, 8, 30, Math.PI), mat, [0, 15.75, 2.5], [Math.PI / 2 + 0.55, 0, Math.PI], SOFT); P.torso.add(collar);
  P.torso.add(M(C(1.05, 1.15, 1.2, 16), mat, [0, 16.6, 2.3], [0, 0, 0], SOFT)); // neck
  // head: face, nemes headcloth with lappets, false beard, double crown
  const H = P.head; H.position.set(0, 16.9, 2.4);
  const face = M(new THREE.SphereGeometry(1, 28, 20), mat, [0, 1.75, 0.25], [0, 0, 0], SOFT); face.scale.set(1.42, 1.82, 1.38); H.add(face);
  const nem = new THREE.Shape([new THREE.Vector2(-1.75, 3.2), new THREE.Vector2(1.75, 3.2), new THREE.Vector2(3.0, -0.4), new THREE.Vector2(-3.0, -0.4)]);
  const ng = new THREE.ExtrudeGeometry(nem, {depth: 1.0, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15}); ng.translate(0, 0, -1.0);
  H.add(M(ng, mat, [0, 0, 0], [0, 0, 0], BIG));
  const cap = M(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), mat, [0, 2.15, 0.0], [0, 0, 0], SOFT); cap.scale.set(1.68, 1.55, 1.55); H.add(cap);
  for (const s of [-1, 1]) {
    H.add(M(B(1.0, 2.9, 0.55), mat, [s * 1.85, 0.35, 0.95], [0, 0, s * -0.08], BIG));                  // lappets in front of the shoulders
    for (let k = 0; k < 5; k++) H.add(M(B(1.02, 0.07, 0.04), DARK, [s * 1.85, -0.85 + k * 0.55, 1.24], [0, 0, s * -0.08], false)); // pleats
    const ear = M(new THREE.SphereGeometry(0.42, 10, 8), mat, [s * 1.46, 1.75, 0.2], [0, 0, 0], SOFT); ear.scale.set(0.45, 1, 0.7); H.add(ear); // ears
    // almond eyes, brows
    const eye = M(new THREE.SphereGeometry(0.3, 14, 8), DARK, [s * 0.55, 2.05, 1.5], [0, 0, s * 0.12], false); eye.scale.set(1, 0.42, 0.35); H.add(eye);
    H.add(M(B(0.75, 0.1, 0.14), mat, [s * 0.55, 2.38, 1.48], [0, 0, s * -0.1], false));
  }
  const nose = new THREE.Shape([new THREE.Vector2(-0.24, 0), new THREE.Vector2(0.24, 0), new THREE.Vector2(0.06, 0.95), new THREE.Vector2(-0.06, 0.95)]);
  const nz = new THREE.ExtrudeGeometry(nose, {depth: 0.45, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06}); H.add(M(nz, mat, [0, 1.2, 1.3], [0, 0, 0], SOFT));
  H.add(M(B(0.75, 0.15, 0.2), DARK, [0, 0.95, 1.52], [0, 0, 0], false)); // mouth line
  H.add(M(B(0.85, 0.22, 0.3), mat, [0, 0.82, 1.45], [0, 0, 0], SOFT));
  H.add(M(C(0.32, 0.22, 1.5, 10), mat, [0, -0.05, 1.25], [0.2, 0, 0], SOFT)); // false beard
  H.add(M(C(0.12, 0.16, 0.6, 8), mat, [0, 3.2, 1.45], [0.25, 0, 0], SOFT)); // uraeus
  H.add(M(C(1.25, 1.4, 1.3, 20), mat, [0, 3.95, -0.1], [0, 0, 0], SOFT)); // red crown
  const wc = []; for (let i = 0; i <= 12; i++) { const u = i / 12; wc.push(new THREE.Vector2(0.95 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.5) * (1 - u * 0.55) + 0.02, u * 2.7)); }
  H.add(M(new THREE.LatheGeometry(wc, 20), mat, [0, 4.55, -0.1], [0, 0, 0], SOFT)); // white crown
  H.add(M(new THREE.SphereGeometry(0.38, 12, 8), mat, [0, 7.2, -0.1], [0, 0, 0], SOFT));
  if (broken) { P.torso.visible = false; P.head.visible = false; }
  return {group: g, parts, face};
}

// fallen upper half of the 2nd colossus, lying at its feet (as at the real site)
function fallenHead(mat) {
  const c = colossus(mat);
  c.parts.base.visible = false; c.parts.thighs.visible = false; c.parts.torso.visible = false;
  c.parts.head.position.set(0.6, 1.7, 13.2); c.parts.head.rotation.set(-1.32, 0.35, 0.18);
  return c.group;
}

// The whole temple front: pylon facade with glyphs, cornice with baboon frieze, door, Ra-Horakhty niche, 4 colossi.
function temple({seams = false} = {}) {
  const mat = seams ? SANDSEAM : SAND, g = new THREE.Group();
  const ps = new THREE.Shape([new THREE.Vector2(-20.5, 0), new THREE.Vector2(20.5, 0), new THREE.Vector2(19, 31), new THREE.Vector2(-19, 31)]);
  const courses = [];
  const N = 6;
  for (let i = 0; i < N; i++) { // facade in 6 horizontal courses (they can be assembled one by one)
    const y0 = i * 31 / N, y1 = (i + 1) * 31 / N, w0 = 20.5 - 1.5 * y0 / 31, w1 = 20.5 - 1.5 * y1 / 31;
    const sh = new THREE.Shape([new THREE.Vector2(-w0, y0), new THREE.Vector2(w0, y0), new THREE.Vector2(w1, y1), new THREE.Vector2(-w1, y1)]);
    const geo = new THREE.ExtrudeGeometry(sh, {depth: 2.2, bevelEnabled: false}); geo.translate(0, 0, -2.2);
    const m = M(geo, seams ? SANDSEAM : GLYPH, [0, 0, 0], [0, 0, 0], {hull: 0, lw: 1.4, thresh: 30}); g.add(m); courses.push(m);
  }
  void ps;
  const top = new THREE.Group(); g.add(top);
  top.add(M(B(39, 1.4, 2.8), mat, [0, 31.7, -0.9], [0, 0, 0], BIG)); // cornice
  for (let i = 0; i < 22; i++) { const x = -17.6 + i * 1.676; // baboons greeting the sun
    top.add(M(B(0.95, 1.1, 0.9), mat, [x, 32.95, -0.4], [0, 0, 0], {hull: 0.04, lw: 1.2}));
    top.add(M(new THREE.SphereGeometry(0.38, 10, 8), mat, [x, 33.75, -0.3], [0, 0, 0], {hull: 0.04, edges: false})); }
  const door = new THREE.Group(); g.add(door);
  door.add(M(B(3.6, 7.4, 0.3), DARK, [0, 3.7, 0.02], [0, 0, 0], false));
  for (const s of [-1, 1]) door.add(M(B(0.9, 8.2, 0.9), mat, [s * 2.25, 4.1, 0.25], [0, 0, 0], BIG));
  door.add(M(B(5.4, 1.0, 0.9), mat, [0, 8.6, 0.25], [0, 0, 0], BIG));
  // niche with Ra-Horakhty: standing falcon-headed figure with sun disc
  door.add(M(B(4.2, 7.2, 0.5), DARK, [0, 13.2, -0.05], [0, 0, 0], false));
  door.add(M(C(0.7, 0.9, 4.6, 12), mat, [0, 12.0, 0.5], [0, 0, 0], SOFT));
  door.add(M(new THREE.SphereGeometry(0.75, 14, 10), mat, [0, 14.9, 0.5], [0, 0, 0], SOFT));
  door.add(M(C(0.15, 0.32, 0.8, 8), mat, [0, 14.85, 1.25], [Math.PI / 2, 0, 0], SOFT)); // beak
  door.add(M(C(1.05, 1.05, 0.25, 24), toon('#c8552e'), [0, 16.4, 0.5], [Math.PI / 2, 0, 0], {hull: 0.04, edges: false}));
  const statues = [-13.6, -4.55, 4.55, 13.6].map((x, i) => { const c = colossus(mat, {broken: i === 1}); c.group.position.x = x; g.add(c.group); return c; });
  const fh = fallenHead(mat); fh.position.x = -4.55; g.add(fh);
  return {group: g, statues, courses, top, door, fallen: fh};
}

// lattice crane on crawler tracks; boom from pivot to tip
function crane(pivot, tip, seed = 1) {
  const g = new THREE.Group(); const r = rng(seed);
  const base = new THREE.Group(); base.position.copy(pivot).setY(pivot.y - 3.2); g.add(base);
  base.add(M(B(5.5, 1.2, 6.5), toon('#3b3b3d'), [0, 0.6, 0], [0, 0, 0], {hull: 0.04, lw: 1.4}));
  for (const s of [-1, 1]) base.add(M(B(1.2, 1.3, 7.2), toon('#2a2a2c', {rough: 0.9}), [s * 2.6, 0.65, 0], [0, 0, 0], {hull: 0.04, lw: 1.4}));
  base.add(M(B(4.6, 3.2, 4.6), YELLOW, [0, 2.8, 0.2], [0, 0, 0], {hull: 0.04, lw: 1.4}));
  base.add(M(B(2.0, 1.6, 0.06), toon('#6f8a8c', {rough: 0.08}), [0.9, 3.2, 2.54], [0, 0, 0], false));
  base.add(M(B(3.6, 1.6, 2.0), toon('#4a4a4c'), [0, 2.0, -2.8], [0, 0, 0], {hull: 0.04, lw: 1.2})); // counterweight
  const P0 = pivot.clone(), dir = tip.clone().sub(P0), L = dir.length(); dir.normalize();
  const boom = new THREE.Group(); boom.position.copy(P0); boom.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); g.add(boom);
  for (const [a, b] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) boom.add(M(B(0.18, 0.18, L), YELLOW, [a, b, L / 2], [0, 0, 0], {hull: 0.02, lw: 1.0}));
  let flip = 1;
  for (let z = 0.8; z < L - 0.5; z += 1.3, flip = -flip) for (const [a, b] of [[0, -0.55], [0, 0.55], [-0.55, 0], [0.55, 0]]) {
    const lace = M(B(0.07, 0.07, 1.6), YELLOW, [a, b, z], [a !== 0 ? 0.7 * flip : 0, a === 0 ? 0.7 * flip : 0, 0], false); boom.add(lace); }
  boom.add(M(B(1.4, 1.4, 0.6), YELLOW, [0, 0, L], [0, 0, 0], {hull: 0.02, lw: 1.0}));
  // cable + hook block (positioned per frame)
  const cable = M(C(0.04, 0.04, 1, 6), toon('#222'), [0, 0, 0], [0, 0, 0], false); g.add(cable);
  const hook = new THREE.Group(); g.add(hook);
  hook.add(M(B(0.7, 0.9, 0.5), YELLOW, [0, 0.45, 0], [0, 0, 0], {hull: 0.02, lw: 1}));
  hook.add(M(new THREE.TorusGeometry(0.3, 0.07, 6, 12, Math.PI * 1.5), STEEL, [0, -0.2, 0], [0, 0, 0], false));
  const setHook = (y) => { hook.position.set(tip.x, y, tip.z); const len = Math.max(0.1, tip.y - y - 0.9); cable.scale.set(1, len, 1); cable.position.set(tip.x, y + 0.9 + len / 2, tip.z); };
  setHook(tip.y - 6);
  return {group: g, setHook, tip};
}

function truck(seed = 1, color = '#3f6b4a') {
  const g = new THREE.Group(); const body = painted(color, 800 + seed, [1, 1], null, 1.2);
  g.add(M(B(2.4, 1.6, 2.3), body, [0, 1.75, 2.8], [0, 0, 0], {hull: 0.03, lw: 1.4}));                    // cab
  g.add(M(B(2.2, 1.1, 1.4), body, [0, 1.5, 4.5], [0, 0, 0], {hull: 0.03, lw: 1.4}));                     // hood
  g.add(M(B(2.0, 0.8, 0.06), toon('#6f8a8c', {rough: 0.08}), [0, 2.2, 3.97], [0, 0, 0], false));
  g.add(M(B(2.6, 0.35, 5.6), MAT.woodDark, [0, 1.1, -0.9], [0, 0, 0], {hull: 0.03, lw: 1.4}));          // flatbed
  for (const z of [3.9, -0.4, -2.6]) for (const s of [-1, 1]) g.add(M(C(0.55, 0.55, 0.45, 16), toon('#1f1f20', {rough: 0.9}), [s * 1.2, 0.55, z], [0, 0, Math.PI / 2], {hull: 0.02, edges: false}));
  g.rotation.y = Math.PI / 2;
  return g;
}

// numbered sandstone block
function block(label, {w = 2.6, h = 1.7, d = 1.8, seed = 1} = {}) {
  const tex = textTex([label], {w: 512, h: 256, bg: '#d9a46a', fg: '#f4f0e6', size: 150, seed, border: false, wear: 1.5});
  const side = SANDSEAM;
  return M(B(w, h, d), [side, side, side, side, toon('#fff', {map: tex, bump: tex, bumpScale: 2}), side], [0, h / 2, 0], [0, 0, 0], {hull: 0.04, lw: 1.4});
}

// steel-pipe scaffold with plank decks in front of a colossus (local: statue origin)
function scaffold(seed = 1) {
  const g = new THREE.Group(); const pipe = toon('#8d9298', {rough: 0.4, metal: 0.6});
  for (const x of [-3.7, 3.7]) for (const z of [4.1, 8.9]) g.add(M(C(0.07, 0.07, 18.6, 8), pipe, [x, 9.3, z], [0, 0, 0], false));
  for (const y of [10.4, 15.4]) { for (const z of [4.1, 8.9]) g.add(M(C(0.06, 0.06, 7.4, 6), pipe, [0, y + 1.0, z], [0, 0, Math.PI / 2], false));
    for (let x = -3.4; x <= 3.4; x += 0.42) g.add(M(B(0.4, 0.07, y > 12 ? 3.4 : 4.6), MAT.wood, [x, y, y > 12 ? 6.0 : 6.5], [0, 0, 0], {hull: 0, lw: 1}));
    for (const s of [-1, 1]) g.add(M(C(0.06, 0.06, 4.8, 6), pipe, [s * 3.7, y + 1.0, 6.5], [Math.PI / 2, 0, 0], false)); }
  for (let y = 2; y < 18; y += 3.2) g.add(M(C(0.05, 0.05, 5.4, 6), pipe, [3.7, y + 1.4, 6.5], [Math.PI / 2 - 0.55, 0, 0], false)); // braces
  return g;
}

function felucca(seed = 1) {
  const g = new THREE.Group(); const b = rowboat(seed); b.scale.setScalar(1.7); g.add(b);
  g.add(M(C(0.07, 0.09, 6.5, 8), MAT.woodDark, [0.6, 3.6, 0], [0, 0, -0.05], false));
  const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(2.6, 0.4), new THREE.Vector2(-0.9, 5.2)]);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sh), toon('#f1e8d6', {side: THREE.DoubleSide})); sail.position.set(-0.6, 1.4, 0.1); sail.castShadow = true; g.add(sail);
  return g;
}

function palm(r) {
  const g = new THREE.Group(); const H = 6 + r() * 4, lean = (r() - 0.5) * 0.5; let p = new THREE.Vector3();
  const trunk = painted('#8a6a48', 900, [1, 4], (gg, w, h) => { for (let y = 0; y < h; y += 18) { gg.fillStyle = 'rgba(60,40,25,0.4)'; gg.fillRect(0, y, w, 5); } }, 1);
  for (let i = 0; i < 8; i++) { const seg = M(C(0.2, 0.24, H / 8 + 0.05, 8), trunk, [0, 0, 0], [0, 0, 0], false); const q = new THREE.Vector3(lean * i * 0.12, H / 8, 0); seg.position.copy(p).addScaledVector(q, 0.5); seg.rotation.z = -lean * 0.4; g.add(seg); p.add(q); }
  const leaf = toon('#5c8a3a', {side: THREE.DoubleSide});
  for (let k = 0; k < 11; k++) { const a = k / 11 * 6.28 + r() * 0.3; const L = 2.6 + r() * 1.2;
    const sh = new THREE.Shape(); sh.moveTo(0, -0.05); sh.quadraticCurveTo(L * 0.5, 0.5, L, -0.6); sh.quadraticCurveTo(L * 0.5, 0.15, 0, 0.05);
    const f = new THREE.Mesh(new THREE.ShapeGeometry(sh), leaf); f.position.copy(p); f.rotation.set(0, a, -0.25 - r() * 0.35); f.castShadow = true; g.add(f); }
  return g;
}

export function buildWorld() {
  initMats(); stoneMats();
  const scene = new THREE.Scene();
  const root = new THREE.Group(); scene.add(root);
  const sky = skyDome(); scene.add(sky);
  scene.fog = new THREE.Fog('#eadcc0', 90, 520);
  const hemi = new THREE.HemisphereLight('#e6eef2', '#b48d5c', 1.3); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0d4', 3.0);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 3; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05;
  Object.assign(key.shadow.camera, {left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 220});
  scene.add(key); scene.add(key.target);
  const anim = [], A = {}, chars = [];
  const fx = makeFX(root); const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  // walk a character back and forth between two points (pure function of t); faces the way it walks
  const shuttle = (c, a, b, speed, off, {pause = 0.6, onArrive} = {}) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), leg = L / speed + pause, P = 2 * leg;
    return (t) => { const u = (((t + off * P) % P) + P) % P, back = u >= leg, v = back ? u - leg : u, k = Math.min(1, v / (L / speed));
      const f = back ? 1 - k : k, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f;
      c.root.position.x = x; c.root.position.z = z; c.state.walking = k < 1 ? 1 : 0;
      const dir = back ? -1 : 1; c.state.target = V3(x + (b[0] - a[0]) * dir, c.root.position.y, z + (b[1] - a[1]) * dir);
      if (onArrive) onArrive(back, k);
      return {x, z, back, k}; };
  };
  const T1 = SHOT_T[1], T2 = SHOT_T[2];
  const person = (o, p, parent = root) => { const c = makeCharacter(o); c.root.position.set(...p); parent.add(c.root); chars.push(c); return c; };
  const rc = rng(77);
  for (let i = 0; i < 9; i++) { const c = cloud(rc, '#fbf6ec'); c.position.set(-160 + i * 55 + rc() * 20, 70 + rc() * 25, -260 - rc() * 80); c.scale.setScalar(2.4); root.add(c); }

  // ---------- terrain: river bed, river terrace in front of the cliff, the plateau (cliff), far bank, the dam ----------
  root.add(ground(900, 700, MAT.sand, -1.2));
  const terraceY = (z) => (z < 13 ? 0 : z < 19 ? -(z - 13) * 0.25 : -1.5);
  { const t = M(B(320, 1.5, 15), MAT.sand, [20, -0.75, 5.5], [0, 0, 0], {hull: 0, edges: false}); root.add(t);
    const sl = M(B(320, 0.4, 6.4), MAT.sand, [20, -0.95, 16], [Math.atan(0.25), 0, 0], {hull: 0, edges: false}); root.add(sl); }
  root.add(M(B(460, 40, 218), ROCK, [30, 20, -111], [0, 0, 0], {hull: 0, lw: 1.6, thresh: 40}));
  // plateau top is sand
  root.add(M(B(460, 0.3, 218), MAT.sand, [30, 40.15, -111], [0, 0, 0], {hull: 0, edges: false}));
  root.add(M(B(700, 4, 80), MAT.sand, [30, 1.0, 190], [0, 0, 0], {hull: 0, edges: false})); // far bank
  { const r = rng(32); for (let i = 0; i < 26; i++) { const p = palm(r); p.position.set(-200 + i * 18 + r() * 8, 3, 160 + r() * 14); root.add(p); } }
  { const r = rng(33); for (const x of [-48, -42, -37, 40, 46, 53, 60, 67]) { const p = palm(r); p.position.set(x + r() * 2, 0, 9 + r() * 3); root.add(p); } }
  // the High Dam far down the river
  { const d = new THREE.Group(); d.position.set(250, 0, 95); root.add(d);
    d.add(M(B(26, 36, 190), CONCRETE, [0, 16, 0], [0, 0, 0], {hull: 0.1, lw: 1.6}));
    d.add(M(B(30, 2, 190), CONCRETE, [-4, 35, 0], [0, 0, 0], {hull: 0.1, lw: 1.4}));
    for (const z of [-50, 0, 45]) d.add(crane(new THREE.Vector3(-6, 37, z), new THREE.Vector3(-22, 58, z + 8), 5).group); }
  // the Nile (later Lake Nasser rising)
  const water = waterSurface(520, 300, {color: '#1d6f8e', seg: 230, ground: (x, z) => (z < -2 ? 99 : terraceY(z))}); water.position.set(30, -0.45, 140); root.add(water); water.material.envMapIntensity = 0.55; water.material.clearcoat = 0.35; water.material.sheen = 0;
  const lakeLevel = (t) => 22 * ease(ramp(t, S[10].start - 0.5, TOTAL - 4.5));
  anim.push((t) => water.userData.update(t, 0.4, 0, lakeLevel(t)));

  // ---------- old temple at the river (shots 0 + 1) ----------
  const old = temple(); root.add(old.group);
  const st3 = old.statues[2];
  A.face = anchor(st3.parts.head, [0, 1.95, 1.62], [0, 0, 1]);
  const cut = M(B(41, 31, 2.2), toon('#b98552', {rough: 0.95}), [0, 15.5, -3.2], [0, 0, 0], {hull: 0, lw: 1.4}); root.add(cut); cut.visible = false; // raw cut after removal
  anim.push((t) => { const gone = t > T2 + 2.2; old.group.visible = !gone; cut.visible = gone; });
  scatterGround(root, [-40, 70, -1, 13], {seed: 401, pebbles: 2600, rocks: 70, tufts: 40, palette: ['#b8895a', '#c99a68', '#9c7148', '#d9b083', '#8a6540'], grass: ['#8c8a4a', '#a39a58'], groundY: () => 0, keep: (x, z) => Math.abs(x) > 20 || z > 9.6});

  // shot 0 (1964): felucca with a rower, villagers, an engineer looking at the dam, kids, a tourist photographing
  const L0 = new THREE.Group(); root.add(L0);
  const fel = felucca(3); L0.add(fel);
  const rower = person({hat: 'turban', hatColor: '#f2ede2', jacket: '#e8e2d4', jacket2: '#cfc6b4', seed: 301, action: 'row', prop: 'oars'}, [0, 0, 0], L0);
  anim.push((t) => { const x = -14 + t * 0.8, z = 26; const h = waveH(x, z, t, 0.4) - 0.45;
    fel.position.set(x, 0.1 + h, z); fel.rotation.set(0, 0.08, (waveH(x - 1, z, t, 0.4) - waveH(x + 1, z, t, 0.4)) * 0.3); rower.root.position.set(x - 0.6, 0.75 + h, z + 0.1); });
  person({hat: 'helmet', hatColor: '#f2f2ea', jacket: '#e9e4d8', jacket2: '#c9c2b2', seed: 302, glasses: true, action: 'read', prop: 'plan'}, [35.4, 0, 10.4], L0);
  person({hat: 'cap', hatColor: '#6a5440', jacket: '#4f6f8a', jacket2: '#3b5569', seed: 303, action: 'point'}, [36.6, 0, 12.2], L0);
  person({hat: 'none', jacket: '#c96b3c', jacket2: '#a5552e', seed: 304, scale: 0.62, action: 'waveBoth', hair: '#2a1a14'}, [35.9, 0, 12.9], L0);
  person({hat: 'none', jacket: '#2f8a8a', jacket2: '#246e6e', seed: 305, scale: 0.58, action: 'point', hair: '#2a1a14'}, [37.8, 0, 11.0], L0);
  for (const [x, z, o] of [[1.5, 13.0, {hat: 'turban', hatColor: '#f2ede2', jacket: '#e8e2d4', jacket2: '#cfc6b4', seed: 306, action: 'fist'}],
    [5.8, 13.8, {hat: 'none', jacket: '#8c5a6a', jacket2: '#6e4252', seed: 307, hair: '#2a1a14', tie: '#f1e6cf', action: 'photo', prop: 'camera'}],
    [8.6, 12.6, {hat: 'top', jacket: '#3e5c7a', jacket2: '#2f4760', seed: 308, action: 'point'}],
    [-2.2, 12.4, {hat: 'turban', hatColor: '#e0d4bc', jacket: '#7a6a52', jacket2: '#5f523f', seed: 309, action: 'idle'}],
    [3.6, 14.6, {hat: 'none', jacket: '#d9a21a', jacket2: '#b5860f', seed: 310, scale: 0.6, action: 'waveBoth', hair: '#2a1a14'}]]) person(o, [x, 0, z], L0);
  for (const [i, a, b, o] of [[0, [-6, 15.2], [11, 15.2], {hat: 'turban', hatColor: '#3a2c2e', jacket: '#2f5f8a', jacket2: '#244a6c', seed: 312, action: 'headLoad', prop: 'jar', hair: '#2a1a14'}],
    [1, [12, 15.8], [-4, 15.8], {hat: 'turban', hatColor: '#8c2f2a', jacket: '#d9a21a', jacket2: '#b5860f', seed: 313, action: 'headLoad', prop: 'basket', hair: '#2a1a14'}]]) {
    const c = person(o, [a[0], 0, a[1]], L0); const go = shuttle(c, a, b, 1.0, i * 0.37); anim.push((t) => go(t)); }
  anim.push((t) => { L0.visible = t < T1; });

  // ---------- shot 1 (1965-66): the cutting. Scaffolds, saw lines, banner, block yard, crane lifting the face ----------
  const L1 = new THREE.Group(); root.add(L1);
  for (const i of [2, 3]) { const s = scaffold(i); s.position.x = old.statues[i].group.position.x; L1.add(s); }
  // saw lines on statues 3 and 4 (thin dark cuts)
  const cuts = [];
  for (const i of [2, 3]) { const x = old.statues[i].group.position.x;
    [[6.4, 0.07, [0, 16.55, 4.05]], [6.0, 0.07, [0, 12.6, 3.95]], [0.07, 6.4, [0, 12.9, 3.95]], [7.7, 0.07, [0, 7.52, 6.95]], [0.07, 7.5, [-1.9, 3.75, 6.95]], [0.07, 7.5, [1.9, 3.75, 6.95]]].forEach(([w, h, p], j) => {
      const m = M(B(w, h, 0.05), DARK, [x + p[0], p[1], p[2]], [0, 0, 0], false); L1.add(m);
      cuts.push({m, horiz: w > h, t0: T1 + 0.4 + j * 0.5 + (i - 2) * 0.3, t1: T1 + 0.4 + j * 0.5 + (i - 2) * 0.3 + (j === 0 ? 9.0 : 6.5)}); }); }
  anim.push((t) => { for (const c of cuts) { const k = Math.max(0.02, Math.min(1, (t - c.t0) / (c.t1 - c.t0))); if (c.horiz) c.m.scale.x = k; else c.m.scale.y = k; } });
  const ban = banner(['SELAMATKAN ABU SIMBEL'], {w: 7.0, h: 1.6, pole: 0, bg: '#f4ecdc', fg: '#8c2f2a', size: 140, seed: 311});
  ban.group.children.slice(1).forEach((m) => { m.visible = false; }); ban.group.position.set(old.statues[2].group.position.x, 10.4 + 0.15, 9.0); L1.add(ban.group);
  anim.push((t) => ban.wave(t));
  const plat = (i) => old.statues[i].group.position.x;
  // sawyers on the decks, in pairs facing each other across the cut line; saw dust runs off the blade
  const faceSawyers = [];
  for (const [x, y, z, tx, ty, o, face] of [
    [plat(2) - 1.7, 15.45, 5.0, plat(2) - 0.2, 16.55, {hat: 'helmet', hatColor: '#e9e4d8', jacket: '#e8e2d4', jacket2: '#cfc6b4', seed: 321}, 1],
    [plat(2) + 1.3, 15.45, 5.2, plat(2) - 0.2, 16.55, {hat: 'turban', hatColor: '#f2ede2', jacket: '#7a6a52', jacket2: '#5f523f', seed: 322}, 1],
    [plat(3) - 1.4, 15.45, 5.0, plat(3) + 0.1, 16.55, {hat: 'turban', hatColor: '#e0d4bc', jacket: '#c96b3c', jacket2: '#a5552e', seed: 324}, 0],
    [plat(3) + 1.6, 15.45, 5.2, plat(3) + 0.1, 16.55, {hat: 'helmet', hatColor: '#f2f2ea', jacket: '#5d6b45', jacket2: '#47532f', seed: 325}, 0]]) {
    const c = person({...o, action: 'sawH', prop: 'bigsaw'}, [x, y, z], L1); c.state.target = V3(tx, ty, 4.1); fx.saw(c, {target: c.state.target, gy: y + 0.05, on: (t) => c.state.action === 'sawH'});
    if (face) faceSawyers.push(c); }
  // chisel men on the lower decks, cutting the vertical lines: stone chips fly on every blow
  for (const [x, z, tx, o] of [[plat(3) + 1.5, 7.3, plat(3) + 0.3, {hat: 'helmet', hatColor: '#e0a91f', jacket: '#4f6f8a', jacket2: '#3b5569', seed: 323}],
    [plat(3) - 1.0, 7.0, plat(3) + 0.3, {hat: 'cap', hatColor: '#6a5440', jacket: '#8c5a6a', jacket2: '#6e4252', seed: 326}]]) {
    const c = person({...o, action: 'chip', prop: 'chisel'}, [x, 10.45, z], L1); c.state.target = V3(tx, 11.6, 4.1); fx.strike(c, {rate: 1.6, hand: 0, target: c.state.target, gy: 10.5, reach: 0.3}); }
  // the world says no: supporters with flags at the foot of the statues
  for (const [x, z, o] of [[1.2, 12.4, {hat: 'none', jacket: '#3e5c7a', jacket2: '#2f4760', seed: 331, action: 'flag', prop: 'flag', hair: '#3a2a22'}],
    [3.4, 13.4, {hat: 'bowler', jacket: '#8c5a6a', jacket2: '#6e4252', seed: 332, action: 'cheer'}],
    [5.9, 12.8, {hat: 'none', jacket: '#d9a21a', jacket2: '#b5860f', seed: 333, action: 'cheer', hair: '#6b4a2a', glasses: true}],
    [8.2, 13.6, {hat: 'turban', hatColor: '#f2ede2', jacket: '#e8e2d4', jacket2: '#cfc6b4', seed: 334, action: 'flag', prop: 'flag'}],
    [10.6, 12.6, {hat: 'cap', hatColor: '#6a5440', jacket: '#2f8a8a', jacket2: '#246e6e', seed: 335, action: 'clap'}]]) person(o, [x, 0, z], L1);
  // block yard (right): numbered blocks, the 20-30 TON sign, chiselers, a painter, a measurer
  const labels = ['GA 17', 'GA 18', 'GA 31', 'GA 32', 'GB 04', 'GB 11', 'GC 08', 'GC 09', 'GD 21'];
  const yard = [];
  { const r = rng(341); labels.forEach((lb, i) => { const b = block(lb, {seed: 340 + i, w: 2.4 + r() * 0.6, h: 1.5 + r() * 0.5, d: 1.7 + r() * 0.4});
      b.position.set(20 + (i % 3) * 3.4 + r() * 0.4, 0, 4.5 + Math.floor(i / 3) * 3.0); b.position.y = b.geometry.parameters.height / 2; b.rotation.y = (r() - 0.5) * 0.15; L1.add(b); yard.push(b); }); }
  const nearBlock = (x, z) => { let best = null, bd = 1e9; for (const b of yard) { const d = Math.hypot(b.position.x - x, b.position.z - z); if (d < bd) { bd = d; best = b; } } return V3(best.position.x, 1.0, best.position.z); };
  const tonSign = signBoard(['20-30 TON'], {w: 2.6, h: 0.9, post: 1.0, size: 170, seed: 345}); tonSign.position.set(17.2, 0, 9.8); tonSign.rotation.y = 0.3; L1.add(tonSign);
  anim.push((t) => { const k = ease(ramp(t, wordTime(5, 'dua') - 0.3, wordTime(5, 'dua') + 0.3)); tonSign.scale.set(1, Math.max(0.01, k), 1); });
  for (const [x, z, o, act, prop, rate] of [[21.9, 6.2, {hat: 'turban', hatColor: '#f2ede2', jacket: '#e8e2d4', jacket2: '#cfc6b4', seed: 351}, 'chip', 'chisel', 1.6],
    [27.4, 12.2, {hat: 'cap', hatColor: '#6a5440', jacket: '#c96b3c', jacket2: '#a5552e', seed: 353}, 'pound', 'mallet', 1.1],
    [28.6, 8.1, {hat: 'turban', hatColor: '#e0d4bc', jacket: '#5d6b45', jacket2: '#47532f', seed: 354}, 'chip', 'chisel', 1.6]]) {
    const c = person({...o, action: act, prop}, [x, 0, z], L1); c.state.target = nearBlock(x, z);
    fx.strike(c, {rate, hand: act === 'chip' ? 0 : 1, target: c.state.target, gy: 0, reach: act === 'chip' ? 0.3 : 0.55, n: act === 'chip' ? 7 : 10}); }
  // a team moves a cut block on log rollers: two push from behind, one hauls on a rope in front
  { const g = new THREE.Group(); L1.add(g); const b = block('GC 12', {seed: 356, w: 2.4, h: 1.5, d: 1.7}); b.position.y += 0.36; g.add(b);
    const rollers = [-0.85, 0, 0.85].map((x) => { const r = M(C(0.18, 0.18, 2.1, 12), MAT.woodDark, [x, 0.18, 0], [Math.PI / 2, 0, 0], {hull: 0.01, lw: 1.2}); g.add(r); return r; });
    const p1 = person({hat: 'turban', hatColor: '#f2ede2', jacket: '#7a6a52', jacket2: '#5f523f', seed: 357, action: 'push'}, [0, 0, 0], L1);
    const p2 = person({hat: 'helmet', hatColor: '#e9e4d8', jacket: '#4f6f8a', jacket2: '#3b5569', seed: 358, action: 'push'}, [0, 0, 0], L1);
    const p3 = person({hat: 'cap', hatColor: '#6a5440', jacket: '#d9a21a', jacket2: '#b5860f', seed: 359, action: 'haul'}, [0, 0, 0], L1);
    const front = V3(0, 0.9, 0); fx.rope(p3, () => front, {hand: 1});
    const t0 = S[5].start - 1.6, t1 = S[6].end;
    anim.push((t) => { const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))), x = 18.2 + u * 4.0, z = 12.45, mv = u > 0 && u < 1 ? 1 : 0;
      g.position.set(x, 0, z); rollers.forEach((r) => { r.rotation.y = -(x - 18.2) / 0.18; });
      p1.root.position.set(x - 1.75, 0, z - 0.45); p2.root.position.set(x - 1.95, 0, z + 0.55); p3.root.position.set(x + 3.4, 0, z + 0.15);
      const bc = V3(x, 1.0, z); p1.state.target = bc; p2.state.target = bc; p3.state.target = bc; front.set(x + 1.2, 0.95, z);
      for (const p of [p1, p2, p3]) p.state.walking = mv; }); }
  // rubble carriers: baskets of cut stone from the scaffold to the spoil heap and back
  { const heap = M(new THREE.ConeGeometry(2.0, 1.3, 16), MAT.sand, [15.6, 0.62, 9.6], [0, 0, 0], {hull: 0.01, edges: false}); L1.add(heap);
    const rr = rng(360); for (let i = 0; i < 14; i++) L1.add(M(new THREE.DodecahedronGeometry(0.16 + rr() * 0.2, 0), SANDSEAM, [15.6 + (rr() - 0.5) * 3.4, 0.15, 9.6 + (rr() - 0.5) * 2.6], [rr() * 3, rr() * 3, 0], {hull: 0.01, lw: 1}));
    [[8.6, 10.3, 0.0, '#e8e2d4', '#cfc6b4'], [8.9, 10.9, 0.34, '#2f8a8a', '#246e6e'], [8.4, 11.5, 0.68, '#c96b3c', '#a5552e']].forEach(([x, z, off, j1, j2], i) => {
      const c = person({hat: i === 1 ? 'cap' : 'turban', hatColor: '#f2ede2', jacket: j1, jacket2: j2, seed: 364 + i, action: 'headLoad', prop: 'basket', hair: '#2a1a14'}, [x, 0, z], L1);
      const go = shuttle(c, [x, z], [14.0, z], 1.15, off); anim.push((t) => go(t)); }); }
  // the crane that lifts Ramses' face, foreman, rope men
  const cr = crane(new THREE.Vector3(-8, 3.2, 12), new THREE.Vector3(4.55, 31, 2.6), 7); L1.add(cr.group);
  person({hat: 'helmet', hatColor: '#f2f2ea', jacket: '#e9e4d8', jacket2: '#c9c2b2', seed: 361, action: 'signal'}, [-0.8, 0, 13.4], L1);
  const head = st3.parts.head, h0 = head.position.clone(), tl0 = wordTime(6, 'diangkat') - 0.2, tl1 = S[6].end + 0.4;
  // tag-line men steady the 20 t face with ropes tied to it, walking back as it swings out
  const tag = [[2.2, 14.6, {hat: 'turban', hatColor: '#f2ede2', jacket: '#7a6a52', jacket2: '#5f523f', seed: 362}, -1.6], [7.2, 14.9, {hat: 'cap', hatColor: '#6a5440', jacket: '#4f6f8a', jacket2: '#3b5569', seed: 363}, 1.6]].map(([x, z, o, lx]) => {
    const c = person({...o, action: 'haul'}, [x, 0, z], L1); const end = new THREE.Vector3();
    const tie = () => head.localToWorld(end.set(lx, -1.2, 1.4)); c.state.target = new THREE.Vector3(); fx.rope(c, () => tie(), {hand: 1, on: (t) => t > tl0 - 0.6});
    return {c, x, z, tie}; });
  anim.push((t) => { const k = ease(ramp(t, tl0, tl1)); const mv = t > tl0 && t < tl1 ? 1 : 0;
    for (const g of tag) { g.c.root.position.set(g.x, 0, g.z + k * 2.2); g.c.state.walking = mv * 0.7; g.c.state.target.copy(g.tie()); g.c.state.action = t > tl0 - 0.6 ? 'haul' : 'idle'; }
    // the face sawyers finish, then reach up to guide the face off its seat
    for (const c of faceSawyers) { const lift = t > tl0 - 0.3; c.state.action = lift ? 'guide' : 'sawH'; if (lift) c.state.target = head.getWorldPosition(new THREE.Vector3()); } });
  anim.push((t) => {
    const k = ease(ramp(t, tl0, tl1)), up = Math.min(1, k * 1.6), out = Math.max(0, (k - 0.35) / 0.65);
    head.position.set(h0.x, h0.y + up * 4.0 + out * 0.6, h0.z + out * 3.0); head.rotation.z = Math.sin(t * 1.3) * 0.015 * k;
    const hy = h0.y + up * 4.0 + out * 0.6 + 8.2; cr.setHook(Math.min(cr.tip.y - 1.2, hy)); cr.group.visible = t > T1;
  });
  // truck: loaded with a numbered block, drives off toward the hill road
  const tk = truck(1); L1.add(tk); const tb = block('GA 17', {seed: 371, w: 2.4, h: 1.5, d: 1.8}); tb.position.set(0, 1.25 + 0.75, -0.9); tb.rotation.y = Math.PI / 2; tk.add(tb);
  const painter = person({hat: 'none', jacket: '#e8e2d4', jacket2: '#cfc6b4', seed: 372, action: 'paint', prop: 'brush', hair: '#2a1a14'}, [29.5, 0, 12.6], L1);
  const ladderBox = M(B(0.9, 0.6, 0.9), MAT.woodDark, [29.5, 0.3, 12.6], [0, 0, 0], {hull: 0.02, lw: 1.2}); L1.add(ladderBox); painter.root.position.y = 0.6;
  const tGo = S[7].start + 1.4;
  anim.push((t) => { const u = Math.max(0, t - tGo); tk.position.set(34.2 + u * u * 1.6, 0, 13.6); painter.state.action = t < tGo ? 'paint' : 'waveBoth';
    painter.state.target = V3(tk.position.x - 0.9, 2.0, 13.6); });
  anim.push((t) => { L1.visible = t >= T1 && t < T2 + 2.2; });
  // the scaffold, saw lines and blocks must not show before the dive (they are inside L1)

  // ---------- shot 2: the new site on the plateau, 65 m higher ----------
  const L2 = new THREE.Group(); L2.position.set(NX, NY + 0.3, NZ); root.add(L2);
  const nt = temple({seams: true}); L2.add(nt.group);
  // concrete dome behind (the temple rooms), and the artificial mountain that is heaped over it
  const dome = M(new THREE.SphereGeometry(26, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), CONCRETE, [0, 0, -28], [0, 0, 0], {hull: 0.1, lw: 1.4, thresh: 50}); dome.scale.set(1, 0.95, 0.9); L2.add(dome);
  for (let i = 0; i < 9; i++) { const rib = M(new THREE.TorusGeometry(26.1, 0.35, 6, 40, Math.PI), CONCRETE, [0, 0, -28], [0, i / 9 * Math.PI, 0], {hull: 0, edges: false}); rib.scale.set(1, 0.95, 0.9); L2.add(rib); }
  const hillGeo = new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2); { const p = hillGeo.attributes.position, r = rng(61);
    const noise = (x, z) => Math.sin(x * 3.1 + 1) * Math.cos(z * 2.7) * 0.06 + Math.sin(x * 7.3 + z * 5.1) * 0.03 + Math.sin(x * 13 - z * 11) * 0.015;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + noise(x, z) * (0.3 + y); p.setXYZ(i, x * k, y * k, z * k); } hillGeo.computeVertexNormals(); void r; }
  const hill = M(hillGeo, ROCK, [0, 0, -40], [0, 0, 0], {hull: 0, edges: false}); hill.scale.set(46, 0.01, 36); L2.add(hill);
  const tH0 = S[10].start + 0.1, tH1 = S[10].end + 0.3;
  anim.push((t) => { const k = ease(ramp(t, tH0, tH1)); hill.scale.set(46, Math.max(0.01, 42 * k), 36); hill.visible = k > 0.001; });
  // assembly: facade courses and statue parts settle in from above, one by one (the giant puzzle)
  const tA = SHOT_T[2] + 1.6, items = [];
  nt.courses.forEach((m, i) => { if (i >= 2) items.push({o: m, t: tA + (i - 2) * 0.45, d: 3}); });
  const order = [['thighs', 0], ['torso', 0.9], ['head', 1.8]];
  for (const [part, dt] of order) nt.statues.forEach((s, j) => { if (j === 1 && part !== 'thighs') return; items.push({o: s.parts[part], t: tA + dt + j * 0.22, d: 7}); });
  items.push({o: nt.top, t: tA + 2.1, d: 3}); items.push({o: nt.door, t: tA + 0.4, d: 3});
  for (const it of items) it.y0 = it.o.position.y;
  anim.push((t) => { for (const it of items) { const k = ease(ramp(t, it.t, it.t + 0.75)); it.o.position.y = it.y0 + (1 - k) * it.d; it.o.visible = t > it.t - 0.05; } });
  const cr2 = crane(new THREE.Vector3(26, 3.2, 20), new THREE.Vector3(4.55, 30, 6), 9); L2.add(cr2.group);
  const ntHead = nt.statues[2].parts.head, nh0 = ntHead.position.y;
  anim.push((t) => { cr2.setHook(Math.min(cr2.tip.y - 1.2, ntHead.position.y + 8.2 + (ntHead.visible ? 0 : 6))); cr2.group.visible = t < S[11].start - 0.5; });
  void nh0;
  // workers at the new site: engineers with plans, signalling foreman, shovellers on the growing mountain
  const L2w = new THREE.Group(); L2.add(L2w);
  for (const [x, z, o] of [[-8.5, 13.5, {hat: 'helmet', hatColor: '#f2f2ea', jacket: '#e9e4d8', jacket2: '#c9c2b2', seed: 401, action: 'read', prop: 'plan', glasses: true}],
    [-6.2, 14.6, {hat: 'helmet', hatColor: '#e0a91f', jacket: '#3e5c7a', jacket2: '#2f4760', seed: 402, action: 'explain'}],
    [6.5, 13.2, {hat: 'helmet', hatColor: '#f2f2ea', jacket: '#c96b3c', jacket2: '#a5552e', seed: 403, action: 'signal'}],
  ]) person(o, [x, 0, z], L2w);
  const W2 = (x, y, z) => V3(NX + x, NY + 0.3 + y, NZ + z);
  { // tag line on the head being set down by the crane
    const c = person({hat: 'turban', hatColor: '#f2ede2', jacket: '#7a6a52', jacket2: '#5f523f', seed: 404, action: 'haul'}, [10.5, 0, 16.0], L2w); const end = new THREE.Vector3();
    const tie = () => ntHead.localToWorld(end.set(1.6, -1.0, 1.4)); c.state.target = new THREE.Vector3(); fx.rope(c, () => tie(), {hand: 1, on: () => ntHead.visible});
    anim.push(() => { c.state.target.copy(tie()); c.state.action = ntHead.visible ? 'haul' : 'idle'; });
    // a mason with a mallet dresses a numbered block before it goes up
    const b = block('GB 07', {seed: 406}); b.position.set(3.4, b.position.y, 16.0); L2w.add(b);
    const m = person({hat: 'cap', hatColor: '#6a5440', jacket: '#5d6b45', jacket2: '#47532f', seed: 405, action: 'pound', prop: 'mallet'}, [1.3, 0, 16.4], L2w);
    m.state.target = W2(3.4, 1.0, 16.0); fx.strike(m, {rate: 1.1, hand: 1, target: m.state.target, gy: NY + 0.3, reach: 0.55, n: 10});
    // masons at the colossi's feet, chiselling the joints so the cuts disappear
    for (const [sx, s, o] of [[-13.6, 1, {hat: 'turban', hatColor: '#e0d4bc', jacket: '#c96b3c', jacket2: '#a5552e', seed: 407}], [4.55, -1, {hat: 'helmet', hatColor: '#f2f2ea', jacket: '#e8e2d4', jacket2: '#cfc6b4', seed: 408}],
      [13.6, 1, {hat: 'turban', hatColor: '#f2ede2', jacket: '#4f6f8a', jacket2: '#3b5569', seed: 409}]]) {
      const c = person({...o, action: 'chip', prop: 'chisel'}, [sx + s * 2.4, 0, 10.6], L2w); c.state.target = W2(sx + s * 1.2, 0.7, 9.9);
      fx.strike(c, {rate: 1.6, hand: 0, target: c.state.target, gy: NY + 0.3, reach: 0.3}); } }
  anim.push((t) => { L2w.visible = t < S[11].start - 0.6; });
  const hillTop = (x, z) => { const r2 = (x / 46) ** 2 + ((z + 40) / 36) ** 2; return r2 < 1 ? Math.sqrt(1 - r2) * hill.scale.y : 0; };
  const diggers = []; for (const [x, z] of [[24, -8], [27, -16], [-24, -10], [-27, -18], [19, -5], [31, -22]]) {
    const c = person({hat: diggers.length % 3 === 1 ? 'cap' : 'turban', hatColor: '#f2ede2', jacket: ['#e8e2d4', '#7a6a52', '#4f6f8a'][diggers.length % 3], jacket2: ['#cfc6b4', '#5f523f', '#3b5569'][diggers.length % 3], seed: 410 + diggers.length, action: 'scoop', prop: 'shovel'}, [x, 0, z], L2); diggers.push(c);
    const d = V3(-x, 0, -40 - z).normalize(), tg = W2(x + d.x * 2.2, 0, z + d.z * 2.2);
    c.state.target = tg; anim.push(() => { tg.y = NY + 0.3 + Math.min(1.6, hillTop(x + d.x * 2.2, z + d.z * 2.2)) + 0.1; });
    fx.toss(c, {rate: 0.75, at: 0.72, hand: 1, target: tg}); }
  // wheelbarrows bring sand from the trucks to the foot of the growing mountain
  for (const [i, a, b] of [[0, [42, -2], [29, -11]], [1, [44, -9], [33, -19]]]) {
    const wb = wheelbarrow(470 + i); L2.add(wb);
    const c = person({hat: 'turban', hatColor: '#f2ede2', jacket: i ? '#8c5a6a' : '#5d6b45', jacket2: i ? '#6e4252' : '#47532f', seed: 475 + i, action: 'barrow'}, [a[0], 0, a[1]], L2);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), sp = 1.3, leg = L / sp + 0.8, P = 2 * leg;
    anim.push((t) => { const u = (((t + i * 3.1) % P) + P) % P, back = u >= leg, v = back ? u - leg : u, k = Math.min(1, v / (L / sp)), f = back ? 1 - k : k;
      const dx = (b[0] - a[0]) / L * (back ? -1 : 1), dz = (b[1] - a[1]) / L * (back ? -1 : 1);
      const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f;
      wb.position.set(x, 0, z); wb.rotation.y = Math.atan2(-dz, dx); wb.children[1] && (wb.children[1].visible = !back);
      c.root.position.set(x - dx * 1.45, 0, z - dz * 1.45); c.state.walking = k < 1 ? 1 : 0; c.state.target = W2(x + dx, 0.6, z + dz);
      wb.visible = c.root.visible = t < S[11].start; }); }
  // the 65 METER sign and a surveyor at the plateau edge, looking down at the river
  const s65 = signBoard(['65 METER'], {w: 3.0, h: 1.0, post: 1.2, size: 170, seed: 420}); s65.position.set(-20, 0, 52); s65.rotation.y = -0.45; L2.add(s65);
  const s200 = signBoard(['200 M KE SUNGAI'], {w: 3.6, h: 0.8, post: 0.6, size: 120, seed: 421}); s200.position.set(-14.5, 0, 53); s200.rotation.y = -0.45; L2.add(s200);
  person({hat: 'helmet', hatColor: '#e0a91f', jacket: '#4f6f8a', jacket2: '#3b5569', seed: 422, action: 'pointDown'}, [-17.5, 0, 51.0], L2);
  { const c = person({hat: 'helmet', hatColor: '#f2f2ea', jacket: '#e9e4d8', jacket2: '#c9c2b2', seed: 423, action: 'survey'}, [-22.5, 0, 50.7], L2); c.state.target = W2(-21.5, 1.5, 50.0); }
  { const tri = new THREE.Group(); tri.position.set(-21.5, 0, 50.0); L2.add(tri); // surveyor's theodolite
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28; tri.add(M(C(0.03, 0.03, 1.5, 6), MAT.wood, [Math.cos(a) * 0.3, 0.72, Math.sin(a) * 0.3], [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35], false)); }
    tri.add(M(B(0.25, 0.3, 0.45), YELLOW, [0, 1.6, 0], [0, 0, 0], {hull: 0.01, lw: 1})); }
  { const tex = paintTex('#f4ecdc', {seed: 425, w: 256, h: 2048, wear: 0.5, draw: (g, w, h) => {
      for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f4ecdc' : '#b5342a'; g.fillRect(0, h - (i + 1) * h / 13, w, h / 13); }
      g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2); g.fillStyle = '#1b1b1b'; g.font = 'bold 170px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(244,236,220,0.92)'; g.fillRect(-640, -110, 1280, 220); g.fillStyle = '#1b1b1b'; g.fillText('65 METER', 0, 8); g.restore(); }});
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 39), toon('#fff', {map: tex, side: THREE.DoubleSide})); strip.position.set(-14, -19.8, 58.05 - 0.0); strip.castShadow = true; L2.add(strip);
    strip.position.z = -2 - NZ + 0.12; }
  // the opening, 1968: a crowd walks in, flags, cheering, clapping, photographers, a speaker
  const crowd = []; { const r = rng(430); const acts = ['flag', 'cheer', 'clap', 'cheer', 'photo', 'clap', 'flag', 'waveBoth', 'cheer', 'clap', 'photo', 'cheer', 'flag', 'clap', 'cheer', 'waveBoth', 'clap', 'cheer'];
    const pal = [['#3e5c7a', '#2f4760'], ['#8c5a6a', '#6e4252'], ['#e8e2d4', '#cfc6b4'], ['#c96b3c', '#a5552e'], ['#5d6b45', '#47532f'], ['#d9a21a', '#b5860f'], ['#2f8a8a', '#246e6e'], ['#7a6a52', '#5f523f']];
    const hats = ['turban', 'none', 'bowler', 'cap', 'turban', 'none', 'helmet'];
    acts.forEach((a, i) => { const [j1, j2] = pal[i % pal.length]; const c = person({hat: hats[i % hats.length], hatColor: ['#f2ede2', '#3a2c2e', '#6a5440'][i % 3], jacket: j1, jacket2: j2, seed: 440 + i, action: a,
      prop: a === 'flag' ? 'flag' : a === 'photo' ? 'camera' : null, scale: i % 7 === 3 ? 0.62 : 1, hair: '#2a1a14', glasses: i % 5 === 2}, [0, 0, 0], L2);
      const sp = [-11 + (i % 6) * 4.4 + r() * 1.2, 12.5 + Math.floor(i / 6) * 3.4 + r() * 1.0]; crowd.push({c, sp, from: sp[0] + 30 + r() * 10, d: r() * 0.8}); }); }
  const speaker = person({hat: 'none', jacket: '#2f2b2d', jacket2: '#1f1d1e', seed: 470, action: 'point', glasses: true, hair: '#3a2a22'}, [0, 1.0, 8.6], L2);
  const podium = M(B(1.4, 1.0, 0.9), MAT.woodDark, [0, 0.5, 9.4], [0, 0, 0], {hull: 0.02, lw: 1.2}); L2.add(podium);
  const ban68 = banner(['ABU SIMBEL 1968'], {w: 9, h: 1.5, pole: 7.2, bg: '#f4ecdc', fg: '#1b1b1b', size: 140, seed: 471}); ban68.group.position.set(0, 0, 11); L2.add(ban68.group);
  const flags = []; for (const x of [-16, -9, 9, 16]) { const f = banner([' '], {w: 1.8, h: 1.2, pole: 6, bg: '#f4f1ea', seed: 480 + x}); const tex = paintTex('#f4f1ea', {seed: 481, w: 256, h: 170, wear: 0.2, draw: (g, w, h) => { g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, h / 3); g.fillStyle = '#1b1b1b'; g.fillRect(0, h * 2 / 3, w, h / 3); g.fillStyle = '#1f8a3b'; for (const fx of [0.38, 0.62]) { g.beginPath(); g.arc(w * fx, h / 2, 12, 0, 7); g.fill(); } }});
    f.group.children[0].material = toon('#fff', {map: tex, side: THREE.DoubleSide}); f.group.position.set(x, 0, 18); L2.add(f.group); flags.push(f); }
  const tC = S[11].start - 1.4;
  anim.push((t) => {
    const on = t > tC - 0.5; speaker.root.visible = on; podium.visible = on; ban68.group.visible = on; flags.forEach((f) => { f.group.visible = on; f.wave(t); }); ban68.wave(t);
    for (const p of crowd) { const u = Math.min(1, Math.max(0, (t - tC - p.d) / 2.2)); const x = p.from + (p.sp[0] - p.from) * ease(u);
      p.c.root.position.set(x, 0, p.sp[1]); p.c.root.visible = on; p.c.state.walking = u > 0 && u < 1 ? 1 : 0; }
    for (const d of diggers) d.root.visible = t < S[11].start;
  });
  scatterGround(root, [NX - 60, NX + 60, NZ - 10, -6], {seed: 402, pebbles: 2600, rocks: 80, tufts: 30, palette: ['#b8895a', '#c99a68', '#9c7148', '#d9b083', '#8a6540'], grass: ['#8c8a4a', '#a39a58'], groundY: () => NY + 0.3, keep: (x, z) => Math.abs(x - NX) > 21 || z > NZ + 10});
  { const r = rng(490); for (let i = 0; i < 6; i++) { const b = block(['GA 31', 'GB 04', 'GC 08', 'GD 21', 'GA 18', 'GB 11'][i], {seed: 491 + i}); b.position.set(NX + 24 + (i % 3) * 3.2, NY + 0.3 + 0.85, NZ + 26 + Math.floor(i / 3) * 3); b.rotation.y = r() * 0.3; root.add(b); }
    const t2 = truck(2, '#7a5a3a'); t2.position.set(NX + 30, NY + 0.3, NZ + 33); t2.rotation.y = 0.4; root.add(t2); }
  return {scene, root, sky, key, hemi, anim, chars, A, post: [fx.update]};
}

// ---------- camera plan (see camera_plan.md) ----------
const V = (a) => new THREE.Vector3(...a);
export const ZOOM = {NEAR: 0.09, D0: 0.85, R: 12, P: 10, MOVE: 1.2};
function diveTable(pc, lc, u0, u1, a) {
  const rows = [];
  for (let k = 0; k <= 80; k++) {
    const u = u0 + (u1 - u0) * k / 80; const p = pc.getPoint(u);
    rows.push({p, l: lc.getPoint(u), ld: Math.log(Math.max(p.distanceTo(a.pt), ZOOM.D0))});
  }
  for (let k = 1; k <= 30; k++) {
    const d = ZOOM.D0 * Math.pow(ZOOM.NEAR / ZOOM.D0, k / 30);
    rows.push({p: a.pt.clone().addScaledVector(a.n, d), l: a.pt.clone(), ld: Math.log(d)});
  }
  for (let k = 1; k < rows.length; k++) rows[k].ld = Math.min(rows[k].ld, rows[k - 1].ld - 1e-5);
  return rows;
}
export function diveAt(D, x, T) {
  const L0 = D.rows[0].ld, L1 = D.rows[D.rows.length - 1].ld, span = L0 - L1;
  const k = ZOOM.R * T / span, w = Math.min(1, Math.max(0, (k - 2) / (ZOOM.P - 2)));
  const h = (1 - w) * x * x + w * Math.pow(x, ZOOM.P);
  const target = L0 - span * h, R = D.rows;
  let lo = 0, hi = R.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R[m].ld > target) lo = m; else hi = m; }
  const f = (R[lo].ld - target) / Math.max(1e-9, R[lo].ld - R[hi].ld);
  return {p: R[lo].p.clone().lerp(R[hi].p, f), l: R[lo].l.clone().lerp(R[hi].l, f)};
}
const at = (a, d, up = 0) => ({p: a.pt.clone().addScaledVector(a.n, d).add(new THREE.Vector3(0, up, 0)).toArray(), l: a.pt.toArray()});
export function shotPlan(A) {
  const T = SHOT_T, D0 = ZOOM.D0, M = ZOOM.MOVE, FLY = 4.4;
  const K = (t, dep, p, l, r = 0) => ({t, h: Math.max(0, dep - t), p, l, r});
  const n = (x, y, z) => [NX + x, NY + y, NZ + z];
  const shots = [
    {loc: 0, outA: A.face, keys: [
      K(T[0], S[1].start - 0.7, [-15.0, 3.2, 47.0], [-2.0, 10.0, 0.0], 0.02),                 // the Nile, a felucca, the temple behind (1964)
      K(S[1].start - 0.7 + M, S[2].start - 0.6, [30.0, 2.4, 9.5], [44.0, 2.4, 13.0]),        // engineer and kids; the dam far down the river
      K(S[2].start - 0.6 + M, T[1] - M, [0.0, 4.6, 48.0], [0.0, 12.5, 0.0], -0.02),           // all four 20 m colossi, people at their feet
      {t: T[1], ...at(A.face, D0)}]},
    {loc: 1, inA: A.face, flyOut: true, keys: [
      {t: T[1], ...at(A.face, D0)},
      K(T[1] + M, S[4].start - 0.3, [9.5, 8.5, 34.0], [7.0, 10.5, 2.0]),                      // scaffolds, banner, supporters cheering
      K(S[4].start - 0.3 + M, S[5].start - 0.4, [9.0, 16.4, 13.5], [5.0, 16.4, 4.0], 0.02),   // sawyers at Ramses' face
      K(S[5].start - 0.4 + M, S[6].start - 0.5, [24.0, 9.0, 30.0], [24.0, 4.6, 10.6]),         // numbered blocks, 20-30 TON
      K(S[6].start - 0.5 + M, S[6].end - 0.2, [10.0, 11.0, 44.0], [2.5, 15.0, 4.0]),        // the crane lifts the face
      K(S[6].end - 0.2 + M, T[2] - FLY / 2, [27.5, 3.0, 25.0], [31.0, 2.0, 11.0], -0.02),   // painter numbers the block, truck leaves
      {t: T[2], p: [55, 60, 40], l: [80, 40, -40]}]},
    {loc: 2, flyIn: true, keys: [
      {t: T[2], p: [55, 60, 40], l: [80, 40, -40]},
      K(T[2] + FLY / 2, S[9].start - 0.5, n(3, 9.5, 49), n(0, 14, 0)),                         // reassembled like a giant puzzle
      K(S[9].start - 0.5 + M, S[10].start - 0.5, [12, 62, 78], [55, 18, 5], 0.02),     // 65 METER at the edge, river below
      K(S[10].start - 0.5 + M, S[11].start - 0.6, n(58, 32, 34), n(0, 12, -16)),             // the artificial mountain heaped over the dome
      K(S[11].start - 0.6 + M, S[12].start - 0.4, n(1.0, 3.6, 43), n(0, 12.5, 0)),             // the opening, 1968
      K(S[12].start - 0.4 + 2.4, 99, [60, 74, 118], [85, 34, -40])]},                          // wide: temple on the hill, lake below
  ];
  return shots.map((s) => {
    const P = s.keys.map((k) => V(k.p)), nn = P.length;
    const pc = new THREE.CatmullRomCurve3(P, false, 'centripetal');
    const lc = new THREE.CatmullRomCurve3(s.keys.map((k) => V(k.l)), false, 'centripetal');
    const T2 = s.keys.map((k) => k.t), H = s.keys.map((k) => k.h || 0);
    const out = {...s, v0: 0, v1: 0, pc, lc, R: s.keys.map((k) => k.r || 0), T: T2, H};
    if (s.inA) out.diveIn = {rows: diveTable(pc, lc, 1 / (nn - 1), 0, s.inA)};
    if (s.outA) out.diveOut = {rows: diveTable(pc, lc, (nn - 2) / (nn - 1), 1, s.outA)};
    return out;
  });
}

export function pathU(s, t) {
  const n = s.T.length;
  for (let i = 0; i < n - 1; i++) {
    const a = s.T[i] + s.H[i], b = s.T[i + 1];
    if (t < a) return i / (n - 1);
    if (t <= b) {
      const x = (t - a) / (b - a), x2 = x * x, x3 = x2 * x;
      const m0 = i === 0 ? s.v0 : 0, m1 = i === n - 2 ? s.v1 : 0;
      return (i + (-2 * x3 + 3 * x2) + m0 * (x3 - 2 * x2 + x) + m1 * (x3 - x2)) / (n - 1);
    }
  }
  return 1;
}
export function shotAt(t) {
  let i = 0; while (i < SHOT_T.length - 2 && t >= SHOT_T[i + 1]) i++;
  return i;
}
export {ease};
