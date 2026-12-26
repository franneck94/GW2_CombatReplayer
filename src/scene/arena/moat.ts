/*
 * The basin of Gorseval: a broad rim of mossy stone around its bowl of earth, with a low parapet of rocks at both sides of it,
 * walls of rock that go down into the lake, and foam where the water turns around them.
 * The sizes are those of the model of the rim and of the floor in the logs.
 */
import { DoubleSide, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, RingGeometry, ShaderMaterial, UniformsLib, UniformsUtils, Vector3, type Texture } from "three";
import { boulder } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { METERS } from "../space.ts";
import type { Parts } from "./fixtures/parts.ts";
import { createRandom } from "./random.ts";
import { repeat, UP } from "./scenery/tools.ts";

/** From the middle of the basin, in inches: where the flat rim starts, and where it ends */
export const RIM = { inner: 1500, outer: 1800 };
/** The height of the floor at a distance from the middle, in the game, in which it gets smaller higher up */
const BOWL: [radius: number, height: number][] = [[0, -1910], [500, -1924], [700, -1950], [900, -1967], [1100, -1976], [1400, -1990], [1500, -1992], [1900, -1993]];

export function bowlHeight(radius: number): number {
  const next = BOWL.findIndex(([at]) => at >= radius);
  if (next <= 0) return next === 0 ? BOWL[0][1] : BOWL[BOWL.length - 1][1];
  const [[from, low], [to, high]] = [BOWL[next - 1], BOWL[next]];
  return low + ((high - low) * (radius - from)) / (to - from);
}

const VERTEX = /* glsl */ `
  #include <common>
  #include <fog_pars_vertex>
  varying vec2 vPlace;
  void main() {
    vPlace = position.xz;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

/** White foam that turns slowly around the foot of the walls */
const FRAGMENT = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform sampler2D noise;
  uniform float time;
  uniform vec2 reach;
  varying vec2 vPlace;
  void main() {
    float radius = length(vPlace);
    float turn = atan(vPlace.y, vPlace.x) / 6.283185 + radius * 0.004 + time * 0.012;
    float broad = textureLod(noise, vec2(turn * 4.0, radius * 0.04), 0.0).r;
    float fine = textureLod(noise, vec2(turn * 9.0 + 0.3, radius * 0.11), 0.0).r;
    float foam = smoothstep(0.45, 0.75, broad * 0.55 + fine * 0.45);
    float edges = smoothstep(reach.x, reach.x + 1.0, radius) * smoothstep(reach.y, reach.x + 1.5, radius);
    gl_FragColor = vec4(vec3(0.6, 0.76, 0.9), (0.18 + foam * 0.82) * edges);
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** The middle is on the water, in the scene. */
export function buildBasin(center: Vector3, noise: Texture): Parts {
  const object = new Group();
  const random = createRandom(31);
  const rock = () => addRelief(new MeshStandardMaterial({ color: 0x85806c, roughness: 1 }), { contrast: 1.2, cover: { color: 0x4e5a1e, amount: 0.38, size: 3 } });
  const place = new Vector3();
  const size = new Vector3();
  const turn = new Quaternion();
  /** Rocks around a circle, with a height in inches of the game that the floor has there */
  const ring = (radius: number, count: number, rise: number, spread: number, scale: () => [number, number, number], start = 0) =>
    Array.from({ length: count }, (_, index) => {
      const angle = (start + (index + random() * 0.3) / count) * Math.PI * 2;
      const distance = (radius + (random() - 0.5) * spread) * METERS;
      place.set(center.x + Math.cos(angle) * distance, -bowlHeight(radius) * METERS + rise, center.z - Math.sin(angle) * distance);
      turn.setFromAxisAngle(UP, angle + Math.PI / 2 + (random() - 0.5) * 0.3);
      return new Matrix4().compose(place, turn, size.set(...scale()));
    });
  const shapes = [boulder(1, 1, 1, 5, 0.34, 7), boulder(1, 1, 1, 17, 0.42, 6), boulder(1, 1, 1, 41, 0.38, 8)];
  const material = rock();
  shapes.forEach((shape, index) => {
    const places = [
      /* the low parapet where the floor of the bowl ends */
      ...ring(RIM.inner, 52, 0.1 + 0.02 * index, 16, () => [1.7 + random() * 0.7, 0.55 + random() * 0.3, 0.65 + random() * 0.35]),
      /* the higher one at the outer edge */
      ...ring(RIM.outer - 20, 44, 0.35, 40, () => [2.4 + random() * 1.3, 1.3 + random() * 1.3, 1.1 + random() * 0.8]),
      /* rocks below the rim, down to the water */
      ...Array.from({ length: 30 }, (_, at) => ring(RIM.outer - 40, 1, -1.5 - random() * 9, 30, () => [3 + random() * 2.5, 2 + random() * 3, 2 + random() * 2], at / 30)).flat(),
    ];
    object.add(repeat(shape, material, places.filter((_, at) => at % shapes.length === index), true));
  });

  const reach = [(RIM.outer - 60) * METERS, (RIM.outer + 650) * METERS];
  const uniforms = { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: noise }, time: { value: 0 }, reach: { value: reach } };
  const foam = new Mesh(new RingGeometry(reach[0], reach[1], 128, 3).rotateX(-Math.PI / 2), new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, fog: true, transparent: true, depthWrite: false, side: DoubleSide }));
  foam.position.copy(center);
  foam.position.y += 0.35;
  object.add(foam);
  return { object, update: (time) => void (uniforms.time.value = time / 1000) };
}
