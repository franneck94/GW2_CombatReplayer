/*
 * The kitty golem of the training area: an asura golem dressed up as a cat, in two shells of blue plates with golden edges. Its arms and legs are pieces that hang in the air.
 * All places were measured in the game and are in meters, for the standard one.
 */
import { Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, OctahedronGeometry, SRGBColorSpace, type BufferGeometry } from "three";
import { join, loft, mirror, plate, sheet, soften, tube, type Station } from "../../figure/geometry.ts";
import { metal, painted, smooth } from "../creature.ts";
import type { LookTable } from "../look.ts";
import { floating, Sculpture, striking, trudging, type Limb } from "../sculpture.ts";
import type { Point } from "./bones.ts";
import { faceted } from "./crystals.ts";
import { jointed } from "./traced.ts";

const [NIGHT, NAVY, STEEL, SKY, GOLD, SHADE] = [0x060f1e, 0x102b50, 0x1c5590, 0x3f80de, 0xb5862f, 0x060c14].map((color) => new Color(color));
const HEIGHT = 3.68;

/* ---- the shells ---- */

const [CROWN, SHOULDER, WIDE] = [3.48, 2.66, 0.74];
/** The arch at each side, where the arms are */
const ARCH = { foot: 0.7, top: 2.86, wide: 0.42 };

/** The lower edge hangs down to a point in steps. */
const hemAt = (x: number) => {
  const step = Math.abs(x) / 0.123;
  return 0.8 + (Math.floor(step) + Math.max(0, (step % 1) - 0.45) / 0.55) * 0.1;
};

/** A place on the front shell. The angle goes from -1 to 1 between its sides, and the height from 0 at the crown to 1 at the lower edge. */
function shellAt(turn: number, down: number): { place: Point; edge: number; hem: number } {
  const sine = Math.sin((turn * Math.PI) / 2);
  const hem = hemAt(Math.sign(sine) * Math.sqrt(Math.abs(sine)) * WIDE);
  const y = CROWN - (CROWN - hem) * down;
  const round = Math.sqrt(Math.max(0, 1 - Math.max(0, (y - SHOULDER) / (CROWN - SHOULDER)) ** 2));
  const deep = (0.6 + Math.max(0, SHOULDER - y) * 0.09) * round;
  const arch = ARCH.wide * Math.sqrt(Math.max(0, 1 - Math.max(0, (y - ARCH.foot) / (ARCH.top - ARCH.foot)) ** 2));
  const widest = Math.acos(Math.min(1, deep > 0 ? (arch / deep) ** 2 : 0));
  const angle = turn * widest;
  const corner = (value: number) => Math.sign(value) * Math.sqrt(Math.abs(value));
  return { place: [corner(Math.sin(angle)) * WIDE * round, y, corner(Math.cos(angle)) * deep], edge: (1 - Math.abs(turn)) * widest * 0.66, hem: y - hem };
}

/** The sign on the chest */
const SIGN: [x: number, y: number][][] = [
  [[0, 1.9], [0.1, 2.01], [0.1, 1.72]], [[0, 1.73], [0.13, 1.56], [0.25, 1.77], [0.25, 1.56]], [[0, 1.55], [0.13, 1.42]],
];
const isSign = (x: number, y: number) => SIGN.some((line) => line.slice(1).some(([toX, toY], index) => {
  const [fromX, fromY] = line[index];
  const [wide, high] = [toX - fromX, toY - fromY];
  const part = Math.min(1, Math.max(0, ((Math.abs(x) - fromX) * wide + (y - fromY) * high) / (wide ** 2 + high ** 2)));
  return Math.hypot(Math.abs(x) - fromX - wide * part, y - fromY - high * part) < 0.018;
}));

