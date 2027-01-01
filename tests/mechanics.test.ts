import { describe, expect, it } from "vitest";
import { ContentType, StateChange } from "../src/evtc/statechange.ts";
import { keptInside } from "../src/hud/draggable.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { mechanicsTable } from "../src/replay/mechanics.ts";
import { LogBuilder } from "./log-builder.ts";

const PLAYER = 1000;
const OTHER = 1001;
const BOSS = 2000;
const START = 50_000;

/** Two players and the boss, who is hit, so that the fight has started */
function fight(species: number, z: number): LogBuilder {
  return new LogBuilder(20250101, species)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: OTHER, name: "Other", profession: 2, elite: 0 })
    .agent({ address: BOSS, name: "Boss", species })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 0, 0, z)
    .move(START, OTHER, 0, 100, z)
    .move(START, BOSS, 100, 0, z)
    .event({ time: START, state: StateChange.MaxHealth, source: BOSS, target: 1_000_000 })
    .event({ time: START + 10, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 }, { time: START + 30_000, source: PLAYER, target: BOSS, value: 5, iff: 1, skill: 9137 });
}

const gain = (target: number, skill: number, time: number, duration: number) => ({ time: START + time, source: target, target, skill, buff: 1, value: duration, id: skill });
const hit = (target: number, skill: number, time: number) => ({ time: START + time, source: BOSS, target, skill, value: 500, iff: 1 });
const playersOf = (replay: ReturnType<typeof buildReplay>) => replay.actors.filter((actor) => actor.kind === "player").map((actor) => actor.id);

/** Each mechanic with the times of each player */
function counted(replay: ReturnType<typeof buildReplay>) {
  return Object.fromEntries(replay.mechanics!.map(({ name, events }) => [name, events.map(({ time, player }) => [time, playersOf(replay).indexOf(player)])]));
}

