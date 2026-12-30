/*
 * Death's Landing, where the river of souls ends: black metal with a frozen pool on huge claws, and stairs up to the tower of Dhuum.
 * Measured in the map of the game, in inches to the east and to the south of its middle. Heights are those above its floor.
 */
import { CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, type BufferGeometry } from "three";
import { box, cone, join, ring, rod, shard, tube, turned } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { METERS, toScene } from "../space.ts";
import { polygonBlueprint, type Outline } from "./blueprint.ts";
import { Floor } from "./heights.ts";
import { buildPlatform } from "./platform.ts";
import { clearView } from "./scenery/tools.ts";
import { stone } from "./theme.ts";

const MIDDLE = { x: 9160, y: 1004, level: -5773 };
const OUTLINE: Outline = ([
  [-2350, -170], [-1980, -600], [-1750, -900], [-1450, -1880], [-1180, -1480], [-900, -1250], [-500, -1150], [400, -1170], [1000, -1290], [1420, -1440], [1800, -1230], [2500, -1080],
  [2500, 1130], [1900, 1200], [1290, 1470], [800, 1250], [300, 1130], [-500, 1010], [-950, 1080], [-1300, 1330], [-1600, 1600], [-1700, 1150], [-1950, 600],
] as Outline).map(([east, south]) => [MIDDLE.x + east, MIDDLE.y - south]);
export const LANDING = { blueprint: polygonBlueprint(OUTLINE), level: MIDDLE.level, room: { x: MIDDLE.x, y: MIDDLE.y, radius: 1500 } };

/** The way up to the door of the tower */
const RAMP = { from: 1000, to: 4300, low: 26, high: 487, half: 430 };
/** Half round steps before it */
const STEPS = { x: 1650, radii: [700, 610, 520], height: 26 };
const CRYSTALS: [east: number, south: number][] = [[1700, -590], [1650, 680]];

/** In the game, or nothing beside of the landing */
export function landingAt(x: number, y: number): number | undefined {
  const [east, south] = [x - MIDDLE.x, MIDDLE.y - y];
  if (east < -2100 || Math.abs(south) > 1900) return undefined;
  const part = Math.min(1, (east - RAMP.from) / (RAMP.to - RAMP.from));
  return part > 0 && Math.abs(south) < RAMP.half ? MIDDLE.level - (RAMP.low + part * (RAMP.high - RAMP.low)) : MIDDLE.level;
}

type Place = [x: number, y: number, z: number];
const at = (east: number, up: number, south: number): Place => [east * METERS, up * METERS, south * METERS];

/** Two claws below the landing at each side, with a pointed arch between them, and horns that look into the arch */
function legs(): BufferGeometry {
  return join(...[-1, 1].flatMap((side) => {
    const south = side * 1000;
    return [
      tube([at(-1900, -40, south * 0.85), at(-1620, -330, south * 1.05), at(-1330, -720, south * 1.12), at(-1240, -1130, south * 1.02), at(-1330, -1600, south * 0.86)], [5, 7.5, 6.4, 3.8, 0.1], 9),
      tube([at(2350, -40, south * 0.9), at(1960, -260, south * 1.08), at(1700, -520, south * 1.1), at(1640, -900, south * 0.95)], [5, 7, 4.6, 0.1], 9),
      tube([at(-1400, -420, south * 1.08), at(-900, -190, south * 1.1), at(-100, -95, south * 1.08), at(800, -170, south * 1.1), at(1720, -400, south * 1.08)], [5, 3.6, 3, 3.6, 5], 8),
      ...[[-760, -230], [-280, -140], [330, -140], [1000, -230]].map(([east, up], index) => tube([at(east, up, south * 1.08), at(east + 40, up - 170, south * 1.12), at(east + (index < 2 ? 190 : -190), up - 390 - (index % 3) * 60, south * 1.04)], [2.1, 1.5, 0.05], 7)),
      /* ribs from the edge down to them */
      ...[-1500, -900, -300, 300, 900, 1500].map((east) => tube([at(east, 10, south * 1.12), at(east, -140, south * 1.17), at(east * 0.94, -330, south * 0.9)], [1.1, 1.3, 0.5], 6)),
    ];
  }));
}

