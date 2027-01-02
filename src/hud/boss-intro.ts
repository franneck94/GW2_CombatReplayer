import { element, setStyle } from "./dom.ts";

/** All of it, in real milliseconds, and how much of that it takes to appear and to fade away */
const [SHOWN, APPEAR, FADE] = [2000, 250, 800];

/** The bosses with a picture in public/bosses, by the names in src/data/encounters.json */
const PICTURES = new Set([
  "Adina", "AetherbladeHideout", "AiKeeperOfThePeak", "Arkk", "Artsariiv", "Boneskinner", "Cairn", "ConjuredAmalgamate", "CosmicObservatory", "DecimaTheStormsinger", "Deimos", "Dhuum",
  "Ensolyss", "Eparch", "EternalTyrant", "FraenirOfJormag", "Gorseval", "GreerTheBlightbringer", "GuardiansGlade", "HarvestTemple", "IcebroodConstruct", "KainengOverlook",
  "Kanaxai", "KeepConstruct", "MAMA", "Matthias", "MursaatOverseer", "NexusOfEternity", "OldLionsCourt", "Qadim", "QadimThePeerless", "Sabetha", "Sabir", "Samarog", "Siax",
  "Skorvald", "Slothasor", "SoullessHorror", "SuperKodanBrothers", "TempleOfFebe", "TwinLargos", "UraTheSteamshrieker", "ValeGuardian", "WhisperOfJormag", "WhisperingShadow", "Xera", "XunlaiJadeJunkyard",
]);

/** How visible the picture is, this many real milliseconds after the start of the fight */
export function introOpacity(since: number): number {
  if (since < 0 || since >= SHOWN) return 0;
  return Math.min(1, since / APPEAR, (SHOWN - since) / FADE);
}

/** Loads the picture before the replay starts, as it is only there for a moment. Without one, or if it cannot be loaded, there is no intro. */
export async function loadBossPicture(encounter: string): Promise<HTMLImageElement | undefined> {
  if (!PICTURES.has(encounter)) return undefined;
  const picture = new Image();
  picture.src = `bosses/${encounter}.webp`;
  return picture.decode().then(
    () => picture,
    () => undefined,
  );
}

/** The picture of the boss, which pops up at the start of the fight and fades away */
export class BossIntro {
  readonly root = element(".boss-intro");

  constructor(private readonly picture: HTMLImageElement | undefined) {
    if (picture) this.root.append(picture);
    this.root.hidden = true;
  }

  /** The time of the fight. The speed of the replay makes it stay as long on the screen at any speed. */
  update(time: number, speed: number): void {
    if (!this.picture) return;
    const since = time / speed;
    const opacity = introOpacity(since);
    this.root.hidden = opacity === 0;
    if (opacity === 0) return;
    setStyle(this.root, "opacity", opacity.toFixed(3));
    setStyle(this.picture, "transform", `scale(${(0.92 + 0.08 * Math.min(1, since / APPEAR) + (since / SHOWN) * 0.05).toFixed(4)})`);
  }
}
