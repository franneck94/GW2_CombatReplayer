/* Trees, ferns and grass. The leaves are single flat pieces, but the light falls on them as if they were one round shape. */
import { BufferAttribute, BufferGeometry, Vector3 } from "three";
import { ball, bowl, join, rod, tube } from "../figure/geometry.ts";

type Random = () => number;
type Point = [x: number, y: number, z: number];
const UP = new Vector3(0, 1, 0);

/** Can be seen from both sides, always with the same light */
class Leaves {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];

  /** The shade goes from 0 for black to 1. */
  add(corners: Vector3[], normal: Vector3, shades: number[]): void {
    for (let index = 1; index < corners.length - 1; index++) {
      for (const corner of [0, index, index + 1, 0, index + 1, index]) {
        this.positions.push(...corners[corner].toArray());
        this.normals.push(...normal.toArray());
        this.colors.push(shades[corner], shades[corner], shades[corner]);
      }
    }
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(this.normals), 3));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(this.colors), 3));
    return geometry;
  }
}

const direction = (random: Random) => new Vector3().setFromSphericalCoords(1, Math.acos(random() * 2 - 1), random() * Math.PI * 2);

/** Balls full of leaves. Those further inside and below get less light. */
function crown(random: Random, balls: [center: Point, radius: number][], density: number, size: number): BufferGeometry {
  const leaves = new Leaves();
  for (const [center, radius] of balls) {
    const middle = new Vector3(...center);
    for (let index = 0; index < density * radius * radius; index++) {
      const out = direction(random);
      const place = middle.clone().addScaledVector(out, radius * (0.62 + random() * 0.45)).setY(center[1] + out.y * radius * (0.55 + random() * 0.3));
      const shade = 0.42 + 0.5 * Math.max(0, out.y * 0.6 + 0.4) + random() * 0.2;
      /* a few pointed leaves on one twig */
      for (let leaf = 0; leaf < 3; leaf++) {
        const along = direction(random).addScaledVector(out, 0.8).normalize();
        const across = along.clone().cross(direction(random)).normalize();
        const own = size * (0.7 + random() * 0.7);
        const tip = place.clone().addScaledVector(along, own);
        const wide = place.clone().addScaledVector(along, own * 0.42);
        leaves.add([place, wide.clone().addScaledVector(across, own * 0.26), tip, wide.clone().addScaledVector(across, -own * 0.26)], out.clone().setY(out.y + 0.35).normalize(), [shade * 0.6, shade, shade * 1.1, shade]);
      }
    }
  }
  return leaves.build();
}

export function tree(random: Random): [trunk: BufferGeometry, leaves: BufferGeometry] {
  const bend = (random() - 0.5) * 0.8;
  const trunk = tube([[0, -0.4, 0], [bend * 0.3, 1.6, 0.1], [bend, 3.6, 0], [bend * 1.2, 5.4, 0.1]], [0.42, 0.3, 0.24, 0.12], 8);
  const branches = [0, 1, 2, 3].map((index) => {
    const [turn, length] = [(index * Math.PI) / 2 + random(), 1.5 + random() * 0.8];
    return tube([[0, 0, 0], [length * 0.5, length * 0.55, 0], [length, length * 0.8, 0]], [0.14, 0.09, 0.03], 5).rotateY(turn).translate(bend, 3.4 + index * 0.35, 0);
  });
  const roots = [0, 1, 2, 3, 4].map((index) => tube([[0.2, 0.5, 0], [0.5, 0.1, 0], [0.95, -0.2, 0]], [0.16, 0.12, 0.03], 5).rotateY(index * 1.26 + random() * 0.6));
  const balls = Array.from({ length: 7 }, (): [Point, number] => [[bend + (random() - 0.5) * 3.8, 4.9 + random() * 2.4, (random() - 0.5) * 3.8], 1.1 + random() * 0.8]);
  return [join(trunk, ...branches, ...roots), crown(random, balls, 24, 0.62)];
}

/** Long leaves of many small ones that hang down, starting at the height 0 */
export function fronds(random: Random, count: number, length: number): BufferGeometry {
  const leaves = new Leaves();
  for (let index = 0; index < count; index++) {
    const own = length * (0.8 + random() * 0.4);
    const rise = 0.35 + random() * 0.6;
    const turn = ((index + random() * 0.6) / count) * Math.PI * 2;
    const out = new Vector3(Math.sin(turn), 0, Math.cos(turn));
    const side = new Vector3(out.z, 0, -out.x);
    const spine = (part: number) => out.clone().multiplyScalar(own * part * (1 - part * 0.25)).setY(own * (part * rise - part ** 2 * (rise + 0.45)));
    const steps = 11;
    for (let step = 0; step < steps; step++) {
      const part = (step + 0.4) / steps;
      const wide = own * 0.24 * Math.sin(Math.min(1, part * 1.05 + 0.14) * Math.PI) + own * 0.03;
      const [root, next, far] = [spine(part), spine(part + 0.75 / steps), spine(Math.min(1, part + 2.2 / steps))];
      for (const hand of [1, -1]) {
        const tip = far.clone().addScaledVector(side, wide * hand).setY(far.y - wide * 0.55);
        leaves.add([root, tip, next], new Vector3(side.x * hand * 0.45 + out.x * 0.2, 0.85, side.z * hand * 0.45 + out.z * 0.2).normalize(), [0.62, 1.05, 0.8]);
      }
    }
  }
  return leaves.build();
}

