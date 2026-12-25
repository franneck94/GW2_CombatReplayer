/*
 * Lets the page list and open the logs of arcdps on this computer. It only runs with "npm run dev" and "npm run preview".
 * Without it, for example on a website, logs can still be dropped into the page.
 */
import { createReadStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { homedir } from "node:os";
import { join, resolve, sep } from "node:path";
import { pipeline } from "node:stream/promises";
import type { Plugin } from "vite";

const ROUTE = "/api/logs";
const LOG_FILE = /\.z?evtc$/;
const DEFAULT_FOLDER = join(homedir(), "Documents", "Guild Wars 2", "addons", "arcdps", "arcdps.cbtlogs");

/** Relative to the folder and always with slashes */
interface LocalLog {
  path: string;
  size: number;
  /** In milliseconds since 1970 */
  modified: number;
}

async function listLogs(folder: string): Promise<LocalLog[]> {
  const paths = (await readdir(folder, { recursive: true })).filter((path) => LOG_FILE.test(path));
  const logs = await Promise.all(
    paths.map(async (path) => {
      const { size, mtimeMs } = await stat(join(folder, path));
      return { path: path.split(sep).join("/"), size, modified: Math.round(mtimeMs) };
    }),
  );
  return logs.sort((a, b) => b.modified - a.modified);
}

function sendJson(response: ServerResponse, status: number, data: unknown): void {
  response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  response.end(JSON.stringify(data));
}

/** Logs contain the names of other players, so no other website may read them. */
function isFromThisPage(request: IncomingMessage): boolean {
  const site = request.headers["sec-fetch-site"];
  return site === undefined || site === "same-origin" || site === "none";
}

async function handleRequest(request: IncomingMessage, response: ServerResponse, folder: string): Promise<void> {
  if (!isFromThisPage(request)) return sendJson(response, 403, { error: "Only for this page" });
  try {
    const path = decodeURIComponent((request.url ?? "").split("?")[0]).replace(/^\//, "");
    if (path === "") return sendJson(response, 200, await listLogs(folder));
    const file = resolve(folder, path);
    if (!file.startsWith(resolve(folder) + sep) || !LOG_FILE.test(file)) return sendJson(response, 400, { error: "Not a log" });
    const { size } = await stat(file);
    response.writeHead(200, { "Content-Type": "application/octet-stream", "Content-Length": size });
    await pipeline(createReadStream(file), response);
  } catch {
    /* a download that has already started just ends */
    if (!response.headersSent) sendJson(response, 404, { error: "Not found" });
  }
}

/** The folder can be changed with the environment variable ARCDPS_LOGS. */
export function localLogs(folder = process.env.ARCDPS_LOGS ?? DEFAULT_FOLDER): Plugin {
  const handler = (request: IncomingMessage, response: ServerResponse) => void handleRequest(request, response, folder);
  return {
    name: "local-logs",
    configureServer: (server) => void server.middlewares.use(ROUTE, handler),
    configurePreviewServer: (server) => void server.middlewares.use(ROUTE, handler),
  };
}
