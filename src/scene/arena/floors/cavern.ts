/*
 * The hall in the Bjora Marches where the Boneskinner, the kodans and Fraenir are fought. All three have the same
 * cobbles and the same low ring of stone, 17.6 to 29 m from its middle. What lies on top of it differs.
 */
import { METERS } from "../../space.ts";
import { polygonBlueprint } from "../blueprint.ts";
import { HALL, HALL_OUTLINE } from "../raven-hall.ts";
import { arc, Carver, circle, lines, polar, type Ground, type Point } from "./carver.ts";

/** The pieces of the ring: from and to in meters, and in degrees clockwise from the east. The outer one is broken in the north. */
const PIECES: [inner: number, outer: number, from: number, to: number][] = [[17.6, 23.6, 0, 360], [23.6, 27.6, -78, 124], [23.4, 29.2, 124, 253]];
/** A narrow step inside of it, which is broken as well */
const STEPS: [radius: number, from: number, to: number][] = [[17.9, 64, 196], [18.4, 262, 345]];
/** Bands with carved lines */
const CARVED: [radius: number, from: number, to: number][] = [[21.6, -84, 62], [21.4, 70, 150], [20.8, 172, 246], [25.6, -70, 20], [25.4, 38, 112], [26.4, 132, 205], [26.2, 214, 246]];
/** The frozen pool of Fraenir reaches under the ring. */
const POOL = 17.9;
/** The ring is not quite in the middle of the floor. In meters */
const [LEFT, BOTTOM, RIGHT, TOP] = polygonBlueprint(HALL_OUTLINE).rect;
const MIDDLE: Point = [(HALL.x - (LEFT + RIGHT) / 2) * METERS, ((TOP + BOTTOM) / 2 - HALL.y) * METERS];
const JOINT = "#2b2722";

interface Cover {
  /** How much of the floor it covers, from 0 to 1 */
  snow: number;
  moss: number;
  /** The inside of the ring is a pool that has frozen. */
  isFrozen?: boolean;
}

const rad = (degrees: number) => (degrees * Math.PI) / 180;

function paintRing(carver: Carver): void {
  const { random } = carver;
  for (const [inner, outer, start, end] of PIECES.toReversed()) {
    const [from, to, middle] = [rad(start), rad(end), (inner + outer) / 2];
    carver.strip(arc(middle, from, to), outer - inner - 0.12, carver.tint(38, 6, 33, 0.1), 0.2, 215);
    /* the single blocks */
    for (let angle = from + rad(9 + random() * 8); angle < to - rad(6); angle += rad(14 + random() * 12)) {
      carver.groove(lines([polar(inner + 0.15, angle), polar(outer - 0.15, angle)]), 0.12, JOINT, 0.6);
    }
    carver.groove(arc(inner + 0.7, from, to), 0.1, JOINT, 0.6);
    carver.groove(arc(outer - 0.6, from, to), 0.1, JOINT, 0.6);
  }
  for (const [radius, from, to] of STEPS) carver.strip(arc(radius, rad(from), rad(to)), 0.9, carver.tint(38, 6, 29, 0.1), 0.14, 195);
  for (const [radius, from, to] of CARVED) {
    for (const side of [-0.85, 0.85]) carver.groove(arc(radius + side, rad(from), rad(to)), 0.09, JOINT, 0.7);
    for (let angle = rad(from); angle < rad(to); angle += 0.055) carver.groove(lines([polar(radius - 0.7, angle), polar(radius + 0.7, angle + 0.05)]), 0.08, JOINT, 0.45);
  }
}

function paintCavern(ground: Ground, { snow, moss, isFrozen }: Cover): void {
  const carver = new Carver(ground);
  const { radius, random } = carver;
  carver.cover("#4d443a", 110);
  carver.rows({ width: radius * 2, depth: radius * 2, stone: [0.7, 1.7], row: 0.85, gap: 0.09, tint: () => carver.tint(33, 10, 36) });
  carver.patches({ colors: ["#4a3f33", "#7d6a50"], amount: 0.34, size: 7, soft: 0.8, strength: 0.7, grain: 0.5 });
  carver.cracks({ count: 180, length: [0.8, 4], width: 0.07 });
  if (moss > 0) carver.patches({ colors: ["#4d4014", "#8a7330"], amount: moss, size: 8, soft: 0.45, strength: 0.8, grain: 0.3 });
  if (isFrozen) {
    const pool = circle(POOL, ...MIDDLE);
    carver.fill(pool, "#8fa9ba", 150);
    carver.within(pool, () => {
      carver.patches({ colors: ["#5f8294", "#a3c0ce"], amount: 0.6, size: 6, soft: 0.9, strength: 0.9, grain: 2 });
      for (let index = 0; index < 26; index++) {
        const points: Point[] = [polar(Math.sqrt(random()) * POOL, random() * Math.PI * 2)];
        let heading = random() * Math.PI * 2;
        for (let step = 0; step < 6; step++) {
          heading += (random() - 0.5) * 1.1;
          const [x, y] = points[points.length - 1];
          points.push([x + Math.cos(heading) * 1.4, y + Math.sin(heading) * 1.4]);
        }
        carver.faint(0.55, () => carver.line(lines(points), 0.07, "#e8f4fb"));
      }
    });
  }
  carver.at(...MIDDLE, 0, () => paintRing(carver));
  /* snow drifts in from the walls, so there is more of it further out */
  if (snow > 0) {
    const drift = (x: number, y: number) => {
      const out = Math.hypot(x, y);
      return isFrozen && Math.hypot(x - MIDDLE[0], y - MIDDLE[1]) < POOL ? 0 : snow * (0.55 + (out / radius) * 0.75);
    };
    carver.patches({ colors: ["#84929e", "#b7c4ce"], amount: drift, size: 6, soft: 0.35, strength: 0.92, height: 185, grain: 0.6 });
  }
  if (moss > 0) carver.patches({ colors: ["#584818", "#947c34"], amount: moss * 0.45, size: 3, soft: 0.3, strength: 0.7, grain: 0.25 });
  carver.finish();
}

export const paintBoneCave = (ground: Ground) => paintCavern(ground, { snow: 0, moss: 0.4 });
export const paintSnowCave = (ground: Ground) => paintCavern(ground, { snow: 0.42, moss: 0 });
export const paintIceCave = (ground: Ground) => paintCavern(ground, { snow: 0.58, moss: 0, isFrozen: true });
