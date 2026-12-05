// Borobudur 1973-1983: the great restoration. One geography: the temple on its hill in the Kedu plain,
// Merapi and Merbabu behind. The camera starts at the works on the south face (gallery 1).
import * as THREE from 'three';
import {scatterGround, paintTex, MAT, initMats, M, B, C, toon, painted, skyDome, cloud, rng, ground} from './kit.js';
import {makeCharacter} from './char.js';
import {makeFX} from './work.js';
import {wordTime, TOTAL, S, ramp, ease} from './timing.js';
import {ladder} from './props.js';

export const SHOT_T = [0, TOTAL];
export const SHOT_LOC = [0];
export const STORM = {key: '#fff', ki: 1, sky: '#fff', skyBot: '#fff', fog: '#fff', hemiS: '#fff', hemiG: '#fff', hi: 1, near: 1, far: 2};
export const stormK = () => 0;
export const LOC = [0];
export const LOCP = [[14, 2, 58]];
// tropical morning: deep blue sky, humid pale horizon, warm sun, green bounce from the lawns
export const LOOK = [
  {key: '#fff0d2', ki: 3.1, sky: '#3a8bd6', skyBot: '#e4ecec', fog: '#dce6e6', hemiS: '#e8f0f4', hemiG: '#6f8a4a', hi: 1.3, near: 220, far: 1300},
];

