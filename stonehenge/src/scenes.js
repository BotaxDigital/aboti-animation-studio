// The story of Stonehenge, one block per stretch of narration. Every block is a pure function of time (frames render out of order).
// Rule of the house: the camera only ever frames what the narration is talking about.
import * as THREE from 'three';
import {M, B, C, toon, rng} from './kit.js';
import {S, ramp, ease} from './timing.js';

export const HOLES = [[10.5, 10.1, 1.7, 1.5], [-14, 4, 1.8, 1.6]];   // x, z, radius, depth: dug into the terrain itself
export const HAUL = [[24, -20], [19, -10], [13, -2], [7, 3], [0, 4], [-6, 4], [-13.1, 4]];   // the dragged road: quarry -> pit
const RING = 14.56, NST = 30, A0 = Math.atan2(4, -14), BURY = 1.4, UPH = 5.5;
export const HEEL = [-30.1, 19.8];
const AZ0 = Math.atan2(46, -70);

export function buildScenes(X) {
  const {root, anim, person, fx, V3, mats, gy} = X;
  const st = (i) => S[i].start, en = (i) => S[i].end;
  const TUNIC = [['#8a6a46', '#6e5238'], ['#7b8a52', '#5f6c3e'], ['#a0794a', '#80603a'], ['#6e7d8a', '#55626d'], ['#9a5a3c', '#7a4730'], ['#b09a6a', '#8c7a50']];
  const HAIR = ['#4a3020', '#6a4a2c', '#8a6a3c', '#3a2a1e', '#a07a44', '#b49a68'];
  const folk = (i, o = {}) => ({jacket: TUNIC[i % 6][0], jacket2: TUNIC[i % 6][1], trousers: ['#5a4634', '#4a3e30', '#6a5640'][i % 3], hat: 'none', hair: HAIR[i % 6], beard: i % 6 === 1 ? '#6a4a2c' : undefined, vest: i % 2 ? '#6b5a3c' : null, skin: ['#e2b08a', '#d29a74', '#c08560', '#e8bd98'][i % 4], seed: 200 + i, sleeves: 'rolled', ...o});
  const ELDER = {beard: '#cfc9bd', hair: '#cfc9bd', jacket: '#7b3a2c', jacket2: '#5e2b21'};
  let SCOPE = root;
  const add = (o) => { SCOPE.add(o); return o; };
  const worker = (i, pos, action, target, tool, o) => { const c = person(folk(i, o), [pos[0], 0, pos[1]], SCOPE); c.state.action = action; c.state.target = target; if (tool) c.state.tool = tool; return c; };
  const T3 = (x, z, y = 1) => V3(x, gy(x, z) + y, z);
  const wood = mats.BARK2;
  const blk = (t0, t1, fn) => { const g = new THREE.Group(); root.add(g); SCOPE = g; fn(g); SCOPE = root; anim.push((t) => { g.visible = t > t0 && t < t1; }); return g; };
  const winOn = (t0, t1) => (t) => t > t0 && t < t1;

  // a sarsen: lumpy sandstone with rounded corners; origin at the middle of its base
  const sarsen = (w, h, d, seed, mat = mats.STONE) => { const g = new THREE.BoxGeometry(w, h, d, 8, 12, 5), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const ax = Math.abs(x) / (w / 2), ay = Math.abs(y) / (h / 2), az = Math.abs(z) / (d / 2);
      const f = 1 - 0.13 * Math.max(0, Math.min(1, (ax + ay + az - 1.9) / 1.1)), n = 1 + Math.sin(x * 2.3 + seed) * Math.cos(y * 1.9 + z * 1.4) * 0.06 + Math.sin(y * 4.1 + seed * 2) * 0.025;
      p.setXYZ(i, x * f * n, y * (1 - 0.04 * Math.max(0, ax + az - 1.4)), z * f * n); }
    g.computeVertexNormals(); g.translate(0, h / 2, 0); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; };
  const beamMat = new THREE.MeshStandardMaterial({color: '#8a6a44', roughness: 0.9});
  const rodSeg = (r = 0.03, color = '#b89a6a', mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 7), mat || new THREE.MeshStandardMaterial({color, roughness: 0.95})); m.castShadow = true; add(m);
    const UP = V3(0, 1, 0), d = V3(0, 0, 0); const fn = (a, b) => { d.copy(b).sub(a); const L = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.set(1, L, 1); }; fn.mesh = m; return fn; };
  const logMesh = (len, r) => { const g = new THREE.Group(); g.add(M(C(r, r, len, 10), wood, [0, 0, 0], [Math.PI / 2, 0, 0], {hull: 0, edges: false})); return g; };
  const walkAlong = (c, fn, spd = 0.7) => anim.push((t) => { const [x, z] = fn(t), [x2, z2] = fn(t + 0.05); c.root.position.set(x, gy(x, z), z); c.state.walking = spd; c.state.target = V3(x + (x2 - x) * 40, 1, z + (z2 - z) * 40); });
  const chalk = toon('#bdb59f', {rough: 1});

  // the road
  const curve = new THREE.CatmullRomCurve3(HAUL.map(([x, z]) => V3(x, 0, z)), false, 'centripetal'), LEN = curve.getLength();
  const pathAt = (d) => { const u = Math.min(1, Math.max(0, d / LEN)), p = curve.getPointAt(u), tg = curve.getTangentAt(u); let x = p.x, z = p.z;
    if (d < 0) { x += tg.x * d; z += tg.z * d; } else if (d > LEN) { x += tg.x * (d - LEN); z += tg.z * (d - LEN); } return {x, z, tx: tg.x, tz: tg.z}; };

  // ===== the site: hut, marked ring =====
  { const hx0 = -24, hz0 = -34, g = new THREE.Group(); g.position.set(hx0, gy(hx0, hz0), hz0); g.add(M(C(3.2, 3.4, 2.0, 18), toon('#8a7050', {rough: 1}), [0, 1, 0], [0, 0, 0], {hull: 0, edges: false})); g.add(M(new THREE.ConeGeometry(4.2, 3.6, 18), toon('#a89058', {rough: 1}), [0, 3.7, 0], [0, 0, 0], {hull: 0, edges: false})); g.add(M(B(1.0, 1.5, 0.2), toon('#2a2018'), [0, 0.8, 3.3], [0, 0, 0], {hull: 0, edges: false})); root.add(g); }

  blk(-1, st(17) + 0.5, () => {
    const pos = [], idx = [], n = 160; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; for (const dr of [-0.05, 0.05]) { const x = Math.cos(a) * (RING + dr), z = Math.sin(a) * (RING + dr); pos.push(x, gy(x, z) + 0.05, z); } if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: '#efe9d8', roughness: 1, side: THREE.DoubleSide})); m.receiveShadow = true; add(m);
    for (let i = 1; i < NST; i++) { const a = A0 + i * Math.PI * 2 / NST, x = Math.cos(a) * RING, z = Math.sin(a) * RING; if (Math.hypot(x - HOLES[0][0], z - HOLES[0][1]) < 3) continue; add(M(C(0.03, 0.045, 1.0, 6), wood, [x, gy(x, z) + 0.45, z], [0.06, 0, 0.04], {hull: 0, edges: false})); } });

  // ===== 0-2: digging the stone holes with antler picks =====
  blk(-1, en(2) + 1.2, () => { const H = HOLES[0], hx = H[0], hz = H[1], hy = gy(hx, hz);
    const rim = new THREE.Mesh(new THREE.RingGeometry(H[2] * 0.95, H[2] * 1.6, 24), chalk); rim.rotation.x = -Math.PI / 2; rim.position.set(hx, hy + 0.06, hz); rim.receiveShadow = true; add(rim);
    const dark = new THREE.Mesh(new THREE.CircleGeometry(H[2] * 0.9, 20), toon('#3a3226', {rough: 1})); dark.rotation.x = -Math.PI / 2; dark.position.set(hx, hy - H[3] + 0.03, hz); add(dark);
    const hx2 = hx + 5.2, hz2 = hz + 3.4; const mound = M(new THREE.SphereGeometry(2.3, 16, 10), chalk, [hx2, gy(hx2, hz2) - 0.5, hz2], [0, 0, 0], {hull: 0, edges: false}); mound.scale.set(1.5, 0.75, 1.2); mound.castShadow = mound.receiveShadow = true; add(mound);
    { const r = rng(88), im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({color: '#cfc7b2', roughness: 0.95, flatShading: true}), 120), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V3(0, 0, 0), s = V3(1, 1, 1);
      for (let i = 0; i < 120; i++) { const a = r() * 6.28, d = r() * 3.4; const x = hx2 + Math.cos(a) * d * 1.3, z = hz2 + Math.sin(a) * d; const sz = 0.05 + r() * 0.14; p.set(x, gy(x, z) + 0.05 + Math.max(0, 1.6 - d) * 0.3, z); e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e); s.set(sz, sz * 0.7, sz); im.setMatrixAt(i, m4.compose(p, q, s)); }
      im.castShadow = true; add(im); }
    const tgt = T3(hx, hz, 0.4);
    const pk1 = worker(0, [hx - 1.9, hz - 1.1], 'pick', T3(hx, hz, 0.2)); const pk2 = worker(1, [hx + 2.0, hz - 0.9], 'pick', T3(hx, hz, 0.2)); pk2.ph = 0.45;
    const pk3 = worker(6, [hx - 0.2, hz - 2.4], 'pick', T3(hx, hz, 0.2)); pk3.ph = 0.8;
    for (const [c, sx] of [[pk1, -0.4], [pk2, 0.4], [pk3, 0.0]]) fx.strike(c, {rate: 1 / 1.7, at: 0.62, hand: 1, target: V3(hx + sx, hy + 0.1, hz - 0.2), gy: hy, colors: ['#efe8d6', '#d9cfb4', '#c8bda0'], n: 14, life: 1.0});
    const sh1 = worker(2, [hx - 2.1, hz + 1.5], 'dig', tgt); const sh2 = worker(3, [hx + 1.6, hz + 2.0], 'dig', tgt); sh2.ph = 0.4;
    for (const c of [sh1, sh2]) { const spoil = V3(hx2, gy(hx2, hz2) + 0.9, hz2); fx.toss(c, {rate: 1 / 2.4, at: 0.8, hand: 1, target: spoil, colors: ['#efe8d6', '#d9cfb4'], n: 12}); fx.strike(c, {rate: 1 / 2.4, at: 0.12, hand: 1, target: V3(hx, hy, hz), gy: hy, colors: ['#efe8d6', '#d9cfb4'], n: 5, life: 0.8}); }
    for (const [i, off] of [[4, 0], [5, 0.5]]) { const c = worker(i, [hx, hz + 2.4], 'bucket', V3(hx2, 0, hz2)); c.state.tool = 'bucket';
      walkAlong(c, (t) => { const u = ((t * 0.16 + off) % 1), k = u < 0.5 ? u * 2 : 2 - u * 2, e2 = k * k * (3 - 2 * k); return [hx + 1.3 + (hx2 - 2.0 - hx - 1.3) * e2, hz + 2.6 + (hz2 - 0.8 - hz - 2.6) * e2]; }, 0.6); }
    worker(8, [hx - 4.6, hz + 3.4], 'explain', T3(hx, hz, 1.4), 'pointer', ELDER).ph = 0.2;
    const r = rng(15); for (let i = 0; i < 4; i++) { const x = hx - 6 + r() * 4, z = hz + 5 + r() * 2; add(M(C(0.28, 0.2, 0.34, 12), toon('#b08a52', {rough: 1}), [x, gy(x, z) + 0.17, z], [0, 0, 0], {hull: 0, edges: false})); }
  });

  // ===== 1: only hands, rope and timber: the staging yard =====
  blk(st(0) + 2, en(1) + 1.2, () => { const cx = 5.0, cz = -1.5, r = rng(33);
    for (let k = 0; k < 10; k++) { const row = k < 4 ? 0 : k < 7 ? 1 : k < 9 ? 2 : 3, i = k < 4 ? k : k < 7 ? k - 4 : k < 9 ? k - 7 : 0, x = cx + (i - (row === 0 ? 1.5 : row === 1 ? 1 : row === 2 ? 0.5 : 0)) * 0.36, y = 0.14 + row * 0.27;
      add(M(C(0.15, 0.15, 3.2, 10), wood, [x, gy(cx, cz) + y, cz + 0.2 * (r() - 0.5)], [Math.PI / 2, 0, 0], {hull: 0, edges: false})); }
    for (const [dx, dz] of [[2.2, 0.6], [2.9, -0.5], [-2.1, 1.7]]) { const m = M(new THREE.TorusGeometry(0.34, 0.1, 8, 20), new THREE.MeshStandardMaterial({color: '#b89a6a', roughness: 0.95}), [cx + dx, gy(cx + dx, cz + dz) + 0.12, cz + dz], [Math.PI / 2, 0, 0], {hull: 0, edges: false}); m.castShadow = true; add(m); }
    for (const [i, off] of [[10, 0], [11, 0.5]]) { const c = worker(i, [cx, cz + 3], 'bucket', V3(0, 0, 0)); c.state.tool = 'none'; const lg = logMesh(2.6, 0.12); add(lg);
      anim.push((t) => { const u = ((t * 0.12 + off) % 1), k = u < 0.5 ? u * 2 : 2 - u * 2, e2 = ease(k), x = cx - 2.5 + e2 * 9.0, z = cz + 3.2 - e2 * 1.2 + (off ? 0.9 : 0), dir = u < 0.5 ? 1 : -1;
        c.root.position.set(x, gy(x, z), z); c.state.walking = 0.7; c.state.target = V3(x + dir * 8, 1, z); const hp = V3(0, 0, 0); c.handPos(1, hp); lg.position.copy(hp).add(V3(0, 0.05, 0)); }); }
    worker(12, [cx - 3.0, cz - 1.8], 'pull', T3(cx + 3, cz, 0.8)).ph = 0.3;
    worker(13, [cx + 3.6, cz + 2.2], 'explain', T3(cx, cz, 1.2), 'pointer').ph = 0.5;
  });

  // ===== 3-5: the quarry hillside: sarsens, levers, the sledge =====
  const Q = HAUL[0], b0 = pathAt(0);
  blk(st(3) - 1, en(5) + 0.2, () => {
    const mound = M(new THREE.SphereGeometry(7, 24, 14), toon('#7d8f4f', {rough: 1}), [Q[0] + 6, gy(Q[0], Q[1]) - 3.2, Q[1] - 7], [0, 0, 0], {hull: 0, edges: false}); mound.scale.set(1.5, 0.55, 1.1); mound.receiveShadow = true; add(mound);
    for (const [dx, dz, w, h, d, ry, sd] of [[5, -8, 3.6, 2.0, 2.4, 0.6, 5], [9.5, -4.5, 2.8, 1.7, 2.2, 1.1, 6], [-1.5, -9.5, 4.2, 2.3, 2.6, 0.2, 8], [12.5, -9.5, 3.4, 2.0, 2.2, 0.9, 9], [3.0, -14, 4.6, 2.6, 2.8, 0.4, 10]]) { const m = sarsen(w, h, d, sd); m.position.set(Q[0] + dx, gy(Q[0] + dx, Q[1] + dz) - h * 0.28, Q[1] + dz); m.rotation.set(0, ry, 0); add(m); }
    for (const [i, s2, p0] of [[0, -1, 0], [1, 1, 0.5], [2, -1, 0.25]]) { const along = 1.2 + i * 1.3, x = b0.x - b0.tz * s2 * 1.65 + b0.tx * along, z = b0.z + b0.tx * s2 * 1.65 + b0.tz * along;
      const c = worker(i + 14, [x, z], 'push', V3(b0.x + b0.tx * along, 1, b0.z + b0.tz * along), 'crowbar'); c.ph = p0; }
    worker(8, [b0.x - 2.2, b0.z + 3.0], 'explain', V3(b0.x, 1.2, b0.z), 'pointer', ELDER).ph = 0.4;
    for (const [dx, dz, k] of [[-2.6, 2.4, 0], [4.8, 2.9, 1], [7.5, 0.9, 2]]) { const c = worker(17 + k, [b0.x + dx, b0.z + dz], 'look', V3(b0.x + 2, 1.2, b0.z)); c.ph = k * 0.3; }
  });

  // ===== 5-10: dragging a sarsen on a sledge over timber rollers (and, later, a bluestone) =====
  const convoy = ({w, h, dz, seed, mat, dOf, win, hideAt, stoneOff}) => {
    const pivotY0 = 0.62 + dz / 2;
    blk(win[0], win[1], () => {
      const G = new THREE.Group(); add(G); const T = new THREE.Group(); G.add(T); const stone = sarsen(w, h, dz, seed, mat); T.add(stone);
      const sg = new THREE.Group(); add(sg);
      for (const s of [-1, 1]) sg.add(M(B(h + 0.9, 0.2, 0.2), wood, [h / 2, 0.4, s * (w * 0.42)], [0, 0, 0], {hull: 0, edges: false}));
      for (let k = 0; k <= 4; k++) sg.add(M(B(0.22, 0.12, w * 1.05), wood, [-0.1 + k * (h + 0.1) / 4, 0.56, 0], [0, 0, 0], {hull: 0, edges: false}));
      const rolls = []; for (let j = 0; j < 44; j++) { const l = logMesh(Math.max(2.2, w * 1.5), 0.15); add(l); rolls.push(l); }
      T.rotation.set(0, 0, -Math.PI / 2); stone.rotation.set(0, Math.PI / 2, 0);
      anim.push((t) => { const d = dOf(t), b = pathAt(d), psi = Math.atan2(b.tz, -b.tx), hide = hideAt !== undefined && t > hideAt;
        G.position.set(b.x, gy(b.x, b.z) + pivotY0, b.z); G.rotation.set(0, psi, 0); G.visible = !(stoneOff !== undefined && t > stoneOff);
        sg.position.set(b.x, gy(b.x, b.z), b.z); sg.rotation.set(0, psi, 0); sg.visible = !hide;
        rolls.forEach((l, j) => { const sj = j * 1.15 - 3.0, p = pathAt(sj); l.visible = !hide && sj < d + 2.4 && sj > d - h - 0.4; l.position.set(p.x, gy(p.x, p.z) + 0.15, p.z); l.rotation.y = Math.atan2(-p.tz, p.tx); }); }); });
  };

  const hStart = st(6) + 0.2, hEnd = en(10) + 0.2;
  const dMain = (t) => LEN * ease(ramp(t, hStart, hEnd));
  const MAINW = 2.1, MAINH = UPH, MAIND = 1.1;
  const P = HOLES[1], PX = P[0], PZ = P[1], PY = gy(PX, PZ);
  const APEX = V3(PX - 0.2, PY + 6.6, PZ);
  const thetaAt = (t) => 0.78 * ease(ramp(t, st(12) + 1.4, en(14) - 0.2)) + (Math.PI / 2 - 0.78) * ease(ramp(t, st(15) - 0.5, en(15) - 0.3));
  const tipPt = (th) => { const k = ramp(th, 0.25, 1.45), by = PY + (1.17 + BURY) * (1 - k) - BURY; return V3(PX + 0.9 * (1 - k) + Math.cos(th) * UPH, by + Math.sin(th) * UPH, PZ); };
  const JY = PY + 1.0;
  const rope0 = tipPt(0).distanceTo(APEX) + Math.hypot(3.8, APEX.y - JY);
  const Jx = (t) => { const d1 = tipPt(thetaAt(t)).distanceTo(APEX), d2 = rope0 - d1; return APEX.x - Math.sqrt(Math.max(d2 * d2 - (APEX.y - JY) ** 2, 1)); };
  const Jpt = (t) => V3(Jx(t), JY, PZ);

  convoy({w: MAINW, h: MAINH, dz: MAIND, seed: 3, mat: mats.STONE, dOf: dMain, win: [st(3) - 1, st(13) + 0.5], hideAt: st(12) + 1.2, stoneOff: st(12) - 0.2});

  blk(hStart - 7, en(16) + 3.0, () => {
    // pullers: first on the road, later at the rope behind the A-frame (the same people)
    for (let k = 0; k < 14; k++) { const side = k % 2 ? 1 : -1, row = Math.floor(k / 2); const c = worker(k + 20, [0, 0], 'pull', V3(0, 0, 0)); c.ph = (k * 0.173) % 1;
      const form1 = (t) => { const s = dMain(t) + 3.3 + row * 1.45, p = pathAt(s), lat = side * (1.05 + 2.4 * ramp(s, LEN - 14, LEN - 5)) + Math.sin(k) * 0.12; return [p.x - p.tz * lat, p.z + p.tx * lat, p]; };
      const form2 = (t) => [Jx(t) - 1.0 - row * 1.4, PZ + side * 0.8];
      const T1 = en(10) + 0.4, T2 = st(12) + 0.6;
      anim.push((t) => { let x, z, tgx, tgz, walk;
        if (t < T1) { const [fx1, fz1, p] = form1(t); x = fx1; z = fz1; tgx = p.tx; tgz = p.tz; walk = Math.min(1.1, (dMain(t + 0.1) - dMain(t)) / 0.1 / 1.6); }
        else if (t < T2) { const [ax, az] = form1(T1), [bx, bz] = form2(T2), q = ease((t - T1) / (T2 - T1)); x = ax + (bx - ax) * q; z = az + (bz - az) * q; tgx = bx - ax; tgz = bz - az; const l = Math.hypot(tgx, tgz) || 1; tgx /= l; tgz /= l; walk = q > 0.02 && q < 0.98 ? 0.7 : 0; }
        else { [x, z] = form2(t); tgx = -1; tgz = 0; walk = Math.min(1.0, Math.abs((Jx(t + 0.1) - Jx(t)) / 0.1) / 1.4); }
        c.root.position.set(x, gy(x, z), z); c.state.walking = walk; c.state.target = V3(x + tgx * 8, 1, z + tgz * 8);
        c.state.action = t > en(15) + 0.4 ? (k % 3 ? 'wave' : 'cheer') : 'pull'; });
      fx.rope(c, (t) => { const b = pathAt(dMain(t) + 0.3); return V3(b.x, gy(b.x, b.z) + 0.55, b.z); }, {hand: 1, on: (t) => t < T1});
      fx.rope(c, (t) => Jpt(t), {hand: 1, on: (t) => t > T2 && t < en(15) + 0.4}); }
    // roller handlers: lift the rear log and run it to the front
    for (const [i, ph0] of [[26, 0], [27, 0.5]]) { const c = worker(i, [0, 0], 'bucket', V3(0, 0, 0)); c.state.tool = 'none'; const lg = logMesh(2.2, 0.14); add(lg); const Pp = 5.0;
      anim.push((t) => { const d = dMain(t), u = ((t / Pp) + ph0) % 1, carry = u < 0.62, side = ph0 ? 1 : -1; let sd;
        if (carry) { sd = d - MAINH - 0.2 + (MAINH + 2.8) * ease(u / 0.62); } else { sd = d + 2.6 - (MAINH + 2.8) * ease((u - 0.62) / 0.38); }
        const p = pathAt(sd), lat = side * (1.7 + (carry ? 0 : 1.0)), x = p.x - p.tz * lat, z = p.z + p.tx * lat; c.root.position.set(x, gy(x, z), z); c.state.walking = t < hStart || t > hEnd + 0.4 ? 0 : 0.8; const dir = carry ? 1 : -1; c.state.target = V3(x + p.tx * dir * 8, 1, z + p.tz * dir * 8);
        lg.visible = carry && t > hStart && t < hEnd + 0.5; if (lg.visible) { const hp = V3(0, 0, 0); c.handPos(1, hp); lg.position.copy(hp).add(V3(0, 0.05, 0)); lg.rotation.y = Math.atan2(-p.tz, p.tx); } c.root.visible = t < hEnd + 1.0; }); }
    const boss = worker(8, [0, 0], 'explain', V3(0, 0, 0), 'pointer', ELDER);
    anim.push((t) => { const d = dMain(t), p = pathAt(d - MAINH * 0.45), lat = 3.0, x = p.x - p.tz * lat, z = p.z + p.tx * lat; boss.root.position.set(x, gy(x, z), z); boss.state.walking = Math.min(0.9, (dMain(t + 0.1) - dMain(t)) / 0.1 / 1.6); boss.state.target = V3(x + p.tx * 6 + p.tz * 3, 1.2, z + p.tz * 6 - p.tx * 3); boss.root.visible = t < hEnd + 1.2; });
  });

  // the bluestone: smaller, blue-grey, a short gang of its own (S9)
  { const bm = new THREE.MeshStandardMaterial({color: '#7d8a94', roughness: 0.85});
    const bs0 = st(9) - 1.6, bs1 = en(9) + 6, dBlue = (t) => 31.0 * ease(ramp(t, bs0, bs1)) - 3.0;
    convoy({w: 0.9, h: 2.9, dz: 0.75, seed: 11, mat: bm, dOf: dBlue, win: [bs0 - 0.5, en(10) + 1.5]});
    blk(bs0 - 0.5, en(10) + 1.5, () => { for (let k = 0; k < 6; k++) { const side = k % 2 ? 1 : -1, row = Math.floor(k / 2); const c = worker(k + 40, [0, 0], 'pull', V3(0, 0, 0)); c.ph = (k * 0.31) % 1;
        anim.push((t) => { const s = dBlue(t) + 3.0 + row * 1.4, p = pathAt(s), lat = side * 0.9, x = p.x - p.tz * lat, z = p.z + p.tx * lat; c.root.position.set(x, gy(x, z), z); c.state.walking = Math.min(1.1, (dBlue(t + 0.1) - dBlue(t)) / 0.1 / 1.6); c.state.target = V3(x + p.tx * 8, 1, z + p.tz * 8); });
        fx.rope(c, (t) => { const b = pathAt(dBlue(t) + 0.3); return V3(b.x, gy(b.x, b.z) + 0.5, b.z); }, {hand: 1, on: winOn(bs0 - 0.5, en(10) + 1.5)}); } }); }

  // ===== 10-16: the pit: A-frame, rope, levers, backfilling =====
  blk(en(9) + 1, en(16) + 4, () => {
    const G = new THREE.Group(); add(G); const Tg = new THREE.Group(); G.add(Tg); const stone = sarsen(MAINW, MAINH, MAIND, 3); Tg.add(stone);
    const chiF = -A0 - Math.PI / 2;
    anim.push((t) => { const th = thetaAt(t), k = ramp(th, 0.25, 1.45), by = PY + (1.17 + BURY) * (1 - k) - BURY, bx = PX + 0.9 * (1 - k);
      G.position.set(bx, by, PZ); Tg.rotation.set(0, 0, -(Math.PI / 2 - th)); stone.rotation.set(0, Math.PI / 2 + (chiF - Math.PI / 2) * ramp(th, 0.7, 1.4), 0); G.visible = t > st(12) - 0.2; });
    add(M(B(0.3, 2.0, 2.2), wood, [PX - 0.9, PY - 0.8, PZ], [0, 0, 0], {hull: 0, edges: false}));
    // timber blocks that carry the stone once the sledge is gone
    const blocks = [2.2, 4.4].map((dx) => add(M(B(1.1, 1.05, 1.5), wood, [PX + 0.9 + dx, PY + 0.5, PZ], [0, 0, 0], {hull: 0, edges: false})));
    anim.push((t) => { const v = t > st(12) - 0.2 && thetaAt(t) < 0.4; blocks.forEach((b) => { b.visible = v; }); });
    const af = new THREE.Group(); add(af); af.position.set(PX + 0.5, PY, PZ);
    const apexL = V3(-0.7, 6.6, 0);
    for (const s of [-1, 1]) { const foot = V3(0, 0, s * 2.3), d = apexL.clone().sub(foot), L = d.length(); const m = M(C(0.12, 0.17, L, 8), wood, [0, 0, 0], [0, 0, 0], {hull: 0, edges: false}); m.position.copy(foot).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); af.add(m); }
    af.add(M(B(0.14, 0.14, 2.3), wood, [-0.3, 4.0, 0], [0, 0, 0], {hull: 0, edges: false}));
    const phiAt = (t) => 1.5 * (1 - ease(ramp(t, st(11) + 0.3, en(11) - 0.2)));
    anim.push((t) => { af.rotation.set(0, 0, phiAt(t)); af.visible = t > st(11) - 0.3; });
    const apexW = (t) => { const ph = phiAt(t); return V3(PX + 0.5 + (-0.7 * Math.cos(ph) - 6.6 * Math.sin(ph)), PY + (-0.7 * Math.sin(ph) + 6.6 * Math.cos(ph)), PZ); };
    // a crew of six: raises the frame (S11), then levers the stone (S14-15), then rams the fill (S16)
    for (let k = 0; k < 6; k++) { const side = k % 2 ? 1 : -1, row = Math.floor(k / 2); const c = worker(k + 50, [PX + 8.5 + row * 1.2, PZ + side * 3.2], 'pull', V3(PX - 10, 1, PZ)); c.ph = (k * 0.29) % 1;
      anim.push((t) => { const q = ease(ramp(t, st(11) + 0.3, en(11) - 0.2)); const x = PX + 7.0 + row * 1.2 + 1.5 * q, z = PZ + side * (3.0 - 0.8 * q); c.root.position.set(x, gy(x, z), z);
        const lever = t > st(14) - 0.6 && t < en(15) - 0.6, fill = t > st(16) - 0.4;
        if (fill) { c.state.action = k < 2 ? 'ram' : k < 4 ? 'pour' : 'idle'; const a = k * 1.1, rx = PX + Math.cos(a) * 2.6, rz = PZ + Math.sin(a) * 2.6; c.root.position.set(rx, gy(rx, rz), rz); c.state.target = V3(PX, 0.4, PZ); c.state.tool = k < 2 ? 'rammer' : k < 4 ? 'bucket' : 'none'; c.state.walking = 0; }
        else if (lever) { c.state.action = 'push'; c.state.tool = 'crowbar'; const px = PX + 3.2 + (k % 3) * 0.9, pz = PZ + (k % 2 ? 1 : -1) * (1.6 + (k > 3 ? 0.3 : 0)); c.root.position.set(px, gy(px, pz), pz); c.state.target = V3(PX + 2.5, 0.6, PZ); c.state.walking = 0; }
        else { c.state.action = t < en(11) ? 'pull' : 'look'; c.state.tool = t < en(11) ? 'rope' : 'none'; c.state.target = V3(x + 8, 1, z); c.state.walking = q > 0.05 && q < 0.95 ? 0.3 : 0; } });
      fx.rope(c, (t) => apexW(t), {hand: 1, on: (t) => t < en(11) + 0.3 && t > st(11) - 0.2}); }
    const r1 = rodSeg(0.028, '#8f7650'), r2 = rodSeg(0.028, '#8f7650');
    anim.push((t) => { const on = t > st(12) - 0.4 && t < en(15) + 0.4; r1.mesh.visible = r2.mesh.visible = on; r1(tipPt(thetaAt(t)).clone().add(V3(0, -0.15, 0)), APEX); r2(APEX, Jpt(t)); });
    // timber props under the rising stone
    const props = [rodSeg(0.1, '#8a6a44', beamMat), rodSeg(0.1, '#8a6a44', beamMat)];
    anim.push((t) => { const th = thetaAt(t), k = ramp(th, 0.25, 1.45), by = PY + (1.17 + BURY) * (1 - k) - BURY, bx = PX + 0.9 * (1 - k), on = t > st(14) - 0.5 && th < 1.15;
      [-1, 1].forEach((s, i) => { props[i].mesh.visible = on; const ep = V3(bx + Math.cos(th) * 3.5 - Math.sin(th) * 0.65, by + Math.sin(th) * 3.5 + Math.cos(th) * 0.65, PZ + s * 0.45), gp = V3(PX + 0.9 + 4.6 + i * 0.3, PY + 0.05, PZ + s * 1.2); props[i](gp, ep); }); });
    // fill: chalk and soil rammed back round the foot
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 1.6, 1.75, 28), chalk); fill.castShadow = fill.receiveShadow = true; add(fill);
    anim.push((t) => { const q = Math.max(ease(ramp(t, st(16) + 0.2, en(16) - 0.3)), 0.001); fill.scale.set(1, q, 1); fill.position.set(PX, PY - 1.55 + 0.875 * q + 0.03, PZ); fill.visible = t > st(16) - 0.2; });
    for (const [dx, dz] of [[-3.4, -3.3], [-2.6, 3.8], [3.8, 4.2]]) add(M(new THREE.SphereGeometry(0.5, 10, 8), chalk, [PX + dx, gy(PX + dx, PZ + dz) + 0.25, PZ + dz], [0, 0, 0], {hull: 0, edges: false})).scale.set(1.2, 0.6, 1);
  });

  // ===== 17-24: the ring, lintels, the sun =====
  blk(st(16) - 0.6, 1e9, () => {
    const rise = (en(17) - st(17) - 1.6) / NST;
    for (let i = 1; i < NST; i++) { const a = A0 + i * Math.PI * 2 / NST; if (i % 9 === 5) continue; const cx = Math.cos(a) * RING, cz = Math.sin(a) * RING, ord = Math.min(i, NST - i), t0 = st(17) + 0.1 + ord * 2 * rise;
      const G = new THREE.Group(); add(G); const Tg = new THREE.Group(); G.add(Tg); const s = sarsen(2.1, UPH, 1.1, 3 + (i % 5)); Tg.add(s);
      anim.push((t) => { const th = Math.PI / 2 * ease(ramp(t, t0, t0 + 1.6)), k = ramp(th, 0.3, 1.5); G.position.set(cx, gy(cx, cz) + (0.6 + BURY) * (1 - k) - BURY, cz); G.rotation.set(0, -a, 0); Tg.rotation.set(0, 0, -(Math.PI / 2 - th)); s.rotation.set(0, Math.PI / 2 - Math.PI * ramp(th, 0.6, 1.4), 0); }); }
    const m = sarsen(2.1, UPH, 1.1, 3); m.position.set(PX, gy(PX, PZ) - BURY, PZ); m.rotation.y = -A0 - Math.PI / 2; add(m);   // the first, raised stone stays
  });

  const HERO = 12, ah = A0 + (HERO + 0.5) * Math.PI * 2 / NST, ra = (u) => ({x: Math.cos(u) * RING, z: Math.sin(u) * RING});
  const yTop = UPH - BURY;
  const yHero = (t) => 0.12 + (yTop + 0.35 - 0.12) * ease(ramp(t, st(19) + 0.3, en(19) - 0.25)) - 0.35 * ease(ramp(t, st(20) + 0.5, en(20) - 0.6));
  const rHero = (t) => RING - 1.1 * (1 - ease(ramp(t, st(20) + 0.5, en(20) - 0.6)));
  blk(st(18) - 1.5, 1e9, () => {
    const lg = new THREE.Group(); add(lg); lg.add(sarsen(3.5, 0.85, 1.1, 22));
    for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.2, 18), new THREE.MeshBasicMaterial({color: '#241f1a'})); d.rotation.x = Math.PI / 2; d.position.set(s * 1.52, -0.005, 0); lg.add(d); }
    anim.push((t) => { const r = rHero(t), x = Math.cos(ah) * r, z = Math.sin(ah) * r; lg.position.set(x, gy(x, z) + yHero(t), z); lg.rotation.set(0, -ah - Math.PI / 2, 0); });
    for (const j of [HERO, HERO + 1]) { const a = A0 + j * Math.PI * 2 / NST, p = ra(a); const m = M(C(0.2, 0.22, 0.3, 14), mats.STONE, [p.x, gy(p.x, p.z) + yTop + 0.14, p.z], [0, 0, 0], {hull: 0, edges: false}); m.castShadow = true; add(m); }
    const NL = 22, stacks = [[], []];
    for (const si of [0, 1]) for (let L = 0; L < NL; L++) { const m = M(B(0.9, 0.2, 0.9), wood, [0, 0, 0], [0, 0, 0], {hull: 0, edges: false}); m.castShadow = m.receiveShadow = true; add(m); stacks[si].push(m); }
    anim.push((t) => { const y = yHero(t); for (const [si, off] of [[0, -1], [1, 1]]) { const a = ah + off * 1.5 / RING, r = RING - 1.3, x = Math.cos(a) * r, z = Math.sin(a) * r; stacks[si].forEach((m, L) => { m.visible = y - 0.12 > L * 0.21; m.position.set(x, gy(x, z) + 0.1 + L * 0.21, z); m.rotation.y = -ah + (L % 2 ? Math.PI / 2 : 0); }); } });
    for (let k = 0; k < 4; k++) { const off = k % 2 ? 1 : -1, c = worker(k + 60, [0, 0], 'push', V3(0, 0, 0), 'crowbar'); c.ph = k * 0.27;
      anim.push((t) => { const r = RING - 2.7 - (k > 1 ? 0.9 : 0), a = ah + off * 1.5 / RING, x = Math.cos(a) * r, z = Math.sin(a) * r; c.root.position.set(x, gy(x, z), z); c.state.target = V3(Math.cos(a) * (RING - 1.3), 0.6, Math.sin(a) * (RING - 1.3)); c.state.walking = 0; c.state.action = t < en(20) ? 'push' : 'cheer'; }); }
    for (const [i, ph0] of [[64, 0], [65, 0.5]]) { const c = worker(i, [0, 0], 'bucket', V3(0, 0, 0)); c.state.tool = 'none'; const l2 = logMesh(1.6, 0.1); add(l2);
      anim.push((t) => { const u = ((t * 0.2 + ph0) % 1), q = ease(u < 0.5 ? u * 2 : 2 - u * 2), dir = u < 0.5 ? 1 : -1, a = ah + (ph0 ? 1 : -1) * 2.2 / RING, r = RING - 9.5 + q * 6.0, x = Math.cos(a) * r, z = Math.sin(a) * r; c.root.position.set(x, gy(x, z), z); c.state.walking = 0.7; c.state.target = V3(Math.cos(a) * (r + dir * 8), 1, Math.sin(a) * (r + dir * 8)); l2.visible = dir > 0; const hp = V3(0, 0, 0); c.handPos(1, hp); l2.position.copy(hp).add(V3(0, 0.05, 0)); l2.rotation.y = -a; }); }
    // the rest of the ring arrives stage by stage (S21 time-lapse)
    const stage = (obj, t0, dur = 0.5) => anim.push((t) => { const q = ease(ramp(t, t0, t0 + dur)); obj.visible = q > 0.001; obj.scale.setScalar(Math.max(q, 0.001)); });
    const gaps = []; for (let i = 0; i < NST; i++) { if (i === HERO || i % 7 === 3 || i % 9 === 5 || (i + 1) % 9 === 5) continue; gaps.push(i); }
    gaps.forEach((i, n) => { const am = A0 + i * Math.PI * 2 / NST + Math.PI / NST, x = Math.cos(am) * RING, z = Math.sin(am) * RING; const g = new THREE.Group(); g.position.set(x, gy(x, z) + yTop - 0.02, z); g.rotation.y = -am - Math.PI / 2; g.add(sarsen(3.5, 0.85, 1.1, 20 + i)); add(g); stage(g, st(21) + 0.4 + n * ((en(21) - st(21) - 2.2) / gaps.length), 0.7); });
    [5.71, 5.09, 6.33].forEach((ca, n) => { const cx = Math.cos(ca) * 8, cz = Math.sin(ca) * 8, g = new THREE.Group(); g.position.set(cx, gy(cx, cz), cz); add(g);
      for (const s of [-1, 1]) { const m = sarsen(2.3, 7.4, 1.4, 40 + s); m.position.set(-Math.sin(ca) * s * 1.35, -BURY, Math.cos(ca) * s * 1.35); m.rotation.y = -ca - Math.PI / 2; g.add(m); }
      const lm = sarsen(4.6, 0.95, 1.4, 50); lm.position.set(0, 7.4 - BURY - 0.02, 0); lm.rotation.y = -ca - Math.PI / 2; g.add(lm); stage(g, st(21) + 0.8 + n * 1.1, 0.9); });
    const hs = sarsen(1.8, 4.6, 1.5, 61); hs.position.set(HEEL[0], gy(HEEL[0], HEEL[1]) - 1.2, HEEL[1]); hs.rotation.y = 0.5; add(hs); stage(hs, st(21) + 1.2, 0.9);
  });

  // ===== 23: visitors today =====
  blk(st(23) - 0.6, 1e9, () => {
    const J = ['#c0392b', '#2e86c1', '#e5b92f', '#2f9e5b', '#8e44ad', '#ecf0f1', '#e67e22', '#16a085'];
    const mk = (k, x, z, action, tgt) => { const c = person({jacket: J[k % 8], jacket2: J[(k + 3) % 8], trousers: ['#3b4a6b', '#2d3a55', '#4a4a4f'][k % 3], hat: 'none', hair: HAIR[(k + 2) % 6], skin: ['#e8bd98', '#d29a74', '#f0cba8', '#c08560'][k % 4], seed: 400 + k, sleeves: k % 2 ? 'long' : 'rolled'}, [x, 0, z], SCOPE); c.state.action = action; c.state.target = tgt; c.ph = (k * 0.37) % 1; return c; };
    [[-17.8, 8.5], [-12, 20.5], [-3.0, 21.5], [5.0, 20.5], [14.5, 16.8], [22.0, 8.5], [22.5, -3], [18.5, -14], [8.5, -22], [-4.5, -22], [-16, -17], [-22, -4]].forEach(([x, z], k) => mk(k, x, z, k % 4 === 1 ? 'wave' : 'look', V3(0, 3, 0)));
    for (let k = 0; k < 6; k++) { const c = mk(20 + k, 0, 0, 'idle', V3(0, 0, 0)), ph = k / 6, rad = 18.5 + (k % 2) * 1.6, sp = 0.026 * (k % 2 ? -1 : 1); walkAlong(c, (t) => { const a = ph * 6.28 + t * sp; return [Math.cos(a) * rad, Math.sin(a) * rad]; }, 0.45); }
  });

  return {holds, sunDir, mood, ah};

  // sun: high by day, a time-lapse sweep in S21, rising over the heel stone in S22, warm afternoon after
  function sunAt(t) { const az0 = AZ0, e0 = 0.4, a21 = st(21) - 0.2, b21 = en(21) + 0.4; let az = az0, el = e0;
    if (t >= a21 && t < b21) { const q = ease((t - a21) / (b21 - a21)); az = az0 + 1.5 * (1 - q); el = q < 0.5 ? e0 + (0.85 - e0) * Math.sin(q / 0.5 * Math.PI / 2) : 0.85 - (0.85 - 0.06) * ease((q - 0.5) / 0.5); }
    else if (t >= b21 && t < en(22) + 0.5) { const q = ease((t - b21) / (en(22) + 0.5 - b21)); el = 0.06 + 0.12 * q; }
    else if (t >= en(22) + 0.5) { const q = ease((t - en(22) - 0.5) / Math.max(1, en(23) - en(22))); az = az0 - 0.5 * q; el = 0.18 + 0.2 * q; }
    return [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)]; }
  function sunDir(t) { const d = sunAt(t); return [d[0] * 100, d[1] * 100, d[2] * 100]; }
  function mood(t) { return {storm: 0, dawn: ease(ramp(t, st(21) + 1.0, en(21))) * (1 - ease(ramp(t, en(22), en(23) + 1)))}; }

  function holds(Sx, chain) {
    const hx = Math.cos(ah) * RING, hz = Math.sin(ah) * RING;
    return chain([{t: 0, h: 0.8, p: [-14, 7.0, -10], l: [8, 1.5, 6], r: 0.0}], [
      [en(0) + 0.2, [-3, 3.6, -12], [10, 1.0, 8]],
      [en(1) + 0.1, [-2, 2.6, 6], [6, 1.0, -0.5]],
      [en(2) + 0.1, [14.6, 2.0, 5.6], [10.2, 1.1, 10.1]],
      [en(3) + 0.1, [9.0, 3.4, -4.0], [25, 1.8, -21.5]],
      [en(4) + 0.1, [17.5, 2.4, -13.0], [24, 1.4, -20]],
      [en(5) + 0.1, [19.5, 2.4, -15.8], [23.5, 1.2, -19.5]],
      [en(6) + 0.1, [13.5, 2.6, -12.8], [21.5, 0.9, -14.5]],
      [en(7) + 0.1, [12.5, 2.2, -9.6], [19.5, 0.6, -10.5]],
      [en(8) + 0.1, [3, 9.0, -12], [14, 1, -6]],
      [en(9) + 0.1, [14, 2.6, -8.5], [21.5, 0.8, -15]],
      [en(10) + 0.1, [-4.5, 2.6, 8.5], [-11.5, 1.2, 4]],
      [en(11) + 0.1, [-9.5, 4.0, 14], [-13.5, 3.0, 4]],
      [en(12) + 0.1, [-4.5, 3.8, 9.0], [-9, 3.0, 4]],
      [en(13) + 0.1, [-6.5, 3.4, 11], [-10, 2.6, 4]],
      [en(14) + 0.1, [-4.0, 2.4, 8.0], [-10.5, 1.8, 4]],
      [en(15) + 0.1, [-8.5, 3.6, 12.5], [-14, 3.6, 4]],
      [en(16) + 0.1, [-9.0, 2.6, 8.5], [-14, 0.6, 4]],
      [en(17) + 0.1, [-4, 11.0, 24], [0, 3.0, 0]],
      [en(18) + 0.1, [1.0, 2.8, -0.5], [hx, 1.6, hz]],
      [en(19) + 0.1, [Math.cos(ah) * (RING - 6), 2.8, Math.sin(ah) * (RING - 6)], [hx, 3.2, hz]],
      [en(20) + 0.1, [Math.cos(ah) * (RING - 4.5), 3.2, Math.sin(ah) * (RING - 4.5)], [hx, 4.4, hz]],
      [(st(21) + en(21)) / 2, [22, 16, 14], [0, 3, 0]],
      [en(21) + 0.1, [-6, 18, 22], [0, 2.5, 0]],
      [en(22) + 0.1, [-3.5, 2.8, 3.0], [-28, 4.2, 18]],
      [en(23) + 0.1, [27, 4.6, 15], [3, 2.2, -1]],
      [S[S.length - 1].end + 1.2, [14, 17, -34], [0, 2.4, 2], 0, 3.0],
    ]);
  }
}
