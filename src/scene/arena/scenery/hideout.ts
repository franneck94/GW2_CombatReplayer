/* The hideout of the Aetherblades in a cave: huts on wooden towers, thick pipes, and lamps that shine down in red */
import { Color, Group, Matrix4, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { bowl, box, join, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { facingCenter, placed, repeat, UP } from "./tools.ts";

export interface Hideout {
  kind: "hideout";
  wood: number;
  metal: number;
  /** Of the lamps */
  light: number;
  towers: number;
  pipes: number;
  lamps: number;
  /** Between the edge and the wall of the cave, in meters */
  gap: number;
}

const DECK = 8.6;
const LAMP_HEIGHT = 19;

/** Four posts with crossed beams between them */
function tower(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const widthAt = (height: number) => 2.7 - (height / DECK) * 0.9;
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) parts.push(rod(0.24, 0.2, DECK + 0.4, 6).rotateX(-z * 0.1).rotateZ(x * 0.1).translate(x * 2.25, DECK / 2, z * 2.25));
  for (let level = 0; level < 3; level++) {
    const [low, high] = [(level * DECK) / 3, ((level + 1) * DECK) / 3];
    const wide = widthAt((low + high) / 2);
    for (let side = 0; side < 4; side++) {
      for (const lean of [-1, 1]) parts.push(box(0.2, Math.hypot(wide * 2, high - low), 0.14).rotateZ(lean * Math.atan2(wide * 2, high - low)).translate(0, (low + high) / 2, wide).rotateY((side * Math.PI) / 2));
      parts.push(box(wide * 2 - 0.4, 0.26, 0.26).translate(0, high, widthAt(high)).rotateY((side * Math.PI) / 2));
    }
  }
  for (let board = 0; board < 9; board++) parts.push(box(0.72, 0.16, 6.6 + (board % 3) * 0.3).translate(-3 + board * 0.75, DECK + 0.25, 0.2));
  return join(...parts);
}

/** It stands on a tower. The roof is made of boards. */
function hut(): BufferGeometry {
  const walls = [-1, 1].flatMap((side) => Array.from({ length: 7 }, (_, index) => join(box(0.62, 3.1 + (index % 2) * 0.12, 0.14).translate(-1.95 + index * 0.65, 1.6, side * 1.7), box(0.14, 3.1, 0.5).translate(side * 2.2, 1.6, -1.5 + index * 0.5))));
  const roof = [-1, 1].flatMap((side) => Array.from({ length: 6 }, (_, index) => box(0.95, 0.12, 2.9).rotateX(side * 0.62).translate(-2.4 + index * 0.96, 3.95 - (index % 2) * 0.08, side * 1.12)));
  const chimney = join(rod(0.3, 0.3, 2.6, 8).translate(1.5, 4.6, -0.8), rod(0.42, 0.42, 0.25, 8).translate(1.5, 5.8, -0.8));
  return join(...walls, ...roof, chimney, box(4.4, 0.2, 0.3).translate(0, 1, 1.85), box(4.4, 0.2, 0.3).translate(0, 2.5, 1.85)).translate(0, DECK + 0.3, -0.6);
}

function windows(): BufferGeometry {
  return join(...[-1.2, 0, 1.2].map((x) => new PlaneGeometry(0.72, 1.1).translate(x, 1.75, 1.79)), new PlaneGeometry(0.8, 1.1).rotateY(Math.PI / 2).translate(2.29, 1.75, 0), new PlaneGeometry(0.8, 1.1).rotateY(-Math.PI / 2).translate(-2.29, 1.75, 0)).translate(0, DECK + 0.3, -0.6);
}

function pipe(points: [number, number, number][], radius: number): BufferGeometry {
  const flanges = points.slice(1, -1).map(([x, y, z], index) => {
    const [from, to] = [new Vector3(...points[index]), new Vector3(...points[index + 2])];
    return rod(radius * 1.3, radius * 1.3, 0.34, 10).applyQuaternion(new Quaternion().setFromUnitVectors(UP, to.sub(from).normalize())).translate(x, y, z);
  });
  return join(tube(points, points.map(() => radius), 9), ...flanges);
}

/** Its pipe comes from the wall behind. The lamp hangs above the origin. */
function lamp(): BufferGeometry {
  return join(
    pipe([[0, -1, -11], [0, 8, -10.6], [0.4, 16, -10], [0.3, LAMP_HEIGHT + 3.6, -6.5], [0, LAMP_HEIGHT + 4.2, -2.4], [0, LAMP_HEIGHT + 1, 0]], 0.42),
    bowl(1.6, Math.PI / 2.2).scale(1, 0.75, 1).translate(0, LAMP_HEIGHT - 0.1, 0), ring(1.62, 0.2).rotateX(Math.PI / 2).translate(0, LAMP_HEIGHT, 0), rod(0.7, 0.5, 0.9, 10).translate(0, LAMP_HEIGHT + 1.3, 0),
  );
}

function cargo(): BufferGeometry {
  const barrel = () => turned([[0, 0], [0.42, 0], [0.55, 0.32], [0.58, 0.62], [0.55, 0.92], [0.42, 1.24], [0, 1.24]], 12);
  return join(barrel(), barrel().translate(1.2, 0, 0.3), barrel().translate(0.6, 0, -1), barrel().rotateZ(Math.PI / 2).translate(2.8, 0.56, 0.9), box(1.5, 1.3, 1.5).rotateY(0.3).translate(-1.8, 0.65, 0.1), box(1.2, 1, 1.2).rotateY(0.8).translate(-1.7, 1.8, 0), box(1.6, 1.1, 1.2).rotateY(-0.2).translate(-3.5, 0.55, 0.6));
}

export function buildHideout({ wood, metal, light, towers, pipes, lamps, gap }: Hideout, site: Site, detail: Texture): Parts {
  const random = createRandom(37);
  const planks = addRelief(new MeshStandardMaterial({ color: wood, roughness: 0.9 }), { contrast: 1 });
  const iron = addRelief(new MeshStandardMaterial({ color: metal, roughness: 0.6, metalness: 0.5 }), { contrast: 0.9 });
  const [glass, bulb] = [new MeshBasicMaterial({ color: new Color(0xffb648).multiplyScalar(1.5) }), new MeshBasicMaterial({ color: new Color(light).multiplyScalar(2.2) })];
  /** Places all around, each one looking to the middle */
  const around = (count: number, shift: number, distance: () => number, turn = 0.4, size = () => 1): Matrix4[] => Array.from({ length: count }, (_, index) => {
    const angle = ((index + shift + (random() - 0.5) * 0.5) / count) * Math.PI * 2;
    const place = site.at(angle, distance(), 0);
    place.y = site.groundAt(place.x, place.z) - 0.1;
    return placed(place, facingCenter(angle).multiply(new Quaternion().setFromAxisAngle(UP, (random() - 0.5) * turn)), size());
  });
  const stands = around(towers, 0.2, () => gap * (0.45 + random() * 0.25), 0.7, () => 0.9 + random() * 0.35);
  const huts = stands.filter((_, index) => index % 4 !== 3);
  const hanging = around(lamps, 0.6, () => 1.5 - random() * 4, 0.2);
  const tubes = [
    pipe([[0, -1, 0], [0, 5, 0.2], [0.2, 11, 0], [2.6, 14, -0.4], [5, 17, -0.8], [5.4, 24, -1.6], [5, 31, -3]], 0.85),
    pipe([[-2, -1, 0.4], [-2, 7, 0], [-4.5, 10, -0.4], [-5, 17, -1], [-2, 21, -1.4], [-1.4, 31, -3]], 1.15),
    pipe([[-7, 3, 0.6], [-3, 3.2, 0.4], [1, 3, 0.6], [5, 4, 0.3], [6.4, 8, 0], [6.6, 18, -1.2], [6.4, 31, -3]], 0.65),
  ];
  const beams = hanging.flatMap((place) => {
    const [position, turn, scale] = [new Vector3(), new Quaternion(), new Vector3()];
    place.decompose(position, turn, scale);
    return [0, Math.PI / 3, (Math.PI * 2) / 3].map((angle) => new Matrix4().compose(position, new Quaternion().setFromAxisAngle(UP, angle), new Vector3(8, LAMP_HEIGHT, 1)));
  });
  const shine = buildStream("light", light, beams, detail);
  shine.color.multiplyScalar(0.6);
  const walls = around(pipes, 0, () => gap * 0.86, 0.3);
  return {
    object: new Group().add(
      repeat(tower(), planks, stands, true), repeat(hut(), planks, huts, true), repeat(windows(), glass, huts),
      ...tubes.map((shape, index) => repeat(shape, iron, walls.filter((_, place) => place % tubes.length === index))),
      repeat(lamp(), iron, hanging), repeat(rod(1.5, 1.5, 0.12, 20).translate(0, LAMP_HEIGHT - 0.05, 0), bulb, hanging),
      repeat(cargo(), planks, around(9, 0.4, () => gap * (0.12 + random() * 0.2), 5), true), shine.mesh,
    ),
    update: (time) => shine.update(time / 1000),
  };
}