// ---------- materials ----------
// andesite: dark-grey volcanic stone laid in dry courses, weathered black, with moss and pale lichen
const stoneCourses = (g, w, h, r, {tile = 2, course = 0.25, len = 0.5} = {}) => {
  const px = w / tile, ch = course * px, bl = len * px;
  for (let row = 0, y = 0; y < h; row++, y += ch) {
    for (let x = -(row % 2) * bl / 2 - r() * bl * 0.3; x < w; x += bl * (0.7 + r() * 0.6)) {
      const L = bl * (0.7 + r() * 0.6); g.fillStyle = `rgba(${r() > 0.5 ? '40,40,38' : '235,232,220'},${0.03 + r() * 0.08})`; g.fillRect(x, y, L, ch);
      g.fillStyle = 'rgba(22,22,20,0.55)'; g.fillRect(x, y, 2.2, ch); }
    g.fillStyle = 'rgba(22,22,20,0.6)'; g.fillRect(0, y, w, 2.6);
    g.fillStyle = 'rgba(255,255,245,0.12)'; g.fillRect(0, y + 3, w, 1.5);
  }
};
const weather = (g, w, h, r, k = 1) => {
  for (let i = 0; i < 70 * k; i++) { const x = r() * w, y = r() * h, rr = 10 + r() * 70; const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, `rgba(25,27,25,${0.1 + r() * 0.18})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 30 * k; i++) { const x = r() * w, y = r() * h; g.fillStyle = `rgba(20,22,20,${0.08 + r() * 0.1})`; g.fillRect(x, y, 3 + r() * 8, 30 + r() * 120); } // rain streaks
  for (let i = 0; i < 45 * k; i++) { const x = r() * w, y = r() * h, rr = 5 + r() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, `rgba(${r() > 0.4 ? '84,110,52' : '120,128,70'},${0.25 + r() * 0.25})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } // moss
  for (let i = 0; i < 60 * k; i++) { g.fillStyle = `rgba(225,225,205,${0.15 + r() * 0.2})`; g.beginPath(); g.arc(r() * w, r() * h, 1.5 + r() * 5, 0, 7); g.fill(); } // lichen
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '20,20,20' : '240,240,230'},${0.08 + r() * 0.12})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); } // grain
};
// a relief wall: two registers of carved panels between mouldings (figures, trees, stupas, boats), plinth at the bottom
function reliefTex(seed) {
  const W = 1024, H = 1024; // = 2.8 m x 4 m
  return paintTex('#8a867c', {seed, w: W, h: H, wear: 0.6, draw: (g, w, h, r) => {
    const my = (m) => h - m / 4 * h, mx = (m) => m / 2.8 * w;
    stoneCourses(g, w, h, r, {tile: 2.8, course: 0.28, len: 0.55});
    const band = (y0, y1, c) => { g.fillStyle = c; g.fillRect(0, my(y1), w, my(y0) - my(y1)); g.fillStyle = 'rgba(15,15,15,0.55)'; g.fillRect(0, my(y0) - 3, w, 3); g.fillStyle = 'rgba(255,255,240,0.25)'; g.fillRect(0, my(y1), w, 2); };
    band(0.0, 0.45, 'rgba(70,68,62,0.5)'); band(1.95, 2.15, 'rgba(160,156,145,0.6)'); band(3.65, 3.85, 'rgba(160,156,145,0.6)');
    for (const [y0, y1] of [[0.5, 1.9], [2.2, 3.6]]) {
      g.fillStyle = 'rgba(40,38,34,0.35)'; g.fillRect(mx(0.06), my(y1), mx(2.68), my(y0) - my(y1)); // recessed panel
      g.strokeStyle = 'rgba(15,15,15,0.6)'; g.lineWidth = 4; g.strokeRect(mx(0.06), my(y1), mx(2.68), my(y0) - my(y1));
      const ground = my(y0) - 8, top = my(y1);
      const carve = (fn) => { g.save(); g.translate(5, 6); g.fillStyle = 'rgba(15,15,14,0.55)'; fn(); g.restore(); const v = 112 + r() * 18; g.fillStyle = `rgba(${v},${v - 3},${v - 10},0.95)`; fn(); };
      let x = mx(0.25);
      while (x < mx(2.6)) {
        const k = r(), hh = (ground - top) * (0.62 + r() * 0.2);
        if (k < 0.72) { // a figure: head, crown, body, sash
          carve(() => { g.beginPath(); g.arc(x, ground - hh, hh * 0.11, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - hh * 0.06, ground - hh * 1.08); g.lineTo(x, ground - hh * 1.25); g.lineTo(x + hh * 0.06, ground - hh * 1.08); g.fill();
            g.beginPath(); g.moveTo(x - hh * 0.2, ground - hh * 0.86); g.lineTo(x + hh * 0.2, ground - hh * 0.86); g.lineTo(x + hh * 0.27, ground - hh * 0.35); g.lineTo(x + hh * 0.18, ground); g.lineTo(x - hh * 0.18, ground); g.lineTo(x - hh * 0.27, ground - hh * 0.35); g.fill();
            g.fillRect(x + hh * 0.18, ground - hh * 0.8, hh * 0.22, hh * 0.07); });
          x += hh * 0.62;
        } else if (k < 0.82) { // tree
          carve(() => { g.fillRect(x - 5, ground - hh * 0.75, 10, hh * 0.75); for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(x + (j - 2) * hh * 0.09, ground - hh * (0.8 + (j % 2) * 0.12), hh * 0.12, hh * 0.09, 0, 0, 7); g.fill(); } });
          x += hh * 0.65;
        } else if (k < 0.94) { // small stupa / shrine
          carve(() => { g.fillRect(x - hh * 0.2, ground - hh * 0.3, hh * 0.4, hh * 0.3); g.beginPath(); g.ellipse(x, ground - hh * 0.3, hh * 0.18, hh * 0.3, 0, Math.PI, 0); g.fill(); g.fillRect(x - 4, ground - hh * 0.8, 8, hh * 0.25); });
          x += hh * 0.5;
        } else { // boat with sail
          carve(() => { g.beginPath(); g.moveTo(x - hh * 0.5, ground - hh * 0.3); g.lineTo(x + hh * 0.5, ground - hh * 0.3); g.lineTo(x + hh * 0.35, ground - hh * 0.08); g.lineTo(x - hh * 0.35, ground - hh * 0.08); g.fill();
            g.fillRect(x - 4, ground - hh * 1.0, 8, hh * 0.7); g.beginPath(); g.moveTo(x + 6, ground - hh * 0.95); g.lineTo(x + hh * 0.4, ground - hh * 0.4); g.lineTo(x + 6, ground - hh * 0.4); g.fill(); });
          x += hh * 1.1;
        }
      }
    }
    weather(g, w, h, r, 0.6);
  }});
}
let STONE, STONE_FLOOR, BLOCKM, EARTH, GRASS, BAMBOO;
const RELIEF = [];
function stoneMats() {
  STONE = painted('#86827a', 601, [0.5, 0.5], (g, w, h, r) => { stoneCourses(g, w, h, r); weather(g, w, h, r, 0.7); }, 0.6, {bumpScale: 1.2, w: 1024, rough: 0.93});
  STONE_FLOOR = painted('#97928a', 602, [0.5, 0.5], (g, w, h, r) => { stoneCourses(g, w, h, r, {course: 0.5, len: 0.6}); weather(g, w, h, r, 0.5); }, 0.6, {bumpScale: 1.0, w: 1024, rough: 0.93});
  BLOCKM = painted('#8e8a80', 603, [1, 1], (g, w, h, r) => { weather(g, w, h, r, 0.25); g.strokeStyle = 'rgba(20,20,18,0.75)'; g.lineWidth = 14; g.strokeRect(0, 0, w, h); }, 0.6, {bumpScale: 0.8, rough: 0.93});
  EARTH = painted('#6b4f3a', 604, [0.4, 0.4], (g, w, h, r) => { for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '40,24,14' : '170,120,80'},${0.2 + r() * 0.3})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 4, 0, 7); g.fill(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(45,30,20,0.25)'; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 50, 6 + r() * 20, r() * 3, 0, 7); g.fill(); } }, 1, {bumpScale: 1.5, rough: 0.95});
  GRASS = painted('#5a6b3e', 605, [0.08, 0.08], (g, w, h, r) => { for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, rr = 30 + r() * 120; const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, `rgba(${r() > 0.5 ? '120,160,60' : '50,90,40'},0.35)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '40,80,30' : '150,190,90'},${0.2 + r() * 0.3})`; g.fillRect(r() * w, r() * h, 1.5, 3 + r() * 3); } }, 0.2, {bumpScale: 2, w: 1024});
  BAMBOO = painted('#c9a35a', 606, [1, 3], (g, w, h) => { for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(90,60,25,0.6)'; g.fillRect(0, y, w, 5); } }, 0.6);
  for (const m of [STONE, STONE_FLOOR, BLOCKM, EARTH]) m.envMapIntensity = 0.6;
  for (const H of [4.4, 3.8, 3.4, 3.2]) { const m = toon('#fff', {map: reliefTex(610 + RELIEF.length), bumpScale: 1.6, rough: 0.93}); m.bumpMap = m.map; m.map.repeat.set(1 / 2.8, -1 / H); m.map.offset.set(0, 1 / H); m.map.needsUpdate = true; RELIEF.push(m); }
}

// ---------- the temple ----------
// a square terrace outline with three-step redented corners (shape coords: x = world x, y = -world z)
const SR = 1.4;
function cornerBR(h, s = SR) { return [[h - 3 * s, -h], [h - 3 * s, -h + s], [h - 2 * s, -h + s], [h - 2 * s, -h + 2 * s], [h - s, -h + 2 * s], [h - s, -h + 3 * s], [h, -h + 3 * s]]; }
const rot = (pts, k) => pts.map(([x, y]) => { let a = x, b = y; for (let i = 0; i < k; i++) [a, b] = [-b, a]; return [a, b]; });
function outline(h) { const q = cornerBR(h); return [...q, ...rot(q, 1), ...rot(q, 2), ...rot(q, 3)]; }
const shapeOf = (pts, holes = []) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); for (const hp of holes) s.holes.push(new THREE.Path(hp.map(([x, y]) => new THREE.Vector2(x, y)))); return s; };
function prism(shape, y0, y1, mats) {
  const g = new THREE.ExtrudeGeometry(shape, {depth: y1 - y0, bevelEnabled: false, curveSegments: 4}); g.rotateX(-Math.PI / 2);
  return M(g, mats, [0, y0, 0], [0, 0, 0], {hull: 0, lw: 1.5, thresh: 40});
}
// a box whose UVs are in metres (so tiled stone textures keep their scale on every face)
function meterBox(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
  return g;
}
// a wall of thickness t along a rectilinear path (shape coords, CCW: the wall lies on the left), one box per segment
function wallPath(pts, t, y0, H, mat, ext = true) {
  const g = new THREE.Group();
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy); if (L < 1e-4) continue;
    const ux = dx / L, uy = dy / L, nx = -uy, ny = ux; // inward (left) normal
    const e0 = ext && i > 0 ? t : 0, e1 = ext && i < pts.length - 2 ? t : 0;
    const cx = (ax + bx) / 2 + ux * (e1 - e0) / 2 + nx * t / 2, cy = (ay + by) / 2 + uy * (e1 - e0) / 2 + ny * t / 2;
    const len = L + e0 + e1, hh = H + (i % 2) * 0.004;
    const m = M(meterBox(len, hh, t), mat, [cx, y0 + hh / 2, -cy], [0, Math.atan2(dy, dx), 0], {hull: 0.02, lw: 1.2, thresh: 40});
    g.add(m);
  }
  return g;
}
// balustrade pieces between the four stair gaps; `cuts` = [x0, x1] gaps on the south edge of the BR quarter
function balustrade(h, y0, H, t, mat, cuts = [], gap = 1.9) {
  const out = [];
  for (let k = 0; k < 4; k++) {
    const stops = [gap, ...(k === 0 ? cuts.flat() : []), null];
    for (let i = 0; i < stops.length - 1; i += 2) {
      const a = stops[i], b = stops[i + 1];
      const path = b === null ? [[a, -h], ...cornerBR(h), [h, -gap]] : [[a, -h], [b, -h]];
      out.push(wallPath(rot(path, k), t, y0, H, mat));
    }
  }
  return out;
}

