/* Smoke and fire that rises from a body. Each one is a flat sheet that always faces the camera, so that it is soft from all sides. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Mesh, NormalBlending, ShaderMaterial, type Texture } from "three";
import { createDetailTexture } from "../arena/floor-texture.ts";

export interface Flame {
  at: [x: number, y: number, z: number];
  width: number;
  height: number;
  /** At its foot and at its tip */
  colors: [foot: number, tip: number];
  /** From 0 to 1 */
  opacity?: number;
  /** Usually 1 */
  speed?: number;
  /** Fire is added to what is behind it, smoke covers it. */
  isFire?: boolean;
}

let noise: Texture | undefined;

const VERTEX = /* glsl */ `
  uniform vec2 size;
  varying vec2 vSheet;
  void main() {
    vSheet = position.xy;
    vec3 foot = modelMatrix[3].xyz;
    vec3 up = modelMatrix[1].xyz;
    vec3 toCamera = normalize(cameraPosition - foot);
    /* from above it rises to the top of the picture, otherwise it would only be a line */
    vec3 pictureUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * length(up);
    up = mix(up, pictureUp, smoothstep(0.6, 0.95, abs(dot(normalize(up), toCamera))));
    vec3 side = normalize(cross(up, toCamera)) * length(modelMatrix[0].xyz);
    gl_Position = projectionMatrix * viewMatrix * vec4(foot + up * position.y * size.y + side * position.x * size.x, 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform vec3 foot;
  uniform vec3 tip;
  uniform float strength;
  uniform float time;
  uniform float seed;
  uniform vec2 size;
  varying vec2 vSheet;
  void main() {
    float up = vSheet.y;
    vec2 place = vec2(vSheet.x * size.x / size.y, up);
    float sway = (texture2D(noise, vec2(up * 0.21 - time * 0.16, seed)).r - 0.5) * 0.85 * up;
    float x = (vSheet.x - sway) * 2.0;
    /* narrow at its foot, pointed at its tip */
    float wide = mix(0.42, 0.9, smoothstep(0.0, 0.3, up)) * (1.0 - up * 0.62);
    float curls = texture2D(noise, place * vec2(0.62, 0.4) + vec2(seed, -time * 0.21)).r * 0.58 + texture2D(noise, place * vec2(1.7, 1.05) + vec2(-seed, -time * 0.44)).r * 0.42;
    float density = smoothstep(-0.05, 0.75, 1.0 - abs(x) / wide + (curls - 0.52) * 3.2 - up * up * 0.75) * smoothstep(0.0, 0.1, up) * smoothstep(1.0, 0.8, up) * smoothstep(0.5, 0.42, abs(vSheet.x));
    vec3 color = mix(foot, tip, smoothstep(0.05, 0.85, up + (curls - 0.5) * 0.9)) * (0.55 + curls * 0.85);
    gl_FragColor = vec4(color, density * strength);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Its time is in seconds. */
export function createFlame({ at, width, height, colors: [foot, tip], opacity = 0.8, speed = 1, isFire = false }: Flame, seed: number): { mesh: Mesh; material: ShaderMaterial; update(time: number): void } {
  noise ??= createDetailTexture();
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(Float32Array.of(-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const uniforms = { noise: { value: noise }, foot: { value: new Color(foot) }, tip: { value: new Color(tip) }, strength: { value: opacity }, time: { value: 0 }, seed: { value: (seed * 0.377) % 1 }, size: { value: [width, height] } };
  const material = new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, opacity, depthWrite: false, blending: isFire ? AdditiveBlending : NormalBlending });
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return {
    mesh,
    material,
    update(time) {
      uniforms.time.value = time * speed + seed * 3.7;
      /* it fades out together with its body */
      uniforms.strength.value = material.opacity;
    },
  };
}
