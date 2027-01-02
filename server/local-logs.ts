/*
 * Lets the page list and open the logs of arcdps on this computer. It runs with "npm run dev" and "npm run preview",
 * and in the desktop app. Without it, for example on a website, logs can still be dropped into the page.
 */
import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { homedir } from "node:os";
import { basename, isAbsolute, join, resolve, sep } from "node:path";
import { pipeline } from "node:stream/promises";
import type { Plugin, PreviewServer, ViteDevServer } from "vite";
import { isBoonStatisticsExport } from "../src/app/boon-statistics-export.ts";
import { readLogBoss, type LogBoss } from "./log-boss.ts";

export const ROUTE = "/api/logs";
export const SETTINGS_FILE = "settings.local.json";
export const BOON_STATISTICS_FILE = "gw2hb_boon_statistics.json";
const MAX_REQUEST_SIZE = 16 * 1024 * 1024;
const LOG_FILE = /\.z?evtc$/;

class RequestTooLargeError extends Error {}
/** A folder that arcdps made for a boss, like "Deimos (17154)" */
const BOSS_FOLDER = /(?:^|\/)[^/]+\(\d+\)\//;
/** So many files are opened at once, as there can be thousands and the system has a limit */
const OPEN_FILES = 64;

/** The environment variable ARCDPS_LOGS replaces the folder where arcdps saves the logs. */
export function defaultLogFolder(documents = join(homedir(), "Documents")): string {
  return process.env.ARCDPS_LOGS ?? join(documents, "Guild Wars 2", "addons", "arcdps", "arcdps.cbtlogs");
}

/** Relative to the folder and always with slashes */
interface LocalLog {
  path: string;
  size: number;
  /** In milliseconds since 1970 */
  modified: number;
  /** Only for logs that are not in the folder of a boss */
  boss?: LogBoss;
}

/** What the page gets. There are no logs if the folder cannot be read. */
interface LogFolder {
  folder: string;
  defaultFolder: string;
  logs?: LocalLog[];
  /** The one log from the command line, which can be outside of the folder */
  opened?: LocalLog;
}

/** Either data for the page or a log */
export type LogAnswer = { status: number; data: unknown } | { file: string; size: number };

