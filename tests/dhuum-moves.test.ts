import { describe, expect, it } from "vitest";
import { sunkAt } from "../src/scene/actors/humanoid.ts";

describe("Death Mark", () => {
  it("sinks into the ground, stays there and comes out again within the cast", () => {
    expect([sunkAt(0), sunkAt(0.55), sunkAt(1)]).toEqual([0, 1, 0]);
    expect(sunkAt(0.2)).toBeCloseTo(0.5);
    expect(sunkAt(0.85)).toBeCloseTo(0.5);
  });
});
