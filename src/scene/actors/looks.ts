/* What the actors look like. Everybody without an entry gets a body by the size and the side. */
import { Group, type Object3D } from "three";
import type { Actor } from "../../replay/model.ts";
import { materialsOf, outfitOf, PALETTES } from "../figure/armor.ts";
import { Figure, type FigureModel } from "../figure/figure.ts";
import type { Body } from "./body.ts";
import { Beast, Ghost, Golem, Hands, Orb, Totem, type CreatureColors } from "./creatures.ts";
import { DeimosBody } from "./deimos-body.ts";
import { Humanoid } from "./humanoid.ts";

type Kind = "golem" | "beast" | "ghost" | "totem" | "orb" | "hands" | "deimos" | "none";
type Outfit = keyof typeof PALETTES;

interface Look extends Partial<CreatureColors> {
  kind?: Kind;
  /** For humanoids */
  outfit?: Outfit;
  weapons?: [mainHand: string, offHand: string];
  /** Instead of the one from the hitbox */
  scale?: number;
  opacity?: number;
  /** How far the ground is above its feet, in meters */
  sunk?: number;
}

const HUMAN_WIDTH = 24;
const NEUTRAL: CreatureColors = { main: 0x7a746a, dark: 0x3a3732, glow: 0xd8c89a };
const HOSTILE: CreatureColors = { main: 0x5e3a35, dark: 0x271817, glow: 0xff5a3c };

const colors = (main: number, dark: number, glow: number): CreatureColors => ({ main, dark, glow });
const STONE = { main: 0x6d717a, dark: 0x33363d };
const SPIRIT = colors(0x44606e, 0x1d2c35, 0x8fe8ff);
const SOUL = colors(0x24463a, 0x0f211b, 0x5cffb4);
const VOID = colors(0x3a2b52, 0x181022, 0xc48bff);
const ICE = colors(0x9fc3da, 0x4a6a82, 0xbfeaff);
const WHITE_MANTLE: Look = { outfit: "Guardian", ...colors(0xb9b2a0, 0x4a443a, 0xffd27a), weapons: ["Sword", "Shield"] };
const BANDIT: Look = { outfit: "Thief", ...colors(0x6e4a34, 0x2c1e16, 0xff9a4a), weapons: ["Rifle", ""] };

