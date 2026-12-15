import * as T from 'three';
import { outline, PLAZA, RIM, TOP, type Point } from './layout.ts';
import { MeshBatch, metal } from './mesh.ts';
import { terraceStrip } from './terraces.ts';

const white = '#e3e0d6';
const plaster = '#d5d3ca';
const dark = '#354351';
const full: [number, number] = [-132, 228];

function textPanel(line: string, span: number, height: number, color: string, background?: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.round(1024 * height / span);
  const ctx = canvas.getContext('2d')!;
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 ' + Math.round(canvas.height * .55) + 'px Arial';
  ctx.fillStyle = color;
  ctx.fillText(line, 512, canvas.height * .54, 960);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return new T.Mesh(new T.PlaneGeometry(span, height),
    new T.MeshBasicMaterial({ map: texture, transparent: !background, alphaTest: background ? 0 : .20 }));
}

function shell(block: MeshBatch, trim: MeshBatch) {
  const outer = RIM + 3.7, face = RIM + 1.45, columnCount = 100;
  terraceStrip(block, full, outer, outer + 14.4, PLAZA, PLAZA, '#9fa4a3');
  terraceStrip(block, full, outer + 14.4, outer + 18.7, PLAZA, PLAZA - .03, '#9d9c8b');
  terraceStrip(block, full, outer + 18.7, outer + 20.6, PLAZA - .03, PLAZA - .037, '#c1c0b4');
  terraceStrip(block, full, outer + 20.6, outer + 20.6, PLAZA - 1.45, PLAZA - .037, '#535c5c');
  terraceStrip(block, full, face - 1.32, face - 1.32, PLAZA - .12, TOP - .84, dark, 2);
  for (const [h, height, extend] of [[PLAZA + .25, .48, .48], [PLAZA + 3, .66, .37],
    [PLAZA + 6.5, .86, .46], [PLAZA + 9.75, .63, .82], [TOP - .31, .85, 2.26], [TOP + .55, .72, 2.7]]) {
    terraceStrip(block, full, face + extend, face + extend, h - height / 2, h + height / 2, white, 1.8);
    terraceStrip(block, full, face - .96, face + extend, h - height / 2, h - height / 2, '#bbbfb7', 1.8);
    terraceStrip(block, full, face - 1.38, face + extend, h + height / 2, h + height / 2, plaster, 1.8);
  }
  for (let i = 0; i < columnCount; i++) {
    const angle = 360 * i / columnCount;
    const p = outline(angle, face, (PLAZA + TOP) / 2 - .09);
    const q = outline(angle, face + 4, p[1]);
    const facing = Math.atan2(q[0] - p[0], q[2] - p[2]);
    block.box(p, [1.21, TOP - PLAZA - .18, 1.10], i % 5 === 0 ? '#e0ddd3' : '#dad8cd', facing);
    block.quad(outline(angle - .35, face, TOP - 2.85), outline(angle + .35, face, TOP - 2.85),
      outline(angle + .35, face + 2.42, TOP + .19), outline(angle - .35, face + 2.42, TOP + .19), '#c1c1b8');
    if (i % 2 === 0) {
      const mast = outline(angle + .2, face + 2.2, TOP + .71);
      trim.beam(mast, [mast[0], mast[1] + 2.96, mast[2]], .046, '#aaa9a0');
    }
    if (i % 3 === 0) {
      const mark = 360 * i / columnCount;
      terraceStrip(trim, [mark, mark + .55], outer + 2.4, outer + 13.85, PLAZA + .013, PLAZA + .013, '#bcbfb5', .6);
    }
  }
}

function marquee(block: MeshBatch, truss: MeshBatch) {
  // Long horizontal west canopy with exposed repetitive cantilevers.
  const frontage = -91.4, pitchEdge = -66.1;
  const u = 52.3, count = 24;
  function roof(z: number, inside: boolean): Point {
    const smooth = 1 - (z / u) ** 2;
    return [
      inside ? pitchEdge - 1.55 * (1 - smooth) : frontage + 3 * (1 - smooth),
      (inside ? TOP + 5.28 : TOP + 7.2) + .72 * smooth,
      z,
    ];
  }
  for (let i = 0; i < count; i++) {
    const a = -u + 2 * u * i / count, b = -u + 2 * u * (i + 1) / count;
    block.quad(roof(a, false), roof(b, false), roof(b, true), roof(a, true), i % 4 ? '#e8e6da' : '#f3eee0');
    const f = roof(a, true), end = roof(b, true);
    block.quad(f, end, [end[0], end[1] - .75, end[2]], [f[0], f[1] - .75, f[2]], white);
    const back = roof(a, false);
    truss.beam([back[0], back[1] + 1.22, back[2]], [f[0], f[1] + .53, f[2]], .091, '#f0ebdb');
    truss.beam([back[0], back[1] + 1.22, back[2]], [f[0] - 10, back[1] - .15, f[2]], .078, '#b4b8b4');
    if (i % 3 === 0) {
      truss.box([back[0] - .16, TOP + 4.03, a], [.54, 7.6, .53], '#dbd9ce');
      truss.beam([back[0], TOP + 7.1, a], [f[0] + .1, f[1] - .22, a], .155, '#b7bbb8');
    }
  }
  block.box([-92.12, TOP + 1.95, 0], [4.22, 2.85, 84.2], '#394249');
  block.box([-89.97, TOP + 2.99, 0], [.37, .29, 85], '#c4c5bd');
  for (let z = -40; z <= 40; z += 2.6) block.box([-89.94, TOP + 1.95, z], [.21, 1.83, .115], '#a5a9a3');
}

