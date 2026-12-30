/* Souls that flow like water: rivers and thin ribbons in the air, and sheets of light that fall over a cliff */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Mesh, ShaderMaterial, UniformsLib, UniformsUtils, Vector3, type Texture } from "three";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";
import { clearView } from "./tools.ts";

export interface SoulStreams {
  kind: "soul-streams";
  color: number;
  /** They do not cross the view of the arena. */
  isClear?: boolean;
  /** In inches of the game, with the height above the floor. They flow from the first place to the last one, and those with a height fall down from their line. */
  streams: { line: [x: number, y: number, up: number][]; width?: number; fall?: number }[];
}

/** In meters, along a stream */
const STEP = 3;
const ACROSS = 6;

const VERTEX = /* glsl */ `
  attribute vec4 place;     /* meters along the flow and across it, both from 0 to 1 as well */
  attribute vec2 kind;      /* a number of its own, and whether it falls */
  varying vec4 vPlace;
  varying vec2 vKind;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vPlace = place;
    vKind = kind;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform vec3 color;
  uniform float time;
  varying vec4 vPlace;
  varying vec2 vKind;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    #include <clipping_planes_fragment>
    float speed = mix(3.2, 7.0, vKind.y);
    vec2 flow = vec2((vPlace.x - time * speed) * 0.011, vPlace.y * mix(0.085, 0.03, vKind.y) + vKind.x);
    float bend = texture2D(noise, flow * vec2(0.6, 0.4)).r;
    float broad = texture2D(noise, flow + vec2(0.0, bend * 0.2)).r;
    float fine = texture2D(noise, flow * vec2(2.1, 3.4) + bend * 0.5).r;
    float streaks = smoothstep(0.5, 0.74, broad * 0.45 + fine * 0.55);
    float glints = smoothstep(0.58, 0.76, fine) * smoothstep(0.5, 0.7, broad);
    float side = smoothstep(0.0, 0.16, vPlace.w + (fine - 0.5) * 0.12) * smoothstep(1.0, 0.84, vPlace.w + (fine - 0.5) * 0.12);
    float ends = smoothstep(0.0, 0.05, vPlace.z) * smoothstep(1.0, mix(0.97, 0.45, vKind.y), vPlace.z);
    vec3 water = color * (0.14 + broad * 0.2 + streaks * 0.55) + vec3(0.62, 0.78, 0.82) * glints * 0.5;
    gl_FragColor = vec4(water, side * ends * mix(0.88, 0.28 + streaks * 0.5, vKind.y));
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function buildSoulStreams({ color, isClear, streams }: SoulStreams, site: Site, noise: Texture): Parts {
  const [positions, places, kinds, indices]: number[][] = [[], [], [], []];
  streams.forEach(({ line, width = 0, fall = 0 }, stream) => {
    const curve = new CatmullRomCurve3(line.map(([x, y, up]) => new Vector3(x * METERS, site.floor + up * METERS, -y * METERS)));
    const long = curve.getLength();
    const steps = Math.max(8, Math.round(long / STEP));
    const first = positions.length / 3;
    const [wide, deep] = [width * METERS, fall * METERS];
    for (let step = 0; step <= steps; step++) {
      const [point, tangent] = [curve.getPointAt(step / steps), curve.getTangentAt(step / steps)];
      const aside = new Vector3(-tangent.z, 0, tangent.x).normalize();
      for (let column = 0; column <= ACROSS; column++) {
        const part = column / ACROSS;
        /* a river hangs down at both sides, and a fall comes forward a bit */
        const own = point.clone();
        if (fall > 0) own.addScaledVector(aside, part ** 2 * deep * 0.08).setY(point.y - part * deep);
        else own.addScaledVector(aside, (part - 0.5) * wide).setY(point.y - (part * 2 - 1) ** 4 * wide * 0.1);
        positions.push(...own.toArray());
        places.push(...(fall > 0 ? [part * deep, (step / steps) * long, part, step / steps] : [(step / steps) * long, part * wide, step / steps, part]));
        kinds.push(stream * 0.37, fall > 0 ? 1 : 0);
        if (step === steps || column === ACROSS) continue;
        const corner = first + step * (ACROSS + 1) + column;
        indices.push(corner, corner + 1, corner + ACROSS + 1, corner + 1, corner + ACROSS + 2, corner + ACROSS + 1);
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("place", new BufferAttribute(new Float32Array(places), 4));
  geometry.setAttribute("kind", new BufferAttribute(new Float32Array(kinds), 2));
  geometry.setIndex(indices);
  const material = new ShaderMaterial({
    uniforms: { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: noise }, color: { value: new Color(color) }, time: { value: 0 } },
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: DoubleSide, fog: true,
  });
  if (isClear) clearView(material, site.view);
  return { object: new Mesh(geometry, material), update: (time) => void (material.uniforms.time.value = time / 1000) };
}
