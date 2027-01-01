/* Mythwright Gambit: Conjured Amalgamate. Elite Insights only knows its shields, so the sizes of its attacks are measured from the hits. */
import type { Events } from "../replay/build/events.ts";
import type { Actor, ActorLook, GroundShape, Link, OrbLook, Replay, StateTrack, Thrown } from "../replay/model.ts";
import { positionAt } from "../replay/tracks.ts";
import { area, isNear, timesWith } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

/** The boss stands next to the platform and looks to the west. */
const WEST = Math.PI;
const PARTS: [look: ActorLook, x: number, y: number][] = [
  ["amalgamate", -2879, -12914],
  ["amalgamate-left", -2879, -13349],
  ["amalgamate-right", -2879, -12465],
];
/** The middle of its body */
const CHEST: [number, number, number] = [-2879, -12914, -2451];
const SCEPTER_HEALTH = 14_940;
/** All parts have the animations of the whole body, which move the other arm too. These are the ones that an arm itself does, also while it is destroyed. */
const ONE_ARM = { "amalgamate-left": /^(?:smashleft|armlostl|armbackl)/, "amalgamate-right": /^(?:smashright|armlostr|armbackr)/ };
type Point = [number, number, number];

/** What flies to the boss while it collects. Players have to catch the swords and shields, and the balls hurt them. */
const ORBS: Record<number, OrbLook> = {
  52086: { style: "ball", color: "#9a2cf0", radius: 26 },
  52105: { style: "flash", color: "#1fc79a", radius: 46 },
  51914: { style: "ring", color: "#1fc79a", radius: 54 },
};

const SHIELDED = 53003;
const SHIELD_RADIUS = { boss: 800, add: 100 };
const CONJURED_SHIELD = 21170;
const PROTECTION = { skill: 52780, delay: 250, duration: 10_000, radius: 360 };

const Effect = {
  SmashWarning: "C3B3FFF1",
  JunkFall: "41F2FD55",
  /** At a Conjured Slash, in the middle of the line that the sword strikes */
  Slash: "2276474B",
  /** Five of them in a row, from the boss to the edge of the platform. Each row is a bit further around the boss. */
  Wall: "9884E51C",
  RupturedGround: "A02A8002",
};
/** The arm hits the quarter of the platform where it comes down, and the ground trembles around it. `radius` is that of the dust. */
const SMASH = { hit: 1722, radius: 540, tremor: 1570, flash: 500, lit: 1200 };
/**
 * The platform is half a ring around a place west of the boss, which golden bands cut into quarters. The sizes are those of the painted floor.
 * `west` is the direction of the middle band, and `step` the angle from one band to the next.
 */
const PLATFORM = { middle: [-3193, -12896], inner: 744, outer: 1768, west: -3.077, step: 0.79 };
/** The radius belongs to the scale 1. */
const JUNK = { hit: 3000, radius: 340, flash: 700 };
const WALL = { parts: 5, rowTime: 560 };
const RUPTURE = { radius: 150, duration: 2700 };

/** The floor of the balcony, as the game has heights: less is higher. */
const FLOOR = -2064;
/** The sword is a player's NPC that casts this. It strikes about 1.05 s after its effect, on a line from the player over 700 inches. Its width is a guess. */
const SLASH = { skill: 52370, hit: 1040, before: 500, after: 700, from: 100, to: 700, width: 200 };
/** Where the sword goes if it hits the body: the place where the body can be hit */
const BODY_HIT: Point = [-3325, -12925, -2451];
const BODY = 43974;
const ARMS = [37464, 10142];
/** The hands gather and throw up the gold this long after the state `throw` starts, and it rains down where junk falls. */
const GOLD = { gather: 1300, gathered: 1900, release: 2600, up: 1400, fall: 1300, lie: 900, latest: 9000 };
/** Where the hands scoop up the gold in front of the boss, and where they let go of it on their way up */
const HANDS = [["amalgamate-left", -13349], ["amalgamate-right", -12465]].map(([look, y]) => {
  const side = Math.sign(Number(y) + 12914);
  return { look, scoop: [-4190, -12914 + side * 205, FLOOR - 90] as Point, release: [-3840, -12914 + side * 215, FLOOR - 670] as Point };
});

