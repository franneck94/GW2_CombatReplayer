/* What the djinn build with: mosaics of turquoise and copper, pale stone with carved leaves, marble, and lattices of stars. All shapes for them have texture coordinates in meters. */
import { DoubleSide, type MeshStandardMaterial } from "three";
import { arc, circle, lines, polar, polygon, type Carver } from "../floors/carver.ts";
import { paintedMaterial } from "./bricks.ts";

const TILES = ["#2f7a7c", "#3c908a", "#2d6678", "#3b5a80", "#4c7476", "#6d6a58", "#7a6048", "#468480", "#357a78", "#2f6e74"];
const PALE = "#a39684";

const pick = <Kind>(carver: Carver, list: Kind[]): Kind => list[Math.floor(carver.random() * list.length)];

function age(carver: Carver, strength = 0.5): void {
  carver.patches({ colors: ["#8a5a38", "#a87a50"], amount: 0.26, size: 3.2, soft: 0.35, strength, grain: 0.3 });
  carver.patches({ colors: ["#14201f", "#26302c"], amount: 0.24, size: 5, soft: 0.8, strength: 0.45, grain: 0.4 });
}

/** Long bricks in many colors */
export const tealBricks = (): MeshStandardMaterial => paintedMaterial(28, 811, (carver) => {
  carver.cover("#1d2422", 50);
  carver.rows({ width: 28, depth: 28, stone: [2.4, 5.6], row: 1.12, gap: 0.08, tint: () => pick(carver, TILES) });
  age(carver);
});

/** Triangles in many colors, as on the pillars */
export const tealTriangles = (): MeshStandardMaterial => paintedMaterial(20, 823, (carver) => {
  carver.cover("#20302e", 60);
  const [wide, high] = [2.5, 2];
  for (let row = -5; row < 5; row++) {
    for (let column = -9; column < 9; column++) {
      const [x, y, up] = [(column * wide) / 2, row * high, (row + column) % 2 === 0];
      const place = (part: number, side: number): [number, number] => [x + wide / 2 + side * wide * 0.47, y + (up ? 1 - part : part) * high];
      carver.fill(lines([place(0.04, -1), place(0.04, 1), place(0.96, 0)], true), pick(carver, TILES), 130 + carver.random() * 110);
    }
  }
  age(carver, 0.7);
});

function paintLeaves(carver: Carver, size: number, light: string): void {
  for (let row = -4; row < 4; row++) {
    for (let column = -4; column < 4; column++) {
      carver.at((column + 0.5) * size, (row + 0.5) * size, ((row + column) % 2) * Math.PI, () => {
        carver.line((context) => {
          for (let step = 0; step <= 18; step++) context.lineTo(...polar(size * (0.06 + step * 0.024), step * 0.44));
        }, size * 0.13, light, 230);
        carver.line(arc(size * 0.52, 0.6, 2.3), size * 0.09, light, 225);
        carver.fill(circle(size * 0.11, size * 0.4, -size * 0.32), light, 225);
      }, column % 2 === 0);
    }
  }
}

/** Pale stone, covered with carved leaves */
export const carvedStone = (color = PALE, dark = "#62523f"): MeshStandardMaterial => paintedMaterial(8, 839, (carver) => {
  carver.cover(dark, 90);
  paintLeaves(carver, 1, color);
  carver.patches({ colors: ["#5a4630", "#d8ccb4"], amount: 0.5, size: 3, soft: 1, strength: 0.3, grain: 0.3 });
}, { contrast: 0.4, depth: 0.5 });

/** The same stone without carvings, with thin lines along it */
export const paleStone = (color = PALE): MeshStandardMaterial => paintedMaterial(12, 853, (carver) => {
  carver.cover(color, 170);
  for (let row = -6; row < 6; row++) {
    carver.fill((context) => context.rect(-6, row + 0.1, 12, 0.3), "#8a7c68", 120);
    carver.line(lines([[-6, row + 0.62], [6, row + 0.62]]), 0.07, "#5c4f3f", 60);
  }
  carver.patches({ colors: ["#6d5a46", "#c9bda6"], amount: 0.5, size: 4, soft: 0.8, strength: 0.4, grain: 0.3 });
});

/** Upright stones in blue and white, between two bands of small rhombs. It is 7 meters high, and its middle is where the height is 0. */
export const stripes = (): MeshStandardMaterial => paintedMaterial(7, 857, (carver) => {
  carver.cover("#6e6250", 90);
  for (let index = 0; index < 7; index++) {
    const x = index - 3.5;
    carver.fill((context) => context.rect(x + 0.06, -2.3, 0.88, 4.6), index % 2 ? "#3a5688" : "#b9bdb8", 200);
    for (const y of [-2.95, 2.95]) carver.fill(lines([[x + 0.06, y], [x + 0.5, y - 0.45], [x + 0.94, y], [x + 0.5, y + 0.45]], true), index % 2 ? "#b9a98a" : "#4a5f86", 200);
  }
  carver.patches({ colors: ["#6e5640", "#8c7a62"], amount: 0.3, size: 1.6, soft: 0.5, strength: 0.6, grain: 0.3 });
});

