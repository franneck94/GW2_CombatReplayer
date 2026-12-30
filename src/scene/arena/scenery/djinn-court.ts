/* The round hall of Qadim: walls of turquoise mosaics with giant portals and marble niches, a gallery with arcades, jugs that pour water into the whirl, and the ribs of a golden dome */
import { BufferAttribute, DoubleSide, ExtrudeGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, Path, PlaneGeometry, Quaternion, Shape, ShapeGeometry, Vector3, type BufferGeometry, type Material, type Texture } from "three";
import { both } from "../../actors/sculpture.ts";
import { box, join, joinMapped, ring, rod, sheet, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { fronds, vine } from "../plants.ts";
import { createRandom } from "../random.ts";
import { buildPours } from "../water-jets.ts";
import { wrapped } from "./bricks.ts";
import { carvedStone, lattice, marble, paleStone, roseDoor, stripes, tealBricks, tealTriangles, treeDoor, wheels } from "./djinn-tiles.ts";
import { facingCenter, hideFromAbove, hideFromBehind, placed, repeat, still } from "./tools.ts";

export interface DjinnCourt {
  kind: "djinn-court";
  /** In the game: the middle, and the height of the platforms at the start */
  middle: [x: number, y: number, z: number];
}

/** All of it is in meters, from the middle and above the platforms. */
const WATER = -66.6;
const [WALL, RAIL, PARAPET] = [160, 139.4, 177.5];
const PEDESTALS = { distance: 150, top: 17.3 };
/** One of the eight sides, and half its width at the wall */
const SIDE = Math.PI / 4;
const HALF = WALL * Math.tan(SIDE / 2) + 0.5;
const RIB = { foot: 38, knee: 152, top: 229 };
const CUPOLA = 83.5;

type Profile = [distance: number, height: number][];

/** A part of a ring around the middle. The origin is on the ring with this distance, and +z leads to the middle. */
function bow(profile: Profile, distance: number, angle = SIDE, steps = 10): BufferGeometry {
  const lengths = profile.map((_, index) => profile.slice(1, index + 1).reduce((sum, [out, up], part) => sum + Math.hypot(out - profile[part][0], up - profile[part][1]), 0));
  const at = (v: number) => Math.round(v * (profile.length - 1));
  return sheet(steps, profile.length - 1, (u, v) => {
    const [out, up] = profile[at(v)];
    const turn = (u - 0.5) * angle;
    return [Math.sin(turn) * out, up, distance - Math.cos(turn) * out];
  }, (u, v) => [(u - 0.5) * angle * profile[at(v)][0], lengths[at(v)]]);
}

/** A round or cornered pillar, seen from its front. The origin is on its axis. */
const drum = (profile: Profile, sides = 14) => sheet(sides, profile.length - 1, (u, v) => {
  const [out, up] = profile[Math.round(v * (profile.length - 1))];
  const turn = (u - 0.5) * Math.PI * 1.25;
  return [Math.sin(turn) * out, up, Math.cos(turn) * out];
}, (u, v) => {
  const [out, up] = profile[Math.round(v * (profile.length - 1))];
  return [(u - 0.5) * Math.PI * 1.25 * Math.max(out, 6), up];
});

/** An opening with a pointed top. It starts at its left lower corner. */
function pointed<Kind extends Path>(path: Kind, x: number, bottom: number, half: number, top: number): Kind {
  const spring = top - half * 1.25;
  path.moveTo(x - half, bottom).lineTo(x - half, spring).bezierCurveTo(x - half * 1.06, spring + half * 0.62, x - half * 0.5, top - half * 0.3, x, top);
  path.bezierCurveTo(x + half * 0.5, top - half * 0.3, x + half * 1.06, spring + half * 0.62, x + half, spring).lineTo(x + half, bottom).lineTo(x - half, bottom);
  return path;
}

const thick = (shape: Shape, depth: number) => wrapped(new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 }));

function pointedFrame(x: number, bottom: number, half: number, top: number, wide: number, depth: number): BufferGeometry {
  const shape = pointed(new Shape(), x, bottom, half + wide, top + wide * 1.5);
  shape.holes.push(pointed(new Path(), x, bottom, half, top));
  return thick(shape, depth);
}

export function roundFrame(outer: number, inner: number, depth: number): BufferGeometry {
  const shape = new Shape().absarc(0, 0, outer, 0, Math.PI * 2, false) as Shape;
  shape.holes.push(new Path().absarc(0, 0, inner, 0, Math.PI * 2, true) as Path);
  return wrapped(new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 40 }));
}

