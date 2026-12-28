/* The head of Sabetha: one sculpted surface with a painted face, the neck, and wavy hair in many flat locks. All places are in meters at the scale 1. */
import { CatmullRomCurve3, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, Vector3, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Part } from "../../figure/armor.ts";
import { sheet } from "../../figure/geometry.ts";
import { createRandom } from "../../arena/random.ts";
import type { Point } from "./bones.ts";

type Rgb = [red: number, green: number, blue: number];
const mix = (from: number, to: number, part: number) => from + (to - from) * part;
const limit = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (from: number, to: number, value: number) => {
  const part = limit((value - from) / (to - from));
  return part * part * (3 - 2 * part);
};
/** 1 in the middle, and less to all sides */
const bump = (x: number, y: number, wide: number, high: number) => Math.exp(-((x / wide) ** 2) - (y / high) ** 2);
/** A round line through pairs of a place and a value */
function curve(line: [place: number, value: number][]): (place: number) => number {
  const slope = (index: number) => {
    const [before, after] = [line[Math.max(0, index - 1)], line[Math.min(line.length - 1, index + 1)]];
    return (after[1] - before[1]) / (after[0] - before[0]);
  };
  const slopes = line.map((_, index) => slope(index));
  return (place) => {
    if (place <= line[0][0]) return line[0][1];
    const next = line.findIndex(([at]) => at >= place);
    if (next < 0) return line[line.length - 1][1];
    const [[from, start], [to, end]] = [line[next - 1], line[next]];
    const [size, t] = [to - from, (place - from) / (to - from)];
    return start * (1 + 2 * t) * (1 - t) ** 2 + slopes[next - 1] * size * t * (1 - t) ** 2 + end * t * t * (3 - 2 * t) + slopes[next] * size * t * t * (t - 1);
  };
}

/* ---- the face ---- */

const [CHIN, CROWN] = [1.597, 1.822];
/** The profile without nose and lips, half the width, and the back of the head at each height */
const FRONT = curve([[1.597, 0.072], [1.601, 0.084], [1.608, 0.0895], [1.616, 0.0895], [1.624, 0.088], [1.64, 0.092], [1.66, 0.0925], [1.69, 0.089], [1.712, 0.0925], [1.735, 0.094], [1.76, 0.0885], [1.785, 0.073], [1.805, 0.048], [1.817, 0.02], [1.822, 0]]);
const WIDE = curve([[1.597, 0.008], [1.601, 0.017], [1.608, 0.0265], [1.62, 0.039], [1.636, 0.0495], [1.655, 0.0585], [1.68, 0.0652], [1.71, 0.0675], [1.75, 0.0675], [1.785, 0.058], [1.805, 0.041], [1.817, 0.02], [1.822, 0.001]]);
const BACK = curve([[1.597, 0.05], [1.605, 0.03], [1.62, 0.005], [1.64, -0.03], [1.66, -0.06], [1.7, -0.083], [1.75, -0.085], [1.785, -0.07], [1.805, -0.05], [1.817, -0.025], [1.822, -0.002]]);
const MIDDLE = curve([[1.597, 0.062], [1.608, 0.045], [1.625, 0.022], [1.65, 0.005], [1.7, 0], [1.822, 0]]);
const [EYE_X, EYE_Y, EYE_WIDE] = [0.0302, 1.6978, 0.0168];
const [MOUTH_Y, MOUTH_WIDE] = [1.6352, 0.0205];

/** Of the opening of an eye: along it from -1 at the nose to 1, and its edges */
function eyeAt(x: number, y: number): { on: number; up: number; upper: number; lower: number } {
  const on = (Math.abs(x) - EYE_X) / EYE_WIDE;
  const open = Math.max(0, 1 - Math.abs(on) ** 2.3);
  return { on, up: y - EYE_Y - on * 0.0008, upper: 0.006 * open ** 0.85, lower: -0.0041 * open };
}
/** The edges of the lips and the line between them, from the middle to a corner */
const cupid = (x: number) => MOUTH_Y + 0.0072 * Math.max(0, 1 - (Math.abs(x) / MOUTH_WIDE) ** 1.7) + 0.0011 * Math.exp(-(((Math.abs(x) - 0.0052) / 0.0035) ** 2)) - 0.0012 * Math.exp(-((x / 0.0024) ** 2));
const lowerLip = (x: number) => MOUTH_Y - 0.0096 * Math.max(0, 1 - (Math.abs(x) / (MOUTH_WIDE * 0.96)) ** 2.3);
const between = (x: number) => MOUTH_Y + 0.0006 * Math.cos((x / MOUTH_WIDE) * Math.PI * 2);

