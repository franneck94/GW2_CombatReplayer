/*
 * Goes through the log once and collects what happened, still by agent and with all details
 * that are needed to find instant casts and mechanics afterwards.
 */
import type { EventCursor, RawLog } from "../../evtc/reader.ts";
import { AnimationEnd, ArcBuild, ContentType, Result, StateChange } from "../../evtc/statechange.ts";
import { type GroundShape, DefianceState, HitKind, HitTrait, LifeState, type Cast, type Control, type PathTrack, type SquadMarker, type StateTrack } from "../model.ts";
import { StepTrackBuilder } from "../tracks.ts";
import { AgentTable, type Agent } from "./agents.ts";
import { BuffStacks } from "./buff-stacks.ts";
import { GROUP_BOONS } from "../boons.ts";

/** Stacking types of arcdps for buffs where each stack makes it stronger */
const INTENSITY_TYPES = new Set([0, 2, 4]);

/** For what was already so when the log started */
export const LONG_AGO = -1_000_000;

type Vector = [number, number, number];

const LETTERS = (1n << 60n) - 1n;

/** The name of an animation is packed into one number: 5 bits for each letter, and the number of a part in the highest ones. */
export function animationName(packed: bigint): string {
  let name = "";
  for (let letters = packed & LETTERS; letters > 0n; letters >>= 5n) name += letters & 31n ? String.fromCharCode(96 + Number(letters & 31n)) : " ";
  const part = Number(packed >> 60n);
  return part > 0 ? name + String(part).padStart(2, "0") : name;
}

export type RawCast = Omit<Cast, "target"> & { target: Agent | undefined };

export class AgentHistory {
  readonly pathTimes: number[] = [];
  readonly pathPoints: number[] = [];
  readonly pathJumps: number[] = [];
  readonly facing = new StepTrackBuilder(true);
  readonly health = new StepTrackBuilder();
  readonly barrier = new StepTrackBuilder();
  readonly defianceState = new StepTrackBuilder();
  readonly defiance = new StepTrackBuilder();
  readonly life = new StepTrackBuilder();
  readonly targetable = new StepTrackBuilder();
  readonly weaponSet = new StepTrackBuilder();
  /** 0 while it is there but nobody can see it */
  readonly visible = new StepTrackBuilder();
  /** 1 when the glider is opened */
  readonly glider = new StepTrackBuilder(true);
  readonly casts: RawCast[] = [];
  /** When it got into combat, each time */
  readonly combatEntries: number[] = [];
  readonly buffs = new Map<number, BuffStacks>();
  /** What a gadget does, by the names of its animations */
  readonly states: StateTrack = { times: [], names: [] };
  maxHealth = 0;
  isCommander = false;
  /** Somebody who teleports is at zero for a moment. */
  private isNowhere = false;

  addPoint(time: number, point: Vector, isJump: boolean): void {
    if (!point.every(Number.isFinite)) return;
    if (point.every((value) => value === 0)) {
      this.isNowhere = true;
      return;
    }
    const jumps = isJump || this.isNowhere;
    this.isNowhere = false;
    if (this.pathTimes.at(-1) === time) {
      this.pathPoints.splice(-3, 3, ...point);
      if (jumps) this.pathJumps[this.pathJumps.length - 1] = 1;
      return;
    }
    this.pathTimes.push(time);
    this.pathPoints.push(...point);
    this.pathJumps.push(jumps ? 1 : 0);
  }

  stacksOf(buff: number, isIntensity = false, maxStacks = 0): BuffStacks {
    let stacks = this.buffs.get(buff);
    if (!stacks) this.buffs.set(buff, (stacks = new BuffStacks(buff, isIntensity, maxStacks)));
    return stacks;
  }

  buildPath(): PathTrack {
    return { times: Int32Array.from(this.pathTimes), points: Float32Array.from(this.pathPoints), jumps: Uint8Array.from(this.pathJumps) };
  }
}

export interface RawHit {
  time: number;
  source: Agent | undefined;
  target: Agent | undefined;
  skill: number;
  amount: number;
  kind: number;
  isFoe: boolean;
  /** The target is on the same side as the source. It is neither that nor isFoe if arcdps does not know it. */
  isFriend: boolean;
  /** How much of the amount a barrier took */
  barrier: number;
  /** See HitTrait */
  traits: number;
}

export interface RawBuffApply {
  time: number;
  buff: number;
  source: Agent | undefined;
  target: Agent;
  duration: number;
}

