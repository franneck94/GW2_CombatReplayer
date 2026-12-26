/* The walls of fire between the rooms in Qadim's lamp */
import { AdditiveBlending, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, UniformsLib, UniformsUtils } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { METERS } from "../../space.ts";
import { LAMP_HEIGHT } from "../lamp.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

const OPEN_SECONDS = 0.8;
/** So long the game warns that a wall is about to burn again. Until then its flames are low. */
const KINDLE_SECONDS = 5;

const VERTEX = /* glsl */ `
  varying vec2 vPlace;
  #include <fog_pars_vertex>
  void main() {
    /* the wall goes along z */
    vPlace = position.zy;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

/** Low flames along the whole wall, high ones at the pillars, and a red glow above them. The place is in meters from the middle of its foot. */
const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform float time;
  uniform float strength;
  uniform vec2 size;
  varying vec2 vPlace;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    float toPillar = size.x - abs(vPlace.x);
    float bend = texture2D(noise, vPlace * 0.05 + vec2(0.0, -time * 0.12)).r - 0.5;
    vec2 place = vec2(vPlace.x + bend * 1.6, vPlace.y);
    float tongues = texture2D(noise, place * vec2(0.13, 0.035) + vec2(0.0, -time * 0.22)).r * 0.6 + texture2D(noise, place * vec2(0.31, 0.08) + vec2(0.4, -time * 0.47)).r * 0.4;
    float reach = (3.2 + 10.0 * exp(-max(0.0, toPillar - 1.4) * 0.8)) * strength;
    float up = vPlace.y / max(0.1, reach);
    float heat = smoothstep(0.1, 0.6, tongues * 1.35 - up * 0.62) * smoothstep(1.7, 0.6, up);
    float veil = (0.05 + 0.13 * smoothstep(0.35, 0.75, tongues)) * strength * (1.0 - 0.65 * vPlace.y / size.y);
    vec3 flame = mix(vec3(0.85, 0.1, 0.01), vec3(1.0, 0.62, 0.16), smoothstep(0.3, 0.95, heat));
    gl_FragColor = vec4(flame * heat * 0.8 + vec3(0.9, 0.16, 0.04) * veil, 1.0);
    #ifdef USE_FOG
      gl_FragColor.rgb *= 1.0 - 0.7 * smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** How high it burns, from 0 to 1 */
function strengthOf(fixture: Fixture, time: number): number {
  const { name, since } = stateOf(fixture, time);
  if (name === "open") return 1 - ease(since / OPEN_SECONDS);
  if (name === "kindle") return 0.08 + 0.3 * ease(since / KINDLE_SECONDS);
  return 1;
}

/** Their x axis goes through the wall, and the radius is half of its length. */
export const buildFireWalls: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  const walls = fixtures.map((fixture) => {
    const half = (fixture.radius ?? 0) * METERS;
    const material = new ShaderMaterial({
      uniforms: { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: detail }, time: { value: 0 }, strength: { value: 1 }, size: { value: [half, LAMP_HEIGHT] } },
      vertexShader: VERTEX, fragmentShader: FRAGMENT, fog: true, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    });
    const mesh = new Mesh(new PlaneGeometry(half * 2, LAMP_HEIGHT).translate(0, LAMP_HEIGHT / 2, 0).rotateY(Math.PI / 2), material);
    const group = new Group().add(mesh);
    mesh.renderOrder = 1;
    follow(group, fixture, 0);
    object.add(group);
    return { fixture, group, uniforms: material.uniforms };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, group, uniforms } of walls) {
        const strength = strengthOf(fixture, time);
        group.visible = strength > 0.01;
        uniforms.strength.value = strength;
        uniforms.time.value = time / 1000 + group.position.x;
      }
    },
  };
};
