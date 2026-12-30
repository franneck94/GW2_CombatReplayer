/* What stands around the roofs of Kaineng Overlook: watchtowers, a gate with a round passage, a palace, gardens, and dark tiled roofs far below */
import { Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, type BufferGeometry, type Material, type Vector3 } from "three";
import { ball, box, join, ring, rod } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import { createRandom } from "../random.ts";
import { curvedRoof } from "./pagodas.ts";
import { clearView } from "./tools.ts";

/** In inches to the east and south of the middle and above its floor, with the angle in degrees counterclockwise from the east */
export type Spot = [east: number, south: number, up: number, degrees: number];

/** Half of the sizes in meters */
export interface OverlookPlan {
  /** Their flat tops, where somebody can stand */
  towers: { at: Spot; half: [width: number, depth: number]; isRed?: boolean }[];
  /** What the roofs of the arena stand on. A crate is made of green panels between beams. */
  bases: { at: Spot; half: [width: number, depth: number]; isCrate?: boolean }[];
  gate: Spot;
  /** Blocks of stone with a red pavilion on them, and a round door in their front */
  palaces: { at: Spot; half: [width: number, depth: number] }[];
  houses: { at: Spot; half: [width: number, depth: number] }[];
  gardens: { at: Spot; half: [width: number, depth: number]; trees: [along: number, across: number, size: number][] }[];
  bridge: { from: [east: number, south: number]; to: [east: number, south: number]; width: number; lift: number };
}

/** They stand in the city, further down than anybody can see. */
const FOOT = -75;
const PIECES = ["stone", "wood", "red", "tiles", "green", "grass", "blossom", "jade", "window"] as const;
type Piece = (typeof PIECES)[number];

/** A block with four sides that gets wider to its foot */
const stump = ([width, depth]: number[], [top, bottom]: number[], flare: number) =>
  rod((width + flare) * Math.SQRT2, width * Math.SQRT2, top - bottom, 4).rotateY(Math.PI / 4).scale(1, 1, depth / width).translate(0, (top + bottom) / 2, 0);

