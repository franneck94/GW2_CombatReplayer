/*
 * The mechanics of each boss that are counted for each player, and those that are marked on the timeline.
 * The ids are those of Elite Insights, and each one was checked in a log.
 */
import { buffs } from "../data/index.ts";
import type { Agent } from "../replay/build/agents.ts";
import type { RawHit } from "../replay/build/events.ts";
import { HitKind, LifeState, type Actor, type Control, type Highlight, type Mechanic } from "../replay/model.ts";
import { bossHealthAt, indexAt, positionAt, valueAt } from "../replay/tracks.ts";
import { BETRAYAL_DURATION, BETRAYALS } from "./bastion.ts";
import { greensOf } from "./cairn.ts";
import { ANNIHILATE } from "./deimos.ts";
import { SHACKLES } from "./hall-of-chains.ts";
import { MUSHROOM_HEALTH, MUSHROOM_SIZE } from "./salvation-pass.ts";
import { goneAt, mergeSpans } from "./phases/tools.ts";
import { greensOfGuardian, PRISON } from "./spirit-vale.ts";
import { barTimes, findGadgets, timesIn, timesWith } from "./tools.ts";
import type { EncounterContext } from "./types.ts";

export type Found = Mechanic["events"];

/** Finds the players whom a mechanic got. Undefined if the source cannot tell it, like a report without single hits. */
export type Rule = (context: EncounterContext) => Found | undefined;

interface Column {
  name: string;
  title: string;
  isAmount?: boolean;
  find: Rule;
}

const STABILITY = 1122;
/** Who gets it is sent to another platform of Xera. */
const HEROS_DEPARTURE = 34997;

/** What happens to the same player right after each other is one time, like the hits of one attack. */
function once(events: Found, pause: number): Found {
  const last = new Map<number, number>();
  return events
    .sort((a, b) => a.time - b.time)
    .filter(({ time, player }) => {
      const before = last.get(player);
      last.set(player, time);
      return before === undefined || time - before > pause;
    });
}

const isPlayer = (actor: Actor | undefined): actor is Actor => actor?.kind === "player";
const playersOf = ({ replay }: EncounterContext) => replay.actors.filter(isPlayer);

/** Each time that a player gets one of these buffs */
export const gained = (buffs: number[], pause = 1000): Rule => (context) =>
  once(playersOf(context).flatMap((player) => buffs.flatMap((buff) => timesWith(player, buff)).map(({ start }) => ({ time: start, player: player.id, amount: 1 }))), pause);

/** Each time that one of these effects is put on a player */
const marked = (guids: string[], pause = 1000): Rule => ({ events, actorOf }) => {
  if (events.isSummary) return undefined;
  const found = events.effects.flatMap(({ guid, time, anchor }) => {
    const player = guids.includes(guid) ? actorOf(anchor) : undefined;
    return isPlayer(player) ? [{ time, player: player.id, amount: 1 }] : [];
  });
  return once(found, pause);
};

/** Hits of these skills on players, `counts` can leave some of them out */
export const hitBy = (skills: number[], pause: number, counts: (hit: RawHit, player: Actor) => boolean = () => true): Rule => ({ events, actorOf }) => {
  if (events.isSummary) return undefined;
  const found = events.hits.flatMap((hit) => {
    if (!skills.includes(hit.skill)) return [];
    const player = actorOf(hit.target);
    return isPlayer(player) && counts(hit, player) ? [{ time: hit.time, player: player.id, amount: 1 }] : [];
  });
  return once(found, pause);
};

/** Stability keeps a player on their feet. */
export const withoutStability = ({ time }: RawHit, player: Actor) => !timesWith(player, STABILITY).some(({ start, end }) => time >= start && time <= end);

/* ---------------------------------------------------------------- Sabetha */

/** A timed bomb goes off this long before the buff of its player ends, in milliseconds. */
const BOMB_EARLY = 1000;

/** Hits of a timed bomb on players whose own one does not go off at that moment */
const nuked: Rule = (context) => {
  const blasts = playersOf(context).flatMap((player) => timesWith(player, 31485).map(({ end }) => ({ time: end - BOMB_EARLY, player })));
  return hitBy([31324, 34152], -1, ({ time }, player) => {
    const now = blasts.filter((blast) => Math.abs(blast.time - time) < 200);
    return now.length > 0 && !now.some((blast) => blast.player === player);
  })(context);
};

/* ---------------------------------------------------------------- Keep Construct */

/** An orb counts for a player of its color. Several can reach them at once, and each one counts. */
const orbsCollected = (skill: number, attunement: number): Rule =>
  hitBy([skill], -1, ({ time }, player) => timesWith(player, attunement).some(({ start, end }) => time >= start && time <= end));

/* ---------------------------------------------------------------- Harvest Temple */

/** The orbs between the dragons and the one against Soo-Won */
const ORBS = [24375, 23956];

/** Players push an orb by hitting it. */
function orbPushes({ events, actorOf }: EncounterContext): Found | undefined {
  if (events.isSummary) return undefined;
  const found = events.hits.flatMap(({ source, target, time }) => {
    const player = actorOf(source);
    return target && ORBS.includes(target.speciesId) && isPlayer(player) ? [{ time, player: player.id, amount: 1 }] : [];
  });
  return once(found, 1000);
}

/* ---------------------------------------------------------------- Deimos */

const RAPID_DECAY = 37716;

/** The first hit of each black oil, which makes it grow. One who is down already did not walk into it. */
function oilTriggers({ events, actorOf }: EncounterContext): { time: number; player: Actor; oil: Agent }[] {
  const triggered = new Map<Agent, { time: number; player: Actor; oil: Agent }>();
  for (const { skill, source, target, time } of events.hits) {
    if (skill !== RAPID_DECAY || !source || triggered.has(source)) continue;
    const player = actorOf(target);
    if (isPlayer(player) && valueAt(player.life, time, LifeState.Alive) === LifeState.Alive) triggered.set(source, { time, player, oil: source });
  }
  return [...triggered.values()].sort((a, b) => a.time - b.time);
}

const OIL = 17332;
const OIL_COLOR = "#8a8a96";
const TRIGGER_COLOR = "#ff4a5a";

