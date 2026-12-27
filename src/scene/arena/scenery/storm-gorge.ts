/*
 * The gorge of Decima, after pictures of the game: thin bare trees along the walls, a cave in the orange rock of the east, a free rock where
 * the valley opens in the north, a path with a steaming vent in the south, and golden pieces of the titan that float over all of it.
 */
import { BoxGeometry, CircleGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Matrix4 } from "three";
import { boulder, cone, crag, join, soften, tube } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { conifer, deadTree } from "../plants.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildSteam } from "./steam.ts";
import { clearView, facingCenter, placed, repeat, UP } from "./tools.ts";

export interface StormGorge {
  kind: "storm-gorge";
}

type Random = () => number;

/* In parts of a turn from the east over the south */
const CAVE = 0.975;
const NORTH_ROCK = 0.765;
const VENT = 0.232;
/** Where nothing stands, as the way goes on there */
const WAYS: [from: number, to: number][] = [[0.71, 0.81], [0.245, 0.29], [0.95, 0.995]];

/** Golden pieces: where, how far from the edge, how high and how large */
const CLUSTERS: [part: number, gap: number, height: number, size: number][] = [
  [0.02, 3, 17, 1], [0.13, 6, 25, 0.8], [0.38, 1, 13, 1.1], [0.47, 7, 22, 1.4], [0.57, 2, 16, 0.9], [0.66, 8, 27, 1.2], [0.86, 5, 21, 1], [0.93, 9, 30, 0.7],
];
/** Huge arms of gold that rise behind the west wall: where their foot is and how high they are */
const ARMS: [part: number, height: number][] = [[0.49, 58], [0.565, 70], [0.625, 52]];
const PEBBLES = 1100;
/** Mountains across the valley: where, how far from the edge, how wide and high */
const MOUNTAINS: [part: number, gap: number, wide: number, high: number][] = [[0.67, 150, 110, 45], [0.73, 210, 150, 75], [0.79, 170, 100, 35], [0.85, 220, 160, 65], [0.27, 160, 130, 50]];
/** Heaps of rock at the foot of the walls */
const HEAPS: { from: number; to: number; color: number; moss?: number }[] = [
  { from: -0.2, to: 0.21, color: 0x9a622a },
  { from: 0.32, to: 0.67, color: 0x57523a, moss: 0x46561a },
];

const rock = (color: number, cover?: { color: number; amount: number }) => addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast: 0.95, depth: 1.4, cover });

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

function buildTrees(site: Site): Group {
  const random = createRandom(2024);
  const wood = (color: number) => clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast: 1, grain: [1, 0.2, 1] }), site.center);
  const bare = [0, 1, 2].map(() => [] as Matrix4[]);
  const green: Matrix4[] = [];
  const dead: Matrix4[] = [];
  for (let index = 0; index < 90; index++) {
    const part = (index + random() * 0.9) / 90;
    if (WAYS.some(([from, to]) => part > from && part < to)) continue;
    const spot = site.at(part * Math.PI * 2, 0.6 + random() * 7, 0);
    spot.y = site.groundAt(spot.x, spot.z) - 0.2;
    const turn = new Quaternion().setFromAxisAngle(UP, random() * 6);
    const choice = random();
    if (choice < 0.56) bare[index % 3].push(placed(spot, turn, 7 + random() * 8));
    else if (choice < 0.82) green.push(placed(spot, turn, 0.42 + random() * 0.22, 0.85 + random() * 0.5));
    else dead.push(placed(spot, turn, 0.8 + random() * 0.6));
  }
  const group = new Group();
  bare.forEach((places, variant) => group.add(repeat(bareTree(createRandom(40 + variant)), wood(0x54493a), places, true)));
  const [trunk, needles] = conifer(createRandom(9));
  const leaves = clearView(new MeshStandardMaterial({ color: 0x39441f, roughness: 0.9, vertexColors: true }), site.center);
  group.add(repeat(trunk, wood(0x3a3026), green, true), repeat(needles, leaves, green, true));
  group.add(repeat(deadTree(createRandom(11)), wood(0x17130f), dead, true));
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

