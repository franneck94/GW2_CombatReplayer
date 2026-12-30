/*
 * The palace of the djinn far below the platforms of Cardinal Sabir, after the map of the game: a court with a torn blue floor between striped
 * walls, pillars with palms on them, towers of red brick with open domes, stairs, and a garden that lies lower. Smooth cliffs stand around it.
 */
import { DoubleSide, Group, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Shape, ShapeGeometry, Vector3, type BufferGeometry, type Material } from "three";
import { box, crag, join, joinMapped, tube, turned } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { METERS } from "../space.ts";
import { SABIR_LAND } from "./lands/sabir.ts";
import { fronds } from "./plants.ts";
import { scatter, type PropKind } from "./props.ts";
import { createRandom } from "./random.ts";
import { brickMaterial, wrapped } from "./scenery/bricks.ts";
import { carpet, courtStripes, goldenStars, STRIPES } from "./scenery/djinn-tiles.ts";
import { flight, tower } from "./scenery/palace-parts.ts";
import { placed, repeat, UP } from "./scenery/tools.ts";
import { buildVoidCrystals, type Splinter } from "./scenery/void-crystals.ts";

/* All places are inches from the middle of the first platform to the east and the south, and heights are above it. */
type Area = [west: number, north: number, east: number, south: number];
type Spot = [east: number, south: number];
const [COURT, STEP, GARDEN, HIGH] = [-3461, -3660, -3905, -1700];
/** The walls stand at the edge of it. */
const PALACE: Area = [-2920, -3490, 6700, 4660];
const COURT_AREA: Area = [-2920, -3490, 3050, 2700];
const STAIRS_AREA: Area = [3050, -3490, 6700, -1100];
const WALL_TOP = -1804;
const PILLARS: Spot[] = [[-821, 4480], [928, 4480], [2700, 4480], [4450, 4480], [-2689, 2759], [-2689, 703], [-2689, -1408], [2712, -3342], [927, -3342], [-859, -3342], [6540, 2759], [6540, 900]];
const TOWERS: Spot[] = [[-2620, -3230], [-2620, 4400], [3300, -900], [6440, 4400], [3300, 2950]];
const PILLAR = { foot: -4033, top: -1667 };
/** Brown earth where the floor is missing */
const HOLES: { at: Spot; reach: [east: number, south: number] }[] = [{ at: [1450, 250], reach: [1500, 1150] }, { at: [-1350, -2150], reach: [620, 420] }, { at: [-1900, 250], reach: [260, 800] }, { at: [-300, -2350], reach: [420, 260] }];
/** The heap where a part of the palace fell down, and the stones that float above it */
const HEAP: Spot = [1500, 200];
/** The rocks and crystals around the platforms go from this height above the ground to the last platform, in meters. */
const [LOW, SKY] = [62, 190];
const CRYSTALS: Splinter[] = [
  [[5200, -4600, 300], [3000, -5400, 6200], 1500], [[6600, -900, 900], [5600, 900, 7000], 1700], [[-900, -5800, 1600], [-2200, -4700, 5200], 900],
  [[2300, 6000, 700], [500, 5600, 6300], 1500], [[-4200, 5200, 1500], [-5200, 3800, 5600], 900], [[6200, 4600, 1200], [7300, 3400, 6100], 1300],
];

const { middle } = SABIR_LAND;
const at = (east: number, south: number, up: number) => new Vector3((middle.x + east) * METERS, (up - middle.level) * METERS, (south - middle.y) * METERS);
const turnedBy = (angle: number) => new Quaternion().setFromAxisAngle(UP, angle);
const [TO_SOUTH, TO_NORTH, TO_EAST, TO_WEST] = [0, Math.PI, Math.PI / 2, -Math.PI / 2].map(turnedBy);

/** Whether the palace is at this place instead of the land */
export const isCourtyard = (east: number, south: number) => east > PALACE[0] - 60 && east < PALACE[2] + 60 && south > PALACE[1] - 60 && south < PALACE[3] + 60;

/** A flat floor, whose picture starts in its middle */
function floor([west, north, east, south]: Area, up: number, material: Material): Mesh {
  const mesh = new Mesh(wrapped(new PlaneGeometry((east - west) * METERS, (south - north) * METERS).rotateX(-Math.PI / 2)), material);
  mesh.position.copy(at((west + east) / 2, (north + south) / 2, up));
  mesh.receiveShadow = true;
  return mesh;
}

