/* Keep Construct, Xera, and the White Mantle */
import { ball, boulder, cone, join, ring, rod, shard } from "../../figure/geometry.ts";
import { glowing, rough, smooth } from "../creature.ts";
import { colors, type Look, type LookTable } from "../look.ts";
import { around, floating, Sculpture, turning, type Limb } from "../sculpture.ts";
import { keepConstruct } from "./keep-construct.ts";
import { XERA, XERA_MOVES } from "./xera-human.ts";

/** A large ball of white light in a violet shell, with rings that turn around it. It is pushed into the rifts, so it has to be seen from far away. */
function constructCore(scale: number): Sculpture {
  const [light, shell, violet, stone] = [glowing(0xfff0fa, 1.7), smooth(0x6a18c0, { emissive: 0x8a20e8, emissiveIntensity: 0.9, opacity: 0.55, depthWrite: false }), glowing(0xb23cff, 1.4), rough(0x3a2340)];
  /** A band around the ball, tilted, so that turning it makes it wobble */
  const band = (radius: number, tilt: number, speed: number): Limb => ({ motion: turning(speed), shapes: [[violet, ring(radius, 0.035).rotateX(Math.PI / 2).rotateZ(tilt)]] });
  return new Sculpture({
    height: 2.4,
    limbs: [{
      at: [0, 1.1, 0], motion: floating(1, 0.07), shapes: [],
      limbs: [
        { motion: turning(0.5), shapes: [[light, ball(0.46, 3)]] },
        { shapes: [[shell, ball(0.66, 3)]] },
        band(0.8, 0.5, 1.9), band(0.88, -0.75, -1.4), band(0.96, 1.35, 1.1),
        /* splinters of the construct that circle around it */
        { motion: turning(-0.9), shapes: [[stone, ...around(7, (angle, index) => shard(0.11, 0.38, 0.09).rotateZ(0.5).translate(1.18, Math.sin(index * 2.1) * 0.32, 0).rotateY(angle))]] },
      ],
      flames: [{ at: [0, -0.85, 0], width: 1.9, height: 2.6, colors: [0x9a4dff, 0xffe6fb], opacity: 0.55, speed: 0.7 }],
    }],
  }, scale);
}

/** A swirl of ley energy that opens in the floor, with broken stones around it that point to its middle. The core has to go through it. */
function leyRift(scale: number): Sculpture {
  const [light, pale, hole, stone] = [glowing(0xc054ff, 1.5), glowing(0xf4d8ff, 1.6), smooth(0x14041f, { emissive: 0x2a0650, emissiveIntensity: 0.8 }), rough(0x35243f)];
  /** Arms that wind to the middle */
  const arms = (count: number, radius: number, width: number, height: number) => around(count, (angle) => join(
    ring(radius * 0.5, width, Math.PI).rotateX(Math.PI / 2).translate(radius * 0.5, height, 0),
    ring(radius * 0.32, width * 0.7, Math.PI * 0.8).rotateX(Math.PI / 2).rotateY(Math.PI).translate(radius * 0.32, height, 0),
  ).rotateY(angle));
  /** Small pieces that rise out of it and start again */
  const rising = (index: number): Limb => ({
    motion: (part, { time }) => {
      const share = (time * 0.35 + index / 6) % 1;
      part.position.set(Math.cos(index * 2.4 + time) * 0.5 * (1 - share), share * 2.8, Math.sin(index * 2.4 + time) * 0.5 * (1 - share));
      part.scale.setScalar(1 - share);
    },
    shapes: [[pale, shard(0.09, 0.28, 0.08)]],
  });
  return new Sculpture({
    height: 2.6,
    limbs: [
      { shapes: [[hole, rod(1.05, 1.05, 0.04, 40).translate(0, 0.03, 0)]] },
      { motion: turning(1.8), shapes: [[light, ...arms(4, 1.0, 0.045, 0.08), ring(1.08, 0.05).rotateX(Math.PI / 2).translate(0, 0.08, 0)]] },
      { motion: turning(-2.6), shapes: [[pale, ...arms(3, 0.62, 0.03, 0.11), ball(0.16).scale(1, 0.6, 1).translate(0, 0.12, 0)]] },
      { shapes: [
        [stone, ...around(5, (angle, index) => join(shard(0.16, 0.85 + (index % 2) * 0.3, 0.13).rotateZ(0.55).translate(1.38, 0.3, 0), shard(0.1, 0.42, 0.09).rotateZ(0.2).translate(1.52, 0.16, 0.24)).rotateY(angle))],
        [light, ...around(5, (angle, index) => shard(0.045, 0.3 + (index % 2) * 0.1, 0.04).rotateZ(0.55).translate(1.14, 0.69 + (index % 2) * 0.1, 0).rotateY(angle))],
      ], flames: [{ at: [0, 0, 0], width: 1.8, height: 4.2, colors: [0xd86bff, 0x5a2aff], opacity: 0.55, speed: 0.9 }, { at: [0, 0, 0], width: 0.8, height: 3, colors: [0xffe6ff, 0xb060ff], opacity: 0.65, speed: 1.4 }] },
      ...Array.from({ length: 6 }, (_, index) => rising(index)),
    ],
  }, scale);
}

