/*
 * The place of the Vale Guardian: dark stone with red veins, and moss that shines yellow where the sun gets through. The same labyrinth is carved into each third.
 * Lines of light divide them, and each of them has a stone with its own sign.
 */
import { VALE_MOSS } from "../vale-spire.ts";
import { METERS } from "../../space.ts";
import { band, Carver, circle, lines, polar, type Ground, type Path, type Point } from "./carver.ts";
import { bend, labyrinth, PANEL, SECTOR, SOUTH } from "./labyrinth.ts";

const LINE = "#0f100d";
const LIGHT = "#7fd8cc";
/** The middle of the signs as a part of the radius */
const SIGN = 0.56;

/** One or two bars that lean to a side. The third sign is a star. They are cut deep into the stone. */
function paintSign(carver: Carver, count: number, radius: number): void {
  const bar = (from: Point, to: Point) => {
    carver.line(lines([from, to]), 1.3, "#0a0b08", 20);
    carver.line(lines([from, to]), 0.75, "#1a1d12");
  };
  carver.at(SIGN * radius, 0, count === 3 ? 0 : -0.29, () => {
    if (count === 3) for (const [length, turn] of [[3.2, Math.PI], [5.3, 0.75], [5.3, -0.75]]) bar([0, 0], polar(length, turn));
    else for (let index = 0; index < count; index++) bar([-3.1, (index - (count - 1) / 2) * 3], [3.1, (index - (count - 1) / 2) * 3]);
  });
}

function panel(radius: number): Path {
  const [from, to] = [PANEL.from, PANEL.to].map((degrees) => (degrees * Math.PI) / 180);
  return lines([...bend(PANEL.inner * radius + 0.3, from, to), ...bend(PANEL.outer * radius - 0.3, to, from)], true);
}

function paintPlate(carver: Carver): void {
  const [bronze, cream] = ["#6b5230", "#5d5a48"];
  carver.raise(circle(4.4), cream, 0.24);
  for (const radius of [4.1, 3.85]) carver.groove(circle(radius), 0.08, "#2c2a1c", 0.9);
  carver.around(3, () => carver.line(lines([[3.2, 0], [4.4, 0]]), 0.4, "#3b2a1a", 60), 0.5);
  carver.fill(circle(3.5), "#1d1a16", 50);
  carver.raise(circle(3), "#4a3320", 0.1);
  carver.patches({ colors: ["#4a2413", "#7d5535"], amount: (x, y) => (Math.hypot(x, y) < 2.9 ? 0.6 : 0), size: 0.5, soft: 0.5, strength: 0.75, grain: 0.2 });
  for (const [inner, outer, count] of [[0.6, 1.6, 7], [1.75, 2.75, 5]]) {
    carver.around(count, () => carver.strip(lines([[inner, 0], [outer, 0]]), 0.16, bronze, 0.04), 0.3);
    carver.strip(circle(outer), 0.17, bronze, 0.04);
    carver.strip(circle(inner), 0.14, bronze, 0.04);
  }
  /* a ring of light around it */
  carver.line(circle(3.3), 0.2, LIGHT);
  carver.shine(circle(3.3), 0.22, "#2f8f88", 0.75);
}

export function paintGuardian(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius } = carver;
  carver.cover("#48463e", 160);
  carver.patches({ colors: ["#33322c", "#666255"], amount: 0.72, size: 2.6, soft: 0.8, strength: 0.8, grain: 0.5 });
  carver.patches({ colors: ["#5a574e", "#76726a"], amount: 0.12, size: 1.2, soft: 0.5, strength: 0.5, grain: 0.3 });
  carver.cracks({ count: 1100, length: [0.6, 4.5], width: 0.1, color: "#451d18" });
  carver.cracks({ count: 300, length: [0.6, 4], width: 0.08, color: "#121210" });
  for (let sector = 0; sector < 3; sector++) {
    carver.at(0, 0, SOUTH + sector * SECTOR, () => {
      for (const wall of labyrinth(radius)) carver.groove(lines(wall), 0.3, LINE, 0.8);
      carver.raise(panel(radius), "#4c4a43", 0.16, 215);
      carver.within(panel(radius), () => carver.cracks({ count: 260, length: [0.8, 4], width: 0.08, color: "#451d18", reach: radius * 0.7 }));
      paintSign(carver, [3, 1, 2][sector], radius);
    });
  }
  /* a little of it is everywhere, most of all in the grooves */
  const mossAt = (x: number, y: number) => {
    const [east, south] = [x / METERS, y / METERS];
    const spots = VALE_MOSS.reduce((most, [atX, atY, wide]) => Math.max(most, 1.15 - (Math.hypot(east - atX, south - atY) / wide) ** 2 * 3.2), 0);
    return Math.max(0.2, Math.min(0.86, spots), (Math.hypot(x, y) / radius - 0.9) * 5);
  };
  carver.patches({ colors: ["#4a5414", "#838a26"], amount: (x, y) => mossAt(x, y) * 1.1, size: 4.2, soft: 0.8, strength: 0.75, grain: 0.35 });
  carver.patches({ colors: ["#8c9222", "#d0c93c"], amount: (x, y) => mossAt(x, y) * 0.88, size: 2.7, soft: 0.9, strength: 0.8, grain: 0.3 });
  carver.fill(band(radius * 0.985, radius * 1.1), "#2d2d27", 170);
  /* the lines of light between the thirds */
  for (let sector = 0; sector < 3; sector++) {
    const border = lines([polar(4, SOUTH + (sector + 0.5) * SECTOR), polar(radius * 0.99, SOUTH + (sector + 0.5) * SECTOR)]);
    carver.groove(border, 0.5, LINE);
    carver.faint(0.75, () => carver.line(border, 0.3, LIGHT));
    carver.shine(border, 0.34, "#2f8f88", 0.6);
  }
  carver.scaled(0.95, () => paintPlate(carver));
  carver.finish();
}
