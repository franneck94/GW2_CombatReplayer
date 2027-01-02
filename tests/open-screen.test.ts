import { describe, expect, it } from "vitest";
import { describeLog, rescanText } from "../src/app/open-screen.ts";

describe("logs in the boss list", () => {
  it("uses the encounter category for Old Lion's Court", () => {
    const log = describeLog({ path: "Old Lion's Court (25413)/20261225-002826.zevtc", size: 1, modified: 0 });
    expect(log.category).toBe("Old Lion's Court");
  });
});

describe("rescan progress", () => {
  it("waits for two completed logs before estimating the time left", () => {
    expect(rescanText({ total: 10, completed: 1, startedAt: 1000 }, 11000)).toContain("Estimating time remaining");
    expect(rescanText({ total: 10, completed: 2, startedAt: 1000 }, 11000)).toContain("About 40 sec remaining");
  });

  it("shows a completed message when every log has been checked", () => {
    expect(rescanText({ total: 10, completed: 10, startedAt: 1000 }, 11000)).toBe("Rescan complete. All 10 logs checked.");
    expect(rescanText({ total: 0, completed: 0, startedAt: 1000 }, 11000)).toBe("Rescan complete. There were no logs to read.");
  });
});
