/* The orbs of an encounter that everybody has to watch, collect or avoid. Unlike the lights of skills they can be seen from far away and on a bright floor. */
import { Color, CustomBlending, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, type Vector3 } from "three";
import type { OrbLook } from "../../replay/model.ts";
import { METERS } from "../space.ts";

const MAX_ORBS = 600;
/** Of the ball in its picture, as there is light around it */
const BALL_PART = 0.68;
/** Of the sphere in its picture, as there is smoke around it */
const SPHERE_PART = 0.62;
const PARTS: Partial<Record<OrbLook["style"], number>> = { ball: BALL_PART, rot: SPHERE_PART, puff: BALL_PART };
const STYLES: Record<OrbLook["style"], number> = { ball: 0, ring: 1, flash: 2, rot: 3, puff: 4 };

const VERTEX = /* glsl */ `
  attribute vec4 center;    /* and the radius */
  attribute vec4 tint;      /* and the style */
  attribute float strength;
  varying vec2 vPlace;
  varying vec4 vTint;
  varying float vStrength;
  void main() {
    vTint = tint;
    vStrength = strength;
    /* the flash is much higher than the orb */
    vPlace = position.xy * (tint.a > 1.5 && tint.a < 2.5 ? vec2(1.0, 2.6) : vec2(1.0));
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    float radius = max(center.w, distance(cameraPosition, center.xyz) * 0.0062);
    gl_Position = projectionMatrix * viewMatrix * vec4(center.xyz + (right * vPlace.x + up * vPlace.y) * radius, 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vPlace;
  varying vec4 vTint;
  varying float vStrength;

  /* light over what was drawn before, so that the last value covers the ground */
  vec4 ball(vec3 color, float radius) {
    float part = length(vPlace) / radius;
    float body = smoothstep(1.0, 0.86, part);
    float shine = smoothstep(0.75, 0.0, length(vPlace / radius - vec2(-0.12, 0.16) + 0.1 * vec2(sin(time * 3.0), cos(time * 2.3))));
    float halo = pow(max(0.0, 1.0 - max(0.0, part - 0.8) / (1.0 / radius - 0.8)), 2.5) * (1.0 - body);
    vec3 light = mix(color * (0.55 + part * 0.6), vec3(1.0, 0.93, 1.0), shine * 0.8);
    return vec4(light * body + color * halo * 0.75, body * 0.95 + halo * 0.45);
  }

  /* a dark sphere with a bright rim, and purple and yellow smoke that turns around it */
  vec4 rot(vec3 color, float radius) {
    float away = length(vPlace);
    float angle = atan(vPlace.y, vPlace.x);
    float part = away / radius;
    float twist = angle + away * 4.0 - time * 1.6;
    float thick = 0.5 + 0.5 * sin(twist * 3.0 + 1.6 * sin(angle * 5.0 + time * 2.1));
    float bright = smoothstep(0.55, 0.95, 0.5 + 0.5 * sin(twist * 4.0 - time + 2.0 * sin(angle * 2.0 - time * 0.7)));
    float smoke = smoothstep(0.82, 1.02, part) * smoothstep(1.0, 0.66 + 0.24 * thick, away) * (0.45 + 0.55 * thick);
    vec4 around = vec4(mix(vec3(0.17, 0.008, 0.27), vec3(1.0, 0.72, 0.02), bright), 1.0) * smoke;
    float body = smoothstep(1.05, 0.96, part) * 0.9;
    vec2 inside = vPlace / radius;
    float cloud = sin(dot(inside, vec2(4.3, 2.1)) + time * 1.7 + 2.0 * sin(inside.y * 3.1 - time)) * sin(dot(inside, vec2(-1.7, 4.9)) - time * 1.1);
    vec3 glass = mix(vec3(0.07, 0.022, 0.006), color, clamp(part * part * 0.75 + cloud * 0.3, 0.0, 1.0));
    float rim = smoothstep(0.11, 0.02, abs(part - 0.93));
    glass = mix(glass, vec3(1.0, 0.82, 0.22), rim * 0.85);
    return vec4(glass * body, body) + around * (1.0 - body);
  }

  /* a ragged cloud in the color of the orb with yellow spots in it */
  vec4 puff(vec3 color, float radius) {
    float angle = atan(vPlace.y, vPlace.x);
    float edge = 1.0 + 0.08 * sin(angle * 5.0 + time * 2.6) + 0.05 * sin(angle * 9.0 - time * 3.7);
    float part = length(vPlace) / (radius * edge);
    float body = smoothstep(1.3, 0.6, part);
    vec2 inside = vPlace / radius;
    float spots = sin(inside.x * 5.3 + time * 1.9 + sin(inside.y * 4.0)) * sin(inside.y * 5.9 - time * 1.4 + sin(inside.x * 3.0));
    float yellow = smoothstep(0.3, 0.75, spots) * smoothstep(1.0, 0.5, part);
    vec3 cloud = mix(color * (0.6 + 0.5 * part), vec3(1.0, 0.75, 0.05), yellow);
    return vec4(cloud * body, body) * 0.92;
  }

  void main() {
    float away = length(vPlace);
    float angle = atan(vPlace.y, vPlace.x);
    vec4 light;
    if (vTint.a < 0.5) light = ball(vTint.rgb, ${BALL_PART});
    else if (vTint.a < 1.5) {
      float wave = 0.02 * sin(angle * 9.0 + time * 4.0) + 0.012 * sin(angle * 17.0 - time * 6.0);
      float ring = smoothstep(0.15, 0.04, abs(away - 0.8 + wave));
      light = ball(vTint.rgb, 0.4) + vec4(vec3(ring), ring * 0.9);
      light += vec4(vec3(0.85, 0.95, 1.0), 0.6) * 0.16 * smoothstep(0.84, 0.76, away);
    } else if (vTint.a > 3.5) light = puff(vTint.rgb, ${BALL_PART});
    else if (vTint.a > 2.5) light = rot(vTint.rgb, ${SPHERE_PART});
    else {
      float ray = exp(-abs(vPlace.x) * 15.0) * smoothstep(2.6, 0.0, abs(vPlace.y)) + exp(-abs(vPlace.y) * 26.0) * smoothstep(1.0, 0.0, abs(vPlace.x));
      light = ball(vTint.rgb, 0.6) * smoothstep(1.0, 0.8, away) + vec4(mix(vTint.rgb, vec3(1.0), 0.75), 0.9) * min(1.0, ray * 1.3);
    }
    gl_FragColor = vec4(light.rgb, min(1.0, light.a)) * vStrength;
    #include <colorspace_fragment>
  }`;

