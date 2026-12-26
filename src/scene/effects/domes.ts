/* Shields around a place or a player: half a ball over the ground, or a whole one with the night sky in it */
import { AdditiveBlending, Color, DoubleSide, Group, Mesh, ShaderMaterial, SphereGeometry, type Texture } from "three";
import type { GroundShape } from "../../replay/model.ts";
import { radiusAt } from "../../replay/shapes.ts";
import { METERS } from "../space.ts";
import type { ActorPlace } from "./skill-lights.ts";

/** There can be one around each player. */
const COUNT = 10;
/** Above the ground, in meters */
const BODY_MIDDLE = 0.9;
const FADE = 300;

const VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPlace;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalMatrix * normal;
    vView = -view.xyz;
    vPlace = position;
    gl_Position = projectionMatrix * view;
  }`;

const FRAGMENT = /* glsl */ `
  uniform vec3 color;
  uniform float strength;
  uniform float hasSky;
  uniform float time;
  uniform sampler2D noise;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPlace;

  /* a circle all around the ball, given by the axis that it turns around */
  float circle(vec3 axis) {
    return smoothstep(0.012, 0.003, abs(dot(vPlace, normalize(axis))));
  }

  void main() {
    float edge = 1.0 - abs(dot(normalize(vNormal), normalize(vView)));
    vec3 light = color;
    float alpha = 0.08 + pow(edge, 2.5) * 0.8;
    if (hasSky > 0.5) {
      float broad = texture2D(noise, vPlace.xy * 0.3 + vPlace.z * 0.21 + time * 0.01).r;
      float flow = texture2D(noise, vPlace.zy * 0.42 + broad * 0.5 - time * 0.013).r;
      float veins = exp(-abs(flow - 0.5) * 26.0);
      float circles = circle(vec3(1.0, 0.3, 0.2)) + circle(vec3(0.3, 0.5, 1.0)) + circle(vec3(-0.8, 0.5, 0.7)) + circle(vec3(0.9, -0.2, -0.8)) + circle(vec3(0.1, 1.0, 0.45)) + circle(vec3(-0.5, 0.9, -0.3));
      vec3 grid = vPlace * 7.0;
      vec3 dice = fract(sin(vec3(dot(floor(grid), vec3(127.1, 311.7, 74.7)), dot(floor(grid), vec3(269.5, 183.3, 246.1)), dot(floor(grid), vec3(113.5, 271.9, 124.6)))) * 43758.5453);
      float stars = smoothstep(0.14, 0.04, length(fract(grid) - 0.2 - dice * 0.6)) * step(0.4, dice.y);
      light = mix(color, vec3(0.1, 0.75, 0.8), smoothstep(0.4, 0.65, broad)) * (0.35 + veins * 1.5) + vec3(0.95, 0.97, 1.0) * (circles * 0.7 + stars);
      alpha = 0.16 + pow(edge, 2.0) * 0.8 + veins * 0.25 + circles * 0.35 + stars * 0.7;
    }
    gl_FragColor = vec4(light, alpha * strength);
  }`;

export class Domes {
  readonly group = new Group();
  private readonly domes: { mesh: Mesh; uniforms: ShaderMaterial["uniforms"] }[];

  constructor(noise: Texture) {
    const ball = new SphereGeometry(1, 48, 32);
    this.domes = Array.from({ length: COUNT }, () => {
      const uniforms = { color: { value: new Color() }, strength: { value: 1 }, hasSky: { value: 0 }, time: { value: 0 }, noise: { value: noise } };
      const mesh = new Mesh(ball, new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending }));
      this.group.add(mesh);
      return { mesh, uniforms };
    });
  }

  update(shapes: GroundShape[], time: number, anchorOf: (actor: number) => ActorPlace | undefined): void {
    this.domes.forEach(({ mesh, uniforms }, index) => {
      const shape = shapes[index];
      mesh.visible = shape !== undefined;
      if (!shape) return;
      const isSphere = shape.style === "sphere";
      const anchor = shape.anchor >= 0 ? anchorOf(shape.anchor) : undefined;
      if (anchor) mesh.position.copy(anchor.position).y += BODY_MIDDLE;
      else mesh.position.set(shape.point[0] * METERS, -shape.point[2] * METERS, -shape.point[1] * METERS);
      mesh.scale.setScalar(Math.max(0.01, radiusAt(shape, time) * METERS));
      uniforms.color.value.set(shape.color);
      uniforms.hasSky.value = isSphere ? 1 : 0;
      uniforms.time.value = time / 1000;
      /* where many are at the same place they would be too bright */
      uniforms.strength.value = Math.min(1, (time - shape.start) / FADE, (shape.end - time) / FADE) * Math.min(1, shape.opacity / 0.22);
    });
  }
}
