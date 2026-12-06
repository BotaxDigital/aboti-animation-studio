import React, {useMemo, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {BokehPass} from 'three/examples/jsm/postprocessing/BokehPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {buildWorld, shotPlan, shotAt, pathU, diveAt, LOOK, LOC, SHOT_T, STORM} from './world.js';
import {lineMats, WORLD_INK} from './kit.js';
import {FPS} from './timing.js';

// Depth of field with a fully sharp zone around the subject (characters stay crisp),
// blur grows only for things clearly in front of or behind it.
const DOF_FRAG = `
#include <common>
#include <packing>
varying vec2 vUv;
uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tMask;
uniform float maxblur; uniform float aperture; uniform float nearClip; uniform float farClip; uniform float focus; uniform float aspect;
float viewZ(vec2 uv){ float d = texture2D(tDepth, uv).x; return -perspectiveDepthToViewZ(d, nearClip, farClip); }
float coc(float z){ float k = abs(z - focus) / max(z, 0.05); return clamp((k - 0.3) * aperture, 0.0, maxblur); }
void main(){
  vec4 col = texture2D(tColor, vUv);
  if (texture2D(tMask, vUv).r > 0.5) { gl_FragColor = col; return; } // character pixel: never blurred
  float c0 = coc(viewZ(vUv));
  if (c0 < 0.0004) { gl_FragColor = col; return; }
  vec3 acc = col.rgb; float wsum = 1.0;
  for (int i = 1; i < 40; i++) {
    float fi = float(i); float r = sqrt(fi / 40.0); float a = fi * 2.39996;
    vec2 off = vec2(cos(a), sin(a) * aspect) * r * c0;
    vec2 uv = vUv + off;
    float cs = texture2D(tMask, uv).r > 0.5 ? 0.0 : coc(viewZ(uv));
    float w = clamp(cs / max(c0 * r, 1e-4), 0.0, 1.0); // sharp pixels do not bleed into blurred background
    acc += texture2D(tColor, uv).rgb * w; wsum += w;
  }
  gl_FragColor = vec4(acc / wsum, 1.0);
}`;

// radial zoom blur for the zoom-in transition + vignette + light grade
const Finish = {
  uniforms: {tDiffuse: {value: null}, tMask: {value: null}, zoom: {value: 0}, amount: {value: 0.1}, aspect: {value: 9 / 16}, texel: {value: [1 / 1080, 1 / 1920]}, sharp: {value: 1.0}},
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tMask; uniform float zoom; uniform float amount; uniform vec2 texel; uniform float sharp; varying vec2 vUv;
    void main(){
      vec2 c = vec2(0.5, 0.5); vec2 dir = vUv - c;
      vec4 col = vec4(0.0);
      if (zoom > 0.001 && texture2D(tMask, vUv).r < 0.5) { for (int i = 0; i < 24; i++) { float s = 1.0 - zoom * 0.22 * float(i) / 23.0; col += texture2D(tDiffuse, c + dir * s); } col /= 24.0; }
      else { // unsharp mask: crisper edges and texture on every object
        col = texture2D(tDiffuse, vUv);
        vec3 blur = (texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)).rgb
                   + texture2D(tDiffuse, vUv + vec2(0.0, texel.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, texel.y)).rgb) * 0.25;
        col.rgb = max(col.rgb + clamp(col.rgb - blur, -0.08, 0.08) * sharp, 0.0); }
      { // HDR look: local tone mapping. A wide blurred luminance is the base layer (compressed, so shadows open up and highlights hold), the detail ratio is boosted.
        float L0 = dot(col.rgb, vec3(0.299, 0.587, 0.114)); float Lb = 0.0;
        for (int i = 0; i < 20; i++) { float a = float(i) * 2.39996; float r = 0.25 + 0.75 * sqrt(float(i) / 20.0); vec2 o = vec2(cos(a), sin(a)) * r * 46.0 * texel; Lb += min(dot(texture2D(tDiffuse, vUv + o).rgb, vec3(0.299, 0.587, 0.114)), 3.0); }
        Lb = max(Lb / 20.0, 0.015);
        float Lc = pow(Lb / 0.30, 0.66) * 0.30; float det = pow(clamp(L0 / Lb, 0.05, 4.0), 1.22);
        col.rgb *= mix(clamp(Lc * det / max(L0, 1e-4), 0.25, 3.2), 1.0, smoothstep(1.5, 4.0, L0)); }
      vec2 d = dir * vec2(1.0, 1.35);
      float v = smoothstep(0.85, 0.25, length(d)); col.rgb *= mix(1.0 - amount, 1.0, v);
      float l = dot(col.rgb, vec3(0.299, 0.587, 0.114));
      col.rgb = mix(vec3(l), col.rgb, 1.04 + 0.2 * smoothstep(0.1, 0.5, l));                     // rich, clear colour
      col.rgb = max((col.rgb - 0.18) * 1.06 + 0.18, 0.0);                    // local tone mapping already carries the contrast
      col.rgb *= mix(vec3(1.0, 1.0, 1.0), vec3(1.03, 1.0, 0.96), smoothstep(0.2, 0.8, l)); // cool shadows, warm highlights
      gl_FragColor = col; }`,
};

const TZ = 0.15; // radial zoom blur peaks right at the surface hand-off

// HDR10 output: scene-linear Rec.709 -> Rec.2020 -> PQ (SMPTE ST 2084). 1.0 in the scene is diffuse white = 203 nits; the sun and glints run far above it.
const HDRPQ = {
  uniforms: {tDiffuse: {value: null}, tN: {value: 0}},
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float tN; varying vec2 vUv;
    vec3 pq(vec3 y){ vec3 p = pow(max(y, 0.0), vec3(0.1593017578125)); return pow((0.8359375 + 18.8515625 * p) / (1.0 + 18.6875 * p), vec3(78.84375)); }
    void main(){
      vec3 c = max(texture2D(tDiffuse, vUv).rgb, 0.0);
      c = c / (1.0 + max(c - 3.0, 0.0) / 5.0);                                     // soft shoulder: about 1000 nits at most
      mat3 M = mat3(0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0114, 0.8956);   // Rec.709 -> Rec.2020 (column-major)
      vec3 y = M * c * (203.0 / 10000.0);
      vec3 e = pq(y);
      float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + tN * 17.0) * 43758.5453);
      gl_FragColor = vec4(e + (n - 0.5) / 255.0, 1.0); }`,
};

