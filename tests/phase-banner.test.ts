import { describe, expect, it } from "vitest";
import { newPhaseAt } from "../src/hud/phase-banner.ts";

const phases = [
  { name: "Phase 1", start: 0, end: 20_000 },
  { name: "Split", start: 20_000, end: 30_000 },
  { name: "Inside", start: 20_000, end: 25_000, isExtra: true },
];

describe("phase banner", () => {
  it("names a phase only for a while after its start", () => {
    expect(newPhaseAt(phases, 0, 3000)?.name).toBe("Phase 1");
    expect(newPhaseAt(phases, 2999, 3000)?.name).toBe("Phase 1");
    expect(newPhaseAt(phases, 3000, 3000)).toBeUndefined();
  });

  it("prefers the phase of the fight over one inside of it", () => {
    expect(newPhaseAt(phases, 21_000, 3000)?.name).toBe("Split");
  });
});
