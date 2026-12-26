/* Balls of energy that hang in the air, like the one that Decima charges above itself */
import { AdditiveBlending, BackSide, Color, Group, Mesh, ShaderMaterial, SphereGeometry } from "three";
import { METERS } from "../../space.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

const GROW_SECONDS = 1.2;
const CORONA = 1.5;

const VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPlace;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalMatrix * normal;
    vView = -view.xyz;
    vPlace = position;
    gl_Position = projectionMatrix * view;
  }`;

/** Bright veins that slowly flow over a black ball */
const MARBLE = /* glsl */ `
  uniform sampler2D noise;
  uniform vec3 veins;
  uniform vec3 edge;
  uniform float time;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPlace;
  void main() {
    vec2 bend = vec2(texture2D(noise, vPlace.xy * 0.16 + time * 0.021).r, texture2D(noise, vPlace.zy * 0.16 - time * 0.017).r);
    float flow = texture2D(noise, vPlace.xz * 0.12 + bend * 0.7 + vPlace.y * 0.15).r;
    float bright = smoothstep(0.54, 0.68, flow) + 0.8 * (1.0 - smoothstep(0.0, 0.025, abs(flow - 0.42)));
    float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 3.0);
    gl_FragColor = vec4(mix(vec3(0.012), veins * 1.25, bright) + edge * rim * 1.8, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Light around the ball that gets weaker to the outside */
const HALO = /* glsl */ `
  uniform vec3 edge;
  uniform float time;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float depth = abs(dot(normalize(vNormal), normalize(vView)));
    gl_FragColor = vec4(edge * pow(depth, 2.2) * (1.5 + 0.25 * sin(time * 7.0)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** The color is that of the light around it, and the second one that of the veins. */
export const buildOrbs: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  const [ball, time] = [new SphereGeometry(1, 48, 32), { value: 0 }];
  const orbs = fixtures.map((fixture) => {
    const uniforms = { noise: { value: detail }, veins: { value: new Color(fixture.secondColor ?? "#ffffff") }, edge: { value: new Color(fixture.color) }, time };
    const core = new Mesh(ball, new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: MARBLE }));
    const halo = new Mesh(ball, new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: HALO, side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    halo.scale.setScalar(CORONA);
    const group = new Group().add(core, halo);
    follow(group, fixture, 0);
    object.add(group);
    return { fixture, group };
  });
  return {
    object,
    update: (now) => {
      time.value = now / 1000;
      for (const { fixture, group } of orbs) {
        const { name, since } = stateOf(fixture, now);
        group.visible = name === "on";
        group.scale.setScalar((fixture.radius ?? 100) * METERS * (0.15 + 0.85 * ease(since / GROW_SECONDS)));
      }
    },
  };
};
