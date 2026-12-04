// All five locations in one scene at different x offsets, plus per-frame animation.
import * as THREE from 'three';
import {
  scatterGround,
  paintTex, MAT, initMats, M, B, C, ink, toon, painted, drawSiding, drawWood, house, jackscrew, crib, barrel, crate, lampPost,
  signBoard, banner, plankWalk, farHouse, rowboat, ground, waterSurface, waveH, skyDome, cloud, textTex, rng, facade, drawBrick,
} from './kit.js';
import {makeCharacter} from './char.js';
import {wagon, sack, picketFence, telegraphLine, wheelbarrow, ladder, bucket, shovel, grass, puddle, stones, ruts} from './props.js';
import {CUTS, TOTAL, S, wordTime, ramp, ease} from './timing.js';
// 5 locations (flood, street, church, sand, seawall) with 4 seamless dive hand-offs at these sentence gaps
export const SHOT_T = [0, CUTS[2], CUTS[5], CUTS[7], CUTS[9], TOTAL];
export const SHOT_LOC = [0, 2, 3, 4, 1];
// 1915 storm at the seawall: 0 = calm, 1 = full storm
export const STORM = {key: '#c9d2da', ki: 0.95, sky: '#5f7381', skyBot: '#9fb0b8', fog: '#8d9aa0', hemiS: '#b3c0c6', hemiG: '#5a5248', hi: 1.15, near: 10, far: 60};
export const stormK = (t) => ramp(t, S[10].start - 0.6, S[10].start + 1.6) * (1 - ramp(t, S[11].end + 0.3, S[12].start + 1.2));

export const LOC = [0, 40, 80, 120, 160];

