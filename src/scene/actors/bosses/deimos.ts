/*
 * Deimos: a hunched giant with the horns of a ram and a mane of quills. Pale arms of people grow around his chest, his back glows through
 * cracks and is bound with chains, and a lantern hangs from each of his hands. After docs/bosses/real_boss_models/deimos.png.
 */
import { Group, Matrix4, Quaternion, Vector3, type BufferGeometry } from "three";
import { boulder, cone, join, plate, ring, shard, tube } from "../../figure/geometry.ts";
import type { ActorPose, Body } from "../body.ts";
import { glowing, metal, rough } from "../creature.ts";
import { Flail } from "../flail.ts";
import { around, both, nodding, Sculpture, stepping, striking, waving, type Limb } from "../sculpture.ts";
import { chain, curved, mirrored, type Point } from "./bones.ts";
import { vein } from "./traced.ts";

export interface DeimosColors {
  skin: number;
  quills: number;
}

const QUILLS = 170;
/** Where all quills come from, at the front of his head */
const CROWN = new Vector3(0, 0.62, 0.78).normalize();
const HOOD = { center: new Vector3(0, 1.66, 0.02), size: new Vector3(0.36, 0.22, 0.28) };

/** Long and pointed, with its root at the origin and its tip up. It bends to the front. */
function quill(width: number, length: number, bend: number): BufferGeometry {
  const leaf = plate([[-width * 0.3, 0], [width * 0.3, 0], [width * 0.5, length * 0.3], [width * 0.36, length * 0.62], [0, length], [-width * 0.36, length * 0.62], [-width * 0.5, length * 0.3]], width * 0.1, width * 0.08);
  const spine = tube([[0, 0, width * 0.08], [0, length * 0.5, width * 0.12], [0, length * 1.04, 0]], [width * 0.13, width * 0.11, 0.003], 4);
  for (const { attributes: { position } } of [leaf, spine]) {
    for (let index = 0; index < position.count; index++) position.setZ(index, position.getZ(index) + (Math.max(0, position.getY(index)) / length) ** 2 * bend);
  }
  return join(leaf, spine);
}

/** They lie over each other like the feathers of a bird, and get longer to the back. */
function hood(): BufferGeometry[] {
  const quills: BufferGeometry[] = [];
  for (let index = 0; index < QUILLS; index++) {
    const height = 1 - ((index + 0.5) / QUILLS) * 2;
    const turn = index * 2.399963;
    const normal = new Vector3(Math.cos(turn) * Math.sqrt(1 - height ** 2), height, Math.sin(turn) * Math.sqrt(1 - height ** 2));
    const away = normal.angleTo(CROWN);
    const isFace = normal.z > 0.2 && normal.y < 0.36 && Math.abs(normal.x) < 0.75;
    if (isFace || away > (normal.z < -0.1 ? 1.35 : 2.45) || normal.y < -0.72) continue;
    const flow = normal.clone().sub(CROWN).projectOnPlane(normal).normalize();
    /* the tips stand off */
    const up = flow.multiplyScalar(Math.cos(0.42)).addScaledVector(normal, Math.sin(0.42));
    const out = normal.clone().projectOnPlane(up).normalize();
    const [length, width] = [0.2 + Math.min(1, away / 1.7) * 0.2 + (index % 5) * 0.03, 0.07 + Math.min(1, away / 1.7) * 0.035];
    const matrix = new Matrix4().makeBasis(new Vector3().crossVectors(up, out), up, out).setPosition(normal.multiply(HOOD.size).multiplyScalar(0.94).add(HOOD.center));
    quills.push(quill(width, length, -length * 0.16).applyMatrix4(matrix));
  }
  return quills;
}

