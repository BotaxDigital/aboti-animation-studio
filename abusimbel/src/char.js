// 2D flat cartoon people standing in the 3D world (house style base character).
import * as THREE from 'three';
import {INK, rng} from './kit.js';

const matCache = new Map();
const flat = (c) => {
  if (!matCache.has(c)) matCache.set(c, new THREE.MeshBasicMaterial({color: c, side: THREE.DoubleSide}));
  return matCache.get(c);
};

function ccw(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; a += x1 * y2 - x2 * y1; }
  return a < 0 ? pts.slice().reverse() : pts;
}
// offset polygon outward with a wobbly, varying ink thickness
function offsetPoly(pts, base, r) {
  const n = pts.length, out = [];
  const ph = r() * 6, fq = 2 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const [px, py] = pts[(i - 1 + n) % n], [x, y] = pts[i], [nx, ny] = pts[(i + 1) % n];
    let ax = y - py, ay = -(x - px), bx = ny - y, by = -(nx - x);
    const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
    ax /= la; ay /= la; bx /= lb; by /= lb;
    let mx = ax + bx, my = ay + by; const lm = Math.hypot(mx, my) || 1; mx /= lm; my /= lm;
    const cos = Math.max(0.5, mx * ax + my * ay);
    const w = base * (0.7 + 0.45 * (0.5 + 0.5 * Math.sin(ph + (i / n) * Math.PI * 2 * fq)) + 0.12 * r());
    out.push([x + mx * w / cos, y + my * w / cos]);
  }
  return out;
}
const shapeGeo = (pts) => new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));

// Adds a filled shape with its own hand-drawn ink band. layer sets the stacking depth.
function part(parent, pts, color, layer, r, inkW = 0.018) {
  const P = ccw(pts);
  const z = layer * 0.0045;
  if (inkW > 0) {
    const im = new THREE.Mesh(shapeGeo(offsetPoly(P, inkW, r)), flat(INK));
    im.position.z = z - 0.002; parent.add(im);
  }
  const fm = new THREE.Mesh(shapeGeo(P), flat(color));
  fm.position.z = z; parent.add(fm);
  return fm;
}
const circle = (cx, cy, rx, ry = rx, n = 36, a0 = 0, a1 = Math.PI * 2) => {
  const p = []; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - (a1 - a0 >= 6.28 ? 0 : 1)); p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p;
};
// tapered stick from (x0,y0) to (x1,y1) with rounded ends
function limb(x0, y0, x1, y1, w0, w1) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  // simple robust version: quad + end caps
  const q = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 + Math.PI * i / 8; q.push([x0 + (Math.cos(a) * ux + Math.sin(a) * nx) * w0 / 2, y0 + (Math.cos(a) * uy + Math.sin(a) * ny) * w0 / 2]); }
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI * i / 8; q.push([x1 + (Math.cos(a) * ux + Math.sin(a) * nx) * w1 / 2, y1 + (Math.cos(a) * uy + Math.sin(a) * ny) * w1 / 2]); }
  return q;
}

