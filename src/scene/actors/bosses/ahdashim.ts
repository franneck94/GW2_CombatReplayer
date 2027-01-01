/* The Key of Ahdashim: the three djinn, the hands of stone, and the pylons */
import { Color, Group, MeshBasicMaterial, PlaneGeometry, type BufferGeometry, type Mesh, type MeshStandardMaterial } from "three";
import { ball, boulder, box, crag, join, ring, shard, tube, turned } from "../../figure/geometry.ts";
import type { ActorPose } from "../body.ts";
import { add, cracked, Creature, glowing, rough } from "../creature.ts";
import { colors, type LookTable } from "../look.ts";
import { around } from "../sculpture.ts";
import { adina } from "./adina.ts";
import { sabir } from "./cardinals.ts";
import { peerless } from "./peerless.ts";
import { splitGuardian } from "./vale-guardian.ts";

const smoothly = (progress: number) => { const t = Math.min(1, Math.max(0, progress)); return t * t * (3 - 2 * t); };

const HELD = new Color(0x4dffc8);
/** Its energy goes to Qadim, as no player holds it. */
const LOST = new Color(0xff3428);
const COLOR_SECONDS = 0.6;

/** One petal of a bud from its foot to its tip, as pairs of a distance from the middle and a width around it */
function petal(height: number, reach: number, width: number, lean: number, twist: number): BufferGeometry {
  const geometry = new PlaneGeometry(2, 1, 8, 18).translate(0, 0.5, 0);
  const { position } = geometry.attributes;
  for (let index = 0; index < position.count; index++) {
    const [across, up] = [position.getX(index), position.getY(index)];
    const radius = 0.03 + reach * Math.sin(Math.PI * up ** 0.72) ** 0.8 + lean * up ** 5;
    const angle = across * width * Math.max(0, Math.sin(Math.PI * (up * 0.96 + 0.04))) ** 0.75 + twist * up ** 2;
    position.setXYZ(index, Math.sin(angle) * radius, up * height, Math.cos(angle) * radius);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Petals of ivory and bronze that hang in the air above a plate, with a black ball full of lightning in the middle */
export class Pylon extends Creature {
  private readonly petals: Group[];
  private readonly core = new Group();
  private readonly ball: Mesh;
  private readonly beam = new MeshBasicMaterial({ color: HELD, transparent: true, opacity: 0.3, depthWrite: false });
  private readonly shell: MeshStandardMaterial;
  private readonly edge: MeshStandardMaterial;

  constructor(scale: number) {
    super(3.3 * scale, scale);
    this.shell = rough(0xd6c3b0, { emissive: 0xffffff, emissiveIntensity: 0.1, roughness: 0.42 }, { contrast: 0.3, depth: 0.25 });
    this.edge = glowing(0xffffff, 1.5);
    const bronze = rough(0x8f5316, { roughness: 0.4, metalness: 0.45 }, { contrast: 0.7, depth: 0.4 });
    const orb = cracked(0xe9ccff, 0x060409, 0.5);
    this.use(this.shell, this.edge, bronze, orb);
    this.ball = add(this.core, ball(0.4, 4), orb);
    this.ball.position.y = 1.02;
    this.core.position.y = 0.55;
    this.petals = around(5, (angle, index) => {
      const group = new Group();
      const isIvory = index % 2 === 0;
      const [height, reach, lean, width] = [[2.8, 0.7, 0.2, 0.6], [1.95, 0.62, -0.3, 0.4], [2.35, 0.74, 0.34, 0.52], [2.5, 0.62, -0.1, 0.44], [1.9, 0.72, 0.4, 0.5]][index];
      add(group, petal(height, reach, width, lean, 0.5), isIvory ? this.shell : bronze);
      /* the inner side has the other color */
      add(group, petal(height * 0.98, reach - 0.045, width * 0.93, lean, 0.5), isIvory ? bronze : this.shell);
      group.rotation.y = angle;
      this.core.add(group);
      return group;
    });
    const beam = add(this.body, turned([[0.62, 0.02], [0.4, 0.16], [0.2, 0.42], [0.06, 0.7]], 18), this.beam);
    beam.castShadow = false;
    add(this.body, ring(0.92, 0.075).scale(1, 1, 0.25).rotateX(Math.PI / 2).translate(0, 0.02, 0), this.edge);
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
    this.beam.opacity = 0.3 + Math.sin(time * (isLost ? 14 : 3)) * 0.08;
    /* it falls apart at the end */
    const broken = state?.name === "destroy" ? smoothly(state.since / 2) : 0;
    this.core.position.y = 0.55 + Math.sin(time * 1.1) * 0.05 - broken * 0.5;
    this.core.rotation.y = time * 0.16;
    this.ball.rotation.set(time * 0.9, time * 1.3, 0);
    this.ball.visible = broken < 0.5;
    this.petals.forEach((petal, index) => (petal.rotation.x = 0.03 + Math.sin(time * 1.3 + index * 1.3) * 0.025 + broken * 1.1));
  }
}

const RISE_SECONDS = 2.6;
const FALL_SECONDS = 3.2;

/** Where the fingers start on the palm, how much they lean to the side, and their size */
const FINGERS: [x: number, y: number, lean: number, size: number][] = [[-0.5, 1.86, 0.24, 0.88], [-0.17, 1.98, 0.08, 1.05], [0.17, 1.98, -0.08, 1.08], [0.5, 1.84, -0.26, 0.92], [0.72, 1.3, -0.95, 0.95]];

/** A huge hand of dark rock that breaks through the ground at the edge of the platform. One kind has a glowing spiral on its palm, and wide arcs of light around it. */
class EarthHand extends Creature {
  private readonly arm = new Group();
  private readonly fingers: Group[] = [];
  private readonly arcs = new Group();

  constructor(scale: number, light: number, private readonly hasRune: boolean) {
    super(3 * scale, scale);
    const [stone, crack] = [rough(0x40332c, {}, { contrast: 1.1 }), glowing(light, 2.4)];
    this.use(stone, crack);
    add(this.body, join(...around(10, (angle, index) => crag(0.62 + (index % 3) * 0.16, 0.5 + (index % 4) * 0.16, 0.5, 70 + index, 11, 5).translate(0, 0.06, 0.62 + (index % 2) * 0.12).rotateY(angle))), stone);
    add(this.arm, join(
      crag(1, 1.5, 0.86, 91, 13, 7).translate(0.02, 0.2, 0), crag(0.86, 0.9, 0.7, 92, 12, 6).translate(-0.04, 0.82, 0),
      boulder(1.3, 1.02, 0.52, 81, 0.24, 6, 0.7).translate(0, 1.5, 0), crag(0.5, 0.62, 0.5, 93, 11, 5).rotateZ(-0.5).translate(0.5, 1.2, 0.06),
      ...[[-0.6, 1.2, 0.5], [0.42, 0.7, -0.4], [-0.36, 0.5, 0.9]].map(([x, y, lean]) => shard(0.2, 0.66, 0.2).rotateZ(lean).translate(x, y, -0.16)),
    ), stone);
    for (const [index, [x, y, lean, size]] of FINGERS.entries()) {
      const finger = new Group();
      add(finger, join(
        boulder(0.3, 0.46, 0.32, 90 + index, 0.24, 4, 0.6).translate(0, 0.16, 0), boulder(0.27, 0.4, 0.28, 96 + index, 0.24, 4, 0.6).rotateX(0.16).translate(0, 0.52, 0.04),
        crag(0.25, 0.36, 0.26, 102 + index, 11, 4).rotateX(0.3).translate(0, 0.82, 0.11), shard(0.19, 0.4, 0.17).rotateX(0.42).translate(0, 1.06, 0.2),
      ).scale(size, size, size), stone);
      finger.position.set(x, y, 0.02);
      finger.rotation.z = lean;
      this.arm.add(finger);
      this.fingers.push(finger);
    }
    if (hasRune) {
      /* a spiral on the palm, and a band with corners around the wrist */
      add(this.arm, join(
        tube(Array.from({ length: 22 }, (_, step): [number, number, number] => {
          const [angle, radius] = [step * 0.62, 0.07 + step * 0.0165];
          return [Math.cos(angle) * radius, 1.52 + Math.sin(angle) * radius, 0.29 - radius * 0.12];
        }), [0.03, 0.036, 0.04, 0.036, 0.02], 5),
        ...[-0.3, -0.1, 0.1, 0.3].map((x, index) => box(0.15, 0.05, 0.05).translate(x, 0.9 + (index % 2) * 0.13, 0.4)), ...[-0.2, 0, 0.2].map((x) => box(0.05, 0.16, 0.05).translate(x, 0.965, 0.4)),
      ), crack);
      const glow = glowing(light, 1.7);
      Object.assign(glow, { transparent: true, opacity: 0.8, depthWrite: false });
      this.use(glow);
      for (const [radius, width, reach, turn] of [[1.75, 0.085, 4.3, 0.4], [1.42, 0.05, 2.7, 2.5], [1.8, 0.04, 1.2, 5.2]]) add(this.arcs, ring(radius, width, reach).scale(1, 1, 0.35).rotateZ(turn), glow).castShadow = false;
      this.arcs.position.set(0, 1.45, 0.35);
    }
    this.body.add(this.arm, this.arcs);
  }

  protected animate(time: number, _stride: number, { state }: ActorPose): void {
    const { name, since } = state ?? { name: "", since: 0 };
    const isGone = name === "sink" || (name === "demolish" && since > FALL_SECONDS);
    const up = name === "rebuild" ? smoothly(since / RISE_SECONDS) : name === "demolish" ? 1 - smoothly(since / FALL_SECONDS) : 1;
    this.body.visible = !isGone;
    this.arm.position.y = (up - 1) * 3;
    this.arm.rotation.z = Math.sin(time * 0.8) * 0.04;
    this.arm.rotation.y = name === "demolish" ? since * 0.5 : Math.sin(time * 0.5) * 0.12;
    /* it makes a fist to throw something */
    const grip = name === "launch" ? smoothly(since / 0.35) * (1 - smoothly((since - 0.7) / 1)) : name === "reload" ? 0.3 : 0;
    this.fingers.forEach((finger, index) => (finger.rotation.x = 0.12 + Math.sin(time * 1.2 + index) * 0.07 + grip * 1.1));
    this.arcs.visible = this.hasRune && (name === "launch" || name === "reload");
    this.arcs.rotation.set(Math.sin(time * 0.4) * 0.2 - 0.25, Math.sin(time * 0.3) * 0.3, -time * 0.55);
  }
}

/** The small enemies of Sabir */
const WISP = colors(0x9ab4e0, 0x36486c, 0xd6e8ff);
const TORNADO = colors(0xdcd2de, 0x9c92ac, 0xffcfe8);
/** The large one of the challenge mode, which kills */
const LARGE_TORNADO = colors(0xe6a26a, 0xa45c34, 0xffa850);

export const AHDASHIM: LookTable = [
  [[22006], { build: adina, scale: 1.74 }],
  [[21964], { build: sabir, scale: 1.65 }],
  [[21955, 21975], { kind: "orb", ...WISP, scale: 1.2 }],
  [[21961], { kind: "tornado", ...TORNADO, scale: 3.4 }],
  [[21957], { kind: "tornado", ...TORNADO, scale: 5.5 }],
  [[21987], { kind: "tornado", ...LARGE_TORNADO, scale: 11 }],
  [[22000], { build: peerless, scale: 3.1 }],
  /* the one that looks at the platform from outside */
  [[21953], { build: peerless, scale: 11 }],
  /* the anomalies, which look like the guardians that the Vale Guardian splits into */
  [[21973], { build: splitGuardian(0x7a2cf0, 0xd8a8ff), scale: 1.95 }],
];
/** Not used by the species, as they are gadgets */
export const earthHand = (light: number, hasRune: boolean) => (scale: number) => new EarthHand(scale, light, hasRune);
export const pylon = (scale: number) => new Pylon(scale);
