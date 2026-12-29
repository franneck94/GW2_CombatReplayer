/* What is on the edge of the platform of Sabetha: rusty ladders, spikes and torches beside the round plates, ropes into the trees, and the ramp in the southwest */
import { Color, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { box, cone, join, mirror, plate, ring, rod, tube } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { METERS } from "../space.ts";
import type { Parts } from "./fixtures/parts.ts";
import { OUTER, TURN } from "./floors/sabetha.ts";
import { createRandom } from "./random.ts";
import { buildStream } from "./streams.ts";

/** In meters */
const [TALL, SHORT] = [7.6, 4.4];
/** Where the ladders are beside the middle of a round plate */
const [NEAR, FAR] = [5.6, 9.4];
/** The ramp in inches from the middle of the platform, to the east and the south, with its height above it */
export const RAMP: [east: number, south: number, height: number][] = [[-985, 590, 0], [-1240, 770, 118], [-1480, 925, 247], [-1660, 1040, 252], [-1690, 1290, 282], [-1500, 1720, 392], [-1180, 2130, 430], [-1240, 2330, 434], [-1800, 2850, 440]];
const RAMP_WIDTH = 3.4;
const FLAME = 0xffa040;

/** Two posts that bend away from the platform with bars between them, for a direction x. The higher one is beside the round plate. */
function ladder(random: () => number): BufferGeometry {
  const bent = (height: number, part: number) => 0.1 + part ** 2.4 * height * 0.16;
  const post = (height: number, z: number) => join(
    tube([0, 0.35, 0.7, 1].map((part) => [bent(height, part), part * height - 0.6, z] as [number, number, number]), [0.17, 0.15, 0.13, 0.11], 7),
    ...[0.1, 0.42, 0.74, 0.98].map((part) => rod(0.27, 0.27, 0.3, 9).rotateX(Math.PI / 2).translate(bent(height, part), part * height - 0.6, z)),
  );
  const bars = Array.from({ length: 7 }, (_, index) => {
    const part = 0.12 + index * 0.135;
    const [from, to] = [new Vector3(bent(TALL, part), part * TALL - 0.6, NEAR), new Vector3(bent(SHORT, part) + 0.05, part * SHORT * 0.98 - 0.6, FAR)];
    const middle = from.clone().lerp(to, 0.5);
    middle.x += 0.35 + random() * 0.2;
    return tube([from.toArray(), middle.toArray(), to.toArray()], [0.075, 0.07, 0.06], 5);
  });
  return join(post(TALL, NEAR), post(SHORT, FAR), ...bars);
}

/** Around one round plate, with x leading outwards */
function plateParts(random: () => number): { iron: BufferGeometry; steel: BufferGeometry } {
  const sides = [ladder(random), mirror(ladder(random)).rotateY(Math.PI)].map((part) => part.translate(OUTER - 0.2, 0, 0));
  const spikes = [-1, 1].map((side) => cone(0.36, 3.6, 5).rotateZ(-Math.PI / 2).translate(1.8, 0, 0).rotateY(-side * 0.62).translate(OUTER + 3.1, -0.5, side * 2.4));
  const torches = [-1, 1].map((side) => join(rod(0.09, 0.07, 1.5, 6).translate(0, 0.7, 0), ring(0.3, 0.05).rotateX(Math.PI / 2).translate(0, 1.95, 0), ring(0.2, 0.05).rotateX(Math.PI / 2).translate(0, 1.5, 0), ...Array.from({ length: 7 }, (_, bar) => rod(0.03, 0.03, 0.6, 4).rotateZ(-0.2).translate(0.26, 1.75, 0).rotateY((bar / 7) * Math.PI * 2))).translate(OUTER - 0.9, 0, side * 5));
  /* shields that hang from the edge */
  const shields = [-1, 1].map((side) => plate([[0, 0], [5.4, 0], [5.4, 2.1], [0, 3.3]], 0.14).rotateX(Math.PI / 2 + 0.75).rotateY(side > 0 ? -Math.PI / 2 : Math.PI / 2).translate(OUTER + 0.5, -0.5, side > 0 ? 5 : -5));
  return { iron: join(...sides, ...spikes, ...torches), steel: join(...shields) };
}

/** Plates of rust with rails and braces along a line of points */
function ramp(random: () => number): { floor: BufferGeometry; rails: BufferGeometry } {
  const points = RAMP.map(([east, south, height]) => new Vector3(east * METERS, height * METERS, south * METERS));
  const [floor, rails]: [BufferGeometry[], BufferGeometry[]] = [[], []];
  points.slice(1).forEach((to, index) => {
    const from = points[index];
    const along = to.clone().sub(from);
    const length = along.length();
    const matrix = new Matrix4().compose(from, new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(-along.z, along.x)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.asin(along.y / length))), new Vector3(1, 1, 1));
    const count = Math.max(1, Math.round(length / 1.7));
    const step = length / count;
    for (let part = 0; part < count; part++) {
      floor.push(box(step - 0.05, 0.14, RAMP_WIDTH).translate((part + 0.5) * step, -0.07 + random() * 0.05, 0).applyMatrix4(matrix));
      for (const side of [-1, 1]) {
        const z = (side * RAMP_WIDTH) / 2;
        rails.push(box(0.1, 1.25, 0.1).translate(part * step, 0.55, z).applyMatrix4(matrix));
        rails.push(box(Math.hypot(step, 0.9), 0.06, 0.05).rotateZ((part % 2 ? 1 : -1) * Math.atan2(0.9, step)).translate((part + 0.5) * step, 0.55, z).applyMatrix4(matrix));
      }
    }
    for (const side of [-1, 1]) for (const [height, thick] of [[1.18, 0.13], [0.1, 0.16], [-0.32, 0.34]]) rails.push(box(length + 0.2, thick, thick * 0.8).translate(length / 2, height, (side * RAMP_WIDTH) / 2).applyMatrix4(matrix));
  });
  return { floor: join(...floor), rails: join(...rails) };
}

