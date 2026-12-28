/*
 * The head of a human: one sculpted surface with a painted face, ears, and hair in many flat locks.
 * All places are in meters in the rest pose of the figure.
 */
import { CatmullRomCurve3, Vector3, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createRandom } from "../arena/random.ts";
import { bind, cloth, flipped, ofBone, ofTorso, type Point, type Skin, type Weigh } from "./anatomy.ts";
import { blend, bump, curve, limit, lit, mix, once, painting, paintedWith, rgb, smooth, spots, type Rgb } from "./painting.ts";

export interface FaceStyle {
  skin: number;
  /** The shadows on the skin */
  shade?: number;
  lips: number;
  iris: number;
  irisLight: number;
  brows: number;
  /** Around the eyes, and how much of it */
  makeUp?: [color: number, amount: number];
  /** 0 is a woman, 1 is a man with a wide jaw and heavy brows */
  male?: number;
  /** Paint on the face, over the skin and below the eyes */
  paint?: (x: number, y: number, z: number, color: Rgb) => Rgb;
  /** How bright the eyes shine by themselves */
  shine?: number;
  ears?: boolean;
  /** A statue has eyes of one color, without lashes. */
  isStatue?: boolean;
  fit?: HeadFit;
}
export interface HeadFit {
  /** How far the head is lifted up, in radians. The mannequin looks down a bit while it stands. */
  raised?: number;
  /** How much wider it is. A figure that is narrow as a whole still has a round face with it. */
  wide?: number;
}

const [CHIN, CROWN] = [1.597, 1.822];
/** The profile without nose and lips, half the width, and the back of the head at each height */
const FRONT = curve([[1.597, 0.072], [1.601, 0.084], [1.608, 0.0895], [1.616, 0.0895], [1.624, 0.088], [1.64, 0.092], [1.66, 0.0925], [1.69, 0.089], [1.712, 0.0925], [1.735, 0.094], [1.76, 0.0885], [1.785, 0.073], [1.805, 0.048], [1.817, 0.02], [1.822, 0]]);
const WIDE = curve([[1.597, 0.008], [1.601, 0.017], [1.608, 0.0265], [1.62, 0.039], [1.636, 0.0495], [1.655, 0.0585], [1.68, 0.0652], [1.71, 0.0675], [1.75, 0.0675], [1.785, 0.058], [1.805, 0.041], [1.817, 0.02], [1.822, 0.001]]);
const WIDE_MAN = curve([[1.597, 0.012], [1.601, 0.024], [1.608, 0.036], [1.62, 0.05], [1.636, 0.0585], [1.655, 0.064], [1.68, 0.0685], [1.71, 0.07], [1.75, 0.07], [1.785, 0.06], [1.805, 0.042], [1.817, 0.02], [1.822, 0.001]]);
const BACK = curve([[1.597, 0.05], [1.605, 0.03], [1.62, 0.005], [1.64, -0.03], [1.66, -0.06], [1.7, -0.083], [1.75, -0.085], [1.785, -0.07], [1.805, -0.05], [1.817, -0.025], [1.822, -0.002]]);
const MIDDLE = curve([[1.597, 0.062], [1.608, 0.045], [1.625, 0.022], [1.65, 0.005], [1.7, 0], [1.822, 0]]);
const NOSE_HIGH = curve([[1.651, 0], [1.6545, 0.0075], [1.6585, 0.0155], [1.664, 0.0186], [1.672, 0.0152], [1.684, 0.0105], [1.696, 0.0066], [1.706, 0.003], [1.716, 0]]);
const NOSE_WIDE = curve([[1.65, 0.0078], [1.66, 0.0072], [1.668, 0.0062], [1.685, 0.0048], [1.705, 0.007]]);
/** More rows and columns at the front of the face than behind the hair */
const HEIGHTS = curve([[0, CHIN], [0.08, 1.606], [0.78, 1.722], [0.9, 1.77], [1, CROWN]]);
const angleOf = (u: number) => {
  const side = u * 2 - 1;
  return Math.sign(side) * (Math.abs(side) < 0.76 ? (Math.abs(side) / 0.76) * 1.25 : mix(1.25, Math.PI, (Math.abs(side) - 0.76) / 0.24));
};
const [EYE_X, EYE_Y, EYE_WIDE] = [0.0302, 1.6978, 0.0168];
const [WHITE, DARK, LIGHT] = [rgb(0xc4bab4), rgb(0x1a0f0d), rgb(0xffffff)];

