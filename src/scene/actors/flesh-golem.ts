/*
 * The flesh golem of a necromancer. The sizes are measured from the model of the game (species 1792), which stands upright there.
 * Numbers are inches of that model. The hunched pose has the joints of its idle animation, with both sides made equal.
 */
import { Color, Matrix4, Quaternion, Vector3, type BufferGeometry } from "three";
import { cone, loft, mirror, onSide, tinted, tube, type Station } from "../figure/geometry.ts";
import { painted } from "./creature.ts";
import { all, both, lunging, nodding, Sculpture, striking, trudging, type Limb } from "./sculpture.ts";

type Point = [x: number, y: number, z: number];
const INCH = 0.0254;

/* The back is straight up to the waist, and from there it bends forward until the ribs. */
const WAIST = 56;
const BEND = 16;
const HUNCH = 1.15;
/** The bent legs hold the body lower and further back than the upright ones */
const CROUCH: Point = [0, -16, -17];
/** Where a place of the upright body is in the hunched one */
function hunched([x, y, z]: Point): Point {
  const up = Math.min(BEND, Math.max(0, y - WAIST));
  const angle = (up / BEND) * HUNCH;
  const rest = Math.max(0, y - WAIST - BEND);
  const out = z - 3;
  const reach = BEND / HUNCH;
  return [x, Math.min(y, WAIST) + reach * Math.sin(angle) + rest * Math.cos(angle) - out * Math.sin(angle), 3 + reach * (1 - Math.cos(angle)) + rest * Math.sin(angle) + out * Math.cos(angle)];
}
/** Moves each corner of a shape, and turns inches into meters */
function placed(geometry: BufferGeometry, to: (place: Point) => Point, [x, y, z]: Point = [0, 0, 0]): BufferGeometry {
  const { position } = geometry.attributes;
  for (let index = 0; index < position.count; index++) {
    const place = to([position.getX(index), position.getY(index), position.getZ(index)]);
    position.setXYZ(index, (place[0] - x) * INCH, (place[1] - y) * INCH, (place[2] - z) * INCH);
  }
  return geometry;
}
const asItIs = (place: Point) => place;

/** Hip, knee, ankle and ball of the left foot in the upright body, and in the crouching one */
const LEG: Point[] = [[8.3, 50, 5.5], [8.3, 28, 6.3], [8.3, 15.7, -5.1], [8.3, 3.5, 1.2]];
const BENT: Point[] = [[7.9, 33.9, -12.2], [16.7, 21.5, 2], [14.6, 14, -10], [18.3, 3.5, -3.1]];
/** The turn from one direction to another */
const turn = (from: Vector3, to: Vector3) => new Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize());
const between = (from: Point, to: Point) => new Vector3(...to).sub(new Vector3(...from));
const LEG_TURNS = LEG.map((joint, index) => (index < 3 ? turn(between(joint, LEG[index + 1]), between(BENT[index], BENT[index + 1])) : new Quaternion()));
/** Where a place of the upright leg is in the bent one. Around a joint it is between the two bones. */
function crouched(place: Point): Point {
  const sum = new Vector3();
  let left = 1;
  for (let index = 3; index >= 0; index--) {
    const part = index ? left * rise(LEG[index][1] + 3, LEG[index][1] - 3, place[1]) : left;
    left -= part;
    sum.addScaledVector(between(LEG[index], place).applyQuaternion(LEG_TURNS[index]).add(new Vector3(...BENT[index])), part);
  }
  return [sum.x, sum.y, sum.z];
}

const FLESH = new Color(0x48211c);
const MUSCLE = new Color(0x35232c);
const DARK = new Color(0x200a0c);
const RED = new Color(0x7e1a14);
const SCALE = new Color(0x7a443f);
const BONE = new Color(0xb09a82);
const PALE = new Color(0xb98a78);
const HAND = new Color(0x9a6c55);
const CLAW = new Color(0x3b3820);

