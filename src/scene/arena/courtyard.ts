/* The palace of the djinn below the platforms of Cardinal Sabir, after the map of the game: a court with a broken floor, terraces with stairs around it, and a garden */
import { Group, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3, type Material } from "three";
import { box, crag } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { METERS } from "../space.ts";
import { buildHall, rectangle, type HallLook } from "./hall.ts";
import { createMosaicTexture } from "./mosaic.ts";
import { scatter, type PropKind } from "./props.ts";
import { createCloudNoise, createRandom } from "./random.ts";
import { banner, BAY, flight, palaceMaterials, tower, trims, wall, WALL } from "./scenery/palace-parts.ts";
import { placed, repeat, UP } from "./scenery/tools.ts";

/** In the coordinates of the game. Lower numbers are higher up. */
const GARDEN = { left: -16500, right: -6600, bottom: -2300, top: 6150, level: -103 };
const COURT = { left: -16500, right: -9580, bottom: 640, top: 6150, level: -940 };
/** Between them, from below to above */
const TERRACES = 3;
const STEP = 417;
const RISE = (COURT.level - GARDEN.level) / TERRACES;
/** The terraces end where wide stairs lead up to the wall. */
const TERRACE_END = 4130;
/** Where the floor of the court broke and a hill of rock came up */
const BREAK = { x: -13400, y: 2700, level: -1840 };
const SLAB = 340;
/** How many meters of the floor one picture of the mosaic covers */
const TILES = 7;
const TOWERS: [x: number, y: number, size: number][] = [[-11900, 5800, 1.7], [-15900, 5800, 1.8], [-7500, 5700, 1.75], [-16150, 1000, 1.7], [-16100, -1900, 1.4], [-6950, -1900, 1.4]];
const FACADE: HallLook = { stone: 0x8e7062, dark: 0x2a1c22, leaf: 0x3f5a2a, storeys: [5, 5], stretch: 1.2 };
/** The rocks and crystals around the platforms go from the ground to this height, in meters. */
const SKY = 190;

const at = (x: number, y: number, level: number, up = 0) => new Vector3(x * METERS, up - level * METERS, -y * METERS);
const turned = (angle: number) => new Quaternion().setFromAxisAngle(UP, angle);
const [TO_SOUTH, TO_EAST, TO_WEST] = [0, Math.PI / 2, -Math.PI / 2].map(turned);

/** A flat floor. With a size its picture is repeated. */
function plane([left, right, bottom, top]: number[], level: number, material: Material, size?: number): Mesh {
  const [width, depth] = [(right - left) * METERS, (top - bottom) * METERS];
  const geometry = new PlaneGeometry(width, depth).rotateX(-Math.PI / 2);
  if (size) {
    const { uv } = geometry.attributes;
    for (let index = 0; index < uv.count; index++) uv.setXY(index, (uv.getX(index) * width) / size, (uv.getY(index) * depth) / size);
  }
  const mesh = new Mesh(geometry, material);
  mesh.position.copy(at((left + right) / 2, (bottom + top) / 2, level));
  mesh.receiveShadow = true;
  return mesh;
}

