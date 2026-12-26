/*
 * The walls of the jade junkyard: high stacks of crates made of weathered wooden slats, full of scrap and shards of
 * jade. They stand along the edge of the ground, with more of them behind and between the three places.
 */
import { Color, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, OctahedronGeometry, Quaternion, Vector3, type BufferGeometry, type Material } from "three";
import { ball, box, join, ring } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import { walkOutline, type Blueprint } from "../blueprint.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Floor } from "../heights.ts";
import { createRandom } from "../random.ts";
import { UP } from "./tools.ts";

/** The size of the crate that all others are stretched from, in meters */
const [WIDTH, HEIGHT, DEPTH] = [10, 6, 4];
const VARIANTS = 4;
/** How deep a crate is in the ground, so that there is no gap below it */
const SINK = 0.6;
/** What is higher than this disappears if the camera is behind a wall. */
const CUT = 2.4;

/** A crate or a stack of them: the middle of its foot in the game, its size in meters and the direction of its front */
interface Crate {
  x: number;
  y: number;
  /** Above the ground, in meters */
  up: number;
  width: number;
  height: number;
  depth: number;
  turn: number;
  /** Far from the ground, so that it has fewer details */
  isFar: boolean;
}

type Random = () => number;

/** The front is +z, towards the arena. */
function crateShapes(seed: number, isFar: boolean): { wood: BufferGeometry; junk: BufferGeometry; rust: BufferGeometry | undefined; jade: BufferGeometry | undefined; moss: BufferGeometry | undefined } {
  const random = createRandom(seed * 37 + (isFar ? 5 : 0));
  const spread = (range: number) => (random() - 0.5) * range;
  const wood: BufferGeometry[] = [];
  const rows = 6;
  for (let row = 0; row < rows; row++) {
    const height = 0.35 + (row * (HEIGHT - 0.55)) / (rows - 1);
    for (const side of [1, -1]) {
      /* a slat can be missing, loose or longer than the crate */
      if (random() < 0.08) continue;
      wood.push(box(WIDTH * (0.94 + random() * 0.1), 0.19, 0.22).rotateZ(spread(0.035)).translate(spread(0.35), height + spread(0.12), side * (DEPTH / 2 - 0.06 + random() * 0.1)));
    }
    for (const side of [1, -1]) wood.push(box(0.22, 0.19, DEPTH * (0.95 + random() * 0.1)).translate(side * (WIDTH / 2 - 0.08), height + 0.1, spread(0.2)));
  }
  for (const x of [-WIDTH / 2 + 0.25, -WIDTH / 6, WIDTH / 6, WIDTH / 2 - 0.25]) {
    for (const side of [1, -1]) {
      wood.push(box(0.24, HEIGHT * (0.96 + random() * 0.06), 0.16).translate(x + spread(0.25), HEIGHT / 2, side * (DEPTH / 2 - 0.16)));
      if (!isFar) wood.push(box(0.34, 0.34, 0.34).translate(x + spread(0.3), 0.6 + random() * (HEIGHT - 1), side * (DEPTH / 2 + 0.05)));
    }
  }
  const junk: BufferGeometry[] = [box(WIDTH - 0.6, HEIGHT - 0.3, DEPTH - 0.8).translate(0, (HEIGHT - 0.3) / 2, 0)];
  const rust: BufferGeometry[] = [];
  const lumps = isFar ? 14 : 44;
  for (let index = 0; index < lumps; index++) {
    /* on the front, the back or the top, and some stick out far */
    const face = index % 5;
    const radius = 0.22 + random() ** 2 * 0.62;
    const x = spread(WIDTH - 1);
    const place: [number, number, number] = face === 4 ? [x, HEIGHT - 0.3 + random() * 0.25, spread(DEPTH - 1)] : [x, 0.4 + random() * (HEIGHT - 0.9), (face % 2 === 0 ? 1 : -1) * (DEPTH / 2 - 0.45 + random() * 0.15)];
    const lump = ball(radius, 0).scale(1, 0.55 + random() * 0.6, 0.6 + random() * 0.5).rotateX(random() * 3).rotateY(random() * 3).translate(...place);
    (index % 4 === 1 ? rust : junk).push(lump);
  }
  /* rings and pipes of broken machines */
  const jade: BufferGeometry[] = [];
  if (!isFar) {
    for (let index = 0; index < 5; index++) {
      const side = index % 2 === 0 ? 1 : -1;
      rust.push(ring(0.3 + random() * 0.45, 0.09, Math.PI * (0.8 + random() * 1.2)).rotateZ(random() * 6).rotateX(spread(0.7)).translate(spread(WIDTH - 1.6), 0.8 + random() * (HEIGHT - 1.6), side * (DEPTH / 2 - 0.18)));
    }
    junk.push(box(0.22, 0.22, 1.8).rotateX(spread(0.8)).rotateY(spread(0.8)).translate(spread(WIDTH - 2), HEIGHT - 0.2, spread(1.5)));
  }
  for (let index = 0; index < (isFar ? 2 : 9); index++) {
    const side = index % 3 === 2 ? -1 : 1;
    const size = 0.16 + random() ** 2 * 0.42;
    jade.push(new OctahedronGeometry(size).scale(0.7, 1.5, 0.35).rotateZ(spread(2.4)).rotateX(spread(0.8)).translate(spread(WIDTH - 1.2), 0.5 + random() * (HEIGHT - 0.6), side * (DEPTH / 2 - 0.12 + random() * 0.16)));
  }
  /* moss hangs from the upper slats of some crates */
  const moss: BufferGeometry[] = [];
  if (!isFar && seed % 2 === 0) {
    for (let bunch = 0; bunch < 2; bunch++) {
      const middle = spread(WIDTH - 2.5);
      for (let strand = 0; strand < 9; strand++) {
        const length = 0.7 + random() * 2.2;
        moss.push(box(0.09 + random() * 0.08, length, 0.05).rotateZ(spread(0.16)).translate(middle + spread(1.5), HEIGHT - length / 2 - random() * 0.3, DEPTH / 2 + 0.06 + random() * 0.14));
      }
    }
  }
  const optional = (shapes: BufferGeometry[]) => (shapes.length > 0 ? join(...shapes) : undefined);
  return { wood: join(...wood), junk: join(...junk), rust: optional(rust), jade: optional(jade), moss: optional(moss) };
}

