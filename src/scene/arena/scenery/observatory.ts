/* The hall of the Cosmic Observatory: thick arches of stone, with a gigantic globe behind each of them */
import { CanvasTexture, ExtrudeGeometry, Matrix4, MeshStandardMaterial, Quaternion, RepeatWrapping, Shape, SphereGeometry, SRGBColorSpace, Vector3, type BufferGeometry, type Texture } from "three";
import { boulder, box, join, ring, rod } from "../../figure/geometry.ts";
import type { Parts } from "../fixtures/parts.ts";
import { addDetail } from "../platform.ts";
import { createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { facingCenter, hideFromBehind, placed, repeat, still, UP } from "./tools.ts";

export interface Observatory {
  kind: "observatory";
  stone: number;
  count: number;
  gap: number;
}

const THICKNESS = 3.4;
const BRONZE = "#4d4a33";
const GOLD = "#a08a45";

/** A wall with an opening that is wider in the middle than at the ground */
function arch(width: number, opening: number, middle: number, height: number): BufferGeometry {
  const half = width / 2;
  const foot = Math.asin(middle / opening);
  const shape = new Shape();
  shape.moveTo(-half, 0).lineTo(-Math.cos(foot) * opening, 0);
  shape.absarc(0, middle, opening, Math.PI + foot, -foot, true);
  shape.lineTo(half, 0).lineTo(half, height).lineTo(-half, height).lineTo(-half, 0);
  const wall = new ExtrudeGeometry(shape, { depth: THICKNESS, bevelEnabled: false, curveSegments: 22 }).translate(0, 0, -THICKNESS / 2);
  const frame = ring(opening + 0.35, 0.42, Math.PI + foot * 2).rotateZ(-foot).translate(0, middle, THICKNESS / 2);
  return join(wall, frame, box(width, 1.3, THICKNESS + 1.2).translate(0, height + 0.4, 0));
}

/** Between two arches, with round ornaments */
function pier(height: number): BufferGeometry {
  const front = THICKNESS / 2 + 0.5;
  const rings = [[1.55, height * 0.72], [1.05, height * 0.56], [0.7, height * 0.46]].map(([radius, y]) => join(ring(radius, 0.24).translate(0, y, front + 0.2), rod(radius * 0.55, radius * 0.45, 0.4, 14).rotateX(Math.PI / 2).translate(0, y, front + 0.1)));
  return join(
    box(5.2, height, THICKNESS + 0.8).translate(0, height / 2, 0),
    box(6.6, 1.6, THICKNESS + 3).translate(0, 0.8, 0),
    box(5.8, height * 0.26, THICKNESS + 1.8).rotateX(-0.05).translate(0, height * 0.16, 0),
    box(6, 0.8, THICKNESS + 1.8).translate(0, height * 0.86, 0),
    boulder(1.6, 1.4, 1.2, 3).translate(1.9, 1.2, front + 1), ...rings,
  );
}

/** Bronze plates with golden lines that turn at right angles */
function paintGlobe(): Texture {
  const random = createRandom(17);
  const [width, height, cell] = [1024, 512, 32];
  const context = new OffscreenCanvas(width, height).getContext("2d")!;
  context.fillStyle = BRONZE;
  context.fillRect(0, 0, width, height);
  for (let index = 0; index < 500; index++) {
    context.fillStyle = `rgba(${random() < 0.5 ? "20, 24, 18" : "130, 135, 100"}, ${random() * 0.12})`;
    context.fillRect(random() * width, random() * height, 20 + random() * 90, 8 + random() * 40);
  }
  context.strokeStyle = GOLD;
  context.lineJoin = "miter";
  for (let index = 0; index < 30; index++) {
    let [x, y] = [(index % 15) * 70 + 20, index < 15 ? 200 : 312];
    const up = index < 15 ? -1 : 1;
    context.lineWidth = 6 + random() * 7;
    context.beginPath();
    context.moveTo(x, y);
    for (let step = 0; step < 5; step++) {
      if (step % 2 === 0) y += up * cell * (0.7 + random());
      else x += (random() < 0.5 ? -1 : 1) * cell * (0.8 + random());
      context.lineTo(x, y);
    }
    context.stroke();
  }
  context.fillStyle = GOLD;
  for (const y of [206, 226, 280, 300]) context.fillRect(0, y, width, 7);
  for (let x = 0; x < width; x += 128) context.fillRect(x + 20, 196, 40, 122);
  const texture = new CanvasTexture(context.canvas);
  texture.wrapS = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** What sticks out of a globe with this radius */
function fittings(radius: number): BufferGeometry {
  const clasps = Array.from({ length: 10 }, (_, index) => box(1.5, 2.5, 0.7).translate(0, 0, radius).rotateY((index / 10) * Math.PI * 2));
  return join(ring(radius, 0.3).rotateX(Math.PI / 2).translate(0, 0.7, 0), ring(radius, 0.3).rotateX(Math.PI / 2).translate(0, -0.7, 0), rod(1.5, 1.3, 1.6, 14).translate(0, radius + 0.4, 0), ring(1.4, 0.3).rotateX(Math.PI / 2).translate(0, radius + 1.2, 0), ...clasps);
}

export function buildObservatory({ stone, count, gap }: Observatory, site: Site, detail: Texture): Parts {
  const radius = site.radius + gap;
  const width = 2 * radius * Math.tan(Math.PI / count);
  const opening = width * 0.31;
  const [middle, height] = [opening * 0.68, opening * 1.68 + 5.5];
  const base = Math.min(site.surface, site.floor) - 0.2;
  const around = (distance: number, up: number, shift: number) => Array.from({ length: count }, (_, index) => {
    const angle = ((index + shift) / count) * Math.PI * 2;
    return placed(new Vector3(site.center.x + Math.cos(angle) * distance, base + up, site.center.z + Math.sin(angle) * distance), facingCenter(angle));
  });
  const wall = hideFromBehind(addDetail(new MeshStandardMaterial({ color: stone, roughness: 0.95 }), detail, 0.9));
  const bronze = hideFromBehind(new MeshStandardMaterial({ map: paintGlobe(), roughness: 0.55, metalness: 0.35 }));
  const gold = hideFromBehind(new MeshStandardMaterial({ color: GOLD, roughness: 0.5, metalness: 0.45 }));
  const size = opening * 0.96;
  /* each one is turned in another way, but still looks to the middle */
  const globes = around(radius + THICKNESS / 2 + size * 0.92, size * 0.8, 0).map((place, index) => place.multiply(new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromAxisAngle(UP, (((index * 0.37) % 1) - 0.5) * 1.6))));
  return still(
    repeat(arch(width, opening, middle, height), wall, around(radius, 0, 0)),
    repeat(pier(height), wall, around(radius / Math.cos(Math.PI / count) - 0.8, 0, 0.5)),
    repeat(new SphereGeometry(size, 40, 26), bronze, globes),
    repeat(fittings(size), gold, globes),
  );
}
