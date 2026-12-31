/* Wind that turns around a place, as around the Icebrood Construct while its ice circles it */
import { AdditiveBlending, BufferAttribute, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry } from "three";
import { METERS } from "../../space.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

/** Streaks of wind: how far out and how wide in inches, how high in meters, and how many turns in a second */
const STREAKS = Array.from({ length: 18 }, (_, index) => ({
  radius: 220 + ((index * 7) % 18) * 24,
  width: 8 + (index % 3) * 5,
  height: 0.3 + ((index * 5) % 18) * 0.2,
  turns: 0.45 + ((index * 11) % 18) * 0.025,
}));
const ARC = Math.PI * 0.55;
const FADE_SECONDS = 0.6;

/** A part of a ring that fades out towards its tail */
function streak(radius: number, width: number): RingGeometry {
  const ring = new RingGeometry((radius - width / 2) * METERS, (radius + width / 2) * METERS, 24, 1, 0, ARC);
  const places = ring.getAttribute("position");
  const colors = Float32Array.from({ length: places.count * 4 }, (_, index) => {
    if (index % 4 !== 3) return 1;
    const corner = Math.floor(index / 4);
    const along = Math.atan2(places.getY(corner), places.getX(corner)) / ARC;
    return Math.max(0, Math.sin(Math.min(1, along) * Math.PI)) * along;
  });
  ring.setAttribute("color", new BufferAttribute(colors, 4));
  return ring.rotateX(-Math.PI / 2);
}

export const buildGales: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const material = new MeshBasicMaterial({ color: 0xcfeaff, vertexColors: true, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  const geometries = STREAKS.map(({ radius, width }) => streak(radius, width));
  const gales = fixtures.map((fixture) => {
    const meshes = STREAKS.map(({ height }, index) => {
      const mesh = new Mesh(geometries[index], material);
      mesh.position.y = height;
      return mesh;
    });
    const group = new Group().add(...meshes);
    follow(group, fixture, 0);
    object.add(group);
    return { fixture, group, meshes };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, group, meshes } of gales) {
        const { name, since } = stateOf(fixture, time);
        group.visible = name === "on";
        if (!group.visible) continue;
        group.scale.setScalar(0.5 + 0.5 * ease(since / FADE_SECONDS));
        meshes.forEach((mesh, index) => (mesh.rotation.y = (time / 1000) * STREAKS[index].turns * Math.PI * 2 + index * 2.4));
      }
    },
  };
};