export function buildOverlook(plan: OverlookPlan, middle: Vector3): Group {
  const random = createRandom(211);
  const either = (reach: number) => (random() - 0.5) * reach;
  const emptyPiles = () => new Map<Piece, BufferGeometry[]>(PIECES.map((piece) => [piece, []]));
  const [city, bases] = [emptyPiles(), emptyPiles()];
  /** What is added at a spot has its origin there, and +z leads to its front. */
  const at = ([east, south, up, degrees]: Spot, piles = city) => (piece: Piece, ...shapes: BufferGeometry[]) => {
    for (const shape of shapes) piles.get(piece)!.push(shape.rotateY((degrees * Math.PI) / 180).translate(east * METERS, up * METERS, south * METERS));
  };
  const onSides = (paint: (side: number, half: number, front: number) => BufferGeometry[], [width, depth]: number[]) =>
    [0, 1, 2, 3].flatMap((side) => paint(side, side % 2 ? depth : width, side % 2 ? width : depth).map((shape) => shape.rotateY((side * Math.PI) / 2)));

  for (const { at: spot, half: [width, depth], isRed } of plan.towers) {
    const add = at(spot);
    const wood = isRed ? "red" : "wood";
    add("stone", box(width * 2 - 0.4, 0.5, depth * 2 - 0.4).translate(0, -0.55, 0));
    add("tiles", curvedRoof(width - 0.4, depth - 0.4, 0.96, 4.2, 2.6).translate(0, -3.4, 0), curvedRoof(width + 0.6, depth + 0.6, 0.86, 3.8, 2.4).translate(0, -9.2, 0));
    add(wood, box(width * 1.7, 3.4, depth * 1.7).translate(0, -5, 0), box(width * 1.86, 6.4, depth * 1.86).translate(0, -11.6, 0));
    add(wood, ...onSides((_, own, front) => [
      ...Array.from({ length: 9 }, (_, index) => box(0.3, 6.4, 0.3).translate((index / 4 - 1) * own, -11.6, front)),
      ...Array.from({ length: 5 }, (_, index) => box(0.34, 0.5, 3).translate((index / 2 - 1) * own * 0.9, -7.2, front * 0.9 + 0.8)),
      ...Array.from({ length: 5 }, (_, index) => box(0.34, 0.5, 3).translate((index / 2 - 1) * own * 0.8, -3.6, front * 0.8 + 0.8)),
      box(own * 2 + 0.5, 0.35, 0.45).translate(0, -14.7, front), box(own * 2 + 0.4, 0.3, 0.4).translate(0, -10, front),
    ], [width, depth]));
    add("window", ...onSides((_, own, front) => [-0.6, 0.6].map((x) => new PlaneGeometry(0.8, 4.2).translate(x * Math.min(1, own / 5), -12, front * 0.93 + 0.12)), [width, depth]));
    add("stone", box(width * 2 + 1.4, 0.6, depth * 2 + 1.4).translate(0, -15.1, 0), stump([width + 0.3, depth + 0.3], [-15.3, FOOT], 6));
  }

  for (const { at: spot, half: [width, depth], isCrate } of plan.bases) {
    const add = at(spot, bases);
    if (isCrate) {
      const [rows, step] = [11, 3.1];
      add("green", box(width * 2 - 2.4, -FOOT, depth * 2 - 2.4).translate(0, FOOT / 2 - 3, 0));
      add("wood", ...onSides((_, own, front) => [
        ...Array.from({ length: 8 }, (_, index) => box(0.45, -FOOT, 0.4).translate((index / 3.5 - 1) * (own - 1.2), FOOT / 2 - 3, front - 1.1)),
        ...Array.from({ length: rows }, (_, row) => box(own * 2 - 1.8, 0.4, 0.5).translate(0, -4.6 - row * step, front - 1.05)),
      ], [width, depth]));
      continue;
    }
    /* two steps of pale stone with bands of green between them */
    add("green", box(width * 2 - 0.6, 1.4, depth * 2 - 0.6).translate(0, -4.9, 0), box(width * 2 + 4.6, 0.3, depth * 2 + 4.6).translate(0, -10.2, 0));
    add("stone", box(width * 2 + 0.8, 5, depth * 2 + 0.8).translate(0, -7.9, 0), stump([width + 3.4, depth + 3.4], [-10.4, FOOT], 5), ...onSides((_, own, front) => [box(own * 2 + 6.8, 1.3, 0.5).translate(0, -9.9, front + 3.2)], [width, depth]));
    add("wood", ...onSides((_, own, front) => [-0.8, -0.4, 0, 0.4, 0.8].map((part) => box(own * 0.3, 1.1, 0.1).translate(part * own, -7.4, front + 0.4)), [width, depth]));
  }

  const gate = at(plan.gate);
  gate("stone", ring(3.5, 0.45).translate(0, 5, 0.2), box(24, 1.6, 2.6).translate(0, -0.4, 0), stump([12.4, 1.6], [-1, FOOT], 1));
  gate("red", ...[-10.6, -5.4, 5.4, 10.6].map((x) => rod(0.55, 0.5, Math.abs(x) > 6 ? 9 : 14, 8).translate(x, Math.abs(x) > 6 ? 4.5 : 7, 0)), ...[9.3, 10.7, 12.7].map((y) => box(11.4, 0.55, 0.8).translate(0, y, 0)), ...[-8, 8].flatMap((x) => [6.4, 7.8].map((y) => box(5.6, 0.45, 0.7).translate(x, y, 0))));
  /* a lattice around the round passage */
  gate("red", ...Array.from({ length: 15 }, (_, index) => (index - 7) * 0.72).flatMap((x) => {
    const free = Math.sqrt(Math.max(0, 3.6 ** 2 - x * x));
    return [box(0.12, 4.4 - free + 0.1, 0.12).translate(x, 5 + free + (4.4 - free) / 2, 0), box(0.12, 4.6 - free, 0.12).translate(x, (4.6 - free) / 2 + 0.3, 0)];
  }), ...[9.7, 10.1].map((y) => box(10.6, 0.12, 0.2).translate(0, y, 0)));
  gate("tiles", curvedRoof(5.6, 1, 0.5, 2.2, 2).translate(0, 13.3, 0), ...[-1, 1].map((side) => curvedRoof(2.9, 0.9, 0.5, 1.9, 1.7).translate(side * 8.6, 8.6, 0)), ...[-1, 1].map((side) => curvedRoof(1.6, 0.8, 0.5, 1.4, 1.3).translate(side * 6.4, 11.2, 0)));

  for (const { at: spot, half: [width, depth] } of plan.palaces) {
    const add = at(spot);
    add("stone", stump([width, depth], [0, FOOT], 7), box(width * 2 + 1.4, 1, depth * 2 + 1.4).translate(0, 0.2, 0), box(width * 1.1, 20, 1).translate(0, -13, depth + 1), ring(4.9, 0.7).translate(0, -15.5, depth + 1.7));
    add("red", ball(4.8, 3).scale(1, 1, 0.12).translate(0, -15.5, depth + 1.5), box(width * 1.1, 0.5, depth * 1.1).translate(0, 8.2, 0), ...[-1, 0, 1].flatMap((x) => [-1, 1].map((z) => rod(0.5, 0.45, 8, 8).translate(x * width * 0.52, 4.2, z * depth * 0.5))), box(width * 0.7, 6, depth * 0.6).translate(0, 3.5, 0));
    add("tiles", curvedRoof(width * 0.62, depth * 0.62, 0.72, 3, 2).translate(0, 8.4, 0), curvedRoof(width * 0.42, depth * 0.42, 0.25, 3, 4).translate(0, 11.6, 0));
    add("red", box(width * 0.8, 2, depth * 0.8).translate(0, 10.8, 0));
    add("window", ...[-0.26, 0.26].map((x) => new PlaneGeometry(1.6, 3).translate(x * width, 4, depth * 0.3 + 0.06)));
  }

  for (const { at: spot, half: [width, depth] } of plan.houses) {
    const add = at(spot);
    add("tiles", curvedRoof(width, depth, width > depth * 1.4 ? 0.34 : 0.12, 2.6, Math.min(width, depth) * 0.55).translate(0, 0, 0));
    /* the pale ridge on top */
    add("stone", box(width * 0.8, 0.5, 0.5).translate(0, Math.min(width, depth) * 0.55 + 0.1, 0));
    add("wood", box(width * 2 - 0.6, 30, depth * 2 - 0.6).translate(0, -14.6, 0));
    if (random() < 0.6) add("window", ...[-0.5, 0.4].map((x) => new PlaneGeometry(1.2, 1.6).translate(x * width, -2.4, depth - 0.2)));
  }

  for (const { at: spot, half: [width, depth], trees } of plan.gardens) {
    const add = at(spot);
    add("stone", box(width * 2 + 1.6, 40, depth * 2 + 1.6).translate(0, -20.4, 0));
    add("grass", box(width * 2, 0.6, depth * 2).translate(0, 0, 0));
    for (const [along, across, size] of trees) {
      add("wood", rod(0.36 * size, 0.18 * size, 3.4 * size, 6).rotateZ(either(0.3)).translate(along, 1.6 * size, across));
      add("blossom", ...Array.from({ length: 9 }, () => ball((0.9 + random() * 0.9) * size, 1).scale(1.3, 0.5, 1.3).translate(along + either(5) * size, (3 + random() * 1.7) * size, across + either(5) * size)));
    }
  }

  /* a path of shining tiles leads to the round lift */
  const { from, to, width, lift } = plan.bridge;
  const [along, turn] = [Math.hypot(to[0] - from[0], to[1] - from[1]) * METERS, (Math.atan2(from[1] - to[1], to[0] - from[0]) * 180) / Math.PI];
  const bridge = at([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0, turn]);
  const [columns, rows] = [Math.round(along / 1.3), Math.round(width / 1.3)];
  bridge("jade", ...Array.from({ length: columns * rows }, (_, index) => box(1.16, 0.1, 1.16).translate(((index % columns) + 0.5) * (along / columns) - along / 2, -0.12, (Math.floor(index / columns) + 0.5) * (width / rows) - width / 2)));
  const plate = at([to[0] + ((to[0] - from[0]) / along) * lift, to[1] + ((to[1] - from[1]) / along) * lift, 0, 0]);
  plate("green", ring(lift, 0.5).rotateX(Math.PI / 2));
  plate("wood", rod(lift, lift, 0.3, 28).translate(0, -0.3, 0), rod(1.6, 1.2, -FOOT, 10).translate(0, FOOT / 2, 0));

  const matt = (color: number, contrast = 0.8) => addRelief(new MeshStandardMaterial({ color, roughness: 0.92 }), { contrast });
  const looks = (): Record<Piece, Material> => ({
    stone: matt(0x756f64, 0.45), wood: matt(0x3d2c22), red: matt(0x7e2c1e), tiles: new MeshStandardMaterial({ color: 0x2f393d, roughness: 0.75, side: 2 }), green: matt(0x1f5a3c), grass: matt(0x2c4a22), blossom: matt(0xc07a92, 0.5),
    jade: new MeshStandardMaterial({ color: 0x1f8f88, emissive: new Color(0x18b8a4), emissiveIntensity: 0.55, roughness: 0.3, transparent: true, opacity: 0.8 }),
    window: new MeshBasicMaterial({ color: new Color(0xffc070).multiplyScalar(0.8) }),
  });
  /* what the arena stands on is always there */
  return new Group().add(...[city, bases].flatMap((piles) => {
    const materials = looks();
    return PIECES.filter((piece) => piles.get(piece)!.length > 0).map((piece) => {
      const mesh = new Mesh(join(...piles.get(piece)!), piles === city ? clearView(materials[piece], middle) : materials[piece]);
      mesh.position.copy(middle);
      mesh.receiveShadow = true;
      return mesh;
    });
  }));
}
