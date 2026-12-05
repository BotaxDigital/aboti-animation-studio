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
  const bb = new THREE.Group(); bb.rotation.order = 'YXZ'; root.add(bb); // billboard: always faces the camera (never seen edge-on)
  const body = new THREE.Group(); bb.add(body);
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
  } else if (hat === 'caping') { // conical bamboo hat
    part(head, [[-0.44, top - 0.1], [0.44, top - 0.1], [0.0, top + 0.2]], hatColor, 14, r);
    part(head, [[-0.3, top - 0.05], [0.3, top - 0.05], [0.29, top - 0.03], [-0.29, top - 0.03]], '#a8844e', 15, r, 0);
    part(head, [[-0.15, top + 0.05], [0.15, top + 0.05], [0.14, top + 0.07], [-0.14, top + 0.07]], '#a8844e', 15, r, 0);
  } else if (hat === 'ikat') { // cloth headband
    part(head, [[-0.245, top - 0.09], [0.245, top - 0.09], [0.24, top - 0.03], [-0.24, top - 0.03]], hatColor, 14, r, 0.008);
    part(head, [[0.22, top - 0.06], [0.34, top - 0.14], [0.31, top - 0.2], [0.2, top - 0.1]], hatColor, 15, r, 0.006);
  } else if (hat === 'peci') { // black velvet cap
    part(head, [[-0.215, top - 0.08], [0.215, top - 0.08], [0.195, top + 0.1], [-0.195, top + 0.1]], hatColor, 14, r);
  } else if (hat === 'cap') {
    part(head, circle(0, top - 0.04, 0.26, 0.15, 18, 0, Math.PI), hatColor, 14, r);
    part(head, [[0.0, top - 0.06], [0.36, top - 0.08], [0.36, top - 0.03], [0.0, top - 0.0]], hatColor, 15, r);
  }
  root.scale.setScalar(scale);
  const ph = r() * 6;
  const tmp = new THREE.Vector3(), tq = new THREE.Quaternion();
  const ease3 = (x) => x * x * (3 - 2 * x);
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
  if (prop === 'chisel') { const g = hand(0); addFlat(g, limb(0, 0.02, 0, -0.3, 0.03, 0.018), '#8a8f96', 20); const h = hand(1); addFlat(h, limb(0, 0.04, 0, -0.34, 0.03, 0.03), '#a07850', 20); addFlat(h, [[-0.11, -0.3], [0.05, -0.3], [0.05, -0.42], [-0.11, -0.42]], '#55535a', 21); }
  if (prop === 'mallet') { const h = hand(1); addFlat(h, limb(0, 0.04, 0, -0.5, 0.035, 0.035), '#a07850', 20); addFlat(h, [[-0.14, -0.46], [0.1, -0.46], [0.1, -0.64], [-0.14, -0.64]], '#55535a', 21); }
  if (prop === 'bigsaw') { const g = hand(1); addFlat(g, [[-0.04, 0.03], [0.04, 0.03], [0.07, -1.25], [-0.09, -1.25]], '#a9afb6', 20); for (let k = 0; k < 9; k++) addFlat(g, [[-0.09, -0.15 - k * 0.12], [-0.13, -0.21 - k * 0.12], [-0.09, -0.27 - k * 0.12]], '#7c8288', 21); addFlat(g, [[-0.06, 0.12], [0.06, 0.12], [0.06, -0.05], [-0.06, -0.05]], '#a07850', 22); }
  if (prop === 'brush') { const h = hand(1); addFlat(h, limb(0, 0.03, 0, -0.28, 0.025, 0.025), '#a07850', 20); addFlat(h, [[-0.04, -0.27], [0.04, -0.27], [0.05, -0.38], [-0.05, -0.38]], '#f4f0e6', 21);
    const g = hand(0); addFlat(g, [[-0.08, -0.03], [0.08, -0.03], [0.07, -0.2], [-0.07, -0.2]], '#6b6a70', 20); addFlat(g, [[-0.075, -0.03], [0.075, -0.03], [0.075, -0.06], [-0.075, -0.06]], '#f4f0e6', 21); }
  if (prop === 'crowbar') { const h = hand(1); addFlat(h, limb(0, 0.12, 0.02, -1.05, 0.03, 0.026), '#4a4c52', 20); addFlat(h, [[0.0, -1.03], [0.09, -1.1], [0.07, -1.13], [-0.02, -1.06]], '#4a4c52', 21); }
  if (prop === 'clipboard') { const h = hand(1); addFlat(h, [[-0.14, 0.02], [0.08, 0.02], [0.08, 0.3], [-0.14, 0.3]], '#a07850', 20); addFlat(h, [[-0.12, 0.04], [0.06, 0.04], [0.06, 0.26], [-0.12, 0.26]], '#f4f0e6', 21); }
  if (prop === 'level') { const h = hand(1); addFlat(h, [[-0.55, -0.02], [0.35, -0.02], [0.35, 0.07], [-0.55, 0.07]], '#d9a21a', 20); addFlat(h, circle(-0.1, 0.025, 0.06, 0.03), '#bfe6c8', 21); }
  if (prop === 'rake') { const h = hand(1); addFlat(h, limb(0, 0.3, 0.3, -0.75, 0.03, 0.03), '#a07850', 20); addFlat(h, [[0.2, -0.75], [0.52, -0.8], [0.52, -0.86], [0.2, -0.82]], '#55535a', 21); }
  if (prop === 'pencil') { const h = hand(1); addFlat(h, limb(0, 0.04, 0, -0.2, 0.025, 0.012), '#e0b020', 20); }
  if (prop === 'injector') { const h = hand(1); addFlat(h, limb(0, 0.04, 0, -0.32, 0.09, 0.07), '#c84a32', 20); addFlat(h, limb(0, -0.3, 0, -0.5, 0.025, 0.02), '#55535a', 21);
    addFlat(h, limb(0, 0.06, -0.3, -0.75, 0.035, 0.035), '#2f2b2d', 19); }
  if (prop === 'trowel') { const h = hand(1); addFlat(h, limb(0, 0.03, 0, -0.12, 0.03, 0.03), '#a07850', 20); addFlat(h, [[-0.07, -0.12], [0.07, -0.12], [0, -0.34]], '#9aa0a6', 21);
    const g = hand(0); addFlat(g, [[-0.16, 0.0], [0.16, 0.0], [0.16, -0.04], [-0.16, -0.04]], '#7a5a3a', 20); addFlat(g, circle(0, 0.02, 0.1, 0.05, 12, 0, Math.PI), '#d8b07a', 21); }
  if (prop === 'suitcase') { const g = hand(0); addFlat(g, [[-0.15, -0.04], [0.15, -0.04], [0.15, -0.32], [-0.15, -0.32]], '#7a4f33', 20); addFlat(g, [[-0.05, 0.02], [0.05, 0.02], [0.05, -0.04], [-0.05, -0.04]], '#3a2a22', 21); }
  if (prop === 'basket') { addFlat(flatG, [[-0.24, 1.6], [0.24, 1.6], [0.2, 1.84], [-0.2, 1.84]], '#b08a52', 22); addFlat(flatG, [[-0.2, 1.84], [0.2, 1.84], [0.16, 1.9], [-0.16, 1.9]], '#c9a06a', 23); }
  if (prop === 'jar') { addFlat(flatG, circle(0, 1.78, 0.15, 0.17), '#b8643e', 22); addFlat(flatG, [[-0.06, 1.93], [0.06, 1.93], [0.07, 2.0], [-0.07, 2.0]], '#9c5232', 23); }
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
    // ---- real work: the job is on the +x side (see state.target) ----
    sawH: (t) => { const w = t * 3.4 + ph; return {aL: 1.35 + S(w) * 0.32, aR: 1.45 + S(w) * 0.38, lean: -0.14 - S(w) * 0.08, bob: Math.abs(S(w)) * 0.025, head: -0.12}; },
    chip: (t) => { const f = ((t * 1.6 + ph) % 1 + 1) % 1, raise = f < 0.78 ? ease3(f / 0.78) : 1 - ease3((f - 0.78) / 0.22) * 1.0;
      return {aL: 1.25, aR: 1.05 + raise * 1.6, lean: -0.08 - raise * 0.06, head: -0.14, bob: (1 - raise) * 0.012}; },
    pound: (t) => { const f = ((t * 1.1 + ph) % 1 + 1) % 1, raise = f < 0.72 ? ease3(f / 0.72) : 1 - ease3((f - 0.72) / 0.28);
      return {aL: 0.9 + raise * 1.6, aR: 0.9 + raise * 1.8, lean: -0.3 + raise * 0.36, head: -0.15 + raise * 0.2, bob: raise * 0.03}; },
    scoop: (t) => { const f = ((t * 0.75 + ph) % 1 + 1) % 1; const dig = f < 0.45 ? Math.sin(f / 0.45 * Math.PI) : 0, thr = f >= 0.45 ? Math.sin((f - 0.45) / 0.55 * Math.PI) : 0;
      return {aL: 0.35 + dig * 0.25 + thr * 1.4, aR: 0.2 + dig * 0.35 + thr * 1.8, lean: -0.32 * dig + 0.16 * thr, bob: -0.05 * dig, head: -0.2 * dig}; },
    haul: (t) => { const w = t * 2.4 + ph, k = 0.5 + 0.5 * S(w); return {aL: 1.35 + k * 0.25, aR: 1.15 + (1 - k) * 0.35, lean: 0.24 + k * 0.08, bob: k * 0.02, head: 0.08}; },
    push: (t) => { const w = t * 3 + ph; return {aL: 1.5 + S(w) * 0.04, aR: 1.45 + S(w + 1) * 0.04, lean: -0.3, head: 0.05}; },
    guide: (t) => { const w = t * 1.4 + ph; return {aL: 2.2 + S(w) * 0.15, aR: 2.0 + S(w + 1.4) * 0.15, head: 0.3, lean: 0.04}; },
    survey: (t) => ({aL: 1.2, aR: 1.0 + S(t * 0.6 + ph) * 0.05, lean: -0.22, head: -0.25}),
    shoulder: (t) => ({aL: -0.15 + S(t * 6 * speed + ph) * 0.2, aR: 2.75, lean: -0.06}),
    headLoad: (t) => ({aL: -2.75, aR: 2.75 + S(t * 5 + ph) * 0.04, head: 0}),
    paint: (t) => { const w = t * 4.5 + ph; return {aL: 0.35, aR: 1.25 + S(w) * 0.28, lean: -0.1, head: -0.1 + S(w) * 0.03}; },
    draw: (t) => { const w = t * 7 + ph; return {aL: 0.95, aR: 1.05 + S(w) * 0.1 + S(w * 0.37) * 0.08, lean: -0.16, head: -0.28}; },
    inject: (t) => ({aL: 1.3, aR: 1.5 + S(t * 9 + ph) * 0.025, lean: -0.1, head: -0.1}),
    trowel: (t) => { const w = t * 3.2 + ph; return {aL: 0.9, aR: 1.05 + S(w) * 0.25, lean: -0.24, head: -0.25, bob: -0.04}; },
    lever: (t) => { const w = t * 1.6 + ph, k = 0.5 + 0.5 * S(w); return {aL: 0.95 + k * 0.35, aR: 0.75 + k * 0.45, lean: -0.22 - k * 0.12, bob: -k * 0.03, head: -0.18}; },
    write: (t) => { const w = t * 6 + ph; return {aL: 1.1 + S(w) * 0.06, aR: 1.25, head: 0.2}; },
    scrub: (t) => { const w = t * 8 + ph; return {aL: 0.7, aR: 1.15 + S(w) * 0.22, lean: -0.2 + S(w) * 0.03, head: -0.22, bob: -0.03}; },
    pour: (t) => { const f = ((t * 0.5 + ph) % 1 + 1) % 1, k = Math.sin(Math.min(1, f / 0.5) * Math.PI) ; return {aL: 0.9 + k * 0.8, aR: 0.5, lean: -0.1 - k * 0.12, head: -0.15}; },
    brushUp: (t) => { const w = t * 6 + ph; return {aL: 0.3, aR: 2.1 + S(w) * 0.25, lean: -0.08, head: 0.12}; },
    barrow: (t) => ({aL: 0.55, aR: 0.6, lean: -0.18}),
    explain: (t) => { const w = t * 1.9 + ph; return {aL: 0.6, aR: 1.3 + S(w) * 0.35, head: S(w * 0.5) * 0.08}; },
    holdHat: (t) => ({aL: -0.1 + S(t * 3 + ph) * 0.1, aR: 2.9 + S(t * 7 + ph) * 0.05, lean: -0.12 + S(t * 4 + ph) * 0.04}),
  };
  const state = {action, walking: 0, target: null, flip: 1}; // walking: 0..1, set by the world while it moves the character
  const update = (t, cam) => {
    const P = (POSE[state.action] || POSE.idle)(t);
    const wk = state.walking, w = t * 6.5 * speed + ph;
    body.position.y = (P.bob ?? Math.abs(S(t * 2.2 + ph)) * 0.018) + wk * Math.abs(S(w)) * 0.05;
    body.rotation.z = (P.lean || 0) * state.flip;
    head.rotation.z = (P.head || 0) + S(t * 1.3 + ph) * 0.05;
    head.position.y = 1.3 + S(t * 2.6 + ph) * 0.006;
    arms[0].rotation.z = P.aL + wk * S(w) * 0.35 * (state.action === 'idle' ? 1 : 0);
    arms[1].rotation.z = P.aR - wk * S(w) * 0.35 * (state.action === 'idle' ? 1 : 0);
    legs[0].rotation.z = wk * S(w) * 0.45; legs[1].rotation.z = -wk * S(w) * 0.45;
    // always face the camera (a flat drawing seen from the side reads as a thin sliver); lean back a little toward a
    // high camera so a top view does not squash the figure, the feet stay planted
    root.getWorldPosition(tmp);
    const dx = cam.x - tmp.x, dz = cam.z - tmp.z, hd = Math.hypot(dx, dz) || 1e-3;
    const pr = root.parent ? root.parent.getWorldQuaternion(tq) : tq.identity();
    const pyaw = new THREE.Euler().setFromQuaternion(pr, 'YXZ').y;
    const yaw = Math.atan2(dx, dz);
    bb.rotation.y = yaw - pyaw - root.rotation.y;
    const elev = Math.atan2(cam.y - tmp.y - 1.0 * scale, hd);
    bb.rotation.x = -Math.max(0, Math.min(0.55, (elev - 0.12) * 0.75));
    // face the job: mirror the drawing so the work target is on the drawing's +x side of the screen
    if (state.target) { const rx = Math.cos(yaw), rz = -Math.sin(yaw); const s2 = (state.target.x - tmp.x) * rx + (state.target.z - tmp.z) * rz; if (Math.abs(s2) > 0.05) state.flip = s2 >= 0 ? 1 : -1; }
    flatG.scale.x = state.flip;
  };
  // world position of a hand (0 left, 1 right) after update()
  const hands = [hand(0), hand(1)];
  const handPos = (i, out = new THREE.Vector3()) => { hands[i].updateWorldMatrix(true, false); return out.setFromMatrixPosition(hands[i].matrixWorld); };
  return {root, update, arms, legs, state, handPos, ph, bb};
}
