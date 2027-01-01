import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadReport, linkOf, parseReportLink } from "../src/app/logs.ts";
import { KEPT_REPORTS, keepReport, keptReport } from "../src/app/report-cache.ts";

/** The part of the Cache storage of browsers that is used */
function useCaches(): Map<string, Blob> {
  const entries = new Map<string, Blob>();
  const cache = {
    match: async (key: string) => (entries.has(key) ? new Response(entries.get(key)) : undefined),
    put: async (key: string, response: Response) => {
      const data = await response.blob();
      entries.delete(key);
      entries.set(key, data);
    },
    keys: async () => [...entries.keys()],
    delete: async (key: string) => entries.delete(key),
  };
  vi.stubGlobal("caches", { open: async () => cache, delete: async () => false });
  return entries;
}

/** Answers with a status for each website, and remembers what was asked for. */
function useWebsites(status: (address: string) => number): string[] {
  const asked: string[] = [];
  vi.stubGlobal("fetch", async (address: string) => {
    /* the pages have their own test */
    if (!/getJson|getFullJson/.test(address)) return new Response("", { status: 404 });
    asked.push(new URL(address).host);
    return new Response(`report of ${new URL(address).host}`, { status: status(address) });
  });
  return asked;
}

const bytes = (text: string) => new TextEncoder().encode(text).buffer as ArrayBuffer;
const textOf = (buffer: ArrayBuffer | undefined) => buffer && new TextDecoder().decode(buffer);
const WINGMAN = "gw2wingman.nevermindcreations.de";
const fromDpsReport = parseReportLink(`https://${WINGMAN}/log/AbCd-20261224-235900_cairn`)!;
const uploaded = parseReportLink(`https://${WINGMAN}/log/12abc-Name1234_20261224-235900_cairn_kill`)!;

afterEach(() => void vi.unstubAllGlobals());

describe("downloading a report", () => {
  it("asks dps.report for the logs that Wingman has from there", async () => {
    const asked = useWebsites(() => 200);
    expect(textOf(await downloadReport(fromDpsReport))).toBe("report of dps.report");
    await downloadReport(uploaded);
    expect(asked).toEqual(["dps.report", WINGMAN]);
  });

  it("asks Wingman if dps.report does not have it", async () => {
    const asked = useWebsites((address) => (address.includes("dps.report") ? 403 : 200));
    expect(textOf(await downloadReport(fromDpsReport))).toBe(`report of ${WINGMAN}`);
    expect(asked).toEqual(["dps.report", WINGMAN]);
  });

  it("tells why there is no report", async () => {
    useWebsites(() => 404);
    await expect(downloadReport(uploaded)).rejects.toThrow("Wingman does not have this log");
    useWebsites(() => 500);
    await expect(downloadReport(uploaded)).rejects.toThrow("error 500");
  });

  it("puts what the page of the website draws into the report", async () => {
    vi.stubGlobal("fetch", async (address: string) => new Response(address.includes("logContent") ? "const _crData = 'ab+/c=='" : `{"players":[]}`));
    expect(JSON.parse(textOf(await downloadReport(uploaded))!)).toEqual({ page: "ab+/c==", players: [] });
  });

  it("does not ask again for a report that was kept", async () => {
    useCaches();
    const asked = useWebsites(() => 200);
    await keepReport(linkOf(uploaded), bytes("kept"));
    expect(textOf(await downloadReport(uploaded))).toBe("kept");
    expect(asked).toEqual([]);
  });
});

describe("kept reports", () => {
  it("are packed, and only the ones that were read last", async () => {
    const entries = useCaches();
    const report = bytes("x".repeat(10_000));
    for (let index = 0; index < KEPT_REPORTS; index++) await keepReport(`link ${index}`, report);
    /* the first one was read again, so the second one is now the oldest */
    await keepReport("link 0", report);
    await keepReport("one more", report);
    expect(entries.size).toBe(KEPT_REPORTS);
    expect(await keptReport("link 1")).toBeUndefined();
    expect(textOf(await keptReport("link 0"))).toHaveLength(10_000);
    expect(entries.get("link 0")!.size).toBeLessThan(200);
  });

  it("are not needed", async () => {
    vi.stubGlobal("caches", undefined);
    await keepReport("link", bytes("x"));
    expect(await keptReport("link")).toBeUndefined();
  });
});
