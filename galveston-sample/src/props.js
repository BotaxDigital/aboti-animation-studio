// Street props for realism: wagon, fences, telegraph line, sacks, wheelbarrow, ladder, buckets, tools, grass, puddles, stones.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {M, B, C, MAT, toon, painted, paintTex, textTex, rng, ink, INK, drawWood} from './kit.js';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {lineMats} from './kit.js';

let _wheelMat;
function wheel(R = 0.55) {
  const g = new THREE.Group();
  _wheelMat ||= painted('#7a4f33', 801, [1, 1], drawWood);
  g.add(M(new THREE.TorusGeometry(R, 0.05, 6, 28), _wheelMat, [0, 0, 0], [0, 0, 0], {hull: 0.01, edges: false}));
  g.add(M(new THREE.TorusGeometry(R + 0.02, 0.022, 4, 28), MAT.iron, [0, 0, 0], [0, 0, 0], {hull: 0, edges: false}));
  g.add(M(C(0.09, 0.09, 0.16, 10), _wheelMat, [0, 0, 0], [Math.PI / 2, 0, 0], {hull: 0.008}));
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    g.add(M(B(0.035, R, 0.035), _wheelMat, [Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0], [0, 0, a - Math.PI / 2], {hull: 0, lw: 1.4}));
  }
  return g;
}

export function wagon(seed = 1, load = true) {
  const g = new THREE.Group();
  const bed = painted(['#6f8a8f', '#8f5a42', '#7c7a52'][seed % 3], 810 + seed, [1, 1], (gg, w, h) => { for (let y = 0; y < h; y += 64) { gg.fillStyle = 'rgba(30,20,15,0.3)'; gg.fillRect(0, y, w, 4); } });
  g.add(M(B(2.6, 0.12, 1.3), MAT.woodDark, [0, 0.72, 0]));
  for (const z of [-0.62, 0.62]) g.add(M(B(2.6, 0.45, 0.06), bed, [0, 0.98, z]));
  for (const x of [-1.27, 1.27]) g.add(M(B(0.06, 0.45, 1.3), bed, [x, 0.98, 0]));
  for (const [x, R] of [[-0.85, 0.55], [0.95, 0.46]]) for (const z of [-0.78, 0.78]) { const w = wheel(R); w.position.set(x, R, z); g.add(w); }
  g.add(M(B(1.6, 0.07, 0.07), MAT.woodDark, [2.0, 0.55, 0.25], [0, 0, -0.25])); // shafts
  g.add(M(B(1.6, 0.07, 0.07), MAT.woodDark, [2.0, 0.55, -0.25], [0, 0, -0.25]));
  if (load) {
    const r = rng(seed * 31);
    for (let i = 0; i < 4; i++) g.add(sack(seed * 5 + i, [-0.8 + i * 0.5 + r() * 0.1, 1.0, (r() - 0.5) * 0.5]));
    const c = M(B(0.6, 0.5, 0.6), painted('#b08a5c', 820 + seed, [1, 1], drawWood), [0.9, 1.05, 0.1], [0, 0.3, 0]);
    g.add(c);
  }
  return g;
}