/** How far the face stands out before the simple shape */
function relief(x: number, y: number): number {
  const side = Math.abs(x);
  const nose = curveOfNose(y);
  let out = nose[0] * Math.exp(-((Math.abs(x) / nose[1]) ** 2.2));
  out += 0.0062 * bump(side - 0.0098, y - 1.6605, 0.0042, 0.0046);
  out -= 0.0062 * bump(side - 0.028, y - 1.7, 0.015, 0.0085) + 0.003 * bump(side - 0.0145, y - 1.702, 0.006, 0.008);
  out += 0.0026 * bump(side - 0.029, y - 1.7155, 0.018, 0.005);
  out += 0.0036 * bump(side - 0.043, y - 1.676, 0.016, 0.012) - 0.0022 * bump(side - 0.041, y - 1.648, 0.012, 0.012);
  /* the furrow below the nose, the lips, and the chin */
  out -= 0.0012 * bump(x, y - 1.6475, 0.003, 0.004);
  const mouth = Math.max(0, 1 - (side / (MOUTH_WIDE * 1.15)) ** 2);
  out += mouth * (0.0056 * bump(0, y - (MOUTH_Y + 0.0036), 1, 0.0036) + 0.0062 * bump(0, y - (MOUTH_Y - 0.0046), 1, 0.0042) - 0.0034 * bump(0, y - between(x), 1, 0.0014));
  out -= 0.0016 * bump(side - 0.0225, y - MOUTH_Y, 0.004, 0.004);
  out += 0.0022 * bump(x, y - 1.609, 0.013, 0.008);
  /* the ball of the eye lies behind the lids */
  const eye = eyeAt(x, y);
  if (Math.abs(eye.on) < 1.35) {
    const outside = Math.max(eye.up - eye.upper, eye.lower - eye.up, (Math.abs(eye.on) - 1) * EYE_WIDE);
    out += 0.0044 * bump(0, eye.up, 1, 0.009) * Math.max(0, 1 - (eye.on / 1.3) ** 2);
    out += outside > 0 ? 0.0015 * Math.exp(-((outside / 0.0032) ** 2)) - 0.001 * Math.exp(-(((eye.up - eye.upper - 0.0046) / 0.0013) ** 2)) * limit(1.2 - Math.abs(eye.on)) : -0.0004;
  }
  return out;
}
const NOSE_HIGH = curve([[1.651, 0], [1.6545, 0.0075], [1.6585, 0.0155], [1.664, 0.0186], [1.672, 0.0152], [1.684, 0.0105], [1.696, 0.0066], [1.706, 0.003], [1.716, 0]]);
const NOSE_WIDE = curve([[1.65, 0.0078], [1.66, 0.0072], [1.668, 0.0062], [1.685, 0.0048], [1.705, 0.007]]);
const curveOfNose = (y: number): [high: number, wide: number] => [Math.max(0, NOSE_HIGH(y)), NOSE_WIDE(y)];

/** More rows and columns at the front of the face than behind the hair */
const HEIGHTS = curve([[0, CHIN], [0.08, 1.606], [0.78, 1.722], [0.9, 1.77], [1, CROWN]]);
const angleOf = (u: number) => {
  const side = u * 2 - 1;
  return Math.sign(side) * (Math.abs(side) < 0.76 ? (Math.abs(side) / 0.76) * 1.25 : mix(1.25, Math.PI, (Math.abs(side) - 0.76) / 0.24));
};
function onHead(u: number, v: number): Point {
  const [y, angle] = [HEIGHTS(v), angleOf(u)];
  const [x, forward] = [Math.sin(angle) * WIDE(y), Math.cos(angle)];
  const z = forward > 0 ? mix(MIDDLE(y), FRONT(y), forward ** 0.86) : mix(MIDDLE(y), BACK(y), -forward);
  return [x, y, z + (forward > 0.25 ? relief(x, y) * smooth(0.25, 0.5, forward) : 0)];
}

