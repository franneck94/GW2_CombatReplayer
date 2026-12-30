/* The roofs above New Kaineng City: a large one, a smaller one above it with only a line for floating discs between them, and the high roofs where the guards of Minister Li wait */
import { Group, Vector3 } from "three";
import { METERS } from "../space.ts";
import { combineBlueprints, cutOut, polygonBlueprint, type Blueprint, type Outline } from "./blueprint.ts";
import type { Sample } from "./heights.ts";
import type { StagePlan } from "./plans.ts";
import { buildOverlook, type OverlookPlan, type Spot } from "./scenery/overlook.ts";
import { buildRailing } from "./scenery/pagodas.ts";
import type { Theme } from "./theme.ts";

/** In the game, with the angle in degrees counterclockwise from the east. A height gets smaller higher up. */
interface Roof {
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  degrees: number;
}

const LOWER: Roof = { x: -21480, y: -14637, z: -10480, width: 1462, depth: 1788, degrees: 36.5 };
const UPPER: Roof = { x: -23143, y: -15877, z: -10810, width: 954, depth: 954, degrees: 36.5 };
const LOOKOUTS: Roof[] = [
  { x: -24141, y: -14031, z: -11510, width: 641, depth: 525, degrees: 39.5 },
  { x: -18821, y: -15376, z: -11489, width: 641, depth: 525, degrees: 39.5 },
  { x: -21353, y: -17367, z: -11508, width: 641, depth: 525, degrees: 39.5 },
  { x: -21692, y: -11701, z: -11508, width: 640, depth: 525, degrees: 33.5 },
  { x: -23413, y: -11224, z: -11522, width: 455, depth: 372, degrees: 39.5 },
  { x: -19646, y: -17130, z: -11563, width: 455, depth: 372, degrees: 39.5 },
  { x: -19019, y: -12718, z: -11508, width: 371, depth: 387, degrees: 36 },
];
/** Where the railings are open for the discs, see fixtures/discs.ts */
const GAP = 5.4;
const RAIL_STEP = 2.2;
const RAILING = { wood: 0xa83418, feet: 0x1f6474, caps: 0x8c7436 };

/** What is around was measured in inches to the east and south of this place. */
const MIDDLE = { x: -21492, y: -14768, z: -10482 };
const spotOf = ({ x, y, z, degrees }: Roof, down = 0): Spot => [x - MIDDLE.x, MIDDLE.y - y, MIDDLE.z - z - down, degrees];
const halfOf = ({ width, depth }: Roof): [number, number] => [(width / 2) * METERS, (depth / 2) * METERS];
/** The one that stands on the wall of the palace needs no tower of its own. */
const [ON_PALACE, RED_TOWER] = [5, 6];
const CITY: OverlookPlan = {
  towers: LOOKOUTS.flatMap((roof, index) => (index === ON_PALACE ? [] : [{ at: spotOf(roof), half: halfOf(roof), isRed: index === RED_TOWER }])),
  bases: [{ at: spotOf(LOWER), half: halfOf(LOWER) }, { at: spotOf(UPPER), half: halfOf(UPPER), isCrate: true }],
  gate: [-2490, 1730, 330, 126.5],
  palaces: [{ at: [2050, 2590, 1060, 226], half: [15, 9] }, { at: [-1450, -4300, 900, -36], half: [12, 11] }],
  houses: [
    { at: [-2650, 1480, -230, 36.5], half: [5.6, 4] }, { at: [-2270, 2000, -230, 36.5], half: [5.6, 4] }, { at: [-2050, -1750, 90, 36.5], half: [13, 5] }, { at: [-1700, -2300, 60, 126.5], half: [9, 5] },
    { at: [1150, -750, -1000, 126.5], half: [17, 8] }, { at: [1950, -450, -1050, 36.5], half: [14, 9] }, { at: [700, -2000, -950, 36.5], half: [18, 9] }, { at: [1500, -2700, -1000, 126.5], half: [16, 9] }, { at: [2900, -900, -1000, 36.5], half: [17, 10] },
    { at: [-1900, 200, -1100, 126.5], half: [15, 8] }, { at: [-3300, 600, -900, 36.5], half: [16, 9] }, { at: [-900, 2700, -900, 36.5], half: [17, 9] }, { at: [-1700, 3300, -950, 126.5], half: [16, 9] }, { at: [900, 3100, -850, 126.5], half: [13, 8] }, { at: [-3700, -1700, -700, 36.5], half: [17, 10] },
    { at: [3500, 1500, -700, 126.5], half: [15, 9] }, { at: [-2900, -2700, -600, 126.5], half: [16, 9] }, { at: [3100, -2700, -900, 36.5], half: [16, 9] }, { at: [-3100, 3000, -900, 126.5], half: [17, 10] },
  ],
  gardens: [
    { at: [-850, -1500, -520, 36.5], half: [15, 11], trees: [[-6, -4, 1.5], [7, 4, 1.3], [-10, 6, 1], [11, -6, 1.1]] },
    { at: [1330, 1180, -470, 36.5], half: [19, 13], trees: [[-11, 7, 1.4], [3, 5, 1.6], [13, -6, 1.2], [-4, -6, 1], [15, 8, 1.1]] },
    { at: [2850, 1650, -40, 46], half: [9, 8], trees: [[-3, 2, 1.7], [4, -3, 1.4]] },
  ],
  bridge: { from: [592, -570], to: [1410, -1170], width: 5, lift: 7 },
};

