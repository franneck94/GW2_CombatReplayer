/*
 * The lair of Ura, after pictures of the game: shelves of yellow crust with glowing pools between them, pale flowstone on the walls, steam,
 * a dark peak in the north east, and an open east side where the ground drops into the clouds.
 */
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, RepeatWrapping, Shape,
  ShapeGeometry, SRGBColorSpace, Vector2, Vector3, type Matrix4,
} from "three";
import { boulder, crag, join } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildSteam, type Vent } from "./steam.ts";
import { clearView, placed, repeat, UP } from "./tools.ts";

export interface SulfurField {
  kind: "sulfur-field";
  /** The side without rock, in parts of a turn from the east over the south. It can start below 0. */
  open: [from: number, to: number];
}

/** A place on the arena picture of Elite Insights, in its pixels */
type Spot = [x: number, y: number];

/* The picture has 1746 × 1860 pixels, from x 2550 to 9010 and from y 13082 down to 6200 in the game. */
const INCHES_PER_PIXEL = 3.7;
const POOLS: Spot[][] = [
  [[601, 185], [660, 158], [712, 150], [722, 113], [780, 83], [860, 80], [912, 98], [925, 160], [950, 195], [935, 218], [855, 222], [790, 195], [740, 170], [700, 205], [640, 212], [605, 196]],
  [[521, 1697], [550, 1625], [610, 1607], [660, 1620], [700, 1665], [790, 1662], [855, 1668], [878, 1712], [955, 1730], [1015, 1690], [1040, 1690], [975, 1750], [900, 1757], [860, 1750], [830, 1785], [805, 1848], [750, 1858]],
];
/** Pools behind the walls: where, how far from the edge and how large */
const OUTER_POOLS: [part: number, gap: number, radius: number][] = [[0.3, 6, 7], [0.42, 5, 9], [0.55, 7, 6], [0.69, 6, 8], [0.8, 5, 6]];
const VENTS: [part: number, gap: number, size: number][] = [[0.45, 8, 1.2], [0.53, 10, 1], [0.66, 9, 1.4], [0.72, 7, 0.8], [0.83, 11, 1.1]];
/** Falls of pale stone on the walls: where, and how high */
const FLOWSTONE: [part: number, gap: number, height: number][] = [[0.36, 12, 22], [0.62, 13, 18], [0.735, 11, 27], [0.775, 13, 17]];
const PEAK = 0.885;

const rock = (color: number, cover?: { color: number; amount: number }, layers?: { color: number; size: number }) => addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast: 0.95, depth: 1.4, cover, layers });

const isOpen = (part: number, [from, to]: SulfurField["open"]) => [part - 1, part, part + 1].some((own) => own > from && own < to);

/** Whether a place in the game is at one of the pools on the arena picture, so that nothing tall belongs there */
export function isAtPool(x: number, y: number, margin = 120): boolean {
  return POOLS.some((pool) => {
    const [xs, ys] = [pool.map(([px]) => 2550 + px * INCHES_PER_PIXEL), pool.map(([, py]) => 13082 - py * INCHES_PER_PIXEL)];
    return x > Math.min(...xs) - margin && x < Math.max(...xs) + margin && y > Math.min(...ys) - margin && y < Math.max(...ys) + margin;
  });
}

/** Hot water and sulfur: bright veins in an orange glow */
function lavaPicture(): CanvasTexture<OffscreenCanvas> {
  const size = 256;
  const canvas = new OffscreenCanvas(size, size);
  const context = canvas.getContext("2d")!;
  const pixels = context.createImageData(size, size);
  const [veins, heat] = [createCloudNoise(91, 9, 5), createCloudNoise(92, 4, 4)];
  const [deep, hot, bright] = [new Color(0x7a2204), new Color(0xff7a0a), new Color(0xfff0a0)];
  for (let index = 0; index < size * size; index++) {
    const [x, y] = [(index % size) / size, Math.floor(index / size) / size];
    const line = Math.max(0, 1 - Math.abs(veins(x, y) - 0.5) * 10);
    const color = deep.clone().lerp(hot, Math.min(1, Math.max(0, (heat(x, y) - 0.35) * 3))).lerp(bright, line ** 2);
    const [r, g, b] = color.clone().convertLinearToSRGB().toArray();
    pixels.data.set([r * 255, g * 255, b * 255, 255], index * 4);
  }
  context.putImageData(pixels, 0, 0);
  const map = new CanvasTexture(canvas);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.colorSpace = SRGBColorSpace;
  map.repeat.set(1 / 7, 1 / 7);
  return map;
}

