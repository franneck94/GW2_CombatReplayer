/*
 * What stands around Cardinal Adina: columns of basalt, sand that falls from the cliffs, slabs of dark rock, palms, a pavilion and a golden dome
 * of the palace, and the dark crystal that breaks through everything. The places are measured in the map of the game.
 */
import { Color, DoubleSide, Group, type InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type Texture } from "three";
import { boulder, crag, join, rod, soften } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { landAt, type Land } from "../land.ts";
import { bush, deadTree, palm } from "../plants.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { tower } from "./palace-parts.ts";
import { clearView, placed, repeat, UP } from "./tools.ts";
import { buildVoidCrystals, type Splinter } from "./void-crystals.ts";

export interface BasaltBasin {
  kind: "basalt-basin";
  land: Land;
}

/* All places are inches from the middle of the land to the east and the south, and heights are above the floor. */
type Spot = [east: number, south: number];
/** How far one column is from the next */
const COLUMN = 118;
/** Cliffs of columns, with the height that was measured */
const CLIFFS: [...Spot, reach: number][] = [[-1821, 2700, 1350], [1008, -2150, 700], [3750, -1500, 1500], [-4000, 2700, 900], [-4304, -900, 900], [900, 4000, 900], [-2300, -3200, 700], [3900, 1700, 700]];
/** Lower groups, with the height of their middle */
const GROUPS: [...Spot, reach: number, top: number][] = [[1576, -1544, 620, 330], [-1634, -1950, 520, 120], [-2117, 1759, 560, 140], [-2500, 1289, 420, 330], [-2560, -339, 640, 290], [2250, -1900, 420, 160], [-1300, 2250, 520, 420], [3060, 700, 360, 240], [2900, -500, 380, 60]];
/** Sand that falls over the cliffs, from this height, and how wide */
const FALLS: [...Spot, top: number, width: number][] = [[3300, -288, 4100, 170], [3155, 1569, 3300, 190], [917, -2850, 2300, 120]];
/** Slabs that hang over the edge of the ledges: how long, and where their long side leads to */
const SLABS: [...Spot, up: number, long: number, turn: number][] = [[-450, -2535, 170, 1500, 0.2], [-1500, -2420, 130, 1300, 0.1], [-2402, 1256, 330, 1300, 0.9], [-2640, -137, 300, 1500, 1.55], [-2560, -1080, 210, 1000, 1.2]];
const PALMS: [...Spot, height: number][] = [[-379, -3651, 1100], [-720, -3989, 1300], [-1250, -3150, 900], [-3300, -300, 1500], [-3650, 900, 900], [-3500, 1700, 800], [2350, -2750, 800], [1650, 3150, 700], [3500, -2500, 900]];
const DEAD_TREES: [...Spot, height: number][] = [[1130, 1440, 330], [-2820, -100, 420], [2700, -1650, 380]];
const BUSHES: Spot[] = [[3370, 399], [2248, -3000], [-74, 3300], [2500, 1700], [1900, 2350], [2850, -1100], [-900, -2900], [-3100, 400], [700, 3000], [1300, 2750], [-3300, 1300], [-3500, -300], [2650, 1950]];
/** The open pavilion on its rock, and the dome of the palace */
const PAVILION = { at: [-3420, -640] as Spot, foot: 760 };
const DOME = { at: [-390, -4450] as Spot, foot: 3300 };
const CRYSTALS: Splinter[] = [
  [[-2400, 5200, 600], [-1000, 4300, 6400], 1500], [[-900, 5600, 1500], [900, 5200, 6900], 1300], [[-3300, 4300, 2300], [-3900, 3600, 5600], 700], [[1500, 5200, 2600], [2900, 4300, 5900], 800],
  [[5400, -2900, 200], [4300, -3500, 5300], 1100], [[-3500, 5000, 3000], [-5400, 5000, 6100], 800],
];

