/* Golden spikes of stone that break out of an area at the moment of a hit, with lightning between them, as at Decima */
import { Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3, type BufferGeometry, type Material } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { rough } from "../../actors/creature.ts";
import { shard, tube } from "../../figure/geometry.ts";
import { METERS, toScene } from "../../space.ts";
import { createRandom } from "../random.ts";
import { ease, type FixtureBuilder } from "./parts.ts";

/** In seconds: when they are fully out, when they begin to sink, and when they and the lightning are gone */
const [OUT, SINKS, GONE, DARK] = [0.1, 0.65, 1.1, 0.5];
/** How many there can be at the same time, and how many square meters each of them has */
const [SPIKES, BOLTS, SPACE] = [900, 180, 4.5];
/** In one area */
const MOST = 260;
const UP = new Vector3(0, 1, 0);

interface Piece {
  place: Vector3;
  turn: Quaternion;
  size: Vector3;
}

/** They lean to the outside, and get larger there. */
function piecesOf({ path: { points: [x, y, z] }, facing, radius = 100, sector: { inner = 0, angle = 360, limit } = {}, heights: [rise = 1, wide = 1] = [] }: Fixture, seed: number): Piece[] {
  const random = createRandom(seed);
  const space = ((radius ** 2 - inner ** 2) * METERS ** 2 * Math.PI * angle) / 360;
  return Array.from({ length: Math.min(MOST, Math.ceil(space / SPACE)) }, () => {
    const turn = facing.values[0] + ((random() - 0.5) * angle * Math.PI) / 180;
    const away = Math.sqrt(inner ** 2 + random() * (radius ** 2 - inner ** 2));
    const [placeX, placeY] = [x + Math.cos(turn) * away, y + Math.sin(turn) * away];
    const height = (1.1 + random() * 2) * (0.7 + (away / radius) * 0.9) * rise;
    const lean = 0.25 + random() * 0.6;
    const piece = {
      place: toScene({ x: placeX, y: placeY, z }, new Vector3()),
      turn: new Quaternion().setFromUnitVectors(UP, new Vector3(Math.cos(turn) * Math.sin(lean), Math.cos(lean), -Math.sin(turn) * Math.sin(lean))),
      size: new Vector3((0.8 + random() * 0.7) * wide, height, (0.8 + random() * 0.7) * wide),
    };
    return limit && Math.hypot(placeX - limit[0], placeY - limit[1]) > limit[2] ? undefined : piece;
  }).filter((piece) => piece !== undefined);
}

function pool(geometry: BufferGeometry, material: Material, count: number): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  return mesh;
}

/** It breaks open with its first state. */
export const buildStoneBursts: FixtureBuilder = (fixtures) => {
  const spikes = pool(shard(0.3, 1.5, 0.24, 5).translate(0, 0.4, 0), rough(0xe0b860, { roughness: 0.55, emissive: 0x8a6420, emissiveIntensity: 0.45 }), SPIKES);
  const bolts = pool(tube([[0, 0, 0], [0.5, 0.5, 0.2], [0.1, 0.8, -0.2], [0.7, 1.4, 0.1], [0.3, 1.7, -0.1], [0.8, 2.3, 0]], [0.05, 0.07, 0.05, 0.06, 0.04, 0.01], 4), new MeshBasicMaterial({ toneMapped: false }), BOLTS);
  const colors = [0xfff2b0, 0xbfe6ff, 0xffffff].map((color) => new Color(color));
  for (let index = 0; index < BOLTS; index++) bolts.setColorAt(index, colors[index % colors.length]);
  const object = new Group();
  object.add(spikes, bolts);
  const bursts = fixtures.map((fixture, index) => ({ start: fixture.states.times[0], pieces: piecesOf(fixture, index + 1) }));
  const [matrix, size] = [new Matrix4(), new Vector3()];
  return {
    object,
    update: (time) => {
      let [spike, bolt] = [0, 0];
      for (const { start, pieces } of bursts) {
        const since = (time - start) / 1000;
        if (since < 0 || since >= GONE) continue;
        const height = Math.max(0.01, Math.min(1, since / OUT) * (1 - ease((since - SINKS) / (GONE - SINKS))));
        const flash = Math.floor(since * 18);
        pieces.forEach((piece, index) => {
          if (spike < SPIKES) spikes.setMatrixAt(spike++, matrix.compose(piece.place, piece.turn, size.copy(piece.size).setY(piece.size.y * height)));
          /* each one is only there for a moment */
          if (since < DARK && bolt < BOLTS && (index * 7 + flash * 5) % 9 === 0) bolts.setMatrixAt(bolt++, matrix.compose(piece.place, piece.turn, size.setScalar(piece.size.y * 0.9)));
        });
      }
      for (const [mesh, count] of [[spikes, spike], [bolts, bolt]] as const) {
        mesh.count = count;
        mesh.visible = count > 0;
        if (count > 0) mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
};