function Scene({t, hdr}) {
  const {gl, camera, size} = useThree();
  const W = useMemo(() => buildWorld(), []);
  const plan = useMemo(() => shotPlan(W.A, W.SC), [W]);
  const tRef = useRef(t); tRef.current = t;
  const post = useMemo(() => {
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.18;
    gl.setPixelRatio(1);
    const rt = new THREE.WebGLRenderTarget(size.width, size.height, {type: THREE.HalfFloatType, samples: 4});
    const composer = new EffectComposer(gl, rt);
    composer.addPass(new RenderPass(W.scene, camera));
    const bokeh = new BokehPass(W.scene, camera, {focus: 8, aperture: 0.02, maxblur: 0.008});
    bokeh.materialBokeh.fragmentShader = DOF_FRAG; bokeh.materialBokeh.needsUpdate = true;
    bokeh.materialDepth.side = THREE.DoubleSide; // flat 2D characters must write depth from both sides
    // read a real depth texture (the packed half-float depth of BokehPass gave wrong distances -> blurry subjects)
    bokeh.renderTargetDepth.dispose();
    const dtex = new THREE.DepthTexture(size.width, size.height); dtex.type = THREE.UnsignedIntType;
    bokeh.renderTargetDepth = new THREE.WebGLRenderTarget(size.width, size.height, {depthTexture: dtex, depthBuffer: true});
    bokeh.uniforms.tDepth.value = dtex;
    // fat ink lines (instanced) draw garbage quads under the depth override material: hide them for the depth pass
    const lines = []; W.scene.traverse((o) => { if (o.isLineSegments2) lines.push(o); });
    const bokehRender = bokeh.render.bind(bokeh);
    // character mask: scene in black (for occlusion), then characters (layer 1) in white
    const maskRT = new THREE.WebGLRenderTarget(size.width, size.height, {depthBuffer: true});
    const black = new THREE.MeshBasicMaterial({color: 0x000000, side: THREE.DoubleSide, fog: false});
    const white = new THREE.MeshBasicMaterial({color: 0xffffff, side: THREE.DoubleSide, fog: false, depthFunc: THREE.LessEqualDepth});
    bokeh.uniforms.tMask = {value: maskRT.texture};
    const renderMask = (renderer) => {
      const bg = W.scene.background, ac = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
      W.scene.background = null; renderer.setRenderTarget(maskRT); renderer.setClearColor(0x000000, 1); renderer.clear();
      W.scene.overrideMaterial = black; camera.layers.set(0); renderer.render(W.scene, camera);
      renderer.autoClear = false; W.scene.overrideMaterial = white; camera.layers.set(1); renderer.render(W.scene, camera);
      renderer.autoClear = ac; W.scene.overrideMaterial = null; camera.layers.set(0); W.scene.background = bg;
      renderer.setClearColor(cc, ca);
    };
    bokeh.render = (renderer, ...rest) => { lines.forEach((o) => { o.visible = false; }); renderMask(renderer); bokehRender(renderer, ...rest); lines.forEach((o) => { o.visible = true; }); };
    composer.addPass(bokeh);
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(size.width / 2, size.height / 2), 0.34, 0.65, 0.9)); // sun glow on highlights
    const fin = new ShaderPass(Finish); fin.uniforms.tMask.value = maskRT.texture; fin.uniforms.texel.value = [1 / size.width, 1 / size.height]; composer.addPass(fin);
    const hp = new ShaderPass(HDRPQ); if (hdr) composer.addPass(hp); else composer.addPass(new OutputPass());
    composer.setPixelRatio(1);
    composer.setSize(size.width, size.height);
    // sky light + reflections for the physically based world: one environment map per location
    const pmrem = new THREE.PMREMGenerator(gl);
    const envs = LOOK.map((L, i) => {
      const es = new THREE.Scene();
      es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({side: THREE.BackSide,
        uniforms: {top: {value: new THREE.Color(L.sky).lerp(new THREE.Color(L.skyBot), 0.88)}, hor: {value: new THREE.Color(L.skyBot)}, gnd: {value: new THREE.Color(L.hemiG)}},
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 gnd; varying vec3 vP; void main(){ vec3 c = vP.y > 0.0 ? mix(hor, top, smoothstep(0.0, 0.6, vP.y)) : mix(hor, gnd, smoothstep(0.0, 0.25, -vP.y)); gl_FragColor = vec4(c, 1.0); }'})));
      const sun = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 8), new THREE.MeshBasicMaterial({color: new THREE.Color(L.key).multiplyScalar(6)}));
      sun.position.set(-24, 30, 24); es.add(sun);
      const tx = pmrem.fromScene(es, 0.02).texture; return tx;
    });
    pmrem.dispose();
    return {composer, bokeh, fin, envs, hp};
  }, [gl, camera, size.width, size.height, hdr]);

  useFrame(() => {
    const t = tRef.current;
    const si = shotAt(t); const s = plan[si];
    let p, l, roll = 0;
    const t0 = SHOT_T[si], t1 = SHOT_T[si + 1];
    const n = s.T.length;
    // fly between neighbouring locations: rest at the last hold, crane up and back (a wide reveal), glide over, settle at the first hold
    const flyA = s.flyOut ? s : s.flyIn ? plan[si - 1] : null, flyB = s.flyOut ? plan[si + 1] : s.flyIn ? s : null;
    const fa = flyA && flyA.T[flyA.T.length - 2] + flyA.H[flyA.T.length - 2], fb = flyB && flyB.T[1];
    if (flyA && t > fa && t < fb) {
      const x = (t - fa) / (fb - fa), e = x * x * x * (x * (6 * x - 15) + 10);            // smootherstep: leaves and arrives at rest
      const P0 = flyA.pc.getPoint((flyA.T.length - 2) / (flyA.T.length - 1)), P3 = flyB.pc.getPoint(1 / (flyB.T.length - 1));
      const L0 = flyA.lc.getPoint((flyA.T.length - 2) / (flyA.T.length - 1)), L3 = flyB.lc.getPoint(1 / (flyB.T.length - 1));
      const lift = new THREE.Vector3(-10, 34, 46), P1 = P0.clone().add(lift), P2 = P3.clone().add(lift);
      const bz = (a, b2, c, d, u) => a.clone().multiplyScalar((1 - u) ** 3).addScaledVector(b2, 3 * (1 - u) ** 2 * u).addScaledVector(c, 3 * (1 - u) * u * u).addScaledVector(d, u ** 3);
      p = bz(P0, P1, P2, P3, e); const xl = Math.min(1, Math.max(0, (x - 0.12) / 0.6)), el = xl * xl * (3 - 2 * xl); l = L0.clone().lerp(L3, el); l.y += Math.sin(Math.PI * Math.min(1, x / 0.8)) * 14; // look up over the cliff, then turn to the next scene l.y -= Math.sin(Math.PI * e) * 1.5;
      roll = 0;
    } else if (s.diveIn && t < s.T[1]) {               // out of the opening surface, decelerating to rest at the first hold
      const q = diveAt(s.diveIn, 1 - (t - t0) / (s.T[1] - t0), s.T[1] - t0); p = q.p; l = q.l; roll = s.R[1] * (t - t0) / (s.T[1] - t0);
    } else if (s.diveOut && t > s.T[n - 2] + s.H[n - 2]) { // from the last hold straight into the surface, always accelerating
      const a = s.T[n - 2] + s.H[n - 2];
      const q = diveAt(s.diveOut, (t - a) / (t1 - a), t1 - a); p = q.p; l = q.l; roll = s.R[n - 2] * (1 - (t - a) / (t1 - a));
    } else {
      const u = pathU(s, t);
      p = s.pc.getPoint(u); l = s.lc.getPoint(u);
      const seg = u * (s.R.length - 1), i0 = Math.min(Math.floor(seg), s.R.length - 2), f = seg - i0;
      roll = s.R[i0] + (s.R[i0 + 1] - s.R[i0]) * (f * f * (3 - 2 * f));
      // never a dead camera: while holding, the camera breathes - slow sway, a slight push in and back, a small tilt.
      // The envelope sin^2 starts and ends with zero speed, so it joins the moves without a jolt.
      for (let i = 0; i < s.T.length; i++) {
        const a = s.T[i], hd = s.H[i]; if (!hd || t < a || t > a + hd) continue;
        const x = (t - a) / hd, env = Math.sin(Math.PI * x) ** 2, tt = t - a;
        const fwd = l.clone().sub(p); const dist = fwd.length(); fwd.normalize();
        const side = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
        const amp = Math.min(0.12, 0.025 * dist);
        p.addScaledVector(side, env * amp * Math.sin(tt * 1.7 + i))
          .addScaledVector(new THREE.Vector3(0, 1, 0), env * amp * 0.5 * Math.sin(tt * 2.3 + 1.3 * i))
          .addScaledVector(fwd, env * Math.min(0.35, 0.06 * dist));
        l.addScaledVector(side, env * amp * 0.4 * Math.sin(tt * 1.3 + 2 * i));
        roll += env * 0.006 * Math.sin(tt * 1.1 + i);
      }
    }
    const fov = 80; let zoom = 0;
    for (const [ci, c] of SHOT_T.slice(1, -1).entries()) { if (plan[ci].flyOut) continue; const d = Math.abs(t - c); if (d < TZ) zoom = Math.max(zoom, 0.8 * (1 - d / TZ)); }
    camera.position.copy(p); camera.up.set(0, 1, 0); camera.lookAt(l); camera.rotateZ(roll);
    camera.fov = fov; camera.near = 0.25; camera.far = 1800; camera.updateProjectionMatrix();
    // per-location look
    let L = LOOK[s.loc]; let envI = 0.9;
    const blend = (L0, L1, k) => { const c = (x, y) => '#' + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString();
      return {key: c(L0.key, L1.key), ki: L0.ki + (L1.ki - L0.ki) * k, sky: c(L0.sky, L1.sky), skyBot: c(L0.skyBot, L1.skyBot), fog: c(L0.fog, L1.fog),
        hemiS: c(L0.hemiS, L1.hemiS), hemiG: c(L0.hemiG, L1.hemiG), hi: L0.hi + (L1.hi - L0.hi) * k, near: L0.near + (L1.near - L0.near) * k, far: L0.far + (L1.far - L0.far) * k}; };
    const mood = W.mood ? W.mood(t) : {storm: 0, dawn: 0};
    if (mood.storm > 0.001) { L = blend(L, STORM, mood.storm); envI = 0.9 - 0.45 * mood.storm; }
    if (mood.dawn > 0.001) { L = blend(L, W.DAWN, mood.dawn); envI = envI - 0.3 * mood.dawn; }
    W.scene.environment = post.envs[s.loc]; W.scene.environmentIntensity = envI;
    W.scene.fog.color.set(L.fog); W.scene.fog.near = L.near; W.scene.fog.far = L.far;
    W.sky.material.uniforms.top.value.set(L.sky); W.sky.material.uniforms.bot.value.set(L.skyBot);
    W.sky.position.copy(camera.position);
    const inK = W.inside ? W.inside(camera.position) : 0; // inside the temple: the daylight outside does not reach in
    W.scene.environmentIntensity = envI * (1 - 0.85 * inK);
    W.hemi.color.set(L.hemiS); W.hemi.groundColor.set(L.hemiG); W.hemi.intensity = L.hi * 0.45 * (1 - 0.85 * inK); // most fill now comes from the sky environment
    W.key.color.set(L.key); W.key.intensity = L.ki * (1 - 0.9 * inK);
    // the sun's shadow box follows what the camera looks at and grows with the view (sharp close, complete wide)
    const want = Math.min(110, Math.max(14, p.distanceTo(l) * 0.75)), ext = [14, 24, 40, 70, 110].find((e) => e >= want) || 110; // stepped, so the shadow map does not swim
    const texel = (2 * ext) / 4096, snap = (v) => Math.round(v / (texel * 8)) * texel * 8;
    const C0 = [snap(l.x), snap(l.y - 2), snap(l.z)];
    const SC = W.key.shadow.camera; if (SC.right !== ext) { SC.left = SC.bottom = -ext; SC.right = SC.top = ext; SC.updateProjectionMatrix(); }
    W.key.target.position.set(C0[0], C0[1], C0[2]);
    const sd = W.sunDir ? W.sunDir(t) : [-60, 95, 55];
    W.key.position.set(C0[0] + sd[0], C0[1] + sd[1], C0[2] + sd[2]);
    W.key.target.updateMatrixWorld();
    for (const fn of W.anim) fn(t, camera.position);
    for (const c of W.chars) c.update(t, camera.position);
    for (const fn of (W.post || [])) fn(t, camera.position);
    const k = size.height / 1920;
    for (const m of lineMats) { m.resolution.set(size.width, size.height); if (m._base === undefined) m._base = m.linewidth; m.linewidth = m._base * k * 1.15 * WORLD_INK; }
    const U = post.bokeh.uniforms;
    U.focus.value = p.distanceTo(l);
    U.aperture.value = 0.016; U.maxblur.value = 0.004;
    U.aspect.value = size.width / size.height;
    post.fin.uniforms.zoom.value = zoom; post.hp.uniforms.tN.value = t;
    post.composer.render();
  }, 1);
  return null;
}

export const Sample = ({hdr = true}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const t = frame / FPS;
  return (
    <AbsoluteFill style={{backgroundColor: '#f3ead6'}}>
      <ThreeCanvas width={width} height={height} camera={{fov: 80, near: 0.1, far: 600, position: [0, 5, 10]}}
        gl={{antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'}} dpr={1}>
        <Scene t={t} hdr={hdr} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
