/*
 * The Conjured Amalgamate: ruins of a palace held together by fire. Its places and movements are measured from the game, see amalgamate-stones.ts and
 * amalgamate-moves.ts. The fire, which the model of the game does not have, is after docs/bosses/real_pics/Conjured Amalgamate.png.
 */
import { Color, Group, Matrix4, Quaternion, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { createSpaceNoise } from "../../arena/random.ts";
import { boulder, box, crag, join, joinMapped, loft, plate, rod, sheet, tinted, tube, type Gradient, type Station } from "../../figure/geometry.ts";
import type { ActorPose } from "../body.ts";
import { add, burning, Creature, glowing, painted, rough } from "../creature.ts";
import { AMALGAMATE_MOVES } from "./amalgamate-moves.ts";
import { AMALGAMATE_STONES, type Bone, type Kind, type Stone } from "./amalgamate-stones.ts";
import type { Point } from "./bones.ts";
import { arch, CARVED, drum, sided } from "./masonry.ts";
import { poseAt } from "./moves.ts";

/* ---- what it is made of ---- */

/** Triangular tiles of green and blue on rubble, where many have fallen off. They lie on the side that a place faces the most. */
function tiles(): MeshStandardMaterial {
  const material = rough(0xffffff, { metalness: 0.15, roughness: 0.7 }, { contrast: 0.9, depth: 1.5 });
  const { onBeforeCompile } = material;
  const color = (hex: number) => `vec3(${new Color(hex).toArray().map((part) => part.toFixed(3)).join(", ")})`;
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
      vec3 facing = abs(cross(dFdx(vReliefPlace), dFdy(vReliefPlace)));
      vec2 wall = (facing.x > max(facing.y, facing.z) ? vReliefPlace.zy : facing.y > facing.z ? vReliefPlace.xz : vReliefPlace.xy) / 1.25;
      vec2 slanted = vec2(wall.x - wall.y * 0.57735, wall.y * 1.1547);
      vec2 corner = fract(slanted);
      float isUpper = step(1.0, corner.x + corner.y);
      vec2 inner = mix(corner, 1.0 - corner, isUpper);
      float edge = min(min(inner.x, inner.y), 1.0 - inner.x - inner.y);
      float chance = fract(sin(dot(vec3(floor(slanted), isUpper), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      vec3 tile = chance < 0.4 ? ${color(0x2f8077)} : chance < 0.6 ? ${color(0x24577c)} : chance < 0.82 ? ${color(0x5f9a88)} : ${color(0x80603a)};
      float isThere = smoothstep(0.0, 0.05, 0.63 - reliefLarge.a + (chance - 0.5) * 0.22) * smoothstep(0.02, 0.06, edge);
      diffuseColor.rgb *= mix(${color(0x6b5236)}, tile, isThere);`);
  };
  material.customProgramCacheKey = () => "amalgamate-tiles";
  return material;
}

const sand = (material: MeshStandardMaterial) => { material.color.set(0xd9b98a); return material; };
const materials = () => ({
  stone: painted({ metalness: 0.15, roughness: 0.75 }, { contrast: 1, depth: 1.5 }), tiles: tiles(), carved: sand(CARVED.wide()), braid: sand(CARVED.braid()),
  fire: burning(0xf0600c, 0xb83204, 6, 0.75), eyes: glowing(0xffa018, 1.6),
});
type Surface = keyof ReturnType<typeof materials>;

const weather = createSpaceNoise(11, 8, 3);
/** Stone that turned green like old copper, and the same where water runs down, dark and brown rock, and pale stone */
const TONES: Record<Exclude<Kind, "m">, Gradient> = {
  j: [[0.3, 0x3a4a42], [0.5, 0x55706a], [0.7, 0x7d9a92]], p: [[0.3, 0x41574f], [0.5, 0x7c9a90], [0.66, 0xb9cbc2]],
  d: [[0.35, 0x1d1917], [0.55, 0x352d28], [0.75, 0x4d4036]], b: [[0.3, 0x4a3a28], [0.5, 0x705a3e], [0.7, 0x8f7a58]], s: [[0.3, 0x6b6148], [0.5, 0x978b69], [0.7, 0xb9b08c]],
};
const toned = (geometry: BufferGeometry, kind: keyof typeof TONES) => tinted(geometry, (x, y, z) => [weather(x / 9 + 0.5, y / 9 + 0.5, z / 9 + 0.5), TONES[kind]]);
/** With an edge between all of its sides */
const faceted = (geometry: BufferGeometry) => { const sharp = geometry.index ? geometry.toNonIndexed() : geometry; sharp.computeVertexNormals(); return sharp; };

const WHITE = new Color(0xffffff);
const surfaceOf = (kind: Kind): Surface => (kind === "m" ? "tiles" : "stone");

/** A broken stone after its measures. One with grooves is smooth, and all others have flat sides. */
function hewn([kind, from, to, across, sizes]: Stone, seed: number): BufferGeometry {
  const up = new Vector3(...to).sub(new Vector3(...from));
  const height = up.length();
  up.normalize();
  const side = new Vector3(...across).addScaledVector(up, -up.dot(new Vector3(...across))).normalize();
  const isGrooved = kind === "p";
  const stations = sizes.map(([wide, deep, aside, ahead], index): Station => [aside, (index / (sizes.length - 1)) * height, ahead, wide, deep]);
  const shape = loft(stations, {
    sides: isGrooved ? 48 : 12, steps: height > 7 ? 2 : 1, square: isGrooved ? 0.8 : 0.62, round: 0.22,
    skin: (angle, along) => [WHITE, isGrooved ? 1 - 0.16 * Math.abs(Math.sin(angle * 5)) ** 0.7 : 0.94 + (weather(Math.cos(angle) + seed * 1.7, along * height * 0.3, Math.sin(angle)) - 0.5) * 0.5],
  }).applyMatrix4(new Matrix4().makeBasis(side, up, side.clone().cross(up)).setPosition(...from));
  const stone = isGrooved ? shape : faceted(shape);
  return kind === "m" ? stone : toned(stone, kind);
}

/* ---- the pieces that are more than a broken stone ---- */

type Made = [surface: Surface, geometry: BufferGeometry][];
const grooved = (points: Point[], radii: number[], kind: "p" | "j" = "p") => toned(loft(points.map(([x, y, z], index): Station => [x, y, z, radii[index], radii[index]]), { sides: 48, steps: 5, round: 0.3, skin: (angle) => [WHITE, 1 - 0.17 * Math.abs(Math.sin(angle * 4)) ** 0.7] }), kind);
/** Puts something that stands on the ground at a place, so that its height goes along a direction */
const along = (geometry: BufferGeometry, at: Point, way: Point) => geometry.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...way).normalize())).translate(...at);
/** A part of an eight-sided column from rings of a radius and a height, closed at both ends */
const column = (profile: [radius: number, y: number][]) => drum(profile, { shape: sided(8), columns: 64 });
const capped = (profile: [radius: number, y: number][]) => faceted(column([[0.01, profile[0][1]], ...profile, [0.01, profile.at(-1)![1]]]));
/** Thin pillars around a column */
const pillars = (count: number, radius: number, y: number, height: number, thick: number) => join(...Array.from({ length: count }, (_, index) => box(thick, height, thick).translate(0, y, radius).rotateY((index / count) * Math.PI * 2)));
/** A heavy crescent of stone: around its middle, with the line through its ends, the way that it bulges, and how much of it there is */
function crescent(middle: Point, ends: Point, bulge: Point, radius: number, [wide, deep]: [number, number], from = -0.25, to = Math.PI + 0.25): BufferGeometry {
  const profile = Array.from({ length: 8 }, (_, index): [number, number] => { const angle = ((index + 0.5) / 8) * Math.PI * 2; return [Math.cos(angle) * wide, Math.sin(angle) * deep]; });
  const [x, y] = [new Vector3(...ends).normalize(), new Vector3(...bulge)];
  y.addScaledVector(x, -y.dot(x)).normalize();
  return toned(arch(radius, from, to, profile).applyMatrix4(new Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(...middle)), "j");
}
const beam = (stations: Station[], kind: "j" | "b" | "s" = "j") => toned(loft(stations, { sides: 16, steps: 4, square: 0.45, round: 0.15 }), kind);
/** A carved band that lies on both sides of a post which leans like the crown */
const beltOn = ([x, y, z]: Point, width: number, length: number) => joinMapped(...[-1, 1].map((side) => sheet(2, 12, (u, v) => { const [away, high] = [(u - 0.5) * 1.1, (v - 0.5) * length]; return [x + side * (width / 2 + 0.22), y + high * 0.73 + away * 0.68, z + high * 0.68 - away * 0.73]; }, (u, v) => [v * 0.5, u])));
const flame = (points: Point[], radii: number[]): Made[number] => ["fire", tube(points, radii, 9)];

const UPPER_RIGHT: Point = [-0.86, -0.5, 0];
const UPPER_LEFT: Point = [0.84, -0.42, -0.33];
/** An upper arm: the drum of a column with a carved band and tiles. `length` is from its middle to its ends. */
const upperArm = (at: Point, way: Point, radius: number, length: number): Made => [
  ["stone", toned(along(capped([[radius * 0.8, -length], [radius * 0.96, -length + 0.5], [radius * 0.96, length - 0.5], [radius * 0.84, length]]), at, way), "b")],
  ["tiles", along(column([[radius, length * 0.35], [radius * 1.01, length - 0.7], [radius * 0.93, length - 0.1]]), at, way)],
  ["carved", along(column([[radius * 1.02, -length * 0.72], [radius * 1.06, -length * 0.66], [radius * 1.06, length * 0.1], [radius * 1.02, length * 0.16]]), at, way)],
  ["stone", toned(along(join(...[-0.8, 0.24].map((place) => drum([[radius, length * place - 0.3], [radius * 1.1, length * place - 0.2], [radius * 1.1, length * place + 0.2], [radius, length * place + 0.3]], { shape: sided(8), columns: 64 }))), at, way), "s")],
];

/** The crown is the back wall of a round tower that leans forward: the middle of its circle, its way up, and the way to the wall */
const CROWN: Record<"at" | "up" | "out", Point> = { at: [-0.7, 24.2, 14], up: [0, 0.73, 0.68], out: [0, 0.68, -0.73] };
function head(): Made {
  const [up, out] = [new Vector3(...CROWN.up), new Vector3(...CROWN.out)];
  const crowned = (geometry: BufferGeometry) => geometry.applyMatrix4(new Matrix4().makeBasis(up.clone().cross(out), up, out).setPosition(...CROWN.at));
  const wall = (profile: [number, number][]) => drum(profile, { columns: 24, from: -0.85, to: 0.85 });
  const rim = (y: number, radius = 5.2, thick = 0.42) => wall(Array.from({ length: 9 }, (_, index): [number, number] => [radius + Math.sin((index / 4) * Math.PI) * thick, y - Math.cos((index / 4) * Math.PI) * thick]));
  const bars = (y: number, height: number) => Array.from({ length: 13 }, (_, index) => box(0.24, height, 0.3).translate(0, y, 5.05).rotateY(-0.72 + index * 0.12));
  /* the left and the right side of the face, seen from the front it is the other way around */
  const sides = [1, -1].map((side) => (x: number) => -1.4 + side * x);
  return [
    ["stone", toned(crowned(join(rim(-3.3, 5.1, 0.55), rim(-0.6), rim(0.9), rim(3.5, 5.2, 0.6), ...bars(-1.9, 2), ...bars(2.3, 2))), "j")],
    ["stone", toned(crowned(wall([[5.45, -3.5], [5.7, -3.4], [5.7, 3.5], [5.45, 3.6]])), "j")],
    ["braid", crowned(wall([[5.76, -1.6], [5.76, 1.8]]))],
    /* its two ends are thick posts. One goes on over the head as a crest, and the other one broke off. */
    ["stone", beam([[-4.3, 24.2, 8.2, 1.25, 1.1], [-4.3, 27.6, 11.1, 1.25, 1.1], [-4.2, 30.4, 13.2, 1.25, 1.1], [-4, 31.4, 15, 1.25, 1], [-3.9, 30.9, 16.6, 1.25, 1], [-3.9, 29.6, 17.3, 1.15, 0.9]])],
    ["braid", beltOn([-4.3, 27.2, 10.8], 2.1, 5.4)],
    ["stone", beam([[2.9, 24, 8.2, 1.1, 1.1], [2.9, 26.6, 10.8, 1.1, 1.1], [2.9, 28.6, 12.8, 1.1, 1.1]])],
    ["stone", toned(faceted(crag(2.9, 2, 2.9, 61, 11, 4).rotateX(-0.7).translate(2.9, 29, 13.2)), "b")],
    ...sides.flatMap((x, index): Made => {
      const hook = index ? 21.2 : 19.8;
      return [
        /* a brow from the nose up to the temple, where a lock hangs down, and a strap to the crown */
        ["stone", beam([[x(0.5), 21.2, 18.1, 0.5, 0.6], [x(2.2), 23.7, 17.9, 0.85, 0.8], [x(3.9), 25.7, 16.8, 0.95, 0.9], [x(4.4), 25.4, 15.4, 0.8, 0.8]])],
        ["stone", beam([[x(0.8), 21, 18.5, 0.2, 0.3], [x(2.6), 23.3, 18.4, 0.32, 0.45], [x(4.2), 25, 17.3, 0.32, 0.5], [x(4.7), 23.4, 16.6, 0.25, 0.4]], "s")],
        ["stone", beam([[x(4.3), 25.6, 15.2, 0.6, 0.7], [x(4.7), 24, 14, 0.5, 0.6], [x(4.8), 22.2, 13.4, 0.42, 0.5], [x(5.1), hook + 0.5, 13.3, 0.38, 0.42], [x(6), hook, 13.4, 0.3, 0.3]])],
        ["stone", beam([[x(4.1), 22, 16.2, 0.45, 0.75], [x(4), 24.2, 13.9, 0.45, 0.75], [x(3.9), 26.8, 11.4, 0.45, 0.75]])],
        ["tiles", faceted(boulder(4.1, 4.3, 4.2, 31 + index, 0.14, 3, 0.5).translate(x(1.75), 20.7, 15.9))],
        ["stone", toned(join(...[0, 1, 2].map((bar) => rod(0.26, 0.26, 5 - bar * 0.5, 6).rotateX(0.78).translate(x(3.1 - bar * 0.35), 23.2 + bar * 0.2, 12.2 - bar * 1.5))), "j")],
        ["eyes", faceted(boulder(2.5, 1.15, 1.2, 41 + index, 0.1, 2).rotateZ(index ? -0.75 : 0.75).translate(x(2.05), 22.6, 17.35))],
        flame([[x(2.5), 22.6, 17.6], [x(2.9), 21.2, 17.8], [x(2.6), 19.6, 17.3]], [0.2, 0.28, 0.06]),
        flame([[x(0.95), 21.4, 17.9], [x(0.95), 20.2, 17.9], [x(0.8), 19.2, 17.4]], [0.14, 0.2, 0.05]),
      ];
    }),
    ["stone", toned(plate([[-0.4, -1.9], [0.4, -1.9], [0.8, 0.9], [0.45, 2], [-0.45, 2], [-0.8, 0.9]], 0.9, 0.2).rotateX(-0.15).translate(-1.4, 22.4, 18.5), "j")],
    ["carved", plate([[-0.2, -1.5], [0.2, -1.5], [0.42, 0.8], [0.22, 1.5], [-0.22, 1.5], [-0.42, 0.8]], 0.3, 0.1).rotateX(-0.15).translate(-1.4, 22.5, 19)],
    ["stone", toned(join(boulder(2.4, 1.1, 1.8, 51, 0.12, 2, 0.6).translate(-1.4, 19.9, 17.4), ...[-1.1, -0.4, 0.35, 1.05].map((x, index) => rod(0.06, 0.32, 1.2 + (index % 2) * 0.4, 5).translate(-1.4 + x, 18.9, 17.4))), "d")],
    /* fire where the head is hollow */
    ["fire", boulder(3.6, 3, 2.2, 71, 0.15, 3).translate(-1.4, 21.6, 15)],
  ];
}

const MADE: Partial<Record<Bone, () => Made>> = {
  spine3: () => [
    ["stone", toned(faceted(crag(13, 13, 11, 5, 15, 7).translate(-3.2, 12.4, 3)), "d")],
    ["stone", toned(boulder(11.5, 7, 9, 7, 0.2, 5).translate(-2.4, 15.2, 5.6), "d")],
    ["tiles", faceted(boulder(8.6, 11.5, 8.4, 6, 0.16, 5, 0.5).rotateZ(-0.35).translate(-8, 10.6, 8))],
    /* the rim of the mosaic, and pillars that bend around its right side and its back */
    ["stone", toned(faceted(loft([[-8.8, 15.6, 9, 0.9, 1.5], [-5, 13.6, 12, 0.9, 1.6], [-4, 9.4, 12.2, 0.9, 1.6], [-5, 5.4, 10, 0.7, 1.2]], { sides: 10, steps: 2, square: 0.5, round: 0.2 })), "j")],
    ["stone", grooved([[-14, 15, 2.4], [-12.6, 10.6, 2], [-10.2, 6.8, 1.6], [-7.6, 4, 1.8], [-5.6, 1.5, 2.3]], [2.3, 2.4, 2.1, 1.4, 0.7])],
    ["stone", grooved([[-1.8, 17, -0.6], [-4.6, 17.2, -2.6], [-7.2, 14.2, -4], [-7.6, 9.8, -3.6], [-5.4, 6, -2.2]], [1.8, 2.3, 2.3, 2, 0.9])],
    ["stone", toned(faceted(boulder(6.4, 4.6, 5.4, 8, 0.16, 3, 0.6).translate(1, 17, -0.6)), "p")],
    ["stone", toned(faceted(boulder(5.2, 3.4, 3.2, 9, 0.12, 3, 0.8).rotateZ(-0.2).translate(-0.2, 13.4, -2.8)), "p")],
    /* the fire runs down through the middle of its chest */
    flame([[0.8, 17.6, 7.6], [-1.4, 15, 9.4], [-2.6, 11.4, 10.4], [-3.1, 8, 9.6], [-3.9, 5, 7], [-4.9, 1.6, 2.6]], [0.5, 1.5, 1.9, 1.7, 1.2, 0.4]),
    flame([[-2.8, 7.4, 9.4], [-5.8, 5.6, 9.6], [-9, 6, 9.2], [-11.4, 8.4, 7.4]], [1.2, 1, 0.9, 0.3]),
    flame([[1.2, 17, 7], [3.4, 15.6, 8.6], [5.6, 15, 9.4], [7.6, 14.6, 8.8]], [0.6, 0.9, 0.8, 0.4]),
  ],
  chestleft: () => [
    ["tiles", faceted(crag(10.5, 7, 8.5, 14, 12, 6).rotateZ(0.12).translate(2.2, 8, 10.8))], ["stone", toned(faceted(boulder(4.8, 6, 4.4, 15, 0.14, 3, 0.7).rotateZ(-0.15).translate(3.3, 12.7, 12.8)), "b")],
    flame([[0.8, 15, 10.6], [0.7, 12.4, 12.2], [1.6, 10.2, 13], [4.8, 9.6, 12.6]], [0.5, 0.9, 0.6, 0.3]),
    flame([[6.4, 11, 8.6], [5.6, 6.8, 8.4], [4.4, 2.6, 6.2], [2.4, -0.8, 3.4]], [0.5, 0.85, 0.7, 0.2]),
  ],
  pelvis: () => [flame([[-5.6, 1, -0.2], [-5.2, -1.4, 0.8], [-4, -3.4, 1.6], [-2.2, -4.6, 1.6]], [0.5, 1.2, 1.1, 0.3])],
  head,
  headleft: () => [
    ["stone", crescent([-1.5, 20.6, 12.8], [1, 0, 0], [0, -0.95, 0.3], 2.45, [1, 0.8], -0.15, Math.PI + 0.15)],
    flame([[-0.1, 18.9, 13.9], [-0.35, 18.2, 14.1]], [0.3, 0.2]),
  ],
  backcastle: () => {
    const placed = (geometry: BufferGeometry) => along(geometry, [-7, 14, -4.6], [-0.77, 0.63, -0.02]);
    return [
      ["carved", placed(capped([[2.9, 0], [3, 0.15], [3, 0.7], [2.75, 0.85]]))],
      ["stone", toned(placed(join(pillars(28, 2.7, 1.5, 1.2, 0.26), capped([[2.5, 0.8], [2.45, 2.1], [2, 2.3], [1.8, 3.3]]))), "s")],
      ["tiles", placed(capped([[1.6, 3.2], [1.6, 8], [1.5, 11.4], [1, 11.9]]))],
      ["braid", placed(column([[1.9, 3], [2, 3.1], [2, 3.7], [1.9, 3.8]]))],
    ];
  },
  rightcastle3: () => {
    const placed = (geometry: BufferGeometry) => along(geometry, [-9.6, 22.4, 0.2], [-0.19, 0.975, 0.085]);
    return [
      ["tiles", placed(capped([[1.8, -0.4], [2.25, 0.2], [2.2, 1.2], [1.9, 1.5]]))],
      ["stone", toned(placed(join(capped([[1.75, 1.3], [1.75, 3.2]]), pillars(30, 1.72, 2.3, 1.5, 0.2), capped([[2.1, 3.1], [2.4, 3.3], [2.4, 3.6], [2.2, 3.7]]), capped([[3.2, 4.7], [3.4, 4.9], [3.6, 6.2], [3.5, 6.5]]), pillars(36, 3.45, 5.6, 1.2, 0.3), capped([[3.7, 6.4], [3.75, 7.9]]), pillars(44, 3.72, 7.15, 1.1, 0.24), capped([[3.9, 7.8], [4.35, 8], [4.5, 8.6], [4.4, 8.9]]))), "s")],
      ["braid", placed(column([[2.5, 3.5], [2.75, 3.7], [2.85, 4.5], [3.2, 4.75]]))],
      ["braid", placed(column([[4.38, 7.95], [4.54, 8.1], [4.54, 8.6], [4.42, 8.75]]))],
      ["carved", placed(capped([[4.3, 8.86], [4.1, 8.95]]))],
    ];
  },
  shoulderl: () => [flame([[5.8, 13.4, 9.6], [8.6, 13, 6.6], [11.4, 13.2, 3.2]], [0.5, 1.5, 0.8])],
  shoulderr: () => [flame([[-10.8, 16.6, 2.4], [-13.6, 16.2, 0.6], [-16, 15.4, -1.8]], [0.5, 1.2, 0.7])],
  elbowl: () => [
    ...upperArm([14.2, 13.3, 0.5], UPPER_LEFT, 4.6, 3.6),
    /* the collar of the lower arm */
    ["stone", toned(along(capped([[3.6, -1.4], [4.5, -1.1], [4.5, 1], [3.8, 1.5]]), [18.9, 9.9, -1.3], UPPER_LEFT), "j")],
    ["braid", along(column([[4.56, -0.95], [4.62, -0.8], [4.62, 0.3], [4.56, 0.45]]), [18.9, 9.9, -1.3], UPPER_LEFT)],
    ["stone", crescent([19.4, 9.2, 0.3], [0.5, 0.65, 0.76], [-0.47, -0.49, 0.73], 3.5, [1.3, 1.5], 0.2, 2.5)],
    flame([[15.4, 12.6, 0.4], [17.6, 9.6, 2.6], [19.6, 8, 0.8], [22, 7.6, -1.4]], [1.2, 1, 0.9, 0.5]),
  ],
  elbowr: () => [
    ...upperArm([-18.5, 13.5, -3.8], UPPER_RIGHT, 5.3, 3.5),
    flame([[-14.8, 15.6, -2.6], [-16.4, 13.6, 1.2], [-19.6, 11.6, 0]], [1.2, 0.5, 0.2]),
  ],
  wristr: () => [
    /* a bowl of an eight-sided column, with a thick broken ring around it */
    ["stone", crescent([-25.1, 7.9, -3.5], [-0.84, 0.25, -0.48], [0.53, 0.54, -0.66], 4.2, [1.5, 1.8])],
    ["tiles", along(capped([[2.4, -1.5], [3, -1.1], [3, 0.9], [2.6, 1.2]]), [-27.1, 8.5, -2.8], [-0.62, -0.31, 0.72])],
    ["tiles", faceted(boulder(4.5, 4.4, 3.2, 12, 0.2, 4).translate(-27.4, 8.4, -2.2))],
    flame([[-24.4, 8, -3.6], [-26, 6.8, -2.2], [-28.6, 6.6, -0.8]], [0.5, 0.8, 0.4]),
  ],
};

/* ---- the three parts ---- */

type Part = "body" | "left" | "right";
const ARM = /^(?:shoulder|elbow|wrist|index|ring|thumb)([lr])\d*$|^([lr])stone\d$/;
const partOf = (bone: Bone): Part => { const [, own, loose] = ARM.exec(bone) ?? []; const side = bone === "leftcastle1" ? "l" : (own ?? loose); return side ? (side === "l" ? "left" : "right") : "body"; };
/** The arms are figures of their own, whose places in the log are beside the body. The shapes and movements are seen from the body. */
const ASIDE: Record<Part, number> = { body: 0, left: 11.05, right: -11.4 };
const HEIGHT: Record<Part, number> = { body: 32, left: 20, right: 20 };
const STILL = [0, 0, 0, 0, 0, 0];
/** It sways for this long until it starts again. */
const IDLE = { name: "idle", length: 10 };

/** The movement of a state and the time in it. A blow has a second variant that is nearly the same. One that ends with 08 is how the one with 04 before it ends, until the next one starts. */
function clipOf(state: ActorPose["state"], time: number): [name: string, since: number] {
  const name = state?.name.replace(/^((?:smash|armlost)\w+)b(?=\d\d$)/, "$1a") ?? "";
  const held = name.replace(/08$/, "04");
  return AMALGAMATE_MOVES[held] ? [held, held === name ? state!.since : Infinity] : [IDLE.name, time % IDLE.length];
}

export class Amalgamate extends Creature {
  /** The root is where the log has this part, but a hand strikes the platform 35 m in front of it. */
  readonly clickable = this.body;
  private readonly bones: { bone: Bone; group: Group; rest: Vector3; from: { place: Vector3; turn: Quaternion } }[] = [];
  /** What it did, and when it began with that */
  private doing = "";
  private done = 0;
  private changed = -Infinity;

  constructor(part: Part) {
    super(HEIGHT[part], 1);
    const surfaces = materials();
    const groups = new Map<Bone, Group>();
    for (const [index, [name, { on, middle, stones }]] of Object.entries(AMALGAMATE_STONES).entries()) {
      const bone = name as Bone;
      if (partOf(bone) !== part) continue;
      const shapes = new Map<Surface, BufferGeometry[]>();
      const made: Made = [...stones.map((stone, piece): Made[number] => [surfaceOf(stone[0]), hewn(stone, index * 7 + piece)]), ...(MADE[bone]?.() ?? [])];
      for (const [surface, geometry] of made) shapes.set(surface, [...(shapes.get(surface) ?? []), geometry]);
      const group = new Group();
      for (const [surface, geometries] of shapes) {
        const shape = (surfaces[surface].map ? joinMapped : join)(...geometries).translate(-middle[0], -middle[1], -middle[2]);
        add(group, shape, surfaces[surface]);
        this.use(surfaces[surface]);
      }
      const rest = new Vector3(...middle).sub(on ? new Vector3(...AMALGAMATE_STONES[on].middle) : new Vector3(ASIDE[part], 0, 0));
      group.position.copy(rest);
      (on ? groups.get(on)! : this.body).add(group);
      groups.set(bone, group);
      this.bones.push({ bone, group, rest, from: { place: rest.clone(), turn: new Quaternion() } });
    }
  }

  protected animate(time: number, _stride: number, { state }: ActorPose): void {
    const [clip, since] = clipOf(state, time);
    /* where a movement begins it goes on from the pose that it has */
    if (clip !== this.doing || (clip !== IDLE.name && since < this.done)) {
      if (this.doing) this.changed = time;
      for (const { group, from } of this.bones) { from.place.copy(group.position); from.turn.copy(group.quaternion); }
    }
    [this.doing, this.done] = [clip, since];
    const before = Math.exp((this.changed - time) * 6);
    const axis = new Vector3();
    for (const { bone, group, rest, from } of this.bones) {
      const keys = AMALGAMATE_MOVES[clip][bone];
      const [x, y, z, ...turn] = keys ? poseAt(keys, since) : STILL;
      const angle = axis.set(turn[0], turn[1], turn[2]).length();
      group.position.set(rest.x + x, rest.y + y, rest.z + z).lerp(from.place, before);
      group.quaternion.setFromAxisAngle(axis.divideScalar(angle || 1), angle).slerp(from.turn, before);
    }
    /* a destroyed arm has fallen into the abyss */
    this.body.visible = !/^(?:armlost.*08|offngone)$/.test(state?.name ?? "");
  }
}