const WHITE_MANTLE: Look = { outfit: "Guardian", ...colors(0xb9b2a0, 0x4a443a, 0xffd27a), weapons: ["Sword", "Shield"] };

/** A crystal of red magic that grows out of the ground */
export function bloodstone(scale: number): Sculpture {
  const [rock, light] = [rough(0x3c2630), glowing(0xff2a5c, 1.3)];
  return new Sculpture({
    height: 1.7,
    limbs: [{ shapes: [
      [light, cone(0.24, 1.5, 5).translate(0, 0.85, 0), ...around(5, (angle, index) => cone(0.13, 0.7 + (index % 3) * 0.2, 5).translate(0, 0.35, 0).rotateZ(-0.5).translate(0.16, 0.08, 0).rotateY(angle))],
      [rock, boulder(0.95, 0.4, 0.9, 77).translate(0, 0.08, 0)],
    ] }],
  }, scale);
}

/** The shard in the middle of a tower of Xera: a clump of red crystals with a tall spike of magenta light out of it */
export function bloodstoneShard(scale: number): Sculpture {
  const [rock, red, core] = [rough(0x2a1a22), glowing(0xa8102e, 0.9), glowing(0xff3aa8, 1.6)];
  const beam = smooth(0xff1e8c, { emissive: 0xff1e8c, emissiveIntensity: 1.2, opacity: 0.55 });
  const crystal = (radius: number, height: number) => cone(radius, height, 5).translate(0, height / 2, 0);
  return new Sculpture({
    height: 2.6,
    limbs: [{
      shapes: [
        [rock, boulder(1, 0.3, 0.95, 77).translate(0, 0.06, 0)],
        [red, crystal(0.3, 1.2), ...around(7, (angle, index) => crystal(0.16, 0.6 + (index % 3) * 0.25).rotateZ(-0.6).translate(0.22, 0.05, 0).rotateY(angle))],
        [core, crystal(0.14, 1.7)],
        [beam, crystal(0.34, 4.6).translate(0, 0.3, 0)],
      ],
      flames: [{ at: [0, 0.6, 0], width: 1.1, height: 3.4, colors: [0xff7ad0, 0xd0145a], opacity: 0.55, speed: 1.2 }],
    }],
  }, scale);
}

export const STRONGHOLD: LookTable = [
  [[16235], { build: keepConstruct, scale: 2.9 }],
  [[16261], { build: constructCore, scale: 1.7 }],
  [[16277], { build: leyRift, scale: 1.5 }],
  [[16249], { outfit: "Mesmer", ...colors(0xe6defa, 0x9f92c8, 0xffffff), weapons: ["", ""], opacity: 0.45 }],
  [[16228, 16236, 16244, 16248, 16264, 16274, 16278, 16282], { outfit: "Elementalist", ...colors(0xfff4e2, 0xd9c8c0, 0xffffff), weapons: ["Greatsword", ""], opacity: 0.65, scale: 1.8 }],
  [[16257], { outfit: "Mesmer", ...colors(0xff4a4a, 0xa01c28, 0xff8a7a), weapons: ["Sword", ""], opacity: 0.6 }],
  [[16259], { outfit: "Mesmer", ...colors(0xffffff, 0xcfc8d8, 0xffffff), weapons: ["Sword", ""], opacity: 0.6 }],
  [[16237], { costume: XERA, weapons: ["", ""], opacity: 0.6 }],
  [[16289], { costume: XERA, weapons: ["", ""], scale: 1 }],
  [[16246, 16286], { costume: XERA, weapons: ["", ""], scale: 1.6, moves: XERA_MOVES }],
  [[16232], { kind: "orb", ...colors(0xffc8f4, 0xc86ad0, 0xff9cf0), scale: 0.9 }],
  [[16253, 16241, 16234], { ...WHITE_MANTLE, weapons: ["Hammer", ""], scale: 1.4 }],
  [[16220, 16265, 16281, 16272, 16288, 16240, 16287, 16221, 16251, 16283, 16226, 16238], WHITE_MANTLE],
  [[16222], { kind: "beast", ...colors(0x4a4038, 0x201b17, 0xff9a4a), scale: 1.2 }],
  [[16247], { kind: "ghost", ...colors(0x8a8478, 0x3a3630, 0xff6aa0) }],
];
