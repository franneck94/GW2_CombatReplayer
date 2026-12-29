/* Large things around an arena, in the style of the places in the game */
import { Matrix4, Vector3, type Texture } from "three";
import type { Parts } from "./fixtures/parts.ts";
import { buildHall, circle, rectangle, type HallLook } from "./hall.ts";
import { createRandom } from "./random.ts";
import { buildBastion, type Bastion } from "./scenery/bastion.ts";
import { buildBeacons, type Beacons } from "./scenery/beacons.ts";
import { buildBraziers, type Braziers } from "./scenery/braziers.ts";
import { buildBriars, type Briars } from "./scenery/briars.ts";
import { buildBrickHall, type BrickHall } from "./scenery/brick-hall.ts";
import { buildChains, type Chains } from "./scenery/chains.ts";
import { buildCliffs, type Cliffs } from "./scenery/cliffs.ts";
import { buildColossi, type Colossi } from "./scenery/colossi.ts";
import { buildComets, type Comets } from "./scenery/comets.ts";
import { buildCrags, type Crags } from "./scenery/crags.ts";
import { buildCrypt, type Crypt } from "./scenery/crypt.ts";
import { buildEye, type Eye } from "./scenery/eye.ts";
import { buildForecourt, type Forecourt } from "./scenery/forecourt.ts";
import { buildGargoyles, type Gargoyles } from "./scenery/gargoyles.ts";
import { buildGrowth, type Growth } from "./scenery/growth.ts";
import { buildHideout, type Hideout } from "./scenery/hideout.ts";
import { buildHoard, type Hoard } from "./scenery/hoard.ts";
import { buildHollow, type Hollow } from "./scenery/hollow.ts";
import { buildIronCamp, type IronCamp } from "./scenery/iron-camp.ts";
import { buildIslets, type Islets } from "./scenery/islets.ts";
import { buildKoi, type Koi } from "./scenery/koi.ts";
import { buildMassif, type Massif } from "./scenery/massif.ts";
import { buildObservatory, type Observatory } from "./scenery/observatory.ts";
import { buildOldTrees, type OldTrees } from "./scenery/old-trees.ts";
import { buildOrrery, type Orrery } from "./scenery/orrery.ts";
import { buildPagodas, type Pagodas } from "./scenery/pagodas.ts";
import { buildPalace, type Palace } from "./scenery/palace.ts";
import { buildPalisade, type Palisade } from "./scenery/palisade.ts";
import { buildPlantings, type Plantings } from "./scenery/plantings.ts";
import { buildRoots, type Roots } from "./scenery/roots.ts";
import { buildRotunda, type Rotunda } from "./scenery/rotunda.ts";
import { buildRuinedGate, type RuinedGate } from "./scenery/ruined-gate.ts";
import { buildRuins, type Ruins } from "./scenery/ruins.ts";
import { buildSalon, type Salon } from "./scenery/salon.ts";
import { buildSanctum, type Sanctum } from "./scenery/sanctum.ts";
import { buildScaffolds, type Scaffolds } from "./scenery/scaffolds.ts";
import { buildShelves, type Shelves } from "./scenery/shelves.ts";
import { buildShrine, type Shrine } from "./scenery/shrine.ts";
import { buildSingularity, type Singularity } from "./scenery/singularity.ts";
import { buildSlabs, type Slabs } from "./scenery/slabs.ts";
import { buildSpears, type Spears } from "./scenery/spears.ts";
import { buildStormGorge, type StormGorge } from "./scenery/storm-gorge.ts";
import { buildSulfurField, type SulfurField } from "./scenery/sulfur-field.ts";
import { facingCenter, still } from "./scenery/tools.ts";
import { buildTemple, type Temple } from "./scenery/temple.ts";
import { buildThicket, type Thicket } from "./scenery/thicket.ts";
import { buildTitanGorge, type TitanGorge } from "./scenery/titan-gorge.ts";
import { buildToadstools, type Toadstools } from "./scenery/toadstools.ts";
import { buildTorrents, type Torrents } from "./scenery/torrents.ts";
import { buildTrunks, type Trunks } from "./scenery/trunks.ts";
import { buildVeil, type Veil } from "./scenery/veil.ts";
import { buildWisps, type Wisps } from "./scenery/wisps.ts";
import type { Site } from "./site.ts";
import { buildStream, type StreamKind } from "./streams.ts";

/** The walls of a building. The shape is that of the platform, if it is not always round. */
interface Hall {
  kind: "hall";
  look: HallLook;
  gap: number;
  isRound?: boolean;
}

