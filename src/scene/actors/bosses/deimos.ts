/* Deimos: a hunched giant under a hood of quills. Pale arms of people grow around his chest, and a lantern hangs from each of his hands. */
import { Group, Matrix4, Quaternion, Vector3, type BufferGeometry } from "three";
import { boulder, cone, join, plate, ring, shard, tube } from "../../figure/geometry.ts";
import type { ActorPose, Body } from "../body.ts";
import { glowing, metal, rough } from "../creature.ts";
import { Flail } from "../flail.ts";
import { around, both, nodding, Sculpture, stepping, striking, waving, type Limb } from "../sculpture.ts";
import { chain, curved, mirrored, type Point } from "./bones.ts";

export interface DeimosColors {
  skin: number;
  quills: number;
}

const QUILLS = 230;
/** Where all quills come from, at the front of his head */
const CROWN = new Vector3(0, 0.62, 0.78).normalize();
const HOOD = { center: new Vector3(0, 1.42, -0.16), size: new Vector3(0.72, 0.36, 0.44) };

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
    const [length, width] = [0.22 + Math.min(1, away / 1.7) * 0.28 + (index % 5) * 0.022, 0.1 + Math.min(1, away / 1.7) * 0.055];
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
  { points: [[0.32, 1.42, 0.16], [0.36, 1.24, 0.34], [0.13, 1.3, 0.45]], turn: 0.3 },
  { points: [[0.34, 1.3, 0.14], [0.34, 1.08, 0.36], [0.09, 1.13, 0.45]], turn: -0.2 },
  { points: [[0.3, 1.14, 0.18], [0.26, 0.92, 0.36], [0.02, 0.99, 0.42]], turn: 0.5 },
];

function torso(skins: Skins): Limb {
  const arms = both((side) => ARMS.map(({ points, turn }, index) => paleArm(mirrored(points, side).map(([x, y, z]): Point => [x, y - (side < 0 ? 0.05 + index * 0.012 : 0), z + (side < 0 ? 0.02 : 0)]), turn * side))).flat();
  return {
    motion: waving("x", 0.02, 1.4),
    shapes: [
      [skins.skin, tube([[0, 0.78, -0.06], [0, 1, 0], [0, 1.26, 0.04], [0, 1.5, -0.02], [0, 1.66, -0.1]], [0.25, 0.33, 0.38, 0.34, 0.16], 16), ...both((side) => boulder(0.36, 0.36, 0.36, 4).translate(side * 0.42, 1.4, 0)), boulder(0.95, 0.62, 0.66, 9, 0.12).translate(0, 1.36, -0.16)],
      /* his back is pale and swollen */
      [skins.back, boulder(0.98, 0.84, 0.5, 21, 0.16, 5).translate(0, 1.27, -0.22), ...both((side) => [0, 1, 2].map((row) => boulder(0.26 - row * 0.04, 0.2, 0.18, 30 + row, 0.2, 3).translate(side * (0.2 - row * 0.03), 1.46 - row * 0.19, -0.42 + row * 0.03))).flat()],
      [skins.dark, boulder(0.36, 0.58, 0.12, 7, 0.16).translate(0, 1.14, 0.355), tube([[0, 0.9, -0.05], [0, 0.82, -0.05]], [0.33, 0.3], 14)],
      [skins.pale, boulder(0.62, 0.56, 0.2, 17, 0.1, 4).translate(0, 1.2, 0.3), ...arms.flatMap(({ skin }) => skin), ...both((side) => boulder(0.17, 0.42, 0.12, 5, 0.18).rotateZ(side * 0.2).translate(side * 0.25, 1.16, 0.3))],
      [skins.leather, ...arms.flatMap(({ cuff }) => cuff), ...around(11, (angle) => plate([[-0.075, 0.06], [0.075, 0.06], [0.09, -0.1], [0, -0.3], [-0.09, -0.1]], 0.03).rotateX(-0.32).translate(0, 0.84, 0.31).rotateY(angle))],
      [skins.quills, ...hood()],
      /* bone that stands up from his shoulders behind the head, and a great glowing claw over his left one */
      [skins.horn, ...[-1.25, -0.85, -0.5, -0.18, 0.18, 0.5, 0.85, 1.25].map((angle, index) => curved([[Math.sin(angle) * 0.3, 1.62, -0.06], [Math.sin(angle) * 0.56, 1.66 + Math.cos(angle) * 0.24, -0.08], [Math.sin(angle) * 0.76, 1.66 + Math.cos(angle) * 0.34 - (index % 2) * 0.07, 0.04]], 0.085 - (index % 2) * 0.015, 8))],
      [skins.flesh, tube([[0.3, 1.6, -0.28], [0.64, 1.92, -0.3], [0.96, 1.9, -0.2], [1.16, 1.66, -0.06]], [0.17, 0.13, 0.095, 0.065], 9)],
      [skins.tip, ...[-0.07, 0.02, 0.1].map((spread) => curved([[1.14, 1.68, -0.06 + spread * 0.5], [1.24 + spread, 1.55, 0.02 + spread], [1.2 + spread * 1.6, 1.42, 0.06 + spread]], 0.04, 6))],
      /* chains are wound around his chest */
      [skins.iron, ...[[1.04, 0.07], [0.98, -0.08]].flatMap(([y, lean]) => chain([[-0.4, y + lean, 0.2], [-0.2, y + lean * 0.4, 0.5], [0, y, 0.55], [0.2, y - lean * 0.4, 0.5], [0.4, y - lean, 0.2]], [0.019, 0.019], 21, (radius, length, index) => ring(radius, 0.006).scale(1, length / radius / 1.7, 1).rotateZ(Math.PI / 2).rotateY(index * Math.PI / 2)))],
      [skins.iron, ...both((side) => chain([[side * 0.36, 0.86, 0.22], [side * 0.18, 0.74, 0.38], [0, 0.72, 0.4]], [0.02, 0.02], 7, (radius, length, index) => ring(radius, 0.007).scale(1, length / radius / 1.7, 1).rotateY(index * Math.PI / 2))).flat()],
      /* the emblem on his belt */
      [skins.light, ...both((side) => [plate([[0, 0], [side * 0.075, 0.03], [side * 0.075, 0.014], [0, -0.018]], 0.02), plate([[side * 0.075, 0.03], [side * 0.05, -0.05], [0, -0.1], [0, -0.082], [side * 0.036, -0.044], [side * 0.058, 0.02]], 0.02), plate([[side * 0.03, 0], [side * 0.042, 0], [0, -0.066], [0, -0.05]], 0.02)]).flat().map((part) => part.scale(1.25, 1.25, 1).rotateX(-0.2).translate(0, 0.88, 0.4))],
    ],
  };
}