export class Orbs {
  readonly mesh: Mesh;
  private count = 0;
  private readonly color = new Color();
  private readonly uniforms = { time: { value: 0 } };
  private readonly geometry = new InstancedBufferGeometry();
  private readonly center = new InstancedBufferAttribute(new Float32Array(MAX_ORBS * 4), 4);
  private readonly tint = new InstancedBufferAttribute(new Float32Array(MAX_ORBS * 4), 4);
  private readonly strength = new InstancedBufferAttribute(new Float32Array(MAX_ORBS), 1);

  constructor() {
    const plane = new PlaneGeometry(2, 2);
    this.geometry.index = plane.index;
    this.geometry.setAttribute("position", plane.attributes.position);
    for (const [name, attribute] of Object.entries({ center: this.center, tint: this.tint, strength: this.strength })) this.geometry.setAttribute(name, attribute);
    this.mesh = new Mesh(this.geometry, new ShaderMaterial({ uniforms: this.uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }

  begin(time: number): void {
    this.count = 0;
    this.uniforms.time.value = (time / 1000) % 1000;
  }

  add(center: Vector3, look: OrbLook, strength: number): void {
    if (this.count >= MAX_ORBS) return;
    const index = this.count++;
    this.color.set(look.color);
    this.center.setXYZW(index, center.x, center.y, center.z, (look.radius * METERS) / (PARTS[look.style] ?? 1));
    this.tint.setXYZW(index, this.color.r, this.color.g, this.color.b, STYLES[look.style]);
    this.strength.setX(index, strength);
  }

  end(): void {
    this.geometry.instanceCount = this.count;
    for (const attribute of [this.center, this.tint, this.strength]) attribute.needsUpdate = true;
  }
}
