import { describe, expect, it } from "vitest";
import { categoryOf } from "../src/app/log-filters.ts";

describe("categories of logs", () => {
  it("follow from the folder of the encounter", () => {
    expect(categoryOf("Raids/RaidWings/W4")).toBe("Bastion of the Penitent (W4)");
    expect(categoryOf("Raids/RaidEncounters/IcebroodSaga/Bjora")).toBe("Icebrood Saga");
    expect(categoryOf("Fractals/Nightmare")).toBe("Fractals");
    expect(categoryOf(undefined)).toBe("Other");
  });
});
