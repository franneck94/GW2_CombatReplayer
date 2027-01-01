/*
 * Greer itself: a titan of broken wood on four legs, with a glowing heart in a mane of roots, fire in the cracks of its body, a long claw on
 * its right arm and a shield of crystal on its left one. The places are traced from the front view in docs/bosses/real_pics/greer.png and are
 * given in its pixels, the depth in meters at the scale 1. The left side of the picture is the right side of Greer.
 */
import { CatmullRomCurve3, MathUtils, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, bowl, cone, crag, ring, shard, tube } from "../../figure/geometry.ts";
import { glowing, rough, smooth } from "../creature.ts";
import { all, around, both, crawling, floating, nodding, Sculpture, striking, waving, type Limb, type Motion } from "../sculpture.ts";
import { pointTo, type Point } from "./bones.ts";

/** Of the picture in one meter */
const PIXELS = 220;
/** The middle of the body and the ground in the picture */
const [MIDDLE, GROUND] = [595, 805];

const at = (x: number, y: number, z = 0): Point => [(x - MIDDLE) / PIXELS, (GROUND - y) / PIXELS, z];
/** A place of the picture, on the other side if the side is 1. Its x is then that of the left half of the picture. */
const sided = (side: number) => (x: number, y: number, z = 0): Point => at(side < 0 ? x : 2 * MIDDLE - x, y, z);

type Surface = "wood" | "old" | "pale" | "crystal" | "fire" | "core" | "fungus";
type Pieces = Partial<Record<Surface, BufferGeometry[]>>;

function collect(...all: Pieces[]): Pieces {
  const result: Pieces = {};
  for (const pieces of all) for (const [surface, shapes] of Object.entries(pieces) as [Surface, BufferGeometry[]][]) (result[surface] ??= []).push(...shapes);
  return result;
}

const curveOf = (points: Point[]) => new CatmullRomCurve3(points.map((point) => new Vector3(...point)), false, "centripetal");

/** Between the values of a list, from 0 to 1 */
function between(values: number[], part: number): number {
  const place = part * (values.length - 1);
  const from = Math.min(values.length - 2, Math.floor(place));
  return values[from] + (values[from + 1] - values[from]) * (place - from);
}

/** A splinter of wood that points from a place in a direction */
function splinter(from: Vector3, direction: Vector3, width: number, length: number, flat = 0.55): BufferGeometry {
  const tip = direction.clone().normalize();
  return pointTo(shard(width, length, width * flat, 4).translate(0, length * 0.3, 0), tip.toArray() as Point).translate(from.x, from.y, from.z);
}

/**
 * A piece of a broken trunk: a core with edges, ridges of bark along it that stick out at their ends, and splinters where it is broken.
 * The radii are pixels of the picture.
 */
function trunk(points: Point[], pixels: number[], seed: number, { ridges = 9, splinters = 6, flat = 0.75, bark = "old" as Surface } = {}): Pieces {
  const random = createRandom(seed);
  const curve = curveOf(points);
  const radii = pixels.map((pixel) => pixel / PIXELS);
  const frames = (part: number) => {
    const along = curve.getTangentAt(part);
    const side = new Vector3(0, 0, 1).cross(along);
    if (side.lengthSq() < 0.05) side.set(1, 0, 0);
    side.normalize();
    return { place: curve.getPointAt(part), along, side, front: along.clone().cross(side).normalize() };
  };
  const out = (part: number, angle: number, reach: number): Vector3 => {
    const { place, side, front } = frames(part);
    return place.addScaledVector(side, Math.cos(angle) * reach).addScaledVector(front, Math.sin(angle) * reach * flat);
  };
  const core = tube(points, radii.map((radius) => radius * 0.93), 7);
  const strips: Record<"old" | "pale", BufferGeometry[]> = { old: [], pale: [] };
  for (let index = 0; index < ridges; index++) {
    const angle = (index / ridges) * Math.PI * 2 + random() * 0.4;
    const [start, end] = [random() * 0.3, 0.68 + random() * 0.32];
    const [twist, lift] = [(random() - 0.5) * 0.9, 1 + random() * 0.3];
    const line = [0, 0.33, 0.66, 1].map((step) => {
      const part = start + (end - start) * step;
      return out(part, angle + twist * step, between(radii, part) * 0.86 * (step === 1 ? lift : 1)).toArray() as Point;
    });
    const thick = between(radii, (start + end) / 2) * (0.2 + random() * 0.2);
    strips[index % 3 === 0 ? "pale" : "old"].push(tube(line, [thick * 0.5, thick, thick * 0.8, 0.004], 4));
  }
  const broken = Array.from({ length: Math.ceil(splinters * 0.65) }, (_, index) => {
    const part = 0.25 + random() * 0.75;
    const angle = (index / Math.ceil(splinters * 0.65)) * Math.PI * 2 + random();
    const from = out(part, angle, between(radii, part) * 0.75);
    const away = from.clone().sub(curve.getPointAt(part)).normalize();
    const direction = curve.getTangentAt(part).multiplyScalar(index % 3 === 0 ? -1 : 1).addScaledVector(away, 0.2 + random() * 0.3);
    const size = between(radii, part);
    return splinter(from, direction, size * (0.5 + random() * 0.35), size * (0.9 + random() * 1.1));
  });
  return collect({ wood: [core] }, { old: strips.old, pale: strips.pale }, { [bark]: broken });
}