const rgb = (hex: number): Rgb => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const blend = (from: Rgb, to: Rgb, part: number): Rgb => [mix(from[0], to[0], part), mix(from[1], to[1], part), mix(from[2], to[2], part)];
export const SKIN = 0xcf9b7c;
const [SKIN_COLOR, SHADE, BLUSH, DARK, LIP, LIP_LIGHT] = [rgb(SKIN), rgb(0x8a4f3a), rgb(0xc4705a), rgb(0x1a0f0d), rgb(0xa8443e), rgb(0xd2857a)];
const [WHITE, IRIS, IRIS_LIGHT, IRIS_EDGE] = [rgb(0xd8d2cc), rgb(0x54798c), rgb(0x9cc0c8), rgb(0x1c2b36)];

/** The color of the face at a place */
function faceColor(x: number, y: number, z: number): Rgb {
  const side = Math.abs(x);
  let color = SKIN_COLOR;
  const lay = (over: Rgb, amount: number) => (color = blend(color, over, limit(amount)));
  lay(BLUSH, 0.24 * bump(side - 0.041, y - 1.672, 0.015, 0.012) + 0.22 * bump(x, y - 1.662, 0.012, 0.006) + 0.12 * bump(x, y - 1.606, 0.014, 0.008));
  /* soft shadows: beside the nose, in the corners of the eyes, below the cheeks, the lips and the chin */
  lay(SHADE, 0.34 * bump(side - 0.0145, y - 1.6985, 0.006, 0.012) + 0.2 * bump(side - 0.0125, y - 1.672, 0.004, 0.012) + 0.42 * bump(side - 0.0095, y - 1.6535, 0.008, 0.0022) + 0.12 * bump(side - 0.05, y - 1.642, 0.012, 0.016));
  lay(SHADE, 0.36 * bump(x, y - 1.6235, 0.014, 0.0026) + 0.5 * smooth(1.606, 1.597, y) + 0.4 * smooth(0.02, -0.01, z) + 0.5 * smooth(1.755, 1.775, y));
  lay([240, 200, 172], 0.16 * bump(x, y - 1.685, 0.0034, 0.016) + 0.2 * bump(side - 0.04, y - 1.684, 0.012, 0.005) + 0.16 * bump(x, y - 1.735, 0.03, 0.012));
  lay(DARK, 0.85 * bump(side - 0.0062, y - 1.6548, 0.0032, 0.0015));

  /* the lips */
  if (side < MOUTH_WIDE + 0.002 && Math.abs(y - MOUTH_Y) < 0.013) {
    const inside = Math.min(cupid(x) - y, y - lowerLip(x), (MOUTH_WIDE - side) * 0.7);
    lay(blend(LIP, LIP_LIGHT, 0.55 * bump(x, y - (MOUTH_Y - 0.0048), 0.009, 0.0018) + 0.25 * bump(side - 0.005, y - (MOUTH_Y + 0.0046), 0.005, 0.0012)), smooth(-0.0003, 0.0009, inside) * 0.92);
    lay(rgb(0x4a1614), smooth(0.0011, 0.0003, Math.abs(y - between(x))) * smooth(MOUTH_WIDE + 0.001, MOUTH_WIDE - 0.002, side) * 0.85);
  }

  /* the brows, thin towards the temples */
  const brow = (side - 0.0125) / 0.037;
  if (brow > -0.1 && brow < 1.1) {
    const middle = 1.7118 + 0.0072 * Math.sin(limit(brow) ** 0.9 * 2.3) - brow * 0.0018;
    const thick = mix(0.0021, 0.0006, limit(brow) ** 1.3);
    const hairs = 0.86 + 0.14 * Math.sin((side * 1.4 + y) * 5200);
    lay(rgb(0x20130f), smooth(thick + 0.0008, thick - 0.0006, Math.abs(y - middle)) * smooth(-0.08, 0.12, brow) * smooth(1.05, 0.9, brow) * hairs * 0.9);
  }

  /* the eyes, with dark make-up around them */
  const eye = eyeAt(x, y);
  if (Math.abs(eye.on) < 1.9 && Math.abs(eye.up) < 0.02) {
    lay(rgb(0x4a2620), 0.62 * Math.exp(-((Math.max(0, eye.up - eye.upper) / 0.0042) ** 2)) * smooth(-0.004, 0.001, eye.up) * smooth(1.75, 0.8, Math.abs(eye.on)));
    lay(rgb(0x5a3027), 0.42 * Math.exp(-((Math.max(0, eye.lower - eye.up) / 0.0026) ** 2)) * smooth(1.5, 0.7, Math.abs(eye.on)));
    const inside = Math.min(eye.upper - eye.up, eye.up - eye.lower);
    if (Math.abs(eye.on) < 1 && inside > 0) {
      const [across, up] = [side - EYE_X + 0.0004, y - EYE_Y - 0.0008];
      const away = Math.hypot(across, up);
      let ball = blend(WHITE, rgb(0xb0806f), 0.6 * smooth(0.6, 1, Math.abs(eye.on)));
      const streaks = 0.5 + 0.5 * Math.sin(Math.atan2(up, across) * 23);
      ball = blend(ball, blend(blend(IRIS, IRIS_LIGHT, limit(0.35 - up * 130) * (0.6 + streaks * 0.4)), IRIS_EDGE, smooth(0.0042, 0.0054, away)), smooth(0.0061, 0.0054, away));
      ball = blend(ball, DARK, smooth(0.0026, 0.002, away));
      /* the shadow of the upper lid, and a light that is reflected */
      ball = blend(ball, DARK, 0.62 * smooth(0.0036, 0, eye.upper - eye.up));
      ball = blend(ball, [255, 255, 255], smooth(0.0014, 0.0008, Math.hypot(x - Math.sign(x) * EYE_X - 0.0018, up - 0.0016)) * 0.95);
      color = blend(color, ball, smooth(0, 0.0005, inside));
    }
    /* the lashes: a line that is thick above, and drawn out to the side */
    const wing = eye.on > 0.75 ? (eye.on - 0.75) * 0.0052 : 0;
    const line = Math.abs(eye.up - eye.upper - 0.0005 - wing);
    lay(DARK, smooth(0.0017, 0.0007, line / mix(0.65, 1.15, limit((eye.on + 1) / 1.6))) * smooth(-1.02, -0.8, eye.on) * smooth(1.42, 1.08, eye.on) * 0.97);
    lay(DARK, smooth(0.001, 0.0002, Math.abs(eye.up - eye.lower)) * smooth(1, 0.8, Math.abs(eye.on)) * 0.6);
  }
  return color;
}