/** Challenge mode: whoever is locked on gets the beams of all four scepters when the time is up. The log has a beam as shots after each other. */
const LOCKED_ON = { buff: 53075, time: 10_000 };
const SCEPTER_BEAM = { skill: 51937, pause: 1000, lasts: 280, width: 44, color: "#ff3a6a" };

const WARNING = "#ff4a12";
const DUST = "#c9a466";

/** After this arm was destroyed nothing else happens until it is back, and nothing at all after the death. */
function statesOfArm({ times, names }: StateTrack, own: RegExp): StateTrack {
  const result: StateTrack = { times: [], names: [] };
  let isLost = false;
  for (const [index, name] of names.entries()) {
    if (own.test(name)) isLost = name.startsWith("armlost");
    else if (isLost) continue;
    result.times.push(times[index]);
    result.names.push(name);
    if (name === "death") break;
  }
  return result;
}

/** The bubbles around everything that has a shield, and around the players who use one */
function addShields({ actors, shapes }: Replay): void {
  const place = { x: 0, y: 0, z: 0 };
  for (const actor of actors) {
    if (actor.look === "amalgamate") for (const span of timesWith(actor, SHIELDED)) shapes.push(area({ ...span, size: [SHIELD_RADIUS.boss], point: CHEST, color: "#e4f4ff", opacity: 0.9, style: "dome" }));
    if (actor.speciesId === CONJURED_SHIELD) for (const span of timesWith(actor, SHIELDED)) shapes.push(area({ ...span, size: [SHIELD_RADIUS.add], anchor: actor.id, color: "#bfe0ff", opacity: 0.6, style: "dome" }));
    if (actor.kind !== "player") continue;
    for (const { skill, start } of actor.casts) {
      if (skill !== PROTECTION.skill || !positionAt(actor.path, start + PROTECTION.delay, place)) continue;
      shapes.push(area({ size: [PROTECTION.radius], point: [place.x, place.y, place.z], start: start + PROTECTION.delay, end: start + PROTECTION.delay + PROTECTION.duration, color: "#c9a0d8", opacity: 0.4, style: "dome" }));
    }
  }
}

/** A wall of coins that turns around the boss, over the whole platform */
function goldWall(effects: { time: number; point: Point }[]): Thrown[] {
  const result: Thrown[] = [];
  for (let index = 0; index + WALL.parts <= effects.length; index += WALL.parts) {
    const row = effects.slice(index, index + WALL.parts);
    const next = effects.slice(index + WALL.parts, index + WALL.parts * 2);
    /* the next wall is another one */
    const goesOn = next.length === WALL.parts && next[0].time - row[0].time < WALL.rowTime * 2;
    const last = goesOn ? next : row;
    const [start, end] = [row[0].time, goesOn ? next[0].time : row[0].time + WALL.rowTime];
    result.push({ kind: "coin-wall", start, hit: start, end, from: row[0].point, to: last[0].point, wide: [row[WALL.parts - 1].point, last[WALL.parts - 1].point], source: -1 });
  }
  return result;
}

