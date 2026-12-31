/* What all bodies have in common that do not move like a human. */
import { Color, DoubleSide, Group, Mesh, MeshStandardMaterial, ShaderMaterial, type BufferGeometry, type Material, type Object3D } from "three";
import { createDetailTexture } from "../arena/floor-texture.ts";
import { setSeeThrough } from "../fade.ts";
import { addRelief, type Relief } from "../relief.ts";
import type { ActorPose, Body } from "./body.ts";

const STEP = 0.9;

export interface CreatureColors {
  main: number;
  dark: number;
  glow: number;
}

type Extra = Partial<{ color: number; emissive: number; emissiveIntensity: number; metalness: number; roughness: number; opacity: number; depthWrite: boolean }>;

export function smooth(color: number, extra: Extra = {}): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.15, side: DoubleSide, forceSinglePass: true, transparent: (extra.opacity ?? 1) < 1, ...extra });
}
/** With fine structures, like stone, bark or fur */
export const rough = (color: number, extra: Extra = {}, relief: Relief = {}) => addRelief(smooth(color, { roughness: 0.95, metalness: 0.05, ...extra }), { contrast: 0.75, isBody: true, ...relief });
export const metal = (color: number, extra: Extra = {}, relief: Relief = {}) => addRelief(smooth(color, { roughness: 0.42, metalness: 0.75, ...extra }), { contrast: 0.45, depth: 0.5, isBody: true, ...relief });
/** For shapes with their own colors */
export function painted(extra: Extra = {}, relief: Relief = {}): MeshStandardMaterial {
  const material = rough(0xffffff, extra, relief);
  material.vertexColors = true;
  return material;
}
/** Most of its light is its own, so that it keeps its color. */
export const glowing = (color: number, intensity = 1.4) => smooth(new Color(color).multiplyScalar(0.25).getHex(), { emissive: color, emissiveIntensity: intensity * 0.62 });

/** Light from the inside. The strength is a formula for the noise of a place, which is mostly between 0.3 and 0.7. */
function shiningThrough(color: number, crust: number, size: number, strength: string): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: crust, emissive: color, emissiveIntensity: 1.5, roughness: 0.8, side: DoubleSide, forceSinglePass: true });
  const noise = createDetailTexture();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.noiseMap = { value: noise };
    shader.uniforms.patternSize = { value: size };
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSkin;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSkin = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSkin;\nuniform sampler2D noiseMap;\nuniform float patternSize;")
      .replace(
        "#include <emissivemap_fragment>",
        `vec3 skin = vSkin / patternSize;
        float place = texture2D(noiseMap, skin.xy * 1.9 + skin.z).r * 0.6 + texture2D(noiseMap, skin.yz * 4.3).r * 0.4;
        totalEmissiveRadiance *= 0.04 + (${strength}) * 1.5;`,
      );
  };
  material.customProgramCacheKey = () => strength;
  return material;
}

/** Fire inside of something, with dark crusts on it. Large bodies need a larger pattern. */
export function burning(color: number, crust = 0x2c0d07, size = 1, /* how much of it burns, from 0 to 1 */ share = 0.5): MeshStandardMaterial {
  const first = 0.62 - share * 0.44;
  return shiningThrough(color, crust, size, `smoothstep(${first.toFixed(3)}, ${(first + 0.22).toFixed(3)}, place)`);
}

/** With light along its outline, and stars inside of it if they have a distance. It is in meters at the scale 1. */
export function starry(color: number, edge: number, { stars = 0.16, shine = 1, ...extra }: Extra & { stars?: number; shine?: number } = {}, relief: Relief = {}): MeshStandardMaterial {
  const material = rough(color, { roughness: 0.45, metalness: 0.15, ...extra }, relief);
  const { onBeforeCompile } = material;
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    Object.assign(shader.uniforms, { edgeColor: { value: new Color(edge).multiplyScalar(shine) }, starDistance: { value: stars } });
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vOwnPlace;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOwnPlace = position;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vOwnPlace;\nuniform vec3 edgeColor;\nuniform float starDistance;").replace(
      "#include <emissivemap_fragment>",
      `totalEmissiveRadiance += edgeColor * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.2);${stars === 0 ? "" : `
      vec3 grid = vOwnPlace / starDistance;
      vec3 dice = fract(sin(vec3(dot(floor(grid), vec3(127.1, 311.7, 74.7)), dot(floor(grid), vec3(269.5, 183.3, 246.1)), dot(floor(grid), vec3(113.5, 271.9, 124.6)))) * 43758.5453);
      totalEmissiveRadiance += vec3(0.6, 0.9, 1.0) * smoothstep(0.11, 0.03, length(fract(grid) - 0.2 - dice * 0.6)) * step(0.45, dice.y) * 2.4;`}`,
    );
  };
  material.customProgramCacheKey = () => (stars === 0 ? "edges" : "starry");
  return material;
}