function picture(width: number, height: number, colorAt: (u: number, v: number) => Rgb): DataTexture {
  const data = new Uint8Array(width * height * 4);
  for (let index = 0; index < width * height; index++) data.set([...colorAt(((index % width) + 0.5) / width, (Math.floor(index / width) + 0.5) / height).map(Math.round), 255], index * 4);
  const texture = new DataTexture(data, width, height);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}
/** Made once, when it is needed for the first time */
function once<T>(make: () => T): () => T {
  let made: T | undefined;
  return () => (made ??= make());
}
const facePicture = once(() => picture(640, 640, (u, v) => faceColor(...onHead(u, v))));

/* ---- the hair ---- */

/** Fine strands, lighter and darker. They run from the bottom to the top of the picture. */
const strands = once(() => {
  const random = createRandom(7);
  const width = 512;
  const noise = (count: number) => {
    const values = Array.from({ length: count }, random);
    return (u: number) => {
      const at = u * count;
      return mix(values[Math.floor(at) % count], values[(Math.floor(at) + 1) % count], smooth(0, 1, at % 1));
    };
  };
  const [broad, middle, fine] = [noise(24), noise(90), noise(256)];
  const texture = picture(width, 64, (u, v) => {
    const shifted = u + Math.sin(v * Math.PI * 2) * 0.004;
    const light = 0.42 + 0.22 * broad((shifted + 1) % 1) + 0.22 * middle((shifted + 1) % 1) + 0.2 * fine((shifted + 1) % 1) ** 2;
    return [255 * limit(light), 255 * limit(light * 0.96), 255 * limit(light * 0.94)];
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
});

/** A flat lock along a line, bent around the head and pointed at its end */
function lock(line: Point[], wide: number, phase: number, window: number, wave: number): BufferGeometry {
  const path = new CatmullRomCurve3(line.map((point) => new Vector3(...point)), false, "centripetal");
  const [columns, rows] = [6, 30];
  const steps = Array.from({ length: rows + 1 }, (_, row) => {
    const part = row / rows;
    const [center, along] = [path.getPointAt(part), path.getTangentAt(part)];
    /* away from the middle of the head, and of the neck below it */
    const out = new Vector3(center.x, Math.max(0, center.y - 1.72) * 1.6, center.z + 0.025);
    out.addScaledVector(along, -out.dot(along)).normalize();
    const across = new Vector3().crossVectors(along, out).normalize();
    const loose = smooth(0.3, 0.75, part);
    center.addScaledVector(across, Math.sin(part * 14 + phase) * wave * loose).addScaledVector(out, Math.cos(part * 14 + phase) * wave * 0.6 * loose);
    const size = wide * mix(0.55, 1, smooth(0, 0.25, part)) * (1 - smooth(0.68, 1, part) ** 1.4 * 0.97);
    return { center, out, across, size };
  });
  return sheet(columns, rows, (u, v) => {
    const { center, out, across, size } = steps[Math.round(v * rows)];
    const side = u * 2 - 1;
    const place = center.clone().addScaledVector(across, side * size).addScaledVector(out, -(side ** 2) * size * 0.42);
    return [place.x, place.y, place.z];
  }, (u, v) => [window + u * wide * 4.2, v * 0.9]);
}

function hair(): BufferGeometry {
  const random = createRandom(31);
  const locks: BufferGeometry[] = [];
  const add = (line: Point[], wide: number, place: number, wave = 0.007) => locks.push(lock(line, wide * (0.85 + random() * 0.3), place * 2.2 + random() * 0.9, random(), wave));
  /* from the parting and the crown to the back and the sides, in three layers */
  for (const [layer, count] of [30, 30, 24].entries()) {
    for (let index = 0; index < count; index++) {
      const angle = mix(0.4, 1.62, (index + random() * 0.7) / count) * Math.PI;
      const [x, z] = [Math.sin(angle), Math.cos(angle)];
      const more = layer * 0.0045 + random() * 0.003;
      const end = 1.375 + layer * 0.03 + random() * 0.05 + Math.abs(x) ** 4 * 0.06;
      const isFront = z > 0.05;
      /* over the shoulders they lie before or behind the body */
      const low = isFront ? 0.075 : -0.165 - more;
      add([
        [-0.028 + x * 0.004, 1.814, 0.014 + z * 0.036], [x * 0.05 - 0.012, 1.833 + more, z * 0.058 - 0.004], [x * (0.087 + more), 1.798, z * 0.09 - 0.01], [x * (0.103 + more), 1.725, z * 0.1 - 0.018],
        [x * (0.113 + more), 1.64, z * (z > 0 ? 0.07 : 0.106) - 0.03], [x * 0.121, 1.56, isFront ? mix(0.02, 0.05, z) : mix(-0.05, -0.142 - more, limit(-z * 1.6))], [x * 0.108, 1.48, mix(low, z * 0.1 - 0.06, 0.12)], [x * 0.1 + (random() - 0.5) * 0.02, end, low],
      ], 0.023, x * 0.8, 0.016);
    }
  }
  /* over the forehead to her left, down beside the face and onto the chest */
  for (let index = 0; index < 18; index++) {
    const on = (index + random() * 0.5) / 18;
    const up = Math.sin(on * Math.PI) * 0.007 + random() * 0.006;
    add([
      [-0.044, 1.776 + on * 0.041, 0.074 - on * 0.051], [-0.008 + on * 0.01, 1.788 + on * 0.044 + up, 0.092 - on * 0.055], [0.031 + on * 0.025, 1.768 + on * 0.045 + up, 0.094 - on * 0.055 + up], [0.053 + on * 0.037, 1.728 + on * 0.016, 0.082 - on * 0.045 + up],
      [0.062 + on * 0.045 + up * 0.5, 1.68, 0.07 - on * 0.045], [0.066 + on * 0.052, 1.61, 0.066 - on * 0.045], [0.072 + on * 0.045, 1.54, 0.085 - on * 0.04], [0.072 + on * 0.05, 1.46, 0.128 - on * 0.03], [0.07 + on * 0.045 + random() * 0.012, 1.375 + random() * 0.05, 0.138 - on * 0.025],
    ], 0.021, on * 1.6, 0.017);
  }
  /* to her right */
  for (let index = 0; index < 13; index++) {
    const on = (index + random() * 0.5) / 13;
    const up = random() * 0.007;
    add([
      [-0.012, 1.782 + on * 0.036, 0.08 - on * 0.056], [-0.045 - on * 0.013, 1.774 + on * 0.047 + up, 0.079 - on * 0.05], [-0.063 - on * 0.025 - up, 1.732 + on * 0.018, 0.07 - on * 0.045], [-0.07 - on * 0.036 - up, 1.68, 0.056 - on * 0.045],
      [-0.075 - on * 0.038, 1.61, 0.046 - on * 0.05], [-0.086 - on * 0.024, 1.55, 0.048 - on * 0.07], [-0.094 - on * 0.015, 1.485 + random() * 0.03, 0.062 - on * 0.1],
    ], 0.02, on * 1.6, 0.015);
  }
  /* what is seen between the locks */
  const under = sheet(28, 16, (u, v) => {
    const [angle, y] = [(u - 0.5) * Math.PI * 2, mix(1.6, 1.827, v)];
    const forward = Math.cos(angle);
    const round = Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 1.72) / 0.108) ** 2.4));
    const front = y > 1.766 ? 0.088 : -0.005;
    return [Math.sin(angle) * 0.083 * round, y, forward > 0 ? forward * front * round : forward * 0.094 * round - 0.008];
  }, (u, v) => [u * 0.4, v]);
  const nape = sheet(16, 10, (u, v) => {
    const [side, y] = [u * 2 - 1, mix(1.42, 1.66, v)];
    return [side * mix(0.07, 0.085, v), y, mix(-0.158, -0.094, v) + side ** 2 * 0.03];
  }, (u, v) => [u * 0.4, v]);
  return mergeGeometries([under, nape, ...locks]);
}

