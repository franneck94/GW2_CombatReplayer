/* The border of a boss on the ground: its hitbox, for as long as it can be attacked */
import { LifeState, type Actor, type GroundShape, type PathTrack, type StepTrack } from "../model.ts";
import { indexAt, valueAt } from "../tracks.ts";
import type { Agent } from "./agents.ts";
import type { Events } from "./events.ts";

/** Determined and invulnerability, bosses have them between their phases. */
export const INVULNERABLE_BUFFS = new Set([757, 762, 895]);
/** In inches. Players have 24. Gadgets without a real hitbox have 8 or less. */
export const MIN_RADIUS = 20;
const COLOR = "#e01000";

/** Before the first change it was the other way around, and without any it can always be targeted. */
function isTargetable({ times, values }: StepTrack, time: number): boolean {
  if (times.length === 0) return true;
  const index = indexAt(times, time);
  return index < 0 ? values[0] === 0 : values[index] === 1;
}

/** The times from `from` to `to` in which something holds, which only changes at the given times */
function spansWhere(from: number, to: number, changes: Iterable<number>[], holds: (time: number) => boolean): [number, number][] {
  const times = [...new Set([from, ...changes.flatMap((track) => [...track])])].filter((time) => time >= from && time < to).sort((a, b) => a - b);
  const spans: [number, number][] = [];
  times.forEach((time, index) => {
    if (!holds(time)) return;
    const end = times[index + 1] ?? to;
    const last = spans.at(-1);
    if (last && last[1] === time) last[1] = end;
    else spans.push([time, end]);
  });
  return spans;
}

/** Whether it is alive and does not have a buff that makes it invulnerable */
function canBeHurt({ life, buffs }: Actor): { changes: Int32Array[]; at(time: number): boolean } {
  const invulnerable = buffs.filter(({ buff }) => INVULNERABLE_BUFFS.has(buff));
  return {
    changes: [life.times, ...invulnerable.map(({ times }) => times)],
    at: (time) => valueAt(life, time, LifeState.Alive) !== LifeState.Dead && !invulnerable.some(({ times, stacks }) => (stacks[indexAt(times, time)] ?? 0) > 0),
  };
}

export function hitboxBorder(radius: number, [start, end]: [number, number], anchor: number, point: [number, number, number]): GroundShape {
  return { kind: "circle", style: "border", size: [radius], start, end, color: COLOR, opacity: 1, isOutline: true, isGrowing: false, isPlayerSkill: false, anchor, point, rotation: 0 };
}

const firstPoint = ({ points }: PathTrack): [number, number, number] | undefined => (points.length > 0 ? [points[0], points[1], points[2]] : undefined);

/**
 * A gadget is not attacked itself but its attack targets, which have their own place and hitbox
 * and can only be targeted while that part can be reached, like an arm that lies on the ground.
 */
function ofTargets(actor: Actor, targets: Agent[], events: Events, end: number): GroundShape[] {
  const hurt = canBeHurt(actor);
  return targets.flatMap((target) => {
    const history = events.histories.get(target);
    if (!history || target.hitboxWidth < MIN_RADIUS) return [];
    const place = firstPoint(history.buildPath()) ?? firstPoint(actor.path);
    if (!place) return [];
    /* the lower one of both, as some parts are in the air and z gets smaller higher up */
    const height = Math.max(place[2], firstPoint(actor.path)?.[2] ?? place[2]);
    const targetable = history.targetable.build();
    const spans = spansWhere(0, end, [targetable.times, ...hurt.changes], (time) => isTargetable(targetable, time) && hurt.at(time));
    return spans.map((span) => hitboxBorder(target.hitboxWidth, span, -1, [place[0], place[1], height]));
  });
}

/** `agents` are those of the actors, in the same order. */
export function buildBorders(actors: Actor[], agents: Agent[], events: Events, end: number): GroundShape[] {
  return actors.flatMap((actor) => {
    if (actor.role !== "boss" || actor.look === "hidden") return [];
    const targets = [...events.attackTargets].filter(([, gadget]) => gadget === agents[actor.id]).map(([target]) => target);
    if (targets.length > 0) return ofTargets(actor, targets, events, end);
    if (actor.hitboxWidth < MIN_RADIUS) return [];
    const hurt = canBeHurt(actor);
    /* one that the recording player could not see is only shown at its last known place */
    const isSeen = (time: number) => actor.kind !== "npc" || valueAt(actor.presence, time, 0) === 1;
    const spans = spansWhere(Math.max(0, actor.start), Math.min(end, actor.end), [actor.targetable.times, actor.presence.times, ...hurt.changes], (time) => isTargetable(actor.targetable, time) && isSeen(time) && hurt.at(time));
    return spans.map((span) => hitboxBorder(actor.hitboxWidth, span, actor.id, [0, 0, 0]));
  });
}
