/* Helpers for bodies that follow a line, like arms, legs, fingers and roots */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Quaternion, Vector3 } from "three";
import { createRandom } from "../../arena/random.ts";
import { boulder, tube } from "../../figure/geometry.ts";

export type Point = [x: number, y: number, z: number];

const UP = new Vector3(0, 1, 0);

/** Turns something that points up to another direction */
export function pointTo(geometry: BufferGeometry, [x, y, z]: Point): BufferGeometry {
  return geometry.applyQuaternion(new Quaternion().setFromUnitVectors(UP, new Vector3(x, y, z).normalize()));
}

/** Many pieces behind each other along a line, like a chain */
export function chain(points: Point[], radii: number[], count: number, piece: (radius: number, length: number, index: number) => BufferGeometry): BufferGeometry[] {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const length = curve.getLength() / count;
  return Array.from({ length: count }, (_, index) => {
    const part = (index + 0.5) / count;
    const along = part * (radii.length - 1);
    const from = Math.min(radii.length - 2, Math.floor(along));
    const radius = radii[from] + (radii[from + 1] - radii[from]) * (along - from);
    const place = curve.getPointAt(part);
    return pointTo(piece(radius, length, index), curve.getTangentAt(part).toArray() as Point).translate(place.x, place.y, place.z);
  });
}

/** The same line on the other side of the body, if the side is -1 */
export const mirrored = (points: Point[], side: number): Point[] => points.map(([x, y, z]) => [x * side, y, z]);

/** Pointed at its end, like a claw or a horn */
export const curved = (points: Point[], radius: number, sides = 7) => tube(points, [radius, radius * 0.95, radius * 0.6, 0.006], sides);

/** A flat ribbon along a line, with a width for each point. Its broad side looks to a direction, or away from the middle of the body. */
export function band(points: Point[], widths: number[], facing: Point | "outward", thickness = 0.02): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const segments = (points.length - 1) * 5;
  const rows = Array.from({ length: segments + 1 }, (_, index) => {
    const part = index / segments;
    const [center, along] = [curve.getPoint(part), curve.getTangent(part)];
    const side = along.clone().cross(facing === "outward" ? new Vector3(center.x, 0, center.z) : new Vector3(...facing)).normalize();
    const front = side.clone().cross(along).normalize();
    const place = part * (widths.length - 1);
    const from = Math.min(widths.length - 2, Math.floor(place));
    const width = widths[from] + (widths[from + 1] - widths[from]) * (place - from);
    return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([left, near]) => center.clone().addScaledVector(side, (left * width) / 2).addScaledVector(front, (near * thickness) / 2));
  });
  const corners: Vector3[] = [];
  const face = (a: Vector3, b: Vector3, c: Vector3, d: Vector3) => corners.push(a, b, c, a, c, d);
  for (let index = 0; index < segments; index++) for (let edge = 0; edge < 4; edge++) face(rows[index][edge], rows[index][(edge + 1) % 4], rows[index + 1][(edge + 1) % 4], rows[index + 1][edge]);
  face(rows[0][3], rows[0][2], rows[0][1], rows[0][0]);
  face(rows[segments][0], rows[segments][1], rows[segments][2], rows[segments][3]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(corners.flatMap((corner) => corner.toArray())), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Stones in a row that touch each other */
export const stones = (points: Point[], radii: number[], count: number, seed: number, stretch = 1.35, roughness = 0.2, flatness = 0.35): BufferGeometry[] =>
  chain(points, radii, count, (radius, length, index) => boulder(radius * 2.1, length * stretch, radius * 2, seed * 7 + index, roughness, 4, flatness).rotateY(index * 1.7));

/** A muscle of many fibres: thin strands that lie around a thicker one and cross it a bit */
export function strands(points: Point[], radii: number[], seed: number, count = 6): BufferGeometry[] {
  const random = createRandom(seed);
  return Array.from({ length: count }, (_, strand) => {
    const turn = (strand / count) * Math.PI * 2 + random();
    return tube(points.map(([x, y, z], index): Point => {
      const out = radii[index] * 0.72;
      const at = turn + index * 0.6;
      return [x + Math.cos(at) * out, y, z + Math.sin(at) * out];
    }), radii.map((radius) => radius * 0.46), 5);
  });
}
