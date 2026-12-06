// Flat cartoon people in the 3D world, with a real skeleton: bending waist, two-bone arms (shoulder-elbow-hand) and legs
// (hip-knee-foot) solved by IK, so hands follow tools along real paths and feet stay planted. Actions are data: a cyclic
// list of keyframes for the tool (and body), the hands are pulled to the tool's grips.
import * as THREE from 'three';
import {INK, rng} from './kit.js';

const matCache = new Map();
const flat = (c) => { if (!matCache.has(c)) matCache.set(c, new THREE.MeshBasicMaterial({color: c, side: THREE.DoubleSide})); return matCache.get(c); };
function ccw(pts) { let a = 0; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; a += x1 * y2 - x2 * y1; } return a < 0 ? pts.slice().reverse() : pts; }
function offsetPoly(pts, base, r) {
  const n = pts.length, out = []; const ph = r() * 6, fq = 2 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const [px, py] = pts[(i - 1 + n) % n], [x, y] = pts[i], [nx, ny] = pts[(i + 1) % n];
    let ax = y - py, ay = -(x - px), bx = ny - y, by = -(nx - x); const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
    ax /= la; ay /= la; bx /= lb; by /= lb; let mx = ax + bx, my = ay + by; const lm = Math.hypot(mx, my) || 1; mx /= lm; my /= lm;
    const cos = Math.max(0.5, mx * ax + my * ay); const w = base * (0.7 + 0.45 * (0.5 + 0.5 * Math.sin(ph + (i / n) * Math.PI * 2 * fq)) + 0.12 * r());
    out.push([x + mx * w / cos, y + my * w / cos]);
  }
  return out;
}
const shapeGeo = (pts) => new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
function part(parent, pts, color, layer, r, inkW = 0.018) {
  const P = ccw(pts), z = layer * 0.0045;
  if (inkW > 0) { const im = new THREE.Mesh(shapeGeo(offsetPoly(P, inkW, r)), flat(INK)); im.position.z = z - 0.002; parent.add(im); }
  const fm = new THREE.Mesh(shapeGeo(P), flat(color)); fm.position.z = z; parent.add(fm); return fm;
}
const circle = (cx, cy, rx, ry = rx, n = 36, a0 = 0, a1 = Math.PI * 2) => { const p = []; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - (a1 - a0 >= 6.28 ? 0 : 1)); p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; };
function limb(x0, y0, x1, y1, w0, w1) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux, q = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 + Math.PI * i / 8; q.push([x0 + (Math.cos(a) * ux + Math.sin(a) * nx) * w0 / 2, y0 + (Math.cos(a) * uy + Math.sin(a) * ny) * w0 / 2]); }
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI * i / 8; q.push([x1 + (Math.cos(a) * ux + Math.sin(a) * nx) * w1 / 2, y1 + (Math.cos(a) * uy + Math.sin(a) * ny) * w1 / 2]); }
  return q;
}
const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(53,31,34,0.55)'); gr.addColorStop(1, 'rgba(53,31,34,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();

const MATCAP = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); const gr = g.createRadialGradient(48, 42, 4, 64, 64, 66);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#e2e2e2'); gr.addColorStop(0.8, '#a9a9ae'); gr.addColorStop(1, '#7c7c84'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const hull3 = new Map();
function hullMat3(th) { if (!hull3.has(th)) { const m = new THREE.MeshBasicMaterial({color: INK, side: THREE.BackSide}); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${th.toFixed(4)};`); }; m.customProgramCacheKey = () => 'ch' + th; hull3.set(th, m); } return hull3.get(th); }
const L1 = 0.3, L2 = 0.3, T1 = 0.4, T2 = 0.4;   // upper arm, forearm, thigh, shin
const HIP = 0.86, SH_Y = 1.2, SH_X = 0.1;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// ---------- tools (drawn in tool space: origin = bottom, axis +y; grips = where the left/right hand holds) ----------
const TOOLS = {
  none: {grips: [null, null], draw: () => {}},
  handles: {grips: [[0, 0], [0, 0.0]], draw: () => {}},
  shovel: {grips: [[0, 0.72], [0, 1.08]], draw: (g, a) => { a(g, limb(0, 0.28, 0, 1.12, 0.035, 0.035), '#a07850', 20); a(g, [[-0.1, 0.3], [0.1, 0.3], [0.08, 0.04], [0, -0.02], [-0.08, 0.04]], '#8a8f98', 19); a(g, rect(-0.1, 1.08, 0.1, 1.15), '#8a5c3a', 20); }},
  pick: {grips: [[0, 0.85], [0, 0.35]], draw: (g, a) => { a(g, limb(0, 0, 0, 1.0, 0.04, 0.04), '#a07850', 20); a(g, [[-0.38, 1.0], [0.02, 1.07], [0.4, 1.0], [0.02, 0.96]], '#5f6269', 21); }},
  rammer: {grips: [[0, 0.72], [0, 1.02]], draw: (g, a) => { a(g, limb(0, 0.1, 0, 1.1, 0.045, 0.045), '#a07850', 20); a(g, rect(-0.14, 0, 0.14, 0.16), '#4f4d52', 21); }},
  hammer: {grips: [[0, 0.78], [0, 0.98]], draw: (g, a) => { a(g, limb(0, 0, 0, 1.05, 0.04, 0.04), '#a07850', 20); a(g, rect(-0.13, 1.0, 0.13, 1.14), '#4a4a50', 21); }},
  tongs: {grips: [null, [0, 0.0]], draw: (g, a) => { a(g, limb(0, 0, 0.0, 0.62, 0.03, 0.025), '#3a3a40', 20); a(g, limb(0.025, 0.0, 0.05, 0.62, 0.025, 0.02), '#4a4a50', 20); a(g, circle(0.0, 0.64, 0.035, 0.07, 10), '#ff6a20', 21); }},
  bucket: {grips: [null, [0, 0.0]], draw: (g, a) => { a(g, limb(0, 0.0, 0, -0.04, 0.02, 0.02), '#4a4a50', 20); a(g, [[-0.16, -0.04], [0.16, -0.04], [0.12, -0.34], [-0.12, -0.34]], '#6f7a80', 19); }},
  plan: {grips: [[-0.12, 0.0], [0.14, 0.0]], draw: (g, a) => { a(g, rect(-0.3, -0.22, 0.3, 0.22), '#d7e3ee', 20); for (let k = 0; k < 4; k++) a(g, rect(-0.25, -0.15 + k * 0.08, 0.2 - k * 0.03, -0.135 + k * 0.08), '#3d6fa8', 21); }},
  pointer: {grips: [null, [0, 0.0]], draw: (g, a) => { a(g, limb(0, -0.1, 0, 0.9, 0.025, 0.012), '#3a2a22', 20); }},
  chalk: {grips: [null, [0, 0.0]], draw: (g, a) => { a(g, limb(0, 0, 0, 0.08, 0.03, 0.03), '#f4f0e6', 21); }},
  pencil: {grips: [null, [0, 0.0]], draw: (g, a) => { a(g, limb(0, -0.02, 0, 0.18, 0.022, 0.012), '#e0b020', 21); }},
  crowbar: {grips: [[0, 0.5], [0, 0.9]], draw: (g, a) => { a(g, limb(0, 0, 0, 1.2, 0.03, 0.026), '#4a4c52', 20); a(g, [[0.0, 0.0], [0.12, -0.08], [0.1, -0.12], [-0.02, -0.04]], '#4a4c52', 21); }},
  mallet: {grips: [null, [0, 0.0]], draw: (g, a) => { a(g, limb(0, -0.05, 0, 0.5, 0.035, 0.035), '#a07850', 20); a(g, rect(-0.12, 0.44, 0.12, 0.62), '#6a5a48', 21); }},
  clip: {grips: [[0, 0.0], [0.12, 0.05]], draw: (g, a) => { a(g, rect(-0.15, -0.1, 0.12, 0.2), '#a07850', 20); a(g, rect(-0.12, -0.07, 0.1, 0.17), '#f4f0e6', 21); }},
  rope: {grips: [[0, 0.0], [0.28, 0.0]], draw: () => {}},
};

// ---------- action keyframes: [u, toolX, toolY, toolRot, lean, crouch, head, freeX, freeY]; ground frame (feet at 0, +x = toward the work) ----------
// rot: tool axis angle from vertical, positive = top toward +x. lean: waist bend toward +x. crouch: hips lowered (m). head: nod down.
// freeX/freeY: where the hand with no grip goes (relative to the shoulder-ish rest); null = hang.
export const ACT = {
  idle: {tool: 'none', T: 4, keys: [[0, 0, 0, 0, 0, 0, 0], [0.5, 0, 0, 0, 0.02, 0, 0.02]]},
  // shovel: bite into the ground, lean on it, lift the load, swing it, throw
  dig: {tool: 'shovel', T: 2.4, keys: [
    [0.00, 0.62, 0.02, -0.55, 0.45, 0.10, 0.25], [0.18, 0.60, -0.02, -0.5, 0.55, 0.16, 0.3],   // press the blade in
    [0.34, 0.42, 0.2, -0.75, 0.30, 0.10, 0.2], [0.52, 0.12, 0.62, -1.15, 0.0, 0.02, 0.05],    // lever back and lift
    [0.72, 0.66, 0.78, 0.9, 0.12, 0.0, -0.05], [0.80, 0.70, 0.66, 1.4, 0.12, 0.0, -0.05],     // swing and throw
    [0.90, 0.62, 0.30, 0.2, 0.30, 0.06, 0.15]]},
  pick: {tool: 'pick', T: 1.7, keys: [
    [0.00, 0.30, 1.10, -0.9, -0.12, 0.0, -0.05], [0.30, 0.25, 1.15, -1.1, -0.22, 0.0, -0.1],   // swing up and back over the shoulder
    [0.48, 0.20, 1.15, 0.6, 0.0, 0.0, 0.0], [0.60, 0.10, 1.00, 2.3, 0.45, 0.14, 0.25],         // down-swing and the blow
    [0.70, 0.10, 0.98, 2.3, 0.48, 0.16, 0.25], [0.85, 0.20, 1.05, 0.5, 0.1, 0.02, 0.1]]},
  ram: {tool: 'rammer', T: 1.1, keys: [
    [0.00, 0.50, 0.06, 0.0, 0.18, 0.04, 0.12], [0.30, 0.46, 0.55, -0.05, 0.02, 0.0, 0.05], [0.45, 0.46, 0.62, -0.05, 0.0, 0.0, 0.05], [0.62, 0.50, 0.06, 0.0, 0.2, 0.06, 0.15], [0.74, 0.50, 0.04, 0.0, 0.2, 0.06, 0.15]]},
  sledge: {tool: 'hammer', T: 1.5, keys: [
    [0.00, 0.40, 0.55, 0.8, 0.15, 0.0, 0.0], [0.30, 0.05, 1.45, -0.2, -0.2, 0.0, -0.05], [0.44, 0.0, 1.6, -0.4, -0.25, 0.0, -0.05],
    [0.58, 0.55, 0.4, 1.7, 0.4, 0.05, 0.2], [0.66, 0.70, 0.02, 2.4, 0.42, 0.06, 0.2], [0.80, 0.55, 0.3, 1.3, 0.2, 0.02, 0.1]]},
  // carrying a bucket in the right hand while walking, hand relaxed on the other side
  bucket: {tool: 'bucket', T: 1.0, keys: [[0, 0.22, 0.82, 0, 0.04, 0, 0.04, 0.12, 0.7], [0.5, 0.2, 0.84, 0, 0.04, 0, 0.04, 0.12, 0.7]]},
  pour: {tool: 'bucket', T: 3.0, keys: [[0, 0.28, 0.9, 0.0, 0.08, 0.02, 0.15, 0.1, 0.8], [0.4, 0.48, 1.0, 1.1, 0.18, 0.04, 0.2, 0.1, 0.8], [0.7, 0.50, 1.02, 1.35, 0.2, 0.04, 0.2, 0.1, 0.8], [1.0, 0.28, 0.9, 0.0, 0.08, 0.02, 0.15, 0.1, 0.8]]},
  pull: {tool: 'rope', T: 1.2, keys: [[0, 0.5, 0.92, 0, -0.3, 0.04, 0.0], [0.5, 0.56, 0.9, 0, -0.35, 0.05, 0.0]]},
  push: {tool: 'handles', T: 1.0, keys: [[0, 0.52, 0.82, 0, 0.22, 0.02, 0.0], [0.5, 0.54, 0.84, 0, 0.24, 0.02, 0.0]]},
  // handing / receiving
  hold: {tool: 'plan', T: 5, keys: [[0, 0.38, 1.05, 0.1, 0.06, 0, 0.18], [0.5, 0.38, 1.08, 0.08, 0.08, 0, 0.2]]},
  // pointing at a drawing and explaining
  explain: {tool: 'pointer', T: 4.2, keys: [[0, 0.55, 1.15, 0.9, 0.04, 0, -0.04, 0.1, 0.5], [0.25, 0.7, 1.35, 1.1, 0.06, 0, 0.05, 0.1, 0.5], [0.5, 0.55, 1.25, 0.6, 0.02, 0, -0.1, 0.1, 0.5], [0.75, 0.75, 1.1, 1.2, 0.08, 0, 0.0, 0.1, 0.5]]},
  draw: {tool: 'pencil', T: 5, keys: [[0, 0.5, 1.02, 0.5, 0.26, 0.02, 0.35, 0.3, 0.95], [0.3, 0.6, 1.0, 0.5, 0.28, 0.02, 0.38, 0.3, 0.95], [0.6, 0.52, 1.0, 0.45, 0.26, 0.02, 0.33, 0.3, 0.95], [0.85, 0.66, 1.04, 0.55, 0.3, 0.02, 0.36, 0.3, 0.95]]},
  chalk: {tool: 'chalk', T: 3, keys: [[0, 0.6, 1.3, 0.2, 0.1, 0, 0.0, 0.1, 0.5], [0.3, 0.75, 1.2, 0.2, 0.14, 0, 0.05, 0.1, 0.5], [0.6, 0.62, 1.1, 0.2, 0.1, 0, 0.0, 0.1, 0.5], [0.85, 0.7, 1.35, 0.2, 0.12, 0, 0.0, 0.1, 0.5]]},
  look: {tool: 'none', T: 6, keys: [[0, 0, 0, 0, 0.02, 0, 0.06, 0.18, 1.1], [0.5, 0, 0, 0, 0.04, 0, 0.0, 0.2, 1.12]]},   // one hand up, shading eyes / gesturing
  wave: {tool: 'none', yaw: 0.1, T: 0.9, keys: [[0, 0, 0, 0, 0, 0, 0, 0.12, 1.9], [0.5, 0, 0, 0, 0, 0, 0, 0.28, 1.95]]},
  cheer: {tool: 'none', yaw: 0.1, both: true, T: 0.8, keys: [[0, 0, 0, 0, -0.06, 0, 0, 0.1, 2.0], [0.5, 0, 0, 0, 0, 0.06, 0, 0.3, 1.95]]},
  chip: {tool: 'mallet', T: 0.8, keys: [[0, 0.6, 1.0, 0.8, 0.1, 0, 0.1], [0.4, 0.62, 1.1, 1.6, 0.12, 0, 0.12], [0.6, 0.6, 0.98, 0.5, 0.1, 0, 0.1]]},
};

export const NO_TOOL = new Set(['look', 'wave', 'cheer', 'idle']);

const cyc = (keys, u) => { // cyclic Catmull-Rom over key rows
  const n = keys.length; u = ((u % 1) + 1) % 1; let i = n - 1; for (let k = 0; k < n; k++) if (keys[k][0] > u) { i = k - 1; break; }
  const a = keys[((i - 1) % n + n) % n], b = keys[(i + n) % n], c = keys[(i + 1) % n], d = keys[(i + 2) % n];
  const ub = b[0], uc = c[0] + (c[0] <= ub ? 1 : 0); let x = (u + (u < ub ? 1 : 0) - ub) / (uc - ub); x = Math.min(1, Math.max(0, x));
  const x2 = x * x, x3 = x2 * x, out = [];
  for (let j = 1; j < b.length; j++) { const p0 = a[j] ?? b[j], p1 = b[j], p2 = c[j] ?? b[j], p3 = d[j] ?? p2;
    out.push(0.5 * ((2 * p1) + (-p0 + p2) * x + (2 * p0 - 5 * p1 + 4 * p2 - p3) * x2 + (-p0 + 3 * p1 - 3 * p2 + p3) * x3)); }
  return out;
};

// two-bone IK in 2D: shoulder s, target t, returns elbow position (lower elbow solution unless up)
function ik2(sx, sy, tx, ty, A, B, up = false) {
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy); const dm = Math.min(A + B - 0.002, Math.max(Math.abs(A - B) + 0.01, d));
  const phi = Math.atan2(dy, dx), cosA = Math.min(1, Math.max(-1, (A * A + dm * dm - B * B) / (2 * A * dm))), al = Math.acos(cosA);
  const e1 = [sx + A * Math.cos(phi + al), sy + A * Math.sin(phi + al)], e2 = [sx + A * Math.cos(phi - al), sy + A * Math.sin(phi - al)];
  const pick = (up ? e1[1] > e2[1] : e1[1] < e2[1]) ? e1 : e2;
  const hx = sx + dm * Math.cos(phi), hy = sy + dm * Math.sin(phi);
  return {e: pick, h: [hx, hy]};
}

export function makeCharacter({jacket = '#3e5c7a', jacket2 = '#2f4760', trousers = '#4a3b3a', hat = 'none', hatColor = '#3a2c2e', glasses = false, beard = null,
  hair = '#5a3424', skin = '#f4dcc4', tie = '#b5473a', seed = 1, scale = 1, action = 'idle', speed = 1, sleeves = 'rolled', apron = null, vest = null, shirt = '#f7f1e3'} = {}) {
  const r = rng(seed);
  const root = new THREE.Group();
  const bb = new THREE.Group(); bb.rotation.order = 'YXZ'; root.add(bb);
  const body = new THREE.Group(); bb.add(body);
  const flatG = new THREE.Group(); body.add(flatG);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.5), new THREE.MeshBasicMaterial({map: shadowTex, transparent: true, depthWrite: false}));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; root.add(sh);

  // pelvis (moves down when crouching) -> legs + chest
  const hips = new THREE.Group(); hips.position.set(0, HIP, 0); flatG.add(hips);
  const legs = [];
  for (const s of [-1, 1]) {
    const th = new THREE.Group(); th.position.set(s * 0.03, 0, 0); hips.add(th);
    part(th, limb(0, 0, 0, -T1, 0.1, 0.085), trousers, 1 + (s > 0 ? 0.5 : 0), r);
    const kn = new THREE.Group(); kn.position.y = -T1; th.add(kn);
    part(kn, limb(0, 0, 0, -T2, 0.082, 0.062), trousers, 1 + (s > 0 ? 0.5 : 0), r);
    const ft = new THREE.Group(); ft.position.y = -T2; kn.add(ft);
    part(ft, [[-0.05, 0.04], [0.06, 0.04], [0.1, -0.03], [0.17, -0.05], [0.17, -0.1], [-0.07, -0.1], [-0.07, -0.04]], '#2a2224', 2 + (s > 0 ? 0.5 : 0), r, 0.012);
    legs.push({th, kn, ft});
  }
  const chest = new THREE.Group(); hips.add(chest);
  const inner = new THREE.Group(); inner.position.y = -HIP; chest.add(inner);          // original body coordinates (feet at 0)
  const torso = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24, a = Math.PI * 2 * t, y = 1.0 + Math.sin(a) * 0.24, wdt = (0.14 + 0.08 * (1 - (y - 0.76) / 0.48)) * Math.cos(a); torso.push([wdt, y]); }
  const tg = new THREE.Group(); inner.add(tg);
  part(tg, torso, jacket, 5, r);
  const low = torso.filter(([, y]) => y < 0.94); low.push([0.1997, 0.94], [-0.1997, 0.94]); part(tg, low, jacket2, 6, r, 0);
  part(tg, [[-0.07, 1.24], [0.07, 1.24], [0.0, 1.0]], shirt, 7, r, 0.01);
  part(tg, [[-0.1, 1.25], [0.0, 1.2], [-0.03, 1.15]], '#ffffff', 8, r, 0.008); part(tg, [[0.1, 1.25], [0.0, 1.2], [0.03, 1.15]], '#ffffff', 8, r, 0.008);
  if (tie) part(tg, [[-0.018, 1.2], [0.018, 1.2], [0.03, 1.07], [0.0, 1.04], [-0.03, 1.07]], tie, 9, r, 0.007);
  if (vest) part(tg, [[-0.15, 1.2], [-0.05, 1.22], [0.0, 1.0], [0.05, 1.22], [0.15, 1.2], [0.17, 0.92], [-0.17, 0.92]], vest, 8.5, r, 0.008);
  if (apron) part(tg, [[-0.18, 1.0], [0.18, 1.0], [0.2, 0.7], [-0.2, 0.7]], apron, 9, r, 0.01);
  // suspenders / belt
  part(tg, rect(-0.2, 0.84, 0.2, 0.9), '#3a2a22', 9, r, 0.006);

  // arms: shoulder -> elbow -> hand
  const arms = [];
  for (const s of [-1, 1]) {
    const up = new THREE.Group(); up.position.set(s * SH_X, SH_Y, 0); inner.add(up);
    const lay = s > 0 ? 3 : 2.5;
    part(up, limb(0, 0, 0, -L1, 0.075, 0.062), jacket2, lay, r);
    const fo = new THREE.Group(); fo.position.y = -L1; up.add(fo);
    part(fo, limb(0, 0, 0, -L2, 0.062, 0.05), sleeves === 'rolled' ? skin : jacket2, lay, r);
    if (sleeves === 'rolled') part(fo, rect(-0.04, -0.03, 0.04, 0.035), jacket2, lay + 0.1, r, 0.008);
    const hd = new THREE.Group(); hd.position.y = -L2; fo.add(hd);
    part(hd, circle(0, -0.03, 0.045, 0.05), skin, 22, r, 0.012);
    arms.push({up, fo, hd});
  }
  // head: a real sphere (round from every angle), shaded with a matcap so it matches the flat body, with 3D hair, ears, nose,
  // face decals and 3D hats. The head turns toward the work while the body stays in its side-on drawing.
  const head = new THREE.Group(); head.position.set(0, 1.3, 0); head.rotation.order = 'ZYX'; inner.add(head);
  const HC = 0.21, HR = 0.245;
  const litCache = new Map();
  const lit = (col) => { if (!litCache.has(col)) litCache.set(col, new THREE.MeshMatcapMaterial({color: col, matcap: MATCAP})); return litCache.get(col); };
  const S3 = (geo, col, pos, {ink = 0.012, rot = [0, 0, 0], scale = [1, 1, 1], parent = head} = {}) => {
    const m = new THREE.Mesh(geo, lit(col)); m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...scale);
    if (ink) { const h = new THREE.Mesh(geo, hullMat3(ink)); h.raycast = () => {}; m.add(h); }
    parent.add(m); return m; };
  const onSphere = (x, y, k = 1.003) => { const dy = y - HC; const z = Math.sqrt(Math.max(0.001, HR * HR - x * x - dy * dy)); const n = new THREE.Vector3(x, dy, z).normalize();
    const g = new THREE.Group(); g.position.set(x * k, y, z * k); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); head.add(g); return g; };
  const decal = (g, pts, col, dz = 0) => { const m = new THREE.Mesh(shapeGeo(ccw(pts)), flat(col)); m.position.z = dz; g.add(m); return m; };
  S3(new THREE.SphereGeometry(HR, 36, 24), skin, [0, HC, 0], {ink: 0.014, scale: [1, 0.96, 1]});
  for (const s of [-1, 1]) S3(new THREE.SphereGeometry(0.05, 12, 8), skin, [s * (HR - 0.005), HC - 0.015, -0.015], {ink: 0.008, scale: [0.45, 1, 0.8]});
  S3(new THREE.SphereGeometry(0.04, 14, 10), skin, [0, HC - 0.04, HR - 0.002], {ink: 0.008, scale: [0.8, 0.95, 1.1]});
  S3(new THREE.SphereGeometry(HR + 0.012, 30, 18, 0, Math.PI * 2, 0, 1.48), hair, [0, HC + 0.004, -0.012], {ink: 0.012, rot: [-0.4, 0, 0], scale: [1, 0.97, 1]});
  const eyes = [];
  for (const s of [-1, 1]) { const g = onSphere(s * 0.088, HC + 0.012); const eg = new THREE.Group(); g.add(eg); eyes.push(eg);
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.034, 20), flat('#ffffff')); d.scale.y = 0.9; eg.add(d);
    const p = new THREE.Mesh(new THREE.CircleGeometry(0.019, 14), flat('#2a1a16')); p.position.set(0.006, -0.002, 0.002); eg.add(p);
    const lid = new THREE.Mesh(shapeGeo(rect(-0.04, 0.012, 0.04, 0.028)), flat(INK)); lid.position.z = 0.003; eg.add(lid);
    const brow = new THREE.Mesh(shapeGeo(rect(-0.036, 0.0, 0.036, 0.011)), flat(hair)); const bg = onSphere(s * 0.088, HC + 0.07); brow.position.z = 0.002; bg.add(brow); bg.rotation.z += 0; }
  { const g = onSphere(0, HC - 0.1); const sm = circle(0, 0, 0.05, 0.03, 10, Math.PI * 1.15, Math.PI * 1.85), sm2 = circle(0, 0, 0.05, 0.018, 10, Math.PI * 1.85, Math.PI * 1.15); decal(g, sm.concat(sm2), INK, 0.002); }
  for (const s of [-1, 1]) { const g = onSphere(s * 0.15, HC - 0.05); const d = new THREE.Mesh(new THREE.CircleGeometry(0.034, 14), flat('#f2b2a0')); d.scale.y = 0.65; d.position.z = 0.001; g.add(d); }
  if (beard) { S3(new THREE.SphereGeometry(HR + 0.014, 28, 14, Math.PI / 2 - 1.6, 3.2, 1.75, 0.85), beard, [0, HC - 0.01, 0.0], {ink: 0.012});
    S3(new THREE.SphereGeometry(0.16, 16, 12), beard, [0, HC - 0.19, 0.075], {ink: 0.012, scale: [1, 1.05, 0.85]});
    for (const s of [-1, 1]) S3(new THREE.SphereGeometry(0.06, 12, 8), beard, [s * 0.04, HC - 0.07, HR - 0.015], {ink: 0.008, scale: [1.4, 0.45, 0.8], rot: [0, 0, -s * 0.2]}); }
  const Cyl = (rt, rb, h, n = 28) => new THREE.CylinderGeometry(rt, rb, h, n);
  const dome = (rr, ph = Math.PI / 2) => new THREE.SphereGeometry(rr, 28, 14, 0, Math.PI * 2, 0, ph);
  const top = HC + HR;
  if (hat === 'top') { S3(Cyl(0.31, 0.31, 0.03), hatColor, [0, top - 0.03, 0]); S3(Cyl(0.175, 0.19, 0.42), hatColor, [0, top + 0.18, 0]); S3(Cyl(0.192, 0.192, 0.06), '#8c2f2a', [0, top + 0.02, 0], {ink: 0.004}); S3(Cyl(0.17, 0.17, 0.01), hatColor, [0, top + 0.39, 0], {ink: 0.006}); }
  else if (hat === 'bowler') { S3(Cyl(0.33, 0.33, 0.025), hatColor, [0, top - 0.04, 0], {rot: [-0.08, 0, 0]}); S3(dome(0.225), hatColor, [0, top - 0.04, 0], {scale: [1, 0.95, 1.05]}); }
  else if (hat === 'helmet') { S3(dome(0.27), hatColor, [0, top - 0.1, 0], {scale: [1, 0.9, 1]}); S3(Cyl(0.35, 0.35, 0.03), hatColor, [0, top - 0.1, 0]); }
  else if (hat === 'cap') { S3(dome(0.262), hatColor, [0, top - 0.1, -0.01], {scale: [1, 0.62, 1.02]}); S3(new THREE.SphereGeometry(0.15, 16, 10), hatColor, [0, top - 0.095, 0.25], {scale: [1.25, 0.14, 1.0], rot: [0.12, 0, 0]}); }
  else if (hat === 'beret') { S3(new THREE.SphereGeometry(0.31, 24, 12), hatColor, [0.03, top - 0.02, -0.01], {scale: [1, 0.3, 1], rot: [0, 0, -0.1]}); S3(new THREE.SphereGeometry(0.03, 8, 6), hatColor, [0.03, top + 0.09, 0], {ink: 0.006}); }
  else if (hat === 'straw') { S3(Cyl(0.44, 0.44, 0.03), '#d9bd7c', [0, top - 0.07, 0], {rot: [0.06, 0, 0]}); S3(dome(0.22), '#d9bd7c', [0, top - 0.07, 0], {scale: [1, 0.9, 1]}); S3(Cyl(0.225, 0.225, 0.05), '#6a2a24', [0, top - 0.03, 0], {ink: 0.004}); }
  root.scale.setScalar(scale);
  const self = {ph: r() * 6};
  const tmp = new THREE.Vector3(), tq = new THREE.Quaternion();
  // the tool group lives in the ground frame (flatG)
  const toolG = new THREE.Group(); flatG.add(toolG);
  let curTool = null;
  const buildTool = (name) => {
    while (toolG.children.length) toolG.remove(toolG.children[0]);
    const T = TOOLS[name] || TOOLS.none; T.draw(toolG, (g, pts, c, l) => part(g, pts, c, l, r, 0.012));
    toolG.traverse((o) => o.layers.enable(1)); curTool = name;
  };
  flatG.traverse((o) => o.layers.enable(1));
  const state = {action, walking: 0, target: null, flip: 1, tool: null, workK: 1, t0: 0};
  const sc = Math.sin;
  const update = (t, cam) => {
    const ph = self.ph;
    const act = ACT[state.action] || ACT.idle; const toolName = state.tool || act.tool; if (toolName !== curTool) buildTool(toolName);
    const TL = TOOLS[toolName] || TOOLS.none;
    const wk = state.walking, w = t * 6.2 * speed + ph;
    const row = cyc(act.keys, t * speed / act.T + ph);
    let [tx, ty, rot, lean, crouch, nod, fx, fy] = [row[0], row[1], row[2], row[3], row[4], row[5], row[6], row[7]];
    // overlapping action: the head and the free arm follow the body a few frames late
    const late = cyc(act.keys, (t - 0.09) * speed / act.T + ph);
    const idleSway = 0.012 * sc(t * 1.4 + ph);
    // breathing and weight shift
    const breathe = sc(t * 2.0 + ph) * 0.006, sway = sc(t * 0.7 + ph) * 0.02;
    crouch = crouch * state.workK;
    const hipY = HIP - crouch - wk * Math.abs(sc(w)) * 0.03 + breathe, hipX = sway * (1 - wk);
    hips.position.set(hipX, hipY, 0);
    const leanA = (lean * state.workK) + idleSway + wk * 0.06;
    chest.rotation.z = -leanA;
    // legs: planted, with a stance that fits the crouch; walking cycles the feet
    const stride = 0.26 * wk;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1; const ph2 = w + i * Math.PI; const walkX = Math.sin(ph2) * stride, lift = Math.max(0, Math.cos(ph2)) * 0.12 * wk;
      const stance = (1 - wk) * (s * 0.07 + (crouch > 0.03 ? s * 0.1 : 0) + (s > 0 ? Math.max(0, leanA) * 0.4 : -Math.max(0, leanA) * 0.3));
      const fxp = stance + walkX, fyp = 0.07 + lift;
      const p = ik2(0, 0, fxp - hipX - s * 0.03, fyp - hipY, T1, T2, false); // knee forward: choose solution with knee ahead of the line
      const hx = p.h[0], hy = p.h[1];
      // knee solution: prefer +x (forward)
      const d = Math.hypot(hx, hy), phi = Math.atan2(hy, hx), al = Math.acos(Math.min(1, Math.max(-1, (T1 * T1 + d * d - T2 * T2) / (2 * T1 * d))));
      const kA = phi + al, kB = phi - al; const kxA = T1 * Math.cos(kA), kxB = T1 * Math.cos(kB); const ang = kxA > kxB ? kA : kB;
      const ex = T1 * Math.cos(ang), ey = T1 * Math.sin(ang);
      const a1 = ang + Math.PI / 2, a2 = Math.atan2(hy - ey, hx - ex) + Math.PI / 2;
      legs[i].th.position.x = s * 0.03; legs[i].th.rotation.z = a1; legs[i].kn.rotation.z = a2 - a1; legs[i].ft.rotation.z = -a2 + (lift > 0.02 ? 0.4 : 0);
    }
    // chest-frame helpers
    const cl = Math.cos(leanA), sl = Math.sin(leanA);
    const toChest = (X, Y) => { const dx = X - hipX, dy = Y - hipY; // rotate by +leanA (undo chest.rotation.z = -leanA)
      return [dx * cl - dy * sl, dx * sl + dy * cl + HIP]; };
    const fromChest = (cx, cy) => { const dx = cx, dy = cy - HIP; return [hipX + dx * cl + dy * sl, hipY - dx * sl + dy * cl]; };
    // tool pose; the tool is carried by the right hand
    let gR, gL;
    const rotT = rot, ct = Math.cos(rotT), st = Math.sin(rotT);
    const gp = (g) => g ? [tx + g[0] * ct + g[1] * st, ty - g[0] * st + g[1] * ct] : null; // axis (sin rot, cos rot)
    gR = gp(TL.grips[1]); gL = gp(TL.grips[0]);
    const targets = [gL, gR];
    const handsW = [];
    for (let i = 0; i < 2; i++) {
      const A = arms[i]; let tg2 = targets[i];
      if (!tg2) { // hand without a grip: raised (gesture) if the action says so, otherwise hanging and swinging with the walk
        const freeI = TL.grips[1] ? 0 : 1;
        if (fx !== undefined && (i === freeI || act.both)) tg2 = [fx - (i !== freeI ? 0.25 : 0), fy];
        else tg2 = [Math.sin(w + (i ? 0 : Math.PI)) * 0.22 * wk + (i ? 0.04 : -0.04) + 0.015 * sc(t * 1.6 + ph + i), 0.6 - crouch * 0.4];
      }
      const [cx, cy] = toChest(tg2[0], tg2[1]);
      const sxp = (i ? 1 : -1) * SH_X; const el = ik2(sxp, SH_Y, cx, cy, L1, L2, false);
      A.up.rotation.z = Math.atan2(el.e[1] - SH_Y, el.e[0] - sxp) + Math.PI / 2;
      const a2 = Math.atan2(el.h[1] - el.e[1], el.h[0] - el.e[0]) + Math.PI / 2; A.fo.rotation.z = a2 - A.up.rotation.z;
      handsW.push(fromChest(el.h[0], el.h[1]));
    }
    // tool: stays glued to the right hand even when the target was out of reach
    if (TL.grips[1]) { const hx = handsW[1][0] - (TL.grips[1][0] * ct + TL.grips[1][1] * st), hy = handsW[1][1] - (-TL.grips[1][0] * st + TL.grips[1][1] * ct); toolG.position.set(hx, hy, 0); toolG.rotation.z = -rot; toolG.visible = true; }
    else if (TL.grips[0]) { const hx = handsW[0][0] - (TL.grips[0][0] * ct + TL.grips[0][1] * st), hy = handsW[0][1] - (-TL.grips[0][0] * st + TL.grips[0][1] * ct); toolG.position.set(hx, hy, 0); toolG.rotation.z = -rot; }
    else toolG.visible = false;
    toolG.visible = toolName !== 'none' && toolName !== 'handles';
    if (toolName === 'bucket' && TL.grips[1]) { toolG.position.set(handsW[1][0], handsW[1][1], 0); toolG.rotation.z = -rot; }
    // head: looks at the job, nods, a little late
    const yawBase = act.yaw ?? (toolName !== 'none' && toolName !== 'handles' || wk > 0.1 ? 0.95 : 0.5);
    head.rotation.y = yawBase + 0.07 * sc(t * 0.9 + ph) + (wk > 0.1 ? 0 : 0.05 * sc(t * 0.53 + ph * 2));
    head.rotation.z = -(late[5] * 0.9 + nod * 0.1) * 0.8 - 0.02 * sc(t * 1.1 + ph);
    head.position.y = 1.3 + sc(t * 2.4 + ph) * 0.004;
    // blink (every ~3.4 s, 0.14 s long) and eyes follow the work
    const bp = ((t + ph * 0.7) % 3.4 + 3.4) % 3.4, bl = bp < 0.14 ? Math.sin(bp / 0.14 * Math.PI) : 0;
    for (const e of eyes) e.scale.y = Math.max(0.12, 1 - bl * 0.9);
    // body bounce on walking
    body.position.y = wk * Math.abs(sc(w)) * 0.035;
    // face the camera, lean back a little toward a high camera
    root.getWorldPosition(tmp);
    const dx = cam.x - tmp.x, dz = cam.z - tmp.z, hd = Math.hypot(dx, dz) || 1e-3;
    const pr = root.parent ? root.parent.getWorldQuaternion(tq) : tq.identity();
    const pyaw = new THREE.Euler().setFromQuaternion(pr, 'YXZ').y; const yaw = Math.atan2(dx, dz);
    bb.rotation.y = yaw - pyaw - root.rotation.y;
    const elev = Math.atan2(cam.y - tmp.y - 1.0 * scale, hd); bb.rotation.x = -Math.max(0, Math.min(0.55, (elev - 0.12) * 0.75));
    if (state.target) { const rx = Math.cos(yaw), rz = -Math.sin(yaw); const s2 = (state.target.x - tmp.x) * rx + (state.target.z - tmp.z) * rz; if (Math.abs(s2) > 0.05) state.flip = s2 >= 0 ? 1 : -1; }
    flatG.scale.x = state.flip;
    state._hands = handsW;
  };
  // world position of a hand (0 left, 1 right) after update(): in flatG ground frame then through the root transform
  const handPos = (i, out = new THREE.Vector3()) => { arms[i].hd.updateWorldMatrix(true, false); return out.setFromMatrixPosition(arms[i].hd.matrixWorld); };
  const toolPos = (out = new THREE.Vector3()) => { toolG.updateWorldMatrix(true, false); return out.setFromMatrixPosition(toolG.matrixWorld); };
  self.root = root; self.update = update; self.state = state; self.handPos = handPos; self.toolPos = toolPos; self.bb = bb; self.legs = legs; self.arms = arms;
  return self;
}
