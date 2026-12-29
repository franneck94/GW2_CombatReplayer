/*
 * The rules and texts of the flames belong to gw2analytics. They are in a private repository, which is a git submodule here
 * (external/gw2analytics-domain), so most people do not have them. Everything else works without: then there are just no flames.
 * TypeScript does not look into the submodule, so what is used of it is described here.
 */

export type FlameKind = "positive" | "negative" | "info" | "clown";

/** What the rules know about a player. The account is only used to tell the players apart. */
export interface RulePlayer {
  performance: {
    accountName: string;
    characterName: string;
    /** Against the boss */
    dps: number;
    breakbarDamage: number;
    breakbarDamageBoss: number;
    deadCount: number;
    downCount: number;
    rezCount: number;
    /** In seconds, other than its name says */
    rezDurationMs: number;
  };
  role: string;
  group: number;
  /** In percent, for might the average number of stacks */
  buffUptimes: Record<string, number>;
  mainPhaseBuffUptimes?: Record<string, number>;
  mechanics: { name: string; description: string; count: number }[];
  consumables: { id: number }[];
  hasWrit: boolean;
  writUptime?: number;
  diedInBreakbarPhase?: boolean;
  ccBeforeLastBreakbar?: number;
  lastBarPrisoner?: boolean;
  lastBarGgDelayMs?: number;
  troubadourLate?: boolean;
  xeraEarlyReturn?: boolean;
  dhuumEchoPicked?: boolean;
}

export interface MessageBuilder<T> {
  player(player: RulePlayer): T;
  players(players: RulePlayer[]): T;
  text(...parts: (T | string | number)[]): T;
  bold(text: T | string): T;
}

export interface RuleFlame<T> {
  type: FlameKind;
  message: T;
  /** Said in a harsher way */
  flameMessage?: T;
  accounts?: string[];
  /** It does not count for the score. */
  noScore?: boolean;
}

export interface FlameRules {
  generateHighlights<T>(players: RulePlayer[], log: { bossId: number; success: boolean }, builder: MessageBuilder<T>): RuleFlame<T>[];
  FLAME_POINTS: Record<FlameKind, number>;
  detectPlayerRole(quickness: number, alacrity: number, dps: number, powerDps: number, conditionDps: number): string;
}

/** Vite leaves out what is not there, so without the submodule this is empty. */
const files = import.meta.glob<Partial<FlameRules>>(["../../external/gw2analytics-domain/src/highlights.ts", "../../external/gw2analytics-domain/src/player-role.ts"]);

export const hasFlameRules = Object.keys(files).length === 2;

export async function loadFlameRules(): Promise<FlameRules> {
  const parts = await Promise.all(Object.values(files).map((load) => load()));
  return Object.assign({}, ...parts) as FlameRules;
}
