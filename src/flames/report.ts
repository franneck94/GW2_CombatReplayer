/* Turns the fight into the lines of the page, with the rules of gw2analytics */
import type { FlameKind, FlameRules, MessageBuilder, RulePlayer } from "./domain.ts";
import type { FlameFight, FlamePlayer } from "./fight.ts";

/** A piece of a line: text, the name of a player, or the name of a mechanic */
export type Part = string | { player: number } | { bold: string };

export interface FlameLine {
  kind: FlameKind;
  parts: Part[];
  /** The ids of those it is about */
  players: number[];
  counts: boolean;
}

export interface FlameScore {
  player: FlamePlayer;
  role: string;
  /** The more, the better */
  score: number;
  /** How many mistakes count for it */
  flames: number;
}

export interface FlameReport {
  mistakes: FlameLine[];
  neutral: FlameLine[];
  praise: FlameLine[];
  /** The most flamed first */
  scores: FlameScore[];
}

const plain = (part: Part): string => (typeof part === "string" ? part : "bold" in part ? part.bold : "");

const builder: MessageBuilder<Part[]> = {
  player: ({ performance }) => [{ player: Number(performance.accountName) }],
  players: (players) => players.flatMap(({ performance }, index) => [...(index > 0 ? [", "] : []), { player: Number(performance.accountName) }]),
  text: (...parts) => parts.flatMap((part) => (Array.isArray(part) ? part : [String(part)])),
  bold: (text) => [{ bold: Array.isArray(text) ? text.map(plain).join("") : text }],
};

/** The bot also leaves these out, as they are about single players although it takes the whole subgroup. */
const isAboutBoons = (parts: Part[]) => / uptime was low in group \d+/.test(parts.map(plain).join(""));

export function flame(rules: FlameRules, fight: FlameFight, withBoons: boolean): FlameReport {
  const players = fight.players.map((player): FlamePlayer & RulePlayer => {
    const role = rules.detectPlayerRole(player.quickness, player.alacrity, player.performance.dps, player.powerDps, player.conditionDps);
    /* healers have to come back early */
    return { ...player, role, xeraEarlyReturn: player.cameBackEarly && !role.includes("healer") };
  });
  const lines = rules
    .generateHighlights(players, { bossId: fight.bossId, success: fight.isSuccess }, builder)
    .filter(({ message }) => withBoons || !isAboutBoons(message))
    .map(({ type, message, flameMessage, accounts = [], noScore }): FlameLine => ({ kind: type, parts: flameMessage ?? message, players: accounts.map(Number), counts: !noScore }));

  const best = Math.max(...players.map(({ performance }) => performance.dps));
  const scores = players.map((player): FlameScore => {
    const own = lines.filter((line) => line.counts && line.players.includes(player.id));
    const points = own.reduce((sum, { kind }) => sum + rules.FLAME_POINTS[kind], 0);
    return { player, role: player.role, score: points + (player.performance.dps === best ? 1 : 0), flames: own.filter(({ kind }) => kind === "negative" || kind === "clown").length };
  });
  const of = (...kinds: FlameKind[]) => kinds.flatMap((kind) => lines.filter((line) => line.kind === kind));
  return { mistakes: of("clown", "negative"), neutral: of("info"), praise: of("positive"), scores: scores.sort((a, b) => a.score - b.score || b.flames - a.flames) };
}
