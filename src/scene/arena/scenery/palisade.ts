/* The walls of the Nightmare: a fence of crooked planks with timber, and large ribbed panels above it that lean over the room, with windows and doors of blue mist */
import { BoxGeometry, Color, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { box, join, plate, sheet, soften } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { EdgePlace, Site } from "../site.ts";
import { mistMaterial } from "./mist.ts";
import { hideFromBehind, repeat, still, UP } from "./tools.ts";

export interface Palisade {
  kind: "palisade";
  /** Of the panels */
  color: number;
  /** Of the fence and the timber in front of it */
  timber: number;
  gap: number;
  height: number;
  /** How far the top reaches over the room, as a part of its height */
  lean: number;
  /** Large frames like rhombs. All places are those in the game in inches. */
  windows?: { color: number; places: [x: number, y: number][] };
  /** Their size is in meters. The angle is that of what they face, from the east over the south, in degrees. */
  doors?: { place: [x: number, y: number]; angle: number; width: number; height: number }[];
}

const [WIDTH, VARIANTS] = [0.95, 3];
/** Of the fence, between two of its posts, and of a panel */
const [FENCE, BAY, PANEL] = [4.6, 5, 6.4];
const MIST: [dark: number, light: number] = [0x020d20, 0x2f86c4];

/** A bent plank with broken ends, of the height 1 */
function plank(random: () => number): BufferGeometry {
  const geometry = new BoxGeometry(WIDTH, 1, 0.16, 2, 5, 1);
  const { position } = geometry.attributes;
  const [bend, twist] = [(random() - 0.5) * 0.4, (random() - 0.5) * 0.4];
  const ends = [0, 1, 2, 3, 4, 5].map(() => (random() - 0.5) * 0.12);
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    const side = Math.round((x / WIDTH + 0.5) * 2);
    const end = Math.abs(y) > 0.49 ? ends[side + (y > 0 ? 3 : 0)] : 0;
    position.setXYZ(index, x * (1 - Math.abs(y) * 0.12), y + end, z + bend * (y * y - 0.1) + twist * y * (x / WIDTH) * 0.6);
  }
  return soften(geometry.toNonIndexed());
}

/** Round slats across, one above the other, and posts that hold them */
function panel(random: () => number): BufferGeometry {
  const [slats, height] = [20, PANEL * 1.15];
  const ribs = sheet(1, slats * 4, (u, v) => [(u - 0.5) * PANEL, (v - 0.5) * height, Math.abs(Math.sin(v * slats * Math.PI)) * 0.17]);
  const beam = (width: number, high: number, x: number, y: number) => box(width, high, 0.2).rotateZ((random() - 0.5) * 0.05).translate(x, y, 0.24);
  return join(ribs, ...[-0.46, -0.02, 0.45].map((x) => beam(0.34, height * (0.96 + random() * 0.14), x * PANEL, 0)), beam(PANEL * 1.04, 0.3, 0, height * 0.4), ...(random() < 0.6 ? [beam(PANEL * 0.98, 0.26, 0, -height * 0.2)] : []));
}

/** Posts, rails and crossed beams, for one bay */
function timberwork(random: () => number): BufferGeometry {
  const beam = (fromX: number, fromY: number, toX: number, toY: number, thick: number, z: number) => {
    const length = Math.hypot(toX - fromX, toY - fromY);
    return box(length, thick, thick * 0.7).rotateZ(Math.atan2(toY - fromY, toX - fromX) + (random() - 0.5) * 0.05).translate((fromX + toX) / 2, (fromY + toY) / 2, z);
  };
  const half = BAY / 2;
  return join(
    beam(-half, -0.4, -half + (random() - 0.5) * 0.4, 5.2, 0.42, 0), beam(-half - 0.4, 1.2, half + 0.4, 1.25, 0.26, 0.2), beam(-half - 0.4, 3, half + 0.4, 2.9, 0.26, 0.2), beam(-half - 0.4, 4.7, half + 0.4, 4.75, 0.34, 0.2),
    beam(-half, 1.2, half, 2.95, 0.2, 0.05), beam(-half, 2.95, half, 1.2, 0.2, -0.05), beam(-half * 0.2, 2.9, half * 0.9, 4.7, 0.2, 0.05),
  );
}

/** Frames like rhombs that lead into the wall, one behind the other, and a dark pane at their end */
function windowParts(): [frame: BufferGeometry, pane: BufferGeometry] {
  const rhomb = (half: number, thick: number, deep: number, z: number) => [0, 1, 2, 3].map((side) => box(half * Math.SQRT2 + thick, thick, deep).translate(0, half * Math.SQRT1_2, z).rotateZ((side * Math.PI) / 2 + Math.PI / 4));
  return [
    join(...rhomb(5.1, 0.55, 0.7, 0.35), ...rhomb(4.4, 0.8, 0.5, 0.1), ...rhomb(3.6, 0.45, 0.45, -0.1), box(1.7, 1.1, 0.9).translate(0, 7.3, 0.3), ...[-1, 1].map((side) => box(0.3, 4.6, 0.25).rotateZ(side * 0.785).translate(side * 1.1, 0, -0.1))),
    plate([[-5, 0], [0, -5], [5, 0], [0, 5]], 0.05),
  ];
}

