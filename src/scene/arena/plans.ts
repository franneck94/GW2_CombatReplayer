/* Decides what the arena of a log consists of: its platforms, and what is around them. */
import { encounters } from "../../data/index.ts";
import type { Replay } from "../../replay/model.ts";
import { loadBlueprint, roundBlueprint, type Blueprint } from "./blueprint.ts";
import type { FixtureStyle, Parts } from "./fixtures/parts.ts";
import { collectSamples, splitStages, type Floor, type Sample } from "./heights.ts";
import { planSpecial } from "./special-plans.ts";
import type { StackedPlatform } from "./stacked-platforms.ts";
import type { Theme } from "./theme.ts";
import { themeOf } from "./themes.ts";

/** Around the positions of the players, for arenas without a picture */
const MARGIN = 350;
/** How bright the ground is in pictures that also show what is around it */
const GROUND_BRIGHTNESS: Record<string, number> = { XunlaiJadeJunkyard: 130 };

export interface Disc {
  x: number;
  y: number;
  radius: number;
}

export interface StagePlan {
  blueprint: Blueprint;
  theme: Theme;
  samples: Sample[];
  /** If the height of the ground is known. Usually it is found from the samples. */
  floor?: Floor;
  /** For what is around it, which can be more than this platform. Without it there is nothing. */
  surroundings?: Blueprint;
  /** Instead of the usual platform, at the level of the floor. It has nothing if the fixtures of the replay are the ground. */
  buildGround?: (level: number, style: FixtureStyle) => Parts | undefined;
  /** Small platforms where the players only pass through, so that the overview does not go there */
  further?: StackedPlatform[];
  /** Something that only this arena has. The surface is the height of the water or ground around it in the scene. */
  decorate?: (style: FixtureStyle, surface: number) => Parts;
  /** The lowest height in the game where somebody stands, if it is not that of the floor */
  lowest?: number;
  /** The parts of a large platform, each one with an overview of its own. Usually it shows where the players were most of the time. */
  rooms?: Disc[];
  /** So wide that things in its middle can stand between the camera and the players */
  isWide?: boolean;
  /** Far away from the other stages, so that nothing of them is visible from here, not even the platform */
  isApart?: boolean;
  /** The players go from one room to the next, so that the overview goes with them. */
  isWay?: boolean;
}

/** The circle where the players were almost all of the time */
export function areaOf(samples: Sample[]): Disc {
  const range = (values: number[]) => {
    const sorted = values.sort((a, b) => a - b);
    const last = sorted.length - 1;
    return [sorted[Math.floor(last * 0.01)], sorted[Math.ceil(last * 0.99)]];
  };
  const [left, right] = range(samples.map(([x]) => x));
  const [bottom, top] = range(samples.map(([, y]) => y));
  return { x: (left + right) / 2, y: (bottom + top) / 2, radius: Math.hypot(right - left, top - bottom) / 2 + MARGIN };
}

export async function planStages(replay: Replay): Promise<StagePlan[]> {
  const samples = collectSamples(replay.actors);
  const stages = samples.length > 0 ? splitStages(samples) : [[[0, 0, 0] as Sample]];
  const info = encounters[replay.bossId];
  const theme = themeOf(info);
  const picture = info?.arena && (await loadBlueprint(info.arena, stages[0].filter((_, index) => index % 20 === 0).map(([x, y]) => [x, y]), GROUND_BRIGHTNESS[info.key]));
  const special = planSpecial(replay, theme, stages, picture);
  if (special) return special;
  return stages.map((own) => {
    const isOnPicture = picture && own.filter(([x, y]) => picture.isGround(x, y)).length > own.length * 0.5;
    const { x, y, radius } = areaOf(own);
    const blueprint = isOnPicture ? picture : roundBlueprint(x, y, radius);
    return { blueprint, surroundings: blueprint, theme, samples: own };
  });
}
