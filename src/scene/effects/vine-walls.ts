/* Walls of roots and vines that stand on the areas on the ground, such as the cages of Greer */
import { Group, InstancedMesh, MeshStandardMaterial, type BufferGeometry, type Matrix4 } from "three";
import { cone, join, tube } from "../figure/geometry.ts";
import { createRandom } from "../arena/random.ts";

/** In meters: the length of the piece that is built. Each wall stretches it to its own length. */
export const VINE_LENGTH = 5;
const COUNT = 320;

/** Stems that wind along the wall, and thorns and leaves on them */
function buildVines(): { stems: BufferGeometry; leaves: BufferGeometry } {
  const random = createRandom(4077);
  const stems: BufferGeometry[] = [];
  const leaves: BufferGeometry[] = [];
  for (let stem = 0; stem < 5; stem++) {
    const phase = random() * 6;
    const high = 0.25 + stem * 0.22;
    const points = Array.from({ length: 9 }, (_, step): [number, number, number] => [
      (step / 8 - 0.5) * VINE_LENGTH,
      Math.max(0.03, high * 0.7 + Math.sin(step * 1.7 + phase) * high * 0.6),
      Math.cos(step * 2.1 + phase) * 0.22,
    ]);
    stems.push(tube(points, [0.09, 0.13, 0.08], 5));
    for (const [x, y, z] of points.slice(1, -1)) {
      stems.push(cone(0.045, 0.3, 4).rotateX(random() * 4).rotateZ(random() * 4).translate(x, y + 0.08, z));
      if (random() < 0.8) leaves.push(cone(0.13, 0.34, 4).scale(1, 1, 0.25).rotateZ((random() - 0.5) * 2.4).rotateY(random() * 6).translate(x + random() * 0.3, y + 0.18, z));
    }
  }
  /* shoots that grow up out of the wall */
  for (let index = 0; index < 7; index++) {
    const x = ((index + random() * 0.6) / 7 - 0.46) * VINE_LENGTH;
    const lean = (random() - 0.5) * 0.7;
    stems.push(tube([[x, 0, 0], [x + lean * 0.3, 0.8, (random() - 0.5) * 0.3], [x + lean, 1.2 + random() * 0.6, (random() - 0.5) * 0.4]], [0.1, 0.06, 0.01], 5));
  }
  return { stems: join(...stems), leaves: join(...leaves) };
}

export class VineWalls {
  readonly group = new Group();
  private readonly meshes: InstancedMesh[];
  private count = 0;

  constructor() {
    const { stems, leaves } = buildVines();
    this.meshes = [[stems, 0x5a4020], [leaves, 0x567a1c]].map(([geometry, color]) => {
      const mesh = new InstancedMesh(geometry as BufferGeometry, new MeshStandardMaterial({ color: color as number, roughness: 0.9 }), COUNT);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.count = 0;
      this.group.add(mesh);
      return mesh;
    });
  }

  begin(): void {
    this.count = 0;
  }

  add(matrix: Matrix4): void {
    if (this.count >= COUNT) return;
    for (const mesh of this.meshes) mesh.setMatrixAt(this.count, matrix);
    this.count++;
  }

  end(): void {
    for (const mesh of this.meshes) {
      mesh.count = this.count;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
