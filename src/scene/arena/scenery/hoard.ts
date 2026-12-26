/* What lies around the balcony of the Conjured Amalgamate: stacked rocks, giant jugs, broken pottery, and gold wherever it could fall */
import { CanvasTexture, Matrix4, MeshStandardMaterial, Quaternion, RepeatWrapping, SRGBColorSpace, Vector3, type BufferGeometry, type Texture } from "three";
import { crag, join, soften, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { Carver, lines } from "../floors/carver.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { wrapped } from "./bricks.ts";
import { clearView, facingCenter, placed, repeat, still, UP } from "./tools.ts";

export interface Hoard {
  kind: "hoard";
  rock: number;
  gold: number;
  /** Where nothing is, as the boss stands there: an angle from the east over the south, and how wide it is */
  open: [angle: number, width: number];
  /** Water that falls from below the edge of the floor. The origin is a place in the game, and the places are angles from the east over the south, with the width in meters. */
  falls?: { origin: [x: number, y: number]; radius: number; places: [angle: number, width: number][] };
}

/** How far below the floor the rocks start, in meters */
const DEPTH = 40;

/** A jug with two handles. Its height is 1. */
function jug(): BufferGeometry {
  const handle = tube([[0.13, 0.94, 0], [0.33, 0.95, 0], [0.42, 0.78, 0], [0.34, 0.62, 0]], [0.03, 0.036, 0.036, 0.03], 7);
  return join(
    turned([[0.02, 0], [0.17, 0], [0.18, 0.04], [0.13, 0.08], [0.25, 0.2], [0.38, 0.42], [0.36, 0.6], [0.22, 0.74], [0.13, 0.8], [0.12, 0.93], [0.19, 0.99], [0.2, 1.02], [0.15, 1.01], [0.09, 0.9], [0.02, 0.88]], 26),
    ...[0.36, 0.5].map((height) => turned([[0.36, height], [0.395, height + 0.012], [0.36, height + 0.024]], 26)), handle, handle.clone().rotateY(Math.PI),
  );
}

/** A piece of a giant vessel: a part of its round wall, with broken edges */
function piece(seed: number): BufferGeometry {
  const random = createRandom(seed);
  const [wide, high] = [0.9 + random() * 0.7, 5 + random() * 3];
  const wall = turned([[4.2, 0], [4.6, high * 0.4], [4.3, high], [3.7, high * 0.96], [3.9, high * 0.4], [3.6, 0.1], [4.2, 0]], 9, -wide / 2, wide).translate(0, -high / 2, -4.2).toNonIndexed();
  const { position } = wall.attributes;
  /* the same corner always moves to the same place */
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    const shift = Math.sin(Math.round(x * 7) * 12.9 + Math.round(y * 5) * 78.2 + seed) * 0.35;
    position.setXYZ(index, x + shift * 0.6, y + shift, z);
  }
  return wrapped(wall);
}

