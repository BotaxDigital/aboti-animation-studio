// Paris, Champ de Mars, 1887: the site of the tower. One geography: the Seine to the north (-z), the Haussmann city on
// both sides, four foundation pits at the corners of the future tower.
import * as THREE from 'three';
import {paintTex, MAT, initMats, M, B, C, toon, painted, skyDome, rng, heightTex, waterSurface, scatterGround, lampPost} from './kit.js';
import {makeCharacter} from './char.js';
import {makeFX} from './work.js';
import {TOTAL, S, ramp, ease} from './timing.js';
import {buildScenes} from './scenes.js';
import {buildScenes2} from './scenes2.js';

export const SHOT_T = [0, TOTAL];
export const LOC = [0];
export const LOOK = [
  {key: '#fff0d6', ki: 4.4, sky: '#5b94d2', skyBot: '#e4ecf2', fog: '#d9e5ee', hemiS: '#eef2f6', hemiG: '#9a9478', hi: 1.15, near: 260, far: 1500},
];
export const STORM = LOOK[0];
export const PITS = [{x: -30, z: 30, w: 20, d: 14, h: 3.6}, {x: 30, z: 30, w: 20, d: 14, h: 3.6}];

// ---------- materials ----------
export const mats = {};
const initWorldMats = () => {
  mats.CLAY = painted('#7b6650', 301, [0.2, 0.2], (g, w, h, r) => { // wet clay with gravel, root stains and pebbles
    for (let y = 0; y < h; y += 40 + r() * 50) { g.fillStyle = `rgba(${r() > 0.5 ? '70,56,42' : '150,130,104'},${0.05 + r() * 0.09})`; g.fillRect(0, y, w, 10 + r() * 30); }
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '56,46,36' : '176,160,134'},${0.3 + r() * 0.35})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 4.2, 0, 7); g.fill(); }
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h, rr = 10 + r() * 50, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(40,32,24,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  }, 1.2, {bumpScale: 7, w: 1024, rough: 1});
  mats.GROUND = painted('#7a766b', 302, [0.14, 0.14], (g, w, h, r) => { // trodden gravel: three scales of grit, wet patches, wheel ruts, horse dung and straw
    for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, rr = 40 + r() * 160, gr = g.createRadialGradient(x, y, 0, x, y, rr); const c = r() > 0.5 ? '70,60,48' : '150,138,114'; gr.addColorStop(0, `rgba(${c},${0.12 + r() * 0.2})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '52,44,34' : '236,226,204'},${0.3 + r() * 0.4})`; g.beginPath(); g.arc(r() * w, r() * h, 0.8 + r() * 3.4, 0, 7); g.fill(); }
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? '60,48,36' : '190,170,130'},0.5)`; g.lineWidth = 1.5; const x = r() * w, y = r() * h, a = r() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (10 + r() * 24), y + Math.sin(a) * (10 + r() * 24)); g.stroke(); }
    for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(52,42,32,${0.12 + r() * 0.12})`; g.beginPath(); g.ellipse(r() * w, r() * h, 30 + r() * 140, 6 + r() * 14, r() * 3, 0, 7); g.fill(); }
  }, 1, {bumpScale: 7, w: 2048, rough: 1});
  { const cm = mats.CLAY; mats.CLAY = new THREE.MeshPhysicalMaterial({map: cm.map, bumpMap: cm.bumpMap, bumpScale: 9, roughness: 0.7, clearcoat: 0.1, clearcoatRoughness: 0.6, envMapIntensity: 0.45}); }
  mats.GRASS = painted('#6b8a4a', 303, [0.12, 0.12], (g, w, h, r) => {
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '40,70,24' : '170,200,100'},${0.2 + r() * 0.3})`; g.fillRect(r() * w, r() * h, 1.4, 4 + r() * 8); }
    for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, rr = 14 + r() * 60, gr = g.createRadialGradient(x, y, 0, x, y, rr); const c = r() > 0.5 ? '120,150,60' : '70,110,50'; gr.addColorStop(0, `rgba(${c},0.3)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  }, 1, {bumpScale: 3, w: 1024, rough: 1});
  mats.QUAY = painted('#c9bda4', 304, [0.25, 0.25], (g, w, h, r) => {
    for (let y = 0; y < h; y += 56) { g.fillStyle = 'rgba(40,34,26,0.5)'; g.fillRect(0, y, w, 3); for (let x = ((y / 56) % 2) * 70; x < w; x += 140) g.fillRect(x, y, 3, 56); }
  }, 1.2, {bumpScale: 4, w: 1024});
  mats.PLANK = painted('#a08a68', 305, [1, 1], (g, w, h, r) => { for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(40,24,14,0.55)'; g.fillRect(x, 0, 3, h); for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(60,36,20,${0.08 + r() * 0.1})`; g.fillRect(x + 5 + r() * 50, r() * h, 1.5, 30 + r() * 120); } } }, 1, {bumpScale: 3, w: 512});
  mats.TIMBER = painted('#7e644a', 306, [1, 1], (g, w, h, r) => { for (let y = 0; y < h; y += 8) { g.fillStyle = `rgba(50,28,14,${0.06 + r() * 0.12})`; g.fillRect(0, y, w, 2); } for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(40,22,12,0.5)'; g.beginPath(); g.ellipse(r() * w, r() * h, 8 + r() * 10, 3 + r() * 4, 0, 0, 7); g.fill(); } }, 1, {bumpScale: 3});
  mats.FACADE = (seed, tone) => painted(tone, seed, [1, 1], (g, w, h, r) => { // Haussmann limestone: ashlar joints, tall windows with shutters and balcony rails
    for (let y = 0; y < h; y += 34) { g.fillStyle = 'rgba(80,66,48,0.22)'; g.fillRect(0, y, w, 2); }
    const cols = 6, floors = 7; const cw = w / cols, fh = h / floors;
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
      const x = c * cw + cw * 0.22, y = f * fh + fh * 0.16, ww = cw * 0.56, hh = fh * (f === 0 ? 0.7 : 0.66);
      if (f === 0 && c % 2 === 0) { g.fillStyle = 'rgba(40,34,30,0.7)'; g.fillRect(x, y, ww, hh); g.beginPath(); g.arc(x + ww / 2, y, ww / 2, Math.PI, 0); g.fill(); continue; }
      g.fillStyle = '#2f3a46'; g.fillRect(x, y, ww, hh); g.fillStyle = 'rgba(200,225,245,0.35)'; g.fillRect(x + 3, y + 3, ww * 0.45, hh * 0.5);
      g.fillStyle = '#e3d8c0'; g.fillRect(x - 4, y - 5, ww + 8, 6); g.fillRect(x - 4, y + hh, ww + 8, 5);
      g.fillStyle = '#3c4a55'; g.fillRect(x + ww / 2 - 1.5, y, 3, hh);
      if (f === 1 || f === 4) { g.strokeStyle = '#1f2326'; g.lineWidth = 2.5; g.strokeRect(x - 8, y + hh * 0.62, ww + 16, hh * 0.38); for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(x - 8 + k * (ww + 16) / 6, y + hh * 0.62); g.lineTo(x - 8 + k * (ww + 16) / 6, y + hh); g.stroke(); } }
    }
  }, 1, {bumpScale: 3, w: 1024});
  mats.ZINC = painted('#58626d', 307, [2, 1], (g, w, h, r) => { for (let x = 0; x < w; x += 22) { g.fillStyle = 'rgba(20,24,30,0.4)'; g.fillRect(x, 0, 2.4, h); } for (let y = 0; y < h; y += 90) { g.fillStyle = 'rgba(190,205,220,0.14)'; g.fillRect(0, y, w, 4); } }, 1, {bumpScale: 3, rough: 0.55, metal: 0.25});
  mats.LEAF = [0, 1, 2].map((i) => toon(['#5f8a37', '#719b3f', '#4e7a30'][i], {rough: 0.9}));
  mats.BARK = painted('#7a6a58', 308, [1, 2], (g, w, h, r) => { for (let x = 0; x < w; x += 12) { g.fillStyle = `rgba(${r() > 0.5 ? '50,40,30' : '190,176,150'},0.35)`; g.fillRect(x, 0, 4 + r() * 4, h); } }, 1, {bumpScale: 4});
  mats.IRON2 = painted('#5a5660', 309, [1, 1], (g, w, h, r) => { for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${150 + r() * 40},${70 + r() * 20},34,${0.12 + r() * 0.2})`; g.beginPath(); g.ellipse(r() * w, r() * h, 5 + r() * 24, 4 + r() * 14, r() * 3, 0, 7); g.fill(); } }, 0.7, {bumpScale: 2, rough: 0.55, metal: 0.55});
  mats.CANVAS = painted('#d8cfb8', 310, [2, 2], (g, w, h, r) => { for (let y = 0; y < h; y += 5) { g.fillStyle = 'rgba(90,80,60,0.12)'; g.fillRect(0, y, w, 1.5); } }, 0.5, {bumpScale: 2});
  mats.BRASS = toon('#c8a24a', {rough: 0.28, metal: 0.85});
};

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function plane(tx, ty, tz, w, h, rx, ry, mat, shadow = true) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(tx, ty, tz); m.rotation.set(rx, ry, 0); m.receiveShadow = shadow; return m; }

const leafGeo = new THREE.IcosahedronGeometry(1, 0);
const leafMat = new THREE.MeshStandardMaterial({roughness: 0.85, flatShading: true});
function tree(r, big = 1) { // plane tree: mottled trunk, forked limbs, a crown of hundreds of leaf clusters in varied greens
  const g = new THREE.Group(); const h = (5 + r() * 2.5) * big;
  g.add(M(C(0.2 * big, 0.34 * big, h, 8), mats.BARK, [0, h / 2, 0], [0, 0, 0], {hull: 0.02, edges: false}));
  const limbs = [];
  for (let k = 0; k < 4; k++) { const a = r() * 6.28, tilt = 0.55 + r() * 0.3; const L = (2.6 + r() * 1.2) * big; g.add(M(C(0.05 * big, 0.13 * big, L, 6), mats.BARK, [Math.cos(a) * Math.sin(tilt) * L / 2, h - 0.2 * big + Math.cos(tilt) * L / 2, Math.sin(a) * Math.sin(tilt) * L / 2], [Math.sin(a) * tilt, 0, -Math.cos(a) * tilt], {hull: 0.012, edges: false}));
    limbs.push([Math.cos(a) * Math.sin(tilt) * L, h - 0.2 * big + Math.cos(tilt) * L, Math.sin(a) * Math.sin(tilt) * L]); }
  const n = 150, im = new THREE.InstancedMesh(leafGeo, leafMat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  const greens = ['#4f7a2c', '#5f8c33', '#6e9a3a', '#4a7430', '#7da340', '#58862f'];
  for (let i = 0; i < n; i++) { const L = limbs[i % limbs.length]; const s = (0.45 + r() * 0.55) * big; p.set(L[0] + (r() - 0.5) * 3.2 * big, L[1] + (r() - 0.3) * 2.4 * big, L[2] + (r() - 0.5) * 3.2 * big); e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e); sc.set(s * 1.2, s, s * 1.2);
    im.setMatrixAt(i, m4.compose(p, q, sc)); const gc = greens[Math.floor(r() * greens.length)]; col.set(gc).multiplyScalar(0.7 + (p.y - h) * 0.06 + r() * 0.3); im.setColorAt(i, col); }
  im.castShadow = true; im.receiveShadow = true; g.add(im);
  return g;
}

function mansard(w, h, d, seed, tone) { // one Parisian block: limestone body, zinc mansard roof with dormers, chimneys
  const g = new THREE.Group(); const fm = mats.FACADE(seed, tone); fm.map.repeat.set(w / 20, 1);
  g.add(M(B(w, h, d), fm, [0, h / 2, 0], [0, 0, 0], {hull: 0.05, edges: false}));
  const roof = new THREE.CylinderGeometry(0.62, 0.78, 4.2, 4); roof.rotateY(Math.PI / 4); const rf = M(roof, mats.ZINC, [0, h + 2.1, 0], [0, 0, 0], {hull: 0.04, edges: false}); rf.scale.set(w * 1.42, 1, d * 1.42); g.add(rf);
  const r = rng(seed); for (let i = 0; i < Math.floor(w / 6); i++) { const x = -w / 2 + 3 + i * 6; g.add(M(B(1.3, 1.5, 1.2), toon('#cfc4aa'), [x, h + 1.5, d / 2 * 0.74], [0, 0, 0], {hull: 0.02, edges: false})); g.add(M(B(1.5, 0.3, 1.4), mats.ZINC, [x, h + 2.35, d / 2 * 0.74], [0, 0, 0], {hull: 0.02, edges: false})); }
  for (let i = 0; i < 3; i++) g.add(M(B(1.2, 3, 1.2), mats.BRICK || MAT.brick, [-w / 2 + 2 + r() * (w - 4), h + 4.4, (r() - 0.5) * d * 0.4], [0, 0, 0], {hull: 0.03, edges: false}));
  return g;
}

export function buildWorld() {
  initMats(); initWorldMats();
  const scene = new THREE.Scene();
  const root = new THREE.Group(); scene.add(root);
  const sky = skyDome(); scene.add(sky);
  scene.fog = new THREE.Fog('#d9e5ee', 260, 1500);
  const hemi = new THREE.HemisphereLight('#eef2f6', '#8f9a6c', 1.15); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff0d6', 4.4);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 1.4; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.05;
  Object.assign(key.shadow.camera, {left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 420});
  scene.add(key); scene.add(key.target);
  const anim = [], A = {}, chars = [];
  const fx = makeFX(root);
  const person = (o, p, parent = root) => { const c = makeCharacter(o); c.root.position.set(...p); parent.add(c.root); chars.push(c); return c; };

  // ---------- ground with the foundation pits cut out ----------
  { const sh = new THREE.Shape(); const E = 700; sh.moveTo(-E, -E); sh.lineTo(E, -E); sh.lineTo(E, E); sh.lineTo(-E, E); sh.lineTo(-E, -E);
    for (const p of PITS) { const h = new THREE.Path(); const x0 = p.x - p.w / 2, x1 = p.x + p.w / 2, y0 = -(p.z + p.d / 2), y1 = -(p.z - p.d / 2); h.moveTo(x0, y0); h.lineTo(x0, y1); h.lineTo(x1, y1); h.lineTo(x1, y0); h.lineTo(x0, y0); sh.holes.push(h); }
    const gm = new THREE.Mesh(new THREE.ShapeGeometry(sh), mats.GROUND); gm.rotation.x = -Math.PI / 2; gm.receiveShadow = true; root.add(gm);
    // lawn strips beyond the works
    for (const [x0, x1, z0, z1] of [[-420, -80, -60, 400], [80, 420, -60, 400], [-80, 80, 90, 400]]) { const lg = plane((x0 + x1) / 2, 0.03, (z0 + z1) / 2, x1 - x0, z1 - z0, -Math.PI / 2, 0, mats.GRASS); lg.material.polygonOffset = true; lg.material.polygonOffsetFactor = -2; root.add(lg); } }
  scatterGround(root, [-100, 100, -60, 110], {seed: 811, pebbles: 2600, rocks: 50, tufts: 900, palette: ['#8a8070', '#6e6558', '#a79c88', '#5e564a'], grass: ['#7a9a46', '#8cab52', '#668a3c'],
    keep: (x, z) => !PITS.some((p) => Math.abs(x - p.x) < p.w / 2 + 1 && Math.abs(z - p.z) < p.d / 2 + 1) && z > -62});
  // the pits: sloped clay walls, shoring, and a floor
  for (const p of PITS) {
    const ins = 0.55, wA = new THREE.Group(); wA.position.set(p.x, 0, p.z); root.add(wA);
    wA.add(plane(0, -p.h + 0.02, 0, p.w - ins * 2, p.d - ins * 2, -Math.PI / 2, 0, mats.CLAY));
    const hx = p.w / 2, hz = p.d / 2, bx = hx - ins, bz = hz - ins, y0 = -p.h;
    const wall = (a, b, c, d, len) => { // winding chosen so the face looks into the pit
      const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], cr = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const n = cr(sub(b, a), sub(c, a)), tc = [-a[0], y0 / 2 - a[1], -a[2]]; if (n[0] * tc[0] + n[1] * tc[1] + n[2] * tc[2] < 0) { [a, b, c, d] = [b, a, d, c]; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, len, 0, len, p.h, 0, 0, len, p.h, 0, p.h], 2)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mats.CLAY); m.receiveShadow = true; m.castShadow = true; wA.add(m); };
    // each wall: top edge on the lip, bottom edge inset; both windings (visible from inside only matter, material is double sided)
    wall([-hx, 0, -hz], [hx, 0, -hz], [bx, y0, -bz], [-bx, y0, -bz], p.w);
    wall([hx, 0, hz], [-hx, 0, hz], [-bx, y0, bz], [bx, y0, bz], p.w);
    wall([-hx, 0, hz], [-hx, 0, -hz], [-bx, y0, -bz], [-bx, y0, bz], p.d);
    wall([hx, 0, -hz], [hx, 0, hz], [bx, y0, bz], [bx, y0, -bz], p.d);
  }
  // ---------- the Seine to the north, quays, the far bank ----------
  { const wt = waterSurface(900, 60, {color: '#59808a', seg: 90}); wt.position.set(0, -2.2, -108); root.add(wt); anim.push((t) => wt.userData.update(t, 0.28));
    for (const [z, dz] of [[-76.4, 1], [-139.6, -1]]) { root.add(M(B(900, 6, 1.2), mats.QUAY, [0, -0.4, z], [0, 0, 0], {hull: 0.02, edges: false})); root.add(M(B(900, 0.3, 1.9), mats.QUAY, [0, 2.65, z - dz * 0.2], [0, 0, 0], {hull: 0.02, edges: false})); }
    const gm2 = new THREE.Mesh(new THREE.PlaneGeometry(900, 80), mats.GROUND); gm2.rotation.x = -Math.PI / 2; gm2.position.set(0, 2.5, -190); gm2.receiveShadow = true; root.add(gm2);
    const gm3 = new THREE.Mesh(new THREE.PlaneGeometry(900, 24), mats.GROUND); gm3.rotation.x = -Math.PI / 2; gm3.position.set(0, 2.6, -151.4); gm3.receiveShadow = true; root.add(gm3);
    root.add(M(B(900, 3.4, 1.2), mats.QUAY, [0, 0.85, -150.3], [0, 0, 0], {hull: 0.02, edges: false}));
    // stone bank on this side: the ground rises to the quay edge
    const gm4 = new THREE.Mesh(new THREE.PlaneGeometry(900, 14), mats.GROUND); gm4.rotation.x = -Math.PI / 2; gm4.position.set(0, 0.02, -69); gm4.receiveShadow = true; root.add(gm4);
    root.add(M(B(900, 2.2, 1.0), mats.QUAY, [0, 1.1 - 0.05, -76.4], [0, 0, 0], {hull: 0.02, edges: false}));
  }
  // Paris: blocks on both sides, repeated with variation
  { const r = rng(55); const tones = ['#d8ccb2', '#cfc3a8', '#e0d6bd', '#c8bba0'];
    for (let i = 0; i < 26; i++) { const w = 30 + r() * 26, h = 20 + r() * 6; const x = -420 + i * 34 + r() * 8; const b = mansard(w, h, 24, 90 + i, tones[i % 4]); b.position.set(x, 0, 200 + r() * 6); b.rotation.y = Math.PI; root.add(b); }
    for (let i = 0; i < 26; i++) { const w = 30 + r() * 26, h = 20 + r() * 6; const x = -420 + i * 34 + r() * 8; const b = mansard(w, h, 24, 140 + i, tones[(i + 1) % 4]); b.position.set(x, 2.5, -218 + r() * 6); root.add(b); }
    for (let i = 0; i < 10; i++) { const w = 26 + r() * 20, h = 20 + r() * 4; const b = mansard(w, h, 22, 200 + i, tones[i % 4]); b.position.set(-330, 0, 40 + i * 24); b.rotation.y = Math.PI / 2; root.add(b); const c = mansard(w, h, 22, 230 + i, tones[(i + 2) % 4]); c.position.set(330, 0, 40 + i * 24); c.rotation.y = -Math.PI / 2; root.add(c); } }
  // trees along the river and the avenues, lamp posts
  { const r = rng(21); for (let i = 0; i < 30; i++) { const t = tree(r, 1 + r() * 0.3); t.position.set(-210 + i * 14 + r() * 3, 0, -66 + r() * 2); root.add(t); }
    for (let i = 0; i < 16; i++) { const t = tree(r, 1 + r() * 0.4); t.position.set(-140 + i * 18 + r() * 4, 0, 78 + r() * 5); root.add(t); }
    for (let i = 0; i < 14; i++) { const t = tree(r, 1.1); t.position.set(i % 2 ? 120 + r() * 8 : -120 - r() * 8, 0, -50 + Math.floor(i / 2) * 22); root.add(t); }
    for (let i = 0; i < 12; i++) { const l = lampPost(); l.position.set(-120 + i * 22, 0, -72.5); root.add(l); } }
  // site: hoarding fence on the south side with posters, timber stacks, sand heaps, barrels, crates
  { const r = rng(7); const post = (x, z) => root.add(M(B(0.18, 2.6, 0.18), mats.TIMBER, [x, 1.3, z], [0, 0, 0], {hull: 0.012, edges: false}));
    for (let x = -100; x <= 100; x += 2.4) { post(x, 66); const b = M(B(2.4, 2.4, 0.06), mats.PLANK, [x + 1.2, 1.3, 66], [0, 0, 0], {hull: 0.01, edges: false}); root.add(b); } }
  initTimber(root);
  const SC = buildScenes({root, anim, person, fx, V3, mats, PITS, tree});
  buildScenes2({root, anim, person, fx, V3, mats, PITS});
  for (let i = 0; i < anim.length; i++) { const f0 = anim[i]; anim[i] = (...a) => { try { f0(...a); } catch (e) { console.error('ANIMERR', i, e.message); } }; }
  const post = [fx.update];
  return {scene, root, sky, key, hemi, anim, chars, A, post, mood: () => ({storm: 0, dawn: 0}), sunDir: () => [-58, 92, 52], DAWN: LOOK[0], SC};
}

function initTimber(root) {
  const r = rng(12);
  const stack = (x, z, ry, len = 5, n = 6, m = 5) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) g.add(M(B(len, 0.16, 0.34), (i + j) % 2 ? mats.PLANK : mats.TIMBER, [0, 0.35 + i * 0.17, (j - m / 2) * 0.36 + (r() - 0.5) * 0.03], [0, (r() - 0.5) * 0.015, 0], {hull: 0.008, edges: false}));
    for (const sx of [-1.8, 1.8]) g.add(M(B(0.2, 0.2, m * 0.38), mats.TIMBER, [sx, 0.1, 0], [0, 0, 0], {hull: 0.01, edges: false})); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); };
  stack(-60, 56, 0.1); stack(-52, 58, -0.05, 5, 5, 4); stack(62, 56, 0.05, 6, 6, 5); stack(-8, 58, 0.0, 4, 4, 3);
}

// ---------- camera plan ----------
const V = (a) => new THREE.Vector3(...a);
export function diveAt() { return null; }
export function shotPlan(A, SC) {
  const T = SHOT_T;
  // camera moves between holds: quick when the next hold is in the same place, a little longer for a real change of place
  const mv = (a, b) => { const d = V(a).distanceTo(V(b)); return Math.min(1.3, Math.max(0.55, 0.35 + d / 32)); };
  const chain = (keys, holds) => { for (const [dep, p, l, r = 0, fixed] of holds) { const pv = keys[keys.length - 1], from = pv.t + (pv.h || 0);
    const t = from + (fixed ?? mv(pv.p, p)); keys.push({t, h: Math.max(0, dep - t), p, l, r}); } return keys; };
  const holds = SC.holds(S, chain);
  const shots = [{loc: 0, keys: holds}];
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

