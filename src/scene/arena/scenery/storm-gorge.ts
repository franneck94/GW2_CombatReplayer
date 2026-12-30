/*
 * What stands and floats around Decima: thin bare trees and black dead ones at the edge of the field, spindles of rock with golden crystals
 * that hang in the air in the west and north, spires on the wall in the east, and a forest down the valleys. The places are measured in the map of the game.
 */
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Matrix4 } from "three";
import { boulder, crag, join, soften, tube } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { landAt, type Land } from "../land.ts";
import { conifer, deadTree } from "../plants.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, placed, repeat, UP } from "./tools.ts";

export interface StormGorge {
  kind: "storm-gorge";
  land: Land;
}

type Random = () => number;

/* All places are inches from the middle of the land to the east and the south, and heights are above the floor. */
type Standing = [east: number, south: number, height: number];
const BARE_TREES: Standing[] = [[-1895, 1137, 1122], [-1701, 3338, 1320], [2554, 356, 1320], [1738, 1543, 1122], [1205, 1899, 1452], [313, -3095, 438], [-2129, 737, 438], [488, 2315, 460]];
const BROWN_FIRS: Standing[] = [[-2093, -1913, 1550], [672, -3139, 1367]];
const DEAD_TREES: Standing[] = [[1463, -2664, 1418], [443, -2921, 606], [30, 2350, 1044], [-1532, 2806, 1151], [-2399, -198, 824]];
type End = [east: number, south: number, up: number];
/** Long pieces of rock that float or lean on the land: both ends, and how wide they are */
const SPINDLES: [from: End, to: End, width: number][] = [
  [[-1871, 1753, 1195], [-2400, 2491, 1797], 167], [[-1848, -178, -1999], [-3395, 885, 2340], 725], [[888, 1756, 1504], [1003, 1924, 1963], 90], [[2512, 646, 1204], [3551, 1073, 3241], 357],
  [[2154, 65, 1710], [2365, 50, 2166], 90], [[-1378, -2798, 607], [-3179, -4613, 4353], 696], [[-824, -3475, 973], [-1505, -5789, 3529], 539], [[-114, -2896, -1056], [-944, -5021, 1441], 519],
  [[-2690, -2373, 1684], [-3885, -3010, 4000], 412], [[-2788, -617, 1830], [-4660, -885, 4317], 479], [[-2593, -1427, 2222], [-2951, -1532, 3154], 154], [[-2568, -244, 1175], [-2608, 280, 2030], 154],
  [[2716, 849, -283], [2813, 1747, 2757], 883], [[2533, -1359, -1064], [3070, -1118, 1471], 725], [[-2463, -1905, 1052], [-3657, -2506, 2607], 571],
];
const CRYSTALS: [east: number, south: number, up: number, size: number][] = [
  [-2068, -3378, 2368, 600], [-3114, -720, 2700, 349], [-1046, -4373, 2300, 316], [3121, 882, 2500, 316], [-944, -3744, 1480, 316], [-2801, -1504, 2960, 196], [-910, -3879, 1850, 316],
  [-1639, -3137, 1670, 541], [-1739, -3284, 1800, 353], [-1687, -2900, 1160, 257], [-2368, -3593, 2650, 353], [-2251, -420, 2010, 375], [-1776, 550, 1100, 189], [-826, -2504, 2100, 318],
  [-1939, -1813, 3020, 352], [1668, 1530, 1430, 206], [3476, 46, 1250, 181], [3300, 123, 1250, 181], [3329, -401, 1036, 246],
];
const [FOREST, PEBBLES] = [420, 1100];
/** Mountains across the valley: where in parts of a turn from the east over the south, how far from the edge, how wide and high */
const MOUNTAINS: [part: number, gap: number, wide: number, high: number][] = [[0.67, 170, 110, 45], [0.73, 210, 150, 75], [0.79, 190, 100, 35], [0.27, 190, 130, 50]];

const rock = (color: number, cover?: { color: number; amount: number }) => addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast: 0.95, depth: 1.4, cover });
const landSpot = (land: Land, site: Site, east: number, south: number, lift = 0) => new Vector3((land.middle.x + east) * METERS, site.floor + landAt(land, east, south) * METERS + lift, (south - land.middle.y) * METERS);
const anyTurn = (random: Random) => new Quaternion().setFromAxisAngle(UP, random() * 6);

