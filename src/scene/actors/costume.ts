import type { MeshStandardMaterial } from "three";
import { materialsOf } from "../figure/armor.ts";
import { Figure, type FigureModel } from "../figure/figure.ts";
import type { Glider } from "../figure/glider.ts";
import { addAura } from "./creature.ts";
import { addRelief } from "../relief.ts";
import { Humanoid } from "./humanoid.ts";
import type { Costume, Move } from "./look.ts";

/** Those without legs are only seen from the hips up, with a skirt below. */
const NO_LEGS = { thighL: 0.01, thighR: 0.01 };
/** From this scale on the camera gets near enough to see the structure of metal and cloth. */
const DETAILED = 1.25;

/** Somebody who moves like a human, but has own clothes and an own shape */
export function dress(model: FigureModel, { colors, parts, proportions, floats, slim, painted, dyes, upright, narrow, without, openHands, aura, skins }: Costume, scale: number, weapons: [mainHand: string, offHand: string] = ["", ""], moves?: Record<number, Move>, glider?: Glider): Humanoid {
  const materials = materialsOf(colors);
  if (painted) {
    for (const material of [materials.armor, materials.cloth]) {
      material.color.set(0xffffff);
      material.vertexColors = true;
    }
  }
  if (scale >= DETAILED) {
    addRelief(materials.armor, { contrast: 0.55, depth: 0.35, isBody: true });
    addRelief(materials.cloth, { contrast: 0.5, depth: 0.35, isBody: true });
  }
  const figure = new Figure(model, { body: colors.body, joints: colors.joints, outfit: parts, materials, slim, dyes, upright, narrow, without, openHands, skins, proportions: { ...proportions, ...(floats !== undefined && NO_LEGS) } });
  if (aura) for (const material of figure.surfaces) addAura(material as MeshStandardMaterial, aura.color, aura.shine);
  const humanoid = new Humanoid(figure, scale, floats, moves, glider);
  humanoid.hold(...weapons);
  return humanoid;
}