/** Round tiles that overlap like scales, for domes */
export const scales = (colors: string[], edge: string): MeshStandardMaterial => paintedMaterial(12, 867, (carver) => {
  carver.cover(colors[0], 60);
  for (let row = -5; row < 6; row++) {
    for (let column = -4; column <= 4; column++) {
      const [x, y] = [(column + (((row % 2) + 2) % 2) / 2) * 1.5, row * 1.2];
      carver.fill(circle(0.86, x, y), edge, 110);
      carver.fill(circle(0.76, x, y), pick(carver, colors), 200);
    }
  }
  age(carver, 0.3);
}, { contrast: 0.3, depth: 0.3 });

/** Large white tiles with veins */
export const marble = (): MeshStandardMaterial => paintedMaterial(22, 859, (carver) => {
  carver.cover("#b4bfc6", 190);
  carver.patches({ colors: ["#8296a8", "#e2e8ea"], amount: 0.7, size: 5, soft: 1, strength: 0.55, grain: 1.1 });
  carver.cracks({ count: 70, length: [2, 9], width: 0.14, color: "#64788c" });
  for (let line = -2; line <= 2; line++) for (const path of [lines([[line * 5.5, -11], [line * 5.5, 11]]), lines([[-11, line * 5.5], [11, line * 5.5]])]) carver.line(path, 0.09, "#56626c", 60);
}, { contrast: 0.2, depth: 0.3 });

/** Stars of thin bars, with nothing between them. The size is that of one star. */
export function lattice(size: number, color: string): MeshStandardMaterial {
  return paintedMaterial(size, 863, (carver) => {
    const bar = size * 0.055;
    for (const [x, y] of [[0, 0], ...polygon(4, size * Math.SQRT1_2, Math.PI / 4)]) {
      carver.at(x, y, 0, () => {
        for (const turn of [0, Math.PI / 4]) carver.line(lines(polygon(4, size * 0.36, turn), true), bar, color, 200);
        carver.around(8, () => carver.line(lines([[size * 0.36, 0], [size * 0.54, 0]]), bar, color, 200));
      });
    }
  }, { contrast: 0.3, depth: 0.3 }, { alphaTest: 0.5, side: DoubleSide });
}

/** Two leaves of a round door, 2 meters wide, with a tree on them whose branches roll up */
export const treeDoor = (ground = "#1d5a4c", light = "#5fae84"): MeshStandardMaterial => paintedMaterial(2, 877, (carver) => {
  carver.cover(ground, 110);
  carver.patches({ colors: ["#0d3630", "#3a8468"], amount: 0.5, size: 0.5, soft: 1, strength: 0.6, grain: 0.1 });
  for (const isLeft of [false, true]) {
    carver.at(0, 0, 0, () => carver.at(isLeft ? -0.05 : 0.05, 0.9, isLeft ? Math.PI : 0, () => {
      const branch = (from: number, reach: number, up: number, roll: number, width: number) => {
        carver.line((context) => {
          context.moveTo(0.02, -from);
          context.quadraticCurveTo(reach * 0.35, -up, reach, -up - roll * 0.4);
          for (let step = 0; step <= 14; step++) {
            const [x, y] = polar(roll * (1 - step * 0.055), Math.PI * 0.5 + step * -0.4);
            context.lineTo(reach + x, -up - roll * 1.3 + y);
          }
        }, width, light, 235);
      };
      branch(0.1, 0.5, 0.5, 0.13, 0.055);
      branch(0.3, 0.36, 0.95, 0.12, 0.06);
      branch(0.2, 0.68, 0.24, 0.1, 0.045);
      carver.line(lines([[0.03, 0.05], [0.03, -0.75]]), 0.08, light, 235);
    }, isLeft));
  }
  carver.line(lines([[0, -1], [0, 1]]), 0.02, "#04120f", 20);
  carver.line(circle(0.96), 0.07, light, 230);
}, { contrast: 0.4, depth: 0.4 });

