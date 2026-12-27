/*
 * The gorge where Greer waits, after pictures of the game: an orange slope full of broken trunks in the east, twisted wood on the rocks,
 * a pool with dead trees and white sinter in the south east, and a steaming cone in the north.
 * The places of the things on the ground are taken from the arena picture of Elite Insights.
 */
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, Mesh, MeshStandardMaterial, Quaternion, Shape, ShapeGeometry, Sprite, SpriteMaterial, Vector2, Vector3,
} from "three";
import { boulder, cone, crag, join, soften, tube } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { deadTree, grass } from "../plants.ts";
import { scatter } from "../props.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, placed, repeat, UP } from "./tools.ts";

export interface TitanGorge {
  kind: "titan-gorge";
  /** Where the orange slope is, in parts of a turn from the east over the south. The end can be more than 1. */
  slope: [from: number, to: number];
  /** Where twisted wood climbs the rocks, in the same parts */
  wood: [from: number, to: number];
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

/** From the edge of the ground to the crest of the slope, in meters */
const SLOPE = { start: 1.5, width: 52, height: 24, end: 0.06 };
const [STUMPS, SLOPE_LOGS, CRESTS] = [190, 70, 130];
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

/** The slope: its height and place for how far along (0 to 1) and how far up (0 to 1) */
function planSlope({ slope: [from, to] }: TitanGorge, site: Site): (along: number, up: number) => Vector3 {
  const [gullies, lumps] = [createCloudNoise(61, 41, 3), createCloudNoise(62, 11, 4)];
  return (along, up) => {
    const part = from + (to - from) * along;
    const angle = part * Math.PI * 2;
    const open = Math.min(1, along / SLOPE.end * (to - from), (1 - along) / SLOPE.end * (to - from));
    const rise = Math.min(1, up / 0.8) ** 1.3 * (0.8 + lumps(part, 0.2) * 0.4);
    const rough = (gullies(part, up * 0.12) - 0.5) * 3.2 + (lumps(part * 3, up * 0.7) - 0.5) * 2.5;
    const place = site.at(angle, SLOPE.start + up * SLOPE.width, 0);
    place.y = site.surface - 0.2 + (SLOPE.height * rise + rough * Math.min(1, up * 5)) * open;
    return place;
  };
}

function buildSlope(place: ReturnType<typeof planSlope>, site: Site): Mesh {
  const [columns, rows] = [150, 34];
  const positions: number[] = [];
  const colors: number[] = [];
  const [rust, orange, sand, pale] = [new Color(0x6e4420), new Color(0xa4682c), new Color(0xbe9450), new Color(0xd4c498)];
  const [streaks, patches] = [createCloudNoise(63, 57, 3), createCloudNoise(64, 9, 4)];
  for (let column = 0; column <= columns; column++) {
    for (let row = 0; row <= rows; row++) {
      const [along, up] = [column / columns, row / rows];
      positions.push(...place(along, up).toArray());
      const color = rust.clone().lerp(orange, Math.min(1, Math.max(0, (streaks(along, up * 0.15) - 0.35) * 3)));
      color.lerp(sand, Math.min(1, Math.max(0, (patches(along, up) - 0.5) * 4 + (up - 0.5) * 1.5)));
      color.lerp(pale, Math.min(1, Math.max(0, (up - 0.72) * 5 + (patches(along * 2, up) - 0.5) * 2)));
      colors.push(color.r, color.g, color.b);
    }
  }
  const indices: number[] = [];
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      const [start, next] = [column * (rows + 1) + row, (column + 1) * (rows + 1) + row];
      indices.push(start, start + 1, next, next, start + 1, next + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = addRelief(new MeshStandardMaterial({ vertexColors: true, roughness: 1, side: DoubleSide }), { contrast: 0.8, depth: 1.2 });
  const mesh = new Mesh(geometry, clearView(material, site.center));
  mesh.receiveShadow = true;
  return mesh;
}

/** Broken trunks that stand and lie on the slope */
function buildDeadWood(place: ReturnType<typeof planSlope>, site: Site): Group {
  const random = createRandom(404);
  const bark = clearView(wood(0x9c8660), site.center);
  const stumps = Array.from({ length: 3 }, () => [] as ReturnType<typeof placed>[]);
  for (let index = 0; index < STUMPS; index++) {
    const [along, up] = [(index + random()) / STUMPS, 0.04 + random() * 0.8];
    const [thick, high] = [0.7 + random() ** 2 * 1.3, 2 + random() ** 1.6 * 6.5];
    const lean = new Quaternion().setFromAxisAngle(new Vector3(random() - 0.5, 0, random() - 0.5).normalize(), random() * 0.3);
    const spot = place(along, up);
    spot.y -= 0.3;
    stumps[index % 3].push(placed(spot, lean.multiply(new Quaternion().setFromAxisAngle(UP, random() * 6)), thick, high));
  }
  const logs = Array.from({ length: 2 }, () => [] as ReturnType<typeof between>[]);
  for (let index = 0; index < SLOPE_LOGS; index++) {
    const [along, up] = [(index + random()) / SLOPE_LOGS, 0.02 + random() ** 1.5 * 0.7];
    const thick = 0.45 + random() * 0.6;
    const from = place(along, up);
    const to = place(Math.min(1, Math.max(0, along + (random() - 0.5) * 0.045)), Math.min(1, up + (random() - 0.3) * 0.15));
    from.y += thick * 0.7;
    to.y += thick * (0.4 + random() * 2);
    logs[index % 2].push(between(from, to, thick));
  }
  const group = new Group();
  stumps.forEach((places, variant) => group.add(repeat(stump(createRandom(5 + variant)), bark, places, true)));
  logs.forEach((places, variant) => group.add(repeat(log(createRandom(15 + variant)), bark, places, true)));
  const crests = Array.from({ length: CRESTS }, (_, index) => {
    const spot = place((index + random()) / CRESTS, 0.82 + random() * 0.18);
    spot.y -= 0.5;
    return placed(spot, new Quaternion().setFromAxisAngle(UP, random() * 6), 0.7 + random() * 0.9);
  });
  group.add(...scatter("conifers", 0x2b3a1c, crests, site.center, random));
  return group;
}

/** Old grey wood that winds up the rocks, with a few branches that stick out */
function buildTwisted({ wood: [from, to] }: TitanGorge, site: Site): Mesh {
  const random = createRandom(808);
  const count = 46;
  const stems = Array.from({ length: count }, (_, index) => {
    const part = from + (to - from) * ((index + random()) / count);
    const [height, turn] = [7 + random() ** 1.3 * 17, random() * 6];
    const points = Array.from({ length: 11 }, (_, step): [number, number, number] => {
      const up = step / 10;
      const spot = site.at((part + Math.sin(up * 5 + turn) * 0.007 + (random() - 0.5) * 0.002) * Math.PI * 2, 8 + up * height * 0.2 + Math.sin(up * 9 + turn) * 0.9, 0);
      return [spot.x, site.surface - 0.5 + up * height, spot.z];
    });
    const thick = 0.5 + random() * 0.9;
    const twigs = [3, 5, 7].map((step) => {
      const [x, y, z] = points[step];
      const [east, south, length] = [(random() - 0.5) * 2, (random() - 0.5) * 2, 1.5 + random() * 2.5];
      return tube([[x, y, z], [x + east * length * 0.5, y + length * 0.5, z + south * length * 0.5], [x + east * length, y + length * 0.6, z + south * length]], [thick * 0.4, thick * 0.2, 0.03], 5);
    });
    return join(tube(points, [thick * 1.5, thick * 0.9, thick * 0.6, thick * 0.15], 7), ...twigs);
  });
  const mesh = new Mesh(join(...stems), clearView(wood(0x75685a), site.center));
  mesh.castShadow = true;
  return mesh;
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

/** A tall rock of white sinter behind the pool, and a large round one next to it */
function buildLandmarks(site: Site): Group {
  const group = new Group();
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, part: number, gap: number, height: number) => {
    const mesh = new Mesh(geometry, clearView(material, site.center));
    mesh.position.copy(site.at(part * Math.PI * 2, gap, site.surface + height));
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  add(join(crag(7, 17, 6, 71, 6, 5).translate(0, 6, 0), crag(4, 14, 4, 72, 5, 4).translate(2.6, 11, 1), crag(3, 12, 3, 73, 5, 4).translate(-2, 9, -0.5), crag(5, 7, 5, 74, 6, 4).translate(-4, 2.5, 2)), rock(0xcfc6ac), 0.1, 7, 0);
  add(boulder(12, 9, 11, 81, 0.16, 6), rock(0x94662f, { color: 0x6c661e, amount: 0.14 }), 0.225, 7, 2.6);
  return group;
}

/** Puffs that rise from the cone and fade */
function buildSteam(site: Site): { object: Group; update: (time: number) => void } {
  const canvas = new OffscreenCanvas(64, 64);
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 31);
  gradient.addColorStop(0, "rgba(255,255,255,0.9)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const map = new CanvasTexture(canvas);
  const object = new Group();
  object.position.set((11300 + GEYSER[0] * INCHES_PER_PIXEL) * METERS, site.floor + 2.9, (3794 + GEYSER[1] * INCHES_PER_PIXEL) * METERS);
  const puffs = Array.from({ length: 22 }, () => new Sprite(new SpriteMaterial({ map, color: 0xf2f0e8, transparent: true, depthWrite: false })));
  object.add(...puffs);
  const update = (time: number) => puffs.forEach((puff, index) => {
    const age = (time / 3200 + index / puffs.length) % 1;
    puff.position.set(Math.sin(index * 7.3) * age * 0.9 + age * age * 1.5, age * 13, Math.cos(index * 4.1) * age * 0.9);
    puff.scale.setScalar(1 + age * 4);
    puff.material.opacity = 0.75 * (1 - age) * Math.min(1, age * 12);
  });
  return { object, update };
}

export function buildTitanGorge(plan: TitanGorge, site: Site): Parts {
  const place = planSlope(plan, site);
  const steam = buildSteam(site);
  const object = new Group();
  object.add(buildSlope(place, site), buildDeadWood(place, site), buildTwisted(plan, site), buildGround(site), buildLandmarks(site), steam.object);
  return { object, update: steam.update };
}
