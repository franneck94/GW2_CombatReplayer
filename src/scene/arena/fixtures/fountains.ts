/* The fountains of Matthias. He corrupts them one after another, and then they need a while until they are clean again. */
import { Color, Group, Mesh, MeshStandardMaterial, Shape, ShapeGeometry } from "three";
import { turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

const CLEAN = new Color(0x5f9fbc);
const CORRUPT = new Color(0xd01020);
const CHANGE_SECONDS = 1.5;
/** In meters */
const RADIUS = 3.7;
/** The middle of the basin is this far in front of the wall, which cuts it in half. Measured in the map of the game. */
const AHEAD = 0.8;
/** How much more than half of the circle there is at each end, which the rim of the platform covers */
const REST = Math.asin(AHEAD / RADIUS);

/** Half of a round basin with a low rim. The wall is towards +x. */
const basin = () => turned([[RADIUS - 0.6, 0], [RADIUS, 0], [RADIUS - 0.06, 0.18], [RADIUS - 0.18, 0.24], [RADIUS - 0.42, 0.24], [RADIUS - 0.55, 0.16], [RADIUS - 0.6, 0]], 24, Math.PI - REST, Math.PI + REST * 2).translate(-AHEAD, 0, 0);

export const buildFountains: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const stone = addRelief(new MeshStandardMaterial({ color: 0x8d8f94, roughness: 0.9, side: 2 }), { contrast: 0.8 });
  const shape = basin();
  const surface = new ShapeGeometry(new Shape().absarc(0, 0, RADIUS - 0.5, Math.PI / 2 - REST, Math.PI * 1.5 + REST, false), 24).rotateX(-Math.PI / 2).translate(-AHEAD, 0.09, 0);
  const fountains = fixtures.map((fixture) => {
    const water = new MeshStandardMaterial({ color: CLEAN, emissive: CLEAN, emissiveIntensity: 0.15, roughness: 0.35, metalness: 0.1 });
    const group = new Group();
    const stand = new Mesh(shape, stone);
    stand.castShadow = stand.receiveShadow = true;
    group.add(stand, new Mesh(surface, water));
    follow(group, fixture, 0);
    object.add(group);
    return { fixture, water };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, water } of fountains) {
        const { name, since } = stateOf(fixture, time);
        const change = ease(since / CHANGE_SECONDS);
        const corruption = name === "corrupt" ? change : name === "purify" ? 1 - change : 0;
        water.color.copy(CLEAN).lerp(CORRUPT, corruption);
        water.emissive.copy(water.color);
        water.emissiveIntensity = 0.15 + corruption * 0.7;
      }
    },
  };
};
