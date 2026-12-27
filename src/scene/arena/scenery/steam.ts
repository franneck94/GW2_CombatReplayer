/* Puffs of steam that rise from vents in the ground and fade */
import { CanvasTexture, Group, Sprite, SpriteMaterial, type Vector3 } from "three";
import type { Parts } from "../fixtures/parts.ts";

/** Where the steam comes out, and how large it is: 1 rises about 13 meters */
export interface Vent {
  at: Vector3;
  size: number;
  color?: number;
}

const PUFFS = 22;

export function buildSteam(vents: Vent[]): Parts {
  const canvas = new OffscreenCanvas(64, 64);
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 31);
  gradient.addColorStop(0, "rgba(255,255,255,0.9)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const map = new CanvasTexture(canvas);
  const object = new Group();
  const clouds = vents.map(({ at, size, color = 0xf2f0e8 }) => {
    const puffs = Array.from({ length: PUFFS }, () => new Sprite(new SpriteMaterial({ map, color, transparent: true, depthWrite: false })));
    const cloud = new Group();
    cloud.position.copy(at);
    cloud.scale.setScalar(size);
    cloud.add(...puffs);
    object.add(cloud);
    return puffs;
  });
  /* the time is in milliseconds */
  const update = (time: number) => clouds.forEach((puffs, vent) => puffs.forEach((puff, index) => {
    const age = (time / 3200 + index / PUFFS + vent * 0.37) % 1;
    puff.position.set(Math.sin(index * 7.3 + vent) * age * 0.9 + age * age * 1.5, age * 13, Math.cos(index * 4.1 + vent) * age * 0.9);
    puff.scale.setScalar(1 + age * 4);
    puff.material.opacity = 0.75 * (1 - age) * Math.min(1, age * 12);
  }));
  update(0);
  return { object, update };
}
