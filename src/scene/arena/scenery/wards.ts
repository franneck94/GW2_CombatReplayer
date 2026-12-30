/* Blue light where a wall is broken: it holds the stones together, and nobody gets through */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial, UniformsLib, UniformsUtils, type Texture } from "three";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";

export interface Wards {
  kind: "wards";
  color: number;
  /** In inches of the game: along which line, and from where to where above the floor */
  places: { from: [x: number, y: number]; to: [x: number, y: number]; low: number; high: number }[];
}

const VERTEX = /* glsl */ `
  attribute vec3 place;     /* meters along it and upwards, and a number of its own */
  attribute vec2 part;      /* from 0 to 1 */
  varying vec3 vPlace;
  varying vec2 vPart;
  varying vec2 vGround;
  #include <fog_pars_vertex>
  void main() {
    vPlace = place;
    vPart = part;
    vGround = (modelMatrix * vec4(position, 1.0)).xz;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform vec3 color;
  uniform float time;
  uniform vec3 middle;
  varying vec3 vPlace;
  varying vec2 vGround;
  varying vec2 vPart;
  #include <fog_pars_fragment>
  void main() {
    /* nothing between the camera and the fight */
    vec2 away = vGround - middle.xz;
    if (dot(cameraPosition.xz - middle.xz, normalize(away)) > length(away)) discard;
    /* long upright shards of light */
    vec2 drift = vPlace.xy * vec2(0.085, 0.02) + vPlace.z;
    float bend = texture2D(noise, drift * 0.7 + vec2(0.0, time * 0.012)).r;
    float cloud = texture2D(noise, drift + bend * 0.3 - vec2(time * 0.01, time * 0.03)).r;
    /* its edge is that of broken stones, in steps */
    vec2 stone = floor(vPlace.xy / vec2(0.9, 0.45));
    float ragged = texture2D(noise, stone * 0.131 + vPlace.z).r;
    vec2 edge = min(vPart, 1.0 - vPart);
    float shape = smoothstep(0.1, 0.42, min(edge.x * 2.2, edge.y * 1.5) + (ragged - 0.45) * 0.34);
    float thread = pow(1.0 - abs(cloud - 0.5) * 2.0, 7.0);
    vec3 light = mix(color, vec3(0.3, 0.2, 0.95), bend) * (0.2 + cloud * 0.5) + vec3(0.3, 0.5, 0.9) * thread * 0.3;
    #ifdef USE_FOG
      /* right before the camera it would cover the fight */
      shape *= (1.0 - smoothstep(fogNear, fogFar, vFogDepth)) * smoothstep(8.0, 30.0, vFogDepth);
    #endif
    gl_FragColor = vec4(light, shape * (0.26 + thread * 0.4));
  }`;

export function buildWards({ color, places }: Wards, site: Site, noise: Texture): Parts {
  const [positions, own, parts, indices]: number[][] = [[], [], [], []];
  places.forEach(({ from, to, low, high }, ward) => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]) * METERS;
    const first = positions.length / 3;
    for (const along of [0, 1]) for (const up of [0, 1]) {
      const height = (low + (high - low) * up) * METERS;
      positions.push((from[0] + (to[0] - from[0]) * along) * METERS, site.floor + height, -(from[1] + (to[1] - from[1]) * along) * METERS);
      own.push(along * long, height, ward * 0.37);
      parts.push(along, up);
    }
    indices.push(first, first + 2, first + 1, first + 1, first + 2, first + 3);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("place", new BufferAttribute(new Float32Array(own), 3));
  geometry.setAttribute("part", new BufferAttribute(new Float32Array(parts), 2));
  geometry.setIndex(indices);
  const material = new ShaderMaterial({
    uniforms: { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: noise }, color: { value: new Color(color) }, time: { value: 0 }, middle: { value: site.view } },
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: DoubleSide, fog: true, blending: AdditiveBlending,
  });
  return { object: new Mesh(geometry, material), update: (time) => void (material.uniforms.time.value = time / 1000) };
}
