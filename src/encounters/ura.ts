/* Ura: a titan of hot springs. It jumps to other places, and geysers break open around it. */
import type { AgentHistory, Events, RawEffect } from "../replay/build/events.ts";
import type { Agent } from "../replay/build/agents.ts";
import type { Actor, GroundShape, Leap } from "../replay/model.ts";
import { facingAt } from "../replay/tracks.ts";
import { area, findGadgets, standing, timesWith } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const URA = 26712;
/** Hurts everybody who is near to Ura, all the time */
const AURA = 300;
const SPRING = 210;
/** Stays where it dives. Only its place is in the log, so it is as large as the titan. */
const WHIRLPOOL = 250;

const Skill = { Propel: 74669, TitanspawnGeyser: 75077, Teleport: 74759, FullSteam: 74994, RockSmash: [75229, 75108], BlastBack: 74863 };
/** In milliseconds after the start of the skill */
const PROPEL = { start: 1500, end: 3640, height: 460, radius: 600 };
const IN_PLACE = { start: 1300, end: 3040, height: 380 };
/** It dives into a whirlpool, and comes out in the middle of the arena. */
const DIVE = { time: 1500, height: -480 };

const GEYSER_HEALTH = [448_200, 4_482_000];
/** The boxes of the geysers. A whirlpool has the same health, but none. */
const GEYSER_WIDTHS = [50, 80];
const HELPER_HEALTH = 14_940;
const SHARD = /^it38520-/;
const Effect = {
  ToxicSpawns: ["6B95E7A99147644A990ACF34D04A98F1", "4A69CA27E8B3684CA0E492B3E5C7512F"],
  SulfuricSpawn: "413AF4D44B924B4399481047CBB2820C",
  /** Of a toxic geyser in the challenge mode, once in a second and each time a bit larger */
  ToxicField: "2FCF850597F4EE499ADB4F1253A6D250",
  Impact: "0E5D1FC6B4EA41468B291932B74342C4",
  SlamCone: "BBA33A70B7D2A94589DE81B1F35D3D69",
  Slam: "8413449ADBC2344394DB1DFFA26252E1",
  GeyserIndicator: "171A7BD24B5D0B4BA3770FF8A6A37EC0",
  BubbleBurst: "5C318B9308566D42A6A80F66954AD3E0",
  AcidSplash: "FF34A5E916851240A0EBE90A056E3CE1",
  SulfuricIndicator: "E27C75D37A851E40A7AC36DA2860311A",
  SulfuricTargets: ["EE7B17875C502A499B2DCA60C3A44602", "69D4F4DFC0E74249AF1426C0B6E127E3"],
  Shockwave: "CC50996DB340B649B717DE52EF667040",
  GeyserCloses: "8ED6CCD6B65BAF4287D23EE3A2DCA451",
  RockLands: "95614F472E953142A560105951AC585B",
  GrinderIndicator: "B21F84B9ABF75949B3782089A29DB7A4",
  Grinder: "AB27EF26E713D94581604E0C4E60F701",
  GrinderTurns: "25C549A59D17DF44B2D6050858FC5891",
  HotSpot: "0628BE4390598C448525A0FAEC144683",
  GrinderJet: "788625C5E01D104A8B381F12285D9114",
  RockSmash: "1C159D159041754B870C7ED6B2BA92A5",
  Snipe: "CDD7221F6D56A648A58C3ED13F669859",
  Eruption: "2D2DC06E421CCD41B2E612283EB3B2E9",
  StoneSlam: "B7C12219102F3440A45F63DCD8C6C7AD",
  /** The ring of rock that stays where a Steam Prison was put */
  SteamPrisonGround: "1B48612F7622A1459219292165055192",
};
/** Its area is already known. */
const VENT_JET = "37BA83DEA82A6E4DB5AB1997CC7DF942";
/** Their own colors */
const [WARNING, WATER, TOXIC, SULFUR, HEAT] = ["#fa7800", "#8fe6e0", "#5ee02c", "#e8d022", "#ff5a1e"];
const TOXIC_RADIUS = 480;
const SULFURIC_RADIUS = 580;
const SHOCKWAVE = { width: 220, radius: 3400 };
/** The wall of rock reaches from the inner to the outer radius, and stays for this long if the log does not say more */
const PRISON = { inner: 400, outer: 500, duration: 10_000 };
/** On players: they see where the attack comes, and then they are lifted in a bubble. */
const PRESSURE_BLAST = { target: 75067, bubble: 74754, radius: 180 };
/** Around one who floats in it */
const BUBBLE_RADIUS = 70;
const SULFURIC_TARGET = { buff: 75376, radius: 300 };
/** Deterrence: on a player for as long as they carry a bloodstone shard */
const SHARD_CARRIER = { buff: 75075, color: "#ff2a2a" };

