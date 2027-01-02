/* Keep Construct, after docs/bosses/real_boss_models/kc.png: ruins of a keep that hang in the air around a crack of crimson magic. His face is split in two,
 * and so is his miter. A brazier burns on his right shoulder, and his left arm hangs from a large bowl. */
import { BufferAttribute, BufferGeometry, type Group } from "three";
import { headOf } from "../../figure/face.ts";
import { ball, cone, crag as roughCrag, join, onSide, sheet, tube } from "../../figure/geometry.ts";
import { blend, rgb } from "../../figure/painting.ts";
import { addRelief } from "../../relief.ts";
import { burning, cracked, glowing, painted, rough } from "../creature.ts";
import { all, around, both, floating, nodding, Sculpture, stepping, striking, turning, type Limb, type Moment, type Motion } from "../sculpture.ts";
import type { Point } from "./bones.ts";
import { arch, block, BROWN, bump, CARVED, curve, DARK, drum, fluted, GRAY, hewn, mix, PALE, rock, scroll, sided, smooth, type Tone } from "./masonry.ts";
import { collect, jointed, picture, type Pieces } from "./traced.ts";

const ease = (share: number) => share * share * (3 - 2 * share);
/** Back to where it belongs, before other motions add something */
const resting: Motion = (part) => {
  part.position.set(0, 0, 0);
  part.rotation.set(0, 0, 0);
};
const TOWER_DROP = 35086;
const [SWIPE, BACKHAND] = [35047, 35142];
/** How high he jumps for it, in meters before his size */
const TOWER_DROP_JUMP = 2.4;
/** Phantasmal Blades, with the angle of the first blade. Three of them start behind him, as encounters/stronghold.ts draws them. */
const BLADE_START: Record<number, number> = { 35064: 0, 35137: 0, 34971: Math.PI };
const rise = (from: number, to: number, value: number) => ease(Math.min(1, Math.max(0, (value - from) / (to - from))));

/** How far he has turned with the blades. They jump on by an eighth of a circle each second, as they are drawn. */
function turned(first: number, since: number): number {
  let angle = first * rise(0.2, 1.8, since) * (1 - rise(10.4, 12, since));
  for (let step = 1; step <= 8; step++) angle += (Math.PI / 4) * rise(step + 0.95, step + 1.25, since);
  return angle;
}

/** The times are those of the logs, in seconds since the cast started. */
function posed({ pose: { action } }: Moment) {
  /* reach and cross turn the right arm back or ahead and to his left, counter lifts the left one. The arm rests spread out, so cross is needed to hang it down. */
  const pose = { raise: 0, slam: 0, air: 0, down: 0, lean: 0, spread: 0, blades: 0, turn: 0, reach: 0, cross: 0, counter: 0 };
  const since = action?.since ?? 0;
  if (!since) return pose;
  /* to 0 before the cast ends, so that one that ends early leaves no jump */
  const share = rise(0, 0.5, since / action!.progress - since);
  if (action!.skill === TOWER_DROP) {
    /* the hits come after 2.6 seconds */
    const crouch = rise(0, 0.5, since) * (1 - rise(0.6, 0.9, since));
    const impact = rise(2.45, 2.6, since) * (1 - rise(3, 4, since));
    pose.raise = rise(0.5, 1.5, since) * (1 - rise(3.1, 4.1, since)) * share;
    pose.slam = rise(2.3, 2.6, since);
    pose.air = rise(0.7, 1.7, since) * (1 - Math.min(1, Math.max(0, (since - 2.25) / 0.35)) ** 2) * share;
    pose.down = (crouch * 0.14 + impact * 0.26) * share;
    pose.lean = (crouch * 0.15 + impact * 0.4) * share;
    pose.spread = impact * 0.18 * share;
  }
  /* both after the game's animations, which have his right arm strike. It hits after 0.4 seconds, and after 1.15 with the backhand. */
  if (action!.skill === SWIPE) {
    const back = rise(0, 0.3, since), through = rise(0.3, 0.6, since), held = (1 - rise(0.9, 1.4, since)) * share;
    pose.reach = mix(back * 0.9, -1.5, through) * held;
    pose.cross = mix(back * 0.3, 1.2, through) * held;
    pose.counter = rise(0.1, 0.5, since) * held;
  }
  if (action!.skill === BACKHAND) {
    const across = rise(0, 0.8, since), fling = rise(0.9, 1.15, since), held = (1 - rise(1.6, 2.5, since)) * share;
    pose.reach = mix(across * -1.3, 1.3, fling) * held;
    pose.cross = mix(across * 1.2, 0.5, fling) * held;
    pose.counter = fling * held;
    pose.lean = -0.35 * fling * held;
  }
  const first = BLADE_START[action!.skill ?? 0];
  if (first !== undefined) {
    pose.blades = rise(0, 1.8, since) * (1 - rise(10.3, 11.8, since)) * share;
    pose.spread = pose.blades * 0.2;
    /* whole turns are taken off as of when the fade starts, so that it goes the short way back without a jump */
    const whole = Math.round(turned(first, since / action!.progress - 0.5) / (Math.PI * 2)) * Math.PI * 2;
    pose.turn = (turned(first, since) - whole) * share;
  }
  return pose;
}
/** A pose of a skill on top of what a part does anyway, without the strike that every skill has otherwise */
const during = (motion: Motion, extra: (part: Group, pose: ReturnType<typeof posed>) => void): Motion => (part, moment) => {
  const skill = moment.pose.action?.skill ?? 0;
  motion(part, skill === TOWER_DROP || skill === SWIPE || skill === BACKHAND || skill in BLADE_START ? { ...moment, strike: 0 } : moment);
  extra(part, posed(moment));
};
const reaching = (side: 1 | -1, motion: Motion): Motion => during(motion, (part, { raise, slam, down, blades, reach, cross, counter }) => {
  const lifted = side > 0 ? counter : 0;
  part.rotation.x += (side < 0 ? reach : lifted * 0.4) - raise * (2.7 - slam * 2);
  part.rotation.z += side * (raise * 0.3 + blades * 1.3 + lifted * 1.6) + (side < 0 ? cross : 0);
  part.position.y += blades * 0.12 - down;
});
const drifting = (side: 1 | -1, motion: Motion): Motion => during(motion, (part, { spread }) => void (part.position.x = side * spread));
const kicking = (motion: Motion): Motion => during(motion, (part, { air }) => void (part.rotation.x += air * 0.45));

