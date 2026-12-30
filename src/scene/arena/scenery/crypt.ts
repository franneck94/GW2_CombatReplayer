/* The hall of Dhuum: walls of dark stones with black arches, curved ribs with masks and pale green light in them, lights at the tips of the star, the gate with its stairs in the west and the throne on its dais in the east */
import { BufferAttribute, BufferGeometry, DoubleSide, ExtrudeGeometry, Matrix4, Mesh, MeshStandardMaterial, Path, Quaternion, Shape, ShapeGeometry, Vector2, Vector3, type Texture } from "three";
import { band, type Point } from "../../actors/bosses/bones.ts";
import { both } from "../../actors/sculpture.ts";
import { ball, box, cone, join, plate, ring, rod, sheet, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import { polygonBlueprint, walkOutline } from "../blueprint.ts";
import { DAIS, DOOR_STAIRS, doorHeight, doorStep, GATE, HALL_OUTLINE, HALL_RIBS, PASSAGE, THRONE } from "../dhuum-hall.ts";
import type { Parts } from "../fixtures/parts.ts";
import { curve } from "../floors/carver.ts";
import { STAR_TIPS } from "../floors/dhuum.ts";
import type { Site } from "../site.ts";
import { buildStream } from "../streams.ts";
import { brickMaterial, wrapped } from "./bricks.ts";
import { buildSpill } from "./spill.ts";
import { clearView, hideFromBehind, placed, repeat, still, UP } from "./tools.ts";

export interface Crypt {
  kind: "crypt";
  light: number;
}

/** The middle of the hall in the game, and the place that the star of the floor is measured from */
const MIDDLE: [x: number, y: number] = [15710, 705];
const STAR_ORIGIN = [15630, 815];
const WALL = 30;
/** Of the dark stone at the foot of the walls, in inches */
const PLINTH = { width: 45, height: 48 };
/** Where black arches stand at the walls, between the ribs */
const CORNERS: [x: number, y: number][] = [[17330, 2170], [14230, 2230], [14330, -790], [17280, -660], [15850, 2540], [15640, -1090]];
const RIBS = 6;
const ARCH = { half: 10.5, height: 23 };
/** Half the width and the height of the black arch before the throne, outside and inside, in inches */
const THRONE_ARCH = { x: 17640, y: 618, outer: [850, 1150], inner: [690, 1010] } as const;
const TOP = DAIS.profile[0][1];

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

/** They get smaller to the back, like the inside of a throat. */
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
const SEAT = (THRONE.seat - TOP) * METERS;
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
    /* the gate is open */
    if (Math.max(points[index].x, points[index + 1].x) < GATE.x - 130) continue;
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

/** One half of a pointed arch from its foot to its point, as parts of its half width and its height */
const POINTED: [side: number, up: number][] = [[1, -0.02], [1.02, 0.18], [1, 0.36], [0.91, 0.55], [0.73, 0.72], [0.44, 0.88], [0, 1]];
/** Over an opening, from its right foot to its left one, in meters */
function pointed([half, height]: readonly [number, number]): Vector2[] {
  const right = curve(POINTED, 5).map(([side, up]) => new Vector2(side * half * METERS, up * height * METERS));
  return [...right, ...right.slice(0, -1).toReversed().map(({ x, y }) => new Vector2(-x, y))];
}
/** What is between two of them, with its front at 0. Only the sides that the hall can see, so that nothing sticks out of its walls. */
function archBand(outer: readonly [number, number], inner: readonly [number, number], thick: number): BufferGeometry {
  const hole = pointed(inner);
  const inside = sheet(hole.length - 1, 1, (u, v) => {
    const { x, y } = hole[Math.round(u * (hole.length - 1))];
    return [x, y, -v * thick];
  });
  return join(new ShapeGeometry(new Shape([...pointed(outer), ...hole.toReversed()])), inside);
}

/** Half round to the front, which is +z, and straight at the back. In meters */
function stepShape(index: number, less = 0): Vector2[] {
  const [front, side] = doorStep(index).map((size) => (size - less) * METERS);
  return Array.from({ length: 41 }, (_, step) => (step / 40) * Math.PI).map((angle) => new Vector2(Math.cos(angle) * side, -Math.sin(angle) * front));
}
/** Lies on the floor, up to its height */
const flat = (shape: Shape, thick: number) => new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).rotateX(-Math.PI / 2);
/** How far the lowest steps go back to the walls */
const BACK = 210 * METERS;
function doorStep3d(index: number): BufferGeometry {
  const outline = stepShape(index);
  return flat(new Shape([...outline, new Vector2(outline.at(-1)!.x, BACK), new Vector2(outline[0].x, BACK)]), (index + 1) * DOOR_STAIRS.step * METERS);
}
/** The worn edge of a step */
const doorEdge = (index: number) => flat(new Shape([...stepShape(index, -1), ...stepShape(index, 6).toReversed()]), 1.7 * METERS).translate(0, ((index + 1) * DOOR_STAIRS.step - 1.2) * METERS, 0);

