/* A sea of mist around a platform, in several layers above each other, so that it has no sharp border where something looks out of it */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial, UniformsLib, UniformsUtils, Vector2, type Texture } from "three";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";

export interface Haze {
  kind: "haze";
  /** Near the platform, where light falls on it, and far away */
  light: number;
  shade: number;
  /** Of its highest and its lowest layer below the floor, in meters */
  top: number;
  bottom: number;
  /** From the middle of the platform, in meters */
  reach: number;
}

const LAYERS = 7;

const VERTEX = /* glsl */ `
  attribute float layer;
  varying float vLayer;
  varying vec2 vPlace;
  #include <fog_pars_vertex>
  void main() {
    vLayer = layer;
    vec4 place = modelMatrix * vec4(position, 1.0);
    vPlace = place.xz;
    vec4 mvPosition = viewMatrix * place;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform vec3 light;
  uniform vec3 shade;
  uniform vec2 middle;
  uniform vec2 reach;
  uniform float time;
  varying float vLayer;
  varying vec2 vPlace;
  #include <fog_pars_fragment>
  void main() {
    vec2 drift = vPlace / 74.0 + vec2(vLayer * 0.31 + time * 0.0016, vLayer * 0.17 - time * 0.0011);
    float bend = texture2D(noise, drift * 0.5 + 0.23).r;
    float large = texture2D(noise, drift + bend * 0.2).r;
    float fine = texture2D(noise, drift * 3.1 - bend * 0.3 + time * 0.002).r;
    float cloud = large * 0.68 + fine * 0.32;
    float away = length(vPlace - middle);
    /* the lowest layer is closed, and the highest one only has a few threads */
    float cover = smoothstep(vLayer * 0.62, vLayer * 0.62 + 0.42, cloud + 0.08);
    float alpha = cover * mix(0.96, 0.3, vLayer) * smoothstep(reach.y, reach.y * 0.8, away);
    vec3 own = mix(shade, light, smoothstep(reach.y * 0.62, reach.x, away) * 0.75 + 0.25 * cloud);
    gl_FragColor = vec4(own * (0.72 + cloud * 0.5), alpha);
    #include <fog_fragment>
  }`;

export function buildHaze({ light, shade, top, bottom, reach }: Haze, site: Site, noise: Texture): Parts {
  const [positions, layers, indices]: number[][] = [[], [], []];
  /* from below to above, as each layer has to be painted over the one below it */
  for (let index = 0; index < LAYERS; index++) {
    const part = index / (LAYERS - 1);
    for (const [x, z] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) {
      positions.push(site.center.x + x * reach, site.floor - bottom + (bottom - top) * part, site.center.z + z * reach);
      layers.push(part);
    }
    indices.push(...[0, 1, 2, 0, 2, 3].map((corner) => index * 4 + corner));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("layer", new BufferAttribute(new Float32Array(layers), 1));
  geometry.setIndex(indices);
  const material = new ShaderMaterial({
    uniforms: { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: noise }, light: { value: new Color(light) }, shade: { value: new Color(shade) }, middle: { value: new Vector2(site.center.x, site.center.z) }, reach: { value: new Vector2(site.radius, reach) }, time: { value: 0 } },
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: DoubleSide, fog: true,
  });
  const mesh = new Mesh(geometry, material);
  /* everything else that is transparent is above it */
  mesh.renderOrder = -1;
  return { object: mesh, update: (time) => void (material.uniforms.time.value = time / 1000) };
}
