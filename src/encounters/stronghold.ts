/* Stronghold of the Faithful: Keep Construct */
import type { Actor, Fixture } from "../replay/model.ts";
import { facingAt, positionAt } from "../replay/tracks.ts";
import { playersOf } from "./casts.ts";
import { area, isNear, placeFixtures, timesWith, type Place } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

const CONSTRUCT = 16235;
/** The orb that is left of the construct while its pieces lie on the ground */
const CORE = 16261;
/** They want to have the core, and more and more of them pull it. */
const RETRIEVER = 16249;
/** Five places into which the core is pushed. Each one that it reaches closes, and the construct comes back compromised. */
const RIFT = 16277;
/** The core was up to 146 inches away from a rift when that one closed, and 78 in the middle of all logs. */
const RIFT_RADIUS = 120;
const CORE_RADIUS = 70;
/** Invisible helpers around the arena */
const XERAS_ENERGY = 16271;
const CLOSING = 900;

const HEIGHT = -5911;
const CENTER = [-3876, 9341];
/** They stand around the arena and look to its middle. */
const STATUES: Place[] = [
  [-2854, 10331], [-2870, 8340], [-2503, 9684], [-5214, 9700], [-4271, 10673], [-4850, 10340],
  [-3396, 10642], [-3501, 7988], [-4857, 8356], [-4230, 7989], [-5216, 8993], [-2529, 8976],
].map(([x, y]) => ({ point: [x, y, HEIGHT], degrees: (Math.atan2(CENTER[1] - y, CENTER[0] - x) * 180) / Math.PI }));

/** Those who come out of the statues */
const SPIRITS = [16228, 16236, 16244, 16248, 16264, 16274, 16278, 16282];
/** A statue shines for this long before it breaks and lets them out. */
const SHINING = 10_000;
const COMING_OUT = 1400;
/** How far in front of its statue a spirit is at first */
const SPIRIT_DISTANCE = 260;
const LEDGE = 53;
const OVERHEAD_SMASH = 34902;
const SMASH_RADIUS = 400;

/** They help Keep Construct to put itself together, if nobody stands with them. */
const GREEN_PHANTASM = 16237;
const GREEN_RADIUS = 210;
const GREEN_DURATION = 8000;
/** High above the middle, where their beams meet */
const BEAMS: [number, number, number] = [CENTER[0], CENTER[1], HEIGHT - 620];

const XERAS_FURY = 35103;
const FURY_RADIUS = 550;
const TOWER_DROP = 35086;
const DROP_RADIUS = 400;
/** He jumps to where one player stands as the cast starts, and a purple connection goes to that player. */
const DROP_LINK = { reach: 30, color: "#b04cff", width: 22 };

/** Beams all around the construct that turn by an eighth in each second, and how many there are at the same time */
const BLADES: Record<number, number> = { 35064: 1, 35137: 2, 34971: 3 };
const BLADE_ANGLE = 33.75;
const BLADE_RADIUS = 1300;
const BLADE_DELAY = 150;
const MAX_BLADES = 9;

/**
 * Spatial Denial (34899) hurts whoever is farther from the middle than this: for the whole fight in the challenge mode, and otherwise while
 * the core is out. Of 48 logs, nobody stood beyond 1060 unhurt at those times. The floor ends at `edge`.
 */
const BORDER = { radius: 1000, edge: 1236, color: "#ff2a3c" };

const ORBS: Record<number, string> = { 34914: "#ffffff", 34972: "#ff1c2c" };

/** The spirit is only there after its statue broke, and it comes down from the ledge. */
function releaseSpirit(spirit: Actor, statues: Fixture[]): void {
  const { path, start } = spirit;
  const statue = statues.find(({ path: { points } }) => isNear([points[0], points[1]], [path.points[0], path.points[1]], SPIRIT_DISTANCE));
  const broken = statue?.states.times.find((time, index) => time >= start && statue.states.names[index] === "destruction") ?? start + SHINING;
  if (!statue || broken >= spirit.end) return;
  const next = path.times.findIndex((time) => time > broken + COMING_OUT);
  const rest = next < 0 ? path.times.length : next;
  const place = { x: 0, y: 0, z: 0 };
  positionAt(path, broken + COMING_OUT, place);
  spirit.path = {
    times: Int32Array.of(broken, broken + COMING_OUT, ...path.times.slice(rest)),
    points: Float32Array.of(statue.path.points[0], statue.path.points[1], HEIGHT - LEDGE, place.x, place.y, place.z, ...path.points.slice(rest * 3)),
    jumps: Uint8Array.of(0, 0, ...path.jumps.slice(rest)),
  };
  spirit.start = broken;
}

