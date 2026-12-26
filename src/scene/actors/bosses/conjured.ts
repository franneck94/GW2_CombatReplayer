/* What the Conjured Amalgamate calls, and the scepters around it */
import type { BufferGeometry, MeshStandardMaterial } from "three";
import { ball, bowl, plate, ring, rod, tube } from "../../figure/geometry.ts";
import { glowing, rough } from "../creature.ts";
import { around, floating, Sculpture } from "../sculpture.ts";

/** The scepters around the platform, which the players use against it */
export function scepter(scale: number): Sculpture {
  const [gold, light] = [rough(0xb08a3a, { metalness: 0.6, roughness: 0.4 }), glowing(0xffb03a, 1.4)];
  return new Sculpture({
    height: 2.1,
    limbs: [
      { shapes: [[gold, rod(0.5, 0.36, 0.16, 8).translate(0, 0.08, 0), rod(0.3, 0.2, 0.2, 8).translate(0, 0.24, 0)]] },
      { at: [0, 1.25, 0], motion: floating(0, 0.07), shapes: [[gold, rod(0.03, 0.045, 1.3, 8), bowl(0.13).rotateX(Math.PI).translate(0, 0.72, 0), ...around(4, (angle) => tube([[0.05, 0.6, 0], [0.2, 0.78, 0], [0.13, 1, 0], [0.02, 1.08, 0]], [0.03, 0.03, 0.025, 0.004], 5).rotateY(angle))], [light, ball(0.11, 1).translate(0, 0.82, 0)]] },
    ],
  }, scale);
}

/** A great sword with its point up, from -0.95 to 1.1, and its materials */
export function greatsword(): [MeshStandardMaterial, ...BufferGeometry[]][] {
  const [gold, blade, light] = [rough(0xb8923c, { metalness: 0.6, roughness: 0.4 }), rough(0xd8c48a, { metalness: 0.7, roughness: 0.3 }), glowing(0xffb84a, 1.3)];
  return [
    [blade, plate([[-0.13, -0.3], [0.13, -0.3], [0.17, 0.2], [0.12, 0.7], [0, 1.1], [-0.12, 0.7], [-0.17, 0.2]], 0.04)],
    [gold, plate([[-0.42, -0.24], [-0.1, -0.34], [0.1, -0.34], [0.42, -0.24], [0.2, -0.46], [-0.2, -0.46]], 0.07), rod(0.035, 0.035, 0.5, 8).translate(0, -0.66, 0), ball(0.075).translate(0, -0.95, 0), plate([[-0.035, -0.3], [0.035, -0.3], [0.02, 0.7], [-0.02, 0.7]], 0.075)],
    [light, ball(0.07).scale(1, 1, 0.9).translate(0, -0.38, 0.05)],
  ];
}

/** A sword that fights without anybody holding it */
export function conjuredSword(scale: number): Sculpture {
  return new Sculpture({
    height: 2.4,
    limbs: [{ at: [0, 1.5, 0], motion: (part, { time, strike }) => { part.position.y = Math.sin(time * 1.6) * 0.08; part.rotation.x = 0.35 + strike * 1.5; }, shapes: greatsword() }],
  }, scale);
}

/** Round, with a deep notch at one side */
export function conjuredShield(scale: number): Sculpture {
  const [gold, dark, light] = [rough(0xa07a34, { metalness: 0.6, roughness: 0.42 }), rough(0x4a3c22, { metalness: 0.4 }), glowing(0x4aa8ff, 1.2)];
  const disc = (radius: number, notch: number): [number, number][] => [[0.08, 0], ...Array.from({ length: 23 }, (_, index): [number, number] => { const angle = notch + (index / 22) * (Math.PI * 2 - notch * 2); return [Math.cos(angle) * radius, Math.sin(angle) * radius]; })];
  return new Sculpture({
    height: 1.9,
    limbs: [{ at: [0, 1.05, 0], motion: (part, { time }) => { part.position.y = Math.sin(time * 1.4) * 0.06; part.rotation.y = Math.sin(time * 0.7) * 0.2; }, shapes: [[gold, plate(disc(0.82, 0.32), 0.08), ring(0.78, 0.045, Math.PI * 1.8).rotateZ(Math.PI * 0.1).translate(0, 0, 0.08)], [dark, plate(disc(0.62, 0.4), 0.05).translate(0, 0, 0.09), plate(disc(0.36, 0.5), 0.05).translate(0, 0, 0.13)], [light, ...around(9, (angle) => ball(0.035).translate(Math.cos(angle + 0.35) * 0.71, Math.sin(angle + 0.35) * 0.71, 0.1))]] }],
  }, scale);
}