/** Thorns that stand on the edge */
const thorns = (): BufferGeometry => join(...([[-1450, -1880, -1], [-1600, 1600, 1], [1420, -1440, -1], [1290, 1470, 1], [2440, -1110, -1], [2440, 1160, 1]] as const).map(([east, south, side]) => tube([at(east, -60, south), at(east * 1.02, 60, south + side * 50), at(east * 0.97, 260, south + side * 30)], [2, 1.5, 0.05], 7)));

function stairs(): BufferGeometry {
  const rise = Math.atan2(RAMP.high - RAMP.low, RAMP.to - RAMP.from);
  const long = Math.hypot(RAMP.to - RAMP.from, RAMP.high - RAMP.low) * METERS;
  const middle = at((RAMP.from + RAMP.to) / 2, (RAMP.low + RAMP.high) / 2, 0);
  const beam = (part: BufferGeometry) => part.rotateZ(rise).translate(...middle);
  const wide = RAMP.half * 2 * METERS;
  return join(
    ...STEPS.radii.map((radius, index) => new CylinderGeometry(radius * METERS, radius * METERS, STEPS.height * METERS, 40, 1, false, Math.PI, Math.PI).translate(...at(STEPS.x, (index + 0.5) * STEPS.height, 0))),
    beam(box(long, 1.6, wide).translate(0, -0.8, 0)),
    ...Array.from({ length: 40 }, (_, index) => beam(box(0.16, 0.1, wide * 0.94).translate((index / 39 - 0.5) * long * 0.98, 0.04, 0))),
    ...[-1, 1].flatMap((side) => [beam(box(long, 2.1, 1.3).translate(0, 0.5, (side * wide) / 2)), beam(box(long, 0.5, 1.9).translate(0, 1.7, (side * wide) / 2))]),
  );
}

/** Black stones and the lights in them. It stands behind the end of the ramp, which is 0 / 0 here, and looks to the west. */
function tower(): [stones: BufferGeometry, lights: BufferGeometry] {
  const parts: BufferGeometry[] = [];
  const lights: BufferGeometry[] = [];
  /** Eight sides with ribs that end in points, and high slits between them */
  const spire = (east: number, south: number, radius: number, foot: number, high: number, tiers: number) => {
    const place = (part: BufferGeometry) => part.translate(east, 0, south);
    const profile: [number, number][] = [[radius * 0.2, foot], [radius * 1.12, foot + radius * 1.6]];
    for (let tier = 0; tier < tiers; tier++) {
      const [low, top, size] = [(high * tier) / tiers, (high * (tier + 1)) / tiers, radius * (1 - tier * 0.17)];
      profile.push([size * 1.12, low + 0.5], [size, low + 2], [size * 0.94, top - 2.5], [size * 1.1, top - 1], [size * 1.1, top]);
      for (let side = 0; side < 8; side++) {
        const angle = (side / 8) * Math.PI * 2;
        const slit = (top - low) * 0.56;
        lights.push(place(box(size * 0.13, slit, 0.3).translate(0, low + (top - low) * 0.48, size * 0.915).rotateY(angle)), place(cone(size * 0.092, size * 0.3, 4).translate(0, low + (top - low) * 0.48 + slit / 2, size * 0.9).rotateY(angle)));
        parts.push(place(tube([[0, low, size * 1.15], [0, low + (top - low) * 0.6, size * 1.06], [0, top + size * 0.5, size * 1.2]], [size * 0.09, size * 0.07, 0.04], 5).rotateY(angle + Math.PI / 8)));
      }
    }
    const last = radius * (1 - (tiers - 1) * 0.17);
    profile.push([last * 0.62, high + last * 0.9], [last * 0.2, high + last * 3], [0.03, high + last * 4.6]);
    parts.push(place(turned(profile, 8, Math.PI / 8)));
  };
  spire(30, 0, 19, -78, 96, 4);
  for (const side of [-1, 1]) {
    spire(17, side * 25, 8.5, -52, 58, 3);
    spire(40, side * 37, 9.5, -60, 74, 3);
    /* bows from the outer towers to the middle */
    for (const up of [26, 50]) parts.push(tube([[17, up - 8, side * 24], [20, up + 3, side * 17], [26, up + 8, side * 9]], [1.5, 1.1, 1], 6));
    parts.push(tube([[4, -14, side * 11], [3, 9, side * 14], [1, 24, side * 10], [0, 34, 0]], [3, 2.2, 1.8, 1.5], 8), tube([[2, 22, side * 12], [-1, 32, side * 17], [-4, 45, side * 15]], [1.6, 1.1, 0.05], 7));
  }
  parts.push(box(26, 5, 46).translate(16, -2.6, 0), rod(23, 5, 34, 9).rotateX(Math.PI).translate(18, -22, 0));
  /* the door, with a cold light behind it */
  for (let bow = 0; bow < 4; bow++) parts.push(tube([[6 + bow, 0, 9 - bow * 0.8], [6 + bow, 12 - bow, 9.4 - bow * 0.8], [6 + bow, 20 - bow * 1.4, 0], [6 + bow, 12 - bow, -9.4 + bow * 0.8], [6 + bow, 0, -9 + bow * 0.8]], [1, 0.9, 1.1, 0.9, 1], 7));
  lights.push(box(0.3, 13, 7).translate(10.6, 6.5, 0));
  return [join(...parts), join(...lights)];
}

