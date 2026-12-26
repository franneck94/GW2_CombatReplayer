/* Water that is thrown up for a moment, where something heavy lands or a spring breaks open */
import { BufferAttribute, Color, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, ShaderMaterial, UniformsLib, UniformsUtils, Vector3, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { turned } from "../../figure/geometry.ts";
import { METERS, toScene } from "../../space.ts";
import type { FixtureBuilder } from "./parts.ts";

/** There can be this many at the same time. */
const COUNT = 48;

const VERTEX = /* glsl */ `
  attribute float progress;
  attribute vec3 tint;
  attribute float layer;
  varying vec2 vFlow;
  varying float vLayer;
  varying float vProgress;
  varying float vSeed;
  varying vec3 vTint;
  uniform sampler2D noise;
  #include <common>
  #include <fog_pars_vertex>
  void main() {
    vFlow = uv;
    vLayer = layer;
    vProgress = progress;
    vTint = tint;
    vSeed = fract(dot(instanceMatrix[3].xz, vec2(0.137, 0.271)));
    float spread = 1.0 - (1.0 - progress) * (1.0 - progress);
    float jag = texture2D(noise, vec2(uv.x * 1.7 + vSeed, 0.3 + layer * 0.2)).r;
    vec3 place = position;
    /* the crown gets wider, and the column in its middle gets higher */
    place.xz *= layer < 0.5 ? 0.35 + 0.65 * spread : 0.6 + 0.4 * spread;
    place.y *= sin(min(1.0, sqrt(progress) * 1.02) * 3.14159) * (0.45 + jag * 1.1);
    vec4 mvPosition = viewMatrix * modelMatrix * instanceMatrix * vec4(place, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  varying vec2 vFlow;
  varying float vLayer;
  varying float vProgress;
  varying float vSeed;
  varying vec3 vTint;
  #include <common>
  #include <fog_pars_fragment>
  void main() {
    float drops = texture2D(noise, vec2(vFlow.x * 5.0 + vSeed, vFlow.y * 0.45 - vProgress * 1.1)).r * 0.6 + texture2D(noise, vec2(vFlow.x * 11.0 - vSeed, vFlow.y * 1.1 - vProgress * 1.9)).r * 0.4;
    float white = smoothstep(0.42, 0.62, drops);
    float alpha = smoothstep(0.24, 0.5, drops - vFlow.y * 0.22 + 0.12) * smoothstep(1.0, 0.65, vFlow.y) * smoothstep(1.0, 0.55, vProgress);
    gl_FragColor = vec4(mix(vTint * 0.75, vec3(0.93, 0.98, 1.0), white * 0.85), alpha * 0.85);
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Each of its points knows whether it belongs to the crown or to the column. */
function layered(geometry: BufferGeometry, layer: number): BufferGeometry {
  return geometry.setAttribute("layer", new BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(layer), 1));
}

/** The radius is that of the area. It starts and ends with its two states. */
export const buildSplashes: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  const crown = turned([[0.62, 0], [0.7, 0.16], [0.82, 0.36], [1, 0.52]], 40);
  const column = turned([[0.26, 0], [0.24, 0.45], [0.3, 0.8], [0.46, 1.05]], 24);
  const geometry = mergeGeometries([layered(crown, 0), layered(column, 1)])!;
  const material = new ShaderMaterial({
    uniforms: { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: detail } },
    vertexShader: VERTEX, fragmentShader: FRAGMENT, fog: true, transparent: true, depthWrite: false, side: DoubleSide,
  });
  const mesh = new InstancedMesh(geometry, material, COUNT);
  const [progress, tint] = [new InstancedBufferAttribute(new Float32Array(COUNT), 1), new InstancedBufferAttribute(new Float32Array(COUNT * 3), 3)];
  geometry.setAttribute("progress", progress);
  geometry.setAttribute("tint", tint);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  object.add(mesh);

  const splashes = fixtures.map(({ path: { points }, states: { times }, radius = 100, color = "#8fe0e0" }) => {
    const place = toScene({ x: points[0], y: points[1], z: points[2] }, new Vector3());
    const size = radius * METERS;
    return { start: times[0], end: times[1], matrix: new Matrix4().makeScale(size, size, size).setPosition(place), color: new Color(color) };
  });
  return {
    object,
    update: (time) => {
      let count = 0;
      for (const { start, end, matrix, color } of splashes) {
        if (time < start || time >= end || count === COUNT) continue;
        mesh.setMatrixAt(count, matrix);
        progress.setX(count, (time - start) / (end - start));
        tint.setXYZ(count, color.r, color.g, color.b);
        count++;
      }
      mesh.count = count;
      mesh.visible = count > 0;
      mesh.instanceMatrix.needsUpdate = progress.needsUpdate = tint.needsUpdate = true;
    },
  };
};
