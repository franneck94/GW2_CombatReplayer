/* The swamp of Slothasor: poisonous mushrooms that spit and can be eaten, and others that turn a player into a slubling */
import { Group, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { ball, bowl, join, ring, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { toHeading, toScene } from "../../space.ts";
import { ease, instances, stateOf, type FixtureBuilder } from "./parts.ts";

const GROW_SECONDS = 1.2;
const EATEN_SECONDS = 0.45;
const SPIT_SECONDS = 0.7;
const UP = new Vector3(0, 1, 0);

/** With a height of 1.6 meters. The parts are the stem, the cap, and what shines. */
function mushroom(): [stem: BufferGeometry, cap: BufferGeometry, light: BufferGeometry] {
  const small = [[0.62, 0.35, 0.5], [-0.5, 0.5, 0.42], [0.15, -0.68, 0.36]];
  const stem = (size: number) => turned([[0.3, 0], [0.19, 0.3], [0.17, 0.8], [0.24, 1.15]], 9).scale(size, size, size);
  const cap = (size: number) => bowl(0.82, Math.PI * 0.52).scale(1, 0.72, 1).translate(0, 1.02, 0).scale(size, size, size);
  const gills = (size: number) => turned([[0.2, 1.08], [0.78, 1.0]], 16).scale(size, size, size);
  const spots = Array.from({ length: 11 }, (_, index) => {
    const [angle, height] = [index * 2.4, 0.25 + ((index * 0.37) % 1) * 0.65];
    const radius = Math.sqrt(1 - height ** 2) * 0.82;
    return ball(0.055 + (index % 3) * 0.022).translate(Math.cos(angle) * radius, 1.02 + height * 0.59, Math.sin(angle) * radius);
  });
  const all = (build: (size: number) => BufferGeometry) => join(build(1), ...small.map(([x, z, size]) => build(size).translate(x, 0, z)));
  return [all(stem), all(cap), join(all(gills), ...spots)];
}

/** The size of a mushroom, and how much it is stretched */
type Growth = (fixture: Fixture, time: number) => { size: number; stretch: number };

const poisonous: Growth = (fixture, time) => {
  const { name, since } = stateOf(fixture, time);
  if (name === "demolish") return { size: 1 - ease(since / EATEN_SECONDS), stretch: 1 };
  if (name === "rebuild") return { size: ease(since / GROW_SECONDS), stretch: 1 };
  if (name === "launch" && since < SPIT_SECONDS) return { size: 1, stretch: 1 + Math.sin((since / SPIT_SECONDS) * Math.PI * 2) * -0.28 };
  return { size: 1, stretch: 1 + Math.sin(time / 700 + fixture.path.points[0]) * 0.03 };
};

const imbued: Growth = (fixture, time) => {
  const { name, since } = stateOf(fixture, time);
  const stretch = 1 + Math.sin(time / 400) * 0.06;
  if (name === "on") return { size: 1.5 * ease(since / GROW_SECONDS), stretch };
  /* without any states it is not known when they are there */
  return { size: name === "off" ? 1.5 * (1 - ease(since / EATEN_SECONDS)) : 0, stretch };
};

const growing = (growth: Growth, cap: number, glow: number): FixtureBuilder => (fixtures) => {
  const [stemShape, capShape, lightShape] = mushroom();
  const none = fixtures.map(() => new Matrix4());
  const surfaces = [
    addRelief(new MeshStandardMaterial({ color: 0xb9ac86, roughness: 0.9 }), { contrast: 0.6 }),
    addRelief(new MeshStandardMaterial({ color: cap, roughness: 0.6 }), { contrast: 0.5 }),
    new MeshStandardMaterial({ color: glow, emissive: glow, emissiveIntensity: 1.3, roughness: 0.5, side: 2 }),
  ];
  const meshes = [stemShape, capShape, lightShape].map((shape, index) => instances(shape, surfaces[index], none));
  const object = new Group();
  object.add(...meshes);
  const places = fixtures.map(({ path: { points }, facing }) => ({ place: toScene([points[0], points[1], points[2]]), turn: new Quaternion().setFromAxisAngle(UP, toHeading(facing.values[0] ?? points[0])) }));
  const [matrix, scale] = [new Matrix4(), new Vector3()];
  return {
    object,
    update: (time) => {
      fixtures.forEach((fixture, index) => {
        const { size, stretch } = growth(fixture, time);
        matrix.compose(places[index].place, places[index].turn, scale.set(size / Math.sqrt(stretch), size * stretch, size / Math.sqrt(stretch)));
        for (const mesh of meshes) mesh.setMatrixAt(index, matrix);
      });
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
    },
  };
};

export const buildMushrooms = growing(poisonous, 0x7d5a1c, 0xb8ff3a);
export const buildShrooms: FixtureBuilder = (fixtures, style) => {
  const parts = growing(imbued, 0x3a2a86, 0x8a7bff)(fixtures, style);
  const marks = instances(ring(1.5, 0.05).rotateX(Math.PI / 2), new MeshStandardMaterial({ color: 0x8a7bff, emissive: 0x8a7bff, emissiveIntensity: 1.6 }), fixtures.map(({ path: { points } }) => new Matrix4().setPosition(toScene([points[0], points[1], points[2]]))));
  marks.castShadow = false;
  parts.object.add(marks);
  return {
    ...parts,
    update: (time) => {
      parts.update(time);
      marks.visible = fixtures.some((fixture) => stateOf(fixture, time).name === "on");
    },
  };
};
