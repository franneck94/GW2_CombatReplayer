/* The tops of the towers around Xera: while the storm blows they break into pieces, and some of them rise */
import { ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, type BufferGeometry } from "three";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import { join } from "../../figure/geometry.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

const [STORM, CALM] = ["windstorm", "zeropose"];
const SECONDS = 2.2;
/** Of a round tower top: its middle, and two rings of eight pieces */
const RINGS = [0, 0.33, 0.64, 0.985];
const PIECE = Math.PI / 4;
/** Between two of them */
const GAP = 0.012;

/** A part of a ring, from its first angle on, with its top at the height 0. All angles are like in the game. */
function slab(inner: number, outer: number, from: number, to: number, bottom: number, top: number): BufferGeometry {
  const shape = new Shape();
  shape.absarc(0, 0, outer, from, to, false);
  if (inner > 0) shape.absarc(0, 0, inner, to, from, true);
  return new ExtrudeGeometry(shape, { depth: top - bottom, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, bottom).rotateX(-Math.PI / 2);
}

export const buildChunks: FixtureBuilder = (fixtures) => {
  const object = new Group();
  const stone = addRelief(new MeshStandardMaterial({ color: 0x6d7a80, roughness: 0.9 }), { contrast: 0.9 });
  const rim = addRelief(new MeshStandardMaterial({ color: 0x49506a, roughness: 0.85 }), { contrast: 0.7 });
  const towers = fixtures.map((fixture) => {
    const group = new Group();
    follow(group, fixture, 0);
    group.rotation.y = 0;
    const radius = (fixture.radius ?? 0) * METERS;
    const pieces = (fixture.heights ?? []).flatMap((height, index) => {
      if (height <= 0) return [];
      const ring = index === 0 ? 0 : 1 + Math.floor((index - 1) / 8);
      const [inner, outer] = [RINGS[ring] * radius, RINGS[ring + 1] * radius];
      const start = ring === 0 ? 0 : ((index - 1) % 8) * PIECE;
      const [from, to] = ring === 0 ? [0, Math.PI * 2] : [start + GAP, start + PIECE - GAP];
      const rise = height * METERS;
      const piece = new Group();
      piece.add(new Mesh(slab(inner, outer, from, to, -rise - 0.4, 0), stone), new Mesh(join(slab(outer - 0.35, outer + 0.04, from, to, -0.7, 0.05), slab(inner, inner + (ring === 0 ? 0.01 : 0.3), from, to, -0.7, 0.04)), rim));
      for (const mesh of piece.children) mesh.castShadow = mesh.receiveShadow = true;
      group.add(piece);
      return [{ piece, rise }];
    });
    object.add(group);
    return { fixture, group, pieces };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, group, pieces } of towers) {
        const { name, since } = stateOf(fixture, time);
        const share = name === STORM ? ease(since / SECONDS) : name === CALM ? 1 - ease(since / SECONDS) : 0;
        group.visible = share > 0.01;
        for (const { piece, rise } of pieces) piece.position.y = rise * share - (1 - share) * 0.1;
      }
    },
  };
};
