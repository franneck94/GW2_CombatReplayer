/* Qadim: his platforms, and the labyrinth in his lamp, which is far below them */
import type { Events } from "../replay/build/events.ts";
import type { Actor, Fixture, GroundShape, PathTrack, StateTrack } from "../replay/model.ts";
import { indexAt } from "../replay/tracks.ts";
import { addAttacks, ATTACK_EFFECTS } from "./qadim-attacks.ts";
import { area, findGadgets, isNear, placeFixtures, standing, type Place, type TimeSpan } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

/** At the start they form a star. */
const PLATFORMS: Place[] = [
  [-5171, 12077, 0], [-6296, 12077, 180], [-6298, 14023, 180], [-6856, 13047, 0], [-8540, 14023, 0], [-7981, 13047, 180],
  [-9657, 12077, 180], [-8538, 12078, 0], [-8540, 10138, 0], [-7981, 11109, 180], [-6296, 10135, 180], [-6856, 11109, 0],
].map(([x, y, degrees]) => ({ point: [x, y, -4729], degrees }));

/** The floor of the labyrinth is at -81. Players who fall from the platforms die before they get here. */
const LAMP_CEILING = -1000;
const LAMP_FLOOR = -81;
/** Where the lamp floats. Everybody who is not further away when they leave goes into it from there. */
const LAMP: Place["point"] = [-7417, 12078, -4731];
const REACH = 800;
/** The middle of the last room, from which everybody leaves the lamp */
const EXIT: Place["point"] = [-5320, 10008, -81];
const LAST_ROOM = 15;
/** Challenge mode: Body of Flame hurts everybody near to a Pyre Guardian each second, for the first time two seconds after it appeared. The radius is measured from the hits. */
const PYRE = { species: 21050, radius: 240, delay: 2000 };
/** Something flickers where the lamp appears a moment later */
const LAMP_WARNING = "1AD3AB702AE2A84D926166F71D867136";
/**
 * The green circle that pulls into the lamp. It is a gadget at the lamp that stays for three seconds, or longer until somebody goes in.
 * Those who walk into it late are pulled in at this distance from the middle. In inches and milliseconds
 */
const PULL = { radius: 400, width: 50, longest: 8000, warns: 2700, color: "#3be04a" };
/** The walls of fire between its rooms are a bit above the floor. Those of the first room have another size. */
const WALL_SIZES = [667, 8];
const WALL_HEIGHT = -1;
/** The walls are at the sides of rooms with this size, so every second half of it is a wall. */
const ROOMS = { x: -9470, y: 14158, size: 1383, count: 4 };
/** Visits that are not further apart are of the same group. In milliseconds */
const SAME_VISIT = 10_000;
/** Before the first one arrives, the first two walls are already open. After the last one is back, the labyrinth gets ready for the next visit. */
const [OPENS_BEFORE, CLOSES_AFTER] = [2000, 1500];
/** After this the walls of a room burn again, first only a bit */
const [KINDLES_AFTER, KINDLE] = [10_000, 5000];

/** Where somebody was before and after, in the game */
interface Visit extends TimeSpan {
  from?: Place["point"];
  entrance: Place["point"];
  exit: Place["point"];
  to?: Place["point"];
}

function visitsOf({ times, points }: PathTrack): Visit[] {
  const visits: Visit[] = [];
  const at = (index: number): Place["point"] => [points[index * 3], points[index * 3 + 1], points[index * 3 + 2]];
  const isInside = (index: number) => points[index * 3 + 2] > LAMP_CEILING;
  for (let index = 0; index < times.length; index++) {
    if (!isInside(index)) continue;
    const first = index;
    while (index + 1 < times.length && isInside(index + 1)) index++;
    visits.push({
      start: times[first], end: times[index + 1] ?? times[index],
      from: first > 0 ? at(first - 1) : undefined, entrance: at(first), exit: at(index), to: index + 1 < times.length ? at(index + 1) : undefined,
    });
  }
  return visits;
}

/** When there was anybody in the lamp */
function tripsOf(visits: Visit[]): TimeSpan[] {
  const trips: TimeSpan[] = [];
  for (const { start, end } of visits.toSorted((a, b) => a.start - b.start)) {
    const last = trips.at(-1);
    if (last && start - last.end < SAME_VISIT) last.end = Math.max(last.end, end);
    else trips.push({ start, end });
  }
  return trips;
}

