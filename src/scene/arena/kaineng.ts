/* The roofs above New Kaineng City: a large one, a smaller one above it with only a line for floating discs between them, and the high roofs where the guards of Minister Li wait */
import { Group, Vector3 } from "three";
import { METERS } from "../space.ts";
import { combineBlueprints, cutOut, polygonBlueprint, type Blueprint, type Outline } from "./blueprint.ts";
import type { Sample } from "./heights.ts";
import type { StagePlan } from "./plans.ts";
import { buildRailing, placePagodas, type PagodaPlace } from "./scenery/pagodas.ts";
import { Site } from "./site.ts";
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
const RED_WOOD = 0x8a2018;
const TEAL_STONE = 0x24565c;
const LOOK = { wall: 0x46302a, roof: 0x2c4a55, lights: [0xffb25a, 0xffd89a, 0x7cf5cf] };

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
  const [start, end] = [sideOf(UPPER, 1), sideOf(LOWER, -1)];
  const rails = [UPPER, LOWER].flatMap((roof) => {
    const site = new Site(polygonBlueprint(corners(roof)), 0, -roof.z * METERS);
    return site.edges(RAIL_STEP).flat().map((edge) => ({ ...edge, y: site.floor }));
  });
  const isFree = ({ x, z }: { x: number; z: number }) => [start, end].every((place) => Math.hypot(x - place.x, z - place.z) > GAP / 2 + 0.6);
  const towers = LOOKOUTS.map(({ x, y, z, width, depth, degrees }): PagodaPlace => ({
    x: x * METERS, z: -y * METERS, top: -z * METERS, turn: (degrees * Math.PI) / 180, width: (width / 2) * METERS, depth: (depth / 2) * METERS, storeys: 6, hasFlatRoof: true,
  }));
  return { object: new Group().add(buildRailing(rails.filter(isFree), { wood: RED_WOOD, stone: TEAL_STONE }), placePagodas(towers, LOOK)), update: () => {} };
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
