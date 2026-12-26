/* The bridge on which the squad comes to Sabetha, and the huge stump of a tree at its other end */
import { Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import { box, cone, crag, join, rod } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { scatter } from "./props.ts";
import { createRandom } from "./random.ts";
import { clearView, UP } from "./scenery/tools.ts";

/** In meters from the middle of the platform, to the east and the south */
const START = [20, -18.7];
const END = [34.6, -32.4];
const LENGTH = Math.hypot(END[0] - START[0], END[1] - START[1]);
const WIDTH = 3.7;
/** The stump is higher than the platform, and the bridge hangs down a bit between them. */
const RISE = 2.5;
const SAG = 0.4;
/** The stump is a half circle of splinters around a place to stand. */
const STUMP = { radius: 9, depth: 34, splinters: 17 };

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
  const steps = 10;
  for (const side of [-1, 1]) {
    for (let step = 0; step < steps; step++) {
      const [from, to] = [step / steps, (step + 1) / steps];
      const slope = Math.atan2(heightAt(to) - heightAt(from), LENGTH / steps);
      parts.push(box(LENGTH / steps + 0.1, 0.26, 0.16).rotateZ(slope).translate(((from + to) / 2) * LENGTH, (heightAt(from) + heightAt(to)) / 2 - 0.17, side * WIDTH * 0.4));
    }
    for (const out of [0.4, LENGTH - 0.5]) parts.push(rod(0.13, 0.1, 1.7, 6).rotateZ((random() - 0.5) * 0.2).translate(out, heightAt(out / LENGTH) + 0.5, side * (WIDTH * 0.5 + 0.1)));
  }
  return join(...parts);
}

/** Splinters of wood that are as high as a house, with a gap where the bridge arrives */
function stump(): BufferGeometry {
  const random = createRandom(5);
  const { radius, depth, splinters } = STUMP;
  const middle = LENGTH + radius - 1;
  const wood = Array.from({ length: splinters }, (_, index) => {
    const angle = Math.PI + 0.42 + (index / (splinters - 1)) * (Math.PI * 2 - 0.84);
    const [size, top] = [3.4 + random() * 2.2, 1.5 + random() * 4.5];
    return crag(size * 1.5, depth + top, size * 1.9, 40 + index, 9, 5).rotateY(-angle).translate(middle + Math.cos(angle) * radius, RISE + (top - depth) / 2, Math.sin(angle) * radius);
  });
  const edge = [-1, 1].map((side) => cone(2.2, depth, 6).rotateX(Math.PI).translate(LENGTH + 1.4, RISE - depth / 2 - 0.15, side * 2.6));
  return join(...wood, ...edge, rod(radius * 0.8, radius * 1.05, depth, 12).translate(middle, RISE - depth / 2 - 0.12, 0));
}

/** The middle of the platform is at the height of its floor in the scene. */
export function buildGangway(center: Vector3): Group {
  const bridge = new Mesh(planks(), addRelief(new MeshStandardMaterial({ color: 0x6f655c, roughness: 0.95 }), { contrast: 0.95, grain: [1, 1, 0.25] }));
  const wood = clearView(addRelief(new MeshStandardMaterial({ color: 0x6b4a33, roughness: 1 }), { contrast: 1, grain: [1.2, 0.12, 1.2], cover: { color: 0x4a5426, amount: 0.75, size: 2 } }), center);
  const cliff = new Mesh(stump(), wood);
  const turned = new Group().add(bridge, cliff);
  for (const mesh of [bridge, cliff]) mesh.castShadow = mesh.receiveShadow = true;
  turned.position.set(center.x + START[0], center.y - 0.05, center.z + START[1]);
  turned.rotation.y = Math.atan2(START[1] - END[1], END[0] - START[0]);
  turned.updateMatrix();
  const random = createRandom(77);
  const ferns = Array.from({ length: 22 }, () => {
    const angle = Math.PI + 0.5 + random() * (Math.PI * 2 - 1);
    const out = STUMP.radius - 3.2 + random() * 1.4;
    const place = new Vector3(LENGTH + STUMP.radius - 1 + Math.cos(angle) * out, RISE - 0.1, Math.sin(angle) * out).applyMatrix4(turned.matrix);
    return new Matrix4().compose(place, new Quaternion().setFromAxisAngle(UP, random() * 6), new Vector3().setScalar(0.9 + random()));
  });
  return new Group().add(turned, ...scatter("ferns", 0x4d6a2a, ferns, center, random));
}
