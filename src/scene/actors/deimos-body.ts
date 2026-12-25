/* Deimos: hunched under a shell of spikes, with burning arms and two balls on chains */
import { MeshStandardMaterial, Vector3 } from "three";
import type { Part } from "../figure/armor.ts";
import { Figure, type FigureModel } from "../figure/figure.ts";
import { ball, bowl, box, cone, join, plate, ring, rod } from "../figure/geometry.ts";
import { createDetailTexture } from "../arena/floor-texture.ts";
import type { ActorPose, Body } from "./body.ts";
import { Flail } from "./flail.ts";
import { Humanoid } from "./humanoid.ts";

const SHELL = 0x3d3b36;
const LEATHER = 0x221c1b;
const FIRE = 0xff4416;

/** Bent outward from the middle of the back */
function spikes(): ReturnType<typeof join> {
  const rows = [
    { count: 7, height: 1.62, back: -0.05, length: 0.42, spread: 1.25 },
    { count: 6, height: 1.48, back: -0.17, length: 0.36, spread: 1.1 },
    { count: 5, height: 1.32, back: -0.2, length: 0.28, spread: 0.85 },
  ];
  return join(
    ...rows.flatMap(({ count, height, back, length, spread }) =>
      Array.from({ length: count }, (_, index) => {
        const side = (index / (count - 1)) * 2 - 1;
        return cone(0.062, length * (1 - Math.abs(side) * 0.2), 5).translate(0, length / 2, 0).rotateX(-0.75 + Math.abs(side) * 0.25).rotateZ(-side * spread).translate(side * 0.3, height - Math.abs(side) * 0.13, back);
      }),
    ),
  );
}

const both = (build: (side: number) => ReturnType<typeof join>, bone: "upper_arm" | "forearm" | "shin", finish: Part["finish"]): Part[] => [
  { bone: `${bone}L`, finish, build: () => build(1) },
  { bone: `${bone}R`, finish, build: () => build(-1) },
];

const OUTFIT: Part[] = [
  { bone: "spine003", finish: "armor", build: spikes },
  { bone: "spine003", finish: "armor", build: () => join(bowl(0.3, Math.PI * 0.55).scale(1.15, 0.8, 0.85).rotateX(-0.5).translate(0, 1.4, -0.08), ball(0.13, 1).translate(0.27, 1.5, -0.02), ball(0.13, 1).translate(-0.27, 1.5, -0.02)) },
  { bone: "spine003", finish: "glow", build: () => join(box(0.028, 0.15, 0.02).rotateZ(0.55).translate(-0.04, 1.27, 0.155), box(0.028, 0.15, 0.02).rotateZ(-0.55).translate(0.04, 1.27, 0.155)) },
  { bone: "spine003", finish: "accent", build: () => join(...[-1, 1].flatMap((side) => Array.from({ length: 7 }, (_, index) => ring(0.028, 0.009).rotateY(index % 2 ? 0.8 : -0.8).translate(side * (0.17 - index * 0.05), 1.4 - index * 0.045, 0.15)))) },
  { bone: "head", finish: "armor", build: () => join(cone(0.045, 0.34, 6).rotateZ(-0.6).translate(0.15, 1.86, -0.03), cone(0.045, 0.34, 6).rotateZ(0.6).translate(-0.15, 1.86, -0.03), box(0.13, 0.07, 0.12).translate(0, 1.57, 0.1), ...[-0.045, -0.015, 0.015, 0.045].map((x) => cone(0.01, 0.05, 4).translate(x, 1.62, 0.15))) },
  { bone: "head", finish: "glow", build: () => join(ball(0.02).translate(0.042, 1.7, 0.118), ball(0.02).translate(-0.042, 1.7, 0.118)) },
  ...both((side) => join(rod(0.078, 0.07, 0.24, 9).rotateZ(Math.PI / 2).translate(side * 0.38, 1.46, -0.02)), "upper_arm", "glow"),
  ...both((side) => join(rod(0.072, 0.06, 0.16, 9).rotateZ(Math.PI / 2).translate(side * 0.6, 1.46, -0.02), ...[0.52, 0.6, 0.68].map((x) => cone(0.025, 0.15, 5).translate(side * x, 1.56, -0.02))), "forearm", "armor"),
  { bone: "hips", finish: "armor", build: () => join(ring(0.17, 0.035).rotateX(Math.PI / 2).scale(1, 1, 0.85).translate(0, 1, 0), plate([[-0.09, 0.05], [0.09, 0.05], [0.06, -0.12], [0, -0.18], [-0.06, -0.12]], 0.03).translate(0, 1, 0.16), ...[-1, 1].map((side) => cone(0.05, 0.26, 5).rotateZ(-side * 1.9).translate(side * 0.24, 0.95, 0))) },
  { bone: "hips", finish: "cloth", build: () => join(plate([[-0.1, 0], [0.1, 0], [0.08, -0.5], [0.03, -0.44], [-0.02, -0.55], [-0.08, -0.47]], 0.008).translate(0, 0.96, 0.17), plate([[-0.12, 0], [0.12, 0], [0.09, -0.4], [-0.09, -0.46]], 0.008).translate(0, 0.96, -0.17)) },
  ...both((side) => join(rod(0.062, 0.085, 0.34, 8).translate(side * 0.098, 0.3, 0), cone(0.035, 0.18, 5).rotateX(0.5).translate(side * 0.098, 0.52, 0.09), cone(0.03, 0.15, 5).rotateZ(-side * 0.9).translate(side * 0.19, 0.42, 0)), "shin", "armor"),
];

