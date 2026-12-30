/* What is left of a castle that broke into pieces: floors of plates and gravel that hang in the air on ragged masonry, stairs, pillars, arches full of magic, and a tower out of giant heads */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, ShapeUtils, Vector2, Vector3 } from "three";
import { boulder, box, cone, join, ring, rod, soften, surface, tube, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import type { Parts } from "../fixtures/parts.ts";
import { createCloudNoise, createRandom } from "../random.ts";
import type { Site } from "../site.ts";
import { brickMaterial } from "./bricks.ts";
import { clearView, still } from "./tools.ts";

type Place = [x: number, y: number];

/** All sizes are in inches of the game, and the heights are those above the floor. */
export interface Isles {
  kind: "isles";
  stone: number;
  moss: number;
  glow: number;
  /** Without its thickness it is as thick as usual. Around the open ones there are no loose stones. */
  isles: { outline: Place[]; height: number | ((x: number, y: number) => number); thick?: number; isOpen?: boolean }[];
  stairs: { line: [...Place, height: number][]; width: number }[];
  pillars: { place: Place; radius: number; bottom: number; top: number }[];
  /** With a turn in degrees. Their middle glows. */
  arches: { place: Place; height: number; width: number; tall: number; turn: number }[];
  heads: { place: Place; radius: number; bottom: number; top: number }[];
  /** Bowls of iron with a fire, that throw warm light on the floor */
  braziers: { place: Place; height: number }[];
}

const THICK = 330;
/** Of the whirl in an arch */
const DARK = 0x1c0c38;
/** In meters */
const [STEP, RISE, EDGE] = [2.2, 0.42, 1.5];

export function buildIsles({ stone, moss, glow, isles, stairs, pillars, arches, heads, braziers }: Isles, site: Site): Parts {
  const random = createRandom(821);
  const [ragged, broad] = [createCloudNoise(83, 11, 3), createCloudNoise(84, 6, 3)];
  const [blocks, smooth, light, eyes]: BufferGeometry[][] = [[], [], [], []];
  const near = ([x, y]: Place, height: number) => new Vector3(x * METERS - site.center.x, height * METERS, -y * METERS - site.center.z);
  const [tops, sides]: { positions: number[]; uvs: number[] }[] = [{ positions: [], uvs: [] }, { positions: [], uvs: [] }];
  const add = ({ positions, uvs }: typeof tops, place: Vector3, u: number, v: number) => {
    positions.push(place.x, place.y, place.z);
    uvs.push(u, v);
  };
  const [tint, white, violet] = [new Color(), new Color(0xc9bbe8), new Color(glow)];
  const ends = stairs.flatMap(({ line, width }) => [line[0], line[line.length - 1]].map(([x, y, height]) => ({ place: near([x, y], height), reach: (width / 2) * METERS + 1 })));

  for (const { outline, height, thick = THICK, isOpen } of isles) {
    const heightAt = typeof height === "number" ? () => height : height;
    const corners = outline.map((place) => near(place, heightAt(...place)));
    const flat = corners.map(({ x, z }) => new Vector2(x, z));
    const isClockwise = ShapeUtils.isClockWise(flat);
    for (const face of ShapeUtils.triangulateShape(flat, [])) {
      const [a, b, c] = face.map((index) => corners[index]);
      const isDown = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x) > 0;
      for (const corner of isDown ? [a, c, b] : [a, b, c]) add(tops, corner, corner.x, corner.z);
    }

    /* the masonry below it gets narrower in steps, and is deepest around the middle */
    const middle = corners.reduce((sum, corner) => sum.add(corner), new Vector3()).divideScalar(corners.length);
    const rim = corners.flatMap((from, index) => {
      const to = corners[(index + 1) % corners.length];
      const count = Math.max(1, Math.round(from.distanceTo(to) / STEP));
      return Array.from({ length: count }, (_, step) => from.clone().lerp(to, step / count));
    });
    const deep = thick * METERS;
    const rows: [inside: number, down: number][] = [[0, 0], [0, 0.42], [0.05, 0.44], [0.06, 0.75], [0.2, 0.8], [0.24, 1.05], [0.5, 1.15], [0.56, 1.5], [1, 1.6]];
    const wall = rim.map((place) => rows.map(([inside, down], row) => {
      const own = place.clone().lerp(middle, inside);
      const rough = row === 0 ? 1 : 0.45 + Math.round((ragged(own.x / 46 + 0.5, own.z / 46 + 0.5) * 0.6 + broad(own.x / 120 + 0.5, own.z / 120 + 0.5) * 0.4) * 9) / 9 * 1.15;
      return own.setY(place.y + (middle.y - place.y) * inside - down * deep * rough);
    }));
    let walked = 0;
    wall.forEach((column, index) => {
      const next = wall[(index + 1) % wall.length];
      const wide = rim[index].distanceTo(rim[(index + 1) % rim.length]);
      let [left, right] = [0, 0];
      for (let row = 0; row < rows.length - 1; row++) {
        const [a, b, c, d] = [column[row], next[row], next[row + 1], column[row + 1]];
        const [downLeft, downRight] = [left + a.distanceTo(d), right + b.distanceTo(c)];
        const [one, two, three, four]: [Vector3, number, number][] = [[a, walked, left], [b, walked + wide, right], [c, walked + wide, downRight], [d, walked, downLeft]];
        for (const corner of isClockwise ? [one, three, two, one, four, three] : [one, two, three, one, three, four]) add(sides, ...corner);
        [left, right] = [downLeft, downRight];
      }
      walked += wide;
    });
    if (isOpen) continue;

    /* what is left of the walls around it */
    corners.forEach((from, index) => {
      const to = corners[(index + 1) % corners.length];
      const along = to.clone().sub(from);
      const [length, turn] = [along.length(), Math.atan2(-along.z, along.x)];
      const count = Math.floor(length / EDGE);
      const inside = new Vector3(-along.z, 0, along.x).normalize().multiplyScalar(isClockwise ? -0.45 : 0.45);
      for (let block = 0; block < count; block++) {
        const place = from.clone().lerp(to, (block + 0.5) / count).add(inside);
        if (ends.some((end) => end.place.distanceTo(place) < end.reach)) continue;
        const high = Math.floor(Math.max(0, ragged(place.x / 34 + 0.5, place.z / 34 + 0.5) - 0.36) * 9);
        for (let row = 0; row < Math.min(3, high); row++) blocks.push(box(length / count - 0.06, 0.62, 0.8 + random() * 0.25).rotateY(turn + (random() - 0.5) * 0.1).translate(place.x, place.y + 0.3 + row * 0.64, place.z));
        if (random() < 0.05) blocks.push(boulder(0.5 + random() * 0.6, 0.35 + random() * 0.4, 0.5 + random() * 0.5, block + index).translate(place.x + inside.x * (3 + random() * 5), place.y + 0.15, place.z + inside.z * (3 + random() * 5)));
      }
    });
  }

  for (const { line, width } of stairs) line.slice(1).forEach((end, index) => {
    const [from, to] = [line[index], end].map(([x, y, height]) => near([x, y], height));
    const along = to.clone().sub(from);
    const [flat, turn] = [Math.hypot(along.x, along.z), Math.atan2(-along.z, along.x)];
    const count = Math.max(1, Math.round(Math.abs(along.y) / RISE));
    for (let step = 0; step < count; step++) {
      const place = from.clone().lerp(to, (step + 0.5) / count);
      blocks.push(box(flat / count + 0.25, 1.3 + random() * 0.8, width * METERS * (0.96 + random() * 0.08)).translate(0, -0.72, 0).rotateY(turn).translate(place.x, place.y, place.z));
    }
  });

  for (const { place, radius: inches, bottom, top } of pillars) {
    const [middle, radius, high] = [near(place, bottom), inches * METERS, (top - bottom) * METERS];
    const shaft = join(
      rod(radius, radius * 0.92, high, 20).translate(0, high / 2, 0), ...Array.from({ length: 12 }, (_, index) => rod(radius * 0.12, radius * 0.11, high - radius, 6).translate(0, high / 2, radius * 0.95).rotateY((index / 12) * Math.PI * 2)),
      turned([[radius, high - radius * 1.2], [radius * 1.35, high - radius * 0.7], [radius * 1.35, high - radius * 0.3], [radius * 1.5, high - radius * 0.2], [radius * 1.5, high], [0, high]], 20), cone(radius * 1.05, radius * 2.2, 9).rotateX(Math.PI).translate(0, -radius * 1.05, 0),
    );
    smooth.push(shaft.translate(middle.x, middle.y, middle.z));
  }

  for (const { place, height, width, tall, turn } of arches) {
    const [middle, half] = [near(place, height), (width / 2) * METERS];
    const spring = tall * METERS - half;
    const frame = (reach: number, thickness: number, ahead: number) => join(ring(reach, thickness, Math.PI).translate(0, spring, ahead), ...[-1, 1].map((side) => rod(thickness, thickness, spring, 8).translate(side * reach, spring / 2, ahead)));
    const [put, angle] = [(part: BufferGeometry) => part.rotateY(angle).translate(middle.x, middle.y, middle.z), (turn * Math.PI) / 180];
    smooth.push(put(join(...[-0.9, 0, 0.9].map((ahead) => frame(half + 0.5, 0.55, ahead)), ...[-1, 1].map((side) => box(1.7, 1, 3).translate(side * (half + 0.5), 0.5, 0)))));
    /* a dark whirl in the middle of white light */
    light.push(put(surface(64, 18, (u, v) => {
      const angle = (u === 1 ? 0 : u) * Math.PI * 2;
      const [aside, up] = [Math.cos(angle), Math.sin(angle)];
      const heart = spring * 0.75;
      const reach = up >= 0 ? (Math.hypot(aside * half, up * (spring + half - heart))) : Math.min(half / Math.max(0.001, Math.abs(aside)), heart / -up);
      const twist = Math.sin(angle * 3 + v * 9) * 0.5 + 0.5;
      tint.set(DARK).lerp(white, Math.min(1, Math.max(0, v * 2.1 - 0.45 - twist * 0.7)));
      if (v > 0.6) tint.lerp(violet, (v - 0.6) * 2.4);
      return [[aside * reach * v, heart + up * reach * v, Math.sin(v * Math.PI) * 0.25], tint];
    })));
  }

  for (const { place, radius: inches, bottom, top } of heads) {
    const [middle, radius, high] = [near(place, bottom), inches * METERS, (top - bottom) * METERS];
    const size = radius * 1.25;
    const column = high - size * 6.4;
    const put = (pile: BufferGeometry[], part: BufferGeometry, up: number, turn: number, lean = 0) => pile.push(part.rotateX(lean).rotateY(turn).translate(middle.x, middle.y + up, middle.z));
    put(smooth, join(
      rod(radius * 0.9, radius * 0.72, column, 24).translate(0, column / 2, 0), ...Array.from({ length: 14 }, (_, index) => rod(radius * 0.11, radius * 0.09, column, 6).translate(0, column / 2, radius * 0.82).rotateY((index / 14) * Math.PI * 2)),
      ...[0.08, 0.4, 0.42, 0.72, 0.98].map((part) => rod(radius * 1.02, radius * 1.02, radius * 0.16, 24).translate(0, column * part, 0)), cone(radius, radius * 4, 11).rotateX(Math.PI).translate(0, -radius * 2, 0),
    ), 0, 0);
    /* three heads with high crowns on top of each other, each one looks to another side */
    [[0, 0.5], [1.95, 2.7], [3.9, 4.6]].forEach(([up, turn], index) => {
      const own = size * (1 - index * 0.1);
      const head = join(
        soften(boulder(own * 0.72, own * 1.05, own * 0.78, 41, 0.03), 0.6).translate(0, own * 0.95, 0), tube([[0, own * 1.35, own * 0.7], [0, own * 0.95, own * 0.86], [0, own * 0.72, own * 0.78]], [own * 0.07, own * 0.1, own * 0.13], 6),
        box(own * 0.42, own * 0.07, own * 0.2).translate(0, own * 0.52, own * 0.68), cone(own * 0.28, own * 0.6, 7).rotateX(Math.PI).translate(0, own * 0.05, own * 0.48),
        ...[-1, 1].flatMap((side) => [
          box(own * 0.42, own * 0.1, own * 0.2).rotateZ(side * 0.32).translate(side * own * 0.3, own * 1.4, own * 0.68),
          tube([[side * own * 0.62, own * 0.35, own * 0.35], [side * own * 0.82, own * 1.1, own * 0.2], [side * own * 0.98, own * 1.9, -own * 0.05], [side * own * 0.72, own * 2.6, -own * 0.3]], [own * 0.1, own * 0.27, own * 0.24, own * 0.02], 7),
          tube([[side * own * 0.35, own * 1.6, own * 0.5], [side * own * 0.5, own * 2.1, own * 0.45], [side * own * 0.3, own * 2.75, own * 0.2]], [own * 0.16, own * 0.18, own * 0.02], 6),
        ]),
        rod(own * 0.8, own * 0.62, own * 0.6, 14).translate(0, own * 1.85, -own * 0.08), tube([[0, own * 1.5, own * 0.72], [0, own * 2.2, own * 0.6], [0, own * 3, own * 0.1]], [own * 0.13, own * 0.2, own * 0.02], 7),
      );
      put(smooth, head, column + up * size, turn);
      put(eyes, join(...[-1, 1].map((side) => boulder(own * 0.13, own * 0.055, own * 0.08, 5, 0).rotateZ(side * 0.25).translate(side * own * 0.3, own * 1.22, own * 0.71))), column + up * size, turn);
    });
  }

  const [iron, flames, shine]: BufferGeometry[][] = [[], [], []];
  for (const { place, height } of braziers) {
    const { x, y, z } = near(place, height);
    iron.push(join(turned([[0, 1.5], [0.7, 1.55], [1.15, 2.1], [1, 2.15], [0, 1.8]], 14), ...[0, 1, 2].map((leg) => tube([[0.25, 1.6, 0], [0.55, 0.8, 0], [1.05, 0, 0]], [0.1, 0.09, 0.12], 5).rotateY((leg / 3) * Math.PI * 2))).translate(x, y, z));
    flames.push(join(...Array.from({ length: 7 }, (_, index) => cone(0.34 - index * 0.02, 1.1 + random() * 1.3, 5).rotateZ((random() - 0.5) * 0.3).translate((random() - 0.5) * 1.1, 2.7, (random() - 0.5) * 1.1))).translate(x, y, z));
    shine.push(surface(40, 8, (u, v) => {
      const angle = (u === 1 ? 0 : u) * Math.PI * 2;
      tint.set(0xff7a30).multiplyScalar(0.62 * (1 - v) ** 1.7);
      return [[Math.cos(angle) * v * 11, 0.05, -Math.sin(angle) * v * 11], tint];
    }).translate(x, y, z));
  }

  const geometryOf = ({ positions, uvs }: typeof tops) => {
    const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(positions), 3)).setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
    geometry.computeVertexNormals();
    return geometry;
  };
  const cover = { color: moss, amount: 0.24, size: 4 };
  const [plates, masonry] = [
    brickMaterial({ tint: [226, 11, 43], spread: 0.3, joint: "#15151b", length: [2.6, 5], row: 2.8, gap: 0.06, size: 22, dirt: { colors: ["#40372c", "#75685a"], amount: 0.5 } }, { contrast: 0.5, depth: 0.5 }),
    brickMaterial({ tint: [232, 10, 36], spread: 0.55, joint: "#121118", length: [0.8, 2.2], row: 0.66, gap: 0.05, size: 15, dirt: { colors: ["#1f2318", "#454e2c"], amount: 0.16 } }, { contrast: 0.7, depth: 0.7 }),
  ];
  const solid = [
    /* the ground below the players never disappears */
    new Mesh(geometryOf(tops), plates), new Mesh(geometryOf(sides), masonry),
    new Mesh(join(...blocks), clearView(addRelief(new MeshStandardMaterial({ color: stone, roughness: 0.95 }), { contrast: 0.9, cover }), site.view)),
    ...(smooth.length > 0 ? [new Mesh(join(...smooth), clearView(addRelief(new MeshStandardMaterial({ color: new Color(stone).multiplyScalar(0.86), roughness: 0.92 }), { contrast: 0.6, depth: 0.7, cover: { ...cover, amount: 0.12 } }), site.view))] : []),
  ];
  for (const mesh of solid) mesh.castShadow = mesh.receiveShadow = true;
  const bright = [light, eyes].filter((pile) => pile.length > 0).map((pile) => new Mesh(join(...pile), clearView(new MeshBasicMaterial({ color: pile === eyes ? 0xff6aa8 : 0xffffff, vertexColors: pile === light, side: DoubleSide }), site.view)));
  if (braziers.length > 0) {
    solid.push(new Mesh(join(...iron), addRelief(new MeshStandardMaterial({ color: 0x25252b, roughness: 0.6, metalness: 0.4 }))));
    bright.push(new Mesh(join(...flames), new MeshBasicMaterial({ color: 0xffa040 })), new Mesh(join(...shine), new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false })));
  }
  for (const mesh of [...solid, ...bright]) mesh.position.set(site.center.x, site.floor, site.center.z);
  return still(...solid, ...bright);
}
