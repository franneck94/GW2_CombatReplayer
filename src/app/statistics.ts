/* Adds up what was read from the logs, for the players, the guilds, the encounters and the specializations */
import type { KnownDetail } from "./details.ts";
import type { BoonStatisticsExport } from "./boon-statistics-export.ts";
import { GROUP_BOONS } from "../replay/boons.ts";

export type { BoonStatisticsExport } from "./boon-statistics-export.ts";

/** Who gave less than this did not play for the boons, in percent */
export const BOON_ROLE = 10;

export interface StatisticsLog {
  bossName: string;
  /** Of the file, to open it */
  path?: string;
  /** When it was recorded */
  date?: Date;
  detail: KnownDetail;
}

function entry<K, V>(map: Map<K, V>, key: K, create: () => V): V {
  let value = map.get(key);
  if (value === undefined) map.set(key, (value = create()));
  return value;
}

/** A fight in which a player gave Quickness or Alacrity */
export interface BoonFight {
  /** Like `LogPlayer.boons` */
  boons: number;
  boon: number;
  length: number;
  isHealer: boolean;
}

export interface BoonUptime {
  logs: number;
  uptime: number | undefined;
}

/** By account and then by fight. Kept apart from the logs, so that it stays when they are deleted. */
export type BoonRecords = Map<string, Map<string, BoonFight>>;

/**
 * Adds the boon players of a log to their records and returns the accounts whose record changed.
 * A fight that is read again does not count twice. `file` tells apart the fights of logs without a time.
 */
export function recordBoons(records: BoonRecords, { bossId, startedAt, length, players }: KnownDetail, file: string): string[] {
  const fight = `${bossId}|${startedAt || file}`;
  const changed: string[] = [];
  for (const { account, boons, boonShare, boon, isHealer } of players) {
    if (!account) continue;
    let fights = records.get(account);
    if (boonShare < BOON_ROLE || boon === undefined) {
      if (fights?.delete(fight)) changed.push(account);
      continue;
    }
    if (!fights) records.set(account, (fights = new Map<string, BoonFight>()));
    const known = fights.get(fight);
    if (known?.boons === boons && known.boon === boon && known.isHealer === isHealer && known.length === length) continue;
    fights.set(fight, { boons, boon, length, isHealer });
    changed.push(account);
  }
  return changed;
}

/** The average over the time of the fights, so that short tries count less */
function uptimeOf(fights: BoonFight[]) {
  const time = fights.reduce((sum, { length }) => sum + length, 0);
  const given = fights.reduce((sum, { boons, length }) => sum + boons * length, 0);
  return { logs: fights.length, uptime: time ? given / time / 100 : undefined };
}

function uptimeFor(fights: BoonFight[], boon: number, isHealer: boolean): BoonUptime {
  return uptimeOf(fights.filter((fight) => fight.boon === boon && fight.isHealer === isHealer));
}

/** A versioned, account-keyed snapshot for importing player boon statistics elsewhere. */
export function boonStatisticsSnapshot(records: BoonRecords, exportedAt = new Date()): BoonStatisticsExport {
  return {
    schemaVersion: 1,
    exportedAt: exportedAt.toISOString(),
    players: [...records]
      .toSorted(([left], [right]) => left.localeCompare(right))
      .map(([account, recordsForPlayer]) => {
        const fights = [...recordsForPlayer.values()];
        const metric = (boon: number, isHealer: boolean) => {
          const value = uptimeFor(fights, boon, isHealer);
          return { logs: value.logs, uptime: value.uptime ?? null };
        };
        return {
          account,
          quicknessDps: metric(GROUP_BOONS[0].buff, false),
          quicknessHeal: metric(GROUP_BOONS[0].buff, true),
          alacrityDps: metric(GROUP_BOONS[1].buff, false),
          alacrityHeal: metric(GROUP_BOONS[1].buff, true),
        };
      }),
  };
}

export function playersOf(logs: StatisticsLog[], records: BoonRecords) {
  /* who recorded any of the logs, also with other accounts */
  const recorders = new Set(logs.map(({ detail }) => detail.own?.account));
  const players = new Map<string, { account: string; logs: number; characters: Set<string> }>();
  for (const { detail } of logs) {
    for (const { account, name } of detail.players) {
      if (!account) continue;
      const player = entry(players, account, () => ({ account, logs: 0, characters: new Set<string>() }));
      player.logs++;
      player.characters.add(name);
    }
  }
  return [...players.values()].map((player) => {
    const fights = [...(records.get(player.account)?.values() ?? [])];
    const ofRole = (isHealer: boolean) => GROUP_BOONS.map(({ buff }) => ({ boon: buff, ...uptimeFor(fights, buff, isHealer) }));
    const boonDps = ofRole(false);
    const boonHeal = ofRole(true);
    return { ...player, boonDps, boonHeal, isOwn: recorders.has(player.account) };
  });
}