/** A large wedge of wood with a sharp end, like those on the shoulders. The width is in pixels of the picture. */
function wedge(from: Point, to: Point, width: number, seed: number): Pieces {
  const random = createRandom(seed);
  const [start, end] = [new Vector3(...from), new Vector3(...to)];
  const along = end.clone().sub(start);
  const [length, size] = [along.length(), width / PIXELS];
  const main = splinter(start, along, size * 1.18, length, 0.6);
  const layers = Array.from({ length: 4 }, (_, index) => {
    const shift = new Vector3((random() - 0.5) * size * 0.7, (random() - 0.5) * size * 0.4, (random() - 0.3) * size * 0.5);
    return splinter(start.clone().add(shift), along, size * (0.28 + random() * 0.2), length * (0.55 + index * 0.12), 0.5);
  });
  return { old: [main], wood: layers.filter((_, index) => index % 2 === 0), pale: layers.filter((_, index) => index % 2 === 1) };
}

/** A thin dry branch with side branches */
function twig(points: Point[], radius: number, seed: number): Pieces {
  const random = createRandom(seed);
  const curve = curveOf(points);
  const sides = [0.3, 0.5, 0.68, 0.84].map((part, index) => {
    const from = curve.getPointAt(part);
    const along = curve.getTangentAt(part);
    const away = new Vector3(index % 2 ? -along.y : along.y, index % 2 ? along.x : -along.x, (random() - 0.5) * 0.8).normalize();
    const length = 0.1 + random() * 0.16;
    const middle = from.clone().addScaledVector(away, length * 0.6).addScaledVector(along, length * 0.2);
    const end = from.clone().addScaledVector(away, length * 0.75).addScaledVector(along, length * 0.85);
    return tube([from, middle, end].map((point) => point.toArray() as Point), [radius * 0.5, radius * 0.35, 0.003], 4);
  });
  return { pale: [tube(points, [radius, radius * 0.7, radius * 0.45, 0.004], 5), ...sides] };
}

/** A glowing hole: a flat drop of fire, which is long in the direction of its angle */
const ember = (place: Point, width: number, height: number, lean = 0, seed = 1): BufferGeometry =>
  crag(width / PIXELS, height / PIXELS, (width / PIXELS) * 0.75, seed, 7, 3).rotateZ(lean).translate(...place);

/** A larger one, deep orange at its rim and yellow in its middle, in a ring of charred wood */
function hearth([x, y, z]: Point, width: number, height: number, lean: number, seed: number): Pieces {
  const size = Math.min(width, height);
  return {
    fire: [ember([x, y, z], width, height, lean, seed)],
    core: size < 9 ? [] : [ember([x, y, z + (size / PIXELS) * 0.3], width * 0.45, height * 0.45, lean, seed + 1)],
    wood: [ring(0.5, 0.11).scale((width * 1.12) / PIXELS, (height * 1.12) / PIXELS, size / PIXELS / 2).rotateZ(lean).translate(x, y, z + 0.012)],
  };
}

/** Rows of thin shelves of pink fungus */
function fungi(place: Point, size: number, seed: number): Pieces {
  const random = createRandom(seed);
  const [x, y, z] = place;
  return {
    fungus: Array.from({ length: 16 }, (_, index) => {
      const radius = size * (0.022 + random() * 0.026);
      return bowl(radius, Math.PI / 2.3).scale(1.25, 0.45, 1).translate(x + (random() - 0.5) * size * 0.2, y + (index / 16 - 0.5) * size * 0.34, z + (random() - 0.5) * size * 0.06);
    }),
  };
}

