/*
 * The Conjured Amalgamate: ruins of a palace held together by fire. Its arms reach over the platform as it was recorded.
 * Head, colors and the column on its back are after docs/bosses/real_pics/conjoured_amalgamate.png.
 */
import { CatmullRomCurve3, Group, Matrix4, Quaternion, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { ball, boulder, box, join, mirror, plate, ring, rod, soften, tube, turned } from "../../figure/geometry.ts";
import type { ActorPose } from "../body.ts";
import { add, burning, cracked, Creature, glowing, rough } from "../creature.ts";
import { both, floating, nodding, Sculpture, type Limb } from "../sculpture.ts";

/** Everything here is in meters, as it has only one size. The platform is at the height 0. */
const FIRE = 0xff7e10;

/** Stone that turned green like old copper, the tiles of copper and of dull gold on it, brown rock, and the black rock below that glows in its cracks */
const materials = () => ({
  stone: rough(0x46665a, { metalness: 0.15 }, { depth: 1.4 }), tiles: rough(0x25604f, { metalness: 0.3 }, { depth: 1.2 }), gold: rough(0x776a3c, { metalness: 0.45 }, { depth: 1.2 }), rock: rough(0x4c4434, {}, { depth: 1.3 }), bronze: rough(0x57603f, { metalness: 0.3 }, { depth: 1.2 }),
  core: cracked(0xff3a14, 0x241613, 24), fire: burning(FIRE, 0x3a1606, 7), eyes: glowing(0xffa018, 1.3),
});
type Materials = ReturnType<typeof materials>;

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
  const onChest = (side: number) => (part: BufferGeometry) => part.rotateX(-0.16).rotateY(side * 0.42).translate(side * 0.2, 0.3, 2.35);
  const chest = both((side): Limb => ({
    at: [side * 3.5, 10.6, 1.2], motion: floating(side, 0.14),
    shapes: [
      [m.stone, plate([[-2.7, 3], [2.4, 3.6], [3.4, 1], [2.2, -3.2], [-1.4, -3.8], [-2.8, -1]], 2.6, 0.35).scale(side, 1, 1).rotateY(side * 0.42)],
      ...tiled(mosaic(4.6, 5.8, 40 + side * 7), onChest(side)),
      [m.rock, boulder(4.6, 4.4, 4, 83 + side).translate(side * 0.6, -3.6, -1.2)],
    ],
  }));
  const shoulders = both((side): Limb => ({
    at: [side * 8.2, 12.4, 0.2], motion: floating(side + 1, 0.16),
    shapes: [
      [m.stone, boulder(3.6, 3.2, 4, 87 + side).translate(0, 0.8, 0), blade(2, 5, 1.6).rotateZ(side * 0.9).translate(side * 1.6, 1.6, 1.4), box(4.4, 1, 2.6).rotateZ(-side * 0.35).translate(-side * 1.2, 2.6, 0.6)],
      [m.gold, box(4.5, 0.3, 2.7).rotateZ(-side * 0.35).translate(-side * 1.3, 2.4, 0.6)],
      [m.core, boulder(3, 2.6, 2.8, 91 + side).translate(-side * 1.4, -1.2, -0.4)],
    ],
  }));
  const arch = (side: number, turn: number, size: number) => plate([...Array.from({ length: 9 }, (_, index): [number, number] => { const angle = -0.5 + index * 0.24; return [Math.cos(angle) * size, Math.sin(angle) * size]; }), ...Array.from({ length: 9 }, (_, index): [number, number] => { const angle = 1.42 - index * 0.24; return [Math.cos(angle) * size * 0.76, Math.sin(angle) * size * 0.76]; })], 1.5, 0.2).scale(side, 1, 1).rotateY(side * turn);
  const hips = both((side): Limb => ({
    at: [side * 2.6, 2.6, 1.6], motion: floating(side + 4, 0.2),
    shapes: [[m.stone, blade(3.4, side > 0 ? 8 : 6.4, 2.4, -0.1).translate(side * 0.8, 0, 0.6), arch(side, 0.5, 5.2).translate(-side * 1.2, 1.4, 1.4)], [m.gold, box(3.2, 0.4, 2.6).translate(side * 0.7, 2, 0.6)]],
  }));
  /* it crouches: two broken arches of stone reach out and down like the haunches of an animal, and end in heavy feet */
  const haunches = both((side): Limb => {
    const bow = (from: Place, over: Place, to: Place, thick: [number, number, number]) => tube([from, over, to], thick, 6);
    return {
      at: [side * 3.4, 3.4, -0.4], motion: floating(side + 6, 0.18),
      shapes: [
        [m.stone, bow([side * 0.6, 1.6, 0], [side * 6.4, 2.6, 0.6], [side * 9, -2.4, 1.6], [2.3, 2.1, 1.6]), boulder(3.6, 3.4, 3.4, 160 + side).translate(side * 6.8, 1.6, 0.8), boulder(3, 4.6, 3.2, 162 + side).translate(side * 9.8, -5.6, 2)],
        ...tiled(mosaic(3.2, 3.4, 170 + side * 5), (part) => part.rotateY(side * 0.5).translate(side * 7.4, 1.4, 2.6)),
        [m.gold, join(ring(2.1, 0.28).rotateY(Math.PI / 2).rotateZ(-side * 0.7).translate(side * 8.6, -1.2, 1.3), box(2.6, 0.4, 2.8).rotateZ(side * 0.3).translate(side * 9.8, -3.6, 2))],
        [m.rock, join(boulder(2.6, 2.4, 2.6, 164 + side).translate(side * 9.4, -2.6, 1.6), ...[-1, 0, 1].map((toe) => blade(1.3, 2.8, 1.2).rotateX(-0.7).translate(side * 9.8 + toe * 1.3, -8.2, 3.2)))],
        [m.fire, join(bow([side * 0.2, 1, 0.6], [side * 5.6, 1.4, 1.2], [side * 8.6, -2.6, 2], [1, 0.7, 0.35]), ball(0.8, 1).translate(side * 9.6, -3.8, 2.6))],
      ],
    };
  });
  /* the shoulders reach far out to where its arms begin */
  const yoke = both((side): Limb => ({
    at: [side * 10.6, 11.4, -0.4], motion: floating(side + 8, 0.22),
    shapes: [
      [m.stone, join(boulder(4.2, 3.4, 3.6, 180 + side).translate(side * 0.4, 0, 0), boulder(2.8, 2.6, 2.8, 182 + side).translate(side * 3.4, -0.8, 0.4), blade(1.6, 4, 1.4).rotateZ(side * 2.4).translate(side * 2, 2.6, 0))],
      [m.gold, lattice(1.9, 0.8, 9).rotateZ(Math.PI / 2 - side * 0.2).translate(-side * 1.6, -0.2, 0)],
      [m.fire, ball(1.1, 1).scale(1.6, 0.8, 1).translate(-side * 2.6, -0.4, 0)],
    ],
  }));
  const debris = Array.from({ length: 16 }, (_, index) => blade(1 + dice(index) * 1.1, 1.8 + dice(index + 9) * 2.4, 1 + dice(index + 5) * 0.8).rotateZ(index * 1.3).rotateY(index).translate(Math.cos(index * 2.4) * (6 + (index % 5) * 1.4), -8 + ((index * 3.7) % 13), Math.sin(index * 2.4) * (3 + (index % 4))));
  /* a column of the palace, with its capital, sticks out of its back over the right shoulder */
  const column = (part: BufferGeometry, height: number) => part.translate(0, height, 0).rotateZ(0.38).rotateX(-0.2).translate(-6.6, 14.6, -2.6);
  const loose = both((side): Limb => ({
    at: [side * 11.6, 15.4, 0], motion: floating(side + 9, 0.45),
    shapes: [[m.stone, boulder(2.6, 2.9, 1.8, 120 + side), blade(1, 2.6, 0.9).rotateZ(side * 2.2).translate(side * 2.2, -1.8, 0.4)], [m.gold, lattice(1.25, 0.5, 8).rotateZ(side * 0.4).scale(1, 1, 0.8)]],
  }));
  return new Sculpture({
    height: 26,
    /* it sinks into the abyss at the end */
    motion: (part, { time, pose }) => {
      const isDead = pose.state?.name === "death";
      part.position.y = Math.sin(time * 0.8) * 0.25 - (isDead ? smoothly((pose.state!.since - 1) / 5) * 40 : 0);
      part.rotation.x = isDead ? smoothly(pose.state!.since / 3) * 0.35 : 0;
    },
    limbs: [
      { shapes: [
        [m.fire, tube([[0, -8.5, 0.4], [0.6, -4, 0], [-0.5, 3, 0.6], [0.4, 8.6, 0.6], [0, 13, 1.4]], [0.3, 2.2, 2.6, 2.8, 1], 9), ...both((side) => tube([[0, 11.6, 0.4], [side * 5, 12.6, 0.4], [side * 10, 11.8, 0]], [1.5, 0.9, 0.6], 6)), tube([[0.2, 14, 2.6], [0.4, 8, 3.4], [0, 2, 3]], [0.4, 0.7, 0.2], 6)],
        /* its chest is split open, and the fire comes out of it */
        [m.fire, join(...both((side) => tube([[side * 3.6, 13.6, 2], [side * 1.2, 11, 3.6], [side * 0.3, 7.4, 3.9], [0, 3.6, 3.4]], [0.25, 0.85, 1.25, 0.5], 7)), boulder(2.6, 3.4, 1.4, 190).translate(0, 8.4, 3))],
        [m.core, boulder(6.4, 9, 5, 96).translate(0, 9.4, -0.8), boulder(4.6, 6, 4, 97).translate(0, 3, -0.6), boulder(3.2, 4.4, 3, 98).translate(0, 14.4, 0.4), boulder(3.4, 7, 3, 99).translate(0, -4, -0.8)],
      ] },
      { at: [0, 0, 0], shapes: [
        [m.stone, column(cuff(2.5, 2.2), 0), column(rod(1.5, 1.8, 4.4, 10), 2.6), column(cuff(2.7, 2.6), 7.2), column(turned([[1.6, 0], [2.6, 0.5], [2.5, 0.9]], 14), 8.4)],
        [m.gold, column(lattice(2, 1.1, 10), 1.6), column(ring(2.55, 0.28).rotateX(Math.PI / 2), 9.3), ...Array.from({ length: 10 }, (_, index) => column(box(0.22, 3.6, 0.22).translate(Math.sin(index * 0.628) * 1.65, 0, Math.cos(index * 0.628) * 1.65), 2.7))],
        [m.rock, boulder(3.4, 3.6, 3.2, 125).translate(-6, 13.4, -2.8)],
        [m.rock, boulder(3, 3.8, 2.8, 126).translate(0.4, -9.6, 0.6)],
        [m.stone, blade(2.6, 4, 2).translate(-0.6, -9.4, 1.4)],
      ] },
      ...chest, ...shoulders, ...yoke, ...hips, ...haunches, ...loose,
      { at: [0, -5, 0], motion: floating(7, 0.25), shapes: [[m.stone, ...debris.filter((_, index) => index % 3 > 0)], [m.rock, ...debris.filter((_, index) => index % 3 === 0)]] },
      { at: [0, 19, 2.2], motion: (part, moment) => { nodding(0.18)(part, moment); part.rotation.y *= 1.6; }, shapes: head(m) },
    ],
  }, 1);
}

