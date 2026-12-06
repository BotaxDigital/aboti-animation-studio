// Salisbury Plain, about 2500 BC: rolling chalk downland, meadow grass and wildflowers, oaks, and the site of the stone circle.
import * as THREE from 'three';
import {paintTex, MAT, initMats, M, B, C, toon, painted, rng} from './kit.js';
import {makeCharacter} from './char.js';
import {makeFX} from './work.js';
import {TOTAL, S, ramp, ease} from './timing.js';
import {buildScenes, HOLES, HAUL} from './scenes.js';

export const SHOT_T = [0, TOTAL];
export const LOC = [0];
export const SUN = new THREE.Vector3(-70, 36, 46).normalize();
export const LOOK = [
  {key: '#ffd8a4', ki: 5.4, sky: '#3f86d6', skyBot: '#f6dcb4', fog: '#ecd8ba', hemiS: '#c9dcf4', hemiG: '#7d8a48', hi: 1.7, near: 70, far: 1100},
];
export const STORM = LOOK[0];
const DAWN = {key: '#ffae66', ki: 4.6, sky: '#5b86c2', skyBot: '#ffbf8a', fog: '#f4c79b', hemiS: '#a9b6d6', hemiG: '#7d7a48', hi: 1.5, near: 70, far: 1100};
export const WIND = {value: 0};
export const mats = {};

// ---------- ground height: a gentle swell near the circle, real downs on the horizon ----------
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const gy = (x, z) => { const r = Math.hypot(x, z), k = sm(14, 75, r);
  return k * (2.6 * Math.sin(x * 0.017 + 1.3) * Math.cos(z * 0.021 + 0.4) + 1.1 * Math.sin(x * 0.047 + z * 0.039)) + sm(110, 420, r) * (r - 110) * 0.16; };

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const col = (c) => new THREE.Color(c);

// wind: a shader patch shared by grass and leaves; WIND.value (seconds) is set every frame, so it stays a pure function of time
function windify(mat, kind) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = WIND;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        float ph = wp.x * 0.31 + wp.z * 0.23;
        ${kind === 'grass'
          ? 'float hg = max(position.y, 0.0); transformed.x += (sin(uT * 1.7 + ph) * 0.06 + sin(uT * 3.3 + ph * 2.1) * 0.02) * hg * hg * 2.2; transformed.z += cos(uT * 1.4 + ph * 0.8) * 0.05 * hg * hg * 2.2;'
          : 'transformed.x += sin(uT * 2.1 + wp.x * 0.4 + wp.y * 0.6) * 0.05; transformed.y += cos(uT * 1.7 + wp.z * 0.5) * 0.035; transformed.z += sin(uT * 1.9 + wp.y * 0.5 + wp.x * 0.2) * 0.05;'}`);
  };
}

const initWorldMats = () => {
  mats.TURF = painted('#5f7f33', 401, [60, 60], (g, w, h, r) => { // meadow: layered blade strokes, clover patches, chalky soil showing through
    for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, rr = 30 + r() * 120, gr = g.createRadialGradient(x, y, 0, x, y, rr); const c = ['110,140,60', '80,110,40', '150,160,80', '95,125,55'][Math.floor(r() * 4)]; gr.addColorStop(0, `rgba(${c},0.35)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 9000; i++) { const x = r() * w, y = r() * h, l = 5 + r() * 14, a = -1.57 + (r() - 0.5) * 0.9; g.strokeStyle = `rgba(${['38,66,22', '84,120,40', '150,180,78', '190,196,110', '60,92,30'][Math.floor(r() * 5)]},${0.25 + r() * 0.4})`; g.lineWidth = 0.8 + r() * 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${['236,232,220', '240,205,70', '170,130,210'][Math.floor(r() * 3)]},0.7)`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 1.6, 0, 7); g.fill(); }
  }, 1, {bumpScale: 4, w: 1024, rough: 1});
  mats.TRACK = (() => { const t = paintTex('#cfc6b0', {seed: 402, w: 512, h: 512, wear: 1, draw: (g, w, h) => { const r = rng(9);
    for (let i = 0; i < 4500; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '120,108,88' : '246,242,228'},${0.25 + r() * 0.4})`; g.beginPath(); g.arc(r() * w, r() * h, 0.8 + r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(110,98,78,${0.2 + r() * 0.2})`; g.lineWidth = 3 + r() * 5; g.beginPath(); g.moveTo(0, r() * h); g.lineTo(w, r() * h); g.stroke(); } }});
    return new THREE.MeshStandardMaterial({map: t.map || t, color: '#c4baa0', roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}); })();
  mats.STONE = (() => { const t = painted('#8d8a80', 403, [1, 1], (g, w, h, r) => { // sarsen sandstone: grain, rust stains, grey and orange lichen, cracks
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '60,58,52' : '200,196,184'},${0.15 + r() * 0.3})`; g.beginPath(); g.arc(r() * w, r() * h, 0.8 + r() * 3.4, 0, 7); g.fill(); }
    for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, rr = 20 + r() * 90, gr = g.createRadialGradient(x, y, 0, x, y, rr); const c = ['150,120,80', '80,76,66', '170,180,120', '220,170,60'][Math.floor(r() * 4)]; gr.addColorStop(0, `rgba(${c},${0.25 + r() * 0.2})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(40,36,30,0.5)'; g.lineWidth = 1.2; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 70; y += 20 + r() * 40; g.lineTo(x, y); } g.stroke(); }
  }, 1, {bumpScale: 9, w: 1024, rough: 1}); return t; })();
  mats.BARK2 = painted('#6a5a48', 404, [1, 2], (g, w, h, r) => { for (let x = 0; x < w; x += 7) { g.fillStyle = `rgba(${r() > 0.5 ? '34,26,20' : '150,134,110'},${0.3 + r() * 0.3})`; g.fillRect(x, 0, 2 + r() * 5, h); } for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(110,140,70,${0.1 + r() * 0.15})`; g.fillRect(r() * w, r() * h, 6 + r() * 14, 3 + r() * 6); } }, 1, {bumpScale: 6, w: 512, rough: 1});
  mats.LEAFTEX = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(77); g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) { const x = 20 + r() * 216, y = 20 + r() * 216, a = r() * 6.28, L = 22 + r() * 18; g.save(); g.translate(x, y); g.rotate(a);
      const tone = ['#3f6a22', '#4f7e2a', '#5f9132', '#7aa83c', '#2f5418', '#6c9a34'][Math.floor(r() * 6)]; g.fillStyle = tone; g.strokeStyle = 'rgba(20,40,10,0.7)'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.3, -L * 0.45, L * 0.8, -L * 0.4, L, 0); g.bezierCurveTo(L * 0.8, L * 0.4, L * 0.3, L * 0.45, 0, 0); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(210,225,150,0.45)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.9, 0); g.stroke(); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
};

