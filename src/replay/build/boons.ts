/*
 * Who gave Quickness and Alacrity to the others of each subgroup. For their own one it is the "group generation" of Elite Insights.
 * Both stack in duration: the stacks of a player wait in a queue and only the first one runs. The time that it runs counts for
 * the one who applied it, or for who made it longer. What is still waiting at the end never counted.
 */
import { GROUP_BOONS } from "../boons.ts";
import type { Actor, BoonSum } from "../model.ts";
import { ownerOf, type Agent } from "./agents.ts";
import type { Events, RawBoonChange } from "./events.ts";

interface Part {
  source: number;
  duration: number;
}

interface Stack {
  id: number;
  parts: Part[];
}

/** The queue of one boon on one player */
class Queue {
  private stacks: Stack[] = [];
  private time = 0;

  constructor(private readonly give: (source: number, start: number, end: number) => void) {}

  /** Lets the first stack run until this time. */
  runTo(time: number): void {
    while (this.time < time && this.stacks.length > 0) {
      const part = this.stacks[0].parts[0];
      const ran = Math.min(part.duration, time - this.time);
      this.give(part.source, this.time, this.time + ran);
      this.time += ran;
      part.duration -= ran;
      if (part.duration <= 0) this.stacks[0].parts.shift();
      if (this.stacks[0].parts.length === 0) this.stacks.shift();
    }
    this.time = Math.max(this.time, time);
  }

  change({ kind, id, duration, total }: RawBoonChange, source: number): void {
    if (kind === "apply") this.stacks.push({ id, parts: [{ source, duration }] });
    else if (kind === "activate") this.stacks.sort((a, b) => Number(b.id === id) - Number(a.id === id));
    else if (kind === "clear") this.stacks = [];
    else if (kind === "remove") this.stacks = this.stacks.filter((stack) => stack.id !== id);
    else {
      const stack = this.stacks.find((entry) => entry.id === id);
      if (!stack) return;
      /* the log knows how long it lasts now, so what it had before is that without what was added */
      let before = Math.max(0, total - duration);
      for (const part of stack.parts) {
        part.duration = Math.min(part.duration, before);
        before -= part.duration;
      }
      stack.parts.push({ source, duration: total - stack.parts.reduce((sum, part) => sum + part.duration, 0) });
      stack.parts = stack.parts.filter((part) => part.duration > 0);
      if (stack.parts.length === 0) this.stacks = this.stacks.filter((entry) => entry !== stack);
    }
  }
}

/** Turns the times that somebody gave into sums that can be read at every moment. */
function sumUp(intervals: [start: number, end: number][]): Pick<BoonSum, "times" | "totals" | "rates"> {
  const steps = intervals.flatMap(([start, end]) => [[start, 1], [end, -1]]).sort((a, b) => a[0] - b[0]);
  const times: number[] = [];
  const totals: number[] = [];
  const rates: number[] = [];
  let [time, total, rate] = [0, 0, 0];
  for (const [at, step] of steps) {
    total += rate * (at - time);
    time = at;
    rate += step;
    if (times.at(-1) === at) rates[rates.length - 1] = rate;
    else {
      times.push(at);
      totals.push(total);
      rates.push(rate);
    }
  }
  return { times: Int32Array.from(times), totals: Float64Array.from(totals), rates: Uint16Array.from(rates) };
}

/** True Nature of the dragon stance. The log does not say who extended the boons, but it does so while this is cast. */
const TRUE_NATURE = 51696;
const AFTER_CAST = 500;

export function buildBoons({ boonChanges, histories, end }: Pick<Events, "boonChanges" | "histories" | "end">, actors: Actor[], idOf: (agent: Agent | undefined) => number): BoonSum[] {
  const players = actors.filter((actor) => actor.kind === "player");
  const groupOf = new Map(players.map((actor) => [actor.id, actor.subgroup]));
  const groups = [...new Set(players.map((actor) => actor.subgroup))];
  /* by boon, giver and subgroup that got it */
  const given = new Map<string, [number, number][]>();
  const queues = new Map<string, Queue>();
  const queueOf = (buff: number, target: number) => {
    const key = `${buff} ${target}`;
    let queue = queues.get(key);
    if (queue) return queue;
    queue = new Queue((source, start, stop) => {
      if (source === target || !groupOf.has(source)) return;
      const from = Math.max(0, start);
      if (stop <= from) return;
      const of = `${buff} ${source} ${groupOf.get(target)}`;
      if (!given.has(of)) given.set(of, []);
      given.get(of)!.push([from, stop]);
    });
    queues.set(key, queue);
    return queue;
  };
  const extenders = [...histories].flatMap(([agent, history]) => history.casts.filter((cast) => cast.skill === TRUE_NATURE).map((cast) => ({ agent, cast })));
  const extenderAt = (time: number) => extenders.find(({ cast }) => time >= cast.start && time <= cast.end + AFTER_CAST)?.agent;
  for (const change of boonChanges.toSorted((a, b) => a.time - b.time)) {
    const target = idOf(change.target);
    if (!groupOf.has(target)) continue;
    const queue = queueOf(change.buff, target);
    queue.runTo(change.time);
    const source = change.source ?? (change.kind === "extend" ? extenderAt(change.time) : undefined);
    queue.change(change, idOf(source && ownerOf(source)));
  }
  for (const queue of queues.values()) queue.runTo(end);
  return players.flatMap((actor) =>
    groups.flatMap((group) => {
      const others = players.filter((other) => other.subgroup === group && other !== actor).length;
      return GROUP_BOONS.map(({ buff }) => ({ player: actor.id, buff, group, others, ...sumUp(given.get(`${buff} ${actor.id} ${group}`) ?? []) }));
    }),
  );
}
