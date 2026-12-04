// House-style 3D kit: toon materials, painted-wear textures, ink outlines, building helpers.
import * as THREE from 'three';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';

export const INK = '#351f22';

// Deterministic RNG (all parallel render workers must build the same world).
export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// ---------- materials ----------
export const GRAD = (() => {
  const d = new Uint8Array([125, 200, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

export function paintTex(color, {seed = 1, w = 512, h = 512, wear = 1, rep = [1, 1], draw} = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  if (draw) draw(g, w, h, rng(seed + 7));
  const r = rng(seed);
  // fine paint grain + soft tonal mottling (reads as real material, still flat-painted)
  for (let i = 0; i < 18; i++) {
    const gr = g.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, w * (0.15 + r() * 0.3));
    const dk = r() > 0.5; gr.addColorStop(0, dk ? 'rgba(40,25,20,0.06)' : 'rgba(255,250,235,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 1600 * wear; i++) { g.fillStyle = r() > 0.5 ? 'rgba(30,20,15,0.07)' : 'rgba(255,255,240,0.06)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  for (let i = 0; i < 9 * wear; i++) { // stains
    g.fillStyle = `rgba(70,40,30,${0.04 + r() * 0.07})`;
    g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * w * 0.15, 5 + r() * h * 0.12, r() * 3, 0, 7); g.fill();
  }
  for (let i = 0; i < 14 * wear; i++) { // chips
    g.fillStyle = `rgba(255,246,228,${0.1 + r() * 0.14})`;
    const x = r() * w, y = r() * h, s = 2 + r() * 6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + r() * s); g.lineTo(x + r() * s, y + s); g.fill();
  }
  g.strokeStyle = 'rgba(53,31,34,0.2)'; g.lineWidth = 1.2;
  for (let i = 0; i < 8 * wear; i++) { // scratches
    const x = r() * w, y = r() * h;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 34, y + (r() - 0.5) * 12); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 8;
  return t;
}

// World material: physically based (smooth light falloff, sky reflections, real gloss/roughness).
// Name kept as toon() so every builder switches at once; characters use their own flat materials.
export function toon(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: opts.map ? 0xffffff : color, map: opts.map || null,
    transparent: !!opts.transparent, opacity: opts.opacity ?? 1, side: opts.side ?? THREE.FrontSide,
    bumpMap: opts.bump || null, bumpScale: opts.bumpScale ?? 1,
    roughness: opts.rough ?? 0.82, metalness: opts.metal ?? 0,
  });
}
// Surface relief: the painted canvas itself is the bump map (grooves, gaps, grain and chips are darker = recessed),
// unless a separate height texture is given (bricks: mortar is light in colour but recessed).
export const painted = (color, seed, rep = [1, 1], draw, wear = 1, {bump, bumpScale = 3, w = 512, rough, metal} = {}) => {
  const map = paintTex(color, {seed, rep, draw, wear, w, h: w});
  return toon(color, {map, bump: bump || map, bumpScale, rough, metal});
};
export function heightTex(draw, {seed = 1, w = 512, h = 512, rep = [1, 1]} = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); draw(g, w, h, rng(seed));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  return t;
}
const brickHeight = (g, w, h, r) => { // mortar lines recessed, brick faces slightly uneven
  const bh = 22, bw = 52; g.fillStyle = '#555';
  for (let row = 0, y = 0; y < h; row++, y += bh) {
    g.fillRect(0, y, w, 3);
    for (let x = (row % 2) * -bw / 2; x < w; x += bw) { g.fillRect(x, y, 3, bh); g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(x + 4, y + 4, bw - 8, bh - 8); g.fillStyle = '#555'; }
  }
};
export const drawBurlap = (g, w, h, r) => { // woven jute
  for (let y = 0; y < h; y += 4) { g.fillStyle = `rgba(80,60,35,${0.1 + r() * 0.12})`; g.fillRect(0, y, w, 1.5); }
  for (let x = 0; x < w; x += 4) { g.fillStyle = `rgba(80,60,35,${0.08 + r() * 0.1})`; g.fillRect(x, 0, 1.5, h); }
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? '230,210,170' : '90,70,40'},0.35)`; g.lineWidth = 1; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 18, y + (r() - 0.5) * 18); g.stroke(); } // loose fibres
};

// common texture painters
export const drawSiding = (g, w, h, r) => {
  for (let y = 0; y < h; y += 26) {
    // each board a slightly different tone, with butt joints
    let x = -r() * 200;
    while (x < w) { const L = 140 + r() * 220; g.fillStyle = `rgba(${r() > 0.5 ? '255,250,235' : '40,25,20'},${0.03 + r() * 0.06})`; g.fillRect(x, y, L, 26); g.fillStyle = 'rgba(53,31,34,0.18)'; g.fillRect(x + L - 1, y, 2, 26); x += L; }
    g.fillStyle = 'rgba(53,31,34,0.28)'; g.fillRect(0, y, w, 3);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y + 3, w, 3);
    g.fillStyle = 'rgba(40,25,20,0.10)'; g.fillRect(0, y + 18, w, 8); // shadow under the lap
  }
  for (let i = 0; i < 6; i++) { const x = r() * w; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(60,45,35,0)'); gr.addColorStop(1, 'rgba(60,45,35,0.12)'); g.fillStyle = gr; g.fillRect(x, h * 0.3, 6 + r() * 14, h); } // drip streaks
};
export const drawShingles = (g, w, h, r) => {
  for (let row = 0, y = 0; y < h; row++, y += 22) {
    for (let x = (row % 2) * -16; x < w; x += 32) {
      g.fillStyle = `rgba(${r() > 0.5 ? '255,240,230' : '20,10,12'},${0.04 + r() * 0.1})`; g.fillRect(x + 1, y, 30, 21);
      g.fillStyle = 'rgba(20,12,14,0.35)'; g.fillRect(x, y, 2, 22);
    }
    g.fillStyle = 'rgba(20,12,14,0.45)'; g.fillRect(0, y + 19, w, 3);
  }
};
export const drawRoad = (g, w, h, r) => {
  for (let i = 0; i < 260; i++) { // large tonal patches
    g.fillStyle = `rgba(${r() > 0.5 ? '60,42,28' : '170,140,105'},${0.05 + r() * 0.08})`;
    g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 90, 6 + r() * 50, r() * 3, 0, 7); g.fill();
  }
  for (let i = 0; i < 2500; i++) { // pebbles and grit
    const x = r() * w, y = r() * h, s = 1 + r() * 3.5;
    g.fillStyle = `rgba(${r() > 0.4 ? '70,55,45' : '215,200,175'},${0.35 + r() * 0.4})`;
    g.beginPath(); g.ellipse(x, y, s, s * 0.7, r() * 3, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(55,38,26,0.25)'; g.lineWidth = 1.5;
  for (let i = 0; i < 40; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); } // cracks
};
export const drawBrick = (g, w, h, r) => {
  const bh = 22, bw = 52;
  for (let row = 0, y = 0; y < h; row++, y += bh) {
    for (let x = (row % 2) * -bw / 2; x < w; x += bw) {
      g.fillStyle = `rgba(${120 + r() * 40},${40 + r() * 20},${30 + r() * 15},${0.25 + r() * 0.3})`;
      g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
    g.fillStyle = 'rgba(230,210,190,0.55)'; g.fillRect(0, y, w, 2);
  }
  for (let row = 0, y = 0; y < h; row++, y += bh)
    for (let x = (row % 2) * -bw / 2; x < w; x += bw) { g.fillStyle = 'rgba(230,210,190,0.55)'; g.fillRect(x, y, 2, bh); }
};
export const drawPlanks = (g, w, h, r) => {
  for (let x = 0; x < w; x += 32) {
    g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 240 : 0},200,${0.05 + r() * 0.06})`; g.fillRect(x, 0, 32, h);
    g.fillStyle = 'rgba(53,31,34,0.35)'; g.fillRect(x, 0, 3, h);
    g.fillStyle = 'rgba(53,31,34,0.25)'; g.fillRect(x + 10, h * r(), 2, 2); // nail
  }
};
export const drawWood = (g, w, h, r) => {
  g.strokeStyle = 'rgba(53,31,34,0.18)'; g.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 6, w * 0.6, y - 6, w, y + r() * 4); g.stroke(); }
};

