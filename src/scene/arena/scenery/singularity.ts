/* A violet sphere around a white star that tears something apart: black cubes circle around it, and long crystals grow out of it */
import { AdditiveBlending, Color, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, ShaderMaterial, Vector3 } from "three";
import { ball, box, shard } from "../../figure/geometry.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { facingCenter, repeat } from "./tools.ts";

export interface Singularity {
  kind: "singularity";
  /** Of the star */
  color: number;
  sphere: number;
  crystal: number;
  /** Of the cubes */
  shards: number;
  /** Where it is, in parts of a turn from the east over the south, and in meters */
  direction: number;
  gap: number;
  height: number;
  radius: number;
}

/** In radians per second */
const SPEED = 0.025;

const FRAGMENT = /* glsl */ `
  uniform vec3 color;
  varying vec2 vPlace;
  void main() {
    float away = length(vPlace);
    float streak = exp(-abs(vPlace.y) * 26.0) * max(0.0, 1.0 - away) * 0.7;
    gl_FragColor = vec4(color * (pow(max(0.0, 1.0 - away), 3.0) + streak), 1.0);
  }`;

/** Clear in its middle, and brighter where one looks at its side */
const SPHERE = /* glsl */ `
  uniform vec3 color;
  varying vec3 vNormal;
  varying vec3 vToCamera;
  void main() {
    float side = 1.0 - abs(dot(normalize(vNormal), normalize(vToCamera)));
    gl_FragColor = vec4(color * (0.55 + side * 0.9), 0.42 + 0.45 * side * side);
  }`;

export function buildSingularity({ color, sphere, crystal, shards, direction, gap, height, radius }: Singularity, site: Site): Parts {
  const random = createRandom(97);
  const object = new Group();
  const angle = direction * Math.PI * 2;
  object.position.copy(site.at(angle, gap, site.floor + height));
  object.quaternion.copy(facingCenter(angle));
  const light = new Color(color);
  object.add(new Mesh(ball(radius * 0.13, 4), new MeshBasicMaterial({ color: light.clone().multiplyScalar(1.6), fog: false })));
  const glow = new Mesh(new PlaneGeometry(radius * 3, radius * 3), new ShaderMaterial({
    uniforms: { color: { value: light } }, blending: AdditiveBlending, transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: "varying vec2 vPlace; void main() { vPlace = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: FRAGMENT,
  }));
  object.add(glow);
  object.add(new Mesh(ball(radius, 5), new ShaderMaterial({
    uniforms: { color: { value: new Color(sphere) } }, transparent: true, depthWrite: false,
    vertexShader: "varying vec3 vNormal; varying vec3 vToCamera; void main() { vec4 place = modelViewMatrix * vec4(position, 1.0); vNormal = normalMatrix * normalize(position); vToCamera = -place.xyz; gl_Position = projectionMatrix * place; }",
    fragmentShader: SPHERE,
  })));
  const crystals = Array.from({ length: 7 }, () => {
    const [turn, size] = [random() * Math.PI * 2, radius * (0.5 + random() * 0.8)];
    const away = new Vector3(Math.cos(turn), Math.sin(turn) * 0.9, (random() - 0.5) * 0.7);
    return new Matrix4().compose(away.clone().multiplyScalar(radius * 0.95), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), away.normalize()), new Vector3(size * 0.2, size, size * 0.2));
  });
  object.add(repeat(shard(1, 2, 1, 6), new MeshStandardMaterial({ color: crystal, emissive: crystal, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.2 }), crystals));
  const cloud = new Group();
  for (let variant = 0; variant < 2; variant++) {
    const places = Array.from({ length: 190 }, () => {
      /* more of them above it */
      const [turn, away] = [random() * Math.PI * 2, radius * (0.95 + random() ** 1.7 * 0.75)];
      const size = radius * (0.03 + random() ** 2 * 0.1);
      const place = new Vector3(Math.cos(turn) * away, Math.sin(turn) * away, (random() - 0.5) * radius * 0.9);
      return new Matrix4().compose(place, variant === 0 ? new Quaternion() : new Quaternion().random(), new Vector3(size, size, size));
    });
    cloud.add(repeat(box(1, 1, 1), new MeshStandardMaterial({ color: shards, roughness: 0.6 }), places));
  }
  object.add(cloud);
  return { object, update: (time) => (cloud.rotation.z = (time / 1000) * SPEED) };
}
