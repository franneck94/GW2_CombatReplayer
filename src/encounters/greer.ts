/* Greer, a titan of rot, and its helpers Reeg, Gree and Ereg, who have the same attacks in other sizes */
import type { RawEffect } from "../replay/build/events.ts";
import { LifeState, type Actor, type GroundShape, type Missile, type OrbLook, type Replay } from "../replay/model.ts";
import { facingAt, indexAt, positionAt, StepTrackBuilder, valueAt } from "../replay/tracks.ts";
import { areaAt, playersOf } from "./casts.ts";
import { area, timesWith } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

/** Reeg, Gree and Ereg */
const HELPERS = new Set([26742, 26771, 26859]);
/** At 75, 50 and 25 % a helper cannot be targeted any more, and the log says up to this long after that it vanishes. In milliseconds */
const LEAVING = 3500;
const LEAVES_AT = [75, 25];
/**
 * It comes back at its place for the next phase. The log has its new place up to this long before or after it can be seen again, in milliseconds. It is at least so far away, in inches.
 */
const RETURN = { tolerance: 500, distance: 300 };

/** An area whose size depends on the skill, as the effect is the same for all of them */
interface Attack {
  effect: string;
  /** How long after the start of the skill the effect can come, in milliseconds */
  delay: number;
  radius: Record<number, number>;
}

/** A broad cone in front of them */
const SWEEP: Attack = { effect: "051F8F1650EE0A44960AD1B865DB4BC5", delay: 1000, radius: { 74804: 790, 75036: 750, 75070: 990, 75195: 950, 75210: 590, 75286: 550 } };
const SWEEP_ANGLE = 120;
/** A circle around them */
const STOMP: Attack = { effect: "BA8654BD3D252C4B9A170EE404FBEA15", delay: 3000, radius: { 74710: 800, 75069: 600, 75248: 1000 } };
/** A stomp hits three times, and the effect of its circle is over with the first one. The third comes this long after the start of the skill. */
const THIRD_STOMP = 5000;
/** After each stomp of Greer a wave goes to the outside. */
const WAVE = { effect: "C8D276FDFE582E4485FC5FCE2B617A78", radius: 1500, width: 130, duration: 3000 };
/*
 * While it cannot be hurt and its helpers come, a bubble is around Greer. The effect is around it and ends with the bubble.
 */
const BARRIER = { effect: "BB1DBC24ABF7A24880A98E7696DD2010", radius: 600, color: "#c4f018" };
/*
 * Cage of Decay: roots run from Greer to a place where they grow into a cage. The arrow is at Greer and points a quarter turn to the right
 * of its rotation, and the circle of the cage comes at the same time.
 */
const CAGE = { arrow: "27563132F8532847B4DD2CA7AB5B9CE8", circle: "3A77C01985706240BCB7D04B82124F63", radius: 360, distance: 1415 };
/* as wide as the tiles of the roots that run along it */
const ARROW = { color: "#ffb000", start: 170, width: 200, head: 300, spacing: 170, chevron: 150 };
/** The walls of the cages and of the ripples, as the effects draw them. They are vines. */
const WALL = { color: "#dcff00", size: [200, 100], vines: "#5c7a1e" };
/** Eruption of Rot: so many players have to stand in the circle around the one who has it. The effect tells how many. */
const GREENS: Record<string, "greenTwo" | "greenThree"> = { GreerEruptionOfRotGreen: "greenTwo", GreerEruptionOfRotGreen2: "greenTwo", GreerEruptionofRotGreen3: "greenThree" };
/** Filled from the start. The growing part of the circle still shows when it goes off. */
const GREEN = { color: "#12b83a", opacity: 1 };
/** Infectious Rot and Plague Rot: a filled circle, as whoever walks into it gets the rot too. */
const INFECTION = { buffs: [74900, 74883], radius: 200 };
/**
 * What flies slowly through the arena. Gree and Reeg make Greer stronger with their orbs, until a player blocks them on their way.
 * A blob that follows a player sheds small ones to all sides. Only the blob itself is shown, a dark sphere in purple and yellow smoke.
 */
const EMPOWERING = { skill: 75154, speed: 300 };
const BLOBS = [75089, 74881, 75294];
/** Enfeebling Miasma of Greer and of its helpers: orbs fly out into each of the three cones. */
const MIASMA = [74851, 75288, 75702, 75749, 75919, 75994];
/** They grow into Empowering Beasts where they land. */
const SEEDS = [75343, 74792, 75082];
const LOOKS: Record<"empowering" | "blob" | "seed" | "miasma", OrbLook> = {
  miasma: { style: "ball", color: "#9a2cf0", radius: 13 },
  empowering: { style: "puff", color: "#8d68c8", radius: 40 },
  blob: { style: "rot", color: "#c98a10", radius: 28 },
  seed: { style: "ball", color: "#ff9a3c", radius: 34 },
};
/** The blob that hangs in the air while it sends out the small ones */
const SOURCE_BLOB = { effect: "1DCAF79F42B75D41AC13A9C8968AFAEA", above: 70 };
const [WARNING, ROT, DANGER] = ["#fa7800", "#a83cff", "#ff2418"];