/** A tall thin tree with short bare branches, 1 high */
function bareTree(random: Random): BufferGeometry {
  const lean = (random() - 0.5) * 0.09;
  const at = (up: number) => new Vector3(lean * up * up, up, lean * 0.4 * up);
  const branches = Array.from({ length: 34 }, (_, index) => {
    const up = 0.22 + (index / 34) * 0.76;
    const [turn, length] = [index * 2.4 + random(), (1.05 - up) * (0.13 + random() * 0.09) + 0.015];
    const from = at(up);
    const [x, z] = [Math.cos(turn) * length, Math.sin(turn) * length];
    return tube([from.toArray(), [from.x + x * 0.6, from.y - length * 0.1, from.z + z * 0.6], [from.x + x, from.y - length * 0.32 + 0.01, from.z + z]], [0.0045, 0.0028, 0.0008], 3);
  });
  return join(tube([[0, -0.03, 0], at(0.35).toArray(), at(0.7).toArray(), at(1).toArray()], [0.022, 0.015, 0.009, 0.001], 6), ...branches);
}

function buildTrees(land: Land, site: Site): Group {
  const random = createRandom(2024);
  const wood = (color: number) => clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast: 1, grain: [1, 0.2, 1] }), site.view);
  const group = new Group();
  /* the heights of the shapes are measured, as the plants of the app have their own sizes */
  const stand = (places: Standing[], own: number) => places.map(([east, south, height]) => placed(landSpot(land, site, east, south, -0.3), anyTurn(random), (height * METERS) / own));
  const heightOf = (shape: BufferGeometry) => {
    shape.computeBoundingBox();
    return shape.boundingBox!.max.y;
  };
  [0, 1].forEach((variant) => group.add(repeat(bareTree(createRandom(40 + variant)), wood(0x4c4236), stand(BARE_TREES.filter((_, index) => index % 2 === variant), 1), true)));
  const black = deadTree(createRandom(11));
  group.add(repeat(black, wood(0x17130f), stand(DEAD_TREES, heightOf(black)), true));
  const [trunk, needles] = conifer(createRandom(9));
  const green = (color: number) => clearView(new MeshStandardMaterial({ color, roughness: 0.9, vertexColors: true }), site.view);
  /* two in each other, as a single one looks thin at this size */
  const firs = stand([...BROWN_FIRS, ...BROWN_FIRS.map(([east, south, height]): Standing => [east, south, height * 0.93])], heightOf(needles)).map((matrix) => matrix.scale(new Vector3(0.62, 1, 0.62)));
  group.add(repeat(trunk, wood(0x3a3026), firs, true), repeat(needles, green(0x5a3c24), firs, true));

  /* forests on the gentle slopes further away, but not on the orange mountain */
  const forest: Matrix4[] = [];
  for (let tries = 0; tries < FOREST * 14 && forest.length < FOREST; tries++) {
    const [east, south] = [(random() - 0.5) * 12600, (random() - 0.5) * 12600];
    const height = landAt(land, east, south);
    if (Math.hypot(east, south) < 3900 || east > 2100 || height > 2600 || Math.abs(landAt(land, east + 90, south) - height) + Math.abs(landAt(land, east, south + 90) - height) > 95) continue;
    forest.push(placed(landSpot(land, site, east, south, -0.4), anyTurn(random), 0.55 + random() * 0.65));
  }
  group.add(repeat(trunk, wood(0x2c261e), forest), repeat(needles, green(0x2c381e), forest));
  return group;
}

