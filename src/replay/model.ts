/*
 * Everything the replay shows. It is built in a web worker, so there are only plain objects and typed arrays in here.
 * Times are in milliseconds since the squad entered combat. Lengths are in inches as in the game,
 * with x to the east, y to the north, and a z that gets smaller higher up.
 */

import type { Mode } from "./mode.ts";

/** A value that stays the same until the next entry */
export interface StepTrack {
  times: Int32Array;
  values: Float32Array;
}

export interface PathTrack {
  times: Int32Array;
  /** x, y, z for each time */
  points: Float32Array;
  /** 1 if the actor teleported there, so there is no way between it and the point before */
  jumps: Uint8Array;
}

/** What a gadget does, by the names of its animations in the game */
export interface StateTrack {
  times: number[];
  names: string[];
}

export interface BuffTrack {
  buff: number;
  times: Int32Array;
  stacks: Uint16Array;
  /** When it runs out if nothing else happens */
  ends: Int32Array;
}

export interface Cast {
  skill: number;
  start: number;
  end: number;
  /** How long it would have taken without being cancelled */
  duration: number;
  /** Without an animation, like most stances and signets */
  isInstant: boolean;
  isCancelled: boolean;
  /** The id of an actor, or -1 */
  target: number;
  /** Where it is in the skill bar, see SkillBar. -1 if it is not in there */
  slot: number;
  /** When it can be used again */
  ready: number;
  /** Of a mantra: how many charges are left after this cast */
  charges?: number;
}

/** The first index of each part in a list of slots: 1 to 5, heal, three utilities, elite, and the skills of the profession */
export const Slot = { Weapon: 0, Heal: 5, Utility: 6, Elite: 9, Profession: 10, Count: 17 } as const;

/** What the skills 1 to 5 are, for example with a weapon set, a kit, or in a transformation */
export interface WeaponMode {
  /** The ids of the five skills, 0 for those that are not known */
  skills: number[];
  mainHand: string;
  offHand: string;
  /** A shroud that replaces the weapons without a weapon swap */
  isShroud?: boolean;
}

/** Logs do not contain the build, so it is put together from the skills that were used. */
export interface SkillBar {
  modes: WeaponMode[];
  /** The index in the list of modes */
  mode: StepTrack;
  /** Heal, three utilities and elite. Revenants have several of them, one for each legend. */
  utilitySets: number[][];
  utilitySet: StepTrack;
  profession: number[];
  downed: number[];
  /**
   * Soulbeasts have other skills on F1 to F5 while merged with their pet, so theirs are here instead of in `profession`.
   * A slot without a skill is undefined, one with an unknown skill 0.
   */
  beast?: { sets: (number | undefined)[][]; set: StepTrack };
  /** A skill that cannot be used while this buff is there, although it may be ready */
  blocked?: { slot: number; buff: BuffTrack };
}

export type Side = "squad" | "enemy" | "friendly";
/** What somebody is, for choosing who is visible. Pets are also all other minions of players, adds are all enemies except for the boss, and friends are everybody else, also what belongs to the arena. */
export type ActorRole = "player" | "illusion" | "pet" | "spirit" | "boss" | "add" | "friend";
export const LifeState = { Alive: 0, Down: 1, Dead: 2 } as const;
export const DefianceState = { Active: 0, Recover: 1, Immune: 2, None: 3 } as const;

/** The names of bodies that only their encounter knows */
export type ActorLook =
  | "hidden" | "bond" | "saul" | "deimos-giant" | "cannon" | "spear"
  | "amalgamate" | "amalgamate-left" | "amalgamate-right" | "scepter"
  | "hand-of-erosion" | "hand-of-eruption" | "pylon"
  | "toxic-geyser" | "sulfuric-geyser" | "titanspawn-geyser" | "bloodstone-shard"
  | "dragon" | "void-heart"
  | "giant-xera" | "phantom-xera"
  | "slubling";

/** Something that happens when its time is up, like a bomb that goes off. It can end earlier. */
export interface Countdown {
  start: number;
  end: number;
  /** When the time is up */
  zero: number;
  title: string;
  /** Only shown for the selected player, as everyone has it most of the time */
  isPersonal?: boolean;
}

/** A jump, as the log only has the way over the ground */
export interface Leap {
  start: number;
  end: number;
  /** Of the highest point, in inches. Below zero it dives into the ground and comes out again. */
  height: number;
}

/** A sign above the head of somebody: an arrow for the target of an attack, a small shard for who carries one, a diamond for the tank, or how many have to share an attack */
/** Somebody is thrown around or runs in fear, and cannot do anything. */
export interface Control {
  start: number;
  end: number;
  kind: "knockdown" | "launch" | "float" | "fear";
}

