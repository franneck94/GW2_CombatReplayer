/* A row of spears that come out of the ground and close a part of an arena, behind which nobody survives */
import { Group, Matrix4, MeshStandardMaterial, Quaternion, Euler, Vector3 } from "three";
import { METERS } from "../../space.ts";
import { createRandom } from "../random.ts";
import { spear } from "../scenery/spears.ts";
import { ease, heightOf, instances, stateOf, type FixtureBuilder } from "./parts.ts";

/** All of these are in meters. */
const STEP = 0.8;
const DEPTH = 2.6;
/** Twice as large as those around the arena would hide the one who stands behind them. */
const SIZE = 1.25;
const HEIGHT = 4.6;
const RISE_SECONDS = 0.6;

/** The state "on" brings them up. The line goes from its place to its other end, and they stand to the left of that direction. */
export const buildPalisades: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const random = createRandom(29);
  /* a dull red glow, so that they stand out from the spears around the arena */
  const iron = new MeshStandardMaterial({ color: 0x3a302c, emissive: 0x571505, roughness: 0.5, metalness: 0.6 });
  const rows = fixtures.map((fixture) => {
    const [fromX, fromY] = fixture.path.points;
    const [toX, toY] = fixture.to!;
    const length = Math.hypot(toX - fromX, toY - fromY) * METERS;
    const [alongX, alongY] = [((toX - fromX) * METERS) / length, ((toY - fromY) * METERS) / length];
    const places = Array.from({ length: Math.ceil(length / STEP) }, (_, index) => {
      const along = Math.min(length, (index + random() * 0.7) * STEP);
      const behind = random() * DEPTH;
      /* north of the game is the negative z of the scene */
      const position = new Vector3(fromX * METERS + alongX * along - alongY * behind, 0, -(fromY * METERS + alongY * along + alongX * behind));
      const turn = new Quaternion().setFromEuler(new Euler((random() - 0.5) * 0.45, random() * Math.PI, (random() - 0.5) * 0.45, "YXZ"));
      const size = SIZE * (0.85 + random() * 0.35);
      return new Matrix4().compose(position, turn, new Vector3(size, size, size));
    });
    const mesh = instances(spear(), iron, places);
    object.add(mesh);
    return { fixture, mesh };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, mesh } of rows) {
        const { name, since } = stateOf(fixture, time);
        const change = ease(since / RISE_SECONDS);
        const up = name === "on" ? change : name === "" ? 0 : 1 - change;
        mesh.visible = up > 0.01;
        /* the height of the game gets smaller higher up */
        mesh.position.y = -heightOf(fixture, time) * METERS - (1 - up) * HEIGHT;
      }
    },
  };
};
