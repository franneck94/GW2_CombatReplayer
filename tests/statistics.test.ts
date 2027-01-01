import { describe, expect, it } from "vitest";
import { guildId } from "../src/app/details-worker.ts";

const META = { startedAt: 0, gameBuild: 0, encounter: "Deimos", bossId: 17154 };
import { boxOf, durationsOf, encountersOf, guildsOf, patchesOf, playersOf, recordBoons, standingsOf, type BoonRecords, type StatisticsLog } from "../src/app/statistics.ts";

const player = (account: string, name: string, guild = "") => ({ account, name, guild, subgroup: 1, profession: "Guardian", spec: "Firebrand", boons: 0, isHealer: false });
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
    const boon = (boons: number, isHealer = false) => [{ ...player("a.1", "Ann"), boons, isHealer }];
    const fights = [log(true, 300, boon(40)), log(false, 100, boon(20)), log(true, 100, boon(80, true)), log(true, 100, boon(5, true))];
    const records: BoonRecords = new Map();
    const changed = fights.map(({ detail }, file) => recordBoons(records, detail, String(file)));
    expect(changed).toEqual([["a.1"], ["a.1"], ["a.1"], []]);
    /* read again, it does not count twice */
    expect(recordBoons(records, fights[0].detail, "0")).toEqual([]);
    /* only the last log is still there */
    const [found] = playersOf(fights.slice(-1), records);
    expect(found).toMatchObject({ logs: 1, boonDps: { logs: 2, uptime: 0.35 }, boonHeal: { logs: 1, uptime: 0.8 } });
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
