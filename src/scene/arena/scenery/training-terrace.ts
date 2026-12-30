/* The terrace of the asura in the training area: round platforms of old stone with stairs between them, a console with screens, a forge, and holograms. The places are those of the game, in inches to the east and south of the middle of the cavern. */
import { Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { kittyShape } from "../../actors/bosses/kitty-golem.ts";
import { ball, bowl, box, join, plate, ring, rod, tinted, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { facingCenter, UP } from "./tools.ts";

export interface TrainingTerrace {
  kind: "training-terrace";
  /** Of the cavern, in the game */
  middle: { x: number; y: number };
}

type Place = [east: number, south: number];
type High = [east: number, south: number, up: number];

const round = (east: number, south: number, radius: number, top: number): { edge: Place[]; top: number } => ({
  top, edge: Array.from({ length: 72 }, (_, index) => [east + Math.cos((index / 36) * Math.PI) * radius, south + Math.sin((index / 36) * Math.PI) * radius]),
});
/** With the console, in the north, with the tables, and two that are higher up */
const LEVELS: { edge: Place[]; top: number }[] = [
  round(611, -1359, 373, 17), round(745, -1670, 373, 106), round(1676, -706, 458, 107), round(1912, -1308, 408, 240), round(2187, -962, 378, 330),
  /* what fills the gaps between them */
  { top: 17, edge: [[350, -1250], [550, -1040], [750, -985], [900, -985], [1020, -930], [1120, -850], [1190, -730], [1220, -820], [1290, -970], [1360, -1090], [1290, -1210], [1150, -1330], [900, -1365], [650, -1365]] },
  { top: 106, edge: [[480, -1400], [640, -1365], [900, -1365], [1150, -1330], [1290, -1210], [1360, -1090], [1420, -1090], [1500, -1270], [1560, -1500], [1650, -1760], [1400, -1830], [1100, -1900], [700, -1950]] },
];
/** Each height once */
export const TERRACE_TOPS = [17, 107, 240, 330];
const STAIRS: { from: High; to: High; width: number }[] = [
  { from: [905, -628, -75], to: [1240, -682, 107], width: 170 }, { from: [250, -1690, 0], to: [450, -1760, 106], width: 170 },
  { from: [1440, -1330, 106], to: [1640, -1740, 240], width: 150 }, { from: [1890, -1505, 240], to: [2180, -1330, 330], width: 170 },
];
/** Where the ground below the terrace is at the deepest place */
const FOOT = -130;
/** Of the stones on the floor, those on the edge and those in the walls, in inches */
const [TILE, RIM, COURSE] = [62, 50, 38];
const STEP = 9.5;

function isInside(edge: Place[], east: number, south: number): boolean {
  return edge.reduce((inside, [x, y], index) => {
    const [fromX, fromY] = edge[(index + edge.length - 1) % edge.length];
    return y > south !== fromY > south && east < ((fromX - x) * (south - y)) / (fromY - y) + x ? !inside : inside;
  }, false);
}

/** How high the stones of the platforms are at a place, or nothing beside them */
const platformAt = (east: number, south: number): number | undefined =>
  LEVELS.reduce<number | undefined>((highest, { edge, top }) => (top > (highest ?? -Infinity) && isInside(edge, east, south) ? top : highest), undefined);

/** The same with the stairs, which are straight here */
export function terraceAt(east: number, south: number): number | undefined {
  const heights = STAIRS.flatMap(({ from, to, width }) => {
    const [alongX, alongY] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(alongX, alongY);
    const part = ((east - from[0]) * alongX + (south - from[1]) * alongY) / length ** 2;
    const aside = ((east - from[0]) * alongY - (south - from[1]) * alongX) / length;
    return part >= 0 && part <= 1 && Math.abs(aside) <= width / 2 ? [from[2] + (to[2] - from[2]) * part] : [];
  });
  const platform = platformAt(east, south);
  if (platform !== undefined) heights.push(platform);
  return heights.length > 0 ? Math.max(...heights) : undefined;
}

interface Stone { at: High; size: [long: number, high: number, deep: number]; turn: number; shade: number }

/** All stones that are visible: tiles, a rim where it goes down, and walls below that */
function stones(): Stone[] {
  const random = createRandom(1154);
  const list: Stone[] = [];
  for (let south = -2080; south < -230; south += TILE) {
    let east = 220 + random() * 60;
    while (east < 2600) {
      const long = 52 + random() * 56;
      const middle: Place = [east + long / 2, south + TILE / 2];
      const top = platformAt(...middle);
      const corners = [[east, south], [east + long, south], [east, south + TILE], [east + long, south + TILE]].map(([x, y]) => platformAt(x, y));
      if (top !== undefined && corners.filter((corner) => corner === top).length >= 3) list.push({ at: [...middle, top - 12 + random() * 1.6], size: [long - 3, 24, TILE - 3], turn: (random() - 0.5) * 0.02, shade: random() });
      east += long;
    }
  }
  for (const { edge, top } of LEVELS) {
    edge.forEach((from, index) => {
      const to = edge[(index + 1) % edge.length];
      const [alongX, alongY] = [to[0] - from[0], to[1] - from[1]];
      const length = Math.hypot(alongX, alongY);
      const pieces = Math.max(1, Math.round(length / 76));
      const side = isInside(edge, (from[0] + to[0]) / 2 + (alongY / length) * 4, (from[1] + to[1]) / 2 - (alongX / length) * 4) ? -1 : 1;
      const [outX, outY] = [(side * alongY) / length, (-side * alongX) / length];
      for (let piece = 0; piece < pieces; piece++) {
        /** Along the edge in parts of a piece, and so many inches inside of it */
        const at = (along: number, inwards: number): Place => [from[0] + (alongX * (piece + along)) / pieces - outX * inwards, from[1] + (alongY * (piece + along)) / pieces - outY * inwards];
        if (platformAt(...at(0.5, 12)) !== top) continue;
        const outside = platformAt(...at(0.5, -14)) ?? FOOT;
        if (outside >= top) continue;
        const [turn, long] = [-Math.atan2(alongY, alongX), length / pieces];
        list.push({ at: [...at(0.5, RIM / 2 - 7), top - 8 + random() * 2], size: [long + 1, 26, RIM], turn, shade: 0.72 + random() * 0.28 });
        for (let up = top - 21, row = 0; up > outside; up -= COURSE, row++) {
          const high = Math.min(COURSE, up - outside + 8);
          /* every second row is moved by half a stone */
          for (const half of [0, 0.5]) list.push({ at: [...at(half + (row % 2) * 0.25, 17 + random() * 5), up - high / 2], size: [long * 0.5 - 1.5, high - 2, 48], turn, shade: random() * 0.75 });
        }
      }
    });
  }
  for (const { from, to, width } of STAIRS) {
    const [alongX, alongY, rise] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const [length, count] = [Math.hypot(alongX, alongY), Math.round(rise / STEP)];
    const turn = -Math.atan2(alongY, alongX);
    const place = (part: number, aside: number, up: number): High => [from[0] + alongX * part + (alongY / length) * aside, from[1] + alongY * part - (alongX / length) * aside, up];
    for (let step = 0; step < count; step++) {
      const [part, top] = [(step + 0.5) / count, from[2] + ((step + 1) / count) * rise];
      list.push({ at: place(part, 0, top - 30), size: [length / count + 1, 60, width - 30], turn, shade: 0.55 + random() * 0.3 });
      /* a low wall on both sides */
      if (step % 4 === 0) for (const side of [-1, 1]) list.push({ at: place(Math.min(0.98, part + 1.5 / count), (side * width) / 2, top - 62 + random() * 3), size: [(length / count) * 4 - 1.5, 170, 34], turn, shade: 0.6 + random() * 0.3 });
    }
  }
  return list;
}

/** All corners in one color */
const dyed = (color: number, ...parts: BufferGeometry[]): BufferGeometry => tinted(join(...parts), () => [0, [[0, color]]]);
/** Moves something that stands on the origin to its place, turned around itself */
const put = (geometry: BufferGeometry, [east, south, up]: High, turn = 0): BufferGeometry => geometry.rotateY(turn).translate(east, up, south);

const [WOOD, DARK_WOOD, IRON, BRASS, STONE, CLOTH] = [0x5a4430, 0x3a2b20, 0x2b2a2c, 0x7d6230, 0x6a675a, 0x9a7f5a];
const [TEAL, LILAC, BLUE] = [0x4fd0d8, 0xb9a8ff, 0x2a6cff];

function crate(size: number): BufferGeometry {
  const [half, bar] = [size / 2, size * 0.1];
  const beams = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [box(size, bar, bar).translate(0, half + a * half, b * half), box(bar, bar, size).translate(b * half, half + a * half, 0), box(bar, size, bar).translate(a * half, half, b * half)]));
  return join(dyed(WOOD, box(size * 0.96, size * 0.96, size * 0.96).translate(0, half, 0)), dyed(DARK_WOOD, ...beams));
}

