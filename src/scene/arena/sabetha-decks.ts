/* The decks of the cannons of Sabetha, which the squad reaches with a bomb: round iron plates far above the platform, with a wooden gantry over the cannon */
import { Group, Mesh, MeshStandardMaterial, type BufferGeometry } from "three";
import { ball, box, join, rod, turned } from "../figure/geometry.ts";
import { addRelief } from "../relief.ts";
import { METERS } from "../space.ts";
import type { Ledge } from "./fixtures/parts.ts";

/** In the game: the middle of the deck, the height where players stand, the direction from the cannon to the platform, and the stack of bombs from the middle */
const DECKS: { x: number; y: number; z: number; facing: number; bombs: [number, number] }[] = [
  { x: -1969, y: 2992, z: -3044, facing: -3.05, bombs: [32, -249] },
  { x: -5404, y: 166, z: -3024, facing: -1.53, bombs: [-231, 1] },
  { x: -4799, y: 6425, z: -3038, facing: 1.76, bombs: [256, 81] },
  { x: -8258, y: 3644, z: -3053, facing: -0.04, bombs: [-2, 278] },
];
/** Where the cannon stands, from the middle of its deck */
const CANNONS: [number, number][] = [[-96, 109], [120, 190], [-125, -146], [173, -126]];
/** In meters */
const RADIUS = 8.5;
const THICKNESS = 1;

/** The plate with a raised edge, and seams that divide it into squares. Its top is at 0. */
function deck(): { iron: BufferGeometry; seams: BufferGeometry } {
  const iron = turned([[0, -THICKNESS], [RADIUS - 0.35, -THICKNESS], [RADIUS, -THICKNESS + 0.25], [RADIUS, 0.1], [RADIUS - 0.2, 0.22], [RADIUS - 0.55, 0.22], [RADIUS - 0.7, 0], [0, 0]], 24);
  const lines = [-5.1, -1.7, 1.7, 5.1].flatMap((offset) => {
    const length = 2 * Math.sqrt((RADIUS - 0.7) ** 2 - offset ** 2);
    return [box(length, 0.03, 0.1).translate(0, 0.012, offset), box(0.1, 0.03, length).translate(offset, 0.012, 0)];
  });
  return { iron, seams: join(...lines) };
}

/** Over the cannon, with x leading to the platform: four posts with beams, and a step of planks in front. Its middle is where the cannon stands. */
function gantry(): BufferGeometry {
  const [deep, wide, high] = [1.9, 2.3, 5.4];
  const posts = [-deep, deep].flatMap((x) => [-wide, wide].map((z) => box(0.34, high, 0.34).translate(x, high / 2, z)));
  const beams = [2.9, high - 0.3].flatMap((y) => [
    ...[-wide, wide].map((z) => box(deep * 2 + 0.7, 0.3, 0.3).translate(0, y, z)),
    ...[-deep, deep].map((x) => box(0.3, 0.3, wide * 2 + 0.7).translate(x, y, 0)),
  ]);
  const braces = [-1, 1].map((turn) => box(0.18, 0.18, wide * 2.2).rotateX(turn * 0.42).translate(-deep, 3.9, 0));
  const planks = [0, 1, 2].map((plank) => box(0.55, 0.16, wide * 2 + 0.3).translate(deep + 0.35 + plank * 0.6, 0.1, 0));
  return join(...posts, ...beams, ...braces, ...planks);
}

/** Beams that hold the deck from below and lead down into the trees */
function supports(): BufferGeometry {
  return join(...[0, 1, 2, 3].map((side) => {
    const angle = (side / 4) * Math.PI * 2 + Math.PI / 4;
    return rod(0.42, 0.42, 17, 7).rotateZ(-0.42).translate(RADIUS * 0.66 - 3.5, -THICKNESS - 7.6, 0).rotateY(angle);
  }));
}

function bombs(): BufferGeometry {
  const balls = [[-0.7, -0.7], [-0.7, 0], [-0.7, 0.7], [0, -0.7], [0, 0], [0, 0.7], [0.7, -0.7], [0.7, 0], [0.7, 0.7]].map(([x, z]) => ball(0.34, 2).translate(x, 0.95, z));
  return join(...balls, ...[[-0.35, -0.35], [-0.35, 0.35], [0.35, -0.35], [0.35, 0.35]].map(([x, z]) => ball(0.34, 2).translate(x, 1.45, z)), ball(0.34, 2).translate(0, 1.95, 0));
}

/** So that what happens on a deck is not drawn on the platform far below */
export const DECK_LEDGES: Ledge[] = DECKS.map((deck) => ({ level: deck.z, contains: (x, y) => Math.hypot(x - deck.x, y - deck.y) * METERS <= RADIUS }));

export function buildCannonDecks(): Group {
  const group = new Group();
  const iron = addRelief(new MeshStandardMaterial({ color: 0x4e5a6e, roughness: 0.6, metalness: 0.45 }), { contrast: 0.9 });
  const seam = new MeshStandardMaterial({ color: 0x8a8274, roughness: 0.5, metalness: 0.5 });
  const wood = addRelief(new MeshStandardMaterial({ color: 0x7a5c40, roughness: 0.95 }), { contrast: 1, grain: [1, 0.2, 1] });
  const stone = addRelief(new MeshStandardMaterial({ color: 0x7d766a, roughness: 1 }), { contrast: 0.9 });
  const black = new MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.55, metalness: 0.3 });
  const { iron: plate, seams } = deck();
  const [frame, beams, stack, block] = [gantry(), supports(), bombs(), box(2.6, 0.65, 2.6).translate(0, 0.32, 0)];
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, x: number, y: number, z: number, turn = 0) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x * METERS, -z * METERS, -y * METERS);
    mesh.rotation.y = turn;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  DECKS.forEach(({ x, y, z, facing, bombs: [east, north] }, index) => {
    add(plate, iron, x, y, z);
    add(seams, seam, x, y, z);
    add(beams, wood, x, y, z);
    add(frame, wood, x + CANNONS[index][0], y + CANNONS[index][1], z, facing);
    add(block, stone, x + east, y + north, z);
    add(stack, black, x + east, y + north, z);
  });
  return group;
}