function oilMarks(context: EncounterContext): Highlight[] {
  const { events } = context;
  if (events.isSummary) return [];
  const spawns = events.agents.agents.filter((agent) => agent.kind === "npc" && agent.speciesId === OIL);
  return [
    ...spawns.map(({ start }) => ({ name: "Black oil", start: start - events.origin, end: start - events.origin, color: OIL_COLOR })),
    ...oilTriggers(context).map(({ time, player }) => ({ name: "Black oil triggered", start: time, end: time, color: TRIGGER_COLOR, players: [player.id] })),
  ];
}

/* ---------------------------------------------------------------- Matthias */

const SACRIFICE = 34442;

/** Hits of a skill on players who do not carry its buff themselves, while somebody else does */
const fromOthers = (skill: number, buff: number): Rule => (context) => {
  const carried = playersOf(context).flatMap((player) => timesWith(player, buff).map((span) => ({ ...span, player })));
  /* the last hits come a moment after the buff */
  return hitBy([skill], 2000, ({ time }, player) => {
    const now = carried.filter(({ start, end }) => time >= start - 200 && time <= end + 1500);
    return now.length > 0 && !now.some((span) => span.player === player);
  })(context);
};

/* ---------------------------------------------------------------- Sabir */

/** His special action key is Flash Discharge. It takes away the buff that gives the key. */
const FLASH_DISCHARGE = "40818C8E9CC6EF4388C2821FCC26A9EC";
const VIOLENT_CURRENTS = 56123;

const discharges: Rule = ({ events, actorOf }) => {
  if (events.isSummary) return undefined;
  const found = events.effects.flatMap(({ guid, time, source }) => {
    if (guid !== FLASH_DISCHARGE) return [];
    const player = actorOf(source);
    const lost = events.buffLosses.some((loss) => loss.buff === VIOLENT_CURRENTS && loss.target === source && Math.abs(loss.time - time) < 100);
    return isPlayer(player) && lost ? [{ time, player: player.id, amount: 1 }] : [];
  });
  return once(found, 500);
};

/* ---------------------------------------------------------------- all of them */

/** Stacks of a buff that a player got, also while they already had some */
const stacked = (buffs: number[]): Rule => (context) =>
  playersOf(context)
    .flatMap((player) =>
      player.buffs
        .filter((track) => buffs.includes(track.buff))
        .flatMap(({ times, stacks }) => [...times].flatMap((time, index) => {
          const added = stacks[index] - (index > 0 ? stacks[index - 1] : 0);
          return added > 0 ? [{ time, player: player.id, amount: added }] : [];
        })),
    )
    .sort((a, b) => a.time - b.time);

/** Each time that one of these buffs is put on a player, also when they have it already. The log can have it twice at once. */
const applied = (buffs: number[]): Rule => ({ events, actorOf }) => {
  if (events.isSummary) return undefined;
  const found = events.buffApplies.flatMap(({ buff, target, time }) => {
    const player = buffs.includes(buff) ? actorOf(target) : undefined;
    return isPlayer(player) ? [{ time, player: player.id, amount: 1 }] : [];
  });
  return once(found, 100);
};

/* ---------------------------------------------------------------- Conjured Amalgamate */

/** Conjured Slash (52325) leaves it, one that was cancelled does not. */
const SLASH_EFFECT = "2276474B";
const [COLLECTED_SWORDS, COLLECTED_SHIELDS] = [52667, 52754];

/** All swords that a player has are thrown at once. They are taken away 1.6 s after the effect. */
const SWORDS_GONE = 2500;

const thrownSwords: Rule = ({ events, actorOf }) => {
  if (events.isSummary) return undefined;
  return events.effects.flatMap(({ guid, time, source }) => {
    const player = guid.startsWith(SLASH_EFFECT) ? actorOf(source) : undefined;
    if (!isPlayer(player)) return [];
    const track = player.buffs.find(({ buff }) => buff === COLLECTED_SWORDS);
    const lost = track?.times.findIndex((change, index) => change > time && change < time + SWORDS_GONE && track.stacks[index] === 0) ?? -1;
    const swords = track?.stacks[lost > 0 ? lost - 1 : indexAt(track.times, time)] ?? 0;
    return [{ time, player: player.id, amount: Math.max(1, swords) }];
  });
};

/* ---------------------------------------------------------------- Slothasor */

/** A slubling eats a poisonous mushroom with this. It is gone 2.36 s after the cast started. */
const EAT = 34408;
const EATEN_AFTER = 2360;

const eatenMushrooms: Rule = (context) => {
  const { events, replay } = context;
  if (events.isSummary) return undefined;
  const gone = findGadgets(events, ({ agent, history }) => history.maxHealth === MUSHROOM_HEALTH && agent.hitboxWidth === MUSHROOM_SIZE).flatMap(({ history }) =>
    timesIn(history.states, (name) => name === "demolish", replay.end).map(({ start }) => start),
  );
  return playersOf(context)
    .flatMap((player) =>
      player.casts.flatMap(({ skill, start }) =>
        skill === EAT && gone.some((time) => Math.abs(time - start - EATEN_AFTER) < 300) ? [{ time: start + EATEN_AFTER, player: player.id, amount: 1 }] : [],
      ),
    )
    .sort((a, b) => a.time - b.time);
};

/* ---------------------------------------------------------------- Dhuum */

/** He is only there in the challenge mode. Whom he holds gets the buff again and again. */
const ENDERS_ECHO = 19628;
const ECHOS_PICKUP = 49125;

export const pickedUp: Rule = (context) =>
  context.events.agents.agents.some((agent) => agent.kind === "npc" && agent.speciesId === ENDERS_ECHO) ? gained([ECHOS_PICKUP], 3000)(context) : undefined;

/** Longer than the steps of one shackle are apart, while the next one comes 30 s later */
const SAME_SHACKLE = 10_000;

/** Both players who are chained together count. */
const shackled: Rule = ({ events, actorOf }) => {
  if (events.isSummary) return undefined;
  const found = events.buffApplies
    .filter(({ buff }) => SHACKLES.includes(buff))
    .flatMap(({ time, source, target }) => [actorOf(source), actorOf(target)].filter(isPlayer).map((player) => ({ time, player: player.id, amount: 1 })));
  return once(found, SAME_SHACKLE);
};

