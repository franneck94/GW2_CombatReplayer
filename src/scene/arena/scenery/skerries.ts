/* Small islands around a platform, where the players fight too. Each of them has its own height, and something stands on it. */
import { Group, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { crag, join, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import { polygonBlueprint, roundBlueprint, type Blueprint } from "../blueprint.ts";
import type { Parts } from "../fixtures/parts.ts";
import { Floor } from "../heights.ts";
import { JADE_ISLETS } from "../jade-sea.ts";
import { SKERRIES } from "../observatory-platforms.ts";
import { buildPlatform, type PlatformLook } from "../platform.ts";
import { createRandom } from "../random.ts";
import { stone } from "../theme.ts";
import { repeat, UP } from "./tools.ts";

const [PALE, RUST, MOSS] = [0x8d8c89, 0x6e3a26, 0x59631f];
const JADE = 0x1f7a4a;

/** In reports nobody knows the heights, so there all of them are as high as the platform in the middle. */
export interface Middle {
  level: number;
  hasHeights: boolean;
}

function buildIslands(islands: { blueprint: Blueprint; up: number; look: PlatformLook }[], { level, hasHeights }: Middle): Parts & { levels: number[] } {
  const object = new Group();
  const levels = islands.map(({ up }) => (hasHeights ? level - up : level));
  islands.forEach(({ blueprint, look }, index) => {
    const [minX, minY, maxX, maxY] = blueprint.rect;
    object.add(buildPlatform(blueprint, new Floor([[(minX + maxX) / 2, (minY + maxY) / 2, levels[index]]], blueprint, true), look));
  });
  return { object, update: () => {}, levels, ledges: islands.map(({ blueprint }, index) => ({ level: levels[index], contains: blueprint.isGround })) };
}

/** The pale rocks around the platform of Skorvald, for its copies. Red rock breaks out of them. */
export function buildSkerries(middle: Middle): Parts {
  const random = createRandom(53);
  const surface = (color: number, moss = 0) => addRelief(new MeshStandardMaterial({ color, roughness: 0.94 }), { contrast: 0.7, depth: 1.2, cover: moss ? { color: MOSS, amount: moss, size: 3 } : undefined });
  const [pale, rust] = [surface(PALE, 0.3), surface(RUST)];
  const { levels, ...parts } = buildIslands(SKERRIES.map(({ outline, up, isViolet }) => ({
    blueprint: polygonBlueprint(outline), up,
    look: { floor: stone(60, 3, 52, { paving: isViolet ? "violetSkerry" : "skerry", markings: 0 }), isFlat: true, wall: PALE, depth: 70, hanging: { color: PALE, depth: 0.95 } },
  })), middle);
  SKERRIES.forEach(({ rocks }, index) => {
    for (const [x, y, width, height] of rocks) {
      const stand = (shift: number, lower: number) => new Matrix4().compose(new Vector3((x + shift) * METERS, (-levels[index] - height * lower) * METERS, -(y - shift * 0.6) * METERS), new Quaternion().setFromAxisAngle(UP, random() * 6), new Vector3(1, 1, 1));
      const [wide, high] = [width * METERS, height * METERS * 2];
      parts.object.add(repeat(crag(wide, high, wide * 0.85, Math.floor(random() * 1e6), 12, 5), pale, [stand(0, 0.1)], true));
      const pieces = Array.from({ length: 5 }, () => crag(1.6 + random() * 1.6, 1.4 + random() * 1.6, 1.6 + random(), Math.floor(random() * 1e6), 9, 3).translate((random() - 0.5) * 5, random() * 1.4, (random() - 0.5) * 5));
      parts.object.add(repeat(join(...pieces), rust, [stand(-width * 0.35, 0)], true));
    }
  });
  return parts;
}

/** The small islands of jade around the one of Kanaxai, each with a pale mushroom at its edge */
export function buildJadeIslets(middle: Middle): Parts {
  const { levels, ...parts } = buildIslands(JADE_ISLETS.map(({ x, y, radius, up }) => ({
    blueprint: roundBlueprint(x, y, radius), up,
    look: { floor: stone(135, 45, 26, { paving: "jade", markings: 0 }), isFlat: true, wall: JADE, depth: 90, hanging: { color: JADE, depth: 1.1 } },
  })), middle);
  const places = JADE_ISLETS.map(({ x, y, radius, mushroom }, index) => {
    const angle = (mushroom * Math.PI) / 180;
    return new Matrix4().makeTranslation((x + Math.cos(angle) * radius * 0.9) * METERS, -levels[index] * METERS, (-y + Math.sin(angle) * radius * 0.9) * METERS);
  });
  parts.object.add(
    repeat(turned([[0.34, -0.2], [0.22, 0.3], [0.2, 0.9], [0.5, 1.1]], 12), new MeshStandardMaterial({ color: 0xb9aab4, roughness: 0.7 }), places, true),
    repeat(turned([[0.2, 1], [1.05, 0.86], [1.3, 1], [1.15, 1.35], [0.7, 1.66], [0, 1.78]], 20), new MeshStandardMaterial({ color: 0x9a7fb4, emissive: 0xc27af0, emissiveIntensity: 0.55, roughness: 0.45 }), places, true),
  );
  return parts;
}
