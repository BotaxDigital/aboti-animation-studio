// Rome, a building site: the travertine arcade of the amphitheatre (ellipse of arched bays), the seating bowl, trodden earth and grass,
// pines on the hills, stacks of blocks, timber, ropes and amphorae.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {groundTextures, limestoneTextures, blockWallTextures, woodTextures, weaveTexture, jarTexture, rng, globalNoise, fbm2} from './tex.js';

export const RING = {cz: -52, a: 60, b: 48, depth: 6, th: 8.5, attic: 7, N: 63};
export const ringPt = (psi) => [RING.a * Math.sin(psi), RING.cz + RING.b * Math.cos(psi)];
export const BOWL = {J: 12, a0: 30, b0: 18, h0: 1.2, dh: 1.25};
export const bowlRing = (j) => { const ia = RING.a - RING.depth * 0.9, ib = RING.b - RING.depth * 0.9, f = (j + 1) / BOWL.J; return {a: BOWL.a0 + (ia - BOWL.a0) * f, b: BOWL.b0 + (ib - BOWL.b0) * f, h: BOWL.h0 + j * BOWL.dh}; };
export const ringH = (tier) => tier < 3 ? RING.th : RING.attic;
export const tierY = (tier) => tier * RING.th;
export const TOP_Y = 2 * RING.th;      // working level: top of the second tier

export function terrainH(x, z) { const r = Math.hypot(x * 0.9, z + 55); const k = Math.min(1, Math.max(0, (r - 150) / 190)); if (k <= 0) return 0; return k * k * (fbm2(globalNoise, x * 0.01, z * 0.01, 3) * 70 - 8); }

export function blockGeo(w, h, d, tile = 2) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return g;
}

// one bay of the arcade: a pier-and-arch slab (outer face at z = 0, extruded inward), with a cornice. Local x along the wall, y up.
function bayGeometry(w, h, depth, kind) {
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.lineTo(-w / 2, 0);
  const hole = new THREE.Path();
  if (kind === 'arch') { const ow = 3.6, r = ow / 2, yb = h * 0.6; hole.moveTo(-r, 0); hole.lineTo(r, 0); hole.lineTo(r, yb); hole.absarc(0, yb, r, 0, Math.PI, false); hole.lineTo(-r, 0); }
  else { const ww = 1.1, y0 = h * 0.3, y1 = h * 0.78; hole.moveTo(-ww / 2, y0); hole.lineTo(ww / 2, y0); hole.lineTo(ww / 2, y1); hole.lineTo(-ww / 2, y1); hole.lineTo(-ww / 2, y0); }
  sh.holes.push(hole);
  let g = new THREE.ExtrudeGeometry(sh, {depth, bevelEnabled: false, curveSegments: 14}); g.translate(0, 0, -depth);
  const cor = new THREE.BoxGeometry(w + 0.1, 0.55, 0.5); cor.translate(0, h - 0.27, 0.22);
  const uvs = (geo) => { const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.5, u.getY(i) * 0.5); return geo; };
  g = uvs(g); const c2 = uvs(cor);
  return mergeGeometries([g.index ? g.toNonIndexed() : g, c2.toNonIndexed()]);
}

