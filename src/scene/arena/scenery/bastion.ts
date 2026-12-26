/* The prison around Samarog: huge towers of bricks on feet of sandstone, with broken gray walls between them */
import { Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import { box, crag, join, ring, rod, soften, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { brickMaterial, ruinedWall, wrapped } from "./bricks.ts";
import { hideFromBehind, placed, repeat, still, UP } from "./tools.ts";

/** In meters to the east and the north of the origin, which is a place in the game */
type Place = [east: number, north: number];

export interface Bastion {
  kind: "bastion";
  origin: [x: number, y: number];
  height: number;
  towers: Place[];
  /** The width and the height of each wall, and maybe those of an arch in it */
  walls: { at: Place; size: [width: number, height: number]; arch?: [width: number, height: number] }[];
}

const [WIDTH, DEPTH] = [11, 8];
const FOOT = 4.6;

/** Four sides that lean inwards, with a round pillar at each corner */
function shaft(height: number): BufferGeometry {
  const narrow = (part: BufferGeometry) => {
    const { position } = part.attributes;
    for (let index = 0; index < position.count; index++) {
      const factor = 1 - (position.getY(index) / height) * 0.16;
      position.setX(index, position.getX(index) * factor);
      position.setZ(index, position.getZ(index) * factor);
    }
    return part;
  };
  const pillars = [-1, 1].flatMap((side) => [-1, 1].map((end) => rod(0.95, 0.95, height, 10).translate((side * (WIDTH - 0.5)) / 2, height / 2, (end * (DEPTH - 0.5)) / 2)));
  return wrapped(narrow(join(box(WIDTH, height, DEPTH).translate(0, height / 2, 0), ...pillars)));
}

/** It gets wider to the top, where it carries the tower. */
function foot(): BufferGeometry {
  const half = Math.SQRT2 / 2;
  const block = turned([[0, -2], [1.12, -2], [1.14, 0], [1.16, 2.6], [1.32, 3.4], [1.34, 4.1], [1.1, FOOT + 0.2], [0, FOOT + 0.2]].map(([size, up]) => [size * half, up]), 4, Math.PI / 4);
  return soften(block.scale(WIDTH, 1, DEPTH).toNonIndexed(), 0.2);
}

/** Iron baskets with a fire, at both sides of the front */
const baskets = () => join(...[-0.27, 0.27].map((side) => join(ring(0.42, 0.07).rotateX(Math.PI / 2), ring(0.26, 0.06).rotateX(Math.PI / 2).translate(0, -0.35, 0), rod(0.05, 0.05, 1.1, 5).rotateX(1.1).translate(0, -0.3, -0.6)).translate(side * WIDTH, FOOT + 2.4, DEPTH / 2 + 0.75)));

export function buildBastion({ origin, height, towers, walls }: Bastion, site: Site): Parts {
  const random = createRandom(47);
  const spot = ([east, north]: Place) => new Vector3(origin[0] * METERS + east, 0, -origin[1] * METERS - north);
  /* it looks to the side where the arena is */
  const turnAt = (place: Vector3) => {
    const [x, z] = [site.center.x - place.x, site.center.z - place.z];
    const isSide = Math.abs(x) / site.halfWidth > Math.abs(z) / site.halfDepth;
    return new Quaternion().setFromAxisAngle(UP, isSide ? (Math.sign(x) * Math.PI) / 2 : z > 0 ? 0 : Math.PI);
  };
  const base = (place: Vector3) => place.setY(site.groundAt(place.x, place.z) - 0.4);
  const brick = hideFromBehind(brickMaterial({ tint: [17, 42, 33], spread: 0.6, joint: "#241510", length: [0.55, 1.5], row: 0.27, gap: 0.035, size: 9, dirt: { colors: ["#1c1f16", "#4f5a2c"], amount: 0.14 } }));
  const gray = hideFromBehind(brickMaterial({ tint: [205, 7, 34], spread: 0.45, joint: "#14181b", length: [0.8, 1.9], row: 0.62, size: 11, dirt: { colors: ["#20261f", "#46532c"], amount: 0.2 } }));
  const sand = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0xa8683c, roughness: 0.95 }), { contrast: 0.9, depth: 1.2 }));
  const iron = hideFromBehind(new MeshStandardMaterial({ color: 0x1a1512, roughness: 0.6, metalness: 0.5 }));
  const places = towers.map((tower) => {
    const place = base(spot(tower));
    return placed(place, turnAt(place).multiply(new Quaternion().setFromAxisAngle(UP, (random() - 0.5) * 0.1)), 1);
  });
  const rocks: Matrix4[] = places.flatMap((matrix) => [-1, 1].map((side) => {
    const size = 1.6 + random() * 1.6;
    return new Matrix4().compose(new Vector3(side * (WIDTH * 0.62 + random() * 2), 0.6, DEPTH * 0.5 + random() * 2), new Quaternion().setFromAxisAngle(UP, random() * 6), new Vector3(size, size * 0.7, size)).premultiply(matrix);
  }));
  const pieces = walls.map(({ at, size: [width, tall], arch }, index) => {
    const place = base(spot(at));
    return repeat(ruinedWall({ width, height: tall, thickness: 1.6, arch: arch && { width: arch[0], height: arch[1] } }, 20 + index), gray, [placed(place, turnAt(place), 1)], true);
  });
  return still(repeat(shaft(height).translate(0, FOOT, 0), brick, places, true), repeat(foot(), sand, places, true), repeat(baskets(), iron, places), repeat(soften(crag(1, 1, 1, 12, 9, 4)), gray, rocks, true), ...pieces);
}
