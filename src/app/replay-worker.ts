import { readLog } from "../evtc/reader.ts";
import { buildReplay } from "../replay/build/build.ts";
import type { Replay } from "../replay/model.ts";
import { buildReportReplay } from "../report/build.ts";
import { isReport, readReport } from "../report/format.ts";
import { keepReport } from "./report-cache.ts";

export interface WorkerRequest {
  buffer: ArrayBuffer;
  /** The link of a report that is kept in the browser once it was read */
  keepAs?: string;
}

export type WorkerAnswer = { replay: Replay } | { error: string };

self.onmessage = async ({ data: { buffer, keepAs } }: MessageEvent<WorkerRequest>) => {
  try {
    const replay = isReport(buffer) ? buildReportReplay(readReport(buffer)) : buildReplay(readLog(buffer));
    self.postMessage({ replay } satisfies WorkerAnswer);
    /* only after that, so that nobody waits for it, and only what could be read */
    if (keepAs) await keepReport(keepAs, buffer);
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) } satisfies WorkerAnswer);
  }
  self.close();
};
