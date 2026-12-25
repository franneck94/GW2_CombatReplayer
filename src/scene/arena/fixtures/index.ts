/* The models of the parts of an arena that change in the fight. The floors of some bosses are built by their plan instead. */
import type { Fixture, FixtureKind } from "../../../replay/model.ts";
import { buildBarriers } from "./barriers.ts";
import { buildBeacons } from "./beacons.ts";
import { buildCage, buildChains } from "./cage.ts";
import { buildFences } from "./fences.ts";
import { buildFountains } from "./fountains.ts";
import { buildMushrooms, buildShrooms } from "./mushrooms.ts";
import type { FixtureBuilder, FixtureStyle, Parts } from "./parts.ts";
import { buildStatues } from "./statues.ts";
import { buildTiles } from "./tiles.ts";
import { buildTriangles } from "./triangles.ts";

const BUILDERS: Partial<Record<FixtureKind, FixtureBuilder>> = {
  triangle: buildTriangles,
  tile: buildTiles,
  barrier: buildBarriers,
  beacon: buildBeacons,
  cage: buildCage,
  chain: buildChains,
  fence: buildFences,
  fountain: buildFountains,
  mushroom: buildMushrooms,
  shroom: buildShrooms,
  statue: buildStatues,
};

export function buildFixtures(fixtures: Fixture[], style: FixtureStyle): Parts[] {
  const kinds = Object.entries(BUILDERS) as [FixtureKind, FixtureBuilder][];
  return kinds.flatMap(([kind, build]) => {
    const own = fixtures.filter((fixture) => fixture.kind === kind);
    return own.length > 0 ? [build(own, style)] : [];
  });
}