/** While somebody plays with its core, the pieces hang around in the air. */
const falling = (x: number, y: number, z: number, lean: number): Motion => (part, { time, pose: { state } }) => {
  const isBroken = state?.name === "broken";
  const share = state ? ease(Math.min(1, state.since / (isBroken ? 0.7 : 1.4))) : 0;
  const away = isBroken ? share : state ? 1 - share : 0;
  part.position.set(x * away, part.position.y + (y + Math.sin(time * 0.8 + x * 5) * 0.06) * away, z * away);
  part.rotation.z += lean * away;
};

/** The splinters are small, so they need fewer corners than a rock. */
const crag = (width: number, height: number, depth: number, seed: number, sides: number) => roughCrag(width, height, depth, seed, sides, 3);

type Surface = "stone" | "braid" | "wide" | "tall" | "core" | "bolt" | "ember";
type Shapes = Pieces<Surface>;

/* Places are those in docs/bosses/real_pics/Keep Construct.png, in pixels, with a depth in meters. */
const PIXELS = 300;
const at = picture(PIXELS, 572, 975);
const size = (pixels: number) => pixels / PIXELS;
/** Puts a shape at a place, turned around the axes in this order: z, x, y */
const put = (geometry: BufferGeometry, x: number, y: number, z = 0, [turnX, turnY, turnZ]: Point = [0, 0, 0]) => geometry.rotateZ(turnZ).rotateX(turnX).rotateY(turnY).translate(...at(x, y, z));
const stone = (tone: Tone, ...parts: BufferGeometry[]): Shapes => ({ stone: [hewn(tone, ...parts)] });

/** Lightning from one place to another, with a few branches */
function bolt(seed: number, ...line: Point[]): BufferGeometry[] {
  const chance = (index: number) => { const value = Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453; return value - Math.floor(value) - 0.5; };
  const jagged = (from: Point, to: Point, first: number, reach: number, thick: number): BufferGeometry[] => {
    const steps = Math.max(3, Math.round(Math.hypot(...from.map((value, axis) => to[axis] - value)) / 0.055));
    const places = Array.from({ length: steps + 1 }, (_, step): Point => { const part = step / steps; const loose = Math.sin(part * Math.PI) ** 0.5 * reach; return from.map((value, axis) => mix(value, to[axis], part) + chance(first + step * 3 + axis) * loose * (axis === 2 ? 0.5 : 1)) as Point; });
    return places.slice(1).map((to, index) => tube([places[index], to], [thick, thick], 4));
  };
  return line.slice(1).flatMap((to, index) => {
    const from = line[index];
    const start = from.map((value, axis) => mix(value, to[axis], 0.45)) as Point;
    const side: Point = [start[0] + chance(index + 50) * 0.45, start[1] + chance(index + 60) * 0.3, start[2] + 0.02];
    return [...jagged(from, to, index * 40, 0.09, 0.0062), ...jagged(start, side, index * 40 + 20, 0.05, 0.0028)];
  });
}

/* ---- the head ---- */

const [SHADOW, LIGHT] = [rgb(0x3e4156), rgb(0x8f8f98)];
/** Half of a face of stone, which is lit by the crack beside it. The side is that of the whole statue. */
function halfFace(side: 1 | -1): { geometry: BufferGeometry; material: ReturnType<typeof rough> } {
  const [face] = headOf({
    skin: 0x83858f, shade: 0x3e4156, lips: 0x696b78, iris: 0x8a2a40, irisLight: 0xf04a70, brows: 0x54566a, makeUp: [0x34364a, 0.7], male: 0.45, isStatue: true, fit: { raised: 0.1, wide: 1.16 },
    paint: (x, y, z, color) => blend(blend(blend(color, SHADOW, 0.6 * smooth(0.05, 0, z)), LIGHT, 0.4 * bump(x, y - 1.7, 0.02, 0.04)), rgb(0xd02848), 0.55 * smooth(0.03, 0.002, side * x + 0.012)),
  });
  const geometry = face.build().toNonIndexed();
  /* only the triangles of this half, and those of the whole nose */
  const { position, uv } = geometry.attributes;
  const [places, coordinates]: [number[], number[]] = [[], []];
  for (let index = 0; index < position.count; index += 3) {
    if ([0, 1, 2].some((corner) => position.getX(index + corner) * side < -0.014)) continue;
    for (let corner = index; corner < index + 3; corner++) {
      places.push(position.getX(corner), position.getY(corner), position.getZ(corner));
      coordinates.push(uv.getX(corner), uv.getY(corner));
    }
  }
  const half = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(places), 3)).setAttribute("uv", new BufferAttribute(new Float32Array(coordinates), 2));
  half.computeVertexNormals();
  return { geometry: half, material: addRelief(face.material(), { contrast: 0.45, depth: 0.35, isBody: true }) };
}