/** A face of carved stone with eyes of lava, a crown like the rim of a tower with a fin on top, and two scrolls that hang beside it */
function head(m: Materials): Limb["shapes"] {
  const sided = (side: number, geometry: BufferGeometry) => (side > 0 ? geometry : mirror(geometry));
  const mask = plate([[-2.3, 2.3], [2.3, 2.3], [2.05, -0.1], [0.95, -1.5], [-0.95, -1.5], [-2.05, -0.1]], 1.1, 0.16).translate(0, 0, 0.9);
  const scroll = (side: number) => tube([[side * 1.2, 4.1, 0.6], [side * 2.9, 4.4, 0.4], [side * 3.8, 2.8, 0.3], [side * 3.6, 0.6, 0.4], [side * 3.9, -0.9, 0.7], [side * 4.7, -1.1, 0.9], [side * 4.8, -0.2, 1]], [0.55, 0.75, 0.75, 0.6, 0.45, 0.3, 0.08], 6);
  const line = (side: number) => tube([[side * 1.3, 4.25, 1.15], [side * 2.9, 4.5, 1.05], [side * 3.85, 2.85, 1.0], [side * 3.65, 0.6, 0.95], [side * 3.9, -0.75, 1.1]], [0.13, 0.13, 0.13, 0.11, 0.08], 4);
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
      /* a crescent floats below the chin */
      ring(1.9, 0.5, Math.PI * 0.86).rotateZ(Math.PI * 1.07).translate(0, -2.7, 1),
    )],
    [m.gold, join(
      ring(2.62, 0.2).rotateX(Math.PI / 2).translate(0, 3, -0.5), ring(2.86, 0.18).rotateX(Math.PI / 2).translate(0, 4.5, -0.5),
      ...Array.from({ length: 18 }, (_, index) => box(0.28, 0.85, 0.22).translate(0, 3.75, 2.55).rotateY((index / 18) * Math.PI * 2).translate(0, 0, -0.5)),
      ...both(line),
      plate([[-0.55, 1.6], [0.55, 1.6], [0.32, -0.3], [0, -0.75], [-0.32, -0.3]], 0.6, 0.12).translate(0, 0.9, 2.3),
      lattice(0.9, 0.35, 6).scale(1, 1, 0.4).translate(0, -1.55, 1.6),
    )],
    [m.tiles, box(0.55, 1.1, 0.3).translate(0, 1.6, 2.75)],
    [m.core, box(3.2, 3.2, 2.4).translate(0, 0.4, -0.2)],
    [m.eyes, ...both((side) => sided(side, plate([[-0.8, -0.2], [0.75, 0.5], [0.55, -0.15], [-0.3, -0.55]], 0.3, 0.05)).translate(side * 1.2, 0.55, 1.95))],
    [m.fire, ball(0.7, 1).scale(1.5, 0.5, 0.6).translate(0, -1, 1.45)],
  ];
  return shapes.map(([material, ...geometries]) => [material, ...geometries.map((geometry) => geometry.scale(1.25, 1.25, 1.25))]);
}

