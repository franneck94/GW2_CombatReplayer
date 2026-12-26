/* A palace of the djinn around an arena: walls with stairs and gates, golden domes over blue arcades, high arches with banners, and strips of mosaic on the ground */
import { Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, RingGeometry, Vector3, type BufferGeometry, type Material, type Matrix4 } from "three";
import { addRelief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createMosaicTexture } from "../mosaic.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { arch, banner, BAY, gate, palaceMaterials, stairs, tower, trims, wall, WALL } from "./palace-parts.ts";
import { clearView, facingCenter, placed, repeat, still, UP } from "./tools.ts";

export interface Palace {
  kind: "palace";
  stone: number;
  /** Of the arcades below the domes */
  tiles: number;
  cloth: number;
  /** From the edge of the platform to the walls */
  gap: number;
  /** How many groups of towers there are */
  count: number;
  /** The height of the ground compared with the floor */
  base?: number;
}

/** Of the strips of mosaic: how many, how far from the edge, and how wide */
const STRIPS = { count: 6, gap: 2.6, width: 4 };
const TILES_SIZE = 7;

export function buildPalace({ stone, tiles, cloth, gap, count, base = 0 }: Palace, site: Site): Parts {
  const random = createRandom(67);
  const ground = site.floor + base;
  const radius = site.radius + gap;
  const at = (angle: number, away: number, height = 0) => new Vector3(site.center.x + Math.cos(angle) * (radius + away), ground + height, site.center.z + Math.sin(angle) * (radius + away));
  const materials = palaceMaterials(stone, tiles, cloth);
  const meshes: Mesh[] = [];
  const put = (geometry: BufferGeometry, material: Material, places: Matrix4[]) => places.length > 0 && meshes.push(repeat(geometry, material, places));

  const bays = Math.round((radius * Math.PI * 2) / BAY);
  const walls = Array.from({ length: bays }, (_, index) => {
    const angle = (index / bays) * Math.PI * 2;
    return { angle, matrix: placed(at(angle, 0), facingCenter(angle)), kind: index % 5 };
  });
  put(wall(), materials.stone, walls.map(({ matrix }) => matrix));
  put(trims(), materials.trims, walls.map(({ matrix }) => matrix));
  const gates = walls.filter(({ kind }) => kind === 2).map(({ matrix }) => matrix);
  put(gate(), materials.tiles, gates);
  put(new PlaneGeometry(6.2, 4.6).translate(0, 2.3, 0.06), materials.dark, gates);
  put(stairs(), materials.stone, Array.from({ length: 3 }, (_, index) => (index / 3) * Math.PI * 2 + Math.PI / 6).map((angle) => placed(at(angle, -0.4), facingCenter(angle), 1)));

  const groups = Array.from({ length: count }, (_, index) => ((index + 0.5) / count) * Math.PI * 2);
  const spots = {
    large: groups.map((angle) => placed(at(angle, 16), facingCenter(angle), 1.15 + random() * 0.45)),
    small: groups.flatMap((angle) => [-1, 1].map((side) => placed(at(angle + side * (0.2 + random() * 0.05), 11 + random() * 10), facingCenter(angle), 0.9 + random() * 0.6))),
  };
  for (const [parts, places] of [[tower(5.6, 11, 5.4, 14), spots.large], [tower(1.9, 15, 4, 8), spots.small]] as const) {
    for (const name of ["stone", "tiles", "gold"] as const) put(parts[name], materials[name], places);
  }
  const arches = groups.map((angle) => angle + Math.PI / count);
  put(arch(), materials.trims, arches.map((angle) => placed(at(angle, 7, WALL), facingCenter(angle))));
  put(banner(), materials.cloth, [...arches.flatMap((angle) => [-1, 1].map((side) => placed(at(angle + (side * 5.2) / (radius + 7), 5, WALL + 11.6), facingCenter(angle)))), ...groups.map((angle) => placed(at(angle, 8, 21), facingCenter(angle), 0.9, 1.3))]);

  /* the terrace behind the walls */
  const terrace = new Mesh(new RingGeometry(radius + 0.4, radius + 34, 72).rotateX(-Math.PI / 2), clearView(addRelief(new MeshStandardMaterial({ color: stone, roughness: 0.95 }), { contrast: 0.8 }), site.center));
  terrace.position.set(site.center.x, ground + WALL - 0.05, site.center.z);

  const texture = createMosaicTexture();
  const mosaic = addRelief(new MeshStandardMaterial({ map: texture, roughness: 0.8 }), { contrast: 0.7 });
  const away = site.radius + STRIPS.gap + STRIPS.width / 2;
  const length = 2 * (away - STRIPS.width / 2) * Math.tan(Math.PI / STRIPS.count);
  const strip = new PlaneGeometry(length, STRIPS.width).rotateX(-Math.PI / 2);
  const { uv } = strip.attributes;
  for (let index = 0; index < uv.count; index++) uv.setXY(index, (uv.getX(index) * length) / TILES_SIZE, (uv.getY(index) * STRIPS.width) / TILES_SIZE);
  const strips = Array.from({ length: STRIPS.count }, (_, index) => {
    const angle = (index / STRIPS.count) * Math.PI * 2;
    const mesh = new Mesh(strip, mosaic);
    mesh.position.set(site.center.x + Math.cos(angle) * away, ground + 0.03 + index * 0.002, site.center.z + Math.sin(angle) * away);
    mesh.quaternion.copy(new Quaternion().setFromAxisAngle(UP, Math.PI / 2 - angle));
    mesh.receiveShadow = true;
    return mesh;
  });
  return still(...meshes, terrace, ...strips);
}
