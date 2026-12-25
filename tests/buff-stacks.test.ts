import { describe, expect, it } from "vitest";
import { BuffStacks } from "../src/replay/build/buff-stacks.ts";
import { buffAt } from "../src/replay/tracks.ts";

describe("buffs that stack in intensity", () => {
  it("counts the stacks and forgets removed ones", () => {
    const might = new BuffStacks(740, true, 25);
    might.apply(0, 1, 10_000);
    might.apply(100, 2, 5000);
    might.remove(3000, 1, 7000);
    const track = might.build();
    expect(buffAt(track, 50)).toMatchObject({ stacks: 1, remaining: 9950 });
    expect(buffAt(track, 200)).toMatchObject({ stacks: 2, remaining: 9800 });
    expect(buffAt(track, 3100)).toMatchObject({ stacks: 1, remaining: 2000 });
  });

  it("drops the shortest stack above the limit", () => {
    const might = new BuffStacks(740, true, 2);
    might.apply(0, 1, 1000);
    might.apply(0, 2, 9000);
    might.apply(10, 3, 5000);
    expect(buffAt(might.build(), 20)).toMatchObject({ stacks: 2, remaining: 8980 });
  });
});

describe("buffs that stack in duration", () => {
  it("adds up the time", () => {
    const quickness = new BuffStacks(1187, false, 5);
    quickness.apply(0, 1, 3000);
    quickness.apply(1000, 2, 3000);
    const track = quickness.build();
    expect(buffAt(track, 1000)).toMatchObject({ stacks: 1, remaining: 5000 });
  });

  it("is gone when all stacks are removed", () => {
    const quickness = new BuffStacks(1187, false, 5);
    quickness.apply(0, 1, 3000);
    quickness.clear(500);
    expect(buffAt(quickness.build(), 600)).toBeUndefined();
  });

  it("gets longer when it is extended", () => {
    const alacrity = new BuffStacks(30328, false, 9);
    alacrity.apply(0, 1, 2000);
    alacrity.extend(1000, 1, 1500, 2500);
    expect(buffAt(alacrity.build(), 1000)?.remaining).toBe(2500);
  });
});
