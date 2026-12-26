/* The lines in the floor of the Vale Guardian that shine while a third of it is dangerous */
import { AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, ShaderMaterial } from "three";
import { METERS } from "../../space.ts";
import type { Point } from "../floors/carver.ts";
import { labyrinth, SECTOR, SOUTH } from "../floors/labyrinth.ts";
import { follow, stateOf, type FixtureBuilder } from "./parts.ts";

/** In meters. The light is strong in the middle and gets weak at both sides. */
const WIDTH = 1.5;
const LIFT = 0.07;
const FADE_SECONDS = 0.4;

/** Flat bands along some lines. The first number of the uv goes from one side to the other. */
function bands(walls: Point[][]): BufferGeometry {
  const [positions, uvs]: [number[], number[]] = [[], []];
  for (const wall of walls) {
    for (let index = 0; index < wall.length - 1; index++) {
      const [[x, z], [endX, endZ]] = [wall[index], wall[index + 1]];
      const length = Math.hypot(endX - x, endZ - z) || 1;
      const [sideX, sideZ] = [(-(endZ - z) / length) * (WIDTH / 2), ((endX - x) / length) * (WIDTH / 2)];
      const corners = [[x + sideX, z + sideZ, 0], [endX + sideX, endZ + sideZ, 0], [endX - sideX, endZ - sideZ, 1], [x - sideX, z - sideZ, 1]];
      for (const corner of [0, 1, 2, 0, 2, 3]) {
        const [cornerX, cornerZ, side] = corners[corner];
        positions.push(cornerX, 0, cornerZ);
        uvs.push(side, 0);
      }
    }
  }
  return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(positions, 3)).setAttribute("uv", new Float32BufferAttribute(uvs, 2));
}

const VERTEX = /* glsl */ `
  varying float vSide;
  varying vec2 vPlace;
  void main() {
    vSide = uv.x * 2.0 - 1.0;
    vPlace = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform vec3 color;
  uniform float time;
  uniform float strength;
  varying float vSide;
  varying vec2 vPlace;
  void main() {
    float flow = texture2D(noise, vPlace * 0.05 + time * vec2(0.02, 0.03)).r * 0.6 + texture2D(noise, vPlace * 0.17 - time * 0.04).r * 0.4;
    float line = exp(-vSide * vSide * 60.0);
    float glow = exp(-vSide * vSide * 5.0) * (1.0 - vSide * vSide);
    gl_FragColor = vec4(color * (line * 0.95 + glow * 0.3) * (0.3 + flow * 1.1), strength);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export const buildMazes: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  const time = { value: 0 };
  const mazes = fixtures.map((fixture) => {
    /* the third that is the nearest to its direction, counted from the south */
    const direction = -(fixture.facing.values[0] ?? 0);
    const sector = Math.round((direction - SOUTH) / SECTOR);
    const uniforms = { noise: { value: detail }, color: { value: new Color(fixture.color) }, time, strength: { value: 0 } };
    const material = new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending });
    const mesh = new Mesh(bands(labyrinth((fixture.radius ?? 1600) * METERS, ((sector % 3) + 3) % 3)), material);
    follow(mesh, fixture, 0);
    mesh.position.y += LIFT;
    mesh.rotation.y = -(SOUTH + sector * SECTOR);
    mesh.renderOrder = 1;
    object.add(mesh);
    return { fixture, mesh, uniforms };
  });
  return {
    object,
    update: (now) => {
      time.value = now / 1000;
      for (const { fixture, mesh, uniforms } of mazes) {
        const { name, since } = stateOf(fixture, now);
        uniforms.strength.value = name === "on" ? Math.min(1, since / FADE_SECONDS) : name === "off" ? Math.max(0, 1 - since / FADE_SECONDS) : 0;
        mesh.visible = uniforms.strength.value > 0;
      }
    },
  };
};
