import { describe, expect, it } from "vitest";
import { buildReportReplay } from "../src/report/build.ts";
import { isReport, readReport, type Report, type ReportPlayer } from "../src/report/format.ts";
import { DefianceState, LifeState, Slot } from "../src/replay/model.ts";
import { buffAt, valueAt } from "../src/replay/tracks.ts";

const SAMAROG = 17188;
const FLOOR = -5099;
const NEVER = 9_223_372_036_854_775_000;

const cast = (id: number, ...times: number[]) => ({ id, skills: times.map((castTime) => ({ castTime, duration: 500, timeGained: 0 })) });

/** A warrior with an axe and a mace, and a hammer, for ten seconds against Samarog */
function report(player: Partial<ReportPlayer> = {}, other: Partial<Report> = {}): Report {
  return {
    triggerID: SAMAROG,
    fightName: "Samarog",
    arcVersion: "EVTC20261115",
    success: true,
    durationMS: 10_000,
    timeStartStd: "2026-12-26 22:24:45 +01:00",
    recordedBy: "Tester",
    combatReplayMetaData: { inchToPixel: 0.183, pollingRate: 300, sizes: [750, 719] },
    players: [
      {
        name: "Tester", account: "Tester.1234", group: 2, profession: "Berserker", weapons: ["Axe", "Mace", "Hammer", "2Hand"],
        combatReplayData: { start: 0, end: 10_000, positions: [[0, 0], [75, 0], [750, 719]], orientations: [0, 90, -90] },
        damage1S: [[0, 100, 200]], targetDamage1S: [[[0, 100, 200]]],
        ...player,
      },
    ],
    targets: [{ id: SAMAROG, name: "Samarog", totalHealth: 29_493_000, hitboxWidth: 420, healthPercents: [[0, 100], [5000, 50]], breakbarPercents: [[0, 100], [3000, 40]], combatReplayData: { start: 700, end: 10_000, positions: [[375, 360]] } }],
    phases: [
      { name: "Full Fight", start: 0, end: 10_000, subPhases: [1, 2, 3] },
      { name: "Phase 1", start: 0, end: 4000 },
      { name: "Breakbar 1", start: 2000, end: 4000, breakbarPhase: true, targets: [0] },
      { name: "Split 1", start: 4000, end: 10_000 },
    ],
    skillMap: { s14369: { name: "Chop" }, s9292: { name: "Sigil of Air", isGearProc: true } },
    ...other,
  };
}

const bytes = (text: string) => new TextEncoder().encode(text).buffer as ArrayBuffer;
const playerOf = (player: Partial<ReportPlayer>) => buildReportReplay(report(player)).actors[0];