/* ---------------------------------------------------------------- Samarog */

const SHOCKWAVE = 37996;
/** Prisoner Sweep and Bludgeon, the two swings of his spear */
const SPEAR_SWINGS = [38168, 38305];

/** A green circle hits only others when its two players stood together (37851), and them too when they did not (38260). */
const BETRAYAL_HITS = [37851, 38260];

/** The two players of each pair of green circles, the one with the large circle first, and whether they stood together */
function betrayals({ events, replay, actorOf }: EncounterContext): { end: number; pair: Actor[]; isFailed: boolean }[] {
  const [large, small] = BETRAYALS.map(({ buff }) => events.buffApplies.filter((apply) => apply.buff === buff));
  return large.flatMap(({ time, target }) => {
    const other = small.find((apply) => Math.abs(apply.time - time) < 100);
    const pair = [actorOf(target), actorOf(other?.target)];
    const end = time + BETRAYAL_DURATION;
    if (!pair.every(isPlayer) || end > replay.end) return [];
    /* also one that was evaded or blocked shows that they were apart */
    const isFailed = events.hits.some((hit) => BETRAYAL_HITS.includes(hit.skill) && Math.abs(hit.time - end) < 500 && pair.some((one) => one === actorOf(hit.target)));
    return [{ end, pair, isFailed }];
  });
}

/** Whoever had the circle of this size, if the two stood together. One who died before did neither. */
const greenDone = (size: number): Rule => (context) =>
  context.events.isSummary
    ? undefined
    : betrayals(context).flatMap(({ end, pair, isFailed }) =>
        !isFailed && pair.every(({ life }) => valueAt(life, end, LifeState.Alive) !== LifeState.Dead) ? [{ time: end, player: pair[size].id, amount: 1 }] : [],
      );

const greenFailed: Rule = (context) =>
  context.events.isSummary ? undefined : betrayals(context).flatMap(({ end, pair, isFailed }) => (isFailed ? pair.map(({ id }) => ({ time: end, player: id, amount: 1 })) : []));

/* ---------------------------------------------------------------- Greer */

/** The hit of the wave that goes out after each stomp of Greer. It takes boons away. */
const WAVE_OF_CORRUPTION = 74867;

const strippedByWave: Rule = (context) => {
  const { events } = context;
  const stripped = events.buffLosses.filter(({ buff }) => buffs[buff]?.class === "Boon");
  /* a wave can hit a player several times */
  return hitBy([WAVE_OF_CORRUPTION], 2000, ({ time, source, target }) => stripped.some((loss) => loss.target === target && loss.by === source && Math.abs(loss.time - time) < 50))(context);
};

/** Gree and Reeg send these to Greer, to make it stronger. A player who is in the way takes one. */
const EMPOWERING_BLAST = 75154;
/** Played where an orb reaches Greer */
const ORB_ARRIVES = "F0ADFC05";
/** How near a player has to be to where an orb ends to be the one who stopped it, in inches */
const ORB_REACH = 200;

const removedOrbs: Rule = (context) => {
  const { events } = context;
  if (events.isSummary) return undefined;
  const arrivals = events.effects.filter(({ guid }) => guid.startsWith(ORB_ARRIVES));
  const place = { x: 0, y: 0, z: 0 };
  return events.missiles
    .flatMap(({ skill, end, hitAt }) => {
      if (skill !== EMPOWERING_BLAST || !hitAt) return [];
      if (arrivals.some(({ time, point: [x, y] }) => Math.abs(time - end) < 100 && Math.hypot(x - hitAt[0], y - hitAt[1]) < 50)) return [];
      let nearest: { player: number; away: number } | undefined;
      for (const player of playersOf(context)) {
        if (valueAt(player.life, end, LifeState.Alive) !== LifeState.Alive || !positionAt(player.path, end, place)) continue;
        const away = Math.hypot(place.x - hitAt[0], place.y - hitAt[1]);
        if (away < (nearest?.away ?? ORB_REACH)) nearest = { player: player.id, away };
      }
      return nearest ? [{ time: end, player: nearest.player, amount: 1 }] : [];
    })
    .sort((a, b) => a.time - b.time);
};

/* ---------------------------------------------------------------- what throws players around */

const controlled = (kinds: Control["kind"][]): Rule => (context) => {
  if (context.events.isSummary) return undefined;
  return playersOf(context)
    .flatMap((player) => (player.controls ?? []).filter((control) => kinds.includes(control.kind)).map(({ start }) => ({ time: start, player: player.id, amount: 1 })))
    .sort((a, b) => a.time - b.time);
};

/* ---------------------------------------------------------------- Cairn */

/** Who stands in a green circle when it triggers */
const greensTaken = (circlesOf: (context: EncounterContext) => { x: number; y: number; radius: number; end: number }[]): Rule => (context) => {
  if (context.events.isSummary) return undefined;
  const place = { x: 0, y: 0, z: 0 };
  return circlesOf(context)
    .flatMap(({ x, y, radius, end }) =>
      playersOf(context).flatMap((player) => {
        if (valueAt(player.life, end, LifeState.Alive) !== LifeState.Alive || !positionAt(player.path, end, place)) return [];
        return Math.hypot(place.x - x, place.y - y) <= radius + player.hitboxWidth / 2 ? [{ time: end, player: player.id, amount: 1 }] : [];
      }),
    )
    .sort((a, b) => a.time - b.time);
};

const SPECTRAL_DARKNESS = 31498;

/** Unstable Magic Spike of the Vale Guardian and of the green guardian, which teleports whom it hits */
const MAGIC_SPIKES = [31392, 31860];
/** Not evaded, blocked or taken by invulnerability */
const landed = ({ kind }: RawHit) => kind !== HitKind.Block && kind !== HitKind.Evade && kind !== HitKind.Absorb && kind !== HitKind.Miss;

/** Whoever has this can use Claim of the Mursaat Overseer. */
const CLAIM = 37779;
const DISPEL_MISSILE = 37904;
const TEAR_INSTABILITY = 37733;

