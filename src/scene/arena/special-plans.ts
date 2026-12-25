/* The arenas that are more than one platform that stays as it is, or that look different from their picture */
import { Group, Matrix4, Vector3 } from "three";
import type { Fixture, Replay } from "../../replay/model.ts";
import { METERS } from "../space.ts";
import { cutOut, polygonBlueprint, roundBlueprint, type Blueprint, type Outline } from "./blueprint.ts";
import { buildRings } from "./fixtures/rings.ts";
import { buildHall, rectangle, type HallLook } from "./hall.ts";
import type { Sample } from "./heights.ts";
import { planKaineng } from "./kaineng.ts";
import type { Disc, StagePlan } from "./plans.ts";
import { buildSinkingPlatforms, findJets, findSinkingPlatforms, WATER_LEVEL } from "./sinking-platforms.ts";
import { findStackedPlatforms } from "./stacked-platforms.ts";
import { buildStream } from "./streams.ts";
import type { Theme } from "./theme.ts";
import { DEMONIC_REALM, LOCKDOWN } from "./themes.ts";

/** Their pictures show more than the platform, or an edge that is not round. */
const DISCS: Record<string, Disc> = {
  Gorseval: { x: 1569, y: -4500, radius: 1905 },
  KeepConstruct: { x: -3876, y: 9341, radius: 1236 },
  SoullessHorror: { x: -10613, y: 854, radius: 1640 },
  Qadim: { x: -7418, y: 12078, radius: 3300 },
  CosmicObservatory: { x: 302, y: 916, radius: 1478 },
};
/** The three places where Ankka fights, with ramps between them */
const JUNKYARD_ROOMS: Disc[] = [{ x: -3980, y: -60, radius: 1750 }, { x: 1950, y: 1200, radius: 1750 }, { x: -2150, y: 4870, radius: 1350 }];
const DEIMOS_PLATFORM: Disc = { x: -8411.7, y: 3089, radius: 1138 };
const DEMONIC_PLATFORM: Disc = { x: -8092.6, y: 4177, radius: 1088 };
/** From the map in the game */
const DEIMOS_HALL = [-10800, -7200, -5900, 0].map((value) => value * METERS) as [number, number, number, number];
const DEIMOS_WALLS: HallLook = { stone: 0x59666b, dark: 0x10191c, leaf: 0x2f5a2c, storeys: [2, 4] };
const JET_SIZE = new Vector3(9, 26, 1);

/** The corners of the place where Samarog fights, and the round entrance in the west */
const SAMAROG_CORNERS: Outline = [[-5022, 1604], [-2857, 1525], [-2724, 4760], [-4888, 4841], [-4937, 3680]];
const SAMAROG_ENTRANCE = { x: -5867, y: 3050, radius: 630 };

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

/** In the picture the edge is hidden by the spears around it. */
function samarogBlueprint(): Blueprint {
  const { x, y, radius } = SAMAROG_ENTRANCE;
  const entrance = Array.from({ length: 9 }, (_, index): [number, number] => {
    const angle = Math.PI / 2 + (index / 8) * Math.PI;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });
  return polygonBlueprint([...SAMAROG_CORNERS, ...entrance, [-4989, 2420]]);
}

function heightsOf(fixtures: Fixture[]): number[] {
  return fixtures.flatMap(({ path }) => [...path.points].filter((_, index) => index % 3 === 2));
}

export function planSpecial(replay: Replay, theme: Theme, stages: Sample[][], picture: Blueprint | undefined): StagePlan[] | undefined {
  const samples = stages.flat();
  const has = (kind: string) => replay.fixtures.some((fixture) => fixture.kind === kind);
  const only = (blueprint: Blueprint, extra: Partial<StagePlan> = {}): StagePlan[] => [{ blueprint, surroundings: blueprint, theme, samples: stages[0], ...extra }];
  /** A round platform, with the part of the picture that shows it */
  const disc = (isPainted = true) => {
    const { x, y, radius } = DISCS[replay.encounter];
    const blueprint = roundBlueprint(x, y, radius);
    return { ...blueprint, image: isPainted && picture ? cutOut(picture, blueprint.rect) : undefined };
  };
  switch (replay.encounter) {
    case "Deimos":
      return planDeimos(stages);
    case "TwinLargos":
      return picture && [planLargos(replay, theme, samples, picture)];
    case "Sabir": {
      const { large, small } = picture ? findStackedPlatforms(samples, picture) : { large: [], small: [] };
      return large.length > 0 ? large.map((platform, index) => ({ ...platform, theme, ...(index === 0 && { surroundings: picture, further: small }) })) : undefined;
    }
    case "Samarog":
      return only(samarogBlueprint());
    case "Gorseval":
      return only(disc(false));
    case "KeepConstruct":
    case "CosmicObservatory":
      return only(disc());
    case "SoullessHorror": {
      const blueprint = disc();
      const rings = replay.fixtures.filter((fixture) => fixture.kind === "ring");
      return only(blueprint, { buildGround: has("ring") ? (level, style) => buildRings(rings, blueprint, level, style) : undefined });
    }
    case "Qadim":
      return only(disc(false), { samples, lowest: Math.max(...heightsOf(replay.fixtures)), buildGround: () => undefined });
    case "Adina":
      return picture && has("tile") ? only(picture, { buildGround: () => undefined }) : undefined;
    case "XunlaiJadeJunkyard":
      return picture && only(picture, { rooms: JUNKYARD_ROOMS });
    case "KainengOverlook":
      return [planKaineng(theme, samples, picture)];
    default:
      return undefined;
  }
}
