// Stations of the story. Every station is a pure function of time (frames render out of order).
import * as THREE from 'three';
import {M, B, C, toon, rng, paintTex} from './kit.js';
import {S, ramp, ease} from './timing.js';

export const HOLES = [[10.5, 10.1, 1.7, 1.5], [-14, 4, 1.8, 1.6]];   // x, z, radius, depth: dug into the terrain itself
const RING = 14.56, A0 = Math.atan2(4, -14), BURY = 1.4, UPH = 5.5;

export function buildScenes(X) {
  const {root, anim, person, fx, V3, mats, gy, A} = X;
  const st = (i) => S[i].start, en = (i) => S[i].end;
  const TUNIC = [['#8a6a46', '#6e5238'], ['#7b8a52', '#5f6c3e'], ['#a0794a', '#80603a'], ['#6e7d8a', '#55626d'], ['#9a5a3c', '#7a4730'], ['#b09a6a', '#8c7a50']];
  const HAIR = ['#4a3020', '#6a4a2c', '#8a6a3c', '#3a2a1e', '#a07a44', '#b49a68'];
  const folk = (i, o = {}) => ({jacket: TUNIC[i % 6][0], jacket2: TUNIC[i % 6][1], trousers: ['#5a4634', '#4a3e30', '#6a5640'][i % 3], hat: 'none', hair: HAIR[i % 6], beard: i % 6 === 1 ? '#6a4a2c' : undefined, vest: i % 2 ? '#6b5a3c' : null, skin: ['#e2b08a', '#d29a74', '#c08560', '#e8bd98'][i % 4], seed: 200 + i, sleeves: 'rolled', ...o});
  const worker = (i, pos, action, target, tool, o) => { const c = person(folk(i, o), [pos[0], 0, pos[1]]); c.state.action = action; c.state.target = target; if (tool) c.state.tool = tool; return c; };
  const T3 = (x, z, y = 1) => V3(x, gy(x, z) + y, z);
  const wood = mats.BARK2;

  // a sarsen: lumpy sandstone with rounded corners; origin at the middle of its base
  const sarsen = (w, h, d, seed) => { const g = new THREE.BoxGeometry(w, h, d, 8, 12, 5), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const ax = Math.abs(x) / (w / 2), ay = Math.abs(y) / (h / 2), az = Math.abs(z) / (d / 2);
      const f = 1 - 0.13 * Math.max(0, Math.min(1, (ax + ay + az - 1.9) / 1.1)), n = 1 + Math.sin(x * 2.3 + seed) * Math.cos(y * 1.9 + z * 1.4) * 0.06 + Math.sin(y * 4.1 + seed * 2) * 0.025;
      p.setXYZ(i, x * f * n, y * (1 - 0.04 * Math.max(0, ax + az - 1.4)), z * f * n); }
    g.computeVertexNormals(); g.translate(0, h / 2, 0); const m = new THREE.Mesh(g, mats.STONE); m.castShadow = m.receiveShadow = true; return m; };
  const ropeSeg = (r = 0.03, color = '#b89a6a') => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 6), new THREE.MeshStandardMaterial({color, roughness: 0.95})); m.castShadow = true; root.add(m);
    const UP = V3(0, 1, 0), d = V3(0, 0, 0); return (a, b) => { d.copy(b).sub(a); const L = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.set(1, L, 1); }; };
  const log = (len, r) => M(C(r, r, len, 10), wood, [0, 0, 0], [Math.PI / 2, 0, 0], {hull: 0, edges: false});
  const walkAlong = (c, fn, spd = 0.7) => anim.push((t) => { const [x, z] = fn(t), [x2, z2] = fn(t + 0.05); c.root.position.set(x, gy(x, z), z); c.state.walking = spd; c.state.target = V3(x + (x2 - x) * 40, 1, z + (z2 - z) * 40); });

  const gate = (n0, c0, t0, t1) => { const objs = [...chars0().slice(c0), ...root.children.slice(n0)].map((o) => (o.root || o)); anim.push((t) => { const v = t > t0 && t < t1; objs.forEach((o) => { o.visible = v; }); }); };
  const chars0 = () => X.chars; let n0 = root.children.length, c0 = X.chars.length;
  // ===== 0: stone hole, digging with antler picks, baskets of chalk =====
  { const H = HOLES[0], hx = H[0], hz = H[1], hy = gy(hx, hz);
    // chalk rubble rim and the spoil heap
    const chalk = toon('#bdb59f', {rough: 1}); const rim = new THREE.Mesh(new THREE.RingGeometry(H[2] * 0.95, H[2] * 1.6, 24), chalk); rim.rotation.x = -Math.PI / 2; rim.position.set(hx, hy + 0.06, hz); rim.receiveShadow = true; root.add(rim);
    const dark = new THREE.Mesh(new THREE.CircleGeometry(H[2] * 0.9, 20), toon('#3a3226', {rough: 1})); dark.rotation.x = -Math.PI / 2; dark.position.set(hx, hy - H[3] + 0.03, hz); root.add(dark);
    const hx2 = hx + 5.2, hz2 = hz + 3.4; const mound = M(new THREE.SphereGeometry(2.3, 16, 10), chalk, [hx2, gy(hx2, hz2) - 0.5, hz2], [0, 0, 0], {hull: 0, edges: false}); mound.scale.set(1.5, 0.75, 1.2); mound.castShadow = mound.receiveShadow = true; root.add(mound);
    { const r = rng(88), im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({color: '#cfc7b2', roughness: 0.95, flatShading: true}), 120), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V3(0, 0, 0), s = V3(1, 1, 1);
      for (let i = 0; i < 120; i++) { const a = r() * 6.28, d = r() * 3.4; const x = hx2 + Math.cos(a) * d * 1.3, z = hz2 + Math.sin(a) * d; const sz = 0.05 + r() * 0.14; p.set(x, gy(x, z) + 0.05 + Math.max(0, 1.6 - d) * 0.3, z); e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e); s.set(sz, sz * 0.7, sz); im.setMatrixAt(i, m4.compose(p, q, s)); }
      im.castShadow = true; root.add(im); }
    // marking stakes with cord
    for (const [dx, dz] of [[-3.6, -3.2], [4.0, -3.4], [-3.4, 3.6]]) root.add(M(C(0.03, 0.04, 1.1, 6), wood, [hx + dx, gy(hx + dx, hz + dz) + 0.5, hz + dz], [0.1, 0, 0.05], {hull: 0, edges: false}));
    const tgt = T3(hx, hz, 0.4);
    const pk1 = worker(0, [hx - 1.9, hz - 1.1], 'pick', T3(hx, hz, 0.2)); const pk2 = worker(1, [hx + 2.0, hz - 0.9], 'pick', T3(hx, hz, 0.2)); pk2.ph = 0.45;
    for (const [c, sx] of [[pk1, -0.4], [pk2, 0.4]]) fx.strike(c, {rate: 1 / 1.7, at: 0.62, hand: 1, target: V3(hx + sx, hy + 0.1, hz - 0.2), gy: hy, colors: ['#efe8d6', '#d9cfb4', '#c8bda0'], n: 14, life: 1.0});
    const sh1 = worker(2, [hx - 2.1, hz + 1.5], 'dig', tgt); const sh2 = worker(3, [hx + 1.6, hz + 2.0], 'dig', tgt); sh2.ph = 0.4;
    for (const c of [sh1, sh2]) { const spoil = V3(hx2, gy(hx2, hz2) + 0.9, hz2); fx.toss(c, {rate: 1 / 2.4, at: 0.8, hand: 1, target: spoil, colors: ['#efe8d6', '#d9cfb4'], n: 12}); fx.strike(c, {rate: 1 / 2.4, at: 0.12, hand: 1, target: V3(hx, hy, hz), gy: hy, colors: ['#efe8d6', '#d9cfb4'], n: 5, life: 0.8}); }
    // two basket carriers shuttle between the hole and the heap
    for (const [i, off] of [[4, 0], [5, 0.5]]) { const c = worker(i, [hx, hz + 2.4], 'bucket', V3(hx2, 0, hz2)); c.state.tool = 'bucket';
      walkAlong(c, (t) => { const u = ((t * 0.16 + off) % 1), k = u < 0.5 ? u * 2 : 2 - u * 2, e2 = k * k * (3 - 2 * k); return [hx + 1.3 + (hx2 - 2.0 - hx - 1.3) * e2, hz + 2.6 + (hz2 - 0.8 - hz - 2.6) * e2]; }, 0.6); }
    // the elder who counts the steps of the circle
    const el = worker(1, [hx - 4.6, hz + 3.4], 'explain', T3(hx, hz, 1.4), 'pointer', {beard: '#cfc9bd', hair: '#cfc9bd', jacket: '#7b3a2c', jacket2: '#5e2b21'}); el.ph = 0.2;
    // wicker baskets and antler picks lying about
    const r = rng(15); for (let i = 0; i < 4; i++) { const x = hx - 6 + r() * 4, z = hz + 5 + r() * 2; root.add(M(C(0.28, 0.2, 0.34, 12), toon('#b08a52', {rough: 1}), [x, gy(x, z) + 0.17, z], [0, 0, 0], {hull: 0, edges: false})); }
    // a round thatched hut on the downs behind
    { const g = new THREE.Group(), hx0 = -24, hz0 = -34; g.position.set(hx0, gy(hx0, hz0), hz0); g.add(M(C(3.2, 3.4, 2.0, 18), toon('#8a7050', {rough: 1}), [0, 1, 0], [0, 0, 0], {hull: 0, edges: false})); g.add(M(new THREE.ConeGeometry(4.2, 3.6, 18), toon('#a89058', {rough: 1}), [0, 3.7, 0], [0, 0, 0], {hull: 0, edges: false})); g.add(M(B(1.0, 1.5, 0.2), toon('#2a2018'), [0, 0.8, 3.3], [0, 0, 0], {hull: 0, edges: false})); root.add(g); } }

  gate(n0, c0, -1, st(1) + 0.8); n0 = root.children.length; c0 = X.chars.length;
  // ===== 1: dragging a sarsen on a sledge over timber rollers =====
  { const ZT = (x) => A.trackAt(x), XS = (t) => 24 - 0.85 * Math.max(0, t - st(1)) + (t < st(1) ? 0.85 * 0 : 0);
    const g = new THREE.Group(); root.add(g); const rock = sarsen(4.6, 1.5, 2.0, 7); rock.position.y = 0.52; g.add(rock);
    for (const s of [-0.7, 0.7]) { const rn = M(C(0.14, 0.14, 5.6, 10), wood, [0, 0.22, s], [0, 0, Math.PI / 2], {hull: 0, edges: false}); g.add(rn); }
    for (const x of [-1.9, -0.6, 0.7, 1.9]) g.add(M(B(0.2, 0.18, 1.9), wood, [x, 0.4, 0], [0, 0, 0], {hull: 0, edges: false}));
    anim.push((t) => { const x = XS(t), z = ZT(x); g.position.set(x, gy(x, z) + 0.28, z); });
    // rollers lie on the ground; those under or just ahead of the sledge show
    const logs = []; for (let k = 0; k < 34; k++) { const l = log(2.5, 0.15); root.add(l); logs.push(l); }
    anim.push((t) => { const xs = XS(t); logs.forEach((l, k) => { const x = 6 + k * 1.15, z = ZT(x); l.visible = x < xs + 2.6 && x > xs - 5.2; l.position.set(x, gy(x, z) + 0.15, z); }); });
    // the hauling gang: two files of pullers on ropes, walking backwards-leaning
    const ropeEnds = [];
    for (let k = 0; k < 14; k++) { const side = k % 2 ? 1 : -1, row = Math.floor(k / 2); const off = 3.5 + row * 1.45; const c = worker(k + 2, [20 - off, ZT(20 - off) + side * 1.0], 'pull', V3(0, 0, 0)); c.ph = (k * 0.173) % 1;
      anim.push((t) => { const x = XS(t) - off, z = ZT(x) + side * 1.05 + Math.sin(k) * 0.12; c.root.position.set(x, gy(x, z), z); c.state.walking = 0.5; c.state.target = V3(x - 8, 1, z); });
      fx.rope(c, (t) => V3(XS(t) - 2.4, gy(XS(t), ZT(XS(t))) + 0.55, ZT(XS(t) - 2.4) + side * 0.25), {hand: 1}); }
    // log carriers: lift the rear roller and run it to the front
    for (const [i, ph0] of [[16, 0], [17, 0.5]]) { const c = worker(i, [10, -16], 'bucket', V3(0, 0, 0)); c.state.tool = 'none'; const lg = log(2.2, 0.14); root.add(lg);
      const P = 5.5;
      anim.push((t) => { const u = ((t / P) + ph0) % 1, xs = XS(t); let x, z, carry = false;
        if (u < 0.6) { const q = u / 0.6; x = xs + 2.8 - (xs + 2.8 - (xs - 4.4)) * ease(q); z = ZT(x) - 1.7; carry = true; } else { const q = (u - 0.6) / 0.4; x = xs - 4.4 + 7.2 * ease(q); z = ZT(x) - 2.6; }
        c.root.position.set(x, gy(x, z), z); c.state.walking = 0.8; c.state.target = V3(x + (carry ? -8 : 8), 1, z);
        lg.visible = carry; if (carry) { const hp = V3(0, 0, 0); c.handPos(1, hp); lg.position.copy(hp).add(V3(0, 0.05, 0)); } }); }
    const boss = worker(1, [XS(st(1)) - 2, ZT(20) - 3.4], 'explain', V3(0, 0, 0), 'pointer', {beard: '#cfc9bd', hair: '#cfc9bd', jacket: '#7b3a2c', jacket2: '#5e2b21'});
    anim.push((t) => { const x = XS(t) - 1.2, z = ZT(x) + 3.2; boss.root.position.set(x, gy(x, z), z); boss.state.walking = 0.45; boss.state.target = V3(x - 6, 1, z); }); }

  gate(n0, c0, st(1) - 1, st(2) + 0.4); n0 = root.children.length; c0 = X.chars.length;
  // ===== 2: raising the stone with ropes, levers and an A-frame =====
  const P = HOLES[1], PX = P[0], PZ = P[1], PY = gy(PX, PZ), SL = UPH;
  const tipAt = (th) => V3(PX + 0.6 * (1 - ramp(th, 0.9, 1.5)) + Math.cos(th) * SL, PY + 0.05 + Math.sin(th) * SL, PZ);
  const thetaAt = (t) => 0.17 + (Math.PI / 2 - 0.17) * ease(ramp(t, st(2) + 0.2, en(2) - 0.1));
  { const stone = sarsen(2.1, UPH, 1.1, 3); root.add(stone); stone.rotation.order = 'ZYX';
    anim.push((t) => { const th = thetaAt(t), k = ramp(th, 0.5, 1.5), bx = PX + 0.9 * (1 - k), by = PY + 0.05 - (BURY + 0.05) * k; stone.position.set(bx, by, PZ); stone.rotation.set(0, 0, -(Math.PI / 2 - th)); stone.visible = t < st(3) - 0.6; });
    // pit details: stop-board and planks, timber cribbing under the tilted stone
    root.add(M(B(0.3, 2.0, 2.2), wood, [PX - 0.9, PY - 0.8, PZ], [0, 0, 0], {hull: 0, edges: false}));
    for (let i = 0; i < 3; i++) root.add(M(B(2.4, 0.22, 0.4), wood, [PX + 3.5 + i * 0.1, PY + 0.12 + i * 0.22, PZ + (i - 1) * 0.7], [0, 0, 0], {hull: 0, edges: false}));
    // A-frame
    const apex = V3(PX - 0.2, PY + 6.6, PZ);
    for (const s of [-1, 1]) { const foot = V3(PX + 0.5, PY, PZ + s * 2.3), d = apex.clone().sub(foot), L = d.length(); const m = M(C(0.12, 0.17, L, 8), wood, [0, 0, 0], [0, 0, 0], {hull: 0, edges: false}); m.position.copy(foot).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); root.add(m); }
    root.add(M(B(0.14, 0.14, 2.3), wood, [PX + 0.2, PY + 4.0, PZ], [0, 0, 0], {hull: 0, edges: false}));
    const r1 = ropeSeg(0.05), r2 = ropeSeg(0.05);
    const pull = (t) => 5.4 * ease(ramp(t, st(2) + 0.2, en(2) - 0.1)), J = (t) => V3(PX - 4.0 - pull(t), gy(PX - 4 - pull(t), PZ) + 1.0, PZ);
    anim.push((t) => { r1(tipAt(thetaAt(t)).clone().add(V3(0, -0.2, 0)), apex); r2(apex, J(t)); });
    for (let k = 0; k < 8; k++) { const side = k % 2 ? 1 : -1, row = Math.floor(k / 2), c = worker(k + 6, [PX - 7 - row * 1.4, PZ + side], 'pull', V3(0, 0, 0)); c.ph = (k * 0.21) % 1;
      anim.push((t) => { const x = PX - 5.6 - row * 1.4 - pull(t), z = PZ + side * 0.8; c.root.position.set(x, gy(x, z), z); c.state.walking = t > st(2) + 0.2 && t < en(2) - 0.1 ? 0.5 : 0; c.state.target = V3(x - 8, 1, z); });
      fx.rope(c, (t) => J(t), {hand: 1}); }
    for (const s of [-1, 1]) { const c = worker(s > 0 ? 3 : 5, [PX + 2.6, PZ + s * 1.5], 'push', V3(PX, 0, PZ), 'crowbar'); c.ph = s > 0 ? 0 : 0.5;
      anim.push((t) => { const th = thetaAt(t); c.root.position.set(PX + 1.4 + Math.cos(th) * 1.6, gy(PX + 2.6, PZ), PZ + s * 1.5); c.state.target = V3(PX - 6, 1, PZ + s * 1.5); }); }
    worker(1, [PX + 2.6, PZ + 4.4], 'explain', T3(PX, PZ, 2.2), 'pointer', {beard: '#cfc9bd', hair: '#cfc9bd', jacket: '#7b3a2c', jacket2: '#5e2b21'}); }

  gate(n0, c0, st(2) - 1, st(3) - 0.6); n0 = root.children.length; c0 = X.chars.length;
  // ===== 3: the finished circle at sunrise =====
  { const grp = new THREE.Group(); root.add(grp); anim.push((t) => { grp.visible = t > st(3) - 0.6; });
    const up = (cx, cz, w, h, d, ry, seed, h0) => { const m = sarsen(w, h, d, seed); m.position.set(cx, gy(cx, cz) - BURY, cz); m.rotation.y = ry; grp.add(m); };
    const N = 30; for (let i = 0; i < N; i++) { const a = A0 + i * (Math.PI * 2 / N); if (i % 9 === 5) continue; up(Math.cos(a) * RING, Math.sin(a) * RING, 2.1, UPH, 1.1, -a - Math.PI / 2, 3 + (i % 5)); }
    for (let i = 0; i < N; i++) { if (i % 7 === 3 || i % 9 === 5 || (i + 1) % 9 === 5) continue; const a0 = A0 + i * (Math.PI * 2 / N), a1 = a0 + Math.PI * 2 / N, am = (a0 + a1) / 2; const lm = sarsen(3.5, 0.85, 1.1, 20 + i); lm.position.set(Math.cos(am) * (RING - 0.0), gy(0, 0) + UPH - BURY - 0.02, Math.sin(am) * RING); lm.rotation.y = -am - Math.PI / 2; grp.add(lm); }
    for (const ca of [5.71, 5.09, 6.33]) { for (const s of [-1, 1]) { const rr = 8, x = Math.cos(ca) * rr - Math.sin(ca) * s * 1.35, z = Math.sin(ca) * rr + Math.cos(ca) * s * 1.35; const m = sarsen(2.3, 7.4, 1.4, 40 + s); m.position.set(x, gy(x, z) - BURY, z); m.rotation.y = -ca - Math.PI / 2; grp.add(m); }
      const lm = sarsen(4.6, 0.95, 1.4, 50); lm.position.set(Math.cos(ca) * 8, 7.4 - BURY - 0.02, Math.sin(ca) * 8); lm.rotation.y = -ca - Math.PI / 2; grp.add(lm); }
    // the heel stone and the builders celebrating among the uprights
    const hs = sarsen(1.8, 4.6, 1.5, 61); hs.position.set(-30, gy(-30, 32) - 1.2, 32); hs.rotation.y = 0.4; grp.add(hs);
    const cel = [[3.5, -4.5], [-2.2, -6.2], [6.2, 0.8], [-5.4, 1.6], [1.2, 5.0]]; cel.forEach(([x, z], i) => { const c = worker(i + 8, [x, z], i % 2 ? 'cheer' : 'wave', V3(x - 8, 1, z + 8)); c.ph = i * 0.31; anim.push((t) => { c.root.visible = t > st(3) - 0.6; }); }); }
  return {holds};

  function holds(Sx, chain) {
    return chain([{t: 0, h: 1.2, p: [-3, 0.5, -6], l: [8, 1.5, 10], r: 0.01}], [
      [3.0, [5.4, 1.5, 2.8], [10.5, 0.9, 9.8], 0, 1.4],
      [4.9, [14.6, 1.8, 6.0], [10.2, 1.0, 10.0]],
      [6.9, [6.4, 1.8, 15.2], [11.0, 0.9, 9.6]],
      [9.6, [16, 1.4, -8.5], [22, 1.0, -16.5], 0, 1.2],
      [12.1, [11.5, 1.2, -11.5], [19, 1.2, -16.4]],
      [14.5, [-6, 1.7, 12.5], [-12.6, 2.4, 4], 0, 1.3],
      [16.6, [-22, 1.8, 10.5], [-13.5, 3.4, 4]],
      [18.2, [15.5, 1.0, -9.5], [8, 2.6, -5.5], 0, 1.3],
      [S[S.length - 1].end + 1.0, [12, 9, -30], [0, 2.8, 2], 0, 2.5],
    ]);
  }
}