/** The walls along the sides, with a ledge and small jugs of bronze on them. The way up is open. */
function buildWalls(group: Group, surface: (color: number, extra?: object, contrast?: number) => MeshStandardMaterial): void {
  const [west, north, east, south] = PALACE;
  const [striped, trim] = [courtStripes(), surface(0x8f8062)];
  const jugs: Matrix4[] = [];
  const add = (from: Spot, to: Spot, foot: number, top: number, turn: Quaternion) => {
    const [length, height] = [Math.hypot(to[0] - from[0], to[1] - from[1]) * METERS, (top - foot) * METERS];
    const inner = new Vector3(0, 0, 1).applyQuaternion(turn);
    const place = at((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, top);
    const wall = new Mesh(wrapped(new PlaneGeometry(length, height).translate(0, STRIPES / 2 - height / 2, 0)), striped);
    wall.quaternion.copy(turn);
    wall.position.copy(place).setY(place.y - STRIPES / 2);
    const ledge = new Mesh(join(box(length, 0.7, 2.6), box(length, 0.5, 1.4).translate(0, -1.4, 0), box(length, 1.1, 1).translate(0, 0.5 - height, 0)), trim);
    ledge.quaternion.copy(turn);
    ledge.position.copy(place);
    group.add(wall, ledge);
    const count = Math.floor(length / 15);
    for (let index = 0; index < count; index++) jugs.push(placed(at(from[0] + ((to[0] - from[0]) * (index + 0.5)) / count, from[1] + ((to[1] - from[1]) * (index + 0.5)) / count, top).addScaledVector(inner, 0.4), turn, 1.5));
  };
  add([west, south], [west, north], COURT - 460, WALL_TOP, TO_EAST);
  add([west, north], [east, north], COURT, WALL_TOP, TO_SOUTH);
  add([west, south], [east, south], GARDEN, WALL_TOP, TO_NORTH);
  add([east, -1100], [east, south], GARDEN, WALL_TOP, TO_WEST);
  /* what the stairs and the terrace in the northeast stand on */
  add([STAIRS_AREA[0] + 1200, STAIRS_AREA[3]], [east, STAIRS_AREA[3]], GARDEN, HIGH, TO_SOUTH);
  group.add(repeat(turned([[0.02, 0], [0.55, 0.05], [0.4, 0.4], [1, 1.5], [1.15, 2.2], [0.8, 3], [0.4, 3.4], [0.6, 3.8], [0.5, 3.9], [0.06, 4.6]], 12), surface(0x7a4c1c, { roughness: 0.45, metalness: 0.5 }), jugs));
}

/** Pillars of sandstone that get thinner, and towers of brick with the frame of a dome */
function buildPillars(group: Group, surface: (color: number, extra?: object, contrast?: number) => MeshStandardMaterial): void {
  const height = (PILLAR.top - PILLAR.foot) * METERS;
  const square = (points: [number, number][]) => turned(points.map(([reach, up]): [number, number] => [reach * Math.SQRT2, up]), 4).rotateY(Math.PI / 4).toNonIndexed();
  const flat = (geometry: BufferGeometry) => (geometry.computeVertexNormals(), geometry);
  const [stone, leaf] = [surface(0xb06a3c, {}, 1), new MeshStandardMaterial({ color: 0x5c7a34, roughness: 0.9, vertexColors: true, side: DoubleSide })];
  const pillar = flat(square([[4.4, 0], [4.2, 3], [2.9, 4], [2.5, height - 5], [2.9, height - 4.4], [2.7, height - 4], [4, height - 2.4], [4, height], [0.01, height]]));
  const places = PILLARS.map(([east, south]) => placed(at(east, south, PILLAR.foot), turnedBy(0)));
  group.add(repeat(pillar, stone, places), repeat(fronds(createRandom(5), 16, 8), leaf, PILLARS.map(([east, south], index) => placed(at(east, south, PILLAR.top), turnedBy(index)))));

  const bricks = brickMaterial({ tint: [14, 38, 34], spread: 0.5, joint: "#5c4c3c", length: [0.9, 1.6], row: 0.42, size: 14 });
  const shaft = wrapped(flat(square([[5.6, 0], [4.6, 5], [4.3, height - 3], [5.4, height - 1], [5.4, height + 1]])));
  const towers = TOWERS.map(([east, south]) => placed(at(east, south, PILLAR.foot), turnedBy(0)));
  const ribs = Array.from({ length: 8 }, (_, index) => tube([[4.4, 0, 0], [4.5, 3.4, 0], [3.6, 6.4, 0], [1.8, 8.2, 0], [0, 8.9, 0]], [0.5, 0.42, 0.42, 0.4, 0.3], 5).rotateY((index / 8) * Math.PI * 2));
  const dome = join(...ribs, turned([[4.9, 0], [5.3, 0.4], [5.3, 1.2], [4.7, 1.6]], 20), turned([[0.6, 8.6], [0.9, 9.3], [0.2, 10.4], [0.02, 12]], 8)).translate(0, height + 2.6, 0);
  const cap = flat(square([[5.9, height + 1], [6.4, height + 1.6], [6.4, height + 2.6], [0.01, height + 2.7]]));
  group.add(repeat(shaft, bricks, towers), repeat(dome, surface(0x54858a), towers), repeat(cap, surface(0x96826a), towers));
}

/** The earth below the missing plates, with broken pieces around it, and the heap */
function buildRuins(group: Group, tiles: Material, surface: (color: number, extra?: object, contrast?: number) => MeshStandardMaterial): void {
  const random = createRandom(17);
  const earth = surface(0x54402e, {}, 1.1);
  const [rubble, marble] = [surface(0x5e4834, { flatShading: true }, 1), surface(0x8c8480, { flatShading: true })];
  const broken: Matrix4[] = [];
  for (const { at: [east, south], reach: [wide, deep] } of HOLES) {
    const outline = Array.from({ length: 22 }, (_, corner) => {
      const [angle, away] = [(corner / 22) * Math.PI * 2, 0.7 + random() * 0.42];
      return [Math.cos(angle) * wide * away * METERS, Math.sin(angle) * deep * away * METERS] as const;
    });
    const shape = new Shape();
    outline.forEach(([x, y], index) => shape[index ? "lineTo" : "moveTo"](x, y));
    const hole = new Mesh(new ShapeGeometry(shape).rotateX(-Math.PI / 2), earth);
    hole.position.copy(at(east, south, COURT + 3));
    group.add(hole);
    for (const [x, y] of outline) if (random() < 0.75) {
      const tilt = new Quaternion().setFromAxisAngle(new Vector3(random() - 0.5, 0, random() - 0.5).normalize(), 0.12 + random() * 0.4);
      broken.push(placed(at(east, south, COURT).add(new Vector3(x, 0.4 + random(), -y)), turnedBy(random() * 6).multiply(tilt), 0.5 + random() * 0.8));
    }
  }
  group.add(repeat(joinMapped(wrapped(box(6, 0.9, 5))), tiles, broken), repeat(box(5.7, 1.5, 4.7).translate(0, -0.9, 0), earth, broken));
  const [brown, gray] = [0, 1].map(() => [[], [], []] as Matrix4[][]);
  for (let index = 0; index < 130; index++) {
    const [angle, away] = [random() * Math.PI * 2, random() ** 0.8];
    const size = new Vector3(4 + random() * 9, 3 + random() * 6, 4 + random() * 8).multiplyScalar(1.2 - away * 0.7);
    const spot = at(HEAP[0] + Math.cos(angle) * away * 1250, HEAP[1] + Math.sin(angle) * away * 900, COURT + (1 - away) ** 1.3 * 520);
    brown[index % 3].push(new Matrix4().compose(spot, turnedBy(random() * 6).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), random())), size));
  }
  /* blocks of the palace that rise as if there was no weight */
  for (let index = 0; index < 24; index++) {
    const up = (index / 24) ** 1.1;
    const spot = at(HEAP[0] + 500 + (random() - 0.5) * 700, HEAP[1] - 100 + (random() - 0.5) * 700, COURT + 500 + up * 2300);
    gray[index % 3].push(new Matrix4().compose(spot, new Quaternion().setFromAxisAngle(new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), random() * 3), new Vector3(3 + random() * 6, 3 + random() * 6, 3 + random() * 5)));
  }
  [0, 1, 2].forEach((variant) => group.add(repeat(crag(1, 1, 1, 210 + variant, 9, 2), rubble, brown[variant]), repeat(crag(1, 1, 1, 220 + variant, 7, 2), marble, gray[variant])));
}

