/* Falling water, rising steam, flames, beams of light and walls of energy: upright planes with a moving noise */
import { AdditiveBlending, Color, DoubleSide, InstancedMesh, NormalBlending, PlaneGeometry, ShaderMaterial, UniformsLib, UniformsUtils, type Matrix4, type Texture } from "three";

/** Light shines down from the top. */
export type StreamKind = "water" | "steam" | "fire" | "light" | "energy";
const SHINING: StreamKind[] = ["fire", "light", "energy"];

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying float vSeed;
  varying float vShare;
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    vSeed = fract(dot(instanceMatrix[3].xz, vec2(0.137, 0.271)));
    mat4 place = modelMatrix * instanceMatrix;
    vec4 mvPosition = viewMatrix * place * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    vShare = 1.0;
    #ifdef ONE_SIDED
      vec2 toCamera = cameraPosition.xz - place[3].xz;
      float front = dot(toCamera, normalize(place[2].xz));
      vShare = smoothstep(0.4, 0.7, front / max(length(toCamera), 0.01)) * smoothstep(12.0, 18.0, front);
    #endif
    #include <fog_vertex>
  }`;

const COMMON = /* glsl */ `
  uniform sampler2D noise;
  uniform vec3 color;
  uniform float time;
  varying vec2 vUv;
  varying float vSeed;
  varying float vShare;
  #include <fog_pars_fragment>
  float flow(vec2 scale, float speed) {
    return texture2D(noise, vUv * scale + vec2(vSeed, time * speed + vSeed * 3.0)).r * 0.6 + texture2D(noise, vUv * scale * vec2(2.3, 1.7) + vec2(-vSeed, time * speed * 1.7)).r * 0.4;
  }
  float sides(float width) {
    return smoothstep(0.5, 0.5 - width, abs(vUv.x - 0.5));
  }
  void finish(vec3 surface, float alpha) {
    gl_FragColor = vec4(surface, alpha * vShare);
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const FRAGMENTS: Record<StreamKind, string> = {
  water: /* glsl */ `
    void main() {
      float strength = smoothstep(0.3, 0.75, flow(vec2(0.9, 0.12), 0.16));
      finish(color * (0.2 + strength * 0.55), (0.15 + strength * 0.75) * sides(0.45) * smoothstep(1.0, 0.8, vUv.y));
    }`,
  steam: /* glsl */ `
    void main() {
      float wide = 0.12 + vUv.y * 0.38;
      float shape = smoothstep(wide, wide * 0.3, abs(vUv.x - 0.5));
      finish(color, smoothstep(0.32, 0.8, flow(vec2(0.35, 0.25), -0.05)) * shape * smoothstep(1.0, 0.35, vUv.y) * 0.75);
    }`,
  fire: /* glsl */ `
    void main() {
      float wide = 0.42 * (1.0 - vUv.y * 0.75);
      float shape = smoothstep(wide, wide * 0.2, abs(vUv.x - 0.5)) * (1.0 - vUv.y);
      float heat = smoothstep(0.12, 0.55, shape * (0.35 + flow(vec2(0.5, 0.35), -0.3)));
      /* the middle of the flame is brighter, but keeps its color */
      finish((color + 0.14 * heat * heat) * (0.45 + 0.5 * heat), heat);
    }`,
  light: /* glsl */ `
    void main() {
      float wide = 0.5 - vUv.y * 0.36;
      float shape = smoothstep(wide, 0.0, abs(vUv.x - 0.5));
      finish(color, shape * (0.12 + 0.3 * vUv.y * vUv.y) * (0.6 + flow(vec2(0.3, 0.1), -0.03) * 0.8));
    }`,
  energy: /* glsl */ `
    void main() {
      float bars = smoothstep(0.36, 0.48, abs(fract(vUv.y * 4.0) - 0.5));
      float strength = 0.16 + smoothstep(0.45, 0.8, flow(vec2(1.6, 0.25), -0.12)) * 0.7 + bars * 0.5 + smoothstep(0.08, 0.0, vUv.y) * 0.8;
      finish(color, strength * smoothstep(1.0, 0.75, vUv.y) * 0.55);
    }`,
};

/** Water falls down a wall, so it is not visible from behind. From nearby or from the side it would cover too much. */
const ONE_SIDED: StreamKind[] = ["water"];

export interface Stream {
  mesh: InstancedMesh;
  color: Color;
  /** In seconds */
  update(time: number): void;
}

/** Each place is a plane of the size 1, standing on the ground. */
export function buildStream(kind: StreamKind, color: number, places: Matrix4[], noise: Texture): Stream {
  const uniforms = { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: noise }, color: { value: new Color(color) }, time: { value: 0 } };
  const material = new ShaderMaterial({
    uniforms, defines: ONE_SIDED.includes(kind) ? { ONE_SIDED: "" } : {}, vertexShader: VERTEX.replace("varying vec2 vUv;", "#include <common>\nvarying vec2 vUv;"), fragmentShader: `#include <common>\n${COMMON}\n${FRAGMENTS[kind]}`,
    fog: true, transparent: true, depthWrite: false, side: DoubleSide, blending: SHINING.includes(kind) ? AdditiveBlending : NormalBlending,
  });
  const mesh = new InstancedMesh(new PlaneGeometry(1, 1).translate(0, 0.5, 0), material, places.length);
  places.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
  mesh.renderOrder = 1;
  return { mesh, color: uniforms.color.value, update: (time) => void (uniforms.time.value = time) };
}
