import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {makeCharacter, ACT} from './char.js';
import {initMats} from './kit.js';
const LIST = (globalThis.__LIST) || ['dig', 'pick', 'ram', 'sledge', 'bucket', 'pour', 'push', 'hold', 'explain', 'draw', 'chalk', 'look', 'wave', 'cheer'];
function Scene({t, group}) {
  const {camera} = useThree();
  const W = useMemo(() => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xbfe0f5);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.MeshBasicMaterial({color: '#9aa57a'})); g.rotation.x = -Math.PI / 2; scene.add(g);
    const names = LIST.slice(group * 5, group * 5 + 5); const chars = [];
    names.forEach((n, i) => { const c = makeCharacter({seed: 3 + i, jacket: ['#c96b3c', '#4f6f8a', '#7a6a52', '#2f8a8a', '#8a4a5a'][i], hat: ['cap', 'bowler', 'beret', 'straw', 'helmet'][i], beard: i === 1 ? '#4a3a2a' : null, action: n});
      c.root.position.set(i * 1.5 - 3, 0, 0); c.state.target = new THREE.Vector3(1000, 0, 0); scene.add(c.root); chars.push(c); });
    return {scene, chars};
  }, []);
  useFrame(() => { camera.position.set(0, 1.0, 4.6); camera.lookAt(0, 1.0, 0); camera.fov = 50; camera.updateProjectionMatrix(); W.chars.forEach((c) => c.update(t, camera.position)); });
  return <primitive object={W.scene} />;
}
export const CharTest = () => {
  const f = useCurrentFrame(); const {width, height} = useVideoConfig();
  return <AbsoluteFill><ThreeCanvas width={width} height={height} camera={{fov: 50, near: 0.1, far: 200, position: [0, 1, 7]}} gl={{antialias: true, preserveDrawingBuffer: true}} dpr={1}><Scene t={f / 30} group={0} /></ThreeCanvas></AbsoluteFill>;
};
export const CharTest2 = () => {
  const f = useCurrentFrame(); const {width, height} = useVideoConfig();
  return <AbsoluteFill><ThreeCanvas width={width} height={height} camera={{fov: 50, near: 0.1, far: 200, position: [0, 1, 7]}} gl={{antialias: true, preserveDrawingBuffer: true}} dpr={1}><Scene t={f / 30} group={1} /></ThreeCanvas></AbsoluteFill>;
};
export const CharTest3 = () => {
  const f = useCurrentFrame(); const {width, height} = useVideoConfig();
  return <AbsoluteFill><ThreeCanvas width={width} height={height} camera={{fov: 50, near: 0.1, far: 200, position: [0, 1, 7]}} gl={{antialias: true, preserveDrawingBuffer: true}} dpr={1}><Scene t={f / 30} group={2} /></ThreeCanvas></AbsoluteFill>;
};
