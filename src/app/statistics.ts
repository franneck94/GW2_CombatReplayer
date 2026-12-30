/* Adds up what was read from the logs, for the players, the guilds, the encounters and the specializations */
import type { KnownDetail } from "./details.ts";

export interface StatisticsLog {
  bossName: string;
  detail: KnownDetail;
}

function entry<K, V>(map: Map<K, V>, key: K, create: () => V): V {
  let value = map.get(key);
  if (value === undefined) map.set(key, (value = create()));
  return value;
}

export function playersOf(logs: StatisticsLog[]) {
  const players = new Map<string, { account: string; logs: number; characters: Set<string> }>();
  for (const { detail } of logs) {
    for (const { account, name } of detail.players) {
      if (!account) continue;
      const player = entry(players, account, () => ({ account, logs: 0, characters: new Set<string>() }));
      player.logs++;
      player.characters.add(name);
    }
  }
  return [...players.values()];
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
