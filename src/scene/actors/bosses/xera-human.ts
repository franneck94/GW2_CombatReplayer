/* Xera, after docs/bosses/real_pics/Xera.png: a priestess in white, dark red and gold, with a split white miter over red hair, carved plates with golden spikes
 * on her shoulders, a corset, a sash, one long white cloth behind her, bronze greaves and thin long blades at her hips. */
import { arm, cloth, hand, leg, ofArm, ofBone, ofLeg, ofSkirt, ofTorso, onArm, onLeg, onTorso, pinned, shoe, torso, WOMAN, type Point, type Skin } from "../../figure/anatomy.ts";
import { hairOf, headOf, lock, raise, strands } from "../../figure/face.ts";
import { carving, fabric, folded, leather, merged, metal, metalwork, solid, strap, twice } from "../../figure/garments.ts";
import { ball, plate, ring, rod, shard, tube } from "../../figure/geometry.ts";
import { blend, bump, curve, limit, line, lit, mix, once, painting, paintedWith, rgb, smooth, spots, type Rgb, type Texel } from "../../figure/painting.ts";
import { createRandom } from "../../arena/random.ts";
import type { BufferGeometry } from "three";
import type { Costume, Hands, Move } from "../look.ts";

const [SKIN, WHITE, LILAC, RED, CREAM, BLACK, SILVER, GOLD, BRONZE] = [0xcf9a80, 0xe0d6d2, 0x9c8ea8, 0x5c0b14, 0xc8bb9a, 0x17141a, 0xb9b4a6, 0xc9a04a, 0x9c7a48].map(rgb);
const [GOLDEN, STEEL] = [0xd0a548, 0xb4b0a6];
const around = (u: number) => (u - 0.5) * Math.PI * 2;
/** A border of another color along an edge, a bit higher than the cloth */
const edged = (texel: Texel, away: number, wide: number, color: Rgb): Texel => {
  const on = smooth(wide + 0.0012, wide - 0.0008, away);
  const seam = line(away - wide, 0.0016);
  return { ...texel, color: lit(blend(texel.color, color, on), 1 - 0.45 * seam), height: (texel.height ?? 0) + on * 0.35 };
};

/* ---- the upper body ---- */

/** Half the width of the opening below her chest at each height */
const OPENING = curve([[1.128, 0], [1.14, 0.045], [1.165, 0.082], [1.21, 0.092], [1.255, 0.082], [1.3, 0.06], [1.335, 0.03], [1.362, 0]]);
const [LOW, HIGH] = [0.98, 1.66];
/** Below 0 it is inside of the opening */
const opening = (x: number, y: number) => (y < 1.128 || y > 1.362 ? 0.05 : Math.abs(x) - OPENING(y));
const across = (angle: number, y: number) => (Math.abs(angle) < Math.PI / 2 ? Math.sin(angle) * WOMAN.wide(y) * 1.03 : 1);
const top = (angle: number) => mix(1.4, 1.47, smooth(0.5, 1.3, Math.abs(angle)));

