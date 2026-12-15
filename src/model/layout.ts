export type Point = [number, number, number];
export type SectorId = 'pacifico' | 'marquesina' | 'andes' | 'norte' | 'sur';
export type Arc = [from: number, to: number];

export interface Sector {
  id: SectorId;
  name: string;
  code: string;
  side: string;
  kind: string;
  description: string;
  price: number;
  arc: Arc;
  first: number;
  rows: number;
  blocks: number;
}

export const FIELD = { width: 68, length: 105 } as const;
export const TRACK = { inside: 36.5, straight: 84.39, lane: 1.22, lanes: 8 } as const;
export const LEVELS = 40;
export const ROW_DEPTH = .78;
export const WALKWAY_AT = 13;
export const WALKWAY = 2.5;
export const PLAZA = 4.25;
export const MARQUESINA: Arc = [150, 210];
export const COVERED_FROM = 16;
export const MEMORY: Arc = [-83, -73];
export const MEMORY_ROWS = 11;

export const SECTORS: Sector[] = [
  { id: 'pacifico', name: 'Pacífico', code: 'PA', side: 'Poniente', kind: 'Tribuna', description: 'Lateral poniente. Incluye la zona baja y las tribunas a ambos lados de la marquesina.', price: 21000, arc: [132, 228], first: 0, rows: LEVELS, blocks: 12 },
  { id: 'marquesina', name: 'Marquesina', code: 'MQ', side: 'Poniente central', kind: 'Tribuna cubierta', description: 'Zona central de Pacífico bajo la cubierta histórica de hormigón.', price: 34000, arc: MARQUESINA, first: COVERED_FROM, rows: LEVELS - COVERED_FROM, blocks: 7 },
  { id: 'andes', name: 'Andes', code: 'AN', side: 'Oriente', kind: 'Tribuna', description: 'Lateral frente a Pacífico, con vista longitudinal a la pista y las dos cabeceras.', price: 15000, arc: [-48, 48], first: 0, rows: LEVELS, blocks: 12 },
  { id: 'norte', name: 'Galería Norte', code: 'GN', side: 'Norte', kind: 'Galería', description: 'Cabecera hacia avenida Grecia. La zona de memoria queda fuera del inventario.', price: 8500, arc: [-132, -48], first: 0, rows: LEVELS, blocks: 8 },
  { id: 'sur', name: 'Galería Sur', code: 'GS', side: 'Sur', kind: 'Galería', description: 'Cabecera junto al volumen histórico del marcador y la Plaza Obelisco.', price: 8500, arc: [48, 132], first: 0, rows: LEVELS, blocks: 8 },
];
export const SECTOR_BY_ID = new Map(SECTORS.map(sector => [sector.id, sector]));

export function outline(degrees: number, depth: number, y: number): Point {
  const angle = degrees * Math.PI / 180;
  const sine = Math.sin(angle);
  return [Math.cos(angle) * (55.6 + depth) * (1 + .128 * sine * sine), y, sine * (98 + depth * .91)];
}

export function rowDepth(level: number) {
  return level * ROW_DEPTH + (level >= WALKWAY_AT ? WALKWAY : 0);
}
export function rowHeight(level: number) {
  return .95 + Math.min(WALKWAY_AT, level) * .315 + Math.max(0, level - WALKWAY_AT) * .416 +
    (level >= WALKWAY_AT ? .28 : 0);
}
export const RIM = rowDepth(LEVELS - 1) + ROW_DEPTH;
export const TOP = rowHeight(LEVELS - 1);

export function sectorArcs(sector: Sector, level: number): Arc[] {
  if (sector.id === 'pacifico' && level >= COVERED_FROM) return [[sector.arc[0], MARQUESINA[0]], [MARQUESINA[1], sector.arc[1]]];
  if (sector.id === 'norte' && level < MEMORY_ROWS) return [[sector.arc[0], MEMORY[0]], [MEMORY[1], sector.arc[1]]];
  return [sector.arc];
}

export function rowBlocks(sector: Sector, localRow: number): Arc[] {
  const level = sector.first + localRow;
  const parts: Arc[] = [];
  for (const [start, stop] of sectorArcs(sector, level)) {
    const total = stop - start;
    const count = Math.max(1, Math.round(sector.blocks * total / (sector.arc[1] - sector.arc[0])));
    for (let block = 0; block < count; block++) {
      const a = start + total * block / count;
      const b = start + total * (block + 1) / count;
      const stair = level < WALKWAY_AT ? .62 : .53;
      parts.push([a + stair, b - stair]);
    }
  }
  return parts;
}

export function arcSamples(arc: Arc, depth: number, height: number) {
  let length = 0;
  const samples = [{ angle: arc[0], distance: 0 }];
  let last = outline(arc[0], depth, height);
  for (let i = 1; i <= 16; i++) {
    const angle = arc[0] + (arc[1] - arc[0]) * i / 16;
    const next = outline(angle, depth, height);
    length += Math.hypot(next[0] - last[0], next[2] - last[2]);
    samples.push({ angle, distance: length });
    last = next;
  }
  return { length, samples };
}
