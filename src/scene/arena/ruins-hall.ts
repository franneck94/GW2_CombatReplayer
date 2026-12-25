/* The hall around the last platform of the Bastion of the Penitent: high walls with arcades, broken at the top and overgrown. */
import { CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3, type BufferGeometry, type Texture } from "three";
import { box, join, rod } from "../figure/geometry.ts";
import { METERS } from "../space.ts";
import { addDetail } from "./platform.ts";
import { createRandom } from "./random.ts";

const BAY = 9;
const STOREY = 12;
const STONE = 0x59666b;
const DARK = 0x10191c;
const LEAF = 0x2f5a2c;

export interface HallSize {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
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
  const opening = 2.5;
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

function leaves(): BufferGeometry {
  const random = createRandom(5);
  const cards = Array.from({ length: 26 }, () => {
    const y = -random() * 4;
    const width = 1.3 * (1 + y / 6);
    return new PlaneGeometry(0.42, 0.5).rotateX((random() - 0.5) * 1.2).rotateY((random() - 0.5) * 1.6).rotateZ(random() * 6).translate((random() - 0.5) * width, y, random() * 0.35);
  });
  return join(...cards);
}

/** The places of the bays along the four sides, turned to the middle */
function placesOf({ minX, minY, maxX, maxY }: HallSize): { x: number; z: number; angle: number }[] {
  const [left, right, front, back] = [minX * METERS, maxX * METERS, -minY * METERS, -maxY * METERS];
  const along = (from: number, to: number) => {
    const count = Math.round(Math.abs(to - from) / BAY);
    return Array.from({ length: count }, (_, index) => from + ((index + 0.5) / count) * (to - from));
  };
  return [
    ...along(left, right).map((x) => ({ x, z: back, angle: 0 })),
    ...along(left, right).map((x) => ({ x, z: front, angle: Math.PI })),
    ...along(back, front).map((z) => ({ x: left, z, angle: Math.PI / 2 })),
    ...along(back, front).map((z) => ({ x: right, z, angle: -Math.PI / 2 })),
  ];
}

/** The level of the water in meters. The walls are high, so only their lower parts are inside of the fog. */
export function buildRuinsHall(size: HallSize, water: number, detail: Texture): Group {
  const group = new Group();
  const random = createRandom(23);
  const stone = addDetail(new MeshStandardMaterial({ color: STONE, roughness: 0.95 }), detail, 0.5);
  const ivy = new MeshStandardMaterial({ color: LEAF, roughness: 0.9, side: DoubleSide });
  const places = placesOf(size);
  const up = new Vector3(0, 1, 0);

  const bays: Matrix4[] = [];
  const pilasters: Matrix4[] = [];
  const railings: Matrix4[] = [];
  const plants: Matrix4[] = [];
  for (const { x, z, angle } of places) {
    const rotation = new Quaternion().setFromAxisAngle(up, angle);
    const at = (sideways: number, height: number, forward: number, scale = 1) =>
      new Matrix4().compose(new Vector3(sideways, height, forward).applyQuaternion(rotation).add(new Vector3(x, water - 2, z)), rotation, new Vector3(scale, scale, scale));
    /* the wall is broken at different heights */
    const storeys = 2 + Math.floor(random() * 2.2);
    for (let storey = 0; storey < storeys; storey++) {
      bays.push(at(0, storey * STOREY, -storey * 0.8));
      pilasters.push(at(-BAY / 2, storey * STOREY, -storey * 0.8));
      if (storey === 1 && random() > 0.3) railings.push(at(0, STOREY, 0));
      for (let index = 0; index < 3; index++) {
        if (random() > 0.42) plants.push(at((random() - 0.5) * BAY, (storey + 1) * STOREY - random() * 2.5, 1.2 - storey * 0.8, 0.8 + random() * 1.6));
      }
    }
  }

  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, matrices: Matrix4[]) => {
    const mesh = new InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  add(bay(), stone, bays);
  add(pilaster(), stone, pilasters);
  add(railing(), stone, railings);
  add(leaves(), ivy, plants);

  /* behind the arches it is dark */
  const [width, depth] = [(size.maxX - size.minX) * METERS + 5, (size.maxY - size.minY) * METERS + 5];
  const darkness = new Mesh(new CylinderGeometry(0.5, 0.5, 80, 4, 1, true, Math.PI / 4).scale(width * Math.SQRT2, 1, depth * Math.SQRT2), new MeshStandardMaterial({ color: DARK, side: DoubleSide, roughness: 1 }));
  darkness.position.set(((size.minX + size.maxX) / 2) * METERS, water - 20, (-(size.minY + size.maxY) / 2) * METERS);
  group.add(darkness);
  return group;
}
