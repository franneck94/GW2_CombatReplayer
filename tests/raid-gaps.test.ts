import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { LogBuilder } from "./log-builder.ts";

const [PLAYER, BOSS, ADD] = [1000, 2000, 3000];
const START = 50_000;

/** A player and the boss for 30 s, with somebody else if there is a species for it */
function fight(species: number, health = 1_000_000, add?: number): LogBuilder {
  const log = new LogBuilder(20250101, species)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: BOSS, name: "Boss", species })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 50, 0, 0)
    .move(START, BOSS, 100, 0, 0)
    .event({ time: START, state: StateChange.MaxHealth, source: BOSS, target: health })
    .event({ time: START + 10, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 }, { time: START + 30_000, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 });
  if (add === undefined) return log;
  return log
    .agent({ address: ADD, name: "Add", species: add })
    .move(START, ADD, 200, 0, 0)
    .move(START + 29_000, ADD, 200, 0, 0)
    .event({ time: START + 20, source: PLAYER, target: ADD, value: 5, iff: 1, skill: 9137 });
}

const gain = (source: number, target: number, skill: number, time: number, duration: number) => ({ time: START + time, source, target, skill, buff: 1, value: duration, id: skill });
const lose = (target: number, skill: number, time: number) => ({ ...gain(target, target, skill, time, 0), buffRemove: 1 });
const playerOf = ({ actors }: ReturnType<typeof buildReplay>) => actors.find((actor) => actor.kind === "player")!;

describe("the mode of a replay", () => {
  it.each([[60_000_000, "CM"], [30_000_000, "NM"]])("with %i health at the Peerless is %s", (health, mode) => {
    expect(buildReplay(fight(22000, health).read()).mode).toBe(mode);
  });
});

describe("countdowns", () => {
  it.each([
    ["Conjured Amalgamate", 43974, 53075, 10_000],
    ["Sabir", 21964, 56294, 6000],
  ])("of %s end with the time of the buff", (_, species, buff, time) => {
    const replay = buildReplay(fight(species).event(gain(BOSS, PLAYER, buff, 2000, time), lose(PLAYER, buff, 5000)).read());
    expect(playerOf(replay).countdowns).toMatchObject([{ start: 2000, end: 5000, zero: 2000 + time }]);
  });
});

describe("Samarog", () => {
  it("ties a helper to whom it follows, only while it is there", () => {
    const replay = buildReplay(fight(17188, 1_000_000, 17208).event(gain(BOSS, PLAYER, 38223, 5000, 60_000)).read());
    const helper = replay.actors.find((actor) => actor.speciesId === 17208)!;
    expect(replay.links).toMatchObject([{ from: helper.id, to: playerOf(replay).id, start: 5000, end: helper.end }]);
  });
});

describe("Keep Construct", () => {
  const borders = (log: LogBuilder) => buildReplay(log.read()).shapes.filter((shape) => shape.kind === "doughnut" && shape.size[0] === 1000);

  it("has a border for the whole fight in the challenge mode", () => {
    expect(borders(fight(16235).event(gain(BOSS, PLAYER, 34958, 100, 1000)))).toMatchObject([{ start: 0, end: 30_000 }]);
  });

  it("is gone while it cannot be seen", () => {
    const stealth = (time: number, target: number) => ({ time: START + time, state: StateChange.Stealth, source: BOSS, target });
    const { actors } = buildReplay(fight(16235).event(stealth(5000, 0), stealth(9000, 1)).read());
    const { absent } = actors.find((actor) => actor.speciesId === 16235)!;
    expect([[...absent!.times], [...absent!.values]]).toEqual([[5000, 9000], [1, 0]]);
  });

  it("has none in the normal mode without a core", () => {
    expect(borders(fight(16235))).toEqual([]);
  });
});

describe("Dhuum", () => {
  it("leads from a messenger to the player whom it follows", () => {
    const replay = buildReplay(fight(19450, 1_000_000, 19807).event(gain(PLAYER, ADD, 47702, 3000, 60_000), lose(ADD, 47702, 9000)).read());
    const messenger = replay.actors.find((actor) => actor.speciesId === 19807)!;
    expect(replay.links).toMatchObject([{ from: messenger.id, to: playerOf(replay).id, start: 3000, end: 9000 }]);
  });
});

describe("Twin Largos", () => {
  it.each([[1040, 5960], [720, 5720]])("send a wave out after a Sea Swell of %i ms", (length, start) => {
    const { shapes } = buildReplay(fight(21089).cast(START + 5000, START + 5000 + length, BOSS, 53018).read());
    expect(shapes.filter((shape) => shape.style === "shockwave")).toMatchObject([{ start, size: [1200] }]);
  });

  it("spins the Largos while Aquatic Domain spreads", () => {
    const { actors } = buildReplay(fight(21089).cast(START + 5000, START + 8000, BOSS, 52374).read());
    const { times } = actors.find((actor) => actor.speciesId === 21089)!.facing;
    expect([...times].filter((time) => time >= 5000 && time <= 8000).length).toBeGreaterThan(20);
  });
});

describe("Qadim", () => {
  it.each([[25_000_000, 1], [20_000_000, 0]])("with %i health has %i burning pyres", (health, count) => {
    const { shapes } = buildReplay(fight(20934, health, 21050).read());
    expect(shapes.filter((shape) => shape.style === "fire")).toHaveLength(count);
  });
});
