/* What is left of a town that was shot to pieces: frames of burnt houses, gates of stone, broken lamp posts, and fires between them */
import { Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { boulder, box, join, rod, tube } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { masonry } from "./ruins.ts";
import { clearView, UP } from "./tools.ts";

type Place = [x: number, y: number, size: number];

/** Places of the game with a size, which is the height in meters for posts and fires */
export interface Wreckage {
  kind: "wreckage";
  wood: number;
  stone: number;
  roof: number;
  fire: number;
  houses: Place[];
  gates: Place[];
  posts: Place[];
  fires: Place[];
}

type Random = () => number;

/** The ribs of the roof still stand on one side, and beams lie everywhere. */
function house(random: Random): { wood: BufferGeometry; stone: BufferGeometry; roof: BufferGeometry } {
  const either = (reach: number) => (random() - 0.5) * reach;
  const ribs = Array.from({ length: 6 }, (_, index) => {
    const [x, high] = [-6.5 + index * 2.6, 6 + random() * 5 - Math.abs(index - 2) * 0.6];
    return tube([[x, 0, 3.6], [x, high * 0.55, 4.1], [x + either(0.6), high, 2 + random() * 1.4], ...(index < 4 ? [[x, high + 1.6, 0] as [number, number, number]] : [])], index < 4 ? [0.3, 0.28, 0.24, 0.18] : [0.3, 0.28, 0.2], 5);
  });
  const beams = Array.from({ length: 26 }, () => box(0.28 + random() * 0.24, 3 + random() * 6, 0.3).rotateZ(either(2.6)).rotateX(either(1.6)).rotateY(random() * 6).translate(either(14), 0.8 + random() * 3.6, either(8)));
  const rails = [2.4, 4.6, 6.4].map((y) => box(12 - y * 0.6, 0.3, 0.3).rotateZ(either(0.14)).translate(-0.8, y, 4));
  const boards = Array.from({ length: 16 }, (_, index) => box(0.7, 1.4 + random() * 3, 0.12).rotateZ(either(0.16)).translate(-6 + index * 0.78, 1.6, 4.2));
  const tiles = Array.from({ length: 5 }, (_, index) => box(2.3, 0.14, 2.6 + random() * 2).rotateX(0.75 + either(0.3)).rotateY(either(0.2)).translate(-5.6 + index * 2.4, 6.6 + either(1.6), 3));
  return { wood: join(...ribs, ...beams, ...rails, ...boards), stone: join(masonry(random, 13, 1, (part) => 1.8 + Math.sin(part * 5) * 0.8).translate(0, 0, 3.4), ...Array.from({ length: 9 }, (_, index) => boulder(1 + random() * 1.4, 0.8 + random(), 1 + random(), index).translate(either(16), 0.2, either(10)))), roof: join(...tiles) };
}

/** Two thick pillars with an arch and a flat top, half of it broken away */
function gate(random: Random): BufferGeometry {
  const pillar = () => join(box(2.8, 1.2, 2.8).translate(0, 0.6, 0), box(2, 9, 2).translate(0, 5.6, 0), box(2.7, 0.7, 2.7).translate(0, 10.3, 0));
  const stones = Array.from({ length: 13 }, (_, index) => {
    const angle = ((index + 0.5) / 13) * Math.PI;
    return box(1.1, 1.45, 1.8).rotateZ(angle).translate(Math.cos(angle) * 4.4, 10.4 + Math.sin(angle) * 4, 0);
  });
  return join(pillar().translate(-5, 0, 0), pillar().translate(5, 0, 0), ...stones, masonry(random, 14, 2, (part) => 2.4 - part * 1.4).translate(0, 14.7, 0), ...Array.from({ length: 6 }, (_, index) => boulder(1.4, 1.1, 1.3, index + 20).translate((random() - 0.5) * 15, 0.3, 2 + random() * 3)));
}

const post = (height: number) => join(box(2.2, 0.9, 2.2).translate(0, 0.45, 0), rod(0.62, 0.42, height, 9).translate(0, height / 2, 0), rod(0.75, 0.75, 0.4, 9).translate(0, height * 0.72, 0), rod(0.2, 0.08, 1.6, 5).rotateZ(0.3).translate(0.1, height + 0.6, 0));

export function buildWreckage({ wood, stone, roof, fire, houses, gates, posts, fires }: Wreckage, site: Site, detail: Texture): Parts {
  const random = createRandom(467);
  const piles: Record<"wood" | "stone" | "roof", BufferGeometry[]> = { wood: [], stone: [], roof: [] };
  /** Around the middle, with the front to it */
  const place = (geometry: BufferGeometry, [x, y, size]: Place, turn: number) => {
    const [sceneX, sceneZ] = [x * METERS, -y * METERS];
    return geometry.scale(size, size, size).rotateY(Math.atan2(site.center.x - sceneX, site.center.z - sceneZ) + turn).translate(sceneX - site.center.x, site.groundAt(sceneX, sceneZ) - site.floor - 0.1, sceneZ - site.center.z);
  };
  for (const own of houses) {
    const [parts, turn] = [house(random), Math.PI + (random() - 0.5) * 1.2];
    for (const key of ["wood", "stone", "roof"] as const) piles[key].push(place(parts[key], own, turn));
  }
  for (const own of gates) piles.stone.push(place(gate(random), own, 0.25));
  for (const [x, y, high] of posts) piles.stone.push(place(post(high), [x, y, 1], 0));
  const looks = { wood: { color: wood, contrast: 1 }, stone: { color: stone, contrast: 0.9 }, roof: { color: roof, contrast: 0.8 } };
  const flames = buildStream("blaze", fire, fires.flatMap(([x, y, size]) => [0, Math.PI / 2].map((turn) => new Matrix4().compose(new Vector3(x * METERS, site.groundAt(x * METERS, -y * METERS) - 0.2, -y * METERS), new Quaternion().setFromAxisAngle(UP, turn), new Vector3(size, size * 1.5, 1)))), detail);
  const meshes = (["wood", "stone", "roof"] as const).map((key) => {
    const mesh = new Mesh(join(...piles[key]), clearView(addRelief(new MeshStandardMaterial({ color: looks[key].color, roughness: 0.95 }), { contrast: looks[key].contrast }), site.view));
    mesh.position.copy(site.center);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  });
  return { object: new Group().add(...meshes, flames.mesh), update: (time) => flames.update(time / 1000) };
}