/** Where the neck begins and where the band of the miter lies, from the ground */
const [NECK, BAND] = [at(0, 306)[1], at(0, 212)[1]];
/** Half the width of the hood, how far it reaches to the front and to the back, and where it is open at the front, as an angle */
const HOOD = { wide: curve([[0, 0.36], [0.14, 0.27], [0.35, 0.235], [0.7, 0.238], [1, 0.225]]), front: curve([[0, 0.3], [0.2, 0.235], [0.6, 0.235], [1, 0.245]]), back: curve([[0, 0.4], [0.2, 0.33], [0.6, 0.29], [1, 0.25]]), open: curve([[0, 0.32], [0.16, 0.62], [0.4, 0.86], [0.7, 0.8], [0.93, 0.4], [1, 0.08]]) };
function hood(): BufferGeometry[] {
  const place = (angle: number, v: number, lift: number): Point => {
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    /* folds that hang from the band around the back */
    const fold = 0.012 * Math.sin(v * 26 + Math.cos(angle * 2) * 3) * smooth(0.8, 1.6, angle) * smooth(1, 0.8, v) + 0.012 * Math.sin(angle * 9) * smooth(0.4, 0, v);
    return [x * (HOOD.wide(v) + lift + fold), mix(NECK, BAND, v) - 0.05 * (1 - v) * smooth(1, 0.2, angle), z * ((z > 0 ? HOOD.front(v) : HOOD.back(v)) + lift + fold)];
  };
  const layer = (lift: number) => sheet(40, 30, (u, v) => { const start = HOOD.open(v); return place(mix(start, Math.PI - 0.05, u ** 1.2), v, lift); });
  const edge = (angle: (v: number) => number, thick: number) => tube(Array.from({ length: 15 }, (_, index) => place(angle(index / 14), index / 14, -0.012)), [thick, thick], 8);
  return [layer(0), edge(HOOD.open, 0.021), edge(() => Math.PI - 0.05, 0.02)];
}
/** Half of the miter: it stands up into a horn that bends to the middle, and its back is broken off */
function miter(side: 1 | -1): BufferGeometry[] {
  const jag = (angle: number) => 0.035 * Math.abs(Math.sin(angle * 7 + side)) + 0.02 * Math.sin(angle * 17);
  const height = (angle: number) => 0.1 + (side > 0 ? 0.33 : 0.25) * Math.exp(-(((angle - 0.62) / 0.3) ** 2)) + 0.08 * bump(0, angle - 1.5, 1, 0.5) + jag(angle);
  const wall = (lift: number, isInner = false) => sheet(44, 16, (u, v) => {
    const angle = mix(0.1, Math.PI - 0.06, u);
    const up = v * (height(angle) - (isInner ? 0.012 : 0));
    const lean = 1 - 0.62 * smooth(0.06, 0.46, up) - 0.02 * v;
    const bulge = 0.018 * Math.sin(Math.min(1, up / 0.2) * Math.PI);
    return [Math.sin(angle) * (0.226 + lift + bulge) * lean, at(0, 184)[1] + up, Math.cos(angle) * (0.245 + lift + bulge) * (1 - 0.35 * smooth(0.1, 0.5, up))];
  });
  const rim = sheet(44, 1, (u, v) => { const angle = mix(0.1, Math.PI - 0.06, u); const up = height(angle) - 0.012 * v; const lean = 1 - 0.62 * smooth(0.06, 0.46, up); const thick = 0.226 - 0.04 * v; return [Math.sin(angle) * thick * lean, at(0, 184)[1] + up, Math.cos(angle) * (0.245 - 0.04 * v) * (1 - 0.35 * smooth(0.1, 0.5, up))]; });
  return [wall(0), wall(-0.04, true), rim];
}
/** Two bands between the hood and the miter */
const bands = () => drum([[0.2, 0], [0.247, 0.0], [0.254, 0.012], [0.254, 0.036], [0.246, 0.044], [0.25, 0.05], [0.262, 0.056], [0.262, 0.088], [0.25, 0.098], [0.2, 0.098]], { columns: 28, from: 0.07, to: Math.PI - 0.05 }).scale(1, 1, 1.06).translate(0, at(0, 214)[1], 0);

const HEAD: Point = at(572, 300, 0.08);
function head(): Limb {
  const halves = both((side): Limb => {
    const { geometry, material } = halfFace(side);
    /* the face is twice as large as that of a human, and its chin rests on the edge of the hood */
    const face = geometry.translate(0, -1.62, 0).scale(1.95, 2.05, 1.9).translate(0, at(0, 278)[1], 0.045);
    const turned = (parts: BufferGeometry[]) => parts.map((part) => part.translate(0, -HEAD[1], 0));
    return {
      at: [side * 0.036, 0, 0], motion: (part, { time }) => { part.rotation.y = side * (0.13 + Math.sin(time * 1.1) * 0.012); part.rotation.z = -side * (0.03 + Math.sin(time * 0.9 + 1) * 0.01); part.position.y = side * 0.012; },
      shapes: [[SURFACES.stone, ...turned([hewn(GRAY, ...onSide(side, [...hood(), ...miter(side), bands()]))])], [material, ...turned([face])]],
    };
  });
  const crystal = join(crag(0.1, 0.62, 0.34, 7, 9).translate(0, 0.27, 0.02), crag(0.07, 0.3, 0.12, 8, 7).translate(0.005, 0.5, 0.12), crag(0.36, 0.3, 0.36, 9, 9).translate(0, 0.1, -0.06));
  return {
    at: HEAD, motion: during(all(floating(6, 0.02), nodding(0.15), falling(0.6, -0.5, 0.7, -0.9)), (part, { down, lean, blades }) => {
      part.position.y += blades * 0.2 - down;
      part.position.z += lean * 0.35;
      part.rotation.x += lean;
    }),
    shapes: [[SURFACES.core, crystal], [SURFACES.bolt, ...bolt(3, [0.01, -0.02, 0.3], [-0.01, 0.2, 0.3], [0.02, 0.36, 0.25], [0, 0.56, 0.16]), ...bolt(9, [0, 0, -0.3], [0.01, 0.3, -0.27], [0, 0.55, -0.2])]],
    limbs: halves,
  };
}

