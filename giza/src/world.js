// The Giza plateau: sand with ripples and pebbles, a pyramid under construction with its ramp, a quarry, a hauling track.
import * as THREE from 'three';
import {sandTextures, limestoneTextures, blockWallTextures, rubbleTextures, woodTextures, weaveTexture, jarTexture, linenTexture, rng, globalNoise, fbm2} from './tex.js';

export const PY = {cx: 40, cz: -232, half: 55, top: 30, full: 70, ch: 1.0, slope: 55 / 70};
export const RAMP = {x: 49, z0: -50, len: 150, h: 29, w: 14};
export const rampH = (z) => Math.max(0, Math.min(RAMP.h, (RAMP.z0 - z) / RAMP.len * RAMP.h));   // pyramid under construction
export const QUARRY = [-11.2, -3.6];
export const TRACK = [[-2.5, 3.5], [0.4, -2.0], [5.2, -9.2], [11.8, -17.5], [19.5, -26.5], [28.2, -36], [38, -43], [46, -49]];

export function terrainH(x, z) { const r = Math.hypot(x - 40, z + 130); const k = Math.min(1, Math.max(0, (r - 300) / 160)); if (k <= 0) return 0; return k * k * (fbm2(globalNoise, x * 0.012, z * 0.012, 3) * 30 - 6); }

function blockGeo(w, h, d, tile = 2) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return g;
}
export const blockBox = blockGeo;

