/* Gorseval, after docs/bosses/real_pics/Gorseval.png: a huge ivory crest with two lobes over a bulbous skull and a long tongue,
 * very long arms with high elbows that are planted far apart, short bent legs with webbed feet, all of it of dark glossy cords
 * with blue light in them, ringed tails that curl, and blue fire around him */
import { BufferGeometry, Float32BufferAttribute } from "three";
import { ball, cone, tube } from "../../figure/geometry.ts";
import { createRandom } from "../../arena/random.ts";
import { glowing, rough, smooth } from "../creature.ts";
import { all, both, nodding, Sculpture, stepping, striking, waving, type Limb, type Moment, type Motion } from "../sculpture.ts";

type Point = [x: number, y: number, z: number];

/** The joint of the head. The crest and the face are measured from the front of the picture, in the frame of the whole body. */
const HEAD: Point = [0, 1.88, 0.52];
/** The outline of the right half of the crest, from its foot to the notch in the middle of its top */
const CREST: [x: number, y: number][] = [[0.11, 1.9], [0.25, 1.98], [0.42, 2.06], [0.56, 2.19], [0.62, 2.29], [0.59, 2.4], [0.48, 2.55], [0.43, 2.7], [0.36, 2.82], [0.25, 2.88], [0.13, 2.86], [0.085, 2.76], [0.12, 2.62], [0.075, 2.5], [0, 2.42]];
/** From where the crest spreads */
const ROOT: [x: number, y: number] = [0, 1.92];

/** A place on the crest: how far from its root towards a place of its outline. It is bent back, and ridged like a fan. */
function onCrest([x, y]: readonly [number, number], part: number, lift = 0): Point {
  const [px, py] = [ROOT[0] + (x - ROOT[0]) * part, ROOT[1] + (y - ROOT[1]) * part];
  const angle = Math.atan2(x - ROOT[0], y - ROOT[1]);
  const z = 0.6 - part * part * 0.3 - (px * px) * 0.28 + Math.cos(angle * 17) * 0.022 * Math.sin(part * Math.PI * 0.8) + Math.sin(part * Math.PI) * 0.05;
  return [px - HEAD[0], py - HEAD[1], z + lift - HEAD[2]];
}

/** The whole outline, from the foot on one side over the top to the other side, with places in between */
const outline: [number, number][] = [...CREST, ...CREST.slice(0, -1).reverse().map(([x, y]): [number, number] => [-x, y])].flatMap(([x, y], index, all) => {
  const next = all[index + 1];
  return next ? [0, 1, 2].map((step): [number, number] => [x + (next[0] - x) * (step / 3), y + (next[1] - y) * (step / 3)]) : [[x, y]];
});