/** A claim has no hit, only a marker on the ground, so it goes to whoever can use it then. */
const claimed: Rule = (context) => {
  const { events, guidOf } = context;
  if (events.isSummary) return undefined;
  const marker = guidOf("MursaarOverseerClaimMarker");
  return events.effects.flatMap(({ guid, time }) => {
    const player = guid === marker ? playersOf(context).find((one) => timesWith(one, CLAIM).some(({ start, end }) => time >= start && time <= end)) : undefined;
    return player ? [{ time, player: player.id, amount: 1 }] : [];
  });
};

const dispelled: Rule = (context) => {
  if (context.events.isSummary) return undefined;
  const players = new Set(playersOf(context).map(({ id }) => id));
  return context.replay.missiles.flatMap(({ skill, source, start }) => (skill === DISPEL_MISSILE && players.has(source) ? [{ time: start, player: source, amount: 1 }] : []));
};

const CAIRN_GREENS = [37611, 37629, 37642, 37673, 38074, 38302];
/** Displacement of Cairn, which teleports whom it hits */
const DISPLACEMENT = 38113;
/** Rake the Rot and Sweep the Mold of Greer and the helpers */
const GREER_KNOCKS = [75036, 75195, 75286, 74804, 75070, 75210];
/** Also the ones in a row and those of the challenge mode */
const FLUXLANCE_TARGETS = [74774, 75441, 75023, 75151, 74789, 74712, 75034];

/** Sparking Aura: the damage that a player takes who collects a green orb, for each size and also in the challenge mode */
const SPARKING_AURA = [74898, 74827, 75270, 75999, 76034, 75865];

/** Each green orb that a player helped to collect. It hurts whoever does, several times. */
const orbsAbsorbed: Rule = ({ events, actorOf }) => {
  if (events.isSummary) return undefined;
  const found = new Map<string, Found[number]>();
  for (const { skill, source, target, time } of events.hits) {
    const player = actorOf(target);
    const key = `${actorOf(source)?.id}:${player?.id}`;
    if (SPARKING_AURA.includes(skill) && isPlayer(player) && !found.has(key)) found.set(key, { time, player: player.id, amount: 1 });
  }
  return [...found.values()].sort((a, b) => a.time - b.time);
};

/* ---------------------------------------------------------------- Twin Largos */

const TIDAL_POOL = 53097;
const AQUATIC_DETAINMENT = 51755;
/** The dash of Nikare */
const VAPOR_RUSH = 52876;
const KENUT = 21089;

/** Each attack of this enemy that takes boons away, however many they are */
const strippedBy = (species: number): Rule => ({ events, actorOf }) => {
  if (events.isSummary) return undefined;
  const found = events.buffLosses.flatMap(({ time, buff, target, by }) => {
    const player = by?.speciesId === species && buffs[buff]?.class === "Boon" ? actorOf(target) : undefined;
    return isPlayer(player) ? [{ time, player: player.id, amount: 1 }] : [];
  });
  return once(found, 1000);
};

/** It flies around the platform of the Soulless Horror. */
const SPINNING_SCYTHE = 19396;

/** The module of the boss has given each egg the path of whom it holds, and hidden its second copy. */
const egged: Rule = ({ events, replay }) => {
  if (events.isSummary) return undefined;
  const eggs = replay.actors.filter((actor) => actor.name === PRISON && actor.look !== "hidden");
  return eggs.flatMap((egg) => replay.actors.filter(isPlayer).filter((player) => player.path === egg.path).map((player) => ({ time: egg.start, player: player.id, amount: 1 })));
};

/* ---------------------------------------------------------------- Qadim the Peerless, the first three only in challenge mode */

const PEERLESS = 22000;
/** He aims at a player with an arrow, three times in a row. */
const CAUSTIC_CHAOS = 56332;
/** The floating player gets it from whoever collects a golden orb. */
const REBELLIOUS_POWER = 56434;
/** Far above the platform, whose height in the game is -662. Those who are thrown by magma do not get that high. */
const FLOATING = { below: -1660, lasts: 5000 };

/** Each time that a player is carried high up and stays there */
const floated: Rule = (context) =>
  playersOf(context).flatMap(({ id, path: { times, points } }) => {
    const found: Found = [];
    let since: number | undefined;
    times.forEach((time, index) => {
      if (points[index * 3 + 2] >= FLOATING.below) since = undefined;
      else if (since === undefined) since = time;
      else if (since >= 0 && time - since > FLOATING.lasts) {
        found.push({ time: since, player: id, amount: 1 });
        since = -1;
      }
    });
    return found;
  });

const broughtOrbs: Rule = ({ events, actorOf }) => {
  if (events.isSummary) return undefined;
  return events.buffApplies.flatMap(({ buff, time, source }) => {
    const player = buff === REBELLIOUS_POWER ? actorOf(source) : undefined;
    return isPlayer(player) ? [{ time, player: player.id, amount: 1 }] : [];
  });
};

/** The red tether, which jumps from one player to the next. Qadim choosing somebody is no mistake, so it does not count. */
const SAPPING_SURGE = 56118;
/** Magma Field, Small Magma Field and the magma of a pylon. No log so far has a hit of the small one. */
const MAGMA_FIELDS = [56180, 56378, 56541];
/** Rain of Chaos, the growing circles at a player, and Brandstorm, the small ones */
const LIGHTNING_HITS = [56527, 56656];

const caughtTether: Rule = ({ events, actorOf }) => {
  if (events.isSummary) return undefined;
  const found = events.buffApplies.flatMap(({ buff, time, source, target }) => {
    const player = buff === SAPPING_SURGE && isPlayer(actorOf(source)) ? actorOf(target) : undefined;
    return isPlayer(player) ? [{ time, player: player.id, amount: 1 }] : [];
  });
  /* it goes back and forth between those who stay near each other */
  return once(found, 5000);
};

const aimedAt: Rule = ({ replay }) => {
  const found = replay.actors.filter((actor) => actor.speciesId === PEERLESS).flatMap(({ casts }) =>
    casts.filter(({ skill, target }) => skill === CAUSTIC_CHAOS && isPlayer(replay.actors[target])).map(({ start, target }) => ({ time: start, player: target, amount: 1 })));
  return once(found, 10_000);
};