const disc = (radius: number) => new ShapeGeometry(new Shape().absarc(0, 0, radius, 0, Math.PI * 2, false) as Shape, 40);

/** The leaves of a round door, whose picture is 2 meters wide */
export function doorDisc(radius: number): BufferGeometry {
  const geometry = disc(radius);
  const { uv } = geometry.attributes as Record<string, BufferAttribute>;
  for (let index = 0; index < uv.count; index++) uv.setXY(index, uv.getX(index) / radius, uv.getY(index) / radius);
  return geometry;
}

const plane = (width: number, height: number, x: number, y: number, z = 0) => wrapped(new PlaneGeometry(width, height).translate(x, y, z));

/** In the niches of a side: the middle one is higher. */
const NICHES: [x: number, half: number, top: number][] = [[0, 7, -8], [-40, 8.6, -25], [40, 8.6, -25]];
const PORTAL = { x: 0, y: -81, outer: 55.6, inner: 44.5, door: [0, -56.6, 20] } as const;
const BALCONY_DOOR = { y: 13.6, radius: 11.5 };

/** Of golden metal, hanging from its origin on a chain. In meters */
function lantern(chain: number): BufferGeometry {
  return join(
    rod(0.18, 0.18, chain, 6).translate(0, -chain / 2, 0),
    turned([[0.2, -16], [0.7, -14.6], [0.35, -13.4], [1.7, -12.2], [2, -11.4], [1.2, -10.4], [2.9, -8.6], [3.4, -7.4], [2.9, -6.2], [1.6, -5], [2, -4.4], [0.9, -2.6], [0.5, -1], [0.1, 0]], 14).translate(0, -chain, 0),
    ...[-7.4, -11.4].map((up) => ring(up === -7.4 ? 3.4 : 2, 0.28).rotateX(Math.PI / 2).translate(0, up - chain, 0)),
  );
}

/** 28 meters wide. It lies on its side and looks to +z, a bit down. Its belly is at the origin. */
export function lyingJug(): BufferGeometry {
  const body = turned([[0.1, -15], [5.4, -15], [6.2, -13.6], [9.6, -10.4], [13, -4.4], [14, 0], [13, 4.8], [9.6, 9], [7.2, 10.6], [6.6, 12], [6.9, 13.6], [9.4, 15.6], [9.8, 16.6], [8.4, 16.8], [5.6, 13.4], [5.2, 10], [0.1, 6]], 32);
  const handles = both((side) => tube([[side * 7, 12.4, 0], [side * 11, 14.6, 0], [side * 15.6, 12.4, 0], [side * 16.4, 7.6, 0], [side * 13.4, 3.4, 0]], [0.9, 1.15, 1.2, 1.15, 1.2], 9));
  return join(body, ring(7, 0.5).rotateX(Math.PI / 2).translate(0, 10.8, 0), ring(13.6, 0.35).rotateX(Math.PI / 2).translate(0, 3.4, 0), ...handles).rotateX(1.92);
}

/** Half the width of a rib, its distance from the middle, and how large its picture is there */
const RIB_LINE: [height: number, half: number, distance: number][] = [[RIB.foot, 12, 172], [54, 15, 180], [72, 21, 187], [96, 33, 189.5], [122, 48, 188], [RIB.knee, 62, 180]];
/** From the ribs to the cupola, already without gaps */
const VAULT_LINE: [height: number, half: number, distance: number][] = [[RIB.knee, 74.6, 180], [178, 66, 158], [204, 52, 126], [RIB.top, 34.6, CUPOLA]];

function shell(line: [height: number, half: number, distance: number][], columns: number, rows: number, isBent: boolean): BufferGeometry {
  const at = (v: number) => {
    const place = v * (line.length - 1);
    const index = Math.min(line.length - 2, Math.floor(place));
    return [0, 1, 2].map((axis) => line[index][axis] + (line[index + 1][axis] - line[index][axis]) * (place - index));
  };
  return sheet(columns, rows, (u, v) => {
    const [height, half, distance] = at(v);
    const side = (u - 0.5) * 2;
    /* the edges are nearer to the middle, as it is a part of a round shape */
    return [side * half, height, WALL - distance + (isBent ? (side * half) ** 2 / distance / 2 : 0)];
  }, (u, v) => {
    const [height, half] = at(v);
    return [(u - 0.5) * 2 * half, height - 88];
  });
}