const LOOKS: [ids: number[], look: Look][] = [
  /* Spirit Vale */
  [[15438], { kind: "golem", ...STONE, glow: 0xe8f0ff }],
  [[15420], { kind: "golem", ...STONE, glow: 0x54e36a }],
  [[15431], { kind: "golem", ...STONE, glow: 0x4a9dff }],
  [[15433], { kind: "golem", ...STONE, glow: 0xff4a3a }],
  [[15426], { kind: "orb", ...colors(0x2a4a30, 0x1a2e1e, 0x6cff7a), scale: 1.2 }],
  [[15429, 15434, 16024, 16005, 15414, 15410, 15389, 15409, 15390, 15425], { kind: "ghost", ...SPIRIT }],
  [[15375], { outfit: "Engineer", ...colors(0x8a2f22, 0x2a1512, 0xffa03c), weapons: ["Rifle", ""], scale: 1.35 }],
  [[15430], { outfit: "Engineer", weapons: ["Pistol", "Pistol"], scale: 1.2 }],
  [[15372], { ...BANDIT, scale: 1.2 }],
  [[15404], { outfit: "Warrior", weapons: ["Hammer", ""], scale: 1.6 }],
  [[15400, 15397, 15421, 16065, 16117, 16138], BANDIT],
  /* Salvation Pass */
  [[16123], { kind: "beast", ...colors(0x5c6a3c, 0x26301a, 0xd6ff5a) }],
  [[16071, 16104, 16077, 16064], { kind: "beast", ...colors(0x74824c, 0x2e3820, 0xd6ff5a), scale: 0.8 }],
  [[16088], { outfit: "Warrior", weapons: ["Hammer", ""], scale: 1.6 }],
  [[16137], { outfit: "Ranger", weapons: ["Rifle", ""], scale: 1.4 }],
  [[16125], { outfit: "Elementalist", weapons: ["Torch", "Torch"], scale: 1.4 }],
  [[16115], { outfit: "Necromancer", ...colors(0x7a1f22, 0x220c0e, 0xff3040), weapons: ["Scepter", ""], scale: 1.9 }],
  [[16139, 16108, 16068], { kind: "none" }],
  /* Stronghold of the Faithful */
  [[16235, 16261], { kind: "golem", ...colors(0x6a6486, 0x2c2840, 0xd88cff) }],
  [[16246, 16286], { outfit: "Mesmer", ...colors(0xb04a86, 0x3a1630, 0xff8ae0), weapons: ["Scepter", ""], scale: 1.6 }],
  [[16253, 16241, 16234], { ...WHITE_MANTLE, weapons: ["Hammer", ""], scale: 1.4 }],
  [[16220, 16265, 16281, 16272, 16288, 16240], WHITE_MANTLE],
  [[16222], { kind: "beast", ...colors(0x4a4038, 0x201b17, 0xff9a4a), scale: 1.2 }],
  [[16247], { kind: "ghost", ...colors(0x8a8478, 0x3a3630, 0xff6aa0) }],
  /* Bastion of the Penitent */
  [[17194, 17106], { kind: "golem", ...colors(0x5f7a62, 0x26352a, 0x5cffa0) }],
  [[17172], { outfit: "Guardian", ...colors(0xc7a85a, 0x3c3020, 0x6cffc8), weapons: ["Scepter", "Focus"], scale: 3.2 }],
  [[17181], { outfit: "Ranger", ...colors(0x2f7a62, 0x12302a, 0x6cffc8) }],
  [[17188], { outfit: "Warrior", ...colors(0x6e5a48, 0x2a211a, 0xffb04a), weapons: ["Spear", ""], scale: 4.6 }],
  [[17208], { outfit: "Warrior", weapons: ["Axe", "Axe"], scale: 2.2 }],
  [[17124], { outfit: "Thief", weapons: ["Dagger", "Dagger"], scale: 1.3 }],
  [[17154, 17133], { kind: "deimos", scale: 3 }],
  [[17126], { outfit: "Guardian", ...colors(0xe0d4b8, 0x5a4a34, 0xffd884), weapons: ["", ""], scale: 1.1 }],
  [[17206, 17335, 17163, 17161, 17355], { outfit: "Revenant", ...colors(0x5a2a30, 0x1e0f12, 0xff4a30), weapons: ["Sword", "Dagger"], scale: 2 }],
  [[17213, 17233], { kind: "ghost", ...colors(0x4a2024, 0x1c0c0e, 0xff5a3a), scale: 1.05 }],
  [[17221], { kind: "hands", ...colors(0x54282a, 0x200e10, 0xff3a20), scale: 1.15 }],
  [[17303], { kind: "orb", ...colors(0x3a1a40, 0x241028, 0xd050ff), scale: 1.1 }],
  [[17332, 17212], { kind: "none" }],
  /* Hall of Chains */
  [[19767], { outfit: "Necromancer", ...colors(0xb8ac98, 0x2c2620, 0x5cffb4), weapons: ["Staff", ""], scale: 2.4 }],
  [[19450], { outfit: "Necromancer", ...colors(0x1d2b28, 0x0a1110, 0x4dffa8), weapons: ["Staff", ""], scale: 4.4 }],
  [[19831, 19681, 19807, 19759, 19422, 19474], { kind: "ghost", ...SOUL }],
  [[19691], { kind: "golem", ...ICE }],
  [[19536], { kind: "beast", ...SOUL }],
  [[19651, 19844], { kind: "orb", ...SOUL, scale: 3 }],
  [[19464], { kind: "totem", ...colors(0x7a4a44, 0x33201e, 0xff8a6a) }],
  /* Mythwright Gambit */
  [[43974, 21291], { kind: "golem", ...colors(0xb08a4a, 0x4a3820, 0xffd060), scale: 9 }],
  [[21105, 21089], { outfit: "Thief", ...colors(0x2f6c9a, 0x10283c, 0x6cd8ff), weapons: ["Sword", "Sword"], scale: 1.7 }],
  [[20934], { kind: "ghost", ...colors(0x2a4a8a, 0x101c38, 0xff9a3c), scale: 4.5 }],
  [[21285, 20997, 21183], { kind: "beast", ...colors(0x8a4a2a, 0x361c10, 0xff8a3c), scale: 7 }],
  [[21073], { kind: "golem", ...colors(0x4a2a22, 0x1c100d, 0xff6a20), scale: 7 }],
  /* The Key of Ahdashim */
  [[22006], { kind: "golem", ...colors(0x9a6a44, 0x3e2a1a, 0xffc060), scale: 3.4 }],
  [[21964, 21955, 21975], { kind: "ghost", ...colors(0x8aa8c8, 0x33465c, 0xd0f0ff) }],
  [[21961, 21957], { kind: "none" }],
  [[22000], { outfit: "Elementalist", ...colors(0x5a3a9a, 0x1e1238, 0xc07aff), weapons: ["Scepter", ""], scale: 4.2 }],
  /* Mount Balrior */
  [[26725, 26742, 26771], { kind: "golem", ...colors(0x5a6a34, 0x262e16, 0xc8ff4a) }],
  [[26774, 26867], { kind: "golem", ...colors(0x4a5a86, 0x1c2438, 0x8ad0ff) }],
  [[26712], { kind: "golem", ...colors(0x8a5a3a, 0x3a2416, 0xffa040) }],
  [[26744, 26797], { kind: "beast", ...colors(0x7a5a40, 0x33251a, 0xffa040), scale: 3 }],
  /* Encounters outside of the wings */
  [[22154, 22436], { kind: "golem", ...ICE, scale: 6.5 }],
  [[22492], { outfit: "Necromancer", ...colors(0x5a7a96, 0x1c2a38, 0x9fe0ff), weapons: ["Hammer", ""], scale: 1.7 }],
  [[22521], { kind: "beast", ...colors(0xb0a894, 0x3e3a32, 0xff5a3c), scale: 5 }],
  [[22343, 22481], { outfit: "Warrior", ...colors(0xd0d6da, 0x4a5258, 0x9fe0ff), weapons: ["Greatsword", ""], scale: 2.2 }],
  [[22711], { kind: "ghost", ...ICE, scale: 6 }],
  [[24033, 23826], { outfit: "Thief", ...colors(0x8a2a3a, 0x2c0f16, 0xffa0a8), weapons: ["Sword", "Pistol"], scale: 1.4 }],
  [[24768, 25247, 24431, 23656, 24396, 25262], { outfit: "Engineer", ...colors(0x9a2434, 0x300c12, 0x7affc0), weapons: ["Rifle", ""], scale: 2 }],
  [[23957, 24634], { outfit: "Necromancer", ...VOID, weapons: ["Staff", ""], scale: 1.6 }],
  [[24485, 24266], { outfit: "Guardian", ...colors(0x2f8a78, 0x12342e, 0x8affe0), weapons: ["Sword", ""], scale: 1.7 }],
  [[24660, 25271], { kind: "golem", ...colors(0x3f7a72, 0x1a3430, 0x6affd8), scale: 3.6 }],
  [[24261, 25236], { outfit: "Warrior", weapons: ["Hammer", ""], scale: 2.4 }],
  [[24254, 25280], { outfit: "Mesmer", weapons: ["Greatsword", ""], scale: 2.2 }],
  [[23618, 25242], { outfit: "Elementalist", weapons: ["Staff", ""], scale: 2.2 }],
  [[23612, 25259], { outfit: "Ranger", weapons: ["Rifle", ""], scale: 2.2 }],
  [[23956, 23846, 25025, 23995, 43488, 1378], { kind: "beast", ...VOID }],
  [[25413, 25414], { kind: "golem", ...STONE, glow: 0xff4a3a, scale: 3.2 }],
  [[25415, 25416], { kind: "golem", ...STONE, glow: 0x54e36a, scale: 3.2 }],
  [[25419, 25423], { kind: "golem", ...STONE, glow: 0x4a9dff, scale: 3.2 }],
  [[25705], { kind: "ghost", ...colors(0x3a4a8a, 0x161c38, 0xffd884), scale: 2.8 }],
  [[25989, 25967, 26049, 26034, 25677, 25700, 25979], { kind: "golem", ...VOID }],
  [[27124], { kind: "beast", ...colors(0x2f8a9a, 0x123a42, 0x7affea) }],
  [[28106, 28033, 28017], { kind: "golem", ...VOID, glow: 0xffd060 }],
  [[21333], { kind: "golem", ...ICE, scale: 3.4 }],
  /* Fractals */
  [[17021], { kind: "golem", ...colors(0x7a7f86, 0x33373c, 0x54e36a), scale: 4 }],
  [[17028, 16948], { kind: "ghost", ...colors(0x2a4a34, 0x101f16, 0x8aff5a), scale: 3 }],
  [[17632, 17949, 17759], { outfit: "Revenant", ...colors(0x5a5a8a, 0x1e1e34, 0xffd884), weapons: ["Staff", ""], scale: 2.6 }],
  /* Training area */
  [[16199, 19645, 19676, 16202, 16177, 16198, 16178, 16169, 16176, 16174], { kind: "golem", ...colors(0x9aa4b2, 0x3f4650, 0x6cd8ff) }],
];
/** For actors that only their encounter knows, see src/encounters */
const NAMED_LOOKS: Record<NonNullable<Actor["look"]>, Look> = {
  hidden: { kind: "none" },
  bond: { kind: "totem", ...colors(0x4a2a2c, 0x201012, 0xff3a20), scale: 1.8 },
  "deimos-giant": { kind: "deimos", scale: 17, sunk: 19.7 },
};
const looksById = new Map(LOOKS.flatMap(([ids, look]) => ids.map((id) => [id, look] as const)));

