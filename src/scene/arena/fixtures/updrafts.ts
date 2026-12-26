/* Winds that go up at the edge of a platform and carry the players to the next one, as at Sabir */
import { DoubleSide, Group, Matrix4, Mesh, RingGeometry, Vector3 } from "three";
import { METERS } from "../../space.ts";
import { buildStream } from "../streams.ts";
import { createHeat } from "./heat.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

const HEIGHT = 9;
const WIND = 0x9fd8ff;
const GLOW = 0x6ab8ff;
const RING = [1.1, 1.75];
const RISE_SECONDS = 0.8;

export const buildUpdrafts: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  const ring = new RingGeometry(RING[0], RING[1], 32).rotateX(-Math.PI / 2).translate(0, 0.08, 0);
  const planes = (width: number, height: number, count: number) =>
    Array.from({ length: count }, (_, index) => new Matrix4().makeRotationY((index * Math.PI) / count).scale(new Vector3(width, height, 1)));
  const winds = fixtures.map((fixture) => {
    const streams = [buildStream("light", GLOW, planes(3.4, HEIGHT, 2), detail), buildStream("steam", WIND, planes(4.6, HEIGHT * 0.75, 3), detail)];
    const material = createHeat(detail);
    material.side = DoubleSide;
    material.uniforms.color.value.set(GLOW);
    const group = new Group().add(...streams.map(({ mesh }) => mesh), new Mesh(ring, material));
    follow(group, fixture, 0);
    object.add(group);
    return { fixture, group, streams, material };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, group, streams, material } of winds) {
        const { name, since } = stateOf(fixture, time);
        group.visible = name === "on";
        if (!group.visible) continue;
        /* some are higher than the others */
        group.scale.y = ease(since / RISE_SECONDS) * (fixture.radius ? (fixture.radius * METERS) / HEIGHT : 1);
        group.rotation.y = time / 500;
        material.uniforms.time.value = time / 1000;
        material.uniforms.strength.value = 0.8;
        for (const stream of streams) stream.update(time / 1000);
      }
    },
  };
};