/** A jagged mountain, 1 wide and high, that stands on the ground */
function peak(seed: number): BufferGeometry {
  const geometry = crag(1, 1, 1, seed, 14, 5);
  const { position } = geometry.attributes;
  for (let index = 0; index < position.count; index++) {
    const up = Math.min(1, Math.max(0, position.getY(index) + 0.5));
    const narrow = 1.3 * (1 - up) ** 1.3 + 0.04;
    position.setXYZ(index, position.getX(index) * narrow, up, position.getZ(index) * narrow);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Pointed at both ends, 1 wide and high. It starts at 0. */
const spindle = (seed: number): BufferGeometry => {
  const random = createRandom(seed);
  const bend = () => (random() - 0.5) * 0.25;
  return soften(join(tube([[0, 0, 0], [bend(), 0.16, bend()], [bend(), 0.38, bend()], [bend(), 0.6, bend()], [bend(), 0.82, bend()], [bend(), 1, bend()]], [0.02, 0.26, 0.5, 0.44, 0.26, 0.02], 9)), 0.5);
};

function buildRocks(land: Land, site: Site): Group {
  const group = new Group();
  const stone = clearView(addRelief(new MeshStandardMaterial({ color: 0x957048, roughness: 0.95 }), { contrast: 1.1, depth: 1.6, grain: [1, 0.45, 1] }), site.view);
  const place = ([east, south, up]: End) => new Vector3((land.middle.x + east) * METERS, site.floor + up * METERS, (south - land.middle.y) * METERS);
  SPINDLES.forEach(([from, to, width], index) => {
    const along = place(to).sub(place(from));
    const mesh = new Mesh(spindle(400 + index), stone);
    mesh.position.copy(place(from));
    mesh.quaternion.setFromUnitVectors(UP, along.clone().normalize());
    mesh.scale.set(width * METERS, along.length(), width * METERS);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  });

  const distant = rock(0x4e5a48, { color: 0x36462a, amount: 0.35 });
  MOUNTAINS.forEach(([part, gap, wide, high], index) => {
    const mesh = new Mesh(join(peak(330 + index).scale(wide, high, wide * 0.7), peak(340 + index).scale(wide * 0.6, high * 0.7, wide * 0.5).translate(wide * 0.4, 0, 0)), distant);
    mesh.position.copy(site.at(part * Math.PI * 2, gap, site.floor - 12));
    group.add(mesh);
  });
  return group;
}

/** Blocks of gold that hang together, about 1 meter per unit */
function goldPieces(seed: number, count: number, spread: [number, number, number]): BufferGeometry {
  const random = createRandom(seed);
  return join(...Array.from({ length: count }, () => {
    const [long, thick] = [1 + random() * 3.4, 0.35 + random() * 0.9];
    return new BoxGeometry(thick, long, thick * (0.6 + random() * 0.8))
      .rotateZ((random() - 0.5) * 1.1)
      .rotateY(random() * 6)
      .translate((random() - 0.5) * spread[0], (random() - 0.5) * spread[1], (random() - 0.5) * spread[2]);
  }));
}

/** The crystals with their sparks */
function buildGold(land: Land, site: Site): Parts {
  const gold = clearView(new MeshStandardMaterial({ color: 0xeacb62, emissive: 0x6c4c08, roughness: 0.3, metalness: 0.55, flatShading: true }), site.view);
  const spark = clearView(new MeshBasicMaterial({ color: 0xb37cff, transparent: true, opacity: 0.9 }), site.view);
  const object = new Group();
  const clusters = CRYSTALS.map(([east, south, up, size], index) => {
    const random = createRandom(500 + index);
    const cluster = new Group();
    cluster.position.copy(landSpot(land, site, east, south)).setY(site.floor + up * METERS);
    cluster.scale.setScalar((size * METERS) / 6);
    cluster.add(new Mesh(goldPieces(600 + index, 18, [3.6, 4.2, 3.6]), gold));
    const sparks = new Mesh(join(...Array.from({ length: 4 }, () => {
      const points = Array.from({ length: 7 }, (_, step): [number, number, number] => {
        const around = random() * 6.3 + step * 0.7;
        return [Math.cos(around) * (2.4 + random()), (random() - 0.5) * 3.4, Math.sin(around) * (2.4 + random())];
      });
      return tube(points, points.map(() => 0.075), 3);
    })), spark);
    cluster.add(sparks);
    object.add(cluster);
    return { cluster, sparks };
  });
  const update = (time: number) => clusters.forEach(({ sparks }, index) => {
    sparks.visible = index % 2 === 0 && Math.sin(time / 90 + index * 5) > -0.3;
    sparks.rotation.y = Math.floor(time / 130) * 1.7;
  });
  update(0);
  return { object, update };
}

/** Small stones all over the floor */
function buildPebbles(site: Site): Mesh {
  const random = createRandom(31);
  const places = Array.from({ length: PEBBLES }, () => {
    const spot = site.at(random() * Math.PI * 2, 0, site.floor).lerp(site.center, 1 - Math.sqrt(random()));
    const size = 0.05 + random() ** 3 * 0.32;
    return placed(spot, new Quaternion().setFromAxisAngle(UP, random() * 6), size, size * 0.55);
  });
  return repeat(soften(boulder(1, 1, 1, 19, 0.35, 1)), rock(0x8c7c58), places);
}

export function buildStormGorge({ land }: StormGorge, site: Site): Parts {
  const gold = buildGold(land, site);
  const object = new Group();
  object.add(buildTrees(land, site), buildRocks(land, site), buildPebbles(site), gold.object);
  return { object, update: gold.update };
}
