/* What the court and the hall of the Lonely Tower have in common: pillars of marble and gold, and the flesh of the kryptis on them */
import { MeshStandardMaterial, type BufferGeometry } from "three";
import { ball, boulder, join, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { createRandom } from "../random.ts";

export type TowerPoint = [x: number, y: number, z: number];

export interface TowerColors {
  marble: number;
  gold: number;
  gem: number;
  flesh: number;
}

export const TOWER_LOOKS = {
  marble: ({ marble }: TowerColors) => addRelief(new MeshStandardMaterial({ color: marble, roughness: 0.42 }), { contrast: 0.55, depth: 0.25, grain: [0.5, 1.2, 0.5] }),
  gold: ({ gold }: TowerColors) => addRelief(new MeshStandardMaterial({ color: gold, roughness: 0.55, metalness: 0.45 }), { contrast: 0.4, depth: 0.3 }),
  gem: ({ gem }: TowerColors) => new MeshStandardMaterial({ color: gem, roughness: 0.15, metalness: 0.3, emissive: gem, emissiveIntensity: 0.35 }),
  flesh: ({ flesh }: TowerColors) => addRelief(new MeshStandardMaterial({ color: flesh, roughness: 0.3, metalness: 0.1 }), { contrast: 1.3, depth: 1.5 }),
};

export const rail = (points: TowerPoint[], radius: number) => tube(points, points.map(() => radius), 6);

/** Its foot is a golden disc with claws that hold the marble, and its head opens like a flower. */
export function pillar(): Record<"marble" | "gold" | "gem", BufferGeometry> {
  const quarter = [0, 1, 2, 3].map((index) => (index * Math.PI) / 2);
  return {
    marble: turned([[0.8, 0.6], [0.72, 1.6], [0.64, 9.6]], 8),
    gold: join(
      turned([[0, 0], [1.42, 0], [1.42, 0.28], [1.3, 0.36], [1.3, 0.5], [1.05, 0.66], [0.8, 0.72]], 24),
      turned([[0.66, 9.3], [0.8, 9.4], [0.74, 9.7], [0.78, 10.2], [1.02, 10.7], [1.02, 10.9], [1.24, 11.1], [1.24, 11.3], [1.46, 11.5], [1.46, 11.8], [0, 11.8]], 24),
      ...quarter.flatMap((turn) => [
        rail([[0.66, 0.6, 0.66], [0.62, 1.6, 0.62], [0.5, 3, 0.5], [0.45, 9.5, 0.45]], 0.07).rotateY(turn),
        tube([[1.02, 0.5, 0], [0.98, 1.3, 0], [0.8, 2.3, 0], [0.74, 3.3, 0]], [0.2, 0.17, 0.09, 0.01], 6).rotateY(turn),
        tube([[0.7, 8.6, 0], [0.95, 9.2, 0], [1.15, 10, 0], [0.95, 10.5, 0]], [0.02, 0.08, 0.08, 0.03], 6).rotateY(turn),
      ]),
    ),
    gem: join(...quarter.map((turn) => ball(0.2, 2).scale(0.6, 1.2, 1).translate(1.12, 0.85, 0).rotateY(turn))),
  };
}

/** What climbs up a pillar from a puddle at its foot */
export function growth(seed: number): BufferGeometry {
  const random = createRandom(seed);
  const strand = () => {
    const [start, turn, top] = [random() * Math.PI * 2, (random() - 0.5) * 2.4, 5 + random() * 6.5];
    const at = (part: number): TowerPoint => [Math.cos(start + turn * part) * (1.7 - part * 0.95 + (part === 0 ? 0.9 : 0)), top * part, Math.sin(start + turn * part) * (1.7 - part * 0.95 + (part === 0 ? 0.9 : 0))];
    return tube([at(0), at(0.12), at(0.4), at(0.7), at(1)], [0.42, 0.4, 0.3, 0.2, 0.03], 7);
  };
  const lump = (index: number) => {
    const [angle, up] = [random() * Math.PI * 2, random() ** 1.4 * 8];
    return boulder(1.3 + random(), 1.2 + random() * 1.6, 1 + random() * 0.7, seed + index, 0.5, 3).translate(Math.cos(angle) * 0.75, up + 0.4, Math.sin(angle) * 0.75);
  };
  return join(...Array.from({ length: 11 }, strand), ...Array.from({ length: 13 }, (_, index) => lump(index)));
}
