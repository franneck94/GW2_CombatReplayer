/* The three pylons around Vale Guardian: pale obelisks of stone that shine from below in the color of their guardian */
import { Color, CylinderGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, PointLight, Quaternion, Vector3, type BufferGeometry } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { boulder, box, join } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { buildStream } from "../streams.ts";
import { follow, stateOf, type FixtureStyle, type Parts } from "./parts.ts";

/** In meters */
const HEIGHT = 9.6;
const TIP = 1.5;
const [FOOT_WIDTH, TOP_WIDTH] = [2.1, 1.35];
const SINK = 12;
const SINK_SECONDS = 4;
const UP = new Vector3(0, 1, 0);

/** A square block that gets narrower to its top */
function block(bottom: number, top: number, height: number, start: number): BufferGeometry {
  return new CylinderGeometry(top * Math.SQRT1_2, bottom * Math.SQRT1_2, height, 4, 4).rotateY(Math.PI / 4).translate(0, start + height / 2, 0);
}

function obelisk(): BufferGeometry {
  const shaft = HEIGHT - TIP;
  const widthAt = (height: number) => FOOT_WIDTH + (TOP_WIDTH - FOOT_WIDTH) * (height / shaft);
  /* narrow frames and signs that stand out a bit on all four sides */
  const signs = [0, 1, 2, 3].flatMap((side) =>
    [0, 1, 2, 3, 4, 5].flatMap((row) => {
      const height = 1.6 + row * 1.05;
      const [out, width] = [widthAt(height) / 2, widthAt(height)];
      const turn = (part: BufferGeometry) => part.rotateX(-0.045).translate(0, height, out - 0.01).rotateY((side * Math.PI) / 2);
      const sign = row % 3 === 0 ? [box(width * 0.5, 0.09, 0.06), box(0.09, 0.5, 0.06)] : row % 3 === 1 ? [box(width * 0.34, 0.34, 0.06), box(width * 0.62, 0.07, 0.06).translate(0, 0.3, 0)] : [box(0.1, 0.6, 0.06).translate(-width * 0.2, 0, 0), box(0.1, 0.6, 0.06).translate(width * 0.2, 0, 0)];
      return sign.map(turn);
    }));
  return join(block(3.1, 2.9, 0.55, -0.1), block(2.6, 2.45, 0.4, 0.45), block(FOOT_WIDTH, TOP_WIDTH, shaft, 0), block(TOP_WIDTH, 0.03, TIP, shaft), ...signs);
}

const rubble = () => join(boulder(1.3, 0.7, 1, 4).translate(1.9, 0, 0.9), boulder(0.8, 0.5, 0.9, 6).translate(-1.7, 0, 1.3), boulder(1, 0.6, 0.8, 9).translate(-1.2, 0, -1.8));

export function buildBeacons(fixtures: Fixture[], { detail }: FixtureStyle): Parts {
  const object = new Group();
  const stone = addRelief(new MeshStandardMaterial({ color: 0xc4a794, roughness: 0.92 }), { contrast: 0.85, cover: { color: 0x5b6a2c, amount: 0.35 } });
  const rock = addRelief(new MeshStandardMaterial({ color: 0x74706a, roughness: 0.95 }), { contrast: 0.9, cover: { color: 0x5b6a2c, amount: 0.6 } });
  const [body, stones] = [obelisk(), rubble()];
  const beacons = fixtures.map((fixture) => {
    const color = new Color(fixture.color);
    /* the light rises around the stone and gets weaker to the top */
    const sheets = [0, 1, 2, 3].map((side) => {
      const turn = new Quaternion().setFromAxisAngle(UP, (side * Math.PI) / 2);
      return new Matrix4().compose(new Vector3(0, 0, 1.25).applyQuaternion(turn), turn, new Vector3(5.2, 7.5, 1));
    });
    const glow = buildStream("fire", color.getHex(), sheets, detail);
    glow.color.multiplyScalar(0.4);
    /* on the side of the arena */
    const light = new PointLight(color, 120, 24, 1.7);
    light.position.set(2.7, 1.5, 0);
    const stand = new Mesh(body, stone);
    stand.castShadow = stand.receiveShadow = true;
    const group = new Group();
    group.add(stand, new Mesh(stones, rock), glow.mesh, light);
    follow(group, fixture, 0);
    object.add(group);
    return { fixture, group, glow, bottom: group.position.y };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, group, glow, bottom } of beacons) {
        const { name, since } = stateOf(fixture, time);
        /* they fall together with the boss */
        const sunk = name.startsWith("demo") ? Math.min(1, since / SINK_SECONDS) ** 2 : 0;
        group.position.y = bottom - sunk * SINK;
        group.visible = sunk < 1;
        glow.update(time / 1000);
      }
    },
  };
}
