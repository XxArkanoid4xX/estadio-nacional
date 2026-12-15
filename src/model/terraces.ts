import * as T from 'three';
import { COVERED_FROM, LEVELS, MARQUESINA, MEMORY, MEMORY_ROWS, outline, RIM, ROW_DEPTH,
  rowDepth, rowHeight, rowBlocks, SECTORS, sectorArcs, TOP, WALKWAY_AT, WALKWAY, type Arc, type Sector } from './layout.ts';
import { MeshBatch, metal } from './mesh.ts';

export function terraceStrip(batch: MeshBatch, arc: Arc, d1: number, d2: number, y1: number, y2: number, color: string, step = 2) {
  const count = Math.ceil((arc[1] - arc[0]) / step);
  for (let i = 0; i < count; i++) {
    const a = T.MathUtils.lerp(arc[0], arc[1], i / count);
    const b = T.MathUtils.lerp(arc[0], arc[1], (i + 1) / count);
    batch.quad(outline(b, d1, y1), outline(a, d1, y1), outline(a, d2, y2), outline(b, d2, y2), color);
  }
}

function railing(batch: MeshBatch, arc: Arc, depth: number, base: number, height: number) {
  const count = Math.ceil((arc[1] - arc[0]) / 1.7);
  for (let i = 0; i < count; i++) {
    const a = T.MathUtils.lerp(arc[0], arc[1], i / count), b = T.MathUtils.lerp(arc[0], arc[1], (i + 1) / count);
    batch.beam(outline(a, depth, base), outline(a, depth, base + height), .026, '#747d7e');
    batch.beam(outline(a, depth, base + height), outline(b, depth, base + height), .026, '#636e71');
  }
}

export function buildTerraces() {
  const mass = new MeshBatch(), trim = new MeshBatch(), passage = new MeshBatch();
  const neutral = ['#aaa8a0', '#b6b4ac', '#bab7ad', '#aeaca6'];
  const full: Arc = [-132, 228];
  for (let level = 0; level < LEVELS; level++) {
    const height = rowHeight(level), depth = rowDepth(level);
    const below = level ? rowHeight(level - 1) : -.13;
    terraceStrip(mass, full, depth, depth + ROW_DEPTH + .008, height, height, neutral[level % 4], 2.4);
    terraceStrip(mass, full, depth, depth, below, height, level < 13 ? '#a1a19a' : '#969891', 2.4);
    if (level === WALKWAY_AT) {
      terraceStrip(mass, full, depth - WALKWAY, depth, below, below, '#8e948e', 2);
      for (let angle = -132; angle < 228; angle += 15) railing(trim, [angle + 1.4, angle + 13.6], depth - WALKWAY + .11, below, .84);
    }
    if (level < MEMORY_ROWS) {
      terraceStrip(mass, MEMORY, depth + .37, depth + .70, height + .26, height + .26, level % 2 ? '#6c5d51' : '#827565', .8);
      terraceStrip(mass, MEMORY, depth + .37, depth + .37, height, height + .26, '#514c46', .8);
    }
  }

  for (const sector of SECTORS) {
    for (let row = 0; row < sector.rows; row++) {
      const l = sector.first + row, d = rowDepth(l), h = rowHeight(l);
      for (const block of rowBlocks(sector, row)) {
        const start: Arc = [block[0] - .46, block[0] - .035];
        terraceStrip(trim, start, d + .075, d + .15, h + .019, h + .019, '#c9c4b3', 1);
        if (l % 3 === 1) {
          const t = block[0] - .47;
          trim.beam(outline(t, d + .4, h), outline(t, d + .4, h + .87), .029, '#686e6b');
          if (l + 2 < LEVELS && l !== WALKWAY_AT - 2)
            trim.beam(outline(t, d + .4, h + .87), outline(t, d + ROW_DEPTH * 2.9, h + 1.89), .027, '#858b88');
        }
      }
    }
  }

  for (let a = -125; a < 223; a += 12) {
    const d = rowDepth(WALKWAY_AT) + .70, floor = rowHeight(WALKWAY_AT) - .31;
    const point = outline(a, d, floor + .95);
    const outward = outline(a, d + 5, floor + .95);
    const yaw = Math.atan2(outward[0] - point[0], outward[2] - point[2]);
    passage.box(point, [2.4, 1.87, .35], '#3b4145', yaw);
    passage.box([point[0], point[1] + 1.03, point[2]], [2.99, .23, 1.02], '#d7d5cc', yaw);
  }
  terraceStrip(mass, full, -1.2, 0, -.1, -.1, '#737d7e');
  for (let a = -132; a < 228; a += 15) railing(trim, [a + .6, a + 14.4], -.22, .67, .85);
  railing(trim, full, RIM + .33, TOP + .16, .89);
  for (const boundary of [132, 228, -48, 48, ...MARQUESINA]) {
    const first = MARQUESINA.includes(boundary) ? COVERED_FROM : 0;
    for (let l = first; l < LEVELS - 1; l++) {
      const p = outline(boundary, rowDepth(l) + .65, rowHeight(l) + .8);
      trim.beam(p, outline(boundary, rowDepth(l + 1) + .65, rowHeight(l + 1) + .8), .035, '#797f7d');
    }
  }
  const group = new T.Group();
  group.add(mass.mesh(), trim.mesh(metal, false), passage.mesh(undefined, false));
  return group;
}

export function sectorTargets() {
  const hidden = new T.MeshBasicMaterial({ side: T.DoubleSide });
  return SECTORS.map(sector => {
    const batch = new MeshBatch();
    for (let row = 0; row < sector.rows; row++) {
      const level = sector.first + row, d = rowDepth(level), h = rowHeight(level) + .042;
      for (const arc of sectorArcs(sector, level)) terraceStrip(batch, arc, d, d + ROW_DEPTH, h, h, '#ffffff');
    }
    const proxy = batch.mesh(hidden, false);
    proxy.userData.sector = sector.id;
    proxy.visible = false;
    return proxy;
  });
}

export function selectedSectorBand(sector: Sector) {
  const batch = new MeshBatch();
  const last = sector.first + sector.rows - 1;
  const guideLevel = sector.id === 'pacifico' ? COVERED_FROM - 1 : last;
  for (const arc of sectorArcs(sector, guideLevel)) {
    const depth = rowDepth(guideLevel);
    terraceStrip(batch, arc, depth, depth + .19, rowHeight(guideLevel) + .044,
      rowHeight(guideLevel) + .044, '#d0ecff');
  }
  return batch.mesh(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }), false);
}
