/* The low walls around an arena that keep the players in it during the fight */
import { Group, Matrix4, Quaternion, Vector3 } from "three";
import { METERS, toScene } from "../../space.ts";
import { buildStream } from "../streams.ts";
import { stateOf, type FixtureBuilder } from "./parts.ts";

/** In meters */
const HEIGHT = 1.4;
/** Enough straight parts that it looks round */
const PARTS = 64;
const UP = new Vector3(0, 1, 0);

/** The place of each is its middle, and the radius that of the circle. */
export const buildRingWalls: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  const walls = fixtures.map((fixture) => {
    const [x, y, z] = fixture.path.points;
    const radius = (fixture.radius ?? 1000) * METERS;
    const middle = toScene([x, y, z]);
    const size = new Vector3(2 * radius * Math.tan(Math.PI / PARTS), HEIGHT, 1);
    const places = Array.from({ length: PARTS }, (_, index) => {
      const angle = (index / PARTS) * Math.PI * 2;
      const place = new Vector3(Math.sin(angle) * radius, 0, Math.cos(angle) * radius).add(middle);
      return new Matrix4().compose(place, new Quaternion().setFromAxisAngle(UP, angle), size);
    });
    const energy = buildStream("energy", Number(`0x${(fixture.color ?? "#ff2a1a").slice(1)}`), places, detail);
    energy.mesh.frustumCulled = false;
    object.add(energy.mesh);
    return { fixture, energy };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, energy } of walls) {
        energy.mesh.visible = stateOf(fixture, time).name === "on";
        energy.update(time / 1000);
      }
    },
  };
};
