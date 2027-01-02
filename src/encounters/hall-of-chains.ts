/* Hall of Chains: Dhuum */
import { positionAt, StepTrackBuilder } from "../replay/tracks.ts";
import type { Actor, PathTrack, Replay } from "../replay/model.ts";
import { area, findGadgets, standing, timesWith, type TimeSpan } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

const DHUUM = 19450;
const REAPER = 19831;
const DESMINA = 19481;
/** Only the reapers in the arena help the players. The others stand in front of it. */
const ARENA_X = 14_000;

const FLOOR = -6215;
/**
 * Before the fight starts he sits on his throne at the east end of the hall, although the log has him on the ground in front of
 * it. His feet are 250 above the floor there, see src/scene/arena/dhuum-hall.ts.
 */
const LOG_SPOT: [number, number] = [16964, 669];
const SEAT: [number, number, number] = [18010, 623, FLOOR - 250];
/** He stands up and walks down the stairs while he casts this. */
const STAND_UP = 47489;
const STAND_TIME = 3000;
/** Down the stairs, as parts of the rest of the cast */
const WAY_DOWN: [share: number, point: [number, number, number]][] = [[0.3, [17740, 632, FLOOR - 233]], [0.65, [17300, 650, FLOOR]]];

/**
 * At 10 % Desmina shelters the players in a dome around him, for as long as this emote of hers lasts. Outside of it they are hurt:
 * in the logs from about 390 away from the middle.
 */
const DOME = { emote: 23303, radius: 390 };

/** A player who collects souls above the arena is a spirit: the buff Mortal Coil. */
const MORTAL_COIL = 48281;
/** While somebody is up there, a pillar of light stands in the middle. Nobody gets closer than about 200 to its middle and lives. */
const PILLAR: [number, number, number] = [15708, 705, FLOOR];
const PILLAR_RADIUS = 190;
/** Up to where the souls stream together */
const PILLAR_TOP = FLOOR - 2700;

/** The player with the bomb sets it off with the special action key, or it goes off by itself. */
const ARCING_AFFLICTION = 47646;
const BOMB_TIME = 13_000;
/** The ring of the bomb when it goes off. The radius in inches is a guess, the duration in milliseconds as for other bombs. */
const BLAST = { radius: 1100, duration: 900 };
/** The soul leaves or comes back this long before or after the buff, to take the place of the body from there. */
const SPLIT = { before: 600, duration: 1600, radius: 110, width: 34, color: "#7dffd2" };

/** Cataclysmic Cycle: he pulls everybody in. The radius is how far the wind is drawn, not how far it pulls. */
const SUCK = { skill: 48398, radius: 1500 };

/** It walks through the hall and picks up whoever gets too near. The radius is from Elite Insights. */
const ECHO = { species: 19628, radius: 120, pickup: 49125, color: "#5cffc8" };
/** Two players who are chained together, in three steps */
export const SHACKLES = [47335, 48591, 48042];
/** The player whom a messenger follows gives it this buff. */
const MESSENGER = { fixate: 47702, color: "#ff5a4a" };
/** At the end of a Cataclysmic Cycle each player has to get back their own soul (a gadget of that player) before this runs out. */
const OWN_SOUL = { buff: 48773, time: 10_000, health: 14_940, width: 50, radius: 60, color: "#7dffd2" };

/** A position each 300 ms along these waypoints, as the replay takes a longer gap for standing still */
function walk(waypoints: [time: number, point: [number, number, number]][]): [number, [number, number, number]][] {
  const steps: [number, [number, number, number]][] = [];
  for (let index = 1; index < waypoints.length; index++) {
    const [[from, start], [to, end]] = [waypoints[index - 1], waypoints[index]];
    for (let time = from + 300; time < to; time += 300) steps.push([time, start.map((value, axis) => value + ((end[axis] - value) * (time - from)) / (to - from)) as [number, number, number]]);
    steps.push([to, end]);
  }
  return steps;
}

