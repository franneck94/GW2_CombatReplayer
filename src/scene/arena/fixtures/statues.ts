/* The statues around Keep Construct: robed figures of blue stone that light up, break, and come back */
import { Group, Mesh, MeshStandardMaterial } from "three";
import { boulder, box, cone, join, rod, turned } from "../../figure/geometry.ts";
import { addDetail } from "../platform.ts";
import { toHeading } from "../../space.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

const BREAK_SECONDS = 1.6;
const RISE_SECONDS = 2;
const GLOW = 0xff4fa0;

/** Somebody in a robe with a hood and a staff, looking along +z, about 6 meters high */
function statue() {
  const folds = Array.from({ length: 9 }, (_, index) => rod(0.13, 0.07, 3, 5).rotateX(0.12).translate(0, 2.3, 0.86).rotateY((index / 9) * Math.PI * 2));
  return join(
    box(2.6, 0.5, 2.6).translate(0, 0.25, 0), box(2.1, 0.45, 2.1).translate(0, 0.72, 0),
    turned([[1.05, 0.9], [0.85, 2], [0.62, 3.2], [0.86, 4.2], [0.72, 4.55], [0.3, 4.75]], 12), ...folds,
    boulder(0.72, 0.85, 0.75, 4, 0.06).translate(0, 5.1, 0.04), cone(0.52, 1.1, 8).translate(0, 5.5, -0.12),
    ...[-1, 1].map((side) => join(boulder(0.7, 0.62, 0.7, 6 + side, 0.08).translate(side * 0.86, 4.25, 0), rod(0.3, 0.2, 1.7, 7).rotateX(-0.75).translate(side * 0.86, 3.5, 0.5))),
    rod(0.09, 0.09, 5.4, 6).translate(0, 3.4, 1.15), cone(0.26, 0.8, 4).translate(0, 6.4, 1.15),
  );
}

export const buildStatues: FixtureBuilder = (fixtures, { detail }) => {
  const object = new Group();
  const shape = statue();
  const statues = fixtures.map((fixture) => {
    const stone = addDetail(new MeshStandardMaterial({ color: 0x5a6388, emissive: GLOW, emissiveIntensity: 0, roughness: 0.85, flatShading: true }), detail, 0.8);
    const mesh = new Mesh(shape, stone);
    mesh.castShadow = mesh.receiveShadow = true;
    follow(mesh, fixture, 0);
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
        mesh.scale.y = Math.max(0.02, height);
        mesh.position.y = bottom + (height < 1 ? Math.sin(since * 60) * 0.03 : 0);
        stone.emissiveIntensity = name === "brightlight" ? Math.min(1, since) * (0.55 + Math.sin(since * 4) * 0.2) : 0;
      }
    },
  };
};
