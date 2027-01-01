/*
 * Movements of a body as a few poses with their times, and a smooth way between them. What the numbers of a pose mean is up to the body.
 */
import type { Motion } from "../sculpture.ts";

/** When it is in this pose, in seconds, and the numbers of the pose */
export type Key = [at: number, ...pose: number[]];

/** How fast a number changes at a key. Where it turns back it stands still for a moment, so that it never goes further than the poses do. */
function slope(keys: Key[], index: number, channel: number): number {
  if (index === 0 || index === keys.length - 1) return 0;
  const [before, here, after] = [keys[index - 1], keys[index], keys[index + 1]];
  const [came, goes] = [(here[channel] - before[channel]) / (here[0] - before[0]), (after[channel] - here[channel]) / (after[0] - here[0])];
  return came * goes <= 0 ? 0 : (2 * came * goes) / (came + goes);
}

/** The pose at a time. Before the first key and after the last one it stays in that pose. */
export function poseAt(keys: Key[], time: number): number[] {
  const next = keys.findIndex(([at]) => at > time);
  if (next <= 0) return keys.at(next)!.slice(1);
  const [from, to] = [keys[next - 1], keys[next]];
  const length = to[0] - from[0];
  const part = (time - from[0]) / length;
  return from.slice(1).map((value, index) => {
    const way = to[index + 1] - value;
    const [start, end] = [slope(keys, next - 1, index + 1) * length, slope(keys, next, index + 1) * length];
    return value + part * (start + part * (3 * way - 2 * start - end + part * (start + end - 2 * way)));
  });
}

/** Movements one after the other, each from its own start on. One that is not over yet when the next one starts is cut off there. */
export const inTurn = (...moves: [start: number, keys: Key[]][]): Key[] => moves.flatMap(([start, keys], index) => {
  const end = moves[index + 1]?.[0] ?? Infinity;
  return keys.map(([at, ...pose]): Key => [at + start, ...pose]).filter(([at]) => at < end);
});

/**
 * Keeps the pose `now` up to date, with the movement of the skill that is cast or `rest`. Where a cast starts, ends or is interrupted, it goes on from the pose that it has.
 * The numbers from `turns` on are angles, so that a whole turn is the same as none.
 */
export function acting(now: number[], rest: number[], acts: Map<number, Key[]>, turns: number): Motion {
  const off = rest.map(() => 0);
  let [before, doing, done] = [0, 0, 0];
  return (_, { time, pose: { action } }) => {
    const keys = acts.get(action?.skill ?? 0);
    const [skill, since] = keys ? [action!.skill!, action!.since ?? 0] : [0, 0];
    const goal = keys ? poseAt(keys, since) : rest;
    const fading = Math.exp((before - time) * 5);
    const isNew = skill !== doing || since < done;
    for (const index of now.keys()) {
      if (isNew) off[index] = now[index] - goal[index];
      if (isNew && index >= turns) off[index] -= Math.round(off[index] / (Math.PI * 2)) * Math.PI * 2;
      off[index] *= fading;
      now[index] = goal[index] + off[index];
    }
    [before, doing, done] = [time, skill, since];
  };
}