function addPhantasms({ replay }: EncounterContext): void {
  for (const { id, start, path } of replay.actors.filter((actor) => actor.speciesId === GREEN_PHANTASM)) {
    const span = { start, end: start + GREEN_DURATION };
    const [x, y, z] = path.points;
    replay.shapes.push(area({ ...span, size: [GREEN_RADIUS], color: "#25f040", opacity: 0.9, isGrowing: true, point: [x, y, z] }));
    replay.shapes.push(area({ ...span, size: [GREEN_RADIUS + 14], color: "#ffd257", opacity: 0.9, isOutline: true, point: [x, y, z] }));
    replay.links.push({ ...span, kind: "beam", from: id, to: BEAMS, color: "#ffcf7a", width: 14 });
  }
}

/** While the green circles are there, the construct is gone. */
function hideBoss({ events, actorOf }: EncounterContext, boss: Actor): void {
  for (const [agent, history] of events.histories) {
    const visible = history.visible.build();
    if (actorOf(agent) !== boss || !visible.values.includes(0)) continue;
    boss.absent = { times: visible.times, values: visible.values.map((value) => 1 - value) };
  }
}

/** The core has to be seen, and where it has to go. A rift that ends before the core is one that it has reached. */
function addCorePhases({ replay }: EncounterContext, cores: Actor[]): void {
  for (const core of cores) {
    const around = { start: core.start, end: core.end, anchor: core.id };
    replay.shapes.push(area({ ...around, size: [CORE_RADIUS], color: "#e0209a", opacity: 0.55, style: "energy" }));
    replay.shapes.push(area({ ...around, size: [CORE_RADIUS + 14], color: "#ffd24a", opacity: 0.9, isOutline: true }));
  }
  for (const rift of replay.actors.filter((actor) => actor.speciesId === RIFT)) {
    /* it belongs to the arena, so it has no health bar */
    Object.assign(rift, { side: "friendly", role: "friend" });
    const [x, y, z] = rift.path.points;
    const point: [number, number, number] = [x, y, z];
    const open = { start: rift.start, end: rift.end, point };
    replay.shapes.push(area({ ...open, size: [RIFT_RADIUS], color: "#8a2cf0", opacity: 0.5, style: "energy" }));
    replay.shapes.push(area({ ...open, size: [RIFT_RADIUS + 10], color: "#f0c8ff", opacity: 0.9, isOutline: true }));
    const core = cores.find(({ start, end }) => start - 1000 <= rift.start && rift.start < end);
    if (!core || rift.end > core.end - 500) continue;
    const closed = { start: rift.end, end: rift.end + CLOSING };
    replay.shapes.push(area({ ...closed, size: [RIFT_RADIUS * 1.6], color: "#c98bff", opacity: 0.9, style: "burst", point }));
    replay.links.push({ ...closed, kind: "lightning", from: [x, y, z - 1000], to: [x, y, z], color: "#d9a8ff", width: 90 });
  }
}

