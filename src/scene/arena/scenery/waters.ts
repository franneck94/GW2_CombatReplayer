/* Still or slow water with a flat surface, like a river or a lake. Where the ground is higher it hides the water. */
import { Mesh, MeshStandardMaterial, RepeatWrapping, Shape, ShapeGeometry, Vector2, Group, type Texture } from "three";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";

export interface Waters {
  kind: "waters";
  color: number;
  /** In inches of the game, with the height above the floor */
  pools: { outline: [x: number, y: number][]; height: number }[];
  /** In meters per second */
  flow?: [east: number, south: number];
  opacity?: number;
}

/** Of the pattern of the waves, in meters */
const WAVES = 13;

export function buildWaters({ color, pools, flow = [0.12, 0.2], opacity = 0.86 }: Waters, site: Site, detail: Texture): Parts {
  const waves = detail.clone();
  waves.wrapS = waves.wrapT = RepeatWrapping;
  waves.repeat.setScalar(1 / WAVES);
  const material = new MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.1, transparent: true, opacity, bumpMap: waves, bumpScale: 1.1 });
  const object = new Group();
  for (const { outline, height } of pools) {
    /* the coordinates of the picture are its places in meters */
    const shape = new ShapeGeometry(new Shape(outline.map(([x, y]) => new Vector2(x * METERS - site.center.x, y * METERS + site.center.z))));
    const water = new Mesh(shape.rotateX(-Math.PI / 2), material);
    water.position.set(site.center.x, site.floor + height * METERS, site.center.z);
    water.receiveShadow = true;
    object.add(water);
  }
  return {
    object,
    update: (time) => waves.offset.set(((-flow[0] * time) / 1000 / WAVES) % 1, ((flow[1] * time) / 1000 / WAVES) % 1),
  };
}
