/* Slow projectiles that are balls with their own light. They can also be seen on a bright floor, unlike the lights in glow.ts. */
import { Color, InstancedMesh, Matrix4, ShaderMaterial, SphereGeometry, type Vector3 } from "three";

const MAX_ORBS = 160;

const VERTEX = /* glsl */ `
  varying vec3 vColor;
  varying float vFacing;
  void main() {
    vColor = instanceColor;
    vec4 view = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vFacing = max(0.0, dot(normalize(normalMatrix * mat3(instanceMatrix) * normal), normalize(-view.xyz)));
    gl_Position = projectionMatrix * view;
  }`;

/* a light middle and an edge in its color */
const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vFacing;
  void main() {
    gl_FragColor = vec4(mix(vColor * 0.75, vColor * 1.2 + 0.35, pow(vFacing, 2.5)), smoothstep(0.0, 0.35, vFacing));
    #include <colorspace_fragment>
  }`;

export class Orbs {
  readonly mesh = new InstancedMesh(new SphereGeometry(1, 20, 14), new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true }), MAX_ORBS);
  private readonly matrix = new Matrix4();

  constructor() {
    this.mesh.frustumCulled = false;
    this.mesh.setColorAt(0, new Color());
    this.mesh.count = 0;
  }

  begin(): void {
    this.mesh.count = 0;
  }

  /** The radius is in meters. */
  add(center: Vector3, radius: number, color: Color): void {
    if (this.mesh.count >= MAX_ORBS) return;
    this.mesh.setMatrixAt(this.mesh.count, this.matrix.makeScale(radius, radius, radius).setPosition(center));
    this.mesh.setColorAt(this.mesh.count++, color);
  }

  end(): void {
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }
}