/** A round door of old bronze, 2 meters wide, with rings of waves and two roses */
export const roseDoor = (): MeshStandardMaterial => paintedMaterial(2, 887, (carver) => {
  const [bronze, green, pale] = ["#5c4420", "#2f6a50", "#8fa08c"];
  carver.cover(bronze, 110);
  carver.fill((context) => (circle(1)(context), circle(0.78)(context)), pale, 170);
  carver.around(22, (index) => carver.at(0.89, 0, index % 2 ? 0.6 : -0.6, () => {
    carver.line(arc(0.075, 0, 4.6), 0.026, "#4d5e50", 80);
    carver.fill(circle(0.02, 0.09, 0.05), "#4d5e50", 80);
  }));
  for (const [radius, width, color] of [[0.985, 0.03, green], [0.75, 0.07, green], [0.62, 0.03, "#a07a34"], [0.2, 0.02, "#a07a34"]] as const) carver.strip(circle(radius), width, color, 0.01);
  carver.around(30, () => carver.line(lines([[0.65, -0.03], [0.7, -0.03], [0.7, 0.03], [0.65, 0.03]]), 0.012, "#a07a34", 210));
  carver.around(14, (index) => carver.at(0.42, 0, index, () => carver.line(arc(0.09, 0, 4.4), 0.022, "#8a7a3c", 210)));
  for (const side of [-1, 1]) {
    carver.line(arc(0.24, side > 0 ? 0.4 : Math.PI - 1.4, side > 0 ? 1.4 : Math.PI - 0.4), 0.03, "#5f8a4c", 220);
    carver.at(side * 0.3, 0, 0, () => {
      for (const [radius, color] of [[0.12, "#a86a86"], [0.085, "#d49ab4"], [0.05, "#a86a86"], [0.025, "#f0c8d8"]] as const) carver.fill(circle(radius, 0, 0), color, 230);
    });
  }
  carver.patches({ colors: ["#1e3a30", "#3f7a62"], amount: 0.25, size: 0.4, soft: 0.6, strength: 0.6, grain: 0.05 });
}, { contrast: 0.4, depth: 0.4 });

/** Wheels of carved petals on brown stone, 24 meters wide */
export const wheels = (): MeshStandardMaterial => paintedMaterial(24, 881, (carver) => {
  carver.cover("#6e5f4b", 100);
  carver.patches({ colors: ["#4a6a6c", "#7c5a40"], amount: 0.5, size: 5, soft: 0.7, strength: 0.5, grain: 0.6 });
  for (const [x, y, size] of [[0, 0, 1], ...polygon(4, 17, Math.PI / 4).map(([cornerX, cornerY]) => [cornerX, cornerY, 0.78])]) {
    carver.at(x, y, 0, () => carver.scaled(size, () => {
      for (const radius of [9.4, 8.6, 3.4]) carver.strip(circle(radius), 0.45, PALE, 0.12);
      carver.around(8, () => {
        carver.strip(arc(2, 0.5, Math.PI * 2 - 0.5, 6, 0), 0.5, PALE, 0.12);
        carver.strip(lines([[1, 0], [3.4, 0]]), 0.45, PALE, 0.1);
      });
      carver.around(24, () => carver.fill(circle(0.36, 9, 0), "#4d3d2c", 60));
    }));
  }
  carver.patches({ colors: ["#5a3f28", "#7c5c3c"], amount: 0.24, size: 4, soft: 0.4, strength: 0.7, height: 90, grain: 0.4 });
});

/** Blue tiles with long loops of white ribbons next to each other */
export const carpet = () => paintedMaterial(27, 911, (carver) => {
  const tiles = (hue: number, light: number) => () => carver.tint(hue, 58, light, 0.4);
  carver.cover("#14264e", 60);
  carver.rows({ width: 27, depth: 27, stone: [0.7, 0.7], row: 0.7, gap: 0.07, tint: () => tiles(carver.random() < 0.3 ? 186 : 218, 30)(), shift: 0 });
  for (const x of [-10.1, -3.4, 3.4, 10.1]) {
    const loop = (half: number, end: number) => (context: Parameters<Parameters<Carver["fill"]>[0]>[0]) => context.roundRect(x - half, -end, half * 2, end * 2, half);
    carver.fill(loop(2.5, 11.8), "#1d3a74", 150);
    carver.within(loop(1.5, 10.8), () => {
      carver.cover("#1c4384", 150);
      for (let row = -12; row < 12; row++) for (let column = -1; column <= 1; column++) carver.fill(lines(Array.from({ length: 16 }, (_, corner) => {
        const [angle, reach] = [(corner * Math.PI) / 8, corner % 2 ? 0.46 : 0.6];
        return [x + column * 1.1 + Math.cos(angle) * reach, row * 1.1 + Math.sin(angle) * reach];
      }), true), tiles(214, 38)(), 180);
    });
    for (const [half, end, width, color] of [[2.5, 11.8, 0.24, "#c9d2dc"], [2.1, 11.4, 0.2, "#3f9a9e"], [1.72, 11, 0.24, "#c9d2dc"]] as const) carver.line(loop(half, end), width, color, 220);
  }
  carver.patches({ colors: ["#3a2c22", "#6b5440"], amount: 0.16, size: 3, soft: 0.6, strength: 0.6, grain: 0.3 });
});

