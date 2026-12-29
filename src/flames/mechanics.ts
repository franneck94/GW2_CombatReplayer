/*
 * How often each player was hit by the mechanics that the flames know. The names are the short ones of Elite Insights, by
 * which gw2analytics finds its texts, and so are the ids and what counts as a hit. One attack can hit several times, and each
 * of them counts, as in its reports.
 */
import { gained, hitBy, pickedUp, withoutStability, type Found, type Rule } from "../encounters/mechanics.ts";
import type { EncounterContext } from "../encounters/types.ts";
import { HitKind, LifeState, type Actor } from "../replay/model.ts";
import { timeAtHealth } from "../replay/build/phases.ts";
import type { Agent } from "../replay/build/agents.ts";
import { indexAt, valueAt } from "../replay/tracks.ts";

export interface FlameCount {
  name: string;
  player: number;
  count: number;
}

const playersOf = ({ replay }: EncounterContext) => replay.actors.filter((actor) => actor.kind === "player");
const event = (time: number, player: Actor) => ({ time, player: player.id, amount: 1 });

type Counts = NonNullable<Parameters<typeof hitBy>[2]>;

const REAL_HITS: number[] = [HitKind.Strike, HitKind.Critical, HitKind.Glancing, HitKind.Condition];

/** Single hits, without those that were stopped or did nothing */
const hits = (skills: number[], counts: Counts = () => true): Rule => ({ events, actorOf }) =>
  events.hits.flatMap((hit) => {
    const player = skills.includes(hit.skill) && REAL_HITS.includes(hit.kind) && hit.amount > 0 ? actorOf(hit.target) : undefined;
    return player?.kind === "player" && counts(hit, player) ? [event(hit.time, player)] : [];
  });

/**
 * Each time that one of these buffs is put on a player, also at the start of the fight if they had it before.
 * `duration` is for those that others give as well.
 */
const applies = (buff: number, duration?: number): Rule => (context) => {
  const { events, actorOf } = context;
  const found = events.buffApplies.flatMap((apply) => {
    const player = apply.buff === buff && apply.time >= 0 && (duration === undefined || apply.duration === duration) ? actorOf(apply.target) : undefined;
    return player?.kind === "player" ? [event(apply.time, player)] : [];
  });
  const before = duration === undefined ? playersOf(context).filter((player) => stacksAt(player, buff, FIRST_MOMENT) > 0 && !found.some(({ time, player: id }) => time <= FIRST_MOMENT && id === player.id)) : [];
  return [...before.map((player) => event(0, player)), ...found];
};

/** What was there before the fight is written down in its first moment. */
const FIRST_MOMENT = 10;

/** Each time that something throws a player around */
const thrown = (skill: number): Rule => ({ events, actorOf }) =>
  events.controls.flatMap((control) => {
    const player = control.skill === skill ? actorOf(control.target) : undefined;
    return player?.kind === "player" ? [event(control.time, player)] : [];
  });

/** The hit and what it does to the player can be a moment apart. */
const SAME_MOMENT = 300;

/** Hits that brought a player down or killed them */
const endedBy = (skills: number[], states: number[]): Rule =>
  hitBy(skills, 2000, ({ time }, { life }) => life.times.some((change, index) => Math.abs(change - time) <= SAME_MOMENT && states.includes(life.values[index])));

/** Skills that a player used and finished */
const used = (skill: number): Rule => (context) =>
  playersOf(context).flatMap((player) => player.casts.filter((cast) => cast.skill === skill && !cast.isCancelled).map((cast) => event(cast.start, player)));

/** Buffs of others that a player took away */
const removed = (buff: number): Rule => ({ events, actorOf }) =>
  events.buffLosses.flatMap((loss) => {
    const player = loss.buff === buff ? actorOf(loss.by) : undefined;
    return player?.kind === "player" ? [event(loss.time, player)] : [];
  });

const stacksAt = (player: Actor, buff: number, time: number) => {
  const track = player.buffs.find((entry) => entry.buff === buff);
  return track ? (track.stacks[indexAt(track.times, time)] ?? 0) : 0;
};

/** The orbs of Keep Construct have to be collected by those with the same color. */
const collected = (skill: number, color: number): Rule => hits([skill], (hit, player) => stacksAt(player, color, hit.time - 1) > 0);

/* ---------------------------------------------------------------- Cairn */

