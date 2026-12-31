/*
 * What the flames have to know about a fight, from the log itself. It follows how gw2analytics reads the reports of Elite Insights,
 * so that the same rules fit. It runs in a worker, so there are only plain objects in the result.
 */
import { buffs } from "../data/index.ts";
import type { EncounterContext } from "../encounters/types.ts";
import { timesWith, type TimeSpan } from "../encounters/tools.ts";
import { aliasesOf, buyersOf } from "../hud/names.ts";
import { generationAt } from "../replay/boons.ts";
import { ownerOf } from "../replay/build/agents.ts";
import { damageAt } from "../replay/damage.ts";
import type { Mode } from "../replay/mode.ts";
import { DefianceState, HitKind, LifeState, type Actor, type Mechanic, type Phase } from "../replay/model.ts";
import { positionAt } from "../replay/tracks.ts";
import type { RulePlayer } from "./domain.ts";
import { backTooEarly, caughtByEcho, COUNTDOWN, countMechanics } from "./mechanics.ts";

/** The role is missing, as only the rules can tell it from the rest. */
export interface FlamePlayer extends Omit<RulePlayer, "role" | "xeraEarlyReturn"> {
  id: number;
  account: string;
  /** Instead of the name, if those of others are hidden */
  alias?: string;
  /** Then the alias is always shown */
  isBuyer: boolean;
  profession: string;
  spec: string;
  /** Quickness and alacrity for the subgroup, in percent */
  quickness: number;
  alacrity: number;
  powerDps: number;
  conditionDps: number;
  cameBackEarly: boolean;
}

export interface FlameFight {
  /** The one that Elite Insights uses, as some fights have several */
  bossId: number;
  name: string;
  mode: Mode | undefined;
  isSuccess: boolean;
  /** In milliseconds */
  length: number;
  /** In seconds since 1970 */
  startedAt: number;
  players: FlamePlayer[];
  /** Those of the Mechanics tab of the replay */
  mechanics: Mechanic[];
}

const BOSS_IDS: Record<string, number | undefined> = { TwinLargos: 21105, Qadim: 20934, ConjuredAmalgamate: 43974, TwistedCastle: 16247 };

const [QUICKNESS, ALACRITY] = [1187, 30328];
const BOONS: Record<string, number> = {
  might: 740, fury: 725, quickness: QUICKNESS, alacrity: ALACRITY, protection: 717, resolution: 873,
  regeneration: 718, vigor: 726, swiftness: 719, stability: 1122, aegis: 743, resistance: 26980,
};
const RESURRECT = 1066;
const WRIT = /^Writ of Masterful (?:Strength|Malice|Accuracy)$/;
/** Of the health in percent, above it the writs work */
const WRIT_HEALTH = 90;
/** What is left when food or a utility has run out */
const RUN_OUT = ["Malnourished", "Diminished"];
const CONSUMABLES = new Set(["Nourishment", "Enhancement", "OtherConsumable"]);

/** Also food and utilities that are too new to have a name here */
function findConsumables({ events: { buffCategories }, replay }: EncounterContext): Set<number> {
  const ids = new Set(replay.actors.flatMap((actor) => actor.buffs.map(({ buff }) => buff)));
  const isKnown = (id: number, ...classes: string[]) => classes.includes(buffs[id]?.class ?? "");
  const kinds = new Set([...ids].filter((id) => isKnown(id, "Nourishment", "Enhancement")).map((id) => buffCategories?.get(id)));
  kinds.delete(undefined);
  return new Set([...ids].filter((id) => (isKnown(id, ...CONSUMABLES) && !RUN_OUT.includes(buffs[id]!.name)) || (!buffs[id] && kinds.has(buffCategories?.get(id)))));
}
/** Those outside of the squad have higher numbers. */
const MAX_SUBGROUP = 50;

/** Adds up a value over a part of the fight, from each of its times to the next one */
function sumOver({ times }: { times: ArrayLike<number> }, { start, end }: TimeSpan, valueOf: (index: number) => number, before = 0): number {
  let sum = before * Math.max(0, Math.min(end, times[0] ?? end) - start);
  for (let index = 0; index < times.length; index++) sum += valueOf(index) * Math.max(0, Math.min(end, times[index + 1] ?? end) - Math.max(start, times[index]));
  return sum;
}

