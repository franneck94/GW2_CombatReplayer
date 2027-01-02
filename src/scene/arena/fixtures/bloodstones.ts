/* Red crystals of bloodstone that rise around somebody, as around the sacrifice of Matthias */
import { Group, Mesh, MeshStandardMaterial } from "three";
import { join, shard } from "../../figure/geometry.ts";
import { METERS } from "../../space.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

const SECONDS = 0.4;

export const buildBloodstones: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const red = new MeshStandardMaterial({ color: 0xa00e24, emissive: 0x700018, emissiveIntensity: 0.8, roughness: 0.25, metalness: 0.2, flatShading: true });
  const crystals = fixtures.map((fixture) => {
    const radius = (fixture.radius ?? 0) * METERS;
    /* they lean away from whoever is in their middle */
    const mesh = new Mesh(join(...Array.from({ length: 7 }, (_, index) => {
      const height = 1 + ((index * 3) % 7) * 0.2;
      return shard(0.5, height, 0.36, 5).translate(0, height * 0.38, 0).rotateX(0.4).translate(0, 0, radius).rotateY((index * Math.PI * 2) / 7);
    })), red);
    mesh.castShadow = true;
    follow(mesh, fixture, 0);
    object.add(mesh);
    return { fixture, mesh };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, mesh } of crystals) {
        const { name, since } = stateOf(fixture, time);
        const share = name === "up" ? ease(since / SECONDS) : 0;
        mesh.visible = share > 0.01;
        mesh.scale.y = share;
      }
    },
  };
};
