/* Mist that pours from a throne over the steps of its dais, and fades away on the floor */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial, UniformsLib, UniformsUtils, type Texture } from "three";
import type { Parts } from "../fixtures/parts.ts";

/** Above the steps, and a second time higher up, so that it looks thick. In meters */
const LAYERS = [0.35, 1.5];
const [AROUND, OUT] = [40, 36];

const VERTEX = /* glsl */ `
  attribute vec3 flow;      /* meters from the throne, then how far to the side and to the end, from 0 to 1 */
  varying vec3 vFlow;
  #include <fog_pars_vertex>
  void main() {
    vFlow = flow;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform vec3 color;
  uniform float time;
  varying vec3 vFlow;
  #include <fog_pars_fragment>
  void main() {
    vec2 place = vec2(vFlow.y * 0.75, vFlow.x * 0.012 - time * 0.016);
    float bend = texture2D(noise, place * 0.7 + time * 0.004).r;
    float broad = texture2D(noise, place + vec2(bend * 0.16, 0.0)).r;
    float fine = texture2D(noise, place * vec2(4.6, 2.1) + bend * 0.3).r;
    float thick = smoothstep(0.44, 0.7, broad * 0.5 + fine * 0.5);
    float side = smoothstep(0.0, 0.2, vFlow.y + (broad - 0.5) * 0.2) * smoothstep(1.0, 0.8, vFlow.y - (broad - 0.5) * 0.2);
    float ends = smoothstep(0.0, 0.12, vFlow.z) * smoothstep(1.0, 0.45, vFlow.z + (broad - 0.5) * 0.5);
    gl_FragColor = vec4(color * (0.45 + thick * 0.75), side * ends * (0.05 + thick * 0.34));
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Around the place of the geometry, to its front, which is +z. The ground below it is given as distance and height, in meters. */
export function buildSpill(color: number, [from, to]: [number, number], spread: number, narrow: number, heightAt: (distance: number) => number, noise: Texture): Parts {
  const [positions, flows, indices]: number[][] = [[], [], []];
  for (const above of LAYERS) {
    const first = positions.length / 3;
    for (let row = 0; row <= OUT; row++) {
      const distance = from + ((to - from) * row) / OUT;
      for (let column = 0; column <= AROUND; column++) {
        const angle = (column / AROUND - 0.5) * spread;
        positions.push(Math.sin(angle) * distance * narrow, heightAt(distance) + above, Math.cos(angle) * distance);
        flows.push(distance + above * 9, column / AROUND, row / OUT);
        if (row === OUT || column === AROUND) continue;
        const corner = first + row * (AROUND + 1) + column;
        indices.push(corner, corner + AROUND + 1, corner + 1, corner + 1, corner + AROUND + 1, corner + AROUND + 2);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("flow", new BufferAttribute(new Float32Array(flows), 3));
  geometry.setIndex(indices);
  const material = new ShaderMaterial({
    uniforms: { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: noise }, color: { value: new Color(color) }, time: { value: 0 } },
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: DoubleSide, fog: true,
  });
  return { object: new Mesh(geometry, material), update: (time) => void (material.uniforms.time.value = time / 1000) };
}