export function buildDjinnCourt({ middle: [middleX, middleY, middleZ] }: DjinnCourt, surface: number, detail: Texture): Parts {
  const random = createRandom(6060);
  const center = new Vector3(middleX * METERS, -middleZ * METERS, -middleY * METERS);
  /* how much lower the water is than the measured one */
  const sunk = Math.max(0, center.y + WATER - surface);
  const at = (angle: number, distance: number, height = 0) => center.clone().add(new Vector3(Math.cos(angle) * distance, height, Math.sin(angle) * distance));
  const place = (angle: number, distance: number, height = 0, size = 1) => placed(at(angle, distance, height), facingCenter(angle), size);
  const sides = (which: (index: number) => boolean) => Array.from({ length: 8 }, (_, index) => index).filter(which).map((index) => index * SIDE);
  const [all, portals, niches, closed, east] = [sides(() => true), sides((index) => index % 2 === 1), sides((index) => index % 2 === 0), sides((index) => index > 0), [0]];
  const corners = all.map((angle) => angle + SIDE / 2);
  const onWall = (angles: number[], out = 0) => angles.map((angle) => place(angle, WALL - out));
  const spread = (angles: number[], count: number, half: number) => angles.flatMap((angle) => Array.from({ length: count }, (_, index) => angle + ((index + 0.5) / count - 0.5) * 2 * half));

  const wall = <Kind extends Material>(material: Kind): Kind => hideFromBehind(material);
  const bricks = wall(tealBricks());
  const triangles = wall(tealTriangles());
  const [carved, pale, bands, white] = [wall(carvedStone()), wall(paleStone()), wall(stripes()), wall(marble())];
  pale.side = carved.side = white.side = DoubleSide;
  const [stars, smallStars] = [wall(lattice(11, "#4a3a2a")), wall(lattice(4.4, "#4f4030"))];
  const metal = (color: number, extra = {}) => addRelief(new MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.55, ...extra }), { contrast: 0.5, depth: 0.4 });
  const gold = metal(0xd79a35, { emissive: 0x6a3c08, emissiveIntensity: 0.5 });
  const bronze = wall(metal(0x7c5426, { side: DoubleSide }));
  const clay = wall(addRelief(new MeshStandardMaterial({ color: 0x9d9e98, roughness: 0.95, side: DoubleSide }), { contrast: 0.9, depth: 0.9 }));

  /* the walls, from the water to the gallery */
  const sideWall = plane(HALF * 2, 9 - WATER + 6, 0, (9 + WATER - 6) / 2);
  const friezes = plane(HALF * 2, 7, 0, 0).translate(0, -5.5, 0.4);
  const portal = repeat(roundFrame(PORTAL.outer, PORTAL.inner, 2.6).translate(0, PORTAL.y, 0), carved, onWall(portals));
  const portalEdge = repeat(joinMapped(roundFrame(PORTAL.outer + 0.8, PORTAL.outer - 1.2, 3.4), roundFrame(PORTAL.inner + 1.6, PORTAL.inner - 0.4, 3.4)).translate(0, PORTAL.y, 0), pale, onWall(portals));
  const behindStars = repeat(disc(PORTAL.inner).translate(0, PORTAL.y, 0.3), white, onWall(portals));
  const portalStars = repeat(disc(PORTAL.inner).translate(0, PORTAL.y, 1.4), stars, onWall(portals));
  const [, doorY, doorRadius] = PORTAL.door;
  const doors = repeat(doorDisc(doorRadius).translate(0, doorY, 1.9), wall(treeDoor()), onWall(portals));
  const doorRings = repeat(ring(doorRadius, 0.8).translate(0, doorY, 1.9), wall(metal(0x1d4d40)), onWall(portals));

  const nicheBottom = WATER - 4;
  const frames = joinMapped(...NICHES.map(([x, half, top]) => pointedFrame(x, nicheBottom, half, top, 4.4, 2.2)));
  const edges = joinMapped(...NICHES.flatMap(([x, half, top]) => [pointedFrame(x, nicheBottom, half + 4, top + 6, 1, 3), pointedFrame(x, nicheBottom, half - 0.3, top - 0.4, 0.9, 3)]));
  const nicheFloors = joinMapped(...NICHES.map(([x, half, top]) => new ShapeGeometry(pointed(new Shape(), x, nicheBottom, half, top), 12).translate(0, 0, 0.2)), ...both((side) => plane(9.6, 44, side * 19.6, -48, 0.25)));
  const screens = joinMapped(...both((side) => plane(34, 12, side * 34, -11, 0.5)));

  /* the balcony between the pedestals, and the gallery behind it */
  const balcony = bow([[RAIL - 0.4, 9.2], [RAIL + 0.6, 9.2], [RAIL + 0.6, 7.6], [RAIL + 1.8, 7.2], [RAIL + 1.8, 5.6], [RAIL + 2.4, 5.2], [RAIL + 2.4, 2.6], [RAIL + 1.4, 2.2], [RAIL + 1.4, 0.6], [RAIL + 3.4, -0.4], [RAIL + 4.4, -2.4], [RAIL + 9, -3.4], [WALL, -4]], WALL);
  const tealBand = bow([[RAIL + 2.2, 5.1], [RAIL + 2.2, 2.7]], WALL);
  const terrace = bow([[PARAPET, 9.1], [RAIL + 0.4, 9.1]], WALL);
  const [arches, half] = [14, 2.86];
  const arcade = new Shape().moveTo(-half, 0).lineTo(half, 0).lineTo(half, 5.6).lineTo(-half, 5.6) as Shape;
  arcade.holes.push(pointed(new Path(), 0, 0.5, 2, 4.4));
  const rail = joinMapped(thick(arcade, 1), wrapped(box(half * 2 + 0.05, 0.7, 2).translate(0, 5.8, 0.5)), wrapped(box(half * 2 + 0.05, 0.5, 1.8).translate(0, 0.1, 0.5)));
  const rails = spread(closed, arches, (arches * half) / RAIL).map((angle) => place(angle, RAIL + 1, 8.9));
  const windowHalf = (PARAPET * Math.PI) / 8 / 24;
  const window = new Shape().moveTo(-windowHalf - 0.03, 0).lineTo(windowHalf + 0.03, 0).lineTo(windowHalf + 0.03, 13.6).lineTo(-windowHalf - 0.03, 13.6) as Shape;
  window.holes.push(pointed(new Path(), 0, 1.6, windowHalf * 0.72, 11.4));
  const windows = Array.from({ length: 8 * 24 }, (_, index) => index * (SIDE / 24)).map((angle) => place(angle, PARAPET, 26.2));
  const parapet = bow([[PARAPET, 26.2], [PARAPET - 0.6, 26.2], [PARAPET - 0.6, 25.2], [PARAPET, 25], [PARAPET, 9]], WALL);
  const cornice = bow([[PARAPET + 1, 39.6], [PARAPET - 1.4, 39.6], [PARAPET - 1.4, 41], [PARAPET - 0.4, 42.2], [PARAPET + 2.6, 42.2]], WALL);

  /* a pedestal: a pillar of triangles, and above it a wide head with eight sides */
  const column = drum([[12.4, WATER - 6], [12.4, -15]]);
  const stripe = joinMapped(drum([[12.8, -3.5], [12.8, 3.5]]).translate(0, -11.5, 0), drum([[15.6, -3.5], [15.6, 3.5]], 5).translate(0, 11.6, 0));
  const capital = joinMapped(drum([[12, -15.2], [13.8, -15], [13.8, -14.6], [12.8, -14.2]]), drum([[12.8, -8], [14, -7.6], [14, -6.2], [16.6, -1.6], [17.2, -1.2], [17.2, 0.6], [15.4, 1]]), drum([[15.6, 14.8], [17.4, 15.4], [17.4, 16.8], [16.8, 17.3], [0.1, 17.3]], 5), drum([[15.6, 7.2], [16.6, 7.5], [16.6, 8.3], [15.6, 8.6]], 5));
  const relief = drum([[15.4, 0.8], [15.4, 7.6]], 5);
  const turnedAround = (geometry: BufferGeometry) => repeat(geometry, pale, corners.map((angle) => place(angle, PEDESTALS.distance)));
  const pedestals = [repeat(column, triangles, corners.map((angle) => place(angle, PEDESTALS.distance))), repeat(stripe, bands, corners.map((angle) => place(angle, PEDESTALS.distance))), repeat(relief, carved, corners.map((angle) => place(angle, PEDESTALS.distance))), turnedAround(capital)];

  /* the storey above the gallery in the east, with one more door */
  const upper = 9;
  const eastWall = joinMapped(plane(39, 32, 0, upper + 16, -2), ...both((side) => plane(40, 8, side * 40, 45, -2)));
  const eastPanels = joinMapped(...both((side) => plane(23, 36, side * 34, upper + 18, -2.4)));
  const eastPillars = both((side) => [20.4, 48].map((x) => drum([[2.8, 6], [2.8, 36]], 9).translate(side * x, upper, 0))).flat();
  const eastFeet = both((side) => [20.4, 48].map((x) => joinMapped(drum([[4.8, 0], [4.2, 1.2], [5.4, 3], [4.6, 5], [2.9, 6]], 9), drum([[2.9, 35.8], [3.2, 36.2], [4.4, 40], [4.4, 43]], 9)).translate(side * x, upper, 0))).flat();
  const eastLedge = joinMapped(wrapped(box(112, 2.4, 8).translate(0, upper + 44, 0)), wrapped(box(42, 1.6, 5).translate(0, upper + 30, 0)), wrapped(box(120, 2, 6).translate(0, upper - 0.8, 1)));
  const eastRails = Array.from({ length: 19 }, (_, index) => place(0, WALL - 3, upper + 45).multiply(new Matrix4().makeTranslation((index - 9) * half * 2, 0, 0)));
  const eastDoor = place(0, WALL, upper + 4.6);

  /* what stands and hangs in it */
  const jugs = corners.map((angle) => place(angle, RAIL - 2, 33));
  const lamps = [
    ...niches.flatMap((angle) => NICHES.map(([x, , top]) => place(angle, WALL - 5).multiply(new Matrix4().makeTranslation(x, top - 6, 0).scale(new Vector3(0.62, 0.62, 0.62))))),
    ...both((side) => place(0, WALL - 3, upper + 33).multiply(new Matrix4().makeTranslation(side * 34, 0, 0).scale(new Vector3(0.6, 0.6, 0.6)))),
  ];
  const hanging = all.map((angle) => place(angle, 103, 121));

  /* the dome. What is above the camera is there, the rest is gone. */
  const roofStone = hideFromAbove(wheels());
  roofStone.side = DoubleSide;
  const ribStone = wall(wheels());
  ribStone.side = DoubleSide;
  const beam = hideFromAbove(metal(0x6b5230, { side: DoubleSide }));
  const beams = both((side) => tube([[0, 121, 57], [side * 9, 134, 44], [side * 26, 168, 14], [side * 38, 176, -6]], [1.2, 2.2, 3, 3.4], 6));
  const roof = new Group();
  roof.position.copy(center);
  const blue = hideFromAbove(lattice(9, "#7a6a3c"));
  const sky = hideFromAbove(new MeshStandardMaterial({ color: 0x0c2f5c, roughness: 0.4, emissive: 0x0d4a78, emissiveIntensity: 0.45, side: DoubleSide }));
  const cap = (radius: number) => sheet(40, 8, (u, v) => {
    const [turn, out] = [u * Math.PI * 2, Math.cos((v * Math.PI) / 2) * radius];
    return [Math.cos(turn) * out, RIB.top - 4 + Math.sin((v * Math.PI) / 2) * 60, Math.sin(turn) * out];
  }, (u, v) => [u * 216, v * 90]);
  /* it hangs down from the middle of the cupola */
  const pendant = turned([[0.1, 26], [1.4, 28], [3.2, 33], [3.6, 38], [2.2, 41], [4.4, 46], [5.4, 52], [4, 58], [5.4, 60], [6.6, 74], [8.6, 90], [10.6, 93], [10.6, 98], [7, 104], [6, 130], [8, 160], [14, 190], [30, 216], [60, 226]], 16);
  roof.add(
    new Mesh(cap(CUPOLA), sky), new Mesh(cap(CUPOLA - 1), blue), new Mesh(pendant, beam),
    new Mesh(joinMapped(...[[CUPOLA, 4], [CUPOLA - 7, 2]].map(([radius, size]) => ring(radius, size).rotateX(Math.PI / 2).scale(1, 1.6, 1).translate(0, RIB.top - 3, 0))), beam),
  );

  /* water falls out of the jugs and is taken along by the whirl */
  const pours = buildPours(
    [[0, 26, 21], [0.4, 21, 27], [1.2, 6, 33], [3.6, -18, 40], [9, -42, 47], [17, WATER + 6 - sunk, 54], [23, WATER - 9 - sunk, 58]], [2.2, 2.9, 3.1, 3.2, 3.4, 3.8, 4],
    corners.map((angle) => place(angle, RAIL)), corners.map((angle) => placed(at(angle - 0.15, RAIL - 54, WATER + 0.4 - sunk), new Quaternion(), 14)), detail,
  );

  /* ivy hangs from all ledges, and ferns grow next to the jugs */
  const leaf = (color: number) => wall(new MeshStandardMaterial({ color, roughness: 0.85, vertexColors: true, side: DoubleSide }));
  const [ivy, flowers, fern] = [leaf(0x4d7a3a), leaf(0x8c3038), leaf(0x84a860)];
  const ivyPlaces = Array.from({ length: 150 }, () => {
    const isLow = random() < 0.45;
    const angle = random() * Math.PI * 2;
    return isLow ? place(angle, WALL - 1.4, -4 - random() * 5, 2.8 + random() * 3) : place(angle, RAIL + 0.6, 8.6 - random() * 1.5, 1.8 + random() * 2.2);
  });
  const ferns = [...corners.flatMap((angle) => [-0.085, 0.085].map((side) => place(angle + side, RAIL + 9, 15, 8 + random() * 2))), ...spread(all, 3, 0.2).map((angle) => place(angle + random() * 0.05, RAIL + 3, 9.4, 4 + random() * 2.4)), ...both((side) => [20.4, 34].map((x) => place(0, WALL - 5, upper + 1, 3.4).multiply(new Matrix4().makeTranslation((side * x) / 3.4, 0, 0)))).flat()];
  const pots = corners.flatMap((angle) => [-0.085, 0.085].map((side) => place(angle + side, RAIL + 9, 9)));

  const { object } = still(
    repeat(sideWall, bricks, onWall(all)), repeat(friezes, bands, onWall(all)), portal, portalEdge, behindStars, portalStars, doors, doorRings,
    repeat(frames, carved, onWall(niches)), repeat(edges, pale, onWall(niches)), repeat(nicheFloors, white, onWall(niches)), repeat(screens, smallStars, onWall(niches)),
    repeat(balcony, pale, onWall(closed)), repeat(tealBand, bricks, onWall(closed)), repeat(terrace, white, onWall(all)), repeat(rail, pale, [...rails, ...eastRails]),
    repeat(thick(window, 0.9), pale, windows), repeat(plane(windowHalf * 2, 13, 0, 6.5, 0.3), smallStars, windows), repeat(parapet, white, onWall(all)), repeat(cornice, bronze, onWall(all)),
    ...pedestals,
    repeat(eastWall, bricks, onWall(east)), repeat(eastPanels, white, onWall(east)), repeat(joinMapped(...eastPillars), triangles, onWall(east)), repeat(joinMapped(...eastFeet), pale, onWall(east)), repeat(eastLedge, pale, onWall(east)),
    repeat(roundFrame(15, BALCONY_DOOR.radius, 2).translate(0, BALCONY_DOOR.y - 1, -1.8), carved, [eastDoor]), repeat(doorDisc(BALCONY_DOOR.radius).translate(0, BALCONY_DOOR.y - 1, -1.4), wall(roseDoor()), [eastDoor]),
    repeat(lyingJug(), clay, jugs), repeat(lantern(7), gold, lamps), repeat(lantern(4), gold, hanging),
    repeat(shell(RIB_LINE, 10, 30, true), ribStone, onWall(corners)), repeat(shell(VAULT_LINE, 10, 14, true), roofStone, onWall(corners)), repeat(join(...beams), beam, onWall(all)), roof,
    repeat(vine(random), ivy, ivyPlaces), repeat(vine(random), ivy, ivyPlaces.map((matrix) => matrix.clone().multiply(new Matrix4().makeTranslation(1.6, -0.4, 0.1)))), repeat(vine(random), flowers, ivyPlaces.filter((_, index) => index % 2 === 0).map((matrix) => matrix.clone().multiply(new Matrix4().makeTranslation(-0.6, 0.1, 0.16).scale(new Vector3(0.7, 0.7, 0.7))))),
    repeat(fronds(random, 15, 1.7), fern, ferns), repeat(turned([[0.1, 0], [2.6, 0], [3.6, 2.4], [4.6, 5.2], [4.8, 5.4], [4.8, 6], [0.1, 5.8]], 14), pale, pots),
    pours.object,
  );
  return { object, update: (time) => pours.update(time / 1000) };
}