export interface HeadMark {
  start: number;
  end: number;
  color: string;
  /** An arrow without it */
  symbol?: "shard" | "tank" | "stun" | "orb" | "one" | "two" | "three" | "four" | "five" | "greenTwo" | "greenThree";
}

export interface Actor {
  /** The index in the list of actors */
  id: number;
  kind: "player" | "npc" | "gadget";
  side: Side;
  role: ActorRole;
  speciesId: number;
  name: string;
  account: string;
  subgroup: number;
  profession: string;
  /** The name of the elite specialization, or of the profession */
  spec: string;
  isRecorder: boolean;
  isCommander: boolean;
  /** A website draws it, so it is shown, even if it does nothing */
  isDrawn?: boolean;
  /** The owner of a minion, or -1 */
  master: number;
  hitboxWidth: number;
  hitboxHeight: number;
  start: number;
  end: number;
  /** 1 while it was near enough to the recording player */
  presence: StepTrack;
  /** 1 while it is out of the fight and comes back later. Only for those whose encounter knows that */
  absent?: StepTrack;
  maxHealth: number;
  path: PathTrack;
  /** The direction in radians, counterclockwise from the east */
  facing: StepTrack;
  /** In percent */
  health: StepTrack;
  /** In percent of the health */
  barrier: StepTrack;
  /** See DefianceState */
  defianceState: StepTrack;
  /** In percent */
  defiance: StepTrack;
  /** See LifeState */
  life: StepTrack;
  /** 1 if it can be targeted */
  targetable: StepTrack;
  /** 4 and 5 are the weapon sets on land, 2 is a kit or bundle, 3 is a transformation, 0 and 1 are under water. */
  weaponSet: StepTrack;
  /** 1 while it glides. Only for those who did */
  gliding?: StepTrack;
  /** 1 while it sits on something. Only for those whose encounter knows that */
  sitting?: StepTrack;
  /** 1 while it lies on the ground without being dead. Only for those whose encounter knows that */
  lying?: StepTrack;
  /** It has its health above its head although it is not an enemy, like the reapers at Dhuum */
  showsHealth?: boolean;
  /** Under this title, the health is shown in a bar on the screen */
  healthBar?: string;
  /** Times that run out above its head, only for those whose encounter knows them */
  countdowns?: Countdown[];
  casts: Cast[];
  buffs: BuffTrack[];
  /** Only for those whose encounter knows them, in the order of their time */
  leaps?: Leap[];
  /** Only for those who change their size: how many times their usual one they are, from that time on */
  size?: StepTrack;
  marks?: HeadMark[];
  controls?: Control[];
  /** Only for players */
  skillBar?: SkillBar;
  /** What a boss gives them on the special action key, and when */
  specialKeys?: { skill: number; name: string; icon?: string; start: number; end: number }[];
  /** Only for gadgets, and only in logs since November 2026 */
  states?: StateTrack;
  /** The name of a special body, see NAMED_LOOKS in src/scene/actors/looks.ts */
  look?: ActorLook;
  /** Other bodies that it has for a while */
  forms?: { look: ActorLook; start: number; end: number }[];
}

/** The models are in src/scene/arena/fixtures. */
export type FixtureKind =
  | "triangle" | "sinking" | "tile" | "ring"
  | "barrier" | "beacon" | "bloodstone" | "button" | "cage" | "chain" | "chunks" | "disc" | "fence" | "fire-wall" | "flames" | "fountain" | "gale" | "grate" | "hands" | "inflow" | "leyline" | "light-column" | "maze" | "mushroom" | "orb" | "outflow" | "palisade" | "passage" | "pillar" | "ribbons" | "ring-wall" | "sand-wall" | "shroom" | "spikes" | "splash" | "statue" | "stone-burst" | "stone-ring" | "thorns" | "updraft" | "waterspout" | "wave";

/** A part of the arena that moves or changes in the fight, like a platform that falls */
export interface Fixture {
  kind: FixtureKind;
  path: PathTrack;
  facing: StepTrack;
  states: StateTrack;
  /** In inches, for those that come in several sizes. Of a square it is half of its length. */
  radius?: number;
  color?: string;
  secondColor?: string;
  /** The part of its circle that it fills: without the inner radius, only as wide as an angle in degrees around where it faces, and only inside of the floor */
  sector?: { inner?: number; angle?: number; limit?: [x: number, y: number, radius: number] };
  /** In inches, how far each piece of it rises. Of a stone burst a factor for the height of its spikes and one for their thickness. */
  heights?: number[];
  /** Turns it by this many radians in a second */
  spin?: number;
  /** The other end of a chain or a ley line, or the top of a pillar */
  to?: [number, number, number];
}

