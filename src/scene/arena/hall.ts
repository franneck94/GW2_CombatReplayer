/* High walls with arcades around an arena. They can be broken at the top and overgrown, or have windows of colored glass. */
import { CanvasTexture, Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3, type BufferGeometry, type Texture } from "three";
import { box, join, rod } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { vine } from "./plants.ts";
import { createRandom } from "./random.ts";
import { masonry } from "./scenery/ruins.ts";
import { hideFromBehind } from "./scenery/tools.ts";

const BAY = 9;
const STOREY = 12;
const OPENING = 2.5;

export interface HallLook {
  stone: number;
  /** Behind the arches */
  dark: number;
  /** Leaves that hang from the walls */
  leaf?: number;
  /** The colors of the glass, from the most to the least frequent */
  windows?: string[];
  storeys: [from: number, to: number];
  /** Makes the arches higher than wide */
  stretch?: number;
  /** The width of one arch with its columns in meters, usually 9 */
  bay?: number;
  /** Heaps of stones are left of what was above. */
  isBroken?: boolean;
}

/** One part of a wall. The angle turns it to the middle of the hall. */
export interface WallPlace {
  x: number;
  z: number;
  angle: number;
  width: number;
}

/** Half of a hollow cylinder standing on its side, as the top of an arch */
function archTop(radius: number, thickness: number, depth: number): BufferGeometry {
  const stones = Array.from({ length: 9 }, (_, index) => {
    const angle = ((index + 0.5) / 9) * Math.PI;
    return box(thickness, (Math.PI * radius) / 9 + 0.12, depth).rotateZ(angle).translate(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
  });
  return join(...stones);
}

/** One part of the arcade with an opening, looking along +z and starting at the ground */
function bay(): BufferGeometry {
  const opening = OPENING;
  const side = BAY / 2 - opening;
  return join(
    box(side, STOREY - 1, 1.6).translate(-(opening + side / 2), (STOREY - 1) / 2, 0),
    box(side, STOREY - 1, 1.6).translate(opening + side / 2, (STOREY - 1) / 2, 0),
    box(BAY, STOREY - 10.2, 1.6).translate(0, STOREY - (STOREY - 10.2) / 2 - 1, 0),
    archTop(opening + 0.3, 0.7, 2).translate(0, 7, 0),
    /* the triangles next to the arch */
    box(1.2, 1.6, 1.5).translate(-opening + 0.4, 9.4, 0),
    box(1.2, 1.6, 1.5).translate(opening - 0.4, 9.4, 0),
    box(BAY, 0.7, 2.3).translate(0, STOREY - 0.75, 0.2),
    box(BAY, 0.35, 2.7).translate(0, STOREY - 0.2, 0.3),
  );
}

function pilaster(): BufferGeometry {
  return join(
    box(1.9, 1.2, 1.3).translate(0, 0.6, 1.1),
    box(1.35, STOREY - 3, 0.9).translate(0, STOREY / 2 - 0.2, 1),
    box(1.7, 0.5, 1.2).translate(0, STOREY - 2, 1.05),
    box(2, 0.5, 1.5).translate(0, STOREY - 1.5, 1.15),
  );
}

function railing(): BufferGeometry {
  return join(...Array.from({ length: 9 }, (_, index) => rod(0.12, 0.12, 1.1, 6).translate(-BAY / 2 + (index + 0.5) * (BAY / 9), 0.55, 0.9)), box(BAY, 0.2, 0.5).translate(0, 1.15, 0.9));
}

/** What is left of the wall above the arcade, higher at one side */
function remains(random: () => number): BufferGeometry {
  const [peak, middle, steep] = [1.5 + random() * 3.2, (random() - 0.5) * 1.8, 0.7 + random() * 1.1];
  return masonry(random, BAY, 1.4, (part) => peak * (1 - Math.abs(part - middle) * steep) + random() * 0.9);
}

/** Small panes of colored glass in lead */
function paintWindow(colors: string[]): Texture {
  const random = createRandom(41);
  const context = new OffscreenCanvas(128, 256).getContext("2d")!;
  context.fillStyle = "#08070a";
  context.fillRect(0, 0, 128, 256);
  const corner = (column: number, row: number): [number, number] => {
    const shift = createRandom(column * 31 + row * 977 + 7);
    return [column * 21 + (shift() - 0.5) * 13, row * 21 + (shift() - 0.5) * 13];
  };
  for (let row = 0; row < 13; row++) {
    for (let column = 0; column < 7; column++) {
      context.fillStyle = colors[Math.floor(random() ** 1.6 * colors.length)];
      context.globalAlpha = 0.45 + random() * 0.55;
      context.beginPath();
      for (const [x, y] of [corner(column, row), corner(column + 1, row), corner(column + 1, row + 1), corner(column, row + 1)]) context.lineTo(x, y);
      context.closePath();
      context.fill();
      context.globalAlpha = 1;
      context.strokeStyle = "#08070a";
      context.lineWidth = 2.5;
      context.stroke();
    }
  }
  const texture = new CanvasTexture(context.canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A hall with four walls, from its corners in the scene */
export function rectangle(minX: number, minZ: number, maxX: number, maxZ: number, bay = BAY): WallPlace[] {
  const along = (from: number, to: number) => {
    const count = Math.max(1, Math.round(Math.abs(to - from) / bay));
    return Array.from({ length: count }, (_, index) => ({ position: from + ((index + 0.5) / count) * (to - from), width: Math.abs(to - from) / count }));
  };
  return [
    ...along(minX, maxX).map(({ position, width }) => ({ x: position, z: minZ, angle: 0, width })),
    ...along(minX, maxX).map(({ position, width }) => ({ x: position, z: maxZ, angle: Math.PI, width })),
    ...along(minZ, maxZ).map(({ position, width }) => ({ x: minX, z: position, angle: Math.PI / 2, width })),
    ...along(minZ, maxZ).map(({ position, width }) => ({ x: maxX, z: position, angle: -Math.PI / 2, width })),
  ];
}

export function circle(x: number, z: number, radius: number, bay = BAY): WallPlace[] {
  const count = Math.max(8, Math.round((radius * Math.PI * 2) / bay));
  return Array.from({ length: count }, (_, index) => {
    const direction = (index / count) * Math.PI * 2;
    return { x: x + Math.cos(direction) * radius, z: z + Math.sin(direction) * radius, angle: -Math.PI / 2 - direction, width: 2 * radius * Math.tan(Math.PI / count) };
  });
}

/** The walls start at the height of the base, in meters. */
export function buildHall(walls: WallPlace[], base: number, look: HallLook): Group {
  const group = new Group();
  const random = createRandom(23);
  const stretch = look.stretch ?? 1;
  const storeyHeight = STOREY * stretch;
  const material = hideFromBehind(addRelief(new MeshStandardMaterial({ color: look.stone, roughness: 0.95 }), { contrast: 0.5 }));
  const up = new Vector3(0, 1, 0);

  const bays: Matrix4[] = [];
  const pilasters: Matrix4[] = [];
  const railings: Matrix4[] = [];
  const plants: Matrix4[][] = [[], [], []];
  const tops: Matrix4[][] = [[], [], [], []];
  const openings: Matrix4[] = [];
  for (const { x, z, angle, width } of walls) {
    const rotation = new Quaternion().setFromAxisAngle(up, angle);
    const at = (sideways: number, height: number, forward: number, scale = new Vector3(1, 1, 1)) =>
      new Matrix4().compose(new Vector3(sideways, height, forward).applyQuaternion(rotation).add(new Vector3(x, base, z)), rotation, scale);
    const wide = new Vector3(width / BAY, stretch, 1);
    const [from, to] = look.storeys;
    /* the wall is broken at different heights */
    const storeys = from + Math.floor(random() * (to - from + 0.2));
    for (let storey = 0; storey < storeys; storey++) {
      const back = -storey * 0.8;
      bays.push(at(0, storey * storeyHeight, back, wide));
      openings.push(at(0, storey * storeyHeight, back - (look.windows ? 0.5 : 2.5), wide));
      pilasters.push(at(-width / 2, storey * storeyHeight, back, new Vector3(1, stretch, 1)));
      if (storey === 1 && random() > 0.3) railings.push(at(0, storeyHeight, 0, wide));
      for (let index = 0; look.leaf !== undefined && index < 3; index++) {
        const size = 0.8 + random() * 1.6;
        if (random() > 0.42) plants[index].push(at((random() - 0.5) * width, (storey + 1) * storeyHeight - random() * 2.5, 1.2 + back, new Vector3(size, size, size)));
      }
    }
    if (look.isBroken) tops[Math.floor(random() * tops.length)].push(at(0, storeys * storeyHeight - 0.1, -(storeys - 1) * 0.8, wide));
  }

  const add = (geometry: BufferGeometry, surface: MeshStandardMaterial, matrices: Matrix4[]) => {
    const mesh = new InstancedMesh(geometry, surface, matrices.length);
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  add(bay(), material, bays);
  add(pilaster(), material, pilasters);
  add(railing(), material, railings);
  if (look.isBroken) for (const places of tops) add(remains(random), material, places);
  if (look.leaf !== undefined) {
    const foliage = hideFromBehind(new MeshStandardMaterial({ color: new Color(look.leaf).multiplyScalar(1.5), roughness: 0.9, vertexColors: true }));
    for (const places of plants) add(vine(random), foliage, places);
  }
  if (look.windows) {
    const glass = paintWindow(look.windows);
    add(new PlaneGeometry(OPENING * 2, 9.6).translate(0, 4.8, 0), hideFromBehind(new MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: glass, emissiveIntensity: 1.1 })), openings);
  } else add(new PlaneGeometry(BAY + 1, STOREY).translate(0, STOREY / 2, 0), hideFromBehind(new MeshStandardMaterial({ color: look.dark, roughness: 1 })), openings);
  return group;
}
