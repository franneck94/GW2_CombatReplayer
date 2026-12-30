/* A platform of Qadim: blue marble with a wheel of six spokes, a fan of carved leaves in each corner, and broad bands of stone along its sides */
import { arc, band, Carver, circle, lines, polar, type Ground, type Path } from "./carver.ts";

/** In meters: from the middle to a corner and to a side */
const CORNER = 28.24;
const SIDE = CORNER / 2;
const BAND = 2.5;
const WHEEL = { outer: 14.5, inner: 12, hub: 6.6 };
const FAN = 8.4;

const STONE = "#6d5432";
const LIGHT = "#97794a";
const DARK = "#2c2012";

/** A bar of stone with two lines along it */
function paintBar(carver: Carver, path: Path, width: number): void {
  carver.strip(path, width, STONE, 0.12);
  carver.line(path, width * 0.84, LIGHT, 235);
  carver.line(path, width * 0.7, STONE, 215);
  carver.line(path, width * 0.26, DARK, 150);
  carver.line(path, width * 0.16, LIGHT, 230);
}

/** One leaf that rolls up, with a bud next to it */
function paintLeaf(carver: Carver, size: number): void {
  carver.line((context) => {
    for (let step = 0; step <= 16; step++) context.lineTo(...polar(size * (0.1 + step * 0.033), step * 0.42));
  }, size * 0.2, LIGHT, 230);
  carver.line(arc(size * 0.85, 0.5, 2.1), size * 0.16, LIGHT, 225);
  carver.fill(circle(size * 0.15, size * 0.75, -size * 0.35), LIGHT, 225);
}

function paintWheel(carver: Carver): void {
  const { outer, inner, hub } = WHEEL;
  for (const turn of [1, 3, 5]) {
    const [x, y] = polar(hub, (turn * Math.PI) / 3);
    carver.strip(arc(3.7, (turn * Math.PI) / 3 - 1.9, (turn * Math.PI) / 3 + 1.9, x, y), 0.32, STONE, 0.07);
  }
  carver.strip(circle(hub), 0.75, STONE);
  carver.line(circle(hub), 0.3, LIGHT, 235);
  for (let spoke = 0; spoke < 3; spoke++) carver.at(0, 0, (spoke * Math.PI) / 3, () => paintBar(carver, lines([[-inner, 0], [inner, 0]]), 1.25));
  carver.raise(band(inner, outer), STONE, 0.16);
  carver.fill(band(inner + 0.35, outer - 0.85), DARK, 130);
  carver.around(44, (index) => carver.at((inner + outer - 0.5) / 2, 0, index % 2 ? 1.2 : -1.9, () => paintLeaf(carver, 0.62), index % 2 === 0));
  carver.around(120, () => {
    for (const lean of [1, -1]) carver.line(lines([polar(outer - 0.75, 0), polar(outer - 0.1, lean * 0.052)]), 0.1, "#b9a274", 240);
  });
  for (const radius of [inner + 0.16, outer - 0.8]) carver.line(circle(radius), 0.16, LIGHT, 240);
}

/** The place is that of the corner, and the shape opens towards the middle. */
function paintFan(carver: Carver): void {
  const edge: Path = (context) => {
    context.moveTo(0, 0);
    /* its border has three bows */
    for (const turn of [-0.42, 0, 0.42]) context.arc(...polar(FAN * 0.76, Math.PI + turn), FAN * 0.3, Math.PI + turn - 1.25, Math.PI + turn + 1.25);
    context.closePath();
  };
  carver.strip(edge, 1.7, STONE, 0.14);
  carver.line(edge, 1.3, LIGHT, 230);
  carver.line(edge, 1, STONE, 210);
  carver.fill(edge, DARK, 130);
  carver.within(edge, () => {
    for (let row = 0; row < 7; row++) {
      const radius = 1.6 + row * 1.25;
      const count = Math.max(2, Math.round(radius * 1.05));
      for (let index = 0; index < count; index++) carver.at(...polar(radius, Math.PI + ((index + 0.5) / count - 0.5) * 1.15), row * 2.1 + index * 2.6, () => paintLeaf(carver, 0.62), index % 2 === 0);
    }
    for (const turn of [-0.26, 0, 0.26]) paintBar(carver, lines([polar(0, 0), polar(FAN * 1.2, Math.PI + turn)]), 0.55);
  });
}

export function paintQadim(ground: Ground): void {
  const carver = new Carver(ground);
  carver.cover("#274a78", 120);
  carver.patches({ colors: ["#16305a", "#24487a"], amount: 0.55, size: 6, soft: 1, strength: 0.85, grain: 0.8 });
  carver.patches({ colors: ["#4f7fb4", "#7ea6c8"], amount: 0.32, size: 3.4, soft: 0.8, strength: 0.6, grain: 0.35 });
  carver.cracks({ count: 90, length: [1, 6], width: 0.07, color: "#122546" });
  carver.around(3, () => carver.line(lines([[WHEEL.outer, 0], [CORNER, 0]]), 0.5, STONE, 210));
  paintWheel(carver);
  carver.around(3, () => carver.at(CORNER, 0, 0, () => paintFan(carver)));
  carver.around(3, () => {
    const at = SIDE - BAND / 2;
    paintBar(carver, lines([[at, -CORNER], [at, CORNER]]), BAND);
    for (let place = -CORNER; place < CORNER; place += 2.1) carver.line(lines([[at - 0.8, place], [at + 0.8, place]]), 0.09, DARK, 120);
  }, Math.PI / 3);
  /* rust and dirt on the stone */
  carver.patches({ colors: ["#7a4420", "#a0642c"], amount: 0.24, size: 1.9, soft: 0.7, strength: 0.4, grain: 0.4 });
  carver.patches({ colors: ["#141a20", "#2a2c2a"], amount: 0.24, size: 4, soft: 0.9, strength: 0.4, grain: 0.5 });
  carver.finish();
}
