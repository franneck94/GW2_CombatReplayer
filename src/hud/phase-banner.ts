import type { Phase } from "../replay/model.ts";
import { element, setText } from "./dom.ts";

/** In real milliseconds */
const SHOWN = 2800;

/** The phase that started within the last `duration` milliseconds of the fight */
export function newPhaseAt(phases: Phase[], time: number, duration: number): Phase | undefined {
  const started = phases.filter((phase) => phase.start <= time && time < Math.min(phase.end, phase.start + duration));
  /* the fight itself counts more than what happens inside of one of its phases */
  return started.findLast((phase) => !phase.isExtra) ?? started.at(-1);
}

/** Announces each new phase of the fight below the target, in the middle of the screen. */
export class PhaseBanner {
  private readonly name = element("span");
  readonly root = element(".phase-banner", this.name);

  constructor(private readonly phases: Phase[]) {}

  /** The speed of the replay makes it stay as long on the screen at any speed. */
  update(time: number, speed: number): void {
    const phase = newPhaseAt(this.phases, time, SHOWN * speed);
    this.root.classList.toggle("visible", phase !== undefined);
    /* the name stays while it fades away */
    if (phase) setText(this.name, phase.name);
  }
}