function buildHeaps(site: Site): Group {
  const random = createRandom(808);
  const group = new Group();
  HEAPS.forEach(({ from, to, color, moss }, side) => {
    const material = clearView(rock(color, moss === undefined ? undefined : { color: moss, amount: 0.45 }), site.center);
    const places = [0, 1, 2].map(() => [] as Matrix4[]);
    for (let index = 0; index < 110; index++) {
      const part = from + ((index + random()) / 110) * (to - from);
      const turned = ((part % 1) + 1) % 1;
      if (Math.abs(turned - CAVE) < 0.028 || WAYS.some(([start, end]) => turned > start && turned < end)) continue;
      const size = 0.8 + random() ** 2 * 3.4;
      const gap = 4.5 + random() * 4;
      const spot = site.at(turned * Math.PI * 2, gap, site.surface + size * 0.15);
      places[index % 3].push(placed(spot, new Quaternion().setFromAxisAngle(UP, random() * 6), size, size * (0.7 + random() * 0.6)));
    }
    places.forEach((own, variant) => group.add(repeat(crag(1, 1, 1, 360 + side * 10 + variant, 8, 3), material, own, true)));
  });
  return group;
}

/** Pine forest down the valley */
function buildForest(site: Site): Group {
  const random = createRandom(4711);
  const places: Matrix4[] = [];
  for (const [from, to] of [[0.66, 0.86], [0.22, 0.32]]) {
    for (let index = 0; index < 260; index++) {
      const part = from + random() * (to - from);
      const gap = 24 + random() ** 1.5 * 100;
      places.push(placed(site.at(part * Math.PI * 2, gap, site.surface - 0.3), new Quaternion().setFromAxisAngle(UP, random() * 6), 0.5 + random() * 0.6));
    }
  }
  const group = new Group();
  const [trunk, needles] = conifer(createRandom(12));
  group.add(repeat(trunk, new MeshStandardMaterial({ color: 0x2c261e, roughness: 1 }), places));
  group.add(repeat(needles, new MeshStandardMaterial({ color: 0x2c381e, roughness: 1, vertexColors: true }), places));
  return group;
}

/** An entrance in the east wall, and the rock that stands alone where the valley opens */
function buildRocks(site: Site): Group {
  const group = new Group();
  const orange = clearView(rock(0xa86c2e), site.center);
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial | MeshBasicMaterial, at: Vector3, turn = new Quaternion()) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(at);
    mesh.quaternion.copy(turn);
    mesh.castShadow = material instanceof MeshStandardMaterial;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  const angle = CAVE * Math.PI * 2;
  /* its +z axis looks to the arena */
  const turn = facingCenter(angle);
  const mouth = site.at(angle, 4, site.surface);
  const frame = join(
    crag(5.5, 12, 6, 301, 9, 5).translate(-5.2, 4, -0.5),
    crag(5.5, 11, 6, 302, 9, 5).translate(5.2, 3.6, -0.5),
    crag(13, 5, 6, 303, 9, 5).translate(0, 8.6, -0.8),
    crag(6, 6, 5, 304, 8, 4).translate(1.5, 12.2, -2),
  );
  add(frame.scale(1.3, 1.25, 1.2), orange, mouth, turn);
  const dark = new MeshBasicMaterial({ color: 0x0c0806 });
  add(new CircleGeometry(4.8, 20, 0, Math.PI).scale(1, 1.3, 1).translate(0, 2, -1.6), dark, mouth, turn);
  add(new BoxGeometry(9.6, 2.2, 0.1).translate(0, 1, -1.6), dark, mouth, turn);

  const distant = rock(0x4e5a48, { color: 0x36462a, amount: 0.35 });
  MOUNTAINS.forEach(([part, gap, wide, high], index) => add(join(peak(330 + index).scale(wide, high, wide * 0.7), peak(340 + index).scale(wide * 0.6, high * 0.7, wide * 0.5).translate(wide * 0.4, 0, 0)), distant, site.at(part * Math.PI * 2, gap, site.surface - 1), facingCenter(part * Math.PI * 2)));

  const stone = clearView(rock(0x8c6a3c, { color: 0x55601e, amount: 0.3 }), site.center);
  add(join(crag(11, 17, 9, 311, 8, 5).translate(0, 6, 0), crag(7, 9, 7, 312, 9, 4).translate(5, 2, 1.5), crag(5, 7, 5, 313, 8, 4).translate(-5.5, 1.5, 0)), stone, site.at(NORTH_ROCK * Math.PI * 2, 16, site.surface));
  /* the cone that steam comes out of */
  add(join(cone(1.6, 2.2, 9).translate(0, 1, 0), crag(3.4, 1.2, 3, 314, 9, 4).translate(0, 0.2, 0)), rock(0x9a9078), site.at(VENT * Math.PI * 2, 2.5, site.surface));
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

