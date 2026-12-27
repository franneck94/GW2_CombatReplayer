/*
 * Decima: a spider of black rock around a core of lava, with crystals of magenta in it, a long horn on her right shoulder, a pincer on that
 * side and pale blocks of stone in her left hand. The places are traced from docs/bosses/real_pics/decima.png and are given in its pixels,
 * the depth in meters at the scale 1. The left side of the picture is the right side of Decima.
 */
import { Vector3, type BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, box, crag, shard, tube } from "../../figure/geometry.ts";
import { glowing, rough } from "../creature.ts";
import { both, crawling, floating, nodding, Sculpture, striking, type Motion } from "../sculpture.ts";
import { pointTo, type Point } from "./bones.ts";
import { collect, jointed, picture, type Pieces } from "./traced.ts";

/** Of the picture in one meter */
const PIXELS = 240;

const at = picture(PIXELS, 680, 690);

type Surface = "rock" | "worn" | "lava" | "hot" | "crystal" | "stone";

/** A piece of black rock from one place to another, thickest in the middle */
function lump(from: Point, to: Point, pixels: number, seed: number, surface: "rock" | "worn" = "rock"): Pieces<Surface> {
  const [start, end] = [new Vector3(...from), new Vector3(...to)];
  const along = end.clone().sub(start);
  const [radius, length] = [pixels / PIXELS, along.length()];
  const middle = start.clone().add(end).multiplyScalar(0.5);
  const shape = pointTo(crag(radius * 2, length, radius * 1.6, seed, 9, 4), along.normalize().toArray() as Point);
  return { [surface]: [shape.translate(middle.x, middle.y, middle.z)] };
}

/**
 * A limb of rocks along a line: lava shines in the gaps between them, and smaller splinters stick out of their sides.
 * The radii are pixels of the picture, one for each piece.
 */
function bone(points: Point[], radii: number[], seed: number): Pieces<Surface> {
  const random = createRandom(seed);
  const pieces = radii.map((radius, index): Pieces<Surface> => {
    const [start, end] = [new Vector3(...points[index]), new Vector3(...points[index + 1])];
    const along = end.clone().sub(start);
    const [from, to] = [start.clone().addScaledVector(along, 0.05), end.clone().addScaledVector(along, -0.05)];
    const chips = [0].map((chip) => {
      const place = start.clone().addScaledVector(along, 0.25 + random() * 0.5);
      const away = new Vector3(random() - 0.5, random() * 0.6, random() - 0.3).normalize();
      place.addScaledVector(away, (radius / PIXELS) * 0.7);
      return lump(place.toArray() as Point, place.clone().addScaledVector(away, (radius / PIXELS) * (0.8 + chip * 0.5)).toArray() as Point, radius * 0.38, seed + 20 + index * 2 + chip, "worn");
    });
    const isLast = index === radii.length - 1;
    const reach = isLast ? start.clone().addScaledVector(along, 0.55).toArray() as Point : points[index + 1];
    const tip: Pieces<Surface> = isLast ? { rock: [pointTo(shard((radius / PIXELS) * 1.5, along.length() * 0.6, (radius / PIXELS) * 1.1, 5), along.clone().normalize().toArray() as Point).translate(...start.clone().addScaledVector(along, 0.78).toArray() as Point)] } : {};
    return collect(lump(from.toArray() as Point, to.toArray() as Point, radius, seed + index), ...chips, tip, {
      lava: [tube([points[index], reach], [(radius / PIXELS) * 0.48, (radius / PIXELS) * 0.48], 6)],
      hot: [ball((radius / PIXELS) * 0.44, 1).translate(...points[index])],
    });
  });
  return collect(...pieces);
}

/** A crystal that points from a place of the picture in a direction */
const gem = (place: Point, direction: Point, size: number) => pointTo(shard(size * 0.5, size, size * 0.4, 4), direction).translate(...place);

/** The pale blocks that she carries, set up in a slant like the pipes of an organ */
function blocks(from: Point, to: Point, seed: number): BufferGeometry[] {
  const random = createRandom(seed);
  const [start, end] = [new Vector3(...from), new Vector3(...to)];
  const lean = Math.atan2(end.y - start.y, end.x - start.x);
  return Array.from({ length: 26 }, (_, index) => {
    const part = index / 25;
    const place = start.clone().lerp(end, part * 0.85);
    const [length, width] = [0.34 + random() * 0.3, 0.09 + random() * 0.07];
    return box(length, width, width)
      .rotateX(random() * 1.2)
      .rotateZ(lean + (random() - 0.5) * 0.22)
      .translate(place.x + (random() - 0.5) * 0.14, place.y + (random() - 0.5) * 0.34 * (1 - part * 0.6), place.z + (random() - 0.5) * 0.36 * (1 - part * 0.6));
  });
}

