/* The arenas that are more than one platform that stays as it is, or that look different from their picture */
import { Vector3 } from "three";
import type { Fixture, Replay } from "../../replay/model.ts";
import { METERS } from "../space.ts";
import { CAMP_GROUND, CAMP_OUTLINE } from "./bandit-camp.ts";
import { CAIRN_DISC } from "./cairn-gorge.ts";
import { cutOut, polygonBlueprint, roundBlueprint, type Blueprint, type Outline } from "./blueprint.ts";
import { buildCourtyard, buildDebris } from "./courtyard.ts";
import { buildGangway } from "./gangway.ts";
import { buildRings } from "./fixtures/rings.ts";
import { GREER_OUTLINE } from "./greer-gorge.ts";
import { buildLedge } from "./ledge.ts";
import { KING_GROUND, KING_MIDDLE, KING_OUTLINE } from "./broken-king-hill.ts";
import { MAZE_GROUND, MAZE_MIDDLE, MAZE_OUTLINE } from "./eyes-maze.ts";
import { HALL_OUTLINE } from "./raven-hall.ts";
import { planRiver } from "./river.ts";
import { PEERLESS_DISC } from "./scenery/peerless-court.ts";
import { DAIS_DISC } from "./soul-dais.ts";
import { HALL_OUTLINE as DHUUM_OUTLINE } from "./dhuum-hall.ts";
import { OUTER, TURN } from "./floors/sabetha.ts";
import { SABETHA_MIDDLE } from "./sabetha-camp.ts";
import { buildCannonDecks, DECK_LEDGES } from "./sabetha-decks.ts";
import { buildRig } from "./sabetha-rig.ts";
import { PRISON_DISC, REALM_DISC } from "./deimos-prison.ts";
import { planFractal } from "./fractal-plans.ts";
import { Floor, median, type Sample } from "./heights.ts";
import { MeasuredFloor, type GroundRows } from "./ground-rows.ts";
import { planKaineng } from "./kaineng.ts";
import { planLamp } from "./lamp.ts";
import { bowlHeight, buildBasin, RIM } from "./moat.ts";
import { FORT_GROUND, FORT_MIDDLE, FORT_OUTLINE, FORT_TOWERS } from "./mantle-fort.ts";
import { TEMPLE_FLOOR } from "./matthias-temple.ts";
import type { Disc, StagePlan } from "./plans.ts";
import { buildSinkingPlatforms, findJets, findSinkingPlatforms, WATER_LEVEL } from "./sinking-platforms.ts";
import { findStackedPlatforms } from "./stacked-platforms.ts";
import { TRAINING_GROUND, TRAINING_LEDGES, TRAINING_OUTLINE } from "./training-grounds.ts";
import { buildUraWall } from "./ura-wall.ts";
import { HIDEOUT_BLUEPRINT } from "./hideout-cave.ts";
import { JUNKYARD_ROOMS, JUNKYARD_WALLS } from "./junkyard-walls.ts";
import { buildJunkyard } from "./scenery/junkyard.ts";
import { still } from "./scenery/tools.ts";
import { COURT_OUTLINE } from "./samarog-court.ts";
import { DEN_FLOOR, DEN_OUTLINE } from "./sloth-den.ts";
import { COURT } from "./lions-court.ts";
import type { Theme } from "./theme.ts";
import { CASTLE_BLUEPRINT, CASTLE_LEDGES, CASTLE_ROOMS, CastleFloor } from "./twisted-castle.ts";
import { VALE_FLOOR } from "./vale-spire.ts";
import { SABIR_HEIGHTS } from "./raid-themes.ts";
import { DEMONIC_REALM, LOCKDOWN } from "./themes.ts";
import { GLADE_OUTLINE } from "./guardians-glade.ts";
import { LAIR } from "./snowmen-lair.ts";
import { FRONT_GROUND, FRONT_OUTLINE } from "./war-front.ts";
import { PASS_OUTLINE } from "./shiverpeaks-pass.ts";
import { WHISPER_ALONE } from "./strike-themes.ts";
import { buildLifts } from "./water-jets.ts";
import { planWhisper } from "./whisper-cave.ts";

/** Their pictures show more than the platform, or an edge that is not round. */
const DISCS: Record<string, Disc> = {
  ValeGuardian: VALE_FLOOR,
  Gorseval: { x: 1624, y: -4462, radius: RIM },
  Matthias: TEMPLE_FLOOR,
  Cairn: CAIRN_DISC,
  KeepConstruct: { x: -3876, y: 9341, radius: 1236 },
  SoullessHorror: { x: -10613, y: 854, radius: 1521 },
  StatueOfDeath: DAIS_DISC,
  Qadim: { x: -7418, y: 12078, radius: 3300 },
  QadimThePeerless: PEERLESS_DISC,
  CosmicObservatory: { x: 302, y: 916, radius: 1478 },
  OldLionsCourt: COURT,
  Freezie: LAIR,
};
const XERA_WATCH = { x: -1241, y: 200, radius: 345, level: -20522 };
/** Of the jets that throw players up to the next platform of the largos */
const LIFT_HEIGHT = 15;

/** Everything below this height is in the lamp. */
const QADIM_LAMP = -2500;
const SABETHA_FLOOR = -2457;
/** The size of the round plates at the sides, in meters */
const PLATE = 4.3;

/** Small and large tornadoes of Cardinal Sabir, and the height of the first large platform */
const TORNADOES = [21961, 21957];
const FIRST_LEVEL = -2300;