/** Something that happens to the stacks of Quickness or Alacrity */
export interface RawBoonChange {
  time: number;
  buff: number;
  target: Agent;
  /** Who applied it or made it longer */
  source: Agent | undefined;
  kind: "apply" | "activate" | "extend" | "remove" | "clear";
  /** The stack */
  id: number;
  /** What was applied or added */
  duration: number;
  /** How long the stack lasts after it was made longer */
  total: number;
}

export interface RawBuffLoss {
  time: number;
  buff: number;
  target: Agent;
  /** Who took it away, if somebody did */
  by?: Agent;
}

export interface RawEffect {
  time: number;
  end: number;
  guid: string;
  source: Agent | undefined;
  /** The agent it is around, otherwise it is at the point */
  anchor: Agent | undefined;
  point: Vector;
  /** Radians */
  rotation: number;
  /** 0 if it is not known */
  duration: number;
  /** The same effect can have several sizes. Without it, this is not known. */
  scale?: number;
}

export interface RawMissile {
  source: Agent | undefined;
  skill: number;
  start: number;
  /** Infinity as long as it was not removed */
  end: number;
  from: Vector;
  to: Vector;
  target: Agent | undefined;
  /** In inches per second */
  speed: number;
  /** Where it flew into something, if it did not just vanish */
  hitAt?: Vector;
  /** It was sent at somebody else on its way, like by a reflect */
  isRedirected?: boolean;
}

/** That somebody is thrown around or feared. arcdps writes it like damage of a skill that stands for the kind. */
export interface RawControl {
  time: number;
  target: Agent;
  kind: Control["kind"];
  /** Which sort of it, as several are shown alike */
  skill: number;
  duration: number;
}

const CONTROL_SKILLS: Record<number, Control["kind"]> = { 23294: "knockdown", 23295: "knockdown", 23300: "knockdown", 23297: "launch", 23296: "float", 23307: "fear" };

/** An area that is known as such, not as an effect */
export type RawArea = Omit<GroundShape, "anchor" | "source"> & { anchor: Agent | undefined; source?: Agent };

export interface Events {
  agents: Pick<AgentTable, "agents">;
  histories: Map<Agent, AgentHistory>;
  hits: RawHit[];
  buffApplies: RawBuffApply[];
  buffLosses: RawBuffLoss[];
  boonChanges: RawBoonChange[];
  controls: RawControl[];
  effects: RawEffect[];
  missiles: RawMissile[];
  /** The gadgets behind the attack targets, like the hands of a boss */
  attackTargets: Map<Agent, Agent>;
  squadMarkers: SquadMarker[];
  /** Only reports with the page of their website have them */
  areas?: RawArea[];
  recorder: Agent | undefined;
  origin: number;
  start: number;
  end: number;
  hasReward: boolean;
  mapId: number;
  gameBuild: number;
  startedAt: number;
  /** What kind of buff each one is, as a number of the game. All food has the same one, and so have all utilities. */
  buffCategories?: Map<number, number>;
  /** It comes from a report instead of a log. Its hits are the damage of a whole second, and it only contains those who matter. */
  isSummary?: boolean;
}

function hitKind(event: EventCursor): number | undefined {
  switch (event.result) {
    case Result.Normal:
    case Result.KillingBlow:
    case Result.Downed:
      return HitKind.Strike;
    case Result.Critical:
      return HitKind.Critical;
    case Result.Glancing:
      return HitKind.Glancing;
    case Result.Block:
      return HitKind.Block;
    case Result.Evade:
      return HitKind.Evade;
    case Result.Interrupt:
      return HitKind.Interrupt;
    case Result.Absorb:
    case Result.Invert:
      return HitKind.Absorb;
    case Result.Blind:
      return HitKind.Miss;
    case Result.DefianceDamage:
      return HitKind.Defiance;
    default:
      return undefined;
  }
}

function hitTraits(event: EventCursor): number {
  return HitTrait.Strike
    | (event.result === Result.Critical ? HitTrait.Critical : 0)
    | (event.result === Result.Glancing ? HitTrait.Glancing : 0)
    | (event.isNinety ? HitTrait.Ninety : 0)
    | (event.isFifty ? HitTrait.Fifty : 0)
    | (event.isMoving & 1 ? HitTrait.Moving : 0)
    | (event.isFlanking ? HitTrait.Flanking : 0);
}

