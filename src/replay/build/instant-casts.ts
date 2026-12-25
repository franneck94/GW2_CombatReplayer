/*
 * Many skills have no animation, so arcdps does not log when they are used. Their buffs, hits, effects and projectiles
 * still show it. The rules are from Elite Insights, see scripts/lib/elite-insights.mjs.
 */
import { instantCasts, PROFESSION_NAMES, skills, specs, type InstantCastRule } from "../../data/index.ts";
import { indexAt } from "../tracks.ts";
import { ownerOf, type Agent } from "./agents.ts";
import type { Events } from "./events.ts";

const DEFAULT_COOLDOWN = 50;
/** Things that belong together can be logged at slightly different times. */
const SAME_TIME = 15;
const ANIMATION_TOLERANCE = 100;
const MINION_COMMAND_BUFF = 59536;
const KIT_SET = 2;
const KITS = Object.entries(skills).filter(([, skill]) => skill?.bundle && skill.professions?.includes("Engineer"));

interface Trigger {
  time: number;
  agent: Agent | undefined;
  duration?: number;
}

export interface InstantCast {
  time: number;
  agent: Agent;
  skill: number;
}

export function professionOf(agent: Agent): string {
  return PROFESSION_NAMES[agent.profession] ?? "";
}

export function specOf(agent: Agent): string {
  return specs[agent.elite]?.name ?? professionOf(agent);
}

function groupBy<K, T>(items: T[], key: (item: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const group = groups.get(key(item));
    if (group) group.push(item);
    else groups.set(key(item), [item]);
  }
  return groups;
}

class InstantCastSearch {
  private readonly applies;
  private readonly losses;
  private readonly hits;
  private readonly effects;
  private readonly missiles;
  private readonly minionCasts;

  constructor(events: Events) {
    this.applies = groupBy(events.buffApplies, (apply) => apply.buff);
    this.losses = groupBy(events.buffLosses, (loss) => loss.buff);
    this.hits = groupBy(events.hits, (hit) => hit.skill);
    this.effects = groupBy(events.effects, (effect) => effect.guid);
    this.missiles = groupBy(events.missiles, (missile) => missile.skill);
    const minions = [...events.histories].filter(([agent]) => agent.master);
    this.minionCasts = groupBy(
      minions.flatMap(([agent, { casts }]) => casts.map((cast) => ({ time: cast.start, skill: cast.skill, agent }))),
      (cast) => cast.skill,
    );
  }

  find(rule: InstantCastRule): InstantCast[] {
    const casts: InstantCast[] = [];
    const lastTimes = new Map<Agent, number>();
    const cooldown = rule.cooldown ?? DEFAULT_COOLDOWN;
    for (const trigger of this.triggers(rule)) {
      const isMinion = rule.minions || rule.kind === "minionCommand" || rule.kind === "minionCast";
      if (rule.species !== undefined && trigger.agent?.speciesId !== rule.species) continue;
      const agent = trigger.agent && isMinion ? ownerOf(trigger.agent) : trigger.agent;
      if (agent?.kind !== "player" || !this.isAllowed(rule, agent, trigger)) continue;
      const isRepeated = trigger.time - (lastTimes.get(agent) ?? -Infinity) < cooldown;
      lastTimes.set(agent, trigger.time);
      if (!isRepeated) casts.push({ time: trigger.time + (rule.offset ?? 0), agent, skill: rule.skill });
    }
    return casts;
  }

