/* Broken slabs of flat rock around an arena. Some of them still lie on top of each other. */
import { BufferAttribute, BufferGeometry, Group, MeshStandardMaterial, Quaternion, Vector3, type Matrix4 } from "three";
import { crag, soften } from "../../figure/geometry.ts";
import { addRelief, type Relief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, placed, repeat, still, UP } from "./tools.ts";

export interface Shelves {
  kind: "shelves";
  color: number;
  cover?: Relief["cover"];
  layers?: Relief["layers"];
  /** Of the stacks, each with a few slabs */
  count: number;
  gap: [from: number, to: number];
  /** Of a stack */
  height: [from: number, to: number];
  /** Angles where a path leads to the arena, from the east to the south. No stack stands in its way. */
  paths?: number[];
}

const VARIANTS = 5;
const CORNERS = 11;
/** The slabs right at the edge, which hide that it is round */
const RIM = 46;
/** Half of the width of a path, in radians */
const PATH = 0.2;

/** One meter wide and high, with its top at the origin */
function slab(seed: number): BufferGeometry {
  const random = createRandom(seed);
  const corners = Array.from({ length: CORNERS }, (_, index) => {
    const [angle, radius] = [((index + random() * 0.7) / CORNERS) * Math.PI * 2, 0.36 + random() * 0.18];
    return { x: Math.cos(angle) * radius, z: Math.sin(angle) * radius * 0.78, inner: 0.965 + random() * 0.03, lower: 0.93 + random() * 0.13, dip: random() * 0.05 };
  });
  /* the top, its broken edge, and the side below it */
  const rings = [
    corners.map(({ x, z, inner }) => [x * inner, 0, z * inner]),
    corners.map(({ x, z, dip }) => [x, -0.05 - dip, z]),
    corners.map(({ x, z, lower, dip }) => [x * lower, -0.5 - dip * 3, z * lower]),
    corners.map(({ x, z, lower }) => [x * (2 - lower), -1.1, z * (2 - lower)]),
  ];
  const positions: number[] = [];
  for (let index = 0; index < CORNERS; index++) {
    const next = (index + 1) % CORNERS;
    positions.push(0, 0.01, 0, ...rings[0][next], ...rings[0][index]);
    for (let ring = 0; ring < rings.length - 1; ring++) {
      const [upper, lower] = [rings[ring], rings[ring + 1]];
      positions.push(...upper[index], ...upper[next], ...lower[index], ...upper[next], ...lower[next], ...lower[index]);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  return soften(geometry, 0.9);
}

export function buildShelves({ color, cover, layers, count, gap, height, paths = [] }: Shelves, site: Site): Parts {
  const random = createRandom(311 + count);
  const material = clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast: 0.85, cover, layers }), site.center);
  const places: Matrix4[][] = Array.from({ length: VARIANTS }, () => []);
  const roots: Matrix4[][] = [[], []];
  const tilted = (amount: number) => new Quaternion().setFromAxisAngle(new Vector3(random() - 0.5, 0, random() - 0.5).normalize(), random() * amount).multiply(new Quaternion().setFromAxisAngle(UP, random() * Math.PI * 2));
  const add = (place: Vector3, width: number, thickness: number, tilt: number) => places[Math.floor(random() * VARIANTS)].push(placed(place, tilted(tilt), width, thickness));

  for (let index = 0; index < RIM; index++) {
    const angle = ((index + random() * 0.8) / RIM) * Math.PI * 2;
    const [width, distance] = [5 + random() * 7, random() * 2.4 - 0.4];
    add(site.at(angle, distance + width * 0.3, site.floor - 0.15 - random() * 0.6), width, 1 + random() * 2, 0.07);
    /* what holds them, hanging down from the edge */
    roots[index % 2].push(placed(site.at(angle, distance - 1.5, site.floor - 4.5 - random() * 3), tilted(0.3), 8 + random() * 6, 7 + random() * 9));
  }
  for (let index = 0; index < count; index++) {
    const angle = ((index + random() * 0.6) / count) * Math.PI * 2;
    if (paths.some((path) => Math.abs(Math.atan2(Math.sin(angle - path), Math.cos(angle - path))) < PATH)) continue;
    const [distance, top] = [gap[0] + random() * (gap[1] - gap[0]), height[0] + random() ** 1.6 * (height[1] - height[0])];
    let [width, up] = [10 + random() * 11, -0.8];
    const place = site.at(angle, distance + width * 0.4, 0);
    while (up < top) {
      const thickness = 0.7 + random() * 1.5;
      up += thickness * 0.94;
      add(place.clone().add(new Vector3((random() - 0.5) * 2.4, site.floor + up, (random() - 0.5) * 2.4)), width, thickness, 0.03);
      width *= 0.84 + random() * 0.2;
    }
  }
  const slabs = places.map((own, index) => repeat(slab(320 + index), material, own, true));
  return still(new Group().add(...slabs, ...roots.map((own, index) => repeat(crag(1, 1, 1, 330 + index, 15, 5), material, own))));
}
