/* Broken stone and ice: pieces with flat sides and sharp edges, whose colors change towards their tips */
import { BufferAttribute, BufferGeometry, Vector3, type MeshStandardMaterial } from "three";
import { createRandom } from "../../arena/random.ts";
import { tinted, turned, type Gradient } from "../../figure/geometry.ts";
import { pointTo, type Point } from "./bones.ts";

/** Each face catches the light on its own, without round transitions */
export function faceted<T extends MeshStandardMaterial>(material: T): T {
  material.flatShading = true;
  return material;
}

/** A crystal that grows from one place to another. The gradient goes from its foot at 0 to its tip at 1. */
export function spike(from: Point, to: Point, radius: number, colors: Gradient, sides = 5, flat = 0.8): BufferGeometry {
  const way: Point = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const length = Math.hypot(...way);
  const shape = turned([[radius * 0.86, 0], [radius, length * 0.14], [radius * 0.62, length * 0.5], [radius * 0.27, length * 0.8], [0.002, length]], sides).scale(1, 1, flat);
  return pointTo(tinted(shape, (_x, y) => [y / length, colors]), way).translate(...from);
}

/** A column of crystal along a line, with one uneven ring of corners for each of its points. A size is the width, or the width and the depth. */
export function column(points: Point[], sizes: (number | [number, number])[], seed: number, { sides = 7, uneven = 0.16 } = {}): BufferGeometry {
  const random = createRandom(seed);
  const places = points.map((point) => new Vector3(...point));
  const rings = places.map((place, index) => {
    const along = places[Math.min(places.length - 1, index + 1)].clone().sub(places[Math.max(0, index - 1)]).normalize();
    const side = new Vector3(0, 0, 1).cross(along);
    if (side.lengthSq() < 0.05) side.set(1, 0, 0);
    side.normalize();
    const front = side.clone().cross(along).normalize();
    const size = sizes[index];
    const [wide, deep] = typeof size === "number" ? [size, size] : size;
    return Array.from({ length: sides }, (_, corner) => {
      const angle = ((corner + (random() - 0.5) * 0.5) / sides) * Math.PI * 2;
      const reach = 1 + (random() - 0.5) * 2 * uneven;
      return place.clone().addScaledVector(side, Math.cos(angle) * wide * reach).addScaledVector(front, Math.sin(angle) * deep * reach).addScaledVector(along, (random() - 0.5) * uneven * wide);
    });
  });
  const corners: Vector3[] = [];
  for (let index = 0; index < rings.length - 1; index++) {
    for (let corner = 0; corner < sides; corner++) {
      const [a, b, c, d] = [rings[index][corner], rings[index][(corner + 1) % sides], rings[index + 1][(corner + 1) % sides], rings[index + 1][corner]];
      corners.push(a, b, c, a, c, d);
    }
  }
  for (const [ring, middle, turned] of [[rings[0], places[0], false], [rings.at(-1)!, places.at(-1)!, true]] as const) {
    for (let corner = 0; corner < sides; corner++) {
      const [a, b] = [ring[corner], ring[(corner + 1) % sides]];
      corners.push(middle, ...(turned ? [a, b] : [b, a]));
    }
  }
  const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(corners.flatMap((corner) => corner.toArray())), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** A stone that was broken out of a rock, with flat sides. Its colors depend on the place in it, from -1 to 1 in each direction. */
export function stone([width, height, depth]: Point, at: Point, seed: number, colorAt: (x: number, y: number, z: number) => [value: number, colors: Gradient], { sides = 7, lean = 0, uneven = 0.2 } = {}): BufferGeometry {
  const rings = ([[-0.5, 0.24], [-0.3, 0.42], [0.08, 0.5], [0.34, 0.38], [0.5, 0.18]] as const).map(([y, reach]): [Point, [number, number]] => [[0, y * height, 0], [reach * width, reach * depth]]);
  const shape = tinted(column(rings.map(([place]) => place), rings.map(([, size]) => size), seed, { sides, uneven }), (x, y, z) => colorAt((x / width) * 2, (y / height) * 2, (z / depth) * 2));
  return shape.rotateZ(lean).translate(...at);
}
