// Full story: Giza pyramid construction. Everything is a pure function of time t (seconds).
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeHuman} from './human.js';
import {buildWorld, QUARRY, RAMP, rampH, PY, blockBox} from './world.js';
import {woodTextures, dustSprite, wetTexture, limestoneTextures, blockWallTextures, rng} from './tex.js';
import ST from '../sentence_times.json';

export const FPS = 30;
export const S = ST.sentences;
export const TOTAL = ST.total;
export const DURATION = Math.ceil(TOTAL * FPS);
const V3 = THREE.Vector3;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sm = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
const ss3 = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc = new V3(), pp = new V3();
const GAP = 1.4, NP = 6, FRONT_S = 2.65;
export const SPEED = 0.52;
const T_FIN = S[15].start;      // time-lapse of the finished pyramid starts here

export function buildStory() {
  const W = buildWorld(); const {scene, wallM, jarG, jarM} = W;
  const all = new THREE.Group(); scene.add(all);          // everything that "leaves" for the time-lapse
  const humans = []; const addH = (h) => { all.add(h.root); humans.push(h); return h; };
  const wt = woodTextures('#9a6c3c'); const woodM = new THREE.MeshStandardMaterial({map: wt.map, bumpMap: wt.bump, bumpScale: 1.2, roughness: 0.85});
  const ropeM = new THREE.MeshStandardMaterial({color: '#8d7040', roughness: 1});
  const ls = limestoneTextures('#e2d0a6');
  const dustT = dustSprite();

  // ================= a hauling convoy: sledge with a block, two ropes, 12 pullers (and optionally the water pourer) =================
  function makeConvoy({curve, s0, pourer = false, seed = 0, wet = false}) {
    const len = curve.getLength();
    const pathAt = (s) => { const u = clamp(s / len, 0, 1), p = curve.getPointAt(u), tg = curve.getTangentAt(u); const hz = Math.hypot(tg.x, tg.z); const f = new V3(tg.x / hz, 0, tg.z / hz);
      return {p: p.clone(), f, l: new V3(f.z, 0, -f.x), h: Math.atan2(f.x, f.z), slope: tg.y / hz}; };
    const sledgeS = (t) => s0 + SPEED * t;
    const sledge = new THREE.Group(); sledge.rotation.order = 'YXZ'; all.add(sledge);
    const mkb = (w, h, d, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodM); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = m.receiveShadow = true; sledge.add(m); return m; };
    for (const sx of [-0.55, 0.55]) { mkb(0.16, 0.13, 2.4, sx, 0.075, -0.1); mkb(0.16, 0.13, 0.55, sx, 0.15, 1.35, -0.42); }
    for (const z of [-1.0, -0.45, 0.1, 0.65, 1.15]) mkb(1.5, 0.07, 0.19, 0, 0.175, z);
    mkb(0.1, 0.34, 0.1, 0, 0.36, 1.4);
    const blk = new THREE.Mesh(blockBox(1.0, 0.85, 1.45, 2), new THREE.MeshStandardMaterial({map: ls.map, bumpMap: ls.bump, bumpScale: 2.4, roughness: 0.85})); blk.position.set(0, 0.21 + 0.425, -0.2); blk.castShadow = blk.receiveShadow = true; sledge.add(blk);
    for (const z of [-0.65, 0.2]) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.03, 0.03), ropeM); l.position.set(0, 0.5, -0.2 + z * 0.8); sledge.add(l); const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.87, 0.03), ropeM); l2.position.set(0.52, 0.64, -0.2 + z * 0.8); const l3 = l2.clone(); l3.position.x = -0.52; sledge.add(l2, l3); }
    const ropeLat = (d) => Math.min(1.0, 0.1 + 0.11 * d);
    const ropePt = (ss, side, d) => { const a = pathAt(ss + 1.25 + d); const lat = ropeLat(d), y = 0.4 + clamp(d / 1.6, 0, 1) * 0.56; const q = a.p.clone().addScaledVector(a.l, side * lat); q.y = a.p.y + y; return q; };
    const rope = [new THREE.Mesh(new THREE.BufferGeometry(), ropeM), new THREE.Mesh(new THREE.BufferGeometry(), ropeM)]; rope.forEach((r) => { r.castShadow = true; r.frustumCulled = false; all.add(r); });
    const skins = ['#926346', '#a47450', '#835a3e', '#b08560', '#8f6244', '#7a5238', '#a07250', '#876042'];
    const pullers = [];
    for (let side = 1; side >= -1; side -= 2) for (let i = 0; i < NP; i++) {
      const h = addH(makeHuman({skin: skins[(i * 3 + (side > 0 ? 0 : 4) + seed) % skins.length], wig: i % 3 === 0 ? 'cloth' : 'short', seed: 3 + i * 7 + (side > 0 ? 0 : 41) + seed * 13, build: 0.95 + ((i * 37) % 10) / 100, height: 0.97 + ((i * 53) % 9) / 100, headcloth: i % 3 === 0 ? '#ece3cb' : null, kilt: ['#f3ead3', '#efe4c8', '#f6eed8'][(i + side + 2) % 3]}));
      pullers.push({h, side, i});
    }
    let pour = null, wetM = null, drop = null, splash = null;
    if (pourer) {
      pour = addH(makeHuman({skin: '#936548', wig: 'long', seed: 11, build: 1.0, height: 1.0, kilt: '#f6eed9'}));
      wetM = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: wetTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})); wetM.position.y = 0.03; all.add(wetM);
      drop = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({color: '#cfeaf6', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.78}), 44); drop.frustumCulled = false; all.add(drop);
      splash = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshStandardMaterial({color: '#dff1fa', roughness: 0.1, transparent: true, opacity: 0.7}), 18); splash.frustumCulled = false; all.add(splash);
    }
    const NDU = pourer ? 70 : 40;
    const dust = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: dustT, transparent: true, depthWrite: false, opacity: 0.42}), NDU); dust.frustumCulled = false; all.add(dust);
    const POUR0 = S[6].start - 1.2, POUR1 = S[7].end + 3.7;       // the jar tilts while sentence 6-7 are spoken
    const tiltAt = (t) => 1.42 * sm((t - POUR0) / 1.6) * (1 - sm((t - POUR1) / 1.6));
    const ctl = {pathAt, sledgeS, sledge, pour, info: {}};
    ctl.update = (t, kW) => {
      const ss = sledgeS(t), A = pathAt(ss); sledge.position.copy(A.p); sledge.rotation.y = A.h; sledge.rotation.x = -Math.atan(A.slope); sledge.scale.setScalar(kW);
      if (wetM) { const wA = pathAt(ss + 2.3); wetM.position.set(wA.p.x, wA.p.y + 0.03, wA.p.z); wetM.rotation.y = wA.h; wetM.visible = kW > 0.5; }
      let sh = 0;
      for (const pu of pullers) { const d = FRONT_S + pu.i * GAP, sP = ss + 1.25 + d, a = pathAt(sP); const pos = a.p.clone().addScaledVector(a.l, pu.side * (ropeLat(d) + 0.2));
        const g0 = ropePt(ss, pu.side, d + 0.1), g1 = ropePt(ss, pu.side, d - 0.12);
        const o = pu.h.update({x: pos.x, y: a.p.y, z: pos.z, heading: a.h, mode: 'pull', t, s: sP, slope: a.slope, gripW: [g0, g1], lookW: pos.clone().addScaledVector(a.f, 6).setY(a.p.y + 1.3)}); sh = Math.max(sh, o.shortfall); pu.h.root.scale.setScalar(pu.h.SC * kW); }
      for (let k = 0; k < 2; k++) { const side = k ? -1 : 1, pts = [ropePt(ss, side, 0)]; for (let j = 0; j < NP; j++) { const d = FRONT_S + j * GAP; if (j === 0) pts.push(ropePt(ss, side, d * 0.5).add(new V3(0, -0.03, 0))); pts.push(ropePt(ss, side, d)); if (j < NP - 1) pts.push(ropePt(ss, side, d + GAP * 0.5).add(new V3(0, -0.035, 0))); }
        pts.push(ropePt(ss, side, FRONT_S + (NP - 1) * GAP + 0.9)); const cu = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4); const g = new THREE.TubeGeometry(cu, 70, 0.024, 6, false); rope[k].geometry.dispose(); rope[k].geometry = g; rope[k].visible = kW > 0.5; }
      if (pour) {
        const dk = pathAt(ss + 0.85), tl = tiltAt(t);
        const pj = pour.update({x: dk.p.x, y: dk.p.y + 0.21, z: dk.p.z, heading: A.h, mode: 'pour', t, tilt: tl, lookW: new V3().copy(dk.p).addScaledVector(dk.f, 1.7).setY(dk.p.y + 0.45)}); sh = Math.max(sh, pj.shortfall); pour.root.scale.setScalar(pour.SC * kW);
        const mw = pour.root.localToWorld(pj.mouth.clone()), axW = pj.axis.clone().transformDirection(pour.root.matrixWorld);
        const flow = clamp((tl - 1.0) / 0.3, 0, 1) * (kW > 0.5 ? 1 : 0), v0 = axW.clone().multiplyScalar(flow), g = 9.8, gy = dk.p.y + 0.03;
        const Tf = (() => { const a = 0.5 * g, b = -v0.y, c = -(mw.y - gy); return (-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a); })();
        for (let i = 0; i < 44; i++) { const ph = ((t * 2.4 + i / 44) % 1), tt = ph * Tf; const p = mw.clone().addScaledVector(v0, tt); p.y = mw.y + v0.y * tt - 0.5 * g * tt * tt; const vv = v0.clone(); vv.y -= g * tt;
          qq.setFromUnitVectors(new V3(0, 1, 0), vv.clone().normalize().length() ? vv.clone().normalize() : new V3(0, -1, 0)); sc.set(0.012, flow > 0.01 ? (0.012 + vv.length() * 0.008) * 1.8 : 0.0001, 0.012); drop.setMatrixAt(i, mm.compose(flow > 0.01 ? p : new V3(0, -9, 0), qq, sc)); }
        drop.instanceMatrix.needsUpdate = true;
        const land = mw.clone().addScaledVector(v0, Tf); land.y = gy;
        for (let i = 0; i < 18; i++) { const ph = ((t * 3.1 + i / 18) % 1), a = hash(i, 3) * 6.28, r = ph * 0.16 * (0.4 + hash(i, 5)), y = Math.sin(ph * Math.PI) * 0.12 * (0.5 + hash(i, 7)); sc.setScalar(0.011 * (1 - ph * 0.6)); pp.set(land.x + Math.cos(a) * r, gy + y, land.z + Math.sin(a) * r); splash.setMatrixAt(i, mm.compose(flow > 0.01 ? pp : new V3(0, -9, 0), qq.identity(), sc)); }
        splash.instanceMatrix.needsUpdate = true; }
      for (let i = 0; i < NDU; i++) { const life = 2.2, ph = ((t / life + hash(i, 1)) % 1), tb = t - ph * life, sb = sledgeS(Math.max(0, tb)); const nr = Math.floor(NDU * 0.4), isRunner = i < nr; const a = pathAt(isRunner ? sb - 0.6 : sb + 2.6 + hash(i, 2) * 9);
        const lat = isRunner ? (hash(i, 4) < 0.5 ? -0.7 : 0.7) : (hash(i, 4) < 0.5 ? -1.1 : 1.1) * (0.6 + hash(i, 6) * 0.7);
        pp.copy(a.p).addScaledVector(a.l, lat + (hash(i, 8) - 0.5) * 0.3).addScaledVector(a.f, -ph * 0.4); pp.y = a.p.y + 0.06 + ph * (isRunner ? 0.55 : 0.4); const s = ((isRunner ? 0.2 : 0.15) + ph * (isRunner ? 0.55 : 0.4)) * (kW > 0.5 ? 1 : 0);
        sc.set(s, s, 1); dust.setMatrixAt(i, mm.compose(pp, qq.identity(), sc)); }
      dust.instanceMatrix.needsUpdate = true; ctl.info.short = sh; };
    ctl.bill = (cam) => { for (let i = 0; i < NDU; i++) { dust.getMatrixAt(i, mm); mm.decompose(pp, qq, sc); qq.copy(cam.quaternion); dust.setMatrixAt(i, mm.compose(pp, qq, sc)); } dust.instanceMatrix.needsUpdate = true; };
    return ctl;
  }
  const trackPts = W.tc.points;
  const A = makeConvoy({curve: W.tc, s0: 3.0, pourer: true, seed: 0});
  const rampPts = [[49, -50], [49, -80], [49, -130], [49, -190]].map(([x, z]) => new V3(x, rampH(z), z)); const rampPts2 = []; for (let i = 0; i <= 30; i++) { const z = -50 - i * 140 / 30; rampPts2.push(new V3(RAMP.x, rampH(z), z)); }
  const B = makeConvoy({curve: new THREE.CatmullRomCurve3(rampPts2, false, 'centripetal'), s0: 18, pourer: false, seed: 3});

  // ================= quarry: cutters around block A, lever crew on block B =================
  const bx = QUARRY[0], bz = QUARRY[1];
  const cutDefs = [
    {x: bx - 0.75, z: bz - 1.15, hd: 0, tip: [bx - 0.75, 0.96, bz - 0.46], skin: '#865a3c', wig: 'short', seed: 21, hz: 2.15},
    {x: bx + 0.7, z: bz - 1.2, hd: 0.08, tip: [bx + 0.7, 0.96, bz - 0.47], skin: '#a67a54', wig: 'cloth', seed: 23, hz: 2.4},
    {x: bx - 1.55, z: bz - 0.1, hd: Math.PI / 2, tip: [bx - 0.77, 0.95, bz - 0.1], skin: '#946648', wig: 'short', seed: 27, hz: 2.0},
    {x: bx + 1.6, z: bz + 0.1, hd: -Math.PI / 2, tip: [bx + 0.78, 0.95, bz + 0.1], skin: '#7c5236', wig: 'long', seed: 29, hz: 2.25},
  ];
  const cutters = cutDefs.map((d) => ({d, h: addH(makeHuman({skin: d.skin, wig: d.wig, seed: d.seed, headcloth: '#e9dfc3'}))}));
  const chipM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({color: '#dcc79a', roughness: 0.9, flatShading: true}), 84); chipM.castShadow = true; chipM.frustumCulled = false; all.add(chipM);

  // lever crew: 2 poles x 2 people; the block tilts as they push down together
  function makeLevers({cx, cz, y0, mat, size, seed, phase0 = 0}) {
    const [bw, bh, bd] = size, pivot = new THREE.Group(); pivot.position.set(cx, y0, cz + bd / 2); all.add(pivot);
    const blk = new THREE.Mesh(blockBox(bw, bh, bd, 2), mat); blk.position.set(0, bh / 2, -bd / 2); blk.castShadow = blk.receiveShadow = true; pivot.add(blk);
    const zE = cz - bd / 2, crew = [], poles = [];
    const defs = [{xp: cx - 0.55, s: 0.5, side: -1, sd: 0}, {xp: cx - 0.55, s: 0.8, side: 1, sd: 1}, {xp: cx + 0.55, s: 0.6, side: -1, sd: 2}, {xp: cx + 0.55, s: 0.93, side: 1, sd: 3}];
    const sk = ['#8e6042', '#a47450', '#7c5438', '#b08560'];
    defs.forEach((d, i) => crew.push({d, h: addH(makeHuman({skin: sk[i], wig: i % 2 ? 'cloth' : 'short', seed: seed + i * 5, headcloth: '#ece3cb'}))}));
    for (let k = 0; k < 2; k++) { const pg = new THREE.CylinderGeometry(0.034, 0.04, 1, 10); pg.translate(0, 0.5, 0); const m = new THREE.Mesh(pg, woodM); m.castShadow = true; m.frustumCulled = false; all.add(m); poles.push(m); }
    const pushAt = (t, i) => { const T = 2.7, u = (((t + phase0) / T) % 1 + 1) % 1; return u < 0.17 ? ss3(u / 0.17) : u < 0.3 ? 1 : u < 0.65 ? 1 - ss3((u - 0.3) / 0.35) : 0; };
    return {update(t, kW) {
      const p = pushAt(t, 0); pivot.rotation.x = 0.075 * p; pivot.scale.setScalar(1);
      for (let k = 0; k < 2; k++) { const xp = k ? cx + 0.55 : cx - 0.55; const T0 = new V3(xp, y0 + 0.22 + 0.06 * p, zE + 0.25), H = new V3(xp, y0 + 1.2 - 0.42 * p, zE - 2.1); const m = poles[k]; const dir = H.clone().sub(T0); const L = dir.length() + 0.5; m.position.copy(T0); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), dir.clone().normalize()); m.scale.set(1, L, 1); m.position.addScaledVector(dir.clone().normalize(), -0.15); m.visible = kW > 0.5; }
      for (const c of crew) { const d = c.d, xp = d.xp, T0 = new V3(xp, y0 + 0.22 + 0.06 * p, zE + 0.25), H = new V3(xp, y0 + 1.2 - 0.42 * p, zE - 2.1);
        const at = (s) => T0.clone().lerp(H, s); const g0 = at(d.s - 0.035), g1 = at(d.s + 0.035); const gz = (g0.z + g1.z) / 2;
        const o = c.h.update({x: xp + d.side * 0.34, y: y0, z: gz - 0.5 + 0.12, heading: 0, mode: 'lever', t, push: p, gripW: [g0, g1], lookW: new V3(cx, y0 + 0.6, cz)}); c.h.root.scale.setScalar(c.h.SC * kW); } } };
  }
  const levB = makeLevers({cx: -16.4, cz: -3.9, y0: 0.1, mat: new THREE.MeshStandardMaterial({map: ls.map, bumpMap: ls.bump, bumpScale: 2.2, roughness: 0.85}), size: [1.4, 0.8, 0.95], seed: 41});
  const levT = makeLevers({cx: 46, cz: -214, y0: PY.top, mat: wallM, size: [1.5, 0.9, 1.0], seed: 51, phase0: 0.6});

  // ================= scribe, with bread and beer on a low table =================
  const scribe = addH(makeHuman({skin: '#9a6b49', wig: 'long', seed: 61, collar: true, kilt: '#f8f1de'}));
  const SC_POS = [58, -44];
  const table = new THREE.Group(); table.position.set(55.2, 0, -44.6); all.add(table);
  { const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.85), woodM); top.position.y = 0.56; top.castShadow = top.receiveShadow = true; table.add(top);
    for (const [x, z] of [[-0.65, -0.34], [0.65, -0.34], [-0.65, 0.34], [0.65, 0.34]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.07), woodM); l.position.set(x, 0.28, z); l.castShadow = true; table.add(l); }
    const breadM = new THREE.MeshStandardMaterial({color: '#b97d3c', roughness: 0.85});
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), breadM); b.scale.set(0.13, 0.055, 0.13); b.position.set(-0.55 + (i % 3) * 0.3 + (hash(i, 1) - 0.5) * 0.05, 0.62 + Math.floor(i / 6) * 0.07, -0.18 + Math.floor((i % 6) / 3) * 0.28); b.castShadow = true; table.add(b); }
    for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), breadM); b.scale.set(0.11, 0.05, 0.11); b.position.set(0.15 + i * 0.28, 0.62, 0.22); table.add(b); }
    for (const [x, z, s] of [[0.5, -0.2, 1.1], [0.75, 0.1, 0.9]]) { const j = new THREE.Mesh(jarG, jarM); j.scale.setScalar(s); j.position.set(x, 0.59, z); j.castShadow = j.receiveShadow = true; table.add(j); }
    for (const [x, z] of [[0.15, -0.15], [0.3, -0.05]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.09, 14), jarM); c.position.set(x, 0.63, z); c.castShadow = true; table.add(c); } }
  // stacks of cut blocks waiting at the foot of the ramp
  [[62, -52, 2], [65, -53, 3], [68.5, -52, 2]].forEach(([x, z, n]) => { for (let r = 0; r < n; r++) for (let c = 0; c < n - r; c++) { const b = new THREE.Mesh(blockBox(1.4, 0.8, 0.95, 2), new THREE.MeshStandardMaterial({map: ls.map, bumpMap: ls.bump, bumpScale: 2.2, roughness: 0.85})); b.position.set(x + c * 1.5 + r * 0.75, 0.4 + r * 0.8, z); b.castShadow = b.receiveShadow = true; scene.add(b); } });
  // long rows of cut blocks beside the quarry (about two million to go...)
  { const rowG = blockBox(1.4, 0.8, 0.95, 2), rowM = new THREE.MeshStandardMaterial({map: ls.map, bumpMap: ls.bump, bumpScale: 2.2, roughness: 0.85}); const rows = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 14; c++) for (let l = 0; l < 2 - (r > 1 ? 1 : 0); l++) rows.push([-27 + c * 1.55 + (r % 2) * 0.4, 0.4 + l * 0.8, -15.2 - r * 1.2]);
    const im = new THREE.InstancedMesh(rowG, rowM, rows.length); im.castShadow = im.receiveShadow = true; rows.forEach((p, i) => { pp.set(p[0], p[1], p[2]); qq.setFromAxisAngle(new V3(0, 1, 0), (hash(i, 9) - 0.5) * 0.06); sc.set(1, 1, 1); im.setMatrixAt(i, mm.compose(pp, qq, sc)); }); scene.add(im); }

  // ================= the crowd: simple workers far away on the ramp and around the pyramid =================
  const mkFig = () => { const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); const cc = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const kilt = col(new THREE.CylinderGeometry(0.17, 0.26, 0.45, 8).translate(0, 0.72, 0), '#f1e8d0'), torso = col(new THREE.CylinderGeometry(0.19, 0.15, 0.5, 8).translate(0, 1.2, 0), '#9a6a48'), head = col(new THREE.SphereGeometry(0.11, 8, 6).translate(0, 1.58, 0), '#8f6244'), hair = col(new THREE.SphereGeometry(0.115, 8, 6, 0, 6.3, 0, 1.6).translate(0, 1.6, 0), '#17110e'),
      legs = col(new THREE.CylinderGeometry(0.07, 0.06, 0.5, 6).translate(0, 0.25, 0), '#9a6a48'), arm1 = col(new THREE.CylinderGeometry(0.05, 0.045, 0.55, 5).translate(0.26, 1.2, 0), '#9a6a48'), arm2 = col(new THREE.CylinderGeometry(0.05, 0.045, 0.55, 5).translate(-0.26, 1.2, 0), '#9a6a48');
    return mergeGeometries([kilt, torso, head, hair, legs, arm1, arm2].map((g) => g.index ? g.toNonIndexed() : g)); };
  const NX = 170, figs = new THREE.InstancedMesh(mkFig(), new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.8}), NX); figs.castShadow = true; figs.frustumCulled = false; all.add(figs);
  const figData = []; { const R = rng(77); for (let i = 0; i < NX; i++) { const k = i % 3; if (k === 0) figData.push({kind: 'ramp', u0: R(), off: (R() - 0.5) * 9, sp: (0.05 + R() * 0.04) * (R() < 0.5 ? -1 : 1)}); else if (k === 1) figData.push({kind: 'foot', x: 10 + R() * 70, z: -170 + R() * 12, a: R() * 6.28, sp: 0.35 + R() * 0.4, r: 2 + R() * 5}); else { let x = 20 + R() * 60; if (Math.abs(x - 49) < 9) x += 18; figData.push({kind: 'mid', x, z: -70 - R() * 70, a: R() * 6.28, sp: 0.3 + R() * 0.3, r: 1.5 + R() * 4}); } } }
  for (let i = 0; i < NX; i++) figs.setColorAt(i, new THREE.Color('#ffffff').multiplyScalar(0.85 + (i * 0.37 % 0.3)));
  function updateFigs(t, kW) {
    for (let i = 0; i < NX; i++) { const d = figData[i]; let x, z, y = 0, hd;
      if (d.kind === 'ramp') { let u = (d.u0 + d.sp * t) % 1; if (u < 0) u += 1; z = -54 - u * 138; y = rampH(z); x = RAMP.x + d.off * 0.7; hd = d.sp > 0 ? Math.PI : 0; }
      else { const a = d.a + d.sp * t / d.r; x = d.x + Math.cos(a) * d.r; z = d.z + Math.sin(a) * d.r; hd = Math.atan2(-Math.sin(a), Math.cos(a)); }
      const bob = Math.abs(Math.sin(t * 5 + i)) * 0.035; pp.set(x, y + bob, z); qq.setFromAxisAngle(new V3(0, 1, 0), hd); sc.setScalar((0.92 + (i % 5) * 0.03) * kW); figs.setMatrixAt(i, mm.compose(pp, qq, sc)); }
    figs.instanceMatrix.needsUpdate = true; }

  // ================= per-frame update =================
  function update(t) {
    const kW = 1 - sm((t - T_FIN) / 0.9);                       // the working crowd leaves for the time-lapse
    all.visible = kW > 0.01;
    A.update(t, kW); B.update(t, kW); updateFigs(t, kW); levB.update(t, kW); levT.update(t, kW);
    let sh = 0;
    chipM.count = 0; let nChip = 0;
    for (const c of cutters) { const o = c.h.update({x: c.d.x, z: c.d.z, heading: c.d.hd, mode: 'chisel', t, hz: c.d.hz, tipW: new V3(...c.d.tip), lookW: new V3(...c.d.tip)}); sh = Math.max(sh, o.shortfall); c.h.root.scale.setScalar(c.h.SC * kW);
      const hz = c.d.hz, pz = c.h.phase * 3, kNow = Math.floor((t + pz) * hz);
      for (let k = kNow - 2; k <= kNow; k++) { const tk = (k + 0.68) / hz - pz, age = t - tk; if (age < 0 || age > 0.7) continue;
        for (let n = 0; n < 7; n++) { const sd = hash(k * 7 + n, c.d.seed), a = sd * 6.28, vx = Math.cos(a) * (0.5 + hash(n, k) * 0.9), vz = Math.sin(a) * (0.5 + hash(k, n + 3) * 0.9), vy = 0.8 + hash(n + 9, k) * 1.2;
          const p = new V3(c.d.tip[0] + vx * age, c.d.tip[1] + 0.02 + vy * age - 4.9 * age * age, c.d.tip[2] + vz * age); if (p.y < 0.12) p.y = 0.12; sc.setScalar(0.005 + hash(n, k + 4) * 0.008); qq.setFromEuler(new THREE.Euler(age * 9 + n, age * 7, 0)); chipM.setMatrixAt(nChip++, mm.compose(p, qq, sc)); } } }
    chipM.count = nChip; chipM.instanceMatrix.needsUpdate = true;
    // scribe
    const so = scribe.update({x: SC_POS[0], z: SC_POS[1], heading: Math.PI, mode: 'write', t}); scribe.root.scale.setScalar(scribe.SC * kW);
    // growth of the pyramid, the white casing and the gold capstone
    const kNow = 30 + 40 * sm((t - T_FIN) / 4.2);
    W.courses.forEach((m, k) => { const f = clamp(kNow - k, 0, 1); m.visible = f > 0.001; m.scale.y = Math.max(f, 0.001); m.position.y = (k + (f * 0.5)) * PY.ch; });
    topBlocks.forEach((b) => { b.visible = kNow < 30.3; });
    const tC = S[16].start + 0.1; W.casing.visible = t > tC - 0.1; W.clip.constant = PY.full * sm((t - tC) / 4.6) + 0.02;
    const capK = sm((t - (tC + 4.0)) / 1.4); W.cap.scale.setScalar(Math.max(capK, 0.0001)); W.cap.material.emissiveIntensity = 0.25 + 0.5 * capK;
    W.ramp.scale.y = Math.max(0.0001, 1 - sm((t - (tC + 0.5)) / 3.0)); W.ramp.visible = W.ramp.scale.y > 0.001;
    info.short = Math.max(sh, A.info.short || 0, B.info.short || 0);
    // the sun: a little lower and warmer as the time-lapse reaches its end
    sunK = sm((t - (S[16].start + 0.7)) / 14);
  }
  const topBlocks = W.pyr.children.filter((c) => c.userData.topBlock);
  let sunK = 0; const info = {short: 0};
  const bill = (cam) => { A.bill(cam); B.bill(cam); };

  // ================= camera =================
  const cut = (i) => i <= 0 ? 0 : (S[i - 1].end + S[i].start) / 2;
  const frames = {
    w: () => null,
    A: (t) => { const a = A.pathAt(A.sledgeS(t)); return {o: a.p, f: a.f, l: a.l}; },
    B: (t) => { const a = B.pathAt(B.sledgeS(t)); return {o: a.p, f: a.f, l: a.l}; },
  };
  const place = (fr, t, o) => { if (fr === 'w') return new V3(o[0], o[1], o[2]); const F = frames[fr](t); return F.o.clone().addScaledVector(F.f, o[0]).addScaledVector(F.l, o[1]).add(new V3(0, o[2], 0)); };
  const qb = (x, z) => [bx + x, bz + z];
  const SH = [
    {a: 0, fr: 'w', P0: [-7, 8.6, 21], L0: [15, 4, -40], P1: [-3, 7.4, 17], L1: [22, 5, -58]},
    {a: 1, fr: 'w', fl: 2.6, crane: 5, P0: [-11.8, 1.5, -1.3], L0: [-17.2, 1.3, -9.4], P1: [-13.0, 2.8, -3.0], L1: [-16.2, 1.5, -9.8]},
    {a: 2, fr: 'w', fl: 2.0, crane: 0.8, P0: [bx + 3.6, 3.0, bz + 4.3], L0: [bx - 0.3, 0.85, bz - 0.5], P1: [bx + 2.5, 2.5, bz + 3.4], L1: [bx - 0.4, 0.9, bz - 0.6]},
    {a: 3, fr: 'w', fl: 2.0, crane: 0.6, P0: [-12.6, 3.0, 0.4], L0: [-16.4, 1.0, -5.0], P1: [-13.6, 2.4, -0.9], L1: [-16.4, 1.0, -5.2]},
    {a: 4, fr: 'A', fl: 3.0, crane: 2.5, P0: [-3.2, 6.2, 2.6], L0: [5.0, 0, 0.95], P1: [7.0, 4.6, 2.2], L1: [3.4, 0, 0.9]},
    {a: 5, fr: 'A', fl: 2.0, crane: 0.8, P0: [-1.4, 1.5, 0.55], L0: [3.4, 0.0, 0.05], P1: [-0.6, 1.3, 0.45], L1: [4.2, 0.1, 0.05]},
    {a: 6, fr: 'A', fl: 1.8, crane: 0.6, P0: [2.35, 2.75, 1.8], L0: [0.95, -0.1, 1.0], P1: [1.95, 2.3, 1.65], L1: [1.0, -0.15, 0.95]},
    {a: 7, fr: 'A', fl: 1.5, crane: 0.0, P0: [4.7, 1.9, 0.95], L0: [2.3, 0.1, 0.05], P1: [4.0, 1.5, 0.6], L1: [2.3, 0.1, 0.04]},
    {a: 8, fr: 'w', fl: 3.6, crane: 5, P0: [61.5, 1.9, -40.6], L0: [58, 0.6, -44], P1: [60.5, 1.6, -40.9], L1: [58, 0.65, -44.1]},
    {a: 9, fr: 'w', fl: 0, P0: [59.8, 1.8, -40.5], L0: [57.2, 0.8, -44], P1: [56.8, 1.5, -41.0], L1: [55.2, 0.7, -44.4]},
    {a: 10, fr: 'B', fl: 3.8, crane: 10, P0: [-3, 7, 2.6], L0: [5, 0, 0.95], P1: [6, 6, 2.2], L1: [4, 0, 0.9]},
    {a: 11, fr: 'B', fl: 1.8, crane: 0.5, P0: [1.0, 2.6, 0.9], L0: [6, 0.2, 1.0], P1: [3.0, 2.3, 0.8], L1: [7.5, 0.2, 0.9]},
    {a: 12, fr: 'w', fl: 1.6, crane: 2, P0: [60, 24, -96], L0: [49, 14, -150], P1: [58, 44, -176], L1: [47, 30, -215]},
    {a: 13, fr: 'w', fl: 1.4, crane: 1, P0: [48.5, 33.8, -209.5], L0: [46, 31.3, -215.5], P1: [48.0, 33.2, -210.6], L1: [46, 31.2, -215.7]},
    {a: 14, fr: 'w', fl: 1.6, crane: 0.3, P0: [44, 32.4, -226], L0: [46, 30.2, -231], P1: [43, 31.8, -227], L1: [46, 30.2, -231.5]},
    {a: 15, fr: 'w', fl: 2.6, crane: 25, P0: [40, 22, 30], L0: [40, 28, -232], P1: [40, 25, 22], L1: [40, 28, -232]},
    {a: 17, fr: 'w', fl: 0, P0: [40, 25, 22], L0: [40, 28, -232], P1: [92, 34, 0], L1: [40, 34, -232]},
  ];
  SH.forEach((s, k) => { s.t0 = cut(s.a); s.fl = s.fl || 0; });
  SH.forEach((s, k) => { s.t1 = k + 1 < SH.length ? SH[k + 1].t0 : TOTAL; s.tf = s.t0 + s.fl; });
  const poseOf = (s, t) => { const u = sm((t - s.tf) / Math.max(0.001, s.t1 - s.tf)); return {p: place(s.fr, t, lerp3(s.P0, s.P1, u)), l: place(s.fr, t, lerp3(s.L0, s.L1, u))}; };
  function cameraAt(t) {
    let k = 0; for (let i = 0; i < SH.length; i++) if (t >= SH[i].t0) k = i; const s = SH[k]; let p, l;
    if (k > 0 && t < s.tf) { const pv = poseOf(SH[k - 1], s.t0), nx = poseOf(s, s.tf); const x = (t - s.t0) / (s.tf - s.t0), e = sm(x), e2 = sm((x - 0.1) / 0.85);
      p = pv.p.clone().lerp(nx.p, e); p.y += (s.crane || 0) * Math.sin(Math.PI * e); l = pv.l.clone().lerp(nx.l, e2); l.y += (s.crane || 0) * 0.5 * Math.sin(Math.PI * e2); }
    else { const q = poseOf(s, t); p = q.p; l = q.l; const hb = Math.sin(Math.PI * clamp((t - s.tf) / Math.max(0.001, s.t1 - s.tf), 0, 1)) ** 2; p.x += hb * 0.03 * Math.sin(t * 1.3); p.y += hb * 0.02 * Math.sin(t * 1.9 + 1); l.y += hb * 0.012 * Math.sin(t * 1.1); }
    return {p, l};
  }
  const sunDir = (t) => { const k = sunK; return new V3(-0.62 + 0.2 * k, 0.62 - 0.14 * k, 0.48 - 0.1 * k).normalize(); };
  return {W, scene, update, cameraAt, humans, info, bill, sunDir, A, B, SH};
}
