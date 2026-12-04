import React, {useMemo, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {BokehPass} from 'three/examples/jsm/postprocessing/BokehPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {buildWorld, shotPlan, shotAt, LOOK, LOC} from './world.js';
import {lineMats} from './kit.js';
import {CUTS, FPS, warpU} from './timing.js';

const Vignette = {
  uniforms: {tDiffuse: {value: null}, amount: {value: 0.32}},
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float amount; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = (vUv - 0.5) * vec2(1.0, 1.35);
      float v = smoothstep(0.85, 0.25, length(d)); c.rgb *= mix(1.0 - amount, 1.0, v);
      c.rgb = mix(c.rgb, c.rgb * vec3(1.03, 1.0, 0.95), 0.6); gl_FragColor = c; }`,
};

function Scene({t}) {
  const {gl, camera, size} = useThree();
  const W = useMemo(() => buildWorld(), []);
  const plan = useMemo(() => shotPlan(), []);
  const tRef = useRef(t); tRef.current = t;
  const post = useMemo(() => {
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.setPixelRatio(1);
    const rt = new THREE.WebGLRenderTarget(size.width, size.height, {type: THREE.HalfFloatType, samples: 4});
    const composer = new EffectComposer(gl, rt);
    composer.addPass(new RenderPass(W.scene, camera));
    const bokeh = new BokehPass(W.scene, camera, {focus: 8, aperture: 0.004, maxblur: 0.006});
    composer.addPass(bokeh);
    composer.addPass(new ShaderPass(Vignette));
    composer.addPass(new OutputPass());
    composer.setPixelRatio(1);
    composer.setSize(size.width, size.height);
    return {composer, bokeh};
  }, [gl, camera, size.width, size.height]);

  useFrame(() => {
    const t = tRef.current;
    const si = shotAt(t); const s = plan[si];
    const u = warpU(s.T, t);
    const p = s.pc.getPoint(u), l = s.lc.getPoint(u);
    camera.position.copy(p); camera.lookAt(l);
    camera.fov = 80; camera.near = 0.1; camera.far = 900; camera.updateProjectionMatrix();
    // per-location look
    const L = LOOK[si];
    W.scene.fog.color.set(L.fog); W.scene.fog.near = L.near; W.scene.fog.far = L.far;
    W.sky.material.uniforms.top.value.set(L.sky); W.sky.material.uniforms.bot.value.set(L.skyBot);
    W.sky.position.copy(camera.position);
    W.hemi.color.set(L.hemiS); W.hemi.groundColor.set(L.hemiG); W.hemi.intensity = L.hi;
    W.key.color.set(L.key); W.key.intensity = L.ki;
    const cx = LOC[s.loc];
    W.key.target.position.set(cx + 1, 0, 0);
    W.key.position.set(cx + 1 - 12, 18, 12);
    W.key.target.updateMatrixWorld();
    // animation driven by the frame time
    for (const f of W.anim) f(t, camera.position);
    for (const c of W.chars) c.update(t, camera.position);
    // ink line width scales with output height (stills at half scale stay consistent)
    const k = size.height / 1920;
    for (const m of lineMats) { m.resolution.set(size.width, size.height); if (m._base === undefined) m._base = m.linewidth; m.linewidth = m._base * k * 1.15; }
    // depth of field focused at the look-at distance
    const u2 = post.bokeh.uniforms;
    u2.focus.value = p.distanceTo(l);
    u2.aperture.value = 0.0035 / Math.max(1, p.distanceTo(l) / 6);
    u2.maxblur.value = 0.007;
    post.composer.render();
  }, 1);
  return null;
}

const CREAM = '#f3ead6';
function dipOpacity(t) {
  let o = 0;
  for (const c of CUTS.slice(1, -1)) { const d = Math.abs(t - c); if (d < 0.2) o = Math.max(o, 1 - d / 0.2); }
  if (t > CUTS[CUTS.length - 1] - 0.35) o = Math.max(o, (t - (CUTS[CUTS.length - 1] - 0.35)) / 0.35 * 0.0);
  return o;
}

export const Sample = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const t = frame / FPS;
  return (
    <AbsoluteFill style={{backgroundColor: CREAM}}>
      <ThreeCanvas width={width} height={height} camera={{fov: 80, near: 0.1, far: 900, position: [0, 5, 10]}}
        gl={{antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'}} dpr={1}>
        <Scene t={t} />
      </ThreeCanvas>
      <AbsoluteFill style={{backgroundColor: CREAM, opacity: dipOpacity(t)}} />
    </AbsoluteFill>
  );
};
