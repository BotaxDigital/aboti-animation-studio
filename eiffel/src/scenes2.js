// Stations 3..24: concrete, iron yard, crane, riveting gang, jacks, protest, climb, church, top, stairs, flag, antenna, crowd.
import * as THREE from 'three';
import {M, B, C, toon, painted, MAT, textTex, rng, banner, paintTex, barrel, crate, signBoard, jackscrew} from './kit.js';
import {S, ramp, ease} from './timing.js';
import {buildTower, Wd, TH} from './tower.js';
import {wagon, sack} from './props.js';

const st = (i) => S[i].start, en = (i) => S[i].end;
// height of the tower as a pure function of time
const HK = [[0, 0], [st(5), 0], [en(5), 9.6], [en(6), 10.5], [en(9), 12], [st(10), 14.6], [en(11), 26], [st(12), 29], [en(13), 29.5], [en(14), 32], [en(15), 44], [en(16), 58], [en(17), 136], [en(18), 144], [1e5, 144]];
export const towerH = (t) => { for (let i = 0; i < HK.length - 1; i++) if (t <= HK[i + 1][0]) { const [a, ha] = HK[i], [b, hb] = HK[i + 1]; return b === a ? hb : ha + (hb - ha) * (t - a) / (b - a); } return 144; };

export function buildScenes2(X) {
  const {root, anim, person, fx, V3, mats, PITS} = X;
  const W1 = {jacket: '#a77a4e', jacket2: '#85603c', trousers: '#4b4a52', hat: 'cap', hatColor: '#3d3a3e', tie: null, vest: '#6f6a58'}, W2 = {jacket: '#5d7388', jacket2: '#47596b', trousers: '#5a4a3e', hat: 'cap', hatColor: '#2d343a', tie: null, vest: '#8a7e66'},
    W3 = {jacket: '#7b7467', jacket2: '#615b50', trousers: '#44413f', hat: 'beret', hatColor: '#2f3a44', tie: null, vest: '#a2896a'}, W4 = {jacket: '#b0b4aa', jacket2: '#8e9288', trousers: '#4a4650', hat: 'cap', hatColor: '#6a3a2e', tie: null, vest: '#6a5a46'};
  const SUIT = {jacket: '#33343c', jacket2: '#26272e', trousers: '#2b2b32', hat: 'bowler', hatColor: '#26242a', shirt: '#f6f1e4', sleeves: 'long'};
  const WK = [W1, W2, W3, W4];
  const worker = (o, seed, pos, action, target, tool) => { const c = person({...o, seed, sleeves: 'rolled'}, pos); c.state.action = action; c.state.target = target; if (tool) c.state.tool = tool; return c; };
  const at = (c, fn) => anim.push((t) => { const p = fn(t); c.root.position.set(p[0], p[1], p[2]); });
  const IRON = toon('#7a4a3a', {rough: 0.6}), STEEL = new THREE.MeshStandardMaterial({color: '#8c8f94', roughness: 0.45, metalness: 0.7});
  const GLOW = new THREE.MeshBasicMaterial({color: '#ff7a1f'}), GLOW2 = new THREE.MeshBasicMaterial({color: '#ffd070'});
  const girderTex = paintTex('#7e4b3a', {seed: 5, w: 512, h: 128, wear: 0.8, draw: (g, w, h) => { g.strokeStyle = '#4a2a22'; g.lineWidth = 6; for (let x = -40; x < w; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, 0); g.lineTo(x + 64, h); g.stroke(); } g.fillStyle = '#9a6a56'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10); } });
  const girder = (len, h = 0.7, d = 0.5) => { const g = new THREE.Group(); const gm = toon('#fff', {map: girderTex}); g.add(M(B(len, h, 0.08), gm, [0, 0, 0], [0, 0, 0], {hull: 0.01, edges: false})); for (const s of [-1, 1]) g.add(M(B(len, 0.1, d), mats.IRON2, [0, s * h / 2, 0], [0, 0, 0], {hull: 0.01, edges: false})); return g; };

  // ---- the tower ----
  buildTower(root, anim, towerH);
  // concrete piers: pits A and B fill with concrete; C and D get plinths at ground level
  const conc = toon('#a9a49a', {rough: 0.9});
  const pier = (P, h0) => { const m = M(B(13.4, 1, 11.6), conc, [P.x, 0, P.z], [0, 0, 0], {hull: 0.02, edges: false}); root.add(m); return m; };
  const pA = pier(PITS[0]), pB = pier(PITS[1]);
  const growP = (m, y0, y1, t0, t1) => anim.push((t) => { const k = ramp(t, t0, t1), h = Math.max(0.01, y0 + (y1 - y0) * k); m.scale.y = h; m.position.y = -3.6 + h / 2; m.visible = t > t0 - 0.01; });
  growP(pA, 0.05, 3.7, st(3) + 0.5, en(3) + 3); growP(pB, 0.05, 3.7, st(3) - 0.2, en(3) - 0.5);
  for (const [x, z] of [[-30, -30], [30, -30]]) { const m = M(B(13.4, 0.5, 11.6), conc, [x, 0.25, z], [0, 0, 0], {hull: 0.02, edges: false}); root.add(m); anim.push((t) => { m.visible = t > st(3); }); }

  // ===== 3: concrete in pit B =====
  { const P = PITS[1], FL = -P.h; const topY = (t) => -3.6 + Math.max(0.05, 0.05 + 3.65 * ramp(t, st(3) - 0.2, en(3) - 0.5));
    for (const [dx, a] of [[-3, 0.2], [2.5, 0.7]]) { const c = worker(WK[dx > 0 ? 1 : 0], 80 + dx * 3, [P.x + dx, FL, P.z + 0.5], 'ram', V3(P.x + dx - 2, 0, P.z + 0.5)); c.ph = a; anim.push((t) => { c.root.position.y = topY(t); }); fx.strike(c, {rate: 1 / 1.1, at: 0.6, hand: 1, target: V3(P.x + dx - 0.4, FL, P.z + 0.5), gy: FL, colors: ['#b9b4aa', '#9c978d'], n: 6}); }
    // mixing board on the rim: sand heap, cement sacks, two men shovelling
    const mb = new THREE.Group(); mb.position.set(P.x - 2, 0, P.z - P.d / 2 - 4.2); mb.add(M(B(3.4, 0.1, 2.4), mats.PLANK, [0, 0.05, 0], [0, 0, 0], {hull: 0.01, edges: false})); mb.add(M(new THREE.ConeGeometry(1.3, 0.8, 12), toon('#bfae88', {rough: 1}), [0, 0.45, 0], [0, 0, 0], {hull: 0, edges: false})); root.add(mb);
    for (let i = 0; i < 5; i++) { const s = sack(60 + i, [P.x + 3 + (i % 3) * 0.55, 0.05 + Math.floor(i / 3) * 0.3, P.z - P.d / 2 - 4.4]); root.add(s); }
    worker(W3, 81, [P.x - 3.4, 0, P.z - P.d / 2 - 4.2], 'dig', V3(P.x - 2, 0, P.z - P.d / 2 - 4.2)); worker(W4, 82, [P.x - 0.6, 0, P.z - P.d / 2 - 4.2], 'dig', V3(P.x - 2, 0, P.z - P.d / 2 - 4.2)).ph = 0.4;
    const b1 = worker(W2, 83, [P.x + 0.5, 0, P.z - P.d / 2 - 1.4], 'pour', V3(P.x + 0.5, -2, P.z)); b1.state.flip = 1;
    for (let i = 0; i < 3; i++) { const b = barrel(i + 9); b.position.set(P.x + 9.5 + i * 0.7, 0, P.z - P.d / 2 - 3); root.add(b); } }

  // ===== 4: the iron yard =====
  { const Y = [74, 0, -6];
    const sleeper = (x, z) => root.add(M(B(0.3, 0.3, 4), mats.TIMBER, [Y[0] + x, 0.15, Y[2] + z], [0, 0, 0], {hull: 0.01, edges: false}));
    for (let x = -4; x <= 4; x += 2.8) sleeper(x, 0);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4 - (r > 2 ? 1 : 0); c++) { const g = girder(10.5 - r * 0.2, 0.7, 0.45); g.rotation.y = Math.PI / 2; g.position.set(Y[0] - 4.5 + c * 1.2 + r * 0.1, 0.45 + r * 0.8, Y[2]); root.add(g); }
    const sg = signBoard(['PABRIK LEVALLOIS', '18.038 POTONGAN BESI'], {w: 3.6, h: 1.1, post: 1.2, size: [90, 84], seed: 11}); sg.position.set(Y[0] - 8, 0, Y[2] + 5.6); sg.rotation.y = 0.25; root.add(sg);
    const wg = wagon(3, false); wg.position.set(Y[0] + 9, 0, Y[2] + 3); wg.rotation.y = 0.6; root.add(wg);
    worker(W1, 90, [Y[0] - 6.4, 0, Y[2] + 3.2], 'chalk', V3(Y[0] - 5.4, 1.4, Y[2] + 2)); worker(W2, 91, [Y[0] + 5.4, 0, Y[2] + 3.4], 'chalk', V3(Y[0] + 5.4, 1.4, Y[2] + 2)).ph = 0.5;
    worker({...SUIT, hat: 'bowler', beard: '#3a3430'}, 92, [Y[0] - 2.4, 0, Y[2] + 4.4], 'draw', V3(Y[0] - 2.4, 1, Y[2] + 3)); worker(W3, 93, [Y[0] + 1.8, 0, Y[2] - 3.6], 'look', V3(Y[0] + 1.8, 1, Y[2]));
    for (let i = 0; i < 3; i++) { const b = barrel(i + 2); b.position.set(Y[0] - 10 + i * 0.7, 0, Y[2] - 4); root.add(b); } }

  // ===== 5: the steam crane lifting an iron piece to the leg =====
  const CR = [47, 0, 31], GS = 7.4;                                  // crane base; girder start at ground
  { const g = new THREE.Group(); g.position.set(...CR); root.add(g);
    g.add(M(B(5, 0.5, 4), mats.TIMBER, [0, 0.25, 0], [0, 0, 0], {hull: 0.01, edges: false}));
    g.add(M(C(1.0, 1.0, 2.6, 18), STEEL, [1.2, 1.8, 0.2], [0, 0, Math.PI / 2], {hull: 0.01}));       // boiler
    g.add(M(C(0.28, 0.34, 2.6, 12), mats.IRON2, [2.2, 3.6, 0.2], [0, 0, 0], {hull: 0.01}));              // chimney
    g.add(M(B(1.6, 1.4, 1.4), mats.PLANK, [-1.5, 1.1, 0.4], [0, 0, 0], {hull: 0.01, edges: false}));        // winch house
    g.add(M(C(0.45, 0.45, 1.5, 14), mats.IRON2, [-1.5, 2.1, 0.4], [Math.PI / 2, 0, 0], {hull: 0.01}));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(M(B(0.18, 15.5, 0.18), mats.TIMBER, [-0.4 + sx * 0.7, 7.6, -1.4 + sz * 0.5], [0.0, 0, sx * 0.02], {hull: 0.01, edges: false}));
    for (let y = 2; y < 15; y += 2.6) for (const sz of [-1.9, -0.9]) g.add(M(B(1.7, 0.1, 0.1), mats.TIMBER, [-0.4, y, sz], [0, 0, 0], {hull: 0.006, edges: false}));
    const jib = M(B(15, 0.22, 0.22), mats.TIMBER, [0, 0, 0], [0, 0, 0], {hull: 0.012, edges: false}); const jp = new THREE.Group(); jp.position.set(-0.4, 14.5, -1.4); jp.rotation.z = -0.38 * 0 + 0.0; jib.position.set(-7.4, 0, 0); jp.add(jib); jp.rotation.z = -0.28; g.add(jp);
    const jibTip = () => new THREE.Vector3(CR[0] - 0.4 - 14.9 * Math.cos(0.28), CR[1] + 14.5 - 14.9 * Math.sin(0.28) * -1 * -1, CR[2] - 1.4);
    const gd = girder(6, 0.7, 0.5); root.add(gd); const cable = M(C(0.02, 0.02, 1, 5), mats.IRON2, [0, 0, 0], [0, 0, 0], {edges: false, hull: 0}); root.add(cable);
    const tip = new THREE.Vector3(CR[0] - 0.4 - 14.9 * Math.cos(0.28), CR[1] + 14.5 - 14.9 * Math.sin(0.28) * 0 + 0, CR[2] - 1.4); tip.y = CR[1] + 14.5 + 14.9 * Math.sin(0.28) * 0.0; 
    const jy = 14.5 + 14.9 * Math.sin(0.28);   // jib rises toward -x
    tip.y = CR[1] + jy; tip.x = CR[0] - 0.4 - 14.9 * Math.cos(0.28);
    anim.push((t) => { const k = ramp(t, st(5) + 0.4, en(5) - 0.2), gx = tip.x - 0.0, y = 0.8 + k * 8.0 + (t < st(5) + 0.4 ? 0 : 0); const sw = Math.sin(t * 1.3) * 0.15 * (1 - k * 0.6);
      gd.position.set(tip.x + sw, tip.y - 6 - (1 - k) * 0 - 1 + (k * 0), tip.z = CR[2] - 1.4); gd.position.y = 1.0 + k * (tip.y - 8.2); gd.rotation.set(0, 0.0, sw * 0.1);
      gd.visible = t < en(5) + 0.2; cable.visible = gd.visible; const top = tip.y, bot = gd.position.y + 0.5, len = Math.max(0.1, top - bot); cable.scale.y = len; cable.position.set(gd.position.x, bot + len / 2, gd.position.z); });
    // smoke and steam from the chimney: eight puffs in a loop
    const pm = new THREE.MeshBasicMaterial({color: '#eceae6', transparent: true, opacity: 0.6, depthWrite: false}); const puffs = [];
    for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), pm.clone()); root.add(p); puffs.push(p); }
    anim.push((t) => puffs.forEach((p, i) => { const u = ((t * 0.35 + i / 9) % 1), s = 0.3 + u * 1.6; p.position.set(CR[0] + 2.2 + u * 3, 4.9 + u * 7, CR[2] + 0.2 + u * 0.8); p.scale.setScalar(s); p.material.opacity = 0.55 * (1 - u); }));
    const op = worker(W4, 94, [CR[0] - 1.6, 0, CR[2] + 1.8], 'push', V3(CR[0] - 1.5, 1, CR[2] + 0.6)); op.state.tool = 'handles';
    const gu1 = worker(W1, 95, [CR[0] - 12.5, 0, CR[2] - 3.6], 'look', V3(CR[0] - 12.5, 6, CR[2] - 1.4)); const gu2 = worker(W2, 96, [CR[0] - 9.6, 0, CR[2] + 3.2], 'hold', V3(CR[0] - 11, 3, CR[2] - 1.4)); gu2.state.tool = 'clip'; }

  // ===== 6-9: the riveting gang on a scaffold on leg B, y = 8 =====
  { const Z0 = 32.4, PY = 8, PX = 31, g = new THREE.Group(); g.position.set(PX, PY, Z0 + 2.2); root.add(g);
    g.add(M(B(15, 0.16, 4.2), mats.PLANK, [0, 0, 0], [0, 0, 0], {hull: 0.012, edges: false}));
    for (let x = -7.2; x <= 7.2; x += 2.4) { g.add(M(B(0.18, PY, 0.18), mats.TIMBER, [x, -PY / 2, 1.9], [0, 0, 0], {hull: 0.01, edges: false})); }
    const GT = (t) => t > st(6) - 0.8; anim.push((t) => { g.visible = GT(t); });
    const Y0 = PY + 0.08, Zw = Z0 + 2.3, ff = (x) => [PX + x, Y0, Zw];
    // forge: brick box with a glowing bed of coals, bellows, a rivet bucket
    const fg = new THREE.Group(); fg.position.set(PX - 6.6, Y0, Zw + 0.3); root.add(fg); fg.add(M(B(1.3, 0.7, 0.9), toon('#5e5048', {rough: 0.95}), [0, 0.35, 0], [0, 0, 0], {hull: 0.01, edges: false}));
    const bed = M(B(1.0, 0.06, 0.7), GLOW, [0, 0.72, 0], [0, 0, 0], {edges: false, hull: 0}); fg.add(bed); const fl = new THREE.PointLight('#ff8a30', 6, 7, 1.6); fl.position.set(0, 1.2, 0.4); fg.add(fl);
    anim.push((t) => { fl.intensity = 5 + Math.sin(t * 17) * 1.2 + Math.sin(t * 9.3) * 1.0; anim; bed.material.color.setHSL(0.07 + Math.sin(t * 13) * 0.01, 1, 0.55 + Math.sin(t * 11) * 0.06); });
    const gang = [];
    const heat = worker(W1, 100, ff(-5.0), 'hold', V3(PX - 6.6, Y0 + 0.75, Zw + 0.3), 'tongs'); heat.ph = 0.1;
    const thr = worker(W2, 101, ff(-1.2), 'hold', V3(PX + 2, Y0 + 1, Zw), 'tongs'); thr.ph = 0.4;
    const cat = worker(W3, 102, ff(3.1), 'bucket', V3(PX - 2, Y0 + 1, Zw)); cat.ph = 0.0;
    const hold = worker(W4, 103, ff(5.4), 'hold', V3(PX + 6, Y0 + 0.4, Zw - 2.4), 'crowbar'); hold.ph = 0.3;
    gang.push(heat, thr, cat, hold);
    const hmm = worker({...W1, jacket: '#8a6a46'}, 104, ff(6.6), 'sledge', V3(PX + 5.6, Y0 + 1.2, Zw - 2.6)); hmm.ph = 0.15; gang.push(hmm); anim.push((t) => { const v = GT(t); gang.forEach((q) => { q.root.visible = v; }); fg.visible = v; });
    fx.strike(hmm, {rate: 1 / 1.5, at: 0.5, hand: 1, target: V3(PX + 5.6, Y0 + 1.2, Zw - 2.4), gy: Y0, colors: ['#ffb040', '#ff7a1f', '#ffd070'], n: 14, life: 0.7});
    // glowing rivets: one in flight from the thrower's tongs to the catcher's bucket every 3.2 s, one glowing in the hole
    const rv = M(new THREE.SphereGeometry(0.07, 10, 8), GLOW2, [0, 0, 0], [0, 0, 0], {edges: false, hull: 0}); root.add(rv); const hole = M(new THREE.SphereGeometry(0.1, 10, 8), GLOW, [PX + 5.6, Y0 + 1.3, Zw - 2.3], [0, 0, 0], {edges: false, hull: 0}); root.add(hole);
    const PR = 3.2; anim.push((t) => { const u = ((t + 0.3) / PR) % 1; const a = [PX - 2.8, Y0 + 1.15, Zw], b = [PX + 2.6, Y0 + 1.25, Zw]; const f = Math.min(1, u / 0.3); rv.visible = GT(t) && (u < 0.3 || u > 0.97); hole.visible = GT(t); const q = u < 0.3 ? f : 1;
      rv.position.set(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + Math.sin(q * Math.PI) * 0.7, Zw + 0.05); if (u > 0.97) rv.position.set(a[0], a[1], Zw + 0.05);
      hole.material.color.setHSL(0.07, 1, 0.3 + 0.3 * Math.max(0, 1 - ((t % 1.5) / 1.5))); }); }

  // ===== 10, 11: narrow beams at height, in the wind =====
  const BY = 14, BZ = 31.8;
  { const g = new THREE.Group(); g.position.set(30, BY, BZ); root.add(g);
    g.add(M(B(12, 0.32, 0.55), mats.IRON2, [0, 0, 0], [0, 0, 0], {hull: 0.012, edges: false})); g.add(M(B(12, 0.08, 0.7), mats.IRON2, [0, -0.2, 0], [0, 0, 0], {hull: 0.01, edges: false}));
    for (const s of [-1, 1]) g.add(M(B(0.12, 2.6, 0.12), mats.IRON2, [s * 5.6, -1.2, -1.2], [0.6, 0, 0], {hull: 0.01, edges: false}));
    anim.push((t) => { g.visible = towerH(t) > 15; });
    const Y = BY + 0.2; const a = worker(W1, 110, [26, Y, BZ], 'sledge', V3(24, Y + 1, BZ)); a.ph = 0.2; const b = worker(W2, 111, [30, Y, BZ], 'chip', V3(31.4, Y + 1, BZ)); const c = worker(W3, 112, [34, Y, BZ], 'hold', V3(36, Y + 1, BZ), 'crowbar'); c.ph = 0.5;
    anim.push((t) => { const v = t < st(10) - 1 ? 0 : 1; [a, b, c].forEach((q) => { q.root.visible = v > 0; }); });
    // wind: flags on the beam ends and streaks of dust blowing through
    for (const fx0 of [24.2, 36.2]) { const fp = M(C(0.03, 0.03, 2.2, 6), mats.IRON2, [fx0, BY + 1.2, BZ], [0, 0, 0], {edges: false, hull: 0}); root.add(fp); anim.push((t) => { fp.visible = t > st(10) - 1; }); const geo = new THREE.PlaneGeometry(1.5, 0.9, 12, 3); const base = geo.attributes.position.array.slice(); const fm = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color: '#e8e4dc', side: THREE.DoubleSide})); fm.position.set(fx0 + 0.75, BY + 1.9, BZ); root.add(fm);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.9), new THREE.MeshBasicMaterial({color: '#2a4ea0', side: THREE.DoubleSide})); fl.position.set(fx0 + 0.25 - 0.5, BY + 1.9, BZ + 0.01); fm.add(fl); fl.position.set(-0.5, 0, 0.01);
      anim.push((t) => { fm.visible = t > st(10) - 1; const k = 0.5 + 0.5 * ramp(t, st(11) - 0.3, st(11) + 0.8); const a2 = geo.attributes.position.array; for (let i = 0; i < a2.length; i += 3) { const x = base[i] + 0.75; a2[i + 2] = Math.sin(x * 4.0 - t * 9) * 0.16 * (x / 1.5) * k; a2[i + 1] = base[i + 1] + Math.sin(x * 3 - t * 7) * 0.05 * x; } geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); }); }
    const streaks = []; const sm = new THREE.MeshBasicMaterial({color: '#f4f1e8', transparent: true, opacity: 0.35, depthWrite: false});
    for (let i = 0; i < 28; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.02, 0.02), sm); root.add(s); streaks.push(s); }
    const rr = rng(33), SD = streaks.map(() => [rr(), rr(), rr()]);
    anim.push((t) => streaks.forEach((s, i) => { const u = (t * (0.9 + SD[i][0] * 0.5) * 0.7 + SD[i][1]) % 1; s.position.set(14 + u * 36, BY - 3 + SD[i][2] * 9, BZ + 1.5 + SD[i][1] * 5); s.visible = t > st(11) - 0.4 && t < en(11) + 0.4; })); }

  // ===== 12: hydraulic jacks and sand boxes on the first level =====
  { const JY = 27.25, jacks = [], sbs = []; anim.push((t) => { sbs.forEach((b) => { b.visible = t > st(12) - 1; }); });
    for (let i = 0; i < 4; i++) { const j = jackscrew(0.4); j.group.position.set(14 + i * 3.4, JY, 15.5); root.add(j.group); jacks.push(j); const sb = new THREE.Group(); sb.add(M(B(1.1, 0.7, 1.1), mats.PLANK, [14 + i * 3.4, JY + 0.35, 18.2], [0, 0.1 * i, 0], {hull: 0.01, edges: false})); sb.add(M(B(0.9, 0.04, 0.9), toon('#d8c590', {rough: 1}), [14 + i * 3.4, JY + 0.71, 18.2], [0, 0.1 * i, 0], {edges: false, hull: 0})); root.add(sb); sbs.push(sb); }
    anim.push((t) => { const k = ramp(t, st(12), en(12) + 1); jacks.forEach((j, i) => { j.group.parent.visible = true; const v = towerH(t) > 28.5; j.group.visible = v; j.setH(0.4 + 0.75 * k + 0.05 * Math.sin(t * 5 + i), t * 1.8 * (k > 0 && k < 1 ? 1 : 0.2)); }); });
    const mk = (o, seed, x, z, ph) => { const c = worker(o, seed, [x, JY, z], 'push', V3(x, JY + 0.8, 15.5), 'crowbar'); c.ph = ph; anim.push((t) => { c.root.visible = towerH(t) > 28.5; }); return c; };
    mk(W1, 120, 15.4, 13.8, 0); mk(W2, 121, 18.8, 13.6, 0.3); mk(W3, 122, 22.2, 13.9, 0.6); mk(W4, 123, 25.6, 13.7, 0.15);
    const ef = worker({...SUIT, hat: 'top', hatColor: '#26242a', beard: '#8c8680', hair: '#8c8680', seed: 41, tie: '#6a2a2e'}, 124, [11.6, JY, 17.6], 'look', V3(16, JY + 0.8, 15.5)); ef.state.tool = 'none'; anim.push((t) => { ef.root.visible = t > st(12) - 1; }); }
  anim.push((t) => {});

  // ===== 13: the great girders joining the legs =====
  { const gd = girder(40, 1.4, 0.9); root.add(gd); const ropes = [-1, 1].map(() => M(C(0.025, 0.025, 1, 5), mats.IRON2, [0, 0, 0], [0, 0, 0], {edges: false, hull: 0})); ropes.forEach((r) => root.add(r));
    anim.push((t) => { const k = ramp(t, st(13) + 0.3, en(13) - 0.4), y = 27.8 + (1 - k) * 7; gd.position.set(0, y, 24.2); gd.visible = t > st(13) - 2 && t < en(13) + 30 || t > 1e4; ropes.forEach((r, i) => { r.visible = gd.visible; const x = (i ? 1 : -1) * 17; r.scale.y = 12; r.position.set(x * 0.9, y + 6.6, 24.2); r.rotation.z = (i ? 1 : -1) * 0.1; }); });
    for (const s of [-1, 1]) { const c = worker(s > 0 ? W2 : W1, 130 + s, [s * 21.5, 27.25, 21.2], 'hold', V3(s * 18, 29, 24.2), 'crowbar'); anim.push((t) => { c.root.visible = t > st(13) - 3; }); } }

  // ===== 14: artists protest =====
  { const names = [['NON À LA TOUR', 'DE FER!'], ['MONSTRE', 'DE FER'], ['PAS DE', 'TOUR EIFFEL'], ['SAUVONS', 'PARIS']]; const rr = rng(14);
    for (let i = 0; i < 9; i++) { const x = 6 + i * 2.1 + rr() * 0.6, z = 61 + (i % 3) * 1.4; const c = person({...SUIT, jacket: ['#4a3a52', '#3a4a42', '#5a4a3a', '#2f3a52'][i % 4], jacket2: '#2a2a30', hat: i % 3 === 0 ? 'beret' : i % 3 === 1 ? 'top' : 'bowler', hatColor: ['#2a2a30', '#3a2a3a'][i % 2], beard: i % 4 === 1 ? '#3a3028' : undefined, seed: 140 + i, tie: ['#8a2a30', '#2a4a8a', null][i % 3]}, [x, 0, z]); c.state.action = i % 2 ? 'cheer' : 'wave'; c.state.target = V3(x, 1, z - 10); c.ph = rr(); }
    for (let i = 0; i < 4; i++) { const s = signBoard(names[i], {w: 1.7, h: 0.8, post: 0.9, size: [66, 60], seed: 20 + i, bg: '#f2ecd8', fg: '#8a1f1f'}); s.position.set(8.1 + i * 4.6, 0, 59.6 + (i % 2) * 0.5); s.rotation.y = 0.1 * i - 0.1; root.add(s); anim.push((t) => { s.position.y = Math.abs(Math.sin(t * 4 + i)) * 0.08 + 0.55; }); } }

  // ===== 15: a lift cage carries workers up the leg =====
  { const g = new THREE.Group(); root.add(g); g.add(M(B(2.2, 0.14, 1.6), mats.PLANK, [0, 0, 0], [0, 0, 0], {hull: 0.01, edges: false}));
    for (const [x, z] of [[-1.05, -0.75], [1.05, -0.75], [-1.05, 0.75], [1.05, 0.75]]) g.add(M(B(0.06, 1.3, 0.06), mats.IRON2, [x, 0.65, z], [0, 0, 0], {edges: false, hull: 0})); g.add(M(B(2.2, 0.06, 1.6), mats.IRON2, [0, 1.3, 0], [0, 0, 0], {edges: false, hull: 0}));
    const rope = M(C(0.02, 0.02, 1, 5), mats.IRON2, [0, 0, 0], [0, 0, 0], {edges: false, hull: 0}); root.add(rope);
    const cy = (t) => 8.3 + 24 * ramp(t, st(15) - 0.5, en(15) + 0.5), cz = (y) => Wd(y) + 1.9;
    anim.push((t) => { const y = cy(t); g.position.set(26, y, cz(y)); g.visible = t > st(15) - 1.2; rope.scale.y = 30; rope.position.set(26, y + 15.6, cz(y)); rope.visible = g.visible; });
    for (const [dx, o, seed] of [[-0.6, W1, 150], [0.0, W2, 151], [0.7, W3, 152]]) { const c = worker(o, seed, [26 + dx, 8.3, 0], 'idle', V3(26, 9, 0)); anim.push((t) => { const y = cy(t); c.root.position.set(26 + dx, y + 0.08, cz(y)); c.root.visible = t > st(15) - 1.2; }); } }

  // ===== 16: a church that the tower outgrows =====
  { const ch = new THREE.Group(); ch.position.set(-70, 0, -14); root.add(ch); const ston = mats.QUAY;
    ch.add(M(B(14, 17, 34), ston, [0, 8.5, 0], [0, 0, 0], {hull: 0.02, edges: false})); const rfm = M(new THREE.CylinderGeometry(7.4, 7.4, 34, 3), toon('#5d6a74', {rough: 0.7}), [0, 20.2, 0], [0, 0, 0], {hull: 0.02, edges: false}); rfm.rotation.set(Math.PI / 2, 0, 0); rfm.rotation.order = 'YXZ'; rfm.rotation.set(Math.PI / 2, Math.PI / 2 * 0, 0); ch.add(rfm);
    for (const sx of [-1, 1]) { ch.add(M(B(5, 30, 5), ston, [sx * 4.6, 15, 18], [0, 0, 0], {hull: 0.02, edges: false})); ch.add(M(new THREE.ConeGeometry(4.2, 14, 4), toon('#5d6a74', {rough: 0.7}), [sx * 4.6, 37, 18], [0, Math.PI / 4, 0], {hull: 0.02, edges: false})); for (const y of [8, 22]) ch.add(M(B(1.2, 3.2, 0.3), toon('#3a3a42'), [sx * 4.6, y, 20.6], [0, 0, 0], {edges: false, hull: 0})); }
    ch.add(M(B(4, 5.5, 0.3), toon('#4a3a32'), [0, 2.75, 17.1 + 1.7], [0, 0, 0], {edges: false, hull: 0})); }

  // ===== 18: the counter board =====
  { const sg = signBoard(['2 TAHUN', '2 BULAN', '5 HARI'], {w: 3.8, h: 3.0, post: 0.8, size: [110, 110, 110], seed: 18, bg: '#f2e8cc', fg: '#8c2f2a'}); sg.position.set(24, 0, 52); root.add(sg);
    const sg2 = signBoard(['28 Jan 1887 →', '31 Mar 1889'], {w: 3.8, h: 1.1, post: 0.8, size: [80, 80], seed: 19, bg: '#f2e8cc', fg: '#351f22'}); sg2.position.set(24, 3.8, 52.02); sg2.scale.set(1, 1, 1); root.add(sg2); sg2.children.forEach((c) => c.position.y -= 0.8); }

  // ===== 19: Eiffel climbs 1710 steps =====
  { const X0 = -58, Z = 41, N = 44, RW = 0.34, RS = 0.2;
    for (let i = 0; i < N; i++) root.add(M(B(RW, RS * (i + 1), 2.2), i % 2 ? mats.PLANK : mats.TIMBER, [X0 + i * RW + RW / 2, RS * (i + 1) / 2, Z], [0, 0, 0], {hull: 0.006, edges: false}));
    for (const s of [-1, 1]) { root.add(M(B(N * RW + 0.4, 0.08, 0.08), mats.IRON2, [X0 + N * RW / 2, N * RS / 2 + 1.0, Z + s * 1.15], [0, 0, 0], {hull: 0, edges: false})); const L = Math.hypot(N * RW, N * RS); root.children[root.children.length - 1].rotation.z = Math.atan2(N * RS, N * RW); root.children[root.children.length - 1].scale.x = L / (N * RW + 0.4); }
    root.add(M(B(4, 0.2, 2.4), mats.PLANK, [X0 + N * RW + 2, N * RS - 0.1, Z], [0, 0, 0], {hull: 0.01, edges: false}));
    const sg = signBoard(['1.710', 'ANAK TANGGA'], {w: 2.8, h: 1.5, post: 0.8, size: [110, 80], seed: 31, bg: '#f2e8cc', fg: '#8c2f2a'}); sg.position.set(X0 - 1.2, 0, Z + 2.4); sg.rotation.y = -0.3; root.add(sg);
    const walker = (o, seed, lag, tool) => { const c = person({...o, seed}, [X0, 0, Z]); c.state.action = 'idle'; c.state.walking = 1; c.state.target = V3(0, 0, Z); anim.push((t) => { const u = Math.max(0, Math.min(1, (t - st(19) - 0.4 - lag) / 7.4)), x = X0 + 0.3 + u * (N * RW + 1.5), y = Math.min(N * RS, Math.max(0, (x - X0) / RW * RS)) + 0.02; c.root.position.set(x, y, Z); c.state.walking = u > 0 && u < 1 ? 1 : 0; c.root.visible = t > st(19) - 2.5 && t < st(20) + 4; }); return c; };
    walker({...SUIT, hat: 'top', hatColor: '#26242a', beard: '#8c8680', hair: '#8c8680', tie: '#6a2a2e'}, 41, 0); walker({...SUIT, hat: 'bowler', jacket: '#5a4d44', jacket2: '#463b34'}, 42, 1.2); }

  // ===== 20: the flag on the summit =====
  const TOPY = 144;
  { const g = new THREE.Group(); g.position.set(0, TOPY, 0); root.add(g); g.add(M(C(0.06, 0.1, 9, 8), mats.IRON2, [0, 4.4, 0], [0, 0, 0], {hull: 0.01, edges: false}));
    const geo = new THREE.PlaneGeometry(3.2, 2.1, 20, 4), base = geo.attributes.position.array.slice();
    const ft = paintTex('#fff', {seed: 61, w: 192, h: 128, wear: 0.1, draw: (gg, w, h) => { gg.fillStyle = '#1f3c8c'; gg.fillRect(0, 0, w / 3, h); gg.fillStyle = '#ffffff'; gg.fillRect(w / 3, 0, w / 3, h); gg.fillStyle = '#d02a2a'; gg.fillRect(2 * w / 3, 0, w / 3, h); }});
    const fm = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({map: ft, side: THREE.DoubleSide, roughness: 0.8})); fm.position.set(1.7, 7.6, 0); fm.castShadow = true; g.add(fm);
    anim.push((t) => { const k = ramp(t, st(20) + 1.4, st(20) + 3.2), a = geo.attributes.position.array; fm.scale.set(Math.max(0.02, k), Math.max(0.02, k), 1); fm.position.set(0.1 + 1.6 * Math.max(0.02, k), 7.6 + (1 - k) * -3.3, 0); for (let i = 0; i < a.length; i += 3) { const x = base[i] + 1.6; a[i + 2] = Math.sin(x * 2.6 - t * 4.2) * 0.2 * (x / 3.2); } geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); g.visible = towerH(t) > 140; });
    const e = person({...SUIT, hat: 'top', hatColor: '#26242a', beard: '#8c8680', hair: '#8c8680', seed: 41, tie: '#6a2a2e'}, [1.3, 132.25, 1.4]); e.state.action = 'wave'; e.state.target = V3(1.3, 134, 40); e.root.scale.setScalar(1.0);
    anim.push((t) => { e.root.visible = t > st(20) - 3; });
    const crowd = person({...SUIT, hat: 'bowler', jacket: '#5a4d44', jacket2: '#463b34', seed: 43}, [-1.2, 132.25, 1.6]); crowd.state.action = 'cheer'; anim.push((t) => { crowd.root.visible = t > st(20) - 3; }); }

  // ===== 21: the permit board =====
  { const sg = signBoard(['IZIN BERDIRI', 'HANYA 20 TAHUN', '1889 → 1909'], {w: 4.4, h: 2.6, post: 0.9, size: [90, 96, 84], seed: 21, bg: '#f2e8cc', fg: '#351f22'}); sg.position.set(50, 0, 46); sg.rotation.y = 0.15; root.add(sg);
    worker({...SUIT, hat: 'top', hatColor: '#26242a', beard: '#3a3430'}, 160, [47, 0, 48], 'explain', V3(50, 3, 46)); worker({...SUIT, hat: 'bowler'}, 161, [54, 0, 48.4], 'look', V3(50, 2, 46)).state.tool = 'none'; }

  // ===== 22: the radio antenna on the top =====
  { const g = new THREE.Group(); g.position.set(0, TOPY + 8.6, 0); root.add(g); g.add(M(C(0.03, 0.05, 6, 6), mats.IRON2, [0, 3, 0], [0, 0, 0], {edges: false, hull: 0})); for (const y of [1.6, 3.2, 4.6]) g.add(M(B(1.6 - y * 0.2, 0.05, 0.05), mats.IRON2, [0, y, 0], [0, 0, 0], {edges: false, hull: 0}));
    const rings = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 48), new THREE.MeshBasicMaterial({color: '#fff6d0', transparent: true, opacity: 0.6, depthWrite: false})); m.rotation.x = Math.PI / 2; m.position.y = 5.8; g.add(m); rings.push(m); }
    anim.push((t) => { g.visible = towerH(t) > 140; rings.forEach((m, i) => { const u = ((t * 0.35 + i / 4) % 1), on = t > st(22) - 0.5 && t < en(22) + 3; m.scale.setScalar(0.6 + u * 14); m.material.opacity = on ? 0.7 * (1 - u) : 0; m.visible = on; }); }); }

  // ===== 23: visitors today =====
  { const rr = rng(23), cols = ['#c0392b', '#2e86c1', '#f1c40f', '#27ae60', '#e67e22', '#8e44ad', '#ecf0f1', '#16a085'];
    for (let i = 0; i < 20; i++) { const a = rr() * Math.PI * 2, d = 3 + rr() * 7, x = Math.cos(a) * d, z = Math.sin(a) * d + 2; const c = person({jacket: cols[i % 8], jacket2: cols[(i + 3) % 8], trousers: ['#2c3e50', '#34495e', '#7f8c8d', '#5d4a3a'][i % 4], hat: i % 4 === 0 ? 'cap' : undefined, hatColor: cols[(i + 5) % 8], seed: 170 + i, sleeves: i % 3 ? 'rolled' : 'long', skin: ['#e8b896', '#c98c68', '#8a5a40', '#f0c8a8'][i % 4]}, [x, 0, z]); c.state.action = ['look', 'wave', 'cheer', 'idle', 'look'][i % 5]; c.state.target = V3(0, 20, 0); c.ph = rr(); c.state.flip = x > 0 ? -1 : 1; } }
  return {};
}

