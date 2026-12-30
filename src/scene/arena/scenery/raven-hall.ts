/*
 * The Sanctum Arena of the Bjora Marches: seven walls with a frieze and pillars, a gate, and a roof with a round opening.
 * The Boneskinner waits between roots and torches, the kodans have frames of wood with banners and violet fires, and
 * ice has grown in from everywhere around Fraenir.
 */
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Matrix4, Mesh, MeshStandardMaterial, PointLight, Quaternion, Vector3, type Material, type Texture } from "three";
import type { Point } from "../../actors/bosses/bones.ts";
import { both } from "../../actors/sculpture.ts";
import { ball, boulder, box, cone, join, ring, rod, soften, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { vine } from "../plants.ts";
import { createRandom } from "../random.ts";
import { CORNERS, HALL, TORCHES } from "../raven-hall.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { COLUMN, iceMass, iceMaterial, icicles, SPIKE } from "./ice.ts";
import { clearView, hideFromAbove, hideFromBehind, placed, repeat, UP } from "./tools.ts";

export interface RavenHall {
  kind: "raven-hall";
  /** What fills it */
  dressing: "roots" | "timber" | "ice";
  /** Of the plaster and the stone */
  color: number;
}

type Place = [east: number, south: number];

/** Of the walls up to the frieze, of the pillars, and of the roof where it meets its ring. In meters */
const [WALL, PILLAR, ROOF] = [33.4, 38.6, 50];
/** The opening in the roof with the rings around it, as a radius and a height in inches */
const RINGS: [radius: number, height: number][] = [[1500, 1970], [1500, 1760], [1440, 1690], [1395, 1700], [1395, 1745], [1120, 1795], [1120, 1760], [1070, 1760], [1070, 1830], [905, 1850], [905, 2100], [730, 2140], [730, 2100], [690, 2100], [664, 2130], [664, 2460]];
/** The height of the wood, the ice and the banners is also known. */
const COLUMNS: [...Place, height: number][] = [[482, -2028, 1821], [1358, 1757, 1918], [-827, 2164, 1883]];
const SPIKES: [...Place, height: number][] = [[-583, 1988, 584], [-1631, 1171, 690], [-2100, 380, 420], [2160, 811, 781], [2087, -717, 830], [1800, -830, 630], [1046, -1560, 720], [-1333, -1560, 783], [-1880, -531, 673], [164, 1735, 350], [388, 1720, 622]];
/** Ice that comes through the roof, with the height of its lower end */
const HANGING: [...Place, low: number][] = [[-2080, 390, 1500], [1940, -448, 1540], [-1336, -1420, 1560], [-537, 1830, 1500], [1330, 1420, 1560], [500, -1780, 1480]];
/** Where the violet fires of the kodans burn, and every second pedestal has a shrine on top */
const PEDESTALS: Place[] = [[350, 1745], [-1526, 1120], [-1840, -660], [-408, -1720], [1360, -1200], [2110, 215]];
const LAMPS: Place[] = [[-1898, 210], [528, -1597], [1948, 947]];
const KODAN_ICE: [...Place, height: number][] = [[2090, -725, 1767], [-1308, -1500, 1767]];
const KODAN_SPIKES: [...Place, height: number][] = [[-581, 1930, 737], [742, -1720, 355], [1318, 1580, 551]];
const SHRINES: Record<RavenHall["dressing"], Place[]> = { roots: [[-1706, -580], [-267, -1640], [1270, -1140]], timber: [], ice: [[279, 1716], [-1807, -607], [1390, -1157]] };
/** Ropes with torn cloth: the middle, the length, the highest and lowest point and the direction in degrees from the east to the south */
const BANNERS: { at: Place; length: number; high: number; low: number; turn: number; isRed: boolean }[] = [
  { at: [839, 918], length: 2116, high: 1700, low: 1541, turn: 158, isRed: false },
  { at: [1038, 719], length: 1894, high: 2000, low: 1250, turn: 70, isRed: true },
  { at: [-502, -1121], length: 1784, high: 1760, low: 1590, turn: -31, isRed: true },
  { at: [1309, -348], length: 1653, high: 2000, low: 1300, turn: -6, isRed: false },
  { at: [-1470, -105], length: 1621, high: 2050, low: 1350, turn: 157, isRed: false },
  { at: [-1074, 660], length: 1453, high: 1740, low: 1590, turn: -113, isRed: true },
];
/** Roots along the walls: where they are, their direction as above, how thick they are, and their line along it with heights. Everything is in inches. */
const TRUNKS: { at: Place; turn: number; radius: number; line: [along: number, up: number][]; legs?: number }[] = [
  { at: [-560, 1610], turn: -8, radius: 118, line: [[-900, 30], [-640, 440], [-150, 640], [330, 470], [800, 600], [1000, 890]], legs: 6 },
  { at: [-1690, -560], turn: 108, radius: 112, line: [[-820, 640], [-560, 420], [-80, 560], [420, 380], [900, -40]], legs: 5 },
  { at: [1990, 180], turn: 96, radius: 108, line: [[-900, 800], [-600, 430], [-60, 520], [420, 360], [860, -40]], legs: 5 },
  { at: [1960, 60], turn: -98, radius: 92, line: [[-560, 1040], [-100, 1380], [420, 1290], [900, 1640]] },
  { at: [-480, -1600], turn: -11, radius: 135, line: [[-820, 1000], [-480, 700], [0, 860], [460, 800], [820, 430], [1060, -60]], legs: 8 },
  { at: [-1560, 960], turn: 227, radius: 100, line: [[-1000, -40], [-520, 240], [0, 330], [520, 220], [980, -40]], legs: 3 },
  { at: [398, -1800], turn: -10, radius: 60, line: [[-160, -30], [40, 420], [-90, 900], [90, 1500]] },
  { at: [2080, 560], turn: 95, radius: 96, line: [[220, -40], [60, 420], [-60, 820], [150, 1140]], legs: 2 },
  { at: [-1840, 80], turn: 100, radius: 90, line: [[160, -40], [20, 380], [-90, 760], [30, 1000]], legs: 2 },
  { at: [1250, -1010], turn: 40, radius: 86, line: [[320, -40], [80, 500], [-90, 1010], [-300, 1470]], legs: 3 },
  { at: [-390, 1820], turn: -10, radius: 64, line: [[120, -30], [-60, 480], [40, 1100]] },
];
/** The trunk that hangs in the opening of the roof */
const FALLEN: Point[] = [[620, -330, 2160], [260, -560, 1760], [-120, -800, 1560], [-480, -1000, 1720], [-830, -1290, 1500]].map(([east, south, up]) => [east * METERS, up * METERS, south * METERS]);

interface Bay {
  /** The foot of the wall in its middle, from the middle of the hall */
  foot: Vector3;
  turn: Quaternion;
  width: number;
}

/** The wall between a corner and the next one. The first one has the gate. */
const BAYS: Bay[] = CORNERS.map(([fromX, fromZ], index) => {
  const [toX, toZ] = CORNERS[(index + 1) % CORNERS.length];
  const foot = new Vector3(((fromX + toX) / 2) * METERS, 0, ((fromZ + toZ) / 2) * METERS);
  const along = new Vector3(toX - fromX, 0, toZ - fromZ);
  const width = along.length() * METERS;
  const inwards = new Vector3(along.z, 0, -along.x).normalize();
  if (inwards.dot(foot) > 0) inwards.negate();
  return { foot, turn: new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), inwards), width };
});

