/* The cave of the Conjured Amalgamate, at the places where it is in the game: gray rocks with moss and ivy, a crater of lava below the boss, heaps of gold, turquoise pillars that fell over, domes and pavilions, and giant jugs */
import { DoubleSide, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { both } from "../../actors/sculpture.ts";
import { boulder, box, crag, join, joinMapped, ring, rod, sheet, soften, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { fronds, palm, vine } from "../plants.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { wrapped } from "./bricks.ts";
import { lyingJug } from "./djinn-court.ts";
import { carvedStone, paleStone, scales, stripes, tealTriangles } from "./djinn-tiles.ts";
import { buildMassif } from "./massif.ts";
import { clearView, facingCenter, placed, repeat, still, UP } from "./tools.ts";

export interface TreasureCave {
  kind: "treasure-cave";
}

type Place = [east: number, south: number];
type Thing = [east: number, south: number, up: number, size: number];

/** All places are in inches from here, and heights are above the balcony. Sizes are in meters. */
const MIDDLE = [-3632, -13036];

const GRAY = 0x7a6750;
/** The rocks around it: the edges, clockwise or not, and how high they are. The high ones have peaks. */
const ROCKS: { edge: Place[]; height: number; color?: number }[] = [
  /* shelves next to the balcony */
  { edge: [[-700, -1900], [-500, -2450], [300, -2550], [1450, -2450], [1600, -1300], [1150, -750], [480, -950], [430, -1950], [-100, -1960]], height: -150 },
  { edge: [[1000, -2450], [1700, -2350], [2600, -2600], [2900, -3900], [900, -3900]], height: 230 },
  { edge: [[560, 750], [1100, 900], [1700, 1200], [1500, 1900], [600, 1900], [620, 1680]], height: -90 },
  { edge: [[800, 1700], [1600, 1500], [2700, 1900], [3200, 3000], [2600, 3900], [900, 3500]], height: 330 },
  { edge: [[1250, -900], [2000, -600], [2100, 700], [1300, 850], [1150, 500], [1250, -300]], height: -420, color: 0x4a4038 },
  { edge: [[-600, 1750], [500, 1800], [800, 2400], [500, 3300], [-400, 2900]], height: -480 },
  { edge: [[-2900, 200], [-2500, 500], [-2500, 1000], [-3000, 1250], [-3900, 1000], [-3900, 100]], height: 190 },
  /* high walls all around, with gaps where the sky can be seen */
  { edge: [[-3400, -3300], [-2300, -3700], [-1400, -3900], [-600, -3800], [0, -4100], [300, -5200], [-3200, -5200]], height: 3300 },
  { edge: [[700, -4100], [1500, -4300], [2500, -4100], [3000, -5300], [600, -5300]], height: 2600 },
  { edge: [[-4300, -2700], [-3900, -2000], [-4100, -1100], [-5400, -900], [-5400, -3000]], height: 3500 },
  { edge: [[-4400, 1500], [-3700, 1900], [-3100, 2700], [-2500, 3200], [-3100, 4600], [-5400, 2600], [-5400, 1300]], height: 3700 },
  { edge: [[-2100, 3500], [-1300, 3700], [-300, 3900], [700, 3800], [900, 5100], [-2300, 5000]], height: 3200 },
  { edge: [[3300, 2500], [4100, 1700], [4700, 1600], [5300, 3900], [3000, 4400]], height: 2500 },
  { edge: [[2900, -3600], [3700, -2600], [4700, -2500], [5000, -4400], [3000, -4900]], height: 1700 },
  { edge: [[3100, -1500], [3300, -200], [3200, 1000], [4000, 1500], [5200, 1200], [5200, -1900], [3900, -2100]], height: 620 },
];
const HIGH = 1500;
/** Round rocks that lean on each other from wall to wall, with the sky above and below them */
const BRIDGES: { from: Place; to: Place; up: number; rise: number }[] = [
  { from: [-200, -4300], to: [900, -4300], up: 1500, rise: 350 }, { from: [-3300, -3500], to: [-4200, -2500], up: 1700, rise: 400 }, { from: [-4300, -1200], to: [-4500, 1600], up: 1750, rise: 700 }, { from: [-4500, -1200], to: [-4600, 1500], up: 300, rise: -150 },
  { from: [-2700, 3400], to: [-1900, 3700], up: 1300, rise: 300 }, { from: [600, 4000], to: [3300, 2900], up: 1500, rise: 700 }, { from: [2300, -4300], to: [3400, -3500], up: 1300, rise: 300 },
];
/** Where the boss stands, and how deep the lava is */
const CRATER = { at: [585, -90] as Place, radius: 17.4, lava: -470 };

const SALMON: Thing[] = [
  [1000, 1500, -150, 17], [880, 900, -260, 13], [560, -2130, -160, 15], [300, -2850, -420, 26], [1150, -2750, -40, 20], [2150, -1900, -620, 30], [2500, -700, -800, 34], [2600, 500, -900, 36], [1900, 1150, -420, 24], [-250, 2500, -700, 24], [-3300, 400, 120, 12], [3000, 1700, 100, 26], [450, 3200, -500, 22],
];
const GOLD: Thing[] = [
  [900, -2050, -140, 26], [1500, -2100, -130, 24], [1250, -2850, 210, 30], [1900, -2700, 250, 28], [150, -2150, -160, 18], [760, 1400, -100, 14], [1050, 1750, 60, 20], [1700, 2050, 330, 34], [2300, 2500, 340, 30], [200, 2350, -470, 26], [1650, -300, -430, 28], [-3200, 700, 200, 26], [3700, -700, 620, 30],
];
/** Turquoise pillars: where their foot is, how high, and to where they lean */
const PILLARS: { at: Place; up: number; turn: number; lean: number; size: number }[] = [
  { at: [1300, 2450], up: 150, turn: 2.6, lean: 0.24, size: 1 }, { at: [420, 2750], up: -480, turn: 0, lean: 0.02, size: 0.72 }, { at: [3000, -200], up: -700, turn: 1.85, lean: 1.45, size: 0.62 }, { at: [1150, -1650], up: -160, turn: -0.9, lean: 1.38, size: 0.4 },
  { at: [-4000, -300], up: 0, turn: 0, lean: 0.03, size: 0.56 }, { at: [-4000, 750], up: 150, turn: 0.4, lean: 0.05, size: 0.5 }, { at: [-3500, -1500], up: -900, turn: 1.2, lean: 0.14, size: 0.6 }, { at: [3600, 1300], up: 500, turn: 0, lean: 0, size: 0.5 },
];
/** Broken heads of pillars and other pieces that lie around */
const PIECES: Thing[] = [[720, -1330, -150, 0.42], [1600, 1650, 60, 0.45], [760, 1080, -120, 0.34], [-850, -2300, -420, 0.62], [900, -900, -250, 0.34], [1900, 1300, -120, 0.4], [600, 2050, -250, 0.4], [3100, -3300, 1500, 0.9]];
/** Blue domes on slim pillars */
const DOMES: Thing[] = [[2700, -1950, 480, 16.5], [3500, -1500, 900, 16], [4100, -2300, 1100, 19]];
/** Round pavilions with an ochre dome */
const PAVILIONS: Thing[] = [[4100, -150, 640, 1], [2350, 3150, 1500, 1.15], [-4350, 1050, 700, 0.95], [4300, 900, 640, 0.75]];
/** Terraces of pale stone in front of the walls */
const TERRACES: Thing[] = [[3900, -300, 630, 34], [-3900, 1900, 1500, 24], [-1100, 3950, 1300, 22], [-3600, -2100, 1900, 18]];
const JUGS: { at: Place; up: number; turn: number; size: number; hasBars?: boolean }[] = [
  { at: [1950, -3150], up: 640, turn: -0.75, size: 0.84, hasBars: true }, { at: [350, 3050], up: -260, turn: -1.9, size: 0.5 }, { at: [3700, -900], up: 1500, turn: -1.1, size: 0.6 }, { at: [-3700, 1700], up: 900, turn: 1.7, size: 0.5 }, { at: [2900, 2100], up: 520, turn: -2.2, size: 0.42 }, { at: [-2700, 3150], up: -200, turn: 2.4, size: 0.5 },
];
const PALMS: Thing[] = [[250, -2420, -160, 1], [2050, -2350, 220, 1.1], [-300, 2250, -480, 1.3], [1500, 3000, 330, 1.2], [-3400, 1000, 190, 1], [3500, 1050, 620, 1.2], [2850, -2800, 400, 1.1]];
const VIOLET: [east: number, south: number, turn: number, width: number, top: number][] = [[-750, -3550, 0, 5, 2500], [250, -3950, -0.2, 9, 3000], [-2900, -2900, 0.7, 4, 2600], [-3600, 1250, 1.6, 4, 2100], [-500, 3650, 3.1, 4, 2700], [1800, 3850, 3.5, 5, 2500], [-3750, -1500, 1.4, 6, 2900]];
/** Water that falls from below the edge of the balcony: angles from the east over the south around the place of the boss, and the width in meters */
const FALLS: [angle: number, width: number][] = [[2.05, 9], [2.62, 20], [3.3, 12], [3.95, 16], [4.5, 8]];

/** A pillar of 52 meters with a broken head, standing on its foot */
const shaft = () => turned([[8, 7], [8, 30], [7.6, 44]], 14);
const feet = () => turned([[9.4, 0], [9.4, 2], [8.4, 3], [9, 4.6], [8, 7]], 14);
const heads = () => join(turned([[7.6, 44], [9.2, 45], [9.2, 46], [8.4, 46.6]], 14), turned([[8.4, 50.4], [11.8, 53], [12.4, 54], [12.4, 56], [0.1, 56.4]], 8));
const headBand = () => turned([[8.6, 46.6], [8.8, 50.4]], 14);

/** With places for a picture that are in meters */
function metered(geometry: BufferGeometry, around: number): BufferGeometry {
  const { position, uv } = geometry.attributes;
  for (let index = 0; index < uv.count; index++) uv.setXY(index, uv.getX(index) * around, position.getY(index));
  return geometry;
}

/** A dome of 1 meter radius, with a picture in meters for its own size */
const dome = (size: number) => sheet(28, 10, (u, v) => {
  const [angle, up] = [u * Math.PI * 2, (v * Math.PI) / 2];
  /* a bit pointed, like an onion */
  const out = Math.cos(up) * (1 + 0.1 * Math.sin(up * 2));
  return [Math.sin(angle) * out, Math.sin(up) * 0.82 + 0.12 * v ** 6, Math.cos(angle) * out];
}, (u, v) => [u * Math.PI * 2 * size, v * 1.5 * size]);

/** Eight arches around a room, 15 meters high without its dome */
function pavilion(): BufferGeometry {
  const pillars = Array.from({ length: 8 }, (_, index) => join(rod(0.75, 0.62, 10, 8).translate(0, 5, 0), box(2, 0.7, 2).translate(0, 10, 0), box(2, 0.8, 2).translate(0, 0.4, 0)).translate(0, 0, 7).rotateY((index / 8) * Math.PI * 2));
  const arches = Array.from({ length: 8 }, (_, index) => ring(2.35, 0.5, Math.PI).translate(0, 10.2, 6.5).rotateY(((index + 0.5) / 8) * Math.PI * 2));
  return join(...pillars, ...arches, turned([[6.2, 12.4], [7.8, 12.4], [8, 13.2], [8.6, 13.6], [8.6, 14.4], [7.6, 15]], 24), turned([[8.8, 0], [9.2, 0.3], [9.2, -1.4], [7.4, -3]], 24));
}

/** In front of the mouth of a jug that lies there, as somebody lives in it */
const bars = () => join(...Array.from({ length: 9 }, (_, index) => join(rod(0.32, 0.32, 13, 6), turned([[0.8, 6.4], [0.05, 9]], 6)).translate((index - 4) * 1.7, -3, 15.5)), ...[-6, 0.6].map((up) => box(15, 0.7, 0.7).translate(0, up, 15.5)));

export function buildTreasureCave(_: TreasureCave, site: Site, detail: Texture): Parts {
  const random = createRandom(6262);
  const at = ([east, south]: Place, up = 0) => new Vector3((MIDDLE[0] + east) * METERS, site.floor + up * METERS, (south - MIDDLE[1]) * METERS);
  const turn = (angle: number) => new Quaternion().setFromAxisAngle(UP, angle);
  const anyTurn = (lean = 0) => turn(random() * 6.3).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), (random() - 0.5) * lean));
  const look = <Kind extends MeshStandardMaterial>(material: Kind, relief = {}) => clearView(addRelief(material, { contrast: 0.95, depth: 1.1, ...relief }), site.view);
  const plain = (color: number, extra = {}, relief = {}) => look(new MeshStandardMaterial({ color, roughness: 0.95, ...extra }), relief);
  const things = (list: Thing[], paint: (place: Vector3, size: number) => Matrix4) => list.map(([east, south, up, size]) => paint(at([east, south], up), size));

  const crest = createCloudNoise(6263, 9, 4);
  const walls = buildMassif({
    kind: "massif", color: GRAY, moss: 0x6f7434, shade: 0x5f5a2c, earth: 0x7a6034, slope: 0.55, vines: 0x4d6a2a,
    rocks: ROCKS.map(({ edge, height, color }) => ({
      color, outline: edge.map(([east, south]) => [MIDDLE[0] + east, MIDDLE[1] - south]),
      height: (x, y) => height + (height > HIGH ? (crest(x / 3600 + 5.5, y / 3600 + 5.5) - 0.45) * height * 1.3 : (crest(x / 1500 + 9.5, y / 1500 + 9.5) - 0.5) * 160),
    })),
  }, site);

  /* round rocks lean on the high walls and carry the balcony */
  const knobs = ROCKS.filter(({ height }) => height > HIGH).flatMap(({ edge, height }) => edge.flatMap((from, index) => {
    const to = edge[(index + 1) % edge.length];
    const count = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 150);
    return Array.from({ length: count }, (_, step) => {
      const part = (step + random()) / count;
      const up = -1500 + random() * (height + 1300);
      const size = 9 + random() ** 1.5 * 20;
      const place = at([from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part], up);
      /* the walls lean back, and the rocks follow them */
      const inside = site.center.clone().sub(place).setY(0).normalize();
      return placed(place.addScaledVector(inside, 4 - Math.max(0, up) * 0.0035), anyTurn(0.5), size, size * (0.8 + random() * 1.1));
    });
  }));
  const bridges = BRIDGES.flatMap(({ from, to, up, rise }) => {
    const count = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 210) + 1;
    return Array.from({ length: count }, (_, index) => {
      const part = index / (count - 1);
      const size = 13 + random() * 5 + 9 * Math.abs(part * 2 - 1);
      return placed(at([from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part], up + rise * Math.sin(part * Math.PI)), anyTurn(0.5), size, size * (0.9 + random() * 0.5));
    });
  });
  const [edgeAt, edgeRadius] = [at([CRATER.at[0] - 130, CRATER.at[1] - 20]), 44];
  const foot = Array.from({ length: 34 }, (_, index) => {
    const angle = Math.PI / 2 + ((index + random() * 0.6) / 34) * Math.PI;
    const size = 13 + random() * 7;
    return placed(edgeAt.clone().add(new Vector3(Math.cos(angle) * (edgeRadius - 9 - random() * 5), -13 - random() * 12, Math.sin(angle) * (edgeRadius - 9 - random() * 5))), anyTurn(0.3), size, size * 1.1);
  });
  const rockPlaces = [...knobs, ...bridges, ...foot];
  const rockLook = () => plain(GRAY, {}, { contrast: 1.05, depth: 1.4, cover: { color: 0x74762e, amount: 0.3, size: 6 } });

  /* black rocks around the lava */
  const crater = at(CRATER.at);
  const lavaLevel = CRATER.lava * METERS;
  const rim = Array.from({ length: 26 }, (_, index) => {
    const angle = ((index + random() * 0.5) / 26) * Math.PI * 2;
    const size = 5 + random() * 5;
    const isBehind = Math.cos(angle) > 0.1;
    return placed(crater.clone().add(new Vector3(Math.cos(angle) * (CRATER.radius - 2.4), lavaLevel + (isBehind ? 4 + random() * 4 : 0.6), Math.sin(angle) * (CRATER.radius - 2.4))), anyTurn(0.7), size, size * (isBehind ? 1.5 + random() * 0.8 : 0.8));
  });
  const lava = new Mesh(turned([[CRATER.radius + 1, 0], [0.1, 0]], 30), new MeshStandardMaterial({ color: 0x140805, roughness: 0.8, emissive: 0xff6418, emissiveMap: detail, emissiveIntensity: 1.5 }));
  lava.position.copy(crater).setY(site.floor + lavaLevel + 0.6);

  const [mosaic, bands, pale, carved] = [tealTriangles(), stripes(), paleStone("#a8987c"), carvedStone("#b49c74", "#6a5232")].map((material) => clearView(material, site.view));
  const blue = clearView(scales(["#16285c", "#1f3f86", "#2a5f9a"], "#4a8fa8"), site.view);
  const ochre = clearView(scales(["#a86a24", "#c0802e", "#8f5a20"], "#6e4418"), site.view);
  pale.side = carved.side = blue.side = ochre.side = DoubleSide;
  const pillars = PILLARS.map(({ at: place, up, turn: angle, lean, size }) => placed(at(place, up), turn(angle).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), lean)), size));
  /* only the upper part of a pillar */
  const pieces = things(PIECES, (place, size) => placed(place, anyTurn(0.9), size).multiply(new Matrix4().makeTranslation(0, -47, 0)));
  const domes = things(DOMES, (place, size) => placed(place.setY(place.y + size * 0.7), turn(0), size));
  const pavilions = things(PAVILIONS, (place, size) => placed(place, turn(random() * 3), size));

  const heap = (seed: number) => {
    const geometry = boulder(1, 0.5, 1, seed, 0.3, 5, 0);
    const { position } = geometry.attributes;
    /* flat at the bottom, with a soft edge */
    for (let index = 0; index < position.count; index++) position.setY(index, Math.max(-0.05, position.getY(index)) * 0.85);
    return soften(geometry);
  };
  const gold = plain(0xe09a20, { roughness: 0.42, metalness: 0.45, emissive: 0x6a3a04, emissiveIntensity: 0.45 }, { contrast: 1.2, depth: 1.8 });
  const goldPlaces = things(GOLD, (place, size) => placed(place, anyTurn(), size, size * 0.62));

  const jugs = JUGS.map(({ at: place, up, turn: angle, size }) => placed(at(place, up), turn(angle), size));
  const clay = () => plain(0xb9b2a4, { side: DoubleSide }, { contrast: 0.8, depth: 0.7 });
  const crates = ([[380, -2480, -150], [430, -2400, -150], [330, -2380, -90], [240, 2180, -400], [330, 2230, -400], [290, 2150, -330]] as const).map(([east, south, up]) => placed(at([east, south], up + 40), turn(random() * 3), 2.2));

  const falls = buildStream("water", 0xe2ecf6, FALLS.flatMap(([angle, width]) => [-0.6, 0, 0.6].map((side) => {
    const own = angle + (side * width * 0.6) / edgeRadius;
    const away = edgeRadius + 0.8 - Math.abs(side);
    return placed(edgeAt.clone().add(new Vector3(Math.cos(own) * away, -45, Math.sin(own) * away)), facingCenter(own + Math.PI)).multiply(new Matrix4().makeScale(width * 0.75, 42, 1));
  })), detail);
  const violet = buildStream("water", 0xd6a6f2, VIOLET.map(([east, south, angle, width, top]) => placed(at([east, south], -1700), turn(angle)).multiply(new Matrix4().makeScale(width, (top + 1700) * METERS, 1))), detail);
  /* it runs over a pale rock behind the crater */
  const paleRock = [[850, -1290, 60, 13], [900, -1180, -120, 15], [960, -1330, 300, 9.5], [830, -1200, 330, 7.5]].map(([east, south, up, size]) => placed(at([east, south], up), anyTurn(0.4), size, size * 1.2));
  const spring = buildStream("water", 0xd6a6f2, [placed(at([800, -1090], -400), turn(-0.9)).multiply(new Matrix4().makeScale(3.6, 15, 1))], detail);

  const leaves = (color: number) => clearView(new MeshStandardMaterial({ color, roughness: 0.85, vertexColors: true, side: DoubleSide }), site.view);
  const ivy = ROCKS.filter(({ height }) => height > HIGH).flatMap(({ edge, height }) => Array.from({ length: 16 }, () => {
    const index = Math.floor(random() * edge.length);
    const [from, to, part] = [edge[index], edge[(index + 1) % edge.length], random()];
    const place = at([from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part], random() * height * 0.8);
    const inside = Math.atan2(site.center.x - place.x, site.center.z - place.z);
    return placed(place.add(new Vector3(Math.sin(inside), 0, Math.cos(inside)).multiplyScalar(13)), turn(inside), 4 + random() * 4);
  }));
  const [trunk, crown] = palm(random);
  const palms = things(PALMS, (place, size) => placed(place, turn(random() * 6), size));
  const ferns = [...GOLD, ...SALMON].map(([east, south, up, size]) => placed(at([east + (random() - 0.5) * size * 40, south + (random() - 0.5) * size * 40], up + 30), turn(random() * 6), 1.6 + random() * 1.4));

  const { object } = still(
    walls.object, lava, ...[0, 1, 2].map((variant) => repeat(soften(boulder(1, 1, 1, 60 + variant, 0.3, 5, 0.5)), rockLook(), rockPlaces.filter((_, index) => index % 3 === variant), true)),
    repeat(soften(crag(1, 1, 1, 71, 9, 4)), plain(0x1d1b1e, {}, { contrast: 1.2, depth: 1.5 }), rim, true),
    repeat(soften(boulder(1, 1, 1, 72, 0.4, 5, 0.3)), plain(0xb06e4c, {}, { cover: { color: 0xd08a24, amount: 0.2, size: 4 } }), things(SALMON, (place, size) => placed(place, anyTurn(0.4), size, size * (0.6 + random() * 0.4))), true),
    ...[0, 1].map((variant) => repeat(heap(73 + variant), gold, goldPlaces.filter((_, index) => index % 2 === variant), true)), repeat(soften(boulder(1, 1, 1, 75, 0.35, 5, 0.4)), plain(0xc4bcb4), paleRock, true),
    repeat(metered(shaft(), 50), mosaic, pillars, true), repeat(wrapped(feet()), carved, pillars, true), repeat(wrapped(heads()), carved, [...pillars, ...pieces], true), repeat(metered(headBand(), 49), bands, [...pillars, ...pieces]),
    ...DOMES.map(([, , , size], index) => repeat(dome(size), blue, [domes[index]])), repeat(joinMapped(wrapped(turned([[0.95, 0.04], [1.12, 0.04], [1.16, -0.05], [1.1, -0.14], [0.9, -0.2]], 32)), ...[0, 1, 2, 3, 4, 5].map((index) => wrapped(rod(0.05, 0.05, 0.8, 7).translate(0, -0.55, 0.86).rotateY((index / 6) * Math.PI * 2)))), pale, domes),
    repeat(wrapped(pavilion()), pale, pavilions, true), repeat(dome(7.4), ochre, pavilions.map((matrix) => matrix.clone().multiply(new Matrix4().makeTranslation(0, 15, 0).scale(new Vector3(7.4, 7.4, 7.4))))),
    /* one shape, as only the part in front of the camera should disappear */
    new Mesh(joinMapped(...TERRACES.map(([east, south, up, size]) => wrapped(turned([[0.1, 0.05], [0.94, 0.05], [0.95, 0.12], [1, 0.12], [1, 0.02], [0.96, -0.03], [0.9, -0.09], [0.5, -0.2], [0.1, -0.24]], 36).scale(size, size, size)).translate(...at([east, south], up).toArray()))), clearView(paleStone("#a8987c"), site.view)),
    repeat(lyingJug(), clay(), jugs, true), repeat(bars(), plain(0x1c1512, { metalness: 0.4 }), jugs.filter((_, index) => JUGS[index].hasBars)),
    repeat(join(box(1, 1, 1), ...both((side) => box(1.1, 0.14, 1.1).translate(0, side * 0.4, 0))), plain(0x5e3d20, {}, { grain: [0.4, 1, 1] }), crates, true),
    falls.mesh, violet.mesh, spring.mesh,
    repeat(vine(random), leaves(0x64782c), ivy), repeat(trunk, plain(0x6a5236), palms, true), repeat(crown, leaves(0x64803a), palms, true), repeat(fronds(random, 13, 1.5), leaves(0x64803a), ferns),
  );
  return {
    object,
    update: (time) => {
      for (const stream of [falls, violet, spring]) stream.update(time / 1000);
      (lava.material as MeshStandardMaterial).emissiveIntensity = 1.4 + 0.25 * Math.sin(time / 900);
    },
  };
}