export function decima(scale: number): Sculpture {
  const surfaces = {
    rock: rough(0x44464f, { roughness: 0.4, metalness: 0.3 }, { contrast: 1.3, depth: 1.4 }),
    worn: rough(0x666874, { roughness: 0.5, metalness: 0.2 }, { contrast: 1.2, depth: 1.3 }),
    lava: rough(0xff8a08, { emissive: 0xf06000, emissiveIntensity: 0.85, roughness: 0.4 }, { contrast: 1.3 }),
    hot: glowing(0xffb818, 1.1),
    crystal: rough(0xc024a8, { emissive: 0xa0108c, emissiveIntensity: 0.8, roughness: 0.2, metalness: 0.3 }),
    stone: rough(0xc4a883, { roughness: 0.85 }, { depth: 1.1 }),
  };
  const limb = jointed<Surface>(surfaces);

  /* the four legs that she walks on: two in front of her and two wide at her sides */
  const inner = both((side) => {
    const hip = at(680 + side * 40, 430, 0.15);
    const pieces = bone([hip, at(680 + side * 150, 455, 0.65), at(680 + side * 215, 545, 0.95), at(680 + side * 255, 690, 1.05)], [52, 46, 40], 700 + side);
    return limb(hip, crawling(side > 0 ? 0 : Math.PI, side), pieces);
  });
  const rightOuter = [at(560, 390, 0.1), at(345, 355, 0.65), at(250, 450, 0.95), at(262, 690, 1)];
  const leftOuter = [at(790, 390, 0), at(985, 385, 0.45), at(1110, 505, 0.65), at(1150, 690, 0.7)];
  const outer = [
    limb(rightOuter[0], crawling(Math.PI, -1), bone(rightOuter, [62, 70, 78], 720)),
    limb(leftOuter[0], crawling(0, 1), bone(leftOuter, [42, 46, 66], 730)),
  ];
  const rear = both((side) => {
    const hip = at(680 + side * 30, 400, -0.35);
    return limb(hip, crawling(side > 0 ? Math.PI / 2 : -Math.PI / 2, side), bone([hip, at(680 + side * 280, 300, -0.85), at(680 + side * 400, 690, -1.1)], [46, 44], 740 + side));
  });

  /* the pincer on her right side, with two forked claws */
  const pincer = limb(at(585, 285, 0.1), striking(-1, 0.9), collect(
    bone([at(585, 285, 0.1), at(430, 320, 0.3), at(275, 335, 0.55)], [58, 50], 750),
    bone([at(275, 335, 0.55), at(185, 285, 0.65), at(140, 200, 0.7)], [38, 30], 753),
    lump(at(100, 205, 0.7), at(270, 118, 0.7), 36, 756),
    bone([at(195, 315, 0.6), at(245, 265, 0.75), at(330, 222, 0.85)], [24, 24], 758),
  ));

  /* her left arm holds the blocks in a cup of rock */
  const carrier = limb(at(785, 240, 0.05), striking(1, 0.9), collect(
    bone([at(785, 240, 0.05), at(855, 335, 0.25), at(925, 315, 0.45)], [60, 58], 760),
    lump(at(860, 265, 0.5), at(1010, 335, 0.5), 52, 763),
    lump(at(960, 320, 0.45), at(1165, 245, 0.35), 50, 764),
    lump(at(850, 290, 0.55), at(880, 150, 0.45), 40, 765),
    lump(at(870, 190, 0.1), at(990, 130, 0), 34, 766, "worn"),
    lump(at(1000, 300, 0.7), at(1075, 235, 0.65), 28, 767, "worn"),
    { stone: blocks(at(925, 235, 0.35), at(1240, 90, 0.3), 768) },
  ));

  const head = limb(at(700, 190, 0.45), nodding(0.3), collect(
    lump(at(700, 250, 0.55), at(705, 130, 0.45), 52, 770),
    lump(at(700, 165, 0.45), at(728, 50, 0.35), 34, 771),
    ...[-1, 1].flatMap((side) => [
      lump(at(700 + side * 30, 190, 0.6), at(700 + side * 82, 105, 0.45), 24, 772 + side, "worn"),
      lump(at(700 + side * 28, 215, 0.7), at(700 + side * 75, 165, 0.6), 17, 774 + side),
    ]),
    lump(at(712, 245, 0.75), at(722, 200, 0.75), 22, 776, "worn"),
    {
      crystal: [gem(at(678, 200, 0.82), [-0.5, 0.6, 0.7], 0.18), gem(at(725, 198, 0.82), [0.5, 0.6, 0.7], 0.18)],
      hot: both((side) => ball(0.035, 1).translate(...at(703 + side * 26, 205, 0.82))),
    },
  ));

  /* the core of lava with its crystals, and the rocks that lie around it */
  const core: Pieces<Surface> = {
    lava: [
      tube([at(670, 190, 0), at(690, 270, 0.1), at(705, 390, 0.1), at(680, 500, 0.15)], [0.34, 0.48, 0.33, 0.14], 10),
      tube([at(600, 215, 0.1), at(690, 260, 0.25), at(775, 225, 0.05)], [0.17, 0.26, 0.17], 8),
    ],
    hot: [[645, 250, 0.45], [735, 300, 0.48], [665, 340, 0.47], [715, 420, 0.42]].map(([x, y, z]) => ball(0.085, 1).scale(0.8, 1.4, 0.7).translate(...at(x, y, z))),
    crystal: ([
      [590, 225, 0.4, -0.7, 0.6], [625, 212, 0.44, -0.3, 0.9], [650, 262, 0.52, -0.3, 0.5], [640, 305, 0.5, -0.5, 0.1], [712, 270, 0.56, 0.2, 0.4], [728, 325, 0.52, 0.5, -0.2],
      [690, 355, 0.53, 0, -0.3], [750, 248, 0.45, 0.8, 0.5], [665, 420, 0.46, -0.4, -0.2], [705, 470, 0.4, 0.2, -0.7],
    ] as const).map(([x, y, z, outward, upward], index) => gem(at(x, y, z), [outward, upward, 0.75], 0.2 + (index % 3) * 0.05)),
  };
  const shell = collect(
    core,
    /* the horn that reaches far out over her right shoulder */
    { rock: [tube([at(640, 200, -0.2), at(545, 170, -0.25), at(430, 135, -0.25), at(322, 68, -0.2)], [0.3, 0.24, 0.16, 0.02], 7)] },
    lump(at(620, 210, -0.1), at(480, 140, -0.2), 46, 780, "worn"),
    { stone: Array.from({ length: 11 }, (_, index) => pointTo(box(0.11, 0.3 + (index % 3) * 0.1, 0.11), [-0.75 + (index % 4) * 0.12, 0.75, ((index % 3) - 1) * 0.3]).translate(...at(575 + index * 9, 155 - Math.sin(index * 0.6) * 22, -0.05 + (index % 2) * 0.14))) },
    lump(at(690, 130, -0.2), at(770, 85, -0.3), 46, 781),
    lump(at(760, 190, -0.1), at(830, 270, 0), 52, 782),
    lump(at(560, 245, 0.3), at(505, 340, 0.3), 42, 783),
    lump(at(625, 265, 0.55), at(668, 310, 0.62), 22, 784),
    lump(at(765, 275, 0.45), at(728, 395, 0.55), 36, 785),
    lump(at(610, 345, 0.45), at(668, 400, 0.55), 30, 786, "worn"),
    lump(at(640, 420, 0.45), at(600, 505, 0.5), 38, 787),
    lump(at(735, 410, 0.45), at(775, 500, 0.5), 38, 788),
    lump(at(668, 470, 0.45), at(700, 545, 0.45), 30, 789),
    lump(at(600, 180, -0.45), at(720, 380, -0.45), 95, 790),
    lump(at(760, 180, -0.4), at(690, 430, -0.4), 85, 791, "worn"),
    lump(at(645, 140, 0), at(685, 230, -0.2), 40, 792),
    /* a crest of splinters on her back */
    { rock: [0, 1, 2, 3, 4].map((index) => pointTo(shard(0.22, 0.5 - index * 0.05, 0.16, 4), [0.3 - index * 0.2, 0.8, -0.6]).translate(...at(770 - index * 45, 130 + index * 8, -0.4))) },
  );

  const body = limb([0, 0, 0], floating(0, 0.025) as Motion, shell);
  body.limbs = [pincer, carrier, head];
  return new Sculpture({ height: 2.75, limbs: [...rear, ...inner, ...outer, body] }, scale);
}
