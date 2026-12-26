/* What stands in the circle of a portal: an upright oval of light that turns, small while the portal waits for its exit */
import { Color, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial } from "three";
import type { GroundShape } from "../../replay/model.ts";
import { METERS } from "../space.ts";

const MAX_PORTALS = 32;
/** Half of the width and of the height of an open one, in meters */
const HALF_WIDTH = 0.8;
const HALF_HEIGHT = 1.25;
const WAITING_SIZE = 0.6;
const FADE = 250;

const VERTEX = /* glsl */ `
  attribute vec3 foot;
  attribute vec4 tint;      /* color, and how far it is faded in */
  attribute float open;
  varying vec2 vPlace;
  varying vec4 vTint;
  varying float vOpen;
  void main() {
    vTint = tint;
    vOpen = open;
    vPlace = position.xy;
    float size = mix(${WAITING_SIZE}, 1.0, open);
    /* it turns to the camera, but stays upright */
    vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
    vec3 place = foot + right * position.x * ${HALF_WIDTH} * size + vec3(0.0, (position.y + 1.05) * ${HALF_HEIGHT} * size, 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vPlace;
  varying vec4 vTint;
  varying float vOpen;
  void main() {
    float away = length(vPlace);
    if (away > 1.0) discard;
    float turn = atan(vPlace.y, vPlace.x) + away * 5.0 - time * (1.0 + vOpen * 2.0);
    float arms = smoothstep(0.35, 1.0, sin(turn * 3.0) * 0.5 + 0.5) * smoothstep(0.85, 0.4, away);
    float rim = smoothstep(0.7, 0.86, away) * smoothstep(1.0, 0.93, away);
    float core = smoothstep(0.35, 0.0, away);
    vec3 color = mix(vTint.rgb * 0.2, vTint.rgb * 1.2, arms);
    color = mix(color, mix(vTint.rgb, vec3(1.0), 0.45) * 1.25, max(rim, core * vOpen * 0.8));
    float alpha = max(rim * 0.95, (0.4 + arms * 0.45 + core * 0.3) * smoothstep(1.0, 0.85, away));
    gl_FragColor = vec4(color, alpha * mix(0.6, 1.0, vOpen) * vTint.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class Portals {
  readonly mesh: Mesh;
  private readonly geometry = new InstancedBufferGeometry();
  private readonly foot = new InstancedBufferAttribute(new Float32Array(MAX_PORTALS * 3), 3);
  private readonly tint = new InstancedBufferAttribute(new Float32Array(MAX_PORTALS * 4), 4);
  private readonly open = new InstancedBufferAttribute(new Float32Array(MAX_PORTALS), 1);
  private readonly material = new ShaderMaterial({ uniforms: { time: { value: 0 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false });
  private readonly color = new Color();
  private readonly heights = new Map<GroundShape, (time: number) => number>();

  constructor(
    /** For something at a point of the game that starts at a time */
    private readonly groundAt: (point: [number, number, number], start: number) => (time: number) => number,
  ) {
    const plane = new PlaneGeometry(2, 2);
    this.geometry.index = plane.index;
    this.geometry.setAttribute("position", plane.attributes.position);
    for (const [name, attribute] of Object.entries({ foot: this.foot, tint: this.tint, open: this.open })) this.geometry.setAttribute(name, attribute);
    this.geometry.instanceCount = 0;
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }

  /** The circles of the portals that are there at this time */
  update(shapes: GroundShape[], time: number): void {
    this.material.uniforms.time.value = time / 1000;
    const count = Math.min(shapes.length, MAX_PORTALS);
    for (let index = 0; index < count; index++) {
      const shape = shapes[index];
      let height = this.heights.get(shape);
      if (!height) this.heights.set(shape, (height = this.groundAt(shape.point, shape.start)));
      this.foot.setXYZ(index, shape.point[0] * METERS, height(time), -shape.point[1] * METERS);
      this.color.set(shape.color);
      const fade = Math.min(1, (time - shape.start) / FADE, (shape.end - time) / FADE);
      this.tint.setXYZW(index, this.color.r, this.color.g, this.color.b, Math.max(0, fade));
      this.open.setX(index, shape.opacity > 0.5 ? 1 : 0);
    }
    this.geometry.instanceCount = count;
    for (const attribute of [this.foot, this.tint, this.open]) attribute.needsUpdate = true;
  }
}
