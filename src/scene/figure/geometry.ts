import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, LatheGeometry, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from "three";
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

/** Along a smooth line through points, like a horn, an arm or a tentacle. There is a radius for each point, or any other number of them in equal steps. */
export function tube(points: [x: number, y: number, z: number][], radii: number[], sides = 7): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const segments = Math.max((points.length - 1) * 4, radii.length - 1);
  const geometry = new TubeGeometry(curve, segments, 1, sides);
  const { position } = geometry.attributes;
  const corner = new Vector3();
  for (let segment = 0; segment <= segments; segment++) {
    const center = curve.getPointAt(segment / segments);
    const along = (radii.length === points.length ? curve.getUtoTmapping(segment / segments) : segment / segments) * (radii.length - 1);
    const index = Math.min(radii.length - 2, Math.floor(along));
    const radius = radii[index] + (radii[index + 1] - radii[index]) * (along - index);
    for (let side = 0; side <= sides; side++) {
      const vertex = segment * (sides + 1) + side;
      corner.fromBufferAttribute(position, vertex).sub(center).multiplyScalar(radius).add(center);
      position.setXYZ(vertex, corner.x, corner.y, corner.z);
    }
  }
  return geometry;
}
/** Pointed at both ends like a crystal, with the middle at the origin */
export function shard(width: number, height: number, depth = width, sides = 5): BufferGeometry {
  return join(new ConeGeometry(0.5, 0.62, sides).translate(0, 0.31, 0), new ConeGeometry(0.5, 0.38, sides).rotateX(Math.PI).rotateY(Math.PI).translate(0, -0.19, 0)).scale(width, height, depth);
}
/** The same for the other side of a body */
export function mirror(part: BufferGeometry): BufferGeometry {
  const geometry = part.index ? part.toNonIndexed() : part.clone();
  geometry.scale(-1, 1, 1);
  /* this turns the faces inside out */
  const { array } = geometry.attributes.position;
  for (let index = 0; index < array.length; index += 9) {
    for (let axis = 0; axis < 3; axis++) [array[index + 3 + axis], array[index + 6 + axis]] = [array[index + 6 + axis], array[index + 3 + axis]];
  }
  geometry.computeVertexNormals();
  return geometry;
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