function corners({ x, y, width, depth, degrees }: Roof): Outline {
  const angle = (degrees * Math.PI) / 180;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sideX, sideY]) => {
    const [along, across] = [(sideX * width) / 2, (sideY * depth) / 2];
    return [x + along * Math.cos(angle) - across * Math.sin(angle), y + along * Math.sin(angle) + across * Math.cos(angle)];
  });
}

/** The middle of the side that looks to the other roof, in the scene */
function sideOf({ x, y, z, width, degrees }: Roof, direction: 1 | -1): Vector3 {
  const angle = (degrees * Math.PI) / 180;
  return new Vector3(x + Math.cos(angle) * direction * (width / 2), -z, -(y + Math.sin(angle) * direction * (width / 2))).multiplyScalar(METERS);
}

function decorate() {
  const open = [sideOf(UPPER, 1), sideOf(LOWER, -1), sideOf(LOWER, 1)];
  const rails = [UPPER, LOWER].flatMap((roof) => corners(roof).flatMap(([x, y], index, outline) => {
    const [toX, toY] = outline[(index + 1) % outline.length];
    const count = Math.round((Math.hypot(toX - x, toY - y) * METERS) / RAIL_STEP);
    return Array.from({ length: count }, (_, piece) => {
      const part = (piece + 0.5) / count;
      return { x: (x + (toX - x) * part) * METERS, y: -roof.z * METERS, z: -(y + (toY - y) * part) * METERS, angle: Math.atan2(toY - y, toX - x) };
    });
  }));
  const isFree = ({ x, z }: { x: number; z: number }) => open.every((place) => Math.hypot(x - place.x, z - place.z) > GAP / 2 + 0.6);
  const city = buildOverlook(CITY, new Vector3(MIDDLE.x, -MIDDLE.z, -MIDDLE.y).multiplyScalar(METERS));
  return { object: new Group().add(buildRailing(rails.filter(isFree), RAILING), city), update: () => {} };
}

export function planKaineng(theme: Theme, samples: Sample[], picture: Blueprint | undefined): StagePlan {
  const parts = [LOWER, UPPER].map((roof) => polygonBlueprint(corners(roof)));
  const blueprint = combineBlueprints(parts);
  if (picture) blueprint.image = cutOut(picture, blueprint.rect);
  /* nobody has to be on a roof to know how high it is */
  const known = [LOWER, UPPER].flatMap(({ x, y, z }) => Array.from({ length: 5 }, (): Sample => [x, y, z]));
  const further = LOOKOUTS.map((roof) => ({ blueprint: polygonBlueprint(corners(roof)), samples: [[roof.x, roof.y, roof.z] as Sample] }));
  return { blueprint, surroundings: combineBlueprints([...parts, ...further.map((roof) => roof.blueprint)]), theme, samples: [...samples, ...known], further, decorate };
}