function table(width: number, depth: number, height: number): BufferGeometry {
  return join(dyed(DARK_WOOD, box(width, 5, depth).translate(0, height, 0), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => rod(3, 4, height, 5).translate(x * width * 0.42, height / 2, z * depth * 0.4)))), dyed(CLOTH, box(width * 0.3, 2, depth * 0.4).rotateY(0.3).translate(width * 0.1, height + 3.5, 0)));
}

const chair = (): BufferGeometry => dyed(WOOD, box(24, 4, 24).translate(0, 22, 0), box(24, 30, 3).translate(0, 40, -11), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(3, 22, 3).translate(x * 10, 11, z * 10))));

/** Two chairs at a table on a rug */
const seats = (at: High, turn: number): BufferGeometry => put(join(
  dyed(CLOTH, box(170, 2, 130).translate(0, 2, 0)), table(62, 46, 34), chair().translate(0, 0, -44), chair().rotateY(2.8).translate(12, 0, 46), chair().rotateY(-1.4).translate(58, 0, 6),
), at, turn);

/** A flat screen with its picture, facing the south: a frame, and lines that shine */
function screen(width: number, height: number, seed: number): [frame: BufferGeometry, lines: BufferGeometry] {
  const random = createRandom(seed);
  const [x, y] = [width / 2, height / 2];
  const lines = [box(width * 0.9, 1.2, 1).translate(0, y * 0.88, 0), box(width * 0.9, 1.2, 1).translate(0, -y * 0.88, 0), box(1.2, height * 0.88, 1).translate(x * 0.9, 0, 0), box(1.2, height * 0.88, 1).translate(-x * 0.9, 0, 0)];
  for (let index = 0; index < 4; index++) lines.push(ring(height * (0.1 + random() * 0.24), 0.8, 1.5 + random() * 4).rotateZ(random() * 6).translate((random() - 0.5) * width * 0.42, (random() - 0.5) * height * 0.3, 0));
  for (let index = 0; index < 5; index++) lines.push(box(width * (0.1 + random() * 0.2), 1.6, 1).translate((random() - 0.5) * width * 0.6, (random() - 0.5) * height * 0.7, 0));
  return [join(dyed(0x0b2a30, box(width, height, 3)), dyed(0x46524e, box(5, height + 14, 6).translate(-x, -4, -2), box(5, height + 14, 6).translate(x, -4, -2))), dyed(TEAL, ...lines).translate(0, 0, 2.5)];
}

