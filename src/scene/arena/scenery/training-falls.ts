/* Waterfalls at measured places with spray where they land, and mushrooms as large as houses that shine from below */
import { AdditiveBlending, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, Quaternion, Vector3, type Texture } from "three";
import { join, tinted, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { clearView, facingCenter, placed, repeat, still, UP } from "./tools.ts";

export interface TrainingFalls {
  kind: "training-falls";
  water: number;
  /** In inches of the game, with the heights above the floor */
  falls: { at: [x: number, y: number]; foot: number; top: number; width: number }[];
  /** With the width of the cap */
  parasols: [x: number, y: number, up: number, width: number][];
}

/** The cap is 1 wide, and so high up. */
const [TALL, SIDES] = [0.62, 32];

/** The upper side of the cap with the stem, the gills below it, and a haze of light around them */
function parasol() {
  const random = createRandom(12);
  const wave = Array.from({ length: SIDES + 1 }, (_, index) => Math.sin((index / SIDES) * Math.PI * 6) * 0.014 + Math.sin((index / SIDES) * Math.PI * 10 + 1) * 0.008);
  const cap = turned([[0.5, 0], [0.47, 0.035], [0.3, 0.075], [0.12, 0.12], [0, 0.135]], SIDES);
  const gills = turned([[0.05, 0.02], [0.3, 0.035], [0.5, 0]], SIDES);
  for (const { attributes: { position } } of [cap, gills]) for (let index = 0; index < position.count; index++) {
    const [x, z] = [position.getX(index), position.getZ(index)];
    position.setY(index, TALL + position.getY(index) + wave[Math.round((Math.atan2(z, x) / (Math.PI * 2) + 1) * SIDES) % SIDES] * Math.hypot(x, z) * 2);
  }
  const stem = tube([[0.03, -0.12, 0], [0.012, 0.16, 0.01], [-0.012, 0.42, 0], [0, TALL + 0.05, 0]], [0.062, 0.034, 0.03, 0.055], 10);
  return {
    body: join(tinted(cap, (x, _, z) => [Math.hypot(x, z) + (random() - 0.5) * 0.08, [[0, 0x8a7a3c], [0.3, 0x6a5c30], [0.5, 0x3c4a4c]]]), tinted(stem, (_, y) => [y, [[0, 0x8d8c78], [0.35, 0x8fa0b4], [TALL, 0x6f9cff]]])),
    gills: tinted(gills, (x, _, z) => [Math.hypot(x, z), [[0.05, 0xa8c8ff], [0.3, 0x3f74f2], [0.5, 0x2440c8]]]),
    haze: turned([[0.05, TALL], [0.34, TALL - 0.1], [0.5, TALL - 0.01]], SIDES),
  };
}

export function buildTrainingFalls({ water, falls, parasols }: TrainingFalls, site: Site, detail: Texture): Parts {
  const random = createRandom(63);
  const scene = (x: number, y: number, up: number) => new Vector3(x * METERS, site.floor + up * METERS, -y * METERS);
  const angleOf = (place: Vector3) => Math.atan2(place.z - site.center.z, place.x - site.center.x);
  /* two layers, so that it looks deep */
  const sheets = falls.flatMap(({ at, foot, top, width }) => [0, 1].map((layer) => {
    const place = scene(...at, foot);
    const turn = facingCenter(angleOf(place) + (random() - 0.5) * 0.3);
    place.add(new Vector3(layer * width * 0.14 * METERS, 0, layer * 0.9).applyQuaternion(turn));
    return new Matrix4().compose(place, turn, new Vector3(width * (layer ? 0.55 : 1) * METERS, (top - foot) * METERS * 1.06, 1));
  }));
  const spray = falls.flatMap(({ at, foot, width }) => [0, Math.PI / 2].map((turn) => new Matrix4().compose(scene(...at, foot - 10), new Quaternion().setFromAxisAngle(UP, turn + random()), new Vector3(width * 1.7 * METERS, 5.5, 1))));
  const streams = [buildStream("water", water, sheets, detail), buildStream("steam", 0x9db6c4, spray, detail)];

  const places = parasols.map(([x, y, up, width]) => placed(scene(x, y, up), new Quaternion().setFromAxisAngle(UP, random() * 6), width * METERS));
  const { body, gills, haze } = parasol();
  const material = clearView(addRelief(new MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: 2 }), { contrast: 0.6 }), site.view);
  const shining = clearView(new MeshBasicMaterial({ vertexColors: true, side: 2 }), site.view);
  const glow = clearView(new MeshBasicMaterial({ color: 0x2f5cff, transparent: true, opacity: 0.22, blending: AdditiveBlending, depthWrite: false, side: 2 }), site.view);
  const lamp = new PointLight(0x4a78ff, 160, 34, 1.5);
  /* only the largest one beside the floor lights what is around it */
  lamp.position.copy(scene(parasols[0][0], parasols[0][1], parasols[0][2] + parasols[0][3] * 0.45));
  const { object } = still(...streams.map(({ mesh }) => mesh), repeat(body, material, places, true), ...[repeat(gills, shining, places), repeat(haze, glow, places)].map((mesh: Mesh) => ((mesh.receiveShadow = false), mesh)), lamp);
  return { object, update: (time) => streams.forEach((stream) => stream.update(time / 1000)) };
}