/** A wide hitbox means a large body, but titans are not quite as large as their hitbox. */
function scaleOf(actor: Actor): number {
  return Math.min(13, Math.max(0.75, (Math.max(HUMAN_WIDTH, actor.hitboxWidth) / HUMAN_WIDTH) ** 0.85));
}

function lookOfMinion(actor: Actor): Look {
  const { name } = actor;
  if (/Illusion|Phantas|Clone/i.test(name)) return { outfit: "Mesmer", weapons: ["Sword", ""], opacity: 0.55 };
  if (/Elemental/i.test(name)) return { kind: "ghost", ...colors(0x8a4a2a, 0x361c10, 0xff9a4a), scale: 0.9 };
  if (/\bMech\b/i.test(name)) return { kind: "golem", ...colors(0x3f7a72, 0x1a3430, 0x6affd8), scale: 1.25 };
  if (/Tablet|Turret|Spirit|Banner|Gyro/i.test(name)) return { kind: "totem", ...colors(0x5a564d, 0x2c2a26, 0x8a8468), scale: 0.55 };
  if (/Fiend|Horror|Bone|Flesh|Jagged/i.test(name)) return { kind: "beast", ...SOUL, scale: 0.6 };
  if (name === "") return { kind: "orb", ...NEUTRAL, scale: 0.6 };
  return { kind: "beast", ...colors(0x7a6248, 0x33291e, 0xffd884), scale: 0.65 };
}