export function buildWorld() {
  const scene = new THREE.Scene();
  const R = rng(5);
  scene.fog = new THREE.FogExp2(new THREE.Color('#d8c8aa'), 0.0016);

  // ---- sky dome
  const skyM = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {top: {value: new THREE.Color('#1862c9')}, mid: {value: new THREE.Color('#6fb0e8')}, hor: {value: new THREE.Color('#e7d8bc')}, sun: {value: new THREE.Vector3(-0.55, 0.55, 0.45).normalize()}, sunC: {value: new THREE.Color('#fff1cf')}},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 sun; uniform vec3 sunC; varying vec3 vP;
      void main(){ float h = clamp(vP.y, 0.0, 1.0); vec3 c = mix(hor, mid, smoothstep(0.0, 0.22, h)); c = mix(c, top, smoothstep(0.18, 0.85, h));
        float s = max(dot(normalize(vP), sun), 0.0); c += sunC * (pow(s, 8.0) * 0.22 + pow(s, 120.0) * 0.9);
        if (vP.y < 0.0) c = hor; gl_FragColor = vec4(c, 1.0); }`});
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), skyM); sky.renderOrder = -10; scene.add(sky);

  // ---- lights
  const key = new THREE.DirectionalLight('#fff0d4', 3.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  const SCm = key.shadow.camera; SCm.near = 1; SCm.far = 400; SCm.left = SCm.bottom = -24; SCm.right = SCm.top = 24; scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight('#8fc0ff', '#d9a463', 0.75); scene.add(hemi);
  const SUN = new THREE.Vector3(-0.62, 0.62, 0.48).normalize(); skyM.uniforms.sun.value.copy(SUN);

  // ---- terrain: flat plateau, dunes far away
  const sand = sandTextures(); sand.map.repeat.set(220, 220); sand.bump.repeat.set(220, 220);
  const tg = new THREE.PlaneGeometry(1800, 1800, 180, 180); tg.rotateX(-Math.PI / 2); const pos = tg.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, terrainH(pos.getX(i), pos.getZ(i))); tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({map: sand.map, bumpMap: sand.bump, bumpScale: 1.4, roughness: 0.96, color: '#ffffff'})); terrain.receiveShadow = true; scene.add(terrain);
  // a second, much finer tiling of the same sand so the ground stays detailed up close
  const fine = sandTextures(); fine.map.repeat.set(1800 / 1.6, 1800 / 1.6); fine.bump.repeat.set(1800 / 1.6, 1800 / 1.6);
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: fine.map, bumpMap: fine.bump, bumpScale: 0.9, roughness: 0.97, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1}));
  fm.position.set(0, 0.004, -12); fm.material.map.repeat.set(90 / 1.6, 90 / 1.6); fm.material.bumpMap.repeat.set(90 / 1.6, 90 / 1.6); fm.receiveShadow = true; scene.add(fm);

  // ---- pyramid: stepped courses of block (under construction), a few finished white casing courses at the foot
  const bw = blockWallTextures(); bw.map.wrapS = bw.map.wrapT = THREE.RepeatWrapping;
  const wallM = new THREE.MeshStandardMaterial({map: bw.map, bumpMap: bw.bump, bumpScale: 3, roughness: 0.92});
  const caseT = limestoneTextures('#f2e8cf'); const caseM = new THREE.MeshStandardMaterial({map: caseT.map, bumpMap: caseT.bump, bumpScale: 1, roughness: 0.7});
  const pyr = new THREE.Group(); pyr.position.set(PY.cx, 0, PY.cz); scene.add(pyr);
  const N = Math.round(PY.full / PY.ch); const courses = [];
  for (let k = 0; k < N; k++) { const y0 = k * PY.ch, half = PY.half - (y0 + PY.ch * 0.5) * PY.slope, s = half * 2;
    const mat = wallM.clone(); mat.color.setScalar(0.86 + (Math.sin(k * 12.9898) * 43758.5453 % 1 + 1) % 1 * 0.2);
    const m = new THREE.Mesh(blockGeo(s + (((k * 7919) % 5) - 2) * 0.35, PY.ch, s + (((k * 104729) % 5) - 2) * 0.35, 2), mat); m.position.y = y0 + PY.ch / 2; m.castShadow = k > 22; m.receiveShadow = true; pyr.add(m); courses.push(m); }
  // finished casing: a smooth white pyramid that is revealed from the foot upward with a clipping plane, and the gold capstone
  const cT = limestoneTextures('#f6eed8', 0); cT.map.repeat.set(10, 10); cT.bump.repeat.set(10, 10);
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.01);
  const caseM2 = new THREE.MeshStandardMaterial({map: cT.map, bumpMap: cT.bump, bumpScale: 0.8, roughness: 0.55, clippingPlanes: [clip], side: THREE.DoubleSide});
  const casing = new THREE.Mesh(new THREE.ConeGeometry(PY.half * 1.4142 + 0.4, PY.full + 0.4, 4, 1, true).rotateY(Math.PI / 4), caseM2); casing.position.y = PY.full / 2 + 0.2; casing.castShadow = true; casing.receiveShadow = true; casing.visible = false; pyr.add(casing);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(3.2 * 1.4142, 4.4, 4).rotateY(Math.PI / 4), new THREE.MeshStandardMaterial({color: '#ffcf55', roughness: 0.22, metalness: 1.0, emissive: '#ff9a1a', emissiveIntensity: 0.28})); cap.position.y = PY.full - 0.5; cap.scale.setScalar(0.0001); cap.castShadow = true; pyr.add(cap);
  // working top: laid block and the staging area
  const topHalf = PY.half - PY.top * PY.slope; const topBlocks = [];
  const topY = PY.top;
  const topLs = limestoneTextures('#e6d5ac'); const topM = new THREE.MeshStandardMaterial({map: topLs.map, bumpMap: topLs.bump, bumpScale: 2.2, roughness: 0.85});
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(blockGeo(1.76, 1.0, 1.55, 2), topM); b.position.set(-8 + i * 1.78, topY + 0.5, -4 + j * 1.57); b.castShadow = b.receiveShadow = true; b.userData.topBlock = true; pyr.add(b); }

  // ---- ramp up the front-right face (rubble and mud brick), packed earth
  const rb = rubbleTextures(); rb.map.repeat.set(1, 1);
  const rampM = new THREE.MeshStandardMaterial({map: rb.map, bumpMap: rb.bump, bumpScale: 3, roughness: 1});
  const rl = RAMP.len, rh = RAMP.h, rwid = RAMP.w; const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(rl, 0); sh.lineTo(rl, rh); sh.lineTo(0, 0);
  const rg = new THREE.ExtrudeGeometry(sh, {depth: rwid, bevelEnabled: false}); const ruv = rg.attributes.uv; for (let i = 0; i < ruv.count; i++) ruv.setXY(i, ruv.getX(i) / 8, ruv.getY(i) / 8);
  const ramp = new THREE.Mesh(rg, rampM); ramp.rotation.y = Math.PI / 2; ramp.position.set(RAMP.x - rwid / 2, 0, RAMP.z0);
  ramp.castShadow = true; ramp.receiveShadow = true; scene.add(ramp);

  // ---- a second, finished pyramid far away in the haze
  const far = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4, 1).rotateY(Math.PI / 4), new THREE.MeshStandardMaterial({color: '#cdb68a', roughness: 0.95, flatShading: true})); far.scale.set(95, 135, 95); far.position.set(-230, 67, -620); far.rotation.y = 0.05; scene.add(far);
  const far2 = far.clone(); far2.scale.set(60, 80, 60); far2.position.set(-380, 40, -560); scene.add(far2);

  // ---- quarry: pale bedrock floor, the block being cut, stacks of finished blocks, tools
  const ls = limestoneTextures('#d9c79b'); ls.map.repeat.set(3, 3); ls.bump.repeat.set(3, 3);
  const rockM = new THREE.MeshStandardMaterial({map: ls.map, bumpMap: ls.bump, bumpScale: 2, roughness: 0.9, color: '#f6dfc4'});
  const qf = new THREE.Mesh(new THREE.BoxGeometry(15, 0.1, 12), rockM); qf.position.set(QUARRY[0] - 0.5, 0.0, QUARRY[1] - 1.5); qf.receiveShadow = true; scene.add(qf);
  const stone = (w, h, d, x, y, z, ry = 0) => { const g = blockGeo(w, h, d, 2); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({map: ls.map, bumpMap: ls.bump, bumpScale: 2.2, roughness: 0.82})); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const trench = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.02, 1.8), new THREE.MeshStandardMaterial({color: '#6f5b3c', roughness: 1})); trench.position.set(QUARRY[0], 0.056, QUARRY[1]); scene.add(trench);
  const blockA = stone(1.5, 0.85, 1.0, QUARRY[0], 0.1 + 0.425, QUARRY[1]);
  // stacks of cut blocks behind
  [[-17.5, -9.5, 3], [-15.4, -9.2, 2], [-19.8, -8.8, 1], [-8.6, -11.2, 2]].forEach(([x, z, n], i) => { for (let r = 0; r < n; r++) for (let c = 0; c < n - r; c++) stone(1.4, 0.8, 0.95, x + c * 1.5 + r * 0.75, 0.1 + 0.4 + r * 0.8, z, (R() - 0.5) * 0.05); });
  stone(1.3, 0.75, 0.9, -6.2, 0.475, -6.5, 0.3);
  // chips and rubble around the cut
  const chipG = new THREE.IcosahedronGeometry(1, 0), chipI = new THREE.InstancedMesh(chipG, new THREE.MeshStandardMaterial({color: '#d8c391', roughness: 0.9, flatShading: true}), 420); chipI.castShadow = chipI.receiveShadow = true;
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pp = new THREE.Vector3();
  for (let i = 0; i < 420; i++) { const a = R() * 6.28, rr = 1.2 + Math.pow(R(), 1.6) * 7.5; const s = 0.015 + Math.pow(R(), 3) * 0.1; pp.set(QUARRY[0] + Math.cos(a) * rr * 1.2, 0.1 + s * 0.4, QUARRY[1] + Math.sin(a) * rr); e.set(R() * 6, R() * 6, R() * 6); q.setFromEuler(e); sc.set(s * (0.8 + R() * 0.6), s * 0.6, s * (0.8 + R() * 0.6)); chipI.setMatrixAt(i, mm.compose(pp, q, sc)); }
  scene.add(chipI);

  // ---- props: water jars, baskets, spare chisels, mallets, string lines, a linen shade
  const jarT = jarTexture(); const jarG = new THREE.LatheGeometry([[0, 0], [0.06, 0.005], [0.11, 0.05], [0.145, 0.14], [0.15, 0.22], [0.125, 0.31], [0.07, 0.39], [0.052, 0.44], [0.062, 0.475], [0.07, 0.49], [0.052, 0.49], [0, 0.48]].map(([r, y]) => new THREE.Vector2(r, y)), 28);
  const jarM = new THREE.MeshStandardMaterial({map: jarT, roughness: 0.55, side: THREE.DoubleSide});
  [[-8.4, -1.9, 1.5], [-8.1, -2.2, 1.2], [-14.2, -7.0, 1.4], [-7.0, -4.8, 1.1], [-13.8, 0.2, 1.3]].forEach(([x, z, s]) => { const j = new THREE.Mesh(jarG, jarM); j.scale.setScalar(s * 1.0); j.position.set(x, 0.1, z); j.castShadow = j.receiveShadow = true; scene.add(j); });
  const wv = weaveTexture('#a58449'); wv.repeat.set(3, 1);
  [[-9.0, -6.8], [-13.3, -6.0], [-6.6, -2.6]].forEach(([x, z], i) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.19, 0.3, 20, 1, true), new THREE.MeshStandardMaterial({map: wv, roughness: 1, side: THREE.DoubleSide})); b.position.set(x, 0.25, z); b.castShadow = b.receiveShadow = true; scene.add(b);
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.02, 20), new THREE.MeshStandardMaterial({color: '#d9c79b', roughness: 1})); fill.position.set(x, 0.33, z); scene.add(fill); });
  const cuM = new THREE.MeshStandardMaterial({color: '#bf693f', roughness: 0.32, metalness: 0.85}), wt = woodTextures('#a77a45');
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.28, 0.012), cuM); c.position.set(-9.2 + R() * 2.0, 0.13, -1.0 - R() * 0.5); c.rotation.set(Math.PI / 2, 0, R() * 3); c.rotation.x = Math.PI / 2; c.castShadow = true; scene.add(c); }
  for (let i = 0; i < 3; i++) { const g = new THREE.Group(); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.3, 10), new THREE.MeshStandardMaterial({map: wt.map, roughness: 0.8})); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.14, 14), new THREE.MeshStandardMaterial({map: wt.map, color: '#d8c3a0', roughness: 0.75})); hd.rotation.z = Math.PI / 2; hd.position.y = 0.15; g.add(h, hd); g.position.set(-8.6 + i * 0.5, 0.16, -0.5 - i * 0.2); g.rotation.set(Math.PI / 2, 0, 1 + i); g.children.forEach((c) => { c.castShadow = true; }); scene.add(g); }
  // shade canopy
  const shade = new THREE.Group(); const poleM = new THREE.MeshStandardMaterial({map: wt.map, roughness: 0.85});
  [[-1.6, -1.1], [1.6, -1.1], [-1.6, 1.1], [1.6, 1.1]].forEach(([x, z]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.5, 8), poleM); p.position.set(x, 1.25, z); p.castShadow = true; shade.add(p); });
  const lin = linenTexture(8); lin.repeat.set(2, 2); const cloth = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.8, 12, 8), new THREE.MeshStandardMaterial({map: lin, color: '#f4ecd6', roughness: 0.95, side: THREE.DoubleSide}));
  cloth.rotation.x = -Math.PI / 2; cloth.position.set(0, 2.45, 0); cloth.castShadow = true; const cp = cloth.geometry.attributes.position; for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 1.4) * 0.05 + Math.cos(cp.getY(i) * 1.8) * 0.04); cloth.geometry.computeVertexNormals(); shade.add(cloth);
  shade.position.set(-5.2, 0, -10.2); shade.rotation.y = 0.2; scene.add(shade);
  const shadeJar = new THREE.Mesh(jarG, jarM); shadeJar.scale.setScalar(1.5); shadeJar.position.set(-5.9, 0.1, -9.6); shadeJar.castShadow = true; scene.add(shadeJar);

  // ---- hauling track: packed sand strip with wooden sleepers
  const tc = new THREE.CatmullRomCurve3(TRACK.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); const tlen = tc.getLength();
  const sleeperG = new THREE.BoxGeometry(2.1, 0.1, 0.28), sleeperM = new THREE.MeshStandardMaterial({map: wt.map, roughness: 0.9, color: '#c6a475'});
  const nS = Math.floor(tlen / 1.15), sl = new THREE.InstancedMesh(sleeperG, sleeperM, nS); sl.castShadow = sl.receiveShadow = true;
  for (let i = 0; i < nS; i++) { const u = (i + 0.5) / nS, p = tc.getPointAt(u), tg2 = tc.getTangentAt(u); pp.set(p.x, 0.05, p.z); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(tg2.x, tg2.z) + Math.PI / 2 + (R() - 0.5) * 0.05); sc.set(1, 1, 1); sl.setMatrixAt(i, mm.compose(pp, q, sc)); }
  scene.add(sl);
  // darker packed-sand strip along the track
  const strip = []; for (let i = 0; i <= 120; i++) { const u = i / 120, p = tc.getPointAt(u), t2 = tc.getTangentAt(u), nx = t2.z, nz = -t2.x; strip.push([p.x + nx * 1.6, p.z + nz * 1.6, p.x - nx * 1.6, p.z - nz * 1.6]); }
  const sgeo = new THREE.BufferGeometry(), sp = [], si = []; strip.forEach((s, i) => { sp.push(s[0], 0.012, s[1], s[2], 0.012, s[3]); if (i) { const a = (i - 1) * 2; si.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }); sgeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sgeo.setIndex(si); sgeo.computeVertexNormals();
  const stripM = new THREE.Mesh(sgeo, new THREE.MeshStandardMaterial({color: '#a97e48', roughness: 1, transparent: true, opacity: 0.5, depthWrite: false})); stripM.receiveShadow = true; scene.add(stripM);

  // ---- pebbles, rocks and tufts of dry scrub scattered on the sand
  const peb = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({roughness: 0.9, flatShading: true}), 9000); peb.castShadow = false; peb.receiveShadow = true;
  const col = new THREE.Color(); const pal = ['#8d7a5f', '#a68f6c', '#6e5d49', '#c2ab82', '#7e6c52', '#d1bd96'];
  for (let i = 0; i < 9000; i++) { const x = (R() - 0.5) * 190 + 10, z = (R() - 0.5) * 170 - 45, s = 0.012 + Math.pow(R(), 4) * 0.12; pp.set(x, s * 0.35, z); e.set(R() * 6, R() * 6, R() * 6); q.setFromEuler(e); sc.set(s * (0.7 + R() * 0.8), s * 0.6, s * (0.7 + R() * 0.8)); peb.setMatrixAt(i, mm.compose(pp, q, sc)); col.set(pal[Math.floor(R() * pal.length)]).multiplyScalar(0.85 + R() * 0.3); peb.setColorAt(i, col); }
  scene.add(peb);
  const bigR = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({color: '#b09a74', roughness: 0.95, flatShading: true}), 70); bigR.castShadow = bigR.receiveShadow = true;
  for (let i = 0; i < 70; i++) { const x = (R() - 0.5) * 120 - 5, z = (R() - 0.5) * 110 - 25; const s = 0.15 + Math.pow(R(), 2.5) * 0.7; if (Math.hypot(x - QUARRY[0], z - QUARRY[1]) < 9) { pp.set(100, -9, 100); } else pp.set(x, s * 0.3, z); e.set(R() * 6, R() * 6, R() * 6); q.setFromEuler(e); sc.set(s * 1.2, s * 0.7, s); bigR.setMatrixAt(i, mm.compose(pp, q, sc)); }
  scene.add(bigR);
  const scrubM = new THREE.MeshStandardMaterial({color: '#9a8a45', roughness: 1, side: THREE.DoubleSide}); const blade = new THREE.PlaneGeometry(0.03, 0.3, 1, 3); blade.translate(0, 0.15, 0);
  const scrub = new THREE.InstancedMesh(blade, scrubM, 900);
  for (let i = 0; i < 900; i++) { const cx = (R() - 0.5) * 120 - 5, cz = (R() - 0.5) * 110 - 25; if (Math.hypot(cx - QUARRY[0], cz - QUARRY[1]) < 8) { pp.set(100, -9, 100); } else pp.set(cx, 0, cz); e.set((R() - 0.5) * 0.7, R() * 6.28, (R() - 0.5) * 0.7); q.setFromEuler(e); const sca = 0.5 + R() * 0.9; sc.set(sca, sca, sca); scrub.setMatrixAt(i, mm.compose(pp, q, sc)); }
  scene.add(scrub);

  return {scene, key, hemi, sky, SUN, tc, tlen, wallM, rockM, jarG, jarM, wt, blockA, courses, casing, cap, clip, ramp, pyr, topY};
}