/** The path with him on his throne in front, until he has walked down */
function sitOnThrone({ path, casts }: Actor, replayEnd: number): { path: PathTrack; sitting: TimeSpan } | undefined {
  if (path.times.length === 0 || Math.hypot(path.points[0] - LOG_SPOT[0], path.points[1] - LOG_SPOT[1]) > 100) return undefined;
  const cast = casts.find(({ skill }) => skill === STAND_UP);
  /* without it the squad was gone before he would have stood up */
  const up = cast ? cast.start + STAND_TIME : replayEnd;
  const times: number[] = [path.times[0]];
  const points: number[] = [...SEAT];
  const jumps: number[] = [0];
  const add = (time: number, point: ArrayLike<number>, jump = 0) => {
    times.push(Math.round(time));
    points.push(point[0], point[1], point[2]);
    jumps.push(jump);
  };
  if (cast) {
    const way: [number, [number, number, number]][] = [[up, SEAT], ...WAY_DOWN.map(([share, point]): [number, [number, number, number]] => [up + (cast.end - up) * share, point]), [cast.end, [...LOG_SPOT, FLOOR - 10]]];
    add(up, SEAT);
    for (const [time, point] of walk(way)) add(time, point);
    path.times.forEach((time, index) => time > cast.end && add(time, path.points.subarray(index * 3, index * 3 + 3), path.jumps[index]));
  }
  return { path: { times: Int32Array.from(times), points: Float32Array.from(points), jumps: Uint8Array.from(jumps) }, sitting: { start: path.times[0], end: up } };
}

function addThrone(replay: Replay): void {
  const boss = replay.actors.find((actor) => actor.speciesId === DHUUM);
  const seated = boss && sitOnThrone(boss, replay.end);
  if (!boss || !seated) return;
  boss.path = seated.path;
  const track = new StepTrackBuilder(true);
  track.push(seated.sitting.start, 1);
  track.push(seated.sitting.end, 0);
  boss.sitting = track.build();
}

/** Spans that overlap become one. */
function joined(spans: TimeSpan[]): TimeSpan[] {
  const result: TimeSpan[] = [];
  for (const { start, end } of spans.toSorted((a, b) => a.start - b.start)) {
    const last = result.at(-1);
    if (last && start <= last.end) last.end = Math.max(last.end, end);
    else result.push({ start, end });
  }
  return result;
}

/** In the ritual at the end he lies on the ground until the fight is over. */
function layDown(replay: Replay): void {
  const ritual = replay.phases.find(({ name }) => name === "Ritual");
  const boss = replay.actors.find((actor) => actor.speciesId === DHUUM);
  if (!ritual || !boss) return;
  const track = new StepTrackBuilder(true);
  track.push(ritual.start, 1);
  boss.lying = track.build();
}

function addDome(replay: Replay): void {
  const shield = replay.phases.find(({ name }) => name === "Shielded Dhuum");
  const desmina = replay.actors.find((actor) => actor.speciesId === DESMINA);
  if (!shield || !desmina) return;
  for (const { skill, start, end } of desmina.casts) {
    /* stronger than her dome on the River of Souls, as this one is golden from afar */
    if (skill === DOME.emote && start >= shield.start) replay.shapes.push(area({ start, end: Math.min(end, replay.end), size: [DOME.radius], point: PILLAR, color: "#d99a2b", opacity: 0.08, style: "dome" }));
  }
}

function addPillar(replay: Replay): void {
  const players = replay.actors.filter((actor) => actor.kind === "player");
  const spans = joined(players.flatMap((player) => timesWith(player, MORTAL_COIL)));
  if (spans.length === 0) return;
  const states = { times: spans.flatMap(({ start, end }) => [start, end]), names: spans.flatMap(() => ["on", "off"]) };
  replay.fixtures.push({ kind: "pillar", ...standing(PILLAR), to: [PILLAR[0], PILLAR[1], PILLAR_TOP], radius: PILLAR_RADIUS, states });
}

function addSuck(replay: Replay): void {
  const place = { x: 0, y: 0, z: 0 };
  for (const boss of replay.actors.filter((actor) => actor.speciesId === DHUUM)) {
    for (const { skill, start, end } of boss.casts) {
      if (skill !== SUCK.skill || !positionAt(boss.path, start, place)) continue;
      const states = { times: [start, end], names: ["on", "off"] };
      replay.fixtures.push({ kind: "inflow", ...standing([place.x, place.y, place.z]), radius: SUCK.radius, states });
    }
  }
}

function addBombs(replay: Replay): void {
  for (const player of replay.actors.filter((actor) => actor.kind === "player")) {
    const bombs = timesWith(player, ARCING_AFFLICTION);
    if (bombs.length > 0) player.countdowns = bombs.map(({ start, end }) => ({ start, end, zero: start + BOMB_TIME, title: "Bomb" }));
    for (const { end } of bombs) addBlast(replay, player, end);
  }
}

/** Only a ring that runs out over the ground, without the ball of other bombs */
function addBlast(replay: Replay, player: Actor, time: number): void {
  const place = { x: 0, y: 0, z: 0 };
  if (time >= replay.end || !positionAt(player.path, time, place)) return;
  replay.shapes.push(area({ point: [place.x, place.y, place.z], start: time, end: time + BLAST.duration, size: [BLAST.radius], startRadius: 60, color: "#ffe0a0", style: "shockwave", dim: 0.5 }));
}