/* ---- the body ---- */

const MOLDING: [number, number][] = [[-0.05, 0.13], [-0.02, 0.15], [0.0, 0.12], [0.03, 0.12], [0.045, 0.16], [0.075, 0.16], [0.075, -0.16], [0.045, -0.16], [0.03, -0.12], [0, -0.12], [-0.02, -0.15], [-0.05, -0.13]];
/** Two of the curved ribs, one half of an arch below them and the steps of a wall at the shoulder. The ribs are on both sides, as his back shows them so. */
const side = (x: 1 | -1): BufferGeometry[] => {
  /* at his left it is behind the arm */
  const [out, z] = x < 0 ? [206, -0.02] : [176, -0.2];
  return [
    block(size(84), size(62), 0.42, 3 + x).rotateZ(x * -0.1).translate(x * size(out), at(0, 350)[1], z), block(size(96), size(16), 0.46, 5 + x).rotateZ(x * -0.1).translate(x * size(out), at(0, 384)[1], z), block(size(74), size(44), 0.4, 7 + x).rotateZ(x * -0.12).translate(x * size(out), at(0, 412)[1], z),
    /* it is open to the outside and below */
    ...onSide(x > 0 ? -1 : 1, [arch(0.52, 0.02, 1.5, MOLDING, 16)]).map((part) => part.translate(x * 0.88, at(0, 596)[1], x > 0 ? -0.14 : 0)),
  ];
};
const rib = (x: 1 | -1, z: number, turn: number) => {
  const wide = 0.075;
  const [made] = onSide(x, [join(...both((edge) => arch(0.3, -0.75, 1.9, [[-0.03, -0.012], [0.03, -0.012], [0.04, 0.012], [-0.02, 0.012]], 14).translate(0, 0, edge * wide * 0.85)), arch(0.3, -0.75, 1.9, [[-0.045, -wide], [0.02, -wide], [0.02, wide], [-0.045, wide]], 14)).rotateY(turn)]);
  return made.translate(x * 0.27, at(0, 400)[1], z);
};

function body(): Limb {
  const chest = collect<Surface>(
    /* the large pale plate at his right, full of cracks, and rougher ones behind it */
    stone(PALE, put(rock(size(134), size(186), 0.42, 73, { sides: 7, cracks: 1.8 }), 478, 408, 0.16, [0.1, -0.16, 0.12]), put(rock(0.34, 0.42, 0.24, 77, { sides: 9, cracks: 1 }), 500, 385, -0.24, [0, 0, 0.1]), put(rock(0.36, 0.46, 0.24, 78, { sides: 9, cracks: 1 }), 640, 378, -0.26)),
    stone(GRAY, ...side(1), ...side(-1), rib(-1, 0.05, 0.5), put(block(size(66), size(56), 0.28, 13), 470, 500, 0.12, [0.1, -0.2, 0.2]), put(rock(0.2, 0.2, 0.2, 14), 458, 470, 0.24), rib(-1, -0.16, -0.5), rib(1, -0.16, -0.5)),
    /* slabs at his left, below a boulder with a red crystal in it */
    stone(GRAY, put(block(size(140), size(34), 0.46, 21), 612, 424, 0.1, [0.06, 0.2, -0.05]), put(block(size(124), size(52), 0.4, 22), 612, 466, 0.1, [0.06, 0.2, -0.05]), put(block(size(100), size(54), 0.34, 23), 606, 514, 0.08, [0, 0.15, -0.08]), put(block(size(40), size(36), 0.2, 24), 585, 495, 0.24, [0, 0.3, 0.3])),
    stone(BROWN, put(rock(size(108), size(92), 0.36, 25, { sides: 10, cracks: 0.6 }), 624, 372, 0.12, [0, 0, -0.1])),
    /* moldings across his back */
    stone(GRAY, put(block(size(222), size(26), 0.2, 31), 572, 432, -0.26), put(block(size(196), size(44), 0.18, 32), 572, 470, -0.25), put(block(size(210), size(14), 0.22, 33), 572, 498, -0.25), put(block(size(150), size(40), 0.18, 34), 572, 526, -0.2)),
    /* what is left of a column behind his neck */
    stone(GRAY, put(drum([[0.001, 0.17], [0.085, 0.17], [0.09, 0.14], [0.075, 0.1], [0.07, -0.16], [0.085, -0.2], [0.001, -0.2]], { shape: fluted(12, 0.12) }), 700, 252, -0.12, [0, 0, -0.9]), put(scroll(size(20), 0.2, 1), 712, 226, -0.16), put(block(0.24, 0.05, 0.22, 35), 682, 244, -0.14, [0, 0, -0.9])),
    /* his hips are dark rubble around the crack */
    stone(DARK, put(rock(0.3, 0.42, 0.3, 41, { sides: 9 }), 512, 540, 0, [0, 0, 0.35]), put(rock(0.32, 0.4, 0.3, 42, { sides: 9 }), 606, 556, 0, [0, 0, -0.3]), put(rock(0.24, 0.24, 0.26, 43), 548, 604, 0.02), put(rock(0.5, 0.7, 0.3, 44, { sides: 12 }), 560, 430, -0.1), put(rock(0.16, 0.2, 0.16, 45), 476, 552, 0.1)),
    {
      core: [
        /* splinters of the crack, each from its middle to one side */
        ...Array.from({ length: 13 }, (_, index) => { const part = index / 12; const x = mix(548, 500, part) + Math.sin(index * 2.3) * 13; return put(crag(0.13 + 0.05 * Math.sin(index * 1.7), 0.32, 0.2, 200 + index, 7), x, mix(318, 578, part), 0.12 + Math.sin(index * 1.3) * 0.03, [0, 0, Math.sin(index * 2.9) * 0.35 - 0.18]); }),
        ...[[634, 392, 0.3, 0.1], [586, 552, 0.17, 0.11], [612, 560, 0.15, 0.08], [540, 628, 0.14, 0.07], [492, 590, 0.12, 0.09]].map(([x, y, z, wide], index) => put(crag(wide, wide * 1.1, wide, 230 + index, 7), x, y, z, [0, 0, index])),
        ...Array.from({ length: 8 }, (_, index) => put(crag(0.09, 0.24, 0.1, 240 + index, 7), 566 + Math.sin(index * 1.9) * 9, mix(322, 560, index / 7), -0.37 + 0.12 * smooth(4, 7, index), [0, 0, Math.sin(index * 2) * 0.4])),
      ],
      bolt: [
        ...bolt(1, at(552, 336, 0.27), at(575, 348, 0.27), at(612, 322, 0.24), at(664, 300, 0.12)), ...bolt(2, at(560, 330, 0.26), at(530, 400, 0.29), at(545, 440, 0.3), at(505, 520, 0.28), at(486, 590, 0.24)),
        ...bolt(4, at(532, 318, 0.26), at(548, 390, 0.29), at(515, 470, 0.29)), ...bolt(5, at(560, 592, 0.2), at(604, 618, 0.24), at(622, 690, 0.25)), ...bolt(6, at(430, 535, 0.16), at(376, 512, 0.12)),
        ...bolt(7, at(572, 316, -0.42), at(560, 410, -0.4), at(580, 480, -0.37), at(565, 560, -0.3)), ...bolt(8, at(565, 570, -0.26), at(520, 612, -0.2)), ...bolt(10, at(570, 570, -0.26), at(615, 616, -0.2)),
      ],
    },
  );
  return limb([0, at(0, 450)[1], 0], during(all(floating(4, 0.03), falling(-0.1, -0.35, -0.5, 0.5)), (part, { down, lean, blades }) => {
    part.position.y += blades * 0.12 - down;
    part.rotation.x = lean;
  }), chest);
}

