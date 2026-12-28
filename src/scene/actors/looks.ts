/* What the actors look like. Everybody without an entry gets a body by the size and the side. */
import type { Actor } from "../../replay/model.ts";
import { outfitOf, PALETTES } from "../figure/armor.ts";
import type { FigureModel } from "../figure/figure.ts";
import { Glider } from "../figure/glider.ts";
import type { Body } from "./body.ts";
import { AHDASHIM, earthHand, pylon } from "./bosses/ahdashim.ts";
import { ANKKA_ADDS } from "./bosses/ankka.ts";
import { amalgamate, AmalgamateArm } from "./bosses/amalgamate.ts";
import { scepter } from "./bosses/conjured.ts";
import { BALRIOR, geyser } from "./bosses/balrior.ts";
import { BASTION, bond, deimosGiant } from "./bosses/bastion.ts";
import { DragonHead } from "./bosses/dragonvoid.ts";
import { ensolyss } from "./bosses/ensolyss.ts";
import { eparch } from "./bosses/eparch.ts";
import { KANAXAI } from "./bosses/kanaxai.ts";
import { HALL_OF_CHAINS } from "./bosses/hall-of-chains.ts";
import { MAGI } from "./bosses/magi.ts";
import { lamp, MYTHWRIGHT } from "./bosses/mythwright.ts";
import { SALVATION_PASS } from "./bosses/salvation-pass.ts";
import { spear } from "./bosses/samarog.ts";
import { cannon, spectralEgg, SPIRIT_VALE } from "./bosses/spirit-vale.ts";
import { bloodstone, STRONGHOLD } from "./bosses/stronghold.ts";
import { STRIKES_CANTHA } from "./bosses/strikes-cantha.ts";
import { STRIKES_ISLES } from "./bosses/strikes-isles.ts";
import { prison, STRIKES_NORTH } from "./bosses/strikes-north.ts";
import { restlessSoul } from "./bosses/undead.ts";
import { bloodstoneShard } from "./bosses/ura.ts";
import { giantXera, phantomXera } from "./bosses/xera.ts";
import type { CreatureColors } from "./creature.ts";
import { Beast, Ghost, Golem, Hands, Orb, StandingStone, Tornado } from "./creatures.ts";
import { dress } from "./costume.ts";
import type { Humanoid } from "./humanoid.ts";
import { colors, type Look, type LookTable } from "./look.ts";
import { PETS, playerMech } from "./pets.ts";

const HUMAN_WIDTH = 24;
const NEUTRAL: CreatureColors = { main: 0x7a746a, dark: 0x3a3732, glow: 0xd8c89a };
const HOSTILE: CreatureColors = { main: 0x5e3a35, dark: 0x271817, glow: 0xff5a3c };

const SOUL = colors(0x24463a, 0x0f211b, 0x5cffb4);
const LOOKS: LookTable = [
  ...SPIRIT_VALE,
  ...SALVATION_PASS,
  ...STRONGHOLD,
  ...BASTION,
  ...HALL_OF_CHAINS,
  ...MYTHWRIGHT,
  ...AHDASHIM,
  ...BALRIOR,
  ...STRIKES_NORTH,
  ...STRIKES_CANTHA,
  ...ANKKA_ADDS,
  ...MAGI,
  ...STRIKES_ISLES,
  ...PETS,
  /* Fractals */
  [[17021], { kind: "golem", ...colors(0x7a7f86, 0x33373c, 0x54e36a), scale: 4 }],
  [[16948], { build: ensolyss, scale: 3 }],
  [[26231], { build: eparch, scale: 2.4 }],
  [[25577], { costume: KANAXAI, weapons: ["Emberaxe", "Emberaxe"], scale: 3 }],
  [[17028], { kind: "ghost", ...colors(0x2a4a34, 0x101f16, 0x8aff5a), scale: 3 }],
  [[17632], { outfit: "Revenant", ...colors(0x5a5a8a, 0x1e1e34, 0xffd884), weapons: ["Staff", ""], scale: 2.6 }],
  /* Helpers of a boss that nobody can see */
  [[16271, 16223, 16280, 17106, 21291, 21978, 21341, 22224, 22468], { kind: "none" }],
  /* Training area */
  [[16199, 19645, 19676, 16202, 16177, 16198, 16178, 16169, 16176, 16174], { kind: "golem", ...colors(0x9aa4b2, 0x3f4650, 0x6cd8ff) }],
];
/** For actors that only their encounter knows, see src/encounters */
const NAMED_LOOKS: Record<NonNullable<Actor["look"]>, Look> = {
  hidden: { kind: "none" },
  bond: { build: bond, scale: 1.6 },
  "deimos-giant": { build: deimosGiant, scale: 17 },
  cannon: { build: cannon, scale: 1.3 },
  spear: { build: spear, scale: 1.8 },
  amalgamate: { build: () => amalgamate() },
  "amalgamate-left": { build: () => new AmalgamateArm("left") },
  "amalgamate-right": { build: () => new AmalgamateArm("right") },
  scepter: { build: scepter, scale: 1.5 },
  "hand-of-erosion": { build: earthHand(0x3cdcff, true), scale: 5 },
  "hand-of-eruption": { build: earthHand(0x8fe8ff, false), scale: 5 },
  pylon: { build: pylon, scale: 2.4 },
  "toxic-geyser": { build: geyser(0x6fe03a), scale: 1.7 },
  "sulfuric-geyser": { build: geyser(0xf2d21e), scale: 2 },
  "titanspawn-geyser": { build: geyser(0xff9a1e), scale: 2 },
  "bloodstone-shard": { build: bloodstoneShard, scale: 1 },
  dragon: { build: (scale) => new DragonHead(scale), scale: 7 },
  "giant-xera": { build: giantXera, scale: 13.5 },
  "phantom-xera": { build: phantomXera, scale: 10 },
};
const ICE = prison(0x8fc6ea, 0x3a86c8);
/** Gadgets have no number that stays the same, so this only works with the English game. Without an entry they are stones. */
const GADGETS: Record<string, Look | undefined> = {
  Tablet: { kind: "stone", ...colors(0x5a564d, 0x2c2a26, 0x8a8468), scale: 0.55 },
  "Spectral Darkness": { kind: "orb", ...colors(0x1c1026, 0x0b0612, 0x9a4cff), scale: 1.7 },
  "Spectral Prison": { build: spectralEgg, scale: 1 },
  "Bloodstone Shard": { build: bloodstone, scale: 2.2 },
  "Bloodstone Fragment": { build: bloodstone, scale: 1.2 },
  "Charged Bloodstone": { build: bloodstone, scale: 2.8 },
  "Volatile Soul": { build: restlessSoul, scale: 1.3 },
  "Pure Oblivion": { kind: "none" },
  "Qadim's Lamp": { build: lamp, scale: 2.4 },
  "Ice Block": { build: ICE, scale: 1.3 },
  "Bound Ice Elemental": { build: ICE, scale: 1.8 },
  "Branded Prison": { build: prison(0xa060e0, 0x7a2ae0), scale: 1.3 },
  "Gravity Ball": { kind: "orb", ...colors(0x2a1840, 0x120a1e, 0xb46cff), scale: 2.2 },
};
const looksById = new Map(LOOKS.flatMap(([ids, look]) => ids.map((id) => [id, look] as const)));

