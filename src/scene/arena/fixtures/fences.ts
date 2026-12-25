/* Walls of energy that keep the players in a part of an arena */
import { Group, Matrix4 } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { METERS } from "../../space.ts";
import { buildStream } from "../streams.ts";
import { follow, stateOf, type FixtureStyle, type Parts } from "./parts.ts";

/** In meters */
const HEIGHT = 3.6;
const GREEN = 0x3cffa0;

/** Their x axis goes along the wall, and the radius is half of its length. */
export function buildFences(fixtures: Fixture[], { detail }: FixtureStyle): Parts {
  const object = new Group();
  const fences = fixtures.map((fixture) => {
    const energy = buildStream("energy", GREEN, [new Matrix4().makeScale((fixture.radius ?? 300) * 2 * METERS, HEIGHT, 1)], detail);
    const group = new Group().add(energy.mesh);
    follow(group, fixture, 0);
    object.add(group);
    return { fixture, group, energy };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, group, energy } of fences) {
        group.visible = stateOf(fixture, time).name === "on";
        energy.update(time / 1000);
      }
    },
  };
}