// stupa (bell with lattice, cushion, square harmika, spire), base at y = 0
const latticeTex = (sq) => paintTex('#8f8b81', {seed: sq ? 621 : 620, w: 512, h: 512, wear: 0.3, draw: (g, w, h, r) => {
  weather(g, w, h, r, 0.5); g.fillStyle = 'rgba(12,12,12,0.92)';
  const n = 8; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const cx = (i + 0.5 + (j % 2) * 0.5) * w / n, cy = (j + 0.5) * h / n, s = w / n * 0.28;
    g.beginPath(); if (sq) g.rect(cx - s, cy - s, 2 * s, 2 * s); else { g.moveTo(cx, cy - s * 1.3); g.lineTo(cx + s, cy); g.lineTo(cx, cy + s * 1.3); g.lineTo(cx - s, cy); } g.fill(); } }});
let STUPA_G;
function stupaParts() {
  if (STUPA_G) return STUPA_G;
  const prof = [[0, 0], [1.55, 0], [1.6, 0.22], [1.52, 0.7], [1.36, 1.3], [1.12, 1.85], [0.78, 2.3], [0.4, 2.56], [0, 2.64]].map(([x, y]) => new THREE.Vector2(x, y));
  const bell = new THREE.LatheGeometry(prof, 28);
  const lat = [latticeTex(false), latticeTex(true)]; for (const t of lat) t.repeat.set(10, 3);
  STUPA_G = {bell, bellM: lat.map((t) => toon('#fff', {map: t, bump: t, bumpScale: 1.0, rough: 0.93})), cush: C(1.78, 1.85, 0.55, 8), top: C(0.12, 0.28, 1.0, 8)};
  return STUPA_G;
}
function stupa(sq = false, scale = 1) {
  const P = stupaParts(), g = new THREE.Group();
  g.add(M(P.cush, STONE, [0, 0.27, 0], [0, Math.PI / 8, 0], {hull: 0.03, lw: 1.2, thresh: 30}));
  g.add(M(P.bell, P.bellM[sq ? 1 : 0], [0, 0.55, 0], [0, 0, 0], {hull: 0.03, edges: false}));
  g.add(M(B(0.8, 0.55, 0.8), STONE, [0, 3.42, 0], [0, 0, 0], {hull: 0.02, lw: 1.0}));
  g.add(M(P.top, STONE, [0, 4.2, 0], [0, 0, 0], {hull: 0.02, edges: false}));
  g.scale.setScalar(scale);
  return g;
}

