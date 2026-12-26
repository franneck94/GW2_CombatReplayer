/* Rock all around an arena: a wall with many single rocks in front of it, so that it does not look like one piece */
import { BufferAttribute, BufferGeometry, Color, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { crag, soften } from "../../figure/geometry.ts";
import { addRelief, type Relief } from "../../relief.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import { scatter, sizeOf, type PropKind } from "../props.ts";
import type { Site } from "../site.ts";
import { addHoles } from "./holes.ts";
import { clearView, still } from "./tools.ts";

/** With peaks it looks like mountains. */
export interface Cliffs {
  kind: "cliffs";
  color: number;
  /** Grows or lies on top of the rocks */
  moss?: number;
  /** How much of them it covers, from 0 to 1 */
  growth?: number;
  /** Layers of rock in another color, like in a canyon */
  layers?: Relief["layers"];
  /** Round holes in the rock. The size is that of large ones in meters. */
  holes?: number;
  /** Smaller numbers stretch the structure of the rock in this direction. */
  grain?: Relief["grain"];
  gap: number;
  height: number;
  peaks?: number;
  /** How much higher than wide the single rocks are */
  stretch?: number;
  /** The directions without a wall, in parts of a turn from the east over the south */
  open?: [from: number, to: number][];
  /** What grows on top of the wall */
  rim?: { kind: PropKind; color: number; count: number }[];
  /** Dead trunks that lie on the slope */
  trunks?: { color: number; count: number };
  /** Leaves that hang down from ledges */
  vines?: { color: number; count: number };
}

const ROWS = 18;
const ROCKS = 6;
/** How quickly the wall gets lower where it is open, in parts of a turn */
const END = 0.05;

/** From 0 where there is no wall to 1 */
function closedAt(open: NonNullable<Cliffs["open"]>, part: number): number {
  return open.reduce((closed, [from, to]) => {
    const middle = (from + to) / 2;
    const away = Math.abs(((((part - middle) % 1) + 1.5) % 1) - 0.5) - (to - from) / 2;
    return Math.min(closed, Math.max(0, away / END));
  }, 1);
}

/** Returns the place of the rock in a direction and at a part of its height. */
function planWall({ gap, height, peaks = 0, open = [] }: Cliffs, site: Site, seed: number): (part: number, up: number) => Vector3 {
  const [shape, crest] = [createCloudNoise(seed, 9, 4), createCloudNoise(seed + 1, 7, 4)];
  /* narrow and high, for the edges and gaps in the rock */
  const pillars = createCloudNoise(seed + 2, 37, 3);
  /* the noise is as high as it is wide */
  const tall = height / ((site.radius + gap) * Math.PI * 2);
  const base = Math.min(site.surface, site.floor) - 3;
  return (part, up) => {
    const angle = part * Math.PI * 2;
    const jagged = crest(part, 0.3);
    /* the rock stands on the hills around the arena */
    const foot = site.at(angle, gap, 0);
    const rise = site.groundAt(foot.x, foot.z) - site.surface;
    const top = site.floor + height * (0.72 + (jagged - 0.5) * 1.1 + (pillars(part, 0.5) - 0.5) * 0.3) * (1 - peaks) + height * peaks * Math.max(0.12, (jagged - 0.28) * 2.2);
    const end = base + (top - base) * closedAt(open, part);
    const ledge = Math.floor(up * 3 + shape(part, 0.8) * 3) * height * 0.035 * (1 - peaks);
    /* sharp edges where the noise is in its middle, like where water ran down */
    const ridge = 1 - Math.abs(pillars(part, up * tall * 0.4 + 0.2) - 0.5) * 4;
    const rough = (shape(part, up * tall) - 0.35) * height * 0.5 - ridge * height * (0.07 + peaks * 0.05);
    return site.at(angle, gap + Math.max(0, ledge + rough + up * height * (0.12 + peaks * 0.75)), rise + base + (end - base) * up);
  };
}

function buildWall(place: ReturnType<typeof planWall>, columns: number, height: number, site: Site): BufferGeometry {
  const positions: number[] = [];
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row <= ROWS; row++) {
      const point = place(column / columns, Math.min(1, row / (ROWS - 1)));
      /* the last row leads away, so that the top is not a thin edge */
      if (row === ROWS) point.lerp(site.center.clone().setY(point.y), -height * 0.35 / point.distanceTo(site.center)).y -= height * 0.12;
      positions.push(...point.toArray());
    }
  }
  const indices: number[] = [];
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < ROWS; row++) {
      const [start, next] = [column * (ROWS + 1) + row, ((column + 1) % columns) * (ROWS + 1) + row];
      indices.push(start, next, start + 1, start + 1, next, next + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(indices);
  const separate = geometry.toNonIndexed();
  return soften(separate, 0.55);
}

/** They stick out of the wall, larger ones further down. */
function buildRocks({ height, peaks = 0, stretch = 1.35, open = [] }: Cliffs, place: ReturnType<typeof planWall>, { center }: Site, around: number, material: MeshStandardMaterial, seed: number): InstancedMesh[] {
  const random = createRandom(seed);
  const places: { matrix: Matrix4; tint: Color }[][] = Array.from({ length: ROCKS }, () => []);
  const total = place(0, 1).y - place(0, 0).y;
  const size = height * 0.34;
  for (let up = 0.05; up < 0.95; up += (size * stretch * 0.62) / Math.max(total, height)) {
    const count = Math.round(around / (size * 0.8));
    for (let index = 0; index < count; index++) {
      const part = (index + random() * 0.9) / count;
      const [own, lean, turn] = [size * (0.45 + random() ** 2 * 1.35) * (1.2 - up * 0.45), (random() - 0.5) * 0.35, random() * Math.PI * 2];
      if (closedAt(open, part) < 0.7 || random() < peaks) continue;
      const point = place(part, Math.min(0.97, up + (random() - 0.5) * 0.12));
      /* a good part of it is inside of the wall */
      const away = Math.hypot(point.x - center.x, point.z - center.z);
      point.x += ((point.x - center.x) / away) * own * 0.2;
      point.z += ((point.z - center.z) / away) * own * 0.2;
      const rotation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), lean));
      places[Math.floor(random() * ROCKS)].push({ matrix: new Matrix4().compose(point, rotation, new Vector3(own, own * stretch * (0.8 + random() * 0.7), own)), tint: new Color().setScalar(0.78 + random() * 0.44) });
    }
  }
  return places.map((rocks, index) => {
    const mesh = new InstancedMesh(soften(crag(1, 1, 1, seed + index, 11 + index * 2, 5)), material, rocks.length);
    rocks.forEach(({ matrix, tint }, rock) => {
      mesh.setMatrixAt(rock, matrix);
      mesh.setColorAt(rock, tint);
    });
    mesh.receiveShadow = true;
    return mesh;
  });
}