function lookOf(actor: Actor): Look {
  if (actor.look) return NAMED_LOOKS[actor.look];
  if (actor.master >= 0) return lookOfMinion(actor);
  const known = looksById.get(actor.speciesId);
  if (known && actor.kind === "npc") return known;
  if (actor.kind === "gadget") return known && actor.maxHealth > 1e6 ? known : { kind: "totem", ...(actor.side === "enemy" ? HOSTILE : NEUTRAL) };
  return actor.side === "enemy" ? { outfit: "Revenant", ...HOSTILE, weapons: ["Sword", ""] } : { outfit: "Ranger", ...NEUTRAL, weapons: ["Sword", ""] };
}

function buildHumanoid(model: FigureModel, look: Look, scale: number): Humanoid {
  const outfit = look.outfit ?? "Warrior";
  const base = PALETTES[outfit];
  const palette = look.main === undefined ? base : { body: look.main, joints: look.dark!, armor: look.main, cloth: look.dark!, accent: look.glow! };
  const humanoid = new Humanoid(new Figure(model, { body: palette.body, joints: palette.joints, outfit: outfitOf(outfit), materials: materialsOf(palette) }), scale);
  humanoid.hold(...(look.weapons ?? ["Sword", ""]));
  return humanoid;
}

export interface BuiltBody {
  body: Body;
  /** Parts that move on their own, not with the root */
  loose?: Object3D;
  /** Of the whole body when it is visible */
  opacity: number;
}

/** Undefined for actors that are not visible in the game either */
export function buildBody(actor: Actor, model: FigureModel): BuiltBody | undefined {
  const look = lookOf(actor);
  const scale = look.scale ?? scaleOf(actor);
  const opacity = look.opacity ?? 1;
  const creature: CreatureColors = { main: look.main ?? HOSTILE.main, dark: look.dark ?? HOSTILE.dark, glow: look.glow ?? HOSTILE.glow };
  switch (look.kind) {
    case "none":
      return undefined;
    case "golem":
      return { body: new Golem(creature, scale * 0.85), opacity };
    case "beast":
      return { body: new Beast(creature, scale), opacity };
    case "ghost":
      return { body: new Ghost(creature, scale), opacity };
    case "totem":
      return { body: new Totem(creature, scale), opacity };
    case "orb":
      return { body: new Orb(creature, scale), opacity };
    case "hands":
      return { body: new Hands(creature, scale), opacity };
    case "deimos": {
      const body = new DeimosBody(model, scale, look.sunk);
      const loose = new Group();
      loose.add(...body.flails.map((flail) => flail.group));
      return { body, loose, opacity };
    }
    default:
      return { body: buildHumanoid(model, look, scale), opacity };
  }
}

export function buildPlayer(actor: Actor, model: FigureModel): Humanoid {
  const palette = PALETTES[actor.profession] ?? PALETTES.Warrior;
  return new Humanoid(new Figure(model, { body: palette.body, joints: palette.joints, outfit: outfitOf(actor.profession), materials: materialsOf(palette) }), 1);
}
