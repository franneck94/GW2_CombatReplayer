/* Builds small logs in the format of arcdps, so that the tests do not need real ones with the names of players. */
import { readLog, type RawLog } from "../src/evtc/reader.ts";
import { StateChange } from "../src/evtc/statechange.ts";

const AGENT_SIZE = 96;
const SKILL_SIZE = 68;
const EVENT_SIZE = 64;

export interface TestAgent {
  address: number;
  name: string;
  /** For players */
  profession?: number;
  elite?: number;
  subgroup?: number;
  /** For everybody else */
  species?: number;
  isGadget?: boolean;
  /** 24 without it, like players */
  hitbox?: number;
}

export interface TestEvent {
  time: number;
  state?: number;
  source?: number;
  target?: number;
  value?: number;
  buffDamage?: number;
  overstack?: number;
  skill?: number;
  sourceInstance?: number;
  targetInstance?: number;
  sourceMaster?: number;
  iff?: number;
  buff?: number;
  result?: number;
  activation?: number;
  buffRemove?: number;
  isOffcycle?: number;
  id?: number;
  /* Some events have other data at a place that is given in bytes. */
  floats?: [offset: number, ...values: number[]];
  shorts?: [offset: number, ...values: number[]];
  bytes?: [offset: number, values: Uint8Array];
}

export class LogBuilder {
  private readonly agents: TestAgent[] = [];
  private readonly events: TestEvent[] = [];
  private readonly skills = new Map<number, string>();

  constructor(
    private readonly build = 20261115,
    private readonly bossId = 17154,
  ) {}

  agent(agent: TestAgent): this {
    this.agents.push(agent);
    return this;
  }

  skill(id: number, name: string): this {
    this.skills.set(id, name);
    return this;
  }

  event(...events: TestEvent[]): this {
    this.events.push(...events);
    return this;
  }

  move(time: number, source: number, x: number, y: number, z = 0): this {
    return this.event({ time, state: StateChange.Position, source, floats: [16, x, y, z] });
  }

  cast(start: number, end: number, source: number, skill: number, sourceInstance = 0): this {
    const common = { source, skill, sourceInstance };
    return this.event(
      { ...common, time: start, state: StateChange.AnimationStart, value: end - start, buffDamage: end - start },
      { ...common, time: end, state: StateChange.AnimationStop, value: end - start, buffDamage: end - start, activation: 3 },
    );
  }

  toBuffer(): ArrayBuffer {
    const size = 16 + 4 + this.agents.length * AGENT_SIZE + 4 + this.skills.size * SKILL_SIZE + this.events.length * EVENT_SIZE;
    const bytes = new Uint8Array(size);
    const view = new DataView(bytes.buffer);
    const encoder = new TextEncoder();
    encoder.encodeInto(`EVTC${this.build}`, bytes);
    view.setUint8(12, 1);
    view.setUint16(13, this.bossId, true);
    let offset = 16;

    view.setUint32(offset, this.agents.length, true);
    offset += 4;
    for (const agent of this.agents) {
      const isPlayer = agent.profession !== undefined;
      view.setBigUint64(offset, BigInt(agent.address), true);
      view.setUint32(offset + 8, isPlayer ? agent.profession! : ((agent.isGadget ? 0xffff0000 : 0) | (agent.species ?? 0)) >>> 0, true);
      view.setUint32(offset + 12, isPlayer ? (agent.elite ?? 0) : 0xffffffff, true);
      view.setUint16(offset + 22, agent.hitbox ?? 24, true);
      const name = isPlayer ? `${agent.name}\0:${agent.name}.1234\0${agent.subgroup ?? 1}` : agent.name;
      encoder.encodeInto(name, bytes.subarray(offset + 28, offset + 92));
      offset += AGENT_SIZE;
    }

    view.setUint32(offset, this.skills.size, true);
    offset += 4;
    for (const [id, name] of this.skills) {
      view.setInt32(offset, id, true);
      encoder.encodeInto(name, bytes.subarray(offset + 4, offset + 68));
      offset += SKILL_SIZE;
    }

    for (const event of this.events.toSorted((a, b) => a.time - b.time)) {
      this.writeEvent(view, offset, event);
      offset += EVENT_SIZE;
    }
    return bytes.buffer;
  }

  private writeEvent(view: DataView, offset: number, event: TestEvent): void {
    view.setBigUint64(offset, BigInt(event.time), true);
    view.setBigUint64(offset + 8, BigInt(event.source ?? 0), true);
    view.setBigUint64(offset + 16, BigInt(event.target ?? 0), true);
    view.setInt32(offset + 24, event.value ?? 0, true);
    view.setInt32(offset + 28, event.buffDamage ?? 0, true);
    view.setUint32(offset + 32, event.overstack ?? 0, true);
    view.setUint32(offset + 36, event.skill ?? 0, true);
    view.setUint16(offset + 40, event.sourceInstance ?? 0, true);
    view.setUint16(offset + 42, event.targetInstance ?? 0, true);
    view.setUint16(offset + 44, event.sourceMaster ?? 0, true);
    const bytes = [event.iff, event.buff, event.result, event.activation, event.buffRemove, 0, 0, 0, event.state, 0, 0, event.isOffcycle];
    bytes.forEach((value, index) => view.setUint8(offset + 48 + index, value ?? 0));
    view.setUint32(offset + 60, event.id ?? 0, true);
    event.floats?.slice(1).forEach((value, index) => view.setFloat32(offset + event.floats![0] + index * 4, value, true));
    event.shorts?.slice(1).forEach((value, index) => view.setInt16(offset + event.shorts![0] + index * 2, value, true));
    event.bytes?.[1].forEach((value, index) => view.setUint8(offset + event.bytes![0] + index, value));
  }

  read(): RawLog {
    return readLog(this.toBuffer());
  }
}
