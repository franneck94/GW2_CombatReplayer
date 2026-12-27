/*
 * Old Lion's Court, a round plaza of sand colored bricks with two raised curbs of stone and a ring of wooden
 * decks near the edge. All radii are parts of that of the arena, as measured in the map.
 */
import { arc, Carver, circle, lines, polar, type Ground } from "./carver.ts";

/** Middle and width of the two curbs */
const CURBS: [radius: number, width: number][] = [[0.42, 0.04], [0.745, 0.085]];
const DECK = { inner: 0.8, outer: 0.965, planks: 150 };
const JOINT = "#3c2f20";

function paintBricks(carver: Carver, from: number, to: number, row: number, tint: () => string): void {
  const { random } = carver;
  for (let inner = from; inner < to - 0.2; inner += row) {
    const middle = inner + row / 2;
    const count = Math.max(6, Math.round((Math.PI * 2 * middle) / (row * 1.5)));
    const start = random() * Math.PI;
    for (let index = 0; index < count; index++) {
      const [left, right] = [start + (index / count) * Math.PI * 2, start + ((index + 1) / count) * Math.PI * 2];
      carver.line(arc(middle, left + 0.05 / middle, right - 0.05 / middle), row - 0.1, tint(), 165 + random() * 45);
    }
  }
}

export function paintCourt(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius, random } = carver;
  carver.cover("#57442e", 110);
  paintBricks(carver, 0.4, CURBS[1][0] * radius, 1, () => carver.tint(34, 34, 44, 0.34));
  paintBricks(carver, CURBS[1][0] * radius, radius, 0.8, () => carver.tint(24, 32, 38, 0.3));
  carver.fill(circle(0.9), carver.tint(36, 26, 50, 0), 200);
  /* the decks of wood, in pieces with gaps between them */
  const [inner, outer] = [DECK.inner * radius, DECK.outer * radius];
  /* dark below them, so that the gaps between the planks can be seen */
  for (let piece = 0; piece * 33 < DECK.planks; piece++) {
    const [from, to] = [piece * 33, piece * 33 + 22].map((index) => (index / DECK.planks) * Math.PI * 2);
    carver.line(arc((inner + outer) / 2, from - 0.02, to - 0.02), outer - inner, "#1f170f", 100);
  }
  for (let index = 0; index < DECK.planks; index++) {
    if (index % 33 >= 22) continue;
    const angle = (index / DECK.planks) * Math.PI * 2;
    const [start, end] = [inner + random() * 0.7, outer - random() * 1.2];
    carver.strip(lines([polar(start, angle), polar(end, angle)]), ((inner * Math.PI * 2) / DECK.planks) * 0.72, carver.tint(30, 14, 30, 0.4), 0.06, 205);
  }
  for (const [at, width] of CURBS) {
    carver.strip(circle(at * radius), width * radius, carver.tint(37, 27, 57, 0), 0.22, 228);
    for (const side of [-0.28, 0.28]) carver.groove(circle((at + width * side) * radius), 0.09, JOINT, 0.7);
  }
  carver.strip(circle(radius * 0.985), radius * 0.03, "#8d7656", 0.16, 220);
  carver.cracks({ count: 200, length: [0.7, 3.5], width: 0.07, color: JOINT });
  carver.patches({ colors: ["#3a2d1c", "#6b5434"], amount: 0.24, size: 8, soft: 0.8, strength: 0.5, grain: 0.6 });
  carver.patches({ colors: ["#a58c62", "#c6ae80"], amount: 0.16, size: 4, soft: 0.6, strength: 0.45, grain: 0.3 });
  carver.finish();
}