function addAttacks({ replay }: EncounterContext, boss: Actor): void {
  const place = { x: 0, y: 0, z: 0 };
  for (const { skill, start, end } of boss.casts) {
    if (skill === TOWER_DROP && positionAt(boss.path, end, place)) {
      replay.shapes.push(area({ size: [DROP_RADIUS], start, end: end - 1000, color: "#ff9a2e", opacity: 0.4, isGrowing: true, point: [place.x, place.y, place.z] }));
      const at = { x: 0, y: 0, z: 0 };
      /* the group often stands together, so the nearest one */
      const [target] = playersOf(replay)
        .flatMap((player) => (positionAt(player.path, start, at) ? [{ id: player.id, away: Math.hypot(at.x - place.x, at.y - place.y) }] : []))
        .sort((a, b) => a.away - b.away);
      if (target && target.away < DROP_LINK.reach) replay.links.push({ kind: "beam", from: boss.id, to: target.id, start, end: end - 1000, color: DROP_LINK.color, width: DROP_LINK.width });
    }
    const beams = BLADES[skill] ?? 0;
    if (beams === 0) continue;
    const first = start + BLADE_DELAY;
    const count = Math.min(MAX_BLADES, Math.max(0, Math.ceil((end - start - 1150) / 1000)));
    /* a single one starts in front of it, three of them behind it */
    const facing = facingAt(boss.facing, first + 1000, 0) + (beams === 3 ? Math.PI : 0);
    replay.shapes.push(area({ size: [200], start: first, end: first + (count + 1) * 1000, color: "#ff3a2a", anchor: boss.id }));
    for (let step = 0; step < Math.max(1, count); step++) {
      /* the first one stays longer */
      const span = { start: first + (step === 0 ? 0 : (step + 1) * 1000), end: first + (step + 2) * 1000 };
      for (let beam = 0; beam < beams; beam++) {
        replay.shapes.push(area({ ...span, kind: "pie", size: [BLADE_RADIUS, BLADE_ANGLE], color: "#ffc558", opacity: 0.85, anchor: boss.id, rotation: facing + (step * Math.PI) / 4 + (beam * Math.PI * 2) / beams }));
      }
    }
  }
}

export const keepConstruct: EncounterModule = {
  bosses: [CORE],

  adjust(context) {
    const { events, replay } = context;
    const statues = placeFixtures(events, "statue", STATUES);
    replay.fixtures.push(...statues);
    const cores = replay.actors.filter((actor) => actor.speciesId === CORE);
    const boss = replay.actors.find((actor) => actor.speciesId === CONSTRUCT);
    if (boss) boss.states = { times: cores.flatMap(({ start, end }) => [start, end]), names: cores.flatMap(() => ["broken", "whole"]) };
    for (const retriever of replay.actors.filter((actor) => actor.speciesId === RETRIEVER)) {
      const core = cores.find(({ start, end }) => start <= retriever.start && retriever.start < end);
      if (core) replay.links.push({ kind: "beam", from: retriever.id, to: core.id, start: retriever.start, end: core.end, color: "#c9a6ff", width: 7 });
    }
    for (const spirit of replay.actors.filter((actor) => SPIRITS.includes(actor.speciesId))) {
      releaseSpirit(spirit, statues);
      for (const { start, end } of spirit.casts.filter((cast) => cast.skill === OVERHEAD_SMASH)) replay.shapes.push(area({ size: [SMASH_RADIUS], start, end, color: "#ff8a1e", opacity: 0.3, isGrowing: true, anchor: spirit.id }));
    }
    for (const player of replay.actors.filter((actor) => actor.kind === "player")) {
      for (const span of timesWith(player, XERAS_FURY)) replay.shapes.push(area({ ...span, size: [FURY_RADIUS], color: "#ff8a2a", opacity: 0.22, isGrowing: true, anchor: player.id }));
    }
    for (const missile of replay.missiles) if (missile.skill in ORBS) missile.look = { style: "ball", color: ORBS[missile.skill], radius: 25 };
    addPhantasms(context);
    addCorePhases(context, cores);
    /* they would only be seen by their health bars */
    for (const actor of replay.actors) if (actor.speciesId === XERAS_ENERGY) actor.side = "friendly";
    if (boss) {
      addAttacks(context, boss);
      hideBoss(context, boss);
    }
    for (const { start, end } of replay.mode === "CM" ? [replay] : cores) replay.shapes.push(area({ kind: "doughnut", size: [BORDER.radius, BORDER.edge], start, end, color: BORDER.color, opacity: 0.4, point: [CENTER[0], CENTER[1], HEIGHT] }));
    replay.links.sort((a, b) => a.start - b.start);
  },
};