const mix = (from: Color, to: Color, part: number) => from.clone().lerp(to, Math.min(1, Math.max(0, part)));
const rise = (from: number, to: number, value: number) => Math.min(1, Math.max(0, (value - from) / (to - from)));
/** From 0 in a gap to 1 between two of them */
const segment = (value: number) => Math.min(1, Math.abs(((value % 1) + 1) % 1 - 0.5) * -4 + 2.1);
/** The same with gaps that are as wide as what is between them */
const stripe = (value: number) => rise(0.35, 0.65, 0.5 - Math.cos(value * Math.PI * 2) * 0.5);
const colored = (geometry: BufferGeometry, color: Color) => tinted(geometry, () => [0, [[0, color.getHex()]]]);
/** A spike from a place in a direction */
const spike = ([x, y, z]: Point, to: Point, radius: number, color: Color) => {
  const along = new Vector3(to[0] - x, to[1] - y, to[2] - z);
  const height = along.length();
  const up = along.normalize();
  const side = new Vector3(up.y, -up.x, 0.01).normalize();
  return colored(cone(radius, height, 6).translate(0, height / 2, 0).applyMatrix4(new Matrix4().makeBasis(side, up, side.clone().cross(up)).setPosition(x, y, z)), color);
};

/** The crest from its end above the lower back over the neck to the head: plates on top, bare ribs at the sides, and red scales at the rear */
function crest(): BufferGeometry {
  const stations: Station[] = [[0, 71, -22, 4, 3.8], [0, 78, -19.5, 6, 6], [0, 87, -16, 8.2, 7.5], [0, 94, -10.5, 11, 9.6], [0, 100, -2.5, 12.2, 11.4], [0, 104, 7.5, 11, 12], [0, 106.5, 17, 7, 9.6]];
  return loft(stations, {
    sides: 48,
    steps: 18,
    round: 0.8,
    skin: (angle, along) => {
      /* 0 at the ridge, 1 at the throat */
      const down = Math.abs(((angle / (Math.PI * 2) + 0.25) % 1) - 0.5) * 2;
      /* it is narrow at the top */
      const slim = 1 - 0.28 * rise(0.6, 0.12, down);
      if (down < 0.09) {
        const plate = segment(along * 19 + 0.4);
        return [mix(DARK, mix(SCALE, BONE, 0.45 * rise(0.05, 0.4, along) * rise(1, 0.8, along)), plate), slim + (0.24 + plate * 0.05) * rise(1, 0.85, along)];
      }
      if (along < 0.34) {
        const scales = segment(along * 26) * segment(down * 11 + Math.floor(along * 26) * 0.5);
        return [mix(DARK, mix(RED, SCALE, along * 2), 0.2 + scales * 0.8), slim * (0.97 + scales * 0.05)];
      }
      if (down < 0.34) {
        const plate = segment(along * 19 - down * 2.4);
        return [mix(DARK, SCALE, plate), slim * (0.98 + plate * 0.05)];
      }
      const bare = rise(0.34, 0.4, along) * rise(1, 0.94, along) * rise(0.86, 0.72, down);
      const rib = stripe(along * 15 + down * 1.6) * bare;
      return [mix(mix(DARK, FLESH, 0.4), BONE, rib), slim * (0.93 + rib * 0.09)];
    },
  });
}

