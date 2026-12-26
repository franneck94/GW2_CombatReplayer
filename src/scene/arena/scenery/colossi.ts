/* Large statues of mursaat that watch the arena */
import { MeshStandardMaterial } from "three";
import { overseerWith } from "../../actors/bosses/overseer.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";
import { clearView, facingCenter, still } from "./tools.ts";

export interface Colossi {
  kind: "colossi";
  color: number;
  /** In degrees, from the east to the south */
  angles: number[];
  gap: number;
  height: number;
}

const OWN_HEIGHT = 2.7;

export function buildColossi({ color, angles, gap, height }: Colossi, site: Site): Parts {
  const stone = clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast: 0.8 }), site.center);
  return still(...angles.map((degrees) => {
    const angle = (degrees * Math.PI) / 180;
    const { root } = overseerWith({ foot: stone, body: stone, armor: stone, cloth: stone, dark: stone }, height / OWN_HEIGHT);
    root.position.copy(site.at(angle, gap, 0));
    root.position.y = site.groundAt(root.position.x, root.position.z) - 0.1;
    root.quaternion.copy(facingCenter(angle));
    return root;
  }));
}
