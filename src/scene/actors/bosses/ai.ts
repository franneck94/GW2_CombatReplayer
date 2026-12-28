/* Ai, Keeper of the Peak: dark violet silk with carved green edges, a mantle of feathers, bare shoulders and two katanas. After docs/bosses/real_boss_models/ai.png. */
import { ball, box, join, mirror, plate, ring, rod, tube } from "../../figure/geometry.ts";
import type { Costume } from "../look.ts";
import { around, both } from "../sculpture.ts";
import { face } from "./clothes.ts";
import { aroundArm, aroundLeg, edge, frame, laid, leaf, line, near, own, owns, ribbon, shell, shoe, skin, sole, standing, tassel, wrap, type Place } from "./shapes.ts";

interface Silk {
  skin: number;
  hair: number;
  iris: number;
  lips: number;
  velvet: number;
  wine: number;
  panel: number;
  pattern: number;
  edge: number;
  bright: number;
  feathers: [number, number];
  warm: number;
  moss: number;

}

const HAIR = shell([0, 1.692, -0.006], { side: 0.101, up: 0.152, down: 0.15, front: 0.124, back: 0.128 }, (angle) => { const low = Math.sin(angle / 2) ** 2; return 0.74 + low * 0.44 + low * low * 1.04; },
  (angle, along) => 0.03 * Math.abs(Math.sin(angle * 11)) - 0.035 * near(angle, 0, 0.09) * (1 - along) + 0.05 * near(angle, 0.5, 0.4) + 0.05 * near(angle, -0.5, 0.4));

const BUST = wrap([[1.13, 0.13, 0.121, 0.104], [1.2, 0.139, 0.124, 0.115], [1.27, 0.158, 0.13, 0.142], [1.33, 0.171, 0.132, 0.162], [1.388, 0.18, 0.122, 0.172]], {
  swell: (angle, along) => 0.2 * Math.exp(-(((along - 0.66) / 0.3) ** 2)) * (near(angle, 0.52, 0.42) + near(angle, -0.52, 0.42)),
  end: (angle) => 0.018 * (near(angle, 0.55, 0.4) + near(angle, -0.55, 0.4)) - 0.03 * near(angle, 0, 0.22) - 0.03 * near(angle, Math.PI, 1),
});
const TIPS = [0.56, -0.56, Math.PI - 0.5, Math.PI + 0.5];
const CORSET = wrap([[1.205, 0.143, 0.13, 0.12], [1.12, 0.131, 0.123, 0.104], [1.04, 0.152, 0.14, 0.13], [0.97, 0.19, 0.168, 0.165], [0.925, 0.216, 0.188, 0.19]], {
  end: (angle) => 0.035 - TIPS.reduce((sum, tip) => sum + 0.085 * near(angle, tip, 0.3), 0) - 0.05 * near(angle, Math.PI, 0.16),
});
const SKIRT_SHAPE: [number, number, number, number][] = [[0.975, 0.155, 0.12, 0.13], [0.88, 0.2, 0.168, 0.18], [0.66, 0.225, 0.2, 0.208], [0.41, 0.255, 0.232, 0.24]];
const SKIRT = wrap(SKIRT_SHAPE, { swell: (angle, along) => 0.035 * along * Math.cos(angle * 21) });
const PANEL = wrap([[0.975, 0.16, 0.125, 0.135], [0.86, 0.206, 0.178, 0.19], [0.66, 0.232, 0.214, 0.22], [0.5, 0.25, 0.236, 0.238]], { end: (angle) => -0.05 * near(angle, Math.PI, 0.3) - 0.02 });
/** How far around it the panel in front reaches */
const FRONT = { from: -0.44, to: 0.3 };
const MIDDLE = (FRONT.from + FRONT.to) / 2;

const MANTLE = wrap([[1.618, 0.082, 0.062, 0.098], [1.575, 0.082, 0.074, 0.1], [1.549, 0.13, 0.1, 0.135], [1.534, 0.205, 0.132, 0.168], [1.497, 0.268, 0.15, 0.192]], {
  start: (angle) => -0.05 * near(angle, 0, 0.45) + 0.012 * near(angle, Math.PI, 1),
  end: (angle) => -0.05 * near(angle, 0, 0.5) - 0.03 * near(angle, Math.PI, 0.7),
});

