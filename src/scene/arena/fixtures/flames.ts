/* The wall of flames that Sabetha turns once around herself: a jet that is low at her weapon and high at its end */
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, PointLight, ShaderMaterial } from "three";
import { METERS } from "../../space.ts";
import { follow, stateOf, type FixtureBuilder } from "./parts.ts";

/** In meters. The height is that of the middle of the jet. */
const [THIN, THICK] = [0.35, 1.5];
const [LOW, HIGH] = [1.25, 1.5];
/** How many planes go through its middle */
const PLANES = 5;
const GROW_SECONDS = 0.5;
const FADE_SECONDS = 0.3;

/** Planes through a line of the length 1, which get wider to its end. The uv goes along it and from one side to the other. */
function jet(length: number): BufferGeometry {
  const [positions, uvs, turns]: [number[], number[], number[]] = [[], [], []];
  for (let plane = 0; plane < PLANES; plane++) {
    const angle = (plane / PLANES) * Math.PI;
    const corner = (along: number, side: number) => {
      const reach = (THIN + (THICK - THIN) * along) * side;
      positions.push(along * length, LOW + (HIGH - LOW) * along + Math.sin(angle) * reach, Math.cos(angle) * reach);
      uvs.push(along, side);
      turns.push(plane * 0.37);
    };
    const steps = 6;
    for (let step = 0; step < steps; step++) {
      const [from, to] = [step / steps, (step + 1) / steps];
      for (const [along, side] of [[from, -1], [to, -1], [to, 1], [from, -1], [to, 1], [from, 1]]) corner(along, side);
    }
  }
  return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(positions, 3)).setAttribute("uv", new Float32BufferAttribute(uvs, 2)).setAttribute("turn", new Float32BufferAttribute(turns, 1));
}

const VERTEX = /* glsl */ `
  attribute float turn;
  varying vec2 vUv;
  varying float vTurn;
  void main() {
    vUv = uv;
    vTurn = turn;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform float time;
  uniform float reach;
  uniform float strength;
  varying vec2 vUv;
  varying float vTurn;
  void main() {
    float side = vUv.y * (0.35 + vUv.x * 0.65);
    float broad = texture2D(noise, vec2(vUv.x * 2.2 - time * 1.1, side * 0.35 + vTurn)).r;
    float fine = texture2D(noise, vec2(vUv.x * 6.5 - time * 2.3, side * 0.9 + vTurn * 2.0)).r;
    float body = 1.0 - abs(vUv.y);
    float heat = body * 1.15 + (broad - 0.5) * 1.3 + (fine - 0.5) * 0.7;
    float end = smoothstep(reach, reach - 0.06 - fine * 0.08, vUv.x);
    float alpha = smoothstep(0.22, 0.62, heat) * smoothstep(0.0, 0.22, body) * end * strength;
    if (alpha < 0.01) discard;
    vec3 color = mix(vec3(0.85, 0.1, 0.01), vec3(1.0, 0.42, 0.04), smoothstep(0.35, 0.75, heat));
    color = mix(color, vec3(1.35, 0.95, 0.35), smoothstep(0.8, 1.25, heat));
    gl_FragColor = vec4(color, alpha * 0.8);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export const buildFlames: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  const time = { value: 0 };
  const walls = fixtures.map((fixture) => {
    const length = (fixture.radius ?? 1300) * METERS;
    const uniforms = { noise: { value: detail }, time, reach: { value: 0 }, strength: { value: 0 } };
    const mesh = new Mesh(jet(length), new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: DoubleSide }));
    mesh.renderOrder = 2;
    mesh.frustumCulled = false;
    const group = new Group();
    group.add(mesh);
    follow(group, fixture, 0);
    object.add(group);
    return { fixture, group, uniforms, length, turn: group.rotation.y };
  });
  /* there is never more than one of them */
  const light = new PointLight(0xff8a2a, 0, 30, 1.6);
  object.add(light);
  return {
    object,
    update: (now) => {
      time.value = now / 1000;
      light.intensity = 0;
      for (const { fixture, group, uniforms, length, turn } of walls) {
        const { name, since } = stateOf(fixture, now);
        group.visible = name === "on" || (name === "off" && since < FADE_SECONDS);
        if (!group.visible) continue;
        const [start, end = start] = fixture.states.times;
        group.rotation.y = turn + ((fixture.spin ?? 0) * (Math.min(now, end) - start)) / 1000;
        uniforms.reach.value = name === "on" ? Math.min(1.1, (since / GROW_SECONDS) * 1.1) : 1.1;
        uniforms.strength.value = name === "on" ? 1 : 1 - since / FADE_SECONDS;
        light.position.set(length * 0.55, 2.5, 0).applyEuler(group.rotation).add(group.position);
        light.intensity = 260 * uniforms.strength.value;
      }
    },
  };
};
