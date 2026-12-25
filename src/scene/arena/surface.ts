/* What is around and below a platform: water, clouds, lava, ground, or nothing but darkness */
import { CircleGeometry, Color, Mesh, MeshStandardMaterial, RepeatWrapping, ShaderMaterial, Vector3, type Object3D, type Texture } from "three";
import { addDetail } from "./platform.ts";
import type { Theme } from "./theme.ts";

const SIZE = 420;

const VERTEX = /* glsl */ `
  varying vec3 vPosition;
  void main() {
    vec4 position = modelMatrix * vec4(position, 1.0);
    vPosition = position.xyz;
    gl_Position = projectionMatrix * viewMatrix * position;
  }`;

/** The noise texture is moved in several directions at once, so that it never looks the same. */
const COMMON = /* glsl */ `
  uniform sampler2D noise;
  uniform float time;
  uniform vec3 color;
  uniform vec3 fogColor;
  uniform vec2 fogRange;
  uniform vec3 sunColor;
  uniform vec3 sunDirection;
  varying vec3 vPosition;
  float wave(vec2 p) {
    return texture2D(noise, p * 0.021 + time * vec2(0.006, 0.004)).r * 0.55
      + texture2D(noise, p * 0.057 - time * vec2(0.009, -0.007)).r * 0.3
      + texture2D(noise, p * 0.13 + time * vec2(-0.012, 0.015)).r * 0.15;
  }
  vec3 withFog(vec3 surface) {
    float distance = length(vPosition - cameraPosition);
    return mix(surface, fogColor, smoothstep(fogRange.x, fogRange.y, distance));
  }
  void finish(vec3 surface, float alpha) {
    gl_FragColor = vec4(withFog(surface), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const WATER = /* glsl */ `
  void main() {
    vec2 p = vPosition.xz;
    float step = 0.35;
    float height = wave(p);
    vec3 normal = normalize(vec3((height - wave(p + vec2(step, 0.0))) * 2.6, 1.0, (height - wave(p + vec2(0.0, step))) * 2.6));
    vec3 view = normalize(cameraPosition - vPosition);
    float edge = pow(1.0 - max(0.0, dot(normal, view)), 4.0);
    vec3 surface = mix(color * (0.35 + height * 0.75), fogColor * 1.9, edge * 0.8);
    float shine = pow(max(0.0, dot(reflect(-sunDirection, normal), view)), 90.0);
    surface += sunColor * shine * 0.5 + smoothstep(0.7, 0.95, height) * 0.05;
    finish(surface, 1.0);
  }`;

const LAVA = /* glsl */ `
  void main() {
    float height = wave(vPosition.xz * 1.4);
    vec3 surface = mix(vec3(0.05, 0.02, 0.02), color * 2.4, smoothstep(0.5, 0.62, height));
    finish(surface + vec3(1.0, 0.7, 0.3) * smoothstep(0.62, 0.72, height), 1.0);
  }`;

const CLOUDS = /* glsl */ `
  void main() {
    float height = wave(vPosition.xz * 0.45);
    finish(mix(fogColor * 0.7, color * 1.5, smoothstep(0.35, 0.72, height)), 1.0);
  }`;

const VOID = /* glsl */ `
  void main() {
    float height = wave(vPosition.xz * 0.5);
    finish(mix(color * 0.15, color * 2.2, smoothstep(0.45, 0.8, height)), 1.0);
  }`;

const SHADERS = { water: WATER, lava: LAVA, clouds: CLOUDS, void: VOID };

export interface Surface {
  object: Object3D;
  /** The time is in seconds, and the clear view is how much further away the fog starts. */
  update(time: number, clearView: number): void;
}

export function buildSurface(theme: Theme, noise: Texture): Surface {
  noise.wrapS = noise.wrapT = RepeatWrapping;
  const geometry = new CircleGeometry(SIZE, 48).rotateX(-Math.PI / 2);
  if (theme.below.kind === "ground") {
    const material = addDetail(new MeshStandardMaterial({ color: theme.below.color, roughness: 1 }), noise, 0.9);
    const object = new Mesh(geometry, material);
    object.receiveShadow = true;
    return { object, update: () => {} };
  }
  const uniforms = {
    noise: { value: noise },
    time: { value: 0 },
    color: { value: new Color(theme.below.color) },
    fogColor: { value: new Color(theme.fog.color) },
    fogRange: { value: [theme.fog.near, theme.fog.far] },
    sunColor: { value: new Color(theme.sun.color) },
    sunDirection: { value: new Vector3(...theme.sun.direction).normalize() },
  };
  const material = new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: COMMON + SHADERS[theme.below.kind] });
  const update = (time: number, clearView: number) => {
    uniforms.time.value = time;
    uniforms.fogRange.value = [theme.fog.near + clearView, theme.fog.far + clearView];
  };
  return { object: new Mesh(geometry, material), update };
}