/* ---- the arms ---- */

/** The bowl of a fountain, or that of a brazier */
const bowl = (wide: number, high: number): [number, number][] => [[0.02, -0.55], [0.42, -0.55], [0.5, -0.5], [0.52, -0.42], [0.62, -0.34], [0.66, -0.3], [0.68, -0.22], [0.82, -0.08], [0.93, 0.08], [0.94, 0.13], [1.0, 0.16], [1.0, 0.4], [1.05, 0.42], [1.05, 0.5], [0.94, 0.5], [0.9, 0.36], [0.5, 0.2], [0.01, 0.16]].map(([radius, y]) => [radius * wide, y * high]);
const rimOf = (wide: number, high: number) => drum([[wide * 1.012, high * 0.17], [wide * 1.012, high * 0.4]], { columns: 60 });
const EIGHT = sided(8);
/** A drum with eight sides, a carved band around it and steps below that get smaller to the middle */
const eightSided = (wide: number, high: number): [number, number][] => [[0.02, 0.62], [0.5, 0.6], [0.8, 0.44], [0.86, 0.4], [0.97, 0.36], [0.97, 0.02], [1.03, 0.0], [1.03, -0.1], [1.0, -0.12], [0.96, -0.34], [0.9, -0.37], [0.86, -0.3], [0.74, -0.33], [0.7, -0.27], [0.56, -0.3], [0.5, -0.22], [0.02, -0.2]].map(([radius, y]) => [radius * wide, y * high]);
const teeth = (count: number, radius: number, y: number, width: number) => around(count, (angle) => { const out = radius * EIGHT(angle); return block(width, width * 1.1, 0.03, 1).translate(0, y, out).rotateY(angle); });

const RIGHT = { shoulder: at(386, 350), drum: at(205, 510, 0.06), hand: at(150, 610, 0.1) };
const LEFT = { shoulder: at(752, 320), drum: at(806, 540, 0.06), hand: at(790, 700, 0.12) };