const bodice = once(() => painting(704, 640, (u, v) => {
  const [angle, y] = [around(u), mix(LOW, HIGH, v)];
  const x = across(angle, y);
  const away = opening(x, y);
  const corset = 1.262 + Math.abs(x) * 0.85;
  if (y > top(angle) || (away < 0 && y > corset)) {
    /* skin, with a shade between and below, and at the bones of the shoulders */
    const shade = 0.55 * bump(x, y - 1.31, 0.007, 0.05) + 0.4 * smooth(0.012, 0, -away) + 0.3 * smooth(corset + 0.02, corset, y) + 0.22 * bump(Math.abs(angle) - 0.6, y - 1.456, 0.5, 0.007) + 0.25 * smooth(1.56, 1.61, y);
    return { color: blend(SKIN, rgb(0x8a4a3a), limit(shade)), height: 0, rough: 0.55 };
  }
  if (away < 0) {
    /* the corset, with piping along its seams */
    const seam = Math.min(Math.abs(Math.abs(x) - 0.03 - (1.24 - y) * 0.22), Math.abs(Math.abs(x) - 0.066), corset - y - 0.005);
    const base = leather(BLACK, u, v, { worn: 0.5 });
    const piping = line(seam, 0.0022);
    return { ...base, color: lit(blend(base.color, rgb(0x3a3540), piping * 0.8), 1 - 0.5 * smooth(0.01, 0, -away)), height: (base.height ?? 0) + piping * 0.5 - 0.4 };
  }
  /* white cloth that is drawn together at the waist */
  const pull = Math.sin(angle * 9 + (y - 1.1) * 34 * Math.sign(angle)) * 0.5 + 0.5;
  const amount = 0.16 + 0.24 * smooth(1.2, 1.06, y);
  const base = folded(fabric(WHITE, u, v, { worn: 0.1 }), pull, amount);
  const shade = 0.55 * bump(Math.abs(angle) - 1.45, y - 1.24, 0.5, 0.16) + 0.4 * bump(Math.abs(angle) - 0.5, y - 1.262, 0.5, 0.018) + 0.35 * smooth(1.08, 1.02, y);
  return edged({ ...base, color: blend(base.color, LILAC, limit(shade)) }, away, 0.005, rgb(0xb9adb4));
}, 7));
/* the red cloth on her shoulders and her back */
const cape = once(() => painting(512, 256, (u, v) => {
  const [angle, y] = [around(u), mix(1.33, 1.5, v)];
  return edged(folded(fabric(RED, u * 3, v, { worn: 0.3 }), Math.sin(angle * 9 + Math.sin(angle * 5 + y * 30) * 1.5) * 0.5 + 0.5, 0.22), Math.min(y - 1.333, y < 1.42 ? Math.min(u, 1 - u) * 0.5 : 1), 0.013, CREAM);
}, 5));
const band = once(() => painting(128, 512, (u, v) => edged(folded(fabric(RED, u * 0.3, v, { worn: 0.35 }), Math.sin(u * 11 + Math.sin(v * 9) * 2.2) * 0.5 + 0.5, 0.36), Math.min(u, 1 - u) * 0.075, 0.009, CREAM), 4));
/** Red cloth with pale stripes near its end, where v is 0 */
const striped = (stripes: [from: number, to: number][], width: number) => once(() => painting(128, 512, (u, v) => {
  const stripe = stripes.some(([from, to]) => v > from && v < to);
  const near = Math.min(...stripes.flatMap((edges) => edges.map((edge) => Math.abs(v - edge))));
  const base = stripe ? fabric(CREAM, u, v, { worn: 0.18 }) : folded(fabric(RED, u * 0.4, v, { worn: 0.35 }), Math.sin(u * 15 + Math.sin(v * 5) * 1.2) * 0.5 + 0.5, 0.4);
  return { ...base, color: lit(base.color, 1 - 0.4 * line(near, 0.004) - 0.35 * smooth(0.06, 0, Math.min(u, 1 - u) * (width / 0.08))), height: (base.height ?? 0) + (stripe ? 0.4 : 0) };
}, 5));
const collar = once(() => painting(512, 128, (u, v) => {
  const base = leather(rgb(0x1c161c), u, v * 0.3, { worn: 0.4 });
  return edged(base, Math.min((1 - v) * 0.11, Math.min(u, 1 - u) * 0.5), 0.008, CREAM);
}, 4));

/** Something that looks to the front is put on her body, and looks away from it */
const put = (geometry: BufferGeometry, angle: number, y: number, lift: number, tilt = 0) => { const [x, up, z] = onTorso(WOMAN, angle, y, lift); return geometry.rotateX(tilt).rotateY(angle * 0.9).translate(x, up, z); };
/** A golden sun with a stone in its middle, that looks to the front */
function sun(size: number, place: (geometry: BufferGeometry) => BufferGeometry, weigh: ReturnType<typeof pinned>): BufferGeometry {
  const rays = Array.from({ length: 8 }, (_, index) => shard(size * 0.42, size * 1.25, size * 0.3, 4).translate(0, size * 1.02, 0).rotateZ((index * Math.PI) / 4 + 0.2));
  return solid([
    ...rays.map((ray): [BufferGeometry, number] => [place(ray), GOLDEN]), [place(ring(size * 0.72, size * 0.17).scale(1, 1, 0.9)), GOLDEN], [place(rod(size * 0.72, size * 0.66, size * 0.2, 20).rotateX(Math.PI / 2)), 0x8d7a3c],
    [place(ball(size * 0.6, 3).scale(1, 1, 0.42).translate(0, 0, size * 0.1)), 0x8f9470],
  ], weigh);
}