/** Where they start is the height above the floor. */
interface Streams {
  kind: "streams";
  stream: StreamKind;
  color: number;
  count: number;
  gap: [from: number, to: number];
  width: number;
  height: number;
  start: number;
}

/** All lengths are in meters, and gaps are the distance from the edge of the platform. */
export type Scenery = Bastion | Beacons | Braziers | Briars | BrickHall | Chains | Cliffs | Colossi | Comets | Crags | Crypt | Eye | Forecourt | Gargoyles | Growth | Hall | Hideout | Hoard | Hollow | IronCamp | Islets | Koi | Massif | Observatory | OldTrees | Orrery | Pagodas | Palace | Palisade | Plantings | Roots | Rotunda | RuinedGate | Ruins | Salon | Sanctum | Scaffolds | Shelves | Shrine | Singularity | Slabs | Spears | StormGorge | Streams | SulfurField | Temple | Thicket | TitanGorge | Toadstools | Torrents | Trunks | Veil | Wisps;

function buildWalls({ look, gap, isRound }: Hall, site: Site): Parts {
  const { x, z } = site.center;
  const [width, depth] = [site.halfWidth + gap, site.halfDepth + gap];
  const walls = isRound || site.isRound ? circle(x, z, site.radius + gap, look.bay) : rectangle(x - width, z - depth, x + width, z + depth, look.bay);
  return still(buildHall(walls, Math.min(site.surface, site.floor) - 0.2, look));
}

function buildStreams({ stream: kind, color, count, gap, width, height, start }: Streams, site: Site, detail: Texture): Parts {
  const random = createRandom(count * 13 + Math.round(width));
  const places: Matrix4[] = [];
  for (let index = 0; index < count; index++) {
    const angle = ((index + random() * 0.7) / count) * Math.PI * 2;
    const place = site.at(angle, gap[0] + random() * (gap[1] - gap[0]), site.floor + start);
    if (site.isGround(place) && gap[0] >= 0) continue;
    const size = 0.7 + random() * 0.6;
    /* from all sides, except for water, which falls down a wall */
    for (const turn of kind === "water" ? [0] : [0, Math.PI / 2]) places.push(new Matrix4().compose(place, facingCenter(angle + turn), new Vector3(width * size, height * (0.8 + random() * 0.4), 1)));
  }
  const stream = buildStream(kind, color, places, detail);
  return { object: stream.mesh, update: (time) => stream.update(time / 1000) };
}

type Builder<Plan> = (plan: Plan, site: Site, detail: Texture) => Parts;

const BUILDERS: { [Kind in Scenery["kind"]]: Builder<Extract<Scenery, { kind: Kind }>> } = {
  bastion: buildBastion,
  beacons: buildBeacons,
  braziers: buildBraziers,
  briars: buildBriars,
  "brick-hall": buildBrickHall,
  chains: buildChains,
  cliffs: buildCliffs,
  colossi: buildColossi,
  comets: buildComets,
  crags: buildCrags,
  crypt: buildCrypt,
  eye: buildEye,
  forecourt: buildForecourt,
  gargoyles: buildGargoyles,
  growth: buildGrowth,
  hall: buildWalls,
  hideout: buildHideout,
  hoard: buildHoard,
  hollow: buildHollow,
  "iron-camp": buildIronCamp,
  islets: buildIslets,
  koi: buildKoi,
  massif: buildMassif,
  observatory: buildObservatory,
  "old-trees": buildOldTrees,
  orrery: buildOrrery,
  pagodas: buildPagodas,
  palace: buildPalace,
  palisade: buildPalisade,
  plantings: buildPlantings,
  roots: buildRoots,
  rotunda: buildRotunda,
  "ruined-gate": buildRuinedGate,
  ruins: buildRuins,
  salon: buildSalon,
  sanctum: buildSanctum,
  scaffolds: buildScaffolds,
  shelves: buildShelves,
  shrine: buildShrine,
  singularity: buildSingularity,
  slabs: buildSlabs,
  spears: buildSpears,
  "storm-gorge": buildStormGorge,
  streams: buildStreams,
  "sulfur-field": buildSulfurField,
  temple: buildTemple,
  thicket: buildThicket,
  "titan-gorge": buildTitanGorge,
  toadstools: buildToadstools,
  torrents: buildTorrents,
  trunks: buildTrunks,
  veil: buildVeil,
  wisps: buildWisps,
};

export function buildScenery(plans: Scenery[], site: Site, detail: Texture): Parts {
  const parts = plans.map((plan) => (BUILDERS[plan.kind] as Builder<Scenery>)(plan, site, detail));
  return { ...still(...parts.map(({ object }) => object)), update: (time) => parts.forEach((part) => part.update(time)) };
}
