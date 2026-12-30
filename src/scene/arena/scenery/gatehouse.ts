/* The gates of the old fortresses around the river of souls: a pointed arch between two pillars, or a round hall with arches on all sides. In both a door is full of drifting embers. */
import { FrontSide, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Shape, Path, ExtrudeGeometry, Vector3, type BufferGeometry, type Material, type Texture } from "three";
import { box, cone, join, joinMapped, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { brickMaterial, wrapped } from "./bricks.ts";
import { clearView, still, UP } from "./tools.ts";

export interface Gatehouse {
  kind: "gatehouse";
  /** Of its stones: hue, saturation and lightness */
  tint: [number, number, number];
  trim: number;
  embers: number;
  /** All sizes are in inches of the game: the middle of the door or of the hall, and a place that the door faces */
  place: [x: number, y: number];
  facing: [x: number, y: number];
  door: [width: number, height: number];
  /** Above the floor, for the pillars and for the wall of the hall */
  height: number;
  /** Between the middles of both pillars, or the radius of the hall */
  width: number;
  isHall?: boolean;
  /** How far it goes down below the floor */
  foot: number;
}

const BAYS = 12;

/** A wall with an open door, whose top is given by its corners from the left to the right. It looks along z. */
function wall(top: [x: number, y: number][], foot: number, [wide, high]: [number, number] | [0, 0], thick: number): BufferGeometry {
  const shape = new Shape();
  shape.moveTo(top[0][0], -foot);
  shape.lineTo(top[top.length - 1][0], -foot);
  for (const [x, y] of top.toReversed()) shape.lineTo(x, y);
  shape.closePath();
  if (wide > 0) {
    const [half, hole] = [wide / 2, new Path()];
    hole.moveTo(-half, 0).lineTo(half, 0).lineTo(half, high - half).absarc(0, high - half, half, 0, Math.PI, false).lineTo(-half, 0);
    shape.holes.push(hole);
  }
  return wrapped(new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -thick / 2));
}

/** A pointed arch as a line, from the left to the right */
const pointed = (half: number, spring: number, top: number, z: number): [number, number, number][] => [
  [-half, 0, z], [-half, spring, z], [-half * 0.72, spring + (top - spring) * 0.55, z], [-half * 0.36, spring + (top - spring) * 0.86, z], [0, top, z],
  [half * 0.36, spring + (top - spring) * 0.86, z], [half * 0.72, spring + (top - spring) * 0.55, z], [half, spring, z], [half, 0, z],
];

/** Lamps that hang from chains above a door */
function lamps(wide: number, high: number, z: number): BufferGeometry[] {
  return [-0.62, -0.4, -0.14, 0.14, 0.4, 0.62].flatMap((part, index) => {
    const [x, low] = [part * wide, high * (1.04 - Math.abs(part) * 0.5)];
    const long = high * 0.62 + (index % 2) * 1.5;
    return [rod(0.07, 0.07, long, 4).translate(x, low + long / 2, z), ring(0.75, 0.09).rotateX(Math.PI / 2).translate(x, low, z), cone(0.74, 1, 7).rotateX(Math.PI).translate(x, low - 0.5, z), cone(0.6, 0.9, 5).translate(x, low + 0.5, z)];
  });
}

/** A pillar of the gate: it is thinner in its middle, and carries a round platform */
function pillar(radius: number, high: number, foot: number): BufferGeometry {
  const profile: [number, number][] = [[1.25, -foot], [1.25, high * 0.06], [1.12, high * 0.09], [0.72, high * 0.24], [0.68, high * 0.66], [1, high * 0.8], [1.02, high * 0.84], [1.3, high * 0.86], [1.34, high * 0.96], [1.12, high]];
  return turned(profile.map(([part, y]) => [part * radius, y]), 8, Math.PI / 8);
}
const ribs = (radius: number, high: number): BufferGeometry[] => Array.from({ length: 8 }, (_, side) => {
  const line = ([[1.24, 0], [1.14, 0.09], [0.77, 0.24], [0.73, 0.66], [1.04, 0.8]] as const).map(([part, up]): [number, number, number] => [0, up * high, part * radius * 1.02]);
  return tube(line, [0.42, 0.4, 0.3, 0.3, 0.42], 5).rotateY((side * Math.PI) / 4 + Math.PI / 8);
});