const COLLAR = 0.42;
const upperBody: Skin[] = [
  { build: () => torso(WOMAN, { from: LOW, to: HIGH, columns: 132, rows: 96, lift: (angle, y) => { const x = across(angle, y); return y > top(angle) ? 0 : 0.0055 * smooth(-0.004, 0.012, opening(x, y)) + 0.002; } }), material: paintedWith(bodice) },
  {
    /* open at the front, where it goes up to her neck */
    build: () => cloth(96, 24, (u, v) => { const y = mix(1.33, 1.5, v); const start = mix(1.4, 0.4, smooth(1.4, 1.47, y)); const angle = mix(start, Math.PI * 2 - start, u) - Math.PI * 2 * Number(u > 0.5); return onTorso(WOMAN, angle, y, 0.013 + 0.002 * Math.sin(angle * 16 + y * 25)); }, ofTorso),
    material: paintedWith(cape),
  },
  {
    build: () => merged([
      strap(WOMAN, { path: [[-1.75, 1.455], [-1.05, 1.468], [-0.45, 1.448], [0.15, 1.418], [0.75, 1.408], [1.45, 1.43]], width: 0.06, lift: 0.011, thick: 0.007, rows: 60 }),
      strap(WOMAN, { path: [[1.7, 1.462], [1.0, 1.474], [0.45, 1.462], [0, 1.44], [-0.5, 1.412]], width: 0.054, lift: 0.019, thick: 0.007, rows: 50 }),
    ]),
    material: paintedWith(band),
  },
  { build: () => strap(WOMAN, { path: [[-0.52, 1.235], [-0.5, 1.31], [-0.5, 1.41]], width: 0.05, lift: 0.014, thick: 0.004, rows: 24 }), material: paintedWith(striped([[0.02, 0.1], [0.17, 0.25], [0.34, 0.4]], 0.05)) },
  {
    build: () => cloth(56, 12, (u, v) => {
      const angle = mix(COLLAR, Math.PI * 2 - COLLAR, u);
      const front = Math.max(0, Math.cos(angle));
      const [out, y] = [mix(0.06, 0.1, v ** 1.3) + front * 0.014 * v, mix(1.478, 1.585 - 0.01 * front, v) - 0.02 * front * (1 - v)];
      return [Math.sin(angle) * out * 1.08, y, Math.cos(angle) * out * 0.98 - 0.016 + 0.012 * v];
    }, (x, _, z) => ofTorso(x * 0.3, 1.49, z)),
    material: paintedWith(collar),
  },
  metalwork(() => { const place = (geometry: BufferGeometry) => put(geometry, -0.5, 1.425, 0.032, -0.12); return [sun(0.032, place, pinned(ofTorso, onTorso(WOMAN, -0.5, 1.405)))]; }),
];

/* ---- the arms ---- */

const armSkin = once(() => painting(128, 256, (u, v) => ({ color: blend(SKIN, rgb(0x9a5846), limit(0.25 * smooth(0.3, 0, Math.abs(u - 0.5) * -1 + 0.5) + 0.35 * bump(0, v - 0.76, 1, 0.03))), height: spots(u, v, 90) * 0.05, rough: 0.55 }), 2));
/** From the elbow to the wrist: how far it stands out from the arm, and what it is made of */
const [CUFF, WRIST] = [0.515, 0.748];
const CUFFS = curve([[0.515, 0.027], [0.53, 0.025], [0.578, 0.016], [0.584, 0.017], [0.588, 0.034], [0.62, 0.028], [0.652, 0.021], [0.656, 0.024], [0.68, 0.018], [0.684, 0.01], [0.697, 0.0095], [0.701, 0.015], [0.712, 0.015], [0.716, 0.008], [0.724, 0.008], [0.728, 0.013], [0.738, 0.012], [0.742, 0.005], [0.748, 0.004]]);
const gauntlet = once(() => painting(512, 512, (u, v) => {
  const x = mix(CUFF, WRIST, v);
  if (x < 0.582) {
    /* the pale cuff, carved like leaves */
    const rim = Math.max(line(x - 0.52, 0.004), line(x - 0.577, 0.003));
    return metal(SILVER, u, v, limit(0.2 + 0.65 * carving((u * 3) % 1, (x - CUFF) * 14, 1, 2) + rim), { shine: 0.35, tarnish: 0.25 });
  }
  if (x < 0.683) {
    /* black with golden loops between golden rims */
    const rims = [0.589, 0.654, 0.679].some((at) => Math.abs(x - at) < 0.0048);
    if (rims) return metal(GOLD, u, v, 0.9);
    const loop = x < 0.65 ? Math.abs(x - 0.621) - 0.014 * Math.abs(Math.sin(u * Math.PI * 7)) ** 0.7 : 1;
    const isGold = line(loop, 0.0021);
    const base = leather(BLACK, u, v);
    return { ...base, color: blend(base.color, rgb(0xe0a52c), isGold), height: (base.height ?? 0) + isGold * 0.5, metal: 0.4 * isGold };
  }
  const isBand = (x > 0.7 && x < 0.713) || (x > 0.727 && x < 0.739);
  return isBand ? metal(rgb(0xbfa877), u, v, 0.55 + 0.4 * Math.sin(u * 60) ** 2) : leather(x > 0.741 ? RED : BLACK, u, v);
}, 8));
const glove = once(() => painting(256, 256, (u, v) => { const seam = line(Math.abs(u - 0.5) - 0.2, 0.012); const base = leather(rgb(0x6d101c), u, v, { worn: 0.4 }); return { ...base, color: lit(base.color, 1 - seam * 0.35), height: (base.height ?? 0) - seam * 0.3 }; }, 4));
const sleeve = once(() => painting(512, 256, (u, v) => edged(folded(fabric(RED, u * 2, v, { worn: 0.3 }), Math.sin(u * Math.PI * 18) * 0.5 + 0.5, 0.4 * v), (1 - v) * 0.2, 0.012, CREAM), 6));

