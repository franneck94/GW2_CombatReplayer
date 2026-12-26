/* The fountains of Matthias. He corrupts them one after another, and then they need a while until they are clean again. */
import { CircleGeometry, Color, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { ball, box, join, rod, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { buildStream } from "../streams.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

const CLEAN = new Color(0x9fd4ea);
const CORRUPT = new Color(0xd01020);
const CHANGE_SECONDS = 1.5;
/** In meters */
const RADIUS = 2.7;
const UP = new Vector3(0, 1, 0);

function basin() {
  const posts = Array.from({ length: 8 }, (_, index) => box(0.34, 0.95, 0.34).translate(RADIUS + 0.05, 0.47, 0).rotateY((index / 8) * Math.PI * 2));
  return join(
    turned([[0, 0], [RADIUS + 0.35, 0], [RADIUS + 0.35, 0.18], [RADIUS, 0.28], [RADIUS, 0.68], [RADIUS + 0.16, 0.74], [RADIUS + 0.16, 0.86], [RADIUS - 0.3, 0.86], [RADIUS - 0.3, 0.3], [0, 0.3]], 24),
    ...posts,
    turned([[0.6, 0.3], [0.36, 0.6], [0.26, 1.3], [0.34, 1.55], [1.05, 1.85], [1.12, 1.98], [0.9, 1.98], [0.2, 1.72], [0.2, 2.5], [0, 2.7]], 16),
    ball(0.22).translate(0, 2.7, 0),
    rod(0.5, 0.5, 0.2, 12).translate(0, 0.4, 0),
  );
}

export const buildFountains: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  const stone = addRelief(new MeshStandardMaterial({ color: 0x8d8f94, roughness: 0.9, side: 2 }), { contrast: 0.8 });
  const shape = basin();
  const surface = new CircleGeometry(RADIUS - 0.25, 32).rotateX(-Math.PI / 2).translate(0, 0.66, 0);
  const fountains = fixtures.map((fixture) => {
    const water = new MeshStandardMaterial({ color: CLEAN, emissive: CLEAN, emissiveIntensity: 0.25, roughness: 0.12, metalness: 0.2 });
    const falling = [0, 1, 2].map((turn) => new Matrix4().compose(new Vector3(0, 0.6, 0), new Quaternion().setFromAxisAngle(UP, (turn * Math.PI) / 3), new Vector3(2.1, 2.7, 1)));
    const stream = buildStream("water", 0xffffff, falling, detail);
    const group = new Group();
    const stand = new Mesh(shape, stone);
    stand.castShadow = stand.receiveShadow = true;
    group.add(stand, new Mesh(surface, water), stream.mesh);
    follow(group, fixture, 0);
    object.add(group);
    return { fixture, water, stream };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, water, stream } of fountains) {
        const { name, since } = stateOf(fixture, time);
        const change = ease(since / CHANGE_SECONDS);
        const corruption = name === "corrupt" ? change : name === "purify" ? 1 - change : 0;
        water.color.copy(CLEAN).lerp(CORRUPT, corruption);
        water.emissive.copy(water.color);
        water.emissiveIntensity = 0.25 + corruption * 0.7;
        stream.color.copy(water.color);
        stream.update(time / 1000);
      }
    },
  };
};
