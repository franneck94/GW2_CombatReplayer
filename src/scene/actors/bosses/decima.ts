/*
 * Decima: a spider of black rock around a core of lava, with crystals of magenta in it, two long horns on her back, a pincer on her right side
 * and pale blocks of stone in her left hand. The places are traced from docs/bosses/real_pics/decima.png and are given in its pixels,
 * the depth in meters at the scale 1. The left side of the picture is the right side of Decima. The plates of rock and her back are after
 * docs/bosses/real_boss_models/decima.png.
 */
import { Matrix4, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { titanSize } from "../../../encounters/titan-size.ts";
import { createRandom, createSpaceNoise } from "../../arena/random.ts";
import { ball, box, crag, shard, tinted, tube, type Gradient } from "../../figure/geometry.ts";
import { burning, glowing, painted, rough } from "../creature.ts";
import { both, crawling, floating, nodding, Sculpture, striking, type Limb, type Motion } from "../sculpture.ts";
import { pointTo, type Point } from "./bones.ts";
import { collect, jointed, picture, type Pieces } from "./traced.ts";

/** Of the picture in one meter */
const PIXELS = 240;

const at = picture(PIXELS, 680, 690);

type Surface = "rock" | "worn" | "lava" | "hot" | "crystal" | "stone" | "shade";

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
 * A limb of lava that is covered with jagged plates of rock, so that it shines in the gaps between them. Splinters stick out of its joints.
 * The radii are pixels of the picture, one for each piece.
 */
function bone(points: Point[], radii: number[], seed: number): Pieces<Surface> {
  const random = createRandom(seed);
  const pieces = radii.map((pixels, segment): Pieces<Surface> => {
    const [start, end] = [new Vector3(...points[segment]), new Vector3(...points[segment + 1])];
    const along = end.clone().sub(start);
    const [radius, length] = [pixels / PIXELS, along.length()];
    const axis = along.clone().normalize();
    const across = new Vector3().crossVectors(axis, new Vector3(0, 0, 1)).normalize();
    const isLast = segment === radii.length - 1;
    const plates: Pieces<Surface> = { rock: [], worn: [] };
    /* two rings of plates around it, the second one turned by half a plate */
    [0.29, isLast ? 0.62 : 0.72].forEach((part, ring) => {
      for (let index = 0; index < 5; index++) {
        const out = across.clone().applyAxisAngle(axis, ((index + ring * 0.5) / 5) * Math.PI * 2 + random() * 0.3);
        const side = new Vector3().crossVectors(axis, out);
        const size = 0.85 + random() * 0.3;
        const thin = isLast && ring === 1 ? 0.75 : 1;
        const place = start.clone().addScaledVector(axis, length * (part + (random() - 0.5) * 0.1)).addScaledVector(out, radius * 0.62 * thin);
        const shape = crag(radius * 0.98 * size * thin, length * 0.47 * size, radius * 0.72 * thin, seed * 31 + segment * 17 + ring * 7 + index, 7, 3);
        plates[(index + ring + segment) % 4 === 0 ? "worn" : "rock"]!.push(shape.applyMatrix4(new Matrix4().makeBasis(side, axis, out).setPosition(place)));
      }
    });
    /* splinters that stand off and point back */
    const splinters = [0, 1].map(() => {
      const out = across.clone().applyAxisAngle(axis, random() * Math.PI * 2).add(new Vector3(0, 0.5, 0)).addScaledVector(axis, -0.6).normalize();
      const place = start.clone().addScaledVector(axis, length * (0.12 + random() * 0.5)).addScaledVector(out, radius * 0.75);
      return pointTo(shard(radius * 0.42, radius * 1.3, radius * 0.32, 4), out.toArray() as Point).translate(place.x, place.y, place.z);
    });
    const tip = isLast ? [pointTo(shard(radius * 1.1, length * 0.52, radius * 0.9, 5), axis.toArray() as Point).translate(...start.clone().addScaledVector(axis, length * 0.86).toArray() as Point)] : [];
    const reach = start.clone().addScaledVector(axis, length * (isLast ? 0.62 : 1)).toArray() as Point;
    return collect(plates, { rock: [...splinters, ...tip] }, {
      lava: [tube([points[segment], reach], [radius * 0.6, radius * (isLast ? 0.3 : 0.55)], 7)],
      hot: [ball(radius * 0.5, 1).translate(...points[segment])],
    });
  });
  return collect(...pieces);
}

/** A crystal that points from a place of the picture in a direction */
const gem = (place: Point, direction: Point, size: number) => pointTo(shard(size * 0.5, size, size * 0.4, 4), direction).translate(...place);

/** The pale blocks that she carries: a thick bundle of square sticks of two shades that gets thinner to its end */
function blocks(from: Point, to: Point, seed: number): Pieces<Surface> {
  const random = createRandom(seed);
  const [start, end] = [new Vector3(...from), new Vector3(...to)];
  const lean = Math.atan2(end.y - start.y, end.x - start.x);
  const up = new Vector3(-Math.sin(lean), Math.cos(lean), 0);
  const sticks = Array.from({ length: 46 }, (_, index) => {
    const part = index / 45;
    const [turn, out] = [index * 2.399963, Math.sqrt(random()) * 0.36 * (1 - part * 0.82)];
    const place = start.clone().lerp(end, part * 0.82 + random() * 0.1).addScaledVector(up, Math.sin(turn) * out).add(new Vector3(0, 0, Math.cos(turn) * out));
    const [length, width] = [0.18 + random() * 0.26, 0.085 + random() * 0.05];
    return box(length, width, width * (0.8 + random() * 0.5)).rotateX(random() * 0.7).rotateZ(lean + (random() - 0.5) * 0.16).translate(place.x, place.y, place.z);
  });
  return { stone: sticks.filter((_, index) => index % 3 !== 1), shade: sticks.filter((_, index) => index % 3 === 1) };
}

/** Jagged rocks in a ring around the foot of the bundle, which hold it like a cup */
function cup(from: Point, to: Point): Pieces<Surface> {
  const axis = new Vector3(...to).sub(new Vector3(...from)).normalize();
  const across = new Vector3().crossVectors(axis, new Vector3(0, 0, 1)).normalize();
  return {
    rock: Array.from({ length: 7 }, (_, index) => {
      const out = across.clone().applyAxisAngle(axis, (index / 7) * Math.PI * 2);
      const side = new Vector3().crossVectors(axis, out);
      const lean = axis.clone().addScaledVector(out, 0.3).normalize();
      const place = new Vector3(...from).addScaledVector(out, 0.39).addScaledVector(axis, 0.16);
      return crag(0.3, 0.62 + (index % 3) * 0.14, 0.16, 800 + index, 7, 3).applyMatrix4(new Matrix4().makeBasis(side, lean, new Vector3().crossVectors(side, lean)).setPosition(place));
    }),
  };
}

/** The back is a comb of small pointed plates with lava between them, and here and there a crystal */
function comb(): Pieces<Surface> {
  const plates: BufferGeometry[] = [];
  const gems: BufferGeometry[] = [];
  for (let row = 0; row < 8; row++) {
    for (let column = -3; column <= 3; column++) {
      const [x, y] = [690 + (column + (row % 2) * 0.5) * 42, 132 + row * 35];
      const away = Math.hypot((x - 690) / 130, (y - 255) / 165);
      if (away > 1) continue;
      const z = -0.82 + away ** 2 * 0.3;
      plates.push(shard(0.16, 0.22, 0.13, 4).translate(...at(x, y, z)));
      if ((row + column) % 3 === 0) gems.push(shard(0.06, 0.09, 0.05, 4).translate(...at(x + 21, y, z - 0.01)));
    }
  }
  return { rock: plates, crystal: gems, lava: [ball(1, 3).scale(0.42, 0.54, 0.13).translate(...at(690, 250, -0.55))] };
}

/** The picture shows the arms spread wide, in fights she carries them lower and in front of her. The side is 1 for her left arm and -1 for her right one. */
function turned(limb: Limb, side: number, down: number, forward: number): Limb {
  for (const [, ...shapes] of limb.shapes) for (const shape of shapes) shape.rotateZ(-side * down).rotateY(-side * forward);
  return limb;
}

/** Dark stone with lighter spots, as if it was broken off a moment ago */
const GRADIENTS: Partial<Record<Surface, Gradient>> = {
  rock: [[0.32, 0x14151b], [0.5, 0x2a2c37], [0.63, 0x434753], [0.78, 0x6c7284]],
  worn: [[0.32, 0x24262f], [0.5, 0x454956], [0.63, 0x5c6271], [0.78, 0x888fa0]],
};
const spots = createSpaceNoise(31, 8, 3);
const mottled = (surfaces: Record<Surface, MeshStandardMaterial>, limb: Limb): Limb => ({
  ...limb,
  limbs: limb.limbs?.map((child) => mottled(surfaces, child)),
  shapes: limb.shapes.map(([surface, ...geometries]) => {
    const gradient = surface === surfaces.rock ? GRADIENTS.rock : surface === surfaces.worn ? GRADIENTS.worn : undefined;
    return [surface, ...(gradient ? geometries.map((geometry) => tinted(geometry, (x, y, z) => [spots(x * 0.75, y * 0.75, z * 0.75), gradient])) : geometries)];
  }),
});

export function decima(scale: number): Sculpture {
  const surfaces = {
    rock: painted({ roughness: 0.52, metalness: 0.25 }, { contrast: 1.3, depth: 1.6 }),
    worn: painted({ roughness: 0.6, metalness: 0.18 }, { contrast: 1.2, depth: 1.5 }),
    lava: burning(0xea7200, 0x7a2002, 0.75, 0.8),
    hot: glowing(0xf09a10, 0.8),
    crystal: rough(0xc024a8, { emissive: 0xa0108c, emissiveIntensity: 0.8, roughness: 0.2, metalness: 0.3 }),
    stone: rough(0xc4a883, { roughness: 0.85 }, { depth: 1.1 }),
    shade: rough(0x977a5a, { roughness: 0.85 }, { depth: 1.1 }),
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
  const pincer = turned(limb(at(585, 285, 0.1), striking(-1, titanSize(0.4, 0.9)), collect(
    bone([at(585, 285, 0.1), at(430, 320, 0.3), at(275, 335, 0.55)], [58, 50], 750),
    bone([at(275, 335, 0.55), at(185, 285, 0.65), at(140, 200, 0.7)], [38, 30], 753),
    lump(at(100, 205, 0.7), at(270, 118, 0.7), 36, 756),
    bone([at(195, 315, 0.6), at(245, 265, 0.75), at(330, 222, 0.85)], [24, 24], 758),
  )), -1, titanSize(0.35, 0), titanSize(0.75, 0));

  /* her left arm holds the blocks in a cup of rock */
  const carrier = turned(limb(at(785, 240, 0.05), striking(1, titanSize(0.4, 0.9)), collect(
    bone([at(785, 240, 0.05), at(855, 335, 0.25), at(925, 315, 0.45)], [60, 58], 760),
    lump(at(860, 265, 0.5), at(1010, 335, 0.5), 52, 763),
    lump(at(960, 320, 0.45), at(1165, 245, 0.35), 50, 764),
    lump(at(850, 290, 0.55), at(880, 150, 0.45), 40, 765),
    lump(at(870, 190, 0.1), at(990, 130, 0), 34, 766, "worn"),
    lump(at(1000, 300, 0.7), at(1075, 235, 0.65), 28, 767, "worn"),
    blocks(at(925, 235, 0.35), at(1240, 90, 0.3), 768),
    cup(at(925, 235, 0.35), at(1240, 90, 0.3)),
  )), 1, titanSize(0.7, 0), titanSize(0.8, 0));

  const head = limb(at(700, 190, 0.45), nodding(0.3), collect(
    lump(at(700, 250, 0.55), at(705, 130, 0.45), 52, 770),
    lump(at(700, 165, 0.45), at(728, 50, 0.35), 34, 771),
    ...[-1, 1].flatMap((side) => [
      lump(at(700 + side * 30, 190, 0.6), at(700 + side * 82, 105, 0.45), 24, 772 + side, "worn"),
      lump(at(700 + side * 28, 215, 0.7), at(700 + side * 75, 165, 0.6), 17, 774 + side),
    ]),
    lump(at(712, 245, 0.75), at(722, 200, 0.75), 22, 776, "worn"),
    { rock: [-2, -1, 1, 2].flatMap((side) => [pointTo(shard(0.07, 0.3 - Math.abs(side) * 0.04, 0.06, 4), [side * 0.4, 0.8, 0.45]).translate(...at(701 + side * 24, 150, 0.72)), pointTo(shard(0.05, 0.2, 0.05, 4), [side * 0.5, -0.7, 0.4]).translate(...at(701 + side * 18, 252, 0.8))]) },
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
    comb(),
    lump(at(565, 180, -0.45), at(620, 320, -0.5), 34, 790),
    lump(at(815, 180, -0.45), at(765, 320, -0.5), 34, 791),
    lump(at(640, 385, -0.45), at(690, 450, -0.35), 30, 793),
    lump(at(740, 385, -0.45), at(700, 455, -0.35), 28, 794, "worn"),
    /* a second horn stands up behind her head, a bit to her left */
    { rock: [tube([at(712, 215, -0.25), at(752, 135, -0.34), at(836, 36, -0.34)], [0.24, 0.17, 0.015], 6)] },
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
    lump(at(645, 140, 0), at(685, 230, -0.2), 40, 792),
    /* a crest of splinters on her back */
    { rock: [0, 1, 2, 3, 4].map((index) => pointTo(shard(0.22, 0.5 - index * 0.05, 0.16, 4), [0.3 - index * 0.2, 0.8, -0.6]).translate(...at(770 - index * 45, 130 + index * 8, -0.4))) },
  );

  const body = limb([0, 0, 0], floating(0, 0.025) as Motion, shell);
  body.limbs = [pincer, carrier, head];
  return new Sculpture({ height: 2.75, limbs: [...rear, ...inner, ...outer, body].map((part) => mottled(surfaces, part)) }, scale);
}
