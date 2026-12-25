/* Decides what the arena of a log consists of: its platforms, and what is around them. */
import { Group, Matrix4, Vector3 } from "three";
import { encounters } from "../../data/index.ts";
import type { Replay } from "../../replay/model.ts";
import { METERS } from "../space.ts";
import { cutOut, loadBlueprint, roundBlueprint, type Blueprint } from "./blueprint.ts";
import type { FixtureStyle, Parts } from "./fixtures/parts.ts";
import { buildRings } from "./fixtures/rings.ts";
import { buildHall, rectangle, type HallLook } from "./hall.ts";
import { collectSamples, splitStages, type Sample } from "./heights.ts";
import { buildSinkingPlatforms, findJets, findSinkingPlatforms, WATER_LEVEL } from "./sinking-platforms.ts";
import { findStackedPlatforms, type StackedPlatform } from "./stacked-platforms.ts";
import { buildStream } from "./streams.ts";
import type { Theme } from "./theme.ts";
import { DEMONIC_REALM, LOCKDOWN, themeOf } from "./themes.ts";

/** Around the positions of the players, for arenas without a picture */
const MARGIN = 350;

export interface StagePlan {
  blueprint: Blueprint;
  theme: Theme;
  samples: Sample[];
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
}

const DEIMOS_PLATFORM = { x: -8411.7, y: 3089, radius: 1138 };
const DEMONIC_PLATFORM = { x: -8092.6, y: 4177, radius: 1088 };
/** From the map in the game */
const DEIMOS_HALL = [-10800, -7200, -5900, 0].map((value) => value * METERS) as [number, number, number, number];
const DEIMOS_WALLS: HallLook = { stone: 0x59666b, dark: 0x10191c, leaf: 0x2f5a2c, storeys: [2, 4] };
const JET_SIZE = new Vector3(9, 26, 1);

const HORROR_FLOOR = { x: -10613, y: 854, radius: 1640 };
const QADIM_CENTER = { x: -7418, y: 12078, radius: 3300 };
const GORSEVAL_PLATFORM = { x: 1569, y: -4500, radius: 1905 };

function planDeimos(stages: Sample[][]): StagePlan[] {
  return stages.map((samples): StagePlan => {
    const isRealm = samples[0][2] < -9000;
    const { x, y, radius } = isRealm ? DEMONIC_PLATFORM : DEIMOS_PLATFORM;
    const blueprint = roundBlueprint(x, y, radius);
    return {
      blueprint,
      surroundings: blueprint,
      theme: isRealm ? DEMONIC_REALM : LOCKDOWN,
      samples,
      decorate: isRealm ? undefined : ({ detail }, water) => ({ object: buildHall(rectangle(...DEIMOS_HALL), water - 2, DEIMOS_WALLS, detail), update: () => {} }),
    };
  });
}

/** The players are on the sinking platforms, so the lowest place for the camera is at the water. */
function planLargos(replay: Replay, theme: Theme, samples: Sample[], picture: Blueprint): StagePlan {
  return {
    blueprint: picture,
    surroundings: picture,
    theme,
    samples: samples.map(([x, y]) => [x, y, WATER_LEVEL - theme.below.depth]),
    buildGround: (_, style) => buildSinkingPlatforms(findSinkingPlatforms(replay, picture), style),
    decorate: ({ detail }, water) => {
      const places = findJets(picture).flatMap(([x, y]) => [0, 1].map((turn) => new Matrix4().makeRotationY((turn * Math.PI) / 2).scale(JET_SIZE).setPosition(x * METERS, water, -y * METERS)));
      const jets = buildStream("steam", 0xbfe8ff, places, detail);
      return { object: new Group().add(jets.mesh), update: (time) => jets.update(time / 1000) };
    },
  };
}

/** The circle where the players were almost all of the time */
export function areaOf(samples: Sample[]): { x: number; y: number; radius: number } {
  const range = (values: number[]) => {
    const sorted = values.sort((a, b) => a - b);
    const last = sorted.length - 1;
    return [sorted[Math.floor(last * 0.01)], sorted[Math.ceil(last * 0.99)]];
  };
  const [left, right] = range(samples.map(([x]) => x));
  const [bottom, top] = range(samples.map(([, y]) => y));
  return { x: (left + right) / 2, y: (bottom + top) / 2, radius: Math.hypot(right - left, top - bottom) / 2 + MARGIN };
}

/** A round platform, for pictures that show more than that */
function roundPart(picture: Blueprint | undefined, { x, y, radius }: { x: number; y: number; radius: number }): Blueprint {
  const blueprint = roundBlueprint(x, y, radius);
  return { ...blueprint, image: picture && cutOut(picture, blueprint.rect) };
}

/** For encounters where the ground is more than one platform that stays as it is */
function planSpecial(replay: Replay, theme: Theme, stages: Sample[][], picture: Blueprint | undefined): StagePlan[] | undefined {
  const samples = stages.flat();
  const has = (kind: string) => replay.fixtures.some((fixture) => fixture.kind === kind);
  switch (replay.encounter) {
    case "Deimos":
      return planDeimos(stages);
    case "TwinLargos":
      return picture && [planLargos(replay, theme, samples, picture)];
    case "Sabir": {
      const { large, small } = picture ? findStackedPlatforms(samples, picture) : { large: [], small: [] };
      return large.length > 0 ? large.map((platform, index) => ({ ...platform, theme, ...(index === 0 && { surroundings: picture, further: small }) })) : undefined;
    }
    case "Gorseval": {
      const blueprint = roundPart(undefined, GORSEVAL_PLATFORM);
      return [{ blueprint, surroundings: blueprint, theme, samples: stages[0] }];
    }
    case "SoullessHorror": {
      const blueprint = roundPart(picture, HORROR_FLOOR);
      const rings = replay.fixtures.filter((fixture) => fixture.kind === "ring");
      return [{ blueprint, surroundings: blueprint, theme, samples: stages[0], buildGround: has("ring") ? (level, style) => buildRings(rings, blueprint, level, style) : undefined }];
    }
    case "Qadim": {
      const blueprint = roundPart(undefined, QADIM_CENTER);
      const heights = replay.fixtures.flatMap(({ path }) => [...path.points].filter((_, index) => index % 3 === 2));
      return [{ blueprint, surroundings: blueprint, theme, samples, lowest: Math.max(...heights), buildGround: () => undefined }];
    }
    case "Adina":
      return picture && has("tile") ? [{ blueprint: picture, surroundings: picture, theme, samples: stages[0], buildGround: () => undefined }] : undefined;
    default:
      return undefined;
  }
}

export async function planStages(replay: Replay): Promise<StagePlan[]> {
  const samples = collectSamples(replay.actors);
  const stages = samples.length > 0 ? splitStages(samples) : [[[0, 0, 0] as Sample]];
  const info = encounters[replay.bossId];
  const theme = themeOf(info);
  const picture = info?.arena && (await loadBlueprint(info.arena, stages[0].filter((_, index) => index % 20 === 0).map(([x, y]) => [x, y])));
  const special = planSpecial(replay, theme, stages, picture);
  if (special) return special;
  return stages.map((own) => {
    const isOnPicture = picture && own.filter(([x, y]) => picture.isGround(x, y)).length > own.length * 0.5;
    const { x, y, radius } = areaOf(own);
    const blueprint = isOnPicture ? picture : roundBlueprint(x, y, radius);
    return { blueprint, surroundings: blueprint, theme, samples: own };
  });
}
