import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { LogBuilder } from "./log-builder.ts";

const PLAYER = 1000;
const BOSS = 2000;
const START = 50_000;

function fight(species: number): LogBuilder {
  return new LogBuilder(20250101, species)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: BOSS, name: "Boss", species })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 0, 0, 0)
    .move(START, BOSS, 100, 0, 0)
    .event({ time: START, state: StateChange.MaxHealth, source: BOSS, target: 1_000_000 })
    .event({ time: START + 10, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 }, { time: START + 30_000, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 });
}

const keysOf = (log: LogBuilder) => buildReplay(log.read()).actors.find((actor) => actor.kind === "player")!.specialKeys;

describe("special action keys", () => {
  it("are there while a player has the buff that gives them", () => {
    const buff = { source: BOSS, target: PLAYER, skill: 52667, buff: 1, id: 1, value: 60_000 };
    const lost = { ...buff, source: PLAYER, value: 0, buffRemove: 1 };
    const log = fight(43974).event({ ...buff, time: START + 2000 }, { ...lost, time: START + 9000 });
    expect(keysOf(log)).toMatchObject([{ skill: 52325, start: 2000, end: 9000 }]);
  });

  it("are there for the whole fight at Cairn", () => {
    expect(keysOf(fight(17194))).toMatchObject([{ skill: 37924, start: 0, end: 30_000 }]);
  });

  it("are not there at other bosses", () => {
    expect(keysOf(fight(15438))).toBeUndefined();
  });
});

describe("Dagda", () => {
  it("numbers the players in the order of the target buffs", () => {
    const buff = { source: BOSS, target: PLAYER, skill: 65088, buff: 1, id: 65088, value: 8000 };
    const replay = buildReplay(fight(25705).event({ ...buff, time: START + 2000 }, { ...buff, source: PLAYER, time: START + 9000, value: 0, buffRemove: 1 }).read());
    expect(replay.actors.find((actor) => actor.kind === "player")!.marks).toMatchObject([{ start: 2000, end: 9000, symbol: "two" }]);
  });
});
