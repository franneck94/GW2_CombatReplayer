/* Enemies that are not like humans. They are simple, but have the size and the movement of the original. */
import { Color, DoubleSide, Group, Mesh, MeshStandardMaterial, OctahedronGeometry, type BufferGeometry, type Material, type Object3D } from "three";
import { createDetailTexture } from "../arena/floor-texture.ts";
import { addDetail } from "../arena/platform.ts";
import { ball, boulder, bowl, box, cone, join, ring, rod, turned } from "../figure/geometry.ts";
import type { ActorPose, Body } from "./body.ts";

const STEP = 0.9;

function material(color: number, extra: Partial<{ emissive: number; emissiveIntensity: number; metalness: number; roughness: number }> = {}): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.15, flatShading: true, side: DoubleSide, ...extra });
}
const textured = (surface: MeshStandardMaterial) => addDetail(surface, createDetailTexture(), 0.75);
const glowing = (color: number, intensity = 1.4) => material(color, { emissive: color, emissiveIntensity: intensity });

function add(parent: Object3D, geometry: BufferGeometry, surface: Material): Mesh {
  const mesh = new Mesh(geometry, surface);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

/** The base for creatures that move their parts by themselves instead of with an animation */
abstract class Creature implements Body {
  readonly root = new Group();
  protected readonly body = new Group();
  protected readonly materials: MeshStandardMaterial[] = [];
  private time = 0;
  private stride = 0;

  constructor(
    readonly height: number,
    scale: number,
  ) {
    this.root.add(this.body);
    this.root.scale.setScalar(scale);
  }

  update(pose: ActorPose, elapsed: number): void {
    this.time += elapsed;
    this.stride += (pose.speed / this.root.scale.x / STEP) * elapsed;
    if (pose.life === "dead") {
      const fall = Math.min(1, pose.lifeTime / 1.2);
      this.body.rotation.x = -fall * 1.35;
      this.body.position.y = -fall * 0.15;
      return;
    }
    this.body.rotation.x = 0;
    this.animate(this.time, this.stride, pose);
  }

  setOpacity(opacity: number): void {
    this.root.visible = opacity > 0.02;
    for (const surface of this.materials) {
      surface.transparent = opacity < 1;
      surface.opacity = opacity;
    }
  }

  protected use(...surfaces: MeshStandardMaterial[]): void {
    this.materials.push(...surfaces);
  }

  protected abstract animate(time: number, stride: number, pose: ActorPose): void;
}

export interface CreatureColors {
  main: number;
  dark: number;
  glow: number;
}

/** Made of rough stones that float close to each other, like the guardians, constructs and titans */
export class Golem extends Creature {
  private readonly arms: Group[] = [];
  private readonly legs: Group[] = [];
  private readonly core: Mesh;

  constructor({ main, dark, glow }: CreatureColors, scale: number) {
    super(2.15 * scale, scale);
    const [stone, shade, light] = [textured(material(main)), textured(material(dark)), glowing(glow)];
    this.use(stone, shade, light);
    const spikes = [-0.3, -0.1, 0.12, 0.32].map((x, index) => cone(0.1, 0.42 - Math.abs(x) * 0.4, 5).rotateX(-0.55).rotateZ(-x * 1.4).translate(x, 1.92 - Math.abs(x) * 0.3, -0.24 - (index % 2) * 0.05));
    add(this.body, join(boulder(1.12, 0.72, 0.78, 1).translate(0, 1.58, -0.03), boulder(0.62, 0.42, 0.52, 2).translate(0, 1.06, 0), ...spikes), stone);
    add(this.body, join(boulder(0.36, 0.38, 0.4, 3).translate(0, 1.98, 0.16), boulder(0.4, 0.3, 0.36, 4).translate(0, 1.3, 0.02)), shade);
    add(this.body, join(box(0.075, 0.035, 0.05).rotateZ(-0.25).translate(0.075, 2.0, 0.35), box(0.075, 0.035, 0.05).rotateZ(0.25).translate(-0.075, 2.0, 0.35)), light);
    this.core = add(this.body, new OctahedronGeometry(0.15).scale(0.9, 1.25, 0.6).translate(0, 1.56, 0.38), light);
    for (const side of [1, -1]) {
      const arm = new Group();
      arm.position.set(side * 0.64, 1.72, 0);
      add(arm, join(boulder(0.5, 0.46, 0.52, 5 + side).translate(side * 0.05, 0.02, 0), boulder(0.42, 0.66, 0.46, 7 + side).translate(side * 0.1, -0.86, 0.06), ...[-0.1, 0.02, 0.13].map((x) => boulder(0.12, 0.24, 0.16, 9 + x * 50).translate(side * 0.1 + x, -1.24, 0.12))), stone);
      add(arm, boulder(0.24, 0.42, 0.26, 11 + side).translate(side * 0.07, -0.4, 0.02), shade);
      add(arm, ring(0.17, 0.018).rotateX(Math.PI / 2).translate(side * 0.08, -0.56, 0.03), light);
      const leg = new Group();
      leg.position.set(side * 0.27, 0.92, 0);
      add(leg, join(boulder(0.36, 0.46, 0.4, 13 + side).translate(0, -0.2, 0), boulder(0.42, 0.52, 0.5, 15 + side).translate(side * 0.03, -0.66, 0.03), boulder(0.46, 0.2, 0.6, 17 + side).translate(side * 0.03, -0.84, 0.1)), stone);
      this.arms.push(arm);
      this.legs.push(leg);
      this.body.add(arm, leg);
    }
  }

  protected animate(time: number, stride: number, { action }: ActorPose): void {
    const swing = Math.sin(stride * Math.PI);
    this.legs.forEach((leg, index) => (leg.rotation.x = (index === 0 ? swing : -swing) * 0.55));
    const strike = action ? Math.sin(Math.min(1, action.progress * 1.25) * Math.PI) : 0;
    this.arms.forEach((arm, index) => {
      const side = index === 0 ? 1 : -1;
      arm.rotation.x = (index === 0 ? -swing : swing) * 0.4 - strike * (index === 0 ? 2.3 : 1.5) - 0.12;
      arm.rotation.z = side * (0.12 + Math.sin(time * 1.3 + index) * 0.03);
    });
    this.body.position.y = Math.abs(swing) * 0.05 + Math.sin(time * 1.4) * 0.015;
    this.body.rotation.y = strike * 0.35;
    this.core.scale.setScalar(1 + Math.sin(time * 2.4) * 0.08);
  }
}

/** On four legs, like the sloth and the wargs */
export class Beast extends Creature {
  private readonly legs: Group[] = [];
  private readonly head = new Group();

  constructor({ main, dark, glow }: CreatureColors, scale: number) {
    super(1.35 * scale, scale);
    const [fur, shade, light] = [textured(material(main, { roughness: 1 })), material(dark), glowing(glow)];
    this.use(fur, shade, light);
    add(this.body, join(boulder(0.9, 0.82, 1.4, 21, 0.14).translate(0, 0.88, -0.08), boulder(0.84, 0.8, 0.74, 22, 0.14).translate(0, 1.04, 0.42), ...[-0.5, -0.2, 0.1, 0.4].map((z) => cone(0.07, 0.28, 4).rotateX(-0.5).translate(0, 1.36 - Math.abs(z) * 0.15, z))), fur);
    this.head.position.set(0, 1.05, 0.78);
    add(this.head, join(boulder(0.5, 0.46, 0.56, 23, 0.12), boulder(0.26, 0.2, 0.36, 24, 0.12).translate(0, -0.08, 0.28), cone(0.07, 0.24, 4).rotateZ(-0.5).translate(0.17, 0.24, 0), cone(0.07, 0.24, 4).rotateZ(0.5).translate(-0.17, 0.24, 0)), fur);
    add(this.head, join(...[0.07, -0.07].map((x) => cone(0.025, 0.12, 4).rotateX(Math.PI).translate(x, -0.2, 0.38))), shade);
    add(this.head, join(ball(0.035).translate(0.1, 0.06, 0.25), ball(0.035).translate(-0.1, 0.06, 0.25)), light);
    this.body.add(this.head);
    for (const [x, z] of [[0.32, 0.45], [-0.32, 0.45], [0.3, -0.5], [-0.3, -0.5]]) {
      const leg = new Group();
      leg.position.set(x, 0.72, z);
      add(leg, join(boulder(0.28, 0.46, 0.34, 25 + z * 9, 0.14).translate(0, -0.12, 0), rod(0.075, 0.1, 0.5, 6).translate(0, -0.42, 0), boulder(0.22, 0.12, 0.32, 27, 0.14).translate(0, -0.67, 0.05)), fur);
      this.legs.push(leg);
      this.body.add(leg);
    }
  }

  protected animate(time: number, stride: number, { action }: ActorPose): void {
    this.legs.forEach((leg, index) => (leg.rotation.x = Math.sin(stride * Math.PI + (index % 3 === 0 ? 0 : Math.PI)) * 0.6));
    const strike = action ? Math.sin(action.progress * Math.PI) : 0;
    this.head.rotation.x = Math.sin(time * 1.2) * 0.06 - strike * 0.5;
    this.body.rotation.x = -strike * 0.45;
    this.body.position.y = strike * 0.12;
  }
}

/** Floats over the ground and has no legs */
export class Ghost extends Creature {
  private readonly arms: Group[] = [];

  constructor({ main, dark, glow }: CreatureColors, scale: number) {
    super(2 * scale, scale);
    const [cloth, shade, light] = [material(main, { roughness: 1 }), material(dark), glowing(glow, 2)];
    this.use(cloth, shade, light);
    add(this.body, join(turned([[0.02, 0.15], [0.12, 0.5], [0.2, 0.95], [0.32, 1.3], [0.3, 1.45], [0.12, 1.56]], 9), bowl(0.24, Math.PI * 0.65).rotateX(-0.4).translate(0, 1.7, 0)), cloth);
    add(this.body, join(...[0, 1, 2, 3, 4].map((index) => cone(0.07, 0.4, 4).rotateX(Math.PI).translate(Math.cos(index * 1.26) * 0.12, 0.22, Math.sin(index * 1.26) * 0.12))), shade);
    add(this.body, join(ball(0.04).translate(0.08, 1.7, 0.18), ball(0.04).translate(-0.08, 1.7, 0.18), ball(0.09, 1).translate(0, 1.22, 0.26)), light);
    for (const side of [1, -1]) {
      const arm = new Group();
      arm.position.set(side * 0.3, 1.42, 0);
      add(arm, turned([[0.05, 0], [0.08, -0.3], [0.14, -0.62]], 7), cloth);
      add(arm, join(...[-0.05, 0, 0.05].map((x) => cone(0.022, 0.24, 4).rotateX(Math.PI).translate(x, -0.74, 0.02))), shade);
      this.arms.push(arm);
      this.body.add(arm);
    }
  }

  protected animate(time: number, _stride: number, { action, speed }: ActorPose): void {
    this.body.position.y = 0.25 + Math.sin(time * 1.7) * 0.08;
    this.body.rotation.x = Math.min(0.35, speed * 0.05);
    const strike = action ? Math.sin(action.progress * Math.PI) : 0;
    this.arms.forEach((arm, index) => {
      arm.rotation.x = -0.5 - strike * 1.6 + Math.sin(time * 1.3 + index) * 0.1;
      arm.rotation.z = (index === 0 ? 1 : -1) * (0.35 - strike * 0.2);
    });
  }
}

/** Something that only stands there, like a totem or a crystal */
export class Totem extends Creature {
  private readonly core: Mesh;

  constructor({ main, dark, glow }: CreatureColors, scale: number) {
    super(1.7 * scale, scale);
    const [stone, shade, light] = [material(main), material(dark), glowing(glow)];
    this.use(stone, shade, light);
    add(this.body, join(rod(0.42, 0.3, 0.25, 6).translate(0, 0.12, 0), rod(0.2, 0.26, 0.55, 6).translate(0, 0.5, 0)), stone);
    add(this.body, ring(0.3, 0.05).rotateX(Math.PI / 2).translate(0, 0.8, 0), shade);
    this.core = add(this.body, new OctahedronGeometry(0.28).scale(0.8, 1.5, 0.8), light);
  }

  protected animate(time: number): void {
    this.core.position.y = 1.25 + Math.sin(time * 1.5) * 0.06;
    this.core.rotation.y = time * 0.8;
  }
}

/** A floating light to be collected */
export class Orb extends Creature {
  private readonly shell: Mesh;

  constructor({ dark, glow }: CreatureColors, scale: number) {
    super(1.4 * scale, scale);
    const [shade, light] = [material(dark, { metalness: 0.6, roughness: 0.3 }), glowing(glow, 2.4)];
    this.use(shade, light);
    add(this.body, ball(0.2, 2), light);
    this.shell = add(this.body, join(ring(0.32, 0.03), ring(0.32, 0.03).rotateY(Math.PI / 2), ring(0.32, 0.03).rotateX(Math.PI / 2)), shade);
  }

  protected animate(time: number): void {
    this.body.position.y = 1 + Math.sin(time * 2) * 0.1;
    this.shell.rotation.set(time * 0.7, time, 0);
  }
}

/** Arms that reach out of the ground */
export class Hands extends Creature {
  private readonly arms: Group[] = [];

  constructor({ main, glow }: CreatureColors, scale: number) {
    super(1.1 * scale, scale);
    const [skin, light] = [material(main, { emissive: new Color(glow).getHex(), emissiveIntensity: 0.25 }), glowing(glow, 0.8)];
    this.use(skin, light);
    const fingers = [-0.09, -0.03, 0.03, 0.09].map((x, index) => rod(0.022, 0.014, 0.24, 5).rotateX(-0.5).rotateZ(-x * 2.5).translate(x * 1.15, 0.98 - Math.abs(index - 1.5) * 0.02, 0.06));
    for (let index = 0; index < 4; index++) {
      const arm = new Group();
      const angle = (index / 4) * Math.PI * 2;
      arm.position.set(Math.cos(angle) * 0.5, 0, Math.sin(angle) * 0.5);
      arm.rotation.y = -angle + 0.8;
      add(arm, join(rod(0.09, 0.06, 0.8, 6).translate(0, 0.35, 0), box(0.2, 0.18, 0.07).translate(0, 0.82, 0), ...fingers.map((finger) => finger.clone())), skin);
      this.arms.push(arm);
      this.body.add(arm);
    }
    add(this.body, ring(0.75, 0.03).rotateX(Math.PI / 2).translate(0, 0.04, 0), light);
  }

  protected animate(time: number): void {
    this.arms.forEach((arm, index) => {
      arm.rotation.x = Math.sin(time * 2.2 + index * 1.9) * 0.28;
      arm.rotation.z = Math.cos(time * 1.7 + index * 2.3) * 0.28;
      arm.scale.y = 0.85 + Math.sin(time * 1.9 + index) * 0.15;
    });
  }
}
