/* What is around the island of Gorseval: a ring of pale light with a way through it in the west, and the old gate where that way starts */
import { DoubleSide, Group, Mesh, MeshStandardMaterial, RingGeometry, ShaderMaterial, UniformsLib, UniformsUtils, Vector3, type BufferGeometry, type Texture } from "three";
import { box, boulder, join, ring, rod } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import type { Parts } from "./fixtures/parts.ts";
import { createRandom } from "./random.ts";
import { clearView } from "./scenery/tools.ts";

/** In meters */
const WIDTH = 10;
const WAY = 6.5;
const GATE = { distance: 24, width: 17, height: 24, opening: 4.2 };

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

/** Bright mist that slowly flows around the island, thinner at its edges */
const FRAGMENT = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform sampler2D noise;
  uniform float time;
  uniform vec2 reach;
  varying vec2 vPlace;
  void main() {
    float radius = length(vPlace);
    float angle = atan(vPlace.y, vPlace.x);
    vec2 flow = vec2(angle * 3.0 / PI, radius * 0.045);
    float broad = texture2D(noise, flow + vec2(time * 0.006, 0.0)).r;
    float fine = texture2D(noise, vPlace * 0.09 + vec2(time * 0.012, -time * 0.01) + broad * 0.3).r;
    float light = smoothstep(0.05, 0.95, broad * 0.6 + fine * 0.4);
    float edges = smoothstep(reach.x - 0.6, reach.x + 0.8, radius) * smoothstep(reach.y, reach.y - 2.5, radius);
    /* the way is in the west */
    float way = smoothstep(${(WAY / 2 - 0.8).toFixed(2)}, ${(WAY / 2 + 0.8).toFixed(2)}, vPlace.x < 0.0 ? abs(vPlace.y + (broad - 0.5) * 3.0) : 99.0);
    gl_FragColor = vec4(mix(vec3(0.16, 0.22, 0.42), vec3(0.4, 0.5, 0.78), light), (0.55 + light * 0.4) * edges * way);
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Looking to +x, with its foot at the height 0 */
function gate(): [stone: BufferGeometry, iron: BufferGeometry] {
  const random = createRandom(9);
  const { width, height, opening } = GATE;
  const stones: BufferGeometry[] = [];
  const middle = opening + 1;
  for (let y = 0, row = 0; y < height; row++) {
    const size = 1 + random() * 0.35;
    for (let z = -width / 2 - (row % 2) * 0.9; z < width / 2; ) {
      const length = 1.5 + random() * 1.3;
      const center = z + length / 2;
      const isOpen = Math.hypot(center, Math.max(0, y + size / 2 - middle)) < opening + 0.35;
      /* the top is broken */
      if (!isOpen && y < height - 5 + random() * 6) stones.push(box(2.6 + random() * 0.35, size - 0.06, length - 0.06).translate(0, y + size / 2, center));
      z += length;
    }
    y += size;
  }
  const arch = Array.from({ length: 15 }, (_, index) => {
    const angle = (index / 14) * Math.PI;
    return box(3.3, 1.05, 0.92).rotateX(-angle).translate(0.1, middle + Math.sin(angle) * (opening + 0.3), Math.cos(angle) * (opening + 0.3));
  });
  const posts = [-1, 1].flatMap((side) => [0, 1, 2, 3].map((row) => box(3.3, 1.3, 1.1).translate(0.1, row * 1.32 + 0.6, side * (opening + 0.35))));
  const bars = [-3, -2, -1, 0, 1, 2, 3].map((index) => rod(0.09, 0.09, middle + Math.sqrt(opening ** 2 - index ** 2 * 1.1), 6).translate(0.4, (middle + Math.sqrt(opening ** 2 - index ** 2 * 1.1)) / 2, index * 1.15));
  return [join(...stones, ...arch, ...posts, box(0.6, height * 0.5, opening * 2).translate(-1.4, height * 0.25, 0)), join(...bars, ...[1.4, 3.2, 5].map((y) => box(0.12, 0.16, opening * 1.95).translate(0.42, y, 0)), ring(1.5, 0.1).rotateY(Math.PI / 2).translate(0.45, middle, 0))];
}

/** The center is on the ground around the island, which is higher by the depth. */
export function buildMoat(ground: Vector3, radius: number, depth: number, noise: Texture): Parts {
  const center = ground.clone().setY(ground.y + depth);
  const object = new Group();
  const reach = [radius - 0.5, radius + WIDTH];
  const uniforms = { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: noise }, time: { value: 0 }, reach: { value: reach } };
  const light = new Mesh(new RingGeometry(reach[0], reach[1], 96, 4).rotateX(-Math.PI / 2), new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, fog: true, transparent: true, depthWrite: false, side: DoubleSide }));
  light.position.copy(center);
  light.position.y -= 0.55;

  const random = createRandom(31);
  const earth = addRelief(new MeshStandardMaterial({ color: 0x4a3b2c, roughness: 1 }), { contrast: 0.9, cover: { color: 0x4c5a22, amount: 0.6, size: 2 } });
  const way = new Mesh(join(...Array.from({ length: 16 }, (_, index) => boulder(4.2 + random() * 2, 1.5, 4.4 + random() * 2, index + 3, 0.2).translate(-radius + 1 - index * 1.25, -0.78 + random() * 0.12, (random() - 0.5) * 2.6))), earth);
  way.position.copy(center);
  way.receiveShadow = true;

  const [stone, iron] = gate();
  const walls = [
    new Mesh(stone, clearView(addRelief(new MeshStandardMaterial({ color: 0x5f7476, roughness: 0.95 }), { contrast: 1, cover: { color: 0x3c4d26, amount: 0.55 } }), center)),
    new Mesh(iron, clearView(new MeshStandardMaterial({ color: 0x23282a, roughness: 0.6, metalness: 0.5 }), center)),
  ];
  for (const wall of walls) wall.position.set(center.x - radius - GATE.distance, ground.y, center.z);
  object.add(light, way, ...walls);
  return { object, update: (time) => void (uniforms.time.value = time / 1000) };
}
