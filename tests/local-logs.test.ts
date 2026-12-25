import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer, request, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { localLogs } from "../server/local-logs.ts";

type Handler = (request: IncomingMessage, response: ServerResponse) => void;

let folder: string;
let server: Server;

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), "replayer-"));
  await mkdir(join(folder, "logs", "Deimos (17154)"), { recursive: true });
  await writeFile(join(folder, "logs", "Deimos (17154)", "20261225-002826.zevtc"), "a log");
  await writeFile(join(folder, "logs", "notes.txt"), "private");
  await writeFile(join(folder, "other.zevtc"), "private");

  let handler: Handler | undefined;
  const middlewares = { use: (_route: string, added: Handler) => (handler = added) };
  (localLogs(join(folder, "logs")).configureServer as (server: unknown) => void)({ middlewares });
  server = createServer((incoming, response) => handler!(incoming, response)).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
});

afterAll(async () => {
  server.close();
  await rm(folder, { recursive: true });
});

/** Without fetch, as it would clean up the paths. */
function get(path: string, headers: Record<string, string> = {}): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    request({ host: "127.0.0.1", port: (server.address() as AddressInfo).port, path, headers }, (response) => {
      let text = "";
      response.on("data", (part) => (text += part));
      response.on("end", () => resolve({ status: response.statusCode!, text }));
    })
      .on("error", reject)
      .end();
  });
}

describe("the logs of this computer", () => {
  it("are listed", async () => {
    const { status, text } = await get("/");
    expect(status).toBe(200);
    expect(JSON.parse(text)).toMatchObject([{ path: "Deimos (17154)/20261225-002826.zevtc", size: 5 }]);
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
