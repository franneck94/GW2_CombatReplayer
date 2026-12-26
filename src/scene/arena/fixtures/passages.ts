/* Where somebody goes into Qadim's lamp or comes back: blue smoke whirls around a column of light. */
import { Group, Matrix4, Vector3 } from "three";
import { buildStream } from "../streams.ts";
import { ease, follow, type FixtureBuilder } from "./parts.ts";

/** In seconds. It starts before the first one goes, so that it can be seen where they will go. */
const [BEFORE, AFTER] = [1.4, 2.6];
const HEIGHT = 14;
const LIGHT = 0x7fc4ff;
const SMOKE = 0x3f6fd8;

/** From 0 to 1 */
function strengthAt(times: ArrayLike<number>, time: number): number {
  let strength = 0;
  for (let index = 0; index < times.length; index++) {
    const since = (time - times[index]) / 1000;
    strength = Math.max(strength, since < 0 ? ease(1 + since / BEFORE) : 1 - ease(since / AFTER));
  }
  return strength;
}

export const buildPassages: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  /* planes through the middle, so that there is one towards every direction */
  const planes = (width: number, height: number) => [0, 1, 2].map((index) => new Matrix4().makeRotationY((index * Math.PI) / 3).scale(new Vector3(width, height, 1)));
  const passages = fixtures.map((fixture) => {
    const streams = [buildStream("light", LIGHT, planes(8, HEIGHT), detail), buildStream("steam", SMOKE, planes(13, HEIGHT * 0.8), detail)];
    const group = new Group().add(...streams.map(({ mesh }) => mesh));
    follow(group, fixture, 0);
    object.add(group);
    return { fixture, group, streams };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, group, streams } of passages) {
        const strength = strengthAt(fixture.states.times, time);
        group.visible = strength > 0.01;
        group.scale.set(0.3 + 0.7 * strength, strength, 0.3 + 0.7 * strength);
        group.rotation.y = time / 400;
        for (const stream of streams) stream.update(time / 1000);
      }
    },
  };
};
