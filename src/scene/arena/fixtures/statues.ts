/* The statues around Keep Construct: giant priests of white stone that light up, break, and come back */
import { Group, Mesh, MeshStandardMaterial } from "three";
import { around, both } from "../../actors/sculpture.ts";
import { boulder, box, cone, join, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { toHeading } from "../../space.ts";
import { hideFromBehind } from "../scenery/tools.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

const BREAK_SECONDS = 1.6;
const RISE_SECONDS = 2;
/** So bright that the stone cannot be seen anymore */
const GLOW = 0xfff0c4;
/** They stand on the ledge below the windows, which is so high in meters. */
export const LEDGE = 1.35;
const SCALE = 2.25;

/** A bearded priest with his hands in the sleeves of a wide cape and with a round hood, looking along +z, about 6.2 meters high */
export function robedStatue() {
  return join(
    box(2.3, 0.36, 2.3).translate(0, 0.18, 0), box(1.9, 0.3, 1.9).translate(0, 0.5, 0),
    turned([[0.8, 0.62], [0.68, 1.1], [0.62, 2.4], [0.66, 3.6]], 14), ...around(13, (angle) => rod(0.12, 0.09, 2.5, 5).translate(0, 1.85, 0.64).rotateY(angle)),
    /* the cape ends in long wet points */
    turned([[0.8, 2.3], [1.02, 2.5], [1.12, 3.3], [1.02, 4.1], [0.7, 4.65], [0.36, 4.9]], 16).scale(1.12, 1, 0.8), ...around(11, (angle, index) => cone(0.24, 0.9 + (index % 3) * 0.35, 5).rotateX(Math.PI).translate(0, 2.15 - (index % 3) * 0.14, 0.92).rotateY(angle).scale(1.12, 1, 0.8)),
    ...both((side) => tube([[side * 1, 4.05, 0.1], [side * 0.86, 3.35, 0.6], [side * 0.1, 3.35, 0.95]], [0.36, 0.34, 0.26], 8)), ...both((side) => cone(0.26, 0.95, 5).rotateX(Math.PI).translate(side * 0.55, 2.8, 0.75)),
    /* the face with a brow, a nose and a beard, and the hood around it */
    boulder(0.56, 0.8, 0.6, 4, 0.06).translate(0, 5.16, 0.16), box(0.4, 0.09, 0.12).translate(0, 5.34, 0.44), cone(0.07, 0.24, 4).translate(0, 5.18, 0.48), cone(0.2, 0.75, 6).rotateX(Math.PI - 0.12).translate(0, 4.72, 0.44),
    boulder(1.02, 1.02, 0.86, 9, 0.05).translate(0, 5.3, -0.16), ring(0.43, 0.11).scale(0.9, 1.08, 1).translate(0, 5.26, 0.24), tube([[0, 5.7, -0.1], [0, 5.85, -0.5], [0, 5.5, -0.86]], [0.2, 0.18, 0.03], 7), turned([[0.92, 4.45], [0.66, 4.85], [0.5, 4.98]], 14).scale(1, 1, 0.85),
  );
}

export const buildStatues: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const shape = robedStatue();
  const statues = fixtures.map((fixture) => {
    const stone = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0xa3a7b8, emissive: GLOW, emissiveIntensity: 0, roughness: 0.85 }), { contrast: 0.7, grain: [1, 0.35, 1] }));
    const mesh = new Mesh(shape, stone);
    mesh.castShadow = mesh.receiveShadow = true;
    follow(mesh, fixture, 0);
    mesh.position.y += LEDGE;
    mesh.rotation.y = toHeading(fixture.facing.values[0] ?? 0);
    object.add(mesh);
    return { fixture, mesh, stone, bottom: mesh.position.y };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, mesh, stone, bottom } of statues) {
        const { name, since } = stateOf(fixture, time);
        const height = name === "destruction" ? 1 - ease(since / BREAK_SECONDS) : name === "rebuild" ? ease(since / RISE_SECONDS) : 1;
        mesh.visible = height > 0.02;
        mesh.scale.set(SCALE, SCALE * Math.max(0.02, height), SCALE);
        mesh.position.y = bottom + (height < 1 ? Math.sin(since * 60) * 0.03 : 0);
        stone.emissiveIntensity = name === "brightlight" ? Math.min(1, since) * (0.8 + Math.sin(since * 3) * 0.1) : 0;
      }
    },
  };
};
