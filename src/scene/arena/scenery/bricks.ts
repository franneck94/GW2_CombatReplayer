/* Walls of many stones: pictures of bricks that repeat, and shapes that know how large the bricks on them are */
import { BufferAttribute, CanvasTexture, ExtrudeGeometry, MeshStandardMaterial, MirroredRepeatWrapping, Path, Shape, SRGBColorSpace, type BufferGeometry, type MeshStandardMaterialParameters, type Texture } from "three";
import { addRelief, type Relief } from "../../relief.ts";
import { Carver } from "../floors/carver.ts";
import { createRandom } from "../random.ts";

const PIXELS = 1024;

export interface Bricks {
  /** Hue, saturation and lightness, and how much the single stones differ from each other */
  tint: [number, number, number];
  spread?: number;
  joint: string;
  /** How long and high they are in meters */
  length: [from: number, to: number];
  row: number;
  gap?: number;
  /** After this many meters the picture repeats. */
  size: number;
  /** Dirt or moss in some places */
  dirt?: { colors: [string, string]; amount: number };
  /** Whether the rows go up instead of to the side */
  isUpright?: boolean;
}

/** A square picture that repeats after so many meters, painted around its middle */
function painted(size: number, seed: number, paint: (carver: Carver) => void): [color: Texture, bump: Texture] {
  const [color, bump] = [0, 1].map(() => new OffscreenCanvas(PIXELS, PIXELS).getContext("2d")!);
  const carver = new Carver({ color, bump, random: createRandom(seed), x: PIXELS / 2, y: PIXELS / 2, unit: PIXELS / size, radius: size });
  paint(carver);
  carver.finish();
  const texture = (context: typeof color) => {
    const result = new CanvasTexture(context.canvas);
    /* a stone at the border continues in its mirror image */
    result.wrapS = result.wrapT = MirroredRepeatWrapping;
    result.anisotropy = 8;
    return result;
  };
  return [texture(color), texture(bump)];
}

/** For shapes that have their texture coordinates in meters. The middle of the picture is where they are 0. */
export function paintedMaterial(size: number, seed: number, paint: (carver: Carver) => void, relief: Relief = { contrast: 0.35, depth: 0.5 }, extra: MeshStandardMaterialParameters = {}): MeshStandardMaterial {
  const [map, bumpMap] = painted(size, seed, paint);
  map.colorSpace = SRGBColorSpace;
  for (const texture of [map, bumpMap]) {
    texture.repeat.setScalar(1 / size);
    texture.offset.setScalar(0.5);
  }
  return addRelief(new MeshStandardMaterial({ map, bumpMap, bumpScale: 3, roughness: 0.95, ...extra }), relief);
}

/** For shapes from below, which have their texture coordinates in meters */
export function brickMaterial({ tint, spread = 0.4, joint, length, row, gap = 0.05, size, dirt, isUpright }: Bricks, relief?: Relief): MeshStandardMaterial {
  const material = paintedMaterial(size, Math.round(size * 100 + row * 1000), (carver) => {
    carver.cover(joint, 60);
    carver.rows({ width: size, depth: size, stone: length, row: size / Math.round(size / row), gap, tint: () => carver.tint(...tint, spread) });
    carver.patches({ colors: ["#000000", "#ffffff"], amount: 0.8, size: size / 5, soft: 1, strength: 0.09, grain: 0.12 });
    if (dirt) carver.patches({ ...dirt, size: size / 4, soft: 0.5, strength: 0.75, grain: 0.15 });
  }, relief);
  for (const texture of [material.map!, material.bumpMap!]) {
    texture.offset.setScalar(0);
    if (isUpright) texture.rotation = Math.PI / 2;
  }
  return material;
}

/** Puts a picture on all sides of a shape, in its real size */
export function wrapped(shape: BufferGeometry): BufferGeometry {
  const geometry = shape.index ? shape.toNonIndexed() : shape;
  geometry.computeVertexNormals();
  const { position, normal } = geometry.attributes;
  const places = new Float32Array(position.count * 2);
  for (let corner = 0; corner < position.count; corner += 3) {
    /* the same side for a whole triangle */
    const [x, y, z] = [normal.getX(corner), normal.getY(corner), normal.getZ(corner)].map(Math.abs);
    for (let index = corner; index < corner + 3; index++) {
      const [placeX, placeY, placeZ] = [position.getX(index), position.getY(index), position.getZ(index)];
      places.set(y > x && y > z ? [placeX, placeZ] : x > z ? [placeZ, placeY] : [placeX, placeY], index * 2);
    }
  }
  geometry.setAttribute("uv", new BufferAttribute(places, 2));
  return geometry;
}

export interface Ruin {
  width: number;
  height: number;
  thickness: number;
  /** How much of its height is missing at the lowest place, from 0 to 1 */
  decay?: number;
  arch?: { width: number; height: number; x?: number };
}

/** A piece of a wall that stands on the ground, with a ragged top and maybe an arch in it. It looks along z. */
export function ruinedWall({ width, height, thickness, decay = 0.35, arch }: Ruin, seed: number): BufferGeometry {
  const random = createRandom(seed);
  const shape = new Shape();
  shape.moveTo(-width / 2, -1).lineTo(width / 2, -1);
  const steps = Math.max(3, Math.round(width / 1.7));
  let level = 1 - random() * decay;
  for (let step = steps; step >= 0; step--) {
    const x = (step / steps - 0.5) * width;
    shape.lineTo(x, height * level);
    level = Math.min(1, Math.max(1 - decay, level + (random() - 0.5) * decay * 0.8));
    if (step > 0) shape.lineTo(x - random() * 0.5, height * level);
  }
  if (arch) {
    const [half, middle] = [arch.width / 2, arch.x ?? 0];
    const hole = new Path();
    hole.moveTo(middle - half, 0).lineTo(middle + half, 0).lineTo(middle + half, arch.height - half).absarc(middle, arch.height - half, half, 0, Math.PI, false).lineTo(middle - half, 0);
    shape.holes.push(hole);
  }
  return wrapped(new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -thickness / 2));
}