/** Long dark crystals that lie on each other, like a shield made of them */
function crystals(from: Point, to: Point, spread: number, count: number, seed: number): BufferGeometry[] {
  const random = createRandom(seed);
  const [start, end] = [new Vector3(...from), new Vector3(...to)];
  const along = end.clone().sub(start);
  return Array.from({ length: count }, (_, index) => {
    const column = (index % 5) / 4 - 0.5;
    const length = along.length() * (0.28 + random() * 0.34);
    const center = start.clone().addScaledVector(along, random() * 0.72 + 0.14);
    center.x += (column * spread) / PIXELS;
    center.z += (0.5 - Math.abs(column)) * 0.24 + random() * 0.08;
    const width = 0.075 + random() * 0.055;
    /* a column with a point at both ends */
    const prism = tube([[0, -length / 2, 0], [0, -length * 0.36, 0], [0, length * 0.36, 0], [0, length / 2, 0]], [0.004, width / 2, width / 2, 0.004], 4).rotateY(random() * 1.5);
    return pointTo(prism, along.clone().multiplyScalar(-1).toArray() as Point).translate(center.x, center.y, center.z);
  });
}

/* The parts that stay together with the body */

function torso(): Pieces {
  const random = createRandom(801);
  /* plates of bark that stand out of the belly and the back */
  const scales = Array.from({ length: 34 }, (_, index) => {
    const height = random();
    const angle = (index / 34) * Math.PI * 2 * 3 + random() * 0.5;
    const reach = 0.2 + Math.sin(height * Math.PI) * 0.14;
    const from = new Vector3(...at(600, 480 - height * 210, -0.05));
    from.x += Math.sin(angle) * reach;
    from.z += Math.cos(angle) * reach * 0.8;
    const direction = new Vector3(Math.sin(angle) * 0.8, random() * 1.6 - 0.5, Math.cos(angle) * 0.5);
    /* not over the fire in front */
    if (Math.cos(angle) > 0.55) from.x += Math.sign(from.x || 1) * 0.16;
    return splinter(from, direction, 0.11 + random() * 0.09, 0.3 + random() * 0.3, 0.45);
  });
  const fires = ([
    [522, 297, 22, 30, -0.3], [545, 322, 9, 30, 0.3], [562, 338, 8, 26, -0.15], [590, 332, 16, 22, 0], [610, 336, 7, 30, 0.35], [628, 322, 8, 26, -0.4],
    [588, 368, 30, 56, 0.25], [604, 388, 24, 26, 0], [572, 352, 11, 18, 0.6],
    [580, 418, 9, 46, 0.9], [604, 430, 10, 40, 0.65], [566, 436, 8, 30, 1.1], [626, 400, 7, 34, -0.3], [590, 455, 8, 34, 1.2],
    [640, 422, 17, 22, 0], [658, 436, 15, 19, 0], [634, 446, 16, 19, 0], [652, 458, 13, 17, 0], [620, 462, 12, 15, 0], [642, 470, 11, 13, 0], [666, 418, 9, 13, 0], [610, 478, 10, 12, 0.3],
  ] as const).map(([x, y, width, height, lean], index) => hearth(at(x, y, 0.37 - Math.abs(x - 598) / 900 + (y > 400 ? 0.03 : 0)), width, height, lean, 1200 + index * 2));
  return collect(
    trunk([at(606, 505, -0.12), at(612, 440, 0.02), at(585, 370, 0.02), at(592, 300, 0), at(596, 250, -0.1)], [46, 72, 46, 56, 62], 802, { ridges: 22, splinters: 0, flat: 0.85, bark: "wood" }),
    { old: scales },
    ...fires,
    /* lips of bark around the large holes */
    trunk([at(548, 390, 0.26), at(586, 430, 0.34), at(640, 480, 0.28)], [12, 17, 7], 803, { ridges: 4, splinters: 4 }),
    trunk([at(636, 366, 0.2), at(668, 420, 0.3), at(640, 482, 0.24)], [13, 18, 8], 804, { ridges: 4, splinters: 4 }),
    trunk([at(556, 300, 0.24), at(548, 360, 0.3), at(568, 405, 0.3)], [14, 16, 8], 805, { ridges: 4, splinters: 3 }),
    fungi(at(575, 395, 0.34), 0.55, 806),
    fungi(at(650, 340, 0.17), 0.45, 807),
  );
}

/** The wedges and boulders around the neck */
function shoulders(): Pieces {
  const pieces = both((side) => {
    const p = sided(side);
    return collect(
      wedge(p(505, 225, -0.1), p(376, 120, -0.05), 66, 830 + side),
      wedge(p(515, 250, 0.05), p(350, 192, 0.18), 58, 832 + side),
      wedge(p(520, 215, -0.2), p(438, 98, -0.35), 52, 834 + side),
      wedge(p(505, 270, 0.1), p(392, 262, 0.3), 46, 836 + side),
      wedge(p(540, 200, -0.3), p(505, 95, -0.45), 44, 838 + side),
      trunk([p(575, 245, -0.15), p(505, 232, -0.05), p(440, 268, 0.02)], [42, 50, 36], 840 + side, { ridges: 10, splinters: 8 }),
    );
  });
  return collect(...pieces, { old: [crag(0.3, 0.2, 0.26, 842).translate(...at(470, 262, 0.22)), crag(0.24, 0.18, 0.2, 843).translate(...at(498, 290, 0.2))] });
}

