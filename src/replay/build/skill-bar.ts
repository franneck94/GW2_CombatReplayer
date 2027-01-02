/*
 * Logs do not say which weapons and skills somebody has equipped. The skills they used show it:
 * each has its place in the skill bar, and the weapon it belongs to also has four others.
 */
import { legends, professions, skills, type SkillInfo } from "../../data/index.ts";
import { Slot, type BuffTrack, type SkillBar, type StepTrack, type WeaponMode } from "../model.ts";
import { buffAt, indexAt, StepTrackBuilder, valueAt } from "../tracks.ts";
import type { RawCast } from "./events.ts";

const ALACRITY = 30328;
const ALACRITY_SPEED = 1.25;
const COOLDOWN_STEP = 250;
const FIRST_LAND_SET = 4;
const KIT_SET = 2;
const TRANSFORM_SET = 3;
const UTILITIES = 3;

/**
 * Shrouds that the log records no weapon swap for, so only their buff shows them. These are their five skills.
 * The data lists the first four of them as downed skills.
 */
const SHROUDS: Record<number, number[]> = {
  /* Harbinger */
  59964: [62611, 62621, 62672, 62539, 62563],
  /* Ritualist */
  76958: [77061, 76864, 76961, 76684, 76607],
};

/** Instead of the skill, some attunements are only known by the buff they give. */
const ATTUNEMENT_BUFFS: Record<number, string> = { 43470: "Fire", 41166: "Water", 42264: "Air", 44857: "Earth" };

/** Skills without a slot in the API: the gunsaber and the dragon slashes of bladesworns, and the commands for the mech */
const WEAPON_SLOTS: Record<number, number> = { 62966: 1, 62772: 1, 62918: 1, 62930: 2, 62732: 3, 62789: 4, 62797: 1, 62980: 2, 62951: 3, 62885: 5 };
const PROFESSION_SLOTS: Record<number, number> = {
  62624: 1, 77047: 1, 63334: 1, 63365: 1, 63188: 1, 63367: 2, 63210: 2, 63345: 2, 63121: 3, 63141: 3, 63236: 3, 77226: 5, 77225: 5, 76643: 5,
};

const DOWNED_SKILLS: Record<string, string[]> = {
  Guardian: ["Wrath", "Wave of Light", "Symbol of Judgment"],
  Warrior: ["Throw Rock", "Hammer Toss", "Vengeance"],
  Engineer: ["Throw Junk", "Grappling Line", "Booby Trap"],
  Ranger: ["Throw Dirt", "Thunderclap", "Lick Wounds"],
  Thief: ["Trail of Knives", "Smoke Bomb", "Shadow Escape"],
  Elementalist: ["Discharge Lightning", "Vapor Form", "Grasping Earth"],
  Mesmer: ["Mind Blast", "Deception", "Phantasmal Rogue"],
  Necromancer: ["Life Leech", "Fear", "Fetid Ground"],
  Revenant: ["Essence Sap", "Forceful Displacement", "Vengeful Blast"],
};
const BANDAGE = 1175;
/** They have other skills in the place of the toolbelt. */
const SPECS_WITHOUT_TOOLBELT = ["Mechanist", "Amalgam"];

const BEASTMODE = 42944;
const LEAVE_BEASTMODE = 43014;
/**
 * While soulbeasts are merged with their pet, they have the buff of its archetype, which also decides their F3:
 * Ferocious, Stout, Deadly, Versatile and Supportive. F1 and F2 depend on the family of the pet.
 */
const MERGE_BUFFS: Record<number, number> = { 41720: 40729, 40272: 45797, 44932: 40588, 44693: 43375, 40069: 44626 };
const SOULBEAST = 55;

/**
 * The recharge of a shroud starts when it is left. From the skill that leaves it to the one that enters it:
 * Death Shroud, Reaper's, Harbinger and Ritualist's Shroud, Shadow Shroud, and Beastmode, which works the same
 */
