/* The areas on the ground: warnings before an attack, puddles, and the wells and symbols of players */
import { Color, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NormalBlending, PlaneGeometry, ShaderMaterial, Vector3, type Texture } from "three";
import type { GroundShape } from "../../replay/model.ts";
import { indexAt } from "../../replay/tracks.ts";
import { METERS } from "../space.ts";

const MAX_SHAPES = 512;
/** Slightly above the ground, each one a bit higher than the one before */
const LIFT = 0.035;
const FADE = 180;

const KINDS = { circle: 0, doughnut: 1, pie: 2, rectangle: 3 } as const;
const STYLES = { default: 0, oil: 1, hands: 2, dome: 3, water: 4, energy: 5 } as const;

const VERTEX = /* glsl */ `
  attribute vec3 center;
  attribute vec4 size;      /* half width, half height, inner radius, half angle */
  attribute vec4 tint;      /* color, and how far it is faded in */
  attribute vec4 look;      /* kind, style, progress or -1, rotation */
  attribute float fill;     /* the opacity inside of the edge */
  varying vec2 vPlace;
  varying vec4 vSize;
  varying vec4 vTint;
  varying vec4 vLook;
  varying float vFill;
  void main() {
    vSize = size;
    vTint = tint;
    vLook = look;
    vFill = fill;
    vec2 place = position.xy * (size.xy + 0.15);
    vPlace = place;
    float s = sin(look.w);
    float c = cos(look.w);
    /* x to the east and y to the north, as in the game */
    vec2 turned = vec2(place.x * c - place.y * s, place.x * s + place.y * c);
    gl_Position = projectionMatrix * viewMatrix * vec4(center.x + turned.x, center.y, center.z - turned.y, 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D noise;
  uniform float time;
  varying vec2 vPlace;
  varying vec4 vSize;
  varying vec4 vTint;
  varying vec4 vLook;
  varying float vFill;

  /* the distance to the edge, negative inside */
  float edgeDistance(vec2 p) {
    float kind = vLook.x;
    if (kind > 2.5) {
      vec2 d = abs(p) - vSize.xy;
      return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    }
    float radius = length(p);
    float d = radius - vSize.x;
    if (vSize.z > 0.0) d = max(d, vSize.z - radius);
    if (kind > 1.5) {
      float angle = abs(atan(p.y, p.x));
      d = max(d, (angle - vSize.w) * radius);
    }
    return d;
  }

  void main() {
    float d = edgeDistance(vPlace);
    float soft = max(fwidth(d), 0.01);
    float inside = 1.0 - smoothstep(-soft, soft, d);
    if (inside < 0.01) discard;
    float width = clamp(vSize.x * 0.035, 0.05, 0.14);
    float border = smoothstep(-width - soft, -width + soft, d);
    float glow = exp(d * 2.2 / max(0.3, vSize.x * 0.35));
    float clouds = texture2D(noise, vPlace * 0.11 + time * vec2(0.03, -0.02)).r * 0.6 + texture2D(noise, vPlace * 0.31 - time * vec2(0.04, 0.03)).r * 0.4;
    vec3 color = vTint.rgb;
    float alpha;

    if (vLook.y > 0.5 && vLook.y < 1.5) {
      /* oil: black and thick, with a burning edge */
      vec3 oil = mix(vec3(0.01, 0.004, 0.012), vec3(0.16, 0.03, 0.05), smoothstep(0.5, 0.75, clouds));
      color = mix(oil, vec3(1.0, 0.16, 0.05), border * 0.9 + glow * 0.25);
      alpha = 0.86 + border * 0.14;
    } else if (vLook.y > 1.5 && vLook.y < 2.5) {
      color = mix(color, vec3(1.0, 0.25, 0.12), border);
      alpha = (0.35 + clouds * 0.4) * glow + border * 0.5;
    } else if (vLook.y > 3.5 && vLook.y < 4.5) {
      /* water: bright rings that run outward over a dark puddle */
      float radius = length(vPlace);
      float waves = pow(0.5 + 0.5 * sin(radius * 5.0 - time * 3.5 + clouds * 5.0), 6.0);
      color = mix(color * 0.35, color * 1.25, clouds) + vec3(0.6, 0.85, 0.9) * (waves * 0.35 + border * 0.6);
      alpha = 0.62 + clouds * 0.2 + border * 0.3;
    } else if (vLook.y > 4.5) {
      /* energy: the whole area shines, with bright veins in it */
      float veins = 1.0 - smoothstep(0.0, 0.07, abs(clouds - 0.5));
      color = mix(color, vec3(1.0), veins * 0.55 + border * 0.3);
      alpha = vFill * (0.75 + clouds * 0.7) + veins * 0.3 + border * 0.9;
    } else {
      alpha = vFill * (0.35 + 0.65 * glow) * (0.65 + clouds * 0.7) + border * 0.95;
      if (vLook.z >= 0.0) {
        /* the warning fills up from the middle until it hits */
        float reach = vLook.x > 2.5 ? max(abs(vPlace.x) / vSize.x, abs(vPlace.y) / vSize.y) : (length(vPlace) - vSize.z) / (vSize.x - vSize.z);
        float filled = 1.0 - smoothstep(vLook.z - 0.015, vLook.z + 0.015, reach);
        alpha += filled * vFill * 0.6 + (1.0 - smoothstep(0.0, 0.035, abs(reach - vLook.z))) * 0.5;
      }
      color = mix(color, vec3(1.0), border * 0.28);
    }
    gl_FragColor = vec4(color, min(1.0, alpha) * inside * vTint.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class GroundShapes {
  readonly mesh: Mesh;
  private readonly times: Int32Array;
  /** The longest shape, so that older ones do not have to be looked at */
  private readonly maxDuration: number;
  private readonly geometry = new InstancedBufferGeometry();
  private readonly center = new InstancedBufferAttribute(new Float32Array(MAX_SHAPES * 3), 3);
  private readonly size = new InstancedBufferAttribute(new Float32Array(MAX_SHAPES * 4), 4);
  private readonly tint = new InstancedBufferAttribute(new Float32Array(MAX_SHAPES * 4), 4);
  private readonly look = new InstancedBufferAttribute(new Float32Array(MAX_SHAPES * 4), 4);
  private readonly fill = new InstancedBufferAttribute(new Float32Array(MAX_SHAPES), 1);
  private readonly material: ShaderMaterial;
  private readonly colors = new Map<string, Color>();
  /** The height of the ground below each shape at a time, in the scene */
  private readonly heights: ((time: number) => number)[];

  constructor(
    private readonly shapes: GroundShape[],
    noise: Texture,
    /** For something at a point of the game that starts at a time */
    groundAt: (point: [number, number, number], start: number) => (time: number) => number,
  ) {
    this.times = Int32Array.from(shapes, (shape) => shape.start);
    this.heights = shapes.map((shape) => (shape.anchor >= 0 ? () => 0 : groundAt(shape.point, shape.start)));
    this.maxDuration = shapes.reduce((longest, shape) => Math.max(longest, shape.end - shape.start), 0);
    const plane = new PlaneGeometry(2, 2);
    this.geometry.index = plane.index;
    this.geometry.setAttribute("position", plane.attributes.position);
    for (const [name, attribute] of Object.entries({ center: this.center, size: this.size, tint: this.tint, look: this.look, fill: this.fill })) this.geometry.setAttribute(name, attribute);
    this.material = new ShaderMaterial({ uniforms: { noise: { value: noise }, time: { value: 0 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: NormalBlending });
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }

  /** Shows the shapes of this moment. Returns those that also need a dome. */
  update(time: number, anchorOf: (actor: number) => { position: Vector3; facing: number } | undefined, showsPlayerSkills: boolean): GroundShape[] {
    this.material.uniforms.time.value = time / 1000;
    const domes: GroundShape[] = [];
    let count = 0;
    for (let index = indexAt(this.times, time); index >= 0 && this.times[index] >= time - this.maxDuration && count < MAX_SHAPES; index--) {
      const shape = this.shapes[index];
      if (time > shape.end || (shape.isPlayerSkill && !showsPlayerSkills)) continue;
      const anchor = shape.anchor >= 0 ? anchorOf(shape.anchor) : undefined;
      if (shape.anchor >= 0 && !anchor) continue;
      if (shape.style === "dome") domes.push(shape);
      this.write(count++, shape, time, anchor, this.heights[index](time));
    }
    this.geometry.instanceCount = count;
    for (const attribute of [this.center, this.size, this.tint, this.look, this.fill]) attribute.needsUpdate = true;
    return domes;
  }

  private colorOf(name: string): Color {
    let color = this.colors.get(name);
    if (!color) this.colors.set(name, (color = new Color(name)));
    return color;
  }

  private write(index: number, shape: GroundShape, time: number, anchor: { position: Vector3; facing: number } | undefined, height: number): void {
    const [first, second = 0] = shape.size;
    const lift = LIFT + (index % 40) * 0.0012;
    if (anchor) this.center.setXYZ(index, anchor.position.x, anchor.position.y + lift, anchor.position.z);
    else this.center.setXYZ(index, shape.point[0] * METERS, height + lift, -shape.point[1] * METERS);

    const isRound = shape.kind === "circle" || shape.kind === "pie";
    const progress = (time - shape.start) / Math.max(1, shape.end - shape.start);
    const radius = shape.startRadius === undefined ? first : shape.startRadius + (first - shape.startRadius) * Math.min(1, progress);
    const outer = (shape.kind === "rectangle" ? first / 2 : isRound ? radius : second) * METERS;
    const halfHeight = shape.kind === "rectangle" ? (second / 2) * METERS : outer;
    const inner = shape.kind === "doughnut" ? first * METERS : shape.kind === "circle" ? second * METERS : 0;
    this.size.setXYZW(index, outer, halfHeight, inner, shape.kind === "pie" ? (second * Math.PI) / 360 : 0);

    const color = this.colorOf(shape.color);
    const fade = Math.min(1, (time - shape.start) / FADE + 0.15, (shape.end - time) / FADE);
    this.tint.setXYZW(index, color.r, color.g, color.b, Math.max(0, fade));
    const rotation = shape.rotation === "facing" ? (anchor?.facing ?? 0) : shape.rotation;
    this.look.setXYZW(index, KINDS[shape.kind], STYLES[shape.style ?? "default"], shape.isGrowing ? progress : -1, rotation);
    this.fill.setX(index, shape.isOutline ? 0.07 : 0.07 + shape.opacity * 0.42);
  }
}
