import { beforeEach, describe, expect, it } from "vitest";
import { Broadcast } from "../src/replay/broadcast.ts";
import { CONJURED_SWORD, LifeState, type Actor, type DamageSum } from "../src/replay/model.ts";

const SECONDS = 60;
const NOBODY = new Set<number>();

/** The damage of each second */
function sumOf(player: number, damageIn: (second: number) => number, bossPart = 1): DamageSum {
  const times = Int32Array.from({ length: SECONDS }, (_, second) => second * 1000);
  let total = 0;
  const all = Float64Array.from(times, (_, second) => (total += damageIn(second)));
  return { player, times, all, boss: all.map((amount) => amount * bossPart) } as unknown as DamageSum;
}

function actor(id: number, diesAt?: number): Actor {
  const life = { times: Int32Array.from(diesAt === undefined ? [] : [diesAt]), values: Float32Array.from(diesAt === undefined ? [] : [LifeState.Dead]) };
  return { id, kind: "player", life } as unknown as Actor;
}

let shown: number;
beforeEach(() => void (shown = 0));

/** Plays from one second to another, and returns who was shown from when on */
function play(broadcast: Broadcast, from: number, to: number, speed = 1, target: "boss" | "all" = "all"): [second: number, player: number][] {
  const changes: [number, number][] = [];
  for (let time = from * 1000; time <= to * 1000; time += 50 * speed) {
    const next = broadcast.next(time, 50, shown, target, NOBODY);
    if (next !== shown) changes.push([time / 1000, next]);
    shown = next;
  }
  return changes;
}

describe("broadcast", () => {
  it("shows who does the most damage now, not since the start", () => {
    const broadcast = new Broadcast({ actors: [actor(0), actor(1)], damage: [sumOf(0, (second) => (second < 20 ? 1000 : 10)), sumOf(1, () => 100)] });
    const changes = play(broadcast, 0, 50);
    expect(changes.map(([, player]) => player)).toEqual([1]);
    expect(changes[0][0]).toBeGreaterThan(25);
    expect(changes[0][0]).toBeLessThanOrEqual(30);
  });

  it("stays with somebody who is nearly as good", () => {
    const broadcast = new Broadcast({ actors: [actor(0), actor(1)], damage: [sumOf(0, () => 100), sumOf(1, () => 105)] });
    broadcast.next(0, 0, 0, "all", NOBODY);
    expect(play(broadcast, 0, 50)).toEqual([]);
  });

  it.each([1, 8])("shows everybody for at least four real seconds at speed %i", (speed) => {
    const broadcast = new Broadcast({ actors: [actor(0), actor(1)], damage: [sumOf(0, (second) => (second % 2 ? 9000 * 3 ** (second / 2) : 0)), sumOf(1, (second) => (second % 2 ? 0 : 9000 * 3 ** (second / 2)))] });
    const changes = play(broadcast, 0, 59, speed);
    expect(changes.length).toBeGreaterThan(0);
    for (let index = 1; index < changes.length; index++) expect(changes[index][0] - changes[index - 1][0]).toBeGreaterThanOrEqual(4 * speed - 0.001);
  });

  it("leaves the dead at once", () => {
    const broadcast = new Broadcast({ actors: [actor(0, 20_000), actor(1)], damage: [sumOf(0, (second) => (second < 20 ? 1000 : 0)), sumOf(1, () => 100)] });
    expect(play(broadcast, 0, 50)).toEqual([[20, 1]]);
  });

  it("decides anew after a jump, in both directions", () => {
    const broadcast = new Broadcast({ actors: [actor(0), actor(1)], damage: [sumOf(0, (second) => (second < 30 ? 1000 : 0)), sumOf(1, (second) => (second < 30 ? 0 : 1000))] });
    broadcast.next(20_000, 16, 0, "all", NOBODY);
    expect(broadcast.next(50_000, 16, 0, "all", NOBODY)).toBe(1);
    expect(broadcast.next(20_000, 16, 1, "all", NOBODY)).toBe(0);
  });

  it("does not change during a pause", () => {
    const broadcast = new Broadcast({ actors: [actor(0), actor(1)], damage: [sumOf(0, () => 1000), sumOf(1, () => 5000)] });
    broadcast.next(20_000, 16, 1, "all", NOBODY);
    for (let frame = 0; frame < 600; frame++) expect(broadcast.next(20_000, 16, 0, "all", NOBODY)).toBe(0);
  });

  it("leaves out hidden players and the conjured swords", () => {
    const broadcast = new Broadcast({ actors: [actor(0), actor(1), actor(2)], damage: [sumOf(0, () => 10), sumOf(1, () => 5000), sumOf(2, () => 100), sumOf(CONJURED_SWORD, () => 9000)] });
    expect(broadcast.next(20_000, 16, 0, "all", new Set([1]))).toBe(2);
    /* also when the one who is shown gets hidden */
    expect(broadcast.next(20_000, 16, 2, "all", new Set([1, 2]))).toBe(0);
  });

  it("counts the same enemies as the damage meter, and stays while nobody hits them", () => {
    const damage = [sumOf(0, () => 100), sumOf(1, () => 5000, 0)];
    expect(new Broadcast({ actors: [actor(0), actor(1)], damage }).next(20_000, 16, 0, "boss", NOBODY)).toBe(0);
    expect(new Broadcast({ actors: [actor(0), actor(1)], damage }).next(20_000, 16, 0, "all", NOBODY)).toBe(1);
    expect(new Broadcast({ actors: [actor(0), actor(1)], damage: [damage[1]] }).next(20_000, 16, 0, "boss", NOBODY)).toBe(0);
  });
});
