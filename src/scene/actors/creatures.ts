/* Enemies that are not like humans. They are simple, but have the size and the movement of the original. */
import { Color, DoubleSide, Group, MeshBasicMaterial, OctahedronGeometry, RingGeometry, type Mesh, type Texture } from "three";
import { createDetailTexture } from "../arena/floor-texture.ts";
import { ball, boulder, bowl, box, cone, join, ring, rod, tube, turned } from "../figure/geometry.ts";
import type { ActorPose } from "./body.ts";
import { add, Creature, glowing, rough, smooth, type CreatureColors } from "./creature.ts";

/** Made of rough stones that float close to each other, like the guardians, constructs and titans */
export class Golem extends Creature {
  private readonly arms: Group[] = [];
  private readonly legs: Group[] = [];
  private readonly core: Mesh;

  constructor({ main, dark, glow }: CreatureColors, scale: number) {
    super(2.15 * scale, scale);
    const [stone, shade, light] = [rough(main), rough(dark), glowing(glow)];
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
    const [fur, shade, light] = [rough(main), smooth(dark), glowing(glow)];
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
    const [cloth, shade, light] = [rough(main), smooth(dark), glowing(glow, 2)];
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

/** Something that only stands there, like the objects of an encounter without an own look */
export class StandingStone extends Creature {
  constructor({ main, dark, glow }: CreatureColors, scale: number) {
    super(1.35 * scale, scale);
    const [stone, shade, light] = [rough(main), rough(dark), glowing(glow, 1.1)];
    this.use(stone, shade, light);
    add(this.body, join(rod(0.3, 0.19, 1.15, 5).rotateX(0.03).translate(0, 0.62, 0), cone(0.19, 0.22, 5).translate(0, 1.3, 0.03)), stone);
    add(this.body, join(boulder(0.5, 0.26, 0.42, 31).translate(0.1, 0.06, 0.05), boulder(0.34, 0.2, 0.3, 32).translate(-0.24, 0.05, 0.1)), shade);
    add(this.body, join(box(0.028, 0.5, 0.03).translate(0, 0.72, 0.2), box(0.14, 0.028, 0.03).translate(0, 0.86, 0.19)), light);
  }

  protected animate(): void {}
}

const FUNNEL: [radius: number, height: number][] = [[0.62, 0], [0.4, 0.14], [0.25, 0.42], [0.2, 0.85], [0.22, 1.3], [0.32, 1.8], [0.52, 2.3], [0.82, 2.75], [1.15, 3.1]];
/** Streaks of smoke that get thinner to the top */
const SMOKE = /* glsl */ `
  float streaks = texture2D(alphaMap, vAlphaMapUv).g * 0.6 + texture2D(alphaMap, vAlphaMapUv * vec2(2.0, 1.6) + 0.37).g * 0.4;
  diffuseColor.a *= smoothstep(0.4, 0.68, streaks) * smoothstep(3.1, 1.7, vRise) * smoothstep(-0.1, 0.12, vRise);`;

/** Smoke that turns around itself over a bright ring on the ground */
export class Tornado extends Creature {
  private readonly layers: [funnel: Mesh, clouds: Texture, speed: number][];

  constructor({ main, dark, glow }: CreatureColors, scale: number) {
    super(3 * scale, scale);
    const light = new MeshBasicMaterial({ color: new Color(glow).multiplyScalar(1.6), opacity: 0.75, transparent: true, depthWrite: false, side: DoubleSide });
    this.use(light);
    add(this.body, join(new RingGeometry(0.5, 0.6, 40), new RingGeometry(0.66, 0.69, 40)).rotateX(-Math.PI / 2).translate(0, 0.03, 0), light).castShadow = false;
    this.layers = ([[dark, 0.7, 0.6], [main, 1, 0.85], [main, 1.35, 1.2]] as const).map(([color, width, speed]) => {
      const clouds = createDetailTexture();
      clouds.repeat.set(2, 0.6);
      const surface = new MeshBasicMaterial({ color, alphaMap: clouds, opacity: 0.46, transparent: true, depthWrite: false, side: DoubleSide });
      surface.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying float vRise;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRise = position.y;");
        shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vRise;").replace("#include <alphamap_fragment>", SMOKE);
      };
      this.use(surface);
      const funnel = add(this.body, turned(FUNNEL.map(([radius, height]): [number, number] => [radius * width, height]), 28), surface);
      funnel.castShadow = false;
      return [funnel, clouds, speed];
    });
  }

  protected animate(time: number): void {
    this.layers.forEach(([funnel, clouds, speed], index) => {
      clouds.offset.set(-time * speed, -time * 0.25 * speed + index * 0.37);
      funnel.rotation.set(Math.sin(time * 1.1 + index) * 0.05, 0, Math.cos(time * 0.9 + index) * 0.05);
    });
  }
}

/** A floating light to be collected */
export class Orb extends Creature {
  private readonly shell: Mesh;

  constructor({ dark, glow }: CreatureColors, scale: number) {
    super(1.4 * scale, scale);
    const [shade, light] = [smooth(dark, { metalness: 0.6, roughness: 0.3 }), glowing(glow, 2.4)];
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
    const skin = smooth(main, { emissive: new Color(glow).getHex(), emissiveIntensity: 0.006 });
    this.use(skin);
    /* long and pointed, like claws */
    const fingers = [-0.09, -0.03, 0.03, 0.09].map((x, index) => tube([[x * 0.8, 0.84, 0], [x * 1.7, 1.02 - Math.abs(index - 1.5) * 0.02, -0.03], [x * 2.1, 1.16 - Math.abs(index - 1.5) * 0.03, 0.09]], [0.026, 0.021, 0.004], 5));
    for (let index = 0; index < 4; index++) {
      const arm = new Group();
      const angle = (index / 4) * Math.PI * 2;
      arm.position.set(Math.cos(angle) * 0.5, 0, Math.sin(angle) * 0.5);
      arm.rotation.y = -angle + 0.8;
      add(arm, join(tube([[0, -0.1, 0], [0.05, 0.3, 0.05], [-0.02, 0.58, -0.03], [0, 0.8, 0]], [0.1, 0.075, 0.06, 0.05], 7), boulder(0.21, 0.19, 0.09, 3).translate(0, 0.82, 0), ...fingers.map((finger) => finger.clone())), skin);
      this.arms.push(arm);
      this.body.add(arm);
    }
  }

  protected animate(time: number): void {
    this.arms.forEach((arm, index) => {
      arm.rotation.x = Math.sin(time * 2.2 + index * 1.9) * 0.28;
      arm.rotation.z = Math.cos(time * 1.7 + index * 2.3) * 0.28;
      arm.scale.y = 0.85 + Math.sin(time * 1.9 + index) * 0.15;
    });
  }
}
