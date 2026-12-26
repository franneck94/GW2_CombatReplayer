/*
 * What Ankka calls out of the ground: ghostly hands that grab, one of them huge where an area is large enough,
 * and a column of green light where she goes next.
 */
import { AdditiveBlending, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, type BufferGeometry } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { ball, join, tube } from "../../figure/geometry.ts";
import { METERS } from "../../space.ts";
import { createRandom } from "../random.ts";
import { clearNearby } from "../scenery/tools.ts";
import { ease, follow, stateOf, type FixtureBuilder, type Parts } from "./parts.ts";

/** An area with less, in inches, only has small hands. */
const LARGE = 250;
/** In seconds */
const RISE = 0.45;

/** An arm that ends in a hand with five bent fingers, 1 high. Its palm is turned to +z. */
function handShape(): BufferGeometry {
  const arm = tube([[0, -0.15, 0], [0.03, 0.22, -0.04], [-0.02, 0.45, -0.02], [0, 0.58, 0]], [0.1, 0.075, 0.05, 0.06], 7);
  const palm = ball(0.1, 1).scale(1.25, 1.1, 0.55).translate(0, 0.65, 0.01);
  const fingers = [-2, -1, 0, 1].map((finger) => {
    const [side, long] = [finger + 0.5, 1 - Math.abs(finger + 0.3) * 0.12];
    return tube([[side * 0.055, 0.7, 0], [side * 0.09, 0.7 + 0.15 * long, -0.01], [side * 0.11, 0.7 + 0.27 * long, 0.04], [side * 0.11, 0.7 + 0.3 * long, 0.14]], [0.034, 0.027, 0.018, 0.003], 5);
  });
  const thumb = tube([[0.09, 0.62, 0.02], [0.2, 0.7, 0.05], [0.23, 0.79, 0.12], [0.2, 0.85, 0.18]], [0.042, 0.03, 0.018, 0.003], 5);
  return join(arm, palm, ...fingers, thumb);
}

interface Hand {
  group: Group;
  mesh: Mesh;
  size: number;
  /** Later than the others, in seconds */
  delay: number;
}

export const buildHands: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const shape = handShape();
  const all = fixtures.map((fixture, index) => {
    const random = createRandom(index * 31 + 7);
    const radius = (fixture.radius ?? 200) * METERS;
    /* close to the camera they would cover everything */
    const material = clearNearby(new MeshStandardMaterial({ color: 0x1d3a2e, emissive: fixture.color ?? "#62ffb0", emissiveIntensity: 0.55, roughness: 0.6, transparent: true, opacity: 0.82 }), [3, 9]);
    const isLarge = (fixture.radius ?? 200) >= LARGE;
    const group = new Group();
    const hands = Array.from({ length: isLarge ? 6 : 5 }, (_, place): Hand => {
      /* the first one of a large area stands in the middle */
      const isGiant = isLarge && place === 0;
      const angle = (place / 5) * Math.PI * 2 + random() * 0.7;
      const away = isGiant ? 0 : radius * (0.45 + random() * 0.4);
      const size = isGiant ? radius * 0.75 : (isLarge ? 1.7 : 1.2) * (0.75 + random() * 0.5);
      const mesh = new Mesh(shape, material);
      const turned = new Group().add(mesh);
      turned.position.set(Math.cos(angle) * away, 0, -Math.sin(angle) * away);
      turned.rotation.y = random() * Math.PI * 2;
      turned.scale.setScalar(size);
      group.add(turned);
      return { group: turned, mesh, size, delay: isGiant ? 0 : random() * 0.35 };
    });
    follow(group, fixture, 0);
    group.rotation.y = 0;
    object.add(group);
    return { fixture, group, hands };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, group, hands } of all) {
        const { name, since } = stateOf(fixture, time);
        const [start, end = Infinity] = fixture.states.times;
        const left = (end - time) / 1000;
        group.visible = name === "on" && time >= start;
        if (!group.visible) continue;
        for (const [index, hand] of hands.entries()) {
          const up = Math.min(ease((since - hand.delay) / RISE), ease(left / RISE));
          hand.mesh.position.y = up - 1.02;
          hand.mesh.visible = up > 0.02;
          /* they grasp for who is near */
          hand.mesh.rotation.x = Math.sin(time / 260 + index * 2.1) * 0.16;
          hand.mesh.rotation.z = Math.sin(time / 410 + index * 1.3) * 0.12;
        }
      }
    },
  };
};

export const buildLightColumns: FixtureBuilder = (fixtures: Fixture[]): Parts => {
  const object = new Group();
  const [inner, outer] = [new CylinderGeometry(0.55, 0.75, 16, 16, 1, true).translate(0, 8, 0), new CylinderGeometry(1.6, 1.9, 13, 20, 1, true).translate(0, 6.5, 0)];
  const columns = fixtures.map((fixture) => {
    const light = (opacity: number) => new MeshBasicMaterial({ color: fixture.color ?? "#8cffc0", transparent: true, opacity, side: DoubleSide, depthWrite: false, blending: AdditiveBlending });
    const [core, glow] = [new Mesh(inner, light(0.4)), new Mesh(outer, light(0.14))];
    const group = new Group().add(core, glow);
    follow(group, fixture, 0);
    object.add(group);
    return { fixture, group, core, glow };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, group, core, glow } of columns) {
        group.visible = stateOf(fixture, time).name === "on" && time >= fixture.states.times[0];
        const pulse = 1 + Math.sin(time / 180) * 0.08;
        core.scale.set(pulse, 1, pulse);
        glow.scale.set(2 - pulse, 1, 2 - pulse);
      }
    },
  };
};