/** A gear around the z axis */
function gear(radius: number, teeth: number): BufferGeometry {
  const deep = radius * 0.24;
  return join(ring(radius * 0.84, deep / 2).scale(1, 1, 0.8), ...Array.from({ length: teeth }, (_, tooth) => box(radius * 0.26, radius * 0.24, deep * 0.8).translate(radius * 1.02, 0, 0).rotateZ((tooth / teeth) * Math.PI * 2)), ...[0, 1, 2].map((spoke) => box(radius * 1.6, radius * 0.09, deep * 0.5).rotateZ((spoke / 3) * Math.PI)));
}

/** Everything of wood, metal and stone, and all that shines */
function furniture(): [solid: BufferGeometry, shining: BufferGeometry] {
  const random = createRandom(31);
  const solid: BufferGeometry[] = [];
  const shining: BufferGeometry[] = [];
  /* the console: a dark frame with four corners, and a bar in its middle */
  const corners: Place[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  solid.push(put(join(
    dyed(IRON, ...[0, 1, 2, 3].map((side) => box(230, 12, 46).translate(0, 8, 98).rotateY((side * Math.PI) / 2)), ...corners.map(([x, z]) => box(66, 26, 66).rotateY(Math.PI / 4).translate(x * 104, 12, z * 104))),
    dyed(0x4d5a55, rod(13, 13, 150, 10).rotateZ(Math.PI / 2).translate(0, 38, 0), rod(19, 19, 18, 10).rotateZ(Math.PI / 2).translate(-74, 38, 0), rod(19, 19, 18, 10).rotateZ(Math.PI / 2).translate(74, 38, 0), box(12, 36, 26).translate(-52, 18, 0), box(12, 36, 26).translate(52, 18, 0)),
  ), [782, -1185, 17]));
  shining.push(put(join(dyed(0xd9d0ff, box(118, 3, 118).rotateY(Math.PI / 4).translate(0, 3, 0)), dyed(0xe8ecff, ...corners.map(([x, z]) => ring(15, 1.6).rotateX(Math.PI / 2).translate(x * 104, 26, z * 104)))), [782, -1185, 17]));
  /* the large screen has eight corners, with a desk below it */
  const eight = Array.from({ length: 8 }, (_, index) => ((index + 0.5) / 8) * Math.PI * 2);
  solid.push(put(join(
    dyed(BRASS, ...eight.map((angle) => box(98, 11, 13).translate(0, 118, 0).rotateZ(angle + Math.PI / 8))),
    dyed(DARK_WOOD, box(170, 46, 44).translate(0, -128, 20), box(176, 8, 60).rotateX(0.3).translate(0, -102, 26)), dyed(BRASS, box(178, 6, 6).translate(0, -92, 0), box(178, 6, 6).translate(0, -150, 44)),
  ), [790, -1345, 175]));
  shining.push(put(dyed(LILAC, ...Array.from({ length: 24 }, (_, index) => box(9, 3, 7).rotateX(0.3).translate(((index % 12) - 5.5) * 13, -97 + (index < 12 ? 3 : 0), 24 + (index < 12 ? -8 : 8)))), [790, -1345, 175]));
  for (const [east, south, up, width, height, turn] of [[593, -1381, 165, 106, 104, 0.35], [500, -1330, 160, 48, 96, 0.8], [1091, -1330, 180, 120, 147, -0.25], [1190, -1290, 175, 60, 48, -0.4], [1190, -1290, 118, 52, 40, -0.4], [985, -1345, 130, 56, 44, -0.1], [985, -1345, 82, 60, 34, -0.1]] as const) {
    const [frame, lines] = screen(width, height, Math.round(east + up));
    solid.push(put(frame, [east, south, up], turn));
    shining.push(put(lines, [east, south, up], turn));
  }
  for (const [east, south] of [[415, -1375], [550, -1285], [1095, -1155]]) {
    solid.push(put(dyed(IRON, rod(30, 26, 32, 8).translate(0, 16, 0)), [east, south, 17]));
    shining.push(put(dyed(LILAC, rod(25, 25, 14, 8).translate(0, 39, 0)), [east, south, 17]));
  }
  /* the forge: a dome of iron with ribs of brass, and its fire */
  const facing = 0.35;
  solid.push(put(join(
    dyed(0x353036, bowl(128).scale(1, 1.2, 1)), dyed(BRASS, ...[-0.8, 0, 0.8].map((angle) => ring(130, 5, Math.PI).scale(1, 1.2, 1).rotateY(angle)), ring(128, 6).rotateX(Math.PI / 2).translate(0, 6, 0)),
    dyed(STONE, box(150, 34, 60).translate(0, 17, 106)), dyed(BRASS, ring(56, 7, Math.PI).translate(0, 40, 118)), dyed(0x241a18, box(100, 62, 30).translate(0, 60, 104)),
  ), [1430, -1800, 106], facing));
  shining.push(put(dyed(0xff7a22, box(84, 10, 8).translate(0, 42, 121), box(60, 12, 8).translate(0, 54, 121), ...[-30, -10, 10, 30].map((x) => box(9, 16, 4).translate(x, 18, 137))), [1430, -1800, 106], facing));
  /* crates, barrels and shelves */
  for (const [east, south, up, size] of [[575, -1870, 0, 74], [655, -1885, 0, 80], [742, -1895, 0, 78], [828, -1885, 0, 70], [612, -1880, 78, 66], [700, -1890, 82, 70], [785, -1890, 80, 60], [560, -1795, 0, 60], [680, -1890, 152, 54]]) solid.push(put(crate(size), [east, south, 106 + up], (random() - 0.5) * 0.5));
  for (const [east, south, up, size] of [[1660, -1610, 240, 52], [1722, -1625, 240, 46], [1690, -1615, 290, 40], [2090, -1280, 330, 44], [1330, -520, 107, 50]]) solid.push(put(crate(size), [east, south, up], (random() - 0.5) * 0.6));
  const barrel = () => join(dyed(WOOD, turned([[0, 0], [16, 0], [21, 24], [16, 48], [0, 48]], 10)), dyed(IRON, ring(19, 1.6).rotateX(Math.PI / 2).translate(0, 11, 0), ring(19, 1.6).rotateX(Math.PI / 2).translate(0, 37, 0)));
  for (const [east, south, up] of [[1290, -1690, 106], [1335, -1665, 106], [1265, -1640, 106], [1330, -1010, 107], [1385, -1030, 107], [2010, -500, 107]]) solid.push(put(barrel(), [east, south, up]));
  for (const [east, south, turn] of [[1600, -345, 3.0], [1715, -350, 3.25], [1830, -385, 3.55]]) solid.push(put(join(
    dyed(WOOD, ...[-1, 1].map((side) => box(10, 118, 26).translate(side * 48, 59, 0)), ...[16, 56, 96].map((up) => box(100, 6, 26).translate(0, up, 0))),
    dyed(CLOTH, ...Array.from({ length: 11 }, (_, index) => box(9 + random() * 9, 12 + random() * 14, 16).translate((random() - 0.5) * 78, 28 + (index % 2) * 40, 0))),
  ), [east, south, 107], turn));
  /* the workbench along the wall with its embers, and a bowl of fire */
  solid.push(put(join(table(210, 44, 36), dyed(IRON, box(24, 14, 18).translate(-50, 45, 0), rod(5, 5, 30, 6).rotateZ(1.2).translate(40, 44, 6))), [1815, -775, 107], -0.95));
  shining.push(put(dyed(0xff6a1c, ...Array.from({ length: 7 }, () => box(9, 5, 8).rotateY(random() * 3).translate(random() * 80, 41, (random() - 0.5) * 26))), [1815, -775, 107], -0.95));
  solid.push(put(join(dyed(STONE, box(92, 40, 92).translate(0, 20, 0)), dyed(IRON, turned([[20, 40], [46, 58], [40, 58], [0, 48]], 12))), [1940, -580, 107], 0.3));
  shining.push(put(dyed(0xff8a2a, rod(36, 36, 4, 12).translate(0, 55, 0)), [1940, -580, 107]));
  solid.push(seats([1430, -850, 107], 0.2), seats([1510, -540, 107], 1.1));
  /* the curved table with drafts on it */
  solid.push(put(join(dyed(DARK_WOOD, plate(Array.from({ length: 20 }, (_, index) => {
    const [angle, radius] = [((index < 10 ? index : 19 - index) / 9) * 2.2, index < 10 ? 130 : 62];
    return [Math.cos(angle) * radius, Math.sin(angle) * radius] as [number, number];
  }), 5).rotateX(-Math.PI / 2).translate(0, 38, 0), ...[0.1, 1.1, 2.1].map((angle) => rod(5, 6, 38, 6).translate(Math.cos(angle) * 96, 19, -Math.sin(angle) * 96))), dyed(0xb59a62, ...[0.4, 1.1, 1.8].map((angle) => box(44, 1.5, 30).rotateY(angle).translate(Math.cos(angle) * 96, 43, -Math.sin(angle) * 96)))), [1650, -1240, 240], 1.4));
  /* the emblem below the hologram */
  solid.push(put(join(dyed(IRON, rod(84, 80, 8, 24).translate(0, 4, 0)), dyed(BRASS, ring(70, 3).rotateX(Math.PI / 2).translate(0, 9, 0), ring(34, 2.5).rotateX(Math.PI / 2).translate(0, 9, 0))), [2058, -995, 330]));
  return [join(...solid), join(...shining)];
}

export function buildTrainingTerrace({ middle }: TrainingTerrace, site: Site, detail: Texture): Parts {
  /* everything in it is in inches */
  const group = new Group();
  group.position.set(middle.x * METERS, site.floor, -middle.y * METERS);
  group.scale.setScalar(METERS);
  const add = <Kind extends Mesh>(mesh: Kind, [east, south, up]: High = [0, 0, 0], castsShadow = true): Kind => {
    mesh.position.set(east, up, south);
    mesh.castShadow = mesh.receiveShadow = castsShadow;
    group.add(mesh);
    return mesh;
  };

  const all = stones();
  const masonry = add(new InstancedMesh(box(1, 1, 1), addRelief(new MeshStandardMaterial({ roughness: 0.96 }), { contrast: 1.1, depth: 1.2, cover: { color: 0x565a34, amount: 0.05, size: 2.4 } }), all.length));
  const [dark, light, color] = [new Color(0x4f4b42), new Color(0x857e6c), new Color()];
  const matrix = new Matrix4();
  all.forEach(({ at: [east, south, up], size, turn, shade }, index) => {
    masonry.setMatrixAt(index, matrix.compose(new Vector3(east, up, south), new Quaternion().setFromAxisAngle(UP, turn), new Vector3(...size)));
    masonry.setColorAt(index, color.copy(dark).lerp(light, shade));
  });
  /* the mortar, a bit lower than the stones */
  const mortar = new MeshStandardMaterial({ color: 0x4a4128, roughness: 1 });
  for (const { edge, top } of LEVELS) add(new Mesh(plate(edge.map(([east, south]) => [east, -south]), top - FOOT - 6, 0.01).rotateX(-Math.PI / 2).translate(0, FOOT + (top - FOOT - 6) / 2, 0), mortar));

  const [solid, shining] = furniture();
  add(new Mesh(solid, addRelief(new MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.1, side: DoubleSide }), { contrast: 0.7 })));
  add(new Mesh(shining, new MeshBasicMaterial({ vertexColors: true })), undefined, false);

  const hologram = (tint: number, opacity: number) => new MeshBasicMaterial({ color: tint, transparent: true, opacity, depthWrite: false, side: DoubleSide });
  add(new Mesh(rod(108, 108, 1, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2), hologram(0xa8b85a, 0.2)), [790, -1345, 175], false);
  const blue = hologram(BLUE, 0.72);
  const gears = ([[90, 14, 0, 0, 1], [58, 9, 122, -72, -1.55], [46, 8, -118, 46, -1.95]] as const).map(([radius, teeth, x, y, speed]) => ({ speed, mesh: add(new Mesh(gear(radius, teeth), blue), [785 + x, -1344, 378 + y], false) }));
  add(new Mesh(ball(26, 2), hologram(LILAC, 0.6)), [785, -1344, 378], false);
  const kitty = add(new Mesh(kittyShape().scale(41, 41, 41), hologram(LILAC, 0.42)), [415, -1375, 62], false);
  /* blocks of light that turn above the highest platform */
  const random = createRandom(77);
  const rings = ([[180, 30, 105, 0.12], [140, 22, 40, -0.2], [90, 16, 0, 0.31]] as const).map(([radius, count, up, speed]) => {
    const blocks = Array.from({ length: count }, (_, index) => random() < 0.24 ? [] : [tinted(box(20 + random() * 8, 14 + random() * 22, (radius * 5.6) / count).translate(radius + (random() - 0.5) * 16, (random() - 0.5) * 16, 0).rotateY((index / count) * Math.PI * 2), () => [0, [[0, random() < 0.25 ? 0x7fd6f0 : random() < 0.3 ? 0x5a4cf0 : 0x1f62f0]]])]).flat();
    return { speed, mesh: add(new Mesh(join(...blocks), new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8 })), [2058, -995, 460 + up], false) };
  });

  const flames = ([[1470, -1690, 150, 90], [1940, -580, 162, 100]] as const).flatMap(([east, south, up, size]) => [0, Math.PI / 2].map((turn) => new Matrix4().compose(new Vector3(east, up, south), facingCenter(turn), new Vector3(size * 0.7, size, 1))));
  const fire = buildStream("fire", 0xff8a30, flames, detail);
  group.add(fire.mesh);
  const lampAt = (tint: number, [east, south, up]: High, reach: number) => {
    const lamp = new PointLight(tint, 0, reach, 1.6);
    lamp.position.set(east, up, south);
    group.add(lamp);
    return lamp;
  };
  const [forge, holo] = [lampAt(0xff8a40, [1490, -1620, 210], 26), lampAt(0x4a80ff, [2020, -1000, 470], 30)];
  holo.intensity = 60;
  return {
    object: group,
    update: (time) => {
      const seconds = time / 1000;
      fire.update(seconds);
      for (const { mesh, speed } of gears) mesh.rotation.z = seconds * speed * 0.25;
      for (const { mesh, speed } of rings) mesh.rotation.y = seconds * speed;
      kitty.rotation.y = seconds * 0.4;
      forge.intensity = 46 + 6 * Math.sin(time / 130) + 4 * Math.sin(time / 47);
    },
  };
}