/** The shape and the colors of one face */
class Face {
  private readonly male: number;
  private readonly mouth: { y: number; wide: number; full: number };
  private readonly colors: { skin: Rgb; shade: Rgb; blush: Rgb; light: Rgb; lips: Rgb; lipLight: Rgb; iris: Rgb; irisLight: Rgb; irisEdge: Rgb; brows: Rgb; makeUp: Rgb };

  constructor(private readonly style: FaceStyle) {
    const { skin, shade, lips, iris, irisLight, brows, makeUp, male = 0 } = style;
    this.male = male;
    this.mouth = { y: 1.6352, wide: mix(0.0205, 0.0232, male), full: mix(1, 0.72, male) };
    const base = rgb(skin);
    const deep = shade === undefined ? blend(lit(base, 0.62), rgb(0x7a3a2c), 0.35) : rgb(shade);
    this.colors = { skin: base, shade: deep, blush: blend(base, rgb(0xc0503c), 0.5), light: blend(base, LIGHT, 0.35), lips: rgb(lips), lipLight: blend(rgb(lips), LIGHT, 0.32), iris: rgb(iris), irisLight: rgb(irisLight), irisEdge: lit(rgb(iris), 0.35), brows: rgb(brows), makeUp: rgb(makeUp?.[0] ?? 0x4a2620) };
  }

  /** Of the opening of an eye: along it from -1 at the nose to 1, and its edges */
  private eyeAt(x: number, y: number) {
    const on = (Math.abs(x) - EYE_X) / EYE_WIDE;
    const open = Math.max(0, 1 - Math.abs(on) ** 2.3);
    return { on, up: y - EYE_Y - on * 0.0008, upper: mix(0.0068, 0.0046, this.male) * open ** 0.85, lower: -mix(0.0041, 0.0036, this.male) * open };
  }
  /** The edges of the lips and the line between them, from the middle to a corner */
  private lips(x: number) {
    const { y, wide, full } = this.mouth;
    const side = Math.abs(x);
    return {
      upper: y + full * (0.0072 * Math.max(0, 1 - (side / wide) ** 1.7) + 0.0011 * Math.exp(-(((side - 0.0052) / 0.0035) ** 2)) - 0.0012 * Math.exp(-((x / 0.0024) ** 2))),
      lower: y - full * 0.0096 * Math.max(0, 1 - (side / (wide * 0.96)) ** 2.3),
      between: y + 0.0006 * Math.cos((x / wide) * Math.PI * 2),
    };
  }

