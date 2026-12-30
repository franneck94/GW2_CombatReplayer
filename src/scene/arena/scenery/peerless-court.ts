/*
 * The court of Qadim the Peerless, after the map of the game: a square of golden and blue tiles between lower alleys, a terrace with stairs and
 * a golden dome in the north, turquoise walls with niches and high lattice windows at both sides, and a basin with a fountain in front of a
 * giant round gate in the south.
 */
import { BufferAttribute, BufferGeometry, DoubleSide, ExtrudeGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, PlaneGeometry, Quaternion, RingGeometry, Shape, ShapeGeometry, Vector2, Vector3 } from "three";
import { boulder, box, join, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Land } from "../land.ts";
import { fronds, palm } from "../plants.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { brickMaterial, wrapped } from "./bricks.ts";
import { blueStars, goldenStars, lattice, paleStone, tealBricks } from "./djinn-tiles.ts";
import { flight, gate, tower } from "./palace-parts.ts";
import { clearView, placed, repeat, still, UP } from "./tools.ts";
import { buildVoidCrystals, type Splinter } from "./void-crystals.ts";

export interface PeerlessCourt {
  kind: "peerless-court";
  land: Land;
}

/* All places are inches from the middle of the land to the east and the south, and heights are above the floor. */
type Spot = [east: number, south: number];
type Area = [west: number, north: number, east: number, south: number];
/** The round mosaic, which has its own floor */
export const PEERLESS_DISC = { x: 1632, y: 10078, radius: 2610 };
const DISC = { east: 70, south: -227 };
const COURT: Area = [-3030, -3400, 3170, 2880];
/** Inside of it the tiles are, on its edge is a border of stone. */
const TILES: Area = [-2740, -3020, 2880, 2560];
const TILE = 200;
const [ALLEY, TERRACE, LANDING, BASIN, SOUTH] = [-700, 600, 420, -140, -560];
/** The walls at both sides */
const [WEST, EAST] = [-3850, 4080];
/** The plain walls in the north end where the niches begin. */
const TURN = -700;
const END = 5650;
const ARCADE = { top: 900, windows: 1950, bay: 590 };
const GATE = { at: [70, END] as Spot, up: 480, radius: 1500 };
const FOUNTAIN: Spot = [70, 3898];
/** Fallen from the cliffs, right next to the mosaic: how wide, high and deep */
const FALLEN: [...Spot, up: number, width: number, height: number, depth: number, turn: number][] = [[3500, 480, -240, 1500, 820, 1150, 0.3], [2960, 1080, -60, 1050, 900, 900, 1.1], [2720, 1880, -40, 800, 560, 700, 0.5], [3500, 1300, -350, 700, 500, 500, 2], [2520, 2420, -20, 300, 220, 260, 0.9]];
/** Rock behind the north end, where the measured land has gaps: how wide, high and deep */
const BACKDROP: [...Spot, width: number, height: number, depth: number][] = [
  [-4300, -6300, 2200, 5000, 1700], [-2900, -6500, 2300, 4300, 1700], [-1750, -6400, 1900, 5200, 1700], [350, -6500, 2000, 4800, 1700], [1700, -6400, 2200, 5600, 1700],
  [3400, -5000, 1900, 5000, 1900], [4000, -4350, 1500, 4300, 1500], [5000, -2300, 1500, 4600, 2400], [-5500, -4300, 1500, 4300, 2300], [-5500, -2300, 1500, 3300, 2300],
];
const CRYSTALS: Splinter[] = [
  [[3900, 400, 4300], [2100, -900, 2900], 800], [[5200, -2300, 1500], [3300, -3600, 5600], 1500], [[-1200, -5900, 2600], [900, -4900, 5300], 1200],
  [[-5400, 2700, 2200], [-3300, 4200, 5200], 1300], [[3000, 6500, 900], [2300, 5000, 5200], 1200], [[5600, 3000, 1500], [4700, 1900, 5600], 1400], [[-2600, 6900, 600], [-1500, 6000, 4300], 800],
];

/** Whether the palace is at this place instead of the land */
export function isPeerlessCourt(east: number, south: number): boolean {
  if (south > END + 200) return false;
  if (south > TURN) return east > WEST - 330 && east < EAST + 330;
  if (south > -3430) return east > WEST - 40 && east < EAST + 40;
  return east > -4500 && east < 2480 && south > -5400;
}

