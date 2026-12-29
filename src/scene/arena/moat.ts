/*
 * The tower of Gorseval: its floor is a flat bowl with a rim of moss, and its walls are full of ivy and get wider to the bottom,
 * where the souls turn around it. The heights are those of the floor in the logs. See gorseval-tower.ts
 */
import { Color, DoubleSide, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, RingGeometry, ShaderMaterial, UniformsLib, UniformsUtils, Vector3, type Texture } from "three";
import { boulder, surface } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { METERS } from "../space.ts";
import type { Parts } from "./fixtures/parts.ts";
import { vine } from "./plants.ts";
import { createCloudNoise, createRandom } from "./random.ts";
import { repeat, UP } from "./scenery/tools.ts";

/** From the middle to the edge, in inches */
export const RIM = 1800;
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
    gl_FragColor = vec4(vec3(0.24, 0.4, 0.55), (0.18 + foam * 0.82) * edges);
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const HANGING = { count: 59, size: [1.9, 2.9], down: [0, 0.02] } as const;
const CLIMBING = { count: 59, size: [1.9, 3.3], down: [0.05, 0.75] } as const;
const [COLUMNS, ROWS] = [288, 30];
const mix = (from: number, to: number, part: number) => from + (to - from) * part;
const rise = (from: number, to: number, value: number) => ((part) => part * part * (3 - 2 * part))(Math.min(1, Math.max(0, (value - from) / (to - from))));

/** The middle is on the water, in the scene. */
export function buildBasin(center: Vector3, noise: Texture): Parts {
  const object = new Group();
  const random = createRandom(31);
  const edge = -bowlHeight(RIM) * METERS;
  const deep = edge - center.y + 2;
  const [buttress, bumps, growth] = [createCloudNoise(14, 13, 3), createCloudNoise(15, 24, 3), createCloudNoise(16, 21, 4)];
  /** A place on the wall. The direction is a part of a turn from the east over the south, and down goes from 0 at the rim to 1 below the water. */
  const wallAt = (part: number, down: number): Vector3 => {
    const angle = part * Math.PI * 2;
    /* less of it at the diagonals, where the updrafts are */
    const free = 1 - 0.7 * rise(0.86, 1, Math.abs(Math.sin(angle * 2)));
    const foot = rise(0.34, 0.68, buttress(part, 0.4)) * 11 * free + 5;
    const out = RIM * METERS - 0.4 + Math.min(1, down * 24) * 0.9 + down ** 0.55 * foot + (bumps(part, down * 0.09) - 0.5) * 3.4 * Math.min(1, down * 7);
    return new Vector3(center.x + Math.cos(angle) * out, edge + 0.12 - down * deep, center.z + Math.sin(angle) * out);
  };
  const [ivy, leaf, light, stone, shade] = [0x2a3812, 0x55651f, 0x8f9c36, 0x94806c, 0x1a2110].map((color) => new Color(color));
  const color = new Color();
  const wall = new Mesh(surface(COLUMNS, ROWS, (u, v) => {
    const down = v ** 1.35;
    const [patch, spot] = [growth(u, down * 0.07), bumps(u + 0.31, down * 0.09 + 0.4)];
    color.copy(ivy).lerp(leaf, rise(0.35, 0.65, spot)).lerp(light, rise(0.22, 0, down) * 0.75).lerp(shade, rise(0.45, 0.3, spot) * 0.6);
    color.lerp(stone, rise(0.57, 0.63, patch) * rise(0.02, 0.09, down));
    return [wallAt(u === 1 ? 0 : u, down).toArray(), color];
  }), addRelief(new MeshStandardMaterial({ vertexColors: true, roughness: 1, side: DoubleSide }), { contrast: 1.15, depth: 1.4 }));
  wall.receiveShadow = true;
  object.add(wall);

  /* leaves that hang from the rim and further down on the wall */
  const strands = [vine(random), vine(random)];
  for (const [{ count, size, down }, tint] of [[HANGING, 0x8f9e34], [CLIMBING, 0x5f7228]] as const) {
    const leaves = new MeshStandardMaterial({ color: new Color(tint).multiplyScalar(1.4), roughness: 0.85, vertexColors: true });
    const places = Array.from({ length: count }, (_, index) => {
      const part = (index + random() * 0.8) / count;
      const own = mix(size[0], size[1], random());
      return new Matrix4().compose(wallAt(part, mix(down[0], down[1], random())), facingAway(part), new Vector3(own, own, own));
    });
    strands.forEach((strand, index) => object.add(repeat(strand, leaves, places.filter((_, at) => at % strands.length === index))));
  }
  /* cushions of moss on the rim */
  const moss = addRelief(new MeshStandardMaterial({ color: 0x5f7a1c, roughness: 1 }), { contrast: 1 });
  object.add(repeat(boulder(1, 1, 1, 5, 0.3, 3), moss, Array.from({ length: 46 }, (_, index) => {
    const angle = ((index + random() * 0.8) / 46) * Math.PI * 2;
    const away = (RIM - 12 - random() * 26) * METERS;
    const size = 0.7 + random() ** 2 * 1.5;
    return new Matrix4().compose(new Vector3(center.x + Math.cos(angle) * away, edge, center.z + Math.sin(angle) * away), new Quaternion().setFromAxisAngle(UP, -angle), new Vector3(size * 0.75, 0.35 + random() * 0.5, size * 1.5));
  }), true));

  const reach = [(RIM - 60) * METERS, (RIM + 900) * METERS];
  const uniforms = { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: noise }, time: { value: 0 }, reach: { value: reach } };
  const foam = new Mesh(new RingGeometry(reach[0], reach[1], 128, 3).rotateX(-Math.PI / 2), new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, fog: true, transparent: true, depthWrite: false, side: DoubleSide }));
  foam.position.copy(center);
  foam.position.y += 0.35;
  object.add(foam);
  return { object, update: (time) => void (uniforms.time.value = time / 1000) };
}

/** For something on the wall in this direction, so that its +z axis points away from the middle */
const facingAway = (part: number) => new Quaternion().setFromAxisAngle(UP, Math.PI / 2 - part * Math.PI * 2);