const SHROUD_EXITS: Record<number, number> = { 10585: 10574, 30961: 30792, 62540: 62567, 76933: 77238, 63251: 63155, [LEAVE_BEASTMODE]: BEASTMODE };
const SHROUD_ENTRIES = Object.values(SHROUD_EXITS);

/** Berserkers cannot go berserk again before it is over. */
const BERSERK = { spec: "Berserker", buff: 29502, slot: Slot.Profession + 1 };

/** The morphs of amalgams have another id in each of F2, F3 and F4. Only the first one is in the API. */
const MORPHS = [
  /* Obliterate, Demolish, Shred, Pierce */
  [76806, 76901, 76705], [76927, 76693, 76954], [77103, 76866, 76568], [76815, 77005, 77015],
  /* Protect, Thorns, Cleanse */
  [76959, 77203, 77358], [77163, 77104, 76640], [76798, 77285, 76713],
];
/** Thorns and Cleanse are instant and only known by what they do, so they always have their first id. */
const MORPHS_ANYWHERE = [77163, 76798];
/** The second part of Demolish, the same one for all places */
const DEMOLISH_SMASH = 77013;
/** From the id to the index of the profession skill */
const morphPlaces = new Map(MORPHS.flatMap((ids) => ids.map((id, index) => [id, index + 1] as const)).filter(([id]) => !MORPHS_ANYWHERE.includes(id)));

/** Charges of mantras have ids of their own in Elite Insights. */
export const ALIASES: Record<number, number> = {
  ...Object.fromEntries(MORPHS.flatMap(([first, ...others]) => others.map((id) => [id, first]))),
  [DEMOLISH_SMASH]: 76927,
  [-20]: 41714, [-21]: 45460, [-22]: 40915, [-23]: 43357, [-61]: 46148, [-62]: 44080,
  71818: 71817, 71954: 71817, 72053: 71817, 71989: 71817, 73082: 73145,
};

const flippedFrom = new Map<number, number>();
for (const [id, skill] of Object.entries(skills)) if (skill?.flip) flippedFrom.set(skill.flip, Number(id));

/** Skills in the bar by profession and name */
const byName = new Map<string, number>();
for (const [id, skill] of Object.entries(skills)) {
  if (!skill?.slot || !skill.name) continue;
  for (const profession of skill.professions ?? []) byName.set(`${profession} ${skill.name}`, byName.get(`${profession} ${skill.name}`) ?? Number(id));
}

/** Professions and specializations that cannot swap weapons */
const WITHOUT_SWAP = ["Elementalist", "Engineer", "Bladesworn"];

/**
 * When somebody changed between their two weapon sets on land or in water, and how long that takes to recharge, in milliseconds.
 * Alacrity does not shorten it. Kits and shrouds are no swap. Undefined for those who cannot swap.
 */
export function weaponSwapsOf({ profession, spec, weaponSet: { times, values } }: { profession: string; spec: string; weaponSet: StepTrack }): { times: number[]; cooldown: number } | undefined {
  if (WITHOUT_SWAP.includes(profession) || WITHOUT_SWAP.includes(spec)) return undefined;
  const swaps: number[] = [];
  let held: number | undefined;
  values.forEach((set, index) => {
    if (set === KIT_SET || set === TRANSFORM_SET) return;
    /* 0 and 1 are the sets in water, 4 and 5 those on land */
    if (held !== undefined && set !== held && set >> 2 === held >> 2) swaps.push(times[index]);
    held = set;
  });
  return { times: swaps, cooldown: profession === "Warrior" ? 5000 : 10_000 };
}

/** The mantra that was prepared for this skill, or for itself. Only those of Mesmers have charges in the data. */
export function mantraOf(skill: number): { base: number; charged: number; charges: number } | undefined {
  const base = flippedFrom.get(skill) ?? skill;
  const charged = skills[base]?.flip;
  const charges = charged ? skills[charged]?.ammo : undefined;
  return charged && charges && skills[base]?.name?.startsWith("Mantra of ") ? { base, charged, charges } : undefined;
}

