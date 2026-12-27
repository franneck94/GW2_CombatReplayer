/* The water tornados that Kenut sends over her platform */
import { DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, Vector2, type Texture } from "three";
import { METERS } from "../../space.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

/** Radius and height of the funnel, for a radius of 1 at its top */
const FUNNEL: [radius: number, height: number][] = [[0.3, 0], [0.34, 0.6], [0.45, 1.5], [0.65, 2.6], [1, 3.8]];
/** Color, width, opacity and turns per second of each layer, from the inside to the outside */
const LAYERS: [color: number, width: number, opacity: number, speed: number][] = [[0x1c6f9e, 0.65, 0.75, 1.3], [0x48b8e0, 1, 0.55, 1], [0xd8f6ff, 1.3, 0.4, 0.75]];
const RISE_SECONDS = 0.5;

export const buildWaterspouts: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  const shape = new LatheGeometry(FUNNEL.map(([radius, height]) => new Vector2(radius, height)), 24);
  /* one clouds texture for each layer, as they turn at different speeds */
  const layers = LAYERS.map(([color, width, opacity, speed]) => {
    const clouds: Texture = detail.clone();
    clouds.repeat.set(2, 0.7);
    return { width, speed, clouds, material: new MeshBasicMaterial({ color, alphaMap: clouds, opacity, transparent: true, depthWrite: false, side: DoubleSide }) };
  });
  const spouts = fixtures.map((fixture) => {
    const group = new Group().add(
      ...layers.map(({ material, width }) => {
        const mesh = new Mesh(shape, material);
        mesh.scale.set(width, 1, width);
        return mesh;
      }),
    );
    object.add(group);
    return { fixture, group };
  });
  return {
    object,
    update: (time) => {
      for (const { clouds, speed } of layers) clouds.offset.set((-time / 1000) * speed, (-time / 4000) * speed);
      for (const { fixture, group } of spouts) {
        const { name, since } = stateOf(fixture, time);
        group.visible = name === "on";
        if (!group.visible) continue;
        follow(group, fixture, time);
        const radius = (fixture.radius ?? 80) * METERS;
        group.scale.set(radius, radius * ease(since / RISE_SECONDS), radius);
      }
    },
  };
};
