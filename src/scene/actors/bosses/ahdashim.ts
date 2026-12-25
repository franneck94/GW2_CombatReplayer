/* The Key of Ahdashim: the three djinn, the hands of stone, and the pylons */
import { Color, Group, MeshBasicMaterial, type MeshStandardMaterial } from "three";
import { boulder, box, join, ring, shard, tube, turned } from "../../figure/geometry.ts";
import type { ActorPose } from "../body.ts";
import { add, Creature, glowing, rough } from "../creature.ts";
import { colors, type LookTable } from "../look.ts";
import { around, both } from "../sculpture.ts";
import { ADINA, PEERLESS, SABIR } from "./djinn.ts";
import { guardian } from "./spirit-vale.ts";

const smoothly = (progress: number) => { const t = Math.min(1, Math.max(0, progress)); return t * t * (3 - 2 * t); };

const HELD = new Color(0x6fdcff);
/** Its energy goes to Qadim, as no player holds it. */
const LOST = new Color(0xff3428);
const COLOR_SECONDS = 0.6;

/** A crystal between shells that hang in the air, on a stream of light */
export class Pylon extends Creature {
  private readonly shells: Group[];
  private readonly core = new Group();
  private readonly beam = new MeshBasicMaterial({ color: HELD, transparent: true, opacity: 0.3, depthWrite: false });
  private readonly shell: MeshStandardMaterial;
  private readonly edge: MeshStandardMaterial;

  constructor(scale: number) {
    super(3 * scale, scale);
    this.shell = rough(0xb9cad0, { emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.4 });
    this.edge = glowing(0xffffff, 1.5);
    const stone = rough(0x9a6a2c, { roughness: 0.5, metalness: 0.2 });
    this.use(this.shell, this.edge, stone);
    add(this.core, join(shard(0.86, 1.25, 0.8, 6), shard(0.5, 0.8, 0.5, 5).rotateZ(0.5).translate(0.2, 0.1, 0.05)), stone);
    this.core.position.y = 1.62;
    this.shells = around(4, (angle, index) => {
      const group = new Group();
      const high = index % 2 === 0;
      const profile: [number, number][] = high ? [[0.12, 1.36], [0.42, 0.82], [0.62, 0.2], [0.5, -0.34], [0.26, -0.74]] : [[0.24, 0.74], [0.56, 0.3], [0.68, -0.2], [0.46, -0.78], [0.1, -1.16]];
      add(group, join(turned(profile, 5, -0.5, 1), turned(profile.map(([radius, height]): [number, number] => [radius * 0.88, height * 0.94]), 5, -0.42, 0.84)), this.shell);
      add(group, join(...both((side) => tube(profile.map(([radius, height]) => [Math.sin(side * 0.5) * radius, height, Math.cos(0.5) * radius]), [0.004, 0.02, 0.028, 0.02, 0.004], 5))), this.edge);
      group.rotation.y = angle;
      this.core.add(group);
      return group;
    });
    add(this.core, join(shard(0.16, 0.5).translate(0, 1.5, 0), ...around(3, (angle) => shard(0.07, 0.24).translate(0.75, 0.9 - angle * 0.2, 0).rotateY(angle))), this.edge);
    const beam = add(this.body, join(turned([[0.52, 0.02], [0.2, 0.3], [0.13, 0.8], [0.2, 1.3]], 14), turned([[0.26, 0.02], [0.08, 0.4], [0.06, 1.4]], 10)), this.beam);
    beam.castShadow = false;
    add(this.body, join(ring(0.72, 0.022).rotateX(Math.PI / 2).translate(0, 0.03, 0), ring(1.05, 0.03).rotateX(Math.PI / 2).translate(0, 0.03, 0)), this.edge);
    this.body.add(this.core);
  }

  protected animate(time: number, _stride: number, { state }: ActorPose): void {
    const isLost = state?.name === "on" || state?.name === "breakbar";
    const part = smoothly((state?.since ?? 9) / COLOR_SECONDS);
    const color = (isLost ? HELD : LOST).clone().lerp(isLost ? LOST : HELD, part);
    this.edge.emissive.copy(color);
    this.edge.color.copy(color).multiplyScalar(0.3);
    this.shell.emissive.copy(color);
    this.beam.color.copy(color);
    this.beam.opacity = 0.26 + Math.sin(time * (isLost ? 14 : 3)) * 0.07;
    /* it falls apart at the end */
    const broken = state?.name === "destroy" ? smoothly(state.since / 2) : 0;
    this.core.position.y = 1.62 + Math.sin(time * 1.1) * 0.06 - broken * 1.3;
    this.core.rotation.y = time * 0.25;
    const open = 0.06 + Math.sin(time * 1.4) * 0.03 + (isLost ? 0.08 : 0) + broken * 0.8;
    this.shells.forEach((shell, index) => {
      const angle = (index / this.shells.length) * Math.PI * 2;
      shell.position.set(Math.sin(angle) * open, Math.sin(time * 0.9 + index * 1.6) * 0.04, Math.cos(angle) * open);
    });
  }
}

