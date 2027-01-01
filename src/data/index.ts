import buffData from "./buffs.json" with { type: "json" };
import effectData from "./effects.json" with { type: "json" };
import encounterData from "./encounters.json" with { type: "json" };
import instantCastData from "./instant-casts.json" with { type: "json" };
import legendData from "./legends.json" with { type: "json" };
import minionData from "./minions.json" with { type: "json" };
import professionData from "./professions.json" with { type: "json" };
import skillData from "./skills.json" with { type: "json" };
import specData from "./specs.json" with { type: "json" };
import speciesIconData from "./species-icons.json" with { type: "json" };

export type SkillSlot =
  | `Weapon_${1 | 2 | 3 | 4 | 5}`
  | `Profession_${1 | 2 | 3 | 4 | 5 | 6 | 7}`
  | `Downed_${1 | 2 | 3 | 4}`
  | "Heal"
  | "Utility"
  | "Elite"
  | "Pet"
  | "Toolbelt";

export interface SkillInfo {
  name?: string;
  icon?: string;
  slot?: SkillSlot;
  weapon?: string;
  professions?: string[];
  /** The id of the elite specialization it belongs to */
  spec?: number;
  attunement?: string;
  dualAttunement?: string;
  /** The weapon in the other hand, for dual skills of thieves */
  offhand?: string;
  /** In seconds */
  recharge?: number;
  ammo?: number;
  ammoRecharge?: number;
  flip?: number;
  next?: number;
  previous?: number;
  bundle?: number[];
  transform?: number[];
  toolbelt?: number;
}

export interface BuffInfo {
  name: string;
  icon?: string;
  class: "Boon" | "Condition" | "Offensive" | "Defensive" | "Support" | "Debuff" | "Gear" | "Other" | "Hidden" | "Enhancement" | "Nourishment" | "OtherConsumable";
  /** More stacks make it stronger instead of longer. */
  stacking?: boolean;
}

export interface WeaponInfo {
  flags: ("Mainhand" | "Offhand" | "TwoHand" | "Aquatic")[];
  spec?: number;
  skills: { id: number; slot: SkillSlot; offhand?: string; attunement?: string; source?: string }[];
}

export interface ProfessionInfo {
  code: number;
  icon: string;
  iconBig: string;
  weapons: Record<string, WeaponInfo>;
}

export interface SpecInfo {
  name: string;
  profession: string;
  icon: string;
  iconBig: string;
}

export interface EffectShape {
  shape: "circle" | "doughnut" | "pie" | "rectangle";
  /** See GroundShape, but circles that get larger also have the radius at their start. */
  size: number[];
  color?: string;
  opacity?: number;
  outline?: boolean;
  grows?: boolean;
  onAgent?: boolean;
  /** Its size is that of an effect with the scale 1. */
  scaled?: boolean;
  /** It is a warning that ends with the effect, and starts so many milliseconds before it. */
  before?: number;
  icon?: string;
  style?: "oil";
  /** Degrees to add to the rotation of the effect */
  turn?: number;
  /** Where it points instead: where its maker looks, or always the same way, in degrees */
  heading?: "facing" | number;
  /** In the direction of the rotation */
  offset?: [number, number];
}

interface EffectLook {
  duration?: number;
  shapes: EffectShape[];
}

export interface EffectInfo {
  name: string;
  skill?: EffectLook;
  /** By the name of the encounter, as bosses can use the same effect with different sizes */
  encounters?: Record<string, EffectLook>;
}

export interface InstantCastRule {
  kind: "buffGain" | "buffLoss" | "buffGive" | "damage" | "effect" | "effectOnSelf" | "missile" | "minionCommand" | "minionCast";
  skill: number;
  /** The id of the buff, the hit, the missile or the species, or the GUID of the effect */
  key: number | string;
  spec?: string;
  notSpec?: string;
  profession?: string;
  minions?: boolean;
  /** The species of the minion */
  species?: number;
  cooldown?: number;
  duration?: number;
  offset?: number;
  /** Other things that have to happen at the same time, or must not */
  with?: string[];
  hit?: number;
  noHit?: number;
  effect?: string;
  noEffect?: string;
}

export interface EncounterInfo {
  key: string;
  folder: string;
  /** Those that have to die, if it is not only the one that the log is about */
  bosses?: number[];
  targets: number[];
  trash: number[];
  friendly: number[];
  arena?: { image: string; size: [number, number]; rect: [number, number, number, number] };
}

export const skills = skillData as unknown as Record<string, SkillInfo | undefined>;
export const buffs = buffData as Record<string, BuffInfo | undefined>;
export const professions = professionData as unknown as Record<string, ProfessionInfo>;
export const specs = specData as Record<string, SpecInfo | undefined>;
export const legends = legendData as Record<string, { swap: number; heal: number; elite: number; utilities: number[] }>;
export const effects = effectData as unknown as Record<string, EffectInfo | undefined>;
export const encounters = encounterData as unknown as Record<string, EncounterInfo | undefined>;
export const instantCasts = instantCastData as InstantCastRule[];
export const speciesIcons = speciesIconData as Record<string, string | undefined>;
/** What players can summon, by the species */
export const minions = minionData as Record<string, "illusion" | "pet" | "spirit" | undefined>;

export const PROFESSION_NAMES = Object.fromEntries(Object.entries(professions).map(([name, { code }]) => [code, name])) as Record<number, string>;

/** As in the interface of the game, the same as in main.css */
export const PROFESSION_COLORS: Record<string, string | undefined> = {
  Guardian: "#72c1d9", Warrior: "#ffd166", Engineer: "#d09c59", Ranger: "#8cdc82", Thief: "#c08f95",
  Elementalist: "#f68a87", Mesmer: "#b679d5", Necromancer: "#52a76f", Revenant: "#d16e5a",
};

/** The icons are stored without the part that is always the same. */
export function iconUrl(icon: string | undefined): string {
  if (!icon) return "";
  if (icon.startsWith("r/")) return `https://render.guildwars2.com/file/${icon.slice(2)}.png`;
  if (icon.startsWith("w/")) return `https://wiki.guildwars2.com/images/${icon.slice(2)}`;
  if (icon.startsWith("i/")) return `https://i.imgur.com/${icon.slice(2)}`;
  return icon;
}

/** For skills that are not known, or that have no icon */
export const UNKNOWN_SKILL_ICON = "unknown-skill.svg";

export function skillIconUrl(skill: number): string {
  return iconUrl(skills[skill]?.icon) || UNKNOWN_SKILL_ICON;
}

export function specIcon(spec: string, profession: string): string {
  const info = Object.values(specs).find((entry) => entry?.name === spec);
  return iconUrl(info?.icon ?? professions[profession]?.icon);
}
