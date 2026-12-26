/* The hall where Deimos is locked up, and what is left of the bridge that leads to his prison */
import { Group, Mesh, MeshStandardMaterial, type Object3D } from "three";
import { box, join, rod } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { METERS } from "../space.ts";
import { buildHall, rectangle, type HallLook } from "./hall.ts";
import type { Disc } from "./plans.ts";
import { createRandom } from "./random.ts";

/** From the map in the game */
const WALLS = [-10800, -7200, -5900, 0].map((value) => value * METERS) as [number, number, number, number];
const LOOK: HallLook = { stone: 0x566069, dark: 0x14191d, leaf: 0x28492a, storeys: [3, 4], stretch: 1.25, isBroken: true };
/** The direction of the bridge in the game, in degrees */
const BRIDGE_ANGLE = 127;
const BRIDGE_WIDTH = 5.4;

/** Planks that get fewer further out, until the bridge sinks into the mist */
function bridge(): Object3D {
  const random = createRandom(61);
  const planks = Array.from({ length: 15 }, (_, index) => {
    const [out, length] = [0.3 + index * 0.62, BRIDGE_WIDTH * (index < 9 ? 1 : 0.35 + random() * 0.6)];
    const shift = index < 9 ? 0 : (random() - 0.5) * (BRIDGE_WIDTH - length);
    return box(length, 0.14, 0.56).rotateZ((random() - 0.5) * 0.05).rotateX((random() - 0.5) * 0.08).translate(shift + (random() - 0.5) * 0.2, -0.12 - (index / 14) ** 2 * 2.6, out);
  });
  const beams = [-1, 0, 1].map((side) => box(0.3, 0.42, 7.5).rotateX(0.13).translate(side * BRIDGE_WIDTH * 0.42, -0.62, 3.6));
  const posts = [-1, 1].flatMap((side) => [0.4, 2.7, 5].map((out) => rod(0.13, 0.11, 1.5, 6).rotateZ((random() - 0.5) * 0.25).translate(side * BRIDGE_WIDTH * 0.47, 0.3 - out * 0.12, out)));
  const mesh = new Mesh(join(...planks, ...beams, ...posts), addRelief(new MeshStandardMaterial({ color: 0x4d5c50, roughness: 0.95 }), { contrast: 0.9, grain: [0.3, 1, 1] }));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** The floor is the height of the platform, and the walls start at the base. */
export function buildLockdown({ x, y, radius }: Disc, floor: number, base: number): Group {
  const angle = (BRIDGE_ANGLE * Math.PI) / 180;
  const planks = bridge();
  planks.position.set((x + Math.cos(angle) * radius) * METERS, floor, -(y + Math.sin(angle) * radius) * METERS);
  planks.rotation.y = angle + Math.PI / 2;
  return new Group().add(buildHall(rectangle(...WALLS), base, LOOK), planks);
}