/** Tiles on a grid around the disc: the golden ones fill the corners in steps */
function tileField(isGolden: boolean): BufferGeometry {
  const positions: number[] = [];
  const [west, north, east, south] = TILES;
  const [columns, rows] = [Math.round((east - west) / TILE), Math.round((south - north) / TILE)];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const [x, z] = [west + column * TILE, north + row * TILE];
      const [right, down] = [Math.abs(x + TILE / 2 - DISC.east), Math.abs(z + TILE / 2 - DISC.south)];
      if (Math.hypot(right, down) < PEERLESS_DISC.radius - TILE || (Math.hypot(right, down) > PEERLESS_DISC.radius + 60 && Math.min(right, down) > 1050) !== isGolden) continue;
      const corner = (across: number, along: number) => positions.push((x + across * TILE) * METERS, 0, (z + along * TILE) * METERS);
      for (const [across, along] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) corner(across, along);
    }
  }
  return wrapped(new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(positions), 3)));
}

/** An arch that starts at the ground, as a hole or a shape */
function arched<Kind extends Path>(path: Kind, x: number, bottom: number, half: number, top: number): Kind {
  path.moveTo(x - half, bottom).lineTo(x - half, top - half).absarc(x, top - half, half, Math.PI, 0, true).lineTo(x + half, bottom).lineTo(x - half, bottom);
  return path;
}