/** The plaster with its joints, a carved band above it and a wall that goes on up to the roof. The arena is in the direction of +z. */
function wall(width: number): BufferGeometry {
  const joints = Math.round(width / 5.2);
  const knots = Math.round(width / 1.7);
  return join(
    box(width + 1.5, WALL + 1, 1).translate(0, WALL / 2 - 0.5, -0.5), box(width, 1.5, 0.7).translate(0, 0.6, 0.2), box(width, 0.4, 0.45).translate(0, 1.6, 0.15),
    ...Array.from({ length: joints - 1 }, (_, index) => box(0.16, WALL - 6.2, 0.14).translate(((index + 1) / joints - 0.5) * width, WALL / 2 - 1.2, 0.03)),
    box(width, 0.5, 0.9).translate(0, WALL - 4.4, 0.2), box(width, 0.9, 1.5).translate(0, WALL - 0.3, 0.4), box(width, 0.4, 1.9).translate(0, WALL + 0.35, 0.4),
    ...Array.from({ length: knots }, (_, index) => join(...both((lean) => box(0.2, 2.9, 0.16).rotateZ(lean * 0.62).translate(0, 0, lean * 0.03)))
      .translate(((index + 0.5) / knots - 0.5) * width, WALL - 2.4, 0.08)),
  );
}