/** An arm of somebody else, that holds on to him */
function paleArm(points: Point[], turn: number): { skin: BufferGeometry[]; cuff: BufferGeometry[] } {
  const [wrist, before] = [new Vector3(...points.at(-1)!), new Vector3(...points.at(-2)!)];
  const along = wrist.clone().sub(before).normalize();
  const side = new Vector3().crossVectors(along, new Vector3(0, Math.sin(turn), Math.cos(turn))).normalize();
  const palm = wrist.clone().addScaledVector(along, 0.045);
  const fingers = [-1.4, -0.5, 0.4, 1.3].map((finger): Point[] => {
    const root = palm.clone().addScaledVector(side, finger * 0.017).addScaledVector(along, 0.02);
    const middle = root.clone().addScaledVector(along, 0.045).addScaledVector(side, finger * 0.006);
    return [root.toArray() as Point, middle.toArray() as Point, middle.clone().addScaledVector(along, 0.03).add(new Vector3(0, -0.008, -0.022)).toArray() as Point];
  });
  const thumb = [palm.clone().addScaledVector(side, -0.03), palm.clone().addScaledVector(side, -0.06).addScaledVector(along, 0.03), palm.clone().addScaledVector(side, -0.062).addScaledVector(along, 0.06)].map((point) => point.toArray() as Point);
  const part = before.clone().lerp(wrist, 0.82);
  const cuff = ring(0.034, 0.015).applyMatrix4(new Matrix4().makeBasis(side, new Vector3().crossVectors(along, side), along).setPosition(part));
  return { skin: [tube(points, [0.052, 0.045, 0.043, 0.036, 0.024], 8), boulder(0.066, 0.056, 0.068, 3, 0.1, 3).translate(...palm.toArray()), ...[...fingers, thumb].map((finger) => tube(finger, [0.0115, 0.0105, 0.006], 5))], cuff: [cuff] };
}

const ARMS: { points: Point[]; turn: number }[] = [
  /* one reaches up beside his face */
  { points: [[0.24, 1.44, 0.28], [0.44, 1.34, 0.46], [0.4, 1.55, 0.54]], turn: 0.9 },
  { points: [[0.32, 1.42, 0.16], [0.36, 1.24, 0.34], [0.13, 1.3, 0.45]], turn: 0.3 },
  { points: [[0.34, 1.3, 0.14], [0.34, 1.08, 0.36], [0.09, 1.13, 0.45]], turn: -0.2 },
  { points: [[0.3, 1.14, 0.18], [0.26, 0.92, 0.36], [0.02, 0.99, 0.42]], turn: 0.5 },
];

/** A crack in his skin that glows, along a line */
const crack = (points: Point[], seed: number, thick = 0.016) => vein(points, points.map(() => 0.03), Math.PI, seed, thick);

/** Links of a chain along a line */
const links = (points: Point[], count: number, size = 0.03) => chain(points, [size, size], count, (radius, length, index) => ring(radius, radius * 0.34).scale(1, length / radius / 1.5, 1).rotateY((index * Math.PI) / 2));

/** The horn of a ram: it leaves the head to the side, curves down and ends beside the shoulder. It is ridged, and its tip glows. */
function ramHorn(side: 1 | -1): { horn: BufferGeometry[]; tip: BufferGeometry[] } {
  const line = mirrored([[0.12, 1.7, 0.12], [0.4, 1.89, -0.04], [0.72, 1.86, -0.1], [0.96, 1.67, -0.02], [1.03, 1.45, 0.1]], side);
  const radii = [0.12, 0.125, 0.105, 0.088, 0.068];
  return {
    horn: [tube(line, radii, 10), ...chain(line, radii, 20, (radius, _, index) => ring(radius * 0.99, radius * (index % 2 ? 0.14 : 0.09)).rotateX(Math.PI / 2))],
    tip: [tube(mirrored([[1.02, 1.48, 0.09], [1.05, 1.29, 0.2], [0.98, 1.17, 0.35], [0.85, 1.16, 0.47]], side), [0.072, 0.055, 0.032, 0.004], 8)],
  };
}