const [PLATE_FROM, PLATE_TO] = [0.178, 0.33];
const pauldron = once(() => painting(512, 512, (u, v) => {
  const rim = Math.max(line(v - 0.03, 0.03), line(v - 0.97, 0.03), line(v - 0.3, 0.014), line(v - 0.36, 0.014), line(u - 0.03, 0.03), line(u - 0.97, 0.03));
  /* large curls like horns, in a frame */
  const height = v < 0.3 ? 0.3 + 0.6 * carving(u, v * 2.4, 2, 4) : 0.18 + 0.7 * carving(u, (v - 0.36) * 1.7, 1.5, 1);
  return metal(SILVER, u, v, limit(Math.max(height, rim)), { shine: 0.35, tarnish: 0.3 });
}, 11));
const PLATE_LIFT = curve([[0, 0.012], [0.1, 0.026], [0.3, 0.034], [0.33, 0.044], [0.6, 0.046], [0.9, 0.04], [1, 0.044]]);
const pauldrons = () => twice([cloth(44, 40, (u, v) => {
  const [angle, x] = [mix(-1.55, 1.55, u), mix(PLATE_FROM, PLATE_TO, v)];
  /* flatter at its sides than the arm, and pointed in the middle of its lower edge */
  return onArm(WOMAN, angle, x + 0.02 * v * (1 - Math.abs(u * 2 - 1)), PLATE_LIFT(v) + 0.01 * Math.cos(angle * 2) * smooth(0.2, 0.6, v));
}, pinned(ofArm, [0.3, 1.44, 0]))]);
/** Golden, with four sides, on a neck that holds it. The arm hangs down, so what is above it here is outside later. */
const spike = (): BufferGeometry[] => {
  const y = 1.578;
  const pyramid = (tip: number) => rod(0.001, 0.034, tip, 4).rotateY(Math.PI / 4);
  const both = [pyramid(0.07).rotateZ(Math.PI / 2).translate(0.29, y, -0.066), pyramid(0.07).rotateZ(-Math.PI / 2).translate(0.22, y, -0.066)];
  return [...both.map((half) => half.scale(1, 1, 1)), rod(0.022, 0.016, 0.04, 10).translate(0.255, 1.542, -0.066), ring(0.023, 0.006).rotateX(Math.PI / 2).translate(0.255, 1.536, -0.066)];
};
const arms: Skin[] = [
  { build: () => merged(twice([arm(WOMAN, { from: 0.168, to: 0.56 })])), material: paintedWith(armSkin) },
  { build: () => merged(twice([arm(WOMAN, { from: 0.172, to: 0.4, columns: 72, rows: 22, lift: (angle, x) => { const part = smooth(0.17, 0.4, x); return 0.008 + part * 0.03 + Math.cos(angle * 9) * 0.005 * part; } })])), material: paintedWith(sleeve) },
  { build: () => merged(twice([arm(WOMAN, { from: CUFF, to: WRIST, columns: 48, rows: 96, lift: (_, x) => CUFFS(x) })])), material: paintedWith(gauntlet) },
  { build: () => merged(twice(hand(WOMAN, 0.0014))), material: paintedWith(glove) },
  /* one plate stands up from her left shoulder */
  { build: () => merged([...pauldrons(), cloth(16, 20, (u, v) => { const wide = curve([[0, 0.05], [0.35, 0.046], [0.5, 0.028], [0.62, 0.02], [1, 0.001]])(v); return [0.215 + (u - 0.5) * 2 * wide * 0.9 - 0.012 * v, 1.47 + v * 0.135, -0.035 + 0.014 * Math.cos((u - 0.5) * Math.PI) + (u - 0.5) * -0.03]; }, ofBone("shoulderL"))]), material: paintedWith(pauldron) },
  metalwork(() => [
    ...twice([solid(spike().map((piece) => [piece, GOLDEN]), ofBone("upper_armL"))]),
  ]),
];

/* ---- the lower body ---- */

