/* Reads one log after the other for the list of logs, to say which mode each one is, how long it took and whether it was a kill */
import { readLog } from "../evtc/reader.ts";
import { assembleReplay } from "../replay/build/build.ts";
import { collectEvents } from "../replay/build/events.ts";
import { modeOf, type Mode } from "../replay/mode.ts";

export interface LogDetail {
  /** Undefined if the fight has no modes */
  mode: Mode | undefined;
  /** In milliseconds, like the timeline of the replay */
  length: number;
  isKill: boolean;
}

/** Undefined if the log cannot be read */
export type DetailAnswer = LogDetail | undefined;

self.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
  let detail: DetailAnswer;
  try {
    const log = readLog(data);
    const events = collectEvents(log);
    const mode = modeOf(log, events);
    /* the whole replay, as whether it was a kill is up to the bosses and their rules */
    const replay = assembleReplay(events, log);
    detail = { mode, length: Math.max(0, replay.end), isKill: replay.isSuccess };
  } catch {
    /* then there is neither */
  }
  self.postMessage(detail);
};
