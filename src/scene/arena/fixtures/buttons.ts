/* The buttons of Xera's towers: each sinks into its ring and lights up while somebody stands on it */
import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, TorusGeometry } from "three";
import { METERS } from "../../space.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

/** In meters */
const [HIGH, SUNK] = [0.34, 0.1];
const PRESS_SECONDS = 0.25;

export const buildButtons: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const stone = new MeshStandardMaterial({ color: 0x8f8a99, roughness: 0.85 });
  const buttons = fixtures.map((fixture) => {
    const radius = (fixture.radius ?? 0) * METERS;
    const group = new Group();
    const ring = new Mesh(new TorusGeometry(radius, 0.16, 8, 32).rotateX(Math.PI / 2), stone);
    const light = new MeshStandardMaterial({ color: 0x9a62c8, emissive: 0xa050ff, roughness: 0.5 });
    const cap = new Mesh(new CylinderGeometry(radius * 0.72, radius * 0.8, HIGH, 32).translate(0, -HIGH / 2, 0), light);
    ring.position.y = 0.08;
    ring.receiveShadow = cap.castShadow = true;
    group.add(ring, cap);
    follow(group, fixture, 0);
    object.add(group);
    return { fixture, group, cap, light };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, group, cap, light } of buttons) {
        const { name, since } = stateOf(fixture, time);
        group.visible = name === "on" || name === "off";
        const down = name === "on" ? ease(since / PRESS_SECONDS) : 1 - ease(since / PRESS_SECONDS);
        cap.position.y = HIGH + (SUNK - HIGH) * down;
        light.emissiveIntensity = 0.15 + down * 1.1;
      }
    },
  };
};