/** The stones and what is carved, both from the middle of the door and looking along z */
type Pieces = [stones: BufferGeometry[], trims: BufferGeometry[]];

function gate({ width, height, door, foot }: Record<"width" | "height" | "foot", number> & { door: [number, number] }): Pieces {
  const [half, peak, thick] = [width / 2, height * 1.36, 5];
  const radius = width * 0.095;
  const stones = [wall([[-half, height * 0.82], [-half * 0.5, height * 1.02], [0, peak], [half * 0.5, height * 1.02], [half, height * 0.82]], foot, door, thick)];
  const front = thick / 2;
  const [wide, high] = door;
  return [stones, [
    /* the steep roof line, the arch below it and the frame of the door */
    ...[-1, 1].map((side) => tube([[side * half, height * 0.84, 0], [side * half * 0.5, height * 1.04, 0], [0, peak + 0.4, 0]], [1.3, 1.3, 1.5], 6)),
    tube(pointed(half * 0.78, height * 0.36, height * 1.1, front + 0.2), [0.7, 0.8, 0.95, 0.95, 1, 0.95, 0.95, 0.8, 0.7], 7), tube(pointed(half * 0.7, height * 0.34, height * 0.99, front + 0.1), [0.35, 0.4, 0.45, 0.45, 0.45, 0.45, 0.45, 0.4, 0.35], 6),
    ...[-1, 1].flatMap((side) => [box(1.3, high * 1.2, 1.4).translate(side * (wide / 2 + 1.2), high * 0.6, front + 0.4), box(0.7, high * 1.2, 1.1).translate(side * (wide / 2 + 2.8), high * 0.6, front + 0.3)]),
    box(wide + 8, 1.2, 1.8).translate(0, high * 1.22, front + 0.5), box(wide + 6.4, 0.5, 1.5).translate(0, high * 1.13, front + 0.4),
    ...[-1, 1].flatMap((side) => [pillar(radius, height, foot), ...ribs(radius, height)].map((part) => part.translate(side * half, 0, front))),
  ]];
}

/** The door is in the first of its bays, and the hall is behind it. */
function hall({ width: radius, height, door, foot }: Record<"width" | "height" | "foot", number> & { door: [number, number] }): Pieces {
  const [stones, trims]: Pieces = [[], []];
  const side = 2 * radius * Math.tan(Math.PI / BAYS);
  const flat = radius;
  for (let bay = 0; bay < BAYS; bay++) {
    const isDoor = bay === 0;
    const place = (part: BufferGeometry, x = 0, z = 0) => part.translate(x, 0, z + flat).rotateY((bay / BAYS) * Math.PI * 2).translate(0, 0, -flat);
    stones.push(place(wall([[-side / 2, height * 0.9], [side / 2, height * 0.9]], foot, isDoor ? door : [0, 0], 3)));
    const arch = [side * 0.42, height * 0.36, height * 0.72, 1.7] as const;
    trims.push(
      place(tube(pointed(...arch), [0.5, 0.6, 0.7, 0.7, 0.75, 0.7, 0.7, 0.6, 0.5], 6)),
      place(join(box(side * 1.05, 1.5, 4.6).translate(0, height * 0.98, 0), box(side * 1.03, height * 0.05, 3.8).translate(0, height * 0.93, 0), box(side * 1.04, 0.7, 4.2).translate(0, height * 0.82, 0))),
      /* the pillars get wider to the ground in steps */
      place(join(box(2.6, height * 0.9, 3.4).translate(0, height * 0.45, 0), box(3.4, height * 0.2 + foot, 5.2).translate(0, (height * 0.2 - foot) / 2, 0.6), box(3.7, height * 0.1, 4.6).translate(0, height * 0.93, 0.5)), side / 2),
    );
    /* smaller arches with two blind windows in the closed bays */
    if (!isDoor) trims.push(...[-1, 1].map((x) => place(tube(pointed(side * 0.13, height * 0.22, height * 0.33, 1.6), [0.3, 0.32, 0.35, 0.35, 0.35, 0.35, 0.35, 0.32, 0.3], 5), x * side * 0.17)));
    /* the beams that carry the roof */
    trims.push(tube([[0, height, radius * 0.98], [0, height * 1.1, radius * 0.7], [0, height * 1.14, radius * 0.4]], [0.9, 0.7, 0.6], 5).rotateY(((bay + 0.5) / BAYS) * Math.PI * 2).translate(0, 0, -flat));
  }
  trims.push(ring(radius * 0.4, 1).rotateX(Math.PI / 2).translate(0, height * 1.14, -flat));
  return [stones, trims];
}