/* One arrow to each cage: a faint way, chevrons that run along it until the roots arrive, and a large head */
function arrowTo({ time, end, point: [x, y, z], rotation }: RawEffect, distance: number): GroundShape[] {
  const way = rotation - Math.PI / 2;
  const at = (away: number): [number, number, number] => [x + Math.cos(way) * away, y + Math.sin(way) * away, z];
  /* a wedge that opens to where the arrow comes from, with its point ahead */
  const wedge = (tip: number, size: number, extra: Partial<GroundShape>) => area({ start: time, end, kind: "pie", size: [size, 70], color: ARROW.color, point: at(tip), rotation: way + Math.PI, opacity: 0.8, ...extra });
  /* some cages are so near that there is only room for the head */
  const length = Math.max(ARROW.head, distance - CAGE.radius - ARROW.start);
  const count = Math.floor((length - ARROW.head) / ARROW.spacing);
  return [
    area({ start: time, end, kind: "rectangle", size: [length - ARROW.head * 0.7, ARROW.width], color: ARROW.color, opacity: 0.25, point: at(ARROW.start + (length - ARROW.head * 0.7) / 2), rotation: way }),
    ...Array.from({ length: count }, (_, index) => wedge(ARROW.start + (index + 1) * ARROW.spacing, ARROW.chevron, { start: time + ((end - time) * index) / count })),
    wedge(ARROW.start + length + 40, ARROW.head, {}),
  ];
}

/** An orb that a player blocks is gone there, and not only when it has reached its target. */
function flownBy({ from, to, start, end }: Missile, speed: number): Missile["to"] {
  const distance = Math.hypot(...from.map((value, axis) => to[axis] - value));
  const part = Math.min(1, (speed * (end - start)) / 1000 / Math.max(1, distance));
  return from.map((value, axis) => value + (to[axis] - value) * part) as Missile["to"];
}

/** The log has them at the height of the body that sends them out, but they fly along the ground. */
function skimGround(missile: Missile, caster: Actor | undefined): void {
  missile.look = LOOKS.miasma;
  const feet = { x: 0, y: 0, z: 0 };
  if (!caster || !positionAt(caster.path, missile.start, feet)) return;
  const height = feet.z - LOOKS.miasma.radius * 2;
  [missile.from, missile.to] = [[missile.from[0], missile.from[1], height], [missile.to[0], missile.to[1], height]];
}

function showOrbs(replay: Replay, effects: RawEffect[]): void {
  replay.missiles = replay.missiles.filter(({ skill, target }) => !BLOBS.includes(skill) || target >= 0);
  for (const missile of replay.missiles) {
    if (missile.skill === EMPOWERING.skill) Object.assign(missile, { look: LOOKS.empowering, to: flownBy(missile, EMPOWERING.speed), target: -1 });
    else if (BLOBS.includes(missile.skill)) missile.look = LOOKS.blob;
    else if (SEEDS.includes(missile.skill)) missile.look = LOOKS.seed;
    else if (MIASMA.includes(missile.skill)) skimGround(missile, replay.actors[missile.source]);
  }
  for (const { guid, time, end, point: [x, y, z] } of effects) {
    if (guid !== SOURCE_BLOB.effect || end <= time) continue;
    const place: Missile["from"] = [x, y, z - SOURCE_BLOB.above];
    replay.missiles.push({ source: -1, skill: 0, start: time, end, from: place, to: place, target: -1, look: LOOKS.blob });
  }
  replay.missiles.sort((a, b) => a.start - b.start);
}

/** When it is at its new place. It does not walk there. */
function arrivalOf({ times, points, jumps }: Actor["path"], visible: number): number {
  let arrival = visible;
  for (let index = 1; index < times.length; index++) {
    if (Math.abs(times[index] - visible) > RETURN.tolerance) continue;
    const at = index * 3;
    if (Math.hypot(points[at] - points[at - 3], points[at + 1] - points[at - 2]) < RETURN.distance) continue;
    jumps[index] = 1;
    arrival = Math.max(arrival, times[index]);
  }
  return arrival;
}

/* in a phase of Greer a helper leaves at 75 and at 25 %, in a split they have to die */
function markHelpers(replay: Replay): void {
  const mark = (name: string, time: number) => (replay.highlights ??= []).push({ name, start: time, end: time, color: "#ff9a3c" });
  for (const { name, speciesId, life, targetable, health } of replay.actors) {
    if (!HELPERS.has(speciesId)) continue;
    targetable.times.forEach((time, index) => {
      const left = !targetable.values[index] && LEAVES_AT.find((percent) => Math.abs(valueAt(health, time, 100) - percent) < 2);
      if (left) mark(`${name} gone at ${left}%`, time);
    });
    const dead = life.values.indexOf(LifeState.Dead);
    if (dead >= 0) mark(`${name} killed`, life.times[dead]);
  }
  replay.highlights?.sort((a, b) => a.start - b.start);
}

