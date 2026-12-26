/* Keep Construct, Xera, and the White Mantle */
import { pair, skirt } from "../../figure/armor.ts";
import { ball, boulder, box, cone, crag, join, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { glowing, rough, smooth } from "../creature.ts";
import { colors, type Costume, type Look, type LookTable } from "../look.ts";
import { all, around, both, floating, nodding, Sculpture, stepping, striking, turning, type Limb, type Motion } from "../sculpture.ts";
import { belt, boots, cap, top, trousers } from "./clothes.ts";

const ease = (share: number) => share * share * (3 - 2 * share);
/** Back to where it belongs, before other motions add something */
const resting: Motion = (part) => {
  part.position.set(0, 0, 0);
  part.rotation.set(0, 0, 0);
};

/** While somebody plays with its core, the pieces hang around in the air. */
const falling = (x: number, y: number, z: number, lean: number): Motion => (part, { time, pose: { state } }) => {
  const isBroken = state?.name === "broken";
  const share = state ? ease(Math.min(1, state.since / (isBroken ? 0.7 : 1.4))) : 0;
  const away = isBroken ? share : state ? 1 - share : 0;
  part.position.set(x * away, part.position.y + (y + Math.sin(time * 0.8 + x * 5) * 0.06) * away, z * away);
  part.rotation.z += lean * away;
};

/** Pieces of broken statues that hang in the air around a core of crimson magic */
function keepConstruct(scale: number): Sculpture {
  const [stone, shade, core] = [rough(0x98a39c, {}, { contrast: 1.1 }), rough(0x5d4a36, {}, { contrast: 1.1 }), rough(0x6a0c14, { roughness: 0.3, metalness: 0.2, emissive: 0xc0081c, emissiveIntensity: 0.55 }, { contrast: 0.9 })], ember = glowing(0xff7a1e, 1.5);
  /** The end of a column with two scrolls */
  const scrolls = (width: number, y: number) => [box(width, 0.09, 0.3).translate(0, y, 0), ...both((side) => rod(0.075, 0.075, 0.32, 10).rotateX(Math.PI / 2).translate(side * width * 0.5, y - 0.05, 0))];
  /** A wide bowl that has lost its column */
  const dish = () => turned([[0.04, -0.2], [0.2, -0.17], [0.3, -0.06], [0.4, 0], [0.43, 0.04], [0.43, 0.15], [0.36, 0.16], [0.1, 0.1]], 16);
  /** The top of a column, where a fire burns below a crystal */
  const column = () => join(turned([[0.15, -0.42], [0.15, -0.08], [0.2, -0.04], [0.26, 0.04], [0.26, 0.12], [0.2, 0.13], [0.05, 0.1]], 16), ...around(9, (angle) => box(0.03, 0.34, 0.03).translate(0, -0.25, 0.15).rotateY(angle)));
  const arms = both((side): Limb => ({
    at: [side * 0.74, 1.98, 0], motion: all(resting, striking(side, 1.3), falling(side * 0.5, -0.5, 0.25, side * 0.5)), shapes: [],
    limbs: [
      { motion: floating(side), shapes: [[stone, side < 0 ? column().translate(0, 0.2, 0) : dish().rotateZ(-0.12).translate(0.02, 0.1, 0), boulder(0.4, 0.34, 0.36, 41 + side, 0.14, 3).translate(side * 0.12, -0.36, 0)], ...(side < 0 ? [[ember, ...around(9, (angle, index) => cone(0.05, 0.13 + (index % 3) * 0.05, 4).translate(0, 0.38, 0.17).rotateY(angle))], [core, shard(0.17, 0.74, 0.13).rotateZ(0.1).translate(0, 0.88, 0)]] as Limb["shapes"] : [])] },
      { at: [side * 0.24, -0.72, 0.04], motion: floating(side + 1), shapes: [[stone, rod(0.17, 0.21, 0.36, 8).rotateZ(side * 0.3), box(0.3, 0.09, 0.34).rotateZ(side * 0.3).translate(-side * 0.05, 0.19, 0)], [core, ball(0.07).translate(side * 0.02, -0.3, 0)]] },
      { at: [side * 0.34, -1.24, 0.12], motion: floating(side + 2), shapes: [[stone, box(0.34, 0.44, 0.34).rotateZ(-side * 0.2), rod(0.21, 0.24, 0.12, 8).translate(side * 0.05, -0.28, 0)], [shade, crag(0.28, 0.34, 0.3, 47 + side, 9).translate(-side * 0.08, 0.16, 0)]] },
      { at: [side * 0.36, -1.7, 0.2], motion: floating(side + 3), shapes: [[stone, boulder(0.3, 0.26, 0.28, 45 + side), ...[-0.14, 0, 0.14].map((x) => box(0.09, 0.26, 0.11).rotateX(-0.3).translate(x, -0.24, 0.08)), box(0.1, 0.22, 0.1).rotateZ(side * 0.8).translate(-side * 0.2, -0.04, 0.05)]] },
    ],
  }));
  const legs = both((side): Limb => ({
    at: [side * 0.24, 1.02, 0], motion: all(resting, stepping(side > 0 ? 0 : 1, 0.3), falling(side * 0.75, 0.1, side * 0.5, side * 1.1)), shapes: [],
    limbs: [
      { motion: floating(side + 0.5, 0.025), shapes: [[shade, crag(0.36, 0.6, 0.34, 81 + side, 10).translate(0, -0.12, 0)], [stone, box(0.34, 0.16, 0.36).rotateZ(-side * 0.35).translate(0, -0.2, 0.02)], [core, ball(0.05).translate(0, -0.42, 0)]] },
      { at: [side * 0.04, -0.62, 0], motion: floating(side + 1.7, 0.025), shapes: [[stone, rod(0.03, 0.17, 0.62, 7).translate(0, -0.12, 0), ...scrolls(0.36, 0.26), rod(0.19, 0.19, 0.1, 8).translate(0, 0.16, 0)]] },
    ],
  }));
  const debris = Array.from({ length: 12 }, (_, index) => boulder(0.08 + (index % 4) * 0.035, 0.09 + (index % 3) * 0.03, 0.09, 60 + index).translate(Math.cos(index * 2.4) * (0.62 + (index % 3) * 0.16), 0.75 + ((index * 0.37) % 1.5), Math.sin(index * 2.4) * (0.5 + (index % 3) * 0.14)));
  return new Sculpture({
    height: 2.95,
    limbs: [
      ...legs,
      { motion: all(floating(4, 0.03), falling(-0.1, -0.35, -0.5, 0.5)), shapes: [
        [stone, plate([[0.04, 2.1], [0.42, 2.06], [0.5, 1.72], [0.3, 1.42], [0.12, 1.5]], 0.36, 0.05).rotateZ(-0.05), plate([[-0.06, 2.08], [-0.46, 2.1], [-0.5, 1.78], [-0.24, 1.36], [-0.1, 1.62]], 0.34, 0.05).rotateZ(0.06), box(0.44, 0.24, 0.32).rotateZ(0.08).translate(0, 1.14, 0)],
        [shade, crag(0.6, 0.95, 0.42, 71, 12).translate(0, 1.6, -0.1), crag(0.26, 0.55, 0.24, 72, 10).translate(0.16, 1.12, 0)],
        [core, tube([[0, 2.02, 0.02], [0.03, 1.86, 0.06], [-0.03, 1.52, 0.07], [0.02, 1.2, 0.02]], [0.02, 0.07, 0.075, 0.01], 5)],
      ], limbs: arms },
      { at: [0, 2.32, 0.08], motion: all(floating(6), nodding(0.15), falling(0.6, -0.5, 0.7, -0.9)), shapes: [
        /* two faces of different statues, each with half of a miter, and red crystal where they meet */
        [stone, ...both((side) => join(
          boulder(0.21, 0.42, 0.32, 90 + side, 0.03, 5, 0.1), cone(0.035, 0.14, 4).rotateX(-0.12).translate(side * -0.05, -0.01, 0.17), box(0.12, 0.03, 0.05).rotateZ(side * 0.1).translate(side * 0.02, 0.07, 0.14), box(0.09, 0.022, 0.03).translate(side * -0.01, -0.1, 0.145),
          /* a band and a half miter, whose tip bends to the outside */
          rod(0.125, 0.12, 0.1, 12).scale(1, 1, 1.35).translate(0, 0.17, -0.01), tube([[0, 0.2, 0], [side * 0.01, 0.34, 0], [side * 0.05, 0.47, 0], [side * 0.13, 0.62, 0.02]], [0.13, 0.115, 0.07, 0.004], 8),
          /* the cloth next to the face */
          tube([[side * 0.08, 0.14, -0.1], [side * 0.15, -0.08, -0.08], [side * 0.18, -0.24, 0], [side * 0.1, -0.34, 0.08]], [0.09, 0.09, 0.07, 0.03], 7),
        ).rotateY(side * 0.22).translate(side * 0.115, side * 0.025, 0))],
        [core, plate([[-0.012, -0.24], [0.02, -0.1], [-0.005, 0.1], [0.02, 0.3], [0, 0.4], [-0.02, 0.2], [0.005, 0]], 0.16).translate(0, -0.04, -0.07), ...both((side) => box(0.05, 0.016, 0.02).rotateZ(side * 0.2).translate(side * 0.13, 0.04, 0.16))],
      ] },
      { motion: all(turning(0.12), (part, { pose: { state } }) => part.scale.setScalar(state?.name === "broken" ? 1.5 : 1)), shapes: [[stone, ...debris]] },
    ],
  }, scale);
}

/** The robe of a priestess in white, red and gold, with a high pointed hat */
const XERA: Costume = {
  colors: { body: 0xd6b8a6, joints: 0x33202a, armor: 0xb98d3e, cloth: 0xe2ddd6, accent: 0x9c1a30, glow: 0xff62d6 },
  parts: [
    { bone: "head", finish: "cloth", build: () => join(turned([[0.142, 1.71], [0.15, 1.78], [0.125, 1.95], [0.06, 2.12], [0.004, 2.24]], 14).scale(0.96, 1, 1.02), plate([[-0.05, 0.02], [0.05, 0.02], [0.07, 0.2], [0, 0.44], [-0.07, 0.2]], 0.014).rotateX(-0.12).translate(0, 1.76, 0.142)) },
    { bone: "head", finish: "accent", build: () => join(cap(0.002)(), plate([[-0.02, 0.05], [0.02, 0.05], [0.03, 0.19], [0, 0.34], [-0.03, 0.19]], 0.02).rotateX(-0.12).translate(0, 1.77, 0.15), ...[-0.08, 0, 0.08].map((x) => tube([[x, 1.76, -0.1], [x * 1.4, 1.56, -0.19], [x * 1.8, 1.24, -0.2], [x * 2, 1.0, -0.17]], [0.07, 0.075, 0.06, 0.01], 6))) },
    { bone: "head", finish: "armor", build: () => join(ring(0.144, 0.014).scale(0.96, 1.02, 1).rotateX(Math.PI / 2).translate(0, 1.735, 0), ...both((side) => tube([[side * 0.13, 1.74, 0.04], [side * 0.19, 1.86, 0], [side * 0.17, 1.98, -0.02]], [0.018, 0.018, 0.003], 5))) },
    { bone: "head", finish: "glow", build: () => ball(0.022, 1).translate(0, 1.79, 0.16) },
    ...top("accent"),
    { bone: "spine003", finish: "cloth", build: () => join(...[1.14, 1.22, 1.3].map((y) => plate([[-0.1, 0.03], [0, 0], [0.1, 0.03], [0.1, 0.06], [0, 0.03], [-0.1, 0.06]], 0.012).translate(0, y, 0.15))) },
    { bone: "spine003", finish: "armor", build: () => join(plate([[-0.17, 1.47], [0.17, 1.47], [0.1, 1.39], [0, 1.34], [-0.1, 1.39]], 0.018).translate(0, 0, 0.142), turned([[0.09, 1.48], [0.1, 1.55], [0.13, 1.58]], 13)) },
    ...pair("upper_arm", "armor", () => join(...[0, 1, 2].map((row) => plate([[-0.09, 0], [0, 0.05], [0.09, 0], [0.06, -0.08], [-0.06, -0.08]], 0.014).rotateX(-0.85 + row * 0.2).rotateY(Math.PI / 2).translate(0.21 + row * 0.045, 1.55 - row * 0.022, -0.01)), plate([[0, 0], [0.1, 0.16], [0.14, 0.02]], 0.016).translate(0.2, 1.54, -0.01))),
    ...pair("forearm", "cloth", () => turned([[0.05, 0], [0.07, 0.1], [0.16, 0.32]], 12).rotateZ(-Math.PI / 2).translate(0.48, 1.44, -0.02)),
    ...pair("forearm", "armor", () => ring(0.058, 0.012).rotateY(Math.PI / 2).translate(0.5, 1.45, -0.02)),
    /* the long skirt is only on one side */
    ...skirt(0.94, 0.3).slice(0, 1), ...skirt(0.4, 0.22).slice(1),
    ...trousers("accent"), ...boots("cloth"),
    ...pair("shin", "armor", () => join(...[0.18, 0.32, 0.46].map((y) => ring(0.072, 0.01).rotateX(Math.PI / 2).translate(0.098, y, 0)))),
    belt("armor", 0.03),
    { bone: "hips", finish: "accent", build: () => plate([[-0.06, 0], [0.06, 0], [0.09, -0.74], [0, -0.84], [-0.09, -0.74]], 0.008).rotateX(-0.18).translate(0, 1.0, 0.17) },
  ],
};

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

export const STRONGHOLD: LookTable = [
  [[16235], { build: keepConstruct, scale: 2.9 }],
  [[16261], { build: constructCore, scale: 1.7 }],
  [[16277], { build: leyRift, scale: 1.5 }],
  [[16249], { outfit: "Mesmer", ...colors(0xe6defa, 0x9f92c8, 0xffffff), weapons: ["", ""], opacity: 0.45 }],
  [[16228, 16236, 16244, 16248, 16264, 16274, 16278, 16282], { outfit: "Elementalist", ...colors(0xfff4e2, 0xd9c8c0, 0xffffff), weapons: ["Greatsword", ""], opacity: 0.65, scale: 1.8 }],
  [[16257], { outfit: "Mesmer", ...colors(0xff4a4a, 0xa01c28, 0xff8a7a), weapons: ["Sword", ""], opacity: 0.6 }],
  [[16259], { outfit: "Mesmer", ...colors(0xffffff, 0xcfc8d8, 0xffffff), weapons: ["Sword", ""], opacity: 0.6 }],
  [[16237], { costume: XERA, weapons: ["Scepter", ""], opacity: 0.6 }],
  [[16246, 16286], { costume: XERA, weapons: ["Scepter", ""], scale: 1.6 }],
  [[16232], { kind: "orb", ...colors(0xffc8f4, 0xc86ad0, 0xff9cf0), scale: 0.9 }],
  [[16253, 16241, 16234], { ...WHITE_MANTLE, weapons: ["Hammer", ""], scale: 1.4 }],
  [[16220, 16265, 16281, 16272, 16288, 16240, 16287, 16221, 16251, 16283, 16226, 16238], WHITE_MANTLE],
  [[16222], { kind: "beast", ...colors(0x4a4038, 0x201b17, 0xff9a4a), scale: 1.2 }],
  [[16247], { kind: "ghost", ...colors(0x8a8478, 0x3a3630, 0xff6aa0) }],
];