/** A flat area with its outline in the scene */
function area(corners: Vector3[]): BufferGeometry {
  return new ShapeGeometry(new Shape(corners.map(({ x, z }) => new Vector2(x, -z)))).rotateX(-Math.PI / 2);
}

/** A wide flat plate of crust with a lip around its top, 1 high and about 1 wide from the middle */
function shelf(seed: number): BufferGeometry {
  const random = createRandom(seed);
  const profile = [[1.2, 0], [1.02, 0.22], [1.1, 0.42], [0.9, 0.52], [1.0, 0.74], [1.07, 0.93], [0.98, 1.04], [0.84, 0.94], [0.4, 0.96], [0.001, 0.95]].map(([x, y]) => new Vector2(x, y));
  const geometry = new LatheGeometry(profile, 40);
  const { position } = geometry.attributes;
  const phases = [random() * 6, random() * 6, random() * 6];
  const colors = new Float32Array(position.count * 3);
  const [side, lip, top] = [new Color(0x6a4a10), new Color(0xd8a81c), new Color(0x8a6c14)];
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    const angle = Math.atan2(z, x);
    const wobble = 1 + Math.sin(angle * 3 + phases[0]) * 0.22 + Math.sin(angle * 7 + phases[1]) * 0.1 + Math.sin(angle * 17 + phases[2] + y * 9) * 0.045;
    position.setXYZ(index, x * wobble, y, z * wobble);
    const out = Math.hypot(x, z);
    const color = y > 0.9 ? (out > 0.8 ? lip : top) : side.clone().lerp(lip, Math.max(0, Math.sin(y * 16)) * 0.5);
    colors.set([color.r, color.g, color.b], index * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Drops of stone on top of each other */
function knob(seed: number): BufferGeometry {
  const random = createRandom(seed);
  return join(...Array.from({ length: 9 }, (_, index) => {
    const size = 0.8 - index * 0.058;
    return boulder(size, size * 1.15, size, seed * 11 + index, 0.24, 4, 0.05).translate((random() - 0.5) * (1.1 - index * 0.11), 0.12 + index * 0.19, (random() - 0.5) * (1.1 - index * 0.11));
  }));
}

/** Columns of drops next to each other, as if stone had run down. The highest is 1 high. */
function flowstone(seed: number): BufferGeometry {
  const random = createRandom(seed);
  return join(...Array.from({ length: 8 }, (_, column) => {
    const height = (0.45 + random() * 0.55) * (1 - Math.abs(column - 3.5) * 0.06);
    const [x, z] = [(column - 3.5) * 0.12 + random() * 0.06, (random() - 0.5) * 0.14];
    const drops = 4 + Math.round(height * 6);
    return join(...Array.from({ length: drops }, (_, drop) => {
      const up = drop / (drops - 1);
      const wide = (0.25 - up * 0.13) * (0.7 + random() * 0.6);
      return boulder(wide, (height / drops) * 2.1, wide, seed * 7 + column * 13 + drop, 0.26, 3, 0.05).translate(x + (random() - 0.5) * 0.05, up * height, z + (random() - 0.5) * 0.05);
    }));
  }));
}

/** Ground under the walls, as there is none but clouds behind the edge */
function buildApron({ open: [from, to] }: SulfurField, site: Site): Mesh {
  const columns = 220;
  const [start, end] = [to - 0.015, from + 1.015];
  const positions: number[] = [];
  for (let column = 0; column <= columns; column++) {
    const angle = (start + ((end - start) * column) / columns) * Math.PI * 2;
    const fade = Math.min(1, Math.min(column, columns - column) / (columns * 0.09));
    for (const gap of [-4, 1 + 33 * fade]) positions.push(...site.at(angle, gap, site.floor - 0.35).toArray());
  }
  const indices: number[] = [];
  for (let column = 0; column < columns; column++) {
    const own = column * 2;
    indices.push(own, own + 1, own + 2, own + 2, own + 1, own + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = addRelief(new MeshStandardMaterial({ color: 0x6e5212, roughness: 1, side: DoubleSide }), { contrast: 0.9, cover: { color: 0x9a7a16, amount: 0.4 } });
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

/** The rock below the open side, and the knobs that stand along its edge */
function buildDrop({ open: [from, to] }: SulfurField, site: Site): Group {
  const random = createRandom(515);
  const faces = [0, 1, 2].map(() => [] as Matrix4[]);
  const knobs = [0, 1, 2].map(() => [] as Matrix4[]);
  const deep = site.floor - site.surface + 6;
  for (let part = from - 0.02; part < to + 0.02; part += 0.006) {
    const angle = part * Math.PI * 2;
    const [height, width] = [deep * (0.6 + random() * 0.5), 5 + random() * 4];
    /* the rock hangs just below the edge */
    const spot = site.at(angle, -width * 0.3 + random() * 1.5, site.floor - 0.6 - height * 0.5);
    faces[Math.floor(random() * 3)].push(placed(spot, new Quaternion().setFromAxisAngle(UP, random() * 6), 1).scale(new Vector3(width, height, width)));
  }
  for (let part = from; part < to; part += 0.022 + random() * 0.018) {
    const size = 1.1 + random() ** 3 * 4;
    knobs[Math.floor(random() * 3)].push(placed(site.at(part * Math.PI * 2, 0.6 + random() * 1.5, site.floor - 0.5), new Quaternion().setFromAxisAngle(UP, random() * 6), size));
  }
  const group = new Group();
  const wall = clearView(rock(0x7a6420, { color: 0x9a7c18, amount: 0.25 }, { color: 0x3a2c0c, size: 2.4 }), site.center);
  const gold = clearView(rock(0xc08e1c, undefined, { color: 0x6c4e10, size: 0.7 }), site.center);
  faces.forEach((places, variant) => group.add(repeat(crag(1, 1, 1, 820 + variant, 9, 5), wall, places)));
  knobs.forEach((places, variant) => group.add(repeat(knob(830 + variant), gold, places, true)));
  return group;
}

/** Pools on and behind the field, and the steps of crust around them and along the walls */
function buildCrust(plan: SulfurField, site: Site, lava: MeshBasicMaterial): Group {
  const random = createRandom(626);
  const group = new Group();
  const on = ([x, y]: Spot) => new Vector3((2550 + x * INCHES_PER_PIXEL) * METERS, site.floor, -(13082 - y * INCHES_PER_PIXEL) * METERS);
  for (const pool of POOLS) group.add(new Mesh(area(pool.map(on)).translate(0, site.floor + 0.06, 0), lava));
  for (const [part, gap, radius] of OUTER_POOLS) {
    const middle = site.at(part * Math.PI * 2, gap, site.floor + 0.1);
    group.add(new Mesh(area(Array.from({ length: 18 }, (_, index) => {
      const [angle, reach] = [(index / 18) * Math.PI * 2, radius * (0.6 + random() * 0.55)];
      return new Vector3(middle.x + Math.cos(angle) * reach, 0, middle.z + Math.sin(angle) * reach);
    })).translate(0, middle.y, 0), lava));
  }

  const plates = [0, 1, 2].map(() => [] as Matrix4[]);
  const add = (spot: Vector3, wide: number, high: number) => {
    const size = new Vector3(wide * (0.7 + random() * 0.7), high, wide * (0.7 + random() * 0.7));
    plates[Math.floor(random() * 3)].push(placed(spot, new Quaternion().setFromAxisAngle(UP, random() * 6)).scale(size));
  };
  const pooled = OUTER_POOLS.map(([part, gap, radius]) => ({ middle: site.at(part * Math.PI * 2, gap, 0), radius }));
  /* steps that get higher away from the field */
  for (let index = 0; index < 150; index++) {
    const part = (index + random()) / 150;
    if (isOpen(part, plan.open)) continue;
    const step = index % 3;
    const wide = 2 + random() * 3.5;
    const spot = site.at(part * Math.PI * 2, 2.5 + step * 3.2 + wide * 0.4 + (random() - 0.5) * 3, site.floor - 1);
    if (isAtPool(spot.x / METERS, -spot.z / METERS, 200)) continue;
    if (pooled.some(({ middle, radius }) => Math.hypot(spot.x - middle.x, spot.z - middle.z) < radius + wide * 0.5)) continue;
    add(spot, wide, 1.2 + step * 1.3 + random() * 1.6);
  }
  /* low rims around the pools */
  for (const pool of POOLS) {
    pool.forEach((spot, index) => {
      const next = pool[(index + 1) % pool.length];
      for (const part of [0, 0.5]) {
        const own = on([spot[0] + (next[0] - spot[0]) * part, spot[1] + (next[1] - spot[1]) * part]).setY(site.floor - 0.15);
        add(own, 0.5 + random() * 0.6, 0.3 + random() * 0.3);
      }
    });
  }
  const crust = clearView(addRelief(new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), { contrast: 0.9, depth: 1.3 }), site.center);
  plates.forEach((places, variant) => group.add(repeat(shelf(900 + variant), crust, places, true)));
  return group;
}

/** Flowstone on the walls, and the peak with golden pillars at its foot */
function buildHeights(site: Site): Group {
  const group = new Group();
  const streaked = (color: number) => clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.9 }), { contrast: 0.95, depth: 1.4, grain: [1, 0.3, 1] }), site.center);
  const [pale, golden] = [streaked(0xb89c3c), streaked(0xc8901a)];
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, at: Vector3, turn: number) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(at);
    mesh.rotation.y = turn;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  FLOWSTONE.forEach(([part, gap, height], index) => {
    const angle = part * Math.PI * 2;
    add(flowstone(940 + index).scale(height * 0.6, height * 1.35, height * 0.6), pale, site.at(angle, gap + 2, site.floor - 1), Math.PI / 2 - angle);
  });
  const angle = PEAK * Math.PI * 2;
  const foot = site.at(angle, 34, site.floor - 14);
  const dark = rock(0x56502e, { color: 0x7a6a1c, amount: 0.2 }, { color: 0x34301c, size: 5 });
  add(join(crag(30, 66, 26, 951, 9, 6).translate(0, 24, 0), crag(17, 52, 17, 952, 8, 5).translate(9, 42, 4), crag(14, 34, 14, 953, 8, 5).translate(-15, 18, 2), crag(40, 22, 30, 954, 10, 5)), clearView(dark, site.center), foot, 0.6);
  add(flowstone(961).scale(17, 27, 17), golden, site.at(angle - 0.012, 17, site.floor - 1), Math.PI / 2 - angle);
  add(flowstone(962).scale(11, 18, 11), golden, site.at(angle + 0.045, 19, site.floor - 1), Math.PI / 2 - angle);
  return group;
}

