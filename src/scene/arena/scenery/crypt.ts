/* The hall of Dhuum: walls of gray stones, curved ribs with masks and pale green light in them, lights at the tips of the star, the door in the west and the throne in the east */
import { BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3, type Texture } from "three";
import { band, type Point } from "../../actors/bosses/bones.ts";
import { both } from "../../actors/sculpture.ts";
import { ball, box, cone, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import { polygonBlueprint, walkOutline } from "../blueprint.ts";
import { DAIS, DOOR_STAIRS, HALL_OUTLINE, HALL_RIBS, THRONE } from "../dhuum-hall.ts";
import type { Parts } from "../fixtures/parts.ts";
import { STAR_TIPS } from "../floors/dhuum.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { brickMaterial } from "./bricks.ts";
import { clearView, hideFromBehind, placed, repeat, still, UP } from "./tools.ts";

export interface Crypt {
  kind: "crypt";
  light: number;
}

/** The middle of the hall in the game, and the place that the star of the floor is measured from */
const MIDDLE: [x: number, y: number] = [15710, 705];
const STAR_ORIGIN = [15630, 815];
const WALL = 24;
/** Of the dark stone at the foot of the walls, in inches */
const PLINTH = { width: 45, height: 48 };
const RIBS = 6;
const ARCH = { half: 10.5, height: 23 };
/** The door above its stairs, in inches */
const DOOR = { x: 13690, y: 705, steps: 4, step: 30 };

/** The front of a rib: it rises out of its foot, and leans over the hall further and further. */
const CURVE: Point[] = [[0, 5, 1.6], [0, 10, 1.5], [0, 15, 2.1], [0, 20, 3.8], [0, 24, 6.4], [0, 27.5, 10.2]];

/** It stands on a foot like a wave of roots, with points to both sides. */
function foot(): BufferGeometry {
  const wave = plate([[-10.5, 0], [-9.4, 4], [-8.4, 2.2], [-6.4, 5.4], [-5.2, 10.5], [-4.2, 6.6], [-3.2, 8.4], [3.2, 8.4], [4.2, 6.6], [5.2, 10.5], [6.4, 5.4], [8.4, 2.2], [9.4, 4], [10.5, 0]], 1.4, 0.45);
  const lines = [0, 1, 2, 3].flatMap((row) => both((side) => tube([[side * (8.8 - row), 0.3 + row * 0.5, 1.4], [side * (6.4 - row * 0.8), 1.7 + row, 1.45], [side * (4.6 - row * 0.5), 4.3 + row, 1.4]], [0.15, 0.15, 0.08], 5)));
  return join(wave, ...lines, turned([[4.4, 0], [4, 1.5], [3.3, 3.6], [2.7, 7.4], [1.2, 9]], 12).scale(1, 1, 0.62));
}

/** The two sides of a rib, which open to the light between them */
const pillar = () => join(...both((side) => band(CURVE.map(([, y, z], index): Point => [side * (2.5 - index * 0.28), y, z + 0.5]), [2.3, 2.4, 2.3, 2, 1.6, 0.6], [side * 0.8, 0, 0.6], 0.5)), ...both((side) => tube(CURVE.map(([, y, z], index): Point => [side * (3.4 - index * 0.36), y, z + 1.2]), [0.34, 0.32, 0.3, 0.28, 0.24, 0.12], 6)));

/** The light between both sides of a rib */
const strip = () => band(CURVE.map(([x, y, z]): Point => [x, y, z + 0.22]).slice(0, 5), [3.2, 3.3, 3.1, 2.5, 1.4], [0, 0.15, 1], 0.1);

/** The face of a demon at the front of a rib, 3 meters high. Only its eyes and its mouth shine. */
const mask = () => join(
  turned([[0.05, -1.3], [0.5, -1.05], [0.85, -0.3], [0.98, 0.5], [0.7, 1.15], [0.05, 1.35]], 12).scale(1, 1, 0.8), box(1.5, 0.28, 0.5).translate(0, 0.62, 0.6), cone(0.2, 0.8, 4).translate(0, 0.1, 0.78),
  ...both((side) => tube([[side * 0.7, 0.8, 0.1], [side * 1.5, 1.1, 0.3], [side * 1.75, 1.9, 0.5], [side * 1.3, 2.5, 0.6]], [0.32, 0.3, 0.2, 0.02], 7)), ...both((side) => tube([[side * 0.7, -0.4, 0.2], [side * 1.2, -0.9, 0.4], [side * 1, -1.7, 0.5]], [0.3, 0.22, 0.02], 6)), box(0.9, 0.9, 1.6).translate(0, -0.4, -0.9),
);
const eyes = () => join(...both((side) => box(0.36, 0.16, 0.12).rotateZ(side * 0.25).translate(side * 0.36, 0.34, 0.76)), box(0.5, 0.2, 0.12).translate(0, -0.55, 0.7));

/** One rib of an arch, pointed at its top */
function rib(half: number, height: number): BufferGeometry {
  return tube([[-half * 1.05, 0, 0], [-half * 1.1, height * 0.4, 0], [-half * 0.72, height * 0.8, 0], [0, height, 0], [half * 0.72, height * 0.8, 0], [half * 1.1, height * 0.4, 0], [half * 1.05, 0, 0]], [0.75, 0.66, 0.6, 0.72, 0.6, 0.66, 0.75], 8);
}

/** They get smaller to the back, like the inside of a throat. Behind the door there is not much room for that. */
const arch = () => join(...Array.from({ length: RIBS }, (_, index) => rib(ARCH.half - index * 0.85, ARCH.height - index * 1.6).translate(0, 0, -index * 0.3)));

/** A mound of light on a round plate */
const mound = () => turned([[1.45, 0.12], [1.2, 0.3], [0.75, 0.45], [0.3, 0.75], [0.02, 0.8]], 14);
/** Two panes of light in the claw */
const panes = () => join(...both((side) => plate([[side * 0.12, -2], [side * 1.5, -1.7], [side * 1.75, 0], [side * 1.7, 4.2], [side * 1.2, 5.2], [side * 0.12, 5.4]], 0.5, 0.2)));
const dish = () => turned([[1.9, 0], [1.9, 0.12], [1.55, 0.17], [0.02, 0.17]], 28);

/** The iron claw above the middle, hanging on four chains */
const claw = () => join(...[0, 1, 2, 3].map((side) => tube([[0, -2.6, 0], [1.6, -1.2, 0], [3, 1, 0], [2.6, 4.6, 0]], [0.12, 0.5, 0.42, 0.04], 6).rotateY((side * Math.PI) / 2)), ring(2.4, 0.16).rotateX(Math.PI / 2), cone(0.5, 2, 6).rotateX(Math.PI).translate(0, -3.2, 0), ...[0, 1, 2, 3].map((side) => rod(0.08, 0.08, 22, 4).translate(2.4, 11, 0).rotateY((side * Math.PI) / 2 + 0.78)));

/*
 * The throne, from its middle on the dais, looking along +z. Its seat is so high that Dhuum sits on it with his feet on the dais.
 * A skull on a column at each side, and a high back of dark ribs in a pale frame with a large skull at its top.
 */
const SEAT = (THRONE.seat - DAIS.radii.length * DAIS.step) * METERS;
/** Where the faces are: how far to the side, how high, how far to the front, and how large they are */
const FACES: [x: number, y: number, z: number, size: number][] = [[-4.5, 10.2, 2.4, 1.6], [4.5, 10.2, 2.4, 1.6], [0, 20, -1.7, 2.8]];
const atFaces = (shape: () => BufferGeometry) => FACES.map(([x, y, z, size]) => shape().scale(size, size, size).translate(x, y, z));

const throneStone = () => join(
  box(11.6, 0.4, 6.4).translate(0, 0.2, -0.6), box(6.6, SEAT, 3.6).translate(0, SEAT / 2, -0.4),
  ...both((side) => box(1.6, SEAT + 1.7, 4).translate(side * 4.1, (SEAT + 1.7) / 2, -0.2)), ...both((side) => box(1.9, 0.35, 4.4).translate(side * 4.1, SEAT + 1.85, -0.2)),
  ...both((side) => turned([[1.45, 0], [1.1, 0.8], [0.85, 3], [0.8, 7.2], [1.2, 8.6]], 8).translate(side * 4.5, 0, 2.4)),
  ...both((side) => tube([[side * 4.4, 0, -2.4], [side * 3.9, 8, -2.4], [side * 3.6, 15, -2.3], [side * 2.4, 20.5, -2.2], [side * 0.2, 24.5, -2.2]], [1, 0.75, 0.62, 0.55, 0.12], 7)),
  ...both((side) => tube([[side * 4, 9, -2.6], [side * 6.6, 12, -2.6], [side * 7.2, 16.5, -2.6]], [0.5, 0.36, 0.04], 6)),
  ...both((side) => tube([[side * 3.8, 14, -2.6], [side * 5.6, 17, -2.6], [side * 5.4, 21, -2.6]], [0.4, 0.28, 0.04], 6)),
  ...atFaces(mask),
);
const throneBack = () => join(
  plate([[-3.9, 0], [3.9, 0], [3.5, 13], [2.6, 18.5], [0, 23.5], [-2.6, 18.5], [-3.5, 13]], 0.7, 0.2).translate(0, 0, -2.8),
  ...Array.from({ length: 13 }, (_, row) => tube([[-2.8, SEAT + 0.7 + row, -2.25], [0, SEAT + 0.4 + row, -2.05], [2.8, SEAT + 0.7 + row, -2.25]], [0.22, 0.3, 0.22], 6)),
  box(6.4, 0.5, 3.4).translate(0, SEAT + 0.05, -0.4),
);
const throneEyes = () => join(...atFaces(eyes), ...both((side) => ball(0.3).translate(side * 4.5, 7.9, 3.35)));

/** A band along the walls, from one point of a profile to the next: how far it is out, and how high, in inches. Only its front is seen. */
function alongWalls(profile: [out: number, up: number][]): BufferGeometry {
  const points = walkOutline(polygonBlueprint(HALL_OUTLINE).outlines[0]);
  const positions: number[] = [];
  const uvs: number[] = [];
  for (let index = 0; index + 1 < points.length; index++) {
    for (let side = 0; side + 1 < profile.length; side++) {
      const corner = (point: number, level: number) => {
        const { x, y, outX, outY, distance } = points[point];
        const [out, up] = profile[level];
        return { place: [(x + outX * out) * METERS, up * METERS, -(y + outY * out) * METERS], uv: [distance * METERS, (up - out) * METERS] };
      };
      const [low, high, next, nextHigh] = [corner(index, side), corner(index, side + 1), corner(index + 1, side), corner(index + 1, side + 1)];
      for (const { place, uv } of [low, nextHigh, next, low, high, nextHigh]) {
        positions.push(...place);
        uvs.push(...uv);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  geometry.computeVertexNormals();
  return geometry;
}

/** Round steps on each other. A half one only goes to the east. */
function steps(radii: number[], height: number, isHalf: boolean): BufferGeometry {
  return join(...radii.map((radius, index) => new CylinderGeometry(radius * METERS, radius * METERS, height * METERS, 48, 1, false, 0, isHalf ? Math.PI : Math.PI * 2).translate(0, (index + 0.5) * height * METERS, 0)));
}
/** The pale edge of each step */
const edges = (radii: number[], height: number, isHalf: boolean) => join(...radii.map((radius, index) => ring(radius * METERS, 0.16, isHalf ? Math.PI : Math.PI * 2).rotateX(Math.PI / 2).rotateY(isHalf ? Math.PI / 2 : 0).translate(0, (index + 1) * height * METERS, 0)));

export function buildCrypt({ light }: Crypt, site: Site, detail: Texture): Parts {
  const random = createRandom(71);
  const spot = (x: number, y: number, height = 0) => new Vector3(x * METERS, site.floor + height, -y * METERS);
  const middle = spot(...MIDDLE);
  /* everything looks to the middle */
  const turnAt = (place: Vector3) => new Quaternion().setFromAxisAngle(UP, Math.atan2(middle.x - place.x, middle.z - place.z));
  const standing = (places: [number, number][], height = 0) => places.map(([x, y]) => placed(spot(x, y, height), turnAt(spot(x, y)), 1));
  const front = (places: [number, number][], height: number, distance: number) => standing(places, height).map((matrix) => matrix.multiply(new Matrix4().makeTranslation(0, 0, distance)));
  const toWest = new Quaternion().setFromAxisAngle(UP, -Math.PI / 2);
  const throne = placed(spot(THRONE.x, THRONE.y, DAIS.radii.length * DAIS.step * METERS), toWest);
  const door = [placed(spot(DOOR.x, DOOR.y, DOOR.steps * DOOR.step * METERS), new Quaternion().setFromAxisAngle(UP, Math.PI / 2))];

  const brick = brickMaterial({ tint: [215, 6, 28], spread: 0.8, joint: "#0b0d10", length: [1.1, 2.7], row: 0.92, gap: 0.12, size: 15, dirt: { colors: ["#101613", "#27382c"], amount: 0.24 } });
  const root = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x1f2a26, roughness: 0.85 }), { contrast: 1, depth: 1.3, cover: { color: 0x2c4a36, amount: 0.3 } }));
  const bone = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x55676a, roughness: 0.85 }), { contrast: 0.9, grain: [1, 0.3, 1] }));
  const shining = (color: number, strength: number) => new MeshStandardMaterial({ color: 0x0a1412, emissive: color, emissiveIntensity: strength, roughness: 0.6 });
  const glass = hideFromBehind(addRelief(shining(0x86cf9e, 0.42), { contrast: 1.4, grain: [1, 0.3, 1] }));
  const pale = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x6d7a78, roughness: 0.9, side: DoubleSide }), { contrast: 1, grain: [1, 0.3, 1] }));
  const bronze = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x55603a, roughness: 0.6, metalness: 0.45 }), { contrast: 1 }));
  const iron = addRelief(new MeshStandardMaterial({ color: 0x2a2320, roughness: 0.6, metalness: 0.4 }));
  const stone = addRelief(new MeshStandardMaterial({ color: 0x46544f, roughness: 0.9 }), { contrast: 1.1, grain: [1, 0.4, 1] });
  const trim = addRelief(new MeshStandardMaterial({ color: 0x8a9a92, roughness: 0.8 }), { contrast: 0.8 });
  /* the throne is at the edge, so it must not cover the arena for a camera behind it */
  const carved = clearView(addRelief(new MeshStandardMaterial({ color: 0x93a596, roughness: 0.75 }), { contrast: 1.1 }), middle);
  const dark = clearView(addRelief(new MeshStandardMaterial({ color: 0x1a2536, roughness: 0.55, metalness: 0.3 }), { contrast: 0.8 }), middle);
  const glow = clearView(shining(0x5dffb0, 1.6), middle);

  const [entrance] = door;
  const tips = STAR_TIPS.map(([east, north]): [number, number] => [STAR_ORIGIN[0] + east / METERS, STAR_ORIGIN[1] + north / METERS]);
  const flames = buildStream("fire", light, front(HALL_RIBS, 9.6, 2.4).flatMap((matrix) => [0, Math.PI / 2].map((turn) => matrix.clone().multiply(new Matrix4().compose(new Vector3(), new Quaternion().setFromAxisAngle(UP, turn), new Vector3(1.3, 2.4, 1))))), detail);
  const beams = buildStream("light", 0x55e4ff, [0, Math.PI / 2].map((turn) => entrance.clone().multiply(new Matrix4().compose(new Vector3(0, 0, 1), new Quaternion().setFromAxisAngle(UP, turn), new Vector3(9, 26, 1)))), detail);
  /* mist at the door, and below the throne */
  const mists = (place: Matrix4, spread: number, forward: number) => [-1.6, -0.5, 0.6, 1.7].map((x) => place.clone().multiply(new Matrix4().compose(new Vector3(x * spread, 0, forward - random() * 3), new Quaternion(), new Vector3(8, 6, 1))));
  const mist = buildStream("steam", 0x8fd0d0, [...mists(entrance, 3.4, -2), ...mists(throne, 5, -1)], detail);
  const night = hideFromBehind(new MeshBasicMaterial({ color: 0x04100f }));

  const walls = new Mesh(alongWalls([[0, -24], [0, WALL / METERS]]).translate(0, site.floor, 0), brick);
  const plinth = new Mesh(alongWalls([[-PLINTH.width, -4], [-PLINTH.width, PLINTH.height], [0, PLINTH.height]]).translate(0, site.floor, 0), stone);
  walls.receiveShadow = plinth.receiveShadow = true;

  const doorRadii = Array.from({ length: DOOR.steps }, (_, index) => DOOR_STAIRS.radius - index * 90);
  const stairs = [placed(spot(DOOR_STAIRS.x, DOOR_STAIRS.y), new Quaternion())];
  const dais = [placed(spot(DAIS.x, DAIS.y), new Quaternion())];

  const object = still(
    walls, plinth,
    repeat(foot(), root, standing(HALL_RIBS), true), repeat(pillar(), pale, standing(HALL_RIBS), true), repeat(strip(), glass, standing(HALL_RIBS)),
    repeat(mask(), bronze, front(HALL_RIBS, 8.6, 2.9), true), repeat(eyes(), hideFromBehind(shining(0xb6ff7a, 1.4)), front(HALL_RIBS, 8.6, 2.9)),
    repeat(dish(), bone, standing(tips)), repeat(mound(), shining(0xc9ffe4, 0.3), standing(tips)),
    repeat(steps(doorRadii, DOOR.step, true), stone, stairs, true), repeat(edges(doorRadii, DOOR.step, true), trim, stairs),
    repeat(steps(DAIS.radii, DAIS.step, false), stone, dais, true), repeat(edges(DAIS.radii, DAIS.step, false), trim, dais),
    repeat(arch(), bone, door, true), repeat(plate([[-4.4, 0], [4.4, 0], [4.6, 7], [3, 11], [0, 13], [-3, 11], [-4.6, 7]], 0.1, 0).translate(0, -1.6, -0.6), night, door),
    repeat(throneStone(), carved, [throne], true), repeat(throneBack(), dark, [throne], true), repeat(throneEyes(), glow, [throne]),
    repeat(claw(), iron, [placed(middle.clone().setY(site.floor + 21), new Quaternion(), 1.35)]), repeat(panes(), shining(0xe2fff6, 0.75), [placed(middle.clone().setY(site.floor + 21), new Quaternion(), 1.35)]), flames.mesh, beams.mesh, mist.mesh,
  ).object;
  return { object, update: (time) => [flames, beams, mist].forEach((stream) => stream.update(time / 1000)) };
}
