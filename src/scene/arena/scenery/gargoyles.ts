/* Winged dragons of stone, with wings of dark metal, on consoles at the edge of a platform. They sit on bells of slate and hold the chains of a prisoner. */
import { Mesh, MeshStandardMaterial, type BufferGeometry } from "three";
import { curved, type Point } from "../../actors/bosses/bones.ts";
import { boulder, cone, join, mirror, plate, rod, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";
import { facingCenter, still } from "./tools.ts";

export interface Gargoyles {
  kind: "gargoyles";
  color: number;
  wings: number;
  /** Of the consoles that carry them, and of their bells */
  stone: number;
  bell: number;
  /** In degrees, from the east to the south */
  angles: number[];
  gap: number;
}

const SIDES = [1, -1] as const;

/** Bones with a torn skin between them */
function wing(): BufferGeometry {
  const skin = plate([[0, 0], [0.55, 0.75], [0.95, 1.5], [1.7, 2], [2.6, 2.25], [3.5, 2.2], [2.75, 1.75], [2.55, 1.15], [2.15, 1.3], [1.9, 0.5], [1.5, 0.85], [1.15, 0], [0.8, 0.35], [0.35, -0.35]], 0.025);
  const bones = [
    tube([[0, 0, 0], [0.5, 0.75, 0], [0.95, 1.52, 0]], [0.12, 0.1, 0.08], 6), tube([[0.95, 1.52, 0], [2, 2.12, 0], [3.55, 2.22, 0]], [0.08, 0.055, 0.02], 6),
    tube([[0.95, 1.5, 0], [1.9, 1.6, 0], [2.6, 1.12, 0]], [0.055, 0.045, 0.015], 5), tube([[0.95, 1.5, 0], [1.5, 1.2, 0], [1.93, 0.46, 0]], [0.055, 0.045, 0.015], 5), tube([[0.95, 1.5, 0], [1.1, 0.8, 0], [1.16, -0.04, 0]], [0.05, 0.04, 0.015], 5),
    curved([[0.95, 1.5, 0], [0.9, 1.72, 0.05], [0.98, 1.92, 0.16]], 0.05, 5),
  ];
  return join(skin, ...bones).rotateX(-0.25).rotateY(0.62).translate(0.16, 1.62, -0.2);
}

function dragon(): BufferGeometry {
  const leg: Point[] = [[0.2, 1.25, -0.2], [0.52, 1.2, 0.22], [0.42, 0.82, 0.3], [0.46, 0.62, 0.52]];
  const arm: Point[] = [[0.24, 1.72, 0.12], [0.5, 1.4, 0.36], [0.36, 1.06, 0.7], [0.4, 0.68, 0.82]];
  const side = join(
    tube(leg, [0.2, 0.17, 0.11, 0.07], 8), tube(arm, [0.14, 0.1, 0.08, 0.05], 7),
    ...[-0.1, 0, 0.1].flatMap((shift) => [curved([[0.46 + shift, 0.66, 0.5], [0.46 + shift * 1.6, 0.68, 0.68], [0.46 + shift * 1.8, 0.56, 0.76]], 0.04, 4), curved([[0.4 + shift, 0.72, 0.8], [0.4 + shift * 1.6, 0.72, 0.95], [0.4 + shift * 1.8, 0.56, 1]], 0.035, 4)]),
    curved([[0.09, 2.44, 1.05], [0.16, 2.62, 0.86], [0.2, 2.68, 0.6]], 0.045, 5),
  );
  return join(
    side, mirror(side),
    tube([[0, 1.05, -0.42], [0, 1.4, -0.3], [0, 1.78, 0.02], [0, 2.1, 0.22]], [0.25, 0.32, 0.29, 0.17], 10), tube([[0, 2, 0.16], [0, 2.4, 0.46], [0, 2.54, 0.82], [0, 2.36, 1.12]], [0.19, 0.13, 0.1, 0.12], 9),
    boulder(0.24, 0.22, 0.4, 5).rotateX(0.5).translate(0, 2.33, 1.2), boulder(0.16, 0.1, 0.32, 6).rotateX(0.8).translate(0, 2.16, 1.2), ...SIDES.flatMap((x) => [0.05, 0.13].map((z) => cone(0.018, 0.09, 4).rotateX(Math.PI).translate(x * 0.06, 2.2, 1.24 + z))),
    /* a row of spines, and the tail around the pot */
    ...Array.from({ length: 9 }, (_, index) => cone(0.05, 0.22, 4).rotateX(-0.6 - index * 0.06).translate(0, 1.1 + index * 0.17, -0.66 + index * 0.14)),
    tube([[0, 1.1, -0.45], [0.4, 0.84, -0.8], [0.95, 0.66, -0.55], [1.12, 0.4, 0], [0.95, 0.1, 0.5]], [0.2, 0.16, 0.12, 0.08, 0.02], 7),
  );
}

/** They are nearly 8 meters high in the game. */
const SIZE = 1.6;
/** How much higher the dragon sits than on the ground */
const SEAT = 1.05;
const bell = () => turned([[1.3, 0], [1.34, 0.14], [1.16, 0.26], [1.08, 0.3], [1, 0.62], [0.86, 1.05], [0.78, 1.42], [0.84, 1.52], [0.7, 1.64], [0, 1.66]], 22);
/** Its top is even with the floor. From there it gets narrower down to the pillar. */
const bracket = () => join(rod(2.35, 2.45, 1.3, 8).translate(0, -0.68, 0), rod(2.65, 2.65, 0.26, 8).translate(0, -0.2, 0), rod(2.35, 0.7, 4.2, 8).scale(1, 1, 0.8).translate(0, -3.4, 0.5)).rotateY(Math.PI / 8);

export function buildGargoyles({ color, wings, stone, bell: slate, angles, gap }: Gargoyles, site: Site): Parts {
  const metal = addRelief(new MeshStandardMaterial({ color: wings, roughness: 0.6, metalness: 0.4, side: 2 }), { contrast: 0.7, depth: 0.6 });
  const [carved, smooth, body] = [stone, slate, color].map((own) => addRelief(new MeshStandardMaterial({ color: own, roughness: 0.85 }), { contrast: 0.8, depth: 0.8 }));
  const shapes = [[dragon().translate(0, SEAT, 0).scale(SIZE, SIZE, SIZE), body], [join(wing(), mirror(wing())).translate(0, SEAT, 0).scale(SIZE, SIZE, SIZE), metal], [bell().scale(SIZE, SIZE, SIZE), smooth], [bracket(), carved]] as const;
  return still(...angles.flatMap((degrees) => {
    const angle = (degrees * Math.PI) / 180;
    return shapes.map(([shape, material]) => {
      const mesh = new Mesh(shape, material);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.position.copy(site.at(angle, gap, site.floor));
      mesh.quaternion.copy(facingCenter(angle));
      return mesh;
    });
  }));
}
