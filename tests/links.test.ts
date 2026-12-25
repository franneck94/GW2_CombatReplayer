import { describe, expect, it } from "vitest";
import { findByLink, timeOfLink } from "../src/app/logs.ts";

const logs = ["Deimos (17154)/20261225-002826.zevtc", "Cairn (17194)/20261224-235900.zevtc"].map((path) => ({ path, size: 0, modified: 0 }));

describe("links to uploaded logs", () => {
  it("lead to the log on this computer", () => {
    expect(findByLink(logs, "https://gw2wingman.nevermindcreations.de/log/abcd-Name1234_20261225-002826_dei_kill")).toBe(logs[0]);
    expect(findByLink(logs, "https://dps.report/AbCd-20261224-235900_cairn")).toBe(logs[1]);
  });

  it("are recognized, even if there is no such log", () => {
    const link = "https://dps.report/AbCd-20250101-120000_cairn";
    expect(timeOfLink(link)).toBe("20250101-120000");
    expect(findByLink(logs, link)).toBeUndefined();
    expect(timeOfLink("deimos")).toBeUndefined();
  });
});