const pillar = (): BufferGeometry => join(
  box(7, 2, 4.4).translate(0, 0.9, 0), box(6, 1, 3.8).translate(0, 2.3, 0), box(4.8, PILLAR, 3).translate(0, PILLAR / 2, 0), box(2.6, PILLAR - 8, 3.5).translate(0, PILLAR / 2 - 1, 0),
  ...both((side) => box(0.4, PILLAR - 6, 3.4).translate(side * 2.1, PILLAR / 2, 0)), box(5.8, 0.9, 3.8).translate(0, WALL - 4.6, 0), box(6.6, 1.2, 4.6).translate(0, PILLAR - 2, 0), box(5.6, 1.6, 3.9).translate(0, PILLAR - 0.6, 0),
);

/** Half the width of the doors and where their arch starts */
const [DOOR, SPRING] = [8.4, 21.5];

function gate(): Record<"stone" | "door" | "metal", BufferGeometry> {
  const arch = (out: number, thickness: number, z: number) => join(ring(DOOR + out, thickness, Math.PI).translate(0, SPRING, z), ...both((side) => box(thickness * 2, SPRING, thickness * 2).translate(side * (DOOR + out), SPRING / 2, z)));
  const bosses = [-1, 1].flatMap((side) => [0, 1, 2, 3].flatMap((row) => [-1, 1].map((half) => rod(1.35, 1.1, 0.5, 14).rotateX(Math.PI / 2).translate(side * (DOOR / 2) + half * 1.75, 4 + row * 5.6, 0.35))));
  return {
    stone: join(arch(0.8, 0.9, 0.3), arch(2.4, 0.7, 0.6), arch(3.8, 0.45, 0.3)),
    door: join(box(DOOR * 2, SPRING, 0.4).translate(0, SPRING / 2, 0), rod(DOOR, DOOR, 0.4, 28).rotateX(Math.PI / 2).translate(0, SPRING, 0)),
    metal: join(...bosses, ...both((side) => box(0.3, SPRING + DOOR - 1.2, 0.5).translate(side * 0.35, (SPRING + DOOR - 1.2) / 2, 0.2)), ...both((side) => box(0.35, SPRING, 0.4).translate(side * (DOOR - 0.6), SPRING / 2, 0.2)), ...[1, 6.8, 12.4, 18, 23.4].map((up) => box(DOOR * 1.9, 0.35, 0.4).translate(0, up, 0.2))),
  };
}

/** From the walls up to a circle, and then the rings around the opening. It is seen from below. */
function roof(): BufferGeometry {
  const COLUMNS_AROUND = 98;
  const edge = (angle: number): number => {
    const [x, z] = [Math.cos(angle), Math.sin(angle)];
    /* where a line from the middle meets the walls */
    return Math.min(...BAYS.map(({ foot, turn }) => {
      const out = new Vector3(0, 0, -1).applyQuaternion(turn);
      const towards = out.x * x + out.z * z;
      return towards > 0.01 ? out.dot(foot) / towards : Infinity;
    }));
  };
  const rows = Array.from({ length: COLUMNS_AROUND + 1 }, (_, column) => {
    const angle = (column / COLUMNS_AROUND) * Math.PI * 2;
    const away = edge(angle);
    const profile: [number, number][] = [[away + 0.2, WALL - 0.4], [away * 0.97, WALL + 9], [(away * 0.6 + RINGS[0][0] * METERS * 0.4), ROOF - 1.5], ...RINGS.map(([radius, up]): [number, number] => [radius * METERS, up * METERS])];
    return profile.map(([radius, up]) => [Math.cos(angle) * radius, up, Math.sin(angle) * radius]);
  });
  const high = rows[0].length;
  const indices: number[] = [];
  for (let column = 0; column < COLUMNS_AROUND; column++) for (let row = 0; row < high - 1; row++) {
    const at = column * high + row;
    indices.push(at, at + high, at + 1, at + 1, at + high, at + high + 1);
  }
  const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(rows.flat(2)), 3)).setIndex(indices);
  return soften(geometry.toNonIndexed(), 0.8);
}