let _sackMat, _ropeMat, _stampMat;
// burlap sand sack: rounded, slumped body, gathered neck tied with rope, stencilled "PASIR"
export function sack(seed, pos = [0, 0, 0]) {
  _sackMat ||= MAT.burlap;
  _ropeMat ||= painted('#8a7350', 831, [4, 1], (gg, w, h) => { gg.strokeStyle = 'rgba(50,35,20,0.5)'; gg.lineWidth = 3; for (let x = -h; x < w; x += 10) { gg.beginPath(); gg.moveTo(x, h); gg.lineTo(x + h, 0); gg.stroke(); } }, 0.3);
  const geo = new THREE.SphereGeometry(0.28, 32, 24);
  const p = geo.attributes.position; const r = rng(seed);
  const bumps = [0, 1, 2, 3].map(() => [r() * 6.28, (r() - 0.5) * 1.2, 0.03 + r() * 0.03]);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x), el = Math.asin(Math.max(-1, Math.min(1, y / 0.28)));
    let k = 1; for (const [ba, be, bs] of bumps) k += bs * Math.exp(-((a - ba) ** 2 + (el - be) ** 2) * 6); // lumpy contents
    const sag = y < 0 ? 1 + (-y / 0.28) * 0.12 : 1 - (y / 0.28) * 0.18;                                    // heavier at the bottom
    p.setXYZ(i, x * k * sag, y * 1.15 + (y < 0 ? 0.03 : 0) - (y < -0.2 ? (y + 0.2) * 0.6 : 0), z * k * sag * 0.78);
  }
  geo.computeVertexNormals();
  const m = M(geo, _sackMat, [pos[0], pos[1] + 0.3, pos[2]], [0, r() * 3, (r() - 0.5) * 0.3], {hull: 0.018, edges: false});
  const neck = new THREE.LatheGeometry([[0.1, 0], [0.06, 0.06], [0.05, 0.1], [0.08, 0.15], [0.07, 0.19], [0.0, 0.2]].map(([a, b]) => new THREE.Vector2(a, b)), 14);
  m.add(M(neck, _sackMat, [0, 0.3, 0], [0, 0, 0], {hull: 0.008, edges: false}));               // gathered cloth
  m.add(M(new THREE.TorusGeometry(0.058, 0.014, 6, 16), _ropeMat, [0, 0.38, 0], [Math.PI / 2, 0, 0], {hull: 0.005, edges: false})); // tie
  m.add(M(C(0.008, 0.008, 0.12, 5), _ropeMat, [0.06, 0.33, 0.03], [0.3, 0, 0.5], {hull: 0.004, edges: false}));                   // loose end
  if (!_stampMat) { // stencilled letters only (transparent canvas), worn by the weave
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = 'rgba(80,50,32,0.8)'; g.font = 'bold 72px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PASIR', 128, 70);
    g.globalCompositeOperation = 'destination-out'; const rr = rng(833);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + rr() * 0.6})`; g.fillRect(rr() * 256, rr() * 128, 2 + rr() * 3, 1.5); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    _stampMat = new THREE.MeshStandardMaterial({map: t, roughness: 0.9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
  }
  const stamp = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), _stampMat);
  stamp.position.set(0, -0.02, 0.255); stamp.rotation.x = -0.1; m.add(stamp);
  return m;
}

export function picketFence(len = 6, seed = 1, color = '#ece3cf') {
  const g = new THREE.Group(); const r = rng(seed);
  const mat = painted(color, 840 + seed, [1, 1], null, 1.6);
  for (const y of [0.3, 0.8]) g.add(M(B(len, 0.07, 0.04), mat, [0, y, -0.03], [0, 0, 0], {hull: 0, lw: 1.6}));
  for (let x = -len / 2 + 0.06; x < len / 2; x += 0.16) {
    if (r() < 0.06) continue; // a missing picket
    const pk = new THREE.Shape([new THREE.Vector2(-0.045, 0), new THREE.Vector2(0.045, 0), new THREE.Vector2(0.045, 0.95), new THREE.Vector2(0, 1.04), new THREE.Vector2(-0.045, 0.95)]);
    g.add(M(new THREE.ExtrudeGeometry(pk, {depth: 0.025, bevelEnabled: false}), mat, [x, 0, 0], [0, 0, (r() - 0.5) * 0.06], {hull: 0, lw: 1.5}));
  }
  return g;
}

// telegraph poles with cross-arms and sagging wires between them
export function telegraphLine(points, h = 7) {
  const g = new THREE.Group();
  const tops = [];
  for (const [x, z, lean = 0] of points) {
    const p = new THREE.Group(); p.position.set(x, 0, z); p.rotation.z = lean; g.add(p);
    p.add(M(C(0.1, 0.14, h, 8), MAT.woodDark, [0, h / 2, 0]));
    p.add(M(B(1.6, 0.12, 0.12), MAT.woodDark, [0, h - 0.5, 0]));
    for (const ix of [-0.65, -0.25, 0.25, 0.65]) p.add(M(C(0.04, 0.05, 0.12, 6), toon('#7fa39a'), [ix, h - 0.38, 0], [0, 0, 0], {hull: 0.006, edges: false}));
    p.updateMatrixWorld(true);
    tops.push([-0.65, -0.25, 0.25, 0.65].map((ix) => new THREE.Vector3(ix, h - 0.32, 0).applyMatrix4(p.matrixWorld)));
  }
  const pos = [];
  for (let i = 0; i < tops.length - 1; i++) for (let k = 0; k < 4; k++) {
    const a = tops[i][k], b = tops[i + 1][k];
    for (let s = 0; s < 12; s++) {
      const t0 = s / 12, t1 = (s + 1) / 12;
      const P = (t) => new THREE.Vector3().lerpVectors(a, b, t).add(new THREE.Vector3(0, -Math.sin(t * Math.PI) * 0.45, 0));
      pos.push(...P(t0).toArray(), ...P(t1).toArray());
    }
  }
  const wm = new LineMaterial({color: INK, linewidth: 1.6, worldUnits: false}); lineMats.push(wm);
  g.add(new LineSegments2(new LineSegmentsGeometry().setPositions(pos), wm));
  return g;
}

export function wheelbarrow(seed = 1, fill = '#d9bd86') {
  const g = new THREE.Group();
  const tray = painted('#5f6f72', 850 + seed, [1, 1], null, 1.5);
  const tg = new THREE.CylinderGeometry(0.55, 0.38, 0.35, 4, 1, true); tg.rotateY(Math.PI / 4); tg.scale(1.3, 1, 0.9);
  g.add(M(tg, toon('#fff', {map: tray.map, side: THREE.DoubleSide}), [0, 0.6, 0]));
  if (fill) g.add(M(new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.05, 0.35, 0.7), MAT.sand || toon(fill), [0, 0.72, 0], [0, 0, 0], {hull: 0.01, edges: false}));
  const w = wheel(0.25); w.position.set(0.75, 0.25, 0); g.add(w);
  for (const z of [-0.28, 0.28]) {
    g.add(M(B(1.7, 0.05, 0.05), MAT.woodDark, [-0.2, 0.5, z], [0, 0, 0.18]));
    g.add(M(B(0.05, 0.42, 0.05), MAT.woodDark, [-0.3, 0.21, z]));
  }
  return g;
}

export function ladder(len = 4, seed = 1) {
  const g = new THREE.Group();
  for (const x of [-0.22, 0.22]) g.add(M(B(0.07, len, 0.07), MAT.timber, [x, len / 2, 0], [0, 0, 0], {hull: 0.01, lw: 1.8}));
  for (let y = 0.3; y < len; y += 0.32) g.add(M(C(0.025, 0.025, 0.44, 6), MAT.timber, [0, y, 0], [0, 0, Math.PI / 2], {hull: 0, lw: 1.4}));
  return g;
}

export function bucket(seed = 1) {
  const g = new THREE.Group();
  const mat = painted('#8e9496', 860 + seed, [1, 1], null, 1.5);
  g.add(M(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 14, 1, true), toon('#fff', {map: mat.map, side: THREE.DoubleSide}), [0, 0.15, 0], [0, 0, 0], {hull: 0.01, edges: false}));
  g.add(M(new THREE.TorusGeometry(0.17, 0.012, 4, 16), MAT.iron, [0, 0.3, 0], [Math.PI / 2, 0, 0], {hull: 0, edges: false}));
  g.add(M(new THREE.TorusGeometry(0.17, 0.008, 4, 16, Math.PI), MAT.iron, [0, 0.3, 0], [0, 0, 0.3], {hull: 0, edges: false}));
  return g;
}

export function shovel() {
  const g = new THREE.Group();
  g.add(M(C(0.022, 0.022, 1.2, 6), MAT.timber, [0, 0.8, 0], [0, 0, 0], {hull: 0.008, lw: 1.5}));
  g.add(M(B(0.24, 0.3, 0.025), MAT.iron, [0, 0.12, 0], [0.12, 0, 0], {hull: 0.008, lw: 1.5}));
  g.add(M(B(0.16, 0.04, 0.04), MAT.timber, [0, 1.42, 0], [0, 0, 0], {hull: 0.006, lw: 1.4}));
  return g;
}

// merged grass tufts (one mesh for many blades)
export function grass(seed, cx, cz, n = 12, spread = 1.5, color = '#7d8a4a') {
  const r = rng(seed); const geos = [];
  for (let i = 0; i < n; i++) {
    const x = cx + (r() - 0.5) * spread * 2, z = cz + (r() - 0.5) * spread;
    for (let b = 0; b < 7; b++) {
      const h = 0.18 + r() * 0.3;
      const gg = new THREE.ConeGeometry(0.02 + r() * 0.015, h, 3);
      gg.rotateZ((r() - 0.5) * 0.7); gg.rotateX((r() - 0.5) * 0.6);
      gg.translate(x + (r() - 0.5) * 0.18, h / 2, z + (r() - 0.5) * 0.18);
      geos.push(gg);
    }
  }
  const m = new THREE.Mesh(mergeGeometries(geos), toon(color));
  m.castShadow = false; m.receiveShadow = true;
  return m;
}

// flat puddle reflecting the sky colour, with an ink rim
export function puddle(seed, x, z, s = 1, sky = '#9fb9c6') {
  const r = rng(seed); const pts = [];
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const rr = s * (0.7 + r() * 0.5); pts.push(new THREE.Vector2(Math.cos(a) * rr * 1.5, Math.sin(a) * rr)); }
  const geo = new THREE.ShapeGeometry(new THREE.Shape(pts));
  const tex = paintTex(sky, {seed: seed + 900, w: 256, h: 256, wear: 0, draw: (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(40,50,60,0.25)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }});
  tex.repeat.set(0.4, 0.4);
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({map: tex, transparent: true, opacity: 0.7, color: '#8c9ea2', roughness: 0.05, clearcoat: 1}));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.015, z); m.receiveShadow = true;
  const rim = new THREE.EdgesGeometry(geo); const lg = new LineSegmentsGeometry().setPositions(rim.attributes.position.array);
  const lm = new LineMaterial({color: '#5a4334', linewidth: 1.6, worldUnits: false}); lineMats.push(lm);
  m.add(new LineSegments2(lg, lm));
  return m;
}

export function stones(seed, cx, cz, n = 10, spread = 2) {
  const r = rng(seed); const g = new THREE.Group();
  const cols = ['#6f665c', '#857a6c', '#5b544e', '#94886f'];
  cols.forEach((col, ci) => {
    const geos = [];
    for (let i = ci; i < n; i += cols.length) {
      const s = 0.04 + r() * 0.1; const gg = new THREE.IcosahedronGeometry(s, 1);
      const pp = gg.attributes.position; for (let k = 0; k < pp.count; k++) { const f = 0.85 + r() * 0.3; pp.setXYZ(k, pp.getX(k) * f, pp.getY(k) * f, pp.getZ(k) * f); }
      gg.scale(1, 0.55, 0.85); gg.rotateY(r() * 3); gg.translate(cx + (r() - 0.5) * spread * 2, s * 0.15, cz + (r() - 0.5) * spread); geos.push(gg);
    }
    if (!geos.length) return;
    const geo = mergeGeometries(geos); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, toon(col)); ink(m, {hull: 0.01, edges: false}); g.add(m);
  });
  return g;
}

// wheel ruts along a street (dark strips slightly above the ground)
export function ruts(x0, x1, z, seed = 1) {
  const g = new THREE.Group();
  const tex = paintTex('#6e5640', {seed: 950 + seed, w: 512, h: 64, wear: 0, draw: (gg, w, h, r) => { for (let i = 0; i < 60; i++) { gg.fillStyle = `rgba(40,28,18,${0.15 + r() * 0.2})`; gg.fillRect(r() * w, r() * h, 10 + r() * 40, 3 + r() * 6); } }});
  tex.repeat.set((x1 - x0) / 6, 1);
  const mat = new THREE.MeshStandardMaterial({map: tex, transparent: true, opacity: 0.7, roughness: 0.95});
  for (const dz of [-0.75, 0.75]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 0.32), mat);
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.008, z + dz); m.receiveShadow = true; g.add(m);
  }
  return g;
}