/** Cloth that hangs around her hips. Below them it goes on like a cone. */
const onHips = (angle: number, y: number, lift: number, flare = 0.1): Point => {
  const [x, , z] = onTorso(WOMAN, angle, Math.max(y, 0.92), lift + Math.max(0, 0.92 - y) * flare);
  return [x, y, z];
};
const belt = once(() => painting(1024, 128, (u, v) => {
  const base = v > 0.16 && v < 0.8 ? folded(leather(RED, u * 5, v, { worn: 0.35 }), v, 0.3) : fabric(rgb(0xc9c2b4), u * 5, v);
  const seams = Math.max(line(v - 0.16, 0.02), line(v - 0.8, 0.02), line(v - 0.9, 0.014));
  return { ...base, color: lit(base.color, 1 - 0.55 * seams), height: (base.height ?? 0) + (v < 0.16 || v > 0.8 ? 0.5 : 0) - seams * 0.3 };
}, 5));
const beltAt = (angle: number) => 0.012 * Math.cos(angle - 0.25);
const drape = once(() => painting(256, 256, (u, v) => edged(folded(fabric(RED, u, v, { worn: 0.45 }), Math.sin(u * 17 + v * 4) * 0.5 + 0.5, 0.4), v * 0.17, 0.01, rgb(0xb39a62)), 6));
const flap = once(() => painting(256, 256, (u, v) => edged(folded({ ...fabric(WHITE, u, v), color: blend(WHITE, LILAC, 0.35 * smooth(0.4, 1, v)) }, Math.sin(u * 9 + v * 5) * 0.5 + 0.5, 0.2), Math.min(v * 0.23, u * 0.16, (1 - u) * 0.16), 0.008, rgb(0xc4aa6c)), 6));
const train = once(() => painting(512, 512, (u, v) => {
  const base = folded(fabric(WHITE, u * 2, v, { worn: 0.22 }), Math.sin(u * Math.PI * 9 + Math.sin(v * 4)) * 0.5 + 0.5, 0.4 * (1 - v * 0.6));
  return edged({ ...base, color: blend(base.color, LILAC, limit(0.3 * v + 0.35 * spots(u, v, 5, 8))) }, Math.min(v * 0.78, u * 0.6, (1 - u) * 0.6), 0.012, rgb(0xb09a68));
}, 6));
const trousers = once(() => painting(256, 512, (u, v) => {
  const y = mix(0.62, 0.99, v);
  /* folds that hang over the greaves */
  const fold = Math.sin(y * 105 + Math.sin(u * Math.PI * 4) * 2.4) * 0.5 + 0.5;
  const base = folded(fabric(WHITE, u, v, { worn: 0.16 }), fold, 0.1 + 0.28 * smooth(0.78, 0.7, y));
  return { ...base, color: blend(base.color, LILAC, limit(0.5 * smooth(0.18, 0.02, Math.min(u, 1 - u)) + 0.4 * smooth(0.71, 0.67, y) + 0.25 * smooth(0.8, 0.95, y))) };
}, 6));
const buckled = once(() => painting(512, 64, (u, v) => { const base = leather(BLACK, u * 4, v); const isBuckle = Math.abs(u - 0.5) < 0.05; const frame = isBuckle && Math.min(0.05 - Math.abs(u - 0.5), Math.min(v, 1 - v) * 0.12) < 0.012; return frame ? metal(rgb(0x6a6660), u, v, 0.8) : { ...base, height: (base.height ?? 0) - 0.4 * line(Math.min(v, 1 - v) - 0.16, 0.03) }; }, 5));

const SHIN_TOP = 0.6;
const greave = once(() => painting(512, 512, (u, v) => {
  const y = mix(0.105, SHIN_TOP, v);
  /* long flutes, and engraved branches between them */
  const flute = Math.abs(Math.sin(u * Math.PI * 11)) ** 0.7;
  const branch = line(Math.abs(((u * 11) % 1) - 0.5) - Math.abs(((v * 5) % 1) - 0.4) * 0.5, 0.05) * smooth(0.25, 0.4, v) * smooth(0.75, 0.6, v);
  const rim = Math.max(line(y - 0.112, 0.006), line(y - 0.128, 0.003));
  return metal(BRONZE, u, v, limit(0.12 + 0.72 * flute - branch * 0.35 + rim), { tarnish: 0.5 });
}, 11));
const cuisse = once(() => painting(256, 128, (u, v) => metal(BRONZE, u, v, limit(0.55 + Math.max(line(v - 0.05, 0.05), line(v - 0.94, 0.06)) * 0.5 - 0.3 * line(v - 0.16, 0.02)), { tarnish: 0.6 }), 5));
/** The lower edge of the plate at the knee is a point. */
const kneeEnd = (u: number) => mix(0.52, 0.437, 1 - Math.abs(u * 2 - 1) ** 1.3);
const knee = once(() => painting(384, 384, (u, v) => {
  const side = Math.abs(u * 2 - 1);
  const edge = Math.min((1 - side) * 0.1, v * 0.13, (1 - v) * 0.12);
  /* a mask with curls */
  const ornament = carving(u, v * 1.5, 1.2, 3) * smooth(0.012, 0.02, edge);
  return metal(rgb(0xb09468), u, v, limit(Math.max(0.2 + 0.62 * ornament, line(edge, 0.009))), { tarnish: 0.35, shine: 0.5 });
}, 11));
const boots = once(() => painting(256, 512, (u, v) => {
  /* plates across the foot, on a pale shoe */
  const across = (v * 6.5) % 1;
  const isPlate = v > 0.3 && v < 0.9 && Math.abs(u - 0.5) < 0.27;
  const base = isPlate ? metal(rgb(0xcfc4ac), u, v, limit(0.35 + 0.6 * smooth(0, 0.25, across) - 0.3 * line(across - 0.9, 0.06)), { shine: 0.3 }) : leather(rgb(0xc6bdb0), u, v, { worn: 0.25 });
  return { ...base, color: lit(base.color, 1 - 0.5 * line(Math.abs(u - 0.5) - 0.27, 0.012) - 0.45 * smooth(0.4, 0.5, Math.abs(u - 0.5))) };
}, 7));