/** In percent of the time, or the average number of stacks if they make it stronger */
function uptimes(player: Actor, spans: TimeSpan[]): Record<string, number> {
  return Object.fromEntries(
    Object.entries(BOONS).map(([name, buff]) => {
      const track = player.buffs.find((entry) => entry.buff === buff);
      if (!track) return [name, 0];
      const valueOf = (index: number) => (buffs[buff]?.stacking ? track.stacks[index] : track.stacks[index] > 0 ? 100 : 0);
      const parts = spans.map((span) => sumOver(track, span, valueOf) / Math.max(1, span.end - span.start));
      return [name, parts.reduce((sum, part) => sum + part, 0) / parts.length];
    }),
  );
}

const MAIN_PHASE = /^(?:Phase \d+|Mainfight)$/;

/** The phases that count for boons, without those between them. Undefined if that is the whole fight. */
function mainPhases(phases: Phase[], encounter: string): Phase[] | undefined {
  const isMain = encounter === "Dhuum" ? ({ name }: Phase) => name === "Dhuum Fight" : ({ name }: Phase) => MAIN_PHASE.test(name);
  const mains = phases.filter(isMain);
  return mains.length > 0 && mains.length < phases.length ? mains : undefined;
}

const changesTo = ({ life }: Actor, state: number, end: number) => [...life.times].filter((time, index) => life.values[index] === state && time > 0 && time <= end);

/** The attack of a defiance bar begins before it can be broken. */
const BAR_BUILDUP = 2000;

/** When the boss had a defiance bar that could be broken */
function defianceSpans({ replay }: EncounterContext, last: number): TimeSpan[] {
  const boss = replay.actors[replay.bosses[0]];
  if (!boss) return [];
  const { times, values } = boss.defianceState;
  return [...times]
    .map((start, index) => ({ start, end: Math.min(last, times[index + 1] ?? last), state: values[index] }))
    .filter(({ start, end, state }) => state === DefianceState.Active && end > Math.max(0, start))
    .map(({ start, end }) => ({ start: Math.max(0, start - BAR_BUILDUP), end }));
}

/** The damage of each player on the boss by conditions and by everything else, and on some others that a rule asks for */
function sortDamage({ events, actorOf }: EncounterContext, end: number, isOther: (target: Actor) => boolean): Map<number, { power: number; condition: number; other: number }> {
  const sums = new Map<number, { power: number; condition: number; other: number }>();
  for (const { time, source, target, kind, amount, isFriend, skill } of events.hits) {
    if (time < 0 || time > end || amount <= 0 || isFriend || !source || kind === HitKind.Defiance) continue;
    const [player, victim] = [actorOf(ownerOf(source)), actorOf(target)];
    if (player?.kind !== "player" || !victim) continue;
    const sum = sums.get(player.id) ?? { power: 0, condition: 0, other: 0 };
    sums.set(player.id, sum);
    if (victim.role === "boss") sum[buffs[skill]?.class === "Condition" ? "condition" : "power"] += amount;
    if (isOther(victim)) sum.other += amount;
  }
  return sums;
}

const BRUTALIZE = 38199;

/** At Samarog, the one whom he holds in his last defiance bar dies on purpose. */
function prisonerOf(player: Actor, bar: TimeSpan | undefined, deaths: number[]): Pick<RulePlayer, "lastBarPrisoner" | "lastBarGgDelayMs"> {
  const grab = bar && timesWith(player, BRUTALIZE).find(({ start }) => start >= bar.start && start <= bar.end);
  if (!grab) return { lastBarPrisoner: false };
  const death = deaths.find((time) => time >= grab.start);
  return { lastBarPrisoner: true, lastBarGgDelayMs: death === undefined ? undefined : death - grab.start };
}

const TROUBADOUR = "Troubadour";
/** With Tale of the August Queen their subgroup loses the countdown of Cairn, so most of the fight they do not have it. */
const MAX_COUNTDOWN = 0.75;