/** A frame of beams with planks and a narrow roof with snow in front of a wall */
function timber(width: number, random: () => number): Record<"beams" | "planks" | "tiles" | "snow" | "ice", BufferGeometry> {
  const [posts, bays] = [width / 2 - 2.2, Math.round(width / 5)];
  const brace = (from: [number, number], to: [number, number], thick: number) => {
    const [x, y] = [to[0] - from[0], to[1] - from[1]];
    return box(Math.hypot(x, y), thick, thick).rotateZ(Math.atan2(y, x)).translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 1.9);
  };
  const eave = (part: BufferGeometry) => part.rotateX(0.42).translate(0, 38.6, 2.6);
  return {
    beams: join(
      ...both((side) => join(...both((edge) => box(0.7, 35, 0.8).translate(side * posts + edge * 2.1, 17.5, 3.1)), box(6, 1, 4.4).translate(side * posts, 35.4, 1.5), box(5.4, 1.4, 4).translate(side * posts, 0.7, 1.5))),
      box(width - 4, 1.2, 1.3).translate(0, 24.6, 1.9), box(width - 4, 1, 1.5).translate(0, 29.4, 2), box(width - 4, 1, 1.8).translate(0, 35.6, 2.1),
      ...both((side) => brace([side * (posts - 2), 13.5], [side * width * 0.16, 24.4], 1.1)), ...both((side) => brace([side * (posts - 2), 19.5], [side * (posts - 8.5), 24.4], 0.7)),
      ...Array.from({ length: bays - 1 }, (_, index) => box(0.7, 4.4, 0.7).translate(((index + 1) / bays - 0.5) * (width - 6), 27, 2)),
    ),
    planks: join(...both((side) => box(4, 35, 2.6).translate(side * posts, 17.5, 1.5)), ...[25.6, 27, 28.4].map((up) => box(width - 5, 1.25, 0.5).translate(0, up, 1.4)), box(width - 5, 6, 0.5).translate(0, 32.4, 1.3)),
    tiles: join(
      eave(box(width + 1, 0.35, 6.6)), ...Array.from({ length: Math.round(width / 1.5) }, (_, index, all = Math.round(width / 1.5)) => eave(rod(0.26, 0.26, 6.8, 5).rotateX(Math.PI / 2).translate(((index + 0.5) / all - 0.5) * width, 0.25, 0))),
      /* a band of diamonds below it */
      ...Array.from({ length: Math.round(width / 2.4) }, (_, index, all = Math.round(width / 2.4)) => join(...[31.2, 33.6].map((up) => box(1.35, 1.35, 0.3).rotateZ(Math.PI / 4).translate(((index + 0.5) / all - 0.5) * (width - 7), up, 1.6)))),
    ),
    snow: join(...Array.from({ length: Math.round(width / 5) }, () => {
      const wide = 3 + random() * 7;
      return eave(boulder(wide, 0.9, 2.2 + random() * 3, Math.floor(random() * 1e5), 0.3, 2, 0.4).translate((random() - 0.5) * (width - wide), 0.45, (random() - 0.5) * 2));
    })),
    ice: join(...Array.from({ length: 5 }, () => icicles(1.6, 5, 4.6, random).translate((random() - 0.5) * (width - 8), 37.3, 5.4))),
  };
}

