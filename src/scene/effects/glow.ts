/* Many small lights in one draw call: the effects of skills, hits, and projectiles with their tails */
import { AdditiveBlending, Color, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";

const MAX_LIGHTS = 1400;

const VERTEX = /* glsl */ `
  attribute vec3 center;
  attribute vec3 tail;      /* where the light comes from, zero for round ones */
  attribute vec4 tint;
  attribute vec2 size;      /* the radius, and how sharp the core is */
  varying vec2 vPlace;
  varying vec4 vTint;
  varying float vCore;
  void main() {
    vPlace = position.xy;
    vTint = tint;
    vCore = size.y;
    vec3 toCamera = normalize(cameraPosition - center);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 place = center;
    if (dot(tail, tail) > 0.0001) {
      vec3 side = normalize(cross(tail, toCamera));
      place += position.x * side * size.x + (position.y > 0.0 ? -normalize(tail) * size.x : tail) * abs(position.y);
    } else {
      place += (right * position.x + up * position.y) * size.x;
    }
    gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  varying vec2 vPlace;
  varying vec4 vTint;
  varying float vCore;
  void main() {
    float distance = length(vPlace);
    float halo = pow(max(0.0, 1.0 - distance), 2.2);
    float core = smoothstep(0.42, 0.0, distance) * vCore;
    gl_FragColor = vec4(mix(vTint.rgb, vec3(1.0), core * 0.75) * (halo + core), 1.0) * vTint.a;
    #include <colorspace_fragment>
  }`;

export class Lights {
  readonly mesh: Mesh;
  private count = 0;
  private readonly geometry = new InstancedBufferGeometry();
  private readonly center = new InstancedBufferAttribute(new Float32Array(MAX_LIGHTS * 3), 3);
  private readonly tail = new InstancedBufferAttribute(new Float32Array(MAX_LIGHTS * 3), 3);
  private readonly tint = new InstancedBufferAttribute(new Float32Array(MAX_LIGHTS * 4), 4);
  private readonly size = new InstancedBufferAttribute(new Float32Array(MAX_LIGHTS * 2), 2);

  constructor() {
    const plane = new PlaneGeometry(2, 2);
    this.geometry.index = plane.index;
    this.geometry.setAttribute("position", plane.attributes.position);
    for (const [name, attribute] of Object.entries({ center: this.center, tail: this.tail, tint: this.tint, size: this.size })) this.geometry.setAttribute(name, attribute);
    this.mesh = new Mesh(this.geometry, new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }

  begin(): void {
    this.count = 0;
  }

  add(center: Vector3, radius: number, color: Color, alpha: number, core = 1, tail?: Vector3): void {
    if (this.count >= MAX_LIGHTS || alpha <= 0.003) return;
    const index = this.count++;
    this.center.setXYZ(index, center.x, center.y, center.z);
    this.tail.setXYZ(index, tail?.x ?? 0, tail?.y ?? 0, tail?.z ?? 0);
    this.tint.setXYZW(index, color.r, color.g, color.b, alpha);
    this.size.setXY(index, radius, core);
  }

  end(): void {
    this.geometry.instanceCount = this.count;
    for (const attribute of [this.center, this.tail, this.tint, this.size]) attribute.needsUpdate = true;
  }
}