class EventCollector implements Events {
  readonly agents: AgentTable;
  readonly histories = new Map<Agent, AgentHistory>();
  readonly hits: RawHit[] = [];
  readonly buffApplies: RawBuffApply[] = [];
  readonly controls: RawControl[] = [];
  readonly buffLosses: RawBuffLoss[] = [];
  readonly boonChanges: RawBoonChange[] = [];
  readonly effects: RawEffect[] = [];
  readonly missiles: RawMissile[] = [];
  readonly attackTargets = new Map<Agent, Agent>();
  readonly squadMarkers: SquadMarker[] = [];
  readonly buffCategories = new Map<number, number>();
  recorder: Agent | undefined;
  origin = 0;
  start = Infinity;
  end = -Infinity;
  hasReward = false;
  mapId = 0;
  gameBuild = 0;
  startedAt = 0;

  private readonly guids = new Map<number, { guid: string; duration: number }>();
  private readonly buffInfos = new Map<number, { isIntensity: boolean; maxStacks: number }>();
  private readonly effectsById = new Map<number, RawEffect>();
  private readonly missilesById = new Map<number, { source: Agent | undefined; skill: number; from: Vector; current?: RawMissile }>();
  private readonly openCasts = new Map<Agent, Map<number, RawCast>>();
  private readonly hasAnimationStates: boolean;
  private readonly hasBuffStates: boolean;
  private readonly hasOldWeaponSet: boolean;

  constructor(log: RawLog) {
    this.hasAnimationStates = log.build >= ArcBuild.AnimationsAsStateChange;
    this.hasBuffStates = log.build >= ArcBuild.BuffsAsStateChange;
    this.hasOldWeaponSet = log.build >= ArcBuild.WeaponSwapHasOldSet;
    this.agents = new AgentTable(log);
    this.readDefinitions(log.events);
    for (const event of log.events) this.read(event);
  }

  /** What other events refer to can come after them. */
  private readDefinitions(events: EventCursor): void {
    let firstTime = Infinity;
    for (const event of events) {
      switch (event.stateChange) {
        case StateChange.SquadCombatStart:
          this.origin ||= event.time;
          this.startedAt ||= event.value >>> 0;
          break;
        case StateChange.Combat:
        case StateChange.Position:
          firstTime = Math.min(firstTime, event.time);
          break;
        case StateChange.IdToGuid:
          if (event.overstack === ContentType.Effect) {
            this.guids.set(event.skill, { guid: event.guid(8), duration: Math.max(0, event.float(28)) });
          }
          break;
        case StateChange.BuffInfo:
          this.buffCategories.set(event.skill, event.isOffcycle);
          this.buffInfos.set(event.skill, { isIntensity: INTENSITY_TYPES.has(event.trackableId & 0xff), maxStacks: event.sourceMaster });
          break;
      }
    }
    this.origin ||= firstTime;
  }

  private history(agent: Agent): AgentHistory {
    let history = this.histories.get(agent);
    if (!history) this.histories.set(agent, (history = new AgentHistory()));
    return history;
  }

  private read(event: EventCursor): void {
    switch (event.stateChange) {
      case StateChange.MapId:
        this.mapId = event.sourceNumber;
        return;
      case StateChange.GameBuild:
        this.gameBuild = event.sourceNumber;
        return;
      case StateChange.PointOfView:
        this.recorder = this.agents.find(event.source);
        return;
      case StateChange.BuffChange: {
        const agent = this.agents.find(event.target);
        if (agent) this.extendBuff(event, agent);
        return;
      }
      case StateChange.BuffInitial:
      case StateChange.BuffApply:
        this.applyBuff(event);
        return;
      case StateChange.EffectGroundRemove:
      case StateChange.EffectAgentRemove:
        this.endEffect(event.trackableId, this.timeOf(event));
        return;
      case StateChange.SquadMarker:
        this.readSquadMarker(event);
        return;
      case StateChange.Reward:
        /* type 9 also comes without a kill, so it says nothing */
        if (event.value !== 9) this.hasReward = true;
        return;
      case StateChange.Effect2:
        this.readOldEffect(event);
        return;
      case StateChange.EffectGroundCreate:
        this.readGroundEffect(event);
        return;
      case StateChange.MissileCreate:
      case StateChange.MissileLaunch:
      case StateChange.MissileRemove:
        this.readMissile(event);
        return;
      case StateChange.Combat:
        this.readCombat(event);
        return;
    }
    const agent = this.agents.find(event.source);
    if (agent) this.readAgentEvent(event, agent);
  }

