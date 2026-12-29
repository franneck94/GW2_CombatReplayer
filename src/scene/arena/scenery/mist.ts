/* A wall of slow mist that closes a passage */
import { Color, DoubleSide, ShaderMaterial, UniformsLib, UniformsUtils, Vector2, type Texture } from "three";

/** The pieces that clearView looks for are in both of them. */
const VERTEX = /* glsl */ `
  #include <common>
  varying vec2 vPlace;
  #include <fog_pars_vertex>
  void main() {
    vPlace = uv;
    vec4 place = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      place = instanceMatrix * place;
    #endif
    vec4 mvPosition = modelViewMatrix * place;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const FRAGMENT = /* glsl */ `
  #include <common>
  uniform sampler2D noise;
  uniform vec3 dark;
  uniform vec3 light;
  uniform vec2 size;
  uniform float time;
  varying vec2 vPlace;
  #include <fog_pars_fragment>
  void main() {
    #include <clipping_planes_fragment>
    vec2 place = vPlace / max(18.0, size.y);
    float bend = texture2D(noise, place * 0.5 + vec2(time * 0.004, -time * 0.006)).r;
    float large = texture2D(noise, place * 0.8 + bend * 0.3 + vec2(-time * 0.007, time * 0.003)).r;
    float fine = texture2D(noise, place * 2.3 + bend * 0.5 - vec2(time * 0.006, time * 0.014)).r;
    float cloud = smoothstep(0.38, 0.9, large * 0.6 + fine * 0.4);
    /* no straight edges */
    vec2 edge = min(vPlace, size - vPlace) / min(size.x, size.y);
    float shape = smoothstep(0.0, 0.3, edge.x + (fine - 0.5) * 0.24) * smoothstep(0.0, 0.6, (size.y - vPlace.y) / size.y + (large - 0.5) * 0.4);
    gl_FragColor = vec4(mix(dark, light, cloud), shape * (0.5 + cloud * 0.42));
    #include <fog_fragment>
  }`;

/** For surfaces with their texture coordinates in meters. The size is that of the whole surface. */
export function mistMaterial(noise: Texture, dark: number, light: number, size: [width: number, height: number]): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { ...UniformsUtils.clone(UniformsLib.fog), noise: { value: noise }, dark: { value: new Color(dark) }, light: { value: new Color(light) }, size: { value: new Vector2(...size) }, time: { value: 0 } },
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: DoubleSide, fog: true,
  });
}