/** Columns with six sides, of which each has its own height */
function buildColumns(land: Land, site: Site): InstancedMesh {
  const random = createRandom(77);
  const rough = createCloudNoise(78, 12, 2);
  const [places, colors]: [Matrix4[], Color[]] = [[], []];
  const [dark, light] = [new Color(0x343a42), new Color(0x6a747a)];
  const half = Math.floor(5200 / COLUMN);
  for (let row = -half; row <= half; row++) {
    for (let column = -half; column <= half; column++) {
      const [east, south] = [(column + (row % 2) / 2) * COLUMN, row * COLUMN * 0.866];
      const ground = landAt(land, east, south);
      const torn = (rough((east + 5200) / 10400, (south + 5200) / 10400) - 0.5) * 520;
      const inside = (at: Spot, reach: number) => 1 - (Math.hypot(east - at[0], south - at[1]) + torn) / reach;
      let top = -Infinity;
      for (const [x, y, reach, height] of GROUPS) {
        const share = inside([x, y], reach);
        if (share > 0) top = Math.max(top, -190 + (height + 190) * Math.min(1, share * 1.7) + (random() - 0.5) * 90);
      }
      if (ground > 60 && ground < 4600 && CLIFFS.some(([x, y, reach]) => inside([x, y], reach) > 0)) top = Math.max(top, ground + 50 + random() * 190);
      if (top < ground - 20) continue;
      /* only as deep as something of it is visible */
      const around = Math.min(...[0, 1, 2, 3, 4, 5].map((step) => landAt(land, east + Math.cos(step * 1.047) * COLUMN * 1.6, south + Math.sin(step * 1.047) * COLUMN * 1.6)));
      const length = (top - Math.min(around, top) + 160) * METERS;
      const place = new Vector3((land.middle.x + east) * METERS, site.floor + top * METERS - length / 2, (south - land.middle.y) * METERS);
      const tilt = new Quaternion().setFromAxisAngle(new Vector3(random() - 0.5, 0, random() - 0.5).normalize(), random() * 0.03);
      places.push(new Matrix4().compose(place, tilt, new Vector3(COLUMN * METERS, length, COLUMN * METERS)));
      colors.push(dark.clone().lerp(light, random()));
    }
  }
  const stone = clearView(addRelief(new MeshStandardMaterial({ roughness: 0.95 }), { contrast: 1, depth: 1.5, grain: [1, 0.55, 1], cover: { color: 0x9e8062, amount: 0.2, size: 5 } }), site.view, 9);
  const columns = repeat(soften(join(rod(0.58, 0.56, 1, 6)), 0.4), stone, places, true);
  colors.forEach((color, index) => columns.setColorAt(index, color));
  return columns;
}

