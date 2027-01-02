import type { BuffTrack, Leap, PathTrack, Replay, StateTrack, StepTrack } from "./model.ts";

/** Positions are logged every 300 ms while somebody moves. After a longer time without any, they stood still. */
const MAX_POSITION_INTERVAL = 700;
const POSITION_INTERVAL = 300;

/** The last index with a time that is not later, or -1 */
export function indexAt(times: ArrayLike<number>, time: number): number {
  let low = 0;
  let high = times.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (times[middle] <= time) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}

export function valueAt(track: StepTrack, time: number, fallback: number): number {
  const index = indexAt(track.times, time);
  return index < 0 ? fallback : track.values[index];
}

/** The health of the boss who is there at that time, in percent. Undefined without a boss */
export function bossHealthAt({ actors, bosses, standIns }: Pick<Replay, "actors" | "bosses" | "standIns">, time: number): number | undefined {
  const standIn = standIns?.find(({ start, end }) => time >= start && time < end);
  if (standIn) return valueAt(actors[standIn.actor].health, time, 100);
  const main = actors[bosses[0]];
  if (!main) return undefined;
  const boss = bosses.map((id) => actors[id]).findLast((actor) => (actor === main || actor.name === main.name) && actor.start <= time) ?? main;
  return valueAt(boss.health, time, 100);
}

/** What a gadget does, and for how long in seconds. Undefined before its first animation */
export function stateAt({ times, names }: StateTrack, time: number): { name: string; since: number } | undefined {
  const index = indexAt(times, time);
  return index < 0 ? undefined : { name: names[index], since: (time - times[index]) / 1000 };
}

/** For values that change continuously, like health */
export function smoothValueAt(track: StepTrack, time: number, fallback: number, duration = 250): number {
  const index = indexAt(track.times, time);
  if (index < 0) return fallback;
  const previous = index > 0 ? track.values[index - 1] : track.values[index];
  const progress = Math.min(1, (time - track.times[index]) / duration);
  return previous + (track.values[index] - previous) * progress;
}

export function angleBetween(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export function facingAt(track: StepTrack, time: number, fallback: number): number {
  const { times, values } = track;
  const index = indexAt(times, time);
  if (index < 0) return values.length > 0 ? values[0] : fallback;
  if (index === times.length - 1) return values[index];
  const start = Math.max(times[index], times[index + 1] - POSITION_INTERVAL);
  const progress = Math.max(0, (time - start) / (times[index + 1] - start || 1));
  return values[index] + angleBetween(values[index], values[index + 1]) * progress;
}

export type Point = { x: number; y: number; z: number };

function readPoint(points: Float32Array, index: number, result: Point): void {
  result.x = points[index * 3];
  result.y = points[index * 3 + 1];
  result.z = points[index * 3 + 2];
}

/** A curve through b and c, with the direction given by the points around them */
function curve(a: number, b: number, c: number, d: number, t: number): number {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

/** Writes the position into the result. Returns false if there is none. */
export function positionAt(track: PathTrack, time: number, result: Point): boolean {
  const { times, points, jumps } = track;
  if (times.length === 0) return false;
  const index = Math.max(0, indexAt(times, time));
  const next = index + 1;
  if (next >= times.length || jumps[next] || time <= times[index]) {
    readPoint(points, index, result);
    return true;
  }

  const isMoving = times[next] - times[index] <= MAX_POSITION_INTERVAL;
  const start = isMoving ? times[index] : times[next] - POSITION_INTERVAL;
  const t = Math.max(0, (time - start) / (times[next] - start));
  const isConnected = (from: number, to: number) =>
    from >= 0 && to < times.length && !jumps[to] && times[to] - times[from] <= MAX_POSITION_INTERVAL;
  const before = isMoving && isConnected(index - 1, index) ? index - 1 : index;
  const after = isConnected(next, next + 1) ? next + 1 : next;
  const at = (point: number, axis: number) => points[point * 3 + axis];
  result.x = curve(at(before, 0), at(index, 0), at(next, 0), at(after, 0), t);
  result.y = curve(at(before, 1), at(index, 1), at(next, 1), at(after, 1), t);
  /* without a curve, as it would dip into the ground */
  result.z = at(index, 2) + (at(next, 2) - at(index, 2)) * t;
  return true;
}

export interface LeapState {
  /** In inches */
  height: number;
  /** From 0 to 1 in the air. Before and after it, it is up to 1 less or more. */
  progress: number;
}

/** How long somebody bends the knees before and after a jump */
const CROUCH = 450;

/** Undefined for somebody who does not jump at this time */
export function leapAt(leaps: Leap[], time: number): LeapState | undefined {
  const leap = leaps.find(({ start, end }) => time > start - CROUCH && time < end + CROUCH);
  if (!leap) return undefined;
  if (time < leap.start) return { height: 0, progress: (time - leap.start) / CROUCH };
  if (time > leap.end) return { height: 0, progress: 1 + (time - leap.end) / CROUCH };
  const progress = (time - leap.start) / (leap.end - leap.start);
  return { height: leap.height * 4 * progress * (1 - progress), progress };
}

export interface BuffState {
  stacks: number;
  /** In milliseconds */
  remaining: number;
  /** How long it was after the last change, to show how much of it is left */
  duration: number;
}

/** Returns undefined if the buff is not there at this time. */
export function buffAt(track: BuffTrack, time: number): BuffState | undefined {
  const index = indexAt(track.times, time);
  if (index < 0 || track.stacks[index] === 0) return undefined;
  return {
    stacks: track.stacks[index],
    remaining: Math.max(0, track.ends[index] - time),
    duration: Math.max(1, track.ends[index] - track.times[index]),
  };
}

/** Collects a track. Entries with the same value as before are left out. */
export class StepTrackBuilder {
  private readonly times: number[] = [];
  private readonly values: number[] = [];

  constructor(private readonly keepsRepeats = false) {}

  get isEmpty(): boolean {
    return this.times.length === 0;
  }

  push(time: number, value: number): void {
    if (this.times.at(-1) === time) {
      this.values[this.values.length - 1] = value;
      return;
    }
    if (!this.keepsRepeats && this.values.at(-1) === value) return;
    this.times.push(time);
    this.values.push(value);
  }

  build(): StepTrack {
    return { times: Int32Array.from(this.times), values: Float32Array.from(this.values) };
  }
}