// light / fog / sky per location (shot index)
export const LOOK = [
  {key: '#fff0d6', ki: 2.5, sky: '#5f9fd0', skyBot: '#dcebf2', fog: '#d4e2e8', hemiS: '#dcebf2', hemiG: '#8a6c50', hi: 1.25, near: 30, far: 120},
  {key: '#fff0d0', ki: 2.8, sky: '#4f9ad6', skyBot: '#e2f0f6', fog: '#d8e8ee', hemiS: '#e6f0f2', hemiG: '#90704f', hi: 1.25, near: 35, far: 140},
  {key: '#ffecc8', ki: 2.8, sky: '#539cd4', skyBot: '#e4eff2', fog: '#dae6ea', hemiS: '#e8eff0', hemiG: '#8f6e50', hi: 1.25, near: 38, far: 140},
  {key: '#ffeac2', ki: 2.8, sky: '#4d98d2', skyBot: '#e2edf0', fog: '#d8e4e8', hemiS: '#e8eeee', hemiG: '#8f6e50', hi: 1.25, near: 45, far: 160},
  {key: '#fff0d0', ki: 2.8, sky: '#4f9ad6', skyBot: '#e2f0f6', fog: '#d8e8ee', hemiS: '#e6f0f2', hemiG: '#90704f', hi: 1.25, near: 38, far: 140},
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
  return {group: g, set, top};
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
    anim.push((t, cam) => { if (Math.abs(cam.x - X) < 30) water.userData.update(t); });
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
    // a survivor rows across the flood
    { const boat = rowboat(91); root.add(boat);
      const rower = makeCharacter({hat: 'bowler', jacket: '#5e4a3a', jacket2: '#4a392c', seed: 92, action: 'row', prop: 'oars', scale: 0.9}); boat.add(rower.root); rower.root.position.set(0.2, -0.05, 0); chars.push(rower);
      anim.push((t) => { const x = X - 5.5 + t * 0.42, z = -0.6; boat.position.set(x, 0.12 + waveH(x, z, t), z); boat.rotation.set((waveH(x, z + 0.6, t) - waveH(x, z - 0.6, t)) * 0.8, Math.PI / 2 + 0.15, (waveH(x - 1.2, z, t) - waveH(x + 1.2, z, t)) * 0.4); }); }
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

  // ===== L1: the seawall (1902-04), and the 1915 storm it held back =====
  {
    const X = LOC[1];
    // concrete seawall with a curved (concave) sea face, 5.2 m high, running along x; sea is toward +z
    const concrete = painted('#bdb6a8', 181, [0.25, 0.25], (g, w, h, r) => {
      for (let y = 0; y < h; y += 40) { g.fillStyle = 'rgba(60,55,50,0.18)'; g.fillRect(0, y, w, 2); }          // formwork lifts
      for (let i = 0; i < 40; i++) { const x = r() * w; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(70,75,70,0)'); gr.addColorStop(1, 'rgba(70,75,70,0.22)'); g.fillStyle = gr; g.fillRect(x, r() * h * 0.5, 3 + r() * 10, h); } // salt and water streaks
      for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '90,85,78' : '235,230,220'},0.3)`; g.fillRect(r() * w, r() * h, 2, 2); } // aggregate
    }, 1, {bumpScale: 2, w: 1024});
    const prof = new THREE.Shape();
    const P = [[-2.2, 0], [2.6, 0], [2.6, 0.5]];
    for (let i = 1; i <= 16; i++) { const u = i / 16; const z = (1 - u) * (1 - u) * 2.6 + 2 * (1 - u) * u * 0.3 + u * u * 0.45; const y = (1 - u) * (1 - u) * 0.5 + 2 * (1 - u) * u * 0.8 + u * u * 5.0; P.push([z, y]); }
    P.push([0.75, 5.2], [-2.2, 5.2]);
    prof.moveTo(-P[0][0], P[0][1]); for (const [z, y] of P.slice(1)) prof.lineTo(-z, y);
    const wg = new THREE.ExtrudeGeometry(prof, {depth: 38, bevelEnabled: false, curveSegments: 4}); wg.rotateY(Math.PI / 2); wg.translate(X - 19, 0, 0);
    root.add(M(wg, concrete, [0, 0, 0], [0, 0, 0], {hull: 0.02, lw: 2, thresh: 40}));
    // land behind the wall at the raised grade, walkway, rail posts
    root.add(M(B(38, 5.2, 40), MAT.sand, [X, 2.6, -22.2], [0, 0, 0], {hull: 0, lw: 1.6}));
    for (let x = X - 18; x < X + 19; x += 2) root.add(M(B(0.12, 0.9, 0.12), MAT.iron, [x, 5.65, 0.35], [0, 0, 0], {hull: 0.006, lw: 1.2}));
    root.add(M(B(38, 0.08, 0.08), MAT.iron, [X, 6.05, 0.35], [0, 0, 0], {hull: 0, lw: 1.2}));
    // town on the raised ground behind the wall
    for (const [x, c, sd] of [[X - 7, '#c9b48a', 191], [X - 2.5, '#a7b7a2', 192], [X + 2.2, '#d6b08f', 193], [X + 6.8, '#c7c0b0', 194]]) { const h = house({color: c, seed: sd, body: 4}); h.position.set(x, 5.2, -7.5); root.add(h); }
    { const r = rng(206); for (let x = X - 16; x < X + 16; x += 5 + r() * 2) { const h = farHouse(r, ['#c9b48a', '#b7c2a8', '#d2a98a', '#c7c0b0'][Math.floor(r() * 4)]); h.position.set(x, 5.2, -18 - r() * 8); root.add(h); } }
    // sand beach sloping down to the sea, granite riprap at the toe
    const beach = M(B(38, 0.6, 14), MAT.sand, [X, 0.3, 8.8], [Math.atan(1.3 / 11.6), 0, 0], {hull: 0, lw: 1.4});
    beach.position.y = 0.25; root.add(beach);
    { const r = rng(195); for (let i = 0; i < 70; i++) { const sz = 0.22 + r() * 0.35; const rk = M(new THREE.DodecahedronGeometry(sz, 0), painted(['#7c7770', '#6a6560', '#8b857b'][i % 3], 196 + (i % 3), [1, 1], null, 1.2), [X - 18 + r() * 36, 0.5 + sz * 0.3, 2.9 + r() * 1.2], [r() * 3, r() * 3, r() * 3], {hull: 0.012, edges: false}); rk.scale.y = 0.7; root.add(rk); } }
    // tide staff with a 5 m scale standing against the wall
    const staff = new THREE.Group(); staff.position.set(X + 2.2, 0, 2.75); root.add(staff);
    const scaleTex = paintTex('#f1e6cf', {seed: 197, w: 64, h: 640, wear: 0.6, draw: (g, w, h) => { for (let m = 0; m < 5; m++) { g.fillStyle = m % 2 ? '#f1e6cf' : '#8c2f2a'; g.fillRect(0, h - (m + 1) * 128, w, 128); g.fillStyle = '#351f22'; g.font = 'bold 40px Georgia'; g.textAlign = 'center'; g.fillText(String(m + 1), w / 2, h - (m + 1) * 128 + 30); } }});
    staff.add(M(B(0.2, 5.2, 0.08), [MAT.wood, MAT.wood, MAT.wood, MAT.wood, toon('#fff', {map: scaleTex}), MAT.wood], [0, 2.6, 0]));
    const mark = signBoard(['5 METER'], {w: 1.3, h: 0.42, post: 0, size: 150, seed: 198}); mark.position.set(X + 2.2, 5.0, 2.82); mark.scale.setScalar(1); root.add(mark);
    // people on the wall walk
    for (const [x, o] of [[X - 3.2, {hat: 'bowler', jacket: '#3e5c7a', jacket2: '#2f4760', seed: 51}], [X - 2.3, {hat: 'none', jacket: '#8c5a6a', jacket2: '#6e4252', seed: 52, hair: '#3a2a22', tie: '#f1e6cf'}], [X + 4.8, {hat: 'cap', jacket: '#5d6b45', jacket2: '#47532f', seed: 53, hatColor: '#6a5440'}]]) {
      const c = makeCharacter(o); c.root.position.set(x, 5.2, -0.6); root.add(c.root); chars.push(c);
      anim.push((t) => { const k = stormK(t); c.state.action = t > S[12].start - 0.5 ? 'waveBoth' : k > 0.3 ? 'holdHat' : 'idle';
        const walk = t < S[10].start - 0.5; c.state.walking = walk ? 1 : 0; c.root.position.x = x + (walk ? Math.sin(t * 0.25 + x) * 1.2 : Math.sin((S[10].start - 0.5) * 0.25 + x) * 1.2); });
    }
    // the sea: calm, then the 1915 storm swell rolls in and bursts on the wall
    const beachH = (x, z) => (z < 2.45 ? 6 : z < 15.8 ? 0.55 - (z - 8.8) * 0.112 : -0.3);
    const sea = waterSurface(38, 74, {color: '#5f817e', seg: 170, ground: beachH}); sea.position.set(X, 0.32, 39.2); root.add(sea);
    // spray: physical bursts. Each wall segment is hit when the swell crest reaches it; water runs up the curved
    // face, is thrown up and back out over the beach, then falls. Two layers: soft mist clouds + bright droplets.
    const puff = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    const sprayLayer = (n, seed, size, alpha) => {
      const pos = new Float32Array(n * 3), al = new Float32Array(n), sz = new Float32Array(n), D = []; const r = rng(seed);
      for (let i = 0; i < n; i++) D.push({x: X - 17 + r() * 34, ph: r() * 0.25, vy: 6 + r() * 7, vz: 0.6 + r() * 2.6, vx: (r() - 0.5) * 1.6, s: size * (0.5 + r()), life: 1.2 + r() * 0.9});
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aA', new THREE.BufferAttribute(al, 1)); geo.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
      const mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {tex: {value: puff}, uOp: {value: 0}, uCol: {value: new THREE.Color('#eef2f2')}, uScale: {value: 900}},
        vertexShader: 'attribute float aA; attribute float aS; varying float vA; uniform float uScale; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vA = aA * smoothstep(4.0, 10.0, -mv.z); gl_PointSize = aS * uScale / max(0.5, -mv.z); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform sampler2D tex; uniform float uOp; uniform vec3 uCol; varying float vA; void main(){ vec4 c = texture2D(tex, gl_PointCoord); gl_FragColor = vec4(uCol, c.a * vA * uOp); }'});
      const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; root.add(pts);
      return {pts, pos, al, sz, D, geo, mat, alpha};
    };
    const mist = sprayLayer(220, 199, 0.6, 0.2), drops = sprayLayer(900, 211, 0.1, 0.9);
    const PER = 6.2832 / 1.4; // swell period at the wall
    const sprayUpdate = (L, t, k, level) => {
      L.mat.uniforms.uOp.value = L.alpha * k; L.pts.visible = k > 0.02;
      for (let i = 0; i < L.D.length; i++) {
        const d = L.D[i];
        // time since this segment was last hit (the crest travels along the wall)
        const hitPh = (t / PER - (Math.sin(d.x * 0.15) * 0.6) / 6.2832 + d.ph) % 1; const a = hitPh * PER;
        if (a > d.life) { L.al[i] = 0; L.pos[i * 3 + 1] = -10; continue; }
        const up = Math.min(a, 0.3), fly = Math.max(0, a - 0.3);
        const y = 0.8 + level + d.vy * a * (0.75 + 0.5 * k) - 4.9 * a * a;
        const z = 2.4 - 1.8 * (up / 0.3) * (y < 5 ? 1 : 0.8) + d.vz * fly;                       // up the concave face, then thrown out
        L.pos[i * 3] = d.x + d.vx * a; L.pos[i * 3 + 1] = Math.max(-5, y); L.pos[i * 3 + 2] = z;
        L.al[i] = (1 - a / d.life) * (y > level ? 1 : 0); L.sz[i] = d.s * (1 + a * 1.4);
      }
      L.geo.attributes.position.needsUpdate = true; L.geo.attributes.aA.needsUpdate = true; L.geo.attributes.aS.needsUpdate = true;
    };
    // ---- the beach before the storm: bathers' tents, parasols, deck chairs, a rowboat, a sandcastle, gulls, people
    const bY = (z) => 0.55 - (z - 8.8) * 0.112;
    const beachGrp = new THREE.Group(); root.add(beachGrp);
    const stripe = (c1, c2, sd) => painted(c1, sd, [1, 1], (g, w, h) => { for (let x = 0; x < w; x += 64) { g.fillStyle = c2; g.fillRect(x, 0, 32, h); } }, 0.6, {bumpScale: 0.5});
    for (const [x, z, c2, sd] of [[X - 6.5, 5.0, '#8c2f2a', 221], [X - 4.2, 4.6, '#3e5c7a', 222], [X + 7.5, 4.8, '#8c2f2a', 223]]) { // bathing tents
      const tent = new THREE.Group(); tent.position.set(x, bY(z), z); beachGrp.add(tent);
      const tm = stripe('#f1e6cf', c2, sd);
      tent.add(M(new THREE.CylinderGeometry(0.75, 0.85, 1.6, 12, 1, true), toon('#fff', {map: tm.map, side: THREE.DoubleSide}), [0, 0.8, 0], [0, 0, 0], {hull: 0, lw: 1.4, thresh: 60}));
      tent.add(M(new THREE.ConeGeometry(0.95, 0.8, 12), tm, [0, 2.0, 0], [0, 0, 0], {hull: 0.01, lw: 1.4, thresh: 60}));
      tent.add(M(C(0.02, 0.02, 0.5, 6), MAT.woodDark, [0, 2.6, 0], [0, 0, 0], {hull: 0, edges: false}));
    }
    const parasols = [];
    for (const [x, z, c2, sd] of [[X + 2.8, 7.4, '#3e5c7a', 224], [X - 1.4, 6.6, '#a3352c', 225]]) {
      const pg = new THREE.Group(); pg.position.set(x, bY(z), z); beachGrp.add(pg); parasols.push(pg);
      pg.add(M(C(0.025, 0.025, 2.1, 6), MAT.woodDark, [0, 1.05, 0], [0, 0, 0], {hull: 0.005, edges: false}));
      pg.add(M(new THREE.ConeGeometry(1.1, 0.45, 16, 1, true), toon('#fff', {map: stripe('#f1e6cf', c2, sd).map, side: THREE.DoubleSide}), [0, 2.05, 0], [0, 0, 0], {hull: 0, lw: 1.4, thresh: 60}));
    }
    for (const [x, z, ry] of [[X + 2.2, 7.9, 0.3], [X + 3.4, 8.1, -0.2]]) { // wooden deck chairs
      const ch = new THREE.Group(); ch.position.set(x, bY(z), z); ch.rotation.y = ry; beachGrp.add(ch);
      ch.add(M(B(0.6, 0.05, 0.9), stripe('#e9dcc0', '#2f5a4a', 226), [0, 0.35, 0], [-0.35, 0, 0], {hull: 0, lw: 1.2}));
      for (const sx of [-0.3, 0.3]) { ch.add(M(B(0.04, 0.05, 1.0), MAT.wood, [sx, 0.32, 0], [-0.35, 0, 0], {hull: 0, lw: 1.1})); ch.add(M(B(0.04, 0.55, 0.04), MAT.wood, [sx, 0.27, 0.25], [0.3, 0, 0], {hull: 0, lw: 1.1})); }
    }
    { // rowboat pulled up on the sand
      const rb = rowboat(227); rb.position.set(X - 2.4, bY(9.4) + 0.05, 9.4); rb.rotation.set(0.05, 0.9, 0.08); beachGrp.add(rb); }
    { // sandcastle with a little flag
      const sc = new THREE.Group(); sc.position.set(X + 0.9, bY(6.2), 6.2); beachGrp.add(sc);
      sc.add(M(C(0.3, 0.36, 0.25, 10), MAT.sand, [0, 0.12, 0], [0, 0, 0], {hull: 0.008, edges: false}));
      for (const [dx, dz] of [[-0.25, 0], [0.25, 0], [0, -0.22]]) sc.add(M(C(0.09, 0.1, 0.3, 8), MAT.sand, [dx, 0.35, dz], [0, 0, 0], {hull: 0.006, edges: false}));
      sc.add(M(C(0.006, 0.006, 0.3, 4), MAT.woodDark, [0.25, 0.6, 0], [0, 0, 0], false));
      sc.add(M(B(0.12, 0.07, 0.005), toon('#a3352c'), [0.31, 0.72, 0], [0, 0, 0], false));
      sc.add(M(new THREE.CylinderGeometry(0.1, 0.08, 0.15, 10), toon('#b23a2e'), [0.5, 0.08, 0.2], [0, 0, 0], {hull: 0.004, edges: false})); // bucket
    }
    { const r = rng(228); for (let i = 0; i < 7; i++) { const z = 3.4 + r() * 7; const dw = M(B(0.8 + r() * 1.2, 0.08, 0.12), MAT.woodDark, [X - 12 + r() * 24, bY(z) + 0.04, z], [0, r() * 3, 0], {hull: 0.006, lw: 1.2}); beachGrp.add(dw); } } // driftwood
    // stairs from the beach up the wall
    for (let i = 0; i < 16; i++) root.add(M(B(1.2, 0.33, 0.35), concrete, [X - 9.5, 0.6 + i * 0.3, 2.6 - i * 0.14], [0, 0, 0], {hull: 0, lw: 1.2}));
    // gulls
    const gulls = []; { const r = rng(229); for (let i = 0; i < 7; i++) { const gg = new THREE.Group(); const wm = new THREE.MeshBasicMaterial({color: '#f4f2ee', side: THREE.DoubleSide});
      for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.1), wm); w.position.x = sd * 0.17; const piv = new THREE.Group(); piv.add(w); piv.userData.sd = sd; gg.add(piv); }
      gg.userData = {cx: X - 4 + r() * 10, cz: 6 + r() * 8, rad: 2 + r() * 4, y: 5 + r() * 4, sp: 0.3 + r() * 0.3, ph: r() * 6}; root.add(gg); gulls.push(gg); } }
    // beach people: they enjoy the calm day, then leave toward the stairs when the storm comes
    const beachPeople = [
      {o: {hat: 'none', jacket: '#e9c9c0', jacket2: '#c99a8f', seed: 231, hair: '#3a2a22', tie: '#f1e6cf', prop: 'parasol', action: 'parasol', speed: 0.8}, p: [X - 2.0, 6.6], walkTo: [X + 1.2, 6.2], leave: -0.6},
      {o: {hat: 'top', jacket: '#3e5c7a', jacket2: '#2f4760', seed: 232, speed: 0.8}, p: [X - 1.4, 6.8], walkTo: [X + 1.8, 6.4], leave: -0.5},
      {o: {hat: 'none', jacket: '#4f6f8a', jacket2: '#3b5569', seed: 233, scale: 0.62, prop: 'spade', action: 'dig'}, p: [X + 0.4, 5.6], leave: -1.5},
      {o: {hat: 'cap', jacket: '#5d6b45', jacket2: '#47532f', seed: 234, hatColor: '#6a5440', prop: 'rod', action: 'fish'}, p: [X + 6.5, 7.6], leave: -3.0},
      {o: {hat: 'bowler', jacket: '#7a4a3e', jacket2: '#5e3830', seed: 235, action: 'wave'}, p: [X - 3.0, 7.6], leave: 0.2},
    ].map((b) => { const c = makeCharacter(b.o); root.add(c.root); chars.push(c); return {...b, c}; });
    const tCalm = S[9].start - 0.3, tLeave = S[10].start - 1.0;
    anim.push((t, cam) => {
      if (Math.abs(cam.x - X) > 30) return;
      for (const b of beachPeople) {
        let [x, z] = b.p; let walking = 0;
        if (b.walkTo) { const u = Math.min(1, Math.max(0, (t - tCalm) / 4.5)); x += (b.walkTo[0] - x) * u; z += (b.walkTo[1] - z) * u; walking = u > 0 && u < 1 ? 1 : 0; } // strolling couple
        const lu = Math.max(0, t - tLeave - b.leave);                                    // leave toward the stairs at -x
        if (lu > 0) { x -= lu * 3.2; z -= Math.min(lu * 0.5, z - 3.2); walking = 1; b.c.state.action = b.o.prop === 'parasol' ? 'parasol' : 'holdHat'; }
        b.c.state.walking = walking; b.c.root.visible = x > X - 9.6;
        b.c.root.position.set(x, bY(z), z);
      }
      const k = stormK(t);
      for (const pg of parasols) { // the wind tears the parasols away
        const bl = Math.max(0, k - 0.35) * 2.5; pg.userData.p0 ||= pg.position.clone();
        pg.position.set(pg.userData.p0.x - bl * 6, pg.userData.p0.y + bl * 2.5, pg.userData.p0.z - bl * 1.5); pg.rotation.set(bl * 2.2, 0, Math.sin(t * 7 + pg.userData.p0.x) * 0.25 * k + bl * 3); pg.visible = bl < 1.4; }
      for (const g of gulls) { const u = g.userData; const a = t * u.sp + u.ph; g.position.set(u.cx + Math.cos(a) * u.rad, u.y + Math.sin(t * 0.8 + u.ph) * 0.3, u.cz + Math.sin(a) * u.rad); g.rotation.y = -a; g.visible = k < 0.4;
        for (const piv of g.children) piv.rotation.z = piv.userData.sd * (0.3 + Math.sin(t * 9 + u.ph) * 0.5); }
    });
    // rain streaks around the camera
    const rainN = 900, rainPos = new Float32Array(rainN * 6), rr = rng(200), rainSeed = [];
    for (let i = 0; i < rainN; i++) rainSeed.push([rr() * 16 - 8, rr() * 10, rr() * 16 - 8, rr()]);
    const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.LineBasicMaterial({color: '#d6dde0', transparent: true, opacity: 0, fog: false});
    const rain = new THREE.LineSegments(rainGeo, rainMat); rain.frustumCulled = false; scene.add(rain);
    A.beach = {pt: new THREE.Vector3(X + 1, 0.9 - 1.3 * (2.6 / 11.6) + 0.02, 5.0), n: new THREE.Vector3(0, 0.6, 0.8)};
    anim.push((t, cam) => {
      const k = stormK(t), near = Math.abs(cam.x - X) < 30;
      const level = 1.15 * k; // storm surge: the sea climbs the beach to the wall toe
      if (near) { sea.userData.update(t, 1 + 2.5 * k, 0.6 * k, level); sprayUpdate(mist, t, k, level); sprayUpdate(drops, t, k, level); }
      rainMat.opacity = 0.45 * k; rain.visible = k > 0.02 && near;
      if (rain.visible) for (let i = 0; i < rainN; i++) {
        const [x, y, z, ph] = rainSeed[i]; const yy = ((y - t * 14 - ph * 10) % 10 + 10) % 10 - 4;
        rainPos.set([cam.x + x, cam.y + yy, cam.z + z, cam.x + x - 0.06, cam.y + yy - 0.45, cam.z + z + 0.04], i * 6);
      }
      rainGeo.attributes.position.needsUpdate = true;
    });
    const rc = rng(301);
    for (let i = 0; i < 5; i++) { const c = cloud(rc); c.position.set(X - 40 + i * 20, 26 + rc() * 8, 60 + rc() * 20); root.add(c); }
  }

  // ===== L2: whole streets jacked up =====
  {
    const X = LOC[2];
    const t0 = wordTime(3, 'mendongkrak');
    const hs = [[X - 3.9, '#c9b48a', 121], [X, '#b5c2ae', 122], [X + 3.9, '#d6b08f', 123]].map(([x, c, s]) => liftableHouse(x, -0.6, c, s, root));
    hs.forEach((h, i) => anim.push((t) => {
      const k = ramp(t, t0 + i * 0.35, CUTS[5] - 1.6 + i * 0.1);
      h.set(1.5 * k, k * 9);
    }));
    const worker = makeCharacter({hat: 'cap', jacket: '#6c5a8a', jacket2: '#54456e', seed: 21, hatColor: '#4a3c3a', action: 'crank'});
    worker.root.position.set(X - 2.2, 0, 1.5); root.add(worker.root); chars.push(worker);
    const worker2 = makeCharacter({hat: 'bowler', jacket: '#3e5c7a', jacket2: '#2f4760', seed: 22, action: 'hammer', prop: 'hammer'});
    worker2.root.position.set(X + 0.3, 0, 2.2); root.add(worker2.root); chars.push(worker2);
    // a family stays on the porch while their house goes up ("penghuninya masih di dalam")
    for (const [px, pz, o] of [[0.45, 0.62, {hat: 'none', jacket: '#8c5a6a', jacket2: '#6e4252', seed: 24, hair: '#3a2a22', tie: '#f1e6cf', action: 'wave'}], [0.95, 0.75, {hat: 'none', jacket: '#4f6f8a', jacket2: '#3b5569', seed: 25, scale: 0.66, action: 'waveBoth'}], [1.35, 0.6, {hat: 'bowler', jacket: '#5e4a3a', jacket2: '#4a392c', seed: 26, action: 'point'}]]) {
      const c = makeCharacter(o); c.root.position.set(px, 0.47, pz); hs[2].top.add(c.root); chars.push(c);
    }
    const porter = makeCharacter({hat: 'cap', jacket: '#8a6a4a', jacket2: '#6e523a', seed: 27, hatColor: '#4a3c3a', action: 'carry', prop: 'sack'});
    root.add(porter.root); chars.push(porter); porter.state.walking = 1;
    anim.push((t) => { const u = ((t - 10) * 0.55) % 16; porter.root.position.set(X - 8 + u, 0, 4.3); });
    A.screw2b = {pt: new THREE.Vector3(X + 3.9 - 1.25, 0.9, -0.6 + 0.45 + 0.07), n: new THREE.Vector3(0, 0, 1)};
    // the number sign swings up on its number word
    const sg = signBoard(['2.156', 'BANGUNAN'], {w: 1.6, h: 0.95, post: 0.45, size: [190, 110], seed: 71});
    const hinge = new THREE.Group(); hinge.position.set(X + 1.95, 0, 2.9); hinge.add(sg); root.add(hinge);
    const bn2 = banner('KAMI TETAP DI SINI', {w: 3.3, h: 0.75, pole: 3.55, seed: 61, size: 116});
    bn2.group.position.set(X - 5.2, 0, 2.4); root.add(bn2.group);
    anim.push((t) => bn2.wave(t));
    A.banner = {pt: new THREE.Vector3(X - 5.2 - 0.9, 3.025 + 0.25, 2.4 + 0.02), n: new THREE.Vector3(0, 0, 1)};
    for (const p2 of [
      {x: X - 6.1, hat: 'top', jacket: '#3e5c7a', jacket2: '#2f4760', seed: 3, action: 'fist'},
      {x: X - 5.2, hat: 'bowler', jacket: '#7a4a3e', jacket2: '#5e3830', glasses: true, seed: 4, hair: '#3a2a22', tie: '#2f5a4a', action: 'pointDown'},
      {x: X - 4.3, hat: 'cap', jacket: '#5d6b45', jacket2: '#47532f', seed: 5, hatColor: '#6a5440', tie: '#8c2f2a', action: 'wave'},
    ]) { const c = makeCharacter(p2); c.root.position.set(p2.x, 0, 3.0); root.add(c.root); chars.push(c); }
    // middle house, left jackscrew: thread surface facing the street (house fully lifted at the hand-off)
    A.screw2 = {pt: new THREE.Vector3(X - 1.25, 0.9, -0.6 + 0.45 + 0.07), n: new THREE.Vector3(0, 0, 1)};
    A.door2 = {pt: new THREE.Vector3(X + 0.748 - 0.25, 0.35 + 1.62, -0.6 - 0.31), n: new THREE.Vector3(0, 0, 1)};
    A.sign2 = {pt: new THREE.Vector3(X + 1.95 - 0.6, 0.925, 2.9 + 0.041), n: new THREE.Vector3(0, 0, 1)};
    const tn = wordTime(3, 'dua');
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
      door: {x: 0, w: 1.9, h: 3.4, arch: true, pointed: true, open: true}});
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
    const tA = CUTS[5] + 0.25, tB = CUTS[7] - 1.2;
    anim.push((t) => {
      const L = 0.35 + 1.15 * ramp(t, tA, tB);
      church.position.y = L;
      screws.forEach((j, i) => j.setH(Math.max(0.02, L - 0.07), L * 8 + i));
      cribs.forEach((c) => c.show(Math.floor((L + 0.05) / 0.15)));
    });
    // Mass goes on inside while the church rises: warm candlelit nave seen through the door, priest and people
    { const nave = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.6), new THREE.MeshBasicMaterial({map: paintTex('#6b3f26', {seed: 136, w: 256, h: 256, wear: 0.2, draw: (gg, w, h) => { const gr = gg.createRadialGradient(w / 2, h * 0.45, 4, w / 2, h * 0.45, w * 0.6); gr.addColorStop(0, 'rgba(255,222,165,1)'); gr.addColorStop(0.6, 'rgba(220,150,80,0.8)'); gr.addColorStop(1, 'rgba(120,70,40,0.5)'); gg.fillStyle = gr; gg.fillRect(0, 0, w, h); gg.fillStyle = 'rgba(70,40,25,0.8)'; gg.fillRect(w * 0.42, h * 0.2, w * 0.16, h * 0.5); gg.fillStyle = 'rgba(240,210,140,0.9)'; gg.fillRect(w * 0.47, h * 0.24, w * 0.06, h * 0.2); gg.fillRect(w * 0.42, h * 0.29, w * 0.16, h * 0.05); }})}));
      nave.position.set(0, 0.6 + 1.8, -2.6); church.add(nave);
      const flame = new THREE.MeshBasicMaterial({color: '#ffd37a'});
      for (const cx of [-0.7, -0.35, 0.35, 0.7]) { church.add(M(C(0.035, 0.035, 0.35, 8), MAT.cream, [cx, 0.6 + 1.25, -2.2], [0, 0, 0], {hull: 0.004, edges: false})); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), flame); fl.position.set(cx, 0.6 + 1.46, -2.2); fl.scale.y = 1.8; church.add(fl); }
      church.add(M(B(1.6, 1.0, 0.5), MAT.cream, [0, 0.6 + 0.5, -2.35])); // altar
      for (const [px, pz, o] of [[0.05, -1.45, {hat: 'none', jacket: '#1f1b1e', jacket2: '#151215', seed: 36, hair: '#6b6b6b', tie: '#f4f1ea', action: 'bless'}], [-0.62, -0.95, {hat: 'none', jacket: '#7a4a3e', jacket2: '#5e3830', seed: 37, hair: '#3a2a22', scale: 0.92, action: 'pray'}], [0.6, -1.0, {hat: 'none', jacket: '#5d6b45', jacket2: '#47532f', seed: 38, hair: '#5a3424', scale: 0.9, action: 'pray'}]]) {
        const c = makeCharacter(o); c.root.position.set(px, 0.6, pz); church.add(c.root); chars.push(c);
      }
    }
    // sacks by the steps: the camera dives into the top one -> sand scene
    { const pile2 = [[-0.35, 0, 0], [0.35, 0, 0.05], [0, 0.45, 0.02]].map(([dx, dy, dz], i) => { const sk = sack(175 + i, [X + 2.0 + dx, dy, 2.8 + dz]); sk.rotation.y = 0; root.add(sk); return sk; });
      root.updateMatrixWorld(true); const rc2 = new THREE.Raycaster(new THREE.Vector3(X + 2.0, 0.78, 6), new THREE.Vector3(0, 0, -1));
      const hit = rc2.intersectObject(pile2[2], false)[0];
      A.sack2 = {pt: hit ? hit.point.clone() : new THREE.Vector3(X + 2.0, 0.78, 3.0), n: new THREE.Vector3(0, 0, 1)}; }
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
    const w1 = makeCharacter({hat: 'bowler', jacket: '#7a4a3e', jacket2: '#5e3830', seed: 31, tie: '#2f5a4a', action: 'crank'});
    w1.root.position.set(X - 2.5, 0, 1.25); root.add(w1.root); chars.push(w1);
    const w2 = makeCharacter({hat: 'cap', jacket: '#5d6b45', jacket2: '#47532f', seed: 32, hatColor: '#6a5440', action: 'crank'});
    w2.root.position.set(X + 2.45, 0, 1.3); root.add(w2.root); chars.push(w2);
    // 3.000 TON board swings up on "tiga ribu ton"
    const sg = signBoard(['3.000 TON'], {w: 1.9, h: 0.7, post: 0.7, size: 170, seed: 134});
    const hinge = new THREE.Group(); hinge.position.set(X + 3.7, 0, 3.0); hinge.rotation.y = -0.2; hinge.add(sg); root.add(hinge);
    const tn = wordTime(5, 'tiga');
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
    const man = makeCharacter({hat: 'top', glasses: true, jacket: '#3e5c7a', jacket2: '#2f4760', seed: 41, action: 'point'});
    man.root.position.set(X + 0.5, 1.85, 0.7); root.add(man.root); chars.push(man);
    A.sand = {pt: new THREE.Vector3(X - 0.3, 2.0, 3.2 + 0.27), n: new THREE.Vector3(0, 0, 1)}; // falling sand stream from the bay pipe
    A.door4 = {pt: new THREE.Vector3(X - 2.4 + 0.748, 1.8 + 1.03, -1.2 - 0.31), n: new THREE.Vector3(0, 0, 1)};
    const tS = wordTime(7, 'memompa'), tE = wordTime(8, 'teluk', 'end');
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
    A.mound = {pt: new THREE.Vector3(X - 0.3, 1.95, 3.1 + 0.75), n: new THREE.Vector3(0, 0.6, 0.8)};
    // the bay with the dredge pumping sand into the pipe
    const bay = waterSurface(60, 70, {color: '#4b6a6a', seg: 120}); bay.position.set(X + 44, 0.32, 0); root.add(bay);
    anim.push((t, cam) => { if (Math.abs(cam.x - X) < 30) bay.userData.update(t, 0.8); });
    const dr = new THREE.Group(); dr.position.set(X + 21, 0, 3.2); root.add(dr);
    const hullMat = painted('#4d3a30', 154, [2, 1], drawWood, 1.2);
    dr.add(M(B(8, 1.3, 3.4), hullMat, [0, 0.5, 0]));
    dr.add(M(B(8.1, 0.12, 3.5), MAT.woodDark, [0, 1.15, 0], [0, 0, 0], {hull: 0.008, lw: 1.6}));
    dr.add(M(B(3.2, 2.0, 2.6), painted('#d9cdb4', 155, [1, 1], drawSiding, 0.8), [1.2, 2.2, 0]));
    dr.add(M(B(3.5, 0.15, 2.9), MAT.roof, [1.2, 3.25, 0]));
    for (const wx of [0.2, 1.2, 2.2]) dr.add(M(B(0.5, 0.6, 0.04), MAT.glass, [wx, 2.4, 1.31], [0, 0, 0], {hull: 0, lw: 1.2}));
    const stack = M(C(0.32, 0.36, 2.6, 14), painted('#2f2b2d', 156, [1, 1], null, 0.8), [2.0, 4.4, 0]); dr.add(stack);
    dr.add(M(C(0.38, 0.38, 0.25, 14), toon('#a3352c'), [2.0, 5.2, 0], [0, 0, 0], {hull: 0.006, edges: false}));
    for (const sx of [-1, 1]) dr.add(M(B(0.18, 4.2, 0.18), MAT.timber, [-2.6, 2.9, sx * 0.9], [sx * 0.2, 0, -0.35]));          // A-frame
    dr.add(M(B(0.18, 0.18, 2.0), MAT.timber, [-1.9, 4.85, 0]));
    dr.add(M(C(0.25, 0.25, 4.5, 12), MAT.iron, [-4.6, 0.4, 0], [0, 0, 1.1]));                                                      // suction ladder into the water
    // pipe from the trestle end down to the dredge
    root.add(M(C(0.34, 0.34, 5.6, 16), pipeMat, [X + 17.9, 2.6, 3.2], [0, 0, 1.08]));
    const smoke = []; { const sr = rng(157); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), new THREE.MeshStandardMaterial({color: '#6f6a69', roughness: 1, transparent: true, opacity: 0.5, depthWrite: false})); m.userData.ph = i / 14 + sr() * 0.05; root.add(m); smoke.push(m); } }
    anim.push((t) => {
      dr.position.y = waveH(X + 21, 3.2, t, 0.8) * 0.7; dr.rotation.z = (waveH(X + 18, 3.2, t, 0.8) - waveH(X + 24, 3.2, t, 0.8)) * 0.15;
      for (const m of smoke) { const u = (t * 0.25 + m.userData.ph) % 1; m.position.set(X + 23 - u * 3.5, 5.4 + u * 4.5, 3.2 + Math.sin(u * 5) * 0.4); m.scale.setScalar(0.5 + u * 2.2); m.material.opacity = 0.55 * (1 - u); }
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
    const wk = makeCharacter({hat: 'cap', jacket: '#7a4a3e', jacket2: '#5e3830', seed: 42, hatColor: '#4a3c3a', action: 'shovel', prop: 'shovel'});
    wk.root.position.set(X + 2.9, 1.85, 0.7); root.add(wk.root); chars.push(wk);
  }

  { const r = rng(410); // working clutter at the edges of each work site
    for (const [X, sd] of [[LOC[2], 411], [LOC[3], 412], [LOC[4], 413]]) for (const side of [-1, 1]) {
      const bx = X + side * (6.8 + r() * 1.2), bz = 1.2 + r() * 1.5;
      for (let i = 0; i < 3; i++) { const b = barrel(sd + i); b.position.set(bx + (i % 2) * 0.7 * -side, 0, bz + i * 0.55); b.rotation.y = r() * 3; root.add(b); }
      const c1 = crate(null, {s: 0.75, seed: sd + 5}); c1.position.set(bx - side * 1.3, 0, bz + 1.6); c1.rotation.y = r(); root.add(c1);
      const c2 = crate(null, {s: 0.6, seed: sd + 6}); c2.position.set(bx - side * 1.3, 0.75, bz + 1.6); c2.rotation.y = r() + 0.3; root.add(c2);
    } }
  // ground dressing: gravel, pebbles, rocks and weeds on the streets; shells and pebbles on the beach, grass on the wall top
  for (const [X, sd] of [[LOC[2], 401], [LOC[3], 402], [LOC[4], 403]]) scatterGround(root, [X - 14, X + 14, -3, 18], {seed: sd, pebbles: 2600, rocks: 90, tufts: 260, keep: (x, z) => Math.abs(x - X) > 2.5 || z > 6});
  { const X = LOC[1], bY = (z) => 0.55 - (z - 8.8) * 0.112;
    scatterGround(root, [X - 18, X + 18, 3.4, 14.5], {seed: 404, pebbles: 1500, rocks: 25, tufts: 60, palette: ['#e9dcc4', '#d8c3a0', '#bfa785', '#f2e8d8', '#9d8a74'], grass: ['#9aa35a', '#b3b06a'], groundY: (x, z) => bY(z) + 0.3, keep: (x, z) => z < 6 || Math.abs(x - X) > 4 || z > 12});
    scatterGround(root, [X - 18, X + 18, -16, -0.9], {seed: 405, pebbles: 300, rocks: 10, tufts: 700, groundY: () => 5.2}); }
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
  const M = ZOOM.MOVE, FLY = 3.4;
  // keys built from (arrival, departure): the camera arrives, breathes in a hold, departs M s (or a given time) later
  const K = (t, dep, p, l, r = 0) => ({t, h: Math.max(0, dep - t), p, l, r});
  const shots = [
    {loc: 0, outA: A.sign0, keys: [
      K(T[0], 1.3, at(A.crate, 1.25, 0.15).p, at(A.crate, 1.25, 0.15).l),
      K(1.3 + M, S[1].start - 0.25, [-0.2, 3.1, 6.8], [0.8, 0.8, -1.4], 0.03),                          // the flattened town
      K(S[1].start - 0.25 + M, T[1] - M, [-3.0, 1.15, 3.6], [-4.4, 1.1, -5.5], -0.02),                 // "lebih dari enam ribu": wrecked homes in the water
      {t: T[1], ...at(A.sign0, D0)}]},
    {loc: 2, inA: A.banner, flyOut: true, keys: [
      {t: T[1], ...at(A.banner, D0)},
      K(T[1] + M, S[2].end + 0.5, [75.4, 2.4, 8.4], [75.6, 1.8, 1.0]),                                // trio + banner
      K(S[2].end + 0.5 + M, S[4].start - 0.9, [79.8, 2.6, 12.5], [80.4, 1.8, 0.5]),                     // houses on jacks, "2.156"
      K(S[4].start - 0.9 + M, T[2] - FLY / 2, [82.6, 3.2, 11.5], [83.4, 2.6, -0.2]),                    // family on the rising porch
      {t: T[2], p: [101, 16, 30], l: [101, 3, 0]}]},                                                    // (fly: crane up and back, glide to the church)
    {loc: 3, flyIn: true, outA: A.sack2, keys: [
      {t: T[2], p: [101, 16, 30], l: [101, 3, 0]},
      K(T[2] + FLY / 2, S[6].start - 0.6, [120.0, 2.6, 16.5], [120.0, 4.6, 0], 0.02),                   // the whole church rises, 3.000 TON
      K(S[6].start - 0.6 + M, T[3] - M, [120.5, 2.3, 4.8], [120.0, 2.1, -1.6]),                        // Mass through the open door
      {t: T[3], ...at(A.sack2, D0)}]},
    {loc: 4, inA: A.sand, outA: A.mound, keys: [
      {t: T[3], ...at(A.sand, D0)},
      K(T[3] + M, S[8].start - 0.6, [170.5, 7.5, 28.0], [176.0, 2.8, 2.5]),                            // pipe on the trestle to the dredge in the bay
      K(S[8].start - 0.6 + M, T[4] - M, [160.5, 4.2, 14.5], [160.2, 2.8, 1.5]),                       // town on the new sand
      {t: T[4], ...at(A.mound, D0)}]},
    {loc: 1, inA: A.beach, keys: [
      {t: T[4], ...at(A.beach, D0)},
      K(T[4] + M, S[10].start - 0.9, [44.0, 1.7, 12.5], [40.6, 3.0, 0.0]),                             // the 5 m seawall
      K(S[10].start - 0.9 + M, S[11].start - 0.7, [50.0, 6.2, 17.0], [38.5, 3.2, 0.0], 0.02),          // the 1915 storm rolls in
      K(S[11].start - 0.7 + M, S[12].start - 1.6, [46.0, 6.6, 12.5], [39.5, 4.4, 0.0], -0.02),          // "tembok itu bertahan": spray over the wall
      K(S[12].start - 1.6 + 2.0, 99, [51.0, 12.5, 24.0], [38.5, 3.5, -6.0])]},                         // storm clears: wide over wall, sea and town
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