/** The head: roots that grow from the glowing heart to all sides, a crest of them and of crystal above */
function head(): { fixed: Pieces; heart: Pieces } {
  const random = createRandom(850);
  const center = new Vector3(...at(596, 262, 0.42));
  const roots = (count: number, start: number, length: number, forward: number, thickness: number) => Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + random() * 0.3;
    /* longer to the top, where they make the crest */
    const own = length * (0.6 + random() * 0.6) * (1 + Math.max(0, Math.sin(angle)) * 0.85);
    const bend = (random() - 0.5) * 0.7 + Math.cos(angle) * 0.25 * (Math.sin(angle) > 0 ? 1 : -0.3);
    const reach = (part: number): Point => {
      const [turn, far] = [angle + bend * part * part, start + own * part];
      return [center.x + Math.cos(turn) * far, center.y + Math.sin(turn) * far, center.z + forward * Math.sin(part * 2.4) - part * part * 0.24 + Math.sin(index + part * 5) * 0.025];
    };
    return tube([reach(0), reach(0.35), reach(0.7), reach(1)], [thickness, thickness * 0.85, thickness * 0.5, 0.004], 5);
  });
  const crest = ([
    [578, 118, 0.05, 40], [612, 92, -0.08, 46], [640, 130, 0, 36], [556, 140, -0.12, 34], [660, 165, -0.05, 32], [530, 175, -0.02, 30], [595, 135, 0.1, 30],
  ] as const).map(([x, y, z, width], index) => wedge(at(596 + (x - 596) * 0.45, 225, z), at(x, y, z + 0.05), width * 0.8, 860 + index));
  const stones = Array.from({ length: 22 }, (_, index) => {
    const x = 535 + random() * 140;
    const top = 40 + Math.abs(x - 598) * 0.8;
    const height = (45 + random() * 55) / PIXELS;
    return shard((22 + random() * 16) / PIXELS, height, 0.11, 5).rotateZ((598 - x) / 260).translate(...at(x, top + 30 + random() * 45, -0.28 + (index % 4) * 0.05));
  });
  const twigs = [
    twig([at(590, 150, 0.05), at(620, 100, 0.1), at(598, 62, 0.08), at(596, 32, 0.05)], 0.028, 870),
    twig([at(630, 150, 0.1), at(668, 130, 0.14), at(676, 100, 0.1), at(682, 70, 0.08)], 0.024, 871),
    twig([at(560, 160, 0.08), at(540, 112, 0.12), at(500, 95, 0.1), at(468, 72, 0.05)], 0.022, 872),
    twig([at(665, 180, 0.1), at(720, 165, 0.14), at(752, 150, 0.1), at(762, 122, 0.05)], 0.022, 873),
  ];
  /* a mane of broken bark in layers around the heart, that hides where the wedges start */
  const mane = Array.from({ length: 74 }, (_, index) => {
    const layer = index % 3;
    const angle = -0.35 + (index / 74) * (Math.PI + 0.7) + (random() - 0.5) * 0.2;
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    const far = 0.24 + layer * 0.17 + random() * 0.08;
    const from = new Vector3(center.x + x * far * 1.15, center.y + y * far, center.z - 0.08 - layer * 0.15);
    return splinter(from, new Vector3(x * 1.1, y + (random() - 0.5) * 0.4, 0.45 - layer * 0.25), 0.1 + random() * 0.08, 0.3 + random() * 0.26 + layer * 0.06, 0.4);
  });
  return {
    fixed: collect({ wood: mane.filter((_, index) => index % 4 === 1), old: mane.filter((_, index) => index % 4 > 1), pale: mane.filter((_, index) => index % 4 === 0) }, ...crest, ...twigs, { crystal: stones, old: roots(30, 0.15, 0.33, 0.06, 0.056), pale: roots(14, 0.19, 0.28, 0.1, 0.022) }),
    heart: {
      wood: [...roots(24, 0.085, 0.17, 0.2, 0.036), ball(0.2, 2).scale(1, 1, 0.6).translate(center.x, center.y, center.z - 0.12)],
      old: roots(16, 0.11, 0.24, 0.12, 0.026),
      core: [ember(at(596, 260, 0.52), 34, 38, 0, 880), ember(at(608, 250, 0.54), 20, 16, 0.5, 881), ember(at(586, 274, 0.53), 16, 20, -0.3, 882)],
      fire: around(9, (angle, index) => ember([center.x + Math.cos(angle) * 0.13, center.y + Math.sin(angle) * 0.13, center.z + 0.04], 8 + (index % 3) * 3, 20, angle - Math.PI / 2, 883 + index)),
    },
  };
}

/* The limbs */