/** By the names in src/data/encounters.json */
const COLUMNS: Record<string, Column[] | undefined> = {
  IcebroodConstruct: [
    { name: "Waves", title: "Hit by a ring of ice (Ice Shock Wave)", find: hitBy([57948, 57779, 57472, 57832], 1000, landed) },
    { name: "Arms", title: "Hit by an arm (Ice Arm Swing, Ice Flail, Shatter Arm)", find: hitBy([57516, 57678, 57463, 57729], 1500, landed) },
    { name: "Spin", title: "Hit by Spinning Ice", find: hitBy([57757, 57839, 57507, 57713], 1000, landed) },
    { name: "Orbs", title: "Hit by an orb (Ice Shatter)", find: hitBy([57690], 1000, landed) },
  ],
  FraenirOfJormag: [
    { name: "Quake", title: "Hit by the quake around Fraenir (Icequake)", find: hitBy([58811], 1000, landed) },
    { name: "Missile", title: "Hit by the Frozen Missile", find: hitBy([58520], 1000, landed) },
    { name: "Waves", title: "Hit by a ring of ice of the construct (Ice Shock Wave)", find: hitBy([58740, 57948, 57779, 57472], 1000, landed) },
    { name: "Arms", title: "Hit by an arm of the construct (Ice Arm Swing, Ice Flail, Shatter Arm)", find: hitBy([58356, 58647, 58515], 1500, landed) },
  ],
  SuperKodanBrothers: [
    { name: "Rooted", title: "Hit by the arrows that root (Ghostly Grasp)", find: hitBy([58262], 2000, landed) },
    { name: "Spin", title: "Hit by the spinning hammers (Hammer Spin)", find: hitBy([58132], 1500, landed) },
    { name: "Lunge", title: "Hit by the Hammer Lunge", find: hitBy([58497], 500, landed) },
    { name: "Slam", title: "Hit by the Hammer Slam", find: hitBy([58150], 1000, landed) },
  ],
  AetherbladeHideout: [
    { name: "Cone", title: "Hit by a cone of Mai Trin (Nightmare Fusillade)", find: hitBy([65749, 66089], 1500, landed) },
    { name: "Blast", title: "Hit by the sweep of the echo (Electric Blast)", find: hitBy([65157], 1500, landed) },
    { name: "Waves", title: "Hit by a wave (Tormenting Wave)", find: hitBy([65031, 67866], 1000, landed) },
    { name: "Bullets", title: "Hit by a toxic bullet", find: hitBy([64914, 67163, 67822], 1000, landed) },
  ],
  XunlaiJadeJunkyard: [
    { name: "Hands", title: "Hit by the hands from the ground (Grasping Horror)", find: hitBy([66246], 1000, landed) },
    { name: "Pulls", title: "Hit by the pull (Death's Embrace)", find: hitBy([67160], 1500, landed) },
    { name: "Death", title: "Hit by a dropped hand (Death's Hand)", find: hitBy([66564, 66728], 1000, landed) },
    { name: "Hallus", title: "Hit by a hallucination (krait, quaggan or lich)", find: hitBy([66824, 64669, 67839, 66156], 1500, landed) },
  ],
  KainengOverlook: [
    { name: "Dragon", title: "Hit by a Dragon Slash of Minister Li", find: hitBy([64952, 67825, 66465, 65378, 66090, 64619, 67824, 67943], 1000, landed) },
    { name: "Swords", title: "Hit by the Storm of Swords", find: hitBy([63838, 63550, 65569, 66840, 64738, 68016, 67541, 68042, 68045, 68055], 1500, landed) },
    { name: "Axe", title: "Hit by a cone of the Mech Rider (Fall of the Axe)", find: hitBy([66187, 63503, 68015, 68023], 1000, landed) },
    { name: "Beam", title: "Hit by the Jade Buster Cannon", find: hitBy([64016], 1500, landed) },
  ],
  HarvestTemple: [
    { name: "Orb", title: "Hit the orb to push it", find: orbPushes },
    { name: "Void", title: "Hit by the void that weakens (Influence of the Void)", find: hitBy([66566], 2000, landed) },
    { name: "Spread", title: "Hit by a spread circle (Targeted Expulsion)", find: hitBy([66025, 64277, 65680, 67982], 1000, landed) },
    { name: "Reds", title: "Hit by a red pool (Void Pool)", find: hitBy([65578, 63910], 2000, landed) },
  ],
  OldLionsCourt: [
    { name: "Pools", title: "Hit by a pool of Boiling Aether", find: hitBy([68493, 68580, 68543, 68483], 2000, landed) },
    { name: "Vortex", title: "Hit by the Pernicious Vortex", find: hitBy([68505, 68539], 2000, landed) },
    { name: "Wind", title: "Hit by the Crackling Wind", find: hitBy([68510, 68372], 2000, landed) },
    { name: "Blades", title: "Hit by a Noxious Vapor Blade", find: hitBy([68346, 68382, 68414, 68425], 1000, landed) },
  ],
  CosmicObservatory: [
    { name: "Nebula", title: "Hit by the Spinning Nebula", find: hitBy([69989, 70103], 2000, landed) },
    { name: "Blast", title: "Hit by the Demonic Blast", find: hitBy([71082], 1500, landed) },
    { name: "Feast", title: "Hit by a soul (Soul Feast)", find: hitBy([70567], 2000, landed) },
    { name: "Crash", title: "Hit by the Planet Crash", find: hitBy([69683], 1500, landed) },
  ],
  MAMA: [
    { name: "Wave", title: "Knocked back by the ring around MAMA (Blastwave)", find: hitBy([37408, 37103], 1500, landed) },
    { name: "Tantrum", title: "Hit by her Tantrum", find: hitBy([37391], 700, landed) },
    { name: "Orbs", title: "Hit by red or green orbs", find: hitBy([37173, 37450, 37437, 37180, 37172], 1000, landed) },
    { name: "Miasma", title: "Stood in a puddle of Nightmare Miasma", find: hitBy([37217], 1500, landed) },
    { name: "Pull", title: "Pulled in by a knight (Extraction)", find: hitBy([36903], 1500, landed) },
    { name: "Leap", title: "Hit by her leap", find: hitBy([37577], 1500, landed) },
  ],
  TempleOfFebe: [
    { name: "Gaze", title: "Hit by the turning wall (Envious Gaze)", find: hitBy([69814, 70790, 69601, 69829, 70538, 72200], 2000, landed) },
    { name: "Rage", title: "Hit by the Cry of Rage", find: hitBy([70235, 70261, 70668, 71005], 1500, landed) },
    { name: "Smash", title: "Hit by the Enraged Smash", find: hitBy([71124, 70681], 800, landed) },
    { name: "Intent", title: "Hit where a Malicious Intent appears", find: hitBy([70427, 70939], 1500, landed) },
  ],
  Boneskinner: [
    { name: "Grasp", title: "Hit by the claws from the ground (Grasp)", find: hitBy([58233], 1000, landed) },
    { name: "Cascade", title: "Hit by the stripes in front of its paws (Cascade)", find: hitBy([58653], 1000, landed) },
    { name: "Wind", title: "Hit by the cone (Death Wind)", find: hitBy([58546], 1000, landed) },
    { name: "Darkness", title: "Hit when it leaps and puts out the torches (Douse in Darkness)", find: hitBy([58809], 3000, landed) },
  ],
  Slothasor: [
    { name: "Poison", title: "Got the poison to drop with the special action key (Volatile Poison)", find: gained([34387]) },
    { name: "Tank", title: "Was the one he is after (Fixated)", find: gained([34508]) },
    { name: "Shrooms", title: "Ate a poisonous mushroom as a slubling", find: eatenMushrooms },
    { name: "Knocked", title: "Knocked down or launched", find: controlled(["knockdown", "launch", "float"]) },
    { name: "Feared", title: "Feared", find: controlled(["fear"]) },
  ],
  ValeGuardian: [
    { name: "Ported", title: "Teleported (Unstable Magic Spike)", find: hitBy(MAGIC_SPIKES, 500, landed) },
    { name: "Greens", title: "Stood in a green circle when it exploded", find: greensTaken(greensOfGuardian) },
  ],
  Gorseval: [
    { name: "Egged", title: "Trapped in an egg (Spectral Prison)", find: egged },
    { name: "Darkness", title: "Got the debuff of a dark orb (Spectral Darkness)", find: applied([SPECTRAL_DARKNESS]) },
    { name: "Knocked", title: "Thrown off their feet (Spectral Impact)", find: controlled(["knockdown", "launch", "float"]) },
  ],
  KeepConstruct: [
    { name: "White\norbs", title: "Collected white orbs", find: orbsCollected(34914, 35109) },
    { name: "Red\norbs", title: "Collected red orbs", find: orbsCollected(34972, 35091) },
  ],
  Xera: [
    { name: "Ported", title: "Sent to another platform (Hero's Departure)", find: gained([HEROS_DEPARTURE]) },
    { name: "Orbs", title: "Hit by a red orb from the middle of the main platform (Temporal Shred)", find: hitBy([35128, 34913], 2000, landed) },
    { name: "Key", title: "Got the special action key (Intervention)", find: gained([34956]) },
  ],
  ConjuredAmalgamate: [
    { name: "Swords\nthrown", title: "Swords thrown with the great sword (Conjured Slash)", isAmount: true, find: thrownSwords },
    { name: "Swords\npicked up", title: "Collected swords", isAmount: true, find: stacked([COLLECTED_SWORDS]) },
    { name: "Shields\npicked up", title: "Collected shields", isAmount: true, find: stacked([COLLECTED_SHIELDS]) },
  ],
  Sabetha: [
    { name: "Timed", title: "Got a timed bomb", find: gained([31485]) },
    { name: "Sapper", title: "Got a sapper bomb", find: gained([31473]) },
    { name: "Nuked", title: "Hit by the timed bomb of another player", find: nuked },
  ],
  Matthias: [
    { name: "Sacrif.", title: "Sacrificed", find: gained([SACRIFICE]) },
    { name: "Tornado", title: "Hit by a fire tornado (Fiery Vortex)", find: hitBy([34466], 2000) },
    { name: "Spirits", title: "Walked into a spirit (Surrender)", find: hitBy([34413], 1000) },
    { name: "Poisoned", title: "Got the poison that a fountain takes away (Corruption)", find: gained([34416]) },
    { name: "Wells", title: "Got the blood to place with the special action key (Unstable Blood Magic)", find: gained([34450]) },
    { name: "Bombed", title: "Hit by the bomb of another player (Zealous Benediction)", find: fromOthers(34528, 34511) },
  ],
  Cairn: [{ name: "Lifted", title: "Lifted by a green circle, without stability", find: hitBy(CAIRN_GREENS, 1500, withoutStability) }, { name: "Greens", title: "Stood in a green circle when it triggered", find: greensTaken(greensOf) }, { name: "Ported", title: "Teleported (Displacement)", find: hitBy([DISPLACEMENT], 500) }],
  Samarog: [
    { name: "Tank CC", title: "Jumped on while his defiance bar is up (Brutalize)", find: gained([38199]) },
    { name: "Waves", title: "Hit by a shock wave", find: hitBy([SHOCKWAVE], 500, landed) },
    { name: "Swings", title: "Hit by a swing of his spear (Prisoner Sweep, Bludgeon)", find: hitBy(SPEAR_SWINGS, 1000, landed) },
    { name: "Big\ngreen", title: "Had the large green circle and stood together with the other one (Inevitable Betrayal)", find: greenDone(0) },
    { name: "Small\ngreen", title: "Had the small green circle and stood together with the other one (Inevitable Betrayal)", find: greenDone(1) },
    { name: "Failed\ngreen", title: "Had a green circle, and the two did not stand together (Inevitable Betrayal)", find: greenFailed },
  ],
  MursaatOverseer: [
    { name: "Claim", title: "Claimed a tile (Claim)", find: claimed },
    { name: "Dispel", title: "Removed the shield of a Jade Scout (Dispel)", find: dispelled },
  ],
  Deimos: [
    { name: "Tears", title: "Collected a tear (Tear Instability)", find: gained([TEAR_INSTABILITY]) },
    { name: "Pizza", title: "Knocked back by a pizza slice (Annihilate)", find: hitBy(ANNIHILATE, 1000, (hit, player) => landed(hit) && withoutStability(hit, player)) },
    {
      name: "Black",
      title: "Triggered a black oil",
      find: (context) => (context.events.isSummary ? undefined : oilTriggers(context).map(({ time, player }) => ({ time, player: player.id, amount: 1 }))),
    },
  ],
  Dhuum: [
    { name: "Bombs", title: "Got the bomb (Arcing Affliction)", find: gained([47646]) },
    { name: "Shackles", title: "Chained to another player (Soul Shackle)", find: shackled },
    { name: "Echo", title: "Picked up by Ender's Echo", find: pickedUp },
  ],
  TwinLargos: [
    { name: "Puddles", title: "Placed a water field (Tidal Pool)", find: gained([TIDAL_POOL]) },
    { name: "Bubbled", title: "Floated in a bubble (Aquatic Detainment)", find: gained([AQUATIC_DETAINMENT]) },
    { name: "Dashed", title: "Hit by the dash of Nikare (Vapor Rush)", find: hitBy([VAPOR_RUSH], 500, landed) },
    { name: "Stripped", title: "Boons taken away by Kenut", find: strippedBy(KENUT) },
  ],
  SoullessHorror: [{ name: "Stripped", title: "Boons taken away by a flying scythe (Spinning Scythe)", find: strippedBy(SPINNING_SCYTHE) }],
  QadimThePeerless: [
    { name: "Floated", title: "Floated above the platform while others brought orbs", find: floated },
    { name: "Golden\norbs", title: "Collected golden orbs for the floating player (Rebellious Power)", find: broughtOrbs },
    { name: "Arrow", title: "Aimed the arrow (Caustic Chaos)", find: aimedAt },
    { name: "Tether", title: "Caught the red tether from another player (Sapping Surge)", find: caughtTether },
    { name: "Magma", title: "Hit by magma on the ground", find: hitBy(MAGMA_FIELDS, 2000, landed) },
    { name: "Lightning", title: "Hit by lightning (Rain of Chaos, Brandstorm)", find: hitBy(LIGHTNING_HITS, 1000, landed) },
  ],
  Sabir: [
    { name: "Key", title: "Used the special action key (Flash Discharge)", find: discharges },
    /* the buff of the one who is caught by a tornado, not by the winds between the platforms */
    { name: "Updrafts", title: "Took a tornado in the fight", find: gained([56305]) },
  ],
  Adina: [
    { name: "Blind", title: "Blinded (Radiant Blindness)", find: gained([56593]) },
    { name: "Pillar", title: "Chosen for a pillar", find: marked(["591BDFC7F39F7949B1BE60267D3CF437"]) },
  ],
  GreerTheBlightbringer: [
    { name: "Knocked", title: "Knocked away by Rake the Rot or Sweep the Mold, without stability", find: hitBy(GREER_KNOCKS, 1500, withoutStability) },
    { name: "Stripped", title: "Boons taken away by a wave (Wave of Corruption)", find: strippedByWave },
    { name: "Orbs", title: "Stopped an orb on its way to Greer (Empowering Blast)", find: removedOrbs },
    { name: "Corona", title: "Got the red circle and has to stay away from the others (Infectious Rot, Plague Rot)", find: gained([74900, 74883]) },
  ],
  DecimaTheStormsinger: [
    { name: "Arrow", title: "Target of an arrow (Fluxlance)", find: gained(FLUXLANCE_TARGETS) },
    { name: "Red", title: "Target of the red arrow", find: gained([74845]) },
    { name: "Greens", title: "Green orbs collected", find: orbsAbsorbed },
  ],
  UraTheSteamshrieker: [
    { name: "Bubble", title: "Target of a bubble (Pressure Blast)", find: gained([75067]) },
    { name: "Donut", title: "Target of a ring (Steam Prison)", find: marked(["093D22A7DBFB0D4ABA9424225954DB68"]) },
    { name: "Geyser", title: "Target of a sulfuric geyser", find: marked(["EE7B17875C502A499B2DCA60C3A44602", "69D4F4DFC0E74249AF1426C0B6E127E3"]) },
  ],
};