export const COUNTDOWN = 38098;
const COUNTDOWN_FROM = 10;
const CELESTIAL_DASH = 38217;

/** Cairn teleports those whose countdown runs out. It starts again with the same dash that players use to avoid it, but then it was not at its end. */
const expired: Rule = (context) =>
  playersOf(context).flatMap((player) => {
    const track = player.buffs.find((entry) => entry.buff === COUNTDOWN);
    if (!track) return [];
    const dashes = gained([CELESTIAL_DASH], 0)(context)!.filter((dash) => dash.player === player.id);
    const found: Found = [];
    let last = { stacks: 0, time: 0 };
    let hasStarted = false;
    track.times.forEach((time, index) => {
      const stacks = track.stacks[index];
      if (stacks === COUNTDOWN_FROM) {
        const wasUp = player.life.values[indexAt(player.life.times, last.time)] !== LifeState.Down;
        const isForced = dashes.some((dash) => Math.abs(dash.time - time) <= 100);
        /* it stays at one for a second */
        if (hasStarted && last.stacks === 1 && time - last.time >= 800 && wasUp && isForced) found.push(event(time, player));
        hasStarted = true;
      }
      if (stacks > 0) last = { stacks, time };
    });
    return found;
  });

/* ---------------------------------------------------------------- Deimos */

const RAPID_DECAY = 37716;
const JANTHIRS_TELEPORT = 38169;
const LAST_PHASE = 10;
const lastPhaseOf = ({ replay }: EncounterContext) => timeAtHealth(replay.actors[replay.bosses[0]], LAST_PHASE) ?? Infinity;

/** The oils that hurt a player as the first one, which makes them grow. One who is down already did not walk into it. */
const oils = (isLast: boolean): Rule => (context) => {
  const start = lastPhaseOf(context);
  const isUp = ({ life }: Actor, time: number) => valueAt(life, time, LifeState.Alive) === LifeState.Alive;
  const seen = new Set<Agent>();
  return context.events.hits.flatMap(({ skill, source, target, time, amount }) => {
    if (skill !== RAPID_DECAY || !source || amount <= 0 || seen.has(source)) return [];
    const player = context.actorOf(target);
    if (player?.kind !== "player" || !isUp(player, time)) return [];
    seen.add(source);
    return time >= start === isLast ? [event(time, player)] : [];
  });
};

/** At most two players who go to the demon together */
const soloed: Rule = (context) => {
  const end = lastPhaseOf(context);
  const groups: Found[] = [];
  for (const port of gained([JANTHIRS_TELEPORT], 500)(context)!) {
    const last = groups.at(-1);
    if (last && port.time - last[0].time <= 500) last.push(port);
    else groups.push([port]);
  }
  return groups.filter((group) => group.length <= 2 && group[0].time < end).flat();
};

/* ---------------------------------------------------------------- all of them */

const DOWN_OR_DEAD = [LifeState.Down, LifeState.Dead];