/** The guild with the id "" are those without one. */
export function guildsOf(logs: StatisticsLog[]) {
  const guilds = new Map<string, { id: string; logs: number; players: Set<string>; characters: Set<string> }>();
  for (const { detail } of logs) {
    const present = new Set<string>();
    for (const { account, name, guild } of detail.players) {
      if (!account) continue;
      const found = entry(guilds, guild, () => ({ id: guild, logs: 0, players: new Set<string>(), characters: new Set<string>() }));
      found.players.add(account);
      found.characters.add(name);
      present.add(guild);
    }
    for (const id of present) guilds.get(id)!.logs++;
  }
  return [...guilds.values()];
}

export function encountersOf(logs: StatisticsLog[]) {
  const encounters = new Map<string, { name: string; successes: number; successTime: number; failures: number; failureTime: number }>();
  for (const { bossName, detail } of logs) {
    const encounter = entry(encounters, bossName, () => ({ name: bossName, successes: 0, successTime: 0, failures: 0, failureTime: 0 }));
    if (detail.isKill) {
      encounter.successes++;
      encounter.successTime += detail.length;
    } else {
      encounter.failures++;
      encounter.failureTime += detail.length;
    }
  }
  return [...encounters.values()];
}

/** As the patches are dated, in the time of this computer */
export const dayOf = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/**
 * Kills and failures by balance patch, from the patch of the oldest log to that of the newest, also those without logs.
 * `patches` are the first day and the name of each, the oldest one first.
 */
export function patchesOf(logs: StatisticsLog[], patches: string[][]) {
  const counts = patches.map(([, name]) => ({ name, kills: 0, failures: 0 }));
  for (const { date, detail } of logs) {
    if (!date) continue;
    const day = dayOf(date);
    const patch = counts[patches.findLastIndex(([from]) => from <= day)];
    if (patch) patch[detail.isKill ? "kills" : "failures"]++;
  }
  const has = ({ kills, failures }: (typeof counts)[number]) => kills + failures > 0;
  const first = counts.findIndex(has);
  return first < 0 ? [] : counts.slice(first, counts.findLastIndex(has) + 1);
}

/** `logs` counts each time a specialization was played, so several per log */
export function specializationsOf(logs: StatisticsLog[]) {
  const specs = new Map<string, { spec: string; profession: string; logs: number; players: Set<string> }>();
  for (const { detail } of logs) {
    for (const { spec, profession, account } of detail.players) {
      const found = entry(specs, spec, () => ({ spec, profession, logs: 0, players: new Set<string>() }));
      found.logs++;
      if (account) found.players.add(account);
    }
  }
  return [...specs.values()];
}

/** The times are those of the kills, in milliseconds, undefined without any */
export function durationsOf(logs: StatisticsLog[]) {
  const sorted = (isKill: boolean) => logs.filter(({ detail }) => detail.isKill === isKill).map(({ detail }) => detail.length).sort((a, b) => a - b);
  const median = (values: number[]) => (values.length ? (values[(values.length - 1) >> 1] + values[values.length >> 1]) / 2 : undefined);
  const [kills, failures] = [sorted(true), sorted(false)];
  const average = kills.length ? kills.reduce((sum, length) => sum + length, 0) / kills.length : undefined;
  return { kills: kills.length, failures: failures.length, best: kills[0], median: median(kills), average };
}

/** What a box plot shows, undefined without values */
export function boxOf(values: number[]) {
  if (values.length === 0) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  /* between the two nearest values */
  const at = (share: number) => {
    const place = share * (sorted.length - 1);
    const below = Math.floor(place);
    return sorted[below] + (sorted[Math.ceil(place)] - sorted[below]) * (place - below);
  };
  return { min: sorted[0], q1: at(0.25), median: at(0.5), q3: at(0.75), max: sorted.at(-1)! };
}

/** What the recording player played, by specialization: in how many logs, and the damage per second in the kills */
export function ownSpecsOf(logs: StatisticsLog[]) {
  const specs = new Map<string, { spec: string; profession: string; logs: number; dps: number[] }>();
  for (const { detail } of logs) {
    if (!detail.own) continue;
    const { spec, profession, dps } = detail.own;
    const found = entry(specs, spec, () => ({ spec, profession, logs: 0, dps: [] as number[] }));
    found.logs++;
    if (detail.isKill) found.dps.push(dps);
  }
  return [...specs.values()];
}