/* ---------------------------------------------------------------- timeline */

/** Casts of the boss, from their start to `until` after it, or to their end */
function castMarks({ replay }: EncounterContext, name: string, color: string, skills: Record<number, number | undefined>): Highlight[] {
  return replay.bosses.flatMap((id) =>
    replay.actors[id].casts.filter(({ skill }) => skill in skills).map(({ skill, start, end }) => ({ name, start, end: skills[skill] === undefined ? end : Math.min(end, start + skills[skill]), color })),
  );
}

/** Those who are sent away at nearly the same time go together. */
const SAME_PORT = 1000;

/** When Xera sends players to the other platforms */
function portMarks(context: EncounterContext): Highlight[] {
  const ports = gained([HEROS_DEPARTURE])(context) ?? [];
  const marks: Highlight[] = [];
  for (const { time, player } of ports) {
    const last = marks.at(-1);
    if (last && time - last.start < SAME_PORT) last.players!.push(player);
    else marks.push({ name: "Port", start: time, end: time, color: "#5cd0ff", players: [player] });
  }
  return marks;
}

/** While it is cast, he throws everybody back until his defiance bar is broken. */
const ELECTRICAL_REPULSION = 56403;
/** It spares only those who stand in the safe circles. */
const FURY_OF_THE_STORM = 56372;
function sabirMarks(context: EncounterContext): Highlight[] {
  return [
    ...castMarks(context, "Defiance bar (Electrical Repulsion)", "#5fe8ec", { [ELECTRICAL_REPULSION]: undefined }),
    ...castMarks(context, "Safe circles (Fury of the Storm)", "#8fffd0", { [FURY_OF_THE_STORM]: undefined }),
  ];
}

