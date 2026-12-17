import { Group } from 'three';
import { PLAZA } from './layout.ts';
import { MeshBatch } from './mesh.ts';

export function greciaApproach() {
  const paths = new MeshBatch(), edges = new MeshBatch();
  const level = PLAZA - .16;
  paths.box([0, level - .18, -149], [141, .36, 31], '#afb1a5');
  paths.box([0, level - .20, -173], [196, .22, 15], '#555b61');
  paths.box([0, level - .08, -173], [193, .15, 1.85], '#919279');
  paths.box([0, level - .12, -186], [196, .28, 7], '#a6a69e');
  paths.box([0, level - .12, -161], [196, .28, 5], '#abad9d');
  for (const x of [-50, -25, 25, 50]) {
    paths.box([x, level - .025, -149], [12, .08, 20], '#818d71');
    paths.box([x, level + .03, -153], [13.5, .10, 1.5], '#9e9e91');
    for (const z of [-143, -154]) {
      edges.beam([x, level, z], [x, level + 3.25, z], .19, '#665b4a');
      edges.beam([x - .55, level + 2.75, z], [x + .33, level + 5, z], 1.4, '#697952');
    }
  }
  for (const side of [-1, 1]) {
    paths.box([side * 34, level - .07, -135], [5.2, .22, 25], '#b8b7ab', side * .24);
    edges.box([side * 61, level + 1.8, -151], [10.2, 3.6, 4.4], '#a09c92');
  }
  const group = new Group();
  group.name = 'Acceso por avenida Grecia, entorno aproximado';
  group.add(paths.mesh(undefined, false), edges.mesh());
  return group;
}
