/* Curved streaks of light that slowly drift around an arena in the void */
import { AdditiveBlending, Color, Group, MeshBasicMaterial, Quaternion, Vector3 } from "three";
import { tube } from "../../figure/geometry.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { placed, repeat, UP } from "./tools.ts";

export interface Wisps {
  kind: "wisps";
  colors: number[];
  /** Of each color */
  count: number;
  gap: [from: number, to: number];
  /** Above the floor */
  height: [from: number, to: number];
}

/** In radians per second */
const DRIFT = 0.012;

export function buildWisps({ colors, count, gap, height }: Wisps, site: Site): Parts {
  const random = createRandom(97);
  const groups = colors.map((color, index) => {
    const length = 3.5 + index * 0.8;
    const shape = tube([[-length, 0, 0], [-length * 0.5, 0.9, 0.5], [0, -0.3, 0], [length * 0.4, 0.6, -0.7], [length, 1.6, 0.2]], [0.01, 0.05, 0.08, 0.05, 0.01], 5);
    const places = Array.from({ length: count }, () => {
      const [angle, distance, up] = [random() * Math.PI * 2, gap[0] + random() * (gap[1] - gap[0]), height[0] + random() * (height[1] - height[0])];
      const place = site.at(angle, distance, up).sub(new Vector3(site.center.x, 0, site.center.z));
      return placed(place, new Quaternion().setFromAxisAngle(UP, random() * 6).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), random() * 6)), 0.6 + random() * 1.8);
    });
    const group = new Group().add(repeat(shape, new MeshBasicMaterial({ color: new Color(color), transparent: true, opacity: 0.45, blending: AdditiveBlending, depthWrite: false }), places));
    group.position.set(site.center.x, site.floor, site.center.z);
    return group;
  });
  return {
    object: new Group().add(...groups),
    update: (time) => groups.forEach((group, index) => (group.rotation.y = (time / 1000) * DRIFT * (1 + index * 0.4))),
  };
}
