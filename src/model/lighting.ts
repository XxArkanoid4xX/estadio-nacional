import * as T from 'three';
import { MeshBatch, metal } from './mesh.ts';
import { PLAZA } from './layout.ts';
export type LightingMode = 'day' | 'night';

export function createLighting(shadows: boolean) {
  const group = new T.Group(), posts = new MeshBatch(), lights = new MeshBatch();
  const sky = new T.HemisphereLight(0xe5eeff, 0x817c6a, 2);
  const sun = new T.DirectionalLight(0xffefd7, 2.25);
  sun.position.set(-96, 118, -50);
  sun.castShadow = shadows;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -148, right: 148, top: 147, bottom: -147, near: 1, far: 390 });
  sun.shadow.bias = -.00035;
  sun.shadow.normalBias = .23;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  const lenses = new T.MeshStandardMaterial({ vertexColors: true, color: '#e7e9ef', emissive: '#ebf3ff', roughness: .48 });

  const spots: T.SpotLight[] = [];
  for (const [x, z] of [[-72, -111], [75, -110], [74, 111], [-74, 110]]) {
    const heading = Math.atan2(-x, -z);
    const s = Math.sin(heading), c = Math.cos(heading);
    const top = 52.8;
    posts.box([x, PLAZA + .22, z], [4.0, .71, 3.7], '#7f8890', heading);
    const shaft = new T.Mesh(new T.CylinderGeometry(.64, 1.26, top - PLAZA, 14), new T.MeshStandardMaterial({ color: '#dadcd7', roughness: .72 }));
    shaft.position.set(x, (top + PLAZA) / 2, z);
    shaft.castShadow = true;
    group.add(shaft);
    posts.box([x, top + .53, z], [7.43, 1.15, 2.4], '#b09b66', heading);
    posts.box([x + s * .18, top + 2.48, z + c * .18], [7.27, 4.23, .84], '#5c646b', heading);
    posts.box([x, top + 4.77, z], [7.41, .20, .68], '#b4a87d', heading);
    for (let row = 0; row < 5; row++) {
      for (let column = 0; column < 8; column++) {
        const horizontal = (column - 3.5) * .81;
        const rows = (row - 2) * .75;
        lights.box([x + horizontal * c + s * .73, top + 2.51 + rows, z - horizontal * s + c * .73],
          [.59, .56, .24], '#e6e7ed', heading);
      }
    }
    const spot = new T.SpotLight(0xd8e7ff, 0, 315, .69, .81, 1.34);
    spot.position.set(x, top + 2, z);
    spot.target.position.set(Math.sign(x) * 10, .6, Math.sign(z) * 28);
    group.add(spot, spot.target);
    spots.push(spot);
  }
  group.add(posts.mesh(metal), lights.mesh(lenses, false), sky, sun, sun.target);
  function setMode(mode: LightingMode) {
    const night = mode === 'night';
    sky.color.set(night ? '#c0d0ff' : '#e5eeff');
    sky.groundColor.set(night ? '#475573' : '#817c6a');
    sky.intensity = night ? .83 : 2.05;
    sun.intensity = night ? .34 : 2.11;
    sun.color.set(night ? '#aab9e6' : '#fff0da');
    lenses.emissiveIntensity = night ? 3.3 : 0;
    for (const spot of spots) spot.intensity = night ? 690 : 0;
  }
  setMode('day');
  return { group, setMode };
}
