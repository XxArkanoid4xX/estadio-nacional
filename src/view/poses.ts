import type { Seat } from '../data/inventory.ts';
import { outline, rowDepth, rowHeight, SECTOR_BY_ID, type Point, type SectorId } from '../model/layout.ts';
export type ViewMode = 'overview' | 'aerial' | 'sector' | 'location' | 'seat';
export interface Pose { position: Point; target: Point }

export function seatPose(seat: Seat): Pose {
  const [x, y, z] = seat.position;
  return { position: [x + Math.sin(seat.yaw) * .15, y + 1.17, z + Math.cos(seat.yaw) * .15], target: [0, .35, 0] };
}

export function sectorCenter(id: SectorId): Point {
  const sector = SECTOR_BY_ID.get(id)!;
  const level = sector.id === 'pacifico' ? 10 : sector.first + Math.floor(sector.rows * .55);
  const angle = (sector.arc[0] + sector.arc[1]) / 2;
  return outline(angle, rowDepth(level), rowHeight(level));
}
export function viewPose(mode: ViewMode, aspect: number, sector: SectorId | null, seat: Seat | null): Pose {
  if (mode === 'seat' && seat) return seatPose(seat);
  const narrow = aspect < 1.07 ? Math.max(1, 1.22 / Math.max(.55, aspect)) : 1;
  if (mode === 'aerial') return { position: [0, 432 * Math.max(1, .82 / Math.max(.55, aspect)), .5], target: [0, 5, 0] };
  if (mode === 'location' && seat) {
    const [x, y, z] = seat.position;
    return { position: [x + Math.sin(seat.yaw) * 11 * narrow, y + 10 * narrow, z + Math.cos(seat.yaw) * 11 * narrow], target: [x, y + .43, z] };
  }
  if (mode === 'sector' && sector) {
    const [x, y, z] = sectorCenter(sector);
    const radius = Math.hypot(x, z);
    const distance = (sector === 'marquesina' ? 72 : 102) * narrow;
    const height = (sector === 'marquesina' ? 13 : 48) * narrow;
    return { position: [x - x / radius * distance, y + height, z - z / radius * distance], target: [x, y, z] };
  }
  return { position: [171 * narrow, 154 * narrow, -220 * narrow], target: [9, 2.7, -14] };
}
