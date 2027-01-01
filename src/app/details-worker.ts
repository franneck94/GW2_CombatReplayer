/* Reads one log after the other for the list of logs, to say which mode each one is, how long it took, whether it was a kill and who was in it */
import { readLog, type RawLog } from "../evtc/reader.ts";
import { StateChange } from "../evtc/statechange.ts";
import { aliasesOf, buyersOf } from "../hud/names.ts";
import { generationAt } from "../replay/boons.ts";
import { assembleReplay } from "../replay/build/build.ts";
import type { Actor } from "../replay/model.ts";
import { damageAt, perSecond } from "../replay/damage.ts";
import { collectEvents } from "../replay/build/events.ts";
import { modeOf, type Mode } from "../replay/mode.ts";
import { bossHealthAt } from "../replay/tracks.ts";

export interface LogPlayer {
  name: string;
  account: string;
  subgroup: number;
  profession: string;
  /** The name of the elite specialization, or of the profession */
  spec: string;
  /** The id of the guild as the API of the game writes it, empty without one */
  guild: string;
  /** The Quickness or Alacrity given to the own subgroup, whichever is more, in percent */
  boons: number;
  isHealer: boolean;
}

export interface LogDetail {
  /** Undefined if the fight has no modes */
  mode: Mode | undefined;
  /** In milliseconds, like the timeline of the replay */
  length: number;
  isKill: boolean;
  /** In seconds since 1970, 0 if the log does not tell */
  startedAt: number;
  gameBuild: number;
  /** The name of the class in Elite Insights, empty for an unknown one */
  encounter: string;
  bossId: number;
  /** What the boss had left at the end, in percent. Undefined without a boss */
  bossHealth?: number;
  /** Of the player who recorded the log, with the damage per second against the bosses */
  own?: {
    account: string;
    spec: string;
    profession: string;
    dps: number;
    /** Like `LogPlayer.boons` */
    boons: number;
    /** The buff of those `boons`, undefined if none was given */
    boon?: number;
    /** How often hit or chosen by a mechanic, undefined if the fight has none */
    mechanics?: number;
  };
}

/** By account, the guild that each player represented */
function guildsOf(log: RawLog): Map<string, string> {
  const accounts = new Map(log.agents.filter((agent) => agent.account).map((agent) => [agent.address, agent.account]));
  const guilds = new Map<string, string>();
  for (const event of log.events) {
    if (event.stateChange !== StateChange.Guild) continue;
    const account = accounts.get(event.source);
    if (account) guilds.set(account, guildId(event.guid(16)));
  }
  return guilds;
}

/** The first three parts of a GUID are stored with their bytes the other way round. */
export function guildId(hex: string): string {
  if (/^0*$/.test(hex)) return "";
  const reversed = (part: string) => part.match(/../g)!.reverse().join("");
  return [reversed(hex.slice(0, 8)), reversed(hex.slice(8, 12)), reversed(hex.slice(12, 16)), hex.slice(16, 20), hex.slice(20)].join("-");
}

/** Undefined if the log cannot be read */
export type DetailAnswer = (LogDetail & { players: LogPlayer[] }) | undefined;

/* the tests import this file outside of a worker */
if (typeof self !== "undefined") self.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
  let detail: DetailAnswer;
  try {
    const log = readLog(data);
    const events = collectEvents(log);
    const mode = modeOf(log, events);
    /* the whole replay, as whether it was a kill is up to the bosses and their rules */
    const replay = assembleReplay(events, log);
    const aliases = aliasesOf(replay.actors);
    const buyers = buyersOf(replay.actors);
    const guilds = guildsOf(log);
    const healers = new Set(log.agents.filter((agent) => agent.healing > 0).map((agent) => agent.account));
    /* the boon that was given the most to the own subgroup */
    const boonOf = ({ id, subgroup }: Actor) =>
      (replay.boons ?? [])
        .filter((sum) => sum.player === id && sum.group === subgroup)
        .map((sum) => ({ buff: sum.buff, share: generationAt(sum, replay.end) * 100 }))
        .sort((a, b) => b.share - a.share)[0];
    const players = replay.actors
      .filter((actor) => actor.kind === "player" && actor.side !== "enemy")
      .map((actor) => {
        const { id, name, subgroup, profession, spec } = actor;
        const account = actor.account.replace(/^:/, "");
        const who = buyers.has(id) ? { name: aliases.get(id)!, account: "", guild: "" } : { name, account, guild: guilds.get(account) ?? "" };
        return { ...who, subgroup, profession, spec, boons: boonOf(actor)?.share ?? 0, isHealer: healers.has(account) };
      })
      .sort((a, b) => a.subgroup - b.subgroup || a.spec.localeCompare(b.spec) || a.name.localeCompare(b.name));
    const recorder = replay.actors.find((actor) => actor.isRecorder);
    const damage = replay.damage.find((sum) => sum.player === recorder?.id);
    /* amounts like CC are not something that happens to a player */
    const counted = replay.mechanics?.filter((mechanic) => !mechanic.isAmount) ?? [];
    const most = recorder && boonOf(recorder);
    const own = recorder
      ? {
          account: recorder.account.replace(/^:/, ""),
          spec: recorder.spec,
          profession: recorder.profession,
          dps: damage ? Math.round(perSecond(damageAt(damage, replay.end, "boss"), replay.end)) : 0,
          boons: most?.share ?? 0,
          boon: most?.share ? most.buff : undefined,
          mechanics: counted.length ? counted.reduce((sum, { events }) => sum + events.filter((event) => event.player === recorder.id).length, 0) : undefined,
        }
      : undefined;
    detail = { mode, length: Math.max(0, replay.end), isKill: replay.isSuccess, startedAt: replay.startedAt, gameBuild: replay.gameBuild, encounter: replay.encounter, bossId: replay.bossId, bossHealth: bossHealthAt(replay, replay.end), own, players };
  } catch {
    /* then there is neither */
  }
  self.postMessage(detail);
};
