/* The long bridge on which the squad comes to Sabetha, from a cliff in the northeast */
import { Mesh, MeshStandardMaterial, type BufferGeometry, type Vector3 } from "three";
import { box, join, rod } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { METERS } from "../space.ts";
import { createRandom } from "./random.ts";
import { BRIDGE_CLIFF } from "./sabetha-camp.ts";

/** In meters from the middle of the platform, to the east and the south */
const START = [20, -18.7];
const END = BRIDGE_CLIFF.map((inches) => inches * METERS);
const LENGTH = Math.hypot(END[0] - START[0], END[1] - START[1]);
const WIDTH = 3.7;
/** The cliff is higher than the platform, and the bridge hangs down a bit between them. */
const RISE = 9;
const SAG = 1.35;

const heightAt = (part: number) => RISE * part - Math.sin(part * Math.PI) * SAG;

function planks(): BufferGeometry {
  const random = createRandom(23);
  const parts: BufferGeometry[] = [];
  const count = Math.round(LENGTH / 0.36);
  for (let index = 0; index < count; index++) {
    const part = (index + 0.5) / count;
    const turn = random() < 0.12 ? (random() - 0.5) * 0.5 : (random() - 0.5) * 0.06;
    parts.push(box(0.31, 0.09, WIDTH * (0.9 + random() * 0.18)).rotateX((random() - 0.5) * 0.05).rotateY(turn).translate(part * LENGTH, heightAt(part) + random() * 0.05, (random() - 0.5) * 0.25));
  }
  const steps = 22;
  for (const side of [-1, 1]) {
    for (let step = 0; step < steps; step++) {
      const [from, to] = [step / steps, (step + 1) / steps];
      const slope = Math.atan2(heightAt(to) - heightAt(from), LENGTH / steps);
      parts.push(box(LENGTH / steps + 0.1, 0.26, 0.16).rotateZ(slope).translate(((from + to) / 2) * LENGTH, (heightAt(from) + heightAt(to)) / 2 - 0.17, side * WIDTH * 0.4));
    }
    for (let post = 0; post <= 8; post++) {
      const out = 0.4 + (post / 8) * (LENGTH - 0.9);
      parts.push(rod(0.13, 0.1, 1.7, 6).rotateZ((random() - 0.5) * 0.2).translate(out, heightAt(out / LENGTH) + 0.5, side * (WIDTH * 0.5 + 0.1)));
    }
  }
  return join(...parts);
}

/** The middle of the platform is at the height of its floor in the scene. */
export function buildGangway(center: Vector3): Mesh {
  const bridge = new Mesh(planks(), addRelief(new MeshStandardMaterial({ color: 0x6f5f54, roughness: 0.95 }), { contrast: 0.95, grain: [1, 1, 0.25] }));
  bridge.castShadow = bridge.receiveShadow = true;
  bridge.position.set(center.x + START[0], center.y - 0.05, center.z + START[1]);
  bridge.rotation.y = Math.atan2(START[1] - END[1], END[0] - START[0]);
  return bridge;
}
