/*
 * The walls of the jade junkyard: heaps of old pots, machines and carved stones behind a few thick beams, with large
 * leaves that stick out of them, and vines that hang down.
 */
import { Color, DoubleSide, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Material } from "three";
import { box, join, joinMapped, rod, sheet, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { arc, circle, lines, type Carver } from "../floors/carver.ts";
import type { Floor } from "../heights.ts";
import { JUNKYARD, type WallBlock } from "../junkyard-walls.ts";
import { scatter } from "../props.ts";
import { createRandom } from "../random.ts";
import { paintedMaterial, wrapped } from "./bricks.ts";
import { repeat, still, UP } from "./tools.ts";

/** What is higher than this above the ground disappears if the camera is behind a wall. */
const CUT = 0.3;
/** The blocks go on below the ground, so that there is no gap. */
const SINK = 1.6;
/** From one beam to the next one above it */
const ROW = 2.5;
/** In a square meter of a wall */
const [SCRAP, LEAVES, VINES] = [0.23, 0.022, 0.002];
/** What the scrap is made of: bronze, moss and pale stone, the first ones more often */
const COLORS = [0x5a4a22, 0x6b582c, 0x344420, 0x40542a, 0x463c24, 0x788068];
/** Nobody sees more of what is further away from a place than its radius and this, in meters. */
const NEAR = 24;

interface Block {
  middle: Vector3;
  long: number;
  high: number;
  deep: number;
  turn: number;
}

/** Removes the upper part of the walls between the camera and the place that they enclose. */
function cutAway<Kind extends Material>(material: Kind, rooms: Vector3[]): Kind {
  const { onBeforeCompile } = material;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    shader.uniforms.rooms = { value: rooms };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCut;")
      .replace("#include <fog_vertex>", `#include <fog_vertex>
      #ifdef USE_INSTANCING
        vCut = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
      #else
        vCut = (modelMatrix * vec4(position, 1.0)).xyz;
      #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vCut;\nuniform vec3 rooms[${rooms.length}];`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      vec3 room = rooms[0];
      for (int index = 1; index < ${rooms.length}; index++) if (distance(rooms[index].xz, vCut.xz) < distance(room.xz, vCut.xz)) room = rooms[index];
      vec2 fromRoom = vCut.xz - room.xz;
      if (vCut.y > room.y + ${CUT.toFixed(1)} && dot(cameraPosition.xz - room.xz, normalize(fromRoom)) > length(fromRoom) - 2.0) discard;`);
  };
  material.customProgramCacheKey = () => `junk cut ${rooms.length} ${key}`;
  return material;
}

export function blockOf([east, south, foot, top, long, deep, degrees]: WallBlock): Block {
  const bottom = foot * METERS - SINK;
  return { middle: new Vector3((JUNKYARD.x + east) * METERS, -JUNKYARD.level * METERS + (bottom + top * METERS) / 2, (south - JUNKYARD.y) * METERS), long: long * METERS, high: top * METERS - bottom, deep: deep * METERS, turn: (degrees * Math.PI) / 180 };
}

export const isInside = ({ middle, long, high, deep, turn }: Block, place: Vector3) => {
  if (Math.abs(place.y - middle.y) > high / 2) return false;
  const [x, z] = [place.x - middle.x, place.z - middle.z];
  return Math.abs(x * Math.cos(turn) - z * Math.sin(turn)) < long / 2 && Math.abs(x * Math.sin(turn) + z * Math.cos(turn)) < deep / 2;
};

/** Hue, saturation and lightness of bronze, moss and pale stone */
const TINTS: [number, number, number][] = [[42, 46, 14], [44, 40, 19], [92, 42, 11], [80, 14, 27]];

/** Scrap that is too small to be built: pots, bowls, springs, and stones with squares on them */
function paintScrap(carver: Carver): void {
  const { random } = carver;
  const shapes: ((size: number, tint: () => string) => void)[] = [
    (size, tint) => { for (const part of [1, 0.72, 0.4]) carver.raise(circle(size * part), tint(), 0.04, 130 + (1 - part) * 170); },
    (size, tint) => { for (const part of [1, 0.6]) carver.strip(arc(size * part, 0, Math.PI * 1.1), size * 0.3, tint(), 0.04, 210); },
    (size, tint) => { for (let index = -3; index < 3; index++) carver.raise(lines([[index * size * 0.3, -size * 0.5], [(index + 0.7) * size * 0.3, -size * 0.5], [(index + 0.7) * size * 0.3, size * 0.5], [index * size * 0.3, size * 0.5]], true), tint(), 0.03, 205); },
    (size, tint) => {
      for (const part of [1, 0.6, 0.25]) carver.raise(lines([[-size * part, -size * part * 0.8], [size * part, -size * part * 0.8], [size * part, size * part * 0.8], [-size * part, size * part * 0.8]], true), tint(), 0.04, 150 + (1 - part) * 110);
    },
  ];
  carver.cover("#0b100a", 30);
  for (let index = 0; index < 900; index++) {
    const tint = TINTS[Math.floor(random() ** 1.3 * TINTS.length)];
    const size = 0.22 + random() ** 2 * 0.5;
    carver.at((random() - 0.5) * 9, (random() - 0.5) * 9, random() * 6.3, () => shapes[Math.floor(random() * shapes.length)](size, () => carver.tint(...tint, 0.5)));
  }
  carver.patches({ colors: ["#0c1a0a", "#2c4a1c"], amount: 0.35, size: 2, soft: 0.5, strength: 0.7, grain: 0.2 });
}

/** Large pieces, each about 2 meters wide */
const pieces = (): BufferGeometry[] => [
  turned([[0.35, -0.8], [0.9, -0.1], [0.55, 0.55], [0.7, 0.75]], 8),
  turned([[0.95, -0.3], [1, 0.25], [0.6, 0.3], [0.55, -0.3], [0.95, -0.3]], 7),
  join(box(1.7, 0.7, 1), box(1, 1.1, 0.7), rod(0.32, 0.32, 1.5, 7).rotateX(Math.PI / 2)),
  join(box(1.7, 1.7, 0.4), box(1.2, 1.2, 0.6), box(0.5, 0.5, 0.75)),
];

/** Broad and smooth, bent over to its tip. It starts at the origin and goes up. */
const leaf = (): BufferGeometry => sheet(4, 7, (u, v) => {
  const side = (u - 0.5) * Math.sin(Math.PI * (0.06 + v * 0.94)) ** 0.7;
  return [side * 0.62, v - v ** 2 * 0.22, v ** 2 * 0.42 + side ** 2 * 1.1];
});

export function buildJunkyard(walls: WallBlock[], floor: Floor, rooms: { x: number; y: number; radius: number }[]): Parts {
  const random = createRandom(917);
  const either = (reach: number) => (random() - 0.5) * reach;
  const blocks = walls.map(blockOf);
  const centers = rooms.map(({ x, y }) => new Vector3(x * METERS, -floor.at(x, y) * METERS, -y * METERS));
  /* near to the numbers of the blocks, so that they stay small */
  const origin = centers[1];
  const [cores, beams]: BufferGeometry[][] = [[], []];
  const shapes = pieces();
  const scrap: Matrix4[][] = shapes.map(() => []);
  const [leaves, vines]: Matrix4[][] = [[], []];

  for (const block of blocks) {
    const { middle, long, high, deep, turn } = block;
    const put = (geometry: BufferGeometry) => geometry.rotateY(turn).translate(middle.x - origin.x, middle.y - origin.y, middle.z - origin.z);
    cores.push(put(wrapped(box(long - 0.3, high - 0.1, deep - 0.3))));
    /* some lie on its top as well */
    for (let z = -deep / 2 + 0.3; z < deep / 2; z += 3 + random() * 2.5) beams.push(put(box(long * (0.75 + random() * 0.25), 0.5, 0.5).rotateY(either(0.8) / long).translate(either(1.5), high / 2, z)));
    for (let side = 0; side < 4; side++) {
      const [wide, away, angle] = [side % 2 ? deep : long, (side % 2 ? long : deep) / 2, (side * Math.PI) / 2];
      const out = new Vector3(0, 0, 1).applyAxisAngle(UP, angle + turn);
      const face = middle.clone().addScaledVector(out, away);
      const room = rooms.findIndex(({ radius }, index) => Math.hypot(centers[index].x - face.x, centers[index].z - face.z) < radius * METERS + NEAR && (centers[index].x - face.x) * out.x + (centers[index].z - face.z) * out.z > 0);
      const isSeen = room >= 0;
      for (let y = -high / 2 + 0.4 + random(); y < high / 2; y += ROW * (0.75 + random() * 0.5)) {
        const length = wide * (0.8 + random() * 0.24);
        beams.push(put(box(length, 0.46 + random() * 0.16, 0.5).rotateZ(either(0.5) / Math.max(wide, 4)).translate(either(wide - length), y, away).rotateY(angle)));
      }
      if (!isSeen) continue;
      const along = new Vector3(1, 0, 0).applyAxisAngle(UP, angle + turn);
      const scatterOn = (list: Matrix4[], density: number, depth: number, size: () => Vector3, turnOf: () => Quaternion) => {
        for (let count = wide * high * density + random(); count > 1; count--) {
          const place = face.clone().addScaledVector(along, either(wide - 0.8)).addScaledVector(out, depth).setY(middle.y + either(high - 0.6));
          if (place.y < centers[room].y - 1 || place.y > centers[room].y + 26 || blocks.some((other) => other !== block && isInside(other, place))) continue;
          list.push(new Matrix4().compose(place, turnOf(), size()));
        }
      };
      const anyTurn = () => new Quaternion().setFromAxisAngle(new Vector3(either(1), either(1), either(1)).normalize(), random() * 6);
      for (const list of scrap) scatterOn(list, SCRAP / scrap.length, -0.4, () => new Vector3(1, 1, 1).multiplyScalar(0.5 + random() ** 2 * 0.8), anyTurn);
      scatterOn(leaves, LEAVES, -0.1, () => new Vector3(1, 1, 1).multiplyScalar(1.6 + random() ** 2 * 3.2), () => new Quaternion().setFromAxisAngle(UP, angle + turn).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), either(4))).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.25 + random() * 0.5)));
      scatterOn(vines, VINES, 0.15, () => new Vector3(1, 1, 1).multiplyScalar(1.6 + random() * 1.6), () => new Quaternion().setFromAxisAngle(UP, angle + turn));
    }
  }

  const wood = cutAway(addRelief(new MeshStandardMaterial({ color: 0x4e4a42, roughness: 0.9 }), { contrast: 0.9, grain: [0.25, 1, 1] }), centers);
  const heap = cutAway(paintedMaterial(9, 907, paintScrap, { contrast: 0.5, depth: 0.3 }), centers);
  const solid = [new Mesh(joinMapped(...cores), heap), new Mesh(join(...beams), wood)];
  for (const mesh of solid) {
    mesh.position.copy(origin);
    mesh.receiveShadow = true;
  }
  /* its color comes from each piece */
  const metal = cutAway(addRelief(new MeshStandardMaterial({ roughness: 0.6, metalness: 0.25, side: DoubleSide }), { contrast: 0.9, depth: 0.5, isBody: true }), centers);
  const old = shapes.map((shape, index) => {
    const mesh = repeat(shape, metal, scrap[index]);
    scrap[index].forEach((_, place) => mesh.setColorAt(place, new Color(COLORS[Math.floor(random() ** 1.2 * COLORS.length)])));
    return mesh;
  });
  const green = cutAway(new MeshStandardMaterial({ color: 0x1f7a34, roughness: 0.45, side: DoubleSide }), centers);
  const placed = [...old, repeat(leaf(), green, leaves)];
  const hanging = scatter("vines", 0x2f5a24, vines, origin, random);
  for (const material of new Set(hanging.map((mesh) => mesh.material as Material))) cutAway(material, centers);
  return still(new Group().add(...solid, ...placed, ...hanging));
}