/** Removes the upper part of the crates between the camera and the place that they enclose. */
function cutAway<Kind extends Material>(material: Kind, rooms: [number, number][]): Kind {
  const { onBeforeCompile } = material;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    shader.uniforms.rooms = { value: rooms.flat() };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float ground;\nvarying vec3 vCut;")
      .replace("#include <fog_vertex>", `#include <fog_vertex>
      mat4 crate = modelMatrix * instanceMatrix;
      vCut = vec3(crate[3].xz, (crate * vec4(position, 1.0)).y - ground);`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vCut;\nuniform vec2 rooms[${rooms.length}];`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      vec2 room = rooms[0];
      for (int index = 1; index < ${rooms.length}; index++) if (distance(rooms[index], vCut.xy) < distance(room, vCut.xy)) room = rooms[index];
      vec2 fromRoom = vCut.xy - room;
      if (vCut.z > ${CUT.toFixed(1)} && dot(cameraPosition.xz - room, normalize(fromRoom)) > length(fromRoom) - 2.0) discard;`);
  };
  material.customProgramCacheKey = () => `junk cut ${rooms.length} ${key}`;
  return material;
}

/** Whether a crate would stand on the ground where somebody walks */
function isOnGround(blueprint: Blueprint, x: number, y: number, turn: number, width: number, depth: number): boolean {
  const [alongX, alongY] = [Math.cos(turn), Math.sin(turn)];
  return [-0.45, -0.22, 0, 0.22, 0.45].some((along) =>
    [-0.45, 0, 0.45].some((across) => blueprint.isGround(x + (alongX * along * width - alongY * across * depth) / METERS, y + (alongY * along * width + alongX * across * depth) / METERS)),
  );
}

