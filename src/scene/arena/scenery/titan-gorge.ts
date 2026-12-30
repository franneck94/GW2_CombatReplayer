/*
 * What stands and lies in the gorge where Greer waits: broken trunks all over the orange slopes in the east, twisted wood on the high rocks in the west,
 * a hollow tree behind the ledge in the north, a pool with dead trees and white sinter in the south east, and a steaming cone in the north.
 * The places are measured in the map of the game, and those on the ground are taken from the arena picture of Elite Insights.
 */
import {
  BufferAttribute, BufferGeometry, Group, Mesh, MeshStandardMaterial, Quaternion, Shape, ShapeGeometry, Vector2, Vector3,
} from "three";
import { boulder, cone, crag, join, soften, tube } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { landAt, type Land } from "../land.ts";
import { deadTree, grass, vine } from "../plants.ts";
import { scatter } from "../props.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildSteam } from "./steam.ts";
import { clearView, placed, repeat, UP } from "./tools.ts";

export interface TitanGorge {
  kind: "titan-gorge";
  land: Land;
}

type Random = () => number;
/** A place on the arena picture, in its pixels */
type Spot = [x: number, y: number];

/* The arena picture has 1912 × 1845 pixels, from x 11300 to 18374 and from y -3794 down to -10621 in the game. */
const INCHES_PER_PIXEL = 3.7;
const POOL: Spot[] = [[1293, 1450], [1376, 1413], [1447, 1357], [1517, 1316], [1556, 1266], [1610, 1336], [1691, 1420], [1634, 1457], [1620, 1603], [1476, 1716], [1400, 1693], [1339, 1611], [1335, 1530]];
const SINTER: Spot = [1278, 1535];
const DEAD_TREES: Spot[] = [[1431, 1322], [1413, 1373], [1276, 1411], [1349, 1529], [749, 1593], [1133, 1720], [1500, 1430], [1585, 1520], [1450, 1620], [1560, 1390]];
/** The free rock in front of the way out, and the one that parts the north */
const ROCKS: { at: Spot; width: number; height: number; depth: number }[] = [
  { at: [545, 215], width: 6, height: 6.5, depth: 7 },
  { at: [915, 270], width: 5, height: 7.5, depth: 5 },
  { at: [925, 345], width: 3, height: 4, depth: 4 },
  { at: [1010, 215], width: 6, height: 9, depth: 4.5 },
];
/** Broken trunks that lie on the ground: the two ends of each */
const LOGS: [from: Spot, to: Spot][] = [[[222, 668], [228, 905]], [[1100, 170], [975, 385]]];
const GEYSER: Spot = [1135, 290];

/* In inches from the middle of the land to the east and the south */
const HOLLOW_TREE = { at: [-640, -2620, 330], radius: 560, height: 1650 };
const BROKEN_TREE = { at: [1330, -930, 60], width: 130, height: 640 };
/** Where wood climbs the high rocks, along the west side of the floor */
const CLIMBERS = [-1180, -980, -420, -260, -60, 90, 240, 420, 1500, 1650, 1980, 2200];
const [STUMPS, SLOPE_LOGS, CRESTS, BURNT, VINES] = [170, 90, 150, 40, 90];
const [PEBBLES, TUFTS] = [1400, 420];

const wood = (color: number, relief = 1.2) => addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast: 1, depth: relief, grain: [1, 0.16, 1] });
const rock = (color: number, cover?: { color: number; amount: number }) => addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast: 0.9, depth: 1.3, cover });

