/*
 * The Steam Prison of Ura: a crust that comes out of the ground around the place where it was put. It is a ring of long
 * mounds like those of hot springs, with water in them, and broken pieces between them.
 */
import { Group, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { spring } from "../../actors/bosses/ura.ts";
import { painted, rough } from "../../actors/creature.ts";
import { crag, join } from "../../figure/geometry.ts";
import { METERS, toScene } from "../../space.ts";
import { createRandom } from "../random.ts";
import { ease, instances, stateOf, type Parts } from "./parts.ts";

/** Of the middle of the wall, if the fixture does not say it, in inches */
const RADIUS = 450;
const MOUNDS = 12;
/** In meters: half of the width of a mound, how much longer than wide it is, and how high its water is */
const WIDTH = 0.95;
const LENGTH = 2.1;
const HEIGHT = 0.95;
const RISE_SECONDS = 0.35;
const SINK_SECONDS = 0.6;
/** In meters, how deep they start from */
const DEPTH = 2.2;
const UP = new Vector3(0, 1, 0);

/** The parts of the whole ring by their material. Its radius is in meters. */
function crust(radius: number): { water: BufferGeometry; rim: BufferGeometry; wall: BufferGeometry } {
  const random = createRandom(61);
  const [water, rim, wall]: BufferGeometry[][] = [[], [], []];
  for (let index = 0; index < MOUNDS; index++) {
    const angle = ((index + (random() - 0.5) * 0.16) / MOUNDS) * Math.PI * 2;
    const [width, height] = [WIDTH * (0.85 + random() * 0.3), HEIGHT * (0.8 + random() * 0.45)];
    const mound = spring(width, [0, height, 0], [0, 1, 0], 20 + index);
    /* long along the ring */
    const place = (geometry: BufferGeometry) => geometry.scale(LENGTH, 1, 1).rotateY((random() - 0.5) * 0.18).translate(0, 0, radius).rotateY(angle);
    water.push(place(mound.water));
    rim.push(place(mound.edge));
    wall.push(place(mound.wall));
    /* pieces of the crust that broke off, where two mounds meet */
    for (const side of [-0.6, 0.55]) {
      const size = 0.7 + random() * 0.8;
      wall.push(crag(size * 1.3, size * 1.4, size, 900 + index * 2 + (side > 0 ? 1 : 0), 8, 2)
        .rotateZ((random() - 0.5) * 0.7)
        .rotateY(random() * 6)
        .translate(0, size * 0.2, radius + side * random())
        .rotateY(angle + Math.PI / MOUNDS));
    }
  }
  return { water: join(...water), rim: join(...rim), wall: join(...wall) };
}

export function buildStoneRings(fixtures: Fixture[]): Parts {
  /* they all have the same size at Ura */
  const parts = crust((fixtures[0].radius ?? RADIUS) * METERS);
  const surfaces: [BufferGeometry, MeshStandardMaterial][] = [
    [parts.water, painted({ roughness: 0.25 }, { depth: 1.6 })],
    [parts.rim, rough(0xc8a272, { roughness: 0.75 }, { isBody: false })],
    [parts.wall, rough(0x8c5c36, {}, { contrast: 0.9, isBody: false })],
  ];
  const meshes: InstancedMesh[] = surfaces.map(([geometry, material]) => instances(geometry, material, fixtures.map(() => new Matrix4())));
  const object = new Group().add(...meshes);
  const [matrix, place, turn, size] = [new Matrix4(), new Vector3(), new Quaternion(), new Vector3(1, 1, 1)];
  return {
    object,
    update: (time) => {
      let count = 0;
      fixtures.forEach((fixture, index) => {
        const { name, since } = stateOf(fixture, time);
        const height = name === "on" ? ease(since / RISE_SECONDS) : name === "off" ? 1 - ease(since / SINK_SECONDS) : 0;
        if (height <= 0) return;
        const [x, y, z] = fixture.path.points;
        toScene([x, y, z], place).y -= (1 - height) * DEPTH;
        matrix.compose(place, turn.setFromAxisAngle(UP, index * 2.3), size);
        for (const mesh of meshes) mesh.setMatrixAt(count, matrix);
        count++;
      });
      for (const mesh of meshes) {
        mesh.count = count;
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
