/* What is around and below a platform: water, clouds, lava, ground, or nothing but darkness */
import { CircleGeometry, Color, Group, Mesh, MeshStandardMaterial, RepeatWrapping, RingGeometry, ShaderMaterial, Vector3, type BufferGeometry, type Object3D, type Texture } from "three";
import { addRelief } from "../relief.ts";
import { createCloudNoise } from "./random.ts";
import type { Site } from "./site.ts";
import type { Theme } from "./theme.ts";

/** In inches */
const DEEP = 1300;
const SIZE = 420;
/** Of a ground with hills */
const [RINGS, DIRECTIONS] = [72, 180];
/** In meters */
const BUMP = 1.3;
const BUMP_DISTANCE = 14;

const VERTEX = /* glsl */ `
  varying vec3 vPosition;
  varying vec2 vCenter;
  void main() {
    vCenter = modelMatrix[3].xz;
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
  uniform float glint;
  varying vec3 vPosition;
  varying vec2 vCenter;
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
    surface += sunColor * shine * glint + smoothstep(0.7, 0.95, height) * 0.05;
    finish(surface, 1.0);
  }`;

/** Long streaks around the middle. Reading the texture without smaller versions of it avoids a line where the angle starts again. */
const WHIRL = /* glsl */ `
  void main() {
    vec2 p = vPosition.xz - vCenter;
    float radius = length(p);
    float turn = atan(p.y, p.x) / 6.283185 + radius * 0.0035 + time * 0.011;
    float broad = textureLod(noise, vec2(turn * 3.0, radius * 0.021), 0.0).r;
    float fine = textureLod(noise, vec2(turn * 5.0 + 0.4, radius * 0.083), 0.0).r;
    float streaks = smoothstep(0.42, 0.78, broad * 0.45 + fine * 0.55);
    vec3 surface = mix(color * 0.22, color * 1.25, broad) + vec3(0.35, 0.8, 1.0) * streaks * streaks * 0.4;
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

const SHADERS = { water: WATER, whirl: WHIRL, lava: LAVA, clouds: CLOUDS, void: VOID };

export interface Surface {
  object: Object3D;
  /** The time is in seconds, and the clear view is how much further away the fog starts. */
  update(time: number, clearView: number): void;
}

/** The hills are higher further away from the platform, so that nothing covers its edge. */
function buildHills(site: Site, groundAt: Site["groundAt"], reach: number): BufferGeometry {
  const geometry = new RingGeometry(0.1, 1, DIRECTIONS, RINGS).rotateX(-Math.PI / 2);
  const noise = createCloudNoise(12, 8, 4);
  const { position } = geometry.attributes;
  for (let index = 0; index < position.count; index++) {
    const [x, z] = [position.getX(index), position.getZ(index)];
    /* the parts are smaller in the middle */
    const distance = ((Math.hypot(x, z) - 0.1) / 0.9) ** 2 * reach;
    const angle = Math.atan2(z, x);
    const [sceneX, sceneZ] = [site.center.x + Math.cos(angle) * distance, site.center.z + Math.sin(angle) * distance];
    const bump = Math.min(1, Math.max(0, distance - site.reach(angle)) / BUMP_DISTANCE) * BUMP;
    position.setXYZ(index, sceneX - site.center.x, groundAt(sceneX, sceneZ) - site.surface + (noise(sceneX / 260, sceneZ / 260) - 0.6) * bump, sceneZ - site.center.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function buildSurface(theme: Theme, site: Site, noise: Texture): Surface {
  noise.wrapS = noise.wrapT = RepeatWrapping;
  /* a closed hall ends at its walls */
  if (theme.below.kind === "nothing") return { object: new Group(), update: () => {} };
  if (theme.below.kind === "ground") {
    const material = addRelief(new MeshStandardMaterial({ color: theme.below.color, roughness: 1 }), { contrast: 0.9, cover: theme.below.patches });
    const object = new Mesh(buildHills(site, theme.below.ground ? () => site.surface : site.groundAt, theme.below.reach ?? SIZE), material);
    /* far below, the edge of the area with shadows would be a dark square on it */
    object.receiveShadow = theme.below.depth < DEEP;
    return { object, update: () => {} };
  }
  const geometry = new CircleGeometry(theme.below.reach ?? SIZE, 48).rotateX(-Math.PI / 2);
  const uniforms = {
    noise: { value: noise },
    time: { value: 0 },
    color: { value: new Color(theme.below.color) },
    fogColor: { value: new Color(theme.fog.color) },
    fogRange: { value: [theme.fog.near, theme.fog.far] },
    glint: { value: theme.below.glint ?? 0.5 },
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
