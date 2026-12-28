import { arm, flipped, hand, leg, MAN, shoe, torso, WOMAN, type Build } from "./src/scene/figure/anatomy.ts";
import { headOf } from "./src/scene/figure/face.ts";
import { MeshStandardMaterial, DoubleSide } from "three";
const m = (c: number) => () => new MeshStandardMaterial({ color: c, roughness: 0.6, side: DoubleSide });
const make = (b: Build, heel: number, face: any) => { const both = (list: () => any[]) => list().flatMap((g) => [g, flipped(g)]).map((g) => ({ build: () => g, material: m(0xc89a80) }));
  return [{ build: () => torso(b, { from: 0.8, to: 1.6 }), material: m(0xc89a80) }, ...headOf(face), ...both(() => [arm(b, { from: b === MAN ? 0.14 : 0.15, to: 0.745 }), leg(b, { from: 0.08, to: 0.99 }), ...hand(b), ...shoe({ heel })])]; };
export const bodies = { woman: make(WOMAN, 0.04, { skin: 0xd2a08a, lips: 0xb04a48, iris: 0x5a7890, irisLight: 0xa0c0d0, brows: 0x4a1a14, makeUp: [0x5a2a28, 0.5], ears: true }), man: make(MAN, 0.01, { skin: 0xc89a80, lips: 0x9a5a4c, iris: 0x8a5a20, irisLight: 0xe0a040, brows: 0x1a1210, male: 1, ears: true }) };
