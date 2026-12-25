import { BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, LatheGeometry, Shape, SphereGeometry, TorusGeometry, Vector2 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Small helpers for shapes that are made of a few simple parts. All of them return a new geometry. */
export function box(width: number, height: number, depth: number): BufferGeometry {
  return new BoxGeometry(width, height, depth);
}
export function rod(bottom: number, top: number, height: number, sides = 8): BufferGeometry {
  return new CylinderGeometry(top, bottom, height, sides);
}
export function cone(radius: number, height: number, sides = 6): BufferGeometry {
  return new ConeGeometry(radius, height, sides);
}
export function ball(radius: number, detail = 1): BufferGeometry {
  return new IcosahedronGeometry(radius, detail);
}
export function ring(radius: number, thickness: number, arc = Math.PI * 2): BufferGeometry {
  return new TorusGeometry(radius, thickness, 6, 20, arc);
}
/** A rough stone, always the same for the same seed */
export function boulder(width: number, height: number, depth: number, seed: number, roughness = 0.22): BufferGeometry {
  const geometry = new IcosahedronGeometry(0.5, 2);
  const { array } = geometry.attributes.position;
  for (let index = 0; index < array.length; index += 3) {
    /* the same corner of different faces has to move in the same way, and the sides are a bit flattened */
    const [x, y, z] = [array[index], array[index + 1], array[index + 2]];
    const noise = Math.sin(Math.round(x * 90) * 12.9 + Math.round(y * 90) * 78.2 + Math.round(z * 90) * 37.7 + seed * 13.1) * 43758.5;
    const size = 1 + (noise - Math.floor(noise) - 0.5) * roughness;
    const flat = 0.5 / Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    const blend = size * (1 + (flat - 1) * 0.45);
    array[index] = x * blend * width;
    array[index + 1] = y * blend * height;
    array[index + 2] = z * blend * depth;
  }
  return geometry;
}
/** A part of a hollow ball, open at the bottom */
export function bowl(radius: number, angle = Math.PI / 2): BufferGeometry {
  return new SphereGeometry(radius, 14, 8, 0, Math.PI * 2, 0, angle);
}
/** Turned around the y axis, from pairs of a radius and a height */
export function turned(profile: [number, number][], sides = 16, start = 0, angle = Math.PI * 2): BufferGeometry {
  return new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), sides, start, angle);
}
/** A flat outline in x and y with a beveled edge, like a blade */
export function plate(outline: [number, number][], thickness: number, bevel = thickness * 0.6): BufferGeometry {
  const shape = new Shape(outline.map(([x, y]) => new Vector2(x, y)));
  const geometry = new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 });
  return geometry.translate(0, 0, -thickness / 2);
}

export function join(...parts: BufferGeometry[]): BufferGeometry {
  const plain = parts.map((part) => {
    const geometry = part.index ? part.toNonIndexed() : part;
    for (const name of Object.keys(geometry.attributes)) if (name !== "position" && name !== "normal") geometry.deleteAttribute(name);
    return geometry;
  });
  const joined = mergeGeometries(plain);
  joined.computeVertexNormals();
  return joined;
}
