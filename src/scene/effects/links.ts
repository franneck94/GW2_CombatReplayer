/* What goes from one actor to another: beams, chains and walls of lightning. They always turn to the camera. */
import { Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Texture } from "three";
import type { Link, LinkEnd, LinkKind } from "../../replay/model.ts";
import { sweepAt } from "../../replay/shapes.ts";
import { indexAt } from "../../replay/tracks.ts";
import { METERS, toScene } from "../space.ts";
import type { ActorPlace } from "./skill-lights.ts";

const MAX_LINKS = 128;
/** Along its length, as it is wider nearby */
const PIECES = 16;
const FADE = 140;
/** In meters */
const PLACE_HEIGHT = 1.2;
const FLOOR_LIFT = 0.15;
const MAX_HEIGHT = 2.6;
const KINDS: Record<LinkKind, number> = { beam: 0, chain: 1, lightning: 2, warning: 3, arrow: 4, "floor-arrow": 4.25, braid: 5, curtain: 6, thorns: 7, strands: 8 };

const VERTEX = /* glsl */ `
  attribute vec3 start;
  attribute vec3 end;
  attribute vec4 tint;
  attribute vec2 look;      /* half of the width, kind */
  varying vec2 vPlace;      /* meters along the line, and from -1 to 1 across it */
  varying vec4 vTint;
  varying vec3 vLook;       /* half of the width, kind, length */
  void main() {
    vec3 along = end - start;
    float distance = length(along);
    vec3 middle = mix(start, end, position.x);
    vec3 side = normalize(cross(along, cameraPosition - middle));
    if (look.y > 4.1 && look.y < 4.4) {
      /* it lies flat */
      side = normalize(cross(vec3(0.0, 1.0, 0.0), along));
    }
    if (look.y > 5.5 && look.y < 7.5) {
      /* it stands on the ground */
      side = vec3(0.0, 1.0, 0.0);
      middle.y += look.x;
    }
    vPlace = vec2(position.x * distance, position.y);
    vTint = tint;
    vLook = vec3(look, distance);
    gl_Position = projectionMatrix * viewMatrix * vec4(middle + side * position.y * look.x, 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform float time;
  varying vec2 vPlace;
  varying vec4 vTint;
  varying vec3 vLook;

  float wander(vec2 place) {
    return texture2D(noise, place).r - 0.5;
  }

  /* a thin line that jumps to another way many times in a second */
  float bolt(float middle, float seed) {
    float moment = floor(time * 15.0) * 0.137 + seed;
    float way = middle + wander(vec2(vPlace.x * 0.035 + seed, moment)) * 1.7 + wander(vec2(vPlace.x * 0.21 - seed, moment * 1.7)) * 0.9;
    float distance = (vPlace.y - way) * vLook.x;
    return exp(-distance * distance * 1500.0) + 0.16 * exp(-distance * distance * 60.0);
  }

  /* one of several thin lightnings side by side, which is torn at both ends */
  float strand(float lane, float seed) {
    float moment = floor(time * 11.0) * 0.137 + seed;
    float way = lane + wander(vec2(vPlace.x * 0.03 + seed, time * 0.09 + seed)) * 0.7 + wander(vec2(vPlace.x * 0.17 - seed, moment)) * 0.34;
    float distance = (vPlace.y - way) * vLook.x;
    float along = vPlace.x / max(vLook.z, 0.01);
    float shift = 0.12 * fract(seed * 7.3);
    float ends = smoothstep(shift, shift + 0.08, along) * smoothstep(1.0 - 0.12 + shift, 0.9 - 0.12 + shift, along);
    float power = clamp(0.8 + wander(vec2(vPlace.x * 0.11 + seed, moment * 1.3)) * 1.4, 0.25, 1.2);
    return (exp(-distance * distance * 1100.0) + 0.3 * exp(-distance * distance * 110.0)) * ends * power;
  }

  void main() {
    float side = abs(vPlace.y);
    vec3 color = vTint.rgb;
    float alpha;
    if (vLook.y < 0.5) {
      float core = exp(-side * side * 16.0);
      float flow = 0.75 + wander(vec2(vPlace.x * 0.06 - time * 1.4, vPlace.y * 0.1)) * 1.2;
      color = mix(color, vec3(1.0), core * 0.7) * (0.95 + core * 0.8);
      alpha = (exp(-side * side * 3.6) * flow + core) * smoothstep(1.0, 0.7, side) * 0.9;
    } else if (vLook.y < 1.5) {
      /* rings seen from the front and from the side in turn */
      float link = vPlace.x / (vLook.x * 2.3);
      float part = (fract(link) - 0.5) * 2.0;
      float ring = abs(length(vec2(part * 0.86, vPlace.y * 1.25)) - 0.66);
      float bar = max(side * 1.6, abs(part) * 0.75);
      float shape = mod(floor(link), 2.0) < 0.5 ? smoothstep(0.26, 0.16, ring) : smoothstep(0.62, 0.5, bar);
      color *= 0.75 + 0.6 * (1.0 - side);
      alpha = shape * 0.95 + exp(-side * side * 4.0) * 0.18;
    } else if (vLook.y < 2.5) {
      float core = smoothstep(0.5, 0.12, side);
      float light = min(1.3, bolt(0.42, 0.13) + bolt(-0.42, 0.57) + bolt(0.0, 0.91) * 0.6);
      color = color * (0.8 + core * 1.3) + vec3(0.8, 0.84, 1.0) * light * 1.1;
      alpha = min(1.0, core * 0.82 + light) * smoothstep(1.0, 0.86, side);
    } else if (vLook.y < 3.5) {
      color = mix(color, vec3(1.0), exp(-side * side * 420.0) * 0.8);
      alpha = smoothstep(1.0, 0.82, side) * 0.42 + exp(-side * side * 420.0) * 0.5;
    } else if (vLook.y > 7.5) {
      float light = strand(-0.62, 0.13) + strand(-0.2, 0.57) + strand(0.22, 0.91) + strand(0.62, 0.34);
      color = mix(color, vec3(1.0), smoothstep(0.35, 0.9, light)) * 1.3;
      alpha = min(1.0, light) * smoothstep(1.0, 0.88, side);
    } else if (vLook.y > 6.5) {
      /* a red veil that hangs from a place above the start, with black branches in it that lie on the ground further away */
      float high = (vPlace.y * 0.5 + 0.5) * vLook.x * 2.0;
      float fan = log((vLook.x * 2.0 - high + 0.4) / (vPlace.x + 2.5));
      float fold = wander(vec2(fan * 0.13, vPlace.x * 0.012 - time * 0.05)) + wander(vec2(fan * 0.41 + 0.3, vPlace.x * 0.03 - time * 0.09)) * 0.6;
      float branch = exp(-abs(wander(vec2(fan * 0.31 + 0.7, vPlace.x * 0.021 + time * 0.012))) * 17.0) + exp(-abs(wander(vec2(fan * 0.55 + 0.1, vPlace.x * 0.05 - time * 0.016))) * 15.0) * 0.9;
      float tangle = smoothstep(0.02, 0.14, wander(vec2(vPlace.x * 0.1, high * 0.16 + time * 0.02)) + wander(vec2(vPlace.x * 0.27 + 0.4, high * 0.33)) * 0.7) * smoothstep(1.9, 0.3, high);
      float dark = clamp(branch * smoothstep(-0.2, 0.25, wander(vec2(vPlace.x * 0.04, high * 0.05)) + 0.2) + tangle, 0.0, 1.0);
      float light = smoothstep(0.1, 0.5, abs(fold)) + exp(-vPlace.x * 0.5) * 0.7;
      color = mix(color * (0.42 + light * 0.6) + vec3(1.0, 0.4, 0.46) * light * 0.3, vec3(0.022, 0.006, 0.01), dark * 0.95);
      float top = smoothstep(1.0, 0.55, vPlace.y + fold * 0.5);
      alpha = max((0.4 + light * 0.4) * top, dark * smoothstep(1.02, 0.8, vPlace.y)) * smoothstep(vLook.z, vLook.z - 3.0, vPlace.x);
    } else if (vLook.y > 5.5) {
      /* thin light that rises from a bright line on the ground */
      float up = vPlace.y * 0.5 + 0.5;
      float rays = 0.62 + wander(vec2(vPlace.x * 0.05, time * 0.05)) * 0.8 + 0.7 * abs(wander(vec2(vPlace.x * 0.21 + 0.4, time * 0.11)));
      color = mix(vec3(0.6, 0.95, 1.0) * 1.2, color, smoothstep(0.02, 0.22, up));
      alpha = exp(-up * 22.0) + pow(1.0 - up, 1.5) * rays * 0.8;
    } else if (vLook.y > 4.1 && vLook.y < 4.4) {
      /* an arrow on the ground: a shaft, and a head at its front */
      float head = min(vLook.x * 2.6, vLook.z * 0.5);
      float left = vLook.z - vPlace.x;
      float half_ = left < head ? left / head : 0.45;
      float edge = smoothstep(half_ - 0.16, half_ - 0.08, side);
      color = mix(color, vec3(0.9, 1.0, 0.9), edge * 0.6);
      alpha = smoothstep(half_, half_ - 0.04, side) * (0.6 + edge * 0.4);
    } else if (vLook.y > 4.5) {
      /* two strands that cross each other, with thin lines at their sides */
      float wave = sin(vPlace.x / vLook.x * 1.15 + time * 2.0) * 0.55;
      float strands = smoothstep(0.24, 0.1, abs(vPlace.y - wave)) + smoothstep(0.24, 0.1, abs(vPlace.y + wave));
      float cores = smoothstep(0.1, 0.02, abs(vPlace.y - wave)) + smoothstep(0.1, 0.02, abs(vPlace.y + wave));
      color = mix(color, vec3(0.85, 0.97, 1.0), min(1.0, cores + smoothstep(0.1, 0.0, abs(side - 0.85))) * 0.75);
      alpha = min(1.0, strands * 0.9 + smoothstep(0.12, 0.02, abs(side - 0.85)) * 0.8 + 0.12);
    } else {
      float tip = fract((vPlace.x + side * vLook.x * 0.9) / (vLook.x * 2.4) - time * 1.3);
      float arrow = smoothstep(0.42, 0.5, tip) * smoothstep(1.0, 0.92, tip);
      alpha = (0.16 + arrow * 0.6 + smoothstep(0.86, 0.94, side) * 0.5) * smoothstep(1.0, 0.95, side);
    }
    gl_FragColor = vec4(color, min(1.0, alpha) * vTint.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class Links {
  readonly mesh: Mesh;
  private readonly times: Int32Array;
  /** The longest one, so that older ones do not have to be looked at */
  private readonly maxDuration: number;
  private readonly colors = new Map<string, Color>();
  private readonly geometry = new InstancedBufferGeometry();
  private readonly start = new InstancedBufferAttribute(new Float32Array(MAX_LINKS * 3), 3);
  private readonly end = new InstancedBufferAttribute(new Float32Array(MAX_LINKS * 3), 3);
  private readonly tint = new InstancedBufferAttribute(new Float32Array(MAX_LINKS * 4), 4);
  private readonly look = new InstancedBufferAttribute(new Float32Array(MAX_LINKS * 2), 2);
  private readonly material: ShaderMaterial;
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private readonly turned = new Vector3();

  constructor(
    private readonly links: Link[],
    noise: Texture,
  ) {
    this.times = Int32Array.from(links, (link) => link.start);
    this.maxDuration = links.reduce((longest, link) => Math.max(longest, link.end - link.start), 0);
    const plane = new PlaneGeometry(1, 2, PIECES, 1).translate(0.5, 0, 0);
    this.geometry.index = plane.index;
    this.geometry.setAttribute("position", plane.attributes.position);
    for (const [name, attribute] of Object.entries({ start: this.start, end: this.end, tint: this.tint, look: this.look })) this.geometry.setAttribute(name, attribute);
    this.material = new ShaderMaterial({ uniforms: { noise: { value: noise }, time: { value: 0 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: DoubleSide });
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }

  update(time: number, placeOf: (actor: number) => ActorPlace | undefined): void {
    this.material.uniforms.time.value = time / 1000;
    let count = 0;
    for (let index = indexAt(this.times, time); index >= 0 && this.times[index] >= time - this.maxDuration && count < MAX_LINKS; index--) {
      const link = this.links[index];
      if (time > link.end || !this.place(link.from, link.kind, placeOf, this.from) || !this.place(link.to, link.kind, placeOf, this.to)) continue;
      const turned = sweepAt(link, time);
      if (turned) this.to.copy(this.from).add(this.turned.set(turned.x * METERS, 0, -turned.y * METERS));
      this.start.setXYZ(count, ...this.from.toArray());
      this.end.setXYZ(count, ...this.to.toArray());
      const { r, g, b } = this.colorOf(link.color);
      this.tint.setXYZW(count, r, g, b, Math.min(1, (time - link.start) / FADE, (link.end - time) / FADE));
      this.look.setXY(count++, (link.width / 2) * METERS, KINDS[link.kind]);
    }
    this.mesh.visible = count > 0;
    this.geometry.instanceCount = count;
    for (const attribute of [this.start, this.end, this.tint, this.look]) attribute.needsUpdate = true;
  }

  /** The middle of an actor, or something above a point of the game */
  private place(end: LinkEnd, kind: LinkKind, placeOf: (actor: number) => ActorPlace | undefined, result: Vector3): boolean {
    const isFlat = kind === "floor-arrow";
    if (typeof end !== "number") {
      toScene(end, result).y += isFlat ? FLOOR_LIFT : kind === "curtain" ? 0 : PLACE_HEIGHT;
      return true;
    }
    const place = placeOf(end);
    if (!place?.isVisible) return false;
    result.copy(place.position).y += isFlat ? FLOOR_LIFT : kind === "thorns" ? 0 : Math.min(MAX_HEIGHT, place.height * 0.6);
    return true;
  }

  private colorOf(name: string): Color {
    let color = this.colors.get(name);
    if (!color) this.colors.set(name, (color = new Color(name)));
    return color;
  }
}