  /** How far the face stands out before the simple shape */
  private relief(x: number, y: number): number {
    const { male, mouth } = this;
    const side = Math.abs(x);
    let out = Math.max(0, NOSE_HIGH(y)) * mix(1, 1.16, male) * Math.exp(-((side / (NOSE_WIDE(y) * mix(1, 1.22, male))) ** 2.2));
    out += 0.0062 * bump(side - mix(0.0098, 0.0118, male), y - 1.6605, 0.0044, 0.0046);
    out -= 0.0062 * bump(side - 0.028, y - 1.7, 0.015, 0.0085) + 0.003 * bump(side - 0.0145, y - 1.702, 0.006, 0.008);
    out += mix(0.0026, 0.0062, male) * bump(side - 0.027, y - 1.7155, 0.02, mix(0.005, 0.0062, male)) + 0.0025 * male * bump(x, y - 1.712, 0.012, 0.006);
    out += 0.0036 * bump(side - 0.043, y - 1.676, 0.016, 0.012) - mix(0.0008, 0.0042, male) * bump(side - 0.041, y - 1.648, 0.012, 0.012);
    /* the furrow below the nose, the lips, and the chin */
    out -= 0.0012 * bump(x, y - 1.6475, 0.003, 0.004) + 0.0012 * male * bump(side - 0.0235, y - 1.65, 0.004, 0.012);
    const open = Math.max(0, 1 - (side / (mouth.wide * 1.15)) ** 2) * mix(1, 0.75, male);
    out += open * (0.0056 * bump(0, y - (mouth.y + 0.0036), 1, 0.0036) + 0.0062 * bump(0, y - (mouth.y - 0.0046), 1, 0.0042) - 0.0034 * bump(0, y - this.lips(x).between, 1, 0.0014));
    out -= 0.0016 * bump(side - 0.0225, y - mouth.y, 0.004, 0.004);
    out += mix(0.0022, 0.0042, male) * bump(x, y - 1.609, mix(0.013, 0.02, male), 0.009) - 0.0014 * male * bump(x, y - 1.608, 0.003, 0.006);
    /* the ball of the eye lies behind the lids */
    const eye = this.eyeAt(x, y);
    if (Math.abs(eye.on) < 1.35) {
      const outside = Math.max(eye.up - eye.upper, eye.lower - eye.up, (Math.abs(eye.on) - 1) * EYE_WIDE);
      out += 0.0044 * bump(0, eye.up, 1, 0.009) * Math.max(0, 1 - (eye.on / 1.3) ** 2);
      out += outside > 0 ? 0.0015 * Math.exp(-((outside / 0.0032) ** 2)) - 0.001 * Math.exp(-(((eye.up - eye.upper - 0.0046) / 0.0013) ** 2)) * limit(1.2 - Math.abs(eye.on)) : -0.0004;
    }
    return out;
  }

  /** A place on the head. For its colors the simple shape is enough, which is much faster. */
  at(u: number, v: number, isSimple = false): Point {
    const [y, angle] = [HEIGHTS(v), angleOf(u)];
    const [side, forward] = [Math.sin(angle), Math.cos(angle)];
    const x = side * mix(WIDE(y), WIDE_MAN(y), this.male);
    /* a man has a squarer jaw */
    const z = forward > 0 ? mix(MIDDLE(y), FRONT(y), forward ** mix(0.86, 0.78, this.male)) : mix(MIDDLE(y), BACK(y), -forward);
    return [x, y, z + (forward > 0.25 && !isSimple ? this.relief(x, y) * smooth(0.25, 0.5, forward) : 0)];
  }

