import { describe, expect, it } from "vitest";
import { Result, StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { LogBuilder } from "./log-builder.ts";

const PLAYER = 1000;
const BOSS = 2000;
const START = 50_000;

describe("crowd control", () => {
  it("joins what is written as several kinds at once, and puts a sign above the head", () => {
    const hit = { source: BOSS, target: PLAYER, result: Result.CrowdControl, iff: 1 };
    const log = new LogBuilder(20250101, 16123)
      .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
      .agent({ address: BOSS, name: "Boss", species: 16123 })
      .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
      .move(START, PLAYER, 50, 0, 0)
      .move(START, BOSS, 100, 0, 0)
      .event({ time: START + 10, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 })
      .event({ source: PLAYER, target: PLAYER, skill: 1122, buff: 1, id: 1, time: START + 30_000, value: 5000 }, { ...hit, time: START + 31_000, skill: 23294, value: 2000 })
      .event({ ...hit, time: START + 5000, skill: 23295, value: 1500 }, { ...hit, time: START + 5000, skill: 23294, value: 2000 }, { ...hit, time: START + 20_000, skill: 23307, value: 1000 })
      /* downed by a knock: no sign over somebody who lies there */
      .event({ ...hit, time: START + 25_000, skill: 23294, value: 3000 }, { time: START + 26_000, state: StateChange.ChangeDown, source: PLAYER });
    const player = buildReplay(log.read()).actors.find((actor) => actor.kind === "player")!;
    expect(player.controls).toEqual([{ start: 5000, end: 7000, kind: "knockdown" }, { start: 20_000, end: 21_000, kind: "fear" }, { start: 25_000, end: 28_000, kind: "knockdown" }]);
    expect(player.marks?.map(({ start, symbol }) => [start, symbol])).toEqual([[5000, "stun"], [20_000, "stun"], [25_000, "stun"]]);
    expect(player.marks?.at(-1)?.end).toBe(26_000);
  });
});