/** Later hits of a skill can have another id with the same name. */
function withSlot(id: number, profession: string, name: string): number {
  if (id in ALIASES) return ALIASES[id];
  if (skills[id]?.slot) return id;
  return byName.get(`${profession} ${name.replace(/ \(.+\)$/, "")}`) ?? id;
}

/** The skill that is in the bar before a chain or a second activation */
function baseOf(id: number, visited = new Set<number>()): number {
  visited.add(id);
  const skill = skills[id];
  const parent = skill?.previous ?? flippedFrom.get(id);
  if (parent === undefined || visited.has(parent) || skills[parent]?.slot !== skill?.slot) return id;
  return baseOf(parent, visited);
}

function weaponSlotOf(id: number, profession: string, name: string): { slot: number; weapon?: string } | undefined {
  const skill = skills[id];
  const known = /^(?:Weapon|Downed)_(\d)$/.exec(skill?.slot ?? "")?.[1];
  if (known) return { slot: Number(known), weapon: skill?.slot?.startsWith("Weapon") ? skill.weapon : undefined };
  if (id in WEAPON_SLOTS) return { slot: WEAPON_SLOTS[id] };
  const chapter = /^(?:Chapter (\d)|(Epilogue)):/.exec(name);
  if (chapter) return { slot: chapter[2] ? 5 : Number(chapter[1]) };
  for (const [weapon, info] of Object.entries(professions[profession]?.weapons ?? {})) {
    const entry = info.skills.find((candidate) => candidate.id === id);
    if (entry) return { slot: Number(entry.slot.at(-1)), weapon };
  }
  return undefined;
}

class Votes<T> {
  private readonly counts = new Map<T, number>();

  add(item: T | undefined): void {
    if (item !== undefined) this.counts.set(item, (this.counts.get(item) ?? 0) + 1);
  }
  /** The most frequent first */
  sorted(): T[] {
    return [...this.counts].sort((a, b) => b[1] - a[1]).map(([item]) => item);
  }
}

interface ModeState {
  set: number;
  kit: number;
  attunement: string;
  /** Weavers have the attunement from before in the other hand. */
  offAttunement: string;
  /** The buff of the shroud from the list above, or 0 */
  shroud: number;
}

class SkillBarBuilder {
  private readonly modes: (ModeState & { votes: Votes<number>[] })[] = [];
  private readonly modeTrack = new StepTrackBuilder();
  private readonly mainHands = new Map<number, Votes<string>>();
  private readonly offHands = new Map<number, Votes<string>>();
  /** The casts with the id of the skill that is in the bar */
  private readonly casts: { skill: number; start: number; raw: RawCast }[];

  constructor(
    private readonly profession: string,
    private readonly spec: string,
    casts: RawCast[],
    private readonly weaponSet: StepTrack,
    private readonly buffTracks: BuffTrack[],
    private readonly nameOf: (skill: number) => string,
    private readonly petCasts: RawCast[],
  ) {
    this.casts = casts.map((raw) => ({ skill: withSlot(raw.skill, profession, nameOf(raw.skill)), start: raw.start, raw }));
    this.alacrity = buffTracks.find((track) => track.buff === ALACRITY);
  }

  private readonly alacrity: BuffTrack | undefined;

  build(start: number): SkillBar {
    this.findModes(start);
    this.collectWeaponVotes();
    const modes = this.modes.map((mode) => this.buildMode(mode));
    const mode = this.modeTrack.build();
    const { utilitySets, utilitySet } = this.profession === "Revenant" ? this.findLegends(start) : this.findUtilities(start);
    const professionSkills = this.findProfessionSkills(utilitySets[0]);
    const bar: SkillBar = { modes, mode, utilitySets, utilitySet, profession: professionSkills, downed: this.findDownedSkills() };
    const berserk = this.spec === BERSERK.spec ? this.buffTracks.find((track) => track.buff === BERSERK.buff) : undefined;
    if (berserk) bar.blocked = { slot: BERSERK.slot, buff: berserk };
    if (this.spec === "Soulbeast") bar.beast = this.findBeastSets(start, professionSkills);
    this.placeCasts(bar);
    return bar;
  }

