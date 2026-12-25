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

/** Finds the own log that somebody uploaded, by the time in the link. */
export function findByLink(logs: LocalLog[], link: string): LocalLog | undefined {
  const time = LOG_TIME.exec(link)?.[0];
  return time ? logs.find((log) => log.path.includes(time)) : undefined;
}

export function timeOfLink(link: string): string | undefined {
  return LOG_TIME.exec(link)?.[0];
}
