/* The court of Samarog: gravel and dark earth below a crust of pale dust, with grass at the places where it grows in the game, and with the shadows of the towers */
import { METERS } from "../../space.ts";
import { COURT_GRASS, COURT_OUTLINE, COURT_ORIGIN, COURT_SHADES } from "../samarog-court.ts";
import { Carver, circle, lines, type Ground, type Point } from "./carver.ts";

export function paintYard(ground: Ground): void {
  const carver = new Carver(ground);
  const [xs, ys] = [0, 1].map((axis) => COURT_OUTLINE.map((point) => point[axis]));
  /* the middle of the picture is that of the outline, and not that of the measures */
  const [east, south] = [(Math.min(...xs) + Math.max(...xs)) / 2 - COURT_ORIGIN[0], COURT_ORIGIN[1] - (Math.min(...ys) + Math.max(...ys)) / 2];
  const grass = COURT_GRASS.map(([x, y, radius]) => [(x - east) * METERS, (y - south) * METERS, radius * METERS]);
  const green = (x: number, y: number) => Math.max(0, ...grass.map(([ownX, ownY, radius]) => 1.15 - Math.hypot(x - ownX, y - ownY) / radius));

  carver.cover("#3a352f", 120);
  carver.patches({ colors: ["#26221e", "#6b6257"], amount: 0.95, size: 3, soft: 0.8, grain: 0.22, height: 125 });
  carver.patches({ colors: ["#5d5245", "#8f8270"], amount: 0.34, size: 9, soft: 0.8, strength: 0.7, grain: 0.3 });
  for (let index = 0; index < 9000; index++) {
    const [x, y, size] = [(carver.random() * 2 - 1) * carver.radius, (carver.random() * 2 - 1) * carver.radius, 0.05 + carver.random() ** 3 * 0.12];
    carver.fill(circle(size, x, y), ["#5f5a52", "#4d4943", "#6e6a64", "#3f3b36"][index % 4], 190);
  }
  /* the crust lies in long clouds from the north to the south, and is broken at its edges */
  carver.patches({ colors: ["#55657a", "#7f93ac"], amount: 0.84, size: 12, soft: 0.85, strength: 0.94, grain: 0.75, height: 150 });
  carver.patches({ colors: ["#6b7f98", "#97abc4"], amount: 0.6, size: 9, soft: 0.95, strength: 0.75, grain: 0.7, height: 160 });
  carver.patches({ colors: ["#2f2c2a", "#544d45"], amount: 0.17, size: 3.8, soft: 0.6, strength: 0.75, grain: 0.2, height: 105 });
  carver.patches({ colors: ["#8ea3bd", "#b4c6dd"], amount: 0.2, size: 4, soft: 0.95, strength: 0.6, grain: 0.5 });
  carver.cracks({ count: 420, length: [0.4, 3], width: 0.1, color: "#34302c" });
  carver.patches({ colors: ["#40591c", "#7d9a34"], amount: (x, y) => Math.min(0.95, green(x, y) * 1.1), size: 2.2, soft: 0.7, strength: 0.9, grain: 0.16, height: 150 });
  const shades = COURT_SHADES.map((shade) => lines(shade.map(([x, y]): Point => [(x - east) * METERS, (y - south) * METERS]), true));
  /* all in one path, so that they do not get darker where they overlap */
  const { color } = ground;
  color.beginPath();
  for (const shade of shades) shade(color);
  color.globalAlpha = 0.66;
  color.fillStyle = "#10161f";
  color.fill("nonzero");
  color.globalAlpha = 1;
  carver.finish();
}
