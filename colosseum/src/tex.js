// Procedural textures (canvas) for the Giza world. Everything is deterministic (seeded).
import * as THREE from 'three';

export function rng(seed) { let s = (seed >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }

// smooth value noise on the unit lattice, tileable with period p
function makeNoise(seed, p = 64) {
  const r = rng(seed), g = new Float32Array(p * p); for (let i = 0; i < g.length; i++) g[i] = r();
  const at = (x, y) => g[((y % p) + p) % p * p + ((x % p) + p) % p];
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v; };
}
export const fbm2 = (n, x, y, o = 4) => { let a = 0, s = 0.5, f = 1; for (let i = 0; i < o; i++) { a += n(x * f, y * f) * s; s *= 0.5; f *= 2; } return a; };
export const globalNoise = makeNoise(7, 256);

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function toTex(c, {rep = [1, 1], srgb = true, aniso = 8} = {}) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
const hex = (c) => new THREE.Color(c);
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const rgbOf = (c) => { const k = hex(c).convertLinearToSRGB(); return [k.r * 255, k.g * 255, k.b * 255]; };

// per-pixel painter: fn(x, y) -> [r,g,b] 0..255 (x,y in 0..1)
function paint(w, h, fn) {
  const [c, g] = cv(w, h); const im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = fn(x / w, y / h), i = (y * w + x) * 4; im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); return [c, g];
}

// ---------- desert sand: warm, grainy, with wind ripples. returns {map, bump} ----------
export function sandTextures() {
  const n = makeNoise(11, 32), n2 = makeNoise(12, 64), W = 1024;
  const A = rgbOf('#e3b878'), B = rgbOf('#c98f52'), Cc = rgbOf('#f0cd94');
  const ripple = (x, y) => { const w = fbm2(n, x * 6, y * 6, 3) * 5.2; return Math.sin((x * 11 + y * 4.2) * Math.PI * 2 + w * 5) * 0.5 + 0.5; };
  const [c1] = paint(W, W, (x, y) => {
    const lo = fbm2(n, x * 8, y * 8, 4), rp = ripple(x, y), gr = n2(x * 220, y * 220);
    let col = mix(A, B, Math.min(1, Math.max(0, (lo - 0.35) * 1.8))); col = mix(col, Cc, rp * 0.28);
    const f = 0.9 + gr * 0.2; return [col[0] * f, col[1] * f, col[2] * f]; });
  const [c2] = paint(W, W, (x, y) => { const v = ripple(x, y) * 0.55 + fbm2(n, x * 8, y * 8, 4) * 0.3 + n2(x * 220, y * 220) * 0.15; const q = v * 255; return [q, q, q]; });
  return {map: toTex(c1), bump: toTex(c2, {srgb: false})};
}

// ---------- limestone: pale, pitted, layered, with chisel marks ----------
export function limestoneTextures(base = '#e1cfa6', layers = 1) {
  const n = makeNoise(21, 32), n2 = makeNoise(22, 64), W = 1024, A = rgbOf(base), D = rgbOf('#b79e72'), L = rgbOf('#f3e6c6');
  const [c1] = paint(W, W, (x, y) => {
    const layer = Math.sin(y * 70 + fbm2(n, x * 4, y * 4, 3) * 6) * 0.5 + 0.5, lo = fbm2(n, x * 6, y * 6, 4), pit = n2(x * 90, y * 90);
    let col = mix(A, D, Math.min(1, Math.max(0, (lo - 0.4) * 2.2))); col = mix(col, L, layer * 0.2 * layers);
    if (pit > 0.8) col = mix(col, D, (pit - 0.8) * 3.5); const f = 0.93 + n2(x * 300, y * 300) * 0.14; return [col[0] * f, col[1] * f, col[2] * f]; });
  const [c2] = paint(W, W, (x, y) => { const pit = n2(x * 90, y * 90), v = fbm2(n, x * 6, y * 6, 4) * 0.6 + (pit > 0.8 ? 0.0 : 0.25) + n2(x * 300, y * 300) * 0.15; const q = Math.min(255, v * 255); return [q, q, q]; });
  return {map: toTex(c1), bump: toTex(c2, {srgb: false})};
}

