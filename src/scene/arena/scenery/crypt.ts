/* The hall of Dhuum: walls of gray stones, curved ribs with masks and pale green light in them, lights at the tips of the star, and two deep arches */
import { DoubleSide, Matrix4, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { band, type Point } from "../../actors/bosses/bones.ts";
import { both } from "../../actors/sculpture.ts";
import { box, cone, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { STAR_TIPS } from "../floors/dhuum.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { brickMaterial, wrapped } from "./bricks.ts";
import { hideFromBehind, placed, repeat, still, UP } from "./tools.ts";

/** In meters to the east and the north of the origin, which is a place in the game */
type Place = [east: number, north: number];

export interface Crypt {
  kind: "crypt";
  origin: [x: number, y: number];
  pillars: Place[];
  /** The deep ones. The mist comes out of the first one. */
  arches: Place[];
  light: number;
}

const WALL = 24;
const STEP = 7;
const RIBS = 7;
const ARCH = { half: 10.5, height: 23 };

/** The front of a rib: it rises out of its foot, and leans over the hall further and further. */
const CURVE: Point[] = [[0, 5, 1.6], [0, 10, 1.5], [0, 15, 2.1], [0, 20, 3.8], [0, 24, 6.4], [0, 27.5, 10.2]];

/** It stands on a foot like a wave of roots, with points to both sides. */
function foot(): BufferGeometry {
  const wave = plate([[-10.5, 0], [-9.4, 4], [-8.4, 2.2], [-6.4, 5.4], [-5.2, 10.5], [-4.2, 6.6], [-3.2, 8.4], [3.2, 8.4], [4.2, 6.6], [5.2, 10.5], [6.4, 5.4], [8.4, 2.2], [9.4, 4], [10.5, 0]], 1.4, 0.45);
  const lines = [0, 1, 2, 3].flatMap((row) => both((side) => tube([[side * (8.8 - row), 0.3 + row * 0.5, 1.4], [side * (6.4 - row * 0.8), 1.7 + row, 1.45], [side * (4.6 - row * 0.5), 4.3 + row, 1.4]], [0.15, 0.15, 0.08], 5)));
  return join(wave, ...lines, turned([[4.4, 0], [4, 1.5], [3.3, 3.6], [2.7, 7.4], [1.2, 9]], 12).scale(1, 1, 0.62));
}

/** The two sides of a rib, which open to the light between them */
const pillar = () => join(...both((side) => band(CURVE.map(([, y, z], index): Point => [side * (2.5 - index * 0.28), y, z + 0.5]), [2.3, 2.4, 2.3, 2, 1.6, 0.6], [side * 0.8, 0, 0.6], 0.5)), ...both((side) => tube(CURVE.map(([, y, z], index): Point => [side * (3.4 - index * 0.36), y, z + 1.2]), [0.34, 0.32, 0.3, 0.28, 0.24, 0.12], 6)));

/** The light between both sides of a rib */
const strip = () => band(CURVE.map(([x, y, z]): Point => [x, y, z + 0.22]).slice(0, 5), [3.2, 3.3, 3.1, 2.5, 1.4], [0, 0.15, 1], 0.1);

/** The face of a demon at the front of a rib, 3 meters high. Only its eyes and its mouth shine. */
const mask = () => join(
  turned([[0.05, -1.3], [0.5, -1.05], [0.85, -0.3], [0.98, 0.5], [0.7, 1.15], [0.05, 1.35]], 12).scale(1, 1, 0.8), box(1.5, 0.28, 0.5).translate(0, 0.62, 0.6), cone(0.2, 0.8, 4).translate(0, 0.1, 0.78),
  ...both((side) => tube([[side * 0.7, 0.8, 0.1], [side * 1.5, 1.1, 0.3], [side * 1.75, 1.9, 0.5], [side * 1.3, 2.5, 0.6]], [0.32, 0.3, 0.2, 0.02], 7)), ...both((side) => tube([[side * 0.7, -0.4, 0.2], [side * 1.2, -0.9, 0.4], [side * 1, -1.7, 0.5]], [0.3, 0.22, 0.02], 6)), box(0.9, 0.9, 1.6).translate(0, -0.4, -0.9),
);
const eyes = () => join(...both((side) => box(0.36, 0.16, 0.12).rotateZ(side * 0.25).translate(side * 0.36, 0.34, 0.76)), box(0.5, 0.2, 0.12).translate(0, -0.55, 0.7));

/** One rib of an arch, pointed at its top */
function rib(half: number, height: number): BufferGeometry {
  return tube([[-half * 1.05, 0, 0], [-half * 1.1, height * 0.4, 0], [-half * 0.72, height * 0.8, 0], [0, height, 0], [half * 0.72, height * 0.8, 0], [half * 1.1, height * 0.4, 0], [half * 1.05, 0, 0]], [0.75, 0.66, 0.6, 0.72, 0.6, 0.66, 0.75], 8);
}

/** They get smaller to the back, like the inside of a throat. */
const arch = () => join(...Array.from({ length: RIBS }, (_, index) => rib(ARCH.half - index * 0.85, ARCH.height - index * 1.6).translate(0, 0, -index * 1.6)));
const steps = () => join(...[0, 1, 2, 3].map((step) => rod(12 - step * 1.3, 12 - step * 1.3, 0.42, 34).translate(0, 0.21 + step * 0.42, -4)));

/** A mound of light on a round plate */
const mound = () => turned([[1.45, 0.12], [1.2, 0.3], [0.75, 0.45], [0.3, 0.75], [0.02, 0.8]], 14);
/** Two panes of light in the claw */
const panes = () => join(...both((side) => plate([[side * 0.12, -2], [side * 1.5, -1.7], [side * 1.75, 0], [side * 1.7, 4.2], [side * 1.2, 5.2], [side * 0.12, 5.4]], 0.5, 0.2)));
const dish = () => turned([[1.9, 0], [1.9, 0.12], [1.55, 0.17], [0.02, 0.17]], 28);

/** The iron claw above the middle, hanging on four chains */
const claw = () => join(...[0, 1, 2, 3].map((side) => tube([[0, -2.6, 0], [1.6, -1.2, 0], [3, 1, 0], [2.6, 4.6, 0]], [0.12, 0.5, 0.42, 0.04], 6).rotateY((side * Math.PI) / 2)), ring(2.4, 0.16).rotateX(Math.PI / 2), cone(0.5, 2, 6).rotateX(Math.PI).translate(0, -3.2, 0), ...[0, 1, 2, 3].map((side) => rod(0.08, 0.08, 22, 4).translate(2.4, 11, 0).rotateY((side * Math.PI) / 2 + 0.78)));

export function buildCrypt({ origin, pillars, arches, light }: Crypt, site: Site, detail: Texture): Parts {
  const random = createRandom(71);
  const spot = ([east, north]: Place, height = 0) => new Vector3(origin[0] * METERS + east, site.floor + height, -origin[1] * METERS - north);
  const middle = spot([0, 0]);
  /* arches look straight to the middle, pillars almost */
  const turnAt = (place: Vector3) => new Quaternion().setFromAxisAngle(UP, Math.atan2(middle.x - place.x, middle.z - place.z));
  const standing = (places: Place[], height = 0) => places.map((place) => placed(spot(place, height), turnAt(spot(place)), 1));
  const isFree = ({ x, z }: { x: number; z: number }) => arches.every((place) => spot(place).distanceTo(new Vector3(x, site.floor, z)) > ARCH.half + 1.5);
  const walls = site.edges(STEP).flat().filter(isFree).map(({ x, z, angle }) => placed(new Vector3(x - Math.sin(angle) * 1.2, site.floor - 0.6, z - Math.cos(angle) * 1.2), new Quaternion().setFromAxisAngle(UP, angle), 1));

  const brick = hideFromBehind(brickMaterial({ tint: [215, 6, 28], spread: 0.8, joint: "#0b0d10", length: [1.1, 2.7], row: 0.92, gap: 0.12, size: 15, dirt: { colors: ["#101613", "#27382c"], amount: 0.24 } }));
  const root = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x1f2a26, roughness: 0.85 }), { contrast: 1, depth: 1.3, cover: { color: 0x2c4a36, amount: 0.3 } }));
  const bone = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x55676a, roughness: 0.85 }), { contrast: 0.9, grain: [1, 0.3, 1] }));
  const shining = (color: number, strength: number) => new MeshStandardMaterial({ color: 0x0a1412, emissive: color, emissiveIntensity: strength, roughness: 0.6 });
  const glass = hideFromBehind(addRelief(shining(0x86cf9e, 0.42), { contrast: 1.4, grain: [1, 0.3, 1] }));
  const pale = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x6d7a78, roughness: 0.9, side: DoubleSide }), { contrast: 1, grain: [1, 0.3, 1] }));
  const bronze = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x55603a, roughness: 0.6, metalness: 0.45 }), { contrast: 1 }));
  const iron = addRelief(new MeshStandardMaterial({ color: 0x2a2320, roughness: 0.6, metalness: 0.4 }));
  const front = (places: Place[], height: number, distance: number) => standing(places, height).map((matrix) => matrix.multiply(new Matrix4().makeTranslation(0, 0, distance)));

  const flames = buildStream("fire", light, front(pillars, 9.6, 2.4).flatMap((matrix) => [0, Math.PI / 2].map((turn) => matrix.clone().multiply(new Matrix4().compose(new Vector3(), new Quaternion().setFromAxisAngle(UP, turn), new Vector3(1.3, 2.4, 1))))), detail);
  const [first] = front(arches.slice(0, 1), 0, 7);
  const beams = buildStream("light", 0x55e4ff, [0, Math.PI / 2].map((turn) => first.clone().multiply(new Matrix4().compose(new Vector3(), new Quaternion().setFromAxisAngle(UP, turn), new Vector3(9, 30, 1)))), detail);
  const mist = buildStream("steam", 0x8fd0d0, [-5, -1.5, 2, 5.5].map((x) => first.clone().multiply(new Matrix4().compose(new Vector3(x, 0, -3 - random() * 3), new Quaternion(), new Vector3(9, 7, 1)))), detail);
  const night = hideFromBehind(new MeshBasicMaterial({ color: 0x04100f }));
  const object = still(
    repeat(wrapped(box(STEP * 1.12, WALL + 1, 1.4).translate(0, WALL / 2, -0.7)), brick, walls, true), repeat(foot(), root, standing(pillars), true), repeat(pillar(), pale, standing(pillars), true), repeat(strip(), glass, standing(pillars)),
    repeat(mask(), bronze, front(pillars, 8.6, 2.9), true), repeat(eyes(), hideFromBehind(shining(0xb6ff7a, 1.4)), front(pillars, 8.6, 2.9)),
    repeat(dish(), bone, standing(STAR_TIPS)), repeat(mound(), shining(0xc9ffe4, 0.3), standing(STAR_TIPS)),
    repeat(arch(), bone, standing(arches), true), repeat(steps(), bone, standing(arches), true), repeat(box(ARCH.half * 1.9, 24, 0.2).translate(0, 11, -RIBS * 1.6 - 0.5), night, standing(arches)),
    repeat(claw(), iron, [placed(middle.clone().setY(site.floor + 21), new Quaternion(), 1.35)]), repeat(panes(), shining(0xe2fff6, 0.75), [placed(middle.clone().setY(site.floor + 21), new Quaternion(), 1.35)]), flames.mesh, beams.mesh, mist.mesh,
  ).object;
  return { object, update: (time) => [flames, beams, mist].forEach((stream) => stream.update(time / 1000)) };
}
