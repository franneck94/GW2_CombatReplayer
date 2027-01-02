/* The strike of Secrets of the Obscure in the Cosmic Observatory: Dagda */
import type { Actor, Replay } from "../replay/model.ts";
import { areaAt, castsOf, npcsOf, playersOf } from "./casts.ts";
import { area, findGadgets, standing, timesWith } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

const DAGDA = 25705;
/** The wall that keeps the players on the platform during the fight, at the edge of the floor of the arena */
const WALL = { point: [302, 916, -5962] as [number, number, number], radius: 1478, color: "#3a9bff" };
/** The middle of the arena. She stands a bit to the north of it. */
const MIDDLE: [number, number, number] = [305, 921, -5962];
/** While the Tormented come at 75, 50 and 25 %, everything near the middle belongs to her. At 90 % she only casts the blast. */
const BLAST = { skill: 71082, phase: 70516, radius: 800, hit: 1900, wait: 4000, color: "#ff2418" };
/** She ports away from the middle and spins (Spinning Nebula), which hurts everybody near to her once in each second. */
const NEBULA = { skill: 70103, radius: 300, hit: 1900, end: 5000, color: "#ff2418" };
/** The player who is the target of the Shooting Stars */
const STARS = { effect: "CosmicObservatoryShootingStarsGreenArrow", buff: 70026, width: 100, color: "#38f05c" };
/* the log has the star in the air for only 0.1 s, too short to see, so it is slowed down */
const STAR = { skill: 69560, flight: 450, look: { style: "flash", color: "#8dffb0", radius: 40 } } as const;

/*
 * The orange circle of Demonic Fever and the green one that is shared. The table of effects knows them by the names of
 * other bosses, and not that they are around a player. Sizes are from Elite Insights.
 */
const ON_PLAYERS = new Map([
  ["BDF708225224C64183BA3CE2A609D37F", { radius: 285, duration: 5000, color: "#ff6400", isSpread: true }],
  ["3EEDE16455C8C8449237BCC77F107548", { radius: 160, duration: 6250, color: "#2fc45a", isSpread: false }],
]);

/** The balls of light that players pick up, and throw with the special action key. One that nobody takes goes out after about 11 s. */
const LIGHT = { width: 8, health: 14_940, longest: 20_000, radius: 32, color: "#fff3b0", veins: "#ffd24a" };
/** Challenge mode: the players who are chosen get a number, in the order in which the attack goes for them. */
const TARGET_ORDER = [
  [65869, "one"], [65088, "two"], [64377, "three"], [64999, "four"], [65717, "five"],
] as const;

function showLights({ events, replay }: EncounterContext): void {
  for (const { agent, point } of findGadgets(events, ({ agent, history }) => agent.hitboxWidth === LIGHT.width && history.maxHealth === LIGHT.health)) {
    const [start, end] = [agent.start - events.origin, agent.end - events.origin];
    if (end - start > LIGHT.longest) continue;
    replay.fixtures.push({ kind: "orb", ...standing(point), states: { times: [start, end], names: ["on", "off"] }, radius: LIGHT.radius, color: LIGHT.color, secondColor: LIGHT.veins });
    replay.shapes.push(area({ start, end, size: [LIGHT.radius * 2], color: LIGHT.veins, opacity: 0.8, isOutline: true, point }));
  }
}

function showTargetOrder({ replay }: EncounterContext): void {
  for (const player of playersOf(replay)) {
    for (const [buff, symbol] of TARGET_ORDER) {
      for (const span of timesWith(player, buff)) (player.marks ??= []).push({ ...span, color: "#ffb02a", symbol });
    }
  }
}

const BURST = { duration: 350, tolerance: 200 };

function showCircles({ events, replay, actorOf }: EncounterContext): void {
  for (const { guid, anchor, time, end } of events.effects) {
    const circle = ON_PLAYERS.get(guid);
    const player = circle && actorOf(anchor);
    if (!circle || !player) continue;
    const look = { anchor: player.id, size: [circle.radius], start: time, end: end > time ? Math.min(end, time + circle.duration) : time + circle.duration, color: circle.color };
    replay.shapes.push(area({ ...look, opacity: 0.3, startRadius: circle.radius * 0.1, growsFor: circle.duration }), area({ ...look, opacity: 0.9, isOutline: true }));
    /* a burst when it is full, and not when it was cut short */
    if (circle.isSpread && look.end >= time + circle.duration - BURST.tolerance) replay.shapes.push(area({ ...look, start: look.end, end: look.end + BURST.duration, opacity: 0.85, style: "energy" }));
  }
}

function showBlast(replay: Replay, dagda: Actor): void {
  const phases = timesWith(dagda, BLAST.phase);
  for (const { cast } of castsOf([dagda], BLAST.skill)) {
    const phase = phases.find(({ start }) => start > cast.start && start - cast.start <= BLAST.wait);
    if (!phase) continue;
    const look = { size: [BLAST.radius], point: MIDDLE, color: BLAST.color };
    replay.shapes.push(area({ ...look, start: cast.start, end: cast.start + BLAST.hit, opacity: 0.45, isGrowing: true }));
    replay.shapes.push(area({ ...look, start: cast.start + BLAST.hit, end: phase.end, opacity: 0.45 }));
  }
}

/* a warning that fills up until the first hit, and then the area as long as it hits */
function showNebula(replay: Replay, dagda: Actor): void {
  for (const { cast } of castsOf([dagda], NEBULA.skill)) {
    const look = { size: [NEBULA.radius], color: NEBULA.color };
    const hit = cast.start + NEBULA.hit;
    replay.shapes.push(areaAt(dagda, { start: cast.start, end: Math.min(hit, cast.end) }, { ...look, opacity: 0.4, isGrowing: true }));
    if (cast.end > hit) replay.shapes.push(areaAt(dagda, { start: hit, end: Math.min(cast.end, cast.start + NEBULA.end) }, { ...look, opacity: 0.45 }));
  }
}

/** A green arrow on the ground from Dagda to the target, until the stars fly */
function showStars({ events, replay, actorOf, guidOf }: EncounterContext): void {
  const guid = guidOf(STARS.effect);
  const targets = playersOf(replay).flatMap((player) => timesWith(player, STARS.buff).map((span) => ({ player, ...span })));
  for (const effect of events.effects) {
    const dagda = actorOf(effect.source);
    if (effect.guid !== guid || !dagda) continue;
    const target = targets.find(({ start }) => Math.abs(start - effect.time) < 500);
    if (target) replay.links.push({ kind: "floor-arrow", from: dagda.id, to: target.player.id, start: effect.time, end: effect.end, color: STARS.color, width: STARS.width });
  }
  replay.links.sort((a, b) => a.start - b.start);
  for (const missile of replay.missiles) if (missile.skill === STAR.skill) Object.assign(missile, { look: STAR.look, end: missile.start + STAR.flight });
}

export const cosmicObservatory: EncounterModule = {
  effects: [STARS.effect, ...ON_PLAYERS.keys()],

  adjust(context) {
    const { replay } = context;
    replay.fixtures.push({ kind: "ring-wall", ...standing(WALL.point), states: { times: [0, replay.end], names: ["on", "off"] }, radius: WALL.radius, color: WALL.color });
    for (const dagda of npcsOf(context.replay, DAGDA)) {
      showBlast(context.replay, dagda);
      showNebula(context.replay, dagda);
    }
    showCircles(context);
    showLights(context);
    showTargetOrder(context);
    showStars(context);
  },
};
