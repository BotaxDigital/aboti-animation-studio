// The story: timing from the narration, the hauling convoy, the quarry crew, the water pourer and the camera.
import * as THREE from 'three';
import {makeHuman} from './human.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {buildWorld, QUARRY, blockBox} from './world.js';
import {woodTextures, dustSprite, wetTexture, limestoneTextures, rng} from './tex.js';
import ST from '../sentence_times.json';

export const FPS = 30;
export const S = ST.sentences;
export const TOTAL = ST.total;
export const DURATION = Math.ceil(TOTAL * FPS);
const V3 = THREE.Vector3;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function warpU(T, t) { const n = T.length; if (t <= T[0]) return 0; if (t >= T[n - 1]) return 1;
  const sec = []; for (let i = 0; i < n - 1; i++) sec.push((1 / (n - 1)) / (T[i + 1] - T[i]));
  const m = [0]; for (let i = 1; i < n - 1; i++) m.push(2 * sec[i - 1] * sec[i] / (sec[i - 1] + sec[i])); m.push(0);
  let i = 0; while (t > T[i + 1]) i++; const h = T[i + 1] - T[i], x = (t - T[i]) / h, x2 = x * x, x3 = x2 * x;
  return (2 * x3 - 3 * x2 + 1) * (i / (n - 1)) + (x3 - 2 * x2 + x) * h * m[i] + (-2 * x3 + 3 * x2) * ((i + 1) / (n - 1)) + (x3 - x2) * h * m[i + 1]; }
const sm = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };   // smootherstep

// ---------------- convoy ----------------
const SPEED = 0.52, S0 = 3.0;
export const sledgeS = (t) => S0 + SPEED * t;