  private color(x: number, y: number, z: number): { color: Rgb; wet: number } {
    const { colors, male, mouth, style } = this;
    const side = Math.abs(x);
    let [color, wet] = [colors.skin, 0];
    const lay = (over: Rgb, amount: number) => void (color = blend(color, over, limit(amount)));
    lay(colors.blush, 0.24 * bump(side - 0.041, y - 1.672, 0.015, 0.012) + 0.22 * bump(x, y - 1.662, 0.012, 0.006) + 0.12 * bump(x, y - 1.606, 0.014, 0.008));
    /* soft shadows: beside the nose, in the corners of the eyes, below the cheeks, the lips and the chin */
    lay(colors.shade, 0.34 * bump(side - 0.0145, y - 1.6985, 0.006, 0.012) + 0.2 * bump(side - 0.0125, y - 1.672, 0.004, 0.012) + 0.42 * bump(side - 0.0095, y - 1.6535, 0.008, 0.0022) + mix(0.12, 0.3, male) * bump(side - 0.05, y - 1.642, 0.012, 0.016) * smooth(-0.01, 0.02, z));
    lay(colors.shade, 0.36 * bump(x, y - 1.6235, 0.014, 0.0026) + 0.5 * smooth(1.606, 1.597, y) + 0.4 * smooth(0.02, -0.01, z) + 0.5 * smooth(1.755, 1.775, y) + 0.3 * male * bump(side - 0.024, y - 1.651, 0.003, 0.011));
    lay(colors.light, 0.16 * bump(x, y - 1.685, 0.0034, 0.016) + 0.2 * bump(side - 0.04, y - 1.684, 0.012, 0.005) + 0.16 * bump(x, y - 1.735, 0.03, 0.012));
    if (z > 0) lay(DARK, 0.85 * bump(side - 0.0062, y - 1.6548, 0.0032, 0.0015));
    if (style.paint) color = style.paint(x, y, z, color);
    /* the rest is only on the front */
    if (z < 0.02) return { color, wet };

    if (side < mouth.wide + 0.002 && Math.abs(y - mouth.y) < 0.013) {
      const { upper, lower, between } = this.lips(x);
      const inside = smooth(-0.0003, 0.0009, Math.min(upper - y, y - lower, (mouth.wide - side) * 0.7));
      lay(blend(colors.lips, colors.lipLight, 0.55 * bump(x, y - (mouth.y - 0.0048), 0.009, 0.0018) + 0.25 * bump(side - 0.005, y - (mouth.y + 0.0046), 0.005, 0.0012)), inside * mix(0.92, 0.6, male));
      lay(lit(colors.lips, 0.35), smooth(0.0011, 0.0003, Math.abs(y - between)) * smooth(mouth.wide + 0.001, mouth.wide - 0.002, side) * 0.85);
      wet = inside * 0.5;
    }

    /* the brows, thin towards the temples */
    const brow = (side - 0.0125) / 0.037;
    if (brow > -0.1 && brow < 1.1) {
      const middle = mix(1.7118, 1.7092, male) + mix(0.0072, 0.0052, male) * Math.sin(limit(brow) ** 0.9 * 2.3) - brow * 0.0018;
      const thick = mix(0.0021, 0.0006, limit(brow) ** 1.3) * mix(1, 1.45, male);
      const hairs = 0.8 + 0.2 * Math.sin((side * 1.4 + y) * 5200);
      lay(colors.brows, smooth(thick + 0.0008, thick - 0.0006, Math.abs(y - middle)) * smooth(-0.08, 0.12, brow) * smooth(1.05, 0.9, brow) * hairs * 0.9);
    }

    const eye = this.eyeAt(x, y);
    if (Math.abs(eye.on) < 1.9 && Math.abs(eye.up) < 0.02) {
      const amount = style.makeUp?.[1] ?? 0.25;
      lay(colors.makeUp, amount * Math.exp(-((Math.max(0, eye.up - eye.upper) / 0.0042) ** 2)) * smooth(-0.004, 0.001, eye.up) * smooth(1.75, 0.8, Math.abs(eye.on)));
      lay(colors.makeUp, amount * 0.7 * Math.exp(-((Math.max(0, eye.lower - eye.up) / 0.0026) ** 2)) * smooth(1.5, 0.7, Math.abs(eye.on)));
      const inside = Math.min(eye.upper - eye.up, eye.up - eye.lower);
      if (Math.abs(eye.on) < 1 && inside > 0) {
        const [across, up] = [side - EYE_X + 0.0004, y - EYE_Y - 0.0008];
        const away = Math.hypot(across, up);
        let ball = blend(WHITE, rgb(0xb0806f), 0.6 * smooth(0.6, 1, Math.abs(eye.on)));
        const streaks = 0.5 + 0.5 * Math.sin(Math.atan2(up, across) * 23);
        ball = blend(ball, blend(blend(colors.iris, colors.irisLight, limit(0.35 - up * 130) * (0.6 + streaks * 0.4)), colors.irisEdge, smooth(0.0046, 0.006, away)), smooth(0.0067, 0.006, away));
        ball = blend(ball, DARK, smooth(0.0026, 0.002, away));
        /* the shadow of the upper lid, and a light that is reflected */
        ball = blend(ball, DARK, 0.7 * smooth(0.0046, 0, eye.upper - eye.up));
        ball = blend(ball, LIGHT, smooth(0.0014, 0.0008, Math.hypot(x - Math.sign(x) * EYE_X - 0.0018, up - 0.0016)) * 0.95);
        if (style.isStatue) ball = blend(blend(colors.iris, colors.irisLight, bump(x - Math.sign(x) * EYE_X, up, 0.012, 0.004)), DARK, 0.6 * smooth(0.004, 0, eye.upper - eye.up));
        color = blend(color, ball, smooth(0, 0.0005, inside));
        wet = style.isStatue ? 0 : 1;
      }
      if (style.isStatue) return { color, wet };
      /* the lashes: a line that is thick above, and drawn out to the side */
      const wing = eye.on > 0.75 ? (eye.on - 0.75) * 0.0052 : 0;
      const line = Math.abs(eye.up - eye.upper - 0.0005 - wing);
      lay(DARK, smooth(0.0017, 0.0007, line / mix(0.65, 1.15, limit((eye.on + 1) / 1.6))) * smooth(-1.02, -0.8, eye.on) * smooth(mix(1.42, 1.08, male), mix(1.08, 0.95, male), eye.on) * mix(0.97, 0.8, male));
      lay(DARK, smooth(0.001, 0.0002, Math.abs(eye.up - eye.lower)) * smooth(1, 0.8, Math.abs(eye.on)) * 0.6);
    }
    return { color, wet };
  }

