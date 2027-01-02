/* Wind that is sucked in from all sides, as into Dhuum in his Cataclysmic Cycle, or with "outflow" blown out to them, as from Sabir */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, ShaderMaterial } from "three";
import { createRandom } from "../random.ts";
import { METERS } from "../../space.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

const COLOR = 0xbfffe8;
const STREAKS = 70;
const PIECES = 24;
/** How far each one turns on its way in, in radians */
const TWIST = 2.2;
/** In meters: how high the streaks start and where all of them end, and how wide they are */
const [HIGH, MOUTH, WIDTH] = [5, 4, 0.3];
const APPEAR_SECONDS = 0.8;

/** Curved ribbons from the circle of this radius to the middle. uv.x runs from the outside to the inside. */
function streaks(radius: number): BufferGeometry {
  const random = createRandom(7);
  const positions: number[] = [];
  const uvs: number[] = [];
  const seeds: number[] = [];
  const index: number[] = [];
  for (let streak = 0; streak < STREAKS; streak++) {
    const [start, height, seed, wide] = [random() * Math.PI * 2, 0.3 + random() * HIGH, random(), WIDTH * (0.4 + random())];
    for (let piece = 0; piece <= PIECES; piece++) {
      const part = piece / PIECES;
      const angle = start + TWIST * part * part;
      const away = radius * (1 - part) + 1;
      const y = height + (MOUTH - height) * part ** 3;
      for (const side of [-1, 1]) {
        positions.push(Math.cos(angle) * away, y + (side * wide * (1 - part * 0.6)) / 2, Math.sin(angle) * away);
        uvs.push(part, side);
        seeds.push(seed);
      }
      const at = (streak * (PIECES + 1) + piece) * 2;
      if (piece < PIECES) index.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
    }
  }
  const geometry = new BufferGeometry().setIndex(index);
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setAttribute("seed", new BufferAttribute(new Float32Array(seeds), 1));
  return geometry;
}

const VERTEX = /* glsl */ `
  attribute float seed;
  varying vec3 vPlace;
  void main() {
    vPlace = vec3(uv, seed);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  uniform vec3 color;
  uniform float time;
  uniform float strength;
  uniform float outwards;
  varying vec3 vPlace;
  void main() {
    /* a gust with a long tail that runs inwards */
    float way = mix(vPlace.x, 1.0 - vPlace.x, outwards);
    float along = fract(way * 1.6 - time * (0.7 + vPlace.z * 0.5) + vPlace.z * 7.0);
    float gust = smoothstep(0.35, 0.95, along) * smoothstep(1.0, 0.95, along);
    float alpha = gust * (1.0 - abs(vPlace.y)) * smoothstep(0.0, 0.2, vPlace.x) * smoothstep(1.0, 0.85, vPlace.x);
    gl_FragColor = vec4(color, alpha * strength);
    #include <colorspace_fragment>
  }`;

export const buildInflows: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const winds = fixtures.map((fixture) => {
    const material = new ShaderMaterial({ uniforms: { color: { value: new Color(COLOR) }, time: { value: 0 }, strength: { value: 0 }, outwards: { value: fixture.kind === "outflow" ? 1 : 0 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending });
    const mesh = new Mesh(streaks((fixture.radius ?? 1000) * METERS), material);
    mesh.frustumCulled = false;
    follow(mesh, fixture, 0);
    object.add(mesh);
    return { fixture, mesh, material };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, mesh, material } of winds) {
        const { name, since } = stateOf(fixture, time);
        const strength = name === "on" ? ease(since / APPEAR_SECONDS) : name === "off" ? 1 - ease(since / APPEAR_SECONDS) : 0;
        mesh.visible = strength > 0;
        material.uniforms.time.value = time / 1000;
        material.uniforms.strength.value = strength * 0.4;
      }
    },
  };
};