/** The boss scoops up gold with its hands and throws it into the air. It rains down where the junk falls. */
function goldThrow(actors: Actor[], throws: number[], falls: { time: number; point: Point }[]): Thrown[] {
  const heap = (from: Point, to: Point, start: number, hit: number, end: number, extra: Partial<Thrown>): Thrown => ({ kind: "coins", start, hit, end, from, to, source: -1, ...extra });
  return throws.flatMap((time) => {
    const release = time + GOLD.release;
    const spots = falls.filter((fall) => fall.time > release - 500 && fall.time < time + GOLD.latest);
    /* an arm that does something else at that moment throws nothing */
    const isThrowing = (look: string | number) => {
      const states = actors.find((actor) => actor.look === look)?.states;
      return states?.names[states.times.findLastIndex((start) => start <= time + 1500)] === "throw";
    };
    return [
      ...HANDS.filter(({ look }) => isThrowing(look)).flatMap(({ scoop, release: hand }) => [
        heap(scoop, scoop, time + GOLD.gather, time + GOLD.gathered, release, { spread: 110, count: 90 }),
        /* up and over the balcony, until it cannot be seen anymore */
        heap(hand, [hand[0] - 800, hand[1], FLOOR - 1500], release, release + GOLD.up, release + GOLD.up, { arc: 220, spread: 600, count: 240 }),
      ]),
      ...spots.map(({ time: warned, point }) => {
        const hit = warned + JUNK.hit;
        return heap([point[0] + 250, point[1], point[2] - 2000], point, hit - GOLD.fall, hit, hit + GOLD.lie, { spread: 260, count: 120 });
      }),
    ];
  });
}

/** The giant swords of the players: it rises over the player and strikes along a line, or flies into the body or an arm that it hits. */
function addSlashes(events: Events, replay: Replay, effects: Events["effects"], actorOf: EncounterContext["actorOf"]): Thrown[] {
  const hits = events.hits.filter(({ skill }) => skill === SLASH.skill);
  const place = { x: 0, y: 0, z: 0 };
  return effects.flatMap(({ time, point, source }) => {
    const player: Actor | undefined = actorOf(source);
    if (!player || !positionAt(player.path, time, place)) return [];
    const strikes = time + SLASH.hit;
    const struck = hits.filter((hit) => hit.source?.master === source && Math.abs(hit.time - strikes) < 200).map((hit) => hit.target?.speciesId ?? 0);
    const rotation = Math.atan2(point[1] - place.y, point[0] - place.x);
    const middle = (SLASH.from + SLASH.to) / 2;
    replay.shapes.push(area({ kind: "rectangle", size: [SLASH.to - SLASH.from, SLASH.width], rotation, point: [place.x + Math.cos(rotation) * middle, place.y + Math.sin(rotation) * middle, place.z], start: strikes, end: strikes + SLASH.after, color: "#ffe3a0", opacity: 0.5, isPlayerSkill: true }));
    const to: Point = struck.includes(BODY) ? BODY_HIT : [point[0], point[1], FLOOR - (struck.some((species) => ARMS.includes(species)) ? 190 : 80)];
    return [{ kind: "sword", start: time - SLASH.before, hit: strikes, end: strikes + SLASH.after, from: [place.x, place.y, place.z], to, source: player.id } as Thrown];
  });
}

/** The quarter of the platform in which a place is, as a sector of the ring */
function quarterAt([x, y, z]: Point): Pick<GroundShape, "kind" | "size" | "rotation" | "point"> {
  const [middleX, middleY] = PLATFORM.middle;
  const turn = Math.atan2(y - middleY, x - middleX) - PLATFORM.west;
  const index = Math.max(-2, Math.min(1, Math.floor(Math.atan2(Math.sin(turn), Math.cos(turn)) / PLATFORM.step)));
  return { kind: "pie", size: [PLATFORM.outer, (PLATFORM.step * 180) / Math.PI, PLATFORM.inner], rotation: PLATFORM.west + (index + 0.5) * PLATFORM.step, point: [middleX, middleY, z] };
}

