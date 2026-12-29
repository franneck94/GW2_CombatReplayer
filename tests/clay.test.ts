import { Vector3, type BufferGeometry } from "three";
import { describe, expect, it } from "vitest";
import { Clay, type Skin } from "../src/scene/figure/clay.ts";

const places = ({ attributes: { position } }: BufferGeometry) => Array.from({ length: position.count }, (_, index) => new Vector3().fromBufferAttribute(position, index));
const facesOf = (shape: BufferGeometry) => Array.from({ length: shape.index!.count / 3 }, (_, face) => [0, 1, 2].map((corner) => shape.index!.getX(face * 3 + corner)));

/** It is positive if the faces look to the outside. */
function volumeOf(shape: BufferGeometry): number {
  const corners = places(shape);
  return facesOf(shape).reduce((sum, [a, b, c]) => sum + corners[a].dot(corners[b].clone().cross(corners[c])) / 6, 0);
}
function build(clay: Clay): { shape: BufferGeometry; skins: Skin[] } {
  const skins: Skin[] = [];
  const shape = clay.build((skin, color) => {
    skins.push(skin);
    color.set(0xffffff);
  });
  return { shape, skins };
}

describe("clay", () => {
  it("has a closed surface at the radius of a ball", () => {
    const { shape } = build(new Clay(0.5, 0.2).ball([3, 1, -2], 5));
    const away = places(shape).map((place) => place.distanceTo(new Vector3(3, 1, -2)));
    expect(Math.min(...away)).toBeGreaterThan(4.8);
    expect(Math.max(...away)).toBeLessThan(5.1);
    expect(volumeOf(shape) / ((4 / 3) * Math.PI * 5 ** 3)).toBeCloseTo(1, 1);
    const sides = new Map<string, number>();
    for (const [a, b, c] of facesOf(shape)) for (const [from, to] of [[a, b], [b, c], [c, a]]) sides.set(`${from} ${to}`, (sides.get(`${from} ${to}`) ?? 0) + 1);
    /* each side of a face is that of one other face, in the other direction */
    expect([...sides].filter(([side, count]) => count !== 1 || !sides.has(side.split(" ").reverse().join(" ")))).toEqual([]);
  });

  it("lets strands grow together, and knows that it is hollow between them", () => {
    const { shape, skins } = build(new Clay(0.5, 0.2).strand([[-10, 0, 0], [0, 0, 0], [10, 0, 0]], [3, 3, 3]).strand([[-10, 0, 5], [0, 0, 5], [10, 0, 5]], [3, 3, 3]));
    const group = Array.from({ length: shape.attributes.position.count }, (_, index) => index);
    const find = (index: number): number => (group[index] === index ? index : (group[index] = find(group[index])));
    for (const [a, b, c] of facesOf(shape)) [group[find(a)], group[find(b)]] = [find(c), find(c)];
    expect(new Set(group.map((_, index) => find(index))).size).toBe(1);
    const middle = skins.filter(({ x, y }) => Math.abs(x) < 5 && y > 0);
    const hollow = (from: number, to: number) => Math.max(...middle.filter(({ z }) => z >= from && z <= to).map((skin) => skin.hollow));
    expect(hollow(2, 3)).toBeGreaterThan(hollow(-0.5, 0.5) + 0.15);
  });

  it("can be cut and dented", () => {
    const ball = () => new Clay(0.5, 0.2).ball([0, 0, 0], 5);
    const whole = volumeOf(build(ball()).shape);
    const cut = volumeOf(build(ball().cut([[-8, 5, 0], [0, 5, 0], [8, 5, 0]], [2, 2, 2])).shape);
    /* the ball and the strand share 29, and the edges of the cut are round */
    expect(whole - cut).toBeGreaterThan(27);
    expect(whole - cut).toBeLessThan(35);
    const { shape } = build(ball().dent([0, 0, 20], [0, 0, -1], 1.5, 2));
    const front = places(shape).filter(({ x, y, z }) => Math.hypot(x, y) < 0.5 && z > 0);
    expect(Math.max(...front.map(({ z }) => z))).toBeLessThan(3.6);
  });
});