/** A muscular back: two short horns stand on it, its spine glows, and chains cross over it */
function back(skins: Skins): Limb["shapes"] {
  return [
    [skins.back,
      /* the great muscle between neck and shoulders, the blades and the flanks, with a groove in the middle */
      ...both((side) => join(
        boulder(0.42, 0.28, 0.34, 21 + side, 0.12, 4).rotateZ(-side * 0.4).translate(side * 0.19, 1.63, -0.14),
        boulder(0.4, 0.42, 0.26, 23 + side, 0.1, 4).rotateZ(side * 0.25).translate(side * 0.235, 1.42, -0.24),
        boulder(0.3, 0.52, 0.24, 25 + side, 0.1, 4).rotateZ(side * 0.36).translate(side * 0.19, 1.16, -0.21),
        boulder(0.2, 0.34, 0.2, 27 + side, 0.1, 4).translate(side * 0.1, 0.96, -0.15),
        boulder(0.24, 0.2, 0.16, 29 + side, 0.14, 3).translate(side * 0.4, 1.4, -0.22),
      )).flat()],
    [skins.glow,
      crack([[0, 0.9, -0.24], [0, 1.08, -0.31], [0, 1.28, -0.375], [0, 1.46, -0.39], [0, 1.62, -0.34], [0, 1.76, -0.22]], 3, 0.026),
      ...both((side) => join(
        crack([[side * 0.015, 1.22, -0.37], [side * 0.08, 1.4, -0.4], [side * 0.17, 1.52, -0.39], [side * 0.24, 1.6, -0.35]], 5 + side),
        crack([[side * 0.02, 1.14, -0.34], [side * 0.14, 1.22, -0.36], [side * 0.27, 1.3, -0.33], [side * 0.37, 1.42, -0.29]], 8 + side, 0.012),
        crack([[side * 0.01, 1.04, -0.29], [side * 0.11, 1.06, -0.3], [side * 0.2, 1.12, -0.28]], 11 + side, 0.009),
        /* they glow where the horns break through */
        ring(0.082, 0.02).rotateX(Math.PI / 2 - 0.55).translate(side * 0.23, 1.63, -0.34),
      ))],
    [skins.horn, ...both((side) => curved([[side * 0.23, 1.58, -0.3], [side * 0.27, 1.82, -0.42], [side * 0.26, 1.98, -0.42], [side * 0.22, 2.12, -0.36]], 0.085, 9))],
    [skins.iron, ...both((side) => links([[side * 0.46, 1.6, -0.14], [side * 0.26, 1.46, -0.39], [0, 1.26, -0.43], [-side * 0.22, 1.06, -0.34], [-side * 0.34, 0.92, -0.1]], 24)).flat(), ...links([[-0.34, 0.92, -0.14], [0, 0.88, -0.27], [0.34, 0.92, -0.14]], 14)],
  ];
}

