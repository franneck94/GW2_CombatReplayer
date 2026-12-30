/*
 * The frozen lake in the Shiverpeaks Pass where the Icebrood Construct is fought. A gorge lies in the west and the north,
 * with a broken bridge over it. Everything was measured in the map of the game, in inches to the east and south of the middle.
 */
import type { Outline } from "./blueprint.ts";
import type { Icefalls } from "./scenery/icefalls.ts";
import { middleOf } from "./theme.ts";

type Place = [east: number, south: number];

const PASS = { x: -30735, y: -9798 };
/** In the game */
export const passAt = ([east, south]: Place): Place => [PASS.x + east, PASS.y - south];

const EDGE: Place[] = [
  [-1700, 520], [-1631, 60], [-1510, -121], [-1498, -314], [-1341, -471], [-1353, -737], [-1160, -882], [-665, -1390], [-471, -1365], [-363, -1571], [-73, -1462], [157, -1595], [411, -1450], [689, -1438], [725, -1680],
  [967, -1704], [1000, -1500], [720, -1000], [900, -700], [1250, -480], [1380, -200], [1340, 100], [1400, 450], [1700, 700], [2000, 950], [1850, 1180], [1480, 1330], [1414, 1523], [1257, 1571], [1063, 1571], [979, 1341], [810, 1245],
  [435, 1180], [145, 1300], [-242, 1240], [-435, 1305], [-689, 1353], [-858, 1300], [-1088, 1414], [-1390, 1293], [-1620, 943], [-1400, 800], [-1317, 556], [-1480, 447],
];
export const PASS_OUTLINE: Outline = EDGE.map(passAt);

/** The middle of the floor, from the middle above */
const FLOOR = middleOf(EDGE);

const part = (value: number) => Math.min(1, Math.max(0, value));
const onFloor = (x: number, y: number): Place => [x / 0.0254 + FLOOR[0], y / 0.0254 + FLOOR[1]];

/** How much of the ice is free of snow, at a place in meters from the middle of the floor */
export function iceAt(x: number, y: number): number {
  const [east, south] = onFloor(x, y);
  return part((1.12 - Math.hypot(east / 1150, south / 1050)) * 3.2);
}

/** Bare stone where the wind blows over the edge of the gorge */
export function ledgeAt(x: number, y: number): number {
  const [east, south] = onFloor(x, y);
  return 0.6 * part((Math.hypot(east / 1330, south / 1330) - 1) * 6) * part((-east - south * 0.8 - 500) / 500);
}

/** Ice behind the gorge and in the north that looks like the horns and the back of a dragon. From the middle of the floor, with heights above it */
export const PASS_HORNS: Icefalls["horns"] = ([
  { radius: 420, line: [[-4300, 700, -1000], [-4350, 250, 700], [-4300, -400, 1500], [-4250, -1100, 1300], [-4200, -1700, 500]] },
  { radius: 260, line: [[-4300, -250, 1300], [-4320, -350, 2100], [-4300, -700, 2800], [-4250, -1150, 3396]] },
  { radius: 210, line: [[-4300, 150, 1000], [-4330, 100, 1800], [-4300, -150, 2400], [-4260, -500, 2850]] },
  { radius: 170, line: [[-4280, -800, 1300], [-4300, -950, 1900], [-4260, -1250, 2300], [-4200, -1600, 2500]] },
  { radius: 300, line: [[-1900, -4400, 900], [-1500, -4430, 1500], [-1000, -4450, 1600], [-400, -4430, 1300]] },
  { radius: 200, line: [[-1300, -4430, 1500], [-1150, -4440, 2000], [-850, -4440, 2350], [-450, -4420, 2560]] },
  { radius: 160, line: [[-1650, -4430, 1300], [-1580, -4440, 1700], [-1350, -4440, 2050], [-1050, -4430, 2250]] },
] satisfies Icefalls["horns"]).map(({ radius, line }) => ({ radius, line: line.map(([east, south, up]): [number, number, number] => [east - FLOOR[0], south - FLOOR[1], up]) }));