  private triggers(rule: InstantCastRule): Trigger[] {
    const id = rule.key as number;
    const guid = rule.key as string;
    switch (rule.kind) {
      case "buffGain":
        return (this.applies.get(id) ?? []).map(({ time, target, duration }) => ({ time, agent: target, duration }));
      case "buffLoss":
        return (this.losses.get(id) ?? []).map(({ time, target }) => ({ time, agent: target }));
      case "buffGive":
        return (this.applies.get(id) ?? []).map(({ time, source }) => ({ time, agent: source }));
      case "damage":
        return (this.hits.get(id) ?? []).map(({ time, source }) => ({ time, agent: source }));
      case "effect":
        return (this.effects.get(guid) ?? []).map(({ time, source }) => ({ time, agent: source }));
      case "effectOnSelf":
        return (this.effects.get(guid) ?? []).map(({ time, anchor }) => ({ time, agent: anchor }));
      case "missile":
        return (this.missiles.get(id) ?? []).map(({ start, source }) => ({ time: start, agent: source }));
      case "minionCommand":
        return (this.applies.get(MINION_COMMAND_BUFF) ?? [])
          .filter(({ target }) => target.kind === "npc" && target.speciesId === id && target.master)
          .map(({ time, target }) => ({ time, agent: target }));
      case "minionCast":
        return this.minionCasts.get(id) ?? [];
    }
  }

  private isAllowed(rule: InstantCastRule, agent: Agent, trigger: Trigger): boolean {
    if (rule.spec && specOf(agent) !== rule.spec) return false;
    if (rule.notSpec && specOf(agent) === rule.notSpec) return false;
    if (rule.profession && professionOf(agent) !== rule.profession) return false;
    if (rule.duration !== undefined && Math.abs((trigger.duration ?? 0) - rule.duration) > SAME_TIME) return false;
    if (rule.hit !== undefined && !this.hasHit(rule.hit, agent, trigger.time)) return false;
    if (rule.noHit !== undefined && this.hasHit(rule.noHit, agent, trigger.time)) return false;
    if (rule.effect && !this.hasEffect(rule.effect, agent, trigger.time)) return false;
    if (rule.noEffect && this.hasEffect(rule.noEffect, agent, trigger.time)) return false;
    return (rule.with ?? []).every((guid) => this.hasEffect(guid, agent, trigger.time));
  }

  private hasHit(skill: number, agent: Agent, time: number): boolean {
    return (this.hits.get(skill) ?? []).some((hit) => hit.source === agent && Math.abs(hit.time - time) <= SAME_TIME);
  }

  private hasEffect(guid: string, agent: Agent, time: number): boolean {
    return (this.effects.get(guid) ?? []).some((effect) => (effect.source === agent || effect.anchor === agent) && Math.abs(effect.time - time) <= SAME_TIME);
  }
}

/** Engineers swap to a kit without an animation. The next skill shows which one it was. */
function findKits(events: Events): InstantCast[] {
  const found: InstantCast[] = [];
  for (const [agent, history] of events.histories) {
    if (professionOf(agent) !== "Engineer") continue;
    const { times, values } = history.weaponSet.build();
    let lastSwap = -1;
    for (const cast of history.casts) {
      const swap = indexAt(times, cast.start);
      const kit = KITS.find(([, skill]) => skill!.bundle!.includes(cast.skill));
      if (!kit || values[swap] !== KIT_SET || swap === lastSwap) continue;
      found.push({ time: times[swap], agent, skill: Number(kit[0]) });
      lastSwap = swap;
    }
  }
  return found;
}

/** Adds the instant casts to those with an animation. */
export function addInstantCasts(events: Events): void {
  const search = new InstantCastSearch(events);
  for (const { time, agent, skill } of [...findKits(events), ...instantCasts.flatMap((rule) => search.find(rule))]) {
    const casts = events.histories.get(agent)?.casts;
    const isKnown = casts?.some((cast) => cast.skill === skill && time >= cast.start - ANIMATION_TOLERANCE && time <= cast.end + ANIMATION_TOLERANCE);
    if (!casts || isKnown) continue;
    casts.push({ skill, start: time, end: time, duration: 0, isInstant: true, isCancelled: false, target: undefined, slot: -1, ready: time });
  }
  for (const history of events.histories.values()) history.casts.sort((a, b) => a.start - b.start);
}
