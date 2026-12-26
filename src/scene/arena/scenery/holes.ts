/* Round holes in the rock, like in a sponge. Each block of space has at most one of them, so a place has to look only at its own block. */
import type { MeshStandardMaterial } from "three";

const FUNCTIONS = /* glsl */ `
  vec3 holeSlope = vec3(0.0);
  float holeDepth = 0.0;
  vec4 holeNumbers(vec3 block) {
    vec4 mixed = fract(block.xyzx * vec4(0.1031, 0.1030, 0.0973, 0.1099));
    mixed += dot(mixed, mixed.wzxy + 33.33);
    return fract((mixed.xxyz + mixed.yzzw) * mixed.zywx);
  }
  void digHoles(vec3 place, float size, float share) {
    vec3 block = floor(place / size);
    vec4 numbers = holeNumbers(block);
    float chance = fract(numbers.w * 7.31);
    if (chance > share) return;
    float radius = 0.2 + 0.28 * numbers.w;
    vec3 away = (fract(place / size) - mix(vec3(radius), vec3(1.0 - radius), numbers.xyz)) / radius;
    float distance = length(away);
    float inside = 1.0 - smoothstep(0.82, 1.0, distance);
    holeSlope += away * inside * 1.1;
    holeDepth = max(holeDepth, inside * (1.0 - distance * distance * 0.75));
  }`;

/** For a material with a relief that has its place in the scene. The size of the largest holes is in meters. */
export function addHoles(material: MeshStandardMaterial, size: number): MeshStandardMaterial {
  const { onBeforeCompile } = material;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    shader.uniforms.holeSize = { value: size };
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `uniform float holeSize;\n${FUNCTIONS}\nvoid main() {`)
      .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
      vec3 holePlace = reliefTurn * vReliefPlace + (reliefLarge.rgb - 0.5) * 0.5;
      digHoles(holePlace, holeSize * 2.2, 0.8);
      digHoles(holePlace + 17.3, holeSize, 0.7);
      digHoles(holePlace + 5.1, holeSize * 0.42, 0.55);
      diffuseColor.rgb *= 1.0 - holeDepth * 0.86;`)
      .replace("#include <normal_fragment_maps>", /* glsl */ `#include <normal_fragment_maps>
      vec3 holeInView = reliefToView(holeSlope * reliefTurn);
      normal = normalize(normal - (holeInView - normal * dot(holeInView, normal)));`);
  };
  material.customProgramCacheKey = () => `holes ${key}`;
  return material;
}
