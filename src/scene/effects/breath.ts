/* A breath of flames out of a mouth: soft puffs that fly into a cone, grow and turn from yellow to dark red. All of it follows from the time alone. */
import { BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3 } from "three";
import type { Thrown } from "../../replay/model.ts";
import { createDetailTexture } from "../arena/floor-texture.ts";
import { METERS, toScene } from "../space.ts";

const MAX_PUFFS = 480;
const PUFFS = 160;
/** In milliseconds: how long a puff flies */
const LIFE = 550;
/** In inches: how far in front of the middle of the body the mouth is */
const AHEAD = 100;

const VERTEX = /* glsl */ `
  attribute vec3 center;
  attribute vec3 look;      /* size, age from 0 to 1, seed */
  varying vec2 vPlace;
  varying vec3 vLook;
  void main() {
    vPlace = position.xy * 2.0;
    vLook = look;
    vec4 view = viewMatrix * vec4(center, 1.0);
    view.xy += position.xy * look.x;
    gl_Position = projectionMatrix * view;
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  varying vec2 vPlace;
  varying vec3 vLook;
  void main() {
    float curls = texture2D(noise, vPlace * 0.28 + vLook.z * vec2(3.7, 1.9) - vLook.y * 0.4).r;
    float density = smoothstep(1.0, 0.1, length(vPlace) + (0.5 - curls) * 1.3);
    float age = vLook.y;
    vec3 color = mix(vec3(1.0, 0.82, 0.3), vec3(1.0, 0.36, 0.03), smoothstep(0.0, 0.45, age));
    color = mix(color, vec3(0.45, 0.06, 0.01), smoothstep(0.55, 1.0, age));
    gl_FragColor = vec4(color, density * 0.5 * smoothstep(1.0, 0.6, age));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const random = (seed: number, part: number) => { const value = Math.sin(seed * 12.9898 + part * 78.233) * 43758.5453; return value - Math.floor(value); };

export class Breaths {
  readonly mesh: Mesh;
  private readonly geometry = new InstancedBufferGeometry();
  private readonly center = new InstancedBufferAttribute(new Float32Array(MAX_PUFFS * 3), 3);
  private readonly look = new InstancedBufferAttribute(new Float32Array(MAX_PUFFS * 3), 3);
  private count = 0;
  private readonly from = new Vector3();
  private readonly to = new Vector3();

  constructor() {
    this.geometry.setAttribute("position", new BufferAttribute(Float32Array.of(-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0), 3));
    this.geometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.center.setUsage(DynamicDrawUsage);
    this.look.setUsage(DynamicDrawUsage);
    this.geometry.setAttribute("center", this.center);
    this.geometry.setAttribute("look", this.look);
    this.geometry.instanceCount = 0;
    const material = new ShaderMaterial({ uniforms: { noise: { value: createDetailTexture() } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false });
    this.mesh = new Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }

  clear(): void {
    this.count = 0;
  }

  add({ start, end, from, to, arc = 0, spread = 60 }: Thrown, time: number): void {
    toScene(from, this.from);
    toScene(to, this.to);
    const [alongX, alongZ] = [this.to.x - this.from.x, this.to.z - this.from.z];
    const length = Math.hypot(alongX, alongZ) || 1;
    const heading = Math.atan2(alongZ, alongX);
    const ahead = AHEAD * METERS;
    for (let puff = 0; puff < PUFFS && this.count < MAX_PUFFS; puff++) {
      /* each puff leaves again and again as long as the breath lasts */
      const since = time - start - (puff / PUFFS) * LIFE;
      if (since < 0) continue;
      const turn = Math.floor(since / LIFE);
      if (start + (puff / PUFFS) * LIFE + turn * LIFE > end - LIFE) continue;
      const age = (since % LIFE) / LIFE;
      const seed = puff + turn * PUFFS;
      const angle = heading + (random(seed, 1) - 0.5) * ((spread * Math.PI) / 180);
      const far = ahead + (length - ahead) * age * (0.8 + random(seed, 2) * 0.2);
      const height = arc * METERS * (1 - age) + 0.9 * age + (random(seed, 3) - 0.5) * 2 * age;
      this.center.setXYZ(this.count, this.from.x + Math.cos(angle) * far, this.from.y + height, this.from.z + Math.sin(angle) * far);
      this.look.setXYZ(this.count, 0.6 + age * (2.2 + random(seed, 4) * 1.2), age, random(seed, 5));
      this.count++;
    }
  }

  done(): void {
    this.geometry.instanceCount = this.count;
    this.center.needsUpdate = true;
    this.look.needsUpdate = true;
  }
}