/** The right arm: thin and burning above the elbow, a long forearm of broken bark, and a claw */
function claw(): Pieces {
  const chunks = Array.from({ length: 24 }, (_, index) => {
    const part = (index % 12) / 11;
    const [x, y] = [385 - part * 150 + (index < 12 ? -22 : 16), 372 + part * 190 - (index < 12 ? 18 : -14)];
    return crag((44 + (index % 3) * 12) / PIXELS, (34 + (index % 4) * 8) / PIXELS, 0.17, 900 + index, 8, 4).rotateZ(0.6 + (index % 5) * 0.14).translate(...at(x, y, 0.24 + part * 0.14 + ((index * 7) % 5) * 0.03));
  });
  const fingers = ([
    [[[232, 565, 0.42], [175, 610, 0.52], [140, 668, 0.62], [128, 704, 0.66], [152, 728, 0.7]], 24],
    [[[245, 578, 0.36], [200, 635, 0.5], [180, 700, 0.66], [188, 744, 0.74], [214, 768, 0.76]], 22],
    [[[260, 560, 0.3], [252, 640, 0.34], [238, 680, 0.34], [222, 722, 0.34], [232, 752, 0.3]], 17],
    [[[236, 552, 0.3], [184, 572, 0.3], [150, 612, 0.32], [132, 645, 0.36]], 16],
  ] as const).map(([points, width], index) => trunk(points.map(([x, y, z]) => at(x, y, z)), points.map((_, step) => width * (1 - (step / points.length) * 0.82)), 930 + index, { ridges: 5, splinters: 3 }));
  /* the comb of pale pegs */
  const pegs = Array.from({ length: 7 }, (_, index) => splinter(new Vector3(...at(262 + index * 10, 585 - index * 9, 0.42)), new Vector3(0.05, 1, 0.05), 0.05, 0.34 + (index % 3) * 0.05));
  const glow = ([[462, 285, 26, 11, 0.7], [444, 301, 22, 13, 0.8], [428, 318, 13, 15, 0], [421, 333, 12, 12, 0], [414, 350, 19, 17, 0.4], [397, 357, 17, 19, 0], [403, 372, 14, 12, 0]] as const)
    .map(([x, y, width, height, lean], index) => hearth(at(x, y, 0.34 + index * 0.012), width, height, lean, 1300 + index * 2));
  return collect(
    trunk([at(500, 250, -0.02), at(445, 300, 0.14), at(385, 372, 0.2)], [36, 40, 34], 910, { ridges: 10, splinters: 5, bark: "wood" }),
    trunk([at(392, 365, 0.2), at(338, 440, 0.24), at(285, 520, 0.32), at(240, 570, 0.38)], [40, 48, 42, 30], 911, { ridges: 12, splinters: 14 }),
    { old: chunks.filter((_, index) => index % 3), pale: [...chunks.filter((_, index) => index % 3 === 0), ...pegs] },
    ...glow,
    ...fingers,
    twig([at(418, 270, 0.2), at(385, 262, 0.22), at(362, 240, 0.2), at(342, 218, 0.18)], 0.024, 950),
  );
}

/** The left arm, with the shield of crystal on its forearm */
function shield(): Pieces {
  const slabs: [from: Point, to: Point, width: number][] = [
    [at(850, 420, 0.3), at(872, 330, 0.34), 74], [at(880, 430, 0.34), at(930, 345, 0.3), 58], [at(852, 440, 0.34), at(935, 700, 0.42), 96], [at(905, 420, 0.3), at(975, 640, 0.3), 86],
    [at(880, 560, 0.26), at(985, 752, 0.32), 72], [at(838, 470, 0.32), at(880, 640, 0.4), 58], [at(910, 390, 0.16), at(1000, 505, 0.14), 56],
  ];
  return collect(
    trunk([at(690, 255, -0.02), at(770, 278, 0.08), at(852, 338, 0.16)], [42, 44, 38], 960, { ridges: 10, splinters: 6, bark: "wood" }),
    trunk([at(850, 335, 0.16), at(895, 430, 0.2), at(930, 550, 0.24), at(965, 690, 0.28)], [46, 60, 52, 16], 961, { ridges: 14, splinters: 16 }),
    trunk([at(835, 370, 0.3), at(848, 470, 0.36), at(900, 560, 0.38)], [24, 34, 16], 962, { ridges: 7, splinters: 7 }),
    ...slabs.map(([from, to, width], index) => wedge(from, to, width, 965 + index)),
    ...[0, 1, 2, 3].map((index) => trunk([at(884 + index * 24, 372 + index * 18, 0.38), at(922 + index * 20, 540 + index * 12, 0.42), at(962 + index * 7, 718 - index * 10, 0.36)], [13, 17, 3], 990 + index, { ridges: 3, splinters: 2, bark: "pale" })),
    {
      crystal: [
        ...crystals(at(912, 338, 0.46), at(968, 700, 0.44), 88, 34, 975),
        ...Array.from({ length: 16 }, (_, index) => shard(0.05, 0.22 + (index % 4) * 0.04, 0.05, 4).rotateZ(-0.35).translate(...at(898 + (index % 8) * 11, 385 + Math.floor(index / 8) * 26 - (index % 8) * 6, 0.56))),
      ],
    },
  );
}

