/* Hall of Chains: Dhuum */
import { positionAt, StepTrackBuilder } from "../replay/tracks.ts";
import type { Actor, PathTrack, Replay } from "../replay/model.ts";
import { area, standing, timesWith, type TimeSpan } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const DHUUM = 19450;
const REAPER = 19831;
const DESMINA = 19481;
/** Only the reapers in the arena help the players. The others stand in front of it. */
const ARENA_X = 14_000;

const FLOOR = -6215;
/**
 * Before the fight starts he sits on his throne at the east end of the hall, although the log has him on the ground in front of
 * it. The dais of the throne is 250 above the floor, see src/scene/arena/scenery/throne.ts.
 */
const LOG_SPOT: [number, number] = [16964, 669];
const SEAT: [number, number, number] = [18070, 660, FLOOR - 250];
/** He stands up and walks down the stairs while he casts this. */
const STAND_UP = 47489;
const STAND_TIME = 3000;
/** Down the stairs, as parts of the rest of the cast */
const WAY_DOWN: [share: number, point: [number, number, number]][] = [[0.3, [17750, 662, FLOOR - 250]], [0.65, [17340, 666, FLOOR]]];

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
/** The size is a guess. */
const BLAST = { radius: 240, ground: 700, ball: 500 };
/** The soul leaves or comes back this long before or after the buff, to take the place of the body from there. */
const SPLIT = { before: 600, duration: 1600, radius: 110, width: 34, color: "#7dffd2" };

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

function addPillar(replay: Replay): void {
  const players = replay.actors.filter((actor) => actor.kind === "player");
  const spans = joined(players.flatMap((player) => timesWith(player, MORTAL_COIL)));
  if (spans.length === 0) return;
  const states = { times: spans.flatMap(({ start, end }) => [start, end]), names: spans.flatMap(() => ["on", "off"]) };
  replay.fixtures.push({ kind: "pillar", ...standing(PILLAR), to: [PILLAR[0], PILLAR[1], PILLAR_TOP], radius: PILLAR_RADIUS, states });
}

/** When the buff is gone, the bomb goes off where its player is. No effect of the log shows it. */
function addExplosion(replay: Replay, player: Actor, time: number): void {
  const place = { x: 0, y: 0, z: 0 };
  if (time >= replay.end || !positionAt(player.path, time, place)) return;
  const at = { point: [place.x, place.y, place.z] as [number, number, number], start: time };
  replay.shapes.push(
    area({ ...at, size: [BLAST.radius], startRadius: 40, end: time + BLAST.ground, color: "#ff4a1a", opacity: 0.9, style: "burst" }),
    area({ ...at, size: [BLAST.radius * 0.6], startRadius: 30, growsFor: 180, end: time + BLAST.ball, color: "#ffb03c", opacity: 0.75, style: "dome" }),
    area({ ...at, size: [BLAST.radius * 1.5], startRadius: 60, end: time + BLAST.ground, color: "#ffe0a0", opacity: 0.8, style: "shockwave" }),
  );
}

function addBombs(replay: Replay): void {
  for (const player of replay.actors.filter((actor) => actor.kind === "player")) {
    const bombs = timesWith(player, ARCING_AFFLICTION);
    if (bombs.length > 0) player.countdowns = bombs.map(({ start, end }) => ({ start, end, zero: start + BOMB_TIME, title: "Bomb" }));
    for (const { end } of bombs) addExplosion(replay, player, end);
  }
}

/** Smoke where the body is left, and a strand from there to the soul that flies up, and the other way around when it comes back */
function addSoulSplits(replay: Replay): void {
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

export const dhuum: EncounterModule = {
  adjust({ replay }) {
    const isReaper = ({ speciesId, path }: (typeof replay.actors)[number]) => speciesId === REAPER && path.points[0] > ARENA_X;
    for (const actor of replay.actors) if (isReaper(actor) || actor.speciesId === DESMINA) Object.assign(actor, { side: "friendly", role: "friend" });
    /* Dhuum attacks them, so their health matters */
    for (const actor of replay.actors.filter(isReaper)) actor.showsHealth = true;
    replay.bosses = replay.bosses.filter((id) => replay.actors[id].speciesId !== REAPER);
    addThrone(replay);
    addPillar(replay);
    addBombs(replay);
    addSoulSplits(replay);
  },
};
