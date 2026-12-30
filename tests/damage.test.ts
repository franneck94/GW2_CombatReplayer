import { describe, expect, it } from "vitest";
import { StateChange } from "../src/evtc/statechange.ts";
import { buildReplay } from "../src/replay/build/build.ts";
import { damageAt, damageTable } from "../src/replay/damage.ts";
import { damageGraph, hitStats, skillDamage } from "../src/replay/damage-details.ts";
import { CONJURED_SWORD, HitKind } from "../src/replay/model.ts";
import { LogBuilder, type TestEvent } from "./log-builder.ts";

const FIRST = 1000;
const SECOND = 1001;
const MECH = 1002;
const BOSS = 2000;
const ADD = 2001;
const START = 50_000;

/** Two players against a boss with an add. The second one has a mech. */
function fight(species = 17194): LogBuilder {
  return new LogBuilder(20261115, species)
    .agent({ address: FIRST, name: "First", profession: 1 })
    .agent({ address: SECOND, name: "Second", profession: 3 })
    .agent({ address: MECH, name: "Jade Mech", species: 23549 })
    .agent({ address: BOSS, name: "Boss", species })
    .agent({ address: ADD, name: "Add", species: 5000 })
    .event({ time: START, state: StateChange.SquadCombatStart })
    .event({ time: START, state: StateChange.HealthPercent, source: SECOND, target: 10_000, sourceInstance: 7 })
    .move(START, FIRST, 0, 0)
    .move(START, SECOND, 0, 0)
    .move(START + 8000, SECOND, 0, 0)
    .move(START, MECH, 0, 0)
    .move(START, BOSS, 100, 0)
    .move(START, ADD, 200, 0);
}

const hit = (time: number, source: number, target: number, value: number, extra: Partial<TestEvent> = {}): TestEvent => ({ time: START + time, source, target, value, iff: 1, skill: 9, ...extra });
const tick = (time: number, source: number, target: number, damage: number, extra: Partial<TestEvent> = {}): TestEvent => ({ time: START + time, source, target, buff: 1, buffDamage: damage, result: 14, iff: 1, skill: 736, ...extra });

function sumsOf(log: LogBuilder) {
  const replay = buildReplay(log.read());
  const idOf = (name: string) => replay.actors.find((actor) => actor.name === name)!.id;
  const sumOf = (player: number) => replay.damage.find((sum) => sum.player === player)!;
  return { replay, idOf, sumOf };
}

describe("damage meter", () => {
  it("adds up strikes, conditions and minions, apart for the boss and for everything", () => {
    const { replay, idOf, sumOf } = sumsOf(
      fight().event(
        hit(1000, FIRST, BOSS, 100),
        tick(2000, FIRST, ADD, 30),
        hit(3000, MECH, BOSS, 500, { sourceMaster: 7 }),
        hit(4000, FIRST, BOSS, 900),
      ),
    );
    const first = sumOf(idOf("First"));
    expect([damageAt(first, 999, "all"), damageAt(first, 2000, "all"), damageAt(first, 9000, "all")]).toEqual([0, 130, 1030]);
    expect(damageAt(first, 9000, "boss")).toBe(1000);

    const table = damageTable(replay.damage, 3000, "all");
    expect(table.rows.map((row) => [row.player, row.damage])).toEqual([[idOf("Second"), 500], [idOf("First"), 130]]);
    expect(table.damage).toBe(630);
    expect(table.dps).toBe(210);
    expect(table.rows[0].share).toBeCloseTo(500 / 630);
  });

  it("leaves out what is no damage", () => {
    const { idOf, sumOf } = sumsOf(
      fight().event(
        /* before the squad was in combat, against a friend, against the defiance bar, a killing blow and the sign of a cast */
        hit(-500, FIRST, BOSS, 1),
        hit(10, FIRST, SECOND, 2, { iff: 0 }),
        hit(20, FIRST, BOSS, 4, { result: 10 }),
        hit(30, FIRST, BOSS, 8, { result: 8 }),
        hit(40, FIRST, BOSS, 16, { result: 11 }),
        /* and what arcdps does not know the side of counts */
        hit(50, FIRST, ADD, 32, { iff: 2 }),
      ),
    );
    expect(damageAt(sumOf(idOf("First")), 1000, "all")).toBe(32);
  });

  it("does not count what the barrier of Cardinal Sabir takes, but that of others", () => {
    const events = [hit(100, FIRST, BOSS, 1000, { overstack: 400, bytes: [58, new Uint8Array([1])] }), tick(200, FIRST, BOSS, 50, { overstack: 50, bytes: [58, new Uint8Array([1])] })];
    for (const [species, expected] of [[21964, 600], [17194, 1050]]) {
      const { idOf, sumOf } = sumsOf(fight(species).event(...events));
      expect(damageAt(sumOf(idOf("First")), 1000, "all")).toBe(expected);
    }
  });

  it("counts the thrown swords of the Conjured Amalgamate apart from the players", () => {
    const { replay, idOf, sumOf } = sumsOf(fight().event(hit(100, FIRST, BOSS, 10), hit(200, FIRST, BOSS, 7000, { skill: 52370 })));
    expect(damageAt(sumOf(idOf("First")), 1000, "all")).toBe(10);
    expect(damageAt(sumOf(CONJURED_SWORD), 1000, "boss")).toBe(7000);
    expect(damageTable(replay.damage, 1000, "all").damage).toBe(7010);
  });

  it("adds up CC apart from the damage, with that of minions", () => {
    const { replay, idOf } = sumsOf(
      fight().event(
        /* arcdps has it in tenths, and it is negative when the bar recovers */
        hit(100, FIRST, BOSS, 1500, { result: 10 }),
        hit(200, FIRST, ADD, 719, { result: 10 }),
        hit(300, MECH, BOSS, 1000, { result: 10, sourceMaster: 7 }),
        hit(400, FIRST, BOSS, -48, { result: 10 }),
        hit(500, FIRST, SECOND, 300, { result: 10, iff: 0 }),
      ),
    );
    const boss = damageTable(replay.cc, 1000, "boss");
    expect(boss.rows.map((row) => [row.player, row.damage])).toEqual([[idOf("First"), 150], [idOf("Second"), 100]]);
    expect(damageTable(replay.cc, 1000, "all").damage).toBeCloseTo(321.9);
    expect(damageTable(replay.damage, 1000, "all").damage).toBe(0);
  });

  it("finds a minion that is far away by its number in the game", () => {
    const log = fight()
      .event({ time: START, state: StateChange.HealthPercent, source: MECH, target: 10_000, sourceInstance: 40, sourceMaster: 7 })
      .event({ time: START + 900, state: StateChange.HealthPercent, source: MECH, target: 9000, sourceInstance: 40, sourceMaster: 7 })
      .event(hit(800, 0, BOSS, 100, { sourceInstance: 40, iff: 2 }), hit(5000, 0, BOSS, 100, { sourceInstance: 40, iff: 2 }));
    const { idOf, sumOf } = sumsOf(log);
    /* the second one is long after the mech was there */
    expect(damageAt(sumOf(idOf("Second")), 9000, "all")).toBe(100);
  });
});