function torso(skins: Skins): Limb {
  const arms = both((side) => ARMS.map(({ points, turn }, index) => paleArm(mirrored(points, side).map(([x, y, z]): Point => [x, y - (side < 0 ? 0.05 + index * 0.012 : 0), z + (side < 0 ? 0.02 : 0)]), turn * side))).flat();
  const horns = both(ramHorn);
  return {
    motion: waving("x", 0.02, 1.4),
    shapes: [
      /* broad at the shoulders and narrow at the waist */
      [skins.skin, tube([[0, 0.78, -0.06], [0, 1, -0.02], [0, 1.26, 0.04], [0, 1.5, -0.02], [0, 1.66, -0.08]], [0.22, 0.25, 0.34, 0.33, 0.15], 16), ...both((side) => boulder(0.36, 0.34, 0.36, 4).translate(side * 0.42, 1.44, -0.02))],
      ...back(skins),
      [skins.dark, boulder(0.36, 0.58, 0.12, 7, 0.16).translate(0, 1.14, 0.33), tube([[0, 0.92, -0.04], [0, 0.82, -0.04]], [0.27, 0.27], 14)],
      [skins.pale, boulder(0.56, 0.54, 0.2, 17, 0.1, 4).translate(0, 1.2, 0.27), ...arms.flatMap(({ skin }) => skin), ...both((side) => boulder(0.17, 0.42, 0.12, 5, 0.18).rotateZ(side * 0.2).translate(side * 0.23, 1.16, 0.28))],
      [skins.leather, ...arms.flatMap(({ cuff }) => cuff),
        /* a belt, and ragged cloth that hangs from it in front and behind */
        ring(0.275, 0.042).rotateX(Math.PI / 2).translate(0, 0.86, -0.02),
        plate([[-0.14, 0], [0.14, 0], [0.13, -0.3], [0.07, -0.26], [0.03, -0.56], [-0.04, -0.34], [-0.09, -0.46], [-0.13, -0.22]], 0.022).rotateX(-0.2).translate(0, 0.86, 0.29),
        plate([[-0.15, 0], [0.15, 0], [0.12, -0.36], [0.06, -0.3], [-0.01, -0.62], [-0.05, -0.36], [-0.13, -0.44]], 0.022).rotateX(0.08).translate(0, 0.86, -0.31)],
      [skins.steel, ...around(11, (angle) => plate([[-0.075, 0.05], [0.075, 0.05], [0.07, -0.06], [0, -0.17], [-0.07, -0.06]], 0.03).rotateX(-0.3).translate(0, 0.83, 0.27).rotateY(angle))],
      [skins.quills, ...hood(),
        /* quills run down between the horns on his back */
        ...[0, 1, 2].map((index) => curved([[0, 1.78 - index * 0.07, -0.16 - index * 0.09], [0, 1.9 - index * 0.09, -0.3 - index * 0.08], [0, 1.94 - index * 0.13, -0.44 - index * 0.06]], 0.035 - index * 0.006, 5))],
      [skins.horn, ...horns.flatMap(({ horn }) => horn)],
      [skins.tip, ...horns.flatMap(({ tip }) => tip)],
      /* chains are wound around his chest */
      [skins.iron, ...[[1.08, 0.07], [1.0, -0.08]].flatMap(([y, lean]) => links([[-0.42, y + lean, 0.14], [-0.22, y + lean * 0.4, 0.47], [0, y, 0.53], [0.22, y - lean * 0.4, 0.47], [0.42, y - lean, 0.14]], 26, 0.026))],
      [skins.iron, ...both((side) => links([[side * 0.3, 0.86, 0.2], [side * 0.16, 0.72, 0.36], [0, 0.7, 0.38]], 7, 0.024)).flat()],
      /* the emblem on his belt */
      [skins.light, ...both((side) => [plate([[0, 0], [side * 0.075, 0.03], [side * 0.075, 0.014], [0, -0.018]], 0.02), plate([[side * 0.075, 0.03], [side * 0.05, -0.05], [0, -0.1], [0, -0.082], [side * 0.036, -0.044], [side * 0.058, 0.02]], 0.02), plate([[side * 0.03, 0], [side * 0.042, 0], [0, -0.066], [0, -0.05]], 0.02)]).flat().map((part) => part.scale(1.1, 1.1, 1).rotateX(-0.2).translate(0, 0.89, 0.41))],
    ],
  };
}