export function buildStory() {
  const W = buildWorld(); const {scene, tc, tlen} = W;
  const pathAt = (s) => { const u = clamp(s / tlen, 0, 1), p = tc.getPointAt(u), t = tc.getTangentAt(u); const f = new V3(t.x, 0, t.z).normalize();
    return {p: new V3(p.x, 0, p.z), f, l: new V3(f.z, 0, -f.x), h: Math.atan2(f.x, f.z)}; };
  const humans = []; const add = (h) => { scene.add(h.root); humans.push(h); return h; };

  // ---- sledge with the 2.5 t block
  const sledge = new THREE.Group(); scene.add(sledge);
  const wt = woodTextures('#9a6c3c'); const wood = new THREE.MeshStandardMaterial({map: wt.map, bumpMap: wt.bump, bumpScale: 1.2, roughness: 0.85});
  const mkb = (w, h, d, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = m.receiveShadow = true; sledge.add(m); return m; };
  for (const sx of [-0.55, 0.55]) { mkb(0.16, 0.13, 2.4, sx, 0.075, -0.1); mkb(0.16, 0.13, 0.55, sx, 0.15, 1.35, -0.42); }
  for (const z of [-1.0, -0.45, 0.1, 0.65, 1.15]) mkb(1.5, 0.07, 0.19, 0, 0.175, z);
  mkb(0.1, 0.34, 0.1, 0, 0.36, 1.4);
  const ls = limestoneTextures('#e2d0a6');
  const blk = new THREE.Mesh(blockBox(1.0, 0.85, 1.45, 2), new THREE.MeshStandardMaterial({map: ls.map, bumpMap: ls.bump, bumpScale: 2.4, roughness: 0.85})); blk.position.set(0, 0.21 + 0.425, -0.2); blk.castShadow = blk.receiveShadow = true; sledge.add(blk);
  const ropeM = new THREE.MeshStandardMaterial({color: '#8d7040', roughness: 1});
  for (const z of [-0.65, 0.2]) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.03, 0.03), ropeM); l.position.set(0, 0.5, -0.2 + z * 0.8); sledge.add(l); const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.87, 0.03), ropeM); l2.position.set(0.52, 0.64, -0.2 + z * 0.8); const l3 = l2.clone(); l3.position.x = -0.52; sledge.add(l2, l3); }
  // ---- wet sand ahead of the runners
  const wetM = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: wetTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})); wetM.position.y = 0.03; scene.add(wetM);

  // ---- ropes
  const rope = [new THREE.Mesh(new THREE.BufferGeometry(), ropeM), new THREE.Mesh(new THREE.BufferGeometry(), ropeM)]; rope.forEach((r) => { r.castShadow = true; scene.add(r); });
  const NP = 6, FRONT_S = 2.65, GAP = 1.4;
  const ropeLat = (d) => Math.min(1.0, 0.1 + 0.11 * d);            // lateral position of the rope at distance d ahead of the hook
  const ropePt = (ss, side, d) => { const a = pathAt(ss + 1.25 + d); const lat = ropeLat(d), y = 0.4 + clamp(d / 1.6, 0, 1) * 0.56; return a.p.clone().addScaledVector(a.l, side * lat).setY(y); };

  // ---- pullers: 6 per rope, both sides
  const skins = ['#926346', '#a47450', '#835a3e', '#b08560', '#8f6244', '#7a5238', '#a07250', '#876042'];
  const pullers = [];
  for (let side = 1; side >= -1; side -= 2) for (let i = 0; i < NP; i++) {
    const h = add(makeHuman({skin: skins[(i * 3 + (side > 0 ? 0 : 4)) % skins.length], wig: i % 3 === 0 ? 'cloth' : 'short', seed: 3 + i * 7 + (side > 0 ? 0 : 41), build: 0.95 + ((i * 37) % 10) / 100, height: 0.97 + ((i * 53) % 9) / 100, headcloth: i % 3 === 0 ? '#ece3cb' : null, kilt: ['#f3ead3', '#efe4c8', '#f6eed8'][(i + side + 2) % 3]}));
    pullers.push({h, side, i});
  }
  // ---- the water pourer, standing on the front of the sledge
  const pourer = add(makeHuman({skin: '#936548', wig: 'long', seed: 11, build: 1.0, height: 1.0, kilt: '#f6eed9', collar: false}));
  // ---- cutters around the block being cut
  const bx = QUARRY[0], bz = QUARRY[1];
  const cutDefs = [
    {x: bx - 0.75, z: bz - 1.15, hd: 0, tip: [bx - 0.75, 0.96, bz - 0.46], skin: '#865a3c', wig: 'short', seed: 21, hz: 2.15},
    {x: bx + 0.7, z: bz - 1.2, hd: 0.08, tip: [bx + 0.7, 0.96, bz - 0.47], skin: '#a67a54', wig: 'cloth', seed: 23, hz: 2.4},
    {x: bx - 1.55, z: bz - 0.1, hd: Math.PI / 2, tip: [bx - 0.77, 0.95, bz - 0.1], skin: '#946648', wig: 'short', seed: 27, hz: 2.0},
    {x: bx + 1.6, z: bz + 0.1, hd: -Math.PI / 2, tip: [bx + 0.78, 0.95, bz + 0.1], skin: '#7c5236', wig: 'long', seed: 29, hz: 2.25},
  ];
  const cutters = cutDefs.map((d) => ({d, h: add(makeHuman({skin: d.skin, wig: d.wig, seed: d.seed, headcloth: '#e9dfc3'}))}));

  // ---- chips flying off the chisels (deterministic ballistic particles)
  const chipM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({color: '#dcc79a', roughness: 0.9, flatShading: true}), 4 * 3 * 7); chipM.castShadow = true; scene.add(chipM);
  const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc = new THREE.Vector3(), pp = new THREE.Vector3(), hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

  // ---- dust under the runners and puller feet
  const dustT = dustSprite(); const NDU = 70;
  const dust = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: dustT, transparent: true, depthWrite: false, opacity: 0.55}), NDU); scene.add(dust);
  const dustCol = new THREE.Color(); dust.frustumCulled = false;

  // ---- water: droplets along a ballistic arc from the jar mouth
  const NW = 44; const drop = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({color: '#cfeaf6', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.78}), NW); drop.frustumCulled = false; scene.add(drop);
  const splash = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshStandardMaterial({color: '#dff1fa', roughness: 0.1, transparent: true, opacity: 0.7}), 18); splash.frustumCulled = false; scene.add(splash);

  // ---- the crowd: simple low-poly workers on the ramp and around the pyramid (thousands of workers, seen from afar)
  const mkFig = () => { const parts = []; const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); const cc = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const kilt = col(new THREE.CylinderGeometry(0.17, 0.26, 0.45, 8).translate(0, 0.72, 0), '#f1e8d0'), torso = col(new THREE.CylinderGeometry(0.19, 0.15, 0.5, 8).translate(0, 1.2, 0), '#9a6a48'), head = col(new THREE.SphereGeometry(0.11, 8, 6).translate(0, 1.58, 0), '#8f6244'), hair = col(new THREE.SphereGeometry(0.115, 8, 6, 0, 6.3, 0, 1.6).translate(0, 1.6, 0), '#17110e'),
      legs = col(new THREE.CylinderGeometry(0.07, 0.06, 0.5, 6).translate(0, 0.25, 0), '#9a6a48'), arm1 = col(new THREE.CylinderGeometry(0.05, 0.045, 0.55, 5).translate(0.26, 1.2, 0), '#9a6a48'), arm2 = col(new THREE.CylinderGeometry(0.05, 0.045, 0.55, 5).translate(-0.26, 1.2, 0), '#9a6a48');
    return mergeGeometries([kilt, torso, head, hair, legs, arm1, arm2].map((g) => g.index ? g.toNonIndexed() : g)); };
  const NX = 150, figs = new THREE.InstancedMesh(mkFig(), new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.8}), NX); figs.castShadow = true; figs.frustumCulled = false; scene.add(figs);
  const figData = []; { const R = rng(77); for (let i = 0; i < NX; i++) { const k = i % 3; if (k === 0) figData.push({kind: 'ramp', u0: R(), side: R() < 0.5 ? -1 : 1, off: (R() - 0.5) * 9, sp: (0.06 + R() * 0.05) * (R() < 0.5 ? -1 : 1)}); else if (k === 1) figData.push({kind: 'foot', x: 30 + R() * 80, z: -52 + R() * 12, a: R() * 6.28, sp: 0.35 + R() * 0.4, r: 2 + R() * 5}); else figData.push({kind: 'mid', x: -4 + R() * 50, z: -30 - R() * 22, a: R() * 6.28, sp: 0.3 + R() * 0.3, r: 1.5 + R() * 4}); } }
  const eul = new THREE.Euler(), cg = new THREE.Color(); const skinsX = ['#8a5c3e', '#a47450', '#7a5238', '#b08560'];
  for (let i = 0; i < NX; i++) { cg.set(skinsX[i % 4]).lerp(new THREE.Color('#ffffff'), 0.0); figs.setColorAt(i, cg.set('#ffffff').multiplyScalar(0.85 + (i * 0.37 % 0.3))); }
  function updateFigs(t) {
    for (let i = 0; i < NX; i++) { const d = figData[i]; let x, z, y = 0, hd;
      if (d.kind === 'ramp') { let u = (d.u0 + d.sp * t) % 1; if (u < 0) u += 1; z = 8 - u * 94; y = Math.max(0, (8 - z) / 96 * 29); x = 78 + 7 + d.off * 0.6; hd = d.sp > 0 ? Math.PI : 0; }
      else { const a = d.a + d.sp * t / d.r; x = d.x + Math.cos(a) * d.r; z = d.z + Math.sin(a) * d.r; hd = Math.atan2(-Math.sin(a), Math.cos(a)) * 1; hd = Math.atan2(-Math.sin(a) * d.sp, Math.cos(a) * d.sp); hd = Math.atan2(-Math.sin(a), Math.cos(a)); }
      const bob = Math.abs(Math.sin(t * 5 + i)) * 0.035; pp.set(x, y + bob, z); qq.setFromAxisAngle(new V3(0, 1, 0), hd); sc.setScalar(0.92 + (i % 5) * 0.03); figs.setMatrixAt(i, mm.compose(pp, qq, sc)); }
    figs.instanceMatrix.needsUpdate = true; }

  // ---------------- per-frame update ----------------
  const POUR0 = 14.4, POUR1 = 23;     // jar starts tilting, back upright
  const tiltAt = (t) => { const a = sm((t - POUR0) / 1.5), b = 1 - sm((t - POUR1) / 1.5); return 1.42 * a * b; };
  const tmpV = new V3(), tmpW = new V3();
  const info = {short: 0};
  function update(t) {
    const ss = sledgeS(t), A = pathAt(ss);
    sledge.position.copy(A.p); sledge.rotation.y = A.h;
    const wetA = pathAt(ss + 2.3); wetM.position.set(wetA.p.x, 0.03, wetA.p.z); wetM.rotation.y = wetA.h;
    // pullers
    let sh = 0;
    for (const pu of pullers) { const d = FRONT_S + GAME(pu.i), sP = ss + 1.25 + d, a = pathAt(sP);
      const lat = ropeLat(d + 0) + 0.2; const pos = a.p.clone().addScaledVector(a.l, pu.side * lat);
      const g0 = ropePt(ss, pu.side, d + 0.1), g1 = ropePt(ss, pu.side, d - 0.12);
      const o = pu.h.update({x: pos.x, z: pos.z, heading: a.h, mode: 'pull', t, s: sP, gripW: [g0, g1], lookW: pos.clone().addScaledVector(a.f, 6).setY(1.3)}); sh = Math.max(sh, o.shortfall); }
    // rope tubes
    for (let k = 0; k < 2; k++) { const side = k ? -1 : 1, pts = [ropePt(ss, side, 0)]; for (let j = 0; j < NP; j++) { const d = FRONT_S + GAME(j); if (j === 0) pts.push(ropePt(ss, side, d * 0.5).add(new V3(0, -0.03, 0))); pts.push(ropePt(ss, side, d)); if (j < NP - 1) pts.push(ropePt(ss, side, d + GAP * 0.5).add(new V3(0, -0.035, 0))); }
      pts.push(ropePt(ss, side, FRONT_S + GAME(NP - 1) + 0.9)); const cu = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4); const g = new THREE.TubeGeometry(cu, 70, 0.024, 6, false); rope[k].geometry.dispose(); rope[k].geometry = g; }
    // pourer on the sledge front deck
    const dk = pathAt(ss + 0.85); const tl = tiltAt(t); const pj = pourer.update({x: dk.p.x, y: 0.21, z: dk.p.z, heading: A.h, mode: 'pour', t, tilt: tl, lookW: tmpV.copy(dk.p).addScaledVector(dk.f, 1.7).setY(0.45)}); sh = Math.max(sh, pj.shortfall);
    // water arc
    const mw = pourer.root.localToWorld(pj.mouth.clone()), axW = pj.axis.clone().transformDirection(pourer.root.matrixWorld);
    const flow = clamp((tl - 1.0) / 0.3, 0, 1); const v0 = axW.clone().multiplyScalar(1.0 * flow).add(new V3(0, 0, 0)); const g = 9.8;
    const gy = 0.03; const Tf = (() => { const a = 0.5 * g, b = -v0.y, c = -(mw.y - gy); return (-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a); })();
    for (let i = 0; i < NW; i++) { const ph = ((t * 2.4 + i / NW) % 1), tt = ph * Tf; const p = mw.clone().addScaledVector(v0, tt); p.y = mw.y + v0.y * tt - 0.5 * g * tt * tt; const vv = v0.clone(); vv.y -= g * tt;
      const stretch = 0.012 + vv.length() * 0.008; qq.setFromUnitVectors(new V3(0, 1, 0), vv.clone().normalize()); sc.set(0.012, flow > 0.01 ? stretch * 1.8 : 0.0001, 0.012); drop.setMatrixAt(i, mm.compose(flow > 0.01 ? p : new V3(0, -9, 0), qq, sc)); }
    drop.instanceMatrix.needsUpdate = true;
    const land = mw.clone().addScaledVector(v0, Tf); land.y = gy;
    for (let i = 0; i < 18; i++) { const ph = ((t * 3.1 + i / 18) % 1), a = hash(i, 3) * 6.28, r = ph * 0.16 * (0.4 + hash(i, 5)), y = Math.sin(ph * Math.PI) * 0.12 * (0.5 + hash(i, 7)); sc.setScalar(0.011 * (1 - ph * 0.6)); pp.set(land.x + Math.cos(a) * r, gy + y, land.z + Math.sin(a) * r); splash.setMatrixAt(i, mm.compose(flow > 0.01 ? pp : new V3(0, -9, 0), qq.identity(), sc)); }
    splash.instanceMatrix.needsUpdate = true;
    // cutters
    let ci = 0; chipM.count = 0; let nChip = 0;
    for (const c of cutters) { const o = c.h.update({x: c.d.x, z: c.d.z, heading: c.d.hd, mode: 'chisel', t, hz: c.d.hz, tipW: new V3(...c.d.tip), lookW: new V3(...c.d.tip)}); sh = Math.max(sh, o.shortfall);
      // chips: the last 3 strikes
      const hz = c.d.hz, pz = c.h.phase * 3;
      const kNow = Math.floor((t + pz) * hz); for (let k = kNow - 2; k <= kNow; k++) { const tk = (k + 0.68) / hz - pz; const age = t - tk; if (age < 0 || age > 0.7) continue;
        for (let n = 0; n < 7; n++) { const sd = hash(k * 7 + n, c.d.seed), a = sd * 6.28, vx = Math.cos(a) * (0.5 + hash(n, k) * 0.9), vz = Math.sin(a) * (0.5 + hash(k, n + 3) * 0.9), vy = 0.8 + hash(n + 9, k) * 1.2;
          const p = new V3(c.d.tip[0] + vx * age, c.d.tip[1] + 0.02 + vy * age - 4.9 * age * age, c.d.tip[2] + vz * age); if (p.y < 0.12) p.y = 0.12; sc.setScalar(0.005 + hash(n, k + 4) * 0.008); qq.setFromEuler(new THREE.Euler(age * 9 + n, age * 7, 0)); chipM.setMatrixAt(nChip++, mm.compose(p, qq, sc)); } } }
    chipM.count = nChip; chipM.instanceMatrix.needsUpdate = true;
    // dust kicked up by the runners and the pullers' feet
    for (let i = 0; i < NDU; i++) { const life = 2.2, ph = ((t / life * 1.0 + hash(i, 1)) % 1), tb = t - ph * life, sb = sledgeS(Math.max(0, tb)); const isRunner = i < 28; const a = pathAt(isRunner ? sb - 0.6 : sb + 2.6 + hash(i, 2) * 9);
      const lat = isRunner ? (hash(i, 4) < 0.5 ? -0.7 : 0.7) : (hash(i, 4) < 0.5 ? -1.1 : 1.1) * (0.6 + hash(i, 6) * 0.7);
      pp.copy(a.p).addScaledVector(a.l, lat + (hash(i, 8) - 0.5) * 0.3).addScaledVector(a.f, -ph * 0.4); pp.y = 0.06 + ph * (isRunner ? 0.55 : 0.4); const s = (isRunner ? 0.25 : 0.2) + ph * (isRunner ? 0.8 : 0.6);
      sc.set(s, s, 1); dust.setMatrixAt(i, mm.compose(pp, qq.identity(), sc)); }
    updateFigs(t); dust.instanceMatrix.needsUpdate = true; dust.userData.sh = sh; info.short = sh;
  }
  const bill = (cam) => { // dust sprites face the camera
    for (let i = 0; i < NDU; i++) { dust.getMatrixAt(i, mm); mm.decompose(pp, qq, sc); qq.copy(cam.quaternion); dust.setMatrixAt(i, mm.compose(pp, qq, sc)); } dust.instanceMatrix.needsUpdate = true; };

  // ---------------- camera ----------------
  // Shots follow the narration. Between holds the camera glides with ease-in/out; it never cuts.
  const cs = S.map((s, i) => ({a: s.start, b: s.end}));
  const T = {  // landmarks of the camera plan, in seconds
    qIn: 0, qArrive: Math.min(cs[1].a - 0.7, 5.2), qHold: cs[1].b - 0.1, pArrive: cs[3].a - 0.05, end: TOTAL,
  };
  const frame = (ss, f, l, u) => { const a = pathAt(ss); return a.p.clone().addScaledVector(a.f, f).addScaledVector(a.l, l).setY(u); };
  function cameraAt(t) {
    // shot 1: wide establishing, drifting toward the quarry crew
    const P0 = new V3(-4, 6.5, 13), L0 = new V3(14, 5, -48);
    const P1 = new V3(bx + 3.6, 3.0, bz + 4.3), L1 = new V3(bx - 0.3, 0.85, bz - 0.5);
    const P1b = new V3(bx + 2.5, 2.5, bz + 3.4), L1b = new V3(bx - 0.4, 0.9, bz - 0.6);
    // shots 3-4 are designed around the sledge as it stands at tA and then follow it
    const tA = T.qHold, ssA = sledgeS(tA);
    const P2 = frame(ssA, -3.2, 6.2, 2.6), L2 = frame(ssA, 5.0, 0, 0.95);           // pullers, side-on, wide
    const P3 = frame(ssA, 7.0, 4.6, 2.2), L3 = frame(ssA, 3.4, 0, 0.9);            // glide forward along the line of pullers
    const P4 = frame(ssA, 2.35, 2.75, 1.8), L4 = frame(ssA, 0.95, -0.1, 1.0);      // ahead-left of the pourer: jar, stream and wet sand in view
    const P4b = frame(ssA, 1.95, 2.3, 1.65), L4b = frame(ssA, 1.0, -0.15, 0.95);
    let p, l;
    if (t < T.qArrive) { const u = sm((t - T.qIn) / (T.qArrive - T.qIn)); p = P0.clone().lerp(P1, u); l = L0.clone().lerp(L1, u); const lift = Math.sin(u * Math.PI) * 0.8; p.y += lift; }
    else if (t < T.qHold) { const u = (t - T.qArrive) / (T.qHold - T.qArrive), e = u * u * (3 - 2 * u); p = P1.clone().lerp(P1b, e); l = L1.clone().lerp(L1b, e); }
    else { const TW = [T.qHold, T.qHold + 1.6, T.pArrive - 1.5, T.pArrive];
      const cp = new THREE.CatmullRomCurve3([P1b, P2, P3, P4], false, 'catmullrom', 0.5), cl = new THREE.CatmullRomCurve3([L1b, L2, L3, L4], false, 'catmullrom', 0.5);
      if (t < T.pArrive) { const u = warpU(TW, t); p = cp.getPoint(u); l = cl.getPoint(u); }
      else { const e = clamp((t - T.pArrive) / (T.end - T.pArrive), 0, 1), es = e * e * (3 - 2 * e); p = P4.clone().lerp(P4b, es); l = L4.clone().lerp(L4b, es); }
      const dA = pathAt(sledgeS(t)).p.clone().sub(pathAt(ssA).p).multiplyScalar(sm((t - T.qHold) / 2.5)); p.add(dA); l.add(dA); }
    // breathing while holding
    const hb = (a0, a1) => { if (t < a0 || t > a1) return 0; return Math.sin(Math.PI * (t - a0) / (a1 - a0)) ** 2; };
    const br = Math.max(hb(T.qArrive, T.qHold), hb(T.pArrive, T.end)); p.x += br * 0.04 * Math.sin(t * 1.3); p.y += br * 0.025 * Math.sin(t * 1.9 + 1); l.y += br * 0.015 * Math.sin(t * 1.1);
    return {p, l};
  }
  return {W, scene, update, cameraAt, humans, info, pathAt, bill, T};
}
const GAME = (i) => i * 1.4;
