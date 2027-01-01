import type { EventCursor, RawAgent, RawLog } from "../../evtc/reader.ts";
import { StateChange } from "../../evtc/statechange.ts";

export interface Agent extends RawAgent {
  index: number;
  start: number;
  end: number;
  /** The id in the game, which can be used again after the agent is gone */
  instance: number;
  master?: Agent;
  /** When it was near enough to the recording player, as start and end */
  presence: [number, number][];
  isDead: boolean;
  /** A website draws it, so it can be seen in the game, whatever it does */
  isDrawn?: boolean;
}

/** An agent can be gone for a moment before it comes back with a new address. */
const PRESENCE_TOLERANCE = 100;
/** A hit can be a bit before or after the other events of its agent, as in Elite Insights. */
const HIT_TOLERANCE = 300;

/** Events that are about the agent in their source */
const SOURCE_IS_AGENT = new Set<number>([
  StateChange.Combat, StateChange.EnterCombat, StateChange.ExitCombat, StateChange.ChangeUp, StateChange.ChangeDead, StateChange.ChangeDown,
  StateChange.Spawn, StateChange.Despawn, StateChange.HealthPercent, StateChange.WeaponSwap, StateChange.MaxHealth, StateChange.PointOfView,
  StateChange.BuffInitial, StateChange.Position, StateChange.Velocity, StateChange.Facing, StateChange.TeamChange, StateChange.AttackTarget,
  StateChange.Targetable, StateChange.DefianceState, StateChange.DefiancePercent, StateChange.Marker, StateChange.BarrierPercent, StateChange.Effect2,
  StateChange.Glider, StateChange.MissileCreate, StateChange.MissileLaunch, StateChange.MissileRemove, StateChange.EffectGroundCreate,
  StateChange.EffectAgentCreate, StateChange.AnimationStart, StateChange.AnimationStop, StateChange.BuffApply, StateChange.BuffRemoveSingle,
  StateChange.BuffRemoveAll, StateChange.Stealth, StateChange.GadgetAnimation, StateChange.Teleport,
]);

/** Finds agents by their address and minions by the id of their owner. */
export class AgentTable {
  readonly agents: Agent[];
  private readonly byAddress: Map<bigint, Agent>;
  private readonly byInstance = new Map<number, Agent[]>();

  constructor(log: RawLog) {
    this.agents = log.agents.map((agent, index) => ({ ...agent, index, start: Infinity, end: -Infinity, instance: 0, presence: [], isDead: false }));
    this.byAddress = new Map(this.agents.map((agent) => [agent.address, agent]));
    this.readInstances(log.events);
    this.agents = this.mergeReturning();
    this.readMasters(log.events);
  }

  find(address: bigint): Agent | undefined {
    return address === 0n ? undefined : this.byAddress.get(address);
  }

  /** For a hit without an address: arcdps then only has the id in the game, for example of a mech that is far away. */
  findByInstance(instance: number, time: number): Agent | undefined {
    if (instance === 0) return undefined;
    return this.byInstance.get(instance)?.find((agent) => agent.presence.some(([start, end]) => start - HIT_TOLERANCE <= time && time <= end + HIT_TOLERANCE));
  }

  private readInstances(events: EventCursor): void {
    for (const event of events) {
      if (!SOURCE_IS_AGENT.has(event.stateChange)) continue;
      const agent = this.find(event.source);
      if (!agent) continue;
      agent.start = Math.min(agent.start, event.time);
      agent.end = Math.max(agent.end, event.time);
      if (event.stateChange === StateChange.ChangeDead) agent.isDead = true;
      if (agent.instance === 0) agent.instance = event.sourceInstance;
    }
  }

  /**
   * An agent gets a new address when it was too far away from the recording player and comes back.
   * It still has the same id in the game, so all its addresses can lead to one agent.
   */
  private mergeReturning(): Agent[] {
    const latest = new Map<string, Agent>();
    const merged: Agent[] = [];
    for (const agent of this.agents.toSorted((a, b) => a.start - b.start)) {
      agent.presence = [[agent.start, agent.end]];
      const key = `${agent.kind} ${agent.speciesId} ${agent.instance}`;
      const previous = latest.get(key);
      if (agent.kind !== "player" && agent.instance !== 0 && previous && !previous.isDead && previous.end <= agent.start + PRESENCE_TOLERANCE) {
        previous.presence.push([agent.start, agent.end]);
        previous.end = Math.max(previous.end, agent.end);
        previous.isDead = agent.isDead;
        this.byAddress.set(agent.address, previous);
        continue;
      }
      latest.set(key, agent);
      merged.push(agent);
    }
    return merged.sort((a, b) => a.index - b.index);
  }

  private readMasters(events: EventCursor): void {
    for (const agent of this.agents) this.byInstance.set(agent.instance, [...(this.byInstance.get(agent.instance) ?? []), agent]);
    for (const event of events) {
      if (event.sourceMaster === 0 || !SOURCE_IS_AGENT.has(event.stateChange)) continue;
      const agent = this.find(event.source);
      if (!agent || agent.master || agent.kind === "player") continue;
      const time = event.time;
      const master = this.byInstance.get(event.sourceMaster)?.find((candidate) => candidate.start <= time && time <= candidate.end);
      if (master !== agent) agent.master = master;
    }
  }
}

/** The owner of a minion, also if it belongs to another minion */
export function ownerOf(agent: Agent): Agent {
  let owner = agent;
  for (let depth = 0; owner.master && depth < 4; depth++) owner = owner.master;
  return owner;
}
