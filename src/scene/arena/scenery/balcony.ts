/* A round balcony of stone high above an arena, on a console that gets narrower to its end, with iron spears as its fence */
import { Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { box, join, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { spear } from "./spears.ts";
import { clearView, repeat, still, UP } from "./tools.ts";

export interface Balcony {
  kind: "balcony";
  /** Its middle in the game */
  at: [x: number, y: number];
  /** In meters, with the height of its floor above that of the arena */
  radius: number;
  up: number;
}

/** Parts of the radius: how far out, and how far below the floor */
const CONSOLE: [out: number, down: number][] = [[0, 0.9], [0.16, 0.88], [0.2, 0.74], [0.42, 0.66], [0.46, 0.5], [0.72, 0.38], [0.77, 0.24], [0.94, 0.17], [1, 0.12], [1.03, 0.1], [1.03, -0.03], [0.96, -0.035], [0.96, 0], [0, 0]];
const SPEARS = 64;

export function buildBalcony({ at, radius, up }: Balcony, site: Site): Parts {
  const random = createRandom(53);
  const middle = new Vector3(at[0] * METERS, site.floor + up, -at[1] * METERS);
  const stone = clearView(addRelief(new MeshStandardMaterial({ color: 0x565d5e, roughness: 0.95 }), { contrast: 1, depth: 1.2, cover: { color: 0x3d4c24, amount: 0.25, size: 5 } }), site.view);
  const iron = clearView(new MeshStandardMaterial({ color: 0x1c1b1b, roughness: 0.55, metalness: 0.5 }), site.view);
  const ribs = Array.from({ length: 18 }, (_, index) => box(0.9, radius * 0.16, 1.2).translate(0, -radius * 0.17, radius * 0.93).rotateY((index / 18) * Math.PI * 2));
  /* half of the circle, on the side of the arena */
  const facing = Math.atan2(site.center.x - middle.x, site.center.z - middle.z);
  const places = Array.from({ length: SPEARS }, (_, index) => {
    const angle = facing + ((index + 0.5) / SPEARS - 0.5) * Math.PI * 1.06;
    const lean = new Quaternion().setFromAxisAngle(new Vector3(Math.cos(angle), 0, -Math.sin(angle)), (random() - 0.4) * 0.16);
    const size = 1.45 + random() * 0.3;
    return new Matrix4().compose(new Vector3(middle.x + Math.sin(angle) * radius * 0.95, middle.y, middle.z + Math.cos(angle) * radius * 0.95), lean.multiply(new Quaternion().setFromAxisAngle(UP, angle)), new Vector3(size, size, size));
  });
  return still(repeat(join(turned(CONSOLE.map(([out, down]): [number, number] => [out * radius, -down * radius]), 48), ...ribs), stone, [new Matrix4().setPosition(middle)], true), repeat(spear(), iron, places));
}
