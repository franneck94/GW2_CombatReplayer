import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { modeOf } from "../src/replay/mode.ts";
import { LogBuilder } from "./log-builder.ts";

const fight = (species: number, health: number) =>
  new LogBuilder(20261115, species)
    .agent({ address: 1, name: "Tester", profession: 1 })
    .agent({ address: 2, name: "Boss", species })
    .event({ time: 1000, state: StateChange.MaxHealth, source: 2, target: health });

describe("modeOf", () => {
  it("tells the modes apart by the health of the boss", () => {
    expect(modeOf(fight(17188, 29_900_000).read())).toBe("NM");
    expect(modeOf(fight(17188, 39_900_000).read())).toBe("CM");
    expect(modeOf(fight(26712, 100_000_000).read())).toBe("LCM");
  });

  it("is normal for a fight without a challenge mode", () => {
    expect(modeOf(fight(15429, 22_000_000).read())).toBe("NM");
  });

  it("is undefined for what is no raid or strike", () => {
    expect(modeOf(fight(16199, 4_000_000).read())).toBeUndefined();
  });
});
