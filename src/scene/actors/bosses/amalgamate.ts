/*
 * The Conjured Amalgamate: ruins of a palace held together by fire. Its arms reach over the platform as it was recorded.
 * After docs/bosses/real_boss_models/ca.png.
 */
import { CatmullRomCurve3, Group, Matrix4, Quaternion, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { createRandom, createSpaceNoise } from "../../arena/random.ts";
import { ball, boulder, box, crag, join, mirror, plate, ring, rod, soften, tinted, tube, turned, type Gradient } from "../../figure/geometry.ts";
import type { ActorPose } from "../body.ts";
import { add, burning, cracked, Creature, glowing, painted, rough } from "../creature.ts";
import { both, floating, nodding, Sculpture, type Limb } from "../sculpture.ts";

/** Everything here is in meters, as it has only one size. The platform is at the height 0. */
const FIRE = 0xff7e10;

/** Stone that turned green like old copper, the tiles of copper and of dull gold on it, brown rock, and the black rock below that glows in its cracks */
const materials = () => ({
  stone: painted({ metalness: 0.3, roughness: 0.68 }, { contrast: 1.2, depth: 1.6 }), tiles: rough(0x2b4a3c, { metalness: 0.35, roughness: 0.65 }, { depth: 1.3 }), gold: rough(0x6e5a30, { metalness: 0.5, roughness: 0.55 }, { depth: 1.2 }),
  rock: rough(0x3a3428, {}, { depth: 1.4 }), bronze: rough(0x55502f, { metalness: 0.4, roughness: 0.6 }, { depth: 1.2 }),
  core: cracked(0xff5a14, 0x1c1210, 12), fire: burning(FIRE, 0x3c1204, 5, 0.55), eyes: glowing(0xffa018, 1.5),
});
type Materials = ReturnType<typeof materials>;

/** Copper that turned green, and brown where it did not */
const PATINA: Gradient = [[0.34, 0x5c4a2a], [0.45, 0x444a32], [0.55, 0x345446], [0.68, 0x4c7a66], [0.8, 0x769078]];
const weather = createSpaceNoise(11, 8, 3);
const patina = (geometry: BufferGeometry) => tinted(geometry, (x, y, z) => [weather(x / 11 + 0.5, y / 11 + 0.5, z / 11 + 0.5), PATINA]);
type Shapes = [MeshStandardMaterial, ...BufferGeometry[]][];
/** Gives all stone of these shapes its colors */
const colored = (m: Materials, shapes: Shapes): Shapes => shapes.map(([material, ...geometries]) => [material, ...(material === m.stone ? geometries.map(patina) : geometries)]);
const weathered = (m: Materials, limbs: Limb[]): Limb[] => limbs.map((limb) => ({ ...limb, shapes: colored(m, limb.shapes) }));

/** A thick slab of stone with a broken edge, from an outline seen from the front. It turns with the round of the body. */
function slab(outline: [number, number][], z: number, seed: number, thickness = 1.3): BufferGeometry {
  const random = createRandom(seed);
  outline = outline.map(([x, y]) => [x * 1.18, y]);
  const broken = outline.flatMap(([x, y], index): [number, number][] => {
    const [nextX, nextY] = outline[(index + 1) % outline.length];
    return [[x, y], [(x + nextX) / 2 + (random() - 0.5) * 0.7, (y + nextY) / 2 + (random() - 0.5) * 0.7]];
  });
  const [middleX, middleY] = [0, 1].map((axis) => outline.reduce((sum, place) => sum + place[axis], 0) / outline.length);
  return plate(broken, thickness, thickness * 0.24).translate(-middleX, -middleY, 0).rotateY(Math.sign(z) * middleX * 0.085).translate(middleX, middleY, z - Math.sign(z) * Math.abs(middleX) * 0.16);
}

const smoothly = (progress: number) => { const t = Math.min(1, Math.max(0, progress)); return t * t * (3 - 2 * t); };
const dice = (seed: number) => { const value = Math.sin(seed * 12.9898) * 43758.5453; return value - Math.floor(value); };

/** A wall of triangles, some of them golden and some broken off. It looks along +z. */
function mosaic(width: number, height: number, seed: number, size = 1.15): Record<"tiles" | "gold", BufferGeometry> {
  const parts: Record<"tiles" | "gold", BufferGeometry[]> = { tiles: [], gold: [] };
  const rise = size * 0.87;
  for (let row = 0; row * rise < height; row++) {
    for (let index = 0; index * size * 0.5 < width; index++) {
      const value = dice(seed + row * 37 + index * 11);
      if (value < 0.12) continue;
      const turned = (row + index) % 2 === 0 ? 1 : -1;
      const half = size * 0.46;
      const tile = plate([[-half, -turned * rise * 0.42], [half, -turned * rise * 0.42], [0, turned * rise * 0.42]], 0.16, 0.05);
      parts[value > 0.72 ? "gold" : "tiles"].push(tile.translate(index * size * 0.5 - width / 2, row * rise - height / 2, value * 0.12));
    }
  }
  return { tiles: join(...parts.tiles), gold: join(...parts.gold) };
}

/** A block with sharp edges that becomes thinner to its end, like a broken pillar or a finger. It points down. */
const blade = (width: number, length: number, depth: number, lean = 0.3) => soften(plate([[-width * 0.5, length * 0.44], [width * 0.42, length * 0.5], [width * 0.5, length * 0.05], [width * lean, -length * 0.5], [-width * 0.12, -length * 0.36], [-width * 0.46, -length * 0.02]], depth, depth * 0.16));
/** The foot of a column, with its rims */
const cuff = (radius: number, length: number) => join(turned([[0.7, -0.5], [0.82, -0.5], [0.84, -0.38], [0.74, -0.32], [0.76, -0.16], [0.92, -0.08], [0.94, 0.04], [0.86, 0.1], [0.9, 0.3], [1.02, 0.36], [1.04, 0.46], [0.92, 0.5], [0, 0.44]].map(([x, y]): [number, number] => [x * radius, y * length]), 18), rod(radius * 0.72, radius * 0.72, length * 0.94, 12));
/** The pattern of crossed lines on a band around a column */
const lattice = (radius: number, height: number, count = 16) => join(...Array.from({ length: count }, (_, index) => { const angle = (index / count) * Math.PI * 2; return join(box(radius * 0.05, height * 1.3, 0.12).rotateZ(0.7), box(radius * 0.05, height * 1.3, 0.12).rotateZ(-0.7)).translate(0, 0, radius).rotateY(angle); }), ring(radius, 0.1).rotateX(Math.PI / 2).translate(0, height * 0.5, 0), ring(radius, 0.1).rotateX(Math.PI / 2).translate(0, -height * 0.5, 0));

export function amalgamate(): Sculpture {
  const m = materials();
  const tiled = (geometry: Record<"tiles" | "gold", BufferGeometry>, place: (part: BufferGeometry) => BufferGeometry): [MeshStandardMaterial, BufferGeometry][] => [[m.tiles, place(geometry.tiles)], [m.gold, place(geometry.gold)]];
  /* its chest is split open: a fire inside, and broken slabs around it with wide cracks between them */
  const front = [
    slab([[-7.2, 14.8], [-4.4, 16], [-1.7, 14.6], [-1.2, 11.8], [-2.8, 9.4], [-6.2, 9], [-7.4, 11.6]], 2.9, 1, 1.6),
    slab([[1.7, 15], [5.2, 15.4], [7.3, 13], [5.2, 11.6], [2.4, 12.4]], 2.7, 2),
    slab([[2.6, 11.4], [5.4, 10.8], [6.6, 9], [4.6, 7.4], [2.4, 8.4]], 2.5, 3),
    slab([[1.3, 7.4], [4.6, 6.6], [3.8, 3], [1.7, 1.2], [0.9, 4.2]], 2.6, 4, 1.6),
    slab([[-5.6, 7.8], [-2.4, 8], [-1.5, 5], [-3.2, 3.2], [-4.6, 4.6]], 2.4, 5),
    slab([[-2.6, 2.4], [-0.3, 3.4], [0.8, 0.6], [-0.4, -1.4]], 2.1, 6),
  ];
  const back = [
    slab([[0.6, 15.6], [4.4, 16], [6.8, 13.2], [6, 10.2], [3.6, 9], [1.4, 10.4]], -2.9, 7, 1.5),
    slab([[-0.5, 15.6], [-4.6, 15.8], [-7, 12.8], [-5.6, 9.4], [-2.8, 8.8], [-1.4, 11.8]], -2.9, 8, 1.5),
    slab([[0.5, 9.2], [3, 8], [5, 8.2], [3.6, 4.4], [1.5, 3.4]], -2.7, 9),
    slab([[-0.6, 8], [-2.2, 8], [-4.6, 7], [-3.8, 3.4], [-1.6, 4.2]], -2.7, 10),
    slab([[-1.5, 3], [1.2, 2.2], [1.6, -0.6], [0, -1.6]], -2, 11),
  ];
  /* the drums of columns at its shoulders, where the arms begin */
  const shoulders = both((side): Limb => ({
    at: [side * 8, 12.4, 0], motion: floating(side + 1, 0.16),
    shapes: [
      [m.stone, cuff(3, 2.6).rotateZ(Math.PI / 2 - side * 0.16), boulder(2.6, 2.4, 2.8, 87 + side).translate(-side * 1.2, 2.4, 0), crag(2.4, 1.6, 4.6, 88 + side).translate(side * 0.2, 2.9, 0)],
      [m.gold, join(...[-1, 1].map((end) => ring(2.9, 0.2).rotateY(Math.PI / 2).translate(end * 1.05, 0, 0))).rotateZ(-side * 0.16)],
      [m.fire, ball(1.5, 1).translate(-side * 1.8, -0.4, 0)],
    ],
  }));
  /* the shoulders reach far out to where its arms begin */
  const yoke = both((side): Limb => ({
    at: [side * 10.8, 11.6, -0.2], motion: floating(side + 8, 0.22),
    shapes: [
      [m.stone, join(boulder(3.4, 3, 3.2, 180 + side).translate(side * 0.2, 0, 0), crag(2.4, 2.2, 2.6, 182 + side).translate(side * 2.6, -0.6, 0.6), crag(1.6, 2.4, 1.6, 183 + side).translate(side * 1.4, 2, -0.4))],
      [m.gold, lattice(1.8, 0.8, 9).rotateZ(Math.PI / 2 - side * 0.2).translate(-side * 1.4, -0.2, 0)],
      [m.fire, ball(1, 1).scale(1.6, 0.8, 1).translate(-side * 2.2, -0.4, 0)],
    ],
  }));
  /* two thin hoops of dark metal run from the shoulders down around the body */
  const hoops = both((side) => tube([[side * 7.6, 11, 0.4], [side * 7, 6.2, 1.2], [side * 4.6, 2.8, 1.6], [side * 2, 1.2, 1]], [0.5, 0.45, 0.36, 0.18], 6));
  const chips = Array.from({ length: 9 }, (_, index) => blade(0.8 + dice(index) * 0.8, 1.2 + dice(index + 9) * 1.6, 0.7 + dice(index + 5) * 0.6).rotateZ(index * 1.3).rotateY(index).translate(Math.cos(index * 2.4) * (3.5 + (index % 3) * 1.8), -6 + ((index * 2.9) % 8), Math.sin(index * 2.4) * (2 + (index % 3))));
  /* a column of the palace, with its capital, sticks out of its back over the right shoulder */
  const column = (part: BufferGeometry, height: number) => part.translate(0, height, 0).rotateZ(0.4).rotateX(-0.2).translate(-6.6, 14.8, -2.8);
  /* stones that broke off float above the arms */
  const loose = both((side): Limb => ({
    at: [side * 12.4, side > 0 ? 16.6 : 17.8, 0.4], motion: floating(side + 9, 0.45),
    shapes: [[m.stone, crag(side > 0 ? 3.2 : 2.6, side > 0 ? 2.6 : 3.8, 2.4, 120 + side).rotateZ(side * 0.4), crag(1.2, 1.5, 1.1, 122 + side).translate(side * 2.4, -1.6, 0.4), crag(0.7, 1, 0.8, 124 + side).translate(side * 3.2, -0.2, 0.2)]],
  }));
  return new Sculpture({
    height: 26,
    /* it sinks into the abyss at the end */
    motion: (part, { time, pose }) => {
      const isDead = pose.state?.name === "death";
      part.position.y = Math.sin(time * 0.8) * 0.25 - (isDead ? smoothly((pose.state!.since - 1) / 5) * 40 : 0);
      part.rotation.x = isDead ? smoothly(pose.state!.since / 3) * 0.35 : 0;
    },
    limbs: weathered(m, [
      { shapes: [
        [m.fire,
          boulder(10.5, 9.5, 4, 96, 0.14).translate(0, 11.6, 0),
          boulder(6.6, 8, 3.6, 97, 0.18).translate(0, 5.4, 0),
          tube([[0, 3.4, 0], [-0.4, 1, 0.3], [-0.2, -1.4, 0.6]], [2.2, 1.3, 0.3], 8),
          /* flames stand out of the open middle of its chest */
          tube([[0.2, 16.4, 2], [-0.6, 12.4, 3], [0.5, 9, 3.1], [-0.4, 5.6, 2.7], [0.2, 2.4, 2.2]], [0.5, 1.1, 0.9, 0.8, 0.2], 7),
          tube([[0, 13, 0.6], [0, 15.8, 1]], [2, 0.8], 8),
        ],
        [m.core, boulder(4, 4.4, 3.4, 98).translate(-4.6, 12, -0.2), boulder(3.4, 3.6, 3, 99).translate(4.8, 12.6, -0.2)],
        [m.stone, ...front, ...back,
          /* rubble sticks to the slabs */
          crag(2.6, 2, 2, 101).translate(-5.6, 15.4, 1.8), crag(2, 2.6, 1.8, 102).translate(5.8, 9.8, 2), crag(1.8, 1.4, 1.6, 103).translate(3.6, 14.2, 3.4), crag(1.5, 2.2, 1.4, 104).translate(-4.4, 6, 3),
          /* a ring of stone is set into the right half of its chest, and ridges cross its back */
          ring(2.4, 0.42, Math.PI * 1.5).rotateZ(Math.PI * 0.45).translate(-4.2, 12.2, 3.6),
          ...both((side) => tube([[side * 1.4, 14.6, -3.9], [side * 3.8, 14.2, -4], [side * 6, 12.4, -3.4]], [0.34, 0.45, 0.24], 5)),
          ...both((side) => tube([[side * 1.8, 12.4, -3.9], [side * 4.2, 11.4, -3.9], [side * 5.6, 10, -3.4]], [0.28, 0.36, 0.2], 5)),
        ],
        ...tiled(mosaic(2.8, 3, 40, 1), (part) => part.rotateY(-0.36).translate(-4.2, 12.2, 3.2)),
        [m.gold, ring(3, 0.2, Math.PI * 1.1).rotateZ(Math.PI * 0.6).translate(-4.2, 12.2, 3.5)],
        [m.rock, crag(3.4, 2.6, 3, 105).translate(0.2, 15.6, 0.2), ...hoops],
      ] },
      /* the rock below, that the fire left behind */
      { at: [-0.8, -4.6, 0.8], motion: floating(3, 0.35), shapes: [
        [m.stone, crag(4.4, 6, 3.6, 200).rotateZ(0.55), crag(2.2, 3, 2, 201).translate(1.8, -2.4, 0.4)],
        [m.fire, tube([[-2.2, 2.6, 0.8], [-0.4, 0.8, 1.6], [1.2, -0.8, 1.6], [2.2, -2.2, 0.9]], [0.3, 0.9, 0.6, 0.15], 6)],
      ] },
      { at: [2.6, -0.4, 0.4], motion: floating(5, 0.25), shapes: [[m.stone, crag(2.8, 5, 2.6, 202).rotateZ(-0.35)], [m.fire, tube([[-1.4, 2, 0.4], [-0.8, 0, 0.8], [-0.6, -2, 0.4]], [0.2, 0.55, 0.1], 5)]] },
      { at: [0, 0, 0], shapes: [
        [m.stone, column(cuff(2.4, 2.2), 0), column(rod(1.5, 1.8, 5.6, 8), 3.4), column(cuff(2.6, 2.4), 7.2), column(turned([[1.7, 0], [3, 0.9], [2.9, 1.5], [0, 1.5]], 8), 8.3)],
        [m.gold, column(lattice(2, 1.1, 10), 1.6), column(ring(2.9, 0.26).rotateX(Math.PI / 2), 9.4), ...Array.from({ length: 10 }, (_, index) => column(box(0.22, 3.6, 0.22).translate(Math.sin(index * 0.628) * 1.65, 0, Math.cos(index * 0.628) * 1.65), 2.7))],
        [m.rock, boulder(3.4, 3.6, 3.2, 125).translate(-6, 13.4, -2.8)],
      ] },
      ...shoulders, ...yoke, ...loose,
      { at: [0, -1, 0], motion: floating(7, 0.25), shapes: [[m.stone, ...chips.filter((_, index) => index % 3 > 0)], [m.rock, ...chips.filter((_, index) => index % 3 === 0)]] },
      { at: [0, 20.4, 2.6], motion: (part, moment) => { nodding(0.18)(part, moment); part.rotation.y *= 1.6; }, shapes: head(m) },
    ]),
  }, 1);
}

/** A face of carved stone with eyes of lava, a crown like the rim of a tower with a fin on top, and two scrolls that hang beside it */
function head(m: Materials): Limb["shapes"] {
  const sided = (side: number, geometry: BufferGeometry) => (side > 0 ? geometry : mirror(geometry));
  const mask = plate([[-2.3, 2.3], [2.3, 2.3], [2.05, -0.1], [0.95, -1.5], [-0.95, -1.5], [-2.05, -0.1]], 1.1, 0.16).translate(0, 0, 0.9);
  const scroll = (side: number) => tube([[side * 1, 4.2, 1.3], [side * 2.7, 4.5, 1], [side * 3.6, 2.8, 0.8], [side * 3.4, 0.6, 0.8], [side * 3.6, -1.4, 1], [side * 4.6, -2.4, 1.3]], [0.5, 0.75, 0.7, 0.55, 0.4, 0.05], 7);
  const line = (side: number) => tube([[side * 1.3, 4.4, 1.8], [side * 2.75, 4.6, 1.6], [side * 3.65, 2.8, 1.45], [side * 3.45, 0.6, 1.4], [side * 3.65, -1.3, 1.4]], [0.13, 0.13, 0.13, 0.11, 0.06], 4);
  /* the fin: an arc from the front of the crown to its back, seen from the side */
  const fin = plate([...Array.from({ length: 9 }, (_, index): [number, number] => [Math.cos(index * 0.36) * 3.3, Math.sin(index * 0.36) * 3.3]), ...Array.from({ length: 9 }, (_, index): [number, number] => [Math.cos((8 - index) * 0.36) * 2.1, Math.sin((8 - index) * 0.36) * 2.1])], 0.55, 0.12).rotateY(-Math.PI / 2).translate(-0.4, 4, -0.5);
  const shapes: Limb["shapes"] = [
    [m.stone, join(
      mask,
      /* the crown is open at the top */
      turned([[2.3, 2.6], [2.55, 2.9], [2.55, 4.2], [2.85, 4.4], [2.8, 4.75], [2.3, 4.7], [2.2, 3.2]], 16).translate(0, 0, -0.5),
      ...both((side) => sided(side, plate([[-1.15, -0.35], [1.05, 0.45], [1.15, 1.15], [-1.15, 0.45]], 1, 0.14)).translate(side * 1.25, 1.2, 1.7)),
      ...both((side) => boulder(1.7, 1.9, 1.7, 131 + side, 0.12, 3).translate(side * 1.45, -0.55, 0.9)),
      ...both(scroll),
      fin,
      box(1.5, 1.1, 1.6).translate(0, -1.55, 1.2),
      ...[-0.55, 0, 0.55].map((x) => cuff(0.2, 0.9).translate(x, -2.3, 1.7)),
      /* a ring floats below the chin, open at the top */
      ring(1.9, 0.55, Math.PI * 1.5).rotateZ(Math.PI * 0.75).translate(0, -3.4, 1.2),
      /* its helmet is round at the back */
      turned([[1.2, -1.2], [2.1, -0.5], [2.4, 1], [2.3, 2.8]], 14, Math.PI / 2, Math.PI).translate(0, 0, -0.5),
    )],
    [m.gold, join(
      ring(2.62, 0.2).rotateX(Math.PI / 2).translate(0, 3, -0.5), ring(2.86, 0.18).rotateX(Math.PI / 2).translate(0, 4.5, -0.5),
      ...Array.from({ length: 18 }, (_, index) => box(0.28, 0.85, 0.22).translate(0, 3.75, 2.55).rotateY((index / 18) * Math.PI * 2).translate(0, 0, -0.5)),
      ...both(line),
      plate([[-0.55, 1.6], [0.55, 1.6], [0.32, -0.3], [0, -0.75], [-0.32, -0.3]], 0.6, 0.12).translate(0, 0.9, 2.3),
      lattice(0.9, 0.35, 6).scale(1, 1, 0.4).translate(0, -1.55, 1.6),
    )],
    [m.tiles, box(0.55, 1.1, 0.3).translate(0, 1.6, 2.75)],
    [m.core, box(3, 2.8, 1.6).translate(0, 0.4, 0.2)],
    [m.eyes, ...both((side) => sided(side, plate([[-0.8, -0.2], [0.75, 0.5], [0.55, -0.15], [-0.3, -0.55]], 0.3, 0.05)).scale(1.2, 1.25, 1).translate(side * 1.2, 0.6, 2))],
    [m.fire, ball(0.7, 1).scale(1.5, 0.5, 0.6).translate(0, -1, 1.45), tube([[-1.3, -4.4, 1.1], [0, -5, 1.4], [1.3, -4.4, 1.1]], [0.15, 0.4, 0.15], 5)],
  ];
  return shapes.map(([material, ...geometries]) => [material, ...geometries.map((geometry) => geometry.scale(1.25, 1.25, 1.25))]);
}

type Place = [x: number, y: number, z: number];
/** How high the knuckles are when the hand lies flat on the ground */
const HAND_HEIGHT = 2.6;
/** Where the knuckles of a hand are, relative to its arm. The left one is given, the right one is on the other side. At rest it is stretched out beside the balcony. */
const REST: Place = [17, 4.5, 3];
/** Known from the places where the hands can be hit */
const HIT: Record<"left" | "right", Place> = { left: [0.1, HAND_HEIGHT, 34.6], right: [3.8, HAND_HEIGHT, 36.6] };
/** When the hand hits the ground, in seconds */
const SMASH_HIT = 1.72;
const RAISED: Place = [4, 19, 21];
const OUTSIDE: Place = [19, 2.8, 20];
const MIDDLE: Place = [-6, 2.8, 17];
const HIDDEN: Place = [6, -26, 4];
/** From the shoulder to the knuckles in the model of the game, along which its pieces have their places */
const ARM_LENGTH = 29;

/** A piece of the arm: where it is along the arm, how far above and outward from it, and its shapes, which go along +y */
interface Piece {
  at: number;
  up?: number;
  out?: number;
  shapes: Shapes;
}

/** From the shoulder to the wrist: rocks, the giant drum of the upper arm and the collar of a column, with loose stones around them */
function armPieces(m: Materials): Piece[] {
  const flame = tube([[0, -3, 0], [0.4, 0, 0.3], [0, 3, 0]], [0.6, 1.2, 0.6], 6);
  const sides = (radius: number, height: number, seed: number) => {
    const walls = Array.from({ length: 8 }, (_, index) => mosaic(radius * 0.74, height, seed + index, 1.3)).map((wall, index) => ({ tiles: wall.tiles.translate(0, 0, radius).rotateY((index / 8) * Math.PI * 2), gold: wall.gold.translate(0, 0, radius).rotateY((index / 8) * Math.PI * 2) }));
    return [[m.tiles, join(...walls.map((wall) => wall.tiles))], [m.gold, join(...walls.map((wall) => wall.gold))]] as Shapes;
  };
  const hoop = (radius: number, thickness: number, height: number) => ring(radius, thickness).rotateX(Math.PI / 2).translate(0, height, 0);
  return [
    { at: 3, shapes: [[m.stone, join(boulder(5.4, 5.8, 5.2, 140), blade(2.4, 5.4, 1.9).rotateZ(0.5).translate(2.6, 0, 1.2))], [m.fire, flame.clone()]] },
    { at: 8.5, shapes: [[m.rock, join(rod(2, 4, 3.6, 7), boulder(5, 3.6, 5, 142).translate(0, -1, 0))], [m.fire, flame.clone()]] },
    { at: 13.7, shapes: [
      [m.rock, rod(4.7, 4.7, 7.2, 8)],
      [m.stone, join(hoop(4.8, 0.55, 3.6), hoop(4.95, 0.3, 2.7), hoop(4.8, 0.55, -3.6))],
      ...sides(4.62, 4.2, 300),
      [m.gold, lattice(4.95, 1).translate(0, -2.7, 0)],
      [m.core, rod(3, 3.2, 8, 7)],
    ] },
    { at: 18.4, shapes: [[m.stone, cuff(4.8, 4.4)], [m.gold, lattice(4.75, 1.1).translate(0, -0.45, 0)], [m.fire, flame]] },
    { at: 11, up: 6.2, shapes: [[m.stone, join(boulder(3, 5.8, 2.8, 146), box(2.2, 2.4, 0.9).rotateY(0.4).translate(0.4, 0.8, 1.2))], [m.tiles, box(1.8, 2.6, 0.3).rotateY(-0.2).translate(-0.3, -0.6, 1.5)]] },
    { at: 17, up: 6.9, shapes: [[m.stone, blade(1.6, 3.6, 1.2).rotateZ(Math.PI)]] },
    { at: 17.8, up: -0.4, out: -6.2, shapes: [[m.stone, join(box(2.6, 2.7, 2.6).rotateY(0.5), box(2.9, 0.5, 2.9).rotateY(0.5).translate(0, -1.2, 0))]] },
  ];
}

/** A stone with flat sides that becomes thinner to its end, which is at +z. Its middle is at the origin. */
function faceted(length: number, [width, height]: [number, number], [endWidth, endHeight]: [number, number]): BufferGeometry {
  const geometry = rod(Math.SQRT1_2, Math.SQRT1_2, length, 6).rotateX(Math.PI / 2).toNonIndexed();
  const { position } = geometry.attributes;
  for (let index = 0; index < position.count; index++) {
    const along = position.getZ(index) / length + 0.5;
    position.setXY(index, position.getX(index) * (width + (endWidth - width) * along) * 0.82, position.getY(index) * (height + (endHeight - height) * along) * 0.82);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** The block of the hand behind the fingers, as wide as both of them, with an arch over it. It points along +z to the knuckles at the origin. */
function wristShapes(m: Materials, side: 1 | -1): Shapes {
  const arch = (radius: number, thickness: number, z: number) => ring(radius, thickness, Math.PI * 1.25).rotateZ(-Math.PI / 8).translate(0, -0.3, z);
  return [
    [m.stone, join(boulder(7.2, 6.2, 5.4, 151, 0.14, 3, 0.6).translate(0, 0, -4.6), arch(3.5, 0.55, -6.6))],
    [m.bronze, join(arch(3.6, 0.3, -5.6), boulder(4.4, 4.2, 3, 152, 0.18, 3).translate(side * 0.3, -0.2, -2.6), box(2, 1.4, 2.6).rotateY(side * 0.3).translate(-side * 3.2, 1.2, -5.2))],
    [m.rock, join(rod(3, 2.2, 3.4, 7).rotateX(Math.PI / 2).translate(0, 0, -8.6), boulder(1.2, 0.9, 1.3, 153).translate(side * 1.6, -3.4, -3.5))],
    [m.fire, ball(0.55, 1).translate(0, 0.1, -0.9)],
  ];
}

/** A finger floats on its own: where its root is, how much it is turned outward and down there, and its shapes along +z */
interface Finger {
  root: Place;
  turn: number;
  droop: number;
  shapes: Shapes;
}

/** A finger of two stones with a knuckle between them, whose tip is bent down */
function jointedFinger(m: Materials, length: number, width: number, seed: number): Shapes {
  const [first, second, bend] = [length * 0.55, length * 0.48, 0.45];
  return [
    [m.stone,
      faceted(first, [width * 1.05, width], [width * 0.85, width * 0.85]).translate(0, 0, first / 2),
      boulder(width * 1.1, width * 1.1, width * 0.95, seed, 0.2, 3).translate(0, 0, first + 0.2),
      faceted(second, [width * 0.86, width * 0.86], [width * 0.36, width * 0.4]).rotateX(bend).translate(0, -Math.sin(bend) * second * 0.5, first + 0.4 + Math.cos(bend) * second * 0.5),
    ],
    [m.bronze, faceted(0.7, [width * 1.15, width * 1.1], [width * 1.1, width * 1.05]).translate(0, 0, 1)],
  ];
}

/** Three thick fingers beside each other, and a thumb below them at the inner side */
function fingers(m: Materials, side: 1 | -1): Finger[] {
  return [
    { root: [side * 2.4, -0.2, -0.8], turn: 0, droop: 0.24, shapes: jointedFinger(m, 6.6, 2, 171) },
    { root: [0, 0.3, -0.4], turn: 0, droop: 0.2, shapes: jointedFinger(m, 7.4, 2.2, 172) },
    { root: [-side * 2.4, -0.1, -0.8], turn: 0, droop: 0.26, shapes: jointedFinger(m, 6.8, 2.1, 173) },
    { root: [-side * 4.2, -1.8, -4.2], turn: 0, droop: 0.2, shapes: jointedFinger(m, 5.4, 1.9, 174) },
  ];
}

/** How the fingers are held: bent down (or up, below zero), and spread apart */
type Grip = [curl: number, spread: number];

type Step = [at: number, place: Place, /* it gets faster on the way, like a blow */ isBlow?: boolean];
/** Goes from one place to the next, given with the time when it is there. */
function along(steps: Step[], since: number): Place {
  const next = steps.findIndex(([at]) => at > since);
  if (next < 0) return steps.at(-1)![1];
  if (next === 0) return steps[0][1];
  const [[from, start], [to, end, isBlow]] = [steps[next - 1], steps[next]];
  const progress = (since - from) / (to - from);
  const part = isBlow ? progress ** 2.6 : smoothly(progress);
  return start.map((value, axis) => value + (end[axis] - value) * part) as Place;
}

export class AmalgamateArm extends Creature {
  /** The root is at the shoulder, but the hand strikes the balcony 35 m in front of it. */
  readonly clickable = this.body;
  private readonly pieces: { group: Group; at: number; up: number; out: number }[];
  private readonly hand = new Group();
  private readonly fingers: { group: Group; turn: number; droop: number; root: Place }[];
  private readonly side: 1 | -1;
  private readonly hit: Place;

  constructor(name: "left" | "right") {
    super(20, 1);
    this.side = name === "left" ? 1 : -1;
    /* the places of the right hand are written down for the other side */
    this.hit = name === "left" ? HIT.left : [-HIT.right[0], HIT.right[1], HIT.right[2]];
    const m = materials();
    this.use(...Object.values(m));
    const groupOf = (shapes: Shapes, parent: Group) => {
      const group = new Group();
      for (const [material, ...geometries] of colored(m, shapes)) add(group, join(...geometries), material);
      parent.add(group);
      return group;
    };
    this.pieces = armPieces(m).map(({ at, up = 0, out = 0, shapes }) => ({ group: groupOf(shapes, this.body), at, up, out }));
    for (const [material, ...geometries] of colored(m, wristShapes(m, this.side))) add(this.hand, join(...geometries), material);
    this.fingers = fingers(m, this.side).map(({ root, turn, droop, shapes }) => ({ group: groupOf(shapes, this.hand), turn, droop, root }));
    this.body.add(this.hand);
  }

  private placeOf(time: number, state: ActorPose["state"]): Place {
    const rest: Place = [REST[0] + Math.sin(time * 0.7) * 0.5, REST[1] + Math.sin(time * 0.9 + this.side) * 0.7, REST[2]];
    if (!state) return rest;
    const { name, since } = state;
    if (name.startsWith("smash")) {
      if (name.endsWith("08")) return this.hit;
      return name.endsWith("12") ? along([[0, this.hit], [1.4, rest]], since) : along([[0, rest], [0.95, RAISED], [1.3, RAISED], [SMASH_HIT, this.hit, true]], since);
    }
    if (name.startsWith("armlost")) return name.endsWith("08") ? HIDDEN : along([[0.2, rest], [1, HIDDEN]], since);
    if (name.startsWith("armback")) return along([[0.4, HIDDEN], [2.6, RAISED], [3.4, rest]], since);
    if (name === "clap") return along([[0, rest], [1.4, OUTSIDE], [2.9, OUTSIDE], [3.3, MIDDLE, true], [4, MIDDLE], [5.4, rest]], since);
    if (name === "throw") return along([[0, rest], [1.6, [7, 22, 2]], [2.6, [7, 22, 0]], [3, [6, 12, 24], true], [5.7, rest]], since);
    if (name.startsWith("absorb")) return name.endsWith("12") ? along([[0, [6, 15, 12]], [1.4, rest]], since) : along([[0, rest], [1.2, [6, 15, 12]]], name.endsWith("08") ? 9 : since);
    if (name === "death") return along([[0.6, rest], [2.4, [12, 1.4, 14]], [6, HIDDEN]], since);
    return name === "offngone" ? HIDDEN : rest;
  }

  /** Open before a blow and flat at it, closed around what it throws, and wide open while it takes in */
  private gripOf(state: ActorPose["state"]): Grip {
    const rest: Grip = [0.18, 0];
    if (!state) return rest;
    const { name, since } = state;
    const toward = (from: Grip, to: Grip, start: number, end: number): Grip => {
      const part = smoothly((since - start) / (end - start));
      return [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
    };
    const [raised, flat]: Grip[] = [[-0.45, 0.08], [-0.08, 0.01]];
    if (name.startsWith("smash")) {
      if (name.endsWith("08")) return flat;
      if (name.endsWith("12")) return toward(flat, rest, 0, 1.4);
      return since < SMASH_HIT - 0.4 ? toward(rest, raised, 0, 0.9) : toward(raised, flat, SMASH_HIT - 0.25, SMASH_HIT);
    }
    if (name === "throw") return since < 2.7 ? toward(rest, [0.7, -0.03], 0.6, 1.6) : toward([0.7, -0.03], raised, 2.7, 3);
    if (name === "clap") return toward(rest, [-0.05, 0], 0.6, 1.4);
    if (name.startsWith("absorb")) return name.endsWith("12") ? toward(raised, rest, 0, 1.4) : raised;
    return rest;
  }

  protected animate(time: number, _stride: number, { state }: ActorPose): void {
    const place = this.placeOf(time, state);
    const hand = new Vector3(this.side * place[0], place[1], place[2]);
    const shoulder = new Vector3(-this.side * 1.2, 12, 0);
    const elbow = shoulder.clone().lerp(hand, 0.5).add(new Vector3(this.side * 2.6, 3, -1));
    const curve = new CatmullRomCurve3([shoulder, elbow, hand]);
    const length = curve.getLength();
    /* the blow shakes the pieces apart for a moment */
    const after = state && /^smash\w+04$/.test(state.name) ? state.since - SMASH_HIT : -1;
    const jolt = (index: number) => (after > 0 && after < 0.7 ? (1 - after / 0.7) * Math.abs(Math.sin(after * 13 + index)) * 0.9 : 0);
    const up = new Vector3(0, 1, 0);
    const [tangent, right, over] = [new Vector3(), new Vector3(), new Vector3()];
    this.pieces.forEach((piece, index) => {
      /* pieces near the shoulder keep their distance to it, and the others theirs to the hand, so that a stretched arm comes apart in the middle */
      const toHand = smoothly((piece.at - 4) / 4);
      const part = Math.min(1, Math.max(0, (piece.at * (1 - toHand) + (length - ARM_LENGTH + piece.at) * toHand) / length));
      curve.getTangentAt(part, tangent);
      right.crossVectors(up, tangent).normalize();
      over.crossVectors(tangent, right);
      curve.getPointAt(part, piece.group.position).addScaledVector(over, piece.up).addScaledVector(right, piece.out * this.side);
      piece.group.position.y += Math.sin(time * 1.3 + index * 1.7) * 0.18 + jolt(index);
      piece.group.quaternion.setFromUnitVectors(up, tangent).multiply(new Quaternion().setFromAxisAngle(up, index * 0.4));
    });
    this.hand.position.copy(hand);
    /* in line with the arm, but flat where it lies on the balcony */
    const forward = curve.getTangent(1);
    const flatness = place[2] > 10 ? 1 - smoothly(Math.abs(hand.y - HAND_HEIGHT) / 9) : 0;
    const level = hand.clone().sub(elbow).setY(0).normalize();
    forward.lerp(level, flatness).normalize();
    right.crossVectors(up, forward).normalize();
    this.hand.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(right, over.crossVectors(forward, right), forward));
    const [curl, spread] = this.gripOf(state);
    this.fingers.forEach(({ group, root, turn, droop }, index) => {
      group.position.set(root[0], root[1] + Math.sin(time * 1.7 + index * 2.2) * 0.16 * (1 - flatness) + jolt(index + 2), root[2]);
      group.rotation.set(droop + curl, turn + Math.sign(root[0]) * spread, 0, "YXZ");
    });
    this.body.visible = place !== HIDDEN;
  }
}
