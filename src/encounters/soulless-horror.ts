/* Hall of Chains: Soulless Horror. Most of its attacks have no size in Elite Insights, so they are measured from the hits. */
import { HitKind, type Actor, type GroundShape, type Replay } from "../replay/model.ts";
import { facingAt, positionAt } from "../replay/tracks.ts";
import { area, findGadgets, isNear, timesWith, toFixture } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

/** The floor consists of rings, and the outer ones fall into the abyss one after another. */
const CENTER: [number, number, number] = [-10613, 854, -817];
const RING_HEIGHT = -717;
const MIN_RING_SIZE = 1400;
/** Without the thorns around it */
const FLOOR_RADIUS = 1521;

const HORROR = 19767;
const SCYTHE = 19396;
const WALL = 19474;
const TORMENTED_DEAD = 19422;

const CORRUPT_THE_LIVING = 48327;
const SLICE = 48642;
const QUAD_SLASH = 48363;
const SECOND_QUAD_SLASH = 47915;
const DEATH_BLOOM = 48500;
const HOWLING_DEATH = 48662;
const FIXATED = 47434;

const Effect = {
  /** Its scale is the radius of the part that falls, in units of 500 inches. */
  RingWarning: "81D9B5CF358A4345ACFB62795F331BA4",
  Fingers: "A280FBCEC1F7A04B932D95944B415564",
  LargeFingers: "72210A855FEE9C4AA45898AFB4AAFFA0",
  VortexWarning: "D59706A7A655A14FA4B4B5BB57B136FC",
  QuadSlash: "22A20548C915D94C96BC6A975EF5A1B8",
  DeathBloom: "D580371A7A2E2A4D8824B41B77914C93",
  RiftWarning: "F4BE38BE9BC8DA46B07B4DFF05105799",
};

const WARNING = "#ff7a1c";
const BLOOD = "#e8141e";
const COLD = "#bfe4ff";
/** How long the moment of a hit can be seen */
const FLASH = 450;

/** Bony fingers reach out of the ground a second after the warning. This is their radius at the scale 1. */
const FINGERS = { delay: 1000, radius: 120, duration: 700 };
/** First the inner circle is hit and then the ring around it. */
const VORTEX = { inner: 380, outer: 760, first: 2500, second: 3500 };
const SLASH = { angle: 30, hit: 2036, bloomHit: 2520 };
const SPIN = { warning: 1300, radius: 360 };
const SWING = { hit: 1000, radius: 300, angle: 100 };
const RING_FALLS = 2000;
const RIFT = { delay: 3000, radius: 400 };
const SCYTHE_RADIUS = 100;
/** The burning wall, in the direction in which it moves and across it */
const WALL_SIZE = [240, 640];
const QUARTER = Math.PI / 2;

/** How far it is from a place to the edge of a round floor */
function wayToEdge([x, y]: number[], angle: number, radius: number): number {
  const [east, north] = [x - CENTER[0], y - CENTER[1]];
  const along = east * Math.cos(angle) + north * Math.sin(angle);
  return -along + Math.sqrt(Math.max(0, along ** 2 + radius ** 2 - east ** 2 - north ** 2));
}

/** The size of the floor at a time, as its rings fall */
function floorRadius({ fixtures }: Replay): (time: number) => number {
  const rings = fixtures.filter(({ kind }) => kind === "ring").sort((a, b) => b.radius! - a.radius!);
  const falls = rings.map(({ states }) => states.times[states.names.indexOf("off")] ?? Infinity);
  return (time) => {
    const gone = falls.filter((fall) => fall <= time).length;
    return gone === 0 ? FLOOR_RADIUS : (rings[gone]?.radius ?? FLOOR_RADIUS);
  };
}

function attacksOf(horror: Actor, radiusOf: (time: number) => number, directionOf: (time: number) => number | undefined): GroundShape[] {
  const shapes: GroundShape[] = [];
  const place = { x: 0, y: 0, z: 0 };
  for (const { skill, start, end } of horror.casts) {
    if (!positionAt(horror.path, start + 500, place)) continue;
    const point: [number, number, number] = [place.x, place.y, place.z];
    const facing = facingAt(horror.facing, start + SWING.hit, 0);
    /* a warning, and the moment when it hits */
    const attack = (shape: Partial<GroundShape> & Pick<GroundShape, "size">, from: number, hit: number, color = WARNING, style?: GroundShape["style"]) => {
      shapes.push(area({ point, isGrowing: true, opacity: 0.42, ...shape, start: from, end: hit, color: WARNING }));
      shapes.push(area({ point, opacity: 0.95, ...shape, start: hit, end: hit + FLASH, color, style }));
    };
    const slashes = (count: number, hit: number, offset: number) => {
      /* the effects know the direction better than the boss, who may still turn */
      const first = directionOf(hit) ?? facingAt(horror.facing, start + 500, 0) + offset;
      for (let index = 0; index < count; index++) {
        const rotation = first + (index / count) * Math.PI * 2;
        attack({ kind: "pie", size: [wayToEdge(point, rotation, radiusOf(hit)), SLASH.angle], rotation }, start, hit, COLD);
      }
    };
    switch (skill) {
      case SLICE:
        if (end > start + SWING.hit) shapes.push(area({ kind: "pie", size: [SWING.radius, SWING.angle], point, rotation: facing, start: start + SWING.hit, end: start + SWING.hit + FLASH, color: BLOOD, opacity: 0.7 }));
        break;
      case CORRUPT_THE_LIVING:
        attack({ size: [SPIN.radius] }, start, start + SPIN.warning, "#8ad43a", "energy");
        break;
      case QUAD_SLASH:
        slashes(4, start + SLASH.hit, 0);
        break;
      case SECOND_QUAD_SLASH:
        slashes(4, start + SLASH.hit, Math.PI / 4);
        break;
      case DEATH_BLOOM:
        slashes(8, start + SLASH.bloomHit, 0);
        break;
      case HOWLING_DEATH:
        shapes.push(area({ size: [150], anchor: horror.id, start, end, color: COLD, opacity: 0.6, style: "storm" }));
        break;
    }
  }
  return shapes;
}

