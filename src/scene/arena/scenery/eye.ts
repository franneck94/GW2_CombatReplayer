/* The Eye of Janthir: a triangle of glass above the middle of the arena, with an eye in it that looks at everybody */
import { DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, type Texture } from "three";
import { join, plate, rod } from "../../figure/geometry.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";

export interface Eye {
  kind: "eye";
  /** Of its lower edge above the floor */
  height: number;
  /** The length of each side */
  size: number;
}

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform float time;
  varying vec2 vUv;
  void main() {
    vec2 place = (vUv - 0.5) * 2.0;
    float away = length(place);
    float angle = atan(place.y, place.x) / 6.28318;
    float cloud = texture2D(noise, place * 0.34 + vec2(time * 0.012, -time * 0.017)).r;
    float ray = texture2D(noise, vec2(angle * 3.0, away * 0.25 - time * 0.02)).r;
    float edge = away + (cloud - 0.5) * 0.65;
    /* a dark pupil, rays of the iris, and burning clouds around it */
    vec3 iris = mix(vec3(0.05, 0.5, 0.42), vec3(0.55, 1.0, 0.86), smoothstep(0.45, 0.75, ray)) * smoothstep(0.13, 0.24, away) * (1.0 - smoothstep(0.36, 0.5, edge));
    float ring = smoothstep(0.36, 0.5, edge) * (1.0 - smoothstep(0.52, 0.86, edge));
    vec3 fire = mix(vec3(0.75, 0.12, 0.08), vec3(1.5, 1.05, 0.62), smoothstep(0.42, 0.68, texture2D(noise, place * 0.7 + 0.4).r));
    float alpha = max((1.0 - smoothstep(0.42, 0.56, edge)) * 0.85, ring * 0.9) * (1.0 - smoothstep(0.8, 1.0, away));
    gl_FragColor = vec4(iris + fire * ring, alpha);
  }`;

export function buildEye({ height, size }: Eye, site: Site, noise: Texture): Parts {
  const [half, up] = [size / 2, (size * Math.sqrt(3)) / 2];
  const glass = new MeshStandardMaterial({ color: 0x2f8f80, emissive: 0x0c4038, transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0.3, side: DoubleSide, depthWrite: false });
  const rim = new MeshStandardMaterial({ color: 0xbfeee2, emissive: 0x2f6058, emissiveIntensity: 0.5, transparent: true, opacity: 0.4, roughness: 0.2 });
  const iris = new ShaderMaterial({ uniforms: { noise: { value: noise }, time: { value: 0 } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: DoubleSide });
  const sides = [0, 1, 2].map((side) => rod(0.028, 0.028, size, 5).rotateZ(Math.PI / 2).translate(0, -up / 3, 0).rotateZ((side * Math.PI * 2) / 3).translate(0, up / 3, 0));
  const pane = new Mesh(plate([[-half, 0], [half, 0], [0, up]], size * 0.05, size * 0.02), glass);
  const eye = new Mesh(new PlaneGeometry(size * 0.72, size * 0.72).translate(0, up / 3, 0), iris);
  eye.renderOrder = 1;
  const object = new Group().add(pane, new Mesh(join(...sides), rim), eye);
  object.position.set(site.center.x, site.floor + height, site.center.z);
  let turn = 0;
  /* from the side it would be only a line */
  pane.onBeforeRender = (_, __, camera) => void (turn = Math.atan2(camera.position.x - object.position.x, camera.position.z - object.position.z));
  return {
    object,
    update: (time) => {
      const seconds = time / 1000;
      iris.uniforms.time.value = seconds;
      object.position.y = site.floor + height + Math.sin(seconds * 0.6) * 0.25;
      object.rotation.set(Math.sin(seconds * 0.37) * 0.12, turn + Math.sin(seconds * 0.23) * 0.4, 0);
    },
  };
}