function rightArm(): Limb {
  const shoulder = collect<Surface>(
    stone(GRAY, put(drum(bowl(size(63), size(92)), { shape: (angle, y) => (y < -0.1 ? fluted(18, 0.1)(angle) : 1) }), 390, 296)),
    { braid: [put(rimOf(size(63), size(92)), 390, 296)], ember: [put(join(...around(9, (angle, index) => cone(0.055, 0.13 + (index % 2) * 0.05, 4).rotateX(0.2).translate(0, 0.05, 0.14).rotateY(angle)), ball(0.17, 2).scale(1, 0.35, 1)), 390, 262)] },
    stone(PALE, put(rock(size(108), size(82), 0.3, 51, { sides: 10, holes: 26 }), 268, 316, 0.05, [0, 0.3, -0.5]), put(rock(size(74), size(74), 0.24, 52, { sides: 9, holes: 14 }), 212, 392, 0.04)),
    stone(DARK, put(block(size(26), size(52), 0.09, 53), 168, 362, 0.06, [0, 0, 0.9])),
    /* a splinter with carvings beside it */
    { tall: [put(drum([[0.012, -0.19], [0.05, 0.14], [0.052, 0.17]], { shape: sided(4), columns: 24 }), 302, 482, 0.1, [0, 0.5, 0.05])] }, stone(GRAY, put(block(0.13, 0.05, 0.1, 54), 302, 430, 0.1), put(rock(0.13, 0.12, 0.12, 55), 344, 466, 0.02)),
    { bolt: [...bolt(11, at(345, 330, 0.12), at(300, 326, 0.16), at(236, 344, 0.2), at(222, 372, 0.18)), ...bolt(12, at(206, 412, 0.14), at(228, 440, 0.12))] },
  );
  const forearm = collect<Surface>(
    stone(GRAY, put(drum(eightSided(size(82), size(125)), { shape: EIGHT }), 202, 516, 0.06, [0.18, 0.2, -0.14]), put(join(...teeth(40, size(82) * 0.99, -0.03, 0.022)), 202, 516, 0.06, [0.18, 0.2, -0.14])),
    { wide: [put(drum([[size(82) * 0.985, 0.012], [size(82) * 0.985, 0.148]], { shape: EIGHT, columns: 64 }), 202, 516, 0.06, [0.18, 0.2, -0.14])] },
    stone(BROWN, put(rock(0.24, 0.2, 0.24, 56), 238, 450, 0)), stone(PALE, put(rock(size(78), size(96), 0.24, 57, { sides: 9, holes: 18 }), 80, 480, 0.12)), stone(GRAY, put(rock(0.09, 0.12, 0.08, 58), 128, 446, -0.12), put(scroll(size(18), 0.12, -1), 273, 612, 0.05)),
    { core: [put(ball(0.13, 2).scale(1.2, 0.5, 1), 186, 560, 0.08)], bolt: [...bolt(13, at(96, 500, 0.24), at(140, 530, 0.32), at(172, 570, 0.28)), ...bolt(14, at(232, 432, 0.12), at(214, 470, 0.2))] },
  );
  const hand = collect<Surface>(
    stone(GRAY, put(block(size(66), size(118), 0.24, 61), 152, 606, 0.08, [0, 0.2, -0.04]), put(block(size(44), size(100), 0.2, 62), 186, 612, -0.02, [0, 0, -0.08]), put(scroll(size(25), 0.26, -1), 103, 578, 0.08), put(drum([[0.02, 0.13], [0.09, 0.13], [0.1, 0.1], [0.085, 0.06], [0.085, -0.1], [0.02, -0.12]], { shape: fluted(10, 0.12) }), 114, 696, 0.1, [0, 0, 0.12])),
    stone(PALE, put(block(size(38), size(82), 0.12, 63), 156, 660, 0.2, [0.1, 0, 0.35]), put(block(size(52), size(56), 0.2, 64), 172, 716, 0.16, [0, 0.3, 0.15]), put(block(size(44), size(26), 0.14, 65), 212, 722, 0.14, [0, 0, 0.5]), put(block(size(54), size(56), 0.2, 66), 122, 742, 0.12, [0.2, 0, -0.2])),
    { core: [put(crag(0.06, 0.11, 0.06, 67, 7), 186, 650, 0.12)], bolt: bolt(15, at(180, 640, 0.18), at(205, 676, 0.18), at(190, 720, 0.24)) },
  );
  return {
    ...limb(RIGHT.shoulder, reaching(-1, all(resting, striking(-1, 1.3), falling(-0.5, -0.5, 0.25, -0.5))), shoulder),
    flames: [
      { at: [size(4), size(80), 0], width: 0.6, height: 1.1, colors: [0xffb4cc, 0xf0104a], speed: 1.2 }, { at: [size(4), size(80), 0.02], width: 0.34, height: 0.55, colors: [0xffc0d0, 0xff2a64], opacity: 0.4, speed: 1.6, isFire: true },
      { at: [size(4), size(120), -0.2], width: 0.8, height: 1.35, colors: [0x5a0c22, 0x241a2a], opacity: 0.3, speed: 0.5 },
    ],
    limbs: [limb(RIGHT.drum, drifting(-1, floating(-1)), forearm, RIGHT.shoulder), limb(RIGHT.hand, drifting(-1, floating(1)), hand, RIGHT.shoulder)],
  };
}