// ---------- wood grain ----------
export function woodTextures(base = '#9a6c3c') {
  const n = makeNoise(31, 32), W = 512, A = rgbOf(base), D = rgbOf('#5f3d1f');
  const [c1] = paint(W, W, (x, y) => { const g = fbm2(n, x * 3, y * 40, 3) * 0.7 + Math.sin(y * 90 + fbm2(n, x * 2, y * 8, 2) * 8) * 0.15 + 0.15; const col = mix(A, D, Math.min(1, Math.max(0, g - 0.2))); return col; });
  const [c2] = paint(W, W, (x, y) => { const g = fbm2(n, x * 3, y * 40, 3) * 255; return [g, g, g]; });
  return {map: toTex(c1), bump: toTex(c2, {srgb: false})};
}

// ---------- linen kilt: fine weave + vertical pleats ----------
export function linenTexture(pleats = 14) {
  const n = makeNoise(41, 64), W = 512, [c1] = paint(W, W, (x, y) => {
    const pl = Math.abs(Math.sin(x * Math.PI * pleats)); const weave = (Math.sin(x * 600) * Math.sin(y * 600)) * 0.02 + n(x * 120, y * 120) * 0.04;
    const v = 0.78 + 0.2 * pl + weave; return [250 * v, 244 * v, 228 * v]; });
  return toTex(c1, {rep: [1, 1]});
}

// ---------- terracotta jar with painted bands ----------
export function jarTexture() {
  const n = makeNoise(51, 32), [c, g] = cv(256, 256); const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4; let col = mix(rgbOf('#b8693c'), rgbOf('#8e4a27'), n(x / 8, y / 8));
    const band = (y > 70 && y < 82) || (y > 150 && y < 158) || (y > 184 && y < 190); if (band) col = rgbOf('#2b1b14'); if (y > 96 && y < 140) { const z = Math.sin(x / 256 * Math.PI * 14); if (z > 0.6) col = rgbOf('#e9d3a4'); }
    im.data[i] = col[0]; im.data[i + 1] = col[1]; im.data[i + 2] = col[2]; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); return toTex(c);
}

// ---------- rubble / mud-brick ramp ----------
export function rubbleTextures() {
  const n = makeNoise(61, 32), n2 = makeNoise(62, 64), W = 1024, A = rgbOf('#c4a977'), B = rgbOf('#93794f'), Cc = rgbOf('#d6bf8e');
  const [c1] = paint(W, W, (x, y) => { const lo = fbm2(n, x * 12, y * 12, 5), k = n2(x * 70, y * 70); let col = mix(A, B, lo); col = mix(col, Cc, k > 0.7 ? 0.5 : 0); const f = 0.9 + n2(x * 250, y * 250) * 0.2; return [col[0] * f, col[1] * f, col[2] * f]; });
  const [c2] = paint(W, W, (x, y) => { const v = Math.min(255, (fbm2(n, x * 12, y * 12, 5) * 0.7 + n2(x * 70, y * 70) * 0.3) * 255); return [v, v, v]; });
  return {map: toTex(c1), bump: toTex(c2, {srgb: false})};
}

// ---------- soft round sprite for dust ----------
export function dustSprite() {
  const [c, g] = cv(128, 128); const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, 'rgba(255,240,215,0.9)'); gr.addColorStop(0.5, 'rgba(235,205,160,0.35)'); gr.addColorStop(1, 'rgba(225,190,140,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// dark wet-sand decal: soft rectangle, darker toward its middle
export function wetTexture() {
  const [c, g] = cv(256, 256); const im = g.createImageData(256, 256); const n = makeNoise(71, 32);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4, u = x / 255 * 2 - 1, v = y / 255 * 2 - 1;
    const e = Math.max(0, 1 - Math.pow(Math.abs(u), 2.6) * 0.9 - Math.pow(Math.abs(v), 2.2) * 0.95); const w = Math.min(1, e * (0.75 + n(x / 20, y / 20) * 0.5));
    im.data[i] = 70; im.data[i + 1] = 42; im.data[i + 2] = 22; im.data[i + 3] = Math.round(255 * Math.min(0.78, w * 0.9)); }
  g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c);
}