/** Of the kodans, 5 meters wide, with a cornice */
const pedestal = (): BufferGeometry => join(box(5, 1, 5).translate(0, 0.5, 0), box(3.7, 9, 3.7).translate(0, 5, 0), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0.9, 8.6, 0.9).translate(x * 1.7, 5, z * 1.7))), box(4.6, 0.8, 4.6).translate(0, 9.4, 0), box(5.2, 1.2, 5.2).translate(0, 10.4, 0));
/** A pointed niche with a raven in it, as high as 1 meter for each of its units */
const shrine = (): BufferGeometry => join(
  box(4.6, 0.8, 3.4).translate(0, 0.4, 0), box(4, 0.6, 3).translate(0, 1.1, 0), ...both((side) => rod(0.34, 0.3, 4.4, 7).rotateZ(side * 0.02).translate(side * 1.7, 3.4, 0.6)), ...both((side) => rod(0.36, 0.3, 4.1, 7).rotateZ(side * 0.66).translate(side * 0.95, 6.9, 0.6)),
  box(3, 6.4, 0.7).translate(0, 4.2, -0.9), cone(1.1, 3, 5).scale(1, 1, 0.8).translate(0, 3, 0.2), ball(0.75, 2).translate(0, 4.6, 0.3), cone(0.3, 1.1, 5).rotateX(1.7).translate(0, 4.6, 1.3),
);
const bowlStand = (): BufferGeometry => join(turned([[1.3, 0], [1.4, 0.4], [0.7, 0.8], [0.55, 2.2], [1.1, 3], [1.55, 3.4], [1.65, 4.4], [1.45, 4.4], [1.2, 3.7], [0, 3.6]], 10), ring(1.66, 0.12).rotateX(Math.PI / 2).translate(0, 4.4, 0));
/** Rhombs above each other on a stand, with a bowl at the top */
const lampPole = (): BufferGeometry => join(
  box(2.6, 1, 2.6).translate(0, 0.5, 0), rod(0.3, 0.3, 11, 7).translate(0, 6, 0), ...[[2.9, 1.7], [5.7, 2.2], [8.3, 1.2]].map(([up, size]) => join(...[0, 1, 2, 3].map((side) => box(size, 0.4, 0.55).translate(0, size / 2, 0).rotateZ((side * Math.PI) / 2))).rotateZ(Math.PI / 4).translate(0, up, 0)),
  turned([[0.4, 10.4], [0.9, 11.4], [1, 12.2], [0.85, 12.2], [0, 11.8]], 8),
);

/** As high as three players: a waisted stand with gold ribs, and a wide bowl with spikes on its rim */
function torch(): Record<"iron" | "gold" | "embers", BufferGeometry> {
  const [top, rim] = [6.2, 2.1];
  const spikes = Array.from({ length: 26 }, (_, index) => join(rod(0.03, 0.03, 0.6, 4).translate(0, top + 0.25, 0), cone(0.07, 0.2, 4).translate(0, top + 0.62, 0)).translate(rim, 0, 0).rotateY((index / 26) * Math.PI * 2));
  const ribs = Array.from({ length: 4 }, (_, index) => tube([[0.95, 0.2, 0.95], [0.72, 1.4, 0.72], [0.62, 2.6, 0.62], [0.8, 3.7, 0.8], [1.2, 4.7, 1.2]], [0.13, 0.1, 0.1, 0.1, 0.13], 5).rotateY((index * Math.PI) / 2));
  return {
    iron: join(box(2.3, 0.4, 2.3).translate(0, 0.2, 0), rod(0.75, 0.55, 4.4, 8).translate(0, 2.4, 0), turned([[0.6, 4.2], [1.3, 4.9], [2, 5.7], [rim, top], [1.95, top], [1.6, 5.8], [0, 5.5]], 20), ...spikes),
    gold: join(...ribs, ring(rim, 0.09).rotateX(Math.PI / 2).translate(0, top - 0.12, 0), ring(1.35, 0.07).rotateX(Math.PI / 2).translate(0, 4.95, 0), ...[0, 1, 2, 3].map((side) => box(1.7, 0.14, 0.14).translate(0, 2.6, 0.85).rotateY((side * Math.PI) / 2))),
    embers: join(...Array.from({ length: 34 }, (_, index) => { const [angle, away] = [index * 2.4, Math.sqrt(index / 34) * 1.6]; return boulder(0.6, 0.45, 0.6, 60 + index, 0.3, 1).translate(Math.cos(angle) * away, 5.85 - away * 0.06, Math.sin(angle) * away); })),
  };
}