describe("damage of one player", () => {
  /* the bytes from 53 on: ninety, fifty and moving, and flanking after the type of the event */
  const marks = (...values: number[]): Pick<TestEvent, "bytes"> => ({ bytes: [53, new Uint8Array(values)] });
  const { replay, idOf, sumOf } = sumsOf(
    fight()
      .cast(START + 500, START + 2500, FIRST, 9)
      .event(
        hit(1000, FIRST, BOSS, 100, { result: 1, ...marks(1, 1, 1, 0, 1) }),
        /* only the target was moving */
        hit(1500, FIRST, ADD, 300, { result: 2, ...marks(0, 0, 2, 0, 0) }),
        tick(3000, FIRST, BOSS, 600),
        hit(3500, FIRST, BOSS, 0, { result: 3 }),
        hit(3600, BOSS, FIRST, 800),
        hit(9000, FIRST, BOSS, 5000),
        hit(10_000, FIRST, BOSS, 0, { result: 4 }),
      ),
  );
  const sum = sumOf(idOf("First"));

  it("is split by skills up to the moment", () => {
    expect(skillDamage(replay, sum, 4000, "all")).toEqual([
      { skill: 736, damage: 600, boss: 600, perCastSecond: 600, share: 0.6 },
      { skill: 9, damage: 400, boss: 100, perCastSecond: 200, share: 0.4 },
    ]);
    expect(skillDamage(replay, sum, 4000, "boss").map(({ skill, damage }) => [skill, damage])).toEqual([[736, 600], [9, 100]]);
    expect(skillDamage(replay, sum, 0, "all")).toEqual([]);
  });

  it("adds up to all of it in the graph", () => {
    expect(replay.end).toBe(10_000);
    expect(damageGraph(sum, replay.end, "all")).toEqual([100, 300, 600, 0, 0, 0, 0, 0, 5000, 0]);
    expect(damageGraph(sum, replay.end, "boss").reduce((all, value) => all + value, 0)).toBe(5700);
  });

  it("counts what arcdps notes about the hits", () => {
    const { traits, ...stats } = hitStats(replay, sum, 4000);
    expect(stats).toEqual({ damageIn: 800, uptime: 0.5, cancelled: 0, cancelTime: 0, failed: new Map([[HitKind.Block, 1]]) });
    expect(traits).toEqual({ Critical: 0.5, Glancing: 0.5, Ninety: 0.5, Fifty: 0.5, Moving: 0.5, Flanking: 0.5 });
  });
});
