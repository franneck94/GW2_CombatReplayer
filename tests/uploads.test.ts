import { afterEach, describe, expect, it, vi } from "vitest";
import { sendToWingman, uploadLog } from "../src/app/uploads.ts";

const LINK = "https://dps.report/AbCd-20261224-235900_cairn";
const log = new Uint8Array([1, 2, 3]).buffer;

/** Answers like dps.report, and remembers what was sent. An answer that is undefined cannot be reached. */
function useWebsite(answer: (host: string) => Response | undefined): { host: string; file: File }[] {
  const sent: { host: string; file: File }[] = [];
  vi.stubGlobal("fetch", async (address: string, init: RequestInit) => {
    const { host } = new URL(address);
    sent.push({ host, file: (init.body as FormData).get("file") as File });
    const response = answer(host);
    if (!response) throw new TypeError("Failed to fetch");
    return response;
  });
  return sent;
}

afterEach(() => void vi.unstubAllGlobals());

describe("uploading a log", () => {
  it("sends the file with its name and gives the link", async () => {
    const sent = useWebsite(() => Response.json({ permalink: LINK, error: null }));
    expect(await uploadLog("20261224-235900.zevtc", log)).toBe(LINK);
    expect(sent).toHaveLength(1);
    expect(sent[0].file.name).toBe("20261224-235900.zevtc");
    expect(new Uint8Array(await sent[0].file.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  });

  it("uses the second address if the first cannot be reached", async () => {
    const sent = useWebsite((host) => (host === "dps.report" ? undefined : Response.json({ permalink: LINK })));
    expect(await uploadLog("a.zevtc", log)).toBe(LINK);
    expect(sent.map(({ host }) => host)).toEqual(["dps.report", "b.dps.report"]);
  });

  it("gives the link in spite of an error, if there is a report", async () => {
    useWebsite(() => Response.json({ permalink: LINK, error: "Something is missing" }));
    expect(await uploadLog("a.zevtc", log)).toBe(LINK);
  });

  it("tells why there is no link", async () => {
    useWebsite(() => undefined);
    await expect(uploadLog("a.zevtc", log)).rejects.toThrow("cannot be reached");
    useWebsite(() => Response.json({ error: "Rate limit exceeded" }, { status: 429 }));
    await expect(uploadLog("a.zevtc", log)).rejects.toThrow("in a minute");
    useWebsite(() => Response.json({ error: "Encounter is too short" }, { status: 403 }));
    await expect(uploadLog("a.zevtc", log)).rejects.toThrow("Encounter is too short");
    useWebsite(() => new Response("<html>", { status: 502 }));
    await expect(uploadLog("a.zevtc", log)).rejects.toThrow("error 502");
  });

  it("does not take a link to another website", async () => {
    useWebsite(() => Response.json({ permalink: "javascript:alert(1)" }));
    await expect(uploadLog("a.zevtc", log)).rejects.toThrow("could not make a report");
  });
});

describe("sending a log to Wingman", () => {
  const PAGE = "https://gw2wingman.nevermindcreations.de/log/AbCd-20261224-235900_cairn";

  /** Answers by endpoint. Without an answer Wingman cannot be reached. */
  function useWingman(answers: Record<string, object>): string[] {
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (address: string) => {
      const { pathname, searchParams } = new URL(address);
      const endpoint = pathname.split("/").at(-1)!;
      asked.push(endpoint);
      expect(searchParams.get("link")).toBe(LINK);
      if (!answers[endpoint]) throw new TypeError("Failed to fetch");
      return Response.json(answers[endpoint]);
    });
    return asked;
  }

  it("queues the link of dps.report and gives the one of Wingman", async () => {
    const asked = useWingman({ importLogQueued: { success: 1 } });
    expect(await sendToWingman(LINK)).toBe(PAGE);
    expect(asked).toEqual(["importLogQueued"]);
  });

  it("gives the link of a log that Wingman has already", async () => {
    useWingman({ importLogQueued: { success: 0, note: "Log is already in wingman DB" }, checkLogQueuedOrDB: { inDB: true, inQueue: false } });
    expect(await sendToWingman(LINK)).toBe(PAGE);
  });

  it("tells why there is no link", async () => {
    useWingman({});
    await expect(sendToWingman(LINK)).rejects.toThrow("cannot be reached");
    useWingman({ importLogQueued: { success: 0, note: "URL cannot be reached." }, checkLogQueuedOrDB: { inDB: false, inQueue: false } });
    await expect(sendToWingman(LINK)).rejects.toThrow("URL cannot be reached.");
  });
});
