import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { accumulateHits } from "../src/replay/accumulated.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { LogBuilder } from "./log-builder.ts";

const PLAYER = 1000;
const BOSS = 2000;
const START = 50_000;
const HUNDRED_BLADES = 14554;

/** Hits of 100 at these times, with casts of the skill from one time to another */
function accumulate(times: number[], casts: [number, number][]) {
  const log = new LogBuilder(20250101, 17194)
    .agent({ address: PLAYER, name: "Tester", profession: 2, elite: 0 })
    .agent({ address: BOSS, name: "Cairn", species: 17194 })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 0, 0)
    .move(START, BOSS, 100, 0);
  for (const [from, to] of casts) {
    const cast = { source: PLAYER, skill: HUNDRED_BLADES, value: to - from, buffDamage: to - from };
    log.event({ ...cast, time: START + from, activation: 1 }, { ...cast, time: START + to, activation: 3 });
  }
  log.event(...times.map((time) => ({ time: START + time, source: PLAYER, target: BOSS, value: 100, iff: 1, skill: HUNDRED_BLADES })));
  const { totals, replacedAt } = accumulateHits(buildReplay(log.read()));
  return { totals: [...totals], replacedAt: [...replacedAt] };
}

const BLEEDING = 736;
const BURNING = 737;

function accumulateTicks(ticks: [time: number, skill: number][]) {
  const log = new LogBuilder(20250101, 17194)
    .agent({ address: PLAYER, name: "Tester", profession: 2, elite: 0 })
    .agent({ address: BOSS, name: "Cairn", species: 17194 })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 0, 0)
    .move(START, BOSS, 100, 0)
    .event(...ticks.map(([time, skill]) => ({ time: START + time, source: PLAYER, target: BOSS, buff: 1, buffDamage: 100, iff: 1, skill })));
  const { totals, replacedAt } = accumulateHits(buildReplay(log.read()));
  return { totals: [...totals], replacedAt: [...replacedAt] };
}

describe("accumulated damage", () => {
  it("adds up the stacks of a condition for each tick, and starts again with the next one", () => {
    const { totals, replacedAt } = accumulateTicks([[1000, BLEEDING], [1001, BURNING], [1040, BLEEDING], [1300, BLEEDING], [1960, BLEEDING], [2001, BURNING], [2010, BLEEDING]]);
    expect(totals).toEqual([300, 100, 0, 0, 200, 100, 0]);
    expect(replacedAt).toEqual([Infinity, Infinity, -Infinity, -Infinity, Infinity, Infinity, -Infinity]);
  });

  it("leaves out buffs that deal damage but are no conditions", () => {
    expect(accumulateTicks([[1000, 999_999], [2000, 999_999]]).totals).toEqual([0, 0]);
  });

  it("counts up with each hit of a cast and starts again with the next one", () => {
    const { totals, replacedAt } = accumulate([1200, 1400, 1600, 3200, 3400, 3600], [[1000, 1700], [3000, 3700]]);
    expect(totals).toEqual([100, 200, 300, 100, 200, 300]);
    expect(replacedAt).toEqual([1400, 1600, Infinity, 3400, 3600, Infinity]);
  });

  it("leaves out skills with few hits, and hits without a cast", () => {
    expect(accumulate([1200, 1600], [[1000, 1700]]).totals).toEqual([0, 0]);
    expect(accumulate([5000, 5200, 5400], [[1000, 1700]]).totals).toEqual([0, 0, 0]);
  });
});