  private timeOf(event: EventCursor): number {
    const time = event.time - this.origin;
    this.start = Math.min(this.start, time);
    this.end = Math.max(this.end, time);
    return time;
  }

  private readAgentEvent(event: EventCursor, agent: Agent): void {
    switch (event.stateChange) {
      case StateChange.Position:
      case StateChange.Teleport:
        this.history(agent).addPoint(this.timeOf(event), [event.float(16), event.float(20), event.float(24)], event.stateChange === StateChange.Teleport);
        break;
      case StateChange.Facing:
        this.history(agent).facing.push(this.timeOf(event), Math.atan2(event.float(20), event.float(16)));
        break;
      case StateChange.HealthPercent:
        this.history(agent).health.push(this.timeOf(event), Math.min(100, event.targetNumber / 100));
        break;
      case StateChange.BarrierPercent:
        this.history(agent).barrier.push(this.timeOf(event), event.targetNumber / 100);
        break;
      case StateChange.MaxHealth:
        this.history(agent).maxHealth = Math.max(this.history(agent).maxHealth, event.targetNumber);
        break;
      case StateChange.DefianceState:
        this.history(agent).defianceState.push(this.timeOf(event), Math.min(event.value, DefianceState.None));
        break;
      case StateChange.DefiancePercent:
        this.history(agent).defiance.push(this.timeOf(event), event.float(24) * 100);
        break;
      case StateChange.EnterCombat:
        this.history(agent).combatEntries.push(this.timeOf(event));
        break;
      case StateChange.ChangeUp:
        this.history(agent).life.push(this.timeOf(event), LifeState.Alive);
        break;
      case StateChange.ChangeDown:
        this.history(agent).life.push(this.timeOf(event), LifeState.Down);
        break;
      case StateChange.ChangeDead:
        this.history(agent).life.push(this.timeOf(event), LifeState.Dead);
        break;
      case StateChange.Targetable:
        this.history(agent).targetable.push(this.timeOf(event), event.targetNumber === 1 ? 1 : 0);
        break;
      case StateChange.Stealth:
        this.history(agent).visible.push(this.timeOf(event), event.targetNumber === 0 ? 0 : 1);
        break;
      case StateChange.WeaponSwap: {
        const { weaponSet } = this.history(agent);
        if (weaponSet.isEmpty && this.hasOldWeaponSet) weaponSet.push(LONG_AGO, event.value);
        weaponSet.push(this.timeOf(event), event.targetNumber);
        break;
      }
      case StateChange.Glider:
        this.history(agent).glider.push(this.timeOf(event), event.value === 1 ? 1 : 0);
        break;
      case StateChange.Marker:
        if (event.value !== 0 && event.buff !== 0) this.history(agent).isCommander = true;
        break;
      case StateChange.GadgetAnimation: {
        const { states } = this.history(agent);
        states.times.push(this.timeOf(event));
        states.names.push(animationName(event.target));
        break;
      }
      case StateChange.AttackTarget: {
        const gadget = this.agents.find(event.target);
        if (gadget) this.attackTargets.set(agent, gadget);
        break;
      }
      case StateChange.EffectAgentCreate: {
        const known = this.guids.get(event.skill);
        this.addEffect(event, { guid: known?.guid ?? "", source: agent, anchor: this.agents.find(event.target) ?? agent, point: [0, 0, 0], rotation: 0, duration: event.uint32(48) || known?.duration || 0 });
        break;
      }
      case StateChange.AnimationStart:
        this.startCast(event, agent);
        break;
      case StateChange.AnimationStop:
        this.endCast(event, agent);
        break;
      case StateChange.StackActive:
        this.changeBoon(event, agent, "activate", undefined, event.targetNumber);
        break;
      case StateChange.BuffRemoveSingle:
      case StateChange.BuffRemoveAll:
        this.removeBuff(event, agent, event.stateChange === StateChange.BuffRemoveAll);
        break;
    }
  }

