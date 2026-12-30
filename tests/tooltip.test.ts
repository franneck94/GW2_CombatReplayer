import { describe, expect, it } from "vitest";
import { describeFact } from "../src/hud/tooltip.ts";

describe("the facts in the tooltip of a skill", () => {
  it("reads like in the game", () => {
    expect(describeFact({ type: "Damage", text: "Damage", hit_count: 7, dmg_multiplier: 0.35 })).toBe("Damage(7x): 2.45");
    expect(describeFact({ type: "Damage", text: "Projectile Damage", hit_count: 1, dmg_multiplier: 0.275 })).toBe("Projectile Damage: 0.275");
    expect(describeFact({ type: "Distance", text: "Radius", distance: 130 })).toBe("Radius: 130");
    expect(describeFact({ type: "Range", text: "Range", value: 1200 })).toBe("Range: 1,200");
    expect(describeFact({ type: "ComboFinisher", text: "Combo Finisher", percent: 20, finisher_type: "Projectile" })).toBe("Combo Finisher: Projectile (20%)");
    expect(describeFact({ type: "Buff", status: "Might", duration: 10, description: "Increased outgoing damage." })).toBe("Might(10s): Increased outgoing damage.");
  });

  it("shows those without a number, and those that the API has no type for", () => {
    expect(describeFact({ type: "Unblockable", text: "Unblockable", value: true })).toBe("Unblockable");
    expect(describeFact({ type: "NoData", text: "<c=@abilitytype>Heat Threshold</c>" })).toBe("Heat Threshold");
    expect(describeFact({ text: "Life Force Cost", percent: 21 })).toBe("Life Force Cost: 21%");
    expect(describeFact({ type: "Recharge", text: "Recharge", value: 8 })).toBeUndefined();
  });
});