  picture() {
    return painting(512, 480, (u, v) => {
      const { color, wet } = this.color(...this.at(u, v, true));
      return { color, height: spots(u, v, 150) * 0.06, rough: mix(0.56, 0.2, wet) };
    }, 1.2);
  }
}

/** Something on the head follows it, and what hangs down lies on the shoulders */
export const ofHair: Weigh = (x, y, z) => {
  const up = smooth(1.5, 1.6, y);
  return [["head", up], ...ofTorso(x * 0.4, Math.min(y, 1.49), z).map(([bone, weight]): [string, number] => [bone, weight * (1 - up)])];
};
/** The neck of the mannequin is long, so that the head sits lower than its. */
const LOWER = 0.026;
/** Its height compared to the places here */
const HIGH = 0.94;
/** Puts what is on the head to where the head really is */
export const raise = ({ raised: angle = 0.13, wide = 1.12 }: HeadFit = {}) => {
  const [sine, cosine] = [Math.sin(angle), Math.cos(angle)];
  return ([x, y, z]: Point): Point => { const part = smooth(1.5, 1.6, y); const [up, front] = [(y - 1.62) * HIGH, z]; return [x * mix(1, wide, part), mix(y, 1.62 - LOWER + up * cosine + front * sine, part), mix(z, front * cosine - up * sine, part)]; };
};

/** The surface of the head, with ears if they can be seen */
export function headOf(style: FaceStyle): Skin[] {
  const face = new Face(style);
  const turn = raise(style.fit);
  const skins: Skin[] = [{ build: () => cloth(132, 128, (u, v) => turn(face.at(u, v)), ofBone("head"), true), material: paintedWith(once(() => face.picture())) }];
  if (style.ears) {
    const [skin, shade] = [rgb(style.skin), blend(lit(rgb(style.skin), 0.55), rgb(0x7a3020), 0.35)];
    /* from the edge to the hole: the rim, a furrow, the inner fold and the bowl */
    const deep = curve([[0, 0], [0.1, 0.006], [0.2, 0.0075], [0.33, 0.003], [0.48, 0.0055], [0.62, 0.003], [0.8, -0.004], [1, -0.006]]);
    const picture = once(() => painting(96, 96, (u, v) => ({ color: blend(skin, shade, limit(0.75 * smooth(0.55, 0.85, v) + 0.4 * bump(0, v - 0.33, 1, 0.07))), rough: 0.55, height: u * 0 })));
    const build = () => cloth(28, 16, (u, v) => {
      const angle = u * Math.PI * 2;
      const [across, up] = [Math.sin(angle) * (1 - v), Math.cos(angle) * (1 - v)];
      const wide = up > 0 ? 0.0185 : 0.0185 * (1 + up * 0.38);
      return turn([0.0665 + deep(v) + 0.007 * smooth(0.4, -1, across), 1.687 + up * 0.031 + across * -0.004, -0.012 + across * wide]);
    }, ofBone("head"), true);
    skins.push({ build: () => { const ear = build(); return mergeGeometries([ear, flipped(ear)]); }, material: paintedWith(picture) });
  }
  return skins;
}

