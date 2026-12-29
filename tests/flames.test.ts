import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { hasFlameRules, loadFlameRules, type FlameRules, type MessageBuilder, type RuleFlame, type RulePlayer } from "../src/flames/domain.ts";
import { describeFight, type FlameFight } from "../src/flames/fight.ts";
import { flame } from "../src/flames/report.ts";
import { buildFight } from "../src/replay/build/build.ts";
import { DefianceState } from "../src/replay/model.ts";
import { LogBuilder, type TestEvent } from "./log-builder.ts";

const PLAYER = 1000;
const OTHER = 1001;
const BOSS = 2000;
const START = 50_000;
const [KARDE_FLAME, SAPPER_BOMB, BREATH, SLUB] = [31761, 31473, 34516, 34362];

const attack = (time: number, source = PLAYER, value = 1000): TestEvent => ({ time: START + time, source, target: BOSS, value, iff: 1, skill: 9137 });
const hit = (target: number, skill: number, time: number, value = 500): TestEvent => ({ time: START + time, source: BOSS, target, skill, value, iff: 1 });
const state = (source: number, change: number, time: number, value = 0): TestEvent => ({ time: START + time, state: change, source, value });

/** Two players who kill a boss in 20 seconds */
function kill(species: number, ...events: TestEvent[]) {
  const log = new LogBuilder(20250101, species)
    .agent({ address: PLAYER, name: "Tester", profession: 1, elite: 0 })
    .agent({ address: OTHER, name: "Other", profession: 2, elite: 0 })
    .agent({ address: BOSS, name: "Boss", species })
    .event({ time: START, state: StateChange.SquadCombatStart, value: 1_798_000_000 }, { time: START, state: StateChange.PointOfView, source: PLAYER })
    .move(START, PLAYER, 0, 0)
    .move(START, OTHER, 0, 100)
    .move(START, BOSS, 100, 0)
    .event({ time: START, state: StateChange.MaxHealth, source: BOSS, target: 1_000_000 })
    .event(attack(10), attack(19_900), ...events, state(BOSS, StateChange.ChangeDead, 20_000), attack(30_000, PLAYER, 0));
  return buildFight(log.read());
}

const describeKill = (species: number, ...events: TestEvent[]) => describeFight(kill(species, ...events), "NM");
const mechanicsOf = ({ players }: FlameFight) => players.map(({ mechanics }) => Object.fromEntries(mechanics.map(({ name, count }) => [name, count])));

describe("what the flames know about a fight", () => {
  it("is over with the death of the boss", () => {
    const fight = describeKill(15375, state(PLAYER, StateChange.ChangeDown, 5000), state(PLAYER, StateChange.ChangeUp, 8000), state(OTHER, StateChange.ChangeDead, 25_000));
    expect(fight).toMatchObject({ isSuccess: true, length: 20_000, startedAt: 1_798_000_000 });
    expect(fight.players.map(({ performance }) => [performance.characterName, performance.dps, performance.downCount, performance.deadCount])).toEqual([["Tester", 100, 1, 0], ["Other", 0, 0, 0]]);
  });

  it("counts every hit that did damage, also at the same moment", () => {
    const fight = describeKill(15375, hit(PLAYER, KARDE_FLAME, 3000), hit(PLAYER, KARDE_FLAME, 3000), hit(OTHER, KARDE_FLAME, 4000, 0), hit(PLAYER, KARDE_FLAME, 25_000), hit(PLAYER, SAPPER_BOMB, 5000));
    expect(mechanicsOf(fight)).toEqual([{ "Karde Flame": 2 }, {}]);
  });

  it("counts buffs from before the fight", () => {
    const initial = { ...state(OTHER, StateChange.BuffInitial, 0), target: OTHER, skill: SLUB, buff: 1, value: 45_000, id: 1 };
    const later = { time: START + 9000, source: PLAYER, target: PLAYER, skill: SLUB, buff: 1, value: 45_000, id: 2 };
    expect(mechanicsOf(describeKill(16123, initial, later, hit(PLAYER, BREATH, 3000)))).toEqual([{ Slub: 1, Breath: 1 }, { Slub: 1 }]);
  });

  it("counts who was the first to get hurt by a black oil of Deimos", () => {
    const OIL = 37716;
    const fight = describeKill(17154, hit(OTHER, OIL, 3000, 0), hit(PLAYER, OIL, 4000), hit(OTHER, OIL, 5000));
    expect(mechanicsOf(fight)[0]["Oil T."]).toBe(1);
    expect(mechanicsOf(fight)[1]["Oil T."]).toBeUndefined();
  });

  it("finds the time of a defiance bar", () => {
    const { replay } = kill(15375, ...[DefianceState.None, DefianceState.Active, DefianceState.Recover].map((value, index) => state(BOSS, StateChange.DefianceState, index * 5000, value)));
    const { times, values } = replay.actors[replay.bosses[0]].defianceState;
    expect([...times].map((time, index) => [time, values[index]])).toEqual([[0, 3], [5000, 0], [10_000, 1]]);
  });
});

/* like the real ones, but known here */
const RULES: FlameRules = {
  generateHighlights<T>(players: RulePlayer[], _log: unknown, { player, players: all, text, bold }: MessageBuilder<T>): RuleFlame<T>[] {
    const [first, second] = players;
    const accounts = [first.performance.accountName];
    return [
      { type: "positive", message: text(player(second), " did well"), accounts: [second.performance.accountName] },
      { type: "negative", message: text(all(players), " got hit by ", bold("Wall")), flameMessage: text(player(first), " loves the ", bold("Wall")), accounts },
      { type: "clown", message: text(player(first), " forgot 2 things"), accounts },
      { type: "negative", message: text(player(first), " was late"), accounts, noScore: true },
      { type: "negative", message: text(player(first), " - Might uptime was low in group 1 (avg 3 stacks)"), accounts },
    ];
  },
  FLAME_POINTS: { positive: 1, info: 0, negative: -1, clown: -2 },
  detectPlayerRole: () => "healer",
};

describe("the flames of a fight", () => {
  const fight = describeKill(15375);
  const [first, second] = fight.players.map(({ id }) => id);

  it("begin with the worst and keep the players apart from the text", () => {
    const { mistakes, neutral, praise } = flame(RULES, fight, false);
    expect(mistakes.map(({ parts, counts }) => [parts, counts])).toEqual([
      [[{ player: first }, " forgot 2 things"], true],
      [[{ player: first }, " loves the ", { bold: "Wall" }], true],
      [[{ player: first }, " was late"], false],
    ]);
    expect(neutral).toEqual([]);
    expect(praise.map(({ parts }) => parts)).toEqual([[{ player: second }, " did well"]]);
  });

  it("add up to a score, with one more for the most damage", () => {
    const scoresOf = (withBoons: boolean) => flame(RULES, fight, withBoons).scores.map(({ player, score, flames }) => [player.id, score, flames]);
    expect(scoresOf(false)).toEqual([[first, -2, 2], [second, 1, 0]]);
    expect(scoresOf(true)).toEqual([[first, -3, 3], [second, 1, 0]]);
  });

  /* the rules are in a private repository, so not everybody has them */
  it.runIf(hasFlameRules)("work with the rules of gw2analytics", async () => {
    const { mistakes, scores } = flame(await loadFlameRules(), fight, false);
    expect(mistakes.length).toBeGreaterThan(0);
    expect(scores).toHaveLength(2);
  });
});