/** The construct is gone while the green circles are there, and players have the colour of their orbs while they collect them. */
function constructMarks({ replay }: EncounterContext): Highlight[] {
  const absent = replay.actors.find((actor) => actor.speciesId === 16235)?.absent;
  const greens = [...(absent?.times ?? [])].flatMap((start, index) => (absent!.values[index] === 1 ? [{ name: "Green circles", start, end: absent!.times[index + 1] ?? replay.end, color: "#3ee05a" }] : []));
  const orbs: Highlight[] = [];
  for (const span of replay.actors.flatMap((actor) => (actor.kind === "player" ? timesWith(actor, 35109) : [])).sort((a, b) => a.start - b.start)) {
    const last = orbs.at(-1);
    if (last && span.start <= last.end) last.end = Math.max(last.end, span.end);
    else orbs.push({ ...span, name: "Orbs", color: "#ffffff" });
  }
  return [...greens, ...orbs].sort((a, b) => a.start - b.start);
}

/** Who is sacrificed hangs there with a defiance bar, which the others have to break */
function sacrificeMarks({ replay }: EncounterContext): Highlight[] {
  return replay.actors.flatMap((actor) => (actor.kind === "player" ? timesWith(actor, SACRIFICE).map(({ start, end }) => ({ name: "Defiance bar (Sacrifice)", start, end, color: "#5fe8ec", players: [actor.id] })) : []));
}