function frontage(block: MeshBatch, group: T.Group) {
  block.box([0, PLAZA + 5.1, -134.4], [35.3, 10.2, 9.3], plaster);
  block.box([0, PLAZA + 9.3, -139.05], [35.9, 1.3, 1.33], white);
  block.box([0, PLAZA + 10.03, -139.05], [11.4, 1.1, 1.35], white);
  block.box([0, PLAZA + 6.31, -139.19], [30.5, 3.46, .29], dark);
  block.box([0, PLAZA + 4.27, -139.85], [33.9, .85, 2.13], white);
  for (let i = -3; i <= 3; i++) {
    block.box([i * 4.37, PLAZA + 6.31, -139.45], [.33, 3.46, .52], white);
    block.box([i * 4.4, PLAZA + 1.62, -139.1], [3.39, 3.2, .6], '#303b45');
  }
  const frontSign = textPanel('COLISEO CENTRAL', 19.6, 1.75, '#293947');
  frontSign.position.set(0, PLAZA + 9.32, -139.79);
  frontSign.rotation.y = Math.PI;
  group.add(frontSign);

  for (const side of [-1, 1]) {
    block.box([-94.6, PLAZA + 4.8, 31 * side], [10.2, 9.6, 32], '#dbd8cd');
    block.box([-99.78, PLAZA + 5.8, 31 * side], [.22, 2.05, 28.7], dark);
    for (let offset = -13; offset <= 13; offset += 2.9)
      block.box([-99.91, PLAZA + 5.8, 31 * side + offset], [.16, 2.05, .18], '#c0c2b9');
  }
  block.box([-95.8, PLAZA + 5.95, 0], [11.8, 11.9, 30.1], white);
  block.box([-101.76, PLAZA + 3.25, 0], [.24, 5.95, 25.9], '#40484d');
  for (let i = -4; i <= 4; i++) block.box([-102.08, PLAZA + 3.36, i * 3.2], [.75, 6.78, .28], '#d5d4c9');
  const sign = textPanel('ESTADIO NACIONAL', 25.3, 1.63, '#333e4a');
  sign.position.set(-101.78, PLAZA + 9.28, 0);
  sign.rotation.y = -Math.PI / 2;
  group.add(sign);

  const markerY = TOP + 3.7;
  block.box([0, PLAZA + 5.4, 134.3], [22.8, 10.8, 11.8], plaster);
  block.box([0, TOP - 1.12, 134.6], [18.1, 10.4, 10.01], white);
  block.box([0, markerY, 130.9], [21, 8.75, 5.18], '#e2dfd4');
  block.box([0, markerY, 128.19], [16.85, 7.43, .35], '#222b33');
  const screen = textPanel('ESTADIO NACIONAL', 15.95, 6.59, '#a5bbcd', '#263749');
  screen.position.set(0, markerY, 127.98);
  screen.rotation.y = Math.PI;
  group.add(screen);
}

function landscape(block: MeshBatch, trim: MeshBatch) {
  for (const [index, deg] of [-151, -126, -116, -63, -52, -29, 17, 39, 58, 118, 144, 160, 202, 221].entries()) {
    const [x, y, z] = outline(deg, RIM + 16.65, PLAZA - .02);
    block.box([x, y + .062, z], [4.29, .16, 4.4], '#6e7961');
    trim.beam([x, y, z], [x, y + 3.6, z], .21, '#645e4c');
    const greens = ['#899172', '#677c66', '#748269'];
    for (let crown = 0; crown < 4; crown++) {
      const angle = crown * 2.4 + index;
      const from: Point = [x + Math.cos(angle) * 1.08, y + 2.8 + crown * .36, z + Math.sin(angle) * 1.08];
      const to: Point = [from[0] - Math.cos(angle) * .31, from[1] + 3, from[2] - Math.sin(angle) * .31];
      trim.beam(from, to, 1.14 - crown * .105, greens[crown % greens.length]);
    }
  }
}

export function buildColiseum() {
  const group = new T.Group(), block = new MeshBatch(), trim = new MeshBatch();
  shell(block, trim);
  marquee(block, trim);
  frontage(block, group);
  landscape(block, trim);
  const memorial = textPanel('Graderías de la Dignidad', 10.5, .98, '#faf8f1', '#5d5751');
  const m = outline(-78, -.40, 1.02);
  memorial.position.set(...m);
  memorial.rotation.y = -.17;
  group.add(memorial, block.mesh(), trim.mesh(metal));
  return group;
}
