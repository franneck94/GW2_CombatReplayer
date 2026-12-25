/* The hexagons of Cardinal Adina: high columns of stone. They jump, become pillars, and fall away at the edge. */
import { Color, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { turned } from "../../figure/geometry.ts";
import { METERS, toScene } from "../../space.ts";
import { addDetail } from "../platform.ts";
import { createRandom } from "../random.ts";
import { ease, instances, stateOf, type FixtureStyle, type Parts } from "./parts.ts";

/** In inches. The logged height is that of their bottom. */
const RADIUS = 64;
const HEIGHT = 431;
/** In meters */
const PILLAR = 3.6;
const FALL = 34;
const CENTER = [14_909, -1472];
const CENTER_RADIUS = 130;

const BASALT = new Color(0x553226);
const MOSS = new Color(0x4a5e32);
const UP = new Vector3(0, 1, 0);

/** How far it is above its usual place in meters, and how bright it is */
function poseOf(fixture: Fixture, time: number): { rise: number; light: number } {
  const { name, since } = stateOf(fixture, time);
  switch (name) {
    case "autoattack":
    case "autoattackgl":
      return { rise: Math.sin(Math.min(1, since / 0.7) * Math.PI) * 0.55, light: since < 0.7 ? 1.5 : 1 };
    case "up":
      return { rise: ease(since / 0.45) * PILLAR, light: 1.25 };
    case "damagea":
      return { rise: PILLAR + Math.sin(since * 40) * 0.03, light: 1.6 };
    case "damageb":
      return { rise: (1 - ease(since / 0.8)) * PILLAR, light: 1.6 };
    case "offngone":
      return { rise: -((since / 1.6) ** 2) * FALL, light: 0.8 };
    case "restore":
    case "restoreglow":
      return { rise: -(1 - ease(since / 1.6)) * FALL * 0.4, light: 1 };
    case "edgeglow":
      return { rise: 0, light: 2.2 };
    default:
      return { rise: 0, light: 1 };
  }
}

export function buildTiles(fixtures: Fixture[], { detail }: FixtureStyle): Parts {
  const [radius, height] = [RADIUS * METERS, HEIGHT * METERS];
  const column = turned([[radius * 0.985, 0], [radius * 0.985, height - 0.12], [radius * 0.9, height], [0, height]], 6, Math.PI / 6);
  const material = addDetail(new MeshStandardMaterial({ roughness: 0.92, flatShading: true }), detail, 0.85);
  const random = createRandom(29);
  const tiles = fixtures.map((fixture) => {
    const [x, y, z] = fixture.path.points;
    const isCenter = Math.hypot(x - CENTER[0], y - CENTER[1]) < CENTER_RADIUS;
    return {
      fixture,
      place: toScene([x, y, z]),
      turn: new Quaternion().setFromAxisAngle(UP, fixture.facing.values[0] ?? 0),
      color: (isCenter ? MOSS : BASALT).clone().multiplyScalar(0.72 + random() * 0.6),
    };
  });
  const object = instances(column, material, tiles.map(() => new Matrix4()));
  const [matrix, scale, place, color] = [new Matrix4(), new Vector3(1, 1, 1), new Vector3(), new Color()];
  return {
    object,
    update: (time) => {
      tiles.forEach((tile, index) => {
        const { rise, light } = poseOf(tile.fixture, time);
        const isGone = rise < -FALL;
        object.setMatrixAt(index, matrix.compose(place.copy(tile.place).setY(tile.place.y + rise), tile.turn, scale.setScalar(isGone ? 0 : 1)));
        object.setColorAt(index, color.copy(tile.color).multiplyScalar(light));
      });
      object.instanceMatrix.needsUpdate = true;
      if (object.instanceColor) object.instanceColor.needsUpdate = true;
    },
  };
}
