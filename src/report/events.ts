/*
 * Turns a report of Elite Insights into the same events as a log, so that everything else works for both.
 * A report does not contain single hits, effects and missiles. Its damage is known for each second.
 * Areas on the ground and more enemies come from the page of the website, see page.ts.
 */
import { encounters, minions as minionRoles, PROFESSION_NAMES, skills, specs } from "../data/index.ts";
import { ownerOf, type Agent } from "../replay/build/agents.ts";
import { AgentHistory, LONG_AGO, type Events, type RawBoonChange, type RawBuffApply, type RawArea, type RawBuffLoss, type RawHit } from "../replay/build/events.ts";
import { ALIASES } from "../replay/build/skill-bar.ts";
import { DefianceState, HitKind, LifeState } from "../replay/model.ts";
import type { StepTrackBuilder } from "../replay/tracks.ts";
import type { Interval, Report, ReportBuff, ReportConsumable, ReportPath, ReportPlayer, ReportRotation, ReportTarget, States } from "./format.ts";
import { placeOnMap } from "./map.ts";
import { areasOf, mobsOf, readPage, type Page } from "./page.ts";

const NO_ELITE = 0;
const WEAPON_SWAP = -2;
const SECOND = 1000;
/** Swapping to a kit or a transformation is logged a moment after its skill. */
const ENTER_DELAY = 100;
/** See Actor.weaponSet */
const KIT_SET = 2;
const TRANSFORM_SET = 3;
const LAND_SETS = [4, 5];
/** Nobody walks that far from one position to the next, in inches. */
const MAX_WAY = 400;

const professionCodes = new Map(Object.entries(PROFESSION_NAMES).map(([code, name]) => [name, Number(code)]));
const eliteCodes = new Map(Object.entries(specs).map(([id, info]) => [info!.name, { elite: Number(id), profession: professionCodes.get(info!.profession) ?? 0 }]));

function professionOf(name: string): { profession: number; elite: number } {
  const profession = professionCodes.get(name);
  return profession === undefined ? (eliteCodes.get(name) ?? { profession: 0, elite: NO_ELITE }) : { profession, elite: NO_ELITE };
}

/** The same kit can have several ids. Logs use the first one of them. */
const kits = new Map<string, number>();
for (const [id, skill] of Object.entries(skills)) if (skill?.bundle && skill.name && !kits.has(skill.name)) kits.set(skill.name, Number(id));
const kitSkills = new Set(Object.values(skills).flatMap((skill) => skill?.bundle ?? []));

/** Where a skill has to come from. Undefined if it does not show that, for example with the same weapon in both sets */
function setOf(id: number, hands: string[][]): number | undefined {
  const { slot, weapon = "" } = skills[id] ?? {};
  if (!slot?.startsWith("Weapon")) return undefined;
  if (kitSkills.has(id)) return KIT_SET;
  const [first, second] = hands.map((set) => set.includes(weapon));
  if (first !== second) return LAND_SETS[first ? 0 : 1];
  return first ? undefined : TRANSFORM_SET;
}

