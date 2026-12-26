import type { BuffTrack } from "../model.ts";

const MAX_TIME = 2 ** 31 - 1;

/** The stacks of one buff on one actor. arcdps logs when each of them is added, extended, and removed. */
export class BuffStacks {
  /** The end of each stack by its id, only for buffs that stack in intensity */
  private readonly stackEnds = new Map<number, number>();
  /** The end of all stacks together, only for buffs that stack in duration */
  private end = 0;
  private readonly times: number[] = [];
  private readonly counts: number[] = [];
  private readonly ends: number[] = [];

  constructor(
    readonly buff: number,
    private readonly isIntensity: boolean,
    private readonly maxStacks: number,
  ) {}

  apply(time: number, id: number, duration: number): void {
    if (this.isIntensity) {
      this.stackEnds.set(id, time + duration);
      if (this.maxStacks > 0 && this.stackEnds.size > this.maxStacks) this.removeShortest();
    } else {
      this.end = Math.max(this.end, time) + duration;
    }
    this.recordAll(time);
  }

  extend(time: number, id: number, addedDuration: number, newDuration: number): void {
    if (this.isIntensity) this.stackEnds.set(id, time + newDuration);
    else this.end = Math.max(this.end + addedDuration, time + newDuration);
    this.recordAll(time);
  }

  remove(time: number, id: number, removedDuration: number): void {
    if (this.isIntensity) this.stackEnds.delete(id);
    else this.end = Math.max(time, this.end - removedDuration);
    this.recordAll(time);
  }

  clear(time: number): void {
    this.stackEnds.clear();
    this.end = time;
    this.recordAll(time);
  }

  build(): BuffTrack {
    return {
      buff: this.buff,
      times: Int32Array.from(this.times),
      stacks: Uint16Array.from(this.counts),
      ends: Int32Array.from(this.ends, (end) => Math.min(end, MAX_TIME)),
    };
  }

  private removeShortest(): void {
    let shortest: number | undefined;
    for (const [id, end] of this.stackEnds) {
      if (shortest === undefined || end < this.stackEnds.get(shortest)!) shortest = id;
    }
    this.stackEnds.delete(shortest!);
  }

  private recordAll(time: number): void {
    this.record(time, this.isIntensity ? this.stackEnds.size : this.end > time ? 1 : 0, this.isIntensity ? Math.max(time, ...this.stackEnds.values()) : this.end);
  }

  /** What is there from this time on. Reports know that without the single stacks. */
  record(time: number, count: number, end: number): void {
    const last = this.times.length - 1;
    if (this.times[last] === time) {
      this.counts[last] = count;
      this.ends[last] = end;
      return;
    }
    if (count === 0 && (last < 0 || this.counts[last] === 0)) return;
    this.times.push(time);
    this.counts.push(count);
    this.ends.push(end);
  }
}
