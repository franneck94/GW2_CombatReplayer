/* Mythwright Gambit: Conjured Amalgamate. Elite Insights only knows its shields, so the sizes of its attacks are measured from the hits. */
import type { ActorLook, OrbLook, Replay, StateTrack } from "../replay/model.ts";
import { positionAt } from "../replay/tracks.ts";
import { area, isNear, timesWith } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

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
/** All parts have the animations of the whole body. These are the ones where an arm does something. */
const BOTH_ARMS = /^(?:clap|throw|absorb|death|offngone)/;
const ONE_ARM = { "amalgamate-left": /^(?:smashleft|armlostl|armbackl)/, "amalgamate-right": /^(?:smashright|armlostr|armbackr)/ };
const IDLE = "ugmidle";

/** What flies to the boss while it collects. Players have to catch the swords and shields, and the balls hurt them. */
const ORBS: Record<number, OrbLook> = {
  52086: { style: "ball", color: "#9a2cf0", radius: 38 },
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
  /** Five of them in a row, from the boss to the edge of the platform. Each row is a bit further around the boss. */
  Wall: "9884E51C",
  RupturedGround: "A02A8002",
};
/** The arm hits a circle, and the ground trembles around it. */
const SMASH = { hit: 1722, radius: 540, tremor: 1570, flash: 500 };
/** The radius belongs to the scale 1. */
const JUNK = { hit: 3000, radius: 340, flash: 700 };
const WALL = { parts: 5, height: 260, steps: 6, rowTime: 560, fade: 160 };
const RUPTURE = { radius: 150, duration: 2700 };

const WARNING = "#ff4a12";
const DUST = "#c9a466";

/** Only what this arm does. After it was destroyed nothing else happens until it is back. */
function statesOfArm({ times, names }: StateTrack, own: RegExp): StateTrack {
  const result: StateTrack = { times: [], names: [] };
  let isLost = false;
  names.forEach((name, index) => {
    const isOwn = own.test(name);
    if (isOwn) isLost = name.startsWith("armlost");
    else if (isLost && name !== "death") return;
    result.times.push(times[index]);
    result.names.push(isOwn || BOTH_ARMS.test(name) ? name : IDLE);
  });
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

type Point = [number, number, number];

/** A wall of junk that turns around the boss, over the whole platform */
function addWall(links: Replay["links"], effects: { time: number; point: Point }[]): void {
  const between = (a: Point, b: Point, part: number) => a.map((value, axis) => value + (b[axis] - value) * part) as Point;
  for (let index = 0; index + WALL.parts <= effects.length; index += WALL.parts) {
    const row = effects.slice(index, index + WALL.parts);
    const next = effects.slice(index + WALL.parts, index + WALL.parts * 2);
    /* the next wall is another one */
    const goesOn = next.length === WALL.parts && next[0].time - row[0].time < WALL.rowTime * 2;
    const duration = (goesOn ? next[0].time - row[0].time : WALL.rowTime) / WALL.steps;
    for (let step = 0; step < WALL.steps; step++) {
      const [from, to] = [row[0], row[WALL.parts - 1]].map(({ point }, end) => (goesOn ? between(point, next[end * (WALL.parts - 1)].point, step / WALL.steps) : point));
      const start = row[0].time + step * duration;
      links.push({ kind: "curtain", from, to, start: start - WALL.fade, end: start + duration + WALL.fade, color: "#a87a3c", width: WALL.height });
    }
  }
}

export const conjuredAmalgamate: EncounterModule = {
  adjust({ events, replay }) {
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

    const effects = (id: string) => events.effects.filter(({ guid }) => guid.startsWith(id));
    for (const { time, point } of effects(Effect.SmashWarning)) {
      const hit = time + SMASH.hit;
      const tremor = { kind: "doughnut" as const, size: [SMASH.radius, SMASH.tremor], point };
      replay.shapes.push(
        area({ size: [SMASH.radius], point, start: time, end: hit, color: WARNING, opacity: 0.6, isGrowing: true }),
        area({ size: [SMASH.radius], point, start: hit, end: hit + SMASH.flash, color: DUST, opacity: 0.8, style: "shards" }),
        area({ ...tremor, start: hit, end: hit + SMASH.flash, color: DUST, opacity: 0.25 }),
      );
    }
    for (const { time, point, scale = 0.6 } of effects(Effect.JunkFall)) {
      const own = { size: [JUNK.radius * scale], point };
      replay.shapes.push(area({ ...own, start: time, end: time + JUNK.hit, color: WARNING, opacity: 0.6, isGrowing: true }), area({ ...own, start: time + JUNK.hit, end: time + JUNK.hit + JUNK.flash, color: DUST, opacity: 0.8, style: "shards" }));
    }
    for (const { time, point, scale = 1 } of effects(Effect.RupturedGround)) replay.shapes.push(area({ size: [RUPTURE.radius * scale], point, start: time, end: time + RUPTURE.duration, color: "#d8641a", opacity: 0.55, style: "veins" }));
    addWall(replay.links, effects(Effect.Wall));
    replay.links.sort((a, b) => a.start - b.start);
  },
};
