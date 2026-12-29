/* Reads a log for the page with its flames. Who gets which one is up to the rules, which that page loads. */
import { readLog } from "../evtc/reader.ts";
import { describeFight, type FlameFight } from "../flames/fight.ts";
import { buildFight } from "../replay/build/build.ts";
import { modeOf } from "../replay/mode.ts";

export type FlamesAnswer = { fight: FlameFight } | { error: string };

self.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
  try {
    const log = readLog(data);
    self.postMessage({ fight: describeFight(buildFight(log), modeOf(log)) } satisfies FlamesAnswer);
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) } satisfies FlamesAnswer);
  }
  self.close();
};
