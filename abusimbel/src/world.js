// Abu Simbel 1964-1968: one geography. The old temple carved in the river cliff (shots 0 and 1, same place, the
// dive into Ramses' face is the time jump to the cutting works), the new site on the plateau above (shot 2).
import * as THREE from 'three';
import {
  scatterGround, paintTex, MAT, initMats, M, B, C, toon, painted, crate, barrel, signBoard, banner, rowboat,
  ground, waterSurface, waveH, skyDome, cloud, textTex, rng, heightTex,
} from './kit.js';
import {makeCharacter} from './char.js';
import {makeFX} from './work.js';
import {wheelbarrow, sack} from './props.js';
import {CUTS, TOTAL, S, wordTime, ramp, ease} from './timing.js';

// 3 shots: river 1960-64 (s0-6) | the works at the old temple (s7-18) | the new site on the plateau (s19-25)
export const SHOT_T = [0, CUTS[7], CUTS[19], TOTAL];
export const SHOT_LOC = [0, 1, 2];
export const STORM = {key: '#fff', ki: 1, sky: '#fff', skyBot: '#fff', fog: '#fff', hemiS: '#fff', hemiG: '#fff', hi: 1, near: 1, far: 2};
export const stormK = () => 0;
// new site on the plateau
const NX = 85, NY = 40, NZ = -58;
export const LOC = [4, 4, NX];
export const LOCP = [[4, 0, 2], [4, 0, 2], [NX, NY, NZ + 6]];