  /** The skills 1 to 5 change with the weapon set, kits, transformations, and attunements. */
  private findModes(start: number): void {
    const kits = this.casts.filter((cast) => skills[cast.skill]?.bundle);
    const state: ModeState = { set: valueAt(this.weaponSet, start, FIRST_LAND_SET), kit: 0, attunement: "", offAttunement: "", shroud: 0 };
    if (this.profession === "Elementalist") {
      state.attunement = this.casts.map((cast) => this.attunementOf(cast.skill)).find(Boolean) ?? "Fire";
      state.offAttunement = state.attunement;
    }

    const changes: { time: number; apply: () => void }[] = [];
    this.weaponSet.times.forEach((time, index) => {
      changes.push({
        time,
        apply: () => {
          state.set = this.weaponSet.values[index];
          state.kit = state.set === KIT_SET ? (kits.findLast((cast) => cast.start <= time + 50)?.skill ?? 0) : 0;
        },
      });
    });
    if (this.profession === "Elementalist") {
      for (const cast of this.casts) {
        const attunement = this.attunementOf(cast.skill);
        if (attunement) changes.push({ time: cast.start, apply: () => this.changeAttunement(state, attunement) });
      }
    }
    for (const track of this.buffTracks.filter((track) => track.buff in SHROUDS)) {
      track.times.forEach((time, index) => changes.push({ time, apply: () => (state.shroud = track.stacks[index] > 0 ? track.buff : 0) }));
    }
    this.enterMode(start, state);
    for (const change of changes.sort((a, b) => a.time - b.time)) {
      change.apply();
      this.enterMode(change.time, state);
    }
  }

  private attunementOf(skill: number): string | undefined {
    if (skill in ATTUNEMENT_BUFFS) return ATTUNEMENT_BUFFS[skill];
    const info = skills[skill];
    return /^(\w+) Attunement$/.exec(info?.name ?? "")?.[1] ?? (info?.slot?.startsWith("Weapon") && !info.dualAttunement ? info.attunement : undefined);
  }

  private changeAttunement(state: ModeState, attunement: string): void {
    if (this.spec === "Weaver" && attunement !== state.attunement) state.offAttunement = state.attunement;
    else if (this.spec !== "Weaver") state.offAttunement = attunement;
    state.attunement = attunement;
  }

  private enterMode(time: number, current: ModeState): void {
    /* a shroud is a transformation, whatever is held */
    const state = current.shroud ? { ...current, set: TRANSFORM_SET, kit: 0 } : current;
    const isSame = (mode: ModeState) =>
      mode.set === state.set && mode.kit === state.kit && mode.attunement === state.attunement && mode.offAttunement === state.offAttunement && mode.shroud === state.shroud;
    let index = this.modes.findIndex(isSame);
    if (index < 0) index = this.modes.push({ ...state, votes: Array.from({ length: 5 }, () => new Votes<number>()) }) - 1;
    this.modeTrack.push(time, index);
  }

  private collectWeaponVotes(): void {
    const track = this.modeTrack.build();
    for (const cast of this.casts) {
      const place = weaponSlotOf(cast.skill, this.profession, this.nameOf(cast.skill));
      const mode = this.modes[valueAt(track, cast.start, 0)];
      if (!place || place.slot > 5 || (skills[cast.skill]?.slot?.startsWith("Downed") && mode.set !== TRANSFORM_SET)) continue;
      mode.votes[place.slot - 1].add(baseOf(cast.skill));
      const hands = place.slot <= 3 ? this.mainHands : this.offHands;
      if (!hands.has(mode.set)) hands.set(mode.set, new Votes());
      hands.get(mode.set)!.add(place.weapon);
      this.addDualHand(mode.set, skills[cast.skill]?.offhand);
    }
  }