/** With fewer kills to compare with, there is no grade */
const GRADED_KILLS = 5;
export interface Standing {
  /** The fastest kill of this boss in this mode */
  isFastest?: boolean;
  /** The most damage per second of the kills of this boss in this mode with this specialization, supports apart by their boon */
  isMostDps?: boolean;
  /** The same with any specialization */
  isMostDpsOfAll?: boolean;
  isPatchMostDpsOfAll?: boolean;
  /** The same among the kills since the current patch */
  isPatchFastest?: boolean;
  isPatchMostDps?: boolean;
  /** The buff that was given, if `isMostDps` and `isPatchMostDps` are those of a support */
  support?: number;
  /** Among the own kills that compare, the share that is at least this good, from 0 to 1 */
  grades: { name: "DPS" | "Boons" | "Mechanics"; share: number; kills: number }[];
}

/** Records and grades of the kills, compared only with the other logs that are given. `patchStart` is the first day of the current patch. */
export function standingsOf(logs: StatisticsLog[], patchStart: string): Map<StatisticsLog, Standing> {
  const kills = logs.filter(({ detail }) => detail.isKill);
  const standings = new Map(kills.map((log) => [log, { grades: [] } as Standing]));
  /* `valueOf` is higher for better, undefined to leave a log out. `use` gets how many are better. */
  const rank = (keyOf: (log: StatisticsLog) => string | undefined, valueOf: (log: StatisticsLog) => number | undefined, use: (standing: Standing, better: number, count: number) => void) => {
    const groups = new Map<string, [StatisticsLog, number][]>();
    for (const log of kills) {
      const [key, value] = [keyOf(log), valueOf(log)];
      if (key !== undefined && value !== undefined) entry(groups, key, (): [StatisticsLog, number][] => []).push([log, value]);
    }
    for (const group of groups.values()) {
      const values = group.map(([, value]) => value).sort((a, b) => b - a);
      for (const [log, value] of group) use(standings.get(log)!, values.indexOf(value), values.length);
    }
  };
  const boss = ({ bossName, detail }: StatisticsLog) => `${bossName}|${detail.mode}`;
  const spec = (log: StatisticsLog) => (log.detail.own ? `${boss(log)}|${log.detail.own.spec}` : undefined);
  const grade = (name: Standing["grades"][number]["name"]) => (standing: Standing, better: number, count: number) => {
    if (count >= GRADED_KILLS) standing.grades.push({ name, share: (better + 1) / count, kills: count });
  };
  const supportOf = ({ detail: { own } }: StatisticsLog) => (own && own.boons >= BOON_ROLE ? own.boon : undefined);
  const role = (log: StatisticsLog) => (log.detail.own ? `${spec(log)}|${supportOf(log) ?? ""}` : undefined);
  for (const [log, standing] of standings) if (supportOf(log) !== undefined) standing.support = supportOf(log);
  /* the only kill is not a record */
  rank(boss, ({ detail }) => -detail.length, (standing, better, count) => (standing.isFastest = better === 0 && count > 1));
  rank(role, ({ detail }) => detail.own?.dps, (standing, better, count) => (standing.isMostDps = better === 0 && count > 1));
  const inPatch = (keyOf: typeof spec) => (log: StatisticsLog) => (log.date && dayOf(log.date) >= patchStart ? keyOf(log) : undefined);
  rank(inPatch(boss), ({ detail }) => -detail.length, (standing, better, count) => (standing.isPatchFastest = better === 0 && count > 1));
  rank(inPatch(role), ({ detail }) => detail.own?.dps, (standing, better, count) => (standing.isPatchMostDps = better === 0 && count > 1));
  rank(boss, ({ detail }) => detail.own?.dps, (standing, better, count) => (standing.isMostDpsOfAll = better === 0 && count > 1));
  rank(inPatch(boss), ({ detail }) => detail.own?.dps, (standing, better, count) => (standing.isPatchMostDpsOfAll = better === 0 && count > 1));
  rank(spec, ({ detail }) => detail.own?.dps, grade("DPS"));
  rank(spec, ({ detail }) => (detail.own && detail.own.boons >= BOON_ROLE ? detail.own.boons : undefined), grade("Boons"));
  rank(boss, ({ detail }) => (detail.own?.mechanics === undefined ? undefined : -detail.own.mechanics), grade("Mechanics"));
  return standings;
}