export function buildBasaltBasin({ land }: BasaltBasin, site: Site, detail: Texture): Parts {
  const object = new Group();
  const random = createRandom(713);
  const spot = (east: number, south: number, up = landAt(land, east, south)) => new Vector3((land.middle.x + east) * METERS, site.floor + up * METERS, (south - land.middle.y) * METERS);
  const anyTurn = () => new Quaternion().setFromAxisAngle(UP, random() * 6);
  const surface = (color: number, extra = {}, look = {}) => clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.95, ...extra }), { contrast: 1, ...look }), site.view);
  const add = (geometry: Parameters<typeof repeat>[0], material: Parameters<typeof repeat>[1], places: Matrix4[], castsShadow = true) => object.add(repeat(geometry, material, places, castsShadow));
  object.add(buildColumns(land, site));

  const slab = surface(0x4a3428, {}, { depth: 1.8, layers: { color: 0x24170f, size: 0.8 }, grain: [1, 2.4, 1] });
  SLABS.forEach(([east, south, up, long, turn], index) => [0, 1].forEach((layer) => add(crag(1, 1, 1, 90 + index * 2 + layer, 11, 7), slab, [
    new Matrix4().compose(spot(east + layer * 130, south + layer * 60, up - layer * 130), new Quaternion().setFromAxisAngle(UP, turn + layer * 0.25), new Vector3(long * METERS * (1 - layer * 0.2), 5.2, 13 - layer * 3)),
  ])));

  /* palms are about 10 meters high in the app, those of the game are giants */
  [0, 1].forEach((variant) => {
    const [trunk, leaves] = palm(createRandom(31 + variant));
    const places = PALMS.filter((_, index) => index % 2 === variant).map(([east, south, height]) => placed(spot(east, south).setY(spot(east, south).y - 0.4), anyTurn(), (height * METERS) / 9.5));
    add(trunk, surface(0x5c4632), places);
    add(leaves, clearView(new MeshStandardMaterial({ color: 0x5a6e34, roughness: 0.9, vertexColors: true, side: DoubleSide }), site.view), places);
  });
  const dead = deadTree(createRandom(8));
  dead.computeBoundingBox();
  add(dead, surface(0x8a7660), DEAD_TREES.map(([east, south, height]) => placed(spot(east, south), anyTurn(), (height * METERS) / dead.boundingBox!.max.y)));
  add(bush(createRandom(9), 34), clearView(new MeshStandardMaterial({ color: 0x6c7436, roughness: 0.9, vertexColors: true, side: DoubleSide }), site.view), BUSHES.map(([east, south]) => placed(spot(east, south), anyTurn(), 1.1 + random() * 1.1)));

  /* the pavilion on a rock that sticks out, and the dome high above the gorge */
  const [pale, gold, blue] = [surface(0xb4aa98, {}, { contrast: 0.6 }), surface(0xc98a26, { roughness: 0.4, metalness: 0.55 }, { contrast: 0.4 }), surface(0x4d7480, {}, { contrast: 0.6 })];
  const parts = tower(5.2, 0.8, 8.5, 8);
  const pavilion = placed(spot(...PAVILION.at, PAVILION.foot), new Quaternion(), 1.7);
  add(boulder(1, 1, 1, 61, 0.3, 6, 0.4), surface(0x4c555a, {}, { cover: { color: 0x66781e, amount: 0.5, size: 4 } }), [new Matrix4().compose(spot(...PAVILION.at, PAVILION.foot - 190), new Quaternion(), new Vector3(27, 11, 25))]);
  add(parts.stone, pale, [pavilion]);
  add(parts.gold, pale, [pavilion]);
  const palace = tower(5, 15, 7, 10);
  const high = [placed(spot(...DOME.at, DOME.foot), new Quaternion(), 2.4), placed(spot(DOME.at[0] - 1500, DOME.at[1] - 700, DOME.foot + 500), new Quaternion(), 1.7), placed(spot(DOME.at[0] + 1900, DOME.at[1] - 500, DOME.foot + 600), new Quaternion(), 1.5)];
  add(palace.stone, surface(0x7c8a88, {}, { contrast: 0.6 }), high, false);
  add(palace.tiles, blue, high, false);
  add(palace.gold, gold, high, false);

  object.add(buildVoidCrystals(CRYSTALS, 90, spot, site.view));

  /* sand falls in thin streams, with a heap below */
  const planes = FALLS.flatMap(([east, south, top, width]) => {
    const foot = landAt(land, east, south);
    return [0, 1].map((turn) => new Matrix4().compose(spot(east, south, foot), new Quaternion().setFromAxisAngle(UP, Math.atan2(-east, -south) + (turn - 0.5) * 1), new Vector3(width * METERS, (top - foot) * METERS, 1)));
  });
  const sand = buildStream("water", 0xffdcb8, planes, detail);
  add(boulder(1, 1, 1, 62, 0.16, 5, 0.1), surface(0xb08e70, {}, { contrast: 0.6 }), FALLS.map(([east, south, , width]) => new Matrix4().compose(spot(east, south), new Quaternion(), new Vector3(width * METERS * 3.4, width * METERS * 0.9, width * METERS * 3))), false);
  object.add(sand.mesh);
  return { object, update: (time) => sand.update(time / 1000) };
}
