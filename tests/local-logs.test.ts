import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, request, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { BOON_STATISTICS_FILE, localLogs } from "../server/local-logs.ts";

type Handler = (request: IncomingMessage, response: ServerResponse) => void;

let folder: string;
let server: Server;

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), "replayer-"));
  await mkdir(join(folder, "logs", "Deimos (17154)"), { recursive: true });
  await writeFile(join(folder, "logs", "Deimos (17154)", "20261225-002826.zevtc"), "a log");
  await writeFile(join(folder, "logs", "notes.txt"), "private");
  await writeFile(join(folder, "other.zevtc"), "private");
  await mkdir(join(folder, "moved"));
  await writeFile(join(folder, "moved", "20261224-235900.zevtc"), "moved");

  let handler: Handler | undefined;
  const middlewares = { use: (_route: string, added: Handler) => (handler = added) };
  (localLogs(join(folder, "logs")).configureServer as (server: unknown) => void)({ middlewares, config: { root: folder } });
  server = createServer((incoming, response) => handler!(incoming, response)).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
});

afterAll(async () => {
  server.close();
  await rm(folder, { recursive: true });
});

/** Without fetch, as it would clean up the paths. */
function send(method: string, path: string, headers: Record<string, string> = {}, body = ""): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    request({ host: "127.0.0.1", port: (server.address() as AddressInfo).port, method, path, headers }, (response) => {
      let text = "";
      response.on("data", (part) => (text += part));
      response.on("end", () => resolve({ status: response.statusCode!, text }));
    })
      .on("error", reject)
      .end(body);
  });
}

const get = (path: string, headers?: Record<string, string>) => send("GET", path, headers);
const choose = (chosen: unknown, headers?: Record<string, string>) => send("PUT", "/", headers, JSON.stringify({ folder: chosen }));
const boonSnapshot = {
  schemaVersion: 1,
  exportedAt: "2026-12-25T00:28:26.000Z",
  players: [
    {
      account: "Example.1234",
      quicknessDps: { logs: 2, uptime: 0.8 },
      quicknessHeal: { logs: 0, uptime: null },
      alacrityDps: { logs: 1, uptime: 0.6 },
      alacrityHeal: { logs: 0, uptime: null },
    },
  ],
};

describe("the logs of this computer", () => {
  it("are listed", async () => {
    const { status, text } = await get("/");
    expect(status).toBe(200);
    expect(JSON.parse(text)).toMatchObject({ folder: join(folder, "logs"), logs: [{ path: "Deimos (17154)/20261225-002826.zevtc", size: 5 }] });
  });

  it("can be opened", async () => {
    expect(await get("/Deimos%20(17154)/20261225-002826.zevtc")).toEqual({ status: 200, text: "a log" });
  });

  it("are only for this page", async () => {
    expect((await get("/", { "sec-fetch-site": "cross-site" })).status).toBe(403);
  });

  it("are the only files that can be opened", async () => {
    const paths = ["/notes.txt", "/../other.zevtc", "/..%2Fother.zevtc", "/%E0%A4%A", "/missing.zevtc"];
    const answers = await Promise.all(paths.map((path) => get(path)));
    expect(answers.map((answer) => answer.status)).toEqual([400, 400, 400, 404, 404]);
  });
});

describe("the automatic boon statistics export", () => {
  afterEach(async () => void (await choose("")));

  it("is saved in the default log folder, even when another folder is selected", async () => {
    await choose(join(folder, "moved"));
    const { status, text } = await send("PUT", "/boon-statistics", { "Content-Type": "application/json" }, JSON.stringify(boonSnapshot));
    expect(status).toBe(200);
    expect(JSON.parse(text)).toEqual({ saved: true });
    expect(JSON.parse(await readFile(join(folder, "logs", BOON_STATISTICS_FILE), "utf8"))).toEqual(boonSnapshot);
  });

  it("rejects an invalid snapshot without replacing the last valid export", async () => {
    const valid = await send("PUT", "/boon-statistics", {}, JSON.stringify(boonSnapshot));
    expect(valid.status).toBe(200);
    const invalid = { ...boonSnapshot, players: [{ ...boonSnapshot.players[0], quicknessDps: { logs: 1, uptime: 1.2 } }] };
    expect((await send("PUT", "/boon-statistics", {}, JSON.stringify(invalid))).status).toBe(400);
    expect((await send("PUT", "/boon-statistics", {}, JSON.stringify({ ...boonSnapshot, exportedAt: "2027-02-30T12:00:00.000Z" }))).status).toBe(400);
    expect(JSON.parse(await readFile(join(folder, "logs", BOON_STATISTICS_FILE), "utf8"))).toEqual(boonSnapshot);
  });

  it("cannot be written by another website", async () => {
    const { status } = await send("PUT", "/boon-statistics", { "sec-fetch-site": "cross-site" }, JSON.stringify(boonSnapshot));
    expect(status).toBe(403);
  });
});

describe("the folder of the logs", () => {
  afterEach(async () => void (await choose("")));

  it("can be changed and is remembered", async () => {
    const moved = join(folder, "moved");
    const { status, text } = await choose(moved);
    expect(status).toBe(200);
    expect(JSON.parse(text)).toMatchObject({ folder: moved, defaultFolder: join(folder, "logs"), logs: [{ path: "20261224-235900.zevtc" }] });
    expect(JSON.parse(await readFile(join(folder, "settings.local.json"), "utf8"))).toEqual({ logFolder: moved });
    expect(await get("/20261224-235900.zevtc")).toEqual({ status: 200, text: "moved" });
    expect((await get("/Deimos%20(17154)/20261225-002826.zevtc")).status).toBe(404);
  });

  it("can have the quotes of the Explorer", async () => {
    expect(JSON.parse((await choose(` "${join(folder, "moved")}" `)).text).folder).toBe(join(folder, "moved"));
  });

  it("goes back to the default", async () => {
    await choose(join(folder, "moved"));
    expect(JSON.parse((await choose("")).text).folder).toBe(join(folder, "logs"));
  });

  it("stays the same if the new one is not a folder", async () => {
    const answers = await Promise.all([join(folder, "missing"), join(folder, "other.zevtc"), "logs", 5].map((chosen) => choose(chosen)));
    expect(answers.map((answer) => answer.status)).toEqual([400, 400, 400, 400]);
    expect(JSON.parse((await get("/")).text).folder).toBe(join(folder, "logs"));
  });

  it("is still known when it is gone", async () => {
    const gone = join(folder, "gone");
    await mkdir(gone);
    await choose(gone);
    await rm(gone, { recursive: true });
    const { status, text } = await get("/");
    expect(status).toBe(200);
    expect(JSON.parse(text)).toEqual({ folder: gone, defaultFolder: join(folder, "logs") });
  });

  it("can only be changed by this page", async () => {
    expect((await choose(join(folder, "moved"), { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect(JSON.parse((await get("/")).text).folder).toBe(join(folder, "logs"));
  });
});
