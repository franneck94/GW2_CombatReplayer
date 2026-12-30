/* Dark crystals around an arena: long splinters that grew together to blades and arches, with gaps where they get thin */
import { BufferAttribute, CatmullRomCurve3, Color, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import { join, shard } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { clearView, still, UP } from "./tools.ts";

export interface Splinters {
  kind: "splinters";
  /** From most of its faces to the few that catch the light, and what glows inside of them */
  colors: number[];
  glow: number;
  /** Along these points in meters from the middle of the arena, from their foot to their tip, with the width at the foot */
  blades: { width: number; points: [x: number, y: number, z: number][] }[];
  /** Short ones all around below the edge: how many, and how far away from the middle in meters */
  crown?: { count: number; away: number };
}

/** One of them for so many meters of a blade */
const SPACING = 1.5;

/** All faces have a color of their own, as if light came through some of them. */
function painted(part: BufferGeometry, colors: Color[], random: () => number): BufferGeometry {
  const geometry = part.index ? part.toNonIndexed() : part;
  const values = new Float32Array(geometry.attributes.position.count * 3);
  for (let corner = 0; corner < values.length / 3; corner += 3) {
    const tint = colors[Math.floor(random() ** 2 * colors.length)].clone().multiplyScalar(0.7 + random() * 0.6);
    for (let index = 0; index < 3; index++) tint.toArray(values, (corner + index) * 3);
  }
  return geometry.setAttribute("color", new BufferAttribute(values, 3));
}

export function buildSplinters({ colors, glow, blades, crown }: Splinters, site: Site): Parts {
  const random = createRandom(97);
  const tints = colors.map((color) => new Color(color));
  const pieces: BufferGeometry[] = [];
  /* its broad side is where the other one points to */
  const add = (place: Vector3, along: Vector3, aside: Vector3, length: number, width: number) => {
    const deep = new Vector3().crossVectors(aside, along.normalize()).normalize();
    const turn = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3().crossVectors(along, deep), along, deep)).multiply(new Quaternion().setFromAxisAngle(UP, (random() - 0.5) * 0.9));
    pieces.push(painted(shard(width, length, width * (0.35 + random() * 0.3), 5 + Math.floor(random() * 2)), tints, random).applyQuaternion(turn).translate(place.x, place.y, place.z));
  };
  for (const { width, points } of blades) {
    const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
    const long = curve.getLength();
    const count = Math.round((long / SPACING) * Math.max(1, width / 5));
    for (let index = 0; index < count; index++) {
      /* more of them at the foot */
      const part = ((index + random()) / count) ** 1.25;
      const [place, along] = [curve.getPointAt(part), curve.getTangentAt(part)];
      /* to the side as seen from the middle, so that it is broad for those who stand there */
      const aside = new Vector3(-place.z, 0, place.x).normalize();
      if (Math.abs(aside.dot(along)) > 0.5) aside.crossVectors(along, new Vector3(place.x, 0, place.z).normalize()).normalize();
      const room = width * (1 - part * 0.72);
      const shift = (random() + random() - 1) * room * 0.55;
      place.addScaledVector(aside, shift).addScaledVector(new Vector3(place.x, 0, place.z).normalize(), (random() - 0.5) * room * 0.4);
      along.addScaledVector(aside, (shift / width) * 0.35 + (random() - 0.5) * 0.22);
      const length = Math.min(long * (1 - part) * 1.25 + 2.5, 8 + random() * 11);
      add(place, along, aside, length, Math.max(0.7, room * (0.34 + random() * 0.4)));
    }
  }
  if (crown) for (let index = 0; index < crown.count; index++) {
    const angle = ((index + random()) / crown.count) * Math.PI * 2;
    const [length, away] = [9 + random() * 12, crown.away + random() * 7];
    const out = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    const aside = new Vector3(-out.z, 0, out.x);
    add(out.clone().multiplyScalar(away).setY(-length * 0.72 - random() * 3 + (away - crown.away) * 0.7), out.multiplyScalar(0.5 + random() * 0.4).setY(1).add(new Vector3((random() - 0.5) * 0.5, 0, (random() - 0.5) * 0.5)), aside, length, 2.4 + random() * 3.2);
  }
  const material = clearView(addRelief(new MeshStandardMaterial({ roughness: 0.34, metalness: 0.3, vertexColors: true, flatShading: true, emissive: glow, emissiveIntensity: 0.55 }), { contrast: 1.1, depth: 0.9, grain: [1, 0.25, 1] }), site.view);
  const mesh = new Mesh(join(...pieces), material);
  mesh.position.set(site.center.x, site.floor, site.center.z);
  /* there is no clear sun in the mist that could draw their shadows */
  mesh.receiveShadow = true;
  return still(mesh);
}