/** A trunk that broke off, with long splinters. It is 1 high and about 1 wide at the foot. */
function stump(random: Random): BufferGeometry {
  const sides = 11;
  const corners = Array.from({ length: sides }, (_, side) => {
    const angle = (side / sides) * Math.PI * 2;
    const [wide, top] = [0.85 + random() * 0.3, 0.5 + random() ** 2 * 0.5];
    const at = (radius: number, height: number) => new Vector3(Math.cos(angle) * radius * wide, height, Math.sin(angle) * radius * wide);
    return [at(1.35, -0.06), at(0.85, 0.14), at(0.62, top * 0.78), at(0.42, top)];
  });
  const positions: number[] = [];
  const heart = new Vector3(0, 0.45, 0);
  for (let side = 0; side < sides; side++) {
    const [own, next] = [corners[side], corners[(side + 1) % sides]];
    for (let row = 0; row < 3; row++) positions.push(...[own[row], own[row + 1], next[row], next[row], own[row + 1], next[row + 1]].flatMap((point) => point.toArray()));
    positions.push(...[own[3], heart, next[3]].flatMap((point) => point.toArray()));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  return soften(geometry, 0.5);
}

/** A piece of a trunk along the x axis, from 0 to 1, with splintered ends */
function log(random: Random): BufferGeometry {
  const splinters = [0, 1].flatMap((end) => Array.from({ length: 5 }, () => {
    const [y, z, length] = [(random() - 0.5) * 1.2, (random() - 0.5) * 1.2, 0.04 + random() * 0.14];
    return cone(0.28, 1, 4).scale(1, length, 1).rotateZ(end === 0 ? Math.PI / 2 : -Math.PI / 2).translate(end === 0 ? -length / 2 : 1 + length / 2, y * 0.6, z * 0.6);
  }));
  const stubs = Array.from({ length: 3 }, (_, index) => {
    const [x, turn] = [0.25 + index * 0.25 + random() * 0.1, random() * Math.PI * 2];
    return tube([[x, 0, 0], [x + 0.04, Math.cos(turn) * 1.5, Math.sin(turn) * 1.5], [x + 0.1, Math.cos(turn) * 2.4, Math.sin(turn) * 2.4]], [0.3, 0.2, 0.04], 5);
  });
  return join(tube([[0, 0, 0], [0.34, 0.12, 0.08], [0.68, -0.05, -0.06], [1, 0.02, 0]], [1, 0.93, 0.86, 0.78], 9), ...splinters, ...stubs);
}

/** A log between two places, this thick */
function between(from: Vector3, to: Vector3, thickness: number) {
  const along = to.clone().sub(from);
  const turn = new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), along.clone().normalize());
  return placed(from, turn).scale(new Vector3(along.length(), thickness, thickness));
}

/** A place on the land, this many meters above it */
const landSpot = (land: Land, site: Site, east: number, south: number, lift = 0) => new Vector3((land.middle.x + east) * METERS, site.floor + landAt(land, east, south) * METERS + lift, (south - land.middle.y) * METERS);
const steepness = (land: Land, east: number, south: number) => Math.hypot(landAt(land, east + 90, south) - landAt(land, east - 90, south), landAt(land, east, south + 90) - landAt(land, east, south - 90)) / 180;

/** Random places outside of the floor that somebody wants, in inches */
function find(land: Land, site: Site, random: Random, count: number, isWanted: (east: number, south: number, height: number, steep: number) => boolean): [east: number, south: number][] {
  const found: [number, number][] = [];
  for (let tries = 0; tries < count * 60 && found.length < count; tries++) {
    const [east, south] = [(random() - 0.5) * 8800, (random() - 0.5) * 8800];
    if (isWanted(east, south, landAt(land, east, south), steepness(land, east, south)) && !site.isGround(landSpot(land, site, east, south))) found.push([east, south]);
  }
  return found;
}

