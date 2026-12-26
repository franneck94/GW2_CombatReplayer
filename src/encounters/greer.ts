/* Greer, a titan of rot, and its helpers Reeg, Gree and Ereg, who have the same attacks in other sizes */
import type { GroundShape } from "../replay/model.ts";
import { facingAt } from "../replay/tracks.ts";
import { areaAt, playersOf } from "./casts.ts";
import { area, timesWith } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

/** An area whose size depends on the skill, as the effect is the same for all of them */
interface Attack {
  effect: string;
  /** How long after the start of the skill the effect can come, in milliseconds */
  delay: number;
  radius: Record<number, number>;
}

/** A broad cone in front of them */
const SWEEP: Attack = { effect: "051F8F1650EE0A44960AD1B865DB4BC5", delay: 1000, radius: { 74804: 790, 75036: 750, 75070: 990, 75195: 950, 75210: 590, 75286: 550 } };
const SWEEP_ANGLE = 120;
/** A circle around them */
const STOMP: Attack = { effect: "BA8654BD3D252C4B9A170EE404FBEA15", delay: 3000, radius: { 74710: 800, 75069: 600, 75248: 1000 } };
/** After each stomp of Greer a wave goes to the outside. */
const WAVE = { effect: "C8D276FDFE582E4485FC5FCE2B617A78", radius: 1500, width: 130, duration: 3000 };
/** Those who got no green circle hurt everybody near to them. */
const INFECTION = { buffs: [74900, 74883], radius: 200 };
const [WARNING, ROT, DANGER] = ["#fa7800", "#a83cff", "#ff2418"];

export const greer: EncounterModule = {
  effects: [SWEEP.effect, STOMP.effect, WAVE.effect],

  adjust({ events, replay, actorOf }) {
    const { shapes } = replay;
    for (const { guid, time, end, point, rotation, source } of events.effects) {
      if (guid === WAVE.effect) shapes.push(area({ start: time, end: time + WAVE.duration, kind: "doughnut", size: [WAVE.radius - WAVE.width, WAVE.radius], startRadius: WAVE.width, color: ROT, style: "energy", opacity: 0.5, point }));
      const attack = [SWEEP, STOMP].find(({ effect }) => effect === guid);
      const actor = attack && actorOf(source);
      const cast = actor?.casts.findLast(({ skill, start }) => attack!.radius[skill] !== undefined && time >= start - 50 && time < start + attack!.delay);
      if (!actor || !cast) continue;
      const radius = attack!.radius[cast.skill];
      const cone: Partial<GroundShape> = { kind: "pie", rotation: facingAt(actor.facing, time, rotation + Math.PI / 2) };
      shapes.push(area({ start: time, end, color: WARNING, isGrowing: true, opacity: 0.4, point, ...(attack === SWEEP ? { ...cone, size: [radius, SWEEP_ANGLE] } : { size: [radius] }) }));
    }
    for (const player of playersOf(replay)) {
      for (const span of INFECTION.buffs.flatMap((buff) => timesWith(player, buff))) shapes.push(areaAt(player, span, { size: [INFECTION.radius], color: DANGER }));
    }
  },
};