export function buildCourtyard(center: Vector3): Group {
  const group = new Group();
  const random = createRandom(91);
  const surface = (color: number, extra = {}, contrast = 0.7) => addRelief(new MeshStandardMaterial({ color, roughness: 0.95, ...extra }), { contrast });
  const [blue, yellow, paving] = [carpet(), goldenStars(), surface(0x8d7f66)];
  const [west, , east, south] = PALACE;
  /* the court and its border, the step to the garden, the garden, and the terrace in the northeast */
  group.add(floor(COURT_AREA, COURT - 4, paving), floor([west + 420, -3060, 3050, 2380], COURT, blue));
  group.add(floor([west, COURT_AREA[3], 3050, 3080], STEP, paving), floor([west, 3080, east, south], GARDEN, yellow), floor([3050, STAIRS_AREA[3], east, 3080], GARDEN, yellow));
  group.add(floor([3700, -300, 6200, 700], GARDEN + 4, blue), floor([-500, 3400, 2400, 4200], GARDEN + 4, blue), floor([STAIRS_AREA[0] + 1200, STAIRS_AREA[1], east, STAIRS_AREA[3]], HIGH, paving));
  const riser = (from: Spot, to: Spot, low: number, high: number, turn: Quaternion) => {
    const mesh = new Mesh(new PlaneGeometry(Math.hypot(to[0] - from[0], to[1] - from[1]) * METERS, (high - low) * METERS), paving);
    mesh.position.copy(at((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (low + high) / 2));
    mesh.quaternion.copy(turn);
    group.add(mesh);
  };
  riser([west, COURT_AREA[3]], [3050, COURT_AREA[3]], STEP, COURT, TO_SOUTH);
  riser([west, 3080], [3050, 3080], GARDEN, STEP, TO_SOUTH);
  riser([3050, STAIRS_AREA[3]], [3050, 3080], GARDEN, COURT, TO_EAST);

  buildWalls(group, surface);
  buildPillars(group, surface);
  buildRuins(group, blue, surface);

  const steps = surface(0xa39276);
  const stairs = (width: number, low: number, high: number, length: number, count: number, places: [...Spot, turn: Quaternion][]) => group.add(repeat(flight(width, (high - low) * METERS, length, count), steps, places.map(([x, y, turn]) => placed(at(x, y, low), turn))));
  stairs(16, STEP, COURT, 9, 10, [[-916, COURT_AREA[3], TO_SOUTH], [2061, COURT_AREA[3], TO_SOUTH]]);
  stairs(16, GARDEN, STEP, 10, 12, [[-916, 3080, TO_SOUTH], [2061, 3080, TO_SOUTH]]);
  stairs(16, GARDEN, COURT, 17, 22, [[3050, 973, TO_EAST]]);
  stairs(30, COURT, HIGH, 44, 60, [[STAIRS_AREA[0] + 1200, -2292, TO_WEST]]);

  /* a small pavilion with a golden dome in the garden */
  const pavilion = tower(4.6, 1, 8, 8);
  const house = [placed(at(4950, 1500, GARDEN), turnedBy(0), 1.4)];
  group.add(repeat(pavilion.stone, surface(0xa89a80), house), repeat(pavilion.gold, surface(0xc98a26, { roughness: 0.4, metalness: 0.55 }), house));

  const put = (kind: PropKind, color: number, count: number, place: () => Vector3, size = 1) => group.add(...scatter(kind, color, Array.from({ length: count }, () => placed(place(), turnedBy(random() * 6.28), size * (0.75 + random() * 0.6))), center, random));
  const between = (from: number, to: number) => from + random() * (to - from);
  put("palms", 0x4a6a2c, 26, () => (random() < 0.6 ? at(between(3300, east - 300), between(-600, 2900), GARDEN) : at(between(west + 400, east - 400), between(3400, south - 250), GARDEN)), 1.5);
  put("ferns", 0x4a6a2c, 80, () => (random() < 0.5 ? at(between(west + 200, 2900), COURT_AREA[3] - between(60, 260), COURT) : at(3050 - between(60, 240), between(-900, 2600), COURT)), 2);
  put("rubble", 0x5d4838, 40, () => at(HEAP[0] + (random() + random() - 1) * 1900, HEAP[1] + (random() + random() - 1) * 1500, COURT), 2);
  group.add(buildVoidCrystals(CRYSTALS, 110, at, center));
  return group;
}

/** Dark crystals and pieces of floors that float around all platforms, up to the last one */
export function buildDebris(center: Vector3): Group {
  const group = new Group();
  const random = createRandom(43);
  const put = (kind: PropKind, color: number, count: number, near: number, size: number) => group.add(...scatter(kind, color, Array.from({ length: count }, (_, index) => {
    const [angle, away] = [random() * Math.PI * 2, near + random() * 90];
    const turn = new Quaternion().setFromAxisAngle(new Vector3(random() - 0.5, random() * 0.6 - 0.3, random() - 0.5).normalize(), kind === "islands" ? random() * 0.35 : random() * 3);
    return placed(new Vector3(center.x + Math.cos(angle) * away, LOW + ((index + random()) / count) * (SKY - LOW), center.z + Math.sin(angle) * away), turn, size * (0.5 + random() * 1.3));
  }), center, random));
  put("spires", 0x2f1440, 30, 96, 1.5);
  put("floatingRocks", 0x3c2a38, 44, 74, 2.8);
  put("islands", 0x32508e, 24, 66, 1.5);
  return group;
}