// niches with seated Buddhas on top of the balustrades (instanced), small finials between them
function nicheTex() {
  return paintTex('#8f8b81', {seed: 630, w: 512, h: 512, wear: 0.4, draw: (g, w, h, r) => {
    weather(g, w, h, r, 0.4); g.fillStyle = 'rgba(14,14,13,0.95)';
    g.beginPath(); g.moveTo(w * 0.2, h); g.lineTo(w * 0.2, h * 0.42); g.quadraticCurveTo(w * 0.5, h * 0.05, w * 0.8, h * 0.42); g.lineTo(w * 0.8, h); g.fill();
    g.fillStyle = '#9a968c'; // Buddha in meditation
    g.beginPath(); g.ellipse(w * 0.5, h * 0.93, w * 0.24, h * 0.07, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(w * 0.36, h * 0.9); g.quadraticCurveTo(w * 0.5, h * 0.48, w * 0.64, h * 0.9); g.fill();
    g.beginPath(); g.arc(w * 0.5, h * 0.48, w * 0.075, 0, 7); g.fill(); g.beginPath(); g.arc(w * 0.5, h * 0.4, w * 0.04, 0, 7); g.fill();
    g.strokeStyle = 'rgba(20,20,18,0.7)'; g.lineWidth = 10; g.strokeRect(0, 0, w, h); }});
}
function niches(root, rings, skip = () => false) {
  const tex = nicheTex(), body = new THREE.BoxGeometry(1.4, 1.6, 1.1), plain = toon('#fff', {map: STONE.map, bump: STONE.map, bumpScale: 1.0, rough: 0.93});
  const front = toon('#fff', {map: tex, bump: tex, bumpScale: 1.0, rough: 0.93});
  const mats = [plain, plain, plain, plain, front, plain];
  const roofG = new THREE.ConeGeometry(0.62, 1.1, 8); const finG = new THREE.ConeGeometry(0.24, 0.85, 8);
  const pts = [], fins = [];
  for (const {h, y, t} of rings) for (let k = 0; k < 4; k++) {
    const L = h - 3 * SR - 1.4; let i = 0;
    for (let x = -L; x <= L + 0.01; x += (2 * L) / Math.round(2 * L / 6.6), i++) {
      if (Math.abs(x) < 2.6) continue;
      if (skip(k, x, h)) continue;
      const [px, py] = rot([[x, -h + t / 2]], k)[0]; pts.push({x: px, z: -py, y, a: -k * Math.PI / 2});
      const [fx, fy] = rot([[x + 3.3, -h + t / 2]], k)[0]; if (x + 3.3 < L && !skip(k, x + 3.3, h)) fins.push({x: fx, z: -fy, y, a: 0});
    }
  }
  const im = new THREE.InstancedMesh(body, mats, pts.length), roof = new THREE.InstancedMesh(roofG, plain, pts.length), fin = new THREE.InstancedMesh(finG, plain, fins.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  pts.forEach((o, i) => { q.setFromEuler(e.set(0, -o.a, 0)); im.setMatrixAt(i, m4.compose(p.set(o.x, o.y + 0.8, o.z), q, one)); roof.setMatrixAt(i, m4.compose(p.set(o.x, o.y + 2.15, o.z), q, one)); });
  fins.forEach((o, i) => { fin.setMatrixAt(i, m4.compose(p.set(o.x, o.y + 0.42, o.z), q.identity(), one)); });
  for (const m of [im, roof, fin]) { m.castShadow = m.receiveShadow = true; root.add(m); }
  return pts;
}

function buildTemple(root, {cuts, pit}) {
  const T = new THREE.Group(); root.add(T);
  // square levels: hidden foot + four galleries + the square plataran under the round terraces
  const tiers = [{h: 59, y0: 0, y1: 4.2}, {h: 51, y0: 4.2, y1: 8.6}, {h: 46.5, y0: 8.6, y1: 12.4}, {h: 42.5, y0: 12.4, y1: 15.8}, {h: 38.5, y0: 15.8, y1: 19.0}, {h: 34, y0: 19.0, y1: 20.6}];
  tiers.forEach((tr, i) => {
    const holes = i === 0 && pit ? [[[pit[0], -pit[3]], [pit[1], -pit[3]], [pit[1], -pit[2]], [pit[0], -pit[2]]]] : [];
    const side = i >= 1 && i <= 4 ? RELIEF[i - 1] : STONE;
    T.add(prism(shapeOf(outline(tr.h), holes), tr.y0, tr.y1, [STONE_FLOOR, side]));
    // moulding at the foot of every wall
    if (i <= 4) T.add(prism(shapeOf(outline(tr.h + 0.35), [outline(tr.h - 0.2).reverse()]), tr.y0, tr.y0 + 0.4, [STONE_FLOOR, STONE]));
  });
  // balustrades on the edge of each gallery
  const rings = [];
  for (let i = 0; i < 5; i++) {
    const tr = tiers[i], H = i === 0 ? 2.5 : 2.2, t = 0.9;
    for (const m of balustrade(tr.h, tr.y1, H, t, STONE, i === 0 ? cuts : [])) T.add(m);
    rings.push({h: tr.h, y: tr.y1 + H, t});
  }
  const nichePts = niches(T, rings.slice(0, 4), (k, x, h) => k === 0 && h === 59 && cuts.some(([a, b]) => x > a - 1.2 && x < b + 1.2));
  // stairs on the four axes with gateways at every landing
  const stepsG = new THREE.BoxGeometry(1, 1, 1), sp = [];
  for (let i = 0; i < tiers.length; i++) {
    const tr = tiers[i], Hh = tr.y1 - tr.y0, n = Math.round(Hh / 0.3), run = i ? Math.min(tiers[i - 1].h - tr.h - 1.2, Hh * 0.95) : Hh * 1.1;
    for (let k = 0; k < 4; k++) for (let j = 0; j < n; j++) {
      const d = run * (1 - j / n), top = tr.y0 + (j + 1) * Hh / n; const [x, y] = rot([[0, -(tr.h + d / 2)]], k)[0];
      sp.push({x, z: -y, y: (tr.y0 + top) / 2, sy: top - tr.y0, w: 3.4, d, a: k * Math.PI / 2});
    }
    for (let k = 0; k < 4; k++) { // gateway at the top of the flight
      if (i === 5) continue;
      const g = new THREE.Group(); g.rotation.y = k * Math.PI / 2; T.add(g);
      const z = tr.h - 0.6, y = tr.y1;
      for (const s of [-1, 1]) g.add(M(B(0.8, 2.6, 1.0), STONE, [s * 2.1, y + 1.3, z], [0, 0, 0], {hull: 0.02, lw: 1.1}));
      g.add(M(B(5.0, 0.9, 1.1), STONE, [0, y + 3.0, z], [0, 0, 0], {hull: 0.02, lw: 1.1}));
      g.add(M(new THREE.ConeGeometry(1.6, 1.8, 4), STONE, [0, y + 4.3, z], [0, Math.PI / 4, 0], {hull: 0.02, lw: 1.1}));
    }
  }
  { const im = new THREE.InstancedMesh(stepsG, STONE_FLOOR, sp.length); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    sp.forEach((o, i) => { q.setFromEuler(e.set(0, o.a, 0)); im.setMatrixAt(i, m4.compose(p.set(o.x, o.y, o.z), q, s.set(o.w, o.sy, o.d))); }); im.castShadow = im.receiveShadow = true; T.add(im); }
  // three round terraces with 32 + 24 + 16 latticed stupas, the great stupa on top
  const rounds = [{r: 29.5, y0: 20.6, y1: 22.0, n: 32, rr: 27.2, sq: false}, {r: 23.5, y0: 22.0, y1: 23.4, n: 24, rr: 21.3, sq: false}, {r: 17.5, y0: 23.4, y1: 24.8, n: 16, rr: 15.3, sq: true}];
  for (const R of rounds) {
    T.add(M(C(R.r, R.r + 0.3, R.y1 - R.y0, 64), [STONE, STONE_FLOOR, STONE_FLOOR], [0, (R.y0 + R.y1) / 2, 0], [0, 0, 0], {hull: 0.04, lw: 1.3, thresh: 50}));
    for (let i = 0; i < R.n; i++) { const a = (i + 0.5) / R.n * Math.PI * 2; const s = stupa(R.sq, 0.95); s.position.set(Math.sin(a) * R.rr, R.y1, Math.cos(a) * R.rr); T.add(s); }
  }
  { const big = stupa(false, 3.0); big.children[1].material = toon('#fff', {map: STONE.map, bump: STONE.map, bumpScale: 1.0, rough: 0.93}); big.position.set(0, 24.8, 0); T.add(big); }
  return {T, tiers, nichePts};
}

function palm(r) {
  const g = new THREE.Group(); const H = 9 + r() * 7, lean = (r() - 0.5) * 0.6; let p = new THREE.Vector3();
  const trunk = painted('#8a7a60', 900, [1, 4], (gg, w, h) => { for (let y = 0; y < h; y += 18) { gg.fillStyle = 'rgba(60,45,30,0.4)'; gg.fillRect(0, y, w, 5); } }, 1);
  for (let i = 0; i < 8; i++) { const seg = M(C(0.2, 0.25, H / 8 + 0.05, 8), trunk, [0, 0, 0], [0, 0, 0], false); const q = new THREE.Vector3(lean * i * 0.12, H / 8, 0); seg.position.copy(p).addScaledVector(q, 0.5); seg.rotation.z = -lean * 0.4; g.add(seg); p.add(q); }
  const leaf = toon('#4f8a33', {side: THREE.DoubleSide});
  for (let k = 0; k < 13; k++) { const a = k / 13 * 6.28 + r() * 0.3; const L = 3.2 + r() * 1.4;
    const sh = new THREE.Shape(); sh.moveTo(0, -0.05); sh.quadraticCurveTo(L * 0.5, 0.6, L, -0.9); sh.quadraticCurveTo(L * 0.5, 0.2, 0, 0.05);
    const f = new THREE.Mesh(new THREE.ShapeGeometry(sh), leaf); f.position.copy(p); f.rotation.set(0, a, -0.2 - r() * 0.4); f.castShadow = true; g.add(f); }
  return g;
}
function bigTree(r) { // broad tropical canopy (banyan-like)
  const g = new THREE.Group(); const H = 6 + r() * 5;
  g.add(M(C(0.5, 0.8, H, 8), toon('#6b5a46'), [0, H / 2, 0], [0, 0, 0], {hull: 0.03, edges: false}));
  const cols = ['#3f7a2e', '#4c8a34', '#356b28', '#5a9a3c'];
  for (let i = 0; i < 7; i++) { const s = 3 + r() * 2.5; const m = M(new THREE.IcosahedronGeometry(s, 1), toon(cols[i % 4], {rough: 0.9}), [(r() - 0.5) * 7, H + r() * 3, (r() - 0.5) * 7], [0, 0, 0], {hull: 0.06, edges: false}); m.scale.y = 0.7; g.add(m); }
  return g;
}

export function buildWorld() {
  initMats(); stoneMats();
  const scene = new THREE.Scene();
  const root = new THREE.Group(); scene.add(root);
  const sky = skyDome(); scene.add(sky);
  scene.fog = new THREE.Fog('#dce6e6', 220, 1300);
  const hemi = new THREE.HemisphereLight('#e8f0f4', '#6f8a4a', 1.3); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0d2', 3.1);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 3; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05;
  Object.assign(key.shadow.camera, {left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 400});
  scene.add(key); scene.add(key.target);
  const anim = [], A = {}, chars = [];
  const fx = makeFX(root); const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const person = (o, p, parent = root) => { const c = makeCharacter(o); c.root.position.set(...p); parent.add(c.root); chars.push(c); return c; };
  const shuttle = (c, a, b, speed, off, {pause = 0.6} = {}) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), leg = L / speed + pause, P = 2 * leg;
    return (t) => { const u = (((t + off * P) % P) + P) % P, back = u >= leg, v = back ? u - leg : u, k = Math.min(1, v / (L / speed));
      const f = back ? 1 - k : k, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f;
      c.root.position.x = x; c.root.position.z = z; c.state.walking = k < 1 ? 1 : 0;
      const dir = back ? -1 : 1; c.state.target = V3(x + (b[0] - a[0]) * dir, c.root.position.y, z + (b[1] - a[1]) * dir);
      return {x, z, back, k}; };
  };
  const W1 = {jacket: '#c96b3c', jacket2: '#a5552e'}, W2 = {jacket: '#4f6f8a', jacket2: '#3b5569'}, W3 = {jacket: '#e8e2d4', jacket2: '#cfc6b4'}, W4 = {jacket: '#7a6a52', jacket2: '#5f523f'}, W5 = {jacket: '#2f8a8a', jacket2: '#246e6e'};
  const CAP = {hat: 'caping', hatColor: '#dcbb7c', hair: '#2a1a14', tie: '#3a2c2e'}, PECI = {hat: 'peci', hatColor: '#1f1d1e', hair: '#2a1a14', tie: '#3a2c2e'};

  // ---------- land: lawns of the Kedu plain, palms and big trees, Merapi and Merbabu ----------
  root.add(ground(3000, 3000, GRASS, 0));
  { const gv = painted('#a89c86', 607, [0.25, 0.25], (g, w, h, r) => { for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '70,64,56' : '220,212,196'},${0.3 + r() * 0.3})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 3, 0, 7); g.fill(); } }, 0.5, {bumpScale: 3});
    const ap = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(outline(68), [outline(58.9).reverse()])), gv); ap.rotation.x = -Math.PI / 2; ap.position.y = 0.06; ap.receiveShadow = true; ap.material.polygonOffset = true; ap.material.polygonOffsetFactor = -4; ap.material.polygonOffsetUnits = -4; root.add(ap); }
  { const mt = toon('#5d7f7a', {rough: 1}); const smoke = toon('#f1f1ec');
    for (const [x, z, r, h] of [[-330, -720, 330, 300], [-760, -560, 300, 250], [420, -820, 260, 120], [700, -600, 240, 90]]) {
      const m = M(new THREE.ConeGeometry(r, h, 48, 1, true), mt, [x, h / 2 - 2, z], [0, 0, 0], {hull: 0, edges: false}); m.castShadow = false; root.add(m); }
    for (let i = 0; i < 6; i++) { const s = M(new THREE.IcosahedronGeometry(14 + i * 3, 1), smoke, [-330 + i * 16, 300 + i * 12, -720 + i * 4], [0, 0, 0], {hull: 0, edges: false}); s.scale.y = 0.6; s.castShadow = false; root.add(s); } }
  { const rc = rng(77); for (let i = 0; i < 10; i++) { const c = cloud(rc, '#fbf8f0'); c.position.set(-300 + i * 70 + rc() * 30, 90 + rc() * 40, -380 - rc() * 120); c.scale.setScalar(3.4); root.add(c); } }
  { const r = rng(32); for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 85 + r() * 110; const x = Math.sin(a) * d, z = Math.cos(a) * d; if (z > 60 && Math.abs(x) < 70) continue; const p = r() > 0.35 ? palm(r) : bigTree(r); p.position.set(x, 0, z); root.add(p); } }
  { const r = rng(35); for (const [x, z] of [[-62, 96], [-70, 84], [-52, 108], [-80, 104], [-88, 76], [52, 104], [64, 96], [76, 88], [-40, 128], [-58, 132]]) { const p = r() > 0.4 ? palm(r) : bigTree(r); p.position.set(x + r() * 3, 0, z + r() * 3); root.add(p); } }
  scatterGround(root, [-90, 90, 60, 115], {seed: 701, pebbles: 2200, rocks: 50, tufts: 900, palette: ['#77746c', '#8a867c', '#5f5c56', '#9c978c'], grass: ['#5c8a34', '#6f9a3c', '#4d7a2c', '#86a84a'], keep: (x, z) => z > 61});
  scatterGround(root, [-90, 90, -115, 60], {seed: 702, pebbles: 1200, rocks: 30, tufts: 900, palette: ['#77746c', '#8a867c'], grass: ['#5c8a34', '#6f9a3c', '#4d7a2c', '#86a84a'], keep: (x, z) => Math.abs(x) > 61 || Math.abs(z) > 61});

  // ---------- the temple, with the dismantling works on the south face of gallery 1 ----------
  const GAP = [8, 20], PIT = [9.5, 19, 52.4, 56.8];
  const tmp = buildTemple(root, {cuts: [GAP], pit: PIT});
  // the earth of the hill under the stones, seen where the floor slabs were lifted
  root.add(M(B(PIT[1] - PIT[0], 3.0, PIT[3] - PIT[2]), EARTH, [(PIT[0] + PIT[1]) / 2, 1.5, (PIT[2] + PIT[3]) / 2], [0, 0, 0], {hull: 0, edges: false}));
  { const r = rng(61); const lumps = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), EARTH, 40); const m4 = new THREE.Matrix4();
    for (let i = 0; i < 40; i++) { const s = 0.15 + r() * 0.3; m4.compose(V3(PIT[0] + 0.5 + r() * (PIT[1] - PIT[0] - 1), 3.0, PIT[2] + 0.4 + r() * (PIT[3] - PIT[2] - 0.8)), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, 0)), V3(s, s * 0.6, s)); lumps.setMatrixAt(i, m4); }
    lumps.castShadow = lumps.receiveShadow = true; root.add(lumps); }
  // the half-dismantled balustrade: dry-laid blocks, no mortar, taken down course by course from the right
  const BL = 0.6, BH = 0.31, BD = 0.88, ZW = 59 - 0.45, YB = 4.2;
  const course = (c) => Math.max(2, Math.min(8, Math.round(8 - Math.max(0, c - 2) * 1.0)));
  const blocks = []; for (let c = 0; c < 20; c++) for (let k = 0; k < course(c); k++) blocks.push([GAP[0] + (c + 0.5) * BL + (k % 2 ? 0.0 : 0.0), YB + (k + 0.5) * BH, ZW]);
  const LEV = {c: 7}; LEV.k = course(LEV.c) - 1; // the block being levered out
  const levIdx = blocks.findIndex(([x, y]) => Math.abs(x - (GAP[0] + (LEV.c + 0.5) * BL)) < 1e-3 && Math.abs(y - (YB + (LEV.k + 0.5) * BH)) < 1e-3);
  const levBlock = blocks.splice(levIdx, 1)[0];
  { const geo = new THREE.BoxGeometry(BL - 0.025, BH - 0.02, BD); const im = new THREE.InstancedMesh(geo, BLOCKM, blocks.length); const m4 = new THREE.Matrix4(), r = rng(62);
    blocks.forEach(([x, y, z], i) => { m4.makeTranslation(x + (r() - 0.5) * 0.02, y, z + (r() - 0.5) * 0.04); im.setMatrixAt(i, m4); }); im.castShadow = im.receiveShadow = true; root.add(im); }
  const lev = M(B(BL - 0.025, BH - 0.02, BD), BLOCKM, levBlock, [0, 0, 0], {hull: 0.01, lw: 1.0}); root.add(lev);
  // floor slabs and wall blocks already taken down, stacked on the gallery floor and on pallets below
  { const st = []; const r = rng(63);
    for (let i = 0; i < 18; i++) st.push([20.8 + (i % 3) * 0.64, YB + 0.16 + Math.floor(i / 6) * 0.32, 54.0 + (Math.floor(i / 3) % 2) * 0.95]);
    for (let i = 0; i < 24; i++) st.push([3.0 + (i % 4) * 0.64, 0.16 + 0.14 + Math.floor(i / 8) * 0.32, 61.6 + (Math.floor(i / 4) % 2) * 0.95]);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(BL - 0.03, BH - 0.02, BD - 0.04), BLOCKM, st.length); const m4 = new THREE.Matrix4();
    st.forEach(([x, y, z], i) => { m4.makeRotationY((r() - 0.5) * 0.06).setPosition(x, y, z); im.setMatrixAt(i, m4); }); im.castShadow = im.receiveShadow = true; root.add(im);
    root.add(M(B(2.8, 0.14, 2.2), MAT.timber, [4.0, 0.07, 62.1], [0, 0, 0], {hull: 0.01, lw: 1})); }
  // rows of numbered stones waiting on the lawn
  { const r = rng(64); const st = []; for (let row = 0; row < 7; row++) for (let i = 0; i < 26; i++) st.push([26 + i * 0.85, 0.16, 70 + row * 1.6 + (r() - 0.5) * 0.1]);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(BL - 0.03, BH - 0.02, BD - 0.04), BLOCKM, st.length); const m4 = new THREE.Matrix4();
    st.forEach(([x, y, z], i) => { m4.makeRotationY((r() - 0.5) * 0.12).setPosition(x, y, z); im.setMatrixAt(i, m4); }); im.castShadow = im.receiveShadow = true; root.add(im); }

  // the crowbar man levers the top block loose; dust and chips at every heave
  const levY0 = levBlock[1], levZ0 = levBlock[2];
  const crow = person({...PECI, ...W1, seed: 801, action: 'lever', prop: 'crowbar'}, [GAP[0] + (LEV.c + 0.5) * BL - 0.75, YB, 57.55]);
  const levPos = V3(); crow.state.target = levPos;
  anim.push((t) => { const k = ease(ramp(t, S[1].start - 0.6, S[2].start + 0.6)); const heave = Math.max(0, Math.sin((t * 1.6 + crow.ph) )) * 0.02 * (k > 0 && k < 1 ? 1 : 0);
    lev.position.set(levBlock[0], levY0 + 0.02 * k + heave, levZ0 - 0.55 * k); lev.rotation.y = 0.12 * k; levPos.copy(lev.position); });
  fx.strike(crow, {rate: 1.6 / (Math.PI * 2), at: 0.25, hand: 1, target: levPos, gy: YB, n: 5, colors: ['#8e8a80', '#6d6a62', '#a39f95'], reach: 0.9});
  // a partner steadies the block from the other side
  person({...CAP, ...W2, seed: 802, action: 'push'}, [GAP[0] + (LEV.c + 0.5) * BL + 1.35, YB, 56.9]).state.target = levPos;
  // the tripod hoist lowers a block to the lawn; one man pays out the rope
  const AP = V3(24.4, 9.6, 61.0);
  { const legs = [[22.2, 0, 63.4], [26.6, 0, 63.4], [24.4, 0, 59.6]];
    for (const f of legs) { const a = V3(...f), d = AP.clone().sub(a), L = d.length(); const m = M(C(0.11, 0.13, L, 8), BAMBOO, [0, 0, 0], [0, 0, 0], {hull: 0.02, edges: false});
      m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); root.add(m); }
    root.add(M(new THREE.TorusGeometry(0.22, 0.06, 6, 14), MAT.iron, [AP.x, AP.y - 0.3, AP.z], [0, Math.PI / 2, 0], false)); }
  const hb = M(B(BL - 0.025, BH - 0.02, BD), BLOCKM, [0, 0, 0], [0, 0, 0], {hull: 0.01, lw: 1.0}); root.add(hb);
  const sling = M(C(0.025, 0.025, 1, 6), toon('#b89a6a'), [0, 0, 0], [0, 0, 0], false); root.add(sling);
  const hy = (t) => 0.15 + 5.15 * (1 - ease(ramp(t, S[2].start - 1.5, S[2].start + 3.8)));
  anim.push((t) => { const y = hy(t), sw = Math.sin(t * 1.3) * 0.04 * (y > 0.16 ? 1 : 0); hb.position.set(AP.x + sw, y, AP.z); hb.rotation.y = Math.sin(t * 0.9) * 0.08 * (y > 0.16 ? 1 : 0);
    const top = y + 0.15, L = AP.y - 0.3 - top; sling.scale.set(1, L, 1); sling.position.set(AP.x + sw * 0.5, top + L / 2, AP.z); });
  const puller = person({...CAP, ...W3, seed: 803, action: 'haul'}, [27.0, 0, 65.6]);
  puller.state.target = AP; fx.rope(puller, AP.clone().add(V3(0, -0.3, 0)), {hand: 1});
  const guideH = person({...PECI, ...W4, seed: 804, action: 'guide'}, [22.8, 0, 62.4]); guideH.state.target = hb.position;
  // the foreman writes each stone's code
  person({hat: 'helmet', hatColor: '#f2f2ea', jacket: '#e9e4d8', jacket2: '#c9c2b2', seed: 805, glasses: true, action: 'write', prop: 'clipboard', tie: '#2f4f7a'}, [6.4, 0, 63.6]).state.target = V3(4, 0.5, 62);
  // two men carry a stone on a bamboo pole to the rows on the lawn
  { const a = person({...CAP, ...W5, seed: 806, action: 'shoulder'}, [0, 0, 65.0]), b = person({...PECI, ...W1, seed: 807, action: 'shoulder'}, [0, 0, 65.0]);
    const fa = shuttle(a, [32.4, 66.5], [44.4, 66.5], 0.9, 0.3, {pause: 1.2}), fb = shuttle(b, [30.0, 66.5], [42.0, 66.5], 0.9, 0.3, {pause: 1.2});
    const pole = M(C(0.06, 0.06, 1, 8), BAMBOO, [0, 0, 0], [0, 0, Math.PI / 2], false); root.add(pole);
    const pb = M(B(BL - 0.03, BH - 0.02, BD - 0.04), BLOCKM, [0, 0, 0], [0, 0, 0], {hull: 0.01, lw: 1.0}); root.add(pb);
    const ropeM = M(C(0.02, 0.02, 0.5, 6), toon('#b89a6a'), [0, 0, 0], [0, 0, 0], false); root.add(ropeM);
    anim.push((t) => { const A1 = fa(t), B1 = fb(t); const y = 1.62 + Math.abs(Math.sin(t * 6.5 + a.ph)) * 0.03 * a.state.walking;
      pole.position.set((A1.x + B1.x) / 2, y, 66.5); pole.scale.set(1, Math.abs(A1.x - B1.x) + 0.6, 1);
      pb.position.set((A1.x + B1.x) / 2, y - 0.95, 66.5); ropeM.position.set((A1.x + B1.x) / 2, y - 0.55, 66.5); }); }
  // a ladder up to the gallery, and a worker on the gallery floor lifting slabs out of the pit
  { const l = ladder(5.4, 3); l.position.set(6.8, 0, 59.6); l.rotation.x = -0.25; root.add(l); }
  person({...CAP, ...W2, seed: 808, action: 'scoop', prop: 'shovel'}, [13.8, 3.0, 55.2]).state.target = V3(17.5, 3.4, 54.6);
  person({...PECI, ...W3, seed: 809, action: 'headLoad', prop: 'basket'}, [18.2, 3.0, 55.4]);
  { const bk = M(C(0.32, 0.25, 0.32, 12), MAT.burlap, [17.4, 3.16, 54.4], [0, 0, 0], {hull: 0.01, edges: false}); root.add(bk); }
  return {scene, root, sky, key, hemi, anim, chars, A, post: [fx.update]};
}

