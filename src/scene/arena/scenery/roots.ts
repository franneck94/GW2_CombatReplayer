/* Huge roots with thorns that grow out of the depth around the platform */
import { CatmullRomCurve3, Matrix4, MeshStandardMaterial, Vector3, type BufferGeometry } from "three";
import { pointTo, type Point } from "../../actors/bosses/bones.ts";
import { cone, join, tube } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, facingCenter, placed, repeat, still } from "./tools.ts";

export interface Roots {
  kind: "roots";
  color: number;
  count: number;
  /** Of their highest place */
  gap: [from: number, to: number];
  height: [from: number, to: number];
}

const VARIANTS = 4;
/** Where they start below the floor, for a height of 1 */
const DEPTH = 1.1;

/** With the height 1. The arena is at +z, and they lean away from it, so that they do not cover it. */
function root(random: () => number): BufferGeometry {
  const [lean, side, tip] = [-0.12 - random() * 0.4, (random() - 0.5) * 0.9, random() * 0.45];
  const points: Point[] = [[side * 1.4, -DEPTH, -0.75], [side * 0.7, -0.4, -0.4], [side * 0.2, 0.3, -0.2], [-side * 0.3, 0.84, 0], [-side * 0.8, 0.98 - tip * 0.3, lean], [-side * 0.9, 0.75 - tip, lean * 1.7]];
  return thorny(points, [0.13, 0.12, 0.095, 0.07, 0.042, 0.004], 34, random);
}

export function thorny(points: Point[], radii: number[], count: number, random: () => number, sides = 9): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const thorns = Array.from({ length: count }, (_, index) => {
    const part = 0.12 + (index / count) * 0.84;
    const at = part * (radii.length - 1);
    const radius = radii[Math.floor(at)] * (1 - (at % 1)) + radii[Math.ceil(at)] * (at % 1);
    const [place, along] = [curve.getPoint(part), curve.getTangent(part)];
    const out = new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).cross(along).normalize();
    const direction = out.clone().addScaledVector(along, 0.5);
    return pointTo(cone(radius * 0.32, radius * 1.5, 5).translate(0, radius * 0.55, 0), direction.toArray() as Point).translate(...place.addScaledVector(out, radius * 0.75).toArray());
  });
  return join(tube(points, radii, sides), ...thorns);
}

export function buildRoots({ color, count, gap, height }: Roots, site: Site): Parts {
  const random = createRandom(count * 7 + 3);
  const places: Matrix4[][] = Array.from({ length: VARIANTS }, () => []);
  for (let index = 0; index < count; index++) {
    const angle = ((index + random() * 0.75) / count) * Math.PI * 2;
    const size = height[0] + random() * (height[1] - height[0]);
    places[index % VARIANTS].push(placed(site.at(angle, gap[0] + random() * (gap[1] - gap[0]), site.floor), facingCenter(angle), size));
  }
  const material = clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.1 }), { contrast: 1 }), site.center);
  return still(...places.map((matrices) => repeat(root(random), material, matrices, true)));
}