export function buildPalisade({ color, timber, gap, height, lean, windows, doors = [] }: Palisade, site: Site, detail: Texture): Parts {
  const random = createRandom(Math.round(height * 31 + gap));
  const wood = (tint: number) => hideFromBehind(addRelief(new MeshStandardMaterial({ color: tint, roughness: 0.95 }), { contrast: 1.1, depth: 1.4, grain: [1, 0.16, 1] }));
  const base = Math.min(site.surface, site.floor) - 1;
  const tilt = Math.atan(lean);
  /** Next to a place on the edge. The top leans to the arena. */
  const stand = ({ x, z, angle }: EdgePlace, up: number, away: number, size: Vector3, tip = 0, roll = 0) => {
    const out = gap - up * lean + away;
    const turn = new Quaternion().setFromAxisAngle(UP, angle).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), tilt + tip)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), roll));
    return new Matrix4().compose(new Vector3(x - Math.sin(angle) * out, base + up, z - Math.cos(angle) * out), turn, size);
  };
  const either = (reach: number) => (random() - 0.5) * reach;
  const [planks, timbers] = [wood(timber), wood(new Color(timber).multiplyScalar(1.35).getHex())];
  const [edge] = site.edges(0.8);
  const meshes = [];

  const long = FENCE + site.floor - base;
  const fence = edge.map((place) => { const own = long * (0.92 + random() * 0.24); return stand(place, own / 2, either(0.35), new Vector3(0.95 + random() * 0.35, own, 1), either(0.09), either(0.12)); });
  const panels = Array.from({ length: Math.ceil((height - 1) / (PANEL * 0.95)) }, (_, row) => {
    const middle = FENCE * 0.55 + PANEL * (0.5 + row * 0.92);
    /* the higher they are, the more of them hang askew */
    return edge.filter((_, index) => index % 7 === (row % 2) * 3).map((place) => {
      const size = 0.95 + random() * 0.3;
      return stand(place, middle + either(0.8), 0.3 + random() * 0.5, new Vector3(size, size, 1), either(0.12), either(random() < 0.12 + row * 0.12 ? 1.5 : 0.12));
    });
  }).flat();
  for (let variant = 0; variant < VARIANTS; variant++) {
    const own = (places: Matrix4[]) => places.filter((_, index) => index % VARIANTS === variant);
    meshes.push(repeat(plank(random), planks, own(fence)), repeat(panel(random), wood(color), own(panels)));
  }

  const bays = site.edges(BAY)[0].map(({ x, z, angle }) => {
    const out = gap - 0.8;
    return new Matrix4().compose(new Vector3(x - Math.sin(angle) * out, site.floor - 0.1, z - Math.cos(angle) * out), new Quaternion().setFromAxisAngle(UP, angle), new Vector3(1 + random() * 0.05, 0.92 + random() * 0.16, 1));
  });
  meshes.push(repeat(timberwork(random), timbers, bays, true));

  if (windows) {
    const [frame, pane] = windowParts();
    const own = windows.places.map(([x, y]) => {
      const away = (place: EdgePlace) => Math.hypot(place.x - x * METERS, place.z + y * METERS);
      return stand(edge.reduce((nearest, place) => (away(place) < away(nearest) ? place : nearest)), height * 0.6, -1.1, new Vector3(1, 1, 1));
    });
    const gold = hideFromBehind(addRelief(new MeshStandardMaterial({ color: windows.color, roughness: 0.6, metalness: 0.2 }), { contrast: 0.7 }));
    meshes.push(repeat(frame, gold, own), repeat(pane, hideFromBehind(new MeshStandardMaterial({ color: 0x0b1210, emissive: 0x16302c, roughness: 0.4 })), own));
  }

  const mists = doors.map(({ place: [x, y], angle, width, height: high }) => {
    const mist = hideFromBehind(mistMaterial(detail, ...MIST, [width, high]));
    const own = new Matrix4().compose(new Vector3(x * METERS, site.floor, -y * METERS), new Quaternion().setFromAxisAngle(UP, Math.PI / 2 - (angle * Math.PI) / 180), new Vector3(1, 1, 1));
    const beams = join(...[-1, 1].map((side) => box(0.6, high + 0.8, 0.6).translate((side * width) / 2, high / 2, 0)), box(width + 1.6, 0.6, 0.7).translate(0, high + 0.2, 0.1));
    meshes.push(repeat(sheet(1, 1, (u, v) => [(u - 0.5) * width, v * high, 0], (u, v) => [u * width, v * high]), mist, [own]), repeat(beams, timbers, [own], true));
    return mist;
  });
  return { ...still(...meshes), update: (time) => mists.forEach((mist) => (mist.uniforms.time.value = time / 1000)) };
}