function shellColor(turn: number, down: number, isFront: boolean): Color {
  const { place: [x, y], edge, hem } = shellAt(turn, down);
  const wide = Math.abs(x);
  /* the light band lies on both sides of the front and goes around the arch, but not over the head */
  const aside = WIDE - wide + Math.max(0, y - 2.7) * 0.75;
  const border = Math.min(hem, aside);
  if (hem < 0.04 || (aside > 0.01 && aside < 0.045 && y < 2.8) || (edge < 0.045 && y < ARCH.top + 0.02) || (border > 0.2 && border < 0.245)) return GOLD;
  if (border <= 0.2) return SKY.clone().lerp(STEEL, Math.min(0.75, Math.max(0, 1.7 - y) * 0.5));
  /* a stripe on the head, which ends in a point */
  if (wide < 0.055 && y > 2.98 + wide * 1.6) return GOLD;
  if (isFront && isSign(x, y)) return GOLD;
  /* long plates, darker to the bottom */
  const seam = Math.abs(((wide + 0.06) % 0.17) - 0.085) < 0.007;
  const streak = Math.sin(x * 61 + Math.sin(y * 3.1) * 2) * 0.5 + Math.sin(x * 143 + y * 2.3) * 0.5;
  return NIGHT.clone().lerp(STEEL, Math.min(1, Math.max(0.05, (y - 1.2) / 2.2 + streak * 0.14))).multiplyScalar(seam ? 0.45 : 1);
}

