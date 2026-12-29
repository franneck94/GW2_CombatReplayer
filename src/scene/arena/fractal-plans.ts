/* The arenas of the fractals that have no picture, or whose pictures do not show the edge as it is */
import { Vector3 } from "three";
import { METERS } from "../space.ts";
import { combineBlueprints, polygonBlueprint, roundBlueprint, type Blueprint, type Outline } from "./blueprint.ts";
import type { Parts } from "./fixtures/parts.ts";
import { Floor, median, type Sample } from "./heights.ts";
import { JADE_ISLAND, JADE_ISLETS, JADE_LEVEL } from "./jade-sea.ts";
import { BOSS_START, CAVE_OUTLINE, CaveFloor } from "./kinfall-hall.ts";
import { ENSOLYSS_ROOM, MAMA_ROOM, SIAX_ROOM } from "./nightmare-rooms.ts";
import { ARKK_PLATE, ARTSARIIV_PLATE, SKERRIES, SKORVALD_LEVEL, SKORVALD_ROCK } from "./observatory-platforms.ts";
import type { Disc, StagePlan } from "./plans.ts";
import { buildFrozenShrines } from "./scenery/frozen-shrines.ts";
import { buildJadeIslets, buildSkerries, type Middle } from "./scenery/skerries.ts";
import { THRONE } from "./solitary-throne.ts";
import { SUNQUA_OUTLINE, TERRACE } from "./sunqua-terrace.ts";
import type { Theme } from "./theme.ts";
import { BARRIER, COURT, HALL } from "./wizards-tower.ts";

type Point = [x: number, y: number];

/** Around all of it. Usually an overview shows where the players were, but some groups never leave one place. */
function wholeOf({ rect: [minX, minY, maxX, maxY] }: Blueprint): Disc {
  return { x: (minX + maxX) / 2, y: (minY + maxY) / 2, radius: Math.max(maxX - minX, maxY - minY) / 2 };
}

/** How far a room measured in the game has to move for a replay. Reports only know where everybody is compared to the others, so there one of its places goes to another one. */
function shiftOf(room: Blueprint, samples: Sample[], [fromX, fromY]: Point, [toX, toY]: Point): Point {
  const isInGame = samples.filter(([x, y]) => room.isGround(x, y)).length > samples.length / 2;
  return isInGame ? [0, 0] : [toX - fromX, toY - fromY];
}

const shifted = (outline: Outline, [east, north]: Point) => polygonBlueprint(outline.map(([x, y]) => [x + east, y + north]));

/** The middle of where almost all of the players were */
function middleOfAll(samples: Sample[]): Point {
  return [0, 1].map((axis) => {
    const sorted = samples.map((sample) => sample[axis]).sort((a, b) => a - b);
    const [from, to] = [0.02, 0.98].map((part) => sorted[Math.round((sorted.length - 1) * part)]);
    return (from + to) / 2;
  }) as Point;
}

/** The cave in Kinfall. Reports have no heights, so there it is flat. */
function kinfallCave(samples: Sample[], start: Point): Pick<StagePlan, "floor" | "decorate"> & { blueprint: Blueprint } {
  const shift = shiftOf(polygonBlueprint(CAVE_OUTLINE), samples, [BOSS_START.x, BOSS_START.y], start);
  const blueprint = shifted(CAVE_OUTLINE, shift);
  const floor = shift.some(Boolean) ? new Floor(samples, blueprint, true) : new CaveFloor();
  const { x, y } = wholeOf(blueprint);
  return { blueprint, floor, decorate: ({ detail }) => buildFrozenShrines(floor, shift, new Vector3(x * METERS, 0, -y * METERS), detail) };
}

/** A platform with small islands around it, which have their own heights. Only logs know those. */
function withIslands(theme: Theme, samples: Sample[], blueprint: Blueprint, level: number, islands: Blueprint[], build: (middle: Middle) => Parts): StagePlan[] {
  const onIt = samples.filter(([x, y]) => blueprint.isGround(x, y));
  const hasHeights = onIt.some(([, , z]) => Math.abs(z - level) < 30);
  const { x, y, radius } = wholeOf(blueprint);
  const own = hasHeights ? level : median((onIt.length > 0 ? onIt : samples).map(([, , z]) => z));
  return [{ blueprint, surroundings: combineBlueprints([blueprint, ...islands]), theme, samples: [[x, y, own]], rooms: [{ x, y, radius }], decorate: () => build({ level: own, hasHeights }) }];
}

/** The start is the first place of the boss. */
export function planFractal(encounter: string, theme: Theme, samples: Sample[], start?: Point): StagePlan[] | undefined {
  const only = (blueprint: Blueprint, extra: Partial<StagePlan> = {}): StagePlan[] => [{ blueprint, surroundings: blueprint, theme, samples, rooms: [wholeOf(blueprint)], ...extra }];
  if (encounter === "WhisperingShadow" && start) {
    const { blueprint, ...extra } = kinfallCave(samples, start);
    return only(blueprint, extra);
  }
  switch (encounter) {
    case "MAMA":
      return only(polygonBlueprint(MAMA_ROOM.outline));
    case "Siax":
      return only(polygonBlueprint(SIAX_ROOM.outline));
    case "Ensolyss":
      return only(roundBlueprint(ENSOLYSS_ROOM.x, ENSOLYSS_ROOM.y, ENSOLYSS_ROOM.radius));
    case "Skorvald":
      return withIslands(theme, samples, polygonBlueprint(SKORVALD_ROCK), SKORVALD_LEVEL, SKERRIES.map(({ outline }) => polygonBlueprint(outline)), buildSkerries);
    case "Artsariiv":
      return only(polygonBlueprint(ARTSARIIV_PLATE));
    case "Arkk":
      return only(polygonBlueprint(ARKK_PLATE));
    case "AiKeeperOfThePeak":
      return only(polygonBlueprint(SUNQUA_OUTLINE), { rooms: [TERRACE] });
    case "Kanaxai":
      return withIslands(theme, samples, polygonBlueprint(JADE_ISLAND), JADE_LEVEL, JADE_ISLETS.map(({ x, y, radius }) => roundBlueprint(x, y, radius)), buildJadeIslets);
    case "Eparch":
      return only(polygonBlueprint(COURT.outline), { rooms: [BARRIER] });
    case "CerusAndDeimos":
      return only(shifted(HALL.outline, shiftOf(polygonBlueprint(HALL.outline), samples, HALL.middle, middleOfAll(samples))));
    case "EternalTyrant": {
      const { x, y, radius } = THRONE;
      const [east, north] = shiftOf(roundBlueprint(x, y, radius), samples, [x, y], start ?? middleOfAll(samples));
      return only(roundBlueprint(x + east, y + north, radius));
    }
    default:
      return undefined;
  }
}
