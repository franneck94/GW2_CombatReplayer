/* The prisoner of Deimos hangs below a cluster of stone pillars in the air. At the start four chains hold it, which break one after another. */
import { CatmullRomCurve3, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, TorusGeometry, Vector3, type BufferGeometry } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { chain } from "../../actors/bosses/bones.ts";
import { ball, boulder, box, cone, join, ring, rod, tube } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { toScene } from "../../space.ts";
import { instances, stateOf, type FixtureBuilder } from "./parts.ts";

/** In meters */
const LINK = 0.62;
const FALL_SECONDS = 1.6;
const VANISH_SECONDS = 0.9;
const GRAVITY = 9.8;
const UP = new Vector3(0, 1, 0);
/** Where the dragons at the edge hold the chains: how much further inside and above the floor than the logged place */
const MOUTH = { inside: 1.7, height: 3.4 };
/** The ends of a chain hang around its dragon: to the side of the claws, and above the floor in meters */
const LOOPS: [aside: number, height: number][] = [[0, 3.4], [0.7, 2.7], [1.5, 2.3], [2.1, 3], [2.4, 2.2], [2.45, 1.2]];

/** From the middle: x, z, the width, the lower and the upper end, and whether there are candles on top */
const PILLARS: [x: number, z: number, width: number, from: number, to: number, hasCandles: boolean][] = [
  [-0.46, 0.4, 0.88, -0.35, 1.5, false], [0.42, 0.52, 0.8, -0.5, 1.1, true], [0.1, -0.46, 0.92, -0.2, 2.05, true], [-0.78, -0.46, 0.74, -0.3, 1.25, true], [0.86, -0.26, 0.78, -0.45, 1.62, false],
];
/** From the middle: the angle, the distance and the height */
const PLATES: [angle: number, distance: number, height: number][] = [[0.1, 1.45, 0.62], [0.85, 1.3, 0.42], [1.6, 1.42, 0.55], [2.4, 1.45, 0.72], [3.2, 1.5, 0.48], [4, 1.32, 0.66], [4.7, 1.4, 0.5], [5.5, 1.45, 0.68]];

/** For how many seconds it is broken, or undefined */
function brokenFor(fixture: Fixture, time: number): number | undefined {
  const { name, since } = stateOf(fixture, time);
  return name === "" ? undefined : since;
}

const candles = PILLARS.flatMap(([x, z, width, , to, hasCandles]) => (hasCandles ? [0, 1, 2, 3, 4, 5].map((index) => ({ x: x + Math.cos(index * 1.9) * width * 0.27, z: z + Math.sin(index * 1.9) * width * 0.27, from: to + 0.08, height: 0.36 + ((index * 5) % 6) * 0.12 })) : []));

/** Slabs of different lengths, so that it gets thinner to its lower end */
function stoneParts(): BufferGeometry[] {
  return [
    ...PILLARS.map(([x, z, width, from, to]) => box(width, to - from, width).translate(x, (from + to) / 2, z)),
    ...Array.from({ length: 11 }, (_, index) => {
      const [angle, distance, length] = [index * 2.4, 0.28 + (index % 4) * 0.2, 1.75 - (index % 4) * 0.36];
      return boulder(0.46, length, 0.4, index + 3, 0.12, 4, 0.8).rotateY(angle).translate(Math.cos(angle) * distance, 0.25 - length / 2, Math.sin(angle) * distance);
    }),
  ];
}

const goldParts = () => [
  ...PILLARS.flatMap(([x, z, width, , to]) => [box(width + 0.1, 0.2, width + 0.1).translate(x, to, z), box(width - 0.14, 0.1, width - 0.14).translate(x, to + 0.12, z)]),
  ...PLATES.map(([angle, distance, height]) => box(0.95, 0.075, 0.95).translate(distance, height, 0).rotateY(-angle)),
  ...candles.map(({ x, z, from, height }) => rod(0.05, 0.038, height, 7).translate(x, from + height / 2, z)),
];

const link = (radius: number, length: number, index: number) => ring(radius, radius * 0.32).scale(1, length / radius / 1.6, 1).rotateY((index * Math.PI) / 2);
const chainParts = () => [
  ...[0.4, 1.5, 2.7, 3.6, 4.9, 5.8].flatMap((angle, index) => {
    const [x, z, length] = [Math.cos(angle) * 1.35, Math.sin(angle) * 1.35, 0.9 + (index % 3) * 0.45];
    return chain([[x, 0.5, z], [x * 0.98, 0.5 - length / 2, z * 0.98], [x * 0.95, 0.5 - length, z * 0.95]], [0.055, 0.055], Math.round(length / 0.13), link);
  }),
  ...[1, -1].flatMap((side) => chain([[side * 0.3, -0.2, 0.1], [side * 0.34, -0.55, 0.12], [side * 0.36, -0.9, 0.14]], [0.05, 0.05], 6, link)),
];