function mostFrequent(sets: (number | undefined)[]): number | undefined {
  const counts = new Map<number, number>();
  for (const set of sets) if (set !== undefined) counts.set(set, (counts.get(set) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** The time between the intervals */
function without([start, end]: Interval, gaps: Interval[] = []): Interval[] {
  const spans: Interval[] = [];
  let from = start;
  for (const [gapStart, gapEnd] of gaps.toSorted((a, b) => a[0] - b[0])) {
    if (gapStart >= end) break;
    if (gapStart > from) spans.push([from, gapStart]);
    from = Math.max(from, gapEnd);
  }
  if (from < end) spans.push([from, end]);
  return spans;
}

function addStates(track: StepTrackBuilder, states: States = []): void {
  for (const [time, value] of states) track.push(time, value);
}

class ReportEvents implements Events {
  readonly agents: { agents: Agent[] } = { agents: [] };
  readonly histories = new Map<Agent, AgentHistory>();
  readonly hits: RawHit[] = [];
  readonly buffApplies: RawBuffApply[] = [];
  /* a report does not say who was knocked down */
  readonly controls: Events["controls"] = [];
  readonly buffLosses: RawBuffLoss[] = [];
  /* a report does not have the single stacks */
  readonly boonChanges: RawBoonChange[] = [];
  readonly effects = [];
  readonly missiles = [];
  readonly attackTargets = new Map<Agent, Agent>();
  readonly squadMarkers = [];
  areas: RawArea[] = [];
  readonly recorder: Agent | undefined;
  readonly origin = 0;
  readonly start = 0;
  readonly end: number;
  readonly hasReward: boolean;
  readonly mapId: number;
  readonly gameBuild: number;
  readonly startedAt: number;
  readonly isSummary = true;

  private readonly toPlace;
  private readonly interval: number;
  private readonly targets: Agent[];
  private readonly byId = new Map<string, Agent>();
  private readonly byName = new Map<string, Agent>();

  constructor(private readonly report: Report) {
    this.end = report.durationMS ?? Math.max(...report.phases.map((phase) => phase.end));
    this.hasReward = report.success;
    this.mapId = report.mapID ?? 0;
    this.gameBuild = report.gW2Build ?? 0;
    this.startedAt = startOf(report);
    this.toPlace = placeOnMap(report);
    this.interval = report.combatReplayMetaData!.pollingRate;

    const players = report.players.map((player) => this.addPlayer(player));
    this.targets = report.targets.map((target) => this.addTarget(target));
    this.recorder = players.find((_, index) => {
      const { account, name } = report.players[index];
      return report.recordedAccountBy ? account === report.recordedAccountBy : name === report.recordedBy;
    });
    /* these refer to the others, so all of them have to be there */
    report.players.forEach((player, index) => {
      this.addBuffs(players[index], player.buffUptimes);
      this.addConsumables(players[index], player.consumables);
      this.addCasts(players[index], player.rotation);
      this.addWeaponSets(players[index], player);
      this.addMinions(players[index], player);
      this.addDamage(players[index], player);
    });
    report.targets.forEach((target, index) => {
      this.addBuffs(this.targets[index], target.buffs);
      this.addCasts(this.targets[index], target.rotation);
      this.addDefiance(this.targets[index], target, index);
    });
    const page = readPage(report.page);
    try {
      if (page) this.addPage(page);
    } catch {
      /* a page that changed must not cost the replay of the report */
    }
    for (const { casts } of this.histories.values()) casts.sort((a, b) => a.start - b.start);
    this.buffApplies.sort((a, b) => a.time - b.time);
    this.buffLosses.sort((a, b) => a.time - b.time);
  }

  private addAgent(agent: Pick<Agent, "kind" | "name"> & Partial<Agent>, path: ReportPath | undefined, aware: Interval): Agent {
    const index = this.agents.agents.length;
    const [start, end] = [Math.max(aware[0], 0), Math.min(aware[1], this.end)];
    const added: Agent = {
      address: BigInt(index + 1), index, instance: 0, speciesId: 0, profession: 0, elite: NO_ELITE, healing: 0, hitboxWidth: 0, hitboxHeight: 0, account: "", subgroup: 0,
      start, end, presence: without([start, end], path?.dc), isDead: false, ...agent,
    };
    this.agents.agents.push(added);
    this.histories.set(added, this.readPath(path));
    return added;
  }

  private remember(agent: Agent, id: number | undefined, name: string): Agent {
    if (id !== undefined) this.byId.set(`u${id}`, agent);
    if (!this.byName.has(name)) this.byName.set(name, agent);
    return agent;
  }

  private addPlayer(player: ReportPlayer): Agent {
    const { name, account, group: subgroup, instanceID: instance = 0, hitboxWidth = 48, hitboxHeight = 240 } = player;
    const kind = !player.friendlyNPC ? "player" : player.profession === "Gadget" ? "gadget" : "npc";
    /* reports do not have the species of those who help the squad, so it is only known if there can be just one */
    const helpers = kind === "npc" ? (encounters[this.report.triggerID]?.friendly ?? []) : [];
    const speciesId = helpers.length === 1 ? helpers[0] : 0;
    const agent = this.addAgent({ kind, speciesId, name, account: account.replace(/^:/, ""), subgroup, instance, hitboxWidth, hitboxHeight, ...professionOf(player.profession) }, player.combatReplayData, [player.firstAware ?? 0, player.lastAware ?? this.end]);
    this.addHealth(agent, player);
    this.histories.get(agent)!.isCommander = player.hasCommanderTag ?? false;
    return this.remember(agent, player.uniqueID, name);
  }

  private addTarget(target: ReportTarget): Agent {
    const { id: speciesId, name, instanceID: instance = 0, hitboxWidth = 0, hitboxHeight = 0 } = target;
    const agent = this.addAgent({ kind: "npc", speciesId, name, instance, hitboxWidth, hitboxHeight }, target.combatReplayData, [target.firstAware ?? 0, target.lastAware ?? this.end]);
    this.addHealth(agent, target);
    return this.remember(agent, target.uniqueID, name);
  }

  private addPage(page: Page): void {
    for (const { actor, species: speciesId, path } of mobsOf(page, this.report.triggerID)) {
      if (this.byId.has(`u${actor.id}`)) continue;
      const agent = this.addAgent({ kind: "npc", speciesId, name: "", hitboxWidth: actor.hitboxWidth ?? 48, hitboxHeight: 240, isDrawn: true }, path, [path.start, path.end]);
      this.byId.set(`u${actor.id}`, agent);
    }
    const toPlace = placeOnMap({ ...this.report, combatReplayMetaData: page });
    this.areas = areasOf(page, this.report.triggerID, (id) => (id === undefined ? undefined : this.byId.get(`u${id}`)), toPlace, this.end);
  }

  /** The positions are at fixed times for everybody, starting with the first of them after the actor appeared. */
  private readPath(path: ReportPath | undefined): AgentHistory {
    const history = new AgentHistory();
    if (!path) return history;
    const first = Math.ceil(Math.max(path.start, 0) / this.interval);
    let previous: number[] | undefined;
    path.positions?.forEach(([pixelX, pixelY], index) => {
      const point = this.toPlace(pixelX, pixelY);
      const isJump = previous !== undefined && Math.hypot(point[0] - previous[0], point[1] - previous[1]) > MAX_WAY;
      history.addPoint((first + index) * this.interval, point, isJump);
      previous = point;
    });
    path.orientations?.forEach((degrees, index) => history.facing.push((first + index) * this.interval, (-degrees * Math.PI) / 180));

    const changes = new Map<number, number>();
    const add = (intervals: Interval[] = [], state: number) => {
      for (const [, end] of intervals) if (end <= this.end) changes.set(end, changes.get(end) ?? LifeState.Alive);
      for (const [start] of intervals) if (start <= this.end) changes.set(start, Math.max(state, changes.get(start) ?? state));
    };
    add(path.down, LifeState.Down);
    add(path.dead, LifeState.Dead);
    for (const [time, state] of [...changes].sort((a, b) => a[0] - b[0])) history.life.push(time, state);
    return history;
  }

  private addHealth(agent: Agent, { totalHealth = 0, healthPercents, barrierPercents }: ReportPlayer | ReportTarget): void {
    const history = this.histories.get(agent)!;
    history.maxHealth = Math.max(0, totalHealth);
    addStates(history.health, healthPercents);
    addStates(history.barrier, barrierPercents);
  }

  private addDefiance(agent: Agent, { breakbarPercents = [] }: ReportTarget, target: number): void {
    const history = this.histories.get(agent)!;
    addStates(history.defiance, breakbarPercents);
    const phases = this.report.phases.filter((phase) => phase.breakbarPhase && phase.targets?.includes(target));
    if (phases.length === 0) return;
    history.defianceState.push(LONG_AGO, DefianceState.None);
    for (const { start, end } of phases) {
      history.defianceState.push(start, DefianceState.Active);
      history.defianceState.push(end, DefianceState.None);
    }
  }

  /** How long a buff was planned to last is not known, but how long it really did. */
  private addBuffs(agent: Agent, buffs: ReportBuff[] = []): void {
    const history = this.histories.get(agent)!;
    for (const { id, states = [], statesPerSource = {} } of buffs) {
      const stacks = history.stacksOf(id);
      this.eachSpan(states, (end, changes) => {
        for (const [time, count] of changes) stacks.record(time, count, end);
        if (end >= this.end) return;
        stacks.record(end, 0, end);
        this.buffLosses.push({ time: end, buff: id, target: agent });
      });
      for (const [name, own] of Object.entries(statesPerSource)) {
        const source = this.byName.get(name);
        this.eachSpan(own, (end, changes) => {
          let previous = 0;
          for (const [time, count] of changes) {
            if (count > previous) this.buffApplies.push({ time, buff: id, source, target: agent, duration: end - time });
            previous = count;
          }
        });
      }
    }
  }

  /** Reports only say when they were used, or what was left of them at the start. */
  private addConsumables(agent: Agent, consumables: ReportConsumable[] = []): void {
    const history = this.histories.get(agent)!;
    for (const { id, time, duration, stack = 1 } of consumables.toSorted((a, b) => a.time - b.time)) history.stacksOf(id).record(time, stack, time + duration);
  }

  /** Everything from when somebody got a buff until it was gone */
  private eachSpan(states: States, read: (end: number, changes: States) => void): void {
    let changes: States = [];
    for (const state of states) {
      if (state[1] > 0) changes.push(state);
      else if (changes.length > 0) {
        read(state[0], changes);
        changes = [];
      }
    }
    if (changes.length > 0) read(this.end, changes);
  }

  private addCasts(agent: Agent, rotation: ReportRotation[] = [], isIts: (time: number) => boolean = () => true): void {
    const { casts } = this.histories.get(agent)!;
    for (const { id, skills: uses } of rotation) {
      const info = this.report.skillMap?.[`s${id}`];
      /* the negative ones are what Elite Insights adds itself, like swaps and jumps */
      if ((id < 0 && !(id in ALIASES)) || info?.isTraitProc || info?.isGearProc || info?.isUnconditionalProc) continue;
      const skill = kits.get(skills[id]?.name ?? "") ?? id;
      for (const { castTime: start, duration, timeGained = 0, expectedReturnControlDuration = 0, target } of uses) {
        if (!isIts(start)) continue;
        const isCancelled = timeGained < 0;
        casts.push({
          skill, start, end: start + duration, duration: Math.max(1, isCancelled ? Math.max(duration, expectedReturnControlDuration) : duration),
          isInstant: duration <= 1 || (info?.isInstantCast ?? false),
          isCancelled, target: this.byId.get(target ?? ""), slot: -1, ready: start,
        });
      }
    }
  }

  /**
   * The report knows when somebody swapped, but not to what. The skills until the next time show it.
   * Without any, it is the other weapon set, or the same as before after a kit or a transformation.
   * Those with only one weapon set can only have swapped to a kit.
   */
  private addWeaponSets(agent: Agent, { rotation = [], weapons = [] }: ReportPlayer): void {
    const { weaponSet, casts } = this.histories.get(agent)!;
    const swaps = (rotation.find(({ id }) => id === WEAPON_SWAP)?.skills ?? []).map((swap) => swap.castTime).sort((a, b) => a - b);
    if (swaps.length === 0) return;
    const hands = LAND_SETS.map((_, index) => weapons.slice(index * 2, index * 2 + 2));
    const starts = [-Infinity, ...swaps];
    const seen = starts.map((start, index) => {
      const entered = casts.filter((cast) => Math.abs(cast.start - start) <= ENTER_DELAY).map(({ skill }) => skills[skill]);
      if (entered.some((skill) => skill?.bundle)) return KIT_SET;
      if (entered.some((skill) => skill?.transform)) return TRANSFORM_SET;
      return mostFrequent(casts.filter((cast) => cast.start >= start && cast.start < (starts[index + 1] ?? Infinity)).map(({ skill }) => setOf(skill, hands)));
    });

    const hasOneSet = hands[1].every((weapon) => weapon === "Unknown") && casts.some(({ skill }) => skills[skill]?.bundle);
    seen.forEach((set, index) => {
      if (hasOneSet && index > 0 && set === undefined && seen[index - 1] === LAND_SETS[0]) seen[index] = KIT_SET;
    });
    const isLand = (set: number | undefined) => set === undefined || LAND_SETS.includes(set);
    const other = (set: number) => (set === LAND_SETS[0] ? LAND_SETS[1] : LAND_SETS[0]);
    /* the weapon set at the start, from the first one that is known */
    const firstKnown = seen.findIndex((set) => set !== undefined && isLand(set));
    let land = seen[firstKnown] ?? LAND_SETS[0];
    for (let index = firstKnown; index > 0; index--) if (isLand(seen[index]) && isLand(seen[index - 1])) land = other(land);
    let wasLand = false;
    seen.forEach((set, index) => {
      if (isLand(set)) land = set ?? (wasLand ? other(land) : land);
      wasLand = isLand(set);
      weaponSet.push(index === 0 ? LONG_AGO : starts[index], isLand(set) ? land : set!);
    });
  }

  private addMinions(master: Agent, { minions = [] }: ReportPlayer): void {
    for (const { name, id: speciesId = 0, rotation, combatReplayData = [] } of minions) {
      for (const path of combatReplayData) {
        /* some skills also count as minions, but they are never anywhere */
        if (!path.positions?.length && !(speciesId in minionRoles)) continue;
        const aware: Interval = [path.start, path.end];
        const agent = this.addAgent({ kind: "npc", speciesId, name, master, hitboxWidth: 48, hitboxHeight: 240 }, path, aware);
        this.addCasts(agent, rotation, (time) => time >= path.start && time <= path.end);
      }
    }
  }

  /** One hit for each second and target, with the damage of the player and their minions. It is only for the damage meter. */
  private addDamage(player: Agent, { damage1S, targetDamage1S = [], breakbarDamage1S, targetBreakbarDamage1S }: ReportPlayer): void {
    this.addSums(player, HitKind.Strike, damage1S?.[0], this.targets.map((_, index) => targetDamage1S[index]?.[0]));
    /* like in a log, in tenths */
    const tenths = (sums: number[] | null | undefined) => sums?.map((sum) => Math.round(sum * 10));
    this.addSums(player, HitKind.Defiance, tenths(breakbarDamage1S?.[0]), this.targets.map((_, index) => tenths(targetBreakbarDamage1S?.[index]?.[0])));
  }

  private addSums(player: Agent, kind: RawHit["kind"], all: number[] = [], byTarget: (number[] | undefined)[]): void {
    const added = (sums: number[], second: number) => (sums[second] ?? 0) - (sums[second - 1] ?? 0);
    const add = (second: number, target: Agent | undefined, amount: number) => {
      if (amount > 0) this.hits.push({ time: Math.min(second * SECOND, this.end), source: ownerOf(player), target, skill: 0, amount, kind, isFoe: true, isFriend: false, barrier: 0, traits: 0 });
    };
    for (let second = 0; second < all.length; second++) {
      let rest = added(all, second);
      byTarget.forEach((sums = [], index) => {
        const amount = added(sums, second);
        rest -= amount;
        add(second, this.targets[index], amount);
      });
      add(second, undefined, rest);
    }
  }
}

/** In seconds since 1970, from a text like 2026-12-26 22:24:45 +01:00 */
function startOf({ timeStartStd = "" }: Report): number {
  const [day, time, zone = "Z"] = timeStartStd.split(" ");
  return Math.floor(Date.parse(`${day}T${time}${zone}`) / 1000) || 0;
}

export function collectReportEvents(report: Report): Events {
  return new ReportEvents(report);
}
