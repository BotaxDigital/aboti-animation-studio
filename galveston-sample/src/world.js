// All five locations in one scene at different x offsets, plus per-frame animation.
import * as THREE from 'three';
import {
  paintTex, MAT, initMats, M, B, C, ink, toon, painted, drawSiding, drawWood, house, jackscrew, crib, barrel, crate, lampPost,
  signBoard, banner, plankWalk, farHouse, ground, waterSurface, waveH, skyDome, cloud, textTex, rng, facade, drawBrick,
} from './kit.js';
import {makeCharacter} from './char.js';
import {wagon, sack, picketFence, telegraphLine, wheelbarrow, ladder, bucket, shovel, grass, puddle, stones, ruts} from './props.js';
import {CUTS, TOTAL, wordTime, ramp, ease} from './timing.js';
export const SHOT_T = [0, CUTS[1], CUTS[3], CUTS[4], TOTAL]; // 4 locations, 3 seamless zoom hand-offs

export const LOC = [0, 40, 80, 120, 160];

// light / fog / sky per location (shot index)
export const LOOK = [
  {key: '#e9dcc8', ki: 1.6, sky: '#7d8a92', skyBot: '#cfc9bb', fog: '#aeb0aa', hemiS: '#b8c2c6', hemiG: '#6b5a48', hi: 1.1, near: 18, far: 80},
  {key: '#ffe2b8', ki: 2.3, sky: '#9cb8c6', skyBot: '#f1e4c6', fog: '#e6dcc4', hemiS: '#dfe6e6', hemiG: '#7a6048', hi: 1.15, near: 25, far: 95},
  {key: '#ffdcae', ki: 2.4, sky: '#97b6c8', skyBot: '#f3e2c0', fog: '#e9dbbd', hemiS: '#e2e7e4', hemiG: '#7d6049', hi: 1.15, near: 28, far: 100},
  {key: '#ffd8a4', ki: 2.4, sky: '#8fb0c6', skyBot: '#f4dfba', fog: '#eadab9', hemiS: '#e2e6e2', hemiG: '#7d6049', hi: 1.15, near: 35, far: 120},
  {key: '#ffe0b0', ki: 2.4, sky: '#94b8cc', skyBot: '#f5e6c6', fog: '#ece0c2', hemiS: '#e4e9e6', hemiG: '#806450', hi: 1.15, near: 28, far: 100},
];

// world point + normal of a surface on an object (object's current pose)
function anchor(obj, local, nLocal) {
  obj.updateMatrixWorld(true);
  const pt = new THREE.Vector3(...local).applyMatrix4(obj.matrixWorld);
  const n = new THREE.Vector3(...nLocal).transformDirection(obj.matrixWorld);
  return {pt, n};
}

// liftable wooden house: house + needle beams + jackscrews + cribs + brick piers
function liftableHouse(x, z, color, seed, root) {
  const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
  const top = new THREE.Group(); g.add(top);
  top.add(house({color, seed, body: 4}));
  top.children[0].position.y = 0.35;
  // floor sill + needle beams (run front-back, sticking out in front)
  top.add(M(B(3.5, 0.25, 4.5), MAT.woodDark, [0, 0.22, -2.2]));
  for (const nx of [-1.25, 1.25]) top.add(M(B(0.28, 0.28, 5.4), MAT.timber, [nx, 0.06, -2.0]));
  // piers stay on the ground
  for (const px of [-1.5, 1.5]) for (const pz of [-0.3, -4.1]) g.add(M(B(0.4, 0.3, 0.4), MAT.brick, [px, 0.15, pz]));
  const screws = [-1.25, 1.25].map((nx) => { const j = jackscrew(0.05); j.group.position.set(nx, 0, 0.45); g.add(j.group); return j; });
  const cb = crib(10, 0.9); cb.group.position.set(-0.5, 0, -1.3); g.add(cb.group);
  const set = (L, spin) => {
    top.position.y = L;
    screws.forEach((j) => j.setH(Math.max(0.02, L - 0.24 + 0.1), spin));
    cb.show(Math.floor((L + 0.05) / 0.15));
  };
  set(0, 0);
  return {group: g, set};
}

function debrisHeap(root, x, z, seed, n = 22, spread = 2.2) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const L = 0.8 + r() * 2.2;
    root.add(M(B(L, 0.1, 0.22), r() > 0.4 ? MAT.wood : MAT.woodDark,
      [x + (r() - 0.5) * spread * 2, 0.25 + r() * 0.7, z + (r() - 0.5) * spread], [(r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.7], {hull: 0.012, lw: 1.8}));
  }
}

function backdropRow(root, cx, seed, z0 = -24, colors = ['#c9b48a', '#b7c2a8', '#d2a98a', '#c7c0b0', '#a9b7bf']) {
  const r = rng(seed);
  for (let x = cx - 26; x < cx + 26; x += 5 + r() * 2) {
    const h = farHouse(r, colors[Math.floor(r() * colors.length)]);
    h.position.set(x, 0, z0 - r() * 8); h.rotation.y = (r() - 0.5) * 0.3; root.add(h);
  }
}

