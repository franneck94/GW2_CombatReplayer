import { InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, TorusGeometry, Vector3 } from "three";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";
import { still, UP } from "./tools.ts";

/** They hold the platform from above. */
export interface Chains {
  kind: "chains";
  color: number;
  /** Spread around the platform */
  count?: number;
  /** At certain places, in inches of the game with the heights above the floor */
  lines?: { from: [x: number, y: number, height: number]; to: [x: number, y: number, height: number] }[];
}

/** Between two links, and how far a chain goes, in meters */
const [STEP, LENGTH] = [2.3, 58];
/** Of its length, so far a chain hangs through */
const SAG = 0.03;

export function buildChains({ color, count = 0, lines = [] }: Chains, site: Site): Parts {
  const place = ([x, y, height]: [number, number, number]) => new Vector3(x * METERS, site.floor + height * METERS, -y * METERS);
  const chains = [
    ...lines.map(({ from, to }) => [place(from), place(to)]),
    ...Array.from({ length: count }, (_, chain) => {
      const angle = ((chain + 0.3) / count) * Math.PI * 2;
      return [site.at(angle, -0.6, site.floor - 0.4), site.at(angle, -0.6 + LENGTH * 0.82, site.floor - 0.4 + LENGTH * 0.62)];
    }),
  ].map(([from, to]) => {
    const links = Math.round(from.distanceTo(to) / STEP);
    return Array.from({ length: links + 1 }, (_, index) => from.clone().lerp(to, index / links).setY(from.y + (to.y - from.y) * (index / links) - Math.sin((index / links) * Math.PI) * links * STEP * SAG));
  });
  const link = new TorusGeometry(0.92, 0.3, 6, 10).scale(0.75, 1.55, 1);
  const places = chains.flatMap((points) => points.slice(1).map((to, index) => {
    const from = points[index];
    const rotation = new Quaternion().setFromUnitVectors(UP, to.clone().sub(from).normalize());
    if (index % 2 === 1) rotation.multiply(new Quaternion().setFromAxisAngle(UP, Math.PI / 2));
    return new Matrix4().compose(from.clone().lerp(to, 0.5), rotation, new Vector3(1, 1, 1));
  }));
  const mesh = new InstancedMesh(link, new MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.55 }), places.length);
  places.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
  mesh.castShadow = true;
  return still(mesh);
}
