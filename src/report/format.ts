/*
 * The JSON of Elite Insights, as Wingman and dps.report offer it for their logs. Only what the replay needs is in here.
 * Everything that some versions or settings leave out is optional.
 */
import { InvalidLogError } from "../evtc/reader.ts";

/** Start and end. Those that never started or ended are far away. */
export type Interval = [start: number, end: number];
/** A value that stays the same until the next one */
export type States = [time: number, value: number][];

export interface ReportPath {
  start: number;
  end: number;
  /** In pixels of the map, one for each interval of polling */
  positions?: [x: number, y: number][];
  /** In degrees, clockwise from the east */
  orientations?: number[];
  dead?: Interval[];
  down?: Interval[];
  /** When it was not there */
  dc?: Interval[];
}

export interface ReportCast {
  castTime: number;
  duration: number;
  /** Below zero if it was cancelled */
  timeGained?: number;
  expectedReturnControlDuration?: number;
  target?: string;
}

export interface ReportRotation {
  id: number;
  skills: ReportCast[];
}

export interface ReportBuff {
  id: number;
  states?: States;
  statesPerSource?: Record<string, States>;
}

/** Food and utility items, which are not among the other buffs */
export interface ReportConsumable {
  id: number;
  time: number;
  /** What is left of it from then on */
  duration: number;
  stack?: number;
}

interface ReportActor {
  name: string;
  instanceID?: number;
  uniqueID?: number;
  firstAware?: number;
  lastAware?: number;
  totalHealth?: number;
  hitboxWidth?: number;
  hitboxHeight?: number;
  healthPercents?: States;
  barrierPercents?: States;
  rotation?: ReportRotation[];
  combatReplayData?: ReportPath;
}

export interface ReportMinions {
  name: string;
  id?: number;
  rotation?: ReportRotation[];
  /** One for each of them */
  combatReplayData?: ReportPath[];
}

export interface ReportPlayer extends ReportActor {
  account: string;
  group: number;
  /** The elite specialization, or the profession without one */
  profession: string;
  hasCommanderTag?: boolean;
  friendlyNPC?: boolean;
  /** The main and the off hand of both sets on land, then of those under water */
  weapons?: string[];
  buffUptimes?: ReportBuff[];
  consumables?: ReportConsumable[];
  /** By phase, all damage up to each second */
  damage1S?: number[][];
  /** By target and phase */
  targetDamage1S?: number[][][];
  /** The same for the damage on defiance bars. It is missing in fights without any. */
  breakbarDamage1S?: (number[] | null)[] | null;
  targetBreakbarDamage1S?: (number[] | null)[][] | null;
  minions?: ReportMinions[];
}

export interface ReportTarget extends ReportActor {
  id: number;
  breakbarPercents?: States;
  buffs?: ReportBuff[];
}

export interface ReportSkill {
  name?: string;
  isInstantCast?: boolean;
  /** Nobody casts these, they come from traits, sigils and relics. */
  isTraitProc?: boolean;
  isGearProc?: boolean;
  isUnconditionalProc?: boolean;
}

export interface ReportPhase {
  name: string;
  start: number;
  end: number;
  breakbarPhase?: boolean;
  targets?: number[];
  subPhases?: number[];
}

export interface Report {
  triggerID: number;
  fightName?: string;
  name?: string;
  arcVersion?: string;
  gW2Build?: number;
  mapID?: number;
  success: boolean;
  isCM?: boolean;
  isLegendaryCM?: boolean;
  durationMS?: number;
  timeStartStd?: string;
  recordedBy?: string;
  recordedAccountBy?: string;
  players: ReportPlayer[];
  targets: ReportTarget[];
  phases: ReportPhase[];
  skillMap?: Record<string, ReportSkill | undefined>;
  buffMap?: Record<string, { name?: string } | undefined>;
  combatReplayMetaData?: { inchToPixel: number; pollingRate: number; sizes: [number, number] };
  /** Not of Elite Insights: what the page of the website draws, as it is packed in there. Added when the report is loaded. */
  page?: string;
}

const OPENING_BRACE = 0x7b;
const BYTE_ORDER_MARK = [0xef, 0xbb, 0xbf];

/** Logs start with EVTC, or with PK if they are packed. */
export function isReport(buffer: ArrayBuffer): boolean {
  const start = new Uint8Array(buffer, 0, Math.min(64, buffer.byteLength));
  const offset = BYTE_ORDER_MARK.every((byte, index) => start[index] === byte) ? BYTE_ORDER_MARK.length : 0;
  return start.subarray(offset).find((byte) => byte > 0x20) === OPENING_BRACE;
}

export function readReport(buffer: ArrayBuffer): Report {
  let report: Partial<Report> & { error?: unknown };
  try {
    report = JSON.parse(new TextDecoder().decode(buffer)) as typeof report;
  } catch {
    throw new InvalidLogError("The report is damaged or incomplete.");
  }
  /* the websites also answer with this if they do not have the log */
  if (typeof report.error === "string") throw new InvalidLogError(`The website does not have this report: ${report.error}`);
  if (!Array.isArray(report.players) || !Array.isArray(report.targets) || !Array.isArray(report.phases)) {
    throw new InvalidLogError("This is not a report of Elite Insights.");
  }
  if (!report.combatReplayMetaData || !report.players.some((player) => player.combatReplayData?.positions?.length)) {
    throw new InvalidLogError("This report has no positions, so there is nothing to watch.");
  }
  return report as Report;
}
