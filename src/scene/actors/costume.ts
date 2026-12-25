import { materialsOf } from "../figure/armor.ts";
import { Figure, type FigureModel } from "../figure/figure.ts";
import { Humanoid } from "./humanoid.ts";
import type { Costume } from "./look.ts";

/** Those without legs are only seen from the hips up, with a skirt below. */
const NO_LEGS = { thighL: 0.01, thighR: 0.01 };

/** Somebody who moves like a human, but has own clothes and an own shape */
export function dress(model: FigureModel, { colors, parts, proportions, floats }: Costume, scale: number, weapons: [mainHand: string, offHand: string] = ["", ""]): Humanoid {
  const figure = new Figure(model, { body: colors.body, joints: colors.joints, outfit: parts, materials: materialsOf(colors), proportions: { ...proportions, ...(floats !== undefined && NO_LEGS) } });
  const humanoid = new Humanoid(figure, scale, floats);
  humanoid.hold(...weapons);
  return humanoid;
}