const ofGeyser = (agent: Agent, history: AgentHistory | undefined) => agent.kind === "gadget" && GEYSER_WIDTHS.includes(agent.hitboxWidth) && GEYSER_HEALTH.includes(history?.maxHealth ?? 0);

/** What an effect is on the ground. The size is in inches, or in those for each scale of the effect. */
type Drawn = Partial<GroundShape> & { seconds?: number; radius?: number; perScale?: number };
const AREAS: Record<string, Drawn> = {
  [Effect.GeyserIndicator]: { perScale: 100, color: WARNING, isGrowing: true, seconds: 3 },
  [Effect.AcidSplash]: { radius: 90, color: SULFUR, opacity: 0.6, seconds: 0.8 },
  [Effect.SulfuricIndicator]: { radius: SULFURIC_TARGET.radius, color: SULFUR, isGrowing: true },
  [Effect.RockLands]: { radius: 75, color: WARNING, opacity: 0.4 },
  [Effect.HotSpot]: { radius: 80, color: HEAT, opacity: 0.7 },
  [Effect.Snipe]: { radius: 200, color: WARNING, isGrowing: true },
  [Effect.Eruption]: { perScale: 160, color: HEAT, opacity: 0.6 },
};
/** Water that is thrown up at the place of an effect, with the time in seconds */
const SPLASHES: Record<string, { radius?: number; perScale?: number; seconds: number; color: string }> = {
  /* The blast catches at once and leaves nothing on the ground. Who it caught floats in a bubble of their own. */
  [Effect.BubbleBurst]: { radius: BUBBLE_RADIUS, seconds: 0.7, color: WATER },
  [Effect.GeyserCloses]: { perScale: 110, seconds: 1.2, color: "#c8e8b0" },
  [Effect.GrinderJet]: { radius: 90, seconds: 1.8, color: "#ffb060" },
  [Effect.Eruption]: { perScale: 130, seconds: 1.6, color: "#ffc070" },
  [VENT_JET]: { radius: 225, seconds: 2.6, color: WATER },
};

function findLeaps({ casts, path }: Actor): Leap[] {
  const teleports = [...path.times].filter((_, index) => path.jumps[index] === 1);
  return casts
    .flatMap((cast): Leap[] => {
      const leap = cast.skill === Skill.Propel ? PROPEL : cast.skill === Skill.TitanspawnGeyser ? IN_PLACE : undefined;
      /* it can be stopped before it lands */
      if (leap && cast.end > cast.start + leap.start + 300) return [{ start: cast.start + leap.start, end: Math.min(cast.end, cast.start + leap.end), height: leap.height }];
      const teleport = cast.skill === Skill.Teleport && teleports.find((time) => Math.abs(time - cast.start) < 1000);
      return teleport ? [{ start: teleport - DIVE.time, end: teleport + DIVE.time, height: DIVE.height }] : [];
    })
    .sort((a, b) => a.start - b.start);
}

function drawGeysers({ effects, histories }: Events, actors: Actor[], shapes: GroundShape[], actorOf: (agent: Agent | undefined) => Actor | undefined): void {
  const spawns = new Map<Actor, { look: "toxic-geyser" | "sulfuric-geyser"; spans: RawEffect[] }>();
  for (const effect of effects) {
    const look = Effect.ToxicSpawns.includes(effect.guid) ? "toxic-geyser" : effect.guid === Effect.SulfuricSpawn ? "sulfuric-geyser" : undefined;
    const geyser = look && actorOf(effect.source);
    if (!geyser) continue;
    if (!spawns.has(geyser)) spawns.set(geyser, { look, spans: [] });
    spawns.get(geyser)!.spans.push(effect);
  }
  const fields = new Set(effects.filter(({ guid }) => guid === Effect.ToxicField).map(({ source }) => actorOf(source)));
  const geysers = new Set([...histories].filter(([agent, history]) => ofGeyser(agent, history)).map(([agent]) => actorOf(agent)));
  for (const actor of actors) {
    if (!geysers.has(actor)) continue;
    const { look = "titanspawn-geyser", spans = [] } = spawns.get(actor) ?? {};
    actor.look = look;
    if (spans.length === 0) continue;
    actor.states = { times: spans.flatMap(({ time, end }) => [time, end]), names: spans.flatMap(() => ["active", "idle"]) };
    if (fields.has(actor)) continue;
    const [size, color] = look === "toxic-geyser" ? [TOXIC_RADIUS, TOXIC] : [SULFURIC_RADIUS, SULFUR];
    for (const { time, end, point } of spans) shapes.push(area({ start: time, end: Math.min(end, actor.end), size: [size], color, isOutline: true, point }));
  }
}

