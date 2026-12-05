// The works of the restoration, one station per sentence of the narration. Every animation is a pure function of time.
import * as THREE from 'three';
import {M, B, C, toon, painted, paintTex, textTex, signBoard, banner, rng, MAT} from './kit.js';
import {wheelbarrow} from './props.js';
import {S, TOTAL, wordTime, ramp, ease} from './timing.js';

const hashf = (a, b = 0) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };

// a box whose +z face carries a window of the relief texture (u0 in metres along x, z0 = height above the tier base)
export function reliefBox(w, h, d, u0, z0, front, side) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  uv.setXY(16, u0, 1 - (z0 + h)); uv.setXY(17, u0 + w, 1 - (z0 + h)); uv.setXY(18, u0, 1 - z0); uv.setXY(19, u0 + w, 1 - z0);
  return M(g, [side, side, side, side, front, side], [0, 0, 0], [0, 0, 0], {hull: 0.01, lw: 1.0, thresh: 40});
}
const chalk = (text, w = 512, h = 256) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = '#f3efe2'; g.font = `bold ${Math.floor(h * 0.62)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 6);
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 1.5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const flagTex = (kind) => paintTex('#ffffff', {seed: kind === 'id' ? 91 : 92, w: 256, h: 170, wear: 0.15, draw: (g, w, h) => {
  if (kind === 'id') { g.fillStyle = '#d3202f'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#f6f3ee'; g.fillRect(0, h / 2, w, h / 2); }
  else { g.fillStyle = '#2a6fb8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(40, 120); g.lineTo(w - 40, 120); g.moveTo(52, 112); g.lineTo(w - 52, 112); g.stroke();
    for (let i = 0; i < 5; i++) g.strokeRect(58 + i * 29, 66, 8, 44); g.beginPath(); g.moveTo(44, 62); g.lineTo(w / 2, 34); g.lineTo(w - 44, 62); g.closePath(); g.stroke(); } }});

export function buildScenes(X) {
  const {root, anim, person, fx, shuttle, V3, mats, GAP, PIT, hy0 = 0} = X;
  const {STONE, STONE_FLOOR, BLOCKM, EARTH, RELIEF, BAMBOO, MOSSY, CLEAN, CONCRETE, BITUMEN} = mats;
  const st = (i) => S[i].start, en = (i) => S[i].end;
  const CAP = {hat: 'caping', hatColor: '#dcbb7c', hair: '#2a1a14', tie: '#3a2c2e'}, PECI = {hat: 'peci', hatColor: '#1f1d1e', hair: '#2a1a14', tie: '#3a2c2e'}, IKAT = {hat: 'ikat', hatColor: '#b5473a', hair: '#2a1a14', tie: '#3a2c2e'};
  const HELM = {hat: 'helmet', hatColor: '#f2f2ea', hair: '#2a1a14'};
  const J = [{jacket: '#c96b3c', jacket2: '#a5552e'}, {jacket: '#4f6f8a', jacket2: '#3b5569'}, {jacket: '#e8e2d4', jacket2: '#cfc6b4'}, {jacket: '#7a6a52', jacket2: '#5f523f'}, {jacket: '#2f8a8a', jacket2: '#246e6e'}, {jacket: '#8c5a6a', jacket2: '#6e4252'}, {jacket: '#5d6b45', jacket2: '#47532f'}, {jacket: '#d9a21a', jacket2: '#b5860f'}];
  const hats = [CAP, PECI, IKAT, CAP, PECI, IKAT];
  let sd = 900; const W = (i, extra = {}) => ({...hats[i % hats.length], ...J[i % J.length], seed: sd++, ...extra});
  const dirt = (x, z, rx, rz, seed = 1) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const r = rng(seed);
    const gr = g.createRadialGradient(128, 128, 20, 128, 128, 126); gr.addColorStop(0, 'rgba(112,96,76,0.62)'); gr.addColorStop(0.7, 'rgba(118,100,78,0.42)'); gr.addColorStop(1, 'rgba(118,100,78,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '60,42,28' : '190,150,110'},${0.15 + r() * 0.3})`; const a = r() * 6.28, d = r() * 118; g.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2 + r() * 3, 2 + r() * 3); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), new THREE.MeshStandardMaterial({map: t, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3}));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z); m.receiveShadow = true; root.add(m); return m; };
  dirt(3, 66, 6, 3.4, 1); dirt(-9, 68.5, 8.5, 4, 2); dirt(-24, 67, 4.5, 3, 3); dirt(24.4, 62, 5, 4.2, 4); dirt(38, 65, 5, 3.4, 5); dirt(-20, 82, 5, 3.6, 6); dirt(-38, 70.5, 6, 3.4, 7); dirt(-30, 73, 5, 3.4, 8);
  dirt(40, 70.5, 22, 1.6, 9); dirt(-30, 77, 4, 3, 10);
  const station = (a, b) => { const g = new THREE.Group(); root.add(g); anim.push((t) => { g.visible = t > a && t < b; }); return g; };
  const box = (w, h, d, mat, p, grp, o = {hull: 0.01, lw: 1.0}) => { const m = M(B(w, h, d), mat, p, [0, 0, 0], o); grp.add(m); return m; };
  const YB = 4.2, BL = 0.6, BH = 0.31, BD = 0.88, ZW = 58.55;

  // ============ the dry-laid balustrade in the gap: dismantled, then laid up again ============
  const course = (c) => Math.max(2, Math.min(8, Math.round(8 - Math.max(0, c - 2) * 1.0)));
  const NB = 20 * 8, slots = []; for (let k = 0; k < 8; k++) for (let c = 0; c < 20; c++) slots.push({c, k, x: GAP[0] + (c + 0.5) * BL, y: YB + (k + 0.5) * BH, ex: c < 20 && k < course(c)});
  const T_RM0 = st(7) + 0.6, T_RM1 = st(10) - 0.5, T_RB0 = st(16) + 1.0, T_RB1 = en(17) + 0.8;
  const present = slots.filter((s) => s.ex).sort((a, b) => b.k - a.k || b.c - a.c); present.forEach((s, i) => { s.tr = T_RM0 + (i / present.length) * (T_RM1 - T_RM0); });
  const order = [...slots].sort((a, b) => a.k - b.k || a.c - b.c); order.forEach((s, i) => { s.tb = T_RB0 + (i / order.length) * (T_RB1 - T_RB0); });
  const bgeo = new THREE.BoxGeometry(BL - 0.025, BH - 0.02, BD);
  const bim = new THREE.InstancedMesh(bgeo, BLOCKM, NB); bim.castShadow = bim.receiveShadow = true; root.add(bim);
  { const col = new THREE.Color(); slots.forEach((s, i) => { s.j = hashf(i * 3.1); s.dz = (hashf(i, 2) - 0.5) * 0.04; bim.setColorAt(i, col.setHSL(0.1, 0.04, 0.42 + s.j * 0.18)); }); bim.instanceColor.needsUpdate = true; }
  const LEV = slots.find((s) => s.c === 7 && s.k === course(7) - 1), levK = (t) => ease(ramp(t, st(1) - 0.6, st(2) + 0.6));
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), e0 = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), pz = new THREE.Vector3(), sc = new THREE.Vector3();
  anim.push((t) => {
    slots.forEach((s, i) => {
      let y = s.y, z = ZW + s.dz, x = s.x, vis = 1, ry = 0;
      if (t < T_RB0 - 0.01) { // dismantling phase
        if (!s.ex) vis = 0; else if (t > s.tr) { const u = (t - s.tr) / 1.0; if (u > 1) vis = 0; else { y += 1.4 * ease(u); z += 1.2 * ease(u); vis = 1 - ease(Math.max(0, u - 0.6) / 0.4); } }
        if (s === LEV) { const k = levK(t); z -= 0.55 * k; y += 0.02 * k; ry = 0.12 * k; if (t > s.tr) { z += 0.55 * k; } }
      } else { // laying up again, courses from the bottom
        if (t < s.tb) vis = 0; else { const u = Math.min(1, (t - s.tb) / 0.5); y += 0.55 * (1 - ease(u)); }
      }
      m4.compose(pz.set(x, y, z), q0.setFromEuler(e0.set(0, ry, 0)), vis ? one : sc.set(0.0001, 0.0001, 0.0001)); bim.setMatrixAt(i, m4);
    }); bim.instanceMatrix.needsUpdate = true;
  });
  const levPos = V3(GAP[0] + (7 + 0.5) * BL, YB + (course(7) - 0.5) * BH, ZW);

  // ---- earth under the floor, the pit ----
  root.add(M(B(PIT[1] - PIT[0], 3.0, PIT[3] - PIT[2]), EARTH, [(PIT[0] + PIT[1]) / 2, 1.5, (PIT[2] + PIT[3]) / 2], [0, 0, 0], {hull: 0, edges: false}));
  { const r = rng(61); const lumps = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), EARTH, 60); const mm = new THREE.Matrix4();
    for (let i = 0; i < 60; i++) { const s = 0.12 + r() * 0.3; mm.compose(V3(PIT[0] + 0.4 + r() * (PIT[1] - PIT[0] - 0.8), 3.0, PIT[2] + 0.4 + r() * (PIT[3] - PIT[2] - 0.8)), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, 0)), V3(s, s * 0.6, s)); lumps.setMatrixAt(i, mm); }
    lumps.castShadow = lumps.receiveShadow = true; root.add(lumps); anim.push((t) => { lumps.visible = t < st(15) + 1.0; }); }
  const PX = (PIT[0] + PIT[1]) / 2, PZ = (PIT[2] + PIT[3]) / 2;

  // ---- hoist: bamboo tripod at the lawn; a block comes down every cycle ----
  const tripod = (a0, a1, a2, AP, grp) => { for (const f of [a0, a1, a2]) { const a = V3(...f), d = AP.clone().sub(a), L = d.length(); const m = M(C(0.11, 0.13, L, 8), BAMBOO, [0, 0, 0], [0, 0, 0], {hull: 0.02, edges: false});
      m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); grp.add(m); }
    grp.add(M(new THREE.TorusGeometry(0.22, 0.06, 6, 14), MAT.iron, [AP.x, AP.y - 0.3, AP.z], [0, Math.PI / 2, 0], false)); };
  const AP1 = V3(24.4, 9.6, 61.0), H1 = station(0, st(16) + 0.5);
  tripod([22.2, 0, 63.4], [26.6, 0, 63.4], [24.4, 0, 59.6], AP1, H1);
  const hb = M(B(BL - 0.025, BH - 0.02, BD), BLOCKM, [0, 0, 0], [0, 0, 0], {hull: 0.01, lw: 1.0}); H1.add(hb);
  const sling = M(C(0.025, 0.025, 1, 6), toon('#b89a6a'), [0, 0, 0], [0, 0, 0], false); H1.add(sling);
  const CYC = 7.0, hCyc = (t) => { const k = (((t - (st(2) - 1.6)) % CYC) + CYC) % CYC / CYC; return k; };
  const hy = (t) => 0.15 + 5.15 * (1 - ease(ramp(hCyc(t), 0.04, 0.78)));
  anim.push((t) => { const k = hCyc(t), y = hy(t), sw = Math.sin(t * 1.3) * 0.05 * (y > 0.16 ? 1 : 0); hb.visible = sling.visible = k < 0.93;
    hb.position.set(AP1.x + sw, y, AP1.z); hb.rotation.y = Math.sin(t * 0.9) * 0.08 * (y > 0.16 ? 1 : 0);
    const top = y + 0.15, L = AP1.y - 0.3 - top; sling.scale.set(1, L, 1); sling.position.set(AP1.x + sw * 0.5, top + L / 2, AP1.z); });
  const puller = person({...W(0), seed: 803, action: 'haul', ...PECI}, [28.0, 0, 65.6], H1); puller.state.target = AP1; fx.rope(puller, () => hb.position.clone().add(V3(0, 0.15, 0)), {hand: 1});
  const guideH = person({...W(1), seed: 804, action: 'guide', ...CAP}, [22.8, 0, 62.4], H1); guideH.state.target = hb.position;
  person({...W(2), seed: 810, action: 'guide', ...IKAT}, [26.0, 0, 62.4], H1).state.target = hb.position;
  person({...HELM, jacket: '#e9e4d8', jacket2: '#c9c2b2', seed: 805, glasses: true, action: 'write', prop: 'clipboard', tie: '#2f4f7a'}, [6.4, 0, 63.6], H1).state.target = V3(4, 0.5, 62);

  // ---- the crowbar men on the gallery floor (they stay until the dismantling gets going) ----
  const GA = station(0, st(10) + 1);
  const crow = person({...PECI, ...J[0], seed: 801, action: 'lever', prop: 'crowbar'}, [GAP[0] + (7 + 0.5) * BL - 0.75, YB, 57.55], GA); crow.state.target = levPos;
  fx.strike(crow, {rate: 1.6 / (Math.PI * 2), at: 0.25, hand: 1, target: levPos, gy: YB, n: 5, colors: ['#8e8a80', '#6d6a62', '#a39f95'], reach: 0.9});
  person({...CAP, ...J[1], seed: 802, action: 'push'}, [GAP[0] + (7 + 0.5) * BL + 1.35, YB, 56.9], GA).state.target = levPos;
  // the gallery floor in the gap: dismantlers work with crowbars on the rows still standing, others carry loose stones to the lawn
  const dis = (x, k, o) => { const c = person({...W(k), ...o, seed: sd++, action: 'lever', prop: 'crowbar'}, [x, YB, 57.5], GA); c.state.target = V3(x + 0.5, YB + 1, ZW); return c; };
  dis(GAP[0] + 0.9, 3, IKAT); dis(GAP[0] + 4.2, 4, CAP);
  // loose stones and a wooden pallet at the foot of the gallery, a ladder up to it
  { const r = rng(63); const st2 = []; for (let i = 0; i < 18; i++) st2.push([20.8 + (i % 3) * 0.64, YB + 0.16 + Math.floor(i / 6) * 0.32, 54.0 + (Math.floor(i / 3) % 2) * 0.95]);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(BL - 0.03, BH - 0.02, BD - 0.04), BLOCKM, st2.length); const mm = new THREE.Matrix4();
    st2.forEach(([x, y, z], i) => { mm.makeRotationY((r() - 0.5) * 0.06).setPosition(x, y, z); im.setMatrixAt(i, mm); }); im.castShadow = im.receiveShadow = true; root.add(im); }

  // ============ S3 rain on the hill ============
  const rainK = (t) => ramp(t, st(3) - 0.5, st(3) + 0.9) * (1 - ramp(t, en(3) - 0.2, en(3) + 1.0));
  const NR = 1100, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.8, 0.02), new THREE.MeshBasicMaterial({color: '#cfd9e0', transparent: true, opacity: 0.75, depthWrite: false, fog: false}), NR);
  rain.frustumCulled = false; rain.renderOrder = 6; root.add(rain);
  const um = person({...W(2), ...CAP, seed: 820, action: 'idle', prop: 'parasol'}, [8.6, YB, 55.6], GA); um.state.target = V3(6, YB, 50);
  const puddle = M(new THREE.CircleGeometry(1, 28), toon('#6d8296', {rough: 0.05, transparent: true, opacity: 0.55}), [13.0, YB + 0.015, 55.6], [-Math.PI / 2, 0, 0], false); puddle.scale.set(2.2, 1.4, 1); root.add(puddle);
  fx.post = (t, cam) => {};
  const rainUpdate = (t, cam) => { const k = rainK(t); rain.visible = k > 0.01; if (!rain.visible) { puddle.visible = false; STONE.color.setScalar(1); BLOCKM.color.setScalar(1); return; } const n = Math.floor(NR * k);
    for (let i = 0; i < n; i++) { const a = hashf(i, 1), b = hashf(i, 2), c = hashf(i, 3), sp = 14 + c * 4, fall = ((t * sp + a * 20) % 16);
      m4.compose(pz.set(cam.x + (a - 0.5) * 22, cam.y + 7 - fall + (b - 0.5), cam.z + (b - 0.62) * 22), q0.setFromEuler(e0.set(0, 0, 0.12)), one); rain.setMatrixAt(i, m4); }
    rain.count = n; rain.instanceMatrix.needsUpdate = true; puddle.visible = k > 0.2; STONE.color.setScalar(1 - 0.1 * k); BLOCKM.color.setScalar(1 + 0.25 * k); };
  X.post.push(rainUpdate);

  // ============ S4 the wall bulges, cracks open (south wall of gallery 1, x 30..38) ============
  const BG = station(st(3) + 0.5, en(5) + 2);
  { const bw = 7, bh = 3.4, bx = 34;
    const crackTex = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.lineCap = 'round'; const r = rng(77);
      for (let i = 0; i < 7; i++) { let x = 80 + r() * 860, y = 20 + r() * 80; g.strokeStyle = 'rgba(12,10,9,0.92)'; g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 9; k++) { x += (r() - 0.5) * 90; y += 40 + r() * 36; g.lineTo(x, y); } g.stroke(); g.strokeStyle = 'rgba(12,10,9,0.5)'; g.lineWidth = 7; g.globalAlpha = 0.25; g.stroke(); g.globalAlpha = 1; }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const bulge = reliefBox(bw, bh, 0.8, bx - bw / 2, 0.3, RELIEF[0], STONE); bulge.position.set(bx, YB + 0.3 + bh / 2, 51.45); bulge.rotation.x = -0.09; BG.add(bulge);
    const cr = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({map: crackTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})); cr.position.set(0, 0, 0.405); bulge.add(cr);
    // a displaced stone sticking out, lumps of fallen stone on the floor
    for (const [dx, dy, s] of [[-1.4, 0.7, 0.6], [1.6, -0.3, 0.55], [0.3, 1.1, 0.5]]) BG.add(M(B(0.6 * s / 0.6, 0.3, 0.45), BLOCKM, [bx + dx, YB + 0.3 + bh / 2 + dy, 51.9 + 0.05 * dx], [0.06, 0.1, 0.05], {hull: 0.01, lw: 1}));
    const rocks = []; { const rr = rng(78); for (let i = 0; i < 9; i++) { const s = 0.05 + rr() * 0.09, m = M(new THREE.DodecahedronGeometry(s, 0), CLEAN, [0, 0, 0], [rr() * 3, rr() * 3, 0], {hull: 0.02, edges: false}); BG.add(m); rocks.push({m, x: bx - 3 + rr() * 6, ph: rr() * 2, z: 51.9 + rr() * 0.4}); } }
    for (let i = 0; i < 14; i++) { const rr = hashf(i, 9); BG.add(M(new THREE.DodecahedronGeometry(0.08 + rr * 0.14, 0), BLOCKM, [bx - 3.4 + hashf(i, 4) * 6.8, YB + 0.08, 52.2 + hashf(i, 5) * 2.6], [rr * 6, rr * 4, 0], {hull: 0.02, edges: false})); }
    anim.push((t) => { const act = ramp(t, st(5) - 0.2, st(5) + 0.8) * (1 - ramp(t, en(5) - 0.4, en(5) + 0.4)); for (const r of rocks) { const p = (((t * 0.7 + r.ph) % 1) + 1) % 1, y = YB + 0.3 + bh - 4.2 * p * p; r.m.visible = act > 0.1; r.m.position.set(r.x, Math.max(YB + 0.1, y), r.z + p * 0.5); r.m.rotation.x += 0.1; } });
    // inspectors: a plumb line against the leaning wall, a measuring pole, notes
    const bob = M(new THREE.ConeGeometry(0.07, 0.2, 8), MAT.iron, [bx - 2.2, YB + 0.55, 51.95], [Math.PI, 0, 0], false); BG.add(bob);
    const sv = person({...HELM, ...J[3], seed: 830, action: 'survey', glasses: true}, [bx - 3.4, YB, 54.6], BG); sv.state.target = V3(bx - 2.2, YB + 1.5, 51.9); fx.rope(sv, V3(bx - 2.2, YB + 0.65, 51.95), {hand: 1, color: '#e8e2d4', r: 0.012});
    const nt = person({...HELM, ...J[1], seed: 831, action: 'write', prop: 'clipboard', tie: '#2f4f7a'}, [bx + 0.4, YB, 54.5], BG); nt.state.target = V3(bx + 1.2, YB + 1.8, 51.9);
    const wk = person({...W(4), seed: 832, action: 'holdHat'}, [bx + 3.2, YB, 54.2], BG); wk.state.target = V3(bx + 2.4, YB + 3, 51.9);
    const pt = person({...W(5), ...PECI, seed: 833, action: 'point'}, [bx - 5.2, YB, 54.8], BG); pt.state.target = V3(bx - 2.5, YB + 2.5, 51.9);
    BG.add(M(C(0.03, 0.03, 4.0, 6), toon('#d9a21a'), [bx + 2.0, YB + 2.0, 53.4], [0, 0, 0], false)); }

  // ============ S5 UNESCO and Prof. Soekmono: the plan on the table ============
  const MT = station(st(5) + 1.0, en(6) + 2), TX = -38, TZ = 70;
  { const top = box(3.4, 0.1, 1.5, MAT.timber, [TX, 1.0, TZ], MT); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.1, 1.0, 0.1, MAT.woodDark, [TX + sx * 1.55, 0.5, TZ + sz * 0.62], MT);
    const planTex = paintTex('#e9e4d4', {seed: 95, w: 1024, h: 512, wear: 0.4, draw: (g, w, h) => { g.strokeStyle = '#2f4f7a'; g.lineWidth = 3;
      for (let i = 0; i < 6; i++) { const s = 30 + i * 36; g.strokeRect(w * 0.27 - s, h * 0.5 - s, s * 2, s * 2); }
      for (const rr of [26, 52, 80]) { g.beginPath(); g.arc(w * 0.27, h * 0.5, rr, 0, 7); g.stroke(); }
      g.fillStyle = '#b5473a'; g.fillRect(w * 0.27 - 190, h * 0.5 + 150, 140, 10); g.fillStyle = '#2f4f7a'; g.font = 'bold 40px Georgia'; g.fillText('PEMUGARAN', w * 0.58, h * 0.3); g.fillText('BOROBUDUR', w * 0.58, h * 0.42);
      g.font = '28px Georgia'; for (let i = 0; i < 6; i++) g.fillText('— ' + ['batu', 'relief', 'fondasi', 'drainase', 'beton', 'arca'][i], w * 0.58, h * 0.56 + i * 38); } });
    const plan = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.25), toon('#fff', {map: planTex})); plan.rotation.x = -Math.PI / 2; plan.position.set(TX, 1.056, TZ); MT.add(plan);
    for (const [dx, k] of [[-1.5, 0], [-0.6, 1]]) { const pole = M(C(0.03, 0.03, 4.2, 6), MAT.woodDark, [TX + dx - 3.1, 2.1, TZ - 1.3], [0, 0, 0], false); MT.add(pole);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0, 12, 2), toon('#fff', {map: flagTex(k ? 'un' : 'id'), side: THREE.DoubleSide})); f.position.set(TX + dx - 3.1 + 0.78, 3.6, TZ - 1.3); f.castShadow = true; MT.add(f);
      const base = f.geometry.attributes.position.array.slice(); anim.push((t) => { if (!MT.visible) return; const a = f.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) a[i + 2] = Math.sin(base[i] * 3 + t * 3 + k) * 0.06 * (base[i] + 0.75); f.geometry.attributes.position.needsUpdate = true; }); }
    const pr = person({...PECI, jacket: '#d8d0b8', jacket2: '#b9b09a', seed: 840, glasses: true, action: 'explain'}, [TX - 0.2, 0, TZ - 1.15], MT); pr.state.target = V3(TX - 0.2, 1.1, TZ);
    const e1 = person({...HELM, ...J[1], seed: 841, action: 'read', prop: 'plan', tie: '#2f4f7a'}, [TX + 1.5, 0, TZ - 1.0], MT); e1.state.target = V3(TX + 0.8, 1.1, TZ);
    const e2 = person({...HELM, ...J[4], seed: 842, action: 'point', glasses: true}, [TX + 2.3, 0, TZ + 0.2], MT); e2.state.target = V3(TX + 0.8, 1.1, TZ);
    const e3 = person({...PECI, ...J[5], seed: 843, action: 'write', prop: 'clipboard'}, [TX - 1.9, 0, TZ + 0.5], MT); e3.state.target = V3(TX - 0.6, 1.1, TZ);
    person({...W(2), ...IKAT, seed: 844, scale: 0.9, action: 'idle'}, [TX + 0.3, 0, TZ + 1.4], MT).state.target = V3(TX, 1.1, TZ); }

  // ============ S7 the decision: the whole square body is taken down; many hands on every gallery ============
  const GW = station(st(6) + 2, st(11) + 1);
  { const floors = [{y: 4.2, z: 55.2, x0: -16, x1: 22}, {y: 8.6, z: 48.8, x0: -22, x1: 22}, {y: 12.4, z: 44.4, x0: -20, x1: 20}, {y: 15.8, z: 40.6, x0: -16, x1: 16}];
    floors.forEach((f, fi) => { for (let k = 0; k < 3; k++) { const c = person({...W(fi * 3 + k), seed: sd++, action: k % 2 ? 'headLoad' : 'shoulder', prop: k % 2 ? 'basket' : null}, [f.x0, f.y, f.z + (k - 1) * 0.5], GW);
        const sh = shuttle(c, [f.x0 + k * 3, f.z + (k - 1) * 0.55], [f.x1 - k * 4, f.z + (k - 1) * 0.55], 1.0 + 0.08 * k, 0.17 * k + fi * 0.09); anim.push((t) => { if (GW.visible) sh(t); }); c.root.position.y = f.y; } });
    // bamboo scaffold climbing the tier-2 wall, workers on its platforms taking stones down
    for (const x of [-8, -5.6, -3.2]) for (const y of [8.6, 10.4, 12.2]) { GW.add(M(C(0.06, 0.06, 1.9, 6), BAMBOO, [x, y + 0.9, 49.6], [0, 0, 0], false)); }
    for (const y of [10.4, 12.2]) { GW.add(M(C(0.05, 0.05, 5.6, 6), BAMBOO, [-5.6, y, 49.6], [0, 0, Math.PI / 2], false)); box(5.4, 0.08, 1.2, MAT.timber, [-5.6, y + 0.04, 49.9], GW, {hull: 0, lw: 1}); } }

  // ============ S8 blocks lowered by derrick and by hand: more hands on the ropes ============
  // (the lawn tripod above does the lowering; here a second crew carries the stones off on bamboo poles)
  const CAR = station(st(8) - 2, st(13));
  { const a = person({...W(4), seed: 806, action: 'shoulder'}, [0, 0, 65.0], CAR), b = person({...W(1), seed: 807, action: 'shoulder'}, [0, 0, 65.0], CAR);
    const fa = shuttle(a, [28.4, 66.5], [37.4, 66.5], 0.9, 0.3, {pause: 1.2}), fb = shuttle(b, [26.0, 66.5], [35.0, 66.5], 0.9, 0.3, {pause: 1.2});
    const pole = M(C(0.06, 0.06, 1, 8), BAMBOO, [0, 0, 0], [0, 0, Math.PI / 2], false); CAR.add(pole);
    const pb = M(B(BL - 0.03, BH - 0.02, BD - 0.04), BLOCKM, [0, 0, 0], [0, 0, 0], {hull: 0.01, lw: 1.0}); CAR.add(pb);
    anim.push((t) => { if (!CAR.visible) return; const A1 = fa(t), B1 = fb(t); const y = 1.62 + Math.abs(Math.sin(t * 6.5 + a.ph)) * 0.03 * a.state.walking; pole.position.set((A1.x + B1.x) / 2, y, 66.5); pole.scale.set(1, Math.abs(A1.x - B1.x) + 0.6, 1); pb.position.set((A1.x + B1.x) / 2, y - 0.95, 66.5); }); }

  // ============ S9 every stone gets its code: painter with chalk-white paint ============
  const CD = station(st(8) + 1, en(10) + 2), CX = 3.0, CZ = 66.0;
  { box(3.4, 0.16, 1.1, MAT.timber, [CX, 0.08, CZ], CD);
    const codes = ['A-112', 'A-113', 'B-207', 'C-031']; codes.forEach((cd, i) => { const b = M(B(0.9, 0.5, 0.7), BLOCKM, [CX - 1.2 + i * 0.85, 0.16 + 0.25, CZ], [0, 0, 0], {hull: 0.01, lw: 1}); CD.add(b);
      const d = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshBasicMaterial({map: chalk(cd), transparent: true, depthWrite: false})); d.position.set(0, 0, 0.356); b.add(d); });
    // the block being painted, large and close
    const big = M(B(1.6, 0.85, 1.0), BLOCKM, [CX + 1.8, 0.16 + 0.425, CZ - 0.1], [0, 0, 0], {hull: 0.01, lw: 1.2}); CD.add(big);
    const dec = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55).translate(0.55, 0, 0), new THREE.MeshBasicMaterial({map: chalk('A-114'), transparent: true, depthWrite: false})); dec.position.set(-0.55, 0.02, 0.506); big.add(dec);
    anim.push((t) => { const k = ease(ramp(t, st(9) + 1.2, en(9) - 0.3)); dec.scale.x = Math.max(0.001, k); });
    const pain = person({...IKAT, ...J[2], seed: 850, action: 'paint', prop: 'brush'}, [CX + 1.45, 0, CZ + 1.05], CD); pain.state.target = V3(CX + 1.4, 0.7, CZ);
    const pot = M(C(0.14, 0.12, 0.2, 10), toon('#f3efe2'), [CX + 2.3, 0.26, CZ + 0.5], [0, 0, 0], {hull: 0.02, edges: false}); CD.add(pot);
    const f = person({...HELM, jacket: '#e9e4d8', jacket2: '#c9c2b2', seed: 851, glasses: true, action: 'write', prop: 'clipboard', tie: '#2f4f7a'}, [CX - 1.8, 0, CZ + 1.1], CD); f.state.target = V3(CX - 0.9, 0.7, CZ);
    person({...PECI, ...J[6], seed: 852, action: 'point'}, [CX + 3.4, 0, CZ + 0.9], CD).state.target = V3(CX + 1.8, 0.7, CZ); }

  // ============ S10-S11 about a million stones, laid out in rows ============
  const SF = station(st(8) - 1, en(12) + 3);
  { const r = rng(64), N = 1500, im = new THREE.InstancedMesh(new THREE.BoxGeometry(BL - 0.03, BH - 0.02, BD - 0.04), BLOCKM, N); const mm = new THREE.Matrix4(), col = new THREE.Color(); let n = 0;
    for (let row = 0; row < 18; row++) for (let i = 0; i < 80 && n < N; i++) { const x = 24 + i * 0.85, z = 72.6 + row * 1.5 + (row > 8 ? 2 : 0); if (x > 90) continue; mm.makeRotationY((r() - 0.5) * 0.1).setPosition(x, 0.16 + (r() > 0.93 ? 0.31 : 0), z); im.setMatrixAt(n, mm); im.setColorAt(n, col.setHSL(0.09 + r() * 0.03, 0.05, 0.36 + r() * 0.22)); n++; }
    im.count = n; im.castShadow = im.receiveShadow = true; SF.add(im);
    const sgn = signBoard(['± 1.000.000', 'BATU'], {w: 7.0, h: 2.8, post: 2.2, size: [190, 170]}); sgn.position.set(21, 0, 77.0); sgn.rotation.y = 0.55; SF.add(sgn);
    const wb = [{a: [24, 70.9], b: [60, 70.9], p: 0}, {a: [60, 71.6], b: [26, 71.6], p: 0.35}];
    for (const [i, c] of [[0, 'barrow'], [1, 'barrow']].map(([i, a]) => [i, a])) { const ch = person({...W(i + 2), seed: sd++, action: 'barrow'}, [24, 0, 70.9], SF); const wbw = wheelbarrow(i + 4, null); SF.add(wbw); const stn = M(B(0.6, 0.31, 0.88), BLOCKM, [0, 0.8, 0], [0, 0, 0], {hull: 0.01, lw: 1}); wbw.add(stn);
      const sh = shuttle(ch, wb[i].a, wb[i].b, 1.15, wb[i].p, {pause: 0.8}); anim.push((t) => { if (!SF.visible) return; const o = sh(t), d = o.back ? -1 : 1; wbw.position.set(o.x + d * 1.05, 0, o.z); wbw.rotation.y = o.back ? Math.PI : 0; ch.root.position.y = 0; }); }
    for (let i = 0; i < 6; i++) { const ch = person({...W(i), seed: sd++, action: i % 2 ? 'headLoad' : 'shoulder', prop: i % 2 ? 'basket' : null}, [30, 0, 70], SF); const z = 71.2 + i * 0.0; const sh = shuttle(ch, [30 + i * 2.6, 70.2 - (i % 2) * 0.1], [72 - i * 1.4, 70.2 - (i % 2) * 0.1], 1.05 + 0.04 * i, i * 0.19, {pause: 0.9}); anim.push((t) => { if (SF.visible) sh(t); }); } }

  // ============ S12 washing and brushing: moss comes off, the stone turns pale ============
  const WS = station(st(11) + 0.5, en(13) + 2), WX = -9, WZ = 67.5;
  { for (const [dx, mat] of [[-3.2, MOSSY], [3.2, CLEAN]]) { box(3.2, 0.1, 1.3, MAT.timber, [WX + dx, 0.85, WZ], WS); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.1, 0.85, 0.1, MAT.woodDark, [WX + dx + sx * 1.4, 0.43, WZ + sz * 0.5], WS);
      for (let i = 0; i < 3; i++) { const b = M(B(0.9, 0.5, 0.7), mat, [WX + dx - 0.9 + i * 0.95, 1.15, WZ], [0, (i - 1) * 0.06, 0], {hull: 0.01, lw: 1.0}); WS.add(b); } }
    for (const dx of [-3.2, 3.2]) for (let i = 0; i < 3; i++) WS.add(M(B(0.9, 0.5, 0.7), dx < 0 ? MOSSY : CLEAN, [WX + dx * 1.9 + (i - 1) * 0.0, 0.25 + 0.0, WZ + 1.0 + i * 0.8], [0, i * 0.1, 0], {hull: 0.01, lw: 1}));
    // tubs of water
    for (const dx of [-1.4, 1.2]) { WS.add(M(new THREE.CylinderGeometry(0.5, 0.42, 0.5, 20, 1, true), toon('#8a6a48', {side: THREE.DoubleSide}), [WX + dx, 0.25, WZ + 1.4], [0, 0, 0], {hull: 0, edges: false})); const w = new THREE.Mesh(new THREE.CircleGeometry(0.46, 20), new THREE.MeshStandardMaterial({color: '#4f89a8', roughness: 0.05, metalness: 0.1})); w.rotation.x = -Math.PI / 2; w.position.set(WX + dx, 0.4, WZ + 1.4); WS.add(w); }
    const scrub = (dx, k, o) => { const c = person({...W(k), ...o, seed: sd++, action: 'scrub', prop: 'brush'}, [WX + dx, 0, WZ + 0.95], WS); const tg = V3(WX + dx + 0.5, 1.3, WZ); c.state.target = tg;
      fx.strike(c, {rate: 8 / (Math.PI * 2), at: 0.3, hand: 1, target: tg, gy: 0.9, n: 4, colors: ['#bfe3f2', '#e8f6fb', '#9cd0e6'], life: 0.55, reach: 0.35}); return c; };
    scrub(-3.9, 0, CAP); scrub(-2.4, 2, IKAT); scrub(2.6, 3, PECI); scrub(4.1, 4, CAP);
    const bu = person({...W(5), ...PECI, seed: 860, action: 'carry', prop: 'bucket'}, [WX, 0, WZ + 2.4], WS); const bsh = shuttle(bu, [WX - 4, WZ + 2.6], [WX + 4, WZ + 2.6], 0.8, 0, {pause: 0.8}); anim.push((t) => { if (WS.visible) bsh(t); }); }

  // ============ S13 a broken stone is glued back together ============
  const JN = station(st(12) + 1.5, en(14) + 1), JX = -24, JZ = 66.5;
  { box(3.0, 0.1, 1.3, MAT.timber, [JX, 0.85, JZ], JN); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.1, 0.85, 0.1, MAT.woodDark, [JX + sx * 1.3, 0.43, JZ + sz * 0.5], JN);
    const hA = M(B(0.8, 0.5, 0.7), CLEAN, [JX - 0.42, 1.15, JZ], [0, 0.02, 0], {hull: 0.01, lw: 1}); JN.add(hA);
    const hB = M(B(0.8, 0.5, 0.7), CLEAN, [JX + 0.9, 1.15, JZ], [0, -0.03, 0], {hull: 0.01, lw: 1}); JN.add(hB);
    const glue = M(B(0.025, 0.46, 0.66), toon('#e9d9a8', {rough: 0.4}), [JX - 0.02, 1.15, JZ], [0, 0, 0], false); JN.add(glue);
    anim.push((t) => { const k = ease(ramp(t, st(13) + 0.6, en(13) - 0.4)); hB.position.x = JX + 0.9 - 0.5 * k; hB.rotation.y = -0.03 * (1 - k); glue.visible = k > 0.02; glue.position.x = JX + 0.38 - 0.5 * k + 0.0; });
    const inj = person({...HELM, ...J[3], seed: 870, action: 'inject', prop: 'injector'}, [JX - 0.7, 0, JZ + 1.0], JN); inj.state.target = V3(JX, 1.2, JZ);
    const pu = person({...CAP, ...J[1], seed: 871, action: 'push'}, [JX + 1.8, 0, JZ + 0.9], JN); pu.state.target = V3(JX + 0.8, 1.15, JZ);
    person({...IKAT, ...J[4], seed: 872, action: 'guide'}, [JX - 1.9, 0, JZ + 0.8], JN).state.target = V3(JX - 0.4, 1.15, JZ);
    person({...PECI, ...J[2], seed: 873, action: 'survey', glasses: true, prop: 'level'}, [JX + 0.3, 0, JZ - 1.2], JN).state.target = V3(JX, 1.2, JZ); }

  // ============ S14-S15 the hill is strengthened; concrete, waterproof layer, drains ============
  const PT = station(st(13) + 1.5, en(17) + 2);
  const pitFloor = (t) => 3.0 + 0.6 * ease(ramp(t, st(15) + 0.4, st(15) + 2.8)) + 0.6 * ease(ramp(t, st(16) - 0.4, st(16) + 0.6));
  const heap = M(new THREE.SphereGeometry(1.1, 14, 8), EARTH, [21.6, YB, 55.2], [0, 0, 0], {hull: 0, edges: false}); heap.scale.set(1.6, 0.0, 1.2); PT.add(heap);
  anim.push((t) => { const k = ease(ramp(t, st(14) - 0.5, st(15) + 0.5)); heap.scale.y = 0.05 + 0.55 * k; heap.visible = t < st(16) + 1; });
  const slab = M(B(PIT[1] - PIT[0], 1, PIT[3] - PIT[2]), CONCRETE, [PX, 3.0, PZ], [0, 0, 0], {hull: 0.0, lw: 1.0}); PT.add(slab);
  const memb = M(B(PIT[1] - PIT[0] - 0.1, 0.03, PIT[3] - PIT[2] - 0.1), BITUMEN, [PX, 3.62, PZ], [0, 0, 0], false); PT.add(memb);
  const drains = []; for (let i = 0; i < 3; i++) { const d = M(C(0.16, 0.16, PIT[3] - PIT[2] - 0.3, 14), toon('#a8a29a', {rough: 0.7}), [PIT[0] + 2.0 + i * 2.7, 3.78, PZ], [Math.PI / 2, 0, 0], {hull: 0.02, edges: false}); PT.add(d); drains.push(d); }
  const bed = M(B(PIT[1] - PIT[0], 1.2, PIT[3] - PIT[2]), STONE_FLOOR, [PX, 3.6, PZ], [0, 0, 0], {hull: 0, edges: false}); PT.add(bed);
  anim.push((t) => { const k = ease(ramp(t, st(15) + 0.3, st(15) + 2.6)); slab.visible = t > st(15) - 0.2; slab.scale.y = Math.max(0.01, 0.6 * k); slab.position.y = 3.0 + 0.3 * k;
    const m = ease(ramp(t, st(15) + 2.4, st(15) + 4.2)); memb.visible = m > 0.02; memb.scale.x = Math.max(0.01, m); memb.position.x = PIT[0] + 0.05 + (PIT[1] - PIT[0] - 0.1) * m / 2;
    drains.forEach((d, i) => { const k2 = ease(ramp(t, st(15) + 3.6 + i * 0.5, st(15) + 4.4 + i * 0.5)); d.visible = k2 > 0.02; d.scale.set(1, Math.max(0.01, k2), 1); });
    const bk = ease(ramp(t, st(16) - 0.4, st(16) + 0.6)); bed.visible = bk > 0.02; bed.scale.y = Math.max(0.02, bk); bed.position.y = 3.6 + 0.6 * bk - 0.6 + 0.6 * 0;
    bed.position.y = 3.0 + 0.6 + 0.3 * bk; bed.scale.y = Math.max(0.001, bk * 0.5); });
  const dig = (x, z, k, tx, tz) => { const c = person({...W(k), seed: sd++, action: 'scoop', prop: 'shovel'}, [x, 3.0, z], PT); const tg = V3(tx, YB + 0.3, tz); c.state.target = tg; fx.toss(c, {rate: 0.75, at: 0.72, hand: 1, target: tg, n: 10, colors: ['#8a6a4a', '#6b4f3a', '#a07a55'], flight: 0.8, on: (t) => t < st(15) + 0.2});
    anim.push((t) => { c.root.position.y = pitFloor(t); c.state.action = t < st(15) + 0.2 ? 'scoop' : 'idle'; }); return c; };
  dig(PIT[0] + 1.2, PIT[2] + 1.5, 0, 21.6, 55.2); dig(PIT[0] + 3.2, PIT[2] + 1.0, 3, 21.6, 55.4); dig(PIT[0] + 5.4, PIT[2] + 1.6, 5, 21.4, 55.0);
  { const tm = person({...CAP, ...J[1], seed: 880, action: 'pound', prop: 'mallet'}, [PIT[0] + 7.4, 3.0, PIT[2] + 1.2], PT); const tg = V3(PIT[0] + 8.2, 3.0, PIT[2] + 1.2); tm.state.target = tg;
    fx.strike(tm, {rate: 1.1, at: 0.72, hand: 1, target: tg, gy: 3.0, n: 6, colors: ['#8a6a4a', '#6b4f3a', '#a07a55'], life: 0.9, reach: 0.5, on: (t) => t < st(15) + 0.2}); anim.push((t) => { tm.root.position.y = pitFloor(t); tm.state.action = t < st(15) + 0.2 ? 'pound' : 'idle'; }); }
  { const bk = person({...W(2), ...IKAT, seed: 881, action: 'headLoad', prop: 'basket'}, [PIT[0], YB, 57.6], PT); const sh = shuttle(bk, [PIT[0] + 0.5, 57.6], [21.4, 57.2], 1.0, 0.1, {pause: 0.7}); anim.push((t) => { if (PT.visible && t < st(15) + 0.4) sh(t); bk.root.visible = t < st(15) + 0.4; }); }
  // concrete: two men shovel from a mixing board on the floor, two spread and level it in the pit
  { const board = M(B(2.2, 0.12, 1.4), MAT.timber, [PX - 0.5, YB + 0.06, 58.2], [0, 0, 0], {hull: 0.01, lw: 1}); PT.add(board); const mix = M(new THREE.SphereGeometry(0.8, 14, 8), CONCRETE, [PX - 0.5, YB + 0.12, 58.2], [0, 0, 0], {hull: 0, edges: false}); mix.scale.set(1.2, 0.3, 0.8); PT.add(mix);
    anim.push((t) => { mix.visible = board.visible = t > st(15) - 0.8 && t < st(16) + 0.4; });
    const cc = (dx, k) => { const c = person({...W(k), seed: sd++, action: 'scoop', prop: 'shovel'}, [PX - 0.5 + dx, YB, 59.1], PT); const tg = V3(PX + dx * 0.4, 3.3, PZ + 0.6); c.state.target = tg;
      fx.toss(c, {rate: 0.75, at: 0.72, hand: 1, target: tg, n: 10, colors: ['#b4b1aa', '#9c9992', '#c8c5be'], flight: 0.7, on: (t) => t > st(15) - 0.2 && t < st(15) + 3.2}); anim.push((t) => { c.root.visible = t > st(15) - 1.2 && t < st(16) + 0.4; }); return c; };
    cc(-0.9, 4); cc(0.9, 0);
    const spread = (dx, k, pose, prop, tx) => { const c = person({...W(k), seed: sd++, action: pose, prop}, [PX + dx, 3.0, PZ + 0.4], PT); const tg = V3(PX + dx + tx, 3.6, PZ + 0.4); c.state.target = tg; anim.push((t) => { c.root.position.y = pitFloor(t); c.root.visible = t > st(15) - 0.6 && t < st(16) + 0.8; }); return c; };
    spread(-1.8, 1, 'trowel', 'trowel', 0.9); spread(1.8, 6, 'dig', 'rake', -0.9); spread(3.6, 2, 'trowel', 'trowel', 0.9);
    // two men unroll the black waterproof sheet
    const u = person({...PECI, ...J[3], seed: 890, action: 'haul'}, [PX + 0.3, 3.0, PZ - 1.7], PT); u.state.target = V3(PX + 2, 3.6, PZ - 1.7); anim.push((t) => { u.root.position.y = pitFloor(t); u.root.visible = t > st(15) + 2.2 && t < st(16) + 0.8; }); }

  // ============ S16-S18 putting it back: derrick on the gallery, blocks by code, relief panels matched ============
  const RB = station(st(15) + 3.5, en(18) + 3), AP2 = V3(14.0, YB + 9.4, 56.4);
  tripod([11.6, YB, 57.9], [16.4, YB, 57.9], [14.0, YB, 54.0], AP2, RB);
  const hb2 = M(B(0.9, 0.5, 0.7), BLOCKM, [0, 0, 0], [0, 0, 0], {hull: 0.01, lw: 1.1}); RB.add(hb2);
  const dec2 = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshBasicMaterial({map: chalk('A-114'), transparent: true, depthWrite: false})); dec2.position.set(0, 0, 0.356); hb2.add(dec2);
  const sl2 = M(C(0.025, 0.025, 1, 6), toon('#b89a6a'), [0, 0, 0], [0, 0, 0], false); RB.add(sl2);
  const C2 = 3.6, p2 = (t) => (((t - (st(16) + 0.5)) % C2) + C2) % C2 / C2;
  anim.push((t) => { const k = p2(t), n = Math.floor((t - (st(16) + 0.5)) / C2), tx = GAP[0] + 1.4 + ((n * 7) % 17) * 0.6, ty = YB + 0.4 + Math.min(7, Math.max(0, n)) % 8 * 0.31;
    const d = ease(ramp(k, 0.05, 0.8)), y = ty + 6.8 * (1 - d); hb2.visible = sl2.visible = t > st(16) + 0.3 && t < en(17) + 0.6 && k < 0.9;
    hb2.position.set(AP2.x + (tx - AP2.x) * d + Math.sin(t * 1.4) * 0.04 * (1 - d), y, 56.4 + (ZW - 56.4) * d); hb2.rotation.y = Math.sin(t * 0.9) * 0.1 * (1 - d);
    const top = y + 0.28, L = AP2.y - 0.3 - top; sl2.scale.set(1, L, 1); sl2.position.set(hb2.position.x, top + L / 2, hb2.position.z); });
  const g1 = person({...CAP, ...J[0], seed: 900, action: 'guide'}, [12.2, YB, 59.7], RB); g1.state.target = hb2.position;
  const g2 = person({...PECI, ...J[1], seed: 901, action: 'guide'}, [16.4, YB, 59.7], RB); g2.state.target = hb2.position;
  const lvm = person({...HELM, ...J[3], seed: 902, action: 'survey', prop: 'level', glasses: true}, [10.4, YB, 59.9], RB); lvm.state.target = V3(11.4, YB + 1.6, ZW);
  { const hd = person({...IKAT, ...J[2], seed: 903, action: 'haul'}, [14.0, YB, 52.8], RB); hd.state.target = AP2; fx.rope(hd, () => hb2.position.clone().add(V3(0, 0.25, 0)), {hand: 1, on: (t) => hb2.visible}); }
  person({...HELM, jacket: '#e9e4d8', jacket2: '#c9c2b2', seed: 904, action: 'signal', tie: '#2f4f7a'}, [18.4, YB, 57.6], RB);
  // relief panel station on the lawn: two carved blocks must meet exactly, figures running across the seam
  const RS = station(st(17) + 2.5, en(19) + 1), RX = 38, RZ = 64.6;
  { const bw = 1.4, bh = 0.7, dep = 0.5, U0 = 31.4, Z0 = 0.5;
    const blk = (col, row) => { const m = reliefBox(bw, bh, dep, U0 + col * bw, Z0 + row * bh, RELIEF[0], STONE); m.position.set(RX + (col - 0.5) * bw, 0.35 + row * bh + 0.07, RZ); RS.add(m); return m; };
    box(3.2, 0.14, 1.1, MAT.timber, [RX, 0.07, RZ], RS);
    const A = [blk(0, 0), blk(0, 1), blk(0, 2), blk(1, 0), blk(1, 2)]; const Bm = blk(1, 1);
    anim.push((t) => { const k = ease(ramp(t, st(18) + 0.2, en(18) - 0.4)); Bm.position.x = RX + 0.7 + 0.5 * (1 - k); });
    const l1 = person({...CAP, ...J[4], seed: 910, action: 'lever', prop: 'crowbar'}, [RX + 2.3, 0, RZ + 1.0], RS); l1.state.target = V3(RX + 1.2, 1.0, RZ);
    const l2 = person({...PECI, ...J[0], seed: 911, action: 'push'}, [RX + 1.9, 0, RZ + 1.0], RS); l2.state.target = V3(RX + 1.2, 1.0, RZ);
    const lv = person({...HELM, ...J[3], seed: 912, action: 'survey', glasses: true, prop: 'level'}, [RX - 0.4, 0, RZ + 1.3], RS); lv.state.target = V3(RX, 1.1, RZ);
    const cl = person({...HELM, ...J[1], seed: 913, action: 'write', prop: 'clipboard', tie: '#2f4f7a'}, [RX - 2.2, 0, RZ + 1.0], RS); cl.state.target = V3(RX - 1.0, 1.1, RZ);
    person({...IKAT, ...J[6], seed: 914, action: 'brushUp', prop: 'brush'}, [RX - 1.2, 0, RZ + 1.4], RS).state.target = V3(RX - 0.9, 1.2, RZ); }

  // ============ S19 504 Buddha statues: a statue is cleaned and set on its pedestal ============
  const BS = station(st(18) + 2.2, en(20) + 1), BX = -20, BZ = 82;
  const buddha = () => { const g = new THREE.Group(); const o = {hull: 0.03, edges: false};
    const ell = (r, sx, sy, sz, p) => { const m = M(new THREE.SphereGeometry(r, 20, 14), STONE, p, [0, 0, 0], o); m.scale.set(sx, sy, sz); g.add(m); return m; };
    ell(0.5, 1.5, 0.45, 1.1, [0, 0.32, 0.05]);              // crossed legs
    ell(0.5, 1.0, 1.5, 0.75, [0, 1.0, 0]);                  // torso in a draped robe
    ell(0.22, 1.0, 1.0, 1.0, [0, 1.94, 0.02]);              // head
    ell(0.1, 1.0, 1.0, 1.0, [0, 2.2, 0.02]);                // ushnisha
    for (const sx of [-1, 1]) ell(0.13, 0.9, 1.9, 0.9, [sx * 0.5, 0.95, 0.12]).rotation.z = -sx * 0.25; // arms
    g.add(M(B(1.6, 0.18, 1.3), STONE, [0, 0.09, 0.0], [0, 0, 0], {hull: 0.02, lw: 1})); return g; };
  { const ped = box(1.9, 0.9, 1.6, STONE_FLOOR, [BX, 0.45, BZ], BS); const bd = buddha(); bd.position.set(BX, 0.9, BZ); bd.scale.setScalar(0.9); BS.add(bd);
    const cl = person({...IKAT, ...J[2], seed: 920, action: 'brushUp', prop: 'brush'}, [BX - 1.2, 0, BZ + 1.2], BS); cl.state.target = V3(BX, 2.0, BZ);
    const cr = person({...CAP, ...J[5], seed: 921, action: 'scrub', prop: 'brush'}, [BX + 1.3, 0, BZ + 1.1], BS); cr.state.target = V3(BX + 0.4, 1.3, BZ);
    fx.strike(cr, {rate: 8 / (Math.PI * 2), at: 0.3, hand: 1, target: V3(BX + 0.4, 1.3, BZ), gy: 0.9, n: 3, colors: ['#e8d9bd', '#d6c4a0'], life: 0.5, reach: 0.4});
    const ck = person({...HELM, ...J[1], seed: 922, action: 'write', prop: 'clipboard', tie: '#2f4f7a', glasses: true}, [BX + 2.4, 0, BZ + 1.6], BS); ck.state.target = V3(BX + 1.0, 1.2, BZ);
    const sg = signBoard(['504 ARCA', 'BUDDHA'], {w: 2.6, h: 1.0, post: 0.9, size: [130, 120]}); sg.position.set(BX - 3.6, 0, BZ + 0.6); sg.rotation.y = 0.2; BS.add(sg);
    const sg2 = signBoard(['2.672 PANEL', 'RELIEF'], {w: 3.0, h: 1.0, post: 0.9, size: [120, 120]}); sg2.position.set(BX + 4.6, 0, BZ + 0.2); sg2.rotation.y = -0.2; BS.add(sg2); }

  // ============ S20 ten years: the calendar board; the sun races across the sky ============
  const CL = station(st(19) + 3.4, en(20) + 1.5);
  { const sg = signBoard(['1973 – 1983', 'SEPULUH TAHUN'], {w: 9, h: 3.2, post: 2.6, size: [200, 130]}); sg.position.set(18, 0, 98); sg.rotation.y = 0.45; CL.add(sg);
    for (let i = 0; i < 5; i++) { const c = person({...W(i), seed: sd++, action: i % 2 ? 'cheer' : 'clap'}, [12 + i * 1.7, 0, 100.5], CL); c.state.target = V3(18, 1.2, 98); } }

  // ============ S21 the inauguration: stage, banner, flags, crowd ============
  const CE = station(en(20) + 0.2, en(22) - 0.5);
  { const stage = box(9.6, 0.7, 3.6, STONE_FLOOR, [0, 0.35, 70.5], CE); box(2.4, 0.5, 2.4, STONE_FLOOR, [0, 0.25, 73.6], CE);
    const ban = banner(['PERESMIAN BOROBUDUR', '23 FEBRUARI 1983'], {w: 8.4, h: 1.6, pole: 6.4, bg: '#f4ecdc', fg: '#8c2f2a', size: [96, 80], seed: 930}); ban.group.position.set(0, 0.7, 69.2); CE.add(ban.group); anim.push((t) => { if (CE.visible) ban.wave(t); });
    const flags = []; for (const x of [-12, -8.4, 8.4, 12]) { const pole = M(C(0.04, 0.05, 6.6, 8), MAT.woodDark, [x, 3.3, 69.5], [0, 0, 0], false); CE.add(pole);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.25, 12, 2), toon('#fff', {map: flagTex(x < 0 ? 'id' : 'id'), side: THREE.DoubleSide})); f.position.set(x + 1.0, 6.0, 69.5); f.castShadow = true; CE.add(f); flags.push([f, f.geometry.attributes.position.array.slice(), x]); }
    anim.push((t) => { if (!CE.visible) return; for (const [f, base, x] of flags) { const a = f.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) a[i + 2] = Math.sin(base[i] * 3 + t * 3 + x) * 0.07 * (base[i] + 0.95); f.geometry.attributes.position.needsUpdate = true; } });
    const sp = person({...PECI, jacket: '#2f2b2d', jacket2: '#1f1d1e', seed: 940, action: 'explain', glasses: true}, [0, 0.7, 70.9], CE); sp.state.target = V3(2, 1.4, 80);
    box(1.2, 1.0, 0.7, MAT.woodDark, [0, 1.2, 71.9], CE);
    for (const [x, k] of [[-3.2, 3], [3.2, 5], [-1.6, 6], [1.6, 7]]) person({...W(k), ...PECI, seed: sd++, action: 'clap'}, [x, 0.7, 70.2], CE).state.target = V3(0, 1, 80);
    const acts = ['flag', 'cheer', 'clap', 'cheer', 'photo', 'clap', 'flag', 'waveBoth', 'cheer', 'clap', 'photo', 'cheer', 'flag', 'clap', 'cheer', 'waveBoth', 'clap', 'cheer', 'flag', 'clap', 'photo', 'cheer'];
    const r = rng(931); acts.forEach((a, i) => { const c = person({...W(i), seed: sd++, scale: i % 7 === 3 ? 0.62 : 1, action: a, prop: a === 'flag' ? 'flag' : a === 'photo' ? 'camera' : null, glasses: i % 5 === 2}, [0, 0, 0], CE);
      const sp2 = [-11 + (i % 8) * 3.1 + r() * 0.9, 76.2 + Math.floor(i / 8) * 2.8 + r() * 0.8]; const from = sp2[0] + (i % 2 ? 26 : -26), d = r() * 0.8;
      c.state.target = V3(0, 1, 70); anim.push((t) => { if (!CE.visible) return; const u = ramp(t, en(20) + 0.2 + d, en(20) + 2.6 + d); c.root.position.set(from + (sp2[0] - from) * u, 0, sp2[1]); c.state.walking = u > 0.01 && u < 0.99 ? 1 : 0; }); }); }

  // ============ S22 World Heritage 1991: the plaque is unveiled ============
  const PQ = station(st(22) - 1, st(23) + 0.5), QX = -30, QZ = 72;
  { box(3.6, 0.9, 1.3, STONE_FLOOR, [QX, 0.45, QZ], PQ);
    const board = signBoard(['WARISAN DUNIA', 'UNESCO · 1991'], {w: 3.4, h: 1.5, post: 0.9, bg: '#2a6fb8', fg: '#f6f3ee', size: [110, 120], seed: 950}); board.position.set(QX, 0.6, QZ - 0.2); PQ.add(board);
    const cloth = M(B(3.5, 1.6, 0.12), toon('#c8102e', {side: THREE.DoubleSide}), [QX, 2.0, QZ + 0.02], [0, 0, 0], {hull: 0, edges: false}); PQ.add(cloth);
    anim.push((t) => { const k = ease(ramp(t, st(22) + 1.2, st(22) + 2.6)); cloth.visible = true; cloth.position.y = 2.0 - 1.85 * k * k; cloth.position.x = QX + 2.6 * k; cloth.position.z = QZ + 0.02 + 0.6 * k; cloth.rotation.z = 0.6 * k; cloth.scale.y = 1 - 0.8 * k; });
    const o1 = person({...PECI, jacket: '#2f2b2d', jacket2: '#1f1d1e', seed: 960, action: 'point', glasses: true}, [QX + 2.6, 0, QZ + 1.5], PQ); o1.state.target = V3(QX, 1.8, QZ);
    const o2 = person({...HELM, ...J[1], seed: 961, action: 'explain', tie: '#2f4f7a'}, [QX - 2.7, 0, QZ + 1.4], PQ); o2.state.target = V3(QX, 1.8, QZ);
    [['photo', 'camera', -1.2, 2.8], ['photo', 'camera', 1.1, 3.1], ['cheer', null, 3.6, 3.0], ['clap', null, -3.4, 3.4], ['waveBoth', null, 0.0, 3.8], ['photo', 'camera', -2.2, 3.6]].forEach(([a, p, dx, dz], i) => person({...W(i + 2), seed: sd++, action: a, prop: p, scale: i === 4 ? 0.62 : 1}, [QX + dx, 0, QZ + dz], PQ).state.target = V3(QX, 1.8, QZ)); }

  // ============ S23 sunrise over the stupas: mist, quiet visitors ============
  const DW = station(st(23) - 1.0, en(24) + 3);
  { const mistTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,250,240,0.9)'); gr.addColorStop(0.6, 'rgba(255,244,230,0.35)'); gr.addColorStop(1, 'rgba(255,244,230,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
    const r = rng(970); for (let i = 0; i < 46; i++) { const mat = new THREE.MeshBasicMaterial({map: mistTex, transparent: true, depthWrite: false, opacity: 0.55, fog: false, color: '#fff3e2'}); const m = new THREE.Mesh(new THREE.PlaneGeometry(60 + r() * 50, 60 + r() * 50), mat);
      m.rotation.x = -Math.PI / 2; m.position.set((r() - 0.5) * 200, 12 + r() * 10, (r() - 0.5) * 200); m.renderOrder = 4; DW.add(m); anim.push((t) => { m.position.x += Math.sin(t * 0.1 + i) * 0.003; }); }
    const vis = [[6, 24.8, 5, 'idle'], [3.2, 24.8, 2.4, 'photo'], [8.6, 24.8, 8.6, 'idle'], [1.4, 24.8, 6.6, 'idle']];
    vis.forEach(([x, y, z, a], i) => { const c = person({...W(i + 3), seed: sd++, action: a, prop: a === 'photo' ? 'camera' : null}, [x, y, z], DW); c.state.target = V3(-30, 26, -20); }); }

  // ============ S24 the workers line up in front of the temple ============
  const FN = station(st(24) - 0.8, TOTAL + 1);
  { for (let i = 0; i < 15; i++) { const x = -15 + i * 2.1 + (i % 3) * 0.2, row = i % 2; const c = person({...W(i), seed: sd++, action: i % 3 === 0 ? 'cheer' : i % 3 === 1 ? 'waveBoth' : 'clap', scale: i % 6 === 4 ? 0.62 : 1}, [x, 0, 74 + row * 1.5], FN); c.state.target = V3(x, 1, 100); } }

  // vertical extras: birds on the wind
  const birds = []; { const r = rng(980); for (let i = 0; i < 9; i++) { const g = new THREE.Group(); const wing = toon('#2a2a2c', {side: THREE.DoubleSide}); const mk = (s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.26), wing); m.position.x = s * 0.45; m.userData.s = s; g.add(m); return m; };
      const a = mk(-1), b = mk(1); g.position.set((r() - 0.5) * 260, 30 + r() * 40, 60 + r() * 120); root.add(g); birds.push({g, a, b, sp: 6 + r() * 3, ph: r() * 6, R: 40 + r() * 80, cx: (r() - 0.5) * 100, cz: 70 + r() * 80}); } }
  anim.push((t) => { for (const b of birds) { const a = t * b.sp / b.R + b.ph; b.g.position.set(b.cx + Math.cos(a) * b.R, 32 + Math.sin(a * 2 + b.ph) * 3, b.cz + Math.sin(a) * b.R * 0.6); b.g.rotation.y = -a; const f = Math.sin(t * 9 + b.ph) * 0.5; b.a.rotation.z = f; b.b.rotation.z = -f; } });

  return {AP1, hb, pitFloor, rainK};
}
