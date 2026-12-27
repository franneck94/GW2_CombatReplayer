/* The rocks that close the field of Ura. Nobody gets further than their foot. In the east they are only low knobs above a drop. */
import { Color, InstancedMesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import { crag, soften } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { METERS } from "../space.ts";
import type { Parts } from "./fixtures/parts.ts";
import { createRandom } from "./random.ts";
import { isAtPool } from "./scenery/sulfur-field.ts";
import { hideFromBehind, placed, repeat, still, UP } from "./scenery/tools.ts";

/*
 * The inner edge of the rocks around the field, traced from the picture of Elite Insights, in the game. The logs agree: players reach it
 * but do not get behind it.
 */
const EDGE: [x: number, y: number][] = [
  [7393, 12693], [8093, 12446], [8063, 12113], [7981, 11853], [7915, 11716], [7933, 11664], [8064, 11501], [8071, 11279], [8165, 11168], [8094, 11079],
  [8061, 10945], [8100, 10830], [8175, 10720], [8287, 10590], [8322, 10412], [8376, 10216], [8412, 10031], [8655, 9835], [8590, 9371], [8490, 9486],
  [8313, 9249], [8313, 9086], [8361, 8975], [8287, 8827], [8213, 8679], [8298, 8457], [8163, 8304], [7880, 8160], [7740, 7975], [7658, 7721],
  [7840, 7687], [7810, 7610], [7693, 7610], [7503, 7506], [7240, 7577], [7243, 7239], [7093, 7282], [6886, 7239], [6630, 7136], [6470, 7002],
  [6260, 6900], [6050, 7036], [5890, 6950], [5800, 7030], [5714, 6950], [5720, 6820], [5806, 6718], [6102, 6571], [6400, 6818], [6160, 6616],
  [5740, 6600], [5528, 6246], [5325, 6208], [4481, 6801], [3801, 7404], [3956, 7613], [4123, 7561], [4123, 7690], [4023, 7838], [4085, 8045],
  [3871, 8064], [3851, 8170], [3864, 8370], [3808, 8486], [3710, 8634], [3475, 8686], [3161, 8631], [2680, 8697], [2643, 8845], [2772, 9111],
  [2994, 9296], [3236, 9577], [3253, 9781], [3142, 10004], [3179, 10153], [3401, 10301], [3560, 10781], [3505, 11060], [3660, 11046], [3919, 11064],
  [4204, 11557], [4474, 11842], [4659, 11934], [4659, 12138], [4770, 12194], [4992, 12119], [5270, 12065], [5418, 12231], [5565, 12101], [5657, 12068],
  [5973, 12157], [6250, 12120], [6340, 12212], [6509, 12344], [6750, 12322], [6900, 12175], [7023, 12250], [7163, 12314], [7287, 12306], [7360, 12460],
];

/** The side that is open, in parts of a turn from the east over the south */
export const URA_OPEN: [from: number, to: number] = [-0.14, 0.17];
/** The middle of the field in the game */
const [MIDDLE_X, MIDDLE_Y] = [5780, 9641];
/** How far the pieces stand apart along the edge, in inches */
const STEP = 110;
/** In meters */
const HEIGHT = 3.8;
const DEPTH = 4.2;
/** Of a block, as a part of its height: what is higher is pressed down to this, so that the wall has no teeth */
const TOP = 0.26;

/** A block of rock with a nearly flat top */
function block(seed: number): BufferGeometry {
  const geometry = crag(1, 1, 1, seed, 9, 8);
  const { position } = geometry.attributes;
  for (let index = 0; index < position.count; index++) {
    const y = position.getY(index);
    if (y > TOP) position.setY(index, TOP + (y - TOP) * 0.2);
  }
  return soften(geometry, 0.55);
}

/** A band of rocks along the edge. `level` is the height of the ground in the game. */
export function buildUraWall(level: number): Parts {
  const random = createRandom(77);
  const rock = (color: number, name: number) => addRelief(new MeshStandardMaterial({ color, roughness: 1 }), { contrast: 0.95, depth: 1.5, layers: { color: name, size: 2.2 }, grain: [1, 0.45, 1] });
  const high = [3, 7, 11].map(block);
  const low = [5, 9].map((seed) => soften(crag(1, 1, 1, seed, 11, 6), 0.55));
  const ground = -level * METERS;

  const tall = high.map(() => [] as ReturnType<typeof placed>[]);
  const small = low.map(() => [] as ReturnType<typeof placed>[]);
  EDGE.forEach(([fromX, fromY], index) => {
    const [toX, toY] = EDGE[(index + 1) % EDGE.length];
    const length = Math.hypot(toX - fromX, toY - fromY);
    /* the corners run clockwise, so that the inside is to the right */
    const [outX, outY] = [-(toY - fromY) / length, (toX - fromX) / length];
    const turn = new Quaternion().setFromAxisAngle(UP, Math.atan2(-outX, outY));
    const count = Math.ceil(length / STEP);
    for (let piece = 0; piece < count; piece++) {
      const part = (piece + 0.5) / count;
      const [x, y] = [fromX + (toX - fromX) * part, fromY + (toY - fromY) * part];
      const at = (away: number, up: number) => new Vector3((x + outX * away) * METERS, ground + up, -(y + outY * away) * METERS);
      const turned = Math.atan2(MIDDLE_Y - y, x - MIDDLE_X) / (Math.PI * 2);
      const isOpen = turned > URA_OPEN[0] && turned < URA_OPEN[1];
      /* also low in front of the pools, so that they can be seen */
      const isLow = isOpen || isAtPool(x, y);
      const height = (isLow ? 0.9 : HEIGHT) * (0.8 + random() * 0.45);
      /* they reach into each other, so that there is no way between them */
      const width = (length / count) * METERS * (1.9 + random() * 0.6);
      const depth = DEPTH * (0.8 + random() * 0.4);
      const matrix = placed(at(depth / METERS / 2 + 20, height * 0.36), turn.clone().multiply(new Quaternion().setFromAxisAngle(UP, (random() - 0.5) * 0.3)), 1);
      /* on the open side there are gaps between them */
      if (!isOpen || random() < 0.3) tall[Math.floor(random() * tall.length)].push(matrix.scale(new Vector3(isOpen ? width * 0.6 : width, height, isLow ? depth * 0.35 : depth)));
      /* boulders at the foot, which stay where the wall gets out of the way of the camera */
      const size = 0.9 + random() * 1.1;
      small[Math.floor(random() * small.length)].push(placed(at(size / METERS / 3, size * 0.18), new Quaternion().setFromAxisAngle(UP, random() * Math.PI * 2), 1).scale(new Vector3(size, size * 0.75, size)));
    }
  });

  const meshes = (shapes: BufferGeometry[], places: ReturnType<typeof placed>[][], material: MeshStandardMaterial): InstancedMesh[] =>
    shapes.map((shape, index) => {
      const mesh = repeat(shape, material, places[index], true);
      places[index].forEach((_, instance) => mesh.setColorAt(instance, new Color().setScalar(0.82 + random() * 0.3)));
      return mesh;
    });
  return still(...meshes(high, tall, hideFromBehind(rock(0xa8841e, 0x5c420e))), ...meshes(low, small, rock(0x8c6c1a, 0x52400e)));
}