/** What has to be killed in the split phases, by species: the souls of Gorseval, and the guardians of the Vale Guardian in their colors */
const SPLIT_KILLS: Record<number, [name: string, color: string]> = {
  15434: ["Soul killed", "#ff9a3c"],
  15433: ["Red guardian killed", "#ff5a4a"],
  15431: ["Blue guardian killed", "#4a9bff"],
  15420: ["Green guardian killed", "#3ee05a"],
};

/** When each of them was killed */
function killMarks({ replay }: EncounterContext): Highlight[] {
  return replay.actors.flatMap(({ speciesId, life: { times, values } }) => {
    const time = times[values.indexOf(LifeState.Dead)];
    if (!(speciesId in SPLIT_KILLS) || time === undefined) return [];
    const [name, color] = SPLIT_KILLS[speciesId];
    return [{ name, start: time, end: time, color }];
  });
}

/** The defiance bars of those named here, by species, until their death. Several of a kind have one mark. */
function barMarks(names: Record<number, string>) {
  return ({ replay }: EncounterContext): Highlight[] =>
    Object.values(names).flatMap((name) => {
      const bars = replay.actors.filter((actor) => names[actor.speciesId] === name).flatMap((actor) => barTimes(actor, goneAt(actor)));
      const color = bars[0]?.color;
      return mergeSpans(bars.filter(({ start, end }) => end > start)).map(({ start, end }) => ({ name: `Defiance bar (${name})`, start, end, color }));
    });
}

/** While the walls of sand on Adina's rays turn around her */
function quakeMarks({ replay }: EncounterContext): Highlight[] {
  /* the walls of one quake turn together */
  const turns = new Map(replay.fixtures.filter(({ kind }) => kind === "sand-wall").map(({ states: { times } }) => [times[1], times[2]]));
  return [...turns].flatMap(([start, end]) => (start < replay.end ? [{ name: "Rotating walls", start, end: Math.min(end, replay.end), color: "#ff9a3c" }] : []));
}

/** Below this share of his health the ritual is on, and Ender's Echo takes everybody */
const RITUAL_HEALTH = 15;

/** Whom Ender's Echo picks up, in the challenge mode */
function echoMarks(context: EncounterContext): Highlight[] {
  return (pickedUp(context) ?? [])
    .filter(({ time }) => (bossHealthAt(context.replay, time) ?? 0) > RITUAL_HEALTH)
    .map(({ time, player }) => ({ name: "Ender's Echo", start: time, end: time, color: "#5cffc8", players: [player] }));
}

const MARKS: Record<string, ((context: EncounterContext) => Highlight[]) | undefined> = {
  Boneskinner: (context) => [...castMarks(context, "Defiance bar", "#5fe8ec", { 58787: undefined }), ...castMarks(context, "Douse in Darkness", "#c77dff", { 58809: undefined })],
  IcebroodConstruct: (context) => castMarks(context, "Deadly Ice Shock Wave", "#ff5a4a", { 57832: undefined }),
  Deimos: oilMarks,
  Gorseval: killMarks,
  TwinLargos: barMarks({ 21105: "Nikare", 21089: "Kenut" }),
  /* others have a bar all the time, which is not one to break */
  Qadim: barMarks({ 20934: "Qadim", 21285: "Hydra", 21218: "Reaper of Flesh", 21073: "Apocalypse Bringer", 21183: "Wyvern Patriarch" }),
  ValeGuardian: killMarks,
  Sabir: sabirMarks,
  Xera: portMarks,
  KeepConstruct: constructMarks,
  /* players put up reflects against these */
  Matthias: (context) => [...castMarks(context, "Projectiles (Blood Shards)", "#ff5a8a", { 34480: undefined, 34440: undefined }), ...sacrificeMarks(context)],
  /* asleep with a defiance bar */
  Slothasor: (context) => castMarks(context, "Defiance bar (Narcolepsy)", "#5fe8ec", { 34515: undefined }),
  /* until the circles trigger, see src/encounters/cairn.ts */
  Cairn: (context) => castMarks(context, "Green circles", "#3ee05a", { 37611: 6300, 37629: 3300, 37642: 6300, 37673: 6300, 38074: 6300, 38302: 3300 }),
  SoullessHorror: (context) => castMarks(context, "Defiance bar (Howling Death)", "#5fe8ec", { 48662: undefined }),
  Dhuum: (context) => [...castMarks(context, "Dip (Death Mark)", "#ffa03c", { 48176: undefined }), ...castMarks(context, "Suck in (Cataclysmic Cycle)", "#c77dff", { 48398: undefined }), ...echoMarks(context)],
  Adina: quakeMarks,
};

/** Adds the counted mechanics and the marks of the timeline. It runs after the module of the boss. */
export function addMechanics(context: EncounterContext): void {
  const { replay } = context;
  const mechanics = (COLUMNS[replay.encounter] ?? []).flatMap(({ name, title, isAmount, find }): Mechanic[] => {
    const events = find(context);
    return events ? [{ name, title, isAmount, events }] : [];
  });
  if (mechanics.length > 0) replay.mechanics = mechanics;
  const marks = MARKS[replay.encounter]?.(context) ?? [];
  if (marks.length > 0) replay.highlights = [...(replay.highlights ?? []), ...marks].sort((a, b) => a.start - b.start);
}
