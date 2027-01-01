import { unzipSync } from "fflate";

const HEADER_SIZE = 16;
const AGENT_SIZE = 96;
const SKILL_SIZE = 68;
const EVENT_SIZE = 64;
const NO_ELITE = 0xffffffff;
const GADGET = 0xffff;

export type AgentKind = "player" | "npc" | "gadget";

export interface RawAgent {
  address: bigint;
  kind: AgentKind;
  /** The species of an NPC. Gadgets also have one, but it can differ in each log. */
  speciesId: number;
  profession: number;
  elite: number;
  /** Healing power compared to the others of the squad, from 0 to 10 */
  healing: number;
  hitboxWidth: number;
  hitboxHeight: number;
  name: string;
  account: string;
  subgroup: number;
}

export interface RawLog {
  /** The version of arcdps, like 20261115 */
  build: number;
  bossId: number;
  agents: RawAgent[];
  skillNames: Map<number, string>;
  events: EventCursor;
}

/**
 * Reads one event after the other without copying them. There is only one object for all events,
 * so its values have to be read before going on to the next one.
 */
export class EventCursor {
  readonly count: number;
  private offset: number;

  constructor(
    private readonly view: DataView,
    private readonly start: number,
  ) {
    this.offset = start;
    this.count = Math.floor((view.byteLength - start) / EVENT_SIZE);
  }

  *[Symbol.iterator](): Generator<EventCursor> {
    for (let index = 0; index < this.count; index++) {
      this.offset = this.start + index * EVENT_SIZE;
      yield this;
    }
  }

  get time(): number {
    return this.view.getUint32(this.offset, true) + this.view.getUint32(this.offset + 4, true) * 2 ** 32;
  }
  get source(): bigint {
    return this.view.getBigUint64(this.offset + 8, true);
  }
  get target(): bigint {
    return this.view.getBigUint64(this.offset + 16, true);
  }
  /** The source as a number, for events that store something else there */
  get sourceNumber(): number {
    return this.view.getUint32(this.offset + 8, true);
  }
  get targetNumber(): number {
    return this.view.getUint32(this.offset + 16, true);
  }
  get value(): number {
    return this.view.getInt32(this.offset + 24, true);
  }
  get buffDamage(): number {
    return this.view.getInt32(this.offset + 28, true);
  }
  get overstack(): number {
    return this.view.getUint32(this.offset + 32, true);
  }
  get skill(): number {
    return this.view.getUint32(this.offset + 36, true);
  }
  get sourceInstance(): number {
    return this.view.getUint16(this.offset + 40, true);
  }
  get targetInstance(): number {
    return this.view.getUint16(this.offset + 42, true);
  }
  get sourceMaster(): number {
    return this.view.getUint16(this.offset + 44, true);
  }
  get iff(): number {
    return this.view.getUint8(this.offset + 48);
  }
  get buff(): number {
    return this.view.getUint8(this.offset + 49);
  }
  get result(): number {
    return this.view.getUint8(this.offset + 50);
  }
  get activation(): number {
    return this.view.getUint8(this.offset + 51);
  }
  get buffRemove(): number {
    return this.view.getUint8(this.offset + 52);
  }
  /** Whether the source had more than 90% of its health */
  get isNinety(): number {
    return this.view.getUint8(this.offset + 53);
  }
  /** Whether the target had less than 50% of its health */
  get isFifty(): number {
    return this.view.getUint8(this.offset + 54);
  }
  /** The first bit is for the source, the second one for the target */
  get isMoving(): number {
    return this.view.getUint8(this.offset + 55);
  }
  get stateChange(): number {
    return this.view.getUint8(this.offset + 56);
  }
  get isFlanking(): number {
    return this.view.getUint8(this.offset + 57);
  }
  /** Whether a barrier took some of the damage */
  get isShields(): number {
    return this.view.getUint8(this.offset + 58);
  }
  get isOffcycle(): number {
    return this.view.getUint8(this.offset + 59);
  }
  /** The id of a buff stack, an effect or a missile */
  get trackableId(): number {
    return this.view.getUint32(this.offset + 60, true);
  }

  /* Some events store other data over several fields, the positions are in bytes. */
  float(position: number): number {
    return this.view.getFloat32(this.offset + position, true);
  }
  int16(position: number): number {
    return this.view.getInt16(this.offset + position, true);
  }
  uint32(position: number): number {
    return this.view.getUint32(this.offset + position, true);
  }
  /** 16 bytes as hexadecimal text, like Elite Insights writes them */
  guid(position: number): string {
    let text = "";
    for (let index = 0; index < 16; index++) {
      text += this.view.getUint8(this.offset + position + index).toString(16).padStart(2, "0");
    }
    return text.toUpperCase();
  }
}

export class InvalidLogError extends Error {}

/** A .zevtc or .evtc.zip is a ZIP archive with a single file. */
function unpack(bytes: Uint8Array): Uint8Array {
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (!isZip) return bytes;
  const [content] = Object.values(unzipSync(bytes));
  if (!content) throw new InvalidLogError("The archive is empty.");
  return content;
}

export function readLog(buffer: ArrayBuffer): RawLog {
  const bytes = unpack(new Uint8Array(buffer));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  const text = (start: number, length: number) => decoder.decode(bytes.subarray(start, start + length));

  if (bytes.byteLength < HEADER_SIZE || text(0, 4) !== "EVTC") {
    throw new InvalidLogError("This is not an arcdps log. The file has to end with .zevtc or .evtc.");
  }
  if (view.getUint8(12) !== 1) {
    throw new InvalidLogError("This log is from before 2019. Its format is not supported.");
  }

  let offset = HEADER_SIZE;
  const agents: RawAgent[] = [];
  const agentCount = view.getUint32(offset, true);
  offset += 4;
  for (let index = 0; index < agentCount; index++, offset += AGENT_SIZE) {
    const profession = view.getUint32(offset + 8, true);
    const elite = view.getUint32(offset + 12, true);
    const [name = "", account = "", subgroup = ""] = text(offset + 28, 64).split("\0");
    const isPlayer = elite !== NO_ELITE;
    agents.push({
      address: view.getBigUint64(offset, true),
      kind: isPlayer ? "player" : profession >>> 16 === GADGET ? "gadget" : "npc",
      speciesId: isPlayer ? 0 : profession & 0xffff,
      profession: isPlayer ? profession : 0,
      elite: isPlayer ? elite : 0,
      healing: isPlayer ? view.getUint16(offset + 20, true) : 0,
      hitboxWidth: view.getUint16(offset + 22, true),
      hitboxHeight: view.getUint16(offset + 26, true),
      name,
      account: isPlayer ? account.replace(/^:/, "") : "",
      subgroup: isPlayer ? Number.parseInt(subgroup) || 0 : 0,
    });
  }

  const skillNames = new Map<number, string>();
  const skillCount = view.getUint32(offset, true);
  offset += 4;
  for (let index = 0; index < skillCount; index++, offset += SKILL_SIZE) {
    skillNames.set(view.getInt32(offset, true), text(offset + 4, 64).split("\0")[0]);
  }

  return {
    build: Number.parseInt(text(4, 8)),
    bossId: view.getUint16(13, true),
    agents,
    skillNames,
    events: new EventCursor(view, offset),
  };
}