export const HitKind = {
  Strike: 0,
  Critical: 1,
  Glancing: 2,
  Condition: 3,
  Block: 4,
  Evade: 5,
  Absorb: 6,
  Miss: 7,
  Interrupt: 8,
  Defiance: 9,
} as const;

/** What arcdps notes about a strike, as bits that are added up. Conditions have none of them. */
export const HitTrait = { Strike: 1, Critical: 2, Glancing: 4, Ninety: 8, Fifty: 16, Moving: 32, Flanking: 64 } as const;

/** All hits in the order of their time */
export interface Hits {
  times: Int32Array;
  sources: Int16Array;
  targets: Int16Array;
  skills: Int32Array;
  amounts: Int32Array;
  /** See HitKind */
  kinds: Uint8Array;
}

/** Instead of a player in a DamageSum: the swords that players throw at the Conjured Amalgamate */
export const CONJURED_SWORD = -1;

/** The damage of a player and their minions, added up over the fight. Also used for their damage on defiance bars (CC). */
export interface DamageSum {
  /** The id of the actor, or CONJURED_SWORD */
  player: number;
  /** When there was damage */
  times: Int32Array;
  /** All damage up to and including each of these times */
  all: Float64Array;
  /** Only that against the bosses */
  boss: Float64Array;
  /** The skill of each of these hits, 0 in a report */
  skills: Int32Array;
  /** See HitTrait, 0 in a report */
  traits: Uint8Array;
}

/** Visual effects of which only the place and the duration are known */
export interface Sparks {
  times: Int32Array;
  ends: Int32Array;
  /** The actor who made it, or -1 */
  sources: Int16Array;
  /** The actor it moves with, or -1 */
  anchors: Int16Array;
  /** x, y, z for those without an anchor */
  points: Float32Array;
}

/** How a missile looks that everybody has to watch. `radius` is in inches. */
export interface OrbLook {
  /** A shining ball, a light in a white ring, a light with a high flash, a dark sphere in coloured smoke, or a ragged cloud with yellow spots */
  style: "ball" | "ring" | "flash" | "rot" | "puff";
  color: string;
  radius: number;
}

export interface Missile {
  source: number;
  skill: number;
  start: number;
  end: number;
  from: [number, number, number];
  to: [number, number, number];
  /** The actor it follows, or -1 */
  target: number;
  /** If it is not that of its source */
  color?: string;
  /** Without it, it is a small light */
  look?: OrbLook;
  /** If set, it does not fly, but stays this many inches above its target */
  hovers?: number;
}

/** Something with a body that flies through the air: the sword that a player throws, or gold */
export interface Thrown {
  /** A heap of coins that flies from one place to another, or a wall of them that sweeps over the floor */
  kind: "sword" | "coins" | "coin-wall" | "breath";
  start: number;
  /** When it arrives */
  hit: number;
  end: number;
  from: [number, number, number];
  /** Of a wall, where this end of it is at the end */
  to: [number, number, number];
  /** Of a wall, its other end at the start and at the end */
  wide?: [[number, number, number], [number, number, number]];
  /** Of coins, in inches: how high they rise above the straight way, and how far they scatter where they land.
   * Of a breath: the height of the mouth, and the angle in degrees to which it widens. */
  arc?: number;
  spread?: number;
  count?: number;
  /** The actor who threw it, or -1 */
  source: number;
}

export type ShapeKind = "circle" | "doughnut" | "pie" | "rectangle" | "hexagon" | "arrow";

/** An area on the ground, with the sizes in the order that is usual for its kind */
export interface GroundShape {
  kind: ShapeKind;
  /** circle and hexagon: radius, doughnut: inner and outer radius, pie: radius, angle in degrees and maybe the radius of a hole, rectangle: width and height, arrow: length and the width of its head */
  size: number[];
  /** Of a circle that gets larger until its end. A doughnut keeps its width, so this is its outer radius at the start. */
  startRadius?: number;
  /** In milliseconds, for a circle that reaches its size before its end */
  growsFor?: number;
  start: number;
  end: number;
  color: string;
  opacity: number;
  /** A share of its brightness, for styles that do not use the opacity, like a shockwave */
  dim?: number;
  isOutline: boolean;
  /** It fills up until its end, like the warning before an attack. */
  isGrowing: boolean;
  style?: "oil" | "dome" | "sphere" | "hands" | "water" | "energy" | "storm" | "lava" | "cosmos" | "veins" | "rift" | "fire" | "molten" | "cracks" | "spring" | "shards" | "burst" | "petals" | "shockwave" | "border" | "portal" | "vines";
  icon?: string;
  /** The actor it moves with, or -1 */
  anchor: number;
  /** How far in front of the anchor its middle is, in inches */
  ahead?: number;
  point: [number, number, number];
  /** Radians, or that of the anchor */
  rotation: number | "facing";
  /** Turns it by this many radians in a second */
  spin?: number;
  /** It ends at the edge of the floor: the middle and the radius of it, in the game. A negative radius is a hexagon with corners to the east and west. */
  limit?: [x: number, y: number, radius: number];
  isPlayerSkill: boolean;
  /** It reflects or stops missiles, so it matters to everybody and stays while the effects of others are hidden. */
  isReflection?: boolean;
  /** The player who made it with a skill, or with a minion of theirs */
  source?: number;
  /** Something in the arena already shows it. */
  isOnlyOnMap?: boolean;
  /** Only shown while this player is the selected one, as in the game only they see it */
  onlyFor?: number;
}

