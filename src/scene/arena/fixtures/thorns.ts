/* The mines of Cardinal Adina: bundles of dark thorns with yellow light in them, which come out of the ground */
import { InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { join, tinted, tube, type Gradient } from "../../figure/geometry.ts";
import { METERS, toScene } from "../../space.ts";
import { ease, instances, stateOf, type Parts } from "./parts.ts";
import { painted } from "../../actors/creature.ts";

const COUNT = 6;
const RISE_SECONDS = 0.35;
const LIGHT: Gradient = [[0, 0xffd84a], [0.42, 0xf0a818], [0.62, 0x4a2a0c], [0.8, 0x18120f], [1, 0x120e0d]];
/** In meters, from the middle of a bundle to its outer thorns */
const REACH = 0.6;
const UP = new Vector3(0, 1, 0);

function bundle() {
  return join(...Array.from({ length: COUNT }, (_, index) => {
    const [angle, height] = [(index / COUNT) * Math.PI * 2 + (index % 2) * 0.3, 0.95 + ((index * 7) % 3) * 0.28];
    const [x, z] = [Math.cos(angle), Math.sin(angle)];
    /* they lean out first and then to each other */
    const thorn = tube([[x * 0.2, -0.1, z * 0.2], [x * 0.52, height * 0.36, z * 0.52], [x * 0.46, height * 0.7, z * 0.46], [x * 0.16, height, z * 0.16]], [0.15, 0.12, 0.075, 0.006], 5);
    /* light on the inner side */
    return tinted(thorn, (cornerX, y, cornerZ) => [Math.min(1, Math.hypot(cornerX, cornerZ) * 1.7 + Math.max(0, 0.3 - y) * 1.2 + (Math.sin(y * 17 + index) + 1) * 0.12), LIGHT]);
  }));
}

export function buildThorns(fixtures: Fixture[]): Parts {
  const material = painted({ roughness: 0.6, emissive: 0x7a4a00, emissiveIntensity: 0.75 }, { contrast: 0.5 });
  const object: InstancedMesh = instances(bundle(), material, fixtures.map(() => new Matrix4()));
  const [matrix, place, turn, size] = [new Matrix4(), new Vector3(), new Quaternion(), new Vector3()];
  return {
    object,
    update: (time) => {
      fixtures.forEach((fixture, index) => {
        const { name, since } = stateOf(fixture, time);
        const height = name === "up" ? ease(since / RISE_SECONDS) : 0;
        const [x, y, z] = fixture.path.points;
        /* one with a radius fills it and stands twice as high */
        const [wide, tall] = fixture.radius ? [(fixture.radius * METERS) / REACH, 2] : [1.15, 1.15];
        object.setMatrixAt(index, matrix.compose(place.copy(toScene([x, y, z])), turn.setFromAxisAngle(UP, index * 1.3), size.set(height > 0 ? wide : 0, height * tall, height > 0 ? wide : 0)));
      });
      object.instanceMatrix.needsUpdate = true;
    },
  };
}
