/* A spiked ball on a chain. It hangs from a hand and swings with it. */
import { Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type Material, type Object3D } from "three";
import { ball, cone, join, ring } from "../figure/geometry.ts";

const LINKS = 10;
const STIFFNESS = 26;
const DAMPING = 5;
const GRAVITY = 9.81;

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
    const spikes = Array.from({ length: 16 }, (_, index) => {
      const height = 1 - ((index + 0.5) / 16) * 2;
      const angle = index * 2.4;
      const direction = new Vector3(Math.cos(angle) * Math.sqrt(1 - height * height), height, Math.sin(angle) * Math.sqrt(1 - height * height));
      return cone(0.2, 0.62, 5).applyMatrix4(new Matrix4().compose(direction.clone().multiplyScalar(1.15), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction), new Vector3(1, 1, 1)));
    });
    const core = new Mesh(join(ball(1, 1), ...spikes), metal);
    core.castShadow = true;
    this.weight.add(core, new Mesh(join(ring(0.96, 0.09), ring(0.96, 0.09).rotateY(Math.PI / 2)), glow));
    this.weight.scale.setScalar(radius);
    const link = radius * 0.26;
    this.chain = new InstancedMesh(ring(link, link * 0.32).scale(1, 1.5, 1), metal, LINKS);
    this.chain.castShadow = true;
    this.chain.frustumCulled = false;
    this.group.add(this.weight, this.chain);
  }

  /** The group has to be in the scene without any transformation. */
  update(elapsed: number, ground: number): void {
    const hand = this.hand.getWorldPosition(new Vector3());
    if (!this.isPlaced || this.position.distanceTo(hand) > this.length * 3) {
      this.position.copy(hand).y -= this.length;
      this.velocity.set(0, 0, 0);
      this.isPlaced = true;
    }
    /* small steps, so that it stays calm at a high speed */
    const steps = Math.min(8, Math.ceil(elapsed / 0.012));
    for (let step = 0; step < steps; step++) this.swing(hand, elapsed / steps, ground);
    this.weight.position.copy(this.position);
    this.weight.rotation.set(this.position.z * 0.7, 0, -this.position.x * 0.7);
    this.placeChain(hand);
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
