/* The buttons of Xera's towers: round slabs of pale stone, each sinks into its ring and lights up while somebody stands on it */
import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, TorusGeometry } from "three";
import { METERS } from "../../space.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

/** In meters */
const [HIGH, SUNK] = [0.26, 0.08];
const PRESS_SECONDS = 0.25;

export const buildButtons: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const stone = new MeshStandardMaterial({ color: 0x8f8a99, roughness: 0.85 });
  const hole = new MeshStandardMaterial({ color: 0x4a4650, roughness: 1 });
  const buttons = fixtures.map((fixture) => {
    const radius = (fixture.radius ?? 0) * METERS;
    const group = new Group();
    const ring = new Mesh(new TorusGeometry(radius, 0.16, 8, 32).rotateX(Math.PI / 2), stone);
    const light = new MeshStandardMaterial({ color: 0xd6d2d8, emissive: 0xc8b4ff, roughness: 0.9 });
    const cap = new Mesh(new CylinderGeometry(radius * 0.9, radius * 0.95, HIGH, 32).translate(0, -HIGH / 2, 0), light);
    /* it goes down with the slab */
    const middle = new Mesh(new CylinderGeometry(radius * 0.14, radius * 0.14, 0.02, 20), hole);
    const groove = new Mesh(new TorusGeometry(radius * 0.62, 0.035, 6, 32).rotateX(Math.PI / 2), stone);
    cap.add(middle, groove);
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
        light.emissiveIntensity = 0.05 + down * 0.7;
      }
    },
  };
};