  /** The third skill of thieves depends on what is in the other hand. */
  private addDualHand(set: number, weapon: string | undefined): void {
    if (!weapon || !professions[this.profession]?.weapons[weapon]) return;
    if (!this.offHands.has(set)) this.offHands.set(set, new Votes());
    this.offHands.get(set)!.add(weapon);
  }

  private buildMode(mode: SkillBarBuilder["modes"][number]): WeaponMode {
    const isWeapon = mode.set !== KIT_SET && mode.set !== TRANSFORM_SET;
    const mainHand = isWeapon ? (this.mainHands.get(mode.set)?.sorted()[0] ?? "") : "";
    const isTwoHanded = professions[this.profession]?.weapons[mainHand]?.flags.includes("TwoHand");
    const offHand = isWeapon && !isTwoHanded ? (this.offHands.get(mode.set)?.sorted()[0] ?? "") : "";
    return {
      mainHand,
      offHand,
      ...(mode.shroud && { isShroud: true }),
      skills: mode.votes.map((votes, index) => {
        const weapon = index < 3 || isTwoHanded ? mainHand : offHand;
        const kitSkill = skills[mode.kit]?.bundle?.find((id) => skills[id]?.slot === `Weapon_${index + 1}`);
        return votes.sorted()[0] ?? SHROUDS[mode.shroud]?.[index] ?? kitSkill ?? this.weaponSkill(weapon, index + 1, mode, offHand) ?? 0;
      }),
    };
  }

  private weaponSkill(weapon: string, slot: number, mode: ModeState, offHand: string): number | undefined {
    const attunement = slot <= 3 ? mode.attunement : mode.offAttunement;
    const candidates = (professions[this.profession]?.weapons[weapon]?.skills ?? []).filter(
      (skill) => skill.slot === `Weapon_${slot}` && (!skill.attunement || skill.attunement === attunement) && !skills[skill.id]?.dualAttunement,
    );
    return (candidates.find((skill) => skill.offhand === offHand) ?? candidates.find((skill) => !skill.offhand || skill.offhand === "Nothing"))?.id;
  }

  private mostUsed(slot: SkillInfo["slot"]): number[] {
    const votes = new Votes<number>();
    for (const cast of this.casts) if (skills[cast.skill]?.slot === slot) votes.add(baseOf(cast.skill));
    return votes.sorted();
  }

  private findUtilities(start: number): Pick<SkillBar, "utilitySets" | "utilitySet"> {
    const utilities = this.mostUsed("Utility").slice(0, UTILITIES);
    while (utilities.length < UTILITIES) utilities.push(0);
    const track = new StepTrackBuilder();
    track.push(start, 0);
    return { utilitySets: [[this.mostUsed("Heal")[0] ?? 0, ...utilities, this.mostUsed("Elite")[0] ?? 0]], utilitySet: track.build() };
  }

  /** Revenants have other skills with each legend, but always all of them. */
  private findLegends(start: number): Pick<SkillBar, "utilitySets" | "utilitySet"> {
    const all = Object.values(legends).map(({ swap, heal, elite, utilities }) => ({ swap, skills: [heal, ...utilities, elite] }));
    const used: typeof all = [];
    const track = new StepTrackBuilder();
    for (const cast of this.casts) {
      const skill = baseOf(cast.skill);
      const legend = all.find((candidate) => candidate.swap === cast.skill || candidate.skills.includes(skill));
      if (!legend) continue;
      if (!used.includes(legend)) used.push(legend);
      track.push(track.isEmpty ? start : cast.start, used.indexOf(legend));
    }
    if (used.length === 0) return this.findUtilities(start);
    return { utilitySets: used.map((legend) => legend.skills), utilitySet: track.build() };
  }

