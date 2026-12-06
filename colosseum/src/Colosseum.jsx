import React, {useMemo, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {buildStory, FPS} from './story.js';

// Crisp grade: unsharp mask, local contrast (clarity), a gentle S-curve, rich saturation, warm highlights / cool shadows, light vignette.
const Blur = {
  uniforms: {tDiffuse: {value: null}, blur: {value: [0, 0]}},
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 blur; varying vec2 vUv;
    void main(){ vec3 a = vec3(0.0); float ws = 0.0; for (int i = 0; i < 11; i++) { float f = float(i) / 10.0 - 0.5; float w = 1.0 - abs(f) * 1.2; a += texture2D(tDiffuse, vUv + blur * f).rgb * w; ws += w; } gl_FragColor = vec4(a / ws, 1.0); }`,
};
const Grade = {
  uniforms: {tDiffuse: {value: null}, texel: {value: [1 / 1080, 1 / 1920]}},
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 texel; varying vec2 vUv;
    vec3 tap(vec2 o){ return texture2D(tDiffuse, vUv + o * texel).rgb; }
    void main(){
      vec3 c = tap(vec2(0.0));
      vec3 b1 = (tap(vec2(1.0,0.0)) + tap(vec2(-1.0,0.0)) + tap(vec2(0.0,1.0)) + tap(vec2(0.0,-1.0))) * 0.25;
      c += clamp(c - b1, -0.12, 0.12) * 1.15;                                  // fine sharpening
      vec3 b2 = vec3(0.0); for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996; float r = 6.0 + 9.0 * sqrt(float(i) / 12.0); b2 += tap(vec2(cos(a), sin(a)) * r); } b2 /= 12.0;
      c += clamp(c - b2, -0.1, 0.1) * 0.3;                                  // clarity: local contrast
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.16 + 0.12 * smoothstep(0.05, 0.5, l));              // saturation
      c = pow(max(c, 0.0), vec3(1.06));                                         // deeper midtones
      c = (c - 0.16) * 1.1 + 0.16;                                              // contrast around mid grey
      c *= mix(vec3(0.95, 0.98, 1.05), vec3(1.05, 1.0, 0.93), smoothstep(0.08, 0.7, l));
      vec2 d = (vUv - 0.5) * vec2(1.0, 1.25); c *= mix(0.86, 1.0, smoothstep(0.95, 0.3, length(d)));
      gl_FragColor = vec4(max(c, 0.0), 1.0); }`,
};

function Scene({t, dbg}) {
  const {gl, camera, size} = useThree();
  const S = useMemo(() => buildStory(), []);
  const tRef = useRef(t); tRef.current = t;
  const post = useMemo(() => {
    gl.localClippingEnabled = true; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; gl.setPixelRatio(1);
    const rt = new THREE.WebGLRenderTarget(size.width, size.height, {type: THREE.HalfFloatType, samples: 4});
    const composer = new EffectComposer(gl, rt);
    composer.addPass(new RenderPass(S.scene, camera));
    const bp = new ShaderPass(Blur); composer.addPass(bp);
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(size.width / 2, size.height / 2), 0.16, 0.6, 0.92));
    const gp = new ShaderPass(Grade); gp.uniforms.texel.value = [1 / size.width, 1 / size.height]; composer.addPass(gp);
    composer.addPass(new OutputPass()); composer.setPixelRatio(1); composer.setSize(size.width, size.height);
    // sky-lit environment for reflections
    const pm = new THREE.PMREMGenerator(gl); const es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({side: THREE.BackSide, vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vP; void main(){ vec3 sky = mix(vec3(0.62,0.66,0.7), vec3(0.2,0.42,0.9), smoothstep(0.0,0.8,vP.y)); vec3 gnd = vec3(0.7,0.55,0.35); gl_FragColor = vec4(vP.y > 0.0 ? sky : gnd, 1.0); }'})));
    const sun = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 8), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff0d0').multiplyScalar(8)})); sun.position.copy(S.W.SUN).multiplyScalar(40); es.add(sun);
    S.scene.environment = pm.fromScene(es, 0.02).texture; S.scene.environmentIntensity = 0.55; pm.dispose();
    return {composer, gp, bp};
  }, [gl, camera, size.width, size.height]);
  useFrame(() => {
    const t = tRef.current; const {p, l} = dbg ? {p: new THREE.Vector3(...dbg.p), l: new THREE.Vector3(...dbg.l)} : S.cameraAt(t);
    camera.position.copy(p); camera.up.set(0, 1, 0); camera.lookAt(l); camera.fov = 52; camera.near = 0.1; camera.far = 4000; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    S.update(t); S.bill(camera);
    { // motion blur: where a point in front of the camera moves on screen between the previous and next half-frame
      const h = 0.5 / FPS, c0 = S.cameraAt(t - h), c1 = S.cameraAt(t + h); const X = p.clone().lerp(l, 0.4); const mk = (c) => { const cm = new THREE.PerspectiveCamera(52, size.width / size.height, 0.1, 4000); cm.position.copy(c.p); cm.lookAt(c.l); cm.updateMatrixWorld(true); return X.clone().project(cm); };
      const a = mk(c0), b = mk(c1); let vx = (b.x - a.x) * 0.5 * 0.5, vy = (b.y - a.y) * 0.5 * 0.5; const m = Math.hypot(vx, vy); if (m > 0.05) { vx *= 0.05 / m; vy *= 0.05 / m; } post.bp.uniforms.blur.value = m < 0.0015 ? [0, 0] : [vx, vy]; }
    // the sun's shadow box follows the subject; wider when the camera is far away
    const d = p.distanceTo(l), ext = d > 200 ? 160 : d > 60 ? 80 : d > 25 ? 40 : 18; const sd = S.sunDir(t), K = S.W.key; const c = l.clone(); const tx = 4 * ext / 2048 * 2; c.x = Math.round(c.x / tx) * tx; c.z = Math.round(c.z / tx) * tx; c.y = l.y;
    const SCm = K.shadow.camera; if (SCm.right !== ext) { SCm.left = SCm.bottom = -ext; SCm.right = SCm.top = ext; SCm.updateProjectionMatrix(); }
    K.target.position.copy(c); K.position.copy(c).addScaledVector(sd, 250); K.shadow.camera.far = 600; K.target.updateMatrixWorld();
    S.W.sky.position.copy(camera.position);
    post.composer.render();
  }, 1);
  return null;
}

export const Colosseum = ({dbg = null}) => {
  const frame = useCurrentFrame(); const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#cfd8e0'}}>
      <ThreeCanvas width={width} height={height} camera={{fov: 52, near: 0.1, far: 4000, position: [0, 5, 10]}} gl={{antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'}} dpr={1}>
        <Scene t={frame / FPS} dbg={dbg} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
