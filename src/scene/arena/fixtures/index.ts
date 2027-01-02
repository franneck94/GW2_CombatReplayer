/* The models of the parts of an arena that change in the fight. The floors of some bosses are built by their plan instead. */
import type { Fixture, FixtureKind } from "../../../replay/model.ts";
import { buildBarriers } from "./barriers.ts";
import { buildBeacons } from "./beacons.ts";
import { buildBloodstones } from "./bloodstones.ts";
import { buildButtons } from "./buttons.ts";
import { buildCage, buildChains } from "./cage.ts";
import { buildChunks } from "./chunks.ts";
import { buildDiscs } from "./discs.ts";
import { buildFences } from "./fences.ts";
import { buildFireWalls } from "./fire-walls.ts";
import { buildFlames } from "./flames.ts";
import { buildFountains } from "./fountains.ts";
import { buildGales } from "./gales.ts";
import { buildGrates, buildSpikes } from "./grates.ts";
import { buildHands, buildLightColumns } from "./hands.ts";
import { buildInflows } from "./inflows.ts";
import { buildLeyLines } from "./leylines.ts";
import { buildMazes } from "./maze.ts";
import { buildMushrooms, buildShrooms } from "./mushrooms.ts";
import { buildOrbs } from "./orbs.ts";
import { buildPalisades } from "./palisade.ts";
import { buildPassages } from "./passages.ts";
import { buildPillars } from "./pillar.ts";
import type { FixtureBuilder, FixtureStyle, Parts } from "./parts.ts";
import { buildRibbons } from "./ribbons.ts";
import { buildRingWalls } from "./ring-walls.ts";
import { buildSandWalls } from "./sand-walls.ts";
import { buildSplashes } from "./splashes.ts";
import { buildStatues } from "./statues.ts";
import { buildStoneBursts } from "./stone-bursts.ts";
import { buildStoneRings } from "./stone-rings.ts";
import { buildThorns } from "./thorns.ts";
import { buildTiles } from "./tiles.ts";
import { buildTriangles } from "./triangles.ts";
import { buildUpdrafts } from "./updrafts.ts";
import { buildWaterspouts } from "./waterspouts.ts";
import { buildWaves } from "./waves.ts";

const BUILDERS: Partial<Record<FixtureKind, FixtureBuilder>> = {
  triangle: buildTriangles,
  tile: buildTiles,
  barrier: buildBarriers,
  beacon: buildBeacons,
  bloodstone: buildBloodstones,
  button: buildButtons,
  cage: buildCage,
  chain: buildChains,
  chunks: buildChunks,
  disc: buildDiscs,
  fence: buildFences,
  "fire-wall": buildFireWalls,
  flames: buildFlames,
  fountain: buildFountains,
  gale: buildGales,
  grate: buildGrates,
  hands: buildHands,
  inflow: buildInflows,
  outflow: buildInflows,
  "light-column": buildLightColumns,
  leyline: buildLeyLines,
  maze: buildMazes,
  mushroom: buildMushrooms,
  orb: buildOrbs,
  palisade: buildPalisades,
  passage: buildPassages,
  pillar: buildPillars,
  ribbons: buildRibbons,
  "ring-wall": buildRingWalls,
  "sand-wall": buildSandWalls,
  shroom: buildShrooms,
  spikes: buildSpikes,
  splash: buildSplashes,
  statue: buildStatues,
  "stone-burst": buildStoneBursts,
  "stone-ring": buildStoneRings,
  thorns: buildThorns,
  updraft: buildUpdrafts,
  waterspout: buildWaterspouts,
  wave: buildWaves,
};

export function buildFixtures(fixtures: Fixture[], style: FixtureStyle): Parts[] {
  const kinds = Object.entries(BUILDERS) as [FixtureKind, FixtureBuilder][];
  return kinds.flatMap(([kind, build]) => {
    const own = fixtures.filter((fixture) => fixture.kind === kind);
    return own.length > 0 ? [build(own, style)] : [];
  });
}