  private findProfessionSkills(utilities: number[]): number[] {
    const slots: number[] = Array(Slot.Count - Slot.Profession).fill(0);
    const place = (index: number, skill: number) => {
      if (index >= 0 && index < slots.length && slots[index] === 0) slots[index] = skill;
    };
    for (let index = 0; index < slots.length; index++) place(index, this.mostUsed(`Profession_${index + 1}` as SkillInfo["slot"])[0] ?? 0);

    for (const cast of this.casts) if (cast.skill in PROFESSION_SLOTS) place(PROFESSION_SLOTS[cast.skill] - 1, cast.skill);
    if (this.spec === "Amalgam") this.findMorphs().forEach((skill, index) => place(1 + index, skill));
    /* the toolbelt is in the order of the heal, the utilities and the elite */
    if (this.profession === "Engineer" && !SPECS_WITHOUT_TOOLBELT.includes(this.spec)) utilities.forEach((skill, index) => place(index, skills[skill]?.toolbelt ?? 0));
    /* those of soulbeasts change, see findBeastSets */
    for (const skill of [...this.mostUsed("Toolbelt"), ...(this.spec === "Soulbeast" ? [] : this.mostUsed("Pet"))]) {
      if (!slots.includes(skill)) place(slots.indexOf(0), skill);
    }
    return slots;
  }

  /** F2 to F4. Those whose id does not tell their place are in the places that are left. */
  private findMorphs(): number[] {
    const places = [1, 2, 3].map((place) => {
      const votes = new Votes<number>();
      for (const { raw, skill } of this.casts) if (morphPlaces.get(raw.skill) === place) votes.add(skill);
      return votes.sorted()[0] ?? 0;
    });
    const others = new Votes<number>();
    for (const { skill } of this.casts) if (MORPHS_ANYWHERE.includes(skill) && !places.includes(skill)) others.add(skill);
    for (const skill of others.sorted()) if (places.includes(0)) places[places.indexOf(0)] = skill;
    return places;
  }

  /**
   * F1 to F3 are the skills of the merged pet, or without a merge the one skill of the pet that the log shows.
   * Pets can only be changed without a merge, so each merge has its own, if it used any.
   */
  private findBeastSets(start: number, profession: number[]): SkillBar["beast"] {
    const tracks = this.buffTracks.filter((track) => track.buff in MERGE_BUFFS);
    const changes = tracks.flatMap((track) => [...track.times]).filter((time) => time > start);
    const times = Int32Array.from(new Set([start, ...changes])).sort();
    const buffs = Array.from(times, (time) => tracks.find((track) => buffAt(track, time))?.buff);
    const petCasts = [...this.casts, ...this.petCasts].filter((cast) => skills[cast.skill]?.slot === "Pet");
    /* the most used of this interval, or else of all like it */
    const find = (casts: { skill: number; start: number }[], interval: number) => {
      const here = new Votes<number>();
      const alike = new Votes<number>();
      for (const { skill, start } of casts) {
        const index = indexAt(times, start);
        if (index === interval) here.add(skill);
        if (buffs[index] === buffs[interval]) alike.add(skill);
      }
      return here.sorted()[0] ?? alike.sorted()[0] ?? 0;
    };
    const family = [1, 2].map((place) => this.casts.filter(({ skill }) => skills[skill]?.slot === `Profession_${place}` && skills[skill]?.spec === SOULBEAST));

    const sets: (number | undefined)[][] = [];
    const keys: string[] = [];
    const track = new StepTrackBuilder();
    buffs.forEach((buff, interval) => {
      const set: (number | undefined)[] = profession.map((skill) => skill || undefined);
      set.splice(0, 3, ...(buff ? [...family.map((casts) => find(casts, interval)), MERGE_BUFFS[buff]] : [undefined, find(petCasts, interval), undefined]));
      set[4] = buff ? LEAVE_BEASTMODE : BEASTMODE;
      let index = keys.indexOf(String(set));
      if (index < 0) {
        index = keys.push(String(set)) - 1;
        sets.push(set);
      }
      track.push(times[interval], index);
    });
    return { sets, set: track.build() };
  }