export function buildWorld() {
  initMats();
  const scene = new THREE.Scene();
  const root = new THREE.Group(); scene.add(root);
  const sky = skyDome(); scene.add(sky);
  scene.fog = new THREE.Fog('#e6dcc4', 25, 95);

  // lights: warm key from upper left with shadows + hemisphere fill
  const hemi = new THREE.HemisphereLight('#dfe6e6', '#7a6048', 1.1); scene.add(hemi);
  const key = new THREE.DirectionalLight('#ffe2b8', 2.3);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 3; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, {left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 80});
  scene.add(key); scene.add(key.target);

  // ground everywhere (mud), sand-coloured patches per location
  root.add(ground(500, 200, MAT.mud, 0));

  const anim = []; // per-frame callbacks (t, cam)
  const A = {}; // transition anchors: {pt, n} surfaces the camera zooms into / out of
  const chars = [];

  // ===== L0: storm wreckage, flood water =====
  {
    const X = LOC[0];
    const water = waterSurface(70, 70); water.position.set(X, 0.32, -12); root.add(water);
    anim.push((t) => water.userData.update(t));
    // broken houses, tilted and sunk
    const h1 = house({color: '#b8a88a', seed: 101, body: 4}); h1.position.set(X - 6, -0.9, -6); h1.rotation.set(0.05, 0.35, 0.16); root.add(h1);
    const h2 = house({color: '#a9b4a2', seed: 102, body: 4, chimney: false}); h2.position.set(X + 7.5, -1.4, -9); h2.rotation.set(-0.04, -0.4, -0.22); root.add(h2);
    // collapsed house: roof lying on a heap of planks
    debrisHeap(root, X - 0.8, -3.4, 7, 34, 2.6);
    for (const s of [-1, 1]) root.add(M(B(3.2, 0.16, 4.5), MAT.roof, [X - 0.8 + s * 1.3, 1.35, -3.6], [0.1, 0.25, -s * 0.5 + 0.12]));
    debrisHeap(root, X + 4.2, -1.8, 8, 18, 1.8);
    debrisHeap(root, X - 4.5, 0.6, 9, 14, 1.6);
    // floating planks
    const r = rng(77);
    for (let i = 0; i < 12; i++) {
      const pl = M(B(1 + r() * 1.5, 0.08, 0.22), MAT.wood, [X - 6 + r() * 12, 0.34, -1 + r() * 6], [0, r() * 3, 0], {hull: 0.01, lw: 1.6}); root.add(pl);
      const px = pl.position.x, pz = pl.position.z, ry = pl.rotation.y; // ride the waves
      anim.push((t) => { pl.position.y = 0.33 + waveH(px, pz, t); pl.rotation.set((waveH(px, pz + 0.3, t) - waveH(px, pz - 0.3, t)) * 1.2, ry, (waveH(px - 0.5, pz, t) - waveH(px + 0.5, pz, t)) * 0.8); });
    }
    // GALVESTON town sign, knocked over, half in water
    const sg = signBoard('GALVESTON', {w: 2.7, h: 0.8, post: 0.9, bg: '#efe1c0', size: 170, seed: 51});
    sg.position.set(X + 2.3, -0.25, 0.4); sg.rotation.set(-0.08, -0.25, -0.13); root.add(sg);
    // crate stencilled 1900, floating
    const cr = crate('1900', {s: 0.85, seed: 52}); cr.position.set(X - 1.6, 0.62, 2.6); cr.rotation.set(0.0, 0.45, -0.05); root.add(cr);
    A.crate = anchor(cr, [0, 0, 0.43], [0, 0, 1]);
    root.add(M(B(1.6, 0.25, 1.3), MAT.woodDark, [X - 1.7, 0.18, 2.5], [0.06, 0.4, 0.04])); // debris raft under the crate
    A.sign0 = anchor(sg, [0, 1.57, 0.041], [0, 0, 1]);
    
    const b0 = barrel(53); b0.position.set(X + 4.4, 0.05, 2.2); b0.rotation.set(1.4, 0.4, 0); root.add(b0);
    // leaning telegraph pole
    root.add(M(C(0.11, 0.14, 7, 8), MAT.woodDark, [X - 3.4, 3.0, -1.2], [0.1, 0, 0.28]));
    root.add(M(B(1.8, 0.12, 0.12), MAT.woodDark, [X - 4.3, 6.1, -0.9], [0.1, 0, 0.28]));
    // foreground broken piling near the lens (blurred)
    root.add(M(C(0.16, 0.2, 2.6, 8), MAT.woodDark, [X - 2.7, 1.1, 6.3], [0.05, 0, 0.12]));
    for (let i = 0; i < 7; i++) root.add(M(B(1.2 + r() * 1.4, 0.08, 0.22), MAT.woodDark, [X - 3 + r() * 8, 0.35, 3.5 + r() * 3.5], [0, r() * 3, 0], {hull: 0.015, lw: 2}));
    backdropRow(root, X, 201, -26, ['#a39a88', '#9aa39a', '#b09c8a']);
    const rc = rng(301);
    for (let i = 0; i < 5; i++) { const c = cloud(rc, '#a8acad'); c.position.set(X - 40 + i * 20, 24 + rc() * 8, -70 - rc() * 20); root.add(c); }
  }

  // ===== L1: townspeople refuse to leave =====
  {
    const X = LOC[1];
    { const pw = plankWalk(14, 1.8); pw.position.set(X, 0, 0.5); root.add(pw); }
    const hA = house({color: '#c9b48a', seed: 111, body: 4}); hA.position.set(X - 2.1, 0, -1.4); root.add(hA);
    const hB = house({color: '#a7b7a2', seed: 112, body: 4}); hB.position.set(X + 1.9, 0, -1.4); root.add(hB);
    const hC = house({color: '#d0a98c', seed: 113, body: 4}); hC.position.set(X + 5.9, 0, -1.4); root.add(hC);
    const bn = banner('KAMI TETAP DI SINI', {w: 3.3, h: 0.75, pole: 3.55, seed: 61, size: 116});
    bn.group.position.set(X - 0.05, 0.2, -0.35); root.add(bn.group);
    A.banner = {pt: new THREE.Vector3(X - 0.95, 0.2 + 3.025 + 0.25, -0.35), n: new THREE.Vector3(0, 0, 1)};
    A.doorB = {pt: new THREE.Vector3(X + 1.9 + 0.748, 1.03, -1.4 - 0.31), n: new THREE.Vector3(0, 0, 1)};
    anim.push((t) => bn.wave(t));
    const people = [
      {x: X - 0.95, hat: 'top', jacket: '#3e5c7a', jacket2: '#2f4760', seed: 3},
      {x: X - 0.05, hat: 'bowler', jacket: '#7a4a3e', jacket2: '#5e3830', glasses: true, seed: 4, hair: '#3a2a22', tie: '#2f5a4a'},
      {x: X + 0.85, hat: 'cap', jacket: '#5d6b45', jacket2: '#47532f', seed: 5, hatColor: '#6a5440', tie: '#8c2f2a'},
    ];
    for (const p of people) { const c = makeCharacter(p); c.root.position.set(p.x, 0.23, 0.55); root.add(c.root); chars.push(c); }
    const lp = lampPost(); lp.position.set(X + 3.5, 0, 1.7); root.add(lp);
    const fb = barrel(62); fb.position.set(X - 2.55, 0, 2.65); root.add(fb);
    debrisHeap(root, X - 4.8, 1.0, 12, 12, 1.4);
    const cr = crate(null, {s: 0.7, seed: 63}); cr.position.set(X + 2.2, 0.2, 0.2); root.add(cr);
    backdropRow(root, X, 202);
    const rc = rng(302);
    for (let i = 0; i < 4; i++) { const c = cloud(rc); c.position.set(X - 30 + i * 22, 26 + rc() * 8, -80); root.add(c); }
  }

  // ===== L2: whole streets jacked up =====
  {
    const X = LOC[2];
    const t0 = wordTime(2, 'mendongkrak');
    const hs = [[X - 3.9, '#c9b48a', 121], [X, '#b5c2ae', 122], [X + 3.9, '#d6b08f', 123]].map(([x, c, s]) => liftableHouse(x, -0.6, c, s, root));
    hs.forEach((h, i) => anim.push((t) => {
      const k = ramp(t, t0 + i * 0.35, CUTS[3] - 0.1 + i * 0.1);
      h.set(1.5 * k, k * 9);
    }));
    const worker = makeCharacter({hat: 'cap', jacket: '#6c5a8a', jacket2: '#54456e', seed: 21, hatColor: '#4a3c3a', armPose: 0.6});
    worker.root.position.set(X - 2.2, 0, 1.5); root.add(worker.root); chars.push(worker);
    const worker2 = makeCharacter({hat: 'bowler', jacket: '#3e5c7a', jacket2: '#2f4760', seed: 22, armPose: 0.4});
    worker2.root.position.set(X + 0.3, 0, 2.2); root.add(worker2.root); chars.push(worker2);
    // the number sign swings up on its number word
    const sg = signBoard(['2.156', 'BANGUNAN'], {w: 1.6, h: 0.95, post: 0.45, size: [190, 110], seed: 71});
    const hinge = new THREE.Group(); hinge.position.set(X + 1.95, 0, 2.9); hinge.add(sg); root.add(hinge);
    const bn2 = banner('KAMI TETAP DI SINI', {w: 3.3, h: 0.75, pole: 3.55, seed: 61, size: 116});
    bn2.group.position.set(X - 5.2, 0, 2.4); root.add(bn2.group);
    anim.push((t) => bn2.wave(t));
    A.banner = {pt: new THREE.Vector3(X - 5.2 - 0.9, 3.025 + 0.25, 2.4 + 0.02), n: new THREE.Vector3(0, 0, 1)};
    for (const p2 of [
      {x: X - 6.1, hat: 'top', jacket: '#3e5c7a', jacket2: '#2f4760', seed: 3},
      {x: X - 5.2, hat: 'bowler', jacket: '#7a4a3e', jacket2: '#5e3830', glasses: true, seed: 4, hair: '#3a2a22', tie: '#2f5a4a'},
      {x: X - 4.3, hat: 'cap', jacket: '#5d6b45', jacket2: '#47532f', seed: 5, hatColor: '#6a5440', tie: '#8c2f2a'},
    ]) { const c = makeCharacter(p2); c.root.position.set(p2.x, 0, 3.0); root.add(c.root); chars.push(c); }
    // middle house, left jackscrew: thread surface facing the street (house fully lifted at the hand-off)
    A.screw2 = {pt: new THREE.Vector3(X - 1.25, 0.9, -0.6 + 0.45 + 0.07), n: new THREE.Vector3(0, 0, 1)};
    A.door2 = {pt: new THREE.Vector3(X + 0.748 - 0.25, 0.35 + 1.62, -0.6 - 0.31), n: new THREE.Vector3(0, 0, 1)};
    A.sign2 = {pt: new THREE.Vector3(X + 1.95 - 0.6, 0.925, 2.9 + 0.041), n: new THREE.Vector3(0, 0, 1)};
    const tn = wordTime(2, 'dua');
    anim.push((t) => { const k = ramp(t, tn - 0.15, tn + 0.45); hinge.rotation.x = -Math.PI / 2 * (1 - k) + Math.sin(Math.max(0, t - tn - 0.45) * 9) * 0.04 * Math.exp(-Math.max(0, t - tn - 0.45) * 3); hinge.visible = t > tn - 0.3; });
    // timber pile in the foreground (right)
    for (let i = 0; i < 6; i++) root.add(M(B(2.4, 0.2, 0.22), MAT.timber, [X + 3.6, 0.1 + Math.floor(i / 3) * 0.2, 4.7 + (i % 3) * 0.24], [0, 0.15, 0]));
    const lp = lampPost(); lp.position.set(X - 5.9, 0, 1.4); root.add(lp);
    { const r = rng(88); for (let i = 0; i < 6; i++) root.add(M(B(1 + r() * 1.2, 0.07, 0.2), MAT.wood, [X - 2 + r() * 5, 0.04, 3.6 + r() * 2.2], [0, r() * 3, 0], {hull: 0.012, lw: 2})); }
    { const b = barrel(72); b.position.set(X - 4.6, 0, 2.3); root.add(b); }
    backdropRow(root, X, 203);
    const rc = rng(303);
    for (let i = 0; i < 4; i++) { const c = cloud(rc); c.position.set(X - 30 + i * 22, 26 + rc() * 8, -80); root.add(c); }
  }

  // ===== L3: St. Patrick's Church rises =====
  {
    const X = LOC[3];
    const g = new THREE.Group(); g.position.set(X, 0, -1); root.add(g);
    const church = new THREE.Group(); g.add(church);
    const brick = painted('#a65a42', 131, [0.5, 0.5], drawBrick);
    const stoneTrim = painted('#d8ccb2', 132, [0.5, 0.5]);
    const W = 10, H = 9, GA = 4.4, BD = 14;
    const f = facade({w: W, h: H, gable: GA, depth: 0.5, mat: brick, body: BD, cornice: false, trimMat: stoneTrim,
      windows: [
        {x: -3, y: 2.2, w: 1.2, h: 3.6, arch: true, pointed: true, noLintel: true},
        {x: 3, y: 2.2, w: 1.2, h: 3.6, arch: true, pointed: true, noLintel: true},
        {x: 0, y: 6.2, w: 2.2, h: 2.2, round: true, noSill: true},
        {x: -3, y: 6.6, w: 0.8, h: 1.6, arch: true, pointed: true, noLintel: true},
        {x: 3, y: 6.6, w: 0.8, h: 1.6, arch: true, pointed: true, noLintel: true},
      ],
      door: {x: 0, w: 1.9, h: 3.4, arch: true, pointed: true}});
    f.position.y = 0.6; church.add(f);
    church.add(M(B(W + 0.4, 0.6, BD + 1), stoneTrim, [0, 0.3, -BD / 2]));  // stone plinth (lifts with church)
    for (const sx of [-1, 1]) church.add(M(B(0.7, H + 0.6, 0.7), stoneTrim, [sx * (W / 2 + 0.05), (H + 0.6) / 2 + 0.3, 0.05])); // buttresses
    // St. Patrick name painted on a stone panel above the door
    const nm = M(B(3.6, 0.7, 0.12), [stoneTrim, stoneTrim, stoneTrim, stoneTrim, toon('#fff', {map: textTex('ST. PATRICK', {w: 1024, h: 200, bg: '#e2d6bc', size: 140, seed: 133})}), stoneTrim], [0, 4.85, 0.1]);
    church.add(nm);
    A.panel = {pt: new THREE.Vector3(X + 0.9, 4.85 + 0.21, -1 + 0.161), n: new THREE.Vector3(0, 0, 1)};
    A.churchDoor = {pt: new THREE.Vector3(X, 0.6 + 1.5 + 1.54, -1 - 0.51), n: new THREE.Vector3(0, 0, 1)};
    // tower with spire behind the gable
    const tw = new THREE.Group(); tw.position.set(0, 0, -2.6); church.add(tw);
    tw.add(M(B(3.2, 7.2, 3.2), brick, [0, 0.6 + H + 1.9, 0]));
    for (const sx of [-0.75, 0.75]) tw.add(M(B(0.6, 1.6, 0.1), MAT.interior, [sx, 0.6 + H + 3.6, 1.62], [0, 0, 0], {hull: 0, lw: 1.6}));
    tw.add(M(B(3.5, 0.3, 3.5), stoneTrim, [0, 0.6 + H + 5.6, 0]));
    tw.add(M(new THREE.ConeGeometry(2.3, 6.5, 4), MAT.roof, [0, 0.6 + H + 9, 0], [0, Math.PI / 4, 0]));
    tw.add(M(B(0.12, 1.2, 0.12), MAT.iron, [0, 0.6 + H + 12.8, 0], [0, 0, 0], {hull: 0.01}));
    tw.add(M(B(0.7, 0.12, 0.12), MAT.iron, [0, 0.6 + H + 12.9, 0], [0, 0, 0], {hull: 0.01}));
    // needle beams sticking out in front under the church, jackscrews and cribs stay on the ground
    const xs = [-4.2, -3.0, -1.8, 1.8, 3.0, 4.2];
    for (const x of xs) church.add(M(B(0.3, 0.3, 1.6), MAT.timber, [x, 0.15, 0.4]));
    const screws = xs.map((x) => { const j = jackscrew(0.05); j.group.position.set(x, 0, 0.95); g.add(j.group); return j; });
    const cribs = [-5.3, 5.3].map((x) => { const c = crib(11, 1.0); c.group.position.set(x, 0, 0.7); g.add(c.group); return c; });
    g.add(M(B(W + 0.6, 0.22, 1), MAT.brick, [0, 0.11, -0.8])); // old foundation line
    const tA = CUTS[3] + 0.25, tB = CUTS[4] - 1.55;
    anim.push((t) => {
      const L = 0.35 + 1.15 * ramp(t, tA, tB);
      church.position.y = L;
      screws.forEach((j, i) => j.setH(Math.max(0.02, L - 0.07), L * 8 + i));
      cribs.forEach((c) => c.show(Math.floor((L + 0.05) / 0.15)));
    });
    // spare jackscrew standing in the foreground: the camera zooms out of it with the church already behind
    { const sj = jackscrew(0.7); sj.group.position.set(X + 0.6, 0, 8.6); root.add(sj.group);
      root.add(M(B(0.9, 0.12, 0.9), MAT.timber, [X + 0.6, 0.06, 8.6])); sj.group.position.y = 0.12; }
    A.screw3 = {pt: new THREE.Vector3(X + 0.6, 0.12 + 0.22 + 0.35, 8.6 + 0.07), n: new THREE.Vector3(0, 0, 1)};
    // sand sacks in the foreground: the camera dives into the top one -> sand scene
    const pile = [[-0.35, 0, 0], [0.35, 0, 0.05], [0, 0.45, 0.02]].map(([dx, dy, dz], i) => { const sk = sack(170 + i, [X - 1.2 + dx, dy, 9.0 + dz]); sk.rotation.y = 0; root.add(sk); return sk; });
    { root.updateMatrixWorld(true); const rc = new THREE.Raycaster(new THREE.Vector3(X - 1.2, 0.78, 12), new THREE.Vector3(0, 0, -1));
      const hit = rc.intersectObject(pile[2], false)[0];
      A.sack = {pt: hit ? hit.point.clone() : new THREE.Vector3(X - 1.2, 0.78, 9.2), n: new THREE.Vector3(0, 0, 1)}; }
    // workers at the screws
    const w1 = makeCharacter({hat: 'bowler', jacket: '#7a4a3e', jacket2: '#5e3830', seed: 31, armPose: 0.5, tie: '#2f5a4a'});
    w1.root.position.set(X - 2.5, 0, 1.25); root.add(w1.root); chars.push(w1);
    const w2 = makeCharacter({hat: 'cap', jacket: '#5d6b45', jacket2: '#47532f', seed: 32, hatColor: '#6a5440', armPose: 0.6});
    w2.root.position.set(X + 2.45, 0, 1.3); root.add(w2.root); chars.push(w2);
    // 3.000 TON board swings up on "tiga ribu ton"
    const sg = signBoard(['3.000 TON'], {w: 1.9, h: 0.7, post: 0.7, size: 170, seed: 134});
    const hinge = new THREE.Group(); hinge.position.set(X + 3.7, 0, 3.0); hinge.rotation.y = -0.2; hinge.add(sg); root.add(hinge);
    const tn = wordTime(3, 'tiga');
    anim.push((t) => { const k = ramp(t, tn - 0.15, tn + 0.45); hinge.children[0].rotation.x = -Math.PI / 2 * (1 - k); hinge.visible = t > tn - 0.3; });
    // foreground crate + screw parts near the lens
    const fc = crate(null, {s: 0.8, seed: 135}); fc.position.set(X - 4.6, 0, 4.6); fc.rotation.y = 0.3; root.add(fc);
    backdropRow(root, X, 204, -30);
    const rc = rng(304);
    for (let i = 0; i < 5; i++) { const c = cloud(rc); c.position.set(X - 40 + i * 20, 30 + rc() * 8, -90); root.add(c); }
  }

  // ===== L4: sand pumped from the bay fills under raised houses =====
  {
    const X = LOC[4];
    for (const [x, c, s] of [[X - 2.4, '#c9b48a', 141], [X + 1.6, '#a7b7a2', 142], [X + 5.6, '#d6b08f', 143]]) {
      const h = house({color: c, seed: s, body: 4}); h.position.set(x, 1.8, -1.2); root.add(h);
      h.add(M(B(3.5, 0.25, 4.5), MAT.woodDark, [0, -0.12, -2.2]));
      for (const px of [-1.5, 1.5]) for (const pz of [-0.2, -2.2, -4.1]) root.add(M(B(0.22, 1.8, 0.22), MAT.timber, [x + px, 0.9, -1.2 + pz]));
    }
    // raised plank walkway at the new street level, on posts
    const pw = plankWalk(12, 1.4); pw.position.set(X + 1.6, 1.62, 0.6); root.add(pw);
    for (let x = X - 4; x <= X + 7; x += 2.2) for (const z of [0.05, 1.15]) root.add(M(B(0.16, 1.8, 0.16), MAT.timber, [x, 0.9, z]));
    // sand rising underneath
    const sand = new THREE.Mesh(B(30, 1, 12), MAT.sand); ink(sand, {hull: 0, lw: 2});
    sand.position.set(X + 1, 0, -2); root.add(sand);
    // dredge pipe on a trestle, from the bay (right) to a mouth over the street
    const pipeMat = painted('#55606a', 151, [4, 1], (g, w, h) => { for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(30,25,30,0.45)'; g.fillRect(x, 0, 8, h); } }, 0.8);
    const pipe = M(C(0.34, 0.34, 16, 16), pipeMat, [X + 7.8, 3.9, 3.2], [0, 0, Math.PI / 2 + 0.06]);
    root.add(pipe);
    const elbow = M(C(0.3, 0.36, 1.1, 16), pipeMat, [X - 0.3, 3.45, 3.2]);
    root.add(M(new THREE.SphereGeometry(0.36, 16, 10), pipeMat, [X - 0.3, 3.92, 3.2], [0, 0, 0], {edges: false}));
    root.add(elbow);
    for (let x = X + 1.5; x < X + 16; x += 3.2) {
      for (const dz of [-0.45, 0.45]) root.add(M(B(0.16, 3.7, 0.16), MAT.woodDark, [x, 1.85, 3.2 + dz], [dz * 0.2, 0, 0]));
      root.add(M(B(0.2, 0.16, 1.2), MAT.woodDark, [x, 3.5, 3.2]));
    }
    // falling sand-water stream + mound
    const streamTex = paintTex('#d9b97e', {seed: 160, w: 256, h: 512, wear: 0.3, draw: (g, w, h, r) => {
      for (let i = 0; i < 70; i++) { const x = r() * w; g.fillStyle = `rgba(${r() > 0.5 ? '250,235,200' : '140,105,60'},${0.2 + r() * 0.3})`; g.fillRect(x, 0, 2 + r() * 8, h); } // falling streaks
      for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(120,90,50,0.4)'; g.fillRect(r() * w, r() * h, 2, 3); }
    }});
    streamTex.repeat.set(2, 1);
    const stream = M(C(0.22, 0.34, 1, 28), toon('#fff', {map: streamTex, bump: streamTex, bumpScale: 2}), [X - 0.3, 0, 3.2], [0, 0, 0], {hull: 0, edges: true, lw: 1.6, thresh: 80});
    const grains = []; { const rg = rng(161);
      for (let i = 0; i < 40; i++) { const gr = new THREE.Mesh(new THREE.IcosahedronGeometry(0.018 + rg() * 0.02, 0), toon(rg() > 0.5 ? '#d9b97e' : '#c09a5e')); gr.userData = {a: rg() * 6.28, v: 0.6 + rg() * 0.8, ph: rg()}; root.add(gr); grains.push(gr); } }
    root.add(stream);
    const mound = M(new THREE.ConeGeometry(1.5, 0.9, 20), MAT.sand, [X - 0.3, 0, 3.1], [0, 0, 0], {hull: 0.02, edges: false});
    root.add(mound);
    const sign = signBoard(['PASIR DARI TELUK'], {w: 2.0, h: 0.52, post: 0.1, size: 120, seed: 152});
    sign.position.set(X + 1.15, 3.45, 3.78); root.add(sign);
    const man = makeCharacter({hat: 'top', glasses: true, jacket: '#3e5c7a', jacket2: '#2f4760', seed: 41});
    man.root.position.set(X + 0.5, 1.85, 0.7); root.add(man.root); chars.push(man);
    A.sand = {pt: new THREE.Vector3(X - 0.3, 2.0, 3.2 + 0.27), n: new THREE.Vector3(0, 0, 1)}; // falling sand stream from the bay pipe
    A.door4 = {pt: new THREE.Vector3(X - 2.4 + 0.748, 1.8 + 1.03, -1.2 - 0.31), n: new THREE.Vector3(0, 0, 1)};
    const tS = wordTime(4, 'kini'), tE = wordTime(4, 'teluk', 'end');
    anim.push((t) => {
      const k = ramp(t, tS - 0.6, tE + 0.2);
      const lvl = 0.05 + 1.5 * k;
      sand.scale.y = lvl; sand.position.y = lvl / 2;
      mound.position.y = lvl + 0.4; mound.scale.setScalar(0.6 + 0.4 * k);
      const top = 2.95, bot = lvl + 0.75; stream.scale.y = top - bot; stream.position.y = (top + bot) / 2;
      streamTex.offset.y = t * 1.6; // sand pours down
      for (const gr of grains) { const u = (t * gr.userData.v + gr.userData.ph) % 1; const rr = 0.3 + u * 0.7;
        gr.position.set(X - 0.3 + Math.cos(gr.userData.a) * rr, bot - 0.35 + Math.sin(u * Math.PI) * 0.35, 3.2 + Math.sin(gr.userData.a) * rr); }
    });
    // foreground barrel near lens
    const fb = barrel(153); fb.position.set(X - 4.0, 0, 5.2); root.add(fb);
    backdropRow(root, X, 205, -28);
    const rc = rng(305);
    for (let i = 0; i < 4; i++) { const c = cloud(rc); c.position.set(X - 30 + i * 22, 26 + rc() * 8, -80); root.add(c); }
  }

  // ===== realism pass: street props per location =====
  const add = (o, p, ry = 0, rz = 0, rx = 0) => { o.position.set(...p); o.rotation.set(rx, ry, rz); root.add(o); return o; };
  { // L0 flood
    const X = LOC[0];
    add(telegraphLine([[X - 14, -7, 0.05], [X - 4, -7.5, 0.16], [X + 6, -8, -0.1], [X + 16, -8, 0.02]], 7.5), [0, -0.4, 0]);
    add(wagon(1, false), [X - 4.2, -0.35, 1.0], 0.6, 0.22, 0.12);
    for (let i = 0; i < 5; i++) add(sack(40 + i), [X - 2 + i * 1.7, 0.02, 1.5 + (i % 2) * 2.2], i, 1.4, 0.3);
    add(barrel(54), [X + 3.2, 0.1, 3.8], 0.4, 0, 1.5);
    add(M(B(0.9, 2.0, 0.08), MAT.woodDark, [0, 0, 0]), [X + 5.5, 0.36, 0.6], 0.5, 0, -Math.PI / 2 + 0.05); // floating door
    add(stones(61, X + 1, -1, 8, 3), [0, 0.28, 0]);
  }
  { // L1 street
    const X = LOC[1];
    add(ruts(X - 20, X + 20, 4.4, 1), [0, 0, 0]);
    add(wagon(2), [X + 4.4, 0, 3.8], -0.35);
    for (const [x, z, s2] of [[X - 1.4, 4.6, 0.8], [X + 1.8, 6.2, 1.1], [X - 4.6, 6.8, 0.9]]) root.add(puddle(70 + x, x, z, s2, '#a9c3cc'));
    add(telegraphLine([[X - 18, -8], [X - 6, -8.5], [X + 6, -8], [X + 18, -8.5]], 8.5), [0, 0, 0]);
    for (let i = 0; i < 3; i++) add(sack(80 + i), [X + 2.0 + i * 0.45, 0.22, 0.15 + (i % 2) * 0.2]);
    add(bucket(1), [X - 1.7, 0.22, 1.0]);
    root.add(grass(91, X - 3, 1.6, 6, 1.6)); root.add(grass(92, X + 4.5, 1.7, 6, 1.6));
    add(stones(93, X, 3.2, 14, 5), [0, 0, 0]);
  }
  { // L2 jacked street
    const X = LOC[2];
    add(ruts(X - 20, X + 20, 5.2, 2), [0, 0, 0]);
    add(wagon(3, false), [X + 7.4, 0, 3.0], -0.5);
    for (let i = 0; i < 5; i++) add(M(B(2.2, 0.16, 0.2), MAT.timber, [0, 0, 0]), [X + 7.4 + (i % 3) * 0.05, 1.03 + Math.floor(i / 3) * 0.17, 3.0 + (i % 3) * 0.24 - 0.24], -0.5);
    add(ladder(4.2), [X + 5.4, 0, -0.35], 0, 0, -0.18);
    add(wheelbarrow(1, null), [X + 3.4, 0, 3.7], 2.6);
    add(bucket(2), [X - 2.9, 0, 0.9]); add(bucket(3), [X + 1.1, 0, 1.0]);
    add(shovel(), [X - 3.0, 0.02, 0.9], 0.2, 0.18);
    for (const [x, z, s2] of [[X + 4.6, 7.4, 0.6]]) root.add(puddle(110 + x, x, z, s2, '#a3bfca'));
    add(telegraphLine([[X - 18, -9], [X - 6, -9.5], [X + 6, -9], [X + 18, -9.5]], 8.8), [0, 0, 0]);
    root.add(grass(111, X - 6.5, 2, 6, 1.6)); root.add(grass(112, X + 6, 1.2, 5, 1.4));
    add(stones(113, X, 4, 16, 6), [0, 0, 0]);
  }
  { // L3 church
    const X = LOC[3];
    for (let i = 0; i < 6; i++) add(sack(130 + i), [X - 5.4 + (i % 3) * 0.5, Math.floor(i / 3) * 0.45, 3.3 + (i % 2) * 0.2]);
    for (let i = 0; i < 8; i++) add(M(B(1.6, 0.15, 0.2), MAT.timber, [0, 0, 0]), [X + 6.6, 0.075 + Math.floor(i / 4) * 0.15, 2.2 + (i % 4) * 0.25], 0.1);
    add(bucket(4), [X - 1.2, 0, 1.4]); add(bucket(5), [X + 1.0, 0, 1.6]);
    add(ladder(6), [X - 6.0, 0, -0.6], 0, 0, 0.12);
    add(wagon(4), [X - 9.5, 0, 4.0], 0.5);
    add(ruts(X - 20, X + 20, 6.0, 3), [0, 0, 0]);
    for (const [x, z, s2] of [[X - 6.6, 8.6, 0.8]]) root.add(puddle(140 + x, x, z, s2, '#a3bfca'));
    add(telegraphLine([[X - 20, -10], [X - 8, -10], [X + 8, -10.5], [X + 20, -10]], 9), [0, 0, 0]);
    root.add(grass(141, X - 8, 1.5, 7, 2)); root.add(grass(142, X + 8.5, 1.0, 7, 2));
    add(stones(143, X, 5, 18, 7), [0, 0, 0]);
  }
  { // L4 sand fill
    const X = LOC[4];
    add(wheelbarrow(2), [X - 3.4, 0, 5.2], 0.7);
    add(shovel(), [X - 2.5, 0.02, 5.6], 0, -0.2);
    add(picketFence(7, 3), [X - 8, 0, 4.6], 0.04);
    add(bucket(6), [X + 3.4, 0, 5.0]);
    add(telegraphLine([[X - 18, -9.5], [X - 6, -10], [X + 6, -9.5], [X + 18, -10]], 9), [0, 0, 0]);
    root.add(grass(161, X + 6, 5.6, 6, 1.6)); root.add(grass(162, X - 6, 6.2, 6, 1.6));
    add(stones(163, X, 6.4, 14, 5), [0, 0, 0]);
    const wk = makeCharacter({hat: 'cap', jacket: '#7a4a3e', jacket2: '#5e3830', seed: 42, hatColor: '#4a3c3a', armPose: 0.5});
    wk.root.position.set(X + 2.9, 1.85, 0.7); root.add(wk.root); chars.push(wk);
  }

  return {scene, root, sky, key, hemi, anim, chars, A};
}

// ---------- camera plan (see camera_plan.md) ----------
const V = (a) => new THREE.Vector3(...a);
// Continuous camera. Each location opens by zooming OUT of a surface and ends by zooming IN to a matching one.
// Both halves of a hand-off use the same exponential zoom (constant apparent zoom rate), so speed is equal on both sides.
// Dive = the whole approach from a held framing into the object's surface (and, mirrored, out of the next one).
// It runs in log-distance to the anchor, so the apparent zoom only ever ACCELERATES - never slows or stops -
// and reaches the same rate R at the surface on both sides of every hand-off.
// profile h(x) = (1-w) x^2 + w x^P : starts at rest (from the hold), ends at rate R.
export const ZOOM = {NEAR: 0.09, D0: 0.85, R: 12, P: 10, MOVE: 1.2}; // MOVE: every dive and every in-location move lasts this long
function diveTable(pc, lc, u0, u1, a) {
  const rows = [];
  for (let k = 0; k <= 80; k++) {
    const u = u0 + (u1 - u0) * k / 80; const p = pc.getPoint(u);
    rows.push({p, l: lc.getPoint(u), ld: Math.log(Math.max(p.distanceTo(a.pt), ZOOM.D0))});
  }
  for (let k = 1; k <= 30; k++) {             // straight in along the surface normal, D0 -> NEAR
    const d = ZOOM.D0 * Math.pow(ZOOM.NEAR / ZOOM.D0, k / 30);
    rows.push({p: a.pt.clone().addScaledVector(a.n, d), l: a.pt.clone(), ld: Math.log(d)});
  }
  for (let k = 1; k < rows.length; k++) rows[k].ld = Math.min(rows[k].ld, rows[k - 1].ld - 1e-5); // monotone
  return rows;
}
// x: 0 = at the hold (rest), 1 = at the surface; T: duration of the dive
export function diveAt(D, x, T) {
  const L0 = D.rows[0].ld, L1 = D.rows[D.rows.length - 1].ld, span = L0 - L1;
  const k = ZOOM.R * T / span, w = Math.min(1, Math.max(0, (k - 2) / (ZOOM.P - 2)));
  const h = (1 - w) * x * x + w * Math.pow(x, ZOOM.P);
  const target = L0 - span * h, R = D.rows;
  let lo = 0, hi = R.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R[m].ld > target) lo = m; else hi = m; }
  const f = (R[lo].ld - target) / Math.max(1e-9, R[lo].ld - R[hi].ld);
  return {p: R[lo].p.clone().lerp(R[hi].p, f), l: R[lo].l.clone().lerp(R[hi].l, f)};
}
const at = (a, d, up = 0) => ({p: a.pt.clone().addScaledVector(a.n, d).add(new THREE.Vector3(0, up, 0)).toArray(), l: a.pt.toArray()});
// Each location: zoom OUT of the surface -> settle -> HOLD still on the scene -> (same location: calm move -> hold)
// -> only when the next scene is in another location: move to the object and zoom IN.
// key: camera arrives at t and stays still for h seconds.
export function shotPlan(A) {
  const T = SHOT_T, D = 0, D0 = ZOOM.D0;
  const M = ZOOM.MOVE;
  // h = hold at the key; a key's hold ends exactly when the next move/dive (M seconds) has to start
  const shots = [
    {loc: 0, outA: A.sign0, keys: [
      {t: T[0], h: 1.0, ...at(A.crate, 1.25, 0.15)},
      {t: 1.0 + M, h: T[1] - M - (1.0 + M), p: [-0.2, 3.1, 6.8], l: [0.8, 0.8, -1.4], r: 0.03},
      {t: T[1], ...at(A.sign0, D0)}]},
    {loc: 2, inA: A.banner, outA: A.screw2, keys: [
      {t: T[1], ...at(A.banner, D0)},
      {t: T[1] + M, h: 8.0 - (T[1] + M), p: [75.4, 2.4, 8.4], l: [75.6, 1.8, 1.0]},     // trio + banner: "menolak pergi"
      {t: 8.0 + M, h: T[2] - M - (8.0 + M), p: [79.6, 1.7, 8.0], l: [80.4, 0.9, 0.5]},  // same street (no zoom): houses on jacks, "2.156"
      {t: T[2], ...at(A.screw2, D0)}]},
    {loc: 3, inA: A.screw3, outA: A.sack, keys: [
      {t: T[2], ...at(A.screw3, D0)},
      {t: T[2] + M, h: T[3] - M - (T[2] + M), p: [120.0, 1.7, 11.2], l: [120.0, 3.6, 0], r: 0.02},
      {t: T[3], ...at(A.sack, D0)}]},
    {loc: 4, inA: A.sand, keys: [
      {t: T[3], ...at(A.sand, D0)},
      {t: T[3] + M, h: 9, p: [160.5, 3.45, 10.4], l: [160.2, 2.4, 1.5]}]},
  ];
  return shots.map((s) => {
    const P = s.keys.map((k) => V(k.p)), n = P.length;
    const pc = new THREE.CatmullRomCurve3(P, false, 'centripetal');
    const lc = new THREE.CatmullRomCurve3(s.keys.map((k) => V(k.l)), false, 'centripetal');
    const T = s.keys.map((k) => k.t), H = s.keys.map((k) => k.h || 0);
    const out = {...s, v0: 0, v1: 0, pc, lc, R: s.keys.map((k) => k.r || 0), T, H};
    if (s.inA) out.diveIn = {rows: diveTable(pc, lc, 1 / (n - 1), 0, s.inA)};          // from first hold back to the surface
    if (s.outA) out.diveOut = {rows: diveTable(pc, lc, (n - 2) / (n - 1), 1, s.outA)}; // from last hold into the surface
    return out;
  });
}

// path position 0..1 for a shot: holds are still, every move eases from rest to rest
// (except the ends that meet a zoom, which keep the zoom speed v0/v1, in multiples of the move's average speed)
export function pathU(s, t) {
  const n = s.T.length;
  for (let i = 0; i < n - 1; i++) {
    const a = s.T[i] + s.H[i], b = s.T[i + 1];
    if (t < a) return i / (n - 1);
    if (t <= b) {
      const x = (t - a) / (b - a), x2 = x * x, x3 = x2 * x;
      const m0 = i === 0 ? s.v0 : 0, m1 = i === n - 2 ? s.v1 : 0;
      return (i + (-2 * x3 + 3 * x2) + m0 * (x3 - 2 * x2 + x) + m1 * (x3 - x2)) / (n - 1);
    }
  }
  return 1;
}

export function shotAt(t) {
  let i = 0; while (i < SHOT_T.length - 2 && t >= SHOT_T[i + 1]) i++;
  return i;
}
export {ease};