describe("mechanics", () => {
  it("counts the bombs of Sabetha for those who got them", () => {
    const log = fight(15375, 0).event(gain(PLAYER, 31485, 2000, 3000), gain(OTHER, 31473, 4000, 5000), gain(OTHER, 31485, 9000, 3000));
    expect(counted(buildReplay(log.read()))).toEqual({ Timed: [[2000, 0], [9000, 1]], Sapper: [[4000, 1]], Nuked: [] });
  });

  it("counts the hits of one green of Cairn once", () => {
    const log = fight(17194, -1330).event(hit(PLAYER, 38074, 5000), hit(PLAYER, 38074, 5200), hit(PLAYER, 38074, 9000));
    expect(counted(buildReplay(log.read())).Lifted).toEqual([[5000, 0], [9000, 0]]);
  });

  it("counts each green orb of Decima once for who collects it", () => {
    const absorbed = (orb: number, time: number) => ({ ...hit(PLAYER, 74898, time), source: orb });
    const log = fight(26774, -5450).agent({ address: 3000, name: "Orb", species: 26798 }).agent({ address: 3001, name: "Orb", species: 26798 });
    log.move(START, 3000, 0, 0, -5450).move(START, 3001, 0, 0, -5450).event(absorbed(3000, 2000), absorbed(3000, 2500), absorbed(3001, 3000), absorbed(3000, 3500));
    expect(counted(buildReplay(log.read())).Greens).toEqual([[2000, 0], [3000, 0]]);
  });

  it("counts who stands in a green circle of Cairn when it triggers", () => {
    const log = fight(17194, -1330)
      .move(START + 1000, PLAYER, 14585, 2380, -1330)
      .cast(START + 2000, START + 9000, BOSS, 37629);
    expect(counted(buildReplay(log.read())).Greens).toEqual([[5300, 0]]);
  });

  it("counts how often Xera sends somebody away", () => {
    const log = fight(16246, 0).event(gain(PLAYER, 34997, 3000, 1000), { ...gain(PLAYER, 34997, 4000, 0), buffRemove: 1 }, gain(PLAYER, 34997, 9000, 1000));
    expect(counted(buildReplay(log.read())).Ported).toEqual([[3000, 0], [9000, 0]]);
  });

  it("counts each debuff of a dark orb of Gorseval once", () => {
    const log = fight(15429, 0).event(gain(OTHER, 31498, 3000, 1000), gain(OTHER, 31498, 3000, 1000), gain(OTHER, 31498, 5000, 1000));
    expect(counted(buildReplay(log.read())).Darkness).toEqual([[3000, 1], [5000, 1]]);
  });

  it("counts the teleports of the Vale Guardian and of its green guardian", () => {
    const log = fight(15438, 0).event(hit(PLAYER, 31392, 3000), hit(PLAYER, 31392, 3200), hit(PLAYER, 31860, 9000));
    expect(counted(buildReplay(log.read())).Ported).toEqual([[3000, 0], [9000, 0]]);
  });

  it("marks the defiance bar of a Largos until she dies, and says whose it is", () => {
    const bar = (time: number, value: number) => ({ time: START + time, state: StateChange.DefianceState, source: BOSS, value });
    const log = fight(21105, 0).event(bar(5000, 0), { time: START + 8000, state: StateChange.ChangeDead, source: BOSS }, bar(9000, 0));
    expect(buildReplay(log.read()).highlights).toMatchObject([{ name: "Defiance bar (Nikare)", start: 5000, end: 8000 }]);
  });

  it("counts whom the Echo of Dhuum picks up, only when he is there", () => {
    const picks = [gain(PLAYER, 49125, 3000, 2000), gain(PLAYER, 49125, 3120, 2000), { ...gain(PLAYER, 49125, 4000, 0), buffRemove: 1 }, gain(PLAYER, 49125, 12_000, 2000)];
    const withEcho = fight(19450, 0).agent({ address: 3000, name: "Ender's Echo", species: 19628 }).move(START + 1000, 3000, 0, 0, 0).event(...picks).move(START + 20_000, 3000, 0, 0, 0);
    expect(counted(buildReplay(withEcho.read())).Echo).toEqual([[3000, 0], [12_000, 0]]);
    expect(counted(buildReplay(fight(19450, 0).event(...picks).read())).Echo).toBeUndefined();
  });

  it("counts a shackle of Dhuum once for both players, whatever its steps", () => {
    const chain = (skill: number, time: number) => ({ ...gain(OTHER, skill, time, 30_000), source: PLAYER });
    const log = fight(19450, 0).event(chain(47335, 2000), chain(48591, 4000), chain(48042, 5000), chain(47335, 20_000));
    expect(counted(buildReplay(log.read())).Shackles).toEqual([[2000, 0], [2000, 1], [20_000, 0], [20_000, 1]]);
  });

  it("tells apart the greens of Samarog that were done and those that were failed", () => {
    const greens = (time: number) => [gain(PLAYER, 37966, time, 6000), gain(OTHER, 38247, time, 6000)];
    /* the first pair stands together, while the circle hits the other one of the second pair */
    const log = fight(17188, 0).event(...greens(2000), ...greens(12_000), hit(OTHER, 38260, 18_000));
    const { "Big\ngreen": large, "Small\ngreen": small, "Failed\ngreen": failed } = counted(buildReplay(log.read()));
    expect([large, small, failed]).toEqual([[[8000, 0]], [[8000, 1]], [[18_000, 0], [18_000, 1]]]);
  });

  it("counts the red tether of Qadim the Peerless only when it comes from another player", () => {
    const tether = (source: number, time: number) => ({ ...gain(OTHER, 56118, time, 3000), source });
    const log = fight(22000, 0).event(tether(BOSS, 2000), tether(PLAYER, 9000), tether(PLAYER, 10_000));
    expect(counted(buildReplay(log.read())).Tether).toEqual([[9000, 1]]);
  });

  it("has nothing to count in a fight without such mechanics", () => {
    expect(buildReplay(fight(16199, 0).read()).mechanics).toBeUndefined();
  });

  it("counts the tears that are collected at Deimos", () => {
    const log = fight(17154, -4013).event(gain(PLAYER, 37733, 2000, 6000));
    expect(counted(buildReplay(log.read())).Tears).toEqual([[2000, 0]]);
  });

  it("counts the orbs of Keep Construct for those of their color", () => {
    const log = fight(16235, 0).event(gain(PLAYER, 35109, 2000, 60_000), hit(PLAYER, 34914, 3000), hit(PLAYER, 34914, 3000), hit(PLAYER, 34972, 4000), hit(OTHER, 34914, 5000));
    expect(counted(buildReplay(log.read()))).toEqual({ "White\norbs": [[3000, 0], [3000, 0]], "Red\norbs": [] });
  });

  it("counts the one who got to a black oil of Deimos first", () => {
    const log = fight(17154, -4013)
      .agent({ address: 3000, name: "Oil", species: 17332 })
      .move(START + 1000, 3000, 0, 0, -4013)
      .event({ time: START + 3000, source: 3000, target: OTHER, skill: 37716, value: 100, iff: 1 }, { time: START + 3400, source: 3000, target: PLAYER, skill: 37716, value: 100, iff: 1 });
    const replay = buildReplay(log.read());
    expect(counted(replay).Black).toEqual([[3000, 1]]);
    expect(replay.highlights!.map(({ name, start, end, players }) => [name, start, end, players?.map((id) => playersOf(replay).indexOf(id))])).toEqual([
      ["Black oil", 1000, 1000, undefined],
      ["Black oil triggered", 3000, 3000, [1]],
    ]);
  });

  it("marks the pillar of Adina for the player who carries its effect", () => {
    const guid = Uint8Array.from("591BDFC7F39F7949B1BE60267D3CF437".match(/../g)!, (part) => Number.parseInt(part, 16));
    const log = fight(22006, 0).event(
      { time: START, state: StateChange.IdToGuid, skill: 7, overstack: ContentType.Effect, bytes: [8, guid] },
      { time: START + 6000, state: StateChange.EffectAgentCreate, source: PLAYER, target: OTHER, skill: 7 },
    );
    expect(counted(buildReplay(log.read())).Pillar).toEqual([[6000, 1]]);
  });

  it("marks the casts of the bosses that change the fight", () => {
    const log = fight(19450, 0).cast(START + 4000, START + 9000, BOSS, 48176);
    expect(buildReplay(log.read()).highlights).toEqual([{ name: "Dip (Death Mark)", start: 4000, end: 9000, color: "#ffa03c" }]);
  });
});

