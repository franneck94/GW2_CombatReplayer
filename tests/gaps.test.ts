import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { LogBuilder } from "./log-builder.ts";

const PLAYER = 1000;
const BOSS = 2000;
const START = 50_000;

/** A player and the boss, who is hit at the start and at the end of 30 s */
function fight(species: number): LogBuilder {
  return new LogBuilder(20250101, species)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: BOSS, name: "Boss", species })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 50, 0, 0)
    .move(START, BOSS, 100, 0, 0)
    .event({ time: START, state: StateChange.MaxHealth, source: BOSS, target: 1_000_000 })
    .event({ time: START + 10, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 }, { time: START + 30_000, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 });
}

const gain = (target: number, skill: number, time: number, duration: number) => ({ time: START + time, source: target, target, skill, buff: 1, value: duration, id: skill });

describe("tank", () => {
  it.each([
    ["Samarog", 17188, 37868],
    ["Qadim the Peerless", 22000, 56510],
  ])("of %s has a diamond while the boss is fixed on them", (_, species, buff) => {
    const { actors } = buildReplay(fight(species).event(gain(PLAYER, buff, 2000, 8000)).read());
    expect(actors.find((actor) => actor.kind === "player")!.marks).toMatchObject([{ start: 2000, symbol: "tank" }]);
  });
});

describe("Captain Mai Trin", () => {
  it("is gone from when she becomes invulnerable for the echo", () => {
    const { actors } = buildReplay(fight(24033).event(gain(BOSS, 762, 12_000, 600_000)).read());
    expect(actors.find((actor) => actor.speciesId === 24033)!.end).toBe(12_000);
  });
});

describe("Minister Li", () => {
  const ADD = 3000;
  const health = (time: number, percent: number) => ({ time: START + time, state: StateChange.HealthPercent, source: ADD, target: percent * 100 });
  const lose = (target: number, skill: number, time: number) => ({ ...gain(target, skill, time, 0), buffRemove: 1 });
  /** He is away from 5 to 15 s and from 20 to 25 s. The add is in the log until the end. */
  const endOf = (species: number, from: number, ...events: Parameters<LogBuilder["event"]>) => {
    const log = fight(24485)
      .agent({ address: ADD, name: "Add", species })
      .move(START + from, ADD, 100, 100)
      .move(START + 30_000, ADD, 100, 100)
      .event(gain(BOSS, 762, 5000, 600_000), lose(BOSS, 762, 15_000), gain(BOSS, 762, 20_000, 600_000), lose(BOSS, 762, 25_000), health(from, 100), ...events);
    return buildReplay(log.read()).actors.find((actor) => actor.speciesId === species)!.end;
  };

  it.each([
    ["becomes invulnerable without health", [health(11_000, 0.5), gain(ADD, 762, 12_000, 600_000)], 12_000],
    ["has no health left", [health(12_000, 0)], 12_000],
    ["is still there when he comes back", [health(12_000, 40)], 15_000],
    ["was invulnerable before with health", [gain(ADD, 762, 6000, 1000), lose(ADD, 762, 7000), health(12_000, 0)], 12_000],
  ])("loses an add that %s", (_, events, end) => {
    expect(endOf(24261, 5000, ...events)).toBe(end);
  });

  it("loses those of the second split when it ends, not the first", () => {
    expect(endOf(23612, 20_000)).toBe(25_000);
    expect(endOf(24660, 4000)).toBe(25_000);
  });
});

describe("Dhuum", () => {
  it("shows an explosion where the bomb went off", () => {
    const { shapes } = buildReplay(fight(19450).event(gain(PLAYER, 47646, 2000, 13_000), { ...gain(PLAYER, 47646, 9000, 0), buffRemove: 1 }).read());
    expect(shapes.filter((shape) => shape.start === 9000).map((shape) => shape.style)).toEqual(["burst", "dome", "shockwave"]);
  });
});

describe("Sabetha", () => {
  it.each([
    ["the timed bomb", 31485, true, ["burst", "dome", "shockwave"]],
    ["the sapper bomb, which is thrown and does not go off", 31473, false, []],
  ])("shows %s", (_, buff, isGrowing, atTheEnd) => {
    const { shapes } = buildReplay(fight(15375).event(gain(PLAYER, buff, 2000, 3000), { ...gain(PLAYER, buff, 5000, 0), buffRemove: 1 }).read());
    expect(shapes.find((shape) => shape.start === 2000)!.isGrowing ?? false).toBe(isGrowing);
    /* the blast starts when the circle is 90 % full */
    expect(shapes.filter((shape) => shape.start === (isGrowing ? 4700 : 5000)).map((shape) => shape.style)).toEqual(atTheEnd);
  });
});
