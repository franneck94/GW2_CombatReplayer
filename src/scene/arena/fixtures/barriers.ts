/* The walls of spirits around Gorseval. Each part of it is there until somebody breaks it. */
import { Matrix4, Quaternion, Vector3 } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { toHeading, toScene } from "../../space.ts";
import { buildStream } from "../streams.ts";
import { ease, stateOf, type FixtureBuilder } from "./parts.ts";

/** In meters */
const WIDTH = 40;
const HEIGHT = 17;
/** The eight of them stand on a circle of 47.5 m, around which each one bends */
const ARC = WIDTH / 47.5;
const RISE_SECONDS = 1.5;
const FALL_SECONDS = 0.8;
/** Several layers behind each other make it look thick. */
const LAYERS = [0, 0.9];
const UP = new Vector3(0, 1, 0);

/** From 0 to 1. A wall is there from the start of the fight, although its first state `unlurk` comes 1 to 2 s later. After somebody broke it, the same state brings it back. */
function strengthOf(fixture: Fixture, time: number): number {
  const { name, since } = stateOf(fixture, time);
  if (name === "demolish") return 1 - ease(since / FALL_SECONDS);
  const isBack = name === "unlurk" && time >= fixture.states.times[fixture.states.names.indexOf("demolish")];
  return isBack ? ease(since / RISE_SECONDS) : 1;
}

export const buildBarriers: FixtureBuilder = (fixtures, { detail }) => {
  const parts = fixtures.flatMap((fixture) => {
    const [x, y, z] = fixture.path.points;
    const turn = new Quaternion().setFromAxisAngle(UP, toHeading(fixture.facing.values[0] ?? 0));
    return LAYERS.map((back) => ({ fixture, turn, place: toScene([x, y, z]).add(new Vector3(0, 0, back).applyQuaternion(turn)) }));
  });
  const stream = buildStream("spirit", 0x4fb4ec, parts.map(() => new Matrix4()), detail, ARC);
  stream.mesh.frustumCulled = false;
  const [matrix, scale] = [new Matrix4(), new Vector3()];
  return {
    object: stream.mesh,
    update: (time) => {
      parts.forEach(({ fixture, turn, place }, index) => {
        const strength = strengthOf(fixture, time);
        stream.mesh.setMatrixAt(index, matrix.compose(place, turn, scale.set(strength > 0 ? WIDTH : 0, HEIGHT * strength, WIDTH)));
      });
      stream.mesh.instanceMatrix.needsUpdate = true;
      stream.update(time / 1000);
    },
  };
};
