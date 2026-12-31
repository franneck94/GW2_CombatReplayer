/* How long the players had the buffs of their relics, sigils and runes and the bonus of their writ, up to a moment of the replay */
import { buffs, type BuffInfo } from "../data/index.ts";
import { LifeState, type Actor, type BuffTrack } from "./model.ts";
import { indexAt } from "./tracks.ts";

/** Some relics are not listed as gear. */
const isGear = (info: BuffInfo | undefined): info is BuffInfo => info?.class === "Gear" || (info?.class === "Other" && info.name.startsWith("Relic of "));

/** A writ gives its bonus only above this part of the health, in percent. */
export const WRIT_HEALTH = 90;
export const WRIT = /^Writ of Masterful (?:Strength|Malice|Accuracy)$/;

export interface GearBuff {
  buff: number;
  info: BuffInfo;
}

/** Those that at least one of the players had, the most common ones first */
export function gearBuffs(players: Actor[]): GearBuff[] {
  const owners = new Map<number, number>();
  for (const { buffs: tracks } of players) {
    for (const { buff, stacks } of tracks) if ((WRIT.test(buffs[buff]?.name ?? "") || isGear(buffs[buff])) && stacks.some((count) => count > 0)) owners.set(buff, (owners.get(buff) ?? 0) + 1);
  }
  return [...owners].sort(([a, first], [b, second]) => second - first || a - b).map(([buff]) => ({ buff, info: buffs[buff]! }));
}

/** A value that can be added up quickly to every moment */
class Sum {
  private readonly totals: Float64Array;

  constructor(private readonly times: ArrayLike<number>, private readonly rateAt: (index: number) => number) {
    this.totals = new Float64Array(times.length);
    for (let index = 1; index < times.length; index++) this.totals[index] = this.totals[index - 1] + rateAt(index - 1) * this.span(index - 1, times[index]);
  }

  /** What was before the fight does not count. */
  private span(index: number, end: number): number {
    return Math.max(0, end - Math.max(0, this.times[index]));
  }

  at(time: number): number {
    const index = indexAt(this.times, time);
    return index < 0 ? 0 : this.totals[index] + this.rateAt(index) * this.span(index, time);
  }
}

/** The buff only while the writ works: it is there and the player is healthy enough */
export function activeWrit(health: Actor["health"], track: BuffTrack): BuffTrack {
  const times = Int32Array.from(new Set([...track.times, ...health.times])).sort();
  const stacks = Uint16Array.from(times, (time) => (track.stacks[indexAt(track.times, time)] > 0 && health.values[Math.max(0, indexAt(health.times, time))] > WRIT_HEALTH ? 1 : 0));
  return { ...track, times, stacks };
}

/** The uptime of one buff on one player */
export class Uptime {
  private readonly had: Sum;
  private readonly stacks: Sum;
  private readonly dead: Sum;

  constructor({ life }: Pick<Actor, "life">, track: BuffTrack) {
    this.had = new Sum(track.times, (index) => (track.stacks[index] > 0 ? 1 : 0));
    this.stacks = new Sum(track.times, (index) => track.stacks[index]);
    this.dead = new Sum(life.times, (index) => (life.values[index] === LifeState.Dead ? 1 : 0));
  }

  /** The part of the time that the player was not dead, from 0 to 1, and the average number of stacks in that time */
  at(time: number): { part: number; stacks: number } {
    const active = time - this.dead.at(time);
    if (active <= 0) return { part: 0, stacks: 0 };
    return { part: Math.min(1, this.had.at(time) / active), stacks: this.stacks.at(time) / active };
  }
}
