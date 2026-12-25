/* The floor of Soulless Horror: rings around a disc. The outer ones fall into the abyss one after another. */
import { Group, Mesh, MeshStandardMaterial, RingGeometry } from "three";
import type { Fixture } from "../../../replay/model.ts";
import { METERS } from "../../space.ts";
import { roundBlueprint, type Blueprint, type Rect } from "../blueprint.ts";
import { Floor } from "../heights.ts";
import { addDetail, createFloorMaterial, sweep } from "../platform.ts";
import { ease, stateOf, type FixtureStyle, type Parts } from "./parts.ts";

const SHAKE_SECONDS = 1.2;
const FALL_SECONDS = 3.5;
const RISE_SECONDS = 3;
const FALL = 60;

/** How far it is below the others, in meters. Undefined if it is gone */
function depthOf(fixture: Fixture, time: number): number | undefined {
  const { name, since } = stateOf(fixture, time);
  if (name === "off") {
    const falls = (since - SHAKE_SECONDS) / FALL_SECONDS;
    return falls > 1 ? undefined : falls > 0 ? falls ** 2 * FALL : Math.sin(since * 50) * 0.03;
  }
  return name === "rebuild" ? (1 - ease(since / RISE_SECONDS)) * FALL * 0.4 : 0;
}

/** The part of a round floor between two distances from its middle, with the texture of the whole floor */
function ringTop(inner: number, outer: number, [minX, minY, maxX, maxY]: Rect): RingGeometry {
  const geometry = new RingGeometry(inner, outer, 96, 1);
  const { position, uv } = geometry.attributes;
  const [width, height] = [maxX - minX, maxY - minY];
  for (let index = 0; index < position.count; index++) uv.setXY(index, 0.5 + position.getX(index) / width, 0.5 + position.getY(index) / height);
  geometry.rotateX(-Math.PI / 2).scale(METERS, 1, METERS);
  return geometry;
}

/** The blueprint is that of the whole floor, at its level in the game. */
export function buildRings(fixtures: Fixture[], blueprint: Blueprint, level: number, { theme, detail }: FixtureStyle): Parts {
  const { x, y, radius } = blueprint.circle!;
  const look = theme.platform;
  const object = new Group();
  const top = createFloorMaterial(blueprint, look.floor, detail);
  const wall = addDetail(new MeshStandardMaterial({ color: look.wall, roughness: 0.95 }), detail, 0.8);
  const rings = fixtures.toSorted((a, b) => b.radius! - a.radius!);
  const parts = rings.map((fixture, index) => {
    /* the first one reaches to the edge, and the last one is the disc in the middle */
    const outer = roundBlueprint(0, 0, index === 0 ? radius : fixture.radius!);
    const inner = roundBlueprint(0, 0, rings[index + 1]?.radius ?? 0);
    const depth = inner.circle!.radius > 0 ? look.depth * 0.45 : look.depth;
    const flat = new Floor([[0, 0, 0]], outer, true);
    const group = new Group();
    const mesh = new Mesh(ringTop(inner.circle!.radius, outer.circle!.radius, blueprint.rect), top);
    mesh.receiveShadow = true;
    group.add(mesh, new Mesh(sweep(outer.outlines[0], flat, [[0, 0], [4, -depth * 0.12], [-4, -depth * 0.14], [-depth * 0.12, -depth]]), wall));
    if (inner.circle!.radius > 0) group.add(new Mesh(sweep(inner.outlines[0].toReversed(), flat, [[0, 0], [-6, -depth]]), wall));
    group.position.set(x * METERS, -level * METERS, -y * METERS);
    object.add(group);
    return { fixture, group };
  });
  return {
    object,
    update: (time) => {
      for (const { fixture, group } of parts) {
        const depth = depthOf(fixture, time);
        group.visible = depth !== undefined;
        group.position.y = -level * METERS - (depth ?? 0);
      }
    },
  };
}
