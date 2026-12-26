/* The rock high above the platform of the Soulless Horror, where everybody waits before the fight. On its edge are two plates of light for the tanks. */
import { Group, Matrix4, Mesh, MeshStandardMaterial, Vector3, type Texture } from "three";
import { crag, join, ring, rod, soften } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { toScene } from "../space.ts";
import type { Parts } from "./fixtures/parts.ts";
import { clearView } from "./scenery/tools.ts";
import { buildStream } from "./streams.ts";

/** In the game */
const PLATES = [{ point: [-12_859, 471, -1628], color: 0xff2f3a }, { point: [-12_733, 170, -1605], color: 0x46ff3a }] as const;
const TOP = [-13_560, 420, -1612] as const;

export function buildLedge(center: Vector3, detail: Texture): Parts {
  const object = new Group();
  const pale = clearView(addRelief(new MeshStandardMaterial({ color: 0x9aa5a8, roughness: 1 }), { contrast: 0.9, depth: 1.4, layers: { color: 0x5c6a70, size: 2.4 }, grain: [1, 0.35, 1] }), center);
  const top = toScene([...TOP]);
  const rock = (width: number, height: number, depth: number, seed: number, x: number, y: number, z: number) => crag(width, height, depth, seed, 15, 14).translate(x, y - height * 0.42, z);
  const stone = new Mesh(soften(join(rock(46, 40, 34, 3, 0, 0, 0), rock(38, 46, 40, 5, -26, 1, 14), rock(34, 38, 36, 8, -22, 0, -20), rock(20, 32, 18, 12, 10, -7, 12), rock(18, 30, 20, 21, 9, -9, -13))), pale);
  stone.position.copy(top);
  stone.receiveShadow = true;
  object.add(stone);
  const iron = addRelief(new MeshStandardMaterial({ color: 0x14181a, roughness: 0.6, metalness: 0.4 }), { contrast: 0.5 });
  const streams = PLATES.map(({ point, color }) => {
    const place = toScene([...point]);
    const plate = new Mesh(join(rod(1.55, 1.7, 0.45, 20), ring(1.5, 0.14).rotateX(Math.PI / 2).translate(0, 0.24, 0)), iron);
    plate.position.copy(place).y += 0.15;
    const planes = [0, 1, 2].map((side) => new Matrix4().makeRotationY((side * Math.PI) / 3).scale(new Vector3(2.7, 4.4, 1)).setPosition(place.x, place.y + 0.3, place.z));
    const stream = buildStream("energy", color, planes, detail);
    object.add(plate, stream.mesh);
    return stream;
  });
  return { object, update: (time) => streams.forEach((stream) => stream.update(time / 1000)) };
}
