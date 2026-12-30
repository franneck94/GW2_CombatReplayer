/* Pieces of walls that fell down and lean against something, such as the pillar of a platform */
import { Quaternion, Vector3 } from "three";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { brickMaterial, ruinedWall } from "./bricks.ts";
import { placed, repeat, still, UP } from "./tools.ts";

export interface Fallen {
  kind: "fallen";
  /** Hue, saturation and lightness of the stones */
  tint: [number, number, number];
  pieces: {
    /** In inches of the game */
    at: [x: number, y: number];
    /** Of its highest place above the floor, in inches */
    top: number;
    /** In meters */
    size: [width: number, height: number, thickness: number];
    /** How far it leans over to the middle of the arena, and how much it is turned away from there, in degrees */
    lean: number;
    turn?: number;
  }[];
}

export function buildFallen({ tint, pieces }: Fallen, site: Site): Parts {
  const random = createRandom(61);
  const stones = brickMaterial({ tint, spread: 0.6, joint: "#12191a", length: [0.9, 2.2], row: 0.6, size: 11, dirt: { colors: ["#1c2420", "#3d4c30"], amount: 0.24 } });
  return still(...pieces.map(({ at: [x, y], top, size: [width, height, thickness], lean, turn = 0 }, index) => {
    /* two layers of different size, so that its side looks like steps */
    const shapes = [0, 1].map((layer) => ruinedWall({ width: width * (1 - layer * 0.12), height: height * (1 - layer * 0.1), thickness: thickness / 2, decay: 0.42 }, 300 + index * 2 + layer).translate((random() - 0.5) * layer * 2, 0, (layer - 0.5) * thickness * 0.5).rotateX((-lean * Math.PI) / 180));
    const highest = Math.max(...shapes.map((shape) => {
      shape.computeBoundingBox();
      return shape.boundingBox!.max.y;
    }));
    const place = new Vector3(x * METERS, site.floor + top * METERS - highest, -y * METERS);
    const inwards = Math.atan2(place.x - site.center.x, place.z - site.center.z) + (turn * Math.PI) / 180;
    return shapes.map((shape) => repeat(shape, stones, [placed(place, new Quaternion().setFromAxisAngle(UP, inwards))], true));
  }).flat());
}
