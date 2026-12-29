/* The disc of the Solitary Throne: gray stone and gold, with the night sky around a cross of pale marble, and eight blades that lie on all of it. All lengths are parts of the radius. */
import { band, Carver, circle, curve, lines, polar, type Ground, type Path, type Point } from "./carver.ts";

const STONE = "#5c5a4a";
const GRAY = "#6b6959";
const PALE = "#9a9286";
const GOLD = "#7d5b24";
const BRIGHT = "#a87a2c";
const BROWN = "#33230e";
const NIGHT = "#0b1540";
const GEM = "#2f63c8";
const ARMS = 8;
const STEP = (Math.PI * 2) / ARMS;
/** Between the shields, and the night inside of them */
const [SHIELD_IN, SHIELD_OUT, SKY] = [0.595, 0.862, 0.575];

const mirrored = (half: Point[]): Point[] => [...half, ...half.toReversed().map(([x, y]): Point => [x, -y])];

/** Broad outside, with shoulders, and narrow inside */
const SHIELD = mirrored([[0.622, 0.052], [0.65, 0.092], [0.69, 0.088], [0.735, 0.122], [0.8, 0.13], [0.838, 0.118], [0.85, 0.06]]);
const shield = (size: number): Path => lines(SHIELD.map(([x, y]): Point => [0.738 + (x - 0.738) * size, y * size]), true);
/** It lies around the pearl like a moon and opens to the outside. */
const MOON = [...curve([[0.812, -0.078], [0.74, -0.088], [0.676, -0.045], [0.668, 0.012], [0.7, 0.066], [0.765, 0.086]]), ...curve([[0.765, 0.086], [0.728, 0.05], [0.712, 0.004], [0.73, -0.04], [0.812, -0.078]])];
/** Its broad end lies at the petals, and its tip sticks out over the edge. */
const BLADE = mirrored([[0.285, 0.022], [0.3, 0.046], [0.34, 0.052], [0.42, 0.036], [0.52, 0.026], [0.76, 0.017], [1, 0.011]]);
const ARM = mirrored([[0.14, 0.05], [0.2, 0.036], [0.27, 0.042], [0.33, 0.066], [0.37, 0.105], [0.43, 0.12]]);
const FAN = mirrored([[0.27, 0.045], [0.33, 0.075], [0.4, 0.128], [0.425, 0.12]]);