/** Adds light along the outline to a material, whatever else was changed about it */
export function addAura(material: MeshStandardMaterial, color: number, shine: number): void {
  const { onBeforeCompile } = material;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    shader.uniforms.auraColor = { value: new Color(color).multiplyScalar(shine) };
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 auraColor;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += auraColor * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.4);");
  };
  material.customProgramCacheKey = () => `aura ${key}`;
}

/** Skin with its own colors, and with thin jagged cracks in it that shine. Here and there they are wide open. The share says how much of it has cracks, from 0 to 1. */
export function veined(color: number, share: number, extra: Extra = {}, relief: Relief = {}): MeshStandardMaterial {
  const material = painted(extra, relief);
  const { onBeforeCompile } = material;
  const noise = createDetailTexture();
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    Object.assign(shader.uniforms, { veinNoise: { value: noise }, veinColor: { value: new Color(color) }, veinShare: { value: share } });
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vVein;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvVein = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vVein;\nuniform sampler2D veinNoise;\nuniform vec3 veinColor;\nuniform float veinShare;")
      .replace(
        "#include <emissivemap_fragment>",
        `float course = texture2D(veinNoise, vVein.xy * vec2(1.3, 0.45) + vVein.z * 0.9).r * 0.55 + texture2D(veinNoise, vVein.zy * vec2(1.5, 0.5) + 0.37).r * 0.45;
        float region = texture2D(veinNoise, vVein.xy * 0.43 + vVein.z * 0.31 + 0.6).r * 0.5 + texture2D(veinNoise, vVein.zy * 0.37 + 0.2).r * 0.5;
        float lit = smoothstep(0.66 - veinShare * 0.4, 0.74 - veinShare * 0.4, region);
        float away = abs(course - 0.5);
        float open = smoothstep(0.62, 0.8, region + veinShare * 0.12);
        float crack = 1.0 - smoothstep(0.004 + open * 0.02, 0.011 + open * 0.04, away);
        float halo = 1.0 - smoothstep(0.0, 0.07, away);
        totalEmissiveRadiance += veinColor * lit * (crack * 1.25 + vec3(0.25, 0.55, 1.0) * halo * halo * 0.4);`,
      );
  };
  material.customProgramCacheKey = () => "veined";
  return material;
}

/** What is painted brighter than white shines by itself, whatever else was changed about the material. */
export function shineWhereBright(material: MeshStandardMaterial): MeshStandardMaterial {
  const { onBeforeCompile } = material;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_physical_fragment>",
      `float brightest = max(vColor.r, max(vColor.g, vColor.b));
      totalEmissiveRadiance += vColor.rgb * smoothstep(0.9, 2.2, brightest);
      diffuseColor.rgb /= max(1.0, brightest);
      #include <lights_physical_fragment>`,
    );
  };
  material.customProgramCacheKey = () => `bright ${key}`;
  return material;
}

/** Thin lines of light in something dark */
export const cracked = (color: number, crust: number, size = 1): MeshStandardMaterial => shiningThrough(color, crust, size, "1.0 - smoothstep(0.0, 0.03, abs(place - 0.5))");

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
  private readonly materials = new Map<Material, number>();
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
    this.body.position.z = 0;
    if (pose.life === "dead") {
      const fall = Math.min(1, pose.lifeTime / 1.2);
      this.body.rotation.x = -fall * 1.35;
      this.body.position.y = -fall * 0.15;
      return;
    }
    this.body.rotation.x = 0;
    this.body.scale.set(1, 1, 1);
    if (pose.leap) this.jump(pose.leap.progress);
    this.animate(this.time, this.stride, pose);
  }

  /** It bends its knees before and after it, and becomes longer in the air. */
  private jump(progress: number): void {
    const bend = progress < 0 ? Math.sin((1 + progress) * Math.PI) * 0.8 : progress > 1 ? Math.sin((2 - progress) * Math.PI * 0.5) : 0;
    const stretch = progress > 0 && progress < 1 ? Math.sin(progress * Math.PI * 2) * 0.06 : 0;
    const height = 1 - bend * 0.2 + stretch;
    this.body.scale.set(1 / Math.sqrt(height), height, 1 / Math.sqrt(height));
  }

  setOpacity(opacity: number): void {
    this.root.visible = opacity > 0.02;
    for (const [surface, own] of this.materials) setSeeThrough(surface, opacity * own, opacity * own < 1 || surface instanceof ShaderMaterial);
  }

  protected use(...surfaces: Material[]): void {
    for (const surface of surfaces) if (!this.materials.has(surface)) this.materials.set(surface, surface.opacity);
  }

  protected abstract animate(time: number, stride: number, pose: ActorPose): void;
}