/** The shots of each scepter become one beam. */
function addScepterBeams(replay: Replay): void {
  const running = new Map<string, Link>();
  for (const { skill, source, target, start, from } of replay.missiles) {
    if (skill !== SCEPTER_BEAM.skill || target < 0) continue;
    const key = `${source} ${target}`;
    const beam = running.get(key);
    if (beam && start < beam.end + SCEPTER_BEAM.pause) {
      beam.end = start + SCEPTER_BEAM.lasts;
      continue;
    }
    const next: Link = { kind: "beam", from, to: target, start, end: start + SCEPTER_BEAM.lasts, color: SCEPTER_BEAM.color, width: SCEPTER_BEAM.width };
    running.set(key, next);
    replay.links.push(next);
  }
  replay.links.sort((a, b) => a.start - b.start);
  replay.missiles = replay.missiles.filter(({ skill }) => skill !== SCEPTER_BEAM.skill);
  for (const player of replay.actors.filter((actor) => actor.kind === "player")) {
    for (const { start, end } of timesWith(player, LOCKED_ON.buff)) {
      (player.marks ??= []).push({ start, end, color: SCEPTER_BEAM.color });
      (player.countdowns ??= []).push({ start, end, zero: start + LOCKED_ON.time, title: "Scepter beams" });
    }
  }
}

export const conjuredAmalgamate: EncounterModule = {
  adjust({ events, replay, actorOf }) {
    for (const actor of replay.actors.filter((entry) => entry.kind === "gadget")) {
      const [x, y] = actor.path.points;
      const part = PARTS.find(([, partX, partY]) => isNear([x, y], [partX, partY], 30));
      if (part && actor.maxHealth > SCEPTER_HEALTH) {
        [actor.look] = part;
        actor.role = "boss";
        actor.facing = { times: Int32Array.of(0), values: Float32Array.of(WEST) };
        const own = ONE_ARM[part[0] as keyof typeof ONE_ARM];
        if (own && actor.states) actor.states = statesOfArm(actor.states, own);
      } else if (actor.maxHealth === SCEPTER_HEALTH && actor.look !== "hidden") Object.assign(actor, { look: "scepter", role: "friend" });
    }
    for (const missile of replay.missiles) missile.look = ORBS[missile.skill];
    addShields(replay);
    addScepterBeams(replay);

    const effects = (id: string) => events.effects.filter(({ guid }) => guid.startsWith(id));
    for (const { time, point } of effects(Effect.SmashWarning)) {
      const hit = time + SMASH.hit;
      const tremor = { kind: "doughnut" as const, size: [SMASH.radius, SMASH.tremor], point };
      replay.shapes.push(
        area({ ...quarterAt(point), start: time, end: hit, color: WARNING, opacity: 0.5, isGrowing: true }),
        /* two layers, as one is hardly seen on the gold */
        area({ ...quarterAt(point), start: hit, end: hit + SMASH.lit, color: "#ff2a10", opacity: 1, style: "energy" }),
        area({ ...quarterAt(point), start: hit, end: hit + SMASH.lit, color: "#ff2a10", opacity: 1 }),
        area({ size: [SMASH.radius], point, start: hit, end: hit + SMASH.flash, color: DUST, opacity: 0.8, style: "shards" }),
        area({ ...tremor, start: hit, end: hit + SMASH.flash, color: DUST, opacity: 0.25 }),
      );
    }
    for (const { time, point, scale = 0.6 } of effects(Effect.JunkFall)) {
      const own = { size: [JUNK.radius * scale], point };
      replay.shapes.push(area({ ...own, start: time, end: time + JUNK.hit, color: WARNING, opacity: 0.6, isGrowing: true }), area({ ...own, start: time + JUNK.hit, end: time + JUNK.hit + JUNK.flash, color: DUST, opacity: 0.8, style: "shards" }));
    }
    for (const { time, point, scale = 1 } of effects(Effect.RupturedGround)) replay.shapes.push(area({ size: [RUPTURE.radius * scale], point, start: time, end: time + RUPTURE.duration, color: "#d8641a", opacity: 0.55, style: "veins" }));
    const boss = replay.actors.find((actor) => actor.look === "amalgamate");
    const throws = boss?.states?.times.filter((_, index) => boss.states!.names[index] === "throw") ?? [];
    replay.thrown = [...goldWall(effects(Effect.Wall)), ...goldThrow(replay.actors, throws, effects(Effect.JunkFall)), ...addSlashes(events, replay, effects(Effect.Slash), actorOf)].sort((a, b) => a.start - b.start);
  },
};
