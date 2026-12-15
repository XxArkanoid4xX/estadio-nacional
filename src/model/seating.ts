import * as T from 'three';
import { INVENTORY, type Seat } from '../data/inventory.ts';
import { SECTORS, type SectorId } from './layout.ts';
import { mergedBoxes } from './mesh.ts';

const colors = {
  red: [new T.Color('#a63842'), new T.Color('#ad3c47'), new T.Color('#b1424e')],
  blue: [new T.Color('#304e72'), new T.Color('#345577'), new T.Color('#395b80')],
  slate: [new T.Color('#71757d'), new T.Color('#777b82'), new T.Color('#7b7e86')],
  open: new T.Color('#62aee0'),
  busy: new T.Color('#52606f'),
  selected: new T.Color('#ffeb95'),
};

export function createSeating() {
  const group = new T.Group(), matrix = new T.Object3D();
  const material = new T.MeshStandardMaterial({ roughness: .79, metalness: .05 });
  const profile = new T.BoxGeometry(.44, .37, .105).translate(0, .57, -.165);
  const detailedChair = mergedBoxes([
    { size: [.44, .093, .406], position: [0, .425, .016] },
    { size: [.43, .39, .10], position: [0, .60, -.172], pitch: -.15 },
    { size: [.25, .42, .128], position: [0, .219, -.077] },
  ]);
  const sectors = SECTORS.map(sector => {
    const all = INVENTORY.get(sector.id)!;
    const overview = new T.InstancedMesh(profile, material, all.length);
    const detailed = new T.InstancedMesh(detailedChair, material, all.length);
    for (const [i, seat] of all.entries()) {
      matrix.position.set(...seat.position);
      matrix.rotation.y = seat.yaw;
      matrix.updateMatrix();
      overview.setMatrixAt(i, matrix.matrix);
      detailed.setMatrixAt(i, matrix.matrix);
      const neutral = sector.id === 'sur' && Math.abs(seat.angle - 90) < 12 && seat.row > 15;
      const palette = sector.id === 'marquesina' ? colors.blue : neutral ? colors.slate : colors.red;
      overview.setColorAt(i, palette[(seat.number * 7 + seat.row + seat.block * 13) % 3]);
      detailed.setColorAt(i, seat.available ? colors.open : colors.busy);
    }
    overview.receiveShadow = true;
    detailed.receiveShadow = true;
    detailed.visible = false;
    overview.computeBoundingSphere();
    detailed.computeBoundingSphere();
    group.add(overview, detailed);
    return { id: sector.id, all, overview, detailed };
  });

  let previousSector: SectorId | null = null;
  let previousSeat = -1;
  let previousLook = false;
  const natural = new T.Color();
  function setSelection(active: SectorId | null, seat: Seat | null, looking: boolean) {
    for (const entry of sectors) {
      const { id, all, overview, detailed } = entry;
      const activeHere = id === active;
      overview.visible = !activeHere;
      detailed.visible = activeHere;
      if (!activeHere) continue;
      const index = seat ? all.indexOf(seat) : -1;
      if (previousSector !== active || previousLook !== looking) {
        all.forEach((entry, i) => {
          if (looking) { overview.getColorAt(i, natural); detailed.setColorAt(i, natural); }
          else detailed.setColorAt(i, entry.available ? colors.open : colors.busy);
        });
      } else if (previousSeat >= 0 && !looking) {
        detailed.setColorAt(previousSeat, all[previousSeat].available ? colors.open : colors.busy);
      }
      if (index >= 0 && !looking) detailed.setColorAt(index, colors.selected);
      if (detailed.instanceColor) detailed.instanceColor.needsUpdate = true;
      previousSeat = index;
    }
    if (!active) previousSeat = -1;
    previousSector = active;
    previousLook = looking;
  }
  function pick(ray: T.Raycaster, sector: SectorId) {
    const entry = sectors.find(group => group.id === sector);
    if (!entry) return undefined;
    const hit = ray.intersectObject(entry.detailed, false)[0];
    return hit?.instanceId === undefined ? undefined : entry.all[hit.instanceId];
  }
  return { group, setSelection, pick };
}
