/* What all bodies have in common that do not move like a human. */
import { Color, DoubleSide, Group, Mesh, MeshStandardMaterial, type BufferGeometry, type Material, type Object3D } from "three";
import { createDetailTexture } from "../arena/floor-texture.ts";
import { addDetail } from "../arena/platform.ts";
import type { ActorPose, Body } from "./body.ts";

const STEP = 0.9;

export interface CreatureColors {
  main: number;
  dark: number;
  glow: number;
}

type Extra = Partial<{ emissive: number; emissiveIntensity: number; metalness: number; roughness: number; opacity: number; depthWrite: boolean }>;

export function smooth(color: number, extra: Extra = {}): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.15, flatShading: true, side: DoubleSide, transparent: (extra.opacity ?? 1) < 1, ...extra });
}
/** With fine structures, like stone, bark or fur */
export const rough = (color: number, extra: Extra = {}) => addDetail(smooth(color, { roughness: 0.95, metalness: 0.05, ...extra }), createDetailTexture(), 0.75, true);
export const metal = (color: number, extra: Extra = {}) => addDetail(smooth(color, { roughness: 0.42, metalness: 0.75, ...extra }), createDetailTexture(), 0.45, true);
/** Most of its light is its own, so that it keeps its color. */
export const glowing = (color: number, intensity = 1.4) => smooth(new Color(color).multiplyScalar(0.25).getHex(), { emissive: color, emissiveIntensity: intensity * 0.62 });

/** Fire inside of something, with dark crusts on it. Large bodies need a larger pattern. */
export function burning(color: number, crust = 0x2c0d07, size = 1, /* how much of it burns, from 0 to 1 */ share = 0.5): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: crust, emissive: color, emissiveIntensity: 1.5, roughness: 0.8, side: DoubleSide });
  const noise = createDetailTexture();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.noiseMap = { value: noise };
    shader.uniforms.patternSize = { value: size };
    shader.uniforms.firstFire = { value: 0.62 - share * 0.44 };
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSkin;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSkin = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSkin;\nuniform sampler2D noiseMap;\nuniform float patternSize;\nuniform float firstFire;")
      .replace(
        "#include <emissivemap_fragment>",
        `vec3 skin = vSkin / patternSize;
        float crust = texture2D(noiseMap, skin.xy * 1.9 + skin.z).r * 0.6 + texture2D(noiseMap, skin.yz * 4.3).r * 0.4;
        totalEmissiveRadiance *= 0.04 + smoothstep(firstFire, firstFire + 0.22, crust) * 1.5;`,
      );
  };
  return material;
}

export function add(parent: Object3D, geometry: BufferGeometry, surface: Material): Mesh {
  const mesh = new Mesh(geometry, surface);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

/** The base for creatures that move their parts by themselves instead of with an animation */
export abstract class Creature implements Body {
  readonly root = new Group();
  protected readonly body = new Group();
  /** With the opacity that they have when the body is fully visible */
  private readonly materials = new Map<MeshStandardMaterial, number>();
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
    for (const [surface, own] of this.materials) {
      surface.opacity = opacity * own;
      surface.transparent = surface.opacity < 1;
    }
  }

  protected use(...surfaces: MeshStandardMaterial[]): void {
    for (const surface of surfaces) if (!this.materials.has(surface)) this.materials.set(surface, surface.opacity);
  }

  protected abstract animate(time: number, stride: number, pose: ActorPose): void;
}
