/* Cardinal Adina: a floor of stone columns that jump, fall away and become pillars, mines, turning rays with their walls of sand, and the hands at the edge */
import type { Actor, Cast, Fixture, Replay } from "../replay/model.ts";
import { facingAt, positionAt } from "../replay/tracks.ts";
import { area, findGadgets, standing, timesWith, toFixture } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const ADINA = 22006;
const TILE_HEALTH = 14_940;
const TILE_SIZES = [85, 116];
/** In inches */
const TILE_RADIUS = 63;
const HAND_HEALTH = 448_200;
/** The hands of the same kind are in opposite corners. */
const CENTER = [14_909, -1472];
/** Of the whole floor */
const REACH = 1150;

/** A cone is shown first, and then a wave runs through the tiles. */
const STONE_FIST = { skill: 56521, angle: 60, warning: 800 };
/** Everybody has to be behind a pillar. */
const BOULDER_BARRAGE = { skill: 56648, duration: 4600, radius: 1040 };
const TERRAFORM = { skill: 56049, delay: 2000, duration: 3000 };
/** Rays around her that turn once, counterclockwise, with their first directions in degrees. The second one is that of the challenge mode. The numbers follow from the hits in many logs. */
const QUAKES: Record<number, number[]> = { 56035: [90, 270], 56381: [30, 150, 270] };
const QUAKE = { warning: 2990, duration: 10_410, turn: 10_000, size: [1100, 60] };
/** When the effect of each ray appears, before it starts to turn */
const WALL_RISES = 2000;
/** In radians per second */
const QUAKE_SPIN = (Math.PI * 2000) / QUAKE.turn;
/** The ground jumps under everybody who is close to her. */
const PERILOUS_PULSE = { skill: 56390, hit: 3300, radius: 150 };
/** Crystals around her that hurt whoever hits her from close by */
const DIAMOND_PALISADE = { buff: 56636, radius: 90 };
const [ORANGE, RED] = ["#ff8a2a", "#ff3216"];

/** What the effects on single tiles show, by their names in Elite Insights */
const ON_TILES: Record<string, { duration?: number; color: string; opacity: number; isGrowing?: boolean }> = {
  AdinaSweep: { duration: 450, color: RED, opacity: 0.35 },
  AdinaGroundRetractedWarning: { color: ORANGE, opacity: 0.35, isGrowing: true },
  AdinaGroundRetracted: { duration: 700, color: "#a85a30", opacity: 0.5 },
  AdinaMineWarning2: { color: ORANGE, opacity: 0.35, isGrowing: true },
  AdinaMineExplosion: { duration: 350, color: RED, opacity: 0.9 },
};
const MINE = "AdinaMine";
/** Around whoever a pillar will rise under */
const CHOSEN = { effect: "AdinaSelectedForPillar", radius: 60 };

function attacksOf(boss: Actor, { skill, start }: Cast): Parameters<typeof area>[0][] {
  const place = { x: 0, y: 0, z: 0 };
  if (!positionAt(boss.path, start, place)) return [];
  const around = { point: [place.x, place.y, place.z] as [number, number, number], size: [REACH] };
  if (skill === STONE_FIST.skill) {
    const rotation = facingAt(boss.facing, start + STONE_FIST.warning / 2, 0);
    return [{ ...around, kind: "pie", size: [REACH, STONE_FIST.angle], start, end: start + STONE_FIST.warning + 250, color: RED, opacity: 0.7, style: "energy", rotation }];
  }
  if (skill === BOULDER_BARRAGE.skill) return [{ ...around, size: [BOULDER_BARRAGE.radius], start, end: start + BOULDER_BARRAGE.duration, color: "#f0300c", style: "molten" }];
  if (skill === TERRAFORM.skill) return [{ ...around, start: start + TERRAFORM.delay, end: start + TERRAFORM.delay + TERRAFORM.duration, color: "#ffd890", opacity: 0.9, isOutline: true, isGrowing: true }];
  if (skill === PERILOUS_PULSE.skill) {
    const [hit, pulse] = [start + PERILOUS_PULSE.hit, { ...around, size: [PERILOUS_PULSE.radius] }];
    return [{ ...pulse, start, end: hit, color: ORANGE, opacity: 0.4, isGrowing: true }, { ...pulse, start: hit, end: hit + 500, startRadius: 40, color: ORANGE, opacity: 0.9, style: "shockwave" }];
  }
  return (QUAKES[skill] ?? []).flatMap((degrees) => {
    const [begin, rotation] = [start + QUAKE.warning, (degrees * Math.PI) / 180];
    const ray = { point: around.point, kind: "rectangle" as const, size: QUAKE.size, ahead: QUAKE.size[0] / 2, rotation };
    return [
      { ...ray, start, end: begin, color: ORANGE, opacity: 0.3, isGrowing: true },
      { ...ray, start: begin, end: begin + QUAKE.duration, color: "#ff5a1e", opacity: 0.55, style: "cracks" as const, spin: QUAKE_SPIN },
    ];
  });
}

