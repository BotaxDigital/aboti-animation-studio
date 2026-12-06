// The tower: four lattice legs that lean inward and merge, built bay by bay (3 m each) from instanced bars.
// Scaled to half size (144 m tall, 72 m wide at the base) so legs sit on the pits at (+-30, +-30). Growth is a pure function of time.
import * as THREE from 'three';
import {M, B, C, painted, toon, rng} from './kit.js';

export const TH = 144, BAY = 3;
export const Wd = (y) => 3 + 33 * Math.pow(Math.max(0, 1 - y / TH), 2);          // half-width of the outline at height y
export const Tk = (y) => 6.2 - 4.7 * Math.min(1, y / TH);                       // half-thickness of one leg
export const legC = (y) => Wd(y) - Tk(y);                                         // leg centre distance from the axis (x and z)

export function buildTower(root, anim, heightFn) {
  const bars = []; // {a:[x,y,z], b:[x,y,z], w}
  const N = Math.floor(TH / BAY);
  for (let k = 0; k < N; k++) {
    const y0 = k * BAY, y1 = y0 + BAY;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const t0 = Tk(y0), t1 = Tk(y1), c0 = legC(y0), c1 = legC(y1);
      const cor = (y, c, t, i) => { const dx = i & 1 ? 1 : -1, dz = i & 2 ? 1 : -1; return [sx * c + dx * t, y, sz * c + dz * t]; };
      const wch = 0.13 + 0.03 * t0;
      for (let i = 0; i < 4; i++) bars.push({a: cor(y0, c0, t0, i), b: cor(y1, c1, t1, i), w: wch * 1.4});
      const faces = [[0, 1], [1, 3], [3, 2], [2, 0]];
      for (const [i, j] of faces) { bars.push({a: cor(y0, c0, t0, i), b: cor(y1, c1, t1, j), w: wch * 0.8}); bars.push({a: cor(y0, c0, t0, j), b: cor(y1, c1, t1, i), w: wch * 0.8}); bars.push({a: cor(y0, c0, t0, i), b: cor(y0, c0, t0, j), w: wch * 0.9}); }
    }
  }
  const mat = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.7, metalness: 0.12});
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, bars.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), d = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const r = rng(404); const tones = ['#8a7366', '#7d675b', '#93796a', '#70604f', '#85705f'];
  bars.forEach((b, i) => { d.set(b.b[0] - b.a[0], b.b[1] - b.a[1], b.b[2] - b.a[2]); const L = d.length(); p.set((b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2, (b.a[2] + b.b[2]) / 2);
    q.setFromUnitVectors(UP, d.normalize()); s.set(b.w, L, b.w); im.setMatrixAt(i, m4.compose(p, q, s)); im.setColorAt(i, col.set(tones[Math.floor(r() * tones.length)]).multiplyScalar(0.85 + r() * 0.3)); });
  im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; root.add(im);
  const perBay = bars.length / N;
  anim.push((t) => { const h = heightFn(t); im.count = Math.max(0, Math.min(bars.length, Math.floor(h / BAY * perBay))); im.visible = im.count > 0; });
  // platforms (decks with a railing) appear once the tower is higher than their level
  const decks = [];
  const deck = (y, name) => { const w = Wd(y) - 0.2, g = new THREE.Group(); g.position.y = y;
    g.add(M(B(w * 2, 0.5, w * 2), mat0(), [0, 0, 0], [0, 0, 0], {hull: 0.02, edges: false}));
    for (const sx of [-1, 1]) { g.add(M(B(w * 2, 1.0, 0.12), mat0(), [0, 0.8, sx * w], [0, 0, 0], {hull: 0.01, edges: false})); g.add(M(B(0.12, 1.0, w * 2), mat0(), [sx * w, 0.8, 0], [0, 0, 0], {hull: 0.01, edges: false})); }
    root.add(g); decks.push({g, y}); };
  const mat0 = (() => { let m; return () => (m ||= new THREE.MeshStandardMaterial({color: '#9a6e56', roughness: 0.75, metalness: 0.1, emissive: '#6a4a3a', emissiveIntensity: 0.6})); })();
  deck(27, 'first'); deck(55, 'second'); deck(132, 'third');
  anim.push((t) => { const h = heightFn(t); for (const d2 of decks) d2.g.visible = h >= d2.y + 1.5; });
  return {};
}
