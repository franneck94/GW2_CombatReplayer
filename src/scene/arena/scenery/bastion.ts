/* The prison around Samarog: huge towers of bricks on feet of sandstone, with broken gray walls between them */
import { AdditiveBlending, CanvasTexture, DoubleSide, Matrix4, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { box, crag, join, ring, rod, soften, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { bush, vine } from "../plants.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { brickMaterial, ruinedWall, wrapped } from "./bricks.ts";
import { clearView, hideFromBehind, placed, repeat, still, UP } from "./tools.ts";

/** In meters to the east and the north of the origin, which is a place in the game */
type Place = [east: number, north: number];

export interface Bastion {
  kind: "bastion";
  origin: [x: number, y: number];
  height: number;
  /** Those that stand on something else have a height for their feet, in meters above the floor. */
  towers: (Place | { at: Place; up: number })[];
  /** Of the bricks of the towers, as hue, saturation and lightness */
  tint?: [number, number, number];
  /** Iron baskets with fires on the towers. All have them without it. */
  hasFires?: boolean;
  /** More of them far away, with the height of their feet above the floor */
  far?: { at: Place; up: number }[];
  /** Between two towers, from this height on */
  arches?: { from: Place; to: Place; spring: number; isBroken?: boolean }[];
  /** The width and the height of each wall, and maybe those of an arch in it */
  walls: { at: Place; size: [width: number, height: number]; arch?: [width: number, height: number] }[];
}

const [WIDTH, DEPTH] = [15, 13];
const FOOT = 4.6;
/** Below the feet of those that do not stand on the ground */
const PLINTH = 14;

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
  const pillars = [-1, 1].flatMap((side) => [-1, 1].map((end) => rod(1.1, 1.1, height, 10).translate((side * (WIDTH - 0.5)) / 2, height / 2, (end * (DEPTH - 0.5)) / 2)));
  /* two ledges on small consoles */
  const ledges = [0.4, 0.86].flatMap((up) => [
    box(WIDTH * 1.1, 0.9, DEPTH * 1.1).translate(0, height * up, 0), box(WIDTH * 1.18, 0.7, DEPTH * 1.18).translate(0, height * up + 0.8, 0),
    ...Array.from({ length: 9 }, (_, index) => box(0.85, 1.7, 0.9).translate(((index - 4) / 8.6) * WIDTH, height * up - 1.2, DEPTH / 2 + 0.45)),
  ]);
  /* flat pillars on its front, and a crown of several layers */
  const strips = [-0.27, 0.27].map((side) => box(WIDTH * 0.2, height * 0.82, 0.8).translate(side * WIDTH, height * 0.41, DEPTH / 2 + 0.2));
  const crown = [[1.05, 0.87, 0.8], [1.12, 0.93, 1.2], [1.24, 0.957, 1.5], [1.1, 0.985, 1.3]].map(([size, up, tall]) => box(WIDTH * size, tall, DEPTH * size).translate(0, height * up, 0));
  return wrapped(narrow(join(box(WIDTH, height, DEPTH).translate(0, height / 2, 0), ...pillars, ...strips, ...crown, ...ledges)));
}

/** It gets wider to the top, where it carries the tower. */
function foot(): BufferGeometry {
  const half = Math.SQRT2 / 2;
  const block = turned([[0, -2], [1.12, -2], [1.14, 0], [1.16, 2.6], [1.32, 3.4], [1.34, 4.1], [1.1, FOOT + 0.2], [0, FOOT + 0.2]].map(([size, up]) => [size * half, up]), 4, Math.PI / 4);
  return soften(block.scale(WIDTH, 1, DEPTH).toNonIndexed(), 0.2);
}

/** How high the bowls with the fires hang */
const BOWL = FOOT + 3.4;
/** A bronze bowl with a fire in the middle of the front */
const basket = () => join(turned([[0, -0.62], [0.22, -0.6], [0.5, -0.34], [0.86, 0], [0.96, 0.08], [0.84, 0.1], [0, -0.1]], 12), ring(0.92, 0.07).rotateX(Math.PI / 2).translate(0, 0.06, 0), rod(0.09, 0.09, 1.5, 6).rotateX(1.1).translate(0, -0.55, -0.7)).translate(0, BOWL, DEPTH / 2 + 1.35);

/** Their light on the wall behind them */
function glow(): MeshBasicMaterial {
  const context = new OffscreenCanvas(64, 64).getContext("2d")!;
  const gradient = context.createRadialGradient(32, 36, 2, 32, 32, 32);
  gradient.addColorStop(0, "#b8602a");
  gradient.addColorStop(0.25, "#6a3214");
  gradient.addColorStop(0.6, "#1f0f06");
  gradient.addColorStop(1, "#000000");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new MeshBasicMaterial({ map: new CanvasTexture(context.canvas), blending: AdditiveBlending, transparent: true, opacity: 0.55, depthWrite: false, fog: false });
}

/** Half of a ring of stones around the origin. A broken one has a gap at its top. */
function arch(radius: number, isBroken: boolean, random: () => number): BufferGeometry {
  const count = Math.round(radius * 2);
  return join(...Array.from({ length: count }, (_, index) => ((index + 0.5) / count) * Math.PI).filter((angle) => !isBroken || Math.abs(angle - Math.PI / 2) > 0.09 + random() * 0.05).flatMap((angle) => {
    const long = (Math.PI * (radius + 1.2)) / count + 0.06;
    return [box(2.4, long, 4.2).translate(radius + 1.2, 0, 0).rotateZ(angle), box(0.8, long, 5).translate(radius + 2.7, 0, 0).rotateZ(angle)];
  }));
}

export function buildBastion({ origin, height, towers, tint = [28, 7, 38], hasFires = true, far = [], arches = [], walls }: Bastion, site: Site, detail: Texture): Parts {
  const random = createRandom(47);
  const spot = ([east, north]: Place) => new Vector3(origin[0] * METERS + east, 0, -origin[1] * METERS - north);
  /* it looks to the side where the arena is */
  const turnAt = (place: Vector3) => {
    const [x, z] = [site.center.x - place.x, site.center.z - place.z];
    const isSide = Math.abs(x) / site.halfWidth > Math.abs(z) / site.halfDepth;
    return new Quaternion().setFromAxisAngle(UP, isSide ? (Math.sign(x) * Math.PI) / 2 : z > 0 ? 0 : Math.PI);
  };
  const base = (place: Vector3) => place.setY((site.isGround(place) ? site.floor : site.groundAt(place.x, place.z)) - 0.4);
  const brick = hideFromBehind(brickMaterial({ tint, spread: 0.5, joint: "#2e261e", length: [1.1, 2.6], row: 0.56, gap: 0.035, size: 14, dirt: { colors: ["#1c1f16", "#474c30"], amount: 0.2 } }));
  const gray = hideFromBehind(brickMaterial({ tint: [205, 7, 40], spread: 0.45, joint: "#14181b", length: [0.8, 1.9], row: 0.62, size: 11, dirt: { colors: ["#20261f", "#46532c"], amount: 0.2 } }));
  const sand = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x7f776a, roughness: 0.95 }), { contrast: 0.9, depth: 1.2 }));
  const iron = hideFromBehind(new MeshStandardMaterial({ color: 0x5e4722, roughness: 0.5, metalness: 0.6 }));
  const places = towers.map((tower) => {
    const place = Array.isArray(tower) ? base(spot(tower)) : spot(tower.at).setY(site.floor + tower.up);
    return placed(place, turnAt(place).multiply(new Quaternion().setFromAxisAngle(UP, (random() - 0.5) * 0.1)), 1);
  });
  const raised = places.filter((_, index) => !Array.isArray(towers[index]));
  const rocks: Matrix4[] = places.filter((matrix) => !raised.includes(matrix)).flatMap((matrix) => [-1, 1].map((side) => {
    const size = 1.6 + random() * 1.6;
    return new Matrix4().compose(new Vector3(side * (WIDTH * 0.62 + random() * 2), 0.6, DEPTH * 0.5 + random() * 2), new Quaternion().setFromAxisAngle(UP, random() * 6), new Vector3(size, size * 0.7, size)).premultiply(matrix);
  }));
  const ruins = far.map(({ at, up }) => {
    const place = spot(at).setY(site.floor + up - height * 0.55);
    return placed(place, turnAt(place), 1);
  });
  const vaults = arches.map(({ from, to, spring, isBroken = false }) => {
    const [start, end] = [spot(from), spot(to)];
    const place = start.clone().lerp(end, 0.5).setY(site.floor + spring);
    /* along the line between them, with its front to the arena */
    const turn = Math.atan2(-(end.z - start.z), end.x - start.x);
    const isFacing = Math.sin(turn) * (site.center.x - place.x) + Math.cos(turn) * (site.center.z - place.z) > 0;
    return repeat(arch((start.distanceTo(end) - WIDTH * 0.9) / 2, isBroken, random), gray, [placed(place, new Quaternion().setFromAxisAngle(UP, turn + (isFacing ? 0 : Math.PI)), 1)]);
  });
  const ivy = clearView(new MeshStandardMaterial({ color: 0x567a2b, roughness: 0.85, vertexColors: true, side: DoubleSide }), site.view);
  const hanging = places.flatMap((matrix) => Array.from({ length: 5 }, () => {
    const size = 3 + random() * 4;
    return new Matrix4().compose(new Vector3((random() - 0.5) * WIDTH, FOOT + height * (0.98 - random() ** 2 * 0.3), DEPTH * 0.53), new Quaternion(), new Vector3(size, size, size)).premultiply(matrix);
  }));
  const fires = buildStream("fire", 0xff6a1e, (hasFires ? places : []).map((matrix) => new Matrix4().compose(new Vector3(0, BOWL - 0.1, DEPTH / 2 + 1.35), new Quaternion(), new Vector3(3, 4, 1)).premultiply(matrix)), detail);
  const lit = (hasFires ? places : []).map((matrix) => new Matrix4().makeTranslation(0, BOWL + 2, DEPTH / 2 + 0.72).premultiply(matrix));
  const pieces = walls.map(({ at, size: [width, tall], arch }, index) => {
    const place = base(spot(at));
    return repeat(ruinedWall({ width, height: tall, thickness: 1.6, arch: arch && { width: arch[0], height: arch[1] } }, 20 + index), gray, [placed(place, turnAt(place), 1)]);
  });
  const parts = still(
    repeat(shaft(height).translate(0, FOOT, 0), brick, places), repeat(foot(), sand, places, true), repeat(shaft(height), brick, ruins),
    ...(hasFires ? [repeat(basket(), iron, places), repeat(new PlaneGeometry(14, 17), glow(), lit)] : []), ...(rocks.length > 0 ? [repeat(soften(crag(1, 1, 1, 12, 9, 4)), gray, rocks, true)] : []),
    ...(raised.length > 0 ? [repeat(wrapped(box(WIDTH * 1.12, PLINTH, DEPTH * 1.12).translate(0, -PLINTH / 2 - 1, 0)), brick, raised)] : []),
    repeat(vine(random), ivy, hanging), repeat(bush(random, 26, 0.6), ivy, hanging.filter((_, index) => index % 5 === 0)), ...vaults, ...pieces, ...(hasFires ? [fires.mesh] : []),
  );
  return { ...parts, update: (time) => fires.update(time / 1000) };
}