/** The steps and railings of the terraces, and the stairs */
function terraces(group: Group, materials: ReturnType<typeof palaceMaterials>): void {
  const paving = addRelief(new MeshStandardMaterial({ color: 0x9c7d68, roughness: 0.95 }), { contrast: 0.7 });
  const places: Matrix4[] = [];
  for (let index = 0; index < TERRACES; index++) {
    const [reach, level] = [(TERRACES - index) * STEP, GARDEN.level + index * RISE];
    const [right, bottom] = [COURT.right + reach, COURT.bottom - reach];
    group.add(plane([COURT.left, right, bottom, COURT.top], level + RISE, paving));
    const height = (-RISE * METERS) / WALL;
    for (const [length, spot, turn] of [[TERRACE_END - bottom, (along: number) => at(right, bottom + along, level), TO_EAST], [right - COURT.left, (along: number) => at(COURT.left + along, bottom, level), TO_SOUTH]] as const) {
      const count = Math.round((length * METERS) / BAY);
      for (let bay = 0; bay < count; bay++) places.push(new Matrix4().compose(spot(((bay + 0.5) / count) * length), turn, new Vector3((length * METERS) / count / BAY, height, 1)));
    }
  }
  group.add(repeat(wall(), materials.stone, places), repeat(trims(), materials.trims, places));
  const steps = addRelief(new MeshStandardMaterial({ color: 0xa98a74, roughness: 0.95 }), { contrast: 0.7 });
  const [height, length] = [(GARDEN.level - COURT.level) * METERS, TERRACES * STEP * METERS + 1];
  const stairs = flight(22, height, length, 34);
  group.add(repeat(stairs, steps, [placed(at(COURT.right, 1556, GARDEN.level), TO_EAST), ...[-14200, -11230].map((x) => placed(at(x, COURT.bottom, GARDEN.level), TO_SOUTH))]));
  group.add(repeat(flight(25, 22, 40, 36), steps, [placed(at(-8790, 4625, COURT.level), TO_WEST)]));
}

/** Large pieces of the floor. Around the hill they are tilted, or missing. */
function brokenFloor(tiles: Material): Mesh {
  const [random, noise] = [createRandom(17), createCloudNoise(19, 7, 3)];
  const places: Matrix4[] = [];
  for (let x = COURT.left + SLAB; x < COURT.right - SLAB / 2; x += SLAB + 6) {
    for (let y = COURT.bottom + SLAB; y < COURT.top - SLAB / 2; y += SLAB + 6) {
      const away = Math.hypot((x - BREAK.x) / 3000, (y - BREAK.y) / 2500);
      const broken = 1.15 - away + (noise(x / 9000, y / 9000) - 0.5) * 2.2;
      if (broken > 0.62) continue;
      const tilt = Math.max(0, broken) * 0.55;
      const turn = turned((random() - 0.5) * tilt * 0.6).multiply(new Quaternion().setFromAxisAngle(new Vector3(random() - 0.5, 0, random() - 0.5).normalize(), random() * tilt));
      places.push(placed(at(x, y, COURT.level, 0.1 + tilt * random() * 5), turn));
    }
  }
  return repeat(box(SLAB * METERS, 0.7, SLAB * METERS), tiles, places, true);
}

