/* Streaks of light that slowly fall into the void around an arena */
import { AdditiveBlending, BufferAttribute, Color, Matrix4, MeshBasicMaterial, Vector3 } from "three";
import { cone } from "../../figure/geometry.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { repeat, still } from "./tools.ts";

export interface Comets {
  kind: "comets";
  color: number;
  count: number;
  gap: [from: number, to: number];
  length: number;
}

/** In meters per second */
const SPEED = 5;
/** How far they fall until they start again, and where this is above the floor */
const [FALL, TOP] = [150, 95];

export function buildComets({ color, count, gap, length }: Comets, site: Site): Parts {
  const random = createRandom(733);
  /* bright at its head and dark at its end, which is not visible, as the light is added */
  const shape = cone(0.14, 1, 5).translate(0, 0.5, 0);
  const { position } = shape.attributes;
  const shine = new Color(color);
  shape.setAttribute("color", new BufferAttribute(Float32Array.from({ length: position.count * 3 }, (_, index) => shine.toArray()[index % 3] * Math.max(0, 1 - position.getY(Math.floor(index / 3))) ** 2), 3));
  const comets = Array.from({ length: count }, (_, index) => ({
    place: site.at(((index + random()) / count) * Math.PI * 2, gap[0] + random() * (gap[1] - gap[0]), 0),
    start: random() * FALL,
    speed: SPEED * (0.6 + random() * 0.8),
    size: new Vector3(1, 1, 1).multiplyScalar(0.7 + random() * 0.9).setY(length * (0.6 + random() * 0.8)),
  }));
  const mesh = repeat(shape, new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false, fog: false }), comets.map(() => new Matrix4()));
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  const matrix = new Matrix4();
  return {
    ...still(mesh),
    update(time) {
      comets.forEach(({ place, start, speed, size }, index) => {
        const height = site.floor + TOP - ((start + (time / 1000) * speed) % FALL);
        mesh.setMatrixAt(index, matrix.makeScale(size.x, size.y, size.z).setPosition(place.x, height, place.z));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