// ---------- sky: gradient, rising sun with halo, soft drifting clouds ----------
function skyDome2() {
  const mat = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {top: {value: col('#3f86d6')}, bot: {value: col('#f6dcb4')}, sun: {value: SUN.clone()}, uT: WIND},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 sun; uniform float uT; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n(p); p *= 2.07; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vP); float k = smoothstep(-0.02, 0.62, d.y);
        vec3 c = mix(bot, top, pow(k, 0.75));
        float sd = max(dot(d, normalize(sun)), 0.0);
        c += vec3(1.0, 0.72, 0.4) * (pow(sd, 6.0) * 0.2 + pow(sd, 24.0) * 0.3);
        float lowK = smoothstep(0.34, 0.08, normalize(sun).y);
        c += vec3(1.0, 0.56, 0.26) * (pow(sd, 12.0) * 0.55 + pow(sd, 80.0) * 1.3 + pow(sd, 700.0) * 1.8) * lowK;
        c += vec3(0.9, 0.45, 0.25) * 0.35 * lowK * smoothstep(0.35, 0.0, d.y) * smoothstep(-0.2, 0.3, sd);
        vec2 q = d.xz / (d.y + 0.22) * 0.9 + vec2(uT * 0.004, 0.0);
        float cl = smoothstep(0.52, 0.8, fbm(q * 1.6) * 0.9 + fbm(q * 4.0) * 0.25) * smoothstep(0.02, 0.2, d.y);
        vec3 cc = mix(vec3(0.82, 0.84, 0.9), vec3(1.0, 0.86, 0.66), pow(sd, 3.0) + 0.25);
        c = mix(c, cc * (1.0 - 0.18 * cl), cl * 0.85);
        c = min(c, vec3(3.0)); gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`});
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), mat); m.renderOrder = -10; m.frustumCulled = false; return m;
}

// ---------- meadow: instanced grass tufts (blades with a dark root and a bright tip) and wildflowers ----------
function tuftGeo(blades, seed) {
  const r = rng(seed), pos = [], nor = [], colr = [], idx = []; const root = col('#27401a'), tip = col('#86a346');
  for (let b = 0; b < blades; b++) {
    const a = r() * 6.28, lean = 0.12 + r() * 0.38, hgt = 0.26 + r() * 0.34, w = 0.014 + r() * 0.012, ox = (r() - 0.5) * 0.34, oz = (r() - 0.5) * 0.34, dx = Math.cos(a), dz = Math.sin(a);
    const base = pos.length / 3; const SEG = 4;
    for (let s = 0; s <= SEG; s++) { const u = s / SEG, cx = ox + dx * lean * u * u * 0.7, cz = oz + dz * lean * u * u * 0.7, y = hgt * u, ww = w * (1 - u * 0.92);
      for (const sd of [-1, 1]) { pos.push(cx - dz * ww * sd, y, cz + dx * ww * sd); nor.push(dx * 0.35, 1, dz * 0.35); const c = root.clone().lerp(tip, Math.pow(u, 0.8) * (0.75 + r() * 0.25)); colr.push(c.r, c.g, c.b); } }
    for (let s = 0; s < SEG; s++) { const i = base + s * 2; idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx); return g;
}

function leafy(root, anim, r, cx, cz, s) { // an oak: flared trunk, forked limbs, a crown of hundreds of alpha-cut leaf cards
  const g = new THREE.Group(); g.position.set(cx, gy(cx, cz), cz); g.rotation.y = r() * 6.28; root.add(g);
  const h = (4.2 + r() * 1.2) * s;
  g.add(M(C(0.3 * s, 0.62 * s, h, 12), mats.BARK2, [0, h / 2, 0], [0, 0, 0], {hull: 0, edges: false}));
  const tips = []; const nb = 5 + Math.floor(r() * 3);
  for (let k = 0; k < nb; k++) { const a = k / nb * 6.28 + r(), tilt = 0.5 + r() * 0.5, L = (3.4 + r() * 1.6) * s; const ex = Math.cos(a) * Math.sin(tilt) * L, ey = Math.cos(tilt) * L, ez = Math.sin(a) * Math.sin(tilt) * L;
    const lim = M(C(0.07 * s, 0.2 * s, L, 7), mats.BARK2, [ex / 2, h - 0.3 * s + ey / 2, ez / 2], [0, 0, 0], {hull: 0, edges: false}); lim.lookAt(0, 0, 0); lim.rotation.set(0, 0, 0); lim.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(ex, ey, ez).normalize()); g.add(lim);
    tips.push([ex, h - 0.3 * s + ey, ez]);
    for (let q = 0; q < 2; q++) { const a2 = a + (q ? 0.8 : -0.8), L2 = L * 0.55; tips.push([ex + Math.cos(a2) * L2 * 0.7, h - 0.3 * s + ey + L2 * 0.45, ez + Math.sin(a2) * L2 * 0.7]); } }
  const n = 520, gm = new THREE.PlaneGeometry(1, 1); const mat = new THREE.MeshStandardMaterial({map: mats.LEAFTEX, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85}); windify(mat, 'leaf');
  const im = new THREE.InstancedMesh(gm, mat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3(), cl = new THREE.Color();
  for (let i = 0; i < n; i++) { const T = tips[i % tips.length]; const sz = (1.5 + r() * 1.3) * s; p.set(T[0] + (r() - 0.5) * 3.2 * s, T[1] + (r() - 0.35) * 2.4 * s, T[2] + (r() - 0.5) * 3.2 * s); e.set((r() - 0.5) * 2.4, r() * 6.28, (r() - 0.5) * 2.4); q.setFromEuler(e); sc.set(sz, sz, 1);
    im.setMatrixAt(i, m4.compose(p, q, sc)); const v = 0.7 + (p.y - h) * 0.05 + r() * 0.35; im.setColorAt(i, cl.setRGB(v * (0.9 + r() * 0.2), v, v * 0.85)); }
  im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; g.add(im); return g;
}

export function buildWorld() {
  initMats(); initWorldMats();
  const scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root);
  const sky = skyDome2(); scene.add(sky);
  scene.fog = new THREE.Fog('#ecd8ba', 70, 1100);
  const hemi = new THREE.HemisphereLight('#c9dcf4', '#7d8a48', 1.7); scene.add(hemi);
  const key = new THREE.DirectionalLight('#ffd8a4', 5.4); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, {left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 420}); scene.add(key); scene.add(key.target);
  const anim = [], A = {}, chars = [], fx = makeFX(root);
  anim.push((t) => { WIND.value = t; const d = SC_.sunDir(t); sky.material.uniforms.sun.value.set(d[0], d[1], d[2]).normalize(); });
  const person = (o, p, parent = root) => { const c = makeCharacter(o); c.root.position.set(p[0], p.length > 3 || p[1] !== 0 ? p[1] : gy(p[0], p[2]), p[2]); parent.add(c.root); chars.push(c); return c; };

  // terrain: three nested patches (fine around the site, coarse far away); stone holes are cut into the height field itself
  { const hole = (x, z) => { let d = 0; for (const [hx, hz, R, D] of HOLES) { const q = Math.hypot(x - hx, z - hz); d += D * (1 - sm(R * 0.85, R * 1.5, q)); } return d; };
    const c1 = col('#6a8740'), c2 = col('#526e2e'), c3 = col('#b0a97c'), cc = new THREE.Color();
    const patch = (size, N, dy, po) => { const geo = new THREE.PlaneGeometry(size, size, N, N); geo.rotateX(-Math.PI / 2); const pa = geo.attributes.position, cs = new Float32Array(pa.count * 3);
      for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i); pa.setY(i, gy(x, z) - hole(x, z) + dy);
        const nz = Math.sin(x * 0.045) * Math.cos(z * 0.05) + Math.sin(x * 0.13 + z * 0.09) * 0.5, ch = Math.max(0, Math.sin(x * 0.021 + 2) * Math.sin(z * 0.027 + 1) - 0.55) * 2.2, hd = hole(x, z);
        cc.copy(c1).lerp(c2, 0.5 + 0.5 * nz).lerp(c3, Math.min(0.8, ch)).lerp(col('#d9d2bc'), Math.min(1, hd * 1.2)); cs[i * 3] = cc.r; cs[i * 3 + 1] = cc.g; cs[i * 3 + 2] = cc.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(cs, 3)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({map: mats.TURF.map, bumpMap: mats.TURF.bumpMap, bumpScale: 3, vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: po, polygonOffsetUnits: po})); m.receiveShadow = true; root.add(m); };
    patch(1800, 150, -0.1, 2); patch(260, 220, -0.04, 1); patch(70, 280, 0, 0); }
  // the haul track: a trodden chalk ribbon
  const trackPts = HAUL;
  { const crv = new THREE.CatmullRomCurve3(trackPts.map(([x, z]) => V3(x, 0, z))), seg = 70, wd = 2.4, pos = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++) { const u = i / seg, p = crv.getPoint(u), tg = crv.getTangent(u), nx = -tg.z, nz = tg.x; for (const s of [-1, 1]) { pos.push(p.x + nx * wd * s, gy(p.x + nx * wd * s, p.z + nz * wd * s) + 0.04, p.z + nz * wd * s); uv.push(i * 0.4, s < 0 ? 0 : 1); } if (i < seg) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const tm = mats.TRACK.clone(); tm.alphaMap = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 64; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#000'); gr.addColorStop(0.3, '#fff'); gr.addColorStop(0.7, '#fff'); gr.addColorStop(1, '#000'); x.fillStyle = gr; x.fillRect(0, 0, 8, 64); return new THREE.CanvasTexture(c); })();
    const tr = new THREE.Mesh(g, tm); tr.receiveShadow = true; root.add(tr); }
  const trkS = new THREE.CatmullRomCurve3(trackPts.map(([x, z]) => V3(x, 0, z))).getSpacedPoints(120), nearTrack = (x, z, r) => trkS.some((p) => Math.hypot(p.x - x, p.z - z) < r);

  // meadow
  const KEEP = [[10.5, 10.1, 6.5], [-14, 4, 5.5], [5, -1.5, 5.5], [24, -17, 8]];   // work zones kept short-cut
  const clear = (x, z) => { for (const [cx, cz, rr] of KEEP) if (Math.hypot(x - cx, z - cz) < rr) return true; if (nearTrack(x, z, 2.9)) return true; if (Math.abs(Math.hypot(x, z) - 14.56) < 1.6) return true; return false; };
  const scatterTufts = (geo, area, n, seed, scale, trim, only) => { const r = rng(seed), [x0, x1, z0, z1] = area; const mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.85, side: THREE.DoubleSide}); windify(mat, 'grass');
    const im = new THREE.InstancedMesh(geo, mat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3(), cl = new THREE.Color(); let c = 0;
    for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (only ? !clear(x, z) : clear(x, z)) continue; if (trim && trim(x, z)) continue; const s = scale * (0.7 + r() * 0.7); p.set(x, gy(x, z) - 0.02, z); e.set(0, r() * 6.28, 0); q.setFromEuler(e); sc.set(s, s * (0.5 + r() * 0.3), s);
      im.setMatrixAt(c, m4.compose(p, q, sc)); const v = 0.66 + r() * 0.34; im.setColorAt(c, cl.setRGB(v * (0.95 + r() * 0.15), v, v * (0.85 + r() * 0.3))); c++; }
    im.count = c; im.receiveShadow = true; im.frustumCulled = false; root.add(im); return im; };
  const tg1 = tuftGeo(12, 31), tg2 = tuftGeo(9, 32);
  scatterTufts(tg1, [-40, 40, -40, 40], 92000, 41, 1.0);
  scatterTufts(tg2, [-110, 110, -110, 110], 42000, 42, 1.7, (x, z) => Math.abs(x) < 40 && Math.abs(z) < 40);
  scatterTufts(tg1, [-40, 40, -40, 40], 60000, 43, 0.3, null, true);
  // wildflowers: stems and heads in drifts
  { const r = rng(51), n = 7000, heads = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({roughness: 0.6}), n), stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.004, 0.006, 1, 5), new THREE.MeshStandardMaterial({color: '#4a6a2a', roughness: 0.9}), n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), cl = new THREE.Color(), pal = ['#f6f3ea', '#f6f3ea', '#f3c81f', '#f3c81f', '#a577d8', '#ec74a8', '#e96a30', '#7aa6ea'];
    let c = 0; for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 78, z = (r() - 0.5) * 78; const drift = Math.sin(x * 0.19 + z * 0.13) + Math.sin(x * 0.07 - z * 0.21); if (r() > 0.25 + 0.5 * Math.max(0, drift) || clear(x, z)) continue;
      const h = 0.3 + r() * 0.35, y0 = gy(x, z); const hs = 0.022 + r() * 0.02; p.set(x, y0 + h, z); sc.set(hs * 1.4, hs * 0.8, hs * 1.4); q.identity(); heads.setMatrixAt(c, m4.compose(p, q, sc)); heads.setColorAt(c, cl.set(pal[Math.floor(r() * pal.length)]));
      p.set(x, y0 + h / 2, z); sc.set(1, h, 1); stems.setMatrixAt(c, m4.compose(p, q, sc)); c++; }
    heads.count = stems.count = c; heads.frustumCulled = stems.frustumCulled = false; root.add(heads, stems); }
  // far downland: more flowers are not needed, but rocks and low bushes break up the distance
  { const r = rng(61); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 52 + r() * 170, x = Math.cos(a) * d, z = Math.sin(a) * d; leafy(root, anim, r, x, z, 0.9 + r() * 0.9); } }
  // oaks near the site, framing the shots
  { const r = rng(62); for (const [x, z, s] of [[-34, 26, 1.7], [-44, -6, 1.5], [36, 30, 1.6], [42, -14, 1.8], [-8, -48, 1.6], [20, -46, 1.4], [52, 8, 1.3]]) leafy(root, anim, r, x, z, s); }

  const SC_ = {sunDir: (t) => SC.sunDir(t)};
  const SC = buildScenes({root, anim, person, fx, V3, mats, gy, A, chars});
  const post = [fx.update];
  return {scene, root, sky, key, hemi, anim, chars, A, post, mood: SC.mood, sunDir: SC.sunDir, DAWN, SC};
}

// ---------- camera plan ----------
const V = (a) => new THREE.Vector3(...a);
export function diveAt() { return null; }
export function shotPlan(A, SC) {
  const mv = (a, b) => { const d = V(a).distanceTo(V(b)); return Math.min(1.3, Math.max(0.55, 0.35 + d / 32)); };
  const chain = (keys, holds) => { for (const [dep, p, l, r = 0, fixed] of holds) { const pv = keys[keys.length - 1], from = pv.t + (pv.h || 0); const t = from + (fixed ?? mv(pv.p, p)); keys.push({t, h: Math.max(0, dep - t), p, l, r}); } return keys; };
  const holds = SC.holds(S, chain);
  return [{loc: 0, keys: holds}].map((s) => ({...s, v0: 0, v1: 0, pc: new THREE.CatmullRomCurve3(s.keys.map((k) => V(k.p)), false, 'centripetal'), lc: new THREE.CatmullRomCurve3(s.keys.map((k) => V(k.l)), false, 'centripetal'),
    R: s.keys.map((k) => k.r || 0), T: s.keys.map((k) => k.t), H: s.keys.map((k) => k.h || 0)}));
}
export function pathU(s, t) {
  const n = s.T.length;
  for (let i = 0; i < n - 1; i++) { const a = s.T[i] + s.H[i], b = s.T[i + 1]; if (t < a) return i / (n - 1); if (t <= b) { const x = (t - a) / (b - a), x2 = x * x, x3 = x2 * x; return (i + (-2 * x3 + 3 * x2)) / (n - 1); } }
  return 1;
}
export function shotAt() { return 0; }
export {ease};
