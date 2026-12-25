/* Reads skills, weapons and specializations from the official API: https://wiki.guildwars2.com/wiki/API:Main */
import { shortenUrl } from "./elite-insights.mjs";

const API = "https://api.guildwars2.com/v2/";
const PAGE_SIZE = 200;

async function get(path) {
  const response = await fetch(API + path);
  if (!response.ok) throw new Error(`${path}: ${response.status} ${response.statusText}`);
  return { data: await response.json(), pages: Number(response.headers.get("x-page-total") ?? 1) };
}

async function getAllSkills() {
  const page = (index) => get(`skills?page=${index}&page_size=${PAGE_SIZE}`);
  const first = await page(0);
  const others = await Promise.all(Array.from({ length: first.pages - 1 }, (_, index) => page(index + 1)));
  return [first, ...others].flatMap((result) => result.data);
}

function factValue(skill, type, text) {
  const fact = skill.facts?.find((entry) => entry.type === type && (!text || entry.text === text));
  return fact?.value ?? fact?.duration ?? fact?.distance;
}

/** Only what the skill bar needs, the texts for the tooltips are loaded when they are shown. */
function shrinkSkill(skill) {
  return {
    name: skill.name,
    icon: shortenUrl(skill.icon),
    slot: skill.slot,
    weapon: skill.weapon_type === "None" ? undefined : skill.weapon_type,
    professions: skill.professions?.length > 0 && skill.professions.length < 9 ? skill.professions : undefined,
    spec: skill.specialization,
    attunement: skill.attunement,
    dualAttunement: skill.dual_attunement,
    offhand: skill.dual_wield,
    recharge: factValue(skill, "Recharge"),
    ammo: factValue(skill, "Number", "Maximum Count"),
    ammoRecharge: factValue(skill, "Time", "Count Recharge") ?? factValue(skill, "Recharge", "Count Recharge"),
    flip: skill.flip_skill,
    next: skill.next_chain,
    previous: skill.prev_chain,
    bundle: skill.bundle_skills,
    transform: skill.transform_skills,
    toolbelt: skill.toolbelt_skill,
    isUnderwater: skill.flags?.includes("NoUnderwater") === false && ["Harpoon", "Speargun", "Trident"].includes(skill.weapon_type) ? true : undefined,
  };
}

function shrinkProfession(profession) {
  const weapons = {};
  for (const [name, weapon] of Object.entries(profession.weapons)) {
    weapons[name] = {
      flags: weapon.flags,
      spec: weapon.specialization,
      skills: weapon.skills.map(({ id, slot, offhand, attunement, source }) => ({ id, slot, offhand, attunement, source })),
    };
  }
  return { code: profession.code, icon: shortenUrl(profession.icon), iconBig: shortenUrl(profession.icon_big), weapons };
}

export async function readApi() {
  const [skills, professions, specs, legends] = await Promise.all([
    getAllSkills(),
    get("professions?ids=all&v=latest"),
    get("specializations?ids=all"),
    get("legends?ids=all"),
  ]);
  return {
    skills: Object.fromEntries(skills.map((skill) => [skill.id, shrinkSkill(skill)])),
    professions: Object.fromEntries(professions.data.map((profession) => [profession.id, shrinkProfession(profession)])),
    specs: Object.fromEntries(
      specs.data
        .filter((spec) => spec.elite)
        .map((spec) => [spec.id, { name: spec.name, profession: spec.profession, icon: shortenUrl(spec.profession_icon), iconBig: shortenUrl(spec.profession_icon_big) }]),
    ),
    legends: Object.fromEntries(legends.data.map(({ id, ...legend }) => [id, legend])),
  };
}
