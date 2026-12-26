/* Pillars that look as if they had grown, with roots at the ground. Most of them are so high that nobody sees their top. */
import { LatheGeometry, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector2, Color, type BufferGeometry } from "three";
import { join, tube } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, placed, repeat, still, UP } from "./tools.ts";

export interface Trunks {
  kind: "trunks";
  color: number;
  /** Veins that shine through the bark */
  glow?: number;
  count: number;
  gap: [from: number, to: number];
  height: number;
  /** They end in a point at different heights. */
  isBroken?: boolean;
  /** Those between the camera and the arena disappear. */
  isClear?: boolean;
}

const ROWS = 18;
const SIDES = 15;
const VARIANTS = 3;
/** In meters, for the roots */
const CLEARANCE = 3.5;

/** The radius at a height from 0 to 1 */
function radiusAt(part: number, angle: number, seed: number, isBroken: boolean): number {
  const plain = isBroken ? (1.25 + 2.3 * Math.exp(-part * 13)) * (1 - part ** 1.5 * 0.94) : 1.25 + 2.3 * Math.exp(-part * 13) + 2.6 * part ** 4;
  return plain * (1 + 0.17 * Math.sin(angle * 5 + seed + part * 3) + 0.09 * Math.sin(angle * 8 - part * 9 + seed * 2));
}

function trunk(seed: number, height: number, isBroken: boolean): BufferGeometry {
  const geometry = new LatheGeometry(Array.from({ length: ROWS + 1 }, (_, row) => new Vector2(1, row / ROWS)), SIDES);
  const { position } = geometry.attributes;
  const bend = (part: number) => Math.sin(part * 4 + seed) * height * 0.018;
  for (let index = 0; index < position.count; index++) {
    const angle = Math.atan2(position.getZ(index), position.getX(index));
    const part = position.getY(index);
    const radius = radiusAt(part, angle, seed, isBroken);
    position.setXYZ(index, Math.cos(angle) * radius + bend(part), part * height, Math.sin(angle) * radius);
  }
  const random = createRandom(seed);
  const roots = Array.from({ length: 7 }, (_, index) => {
    const length = 3.5 + random() * 4;
    return tube([[1.1, 3.4 + random() * 2, 0], [2.1, 1.7, 0.2], [2.8 + length * 0.4, 0.5, (random() - 0.5) * 1.6], [3 + length, -0.3, (random() - 0.5) * 3]], [0.55, 0.5, 0.34, 0.1], 6).rotateY(((index + random() * 0.5) / 7) * Math.PI * 2);
  });
  return join(geometry, ...roots);
}

function veins(seed: number, height: number, isBroken: boolean): BufferGeometry {
  const random = createRandom(seed + 50);
  return join(...Array.from({ length: 4 }, (_, index) => {
    const start = (index / 4) * Math.PI * 2 + random();
    const points = Array.from({ length: 9 }, (_, step): [number, number, number] => {
      const part = 0.01 + (step / 8) * 0.55;
      const angle = start + Math.sin(step * 1.3 + index) * 0.35;
      const radius = radiusAt(part, angle, seed, isBroken) * 1.01;
      return [Math.cos(angle) * radius + Math.sin(part * 4 + seed) * height * 0.018, part * height, Math.sin(angle) * radius];
    });
    return tube(points, [0.14, 0.02], 4);
  }));
}

export function buildTrunks({ color, glow, count, gap, height, isBroken = false, isClear = false }: Trunks, site: Site): Parts {
  const random = createRandom(71);
  const wood = addRelief(new MeshStandardMaterial({ color, roughness: 0.9 }), { contrast: 1 });
  const bark = isClear ? clearView(wood, site.center) : wood;
  const veined = glow === undefined ? undefined : new MeshBasicMaterial({ color: new Color(glow).multiplyScalar(1.6) });
  const light = veined && isClear ? clearView(veined, site.center) : veined;
  const places = Array.from({ length: count }, (_, index) => index).flatMap((index) => {
    const angle = ((index + random() * 0.6) / count) * Math.PI * 2;
    /* every other one is near the edge */
    const distance = gap[0] + (index % 2 === 0 ? random() * 0.25 : 0.3 + random() * 0.7) * (gap[1] - gap[0]);
    const size = 0.8 + random() * 0.7;
    const place = site.at(angle, distance, 0);
    if (site.isNearGround(place, CLEARANCE)) return [];
    place.y = site.groundAt(place.x, place.z) - 0.5;
    return [placed(place, new Quaternion().setFromAxisAngle(UP, random() * 6), size, isBroken ? 0.35 + random() * 0.65 : 1)];
  });
  const meshes = Array.from({ length: VARIANTS }, (_, variant) => {
    const own = places.filter((_, index) => index % VARIANTS === variant);
    return [repeat(trunk(variant * 4 + 1, height, isBroken), bark, own), ...(light ? [repeat(veins(variant * 4 + 1, height, isBroken), light, own)] : [])];
  });
  return still(...meshes.flat());
}