/** An old tree whose crown is wide and flat, in several layers */
export function canopy(random: Random): [trunk: BufferGeometry, leaves: BufferGeometry] {
  const arms = Array.from({ length: 7 }, (_, index) => {
    const [turn, length] = [(index / 7) * Math.PI * 2 + random() * 0.6, 3.5 + random() * 3];
    return tube([[0, 3, 0], [length * 0.3, 4.1, 0], [length * 0.7, 4.3, 0.3], [length, 5, 0]], [0.3, 0.2, 0.12, 0.03], 5).rotateY(turn);
  });
  const balls = Array.from({ length: 20 }, (_, index): [Point, number] => {
    const [turn, out] = [index * 2.4 + random(), 6.2 * Math.sqrt((index + 0.5) / 20)];
    return [[Math.cos(turn) * out, 5.4 - out * 0.16 + random() * 0.9, Math.sin(turn) * out * 0.8], 1.3 + random() * 0.6];
  });
  return [join(tube([[0.6, -2, 0.3], [0.2, 0.5, 0], [-0.3, 2, 0.2], [0, 3.4, 0]], [0.7, 0.5, 0.42, 0.3], 8), ...arms), crown(random, balls, 26, 0.5)];
}

/** A flower with broad pointed petals that opens to +z, light at the tips */
export function lily(random: Random): BufferGeometry {
  const leaves = new Leaves();
  for (let petal = 0; petal < 8; petal++) {
    const [turn, own, open] = [(petal / 8) * Math.PI * 2 + random() * 0.3, 0.8 + random() * 0.35, petal % 2 ? 0.55 : 0.25];
    const [out, side] = [new Vector3(Math.cos(turn), Math.sin(turn), 0), new Vector3(-Math.sin(turn), Math.cos(turn), 0)];
    const at = (away: number, across: number, up: number) => out.clone().multiplyScalar(own * away).addScaledVector(side, own * across).setZ(own * up);
    for (const hand of [1, -1]) leaves.add([at(0.05, 0, 0), at(0.5, 0.2 * hand, open + 0.08), at(1, 0, open * 0.9), at(0.5, 0, open - 0.04)], out.clone().multiplyScalar(-0.25).addScaledVector(side, -0.35 * hand).setZ(0.85).normalize(), [0.35, 0.9, 2.2, 0.6]);
  }
  return leaves.build();
}

export function palm(random: Random): [trunk: BufferGeometry, leaves: BufferGeometry] {
  const [bend, height] = [0.5 + random() * 1.4, 7 + random() * 3];
  const place = (part: number): Point => [bend * part ** 2, height * part - 0.2, 0];
  const rings = Array.from({ length: 13 }, (_, index) => rod(0.27 - index * 0.011, 0.31 - index * 0.012, height / 13 + 0.03, 8).rotateZ(-Math.atan2(2 * bend * ((index + 0.5) / 13), height)).translate(...place((index + 0.5) / 13)));
  return [join(...rings), fronds(random, 13, 3.7).translate(...place(1))];
}

/** Strands with small leaves that hang down from the height 0, in front of a wall that looks along +z */
export function vine(random: Random): BufferGeometry {
  const leaves = new Leaves();
  const leaf = (place: Vector3, size: number, shade: number) => {
    const along = new Vector3((random() - 0.5) * 1.7, -0.45 - random() * 0.8, 0.25 + random() * 0.7).normalize();
    const across = new Vector3(along.y, -along.x, (random() - 0.5) * 0.9).normalize();
    const wide = place.clone().addScaledVector(along, size * 0.45);
    leaves.add([place, wide.clone().addScaledVector(across, size * 0.4), place.clone().addScaledVector(along, size), wide.clone().addScaledVector(across, -size * 0.4)], new Vector3((random() - 0.5) * 0.7, 0.55, 0.75).normalize(), [shade * 0.55, shade, shade * 1.1, shade]);
  };
  /* dense where they start */
  for (let index = 0; index < 46; index++) leaf(new Vector3((random() - 0.5) * 2.5, 0.25 - random() ** 2 * 0.9, 0.05 + random() * 0.35), 0.24 + random() * 0.16, 0.55 + random() * 0.5);
  for (let strand = 0; strand < 9; strand++) {
    const [x, length, sway] = [(random() - 0.5) * 2.2, 1 + random() ** 1.4 * 4.2, random() * 6];
    const count = Math.round(length / 0.12);
    for (let index = 0; index < count; index++) {
      const down = (index + random()) / count;
      const place = new Vector3(x + Math.sin(down * 3.4 + sway) * 0.14 + (random() - 0.5) * 0.16, -down * length, 0.06 + random() * 0.2);
      leaf(place, (0.18 + random() * 0.15) * (1.1 - down * 0.4), 0.45 + random() * 0.55);
    }
  }
  return leaves.build();
}