/** Torn strips of cloth on a rope that hangs through */
function banner({ at, length, high, low, turn }: (typeof BANNERS)[number], random: () => number): BufferGeometry {
  const positions: number[] = [];
  const count = Math.round((length * METERS) / 1.1);
  const step = (length * METERS) / count;
  const [dirX, dirZ] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  const on = (part: number, down: number, out: number) => [at[0] * METERS + dirX * (part - 0.5) * length * METERS - dirZ * out, (low + (high - low) * ((part - 0.5) * 2) ** 2) * METERS - down, at[1] * METERS + dirZ * (part - 0.5) * length * METERS + dirX * out];
  for (let index = 0; index < count; index++) {
    /* some of them have fallen off */
    if (random() < 0.12) continue;
    const [from, to, own, out] = [index / count, (index + 0.96) / count, 1.4 + random() ** 1.6 * 4.6, (random() - 0.5) * 0.8];
    const [a, b, c, d, tip] = [on(from, 0, 0), on(to, 0, 0), on(from, own * (0.55 + random() * 0.3), out), on(to, own * (0.55 + random() * 0.3), out), on(from + ((0.2 + random() * 0.6) * step) / (length * METERS), own, out * 1.5)];
    positions.push(...a, ...c, ...b, ...b, ...c, ...d, ...c, ...tip, ...d);
  }
  const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** The thick roots with legs that lead to the ground */
function trunks(random: () => number): BufferGeometry {
  return join(...TRUNKS.flatMap(({ at, turn, radius, line, legs = 0 }) => {
    const [dirX, dirZ] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
    const on = (along: number, up: number, side = 0): Point => [(at[0] + dirX * along - dirZ * side) * METERS, up * METERS, (at[1] + dirZ * along + dirX * side) * METERS];
    const wide = radius * METERS;
    const body = tube(line.map(([along, up]) => on(along, up, (random() - 0.5) * 60)), line.map((_, index) => wide * (0.8 + random() * 0.35) * (index === line.length - 1 ? 0.72 : 1)), 11);
    const feet = Array.from({ length: legs }, (_, index) => {
      const part = ((index + 0.6) / legs) * (line.length - 1);
      const [from, to] = [line[Math.floor(part)], line[Math.min(line.length - 1, Math.floor(part) + 1)]];
      const [along, up] = [0, 1].map((axis) => from[axis] + (to[axis] - from[axis]) * (part % 1));
      const lean = (random() - 0.5) * 320;
      const side = (random() - 0.5) * 150;
      return tube([on(along, up), on(along + lean * 0.35, up * 0.6, side * 0.7), on(along + lean * 0.75, up * 0.25, side), on(along + lean, -20, side * 1.3)], [wide * 0.5, wide * 0.36, wide * 0.27, wide * 0.24], 7);
    });
    return [body, ...feet];
  }));
}

export function buildRavenHall({ dressing, color }: RavenHall, site: Site, detail: Texture): Parts {
  const random = createRandom(211);
  const center = new Vector3(HALL.x * METERS, site.floor, -HALL.y * METERS);
  const group = new Group();
  const streams: ReturnType<typeof buildStream>[] = [];
  const stone = (own: number, extra: Parameters<typeof addRelief>[1] = {}) => addRelief(new MeshStandardMaterial({ color: own, roughness: 0.95 }), { contrast: 0.7, depth: 0.8, ...extra });
  /** The meshes are where the hall is, so that their corners are near to 0. */
  const add = (geometry: BufferGeometry, material: Material, castsShadow = false) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(center);
    mesh.castShadow = castsShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  const open = <Kind extends Material>(material: Kind) => clearView(material, center);
  const at = ([east, south]: readonly number[], up = 0) => new Vector3(center.x + east * METERS, center.y + up, center.z + south * METERS);
  const facing = ([east, south]: readonly number[]) => new Quaternion().setFromAxisAngle(UP, Math.atan2(-east, -south));
  const standing = (place: Place) => placed(at(place), facing(place));
  const burn = (kind: "fire" | "blaze", own: number, places: Vector3[], [wide, high]: [number, number]) => {
    const stream = buildStream(kind, own, places.flatMap((place) => [0, Math.PI / 2].map((turn) => new Matrix4().compose(place, new Quaternion().setFromAxisAngle(UP, turn), new Vector3(wide, high, 1)))), detail);
    streams.push(stream);
    open(stream.mesh.material as Material);
    group.add(stream.mesh);
  };
  /** In front of the walls, so that it disappears with them */
  const onWall = (geometry: BufferGeometry, material: Material, { foot, turn }: Bay) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(center).add(foot);
    mesh.quaternion.copy(turn);
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  /* smooth plaster */
  const body = hideFromBehind(stone(color, { contrast: 0.5, depth: 0.25, grain: [1, 0.5, 1] }));
  for (const bay of BAYS) onWall(wall(bay.width), body, bay);
  group.add(repeat(pillar(), body, CORNERS.map((corner) => standing(corner))));
  const doors = gate();
  onWall(doors.stone, body, BAYS[0]);
  onWall(doors.door, hideFromBehind(stone(0x39443f)), BAYS[0]);
  onWall(doors.metal, hideFromBehind(stone(0x5a4630)), BAYS[0]);
  add(roof(), hideFromAbove(addRelief(new MeshStandardMaterial({ color, roughness: 0.95, side: DoubleSide }), { contrast: 0.8, depth: 0.8 })));
  if (SHRINES[dressing].length > 0) {
    const [gold, height] = [open(stone(0x5c5138, { contrast: 0.9 })), dressing === "ice" ? 17.6 : 0];
    /* they stand on high plinths where Fraenir is */
    add(join(...SHRINES[dressing].map((place) => shrine().scale(1.05, dressing === "ice" ? 1.2 : 0.75, 1.05).applyQuaternion(facing(place)).translate(place[0] * METERS, height, place[1] * METERS))), gold);
    if (height > 0) add(join(...SHRINES.ice.map((place) => join(box(6.8, 2, 6.8).translate(0, 1, 0), box(4.6, height, 4.6).translate(0, height / 2, 0), box(5.4, 0.8, 5.4).translate(0, height * 0.55, 0), box(6, 1.4, 6).translate(0, height - 1.6, 0), box(6.9, 0.9, 6.9).translate(0, height - 0.4, 0)).applyQuaternion(facing(place)).translate(place[0] * METERS, 0, place[1] * METERS))), open(stone(color)));
  }

  const masses = (places: [...Place, height: number][], profile: typeof COLUMN, wide: number) => places.map(([east, south, height], index) => {
    const radius = wide * (0.75 + height / 2600) * (0.9 + random() * 0.25);
    return iceMass(profile, 300 + index * 7 + profile.length).scale(radius, height * METERS, radius).translate(east * METERS, -0.05, south * METERS);
  });
  if (dressing === "ice") {
    const ice = iceMaterial(0x59757e, 0x0e2a34);
    add(join(...masses(COLUMNS, COLUMN, 9), ...masses(SPIKES, SPIKE, 6.4), ...masses(SPIKES.map(([east, south, height]) => [east * 0.94 + south * 0.07, south * 0.94 - east * 0.07, height * 0.55]), SPIKE, 4)), open(ice), true);
    /* what hangs in the roof */
    const rows = Array.from({ length: 22 }, (_, index) => {
      const [angle, away] = [((index + random() * 0.7) / 22) * Math.PI * 2, index % 5 === 0 ? 27 : 36.2 + random() * 1.6];
      return icicles(7 + random() * 5, 12, 11, random).rotateY(Math.PI / 2 - angle).translate(Math.cos(angle) * away, index % 5 === 0 ? 46 : 43.2, Math.sin(angle) * away);
    });
    const high = HANGING.map(([east, south, low], index) => iceMass(SPIKE, 400 + index).rotateX(Math.PI).scale(6.5, 52 - low * METERS * 0.62, 6.5).translate(east * METERS, 52, south * METERS));
    add(join(...rows, ...high), hideFromAbove(iceMaterial(0x6f8b95, 0x12323e)));
  }

  if (dressing === "timber") {
    const materials = {
      beams: hideFromBehind(stone(0x68737a, { grain: [0.5, 1, 1] })), planks: hideFromBehind(stone(0x5f3a30, { grain: [0.4, 1.4, 1], contrast: 0.9 })), tiles: hideFromBehind(stone(0x55382e)),
      snow: hideFromBehind(new MeshStandardMaterial({ color: 0xaebac2, roughness: 1 })), ice: hideFromBehind(iceMaterial(0x8fb0bd, 0x1c4450)),
    };
    for (const bay of BAYS.slice(1)) {
      const frame = timber(bay.width, random);
      for (const part of ["beams", "planks", "tiles", "snow", "ice"] as const) onWall(frame[part], materials[part], bay);
    }
    add(join(...masses(KODAN_ICE, COLUMN, 8.5), ...masses(KODAN_SPIKES, SPIKE, 5.4)), open(iceMaterial(0x647b80, 0x0e2830)), true);
    const teal = open(stone(0x4a5a5a));
    add(join(...PEDESTALS.map((place) => pedestal().applyQuaternion(facing(place)).translate(place[0] * METERS, 0, place[1] * METERS))), teal, true);
    add(join(...PEDESTALS.filter((_, index) => index % 2 === 0).map((place) => shrine().scale(1, 0.95, 1).applyQuaternion(facing(place)).translate(place[0] * METERS, 11, place[1] * METERS))), open(stone(0x6b5d3c)));
    const bowls = PEDESTALS.map(([east, south]): Place => { const near = 1 - 145 / Math.hypot(east, south); return [east * near, south * near]; });
    const iron = open(new MeshStandardMaterial({ color: 0x2c2927, roughness: 0.65, metalness: 0.5 }));
    add(join(...bowls.map((place) => bowlStand().translate(place[0] * METERS, 0, place[1] * METERS)), ...LAMPS.map((place) => lampPole().applyQuaternion(facing(place)).translate(place[0] * METERS, 0, place[1] * METERS))), iron, true);
    burn("fire", 0x9a5cff, bowls.map((place) => at(place, 4)), [3.6, 4.4]);
    burn("fire", 0xffb23c, LAMPS.map((place) => at(place, 12)), [2, 3.4]);
    for (const place of LAMPS) {
      const light = new PointLight(0xffb45c, 130, 34, 1.7);
      light.position.copy(at([place[0] * 0.95, place[1] * 0.95], 12.5));
      group.add(light);
    }
    for (const isRed of [true, false]) add(join(...BANNERS.filter((own) => own.isRed === isRed).map((own) => banner(own, random))), hideFromAbove(new MeshStandardMaterial({ color: isRed ? 0x7e2c1e : 0x28465c, roughness: 1, side: DoubleSide })));
  }

  if (dressing === "roots") {
    const bark = (hide: <Kind extends Material>(material: Kind) => Kind) => hide(stone(0x857d6c, { contrast: 1.1, grain: [1, 0.6, 1] }));
    add(trunks(random), bark(open), true);
    add(join(tube(FALLEN, [1.9, 3, 3.3, 2.8, 2], 11), ...[1, 2, 3].map((index) => tube([FALLEN[index], [FALLEN[index][0] + 2, FALLEN[index][1] - 4, FALLEN[index][2] + 1.5], [FALLEN[index][0] + 1, FALLEN[index][1] - 8, FALLEN[index][2] + 3]], [0.9, 0.5, 0.12], 6))), bark(hideFromAbove));
    const curtains: Matrix4[] = [];
    BAYS.forEach(({ foot, turn, width }, index) => {
      for (let count = index === 0 ? 2 : 8; count > 0; count--) {
        const place = new Vector3((random() - 0.5) * (width - 4), 26 + random() * 19, 0.7 + random() * 1.2).applyQuaternion(turn).add(foot).add(center);
        curtains.push(placed(place, turn, 1.8 + random() * 1.5, 2.2 + random() * 2.2));
      }
    });
    /* from the rings of the roof */
    for (let index = 0; index < 18; index++) {
      const angle = ((index + random() * 0.6) / 18) * Math.PI * 2;
      const place: Place = [Math.cos(angle) * 1420, Math.sin(angle) * 1420];
      curtains.push(placed(at(place, 43), facing(place), 1.3 + random() * 0.8, 1.4 + random() * 1.8));
    }
    const leaves = hideFromBehind(new MeshStandardMaterial({ color: 0x6d6a2c, roughness: 0.9, vertexColors: true, side: DoubleSide }));
    for (const variant of [0, 1, 2]) group.add(repeat(vine(random), leaves, curtains.filter((_, index) => index % 3 === variant)));
    const parts = torch();
    const stands = TORCHES.map((place) => standing(place));
    group.add(repeat(parts.iron, open(new MeshStandardMaterial({ color: 0x343433, roughness: 0.6, metalness: 0.5 })), stands, true), repeat(parts.gold, open(new MeshStandardMaterial({ color: 0x8f6a30, roughness: 0.45, metalness: 0.6, emissive: 0x4a2c08, emissiveIntensity: 0.6 })), stands));
    /* The log does not say whether a torch burns, only when it goes out. So there are embers in it and no flame. */
    group.add(repeat(parts.embers, open(new MeshStandardMaterial({ color: 0x1a1210, emissive: 0x9a3408, emissiveIntensity: 0.55, roughness: 1 })), stands));
  }
  return { object: group, update: (time) => streams.forEach((stream) => stream.update(time / 1000)) };
}
