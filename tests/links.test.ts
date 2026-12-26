import { describe, expect, it } from "vitest";
import { findByLink, linkOf, parseReportLink, timeOfLink } from "../src/app/logs.ts";

const logs = ["Deimos (17154)/20261225-002826.zevtc", "Cairn (17194)/20261224-235900.zevtc"].map((path) => ({ path, size: 0, modified: 0 }));

describe("links to uploaded logs", () => {
  it("lead to the log on this computer", () => {
    expect(findByLink(logs, "https://gw2wingman.nevermindcreations.de/log/abcd-Name1234_20261225-002826_dei_kill")).toBe(logs[0]);
    expect(findByLink(logs, "https://dps.report/AbCd-20261224-235900_cairn")).toBe(logs[1]);
  });

  it("lead to the own log of a fight that somebody else uploaded", () => {
    expect(findByLink(logs, "https://gw2wingman.nevermindcreations.de/log/abcd-Other1234_20261225-002828_dei_kill")).toBe(logs[0]);
    expect(findByLink(logs, "https://dps.report/AbCd-20261224-235857_cairn")).toBe(logs[1]);
    expect(findByLink(logs, "https://dps.report/AbCd-20261225-002836_dei")).toBeUndefined();
  });

  it("are recognized, even if there is no such log", () => {
    const link = "https://dps.report/AbCd-20250101-120000_cairn";
    expect(timeOfLink(link)).toBe("20250101-120000");
    expect(findByLink(logs, link)).toBeUndefined();
    expect(timeOfLink("deimos")).toBeUndefined();
  });

  it("lead to the report of the website", () => {
    const wingman = "https://gw2wingman.nevermindcreations.de/log/abcd-Name1234_20261225-002826_dei_kill";
    expect(parseReportLink(` ${wingman}?tab=1 `)).toEqual({ website: "Wingman", id: "abcd-Name1234_20261225-002826_dei_kill" });
    expect(parseReportLink(wingman.replace("/log/", "/logContent/"))?.id).toBe("abcd-Name1234_20261225-002826_dei_kill");
    expect(parseReportLink("b.dps.report/AbCd-20261224-235900_cairn")).toEqual({ website: "dps.report", id: "AbCd-20261224-235900_cairn" });
    expect(linkOf(parseReportLink(wingman)!)).toBe(wingman);
    for (const text of ["https://dps.report/api", "https://gw2wingman.nevermindcreations.de/boss/deimos", "20261225-002826", "deimos"]) expect(parseReportLink(text)).toBeUndefined();
  });
});