/** Broken trunks that stand and lie on the slopes, and trees above them */
function buildDeadWood(land: Land, site: Site): Group {
  const random = createRandom(404);
  const bark = clearView(wood(0x9c8a68), site.view);
  const group = new Group();
  const isSlope = (east: number, south: number, height: number, steep: number) => east > 900 + Math.max(0, south) * 0.3 && height > 20 && height < 150 + random() ** 2 * 1300 && steep < 1.1;
  const stumps = Array.from({ length: 3 }, () => [] as ReturnType<typeof placed>[]);
  find(land, site, random, STUMPS, isSlope).forEach(([east, south], index) => {
    const [thick, high] = [0.7 + random() ** 2 * 1.3, 2 + random() ** 1.6 * 6.5];
    const lean = new Quaternion().setFromAxisAngle(new Vector3(random() - 0.5, 0, random() - 0.5).normalize(), random() * 0.45);
    stumps[index % 3].push(placed(landSpot(land, site, east, south, -0.3), lean.multiply(new Quaternion().setFromAxisAngle(UP, random() * 6)), thick, high));
  });
  const logs = Array.from({ length: 2 }, () => [] as ReturnType<typeof between>[]);
  find(land, site, random, SLOPE_LOGS, isSlope).forEach(([east, south], index) => {
    const [thick, turn, length] = [0.45 + random() * 0.6, random() * 6.28, 180 + random() * 260];
    logs[index % 2].push(between(landSpot(land, site, east, south, thick * 0.7), landSpot(land, site, east + Math.cos(turn) * length, south + Math.sin(turn) * length, thick * (0.4 + random() * 2)), thick));
  });
  stumps.forEach((places, variant) => group.add(repeat(stump(createRandom(5 + variant)), bark, places, true)));
  logs.forEach((places, variant) => group.add(repeat(log(createRandom(15 + variant)), bark, places, true)));
  const stand = ([east, south]: [number, number]) => placed(landSpot(land, site, east, south, -0.5), new Quaternion().setFromAxisAngle(UP, random() * 6), 0.7 + random() * 0.9);
  group.add(...scatter("conifers", 0x2b3a1c, find(land, site, random, CRESTS, (_, south, height, steep) => height > (south < 0 ? 750 : 900) && steep < 0.75).map(stand), site.center, random));
  const burnt = find(land, site, random, BURNT, (east, south, height, steep) => south < -1700 && east > 300 && height > 300 && steep < 0.9);
  group.add(repeat(deadTree(createRandom(8)), clearView(wood(0x1d1915), site.view), burnt.map(stand), true));
  return group;
}

/** Old wood that winds up the high rocks, with a few branches that stick out, and vines from their ledges */
function buildTwisted(land: Land, site: Site): Group {
  const random = createRandom(808);
  /** Where the rock reaches a height, from the floor to the west */
  const faceAt = (south: number, height: number) => {
    let east = 400;
    while (east > -4300 && landAt(land, east, south) < height) east -= 25;
    return east;
  };
  const stems = CLIMBERS.map((south) => {
    const [height, turn] = [380 + random() * 700, random() * 6];
    let last = faceAt(south, 60);
    const points = Array.from({ length: 11 }, (_, step): [number, number, number] => {
      const up = step / 10;
      const own = south + Math.sin(up * 5 + turn) * 80 + (random() - 0.5) * 30;
      /* it goes on along the rock, and does not jump to the next one */
      last = Math.max(last - 60, Math.min(last + 60, faceAt(own, 60 + up * height)));
      return [(land.middle.x + last + 25 + Math.sin(up * 9 + turn) * 22) * METERS, site.floor - 0.5 + up * height * METERS, (own - land.middle.y) * METERS];
    });
    const thick = 0.45 + random() * 0.45;
    const twigs = [3, 5, 7].map((step) => {
      const [x, y, z] = points[step];
      const [east, side, length] = [0.4 + random(), (random() - 0.5) * 2, 1.5 + random() * 2.5];
      return tube([[x, y, z], [x + east * length * 0.5, y + length * 0.5, z + side * length * 0.5], [x + east * length, y + length * 0.6, z + side * length]], [thick * 0.4, thick * 0.2, 0.03], 5);
    });
    return join(tube(points, [thick * 1.5, thick * 0.9, thick * 0.6, thick * 0.15], 7), ...twigs);
  });
  const mesh = new Mesh(join(...stems), clearView(wood(0x5c5044), site.view));
  mesh.castShadow = true;
  const leaves = clearView(new MeshStandardMaterial({ color: 0x6c7630, roughness: 0.9, vertexColors: true }), site.view);
  const hanging = find(land, site, random, VINES, (east, south, height, steep) => height > 350 && height < 1300 && steep > 1.1 && (south > 1500 || east > -900))
    .map(([east, south]) => placed(landSpot(land, site, east, south, 0.4), new Quaternion().setFromAxisAngle(UP, random() * 6), 1.2 + random() * 1.6));
  const group = new Group();
  group.add(mesh, repeat(vine(createRandom(6)), leaves, hanging));
  return group;
}