/** The subgroups that kept the countdown of Cairn */
function groupsWithCountdown(players: Actor[], end: number): Set<number> {
  const parts = players.flatMap(({ buffs: tracks, subgroup }) => {
    const track = tracks.find(({ buff }) => buff === COUNTDOWN);
    return track ? [{ subgroup, part: sumOver(track, { start: 0, end }, (index) => (track.stacks[index] > 0 ? 1 : 0)) / end }] : [];
  });
  return new Set(parts.map(({ subgroup }) => subgroup).filter((group) => {
    const own = parts.filter(({ subgroup }) => subgroup === group);
    return own.reduce((sum, { part }) => sum + part, 0) / own.length > MAX_COUNTDOWN;
  }));
}

/** How far a player was from the commander on average, in inches */
function distanceTo(player: Actor, commander: Actor, end: number): number {
  const [own, other] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
  let [sum, count] = [0, 0];
  for (let time = 0; time <= end; time += 1000) {
    if (!positionAt(player.path, time, own) || !positionAt(commander.path, time, other)) continue;
    sum += Math.hypot(own.x - other.x, own.y - other.y);
    count++;
  }
  return count > 0 ? sum / count : 0;
}

/** Qadim's big adds: the hydra, the destroyer and the two wyverns */
const QADIM_ADDS = new Set([21285, 21073, 20997, 21183]);
/** Who does less than this part of the best one to them was kiting. */
const KITER_PART = 0.02;

/** Those who kept something away from the squad */
function kiters(context: EncounterContext, players: Actor[], damage: ReturnType<typeof sortDamage>, dpsOf: (player: Actor) => number, end: number): Map<number, string> {
  const { replay } = context;
  const totalOf = (player: Actor) => damageAt(replay.damage.find((sum) => sum.player === player.id)!, end, "all");
  const otherOf = (player: Actor) => damage.get(player.id)?.other ?? 0;
  if (replay.encounter === "Qadim") {
    const most = Math.max(0, ...players.map(otherOf));
    return new Map(players.filter((player) => otherOf(player) < most * KITER_PART && totalOf(player) > most * 0.01).map(({ id }) => [id, "Kiter"]));
  }
  if (replay.encounter !== "Deimos") return new Map();
  const hands = players.find((player) => totalOf(player) > 0 && otherOf(player) / totalOf(player) > 0.5);
  if (hands) return new Map([[hands.id, "Handkiter"]]);
  /* a healer does this without much damage: either the commander, or whoever was far away from them */
  const average = players.reduce((sum, player) => sum + dpsOf(player), 0) / players.length;
  const isWeak = (player: Actor) => totalOf(player) / (end / 1000) < average * 0.2;
  const commander = players.find((player) => player.isCommander);
  if (!commander) return new Map();
  const healer = isWeak(commander)
    ? commander
    : players.filter(isWeak).map((player) => ({ player, away: distanceTo(player, commander, end) })).filter(({ away }) => away > 500).sort((a, b) => b.away - a.away)[0]?.player;
  return healer ? new Map([[healer.id, "Heal Handkiter"]]) : new Map();
}

/** When the boss was dead. What happens to the players after it does not matter, as many of them give up then. */
function endOf({ events, replay, actorOf }: EncounterContext): number {
  if (!replay.isSuccess) return replay.end;
  const deaths = replay.actors.filter((actor) => actor.role === "boss").flatMap((boss) => changesTo(boss, LifeState.Dead, replay.end));
  if (deaths.length > 0) return Math.max(...deaths);
  const hits = events.hits.filter(({ amount, isFriend, target }) => amount > 0 && !isFriend && actorOf(target)?.role === "boss").map(({ time }) => time);
  return hits.length > 0 ? Math.min(replay.end, hits.reduce((last, time) => Math.max(last, time), 0)) : replay.end;
}