/** The folder is chosen on the page. It is kept in a file, so that it is the same in every browser. */
export class FolderSetting {
  /** The log that the app or the server was started with. It can be outside of the folder. */
  opened: string[] = [];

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

/** By path, size and time, so that each log is only read once */
const knownBosses = new Map<string, LogBoss | undefined>();

async function addBosses(folder: string, logs: LocalLog[]): Promise<void> {
  const unnamed = logs.filter(({ path }) => !BOSS_FOLDER.test(path));
  for (let index = 0; index < unnamed.length; index += OPEN_FILES) {
    await Promise.all(
      unnamed.slice(index, index + OPEN_FILES).map(async (log) => {
        const file = join(folder, log.path);
        const key = `${file}|${log.size}|${log.modified}`;
        try {
          if (!knownBosses.has(key)) knownBosses.set(key, await readLogBoss(file));
          log.boss = knownBosses.get(key);
        } catch {
          /* a damaged log, or one that arcdps is still writing: it is listed without a boss and tried again the next time */
        }
      }),
    );
  }
}

async function listLogs(folder: string): Promise<LocalLog[]> {
  const paths = (await readdir(folder, { recursive: true })).filter((path) => LOG_FILE.test(path));
  const logs = await Promise.all(
    paths.map(async (path): Promise<LocalLog> => {
      const { size, mtimeMs } = await stat(join(folder, path));
      return { path: path.split(sep).join("/"), size, modified: Math.round(mtimeMs) };
    }),
  );
  await addBosses(folder, logs);
  return logs.sort((a, b) => b.modified - a.modified);
}

async function describeOpened(file: string): Promise<LocalLog> {
  const { size, mtimeMs } = await stat(file);
  return { path: openedPath(file, 0), size, modified: Math.round(mtimeMs), boss: await readLogBoss(file) };
}

async function readLogFolder(setting: FolderSetting): Promise<LogFolder> {
  const folder = await setting.read();
  const { opened } = setting;
  return {
    folder,
    defaultFolder: setting.defaultFolder,
    logs: await listLogs(folder).catch(() => undefined),
    opened: opened.length === 1 ? await describeOpened(opened[0]).catch(() => undefined) : undefined,
  };
}

function sendJson(response: ServerResponse, status: number, data: unknown): void {
  response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  response.end(JSON.stringify(data));
}

/** Logs contain the names of other players, so no other website may read them. */
export function isFromThisPage(request: IncomingMessage): boolean {
  const site = request.headers["sec-fetch-site"];
  return site === undefined || site === "same-origin" || site === "none";
}

async function changeFolder(folder: unknown, setting: FolderSetting): Promise<LogAnswer> {
  if (typeof folder !== "string" || !(await setting.write(folder))) {
    return { status: 400, data: { error: "This folder was not found. Enter its full path, like D:\\arcdps.cbtlogs" } };
  }
  return { status: 200, data: await readLogFolder(setting) };
}

async function writeBoonStatistics(data: unknown, setting: FolderSetting): Promise<LogAnswer> {
  if (!isBoonStatisticsExport(data))
    return { status: 400, data: { error: "The boon statistics export has an invalid format." } };

  const contents = `${JSON.stringify(data, undefined, 2)}\n`;
  if (Buffer.byteLength(contents, "utf8") > MAX_REQUEST_SIZE)
    return { status: 413, data: { error: "The boon statistics export is larger than 16 MB." } };

  const file = join(resolve(setting.defaultFolder), BOON_STATISTICS_FILE);
  const temporary = `${file}.${process.pid}.${randomUUID()}.tmp`;
  try {
    await mkdir(setting.defaultFolder, { recursive: true });
    await writeFile(temporary, contents, "utf8");
    await rename(temporary, file);
    return { status: 200, data: { saved: true } };
  } catch {
    await rm(temporary, { force: true }).catch(() => undefined);
    return { status: 500, data: { error: "The boon statistics export could not be saved in the arcdps log folder." } };
  }
}

async function readJsonRequest(request: IncomingMessage): Promise<unknown> {
  const contentLength = request.headers["content-length"];
  if (typeof contentLength === "string" && Number(contentLength) > MAX_REQUEST_SIZE)
    throw new RequestTooLargeError();

  const chunks: Buffer[] = [];
  let size = 0;
  for await (const part of request) {
    const chunk = Buffer.isBuffer(part) ? part : Buffer.from(part);
    size += chunk.length;
    if (size > MAX_REQUEST_SIZE) throw new RequestTooLargeError();
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
}

/** The path of a log from the command line. With the index, as two logs can have the same name. */
function openedPath(file: string, index: number): string {
  return `opened/${index}/${basename(file)}`;
}

/** The page shows the boss of one log, or compares two, as soon as it loads with this after its address. */
export function openedHash([left, right]: string[]): string {
  const first = encodeURIComponent(openedPath(left, 0));
  return right === undefined ? `#boss=${first}` : `#compare=${first}&with=${encodeURIComponent(openedPath(right, 1))}`;
}

/** The logs among the arguments of a command line, as full paths. At most the last two. */
export function logArguments(args: string[], folder = process.cwd()): string[] {
  return args.filter((argument) => LOG_FILE.test(argument)).slice(-2).map((file) => resolve(folder, file));
}

/** Why these two logs cannot be compared. Undefined if they can, or if there are not two. */
export async function compareError(files: string[]): Promise<string | undefined> {
  if (files.length < 2) return undefined;
  const bosses: LogBoss[] = [];
  for (const file of files) {
    const boss = await readLogBoss(file).catch(() => undefined);
    if (!boss) return `This log cannot be read: ${file}`;
    bosses.push(boss);
  }
  const [left, right] = bosses.map(({ id, name }) => name ?? `boss ${id}`);
  return bosses[0].id === bosses[1].id ? undefined : `Only logs of the same boss can be compared, these are of ${left} and ${right}.`;
}

/* the page checks the link itself */
const REPORT_LINK = /^https?:\/\/(?:(?:b\.)?(?:dps|wvw)\.report|gw2wingman\.nevermindcreations\.de)\//i;

/**
 * What a command line asks to open: one or two logs as paths, or a link from Wingman or dps.report.
 * `hash` comes after the address of the page, `files` are the logs to send to it. Undefined without either.
 */
export function openArgument(args: string[], folder?: string): { hash: string; files?: string[] } | undefined {
  const link = args.findLast((argument) => REPORT_LINK.test(argument));
  if (link) return { hash: `#report=${encodeURIComponent(link)}` };
  const files = logArguments(args, folder);
  return files.length === 0 ? undefined : { hash: openedHash(files), files };
}

/** The path is what comes after the route, still encoded. */
export async function answerLogRequest(method: string, encodedPath: string, readBody: () => Promise<unknown>, setting: FolderSetting): Promise<LogAnswer> {
  if (method === "PUT") {
    let path: string;
    try {
      path = decodeURIComponent(encodedPath).replace(/^\//, "");
    } catch {
      return { status: 400, data: { error: "The request path is invalid." } };
    }
    if (path === "boon-statistics") {
      try {
        return await writeBoonStatistics(await readBody(), setting);
      } catch (error) {
        if (error instanceof RequestTooLargeError)
          return { status: 413, data: { error: "The boon statistics export is larger than 16 MB." } };
        return { status: 400, data: { error: "The boon statistics export could not be read." } };
      }
    }
    try {
      return await changeFolder(((await readBody()) as { folder?: unknown }).folder, setting);
    } catch {
      return { status: 500, data: { error: "The folder could not be saved." } };
    }
  }
  try {
    const path = decodeURIComponent(encodedPath).replace(/^\//, "");
    if (path === "") return { status: 200, data: await readLogFolder(setting) };
    const { opened } = setting;
    const asked = opened.find((file, index) => path === openedPath(file, index));
    if (asked) return { file: asked, size: (await stat(asked)).size };
    const folder = resolve(await setting.read());
    const file = resolve(folder, path);
    /* join, because a drive like D:\ already ends with a separator */
    if (!file.startsWith(join(folder, sep)) || !LOG_FILE.test(file)) return { status: 400, data: { error: "Not a log" } };
    return { file, size: (await stat(file)).size };
  } catch {
    return { status: 404, data: { error: "Not found" } };
  }
}

async function handleRequest(request: IncomingMessage, response: ServerResponse, setting: FolderSetting): Promise<void> {
  if (!isFromThisPage(request)) return sendJson(response, 403, { error: "Only for this page" });
  const path = (request.url ?? "").split("?")[0];
  const answer = await answerLogRequest(request.method ?? "GET", path, () => readJsonRequest(request), setting);
  if ("data" in answer) return sendJson(response, answer.status, answer.data);
  response.writeHead(200, { "Content-Type": "application/octet-stream", "Content-Length": answer.size });
  /* a download that fails after it has started just ends */
  await pipeline(createReadStream(answer.file), response).catch(() => undefined);
}

/** The default is used until another folder is chosen on the page. */
export function localLogs(defaultFolder = defaultLogFolder()): Plugin {
  const addRoute = ({ middlewares, config }: ViteDevServer | PreviewServer) => {
    const setting = new FolderSetting(join(config.root, SETTINGS_FILE), defaultFolder);
    setting.opened = [process.env.REPLAY_LOG, process.env.REPLAY_LOG_2].filter((file) => file !== undefined);
    middlewares.use(ROUTE, (request: IncomingMessage, response: ServerResponse) => void handleRequest(request, response, setting));
  };
  return { name: "local-logs", configureServer: addRoute, configurePreviewServer: addRoute };
}