  /** Before 2026 casts and buffs did not have a type of their own. */
  private readCombat(event: EventCursor): void {
    const agent = this.agents.find(event.source);
    if (!this.hasAnimationStates && event.activation !== 0) {
      if (!agent) return;
      if (event.activation < AnimationEnd.Minimum) this.startCast(event, agent);
      else this.endCast(event, agent);
      return;
    }
    if (!this.hasBuffStates) {
      if (event.buffRemove !== 0) {
        if (agent) this.removeBuff(event, agent, event.buffRemove === 1);
        return;
      }
      if (event.buff !== 0 && event.buffDamage === 0 && event.value > 0) {
        const target = this.agents.find(event.target);
        if (target && event.isOffcycle !== 0) {
          this.extendBuff(event, target);
        } else this.applyBuff(event);
        return;
      }
    }
    this.readHit(event, agent);
  }

  private readHit(event: EventCursor, known: Agent | undefined): void {
    const time = this.timeOf(event);
    const source = known ?? this.agents.findByInstance(event.sourceInstance, event.time);
    const target = this.agents.find(event.target) ?? this.agents.findByInstance(event.targetInstance, event.time);
    if (!source && !target) return;
    if (event.buff !== 0) {
      if (event.buffDamage <= 0) return;
      /* since buffs have their own type, the part that the barrier took can be in the overstack */
      const barrier = event.isShields ? (this.hasBuffStates && event.overstack) || event.buffDamage : 0;
      this.hits.push({ time, source, target, skill: event.skill, amount: event.buffDamage, kind: HitKind.Condition, isFoe: event.iff === 1, isFriend: event.iff === 0, barrier, traits: 0 });
      return;
    }
    if (event.result === Result.CrowdControl) {
      const control = CONTROL_SKILLS[event.skill];
      if (control && target && event.value > 0) this.controls.push({ time, target, kind: control, skill: event.skill, duration: event.value });
      return;
    }
    const kind = hitKind(event);
    if (kind === undefined) return;
    /* that somebody was killed or downed is not damage of its own */
    const isSignal = event.result === Result.KillingBlow || event.result === Result.Downed;
    const barrier = event.isShields ? event.overstack : 0;
    this.hits.push({ time, source, target, skill: event.skill, amount: isSignal ? 0 : Math.max(0, event.value), kind, isFoe: event.iff === 1, isFriend: event.iff === 0, barrier, traits: hitTraits(event) });
  }

  private startCast(event: EventCursor, agent: Agent): void {
    const time = this.timeOf(event);
    const duration = Math.max(event.buffDamage, event.value, 0);
    const cast = {
      skill: event.skill,
      start: time,
      end: time + duration,
      duration,
      isInstant: false,
      isCancelled: false,
      target: this.agents.find(event.target),
      slot: -1,
      ready: time,
    };
    this.history(agent).casts.push(cast);
    const open = this.openCasts.get(agent) ?? new Map<number, RawCast>();
    this.openCasts.set(agent, open.set(event.skill, cast));
  }

  private endCast(event: EventCursor, agent: Agent): void {
    const time = this.timeOf(event);
    const cast = this.openCasts.get(agent)?.get(event.skill);
    if (!cast) return;
    this.openCasts.get(agent)!.delete(event.skill);
    cast.end = Math.max(cast.start, time);
    cast.isCancelled = event.activation === AnimationEnd.Cancel;
    /* quickness makes it faster than it was expected to be */
    const speed = event.value > 0 && event.buffDamage > 0 ? event.buffDamage / event.value : 1;
    cast.duration = Math.max(1, cast.isCancelled ? cast.duration / speed : cast.end - cast.start);
  }

  private stacks(agent: Agent, buff: number): BuffStacks {
    const info = this.buffInfos.get(buff);
    return this.history(agent).stacksOf(buff, info?.isIntensity, info?.maxStacks);
  }

  /** The source is not always known, for example if it is not there anymore. */
  private applyBuff(event: EventCursor): void {
    const target = this.agents.find(event.target);
    if (!target) return;
    const time = this.timeOf(event);
    this.stacks(target, event.skill).apply(time, event.trackableId, event.value);
    this.changeBoon(event, target, "apply", this.agents.find(event.source));
    if (event.stateChange === StateChange.BuffInitial) return;
    this.buffApplies.push({ time, buff: event.skill, source: this.agents.find(event.source), target, duration: event.value });
  }

  private extendBuff(event: EventCursor, target: Agent): void {
    this.stacks(target, event.skill).extend(this.timeOf(event), event.trackableId, event.value, event.overstack);
    this.changeBoon(event, target, "extend", this.agents.find(event.source));
  }