/* ---- hair ---- */

/** Fine strands, lighter and darker. They run from the bottom to the top of the picture. */
export const strands = (dark: number, light: number, gloss = 0.5) => once(() => {
  const random = createRandom(7);
  const noise = (count: number) => {
    const values = Array.from({ length: count }, random);
    return (u: number) => { const at = (((u % 1) + 1) % 1) * count; return mix(values[Math.floor(at) % count], values[(Math.floor(at) + 1) % count], smooth(0, 1, at % 1)); };
  };
  const [broad, middle, fine] = [noise(24), noise(90), noise(256)];
  return painting(512, 64, (u, v) => {
    const at = u + Math.sin(v * Math.PI * 2) * 0.004;
    const part = 0.34 * broad(at) + 0.33 * middle(at) + 0.33 * fine(at) ** 1.6;
    return { color: blend(rgb(dark), rgb(light), limit(part * 1.35 - 0.12)), height: part * 0.8, rough: gloss };
  }, 2);
});

/** A flat lock along a line, bent around the head and pointed at its end */
export function lock(line: Point[], { wide, phase = 0, window = 0, wave = 0, rows = 22, from = 0.55, pointed = 0.68 }: { wide: number; phase?: number; window?: number; wave?: number; rows?: number; from?: number; pointed?: number }): BufferGeometry {
  const path = new CatmullRomCurve3(line.map((point) => new Vector3(...point)), false, "centripetal");
  const steps = Array.from({ length: rows + 1 }, (_, row) => {
    const part = row / rows;
    const [center, along] = [path.getPointAt(part), path.getTangentAt(part)];
    /* away from the middle of the head, and of the neck below it */
    const out = new Vector3(center.x, Math.max(0, center.y - 1.72) * 1.6, center.z + 0.025);
    out.addScaledVector(along, -out.dot(along)).normalize();
    const across = new Vector3().crossVectors(along, out).normalize();
    const loose = smooth(0.3, 0.75, part);
    center.addScaledVector(across, Math.sin(part * 14 + phase) * wave * loose).addScaledVector(out, Math.cos(part * 14 + phase) * wave * 0.6 * loose);
    return { center, out, across, size: wide * mix(from, 1, smooth(0, 0.25, part)) * (1 - smooth(pointed, 1, part) ** 1.4 * 0.97) };
  });
  const geometry = cloth(6, rows, (u, v) => {
    const { center, out, across, size } = steps[Math.round(v * rows)];
    const side = u * 2 - 1;
    const place = center.clone().addScaledVector(across, side * size).addScaledVector(out, -(side ** 2) * size * 0.42);
    return [place.x, place.y, place.z];
  }, ofHair);
  const { uv } = geometry.attributes;
  for (let index = 0; index < uv.count; index++) uv.setXY(index, window + uv.getX(index) * wide * 4.2, uv.getY(index) * 0.9);
  return geometry;
}
/** All locks as one skin */
export const hairOf = (build: () => BufferGeometry[], picture: ReturnType<typeof strands>, fit?: HeadFit): Skin => ({
  build: () => {
    const turn = raise(fit);
    const geometry = mergeGeometries(build());
    const { position, skinIndex } = geometry.attributes;
    const wasBound = skinIndex !== undefined;
    for (let index = 0; index < position.count; index++) position.setXYZ(index, ...turn([position.getX(index), position.getY(index), position.getZ(index)]));
    return wasBound ? geometry : bind(geometry, ofHair);
  },
  material: paintedWith(picture),
});
