/* Floating discs of jade that carry players through the air, as between the roofs of Kaineng Overlook */
import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, TorusGeometry } from "three";
import { METERS } from "../../space.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

const APPEAR_SECONDS = 0.25;
/** In radians in a second, and how far it moves up and down in meters */
const [TURN, HOVER] = [0.7, 0.06];

export const buildDiscs: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const stone = new MeshStandardMaterial({ color: 0x24565c, roughness: 0.6, metalness: 0.2 });
  const jade = new MeshStandardMaterial({ color: 0x1c8f7a, emissive: 0x2fe0b0, emissiveIntensity: 0.75, roughness: 0.25, transparent: true, opacity: 0.85 });
  /* for a disc with the radius 1, its top at the origin */
  const plate = new CylinderGeometry(0.9, 0.9, 0.07, 40).translate(0, -0.04, 0);
  const rim = new TorusGeometry(0.93, 0.075, 8, 40).rotateX(Math.PI / 2).translate(0, -0.04, 0);
  const keel = new CylinderGeometry(0.62, 0.2, 0.2, 8).translate(0, -0.17, 0);
  const inlay = new TorusGeometry(0.5, 0.035, 4, 4).rotateX(Math.PI / 2);
  const discs = fixtures.map((fixture, index) => {
    const disc = new Group().add(new Mesh(plate, jade), new Mesh(rim, stone), new Mesh(keel, stone), new Mesh(inlay, stone));
    for (const part of disc.children) part.castShadow = part.receiveShadow = true;
    const place = new Group().add(disc);
    object.add(place);
    return { fixture, disc, place, index };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, disc, place, index } of discs) {
        const { name, since } = stateOf(fixture, time);
        const size = name === "on" ? ease(since / APPEAR_SECONDS) : name === "off" ? 1 - ease(since / APPEAR_SECONDS) : 0;
        place.visible = size > 0;
        if (!place.visible) continue;
        follow(place, fixture, time);
        disc.scale.setScalar(size * (fixture.radius ?? 40) * METERS);
        disc.rotation.y = (time / 1000) * TURN;
        disc.position.y = Math.sin(time / 700 + index) * HOVER;
      }
    },
  };
};