const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(53,31,34,0.55)'); gr.addColorStop(1, 'rgba(53,31,34,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();

/**
 * Character: ~1.75 m tall. Variants only by palette, hat and glasses.
 * Returns {root, update(t, camPos)}
 */
export function makeCharacter({jacket = '#3e5c7a', jacket2 = '#2f4760', trousers = '#4a3b3a', hat = 'none', hatColor = '#3a2c2e', glasses = false,
  hair = '#5a3424', skin = '#f4dcc4', tie = '#b5473a', seed = 1, facing = 0, scale = 1, armPose = 0, action = 'idle', prop = null, speed = 1} = {}) {
  const r = rng(seed);
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const flatG = new THREE.Group(); body.add(flatG);
  // shadow blob
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.5), new THREE.MeshBasicMaterial({map: shadowTex, transparent: true, depthWrite: false}));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; root.add(sh);

  // legs + shoes on hip pivots (they can walk)
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.075, 0.82, 0); flatG.add(hip);
    part(hip, limb(0, 0, s * 0.015, -0.74, 0.075, 0.05), trousers, 1, r);
    part(hip, circle(s * 0.04, -0.765, 0.085, 0.045), INK, 2, r, 0.008);
    legs.push(hip);
  }

  // arms (pivot groups at shoulders)
  const arms = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.17, 1.2, 0); flatG.add(pivot);
    part(pivot, limb(0, 0, s * 0.07, -0.5, 0.06, 0.04), jacket2, 3, r);
    part(pivot, circle(s * 0.075, -0.53, 0.05), INK, 4, r, 0.006);
    arms.push(pivot);
  }
  // pear torso, two-tone
  const torso = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, a = Math.PI * 2 * t;
    const y = 1.0 + Math.sin(a) * 0.24;
    const wdt = (0.15 + 0.09 * (1 - (y - 0.76) / 0.48)) * Math.cos(a);
    torso.push([wdt, y]);
  }
  part(flatG, torso, jacket, 5, r);
  // lower tone (jacket skirt)
  const low = torso.filter(([, y]) => y < 0.94); low.push([0.1997, 0.94], [-0.1997, 0.94]);
  part(flatG, low, jacket2, 6, r, 0);
  // shirt front, collar, tie, pocket patch
  part(flatG, [[-0.07, 1.24], [0.07, 1.24], [0.0, 1.0]], '#f7f1e3', 7, r, 0.01);
  part(flatG, [[-0.1, 1.25], [0.0, 1.2], [-0.03, 1.15]], '#ffffff', 8, r, 0.008);
  part(flatG, [[0.1, 1.25], [0.0, 1.2], [0.03, 1.15]], '#ffffff', 8, r, 0.008);
  part(flatG, [[-0.018, 1.2], [0.018, 1.2], [0.03, 1.07], [0.0, 1.04], [-0.03, 1.07]], tie, 9, r, 0.007);
  part(flatG, [[0.09, 1.02], [0.16, 1.02], [0.155, 0.95], [0.095, 0.95]], jacket2, 9, r, 0.007);

  // head group (nods)
  const head = new THREE.Group(); head.position.set(0, 1.3, 0); flatG.add(head);
  const HC = 0.21; // head centre above neck
  part(head, circle(0, HC, 0.25, 0.235), skin, 10, r, 0.02);
  // hair fringe: cap following the top of the head with a jagged lower edge
  const hp = circle(0, HC, 0.265, 0.25, 20, Math.PI * 0.08, Math.PI * 0.92);
  const jag = []; for (let i = 0; i <= 7; i++) { const x = 0.24 - i * 0.48 / 7; jag.push([x, HC + 0.1 + (i % 2 ? -0.045 : 0.015)]); }
  part(head, hp.concat(jag.slice(1, -1)), hair, 11, r, 0.012);
  // calm half-lidded eyes, tiny smile
  for (const s of [-1, 1]) {
    part(head, circle(s * 0.085, HC - 0.0, 0.032, 0.026, 14, Math.PI, Math.PI * 2), INK, 12, r, 0);
    part(head, [[s * 0.085 - 0.045, HC + 0.004], [s * 0.085 + 0.045, HC + 0.004], [s * 0.085 + 0.045, HC + 0.016], [s * 0.085 - 0.045, HC + 0.016]], INK, 12, r, 0);
  }
  const sm = circle(0, HC - 0.06, 0.05, 0.03, 10, Math.PI * 1.15, Math.PI * 1.85);
  const sm2 = circle(0, HC - 0.06, 0.05, 0.018, 10, Math.PI * 1.85, Math.PI * 1.15);
  part(head, sm.concat(sm2), INK, 12, r, 0);
  part(head, circle(-0.15, HC - 0.04, 0.035, 0.022), '#f2b9a2', 12, r, 0);
  part(head, circle(0.15, HC - 0.04, 0.035, 0.022), '#f2b9a2', 12, r, 0);
  if (glasses) {
    for (const s of [-1, 1]) {
      const o = circle(s * 0.085, HC - 0.005, 0.058); const iN = circle(s * 0.085, HC - 0.005, 0.044).reverse();
      const sh2 = new THREE.Shape(ccw(o).map(([x, y]) => new THREE.Vector2(x, y)));
      sh2.holes.push(new THREE.Path(iN.map(([x, y]) => new THREE.Vector2(x, y))));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh2), flat(INK)); m.position.z = 13 * 0.0045; head.add(m);
    }
    part(head, [[-0.03, HC + 0.002], [0.03, HC + 0.002], [0.03, HC - 0.008], [-0.03, HC - 0.008]], INK, 13, r, 0);
  }
  const top = HC + 0.235;
  if (hat === 'top') {
    part(head, [[-0.3, top - 0.03], [0.3, top - 0.03], [0.3, top + 0.02], [-0.3, top + 0.02]], hatColor, 14, r);
    part(head, [[-0.19, top + 0.02], [0.19, top + 0.02], [0.17, top + 0.4], [-0.17, top + 0.4]], hatColor, 15, r);
    part(head, [[-0.185, top + 0.05], [0.185, top + 0.05], [0.183, top + 0.1], [-0.183, top + 0.1]], '#8c2f2a', 16, r, 0);
  } else if (hat === 'bowler') {
    part(head, circle(0, top - 0.02, 0.32, 0.045), hatColor, 14, r);
    part(head, circle(0, top - 0.01, 0.2, 0.19, 18, 0, Math.PI), hatColor, 15, r);
  } else if (hat === 'helmet') { // hard hat
    part(head, circle(0, top - 0.06, 0.27, 0.2, 18, 0, Math.PI), hatColor, 14, r);
    part(head, [[-0.34, top - 0.08], [0.34, top - 0.08], [0.34, top - 0.03], [-0.34, top - 0.03]], hatColor, 15, r);
    part(head, [[-0.02, top - 0.05], [0.02, top - 0.05], [0.02, top + 0.13], [-0.02, top + 0.13]], '#d9a21a', 16, r, 0);
  } else if (hat === 'turban') { // wrapped cloth
    part(head, circle(0, top - 0.05, 0.29, 0.17, 20, -0.15, Math.PI + 0.15), hatColor, 14, r);
    part(head, [[-0.27, top - 0.02], [0.25, top + 0.06], [0.24, top + 0.1], [-0.26, top + 0.02]], hatColor, 15, r, 0.008);
  } else if (hat === 'cap') {
    part(head, circle(0, top - 0.04, 0.26, 0.15, 18, 0, Math.PI), hatColor, 14, r);
    part(head, [[0.0, top - 0.06], [0.36, top - 0.08], [0.36, top - 0.03], [0.0, top - 0.0]], hatColor, 15, r);
  }
  root.scale.setScalar(scale);
  const ph = r() * 6;
  const tmp = new THREE.Vector3();
  // hand-held props (flat-shaded like the character, so they read as part of the drawing)
  const hand = (i) => { const g = new THREE.Group(); g.position.set((i ? 1 : -1) * 0.075, -0.53, 0.01); arms[i].add(g); return g; };
  const addFlat = (g, pts, c, layer) => part(g, pts, c, layer, r, 0.012);
  if (prop === 'shovel') { const g = hand(1); addFlat(g, limb(0, 0.25, 0, -0.75, 0.035, 0.035), '#a07850', 20); addFlat(g, [[-0.09, -0.72], [0.09, -0.72], [0.07, -0.95], [0, -1.0], [-0.07, -0.95]], '#6b6a70', 21); }
  if (prop === 'spade') { const g = hand(1); addFlat(g, limb(0, 0.05, 0, -0.3, 0.025, 0.025), '#a07850', 20); addFlat(g, [[-0.05, -0.3], [0.05, -0.3], [0.04, -0.42], [-0.04, -0.42]], '#b23a2e', 21); }
  if (prop === 'hammer') { const g = hand(1); addFlat(g, limb(0, 0.05, 0, 0.42, 0.03, 0.03), '#a07850', 20); addFlat(g, [[-0.1, 0.4], [0.1, 0.4], [0.1, 0.5], [-0.1, 0.5]], '#55535a', 21); }
  if (prop === 'sack') { addFlat(flatG, circle(0.2, 1.42, 0.22, 0.14), '#c4a97c', 22); }
  if (prop === 'bucket') { const g = hand(0); addFlat(g, [[-0.08, -0.05], [0.08, -0.05], [0.06, -0.2], [-0.06, -0.2]], '#b23a2e', 20); }
  if (prop === 'rod') { const g = hand(1); addFlat(g, limb(0, 0, 0.9, 1.0, 0.025, 0.012), '#7a5a3a', 20); }
  if (prop === 'parasol') { const g = hand(1); addFlat(g, limb(0, 0, 0, 0.75, 0.02, 0.02), '#4a3b3a', 20); addFlat(g, circle(0, 0.72, 0.42, 0.2, 20, 0, Math.PI).concat([[-0.42, 0.72]]), '#e9c9c0', 21); }
  if (prop === 'saw') { const g = hand(1); addFlat(g, [[-0.03, 0.02], [0.03, 0.02], [0.05, -0.75], [-0.08, -0.75]], '#9aa0a6', 20); addFlat(g, [[-0.05, 0.08], [0.05, 0.08], [0.05, -0.04], [-0.05, -0.04]], '#a07850', 21); }
  if (prop === 'plan') { const g = hand(1); addFlat(g, [[-0.32, 0.02], [0.08, 0.02], [0.08, 0.3], [-0.32, 0.3]], '#3d6fa8', 20); for (let k = 0; k < 3; k++) addFlat(g, [[-0.28, 0.07 + k * 0.07], [0.03, 0.07 + k * 0.07], [0.03, 0.085 + k * 0.07], [-0.28, 0.085 + k * 0.07]], '#e8eef4', 21); }
  if (prop === 'camera') { const g = hand(1); addFlat(g, [[-0.1, -0.02], [0.1, -0.02], [0.1, 0.12], [-0.1, 0.12]], '#2f2b2d', 20); addFlat(g, circle(0, 0.05, 0.045), '#7d8c96', 21); }
  if (prop === 'flag') { const g = hand(1); addFlat(g, limb(0, -0.1, 0, 1.0, 0.025, 0.025), '#7a5a3a', 20);
    addFlat(g, [[0, 1.0], [0.5, 1.0], [0.5, 0.88], [0, 0.88]], '#c8102e', 21); addFlat(g, [[0, 0.88], [0.5, 0.88], [0.5, 0.76], [0, 0.76]], '#f4f1ea', 21); addFlat(g, [[0, 0.76], [0.5, 0.76], [0.5, 0.64], [0, 0.64]], '#1b1b1b', 21);
    for (const fx of [0.17, 0.33]) addFlat(g, circle(fx, 0.82, 0.03), '#1f8a3b', 22); }
  if (prop === 'rope') { const g = hand(1); addFlat(g, limb(0, 0, 0.5, 1.6, 0.025, 0.02), '#b89a6a', 20); }
  if (prop === 'chisel') { const g = hand(0); addFlat(g, limb(0, 0, 0.05, 0.28, 0.025, 0.02), '#8a8f96', 20); const h = hand(1); addFlat(h, limb(0, 0.05, 0, 0.32, 0.03, 0.03), '#a07850', 20); addFlat(h, [[-0.08, 0.3], [0.08, 0.3], [0.08, 0.4], [-0.08, 0.4]], '#55535a', 21); }
  if (prop === 'oars') { for (const i of [0, 1]) { const g = hand(i); addFlat(g, limb(0, 0.1, (i ? 1 : -1) * 0.55, -0.55, 0.03, 0.03), '#a07850', 20); } }
  // layer 1 = character mask (depth of field and zoom blur never touch these pixels)
  flatG.traverse((o) => o.layers.enable(1));
  // poses: arm angles (left arm: negative = outward/up; right arm: positive = outward/up), legs, body lean, head tilt
  const S = Math.sin;
  const POSE = {
    idle: (t) => ({aL: -0.08 + S(t * 1.7 + ph) * 0.07 - armPose, aR: 0.08 + S(t * 1.7 + ph + 1) * 0.07 + armPose}),
    wave: (t) => ({aL: -0.1, aR: 2.5 + S(t * 9 + ph) * 0.35, head: S(t * 2 + ph) * 0.08}),
    waveBoth: (t) => ({aL: -2.5 - S(t * 8 + ph) * 0.3, aR: 2.5 + S(t * 8 + ph) * 0.3, bob: Math.abs(S(t * 8 + ph)) * 0.05}),
    fist: (t) => ({aL: -0.1, aR: 2.75 + S(t * 6 + ph) * 0.12, head: 0.06}),
    point: (t) => ({aL: -0.1, aR: 1.45 + S(t * 1.3 + ph) * 0.05, head: -0.06}),
    pointDown: (t) => ({aL: -0.1, aR: 0.75 + S(t * 3 + ph) * 0.12}),
    crank: (t) => { const w = t * 3.2 + ph; return {aL: -1.25 + S(w) * 0.45, aR: 1.25 + S(w + Math.PI) * 0.45, lean: S(w) * 0.07, bob: Math.abs(S(w)) * 0.04}; },
    shovel: (t) => { const w = t * 2.4 + ph, k = 0.5 + 0.5 * S(w); return {aL: 0.35 + k * 0.6, aR: 0.15 + k * 1.1, lean: -0.1 + k * 0.22, bob: k * 0.03}; },
    dig: (t) => { const w = t * 4 + ph; return {aL: 0.4, aR: 0.4 + Math.abs(S(w)) * 0.8, lean: 0.25, head: 0.15}; },
    hammer: (t) => { const w = t * 5 + ph; return {aL: -0.3, aR: 1.0 + Math.pow(Math.abs(S(w)), 0.6) * 1.6, head: 0.1}; },
    carry: (t) => ({aL: -0.15 + S(t * 6 * speed + ph) * 0.25, aR: 2.75}),
    pray: (t) => ({aL: 0.5, aR: -0.5, head: 0.12 + S(t * 0.8 + ph) * 0.03}),
    bless: (t) => ({aL: -0.9 - S(t * 1.2 + ph) * 0.15, aR: 0.9 + S(t * 1.2 + ph) * 0.15}),
    row: (t) => { const w = t * 2.6 + ph; return {aL: 0.2 + S(w) * 0.55, aR: -0.2 - S(w) * 0.55, lean: S(w) * 0.12}; },
    fish: (t) => ({aL: 0.45, aR: 0.55 + S(t * 0.9 + ph) * 0.06}),
    parasol: (t) => ({aL: -0.12 + S(t * 6 * speed + ph) * 0.2, aR: 0.55}),
    saw: (t) => { const w = t * 4.2 + ph; return {aL: 0.9 + S(w) * 0.25, aR: 1.0 + S(w) * 0.35, lean: 0.12 + S(w) * 0.06, bob: Math.abs(S(w)) * 0.02}; },
    pull: (t) => { const w = t * 2.2 + ph, k = 0.5 + 0.5 * S(w); return {aL: -1.2 - k * 0.5, aR: 1.2 + k * 0.5, lean: -0.08 - k * 0.12, bob: k * 0.03}; },
    signal: (t) => { const w = t * 2.5 + ph; return {aL: -2.3 - S(w) * 0.5, aR: 2.3 - S(w) * 0.5, head: 0.05}; },
    read: (t) => ({aL: 0.7, aR: 1.2 + S(t * 0.7 + ph) * 0.05, head: 0.18 + S(t * 0.9 + ph) * 0.04}),
    photo: (t) => ({aL: 0.9, aR: 2.35 + S(t * 0.5 + ph) * 0.03, head: -0.05}),
    flag: (t) => ({aL: -0.1 + S(t * 3 + ph) * 0.1, aR: 0.25 + S(t * 4 + ph) * 0.18}),
    chisel: (t) => { const w = t * 5.5 + ph; return {aL: -1.3, aR: 1.0 + Math.pow(Math.abs(S(w)), 0.6) * 1.2, head: 0.1, lean: 0.05}; },
    cheer: (t) => { const w = t * 7 + ph; return {aL: -2.6 - S(w) * 0.25, aR: 2.6 + S(w + 1) * 0.25, bob: Math.abs(S(w)) * 0.06}; },
    clap: (t) => { const w = t * 9 + ph; return {aL: 0.4 + S(w) * 0.18, aR: -0.4 - S(w) * 0.18, bob: Math.abs(S(w)) * 0.015}; },
    holdHat: (t) => ({aL: -0.1 + S(t * 3 + ph) * 0.1, aR: 2.9 + S(t * 7 + ph) * 0.05, lean: -0.12 + S(t * 4 + ph) * 0.04}),
  };
  const state = {action, walking: 0}; // walking: 0..1, set by the world while it moves the character
  const update = (t, cam) => {
    const P = (POSE[state.action] || POSE.idle)(t);
    const wk = state.walking, w = t * 6.5 * speed + ph;
    body.position.y = (P.bob ?? Math.abs(S(t * 2.2 + ph)) * 0.018) + wk * Math.abs(S(w)) * 0.05;
    body.rotation.z = P.lean || 0;
    head.rotation.z = (P.head || 0) + S(t * 1.3 + ph) * 0.05;
    head.position.y = 1.3 + S(t * 2.6 + ph) * 0.006;
    arms[0].rotation.z = P.aL + wk * S(w) * 0.35 * (state.action === 'idle' ? 1 : 0);
    arms[1].rotation.z = P.aR - wk * S(w) * 0.35 * (state.action === 'idle' ? 1 : 0);
    legs[0].rotation.z = wk * S(w) * 0.45; legs[1].rotation.z = -wk * S(w) * 0.45;
    // turn toward camera, clamped so we never see them edge-on
    root.getWorldPosition(tmp);
    const yaw = Math.atan2(cam.x - tmp.x, cam.z - tmp.z);
    let d = yaw - facing; d = Math.atan2(Math.sin(d), Math.cos(d));
    flatG.rotation.y = facing + Math.max(-0.7, Math.min(0.7, d));
  };
  return {root, update, arms, legs, state};
}
