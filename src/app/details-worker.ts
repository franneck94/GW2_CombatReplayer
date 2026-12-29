/* Reads one log after the other for the list of logs, to say which mode each one is, how long it took, whether it was a kill and who was in it */
import { readLog } from "../evtc/reader.ts";
import { aliasesOf, buyersOf } from "../hud/names.ts";
import { assembleReplay } from "../replay/build/build.ts";
import { collectEvents } from "../replay/build/events.ts";
import { modeOf, type Mode } from "../replay/mode.ts";

export interface LogPlayer {
  name: string;
  account: string;
  subgroup: number;
  profession: string;
  /** The name of the elite specialization, or of the profession */
  spec: string;
}

export interface LogDetail {
  /** Undefined if the fight has no modes */
  mode: Mode | undefined;
  /** In milliseconds, like the timeline of the replay */
  length: number;
  isKill: boolean;
}

/** Undefined if the log cannot be read. The players are not kept in the browser, as they would fill its storage. */
export type DetailAnswer = (LogDetail & { players: LogPlayer[] }) | undefined;

self.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
  let detail: DetailAnswer;
  try {
    const log = readLog(data);
    const events = collectEvents(log);
    const mode = modeOf(log, events);
    /* the whole replay, as whether it was a kill is up to the bosses and their rules */
    const replay = assembleReplay(events, log);
    const aliases = aliasesOf(replay.actors);
    const buyers = buyersOf(replay.actors);
    const players = replay.actors
      .filter((actor) => actor.kind === "player" && actor.side !== "enemy")
      .map(({ id, name, account, subgroup, profession, spec }) => ({ ...(buyers.has(id) ? { name: aliases.get(id)!, account: "" } : { name, account }), subgroup, profession, spec }))
      .sort((a, b) => a.subgroup - b.subgroup || a.spec.localeCompare(b.spec) || a.name.localeCompare(b.name));
    detail = { mode, length: Math.max(0, replay.end), isKill: replay.isSuccess, players };
  } catch {
    /* then there is neither */
  }
  self.postMessage(detail);
};
