import { readLog } from "../evtc/reader.ts";
import { buildReplay } from "../replay/build/build.ts";
import type { Replay } from "../replay/model.ts";

export type WorkerAnswer = { replay: Replay } | { error: string };

self.onmessage = (event: MessageEvent<ArrayBuffer>) => {
  let answer: WorkerAnswer;
  try {
    answer = { replay: buildReplay(readLog(event.data)) };
  } catch (error) {
    answer = { error: error instanceof Error ? error.message : String(error) };
  }
  self.postMessage(answer);
};