/** The chest down to the hips, with purple muscles beside the crest */
function trunk(): BufferGeometry {
  const stations: Station[] = [[0, 96, 4, 7, 8], [0, 90, 3, 13, 11.5], [0, 83, 3, 16, 13.5], [0, 75, 3.2, 15.5, 14], [0, 67, 3.6, 12.2, 11], [0, 60, 3.6, 9.4, 8.8], [0, 54, 2.6, 12.5, 9], [0, 48, 2, 13.4, 8.6], [0, 42, 3, 7, 6]];
  return loft(stations, {
    sides: 36,
    steps: 5,
    round: 0.6,
    skin: (angle, along) => {
      const front = Math.sin(angle);
      const back = rise(0.1, -0.7, front);
      const lump = Math.sin(angle * 9 + along * 21) * Math.sin(along * 27 + angle * 4);
      const upper = rise(0.72, 0.5, along);
      return [mix(mix(DARK, FLESH, 0.75 + lump * 0.2), MUSCLE, back * upper), 1 + lump * 0.05 * upper];
    },
  });
}
/** The ribbed seam along the back, and the fins of the ribs that stick out below the crest */
function spine(): BufferGeometry[] {
  const seam = loft([[0, 78, -6, 1.4, 1.2], [0, 70, -8.4, 1.5, 1.4], [0, 60, -4.9, 1.7, 1.4], [0, 54, -6, 1.8, 1.4], [0, 48, -6.4, 1.6, 1.4], [0, 43, -3.6, 0.8, 0.8]], { sides: 10, steps: 16, skin: (_, along) => {
    const ringed = segment(along * 22);
    return [mix(DARK, mix(SCALE, BONE, 0.5), ringed), 0.85 + ringed * 0.2];
  } });
  const fin = loft([[7.5, 77, -6, 1.2, 3], [8, 70, -8.6, 1.9, 4.6], [7.8, 64.5, -11, 1.5, 3.6], [7.2, 61.5, -13, 0.4, 0.8]], { sides: 20, steps: 6, round: 0.6, skin: (angle, along) => [mix(DARK, mix(FLESH, BONE, 0.4), 0.2 + 0.75 * stripe(Math.sin(angle) * 1.6 + along * 0.6))] });
  return [seam, fin, mirror(fin)];
}

function head(): BufferGeometry[] {
  const skull = loft([[0, 107, 15, 6.5, 8.5], [0, 106.5, 19, 8, 9.6], [0, 105, 25, 7.6, 9], [0, 104, 29.5, 5.8, 7.6], [0, 105.6, 33, 4.5, 5], [0, 106, 35.6, 4, 4]], {
    sides: 32,
    steps: 8,
    round: 0.5,
    skin: (angle, along) => {
      const top = Math.sin(angle);
      const side = Math.abs(Math.cos(angle));
      /* the skull is a pale mask with a jagged edge over dark flesh, and the mouth is a dark line below it */
      const edge = 0.2 + 0.05 * Math.sin(angle * 11) + 0.04 * Math.sin(angle * 5 + 1);
      const mask = rise(edge - 0.03, edge + 0.03, along);
      const patch = rise(-0.2, 0.7, Math.sin(along * 11 + side * 6) + Math.sin(side * 13 - along * 7) * 0.6);
      const mouth = rise(0.1, 0.03, Math.abs(top + 0.5 - (along - 0.5) * 0.35)) * mask * rise(0.2, 0.4, along);
      const skull = mix(mix(FLESH, SCALE, 0.8), PALE, patch * rise(-0.6, 0.3, top));
      const color = mix(mix(mix(DARK, FLESH, 0.5), skull, mask), DARK, mouth);
      return [mix(color, RED, rise(0.62, 0.78, along)), (0.94 + mask * 0.08) * (1 - mouth * 0.08) + (along > 0.7 ? segment(along * 13) * 0.07 : 0)];
    },
  });
  const horn = loft([[0, 106, 35, 3.7, 3.8], [0, 105.2, 41, 3, 3], [0, 104, 48, 1.7, 1.7], [0, 103.4, 56, 0.1, 0.1]], {
    sides: 12,
    steps: 12,
    skin: (_, along) => {
      const ringed = segment(along * 15);
      return [mix(new Color(0x5c4a32), new Color(0xbfae88), ringed), 0.93 + ringed * 0.1];
    },
  });
  const small = loft([[0, 111, 23.5, 3.2, 3], [0, 115, 24.5, 1.9, 1.9], [0, 120, 28, 0.1, 0.1]], { sides: 10, steps: 8, skin: (_, along) => [mix(DARK, new Color(0x6d5646), segment(along * 7))] });
  const jaw = both((side) => [0, 1, 2, 3, 4].map((index) => spike([side * (1 + index * 1.25), 97.6 + index * 0.5, 30 - index * 2.4], [side * (1 + index * 1.35), 93.4 + (index % 2) * 1.6, 30.4 - index * 2.5], 0.75, BONE))).flat();
  const eyes = both((side) => colored(cone(0.9, 1.6, 6).rotateX(Math.PI / 2).translate(side * 6, 107.5, 29.4), DARK));
  return [skull, horn, small, ...jaw, ...eyes];
}

