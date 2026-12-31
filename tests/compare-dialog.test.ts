import { describe, expect, it } from "vitest";
import { comparableOf } from "../src/app/compare-dialog.ts";
import type { StatisticsLog } from "../src/app/statistics.ts";

const log = (path: string, mode: string, day: number) => ({ bossName: "Cairn", path, date: new Date(2026, 0, day), detail: { mode } }) as StatisticsLog;

describe("comparableOf", () => {
  it("offers only modes with two logs, newest first", () => {
    const found = comparableOf([log("a", "NM", 1), log("b", "CM", 2), log("c", "NM", 3)]);
    expect([...found.keys()]).toEqual(["NM"]);
    expect(found.get("NM")!.map((entry) => entry.path)).toEqual(["c", "a"]);
  });
});