export function describeFight(context: EncounterContext, mode: Mode | undefined): FlameFight {
  const { events, replay } = context;
  const { encounter } = replay;
  const end = endOf(context);
  const seconds = Math.max(1, end / 1000);
  const players = replay.actors.filter((actor) => actor.kind === "player" && actor.subgroup < MAX_SUBGROUP);
  const aliases = aliasesOf(replay.actors);
  const buyers = buyersOf(replay.actors);
  const sumOf = (list: "damage" | "cc", player: Actor, target: "boss" | "all", time = end) => damageAt(replay[list].find((sum) => sum.player === player.id)!, time, target);
  /* at the Twisted Castle there is nobody to hit */
  const target = players.some((player) => sumOf("damage", player, "boss") > 0) ? "boss" : "all";
  const dpsOf = (player: Actor) => sumOf("damage", player, target) / seconds;

  const damage = sortDamage(context, end, encounter === "Qadim" ? ({ speciesId }) => QADIM_ADDS.has(speciesId) : ({ look }) => look === "bond");
  const consumables = findConsumables(context);
  const mechanics = countMechanics(context, end);
  for (const [player, name] of kiters(context, players, damage, dpsOf, end)) mechanics.push({ name, player, count: 1 });
  const mains = mainPhases(replay.phases.map((phase) => ({ ...phase, end: Math.min(phase.end, end) })), encounter);
  const bars = defianceSpans(context, end);
  const echoed = encounter === "Dhuum" ? caughtByEcho(context) : new Set<number>();
  const early = encounter === "Xera" ? backTooEarly(context) : new Set<number>();
  const kept = encounter === "Cairn" ? groupsWithCountdown(players, end) : new Set<number>();
  const deathsOf = (player: Actor) => changesTo(player, LifeState.Dead, end);
  const downsOf = (player: Actor) => changesTo(player, LifeState.Down, end);
  const wasNeeded = players.some((player) => downsOf(player).length > 0);

  return {
    bossId: BOSS_IDS[encounter] ?? replay.bossId,
    name: replay.name,
    mode,
    isSuccess: replay.isSuccess,
    length: end,
    startedAt: events.startedAt,
    mechanics: replay.mechanics ?? [],
    players: players.map((player): FlamePlayer => {
      const deaths = deathsOf(player);
      const rescues = wasNeeded ? player.casts.filter(({ skill, start }) => skill === RESURRECT && start >= 0 && start <= end) : [];
      const boonOf = (buff: number) => {
        const sum = replay.boons?.find((entry) => entry.player === player.id && entry.buff === buff);
        return sum ? generationAt(sum, end) * 100 : 0;
      };
      const eaten = player.buffs.filter(({ buff, stacks }) => consumables.has(buff) && stacks.some((count) => count > 0));
      const hasWrit = eaten.some(({ buff }) => WRIT.test(buffs[buff]?.name ?? ""));
      const { power = 0, condition = 0 } = damage.get(player.id) ?? {};
      return {
        id: player.id,
        account: player.account,
        alias: aliases.get(player.id),
        isBuyer: buyers.has(player.id),
        profession: player.profession,
        spec: player.spec,
        performance: {
          accountName: String(player.id),
          characterName: player.name,
          dps: dpsOf(player),
          breakbarDamage: sumOf("cc", player, "all"),
          breakbarDamageBoss: sumOf("cc", player, "boss"),
          deadCount: deaths.length,
          downCount: downsOf(player).length,
          rezCount: rescues.length,
          rezDurationMs: rescues.reduce((sum, { start, end: stop }) => sum + Math.min(stop, end) - start, 0) / 1000,
        },
        group: player.subgroup,
        quickness: boonOf(QUICKNESS),
        alacrity: boonOf(ALACRITY),
        powerDps: power / seconds,
        conditionDps: condition / seconds,
        buffUptimes: uptimes(player, [{ start: 0, end }]),
        mainPhaseBuffUptimes: mains && uptimes(player, mains),
        mechanics: mechanics.filter((entry) => entry.player === player.id).map(({ name, count }) => ({ name, count, description: "" })),
        consumables: eaten.map(({ buff }) => ({ id: buff })),
        hasWrit,
        writUptime: hasWrit ? sumOver(player.health, { start: 0, end }, (index) => (player.health.values[index] > WRIT_HEALTH ? 100 : 0), 100) / end : undefined,
        diedInBreakbarPhase: deaths.some((time) => bars.some((bar) => time >= bar.start && time <= bar.end)),
        ccBeforeLastBreakbar: bars.length > 0 ? Math.round(sumOf("cc", player, "all") - (sumOf("cc", player, "all", bars.at(-1)!.end) - sumOf("cc", player, "all", bars.at(-1)!.start))) : undefined,
        ...prisonerOf(player, bars.at(-1), deaths),
        troubadourLate: player.spec === TROUBADOUR && kept.has(player.subgroup),
        cameBackEarly: early.has(player.id),
        dhuumEchoPicked: echoed.has(player.id),
      };
    }),
  };
}
