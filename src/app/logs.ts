import type { Replay } from "../replay/model.ts";
import type { FlameFight } from "../flames/fight.ts";
import type { FlamesAnswer } from "./flames-worker.ts";
import type { WorkerAnswer, WorkerRequest } from "./replay-worker.ts";
import { keptReport } from "./report-cache.ts";
import type { BoonStatisticsExport } from "./boon-statistics-export.ts";

export interface LocalLog {
  path: string;
  size: number;
  modified: number;
  /** Only for logs that are not in a folder with the name of the boss */
  boss?: { id: number; name?: string };
}

export interface LogFolder {
  folder: string;
  defaultFolder: string;
  /** Undefined if the folder cannot be read */
  logs?: LocalLog[];
  /** The one log from the command line, which can be outside of the folder */
  opened?: LocalLog;
}

/** The names of logs are the time when they ended, like 20261225-002826. Links to dps.report and Wingman also have it. */
const LOG_TIME = /\d{8}-\d{6}/;

/** The worker answers once and closes itself. */
function askWorker<T extends object>(worker: Worker, request: unknown, buffer: ArrayBuffer): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<T | { error: string }>) => ("error" in data ? reject(new Error(data.error)) : resolve(data));
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message || "The log could not be read."));
    };
    worker.postMessage(request, [buffer]);
  });
}

/** A report is also kept in the browser under the link in keepAs, once it was read. */
export async function parseLog(buffer: ArrayBuffer, keepAs?: string): Promise<Replay> {
  const worker = new Worker(new URL("./replay-worker.ts", import.meta.url), { type: "module" });
  return (await askWorker<Extract<WorkerAnswer, { replay: Replay }>>(worker, { buffer, keepAs } satisfies WorkerRequest, buffer)).replay;
}

/** What the flames have to know about a log */
export async function parseFlames(buffer: ArrayBuffer): Promise<FlameFight> {
  const worker = new Worker(new URL("./flames-worker.ts", import.meta.url), { type: "module" });
  return (await askWorker<Extract<FlamesAnswer, { fight: FlameFight }>>(worker, buffer, buffer)).fight;
}

/** The browser only says "Failed to fetch" for this. */
export class NoServer extends Error {
  constructor(what: string) {
    super(`${what}, because the server of this page does not answer. Start it again ("npm run dev", or restart the desktop app), then press Reload.`);
  }
}

async function askServer(address: string, what: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(address, init);
  } catch {
    throw new NoServer(what);
  }
}

/** Undefined if the page does not run on the computer with the logs */
export async function loadLogFolder(): Promise<LogFolder | undefined> {
  try {
    const response = await fetch("api/logs");
    if (!response.ok || !response.headers.get("content-type")?.includes("json")) return undefined;
    return (await response.json()) as LogFolder;
  } catch {
    return undefined;
  }
}

/** The server remembers the folder. An empty text goes back to the default. */
export async function changeLogFolder(folder: string): Promise<LogFolder> {
  const response = await askServer("api/logs", "The folder could not be changed", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ folder }) });
  const answer = (await response.json()) as LogFolder & { error?: string };
  if (!response.ok) throw new Error(answer.error);
  return answer;
}

export async function saveBoonStatistics(snapshot: BoonStatisticsExport): Promise<void> {
  const response = await askServer("api/logs/boon-statistics", "The boon statistics export could not be saved", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(snapshot),
  });
  const answer = (await response.json()) as { error?: string };
  if (!response.ok) throw new Error(answer.error ?? `The server answered with error ${response.status} (${response.statusText}).`);
}

export async function downloadLocalLog(path: string): Promise<ArrayBuffer> {
  const what = `The log ${path} could not be loaded`;
  const response = await askServer(`api/logs/${path.split("/").map(encodeURIComponent).join("/")}`, what);
  if (response.status === 404) throw new Error(`${what}, because it is not there anymore. Press Reload to read the folder again.`);
  if (!response.ok) throw new Error(`${what}: the server of this page answered with error ${response.status} (${response.statusText}).`);
  /* the server can stop while it sends the log */
  return response.arrayBuffer().catch(() => {
    throw new NoServer(what);
  });
}

/** A log that somebody uploaded, as the report that the website made of it */
export interface ReportLink {
  website: "Wingman" | "dps.report";
  /** The last part of the link */
  id: string;
}

const DPS_REPORT_HOSTS = ["https://dps.report", "https://b.dps.report"];