/** On the edge of the wall and a bit behind it */
function buildRim({ rim = [], height, open = [] }: Cliffs, place: ReturnType<typeof planWall>, { center }: Site, seed: number): InstancedMesh[] {
  return rim.flatMap(({ kind, color, count }, index) => {
    const random = createRandom(seed + index * 13);
    const places: Matrix4[] = [];
    for (let plant = 0; plant < count; plant++) {
      const part = (plant + random() * 0.9) / count;
      if (closedAt(open, part) < 0.9) continue;
      const [back, size] = [random(), sizeOf(kind, random)];
      const point = place(part, 1);
      point.lerp(center.clone().setY(point.y), -(back * height * 0.32) / point.distanceTo(center)).y -= back * height * 0.11 + size * 0.25;
      places.push(new Matrix4().compose(point, new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), random() * Math.PI * 2), new Vector3(size, size, size)));
    }
    return scatter(kind, color, places, center, random);
  });
}

function buildTrunks({ trunks, open = [] }: Cliffs, place: ReturnType<typeof planWall>, { center }: Site, seed: number): InstancedMesh[] {
  if (!trunks) return [];
  const random = createRandom(seed + 91);
  const places: Matrix4[] = [];
  for (let trunk = 0; trunk < trunks.count; trunk++) {
    const part = (trunk + random() * 0.9) / trunks.count;
    if (closedAt(open, part) < 0.9) continue;
    const [point, size] = [place(part, 0.12 + random() * 0.8), sizeOf("fallenTrunks", random)];
    const inside = new Vector3(center.x - point.x, 0, center.z - point.z).normalize();
    const along = new Vector3(-inside.z, 0, inside.x).multiplyScalar(random() < 0.5 ? 1 : -1);
    const direction = along.multiplyScalar(0.3 + random() * 0.8).addScaledVector(inside, 0.15 + random() * 0.35).setY((random() - 0.35) * 1.5).normalize();
    point.addScaledVector(inside, 1.2);
    places.push(new Matrix4().compose(point, new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), direction), new Vector3(size, size, size)));
  }
  return scatter("fallenTrunks", trunks.color, places, center, random);
}

function buildVines({ vines, height, open = [] }: Cliffs, place: ReturnType<typeof planWall>, { center }: Site, seed: number): InstancedMesh[] {
  if (!vines) return [];
  const random = createRandom(seed + 57);
  const places: Matrix4[] = [];
  for (let vine = 0; vine < vines.count; vine++) {
    const part = (vine + random() * 0.9) / vines.count;
    if (closedAt(open, part) < 0.9) continue;
    const [point, size] = [place(part, 0.25 + random() * 0.72), (0.05 + random() * 0.07) * height];
    const inside = new Vector3(center.x - point.x, 0, center.z - point.z).normalize();
    /* in front of the rocks that stick out */
    point.addScaledVector(inside, height * 0.045);
    places.push(new Matrix4().compose(point, new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), inside), new Vector3(size, size * 1.2, size)));
  }
  return scatter("vines", vines.color, places, center, random);
}

export function buildCliffs(plan: Cliffs, site: Site): Parts {
  const { color, moss, growth = 0.42, layers, holes, grain, gap, height } = plan;
  const seed = Math.round(gap * 7 + height);
  const around = (site.radius + gap) * Math.PI * 2;
  const place = planWall(plan, site, seed);
  const surface = () => {
    const material = new MeshStandardMaterial({ color, roughness: 1 });
    addRelief(material, { contrast: 0.85, depth: 1.3, layers, grain, cover: moss === undefined ? undefined : { color: moss, amount: growth } });
    return clearView(holes ? addHoles(material, holes) : material, site.center);
  };
  const wall = new Mesh(buildWall(place, Math.min(420, Math.max(120, Math.round(around / 1.8))), height, site), surface());
  return still(wall, ...buildRocks(plan, place, site, around, surface(), seed), ...buildRim(plan, place, site, seed), ...buildTrunks(plan, place, site, seed), ...buildVines(plan, place, site, seed));
}
