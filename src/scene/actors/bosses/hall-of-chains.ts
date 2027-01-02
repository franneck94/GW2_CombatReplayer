/* Soulless Horror, the statues of Grenth, Dhuum, and all the undead with them */
import { CatmullRomCurve3, Quaternion, Vector3, type BufferGeometry } from "three";
import { ball, bowl, box, cone, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { glowing, rough, smooth } from "../creature.ts";
import type { LookTable, Move } from "../look.ts";
import { all, around, both, floating, nodding, Sculpture, stepping, striking, turning, waving, type Limb } from "../sculpture.ts";
import { brokenKing } from "./broken-king.ts";
import { DHUUM } from "./dhuum.ts";
import { SOULLESS_HORROR } from "./soulless-horror.ts";
import { burningWall, deathling, enervator, HOLLOWED, reaper, skeleton, tormentedDead } from "./undead.ts";

/** Slice, Vortex Slash, Corrupt the Living, both sets of Quad Slash, Death Bloom and Howling Death */
const HORROR_MOVES: Record<number, Move> = {
  48642: { swings: 0.7 },
  47327: { turns: 2, during: [0.1, 1] },
  48327: { turns: 3, during: [0.35, 1], rises: 0.15 },
  48363: { turns: 1, bends: 0.45, during: [0.2, 0.9] },
  47915: { turns: 1, bends: 0.45, during: [0.2, 0.9] },
  48500: { turns: 1, rises: 0.7, bends: 0.5 },
  48662: { rises: 0.3, trembles: true, upper: "Spell_Simple_Idle_Loop" },
};

/** A heavy minion with a horn on its nose, made of raw flesh. It walks bent over. */
export const fleshGolem = (flesh: number, bone: number, glow?: number) => (scale: number) => {
  const [skin, horn, dark] = [rough(flesh, glow === undefined ? {} : { emissive: glow, emissiveIntensity: 0.07 }), rough(bone), smooth(0x1a0d0c)];
  const arms = both((side): Limb => ({
    at: [side * 0.36, 1.56, 0.12], motion: striking(side, 1.5),
    shapes: [
      [skin, ball(0.2, 1), tube([[0, 0, 0], [side * 0.2, -0.38, -0.08], [side * 0.24, -0.62, 0.06], [side * 0.22, -1, 0.24]], [0.16, 0.12, 0.17, 0.09], 8)],
      [horn, ...[-0.55, -0.7, -0.85].map((y) => cone(0.05, 0.26, 4).rotateZ(-side * 1.9).translate(side * 0.38, y, 0.08)), ...[-0.08, 0, 0.08].map((x) => cone(0.03, 0.26, 4).rotateX(Math.PI - 0.35).translate(side * 0.22 + x, -1.14, 0.3))],
    ],
  }));
  const legs = both((side): Limb => ({
    at: [side * 0.2, 0.92, -0.12], motion: stepping(side > 0 ? 0 : 1, 0.55),
    shapes: [[skin, tube([[0, 0, 0], [side * 0.08, -0.36, 0.24], [side * 0.08, -0.66, -0.06], [side * 0.08, -0.88, 0.06]], [0.18, 0.14, 0.08, 0.08], 8)], [horn, ...[-0.05, 0.05].map((x) => cone(0.04, 0.2, 4).rotateX(Math.PI / 2).translate(side * 0.08 + x, -0.88, 0.18))]],
  }));
  return new Sculpture({
    height: 2.05,
    limbs: [
      { shapes: [[skin, tube([[0, 0.88, -0.24], [0, 1.18, -0.24], [0, 1.6, 0], [0, 1.68, 0.34]], [0.19, 0.27, 0.36, 0.19], 10)], [horn, ...[0, 1, 2, 3].map((index) => ring(0.3 - Math.abs(index - 1.4) * 0.05, 0.03, Math.PI).rotateX(-0.9 + index * 0.35).translate(0, 1.72 - index * 0.17, 0.06 - index * 0.13))]] },
      ...arms, ...legs,
      {
        at: [0, 1.66, 0.46], motion: nodding(0.4),
        shapes: [
          [skin, tube([[0, 0.02, -0.12], [0, 0.03, 0.12], [0, -0.08, 0.34]], [0.18, 0.18, 0.1], 8), box(0.13, 0.05, 0.26).rotateX(0.35).translate(0, -0.2, 0.2), ...both((side) => cone(0.05, 0.2, 4).rotateX(-0.9).rotateZ(-side * 0.4).translate(side * 0.12, 0.2, -0.06))],
          [horn, tube([[0, 0, 0.3], [0, 0.08, 0.52], [0, 0.3, 0.72]], [0.09, 0.07, 0.004], 7), ...[-0.05, 0, 0.05].map((x) => cone(0.014, 0.07, 4).translate(x, -0.14, 0.32))],
          [dark, ...both((side) => ball(0.026).translate(side * 0.12, 0.07, 0.2))],
        ],
      },
    ],
  }, scale);
};

/** A worm out of the ground, in meters of the game's model: it bends over like a hook, with ribs of bone and a spined back */
function fleshWurm(scale: number): Sculpture {
  const [flesh, bone, gum, ember] = [rough(0x33211f, { roughness: 0.7 }, { contrast: 1, layers: { color: 0x4a2a2e, size: 0.16 } }), rough(0x9a8a70), rough(0x6a1f1c, { roughness: 0.5 }), glowing(0xff7a1e, 1.3)];
  const points: [number, number, number][] = [[0, -0.5, 0.1], [0, 0.7, -0.45], [0, 1.8, -0.6], [0, 2.8, -1.5], [0, 4, -2], [0, 5.1, -1.35], [0, 5.15, -0.2], [0, 4.3, 0.75], [0, 3.2, 1.4]];
  const widths = [1.05, 0.85, 0.85, 0.8, 0.75, 0.75, 0.7, 0.6, 0.45];
  const spine = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const ribs = Array.from({ length: 17 }, (_, index) => {
    const part = 0.05 + index * 0.056;
    const [place, forward] = [spine.getPoint(part), spine.getTangent(part)];
    const at = Math.min(widths.length - 2, Math.floor(part * (widths.length - 1)));
    const wide = widths[at] + (widths[at + 1] - widths[at]) * (part * (widths.length - 1) - at);
    /* the outer side of the hook */
    return { place, forward, wide, back: new Vector3(0, forward.z, -forward.y).normalize() };
  });
  const toward = (shape: BufferGeometry, from: Vector3, direction: Vector3, place: Vector3) => shape.applyQuaternion(new Quaternion().setFromUnitVectors(from, direction)).translate(place.x, place.y, place.z);
  return new Sculpture({
    height: 6,
    limbs: [{
      motion: all(waving("x", 0.07, 0.9), waving("z", 0.05, 0.7), (part, { strike }) => void (part.rotation.x += strike * 0.3)),
      shapes: [
        [flesh, tube(points, widths, 11)],
        [bone, ...ribs.map(({ place, forward, wide }) => toward(ring(wide * 0.98, 0.09), new Vector3(0, 0, 1), forward, place)), ...ribs.slice(3).flatMap(({ place, wide, back }) => [-0.6, 0, 0.6].map((side) => {
          const out = back.clone().add(new Vector3(side, 0, 0)).normalize();
          return toward(cone(0.11, side === 0 ? 0.85 : 0.55, 5), new Vector3(0, 1, 0), out, place.clone().addScaledVector(out, wide + 0.2));
        }))],
        [ember, ring(1.15, 0.07).rotateX(Math.PI / 2).translate(0, 0.05, 0.05)],
      ],
      limbs: [
        {
          at: [0, 3.2, 1.4], motion: nodding(0.3),
          shapes: [
            [flesh, ball(0.5, 2).scale(1, 1.15, 0.95), tube([[0, -0.2, 0.1], [0, -0.75, 0.6], [0, -1.2, 1]], [0.32, 0.16, 0.02], 7)],
            [gum, ball(0.34, 2).scale(1, 1, 0.6).translate(0, -0.35, 0.28)],
            [bone, ...around(8, (angle) => cone(0.06, 0.4, 4).rotateX(2.4).translate(0, 0.42, 0.42).rotateZ(angle).translate(0, -0.3, 0.05))],
          ],
        },
        ...both((side): Limb => ({
          at: [side * 0.6, 3.6, 0.15], motion: waving("z", 0.1, 1.3 + side * 0.1),
          shapes: [
            [flesh, tube([[0, 0, 0], [side * 0.55, -0.45, 0.2], [side * 0.9, -1, 0.35], [side * 0.92, -1.55, 0.5]], [0.24, 0.19, 0.17, 0.08], 7)],
            [bone, cone(0.12, 0.7, 5).rotateX(Math.PI).rotateZ(-side * 0.35).translate(side * 0.8, -1.8, 0.55), ...[0, 1, 2].map((claw) => cone(0.07, 0.4, 4).rotateZ(-side * (1.2 + claw * 0.4)).translate(side * (1.05 - claw * 0.05), -0.75 - claw * 0.3, 0.3 + claw * 0.08))],
          ],
        })),
      ],
    }],
  }, scale);
}

/** Turns in the air above the place that it cuts */
function spinningScythe(scale: number): Sculpture {
  const [wood, light] = [rough(0x3a2c28), glowing(0xff3a48, 1.6)];
  return new Sculpture({ height: 1.6, limbs: [{ at: [0, 1, 0], motion: turning(14), shapes: [[wood, rod(0.03, 0.03, 1.5, 6).rotateZ(Math.PI / 2)], [light, plate([[0, 0], [0.12, 0.05], [0.42, -0.12], [0.62, -0.42], [0.3, -0.16], [0, -0.1]], 0.02).rotateX(Math.PI / 2).translate(0.7, 0, 0)]] }] }, scale);
}

/** One of the eyes: a large eyeball on a black tentacle */
function eye(scale: number): Sculpture {
  const [white, skin, iris, pupil] = [smooth(0xc8d8c8, { roughness: 0.3 }), rough(0x14241f), glowing(0x5aa8ff, 0.9), smooth(0x06080a)];
  return new Sculpture({
    height: 2.3, motion: floating(0, 0.06),
    limbs: [
      { at: [0, 1.1, 0], motion: waving("x", 0.16, 1.3), shapes: [[skin, tube([[0, 0.3, 0], [0, -0.1, -0.06], [0.05, -0.55, 0.05], [0, -0.9, 0.24]], [0.3, 0.2, 0.13, 0.01], 8)]] },
      ...both((side): Limb => ({ at: [side * 0.2, 1.2, 0], motion: striking(side, 1), shapes: [[skin, tube([[0, 0, 0], [side * 0.36, -0.08, 0], [side * 0.46, -0.46, 0.2]], [0.08, 0.06, 0.03]), ...[-0.05, 0.05].map((x) => cone(0.02, 0.16, 4).rotateX(Math.PI).translate(side * 0.46 + x, -0.52, 0.22))]] })),
      { at: [0, 1.8, 0], motion: nodding(0.15), shapes: [[white, ball(0.46, 3)], [iris, rod(0.2, 0.2, 0.04, 16).rotateX(Math.PI / 2).translate(0, 0, 0.43)], [pupil, ball(0.12, 1).scale(1.3, 0.7, 0.4).translate(0, 0, 0.46)], [skin, bowl(0.5, Math.PI * 0.34).rotateX(Math.PI)]] },
    ],
  }, scale);
}

/** A fat ogre with a second mouth in its belly */
function eaterOfSouls(scale: number): Sculpture {
  const [skin, bone, cloth, light] = [rough(0x3c5360), rough(0x2a3036), smooth(0x5a4a2c), glowing(0x3a9aff, 1.6)];
  const arms = both((side): Limb => ({ at: [side * 0.5, 1.5, 0], motion: striking(side, 1.2), shapes: [[skin, tube([[0, 0, 0], [side * 0.2, -0.36, 0.04], [side * 0.2, -0.8, 0.14]], [0.22, 0.17, 0.13], 8)], [bone, ...[0, 1, 2].map((index) => cone(0.06, 0.4, 4).rotateZ(-side * (0.3 + index * 0.5)).translate(side * (0.02 + index * 0.1), 0.24 - index * 0.06, 0)), ring(0.17, 0.03).rotateX(Math.PI / 2).translate(side * 0.2, -0.6, 0.1)], [light, ...[-0.1, 0, 0.1].map((x) => cone(0.05, 0.24, 5).rotateX(Math.PI - 0.2).translate(side * 0.2 + x, -0.98, 0.18))]] }));
  const legs = both((side): Limb => ({ at: [side * 0.26, 0.66, 0], motion: stepping(side > 0 ? 0 : 1, 0.4), shapes: [[skin, tube([[0, 0.05, 0], [side * 0.04, -0.3, 0.05], [side * 0.04, -0.62, 0]], [0.24, 0.17, 0.15], 8), ball(0.16, 1).scale(1, 0.5, 1.4).translate(side * 0.04, -0.6, 0.08)]] }));
  return new Sculpture({
    height: 2.1,
    limbs: [
      { shapes: [[skin, ball(0.6, 2).scale(1.05, 1, 0.9).translate(0, 1.12, 0.02), ball(0.42, 1).scale(1.2, 0.7, 0.8).translate(0, 1.56, 0)], [cloth, turned([[0.5, 0.52], [0.52, 0.72]], 12)], [light, ball(0.36, 1).scale(1.05, 0.6, 0.4).translate(0, 1.16, 0.46)], [bone, ...[-0.28, -0.14, 0, 0.14, 0.28].flatMap((x) => [cone(0.04, 0.17, 4).rotateX(Math.PI).translate(x, 1.32 - Math.abs(x) * 0.3, 0.58), cone(0.04, 0.14, 4).translate(x, 1 + Math.abs(x) * 0.3, 0.58)])]] },
      ...arms, ...legs,
      { at: [0, 1.88, 0.1], motion: nodding(0.2), shapes: [[skin, ball(0.17, 1)], [light, ...both((side) => ball(0.025).translate(side * 0.06, 0.03, 0.15))]] },
    ],
  }, scale);
}

/** Death Mark: he sinks into the ground with his scythe, deep enough for its blade, and comes out again */
const DHUUM_MOVES: Record<number, Move> = {
  /* Scythe Swing: he draws back and sweeps to the other side, and passes the front as it hits, 1.4 of its 3 seconds in */
  47123: { upper: "Pistol_Idle_Loop", during: [0, 0.93], swings: 2, bends: 0.25 },
  48176: { sinks: 2.7, upper: "Pistol_Idle_Loop" },
};

export const HALL_OF_CHAINS: LookTable = [
  [[19767, 19481], { costume: SOULLESS_HORROR, weapons: ["Mace", ""], moves: HORROR_MOVES, scale: 2 }],
  [[19422], { build: tormentedDead, scale: 1.5 }],
  [[19464], { build: fleshWurm, scale: 1 }],
  [[19396], { build: spinningScythe, scale: 1.3 }],
  [[19474], { build: burningWall(7.6, 2.6), scale: 1 }],
  [[19691], { build: brokenKing, scale: 1 }],
  [[19536], { build: eaterOfSouls, scale: 2.3 }],
  [[19651, 19844], { build: eye, scale: 1.9 }],
  /* he is a giant, and fills his throne before he stands up */
  [[19450], { costume: DHUUM, weapons: ["Soulscythe", ""], moves: DHUUM_MOVES, scale: 6 }],
  [[19628], { costume: DHUUM, weapons: ["", ""], scale: 3.4, opacity: 0.55 }],
  /* 5.85 m to the tips of the crown, as in the game */
  [[19831], { build: reaper, scale: 2.65 }],
  [[19681], { build: skeleton, scale: 1.9 }],
  [[19807], { build: tormentedDead, scale: 1.3 }],
  [[19759], { build: deathling, scale: 1.2 }],
  /* at the River of Souls */
  [[19828], { costume: SOULLESS_HORROR, weapons: ["", ""], scale: 1.15 }],
  [[19461, 19692, 19400], { build: skeleton, scale: 1.05 }],
  [[19399, 19656], { costume: HOLLOWED, weapons: ["", ""], scale: 1.35 }],
  [[19863], { build: enervator, scale: 1.7 }],
  [[19829], { build: burningWall(4.6, 1.8), scale: 1 }],
];