const head = ({ face, dark, pale, light, quills }: Skins): Limb => ({
  at: [0, 1.46, 0.3], size: 1.12, motion: nodding(0.3),
  shapes: [
    [dark, boulder(0.36, 0.3, 0.3, 3).translate(0, 0.02, 0), boulder(0.17, 0.1, 0.16, 8).translate(0, 0.065, 0.13), boulder(0.21, 0.09, 0.18, 6).rotateX(0.28).translate(0, -0.13, 0.1)],
    [face, boulder(0.22, 0.13, 0.09, 5).translate(0, -0.035, 0.13), boulder(0.19, 0.05, 0.14, 12).rotateX(0.28).translate(0, -0.115, 0.13), ...both((side) => boulder(0.09, 0.1, 0.07, 15).translate(side * 0.11, 0.03, 0.12))],
    [quills, ...both((side) => [curved([[side * 0.05, 0.12, 0.13], [side * 0.13, 0.16, 0.12], [side * 0.24, 0.15, 0.02]], 0.03), curved([[side * 0.03, 0.15, 0.12], [side * 0.08, 0.24, 0.1], [side * 0.14, 0.33, -0.02]], 0.03), curved([[side * 0.13, -0.08, 0.06], [side * 0.22, -0.14, 0.04], [side * 0.3, -0.13, -0.06]], 0.028)]).flat()],
    [pale, ...[-0.075, -0.045, -0.015, 0.015, 0.045, 0.075].flatMap((x) => [cone(0.011, 0.06, 4).rotateX(Math.PI).translate(x, 0.005, 0.19 - Math.abs(x) * 0.5), cone(0.011, 0.055, 4).translate(x, -0.075, 0.185 - Math.abs(x) * 0.5)])],
    [light, ...both((side) => shard(0.05, 0.034, 0.03).rotateZ(side * 0.35).translate(side * 0.07, 0.105, 0.165))],
  ],
});

