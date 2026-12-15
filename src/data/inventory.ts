import { arcSamples, outline, rowBlocks, rowDepth, rowHeight, ROW_DEPTH, SECTORS, type Point, type SectorId } from '../model/layout.ts';

export interface Seat {
  id: string;
  sector: SectorId;
  row: number;
  number: number;
  block: number;
  angle: number;
  position: Point;
  yaw: number;
  price: number;
  available: boolean;
}

export const INVENTORY = new Map(SECTORS.map((sector, sectorIndex) => {
  const seats: Seat[] = [];
  for (let row = 0; row < sector.rows; row++) {
    const level = sector.first + row;
    const depth = rowDepth(level) + ROW_DEPTH * .65;
    const height = rowHeight(level);
    let number = 0;
    for (const [block, arc] of rowBlocks(sector, row).entries()) {
      const { length, samples } = arcSamples(arc, depth, height);
      const count = Math.floor(length / .62);
      let segment = 1;
      for (let i = 0; i < count; i++) {
        const d = (i + .5) * length / count;
        while (samples[segment].distance < d) segment++;
        const a = samples[segment - 1], b = samples[segment];
        const angle = a.angle + (b.angle - a.angle) * (d - a.distance) / (b.distance - a.distance);
        const position = outline(angle, depth, height);
        const inner = outline(angle, depth - 2, height);
        number++;
        const hash = Math.imul(number + row * 223 + sectorIndex * 7013, 0x9e3779b9);
        seats.push({
          id: [sector.code, String(row + 1).padStart(2, '0'), String(number).padStart(3, '0')].join('-'),
          sector: sector.id, row: row + 1, number, block, angle, position,
          yaw: Math.atan2(inner[0] - position[0], inner[2] - position[2]),
          price: sector.price, available: (hash >>> 16) % 100 > 15,
        });
      }
    }
  }
  return [sector.id, seats] as const;
}));
export const TOTAL_SEATS = [...INVENTORY.values()].reduce((total, seats) => total + seats.length, 0);
export const SEATS_BY_ID = new Map([...INVENTORY.values()].flat().map(seat => [seat.id, seat]));

export function findSeat(query: string) {
  const parts = query.trim().toUpperCase().match(/^([A-Z]{2})[\s-]+(\d{1,2})[\s-]+(\d{1,3})$/);
  if (!parts) return undefined;
  return SEATS_BY_ID.get([parts[1], parts[2].padStart(2, '0'), parts[3].padStart(3, '0')].join('-'));
}
