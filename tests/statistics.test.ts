import { describe, expect, it } from "vitest";
import { guildId, playerBoonUptime } from "../src/app/details-worker.ts";
import { LifeState } from "../src/replay/model.ts";

const META = { startedAt: 0, gameBuild: 0, encounter: "Deimos", bossId: 17154 };
import { boonStatisticsSnapshot, boxOf, durationsOf, encountersOf, guildsOf, patchesOf, playersOf, recordBoons, standingsOf, type BoonRecords, type StatisticsLog } from "../src/app/statistics.ts";

const player = (account: string, name: string, guild = "", boonShare = 0) => ({ account, name, guild, subgroup: 1, profession: "Guardian", spec: "Firebrand", boons: 0, boonShare, boon: boonShare ? 1187 : undefined, isHealer: false });
const log = (isKill: boolean, length: number, players: ReturnType<typeof player>[]): StatisticsLog => ({ bossName: "Deimos", detail: { ...META, mode: "NM", isKill, length, players } });

describe("statistics", () => {
  const logs = [log(true, 100, [player("a.1", "Ann", "g"), player("b.2", "Bo", "g")]), log(false, 40, [player("a.1", "Amy"), player("", "Player 1")])];

  it("count each account once per log, without buyers", () => {
    expect(playersOf(logs, new Map()).map(({ account, logs, characters }) => [account, logs, characters.size])).toEqual([
      ["a.1", 2, 2],
      ["b.2", 1, 1],
    ]);
    expect(guildsOf(logs).map(({ id, logs, players }) => [id, logs, players.size])).toEqual([
      ["g", 1, 2],
      ["", 1, 1],
    ]);
  });

  it("average the boon uptime by role, weighted by the length", () => {
    const boon = (boons: number, isHealer = false, buff = 1187) => [{ ...player("a.1", "Ann", "", boons), boons, boon: buff, isHealer }];
    const fights = [log(true, 300, boon(40)), log(false, 100, boon(20)), log(true, 100, boon(80, true)), log(true, 100, boon(5, true))];
    const records: BoonRecords = new Map();
    const changed = fights.map(({ detail }, file) => recordBoons(records, detail, String(file)));
    expect(changed).toEqual([["a.1"], ["a.1"], ["a.1"], []]);
    /* read again, it does not count twice */
    expect(recordBoons(records, fights[0].detail, "0")).toEqual([]);
    /* only the last log is still there */
    const [found] = playersOf(fights.slice(-1), records);
    expect(found).toMatchObject({
      logs: 1,
      boonDps: [{ boon: 1187, logs: 2, uptime: 0.35 }, { boon: 30328, logs: 0, uptime: undefined }],
      boonHeal: [{ boon: 1187, logs: 1, uptime: 0.8 }, { boon: 30328, logs: 0, uptime: undefined }],
    });
  });

  it("keeps Quickness and Alacrity uptimes separate", () => {
    const records: BoonRecords = new Map();
    const fights = [
      log(true, 100, [{ ...player("a.1", "Ann", "", 40), boons: 40, boon: 1187 }]),
      log(true, 100, [{ ...player("a.1", "Ann", "", 60), boons: 60, boon: 30328 }]),
    ];
    fights.forEach(({ detail }, index) => recordBoons(records, detail, String(index)));
    const [found] = playersOf(fights, records);
    expect(found.boonDps).toEqual([
      { boon: 1187, logs: 1, uptime: 0.4 },
      { boon: 30328, logs: 1, uptime: 0.6 },
    ]);
  });

  it("exports all retained account boon statistics with null uptimes when there are no samples", () => {
    const records: BoonRecords = new Map();
    recordBoons(records, log(true, 300, [{ ...player("b.2", "Bo", "", 40), boons: 40 }]).detail, "b");
    recordBoons(records, log(true, 100, [{ ...player("a.1", "Ann", "", 80), boons: 80, boon: 30328, isHealer: true }]).detail, "a");

    expect(boonStatisticsSnapshot(records, new Date("2027-01-02T12:00:00.000Z"))).toEqual({
      schemaVersion: 1,
      exportedAt: "2027-01-02T12:00:00.000Z",
      players: [
        {
          account: "a.1",
          quicknessDps: { logs: 0, uptime: null },
          quicknessHeal: { logs: 0, uptime: null },
          alacrityDps: { logs: 0, uptime: null },
          alacrityHeal: { logs: 1, uptime: 0.8 },
        },
        {
          account: "b.2",
          quicknessDps: { logs: 1, uptime: 0.4 },
          quicknessHeal: { logs: 0, uptime: null },
          alacrityDps: { logs: 0, uptime: null },
          alacrityHeal: { logs: 0, uptime: null },
        },
      ],
    });
  });

  it("uses the uptime of the player's group for the boon they provide", () => {
    const track = (buff: number, uptime: number) => ({
      buff,
      times: Int32Array.of(0, uptime),
      stacks: Uint16Array.of(1, 0),
      ends: Int32Array.of(uptime, uptime),
    });
    const players = [
      { id: 1, subgroup: 1, life: { times: Int32Array.of(0), values: Float32Array.of(0) }, buffs: [track(1187, 0), track(30328, 40000)] },
      { id: 2, subgroup: 1, life: { times: Int32Array.of(0), values: Float32Array.of(0) }, buffs: [track(1187, 80000), track(30328, 100000)] },
      { id: 3, subgroup: 2, life: { times: Int32Array.of(0), values: Float32Array.of(0) }, buffs: [track(1187, 100000), track(30328, 100000)] },
    ];
    const boon = (buff: number, share: number) => ({
      player: 1, buff, group: 1, others: 1,
      times: Int32Array.of(0), totals: Float64Array.of(share * 100000), rates: Uint16Array.of(0),
    });
    expect(playerBoonUptime({ id: 1, subgroup: 1 }, players, [boon(1187, 0.4), boon(30328, 0.8)], 100000)).toEqual({ boons: 70, boonShare: 80, boon: 30328 });
  });

  it("uses active time only when a group member dies", () => {
    const buff = (uptime: number) => ({
      buff: 1187,
      times: Int32Array.of(0, uptime),
      stacks: Uint16Array.of(1, 0),
      ends: Int32Array.of(uptime, uptime),
    });
    const alive = { times: Int32Array.of(0), values: Float32Array.of(LifeState.Alive) };
    const players = [
      { id: 1, subgroup: 1, life: { times: Int32Array.of(0, 5000), values: Float32Array.of(LifeState.Alive, LifeState.Dead) }, buffs: [buff(10000)] },
      { id: 2, subgroup: 1, life: alive, buffs: [buff(5000)] },
      { id: 3, subgroup: 1, life: { times: Int32Array.of(0), values: Float32Array.of(LifeState.Dead) }, buffs: [buff(10000)] },
      { id: 4, subgroup: 1, life: alive, buffs: [] },
    ];
    const boon = { player: 1, buff: 1187, group: 1, others: 1, times: Int32Array.of(0), totals: Float64Array.of(4000), rates: Uint16Array.of(0) };
    expect(playerBoonUptime({ id: 1, subgroup: 1 }, players, [boon], 10000)).toEqual({ boons: 40, boonShare: 40, boon: 1187 });
  });

  it("removes a player's boon record when they did not provide enough", () => {
    const records: BoonRecords = new Map();
    const detail = log(true, 100, [{ ...player("a.1", "Ann", "", 20), boons: 60 }]).detail;
    expect(recordBoons(records, detail, "file")).toEqual(["a.1"]);
    detail.players[0].boonShare = 5;
    expect(recordBoons(records, detail, "file")).toEqual(["a.1"]);
    expect(playersOf([log(true, 100, [player("a.1", "Ann")])], records)[0].boonDps.map(({ logs }) => logs)).toEqual([0, 0]);
  });

  it("add up successes and failures", () => {
    expect(encountersOf(logs)).toEqual([{ name: "Deimos", successes: 1, successTime: 100, failures: 1, failureTime: 40 }]);
  });

  it("give records and grades among your own kills", () => {
    const kill = (length: number, dps: number, mechanics: number, isKill = true): StatisticsLog => ({
      bossName: "Deimos",
      detail: { ...META, mode: "CM", isKill, length, players: [], own: { account: "a.1", spec: "Firebrand", profession: "Guardian", dps, boons: 0, mechanics } },
    });
    const kills = [kill(50, 10, 0), kill(40, 20, 0), kill(60, 30, 2), kill(70, 40, 3), kill(80, 50, 4), kill(10, 90, 0, false)];
    const standings = standingsOf(kills, "2026-01-01");
    expect(standings.get(kills[1])).toMatchObject({ isFastest: true, isMostDps: false });
    expect(standings.get(kills[4])).toMatchObject({ isMostDpsOfAll: true });
    expect(standings.get(kills[4])).toMatchObject({ isFastest: false, isMostDps: true });
    expect(standings.get(kills[0])!.grades).toEqual([
      { name: "DPS", share: 1, kills: 5 },
      { name: "Mechanics", share: 0.2, kills: 5 },
    ]);
    expect(standings.has(kills[5])).toBe(false);
    expect(standingsOf(kills.slice(0, 1), "2026-01-01").get(kills[0])).toEqual({ isFastest: false, isMostDps: false, isMostDpsOfAll: false, grades: [] });
  });

  it("rank the damage of supports apart from that of the others", () => {
    const kill = (dps: number, boons: number): StatisticsLog => ({ bossName: "Deimos", detail: { ...META, mode: "CM", isKill: true, length: 60, players: [], own: { account: "a.1", spec: "Firebrand", profession: "Guardian", dps, boons, boon: 1187 } } });
    const kills = [kill(40, 0), kill(30, 0), kill(20, 50), kill(10, 50)];
    const standings = standingsOf(kills, "2026-01-01");
    expect(standings.get(kills[2])).toMatchObject({ isMostDps: true, support: 1187 });
    expect(standings.get(kills[0])).toMatchObject({ isMostDps: true });
    expect(standings.get(kills[0])!.support).toBeUndefined();
  });

  it("give records of the current patch apart from those of all logs", () => {
    const kill = (length: number, date: Date): StatisticsLog => ({ bossName: "Deimos", date, detail: { ...META, mode: "CM", isKill: true, length, players: [] } });
    const kills = [kill(40, new Date(2025, 0, 1)), kill(50, new Date(2026, 0, 1)), kill(60, new Date(2026, 0, 2))];
    const standings = standingsOf(kills, "2026-01-01");
    expect(standings.get(kills[0])).toMatchObject({ isFastest: true });
    expect(standings.get(kills[0])!.isPatchFastest).toBeUndefined();
    expect(standings.get(kills[1])).toMatchObject({ isFastest: false, isPatchFastest: true });
  });

  it("give the durations of kills", () => {
    expect(durationsOf([log(true, 30, []), log(true, 10, []), log(false, 5, [])])).toEqual({ kills: 2, failures: 1, best: 10, median: 20, average: 20 });
    expect(durationsOf([]).best).toBeUndefined();
  });

  it("count the logs by patch, with those without logs in between", () => {
    const patches = [["2025-01-01", "A"], ["2025-02-11", "B"], ["2025-03-11", "C"], ["2025-04-15", "D"], ["2025-06-03", "E"]];
    const at = (month: number, day: number, isKill: boolean) => ({ ...log(isKill, 1, []), date: new Date(2025, month - 1, day) });
    expect(patchesOf([at(2, 11, true), at(4, 20, false)], patches)).toEqual([{ name: "B", kills: 1, failures: 0 }, { name: "C", kills: 0, failures: 0 }, { name: "D", kills: 0, failures: 1 }]);
    expect(patchesOf([], patches)).toEqual([]);
  });

  it("give the quarters of a box plot", () => {
    expect(boxOf([5, 1, 4, 2, 3])).toEqual({ min: 1, q1: 2, median: 3, q3: 4, max: 5 });
    expect(boxOf([])).toBeUndefined();
  });

  it("write the id of a guild like the API", () => {
    expect(guildId("00112233445566778899AABBCCDDEEFF")).toBe("33221100-5544-7766-8899-AABBCCDDEEFF");
    expect(guildId("0".repeat(32))).toBe("");
  });
});