type Place = [x: number, y: number, z: number];
/** How high the knuckles are when the hand lies flat on the ground */
const HAND_HEIGHT = 2.6;
/** Where the knuckles of a hand are, relative to its arm. The left one is given, the right one is on the other side. At rest it hangs beside the balcony. */
const REST: Place = [14.5, -2.5, 1];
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

type Shapes = [MeshStandardMaterial, BufferGeometry][];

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

/** Two long faceted stones on their knuckles, one a block and one a drum, close beside each other, and a thin thumb below them at the inner side */
function fingers(m: Materials, side: 1 | -1): Finger[] {
  const nail = (): Shapes => [
    [m.stone, faceted(7.3, [3.4, 3.6], [1.2, 1.1]).translate(0, 0, 3.6 + 7.3 / 2)],
    /* a band of weathered bronze where it is thickest */
    [m.bronze, faceted(1.3, [3.45, 3.65], [3.05, 3.2]).translate(0, 0, 4.5)],
  ];
  return [
    { root: [side * 1.85, 0.1, -1.4], turn: 0, droop: 0.1, shapes: [
      [m.stone, soften(box(3, 3.3, 3.2).toNonIndexed()).translate(0, 0, 1.6)],
      [m.bronze, box(3.15, 0.8, 3.35).translate(0, 0.3, 1.6)],
      ...nail(),
    ] },
    { root: [-side * 1.85, -0.1, -1.4], turn: 0, droop: 0.11, shapes: [
      [m.stone, rod(1.6, 1.6, 3.1, 8).rotateX(Math.PI / 2).translate(0, 0, 1.6)],
      [m.gold, join(ring(1.62, 0.16).translate(0, 0, 0.45), ring(1.62, 0.16).translate(0, 0, 2.75))],
      ...nail(),
    ] },
    { root: [-side * 4.3, -1.7, -4], turn: 0, droop: 0.06, shapes: [
      [m.stone, faceted(6.3, [2.4, 2], [0.9, 0.7]).translate(0, 0, 3.15)],
      [m.bronze, faceted(0.8, [2.45, 2.05], [2.3, 1.9]).translate(0, 0, 0.9)],
    ] },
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
      for (const [material, geometry] of shapes) add(group, geometry, material);
      parent.add(group);
      return group;
    };
    this.pieces = armPieces(m).map(({ at, up = 0, out = 0, shapes }) => ({ group: groupOf(shapes, this.body), at, up, out }));
    for (const [material, geometry] of wristShapes(m, this.side)) add(this.hand, geometry, material);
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