/** A silver frame with six sides and red leather in it */
function pouch(side: 1 | -1): BufferGeometry {
  const hexagon = (wide: number, high: number): [number, number][] => [[-wide, high * 0.55], [-wide * 0.35, high], [wide * 0.55, high], [wide, high * 0.5], [wide, -high * 0.55], [wide * 0.35, -high], [-wide * 0.55, -high], [-wide, -high * 0.5]];
  const place = (geometry: BufferGeometry) => put(geometry.rotateZ(side * 0.3), side * 1.12, 0.975, 0.03);
  const bar = (outline: [number, number][], thick: number, z: number) => [...outline, outline[0]].slice(1).map((to, index): BufferGeometry => tube([[...outline[index], z], [...to, z]] as Point[], [thick, thick], 6));
  return solid([
    [place(plate(hexagon(0.05, 0.088), 0.022, 0.006)), 0x57534e], [place(plate(hexagon(0.034, 0.066), 0.012, 0.008).translate(0, 0, 0.017)), 0x6a0f1a],
    ...bar(hexagon(0.05, 0.088), 0.0062, 0.017).map((geometry): [BufferGeometry, number] => [place(geometry), STEEL]), ...bar(hexagon(0.036, 0.069), 0.0042, 0.023).map((geometry): [BufferGeometry, number] => [place(geometry), 0xd8d4c8]),
    ...[-0.022, 0, 0.022].map((y): [BufferGeometry, number] => [place(tube([[-0.03, y - 0.008, 0.028], [0.03, y + 0.008, 0.028]], [0.0022, 0.0022], 4)), 0x3c0810]),
  ], pinned(ofSkirt(0.5), [side * 0.17, 0.93, 0]));
}
/** A flat blade from one place to another */
const blade = (from: Point, to: Point, wide: number) => tube([from, mix3(from, to, 0.5), mix3(from, to, 0.92), to], [wide, wide * 0.8, wide * 0.5, 0.0005], 4);
const mix3 = (from: Point, to: Point, part: number): Point => [mix(from[0], to[0], part), mix(from[1], to[1], part), mix(from[2], to[2], part)];