export function buildLanding(): Group {
  const origin = toScene([MIDDLE.x, MIDDLE.y, MIDDLE.level]);
  const look = { floor: stone(200, 10, 8, { paving: "landing", middle: [MIDDLE.x, MIDDLE.y], markings: 0, dirt: 0 }), isFlat: true, wall: 0x0d1113, depth: 90, rim: { width: 30, height: 12, color: 0x161c1f } };
  const black = clearView(addRelief(new MeshStandardMaterial({ color: 0x1b2226, roughness: 0.6, metalness: 0.25 }), { contrast: 1.2, depth: 1.2, grain: [1, 0.35, 1] }), origin);
  const light = clearView(new MeshBasicMaterial({ color: 0x86b9c6 }), origin);
  const ice = clearView(new MeshStandardMaterial({ color: 0xbfd9ea, emissive: 0x39627c, roughness: 0.25, flatShading: true }), origin);
  const [stones, lights] = tower();
  const end = at(RAMP.to, RAMP.high, 0);
  const crystals = CRYSTALS.flatMap(([east, south]) => [[0, 0, 9, 2.6], [1.7, 0.7, 5.2, 1.7], [-1.4, 1.2, 4, 1.5], [0.4, -1.8, 4.6, 1.5]].map(([x, z, high, wide]) => shard(wide, high).translate(east * METERS + x, high / 2 - 0.3, south * METERS + z)));
  const plates = CRYSTALS.map(([east, south]) => join(turned([[4.4, 0], [4.1, 0.5], [3.3, 0.6], [0.02, 0.6]], 20), ring(3.9, 0.22).rotateX(Math.PI / 2).translate(0, 0.6, 0)).translate(...at(east, 0, south)));
  const object = new Group();
  for (const [geometry, material] of [[join(legs(), thorns(), stairs(), ...plates), black], [stones.translate(...end), black], [lights.translate(...end), light], [join(...crystals), ice]] as const) {
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(origin);
    mesh.receiveShadow = true;
    object.add(mesh);
  }
  object.add(buildPlatform(LANDING.blueprint, new Floor([[MIDDLE.x, MIDDLE.y, MIDDLE.level]], LANDING.blueprint, true), look));
  return object;
}

/** Souls that come to the landing from both sides, for the scenery "soul-streams". Heights are those above another floor. */
export function landingStreams(floor: number): [x: number, y: number, up: number][][] {
  const lines = [[[-7600, -5600, 1500], [-4300, -4000, 700], [-3300, -2500, 300], [-2600, -900, 40]], [[-7000, 3600, 900], [-4300, 1600, 380], [-3200, 1000, 160], [-2400, 500, 30]]];
  return lines.map((line) => line.map(([east, south, up]) => [MIDDLE.x + east, MIDDLE.y - south, up + floor - MIDDLE.level]));
}