/** From the corners of the platform up to the trees */
function ropes(): BufferGeometry {
  return join(...Array.from({ length: 8 }, (_, corner) => {
    const angle = TURN + ((corner + 0.5) / 8) * Math.PI * 2;
    const [out, reach, up] = [(OUTER + 0.2) / Math.cos(Math.PI / 8), 30 + (corner % 3) * 5, 52 + (corner % 2) * 12];
    const at = (part: number): [number, number, number] => [Math.cos(angle) * (out + reach * part), -0.4 + up * part - Math.sin(part * Math.PI) * 5, Math.sin(angle) * (out + reach * part)];
    return tube([at(0), at(0.33), at(0.66), at(1)], [0.11, 0.11, 0.11, 0.11], 6);
  }));
}

/** The middle of the platform is at the height of its floor in the scene. */
export function buildRig(center: Vector3, detail: Texture): Parts {
  const object = new Group();
  const random = createRandom(53);
  const rust = addRelief(new MeshStandardMaterial({ color: 0x40332b, roughness: 0.85, metalness: 0.25 }), { contrast: 1.2 });
  const steel = addRelief(new MeshStandardMaterial({ color: 0x4b586b, roughness: 0.65, metalness: 0.35 }), { contrast: 1 });
  const red = addRelief(new MeshStandardMaterial({ color: 0x553a2e, roughness: 0.85, metalness: 0.25 }), { contrast: 1.2 });
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, turn = 0) => {
    const mesh = new Mesh(geometry, material);
    mesh.rotation.y = -turn;
    mesh.castShadow = mesh.receiveShadow = true;
    object.add(mesh);
  };
  const parts = plateParts(random);
  const flames: Matrix4[] = [];
  for (let side = 0; side < 4; side++) {
    const angle = TURN + (side * Math.PI) / 2;
    add(parts.iron, rust, angle);
    add(parts.steel, steel, angle);
    for (const z of [-5, 5]) {
      const place = new Vector3(OUTER - 0.9, 1.55, z).applyAxisAngle(new Vector3(0, 1, 0), -angle);
      for (const turn of [0, Math.PI / 2]) flames.push(new Matrix4().compose(place, new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn), new Vector3(1.1, 1.9, 1)));
    }
  }
  /* teeth of steel below the edge, on the eight sides */
  const half = OUTER * Math.tan(Math.PI / 8);
  const teeth = Array.from({ length: 8 }, (_, side) => Array.from({ length: 12 }, (_, tooth) => {
    const along = ((tooth + 0.5) / 12) * 2 * half - half;
    return { along, angle: TURN + (side * Math.PI) / 4, isFree: side % 2 === 1 || Math.abs(along) > 4.6 };
  })).flat().filter(({ isFree }) => isFree);
  const blocks = new InstancedMesh(box(0.55, 0.8, 0.95), steel, teeth.length);
  teeth.forEach(({ along, angle }, index) => blocks.setMatrixAt(index, new Matrix4().makeRotationY(-angle).multiply(new Matrix4().makeTranslation(OUTER + 0.2, -0.75, along))));
  object.add(blocks);

  const way = ramp(random);
  add(way.floor, red);
  add(way.rails, rust);
  add(ropes(), addRelief(new MeshStandardMaterial({ color: 0x5d4a34, roughness: 1 }), { contrast: 1 }));
  const stream = buildStream("fire", new Color(FLAME).getHex(), flames, detail);
  object.add(stream.mesh);
  object.position.copy(center);
  return { object, update: (time) => stream.update(time / 1000) };
}
