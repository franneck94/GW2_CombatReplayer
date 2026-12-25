/* Sky, light, fog and floating dust. They change when the camera goes to another stage. */
import { BackSide, BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh, Points, ShaderMaterial, SphereGeometry, Vector3, type Camera, type Scene, type Texture } from "three";
import type { Theme } from "./themes.ts";

const SHADOW_SIZE = 34;
const SHADOW_DISTANCE = 70;
const SKY_RADIUS = 380;
const PARTICLES = 420;
const PARTICLE_BOX = 46;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 top;
  uniform vec3 horizon;
  uniform vec3 bottom;
  uniform sampler2D noise;
  uniform float time;
  varying vec3 vDirection;
  void main() {
    vec3 direction = normalize(vDirection);
    float height = direction.y;
    vec3 color = height > 0.0 ? mix(horizon, top, pow(height, 0.55)) : mix(horizon, bottom, pow(-height, 0.4));
    if (height > 0.02) {
      vec2 plane = direction.xz / (height + 0.25);
      float cloud = texture2D(noise, plane * 0.09 + time * 0.0012).r * 0.65 + texture2D(noise, plane * 0.23 - time * 0.002).r * 0.35;
      color = mix(color, horizon * 1.35, smoothstep(0.48, 0.78, cloud) * smoothstep(0.02, 0.3, height) * 0.55);
    }
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const PARTICLE_VERTEX = /* glsl */ `
  uniform float time;
  uniform float rise;
  uniform float size;
  uniform vec3 center;
  attribute float seed;
  varying float vAlpha;
  void main() {
    vec3 box = vec3(${PARTICLE_BOX.toFixed(1)});
    vec3 moved = position * box + vec3(sin(time * 0.3 + seed * 40.0), time * rise * (0.5 + seed), cos(time * 0.23 + seed * 70.0));
    /* they come back on the other side, so that they are always around the camera */
    vec3 place = center + mod(moved - center, box) - box * 0.5;
    vec4 view = viewMatrix * vec4(place, 1.0);
    vAlpha = (0.35 + 0.65 * abs(sin(time * (0.5 + seed) + seed * 90.0))) * smoothstep(23.0, 12.0, -view.z) * smoothstep(0.5, 3.0, -view.z);
    gl_Position = projectionMatrix * view;
    gl_PointSize = size * 900.0 / -view.z;
  }`;

const PARTICLE_FRAGMENT = /* glsl */ `
  uniform vec3 color;
  varying float vAlpha;
  void main() {
    float distance = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(color, smoothstep(0.5, 0.0, distance) * vAlpha * 0.6);
  }`;

export class Environment {
  readonly group = new Group();
  readonly sunDirection = new Vector3();
  private readonly sun = new DirectionalLight();
  private readonly ambient = new HemisphereLight();
  private readonly sky: ShaderMaterial;
  private readonly skyMesh: Mesh;
  private readonly particles: ShaderMaterial;
  private readonly particlePoints: Points;
  private theme: Theme | undefined;

  constructor(
    private readonly scene: Scene,
    noise: Texture,
  ) {
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    Object.assign(this.sun.shadow.camera, { left: -SHADOW_SIZE, right: SHADOW_SIZE, top: SHADOW_SIZE, bottom: -SHADOW_SIZE, near: 1, far: SHADOW_DISTANCE * 2 });

    this.sky = new ShaderMaterial({
      uniforms: { top: { value: new Color() }, horizon: { value: new Color() }, bottom: { value: new Color() }, noise: { value: noise }, time: { value: 0 } },
      vertexShader: "varying vec3 vDirection; void main() { vDirection = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: SKY_FRAGMENT,
      side: BackSide,
      depthWrite: false,
    });
    this.skyMesh = new Mesh(new SphereGeometry(SKY_RADIUS, 32, 20), this.sky);
    this.skyMesh.renderOrder = -10;
    this.skyMesh.frustumCulled = false;

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(Float32Array.from({ length: PARTICLES * 3 }, Math.random), 3));
    geometry.setAttribute("seed", new BufferAttribute(Float32Array.from({ length: PARTICLES }, Math.random), 1));
    this.particles = new ShaderMaterial({
      uniforms: { time: { value: 0 }, rise: { value: 0 }, size: { value: 0 }, color: { value: new Color() }, center: { value: new Vector3() } },
      vertexShader: PARTICLE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      transparent: true,
      depthWrite: false,
    });
    this.particlePoints = new Points(geometry, this.particles);
    this.particlePoints.frustumCulled = false;

    this.group.add(this.sun, this.sun.target, this.ambient, this.skyMesh, this.particlePoints);
  }

  apply(theme: Theme): void {
    if (theme === this.theme) return;
    this.theme = theme;
    const { uniforms } = this.sky;
    [uniforms.top, uniforms.horizon, uniforms.bottom].forEach((uniform, index) => uniform.value.set(theme.sky[index]));
    this.scene.fog = new Fog(theme.fog.color, theme.fog.near, theme.fog.far);
    this.sun.color.set(theme.sun.color);
    this.sun.intensity = theme.sun.intensity;
    this.sunDirection.set(...theme.sun.direction).normalize();
    this.ambient.color.set(theme.ambient.sky);
    this.ambient.groundColor.set(theme.ambient.ground);
    this.ambient.intensity = theme.ambient.intensity;
    this.particlePoints.visible = theme.particles !== undefined;
    if (!theme.particles) return;
    this.particles.uniforms.color.value.set(theme.particles.color);
    this.particles.uniforms.size.value = theme.particles.size;
    this.particles.uniforms.rise.value = theme.particles.rise;
  }

  /** The shadows are only near the place that the camera looks at. The time is in seconds. */
  update(time: number, camera: Camera, focus: Vector3): void {
    this.sun.target.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(this.sunDirection, SHADOW_DISTANCE);
    this.skyMesh.position.copy(camera.position);
    this.sky.uniforms.time.value = time;
    this.particles.uniforms.time.value = time;
    this.particles.uniforms.center.value.copy(camera.position);
  }
}