/** Only leaves, for bushes and ivy. It is about 3 meters wide. Far away fewer and larger leaves look the same. */
export function bush(random: Random, density = 40, size = 0.42): BufferGeometry {
  return crown(random, Array.from({ length: 8 }, (): [Point, number] => [[(random() - 0.5) * 2.2, 0.4 + (random() - 0.5) * 1.1, (random() - 0.5) * 2.2], 0.6 + random() * 0.4]), density, size);
}

/** Thin green stems with rings, and tufts of long leaves in their upper half */
export function bamboo(random: Random): [stems: BufferGeometry, leaves: BufferGeometry] {
  const leaves = new Leaves();
  const stems = Array.from({ length: 9 }, () => {
    const [x, z, height, turn, lean] = [(random() - 0.5) * 2.6, (random() - 0.5) * 2.6, 8 + random() * 5, random() * Math.PI * 2, 0.4 + random() * 1.8];
    const place = (part: number): Point => [x + Math.cos(turn) * lean * part ** 2, height * part - 0.2, z + Math.sin(turn) * lean * part ** 2];
    const joints = Array.from({ length: 9 }, (_, index) => rod(0.14, 0.14, 0.07, 7).translate(...place((index + 1) / 10)));
    for (let tuft = 0; tuft < 16; tuft++) {
      const root = new Vector3(...place(0.42 + (tuft / 16) * 0.58));
      const out = direction(random).setY(random() * 0.5).normalize();
      root.addScaledVector(out, 0.2 + random() * 0.8);
      for (let leaf = 0; leaf < 5; leaf++) {
        const along = direction(random).addScaledVector(out, 0.9).setY(-0.15 - random() * 0.5).normalize();
        const across = along.clone().cross(UP).normalize();
        const [own, shade] = [0.55 + random() * 0.45, 0.5 + random() * 0.55];
        const wide = root.clone().addScaledVector(along, own * 0.35);
        leaves.add([root, wide.clone().addScaledVector(across, own * 0.1), root.clone().addScaledVector(along, own).setY(root.y + along.y * own - own * 0.2), wide.clone().addScaledVector(across, -own * 0.1)], new Vector3(out.x * 0.5, 0.8, out.z * 0.5), [shade * 0.7, shade, shade * 1.1, shade]);
      }
    }
    return join(tube([place(0), place(0.35), place(0.7), place(1)], [0.115, 0.11, 0.085, 0.02], 7), ...joints);
  });
  return [join(...stems), leaves.build()];
}

/** Branches in layers that hang down a bit */
export function conifer(random: Random): [trunk: BufferGeometry, needles: BufferGeometry] {
  const leaves = new Leaves();
  const [layers, height] = [13, 10.5];
  for (let layer = 0; layer < layers; layer++) {
    const part = layer / (layers - 1);
    const [level, reach] = [1.5 + part * (height - 1.7), 2.5 * (1 - part) ** 0.85 + 0.25];
    const branches = Math.round(11 - part * 5);
    for (let branch = 0; branch < branches; branch++) {
      const turn = ((branch + random() * 0.7) / branches) * Math.PI * 2 + layer * 0.7;
      const own = reach * (0.75 + random() * 0.45);
      const [out, side] = [new Vector3(Math.sin(turn), 0, Math.cos(turn)), new Vector3(Math.cos(turn), 0, -Math.sin(turn))];
      const at = (away: number, across: number, drop: number) => out.clone().multiplyScalar(own * away).addScaledVector(side, own * across).setY(level - own * drop);
      leaves.add([at(0, 0, -0.12), at(0.5, 0.3, 0.2), at(1, 0.05, 0.44), at(0.62, -0.3, 0.26)], new Vector3(out.x * 0.75, 0.66, out.z * 0.75), [0.45, 0.85, 1.05, 0.85]);
    }
  }
  return [join(rod(0.3, 0.06, height, 7).translate(0, height / 2 - 0.4, 0)), leaves.build()];
}