export function buildSulfurField(plan: SulfurField, site: Site): Parts {
  const map = lavaPicture();
  /* more yellow than the picture, as the tone mapping turns orange into red */
  const lava = new MeshBasicMaterial({ map, color: new Color(1.4, 1.15, 0.35), side: DoubleSide });
  const vents: Vent[] = VENTS.map(([part, gap, size]) => ({ at: site.at(part * Math.PI * 2, gap, site.floor + 1.5), size, color: 0xf4ecd0 }));
  /* yellow vapor over the pools of the field */
  for (const pool of POOLS) {
    const [x, y] = [0, 1].map((axis) => pool.reduce((sum, spot) => sum + spot[axis], 0) / pool.length);
    vents.push({ at: new Vector3((2550 + x * INCHES_PER_PIXEL) * METERS, site.floor + 0.6, -(13082 - y * INCHES_PER_PIXEL) * METERS), size: 0.7, color: 0xffd870 });
  }
  const steam = buildSteam(vents);
  const object = new Group();
  object.add(buildApron(plan, site), buildDrop(plan, site), buildCrust(plan, site, lava), buildHeights(site), steam.object);
  return {
    object,
    update: (time) => {
      map.offset.set((time / 90_000) % 1, (time / 140_000) % 1);
      steam.update(time);
    },
  };
}
