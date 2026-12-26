/* The small platforms around the Nexus of Eternity: raked sand on round rocks, with stepping stones between them and the arena. The fight starts on the one in the west. */
import { Group, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Matrix4 } from "three";
import { boulder, crag, join, shard, tinted, turned, type Gradient } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, placed, repeat, still, UP } from "./tools.ts";

export interface Islets {
  kind: "islets";
}

interface Islet {
  /** From the middle of the arena, in meters to the east and to the south */
  at: [x: number, z: number];
  radius: number;
  /** Above the floor of the arena */
  height: number;
  /** Of the side where the sand is gone */
  turn: number;
  /** Where the stepping stones begin at the arena, and where they end */
  path: [from: [x: number, z: number], to: [x: number, z: number]];
  /** The width of the path at the arena, it gets narrower */
  width: number;
}

const ISLETS: Islet[] = [
  { at: [-142, 1.5], radius: 37, height: 0, turn: -0.6, path: [[-61, -8], [-101, -7]], width: 13 },
  { at: [0, -113], radius: 37, height: -10, turn: 2.2, path: [[0, -64], [0, -80]], width: 9 },
  { at: [121, -117], radius: 40, height: 22, turn: 1.4, path: [[48, -46], [92, -86]], width: 14 },
  { at: [121, -2], radius: 35, height: 8, turn: 0.4, path: [[63, 2], [90, 1]], width: 13 },
  { at: [1, 157], radius: 30, height: 13, turn: -1, path: [[0, 63], [5, 126]], width: 10 },
  { at: [-77, 73], radius: 27, height: -9, turn: 1.8, path: [[-45, 45], [-57, 56]], width: 12 },
];
/** The ledge with moss where the path from the first islet starts */
const LEDGE: [x: number, z: number] = [-96, -7];

/** Rings of raked sand. In some of them the brown stone below is visible, as a crescent. */
const RINGS = 26;
const SAND: Gradient = [[0, 0x6d6b66], [0.5, 0x928f88], [1, 0xa8a59c]];
const STONE: Gradient = [[0, 0x5e4433], [1, 0x7a5a44]];
const EDGE: Gradient = [[0, 0x59626c], [1, 0x59626c]];
const STEP = 0.0062;

function top(): BufferGeometry {
  const profile: [number, number][] = [[0, STEP]];
  for (let ring = 0; ring < RINGS; ring++) for (const [part, height] of [[0.3, 0.15], [0.6, 1], [0.85, 0.9], [1, 0]] as const) profile.push([((ring + part) / RINGS) * 0.92, height * STEP]);
  profile.push([0.93, -0.004], [1, -0.006]);
  /* from the outside to the middle, so that it looks up */
  return tinted(turned(profile.reverse(), 84), (x, y, z) => {
    const away = Math.hypot(x, z);
    if (away > 0.925) return [0, EDGE];
    const middle = 0.57 + Math.cos(Math.atan2(z, x)) * 0.06;
    const width = 0.03 + 0.13 * Math.max(0, 0.45 + Math.cos(Math.atan2(z, x)) * 0.75);
    if (Math.abs(away - middle) < width) return [0.5 + 0.5 * Math.sin(x * 31) * Math.sin(z * 27), STONE];
    return [Math.max(0, y / STEP), SAND];
  });
}

/** The rock below, from the radius 1 at its top */
function foot(): BufferGeometry {
  const random = createRandom(71);
  const rocks = Array.from({ length: 9 }, (_, index) => {
    const angle = (index / 9) * Math.PI * 2;
    return crag(0.75, 0.9 + random() * 0.5, 0.6, 710 + index, 14, 5).rotateY(-angle).translate(Math.cos(angle) * 0.66, -0.95 - random() * 0.12, Math.sin(angle) * 0.66);
  });
  return join(turned([[0, -1.25], [0.5, -1.05], [0.8, -0.6], [0.92, -0.2], [0.99, -0.07], [1, -0.012], [0, -0.012]], 32), ...rocks);
}

export function buildIslets(_: Islets, site: Site): Parts {
  const random = createRandom(907);
  const material = (color: number, contrast = 0.8) => addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast });
  const [sand, rock, steps, moss, crystal] = [material(0xffffff, 0.35), material(0x3a454c), material(0x8f6448, 0.6), material(0x3f4c20, 0.9), clearView(material(0x5f7389, 0.4), site.center)];
  sand.vertexColors = true;
  const place = ([x, z]: [number, number], height: number) => new Vector3(site.center.x + x, site.floor + height, site.center.z + z);
  const turn = (angle: number) => new Quaternion().setFromAxisAngle(UP, angle);

  const [stones, tufts, crystals]: Matrix4[][] = [[], [], []];
  for (const { at, height, radius, path: [from, to], width } of ISLETS) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [east, south] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    for (let way = 0; way < length; way += 1.5) {
      const part = way / length;
      /* wide where it leaves the arena, and only single stones over the abyss */
      const reach = (width / 2) * (part < 0.4 ? 1 - part * 1.6 : 0.36 + Math.max(0, part - 0.7) * 1.1);
      for (let index = 0; index < Math.max(1, Math.round(reach / 1.7)); index++) {
        const aside = (random() * 2 - 1) * reach;
        const size = 2 + random() * 2;
        /* the way goes up or down like stairs */
        stones.push(placed(place([from[0] + east * way - south * aside, from[1] + south * way + east * aside], height * part + 0.02 + random() * 0.12), turn(random() * 7), size, 0.75 + random() * 0.5));
      }
    }
    for (let index = 0; index < 5; index++) {
      const angle = random() * Math.PI * 2;
      const size = 9 + random() * 8;
      tufts.push(placed(place([at[0] + Math.cos(angle) * radius * 1.03, at[1] + Math.sin(angle) * radius * 1.03], height - 1.8), turn(random() * 7), size, 4));
    }
    crystals.push(placed(place([at[0] - 9 + random() * 6, at[1] - 6 + random() * 12], height + 26 + random() * 8), turn(random() * 7), 4.4, 17 + random() * 8));
  }
  const ledge = [[0, 0, 23], [5, 5, 15], [4, -7, 16]].map(([x, z, size], index) => placed(place([LEDGE[0] + x, LEDGE[1] + z], -1.7), turn(index * 2.1), size, 3.4));
  const below = [[0, 0, 24], [-6, 3, 20]].map(([x, z, size], index) => placed(place([LEDGE[0] + x, LEDGE[1] + z], -8), turn(index), size, 15));

  const islets = (lift: number) => ISLETS.map(({ at, radius, height, turn: angle }) => placed(place(at, height + lift), turn(angle), radius));
  /* a stone has its top at the origin */
  const flat = boulder(1, 1, 1, 741, 0.4, 4, 0.8).translate(0, -0.42, 0);
  return still(new Group().add(
    repeat(top(), sand, islets(0)), repeat(foot(), rock, islets(0)),
    repeat(flat, steps, stones, true), repeat(crag(1, 1, 1, 742, 15, 5), moss, [...tufts, ...ledge]), repeat(crag(1, 1, 1, 743, 15, 5), rock, below), repeat(shard(1, 1, 1, 6), crystal, crystals),
  ));
}
