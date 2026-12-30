/* The fortress of the White Mantle: high walls of large plates with a carved band, round towers with battlements, crowns of iron with a flag on them, stairs and paved courts, and spires */
import { Color, DoubleSide, Mesh, MeshStandardMaterial, Vector3, type BufferGeometry } from "three";
import { box, cone, join, plate, rod, surface, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, still } from "./tools.ts";

type Place = [x: number, y: number];

/** All sizes are in inches of the game, and the heights are those above the floor. */
export interface Citadel {
  kind: "citadel";
  color: number;
  iron: number;
  gold: number;
  cloth: number;
  roof: number;
  /** Their thickness is in meters. Without a bottom they start at the ground. */
  walls: { line: Place[]; top: number; bottom?: number; thick?: number }[];
  towers: { place: Place; radius: number; top: number; bottom?: number; color?: number }[];
  /** With their base and the direction of their flag in degrees */
  crowns: { place: Place; height: number; turn: number }[];
  /** Courts of plates */
  pavings: { west: number; north: number; east: number; south: number; height: number }[];
  /** From below to above. Each step is as wide as the stairs. */
  stairs: { from: [...Place, height: number]; to: [...Place, height: number]; width: number }[];
  spires: { place: Place; radius: number; bottom: number; top: number }[];
  /** With a round arch, that are open or have a door of iron. The turn is in degrees, 0 for one that leads to the north. */
  gates: { place: Place; height: number; width: number; tall: number; turn: number; hasDoor?: boolean }[];
}

const COURSE = 2.9;
const PLATE = 4.2;
const PAVING = 2.5;
const STEP = 0.24;
const [BAND, THICK] = [3, 3];
const [SIDES, MERLONS] = [96, 26];
/** Between the rings on top of a tower, as a part of its radius */
const RINGS = [0.2, 0.46, 0.52, 0.78, 0.84];

