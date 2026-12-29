/* What is around the Solitary Throne, see solitary-throne.ts: planets like blue marble, discs of white and gold, the rings of a giant armillary sphere, and the bridge to the gate of a palace */
import { Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, TorusGeometry, Vector3, type BufferGeometry } from "three";
import { around, both } from "../../actors/sculpture.ts";
import { ball, box, join, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import type { Site } from "../site.ts";
import { BRIDGE, PLANETS, SUNS, THRONE, type Body } from "../solitary-throne.ts";
import { clearView, placed, repeat, still } from "./tools.ts";

export interface Orrery {
  kind: "orrery";
  planet: number;
  gold: number;
  marble: number;
  /** Of the large rings, and of their edges */
  wood: number;
  light: number;
}

/** Everything is nearer and lower than in the game, as the camera of the replay looks down. */
const [NEAR, LOW] = [0.62, 0.34];
/** Of the large rings in meters */
const [SPHERE, BAND] = [150, 13];
const LATTICE = 72;

/** A flat band that goes around like the hoop of a barrel, upright, and its two edges */
function hoop(radius: number, width: number): [band: BufferGeometry, edges: BufferGeometry] {
  const half = width / 2;
  return [
    turned([[radius, -half], [radius + 1.4, -half], [radius + 1.4, half], [radius, half], [radius, -half]], 120),
    join(...[-half, half].map((up) => new TorusGeometry(radius + 0.3, 0.9, 6, 120).rotateX(Math.PI / 2).translate(0, up, 0))),
  ];
}

/** The gate of the palace, whose wings reach to both sides. It is as wide as in the game. */
function gate(): Record<"marble" | "gold" | "shine", BufferGeometry> {
  return {
    marble: join(
      ...both((side) => [box(5, 34, 9).translate(side * 9.5, 17, 0), turned([[2.6, 0], [2.6, 1.5], [1.7, 2.5], [1.5, 24], [2.6, 27]], 16).translate(side * 7.4, 0, 6.5)]).flat(),
      box(24, 7, 9).translate(0, 36, 0), box(12, 30, 1).translate(0, 16, -4), turned([[20, -4], [20, -1], [18, 0], [0, 0]], 40).translate(0, -0.3, -4),
    ),
    gold: join(
      ...both((side) => [
        /* feathers of gold, one above the other */
        ...[0, 1, 2].map((index) => tube([[side * 11, 24 + index * 6, 1], [side * (19 + index), 27 + index * 5, 2], [side * (31 - index * 5), 23 + index * 9, 0]], [3.4, 2.7, 0.1], 6)),
        tube([[side * 11.5, 2, 4], [side * 13, 12, 5], [side * 11, 24, 5], [side * 4, 44, 4], [0, 50, 3]], [1.6, 1.2, 1.2, 1, 0.2], 7),
      ]).flat(),
      ring(6.6, 0.8, Math.PI).translate(0, 25, 5), ...both((side) => [box(1.4, 25, 1.4).translate(side * 6.6, 12.5, 5)]).flat(), new TorusGeometry(19.4, 0.8, 6, 60).rotateX(Math.PI / 2).translate(0, -1, -4),
    ),
    shine: join(rod(6, 6, 0.4, 24).rotateX(Math.PI / 2).translate(0, 25, -3), box(12, 25, 0.4).translate(0, 12.5, -3)),
  };
}

export function buildOrrery({ planet, gold, marble, wood, light }: Orrery, site: Site): Parts {
  const { center } = site;
  const clear = <M extends MeshStandardMaterial>(material: M) => clearView(material, center);
  /* not as shiny as real metal, as the light of the whole scene would be in it */
  const metal = addRelief(new MeshStandardMaterial({ color: gold, roughness: 0.6, metalness: 0.35 }), { contrast: 0.6, depth: 0.5 });
  const pale = addRelief(new MeshStandardMaterial({ color: marble, roughness: 0.6 }), { contrast: 0.4, depth: 0.4 });
  const glow = new MeshStandardMaterial({ color: light, emissive: light, emissiveIntensity: 0.6 });
  const at = ({ x, y, radius, up }: Body) => {
    const size = radius * METERS * NEAR;
    return placed(new Vector3(center.x + (x - THRONE.x) * METERS * NEAR, site.floor + up * METERS * LOW, center.z - (y - THRONE.y) * METERS * NEAR), new Quaternion().setFromAxisAngle(new Vector3(0.6, 0.2, 0.7).normalize(), x % 3), size);
  };

  const planets = PLANETS.map(at);
  const water = addRelief(new MeshStandardMaterial({ color: planet, emissive: planet, emissiveIntensity: 0.28, roughness: 0.3 }), { contrast: 1.2, depth: 0.3, isBody: true, layers: { color: 0x7fd0e4, size: 0.9 }, grain: [0.6, 1, 0.6] });
  const meridians = join(...[0, 1].map((index) => new TorusGeometry(1.01, 0.012, 5, 48).rotateY((index * Math.PI) / 2)), new TorusGeometry(1.01, 0.012, 5, 48).rotateX(Math.PI / 2));
  const orbits = PLANETS.filter(({ hasRing }) => hasRing).map(at);
  const orbit = join(...[1.24, 1.32].map((size) => new TorusGeometry(size, 0.03, 6, 48).rotateX(Math.PI / 2 - 0.3)));

  const suns = SUNS.map((sun) => new Matrix4().setPosition(new Vector3().setFromMatrixPosition(at(sun))).scale(new Vector3(1, 1, 1).multiplyScalar(sun.radius * METERS * NEAR)));
  const sun = [
    turned([[0, 0.02], [0.72, 0.02], [0.96, 0], [0.96, -0.07], [0.5, -0.16], [0, -0.2]], 56),
    join(...[0.78, 0.97].map((size) => new TorusGeometry(size, 0.02, 6, 56).rotateX(Math.PI / 2)), ...around(24, (angle) => ball(0.02, 1).translate(0.87, 0.02, 0).rotateY(angle))),
  ];

  /* two upright rings that cross above and below, and a lattice of gold between them */
  const sphere = new Group();
  sphere.position.set(center.x, site.floor - 10, center.z);
  const plank = addRelief(new MeshStandardMaterial({ color: wood, roughness: 0.85, side: 2 }), { contrast: 0.9, depth: 0.8, grain: [0.5, 1, 0.5] });
  const rim = new MeshStandardMaterial({ color: 0x1c5f9c, emissive: 0x1c6fb0, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.3 });
  [[SPHERE, 0], [SPHERE * 0.92, Math.PI / 2]].forEach(([radius, angle]) => {
    const [band, edges] = hoop(radius, BAND).map((part) => part.rotateX(Math.PI / 2).rotateY(angle));
    sphere.add(new Mesh(band, plank), new Mesh(edges, rim));
  });
  const flat = SPHERE * 1.08;
  const piece = (Math.PI * 2 * flat) / LATTICE;
  const bars = join(...[-1, 1].map((side) => box(piece * 1.05, 1.4, 1.4).translate(0, 0, side * 7)), ring(3.2, 0.7).rotateX(Math.PI / 2), ...[-1, 1].flatMap((side) => [-1, 1].map((end) => tube([[end * piece * 0.5, 0, side * 6.6], [end * piece * 0.32, 0, side * 2], [end * 2, 0, side * 2.6]], [0.6, 0.6, 0.4], 5))));
  sphere.add(repeat(bars, metal, around(LATTICE, (angle) => new Matrix4().makeRotationY(angle).multiply(new Matrix4().makeTranslation(0, 0, flat)))));

  /* the blades on the floor go on a bit over its edge */
  const tips = around(8, (angle) => placed(new Vector3(center.x + Math.cos(angle + Math.PI / 8) * site.radius, site.floor, center.z + Math.sin(angle + Math.PI / 8) * site.radius), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -angle - Math.PI / 8)));
  const tip = join(rod(0.62, 0.05, 6.4, 4).rotateY(Math.PI / 4).rotateZ(-Math.PI / 2).scale(1, 0.55, 1).translate(1.4, 0, 0));

  const way = new Group();
  way.position.set(center.x, site.floor - 0.35, center.z);
  const [start, end, wide] = [THRONE.radius * METERS - 0.4, (THRONE.y - BRIDGE.end) * METERS, BRIDGE.width * METERS];
  const [middle, long] = [(start + end) / 2, end - start];
  const posts = around(9, (_, index = 0) => index).flatMap((index) => both((side) => [turned([[0.55, 0], [0.55, 0.3], [0.32, 0.5], [0.32, 1.7], [0.5, 1.9], [0, 2.3]], 10).translate((side * wide) / 2, 0.2, start + ((index + 0.5) / 9) * long)]).flat());
  way.add(
    new Mesh(join(box(wide, 0.7, long).translate(0, -0.1, middle), ...posts), clear(pale.clone())),
    new Mesh(join(...both((side) => [box(0.5, 0.5, long).translate((side * wide) / 2, 0.32, middle), box(0.2, 0.05, long).translate(side * wide * 0.32, 0.27, middle)]).flat(), ...[0.2, 0.5, 0.8].map((part) => ring(1.7, 0.12).scale(1, 1.5, 0.3).rotateX(Math.PI / 2).translate(0, 0.27, start + part * long))), clear(metal.clone())),
  );
  const portal = gate();
  const front = new Matrix4().makeRotationY(Math.PI).setPosition(center.x, site.floor, center.z + (THRONE.y - BRIDGE.gate) * METERS * 0.8);
  way.traverse((part) => (part.receiveShadow = true));

  return still(
    way, sphere,
    repeat(ball(1, 5), water, planets), repeat(meridians, glow, planets), repeat(orbit, rim, orbits),
    repeat(sun[0], pale, suns), repeat(sun[1], metal, suns), repeat(tip, metal, tips, true),
    repeat(portal.marble, pale, [front]), repeat(portal.gold, metal, [front]), repeat(portal.shine, new MeshStandardMaterial({ color: 0x102a4a, emissive: light, emissiveIntensity: 0.35 }), [front]),
  );
}