const lowerBody: Skin[] = [
  { build: () => merged(twice([leg(WOMAN, { from: 0.62, to: 0.99, columns: 48, rows: 48, lift: (angle, y) => 0.004 + 0.012 * bump(0, y - 0.72, 1, 0.04) + 0.003 * Math.sin(y * 105 + Math.sin(angle * 2) * 2.4) * smooth(0.86, 0.74, y) })])), material: paintedWith(trousers) },
  { build: () => torso(WOMAN, { from: 0.8, to: 1.0, columns: 48, rows: 16, lift: 0.004 }), material: paintedWith(trousers) },
  { build: () => cloth(120, 10, (u, v) => { const angle = around(u); return onTorso(WOMAN, angle, mix(1.0, 1.088, v) + beltAt(angle), 0.012 + 0.006 * Math.sin(v * Math.PI)); }, ofTorso, true), material: paintedWith(belt) },
  { build: () => merged([0.885, 0.842].map((y) => leg(WOMAN, { from: y - 0.0135, to: y + 0.0135, columns: 48, rows: 4, lift: 0.0145 }))), material: paintedWith(buckled) },
  { build: () => cloth(36, 16, (u, v) => { const angle = mix(-0.12, -2.0, u); return onHips(angle, mix(mix(0.965, 0.862, smooth(0, 0.6, u)), 1.03, v), 0.026 + 0.004 * Math.sin(u * 17) * (1 - v), 0.2); }, ofSkirt(0.8)), material: paintedWith(drape) },
  { build: () => cloth(24, 24, (u, v) => { const angle = mix(-0.02, -1.15, u); return onHips(angle, mix(0.755 - 0.02 * u + 0.012 * Math.sin(u * 9), 1.02, v), 0.017 + 0.006 * Math.sin(u * 9 + v * 3) * (1 - v), 0.3); }, ofSkirt(0.8)), material: paintedWith(flap) },
  { build: () => cloth(64, 40, (u, v) => { const angle = mix(-1.3, -4.05, u); return onHips(angle, mix(0.2 + 0.02 * Math.sin(u * 7), 1.02, v), 0.01 + 0.016 * Math.sin(u * Math.PI * 9) * (1 - v), 0.2); }, ofSkirt(0.85)), material: paintedWith(train) },
  {
    build: () => merged([[0.44, 0.032, 0.082], [0.625, 0.024, 0.075]].map(([end, lift, wide]) => cloth(8, 36, (u, v) => {
      const y = mix(end, 1.03, v);
      const [x, , z] = onHips(0.08, y, lift + 0.006 * Math.sin(v * 9), 0.14);
      return [x + (u - 0.5) * wide, y, z - 0.01 * (u * 2 - 1) ** 2];
    }, ofSkirt(0.62)))),
    material: paintedWith(striped([[0, 0.035], [0.065, 0.1], [0.125, 0.16]], 0.08)),
  },
  { build: () => merged(twice([leg(WOMAN, { from: 0.105, to: SHIN_TOP, columns: 66, rows: 48, lift: (angle, y) => 0.009 + 0.0025 * Math.abs(Math.sin((angle + Math.PI) * 5.5)) + 0.006 * smooth(0.16, 0.11, y) })])), material: paintedWith(greave) },
  { build: () => merged(twice([leg(WOMAN, { from: 0.575, to: 0.69, columns: 40, rows: 10, lift: (angle, y) => mix(0.012, 0.018, smooth(0.58, 0.69, y)) + 0.008 * Math.max(0, Math.cos(angle)) * smooth(0.62, 0.68, y) })])), material: paintedWith(cuisse) },
  { build: () => merged(twice([cloth(28, 24, (u, v) => { const angle = mix(-1.35, 1.35, u); return onLeg(WOMAN, angle, mix(kneeEnd(u), 0.598 + 0.012 * Math.cos(angle * 2), v), 0.02 + 0.012 * Math.cos(angle) * Math.sin(v * Math.PI) + 0.006 * v); }, pinned(ofLeg, [0.089, 0.51, 0]))])), material: paintedWith(knee) },
  { build: () => merged(twice(shoe({ heel: 0.016, wide: 1.04 }))), material: paintedWith(boots) },
  metalwork(() => {
    const atLeft = pinned(ofSkirt(0.6), [0.17, 0.85, 0]);
    const atRight = pinned(ofSkirt(0.6), [-0.17, 0.85, 0]);
    return [
      sun(0.044, (geometry) => put(geometry, 0.3, 1.052, 0.03, 0.05), pinned(ofTorso, onTorso(WOMAN, 0.3, 1.05))), pouch(1), pouch(-1),
      /* a scabbard with a golden hilt at her left, a black and a white blade at her right */
      solid([
        [tube([[0.196, 1.17, 0.075], [0.2, 1.1, 0.07], [0.207, 1.03, 0.062]], [0.005, 0.011, 0.009], 8), GOLDEN], [plate([[-0.03, 0.02], [0, 0.034], [0.03, 0.02], [0.012, -0.02], [-0.012, -0.02]], 0.008).translate(0.203, 1.09, 0.068), GOLDEN],
        [tube([[0.207, 1.04, 0.062], [0.224, 0.87, 0.045], [0.243, 0.68, 0.025]], [0.012, 0.014, 0.012], 8), 0x5a0e18], [ring(0.0145, 0.0035).rotateX(Math.PI / 2).translate(0.224, 0.87, 0.045), GOLDEN], [ring(0.0145, 0.0035).rotateX(Math.PI / 2).translate(0.236, 0.75, 0.032), GOLDEN],
        [shard(0.036, 0.13, 0.02, 4).translate(0.243, 0.69, 0.025), 0x1a1518], [blade([0.243, 0.68, 0.025], [0.325, 0.12, -0.05], 0.0085), 0x9a7a48],
      ], atLeft),
      solid([[blade([-0.2, 0.93, 0.0], [-0.345, 0.3, -0.07], 0.0095), 0x1c1a1e], [blade([-0.192, 0.93, -0.025], [-0.3, 0.29, -0.1], 0.0095), 0xe4e2e0], [ball(0.016, 2).translate(-0.198, 0.94, -0.01), GOLDEN], [tube([[-0.2, 0.96, 0.0], [-0.188, 1.05, 0.01]], [0.008, 0.007], 7), 0x5a0e18]], atRight),
    ];
  }),
];

/* ---- the head ---- */

const miter = once(() => painting(384, 256, (u, v) => {
  const base = fabric(rgb(0xe2dcdc), u, v, { worn: 0.14 });
  return edged({ ...base, color: blend(base.color, LILAC, limit(0.45 * smooth(0.4, 0, v) + 0.35 * smooth(0.2, 0.9, u))), rough: 0.6 }, Math.min((1 - v) * 0.1, u * 0.3 + smooth(0.42, 0.38, v)), 0.006, rgb(0xf4f0ec));
}, 4));
const crown = once(() => painting(1024, 96, (u, v) => { const rim = Math.max(line(v - 0.06, 0.07), line(v - 0.94, 0.07)); return metal(rgb(0xc9b07a), u, v, limit(Math.max(rim, 0.2 + 0.7 * carving((u * 9) % 1, v * 0.9, 1, 1))), { tarnish: 0.25 }); }, 7));
const turn = raise();
/** One half of the miter, from the slit at the front to the one at the back */
const shell = (inner: number) => cloth(48, 28, (u, v) => {
  /* closed at the bottom, with a slit that opens above the red ball */
  const plain = u * Math.PI;
  const high = mix(1.818, 1.968, (1 - Math.sin(plain)) ** 1.15);
  const y = mix(1.752, high, v);
  const angle = mix(plain, mix(0.085, Math.PI, u), smooth(1.815, 1.83, y));
  const [side, forward] = [Math.sin(angle), Math.cos(angle)];
  const lean = 1 - 0.6 * smooth(1.79, 1.98, y);
  return turn([side * (0.0935 + 0.006 * v - inner), y, forward * (0.108 - inner) * lean - 0.008]);
}, ofBone("head"));