/** Whether a wall is closed, opens, or burns up again. The log does not tell that they start again as they were for each visit. */
function wallStates({ times, names }: StateTrack, trips: TimeSpan[]): StateTrack {
  const states: StateTrack = { times: [0], names: ["closed"] };
  const add = (time: number, name: string) => {
    states.times.push(time);
    states.names.push(name);
  };
  for (const { start, end } of trips) {
    const own = names.map((name, index) => ({ name, time: times[index] })).filter(({ time }) => time > start - OPENS_BEFORE && time < end + CLOSES_AFTER);
    if (own[0]?.name === "on") add(Math.max(0, start - OPENS_BEFORE), "open");
    for (const { name, time } of own) add(time, name === "off" ? "open" : name === "on" ? "kindle" : "closed");
    add(end + CLOSES_AFTER, "closed");
  }
  return states;
}

/** A wall between two rooms, at a half step in one of the directions */
function wallAt(column: number, row: number, states: StateTrack): Fixture {
  const place = standing([ROOMS.x + column * ROOMS.size, ROOMS.y - row * ROOMS.size, LAMP_FLOOR], column % 1 !== 0 ? 0 : 90);
  return { kind: "fire-wall", ...place, radius: ROOMS.size / 2, states };
}

function findWalls(events: Events, trips: TimeSpan[]): Fixture[] {
  const walls = findGadgets(events, ({ agent, history, point }) =>
    WALL_SIZES.includes(agent.hitboxWidth) && Math.abs(point[2] - WALL_HEIGHT) < 20 && history.states.names.some((name) => name === "opaque" || name === "off"));
  return walls.flatMap(({ point: [x, y], history }) => {
    const [column, row] = [(x - ROOMS.x) / ROOMS.size, (ROOMS.y - y) / ROOMS.size].map((value) => Math.round(value * 2) / 2);
    /* each one is between two rooms */
    return (column % 1 !== 0) === (row % 1 !== 0) ? [] : [wallAt(column, row, wallStates(history.states, trips))];
  });
}

/** When somebody was the first one in a room during a visit, by its number */
function entriesOf(actors: Actor[], { start, end }: TimeSpan): Map<number, number> {
  const entries = new Map<number, number>();
  for (const { path: { times, points } } of actors) {
    for (let index = indexAt(times, start); index < times.length && times[index] < end; index++) {
      if (times[index] < start || points[index * 3 + 2] < LAMP_CEILING) continue;
      const room = Math.round((ROOMS.y - points[index * 3 + 1]) / ROOMS.size) * ROOMS.count + Math.round((points[index * 3] - ROOMS.x) / ROOMS.size);
      entries.set(room, Math.min(entries.get(room) ?? Infinity, times[index]));
    }
  }
  return entries;
}

/**
 * Many logs do not have the walls. But they always do the same: as soon as somebody enters a room, all of its walls open.
 * They burn again a while later, and the one that was used after the next room was entered.
 */
function guessWalls(actors: Actor[], trips: TimeSpan[]): Fixture[] {
  const ways = trips.map((trip) => ({ trip, entries: entriesOf(actors, trip) }));
  const { count } = ROOMS;
  return Array.from({ length: count * count }, (_, room) => room).flatMap((room) => {
    const [column, row] = [room % count, Math.floor(room / count)];
    return [[1, 0], [0, 1]].filter(([right, down]) => column + right < count && row + down < count).map(([right, down]) => {
      const states: StateTrack = { times: [0], names: ["closed"] };
      for (const { trip, entries } of ways) {
        const entered = [room, room + right + down * count].flatMap((side) => entries.get(side) ?? []);
        if (entered.length === 0) continue;
        const kindles = Math.max(...entered) + KINDLES_AFTER;
        const end = trip.end + CLOSES_AFTER;
        const steps: [number, string][] = [[room === 0 ? Math.max(0, trip.start - OPENS_BEFORE) : Math.min(...entered), "open"], [kindles, "kindle"], [kindles + KINDLE, "closed"]];
        for (const [time, name] of [...steps.filter(([time]) => time < end), [end, "closed"] as const]) {
          states.times.push(time);
          states.names.push(name);
        }
      }
      return wallAt(column + right / 2, row + down / 2, states);
    });
  });
}