/** By the names in src/data/encounters.json */
const COUNTED: Record<string, Record<string, Rule> | undefined> = {
  ValeGuardian: { "Boss TP": hits([31392]), "Split TP": hits([31860]) },
  Gorseval: { "Orb Debuff": applies(31498), Slam: hits([31875]), Egg: applies(31623) },
  Sabetha: {
    "Karde Flame": hits([31761]),
    "Kick Bomb": used(31435),
    Flamewall: endedBy([31332], [LifeState.Dead]),
    "TimeB Down": endedBy([31324, 34152], [LifeState.Down]),
    "TimeB Kill": endedBy([31324, 34152], [LifeState.Dead]),
  },
  Slothasor: { Fixate: applies(34508), Tantrum: hits([34479]), Breath: hits([34516]), Fear: applies(791, 8000), Slub: applies(34362) },
  Matthias: { "Tornado.M": hits([34466]), Hadouken: hits([34380, 34371]), Sacrifice: applies(34442) },
  KeepConstruct: {
    "Good White Orb": collected(34914, 35109),
    "Good Red Orb": collected(34972, 35091),
    Pizza: hits([35064, 35137, 34971]),
    Debris: hits([35077]),
  },
  TwistedCastle: { "Statue TP": applies(34918) },
  Xera: {
    "TP Out": applies(34997),
    Shield: applies(34956),
    Orb: hits([35128]),
    "In Bubble": applies(35168),
    "Gravity Half": applies(34921),
  },
  Cairn: { Port: hits([38113]), KB: hits([38313]), "SAK Expired": expired },
  MursaatOverseer: { Dispel: removed(38155) },
  Samarog: {
    Swp: hits([38168], withoutStability),
    Trpl: hits([37797]),
    Slam: hits([38305]),
    "S.Spwn": hits([37816]),
    "Gr.Fl": hits([38260, 37851]),
    Wall: applies(37892),
    "S.Fix": applies(37868),
  },
  Deimos: { "Oil T.": oils(false), "Oil T. (10%)": oils(true), "10% Smash": hits([37980, 38046, 37982]), "Demon Realm Solo": soloed },
  SoullessHorror: {
    Fixate: applies(47434),
    "Donut In": hits([47327]),
    "Donut Out": hits([48432]),
    "4Slice": hits([48363, 47915]),
    Scythe: hits([47363]),
  },
  Dhuum: { Cone: hits([47561]), Crack: hits([48752]), Dip: hits([48176]) },
  ConjuredAmalgamate: { Wall: hits([52150]) },
  TwinLargos: { Steal: hits([51965]) },
  Qadim: { Port: hits([52281]) },
  Adina: {
    "R.Blind": applies(56593),
    "Perilous Pulse": hits([56390], withoutStability),
    Mines: hits([56141]),
    "S.Thrower": endedBy([56035, 56381], [LifeState.Dead]),
    Boulder: hits([56648]),
  },
  Sabir: { "B.Tornado": endedBy([56202], DOWN_OR_DEAD), Shockwave: endedBy([56643], DOWN_OR_DEAD) },
  QadimThePeerless: { "Magma.F": hits([56180]), Up: used(56383) },
  UraTheSteamshrieker: { "Pick-up Shard": applies(75075), Dispel: applies(75056) },
  /* nothing at these two is flamed */
  GreerTheBlightbringer: {},
  DecimaTheStormsinger: {},
  TempleOfFebe: { "Emp.CryRage.H": hits([70668, 71005]), "EnrSmash.D": endedBy([71124, 70681], [LifeState.Down]) },
};

/** In every fight */
const GENERAL: Record<string, Rule> = { "Knck.Dwn": thrown(23294), Flt: thrown(23296) };

const HIT_BY = /^Hit by /;

export function countMechanics(context: EncounterContext, end: number): FlameCount[] {
  const { replay } = context;
  const rules = COUNTED[replay.encounter];
  const found: [name: string, events: Found][] = rules
    ? Object.entries({ ...GENERAL, ...rules }).map(([name, find]) => [name, find(context) ?? []])
    : /* the strikes have no texts of their own, so what the replay counts for them is said as it is */
      (replay.mechanics ?? []).filter(({ title }) => HIT_BY.test(title)).map(({ title, events }) => [title.replace(HIT_BY, ""), events]);
  return found.flatMap(([name, events]) => {
    const counts = new Map<number, number>();
    for (const { time, player } of events) if (time >= 0 && time <= end) counts.set(player, (counts.get(player) ?? 0) + 1);
    return [...counts].map(([player, count]) => ({ name, player, count }));
  });
}

/** Whom Ender's Echo has caught while Dhuum could still be hurt, after that it is no mistake */
export function caughtByEcho(context: EncounterContext): Set<number> {
  const end = context.replay.phases.find(({ name }) => name === "Shielded Dhuum" || name === "Ritual")?.start ?? Infinity;
  return new Set((pickedUp(context) ?? []).filter(({ time }) => time < end).map(({ player }) => player));
}

const HEROS_RETURN = 35076;
const NEXT_WAVE = 10_000;
const TOO_EARLY = 3000;

/** Those who left the platforms of Xera clearly before the others who were sent there with them */
export function backTooEarly(context: EncounterContext): Set<number> {
  const waves: Found[] = [];
  for (const back of gained([HEROS_RETURN])(context)!) {
    const last = waves.at(-1);
    if (last && back.time - last.at(-1)!.time <= NEXT_WAVE) last.push(back);
    else waves.push([back]);
  }
  return new Set(waves.flatMap((wave) => {
    const middle = wave[Math.floor(wave.length / 2)].time;
    return wave.filter(({ time }) => time < middle - TOO_EARLY).map(({ player }) => player);
  }));
}
