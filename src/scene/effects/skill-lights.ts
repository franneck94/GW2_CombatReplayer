/* Decides which lights are there at a moment. */
import { Color, Vector3 } from "three";
import { HitKind, type Actor, type Missile, type Replay } from "../../replay/model.ts";
import { indexAt } from "../../replay/tracks.ts";
import { METERS, toScene } from "../space.ts";
import type { Lights } from "./glow.ts";
import type { Orbs } from "./orbs.ts";

const HIT_DURATION = 220;
const MAX_SPARK_DURATION = 6000;
const TAIL_SECONDS = 0.09;
const ORB_FADE = 200;

const COLORS: Record<string, string> = {
  Guardian: "#6fc6ff", Warrior: "#ffc04a", Engineer: "#ffa24a", Ranger: "#86ff7a", Thief: "#ff8aa4",
  Elementalist: "#ff7a4a", Mesmer: "#c77dff", Necromancer: "#5cff9a", Revenant: "#ff6a5a",
};
const ENEMY = new Color("#ff4a2c");
const NEUTRAL = new Color("#ffe2b0");

/** The same number from 0 to 1 for the same input, for places that look random */
export function scatter(seed: number): number {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export interface ActorPlace {
  /** On the ground, in the scene */
  position: Vector3;
  facing: number;
  /** In meters */
  height: number;
  isVisible: boolean;
}

export class SkillLights {
  private readonly missileTimes: Int32Array;
  private readonly longestFlight: number;
  private readonly colors: Color[];
  private readonly missileColors: (Color | undefined)[];
  private readonly point = new Vector3();
  private readonly end = new Vector3();
  private readonly before = new Vector3();

  constructor(
    private readonly replay: Replay,
    private readonly lights: Lights,
    private readonly orbs: Orbs,
    private readonly placeOf: (actor: number) => ActorPlace | undefined,
    private readonly isWanted: (actor: number) => boolean,
    /** How far the ground below an effect moved down since then, in meters */
    private readonly sinkAt: (point: [number, number, number], start: number, time: number) => number,
  ) {
    this.missileTimes = Int32Array.from(replay.missiles, (missile) => missile.start);
    this.longestFlight = replay.missiles.reduce((longest, { start, end }) => Math.max(longest, end - start), 0);
    this.missileColors = replay.missiles.map(({ color }) => (color ? new Color(color) : undefined));
    this.colors = replay.actors.map((actor) => this.colorOfActor(actor));
  }

  private colorOfActor(actor: Actor): Color {
    const owner = actor.master >= 0 ? this.replay.actors[actor.master] : actor;
    if (owner.kind === "player") return new Color(COLORS[owner.profession] ?? "#ffffff");
    return actor.side === "enemy" ? ENEMY : NEUTRAL;
  }

  private colorOf(actor: number): Color {
    return this.colors[actor] ?? NEUTRAL;
  }

  update(time: number): void {
    this.lights.begin();
    this.orbs.begin(time);
    this.addSparks(time);
    this.addHits(time);
    this.addMissiles(time);
    this.lights.end();
    this.orbs.end();
  }

  private addSparks(time: number): void {
    const { times, ends, sources, anchors, points } = this.replay.sparks;
    for (let index = indexAt(times, time); index >= 0 && times[index] > time - MAX_SPARK_DURATION; index--) {
      if (time > ends[index] || !this.isWanted(sources[index])) continue;
      const age = (time - times[index]) / Math.max(1, ends[index] - times[index]);
      const isAnchored = anchors[index] >= 0;
      if (isAnchored) {
        const place = this.placeOf(anchors[index]);
        if (!place?.isVisible) continue;
        this.point.copy(place.position);
        this.point.y += place.height * (0.35 + scatter(index) * 0.45);
        this.point.x += (scatter(index + 0.3) - 0.5) * place.height * 0.35;
        this.point.z += (scatter(index + 0.6) - 0.5) * place.height * 0.35;
      } else {
        const [x, y, z] = [points[index * 3], points[index * 3 + 1], points[index * 3 + 2]];
        this.point.set(x * METERS, -z * METERS + 0.25 - this.sinkAt([x, y, z], times[index], time), -y * METERS);
      }
      /* bright at the start, then it slowly fades */
      const strength = Math.min(1, age * 12) * (1 - age) ** 1.6;
      const radius = (isAnchored ? 0.28 : 0.75) + scatter(index + 0.1) * 0.35;
      this.lights.add(this.point, radius * (0.7 + age * 0.6), this.colorOf(sources[index]), strength * (isAnchored ? 0.2 : 0.42), isAnchored ? 0.15 : 0.6);
    }
  }

  private addHits(time: number): void {
    const { times, sources, targets, kinds, amounts } = this.replay.hits;
    for (let index = indexAt(times, time); index >= 0 && times[index] > time - HIT_DURATION; index--) {
      if (kinds[index] > HitKind.Glancing || amounts[index] === 0 || !this.isWanted(sources[index])) continue;
      const place = this.placeOf(targets[index]);
      const source = this.placeOf(sources[index]);
      if (!place?.isVisible) continue;
      const age = (time - times[index]) / HIT_DURATION;
      /* on the side of the attacker */
      const width = place.height * 0.22;
      const angle = source ? Math.atan2(source.position.z - place.position.z, source.position.x - place.position.x) : scatter(index) * Math.PI * 2;
      const turned = angle + (scatter(index + 0.7) - 0.5) * 1.4;
      this.point.set(place.position.x + Math.cos(turned) * width, place.position.y + Math.min(place.height * 0.75, 0.7 + scatter(index + 0.2) * 1.5), place.position.z + Math.sin(turned) * width);
      const isCritical = kinds[index] === HitKind.Critical;
      this.lights.add(this.point, (isCritical ? 0.55 : 0.36) * (0.5 + age), this.colorOf(sources[index]), (1 - age) * (isCritical ? 0.75 : 0.5));
    }
  }

  private addMissiles(time: number): void {
    const { missiles } = this.replay;
    for (let index = indexAt(this.missileTimes, time); index >= 0 && this.missileTimes[index] > time - this.longestFlight; index--) {
      const missile = missiles[index];
      if (time > missile.end || !this.isWanted(missile.source)) continue;
      this.placeMissile(missile, time, this.point);
      if (missile.look) {
        this.orbs.add(this.point, missile.look, Math.min(1, (time - missile.start) / ORB_FADE, (missile.end - time) / ORB_FADE));
        continue;
      }
      const color = this.missileColors[index] ?? this.colorOf(missile.source);
      this.placeMissile(missile, time - TAIL_SECONDS * 1000, this.before);
      const isEnemy = this.replay.actors[missile.source]?.side === "enemy";
      this.lights.add(this.point, isEnemy ? 0.34 : 0.17, color, isEnemy ? 1 : 0.85, 1, this.before.sub(this.point));
    }
  }

  private placeMissile(missile: Missile, time: number, result: Vector3): void {
    const progress = Math.max(0, Math.min(1, (time - missile.start) / (missile.end - missile.start)));
    toScene(missile.from, result);
    const target = missile.target >= 0 ? this.placeOf(missile.target) : undefined;
    if (missile.hovers && target?.isVisible) {
      result.copy(target.position).y += missile.hovers * METERS;
      return;
    }
    if (target?.isVisible) this.end.copy(target.position).y += Math.min(2.2, target.height * 0.55);
    else toScene(missile.to, this.end);
    const arc = Math.sin(progress * Math.PI) * result.distanceTo(this.end) * (missile.look ? 0 : 0.045);
    result.lerp(this.end, progress).y += arc;
  }
}