/** Smoke and light where somebody goes into the lamp or comes out of it, on both sides. Several players at once have the same one. */
function findPassages(visits: Visit[]): Fixture[] {
  const passages: { point: Place["point"]; times: number[] }[] = [];
  const add = (point: Place["point"] | undefined, time: number) => {
    if (!point) return;
    const known = passages.find((passage) => isNear(passage.point, point, 300) && Math.abs(passage.point[2] - point[2]) < 300);
    if (known) known.times.push(time);
    else passages.push({ point, times: [time] });
  };
  for (const { start, end, from, entrance, exit, to } of visits) {
    add(from && isNear(from, LAMP, REACH) ? LAMP : from, start);
    add(entrance, start);
    add(exit, end);
    add(to && isNear(to, LAMP, REACH) ? LAMP : to, end);
  }
  return passages.map(({ point, times }) => {
    const moments = times.toSorted((a, b) => a - b);
    return { kind: "passage", ...standing(point), states: { times: moments, names: moments.map(() => "used") } };
  });
}

/** The circle fills until the lamp appears, and then everybody inside of it goes in. */
function lampCircles(events: Events): GroundShape[] {
  const circles = findGadgets(events, ({ agent, point }) => agent.hitboxWidth === PULL.width && agent.end - agent.start < PULL.longest && isNear(point, LAMP, 10));
  return circles.flatMap(({ agent }) => {
    const [opens, closes] = [agent.start - events.origin, agent.end - events.origin];
    const warning = events.effects.find(({ guid, time }) => guid === LAMP_WARNING && time < opens && time > opens - 2 * PULL.warns);
    const look = { size: [PULL.radius], color: PULL.color, point: LAMP };
    return [
      area({ ...look, start: warning?.time ?? Math.max(0, opens - PULL.warns), end: opens, opacity: 0.35, isGrowing: true }),
      area({ ...look, start: opens, end: closes, opacity: 0.75 }),
    ];
  });
}

/** A green circle leads out of the last room, as into the lamp. The log does not have it, so it is there from the first one in that room. */
function exitCircles(players: Actor[], trips: TimeSpan[]): GroundShape[] {
  return trips.flatMap((trip) => {
    const reached = entriesOf(players, trip).get(LAST_ROOM);
    return reached === undefined ? [] : [area({ start: reached, end: trip.end, size: [PULL.radius], color: PULL.color, opacity: 0.55, point: EXIT })];
  });
}

export const qadim: EncounterModule = {
  effects: ATTACK_EFFECTS,

  adjust({ events, replay }) {
    replay.fixtures.push(...placeFixtures(events, "triangle", PLATFORMS));
    addAttacks(events, replay);
    const circles = lampCircles(events);
    replay.shapes.push(...circles);
    /* the circle only fills before the lamp is there */
    replay.highlights = circles.filter(({ isGrowing }) => !isGrowing).map(({ start, end, color }) => ({ name: "Lamp opened", start, end, color }));
    if (replay.mode === "CM") {
      for (const { id, speciesId, start, end } of replay.actors) if (speciesId === PYRE.species) replay.shapes.push(area({ size: [PYRE.radius], start: start + PYRE.delay, end, color: "#ff5a1a", opacity: 0.5, style: "fire", anchor: id }));
    }
    const players = replay.actors.filter((actor) => actor.kind === "player");
    const visits = players.flatMap((player) => visitsOf(player.path));
    if (visits.length === 0) return;
    const trips = tripsOf(visits);
    replay.shapes.push(...exitCircles(players, trips));
    /* from the first one who came out to the last one */
    for (const trip of trips) {
      const left = visits.filter(({ to, end }) => to && end >= trip.start && end <= trip.end).map(({ end }) => end);
      if (left.length > 0) replay.highlights.push({ name: "Lamp left", start: Math.min(...left), end: Math.max(...left), color: PULL.color });
    }
    const walls = findWalls(events, trips);
    replay.fixtures.push(...(walls.length > 0 ? walls : guessWalls(players, trips)), ...findPassages(visits));
  },
};
