/* A camp of bandits: walls of planks with iron bands and sharp stakes, walkways behind them, towers of timber, and bridges that hang between them */
import { Mesh, MeshStandardMaterial, Vector3, type BufferGeometry } from "three";
import { box, cone, join, rod } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, still } from "./tools.ts";

type Place = [x: number, y: number, height: number];

/** All sizes are in inches of the game, and the heights are those above the floor. */
export interface Stockade {
  kind: "stockade";
  planks: number;
  timber: number;
  iron: number;
  rope: number;
  /** From the ground to the top of the planks. The stakes behind them are higher. With a deck there is a walkway, to the right of the line or to its left with a width below 0. */
  walls: { line: [x: number, y: number][]; top: number; stakes: number; deck?: number }[];
  /** The width is that of their foot. */
  towers: { place: [x: number, y: number]; top: number; width: number }[];
  /** On posts, with a railing */
  decks: { from: Place; to: Place; width: number; isOpen?: boolean }[];
  bridges: { from: Place; to: Place; width: number }[];
}

/** Collects what is made of the same material */
interface Piles { planks: BufferGeometry[]; timber: BufferGeometry[]; iron: BufferGeometry[]; rope: BufferGeometry[] }

export function buildStockade({ planks, timber, iron, rope, walls, towers, decks, bridges }: Stockade, site: Site): Parts {
  const random = createRandom(119);
  const piles: Piles = { planks: [], timber: [], iron: [], rope: [] };
  const either = (reach: number) => (random() - 0.5) * reach;
  /** Around the middle of the arena, so that the numbers stay small */
  const near = ([x, y, height]: Place) => new Vector3(x * METERS - site.center.x, height * METERS, -y * METERS - site.center.z);
  const groundBelow = ({ x, z }: Vector3) => {
    const place = { x: x + site.center.x, z: z + site.center.z };
    return (site.isGround(place) ? site.floorAt(place.x, place.z) : site.groundAt(place.x, place.z)) - site.floor;
  };
  /** A beam from one place to another */
  const beam = (from: Vector3, to: Vector3, thick: number, deep = thick) => {
    const along = to.clone().sub(from);
    const flat = Math.hypot(along.x, along.z);
    return box(along.length() + thick * 0.4, thick, deep).rotateZ(Math.atan2(along.y, flat)).rotateY(Math.atan2(-along.z, along.x)).translate(...from.clone().add(to).multiplyScalar(0.5).toArray());
  };
  const pole = (place: Vector3, bottom: number, top: number, radius: number) => rod(radius, radius * 0.85, top - bottom, 6).translate(place.x, (top + bottom) / 2, place.z);

  /** Planks across, from one place to another */
  const floorOf = (from: Vector3, to: Vector3, width: number, pile: BufferGeometry[], sag = 0, gap = 0.05, broken = 0) => {
    const along = to.clone().sub(from);
    const [length, turn] = [along.length(), Math.atan2(-along.z, along.x)];
    const count = Math.max(1, Math.round(length / 0.42));
    for (let index = 0; index < count; index++) {
      if (random() < broken) continue;
      const part = (index + 0.5) / count;
      const place = from.clone().lerp(to, part);
      pile.push(box(length / count - gap, 0.1, width * (0.95 + random() * 0.09)).rotateX(either(0.03)).rotateY(turn + either(0.04)).translate(place.x, place.y - Math.sin(part * Math.PI) * sag + random() * 0.03, place.z));
    }
  };

  for (const { line, top, stakes, deck } of walls) {
    line.slice(1).forEach((end, index) => {
      const [from, to] = [near([...line[index], top]), near([...end, top])];
      const along = to.clone().sub(from).setY(0);
      const [length, turn] = [along.length(), Math.atan2(-along.z, along.x)];
      along.normalize();
      const right = new Vector3(-along.z, 0, along.x);
      const count = Math.round(length / 0.62);
      for (let plank = 0; plank < count; plank++) {
        const place = from.clone().lerp(to, (plank + 0.5) / count);
        const [foot, end] = [groundBelow(place) - 0.4, place.y + either(0.16)];
        piles.planks.push(box(length / count - 0.03, end - foot, 0.12).rotateZ(either(0.012)).rotateY(turn + either(0.03)).translate(place.x, (foot + end) / 2, place.z));
        /* sharp stakes, that do not all stand straight */
        const behind = place.clone().addScaledVector(right, (deck ? Math.sign(deck) : 1) * -0.2);
        const high = (stakes - top) * METERS * (0.8 + random() * 0.45);
        piles.timber.push(join(box(length / count - 0.08, high, 0.09).translate(0, high / 2 - 0.5, 0), cone(length / count * 0.62, 0.75, 4).rotateY(Math.PI / 4).scale(1, 1, 0.18).translate(0, high - 0.13, 0)).rotateZ(either(0.09)).rotateY(turn).translate(behind.x, place.y, behind.z));
      }
      for (const part of [0.24, 0.8]) {
        const bays = Math.max(1, Math.round(length / 5));
        for (let bay = 0; bay < bays; bay++) {
          const [start, stop] = [bay / bays, (bay + 1) / bays].map((at) => { const place = from.clone().lerp(to, at); const foot = groundBelow(place); return place.setY(foot + (place.y - foot) * part); });
          for (const side of [0.11, -0.11]) piles.iron.push(beam(start.clone().addScaledVector(right, side), stop.clone().addScaledVector(right, side), 0.24, 0.07));
        }
      }
      if (deck === undefined) return;
      const side = right.clone().multiplyScalar((deck * METERS) / 2);
      floorOf(from.clone().add(side), to.clone().add(side), Math.abs(deck * METERS), piles.planks);
      for (let post = 0; post <= Math.round(length / 3.6); post++) {
        const place = from.clone().lerp(to, post / Math.round(length / 3.6)).addScaledVector(side, 1.9);
        piles.timber.push(pole(place, groundBelow(place) - 0.4, place.y, 0.15));
      }
    });
  }

  for (const { place, top, width } of towers) {
    const [middle, half] = [near([...place, top]), (width * METERS) / 2];
    const foot = groundBelow(middle) - 0.4;
    const corner = (side: number, part: number) => {
      const angle = (side * Math.PI) / 2 + Math.PI / 4;
      const reach = half * Math.SQRT2 * (1 - 0.34 * part);
      return new Vector3(middle.x + Math.cos(angle) * reach, foot + (middle.y - foot) * part, middle.z + Math.sin(angle) * reach);
    };
    const levels = Math.max(2, Math.round((middle.y - foot) / 2.9));
    for (let side = 0; side < 4; side++) {
      piles.timber.push(beam(corner(side, 0), corner(side, 1), 0.38));
      for (let level = 0; level < levels; level++) {
        const [low, high] = [level / levels, (level + 1) / levels];
        piles.timber.push(beam(corner(side, high), corner(side + 1, high), 0.24), beam(corner(side, low), corner(side + 1, high), 0.17), beam(corner(side + 1, low), corner(side, high), 0.17));
      }
      /* boards at its foot */
      for (let board = 0; board < 5; board++) {
        const at = corner(side, 0.1).lerp(corner(side + 1, 0.1), (board + 0.5) / 5);
        piles.timber.push(box(half * 0.34, 2.4 + random() * 0.7, 0.08).rotateZ(either(0.06)).rotateY(-(side * Math.PI) / 2 + Math.PI).translate(at.x, foot + 1.5, at.z));
      }
    }
    floorOf(new Vector3(middle.x - half * 0.8, middle.y, middle.z), new Vector3(middle.x + half * 0.8, middle.y, middle.z), half * 1.6, piles.timber);
  }

  for (const { from, to, width, isOpen } of decks) {
    const [start, end, half] = [near(from), near(to), (width * METERS) / 2];
    const along = end.clone().sub(start);
    const length = along.length();
    const right = new Vector3(-along.z, 0, along.x).normalize();
    floorOf(start, end, half * 2, piles.timber, 0, 0.05, 0.02);
    const posts = Math.max(1, Math.round(length / 3.4));
    for (const side of [-1, 1]) {
      const at = (post: number, up = 0) => start.clone().lerp(end, post / posts).addScaledVector(right, side * half).add(new Vector3(0, up, 0));
      piles.timber.push(beam(at(0, -0.2), at(posts, -0.2), 0.26));
      for (let post = 0; post <= posts; post++) {
        const place = at(post);
        piles.timber.push(pole(place, groundBelow(place) - 0.4, place.y + (isOpen ? 0 : 1.15), 0.15));
        if (post === posts) continue;
        if (!isOpen) piles.timber.push(beam(at(post, 1.1), at(post + 1, 1.1), 0.13), beam(at(post, 0.15), at(post + 1, 1.05), 0.09));
        const drop = place.y - groundBelow(place);
        if (drop > 2) piles.timber.push(beam(at(post, -drop * 0.8), at(post + 1, -0.3), 0.14));
      }
    }
  }

  for (const { from, to, width } of bridges) {
    const [start, end] = [near(from), near(to)];
    const half = (width * METERS) / 2;
    const along = end.clone().sub(start);
    const sag = along.length() * 0.05;
    const right = new Vector3(-along.z, 0, along.x).normalize();
    floorOf(start, end, half * 2, piles.rope, sag, 0.16, 0.06);
    const at = (part: number, side: number, up: number) => start.clone().lerp(end, part).addScaledVector(right, side * half).add(new Vector3(0, up - Math.sin(part * Math.PI) * sag, 0));
    for (let step = 0; step < 12; step++) for (const side of [-1, 1]) piles.rope.push(beam(at(step / 12, side, 0), at((step + 1) / 12, side, 0), 0.13), beam(at(step / 12, side, 1.1), at((step + 1) / 12, side, 1.1), 0.09), beam(at(step / 12, side, 0), at(step / 12, side, 1.1), 0.06));
  }

  const wood = (color: number, contrast: number) => addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast, depth: 1.2, grain: [1, 0.14, 1] });
  const looks: [BufferGeometry[], MeshStandardMaterial][] = [
    [piles.planks, wood(planks, 0.9)], [piles.timber, wood(timber, 1.1)], [piles.rope, wood(rope, 0.8)],
    [piles.iron, addRelief(new MeshStandardMaterial({ color: iron, roughness: 0.7, metalness: 0.35 }), { contrast: 0.8 })],
  ];
  return still(...looks.filter(([parts]) => parts.length > 0).map(([parts, material]) => {
    const mesh = new Mesh(join(...parts), clearView(material, site.view));
    mesh.position.copy(site.center);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }));
}