describe("reports of Elite Insights", () => {
  it("are told apart from logs", () => {
    expect(isReport(bytes(' \n{"players":[]}'))).toBe(true);
    expect(isReport(bytes('\ufeff{"players":[]}'))).toBe(true);
    expect(isReport(bytes("EVTC20261115"))).toBe(false);
    expect(isReport(new ArrayBuffer(0))).toBe(false);
  });

  it("have to be complete", () => {
    expect(() => readReport(bytes('{"players":['))).toThrow("incomplete");
    expect(() => readReport(bytes('{"error":"404. Log not found."}'))).toThrow("404. Log not found.");
    expect(() => readReport(bytes("{}"))).toThrow("not a report");
    expect(() => readReport(bytes(JSON.stringify(report({ combatReplayData: undefined }))))).toThrow("no positions");
    expect(readReport(bytes(JSON.stringify(report()))).players).toHaveLength(1);
  });

  it("become a replay with the boss, the phases and the time", () => {
    const replay = buildReportReplay(report());
    expect(replay).toMatchObject({ name: "Samarog", encounter: "Samarog", end: 10_000, isSuccess: true, arcBuild: 20261115, startedAt: Date.UTC(2026, 11, 26, 21, 24, 45) / 1000 });
    expect(replay.actors[replay.bosses[0]]).toMatchObject({ name: "Samarog", role: "boss", side: "enemy" });
    expect(replay.phases).toEqual([{ name: "Phase 1", start: 0, end: 4000 }, { name: "Split 1", start: 4000, end: 10_000 }]);
    expect(replay.actors[0]).toMatchObject({ profession: "Warrior", spec: "Berserker", isRecorder: true, subgroup: 2 });
  });

  it("have positions on the map of the arena", () => {
    const { actors: [player, boss] } = buildReportReplay(report());
    expect([...player.path.times]).toEqual([0, 300, 600]);
    [-6526, 5146, FLOOR].forEach((value, axis) => expect(player.path.points[axis]).toBeCloseTo(value, 0));
    [-2423, 1218, FLOOR].forEach((value, axis) => expect(player.path.points[6 + axis]).toBeCloseTo(value, 0));
    expect([...player.path.jumps]).toEqual([0, 1, 1]);
    expect(player.facing.values[1]).toBeCloseTo(-Math.PI / 2);
    /* the first of the common times after it appeared */
    expect([...boss.path.times]).toEqual([900]);
  });

  it("know who was down or dead", () => {
    const { life } = playerOf({ combatReplayData: { ...report().players[0].combatReplayData!, down: [[2000, 3000], [5000, 6000]], dead: [[6000, 12_000], [12_000, NEVER]] } });
    expect([1000, 2500, 4000, 5500, 9000].map((time) => valueAt(life, time, LifeState.Alive))).toEqual([LifeState.Alive, LifeState.Down, LifeState.Alive, LifeState.Down, LifeState.Dead]);
  });

  it("reads food and utility items, which are listed on their own", () => {
    const [writ] = playerOf({ consumables: [{ id: 33297, time: 0, duration: 3_000_000, stack: 1 }] }).buffs;
    expect(buffAt(writ, 5000)).toEqual({ stacks: 1, remaining: 2_995_000, duration: 3_000_000 });
  });

  it("show how long buffs lasted", () => {
    const [might] = playerOf({ buffUptimes: [{ id: 740, states: [[0, 0], [1000, 3], [2000, 5], [4000, 0], [8000, 1]] }] }).buffs;
    expect(buffAt(might, 500)).toBeUndefined();
    expect(buffAt(might, 1500)).toMatchObject({ stacks: 3, remaining: 2500 });
    expect(buffAt(might, 4500)).toBeUndefined();
    expect(buffAt(might, 9000)).toMatchObject({ stacks: 1, remaining: 1000 });
  });

  it("show the defiance bar only while it can be broken", () => {
    const { actors: [, boss] } = buildReportReplay(report());
    expect([1000, 3000, 5000].map((time) => valueAt(boss.defianceState, time, -1))).toEqual([DefianceState.None, DefianceState.Active, DefianceState.None]);
  });

  it("leave out what nobody casts", () => {
    const { casts } = playerOf({ rotation: [cast(14369, 1000), cast(9292, 1200), cast(-65, 1300)] });
    expect(casts.map(({ skill }) => skill)).toEqual([14369]);
    expect(casts[0]).toMatchObject({ start: 1000, end: 1500, isCancelled: false, slot: Slot.Weapon });
  });

  it("find the weapons after a swap by the skills", () => {
    /* two swaps without a skill in between, and a hammer after them */
    const { weaponSet, skillBar } = playerOf({ rotation: [cast(-2, 2000, 4000, 6000), cast(14369, 1000), cast(14358, 7000)] });
    expect([1000, 3000, 5000, 7000].map((time) => valueAt(weaponSet, time, 0))).toEqual([4, 5, 4, 5]);
    expect(skillBar!.modes.map(({ mainHand }) => mainHand)).toEqual(["Axe", "Hammer"]);
  });

  it("have the damage for each second, but no hits", () => {
    const replay = buildReportReplay(report({ damage1S: [[0, 100, 100, 350]], targetDamage1S: [[[0, 80, 80, 280]]] }));
    expect(replay.hits.times).toHaveLength(0);
    const [{ times, all, boss }] = replay.damage;
    expect([times.at(-1), all.at(-1), boss.at(-1)]).toEqual([3000, 350, 280]);
    expect(all[times.lastIndexOf(1000)]).toBe(100);
  });

  it("have the CC for each second, apart from the damage", () => {
    const replay = buildReportReplay(report({ breakbarDamage1S: [[0, 40.5, 40.5, 110.5]], targetBreakbarDamage1S: [[[0, 40.5, 40.5, 60.5]]] }));
    const [{ all, boss }] = replay.cc;
    expect([all.at(-1), boss.at(-1)]).toEqual([110.5, 60.5]);
    expect(replay.damage[0].all.at(-1)).toBe(200);
  });

  it("work for arenas that are not known", () => {
    const { actors: [player] } = buildReportReplay(report({}, { triggerID: 1 }));
    expect([...player.path.points].every(Number.isFinite)).toBe(true);
  });
});
