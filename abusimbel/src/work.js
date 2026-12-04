// Visible results of work: stone chips on every chisel or mallet blow, saw dust running off the blade, sand thrown
// from shovels, ropes from the hands to the load. Everything is a pure function of time (frames render out of order).
import * as THREE from 'three';

const hash = (a, b, c) => { const h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); };
const puffTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
})();
const visible = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const G = -9.8;

export function makeFX(root) {
  const NC = 3000, ND = 900;
  const chips = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.95}), NC);
  chips.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NC * 3), 3); chips.frustumCulled = false; chips.castShadow = true;
  const dust = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: puffTex, transparent: true, depthWrite: false, opacity: 0.55, color: '#ffffff'}), ND);
  dust.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(ND * 3), 3); dust.frustumCulled = false; dust.renderOrder = 5;
  root.add(chips, dust);
  const ems = [], ropes = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), col = new THREE.Color(), pos = new THREE.Vector3();
  const o = new THREE.Vector3(), d = new THREE.Vector3(), camQ = new THREE.Quaternion(), look = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
  let nc = 0, nd = 0;
  const chip = (p, s, c, k) => { if (nc >= NC) return; e.set(k * 7.1, k * 3.3, k * 5.7); q.setFromEuler(e); sc.set(s, s * 0.7, s * 0.85); m4.compose(p, q, sc); chips.setMatrixAt(nc, m4); chips.setColorAt(nc, col.set(c)); nc++; };
  const puff = (p, s, c) => { if (nd >= ND || s <= 0.001) return; sc.set(s, s, s); m4.compose(p, camQ, sc); dust.setMatrixAt(nd, m4); dust.setColorAt(nd, col.set(c)); nd++; };
  const tgt = (em) => (typeof em.target === 'function' ? em.target() : em.target);

  // blows (chisel, mallet): chips burst away from the stone at each hit, a small dust puff at the hit point
  const strike = (c, {rate, at = 0, hand = 0, target, gy = 0, n = 7, colors = ['#d9a96f', '#c08a55', '#e8c48f'], life = 1.1, reach = 0.25, on = () => true}) =>
    ems.push({c, on, target, kind: 'strike', rate, at, hand, gy, n, colors, life, reach});
  // a saw: a steady trickle of grains off the blade and drifting dust
  const saw = (c, {hand = 1, target, gy = 0, reach = 0.8, colors = ['#e2bf8a', '#d2a46c'], on = () => true}) => ems.push({c, on, target, kind: 'saw', hand, gy, reach, colors});
  // a shovel: a clod of sand thrown in an arc onto the target heap once per stroke
  const toss = (c, {rate, at, hand = 1, target, n = 12, colors = ['#e4c48e', '#d6b07a', '#c99d66'], flight = 0.7, on = () => true}) => ems.push({c, on, target, kind: 'toss', rate, at, hand, n, colors, flight});
  // a rope between a hand and a point on the load
  const rope = (c, end, {hand = 1, color = '#b89a6a', r = 0.035, on = () => true} = {}) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 6), new THREE.MeshStandardMaterial({color, roughness: 0.9})); m.castShadow = true; root.add(m);
    ropes.push({c, end, hand, m, on});
  };

  const update = (t, cam) => {
    nc = 0; nd = 0;
    for (const em of ems) {
      if (!em.on(t) || !visible(em.c.root)) continue;
      em.c.handPos(em.hand, o);
      const T = tgt(em);
      look.lookAt(cam, o, UP); camQ.setFromRotationMatrix(look);
      if (em.kind === 'strike') {
        // hit point: from the hand a little toward the stone
        const hp = d.copy(T).sub(o); const dl = hp.length(); hp.multiplyScalar(Math.min(1, em.reach / Math.max(dl, 1e-3))).add(o);
        const away = new THREE.Vector3(o.x - T.x, 0, o.z - T.z).normalize();
        const side = new THREE.Vector3(-away.z, 0, away.x);
        const ph = em.c.ph, k0 = Math.floor(t * em.rate + ph - em.at);
        for (let j = 0; j < 3; j++) {
          const k = k0 - j, tb = (k + em.at - ph) / em.rate, dt = t - tb; if (dt < 0 || dt > em.life) continue;
          for (let i = 0; i < em.n; i++) {
            const h1 = hash(k, i, 1), h2 = hash(k, i, 2), h3 = hash(k, i, 3), sp = 1.2 + h1 * 2.2;
            const v = away.clone().multiplyScalar(sp).addScaledVector(side, (h2 - 0.5) * 2.4); v.y = 1.0 + h3 * 2.6;
            pos.copy(hp).addScaledVector(v, dt); pos.y += 0.5 * G * dt * dt;
            if (pos.y < em.gy + 0.02) pos.y = em.gy + 0.02;
            chip(pos, (0.045 + h1 * 0.05) * (1 - Math.pow(dt / em.life, 4)), em.colors[i % em.colors.length], k * 13 + i);
          }
          const s = (0.12 + dt * 0.9) * (1 - Math.pow(dt / em.life, 2)); pos.copy(hp); pos.y += dt * 0.25; puff(pos, s, '#efdcb8');
        }
      } else if (em.kind === 'saw') {
        const hp = d.copy(T).sub(o); const dl = hp.length(); hp.multiplyScalar(Math.min(1, em.reach / Math.max(dl, 1e-3))).add(o);
        const k0 = Math.floor(t / 0.05);
        for (let j = 0; j < 30; j++) {
          const k = k0 - j, tb = k * 0.05, dt = t - tb; const h1 = hash(k, 5, 1), h2 = hash(k, 5, 2), h3 = hash(k, 5, 3);
          pos.set(hp.x + (h1 - 0.5) * 0.5, hp.y, hp.z + (h2 - 0.5) * 0.3); pos.x += (h3 - 0.5) * 0.4 * dt; pos.y += 0.5 * G * 0.35 * dt * dt; // grains flutter down
          if (pos.y < em.gy) continue;
          chip(pos, 0.022 + h3 * 0.02, em.colors[k & 1], k);
        }
        for (let j = 0; j < 8; j++) { const k = Math.floor(t / 0.22) - j, dt = t - k * 0.22, h = hash(k, 9, 1);
          pos.set(hp.x + (h - 0.5) * 0.4, hp.y - dt * 0.35, hp.z + 0.05); puff(pos, (0.1 + dt * 0.35) * (1 - dt / 1.76), '#f1dfbd'); }
      } else if (em.kind === 'toss') {
        const ph = em.c.ph, k0 = Math.floor(t * em.rate + ph - em.at);
        for (let j = 0; j < 2; j++) {
          const k = k0 - j, tb = (k + em.at - ph) / em.rate, dt = t - tb; if (dt < 0 || dt > em.flight + 0.8) continue;
          const F = em.flight;
          for (let i = 0; i < em.n; i++) {
            const h1 = hash(k, i, 4), h2 = hash(k, i, 5), h3 = hash(k, i, 6);
            const end = new THREE.Vector3(T.x + (h1 - 0.5) * 1.0, T.y, T.z + (h2 - 0.5) * 1.0);
            const v = end.clone().sub(o).divideScalar(F); v.y = (end.y - o.y) / F - 0.5 * G * F;
            const tt = Math.min(dt * (0.9 + h3 * 0.2), F);
            pos.copy(o).addScaledVector(v, tt); pos.y += 0.5 * G * tt * tt;
            chip(pos, (0.05 + h3 * 0.05) * (dt > F ? Math.max(0, 1 - (dt - F) / 0.8) : 1), em.colors[i % 3], k * 7 + i);
          }
          if (dt > F) { pos.copy(T); pos.y += 0.2 + (dt - F) * 0.3; puff(pos, (0.3 + (dt - F) * 1.2) * (1 - (dt - F) / 0.8), '#ecd7ae'); }
        }
      }
    }
    chips.count = nc; dust.count = nd;
    chips.instanceMatrix.needsUpdate = true; dust.instanceMatrix.needsUpdate = true;
    if (chips.instanceColor) chips.instanceColor.needsUpdate = true; if (dust.instanceColor) dust.instanceColor.needsUpdate = true;
    for (const r of ropes) {
      const on = r.on(t) && visible(r.c.root); r.m.visible = on; if (!on) continue;
      r.c.handPos(r.hand, o); const E = typeof r.end === 'function' ? r.end(t) : r.end;
      d.copy(E).sub(o); const L = d.length();
      r.m.position.copy(o).addScaledVector(d, 0.5); r.m.quaternion.setFromUnitVectors(UP, d.normalize()); r.m.scale.set(1, L, 1);
    }
  };
  return {strike, saw, toss, rope, update};
}
