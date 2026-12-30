/* What carries a round platform: low slabs that reach over its edge, and a buttress below each of them */
import { ExtrudeGeometry, Matrix4, MeshStandardMaterial, Quaternion, Shape, Vector3, type BufferGeometry } from "three";
import { box, join, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";
import { clearView, repeat, still, UP } from "./tools.ts";

export interface Dais {
  kind: "dais";
  color: number;
  trim: number;
  /** All sizes are in inches of the game. */
  place: [x: number, y: number];
  /** From where to where a slab goes, from the middle, and how wide it is at both ends */
  count: number;
  inner: number;
  outer: number;
  narrow: number;
  wide: number;
  height: number;
  /** Of the first one, clockwise from the east */
  turn: number;
}

/** A flat shape along +z, from one width to another */
function slab(from: number, to: number, narrow: number, wide: number, thick: number): BufferGeometry {
  const shape = new Shape();
  shape.moveTo(-narrow / 2, -from).lineTo(-wide / 2, -to).lineTo(wide / 2, -to).lineTo(narrow / 2, -from).closePath();
  return new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).rotateX(-Math.PI / 2);
}

export function buildDais({ color, trim, place: [x, y], count, inner, outer, narrow, wide, height, turn }: Dais, site: Site): Parts {
  const [from, to, thin, broad, high] = [inner, outer, narrow, wide, height].map((size) => size * METERS);
  const middle = new Vector3(x * METERS, site.floor, -y * METERS);
  const places = Array.from({ length: count }, (_, index) => new Matrix4().compose(middle, new Quaternion().setFromAxisAngle(UP, Math.PI / 2 - turn - (index / count) * Math.PI * 2), new Vector3(1, 1, 1)));
  const stone = clearView(addRelief(new MeshStandardMaterial({ color, roughness: 0.95 }), { contrast: 1.2, depth: 1.1, grain: [1, 0.7, 1] }), site.view);
  const pale = clearView(addRelief(new MeshStandardMaterial({ color: trim, roughness: 0.9 }), { contrast: 1 }), site.view);
  const top = join(slab(from, to, thin, broad, high), slab(from + 0.7, to - 1.1, thin * 0.62, broad * 0.66, 0.1).translate(0, high, 0));
  const lip = join(slab(to - 0.55, to + 0.35, broad * 1.02, broad * 1.05, high * 1.3), slab(from - 0.12, from + 0.24, thin * 1.02, thin * 1.02, high * 1.18));
  const buttress = join(
    box(broad * 0.86, 3.2, 5).translate(0, -1.8, to - 2.3), box(broad * 0.68, 4.5, 3.6).translate(0, -5.4, to - 2.8), box(broad * 0.5, 9, 2.4).translate(0, -12, to - 3.2),
    turned([[0.05, -22], [0.9, -17.5], [1.35, -16.4], [1.1, -15.6]], 7).translate(0, 0, to - 3.2),
  );
  return still(repeat(top, stone, places, true), repeat(lip, pale, places, true), repeat(buttress, stone, places, true));
}