/** The floating clusters with their sparks, and the arms behind the wall */
function buildGold(site: Site): Parts {
  const gold = clearView(new MeshStandardMaterial({ color: 0xeacb62, emissive: 0x6c4c08, roughness: 0.3, metalness: 0.55, flatShading: true }), site.center);
  const spark = clearView(new MeshBasicMaterial({ color: 0xb37cff, transparent: true, opacity: 0.9 }), site.center);
  const object = new Group();
  const clusters = CLUSTERS.map(([part, gap, height, size], index) => {
    const random = createRandom(500 + index);
    const cluster = new Group();
    cluster.position.copy(site.at(part * Math.PI * 2, gap, site.floor + height));
    cluster.scale.setScalar(size);
    cluster.add(new Mesh(goldPieces(600 + index, 16, [3.6, 2.6, 3.6]), gold));
    const sparks = new Mesh(join(...Array.from({ length: 5 }, () => {
      const points = Array.from({ length: 7 }, (_, step): [number, number, number] => {
        const around = random() * 6.3 + step * 0.7;
        return [Math.cos(around) * (2.4 + random()), (random() - 0.5) * 3.4, Math.sin(around) * (2.4 + random())];
      });
      return tube(points, points.map(() => 0.075), 3);
    })), spark);
    cluster.add(sparks);
    object.add(cluster);
    return { cluster, sparks, height: cluster.position.y };
  });
  ARMS.forEach(([part, height], arm) => {
    const angle = part * Math.PI * 2;
    const steps = 18;
    for (let step = 0; step < steps; step++) {
      const up = step / (steps - 1);
      /* it leans over the wall and bends towards the arena */
      const spot = site.at(angle, 22 - up ** 2 * 17, site.floor + up * height);
      const piece = new Mesh(goldPieces(700 + arm * 20 + step, 12, [2.6 * (1.2 - up * 0.6), height / steps, 2.6 * (1.2 - up * 0.6)]), gold);
      piece.position.copy(spot);
      piece.scale.setScalar(2.6 - up * 1.2);
      object.add(piece);
    }
  });
  const update = (time: number) => clusters.forEach(({ cluster, sparks, height }, index) => {
    cluster.position.y = height + Math.sin(time / 1400 + index * 2.1) * 0.7;
    cluster.rotation.y = time / 5200 + index;
    sparks.visible = Math.sin(time / 90 + index * 5) > -0.3;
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

export function buildStormGorge(_plan: StormGorge, site: Site): Parts {
  const gold = buildGold(site);
  const vent = site.at(VENT * Math.PI * 2, 2.5, site.surface + 2.1);
  const steam = buildSteam([{ at: vent, size: 0.9 }]);
  const object = new Group();
  object.add(buildTrees(site), buildHeaps(site), buildForest(site), buildRocks(site), buildPebbles(site), gold.object, steam.object);
  return {
    object,
    update: (time) => {
      gold.update(time);
      steam.update(time);
    },
  };
}