/** Smoke where the body is left, and a strand from there to the soul that flies up, and the other way around when it comes back */
function addSpirits(replay: Replay): void {
  const place = { x: 0, y: 0, z: 0 };
  for (const player of replay.actors.filter((actor) => actor.kind === "player")) {
    for (const { start, end } of timesWith(player, MORTAL_COIL)) {
      for (const [time, at] of [[start, start - SPLIT.before], [end, end + SPLIT.before]]) {
        if (time >= replay.end || !positionAt(player.path, at, place)) continue;
        const body: [number, number, number] = [place.x, place.y, place.z];
        const span = { start: time, end: time + SPLIT.duration };
        replay.shapes.push(area({ ...span, size: [SPLIT.radius], startRadius: 20, point: body, color: SPLIT.color, opacity: 0.85, style: "burst" }));
        replay.links.push({ ...span, kind: "braid", from: body, to: player.id, color: SPLIT.color, width: SPLIT.width });
      }
    }
  }
  replay.links.sort((a, b) => a.start - b.start);
}

function addEcho(replay: Replay): void {
  for (const echo of replay.actors.filter(({ speciesId }) => speciesId === ECHO.species)) {
    replay.shapes.push(area({ size: [ECHO.radius], start: echo.start, end: echo.end, color: ECHO.color, opacity: 0.8, isOutline: true, anchor: echo.id }));
  }
  for (const player of replay.actors.filter((actor) => actor.kind === "player")) {
    for (const { start, end } of timesWith(player, ECHO.pickup)) (player.marks ??= []).push({ start, end, color: ECHO.color });
  }
}

function addMessengerLinks({ events, replay, actorOf }: EncounterContext): void {
  for (const { buff, time, source, target } of events.buffApplies) {
    const [player, messenger] = [actorOf(source), actorOf(target)];
    if (buff !== MESSENGER.fixate || !player || !messenger) continue;
    const loss = events.buffLosses.find((entry) => entry.buff === buff && entry.target === target && entry.time > time);
    replay.links.push({ kind: "beam", from: messenger.id, to: player.id, start: time, end: Math.min(loss?.time ?? Infinity, messenger.end), color: MESSENGER.color, width: 6 });
  }
}

function addOwnSouls({ events, replay, actorOf }: EncounterContext): void {
  /* the name of the gadget depends on the language */
  const souls = findGadgets(events, ({ agent, history }) => agent.master?.kind === "player" && agent.hitboxWidth === OWN_SOUL.width && history.maxHealth === OWN_SOUL.health);
  for (const player of replay.actors.filter((actor) => actor.kind === "player")) {
    for (const span of timesWith(player, OWN_SOUL.buff)) {
      const soul = souls.find(({ agent }) => actorOf(agent.master) === player && Math.abs(agent.start - events.origin - span.start) < 500);
      if (!soul) continue;
      const { point } = soul;
      replay.shapes.push(area({ ...span, size: [OWN_SOUL.radius], color: OWN_SOUL.color, opacity: 0.7, style: "energy", point }));
      replay.links.push({ ...span, kind: "beam", from: player.id, to: point, color: OWN_SOUL.color, width: 6 });
      (player.countdowns ??= []).push({ ...span, zero: span.start + OWN_SOUL.time, title: "Own soul" });
    }
  }
}

export const dhuum: EncounterModule = {
  links: [{ buffs: SHACKLES, kind: "strands", color: "#8fdcff", width: 80 }],
  /* the black of the shared table cannot be seen on the dark floor of the hall */
  looks: {
    DhuumCullCracksIndicator: { color: "#7dffd2", opacity: 0.7, style: "cracks" },
    DhuumCullCracksDamage: { color: "#d8fff0", opacity: 0.9, style: "energy" },
  },

  adjust(context) {
    const { replay } = context;
    const isReaper = ({ speciesId, path }: (typeof replay.actors)[number]) => speciesId === REAPER && path.points[0] > ARENA_X;
    for (const actor of replay.actors) if (isReaper(actor) || actor.speciesId === DESMINA) Object.assign(actor, { side: "friendly", role: "friend" });
    /* Dhuum attacks them, so their health matters */
    for (const actor of replay.actors.filter(isReaper)) actor.showsHealth = true;
    replay.bosses = replay.bosses.filter((id) => replay.actors[id].speciesId !== REAPER);
    addThrone(replay);
    layDown(replay);
    addDome(replay);
    addPillar(replay);
    addSuck(replay);
    addBombs(replay);
    addEcho(replay);
    addMessengerLinks(context);
    addOwnSouls(context);
    /* the last one, as it sorts the links */
    addSpirits(replay);
  },
};