/** A leg of the front pair or the back pair: a slab from the hip to a knee near the ground, and from there logs to a foot like a stump */
function leg(side: 1 | -1, isFront: boolean): Pieces {
  const p = sided(side);
  const seed = 1000 + (side > 0 ? 100 : 0) + (isFront ? 0 : 50);
  if (!isFront) {
    return collect(
      trunk([p(570, 470, -0.2), p(505, 420, -0.45), p(430, 395, -0.65)], [42, 46, 34], seed, { ridges: 9, splinters: 8 }),
      trunk([p(435, 390, -0.66), p(385, 520, -0.85), p(330, 640, -1)], [42, 36, 30], seed + 1, { ridges: 9, splinters: 7 }),
      trunk([p(345, 590, -0.98), p(312, 690, -1.06), p(318, 802, -1.1)], [38, 36, 22], seed + 2, { ridges: 8, splinters: 5, bark: "wood" }),
      wedge(p(440, 420, -0.66), p(398, 335, -0.8), 48, seed + 3),
    );
  }
  return collect(
    trunk([p(565, 485, 0.02), p(522, 462, 0.18), p(478, 460, 0.3)], [34, 40, 36], seed, { ridges: 8, splinters: 5, bark: "wood" }),
    /* the tall broken slab of the thigh */
    trunk([p(468, 440, 0.3), p(496, 540, 0.38), p(510, 650, 0.46)], [46, 40, 26], seed + 1, { ridges: 12, splinters: 9, flat: 0.55 }),
    wedge(p(480, 500, 0.28), p(432, 345, 0.24), 70, seed + 2),
    wedge(p(495, 505, 0.34), p(500, 372, 0.4), 52, seed + 3),
    wedge(p(470, 510, 0.3), p(392, 408, 0.32), 46, seed + 4),
    /* the logs that lie across to the foot */
    trunk([p(530, 648, 0.44), p(440, 640, 0.6), p(352, 668, 0.66)], [20, 25, 22], seed + 5, { ridges: 7, splinters: 5 }),
    trunk([p(512, 690, 0.4), p(445, 668, 0.54), p(360, 700, 0.6)], [15, 19, 17], seed + 6, { ridges: 6, splinters: 4 }),
    /* the foot and its splinters that point up to the body */
    trunk([p(330, 645, 0.66), p(338, 715, 0.72), p(338, 802, 0.76)], [44, 40, 24], seed + 7, { ridges: 10, splinters: 4 }),
    wedge(p(332, 700, 0.74), p(416, 560, 0.72), 58, seed + 8),
    wedge(p(312, 690, 0.66), p(342, 575, 0.62), 42, seed + 9),
    wedge(p(352, 705, 0.74), p(282, 728, 0.82), 30, seed + 10),
    { fire: [ember(p(492, 468, 0.56), 16, 7, 0.4 * side, seed + 11)] },
    fungi(p(503, 540, 0.5), 0.62, seed + 12),
  );
}

/**
 * A front leg that is lifted high and brought down hard, 0.9 s after it started to rise. See src/encounters/greer.ts for when.
 * It comes on top of its crawling.
 */
const stomping = (side: 1 | -1): Motion => (part, { pose: { state } }) => {
  const since = state?.name === "stomp" ? state.since : Infinity;
  const lift = since < 0.65 ? Math.sin((since / 0.65) * (Math.PI / 2)) : since < 0.75 ? 1 : since < 0.9 ? 1 - ((since - 0.75) / 0.15) ** 2 : 0;
  part.rotation.x = -lift * 0.6;
  part.rotation.z += side * lift * 0.35;
};

/** Outward, drawn back (or across to the other side if it is negative) and raised to the front, in radians */
type Arm = [out: number, back: number, up: number];
/** Bent forward, turned to its left, and how far it goes down in meters */
type Chest = [lean: number, turn: number, down: number];
type Stance = [...right: Arm, ...left: Arm, ...chest: Chest];
/** When it has reached each stance, in seconds after the cast started. It stays in the last one until the cast ends. */
type Keys = [at: number, stance: Stance][];