/* ---- */

/** Everything on the head and the neck, for a figure whose width is multiplied by the number later */
export function sabethaHead(narrow: number): Part[] {
  const wide = (geometry: BufferGeometry) => geometry.scale(1 / narrow, 1, 1 / narrow);
  /* the mannequin looks down a bit while it stands */
  const raised = (geometry: BufferGeometry) => wide(geometry.translate(0, -1.62, 0).rotateX(-0.13).translate(0, 1.62, 0));
  return [
    { bone: "head", finish: "cloth", tint: 0xffffff, picture: { map: facePicture, roughness: 0.55 }, build: () => raised(sheet(132, 128, onHead)) },
    { bone: "head", finish: "cloth", tint: 0x32271f, picture: { map: strands, roughness: 0.62 }, build: () => raised(hair()) },
    {
      bone: "neck", finish: "cloth", tint: SKIN,
      build: () => wide(sheet(40, 16, (u, v) => {
        const [angle, y] = [(u - 0.5) * Math.PI * 2, mix(1.46, 1.655, v)];
        const radius = mix(0.066, 0.043, smooth(1.46, 1.55, y));
        /* the two muscles that meet at the pit of the throat */
        const muscle = 0.0028 * Math.exp(-(((Math.abs(angle) - mix(0.28, 1.5, v)) / 0.2) ** 2)) - 0.003 * bump(angle, y - 1.515, 0.22, 0.014);
        return [Math.sin(angle) * (radius + muscle), y, Math.cos(angle) * (radius + muscle) * 1.02 + mix(-0.03, 0.006, v)];
      })),
    },
  ];
}