const RISE_SECONDS = 2.6;
const FALL_SECONDS = 3.2;

/** A hand of stone that comes out of the ground */
export class EarthHand extends Creature {
  private readonly arm = new Group();
  private readonly fingers: Group[] = [];
  private readonly rune = new Group();

  constructor(scale: number, light: number, hasRune: boolean) {
    super(2.5 * scale, scale);
    const [stone, crack] = [rough(0x3f3129), glowing(light, 1.6)];
    this.use(stone, crack);
    add(this.body, join(...around(7, (angle, index) => boulder(0.46, 0.3 + (index % 3) * 0.12, 0.36, 70 + index).translate(0, 0.08, 0.42).rotateY(angle))), stone);
    add(this.arm, join(tube([[0, -0.6, 0], [0.05, 0.3, 0.02], [-0.03, 0.9, 0], [0, 1.3, 0.02]], [0.42, 0.34, 0.24, 0.3], 7), boulder(0.72, 0.62, 0.4, 81).translate(0, 1.55, 0), boulder(0.3, 0.5, 0.3, 82).rotateZ(0.3).translate(0.12, 0.5, 0.18)), stone);
    add(this.arm, join(...[[0.1, 0.36, 0.3, 0.4], [-0.12, 0.7, 0.24, -0.5], [0.08, 1, 0.23, 0.3], [-0.1, 1.45, 0.2, 0.7], [0.14, 1.6, 0.21, -0.4]].map(([x, y, z, angle]) => box(0.03, 0.3, 0.05).rotateZ(angle).translate(x, y, z))), crack);
    const finger = (x: number, y: number, angle: number, size: number) => {
      const group = new Group();
      add(group, join(boulder(0.17, 0.32, 0.18, 90 + x * 10).translate(0, 0.14, 0), boulder(0.15, 0.28, 0.16, 95 + x * 10).translate(0, 0.42, 0.01), shard(0.17, 0.42, 0.16).translate(0, 0.72, 0.03)).scale(size, size, size), stone);
      group.position.set(x, y, 0.02);
      group.rotation.z = angle;
      this.arm.add(group);
      this.fingers.push(group);
    };
    [-0.27, -0.09, 0.1, 0.28].forEach((x, index) => finger(x, 1.76, -x * 0.7, [0.86, 1, 1, 0.88][index]));
    finger(0.36, 1.42, -1.05, 0.95);
    if (hasRune) add(this.rune, join(ring(0.8, 0.045), ring(0.72, 0.014), box(0.26, 0.6, 0.02), ...[-0.2, 0, 0.2].map((y) => box(0.4, 0.03, 0.03).translate(0, y, 0)), ...both((side) => box(0.03, 0.8, 0.03).translate(side * 0.2, 0, 0))), crack);
    this.rune.position.set(0, 1.5, 0.75);
    this.body.add(this.arm, this.rune);
  }

  protected animate(time: number, _stride: number, { state }: ActorPose): void {
    const { name, since } = state ?? { name: "", since: 0 };
    const isGone = name === "sink" || (name === "demolish" && since > FALL_SECONDS);
    const up = name === "rebuild" ? smoothly(since / RISE_SECONDS) : name === "demolish" ? 1 - smoothly(since / FALL_SECONDS) : 1;
    this.root.visible = !isGone;
    this.arm.position.y = (up - 1) * 2.6;
    this.arm.rotation.z = Math.sin(time * 0.8) * 0.04;
    this.arm.rotation.y = name === "demolish" ? since * 0.5 : Math.sin(time * 0.5) * 0.12;
    /* it makes a fist to throw something */
    const grip = name === "launch" ? smoothly(since / 0.35) * (1 - smoothly((since - 0.7) / 1)) : name === "reload" ? 0.3 : 0;
    this.fingers.forEach((finger, index) => (finger.rotation.x = 0.12 + Math.sin(time * 1.2 + index) * 0.07 + grip * 1.2));
    this.rune.visible = name === "launch" && since < 3;
    this.rune.rotation.z = time * 0.7;
  }
}

/** The small enemies of Sabir */
const WISP = colors(0x9ab4e0, 0x36486c, 0xd6e8ff);

export const AHDASHIM: LookTable = [
  [[22006], { costume: ADINA, scale: 3.4 }],
  [[21964], { costume: SABIR, weapons: ["Blade", "Blade"], scale: 3.6 }],
  [[21955, 21975], { kind: "orb", ...WISP, scale: 1.2 }],
  [[21961, 21957, 21987], { kind: "tornado", ...colors(0x8fa6cc, 0x4a5c80, 0xc8dcff), scale: 3 }],
  [[22000], { costume: PEERLESS, scale: 4 }],
  /* the one that looks at the platform from outside */
  [[21953], { costume: PEERLESS, scale: 16 }],
  [[21973], { build: guardian(0x8d6cff), scale: 2.4 }],
];
/** Not used by the species, as they are gadgets */
export const earthHand = (light: number, hasRune: boolean) => (scale: number) => new EarthHand(scale, light, hasRune);
export const pylon = (scale: number) => new Pylon(scale);