const HANGING: Arm = [0, 0, 0];
const RESTING: Stance = [...HANGING, ...HANGING, 0, 0, 0];
const withBoth = (arm: Arm, ...chest: Chest): Stance => [...arm, ...arm, ...chest];
/* Where the hands are on the ground, the angles are measured so that they touch it. */
const PLANTED = withBoth([0.2, 0, 0.35], 0.3, 0, 0.4);
const CROUCHED = withBoth([0.13, 0, 0.7], 0.45, 0, 0.4);
const POUNDING = withBoth([0, 0, 0.6], 0.35, 0, 0.25);
const RAISED = withBoth([0.35, 0, 2.3], -0.15, 0, 0);
const SLAMMED: Stance = [0, 0, 0.6, ...HANGING, 0.35, 0.25, 0.25];

/** One arm is drawn back to its side and sweeps low over the ground to the other side. It is in front when it hits. */
function sweep(side: 1 | -1, hit: number): Keys {
  const stance = (out: number, back: number): Stance => [...(side < 0 ? [out, back, 0, ...HANGING] : [...HANGING, out, back, 0]) as [...Arm, ...Arm], 0, side * back * 0.3, 0];
  return [[hit - 0.4, stance(0.55, 0.8)], [hit + 0.15, stance(0.25, -1.6)], [hit + 0.35, stance(0.25, -1.65)], [hit + 1.3, RESTING]];
}

/** What Greer and its helpers do with their arms. The times are those of the log, where they are the same in every cast. */
const ACTS = new Map<number, Keys>();
const act = (skills: number[], keys: Keys): void => skills.forEach((skill) => void ACTS.set(skill, keys));
/* Sweep the Mold and Rake the Rot */
act([74804, 75070, 75210], sweep(-1, 2.3));
act([75036, 75195, 75286], sweep(1, 3.2));
/* Rot the World: it stays down until its defiance bar is broken. */
act([75287, 75425], [[1.6, withBoth([1.1, 0, 0.5], -0.2, 0, 0)], [2.2, withBoth([1.1, 0, 0.7], -0.22, 0, 0)], [3.2, CROUCHED]]);
/* Enfeebling Miasma */
act([74851, 75288, 75702, 75749, 75919, 75994], [[1.5, PLANTED], [6, PLANTED], [6.7, RESTING]]);
/* Eruption of Rot */
act([74976, 75037, 75182, 75414, 75532, 75607], [[1.9, PLANTED], [5.3, PLANTED], [6.1, RESTING]]);
/* Cage of Decay: the arrows come at 0, 2 and 4 s, but the cast ends before the last ones. */
act([74773, 74917, 75025, 75554, 75873], [[0.4, POUNDING], [0.7, POUNDING], [1.6, RAISED], [2, POUNDING], [2.4, POUNDING], [3.3, RAISED], [3.7, POUNDING]]);
/* Ripples of Rot: the left arm points ahead until the right one comes down. */
act([75123, 75332, 75456, 75519], [[0.7, [...HANGING, 0, 0, 1.3, 0, -0.15, 0]], [2.8, [...HANGING, 0, 0, 1.3, 0, -0.15, 0]], [3.5, [0.2, 0, 2.5, 0.1, 0, 0.6, -0.15, -0.3, 0]], [3.9, SLAMMED], [4.4, SLAMMED], [5.1, RESTING]]);
/* Rain of Spores */
act([74679, 75289], [[1.3, CROUCHED], [1.9, CROUCHED], [2.4, RAISED], [5.8, RAISED], [7, RESTING]]);
/* Blob of Blight: the blob appears under the right hand. */
act([74881, 75089, 75294], [[1.5, [0.3, 0.2, 2.4, ...HANGING, -0.15, -0.3, 0]], [1.9, [0.3, 0.2, 2.5, ...HANGING, -0.15, -0.3, 0]], [2.3, SLAMMED], [2.8, SLAMMED], [3.7, RESTING]]);

function stanceAt(keys: Keys, since: number): Stance {
  let [from, last]: [number, Stance] = [0, RESTING];
  for (const [at, stance] of keys) {
    if (since < at) {
      const part = MathUtils.smoothstep(since, from, at);
      return last.map((value, index) => value + (stance[index] - value) * part) as Stance;
    }
    [from, last] = [at, stance];
  }
  return last;
}

/** Keeps the stance of a body up to date. Where a cast starts, ends or is interrupted, it goes on from the stance that it has. */
function acting(now: Stance): Motion {
  const rest = [...RESTING];
  let [before, doing, done] = [0, 0, 0];
  return (_, { time, pose: { action } }) => {
    const keys = ACTS.get(action?.skill ?? 0);
    const [skill, since] = keys ? [action!.skill!, action!.since ?? 0] : [0, 0];
    const goal = keys ? stanceAt(keys, since) : RESTING;
    const fading = Math.exp((before - time) * 5);
    const isNew = skill !== doing || since < done;
    for (const index of now.keys()) {
      if (isNew) rest[index] = now[index] - goal[index];
      rest[index] *= fading;
      now[index] = goal[index] + rest[index];
    }
    [before, doing, done] = [time, skill, since];
  };
}
/** On top of how the arm sways */
const reaching = (side: 1 | -1, now: Stance): Motion => (part) => {
  const [out, back, up] = side < 0 ? now.slice(0, 3) : now.slice(3, 6);
  part.rotation.x -= up;
  part.rotation.y = side * back;
  part.rotation.z += side * out;
};
const bending = (now: Stance): Motion => (part) => {
  part.rotation.set(now[6], now[7], 0);
  part.position.y = -now[8];
};