const SLEEVE = aroundArm([[0.106, 0.225], [0.076, 0.268], [0.069, 0.3], [0.076, 0.34], [0.083, 0.41], [0.075, 0.462]], (angle, along) => (1 - along) ** 4 * 0.5 * near(angle, Math.PI / 2, 0.5) + 0.05 * along * Math.cos(angle * 5));
const FOREARM = aroundArm([[0.053, 0.47], [0.054, 0.58], [0.042, 0.74]]);
const SHIN = aroundLeg([[0.05, 0.54], [0.053, 0.4], [0.046, 0.28], [0.035, 0.12]]);
const THIGH = aroundLeg([[0.07, 0.9], [0.06, 0.72], [0.05, 0.54]]);

/** A carved leaf with a light inside, bent like a flame */
const GUARD: [number, number][] = [[-0.004, 0.09], [0.03, 0.05], [0.036, 0.0], [0.022, -0.05], [-0.006, -0.085], [-0.004, -0.04], [-0.03, -0.012], [-0.034, 0.035], [-0.016, 0.06]];
const scaled = (outline: [number, number][], x: number, y = x) => outline.map(([a, b]): [number, number] => [a * x, b * y]);

function keeper(silk: Silk, aura?: Costume["aura"]): Costume {
  const { feathers: [feather, dark] } = silk;
  const plume = (rows: number, count: number, isIn: (angle: number, row: number) => boolean) => join(...Array.from({ length: rows }, (_, row) => around(count, (angle, index) => (isIn(angle + row * 0.06, row + index) ? [standing(leaf(0.03, 0.095 + ((index * 7) % 5) * 0.007, 0.003, -0.02).rotateX(0.28 + row * 0.22).rotateZ(((index * 5) % 7 - 3) * 0.05), MANTLE, [angle + row * 0.06, 0.94 - row * 0.05], 0.002)] : [])).flat()).flat());
  const isShoulder = (angle: number) => Math.abs(Math.sin(angle)) > 0.9;
  return {
    colors: { body: silk.skin, joints: silk.skin, armor: silk.edge, cloth: silk.velvet, accent: silk.wine, glow: silk.bright, shine: aura ? 1 : 0.12 },
    slim: 0.015, narrow: 0.9, upright: 0.45, openHands: 0.1, aura,
    dyes: [[/thighL|shinL/, silk.wine], [/thighR|shinR/, silk.panel], [/foot|toe/, silk.wine], [/spine00[12]|spine$|hips/, silk.wine]],
    parts: [
      ...face({ skin: silk.skin, iris: silk.iris, lips: silk.lips, brows: silk.hair }),
      own("head", silk.skin, () => join(...both((side) => tube([[side * 0.08, 1.672, -0.004], [side * 0.104, 1.7, -0.012], [side * 0.112, 1.735, -0.022], [side * 0.128, 1.775, -0.036]], [0.016, 0.021, 0.014, 0.002], 8)))),
      own("head", silk.hair, () => join(
        skin(HAIR, { columns: 90, rows: 16 }),
        /* the knot: strands that go around it, and the band below */
        ball(0.05, 3).translate(0, 1.848, -0.098), ...[0, 1, 2, 3, 4, 5].map((index) => ring(0.041, 0.014).rotateY((index / 6) * Math.PI).rotateX(-0.5).translate(0, 1.85, -0.099)), ring(0.036, 0.013).rotateX(Math.PI / 2 - 0.6).translate(0, 1.812, -0.08),
        /* loose strands in front of the ears */
        ...both((side) => join(
          tube([[side * 0.012, 1.812, 0.098], [side * 0.06, 1.795, 0.112], [side * 0.092, 1.728, 0.094], [side * 0.098, 1.65, 0.082], [side * 0.08, 1.575, 0.09]], [0.012, 0.017, 0.013, 0.009, 0.001], 7),
          tube([[side * 0.02, 1.818, 0.09], [side * 0.08, 1.78, 0.088], [side * 0.103, 1.69, 0.062], [side * 0.099, 1.6, 0.056]], [0.012, 0.015, 0.01, 0.001], 7),
          tube([[side * 0.015, 1.812, 0.102], [side * 0.05, 1.77, 0.126], [side * 0.064, 1.71, 0.121]], [0.006, 0.005, 0.0008], 5),
        )),
      )),

      /* the bodice, folded over the chest */
      { bone: "spine003", finish: "cloth", build: () => skin(BUST, { columns: 64, rows: 18 }) },
      own("spine003", silk.wine, () => join(...[0, 0.09, 0.18].map((step) => line(BUST, [[-0.95, 0.5 + step * 0.4], [-0.4, 0.42 + step], [0.1, 0.62 + step], [0.42, 0.88 + step * 0.4]], [0.002, 0.005, 0.005, 0.002], 0.001)))),
      { bone: "spine003", finish: "armor", build: () => join(edge(BUST, 1, 0.0065, { steps: 60 }), edge(BUST, 0.955, 0.0028, { steps: 60 }), standing(join(leaf(0.02, 0.05, 0.006), leaf(0.016, 0.04, 0.005).rotateZ(0.8), leaf(0.016, 0.04, 0.005).rotateZ(-0.8), ball(0.009, 2)), BUST, [0, 0.98], 0.006)) },

      /* the corset with its crest, its broad bands and the laces behind */
      { bone: "spine002", finish: "accent", build: () => skin(CORSET, { columns: 72, rows: 16 }) },
      { bone: "spine002", finish: "armor", build: () => join(
        edge(CORSET, 1, 0.007, { steps: 90 }), edge(CORSET, 0.02, 0.006), edge(CORSET, 0.07, 0.003),
        ...both((side) => [
          ribbon(CORSET, [[side * 0.98, 0.42], [side * 0.86, 0.66], [side * 0.66, 0.97]], [0.026, 0.036, 0.034], 0.004, 0.006),
          line(CORSET, [[side * 0.86, 0.4], [side * 0.72, 0.64], [side * 0.5, 0.95]], 0.0035, 0.005),
          ribbon(CORSET, [[Math.PI - side * 0.98, 0.42], [Math.PI - side * 0.84, 0.66], [Math.PI - side * 0.6, 0.97]], [0.026, 0.036, 0.034], 0.004, 0.006),
          /* scrolls beside the bands */
          ...[0.52, 0.68, 0.82].map((along, index) => laid(ring(0.011, 0.0022, Math.PI * 1.5).rotateZ(index * 1.3), CORSET, [side * (0.62 - index * 0.13), along], 0, 0.003)),
          /* the crest: arches above a row of drops */
          line(CORSET, [[0, -0.12], [side * 0.22, -0.1], [side * 0.36, 0.04], [side * 0.4, 0.14]], 0.0045, 0.012), line(CORSET, [[0, -0.02], [side * 0.18, 0.0], [side * 0.3, 0.12]], 0.0035, 0.01), line(CORSET, [[0, 0.17], [side * 0.2, 0.16], [side * 0.42, 0.13]], 0.005, 0.008),
          laid(ring(0.014, 0.0028, Math.PI * 1.4), CORSET, [side * 0.15, 0.08], 0, 0.008),
        ]).flat(),
        ...[-0.32, -0.16, 0, 0.16, 0.32].map((angle) => standing(join(rod(0.0016, 0.0016, 0.022, 4).translate(0, -0.012, 0), ball(0.005, 1).scale(1, 1.7, 1).translate(0, -0.028, 0)), CORSET, [angle, 0.2], 0.007)),
        /* three leaves in the middle */
        ...[-0.75, 0, 0.75].map((turn) => standing(leaf(0.02, 0.044, 0.004).rotateZ(Math.PI + turn), CORSET, [0, 0.6], 0.004)),
        ...Array.from({ length: 7 }, (_, index) => both((side) => line(CORSET, [[Math.PI - side * 0.13, 0.06 + index * 0.1], [Math.PI + side * 0.13, 0.16 + index * 0.1]], 0.0022, 0.004))).flat(),
        ...both((side) => line(CORSET, [[Math.PI - side * 0.17, 0.02], [Math.PI - side * 0.15, 0.4], [Math.PI - side * 0.2, 0.86]], 0.003, 0.003)),
      ) },

      /* the skirt is open at the left leg */
      { bone: "hips", finish: "accent", build: () => skin(wrap([[1.0, 0.168, 0.13, 0.14], [0.92, 0.176, 0.132, 0.146], [0.84, 0.15, 0.1, 0.11], [0.81, 0.05, 0.04, 0.05]]), { rows: 8 }) },
      { bone: "hips", finish: "cloth", build: () => skin(SKIRT, { from: -Math.PI - 0.85, to: 0.36, columns: 170, rows: 16 }) },
      own("hips", silk.panel, () => join(skin(PANEL, { ...FRONT, columns: 16, rows: 16 }), skin(PANEL, { from: Math.PI - 0.5, to: Math.PI + 0.5, columns: 20, rows: 16 }))),
      own("hips", silk.pattern, () => {
        /* a net of fine lines like in brocade */
        const net = (from: number, to: number, count: number): ReturnType<typeof line>[] => Array.from({ length: count * 3 }, (_, index) => both((side) => {
          const slope = (to - from) * 1.0;
          const first = from - slope * 2 + (index / count) * (to - from);
          const places = Array.from({ length: 13 }, (__, step): Place => [side > 0 ? first + (step / 12) * slope * 2 : from + to - first - (step / 12) * slope * 2, step / 12]).filter(([angle]) => angle >= from && angle <= to);
          return places.length > 1 ? [line(PANEL, places, 0.0014, 0.001, 3)] : [];
        })).flat(2);
        return join(...net(FRONT.from, FRONT.to, 5), ...net(Math.PI - 0.5, Math.PI + 0.5, 6), ...[FRONT.from, FRONT.to, Math.PI - 0.5, Math.PI + 0.5].map((angle) => line(PANEL, [[angle, 0], [angle, 0.5], [angle, 1]], 0.004)), edge(PANEL, 1, 0.004, { from: Math.PI - 0.5, to: Math.PI + 0.5 }));
      }),
      /* waves climb up on the panel */
      own("hips", 0x120a18, () => join(...([[-0.3, 0.72, 0.05], [-0.06, 0.74, 0.055], [0.17, 0.7, 0.05], [-0.18, 0.6, 0.048], [0.08, 0.57, 0.05], [0.2, 0.46, 0.04], [0.02, 0.44, 0.036], [0.15, 0.34, 0.03]] as const).flatMap(([angle, along, size]) => [1, 0.68, 0.36].map((share) => laid(ring(size * share, 0.0052 * (0.6 + share * 0.4), Math.PI * 1.1), PANEL, [angle, along], 0, 0.004))))),
      { bone: "hips", finish: "armor", build: () => join(
        ...[0.78, 0.96].map((along, row) => ribbon(PANEL, [[FRONT.from - 0.03 - row * 0.05, along - 0.05], [MIDDLE, along + 0.02], [FRONT.to + 0.03 + row * 0.05, along - 0.05]], 0.026, 0.006, 0.005)),
        standing(tassel(0.085), PANEL, [MIDDLE, 0.8], 0.026),
        ...both((side) => standing(tassel(0.034), PANEL, [side * 0.4 - 0.04, 0.12], 0.022)),
      ) },

      /* the mantle: a high collar, stripes, and three rows of feathers */
      own("spine003", silk.wine, () => skin(MANTLE, { from: 0.1, to: Math.PI * 2 - 0.1, columns: 60, rows: 14, last: 0.98 })),
      { bone: "spine003", finish: "armor", build: () => join(
        edge(MANTLE, 0, 0.0065, { from: 0.1, to: Math.PI * 2 - 0.1 }), ...both((side) => line(MANTLE, [[side * 0.1, 0], [side * 0.1, 0.4], [side * 0.05, 0.95]], [0.006, 0.006, 0.008])),
        ...both((side) => [ribbon(MANTLE, [[side * 0.12, 0.92], [side * 0.6, 0.7], [side * 1.3, 0.74], [side * 1.9, 0.76], [Math.PI * side, 0.84]], [0.01, 0.018, 0.022, 0.018, 0.012], 0.006, 0.005), laid(ring(0.016, 0.004, Math.PI * 1.5), MANTLE, [side * 0.3, 0.86], 0, 0.008), standing(leaf(0.018, 0.05, 0.005).rotateZ(side * 1.1), MANTLE, [side * 0.12, 0.86], 0.008)]).flat(),
      ) },
      own("spine003", silk.bright, () => join(...both((side) => [ribbon(MANTLE, [[side * 0.12, 0.8], [side * 0.55, 0.58], [side * 1.4, 0.6], [side * 2.1, 0.64], [Math.PI * side, 0.72]], [0.008, 0.016, 0.02, 0.018, 0.01], 0.004, 0.004), standing(leaf(0.03, 0.09, 0.008), MANTLE, [side * 0.03, 0.94], 0.006)]).flat()), aura && 0.8),
      own("spine003", feather, () => plume(3, 44, (angle, index) => index % 2 === 0 && !(isShoulder(angle) && index % 4 === 0))),
      own("spine003", dark, () => plume(3, 44, (angle, index) => index % 2 === 1 && !(isShoulder(angle) && index % 4 === 1))),
      own("spine003", silk.warm, () => join(...both((side) => Array.from({ length: 11 }, (_, index) => standing(leaf(0.028, 0.1, 0.004, -0.015).rotateX(0.05 + (index % 3) * 0.1), MANTLE, [side * (Math.PI / 2 + (index - 5) * 0.09), 0.86 + (index % 2) * 0.06], 0.008))).flat())),
      own("spine003", silk.moss, () => join(...both((side) => Array.from({ length: 5 }, (_, index) => standing(leaf(0.03, 0.115, 0.006, -0.01).rotateZ((index - 2) * 0.12), MANTLE, [side * (Math.PI / 2 + (index - 2) * 0.15), 0.72], 0.012))).flat())),

      /* the sleeves begin below the shoulders, with a stiff edge that stands up */
      ...owns("upper_arm", silk.velvet, () => skin(SLEEVE, { columns: 32, rows: 16 })),
      ...owns("upper_arm", silk.wine, () => join(edge(SLEEVE, 0, 0.005), edge(SLEEVE, 1, 0.006), ribbon(SLEEVE, around(13, (angle): Place => [(angle * 13) / 12, 0.42]), 0.02, 0.003, 0.003))),
      ...owns("upper_arm", silk.edge, () => join(...[-0.3, 0.3].map((turn) => laid(ring(0.014, 0.0035, Math.PI * 1.6).rotateZ(turn * 4), SLEEVE, [Math.PI / 2 + turn, 0.42], 0, 0.006)))),
      /* leaves of metal on the arms, and thin rings with pins at the wrists */
      ...owns("forearm", silk.edge, () => join(laid(frame(GUARD, 0.0065), FOREARM, [Math.PI / 2, 0.3], 0, 0.008), laid(frame(scaled(GUARD, 0.6), 0.004), FOREARM, [Math.PI / 2, 0.3], 0, 0.013), laid(frame(scaled(GUARD, -0.75, 0.8), 0.0055), FOREARM, [Math.PI / 2 + 1.9, 0.36], 0, 0.006), laid(frame(scaled(GUARD, 0.62, 0.7), 0.005), FOREARM, [Math.PI / 2 - 0.3, 0.76], 0, 0.006))),
      ...owns("forearm", silk.bright, () => join(laid(plate(scaled(GUARD, 0.94), 0.005), FOREARM, [Math.PI / 2, 0.3], 0, 0.005), laid(plate(scaled(GUARD, 0.56, 0.62), 0.004), FOREARM, [Math.PI / 2 - 0.3, 0.76], 0, 0.004)), aura && 0.8),
      ...owns("forearm", 0x1c1a20, () => join(...[0.9, 0.94, 0.98].map((along, index) => join(edge(FOREARM, along, 0.0035, { lift: 0.006 }), rod(0.003, 0.0018, 0.13, 5).rotateX(Math.PI / 2 + index * 0.14).translate(...FOREARM(Math.PI / 2, along, 0.008)))))),

      own("shinL", silk.wine, () => skin(SHIN, { columns: 20 })), own("shinR", silk.panel, () => mirror(skin(SHIN, { columns: 20 }))),
      /* leaves along the left leg, shoes with green soles, curls and small wings */
      { bone: "thighL", finish: "armor", build: () => join(laid(frame(scaled(GUARD, 1, 1.5), 0.0055), THIGH, [Math.PI / 2 - 0.3, 0.66], 0, 0.006), line(THIGH, [[1.4, 0.1], [1.55, 0.4], [1.3, 0.62]], [0.003, 0.006, 0.003], 0.003)) },
      own("thighL", silk.bright, () => laid(plate(scaled(GUARD, 0.85, 1.35), 0.004), THIGH, [Math.PI / 2 - 0.3, 0.66], 0, 0.003), aura && 0.8),
      { bone: "shinL", finish: "armor", build: () => join(laid(frame(scaled(GUARD, -0.8, 1.1), 0.005), SHIN, [Math.PI / 2 - 0.2, 0.36], 0, 0.004), line(SHIN, [[1.5, 0.02], [1.75, 0.3], [1.6, 0.6], [1.3, 0.82]], [0.003, 0.006, 0.005, 0.002], 0.003)) },
      ...owns("foot", silk.wine, () => shoe(0.14)),
      ...owns("foot", silk.edge, () => join(sole(0.018), box(0.06, 0.03, 0.07).translate(0.094, 0.02, -0.055), tube([[0.102, 0.022, 0.185], [0.102, 0.036, 0.212], [0.102, 0.052, 0.206]], [0.012, 0.01, 0.003], 6), ring(0.05, 0.005).rotateX(Math.PI / 2).translate(0.092, 0.138, -0.034), ...both((side) => tube([[0.1, 0.112, 0.022], [0.1 + side * 0.026, 0.108, 0.05], [0.1 + side * 0.02, 0.1, 0.08], [0.1 + side * 0.004, 0.1, 0.066], [0.1 + side * 0.014, 0.106, 0.052]], [0.004, 0.0055, 0.005, 0.004, 0.002], 5)))),
      ...owns("foot", silk.bright, () => join(...both((side) => [0, 1, 2].map((index) => leaf(0.032, 0.062 - index * 0.012, 0.006).rotateZ(Math.PI + side * 0.35).rotateY(side * 1.2).translate(0.092 + side * 0.046, 0.075 + index * 0.028, -0.055 - index * 0.004))).flat()), aura ? 1.2 : 0.15),
    ],
  };
}

export const AI = keeper({ skin: 0xd9ad90, hair: 0x23262f, iris: 0xd8952c, lips: 0xa85a58, velvet: 0x3a1c58, wine: 0x3c162e, panel: 0x5a2560, pattern: 0x7a3a80, edge: 0x35664b, bright: 0x6e2cc0, feathers: [0x7a6876, 0x4f414f], warm: 0x8f5e28, moss: 0x2f5c2a });
/** Her sorrow takes over: the same clothes almost in black, pale skin, and violet light on every edge */
export const AI_DARK = keeper({ skin: 0x8f86a4, hair: 0x0d0c14, iris: 0xe0a0ff, lips: 0x5a4668, velvet: 0x170e28, wine: 0x120a1c, panel: 0x22123a, pattern: 0x4a2a78, edge: 0x4a3a86, bright: 0xa860ff, feathers: [0x342a46, 0x1e1830], warm: 0x5a3a90, moss: 0x3a2a6a }, { color: 0x8a4aff, shine: 0.75 });
