/* The fountains of Matthias. He corrupts them one after another, and then they need a while until they are clean again. */
import { CircleGeometry, Color, Group, Mesh, MeshStandardMaterial } from "three";
import { box, join, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

const CLEAN = new Color(0x5f9fbc);
const CORRUPT = new Color(0xd01020);
const CHANGE_SECONDS = 1.5;
/** In meters */
const RADIUS = 3.7;

/** A flat well in the floor: a low rim with eight stones, and a flat stone in the middle */
function basin() {
  const stones = Array.from({ length: 8 }, (_, index) => box(0.5, 0.3, 0.9).translate(RADIUS - 0.24, 0.15, 0).rotateY((index / 8) * Math.PI * 2));
  return join(
    turned([[RADIUS - 0.6, 0], [RADIUS, 0], [RADIUS - 0.06, 0.18], [RADIUS - 0.18, 0.24], [RADIUS - 0.42, 0.24], [RADIUS - 0.55, 0.16], [RADIUS - 0.6, 0]], 40),
    ...stones,
    turned([[1.15, 0], [1.05, 0.14], [0.8, 0.15], [0.72, 0.1], [0.45, 0.1], [0.36, 0.19], [0, 0.2]], 24),
  );
}

export const buildFountains: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const stone = addRelief(new MeshStandardMaterial({ color: 0x8d8f94, roughness: 0.9, side: 2 }), { contrast: 0.8 });
  const shape = basin();
  const surface = new CircleGeometry(RADIUS - 0.5, 40).rotateX(-Math.PI / 2).translate(0, 0.09, 0);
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
