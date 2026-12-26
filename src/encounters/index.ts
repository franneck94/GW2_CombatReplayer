import { adina } from "./adina.ts";
import { decima } from "./balrior.ts";
import { mursaatOverseer, samarog } from "./bastion.ts";
import { fraenirOfJormag } from "./bjora.ts";
import { aetherbladeHideout, harvestTemple, kainengOverlook, xunlaiJadeJunkyard } from "./cantha.ts";
import { deimos } from "./deimos.ts";
import { greer } from "./greer.ts";
import { dhuum, soullessHorror } from "./hall-of-chains.ts";
import { vloxx } from "./isles.ts";
import { conjuredAmalgamate, qadim, twinLargos } from "./mythwright.ts";
import { qadimThePeerless } from "./peerless.ts";
import { sabir } from "./sabir.ts";
import { matthias, slothasor } from "./salvation-pass.ts";
import { gorseval, sabetha, valeGuardian } from "./spirit-vale.ts";
import { keepConstruct, xera } from "./stronghold.ts";
import type { EncounterModule } from "./types.ts";
import { ura } from "./ura.ts";

/** By the names in src/data/encounters.json */
export const encounterModules: Record<string, EncounterModule | undefined> = {
  ValeGuardian: valeGuardian,
  Gorseval: gorseval,
  Sabetha: sabetha,
  Slothasor: slothasor,
  Matthias: matthias,
  KeepConstruct: keepConstruct,
  Xera: xera,
  MursaatOverseer: mursaatOverseer,
  Samarog: samarog,
  Deimos: deimos,
  SoullessHorror: soullessHorror,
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
  XunlaiJadeJunkyard: xunlaiJadeJunkyard,
  KainengOverlook: kainengOverlook,
  HarvestTemple: harvestTemple,
  NexusOfEternity: vloxx,
};