describe("mechanicsTable", () => {
  const mechanics = [
    { name: "A", title: "", events: [{ time: 1000, player: 2, amount: 1 }, { time: 5000, player: 3, amount: 1 }, { time: 6000, player: 3, amount: 1 }] },
    { name: "B", title: "", events: [{ time: 2000, player: 4, amount: 250 }, { time: 3000, player: 99, amount: 1 }] },
  ];

  it("counts up to the time, and puts those first whom it got most often", () => {
    const early = mechanicsTable(mechanics, [1, 2, 3, 4], 4000);
    expect(early.rows.map(({ player, cells }) => [player, cells.map(({ value }) => value)])).toEqual([[2, [1, 0]], [4, [0, 250]], [1, [0, 0]], [3, [0, 0]]]);
    expect(early.totals).toEqual([1, 250]);
    const late = mechanicsTable(mechanics, [1, 2, 3, 4], 9000);
    expect(late.rows.map(({ player }) => player)).toEqual([3, 2, 4, 1]);
    expect(late.rows[0].cells[0].times).toEqual([5000, 6000]);
  });
});

describe("keptInside", () => {
  it("keeps the head of a dragged window in reach", () => {
    expect(keptInside([100, 200], 318, 1600, 900)).toEqual([100, 200]);
    expect(keptInside([-900, -50], 318, 1600, 900)).toEqual([-258, 0]);
    expect(keptInside([5000, 5000], 318, 1600, 900)).toEqual([1540, 840]);
  });
});