export function deadTree(random: Random): BufferGeometry {
  const lean = (random() - 0.5) * 1.2;
  const top = 6 + random() * 1.5;
  const parts = [tube([[0, -0.4, 0], [lean * 0.25, 2, 0.1], [lean * 0.55, 4, 0], [lean, top, 0.15]], [0.46, 0.3, 0.2, 0.03], 7)];
  for (let index = 0; index < 9; index++) {
    const [height, turn] = [2 + index * 0.45 + random() * 0.4, random() * Math.PI * 2];
    const length = 2.6 - index * 0.2 + random() * 0.5;
    const branch = join(
      tube([[0, 0, 0], [length * 0.45, length * 0.2, 0.1], [length * 0.75, length * 0.55, -0.1], [length, length * 0.62, 0.1]], [0.12, 0.08, 0.05, 0.008], 5),
      tube([[length * 0.45, length * 0.2, 0.1], [length * 0.6, length * 0.2, 0.45], [length * 0.85, length * 0.4, 0.7]], [0.05, 0.035, 0.006], 4),
    );
    parts.push(branch.rotateY(turn).translate(lean * (height / top) ** 1.6, height, 0));
  }
  return join(...parts, ...[0, 1, 2, 3].map((index) => tube([[0.2, 0.4, 0], [0.55, 0.05, 0], [1, -0.2, 0]], [0.17, 0.11, 0.02], 5).rotateY(index * 1.6 + random())));
}

/** A trunk that fell over long ago, along the x axis, with its roots at one end */
export function fallenTrunk(random: Random): BufferGeometry {
  const length = 9 + random() * 5;
  const branches = Array.from({ length: 6 }, (_, index) => {
    const own = 0.7 + random() * 1.1;
    return tube([[0, 0, 0], [own * 0.3, own * 0.6, 0], [own * 0.5, own, 0.05]], [0.12, 0.08, 0.015], 5).rotateX(random() * Math.PI * 2).translate(length * (0.35 + index * 0.1), 0, 0);
  });
  const roots = Array.from({ length: 8 }, (_, index) => tube([[0.3, 0.2, 0], [-0.2, 0.6, 0.1], [-0.35, 1.1 + random() * 0.6, 0]], [0.22, 0.13, 0.02], 5).rotateX((index / 8) * Math.PI * 2 + random() * 0.5));
  return join(tube([[0, 0, 0], [length * 0.35, 0.1, 0.15], [length * 0.7, 0, -0.1], [length, 0.15, 0.1]], [0.62, 0.48, 0.34, 0.07], 9), ...branches, ...roots);
}

/** Blades that stand close to each other */
export function grass(random: Random): BufferGeometry {
  const leaves = new Leaves();
  for (let blade = 0; blade < 16; blade++) {
    const [turn, height, lean] = [random() * Math.PI * 2, 0.45 + random() * 0.5, 0.1 + random() * 0.35];
    const out = new Vector3(Math.sin(turn), 0, Math.cos(turn));
    const foot = out.clone().multiplyScalar(random() * 0.3);
    const side = new Vector3(out.z, 0, -out.x).multiplyScalar(0.035);
    const tip = foot.clone().addScaledVector(out, lean).setY(height);
    leaves.add([foot.clone().add(side), tip, foot.clone().sub(side)], new Vector3(out.x * 0.3, 0.95, out.z * 0.3), [0.5, 1.15, 0.5]);
  }
  return leaves.build();
}

/** Shining bulbs on thin stalks, close to each other */
export function coral(random: Random): [stalks: BufferGeometry, bulbs: BufferGeometry] {
  const stalks: BufferGeometry[] = [];
  const bulbs: BufferGeometry[] = [];
  for (let index = 0; index < 9; index++) {
    const [angle, out, height, size] = [index * 2.4 + random(), 0.25 + random() * 0.9, 0.7 + random() * 1.9, 0.17 + random() * 0.22];
    const [x, z] = [Math.cos(angle) * out, Math.sin(angle) * out];
    stalks.push(tube([[x * 0.3, 0, z * 0.3], [x * 0.75, height * 0.5, z * 0.75], [x, height, z]], [0.07, 0.045, 0.04], 5));
    bulbs.push(ball(size, 2).scale(1, 0.85, 1).translate(x, height + size * 0.5, z));
  }
  return [join(...stalks), join(...bulbs)];
}

export function mushroom(random: Random): [stem: BufferGeometry, cap: BufferGeometry] {
  const height = 1.4 + random() * 1.6;
  return [join(tube([[0, 0, 0], [0.08, height * 0.5, 0.05], [0, height, 0]], [0.26, 0.17, 0.15], 8)), join(bowl(1, Math.PI / 2.2).scale(1, 0.62, 1).translate(0, height - 0.12, 0))];
}
