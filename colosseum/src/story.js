// Colosseum preview: building the arcade. Everything is a pure function of time t (seconds).
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeHuman} from './human.js';
import {buildWorld, RING, TOP_Y, tierY, blockGeo, BOWL, bowlRing} from './world.js';
import {woodTextures, limestoneTextures, rng} from './tex.js';
import ST from '../sentence_times.json';

export const FPS = 30;
export const S = ST.sentences;
export const TOTAL = ST.total;
export const DURATION = Math.ceil(TOTAL * FPS);
const V3 = THREE.Vector3;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sm = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
const ss3 = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const quint = (x) => { x = clamp(x, 0, 1); return x < 0.5 ? 16 * x ** 5 : 1 - ((-2 * x + 2) ** 5) / 2; };   // snappy whip between subjects
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc = new V3(), pp = new V3(), UP = new V3(0, 1, 0);
const T_LEAVE = S[12].start + 0.3;    // the working crowd leaves while the attic rises
const T_HOIST = S[5].start - 8.5;    // the block starts to climb the rope
const hoistY = (t) => Math.min(20, 0.45 + Math.max(0, t - T_HOIST) * 0.5);
const CART_T0 = S[4].start - 4, CART_V = 0.9, ROAD_Z = 11.5, cartX = (t) => 24 - CART_V * (t - CART_T0);

