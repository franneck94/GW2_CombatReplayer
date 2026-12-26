/* The disc of Cairn: one piece of blue gray rock with an old emblem in the middle, smaller ones along the edge, and yellow moss in all of them */
import { arc, blade, Carver, circle, lines, polar, type Ground, type Point } from "./carver.ts";

const STONE = "#8d948d";
const RUST = "#4b3712";
/** Where the first arm of the cross points to */
const TURN = 0.476;
/** From here on the edge is covered with moss */
const EDGE = 1.9;

const both = (paint: (side: number) => void) => [1, -1].forEach(paint);
const flip = (points: Point[], side: number) => points.map(([x, y]): Point => [x, y * side]);

/** One of the four arms, along x */
function paintArm(carver: Carver): void {
  both((side) => carver.raise(lines(blade(flip([[9.2, 0.1], [7.9, 0.9], [6.9, 2.3]], side), [0.2, 0.95, 0.04]), true), STONE));
  carver.raise(lines([[2.1, -0.5], [8.4, -0.42], [9.5, 0], [8.4, 0.42], [2.1, 0.5]], true), STONE, 0.16);
  both((side) => carver.groove(lines([[2.5, 0.19 * side], [8.6, 0.14 * side]]), 0.14, RUST));
}

/** Between two arms: two horns outside of the ring, and a small sun with a blade inside */
function paintCorner(carver: Carver): void {
  both((side) => {
    const horn = [polar(7.2, 0.44), polar(7.7, 0.25), polar(8.7, 0.13), polar(10.4, 0.1)];
    carver.raise(lines(blade(flip(horn, side), [0.12, 0.85, 0.03]), true), STONE);
    carver.groove(lines(blade(flip(horn, side), [0.03, 0.2, 0.02]), true), 0.06, RUST, 0.7);
    carver.raise(lines(blade(flip([[5.4, 0.7], [6.3, 1.5], [6.8, 2.7]], side), [0.15, 0.62, 0.04]), true), STONE);
    for (const radius of [1.35, 1.8]) carver.groove(arc(radius, Math.PI + 0.35 * side - 0.3, Math.PI + 0.35 * side + 0.3, 4.6), 0.16);
  });
  carver.raise(lines([[5.2, -0.62], [6.2, -0.3], [8.1, 0], [6.2, 0.3], [5.2, 0.62]], true), STONE);
  carver.raise(circle(0.95, 4.6), STONE);
  carver.groove(circle(0.58, 4.6), 0.2);
}

function paintMiddle(carver: Carver): void {
  /* dirt is in everything that is carved */
  for (const [radius, strength] of [[8.6, 0.25], [7.9, 0.35], [7.2, 0.3]]) carver.faint(strength, () => carver.fill(circle(radius), "#3a3b22"));
  carver.around(4, () => carver.faint(0.4, () => carver.line(lines([[7.4, -1.6], [9.6, -1], [7.4, 0], [9.6, 1], [7.4, 1.6]]), 1.1, "#2f301b")), TURN + Math.PI / 4);
  carver.around(8, () => carver.raise(lines([[2.6, -0.35], [4.2, -1.3], [6.2, -1.5], [6.9, 0], [6.2, 1.5], [4.2, 1.3], [2.6, 0.35]], true), "#7b847e", 0.12, 190), TURN + Math.PI / 8);
  carver.strip(circle(7.2), 0.62, STONE, 0.14);
  carver.groove(circle(7.2), 0.14, RUST);
  carver.around(4, () => paintCorner(carver), TURN + Math.PI / 4);
  carver.around(4, () => paintArm(carver), TURN);
  carver.raise(circle(2.35), STONE);
  carver.groove(circle(2.2), 0.15);
  carver.around(4, () => carver.groove(lines([polar(1.15, -0.5), polar(1.95, -0.6), polar(2, 0), polar(1.95, 0.6), polar(1.15, 0.5)], true), 0.16), TURN + Math.PI / 4);
  carver.groove(circle(0.95), 0.15);
  carver.groove(lines([[0.5, 0], [0, 0.5], [-0.5, 0], [0, -0.5]], true), 0.12);
}