/** The walls of sand and stone that stand on her rays */
function wallsOf(boss: Actor, { skill, start }: Cast): Fixture[] {
  const place = { x: 0, y: 0, z: 0 };
  if (!positionAt(boss.path, start, place)) return [];
  const times = [start + WALL_RISES, start + QUAKE.warning, start + QUAKE.warning + QUAKE.duration];
  return (QUAKES[skill] ?? []).map((degrees) => ({ kind: "sand-wall", ...standing([place.x, place.y, place.z], degrees), states: { times, names: ["rise", "turn", "sink"] }, radius: QUAKE.size[0], spin: QUAKE_SPIN }));
}

function addAttacks(replay: Replay): void {
  const boss = replay.actors.find((actor) => actor.speciesId === ADINA);
  if (!boss) return;
  for (const cast of boss.casts) {
    replay.shapes.push(...attacksOf(boss, cast).map(area));
    replay.fixtures.push(...wallsOf(boss, cast));
  }
  for (const span of timesWith(boss, DIAMOND_PALISADE.buff)) replay.shapes.push(area({ ...span, size: [DIAMOND_PALISADE.radius], color: RED, opacity: 0.45, style: "energy", anchor: boss.id }));
}

export const adina: EncounterModule = {
  effects: [...Object.keys(ON_TILES), CHOSEN.effect],
  isRelevant: (agent, events) => agent.kind === "gadget" && events.histories.get(agent)?.maxHealth === HAND_HEALTH,

  adjust({ events, replay, actorOf, guidOf }) {
    const tiles = findGadgets(events, ({ agent, history }) => history.maxHealth === TILE_HEALTH && TILE_SIZES.includes(agent.hitboxWidth));
    replay.fixtures.push(...tiles.map((tile) => toFixture("tile", tile)));
    for (const actor of replay.actors.filter((entry) => entry.kind === "gadget")) {
      const [x, y] = [actor.path.points[0] - CENTER[0], actor.path.points[1] - CENTER[1]];
      actor.look = actor.maxHealth === HAND_HEALTH ? (x * y > 0 ? "hand-of-eruption" : "hand-of-erosion") : "hidden";
      /* before they come out of the ground for the first time */
      if (actor.states?.names[0] === "rebuild") actor.states = { times: [0, ...actor.states.times], names: ["sink", ...actor.states.names] };
    }
    addAttacks(replay);

    const looks = new Map(Object.entries(ON_TILES).map(([name, look]) => [guidOf(name), look]));
    const [mine, chosen] = [guidOf(MINE), guidOf(CHOSEN.effect)];
    for (const { guid, time, end, point, anchor } of events.effects) {
      if (guid === chosen && anchor) replay.shapes.push(area({ size: [CHOSEN.radius], start: time, end, color: "#ff6400", opacity: 0.5, isGrowing: true, anchor: actorOf(anchor)?.id ?? -1 }));
      if (guid === mine) {
        replay.fixtures.push({ kind: "thorns", ...standing(point), states: { times: [0, time, end], names: ["down", "up", "down"] } });
        replay.shapes.push(area({ size: [TILE_RADIUS * 0.72], start: time, end, color: RED, opacity: 0.4, point }));
      }
      const look = looks.get(guid);
      if (look) replay.shapes.push(area({ kind: "hexagon", size: [TILE_RADIUS], start: time, end: look.duration ? time + look.duration : end, color: look.color, opacity: look.opacity, isGrowing: look.isGrowing, point }));
    }
  },
};
