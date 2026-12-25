import { Group, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { join, ring, rod, turned } from "../../figure/geometry.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { facingCenter, placed, repeat, UP } from "./tools.ts";

/** Bowls with a fire on iron stands */
export interface Braziers {
  kind: "braziers";
  color: number;
  fire: number;
  count: number;
  gap: number;
}

const HEIGHT = 2.3;

function stand(): BufferGeometry {
  const legs = [0, 1, 2].map((index) => rod(0.06, 0.05, HEIGHT + 0.2, 5).rotateZ(0.3).translate(0.42, HEIGHT / 2 - 0.1, 0).rotateY((index * Math.PI * 2) / 3));
  return join(...legs, turned([[0.12, HEIGHT - 0.35], [0.5, HEIGHT - 0.2], [0.72, HEIGHT + 0.15], [0.62, HEIGHT + 0.12], [0.3, HEIGHT - 0.05], [0, HEIGHT - 0.08]], 12), ring(0.72, 0.05).rotateX(Math.PI / 2).translate(0, HEIGHT + 0.14, 0), ring(0.36, 0.04).rotateX(Math.PI / 2).translate(0, HEIGHT * 0.45, 0));
}

export function buildBraziers({ color, fire, count, gap }: Braziers, site: Site, detail: Texture): Parts {
  const angles = Array.from({ length: count }, (_, index) => ((index + 0.5) / count) * Math.PI * 2);
  const places = angles.map((angle) => {
    const place = site.at(angle, gap, 0);
    return place.setY(site.groundAt(place.x, place.z));
  });
  const flames = places.flatMap((place) => [0, Math.PI / 2].map((turn) => new Matrix4().compose(new Vector3(place.x, place.y + HEIGHT, place.z), new Quaternion().setFromAxisAngle(UP, turn), new Vector3(1.5, 2.4, 1))));
  const stream = buildStream("fire", fire, flames, detail);
  const iron = new MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.6 });
  return { object: new Group().add(repeat(stand(), iron, places.map((place, index) => placed(place, facingCenter(angles[index]))), true), stream.mesh), update: (time) => stream.update(time / 1000) };
}