export const soullessHorror: EncounterModule = {
  /* where one of the undead died */
  looks: { SoullessHorrorSoulRift: { style: "dome", color: "#ff1420", opacity: 0.4 } },

  adjust({ events, replay }) {
    const rings = findGadgets(events, ({ agent, point }) => agent.hitboxWidth > MIN_RING_SIZE && isNear(point, CENTER, 30) && Math.abs(point[2] - RING_HEIGHT) < 30);
    replay.fixtures.push(...rings.map((ring) => toFixture("ring", ring, { radius: ring.agent.hitboxWidth / 2 })));

    const effects = (...guids: string[]) => events.effects.filter(({ guid }) => guids.includes(guid));
    const slashes = effects(Effect.QuadSlash, Effect.DeathBloom);
    const directionOf = (hit: number) => {
      const effect = slashes.find(({ time, guid }) => Math.abs(time - (guid === Effect.DeathBloom ? hit - SLASH.bloomHit : hit)) < 250);
      return effect && effect.rotation + QUARTER;
    };
    const horror = replay.actors.find(({ speciesId }) => speciesId === HORROR);
    if (horror) replay.shapes.push(...attacksOf(horror, floorRadius(replay), directionOf));

    for (const { time, point } of effects(Effect.VortexWarning)) {
      const [hit, last] = [time + VORTEX.first, time + VORTEX.second];
      const ring = { kind: "doughnut" as const, size: [VORTEX.inner, VORTEX.outer], point };
      replay.shapes.push(
        area({ size: [VORTEX.inner], point, start: time, end: hit, color: BLOOD, opacity: 0.6, isGrowing: true }),
        area({ size: [VORTEX.inner], point, start: hit, end: hit + FLASH, color: "#ff5a2a", opacity: 0.9, style: "fire" }),
        area({ ...ring, start: time, end: last, color: WARNING, opacity: 0.3, isGrowing: true }),
        area({ ...ring, start: last, end: last + FLASH, color: COLD, opacity: 0.95, style: "energy" }),
      );
    }
    for (const { time, point, scale = 0.6 } of effects(Effect.Fingers, Effect.LargeFingers)) {
      const size = [FINGERS.radius * scale];
      const hit = time + FINGERS.delay;
      replay.shapes.push(area({ size, point, start: time, end: hit, color: WARNING, opacity: 0.35, isGrowing: true }), area({ size, point, start: hit, end: hit + FINGERS.duration, color: "#ff3a2a", opacity: 0.8, style: "hands" }));
    }
    const radii = [...rings.map(({ agent }) => agent.hitboxWidth / 2)].sort((a, b) => b - a);
    effects(Effect.RingWarning).forEach(({ time, point }, index) => {
      if (radii[index + 1]) replay.shapes.push(area({ kind: "doughnut", size: [radii[index + 1], index === 0 ? FLOOR_RADIUS : radii[index]], point, start: time, end: time + RING_FALLS, color: WARNING, opacity: 0.75, isGrowing: true }));
    });
    for (const { time, point } of effects(Effect.RiftWarning)) replay.shapes.push(area({ size: [RIFT.radius], point, start: time, end: time + RIFT.delay, color: BLOOD, opacity: 0.45, isGrowing: true }));

    for (const actor of replay.actors) {
      const own = { anchor: actor.id, start: Math.max(0, actor.start), end: actor.end };
      if (actor.speciesId === SCYTHE) replay.shapes.push(area({ ...own, size: [SCYTHE_RADIUS], color: BLOOD, opacity: 0.55 }));
      if (actor.speciesId === WALL) replay.shapes.push(area({ ...own, kind: "rectangle", size: WALL_SIZE, rotation: wayOf(actor), color: "#ff6a1a", opacity: 0.4 }));
      if (actor.kind === "player") for (const span of timesWith(actor, FIXATED)) replay.shapes.push(area({ ...span, size: [70], anchor: actor.id, color: "#e03cff", opacity: 0.5 }));
    }
    markBlows(replay);
  },
};

/** The direction in which a wall crosses the arena */
function wayOf({ path: { points } }: Actor): number {
  const last = points.length - 3;
  return Math.atan2(points[last + 1] - points[1], points[last] - points[0]);
}

/** The fists of the undead throw players away. */
function markBlows({ actors, hits, shapes }: Replay): void {
  const place = { x: 0, y: 0, z: 0 };
  hits.times.forEach((time, index) => {
    const source = actors[hits.sources[index]];
    if (source?.speciesId !== TORMENTED_DEAD || hits.kinds[index] === HitKind.Miss || !positionAt(source.path, time, place)) return;
    shapes.push(area({ kind: "pie", size: [180, 110], point: [place.x, place.y, place.z], rotation: facingAt(source.facing, time, 0), start: time, end: time + 300, color: BLOOD, opacity: 0.5 }));
  });
}