/** Hangs from the chains with the arms up */
const prisoner = () => join(
  boulder(0.42, 0.62, 0.27, 3, 0.12).translate(0, -1.32, 0.12), ball(0.125, 2).scale(0.9, 1.1, 1).translate(0, -0.94, 0.19),
  ...[1, -1].flatMap((side) => [tube([[side * 0.19, -1.12, 0.12], [side * 0.3, -1.02, 0.16], [side * 0.36, -0.88, 0.14]], [0.07, 0.055, 0.04], 6), tube([[side * 0.1, -1.58, 0.12], [side * 0.13, -1.86, 0.2], [side * 0.11, -2.14, 0.08], [side * 0.11, -2.22, 0.14]], [0.1, 0.075, 0.055, 0.04], 7)]),
);

export const buildCage: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const gold = addRelief(new MeshStandardMaterial({ color: 0xc99232, metalness: 0.6, roughness: 0.42 }), { contrast: 0.45, depth: 0.4, isBody: true });
  const stone = addRelief(new MeshStandardMaterial({ color: 0x353033, metalness: 0.2, roughness: 0.75 }), { contrast: 0.9, isBody: true });
  const iron = new MeshStandardMaterial({ color: 0x3a322c, metalness: 0.7, roughness: 0.5 });
  const skin = addRelief(new MeshStandardMaterial({ color: 0x5b4c45, roughness: 0.9 }), { isBody: true });
  const flame = new MeshStandardMaterial({ color: 0x40280a, emissive: 0xffc050, emissiveIntensity: 1.7 });
  const flames = candles.map(({ x, z, from, height }) => cone(0.034, 0.13, 6).translate(x, from + height + 0.07, z));
  for (const [material, ...parts] of [[gold, ...goldParts()], [stone, ...stoneParts()], [iron, ...chainParts()], [skin, prisoner()], [flame, ...flames]] as [MeshStandardMaterial, ...BufferGeometry[]][]) {
    const mesh = new Mesh(join(...parts), material);
    mesh.castShadow = material !== flame;
    object.add(mesh);
  }
  const [x, y, z] = fixtures[0].path.points;
  const place = toScene([x, y, z]);
  return {
    object,
    update: (time) => {
      const gone = brokenFor(fixtures[0], time);
      object.visible = gone === undefined || gone < VANISH_SECONDS;
      const seconds = time / 1000;
      object.position.copy(place).y += Math.sin(seconds * 0.8) * 0.06 + (gone ?? 0) * 2;
      object.rotation.set(Math.sin(seconds * 0.7) * 0.015, 0.4, Math.cos(seconds * 0.9) * 0.015);
      object.scale.setScalar(gone === undefined ? 1 : Math.max(0.01, 1 - gone / VANISH_SECONDS));
    },
  };
};

export const buildChains: FixtureBuilder = (fixtures) => {
  const glow = new MeshStandardMaterial({ color: 0x2f7f8c, emissive: 0x3cc6f4, emissiveIntensity: 0.95, metalness: 0.4, roughness: 0.4 });
  const link = new TorusGeometry(0.26, 0.085, 6, 12).scale(0.8, 1.5, 1);
  const links = fixtures.flatMap((fixture) => {
    const [x, y, z] = fixture.path.points;
    const from = toScene(fixture.to ?? [x, y, z]).add(new Vector3(0, 0.5, 0));
    const to = toScene([x, y, z]);
    const floor = to.y + 0.12;
    to.add(new Vector3(from.x - to.x, 0, from.z - to.z).setLength(MOUTH.inside)).y += MOUTH.height;
    const count = Math.round(from.distanceTo(to) / LINK);
    /* it hangs through a bit */
    const at = (index: number) => from.clone().lerp(to, index / count).add(new Vector3(0, -Math.sin((index / count) * Math.PI) * 0.7, 0));
    const aside = new Vector3(to.z - from.z, 0, from.x - to.x).normalize();
    const loops = [1, -1].map((side) => new CatmullRomCurve3(LOOPS.map(([away, height]) => to.clone().addScaledVector(aside, side * away).setY(floor - 0.12 + height))));
    const ends = loops.flatMap((loop) => {
      const own = Math.round(loop.getLength() / LINK);
      return Array.from({ length: own }, (_, index) => [loop.getPointAt(index / own), loop.getPointAt((index + 1) / own)]);
    });
    return [...Array.from({ length: count }, (_, index) => [at(index), at(index + 1)]), ...ends].map(([start, end], index) => {
      const turn = new Quaternion().setFromUnitVectors(UP, end.clone().sub(start).normalize()).multiply(new Quaternion().setFromAxisAngle(UP, (index % 2) * (Math.PI / 2)));
      return { fixture, turn, place: start.lerp(end, 0.5), floor };
    });
  });
  const mesh = instances(link, glow, links.map(() => new Matrix4()));
  const [matrix, place, scale] = [new Matrix4(), new Vector3(), new Vector3()];
  return {
    object: mesh,
    update: (time) => {
      links.forEach((entry, index) => {
        const broken = brokenFor(entry.fixture, time);
        place.copy(entry.place);
        if (broken) place.y = Math.max(entry.floor, place.y - (GRAVITY / 2) * broken ** 2);
        const size = broken === undefined ? 1 : Math.max(0, 1 - Math.max(0, broken - FALL_SECONDS));
        mesh.setMatrixAt(index, matrix.compose(place, entry.turn, scale.setScalar(size)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
};
