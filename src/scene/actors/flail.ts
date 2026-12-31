/* A mace like an iron bell with burning eyes, on a chain. It hangs from a hand and swings with it. */
import { Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type Material, type Object3D } from "three";
import { cone, join, plate, ring, rod } from "../figure/geometry.ts";
import { curved } from "./bosses/bones.ts";

const LINKS = 10;
const STIFFNESS = 26;
const DAMPING = 5;
const GRAVITY = 9.81;
const UP = new Vector3(0, 1, 0);

export class Flail {
  readonly group = new Group();
  private readonly weight = new Group();
  private readonly chain: InstancedMesh;
  private readonly position = new Vector3();
  private readonly velocity = new Vector3();
  private isPlaced = false;

  /** The length and the radius are in meters. */
  constructor(
    private readonly hand: Object3D,
    private readonly length: number,
    private readonly radius: number,
    metal: Material,
    glow: Material,
  ) {
    /* a crown above, a body with six sides that gets wider below, and horns all around its rim */
    const six = Array.from({ length: 6 }, (_, index) => (index * Math.PI) / 3);
    const core = new Mesh(join(
      rod(1.02, 0.78, 1.15, 6).translate(0, 0.02, 0), rod(0.78, 1.0, 0.26, 6).translate(0, 0.72, 0), rod(1.02, 0.96, 0.18, 6).translate(0, 0.94, 0), rod(0.6, 0.3, 0.2, 6).translate(0, 1.12, 0), ring(0.17, 0.06).translate(0, 1.36, 0),
      rod(1.16, 1.12, 0.26, 6).translate(0, -0.62, 0), rod(0.6, 1.1, 0.3, 6).translate(0, -0.88, 0),
      ...six.flatMap((turn) => [
        curved([[0.9, 0.86, 0], [1.14, 1.06, 0], [1.16, 1.36, 0], [1.0, 1.62, 0]], 0.14, 5).rotateY(turn), cone(0.13, 0.42, 4).translate(0.9, 1.18, 0).rotateY(turn + Math.PI / 6), cone(0.12, 0.4, 4).rotateZ(-Math.PI / 2).translate(1.02, 0.5, 0).rotateY(turn),
        curved([[1.0, -0.62, 0], [1.42, -0.76, 0], [1.76, -0.62, 0], [1.96, -0.26, 0]], 0.24, 6).rotateY(turn), curved([[0.95, -0.7, 0], [1.2, -0.94, 0], [1.32, -1.1, 0], [1.34, -1.32, 0]], 0.16, 5).rotateY(turn + Math.PI / 6), cone(0.12, 0.46, 4).rotateZ(Math.PI).translate(0.66, -1.14, 0).rotateY(turn),
      ]),
    ), metal);
    core.castShadow = true;
    const eyes = six.map((turn) => plate([[-0.24, 0.13], [0, 0.03], [0.24, 0.13], [0.1, -0.08], [0, -0.18], [-0.1, -0.08]], 0.04).rotateX(-0.21).translate(0, 0.02, 0.84).rotateY(turn));
    this.weight.add(core, new Mesh(join(...eyes), glow));
    this.weight.scale.setScalar(radius);
    const link = radius * 0.26;
    this.chain = new InstancedMesh(join(ring(link, link * 0.32).scale(1, 1.5, 1), ...[1, -1].map((side) => cone(link * 0.34, link * 0.9, 4).rotateZ((-side * Math.PI) / 2).translate(side * link * 1.5, 0, 0))), metal, LINKS);
    this.chain.castShadow = true;
    this.chain.frustumCulled = false;
    this.group.add(this.weight, this.chain);
  }

  /** The group has to be in the scene without any transformation. */
  /** With a whirl it is swung in an upright circle around the hand: the angle in radians, how much of it, from 0 to 1, and where is ahead. */
  update(elapsed: number, ground: number, whirl?: { angle: number; strength: number; ahead: Vector3 }): void {
    const hand = this.hand.getWorldPosition(new Vector3());
    if (!this.isPlaced || this.position.distanceTo(hand) > this.length * 3) {
      this.position.copy(hand).y -= this.length;
      this.velocity.set(0, 0, 0);
      this.isPlaced = true;
    }
    /* small steps, so that it stays calm at a high speed */
    const steps = Math.min(8, Math.ceil(elapsed / 0.012));
    for (let step = 0; step < steps; step++) this.swing(hand, elapsed / steps, ground);
    if (whirl) {
      const circle = whirl.ahead.clone().multiplyScalar(Math.cos(whirl.angle)).addScaledVector(UP, Math.sin(whirl.angle)).setLength(this.length).add(hand);
      circle.y = Math.max(circle.y, ground + this.radius);
      this.position.lerp(circle, whirl.strength);
      this.velocity.multiplyScalar(1 - whirl.strength);
    }
    this.weight.position.copy(this.position);
    this.placeChain(hand);
    /* it hangs from its chain, and only leans a bit when it lies on the ground */
    const pull = hand.sub(this.position);
    if (!whirl && pull.y < this.length * 0.3) pull.set(pull.x * 0.3, this.length, pull.z * 0.3);
    this.weight.quaternion.setFromUnitVectors(UP, pull.normalize());
  }

  private swing(hand: Vector3, step: number, ground: number): void {
    const pull = hand.clone().sub(this.position);
    const distance = pull.length();
    this.velocity.y -= GRAVITY * 1.6 * step;
    if (distance > this.length) this.velocity.addScaledVector(pull.normalize(), (distance - this.length) * STIFFNESS * STIFFNESS * step);
    this.velocity.multiplyScalar(Math.exp(-DAMPING * step * 0.5));
    this.position.addScaledVector(this.velocity, step);
    const lowest = ground + this.radius;
    if (this.position.y < lowest) {
      this.position.y = lowest;
      this.velocity.y = Math.abs(this.velocity.y) * 0.2;
      this.velocity.x *= 0.9;
      this.velocity.z *= 0.9;
    }
  }

  private placeChain(hand: Vector3): void {
    const sag = Math.max(0, this.length - hand.distanceTo(this.position)) * 0.5;
    const direction = this.position.clone().sub(hand).normalize();
    const rotation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction);
    const quarter = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);
    for (let index = 0; index < LINKS; index++) {
      const part = (index + 0.5) / LINKS;
      const place = hand.clone().lerp(this.position, part);
      place.y -= Math.sin(part * Math.PI) * sag;
      const turn = index % 2 === 0 ? rotation : rotation.clone().multiply(quarter);
      this.chain.setMatrixAt(index, new Matrix4().compose(place, turn, new Vector3(1, 1, 1)));
    }
    this.chain.instanceMatrix.needsUpdate = true;
  }
}
