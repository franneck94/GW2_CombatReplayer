/* Bodies that fly through the air: the giant sword of a player, heaps of gold and walls of it. All of it follows from the time alone, so that it can be watched backwards and while paused. */
import { CylinderGeometry, DynamicDrawUsage, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import type { Thrown } from "../../replay/model.ts";
import { indexAt } from "../../replay/tracks.ts";
import { greatsword } from "../actors/bosses/conjured.ts";
import { METERS, toScene } from "../space.ts";
import { Breaths } from "./breath.ts";

const MAX_COINS = 2400;
/** As many swords as can be seen at the same time */
const SWORDS = 10;
/** In meters */
const COIN = 0.42;
/** Of the sword, from 2.05 of its own size */
const SWORD_SCALE = 5.4;
/** How high the sword rises above the player before it is thrown, in meters */
const HOVER = 8;
const THROW_TIME = 320;

const random = (seed: number, part: number) => { const value = Math.sin(seed * 12.9898 + part * 78.233) * 43758.5453; return value - Math.floor(value); };
const smoothly = (part: number) => { const t = Math.min(1, Math.max(0, part)); return t * t * (3 - 2 * t); };

export class ThrownThings {
  readonly group = new Group();
  private readonly times: Int32Array;
  /** The longest one, so that older ones do not have to be looked at */
  private readonly maxDuration: number;
  private readonly coins: InstancedMesh;
  private readonly breaths = new Breaths();
  private readonly swords: { object: Group; materials: MeshStandardMaterial[] }[] = [];
  private coinCount = 0;
  private readonly matrix = new Matrix4();
  private readonly quaternion = new Quaternion();
  private readonly euler = new Euler();
  private readonly size = new Vector3();
  private readonly place = new Vector3();
  private readonly ends = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];

  constructor(private readonly list: Thrown[]) {
    this.times = Int32Array.from(list, (thrown) => thrown.start);
    this.maxDuration = list.reduce((longest, thrown) => Math.max(longest, thrown.end - thrown.start), 0);
    const gold = new MeshStandardMaterial({ color: 0xffc23a, metalness: 0.7, roughness: 0.28, emissive: 0x7a4600, emissiveIntensity: 0.9 });
    this.coins = new InstancedMesh(new CylinderGeometry(1, 1, 0.24, 9), gold, MAX_COINS);
    this.coins.instanceMatrix.setUsage(DynamicDrawUsage);
    this.coins.frustumCulled = false;
    this.coins.count = 0;
    this.group.add(this.coins, this.breaths.mesh);
    if (list.some((thrown) => thrown.kind === "sword")) this.buildSwords();
  }

  private buildSwords(): void {
    for (let index = 0; index < SWORDS; index++) {
      const object = new Group();
      const materials: MeshStandardMaterial[] = [];
      for (const [material, ...geometries] of greatsword()) {
        material.transparent = true;
        materials.push(material);
        for (const geometry of geometries) object.add(new Mesh(geometry, material));
      }
      object.scale.setScalar(SWORD_SCALE);
      object.visible = false;
      this.swords.push({ object, materials });
      this.group.add(object);
    }
  }

  update(time: number, isWanted: (actor: number) => boolean): void {
    this.coinCount = 0;
    let swords = 0;
    this.breaths.clear();
    for (let index = indexAt(this.times, time); index >= 0 && this.times[index] >= time - this.maxDuration; index--) {
      const thrown = this.list[index];
      if (time >= thrown.end || (thrown.source >= 0 && !isWanted(thrown.source))) continue;
      if (thrown.kind === "coins") this.addHeap(thrown, index, time);
      else if (thrown.kind === "coin-wall") this.addWall(thrown, time);
      else if (thrown.kind === "breath") this.breaths.add(thrown, time);
      else if (swords < this.swords.length) this.placeSword(this.swords[swords++], thrown, time);
    }
    for (let index = swords; index < this.swords.length; index++) this.swords[index].object.visible = false;
    this.coins.count = this.coinCount;
    this.coins.instanceMatrix.needsUpdate = true;
    this.breaths.done();
  }

  private addCoin(x: number, y: number, z: number, size: number, turnX: number, turnZ: number): void {
    if (this.coinCount >= MAX_COINS) return;
    this.quaternion.setFromEuler(this.euler.set(turnX, turnZ * 0.3, turnZ));
    this.coins.setMatrixAt(this.coinCount++, this.matrix.compose(this.place.set(x, y, z), this.quaternion, this.size.setScalar(size)));
  }

  /** Coins that leave one after the other, fly in an arc, or fall ever faster, and lie scattered for a moment */
  private addHeap({ start, hit, end, from, to, arc = 0, spread = 100, count = 60 }: Thrown, index: number, time: number): void {
    const [a, b] = this.ends;
    toScene(from, a);
    toScene(to, b);
    for (let coin = 0; coin < count; coin++) {
      const seed = index * 131 + coin;
      const leaves = start + random(seed, 1) * (hit - start) * 0.25;
      const arrives = hit + (random(seed, 2) - 0.6) * 260;
      if (time < leaves) continue;
      const part = Math.min(1, (time - leaves) / Math.max(1, arrives - leaves));
      const [angle, away] = [random(seed, 3) * Math.PI * 2, Math.sqrt(random(seed, 4)) * spread * METERS];
      const own = 0.6 + random(seed, 5) * 0.8;
      const spin = part < 1 ? (time / 1000) * (4 + random(seed, 6) * 9) + seed : 0;
      const height = a.y + (b.y - a.y) * (arc > 0 ? part : part * part) + arc * METERS * 4 * part * (1 - part) * own;
      this.addCoin(
        a.x + (b.x - a.x) * part + Math.cos(angle) * away * part,
        Math.max(Math.min(a.y, b.y) + 0.08 + random(seed, 7) * 0.3, height + (random(seed, 8) - 0.5) * (1 - part) * 4),
        a.z + (b.z - a.z) * part + Math.sin(angle) * away * part,
        COIN * (0.9 + random(seed, 9) * 1.1) * Math.min(1, (end - time) / 250),
        spin, spin * 0.7,
      );
    }
  }

  /** Coins that jump all along a line, which moves on. Each one keeps its place in it, so that the next part of the wall goes on with them. */
  private addWall({ start, end, from, to, wide, count = 320 }: Thrown, time: number): void {
    if (!wide) return;
    const [a, b, farA, farB] = this.ends;
    const part = Math.max(0, time - start) / Math.max(1, end - start);
    toScene(from, a).lerp(toScene(to, b), part);
    toScene(wide[0], farA).lerp(toScene(wide[1], farB), part);
    const [alongX, alongZ] = [farA.x - a.x, farA.z - a.z];
    const length = Math.hypot(alongX, alongZ) || 1;
    for (let coin = 0; coin < count; coin++) {
      const jump = (time / (420 + random(coin, 1) * 520) + random(coin, 2)) % 1;
      const along = Math.min(1.02, ((coin * 0.618034) % 1) + (random(coin, 3) - 0.5) * 0.06);
      const across = (random(coin, 4) - 0.5) * 3.2 + (jump - 0.5) * 1.6;
      const height = random(coin, 5) ** 1.6 * 6.5 * 4 * jump * (1 - jump);
      const spin = (time / 1000) * (5 + random(coin, 6) * 8) + coin;
      this.addCoin(a.x + alongX * along - (alongZ / length) * across, a.y + 0.12 + height, a.z + alongZ * along + (alongX / length) * across, COIN * (0.6 + random(coin, 7) * 0.9), height > 0.25 ? spin : 0, height > 0.25 ? spin * 0.6 : 0);
    }
  }

  /** It appears above the one who throws it, leans back and flies with its point ahead to where it strikes */
  private placeSword({ object, materials }: { object: Group; materials: MeshStandardMaterial[] }, { start, hit, end, from, to }: Thrown, time: number): void {
    const [a, b] = this.ends;
    toScene(from, a);
    toScene(to, b);
    const heading = Math.atan2(b.x - a.x, b.z - a.z);
    const appear = smoothly((time - start) / 260);
    const flight = Math.min(1, Math.max(0, (time - (hit - THROW_TIME)) / THROW_TIME)) ** 1.8;
    const lean = smoothly((time - start - 200) / Math.max(1, hit - THROW_TIME - start - 200));
    const ahead = -2.4 * lean;
    object.position.set(a.x + Math.sin(heading) * ahead, a.y + HOVER * (0.6 + 0.4 * appear), a.z + Math.cos(heading) * ahead).lerp(b, flight);
    /* from upright and leaning back to nearly flat, with the point down into what it hits */
    const pitch = -0.5 * lean + (Math.PI * 0.62 + 0.5 * lean) * flight;
    object.quaternion.setFromEuler(this.euler.set(pitch, heading, 0, "YXZ"));
    object.scale.setScalar(SWORD_SCALE * (0.35 + 0.65 * appear));
    object.visible = true;
    const opacity = Math.min(appear, (end - time) / 300);
    for (const material of materials) material.opacity = Math.max(0, opacity);
  }
}
