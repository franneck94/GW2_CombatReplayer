import { describe, expect, it } from "vitest";
import type { Actor } from "../src/replay/model.ts";
import { presenceOf } from "../src/scene/actors/presence.ts";

const track = (times: number[] = [], values: number[] = []) => ({ times: Int32Array.from(times), values: Float32Array.from(values) });
const npc = (over: Partial<Actor> = {}) => ({ kind: "npc", start: 1000, end: 9000, presence: track([1000, 5000], [1, 0]), life: track(), ...over }) as Actor;

describe("presenceOf", () => {
  it("always shows players", () => expect(presenceOf(npc({ kind: "player" }), 0, false).opacity).toBe(1));
  it("shows enemies only while they are there", () => {
    expect(presenceOf(npc(), 500, false).opacity).toBe(0);
    expect(presenceOf(npc(), 2000, false)).toEqual({ opacity: 1, isPresent: true });
    expect(presenceOf(npc(), 6000, false).opacity).toBe(0);
  });
  it("keeps a boss that comes back at its last place", () => {
    const boss = npc({ presence: track([1000, 5000, 7000], [1, 0, 1]) });
    expect(presenceOf(boss, 6000, true)).toEqual({ opacity: 0.35, isPresent: false });
    expect(presenceOf(boss, 6000, false).opacity).toBe(0);
  });
  it("takes a dead enemy away after a moment", () => expect(presenceOf(npc({ life: track([2000], [2]) }), 6000, false).opacity).toBe(0));
});
