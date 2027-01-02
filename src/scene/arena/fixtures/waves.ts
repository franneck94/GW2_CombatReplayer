/* The walls of water that Kela's fight sends over the arena: a swell of bright blue water with foam before it, as wide as its radius to both sides */
import { DoubleSide, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sheet } from "../../figure/geometry.ts";
import { METERS } from "../../space.ts";
import { createRandom } from "../random.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

/** In meters: how high it is, and how long its back is. At its front it nearly stands upright. */
const [HEIGHT, LENGTH] = [4.2, 15];
/** From its front to its end: how far along its length, and the share of its height */
const PROFILE: [back: number, height: number][] = [[0.02, 0], [-0.015, 0.45], [-0.02, 0.8], [0.03, 1], [0.12, 0.98], [0.3, 0.72], [0.55, 0.38], [0.8, 0.12], [1, 0]];
const RISE_SECONDS = 0.5;
const DROPS = 420;

/** At a place across the wave, from -1 to 1. Its ends are lower and hang back, like a tongue. */
const endOf = (side: number) => Math.sqrt(Math.max(0, 1 - Math.abs(side) ** 5));

/** It looks along +x, and z goes from -1 to 1 */
function swell(): BufferGeometry {
  return sheet(80, PROFILE.length * 3 - 3, (u, v) => {
    const side = u * 2 - 1;
    const at = v * (PROFILE.length - 1);
    const from = Math.min(PROFILE.length - 2, Math.floor(at));
    const [back, height] = [0, 1].map((axis) => PROFILE[from][axis] + (PROFILE[from + 1][axis] - PROFILE[from][axis]) * ease(at - from));
    const uneven = 1 + 0.12 * Math.sin(side * 9) + 0.07 * Math.sin(side * 23 + back * 8);
    const end = endOf(side);
    return [-(back + (1 - end) * 0.5) * LENGTH + 0.5 * Math.sin(side * 13), height * HEIGHT * end * uneven, side];
  }, (u, v) => [u * 9, v * 2.5]);
}
/** Drops of foam that spray from its front edge and its crest */
function foam(halfWidth: number): BufferGeometry {
  const random = createRandom(8);
  return mergeGeometries(Array.from({ length: DROPS }, () => {
    const side = random() * 2 - 1;
    const isLow = random() < 0.65;
    const end = endOf(side);
    const size = 0.06 + random() ** 3 * 0.34;
    return new IcosahedronGeometry(size, 0).translate(-(1 - end) * 0.5 * LENGTH + (isLow ? random() * 1.6 : random() * 1.2 - 0.6), isLow ? random() * 0.9 : HEIGHT * end * (0.85 + random() * 0.35), side * halfWidth);
  }));
}
/** Light lines on the water that cross each other like those at the ground of a pool, and get denser to the front */
const LINES = /* glsl */ `
  vec2 flow = vEmissiveMapUv;
  float net = exp(-abs(texture2D(emissiveMap, flow * vec2(0.5, 0.35) + vec2(0.0, flowTime * 0.1)).r - 0.5) * 34.0) + 0.7 * exp(-abs(texture2D(emissiveMap, flow * vec2(0.9, 0.6) - vec2(0.03, flowTime * 0.07)).r - 0.48) * 40.0);
  float crest = smoothstep(0.55, 0.0, abs(flow.y / 2.5 - 0.33) * 3.0);
  totalEmissiveRadiance *= 0.3 + net * 1.5 + crest * 0.35;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.95, 1.0), clamp(net * 0.35 + crest * 0.25, 0.0, 1.0));`;

export const buildWaves: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  const clouds = detail.clone();
  clouds.wrapS = clouds.wrapT = RepeatWrapping;
  const moment = { value: 0 };
  const water = new MeshStandardMaterial({ color: 0x2f8fe0, emissive: 0x2a9cf0, emissiveMap: clouds, emissiveIntensity: 0.9, roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.8, side: DoubleSide });
  water.onBeforeCompile = (shader) => {
    shader.uniforms.flowTime = moment;
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform float flowTime;").replace("#include <emissivemap_fragment>", LINES);
  };
  const white = new MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.85 });
  const shape = swell();
  const sprays = new Map<number, BufferGeometry>();
  const waves = fixtures.map((fixture) => {
    const halfWidth = (fixture.radius ?? 1000) * METERS;
    if (!sprays.has(halfWidth)) sprays.set(halfWidth, foam(halfWidth));
    const body = new Mesh(shape, water);
    body.scale.z = halfWidth;
    body.renderOrder = 2;
    const spray = new Mesh(sprays.get(halfWidth), white);
    const group = new Group().add(body, spray);
    object.add(group);
    return { fixture, group, spray };
  });
  return {
    object,
    update: (time) => {
      moment.value = (time / 1000) % 1000;
      for (const { fixture, group, spray } of waves) {
        const { name, since } = stateOf(fixture, time);
        group.visible = name === "on";
        if (!group.visible) continue;
        follow(group, fixture, time);
        const last = fixture.states.times.at(-1)!;
        group.scale.y = Math.max(0.01, ease(since / RISE_SECONDS) * ease((last - time) / 1000 / RISE_SECONDS));
        /* the drops dance */
        spray.scale.y = 1 + 0.18 * Math.sin(time * 0.011);
        spray.position.x = 0.25 * Math.sin(time * 0.007);
      }
    },
  };
};