const head = ({ face, dark, pale, light, quills, mane }: Skins): Limb => ({
  at: [0, 1.46, 0.3], size: 1.12, motion: nodding(0.3),
  shapes: [
    [dark, boulder(0.36, 0.3, 0.3, 3).translate(0, 0.02, 0), boulder(0.17, 0.1, 0.16, 8).translate(0, 0.065, 0.13), boulder(0.21, 0.09, 0.18, 6).rotateX(0.28).translate(0, -0.13, 0.1)],
    [face, boulder(0.22, 0.13, 0.09, 5).translate(0, -0.035, 0.13), boulder(0.19, 0.05, 0.14, 12).rotateX(0.28).translate(0, -0.115, 0.13), ...both((side) => boulder(0.09, 0.1, 0.07, 15).translate(side * 0.11, 0.03, 0.12))],
    [quills, ...both((side) => [curved([[side * 0.05, 0.12, 0.13], [side * 0.13, 0.16, 0.12], [side * 0.24, 0.15, 0.02]], 0.03), curved([[side * 0.03, 0.15, 0.12], [side * 0.08, 0.24, 0.1], [side * 0.14, 0.33, -0.02]], 0.03), curved([[side * 0.13, -0.08, 0.06], [side * 0.22, -0.14, 0.04], [side * 0.3, -0.13, -0.06]], 0.028)]).flat()],
    [pale, ...[-0.075, -0.045, -0.015, 0.015, 0.045, 0.075].flatMap((x) => [cone(0.011, 0.06, 4).rotateX(Math.PI).translate(x, 0.005, 0.19 - Math.abs(x) * 0.5), cone(0.011, 0.055, 4).translate(x, -0.075, 0.185 - Math.abs(x) * 0.5)])],
    [light, ...both((side) => shard(0.064, 0.042, 0.036).rotateZ(side * 0.35).translate(side * 0.07, 0.105, 0.168))],
    /* a fan of long quills stands up from his brow */
    [mane, ...[-1.35, -1.05, -0.75, -0.45, -0.15, 0.15, 0.45, 0.75, 1.05, 1.35].map((angle, index) => {
      const [across, up, long] = [Math.sin(angle), Math.cos(angle), 0.3 + (index % 2) * 0.07];
      return curved([[across * 0.1, 0.13 + up * 0.04, 0.1], [across * 0.24, 0.16 + up * 0.2, 0.07], [across * (0.24 + long * 0.62), 0.14 + up * (0.2 + long * 0.66), -0.06]], 0.036, 6);
    })],
  ],
});

/** Stretched out to the sides, so that the lanterns hang next to him */
const arms = (skins: Skins, hands: Group[]): Limb[] => both((side): Limb => {
  const forearm: Point[] = mirrored([[0.36, -0.2, 0.08], [0.45, -0.36, 0.2], [0.46, -0.5, 0.31]], side);
  /* spikes that stand out from a bracer around the arm */
  const spikes = (center: Point, radius: number, count: number) => around(count, (angle) => cone(0.022, 0.12, 5).translate(0, radius + 0.05, 0).rotateZ(angle).translate(...center));
  return {
    at: [side * 0.46, 1.42, 0], motion: striking(side, 1.5),
    shapes: [
      [skins.flesh, tube(mirrored([[0, 0, 0], [0.17, -0.01, 0], [0.36, -0.2, 0.08]], side), [0.19, 0.17, 0.12], 10), boulder(0.34, 0.32, 0.34, 14).translate(side * 0.06, 0.02, 0), boulder(0.3, 0.26, 0.3, 16, 0.12, 4).translate(side * 0.21, -0.06, 0.02)],
      [skins.glow, crack(mirrored([[0.02, 0.1, -0.16], [0.16, 0.05, -0.18], [0.27, -0.08, -0.12], [0.34, -0.2, -0.05]], side), 21 + side, 0.012), crack(mirrored([[0.1, 0.17, -0.04], [0.2, 0.13, 0.04], [0.32, -0.02, 0.1]], side), 24 + side, 0.009)],
      [skins.skin, tube(forearm, [0.12, 0.14, 0.085], 10), boulder(0.16, 0.14, 0.18, 4).translate(side * 0.465, -0.55, 0.34)],
      [skins.quills, ...[-0.05, 0, 0.05].map((x) => curved([[side * 0.465 + x, -0.57, 0.4], [side * 0.465 + x * 1.2, -0.65, 0.43], [side * 0.465 + x, -0.69, 0.37]], 0.022, 5))],
      /* a long bracer of black iron on the forearm, and chains around the upper arm */
      [skins.iron, tube(mirrored([[0.41, -0.29, 0.14], [0.45, -0.37, 0.21], [0.46, -0.47, 0.29]], side), [0.146, 0.15, 0.11], 10), ...chain(forearm, [0.15, 0.155, 0.11], 3, (radius, _, index) => ring(radius, 0.02).rotateX(Math.PI / 2 + (index % 2 ? 0.14 : -0.14))), ...spikes([side * 0.43, -0.33, 0.17], 0.11, 7), ...spikes([side * 0.46, -0.45, 0.27], 0.085, 6),
        ...chain(mirrored([[0.14, -0.01, 0], [0.24, -0.08, 0.03], [0.33, -0.17, 0.07]], side), [0.19, 0.165, 0.135], 3, (radius, _, index) => ring(radius, 0.018).rotateX(Math.PI / 2 + (index % 2 ? 0.2 : -0.2)))],
      [skins.quills, ...[0, 1, 2, 3].map((index) => quill(0.09, 0.24 - index * 0.03, 0.05).rotateX(-0.75).rotateZ(-side * (0.9 + index * 0.24)).translate(side * (0.08 + index * 0.075), 0.13 - index * 0.04, -0.05))],
    ],
    limbs: [{ at: [side * 0.465, -0.6, 0.37], motion: (part) => void (hands[side > 0 ? 0 : 1] = part), shapes: [] }],
  };
});

