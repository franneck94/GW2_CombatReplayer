/* The three pylons around Vale Guardian: dark pillars with a flame in the color of their guardian */
import { Color, Group, Matrix4, Mesh, MeshStandardMaterial, PointLight, Quaternion, Vector3 } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { boulder, box, cone, join, ring, rod } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { buildStream } from "../streams.ts";
import { follow, stateOf, type FixtureStyle, type Parts } from "./parts.ts";

/** In meters */
const HEIGHT = 8.4;
const SINK = 11;
const SINK_SECONDS = 4;
const UP = new Vector3(0, 1, 0);

function pillar() {
  const blades = [0, 1, 2, 3].map((side) => cone(0.24, 2.4, 4).rotateZ(-0.22).translate(0.72, HEIGHT - 0.4, 0).rotateY((side * Math.PI) / 2));
  const ribs = [0, 1, 2, 3].map((side) => box(0.24, HEIGHT - 1.2, 0.24).rotateZ(0.035).translate(0.68, HEIGHT / 2, 0).rotateY((side * Math.PI) / 2 + Math.PI / 4));
  return join(boulder(3, 1.1, 3, 5).translate(0, 0.25, 0), rod(0.95, 0.7, 1.1, 8).translate(0, 0.9, 0), rod(0.56, 0.42, HEIGHT - 1, 8).translate(0, HEIGHT / 2, 0), rod(0.5, 0.95, 0.9, 8).translate(0, HEIGHT - 0.6, 0), ...ribs, ...blades);
}

export function buildBeacons(fixtures: Fixture[], { detail }: FixtureStyle): Parts {
  const object = new Group();
  const stone = addRelief(new MeshStandardMaterial({ color: 0x35373c, roughness: 0.85, metalness: 0.15 }), { contrast: 0.9 });
  const [body, bands] = [pillar(), join(ring(0.62, 0.07).rotateX(Math.PI / 2).translate(0, 2.4, 0), ring(0.58, 0.07).rotateX(Math.PI / 2).translate(0, 4.6, 0), ring(0.92, 0.08).rotateX(Math.PI / 2).translate(0, HEIGHT - 0.25, 0))];
  const beacons = fixtures.map((fixture) => {
    const color = new Color(fixture.color);
    const glow = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2 });
    const flames = [0, 1, 2].map((turn) => new Matrix4().compose(new Vector3(0, HEIGHT - 0.3, 0), new Quaternion().setFromAxisAngle(UP, (turn * Math.PI) / 3), new Vector3(3.4, 7.5, 1)));
    const fire = buildStream("fire", color.getHex(), flames, detail);
    /* otherwise the light of several flames adds up to white */
    fire.color.multiplyScalar(0.6);
    const light = new PointLight(color, 90, 26, 1.8);
    light.position.y = HEIGHT + 1.2;
    const [stand, lines] = [new Mesh(body, stone), new Mesh(bands, glow)];
    stand.castShadow = true;
    const group = new Group();
    group.add(stand, lines, fire.mesh, light);
    follow(group, fixture, 0);
    object.add(group);
    return { fixture, group, fire, bottom: group.position.y };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, group, fire, bottom } of beacons) {
        const { name, since } = stateOf(fixture, time);
        /* they fall together with the boss */
        const sunk = name.startsWith("demo") ? Math.min(1, since / SINK_SECONDS) ** 2 : 0;
        group.position.y = bottom - sunk * SINK;
        group.visible = sunk < 1;
        fire.update(time / 1000);
      }
    },
  };
}