function planDeimos(stages: Sample[][]): StagePlan[] {
  return stages.map((samples): StagePlan => {
    const isRealm = samples[0][2] < -9000;
    const { x, y, radius } = isRealm ? REALM_DISC : PRISON_DISC;
    const blueprint = roundBlueprint(x, y, radius);
    return { blueprint, surroundings: blueprint, theme: isRealm ? DEMONIC_REALM : LOCKDOWN, samples };
  });
}

/** The players are on the sinking platforms, so the lowest place for the camera is at the water. */
function planLargos(replay: Replay, theme: Theme, samples: Sample[], picture: Blueprint): StagePlan {
  return {
    blueprint: picture,
    surroundings: picture,
    theme,
    isWide: true,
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
  /** Uneven ground whose height does not depend on the log */
  const measured = (outline: Outline, ground: GroundRows, { x, y, level }: GroundRows["middle"]): [Blueprint, Partial<StagePlan>] => {
    const blueprint = polygonBlueprint(outline);
    return [blueprint, { floor: new MeasuredFloor(ground, [[x, y, level]], blueprint) }];
  };
  switch (replay.encounter) {
    case "Deimos":
      return planDeimos(stages);
    case "TwinLargos":
      return picture && [planLargos(replay, theme, samples, picture)];
    case "Sabir": {
      /* tornadoes also stand on platforms where nobody stays. Those below the first large one are only there against falling. */
      const tornadoes = replay.actors.filter(({ speciesId, path: { points } }) => TORNADOES.includes(speciesId) && points[2] < FIRST_LEVEL && picture && points[0] > picture.rect[0] && points[0] < picture.rect[2]);
      const winds = [...replay.fixtures.filter(({ kind }) => kind === "updraft"), ...tornadoes].map(({ path: { points: [x, y, z] } }): Sample => [x, y, z]);
      const { large, small } = picture ? findStackedPlatforms(samples, picture, winds) : { large: [], small: [] };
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
    case "BanditTrio": {
      const blueprint = polygonBlueprint(CAMP_OUTLINE);
      return only(blueprint, { floor: new MeasuredFloor(CAMP_GROUND, stages[0], blueprint), isWide: true });
    }
    case "Escort": {
      const blueprint = polygonBlueprint(FORT_OUTLINE);
      return only(blueprint, { floor: new MeasuredFloor(FORT_GROUND, stages[0], blueprint), isWide: true, decorate: () => ({ ...still(), ledges: FORT_TOWERS.map(({ place: [x, y], radius, top }) => ({ level: FORT_MIDDLE.level - top, contains: (east, north) => Math.hypot(east - x, north - y) < radius })) }) });
    }
    case "Xera": {
      /* a small tower that is higher than the others, and in no picture */
      const { x, y, radius, level } = XERA_WATCH;
      return picture && only(picture, { samples, further: [{ blueprint: roundBlueprint(x, y, radius), samples: [[x, y, level]] }] });
    }
    case "TwistedCastle": {
      const floor = new CastleFloor();
      return only(CASTLE_BLUEPRINT, { floor, isWide: true, isWay: true, rooms: CASTLE_ROOMS, lowest: floor.level + theme.below.depth - 400, buildGround: () => undefined, decorate: () => ({ ...still(), ledges: CASTLE_LEDGES }) });
    }
    case "Samarog":
      return only(polygonBlueprint(COURT_OUTLINE));
    case "GreerTheBlightbringer":
      return only(polygonBlueprint(GREER_OUTLINE), { isWide: true });
    case "Dhuum":
      return only(polygonBlueprint(DHUUM_OUTLINE));
    case "Sabetha":
      return picture && [planSabetha(theme, stages[0], picture)];
    case "ValeGuardian":
    case "Matthias":
    case "Cairn":
    case "StatueOfDeath":
    case "QadimThePeerless":
    case "OldLionsCourt":
    case "Freezie":
      return only(disc(false));
    case "StatueOfIce":
      return only(...measured(KING_OUTLINE, KING_GROUND, KING_MIDDLE));
    case "StatueOfDarkness":
      return only(...measured(MAZE_OUTLINE, MAZE_GROUND, MAZE_MIDDLE));
    case "Gorseval":
      return only(disc(false), gorsevalBasin(disc(false)));
    case "KeepConstruct":
    case "CosmicObservatory":
      return only(disc());
    case "Boneskinner":
    case "SuperKodanBrothers":
    case "FraenirOfJormag":
      return only(polygonBlueprint(HALL_OUTLINE));
    case "IcebroodConstruct":
      return only(polygonBlueprint(PASS_OUTLINE), { isWide: true });
    case "ColdWar": {
      const [blueprint, extra] = measured(FRONT_OUTLINE, FRONT_GROUND, FRONT_GROUND.middle);
      return only(blueprint, { ...extra, isWide: true });
    }
    case "Golem": {
      const [blueprint, extra] = measured(TRAINING_OUTLINE, TRAINING_GROUND, TRAINING_GROUND.middle);
      return only(blueprint, { ...extra, isWide: true, decorate: () => ({ ...still(), ledges: TRAINING_LEDGES }) });
    }
    case "GuardiansGlade":
      return only(polygonBlueprint(GLADE_OUTLINE), { isWide: true });
    case "WhisperOfJormag":
      return planWhisper(samples, theme, WHISPER_ALONE);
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
      return only(picture, { rooms: JUNKYARD_ROOMS, floor, decorate: () => buildJunkyard(JUNKYARD_WALLS, floor, JUNKYARD_ROOMS) });
    }
    case "AetherbladeHideout":
      return only(HIDEOUT_BLUEPRINT);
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