/** A stack of one to three crates that get smaller to the top */
function stack(crates: Crate[], random: Random, base: Omit<Crate, "up" | "height">, heights: [from: number, to: number], more: number, out: [number, number]): void {
  let { x, y, width, depth } = base;
  let up = 0;
  for (let layer = 0; layer < 3; layer++) {
    const height = heights[0] + random() * (heights[1] - heights[0]) * (layer === 0 ? 1 : 0.7);
    crates.push({ ...base, x, y, width, depth, up, height });
    if (random() > more / (layer + 1)) return;
    up += height - 0.25;
    const shift = (random() - 0.5) * width * 0.35;
    const back = 0.2 + random() * 0.7;
    x += (Math.cos(base.turn) * shift + out[0] * back) / METERS;
    y += (Math.sin(base.turn) * shift + out[1] * back) / METERS;
    width *= 0.5 + random() * 0.4;
    depth *= 0.8;
  }
}

/** The inner row along the edge, and a higher one behind it */
function planWalls(blueprint: Blueprint, random: Random): Crate[] {
  const crates: Crate[] = [];
  for (const outline of blueprint.outlines) {
    const points = walkOutline(outline);
    const length = points.at(-1)!.distance;
    const at = (distance: number) => {
      const next = points.findIndex((point) => point.distance >= distance);
      const [from, to] = [points[Math.max(0, next - 1)], points[Math.max(0, next)]];
      const part = (distance - from.distance) / (to.distance - from.distance || 1);
      return [from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part];
    };
    for (const row of [{ gap: 0, heights: [3.6, 6.4], more: 0.6, depth: 3.8, far: false }, { gap: 6.5, heights: [6, 11], more: 0.65, depth: 4.6, far: true }]) {
      for (let distance = random() * 200; distance < length - 100; ) {
        const step = Math.min((7 + random() * 6) / METERS, length - distance);
        const [[fromX, fromY], [toX, toY]] = [at(distance), at(distance + step)];
        distance += step * (row.far ? 1.12 : 0.96);
        const chord = Math.hypot(toX - fromX, toY - fromY);
        if (chord < 80) continue;
        /* the ground is on the left of the way around it */
        const out: [number, number] = [(toY - fromY) / chord, -(toX - fromX) / chord];
        /* so that the front of the crate, which is its +z side, looks to the ground */
        const turn = Math.atan2(toY - fromY, toX - fromX) + Math.PI;
        const width = chord * METERS + 0.6;
        const depth = row.depth * (0.85 + random() * 0.3);
        let away = depth / 2 + row.gap + random() * (row.far ? 4 : 0.5);
        const place = () => [(fromX + toX) / 2 + (out[0] * away) / METERS, (fromY + toY) / 2 + (out[1] * away) / METERS];
        let [x, y] = place();
        for (let tries = 0; tries < 8 && isOnGround(blueprint, x, y, turn, width, depth); tries++) {
          away += 0.8;
          [x, y] = place();
        }
        if (isOnGround(blueprint, x, y, turn, width, depth)) continue;
        stack(crates, random, { x, y, width, depth, turn, isFar: row.far }, row.heights as [number, number], row.more, out);
      }
    }
  }
  return crates;
}

