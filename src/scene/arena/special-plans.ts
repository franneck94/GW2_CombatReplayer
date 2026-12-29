/* The arenas that are more than one platform that stays as it is, or that look different from their picture */
import { Vector3 } from "three";
import type { Fixture, Replay } from "../../replay/model.ts";
import { METERS } from "../space.ts";
import { cutOut, polygonBlueprint, roundBlueprint, type Blueprint, type Outline } from "./blueprint.ts";
import { buildCourtyard, buildDebris } from "./courtyard.ts";
import { buildGangway } from "./gangway.ts";
import { buildRings } from "./fixtures/rings.ts";
import { buildLedge } from "./ledge.ts";
import { planRiver } from "./river.ts";
import { HALL_OUTLINE } from "./dhuum-hall.ts";
import { OUTER, TURN } from "./floors/sabetha.ts";
import { buildLockdown } from "./lockdown.ts";
import { SABETHA_MIDDLE } from "./sabetha-camp.ts";
import { buildCannonDecks, DECK_LEDGES } from "./sabetha-decks.ts";
import { buildRig } from "./sabetha-rig.ts";
import { planFractal } from "./fractal-plans.ts";
import { Floor, median, type Sample } from "./heights.ts";
import { planKaineng } from "./kaineng.ts";
import { planLamp } from "./lamp.ts";
import { bowlHeight, buildBasin, RIM } from "./moat.ts";
import type { Disc, StagePlan } from "./plans.ts";
import { buildSinkingPlatforms, findJets, findSinkingPlatforms, WATER_LEVEL } from "./sinking-platforms.ts";
import { findStackedPlatforms } from "./stacked-platforms.ts";
import { buildUraWall } from "./ura-wall.ts";
import { buildDressing, CAVE, type Dressing } from "./scenery/bjora.ts";
import { buildJunkyard } from "./scenery/junkyard.ts";
import { still } from "./scenery/tools.ts";
import { DEN_FLOOR, DEN_OUTLINE } from "./sloth-den.ts";
import type { Theme } from "./theme.ts";
import { VALE_FLOOR } from "./vale-spire.ts";
import { SABIR_HEIGHTS } from "./raid-themes.ts";
import { DEMONIC_REALM, LOCKDOWN } from "./themes.ts";
import { buildLifts } from "./water-jets.ts";

/** Their pictures show more than the platform, or an edge that is not round. */
const DISCS: Record<string, Disc> = {
  ValeGuardian: VALE_FLOOR,
  Gorseval: { x: 1624, y: -4462, radius: RIM },
  KeepConstruct: { x: -3876, y: 9341, radius: 1236 },
  SoullessHorror: { x: -10613, y: 854, radius: 1521 },
  Qadim: { x: -7418, y: 12078, radius: 3300 },
  CosmicObservatory: { x: 302, y: 916, radius: 1478 },
  Boneskinner: CAVE,
  FraenirOfJormag: CAVE,
  SuperKodanBrothers: CAVE,
};
/** The three fights in the same cave of the Bjora Marches, and what stands in it for each of them */
const CAVE_DRESSING: Record<string, Dressing> = { Boneskinner: "torches", SuperKodanBrothers: "lamps", FraenirOfJormag: "ice" };
/** The three places where Ankka fights, with ramps between them */
const JUNKYARD_ROOMS: Disc[] = [{ x: -3980, y: -60, radius: 1750 }, { x: 1950, y: 1200, radius: 1750 }, { x: -2150, y: 4870, radius: 1350 }];
const DEIMOS_PLATFORM: Disc = { x: -8411.7, y: 3089, radius: 1138 };
const DEMONIC_PLATFORM: Disc = { x: -8092.6, y: 4177, radius: 1088 };
/** The height of the first one in the scene */
const DEIMOS_FLOOR = 4013 * METERS;
/** Of the jets that throw players up to the next platform of the largos */
const LIFT_HEIGHT = 15;

/** The corners of the place where Samarog fights, and the round entrance in the west */
const SAMAROG_CORNERS: Outline = [[-5022, 1604], [-2857, 1525], [-2724, 4760], [-4888, 4841], [-4937, 3680]];
const SAMAROG_ENTRANCE = { x: -5867, y: 3050, radius: 630 };

/** Everything below this height is in the lamp. */
const QADIM_LAMP = -2500;
const SABETHA_FLOOR = -2457;
/** The size of the round plates at the sides, in meters */
const PLATE = 4.3;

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
      decorate: isRealm ? undefined : (_, mist) => still(buildLockdown(DEIMOS_PLATFORM, DEIMOS_FLOOR, mist - 12)),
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
      const lifts = buildLifts(findJets(picture).map(([x, y]) => new Vector3(x * METERS, water, -y * METERS)), LIFT_HEIGHT, detail);
      return { object: lifts.object, update: (time) => lifts.update(time / 1000) };
    },
  };
}

