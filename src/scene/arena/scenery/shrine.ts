/* What stands around the terrace on Sunqua Peak: a low broken wall, three tall steles, water behind one of them and fire around another */
import { Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { around } from "../../actors/sculpture.ts";
import { ball, box, crag, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { BLOCKS, PLANTERS, STELES, TERRACE } from "../sunqua-terrace.ts";
import { clearView, facingCenter, repeat, still, UP } from "./tools.ts";

export interface Shrine {
  kind: "shrine";
  /** Of the wall, and of the steles */
  wall: number;
  stone: number;
  moss: number;
  /** Of the ground around the fire */
  rock: number;
  lava: number;
  water: number;
}

const [BAY, WALL] = [2.35, 1.45];

/** Posts of rough stone with round openings between them, and a pale beam on top that is broken here and there */
function wallPiece(random: () => number): [stone: BufferGeometry, beam: BufferGeometry] {
  const post = (x: number) => crag(0.95, WALL * 2, 0.95, Math.floor(random() * 1e6), 11, 4).translate(x, WALL * 0.35, 0);
  const arches = [-0.55, 0.55].map((x) => join(ring(0.34, 0.13).translate(x, WALL * 0.45, 0), box(1.05, 0.3, 0.42).translate(x, 0.05, 0)));
  const broken = 0.5 + random() * 0.6;
  return [join(post(-BAY / 2), ...arches), join(box(BAY * 0.98 * broken, 0.34, 1.15).rotateZ((random() - 0.5) * 0.05).translate(-BAY * 0.5 * (1 - broken), WALL - 0.1, 0), box(BAY * (1.02 - broken), 0.3, 1.05).rotateZ((random() - 0.5) * 0.16).translate(BAY * 0.5 * broken, WALL - 0.16, 0))];
}

/** 19 meters high, with a panel on each side, cornices and a heavy roof with raised corners */
function stele(): BufferGeometry {
  const layer = (width: number, depth: number, height: number, bottom: number) => box(width, height, depth).translate(0, bottom + height / 2, 0);
  const faces = [[0, 3.25, 5.4], [Math.PI / 2, 3.95, 4.2], [Math.PI, 3.25, 5.4], [-Math.PI / 2, 3.95, 4.2]].flatMap(([turn, out, wide]) => [
    ...[-1, 1].map((side) => box(0.45, 8.6, 0.3).translate((side * wide) / 2, 8, out)), ...[3.6, 12.3].map((height) => box(wide + 0.4, 0.45, 0.3).translate(0, height, out)),
    ...[0, 1, 2, 3].map((row) => box(wide * (row % 2 ? 0.7 : 0.5), 0.22, 0.2).translate(row % 2 ? 0.3 : -0.3, 5 + row * 2, out)),
  ].map((part) => part.rotateY(turn)));
  const roof = join(plate([[-6.2, 0.9], [-5.2, 0], [5.2, 0], [6.2, 0.9], [4.6, 1.5], [2.6, 2.7], [-2.6, 2.7], [-4.6, 1.5]], 8.4, 0.2), ...[-1, 1].map((side) => box(9.6, 0.5, 1).translate(0, 1.2, side * 4.1)));
  return join(layer(10, 8.6, 1.2, -0.6), layer(9, 7.6, 1.4, 0.6), layer(7.8, 6.4, 11.6, 2), layer(8.6, 7.2, 0.7, 13.4), layer(9.4, 8, 0.7, 14.1), roof.translate(0, 14.8, 0), layer(4.4, 3.6, 0.9, 17.4), ...faces);
}

/** A bowl on a carved foot with eight sides */
const planter = () => join(turned([[1.05, 0], [1.05, 0.4], [0.82, 0.55], [0.9, 1.2], [1.15, 1.75], [1.15, 2], [0.85, 2], [0.75, 1.7], [0, 1.6]], 8), ...around(8, (angle) => box(0.5, 0.5, 0.12).translate(0, 0.95, 0.84).rotateY(angle)));

/** A lantern of stone with a small roof */
const lantern = () => join(turned([[0.9, 0], [0.9, 0.4], [0.4, 0.7], [0.36, 2.4], [0.8, 2.9], [0.8, 3.1]], 8), ...around(4, (angle) => box(0.18, 1, 0.18).translate(0.5, 3.6, 0.5).rotateY(angle)), turned([[1.4, 4], [1.2, 4.3], [0.5, 4.8], [0.2, 5.4], [0, 5.5]], 8));

export function buildShrine({ wall, stone, moss, rock, lava, water }: Shrine, site: Site, detail: Texture): Parts {
  const random = createRandom(31);
  const place = (x: number, y: number, up = 0) => new Vector3(x * METERS, site.floor + up, -y * METERS);
  const at = (position: Vector3, angle = 0, size = 1) => new Matrix4().compose(position, new Quaternion().setFromAxisAngle(UP, Math.PI / 2 - (angle * Math.PI) / 180), new Vector3(size, size, size));
  const surface = (color: number, cover = 0.3, extra = {}) => clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.92, ...extra }), { contrast: 0.95, depth: 1.2, cover: { color: moss, amount: cover, size: 2 } }), site.center);
  const meshes = [];

  const middle = place(TERRACE.x, TERRACE.y);
  const out = TERRACE.radius * METERS + 0.35;
  const count = Math.round((Math.PI * 2 * out) / BAY);
  const bays = Array.from({ length: count }, (_, index) => (index / count) * Math.PI * 2)
    /* open to the terrace in the north */
    .filter((angle) => Math.abs(angle - Math.PI * 1.5) > 0.115)
    .map((angle) => new Matrix4().compose(new Vector3(middle.x + Math.cos(angle) * out, site.floor - 0.1, middle.z + Math.sin(angle) * out), facingCenter(angle), new Vector3(1, 0.92 + random() * 0.18, 1)));
  const [grayWall, paleWall] = [surface(stone, 0.35), surface(wall, 0.12)];
  for (let variant = 0; variant < 3; variant++) {
    const own = bays.filter((_, index) => index % 3 === variant);
    const [posts, beam] = wallPiece(random);
    meshes.push(repeat(posts, grayWall, own, true), repeat(beam, paleWall, own, true));
  }
  meshes.push(repeat(planter(), paleWall, PLANTERS.map(([x, y]) => at(place(x, y))), true));
  meshes.push(repeat(join(crag(7.4, 9.5, 7.4, 5, 9, 4)), surface(0x8a7468, 0.15), BLOCKS.map(([x, y]) => at(place(x, y, 0.4), 45)), true));
  const steles = STELES.map(([x, y, angle]) => at(place(x, y, -0.5), angle));
  meshes.push(repeat(stele(), surface(stone, 0.22), steles, true));
  meshes.push(repeat(lantern(), surface(stone, 0.35), ([[8580, 2330], [5330, 2440], [5290, 520], [8560, 420], [7700, 3560], [6130, 3560]] as const).map(([x, y]) => at(place(x, y, -1.6), random() * 360, 1.5)), true));

  /* red and brown rock below the steles, and gray rock around the small terrace */
  const boulders = (spots: [x: number, y: number, width: number, height: number, up: number][], material: MeshStandardMaterial) => spots.map(([x, y, width, height, up], index) => repeat(crag(width, height, width * 0.9, 200 + index * 7 + Math.round(width), 13, 5), material, [at(place(x, y, up), random() * 360)], true));
  meshes.push(...boulders([[4790, 1410, 24, 12, -5.6], [4500, 2000, 18, 24, 0], [4560, 700, 20, 30, 2], [6930, -860, 26, 10, -4.6], [6250, -980, 22, 20, -2], [7700, -960, 20, 16, -3], [8390, -700, 15, 12, -3]], surface(rock, 0.18)));
  meshes.push(...boulders([[9050, 1400, 26, 11, -5], [9560, 1100, 22, 34, 4], [9480, 1900, 22, 28, 2]], surface(0x3a2c22, 0.05)));
  meshes.push(...boulders([[6340, 3330, 13, 9, -4.7], [7480, 3330, 13, 9, -4.7], [6920, 3920, 24, 10, -5.3], [8180, 2640, 17, 16, -3], [5560, 2650, 14, 12, -4]], surface(0x85878a, 0.25)));

  /* water that falls down behind the western stele, and lava around the eastern one */
  const falls = [[4560, 1150, 9, 32], [4500, 1650, 6, 28]].map(([x, y, width, height]) => new Matrix4().compose(place(x, y, -3), new Quaternion().setFromAxisAngle(UP, Math.PI / 2), new Vector3(width, height, 1)));
  const fires = [[8880, 1080, 3], [8850, 1700, 3], [9180, 950, 5], [9200, 1800, 4.4], [8760, 900, 2.2]].flatMap(([x, y, size]) => [0, Math.PI / 2].map((turn) => new Matrix4().compose(place(x, y, 0.3), new Quaternion().setFromAxisAngle(UP, turn), new Vector3(size, size * 1.7, 1))));
  const streams = [buildStream("water", water, falls, detail), buildStream("fire", lava, fires, detail)];
  const glow = clearView(addRelief(new MeshStandardMaterial({ color: 0x3a1206, emissive: lava, emissiveIntensity: 1.1, roughness: 0.6 }), { contrast: 1.3 }), site.center);
  const flows = [[9130, 1130, 0.2, 9], [9140, 1690, -0.2, 11], [9240, 1420, 0.05, 15]].map(([x, y, lean, height]) => tube([[2.5, height, lean * 4], [0.8, height * 0.86, 0], [0, height * 0.4, lean * 2], [-1.2, 0.2, 0], [-3.6, -1.6, -lean * 6]], [0.9, 1.2, 1, 1.3, 1.9], 9).translate(x * METERS, site.floor, -y * METERS));
  meshes.push(repeat(join(...flows, ball(1, 3).scale(5.5, 0.9, 7.5).translate(8960 * METERS, site.floor - 0.35, -1180 * METERS)), glow, [new Matrix4()]));
  /* incense on the bowls */
  const bowls = repeat(rod(0.7, 0.7, 0.1, 8), new MeshStandardMaterial({ color: 0x1a1512, emissive: 0xff7a2a, emissiveIntensity: 0.9 }), PLANTERS.map(([x, y]) => at(place(x, y, 1.68))));
  return { ...still(...meshes, ...streams.map(({ mesh }) => mesh), bowls), update: (time) => streams.forEach((stream) => stream.update(time / 1000)) };
}