/** Leaves out the general strike during these attacks, so that only the arms move and the legs stay on the ground. */
const unlessActing = (motion: Motion): Motion => (part, moment) => motion(part, ACTS.has(moment.pose.action?.skill ?? 0) ? { ...moment, strike: 0 } : moment);

export function greerTitan(scale: number): Sculpture {
  const grain = { grain: [1, 0.2, 1] as [number, number, number], depth: 2.6, contrast: 1.35 };
  const moss = { color: 0x46502a, amount: 0.34, size: 1.1 };
  const surfaces: Record<Surface, MeshStandardMaterial> = {
    wood: rough(0x3a3026, { emissive: 0x050403 }, grain),
    old: rough(0x574c3a, { roughness: 0.86, emissive: 0x070604 }, { ...grain, cover: moss }),
    pale: rough(0x746850, { roughness: 0.82, emissive: 0x090805 }, grain),
    crystal: smooth(0x4c342a, { roughness: 0.34, metalness: 0.4, emissive: 0x080504 }),
    fire: glowing(0xff7204, 1.45),
    core: glowing(0xffc814, 2.1),
    fungus: rough(0x8a5a86, { roughness: 0.6, emissive: 0x2c1230 }, { contrast: 0.3 }),
  };
  /* built at its place in the body, and then moved to its joint */
  const part = (joint: Point, motion: Motion | undefined, pieces: Pieces, origin: Point = [0, 0, 0]): Limb => ({
    at: [joint[0] - origin[0], joint[1] - origin[1], joint[2] - origin[2]],
    motion,
    shapes: (Object.entries(pieces) as [Surface, BufferGeometry[]][])
      .filter(([, shapes]) => shapes.length > 0)
      .map(([surface, shapes]) => [surfaces[surface], ...shapes.map((shape) => shape.translate(-joint[0], -joint[1], -joint[2]))]),
  });
  const legs = both((side) => [true, false].map((isFront): Limb => {
    const phase = (isFront ? 0 : Math.PI) + (side > 0 ? Math.PI : 0);
    const crawl = unlessActing(crawling(phase, side));
    const motion = isFront && side > 0 ? all(crawl, stomping(side)) : crawl;
    return part(sided(side)(560, 480, isFront ? 0 : -0.2), motion, leg(side, isFront));
  })).flat();

  const [purple, yellow] = [smooth(0x6a22a0, { emissive: 0x7a2ac0, emissiveIntensity: 0.55, roughness: 0.6 }), smooth(0xd8d020, { emissive: 0xd0c818, emissiveIntensity: 0.5, roughness: 0.6 })];
  /* the blight on the ground, like small flames of two colors */
  const blight = [purple, yellow].map((surface, kind): Limb => ({
    motion: waving("y", 0.12, 1.4, kind * 2),
    shapes: [[surface, ...around(kind ? 7 : 10, (angle, index) => pointTo(cone(0.025 + (index % 3) * 0.012, 0.11 + ((index * 5) % 4) * 0.045, 4), [Math.sin(index * 3) * 0.4, 1, Math.cos(index * 5) * 0.4]).translate(0.25 + ((index * 7) % 5) * 0.1, 0.045, 0).rotateY(angle + kind * 0.3))]],
  }));

  const { fixed, heart } = head();
  const [chest, right, left, neck] = [at(600, 450), at(500, 250), at(690, 255), at(596, 275, 0.2)];
  const now: Stance = [...RESTING];
  return new Sculpture({
    height: 3.6,
    limbs: [
      ...legs,
      ...blight,
      /* the floating moves a joint of its own, as that of the chest is at its place */
      {
        motion: all(floating(0, 0.022), acting(now)), shapes: [], limbs: [{
          ...part(chest, bending(now), collect(torso(), shoulders(), fixed)),
          limbs: [
            part(right, all(unlessActing(striking(-1, 0.9)), reaching(-1, now)), claw(), chest),
            part(left, all(unlessActing(striking(1, 0.9)), reaching(1, now)), shield(), chest),
            part(neck, unlessActing(nodding(0.22)), heart, chest),
          ],
        }],
      },
    ],
  }, scale);
}
