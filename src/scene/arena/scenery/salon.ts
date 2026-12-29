/* The marble hall in the wizard's tower where Cerus and Deimos wait, see wizards-tower.ts: golden pillars and lattice windows, red curtains, a fireplace, and the flesh of the kryptis that hangs from above */
import { Group, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { both } from "../../actors/sculpture.ts";
import { ball, boulder, box, cone, join, ring, sheet, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { WallPlace } from "../hall.ts";
import { middleOf, onFloor } from "../nightmare-rooms.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { HALL } from "../wizards-tower.ts";
import { clearNearby, hideFromBehind, placed, repeat, still, UP } from "./tools.ts";
import { growth, pillar, rail, TOWER_LOOKS, type TowerColors, type TowerPoint } from "./tower-parts.ts";

export interface Salon extends TowerColors {
  kind: "salon";
  cloth: number;
}

const BAY = 6.4;
const HEIGHT = 13;
/** Every so many bays of the wall, the kryptis have reached one. */
const REACHED = 3;
/** The camera follows the players between the pillars. */
const CLEAR: [number, number] = [7, 13];

const mirrored = (points: TowerPoint[], side: number): TowerPoint[] => points.map(([x, y, z]) => [x * side, y, z]);

/** One bay looks along +z, and starts at the floor. */
const cornice = () => join(box(BAY + 0.05, 0.35, 1).translate(0, HEIGHT - 0.2, 0.1), box(BAY + 0.05, 0.16, 0.8).translate(0, HEIGHT - 1.55, 0.1), box(BAY + 0.05, 0.3, 0.7).translate(0, 0.15, 0.05));
const lintel = () => box(BAY + 0.05, 1.5, 0.7).translate(0, HEIGHT - 0.85, -0.1);

/** Pointed arches in front of the marble, whose ribs cross each other above */
function tracery(): BufferGeometry {
  return join(cornice(), ...both((side) => [
    rail(mirrored([[2.9, 6.4, 0.2], [2.7, 8.6, 0.25], [1.7, 10.4, 0.25], [0, 11.3, 0.25]], side), 0.13),
    rail(mirrored([[2.9, 6.4, 0.2], [1.6, 8.2, 0.2], [0.9, 9.6, 0.2], [1.2, 11.3, 0.2]], side), 0.07),
    rail(mirrored([[2.8, 8.4, 0.2], [1.3, 9.3, 0.2], [0, 10.2, 0.2], [-0.9, 11.3, 0.2]], side), 0.07),
    rail(mirrored([[2.1, 0.4, 0.2], [2.1, 5.8, 0.2], [1.7, 7, 0.2], [0, 7.7, 0.2]], side), 0.05),
  ]).flat());
}

/** Golden bars that bend towards each other like plants */
function lattice(): BufferGeometry {
  return join(cornice(), box(BAY, 0.2, 0.5).translate(0, 1.15, 0), ...both((side) => [
    rail(mirrored([[2.75, 1.1, 0], [2.75, 11.5, 0]], side), 0.16),
    rail(mirrored([[1.45, 1.1, 0], [1.4, 4.4, 0], [0.5, 6.2, 0], [0, 6.7, 0]], side), 0.13),
    rail(mirrored([[2.75, 3.2, 0], [2, 5, 0], [1.9, 7.4, 0], [1.1, 9.4, 0], [0, 10.4, 0]], side), 0.13),
    rail(mirrored([[1.4, 4.4, 0], [2, 6.2, 0], [2.75, 7, 0]], side), 0.09),
    rail(mirrored([[0, 1.1, 0], [0.5, 2.9, 0], [1.42, 4.1, 0]], side), 0.09),
    rail(mirrored([[0, 6.7, 0], [0.9, 7.6, 0], [0.8, 8.8, 0], [0, 9.4, 0]], side), 0.09),
    rail(mirrored([[1.9, 7.4, 0], [2.4, 9, 0], [1.7, 10.4, 0], [1.5, 11.5, 0]], side), 0.09),
    rail(mirrored([[0, 10.4, 0], [0.7, 11, 0], [0.8, 11.5, 0]], side), 0.09),
  ]).flat());
}

/** It hangs from the cornice in front of a pillar, in folds. */
const curtain = (width: number, length: number) =>
  sheet(18, 6, (u, v) => [(u - 0.5) * width * (1 - v * 0.08), HEIGHT - 1.7 - v * length, 0.75 + Math.sin(u * 25) * 0.09 * (0.5 + v) + Math.sin(v * 3 + 1) * 0.12]);

/** Lumps with long drops below them, hanging from the height 0 */
function flesh(seed: number, width: number, drops: number): BufferGeometry {
  const random = createRandom(seed);
  return join(
    ...Array.from({ length: 5 }, (_, index) => boulder(width * (0.4 + random() * 0.3), 1 + random() * 0.9, 1.1 + random() * 0.6, seed + index, 0.5, 3).translate((random() - 0.5) * width * 0.7, -random() * 0.8, (random() - 0.4) * 0.5)),
    ...Array.from({ length: drops }, () => {
      const [x, z, length, thick] = [(random() - 0.5) * width * 0.9, (random() - 0.3) * 0.7, 1.2 + random() ** 2 * 4.2, 0.14 + random() * 0.2];
      const end: TowerPoint = [x + (random() - 0.5) * 0.5, -length, z];
      return [tube([[x, 0, z], [x + (random() - 0.5) * 0.3, -length * 0.5, z + 0.1], end], [thick * 2, thick, thick * 0.35], 7), ball(thick * 0.75, 2).scale(1, 1.6, 1).translate(...end)];
    }).flat(),
  );
}

/** A fireplace with a picture above it */
function hearth(): Record<"marble" | "gold" | "dark", BufferGeometry> {
  return {
    marble: join(...both((side) => turned([[0.42, 0], [0.42, 0.3], [0.28, 0.5], [0.24, 1.9], [0.44, 2.4]], 10).translate(side * 1.75, 0, 0.9)), box(4.6, 0.35, 1.5).translate(0, 2.6, 0.6), box(4.2, 0.5, 1).translate(0, 2.2, 0.5), box(4.8, 0.14, 2.2).translate(0, 0.07, 0.8)),
    gold: join(box(4.7, 0.09, 1.56).translate(0, 2.44, 0.6), ...[4.1, 6.3].map((y) => box(3.7, 0.2, 0.25).translate(0, y, 0.4)), ...both((side) => box(0.2, 2.4, 0.25).translate(side * 1.75, 5.2, 0.4))),
    dark: join(box(2.8, 1.9, 0.3).translate(0, 1, 0.42), ...[-0.5, 0, 0.45].map((x, index) => tube([[x - 0.5, 0.25, 0.85], [x + 0.5, 0.3 + index * 0.08, 0.8]], [0.11, 0.1], 6))),
  };
}

/** Hills and a lake, in a golden frame */
const landscape = () => join(box(3.4, 2.1, 0.06).translate(0, 5.2, 0.4));
const hills = () => join(...([[-0.9, 0.75, 0.5], [0.3, 1.1, 0.62], [1.1, 0.7, 0.45]] as const).map(([x, width, height]) => cone(width * 0.7, height * 1.6, 5).scale(1, 1, 0.04).translate(x, 4.55 + height * 0.8, 0.45)), box(3.4, 0.5, 0.03).translate(0, 4.42, 0.45));

/** The bays along the sides of the hall. Their +z axis leads into it. */
function wallsOf(site: Site): { solid: WallPlace[][]; open: WallPlace[][] } {
  const at = onFloor(middleOf(HALL.outline));
  const corners = HALL.outline.map((place) => at(place));
  const sides = corners.map(([fromX, fromZ], index) => {
    const [toX, toZ] = corners[(index + 1) % corners.length];
    const [east, south] = [toX - fromX, toZ - fromZ];
    const length = Math.hypot(east, south);
    const count = Math.max(1, Math.round(length / BAY));
    return Array.from({ length: count }, (_, bay): WallPlace => {
      const part = (bay + 0.5) / count;
      return { x: site.center.x + fromX + east * part, z: site.center.z + fromZ + south * part, angle: Math.atan2(south, -east), width: length / count };
    });
  });
  return { open: sides.slice(0, HALL.windows), solid: sides.slice(HALL.windows) };
}

export function buildSalon({ cloth, ...colors }: Salon, site: Site, detail: Texture): Parts {
  const random = createRandom(61);
  const looks = {
    ...TOWER_LOOKS,
    cloth: () => addRelief(new MeshStandardMaterial({ color: cloth, roughness: 0.85, side: 2 }), { contrast: 0.5, depth: 0.4 }),
    dark: () => new MeshStandardMaterial({ color: 0x0c0907, roughness: 1 }),
  };
  type Look = keyof typeof looks;
  const [onWall, inRoom] = [new Map<Look, MeshStandardMaterial>(), new Map<Look, MeshStandardMaterial>()];
  const wallLook = (look: Look) => onWall.get(look) ?? onWall.set(look, hideFromBehind(looks[look](colors))).get(look)!;
  const roomLook = (look: Look) => inRoom.get(look) ?? inRoom.set(look, clearNearby(looks[look](colors), CLEAR)).get(look)!;
  const object = new Group();

  const sides = wallsOf(site);
  const [open, solid] = [sides.open.flat(), sides.solid.flat()];
  const walls = [...open, ...solid];
  const at = ({ x, z, angle, width }: WallPlace, shift = 0, up = 0) =>
    new Matrix4().compose(new Vector3(x + Math.cos(angle) * shift, site.floor + up, z - Math.sin(angle) * shift), new Quaternion().setFromAxisAngle(UP, angle), new Vector3(shift === 0 && up === 0 ? width / BAY : 1, 1, 1));
  const wall = (look: Look, shape: BufferGeometry, places: Matrix4[]) => places.length > 0 && object.add(repeat(shape, wallLook(look), places));
  wall("marble", join(box(BAY + 0.05, HEIGHT, 0.7).translate(0, HEIGHT / 2, -0.35)), solid.map((place) => at(place)));
  wall("gold", tracery(), solid.map((place) => at(place)));
  wall("marble", join(lintel(), box(BAY + 0.05, 1.05, 0.7).translate(0, 0.52, -0.1)), open.map((place) => at(place)));
  wall("gold", lattice(), open.map((place) => at(place)));

  const post = pillar();
  const posts = walls.map((place) => at(place, -place.width / 2, 0.001));
  for (const look of ["marble", "gold", "gem"] as const) wall(look, post[look], posts);
  const bare = open.filter((_, index) => index % 3 !== 1);
  wall("marble", box(1.5, 1.3, 1.5).translate(0, HEIGHT - 0.95, 0), posts);
  wall("cloth", curtain(1.9, 8.6), bare.map((place) => at(place, place.width / 2 - 1.9, 0.001)));
  wall("cloth", curtain(1.5, 6.4), open.filter((_, index) => index % 3 === 1).map((place) => at(place, -place.width / 2 + 1.7, 0.001)));

  /* red banners on every other pillar of the solid walls */
  wall("cloth", join(sheet(4, 8, (u, v) => [(u - 0.5) * 1.15, 9 - v * 5.4, 1.5 + Math.sin(v * 5) * 0.08])), solid.filter((_, index) => index % 2 === 0).map((place) => at(place, -place.width / 2, 0.001)));

  /* a fireplace on the long wall in the north, and pictures along the one in the west */
  const north = sides.solid[1][0];
  const places = [north];
  const fireplace = hearth();
  for (const look of ["marble", "gold", "dark"] as const) wall(look, fireplace[look], places.map((place) => at(place, 0, 0.001)));
  const west = [sides.solid[4].at(-1)!, sides.solid[5][0]];
  const pictures = [...places.map((place) => at(place, 0, 0.001)), ...west.map((place) => at(place, 0, -1.6))];
  wall("gold", join(...[-1, 1].flatMap((side) => [box(3.9, 0.22, 0.2).translate(0, 5.2 + side * 1.15, 0.38), box(0.22, 2.5, 0.2).translate(side * 1.84, 5.2, 0.38)])), west.map((place) => at(place, 0, -1.6)));
  object.add(repeat(landscape(), hideFromBehind(new MeshStandardMaterial({ color: 0x6fa3a0, roughness: 0.5 })), pictures));
  object.add(repeat(hills(), hideFromBehind(new MeshStandardMaterial({ color: 0x2f5a34, roughness: 0.6 })), pictures));

  const onHall = onFloor(middleOf(HALL.outline));
  const stands = HALL.pillars.map((place) => { const [x, z] = onHall(place); return new Vector3(site.center.x + x, site.floor, site.center.z + z); });
  for (const look of ["marble", "gold", "gem"] as const) object.add(repeat(post[look], roomLook(look), stands.map((stand) => placed(stand, new Quaternion(), 1.15)), true));
  /* a lantern on a chain at each of them */
  const lantern = join(...[0, 1, 2, 3, 4, 5].map((link) => ring(0.09, 0.025).scale(1, 1.6, 1).rotateY((link % 2) * (Math.PI / 2)).translate(0, 4.6 + link * 0.24, 0)), turned([[0, 4.5], [0.3, 4.2], [0.34, 3.6], [0.16, 3.2], [0, 3]], 8), tube([[0, 6, 0], [-0.4, 6.5, 0], [-1, 6.3, 0]], [0.05, 0.06, 0.08], 5));
  object.add(repeat(lantern.translate(1.9, 0, 0), roomLook("gold"), stands.map((stand, index) => placed(stand, new Quaternion().setFromAxisAngle(UP, index * 1.7)))));

  HALL.overgrown.forEach((index) => object.add(repeat(growth(70 + index), roomLook("flesh"), [placed(stands[index], new Quaternion(), 1.15)], true)));
  const reached = walls.filter((_, index) => index % REACHED === 1);
  for (const variant of [0, 1, 2]) wall("flesh", flesh(90 + variant, 3 + variant, 6 + variant * 2), reached.filter((_, index) => index % 3 === variant).map((place) => at(place, (random() - 0.5) * 3, HEIGHT - 1)));

  const fires = places.flatMap((place) => [0, 0.35].map((depth) => new Matrix4().compose(new Vector3(place.x + Math.sin(place.angle) * (0.7 + depth), site.floor + 0.2, place.z + Math.cos(place.angle) * (0.7 + depth)), new Quaternion().setFromAxisAngle(UP, place.angle), new Vector3(1.7, 1.5, 1))));
  const stream = buildStream("fire", 0xff8a2a, fires, detail);
  object.add(stream.mesh);
  return { ...still(object), update: (time) => stream.update(time / 1000) };
}