export function buildCitadel({ color, iron, gold, cloth, roof, walls, towers, crowns, pavings, stairs, spires, gates }: Citadel, site: Site): Parts {
  const random = createRandom(733);
  const [stones, joints, metal, shining, flags, tiles, beds, round, roofs]: BufferGeometry[][] = [[], [], [], [], [], [], [], [], []];
  /** Around the middle of the arena, so that the numbers stay small */
  const near = ([x, y]: Place, height = 0) => new Vector3(x * METERS - site.center.x, height * METERS, -y * METERS - site.center.z);
  const footOf = ({ x, z }: Vector3) => (site.isGround({ x: x + site.center.x, z: z + site.center.z }) ? site.floorAt(x + site.center.x, z + site.center.z) : site.groundAt(x + site.center.x, z + site.center.z)) - site.floor - 1;
  const put = (pile: BufferGeometry[], part: BufferGeometry, { x, y, z }: Vector3, turn = 0) => pile.push(part.rotateY(turn).translate(x, y, z));

  /** The carved band below the top of a wall, with a line that turns inwards, and small teeth above it */
  const band = (length: number, top: number, thick: number) => {
    const parts = [box(length, 0.35, thick + 0.5).translate(0, top - 0.3, 0), box(length, 0.25, thick + 0.3).translate(0, top - BAND, 0), box(length, 0.25, thick + 0.3).translate(0, top - 1.15, 0)];
    for (let tooth = 0; tooth < length / 0.9; tooth++) parts.push(box(0.4, 0.6, thick + 0.25).translate((tooth + 0.5) * 0.9 - length / 2, top - 0.75, 0));
    for (let knot = 0; knot < Math.floor(length / 2.6); knot++) {
      const at = (knot + 0.5) * (length / Math.floor(length / 2.6)) - length / 2;
      for (const [x, y, wide, tall] of [[-0.9, -2.05, 0.2, 1.5], [0, -1.45, 1.8, 0.2], [0.8, -2, 0.2, 1.1], [0.2, -2.5, 1.1, 0.2], [-0.25, -2.1, 0.2, 0.8]]) parts.push(box(wide, tall, thick + 0.16).translate(at + x, top + y, 0));
    }
    return join(...parts);
  };
  for (const { line, top, bottom, thick = THICK } of walls) line.slice(1).forEach((end, index) => {
    const [from, to] = [near(line[index]), near(end)];
    const along = to.clone().sub(from);
    const [length, turn, middle] = [along.length() + thick * 0.4, Math.atan2(-along.z, along.x), from.clone().add(to).multiplyScalar(0.5)];
    const high = top * METERS;
    const foot = bottom === undefined ? Math.min(footOf(from), footOf(middle), footOf(to)) : bottom * METERS;
    const [rows, count] = [Math.max(1, Math.round((high - foot) / COURSE)), Math.max(1, Math.round(length / PLATE))];
    const [tall, wide] = [(high - foot) / rows, length / count];
    put(joints, box(length - 0.16, high - foot - 0.05, thick - 0.12).translate(0, (high + foot) / 2, 0), middle, turn);
    const plates = Array.from({ length: rows * count }, (_, part) => box(wide - 0.07, tall - 0.07, thick + random() * 0.05).translate((part % count + 0.5) * wide - length / 2, foot + (Math.floor(part / count) + 0.5) * tall, 0));
    for (const side of [-1, 1]) plates.push(box(length, 0.7, 0.5).translate(0, high + 0.3, side * (thick / 2 - 0.1)));
    put(stones, join(...plates, band(length, high, thick)), middle, turn);
  });

  const tint = new Color();
  const shades = Array.from({ length: 64 }, () => 0.86 + random() * 0.24);
  /** A round wall out of plates. Its rows follow each other from below to above. */
  const drum = (radius: number, foot: number, high: number, own: Color, ledges: number[], height = COURSE) => {
    const rows: [up: number, away: number, isJoint: boolean, course: number][] = [];
    const courses = Math.max(2, Math.round((high - foot) / height));
    const tall = (high - foot) / courses;
    for (let course = 0; course < courses; course++) for (const [part, isJoint] of [[0, true], [0.03, false], [0.97, false], [0.999, true]] as const) rows.push([foot + (course + part) * tall, 0, isJoint, course]);
    for (const ledge of ledges) for (const [up, away] of [[-0.3, 0], [-0.28, 0.35], [0.2, 0.35], [0.22, 0]]) rows.push([ledge + up, away, false, 0]);
    rows.sort((a, b) => a[0] - b[0]);
    const blocks = Math.max(12, Math.round((radius * Math.PI * 2) / PLATE));
    /* the joints of every second row are half a block further */
    const parts = [0, 0.016, 0.484, 0.5, 0.516, 0.984];
    const columns = blocks * parts.length;
    return surface(columns, rows.length - 1, (u, v) => {
      const [up, away, isJoint, course] = rows[Math.round(v * (rows.length - 1))];
      const column = Math.round((1 - u) * columns) % columns;
      const angle = ((Math.floor(column / parts.length) + parts[column % parts.length]) / blocks) * Math.PI * 2;
      const reach = radius + away + (high - up) * 0.02;
      const isGap = isJoint || (away === 0 && (column + (course % 2) * 3) % 6 === 0);
      tint.copy(own).multiplyScalar(isGap ? 0.45 : shades[(Math.floor((column + (course % 2) * 3) / 6) * 7 + course * 13) % 64]);
      return [[Math.cos(angle) * reach, up, Math.sin(angle) * reach], tint];
    });
  };
  /** The top of a tower, with rings around its middle */
  const plateau = (radius: number, high: number, own: Color) => surface(SIDES * 2, RINGS.length * 3 + 1, (u, v) => {
    const angle = (u === 1 ? 0 : u) * Math.PI * 2;
    /* three points at each line between two rings */
    const point = Math.round((1 - v) * (RINGS.length * 3 + 1));
    const edge = RINGS[Math.floor((point - 1) / 3)];
    const part = point === 0 ? 0 : edge === undefined ? 1 : edge + (((point - 1) % 3) - 1) * 0.012;
    const ring = RINGS.findIndex((edge) => part < edge);
    const isLine = edge !== undefined && point > 0 && (point - 1) % 3 === 1;
    const sectors = [1, 12, 48, 16, 64][ring] ?? 24;
    const sector = ((angle / (Math.PI * 2)) * sectors) % 1;
    const isGap = isLine || (sectors > 1 && sectors < 30 && sector < 0.02 * sectors / 8);
    const isTooth = sectors > 30 && sector < 0.45;
    tint.copy(own).multiplyScalar((isGap ? 0.5 : isTooth ? 0.75 : 1.12) * (ring % 2 === 0 ? 1 : 0.92));
    return [[Math.cos(angle) * radius * part, high, -Math.sin(angle) * radius * part], tint];
  });
  const merlon = (radius: number) => {
    const wide = ((radius * Math.PI * 2) / MERLONS) * 0.62;
    return join(plate([[-wide / 2, 0], [wide / 2, 0], [wide / 2, 1.45], [wide * 0.3, 2.1], [-wide * 0.3, 2.1], [-wide / 2, 1.45]], 0.85, 0.08), box(wide * 0.7, 1, 1).translate(0, -1.1, 0.35), box(wide * 0.45, 0.6, 0.7).translate(0, -1.8, 0.2));
  };
  for (const { place, radius: inches, top, bottom, color: own = color } of towers) {
    const [middle, radius, high] = [near(place), inches * METERS, top * METERS];
    const foot = bottom === undefined ? footOf(middle) - 1 : bottom * METERS;
    const paint = new Color(own);
    put(round, join(drum(radius, foot, high, paint, [high - 0.3, high - 4.6, high - 6.4, foot + 3].filter((ledge) => ledge > foot + 1)), plateau(radius, high + 0.03, paint)), middle);
    put(stones, join(...Array.from({ length: MERLONS }, (_, index) => merlon(radius).translate(0, high, radius - 0.35).rotateY((index / MERLONS) * Math.PI * 2)), turned([[radius - 0.8, high], [radius - 0.8, high + 0.35], [radius + 0.5, high + 0.35], [radius + 0.5, high - 0.4], [radius, high - 0.7]].reverse() as [number, number][], SIDES)), middle);
  }

  for (const { place, height, turn } of crowns) {
    const [middle, up] = [near(place), height * METERS];
    put(stones, join(rod(2.5, 2.3, 12, 20).translate(0, up - 6, 0), rod(2.4, 2.9, 0.6, 20).translate(0, up - 0.2, 0)), middle);
    const spikes = Array.from({ length: 7 }, (_, index) => join(tube([[2, 0.6, 0], [3.1, 1.6, 0], [2.7, 3.2, 0], [1.9, 5, 0]], [0.55, 0.5, 0.32, 0.03], 6)).rotateY((index / 7) * Math.PI * 2));
    put(metal, join(turned([[0, 0.1], [2.2, 0.1], [3.2, 0.9], [3, 1.2], [2, 0.7], [0, 0.6]], 28), ...spikes, rod(0.13, 0.1, 15, 6).translate(0, 7.5, 0)), middle.clone().setY(up));
    put(shining, join(...Array.from({ length: 7 }, (_, index) => join(tube([[3.25, 1.2, -0.7], [3.55, 1.9, 0], [3.25, 1.2, 0.7]], [0.05, 0.2, 0.05], 5), tube([[3.4, 1.1, 0], [3.35, 2.2, 0], [2.95, 3, 0]], [0.16, 0.2, 0.03], 5)).rotateY((index / 7) * Math.PI * 2))), middle.clone().setY(up));
    const wave = (u: number, v: number) => [0.15 + u * 6.5, 14.4 - v * (6.8 - u * 3.4) - u * 1.4 - (v > 0.99 ? random() * 0.9 : 0), Math.sin(u * 5 + v * 1.4) * 0.55 * u] as [number, number, number];
    const red = new Color(1, 1, 1);
    put(flags, surface(14, 8, (u, v) => [wave(u, v), red]), middle.clone().setY(up), (turn * Math.PI) / 180);
  }

  for (const { west, north, east, south, height } of pavings) {
    const [from, to] = [near([west, north]), near([east, south])];
    const [columns, rows] = [Math.round((to.x - from.x) / PAVING), Math.round((to.z - from.z) / PAVING)];
    const [wide, deep] = [(to.x - from.x) / columns, (to.z - from.z) / rows];
    put(beds, box(to.x - from.x, 0.3, to.z - from.z), new Vector3((from.x + to.x) / 2, height * METERS - 0.145, (from.z + to.z) / 2));
    for (let cell = 0; cell < columns * rows; cell++) put(tiles, box(wide - 0.05, 0.2, deep - 0.05), new Vector3(from.x + ((cell % columns) + 0.5) * wide, height * METERS - 0.07 + random() * 0.012, from.z + (Math.floor(cell / columns) + 0.5) * deep));
  }
  for (const { from, to, width } of stairs) {
    const [low, high] = [near([from[0], from[1]], from[2]), near([to[0], to[1]], to[2])];
    const along = high.clone().sub(low);
    const flat = Math.hypot(along.x, along.z);
    const count = Math.max(1, Math.round(Math.abs(along.y) / STEP));
    const turn = Math.atan2(-along.z, along.x);
    for (let step = 0; step < count; step++) put(tiles, box(flat / count + 0.1, 1.2, width * METERS), low.clone().lerp(high, (step + 0.5) / count).add(new Vector3(0, STEP / 2 - 0.55, 0)), turn);
  }

  for (const { place, radius: inches, bottom, top } of spires) {
    const [middle, radius, foot, high] = [near(place), inches * METERS, bottom * METERS, top * METERS];
    const eaves = high - radius * 5;
    put(round, drum(radius, foot, eaves, new Color(color), [foot + (eaves - foot) * 0.35, eaves - radius], COURSE * 1.8), middle);
    put(metal, join(
      ...Array.from({ length: 8 }, (_, index) => box(radius * 0.13, (eaves - foot) * 0.62, 0.6).translate(0, foot + (eaves - foot) * 0.68, radius + 0.05).rotateY((index / 8) * Math.PI * 2)),
      ...[0.36, 0.7].map((part) => rod(radius + 0.35, radius + 0.35, radius * 0.14, 32).translate(0, foot + (eaves - foot) * part, 0)),
      rod(radius * 1.02, radius * 1.25, radius * 0.5, 32).translate(0, eaves, 0), ...Array.from({ length: 12 }, (_, index) => cone(radius * 0.09, radius * 0.6, 4).translate(0, eaves + radius * 0.5, radius * 1.18).rotateY((index / 12) * Math.PI * 2)),
    ), middle);
    put(roofs, turned([[radius * 1.12, eaves + radius * 0.2], [radius * 0.72, eaves + radius * 1.4], [radius * 0.3, eaves + radius * 3.2], [0.05, high]], 24), middle);
  }

  for (const { place, height, width, tall, turn, hasDoor } of gates) {
    const [middle, wide, high, angle] = [near(place, height), width * METERS, tall * METERS, (turn * Math.PI) / 180];
    const spring = high - wide / 2;
    const arch = (reach: number, thick: number, ahead: number) => tube(Array.from({ length: 13 }, (_, index): [number, number, number] => [Math.cos((index / 12) * Math.PI) * reach, spring + Math.sin((index / 12) * Math.PI) * reach, ahead]), Array(13).fill(thick), 7);
    put(stones, join(...[-1, 1].flatMap((side) => [box(1.2, spring, 3.6).translate(side * (wide / 2 + 0.6), spring / 2, 0), rod(0.5, 0.42, spring, 10).translate(side * (wide / 2 + 0.2), spring / 2, 2), rod(0.5, 0.42, spring, 10).translate(side * (wide / 2 + 0.2), spring / 2, -2)]), ...[-1.5, 0, 1.5].map((ahead) => arch(wide / 2 + 0.6, 0.85, ahead))), middle, angle);
    if (!hasDoor) continue;
    put(metal, join(box(wide, spring, 0.5).translate(0, spring / 2, 0), rod(wide / 2, wide / 2, 0.45, 24).rotateX(Math.PI / 2).translate(0, spring, 0), ...[-0.4, -0.2, 0.2, 0.4].map((part) => box(0.25, spring, 0.8).translate(part * wide, spring / 2, 0)), ...[0.15, 0.5, 0.85].map((part) => box(wide, 0.4, 0.75).translate(0, part * spring, 0)), box(0.12, high * 0.96, 0.95).translate(0, high * 0.48, 0)), middle, angle);
  }

  const stone = (tone: number) => new MeshStandardMaterial({ color: tone, roughness: 0.92 });
  const looks: [BufferGeometry[], MeshStandardMaterial][] = [
    [stones, addRelief(stone(color), { contrast: 0.55, depth: 0.6 })],
    [joints, stone(new Color(color).multiplyScalar(0.35).getHex())],
    [beds, stone(new Color(color).multiplyScalar(0.35).getHex())],
    [round, addRelief(new MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), { contrast: 0.55, depth: 0.6 })],
    [tiles, addRelief(stone(color), { contrast: 0.6, depth: 0.5 })],
    [metal, addRelief(new MeshStandardMaterial({ color: iron, roughness: 0.55, metalness: 0.45 }), { contrast: 0.6 })],
    [shining, addRelief(new MeshStandardMaterial({ color: gold, roughness: 0.6, metalness: 0.3 }), { contrast: 0.6 })],
    [roofs, addRelief(stone(roof), { contrast: 1 })],
    [flags, new MeshStandardMaterial({ color: cloth, roughness: 0.95, side: DoubleSide })],
  ];
  return still(...looks.filter(([parts]) => parts.length > 0).map(([parts, material]) => {
    /* what players stand on stays */
    const mesh = new Mesh(join(...parts), parts === tiles || parts === beds ? material : clearView(material, site.view));
    mesh.position.set(site.center.x, site.floor, site.center.z);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }));
}