/** Bent like those of an animal: the knees to the front, the heels high, and claws */
const legs = ({ dark, leather, quills, steel }: Skins): Limb[] => both((side): Limb => {
  const [knee, heel, foot]: Point[] = mirrored([[0.14, -0.33, 0.17], [0.17, -0.6, -0.1], [0.2, -0.78, 0.07]], side);
  const armor = (width: number, length: number) => plate([[-width, length * 0.4], [width, length * 0.4], [width * 1.15, -length * 0.2], [0, -length * 0.6], [-width * 1.15, -length * 0.2]], 0.03);
  return {
    at: [side * 0.19, 0.84, -0.04], motion: stepping(side > 0 ? 0 : 1, 0.36),
    shapes: [
      [dark, tube([[0, 0.04, 0], [side * 0.08, -0.16, 0.11], knee], [0.2, 0.165, 0.12], 11), tube([knee, [side * 0.16, -0.46, 0], heel], [0.12, 0.11, 0.075], 9), tube([heel, foot], [0.075, 0.08], 8), boulder(0.21, 0.12, 0.3, 5).translate(foot[0], foot[1] + 0.005, foot[2] + 0.05)],
      [steel,
        /* plates on the thigh, the knee and the shin */
        armor(0.11, 0.22).rotateX(-0.5).translate(side * 0.11, -0.17, 0.24),
        armor(0.085, 0.16).rotateX(-0.1).translate(knee[0], knee[1] + 0.02, knee[2] + 0.12),
        armor(0.07, 0.26).rotateX(0.55).translate(side * 0.16, -0.49, 0.1),
        ...[0, 1].map((row) => armor(0.09, 0.2).rotateY(side * 1.4).rotateX(-0.3).translate(side * (0.24 + row * 0.02), -0.13 - row * 0.2, 0.07))],
      [quills,
        cone(0.04, 0.2, 5).rotateX(1.1).translate(knee[0], knee[1] + 0.02, knee[2] + 0.2),
        cone(0.035, 0.16, 5).rotateX(-1.6).translate(heel[0], heel[1], heel[2] - 0.12),
        ...[-0.07, 0, 0.07].map((x) => curved([[foot[0] + x, foot[1], foot[2] + 0.17], [foot[0] + x * 1.3, foot[1] + 0.01, foot[2] + 0.26], [foot[0] + x * 1.45, foot[1] - 0.055, foot[2] + 0.32]], 0.026, 5))],
      [leather, ...[[-0.1, 0.8], [-0.28, 1.2], [-0.52, 1.0]].map(([y, lean], index) => cone(0.035, 0.18, 5).rotateZ(-side * lean).translate(side * (0.3 + index * 0.01), y, 0.08 - index * 0.06))],
    ],
  };
});