// ---------- camera plan ----------
const V = (a) => new THREE.Vector3(...a);
export const ZOOM = {NEAR: 0.09, D0: 0.85, R: 12, P: 10, MOVE: 1.2};
export function diveAt() { return null; }
export function shotPlan() {
  const T = SHOT_T, st = (i) => S[i].start;
  const mv = (a, b) => Math.min(2.4, Math.max(1.2, 0.9 + V(a).distanceTo(V(b)) / 28));
  const chain = (keys, holds) => { for (const [dep, p, l, r = 0, fixed] of holds) { const pv = keys[keys.length - 1], from = pv.t + (pv.h || 0);
    const t = from + (fixed ?? mv(pv.p, p)); keys.push({t, h: Math.max(0, dep - t), p, l, r}); } return keys; };
  const shots = [
    {loc: 0, keys: chain([{t: T[0], h: 1.3, p: [-52, 27, 140], l: [0, 13, 0], r: 0.01}], [   // the temple on its hill, Merapi behind
      [st(1) - 0.4, [13.8, 6.9, 64.6], [14.0, 4.6, 57.8], 0, 4.6],                              // the works: block by block
      [st(2) - 0.4, [13.2, 6.3, 62.6], [12.4, 5.0, 57.9]],                                      // the crowbar: the top stone comes loose
      [wordTime(2, 'di atas') - 0.7, [24.4, 3.2, 71.0], [24.4, 2.8, 61.2]],                    // dry-laid stones, no mortar
      [99, [11.0, 9.8, 61.8], [14.2, 3.2, 54.6]],                                              // under the stones: the hill
    ])},
  ];
  return shots.map((s) => {
    const pc = new THREE.CatmullRomCurve3(s.keys.map((k) => V(k.p)), false, 'centripetal');
    const lc = new THREE.CatmullRomCurve3(s.keys.map((k) => V(k.l)), false, 'centripetal');
    return {...s, v0: 0, v1: 0, pc, lc, R: s.keys.map((k) => k.r || 0), T: s.keys.map((k) => k.t), H: s.keys.map((k) => k.h || 0)};
  });
}
export function pathU(s, t) {
  const n = s.T.length;
  for (let i = 0; i < n - 1; i++) {
    const a = s.T[i] + s.H[i], b = s.T[i + 1];
    if (t < a) return i / (n - 1);
    if (t <= b) { const x = (t - a) / (b - a), x2 = x * x, x3 = x2 * x; return (i + (-2 * x3 + 3 * x2)) / (n - 1); }
  }
  return 1;
}
export function shotAt() { return 0; }
export {ease};