  private changeBoon(event: EventCursor, target: Agent, kind: RawBoonChange["kind"], source?: Agent, id = event.trackableId): void {
    if (!GROUP_BOONS.some(({ buff }) => buff === event.skill)) return;
    this.boonChanges.push({ time: this.timeOf(event), buff: event.skill, target, source, kind, id, duration: event.value, total: event.overstack });
  }

  /** The source is the one who lost it. */
  private removeBuff(event: EventCursor, agent: Agent, isAll: boolean): void {
    const time = this.timeOf(event);
    this.changeBoon(event, agent, isAll ? "clear" : "remove");
    if (isAll) {
      this.stacks(agent, event.skill).clear(time);
      this.buffLosses.push({ time, buff: event.skill, target: agent, by: this.agents.find(event.target) });
    } else this.stacks(agent, event.skill).remove(time, event.trackableId, event.value);
  }

  private addEffect(event: EventCursor, effect: Omit<RawEffect, "time" | "end">, id = event.trackableId): void {
    const time = this.timeOf(event);
    const added = { ...effect, time, end: time + effect.duration };
    this.effects.push(added);
    if (id !== 0) this.effectsById.set(id, added);
  }

  private endEffect(id: number, time: number): void {
    const effect = this.effectsById.get(id);
    if (!effect) return;
    effect.end = time;
    this.effectsById.delete(id);
  }

  private readGroundEffect(event: EventCursor): void {
    const known = this.guids.get(event.skill);
    this.addEffect(event, {
      guid: known?.guid ?? "",
      source: this.agents.find(event.source),
      anchor: undefined,
      point: [event.int16(16) * 10, event.int16(18) * 10, event.int16(20) * 10],
      rotation: -event.int16(26) / 1000,
      duration: event.uint32(48) || known?.duration || 0,
      scale: event.int16(58) / 1000 || undefined,
    });
  }

  /** From July 2023 to May 2025 */
  private readOldEffect(event: EventCursor): void {
    const id = event.uint32(52);
    if (event.skill === 0) {
      this.endEffect(id, this.timeOf(event));
      return;
    }
    const known = this.guids.get(event.skill);
    const effect = {
      guid: known?.guid ?? "",
      source: this.agents.find(event.source),
      anchor: this.agents.find(event.target),
      point: [event.float(24), event.float(28), event.float(32)] as Vector,
      rotation: -event.int16(62) / 1000,
      duration: event.uint32(48) || known?.duration || 0,
    };
    this.addEffect(event, effect, id);
  }

  private readMissile(event: EventCursor): void {
    const id = event.trackableId;
    const time = this.timeOf(event);
    if (event.stateChange === StateChange.MissileCreate) {
      const from: Vector = [event.int16(24) * 10, event.int16(26) * 10, event.int16(28) * 10];
      this.missilesById.set(id, { source: this.agents.find(event.source), skill: event.skill, from });
      return;
    }

    const missile = this.missilesById.get(id);
    if (!missile) return;
    if (missile.current) missile.current.end = Math.min(missile.current.end, time);
    if (missile.current && event.stateChange === StateChange.MissileLaunch) missile.current.isRedirected = this.agents.find(event.target) !== missile.current.target;
    if (event.stateChange === StateChange.MissileRemove) {
      /* the byte is not set for those that are taken away, like by the next phase of a fight */
      if (missile.current && event.isShields) missile.current.hitAt = [event.int16(28) * 10, event.int16(30) * 10, event.int16(32) * 10];
      this.missilesById.delete(id);
      return;
    }
    missile.current = {
      source: missile.source,
      skill: missile.skill,
      start: time,
      end: Infinity,
      to: [event.int16(24) * 10, event.int16(26) * 10, event.int16(28) * 10],
      from: [event.int16(30) * 10, event.int16(32) * 10, event.int16(34) * 10],
      target: this.agents.find(event.target),
      speed: event.int16(58),
    };
    this.missiles.push(missile.current);
  }

  private readSquadMarker(event: EventCursor): void {
    const time = this.timeOf(event);
    const point: Vector = [event.float(8), event.float(12), event.float(16)];
    const previous = this.squadMarkers.findLast((marker) => marker.index === event.skill);
    if (previous) previous.end = Math.min(previous.end, time);
    const isRemoved = point.every((value) => value === 0) || point.some((value) => !Number.isFinite(value));
    if (!isRemoved) this.squadMarkers.push({ index: event.skill, start: time, end: Infinity, point });
  }
}

export function collectEvents(log: RawLog): Events {
  return new EventCollector(log);
}
