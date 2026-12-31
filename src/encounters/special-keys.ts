/*
 * Some bosses give the players one more skill on the special action key. The log has no event for that, only the buff that
 * gives the key, or nothing at all.
 */
import { buffs, skills } from "../data/index.ts";
import type { Actor, Replay } from "../replay/model.ts";
import { timesWith } from "./tools.ts";

interface Rule {
  /** 0 for one that is not in the log as a skill */
  skill: number;
  name?: string;
  /** Who has this buff has the key */
  buff?: number;
  /** Without a buff, only those who use it in the fight have it */
  onlyUsers?: boolean;
}

/** By the names in src/data/encounters.json */
const RULES: Record<string, Rule[] | undefined> = {
  Cairn: [{ skill: 37924 }],
  SoullessHorror: [{ skill: 46947, onlyUsers: true }],
  Slothasor: [{ skill: 34387, buff: 34387 }],
  Matthias: [{ skill: 34336, buff: 34450 }],
  Sabetha: [{ skill: 31488, name: "Sapper Bomb", buff: 31473 }],
  Dhuum: [{ skill: 48121, buff: 47646 }],
  ConjuredAmalgamate: [{ skill: 52325, buff: 52667 }, { skill: 52780, name: "Conjured Protection", buff: 52754 }],
  Sabir: [{ skill: 0, name: "Flash Discharge", buff: 56123 }],
  QadimThePeerless: [{ skill: 56201, buff: 56434 }, { skill: 56333, buff: 56243 }, { skill: 56168, onlyUsers: true }],
  CosmicObservatory: [{ skill: 70607, name: "Purifying Light", buff: 70525 }],
  UraTheSteamshrieker: [{ skill: 74788, name: "Special action", onlyUsers: true }],
};

function spansOf(actor: Actor, { skill, buff, onlyUsers }: Rule, end: number): { start: number; end: number }[] {
  if (buff !== undefined) return timesWith(actor, buff);
  return !onlyUsers || actor.casts.some((cast) => cast.skill === skill) ? [{ start: 0, end }] : [];
}

export function addSpecialKeys(replay: Replay): void {
  const rules = RULES[replay.encounter];
  if (!rules) return;
  for (const actor of replay.actors) {
    if (actor.kind !== "player") continue;
    const keys = rules.flatMap((rule) => {
      const icon = skills[rule.skill]?.icon ?? (rule.buff === undefined ? undefined : buffs[rule.buff]?.icon);
      const name = skills[rule.skill]?.name ?? rule.name ?? replay.skillNames[rule.skill] ?? "Special action";
      return spansOf(actor, rule, replay.end).map(({ start, end }) => ({ skill: rule.skill, name, icon, start, end }));
    });
    if (keys.length > 0) actor.specialKeys = keys.sort((a, b) => a.start - b.start);
  }
}
