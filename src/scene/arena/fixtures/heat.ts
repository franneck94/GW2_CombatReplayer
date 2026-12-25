import { AdditiveBlending, Color, ShaderMaterial, type Texture } from "three";

/** For a second layer on a floor that glows, because it burns or as a warning */
export function createHeat(noise: Texture): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { noise: { value: noise }, time: { value: 0 }, color: { value: new Color() }, strength: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vPosition;
      void main() {
        vec4 place = modelMatrix * vec4(position, 1.0);
        vPosition = position;
        gl_Position = projectionMatrix * viewMatrix * place;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D noise;
      uniform float time;
      uniform vec3 color;
      uniform float strength;
      varying vec3 vPosition;
      void main() {
        vec2 p = vPosition.xz;
        float heat = texture2D(noise, p * 0.05 + time * vec2(0.03, 0.02)).r * 0.6 + texture2D(noise, p * 0.17 - time * vec2(0.05, 0.08)).r * 0.4;
        vec3 glow = mix(color, vec3(1.0, 0.8, 0.4), smoothstep(0.6, 0.85, heat));
        gl_FragColor = vec4(glow * (0.25 + smoothstep(0.35, 0.75, heat)), strength);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}