function shell(lift: number): BufferGeometry {
  const rows = 10;
  const positions: number[] = [];
  for (let column = 0; column < outline.length - 1; column++) {
    for (let row = 0; row < rows; row++) {
      const [a, b] = [onCrest(outline[column], row / rows, lift), onCrest(outline[column + 1], row / rows, lift)];
      const [c, d] = [onCrest(outline[column + 1], (row + 1) / rows, lift), onCrest(outline[column], (row + 1) / rows, lift)];
      positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  const geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(positions, 3)).setAttribute("uv", new Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
  geometry.computeVertexNormals();
  return geometry;
}

/** A dark furrow on the crest, from near its root to near its edge, between two places of its outline */
function furrow(side: number, x: number, y: number, from: number, to: number, width: number, lift: number): BufferGeometry {
  const parts = [0, 0.3, 0.65, 1].map((part) => from + (to - from) * part);
  return tube(parts.map((part) => onCrest([x * side, y], part, lift)), [width * 0.25, width, width * 0.8, width * 0.1], 6);
}
/** Where the furrows lead to, how far they reach, and how wide they are */
const FURROWS: [x: number, y: number, from: number, to: number, width: number][] = [
  [0.001, 2.42, 0.38, 0.98, 0.016],
  [0.2, 2.86, 0.4, 0.86, 0.035],
  [0.45, 2.66, 0.36, 0.82, 0.032],
  [0.58, 2.4, 0.42, 0.86, 0.024],
  [0.55, 2.18, 0.5, 0.86, 0.015],
];

/** Bones on a string, thick and thin in turns, thinner towards the end */
function ringed(places: Point[], thick: number): BufferGeometry[] {
  const count = 8;
  const line: Point[] = [];
  for (let index = 0; index < places.length - 1; index++) {
    for (let step = 0; step < count; step++) line.push(places[index].map((value, axis) => value + (places[index + 1][axis] - value) * (step / count)) as Point);
  }
  line.push(places[places.length - 1]);
  return [tube(line, line.map((_, index) => (index % 2 ? 0.62 : 1) * thick * (1 - (index / line.length) * 0.65)), 8)];
}

/** Cords that wind around each other along a line. Together they are about as thick as the line. */
function cords(line: Point[], thick: number[], phase: number, count = 4): BufferGeometry[] {
  return Array.from({ length: count }, (_, cord) => {
    const points = line.map(([x, y, z], index): Point => {
      const [angle, away] = [phase + (cord * Math.PI * 2) / count + index * 0.95, thick[index] * 0.6];
      return [x + Math.cos(angle) * away, y + Math.sin(angle) * away * 0.6, z + Math.sin(angle) * away * 0.9];
    });
    return tube(points, thick.map((radius) => radius * (0.52 + (cord % 2) * 0.1)), 8);
  });
}

/** A horn of dark wood that bends from where it grows to its point */
const thorn = (from: Point, bend: Point, tip: Point, thick: number) => tube([from, bend, tip], [thick, thick * 0.6, thick * 0.06], 6);

/** Light under the skin: a smooth streak that winds along a part of a limb. The angle says at which side of it it starts. */
function streak(line: Point[], radii: number[], angle: number, from: number, to: number, thick: number): BufferGeometry {
  const count = 14;
  const points = Array.from({ length: count + 1 }, (_, step): Point => {
    const along = (from + (to - from) * (step / count)) * (line.length - 1);
    const index = Math.min(line.length - 2, Math.floor(along));
    const part = along - index;
    const [x, y, z] = line[index].map((value, axis) => value + (line[index + 1][axis] - value) * part);
    const out = (radii[index] + (radii[index + 1] - radii[index]) * part) * 1.1;
    const turn = angle + along * 0.7 + Math.sin(along * 4.3 + angle * 3) * 0.3;
    return [x + Math.sin(turn) * out, y, z + Math.cos(turn) * out];
  });
  return tube(points, points.map((_, step) => thick * (0.15 + Math.sin((step / count) * Math.PI) * 0.85)), 5);
}
/** Several streaks of different lengths around a limb */
const streaks = (line: Point[], radii: number[], places: [angle: number, from: number, to: number][], thick: number, side: number) =>
  places.map(([angle, from, to]) => streak(line, radii, angle * side, from, to, thick));

/** Ghastly Rampage. While his defiance bar is up, he stamps on the ground. */
const RAMPAGE = 31834;
/** For each leg, in a second */
const STAMPS = 1.5;

/** 1 while he stamps, with a soft start and end */
function rampaging({ pose }: Moment): number {
  const { action } = pose;
  return action?.skill === RAMPAGE ? Math.max(0, Math.min(1, action.progress * 8, (1 - action.progress) * 8)) : 0;
}

/** How high a limb is, from 0 on the ground to 1. It rises slowly and slams down. `phase` says which half of the beat it has. */
function stamp(moment: Moment, phase: number): number {
  const beat = (moment.time * STAMPS + phase) % 1;
  const height = beat < 0.7 ? Math.sin((beat / 0.7) * (Math.PI / 2)) : beat < 0.85 ? 1 - ((beat - 0.7) / 0.15) ** 2 : 0;
  return height * rampaging(moment);
}

/* A leg and the arm across from it go together. */
const stampingLeg = (side: 1 | -1): Motion => (part, moment) => {
  const height = stamp(moment, side > 0 ? 0 : 0.5);
  part.position.y = height * 0.3;
  part.rotation.x -= height * 0.6;
};
/** Instead of the strike of a skill */
const stampingArm = (side: 1 | -1): Motion => (part, moment) => {
  const height = stamp(moment, side > 0 ? 0.5 : 0);
  if (rampaging(moment) === 0) return;
  part.rotation.x = -height * 0.6;
  part.rotation.z += side * height * 0.25;
};
/** The body drops a bit each time that a foot lands, and otherwise breathes. */
const shaking: Motion = (part, moment) => {
  const sinceLanding = ((moment.time * STAMPS + 0.15) % 0.5) / 0.5;
  part.position.y = -0.08 * Math.max(0, 1 - sinceLanding * 3) * rampaging(moment) + Math.sin(moment.time * 1.4) * 0.012;
};

export function gorseval(scale: number): Sculpture {
  const random = createRandom(12);
  /* dark and glossy, so that the light of the arena draws the cords */
  const hide = rough(0x2b3247, { roughness: 0.32, metalness: 0.5 }, { contrast: 1.1, grain: [0.6, 0.3, 0.6] });
  const sinew = rough(0x586177, { roughness: 0.4, metalness: 0.4 }, { contrast: 0.9 });
  const [sap, blaze] = [glowing(0x1878e8, 1.25), glowing(0x52c4ff, 1.5)];
  const [bone, horn] = [rough(0xd6c39c, {}, { contrast: 0.9, grain: [2, 0.6, 1] }), rough(0x8c734e, {}, { contrast: 1 })];
  const ringedBone = rough(0x9a907a, { roughness: 0.6 }, { contrast: 0.8 });
  const [hole, groove] = [rough(0x0d1224), glowing(0x123a86, 0.9)];
  const [gum, tongue, tooth] = [smooth(0x7a3450, { roughness: 0.5 }), smooth(0xa23a5c, { roughness: 0.35 }), smooth(0xe8dcc0, { roughness: 0.4 })];

  const arms = both((side): Limb => {
    /* from the shoulder out to the high elbow, and down to the wrist far out and in front */
    const line: Point[] = [[0, 0, 0], [side * 0.38, 0.1, -0.02], [side * 0.72, 0.0, -0.04], [side * 0.9, -0.3, 0.08], [side * 1.1, -0.86, 0.34], [side * 1.24, -1.4, 0.58]];
    const thick = [0.24, 0.21, 0.2, 0.15, 0.11, 0.12];
    const wrist: Point = [side * 1.24, -1.4, 0.58];
    const palm: Point = [side * 1.3, -1.55, 0.72];
    const fingers = [-1.15, -0.45, 0.2, 0.85].map((turn) => {
      const [x, z] = [Math.sin(turn) * side, Math.cos(turn)];
      const at = (away: number, up: number): Point => [palm[0] + x * away, palm[1] + up, palm[2] + z * away];
      return tube([wrist, at(0.17, -0.01), at(0.35, -0.03), at(0.48, -0.1)], [0.085, 0.065, 0.05, 0.006], 7);
    });
    return {
      at: [side * 0.34, 1.64, 0.06], motion: all(striking(side, 0.6), stampingArm(side)),
      shapes: [
        [
          hide, tube(line, thick.map((radius) => radius * 0.72), 12), ...cords(line, thick, side * 1.3), ...fingers,
          ball(0.19, 2).scale(1.1, 0.8, 1).translate(side * 0.72, 0, -0.04), ball(0.13, 1).scale(1.2, 0.7, 1.2).translate(...palm),
          /* prongs that rise from the wrist, the elbow and the shoulder */
          thorn(wrist, [side * 1.42, -1.14, 0.52], [side * 1.4, -0.82, 0.6], 0.075),
          thorn([side * 1.2, -1.3, 0.5], [side * 1.0, -1.06, 0.46], [side * 1.04, -0.82, 0.54], 0.055),
          thorn([side * 0.72, 0.06, -0.06], [side * 0.98, 0.34, -0.14], [side * 1.04, 0.62, -0.04], 0.09),
          thorn([side * 0.82, -0.08, -0.04], [side * 1.1, 0.02, -0.16], [side * 1.3, 0.26, -0.18], 0.07),
          thorn([side * 0.42, 0.16, -0.06], [side * 0.46, 0.46, -0.14], [side * 0.68, 0.66, -0.12], 0.075),
          thorn([side * 0.24, 0.12, -0.08], [side * 0.16, 0.44, -0.2], [side * 0.3, 0.6, -0.22], 0.06),
          thorn([side * 1.02, -0.66, 0.24], [side * 1.26, -0.56, 0.18], [side * 1.36, -0.34, 0.2], 0.05),
        ],
        [sinew, ...cords(line, thick.map((radius) => radius * 0.82), side * 1.3 + 0.8, 3)],
        [sap, ...streaks(line, thick, [[-1.3, 0.05, 0.55], [-0.2, 0.3, 0.95], [0.9, 0.1, 0.5], [0.5, 0.55, 1], [2.2, 0.2, 0.8], [-2.3, 0.4, 0.9]], 0.022, side)],
        [blaze, ...streaks(line, thick, [[0.25, 0.08, 0.45], [-0.7, 0.6, 0.98], [1.5, 0.45, 0.75]], 0.012, side)],
        /* a ringed tail that hangs from behind the arm and curls up at its end */
        [ringedBone, ...ringed([[side * 0.5, 0.05, -0.16], [side * 0.92, -0.2, -0.3], [side * 1.2, -0.7, -0.2], [side * 1.42, -1.14, 0.1], [side * 1.6, -1.18, 0.3], [side * 1.68, -0.98, 0.36]], 0.075)],
      ],
    };
  });

  const legs = both((side): Limb => {
    /* bent like those of a frog: the knee out and forward, the ankle back */
    const line: Point[] = [[0, 0, 0], [side * 0.2, -0.14, 0.14], [side * 0.3, -0.36, 0.22], [side * 0.29, -0.56, 0.04], [side * 0.32, -0.72, -0.06], [side * 0.4, -0.86, 0.1]];
    const thick = [0.19, 0.17, 0.13, 0.09, 0.08, 0.1];
    const ankle: Point = [side * 0.4, -0.86, 0.1];
    /* broad webbed feet with many toes */
    const toes = [-0.95, -0.45, 0.02, 0.5, 1.0].map((turn) => {
      const [x, z] = [Math.sin(turn + side * 0.25), Math.cos(turn + side * 0.25)];
      const at = (away: number, y: number): Point => [ankle[0] + x * away, y, ankle[2] + z * away];
      return tube([ankle, at(0.16, -0.91), at(0.29, -0.93), at(0.36, -0.95)], [0.095, 0.058, 0.048, 0.01], 7);
    });
    return {
      at: [side * 0.2, 0.96, -0.14], motion: all(stepping(side > 0 ? 0 : 1, 0.3), stampingLeg(side)),
      shapes: [
        [hide, tube(line, thick.map((radius) => radius * 0.75), 12), ...cords(line, thick, side * 2.2), ...toes, ball(0.2, 2).scale(1.15, 0.22, 1.1).translate(ankle[0], -0.92, ankle[2] + 0.12),
          thorn([side * 0.3, -0.36, 0.22], [side * 0.5, -0.3, 0.26], [side * 0.56, -0.12, 0.2], 0.045), thorn([side * 0.3, -0.62, -0.04], [side * 0.3, -0.66, -0.26], [side * 0.34, -0.5, -0.36], 0.05)],
        [sinew, ...cords(line, thick.map((radius) => radius * 0.8), side * 2.2 + 0.9, 3)],
        [sap, ...streaks(line, thick, [[-0.6, 0, 0.6], [0.5, 0.35, 0.95], [1.8, 0.1, 0.55]], 0.018, side)],
      ],
    };
  });

  /* a narrow waist and a broad chest of cords */
  const trunk: Point[] = [[0, 0.86, -0.2], [0, 1.08, -0.12], [0, 1.32, -0.04], [0, 1.56, 0.04], [0, 1.74, 0.14], [0, 1.86, 0.34]];
  const girth = [0.21, 0.17, 0.26, 0.37, 0.27, 0.16];
  const ribs = both((side) => [0, 1, 2, 3].map((index) => {
    const y = 1.66 - index * 0.14;
    return tube([[side * 0.04, y - 0.1, 0.42 - index * 0.06], [side * (0.26 - index * 0.02), y - 0.02, 0.35 - index * 0.06], [side * (0.4 - index * 0.045), y + 0.08, 0.08 - index * 0.04], [side * 0.16, y + 0.14, -0.22 - index * 0.02]], [0.035, 0.055, 0.05, 0.02], 7);
  })).flat();
  const skirt = Array.from({ length: 11 }, (_, index) => {
    const [angle, length] = [index * 2.4, 0.16 + random() * 0.2];
    const [x, z] = [Math.cos(angle) * 0.2, -0.16 + Math.sin(angle) * 0.18];
    return tube([[x * 0.6, 0.98, z], [x, 0.86, z], [x * 1.15, 0.84 - length, z + 0.04]], [0.07, 0.05, 0.006], 6);
  });
  /* the branches that stick out around his head, hooked at their ends */
  const branches = both((side) => [
    tube([[side * 0.2, 1.7, -0.14], [side * 0.56, 2.0, -0.26], [side * 0.86, 2.08, -0.24], [side * 0.96, 1.94, -0.2], [side * 0.86, 1.86, -0.18]], [0.085, 0.06, 0.042, 0.026, 0.008], 7),
    tube([[side * 0.16, 1.76, -0.18], [side * 0.34, 2.12, -0.34], [side * 0.56, 2.3, -0.36], [side * 0.74, 2.26, -0.34]], [0.075, 0.055, 0.035, 0.008], 7),
    thorn([side * 0.3, 1.62, -0.2], [side * 0.72, 1.82, -0.42], [side * 1.12, 2.02, -0.4], 0.07),
    thorn([side * 0.22, 1.44, -0.24], [side * 0.56, 1.44, -0.52], [side * 0.82, 1.22, -0.56], 0.065),
  ]).flat();

  /* ringed tails that rise from his back, and curl */
  const tails = ([
    [1, [[0.1, 0, -0.1], [0.5, 0.34, -0.3], [0.86, 0.64, -0.26], [1.06, 0.7, -0.14], [1.14, 0.54, -0.06], [1.02, 0.46, -0.04]], 0.09, "z"],
    [-1, [[-0.1, 0, -0.1], [-0.42, 0.44, -0.34], [-0.62, 0.72, -0.3], [-0.84, 0.72, -0.2], [-0.86, 0.56, -0.14], [-0.74, 0.54, -0.12]], 0.085, "z"],
    [-1, [[-0.14, -0.2, 0], [-0.62, 0.1, -0.2], [-0.8, -0.18, 0.02], [-0.7, -0.5, 0.2], [-0.46, -0.66, 0.28], [-0.34, -0.82, 0.26]], 0.075, "x"],
  ] as [number, Point[], number, "x" | "z"][]).map(([, places, thick, axis], index): Limb => ({
    at: [0, 1.56, -0.22], motion: waving(axis, 0.07, 0.8 + index * 0.21, index * 1.9),
    shapes: [[ringedBone, ...ringed(places, thick)]],
  }));

  return new Sculpture({
    height: 2.9,
    motion: shaking,
    limbs: [
      {
        shapes: [
          [hide, tube(trunk, girth.map((radius) => radius * 0.72), 14), ...cords(trunk, girth, 0.4, 6), ...ribs, ...skirt, ...branches,
            ...both((side) => ball(0.22, 2).scale(1, 0.85, 0.9).translate(side * 0.3, 1.64, 0.02)), ball(0.2, 2).scale(1.3, 0.8, 1).translate(0, 0.94, -0.16)],
          [sinew, ...cords(trunk, girth.map((radius) => radius * 0.86), 1.3, 4)],
          [sap, ...streaks(trunk, girth, [[-0.9, 0.1, 0.7], [-0.25, 0.3, 0.9], [0.3, 0.05, 0.55], [1.0, 0.35, 0.95], [2.6, 0.2, 0.8], [-2.6, 0.1, 0.7]], 0.018, 1)],
        ],
      },
      ...arms, ...legs, ...tails,
      {
        at: HEAD, motion: nodding(0.24),
        shapes: [
          [bone,
            shell(0), shell(-0.06),
            /* the skull: a bulb that gets narrow towards the mouth */
            ball(0.235, 3).scale(1, 1.02, 0.86).translate(0, 0.02, 0.12), ball(0.16, 2).scale(1, 0.82, 0.9).translate(0, -0.13, 0.16), ball(0.09, 2).scale(1.1, 0.7, 1).translate(0, -0.21, 0.2),
            ...both((side) => tube([[side * 0.06, 0.18, 0.28], [side * 0.22, 0.08, 0.2], [side * 0.3, 0.14, 0.04]], [0.02, 0.055, 0.015], 7)),
            ...both((side) => tube([[side * 0.09, -0.04, 0.3], [side * 0.2, -0.14, 0.22], [side * 0.34, -0.06, 0.02]], [0.012, 0.04, 0.01], 7)),
          ],
          [horn,
            tube(outline.map((place) => onCrest(place, 1, -0.02)), outline.map(() => 0.028), 7),
            ...both((side) => [[0.33, 2.82, 0.5, 0.96], [0.53, 2.53, 0.5, 0.95], [0.6, 2.23, 0.55, 0.94]].map(([x, y, from, to]) => furrow(side, x, y, from, to, 0.012, 0.022))).flat(),
          ],
          [groove, ...both((side) => FURROWS.map(([x, y, from, to, width]) => furrow(side, x, y, from, to, width, 0.012))).flat()],
          [blaze, ...both((side) => FURROWS.slice(0, 4).map(([x, y, from, to, width]) => furrow(side, x, y, from + 0.06, to - 0.06, width * 0.22, 0.022 + width * 0.9))).flat()],
          [hole,
            ...[0.08, 0.01, -0.06].map((y) => ball(0.017, 1).translate(0, y, 0.33 - Math.abs(y - 0.02) * 0.3)),
            ...both((side) => ball(0.04, 1).scale(1.4, 0.55, 0.6).rotateZ(side * 0.5).translate(side * 0.14, -0.08, 0.27)),
            ball(0.13, 2).scale(1.1, 0.75, 0.8).translate(0, -0.3, 0.14),
          ],
          /* frills of pink flesh beside the mouth */
          [gum,
            ...both((side) => [0, 1, 2, 3].map((index) => tube([[side * 0.07, -0.23 - index * 0.03, 0.18], [side * (0.18 + index * 0.012), -0.24 - index * 0.05, 0.2], [side * (0.26 - index * 0.02), -0.2 - index * 0.085, 0.13]], [0.045, 0.034, 0.006], 7))).flat(),
            tube([[-0.11, -0.24, 0.22], [0, -0.22, 0.29], [0.11, -0.24, 0.22]], [0.03, 0.035, 0.03], 7),
          ],
          [tooth,
            ...[-0.085, -0.052, -0.018, 0.018, 0.052, 0.085].map((x) => cone(0.016, 0.085, 5).rotateX(Math.PI).translate(x, -0.29, 0.3 - x * x * 7)),
            ...[-0.07, -0.035, 0, 0.035, 0.07].map((x) => cone(0.012, 0.055, 5).translate(x, -0.4, 0.23 - x * x * 6)),
          ],
          [sinew, ...both((side) => [0, 1, 2].map((index) => tube([[side * (0.08 + index * 0.05), -0.3, 0.1], [side * (0.14 + index * 0.08), -0.44 - index * 0.02, 0.14], [side * (0.1 + index * 0.09), -0.58 + index * 0.03, 0.18]], [0.035, 0.024, 0.006], 6))).flat()],
        ],
        limbs: [{
          at: [0, -0.31, 0.2], motion: waving("z", 0.09, 1.7),
          shapes: [[tongue, tube([[0, 0.02, -0.06], [0, -0.1, 0.1], [0.012, -0.28, 0.15], [-0.01, -0.46, 0.13], [0.008, -0.6, 0.17]], [0.06, 0.082, 0.064, 0.04, 0.006], 9)],
            [gum, tube([[0, -0.07, 0.165], [0.01, -0.26, 0.212], [-0.008, -0.45, 0.171]], [0.01, 0.014, 0.003], 5)]],
        }],
      },
      /* the blue fire behind him and along his arms */
      { shapes: [], flames: ([
        [-0.45, 1.3, -0.62, 1.25], [0.45, 1.3, -0.62, 1.25], [0, 0.6, -0.66, 1.2],
        [-1.05, 1.05, -0.42, 1.1], [1.05, 1.05, -0.42, 1.1], [-1.4, 0.45, -0.12, 0.95], [1.4, 0.45, -0.12, 0.95], [-1.55, 0.02, 0.2, 0.8], [1.55, 0.02, 0.2, 0.8],
      ] as const).map(([x, y, z, size], index) => ({ at: [x, y, z] as Point, width: size, height: size * 1.15, colors: [0x2aa8ff, 0x0a44d0] as [number, number], opacity: 0.4, speed: 0.5 + (index % 5) * 0.08 })) },
    ],
  }, scale);
}