export function buildStory() {
  const W = buildWorld(); const {scene} = W;
  const all = new THREE.Group(); scene.add(all);          // everything that leaves for the time-lapse
  const humans = []; const addH = (h) => { all.add(h.root); humans.push(h); return h; };
  const wt = woodTextures('#a47a46'); const woodM = new THREE.MeshStandardMaterial({map: wt.map, bumpMap: wt.bump, bumpScale: 1.2, roughness: 0.85});
  const ropeM = new THREE.MeshStandardMaterial({color: '#8d7040', roughness: 1});
  const ironM = new THREE.MeshStandardMaterial({color: '#9a9ca2', roughness: 0.5, metalness: 0.55});
  const ls = limestoneTextures('#dccaa2'); const stoneM = new THREE.MeshStandardMaterial({map: ls.map, bumpMap: ls.bump, bumpScale: 2.2, roughness: 0.85});

  const TUN = ['#c9a35f', '#9b4b34', '#d9cdb0', '#7d8450', '#5f7890', '#b9854a', '#8a3b3b'], SKIN = ['#c08b64', '#b27a56', '#a86f4c', '#c99872', '#9c6644'], HAIR = ['#1a120d', '#2a1b12', '#3a2a1c'];
  const mkRoman = (seed, o = {}) => addH(makeHuman({skin: SKIN[seed % 5], wig: seed % 4 === 0 ? 'cloth' : 'short', headcloth: '#e6dcc2', wigColor: HAIR[seed % 3], tunic: TUN[seed % 7], shoes: true, seed, build: 0.95 + ((seed * 37) % 10) / 100, height: 0.97 + ((seed * 53) % 9) / 100, ...o}));

  // ================= the treadwheel crane =================
  const craneG = new THREE.Group(); all.add(craneG);
  const cyl = (a, b, r, mat = woodM, parent = craneG) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8), mat); parent.add(m); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; setSeg(m, a, b); return m; };
  const _d = new V3(); const setSeg = (m, a, b) => { _d.subVectors(b, a); const L = _d.length() || 1e-4; m.position.copy(a).addScaledVector(_d, 0.5); m.quaternion.setFromUnitVectors(UP, _d.multiplyScalar(1 / L)); m.scale.set(1, L, 1); };
  const WC = new V3(10.5, 2.55, 3.0), RIN = 2.35, VR = 0.7, OM = VR / RIN;
  const APEX = new V3(10.5, 21, 1.6), TIP = new V3(3.2, 21.4, -2.0);
  // tripod, jib, strut
  [[6.6, 0, -1.4], [14.4, 0, -1.4], [10.5, 0, 8.4]].forEach(([x, y, z]) => cyl(new V3(x, y, z), APEX, 0.24));
  cyl(new V3(10.5 + 0.0, 21.0, 1.6), TIP, 0.2);
  cyl(new V3(8.2, 15.2, 0.4), new V3(5.8, 21.15, -0.7), 0.1);         // strut under the jib
  const pul = (p) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.16, 16), woodM); m.rotation.x = Math.PI / 2; m.position.copy(p); m.castShadow = true; craneG.add(m); };
  pul(APEX.clone().add(new V3(0, 0.25, 0))); pul(TIP.clone().add(new V3(0, -0.15, 0)));
  // the wheel (rotates about z)
  const wheel = new THREE.Group(); wheel.position.copy(WC); craneG.add(wheel);
  { const ringG = new THREE.TorusGeometry(2.43, 0.1, 8, 56);
    for (const z of [-1.3, 1.3]) { const r = new THREE.Mesh(ringG, woodM); r.position.z = z; r.castShadow = true; wheel.add(r); }
    for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 2.7), woodM); p.position.set(Math.cos(a) * (RIN + 0.03), Math.sin(a) * (RIN + 0.03), 0); p.rotation.z = a + Math.PI / 2; p.castShadow = p.receiveShadow = true; wheel.add(p); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.BoxGeometry(0.11, RIN, 0.11), woodM); sp.position.set(-Math.sin(a) * RIN / 2, Math.cos(a) * RIN / 2, -1.3); sp.rotation.z = a; sp.castShadow = true; wheel.add(sp); }
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.4, 12), woodM); axle.rotation.x = Math.PI / 2; axle.position.z = -0.6; axle.castShadow = true; wheel.add(axle);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.0, 20), woodM); drum.rotation.x = Math.PI / 2; drum.position.z = -1.95; drum.castShadow = true; wheel.add(drum);
    for (let i = 0; i < 7; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.805, 0.03, 6, 24), ropeM); w.position.z = -2.35 + i * 0.13; wheel.add(w); } }
  // wheel supports: two bearing posts
  [[-1.9], [3.6]].forEach(([dz]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, WC.y + 0.4, 0.3), woodM); p.position.set(WC.x, (WC.y + 0.4) / 2, WC.z + dz); p.castShadow = p.receiveShadow = true; craneG.add(p); });
  // ropes: drum -> apex pulley -> tip pulley -> hook, and the slings of the block
  const dTop = new V3(WC.x, WC.y + 0.82, WC.z - 1.95);
  cyl(dTop, APEX.clone().add(new V3(0, 0.1, -0.2)), 0.035, ropeM); cyl(APEX.clone().add(new V3(0, 0.45, 0)), TIP.clone().add(new V3(0, 0.1, 0)), 0.035, ropeM);
  const hoistRope = cyl(TIP.clone(), TIP.clone().add(new V3(0, -3, 0)), 0.035, ropeM);
  const blockH = new THREE.Group(); all.add(blockH);
  const blk = new THREE.Mesh(blockGeo(1.5, 0.9, 1.05, 2), stoneM); blk.castShadow = blk.receiveShadow = true; blockH.add(blk);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12), ironM); hook.castShadow = true; blockH.add(hook);
  const slings = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5), ropeM); m.castShadow = true; blockH.add(m); return m; });
  const HOOK_UP = 1.25;
  // two rope-handlers steady the block
  const treadmen = [mkRoman(14, {tunic: '#b9854a'}), mkRoman(7, {tunic: '#8a3b3b'})];
  const foreman = mkRoman(11, {tunic: '#5f7890', wig: 'short'});

  // ================= masons cutting dovetail slots for the iron clamps =================
  const bx = -9.0, bz = 1.2;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 1.9), stoneM); slab.position.set(bx, 0.05, bz); slab.receiveShadow = true; all.add(slab);
  const blockC = new THREE.Mesh(blockGeo(1.5, 0.85, 1.0, 2), stoneM); blockC.position.set(bx, 0.1 + 0.425, bz); blockC.castShadow = blockC.receiveShadow = true; all.add(blockC);
  const clampG = mergeGeometries([new THREE.BoxGeometry(0.55, 0.05, 0.06), new THREE.BoxGeometry(0.06, 0.05, 0.2).translate(0.245, 0, 0.0), new THREE.BoxGeometry(0.06, 0.05, 0.2).translate(-0.245, 0, 0.0)]);
  { const pile = new THREE.InstancedMesh(clampG, ironM, 46); pile.castShadow = pile.receiveShadow = true; const PX = bx + 3.3, PZ = bz + 1.0;
    for (let i = 0; i < 46; i++) { const layer = Math.floor(i / 12), j = i % 12; pp.set(PX + ((j % 4) - 1.5) * 0.14 + (hash(i, 1) - 0.5) * 0.05, 0.03 + layer * 0.055, PZ + (Math.floor(j / 4) - 1) * 0.21 + (hash(i, 2) - 0.5) * 0.04); qq.setFromAxisAngle(UP, (layer % 2 ? 1.57 : 0) + (hash(i, 3) - 0.5) * 0.18); sc.setScalar(0.85); pile.setMatrixAt(i, mm.compose(pp, qq, sc)); } all.add(pile); }
  const slotM = new THREE.MeshStandardMaterial({color: '#7b6746', roughness: 1});
  [[-0.35, 0.0], [0.4, 0.05]].forEach(([dx, dz]) => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.09), slotM); s.position.set(bx + dx, 0.953, bz + dz); all.add(s); const s2 = s.clone(); s2.scale.set(0.3, 1, 1.6); s2.position.set(bx + dx, 0.953, bz + dz); s2.rotation.y = Math.PI / 2; });
  const cutDefs = [
    {x: bx - 0.75, z: bz - 1.15, hd: 0, tip: [bx - 0.75, 0.96, bz - 0.46], seed: 21, hz: 2.15},
    {x: bx + 0.7, z: bz - 1.2, hd: 0.08, tip: [bx + 0.7, 0.96, bz - 0.47], seed: 23, hz: 2.4},
    {x: bx - 1.55, z: bz - 0.1, hd: Math.PI / 2, tip: [bx - 0.77, 0.95, bz - 0.1], seed: 27, hz: 2.0},
    {x: bx + 1.6, z: bz + 0.1, hd: -Math.PI / 2, tip: [bx + 0.78, 0.95, bz + 0.1], seed: 29, hz: 2.25},
  ];
  const cutters = cutDefs.map((d) => ({d, h: mkRoman(d.seed)}));
  const chipM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({color: '#e6d8b8', roughness: 0.9, flatShading: true}), 84); chipM.castShadow = true; chipM.frustumCulled = false; all.add(chipM);

  // ================= a lever crew on top of the second tier =================
  function makeLevers({cx, cz, y0, size, seed, phase0 = 0}) {
    const [bw, bh, bd] = size, pivot = new THREE.Group(); pivot.position.set(cx, y0, cz + bd / 2); all.add(pivot);
    const b = new THREE.Mesh(blockGeo(bw, bh, bd, 2), stoneM); b.position.set(0, bh / 2, -bd / 2); b.castShadow = b.receiveShadow = true; pivot.add(b);
    const zE = cz - bd / 2, crew = [], poles = [];
    const defs = [{xp: cx - 0.55, s: 0.5, side: -1}, {xp: cx - 0.55, s: 0.8, side: 1}, {xp: cx + 0.55, s: 0.6, side: -1}, {xp: cx + 0.55, s: 0.93, side: 1}];
    defs.forEach((d, i) => crew.push({d, h: mkRoman(seed + i * 5)}));
    for (let k = 0; k < 2; k++) { const pg = new THREE.CylinderGeometry(0.034, 0.04, 1, 10); pg.translate(0, 0.5, 0); const m = new THREE.Mesh(pg, woodM); m.castShadow = true; m.frustumCulled = false; all.add(m); poles.push(m); }
    const pushAt = (t) => { const T = 2.7, u = (((t + phase0) / T) % 1 + 1) % 1; return u < 0.17 ? ss3(u / 0.17) : u < 0.3 ? 1 : u < 0.65 ? 1 - ss3((u - 0.3) / 0.35) : 0; };
    return {update(t, kW) {
      const p = pushAt(t); pivot.rotation.x = 0.075 * p;
      for (let k = 0; k < 2; k++) { const xp = k ? cx + 0.55 : cx - 0.55; const T0 = new V3(xp, y0 + 0.22 + 0.06 * p, zE + 0.25), H = new V3(xp, y0 + 1.2 - 0.42 * p, zE - 2.1); const m = poles[k]; const dir = H.clone().sub(T0); const L = dir.length() + 0.5; m.position.copy(T0); m.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); m.scale.set(1, L, 1); m.position.addScaledVector(dir.clone().normalize(), -0.15); m.visible = kW > 0.5; }
      for (const c of crew) { const d = c.d, xp = d.xp, T0 = new V3(xp, y0 + 0.22 + 0.06 * p, zE + 0.25), H = new V3(xp, y0 + 1.2 - 0.42 * p, zE - 2.1);
        const at = (s) => T0.clone().lerp(H, s); const g0 = at(d.s - 0.035), g1 = at(d.s + 0.035); const gz = (g0.z + g1.z) / 2;
        c.h.update({x: xp + d.side * 0.34, y: y0, z: gz - 0.5 + 0.12, heading: 0, mode: 'lever', t, push: p, gripW: [g0, g1], lookW: new V3(cx, y0 + 0.6, cz)}); c.h.root.scale.setScalar(c.h.SC * kW); } } };
  }
  const levT = makeLevers({cx: -6.0, cz: -6.4, y0: TOP_Y, size: [1.5, 0.9, 1.05], seed: 51, phase0: 0.6});

  // ================= ox cart carrying a block along the road =================
  const cartG = new THREE.Group(); all.add(cartG); const legs = [];
  { const bed = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 2.7), woodM); bed.position.set(0, 0.86, 0); cartG.add(bed);
    for (const x of [-0.8, 0.8]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 2.7), woodM); side.position.set(x, 1.06, 0); cartG.add(side); }
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.1, 8), woodM); axle.rotation.z = Math.PI / 2; axle.position.set(0, 0.6, -0.2); cartG.add(axle);
    cartG.userData.wheels = [-1, 1].map((sx) => { const w = new THREE.Group(); w.position.set(sx * 1.0, 0.6, -0.2); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.05, 6, 24), woodM); rim.rotation.y = Math.PI / 2; w.add(rim); for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.16, 0.07), woodM); sp.rotation.x = k * Math.PI / 4; w.add(sp); } const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 10), woodM); hub.rotation.z = Math.PI / 2; w.add(hub); w.children.forEach((c) => { c.castShadow = true; }); cartG.add(w); return w; });
    const cb = new THREE.Mesh(blockGeo(1.3, 0.8, 1.9, 2), stoneM); cb.position.set(0, 1.32, -0.05); cb.castShadow = cb.receiveShadow = true; cartG.add(cb);
    for (const z of [-0.6, 0.5]) { const r = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.03, 0.03), ropeM); r.position.set(0, 1.5, z); cartG.add(r); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.0, 8), woodM); pole.rotation.x = Math.PI / 2 - 0.12; pole.position.set(0, 0.95, 2.6); pole.castShadow = true; cartG.add(pole);
    const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 8), woodM); yoke.rotation.z = Math.PI / 2; yoke.position.set(0, 1.45, 3.95); yoke.castShadow = true; cartG.add(yoke);
    const hideM = [new THREE.MeshStandardMaterial({color: '#6a4230', roughness: 0.9}), new THREE.MeshStandardMaterial({color: '#9a8468', roughness: 0.9})], hornM = new THREE.MeshStandardMaterial({color: '#e9e0cc', roughness: 0.6});
    [-0.5, 0.5].forEach((ox, oi) => { const og = new THREE.Group(); og.position.set(ox, 0, 3.55); cartG.add(og); const M = hideM[oi];
      const mkE = (g, m, x, y, z, sx, sy, sz, rx = 0) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); e.scale.set(sx, sy, sz); e.rotation.x = rx; e.castShadow = true; og.add(e); return e; };
      const sph = new THREE.SphereGeometry(1, 16, 12);
      mkE(sph, M, 0, 1.22, 0, 0.36, 0.42, 0.9); mkE(sph, M, 0, 1.4, 0.7, 0.26, 0.32, 0.38); mkE(sph, M, 0, 1.32, 1.05, 0.17, 0.2, 0.3, 0.5); mkE(sph, M, 0, 1.46, 0.5, 0.2, 0.2, 0.3);   // body, shoulder hump, head, neck
      for (const hx of [-0.14, 0.14]) { const h = mkE(new THREE.ConeGeometry(0.04, 0.4, 6), hornM, hx, 1.62, 1.12, 1, 1, 1); h.rotation.z = -hx * 5; }
      mkE(sph, M, 0, 1.2, -0.95, 0.07, 0.07, 0.45, -0.4);
      [[-0.2, 0.6], [0.2, 0.6], [-0.2, -0.6], [0.2, -0.6]].forEach(([lx, lz], li) => { const lg = new THREE.Group(); lg.position.set(lx, 0.92, lz); og.add(lg); const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.92, 8), M); leg.position.y = -0.46; leg.castShadow = true; lg.add(leg); const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 8), new THREE.MeshStandardMaterial({color: '#2b211b'})); hoof.position.y = -0.94; lg.add(hoof); legs.push({lg, ph: (li === 0 || li === 3 ? 0 : Math.PI) + oi * 0.5}); }); }); }
  const driver = mkRoman(33, {tunic: '#9b4b34', wig: 'cloth'});
  function updateCart(t, kW) {
    const x = cartX(t), on = kW > 0.5 && t > CART_T0 - 0.2 && t < S[5].start + 2.5; cartG.visible = on;
    cartG.position.set(x, 0, ROAD_Z); cartG.rotation.y = -Math.PI / 2; cartG.updateMatrixWorld(true);
    const d = CART_V * (t - CART_T0); cartG.userData.wheels.forEach((w) => { w.rotation.x = -d / 0.6; });
    legs.forEach(({lg, ph}) => { lg.rotation.x = 0.42 * Math.sin(d / 0.62 * 2 * Math.PI * 0.5 + ph); });
    cartG.children.forEach((c) => { if (c.isGroup && !c.userData.wheels) c.position.y = Math.abs(Math.sin(d * 2.4)) * 0.012; });
    const dw = cartG.localToWorld(new V3(1.45, 0, 3.4)); driver.update({x: dw.x, y: 0, z: dw.z, heading: -Math.PI / 2, mode: 'walk', t, s: d, Lc: 1.1, lookW: new V3(dw.x - 6, 1.3, dw.z)}); driver.root.scale.setScalar(driver.SC * (on ? kW : 0.0001)); }

  // ================= spectators, flags, and the crowd streaming out of the arches =================
  const figG = mkFigGeo();
  function mkFigGeo() { const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); const cc = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const tunic = col(new THREE.CylinderGeometry(0.2, 0.27, 0.8, 8).translate(0, 0.9, 0), '#ffffff'), head = col(new THREE.SphereGeometry(0.11, 8, 6).translate(0, 1.58, 0), '#b27a56'), hair = col(new THREE.SphereGeometry(0.115, 8, 6, 0, 6.3, 0, 1.6).translate(0, 1.6, 0), '#20160f'),
      legs2 = col(new THREE.CylinderGeometry(0.07, 0.06, 0.5, 6).translate(0, 0.25, 0), '#b27a56'), arm1 = col(new THREE.CylinderGeometry(0.05, 0.045, 0.55, 5).translate(0.26, 1.2, 0), '#b27a56'), arm2 = col(new THREE.CylinderGeometry(0.05, 0.045, 0.55, 5).translate(-0.26, 1.2, 0), '#b27a56');
    return mergeGeometries([tunic, head, hair, legs2, arm1, arm2].map((g) => g.index ? g.toNonIndexed() : g)); }
  const FEST = ['#f2ead6', '#c0392b', '#e0b13a', '#3b6ea5', '#f2ead6', '#6a8f3c', '#a63d6b', '#f2ead6'];
  const NSP = 2000, spec = new THREE.InstancedMesh(figG, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.85}), NSP); spec.frustumCulled = false; scene.add(spec);
  const specData = []; { const R = rng(311); for (let i = 0; i < NSP; i++) { const j = 1 + Math.floor(R() * (BOWL.J - 1)), th = R() * Math.PI * 2, r0 = bowlRing(j - 1), r1 = bowlRing(j), f = 0.25 + R() * 0.6; const a = r0.a + (r1.a - r0.a) * f, b = r0.b + (r1.b - r0.b) * f;
    const x = a * Math.cos(th), z = RING.cz + b * Math.sin(th); specData.push({x, z, y: r1.h, th, ph: R() * 6.28, dl: Math.abs(Math.sin(th)) * 2.2 + R() * 0.6}); spec.setColorAt(i, new THREE.Color(FEST[i % 8]).multiplyScalar(0.85 + R() * 0.3)); } }
  function updateSpec(t) { const t0 = S[13].start; for (let i = 0; i < NSP; i++) { const d = specData[i], k = sm((t - t0 - d.dl) / 0.8); pp.set(d.x, d.y, d.z); qq.setFromAxisAngle(UP, Math.atan2(-d.x * 0.5, -(d.z - RING.cz) * 1.0) + 0.0); const cheer = 1 + 0.04 * Math.sin(t * 6 + d.ph); sc.set(0.78 * k, 0.78 * k * cheer, 0.78 * k); pp.y += 0.0; spec.setMatrixAt(i, mm.compose(pp, qq, sc)); } spec.instanceMatrix.needsUpdate = true; }
  const NF = 21, flagPole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.07, 1, 6).translate(0, 0.5, 0), woodM, NF), flags = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7, 1.0, 6, 1).translate(0.85, 0, 0), new THREE.MeshStandardMaterial({color: '#b8362b', roughness: 0.8, side: THREE.DoubleSide}), NF); flagPole.frustumCulled = flags.frustumCulled = false; flagPole.castShadow = flags.castShadow = true; scene.add(flagPole, flags);
  function updateFlags(t) { const t0 = S[13].start + 0.5; for (let i = 0; i < NF; i++) { const b = W.bays[Math.round(i * (W.N - 1) / (NF - 1))], k = sm((t - t0 - i * 0.05) / 0.8), H = 6.5 * k + 0.001; const topY = tierY(3) + RING.attic; pp.set(b.x - b.nx * 1.0, topY, b.z - b.nz * 1.0); qq.identity(); sc.set(1, H, 1); flagPole.setMatrixAt(i, mm.compose(pp, qq, sc));
    pp.set(b.x - b.nx * 1.0, topY + H - 0.7, b.z - b.nz * 1.0); qq.setFromAxisAngle(UP, b.rot + Math.PI / 2 * 0 + 0.0 + Math.sin(t * 2.2 + i) * 0.25 - Math.PI / 2 * 0 + 0.0); sc.set(k + 0.0001, k + 0.0001, k + 0.0001); flags.setMatrixAt(i, mm.compose(pp, qq, sc)); } flagPole.instanceMatrix.needsUpdate = flags.instanceMatrix.needsUpdate = true; }
  const NE = 150, exitC = new THREE.InstancedMesh(figG, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.85}), NE); exitC.frustumCulled = false; exitC.castShadow = true; scene.add(exitC);
  const exitData = []; { const R = rng(512); for (let i = 0; i < NE; i++) { const bi = 18 + Math.floor(R() * 28), sp = 0.8 + R() * 0.6; exitData.push({bi, off: R(), sp, lat: (R() - 0.5) * 2.2}); exitC.setColorAt(i, new THREE.Color(FEST[i % 8]).multiplyScalar(0.85 + R() * 0.3)); } }
  function updateExit(t) { const t0 = S[14].start - 0.3; for (let i = 0; i < NE; i++) { const d = exitData[i], b = W.bays[d.bi]; const u = (((t - t0) * 0.045 * d.sp + d.off) % 1 + 1) % 1, run = t > t0 ? 1 : 0; const dist = -4 + u * 28; pp.set(b.x + b.nx * dist + b.tx * d.lat, Math.abs(Math.sin(t * 5 + i)) * 0.03, b.z + b.nz * dist + b.tz * d.lat); qq.setFromAxisAngle(UP, Math.atan2(b.nx, b.nz)); sc.setScalar(0.95 * run * clamp(1 - Math.max(0, u - 0.95) / 0.05, 0, 1) * sm(u * 12)); exitC.setMatrixAt(i, mm.compose(pp, qq, sc)); } exitC.instanceMatrix.needsUpdate = true; }

  // ================= the crowd: simple figures walking around the yard, carrying and watching =================
  const mkFig = () => { const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); const cc = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const tunic = col(new THREE.CylinderGeometry(0.2, 0.27, 0.8, 8).translate(0, 0.9, 0), '#ffffff'), head = col(new THREE.SphereGeometry(0.11, 8, 6).translate(0, 1.58, 0), '#b27a56'), hair = col(new THREE.SphereGeometry(0.115, 8, 6, 0, 6.3, 0, 1.6).translate(0, 1.6, 0), '#20160f'),
      legs = col(new THREE.CylinderGeometry(0.07, 0.06, 0.5, 6).translate(0, 0.25, 0), '#b27a56'), arm1 = col(new THREE.CylinderGeometry(0.05, 0.045, 0.55, 5).translate(0.26, 1.2, 0), '#b27a56'), arm2 = col(new THREE.CylinderGeometry(0.05, 0.045, 0.55, 5).translate(-0.26, 1.2, 0), '#b27a56');
    return mergeGeometries([tunic, head, hair, legs, arm1, arm2].map((g) => g.index ? g.toNonIndexed() : g)); };
  const NX = 110, figs = new THREE.InstancedMesh(mkFig(), new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.85}), NX); figs.castShadow = true; figs.frustumCulled = false; all.add(figs);
  const figData = []; { const R = rng(77); for (let i = 0; i < NX; i++) figData.push({x: -45 + R() * 90, z: -2 + R() * 10, a: R() * 6.28, sp: 0.3 + R() * 0.4, r: 1.5 + R() * 5}); }
  for (let i = 0; i < NX; i++) figs.setColorAt(i, new THREE.Color(TUN[i % 7]).multiplyScalar(0.9));
  function updateFigs(t, kW) {
    for (let i = 0; i < NX; i++) { const d = figData[i]; let x = d.x, z = d.z; if (Math.abs(x - 10) < 9 && z < 12) x += 20; const a = d.a + d.sp * t / d.r; x += Math.cos(a) * d.r; z += Math.sin(a) * d.r; const hd = Math.atan2(-Math.sin(a), Math.cos(a));
      const bob = Math.abs(Math.sin(t * 5 + i)) * 0.035; pp.set(x, bob, z); qq.setFromAxisAngle(UP, hd); sc.setScalar((0.92 + (i % 5) * 0.03) * kW); figs.setMatrixAt(i, mm.compose(pp, qq, sc)); }
    figs.instanceMatrix.needsUpdate = true; }

  // ================= per-frame update =================
  const bayM = new THREE.Matrix4();
  function updateRing(t) {
    const N = W.N, bays = W.bays;
    for (let i = 0; i < N; i++) { const b = bays[i], ak = Math.abs(b.k) / ((N - 1) / 2);
      const f = [1,
        (b.k === 2 || b.k === 3) ? sm((t - S[9].start - (b.k - 2) * 0.25) / 0.9) : 1,
        sm((t - (S[10].start - 0.2) - ak * 1.8) / 1.5),
        sm((t - S[12].start - ak * 1.4) / 1.2)];
      for (let tier = 0; tier < 4; tier++) { const ff = Math.max(f[tier], 0.0001), kx = f[tier] < 0.002 ? 0.00001 : 1; pp.set(b.x, tierY(tier), b.z); qq.setFromAxisAngle(UP, b.rot); sc.set(kx, ff, kx); W.tiers[tier].setMatrixAt(i, bayM.compose(pp, qq, sc));
        if (tier < 3) { const cH = RING.th - 1.3; pp.set(b.x + b.tx * W.bw / 2 + b.nx * 0.12, tierY(tier) + 0.45 * ff, b.z + b.nz * 0.12); const cr = (tier === 0 ? 1.05 : tier === 1 ? 0.95 : 0.88) * kx; sc.set(cr, cH * ff + 0.0001, cr); W.cols3[tier].setMatrixAt(i, bayM.compose(pp, qq, sc)); } } }
    W.tiers.forEach((m) => { m.instanceMatrix.needsUpdate = true; }); W.cols3.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  }
  const info = {short: 0};
  function update(t) {
    const kW = 1 - sm((t - T_LEAVE) / 0.9);
    all.visible = kW > 0.01; craneG.scale.y = Math.max(kW, 0.001);
    let sh = 0;
    // treadwheel + hoist
    wheel.rotation.z = -OM * t;
    treadmen.forEach((h, i) => { const o = h.update({x: WC.x, y: WC.y - RIN, z: WC.z + (i ? 0.62 : -0.5), heading: Math.PI / 2, mode: 'tread', t, s: VR * t + i * 0.37, R: RIN, lookW: new V3(WC.x + 6, WC.y + 0.6, WC.z + (i ? 0.62 : -0.5))}); sh = Math.max(sh, o.shortfall); h.root.scale.setScalar(h.SC * kW); });
    const yb = hoistY(t), sway = Math.sin(t * 0.8) * 0.05; blockH.position.set(TIP.x + sway * 0.6, yb, TIP.z); blockH.rotation.y = sway * 0.8; blk.position.y = 0;
    hook.position.y = HOOK_UP; hook.rotation.y = 0.7; const cs = [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4]];
    slings.forEach((s, i) => { const a = new V3(cs[i][0], 0.45, cs[i][1] * 0.8), b = new V3(0, HOOK_UP - 0.05, 0); setSeg(s, a, b); });
    setSeg(hoistRope, new V3(TIP.x + sway * 0.6, TIP.y - 0.2, TIP.z), new V3(blockH.position.x, yb + HOOK_UP + 0.1, blockH.position.z));
    { const o = foreman.update({x: 15.6, z: 5.6, heading: -2.6, mode: 'stand', t, lookW: new V3(TIP.x, yb + 1, TIP.z)}); foreman.root.scale.setScalar(foreman.SC * kW); }
    updateFigs(t, kW); levT.update(t, kW); updateCart(t, kW); updateSpec(t); updateFlags(t); updateExit(t);
    chipM.count = 0; let nChip = 0;
    for (const c of cutters) { const o = c.h.update({x: c.d.x, z: c.d.z, heading: c.d.hd, mode: 'chisel', t, hz: c.d.hz, tipW: new V3(...c.d.tip), lookW: new V3(...c.d.tip)}); sh = Math.max(sh, o.shortfall); c.h.root.scale.setScalar(c.h.SC * kW);
      const hz = c.d.hz, pz = c.h.phase * 3, kNow = Math.floor((t + pz) * hz);
      for (let k = kNow - 2; k <= kNow; k++) { const tk = (k + 0.68) / hz - pz, age = t - tk; if (age < 0 || age > 0.7) continue;
        for (let n = 0; n < 7; n++) { const sd = hash(k * 7 + n, c.d.seed), a = sd * 6.28, vx = Math.cos(a) * (0.5 + hash(n, k) * 0.9), vz = Math.sin(a) * (0.5 + hash(k, n + 3) * 0.9), vy = 0.8 + hash(n + 9, k) * 1.2;
          const p = new V3(c.d.tip[0] + vx * age, c.d.tip[1] + 0.02 + vy * age - 4.9 * age * age, c.d.tip[2] + vz * age); if (p.y < 0.12) p.y = 0.12; sc.setScalar(0.005 + hash(n, k + 4) * 0.008); qq.setFromEuler(new THREE.Euler(age * 9 + n, age * 7, 0)); chipM.setMatrixAt(nChip++, mm.compose(p, qq, sc)); } } }
    chipM.count = nChip; chipM.instanceMatrix.needsUpdate = true;
    updateRing(t);
    info.short = sh; sunK = sm((t - S[15].start + 1) / 9);
  }
  let sunK = 0;
  const bill = () => {};

  // ================= camera: whip quickly between subjects, then settle =================
  const cut = (i) => i <= 0 ? 0 : (S[i - 1].end + S[i].start) / 2 + 0.25;
  const frames = {
    w: () => null,
    H: (t) => ({o: new V3(TIP.x, hoistY(t), TIP.z), f: new V3(1, 0, 0), l: new V3(0, 0, 1)}),
    C: (t) => ({o: new V3(cartX(t), 0, ROAD_Z), f: new V3(-1, 0, 0), l: new V3(0, 0, 1)}),
  };
  const place = (fr, t, o) => { if (fr === 'w') return new V3(o[0], o[1], o[2]); const F = frames[fr](t); return F.o.clone().addScaledVector(F.f, o[0]).addScaledVector(F.l, o[1]).add(new V3(0, o[2], 0)); };
  const tm = (i, f) => S[i].start + (S[i].end - S[i].start) * f;
  const SH = [
    {a: 0, fr: 'w', P0: [-30, 6.5, 24], L0: [4, 9, -4], P1: [-19, 8.2, 25], L1: [6, 10, -3]},
    {a: 1, fr: 'w', fl: 1.3, crane: 6, P0: [-46, 24, 42], L0: [0, 6, -40], P1: [-14, 27, 48], L1: [0, 6, -46]},
    {a: 2, fr: 'w', fl: 1.1, crane: 2, P0: [-32, 3.2, 7], L0: [8, 10, -4], P1: [-10, 4.2, 9], L1: [30, 9, -5]},
    {a: 3, fr: 'w', fl: 1.0, crane: 1, P0: [bx + 4.4, 3.3, bz + 5.3], L0: [bx - 0.2, 0.8, bz - 0.4], P1: [bx + 3.4, 2.9, bz + 4.5], L1: [bx - 0.3, 0.85, bz - 0.5]},
    {a: 4, fr: 'C', fl: 1.0, crane: 1, P0: [3.4, 14.8, 2.6], L0: [3.0, 0, 1.0], P1: [2.4, 13.6, 2.2], L1: [2.9, 0, 1.0]},
    {a: 5, fr: 'H', fl: 1.0, crane: 1.5, P0: [-6.6, 12.5, 0.8], L0: [0, 0, 0.3], P1: [-4.0, 11.0, 1.4], L1: [0, 0, 0.8]},
    {a: 5, at: tm(5, 0.55), fr: 'w', fl: 0.9, crane: 0.8, P0: [6.4, 1.7, 9.2], L0: [10.5, 1.2, 3.0], P1: [7.4, 1.8, 8.3], L1: [10.6, 1.15, 3.0]},
    {a: 6, fr: 'H', fl: 1.1, crane: 3, P0: [-9, 20, -1], L0: [0, 5, 0], P1: [-6, 18, 0], L1: [0, 7, 0]},
    {a: 7, fr: 'w', fl: 1.0, crane: 1, P0: [bx + 2.7, 2.0, bz + 3.3], L0: [bx + 0.1, 0.9, bz + 0.2], P1: [bx + 2.2, 1.8, bz + 2.8], L1: [bx + 0.05, 0.92, bz + 0.15]},
    {a: 8, fr: 'w', fl: 1.0, crane: 0.5, P0: [bx + 5.4, 1.2, bz + 4.0], L0: [bx + 3.3, 0.18, bz + 1.0], P1: [bx + 4.9, 1.0, bz + 3.4], L1: [bx + 3.3, 0.15, bz + 1.0]},
    {a: 9, fr: 'w', fl: 1.3, crane: 10, P0: [-8, 5, -58], L0: [0, 10, -14], P1: [12, 8, -56], L1: [0, 11, -14]},
    {a: 10, fr: 'w', fl: 1.2, crane: 4, P0: [-30, 2.5, 10], L0: [-24, 4.5, -6], P1: [-28, 5.5, 11], L1: [-24, 22, -6]},
    {a: 11, fr: 'w', fl: 1.1, crane: 3, P0: [24, 14, 30], L0: [-2, 3, 2], P1: [9, 10, 26], L1: [-4, 3, 3]},
    {a: 12, fr: 'w', fl: 1.3, crane: 14, P0: [-14, 22, 84], L0: [0, 14, -52], P1: [30, 50, 98], L1: [0, 14, -52]},
    {a: 13, fr: 'w', fl: 1.3, crane: 10, P0: [-6, 2.5, -62], L0: [0, 9, -18], P1: [8, 4, -60], L1: [0, 11, -18]},
    {a: 14, fr: 'w', fl: 1.2, crane: 4, P0: [-26, 2.4, 36], L0: [-6, 2.5, -8], P1: [-14, 2.8, 34], L1: [6, 2.5, -8]},
    {a: 15, fr: 'w', fl: 1.4, crane: 18, P0: [78, 40, 70], L0: [0, 14, -52], P1: [30, 56, 110], L1: [0, 14, -52]},
    {a: 16, fr: 'w', fl: 0, P0: [30, 56, 110], L0: [0, 14, -52], P1: [-24, 70, 126], L1: [0, 12, -52]},
  ];
  SH.forEach((s) => { s.t0 = s.at !== undefined ? s.at : cut(s.a); s.fl = s.fl || 0; });
  SH.forEach((s, k) => { s.t1 = k + 1 < SH.length ? SH[k + 1].t0 : TOTAL; s.tf = s.t0 + s.fl; });
  const poseOf = (s, t) => { const u = sm((t - s.tf) / Math.max(0.001, s.t1 - s.tf)); return {p: place(s.fr, t, lerp3(s.P0, s.P1, u)), l: place(s.fr, t, lerp3(s.L0, s.L1, u))}; };
  function cameraAt(t) {
    let k = 0; for (let i = 0; i < SH.length; i++) if (t >= SH[i].t0) k = i; const s = SH[k]; let p, l;
    if (k > 0 && t < s.tf) { const pv = poseOf(SH[k - 1], s.t0), nx = poseOf(s, s.tf); const x = (t - s.t0) / (s.tf - s.t0), e = quint(x), e2 = quint(clamp((x - 0.06) / 0.94, 0, 1));
      p = pv.p.clone().lerp(nx.p, e); p.y += (s.crane || 0) * Math.sin(Math.PI * e); l = pv.l.clone().lerp(nx.l, e2); l.y += (s.crane || 0) * 0.4 * Math.sin(Math.PI * e2); }
    else { const q = poseOf(s, t); p = q.p; l = q.l; const hb = Math.sin(Math.PI * clamp((t - s.tf) / Math.max(0.001, s.t1 - s.tf), 0, 1)) ** 2; p.x += hb * 0.03 * Math.sin(t * 1.3); p.y += hb * 0.02 * Math.sin(t * 1.9 + 1); l.y += hb * 0.012 * Math.sin(t * 1.1); }
    return {p, l};
  }
  const sunDir = () => { const k = sunK; return new V3(-0.5 + 0.12 * k, 0.6 - 0.12 * k, 0.5 - 0.08 * k).normalize(); };
  return {W, scene, update, cameraAt, humans, info, bill, sunDir, SH};
}
