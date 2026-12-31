/* What the modules of several bosses need */
import type { Agent } from "../replay/build/agents.ts";
import type { AgentHistory, Events } from "../replay/build/events.ts";
import { DefianceState, type Actor, type Fixture, type FixtureKind, type GroundShape, type Highlight, type StateTrack } from "../replay/model.ts";
import { buffAt } from "../replay/tracks.ts";
import type { EncounterContext } from "./types.ts";

/** A thing of the arena, like a platform, a pylon or a tile. Most of them never fight, so they are not actors. */
export interface Gadget {
  agent: Agent;
  history: AgentHistory;
  /** Where it is at first */
  point: [number, number, number];
}

export interface TimeSpan {
  start: number;
  end: number;
}

export function findGadgets({ agents, histories }: Events, matches: (gadget: Gadget) => boolean): Gadget[] {
  return agents.agents.flatMap((agent) => {
    const history = histories.get(agent);
    if (agent.kind !== "gadget" || !history || history.pathPoints.length === 0) return [];
    const gadget: Gadget = { agent, history, point: [history.pathPoints[0], history.pathPoints[1], history.pathPoints[2]] };
    return matches(gadget) ? [gadget] : [];
  });
}

export const isNear = ([x, y]: number[], place: number[], distance: number) => Math.hypot(x - place[0], y - place[1]) < distance;

export function toFixture(kind: FixtureKind, { history }: Gadget, extra: Partial<Fixture> = {}): Fixture {
  return { kind, path: history.buildPath(), facing: history.facing.build(), states: history.states, ...extra };
}

/** Something that never moves, looking to an angle of the game */
export const standing = (point: [number, number, number], degrees = 0): Pick<Fixture, "path" | "facing"> => ({
  path: { times: Int32Array.of(0), points: Float32Array.of(...point), jumps: Uint8Array.of(0) },
  facing: { times: Int32Array.of(0), values: Float32Array.of((degrees * Math.PI) / 180) },
});

export interface Place {
  point: [number, number, number];
  degrees?: number;
  color?: string;
}

/** The gadgets at known places. Without them, as in older logs, there is something that does not change. */
export function placeFixtures(events: Events, kind: FixtureKind, places: Place[], /* skills of players can stand at the same place */ matches: (gadget: Gadget) => boolean = () => true): Fixture[] {
  const gadgets = findGadgets(events, (gadget) => gadget.history.states.times.length > 0 && matches(gadget));
  return places.map(({ point, degrees = 0, color }) => {
    const gadget = gadgets.find((candidate) => isNear(candidate.point, point, 15) && Math.abs(candidate.point[2] - point[2]) < 60);
    if (gadget) return toFixture(kind, gadget, { color });
    return { kind, ...standing(point, degrees), states: { times: [], names: [] }, color };
  });
}

/** When a gadget was in one of these states */
export function timesIn({ times, names }: StateTrack, isActive: (name: string) => boolean, end: number): TimeSpan[] {
  const spans: TimeSpan[] = [];
  names.forEach((name, index) => {
    if (!isActive(name)) return;
    const next = times[index + 1] ?? end;
    const last = spans.at(-1);
    if (last?.end === times[index]) last.end = next;
    else spans.push({ start: times[index], end: next });
  });
  return spans;
}

/** When somebody had a buff */
export function timesWith(actor: Actor, buff: number): TimeSpan[] {
  const spans: TimeSpan[] = [];
  const track = actor.buffs.find((entry) => entry.buff === buff);
  track?.times.forEach((time, index) => {
    if (track.stacks[index] === 0 || (index > 0 && track.stacks[index - 1] > 0)) return;
    const loss = track.stacks.findIndex((stacks, other) => other > index && stacks === 0);
    spans.push({ start: time, end: loss >= 0 ? track.times[loss] : time + (buffAt(track, time)?.remaining ?? 0) });
  });
  return spans;
}

/** When a gadget can be hit, from the first time on. arcdps writes that for its attack target. */
export function timesOpen({ events, replay, actorOf }: EncounterContext, gadget: Actor): TimeSpan[] {
  for (const [target, owner] of events.attackTargets) {
    const track = actorOf(owner) === gadget ? events.histories.get(target)?.targetable.build() : undefined;
    if (!track?.values.includes(1)) continue;
    return [...track.values].flatMap((value, index) => (value === 1 ? [{ start: track.times[index], end: track.times[index + 1] ?? replay.end }] : []));
  }
  return [];
}

export const area = (shape: Partial<GroundShape> & Pick<GroundShape, "size" | "start" | "end" | "color">): GroundShape => ({
  kind: "circle",
  opacity: 0.3,
  isOutline: false,
  isGrowing: false,
  anchor: -1,
  point: [0, 0, 0],
  rotation: 0,
  isPlayerSkill: false,
  ...shape,
});

/** For the timeline: when the defiance bar can be broken */
export function barTimes({ defianceState: { times, values } }: Actor, end: number): Highlight[] {
  return [...times].flatMap((start, index) => (values[index] === DefianceState.Active ? [{ name: "Defiance bar", start: Math.max(0, start), end: Math.min(end, times[index + 1] ?? end), color: "#49d6da" }] : []));
}
