/* The rays that Cardinal Adina turns around herself: walls of sand and stone that come out of the ground */
import { Color, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, ShaderMaterial, TetrahedronGeometry, UniformsLib, UniformsUtils, Vector3, type BufferGeometry, type Texture } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import { createRandom } from "../random.ts";
import { ease, follow, instances, type FixtureBuilder } from "./parts.ts";

/** In meters. The height is chosen by eye, as the log has none. */
const HEIGHT = 3.2;
/** Where it starts, so that it does not come through the body of the cardinal */
const INNER = 1.4;
const SINK_MS = 450;
/** The sheets of sand: how far they are from the middle, and how high they are */
const SHEETS = [[-0.36, 0.55], [0, 1], [0.36, 0.62]];
const GRAINS = 90;
const STONES = [0x9a7a58, 0x6f543f, 0xb59569, 0x57463a].map((color) => new Color(color));
const UP = new Vector3(0, 1, 0);

/** A lumpy rock of about the radius 1. Corners at the same place move alike, so that it has no holes. */
function rock(): BufferGeometry {
  const geometry = new IcosahedronGeometry(1, 1);
  const position = geometry.getAttribute("position");
  const corner = new Vector3();
  for (let index = 0; index < position.count; index++) {
    corner.fromBufferAttribute(position, index);
    const lump = 1 + Math.sin(corner.x * 7.3 + corner.y * 3.1) * 0.22 + Math.sin(corner.y * 5.7 - corner.z * 8.9) * 0.2;
    position.setXYZ(index, corner.x * lump, corner.y * lump, corner.z * lump);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Rough stones that stand on each other along x, with rubble at their feet */
function stonesOf(length: number, seed: number): { places: Matrix4[]; colors: Color[] } {
  const random = createRandom(seed);
  const between = (low: number, high: number) => low + random() * (high - low);
  const places: Matrix4[] = [];
  const colors: Color[] = [];
  const add = (x: number, y: number, z: number, size: Vector3, lean: number) => {
    const turn = new Quaternion().setFromAxisAngle(UP, between(-0.5, 0.5)).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), between(-lean, lean)));
    places.push(new Matrix4().compose(new Vector3(x, y, z), turn, size));
    colors.push(STONES[Math.floor(random() * STONES.length)].clone().multiplyScalar(between(0.8, 1.15)));
  };
  /* slabs that stand, and some of them carry another one */
  for (let x = INNER; x < length; x += between(0.6, 0.95)) {
    const half = between(0.75, 1.35);
    add(x, half * 0.75, between(-0.18, 0.18), new Vector3(between(0.45, 0.72), half, between(0.38, 0.55)), 0.16);
    if (random() < 0.7) add(x + between(-0.3, 0.3), half * 1.6 + between(0, 0.3), between(-0.2, 0.2), new Vector3(between(0.3, 0.55), between(0.3, 0.75), between(0.28, 0.45)), 0.45);
  }
  for (let x = INNER; x < length; x += between(0.3, 0.6)) {
    const size = between(0.1, 0.32);
    add(x, size * 0.5, between(-0.75, 0.75), new Vector3(size, size * between(0.6, 1), size), 1.2);
  }
  return { places, colors };
}

