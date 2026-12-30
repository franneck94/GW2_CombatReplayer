/*
 * Old Lion's Court, a round plaza of dark brown bricks with three curbs of stone, a ring of wooden decks between the
 * outer two, and drifts of sand. All radii are parts of that of the arena, as measured in the map.
 */
import { sandAt } from "../lions-court.ts";
import { arc, Carver, circle, lines, polar, type Ground } from "./carver.ts";

/** Middle and width of the curbs */
const CURBS: [radius: number, width: number][] = [[0.268, 0.022], [0.505, 0.07], [0.89, 0.14]];
const DECK = { inner: 0.585, outer: 0.79, planks: 210 };
/** The planks are gone in some places. */
const GAPS: [from: number, to: number][] = [[12, 19], [52, 60], [88, 104], [131, 137], [168, 183]];
const JOINT = "#1f1712";

function paintBricks(carver: Carver, from: number, to: number, row: number, tint: () => string): void {
  const { random } = carver;
  for (let inner = from; inner < to - 0.2; inner += row) {
    const middle = inner + row / 2;
    const count = Math.max(6, Math.round((Math.PI * 2 * middle) / (row * 1.7)));
    const start = random() * Math.PI;
    for (let index = 0; index < count; index++) {
      const [left, right] = [start + (index / count) * Math.PI * 2, start + ((index + 1) / count) * Math.PI * 2];
      carver.line(arc(middle, left + 0.05 / middle, right - 0.05 / middle), row - 0.1, tint(), 160 + random() * 50);
    }
  }
}

export function paintCourt(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius, random } = carver;
  carver.cover("#2b211a", 105);
  paintBricks(carver, 0.4, radius, 1.05, () => carver.tint(22 + random() * 10, 20, 27, 0.4));
  const [inner, outer] = [DECK.inner * radius, DECK.outer * radius];
  for (let index = 0; index < DECK.planks; index++) {
    if (GAPS.some(([from, to]) => index >= from && index < to)) continue;
    const angle = (index / DECK.planks) * Math.PI * 2;
    const [start, end] = [inner + random() * 0.9, outer - random() ** 2 * 3];
    const width = ((inner * Math.PI * 2) / DECK.planks) * 0.8;
    carver.line(lines([polar(start, angle), polar(end, angle)]), width * 1.35, "#17110d", 90);
    carver.strip(lines([polar(start, angle), polar(end, angle + (random() - 0.5) * 0.008)]), width, carver.tint(28, 14, 27, 0.4), 0.06, 205);
  }
  for (const [at, width] of CURBS) {
    carver.strip(circle(at * radius), width * radius, "#5d5447", 0.22, 222);
    for (const side of width > 0.05 ? [-0.3, 0.3] : [0]) carver.groove(circle((at + width * side) * radius), 0.09, JOINT, 0.7);
    const joints = Math.round(at * 130);
    for (let index = 0; index < joints; index++) {
      const angle = (index / joints) * Math.PI * 2;
      carver.groove(lines([polar((at - width / 2) * radius, angle), polar((at + width / 2) * radius, angle)]), 0.06, JOINT, 0.55);
    }
  }
  carver.cracks({ count: 260, length: [0.7, 4], width: 0.07, color: JOINT });
  carver.patches({ colors: ["#1f1813", "#4a3a2c"], amount: 0.3, size: 9, soft: 0.8, strength: 0.5, grain: 0.6 });
  carver.patches({ colors: ["#39401f", "#5c6330"], amount: (x, y) => Math.max(0, Math.hypot(x, y) / radius - 0.72) * 1.1, size: 5, soft: 0.4, strength: 0.75, grain: 0.25, height: 175 });
  carver.patches({ colors: ["#6e5a40", "#9a8160"], amount: sandAt, size: 4.5, soft: 0.35, strength: 0.88, grain: 0.9, height: 185 });
  carver.finish();
}
