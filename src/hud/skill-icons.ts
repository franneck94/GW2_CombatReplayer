/* Loads the icons of all skills in a log at the start, so that the skill bar of another player is complete right after a click. */
import { iconUrl, skills } from "../data/index.ts";
import type { Actor } from "../replay/model.ts";
import { element } from "./dom.ts";

function skillsOf({ casts, skillBar }: Actor): number[] {
  if (!skillBar) return [];
  const { modes, utilitySets, profession, downed } = skillBar;
  return [...modes.flatMap((mode) => mode.skills), ...utilitySets.flat(), ...profession, ...downed, ...casts.map((cast) => cast.skill)];
}

/** An invisible element. The browser keeps the icons in its memory as long as it is on the page. */
export function buildSkillIcons(actors: Actor[]): HTMLElement {
  const urls = new Set(actors.flatMap(skillsOf).map((skill) => iconUrl(skills[skill]?.icon)));
  urls.delete("");
  const images = [...urls].map((url) => {
    const image = element("img");
    /* the icons that are visible come first */
    image.fetchPriority = "low";
    image.alt = "";
    image.src = url;
    return image;
  });
  const root = element("div", ...images);
  root.hidden = true;
  return root;
}
