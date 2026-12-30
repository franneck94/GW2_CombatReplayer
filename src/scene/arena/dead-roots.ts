/* Bare roots of dead trees that spread over the rocks of the Hall of Chains, as stems for the scenery "briars" */
import { createRandom } from "./random.ts";
import type { Briars } from "./scenery/briars.ts";

/** They lie on the ground around a place and rise at their ends. All sizes are in inches of the game. */
export function deadRoots(seed: number, [x, y]: [x: number, y: number], up: number, size: number, count = 6): Briars["stems"] {
  const random = createRandom(seed);
  return Array.from({ length: count }, (_, index) => {
    const turn = ((index + random() * 0.7) / count) * Math.PI * 2;
    const bend = (random() - 0.5) * 1.6;
    const long = size * (0.6 + random() * 0.6);
    const line = [0, 0.3, 0.6, 1].map((part): [number, number, number] => {
      const angle = turn + bend * part;
      return [x + Math.cos(angle) * long * part, y + Math.sin(angle) * long * part, up + long * (0.32 * Math.sin(part * 2.4) + (index % 2) * 0.35 * part ** 2)];
    });
    return { radius: size * (0.055 + random() * 0.03), line };
  });
}