const skinsOf = ({ skin, quills }: DeimosColors) => ({
  skin: rough(skin, { roughness: 0.75 }, { contrast: 0.9 }), quills: rough(quills, { roughness: 0.62, metalness: 0.2 }, { contrast: 0.9, grain: [1, 0.4, 1] }), dark: rough(0x1f1917, { roughness: 0.8 }), pale: rough(0xc9aa9c, { roughness: 0.7 }, { contrast: 0.5, depth: 0.5 }),
  flesh: rough(0x6e2c1e, { roughness: 0.55, emissive: 0x6a1804, emissiveIntensity: 0.3 }, { contrast: 1.4 }), face: rough(0x8a4440, { roughness: 0.6 }, { contrast: 1 }), steel: metal(0x3e3d3a, { roughness: 0.45, metalness: 0.65 }), back: rough(0x5e3a38, { roughness: 0.62 }, { contrast: 1.3, depth: 1.3 }), leather: rough(0x221f1d, { roughness: 0.6, metalness: 0.3 }), horn: rough(0x55483a, { roughness: 0.55, metalness: 0.15 }, { contrast: 1.2 }), tip: rough(0xb8481a, { roughness: 0.5, emissive: 0x9a2c04, emissiveIntensity: 0.6 }), glow: glowing(0xff5410, 1.5), mane: rough(0x6a6650, { roughness: 0.6, metalness: 0.15 }, { contrast: 1.1 }), iron: metal(0x4a484e), light: glowing(0xff2218, 1.7),
});
type Skins = ReturnType<typeof skinsOf>;

const MIND_CRUSH = 37613;
/** How often the maces go around during one cast */
const MIND_CRUSH_TURNS = 7;

export class DeimosBody implements Body {
  readonly root;
  readonly height: number;
  readonly loose = new Group();
  private readonly hands: Group[] = [];
  private readonly flails: Flail[] = [];
  private readonly sculpture: Sculpture;
  private readonly lanterns: Pick<Skins, "iron" | "light">;

  /** The ground is higher than the feet of the giant, who stands next to the platform. */
  constructor(
    private readonly scale: number,
    colors: DeimosColors,
    private readonly sunk = 0,
  ) {
    const skins = skinsOf(colors);
    this.sculpture = new Sculpture({ height: 2, limbs: [{ motion: waving("z", 0.015, 0.9), shapes: [], limbs: [torso(skins), head(skins), ...arms(skins, this.hands)] }, ...legs(skins)] }, scale);
    this.root = this.sculpture.root;
    this.height = this.sculpture.height;
    this.lanterns = skins;
  }

  update(pose: ActorPose, elapsed: number): void {
    this.sculpture.update(pose, elapsed);
    /* the first motion tells where the hands are */
    if (this.flails.length === 0) {
      for (const hand of this.hands) this.flails.push(new Flail(hand, 0.52 * this.scale, 0.15 * this.scale, this.lanterns.iron, this.lanterns.light));
      this.loose.add(...this.flails.map((flail) => flail.group));
    }
    const ground = this.root.getWorldPosition(new Vector3()).y + this.sunk;
    /* while he crushes minds, he swings his maces around */
    const crush = pose.action?.skill === MIND_CRUSH ? pose.action.progress : undefined;
    const ahead = new Vector3(0, 0, 1).applyQuaternion(this.root.getWorldQuaternion(new Quaternion()));
    this.flails.forEach((flail, index) => {
      const whirl = crush === undefined ? undefined : { angle: crush * MIND_CRUSH_TURNS * Math.PI * 2 + index * Math.PI, strength: Math.max(0, Math.min(1, crush * 8, (1 - crush) * 8)), ahead };
      flail.update(elapsed, ground, whirl);
    });
  }

  setOpacity(opacity: number): void {
    this.sculpture.setOpacity(opacity);
    for (const flail of this.flails) flail.group.visible = opacity > 0.5;
  }
}