/** The giant hollow tree in the north, where the way leads on, and the broken one with its splinters at the ledges */
function buildGiants(land: Land, site: Site): Group {
  const group = new Group();
  const random = createRandom(77);
  /* the measured heights have both trees in them */
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, [east, south, up]: number[]) => {
    const mesh = new Mesh(geometry, clearView(material, site.view));
    mesh.position.copy(landSpot(land, site, east, south)).setY(site.floor + up * METERS);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  const { at, radius, height } = HOLLOW_TREE;
  const [wide, high] = [radius * METERS, height * METERS];
  /* ribs of bark in half a ring that is open to the arena, some of them with moss */
  const ribs = Array.from({ length: 20 }, (_, index) => {
    const angle = Math.PI * (1.06 + (index / 19) * 0.88);
    const [x, z, thick] = [Math.cos(angle) * wide * 1.05, Math.sin(angle) * wide * 0.55, wide * (0.15 + random() * 0.07)];
    const lean = (random() - 0.5) * 1.6;
    return tube([[x * 1.12, -3, z], [x + lean * 0.3, high * 0.3, z], [x + lean, high * 0.7, z - 0.6], [x * 0.94 + lean, high * (0.94 + random() * 0.2), z - 1]], [thick * 1.35, thick, thick * 0.92, thick * 0.8], 8);
  });
  add(join(...ribs.filter((_, index) => index < 6 || index > 13)), wood(0x5e4a34, 1.8), at);
  add(join(...ribs.filter((_, index) => index >= 6 && index <= 13)), wood(0x80663e, 1.8), at);
  add(join(...[-1, 1].map((side) => tube([[side * wide * 1.1, -2, 0.8], [side * wide * 1.02, high * 0.4, 0.9], [side * wide * 0.98, high * 0.9, 0.4]], [1.5, 1.7, 1.2], 7))), rock(0x5c6420, { color: 0x7c8426, amount: 0.5 }), at);

  const broken = BROKEN_TREE;
  const [width, tall] = [broken.width * METERS, broken.height * METERS];
  const planks = Array.from({ length: 11 }, (_, index) => {
    const [turn, length] = [index * 1.9 + random(), 3 + random() * 6];
    const from = new Vector3(Math.cos(turn) * width * 0.4, tall * (0.25 + random() * 0.5), Math.sin(turn) * width * 0.4);
    return tube([from.toArray(), [from.x + Math.cos(turn) * length, from.y + length * (0.2 + random() * 0.8), from.z + Math.sin(turn) * length]], [0.55, 0.12], 4);
  });
  add(join(stump(createRandom(91)).scale(width, tall, width * 0.8), ...planks), wood(0x6c5e4e, 1.6), broken.at);
  return group;
}