/** Stretched out to the sides, so that the lanterns hang next to him */
const arms = (skins: Skins, hands: Group[]): Limb[] => both((side): Limb => {
  const forearm: Point[] = mirrored([[0.36, -0.2, 0.08], [0.45, -0.36, 0.2], [0.46, -0.5, 0.31]], side);
  return {
    at: [side * 0.46, 1.42, 0], motion: striking(side, 1.5),
    shapes: [
      [skins.flesh, tube(mirrored([[0, 0, 0], [0.17, -0.01, 0], [0.36, -0.2, 0.08]], side), [0.19, 0.175, 0.12], 10), boulder(0.3, 0.3, 0.3, 14).translate(side * 0.06, 0.01, 0)],
      [skins.skin, tube(forearm, [0.12, 0.13, 0.082], 10), boulder(0.15, 0.13, 0.17, 4).translate(side * 0.465, -0.55, 0.34), ...[-0.045, 0, 0.045].map((x) => curved([[side * 0.465 + x, -0.57, 0.4], [side * 0.465 + x * 1.2, -0.64, 0.42], [side * 0.465 + x, -0.68, 0.37]], 0.022, 5))],
      [skins.iron, ...chain(forearm, [0.13, 0.135, 0.09], 9, (radius, _, index) => ring(radius, 0.018).rotateX(Math.PI / 2 + (index % 2 ? 0.22 : -0.22))), ...chain(forearm, [0.12, 0.09], 3, (radius, _, index) => cone(0.028, 0.13, 5).rotateZ(-side * Math.PI / 2).translate(side * (radius + 0.05), 0, 0).rotateY(index * 1.1))],
      [skins.quills, ...[0, 1, 2, 3].map((index) => quill(0.1, 0.27 - index * 0.03, 0.05).rotateX(-0.75).rotateZ(-side * (0.9 + index * 0.24)).translate(side * (0.08 + index * 0.075), 0.12 - index * 0.04, -0.05))],
    ],
    limbs: [{ at: [side * 0.465, -0.6, 0.37], motion: (part) => void (hands[side > 0 ? 0 : 1] = part), shapes: [] }],
  };
});

const legs = ({ dark, leather, quills, steel }: Skins): Limb[] => both((side): Limb => ({
  at: [side * 0.2, 0.84, -0.04], motion: stepping(side > 0 ? 0 : 1, 0.36),
  shapes: [
    [dark, tube([[0, 0.04, 0], [side * 0.1, -0.2, 0.08], [side * 0.1, -0.44, 0.04], [side * 0.1, -0.76, -0.02]], [0.19, 0.175, 0.12, 0.11], 11), boulder(0.2, 0.13, 0.36, 5).translate(side * 0.1, -0.775, 0.08)],
    [steel, ...[0, 1, 2, 3, 4].map((row) => plate([[-0.085, 0.06], [0.085, 0.06], [0.1, -0.05], [0, -0.17], [-0.1, -0.05]], 0.026).rotateX(-0.24 + row * 0.06).translate(side * (0.08 + row * 0.006), -0.16 - row * 0.125, 0.225 - row * 0.03)), ...[0, 1, 2].map((row) => plate([[-0.075, 0.06], [0.075, 0.06], [0.085, -0.05], [0, -0.16], [-0.085, -0.05]], 0.026).rotateX(-0.2).rotateY(side * 1.3).translate(side * (0.27 - row * 0.03), -0.18 - row * 0.15, 0.04))],
    [quills, ...[-0.06, 0, 0.06].map((x) => curved([[side * 0.1 + x, -0.79, 0.24], [side * 0.1 + x * 1.3, -0.77, 0.32], [side * 0.1 + x * 1.4, -0.83, 0.37]], 0.022, 5)), cone(0.03, 0.17, 5).rotateX(0.7).translate(side * 0.1, -0.4, 0.2)],
    [leather, ...[[-0.2, 0.7], [-0.4, 1.2], [-0.6, 1.0]].map(([y, lean]) => cone(0.04, 0.2, 5).rotateZ(-side * lean).translate(side * 0.32, y, 0.02))],
  ],
}));

const skinsOf = ({ skin, quills }: DeimosColors) => ({
  skin: rough(skin, { roughness: 0.75 }, { contrast: 0.9 }), quills: rough(quills, { roughness: 0.62, metalness: 0.2 }, { contrast: 0.9, grain: [1, 0.4, 1] }), dark: rough(0x1f1917, { roughness: 0.8 }), pale: rough(0xc9aa9c, { roughness: 0.7 }, { contrast: 0.5, depth: 0.5 }),
  flesh: rough(0x8a2a16, { roughness: 0.55, emissive: 0x7a1c04, emissiveIntensity: 0.5 }, { contrast: 1.2 }), face: rough(0x8a4440, { roughness: 0.6 }, { contrast: 1 }), steel: metal(0x4e4c50, { roughness: 0.45, metalness: 0.65 }), back: rough(0x8a625c, { roughness: 0.75 }, { contrast: 1.1 }), leather: rough(0x2b2725, { roughness: 0.6, metalness: 0.3 }), horn: rough(0x4a3626, { roughness: 0.6 }, { contrast: 1.1 }), tip: rough(0xa8501e, { roughness: 0.55 }), iron: metal(0x35333a), lantern: glowing(0x5aff8c, 1.3), light: glowing(0xff2218, 1.7),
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
