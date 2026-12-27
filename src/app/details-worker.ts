/* Reads one log after the other for the list of logs, only to say which mode each one is and how long it took */
import { readLog } from "../evtc/reader.ts";
import { collectEvents } from "../replay/build/events.ts";
import { modeOf, type Mode } from "../replay/mode.ts";

export interface LogDetail {
  /** Undefined if the fight has no modes */
  mode: Mode | undefined;
  /** In milliseconds, like the timeline of the replay */
  length: number;
}

/** Undefined if the log cannot be read */
export type DetailAnswer = LogDetail | undefined;

self.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
  let detail: DetailAnswer;
  try {
    const log = readLog(data);
    const events = collectEvents(log);
    detail = { mode: modeOf(log, events), length: Math.max(0, events.end) };
  } catch {
    /* then there is neither */
  }
  self.postMessage(detail);
};
