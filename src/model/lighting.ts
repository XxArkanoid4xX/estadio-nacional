import * as T from 'three';
import { MeshBatch, metal } from './mesh.ts';
import { PLAZA } from './layout.ts';
import { artificialPower, type SolarReading } from './solar.ts';
export type LightingMode = 'day' | 'night';

export function createLighting(shadows: boolean) {
  const group = new T.Group(), posts = new MeshBatch(), lights = new MeshBatch();
  const sky = new T.HemisphereLight(0xe5eeff, 0x817c6a, 2);
  const sun = new T.DirectionalLight(0xffefd7, 2.25);
  sun.position.set(-96, 118, -50);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(shadows ? 2048 : 1024);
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
    const spot = new T.SpotLight(0xe7eeff, 0, 315, .70, .93, 1.25);
    spot.position.set(x, top + 2, z);
    spot.target.position.set(-Math.sign(x) * 12, 0, Math.sign(z) * 37);
    spot.castShadow = x * z > 0;
    if (spot.castShadow) {
      spot.shadow.mapSize.setScalar(shadows ? 1024 : 512);
      spot.shadow.camera.near = 6;
      spot.shadow.camera.far = 190;
      spot.shadow.normalBias = .16;
      spot.shadow.bias = -.00027;
      spot.shadow.intensity = .64;
    }
    group.add(spot, spot.target);
    spots.push(spot);
  }
  group.add(posts.mesh(metal), lights.mesh(lenses, false), sky, sun, sun.target);
  function setMode(mode: LightingMode, light?: SolarReading) {
    const power = light ? artificialPower(light.altitude) : mode === 'night' ? 1 : 0;
    const daylight = light ? T.MathUtils.smoothstep(light.altitude, -7, 14) : 1 - power;
    sky.color.set('#afbfe4').lerp(new T.Color('#e5eeff'), daylight);
    sky.groundColor.set('#5f6576').lerp(new T.Color('#817c6a'), daylight);
    sky.intensity = T.MathUtils.lerp(1.14, 2.05, daylight);
    if (light) sun.position.set(...light.direction).multiplyScalar(213);
    else sun.position.set(-96, 118, -50);
    sun.visible = light ? light.altitude > 0 : mode === 'day';
    sun.intensity = light ? 2.8 * Math.pow(Math.max(0, light.direction[1]), .52) : 2.11;
    sun.color.set(light && light.altitude < 15 ? '#ffd7b5' : '#fff0da');
    sun.shadow.needsUpdate = sun.visible;
    lenses.emissiveIntensity = 3.3 * power;
    for (const spot of spots) {
      spot.visible = power > .002;
      spot.intensity = (spot.castShadow ? 1280 : 1030) * power;
    }
  }
  setMode('day');
  return { group, setMode };
}
