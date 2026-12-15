import * as T from 'three';
import { TRACK, type Point } from './layout.ts';
import { MeshBatch } from './mesh.ts';

export type TrackMode = 'blue' | 'red';
const HALF = TRACK.straight / 2;
const OUTER = TRACK.inside + TRACK.lane * TRACK.lanes;
const ARC_STEPS = 80;
const y = .023;

export function trackLoop(radius: number, height = y): Point[] {
  const points: Point[] = [];
  for (const end of [-1, 1]) {
    for (let i = 0; i <= ARC_STEPS; i++) {
      const angle = i * Math.PI / ARC_STEPS + (end > 0 ? Math.PI : 0);
      points.push([Math.cos(angle) * radius, height, end * HALF - Math.sin(angle) * radius]);
    }
  }
  return points;
}

function strip(batch: MeshBatch, inner: number, outer: number, height: number, color: string) {
  const a = trackLoop(inner, height), b = trackLoop(outer, height);
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length;
    batch.quad(a[i], b[i], b[j], a[j], color);
  }
}

function laneNumbers() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.font = '700 42px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fcf5eb';
  for (let number = 1; number <= TRACK.lanes; number++) {
    ctx.fillText(String(number), (number - .5) * 64, 34);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(new T.PlaneGeometry(TRACK.lane * TRACK.lanes, 1.28),
    new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, alphaTest: .32 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(TRACK.inside + TRACK.lane * TRACK.lanes / 2, .061, 39.3);
  return mesh;
}

export function buildTrack() {
  const group = new T.Group(), surface = new MeshBatch(), surroundings = new MeshBatch(), paint = new MeshBatch();
  const colored = new T.MeshStandardMaterial({ color: '#4ba7d3', vertexColors: true, side: T.DoubleSide, roughness: .935 });
  strip(surroundings, OUTER, OUTER + 4.8, -.01, '#a4a8a7');
  strip(surroundings, TRACK.inside - .74, TRACK.inside, .01, '#9b9f91');
  for (let lane = 0; lane < TRACK.lanes; lane++) {
    const radius = TRACK.inside + TRACK.lane * lane;
    strip(surface, radius, radius + TRACK.lane, y, lane % 2 ? '#efedec' : '#ffffff');
  }
  for (let marking = 0; marking <= TRACK.lanes; marking++) {
    const radius = TRACK.inside + TRACK.lane * marking;
    strip(paint, radius - .038, radius + .038, .047, '#f4f0e4');
  }
  paint.box([TRACK.inside + TRACK.lane * 4, .049, 41.7], [TRACK.lane * 8, .009, .09], '#f2efe5');
  for (let lane = 0; lane < TRACK.lanes; lane++) {
    const radius = TRACK.inside + (lane + .5) * TRACK.lane;
    for (const end of [-1, 1]) {
      const a = (lane + 1) * .046 + .19;
      paint.box([radius * Math.cos(a), .047, end * (HALF + radius * Math.sin(a))], [.76, .012, .1],
        end < 0 ? '#fcdd83' : '#eee9e0', end * a);
      paint.box([-radius, .049, end * (15 + lane * 1.13)], [.61, .012, .07], '#f5e8bf');
    }
  }

  // Inner end zones for athletics facilities, made separate from the football carpet.
  for (const end of [-1, 1]) {
    for (let i = 0; i < 48; i++) {
      const a = i * Math.PI / 48, b = (i + 1) * Math.PI / 48;
      const xa = Math.cos(a) * (TRACK.inside - .75), xb = Math.cos(b) * (TRACK.inside - .75);
      const za = HALF + Math.sin(a) * (TRACK.inside - .75), zb = HALF + Math.sin(b) * (TRACK.inside - .75);
      surroundings.quad([xa, -.006, end * HALF], [xb, -.006, end * HALF], [xb, -.006, end * zb], [xa, -.006, end * za], '#a6a79b');
    }
    surface.box([-9, .006, end * 65], [1.22, .025, 20.1], '#ffffff');
    surface.box([14, .006, end * 65], [1.22, .025, 20.1], '#eee9e8');
    surroundings.box([-9, .034, end * 74.7], [3.15, .075, 6.3], '#c6ad8d');
    surroundings.box([14, .034, end * 74.7], [3.15, .075, 6.3], '#c6ad8d');
    paint.box([-9, .036, end * 70.9], [1.22, .021, .16], '#f5f2e7');
    paint.box([14, .036, end * 70.9], [1.22, .021, .16], '#f5f2e7');
  }
  group.add(surroundings.mesh(undefined, false), surface.mesh(colored, false), paint.mesh(undefined, false), laneNumbers());
  return {
    group,
    setMode(mode: TrackMode) { colored.color.set(mode === 'blue' ? '#3e9fd2' : '#9c4e48'); },
  };
}