/** The maze of scrap between the three places and around them */
function planHeaps(blueprint: Blueprint, random: Random): Crate[] {
  const crates: Crate[] = [];
  const [minX, minY, maxX, maxY] = blueprint.rect;
  const step = 13 / METERS;
  const around = [0, 1, 2, 3, 4, 5, 6, 7].map((index) => [Math.cos((index * Math.PI) / 4), Math.sin((index * Math.PI) / 4)]);
  const isNear = (x: number, y: number, meters: number) => around.some(([right, up]) => blueprint.isGround(x + (right * meters) / METERS, y + (up * meters) / METERS));
  for (let row = minY; row < maxY; row += step) {
    for (let column = minX; column < maxX; column += step) {
      const [x, y] = [column + (random() - 0.5) * step * 0.7, row + (random() - 0.5) * step * 0.7];
      /* most of them are aligned like the streets between them */
      const turn = (Math.floor(random() * 2) * Math.PI) / 2 + (random() - 0.5) * 0.25;
      if (random() > 0.6 || blueprint.isGround(x, y) || isNear(x, y, 14) || isNear(x, y, 20) === false && random() > 0.45) continue;
      const out: [number, number] = [-Math.sin(turn), Math.cos(turn)];
      stack(crates, random, { x, y, width: 6 + random() * 6, depth: 3.5 + random() * 2.5, turn, isFar: true }, [3.5, 8], 0.55, out);
    }
  }
  return crates;
}

export function buildJunkyard(blueprint: Blueprint, floor: Floor, rooms: { x: number; y: number }[]): Parts {
  const random = createRandom(917);
  const crates = [...planWalls(blueprint, random), ...planHeaps(blueprint, random)];
  const centers = rooms.map(({ x, y }): [number, number] => [x * METERS, -y * METERS]);
  const wood = cutAway(addRelief(new MeshStandardMaterial({ color: 0x6e6352, roughness: 0.95 }), { contrast: 0.9, grain: [0.25, 1, 1] }), centers);
  const rust = cutAway(addRelief(new MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.6, metalness: 0.35, flatShading: true }), { contrast: 1 }), centers);
  const junk = cutAway(addRelief(new MeshStandardMaterial({ color: 0x36442f, roughness: 0.8, metalness: 0.15, flatShading: true }), { contrast: 1, cover: { color: 0x2f5a31, amount: 0.35, size: 2 } }), centers);
  const jade = cutAway(new MeshStandardMaterial({ color: 0x48d98a, emissive: new Color(0x1a8a52), emissiveIntensity: 0.9, roughness: 0.25, flatShading: true }), centers);
  const moss = cutAway(new MeshStandardMaterial({ color: 0x3c7a38, emissive: new Color(0x10301a), roughness: 1 }), centers);

  const object = new Group();
  const groups = new Map<string, Crate[]>();
  for (const crate of crates) {
    const key = `${Math.floor(random() * VARIANTS)} ${crate.isFar ? 1 : 0}`;
    groups.set(key, [...(groups.get(key) ?? []), crate]);
  }
  for (const [key, own] of groups) {
    const [variant, isFar] = key.split(" ").map(Number);
    const shapes = crateShapes(variant + 1, isFar === 1);
    const grounds = Float32Array.from(own, ({ x, y }) => -floor.at(x, y) * METERS);
    const matrices = own.map(({ x, y, up, width, height, depth, turn }, index) => {
      const position = new Vector3(x * METERS, grounds[index] + up - (up === 0 ? SINK : 0), -y * METERS);
      return new Matrix4().compose(position, new Quaternion().setFromAxisAngle(UP, turn), new Vector3(width / WIDTH, height / HEIGHT, depth / DEPTH));
    });
    const tints = own.map(() => new Color().setScalar(0.72 + random() * 0.5));
    const parts: [BufferGeometry | undefined, Material][] = [[shapes.wood, wood], [shapes.junk, junk], [shapes.rust, rust], [shapes.jade, jade], [shapes.moss, moss]];
    for (const [shape, material] of parts) {
      if (!shape) continue;
      const geometry = shape.clone();
      geometry.setAttribute("ground", new InstancedBufferAttribute(grounds, 1));
      const mesh = new InstancedMesh(geometry, material, own.length);
      matrices.forEach((matrix, index) => {
        mesh.setMatrixAt(index, matrix);
        mesh.setColorAt(index, tints[index]);
      });
      mesh.castShadow = isFar === 0 && material !== jade;
      mesh.receiveShadow = true;
      object.add(mesh);
    }
  }
  return { object, update: () => {} };
}
