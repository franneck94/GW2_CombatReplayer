/* Ai, Arkk, Artsariiv, Ankka and Dagda, after the pictures in docs/bosses/real_boss_models */
import type { LookTable, Move } from "../look.ts";
import { AI, AI_DARK } from "./ai.ts";
import { ARTSARIIV } from "./artsariiv.ts";
import { ANKKA, ARKK } from "./asura.ts";
import { DAGDA } from "./dagda.ts";

/** Grasping Horror, Death's Hand, also on her way, Death's Embrace, the Necrotic Ritual and her arrival at the last place */
const ANKKA_MOVES: Record<number, Move> = {
  66246: { bends: 0.35, during: [0.3, 1], upper: "Spell_Simple_Shoot" },
  66564: { rises: 0.25, trembles: true, upper: "Spell_Simple_Idle_Loop" },
  66728: { trembles: true, upper: "Spell_Simple_Idle_Loop" },
  67160: { rises: 0.9, trembles: true, upper: "Spell_Simple_Idle_Loop" },
  65449: { rises: 1.1, trembles: true, upper: "Spell_Simple_Idle_Loop" },
  64754: { turns: 1, rises: 0.5 },
};

export const MAGI: LookTable = [
  [[23254], { costume: AI, weapons: ["Katana", "Katana"], scale: 1.5 }],
  [[23256], { costume: AI_DARK, weapons: ["Katana", "Katana"], scale: 1.5 }],
  [[17759], { costume: ARKK, scale: 1.9 }],
  [[17949], { costume: ARTSARIIV, weapons: ["Bloodscythe", ""], scale: 2.6, opacity: 0.9 }],
  [[23957, 24634], { costume: ANKKA, weapons: ["Staff", ""], scale: 0.95, moves: ANKKA_MOVES }],
  [[25705], { costume: DAGDA, scale: 2.1 }],
];
