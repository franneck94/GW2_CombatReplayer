/* Curved roofs of Cantha, and the red railings of its terraces */
import { BufferAttribute, BufferGeometry, Group, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { box, join } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { EdgePlace } from "../site.ts";
import { repeat, UP } from "./tools.ts";

/** From an inner rectangle down to the eaves, with corners that are bent upward */
export function curvedRoof(width: number, depth: number, inner: number, overhang: number, rise: number): BufferGeometry {
  const [rows, columns] = [5, 14];
  const positions: number[] = [];
  const point = (side: number, row: number, column: number) => {
    const [out, along] = [row / rows, (column / columns) * 2 - 1];
    const size = (half: number) => half * inner + (half * (1 - inner) + overhang) * out;
    const height = rise * (1 - out) ** 1.6 + 1.15 * out ** 2 * Math.abs(along) ** 5;
    const [x, z] = side % 2 === 0 ? [along * size(width), size(depth)] : [along * size(depth), size(width)];
    return new Vector3(x, height, z).applyAxisAngle(UP, (side * Math.PI) / 2).toArray();
  };
  for (let side = 0; side < 4; side++) {
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const [a, b, c, d] = [point(side, row, column), point(side, row + 1, column), point(side, row + 1, column + 1), point(side, row, column + 1)];
        positions.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.computeVertexNormals();
  /* the ridges */
  const beams = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => {
    const [from, to] = [new Vector3(x * width * inner, rise, z * depth * inner), new Vector3(x * (width + overhang), 1.3, z * (depth + overhang))];
    return box(0.3, from.distanceTo(to), 0.3).applyQuaternion(new Quaternion().setFromUnitVectors(UP, to.clone().sub(from).normalize())).translate(...from.lerp(to, 0.5).toArray());
  });
  return join(geometry, ...beams);
}

const RAIL_WIDTH = 2.2;

/** A piece of a railing with one post, looking along +z */
function railing(): { wood: BufferGeometry; feet: BufferGeometry; caps: BufferGeometry } {
  const bars = [0.2, 0.52, 0.86, 1.2].map((height) => box(RAIL_WIDTH, 0.08, 0.08).translate(0, height, 0));
  const posts = [-0.33, 0, 0.33].map((x) => box(0.07, 0.72, 0.07).translate(x * RAIL_WIDTH, 0.86, 0));
  return {
    wood: join(...bars, ...posts, box(0.24, 1.35, 0.24).translate(-RAIL_WIDTH / 2, 0.72, 0)),
    feet: box(0.34, 0.44, 0.34).translate(-RAIL_WIDTH / 2, 0.2, 0),
    caps: box(0.32, 0.2, 0.32).translate(-RAIL_WIDTH / 2, 1.44, 0),
  };
}

/** Along the edge of a platform, at a height in the scene */
export function buildRailing(edges: (EdgePlace & { y: number })[], colors: { wood: number; feet: number; caps: number }): Group {
  const shapes = railing();
  const places = edges.map(({ x, y, z, angle }) => new Matrix4().makeRotationY(angle).setPosition(x, y, z));
  return new Group().add(
    repeat(shapes.wood, new MeshStandardMaterial({ color: colors.wood, roughness: 0.7 }), places, true),
    repeat(shapes.feet, addRelief(new MeshStandardMaterial({ color: colors.feet, roughness: 0.8 }), { contrast: 0.8 }), places, true),
    repeat(shapes.caps, new MeshStandardMaterial({ color: colors.caps, roughness: 0.4, metalness: 0.5 }), places, true),
  );
}
