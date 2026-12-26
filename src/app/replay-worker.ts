import { readLog } from "../evtc/reader.ts";
import { buildReplay } from "../replay/build/build.ts";
import type { Replay } from "../replay/model.ts";
import { buildReportReplay } from "../report/build.ts";
import { isReport, readReport } from "../report/format.ts";

export type WorkerAnswer = { replay: Replay } | { error: string };

self.onmessage = (event: MessageEvent<ArrayBuffer>) => {
  let answer: WorkerAnswer;
  try {
    answer = { replay: isReport(event.data) ? buildReportReplay(readReport(event.data)) : buildReplay(readLog(event.data)) };
  } catch (error) {
    answer = { error: error instanceof Error ? error.message : String(error) };
  }
  self.postMessage(answer);
};
