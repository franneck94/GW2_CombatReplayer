/* Rivers of souls that flow through the air around the platform, as long curved sheets with bright threads in them */
import { AdditiveBlending, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Mesh, ShaderMaterial, UniformsLib, UniformsUtils, Vector3, type Texture } from "three";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";

export interface Torrents {
  kind: "torrents";
  color: number;
  count: number;
  /** How near they come to the platform */
  gap: [from: number, to: number];
  /** Above the floor, where they are the nearest */
  height: [from: number, to: number];
  width: number;
}

const STEPS = 48;
/** So that they are not flat */
const SHEETS = [0, 0.9, 1.9];

const VERTEX = /* glsl */ `
  attribute vec3 place;
  varying vec3 vPlace;
  #include <fog_pars_vertex>
  void main() {
    vPlace = place;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform vec3 color;
  uniform float time;
  varying vec3 vPlace;
  #include <fog_pars_fragment>
  void main() {
    vec2 flow = vec2(vPlace.x * 0.011 - time * 0.055, vPlace.y * 1.5 + vPlace.z);
    float bend = texture2D(noise, flow * vec2(0.8, 0.3)).r;
    float thread = smoothstep(0.52, 0.86, texture2D(noise, flow + vec2(0.0, bend * 0.25)).r);
    float cloud = smoothstep(0.3, 0.8, texture2D(noise, flow * vec2(1.6, 0.5) + 0.37).r);
    float sides = smoothstep(0.0, 0.35, vPlace.y) * smoothstep(1.0, 0.65, vPlace.y);
    /* they come out of the fog and disappear in it */
    #ifdef USE_FOG
      sides *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    gl_FragColor = vec4(color * (0.16 + thread * 0.42), (thread * 0.6 + cloud * 0.3) * sides);
  }`;

export function buildTorrents({ color, count, gap, height, width }: Torrents, site: Site, noise: Texture): Parts {
  const random = createRandom(count * 19 + 3);
  const [positions, places, indices]: number[][] = [[], [], []];
  for (let torrent = 0; torrent < count; torrent++) {
    const angle = ((torrent + random() * 0.6) / count) * Math.PI * 2;
    const near = site.at(angle, gap[0] + random() * (gap[1] - gap[0]), site.floor + height[0] + random() * (height[1] - height[0]));
    const along = new Vector3(-Math.sin(angle), 0, Math.cos(angle)).multiplyScalar(random() < 0.5 ? 1 : -1);
    const out = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const at = (forward: number, away: number, up: number) => near.clone().addScaledVector(along, forward).addScaledVector(out, away).setY(near.y + up);
    const curve = new CatmullRomCurve3([at(-150, 70, 34 + random() * 20), at(-70, 16, 10), at(0, 0, 0), at(60, 10, -7), at(150, 60, -26)]);
    const length = curve.getLength();
    for (const turn of SHEETS) {
      const first = positions.length / 3;
      const seed = random() * 7;
      for (let step = 0; step <= STEPS; step++) {
        const [point, tangent] = [curve.getPointAt(step / STEPS), curve.getTangentAt(step / STEPS)];
        const side = new Vector3(0, 1, 0).applyAxisAngle(tangent, turn + step * 0.05).cross(tangent).normalize().multiplyScalar(width * (0.4 + 0.25 * Math.sin(step * 0.3 + seed)));
        for (const edge of [-1, 1]) {
          positions.push(...point.clone().addScaledVector(side, edge).toArray());
          places.push((step / STEPS) * length, (edge + 1) / 2, seed);
        }
        const start = first + step * 2;
        if (step < STEPS) indices.push(start, start + 2, start + 1, start + 1, start + 2, start + 3);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("place", new BufferAttribute(new Float32Array(places), 3));
  geometry.setIndex(indices);
  const material = new ShaderMaterial({
    uniforms: { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: noise }, color: { value: new Color(color) }, time: { value: 0 } },
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: DoubleSide, fog: true, blending: AdditiveBlending,
  });
  return { object: new Mesh(geometry, material), update: (time) => void (material.uniforms.time.value = time / 1000) };
}
