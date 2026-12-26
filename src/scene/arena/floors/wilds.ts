/* Natural ground: the basin of Gorseval, with moss, bones and earth, and the swamp of Slothasor with a dusty path */
import { band, Carver, circle, curve, lines, polar, type Ground, type Point } from "./carver.ts";

const near = (x: number, y: number, [middleX, middleY]: Point, reach: number) => Math.max(0, 1 - Math.hypot(x - middleX, y - middleY) / reach);

/** Thin bones and twigs that lie everywhere */
function paintTwigs(carver: Carver, count: number, reach: number, colors: string[]): void {
  for (let index = 0; index < count; index++) {
    const place = polar(Math.sqrt(carver.random()) * reach, carver.random() * Math.PI * 2);
    const length = 0.25 + carver.random() ** 2 * 0.9;
    carver.at(...place, carver.random() * Math.PI, () => {
      const twig = lines([[-length / 2, 0], [0, (carver.random() - 0.5) * 0.12], [length / 2, 0]]);
      carver.faint(0.6, () => carver.at(0.03, 0.04, 0, () => carver.line(twig, 0.07, "#14121a")));
      carver.line(twig, 0.05, colors[index % colors.length], 215);
    });
  }
}

/** The floor of the bowl ends here, in meters from its middle, and the rim of stone starts */
const BOWL = 38.1;

export function paintIsland(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius } = carver;
  carver.cover("#47423a", 130);
  carver.patches({ colors: ["#353027", "#75685a"], amount: 0.85, size: 3, soft: 0.8, strength: 0.9, height: 140, grain: 0.35 });
  paintTwigs(carver, 5200, BOWL, ["#a39ba8", "#7f7885", "#5d5762", "#b5ab9f"]);
  /* bare earth in the middle, which is warmer and brighter */
  const earth = (x: number, y: number) => 0.06 + 0.95 * near(x, y, [-6, 3], 23) + 0.75 * near(x, y, [8, -9], 17) + 0.5 * near(x, y, [-14, -16], 12);
  carver.patches({ colors: ["#3f2c1b", "#7d5c3c"], amount: earth, size: 4, soft: 0.6, strength: 0.92, height: 120, grain: 0.5 });
  carver.patches({ colors: ["#6b3f26", "#a97a50"], amount: (x, y) => 0.55 * near(x, y, [2, -2], 14) + 0.4 * near(x, y, [-8, 12], 8), size: 1.8, soft: 0.6, strength: 0.65, grain: 0.3 });
  const moss = (x: number, y: number) => 0.5 - 0.42 * earth(x, y) + 0.3 * Math.max(0, (Math.hypot(x, y) - BOWL + 8) / 8);
  carver.patches({ colors: ["#252f14", "#46531f"], amount: (x, y) => moss(x, y) * 1.15, size: 7.5, soft: 0.45, strength: 0.9, height: 150, grain: 0.4 });
  carver.patches({ colors: ["#3f4d1c", "#7d8b34"], amount: (x, y) => moss(x, y) * 0.8, size: 6, soft: 0.5, strength: 0.75, height: 185, grain: 0.3 });
  carver.cracks({ count: 500, length: [0.4, 2.2], width: 0.05, color: "#17150f", reach: BOWL });

  /* the rim: large stones in a ring, grown over with moss */
  carver.within(band(BOWL, radius), () => {
    carver.cover("#6d6648", 190);
    carver.patches({ colors: ["#5b5539", "#9a9068"], amount: 0.9, size: 2.4, soft: 0.7, strength: 0.9, height: 195, grain: 0.4 });
    carver.patches({ colors: ["#48561a", "#8f9a37"], amount: 0.62, size: 4, soft: 0.45, strength: 0.85, height: 215, grain: 0.3 });
    carver.cracks({ count: 900, length: [0.6, 2.6], width: 0.08, color: "#1d1c12" });
    carver.around(34, (index) => carver.groove(lines([[BOWL + (index % 3) * 0.3, 0], [radius, ((index * 5) % 7) * 0.2 - 0.6]]), 0.24, undefined, 0.8));
  });
  carver.groove(circle(BOWL), 0.5, "#14130c");
  carver.groove(circle(radius - 0.5), 0.4, "#14130c");
  carver.finish();
}

/** Through the middle of the swamp, from the entrance in the south to the north */
const PATH: Point[] = [[-3, 34], [2, 24], [6, 14], [3, 4], [-3, -5], [-1, -15], [5, -24], [6, -36]];
const PATH_LINE = curve(PATH, 6);

export function paintSwamp(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius } = carver;
  const path = (x: number, y: number) => {
    const distance = PATH_LINE.reduce((nearest, [pointX, pointY]) => Math.min(nearest, Math.hypot(x - pointX, y - pointY)), Infinity);
    return Math.max(0, 1 - distance / 8.5);
  };
  carver.cover("#4b4136", 140);
  carver.patches({ colors: ["#332b23", "#6d5f4c"], amount: 0.85, size: 3.4, soft: 0.8, strength: 0.9, height: 145, grain: 0.5 });
  carver.patches({ colors: ["#7a6a4e", "#a8946e"], amount: (x, y) => path(x, y) * 1.1, size: 2.6, soft: 0.75, strength: 0.75, height: 165, grain: 0.45 });
  /* dark flat stones that look out of the moss */
  for (let index = 0; index < 420; index++) {
    const place = polar(Math.sqrt(carver.random()) * radius, carver.random() * Math.PI * 2);
    if (carver.random() < path(...place)) continue;
    const size = 0.35 + carver.random() ** 2 * 1.5;
    const corners = Array.from({ length: 7 }, (_, corner): Point => polar(size * (0.65 + carver.random() * 0.45), (corner / 7) * Math.PI * 2));
    carver.at(...place, carver.random() * 6, () => carver.raise(lines(corners, true), carver.tint(48, 10, 25), 0.07, 215));
  }
  const moss = (x: number, y: number) => 0.62 * (1 - path(x, y) * 1.25);
  carver.patches({ colors: ["#2c3510", "#59661c"], amount: (x, y) => moss(x, y) * 1.1, size: 5, soft: 0.45, strength: 0.88, height: 150, grain: 0.35 });
  carver.patches({ colors: ["#5f7014", "#a9ba30"], amount: (x, y) => moss(x, y) * 0.75, size: 3.8, soft: 0.4, strength: 0.85, height: 190, grain: 0.25 });
  paintTwigs(carver, 900, radius, ["#2a221a", "#3b3126"]);
  carver.cracks({ count: 500, length: [0.4, 2.6], width: 0.06, color: "#1d1710" });
  carver.finish();
}