/** On the ground of the arena: the pool, the rocks and broken trunks, and pebbles and grass */
function buildGround(site: Site): Group {
  const random = createRandom(1234);
  const group = new Group();
  const on = ([x, y]: Spot, height = 0) => new Vector3((11300 + x * INCHES_PER_PIXEL) * METERS, site.floor + height, (3794 + y * INCHES_PER_PIXEL) * METERS);
  const anyTurn = () => new Quaternion().setFromAxisAngle(UP, random() * 6);
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, at: Vector3, turn = anyTurn()) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(at);
    mesh.quaternion.copy(turn);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };

  const outline = new Shape(POOL.map((spot) => {
    const { x, z } = on(spot);
    return new Vector2(x, -z);
  }));
  const water = new Mesh(new ShapeGeometry(outline).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: 0x1f8676, emissive: 0x06241e, roughness: 0.1, metalness: 0.35, transparent: true, opacity: 0.72 }));
  water.position.y = site.floor + 0.05;
  water.receiveShadow = true;
  group.add(water);

  const sinter = rock(0xd8d0bc);
  /* a white crust around the water, and a heap of it on its west side */
  const crust = POOL.flatMap((spot, index) => {
    const next = POOL[(index + 1) % POOL.length];
    return [0, 1, 2].map((step) => {
      const size = 0.4 + random() * 0.9;
      return placed(on([spot[0] + (next[0] - spot[0]) * (step / 3), spot[1] + (next[1] - spot[1]) * (step / 3)], -size * 0.2), anyTurn(), size, size * (0.3 + random() * 0.4));
    });
  });
  group.add(repeat(soften(boulder(1, 0.8, 1, 7, 0.3, 2)), sinter, crust, true));
  add(join(crag(3.6, 2, 3, 31, 11, 4), cone(1.1, 2.2, 9).translate(0.3, 1.8, 0.2)), sinter, on(SINTER, 0.4));

  const trees = DEAD_TREES.map((spot) => placed(on(spot, -0.2), anyTurn(), 0.55 + random() * 0.55));
  group.add(repeat(deadTree(createRandom(3)), wood(0x1c1610), trees, true));

  const stone = rock(0x8a5a34, { color: 0x6a6428, amount: 0.12 });
  ROCKS.forEach(({ at, width, height, depth }, index) => add(crag(width * 1.25, height * 1.3, depth * 1.25, 50 + index, 8, 5), stone, on(at, height * 0.5)));
  const trunk = wood(0xa8977a);
  LOGS.forEach(([from, to], index) => group.add(repeat(log(createRandom(25 + index)), trunk, [between(on(from, 0.7), on(to, 0.55), 0.8)], true)));

  /* the cone that steam comes out of */
  add(join(cone(2.8, 3, 10).translate(0, 1.4, 0), crag(5, 1.6, 4.6, 44, 9, 4).translate(0, 0.3, 0)), rock(0xaaa48c), on(GEYSER));

  const spread = () => {
    const spot = site.at(random() * Math.PI * 2, 0, site.floor);
    return spot.lerp(site.center, 1 - Math.sqrt(random()));
  };
  const pebbles = Array.from({ length: PEBBLES }, () => {
    const size = 0.06 + random() ** 3 * 0.3;
    return placed(spread(), anyTurn(), size, size * 0.55);
  });
  group.add(repeat(soften(boulder(1, 1, 1, 9, 0.35, 1)), rock(0x9a8a66), pebbles));
  /* grass grows in the south, in patches */
  const patches = createCloudNoise(65, 13, 3);
  const tufts = Array.from({ length: TUFTS * 6 }, spread)
    .filter(({ x, z }) => z - site.center.z > 16 && patches(x / 90, z / 90) > 0.56)
    .slice(0, TUFTS)
    .map((spot) => placed(spot, anyTurn(), 0.55 + random() * 0.45, 0.3 + random() * 0.25));
  group.add(repeat(grass(createRandom(2)), new MeshStandardMaterial({ color: 0x7c8424, roughness: 0.9, vertexColors: true }), tufts));
  return group;
}

export function buildTitanGorge({ land }: TitanGorge, site: Site): Parts {
  const vent = new Vector3((11300 + GEYSER[0] * INCHES_PER_PIXEL) * METERS, site.floor + 2.9, (3794 + GEYSER[1] * INCHES_PER_PIXEL) * METERS);
  const steam = buildSteam([{ at: vent, size: 1 }]);
  const object = new Group();
  object.add(buildDeadWood(land, site), buildTwisted(land, site), buildGiants(land, site), buildGround(site), steam.object);
  return { object, update: steam.update };
}