function numberGreens({ events, actorOf, guidOf }: EncounterContext): void {
  const numbers = new Map(Object.entries(GREENS).map(([name, symbol]) => [guidOf(name), symbol]));
  for (const { guid, time: start, end, anchor } of events.effects) {
    const symbol = numbers.get(guid);
    const player = symbol && actorOf(anchor);
    /* before the others, as only the first one is shown */
    if (player) player.marks = [{ start, end, color: "#5dff7c", symbol }, ...(player.marks ?? [])];
  }
}

function hideHelpers(events: EncounterContext["events"], actorOf: EncounterContext["actorOf"]): void {
  for (const [agent, history] of events.histories) {
    const actor = HELPERS.has(agent.speciesId) ? actorOf(agent) : undefined;
    const visible = history.visible.build();
    if (!actor || !visible.values.includes(0)) continue;
    const targetable = history.targetable.build();
    const absent = new StepTrackBuilder();
    visible.times.forEach((time, index) => {
      /* it is gone for the players as soon as its phase ends */
      const last = indexAt(targetable.times, time);
      const isLeaving = targetable.values[last] === 0 && time - targetable.times[last] <= LEAVING;
      if (visible.values[index] === 0) absent.push(isLeaving ? targetable.times[last] : time, 1);
      else if (!absent.isEmpty) absent.push(arrivalOf(actor.path, time), 0);
    });
    actor.absent = absent.build();
  }
}

export const greer: EncounterModule = {
  effects: [SWEEP.effect, STOMP.effect, WAVE.effect, BARRIER.effect, CAGE.arrow],
  looks: Object.fromEntries(Object.keys(GREENS).map((name) => [name, GREEN])),

  adjust(context) {
    const { events, replay, actorOf } = context;
    const { shapes } = replay;
    markHelpers(replay);
    numberGreens(context);
    showOrbs(replay, events.effects);
    hideHelpers(events, actorOf);
    const circles = events.effects.filter(({ guid }) => guid === CAGE.circle);
    for (const effect of events.effects) {
      const { guid, time, end, point, rotation, source, anchor } = effect;
      if (guid === BARRIER.effect) {
        const inside = actorOf(anchor);
        if (inside) shapes.push(area({ start: time, end, size: [BARRIER.radius], color: BARRIER.color, opacity: 0.25, style: "dome", anchor: inside.id }));
      } else if (guid === CAGE.arrow) {
        const way = rotation - Math.PI / 2;
        const distances = circles
          .filter((circle) => Math.abs(circle.time - time) < 100 && circle.source === source)
          .map(({ point: [x, y] }) => ({ distance: Math.hypot(x - point[0], y - point[1]), turn: Math.cos(Math.atan2(y - point[1], x - point[0]) - way) }))
          .filter(({ turn }) => turn > 0.98);
        shapes.push(...arrowTo(effect, distances[0]?.distance ?? CAGE.distance));
      }
      if (guid === WAVE.effect) shapes.push(area({ start: time, end: time + WAVE.duration, kind: "doughnut", size: [WAVE.radius - WAVE.width, WAVE.radius], startRadius: WAVE.width, color: ROT, style: "energy", opacity: 0.5, point }));
      const attack = [SWEEP, STOMP].find(({ effect }) => effect === guid);
      const actor = attack && actorOf(source);
      const cast = actor?.casts.findLast(({ skill, start }) => attack!.radius[skill] !== undefined && time >= start - 50 && time < start + attack!.delay);
      if (!actor || !cast) continue;
      const radius = attack!.radius[cast.skill];
      const cone: Partial<GroundShape> = { kind: "pie", rotation: facingAt(actor.facing, time, rotation + Math.PI / 2) };
      shapes.push(area({ start: time, end, color: WARNING, isGrowing: true, opacity: 0.4, point, ...(attack === SWEEP ? { ...cone, size: [radius, SWEEP_ANGLE] } : { size: [radius] }) }));
      /* a stomp that was cut short does not get to the third one */
      if (attack === STOMP && cast.end >= cast.start + THIRD_STOMP && end < cast.start + THIRD_STOMP) shapes.push(area({ start: end, end: cast.start + THIRD_STOMP, size: [radius], color: WARNING, opacity: 0.4, point }));
    }
    for (const shape of shapes) {
      if (shape.kind === "rectangle" && shape.color === WALL.color && shape.size[0] === WALL.size[0] && shape.size[1] === WALL.size[1]) Object.assign(shape, { style: "vines", color: WALL.vines });
    }
    for (const player of playersOf(replay)) {
      for (const span of INFECTION.buffs.flatMap((buff) => timesWith(player, buff))) shapes.push(areaAt(player, span, { size: [INFECTION.radius], color: DANGER, opacity: 1 }));
    }
  },
};
