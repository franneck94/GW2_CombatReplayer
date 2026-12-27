/* Reads one log after the other for the list of logs, only to say which mode each one is */
import { readLog } from "../evtc/reader.ts";
import { modeOf, type Mode } from "../replay/mode.ts";

export interface ModeAnswer {
  /** Undefined if the fight has no modes or the log cannot be read */
  mode: Mode | undefined;
}

self.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
  let mode: Mode | undefined;
  try {
    mode = modeOf(readLog(data));
  } catch {
    /* then there is no badge */
  }
  self.postMessage({ mode } satisfies ModeAnswer);
};
