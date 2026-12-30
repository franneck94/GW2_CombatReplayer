/* The hideout of the Aetherblades: a cave with leaves below its ceiling, thick pipes, pylons of iron, and lamps that shine down in red */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3, type Texture } from "three";
import { bowl, box, join, ring, rod, soften, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { bush } from "../plants.ts";
import { createRandom, createSpaceNoise } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { clearView, hideFromHigh, repeat, UP } from "./tools.ts";

type Place = [x: number, y: number];

/** Places are those of the game, and the ceiling is so many inches above the floor. */
export interface Hideout {
  kind: "hideout";
  wood: number;
  metal: number;
  /** Of the lamps */
  light: number;
  rock: number;
  middle: Place;
  ceiling: number;
  /** Sparks around the place of the fight, with a radius in inches */
  ring: { at: Place; radius: number };
  lamps: Place[];
  pylons: Place[];
  boilers: Place[];
  cargo: Place[];
  planks: Place[];
  pipes: Place[];
  leaves: Place[];
}

/** Of the ceiling, in meters */
const REACH = 47;
/** Lamps hang so much below the ceiling. */
const DROP = 4;

function pipe(points: [number, number, number][], radius: number): BufferGeometry {
  const flanges = points.slice(1, -1).map(([x, y, z], index) => {
    const [from, to] = [new Vector3(...points[index]), new Vector3(...points[index + 2])];
    return rod(radius * 1.3, radius * 1.3, 0.34, 10).applyQuaternion(new Quaternion().setFromUnitVectors(UP, to.sub(from).normalize())).translate(x, y, z);
  });
  return join(tube(points, points.map(() => radius), 9), ...flanges);
}

/** The light is at the origin, and its pipe leads up into the rock. */
function lamp(): BufferGeometry {
  return join(bowl(1.9, Math.PI / 2.2).scale(1, 0.7, 1).translate(0, -0.1, 0), ring(1.92, 0.26).rotateX(Math.PI / 2), rod(2.5, 2.5, 0.22, 18).translate(0, 0.55, 0), rod(0.9, 0.6, 1.1, 10).translate(0, 1.5, 0), pipe([[0, 1.6, 0], [0, 2.7, -0.3], [-0.6, 3.6, -2], [-1.4, 4.2, -5], [-2.2, 5.4, -8]], 0.6));
}

/** A round tower of iron plates with a cage around it */
function pylon(height: number): BufferGeometry {
  return join(
    rod(2.9, 2.6, height, 16).translate(0, height / 2, 0), rod(3.8, 3.4, 1.4, 16).translate(0, 0.7, 0),
    ...Array.from({ length: Math.floor(height / 3) }, (_, row) => ring(3.05, 0.17).rotateX(Math.PI / 2).translate(0, 2 + row * 3, 0)),
    ...Array.from({ length: 12 }, (_, index) => box(0.26, height, 0.3).translate(0, height / 2, 3.1).rotateY((index / 12) * Math.PI * 2)),
  );
}

const boiler = () => join(turned([[0, 0], [3.4, 0], [3.4, 0.8], [3, 1], [3, 5.4], [3.5, 5.6], [3.5, 6.2], [2.3, 7.4], [1.5, 9.6], [1.5, 13], [1.9, 13.2], [1.9, 14], [0, 14]], 18), ring(3.05, 0.2).rotateX(Math.PI / 2).translate(0, 3.2, 0), pipe([[1.2, 11, 0], [3.4, 11.4, 0.6], [4.4, 9, 1], [4.6, 0, 1.2]], 0.42), rod(0.35, 0.3, 6, 7).rotateZ(0.12).translate(-1.6, 15, 0.4));

function cargo(): BufferGeometry {
  const barrel = () => turned([[0, 0], [0.42, 0], [0.55, 0.32], [0.58, 0.62], [0.55, 0.92], [0.42, 1.24], [0, 1.24]], 12);
  const crate = (size: number, height = size) => join(box(size, height, size), ...[-1, 1].flatMap((side) => [-1, 1].map((end) => box(size + 0.08, 0.16, 0.12).translate(0, (end * (height - 0.16)) / 2, (side * size) / 2))));
  return join(barrel(), barrel().translate(1.3, 0, 0.3), barrel().translate(0.6, 0, -1.1), barrel().rotateZ(Math.PI / 2).translate(3, 0.56, 0.9), crate(2.2, 1.9).rotateY(0.3).translate(-2, 0.95, 0.1), crate(1.6).rotateY(0.8).translate(-2, 2.7, 0), crate(2, 1.6).rotateY(-0.2).translate(-4.4, 0.8, 0.6));
}

/** Boards in a stack, and some that lean on it */
function boards(random: () => number): BufferGeometry {
  return join(...Array.from({ length: 34 }, (_, index) => box(5.4 + random() * 1.4, 0.13, 0.5).rotateY((random() - 0.5) * 0.1).translate((random() - 0.5) * 0.7, 0.08 + Math.floor(index / 4) * 0.2, ((index % 4) - 1.5) * 0.62)), ...Array.from({ length: 7 }, (_, index) => box(0.5, 4 + random() * 1.6, 0.12).rotateX(-0.35 - random() * 0.15).rotateZ((random() - 0.5) * 0.2).translate(-3 + index * 0.75, 1.9, -1.6)));
}

export function buildHideout({ wood, metal, light, rock, middle, ceiling, ring: fight, lamps, pylons, boilers, cargo: goods, planks: stacks, pipes, leaves }: Hideout, site: Site, detail: Texture): Parts {
  const random = createRandom(37);
  const [center, top] = [new Vector3(middle[0] * METERS, site.floor, -middle[1] * METERS), ceiling * METERS];
  const timber = clearView(addRelief(new MeshStandardMaterial({ color: wood, roughness: 0.9 }), { contrast: 1 }), site.view);
  const iron = clearView(addRelief(new MeshStandardMaterial({ color: metal, roughness: 0.6, metalness: 0.4 }), { contrast: 0.9 }), site.view);
  /** At places of the game, turned to the middle or as chance has it */
  const at = (places: Place[], up = 0, turn = 0.5) => places.map(([x, y]) => {
    const place = new Vector3(x * METERS, site.floor + up, -y * METERS);
    return new Matrix4().compose(place, new Quaternion().setFromAxisAngle(UP, Math.atan2(center.x - place.x, center.z - place.z) + (random() - 0.5) * turn), new Vector3(1, 1, 1));
  });

  /* rock with lumps, that comes down to the walls */
  const [rings, sides] = [22, 64];
  const [lumps, fine] = [createSpaceNoise(41, 6, 2), createSpaceNoise(42, 6, 3)];
  const positions: number[] = [];
  const point = (row: number, side: number) => {
    const [away, angle] = [(row / rings) * REACH, (side / sides) * Math.PI * 2];
    const [x, z] = [Math.cos(angle) * away * 1.12, Math.sin(angle) * away];
    return [x, top + 1.5 - (lumps(x / 60, 0.3, z / 60) - 0.4) * 9 - (fine(x / 22, 0.6, z / 22) - 0.5) * 4, z];
  };
  for (let row = 0; row < rings; row++) for (let side = 0; side < sides; side++) positions.push(...point(row, side), ...point(row + 1, side), ...point(row, side + 1), ...point(row, side + 1), ...point(row + 1, side), ...point(row + 1, side + 1));
  const vault = new Mesh(soften(new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(positions), 3)), 0.5), hideFromHigh(addRelief(new MeshStandardMaterial({ color: rock, roughness: 1, side: DoubleSide }), { contrast: 1, depth: 1.3 }), site.floor + top - DROP));
  vault.position.copy(center);

  const hanging = at(leaves, top - 0.5, 6).map((matrix) => matrix.multiply(new Matrix4().makeScale(3 + random() * 1.6, -2.4 - random(), 3 + random() * 1.6)));
  const green = hideFromHigh(new MeshStandardMaterial({ color: 0x5c4c28, roughness: 0.9, vertexColors: true, side: DoubleSide }), site.floor + top - 2);
  const lights = at(lamps, top - DROP);
  const bulb = hideFromHigh(new MeshBasicMaterial({ color: new Color(light).multiplyScalar(1.4) }), site.floor + top - DROP);
  const beams = lamps.flatMap(([x, y]) => [0, 1, 2].map((turn) => new Matrix4().compose(new Vector3(x * METERS, site.floor, -y * METERS), new Quaternion().setFromAxisAngle(UP, (turn * Math.PI) / 3), new Vector3(6.4, top - DROP, 1))));
  const shine = buildStream("light", light, beams, detail);
  shine.color.multiplyScalar(0.5);

  const count = 60;
  const radius = fight.radius * METERS;
  const sparks = buildStream("spirit", 0xb8c4d8, Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    return new Matrix4().compose(new Vector3(fight.at[0] * METERS + Math.cos(angle) * radius, site.floor, -fight.at[1] * METERS + Math.sin(angle) * radius), new Quaternion().setFromAxisAngle(UP, Math.PI / 2 - angle), new Vector3((radius * Math.PI * 2 * 1.5) / count, 1.7, 1));
  }), detail);
  sparks.color.multiplyScalar(0.6);

  const tubes = [
    pipe([[0, -1, 0], [0, 5, 0.2], [0.2, 11, 0], [1.6, 13.4, 0.4], [1.8, 18, 0.6], [0.4, 21, 1.4], [0.2, 26, 3]], 0.7),
    pipe([[-2, -1, 0.4], [-2, 7, 0], [-4, 9.4, 0.2], [-4.2, 16, 0.6], [-2, 19, 1.2], [-1.6, 26, 3]], 0.9),
  ];
  const stands = at(pipes, 0, 0.2);
  return {
    object: new Group().add(
      vault, ...[0, 1].map((variant) => repeat(bush(random), green, hanging.filter((_, index) => index % 2 === variant))),
      repeat(lamp(), hideFromHigh(new MeshStandardMaterial({ color: metal, roughness: 0.6, metalness: 0.4 }), site.floor + top - DROP), lights), repeat(rod(1.7, 1.7, 0.12, 20).translate(0, -0.12, 0), bulb, lights),
      repeat(pylon(top + 1), iron, at(pylons), true), repeat(boiler(), iron, at(boilers), true), ...tubes.map((shape, index) => repeat(shape, iron, stands.filter((_, place) => place % 2 === index), true)),
      repeat(cargo(), timber, at(goods, 0, 2), true), repeat(boards(random), timber, at(stacks, 0, 0.8), true), shine.mesh, sparks.mesh,
    ),
    update: (time) => {
      shine.update(time / 1000);
      sparks.update(time / 1000);
    },
  };
}
