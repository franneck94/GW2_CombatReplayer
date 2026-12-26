import type { Replay } from "../replay/model.ts";
import type { WorkerAnswer } from "./replay-worker.ts";

export interface LocalLog {
  path: string;
  size: number;
  modified: number;
}

export interface LogFolder {
  folder: string;
  defaultFolder: string;
  /** Undefined if the folder cannot be read */
  logs?: LocalLog[];
}

/** The names of logs are the time when they ended, like 20261225-002826. Links to dps.report and Wingman also have it. */
const LOG_TIME = /\d{8}-\d{6}/;

export function parseLog(buffer: ArrayBuffer): Promise<Replay> {
  const worker = new Worker(new URL("./replay-worker.ts", import.meta.url), { type: "module" });
  return new Promise<Replay>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<WorkerAnswer>) => ("replay" in data ? resolve(data.replay) : reject(new Error(data.error)));
    worker.onerror = (event) => reject(new Error(event.message || "The log could not be read."));
    worker.postMessage(buffer, [buffer]);
  }).finally(() => worker.terminate());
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
  const response = await fetch("api/logs", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ folder }) });
  const answer = (await response.json()) as LogFolder & { error?: string };
  if (!response.ok) throw new Error(answer.error);
  return answer;
}

export async function downloadLocalLog(path: string): Promise<ArrayBuffer> {
  const response = await fetch(`api/logs/${path.split("/").map(encodeURIComponent).join("/")}`);
  if (!response.ok) throw new Error("The log is not there anymore.");
  return response.arrayBuffer();
}

/** A log that somebody uploaded, as the report that the website made of it */
export interface ReportLink {
  website: "Wingman" | "dps.report";
  /** The last part of the link */
  id: string;
}

const REPORT_LINKS: { website: ReportLink["website"]; link: RegExp; addresses: (id: string) => string[] }[] = [
  {
    website: "Wingman",
    link: /gw2wingman\.nevermindcreations\.de\/(?:[\w-]+\/)*log(?:Content)?\/([\w-]+)/i,
    addresses: (id) => [`https://gw2wingman.nevermindcreations.de/api/getFullJson/${id}`],
  },
  {
    website: "dps.report",
    link: /dps\.report\/([\w-]+-\d{8}-\d{6}\w*)/i,
    /* the second one is for those who cannot reach the first */
    addresses: (id) => ["https://dps.report", "https://b.dps.report"].map((host) => `${host}/getJson?permalink=${id}`),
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

/** Both websites allow other pages to load their reports. */
export async function downloadReport({ website, id }: ReportLink): Promise<ArrayBuffer> {
  const { addresses } = REPORT_LINKS.find((entry) => entry.website === website)!;
  for (const address of addresses(id)) {
    let response: Response;
    try {
      response = await fetch(address, { referrerPolicy: "no-referrer" });
    } catch {
      continue;
    }
    if (response.ok) return response.arrayBuffer();
    throw new Error(response.status === 403 || response.status === 404 ? `${website} does not have this log, or it is private.` : `${website} could not make the report (error ${response.status}). Try it again later.`);
  }
  throw new Error(`${website} cannot be reached.`);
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