function hair(): BufferGeometry[] {
  const random = createRandom(5);
  const locks: BufferGeometry[] = [];
  for (const layer of [0, 1]) {
    for (let index = 0; index < 34; index++) {
      const on = (index + random() * 0.5) / 34;
      /* from beside her face around to the back */
      const angle = mix(0.72, Math.PI * 2 - 0.72, on);
      const [x, z] = [Math.sin(angle), Math.cos(angle)];
      const [more, front] = [layer * 0.006 + random() * 0.003, smooth(0.2, 0.8, z)];
      const end = mix(1.5, 1.56, front) + random() * 0.015;
      locks.push(lock([
        [x * 0.082, 1.775, z * 0.088 - 0.008], [x * (0.094 + more), 1.72, z * 0.092 - 0.012], [x * (0.103 + more), 1.65, z * (z > 0 ? 0.078 : 0.1) - 0.018], [x * (0.118 + more), 1.585, z * (z > 0 ? 0.074 : 0.108) - 0.022], [x * (0.116 + more), end, z * (z > 0 ? 0.085 : 0.118) - 0.022],
      ], { wide: 0.022, phase: random() * 6, window: x + random(), wave: 0.002, rows: 18, from: 0.9, pointed: 0.86 }));
    }
  }
  return locks;
}
const head: Skin[] = [
  ...headOf({ skin: 0xcf9a80, lips: 0xb8423e, iris: 0x465c70, irisLight: 0x7c98ac, brows: 0x4c1a16, makeUp: [0x4c2220, 0.65], paint: (_, y, __, color) => lit(color, 1 - 0.4 * smooth(1.7, 1.732, y)) }),
  hairOf(hair, strands(0x24050a, 0x7c141e, 0.36)),
  { build: () => merged([...twice([shell(0)]), ...twice([shell(0.007)])]), material: paintedWith(miter) },
  { build: () => cloth(80, 8, (u, v) => { const angle = around(u); const out = 0.004 + 0.007 * Math.sin(v * Math.PI) ** 0.5; return turn([Math.sin(angle) * (0.0925 + out), mix(1.728, 1.768, v) + 0.006 * Math.cos(angle), Math.cos(angle) * (0.102 + out) - 0.004]); }, ofBone("head"), true), material: paintedWith(crown) },
  metalwork(() => {
    const at = (geometry: BufferGeometry, [x, y, z]: Point) => geometry.translate(...turn([x, y, z]));
    return [solid([[at(ball(0.026, 3).scale(1, 1, 0.55), [0, 1.822, 0.096]), 0x6c0e0a], [at(ring(0.0265, 0.003), [0, 1.822, 0.098]), 0xcfc8c4], [at(shard(0.036, 0.052, 0.022, 4), [0, 1.734, 0.112]), 0xffe03a, 1.5], [at(shard(0.05, 0.066, 0.014, 4), [0, 1.734, 0.106]), GOLDEN]], ofBone("head"))];
  }, 0.2, 0.3),
];

export const XERA: Costume = {
  colors: { body: 0xd9a68e, joints: 0xd9a68e, armor: 0xb7a272, cloth: 0xddd7cf, accent: 0x6e101c, glow: 0xd8b060, shine: 0.25 },
  proportions: { head: 0.92 },
  narrow: 0.88,
  upright: 0.8,
  openHands: 0.6,
  parts: [],
  skins: [...head, ...upperBody, ...arms, ...lowerBody],
};

/* ---- her skills ---- */

const bothHands = (hand: Hands[number]): Hands => [hand, hand];
const [GATHERED, RAISED, WIDE]: Hands[number][] = [[-0.3, -0.3, 0.45], [0.6, 0.8, 0.1], [1, 0.05, 0.15]];

export const XERA_MOVES: Record<number, Move> = {
  /* Summon Fragment: the first one appears after 0.5 s and the next one 3 s later, so her arms fly up both times. */
  34887: {
    upper: "Spell_Simple_Idle_Loop",
    keys: [
      [0.2, { hands: bothHands(GATHERED), lean: 0.3 }], [0.55, { hands: bothHands(RAISED), lean: -0.25 }],
      [1.6, { hands: bothHands(RAISED), lean: -0.2, shakes: 0.015 }], [2.4, { hands: bothHands(WIDE), lean: 0 }],
      [3.1, { hands: bothHands(GATHERED), lean: 0.3 }], [3.55, { hands: bothHands(RAISED), lean: -0.25 }],
      [5.2, { hands: bothHands(RAISED), lean: -0.2, shakes: 0.015 }], [5.7, {}],
    ],
  },
};
