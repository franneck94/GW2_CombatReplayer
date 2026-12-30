/* The dark crystal of Qadim that breaks through the palaces of the djinn: giant black splinters over the cliffs, with violet ones where they come out of the rock */
import { Group, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import { cone, join, soften, tube } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import { createRandom } from "../random.ts";
import { clearView, placed, repeat, UP } from "./tools.ts";

/** Inches from the middle of the land to the east and the south, and above the floor */
export type End = [east: number, south: number, up: number];
/** Both ends, and how wide it is */
export type Splinter = [from: End, to: End, width: number];

/** 1 wide and high. It starts at 0. */
function splinter(seed: number): BufferGeometry {
  const random = createRandom(seed);
  const bend = () => (random() - 0.5) * 0.3;
  return soften(join(tube([[0, 0, 0], [bend(), 0.2, bend()], [bend(), 0.45, bend()], [bend(), 0.7, bend()], [bend(), 1, bend()]], [0.2, 0.42, 0.5, 0.32, 0.01], 6)), 0.3);
}

export function buildVoidCrystals(splinters: Splinter[], shards: number, spot: (...end: End) => Vector3, view: Vector3): Group {
  const random = createRandom(309);
  const object = new Group();
  const dark = clearView(addRelief(new MeshStandardMaterial({ color: 0x1d1b28, roughness: 0.45, metalness: 0.2 }), { contrast: 0.9, depth: 1.6 }), view);
  splinters.forEach(([from, to, width], index) => {
    const [foot, along] = [spot(...from), spot(...to).sub(spot(...from))];
    object.add(repeat(splinter(300 + index), dark, [new Matrix4().compose(foot, new Quaternion().setFromUnitVectors(UP, along.clone().normalize()), new Vector3(width * METERS, along.length(), width * METERS))]));
  });
  const places = Array.from({ length: shards }, () => {
    const [from, to, width] = splinters[Math.floor(random() * splinters.length)];
    const place = spot(...from).lerp(spot(...to), 0.08 + random() * 0.42).add(new Vector3(random() - 0.5, (random() - 0.5) * 0.5, random() - 0.5).multiplyScalar(width * METERS));
    return placed(place, new Quaternion().setFromAxisAngle(new Vector3(random() - 0.5, 0.2, random() - 0.5).normalize(), random() * 2.4), 1.2 + random() * 1.6, 4 + random() * 9);
  });
  const violet = clearView(new MeshStandardMaterial({ color: 0x43206e, emissive: 0x3a10a0, emissiveIntensity: 0.7, roughness: 0.4, flatShading: true }), view);
  object.add(repeat(cone(1, 1, 5), violet, places));
  return object;
}