/** A chain has rings, an arrow points to the second actor, a floor arrow lies on the ground, a warning becomes something else, and a curtain and thorns stand on the ground. Their width is their height. */
export type LinkKind = "beam" | "chain" | "braid" | "lightning" | "warning" | "arrow" | "floor-arrow" | "curtain" | "thorns" | "strands";

/** An actor, or a place that does not move */
export type LinkEnd = number | [number, number, number];

/** Something that goes from one actor to another */
export interface Link {
  kind: LinkKind;
  from: LinkEnd;
  to: LinkEnd;
  start: number;
  end: number;
  color: string;
  /** In inches */
  width: number;
  /** It turns around its start instead of leading to its end: the length in inches, the direction at the start in radians, and radians in a second */
  sweep?: { length: number; rotation: number; spin: number };
}

export interface Phase {
  name: string;
  start: number;
  end: number;
  /** Happens at the same time as another phase */
  isExtra?: boolean;
  /** The timeline does not color it */
  isPlain?: boolean;
}

/** A time that matters for the fight, like a weakness of the boss. The timeline marks it. */
export interface Highlight {
  name: string;
  start: number;
  end: number;
  /** Of a mechanic, with its own color. Without it, it is a weakness of the boss. */
  color?: string;
  /** The players it is about, as their names can be hidden they are not in the name */
  players?: number[];
}

/** Something in the fight that chooses or hits players, like a bomb. The window of the squad counts it for each of them. */
export interface Mechanic {
  /** Above its column, so it is short */
  name: string;
  /** What is counted */
  title: string;
  /** It adds up amounts instead of counting, like CC */
  isAmount?: boolean;
  /** In the order of their time. The player is the id of the actor. */
  events: { time: number; player: number; amount: number }[];
}

export type MessageKind = "down" | "dead" | "up" | "cast" | "defiance";

export interface Message {
  time: number;
  kind: MessageKind;
  /** The actor it is about, or -1 */
  actor: number;
  text: string;
  skill?: number;
}

export interface SquadMarker {
  /** 0 to 7: arrow, circle, heart, square, star, swirl, triangle, cross */
  index: number;
  start: number;
  end: number;
  point: [number, number, number];
}

/** How long one player gave Quickness or Alacrity to the others of one subgroup */
export interface BoonSum {
  player: number;
  buff: number;
  /** The subgroup that got it */
  group: number;
  /** How many others are in that subgroup */
  others: number;
  /** When the number of those who have it from the player changes */
  times: Int32Array;
  /** By then, the time that all of them had it */
  totals: Float64Array;
  /** How many of them have it from then on */
  rates: Uint16Array;
}

export interface Replay {
  /** Not known for fractals and training golems */
  mode?: Mode;
  /** Not known for reports, which do not have it over time */
  boons?: BoonSum[];
  bossId: number;
  /** The name of the class in Elite Insights, see src/data/encounters.json. Empty for an unknown one */
  encounter: string;
  name: string;
  mapId: number;
  arcBuild: number;
  gameBuild: number;
  /** In seconds since 1970 */
  startedAt: number;
  start: number;
  end: number;
  isSuccess: boolean;
  actors: Actor[];
  /** The actors for the health bar at the top, the most important one first */
  bosses: number[];
  /** Enemies whose health the timeline shows in place of that of the boss, while the boss is away */
  standIns?: { actor: number; start: number; end: number }[];
  phases: Phase[];
  highlights?: Highlight[];
  /** Only for the fights that have some */
  mechanics?: Mechanic[];
  hits: Hits;
  /** For each player, in the order of the actors, and for the conjured swords if they were thrown */
  damage: DamageSum[];
  /** The same players as in damage, in the same order */
  cc: DamageSum[];
  sparks: Sparks;
  shapes: GroundShape[];
  links: Link[];
  missiles: Missile[];
  /** Only for those whose encounter knows them, in the order of their start */
  thrown?: Thrown[];
  messages: Message[];
  squadMarkers: SquadMarker[];
  fixtures: Fixture[];
  /** Empty for skills without a name */
  skillNames: Record<number, string>;
}
