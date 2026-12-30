import { describe, expect, it } from "vitest";
import { guildId } from "../src/app/details-worker.ts";
import { encountersOf, guildsOf, playersOf, type StatisticsLog } from "../src/app/statistics.ts";

const player = (account: string, name: string, guild = "") => ({ account, name, guild, subgroup: 1, profession: "Guardian", spec: "Firebrand" });
const log = (isKill: boolean, length: number, players: ReturnType<typeof player>[]): StatisticsLog => ({ bossName: "Deimos", detail: { mode: "NM", isKill, length, players } });

describe("statistics", () => {
  const logs = [log(true, 100, [player("a.1", "Ann", "g"), player("b.2", "Bo", "g")]), log(false, 40, [player("a.1", "Amy"), player("", "Player 1")])];

  it("count each account once per log, without buyers", () => {
    expect(playersOf(logs).map(({ account, logs, characters }) => [account, logs, characters.size])).toEqual([
      ["a.1", 2, 2],
      ["b.2", 1, 1],
    ]);
    expect(guildsOf(logs).map(({ id, logs, players }) => [id, logs, players.size])).toEqual([
      ["g", 1, 2],
      ["", 1, 1],
    ]);
  });

  it("add up successes and failures", () => {
    expect(encountersOf(logs)).toEqual([{ name: "Deimos", successes: 1, successTime: 100, failures: 1, failureTime: 40 }]);
  });

  it("write the id of a guild like the API", () => {
    expect(guildId("00112233445566778899AABBCCDDEEFF")).toBe("33221100-5544-7766-8899-AABBCCDDEEFF");
    expect(guildId("0".repeat(32))).toBe("");
  });
});