/** A wide hitbox means a large body, but titans are not quite as large as their hitbox. */
function scaleOf(actor: Actor): number {
  return Math.min(13, Math.max(0.75, (Math.max(HUMAN_WIDTH, actor.hitboxWidth) / HUMAN_WIDTH) ** 0.85));
}

function lookOfMinion(actor: Actor): Look {
  const { name, role } = actor;
  if (role === "illusion") return { outfit: "Mesmer", weapons: ["Sword", ""], opacity: 0.55 };
  if (/Elemental/i.test(name)) return { kind: "ghost", ...colors(0x8a4a2a, 0x361c10, 0xff9a4a), scale: 0.9 };
  if (/\bMech\b/i.test(name)) return { build: playerMech, scale: 1 };
  if (role === "spirit") return { kind: "ghost", ...colors(0x3f7a78, 0x173433, 0x7af0dc), scale: 0.75, opacity: 0.6 };
  if (/Tablet|Turret|Banner|Gyro/i.test(name)) return { kind: "stone", ...colors(0x5a564d, 0x2c2a26, 0x8a8468), scale: 0.55 };
  if (/Fiend|Horror|Bone|Flesh|Jagged/i.test(name)) return { kind: "beast", ...SOUL, scale: 0.6 };
  if (name === "") return { kind: "orb", ...NEUTRAL, scale: 0.6 };
  return { kind: "beast", ...colors(0x7a6248, 0x33291e, 0xffd884), scale: 0.65 };
}

function lookOf(actor: Actor): Look {
  if (actor.look) return NAMED_LOOKS[actor.look];
  /* the helpers of a boss belong to it, like the pets of players */
  const known = actor.kind === "npc" ? looksById.get(actor.speciesId) : undefined;
  if (known) return known;
  if (actor.master >= 0) return lookOfMinion(actor);
  if (actor.kind === "gadget") return GADGETS[actor.name] ?? { kind: "stone", ...(actor.side === "enemy" ? HOSTILE : NEUTRAL) };
  return actor.side === "enemy" ? { outfit: "Revenant", ...HOSTILE, weapons: ["Sword", ""] } : { outfit: "Ranger", ...NEUTRAL, weapons: ["Sword", ""] };
}

function buildHumanoid(model: FigureModel, { outfit = "Warrior", costume, weapons = costume ? ["", ""] : ["Sword", ""], moves, main, dark, glow }: Look, scale: number): Humanoid {
  const palette = main === undefined ? PALETTES[outfit] : { body: main, joints: dark!, armor: main, cloth: dark!, accent: glow! };
  return dress(model, costume ?? { colors: palette, parts: outfitOf(outfit) }, scale, weapons, moves);
}

function buildCreature(kind: NonNullable<Look["kind"]>, look: CreatureColors, scale: number): Body | undefined {
  switch (kind) {
    case "none":
      return undefined;
    case "golem":
      return new Golem(look, scale * 0.85);
    case "beast":
      return new Beast(look, scale);
    case "ghost":
      return new Ghost(look, scale);
    case "stone":
      return new StandingStone(look, scale);
    case "orb":
      return new Orb(look, scale);
    case "hands":
      return new Hands(look, scale);
    case "tornado":
      return new Tornado(look, scale);
  }
}

export interface BuiltBody {
  body: Body;
  /** Of the whole body when it is visible */
  opacity: number;
}

/** Undefined for actors that are not visible in the game either */
export function buildBody(actor: Actor, model: FigureModel): BuiltBody | undefined {
  const look = lookOf(actor);
  const { kind, build, main = HOSTILE.main, dark = HOSTILE.dark, glow = HOSTILE.glow, scale = scaleOf(actor), opacity = 1 } = look;
  const body = build ? build(scale, model) : kind ? buildCreature(kind, { main, dark, glow }, scale) : buildHumanoid(model, look, scale);
  return body && { body, opacity };
}

export function buildPlayer(actor: Actor, model: FigureModel): Humanoid {
  const colors = PALETTES[actor.profession] ?? PALETTES.Warrior;
  return dress(model, { colors, parts: outfitOf(actor.profession) }, 1, undefined, undefined, actor.gliding && new Glider(colors.armor, colors.accent));
}
