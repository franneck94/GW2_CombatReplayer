/* Huge fish that turned to stone when the sea did. They lie between the islands of the Silent Surf. */
import { Color, DoubleSide, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import { join, surface } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { JADE_FISH } from "../jade-sea.ts";
import { createCloudNoise } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, repeat, still, UP } from "./tools.ts";

export interface Koi {
  kind: "koi";
  /** Of the middle of their bodies below the platform, in meters */
  depth: number;
}

type Skin = (part: number, turn: number) => Color;

const [CREAM, BLACK, RED] = [new Color(0xb8ab92), new Color(0x12100f), new Color(0x8a2a20)];
const [SLATE, BELLY] = [new Color(0x38343a), new Color(0x6a6468)];

/** With the length 1. The head is at +z, and the body bends to one side. */
function fish(skin: Skin, bend: number): BufferGeometry {
  const spine = (part: number) => new Vector3(Math.sin(part * Math.PI) * bend, 0, 0.5 - part);
  const thick = (part: number) => Math.max(part < 0.5 ? 0 : 0.022, 0.145 * Math.sin(Math.min(1, part * 1.05 + 0.06) * Math.PI) ** 0.62 * (1 - part * 0.42));
  const body = surface(24, 40, (u, v) => {
    const [turn, radius, middle] = [u * Math.PI * 2, thick(v), spine(v)];
    return [[middle.x + Math.cos(turn) * radius * 0.86, middle.y + Math.sin(turn) * radius * 1.12, middle.z], skin(v, u)];
  });
  /** Rays that get wider to the outside, striped in black and white */
  const fin = (start: Vector3, along: Vector3, out: Vector3, rays: number) => surface(rays * 2, 6, (u, v) => {
    const ragged = 1 - 0.2 * ((Math.round(u * rays * 2) % 2) * v);
    const place = start.clone().addScaledVector(along, u * (1 + v * 0.35)).addScaledVector(out, v * ragged * (0.6 + 0.4 * Math.sin(u * Math.PI)));
    return [place.toArray() as [number, number, number], (Math.round(u * rays * 2) % 2 ? BLACK : CREAM).clone().lerp(BLACK, v * 0.55)];
  });
  const tail = spine(0.94);
  return join(
    body,
    fin(spine(0.28).setY(0.13), new Vector3(0, -0.03, -0.42), new Vector3(0.03, 0.13, -0.09), 11),
    fin(tail.clone().setY(-0.02), new Vector3(0, 0.05, -0.02), new Vector3(0.05, 0.2, -0.26), 7), fin(tail.clone().setY(0.02), new Vector3(0, -0.05, -0.02), new Vector3(-0.03, -0.2, -0.26), 7),
    ...[-1, 1].map((side) => fin(spine(0.26).add(new Vector3(side * 0.1, -0.06, 0)), new Vector3(0, 0, -0.09), new Vector3(side * 0.24, -0.05, -0.1), 6)),
  );
}

export function buildKoi({ depth }: Koi, site: Site): Parts {
  const spots = createCloudNoise(77, 5, 3);
  const pale: Skin = (part, turn) => {
    const dark = spots(turn, part * 0.7);
    /* black stripes down from the back, and red around the mouth */
    const color = CREAM.clone().lerp(BLACK, Math.min(1, Math.max(0, (dark - 0.52) * 9)));
    return part < 0.07 ? color.lerp(RED, 0.75) : color.multiplyScalar(0.8 + 0.3 * Math.sin(turn * Math.PI * 2));
  };
  const slate: Skin = (part, turn) => SLATE.clone().lerp(BELLY, Math.max(0, -Math.sin(turn * Math.PI * 2)) * 0.9).lerp(RED, part < 0.03 ? 0.7 : 0);
  const skin = clearView(addRelief(new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: DoubleSide }), { contrast: 0.5 }), site.center);
  const own = (isDark: boolean) => JADE_FISH.filter((one) => (one.isDark ?? false) === isDark).map(({ x, y, length, angle }, index) => {
    const turn = new Quaternion().setFromAxisAngle(UP, Math.PI / 2 - (angle * Math.PI) / 180).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.5 + (index % 3) * 0.3)).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.16));
    const size = length * METERS;
    return new Matrix4().compose(new Vector3(x * METERS, site.floor - depth, -y * METERS), turn, new Vector3(size, size, size));
  });
  return still(repeat(fish(pale, 0.13), skin, own(false), true), repeat(fish(slate, -0.06), skin, own(true), true));
}
