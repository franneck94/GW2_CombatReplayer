/* The terrace on Sunqua Peak: eight ways of old stone that meet in the middle, and fields of blue tiles between them */
import { METERS } from "../../space.ts";
import { GREEN_RING, NORTH_TERRACE, PATH, PLATES, TERRACE } from "../sunqua-terrace.ts";
import { arc, Carver, circle, curve, lines, polar, type Ground, type Point } from "./carver.ts";

const JOINT = "#1d1a12";
const RADIUS = TERRACE.radius * METERS;
const HALF = PATH * METERS;
/** Where the fields begin, where the pale part of them ends, and the striped ring in them */
const [START, PALE, STRIPES] = [14.8, 19.2, 25.2];

/** Half of the angle of a field at a distance from the middle. The ways next to it have the same width everywhere. */
const reachAt = (away: number, inset = 0) => Math.PI / 8 - Math.asin(Math.min(1, (HALF + inset) / away));

function field(inset: number): Point[] {
  const outer = Array.from({ length: 9 }, (_, step) => polar(RADIUS - inset, reachAt(RADIUS, inset) * (1 - step / 4)));
  const from = START + inset * 2.4;
  return [polar(from, -reachAt(from, inset)), polar(from, reachAt(from, inset)), ...outer];
}

/** One field, with x leading outwards in its middle */
function layTiles(carver: Carver): void {
  const { random } = carver;
  carver.raise(lines(field(0), true), "#8d7b5f", 0.05, 185);
  carver.fill(lines(field(0.42), true), "#1c2f35", 110);
  carver.within(lines(field(0.42), true), () => {
    for (let away = START; away < RADIUS; away += 0.3) {
      const reach = reachAt(away) + 0.05;
      for (let angle = -reach - random() * 0.05; angle < reach; ) {
        const length = (0.5 + random() * 1.6) / away;
        const kind = random();
        const color = away < PALE ? carver.tint(32, 30, 45, 0.5) : kind < 0.66 ? carver.tint(183, 38, 37, 0.6) : kind < 0.84 ? carver.tint(22, 42, 36, 0.6) : kind < 0.93 ? carver.tint(222, 30, 32, 0.6) : carver.tint(180, 16, 52, 0.4);
        const [from, to] = [angle, angle + length - 0.05 / away];
        carver.line(arc(away + 0.15, from, to), 0.25, color, 150 + random() * 70);
        angle += length;
      }
    }
    /* small white stones, once in the middle and once along the edge */
    for (const [away, high] of [[STRIPES, 1.1], [RADIUS - 0.9, 1]]) {
      const reach = reachAt(away) + 0.02;
      carver.line(arc(away, -reach, reach), high, "#1f3440", 110);
      for (let angle = -reach; angle < reach; angle += 0.5 / away) carver.line(lines([polar(away - high * 0.44, angle), polar(away + high * 0.44, angle + 0.004)]), 0.26, carver.tint(190, 12, 52, 0.4), 210);
    }
  });
}

export function paintSummit(ground: Ground): void {
  const carver = new Carver(ground);
  const { random } = carver;
  /* rock around the small terrace in the north */
  carver.cover("#77797a", 150);
  carver.patches({ colors: ["#595d5f", "#9a9b98"], amount: 0.7, size: 5, soft: 0.8, strength: 0.8, grain: 0.8, height: 165 });
  const [northX, northY] = [(NORTH_TERRACE.x - TERRACE.x) * METERS, (TERRACE.y - NORTH_TERRACE.y) * METERS];
  const stones = (context: Parameters<ReturnType<typeof circle>>[0]) => {
    circle(RADIUS + 0.5)(context);
    circle(NORTH_TERRACE.radius * METERS, northX, northY)(context);
  };
  carver.fill(stones, "#5f573f", 150);
  carver.within(stones, () => {
    carver.patches({ colors: ["#443d2b", "#7f7655"], amount: 0.75, size: 4.6, soft: 0.8, strength: 0.85, grain: 0.32, height: 155 });
    carver.patches({ colors: ["#2f2b1d", "#4d4731"], amount: 0.3, size: 2.2, soft: 0.6, strength: 0.7, grain: 0.2, height: 120 });
    carver.patches({ colors: ["#4b5430", "#6f7a45"], amount: 0.16, size: 5, soft: 0.6, strength: 0.5, grain: 0.2 });
    /* what is left of carved lines */
    for (let index = 0; index < 90; index++) {
      const [x, y] = polar(Math.sqrt(random()) * RADIUS, random() * Math.PI * 2);
      const [size, turn] = [0.8 + random() * 2, random() * 6];
      const line = curve([0, 1, 2, 3, 4].map((step): Point => { const [dx, dy] = polar(size * (1 - step * 0.17), turn + step * 0.8); return [x + dx, y + dy]; }));
      carver.groove(lines(line), 0.12 + random() * 0.1, JOINT, 0.35 + random() * 0.3);
    }
    carver.cracks({ count: 260, length: [0.8, 5], width: 0.1, color: JOINT, reach: RADIUS });
  });
  for (let step = 0; step < 4; step++) carver.strip(circle(NORTH_TERRACE.radius * METERS - 0.2, northX, northY), 0.35, "#6c6550", 0.05, 200);
  carver.around(8, () => layTiles(carver), Math.PI / 8);

  for (const angle of [0, Math.PI, Math.PI / 2]) carver.at(...polar(PLATES.away * METERS, angle), angle, () => {
    const half = PLATES.half * METERS;
    const plate = lines([[-half, -half], [half, -half], [half, half], [-half, half]], true);
    carver.raise(plate, "#566c78", 0.1, 190);
    carver.within(plate, () => carver.patches({ colors: ["#3e525d", "#8197a1"], amount: 0.65, size: 3.4, soft: 0.9, strength: 0.75, grain: 0.4 }));
    carver.groove(lines([[-half + 0.3, -half + 0.3], [half - 0.3, -half + 0.3], [half - 0.3, half - 0.3], [-half + 0.3, half - 0.3]], true), 0.08, "#1b272d");
  });

  /* a narrow band with a meander around the middle */
  const ring = GREEN_RING * METERS;
  carver.strip(circle(ring), 0.52, "#2f6a2a", 0.06, 205);
  carver.shine(circle(ring), 0.4, "#3f9a35", 0.22);
  carver.around(72, () => {
    const at = (part: number, away: number) => polar(ring + away, ((part - 0.5) * Math.PI) / 36);
    carver.line(lines([at(0, -0.16), at(0, 0.16), at(0.7, 0.16), at(0.7, -0.06), at(0.35, -0.06)]), 0.06, "#8fcf6a", 220);
  });
  carver.patches({ colors: ["#26331a", "#4d6330"], amount: (x, y) => 0.05 + Math.max(0, Math.hypot(x, y) / RADIUS - 0.7) * 0.5, size: 3.6, soft: 0.4, strength: 0.75, grain: 0.2, height: 175 });
  /* petals of the cherry trees */
  for (let index = 0; index < 1100; index++) {
    const [x, y] = polar(RADIUS * Math.sqrt(random()), random() * Math.PI * 2);
    carver.faint(0.35 + random() * 0.5, () => carver.fill(circle(0.04 + random() * 0.07, x, y), random() < 0.5 ? "#e6a3b6" : "#b87388"));
  }
  carver.finish();
}
