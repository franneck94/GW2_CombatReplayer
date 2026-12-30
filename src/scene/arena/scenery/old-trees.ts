/* Trees at certain places that are as thick as houses: their bark is like twisted ropes, and nobody sees where they end */
import { Color, DoubleSide, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import { join, surface, tube } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { bush } from "../plants.ts";
import { createRandom, createSpaceNoise } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, repeat, still, UP } from "./tools.ts";

export interface OldTrees {
  kind: "old-trees";
  /** Of the grooves in the bark, its ropes and their light side */
  bark: [dark: number, middle: number, light: number];
  leaves: number;
  /** Above the floor, in meters */
  height: number;
  /** Nothing grows over this circle around the middle, in meters. As wide as the arena without it */
  clear?: number;
  /** In inches of the game. High above they lean to another place. */
  trees: { place: [x: number, y: number]; radius: number; top: [x: number, y: number] }[];
}

const [SIDES, ROWS] = [108, 48];
const BRANCHES = 7;
const CROWNS = 2;
/** So that no branch covers the platform from above, in meters */
const CLEARANCE = 5;

const WANDER = createSpaceNoise(63, 5, 2);

export function buildOldTrees({ bark: [dark, middle, light], leaves, height, clear, trees }: OldTrees, site: Site): Parts {
  const random = createRandom(29);
  const colors = [dark, middle, light].map((color) => new Color(color));
  const wood = clearView(addRelief(new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { contrast: 0.9, grain: [1, 0.25, 1] }), site.view);
  const limbs = clearView(addRelief(new MeshStandardMaterial({ color: middle, roughness: 0.95 }), { contrast: 1.1 }), site.view);
  const green = clearView(new MeshStandardMaterial({ color: new Color(leaves).multiplyScalar(1.5), roughness: 0.85, vertexColors: true, side: DoubleSide }), site.view);
  const crowns: Matrix4[] = [];
  const open = (clear ?? site.radius) + CLEARANCE;
  const foot = site.surface - 2;
  const total = site.floor + height - foot;

  const meshes = trees.flatMap(({ place, radius: inches, top }, tree) => {
    const base = new Vector3(place[0] * METERS, foot, -place[1] * METERS);
    const lean = new Vector3((top[0] - place[0]) * METERS, 0, -(top[1] - place[1]) * METERS);
    const radius = inches * METERS;
    /* relative to its foot */
    const middleAt = (part: number) => lean.clone().multiplyScalar(part ** 1.7).setY(part * total);
    const color = new Color();
    const trunk = surface(SIDES, ROWS, (u, v) => {
      const angle = (u === 0 ? 0 : 1 - u) * Math.PI * 2;
      const [x, z] = [Math.cos(angle), Math.sin(angle)];
      const wander = WANDER(x * 0.16 + tree * 0.37, v * 0.8, z * 0.16) - 0.5;
      const rope = Math.abs(Math.cos(angle * 6 + v * 5 + wander * 13));
      const fine = Math.abs(Math.cos(angle * 13 - v * 4 + wander * 18));
      const flare = Math.exp(-v * 9) * (0.55 + 0.35 * Math.cos(angle * 5 + tree + wander * 4));
      const out = radius * (0.78 + flare + rope * 0.17 + fine * 0.05 + 0.28 * v ** 5);
      const { x: middleX, y, z: middleZ } = middleAt(v);
      color.copy(colors[0]).lerp(colors[1], Math.min(1, rope * 0.8 + fine * 0.5)).lerp(colors[2], Math.max(0, rope * fine - 0.35) * 1.1);
      return [[middleX + x * out, y, middleZ + z * out], color];
    });
    const away = Math.atan2(base.z - site.center.z, base.x - site.center.x);
    const branches = Array.from({ length: BRANCHES }, (_, branch): BufferGeometry => {
      const start = 0.46 + (branch / BRANCHES) * 0.5;
      const from = middleAt(start);
      const angle = away + (branch % 2 ? 1 : -1) * (0.3 + random() * 1.9);
      let long = 13 + random() * 15;
      const reach = (length: number) => Math.hypot(base.x + from.x + Math.cos(angle) * length - site.center.x, base.z + from.z + Math.sin(angle) * length - site.center.z);
      while (long > 6 && reach(long + radius) < open) long -= 2;
      const at = (part: number, up: number) => new Vector3(from.x + Math.cos(angle + part * 0.4) * long * part, from.y + up * long, from.z + Math.sin(angle + part * 0.4) * long * part);
      const line = [at(0, 0), at(0.35, 0.1 + random() * 0.12), at(0.7, 0.1 + random() * 0.2), at(1.05, 0.22 + random() * 0.2)];
      for (let index = 0; index < CROWNS; index++) {
        const spot = line[3 - index].clone().add(base).add(new Vector3((random() - 0.5) * 5, 1 + random() * 2, (random() - 0.5) * 5));
        const size = 4.4 + random() * 2.4;
        if (Math.hypot(spot.x - site.center.x, spot.z - site.center.z) < open + size * 1.6) continue;
        crowns.push(new Matrix4().compose(spot, new Quaternion().setFromAxisAngle(UP, random() * 6), new Vector3(size, size * 0.62, size)));
      }
      const thick = radius * (0.24 + random() * 0.1);
      return tube(line.map((point) => point.toArray() as [number, number, number]), [thick, thick * 0.72, thick * 0.42, 0.1], 8);
    });
    const stand = [new Matrix4().setPosition(base)];
    return [repeat(trunk, wood, stand), repeat(join(...branches), limbs, stand)];
  });
  const kinds = [0, 1].map((variant) => repeat(bush(random, 19, 0.54), green, crowns.filter((_, index) => index % 2 === variant)));
  return still(...meshes, ...kinds);
}