// camera holds for stations 3..24 (absolute times from the voice)
export function holds2(chain, keys) {
  return chain(keys, [
    [st(3) + 1.5, [17, 4, 13], [29, -2.2, 29]],
    [en(3) + 0.3, [38, 1.3, 19], [30, -1, 29], 0, 0.9],
    [st(4) + 2.8, [66, 1.6, 10], [74, 1.2, -4]],
    [en(4) + 0.3, [80, 1.0, -14], [73, 1.6, -4], 0, 0.8],
    [st(5) + 2.0, [62, 3, 26], [46, 9, 31]],
    [en(5) + 0.2, [38, 3.5, 14], [38, 10, 31], 0, 0.9],
    [st(6) + 1.8, [31, 11, 56], [31, 8, 34], 0, 1.0],
    [en(6) + 0.2, [29, 9.8, 45], [29.5, 8.9, 34.6]],
    [en(7) + 0.2, [30.5, 9.4, 40.5], [26.6, 9.1, 34.7], 0, 0.7],
    [en(8) + 0.2, [30.5, 9.4, 41.5], [31.3, 9.1, 34.7], 0, 0.7],
    [en(9) + 0.2, [38.5, 9.2, 41], [37.2, 9.0, 34.5], 0, 0.7],
    [st(10) + 3.0, [30, 4.5, 50], [30, 14.4, 31.8], 0, 1.0],
    [en(10) + 0.2, [38.5, 15.8, 42], [30, 14.5, 31.8]],
    [st(11) + 1.9, [20, 15.8, 41], [31, 14.7, 31.8], 0.04, 0.8],
    [en(11) + 0.2, [36, 18, 40], [29, 14.5, 31.8], -0.04],
    [st(12) + 2.4, [10, 29.6, 8.5], [18.5, 28.0, 16.2], 0, 1.2],
    [en(12) + 0.3, [27, 29.4, 9.5], [19.5, 28.0, 16.2], 0.02],
    [st(13) + 1.8, [0, 21, 52], [0, 30, 24], 0, 1.2],
    [en(13) + 0.2, [-14, 27, 44], [0, 29, 24]],
    [st(14) + 1.8, [17, 1.7, 55.2], [14, 1.9, 61.5], 0, 1.3],
    [en(14) + 0.2, [6, 2.0, 56.5], [14, 1.9, 61.5]],
    [st(15) + 1.4, [18, 6.5, 42], [26, 10, 34], 0, 1.1],
    [st(15) + 2.6, [17, 18, 38], [26, 22, 29], 0, 0.8],
    [en(15) + 0.3, [18, 30, 34], [26, 34, 27], 0, 0.8],
    [st(16) + 2.2, [-4, 3, -84], [-40, 30, -12], 0, 1.3],
    [en(16) + 0.3, [14, 8, -78], [-34, 34, -8], 0, 1.0],
    [st(17) + 2.0, [64, 28, 80], [0, 70, 0], 0, 1.3],
    [en(17) + 0.2, [-60, 70, 76], [0, 104, 0], 0, 1.3],
    [st(18) + 2.2, [31, 2.4, 60], [24, 6, 50], 0, 1.3],
    [en(18) + 0.2, [17, 3, 59], [24, 10, 44]],
    [st(19) + 2.4, [-68, 2.2, 46], [-53, 2.6, 41], 0, 1.3],
    [st(19) + 5.2, [-50, 6.5, 52], [-46, 5.5, 41], 0, 1.1],
    [en(19) + 0.2, [-33, 10.5, 50], [-43, 9, 41]],
    [st(20) + 2.2, [8, 137, 11], [0, 139.5, 0], 0, 1.3],
    [en(20) + 0.2, [-7, 141, 10], [0, 146, 0], 0, 1.0],
    [st(21) + 2.3, [57, 2.0, 57], [51, 2.0, 46], 0, 1.3],
    [en(21) + 0.2, [43, 3, 55], [51, 2.4, 46]],
    [st(22) + 1.5, [8, 151, 14], [0, 152, 0], 0, 1.3],
    [en(22) + 0.2, [-9, 157, 9], [0, 153, 0], 0, 1.0],
    [st(23) + 2.5, [-7, 1.5, 16], [1, 4, 3], 0, 1.3],
    [en(23) + 0.2, [6, 1.6, 13], [0, 22, 0]],
    [st(24) + 0.8, [0, 3, 50], [0, 38, 0], 0, 1.3],
    [en(24) - 1.8, [26, 42, 72], [0, 62, 0], 0, 1.6],
    [S[S.length - 1].end + 1.5, [46, 80, 172], [0, 72, 0], 0, 2.4],
  ]);
}