/** The left arm at the shoulder. The game holds the elbow behind the body, and the club in front of it. */
const SHOULDER: Point = [17, 85, 1];
const ELBOW: Point = [26, 63, 1];
function upperArm(): BufferGeometry[] {
  const arm = loft([[14, 87, 1, 4, 6], [17.5, 83, 1.5, 5.4, 6.6], [20.5, 75, 1.8, 4.4, 5.4], [24, 67, 1.2, 4, 5], [26.4, 62, 1, 3.6, 4.6]], {
    sides: 28,
    round: 0.9,
    skin: (angle, along) => {
      /* long pale sinews along the back of it */
      const sinew = rise(0.2, -0.5, Math.sin(angle)) * stripe(angle * 1.45) * rise(1, 0.8, along);
      return [mix(mix(FLESH, MUSCLE, along * 0.8), PALE, sinew * 0.8), 1 + sinew * 0.05];
    },
  });
  return [arm, spike([20, 84, -3.6], [19, 91, -5.4], 1.8, BONE)];
}
function club(): BufferGeometry[] {
  const hand = loft([[26, 64, 1, 3.7, 4.6], [29, 57, 1.4, 4.4, 5], [31.5, 51, 2.4, 4.7, 5.4], [35, 43, 5.2, 4.8, 7.2], [36, 36, 5, 4.4, 6.8], [37, 29, 6, 2.9, 4], [37.3, 26, 6, 2.2, 2.8]], {
    sides: 24,
    steps: 6,
    round: 0.9,
    skin: (angle, along) => {
      const patch = Math.sin(angle * 4 + along * 9) * Math.sin(along * 23 - angle * 2);
      return [mix(mix(mix(MUSCLE, FLESH, 0.5), HAND, rise(0.1, 0.5, along)), FLESH, 0.25 + patch * 0.25)];
    },
  });
  /* sinews cross each other over the flat side, like a web */
  const web = [[[33.2, 57, 0], [37.6, 46, 7], [38.4, 33, 9]], [[34.6, 54, 4], [39, 45, 3.6], [39.6, 36, 0.6]], [[37, 48, -0.4], [39.8, 41, 4.6], [38.8, 32, 6.4]], [[36, 50, 7], [39.4, 43, 6], [39.4, 38.5, 1]]].map((line) => colored(tube(line as Point[], [0.35, 0.6, 0.3], 6), mix(HAND, PALE, 0.35)));
  const teeth = [[50, -2.4, 1], [46.5, -2, 1.2], [43, -2, 1.5], [39.5, -1.8, 1.8], [35.5, -1.6, 2.2]].map(([y, z, size]) => spike([35.5 - (y - 35) * 0.28, y, z + 1.4], [34.5 - (y - 35) * 0.28, y - 0.6, z - size * 1.5], size * 0.95, new Color(0x8d9894)));
  const claw = loft([[37.2, 28, 6.2, 2.6, 3.4], [37, 23, 5.6, 1.9, 2.3], [35, 16, 1.6, 0.1, 0.1]], { sides: 10, skin: (_, along) => [mix(CLAW, new Color(0x1c1a10), along)] });
  return [hand, claw, ...web, spike([38, 41, 10.4], [39.6, 47.5, 13], 2.1, PALE), ...teeth];
}

