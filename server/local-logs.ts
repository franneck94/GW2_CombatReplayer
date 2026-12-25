/*
 * Lets the page list and open the logs of arcdps on this computer. It only runs with "npm run dev" and "npm run preview".
 * Without it, for example on a website, logs can still be dropped into the page.
 */
import { createReadStream } from "node:fs";
import { readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { homedir } from "node:os";
import { isAbsolute, join, resolve, sep } from "node:path";
import { json } from "node:stream/consumers";
import { pipeline } from "node:stream/promises";
import type { Plugin, PreviewServer, ViteDevServer } from "vite";

const ROUTE = "/api/logs";
const SETTINGS_FILE = "settings.local.json";
const LOG_FILE = /\.z?evtc$/;
const DEFAULT_FOLDER = join(homedir(), "Documents", "Guild Wars 2", "addons", "arcdps", "arcdps.cbtlogs");

/** Relative to the folder and always with slashes */
interface LocalLog {
  path: string;
  size: number;
  /** In milliseconds since 1970 */
  modified: number;
}

/** What the page gets. There are no logs if the folder cannot be read. */
interface LogFolder {
  folder: string;
  defaultFolder: string;
  logs?: LocalLog[];
}

/** The folder is chosen on the page. It is kept in a file, so that it is the same in every browser. */
class FolderSetting {
  constructor(
    private readonly file: string,
    readonly defaultFolder: string,
  ) {}

  async read(): Promise<string> {
    try {
      const { logFolder } = JSON.parse(await readFile(this.file, "utf8")) as { logFolder?: string };
      return logFolder || this.defaultFolder;
    } catch {
      return this.defaultFolder;
    }
  }

  /** An empty text goes back to the default. The answer is false if there is no such folder. */
  async write(text: string): Promise<boolean> {
    /* "Copy as path" in the Explorer adds quotes */
    const folder = text.trim().replace(/^"(.*)"$/, "$1");
    if (folder === "") {
      await rm(this.file, { force: true });
      return true;
    }
    if (!isAbsolute(folder) || !(await isFolder(folder))) return false;
    await writeFile(this.file, `${JSON.stringify({ logFolder: resolve(folder) }, undefined, 2)}\n`);
    return true;
  }
}

function isFolder(path: string): Promise<boolean> {
  return stat(path).then(
    (stats) => stats.isDirectory(),
    () => false,
  );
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

async function readLogFolder(setting: FolderSetting): Promise<LogFolder> {
  const folder = await setting.read();
  return { folder, defaultFolder: setting.defaultFolder, logs: await listLogs(folder).catch(() => undefined) };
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

async function changeFolder(request: IncomingMessage, response: ServerResponse, setting: FolderSetting): Promise<void> {
  try {
    const { folder } = (await json(request)) as { folder?: unknown };
    if (typeof folder !== "string" || !(await setting.write(folder))) {
      return sendJson(response, 400, { error: "This folder was not found. Enter its full path, like D:\\arcdps.cbtlogs" });
    }
    sendJson(response, 200, await readLogFolder(setting));
  } catch {
    sendJson(response, 500, { error: "The folder could not be saved." });
  }
}

async function handleRequest(request: IncomingMessage, response: ServerResponse, setting: FolderSetting): Promise<void> {
  if (!isFromThisPage(request)) return sendJson(response, 403, { error: "Only for this page" });
  if (request.method === "PUT") return changeFolder(request, response, setting);
  try {
    const path = decodeURIComponent((request.url ?? "").split("?")[0]).replace(/^\//, "");
    if (path === "") return sendJson(response, 200, await readLogFolder(setting));
    const folder = resolve(await setting.read());
    const file = resolve(folder, path);
    /* join, because a drive like D:\ already ends with a separator */
    if (!file.startsWith(join(folder, sep)) || !LOG_FILE.test(file)) return sendJson(response, 400, { error: "Not a log" });
    const { size } = await stat(file);
    response.writeHead(200, { "Content-Type": "application/octet-stream", "Content-Length": size });
    await pipeline(createReadStream(file), response);
  } catch {
    /* a download that has already started just ends */
    if (!response.headersSent) sendJson(response, 404, { error: "Not found" });
  }
}

/** The default is used until another folder is chosen on the page. It can be changed with the environment variable ARCDPS_LOGS. */
export function localLogs(defaultFolder = process.env.ARCDPS_LOGS ?? DEFAULT_FOLDER): Plugin {
  const addRoute = ({ middlewares, config }: ViteDevServer | PreviewServer) => {
    const setting = new FolderSetting(join(config.root, SETTINGS_FILE), defaultFolder);
    middlewares.use(ROUTE, (request: IncomingMessage, response: ServerResponse) => void handleRequest(request, response, setting));
  };
  return { name: "local-logs", configureServer: addRoute, configurePreviewServer: addRoute };
}