/** Skin that burns from the inside, with dark crusts on the fire */
function burning(material: MeshStandardMaterial): MeshStandardMaterial {
  const noise = createDetailTexture();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.noiseMap = { value: noise };
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSkin;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSkin = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSkin;\nuniform sampler2D noiseMap;")
      .replace(
        "#include <emissivemap_fragment>",
        `float crust = texture2D(noiseMap, vSkin.xy * 1.9 + vSkin.z).r * 0.6 + texture2D(noiseMap, vSkin.yz * 4.3).r * 0.4;
        totalEmissiveRadiance *= 0.04 + smoothstep(0.4, 0.62, crust) * 1.5;`,
      );
  };
  return material;
}

export class DeimosBody implements Body {
  readonly root;
  readonly height: number;
  readonly flails: Flail[];
  private readonly humanoid: Humanoid;

  /** The ground is higher than the feet of the giant, who stands next to the platform. */
  constructor(
    model: FigureModel,
    scale: number,
    private readonly sunk = 0,
  ) {
    const armor = new MeshStandardMaterial({ color: SHELL, roughness: 0.7, metalness: 0.25, flatShading: true });
    const glow = burning(new MeshStandardMaterial({ color: 0x2c0d07, emissive: FIRE, emissiveIntensity: 1.5, roughness: 0.8 }));
    const figure = new Figure(model, {
      body: 0x4d3a35,
      joints: 0x241817,
      outfit: OUTFIT,
      materials: { armor, glow, cloth: new MeshStandardMaterial({ color: LEATHER, roughness: 1, side: 2 }), accent: new MeshStandardMaterial({ color: 0x77736a, metalness: 0.8, roughness: 0.4 }) },
      proportions: { spine003: 1.28, head: 0.78, handL: 1.3, handR: 1.3 },
    });
    this.humanoid = new Humanoid(figure, scale);
    this.root = this.humanoid.root;
    this.height = 1.95 * scale;
    this.flails = ["handR", "handL"].map((hand) => new Flail(figure.bone(hand)!, 0.62 * scale, 0.17 * scale, armor, glow));
  }

  update(pose: ActorPose, elapsed: number): void {
    this.humanoid.update({ ...pose, isFighting: false }, elapsed);
    const ground = this.root.getWorldPosition(new Vector3()).y + this.sunk;
    for (const flail of this.flails) flail.update(elapsed, ground);
  }

  setOpacity(opacity: number): void {
    this.humanoid.setOpacity(opacity);
    for (const flail of this.flails) flail.group.visible = opacity > 0.5;
  }
}