/** The floor is a flat bowl, whose height is known, with a rim of rocks around it. */
function gorsevalBasin(blueprint: Blueprint): Partial<StagePlan> {
  const { x, y, radius } = DISCS.Gorseval;
  const samples: Sample[] = [];
  for (let east = -radius; east <= radius; east += 40) {
    for (let north = -radius; north <= radius; north += 40) {
      const distance = Math.hypot(east, north);
      if (distance <= radius) samples.push([x + east, y + north, bowlHeight(distance)]);
    }
  }
  return { floor: new Floor(samples, blueprint), decorate: ({ detail }, surface) => buildBasin(new Vector3(x * METERS, surface, -y * METERS), detail) };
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

/** An octagon with four round plates at its sides. Its picture shows only a rough shape, but the four towers around it are right there. */
function sabethaBlueprint(picture: Blueprint): Blueprint {
  const { x, y } = SABETHA_MIDDLE;
  const place = (radius: number, angle: number): [number, number] => [x + (Math.cos(angle) * radius) / METERS, y - (Math.sin(angle) * radius) / METERS];
  const corners = Array.from({ length: 8 }, (_, side) => {
    const angle = TURN - (side * Math.PI) / 4;
    const corner = place(OUTER / Math.cos(Math.PI / 8), angle - Math.PI / 8);
    if (side % 2 === 1) return [corner];
    /* half a circle that starts and ends at the side */
    const plate = Array.from({ length: 9 }, (_, step) => {
      const [middle, turn] = [place(OUTER, angle), angle + Math.PI / 2 - (step / 8) * Math.PI];
      return [middle[0] + (Math.cos(turn) * PLATE) / METERS, middle[1] - (Math.sin(turn) * PLATE) / METERS] as [number, number];
    });
    return [...plate, corner];
  });
  return { ...picture, outlines: polygonBlueprint(corners.flat()).outlines };
}

/** The cannons stand on decks of their own that are much higher than the platform. */
function planSabetha(theme: Theme, samples: Sample[], picture: Blueprint): StagePlan {
  return {
    blueprint: sabethaBlueprint(picture),
    surroundings: picture,
    theme,
    samples,
    decorate: ({ detail }) => {
      const center = new Vector3(SABETHA_MIDDLE.x * METERS, -SABETHA_FLOOR * METERS, -SABETHA_MIDDLE.y * METERS);
      const rig = buildRig(center, detail);
      return { ...still(rig.object, buildGangway(center), buildCannonDecks()), update: rig.update, ledges: DECK_LEDGES };
    },
  };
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
      const decorate = () => {
        const [minX, minY, maxX, maxY] = large[0].blueprint.rect;
        const center = new Vector3(((minX + maxX) / 2) * METERS, 0, (-(minY + maxY) / 2) * METERS);
        return still(buildCourtyard(center), buildDebris(center));
      };
      return large.length > 0 ? large.map((platform, index) => (index === 0 ? { ...platform, theme, surroundings: picture, further: small, decorate } : { ...platform, theme: SABIR_HEIGHTS })) : undefined;
    }
    case "Slothasor": {
      const blueprint = polygonBlueprint(DEN_OUTLINE);
      return only(blueprint, { floor: new Floor([...stages[0], ...DEN_FLOOR], blueprint) });
    }
    case "Samarog":
      return only(samarogBlueprint());
    case "Dhuum":
      return only(polygonBlueprint(HALL_OUTLINE));
    case "Sabetha":
      return picture && [planSabetha(theme, stages[0], picture)];
    case "ValeGuardian":
      return only(disc(false));
    case "Gorseval":
      return only(disc(false), gorsevalBasin(disc(false)));
    case "KeepConstruct":
    case "CosmicObservatory":
      return only(disc());
    case "Boneskinner":
    case "SuperKodanBrothers":
    case "FraenirOfJormag": {
      /* the picture of each of them shows a smaller place than the cave is */
      const level = -median(stages[0].map((sample) => sample[2])) * METERS;
      return only(disc(false), { decorate: () => buildDressing(CAVE_DRESSING[replay.encounter], level) });
    }
    case "River":
      return [planRiver(theme)];
    case "SoullessHorror": {
      const blueprint = disc(false);
      const rings = replay.fixtures.filter((fixture) => fixture.kind === "ring");
      return only(blueprint, {
        buildGround: has("ring") ? (level, style) => buildRings(rings, blueprint, level, style) : undefined,
        decorate: ({ detail }) => buildLedge(new Vector3(blueprint.circle!.x * METERS, 0, -blueprint.circle!.y * METERS), detail),
      });
    }
    case "Qadim":
      return [
        ...only(disc(false), { samples: samples.filter(([, , z]) => z < QADIM_LAMP), lowest: Math.max(...heightsOf(replay.fixtures.filter(({ kind }) => kind === "triangle"))), buildGround: () => undefined }),
        ...(has("passage") ? [planLamp()] : []),
      ];
    case "Adina":
      return picture && has("tile") ? only(picture, { buildGround: () => undefined }) : undefined;
    case "XunlaiJadeJunkyard": {
      if (!picture) return undefined;
      const floor = new Floor(samples, picture);
      return only(picture, { rooms: JUNKYARD_ROOMS, floor, decorate: () => buildJunkyard(picture, floor, JUNKYARD_ROOMS) });
    }
    case "KainengOverlook":
      return [planKaineng(theme, samples, picture)];
    case "UraTheSteamshrieker": {
      const level = median(stages[0].map((sample) => sample[2]));
      return picture && only(picture, { decorate: () => buildUraWall(level) });
    }
    default: {
      const start = replay.actors[replay.bosses[0]]?.path.points;
      return planFractal(replay.encounter, theme, stages[0], start && [start[0], start[1]]);
    }
  }
}
