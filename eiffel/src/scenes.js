// Stations of the story. Every station is a pure function of time (frames render out of order).
import * as THREE from 'three';
import {M, B, C, toon, painted, MAT, textTex, rng, banner, paintTex, barrel, crate} from './kit.js';
import {wheelbarrow} from './props.js';
import {wordTime, ramp, ease} from './timing.js';
import {holds2} from './scenes2.js';

export function buildScenes(X) {
  const {root, anim, person, fx, V3, mats, PITS, tree} = X;
  const W1 = {jacket: '#a77a4e', jacket2: '#85603c', trousers: '#4b4a52', hat: 'cap', hatColor: '#3d3a3e', tie: null, vest: '#6f6a58'}, W2 = {jacket: '#5d7388', jacket2: '#47596b', trousers: '#5a4a3e', hat: 'cap', hatColor: '#6a5a46', tie: null, vest: '#8a7a5a'},
    W3 = {jacket: '#7b7467', jacket2: '#615b50', trousers: '#44413f', hat: 'beret', hatColor: '#2f3a44', tie: null, vest: '#a2896a'}, W4 = {jacket: '#b0b4aa', jacket2: '#8e9288', trousers: '#4a4650', hat: 'cap', hatColor: '#5a3f34', tie: null, apron: '#c9c3b0'};
  const SUIT = {jacket: '#33343c', jacket2: '#26272e', trousers: '#2b2b32', hat: 'bowler', hatColor: '#26242a', shirt: '#f6f1e4', sleeves: 'long'};
  const worker = (o, seed, pos, action, target, speedK = 1) => { const c = person({...o, seed, sleeves: 'rolled', speed: speedK}, pos); c.state.action = action; c.state.target = target; return c; };
  const CLAYS = ['#7b6650', '#6a5744', '#96816a'];
  const tfx = (c, p) => ({rate: c.state ? 1 : 1, p});

  // ===== S1: the first pit: diggers, pickers, barrow men on a plank ramp, a surveyor =====
  const P = PITS[0], FL = -P.h;
  // ramp: an earth wedge left in the east end of the pit, planked on top, rising from the floor to the lip
  const rx0 = P.x + 0.5, rx1 = P.x + P.w / 2, rz = P.z + 3.2, ry0 = FL, ry1 = 0, slope = (ry1 - ry0) / (rx1 - rx0), RW = 3.0;
  const rampY = (x) => Math.max(ry0, Math.min(ry1, ry0 + (x - rx0) * slope));
  { const sh = new THREE.Shape(); sh.moveTo(rx0, FL); sh.lineTo(rx1 + 0.3, FL); sh.lineTo(rx1 + 0.3, 0); sh.lineTo(rx1, 0); sh.lineTo(rx0, FL + 0.02);
    const eg = new THREE.ExtrudeGeometry(sh, {depth: RW, bevelEnabled: false}); const em = new THREE.Mesh(eg, mats.CLAY); em.position.z = rz - RW / 2; em.castShadow = em.receiveShadow = true; root.add(em);
    const L = Math.hypot(rx1 - rx0, ry1 - ry0), a = Math.atan2(ry1 - ry0, rx1 - rx0); const g = new THREE.Group(); g.position.set((rx0 + rx1) / 2, (ry0 + ry1) / 2 + 0.05, rz); g.rotation.z = a;
    for (let i = 0; i < Math.floor(L / 0.34); i++) g.add(M(B(0.32, 0.06, 1.3), i % 2 ? mats.PLANK : mats.TIMBER, [-L / 2 + 0.18 + i * 0.34, 0, 0], [0, 0, 0], {hull: 0.005, edges: false}));
    root.add(g); }
  // shoring on the north and west walls: posts, boards, cross struts
  { const hz = P.d / 2, hx = P.w / 2, ins = 0.55;
    for (let k = 0; k < 5; k++) { const x = P.x - hx + 1.4 + k * 3.0; root.add(M(B(0.22, P.h + 0.4, 0.22), mats.TIMBER, [x, -P.h / 2 + 0.2, P.z - hz + ins * 0.99 - 0.02 + 0.0], [0.12, 0, 0], {hull: 0.012, edges: false})); }
    for (let y = -0.9; y > -P.h; y -= 1.2) root.add(M(B(P.w - 1.4, 0.2, 0.08), mats.PLANK, [P.x, y, P.z - hz + (0.55 * -y / P.h) + 0.02], [0.12, 0, 0], {hull: 0.01, edges: false}));
    // (no cross struts: the pit stays open for the camera)
  }
  // spoil heap at the lip, stakes with string around the pit
  { const hp = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.2, 14, 3), mats.CLAY); hp.position.set(P.x + P.w / 2 + 3.6, 1.0, rz + 0.2); hp.scale.set(1.3, 1, 1.0); hp.castShadow = hp.receiveShadow = true; root.add(hp);
    const r = rng(4); for (let i = 0; i < 40; i++) { const s = 0.1 + r() * 0.22; const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), toon(['#8c7a64', '#a89880', '#6f6252'][i % 3])); const a = r() * 6.28, d = r() * 3.2; rk.position.set(P.x + P.w / 2 + 3.6 + Math.cos(a) * d * 1.2, 0.4 + (1 - d / 3.4) * 1.5 + s * 0.3, rz + 0.2 + Math.sin(a) * d * 0.9); rk.castShadow = true; root.add(rk); } }
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { root.add(M(B(0.07, 1.3, 0.07), mats.TIMBER, [P.x + x * (P.w / 2 + 1.2), 0.65, P.z + z * (P.d / 2 + 1.2)], [0, 0, 0], {hull: 0.01, edges: false})); }
  // loading barrow on the floor, filled by the diggers
  const loadB = wheelbarrow(3, '#a07848'); loadB.position.set(P.x - 6.5, FL, P.z + 2.4); loadB.rotation.y = 2.9; root.add(loadB);
  const tgtLoad = V3(P.x - 6.5, FL + 0.8, P.z + 2.4);
  // diggers (throw earth into the barrow) and pickers (break the clay face)
  const dig1 = worker(W1, 11, [P.x - 4.4, FL, P.z + 0.6], 'dig', tgtLoad); dig1.ph = 0.0; fx.toss(dig1, {rate: 1 / 2.4, at: 0.8, hand: 1, target: tgtLoad, colors: CLAYS}); fx.strike(dig1, {rate: 1 / 2.4, at: 0.12, hand: 1, target: V3(P.x - 3.2, FL, P.z + 0.4), gy: FL, colors: CLAYS, n: 5, life: 0.8});
  const dig2 = worker(W2, 12, [P.x - 8.4, FL, P.z + 0.2], 'dig', tgtLoad); dig2.ph = 0.37; fx.toss(dig2, {rate: 1 / 2.4, at: 0.8, hand: 1, target: tgtLoad, colors: CLAYS}); fx.strike(dig2, {rate: 1 / 2.4, at: 0.12, hand: 1, target: V3(P.x - 7.2, FL, P.z + 0.2), gy: FL, colors: CLAYS, n: 5, life: 0.8});
  const pk1 = worker(W3, 13, [P.x - 1.0, FL, P.z - P.d / 2 + 1.5], 'pick', V3(P.x - 1.0, FL + 1.0, P.z - P.d / 2 + 0.1)); fx.strike(pk1, {rate: 1 / 1.7, at: 0.62, hand: 1, target: V3(P.x - 1.0, FL + 0.7, P.z - P.d / 2 + 0.2), gy: FL, colors: CLAYS, n: 12});
  const pk2 = worker(W1, 14, [P.x + 2.2, FL, P.z - P.d / 2 + 1.6], 'pick', V3(P.x + 2.2, FL + 1.2, P.z - P.d / 2 + 0.1)); pk2.ph = 0.45; fx.strike(pk2, {rate: 1 / 1.7, at: 0.62, hand: 1, target: V3(P.x + 2.2, FL + 0.9, P.z - P.d / 2 + 0.2), gy: FL, colors: CLAYS, n: 8});
  // barrow men: load at the floor, push up the ramp, dump on the heap, come back
  const HEAP = [P.x + P.w / 2 + 2.6, rz], LOAD = [P.x - 4.6, rz];
  const barrowMan = (opts, seed, off) => {
    const c = worker(opts, seed, [0, 0, 0], 'push', V3(0, 0, 0)); const bw = wheelbarrow(seed, '#a07848'); const pv = new THREE.Group(); pv.rotation.order = 'YXZ'; pv.add(bw); bw.position.set(-0.75, 0, 0); root.add(pv); const fill = bw.children[1];
    const up = (HEAP[0] - LOAD[0]) / 1.5, down = (HEAP[0] - LOAD[0]) / 2.0, T1 = 3.0, T2 = 1.4, PER = T1 + up + T2 + down;
    anim.push((t) => {
      const u = (((t + off) % PER) + PER) % PER; let x, z, dir, walking = 0, full = true;
      if (u < T1) { x = LOAD[0]; z = LOAD[1] + 0.0; dir = 1; full = u > 1.6; c.state.action = 'idle'; }   // wait while the diggers fill the barrow
      else if (u < T1 + up) { const k = (u - T1) / up; x = LOAD[0] + (HEAP[0] - LOAD[0]) * k; dir = 1; walking = 1; c.state.action = 'push'; }
      else if (u < T1 + up + T2) { x = HEAP[0]; dir = 1; full = false; c.state.action = 'idle'; }
      else { const k = (u - T1 - up - T2) / down; x = HEAP[0] - (HEAP[0] - LOAD[0]) * k; dir = -1; full = false; walking = 1; c.state.action = 'push'; }
      z = rz;
      const y = rampY(x), a = Math.atan(slope) * (x > rx0 && x < rx1 ? 1 : 0);
      c.root.position.set(x, y, z); c.state.walking = walking; c.state.workK = walking ? 1 : 0;
      c.state.target = V3(x + dir * 5, y, z);
      const dumpK = (u >= T1 + up && u < T1 + up + T2) ? Math.sin(Math.min(1, (u - T1 - up) / T2) * Math.PI) : 0;   // tip the barrow forward over the heap
      const xw = x + dir * 1.8, yw = rampY(xw), sa = Math.atan((rampY(xw + 0.4) - rampY(xw - 0.4)) / 0.8);   // the wheel rides on the ramp surface itself
      pv.position.set(xw, yw + 0.03, z); pv.rotation.set(0, dir > 0 ? 0 : Math.PI, 0); pv.rotation.z = (dir > 0 ? sa : -sa) - dumpK * 0.7;
      fill.visible = full && !(dumpK > 0.55);
    });
    return c; };
  { const b1 = barrowMan(W2, 21, 1.2), b2 = barrowMan(W3, 22, 13.5);
    for (const [bm, off] of [[b1, 1.2], [b2, 13.5]]) { bm.ph = off / 25.6; fx.toss(bm, {rate: 1 / 25.6, at: (3.0 + (HEAP[0] - LOAD[0]) / 1.5 + 0.5) / 25.6, hand: 1, target: V3(HEAP[0] + 1.2, 0.4, rz), colors: CLAYS, n: 16, flight: 0.5}); } }
  // foreman on the lip and the surveyor with his theodolite
  worker({...SUIT, hat: 'top', hatColor: '#2a272c', beard: '#3a3430', seed: 5}, 31, [P.x + 4.0, 0, P.z - P.d / 2 - 1.1], 'draw', V3(P.x + 2, 0, P.z - 2));
  { const sx = P.x + 11.0, sz = P.z - P.d / 2 - 2.4; const tg = new THREE.Group(); tg.position.set(sx, 0, sz);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; tg.add(M(C(0.022, 0.03, 1.35, 6), mats.TIMBER, [Math.cos(a) * 0.38, 0.62, Math.sin(a) * 0.38], [Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28], {hull: 0.006, edges: false})); }
    tg.add(M(C(0.1, 0.1, 0.06, 12), mats.IRON2, [0, 1.3, 0], [0, 0, 0], {hull: 0.006, edges: false}));
    tg.add(M(C(0.07, 0.09, 0.22, 12), mats.BRASS, [0, 1.45, 0], [0, 0, 0], {hull: 0.006, edges: false}));
    tg.add(M(C(0.045, 0.045, 0.34, 10), mats.BRASS, [0.1, 1.55, 0], [0, 0, Math.PI / 2 + 0.12], {hull: 0.006, edges: false}));
    root.add(tg);
    const sv = worker({...SUIT, hat: 'bowler', seed: 7}, 32, [sx - 0.1, 0, sz + 0.55], 'look', V3(sx - 40, 0, sz)); sv.state.tool = 'none'; }
  // the floor of the pit: puddles, stones, a ladder, buckets, tools left lying around
  { const pud = new THREE.MeshPhysicalMaterial({color: '#4d4a40', roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2});
    for (const [dx, dz, s] of [[-2.0, -1.4, 1.5], [-9.2, 3.8, 1.1], [1.0, 3.6, 0.9], [-6.0, -3.0, 1.2]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(s, 24), pud); m.rotation.x = -Math.PI / 2; m.position.set(P.x + dx, FL + 0.035, P.z + dz); m.scale.set(1.5, 1, 1); root.add(m); }
    const r = rng(9); for (let i = 0; i < 50; i++) { const s = 0.04 + r() * 0.12; const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), toon(['#8c7a64', '#a89880', '#6f6252', '#b3a68e'][i % 4], {rough: 0.95})); rk.position.set(P.x - 9 + r() * 17, FL + s * 0.4, P.z - 6 + r() * 12); rk.rotation.set(r() * 3, r() * 3, 0); rk.scale.y = 0.6; rk.castShadow = true; root.add(rk); }
    const ld = new THREE.Group(); for (const z of [-0.22, 0.22]) ld.add(M(B(0.06, 4.9, 0.06), mats.TIMBER, [0, 2.45, z], [0, 0, 0], {hull: 0.008, edges: false})); for (let k = 0; k < 14; k++) ld.add(M(B(0.05, 0.05, 0.46), mats.TIMBER, [0, 0.3 + k * 0.34, 0], [0, 0, 0], {hull: 0, edges: false}));
    ld.position.set(P.x - P.w / 2 + 0.9, FL, P.z - 1.0); ld.rotation.z = 0.2; root.add(ld);
    for (const [dx, dz, a] of [[-3.0, -2.2, 0.4], [-7.5, -3.6, 2.0]]) { const b = M(C(0.18, 0.14, 0.32, 10), mats.IRON2, [P.x + dx, FL + 0.16, P.z + dz], [0, 0, 0], {hull: 0.01, edges: false}); root.add(b); }
    for (let i = 0; i < 3; i++) root.add(M(B(2.6, 0.06, 0.26), mats.PLANK, [P.x - 7.6 + i * 0.1, FL + 0.05 + i * 0.07, P.z - 4.8 + i * 0.28], [0, 0.05 * i, 0], {hull: 0.006, edges: false})); }
  // barrels, planks and a handcart near the works
  for (let i = 0; i < 3; i++) { const b = barrel(i + 4); b.position.set(P.x - 11.5 + i * 0.7, 0, P.z + 7.5 + (i % 2) * 0.6); root.add(b); }
  for (let i = 0; i < 2; i++) { const c2 = crate(null, {s: 0.85, seed: 8 + i}); c2.position.set(P.x - 12.2, 0, P.z + 9 - i * 1.0); c2.rotation.y = i * 0.5; root.add(c2); }

  // ===== S2/S3: the great drawing, Eiffel and his engineers =====
  const BX = 0, BZ = 52, BWd = 3.7, BHt = 5.8, B0 = 0.5;
  { const tex = paintTex('#1d4a86', {seed: 77, w: 1024, h: 1600, wear: 0.5, draw: (g, w, h) => {
      g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1.5; for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      const base = h - 170, sc = 1130 / 300; g.strokeStyle = '#f3f6fb'; g.fillStyle = '#f3f6fb'; g.lineWidth = 3; g.font = 'bold 26px Georgia'; g.textAlign = 'left';
      for (let m = 0; m <= 300; m += 50) { const y = base - m * sc; g.beginPath(); g.moveTo(60, y); g.lineTo(w - 40, y); g.globalAlpha = 0.28; g.stroke(); g.globalAlpha = 1; g.fillText(m + ' m', 64, y - 6); }
      g.lineWidth = 4; g.beginPath(); g.moveTo(40, base); g.lineTo(w - 30, base); g.stroke();
      g.textAlign = 'center'; g.font = 'bold 54px Georgia'; g.fillText('TINGGI MENARA', w / 2, 66); g.font = 'bold 30px Georgia'; g.fillStyle = '#9cc4f0'; g.fillText('Dibandingkan dengan bangunan terkenal', w / 2, 108);
      g.fillStyle = '#f3f6fb'; g.lineWidth = 3.5;
      const label = (x, name, hm, hi) => { g.font = 'bold 30px Georgia'; g.fillStyle = hi ? '#ffd23a' : '#f3f6fb'; g.fillText(name, x, base + 44); g.font = 'bold 40px Georgia'; g.fillText(hm + ' m', x, base + 92); g.fillStyle = '#f3f6fb'; };
      // Notre-Dame: two squat towers
      { const x = 190; g.strokeRect(x - 52, base - 69 * sc, 36, 69 * sc); g.strokeRect(x + 16, base - 69 * sc, 36, 69 * sc); g.strokeRect(x - 16, base - 48 * sc, 32, 48 * sc); g.beginPath(); g.moveTo(x - 6, base - 48 * sc); g.lineTo(x, base - 96 * sc); g.lineTo(x + 6, base - 48 * sc); g.stroke(); label(x, 'Notre-Dame', 69); }
      // Cologne cathedral: two spires
      { const x = 400; for (const dx of [-30, 30]) { g.beginPath(); g.moveTo(x + dx - 20, base); g.lineTo(x + dx - 16, base - 90 * sc); g.lineTo(x + dx, base - 157 * sc); g.lineTo(x + dx + 16, base - 90 * sc); g.lineTo(x + dx + 20, base); g.stroke(); } g.strokeRect(x - 12, base - 40 * sc, 24, 40 * sc); label(x, 'Katedral Cologne', 157); }
      // Washington monument: slender obelisk
      { const x = 590; g.beginPath(); g.moveTo(x - 16, base); g.lineTo(x - 9, base - 152 * sc); g.lineTo(x, base - 169 * sc); g.lineTo(x + 9, base - 152 * sc); g.lineTo(x + 16, base); g.stroke(); label(x, 'Monumen Washington', 169); }
      // the tower: four legs, arch, platforms, lattice (highlighted)
      { const x = 810, H = 300 * sc; g.strokeStyle = '#ffd23a'; g.lineWidth = 4.5;
        const half = (y) => 98 * Math.pow(1 - (y / H), 1.9) + 6; // half-width at height y above base
        g.beginPath(); for (let y = 0; y <= H; y += 6) { const hw = half(y); y === 0 ? g.moveTo(x - hw, base) : g.lineTo(x - hw, base - y); } g.stroke(); g.beginPath(); for (let y = 0; y <= H; y += 6) { const hw = half(y); y === 0 ? g.moveTo(x + hw, base) : g.lineTo(x + hw, base - y); } g.stroke();
        g.lineWidth = 2.2; for (let y = 0; y < H - 14; y += 22) { const a = half(y), b = half(y + 22); g.beginPath(); g.moveTo(x - a, base - y); g.lineTo(x + b, base - y - 22); g.moveTo(x + a, base - y); g.lineTo(x - b, base - y - 22); g.stroke(); }
        g.lineWidth = 4; for (const py of [57 * sc, 115 * sc, 276 * sc]) { const hw = half(py); g.beginPath(); g.moveTo(x - hw - 8, base - py); g.lineTo(x + hw + 8, base - py); g.stroke(); }
        g.beginPath(); g.arc(x, base - 0, 54, Math.PI, 0); g.stroke(); g.fillStyle = '#ffd23a'; g.font = 'bold 56px Georgia'; g.fillText('300 m', x, base - H - 24); label(x, 'Menara Eiffel', 300, true); }
    }});
    const board = M(B(BWd, BHt, 0.09), [toon('#8a7a5c'), toon('#8a7a5c'), toon('#8a7a5c'), toon('#8a7a5c'), toon('#fff', {map: tex, rough: 0.7}), toon('#8a7a5c')], [BX, B0 + BHt / 2, BZ], [0, 0, 0], {hull: 0.02, lw: 2});
    root.add(board);
    for (const sx of [-1, 1]) { root.add(M(B(0.14, B0 + BHt + 0.3, 0.14), mats.TIMBER, [BX + sx * (BWd / 2 + 0.1), (B0 + BHt + 0.3) / 2, BZ - 0.15], [0, 0, 0], {hull: 0.012, edges: false})); root.add(M(B(0.12, 0.12, 1.6), mats.TIMBER, [BX + sx * (BWd / 2 + 0.1), 0.1, BZ - 0.7], [0, 0, 0], {hull: 0.01, edges: false})); root.add(M(B(0.1, 2.6, 0.1), mats.TIMBER, [BX + sx * (BWd / 2 + 0.1), 1.2, BZ - 1.2], [0.45 * sx * 0, -0.0, 0], {hull: 0, edges: false})); }
    root.add(M(B(BWd + 0.5, 0.12, 0.2), mats.TIMBER, [BX, B0 + BHt + 0.2, BZ - 0.1], [0, 0, 0], {hull: 0.012, edges: false})); }
  // people at the drawing
  const EIF = person({...SUIT, hat: 'top', hatColor: '#26242a', beard: '#8c8680', hair: '#8c8680', seed: 41, sleeves: 'long', tie: '#6a2a2e', jacket: '#2f3038'}, [BX - 2.55, 0, BZ + 1.7]); EIF.state.action = 'explain'; EIF.state.target = V3(BX, 3.2, BZ);
  const ENG1 = person({...SUIT, hat: 'bowler', hatColor: '#3a3a42', seed: 42, jacket: '#5a4d44', jacket2: '#463b34', sleeves: 'long', tie: '#2a4a6a'}, [BX + 2.7, 0, BZ + 1.5]); ENG1.state.action = 'hold'; ENG1.state.target = V3(BX, 2.0, BZ);
  const ENG2 = person({...SUIT, hat: 'bowler', hatColor: '#2c2a30', seed: 43, jacket: '#3d4a52', jacket2: '#2f3a42', sleeves: 'long', tie: '#7a3a34', beard: '#4a3a2c'}, [BX + 4.5, 0, BZ + 2.2]); ENG2.state.action = 'look'; ENG2.state.target = V3(BX, 2.0, BZ);
  // drafting table with a plan beside the board
  { const tb = new THREE.Group(); tb.position.set(BX - 5.6, 0, BZ + 1.4);
    tb.add(M(B(2.2, 0.08, 1.1), mats.PLANK, [0, 0.95, 0], [0.12, 0, 0], {hull: 0.01, edges: false}));
    const pap = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.9), toon('#fff', {map: paintTex('#e9e3d2', {seed: 91, w: 512, h: 256, draw: (g, w, h) => { g.strokeStyle = '#2d4a74'; g.lineWidth = 2; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(40 + i * 40, 230); g.lineTo(70 + i * 38, 40); g.stroke(); } g.beginPath(); g.moveTo(30, 220); g.lineTo(480, 220); g.stroke(); }}), rough: 0.9})); pap.rotation.x = -Math.PI / 2 + 0.12; pap.position.set(0, 1.0, 0); tb.add(pap);
    for (const sx of [-0.95, 0.95]) for (const sz of [-0.4, 0.4]) tb.add(M(B(0.09, 0.95, 0.09), mats.TIMBER, [sx, 0.47, sz], [0, 0, 0], {hull: 0.01, edges: false}));
    root.add(tb);
    const dr = person({...SUIT, hat: 'beret', hatColor: '#2f3a44', seed: 44, jacket: '#6a5a4a', jacket2: '#54473a', sleeves: 'rolled', tie: null, vest: '#8a7a5a'}, [BX - 5.6, 0, BZ + 2.4]); dr.state.action = 'draw'; dr.state.target = V3(BX - 5.6, 1.0, BZ + 1.4); }
  // banner of the Exposition and flags on the hoarding side
  { const bn = banner(['EXPOSITION UNIVERSELLE', 'PARIS 1889'], {w: 7.4, h: 1.5, pole: 4.4, bg: '#f3e8cc', fg: '#8c2f2a', seed: 52, size: [120, 100]}); bn.group.position.set(-10.5, 0, BZ - 5.0); bn.group.rotation.y = 0.35; root.add(bn.group); anim.push((t) => bn.wave(t));
    const flagTex = paintTex('#ffffff', {seed: 61, w: 192, h: 128, wear: 0.2, draw: (g, w, h) => { g.fillStyle = '#1f3c8c'; g.fillRect(0, 0, w / 3, h); g.fillStyle = '#ffffff'; g.fillRect(w / 3, 0, w / 3, h); g.fillStyle = '#d02a2a'; g.fillRect(2 * w / 3, 0, w / 3, h); }});
    for (const [fx0, fz] of [[7.5, BZ - 4.2], [10.5, BZ - 3.0]]) { root.add(M(C(0.05, 0.07, 7.6, 8), mats.IRON2, [fx0, 3.8, fz], [0, 0, 0], {hull: 0.01, edges: false})); const geo = new THREE.PlaneGeometry(2.2, 1.45, 14, 3); const fl = new THREE.Mesh(geo, toon('#fff', {map: flagTex, side: THREE.DoubleSide})); fl.position.set(fx0 + 1.1, 6.7, fz); fl.castShadow = true; root.add(fl); const base = geo.attributes.position.array.slice();
      anim.push((t) => { const a = geo.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const x = base[i] + 1.1; a[i + 2] = Math.sin(x * 2.4 - t * 3.4 + fx0) * 0.12 * (x / 2.2); } geo.attributes.position.needsUpdate = true; }); } }

  // ---------- camera holds (absolute times from the voice) ----------
  const holds = (S, chain) => {
    const st = (i) => S[i].start, en = (i) => S[i].end;
    const keys = chain([{t: 0, h: 1.0, p: [-36.5, 4.4, 43.5], l: [-31.0, -2.2, 28.5], r: 0.012}], [
      [3.3, [-28.5, -1.9, 33.8], [-34.0, -2.4, 29.4], 0, 1.5],                 // 0: first pit: down among the diggers
      [5.0, [-29.0, -1.7, 31.4], [-29.6, -2.5, 24.6]],                          //    the pickers at the clay face
      [7.5, [-25.5, -0.6, 26.2], [-26.2, -1.9, 33.0]],                          //    barrow men on the ramp
      [8.1, [-22.0, 3.0, 41.0], [-25.0, -1.2, 31.0], 0, 0.6],                  //    up out of the pit (never under the ground)
      [11.0, [0.4, 0.9, 63.5], [0.2, 1.2, 52.0], 0, 1.1],                      // 1: the drawing, from its foot
      [13.1, [1.2, 5.0, 62.0], [0.4, 4.4, 52.0], 0, 1.1],                      //    up the drawing to the 300 m mark
      [st(2) - 0.2, [1.6, 6.3, 59.0], [0.7, 5.7, 52.0]],
      [18.2, [9.0, 2.0, 64.0], [-1.3, 1.9, 52.0], 0, 1.0],                     // 2: Eiffel and his engineers
      [20.9, [-6.6, 2.1, 61.0], [2.2, 1.6, 52.0]],
    ]);
    return holds2(chain, keys);
  };
  return {holds};
}