export const ura: EncounterModule = {
  isRelevant: (agent, { histories }) => (agent.kind === "gadget" && SHARD.test(agent.name)) || ofGeyser(agent, histories.get(agent)),

  effects: Object.values(Effect).flat(),
  /** The rising pressure of a ventshot */
  links: [{ buffs: [74707], kind: "beam", color: "#58b8ff", width: 14 }],

  adjust({ events, replay, actorOf }) {
    const { actors, shapes, fixtures, end: replayEnd } = replay;
    const splash = (start: number, seconds: number, point: [number, number, number], radius: number, color: string) =>
      fixtures.push({ kind: "splash", ...standing(point), states: { times: [start, start + seconds * 1000], names: ["on", "off"] }, radius, color });

    drawGeysers(events, actors, shapes, actorOf);
    const boss = actors.find(({ speciesId }) => speciesId === URA);
    const isHard = (boss?.maxHealth ?? 0) > 70e6;

    for (const actor of actors) {
      if (actor.kind === "gadget" && SHARD.test(events.agents.agents.find((agent) => actorOf(agent) === actor)?.name ?? "")) Object.assign(actor, { name: "Bloodstone Shard", look: "bloodstone-shard", role: "friend" });
      else if (actor.kind === "gadget" && !actor.look && actor.maxHealth <= HELPER_HEALTH) actor.look = "hidden";
      for (const { start, end } of timesWith(actor, PRESSURE_BLAST.target)) shapes.push(area({ start, end, size: [PRESSURE_BLAST.radius], color: WARNING, isGrowing: true, opacity: 0.12, anchor: actor.id }));
      for (const { start, end } of timesWith(actor, PRESSURE_BLAST.bubble)) shapes.push(area({ start, end, size: [BUBBLE_RADIUS], color: "#8fd8ff", style: "dome", anchor: actor.id }));
      for (const { start, end } of timesWith(actor, SHARD_CARRIER.buff)) (actor.marks ??= []).push({ start, end, color: SHARD_CARRIER.color, symbol: "shard" });
      for (const { start, end } of timesWith(actor, SULFURIC_TARGET.buff)) shapes.push(area({ start, end, size: [SULFURIC_TARGET.radius], color: SULFUR, isGrowing: true, anchor: actor.id }));
      for (const { skill, start, end } of actor.casts) {
        if (skill === Skill.FullSteam) {
          shapes.push(area({ start, end: Math.min(end, start + 2000), kind: "rectangle", size: [650, 260], color: WARNING, isGrowing: true, anchor: actor.id, ahead: 325, rotation: "facing" }));
          if (end > start + 2000) shapes.push(area({ start: start + 2000, end: Math.min(end, start + 2900), size: [270], color: HEAT, opacity: 0.6, anchor: actor.id }));
        } else if (Skill.RockSmash.includes(skill)) shapes.push(area({ start, end, kind: "pie", size: [350, 90], color: WARNING, isGrowing: true, anchor: actor.id, rotation: "facing" }));
        else if (skill === Skill.BlastBack) shapes.push(area({ start, end, size: [170], color: WARNING, isGrowing: true, anchor: actor.id }));
      }
    }

    if (boss) {
      const life = { start: boss.start, end: Math.min(boss.end, replayEnd), anchor: boss.id };
      shapes.push(area({ ...life, size: [SPRING], color: "#2f7ab0", style: "spring" }), area({ ...life, size: [AURA], color: "#ff2a1a", isOutline: true }));
      boss.leaps = findLeaps(boss);
    }

    for (const { agent, point } of findGadgets(events, ({ agent, history }) => agent.hitboxWidth < 2 && history.maxHealth === GEYSER_HEALTH[0])) {
      shapes.push(area({ start: agent.start - events.origin, end: agent.end - events.origin, size: [WHIRLPOOL], color: "#5aa8b8", style: "water", point }));
    }

    /* those of the landings of Ura and of new sulfuric geysers have no scale */
    const impacts = events.effects.filter(({ guid, scale }) => guid === Effect.Impact && scale === undefined);
    for (const { start } of boss?.casts.filter(({ skill }) => skill === Skill.Propel) ?? []) {
      const landing = impacts.find(({ time }) => time > start + 2000 && time < start + 5000);
      if (landing) shapes.push(area({ start, end: landing.time, size: [PROPEL.radius], color: WARNING, isGrowing: true, point: landing.point }));
    }

    for (const { guid, time, end, point, rotation, scale = 1, source, anchor } of events.effects) {
      const place = anchor ? { anchor: actorOf(anchor)?.id ?? -1 } : { point };
      const own = AREAS[guid];
      if (own) {
        const { seconds, radius, perScale = 0, color = WARNING, ...look } = own;
        shapes.push(area({ start: time, end: seconds ? time + seconds * 1000 : Math.max(end, time + 500), size: [radius ?? perScale * scale], color, ...look, ...place }));
      }
      if (guid === Effect.SteamPrisonGround) {
        const last = end > time ? Math.min(end, time + PRISON.duration) : time + PRISON.duration;
        fixtures.push({ kind: "stone-ring", ...standing(point), states: { times: [time, last], names: ["on", "off"] }, radius: (PRISON.inner + PRISON.outer) / 2 });
        shapes.push(area({ start: time, end: last, kind: "doughnut", size: [PRISON.inner, PRISON.outer], color: "#8a6848", opacity: 0.6, point, isOnlyOnMap: true }));
      }
      const water = SPLASHES[guid];
      if (water) splash(time, water.seconds, point, water.radius ?? water.perScale! * scale, water.color);

      /* Without a scale it is a landing or a new geyser, where the game throws up no water */
      if (guid === Effect.Impact && scale < 1) {
        const radius = isHard ? 350 : 200;
        splash(time, 2, point, radius, WATER);
        shapes.push(area({ start: time, end: time + 1500, size: [radius], color: WATER, style: "water", point }));
      } else if (guid === Effect.Slam) {
        const radius = isHard ? 300 : 160;
        splash(time, 1.3, point, radius * 0.8, WATER);
        shapes.push(area({ start: time, end: time + 900, size: [radius], color: HEAT, opacity: 0.6, point }));
      } else if (guid === Effect.SlamCone) {
        const facing = boss ? facingAt(boss.facing, time, rotation) : rotation;
        shapes.push(area({ start: time, end: time + 2000, kind: "pie", size: [1000, 60], color: WARNING, isGrowing: true, point, rotation: facing }));
      } else if (guid === Effect.ToxicField) {
        /* one in each second, and only its edge, as they cover each other and most of the arena */
        shapes.push(area({ start: time, end: time + 1000, size: [TOXIC_RADIUS * scale], color: TOXIC, isOutline: true, point }));
      } else if (guid === Effect.Shockwave) {
        splash(time, 2.4, point, SULFURIC_TARGET.radius, SULFUR);
        shapes.push(area({ start: time, end: Math.max(end, time + 8000), kind: "doughnut", size: [SHOCKWAVE.radius - SHOCKWAVE.width, SHOCKWAVE.radius], startRadius: SHOCKWAVE.width, color: "#9fe8e4", style: "water", point }));
      } else if (guid === Effect.Grinder) {
        shapes.push(area({ start: time, end, size: [100 * scale], color: HEAT, style: "lava", point }));
      } else if (guid === Effect.GrinderIndicator) {
        const grinder = events.effects.find((other) => other.guid === Effect.Grinder && other.time > time && other.time < time + 2500 && Math.hypot(other.point[0] - point[0], other.point[1] - point[1]) < 60);
        shapes.push(area({ start: time, end, size: [100 * (grinder?.scale ?? 3)], color: WARNING, isGrowing: true, point }));
      } else if (guid === Effect.StoneSlam) {
        const thrower = actorOf(source);
        shapes.push(area({ start: time, end, kind: "pie", size: [100 * scale, 90], color: WARNING, isGrowing: true, point, rotation: thrower ? facingAt(thrower.facing, time, rotation) : rotation }));
      }
    }
  },
};