  private findDownedSkills(): number[] {
    const names = DOWNED_SKILLS[this.profession] ?? [];
    const ids = names.map((name) => Object.entries(skills).find(([, skill]) => skill?.name === name && skill.slot?.startsWith("Downed"))?.[0]);
    return [...ids.map((id) => Number(id ?? 0)), BANDAGE];
  }

  private placeCasts(bar: SkillBar): void {
    const lastCasts = new Map<number, RawCast>();
    const charges = new Map<number, number>();
    for (const cast of this.casts) {
      const { raw, skill } = cast;
      raw.slot = this.slotOf(cast, bar);
      raw.ready = this.readyTime(raw, skill);
      const mantra = mantraOf(skill);
      if (mantra) {
        const isPreparing = skill === mantra.base;
        /* one that is used without being prepared before was charged when the fight began */
        const left = charges.get(mantra.base) ?? (isPreparing ? 0 : mantra.charges);
        raw.charges = isPreparing ? (raw.isCancelled ? left : mantra.charges) : Math.max(0, left - 1);
        charges.set(mantra.base, raw.charges);
        /* the mantra recharges only after its last charge */
        if (raw.charges > 0) raw.ready = isPreparing ? raw.end : raw.ready;
        else if (!isPreparing) raw.ready = this.readyTime(raw, mantra.base);
      }
      /* it was ready if it was used again */
      const previous = lastCasts.get(mantra?.base ?? skill);
      if (previous) previous.ready = Math.min(previous.ready, raw.start);
      lastCasts.set(mantra?.base ?? skill, raw);
    }
  }

  private slotOf(cast: { skill: number; start: number }, bar: SkillBar): number {
    const weapon = weaponSlotOf(cast.skill, this.profession, this.nameOf(cast.skill));
    if (weapon) return weapon.slot <= 5 ? Slot.Weapon + weapon.slot - 1 : -1;
    const base = baseOf(cast.skill);
    const utilities = bar.utilitySets[valueAt(bar.utilitySet, cast.start, 0)];
    const utility = utilities.indexOf(base);
    if (utility >= 0) return Slot.Heal + utility;
    const slot = skills[cast.skill]?.slot;
    if (slot === "Pet" && bar.beast) return Slot.Profession + 1;
    if (slot === "Heal") return Slot.Heal;
    if (slot === "Elite") return Slot.Elite;
    const profession = /^Profession_(\d)$/.exec(slot ?? "")?.[1] ?? PROFESSION_SLOTS[cast.skill];
    if (profession) return Slot.Profession + Number(profession) - 1;
    const other = bar.profession.indexOf(cast.skill);
    return other >= 0 ? Slot.Profession + other : -1;
  }

  /** The recharge starts after the cast and is faster with alacrity. */
  private readyTime(cast: RawCast, skill: number): number {
    if (SHROUD_ENTRIES.includes(skill)) return cast.start;
    const recharge = skills[SHROUD_EXITS[skill] ?? skill]?.recharge;
    /* the first part of Demolish was already used if the second one is cancelled */
    if (!recharge || (cast.isCancelled && cast.skill !== DEMOLISH_SMASH)) return cast.start;
    let time = cast.end;
    for (let remaining = recharge * 1000; remaining > 0; time += COOLDOWN_STEP) {
      const speed = this.alacrity && buffAt(this.alacrity, time) ? ALACRITY_SPEED : 1;
      if (remaining < COOLDOWN_STEP * speed) return Math.round(time + remaining / speed);
      remaining -= COOLDOWN_STEP * speed;
    }
    return time;
  }
}

export function buildSkillBar(
  player: { profession: string; spec: string; start: number },
  casts: RawCast[],
  weaponSet: StepTrack,
  buffTracks: BuffTrack[],
  nameOf: (skill: number) => string,
  petCasts: RawCast[] = [],
): SkillBar {
  return new SkillBarBuilder(player.profession, player.spec, casts, weaponSet, buffTracks, nameOf, petCasts).build(player.start);
}
