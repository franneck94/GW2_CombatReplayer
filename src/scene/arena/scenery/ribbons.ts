/* Long ribbons with a golden edge that wind around the small towers of an arena */
import { DoubleSide, Quaternion, Vector3, MeshStandardMaterial, type BufferGeometry } from "three";
import { addRelief } from "../../relief.ts";
import { band, type Point } from "../../actors/bosses/bones.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { placed, repeat, still, UP } from "./tools.ts";

export interface Ribbons {
  kind: "ribbons";
  /** Each tower has one in each of them. */
  colors: number[];
  edge: number;
}

const STEPS = 16;
/** Of a circle */
const ARC = 1.65;
/** All sizes are parts of the radius of a tower. */
const WIDTHS = [0.004, 0.13, 0.21, 0.23, 0.23, 0.21, 0.17, 0.004];

/** Around a tower with the radius 1, higher on one side, and pointed at both ends */
function ribbon(edge: number, thickness: number): BufferGeometry {
  const points = Array.from({ length: STEPS }, (_, index): Point => {
    const angle = (index / (STEPS - 1)) * Math.PI * ARC;
    const reach = 1.24 + Math.sin(angle * 1.4) * 0.09;
    return [Math.cos(angle) * reach, Math.sin(angle - 0.5) * 0.5, Math.sin(angle) * reach];
  });
  return band(points, WIDTHS.map((width) => width + edge), "outward", thickness);
}

export function buildRibbons({ colors, edge }: Ribbons, site: Site): Parts {
  const random = createRandom(53);
  const towers = site.edges(3).map((places) => {
    const [x, z] = [places.reduce((sum, place) => sum + place.x, 0) / places.length, places.reduce((sum, place) => sum + place.z, 0) / places.length];
    return { x, z, radius: places.reduce((sum, place) => sum + Math.hypot(place.x - x, place.z - z), 0) / places.length };
  });
  const largest = Math.max(...towers.map(({ radius }) => radius));
  const small = towers.filter(({ radius }) => radius < largest * 0.9);
  if (small.length === 0) return still();
  const cloth = (color: number, metalness = 0) => addRelief(new MeshStandardMaterial({ color, roughness: 0.75, metalness, side: DoubleSide }), { contrast: 0.5 });
  const [face, border] = [ribbon(0, 0.012), ribbon(0.026, 0.006)];
  return still(...colors.flatMap((color, index) => {
    const places = small.map(({ x, z, radius }) => {
      const turn = new Quaternion().setFromAxisAngle(UP, random() * 1.2 + (index / colors.length) * Math.PI * 2 + Math.atan2(site.center.x - x, site.center.z - z));
      return placed(new Vector3(x, site.floor + radius * (index * 0.24 - 0.2 + random() * 0.12), z), turn, radius);
    });
    return [repeat(face, cloth(color), places, true), repeat(border, cloth(edge, 0.4), places)];
  }));
}
