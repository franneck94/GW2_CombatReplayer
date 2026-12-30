/* A huge bridge of the charr, broken by the war: pylons of timber that lean over its end, with heads of old bronze, towers with wings behind them, and fires around it */
import { Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { ball, box, join, rod, tube } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { clearView, UP } from "./tools.ts";

type Place = [x: number, y: number, height: number];

/** All sizes are in inches of the game, and the heights are those above the floor. */
export interface WarBridge {
  kind: "war-bridge";
  wood: number;
  metal: number;
  fire: number;
  smoke: number;
  deck: { from: Place; to: Place; width: number };
  /** The top is that of the timber, below the head. */
  pylons: { foot: Place; top: Place }[];
  towers: Place[];
  /** With a size in meters */
  fires: [x: number, y: number, size: number][];
}

/** In meters */
const [BEAM, PLANK, SPAN] = [6.2, 1.7, 14];
/** Towers stand in the sea, so far below the floor. */
const DEEP = 17;

export function buildWarBridge({ wood, metal, fire, smoke, deck, pylons, towers, fires }: WarBridge, site: Site, detail: Texture): Parts {
  const random = createRandom(1374);
  const [timber, bronze]: BufferGeometry[][] = [[], []];
  /** Around the middle of the arena, so that the numbers stay small */
  const near = ([x, y, height]: Place) => new Vector3(x * METERS - site.center.x, height * METERS, -y * METERS - site.center.z);

  const [start, end, half] = [near(deck.from), near(deck.to), (deck.width * METERS) / 2];
  const length = start.distanceTo(end);
  const along = end.clone().sub(start).normalize();
  const turn = Math.atan2(-along.z, along.x);
  const right = new Vector3(-along.z, 0, along.x);
  for (let row = 0; row < length / PLANK; row++) {
    const middle = start.clone().addScaledVector(along, (row + 0.5) * PLANK);
    for (const side of [-1, 1]) timber.push(box(PLANK - 0.07, 0.5, half - 0.06).rotateY(turn).translate(...middle.clone().addScaledVector(right, side * half * 0.5).setY(middle.y - 0.25 - random() * 0.09).toArray()));
  }
  const center = start.clone().lerp(end, 0.5);
  for (const side of [-1, 1]) {
    timber.push(box(length, 3, 2.6).rotateY(turn).translate(...center.clone().addScaledVector(right, side * (half + 1.2)).add(new Vector3(0, -1.2, 0)).toArray()));
    for (let clasp = 0.5; clasp < length / SPAN; clasp++) bronze.push(box(2.4, 3.8, 3.4).rotateY(turn).translate(...start.clone().addScaledVector(along, clasp * SPAN).addScaledVector(right, side * (half + 1.2)).add(new Vector3(0, -1.2, 0)).toArray()));
  }

  for (const { foot, top } of pylons) {
    const [low, high] = [near(foot), near(top)];
    const tall = low.distanceTo(high);
    const lean = new Quaternion().setFromUnitVectors(UP, high.clone().sub(low).normalize());
    /* built upright, with the top of the timber at 0 */
    const lay = (part: BufferGeometry) => part.applyQuaternion(lean).translate(...high.toArray());
    timber.push(lay(box(BEAM, tall, BEAM).translate(0, -tall / 2, 0)));
    const blocks: [wide: number, tall: number, up: number][] = [[1.28, 0.8, -0.4], [1.42, 1, 0.5], [1.3, 5.4, 3.6], [1.5, 1.1, 6.8], [0.9, 0.9, 7.7], [1.12, 1.8, -tall * 0.55]];
    bronze.push(
      ...blocks.map(([wide, size, up]) => lay(box(BEAM * wide, size, BEAM * wide).translate(0, up, 0))),
      lay(rod(1.5, 1.9, 1.6, 12).translate(0, 8.9, 0)), lay(ball(3.3, 3).translate(0, 12.2, 0)),
      /* a horn on the side of the bridge */
      lay(tube([[0, 2, -BEAM * 0.6], [0, 6.5, -BEAM * 1.1], [0, 12, -BEAM * 1.25], [0, 17.5, -BEAM * 0.95]], [1.7, 1.6, 1.1, 0.15], 7).scale(0.6, 1, 1)),
    );
  }

  for (const tower of towers) {
    const top = near(tower);
    const stand = (part: BufferGeometry) => part.rotateY(turn - Math.PI / 2).translate(...top.toArray());
    timber.push(stand(box(BEAM, top.y + DEEP, BEAM).translate(0, -(top.y + DEEP) / 2, 0)));
    for (const [wide, size, up] of [[1.3, 1.4, 0.7], [1.5, 5, 3.4], [1.35, 1.2, -26], [1.35, 1.2, -46]]) bronze.push(stand(box(BEAM * wide, size, BEAM * wide).translate(0, up, 0)));
    /* the wings: feathers beside each other, the outer ones are longer */
    for (const side of [-1, 1]) for (let feather = 0; feather < 5; feather++) {
      const [out, up] = [3.2 + feather * 1.5, 8 + feather * 2.3];
      bronze.push(stand(tube([[side * 2.4, 3 + feather * 0.5, 0], [side * out * 1.15, up * 0.55, 0], [side * out * 1.3, up, 0]], [1, 0.9, 0.12], 5).scale(1, 1, 0.8)));
    }
  }

  const looks: [BufferGeometry[], MeshStandardMaterial][] = [
    [timber, addRelief(new MeshStandardMaterial({ color: wood, roughness: 0.95 }), { contrast: 1, grain: [1, 0.25, 1] })],
    [bronze, addRelief(new MeshStandardMaterial({ color: metal, roughness: 0.7, metalness: 0.3 }), { contrast: 1.3, cover: { color: 0x3f6a5c, amount: 0.4, size: 3 } })],
  ];
  const meshes = looks.map(([parts, material]) => {
    const mesh = new Mesh(join(...parts), clearView(material, site.view));
    mesh.position.copy(site.center);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  });

  /* two planes across each other */
  const rise = (wide: number, tall: number) => fires.flatMap(([x, y, size]) => [0.4, 0.4 + Math.PI / 2].map((angle) => new Matrix4().compose(new Vector3(x * METERS, site.floorAt(x * METERS, -y * METERS) - 0.3, -y * METERS), new Quaternion().setFromAxisAngle(UP, angle), new Vector3(size * wide, size * tall, 1))));
  const streams = [buildStream("steam", smoke, rise(6, 11), detail), buildStream("blaze", fire, rise(1.3, 1.2), detail)];
  return { object: new Group().add(...meshes, ...streams.map(({ mesh }) => mesh)), update: (time) => streams.forEach((stream) => stream.update(time / 1000)) };
}
