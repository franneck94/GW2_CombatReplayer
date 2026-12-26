/* The place of the Vale Guardian: dark slate with red veins and moss. Carved lines divide it into three sectors, each of them with its own sign, and a golden plate is in the middle. */
import { arc, band, Carver, circle, lines, polar, type Ground, type Point } from "./carver.ts";

const SECTOR = (Math.PI * 2) / 3;
const LINE = "#17191b";
/** The first sector is that in the south. */
const SOUTH = Math.PI / 2;
/** As parts of the radius */
const RINGS = [0.25, 0.36, 0.455, 0.57, 0.69, 0.855, 0.975];
const SIGN = 0.575;

/** Between the rings are walls at some angles, like in a labyrinth. Here and there a part of a ring is missing. */
function paintLabyrinth(carver: Carver, radius: number): void {
  const reach = SECTOR / 2 - 0.02;
  for (const [index, part] of RINGS.entries()) {
    const own = part * radius;
    if (part === SIGN) continue;
    let angle = -reach;
    while (angle < reach) {
      const length = (2.5 + carver.random() * 9) / own;
      const end = Math.min(reach, angle + length);
      if (carver.random() < 0.88 || index > 4) carver.groove(arc(own, angle, end), 0.2, LINE);
      angle = end + (index > 4 ? 0 : 0.9 / own);
    }
    const next = (RINGS[index + 1] ?? 1) * radius;
    for (let wall = -reach + 0.1; wall < reach; wall += (2.2 + carver.random() * 4) / own) {
      if (Math.abs(wall) < 0.17 && part > 0.4 && part < 0.6) continue;
      const middle = own + (next - own) * (0.35 + carver.random() * 0.4);
      const isWhole = carver.random() < 0.55;
      carver.groove(lines([polar(own, wall), polar(isWhole ? next : middle, wall)]), 0.17, LINE);
      if (!isWhole) carver.groove(arc(middle, wall, wall + 1.8 / middle), 0.17, LINE);
    }
  }
}

/** One, two or three bars. The third sign is a star. */
function paintSign(carver: Carver, count: number, radius: number): void {
  const bar = (from: Point, to: Point) => {
    carver.line(lines([from, to]), 1.15, "#131512", 25);
    carver.line(lines([from, to]), 0.85, "#23271b");
  };
  carver.groove(lines([polar(radius * 0.46, -0.2), polar(radius * 0.69, -0.2)]), 0.24, LINE);
  carver.groove(lines([polar(radius * 0.46, 0.2), polar(radius * 0.69, 0.2)]), 0.24, LINE);
  carver.at(SIGN * radius, 0, count === 3 ? 0 : -0.33, () => {
    if (count === 3) for (const turn of [Math.PI, 0.9, -0.9]) bar([0, 0], polar(turn === Math.PI ? 3.2 : 4.7, turn));
    else for (let index = 0; index < count; index++) bar([-3.1, (index - (count - 1) / 2) * 3], [3.1, (index - (count - 1) / 2) * 3]);
  });
}

function paintPlate(carver: Carver): void {
  const [gold, cream] = ["#c8a64c", "#e2d3a0"];
  carver.raise(circle(4.4), cream, 0.24);
  for (const radius of [4.1, 3.8, 3.4]) carver.groove(circle(radius), 0.07, "#6f5c2a", 0.8);
  carver.around(3, () => carver.line(lines([[3.2, 0], [4.4, 0]]), 0.4, "#5b3a1a", 60), 0.5);
  carver.fill(circle(3.2), "#23201a", 50);
  carver.raise(circle(2.9), gold, 0.1);
  carver.patches({ colors: ["#8f3f16", "#d98a4c"], amount: (x, y) => (Math.hypot(x, y) < 2.8 ? 0.55 : 0), size: 0.5, soft: 0.5, strength: 0.75, grain: 0.2 });
  for (const [inner, outer, count] of [[0.6, 1.6, 7], [1.75, 2.75, 5]]) {
    carver.around(count, () => carver.strip(lines([[inner, 0], [outer, 0]]), 0.16, gold, 0.04), 0.3);
    carver.strip(circle(outer), 0.17, gold, 0.04);
    carver.strip(circle(inner), 0.14, gold, 0.04);
  }
}

export function paintGuardian(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius } = carver;
  carver.cover("#54575b", 160);
  carver.patches({ colors: ["#3a3d42", "#7b7e84"], amount: 0.72, size: 2.6, soft: 0.8, strength: 0.75, grain: 0.5 });
  carver.patches({ colors: ["#86888f", "#a9abb3"], amount: 0.12, size: 1.2, soft: 0.5, strength: 0.5, grain: 0.3 });
  carver.cracks({ count: 1300, length: [0.6, 4.5], width: 0.1, color: "#4f2024" });
  carver.cracks({ count: 260, length: [0.6, 4], width: 0.08, color: "#1b1c1f" });
  for (let sector = 0; sector < 3; sector++) {
    carver.at(0, 0, SOUTH + sector * SECTOR, () => {
      paintLabyrinth(carver, radius);
      paintSign(carver, [3, 1, 2][sector], radius);
      /* the border to the next one */
      carver.groove(lines([[4, 0], [radius, 0]].map(([x]) => polar(x, SECTOR / 2))), 0.3, LINE);
      carver.faint(0.5, () => carver.line(lines([polar(radius * 0.3, SECTOR / 2), polar(radius * 0.8, SECTOR / 2)]), 0.12, "#8d9a2c"));
    });
  }
  carver.patches({ colors: ["#4c5420", "#939a45"], amount: 0.32, size: 3, soft: 0.6, strength: 0.75, grain: 0.3 });
  carver.fill(band(radius * 0.975, radius * 1.1), "#3b3e42", 170);
  carver.groove(circle(radius * 0.975), 0.22, LINE);
  carver.scaled(1.1, () => paintPlate(carver));
  carver.finish();
}