const REPORT_LINKS: { website: ReportLink["website"]; link: RegExp; addresses: (id: string) => string[]; pages: (id: string) => string[] }[] = [
  {
    website: "Wingman",
    link: /gw2wingman\.nevermindcreations\.de\/(?:[\w-]+\/)*log(?:Content)?\/([\w-]+)/i,
    addresses: (id) => [`https://gw2wingman.nevermindcreations.de/api/getFullJson/${id}`],
    pages: (id) => [`https://gw2wingman.nevermindcreations.de/logContent/${id}`],
  },
  {
    website: "dps.report",
    link: /dps\.report\/([\w-]+-\d{8}-\d{6}\w*)/i,
    /* the second one is for those who cannot reach the first */
    addresses: (id) => DPS_REPORT_HOSTS.map((host) => `${host}/getJson?permalink=${id}`),
    pages: (id) => DPS_REPORT_HOSTS.map((host) => `${host}/${id}`),
  },
];

export function parseReportLink(text: string): ReportLink | undefined {
  for (const { website, link } of REPORT_LINKS) {
    const id = link.exec(text)?.[1];
    if (id) return { website, id };
  }
  return undefined;
}

export function linkOf({ website, id }: ReportLink): string {
  return website === "Wingman" ? `https://gw2wingman.nevermindcreations.de/log/${id}` : `https://dps.report/${id}`;
}

/* Wingman also lists logs from dps.report, under the same names. dps.report keeps its reports and sends them packed, so it is much faster for those. */
const DPS_REPORT_ID = /^[A-Za-z0-9]{4}-\d{8}-\d{6}_[a-z0-9]+$/;

const entryOf = (website: ReportLink["website"]) => REPORT_LINKS.find((entry) => entry.website === website)!;

/** Undefined if the website cannot be reached */
async function request(addresses: string[]): Promise<Response | undefined> {
  for (const address of addresses) {
    try {
      return await fetch(address, { referrerPolicy: "no-referrer" });
    } catch {
      /* the next address */
    }
  }
  return undefined;
}

async function requestJson({ website, id }: ReportLink): Promise<ArrayBuffer> {
  if (website === "Wingman" && DPS_REPORT_ID.test(id)) {
    const answer = await request(entryOf("dps.report").addresses(id));
    if (answer?.ok) return answer.arrayBuffer();
  }
  const response = await request(entryOf(website).addresses(id));
  if (!response) throw new Error(`${website} cannot be reached.`);
  if (response.ok) return response.arrayBuffer();
  throw new Error(response.status === 403 || response.status === 404 ? `${website} does not have this log, or it is private.` : `${website} could not make the report (error ${response.status}). Try it again later.`);
}

/** The areas on the ground are only on the page of the website, see report/page.ts. Undefined if there is none. */
async function requestPage({ website, id }: ReportLink): Promise<string | undefined> {
  const pages = website === "Wingman" && DPS_REPORT_ID.test(id) ? [...entryOf("dps.report").pages(id), ...entryOf(website).pages(id)] : entryOf(website).pages(id);
  for (const page of pages) {
    try {
      const response = await request([page]);
      const packed = response?.ok ? /const _crData = '([\w+/=]+)'/.exec(await response.text())?.[1] : undefined;
      if (packed) return packed;
    } catch {
      /* the replay is shown without the areas */
    }
  }
  return undefined;
}

/** Puts the page as the first field into the report, which is too large to be parsed for that. */
function withPage(report: ArrayBuffer, page: string): ArrayBuffer | Promise<ArrayBuffer> {
  const bytes = new Uint8Array(report);
  const open = bytes.subarray(0, 64).indexOf("{".charCodeAt(0));
  if (open < 0) return report;
  return new Blob([`{"page":"${page}",`, bytes.subarray(open + 1)]).arrayBuffer();
}

/** A report that was read before comes from this browser. Both websites allow other pages to load their reports. */
export async function downloadReport(link: ReportLink): Promise<ArrayBuffer> {
  const kept = await keptReport(linkOf(link));
  if (kept) return kept;
  const [report, page] = await Promise.all([requestJson(link), requestPage(link)]);
  return page ? withPage(report, page) : report;
}

/** Others in the squad save the same fight up to this much earlier or later. In milliseconds */
const SAME_FIGHT = 3000;

function millisecondsOf(text: string): number {
  const [year, month, day, hour, minute, second] = (LOG_TIME.exec(text)?.[0].match(/^\d{4}|\d{2}/g) ?? []).map(Number);
  return Date.UTC(year, month - 1, day, hour, minute, second);
}

/** Finds the own log of an uploaded fight, by the time in the link. */
export function findByLink(logs: LocalLog[], link: string): LocalLog | undefined {
  const time = timeOfLink(link);
  if (!time) return undefined;
  const distanceTo = (log: LocalLog) => Math.abs(millisecondsOf(log.path) - millisecondsOf(time));
  return logs.find((log) => log.path.includes(time)) ?? logs.filter((log) => distanceTo(log) <= SAME_FIGHT).sort((a, b) => distanceTo(a) - distanceTo(b))[0];
}

export function timeOfLink(link: string): string | undefined {
  return LOG_TIME.exec(link)?.[0];
}
