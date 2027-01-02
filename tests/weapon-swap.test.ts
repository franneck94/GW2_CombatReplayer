import { describe, expect, it } from "vitest";
import { weaponSwapsOf } from "../src/replay/build/skill-bar.ts";

const held = (...sets: number[]) => ({ times: Int32Array.from(sets, (_, index) => index * 1000), values: Float32Array.from(sets) });
const swapsOf = (profession: string, spec: string, ...sets: number[]) => weaponSwapsOf({ profession, spec, weaponSet: held(...sets) });

describe("weapon swaps", () => {
  it("are changes between the two sets on land or in water", () => {
    expect(swapsOf("Guardian", "Firebrand", 4, 5, 2, 5, 4, 3, 4, 0, 1)).toEqual({ times: [1000, 4000, 8000], cooldown: 10_000 });
  });

  it("recharge faster for warriors, and some cannot swap", () => {
    expect(swapsOf("Warrior", "Berserker", 4, 5)?.cooldown).toBe(5000);
    expect([swapsOf("Engineer", "Holosmith", 4, 5), swapsOf("Warrior", "Bladesworn", 4, 5)]).toEqual([undefined, undefined]);
  });
});