/** Square tiles of yellow stone with red and orange stars */
export const goldenStars = () => paintedMaterial(16, 913, (carver) => {
  carver.cover("#7a5426", 70);
  const star = (reach: number, notch: number) => lines(Array.from({ length: 16 }, (_, corner) => polar(corner % 2 ? reach * notch : reach, (corner * Math.PI) / 8)), true);
  for (let row = -4; row < 4; row++) for (let column = -4; column < 4; column++) carver.at(column * 2 + 1, row * 2 + 1, 0, () => {
    carver.fill((context) => context.rect(-0.95, -0.95, 1.9, 1.9), carver.tint(38, 66, 56, 0.25), 190);
    carver.fill(star(0.78, 0.76), carver.tint((row + column) % 2 ? 12 : 28, 66, 40, 0.3), 170);
    carver.fill(star(0.52, 0.5), carver.tint(40, 60, 62, 0.2), 200);
  });
  carver.patches({ colors: ["#4a3420", "#7a5c3a"], amount: 0.2, size: 3, soft: 0.6, strength: 0.5, grain: 0.3 });
});

/** From the ground to the top of a wall, in meters */
export const STRIPES = 42;
/** Layers of turquoise tiles and carved ochre stone, with a row of arches at the top. It is as high as the wall, and its middle is where the height is 0. */
export const courtStripes = () => paintedMaterial(STRIPES, 917, (carver) => {
  const half = STRIPES / 2;
  carver.cover("#7d6f56", 120);
  const layer = (from: number, to: number, row: number, stone: [number, number], tint: () => string, height = 180) => carver.at(0, half - (from + to) / 2, 0, () => carver.within((context) => context.rect(-half, (from - to) / 2, STRIPES, to - from), () => carver.rows({ width: STRIPES, depth: to - from, stone, row, gap: 0.09, tint, height })));
  const ochre = () => carver.tint(36, 22, 44, 0.35);
  const teal = () => (carver.random() < 0.2 ? carver.tint(24, 40, 38) : carver.tint(182, 38, 32, 0.55));
  layer(0, 3.4, 1.1, [2, 4], ochre);
  for (const from of [3.8, 6.2, 8.6, 11, 13.4]) {
    layer(from, from + 0.9, 0.45, [0.8, 1.6], teal);
    layer(from + 1.1, from + 2.2, 1.1, [1.4, 3], ochre);
  }
  for (const [from, to] of [[16, 25], [29, 33.4]]) layer(from, to, 0.62, [1, 2.4], teal);
  layer(25.4, 28.6, 0.8, [0.8, 0.8], () => carver.tint(36, 24, 50, 0.5));
  layer(34, 36, 1, [1.4, 2.4], ochre);
  carver.at(0, half - 38.6, 0, () => {
    for (let index = -6; index < 6; index++) carver.fill((context) => context.roundRect(index * 3.5 + 0.55, -1.7, 2.4, 3.8, [1.2, 1.2, 0, 0]), "#1c3f46", 60);
    for (let index = -6; index < 6; index++) carver.line((context) => context.roundRect(index * 3.5 + 0.35, -1.9, 2.8, 4, [1.4, 1.4, 0, 0]), 0.3, "#b09c74", 230);
  });
  for (const up of [3.5, 15.8, 25.2, 28.8, 33.7, 36.2, 41]) carver.strip(lines([[-half, half - up], [half, half - up]]), 0.42, "#9a8a68", 0.12);
  carver.patches({ colors: ["#3c4a44", "#8a7658"], amount: 0.3, size: 7, soft: 0.8, strength: 0.45, grain: 0.5 });
});

/** Blue stars that touch each other, with crosses between them */
export const blueStars = () => paintedMaterial(16, 919, (carver) => {
  carver.cover("#152a52", 70);
  const star = (reach: number) => lines(Array.from({ length: 16 }, (_, corner) => polar(corner % 2 ? reach * 0.765 : reach, (corner * Math.PI) / 8)), true);
  for (let row = -4; row < 4; row++) for (let column = -4; column < 4; column++) {
    carver.at(column * 2, row * 2, 0, () => carver.fill((context) => context.rect(0.05, 0.05, 1.9, 1.9), carver.tint(216, 54, 28, 0.35), 165));
    carver.at(column * 2, row * 2, 0, () => (carver.fill(star(1.04), "#152a52", 60), carver.fill(star(0.95), carver.tint(214, 54, 35, 0.35), 190), carver.line(star(0.74), 0.04, "#6d8fc4")));
  }
  carver.patches({ colors: ["#3a3a40", "#6b6458"], amount: 0.16, size: 4, soft: 0.6, strength: 0.5, grain: 0.4 });
});