export function buildCourtyard(center: Vector3): Group {
  const group = new Group();
  const random = createRandom(91);
  const materials = palaceMaterials(0x8a6a5a, 0x3c6c92, 0x8a1c16);
  const [blue, golden] = [false, true].map((isGolden) => addRelief(new MeshStandardMaterial({ map: createMosaicTexture(isGolden), roughness: 0.8 }), { contrast: 0.7 }));
  const { left, right, bottom, top, level } = GARDEN;
  group.add(plane([left, right, bottom, top], level, blue, TILES * 1.4));
  /* golden strips around the terraces */
  const [edgeX, edgeY] = [COURT.right + TERRACES * STEP, COURT.bottom - TERRACES * STEP];
  for (const strip of [[edgeX + 90, edgeX + 260, edgeY - 260, TERRACE_END], [left, edgeX + 260, edgeY - 260, edgeY - 90], [right - 420, right - 250, bottom, top], [left, right, bottom + 250, bottom + 420]]) group.add(plane(strip, level - 1, golden, TILES * 0.62));
  terraces(group, materials);

  const earth = addRelief(new MeshStandardMaterial({ color: 0x5d4436, roughness: 0.98 }), { contrast: 1 });
  group.add(plane([COURT.left, COURT.right, COURT.bottom, COURT.top], COURT.level - 4, earth), brokenFloor(blue));
  const hill = new Mesh(crag(66, 58, 58, 12, 19, 14), earth);
  hill.position.copy(at(BREAK.x, BREAK.y, COURT.level, -1));
  group.add(hill);

  /* the sides that the platforms are close to are higher */
  const base = -level * METERS;
  const sides = rectangle(left * METERS, -top * METERS, right * METERS, -bottom * METERS);
  const isHigh = ({ angle }: (typeof sides)[number]) => angle === 0 || angle === Math.PI / 2;
  group.add(buildHall(sides.filter(isHigh), base, FACADE), buildHall(sides.filter((side) => !isHigh(side)), base, { ...FACADE, storeys: [2, 2] }));
  const towers = TOWERS.map(([x, y, size]) => {
    const foot = at(x, y, x < COURT.right && y > COURT.bottom ? COURT.level : level);
    return { foot, size, turn: turned(Math.atan2(center.x - foot.x, center.z - foot.z)) };
  });
  const shapes = tower(5.6, 11, 5.4, 14);
  for (const name of ["stone", "tiles", "gold"] as const) group.add(repeat(shapes[name], materials[name], towers.map(({ foot, turn, size }) => placed(foot, turn, size))));
  group.add(repeat(banner(), materials.cloth, towers.flatMap(({ foot, turn, size }) => [-0.7, 0, 0.7].map((angle) => {
    const own = turn.clone().multiply(turned(angle));
    return placed(new Vector3(0, 16.8, 7.1).multiplyScalar(size).applyQuaternion(own).add(foot), own, 0.8, 1.1);
  }))));

  /* what grows and lies there */
  const put = (kind: PropKind, color: number, count: number, place: () => Vector3, size = 1) => group.add(...scatter(kind, color, Array.from({ length: count }, () => placed(place(), turned(random() * 6.28), size * (0.75 + random() * 0.6))), center, random));
  const between = (from: number, to: number) => from + random() * (to - from);
  put("palms", 0x4a6a2c, 34, () => (random() < 0.5 ? at(between(edgeX + 400, right - 500), between(bottom + 500, top - 300), level) : at(between(left + 300, edgeX), between(bottom + 500, edgeY - 350), level)), 1.5);
  put("palms", 0x4a6a2c, 16, () => at(between(left + 300, COURT.right - 300), top - between(150, 420), COURT.level), 1.7);
  put("ferns", 0x4a6a2c, 90, () => {
    const step = Math.floor(random() * TERRACES);
    const reach = (TERRACES - step) * STEP - 160;
    const ground = level + (step + 1) * RISE;
    return random() < 0.45 ? at(COURT.right + reach, between(COURT.bottom, TERRACE_END), ground) : at(between(left, COURT.right), COURT.bottom - reach, ground);
  }, 1.6);
  put("rubble", 0x6d5140, 34, () => at(BREAK.x + (random() + random() - 1) * 3000, BREAK.y + (random() + random() - 1) * 2300, COURT.level), 2);
  put("rocks", 0x54392e, 40, () => at(BREAK.x + (random() + random() - 1) * 2800, BREAK.y + (random() + random() - 1) * 2200, COURT.level), 2.2);
  return group;
}

/** Dark crystals and pieces of floors that float around all platforms, up to the last one */
export function buildDebris(center: Vector3): Group {
  const group = new Group();
  const random = createRandom(43);
  const put = (kind: PropKind, color: number, count: number, near: number, size: number) => group.add(...scatter(kind, color, Array.from({ length: count }, (_, index) => {
    const [angle, away] = [random() * Math.PI * 2, near + random() * 90];
    const turn = new Quaternion().setFromAxisAngle(new Vector3(random() - 0.5, random() * 0.6 - 0.3, random() - 0.5).normalize(), kind === "islands" ? random() * 0.35 : random() * 3);
    return placed(new Vector3(center.x + Math.cos(angle) * away, 62 + ((index + random()) / count) * (SKY - 62), center.z + Math.sin(angle) * away), turn, size * (0.5 + random() * 1.3));
  }), center, random));
  put("spires", 0x2f1440, 46, 72, 1.5);
  put("floatingRocks", 0x36213c, 60, 60, 3.2);
  put("islands", 0x32467e, 20, 66, 1.5);
  return group;
}
