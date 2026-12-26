/* The balcony of the Conjured Amalgamate: half a ring of pale stone, divided by golden bands, with fields of carved scrolls at the inner side */
import { arc, band, Carver, circle, lines, polar, type Ground, type Path } from "./carver.ts";

/** Of the ring around the boss, seen from the middle of the floor */
const MIDDLE: [number, number] = [27.2, 3.3];
const [INNER, OUTER] = [18.9, 44.9];
const STEP = 0.79;
/** The direction of the spoke to the west */
const WEST = 3.077;
const PALE = "#aca596";
const CREAM = "#dcb878";
const EDGE = "#5e431a";
const FIELD = "#925f1e";
const LIGHT = "#dfae58";

/** A band of light stone between two dark lines, with a joint in the middle */
function paintBand(carver: Carver, path: Path, width: number): void {
  carver.strip(path, width, EDGE, 0.12);
  carver.line(path, width * 0.88, CREAM, 225);
  for (const part of [0.62, 0.1]) {
    carver.faint(0.4, () => carver.line(path, width * part + 0.07, EDGE));
    carver.line(path, width * part, CREAM);
  }
}

/** Leaves that wind into each other, in a ring around a place */
function paintScrolls(carver: Carver, reach: number): void {
  for (let radius = reach - 0.9, row = 0; radius > 0.8; radius -= 1.75, row++) {
    const count = Math.max(4, Math.round((radius * Math.PI * 2) / 2));
    carver.around(count, (index) => {
      carver.at(radius, 0, 0, () => {
        carver.line((context) => {
          for (let step = 0; step <= 22; step++) context.lineTo(...polar(0.12 + step * 0.036, step * 0.42));
        }, 0.2, LIGHT, 235);
        carver.line(arc(1.05, 0.4, 2.3), 0.16, LIGHT, 230);
      }, (index + row) % 2 === 0);
    }, row * 0.3);
  }
}

/** Hexagons with a star of three lines in them */
function paintKeys(carver: Carver, reach: number): void {
  const size = 1.15;
  for (let row = -10; row <= 10; row++) {
    for (let column = -10; column <= 10; column++) {
      const [x, y] = [(column + (row % 2) / 2) * size * 1.732, row * size * 1.5];
      if (Math.hypot(x, y) > reach + size) continue;
      for (const radius of [size * 0.94, size * 0.5]) carver.line(lines([0, 1, 2, 3, 4, 5].map((corner) => polar(radius, (corner * Math.PI) / 3 + Math.PI / 6)).map(([cornerX, cornerY]) => [x + cornerX, y + cornerY]), true), 0.13, LIGHT, 230);
    }
  }
}

/** Crossed bands of light stone with dark squares between them */
function paintLattice(carver: Carver, inner: number, outer: number): void {
  const count = Math.round((outer * Math.PI * 2) / 0.95);
  carver.fill(band(inner, outer), FIELD, 120);
  carver.around(count, () => {
    const wide = (Math.PI * 2) / count;
    for (const side of [1, -1]) carver.line(lines([polar(inner, 0), polar((inner + outer) / 2, wide * side * 0.5), polar(outer, wide * side)]), 0.2, "#ecdfba", 235);
  });
  for (const radius of [inner, outer]) carver.line(circle(radius), 0.16, EDGE, 90);
}

/** Half a flower at a spoke. The large ones have scrolls in them, the small ones hexagons. */
function paintScallop(carver: Carver, isLarge: boolean): void {
  const [distance, radius] = isLarge ? [20.8, 13.3] : [17.8, 10.7];
  carver.at(distance, 0, 0, () => {
    carver.raise(circle(radius), EDGE, 0.3);
    carver.fill(circle(radius - 0.12), FIELD, 140);
    const rim = isLarge ? 1.5 : 2;
    if (isLarge) {
      carver.within(circle(radius - 3.1), () => paintScrolls(carver, radius - 3.1));
      paintLattice(carver, radius - 2.8, radius - rim);
    } else carver.within(circle(radius - rim), () => paintKeys(carver, radius - rim));
    paintBand(carver, circle(radius - rim / 2), rim);
  });
}

export function paintAmalgamate(ground: Ground): void {
  const carver = new Carver(ground);
  carver.cover(PALE, 140);
  carver.patches({ colors: ["#8f8c82", "#cbc4b2"], amount: 0.55, size: 6, soft: 0.9, strength: 0.8, grain: 1.1 });
  carver.patches({ colors: ["#7f9490", "#a9b5ab"], amount: 0.22, size: 4, soft: 0.6, strength: 0.5 });
  carver.cracks({ count: 130, length: [1, 7], width: 0.09, color: "#4d4538" });
  carver.at(...MIDDLE, WEST, () => {
    const spokes = [-2, -1, 0, 1, 2];
    const at = (index: number, paint: () => void) => carver.at(0, 0, index * STEP, paint);
    for (const isLarge of [true, false]) {
      for (const index of spokes) if ((index % 2 === 0) === isLarge) at(index, () => paintBand(carver, circle(isLarge ? 23.5 : 15.6, isLarge ? 16.2 : 17.2), 1.1));
    }
    for (const isLarge of [true, false]) for (const index of spokes) if ((index % 2 === 0) === isLarge) at(index, () => paintScallop(carver, isLarge));
    for (const index of spokes) at(index, () => paintBand(carver, lines([[INNER, 0], [OUTER, 0]]), 1.65));
    paintBand(carver, circle(OUTER - 0.75), 1.5);
    paintBand(carver, circle(INNER + 0.55), 1.1);
  });
  /* rust on the light stone */
  carver.patches({ colors: ["#a8622c", "#c98648"], amount: 0.2, size: 1.7, soft: 0.6, strength: 0.4, grain: 0.4 });
  carver.finish();
}