export function paintThrone(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius, random } = carver;
  carver.cover(STONE);
  carver.patches({ colors: ["#48463a", "#737060"], amount: 0.55, size: 6, soft: 0.9, strength: 0.6, grain: 0.6 });
  /* the paths are in parts of the radius, but not the canvas, as that would also scale the smallest width of a line */
  const large = (path: Path): Path => (context) => {
    context.save();
    context.scale(radius, radius);
    path(context);
    context.restore();
  };
  const fill = (path: Path, color: string, height?: number) => carver.fill(large(path), color, height);
  const line = (path: Path, width: number, color: string, height?: number) => carver.line(large(path), width * radius, color, height);
  const groove = (path: Path, width: number, color = BROWN, strength?: number) => carver.groove(large(path), width * radius, color, strength);
  const raise = (path: Path, color: string, edge: number, height?: number) => carver.raise(large(path), color, edge, height);
  const shine = (path: Path, width: number, color: string, strength: number) => carver.shine(large(path), width * radius, color, strength);
  const strip = (path: Path, width: number, color = BRIGHT) => carver.strip(large(path), width * radius, color, 0.06, 220);
  const gem = (at: number, size: number) => {
    raise(circle(size * 1.45, at, 0), BROWN, 0.05);
    strip(circle(size * 1.25, at, 0), size * 0.3, PALE);
    fill(circle(size, at, 0), GEM, 130);
    shine(circle(size * 0.45, at, 0), size * 0.7, "#3f7cff", 0.6);
    fill(circle(size * 0.22, at - size * 0.3, -size * 0.3), "#cfe6ff");
  };

  /* the rim: a gray band between two golden ones */
  for (const [at, width, color] of [[0.99, 0.014, GOLD], [0.978, 0.004, BROWN], [0.898, 0.004, BROWN], [0.886, 0.013, GOLD], [0.872, 0.005, BROWN], [0.865, 0.008, BRIGHT]] as const) strip(circle(at), width, color);
  fill(band(SHIELD_IN, SHIELD_OUT), GRAY, 150);
  carver.patches({ colors: ["#525043", "#7d7a69"], amount: (x, y) => (Math.hypot(x, y) / radius > SHIELD_IN && Math.hypot(x, y) / radius < SHIELD_OUT ? 0.45 : 0), size: 2.4, soft: 0.9, strength: 0.5, grain: 0.4 });
  carver.around(ARMS * 2, () => {
    raise(shield(1), BROWN, 0.12, 200);
    fill(shield(0.93), GOLD, 190);
    fill(shield(0.86), "#86662f", 205);
    for (const [from, bend, to] of [[[0.652, -0.05], [0.7, -0.075], [0.835, -0.09]], [[0.64, 0.03], [0.7, 0.085], [0.832, 0.1]], [[0.79, 0.03], [0.815, 0.05], [0.838, 0.04]]] as [Point, Point, Point][]) groove(lines(curve([from, bend, to])), 0.0028, BROWN, 0.7);
    raise(lines(MOON, true), "#4a3413", 0.05, 150);
    line(lines(MOON, true), 0.003, BRIGHT, 215);
    raise(circle(0.021, 0.782, 0), BROWN, 0.05);
    fill(circle(0.0175, 0.782, 0), GOLD, 215);
    fill(circle(0.0135, 0.782, 0), "#a5a28e", 225);
  }, STEP / 4);
  /* bows where no blade lies between two shields */
  carver.around(ARMS, () => {
    const bow = mirrored([[0.605, 0.05], [0.635, 0.022], [0.725, 0.007], [0.815, 0.022], [0.855, 0.044]]);
    raise(lines(bow, true), "#57401b", 0.06, 190);
    line(lines(bow, true), 0.0035, BRIGHT, 215);
  });
  strip(circle(SKY + 0.011), 0.02, "#a09d8a");
  strip(circle(SKY - 0.001), 0.004, BRIGHT);

  /* the night sky with golden orbits around blue gems */
  fill(circle(SKY - 0.004), NIGHT, 90);
  carver.patches({ colors: ["#0a1a5c", "#2a4fae"], amount: (x, y) => (Math.hypot(x, y) / radius < SKY - 0.008 ? 0.3 : 0), size: 2.6, soft: 0.9, strength: 0.6, grain: 0.7 });
  for (let index = 0; index < 420; index++) {
    const star = circle(0.0008 + random() ** 3 * 0.0032, ...polar(0.3 + random() * 0.27, random() * Math.PI * 2));
    carver.faint(0.4 + random() * 0.6, () => fill(star, "#cfe2ff"));
  }
  carver.within(large(band(0.3, SKY - 0.008)), () => carver.around(ARMS, () => {
    for (const [size, width] of [[0.125, 0.006], [0.104, 0.009], [0.083, 0.006]]) strip(circle(size, 0.436, 0), width, GOLD);
    for (const side of [-1, 1]) strip(lines([[0.47, side * 0.017], [0.57, side * 0.017]]), 0.009, BRIGHT);
    raise(lines([[0.44, -0.012], [0.57, -0.012], [0.57, 0.012], [0.44, 0.012]], true), "#4a3413", 0.05);
  }));
  carver.around(4, () => {
    /* steps of gold at the outer end of the fan */
    raise(lines(mirrored([[0.36, 0.1], [0.395, 0.15], [0.43, 0.158], [0.452, 0.12], [0.468, 0.075], [0.485, 0.05], [0.485, 0.02]]), true), GOLD, 0.08);
    raise(lines(FAN, true), "#74745c", 0.06, 205);
    groove(lines([[0.27, 0], [0.41, 0]]), 0.003);
    gem(0.436, 0.032);
  }, STEP);
  carver.around(4, () => {
    /* two shells of dark bronze next to each arm of the cross */
    for (const side of [-1, 1]) {
      raise(circle(0.062, 0.335, side * 0.085), "#51401d", 0.06, 170);
      for (const size of [0.046, 0.03]) line(circle(size, 0.335, side * 0.085), 0.003, GOLD);
    }
    raise(lines(mirrored([[0.36, 0.14], [0.42, 0.17], [0.46, 0.12], [0.475, 0.05]]), true), GOLD, 0.08);
    raise(lines(ARM, true), PALE, 0.1, 230);
    line(lines(ARM, true), 0.004, BRIGHT, 215);
    groove(lines([[0.15, 0], [0.35, 0]]), 0.003);
    groove(lines([polar(0.35, -0.24), polar(0.352, 0), polar(0.35, 0.24)]), 0.004);
    gem(0.436, 0.032);
  });

  /* golden petals between the arms */
  fill(circle(0.268), BROWN, 120);
  strip(circle(0.264), 0.007, BRIGHT);
  carver.around(4, () => {
    for (let petal = 0; petal < 4; petal++) {
      for (const side of [-1, 1]) {
        const at = side * (0.09 + petal * 0.17);
        raise(lines([...curve([polar(0.145, at * 0.5), polar(0.2, at - side * 0.05), polar(0.25, at + side * 0.02)]), ...curve([polar(0.25, at + side * 0.17), polar(0.2, at + side * 0.12), polar(0.145, at * 0.5 + side * 0.08)])], true), petal % 2 ? "#a8772c" : "#bb8634", 0.05, 205);
      }
    }
  }, STEP);
  carver.around(4, () => {
    raise(lines(mirrored([[0.14, 0.05], [0.2, 0.036], [0.27, 0.042]]), true), PALE, 0.08, 230);
    for (const side of [-1, 1]) line(lines([[0.14, side * 0.05], [0.2, side * 0.036], [0.27, side * 0.042]]), 0.004, BRIGHT);
    groove(lines([[0.15, 0], [0.27, 0]]), 0.003);
  });
  carver.around(4, () => {
    raise(lines([[0.13, -0.03], [0.168, 0], [0.13, 0.03]], true), PALE, 0.06);
    raise(circle(0.011, 0.158, 0), BRIGHT, 0.05);
  }, STEP);
  strip(circle(0.139), 0.018, "#c9c2b4");
  fill(circle(0.13), "#1c5f7c", 90);
  carver.patches({ colors: ["#1f7f94", "#7fc4c6"], amount: (x, y) => (Math.hypot(x, y) / radius < 0.126 ? 0.6 : 0), size: 2.2, soft: 0.8, strength: 0.8, grain: 0.5, shine: 0.25 });
  carver.patches({ colors: ["#8a4a78", "#d79ab4"], amount: (x, y) => (Math.hypot(x, y) / radius < 0.126 ? 0.32 : 0), size: 1.7, soft: 0.8, strength: 0.75, grain: 0.4, shine: 0.2 });
  const plate = (inset: number) => lines([[-0.074 + inset, -0.036 + inset], [0.074 - inset, -0.036 + inset], [0.074 - inset, 0.036 - inset], [-0.074 + inset, 0.036 - inset]], true);
  raise(plate(0), GOLD, 0.08);
  fill(plate(0.007), "#c9c2b4", 225);
  for (const side of [-1, 1]) strip(lines(curve([[side * 0.066, -0.026], [side * 0.03, -0.012], [side * 0.03, 0.012], [side * 0.066, 0.026]])), 0.0045, GOLD);
  raise(circle(0.012), BRIGHT, 0.05);

  carver.around(ARMS, () => {
    raise(lines(BLADE, true), GOLD, 0.13, 240);
    fill(lines(BLADE.map(([x, y]): Point => [x < 0.3 ? x + 0.006 : x, y * 0.76]), true), GRAY, 245);
    groove(lines([[0.36, 0], [0.5, 0]]), 0.003);
    raise(circle(0.0075, 0.312, 0), BRIGHT, 0.04);
    for (const at of [0.53, 0.796]) raise(lines([[at - 0.028, -0.012], [at - 0.012, -0.03], [at + 0.012, -0.03], [at + 0.028, -0.012], [at + 0.028, 0.012], [at + 0.012, 0.03], [at - 0.012, 0.03], [at - 0.028, 0.012]], true), "#7d5a20", 0.07, 250);
  }, STEP / 2);
  carver.cracks({ count: 60, length: [0.5, 2.5], width: 0.045, color: "#4a4433" });
  carver.finish();
}