export function buildPeerlessCourt({ land: { middle } }: PeerlessCourt, site: Site): Parts {
  const random = createRandom(417);
  const object = new Group();
  const at = (east: number, south: number, up: number) => new Vector3((middle.x + east) * METERS, site.floor + up * METERS, (south - middle.y) * METERS);
  const turn = (angle: number) => new Quaternion().setFromAxisAngle(UP, angle);
  const [TO_SOUTH, TO_NORTH, TO_EAST, TO_WEST] = [0, Math.PI, Math.PI / 2, -Math.PI / 2].map(turn);
  const surface = (color: number, extra = {}, look = {}) => clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.95, ...extra }), { contrast: 0.7, ...look }), site.view);
  const add = (geometry: BufferGeometry, material: Parameters<typeof repeat>[1], place = new Matrix4().setPosition(at(0, 0, 0)), castsShadow = false) => {
    /* a single mesh, so that only what is in front of the camera gets hidden and not the whole piece */
    const mesh = new Mesh(geometry, material);
    mesh.applyMatrix4(place);
    mesh.castShadow = castsShadow;
    mesh.receiveShadow = true;
    object.add(mesh);
  };
  const [blue, golden] = [blueStars(), goldenStars()];
  const paving = addRelief(new MeshStandardMaterial({ color: 0x83775f, roughness: 0.95 }), { contrast: 0.8 });
  const [gray, sand, trim] = [surface(0x736d58, {}, { contrast: 0.9, cover: { color: 0x59602f, amount: 0.12, size: 5 } }), surface(0x9a6646, {}, { contrast: 0.7, depth: 1.1 }), surface(0x9a8c6c)];
  const [teal, pale] = [clearView(tealBricks(), site.view), clearView(paleStone(), site.view)];
  const bricks = clearView(brickMaterial({ tint: [14, 40, 32], spread: 0.5, joint: "#4e4034", length: [0.9, 1.7], row: 0.42, size: 14 }), site.view);
  const slabs = clearView(brickMaterial({ tint: [20, 34, 33], spread: 0.6, joint: "#3a2820", length: [4, 11], row: 1.4, size: 34 }), site.view);
  const floor = ([west, north, east, south]: Area, up: number, material: MeshStandardMaterial) => add(wrapped(new PlaneGeometry((east - west) * METERS, (south - north) * METERS).rotateX(-Math.PI / 2)), material, new Matrix4().setPosition(at((west + east) / 2, (north + south) / 2, up)));
  /** An upright plain wall, whose picture starts at the ground */
  const wall = (from: Spot, to: Spot, low: number, high: number, facing: Quaternion, material: MeshStandardMaterial) => add(wrapped(new PlaneGeometry(Math.hypot(to[0] - from[0], to[1] - from[1]) * METERS, (high - low) * METERS)), material, new Matrix4().compose(at((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (low + high) / 2), facing, new Vector3(1, 1, 1)));
  const block = ([west, north, east, south]: Area, low: number, high: number, material: MeshStandardMaterial, castsShadow = true) => add(wrapped(box((east - west) * METERS, (high - low) * METERS, (south - north) * METERS)), material, new Matrix4().setPosition(at((west + east) / 2, (north + south) / 2, (low + high) / 2)), castsShadow);

  /* the court, a bit lower than the mosaic, and the alleys along it */
  const shape = new Shape([[COURT[0], COURT[1]], [COURT[2], COURT[1]], [COURT[2], COURT[3]], [COURT[0], COURT[3]]].map(([x, y]) => new Vector2(x * METERS, -y * METERS)));
  shape.holes.push(new Path().absarc(DISC.east * METERS, -DISC.south * METERS, (PEERLESS_DISC.radius - 60) * METERS, 0, Math.PI * 2, true) as Path);
  add(wrapped(new ShapeGeometry(shape, 72).rotateX(-Math.PI / 2)), paving, new Matrix4().setPosition(at(0, 0, -4)));
  add(tileField(true), golden, new Matrix4().setPosition(at(0, 0, -2)));
  add(tileField(false), blue, new Matrix4().setPosition(at(0, 0, -2)));
  floor([WEST - 300, -3430, COURT[0], END], ALLEY, blue);
  floor([COURT[2], -3430, EAST + 300, END], ALLEY, blue);
  wall([COURT[0], COURT[1]], [COURT[0], COURT[3]], ALLEY, -4, TO_WEST, gray);
  wall([COURT[2], COURT[1]], [COURT[2], COURT[3]], ALLEY, -4, TO_EAST, gray);

  /* the plain walls in the north, with small battlements */
  for (const [x, facing] of [[WEST, TO_EAST], [EAST, TO_WEST]] as const) {
    wall([x, -3430], [x, TURN], ALLEY, TERRACE + 20, facing, gray);
    const length = (TURN + 3430) * METERS;
    const teeth = Array.from({ length: Math.floor(length / 3.4) }, (_, index) => box(1.5, 1.7, 0.8).translate((index + 0.5) * 3.4 - length / 2, 0.85, 0));
    add(join(box(length, 0.7, 1.6), ...teeth), trim, new Matrix4().compose(at(x, (TURN - 3430) / 2, TERRACE + 20), facing, new Vector3(1, 1, 1)));
    /* towers of brick where the niches begin and end */
    for (const y of [TURN, END - 500]) {
      block([x - 270, y - 200, x + 270, y + 200], ALLEY, 1010, bricks);
      block([x - 320, y - 250, x + 320, y + 250], 1010, 1110, trim);
    }
  }

  buildArcades();
  buildTerrace();
  buildSouth();

  /** Turquoise walls with niches full of violet glass, a balustrade, and lattice windows between pillars of brick above them */
  function buildArcades(): void {
    const { top, windows, bay } = ARCADE;
    const [length, height, wide] = [(END - 700 - TURN) * METERS, (top - ALLEY) * METERS, bay * METERS];
    const count = Math.round(length / wide);
    const step = length / count;
    const front = new Shape([new Vector2(-length / 2, 0), new Vector2(length / 2, 0), new Vector2(length / 2, height), new Vector2(-length / 2, height)]);
    const places = Array.from({ length: count }, (_, index) => (index + 0.5) * step - length / 2);
    const [sill, crown] = [height * 0.42, height * 0.8];
    for (const x of places) front.holes.push(arched(new Path(), x, sill, step * 0.27, crown));
    const teeth = join(...places.map((x) => new ExtrudeGeometry(((outer) => (outer.holes.push(arched(new Path(), x, sill, step * 0.27, crown)), outer))(arched(new Shape(), x, sill - 0.5, step * 0.36, crown + step * 0.1)), { depth: 0.9, bevelEnabled: false, curveSegments: 10 })), ...places.map((x) => box(1.3, height * 0.86, 1.5).translate(x - step / 2, height * 0.43, 0.6)), box(length, 0.9, 2.4).translate(0, height, 0.4), box(length, 0.6, 1.8).translate(0, height * 0.88, 0.4), box(length, 1.6, 2).translate(0, 0.8, 0.5));
    const railing = join(box(length, 0.35, 0.9).translate(0, 2.3, 0), ...Array.from({ length: Math.floor(length / 1.4) }, (_, index) => box(0.4, 2, 0.4).translate((index + 0.5) * 1.4 - length / 2, 1.2, 0)));
    const glass = clearView(new MeshStandardMaterial({ color: 0x54426a, emissive: 0x24123c, emissiveIntensity: 0.7, roughness: 0.4 }), site.view);
    const [bars, dark] = [clearView(lattice(3.6, "#6a4526"), site.view), clearView(new MeshBasicMaterial({ color: 0x150d10 }), site.view)];
    const three = 3;
    const upper = (windows - top) * METERS;
    const arch = (length / three) * 0.4;
    const above = new Shape([new Vector2(-length / 2, 0), new Vector2(length / 2, 0), new Vector2(length / 2, upper), new Vector2(-length / 2, upper)]);
    const middles = Array.from({ length: three }, (_, index) => ((index + 0.5) / three - 0.5) * length);
    const low = (path: Path, x: number, half: number, high: number) => path.moveTo(x - half, 1.5).lineTo(x - half, high * 0.3).bezierCurveTo(x - half, high * 0.8, x - half * 0.5, high, x, high).bezierCurveTo(x + half * 0.5, high, x + half, high * 0.8, x + half, high * 0.3).lineTo(x + half, 1.5).lineTo(x - half, 1.5);
    for (const x of middles) above.holes.push(low(new Path(), x, arch, upper * 0.86));
    const frames = join(...middles.map((x) => {
      const outer = low(new Shape(), x, arch * 1.09, upper * 0.94) as Shape;
      outer.holes.push(low(new Path(), x, arch, upper * 0.86));
      return new ExtrudeGeometry(outer, { depth: 1, bevelEnabled: false, curveSegments: 14 });
    }), box(length, 1.2, 2).translate(0, upper, 0.2));
    for (const [x, facing, away] of [[WEST, TO_EAST, -1], [EAST, TO_WEST, 1]] as const) {
      const foot = new Matrix4().compose(at(x, TURN + (END - 700 - TURN) / 2, ALLEY), facing, new Vector3(1, 1, 1));
      const roof = new Matrix4().compose(at(x + away * 230, TURN + (END - 700 - TURN) / 2, top), facing, new Vector3(1, 1, 1));
      add(wrapped(new ShapeGeometry(front, 10)), teal, foot);
      add(teeth, trim, foot);
      add(new PlaneGeometry(length, height).translate(0, height / 2, -0.9), glass, foot);
      add(railing, trim, new Matrix4().compose(at(x, TURN + (END - 700 - TURN) / 2, top), facing, new Vector3(1, 1, 1)));
      add(wrapped(new PlaneGeometry(length, 6).rotateX(-Math.PI / 2).translate(0, 0.05, -3)), pale, roof);
      add(wrapped(new ShapeGeometry(above, 14)), teal, roof);
      add(frames, trim, roof);
      add(wrapped(new PlaneGeometry(length, upper).translate(0, upper / 2, -0.4)), bars, roof);
      add(new PlaneGeometry(length, upper).translate(0, upper / 2, -1.2), dark, roof);
      for (let index = 0; index <= three; index++) add(wrapped(box(4.6, upper + 1.5, 3.4)), bricks, roof.clone().multiply(new Matrix4().makeTranslation((index / three - 0.5) * length, upper / 2, 0.8)));
    }
  }

  /** The way up in the north: two curved stairs around a landing, doors, and the golden dome in front of layered rock */
  function buildTerrace(): void {
    floor([-2480, -4460, 2480, COURT[1]], -4, golden);
    floor([-2050, -4300, -1300, -3500], 0, blue);
    floor([1500, -4300, 2150, -3500], 0, blue);
    floor([-4500, -5650, 2480, -4430], TERRACE, golden);
    floor([-4500, -4430, -2480, -3430], TERRACE, golden);
    floor([-3900, -5300, 2000, -4650], TERRACE + 4, blue);
    wall([-2480, -4430], [2480, -4430], 0, TERRACE, TO_SOUTH, gray);
    wall([-2480, -4430], [-2480, -3430], 0, TERRACE, TO_EAST, gray);
    wall([2480, -4430], [2480, -3430], 0, TERRACE + 300, TO_WEST, gray);
    wall([WEST, -3430], [-2480, -3430], ALLEY, TERRACE, TO_SOUTH, gray);
    wall([2480, -3430], [EAST, -3430], ALLEY, TERRACE + 300, TO_SOUTH, gray);
    block([-540, -4430, 890, -3420], 0, LANDING, gray);
    /* troughs with plants at the outer walls */
    for (const west of [-2900, 2180]) block([west, -3760, west + 640, -3380], 0, 380, gray);
    const railing = join(box(36, 0.35, 0.8).translate(0, 2.1, 0), ...Array.from({ length: 26 }, (_, index) => box(0.4, 1.9, 0.4).translate((index + 0.5) * 1.385 - 18, 1, 0)));
    add(railing, trim, new Matrix4().setPosition(at(175, -3440, LANDING)));
    const steps = surface(0xb6ab94);
    /* each stair consists of steps that turn around the corner of the landing */
    for (const side of [-1, 1]) {
      const middleX = 175 + side * 715;
      const count = 16;
      const parts = Array.from({ length: count }, (_, index) => {
        const angle = (index / count) * (Math.PI / 2) * 1.05;
        const high = LANDING * METERS * (1 - (index + 0.5) / count);
        return box(15, high, 2.6).translate(side * 9.5, high / 2, 0).rotateY(side * -angle);
      });
      add(join(...parts), steps, new Matrix4().setPosition(at(middleX, -4080, 0)), true);
    }
    add(flight(17, (TERRACE - LANDING) * METERS, 9, 12), steps, new Matrix4().setPosition(at(175, -4430, LANDING)));
    /* dark doors with arches at both sides */
    const doors = [placed(at(-1850, -4425, 0), TO_SOUTH, 2.1), placed(at(1990, -4425, 0), TO_SOUTH, 2.1)];
    for (const door of doors) {
      add(gate(), trim, door);
      add(new PlaneGeometry(6, 4.3).translate(0, 2.15, 0.08), clearView(new MeshBasicMaterial({ color: 0x120c0c }), site.view), door);
    }
    const [gold, tiles] = [surface(0xb87a22, { roughness: 0.42, metalness: 0.55 }, { contrast: 0.4 }), surface(0x4a7f86, {}, { contrast: 0.5 })];
    const pavilion = tower(9, 1.4, 15, 14);
    for (const [name, material] of [["stone", trim], ["tiles", tiles], ["gold", gold]] as const) add(pavilion[name], material, placed(at(175, -5000, TERRACE), TO_SOUTH), true);
    /* turquoise columns with palms, and rock like piled slabs at both sides */
    const leaf = clearView(new MeshStandardMaterial({ color: 0x536c30, roughness: 0.9, vertexColors: true, side: DoubleSide }), site.view);
    for (const x of [-620, 970]) {
      add(turned([[3.4, 0], [2.6, 1], [2.3, 30], [3.6, 32], [3.8, 34], [0.01, 34]], 14), teal, placed(at(x, -4850, TERRACE), TO_SOUTH), true);
      add(fronds(createRandom(x + 900), 15, 6), leaf, placed(at(x, -4850, TERRACE + 1340), TO_SOUTH));
    }
    for (const [west, east, north, top] of [[-3300, -1450, -5500, 2450], [1500, 3000, -5550, 2600], [-4700, -3300, -5200, 1500]]) block([west, north, east, north + 620], TERRACE - 20, top, slabs);
    /* red cloth hangs in long bows from the cliffs */
    const cloth = clearView(addRelief(new MeshStandardMaterial({ color: 0x7c2018, roughness: 0.95, side: DoubleSide }), { contrast: 0.6 }), site.view);
    const bow = (from: [number, number, number], to: [number, number, number], sag: number) => {
      const [start, end] = [at(...from), at(...to)];
      const positions: number[] = [];
      const point = (part: number, edge: number) => start.clone().lerp(end, part).add(new Vector3(0, -Math.sin(part * Math.PI) * sag + edge, Math.sin(part * 20) * 0.3 * edge)).toArray();
      for (let index = 0; index < 24; index++) for (const [step, edge] of [[0, 0], [0, 2.6], [1, 0], [1, 0], [0, 2.6], [1, 2.6]]) positions.push(...point((index + step) / 24, edge));
      const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
      geometry.computeVertexNormals();
      add(geometry, cloth, new Matrix4());
    };
    bow([-2300, -4700, 2150], [-300, -5000, 3000], 9);
    bow([2500, -4700, 2150], [650, -5000, 3000], 9);
    for (const [x, y, top] of [[-2300, -4700, 2150], [-2700, -4650, 2050], [2500, -4700, 2150], [2050, -4720, 2100]]) add(new PlaneGeometry(4.2, 28, 6, 4).translate(0, -14, 0), cloth, placed(at(x, y, top), TO_SOUTH));
  }

  /** Lower ground with a fountain, wide stairs at its sides, and the round gate */
  function buildSouth(): void {
    floor([-1560, COURT[3], 1640, END], BASIN, golden);
    floor([-1180, COURT[3], 1320, END], BASIN + 4, blue);
    floor([-3030, COURT[3], -1560, END], SOUTH, blue);
    floor([1640, COURT[3], COURT[2], END], SOUTH, blue);
    wall([COURT[0], COURT[3]], [COURT[2], COURT[3]], SOUTH, -4, TO_SOUTH, gray);
    wall([-1560, COURT[3]], [-1560, END], SOUTH, BASIN, TO_WEST, gray);
    wall([1640, COURT[3]], [1640, END], SOUTH, BASIN, TO_EAST, gray);
    wall([-3030, COURT[3]], [-3030, END], ALLEY, SOUTH, TO_WEST, gray);
    wall([COURT[2], COURT[3]], [COURT[2], END], ALLEY, SOUTH, TO_EAST, gray);
    const steps = surface(0xb6ab94);
    for (const [x, angle] of [[-2500, -0.35], [2640, 0.35]]) {
      block([x - 420, COURT[3] - 20, x + 420, COURT[3] + 260], SOUTH, -2, gray);
      add(flight(17, -SOUTH * METERS, 21, 26), steps, placed(at(x, COURT[3] + 230, SOUTH), turn(angle)), true);
    }
    for (const x of [-880, 1020]) add(flight(9, -BASIN * METERS, 5, 7), steps, placed(at(x, COURT[3], BASIN), TO_SOUTH));
    /* the fountain has a basin with eight sides, of which the water has run out */
    const basin = (points: [number, number][]) => wrapped(turned(points, 8).rotateY(Math.PI / 8).toNonIndexed());
    add(basin([[25, 0], [25, 1], [22, 1], [22, 2], [19, 2], [19, 3.2], [17.8, 3.2], [17.8, 1.2], [0.01, 1.1]]), pale, placed(at(...FOUNTAIN, BASIN), TO_SOUTH), true);
    add(basin([[16, 1.16], [9, 1.3], [8.6, 2.2], [7.4, 2.2], [7, 1.4], [0.01, 1.5]]), teal, placed(at(...FOUNTAIN, BASIN), TO_SOUTH));
    add(turned([[3, 1.2], [2.4, 2], [1, 3], [0.8, 6], [3.6, 7.4], [3.8, 7.9], [0.6, 7.6], [0.5, 9.6], [1.4, 10.2], [0.02, 10.8]], 16), trim, placed(at(...FOUNTAIN, BASIN), TO_SOUTH), true);

    const outer = GATE.radius * METERS;
    const place = new Matrix4().setPosition(at(...GATE.at, GATE.up));
    const ringOf = (from: number, to: number, material: MeshStandardMaterial, depth: number) => {
      const ring = new Shape().absarc(0, 0, outer * to, 0, Math.PI * 2, false) as Shape;
      ring.holes.push(new Path().absarc(0, 0, outer * from, 0, Math.PI * 2, true) as Path);
      add(wrapped(new ExtrudeGeometry(ring, { depth, bevelEnabled: false, curveSegments: 40 })), material, place, true);
    };
    ringOf(0.86, 1, teal, 6);
    ringOf(0.8, 0.86, trim, 6.8);
    ringOf(0.62, 0.8, teal, 4);
    ringOf(0.56, 0.62, trim, 4.8);
    ringOf(0.4, 0.56, pale, 2);
    ringOf(0.36, 0.4, trim, 2.8);
    const beads = Array.from({ length: 40 }, (_, index) => boulder(1.5, 1.5, 1.5, 3, 0.05, 1).translate(outer * 0.93, 0, 6).rotateZ((index / 40) * Math.PI * 2));
    add(join(...beads), trim, place);
    add(new RingGeometry(0, outer * 0.37, 32).translate(0, 0, 0.4), clearView(new MeshBasicMaterial({ color: 0x8e4a86 }), site.view), place);
    /* the wall around the gate, and rock at its sides */
    wall([WEST, END + 20], [EAST, END + 20], ALLEY, 1500, TO_SOUTH, teal);
    block([-4200, END - 40, 4400, END + 10], 1500, 1590, trim);
    for (const [index, [x, y, wide, high, deep]] of ([[-2350, 5900, 1500, 3900, 1500], [2500, 5900, 1500, 4300, 1500], [-3900, 6300, 2400, 5200, 1900], [4300, 6500, 2600, 6600, 2200], [200, 7600, 4200, 3300, 1800]] as const).entries()) {
      add(boulder(wide * METERS, high * METERS, deep * METERS, 70 + index, 0.42, 14, 0.25), sand, new Matrix4().setPosition(at(x, y, high * 0.24 + SOUTH)), true);
    }
  }

  BACKDROP.forEach(([east, south, wide, high, deep], index) => add(boulder(wide * METERS, high * METERS, deep * METERS, 90 + index, 0.42, 14, 0.25), sand, new Matrix4().setPosition(at(east, south, high * 0.24)), true));

  /* rock that fell on the court */
  FALLEN.forEach(([east, south, up, width, height, depth, angle], index) => add(boulder(width * METERS, height * METERS, depth * METERS, 80 + index, 0.3, 9, 0.5), sand, placed(at(east, south, up), turn(angle)), true));

  /* palms and bushes: at the edges of the alleys, in the troughs and around the basin */
  const [trunk, leaves] = palm(createRandom(12));
  const leaf = clearView(new MeshStandardMaterial({ color: 0x4e6a30, roughness: 0.9, vertexColors: true, side: DoubleSide }), site.view);
  const palms = ([[-1400, 3700, SOUTH], [1950, 3500, SOUTH], [-2000, 4600, SOUTH], [2300, 4700, SOUTH], [-1500, 5200, SOUTH], [-3500, -2400, ALLEY], [-3500, 1600, ALLEY], [3600, -1500, ALLEY], [3650, 2800, ALLEY], [-2800, -4700, TERRACE], [-1300, -5000, TERRACE], [1750, -4800, TERRACE], [-3700, -4000, TERRACE]] as const).map(([x, y, up]) => placed(at(x, y, up), turn(random() * 6), 1.5 + random() * 0.6));
  object.add(repeat(trunk, surface(0x5e4a34), palms, true), repeat(leaves, leaf, palms, true));
  const low = [...Array.from({ length: 30 }, (): [number, number, number] => (random() < 0.5 ? [-2580 + (random() - 0.5) * 520, -3570, 380] : [2500 + (random() - 0.5) * 520, -3570, 380])), ...Array.from({ length: 60 }, (): [number, number, number] => [random() < 0.5 ? WEST + 90 + random() * 200 : EAST - 90 - random() * 200, -3300 + random() * 8300, ALLEY]), ...Array.from({ length: 24 }, (): [number, number, number] => [random() < 0.5 ? -1460 : 1540, 3000 + random() * 2300, BASIN])];
  object.add(repeat(fronds(createRandom(6), 11, 1.9), leaf, low.map(([x, y, up]) => placed(at(x, y, up), turn(random() * 6), 0.7 + random() * 0.8))));
  /* pots at the corners of the court */
  const pots = ([[-2720, -3270], [2860, -3270], [-3030, 2960], [3150, 2960], [-2060, 2960], [2200, 2960]] as Spot[]).map(([x, y]) => placed(at(x, y, -4), TO_NORTH, 1.3));
  object.add(repeat(turned([[1, 0], [2, 0.7], [2.5, 1.6], [2.2, 2], [2.4, 2.3], [2, 2.3], [1.8, 1.8], [0.01, 1.7]], 14), surface(0x6a4c30), pots, true), repeat(fronds(createRandom(7), 13, 3), leaf, pots.map((pot) => pot.clone().multiply(new Matrix4().makeTranslation(0, 1.6, 0)))));

  /* a part of a golden dome that floats in the sky */
  const dome = tower(8, 0.2, 2, 12).gold;
  add(dome, surface(0xb87a22, { roughness: 0.42, metalness: 0.55, side: DoubleSide }, { contrast: 0.4 }), new Matrix4().compose(at(-350, 6200, 3300), new Quaternion().setFromAxisAngle(new Vector3(0.4, 0, 1).normalize(), 0.3), new Vector3(1, 1, 1)));
  object.add(buildVoidCrystals(CRYSTALS, 120, at, site.view));
  return still(object);
}
