/* The glider that everybody carries on the back: two wings of cloth with ribs */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, MeshStandardMaterial } from "three";
import { join, soften, tube } from "./geometry.ts";

type Point = [x: number, y: number, z: number];

const RIBS = 6;
/** Between two ribs, so that the cloth hangs and has a wavy edge */
const STEPS = 4;
const ROWS = 5;
const OPENING_SECONDS = 0.35;

/** The front edge at a part of the way from the back to the tip */
const front = (part: number): Point => [0.12 + part * 2.5, 1.62 + Math.sin(part * 2.3) * 0.42, 0.18 - part ** 2 * 0.85];
/** How far the cloth reaches to the back */
const depth = (part: number) => 1.55 - part * 1.05;

function clothAt(part: number, back: number): Point {
  const [x, y, z] = front(part);
  const between = Math.abs(Math.sin(part * RIBS * Math.PI));
  return [x, y - back ** 1.5 * 0.22 + between * 0.07 * back, z - depth(part) * back * (1 - between * 0.13)];
}

function buildCloth(): BufferGeometry {
  const positions: number[] = [];
  const columns = RIBS * STEPS;
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < ROWS; row++) {
      const [a, b, c, d] = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([right, down]) => clothAt((column + right) / columns, (row + down) / ROWS));
      positions.push(...a, ...b, ...c, ...c, ...b, ...d);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  return soften(geometry, 1.2);
}

function buildRibs(): BufferGeometry {
  const edge = Array.from({ length: 9 }, (_, index) => front(index / 8));
  const ribs = Array.from({ length: RIBS + 1 }, (_, rib) => {
    const part = rib / RIBS;
    return tube([0, 0.33, 0.66, 1.03].map((back) => clothAt(part, back)), [0.022, 0.018, 0.008], 5);
  });
  return join(tube(edge, [0.04, 0.03, 0.014], 6), ...ribs);
}

/** The same for all gliders of a replay */
let shapes: { cloth: BufferGeometry; ribs: BufferGeometry } | undefined;

export class Glider {
  readonly object = new Group();
  private readonly wings: Group[];
  private opened = 0;

  constructor(color: number, trim: number) {
    shapes ??= { cloth: buildCloth(), ribs: buildRibs() };
    const cloth = new MeshStandardMaterial({ color: new Color(color).lerp(new Color(0xffffff), 0.12), roughness: 0.8, side: DoubleSide });
    const ribs = new MeshStandardMaterial({ color: trim, roughness: 0.45, metalness: 0.6, side: DoubleSide });
    this.wings = [1, -1].map((side) => {
      const wing = new Group();
      for (const mesh of [new Mesh(shapes!.cloth, cloth), new Mesh(shapes!.ribs, ribs)]) {
        mesh.castShadow = true;
        wing.add(mesh);
      }
      wing.scale.x = side;
      this.object.add(wing);
      return wing;
    });
    this.object.visible = false;
  }

  /** While nothing moves, as after a jump in time, it is open or closed at once. */
  update(isOpen: boolean, elapsed: number, time: number): void {
    const step = elapsed > 0 ? elapsed / OPENING_SECONDS : 1;
    this.opened = isOpen ? Math.min(1, this.opened + step) : Math.max(0, this.opened - step);
    this.object.visible = this.opened > 0;
    if (!this.object.visible) return;
    const sway = Math.sin(time * 2.1) * 0.03;
    this.wings.forEach((wing, index) => {
      const side = index === 0 ? 1 : -1;
      /* closed, both wings hang down behind the back */
      wing.rotation.z = side * (sway - (1 - this.opened) * 1.2);
      wing.scale.set(side * (0.15 + this.opened * 0.85), 1, 1);
    });
  }
}
