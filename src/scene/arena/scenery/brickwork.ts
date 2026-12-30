/* Walls of stones along measured lines: broken ones of a ruin, or whole ones with battlements */
import { Color, Mesh, MeshStandardMaterial, Vector2, type BufferGeometry } from "three";
import { box, join } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, still } from "./tools.ts";

export interface Brickwork {
  kind: "brickwork";
  color: number;
  /** Of its ledges and its uppermost stones */
  trim?: number;
  /** Grows on what faces up */
  moss?: number;
  /** Of one stone, in meters */
  stone?: [length: number, height: number];
  walls: {
    /** In inches of the game */
    line: [x: number, y: number][];
    /** Above the floor in inches. Without a bottom it starts at the ground. */
    top: number;
    bottom?: number;
    /** In meters */
    thick?: number;
    /** How much of its height is missing at some places, from 0 to 1 */
    broken?: number;
    /** So many meters below each other */
    ledges?: number;
    battlements?: boolean;
    /** Openings with a round top, in meters: their size, the distance between them and where they start above the bottom */
    openings?: { width: number; height: number; step: number; up: number };
    /** Pillars in front of it, so many meters from each other */
    pillars?: number;
  }[];
}

export function buildBrickwork({ color, trim = color, moss, stone: [length, height] = [2.6, 1.3], walls }: Brickwork, site: Site): Parts {
  const random = createRandom(401 + walls.length);
  const crest = createCloudNoise(47, 7, 3);
  const [stones, edges]: BufferGeometry[][] = [[], []];
  walls.forEach(({ line, top, bottom, thick = 1.6, broken = 0, ledges, battlements, openings, pillars }, wall) => {
    const high = top * METERS;
    let walked = wall * 13;
    line.slice(1).forEach((end, index) => {
      const [from, to] = [line[index], end].map(([x, y]) => new Vector2(x * METERS - site.center.x, -y * METERS - site.center.z));
      const along = to.clone().sub(from);
      const [long, turn] = [along.length(), Math.atan2(-along.y, along.x)];
      const middle = from.clone().add(to).multiplyScalar(0.5);
      const foot = bottom === undefined ? site.groundAt(middle.x + site.center.x, middle.y + site.center.z) - site.floor - 0.6 : bottom * METERS;
      const put = (pile: BufferGeometry[], part: BufferGeometry, at: number, up: number, ahead = 0) => pile.push(part.translate(at, up, ahead).rotateY(turn).translate(middle.x, 0, middle.y));
      const topAt = (at: number) => high - (high - foot) * broken * Math.max(0, crest((walked + at) / 61, 0.3 + wall * 0.07) - 0.28) * 1.9;
      const isOpen = (at: number, up: number) => {
        if (!openings) return false;
        const count = Math.max(1, Math.floor(long / openings.step));
        const place = ((at / long + 0.5) * count) % 1;
        const [aside, above] = [Math.abs(place - 0.5) * (long / count), up - foot - openings.up];
        const half = openings.width / 2;
        return aside < half && above > 0 && (above < openings.height - half || Math.hypot(aside, above - openings.height + half) < half);
      };
      const rows = Math.max(1, Math.round((high - foot) / height));
      const row = (high - foot) / rows;
      for (let course = 0; course < rows; course++) {
        const up = foot + (course + 0.5) * row;
        const count = Math.max(1, Math.round(long / length));
        /* a core behind the joints, or the light behind the wall would shine through them */
        let core: [start: number, stop: number] | undefined;
        const closeCore = () => {
          if (core && core[1] - core[0] > 0.6) stones.push(box(core[1] - core[0] - 0.3, row, thick * 0.7).translate((core[0] + core[1]) / 2, up, 0).rotateY(turn).translate(middle.x, 0, middle.y));
          core = undefined;
        };
        for (let brick = course % 2 ? 0 : -1; brick < count; brick++) {
          const [start, stop] = [Math.max(-long / 2, ((brick + (course % 2 ? 0 : 0.5)) / count - 0.5) * long), Math.min(long / 2, ((brick + (course % 2 ? 1 : 1.5)) / count - 0.5) * long)];
          const at = (start + stop) / 2;
          if (stop - start < 0.1) continue;
          if (up > topAt(at) || isOpen(at, up)) {
            closeCore();
            continue;
          }
          core = [core?.[0] ?? start, stop];
          put(up > high - row ? edges : stones, box(stop - start - 0.05, row - 0.05, thick * (0.97 + random() * 0.05)).rotateY((random() - 0.5) * 0.02), at, up);
        }
        closeCore();
      }
      for (let ledge = high; ledges && ledge > foot + 1; ledge -= ledges) {
        const count = Math.max(1, Math.round(long / 5));
        for (let part = 0; part < count; part++) {
          const at = ((part + 0.5) / count - 0.5) * long;
          if (ledge <= topAt(at) + 0.3 && !isOpen(at, ledge)) put(edges, join(box(long / count, 0.4, thick + 0.8), box(long / count, 0.35, thick + 0.4).translate(0, -0.36, 0)), at, ledge);
        }
      }
      if (pillars) for (let pillar = 0; pillar <= Math.round(long / pillars); pillar++) {
        const at = (pillar / Math.round(long / pillars) - 0.5) * (long - 1.4);
        put(stones, box(1.5, topAt(at) - foot, thick + 1), at, (topAt(at) + foot) / 2);
      }
      if (battlements) {
        const count = Math.max(2, Math.round(long / 2.6));
        for (let part = 0; part < count; part++) put(edges, box((long / count) * 0.58, 1.5, thick * 0.8), ((part + 0.5) / count - 0.5) * long, high + 0.75);
      }
      if (openings && openings.width > 1.5) {
        const count = Math.max(1, Math.floor(long / openings.step));
        const half = openings.width / 2;
        for (let opening = 0; opening < count; opening++) {
          const [at, spring] = [((opening + 0.5) / count - 0.5) * long, foot + openings.up + openings.height - half];
          if (spring + half > topAt(at)) continue;
          for (let part = 0; part < 9; part++) {
            const angle = ((part + 0.5) / 9) * Math.PI;
            put(edges, box(0.7, (Math.PI * (half + 0.4)) / 9 - 0.04, thick + 0.4).translate(half + 0.3, 0, 0).rotateZ(angle), at, spring);
          }
          for (const side of [-1, 1]) put(edges, box(0.7, openings.height - half, thick + 0.4), at + side * (half + 0.3), spring - (openings.height - half) / 2);
        }
      }
      walked += long;
    });
  });
  const look = (tint: number) => clearView(addRelief(new MeshStandardMaterial({ color: new Color(tint), roughness: 0.95 }), { contrast: 1, depth: 1.1, cover: moss === undefined ? undefined : { color: moss, amount: 0.3, size: 5 } }), site.view);
  return still(...([[stones, color], [edges, trim]] as const).filter(([pile]) => pile.length > 0).map(([pile, tint]) => {
    const mesh = new Mesh(join(...pile), look(tint));
    mesh.position.set(site.center.x, site.floor, site.center.z);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }));
}