const VERTEX = /* glsl */ `
  varying vec2 vPlace;
  #include <fog_pars_vertex>
  void main() {
    vPlace = position.xy;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

/** Sand that streams up and along, thick at its foot and ragged at its top. The place is in meters along the wall and above the ground. */
const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform float time;
  uniform float strength;
  uniform float offset;
  uniform vec2 size;      /* length and height */
  varying vec2 vPlace;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    vec2 place = vec2(vPlace.x + offset * 7.0, vPlace.y);
    float broad = texture2D(noise, place * vec2(0.075, 0.17) + vec2(-time * 0.16, -time * 0.24)).r;
    float fine = texture2D(noise, place * vec2(0.23, 0.42) + vec2(time * 0.31, -time * 0.66)).r;
    float body = broad * 0.62 + fine * 0.38;
    float top = size.y * (0.45 + 1.1 * texture2D(noise, vec2(place.x * 0.11 - time * 0.21, offset)).r);
    float up = vPlace.y / max(0.1, top);
    float ends = smoothstep(${INNER.toFixed(2)} - 0.6, ${INNER.toFixed(2)} + 0.6, vPlace.x) * smoothstep(size.x, size.x - 1.4 - fine * 1.6, vPlace.x);
    float alpha = smoothstep(1.05, 0.3, up + (0.5 - body) * 1.5) * (0.28 + 0.72 * smoothstep(0.34, 0.68, body)) * ends * strength;
    if (alpha < 0.02) discard;
    vec3 color = mix(vec3(0.16, 0.078, 0.027), vec3(0.5, 0.32, 0.135), smoothstep(0.35, 0.68, fine + up * 0.14));
    gl_FragColor = vec4(color, min(0.82, alpha));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

function sheet(length: number, offset: number, height: number, noise: Texture, time: { value: number }, strength: { value: number }): Mesh {
  const material = new ShaderMaterial({
    uniforms: { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: noise }, time, strength, offset: { value: offset }, size: { value: [length, HEIGHT * height] } },
    vertexShader: VERTEX, fragmentShader: FRAGMENT, fog: true, transparent: true, depthWrite: false, side: DoubleSide,
  });
  const top = HEIGHT * height * 1.6;
  const mesh = new Mesh(new PlaneGeometry(length, top).translate(length / 2, top / 2, 0), material);
  mesh.position.z = offset;
  mesh.renderOrder = 2;
  return mesh;
}

/** Stones that fly up from the wall and fall again. The same time always gives the same picture. */
function fly(grains: InstancedMesh, length: number, time: number): void {
  const [matrix, place, turn, scale] = [new Matrix4(), new Vector3(), new Quaternion(), new Vector3()];
  const axis = new Vector3(0.6, 0.64, 0.48);
  for (let index = 0; index < grains.count; index++) {
    /* three numbers from 0 to 1 that belong to this grain */
    const [a, b, c] = [(index * 0.618034) % 1, (index * 0.754878) % 1, (index * 0.569841) % 1];
    const phase = (time * (0.55 + b * 0.6) + c) % 1;
    const arc = Math.sin(phase * Math.PI);
    place.set(INNER + a * (length - INNER) + (phase - 0.5) * (c - 0.5) * 2, arc * HEIGHT * (0.5 + c * 0.9), (b - 0.5) * (0.6 + phase * 2));
    grains.setMatrixAt(index, matrix.compose(place, turn.setFromAxisAngle(axis, time * 6 + index), scale.setScalar((0.05 + c * c * 0.13) * Math.min(1, arc * 2.5))));
  }
  grains.instanceMatrix.needsUpdate = true;
}

/** Their x axis goes along the ray, and the radius is its length. The times of their states are when it rises, starts to turn and ends. */
export const buildSandWalls: FixtureBuilder = (fixtures: Fixture[], { detail }) => {
  const object = new Group();
  const [boulder, grain] = [rock(), new TetrahedronGeometry(1)];
  const stone = addRelief(new MeshStandardMaterial({ roughness: 0.96, flatShading: true }), { contrast: 0.7 });
  const walls = fixtures.map((fixture, index) => {
    const length = (fixture.radius ?? 0) * METERS;
    const [time, strength] = [{ value: 0 }, { value: 1 }];
    const { places, colors } = stonesOf(length, 31 + (index % 3));
    const stones = instances(boulder, stone, places);
    colors.forEach((color, at) => stones.setColorAt(at, color));
    const grains = instances(grain, stone, Array.from({ length: GRAINS }, () => new Matrix4()));
    for (let at = 0; at < GRAINS; at++) grains.setColorAt(at, STONES[at % STONES.length]);
    const standing = new Group().add(stones, ...SHEETS.map(([offset, height]) => sheet(length, offset, height, detail, time, strength)));
    const group = new Group().add(standing, grains);
    follow(group, fixture, 0);
    object.add(group);
    return { fixture, group, standing, grains, length, time, strength, turn: group.rotation.y };
  });
  return {
    object,
    update: (now) => {
      for (const { fixture, group, standing, grains, length, time, strength, turn } of walls) {
        const [rise, start, end] = fixture.states.times;
        group.visible = now >= rise && now < end + SINK_MS;
        if (!group.visible) continue;
        const height = ease((now - rise) / (start - rise)) * (1 - ease((now - end) / SINK_MS));
        group.rotation.y = turn + ((fixture.spin ?? 0) * Math.max(0, Math.min(now, end) - start)) / 1000;
        standing.scale.y = Math.max(0.01, height);
        time.value = now / 1000;
        strength.value = Math.min(1, height * 1.5);
        grains.scale.y = Math.max(0.01, height);
        fly(grains, length, now / 1000);
      }
    },
  };
};