/** The dais, or only a thin strip on it from one place of its profile to another one, both as radius and height */
const daisPart = (profile: readonly (readonly [number, number])[]) => turned(profile.toReversed().map(([radius, up]): [number, number] => [radius * METERS, up * METERS]), 48).scale(DAIS.narrow, 1, 1);
/** Its worn edges */
const DAIS_EDGES = [[[596, 234.5], [623, 234.5], [636, 224]], [[812, 176], [838, 186], [853, 178]], [[715, 178], [736, 167]], [[984, 33], [1009, 29.5], [1016, 14]], [[430, 234], [446, 234]]] as const;

/** Between the curbs of the passage, or one of them. It goes down along +z. */
function passagePart(from: number, to: number, up: number, thick: number): BufferGeometry {
  const long = Math.hypot(PASSAGE.from[0] - PASSAGE.to[0], PASSAGE.from[1] - PASSAGE.to[1]) * METERS;
  return wrapped(box((to - from) * METERS, thick, long).translate(((from + to) / 2) * METERS, up - thick / 2, long / 2));
}

export function buildCrypt({ light }: Crypt, site: Site, detail: Texture): Parts {
  const spot = (x: number, y: number, height = 0) => new Vector3(x * METERS, site.floor + height, -y * METERS);
  const middle = spot(...MIDDLE);
  /* everything looks to the middle */
  const turnAt = (place: Vector3) => new Quaternion().setFromAxisAngle(UP, Math.atan2(middle.x - place.x, middle.z - place.z));
  const standing = (places: [number, number][], height = 0) => places.map(([x, y]) => placed(spot(x, y, height), turnAt(spot(x, y)), 1));
  const before = (places: [number, number][], height: number, distance: number) => standing(places, height).map((matrix) => matrix.multiply(new Matrix4().makeTranslation(0, 0, distance)));
  const toWest = new Quaternion().setFromAxisAngle(UP, -Math.PI / 2);
  const toEast = new Quaternion().setFromAxisAngle(UP, Math.PI / 2);
  const throne = placed(spot(THRONE.x, THRONE.y, TOP * METERS), toWest);
  const gate = [placed(spot(GATE.x, GATE.y), toEast)];

  const brick = brickMaterial({ tint: [165, 9, 21], spread: 0.8, joint: "#0b0d10", length: [1.1, 2.7], row: 0.92, gap: 0.12, size: 15, dirt: { colors: ["#101613", "#27382c"], amount: 0.24 } });
  const root = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x1f2a26, roughness: 0.85 }), { contrast: 1, depth: 1.3, cover: { color: 0x2c4a36, amount: 0.3 } }));
  const bone = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x55676a, roughness: 0.85 }), { contrast: 0.9, grain: [1, 0.3, 1] }));
  const shining = (color: number, strength: number) => new MeshStandardMaterial({ color: 0x0a1412, emissive: color, emissiveIntensity: strength, roughness: 0.6 });
  const glass = hideFromBehind(addRelief(shining(0x9cd3bd, 0.3), { contrast: 1.8, grain: [1, 0.3, 1] }));
  const pale = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x3c4a46, roughness: 0.9, side: DoubleSide }), { contrast: 1, grain: [1, 0.3, 1] }));
  const bronze = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x55603a, roughness: 0.6, metalness: 0.45 }), { contrast: 1 }));
  const iron = addRelief(new MeshStandardMaterial({ color: 0x2a2320, roughness: 0.6, metalness: 0.4 }));
  const stone = addRelief(new MeshStandardMaterial({ color: 0x46544f, roughness: 0.9 }), { contrast: 1.1, grain: [1, 0.4, 1] });
  /* the stairs are black, and only their worn edges are pale */
  const black = addRelief(new MeshStandardMaterial({ color: 0x2a3532, roughness: 0.75 }), { contrast: 1.1 });
  const trim = addRelief(new MeshStandardMaterial({ color: 0x67766f, roughness: 0.8 }), { contrast: 1.6, depth: 1.3 });
  const cobbles = brickMaterial({ tint: [165, 9, 22], spread: 0.6, joint: "#0b0e0d", length: [0.8, 1.7], row: 0.68, gap: 0.09, size: 12 });
  const jamb = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x46565a, roughness: 0.9 }), { contrast: 1.2, grain: [1, 0.3, 1] }));
  const portal = hideFromBehind(addRelief(new MeshStandardMaterial({ color: 0x141b1a, roughness: 0.65 }), { contrast: 1 }));
  /* the throne is at the edge, so it must not cover the arena for a camera behind it */
  const carved = clearView(addRelief(new MeshStandardMaterial({ color: 0x93a596, roughness: 0.75 }), { contrast: 1.1 }), middle);
  const dark = clearView(addRelief(new MeshStandardMaterial({ color: 0x1a2536, roughness: 0.55, metalness: 0.3 }), { contrast: 0.8 }), middle);
  const glow = clearView(shining(0x5dffb0, 1.6), middle);

  const tips = STAR_TIPS.map(([east, north]): [number, number] => [STAR_ORIGIN[0] + east / METERS, STAR_ORIGIN[1] + north / METERS]);
  const flames = buildStream("fire", light, before(HALL_RIBS, 9.6, 2.4).flatMap((matrix) => [0, Math.PI / 2].map((turn) => matrix.clone().multiply(new Matrix4().compose(new Vector3(), new Quaternion().setFromAxisAngle(UP, turn), new Vector3(1.3, 2.4, 1))))), detail);
  const daisAt = (distance: number) => {
    const { profile } = DAIS;
    const after = profile.findIndex(([radius]) => radius * METERS >= distance);
    if (after <= 0) return after === 0 ? TOP * METERS : 0;
    const [[near, high], [far, low]] = [profile[after - 1], profile[after]];
    return (high + ((low - high) * (distance - near * METERS)) / ((far - near) * METERS)) * METERS;
  };
  /* the mist that pours down from the throne is smoother than the steps */
  const spill = buildSpill(0x7cc79c, [6, 39], Math.PI * 0.8, DAIS.narrow, (distance) => [-3, -1.5, 0, 1.5, 3].reduce((sum, near) => sum + daisAt(distance + near), 0) / 5, detail);
  spill.object.applyMatrix4(placed(spot(DAIS.x, DAIS.y), toWest));

  const walls = new Mesh(alongWalls([[0, -24], [0, WALL / METERS]]).translate(0, site.floor, 0), brick);
  const plinth = new Mesh(alongWalls([[-PLINTH.width, -4], [-PLINTH.width, PLINTH.height], [0, PLINTH.height]]).translate(0, site.floor, 0), stone);
  walls.receiveShadow = plinth.receiveShadow = true;

  /* the wall around the arches of the gate */
  const [wide, high] = [900 * METERS, WALL];
  const front = new Shape([new Vector2(-wide, -0.5), new Vector2(wide, -0.5), new Vector2(wide, high), new Vector2(-wide, high)]);
  front.holes.push(new Path(pointed([GATE.frame[0] - 20, GATE.frame[1] - 20])));
  const facade = new Mesh(new ShapeGeometry(front), brick);
  facade.applyMatrix4(placed(spot(GATE.x - 95, GATE.y), toEast));
  facade.receiveShadow = true;
  const arches = GATE.arches.map(([half, height, back], index) => {
    const outer = index === 0 ? GATE.frame : GATE.arches[index - 1];
    const next = GATE.arches[index + 1]?.[2] ?? back + 60;
    return archBand([outer[0] + 4, outer[1] + 4], [half, height], (next - back + 30) * METERS).translate(0, 0, -back * METERS);
  });
  const stairs = [placed(spot(DOOR_STAIRS.x, DOOR_STAIRS.y), toEast)];
  const steps = Array.from({ length: DOOR_STAIRS.count }, (_, index) => index);
  const dais = [placed(spot(DAIS.x, DAIS.y), toWest)];
  const topStep = stepShape(DOOR_STAIRS.count - 1, 8);
  const behind = (DOOR_STAIRS.x - PASSAGE.from[0]) * METERS;
  const landing = flat(new Shape([...topStep, new Vector2(topStep.at(-1)!.x, behind), new Vector2(topStep[0].x, behind)]), 0.04).translate(0, DOOR_STAIRS.count * DOOR_STAIRS.step * METERS, 0);
  /* along the passage, and as steep as it is */
  const [start, end] = [spot(...PASSAGE.from, PASSAGE.up * METERS), spot(...PASSAGE.to, PASSAGE.down * METERS)];
  const passage = [new Matrix4().lookAt(end, start, UP).setPosition(start)];
  const [inner, outer] = [PASSAGE.half, PASSAGE.half + PASSAGE.curb];

  const object = still(
    walls, plinth,
    repeat(foot(), root, standing(HALL_RIBS), true), repeat(pillar(), pale, standing(HALL_RIBS), true), repeat(strip(), glass, standing(HALL_RIBS)),
    repeat(mask(), bronze, before(HALL_RIBS, 8.6, 2.9), true), repeat(eyes(), hideFromBehind(shining(0xb6ff7a, 1.4)), before(HALL_RIBS, 8.6, 2.9)),
    repeat(dish(), bone, standing(tips)), repeat(mound(), shining(0xc9ffe4, 0.3), standing(tips)),
    facade, repeat(join(...arches.filter((_, index) => index > 1 && index < arches.length - 1)), jamb, gate, true), repeat(join(arches[0], arches.at(-1)!), portal, gate, true), repeat(arches[1], glass, gate),
    repeat(join(...steps.map(doorStep3d)), black, stairs, true), repeat(join(...steps.map(doorEdge)), trim, stairs), repeat(wrapped(landing), cobbles, stairs),
    repeat(passagePart(-inner, inner, 0, 1), cobbles, passage), repeat(join(passagePart(-outer, -inner, 0.35, 1.6), passagePart(inner, outer, 0.35, 1.6)), black, passage),
    repeat(join(passagePart(-outer, 10 - outer, 0.38, 0.1), passagePart(outer - 10, outer, 0.38, 0.1), passagePart(-inner - 10, -inner, 0.38, 0.1), passagePart(inner, inner + 10, 0.38, 0.1)), trim, passage),
    repeat(daisPart(DAIS.profile), black, dais, true), repeat(join(...DAIS_EDGES.map(daisPart)), trim, dais),
    repeat(archBand(THRONE_ARCH.outer, THRONE_ARCH.inner, 2.4), portal, [placed(spot(THRONE_ARCH.x, THRONE_ARCH.y), toWest)], true),
    repeat(arch().scale(1, 1.15, 1), root, standing(CORNERS)),
    repeat(throneStone(), carved, [throne], true), repeat(throneBack(), dark, [throne], true), repeat(throneEyes(), glow, [throne]),
    repeat(claw(), iron, [placed(middle.clone().setY(site.floor + 21), new Quaternion(), 1.35)]), repeat(panes(), shining(0xe2fff6, 0.75), [placed(middle.clone().setY(site.floor + 21), new Quaternion(), 1.35)]), flames.mesh, spill.object,
  ).object;
  const level = -site.floor / METERS;
  const ledge = { level: level - PASSAGE.up, levelAt: (x: number, y: number) => level - (doorHeight(x, y) ?? 0), contains: (x: number, y: number) => doorHeight(x, y) !== undefined };
  return {
    object, ledges: [ledge],
    update: (time) => {
      flames.update(time / 1000);
      spill.update(time);
    },
  };
}