function leftArm(): Limb {
  const shoulder = collect<Surface>(
    stone(GRAY, put(drum(bowl(size(85), size(104))), 752, 294, 0, [0.05, 0, -0.1])), { braid: [put(rimOf(size(85), size(104)), 752, 294, 0, [0.05, 0, -0.1])] },
    stone(DARK, put(rock(0.2, 0.12, 0.2, 81), 744, 350), put(drum([[0.01, 0.24], [0.115, 0.24], [0.125, 0.2], [0.125, -0.19], [0.135, -0.24], [0.01, -0.24]], { shape: (angle) => sided(8)(angle) * fluted(16, 0.12)(angle), columns: 64 }), 780, 420, 0.02, [0, 0, 0.09])),
    { bolt: [...bolt(21, at(738, 342, 0.14), at(772, 356, 0.2), at(790, 380, 0.17)), ...bolt(22, at(768, 486, 0.16), at(804, 474, 0.2), at(846, 474, 0.16), at(880, 484, 0.18))], core: [put(crag(0.09, 0.07, 0.09, 82, 7), 772, 354, 0.02), put(crag(0.12, 0.06, 0.12, 83, 7), 784, 494, 0.02)] },
  );
  const forearm = collect<Surface>(
    stone(GRAY, put(drum(eightSided(size(70), size(108)), { shape: EIGHT }), 806, 528, 0.06, [0.16, -0.25, 0.04]), put(join(...teeth(36, size(70) * 0.99, 0.13, 0.02)), 806, 528, 0.06, [0.16, -0.25, 0.04])),
    { wide: [put(drum([[size(70) * 0.985, 0.012], [size(70) * 0.985, 0.12]], { shape: EIGHT, columns: 64 }), 806, 528, 0.06, [0.16, -0.25, 0.04])] },
    stone(PALE, put(rock(size(90), size(104), 0.26, 84, { sides: 9, holes: 22 }), 904, 518, 0.1, [0, -0.3, -0.3]), put(rock(size(42), size(42), 0.13, 85), 832, 464, 0.1), put(block(size(46), size(76), 0.17, 86), 721, 542, 0.14, [0, 0.2, 0.04]), put(block(size(26), size(68), 0.08, 87), 712, 494, 0.12, [0, 0, 0.45])),
    stone(BROWN, put(rock(0.2, 0.15, 0.22, 88), 800, 484, 0), put(rock(0.3, 0.22, 0.26, 89), 856, 604, 0), put(rock(0.18, 0.2, 0.18, 90), 750, 618, 0.04)), stone(GRAY, put(rock(0.1, 0.17, 0.08, 91), 910, 598, 0.08), put(rock(0.09, 0.09, 0.08, 92), 700, 600, 0.1)),
    { core: [put(ball(0.13, 2).scale(1.2, 0.55, 1), 800, 600, 0.05)], bolt: [...bolt(23, at(828, 594, 0.26), at(808, 628, 0.27), at(770, 628, 0.26), at(738, 660, 0.24)), ...bolt(24, at(800, 580, 0.28), at(830, 604, 0.28))] },
  );
  const hand = collect<Surface>(
    stone(GRAY, put(rock(0.42, 0.3, 0.3, 93, { sides: 12 }), 790, 716, 0), put(drum([[0.02, 0.13], [0.09, 0.13], [0.1, 0.1], [0.085, 0.06], [0.085, -0.12], [0.02, -0.13]], { shape: fluted(10, 0.14) }), 736, 712, 0.14, [0.1, 0, 0.2]), put(drum([[0.02, 0.17], [0.1, 0.17], [0.11, 0.13], [0.09, 0.08], [0.095, -0.15], [0.02, -0.16]], { shape: fluted(10, 0.14) }), 850, 668, 0.1, [0, 0, 0.3]), put(scroll(size(36), 0.2, 1), 760, 800, 0.2, [0, -0.3, 0])),
    /* a stone like a shield, and fingers of broken blocks */
    stone(PALE, put(join(drum([[0.001, 0.05], [0.07, 0.04], [0.11, 0.015], [0.115, -0.03], [0.02, -0.04]], { shape: sided(6), columns: 36 }).rotateX(Math.PI / 2)), 790, 686, 0.2, [0, 0.1, 0.1]), put(block(size(92), size(72), 0.24, 94), 832, 808, 0.12, [0.1, -0.3, -0.12]), put(block(size(70), size(40), 0.18, 95), 716, 832, 0.18, [0.1, 0.2, -0.25])),
    { tall: [put(drum([[0.03, -0.18], [0.085, 0.13], [0.088, 0.16]], { shape: sided(4), columns: 24 }), 690, 776, 0.14, [0, 0.7, -0.45])], core: [put(crag(0.08, 0.1, 0.08, 96, 7), 712, 716, 0.06)], bolt: [...bolt(25, at(726, 746, 0.24), at(716, 790, 0.28), at(700, 826, 0.26)), ...bolt(26, at(806, 760, 0.22), at(790, 780, 0.28))] },
  );
  return { ...limb(LEFT.shoulder, reaching(1, all(resting, striking(1, 1.3), falling(0.5, -0.5, 0.25, 0.5))), shoulder), limbs: [limb(LEFT.drum, drifting(1, floating(1.4)), forearm, LEFT.shoulder), limb(LEFT.hand, drifting(1, floating(3)), hand, LEFT.shoulder)] };
}

/* ---- the legs ---- */