function shellPicture(isFront: boolean): DataTexture {
  const [width, height] = [256, 512];
  const data = new Uint8Array(width * height * 4);
  const color = new Color();
  for (let index = 0; index < width * height; index++) {
    const [column, row] = [index % width, Math.floor(index / width)];
    color.copy(shellColor(((column + 0.5) / width) * 2 - 1, (row + 0.5) / height, isFront)).convertLinearToSRGB();
    data.set([color.r * 255, color.g * 255, color.b * 255, 255], index * 4);
  }
  const picture = new DataTexture(data, width, height);
  Object.assign(picture, { colorSpace: SRGBColorSpace, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  return picture;
}

const shell = () => sheet(48, 36, (u, v) => shellAt(u * 2 - 1, v).place);

/* ---- the limbs, for the left side ---- */

/** Blue plates with a golden band, and with a golden edge beside the body if they have one. The bands are parts of the way along the limb, and their edge has teeth. */
function limb(stations: Station[], bands: [from: number, to: number][], { teeth = 0, square = 0.75, light = 0.5, isEdged = false } = {}): BufferGeometry {
  return loft(stations, {
    sides: 40, steps: 10, square, round: 0.25,
    skin: (angle, along) => {
      const way = along + Math.abs(((angle / Math.PI) * 5) % 2 - 1) * teeth;
      if (bands.some(([from, to]) => way >= from && way <= to) || (isEdged && Math.cos(angle) < -0.62)) return [GOLD, 1.03];
      return [NIGHT.clone().lerp(STEEL, light * (0.35 + Math.sin(angle * 9 + along * 3) * 0.16 + (1 - along) * 0.5))];
    },
  });
}
const gem = (wide: number, high: number, deep: number, at: Point) => new OctahedronGeometry(1).scale(wide, high, deep).translate(...at);
const colored = (geometry: BufferGeometry, color: Color) => {
  geometry.setAttribute("color", geometry.attributes.position.clone());
  const { color: colors } = geometry.attributes;
  for (let index = 0; index < colors.count; index++) colors.setXYZ(index, color.r, color.g, color.b);
  return geometry;
};

const EAR: [number, number][] = [[0.3, 3.2], [0.574, 3.05], [0.738, 3.214], [0.808, 3.416], [0.789, 3.669], [0.466, 3.606], [0.33, 3.45]];
const smaller = (outline: [number, number][], size: number) => {
  const [x, y] = [0, 1].map((axis) => outline.reduce((sum, place) => sum + place[axis], 0) / outline.length);
  return outline.map(([ownX, ownY]): [number, number] => [x + (ownX - x) * size, y + (ownY - y) * size]);
};
const ear = () => join(
  colored(plate(EAR, 0.1, 0.05), NAVY), colored(plate(smaller(EAR, 0.78), 0.04, 0.02).translate(0, 0, 0.09), SHADE),
  colored(plate(smaller(EAR, 0.74), 0.03, 0.01).translate(0, 0, -0.1), STEEL),
).translate(0, 0.03, -0.17);

const whiskers = () => [[[0.2, 2.46, 0.66], [0.81, 2.32, 0.56]], [[0.18, 2.38, 0.66], [0.58, 2.14, 0.62]], [[0.2, 2.54, 0.65], [0.76, 2.54, 0.54]]].map(([from, to]) => colored(tube([from, to] as Point[], [0.034, 0.018], 6), SKY.clone().lerp(STEEL, 0.4)));

/** Flat plates with a jagged golden line between dark and light blue */
const upperArm = (): BufferGeometry[] => [
  colored(plate([[0.86, 1.4], [0.9, 1.4], [1.24, 1.66], [1.24, 2.13], [1.2, 2.18], [0.86, 2.36]], 0.46, 0.05).translate(0, 0, -0.03), NIGHT),
  ...[1, -1].flatMap((side) => [
    colored(plate([[0.84, 1.36], [0.891, 1.371], [1.28, 1.646], [1.28, 2.139], [1.23, 2.2], [0.84, 2.403]], 0.03, 0.015).translate(0, 0, -0.03 + side * 0.28), GOLD),
    colored(plate([[0.88, 1.46], [1.24, 1.7], [1.24, 1.96], [1.13, 1.98], [1.07, 1.84], [0.98, 1.88], [0.88, 1.68]], 0.02, 0.012).translate(0, 0, -0.03 + side * 0.305), NAVY),
    colored(plate([[0.88, 1.76], [0.96, 1.95], [1.05, 1.91], [1.1, 2.05], [1.24, 2.03], [1.24, 2.1], [0.88, 2.31]], 0.02, 0.012).translate(0, 0, -0.03 + side * 0.305), SKY),
  ]),
  /* two triangles on the outside, with a golden cross between them */
  colored(plate([[-0.25, 1.7], [0.2, 1.7], [0.24, 2.12], [-0.28, 2.12]], 0.03, 0.015).rotateY(Math.PI / 2).translate(1.29, 0, 0), GOLD),
  colored(plate([[-0.21, 1.73], [0.16, 1.73], [-0.02, 1.88]], 0.02, 0.01).rotateY(Math.PI / 2).translate(1.315, 0, 0), SKY),
  colored(plate([[-0.24, 2.08], [0.2, 2.08], [-0.02, 1.95]], 0.02, 0.01).rotateY(Math.PI / 2).translate(1.315, 0, 0), NAVY),
];
const shoulder = () => limb([[0.93, 2.93, -0.01, 0.1, 0.2], [0.99, 2.78, -0.01, 0.17, 0.28], [1.05, 2.52, -0.01, 0.23, 0.3], [1.07, 2.32, -0.01, 0.24, 0.29], [1.07, 2.25, -0.01, 0.22, 0.27]], [[0.86, 1]], { square: 0.6, light: 0.8, isEdged: true });
const forearm = () => limb([[1.3, 1.64, -0.1, 0.13, 0.13], [1.26, 1.42, -0.06, 0.22, 0.3], [1.23, 1.1, 0.02, 0.24, 0.35], [1.23, 0.82, 0.1, 0.2, 0.3], [1.27, 0.62, 0.15, 0.12, 0.2]], [[0.74, 0.8]], { teeth: 0.13 });
const fingers = (): BufferGeometry[] => ([[[0.95, 0.82, 0.5], [0.78, 0.53, 0.52]], [[1.2, 0.68, 0.24], [1.11, 0.32, 0.33]], [[1.2, 0.6, 0], [1.13, 0.3, 0.12]]] as [Point, Point][])
  .map(([from, to]) => colored(loft([[...from, 0.09, 0.045], [...to, 0.05, 0.03]], { sides: 8, steps: 3, square: 0.5 }), STEEL.clone().lerp(SKY, 0.45)));
const thigh = () => limb([[0.52, 1.3, 0.02, 0.17, 0.24], [0.42, 1.18, 0.01, 0.29, 0.33], [0.38, 0.95, 0, 0.33, 0.35], [0.39, 0.76, 0, 0.27, 0.27], [0.39, 0.68, 0, 0.2, 0.2]], [[0.8, 0.87]], { teeth: 0.07, light: 0.35 });
const shin = () => limb([[0.39, 0.54, 0, 0.17, 0.18], [0.4, 0.44, 0, 0.27, 0.29], [0.41, 0.22, 0, 0.32, 0.36], [0.41, 0.02, 0, 0.34, 0.38]], [[0.06, 0.13]], { teeth: 0.05, light: 0.45 });
const foot = () => limb([[0.41, 0.14, 0.2, 0.3, 0.1], [0.4, 0.09, 0.45, 0.23, 0.08], [0.4, 0.04, 0.71, 0.09, 0.03]], [], { light: 0.4 });

export function kittyGolem(scale: number): Sculpture {
  const shellOf = (isFront: boolean) => {
    const surface = metal(0xffffff, { roughness: 0.48, metalness: 0.35 }, { contrast: 0.35, depth: 0.35 });
    surface.map = shellPicture(isFront);
    return surface;
  };
  const plates = painted({ roughness: 0.5, metalness: 0.35 }, { contrast: 0.35, depth: 0.35 });
  const silver = faceted(smooth(0xdfe6ea, { roughness: 0.22, metalness: 0.55, emissive: 0x9fb4c4, emissiveIntensity: 0.25 }));
  const dark = metal(0x0a1420, { roughness: 0.7 });
  const part = jointed<"front" | "back" | "plates" | "silver" | "dark">({ front: shellOf(true), back: shellOf(false), plates, silver, dark });

  const arm = (side: 1 | -1): Limb => {
    const own = (shapes: BufferGeometry[]) => (side > 0 ? shapes : shapes.map(mirror)).map((shape) => shape.translate(side * 0.045, 0, 0));
    const [joint, elbow]: Point[] = [[side * 0.88, 2.43, 0.03], [side * 1.07, 1.58, -0.08]];
    return {
      ...part(joint, striking(side, 1.1), { plates: own([shoulder(), ...upperArm()]), silver: own([gem(0.13, 0.17, 0.12, [1.31, 2.76, 0]), gem(0.15, 0.08, 0.17, [1.08, 1.5, -0.06])]) }),
      limbs: [part(elbow, floating(side + 2, 0.018), { plates: own([forearm(), ...fingers()]) }, joint)],
    };
  };
  const leg = (side: 1 | -1): Limb => {
    const own = (shapes: BufferGeometry[]) => (side > 0 ? shapes : shapes.map(mirror));
    return part([side * 0.31, 1.22, -0.06], trudging(side > 0 ? 0 : 1, 0.45), { plates: own([thigh(), shin(), foot()]), silver: own([gem(0.22, 0.09, 0.3, [0.4, 0.61, 0.03])]) });
  };
  return new Sculpture({
    height: HEIGHT,
    limbs: [
      part([0, 1.47, 0.1], floating(0, 0.02), {
        front: [shell()], back: [shell().scale(1, 1, 1.06).rotateY(Math.PI)],
        dark: [soften(loft([[0, 0.96, 0, 0.42, 0.62], [0, 1.4, 0, 0.6, 0.56], [0, 2.3, 0, 0.64, 0.34], [0, 2.85, 0, 0.6, 0.26]], { sides: 18, square: 0.6 }).toNonIndexed())],
        plates: [ear(), mirror(ear()), ...whiskers(), ...whiskers().map(mirror)],
        silver: [gem(0.16, 0.2, 0.11, [0, 2.68, 0.73]), gem(0.1, 0.12, 0.06, [0, 2.2, 0.7]), ...[1, -1].map((side) => gem(0.11, 0.11, 0.06, [side * 0.45, 3.22, -0.27]))],
      }),
      arm(1), arm(-1), leg(1), leg(-1),
    ],
  }, scale);
}

/** By how much larger they are than the standard one */
const SIZES: [ids: number[], size: number][] = [[[16199, 19645, 19676, 16176], 1], [[16177, 16174], 1.5], [[16198], 2.5], [[16202, 16178, 16169], 3]];
export const TRAINING_GOLEMS: LookTable = SIZES.map(([ids, scale]) => [ids, { build: kittyGolem, scale }]);

/** The shape alone, for the hologram that shows the next golem */
export const kittyShape = (): BufferGeometry => join(...[shell(), shell().rotateY(Math.PI), ...[ear(), shoulder(), ...upperArm(), forearm(), ...fingers(), thigh(), shin(), foot()].flatMap((part) => [part, mirror(part.clone())])].map((part) => part.deleteAttribute("color")));