export function buildWorld() {
  const scene = new THREE.Scene(); const R = rng(9);
  scene.fog = new THREE.FogExp2(new THREE.Color('#cfd9de'), 0.0011);

  // ---- sky
  const skyM = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {top: {value: new THREE.Color('#1560c8')}, mid: {value: new THREE.Color('#5fa8ea')}, hor: {value: new THREE.Color('#c6d6e4')}, sun: {value: new THREE.Vector3(-0.5, 0.6, 0.5).normalize()}, sunC: {value: new THREE.Color('#fff1d2')}},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 sun; uniform vec3 sunC; varying vec3 vP;
      void main(){ float h = clamp(vP.y, 0.0, 1.0); vec3 c = mix(hor, mid, smoothstep(0.0, 0.2, h)); c = mix(c, top, smoothstep(0.16, 0.8, h));
        float s = max(dot(normalize(vP), sun), 0.0); c += sunC * (pow(s, 8.0) * 0.2 + pow(s, 140.0) * 0.9);
        if (vP.y < 0.0) c = hor; gl_FragColor = vec4(c, 1.0); }`});
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), skyM); sky.renderOrder = -10; scene.add(sky);
  // a few soft clouds
  { const cm = new THREE.MeshBasicMaterial({color: '#cfd8e2', transparent: true, opacity: 0.8, fog: false, depthWrite: false});
    for (let i = 0; i < 9; i++) { const g = new THREE.Group(); const n = 5 + Math.floor(R() * 4); for (let j = 0; j < n; j++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), cm); s.scale.set(26 + R() * 22, 8 + R() * 6, 14 + R() * 8); s.position.set((j - n / 2) * 24 + R() * 10, R() * 5, R() * 12); g.add(s); }
      const ang = -0.9 + i * 0.32, rad = 900; g.position.set(Math.sin(ang) * rad, 260 + R() * 160, -Math.cos(ang) * rad * 0.9 - 200); g.rotation.y = ang; scene.add(g); } }

  // ---- lights
  const key = new THREE.DirectionalLight('#fff1d6', 3.7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  const SCm = key.shadow.camera; SCm.near = 1; SCm.far = 600; SCm.left = SCm.bottom = -30; SCm.right = SCm.top = 30; scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight('#8cbcf0', '#a8946a', 0.8); scene.add(hemi);
  const SUN = new THREE.Vector3(-0.5, 0.6, 0.5).normalize(); skyM.uniforms.sun.value.copy(SUN);

  // ---- ground: trodden earth and grass, green hills far away
  const gt = groundTextures(); gt.map.repeat.set(240, 240); gt.bump.repeat.set(240, 240);
  const tg = new THREE.PlaneGeometry(1800, 1800, 200, 200); tg.rotateX(-Math.PI / 2); const pos = tg.attributes.position, cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = terrainH(x, z); pos.setY(i, h); const k = Math.min(1, Math.max(0, h / 30 + 0.15)); const far = Math.min(1, Math.max(0, (Math.hypot(x, z + 55) - 160) / 200)); cols[i * 3] = 1 - 0.22 * far; cols[i * 3 + 1] = 1 + 0.06 * far * (1 - k * 0.3); cols[i * 3 + 2] = 1 - 0.3 * far; }
  tg.setAttribute('color', new THREE.BufferAttribute(cols, 3)); tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({map: gt.map, bumpMap: gt.bump, bumpScale: 1.5, roughness: 0.97, vertexColors: true})); terrain.receiveShadow = true; scene.add(terrain);
  const gf = groundTextures(); gf.map.repeat.set(140 / 1.8, 140 / 1.8); gf.bump.repeat.set(140 / 1.8, 140 / 1.8);
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(140, 120).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: gf.map, bumpMap: gf.bump, bumpScale: 1.0, roughness: 0.97, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1}));
  fm.position.set(0, 0.004, -20); fm.receiveShadow = true; scene.add(fm);
  // trodden yard in front of the wall
  { const yd = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#b3a07a', roughness: 1, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})); yd.scale.set(46, 1, 22); yd.position.set(2, 0.012, 2); yd.receiveShadow = true; scene.add(yd); }

  // ---- the amphitheatre: travertine arcade (instanced bays), engaged columns, seating bowl, arena
  const bwT = blockWallTextures('#dccaa2', '#b39b70', '#f2e6c8'); const wallM = new THREE.MeshStandardMaterial({map: bwT.map, bumpMap: bwT.bump, bumpScale: 3.2, roughness: 0.9});
  const arcM = new THREE.MeshStandardMaterial({map: bwT.map, bumpMap: bwT.bump, bumpScale: 3.2, roughness: 0.9, color: '#f0e8d6'});
  // arc-length table
  const tab = []; { let s = 0, prev = ringPt(-Math.PI); tab.push([-Math.PI, 0]); for (let i = 1; i <= 4000; i++) { const psi = -Math.PI + 2 * Math.PI * i / 4000, p = ringPt(psi); s += Math.hypot(p[0] - prev[0], p[1] - prev[1]); tab.push([psi, s]); prev = p; } }
  const Ltot = tab[tab.length - 1][1], N = RING.N, bw = Ltot / N;
  const psiAtS = (s) => { s = ((s % Ltot) + Ltot) % Ltot; let lo = 0, hi = tab.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tab[m][1] < s) lo = m; else hi = m; } const f = (s - tab[lo][1]) / Math.max(1e-9, tab[hi][1] - tab[lo][1]); return tab[lo][0] + f * (tab[hi][0] - tab[lo][0]); };
  // bay k (k = -31..31): arc length from the front-centre point. Front centre (psi = 0) lies at s = Ltot / 2.
  const bays = []; for (let k = -(N - 1) / 2; k <= (N - 1) / 2; k++) { const s = Ltot / 2 + k * bw, psi = psiAtS(s), p = ringPt(psi); const tx = RING.a * Math.cos(psi), tz = -RING.b * Math.sin(psi), tl = Math.hypot(tx, tz);
    bays.push({k, psi, x: p[0], z: p[1], rot: Math.atan2(-tz / tl, tx / tl), nx: -tz / tl, nz: tx / tl, tx: tx / tl, tz: tz / tl}); }
  const bayG = bayGeometry(bw, RING.th, RING.depth, 'arch'), atticG = bayGeometry(bw, RING.attic, RING.depth, 'window');
  const tiers = [0, 1, 2, 3].map((t) => { const im = new THREE.InstancedMesh(t < 3 ? bayG : atticG, t < 3 ? wallM : arcM, N); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; });
  const colG = new THREE.CylinderGeometry(0.4, 0.46, 1, 14); colG.translate(0, 0.5, 0);
  const cols3 = [0, 1, 2].map((t) => { const im = new THREE.InstancedMesh(colG, arcM, N); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; });
  // seating bowl (stepped solid rings) and arena floor
  const bowl = new THREE.Group(); scene.add(bowl);
  { const st = limestoneTextures('#d7c7a0', 0); st.map.repeat.set(3, 3); st.bump.repeat.set(3, 3); const stM = new THREE.MeshStandardMaterial({map: st.map, bumpMap: st.bump, bumpScale: 1.2, roughness: 0.9});
    const J = BOWL.J; const ringMs = [new THREE.MeshStandardMaterial({color: '#e4d6b4', roughness: 0.9}), new THREE.MeshStandardMaterial({color: '#bfae88', roughness: 0.9})];
    for (let j = J - 1; j >= 0; j--) { const {a, b, h} = bowlRing(j); const e = new THREE.Shape(); for (let i = 0; i <= 72; i++) { const th = i / 72 * Math.PI * 2; const x = a * Math.cos(th), z = b * Math.sin(th); i ? e.lineTo(x, z) : e.moveTo(x, z); }
      if (j > 0) { const p = bowlRing(j - 1), hl = new THREE.Path(); for (let i = 0; i <= 72; i++) { const th = (72 - i) / 72 * Math.PI * 2; const x = p.a * Math.cos(th), z = p.b * Math.sin(th); i ? hl.lineTo(x, z) : hl.moveTo(x, z); } e.holes.push(hl); }
      const g = new THREE.ExtrudeGeometry(e, {depth: h, bevelEnabled: false, curveSegments: 1}); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, ringMs[j % 2]); m.position.set(0, 0, RING.cz); m.castShadow = m.receiveShadow = true; bowl.add(m); }
    const af = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#bfa56f', roughness: 1})); af.scale.set(30, 1, 18); af.position.set(0, 0.2, RING.cz); af.receiveShadow = true; bowl.add(af); }

  // ---- stacks of travertine blocks, timber, amphorae, ropes
  const ls = limestoneTextures('#dccaa2'); const stoneM = new THREE.MeshStandardMaterial({map: ls.map, bumpMap: ls.bump, bumpScale: 2.2, roughness: 0.85});
  const stone = (w, h, d, x, y, z, ry = 0) => { const m = new THREE.Mesh(blockGeo(w, h, d, 2), stoneM); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  [[-16, 4, 3], [-12.8, 4.6, 2], [-21, 5, 2], [24, 5, 3], [28, 4, 2], [19.5, 7.5, 1]].forEach(([x, z, n]) => { for (let r = 0; r < n; r++) for (let c = 0; c < n - r; c++) stone(1.5, 0.85, 1.05, x + c * 1.6 + r * 0.8, 0.425 + r * 0.85, z, (R() - 0.5) * 0.06); });
  const wt = woodTextures('#a47a46'); const logM = new THREE.MeshStandardMaterial({map: wt.map, bumpMap: wt.bump, bumpScale: 1, roughness: 0.9});
  for (let i = 0; i < 14; i++) { const r = 0.22 + R() * 0.06, l = 5 + R() * 1.5; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, l, 12), logM); const row = Math.floor(i / 5); m.rotation.z = Math.PI / 2; m.rotation.y = 0.0; m.position.set(-30 + (i % 5) * 0.001, r + row * r * 1.8, 11 + (i % 5) * 0.55 + (row & 1) * 0.27); m.position.x = -29 + R() * 0.4; m.castShadow = m.receiveShadow = true; scene.add(m); }
  const jarT = jarTexture(); const jarG = new THREE.LatheGeometry([[0, 0], [0.06, 0.005], [0.11, 0.05], [0.145, 0.14], [0.15, 0.22], [0.125, 0.31], [0.07, 0.39], [0.052, 0.44], [0.062, 0.475], [0.07, 0.49], [0.052, 0.49], [0, 0.48]].map(([r, y]) => new THREE.Vector2(r, y)), 28);
  const jarM = new THREE.MeshStandardMaterial({map: jarT, roughness: 0.55, side: THREE.DoubleSide});
  [[-6, 5.5, 2.2], [-5.4, 6, 1.9], [-7.2, 6.2, 2.0], [16.5, 9, 2.1], [17.4, 9.3, 1.8]].forEach(([x, z, s]) => { const j = new THREE.Mesh(jarG, jarM); j.scale.setScalar(s); j.position.set(x, 0, z); j.castShadow = j.receiveShadow = true; scene.add(j); });
  // spoil, chips, pebbles
  const peb = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({roughness: 0.9, flatShading: true}), 6000); peb.receiveShadow = true;
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pp = new THREE.Vector3(), col = new THREE.Color(); const pal = ['#8d7a5f', '#a68f6c', '#6e5d49', '#c2ab82', '#b0a58c', '#d1bd96'];
  for (let i = 0; i < 6000; i++) { const x = (R() - 0.5) * 120, z = (R() - 0.5) * 90 - 8, s = 0.012 + Math.pow(R(), 4) * 0.12; pp.set(x, s * 0.35, z); e.set(R() * 6, R() * 6, R() * 6); q.setFromEuler(e); sc.set(s * (0.7 + R() * 0.8), s * 0.6, s * (0.7 + R() * 0.8)); peb.setMatrixAt(i, mm.compose(pp, q, sc)); col.set(pal[Math.floor(R() * pal.length)]).multiplyScalar(0.85 + R() * 0.3); peb.setColorAt(i, col); }
  scene.add(peb);
  // grass tufts
  const gm = new THREE.MeshStandardMaterial({color: '#8fae4c', roughness: 1, side: THREE.DoubleSide, emissive: '#2c3d14', emissiveIntensity: 0.6}); const blade = new THREE.PlaneGeometry(0.04, 0.34, 1, 3); blade.translate(0, 0.17, 0); const NG = 1500; const grass = new THREE.InstancedMesh(blade, gm, NG);
  for (let i = 0; i < NG; i++) { const x = (R() - 0.5) * 130, z = (R() - 0.5) * 70 + 8; if (Math.abs(x - 2) < 24 && z < 12 && z > -4) pp.set(100, -9, 100); else pp.set(x, 0, z); e.set((R() - 0.5) * 0.5, R() * 6.28, (R() - 0.5) * 0.5); q.setFromEuler(e); const k = 0.7 + R() * 1.0; sc.set(k, k * (0.8 + R() * 0.6), k); grass.setMatrixAt(i, mm.compose(pp, q, sc)); col.set('#ffffff').offsetHSL((R() - 0.5) * 0.05, 0, (R() - 0.5) * 0.12); grass.setColorAt(i, col); }
  scene.add(grass);
  // stone pines and cypresses on the hills and around the site
  { const trunkG = new THREE.CylinderGeometry(0.35, 0.5, 1, 7); trunkG.translate(0, 0.5, 0); const NT = 220;
    const crownG = new THREE.SphereGeometry(1, 10, 7), cypG = new THREE.ConeGeometry(1, 1, 8); cypG.translate(0, 0.5, 0);
    const tr = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({color: '#5b4733', roughness: 1}), NT), cr = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({color: '#4e6a2e', roughness: 1}), NT), cy = new THREE.InstancedMesh(cypG, new THREE.MeshStandardMaterial({color: '#2f4a28', roughness: 1}), NT);
    tr.castShadow = cr.castShadow = cy.castShadow = true;
    for (let i = 0; i < NT; i++) { let x, z; if (i < 60) { const side = i % 2 ? 1 : -1; x = side * (62 + R() * 40); z = -R() * 40 + 8; } else { const a = R() * Math.PI * 2, rr = 170 + R() * 330; x = Math.cos(a) * rr; z = -55 + Math.sin(a) * rr; }
      const y = terrainH(x, z), h = 7 + R() * 7, isCyp = R() < 0.35; pp.set(x, y, z); q.identity(); sc.set(1, h * 0.55, 1); tr.setMatrixAt(i, mm.compose(pp, q, sc));
      if (isCyp) { pp.set(x, y + h * 0.25, z); sc.set(1.7, h * 0.95, 1.7); cy.setMatrixAt(i, mm.compose(pp, q, sc)); sc.setScalar(0.0001); cr.setMatrixAt(i, mm.compose(pp, q, sc)); }
      else { pp.set(x, y + h * 0.75, z); sc.set(h * 0.42, h * 0.2, h * 0.42); cr.setMatrixAt(i, mm.compose(pp, q, sc)); pp.set(x, y, z); sc.setScalar(0.0001); cy.setMatrixAt(i, mm.compose(pp, q, sc)); } }
    scene.add(tr, cr, cy); }

  return {scene, key, hemi, sky, SUN, wallM, arcM, stoneM, jarG, jarM, wt, bays, bw, N, tiers, cols3, bowl};
}