const HIPS = { right: at(470, 600), left: at(610, 600) };
function rightLeg(): Limb {
  const thigh = collect<Surface>(
    stone(BROWN, put(rock(size(98), size(158), 0.34, 101, { sides: 14, cracks: 0.7 }), 452, 646, 0, [0, 0, -0.12]), put(rock(size(72), size(84), 0.26, 102), 420, 748, 0.02)), stone(PALE, put(rock(0.16, 0.18, 0.15, 103), 420, 574, 0.02)),
    /* a piece of a cornice that lies across it */
    stone(GRAY, put(block(size(134), size(56), 0.4, 104, 0.08), 426, 712, 0.08, [0.1, 0, -0.62]), put(join(...Array.from({ length: 13 }, (_, index) => block(0.018, 0.026, 0.03, 1).translate(-0.2 + index * 0.033, 0.055, 0.205))), 426, 712, 0.08, [0.1, 0, -0.62])),
    { core: [[480, 600, 0.16], [406, 628, 0.15], [484, 714, 0.17], [440, 620, 0.17]].map(([x, y, z], index) => put(crag(0.07, 0.08, 0.05, 110 + index, 7), x, y, z)), bolt: [...bolt(31, at(478, 596, 0.18), at(440, 632, 0.21), at(462, 668, 0.21)), ...bolt(32, at(388, 704, 0.22), at(376, 742, 0.2), at(392, 780, 0.2), at(440, 802, 0.22), at(466, 776, 0.18))] },
  );
  const foot = collect<Surface>(
    /* a capital with two scrolls, turned around: its column is only a stump */
    stone(PALE, put(block(size(92), size(62), 0.32, 105, 0.07), 413, 812, 0), put(block(size(150), size(24), 0.3, 106, 0.1), 413, 796, 0), put(block(size(74), size(30), 0.26, 107, 0.1), 415, 852, 0)),
    stone(GRAY, ...both((side) => put(scroll(size(29), 0.36, side), 413 + side * 65, 836, 0)), ...both((side) => put(block(size(42), size(30), 0.33, 108), 413 + side * 66, 802, 0)), put(drum([[0.02, 0.16], [0.145, 0.16], [0.14, 0.02], [0.105, -0.1], [0.05, -0.17], [0.01, -0.18]], { shape: sided(7), columns: 42 }), 415, 906, 0)),
    { bolt: bolt(33, at(440, 906, 0.14), at(462, 940, 0.16), at(476, 972, 0.18)) },
  );
  return { ...limb(HIPS.right, kicking(all(resting, stepping(1, 0.3), falling(-0.75, 0.1, -0.5, -1.1))), thigh), limbs: [limb(at(413, 800), floating(0.7, 0.02), foot, HIPS.right)] };
}
function leftLeg(): Limb {
  const thigh = collect<Surface>(
    stone(BROWN, put(rock(size(116), size(142), 0.34, 121, { sides: 14, cracks: 0.7 }), 602, 660, 0, [0, 0, 0.2]), put(rock(0.2, 0.22, 0.2, 122), 574, 726, 0.02)), stone(GRAY, put(scroll(size(27), 0.2, 1), 652, 604, -0.02), put(block(0.12, 0.17, 0.16, 123), 648, 636, -0.03, [0, 0, 0.2])),
    stone(GRAY, put(drum([[0.02, -0.1], [0.13, -0.1], [0.15, -0.05], [0.15, -0.02], [0.17, 0.0], [0.17, 0.07], [0.15, 0.08], [0.02, 0.08]]), 612, 706, 0, [0.1, 0, 0.2])), { braid: [put(drum([[0.173, 0.006], [0.173, 0.064]], { columns: 60 }), 612, 706, 0, [0.1, 0, 0.2])] },
    { core: [[652, 708, 0.14], [560, 690, 0.12]].map(([x, y, z], index) => put(crag(0.06, 0.07, 0.05, 130 + index, 7), x, y, z)), bolt: bolt(41, at(600, 616, 0.2), at(624, 650, 0.22), at(612, 676, 0.22), at(626, 700, 0.22)) },
  );
  const foot = collect<Surface>(
    /* a column that stands on its thin end: grooves around its head and a labyrinth on its shaft */
    stone(GRAY, put(block(size(112), size(17), 0.37, 124, 0.12), 626, 746, 0, [0, 0, 0.1]), put(block(size(102), size(34), 0.32, 125, 0.05), 628, 768, 0, [0, 0, 0.1]), put(block(size(92), size(12), 0.31, 126, 0.12), 631, 790, 0, [0, 0, 0.1]), put(join(...[0, 1, 2, 3].flatMap((turn) => Array.from({ length: 9 }, (_, index) => block(0.018, 0.088, 0.03, 1).translate(-0.144 + index * 0.036, 0, turn % 2 ? 0.172 : 0.162).rotateY((turn * Math.PI) / 2)))), 628, 768, 0, [0, 0, 0.1])),
    { tall: [put(drum([[0.03, -0.31], [0.052, -0.28], [0.13, 0.26], [0.145, 0.3]], { shape: (angle) => mix(sided(4)(angle), 1, 0.25), columns: 48 }), 643, 884, 0, [0, Math.PI / 4, 0.07])] },
    { bolt: [...bolt(42, at(624, 930, 0.1), at(600, 950, 0.14), at(590, 974, 0.18)), ...bolt(43, at(664, 910, 0.1), at(690, 940, 0.12), at(700, 972, 0.14))] },
  );
  return { ...limb(HIPS.left, kicking(all(resting, stepping(0, 0.3), falling(0.75, 0.1, 0.5, 1.1))), thigh), limbs: [limb(at(630, 745), floating(2.1, 0.02), foot, HIPS.left)] };
}

let SURFACES: Record<Surface, ReturnType<typeof rough>>;
let limb: ReturnType<typeof jointed<Surface>>;

export function keepConstruct(scale: number): Sculpture {
  SURFACES = {
    stone: painted({}, { contrast: 0.6, depth: 1.1 }), braid: CARVED.braid(), wide: CARVED.wide(), tall: CARVED.tall(),
    core: burning(0xd80a34, 0x6a0818, 1.3, 0.6), bolt: glowing(0xff3a78, 3), ember: cracked(0xff7a2a, 0x6a4a1c, 0.6),
  };
  limb = jointed(SURFACES);
  const debris = around(9, (angle, index) => rock(0.09 + (index % 3) * 0.03, 0.1, 0.08, 160 + index).translate(Math.cos(angle) * 0.95, 0.5 + ((index * 0.61) % 1.7), Math.sin(angle) * 0.8));
  return new Sculpture({
    height: 2.95,
    motion: (body, moment) => {
      const { air, turn } = posed(moment);
      body.position.y = air * TOWER_DROP_JUMP;
      body.rotation.y = turn;
    },
    limbs: [
      rightLeg(), leftLeg(), { ...body(), limbs: undefined }, rightArm(), leftArm(), head(),
      { motion: during(all(turning(0.12), (part, { pose: { state } }) => part.scale.setScalar(state?.name === "broken" ? 1.5 : 1)), (part, { blades, spread }) => {
        part.scale.multiplyScalar(1 + blades * 0.3 + spread);
        part.position.y = -blades * 0.35;
      }), shapes: [[SURFACES.stone, hewn(GRAY, ...debris)]] },
    ],
  }, scale);
}
