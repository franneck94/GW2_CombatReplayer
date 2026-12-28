/* An iron lantern with burning eyes on a chain. It hangs from a hand and swings with it. */
import { Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type Material, type Object3D } from "three";
import { box, cone, join, plate, ring, rod } from "../figure/geometry.ts";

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
    const sides = [0, 1, 2, 3].map((side) => (side * Math.PI) / 2);
    const quarter = Math.PI / 4;
    const core = new Mesh(join(
      box(1.35, 0.95, 1.35), rod(1.15, 1.02, 0.2, 4).rotateY(quarter).translate(0, 0.55, 0), rod(1.3, 0.35, 0.62, 4).rotateY(quarter).translate(0, 0.94, 0), rod(0.25, 0.16, 0.4, 6).translate(0, 1.4, 0), rod(0.5, 1.2, 0.5, 4).rotateY(quarter).translate(0, -0.7, 0),
      /* pointed corners above and below */
      ...sides.flatMap((side) => [cone(0.17, 0.85, 4).rotateZ(-1.15).translate(1.35, 0.72, 0).rotateY(side + quarter), cone(0.15, 0.7, 4).rotateZ(-2.1).translate(1.2, -0.62, 0).rotateY(side + quarter), ...[-0.42, 0, 0.42].map((x) => cone(0.12, 0.42, 4).rotateX(2.6).translate(x, -0.98, 0.42).rotateY(side)), box(0.16, 1.1, 0.16).translate(0.95, 0, 0).rotateY(side + quarter)]),
    ), metal);
    core.castShadow = true;
    const eyes = sides.flatMap((side) => [1, -1].map((x) => plate([[x * 0.1, -0.12], [x * 0.46, 0.18], [x * 0.42, -0.06], [x * 0.24, -0.2]], 0.05).translate(0, 0.02, 0.69).rotateY(side)));
    this.weight.add(core, new Mesh(join(...eyes), glow));
    this.weight.scale.setScalar(radius);
    const link = radius * 0.26;
    this.chain = new InstancedMesh(ring(link, link * 0.32).scale(1, 1.5, 1), metal, LINKS);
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