// text painted on a surface (signs, crates, banners)
export function textTex(lines, {w = 1024, h = 256, bg = '#e9dcc0', fg = INK, font = 'Georgia, serif', weight = 'bold', size = 150, seed = 3, border = true, wear = 1} = {}) {
  return paintTex(bg, {seed, w, h, wear, draw: (g) => {
    if (border) { g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(18, 18, w - 36, h - 36); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const L = Array.isArray(lines) ? lines : [lines];
    L.forEach((ln, i) => {
      const s = (typeof size === 'number' ? size : size[i]);
      g.font = `${weight} ${s}px ${font}`;
      const tw = g.measureText(ln).width; const maxw = w - 90;
      if (tw > maxw) g.font = `${weight} ${Math.floor(s * maxw / tw)}px ${font}`;
      g.fillText(ln, w / 2, h * (i + 0.5) / L.length + 6);
    });
  }});
}

// ---------- ink outline ----------
const hullMats = new Map();
function hullMat(th) {
  if (!hullMats.has(th)) {
    const m = new THREE.MeshBasicMaterial({color: INK, side: THREE.BackSide});
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${(th * 0.5).toFixed(4)};`); };
    m.customProgramCacheKey = () => 'hull' + th;
    hullMats.set(th, m);
  }
  return hullMats.get(th);
}
export const lineMats = [];
export const WORLD_INK = 0.55; // world outlines thinner than the characters'
function lineMat(wpx) {
  const m = new LineMaterial({color: INK, linewidth: wpx, worldUnits: false});
  m.fog = true; // fade far ink with fog
  lineMats.push(m);
  return m;
}
const LM = {};
const getLM = (w) => (LM[w] ||= lineMat(w));

export function ink(mesh, {hull = 0.03, edges = true, thresh = 32, lw = 3.2} = {}) {
  if (hull) {
    const h = new THREE.Mesh(mesh.geometry, hullMat(hull));
    h.raycast = () => {};
    mesh.add(h);
  }
  if (edges) {
    const eg = new THREE.EdgesGeometry(mesh.geometry, thresh);
    const lg = new LineSegmentsGeometry().setPositions(eg.attributes.position.array);
    const l = new LineSegments2(lg, getLM(lw));
    mesh.add(l);
  }
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

// mesh helper: M(geometry, material, [x,y,z], [rx,ry,rz], inkOpts|false)
export function M(geo, mat, p = [0, 0, 0], r = [0, 0, 0], o = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p); m.rotation.set(...r);
  if (o !== false) ink(m, o); else { m.castShadow = true; m.receiveShadow = true; }
  return m;
}
export const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const C = (rt, rb, h, n = 16) => new THREE.CylinderGeometry(rt, rb, h, n);

// ---------- shared materials ----------
export const MAT = {};
export function initMats() {
  MAT.wood = painted('#9c7452', 11, [1, 1], drawWood, 1, {w: 1024});
  MAT.woodDark = painted('#7a5236', 12, [1, 1], drawWood);
  MAT.timber = painted('#a88358', 13, [1, 1], drawWood, 1, {w: 1024});
  MAT.iron = painted('#4d4a52', 14, [1, 1], (g, w, h, r) => { // cast iron: rust blooms and pitting
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${130 + r() * 40},${60 + r() * 20},30,${0.1 + r() * 0.2})`; g.beginPath(); g.ellipse(r() * w, r() * h, 4 + r() * 30, 3 + r() * 18, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(20,18,22,0.35)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, 0.6, {bumpScale: 2, rough: 0.5, metal: 0.45});
  MAT.brick = painted('#a4553f', 15, [0.5, 0.5], drawBrick, 1, {bump: heightTex(brickHeight, {seed: 15, rep: [0.5, 0.5]}), bumpScale: 4});
  MAT.stone = painted('#cdbfa6', 16, [0.4, 0.4], drawBrick, 1.4, {bump: heightTex(brickHeight, {seed: 16, rep: [0.4, 0.4]}), bumpScale: 4});
  { const mt = paintTex('#9a7f5e', {seed: 17, w: 2048, h: 2048, rep: [0.22, 0.22], draw: (g, w, h, r) => { drawRoad(g, w, h, r); drawRoad(g, w, h, r); }, wear: 1.5}); MAT.mud = toon('#fff', {map: mt, bump: mt, bumpScale: 4}); }
  MAT.sand = painted('#e2c48c', 18, [0.15, 0.15], (g, w, h, r) => {
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(150,110,60,${0.15 + r() * 0.2})`; g.fillRect(r() * w, r() * h, 2, 2); }
  }, 0.6, {bumpScale: 1.5});
  MAT.burlap = painted('#c4a97c', 23, [2, 2], drawBurlap, 0.5, {bumpScale: 3});
  MAT.roof = painted('#5e4f50', 19, [0.6, 0.6], drawShingles, 1, {bumpScale: 4});
  MAT.cream = painted('#efe3c8', 20, [0.5, 0.5]);
  MAT.interior = new THREE.MeshBasicMaterial({map: paintTex('#5b3b30', {seed: 21, draw: (g, w, h) => {
    const gr = g.createRadialGradient(w * 0.6, h * 0.4, 5, w * 0.6, h * 0.4, w * 0.6);
    gr.addColorStop(0, 'rgba(255,200,120,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(40,24,20,0.5)'; g.fillRect(w * 0.1, h * 0.55, w * 0.35, h * 0.45);
  }})});
  MAT.glass = toon('#6f8a8c', {rough: 0.06, metal: 0.1});
  MAT.trim = painted('#f1e6cf', 22);
}

// ---------- building helpers ----------
function archPts(cx, y0, w, h, pointed) { // top of an opening, left->right
  const pts = [];
  const r = w / 2;
  if (pointed) {
    for (let i = 0; i <= 10; i++) { const a = Math.PI - (i / 10) * Math.PI; pts.push([cx + Math.cos(a) * r, y0 + Math.sin(a) * r * (h / r) * (1 - Math.abs(Math.cos(a)) * 0.15)]); }
  } else {
    for (let i = 0; i <= 12; i++) { const a = Math.PI - (i / 12) * Math.PI; pts.push([cx + Math.cos(a) * r, y0 + Math.sin(a) * r]); }
  }
  return pts;
}

/**
 * Extruded facade wall with window holes, a door notch, sills, frames, cornice and an interior backdrop.
 * Origin: bottom centre of the front face; wall extends back to z = -depth.
 */
export function facade({w, h, gable = 0, depth = 0.3, mat, windows = [], door = null, cornice = true, trimMat, frameMat, seed = 1, body = 0}) {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  if (door) {
    s.lineTo(door.x - door.w / 2, 0);
    s.lineTo(door.x - door.w / 2, door.h - (door.arch ? door.w / 2 : 0));
    if (door.arch) archPts(door.x, door.h - door.w / 2, door.w, door.w / 2, door.pointed).forEach(([x, y]) => s.lineTo(x, y));
    else s.lineTo(door.x + door.w / 2, door.h);
    s.lineTo(door.x + door.w / 2, 0);
  }
  s.lineTo(w / 2, 0); s.lineTo(w / 2, h);
  if (gable) s.lineTo(0, h + gable);
  s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
  for (const wi of windows) {
    const p = new THREE.Path();
    if (wi.round) { p.absarc(wi.x, wi.y + wi.h / 2, wi.w / 2, 0, Math.PI * 2, true); }
    else {
      p.moveTo(wi.x - wi.w / 2, wi.y);
      const top = wi.arch ? wi.y + wi.h - wi.w / 2 : wi.y + wi.h;
      p.lineTo(wi.x - wi.w / 2, top);
      if (wi.arch) archPts(wi.x, top, wi.w, wi.w / 2, wi.pointed).forEach(([x, y]) => p.lineTo(x, y));
      else p.lineTo(wi.x + wi.w / 2, top);
      p.lineTo(wi.x + wi.w / 2, wi.y);
      p.lineTo(wi.x - wi.w / 2, wi.y);
    }
    s.holes.push(p);
  }
  const geo = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: false, curveSegments: 16});
  g.add(M(geo, mat, [0, 0, -depth], [0, 0, 0], {hull: 0, thresh: 40}));
  const tm = trimMat || MAT.trim, fm = frameMat || MAT.trim;
  // interior backdrop behind openings (warm dark, never black)
  const ib = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h + gable), MAT.interior);
  ib.position.set(0, (h + gable) / 2, -depth - 0.7); g.add(ib);
  for (const wi of windows) {
    if (!wi.noSill) g.add(M(B(wi.w + 0.24, 0.08, depth * 0.5 + 0.14), tm, [wi.x, wi.y - 0.04, 0.07 - depth * 0.25]));
    // mullions (window frame cross) set back in the reveal
    const zf = -depth * 0.6;
    if (!wi.round) {
      g.add(M(B(0.05, wi.h * 0.92, 0.05), fm, [wi.x, wi.y + wi.h * 0.46, zf], [0, 0, 0], {hull: 0, lw: 1.6}));
      g.add(M(B(wi.w, 0.05, 0.05), fm, [wi.x, wi.y + wi.h * (wi.arch ? 0.42 : 0.5), zf], [0, 0, 0], {hull: 0, lw: 1.6}));
      if (!wi.arch && !wi.noLintel) g.add(M(B(wi.w + 0.2, 0.1, 0.08), tm, [wi.x, wi.y + wi.h + 0.06, 0.04]));
    } else {
      g.add(M(B(wi.w * 0.95, 0.05, 0.05), fm, [wi.x, wi.y + wi.h / 2, zf], [0, 0, 0], {hull: 0, lw: 1.6}));
      g.add(M(B(0.05, wi.w * 0.95, 0.05), fm, [wi.x, wi.y + wi.h / 2, zf], [0, 0, 0], {hull: 0, lw: 1.6}));
    }
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(wi.w, wi.h), new THREE.MeshStandardMaterial({color: '#a9c2bd', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.45}));
    gl.position.set(wi.x, wi.y + wi.h / 2, zf - 0.04); g.add(gl);
  }
  if (door) { // recessed door with panels
    const dm = door.mat || MAT.woodDark;
    const dh = door.h - (door.arch ? door.w / 2 * 0.2 : 0.02);
    if (door.open) { // two leaves swung inward
      for (const sd of [-1, 1]) { const hg = new THREE.Group(); hg.position.set(door.x + sd * door.w / 2, 0, -depth - 0.05); hg.rotation.y = -sd * 1.3; g.add(hg);
        hg.add(M(B(door.w / 2 - 0.02, dh * 0.85, 0.07), dm, [-sd * door.w / 4, dh * 0.85 / 2, 0])); }
    } else {
    g.add(M(B(door.w - 0.02, dh, 0.08), dm, [door.x, dh / 2, -depth - 0.05]));
    for (const yy of [0.28, 0.68]) g.add(M(B(door.w * 0.32, dh * 0.28, 0.04), dm, [door.x - door.w * 0.2, dh * yy, -depth + 0.01], [0, 0, 0], {hull: 0, lw: 1.5}));
    for (const yy of [0.28, 0.68]) g.add(M(B(door.w * 0.32, dh * 0.28, 0.04), dm, [door.x + door.w * 0.2, dh * yy, -depth + 0.01], [0, 0, 0], {hull: 0, lw: 1.5}));
    g.add(M(new THREE.SphereGeometry(0.045, 8, 6), MAT.iron, [door.x + door.w * 0.36, dh * 0.5, -depth + 0.02], [0, 0, 0], {hull: 0, edges: false}));
    }
    g.add(M(B(door.w + 0.3, 0.12, 0.5), tm, [door.x, -0.0 + 0.06, 0.15])); // step
  }
  if (cornice) {
    g.add(M(B(w + 0.4, 0.22, depth + 0.35), tm, [0, h + 0.05, 0.15 - depth / 2]));
    g.add(M(B(w + 0.2, 0.1, depth + 0.2), tm, [0, h - 0.15, 0.08 - depth / 2]));
  }
  if (body) { // side and back walls so the building has depth (not cardboard)
    g.add(M(B(depth, h, body), mat, [-w / 2 + depth / 2, h / 2, -body / 2 - depth]));
    g.add(M(B(depth, h, body), mat, [w / 2 - depth / 2, h / 2, -body / 2 - depth]));
    g.add(M(B(w, h, depth), mat, [0, h / 2, -body - depth / 2]));
    if (gable) { // gable roof
      const L = Math.hypot(w / 2, gable) + 0.35;
      const ang = Math.atan2(gable, w / 2);
      for (const sgn of [-1, 1]) {
        g.add(M(B(L, 0.16, body + depth + 0.6), MAT.roof, [sgn * (w / 4), h + gable / 2 + 0.08, -body / 2 - depth / 2 + 0.1], [0, 0, -sgn * ang]));
      }
    } else {
      g.add(M(B(w, 0.15, body + depth), MAT.roof, [0, h - 0.05, -body / 2 - depth / 2]));
    }
  }
  return g;
}

// Wooden Galveston house (two storeys, gabled, siding)
export function house({w = 3.4, h = 5.2, gable = 1.6, color = '#c9b48a', seed = 1, body = 4, chimney = true} = {}) {
  const mat = painted(color, seed, [0.5, 0.5], drawSiding);
  const ww = 0.72, wh = 1.25;
  const g = facade({w, h, gable, mat, body, seed, cornice: false,
    windows: [{x: -w * 0.25, y: 1.0, w: ww, h: wh}, {x: -w * 0.25, y: 3.3, w: ww, h: wh}, {x: w * 0.25, y: 3.3, w: ww, h: wh}, {x: 0, y: h + 0.2, w: 0.5, h: 0.6, round: true, noSill: true}],
    door: {x: w * 0.22, w: 0.95, h: 2.15}});
  const r = rng(seed * 13);
  const SH = ['#3f5b4c', '#2f4a5e', '#5a3a34', '#43514a'][seed % 4];
  const shutMat = painted(SH, seed + 500, [1, 1], (gg, w2, h2) => { for (let y = 8; y < h2; y += 22) { gg.fillStyle = 'rgba(15,10,10,0.35)'; gg.fillRect(20, y, w2 - 40, 6); gg.fillStyle = 'rgba(255,255,255,0.08)'; gg.fillRect(20, y + 6, w2 - 40, 3); } gg.strokeStyle = 'rgba(15,10,10,0.4)'; gg.lineWidth = 10; gg.strokeRect(6, 6, w2 - 12, h2 - 12); });
  const curt = painted(['#efe6d2', '#e8d7c0', '#f2e9dc'][seed % 3], seed + 600, [1, 1], (gg, w2, h2) => { for (let x = 0; x < w2; x += 28) { const gr = gg.createLinearGradient(x, 0, x + 28, 0); gr.addColorStop(0, 'rgba(90,70,60,0.18)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.1)'); gr.addColorStop(1, 'rgba(90,70,60,0.18)'); gg.fillStyle = gr; gg.fillRect(x, 0, 28, h2); } }, 0.3);
  for (const [wx, wy] of [[-w * 0.25, 1.0], [-w * 0.25, 3.3], [w * 0.25, 3.3]]) {
    for (const sx of [-1, 1]) g.add(M(B(0.36, wh + 0.05, 0.05), shutMat, [wx + sx * (ww / 2 + 0.22), wy + wh / 2, 0.03], [0, sx * (0.06 + r() * 0.1), 0], {hull: 0.012, lw: 2}));
    // half-drawn curtains inside
    for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(ww * (0.3 + r() * 0.15), wh * 0.95), curt); c.position.set(wx + sx * ww * 0.3, wy + wh / 2, -0.3); g.add(c); }
  }
  // porch roof (awning) over the door, posts, rail with balusters, steps
  g.add(M(B(1.7, 0.1, 1.15), MAT.roof, [w * 0.22, 2.58, 0.5], [0.22, 0, 0]));
  for (const sx of [-0.72, 0.72]) g.add(M(C(0.055, 0.055, 2.5, 8), MAT.trim, [w * 0.22 + sx, 1.25, 1.0]));
  g.add(M(B(1.7, 0.12, 1.2), MAT.wood, [w * 0.22, 0.06, 0.55], [0, 0, 0], {hull: 0.015, lw: 2}));
  g.add(M(B(0.08, 0.06, 1.0), MAT.trim, [w * 0.22 - 0.72, 0.9, 0.5], [0, 0, 0], {hull: 0.01, lw: 1.6}));
  for (let k = 0; k < 6; k++) g.add(M(B(0.035, 0.75, 0.035), MAT.trim, [w * 0.22 - 0.72, 0.5, 0.1 + k * 0.16], [0, 0, 0], {hull: 0, lw: 1.4}));
  // foundation skirt (lattice) and corner boards
  const lat = painted('#e9dfc9', seed + 700, [1, 1], (gg, w2, h2) => { gg.strokeStyle = 'rgba(70,50,40,0.75)'; gg.lineWidth = 7; for (let x = -h2; x < w2; x += 36) { gg.beginPath(); gg.moveTo(x, 0); gg.lineTo(x + h2, h2); gg.stroke(); gg.beginPath(); gg.moveTo(x + h2, 0); gg.lineTo(x, h2); gg.stroke(); } }, 0.4);
  g.add(M(B(w * 0.45, 0.34, 0.04), lat, [-w * 0.22, 0.17, 0.02], [0, 0, 0], {hull: 0, lw: 1.6}));
  for (const sx of [-1, 1]) g.add(M(B(0.12, h, 0.08), MAT.trim, [sx * (w / 2 - 0.06), h / 2, 0.04], [0, 0, 0], {hull: 0, lw: 1.8}));
  // fascia board + gutter along the eaves
  g.add(M(B(w + 0.2, 0.14, 0.1), MAT.trim, [0, h - 0.02, 0.06], [0, 0, 0], {hull: 0, lw: 1.8}));
  if (chimney) { g.add(M(B(0.5, 1.6, 0.5), MAT.brick, [-w * 0.28, h + gable * 0.7, -body * 0.5])); g.add(M(B(0.62, 0.1, 0.62), MAT.stone, [-w * 0.28, h + gable * 0.7 + 0.82, -body * 0.5])); }
  return g;
}

// Threaded jackscrew: base, screw (scaled by lift), cap. Returns {group, setH}
export function jackscrew(h0 = 0.45) {
  const g = new THREE.Group();
  // helical thread: diagonal dark grooves with a bright crest, so it reads as a real screw
  const thread = paintTex('#77737c', {seed: 31, w: 128, h: 256, wear: 0.3, draw: (gg, w, h) => {
    gg.save(); gg.transform(1, -0.12, 0, 1, 0, 0);
    for (let y = -40; y < h + 40; y += 16) { gg.fillStyle = 'rgba(25,20,25,0.7)'; gg.fillRect(0, y, w, 6); gg.fillStyle = 'rgba(235,230,225,0.35)'; gg.fillRect(0, y + 8, w, 2); }
    gg.restore(); const rr = rng(32); for (let i = 0; i < 25; i++) { gg.fillStyle = "rgba(140,70,35,0.25)"; gg.fillRect(rr() * w, rr() * h, 8, 3); }
  }});
  const base = M(C(0.14, 0.24, 0.22, 16), MAT.iron, [0, 0.11, 0]);
  g.add(base);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(M(B(0.035, 0.18, 0.12), MAT.iron, [Math.cos(a) * 0.19, 0.09, Math.sin(a) * 0.19], [0, -a, 0.35 * 0], {hull: 0.006, lw: 1.4})); } // casting ribs
  g.add(M(C(0.25, 0.25, 0.03, 16), MAT.iron, [0, 0.015, 0], [0, 0, 0], {hull: 0.008, lw: 1.6})); // foot flange
  const screw = M(C(0.07, 0.07, 1, 20), toon('#fff', {map: thread, bump: thread, bumpScale: 3}), [0, 0, 0], [0, 0, 0], {hull: 0.012, thresh: 80});
  g.add(screw);
  const cap = M(C(0.15, 0.12, 0.12, 16), MAT.iron, [0, 0, 0]);
  cap.add(M(B(0.15, 0.08, 0.15), MAT.iron, [0, 0.1, 0], [0, Math.PI / 4, 0], {hull: 0.008, lw: 1.6})); // square head
  cap.add(M(C(0.17, 0.17, 0.025, 16), MAT.iron, [0, 0.15, 0], [0, 0, 0], {hull: 0.006, lw: 1.4}));   // bearing plate
  const bar = M(C(0.022, 0.022, 0.8, 8), MAT.iron, [0, 0, 0], [0, 0, Math.PI / 2], {hull: 0.01});
  for (const sx of [-1, 1]) bar.add(M(new THREE.SphereGeometry(0.035, 8, 6), MAT.iron, [0, sx * 0.4, 0], [0, 0, 0], {hull: 0.006, edges: false}));
  cap.add(bar); bar.position.set(0, 0.1, 0);
  g.add(cap);
  const setH = (hh, spin = 0) => {
    const top = 0.22 + hh;
    screw.scale.y = hh; screw.position.y = 0.22 + hh / 2;
    thread.repeat.set(1, Math.max(0.05, hh) * 14); // constant thread pitch whatever the height
    cap.position.y = top + 0.06; cap.rotation.y = spin;
  };
  setH(h0);
  return {group: g, setH};
}

// Crib stack of alternating timbers; show(n) reveals n layers
export function crib(n = 10, s = 0.9) {
  const g = new THREE.Group(); const layers = [];
  for (let i = 0; i < n; i++) {
    const L = new THREE.Group(); L.position.y = 0.075 + i * 0.15;
    for (const o of [-0.32, 0.32]) {
      const m = (i % 2) ? M(B(s, 0.15, 0.2), MAT.timber, [0, 0, o * s]) : M(B(0.2, 0.15, s), MAT.timber, [o * s, 0, 0]);
      L.add(m);
    }
    g.add(L); layers.push(L);
  }
  const show = (k) => layers.forEach((L, i) => { L.visible = i < k; });
  return {group: g, show};
}

export function barrel(seed = 1) {
  const pts = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(0.3 + Math.sin(t * Math.PI) * 0.06, t * 0.9)); }
  const g = new THREE.Group();
  g.add(M(new THREE.LatheGeometry(pts, 18), painted('#9a6a43', seed, [3, 1], drawPlanks), [0, 0, 0], [0, 0, 0], {thresh: 60, hull: 0.015}));
  for (const y of [0.15, 0.75]) g.add(M(new THREE.TorusGeometry(0.345, 0.018, 6, 24), MAT.iron, [0, y, 0], [Math.PI / 2, 0, 0], {edges: false, hull: 0.008}));
  return g;
}

export function crate(label, {s = 0.9, seed = 5, bg = '#c09a68'} = {}) {
  const side = painted(bg, seed, [1, 1], (g, w, h, r) => { drawPlanks(g, w, h, r); drawWood(g, w, h, r); }, 1.2, {bumpScale: 3});
  const front = label ? toon('#fff', {map: textTex(label, {w: 512, h: 512, bg, size: 150, seed, border: true})}) : side;
  const box = M(B(s, s, s), [side, side, side, side, front, side], [0, s / 2, 0]);
  const e = s / 2 + 0.008, k = 0.16 * s;
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { // iron corner brackets
    box.add(M(B(k, k, 0.012), MAT.iron, [x * (e - k / 2), y * (e - k / 2), z * e], [0, 0, 0], {hull: 0, lw: 1.2}));
    box.add(M(B(0.012, k, k), MAT.iron, [x * e, y * (e - k / 2), z * (e - k / 2)], [0, 0, 0], {hull: 0, lw: 1.2}));
  }
  for (const y of [-1, 1]) for (const x of [-0.25, 0.25]) box.add(M(new THREE.SphereGeometry(0.012, 6, 4), MAT.iron, [x * s, y * s * 0.36, e + 0.004], [0, 0, 0], false)); // nail heads
  return box;
}

export function lampPost() {
  const g = new THREE.Group();
  g.add(M(C(0.07, 0.1, 3.4, 10), MAT.iron, [0, 1.7, 0]));
  g.add(M(C(0.16, 0.2, 0.25, 10), MAT.iron, [0, 0.12, 0]));
  g.add(M(C(0.22, 0.12, 0.5, 6), toon('#f4d48a'), [0, 3.6, 0]));
  g.add(M(new THREE.ConeGeometry(0.3, 0.25, 6), MAT.iron, [0, 3.98, 0]));
  return g;
}

// Sign board on two posts with painted text
export function signBoard(lines, {w = 2.4, h = 0.9, post = 1.4, bg = '#efe1c0', fg = INK, size = 150, seed = 9} = {}) {
  const g = new THREE.Group();
  const tex = textTex(lines, {w: 1024, h: Math.round(1024 * h / w), bg, fg, size, seed});
  const mats = [MAT.wood, MAT.wood, MAT.wood, MAT.wood, toon('#fff', {map: tex}), MAT.wood];
  g.add(M(B(w, h, 0.08), mats, [0, post + h / 2, 0]));
  for (const sx of [-1, 1]) g.add(M(B(0.12, post + h + 0.1, 0.12), MAT.woodDark, [sx * (w / 2 - 0.15), (post + h + 0.1) / 2, -0.1]));
  return g;
}

// Cloth banner on two poles. Returns {group, cloth}
export function banner(lines, {w = 3.6, h = 0.8, pole = 3.4, bg = '#f2e4c4', fg = '#8c2f2a', seed = 4, size = 120} = {}) {
  const g = new THREE.Group();
  const tex = textTex(lines, {w: 1024, h: Math.round(1024 * h / w), bg, fg, size, seed, border: false, wear: 0.6});
  const geo = new THREE.PlaneGeometry(w, h, 24, 4);
  const cloth = new THREE.Mesh(geo, toon('#fff', {map: tex, side: THREE.DoubleSide}));
  cloth.position.set(0, pole - h / 2 - 0.15, 0); cloth.castShadow = true;
  ink(cloth, {hull: 0, thresh: 10});
  g.add(cloth);
  for (const sx of [-1, 1]) {
    g.add(M(C(0.045, 0.06, pole + 0.2, 8), MAT.woodDark, [sx * (w / 2 + 0.05), (pole + 0.2) / 2, 0]));
    g.add(M(new THREE.SphereGeometry(0.08, 8, 6), MAT.iron, [sx * (w / 2 + 0.05), pole + 0.25, 0], [0, 0, 0], {edges: false, hull: 0.01}));
  }
  const base = geo.attributes.position.array.slice();
  const wave = (t) => {
    const a = geo.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) { const x = base[i]; a[i + 2] = Math.sin(x * 2.2 + t * 2.4) * 0.05 * (1 - Math.abs(x) / (w / 2) * 0.7); }
    geo.attributes.position.needsUpdate = true;
  };
  return {group: g, wave};
}

export function plankWalk(len = 10, wd = 1.6) {
  const g = new THREE.Group();
  const r = rng(len * 7);
  for (let x = -len / 2; x < len / 2; x += 0.3) {
    g.add(M(B(0.28, 0.06, wd), r() > 0.5 ? MAT.wood : MAT.timber, [x + 0.15, 0.2 + r() * 0.015, 0], [0, 0, (r() - 0.5) * 0.02], {hull: 0, lw: 1.6}));
  }
  for (const z of [-wd / 2 + 0.15, wd / 2 - 0.15]) g.add(M(B(len, 0.16, 0.16), MAT.woodDark, [0, 0.09, z], [0, 0, 0], {hull: 0}));
  return g;
}

// Small wooden rowboat (open hull from a lathe, cut in half lengthwise), seats and oars
export function rowboat(seed = 1) {
  const g = new THREE.Group();
  const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(new THREE.Vector2(Math.sin(u * Math.PI) * 0.62 + 0.02, (u - 0.5) * 3.2)); }
  const hull = new THREE.LatheGeometry(pts, 20, 0, Math.PI); hull.rotateZ(Math.PI / 2); hull.rotateX(Math.PI); hull.scale(1, 0.75, 1);
  const wood = painted('#6f5a48', 700 + seed, [3, 1], (gg, w, h) => { for (let y = 0; y < h; y += 42) { gg.fillStyle = 'rgba(30,20,15,0.35)'; gg.fillRect(0, y, w, 3); } }, 1.2);
  g.add(M(hull, toon('#fff', {map: wood.map, bump: wood.map, bumpScale: 2, side: THREE.DoubleSide}), [0, 0.45, 0], [0, 0, 0], {hull: 0, lw: 1.6, thresh: 50}));
  for (const x of [-0.6, 0.5]) g.add(M(B(0.25, 0.05, 1.0), MAT.wood, [x, 0.3, 0], [0, 0, 0], {hull: 0, lw: 1.2}));
  return g;
}

// Cheap distant house for backgrounds
export function farHouse(r, color) {
  const g = new THREE.Group();
  const w = 3 + r() * 2, h = 4 + r() * 3, d = 4;
  g.add(M(B(w, h, d), painted(color, Math.floor(r() * 1000), [0.6, 0.6], drawSiding, 0.5), [0, h / 2, 0], [0, 0, 0], {hull: 0.04, lw: 1.8}));
  const roof = new THREE.ConeGeometry(Math.hypot(w, d) / 2 + 0.2, 1.6, 4);
  g.add(M(roof, MAT.roof, [0, h + 0.8, 0], [0, Math.PI / 4, 0], {hull: 0.04, lw: 1.8}));
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++)
    g.add(M(B(0.6, 0.9, 0.05), MAT.interior, [-w / 4 + j * w / 2, 1.2 + i * 2, d / 2 + 0.03], [0, 0, 0], {hull: 0, lw: 1.4}));
  return g;
}

// Ground / water planes
export function ground(w, d, mat, y = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true;
  return m;
}

// Floodwater: a finely divided surface moved by several travelling waves (heights + normals recomputed each frame),
// glossy murky water that reflects the sky, with drifting silt patches and ripples in its texture.
const WAVES = [[0.07, 5.5, 0.9, 0.3], [0.045, 3.1, 1.3, 2.1], [0.03, 1.7, 1.9, -0.9], [0.018, 0.9, 2.6, 1.2], [0.012, 0.55, 3.4, -2.2]];
// amp scales the wind chop; swell adds a long storm swell rolling toward -z (onto the seawall)
export function waveH(x, z, t, amp = 1, swell = 0) {
  let h = 0;
  for (const [a, L, sp, dir] of WAVES) { const k = 6.2832 / L; h += amp * a * Math.sin((x * Math.cos(dir) + z * Math.sin(dir)) * k - t * sp * k * 0.35); }
  if (swell) { const k = 6.2832 / 9; const ph = -z * k - t * 1.4 + Math.sin(x * 0.15) * 0.6; h += swell * (Math.pow(0.5 + 0.5 * Math.sin(ph), 2.2) - 0.3); }
  return h;
}
// opts.ground(x, z) -> height of the ground/beach under the water (for shallow-water foam), opts.wall: z of a wall toe
export function waterSurface(w, d, {color = '#4e6559', seg = 160, ground = null} = {}) {
  const geo = new THREE.PlaneGeometry(w, d, seg, seg); geo.rotateX(-Math.PI / 2);
  const foamA = new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count), 1); geo.setAttribute('foam', foamA);
  const tex = paintTex('#ffffff', {seed: 41, w: 512, h: 512, wear: 0, draw: (g, W, H, r) => {
    for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '150,120,80' : '70,95,85'},${0.15 + r() * 0.2})`; g.beginPath(); g.ellipse(r() * W, r() * H, 20 + r() * 90, 10 + r() * 40, r() * 3, 0, 7); g.fill(); } // silt
  }});
  tex.repeat.set(0.1, 0.1);
  const rip = heightTex((g, W, H, r) => { for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(0,0,0,${0.15 + r() * 0.25})`; g.lineWidth = 2 + r() * 3; const x = r() * W, y = r() * H, l = 10 + r() * 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 5, x + l, y); g.stroke(); } }, {seed: 42, rep: [6, 6]});
  // foam pattern: lacy cells (breaks the foam up like real whitewater)
  const foamTex = heightTex((g, W, H, r) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { const x = r() * W, y = r() * H, rr = 3 + r() * 16; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 500; i++) { g.beginPath(); g.arc(r() * W, r() * H, 2 + r() * 9, 0, 7); g.fill(); } }, {seed: 43, rep: [1, 1]});
  const mat = new THREE.MeshPhysicalMaterial({color, map: tex, bumpMap: rip, bumpScale: 0.6, roughness: 0.1, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.06, envMapIntensity: 1.25, sheen: 0.3, sheenColor: new THREE.Color('#8fb3aa')});
  const uFoam = {value: foamTex}, uT = {value: 0};
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.tFoam = uFoam; sh.uniforms.uT = uT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float foam; varying float vFoam; varying vec3 vWp; varying float vH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFoam = foam; vH = position.y; vWp = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tFoam; uniform float uT; varying float vFoam; varying vec3 vWp; varying float vH;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        // deeper/greener in troughs, lighter where the crest thins (light through the wave)
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.78, diffuseColor.rgb * 1.25 + vec3(0.02, 0.06, 0.04), smoothstep(-0.15, 0.35, vH));
        float fp = texture2D(tFoam, vWp.xz * 0.11 + vec2(uT * 0.02, uT * 0.035)).r * 0.6 + texture2D(tFoam, vWp.xz * 0.27 - vec2(uT * 0.03, 0.0)).r * 0.6;
        float fm = smoothstep(0.25, 0.9, vFoam * (0.55 + fp));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.94), fm);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.85, fm);');
  };
  mat.customProgramCacheKey = () => 'water-foam';
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true;
  const base = geo.attributes.position.array.slice();
  m.userData.update = (t, amp = 1, swell = 0, level = 0) => {
    const a = geo.attributes.position.array, f = foamA.array, ox = m.position.x, oz = m.position.z, oy = m.position.y;
    const crest = 0.06 * amp + 0.55 * swell, rough = Math.min(1, Math.max(0, (amp - 1.3) / 1.5) + swell * 1.5);
    for (let i = 0, j = 0; i < a.length; i += 3, j++) {
      const x = base[i] + ox, z = base[i + 2] + oz;
      const h = waveH(x, z, t, amp, swell) + level; a[i + 1] = h;
      let fo = Math.max(0, (h - level) / crest - 0.55) * 1.8 * rough;                                     // whitecaps on crests (rough sea only)
      if (ground) { const dep = oy + h - ground(x, z); fo = Math.max(fo, 1.2 - dep / 0.35); }               // surf in the shallows
      f[j] = Math.min(1.4, fo);
    }
    geo.attributes.position.needsUpdate = true; foamA.needsUpdate = true; geo.computeVertexNormals();
    tex.offset.set(t * 0.006, t * 0.011); rip.offset.set(t * 0.05, t * 0.03); uT.value = t;
  };
  return m;
}

// Sky dome with a vertical gradient (colours set per location)
export function skyDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {top: {value: new THREE.Color('#9fb5c0')}, bot: {value: new THREE.Color('#efe3c8')}},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying vec3 vP; void main(){ float k = smoothstep(-0.05, 0.55, vP.y); gl_FragColor = vec4(mix(bot, top, k), 1.0);\n#include <colorspace_fragment>\n}',
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), mat);
  m.renderOrder = -10; m.frustumCulled = false;
  return m;
}

// puffy toon cloud cluster
export function cloud(r, color = '#f4ecdc') {
  const g = new THREE.Group();
  const mat = toon(color);
  for (let i = 0; i < 5; i++) {
    const s = 2 + r() * 2.5;
    const m = M(new THREE.IcosahedronGeometry(s, 1), mat, [(i - 2) * 2.6 + r(), r() * 1.5, r() * 1.5], [0, 0, 0], {edges: false, hull: 0.12});
    m.scale.y = 0.6; m.castShadow = false;
    g.add(m);
  }
  return g;
}

// Ground dressing: thousands of instanced pebbles, gravel, rocks and grass tufts so the ground reads as real terrain.
// area = [x0, x1, z0, z1]; keep = (x, z) => false to leave a spot clear; groundY = (x, z) => height.
export function scatterGround(root, area, {seed = 1, pebbles = 1400, rocks = 60, tufts = 260, palette = ['#7a6a58', '#8c7a66', '#5f5348', '#9c8a74', '#6b5a48'], grass = ['#6f8a3c', '#88a04a', '#5c7433', '#a3a95a'], keep = () => true, groundY = () => 0} = {}) {
  const r = rng(seed), [x0, x1, z0, z1] = area, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  const pick = () => { for (let k = 0; k < 20; k++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (keep(x, z)) return [x, z]; } return null; };
  const inst = (geo, mat, n, place) => {
    const im = new THREE.InstancedMesh(geo, mat, n); let c = 0;
    for (let i = 0; i < n; i++) { const s = pick(); if (!s) continue; place(s[0], s[1]); im.setMatrixAt(c, m4.compose(p, q, sc)); im.setColorAt(c, col); c++; }
    im.count = c; im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; root.add(im); return im;
  };
  const stoneMat = new THREE.MeshStandardMaterial({roughness: 0.92, metalness: 0, flatShading: true});
  const peb = new THREE.IcosahedronGeometry(1, 0);
  inst(peb, stoneMat, pebbles, (x, z) => { const s = 0.02 + r() * r() * 0.07; p.set(x, groundY(x, z) + s * 0.25, z); e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e); sc.set(s * (0.8 + r() * 0.6), s * (0.45 + r() * 0.3), s * (0.8 + r() * 0.6)); col.set(palette[Math.floor(r() * palette.length)]).offsetHSL(0, 0, (r() - 0.5) * 0.08); });
  const rock = new THREE.DodecahedronGeometry(1, 0);
  inst(rock, stoneMat, rocks, (x, z) => { const s = 0.12 + r() * 0.22; p.set(x, groundY(x, z) + s * 0.2, z); e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e); sc.set(s * (0.9 + r() * 0.5), s * (0.55 + r() * 0.3), s * (0.9 + r() * 0.5)); col.set(palette[Math.floor(r() * palette.length)]); });
  // grass tuft: 7 curved blades merged into one geometry
  const pos = [], nrm = []; const rb = rng(seed + 7);
  for (let b = 0; b < 18; b++) { const a = rb() * 6.28, lean = 0.25 + rb() * 0.5, h = 0.45 + rb() * 0.6, w = 0.07; const ox = (rb() - 0.5) * 0.25, oz = (rb() - 0.5) * 0.25; const dx = Math.cos(a), dz = Math.sin(a);
    const P = (u, side) => [ox + dx * lean * u * u + side * w * (1 - u) * -dz, h * u, oz + dz * lean * u * u + side * w * (1 - u) * dx];
    for (let k = 0; k < 3; k++) { const u0 = k / 3, u1 = (k + 1) / 3; const A = P(u0, -1), Bq = P(u0, 1), Cq = P(u1, -1), D = P(u1, 1); pos.push(...A, ...Bq, ...Cq, ...Bq, ...D, ...Cq); for (let j = 0; j < 6; j++) nrm.push(dx * 0.3, 0.9, dz * 0.3); } }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  const tm = new THREE.MeshStandardMaterial({roughness: 0.8, side: THREE.DoubleSide});
  inst(tg, tm, tufts, (x, z) => { const s = 0.3 + r() * 0.35; p.set(x, groundY(x, z), z); e.set(0, r() * 6.28, 0); q.setFromEuler(e); sc.set(s, s * (0.8 + r() * 0.6), s); col.set(grass[Math.floor(r() * grass.length)]); });
}