function leg(): BufferGeometry[] {
  const thigh = loft([[8.6, 50, 1.5, 5.6, 7], [8.8, 44, 3.6, 5.8, 7], [8.8, 36, 7.6, 5, 6], [8.4, 28, 11, 4.2, 4.6], [8.3, 24.5, 11, 3.6, 3.8]], {
    sides: 20,
    round: 0.9,
    skin: (angle, along) => [mix(DARK, FLESH, 0.45 + 0.55 * stripe(angle * 0.96 + along * 0.4))],
  });
  const shin = loft([[8.3, 28, 11, 3.8, 4.2], [8.3, 23, 7, 4, 4.4], [8.5, 17, 0, 3.2, 3.8], [8.6, 12, -4, 2.8, 3.6], [8.6, 7, -2.4, 2.6, 3], [8.6, 3, 2, 3.6, 2.4], [8.6, 2, 6, 4, 1.9]], {
    sides: 18,
    round: 0.9,
    skin: (angle, along) => [mix(mix(DARK, FLESH, 0.5 + 0.5 * stripe(angle * 0.96)), HAND, rise(0.55, 1, along) * (0.35 + 0.3 * Math.abs(Math.sin(angle * 3))))],
  });
  const toes = [-2.5, 0, 2.5].map((x) => tube([[8.6 + x * 0.8, 2.2, 5], [8.6 + x * 1.2, 2, 9], [8.6 + x * 1.35, 0.8, 13 - Math.abs(x) * 0.6]], [1.9, 1.7, 0.2], 7));
  return [thigh, shin, ...toes.map((toe) => tinted(toe, (_x, _y, z) => [z, [[7, 0x7a4c3a], [9.6, 0x8d6248], [10.6, BONE.getHex()]]]))];
}

/** The parts of a body on the left, for one of its two sides and relative to its joint */
const limb = (side: 1 | -1, parts: BufferGeometry[], joint: Point, turned: Quaternion) => onSide(side, parts.map((part) => placed(part, asItIs, joint).applyQuaternion(turned)));
const meters = ([x, y, z]: Point, side: 1 | -1 = 1): Point => [x * side * INCH, y * INCH, z * INCH];

export function playerGolem(scale: number): Sculpture {
  const skin = painted({ roughness: 0.5 }, { contrast: 0.6, depth: 0.6 });
  const hips: Point = [0, 50, 3];
  const neck = hunched([0, 102, 12]);

  const body: Limb = {
    at: meters([0, hips[1] + CROUCH[1], hips[2] + CROUCH[2]]),
    motion: all((part, { time }) => void (part.position.y = Math.sin(time * 1.4) * 0.012), lunging(0.14)),
    shapes: [[skin, ...[crest(), trunk(), ...spine()].map((part) => placed(part, hunched, hips))]],
    limbs: [
      { at: meters([0, neck[1] - hips[1] + 2.5, neck[2] - hips[2]]), motion: nodding(0.3), shapes: [[skin, ...head().map((part) => placed(part, hunched, neck).rotateX(-0.85))]] },
      ...both((side): Limb => {
        const shoulder = hunched(SHOULDER);
        /* outward and backward to the elbow, then forward */
        const back = turn(new Vector3(0.21, -0.49, 0), new Vector3(0.355, -0.23, -0.22));
        const front = turn(new Vector3(0.18, -0.44, 0), new Vector3(0.07, -0.235, 0.39));
        const elbow = between(SHOULDER, ELBOW).applyQuaternion(back);
        return {
          at: meters([shoulder[0], shoulder[1] - hips[1], shoulder[2] - hips[2]], side),
          motion: striking(side, 0.7),
          shapes: [[skin, ...limb(side, upperArm(), SHOULDER, back)]],
          limbs: [{ at: meters([elbow.x, elbow.y, elbow.z], side), motion: (part, { strike }) => void (part.rotation.x = -strike * 0.6), shapes: [[skin, ...limb(side, club(), ELBOW, front)]] }],
        };
      }),
    ],
  };
  const legs = both((side): Limb => ({
    at: meters(BENT[0], side),
    motion: trudging(side > 0 ? 0 : 1, 0.45),
    shapes: [[skin, ...onSide(side, leg().map((part) => placed(part, crouched, BENT[0])))]],
  }));
  return new Sculpture({ height: 2.15, limbs: [body, ...legs] }, scale);
}