/** Glazed tiles: triangles in two kinds of blue green, with golden lines between them */
function paintTiles(): Texture {
  const size = 512;
  const [color, bump] = [0, 1].map(() => new OffscreenCanvas(size, size).getContext("2d")!);
  const carver = new Carver({ color, bump, random: createRandom(31), x: 0, y: 0, unit: 64, radius: 8 });
  carver.cover("#3f8f84");
  for (let row = 0; row < 8; row++) {
    for (let column = 0; column < 8; column++) {
      for (const half of [0, 1]) carver.fill(lines(half ? [[column, row], [column + 1, row], [column + 1, row + 1]] : [[column, row], [column, row + 1], [column + 1, row + 1]], true), carver.tint(half ? 172 : 164, 34, half ? 44 : 58, 0.5));
    }
  }
  for (let line = 0; line <= 8; line++) for (const path of [lines([[line, 0], [line, 8]]), lines([[0, line], [8, line]])]) carver.line(path, 0.07, "#a88a44");
  for (let line = -8; line <= 8; line++) carver.line(lines([[line, 0], [line + 8, 8]]), 0.05, "#a88a44");
  carver.patches({ colors: ["#6a5a34", "#b9a878"], amount: 0.3, size: 2.4, soft: 0.5, strength: 0.7, grain: 0.3 });
  carver.finish();
  const texture = new CanvasTexture(color.canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.setScalar(1 / 8);
  return texture;
}

export function buildHoard({ rock, gold, open, falls }: Hoard, site: Site, detail: Texture): Parts {
  const random = createRandom(67);
  const turned = (lean = 0) => new Quaternion().setFromAxisAngle(UP, random() * 6.3).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), (random() - 0.5) * lean));
  const isOpen = (angle: number) => Math.abs(Math.atan2(Math.sin(angle - open[0]), Math.cos(angle - open[0]))) < open[1] / 2;
  const cover = { color: gold, amount: 0.42, size: 9 };
  const surface = (material: MeshStandardMaterial, relief = {}) => clearView(addRelief(material, { contrast: 1, ...relief }), site.center);
  const stone = surface(new MeshStandardMaterial({ color: rock, roughness: 0.95 }), { cover, depth: 1.3, grain: [1, 0.55, 1] });

  /* rocks on each other, each one a bit smaller than the one below */
  const rocks: Matrix4[][] = [[], [], []];
  const tops: Vector3[] = [];
  const count = 30;
  for (let index = 0; index < count; index++) {
    const angle = ((index + random() * 0.6) / count) * Math.PI * 2;
    const distance = 9 + random() ** 1.3 * 44;
    if (isOpen(angle)) continue;
    const top = -9 + random() * 14 + distance * (0.1 + random() * 0.55);
    const place = site.at(angle, distance, site.floor - DEPTH);
    let size = 15 + random() * 9;
    while (place.y < site.floor + top) {
      const height = 7 + random() * 5;
      place.y += height * 0.36;
      rocks[Math.floor(random() * 3)].push(placed(place.clone(), turned(0.3), size, height));
      place.y += height * 0.36;
      size *= 0.86 + random() * 0.12;
      place.x += (random() - 0.5) * 2.4;
      place.z += (random() - 0.5) * 2.4;
    }
    tops.push(place.clone());
  }

  /* the ledge that carries the balcony */
  const foot = Array.from({ length: 26 }, (_, index) => ((index + random() * 0.5) / 26) * Math.PI * 2).filter((angle) => !isOpen(angle)).map((angle) => {
    const size = 15 + random() * 7;
    return placed(site.at(angle, -3 - random() * 4, site.floor - 10.5 - random() * 4), turned(0.2), size, size * 0.85);
  });
  rocks[0].push(...foot);

  const jugs = tops.filter((top) => top.y < site.floor + 10).slice(0, 7).map((top) => placed(top.setY(top.y - 0.8), turned(0.7), 7.5 + random() * 4));
  const pieces = [0, 1, 2].map((seed) => Array.from({ length: 4 }, (_, index) => ((index + seed / 3 + random() * 0.2) / 4) * Math.PI * 2).filter((angle) => !isOpen(angle)).map((angle) => placed(site.at(angle, 4 + random() * 16, site.floor - 5 + random() * 9), turned(1.6), 0.8 + random() * 0.6)));
  const clay = surface(new MeshStandardMaterial({ color: 0xcdbf9e, roughness: 0.7 }), { contrast: 0.7, cover: { ...cover, amount: 0.12 } });
  const tiles = surface(new MeshStandardMaterial({ map: paintTiles(), roughness: 0.5, metalness: 0.1 }), { contrast: 0.6, cover: { ...cover, amount: 0.2 } });
  const water = buildStream("water", 0xe2f6ff, (falls?.places ?? []).flatMap(([angle, width]) => [-0.6, 0, 0.6].map((side) => {
    const own = angle + (side * width * 0.6) / falls!.radius;
    const place = new Vector3(falls!.origin[0] * METERS + Math.cos(own) * (falls!.radius + 0.8 - Math.abs(side)), site.floor - DEPTH - 3, -falls!.origin[1] * METERS + Math.sin(own) * (falls!.radius + 0.8 - Math.abs(side)));
    return placed(place, facingCenter(own + Math.PI)).multiply(new Matrix4().makeScale(width * 0.75, DEPTH, 1));
  })), detail);
  const { object } = still(
    ...rocks.map((places, index) => repeat(soften(crag(1, 1.15, 1, 21 + index, 12, 5)), stone, places, true)), repeat(jug(), clay, jugs, true),
    ...pieces.map((places, seed) => repeat(piece(seed + 3), tiles, places, true)), water.mesh,
  );
  return { object, update: (time) => water.update(time / 1000) };
}
