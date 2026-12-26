/* Pale smoke that stands along the edge of the platform and keeps everybody inside */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial, UniformsLib, UniformsUtils, type Texture } from "three";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";

export interface Veil {
  kind: "veil";
  color: number;
  height: number;
  /** From 0 to 1, usually 0.5 */
  opacity?: number;
}

const STEP = 1.2;

const VERTEX = /* glsl */ `
  attribute vec2 place;
  varying vec2 vPlace;
  #include <fog_pars_vertex>
  void main() {
    vPlace = place;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform vec3 color;
  uniform float opacity;
  uniform float time;
  varying vec2 vPlace;
  #include <fog_pars_fragment>
  void main() {
    vec2 drift = vec2(vPlace.x * 0.032 + time * 0.012, vPlace.y * 0.16 - time * 0.07);
    float bend = texture2D(noise, drift * 0.6 + 0.31).r;
    float cloud = texture2D(noise, drift + bend * 0.22).r;
    /* thin threads where the noise is in its middle */
    float thread = pow(1.0 - abs(texture2D(noise, drift * vec2(1.3, 0.8) + bend * 0.35).r - 0.5) * 2.0, 9.0);
    float low = 1.0 - vPlace.y;
    float strength = thread * low * smoothstep(0.35, 0.6, bend) * 1.3 + smoothstep(0.42, 0.85, cloud) * low * low * 0.75;
    gl_FragColor = vec4(color * (0.75 + thread * 0.7), min(1.0, strength) * opacity * smoothstep(0.0, 0.05, vPlace.y));
    #include <fog_fragment>
  }`;

export function buildVeil({ color, height, opacity = 0.5 }: Veil, site: Site, noise: Texture): Parts {
  const [positions, places, indices]: number[][] = [[], [], []];
  for (const edge of site.edges(STEP)) {
    const first = positions.length / 3;
    /* the last column is at the same place as the first one, but further along */
    for (let column = 0; column <= edge.length; column++) {
      const { x, z } = edge[column % edge.length];
      for (const up of [0, 1]) {
        positions.push(x, site.floor + up * height, z);
        places.push(column * STEP, up);
      }
      const start = first + column * 2;
      if (column < edge.length) indices.push(start, start + 2, start + 1, start + 1, start + 2, start + 3);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("place", new BufferAttribute(new Float32Array(places), 2));
  geometry.setIndex(indices);
  const material = new ShaderMaterial({
    uniforms: { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: noise }, color: { value: new Color(color) }, opacity: { value: opacity }, time: { value: 0 } },
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: DoubleSide, fog: true,
  });
  return { object: new Mesh(geometry, material), update: (time) => void (material.uniforms.time.value = time / 1000) };
}