/** At the edge, along x: a sun with rays to the middle and two wings */
function paintFan(carver: Carver, edge: number): void {
  const x = edge - 2;
  carver.raise(lines([[x - 0.6, -0.5], [x - 2.6, -0.2], [x - 5.2, 0], [x - 2.6, 0.2], [x - 0.6, 0.5]], true), STONE);
  both((side) => {
    carver.raise(lines(blade(flip([[x - 1.4, 0.8], [x + 0.6, 2.2], [edge - 0.15, 5]], side), [0.4, 1.35, 0.05]), true), STONE);
    carver.raise(lines(blade(flip([[x - 3.1, 0.35], [x - 2.4, 1.9], [x - 0.6, 3.2]], side), [0.5, 0.6, 0.08]), true), STONE);
    carver.groove(lines(blade(flip([[x - 0.4, 1.9], [x + 0.9, 2.9], [edge - 0.4, 4.2]], side), [0.05, 0.22, 0.03]), true), 0.08);
  });
  carver.raise(circle(1.25, x), STONE);
  carver.groove(circle(0.95, x), 0.14);
}

/** At the edge, along x: a long thin blade that lies along the edge, with a fork at its end */
function paintScythe(carver: Carver, edge: number): void {
  const along = (points: Point[]) => points.map(([back, angle]) => polar(edge - back, angle));
  carver.raise(lines(blade(along([[1.2, 0.02], [3.6, -0.04], [5.8, 0.1], [5.6, 0.2], [6.6, 0.3]]), [0.9, 0.5, 0.05]), true), STONE);
  carver.raise(lines(blade(along([[2.8, -0.03], [5, -0.07], [7.4, -0.03]]), [0.5, 0.42, 0.04]), true), STONE);
  carver.raise(lines(blade(along([[4.6, -0.14], [0.9, -0.08], [0.2, 0.06], [0.15, 0.26]]), [0.08, 1.1, 0.05]), true), STONE);
}

export function paintCairn(ground: Ground): void {
  const carver = new Carver(ground);
  const edge = carver.radius - EDGE;
  carver.cover("#737e87");
  carver.patches({ colors: ["#525d68", "#8f989c"], amount: 0.6, size: 7, soft: 1, strength: 0.85, grain: 1.6 });
  carver.patches({ colors: ["#8685a0", "#b9b9ca"], amount: 0.13, size: 2.2, soft: 0.3, strength: 0.6 });
  /* it broke along one direction */
  carver.cracks({ count: 900, length: [1, 9], width: 0.09, color: "#242a30", angle: -1.08, spread: 0.3 });
  carver.cracks({ count: 700, length: [0.5, 2.6], width: 0.05, color: "#242a30" });
  carver.around(4, () => paintFan(carver, edge), TURN);
  carver.around(4, () => [0.24, -0.24].forEach((side) => carver.at(0, 0, side, () => paintScythe(carver, edge), side < 0)), TURN + Math.PI / 4);
  carver.scaled(1.107, () => paintMiddle(carver));
  /* the most of it is around the emblem in the middle, and some at those along the edge */
  const moss = (x: number, y: number) => {
    const distance = Math.hypot(x, y);
    return 0.05 + 0.62 * Math.max(0, 1 - Math.abs(distance - 10.4) / 4) + 0.24 * Math.max(0, 1 - Math.abs(distance - edge + 4) / 6) + (distance < 8 ? 0.14 : 0);
  };
  carver.patches({ colors: ["#3d4014", "#5f6322"], amount: (x, y) => moss(x, y) * 1.15, size: 2.4, soft: 0.45, strength: 0.75, grain: 0.3 });
  carver.patches({ colors: ["#545a16", "#878b2c"], amount: moss, size: 1.7, soft: 0.3, strength: 0.9, height: 190, grain: 0.22 });
  carver.groove(circle(edge), 0.16);
  carver.patches({ colors: ["#25260d", "#5f6020"], amount: (x, y) => (Math.hypot(x, y) > edge ? 0.97 : 0), size: 1.6, soft: 0.2, strength: 0.9, height: 130, grain: 0.4 });
  carver.finish();
}
