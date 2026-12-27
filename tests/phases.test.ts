import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { LogBuilder } from "./log-builder.ts";

const PLAYER = 1000;
const BOSS = 2000;
const START = 50_000;

/** A fight of a minute in which the health of the boss falls as given, in percent by milliseconds after the start */
function fight(species: number, health: [time: number, percent: number][]): LogBuilder {
  return new LogBuilder(20250101, species)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: BOSS, name: "Boss", species })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 0, 0, 0)
    .move(START, BOSS, 100, 0, 0)
    .event({ time: START, state: StateChange.MaxHealth, source: BOSS, target: 1_000_000 })
    .event(...health.map(([time, percent]) => ({ time: START + time, state: StateChange.HealthPercent, source: BOSS, target: percent * 100 })))
    .event({ time: START + 10, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 }, { time: START + 60_000, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 });
}

const phasesOf = (log: LogBuilder) => buildReplay(log.read()).phases.map(({ name, start, end }) => [name, start, end]);

describe("phases of Ura", () => {
  it("are split at 70 and 40 percent of its health", () => {
    expect(phasesOf(fight(26712, [[0, 100], [10_000, 69], [30_000, 39]]))).toEqual([["100% - 70%", 0, 10_000], ["70% - 40%", 10_000, 30_000], ["40% - 0%", 30_000, 60_000]]);
  });

  it("leaves out those that the fight did not reach", () => {
    expect(phasesOf(fight(26712, [[0, 100], [10_000, 55]]))).toEqual([["100% - 70%", 0, 10_000], ["70% - 40%", 10_000, 60_000]]);
  });

  it("has one more phase after it healed in the challenge mode", () => {
    const determined = { source: BOSS, target: BOSS, skill: 895, buff: 1, id: 1 };
    const log = fight(26712, [[0, 100], [10_000, 69], [20_000, 39], [30_000, 1], [40_000, 100]]).event(
      { ...determined, time: START + 30_000, value: 60_000 },
      { ...determined, time: START + 40_000, buffRemove: 1, value: 20_000 },
    );
    expect(phasesOf(log)).toEqual([["100% - 70%", 0, 10_000], ["70% - 40%", 10_000, 20_000], ["40% - 1%", 20_000, 30_000], ["Healed", 40_000, 60_000]]);
  });
});

describe("phases of Sabir", () => {
  it("leave out the way from a Walloping Wind to where it fights again", () => {
    const log = fight(21964, [[0, 100]])
      .cast(START + 20_000, START + 22_000, BOSS, 56094)
      .event(...([[0, 1], [20_000, 0], [31_000, 1]] as const).map(([time, value]) => ({ time: START + time, state: StateChange.Targetable, source: BOSS, target: value })));
    expect(phasesOf(log)).toEqual([["Phase 1", 0, 20_000], ["Phase 2", 31_000, 60_000]]);
  });
});

describe("phases of Dagda", () => {
  it("has one for each group of Tormented", () => {
    const tormented = { source: BOSS, target: BOSS, skill: 70516, buff: 1, id: 1 };
    const log = fight(25705, [[0, 100]]).event({ ...tormented, time: START + 20_000, value: 60_000 }, { ...tormented, time: START + 30_000, buffRemove: 1, value: 50_000 });
    expect(phasesOf(log)).toEqual([["Phase 1", 0, 20_000], ["Tormented 1", 20_000, 30_000], ["Phase 2", 30_000, 60_000]]);
  });
});
