import { Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { box, cone, join, rod } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { facingCenter, UP } from "./tools.ts";

/** Towers of wood and metal, with fires on them */
export interface Scaffolds {
  kind: "scaffolds";
  color: number;
  fire: number;
  count: number;
  gap: number;
}

/** A crooked tower that is 1 meter below the floor of its upper deck at the height 0 */
function scaffold(seed: number): BufferGeometry {
  const random = createRandom(seed);
  const parts: BufferGeometry[] = [];
  for (const [x, z] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) {
    const top = 4 + random() * 7;
    parts.push(rod(0.24, 0.18, top + 34, 5).rotateZ(x * 0.018).rotateX(-z * 0.018).translate(x, (top - 34) / 2, z), cone(0.3, 1.6, 5).translate(x * 0.82, top + 0.5, z * 0.82));
  }
  for (let y = -30; y < 0; y += 5) {
    for (const side of [-1, 1]) {
      parts.push(box(5, 0.28, 0.2).rotateZ(side * 0.75).translate(0, y + 2.5, side * 2.2), box(0.2, 0.28, 5).rotateX(side * 0.75).translate(side * 2.2, y + 2.5, 0));
      parts.push(box(4.8, 0.3, 0.3).translate(0, y, side * 2.2), box(0.3, 0.3, 4.8).translate(side * 2.2, y, 0));
    }
  }
  for (let board = 0; board < 6; board++) parts.push(box(0.82, 0.16, 5.4 + random()).rotateY((random() - 0.5) * 0.08).translate(-2.2 + board * 0.88, 0, (random() - 0.5) * 0.6));
  for (let spike = 0; spike < 4; spike++) parts.push(rod(0.13, 0.05, 6 + random() * 4, 5).rotateZ((random() - 0.5) * 1.1).rotateX((random() - 0.5) * 1.1).translate((random() - 0.5) * 4, 2 + random() * 2, (random() - 0.5) * 4));
  return join(...parts);
}

export function buildScaffolds({ color, fire, count, gap }: Scaffolds, site: Site, detail: Texture): Parts {
  const group = new Group();
  const random = createRandom(67);
  const variants = [scaffold(3), scaffold(8), scaffold(15)];
  const places: Matrix4[][] = variants.map(() => []);
  const flames: Matrix4[] = [];
  for (let index = 0; index < count; index++) {
    const angle = ((index + random() * 0.6) / count) * Math.PI * 2;
    const place = site.at(angle, gap + random() * gap * 1.6, site.floor + (random() - 0.55) * 7);
    if (site.isGround(place)) continue;
    const rotation = new Quaternion().setFromAxisAngle(UP, random() * Math.PI);
    places[index % variants.length].push(new Matrix4().compose(place, rotation, new Vector3(1, 1, 1)));
    if (random() > 0.55) continue;
    const size = 2.4 + random() * 2.6;
    for (const turn of [0, Math.PI / 2]) flames.push(new Matrix4().compose(place, facingCenter(angle + turn), new Vector3(size, size * 1.7, 1)));
  }
  const material = addRelief(new MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.15 }), { contrast: 0.9 });
  variants.forEach((geometry, variant) => {
    const mesh = new InstancedMesh(geometry, material, places[variant].length);
    places[variant].forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    group.add(mesh);
  });
  const stream = buildStream("fire", fire, flames, detail);
  group.add(stream.mesh);
  return { object: group, update: (time) => stream.update(time / 1000) };
}