// ---------- laid courses of limestone: joints every 1 m, staggered, over a tile of 2 m x 2 m ----------
export function blockWallTextures(base = '#e3d1a8', dark = '#b49b6c', light = '#f4e8c8') {
  const n = makeNoise(81, 32), n2 = makeNoise(82, 64), W = 1024, A = rgbOf(base), D = rgbOf(dark), L = rgbOf(light);
  const [c1] = paint(W, W, (x, y) => {
    const row = y * 2, fr = row - Math.floor(row), cx = x * 2 + (Math.floor(row) % 2) * 0.5, fc = cx - Math.floor(cx);
    const jr = Math.min(fr, 1 - fr), jc = Math.min(fc, 1 - fc), j = Math.min(jr * 2.0, jc * 1.0) < 0.012 ? 1 : 0;
    const lo = fbm2(n, x * 8, y * 8, 4), pit = n2(x * 100, y * 100), bid = Math.floor(row) * 7 + Math.floor(cx) * 13;
    let col = mix(A, D, Math.min(1, Math.max(0, (lo - 0.38) * 2.0))); col = mix(col, L, ((bid * 0.137) % 1) * 0.35 + 0.1);
    if (pit > 0.82) col = mix(col, D, (pit - 0.82) * 4); if (j) col = mix(col, rgbOf('#6e5a3a'), 0.75);
    const f = 0.94 + n2(x * 320, y * 320) * 0.12; return [col[0] * f, col[1] * f, col[2] * f]; });
  const [c2] = paint(W, W, (x, y) => { const row = y * 2, fr = row - Math.floor(row), cx = x * 2 + (Math.floor(row) % 2) * 0.5, fc = cx - Math.floor(cx);
    const jr = Math.min(fr, 1 - fr), jc = Math.min(fc, 1 - fc), j = Math.min(jr * 2.0, jc * 1.0) < 0.012 ? 1 : 0; const v = j ? 0.05 : 0.5 + fbm2(n, x * 8, y * 8, 4) * 0.35 + n2(x * 320, y * 320) * 0.1; const q = Math.min(255, v * 255); return [q, q, q]; });
  return {map: toTex(c1), bump: toTex(c2, {srgb: false})};
}

// woven basket / rope texture
export function weaveTexture(base = '#9b7a45') {
  const n = makeNoise(91, 32), W = 256, A = rgbOf(base), D = rgbOf('#5f4724');
  const [c1] = paint(W, W, (x, y) => { const k = (Math.sin(x * Math.PI * 24) * 0.5 + 0.5) * (Math.sin((y + (Math.floor(x * 24) % 2) * 0.5 / 24) * Math.PI * 24) * 0.5 + 0.5); return mix(D, A, 0.3 + k * 0.6 + n(x * 40, y * 40) * 0.1); });
  return toTex(c1);
}

// ---------- Roman building-site ground: trodden earth, gravel and patches of grass ----------
export function groundTextures() {
  const n = makeNoise(41, 32), n2 = makeNoise(42, 64), W = 1024, E = rgbOf('#a58f66'), E2 = rgbOf('#8c7753'), G = rgbOf('#6b7a3a'), G2 = rgbOf('#8a9449'), P = rgbOf('#cdbd98');
  const [c1] = paint(W, W, (x, y) => {
    const lo = fbm2(n, x * 5, y * 5, 4), gr = fbm2(n, x * 3 + 9, y * 3 + 4, 4), fine = n2(x * 200, y * 200), blade = n2(x * 420, y * 420);
    let col = mix(E, E2, Math.min(1, Math.max(0, (lo - 0.35) * 2.4))); const k = Math.min(1, Math.max(0, (gr - 0.52) * 5)); col = mix(col, mix(G, G2, blade), k * 0.9);
    if (fine > 0.86 && k < 0.5) col = mix(col, P, 0.7); const f = 0.9 + fine * 0.2; return [col[0] * f, col[1] * f, col[2] * f]; });
  const [c2] = paint(W, W, (x, y) => { const v = fbm2(n, x * 5, y * 5, 4) * 0.5 + n2(x * 200, y * 200) * 0.3 + n2(x * 420, y * 420) * 0.2; const q = Math.min(255, v * 255); return [q, q, q]; });
  return {map: toTex(c1), bump: toTex(c2, {srgb: false})};
}