// desert light: deep blue sky, sandy horizon haze, strong warm sun, warm sand bounce
export const LOOK = [
  {key: '#fff0d4', ki: 3.0, sky: '#3d8bd2', skyBot: '#f1e3c6', fog: '#eadcc0', hemiS: '#e6eef2', hemiG: '#b48d5c', hi: 1.3, near: 160, far: 900},
  {key: '#fff0d4', ki: 3.0, sky: '#3d8bd2', skyBot: '#f1e3c6', fog: '#eadcc0', hemiS: '#e6eef2', hemiG: '#b48d5c', hi: 1.3, near: 160, far: 900},
  {key: '#ffecc8', ki: 3.0, sky: '#3b88d0', skyBot: '#f0e0c0', fog: '#e8d8b8', hemiS: '#e6eef2', hemiG: '#b48d5c', hi: 1.3, near: 180, far: 950},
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
    const V2 = (x, y) => new THREE.Vector2(x, y), DW = 1.8, DH = 7.4;
    let shapes;
    if (!seams || y0 >= DH) shapes = [new THREE.Shape([V2(-w0, y0), V2(w0, y0), V2(w1, y1), V2(-w1, y1)])];
    else if (y1 <= DH) shapes = [new THREE.Shape([V2(-w0, y0), V2(-DW, y0), V2(-DW, y1), V2(-w1, y1)]), new THREE.Shape([V2(DW, y0), V2(w0, y0), V2(w1, y1), V2(DW, y1)])]; // open doorway
    else shapes = [new THREE.Shape([V2(-w0, y0), V2(-DW, y0), V2(-DW, DH), V2(DW, DH), V2(DW, y0), V2(w0, y0), V2(w1, y1), V2(-w1, y1)])];
    const geo = new THREE.ExtrudeGeometry(shapes, {depth: 2.2, bevelEnabled: false}); geo.translate(0, 0, -2.2);
    const m = M(geo, seams ? SANDSEAM : GLYPH, [0, 0, 0], [0, 0, 0], {hull: 0, lw: 1.4, thresh: 30}); g.add(m); courses.push(m);
  }
  void ps;
  const top = new THREE.Group(); g.add(top);
  top.add(M(B(39, 1.4, 2.8), mat, [0, 31.7, -0.9], [0, 0, 0], BIG)); // cornice
  for (let i = 0; i < 22; i++) { const x = -17.6 + i * 1.676; // baboons greeting the sun
    top.add(M(B(0.95, 1.1, 0.9), mat, [x, 32.95, -0.4], [0, 0, 0], {hull: 0.04, lw: 1.2}));
    top.add(M(new THREE.SphereGeometry(0.38, 10, 8), mat, [x, 33.75, -0.3], [0, 0, 0], {hull: 0.04, edges: false})); }
  const door = new THREE.Group(); g.add(door);
  if (!seams) door.add(M(B(3.6, 7.4, 0.3), DARK, [0, 3.7, 0.02], [0, 0, 0], false)); // the new temple's door is open (you can walk in)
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
  scene.fog = new THREE.Fog('#eadcc0', 160, 900);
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
  const lakeLevel = (t) => 22 * ease(ramp(t, S[22].start - 0.5, TOTAL - 4.5));
  anim.push((t) => water.userData.update(t, 0.4, 0, lakeLevel(t)));

  // ---------- old temple at the river (shots 0 + 1) ----------
  const old = temple(); root.add(old.group);
  const st3 = old.statues[2];
  A.face = anchor(st3.parts.head, [0, 1.95, 1.62], [0, 0, 1]);
  const cut = M(B(41, 31, 2.2), toon('#b98552', {rough: 0.95}), [0, 15.5, -3.2], [0, 0, 0], {hull: 0, lw: 1.4}); root.add(cut); cut.visible = false; // raw cut after removal
  anim.push((t) => { const gone = t > T2 + 2.2; old.group.visible = !gone; cut.visible = gone; });
  scatterGround(root, [-40, 70, -1, 13], {seed: 401, pebbles: 2600, rocks: 70, tufts: 40, palette: ['#b8895a', '#c99a68', '#9c7148', '#d9b083', '#8a6540'], grass: ['#8c8a4a', '#a39a58'], groundY: () => 0, keep: (x, z) => Math.abs(x) > 20 || z > 9.6});

  // shot 0 (1960-64): felucca with a rower, villagers carrying water, the engineer and the dam, the drowning threat,
  // the world's answer (rally), experts arriving, the plan drawn on the drafting table (we dive into the drawing)
  const L0 = new THREE.Group(); root.add(L0);
  const fel = felucca(3); L0.add(fel);
  const rower = person({hat: 'turban', hatColor: '#f2ede2', jacket: '#e8e2d4', jacket2: '#cfc6b4', seed: 301, action: 'row', prop: 'oars'}, [0, 0, 0], L0);
  anim.push((t) => { const x = -14 + t * 0.8, z = 26; const h = waveH(x, z, t, 0.4) - 0.45;
    fel.position.set(x, 0.1 + h, z); fel.rotation.set(0, 0.08, (waveH(x - 1, z, t, 0.4) - waveH(x + 1, z, t, 0.4)) * 0.3); rower.root.position.set(x - 0.6, 0.75 + h, z + 0.1); });
  person({hat: 'helmet', hatColor: '#f2f2ea', jacket: '#e9e4d8', jacket2: '#c9c2b2', seed: 302, glasses: true, action: 'read', prop: 'plan'}, [35.4, 0, 10.4], L0);
  person({hat: 'cap', hatColor: '#6a5440', jacket: '#4f6f8a', jacket2: '#3b5569', seed: 303, action: 'point'}, [36.6, 0, 12.2], L0);
  person({hat: 'none', jacket: '#c96b3c', jacket2: '#a5552e', seed: 304, scale: 0.62, action: 'waveBoth', hair: '#2a1a14'}, [35.9, 0, 12.9], L0);
  person({hat: 'none', jacket: '#2f8a8a', jacket2: '#246e6e', seed: 305, scale: 0.58, action: 'point', hair: '#2a1a14'}, [37.8, 0, 11.0], L0);
  for (const [x, z, o] of [[1.5, 12.0, {hat: 'turban', hatColor: '#f2ede2', jacket: '#e8e2d4', jacket2: '#cfc6b4', seed: 306, action: 'fist'}],
    [5.8, 12.4, {hat: 'none', jacket: '#8c5a6a', jacket2: '#6e4252', seed: 307, hair: '#2a1a14', tie: '#f1e6cf', action: 'photo', prop: 'camera'}],
    [8.6, 11.8, {hat: 'top', jacket: '#3e5c7a', jacket2: '#2f4760', seed: 308, action: 'point'}],
    [-2.2, 11.6, {hat: 'turban', hatColor: '#e0d4bc', jacket: '#7a6a52', jacket2: '#5f523f', seed: 309, action: 'idle'}],
    [3.6, 12.8, {hat: 'none', jacket: '#d9a21a', jacket2: '#b5860f', seed: 310, scale: 0.6, action: 'waveBoth', hair: '#2a1a14'}]]) person(o, [x, 0, z], L0);
  for (const [i, a, b, o] of [[0, [-8, 12.4], [12, 12.4], {hat: 'turban', hatColor: '#3a2c2e', jacket: '#2f5f8a', jacket2: '#244a6c', seed: 312, action: 'headLoad', prop: 'jar', hair: '#2a1a14'}],
    [1, [13, 12.9], [-6, 12.9], {hat: 'turban', hatColor: '#8c2f2a', jacket: '#d9a21a', jacket2: '#b5860f', seed: 313, action: 'headLoad', prop: 'basket', hair: '#2a1a14'}]]) {
    const c = person(o, [a[0], 0, a[1]], L0); const go = shuttle(c, a, b, 1.0, i * 0.37); anim.push((t) => go(t)); }
  // the threat: the future lake shown rising over the colossi (a translucent water volume), then fading away
  { const gw = new THREE.Mesh(new THREE.BoxGeometry(90, 1, 34), new THREE.MeshBasicMaterial({color: '#16679a', transparent: true, opacity: 0.5, depthWrite: false}));
    L0.add(gw); const a0 = S[3].start + 2.0, a1 = S[3].end - 0.4;
    anim.push((t) => { const k = ease(ramp(t, a0, a1)), f = 1 - ease(ramp(t, S[3].end + 0.1, S[4].start + 0.5)); const H = 0.5 + 21 * k;
      gw.scale.y = H; gw.position.set(2, -0.5 + H / 2, 14); gw.material.opacity = 0.62 * f; gw.visible = k > 0.001 && f > 0.01; }); }
  // the world answers: a rally with a banner, flags and fists
  { const rb = banner(['SELAMATKAN ABU SIMBEL!'], {w: 6.0, h: 1.2, pole: 3.4, bg: '#f4ecdc', fg: '#8c2f2a', size: 130, seed: 316}); rb.group.position.set(22, 0, 10.6); L0.add(rb.group); anim.push((t) => rb.wave(t));
    [[19.2, 12.0, 'flag', 'flag'], [20.6, 11.6, 'fist', null], [21.8, 12.4, 'cheer', null], [23.1, 11.7, 'waveBoth', null], [24.4, 12.3, 'flag', 'flag'], [25.6, 11.8, 'fist', null], [20.2, 12.8, 'clap', null], [23.9, 12.9, 'cheer', null]].forEach(([x, z, a, pr], i) => {
      const pal = [['#3e5c7a', '#2f4760'], ['#8c5a6a', '#6e4252'], ['#e8e2d4', '#cfc6b4'], ['#c96b3c', '#a5552e'], ['#5d6b45', '#47532f'], ['#d9a21a', '#b5860f'], ['#2f8a8a', '#246e6e'], ['#7a6a52', '#5f523f']][i];
      person({hat: ['turban', 'none', 'cap', 'bowler', 'turban', 'none', 'cap', 'turban'][i], hatColor: '#f2ede2', jacket: pal[0], jacket2: pal[1], seed: 317 + i, action: a, prop: pr, hair: '#2a1a14', scale: i === 6 ? 0.62 : 1}, [x, 0, z], L0); }); }
  // experts from abroad arrive by truck and walk to the site with suitcases and plans
  { const te = truck(4, '#3a5f8a'); te.rotation.y = -Math.PI / 2; L0.add(te); const tIn = S[5].start - 1.6, tPark = S[5].start + 0.6;
    anim.push((t) => { const k = ease(ramp(t, tIn, tPark)); te.position.set(82 - 30 * k, 0, 6.2); });
    const ex = [[0, {hat: 'none', jacket: '#2f2b2d', jacket2: '#1f1d1e', seed: 325, prop: 'suitcase', glasses: true, hair: '#6b4a2a'}], [1, {hat: 'helmet', hatColor: '#f2f2ea', jacket: '#e9e4d8', jacket2: '#c9c2b2', seed: 326, prop: 'plan'}],
      [2, {hat: 'bowler', hatColor: '#3a2c2e', jacket: '#5d6b45', jacket2: '#47532f', seed: 327, prop: 'suitcase'}]].map(([i, o]) => ({i, c: person({...o, action: 'idle'}, [0, 0, 0], L0)}));
    anim.push((t) => { for (const {i, c} of ex) { const t0 = tPark + 0.3 + i * 0.5, u = Math.min(1, Math.max(0, (t - t0) / 3.2)); const x = 48.5 - 6.5 * u, z = 9.2 + i * 0.9;
      c.root.position.set(x, 0, z); c.root.visible = t > t0 - 0.05; c.state.walking = u > 0 && u < 1 ? 1 : 0; c.state.target = V3(x - 1, 1, z); if (i === 1) c.state.action = u >= 1 ? 'explain' : 'idle'; } }); }
  // the drafting table: the temple facade drawn with red cutting lines, drawn while we watch
  { const tb = new THREE.Group(); tb.position.set(31, 0, 11.2); L0.add(tb);
    for (const [x, z] of [[-1.0, -0.5], [1.0, -0.5], [-1.0, 0.5], [1.0, 0.5]]) tb.add(M(B(0.08, 0.9, 0.08), MAT.woodDark, [x, 0.45, z], [0, 0, 0], {hull: 0.01, lw: 1}));
    const tilt = 0.6, board = new THREE.Group(); board.position.set(0, 1.0, 0); board.rotation.x = tilt; tb.add(board);
    board.add(M(B(2.3, 0.06, 1.4), MAT.woodDark, [0, -0.04, 0], [0, 0, 0], {hull: 0.01, lw: 1.2}));
    const sketch = () => paintTex('#f4efe2', {seed: 330, w: 1024, h: 640, wear: 0.25, draw: (g, w, h) => {
      g.strokeStyle = '#2d4f86'; g.lineWidth = 4; g.beginPath(); g.moveTo(90, 590); g.lineTo(130, 70); g.lineTo(w - 130, 70); g.lineTo(w - 90, 590); g.closePath(); g.stroke();
      for (let i = 0; i < 4; i++) { const cx = 230 + i * 190; g.beginPath(); g.ellipse(cx, 190, 34, 44, 0, 0, 7); g.stroke(); g.strokeRect(cx - 70, 250, 140, 160); g.strokeRect(cx - 80, 410, 160, 170); }
      g.strokeRect(w / 2 - 38, 450, 76, 140); g.font = 'bold 38px Georgia'; g.fillStyle = '#2d4f86'; g.fillText('ABU SIMBEL - TAMPAK DEPAN', 300, 50); }});
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.3), toon('#fff', {map: sketch()})); paper.rotation.x = -Math.PI / 2; paper.position.y = 0.0; board.add(paper);
    const rc = document.createElement('canvas'); rc.width = 1024; rc.height = 640; { const g = rc.getContext('2d'); g.strokeStyle = '#c8202a'; g.lineWidth = 11; g.setLineDash([26, 12]);
      for (let y = 140; y < 560; y += 105) { g.beginPath(); g.moveTo(90, y); g.lineTo(934, y); g.stroke(); }
      for (let x = 180; x < 904; x += 120) { g.beginPath(); g.moveTo(x, 90); g.lineTo(x, 580); g.stroke(); } }
    const redTex = new THREE.CanvasTexture(rc); redTex.colorSpace = THREE.SRGBColorSpace;
    const red = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.3), new THREE.MeshBasicMaterial({map: redTex, transparent: true, depthWrite: false})); red.rotation.x = -Math.PI / 2; red.position.y = 0.004; board.add(red);
    const d0 = S[6].start + 0.2, d1 = S[6].end - 1.4;
    anim.push((t) => { const k = Math.max(0.001, Math.min(1, (t - d0) / (d1 - d0))); red.scale.x = k; red.position.x = -1.05 * (1 - k); redTex.repeat.x = k; });
    board.updateWorldMatrix(true, true); tb.updateWorldMatrix(true, true);
    A.plan = anchor(paper, [0.05, 0.05, 0], [0, 0, 1]);
    const drawer = person({hat: 'helmet', hatColor: '#f2f2ea', jacket: '#e9e4d8', jacket2: '#c9c2b2', seed: 335, action: 'draw', prop: 'pencil', glasses: true}, [31.4, 0, 10.3], L0); drawer.state.target = V3(30.4, 1, 11.2);
    const e1 = person({hat: 'none', jacket: '#2f2b2d', jacket2: '#1f1d1e', seed: 336, action: 'explain', hair: '#6b4a2a'}, [29.3, 0, 11.6], L0); e1.state.target = V3(31, 1, 11.2);
    const e2 = person({hat: 'helmet', hatColor: '#e0a91f', jacket: '#3e5c7a', jacket2: '#2f4760', seed: 337, action: 'pointDown'}, [32.8, 0, 11.5], L0); e2.state.target = V3(31, 1, 11.2); }
  anim.push((t) => { L0.visible = t < T1; });

  // ---------- shot 1 (1964-66): the works. Cofferdam, rock removal above, resin, saws, chisels, numbering, crane, trucks up the ramp ----------
  const L1 = new THREE.Group(); root.add(L1);
  const plat = (i) => old.statues[i].group.position.x;
  for (const i of [2, 3]) { const s = scaffold(i); s.position.x = plat(i); L1.add(s); }
  // cofferdam: a sand-and-sack dyke along the river, it grows while the workers build it
  const dyke = new THREE.Group(); L1.add(dyke);
  { const sh = new THREE.Shape([new THREE.Vector2(-1.6, 0), new THREE.Vector2(1.6, 0), new THREE.Vector2(0.7, 1.0), new THREE.Vector2(-0.7, 1.0)]);
    const g = new THREE.ExtrudeGeometry(sh, {depth: 46, bevelEnabled: false}); g.rotateY(Math.PI / 2); g.translate(-23, 0, 0);
    const body = M(g, painted('#a9784a', 761, [10, 1], null, 1.6), [1, -0.6, 15.2], [0, 0, 0], {hull: 0.02, lw: 1.2, thresh: 30}); dyke.add(body);
    const sacks = []; const rs = rng(341);
    for (let i = 0; i < 48; i++) { const col = i >> 1, x = 8 + (col % 2 ? 1 : -1) * Math.ceil(col / 2) * 0.62; const sk = sack(700 + i, [0, 0, 0]); sk.position.set(x + rs() * 0.08, 0.1, 15.2 + (i & 1 ? 0.33 : -0.33)); sk.rotation.y = Math.PI / 2 + (rs() - 0.5) * 0.4; sk.userData.o = col / 24; dyke.add(sk); sacks.push(sk); }
    const g0 = S[7].start - 0.6, g1 = S[7].end + 0.6;
    anim.push((t) => { const k = 0.35 + 0.65 * ease(ramp(t, g0, g1)); body.scale.y = 1.6 * k; sacks.forEach((sk, i) => { const ts = g0 + (g1 - g0) * sk.userData.o; sk.visible = t > ts; sk.position.y = -0.6 + k * 1.6 + 0.3 - Math.max(0, 1 - (t - ts) * 3) * 0.8; }); }); }
  const cofW = new THREE.Group(); L1.add(cofW); anim.push((t) => { cofW.visible = t < S[9].start; });
  for (const [x, z, sd] of [[5.6, 12.6, 701], [10.8, 12.7, 702]]) {
    const c = person({hat: 'turban', hatColor: '#f2ede2', jacket: sd === 701 ? '#e8e2d4' : '#7a6a52', jacket2: sd === 701 ? '#cfc6b4' : '#5f523f', seed: sd, action: 'scoop', prop: 'shovel'}, [x, 0, z], cofW);
    const tg = V3(x + 0.4, 0.15, 15.1); c.state.target = tg; fx.toss(c, {rate: 0.75, at: 0.72, hand: 1, target: tg, flight: 0.55}); }
  { const pile = new THREE.Group(); pile.position.set(15.8, 0, 11.6); cofW.add(pile); for (let i = 0; i < 9; i++) { const sk = sack(720 + i, [0, 0, 0]); sk.position.set((i % 3) * 0.7 - 0.7, 0.2 + Math.floor(i / 3) * 0.32, (i % 2) * 0.2); pile.add(sk); }
    [[0, 12.1, 0.0], [1, 11.4, 0.45]].forEach(([i, z, off]) => { const c = person({hat: i ? 'cap' : 'turban', hatColor: '#6a5440', jacket: i ? '#2f8a8a' : '#c96b3c', jacket2: i ? '#246e6e' : '#a5552e', seed: 730 + i, action: 'shoulder', prop: 'sack'}, [14, 0, z], cofW);
      const go = shuttle(c, [14.6, z], [8.0 + i * 0.6, z + 1.0], 1.1, off); anim.push((t) => go(t)); }); }
  // rock removal above the temple: a bulldozer and men driving wedges into the rock on the cliff top
  { const top = new THREE.Group(); top.position.set(0, 40.3, 0); L1.add(top);
    const dz = new THREE.Group(); top.add(dz);
    for (const s of [-1, 1]) dz.add(M(B(3.4, 0.8, 0.6), toon('#2a2a2c', {rough: 0.9}), [0, 0.4, s * 1.0], [0, 0, 0], {hull: 0.02, lw: 1.2}));
    dz.add(M(B(2.6, 1.0, 1.8), YELLOW, [-0.1, 1.2, 0], [0, 0, 0], {hull: 0.02, lw: 1.2}));
    dz.add(M(B(1.2, 1.1, 1.4), YELLOW, [-0.6, 2.25, 0], [0, 0, 0], {hull: 0.02, lw: 1.2}));
    dz.add(M(B(0.05, 0.7, 1.1), toon('#6f8a8c', {rough: 0.08}), [0.01, 2.3, 0], [0, 0, 0], false));
    dz.add(M(B(0.25, 1.1, 2.8), toon('#55535a', {rough: 0.5, metal: 0.6}), [1.85, 0.6, 0], [0, 0, 0], {hull: 0.02, lw: 1.2}));
    dz.add(M(C(0.07, 0.07, 0.9, 8), toon('#2a2a2c'), [0.3, 2.1, 0.6], [0, 0, 0], false));
    const rr = rng(750), rocks = [];
    for (let i = 0; i < 12; i++) { const r = M(new THREE.DodecahedronGeometry(0.35 + rr() * 0.5, 0), ROCK, [0, 0, 0], [rr() * 3, rr() * 3, rr() * 3], {hull: 0.02, lw: 1}); r.userData.o = [rr() * 1.6, rr() * 2.4 - 1.2]; top.add(r); rocks.push(r); }
    anim.push((t) => { const P = 5.0, u = ((t % P) + P) % P / P, f = u < 0.5 ? ease(u * 2) : 1 - ease((u - 0.5) * 2), x = 15 + f * 6;
      dz.position.set(x, 0, -9); rocks.forEach((r) => { r.position.set(Math.max(x + 2.3, 19.8) + r.userData.o[0], 0.3, -9 + r.userData.o[1]); }); });
    for (const [x, z, sd] of [[5.2, -7.4, 760], [8.6, -6.8, 761], [11.6, -7.6, 762]]) {
      const slab = M(B(2.2, 1.0, 1.6), ROCK, [x + 1.4, 0.5, z - 0.9], [0, (sd - 760) * 0.3, 0], {hull: 0.03, lw: 1.2}); top.add(slab);
      const c = person({hat: sd === 761 ? 'helmet' : 'turban', hatColor: sd === 761 ? '#e0a91f' : '#f2ede2', jacket: ['#e8e2d4', '#4f6f8a', '#7a6a52'][sd - 760], jacket2: ['#cfc6b4', '#3b5569', '#5f523f'][sd - 760], seed: sd, action: 'pound', prop: 'mallet'}, [x, 0, z], top);
      c.state.target = V3(x + 1.0, 40.3 + 0.9, z - 0.6); fx.strike(c, {rate: 1.1, hand: 1, target: c.state.target, gy: 40.3, reach: 0.55, n: 10}); } }
  // saw lines on statues 3 and 4 (thin dark cuts); the face line grows while the sawyers cut
  const cuts = [];
  for (const i of [2, 3]) { const x = plat(i);
    [[6.4, 0.07, [0, 16.55, 4.05]], [6.0, 0.07, [0, 12.6, 3.95]], [0.07, 6.4, [0, 12.9, 3.95]], [7.7, 0.07, [0, 7.52, 6.95]], [0.07, 7.5, [-1.9, 3.75, 6.95]], [0.07, 7.5, [1.9, 3.75, 6.95]]].forEach(([w, h, p], j) => {
      const m = M(B(w, h, 0.05), DARK, [x + p[0], p[1], p[2]], [0, 0, 0], false); L1.add(m);
      const a = j === 0 ? S[10].start - 0.3 : S[10].start + j * 0.6 + (i - 2) * 0.4; cuts.push({m, horiz: w > h, t0: a, t1: j === 0 ? S[11].end : a + 8}); }); }
  anim.push((t) => { for (const c of cuts) { const k = Math.max(0.0, Math.min(1, (t - c.t0) / (c.t1 - c.t0))); c.m.visible = k > 0.005; if (c.horiz) c.m.scale.x = Math.max(0.01, k); else c.m.scale.y = Math.max(0.01, k); } });
  const ban = banner(['SELAMATKAN ABU SIMBEL'], {w: 7.0, h: 1.6, pole: 0, bg: '#f4ecdc', fg: '#8c2f2a', size: 140, seed: 311});
  ban.group.children.slice(1).forEach((m) => { m.visible = false; }); ban.group.position.set(plat(2), 10.4 + 0.15, 9.0); L1.add(ban.group);
  anim.push((t) => ban.wave(t));
  // sawyers on the decks, in pairs facing each other across the cut line; saw dust runs off the blade
  const faceSawyers = [], sawOn = (t) => t > S[10].start - 0.4;
  for (const [x, y, z, tx, ty, o, face] of [
    [plat(2) - 1.7, 15.45, 5.0, plat(2) - 0.2, 16.55, {hat: 'helmet', hatColor: '#e9e4d8', jacket: '#e8e2d4', jacket2: '#cfc6b4', seed: 321}, 1],
    [plat(2) + 1.3, 15.45, 5.2, plat(2) - 0.2, 16.55, {hat: 'turban', hatColor: '#f2ede2', jacket: '#7a6a52', jacket2: '#5f523f', seed: 322}, 1],
    [plat(3) - 1.4, 15.45, 5.0, plat(3) + 0.1, 16.55, {hat: 'turban', hatColor: '#e0d4bc', jacket: '#c96b3c', jacket2: '#a5552e', seed: 324}, 0],
    [plat(3) + 1.6, 15.45, 5.2, plat(3) + 0.1, 16.55, {hat: 'helmet', hatColor: '#f2f2ea', jacket: '#5d6b45', jacket2: '#47532f', seed: 325}, 0]]) {
    const c = person({...o, action: 'sawH', prop: 'bigsaw'}, [x, y, z], L1); const tg = V3(tx, ty, 4.1); c.state.target = tg; fx.saw(c, {target: tg, gy: y + 0.05, on: (t) => c.state.action === 'sawH'});
    anim.push((t) => { if (!face || t < tl0 - 0.3) { c.state.action = sawOn(t) ? 'sawH' : 'explain'; c.state.target = tg; } });
    if (face) faceSawyers.push(c); }
  // lower deck of statue 4: a resin man injects the cracks, a chisel man cuts the vertical joint
  { const x0 = plat(3);
    const crack = []; let cx = x0 - 0.55, cy = 12.35; for (let i = 0; i < 7; i++) { const nx = cx + 0.16 + (i % 2 ? 0.05 : -0.03), ny = cy - 0.17; const L = Math.hypot(nx - cx, ny - cy);
      const m = M(B(L, 0.035, 0.03), DARK, [(cx + nx) / 2, (cy + ny) / 2, 3.88], [0, 0, Math.atan2(ny - cy, nx - cx)], false); L1.add(m); crack.push([nx, ny]); cx = nx; cy = ny; }
    const resinM = new THREE.MeshStandardMaterial({color: '#d0901e', roughness: 0.12, metalness: 0.1, emissive: '#5a3000'});
    const drops = crack.map(([x, y]) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), resinM); d.position.set(x, y, 3.92); d.scale.set(1, 1, 0.5); L1.add(d); return d; });
    const r0 = S[9].start + 1.6, r1 = S[9].end + 0.2;
    anim.push((t) => drops.forEach((d, i) => { const ts = r0 + (r1 - r0) * i / drops.length, k = ease(ramp(t, ts, ts + 0.35)); d.visible = k > 0.01; d.scale.set(k, k * 1.15, k * 0.5); d.position.y = crack[i][1] - Math.max(0, t - ts - 0.4) * 0.01; }));
    const inj = person({hat: 'helmet', hatColor: '#f2f2ea', jacket: '#8c5a6a', jacket2: '#6e4252', seed: 326, action: 'inject', prop: 'injector', glasses: true}, [x0 - 1.15, 10.45, 6.0], L1);
    const aim = V3(x0 - 0.2, 11.9, 3.9); inj.state.target = aim;
    anim.push((t) => { const i = Math.min(drops.length - 1, Math.max(0, Math.floor((t - r0) / ((r1 - r0) / drops.length)))); aim.set(crack[i][0], crack[i][1], 3.9); });
    const ch = person({hat: 'helmet', hatColor: '#e0a91f', jacket: '#4f6f8a', jacket2: '#3b5569', seed: 323, action: 'chip', prop: 'chisel'}, [x0 + 1.5, 10.45, 6.3], L1);
    ch.state.target = V3(x0 + 0.4, 11.6, 3.9); fx.strike(ch, {rate: 1.6, hand: 0, target: ch.state.target, gy: 10.5, reach: 0.3, n: 9}); }
  // the world says no: supporters with flags at the foot of the statues
  for (const [x, z, o] of [[-1.2, 13.0, {hat: 'none', jacket: '#3e5c7a', jacket2: '#2f4760', seed: 331, action: 'flag', prop: 'flag', hair: '#3a2a22'}],
    [-8.6, 12.6, {hat: 'bowler', jacket: '#8c5a6a', jacket2: '#6e4252', seed: 332, action: 'cheer'}],
    [-3.9, 12.3, {hat: 'none', jacket: '#d9a21a', jacket2: '#b5860f', seed: 333, action: 'cheer', hair: '#6b4a2a', glasses: true}],
    [-6.2, 12.6, {hat: 'turban', hatColor: '#f2ede2', jacket: '#e8e2d4', jacket2: '#cfc6b4', seed: 334, action: 'flag', prop: 'flag'}]]) person(o, [x, 0, z], L1);
  // block yard (right): numbered blocks, the 20-30 TON sign, chiselers, a painter numbering a block
  const labels = ['GA 17', 'GA 18', 'GA 31', 'GA 32', 'GB 04', 'GB 11', 'GC 08', 'GC 09', ''];
  const yard = [];
  { const r = rng(341); labels.forEach((lb, i) => { const b = block(lb || ' ', {seed: 340 + i, w: 2.4 + r() * 0.6, h: 1.5 + r() * 0.5, d: 1.7 + r() * 0.4});
      b.position.set(20 + (i % 3) * 3.4 + r() * 0.4, 0, 4.5 + Math.floor(i / 3) * 3.0); b.position.y = b.geometry.parameters.height / 2; b.rotation.y = 0; L1.add(b); yard.push(b); }); }
  const nearBlock = (x, z) => { let best = null, bd = 1e9; for (const b of yard) { const d = Math.hypot(b.position.x - x, b.position.z - z); if (d < bd) { bd = d; best = b; } } return V3(best.position.x, 1.0, best.position.z); };
  const tonSign = signBoard(['20-30 TON'], {w: 2.0, h: 0.75, post: 0.9, size: 170, seed: 345}); tonSign.position.set(22.9, 0, 13.1); tonSign.rotation.y = -0.15; L1.add(tonSign);
  anim.push((t) => { const tw = wordTime(15, 'dua'), k = ease(ramp(t, tw - 0.3, tw + 0.3)); tonSign.scale.set(1, Math.max(0.01, k), 1); tonSign.visible = k > 0.01; });
  for (const [x, z, o, act, prop, rate] of [[21.9, 6.2, {hat: 'turban', hatColor: '#f2ede2', jacket: '#e8e2d4', jacket2: '#cfc6b4', seed: 351}, 'chip', 'chisel', 1.6],
    [24.7, 12.3, {hat: 'cap', hatColor: '#6a5440', jacket: '#c96b3c', jacket2: '#a5552e', seed: 353}, 'pound', 'mallet', 1.1],
    [28.6, 8.1, {hat: 'turban', hatColor: '#e0d4bc', jacket: '#5d6b45', jacket2: '#47532f', seed: 354}, 'chip', 'chisel', 1.6]]) {
    const c = person({...o, action: act, prop}, [x, 0, z], L1); c.state.target = nearBlock(x, z);
    fx.strike(c, {rate, hand: act === 'chip' ? 0 : 1, target: c.state.target, gy: 0, reach: act === 'chip' ? 0.3 : 0.55, n: act === 'chip' ? 7 : 10}); }
  // the painter writes the number on the last block, stroke by stroke
  { const b = yard[8], bw = b.geometry.parameters.width, bh = b.geometry.parameters.height, bd = b.geometry.parameters.depth;
    const ct = document.createElement('canvas'); ct.width = 512; ct.height = 256; { const g = ct.getContext('2d'); g.fillStyle = '#f4f0e6'; g.font = 'bold 150px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GD 21', 256, 136); }
    const tex = new THREE.CanvasTexture(ct); tex.colorSpace = THREE.SRGBColorSpace;
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshStandardMaterial({map: tex, transparent: true, roughness: 0.6})); L1.add(lab);
    const p0 = S[14].start + 1.3, p1 = S[14].end + 0.1;
    anim.push((t) => { const k = Math.max(0.001, Math.min(1, (t - p0) / (p1 - p0))); lab.scale.x = k; tex.repeat.x = k; lab.position.set(b.position.x - bw / 2 * (1 - k), b.position.y, b.position.z + bd / 2 + 0.012); });
    const painter = person({hat: 'none', jacket: '#e8e2d4', jacket2: '#cfc6b4', seed: 372, action: 'paint', prop: 'brush', hair: '#2a1a14'}, [b.position.x + 1.5, 0, b.position.z + bd / 2 + 0.75], L1);
    const brushAt = V3(0, 1, 0); painter.state.target = brushAt;
    anim.push((t) => { const k = Math.max(0, Math.min(1, (t - p0) / (p1 - p0))); brushAt.set(b.position.x - bw / 2 + bw * k, 1.0, b.position.z + bd / 2); painter.root.position.x = b.position.x - bw / 2 + bw * k + 1.25; }); }
  // a team moves a cut block on log rollers: two push from behind
  { const g = new THREE.Group(); L1.add(g); const b = block('GC 12', {seed: 356, w: 2.4, h: 1.5, d: 1.7}); b.position.y += 0.36; g.add(b);
    const rollers = [-0.85, 0, 0.85].map((x) => { const r = M(C(0.18, 0.18, 2.1, 12), MAT.woodDark, [x, 0.18, 0], [Math.PI / 2, 0, 0], {hull: 0.01, lw: 1.2}); g.add(r); return r; });
    const p1 = person({hat: 'turban', hatColor: '#f2ede2', jacket: '#7a6a52', jacket2: '#5f523f', seed: 357, action: 'push'}, [0, 0, 0], L1);
    const p2 = person({hat: 'helmet', hatColor: '#e9e4d8', jacket: '#4f6f8a', jacket2: '#3b5569', seed: 358, action: 'push'}, [0, 0, 0], L1);
    const t0 = S[14].start, t1 = S[16].start;
    anim.push((t) => { const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))), x = 17.6 + u * 3.6, z = 12.45, mv = u > 0 && u < 1 ? 1 : 0;
      g.position.set(x, 0, z); rollers.forEach((r) => { r.rotation.y = -(x - 17.6) / 0.18; });
      p1.root.position.set(x - 1.75, 0, z - 0.4); p2.root.position.set(x - 1.95, 0, z + 0.5);
      const bc = V3(x, 1.0, z); p1.state.target = bc; p2.state.target = bc; for (const p of [p1, p2]) p.state.walking = mv; }); }
  // rubble carriers: baskets of cut stone from the scaffold to the spoil heap and back
  { const heap = M(new THREE.ConeGeometry(2.0, 1.3, 16), MAT.sand, [15.6, 0.62, 9.2], [0, 0, 0], {hull: 0.01, edges: false}); L1.add(heap);
    const rr = rng(360); for (let i = 0; i < 14; i++) L1.add(M(new THREE.DodecahedronGeometry(0.16 + rr() * 0.2, 0), SANDSEAM, [15.6 + (rr() - 0.5) * 3.4, 0.15, 9.2 + (rr() - 0.5) * 2.6], [rr() * 3, rr() * 3, 0], {hull: 0.01, lw: 1}));
    [[8.6, 10.3, 0.0, '#e8e2d4', '#cfc6b4'], [8.9, 10.9, 0.34, '#2f8a8a', '#246e6e'], [8.4, 11.5, 0.68, '#c96b3c', '#a5552e']].forEach(([x, z, off, j1, j2], i) => {
      const c = person({hat: i === 1 ? 'cap' : 'turban', hatColor: '#f2ede2', jacket: j1, jacket2: j2, seed: 364 + i, action: 'headLoad', prop: 'basket', hair: '#2a1a14'}, [x, 0, z], L1);
      const go = shuttle(c, [x, z], [13.6, z], 1.15, off); anim.push((t) => go(t)); }); }
  // the crane that lifts Ramses' face, foreman, rope men
  const cr = crane(new THREE.Vector3(-8, 3.2, 12), new THREE.Vector3(4.55, 31, 2.6), 7); L1.add(cr.group);
  person({hat: 'helmet', hatColor: '#f2f2ea', jacket: '#e9e4d8', jacket2: '#c9c2b2', seed: 361, action: 'signal'}, [-1.2, 0, 12.2], L1);
  const head = st3.parts.head, h0 = head.position.clone(), tl0 = wordTime(17, 'mengangkat') - 0.2, tl1 = S[17].end + 0.8;
  // tag-line men steady the 20 t face with ropes tied to it, walking back as it swings out
  const tag = [[3.3, 11.3, {hat: 'turban', hatColor: '#f2ede2', jacket: '#7a6a52', jacket2: '#5f523f', seed: 362}, -1.6], [5.9, 11.5, {hat: 'cap', hatColor: '#6a5440', jacket: '#4f6f8a', jacket2: '#3b5569', seed: 363}, 1.6]].map(([x, z, o, lx]) => {
    const c = person({...o, action: 'haul'}, [x, 0, z], L1); const end = new THREE.Vector3();
    const tie = () => head.localToWorld(end.set(lx, -1.2, 1.4)); c.state.target = new THREE.Vector3(); fx.rope(c, () => tie(), {hand: 1, on: (t) => t > S[16].start - 0.4});
    return {c, x, z, tie}; });
  anim.push((t) => { const k = ease(ramp(t, tl0, tl1)); const mv = t > tl0 && t < tl1 ? 1 : 0;
    for (const g of tag) { g.c.root.position.set(g.x, 0, g.z + k * 1.5); g.c.state.walking = mv * 0.7; g.c.state.target.copy(g.tie()); g.c.state.action = t > S[16].start - 0.4 ? 'haul' : 'idle'; }
    // the face sawyers finish, then reach up to guide the face off its seat
    for (const c of faceSawyers) { if (t > tl0 - 0.3) { c.state.action = 'guide'; c.state.target = head.getWorldPosition(new THREE.Vector3()); } } });
  anim.push((t) => {
    const k = ease(ramp(t, tl0, tl1)), up = Math.min(1, k * 1.6), out = Math.max(0, (k - 0.35) / 0.65);
    head.position.set(h0.x, h0.y + up * 4.0 + out * 0.6, h0.z + out * 3.0); head.rotation.z = Math.sin(t * 1.3) * 0.015 * k;
    const hy = h0.y + up * 4.0 + out * 0.6 + 8.2; cr.setHook(Math.min(cr.tip.y - 1.2, hy)); cr.group.visible = t > T1;
  });
  // the ramp road up the cliff, and trucks carrying numbered blocks up to the plateau
  const RX0 = 45, RX1 = 165, RH = 40, RZ = 5.6, slope = Math.atan2(RH, RX1 - RX0);
  { const sh = new THREE.Shape([new THREE.Vector2(RX0, 0), new THREE.Vector2(RX1, 0), new THREE.Vector2(RX1, RH), new THREE.Vector2(RX0 - 0.01, 0.01)]);
    const g = new THREE.ExtrudeGeometry(sh, {depth: 6.4, bevelEnabled: false}); g.translate(0, 0, RZ - 3.2);
    L1.add(M(g, ROCK, [0, 0, 0], [0, 0, 0], {hull: 0, lw: 1.4, thresh: 30}));
    const L = Math.hypot(RX1 - RX0, RH), road = M(B(L, 0.25, 6.0), toon('#8f8172', {rough: 0.95}), [(RX0 + RX1) / 2, RH / 2 + 0.12, RZ], [0, 0, slope], {hull: 0, edges: false}); L1.add(road);
    for (const s of [-1, 1]) L1.add(M(B(L, 0.5, 0.3), CONCRETE, [(RX0 + RX1) / 2, RH / 2 + 0.38, RZ + s * 3.0], [0, 0, slope], {hull: 0.02, lw: 1.1})); }
  const onRamp = (d) => { const x = RX0 + d * Math.cos(slope); return [x, Math.max(0, d) * Math.sin(slope) + 0.25, RZ]; };
  const trucks = [['GA 17', '#3f6b4a', 0], ['GD 21', '#7a5a3a', -16], ['GB 11', '#3a5f8a', -32]].map(([lb, col, off], i) => {
    const wrap = new THREE.Group(); L1.add(wrap); const tkk = truck(10 + i, col); wrap.add(tkk);
    const tb = block(lb, {seed: 371 + i, w: 2.4, h: 1.5, d: 1.8}); tb.position.set(0, 1.25 + 0.75, -0.9); tb.rotation.y = Math.PI / 2; tkk.add(tb);
    for (const s of [-1, 1]) tkk.add(M(B(0.05, 1.6, 0.05), STEEL, [s * 1.0, 1.95, -0.9], [0, 0, s * 0.5], false)); // chains
    return {wrap, off}; });
  const tr0 = S[18].start - 0.2;
  anim.push((t) => { for (const {wrap, off} of trucks) { const d = 30 + off + Math.max(0, t - tr0) * 6.5; const [x, y, z] = onRamp(d); wrap.position.set(x, d > 0 ? y : 0.0, z); wrap.rotation.z = d > 0 ? slope : 0; wrap.visible = t > T1; } });
  anim.push((t) => { L1.visible = t >= T1 && t < T2 + 2.2; });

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
  const tH0 = S[22].start + 0.1, tH1 = S[22].end + 0.3;
  anim.push((t) => { const k = ease(ramp(t, tH0, tH1)); hill.scale.set(46, Math.max(0.01, 42 * k), 36); hill.visible = k > 0.001; });
  // assembly: facade courses and statue parts settle in from above, one by one (the giant puzzle)
  const tA = S[20].start - 0.2, items = [];
  nt.courses.forEach((m, i) => { if (i >= 2) items.push({o: m, t: tA + (i - 2) * 0.45, d: 3}); });
  const order = [['thighs', 0], ['torso', 0.9], ['head', 1.8]];
  for (const [part, dt] of order) nt.statues.forEach((s, j) => { if (j === 1 && part !== 'thighs') return; items.push({o: s.parts[part], t: tA + dt + j * 0.22, d: 7}); });
  items.push({o: nt.top, t: tA + 2.1, d: 3}); items.push({o: nt.door, t: tA + 0.4, d: 3});
  for (const it of items) it.y0 = it.o.position.y;
  anim.push((t) => { for (const it of items) { const k = ease(ramp(t, it.t, it.t + 0.75)); it.o.position.y = it.y0 + (1 - k) * it.d; it.o.visible = t > it.t - 0.05; } });
  const cr2 = crane(new THREE.Vector3(26, 3.2, 20), new THREE.Vector3(4.55, 30, 6), 9); L2.add(cr2.group);
  const ntHead = nt.statues[2].parts.head, nh0 = ntHead.position.y;
  anim.push((t) => { cr2.setHook(Math.min(cr2.tip.y - 1.2, ntHead.position.y + 8.2 + (ntHead.visible ? 0 : 6))); cr2.group.visible = t < S[23].start - 0.5; });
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
  anim.push((t) => { L2w.visible = t < S[23].start - 0.6; });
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
      wb.visible = c.root.visible = t < S[23].start; }); }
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
    strip.position.z = -2 - NZ + 0.12; anim.push((t) => { strip.visible = t > T2 - 2; }); }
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
  const tC = S[23].start - 1.4;
  anim.push((t) => {
    const on = t > tC - 0.5; speaker.root.visible = on; podium.visible = on; ban68.group.visible = on; flags.forEach((f) => { f.group.visible = on; f.wave(t); }); ban68.wave(t);
    for (const p of crowd) { const u = Math.min(1, Math.max(0, (t - tC - p.d) / 2.2)); const x = p.from + (p.sp[0] - p.from) * ease(u);
      p.c.root.position.set(x, 0, p.sp[1]); p.c.root.visible = on; p.c.state.walking = u > 0 && u < 1 ? 1 : 0; }
    for (const d of diggers) d.root.visible = t < S[23].start;
  });
  scatterGround(root, [NX - 60, NX + 60, NZ - 10, -6], {seed: 402, pebbles: 2600, rocks: 80, tufts: 30, palette: ['#b8895a', '#c99a68', '#9c7148', '#d9b083', '#8a6540'], grass: ['#8c8a4a', '#a39a58'], groundY: () => NY + 0.3, keep: (x, z) => Math.abs(x - NX) > 21 || z > NZ + 10});
  { const r = rng(490); for (let i = 0; i < 6; i++) { const b = block(['GA 31', 'GB 04', 'GC 08', 'GD 21', 'GA 18', 'GB 11'][i], {seed: 491 + i}); b.position.set(NX + 24 + (i % 3) * 3.2, NY + 0.3 + 0.85, NZ + 26 + Math.floor(i / 3) * 3); b.rotation.y = r() * 0.3; root.add(b); }
    const t2 = truck(2, '#7a5a3a'); t2.position.set(NX + 30, NY + 0.3, NZ + 33); t2.rotation.y = 0.4; root.add(t2); }
  // the hero block GA 17 (numbered at the old site) is lowered by a crane onto its course, two men guide it by hand,
  // then a mason fills the joint with sand-coloured mortar
  { const HX = -25, HZ = 12;
    const plinth = M(B(3.0, 1.0, 1.7), SANDSEAM, [HX, 0.5, HZ], [0, 0, 0], {hull: 0.03, lw: 1.2}); L2.add(plinth);
    const hb = block('GA 17', {seed: 371, w: 2.4, h: 1.5, d: 1.7}); L2.add(hb);
    const cr3 = crane(new THREE.Vector3(HX - 9, 3.2, HZ + 9), new THREE.Vector3(HX, 13.5, HZ), 11); L2.add(cr3.group);
    const sling = M(C(0.035, 0.035, 1, 6), toon('#2a2a2c'), [0, 0, 0], [0, 0, 0], false); L2.add(sling);
    const l0 = S[21].start + 0.8, l1 = S[21].start + 3.4;
    const hy = (t) => 1.0 + 8.0 * (1 - ease(ramp(t, l0, l1)));
    anim.push((t) => { const y = hy(t); hb.position.set(HX + Math.sin(t * 0.9) * 0.08 * (y - 1) / 8, y + 0.75, HZ); hb.rotation.y = Math.sin(t * 0.7) * 0.04 * (y - 1) / 8;
      const top = y + 1.5, landed = y < 1.02; cr3.setHook(landed ? top + 2.6 + Math.min(4, (t - l1) * 3) : top + 1.6);
      sling.visible = !landed; sling.scale.set(1, 1.4, 1); sling.position.set(HX, top + 0.7, HZ); cr3.group.visible = t < S[23].start - 0.5; });
    const blockC = new THREE.Vector3();
    for (const [x, z, sd] of [[HX - 1.9, HZ + 1.3, 490], [HX + 1.8, HZ + 1.4, 491]]) {
      const c = person({hat: 'helmet', hatColor: sd === 490 ? '#e0a91f' : '#f2f2ea', jacket: sd === 490 ? '#c96b3c' : '#4f6f8a', jacket2: sd === 490 ? '#a5552e' : '#3b5569', seed: sd, action: 'guide'}, [x, 0, z], L2w);
      c.state.target = blockC; anim.push((t) => { hb.getWorldPosition(blockC); c.state.action = hy(t) < 1.02 ? 'push' : 'guide'; }); }
    const fm = person({hat: 'helmet', hatColor: '#f2f2ea', jacket: '#e9e4d8', jacket2: '#c9c2b2', seed: 492, action: 'signal'}, [HX + 4.4, 0, HZ + 3.0], L2w); void fm;
    // the joint: a dark seam that the mortar covers from left to right
    const seam = M(B(2.4, 0.07, 0.02), DARK, [HX, 1.0, HZ + 0.86], [0, 0, 0], false); L2.add(seam);
    const fill = M(B(2.4, 0.11, 0.035), toon('#d8b07a', {rough: 0.95}), [HX, 1.0, HZ + 0.87], [0, 0, 0], false); L2.add(fill);
    const m0 = l1 + 0.4, m1 = S[22].start - 0.1;
    const mason = person({hat: 'turban', hatColor: '#f2ede2', jacket: '#7a6a52', jacket2: '#5f523f', seed: 493, action: 'trowel', prop: 'trowel'}, [HX, 0, HZ + 1.75], L2w);
    const at = new THREE.Vector3();
    anim.push((t) => { const k = Math.max(0, Math.min(1, (t - m0) / (m1 - m0))); seam.visible = t > l1 - 0.2; fill.visible = k > 0.01; fill.scale.x = Math.max(0.01, k); fill.position.x = HX - 1.2 * (1 - k);
      const ex = HX - 1.2 + 2.4 * k; mason.root.position.x = ex + 0.55; mason.root.visible = t > l1 - 0.6; at.set(NX + ex, NY + 0.3 + 1.0, NZ + HZ + 0.86); mason.state.target = at; }); }
  // inside: the corridor to the sanctuary, where the sun reaches the four seated gods twice a year
  const IN = new THREE.Group(); L2.add(IN);
  { const wallM = GLYPH.clone(); wallM.color = new THREE.Color('#8a6a4c'); wallM.side = THREE.BackSide;
    const cor = new THREE.Mesh(new THREE.BoxGeometry(4.6, 7.6, 26), wallM); cor.position.set(0, 3.8, -15.1); cor.receiveShadow = true; IN.add(cor);
    for (let i = 0; i < 4; i++) { const g = colossus(SAND, {broken: false}).group; g.scale.setScalar(0.095); g.position.set(-1.65 + i * 1.1, 0, -27.6); IN.add(g); }
    const spot = new THREE.SpotLight('#ffd49a', 0, 0, 0.09, 0.55, 1.2); spot.position.set(0, 4.2, 6); spot.target.position.set(0, 1.0, -27.2); IN.add(spot); IN.add(spot.target);
    const beamTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, 'rgba(255,225,170,0.35)'); gr.addColorStop(0.85, 'rgba(255,232,185,0.55)'); gr.addColorStop(1, 'rgba(255,232,185,0.0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); return new THREE.CanvasTexture(c); })();
    const bg = new THREE.CylinderGeometry(1.15, 0.55, 33, 24, 1, true); bg.rotateX(Math.PI / 2);
    const beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({map: beamTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false}));
    const from = new THREE.Vector3(0, 4.2, 4), to = new THREE.Vector3(0, 1.1, -27.2); beam.position.copy(from).lerp(to, 0.5); beam.lookAt(to); IN.add(beam);
    const s0 = S[24].start - 0.4, s1 = S[24].start + 2.2;
    anim.push((t) => { const k = ease(ramp(t, s0, s1)); spot.intensity = 650 * k; beam.material.opacity = 0.16 * k; spot.visible = k > 0.001; beam.visible = k > 0.001; IN.visible = t > S[23].start; }); }
  // how far the camera is inside the temple (0 outside .. 1 deep in the corridor): the lights outside are dimmed
  const inside = (p) => (Math.abs(p.x - NX) < 2.6 && p.y < NY + 8 ? ease(ramp(-(p.z - NZ), -1.0, 3.0)) : 0);
  return {scene, root, sky, key, hemi, anim, chars, A, post: [fx.update], inside};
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
  const T = SHOT_T, D0 = ZOOM.D0, M = ZOOM.MOVE, FLY = 3.4;
  const n = (x, y, z) => [NX + x, NY + y, NZ + z];
  const st = (i) => S[i].start, en = (i) => S[i].end;
  // move time grows with the distance travelled, same pace everywhere
  const mv = (a, b) => Math.min(2.4, Math.max(1.2, 0.9 + V(a).distanceTo(V(b)) / 28));
  // a chain of holds: each hold is reached by a move that starts when the previous hold departs
  const chain = (keys, holds) => { for (const [dep, p, l, r = 0, fixed] of holds) { const pv = keys[keys.length - 1], from = pv.t + (pv.h || 0);
    const t = from + (fixed ?? mv(pv.p, p)); keys.push({t, h: Math.max(0, dep - t), p, l, r}); } return keys; };
  const shots = [
    {loc: 0, outA: A.plan, keys: chain([{t: T[0], h: st(0) + 3.0, p: [-15.0, 3.2, 47.0], l: [-2.0, 10.0, 0.0], r: 0.02}], [ // the Nile, a felucca, the temple behind
      [st(1) - 0.4, [-5.0, 2.3, 32.5], [-9.0, 1.6, 26.0]],                    // the rower on the felucca
      [st(2) - 0.4, [0.0, 4.6, 48.0], [0.0, 12.5, 0.0], -0.02],               // four 20 m colossi, villagers at their feet
      [st(3) - 0.3, [32.6, 2.0, 13.4], [36.4, 1.5, 11.2]],                    // the engineer with the dam plan, kids
      [st(4) - 0.4, [0.0, 4.6, 48.0], [0.0, 12.5, 0.0]],                      // the lake that would drown them
      [st(5) - 0.4, [22.0, 2.4, 21.0], [22.0, 2.2, 11.5]],                    // the rally: SELAMATKAN ABU SIMBEL
      [st(6) - 0.4, [44.8, 2.3, 17.8], [44.6, 1.4, 9.8]],                    // experts arrive by truck
      [T[1] - 2.0, [31.0, 2.6, 16.2], [31.0, 1.15, 11.2]],                    // the plan: red cutting lines drawn on the facade drawing
    ]).concat([{t: T[1], ...at(A.plan, D0)}])},
    {loc: 1, inA: A.face, flyOut: true, keys: chain([{t: T[1], ...at(A.face, D0)}], [
      [st(7) + 2.3, [8.8, 2.6, 21.5], [8.2, 0.6, 13.5], 0, M],                 // the cofferdam grows: shovels and sacks
      [st(8) - 0.3, [6.9, 2.3, 17.6], [6.0, 0.8, 13.0]],                       // close: sand thrown onto the dyke
      [st(9) - 0.4, [10.0, 43.8, 2.0], [10.0, 40.8, -7.5]],                    // on the cliff top: bulldozer, wedges, mallets
      [st(10) - 0.35, [13.2, 11.9, 9.4], [13.4, 11.6, 4.6]],                  // resin injected into the cracks
      [st(11) - 0.2, [9.0, 16.2, 19.5], [9.0, 16.2, 4.5]],                    // the saws start on both colossi
      [st(11) + 3.9, [4.3, 17.0, 8.6], [4.4, 16.6, 4.3]],                     // hand saws at Ramses' face
      [st(12) - 0.4, [3.6, 16.9, 7.4], [3.6, 16.5, 4.6]],                   // tight: the blade in the cut, dust falling
      [st(13) - 0.35, [16.2, 12.0, 10.4], [14.9, 11.7, 5.6]],                 // chisel and mallet, chips flying
      [st(14) - 0.3, [24.0, 9.0, 30.0], [24.0, 4.6, 10.6]],                   // the block yard
      [st(15) - 0.3, [27.4, 1.9, 15.4], [27.0, 1.2, 11.2]],                   // the painter writes the number
      [st(16) - 0.3, [21.0, 3.6, 18.2], [21.0, 1.0, 12.4]],                   // 20-30 tons on rollers, two men pushing
      [st(17) - 0.1, [10.0, 11.0, 44.0], [2.5, 15.0, 4.0]],                   // the crane over the face: the tense moment
      [st(18) - 1.4, [4.6, 2.2, 16.8], [4.6, 5.4, 9.6]],                      // low angle: tag-line men under the rising face
      [T[2] - FLY / 2, [70.0, 16.0, 30.0], [80.0, 12.0, 4.0]],                // trucks with chained blocks climb the ramp
    ]).concat([{t: T[2], p: [55, 60, 40], l: [80, 40, -40]}])},
    {loc: 2, flyIn: true, keys: chain([{t: T[2], p: [55, 60, 40], l: [80, 40, -40]}], [
      [st(20) - 0.6, [12.0, 62.0, 78.0], [55.0, 18.0, 5.0], 0.02, FLY / 2],    // 65 m higher, 200 m from the river
      [st(21) - 1.0, n(3, 9.5, 49), n(0, 14, 0)],                              // the giant puzzle settles in
      [st(22) + 0.3, n(-25, 2.2, 18.2), n(-25, 2.6, 12.4)],                    // GA 17 lowered by hand, then the mortar
      [st(23) - 0.4, n(30, 3.2, 2.0), n(22, 2.4, -9)],                          // shovels and barrows, the mountain grows
      [st(23) + 3.6, n(1, 3.0, 24), n(0, 2.6, 10)],                            // the opening, 1968
      [st(24) + 0.6, n(0, 4.0, 5.0), n(0, 2.6, -12)],                          // at the door
      [st(25) - 0.4, n(0, 2.0, -20.5), n(0, 1.2, -27.4)],                      // the sun reaches the sanctuary
      [0, n(0, 4.2, 6.5), n(0, 2.0, -20)],                                     // back out through the door
      [99, [60, 74, 118], [85, 34, -40]],                                      // wide: the temple on its hill, the lake below
    ])},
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
