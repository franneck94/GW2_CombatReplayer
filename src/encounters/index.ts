import { adina } from "./adina.ts";
import { ankka } from "./ankka.ts";
import { cerus } from "./cerus.ts";
import { decima } from "./balrior.ts";
import { mursaatOverseer, samarog } from "./bastion.ts";
import { boneskinner, fraenirOfJormag, icebroodConstruct, superKodanBrothers } from "./bjora.ts";
import { aetherbladeHideout, harvestTemple, kainengOverlook } from "./cantha.ts";
import { cairn } from "./cairn.ts";
import { conjuredAmalgamate } from "./conjured-amalgamate.ts";
import { deimos } from "./deimos.ts";
import { oldLionsCourt } from "./end-of-dragons.ts";
import { greer } from "./greer.ts";
import { guardiansGlade } from "./guardians-glade.ts";
import { dhuum } from "./hall-of-chains.ts";
import { vloxx } from "./isles.ts";
import { twinLargos } from "./mythwright.ts";
import { mama } from "./nightmare.ts";
import { cosmicObservatory } from "./observatory.ts";
import { qadimThePeerless } from "./peerless.ts";
import { qadim } from "./qadim.ts";
import { brokenKingStatue, riverOfSouls } from "./river-of-souls.ts";
import { sabir } from "./sabir.ts";
import { matthias, slothasor } from "./salvation-pass.ts";
import { soullessHorror } from "./soulless-horror.ts";
import { gorseval, sabetha, valeGuardian } from "./spirit-vale.ts";
import { keepConstruct } from "./stronghold.ts";
import type { EncounterModule } from "./types.ts";
import { ura } from "./ura.ts";
import { xera } from "./xera.ts";

/** By the names in src/data/encounters.json */
export const encounterModules: Record<string, EncounterModule | undefined> = {
  ValeGuardian: valeGuardian,
  GuardiansGlade: guardiansGlade,
  Gorseval: gorseval,
  Boneskinner: boneskinner,
  SuperKodanBrothers: superKodanBrothers,
  IcebroodConstruct: icebroodConstruct,
  Sabetha: sabetha,
  Slothasor: slothasor,
  Matthias: matthias,
  KeepConstruct: keepConstruct,
  Xera: xera,
  Cairn: cairn,
  MursaatOverseer: mursaatOverseer,
  Samarog: samarog,
  Deimos: deimos,
  SoullessHorror: soullessHorror,
  River: riverOfSouls,
  StatueOfIce: brokenKingStatue,
  Dhuum: dhuum,
  ConjuredAmalgamate: conjuredAmalgamate,
  TwinLargos: twinLargos,
  Qadim: qadim,
  Adina: adina,
  Sabir: sabir,
  QadimThePeerless: qadimThePeerless,
  GreerTheBlightbringer: greer,
  DecimaTheStormsinger: decima,
  UraTheSteamshrieker: ura,
  FraenirOfJormag: fraenirOfJormag,
  AetherbladeHideout: aetherbladeHideout,
  XunlaiJadeJunkyard: ankka,
  KainengOverlook: kainengOverlook,
  HarvestTemple: harvestTemple,
  OldLionsCourt: oldLionsCourt,
  TempleOfFebe: cerus,
  CosmicObservatory: cosmicObservatory,
  NexusOfEternity: vloxx,
  MAMA: mama,
};