export function buildGatehouse({ tint, trim, embers, place: [x, y], facing, door, height, width, isHall, foot }: Gatehouse, site: Site, detail: Texture): Parts {
  const size = { width: width * METERS, height: height * METERS, foot: foot * METERS, door: door.map((length) => length * METERS) as [number, number] };
  const place = new Vector3(x * METERS, site.floor, -y * METERS);
  const turn = new Quaternion().setFromAxisAngle(UP, Math.atan2(facing[0] - x, y - facing[1]));
  const [stones, trims] = isHall ? hall(size) : gate(size);
  const [wide, high] = size.door;
  const brick = clearView(brickMaterial({ tint, spread: 0.5, joint: "#14161a", length: [1.1, 2.6], row: 0.62, gap: 0.05, size: 17, dirt: { colors: ["#171b1e", "#3b3a33"], amount: 0.42 } }, { contrast: 0.8, depth: 0.9 }), site.view);
  const carved = clearView(addRelief(new MeshStandardMaterial({ color: trim, roughness: 0.95 }), { contrast: 1.15, depth: 1.1, grain: [1, 0.6, 1] }), site.view);
  const iron = clearView(new MeshStandardMaterial({ color: 0x1b1512, roughness: 0.7, metalness: 0.4 }), site.view);
  const dark = clearView(new MeshBasicMaterial({ color: 0x090806 }), site.view);
  const meshes = [
    new Mesh(joinMapped(...stones), brick), new Mesh(join(...trims), carved), new Mesh(join(...lamps(wide, high, 5)), iron),
    /* nobody sees what is behind the embers */
    new Mesh(box(wide, high, 0.3).translate(0, high / 2, -2.2), dark),
  ];
  if (isHall) {
    const roof = clearView(addRelief(new MeshStandardMaterial({ color: 0x6d6655, roughness: 1 }), { contrast: 1.2, grain: [1, 1, 1] }), site.view);
    const [radius, top] = [size.width, size.height];
    meshes.push(new Mesh(turned([[radius, top * 0.98], [radius * 0.7, top * 1.08], [radius * 0.4, top * 1.12]], 36).translate(0, 0, -radius), roof));
  }
  for (const mesh of meshes) {
    mesh.position.copy(place);
    mesh.quaternion.copy(turn);
    mesh.castShadow = mesh.receiveShadow = true;
  }
  const here = new Matrix4().compose(place, turn, new Vector3(1, 1, 1));
  const drift = buildStream("steam", embers, [-0.3, 0, 0.3].map((part, index) => here.clone().multiply(new Matrix4().compose(new Vector3(part * wide, high * 0.02, -1.4 + index * 0.5), new Quaternion(), new Vector3(wide * 0.62, high * 0.95, 1)))), detail);
  /* from behind the hall is not there, so the embers would float in the air */
  (drift.mesh.material as Material).side = FrontSide;
  return { object: still(...meshes, drift.mesh).object, update: (time) => drift.update(time / 1000) };
}
