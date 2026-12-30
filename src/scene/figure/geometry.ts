import {
  BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, LatheGeometry, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createRandom, createSpaceNoise } from "../arena/random.ts";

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
/** Moves each point of a ball with the radius 1 in or out, to the distance for its direction */
function shaped(detail: number, reach: (x: number, y: number, z: number) => number): BufferGeometry {
  const geometry = new IcosahedronGeometry(1, detail);
  const { array } = geometry.attributes.position;
  for (let index = 0; index < array.length; index += 3) {
    const distance = reach(array[index], array[index + 1], array[index + 2]);
    for (let axis = 0; axis < 3; axis++) array[index + axis] *= distance;
  }
  return geometry;
}
/** A round stone with bumps, always the same for the same seed. Its sides are a bit flattened, or not at all for a pebble. */
export function boulder(width: number, height: number, depth: number, seed: number, roughness = 0.22, detail = 5, flatness = 0.35): BufferGeometry {
  const bumps = createSpaceNoise(seed, 5, 2);
  return shaped(detail, (x, y, z) => {
    const flat = 1 / Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    return 0.5 * (1 + (flat - 1) * flatness) * (1 + (bumps(x * 0.4 + 0.5, y * 0.4 + 0.5, z * 0.4 + 0.5) - 0.5) * roughness * 2.6);
  }).scale(width, height, depth);
}
/** A rock with flat sides in all directions, like one that broke off a mountain. More sides make it rounder. */
export function crag(width: number, height: number, depth: number, seed: number, sides = 13, detail = 6): BufferGeometry {
  const random = createRandom(seed);
  const bumps = createSpaceNoise(seed, 6, 2);
  const planes = Array.from({ length: sides }, () => {
    const normal = new Vector3().setFromSphericalCoords(1, Math.acos(random() * 2 - 1), random() * Math.PI * 2);
    return { normal, distance: 0.62 + random() * 0.33 };
  });
  return shaped(detail, (x, y, z) => {
    const reach = planes.reduce((nearest, { normal, distance }) => {
      const facing = normal.x * x + normal.y * y + normal.z * z;
      return facing > 0.05 ? Math.min(nearest, distance / facing) : nearest;
    }, 1.12);
    return 0.5 * reach * (1 + (bumps(x * 0.4 + 0.5, y * 0.4 + 0.5, z * 0.4 + 0.5) - 0.5) * 0.24);
  }).scale(width, height, depth);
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
/** A place on the way, half of the width there, and half of the depth */
export type Station = [x: number, y: number, z: number, wide: number, deep: number];

/**
 * A closed body along a smooth line through stations. The width is along x. At a quarter of the way around is the front if the line goes down, and the top if it goes to the front.
 * A smaller number for square than 1 gives it corners. Its ends are flat, or like a part of a ball if they are round, up to 1. The skin says for an angle and a part of the way how it looks there, and how far it is from the line.
 */
export function loft(stations: Station[], { sides = 14, steps = 4, square = 1, round = 0, skin }: { sides?: number; steps?: number; square?: number; round?: number; skin?: (angle: number, along: number) => [color: Color, reach?: number] } = {}): BufferGeometry {
  const line = new CatmullRomCurve3(stations.map(([x, y, z]) => new Vector3(x, y, z)), false, "catmullrom");
  const size = new CatmullRomCurve3(stations.map(([, , , wide, deep]) => new Vector3(wide, deep, 0)), false, "catmullrom");
  const rows = (stations.length - 1) * steps;
  const white = new Color(0xffffff);
  const corner = (value: number) => Math.sign(value) * Math.abs(value) ** square;
  /* more rows at each end close it */
  const caps = round > 0 ? 3 : 1;
  return surface(sides, rows + caps * 2, (u, v) => {
    const row = Math.round(v * (rows + caps * 2)) - caps;
    const along = Math.min(1, Math.max(0, row / rows));
    const past = row < 0 ? row / caps : Math.max(0, row - rows) / caps;
    const angle = u * Math.PI * 2;
    const [color, reach = 1] = skin?.(angle, along) ?? [white];
    const open = Math.cos((past * Math.PI) / 2) * reach;
    const forward = line.getTangent(along);
    const side = new Vector3(1, 0, 0).addScaledVector(forward, -forward.x).normalize();
    const { x: wide, y: deep } = size.getPoint(along);
    const place = line.getPoint(along).addScaledVector(forward, Math.sin((past * Math.PI) / 2) * Math.min(wide, deep) * round).addScaledVector(side, corner(Math.cos(angle)) * Math.max(0, wide) * open).addScaledVector(forward.cross(side), corner(Math.sin(angle)) * Math.max(0, deep) * open);
    return [[place.x, place.y, place.z], color];
  });
}

/** Pointed at both ends like a crystal, with the middle at the origin */
export function shard(width: number, height: number, depth = width, sides = 5): BufferGeometry {
  return join(new ConeGeometry(0.5, 0.62, sides).translate(0, 0.31, 0), new ConeGeometry(0.5, 0.38, sides).rotateX(Math.PI).rotateY(Math.PI).translate(0, -0.19, 0)).scale(width, height, depth);
}
/** Colors from one to the next, each with the value where it is reached */
export type Gradient = [value: number, color: number][];

/** Paints each corner of a shape. The color of a place is given by a value and its gradient. */
export function tinted(geometry: BufferGeometry, colorAt: (x: number, y: number, z: number) => [value: number, gradient: Gradient]): BufferGeometry {
  const { position } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  const [color, next] = [new Color(), new Color()];
  for (let index = 0; index < position.count; index++) {
    const [value, gradient] = colorAt(position.getX(index), position.getY(index), position.getZ(index));
    const above = gradient.findIndex(([limit]) => limit > value);
    const to = above < 0 ? gradient.length - 1 : above;
    const from = Math.max(0, to - 1);
    const part = to === from ? 0 : (value - gradient[from][0]) / (gradient[to][0] - gradient[from][0]);
    color.set(gradient[from][1]).lerp(next.set(gradient[to][1]), Math.min(1, Math.max(0, part))).toArray(colors, index * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  return geometry;
}

/** A surface from a formula that gives a place and a color for each u and v from 0 to 1 */
export function surface(columns: number, rows: number, at: (u: number, v: number) => [place: [x: number, y: number, z: number], color: Color]): BufferGeometry {
  const [positions, colors] = [new Float32Array((columns + 1) * (rows + 1) * 3), new Float32Array((columns + 1) * (rows + 1) * 3)];
  const faces: number[] = [];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const index = row * (columns + 1) + column;
      const [place, color] = at(column / columns, row / rows);
      positions.set(place, index * 3);
      color.toArray(colors, index * 3);
      if (row < rows && column < columns) faces.push(index, index + 1, index + columns + 2, index, index + columns + 2, index + columns + 1);
    }
  }
  const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(positions, 3)).setAttribute("color", new BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

/** The same with texture coordinates instead of colors, for a surface that gets a picture */
export function sheet(columns: number, rows: number, at: (u: number, v: number) => [x: number, y: number, z: number], picture: (u: number, v: number) => [u: number, v: number] = (u, v) => [u, v]): BufferGeometry {
  const white = new Color(0xffffff);
  const geometry = surface(columns, rows, (u, v) => [at(u, v), white]);
  geometry.deleteAttribute("color");
  const places = Array.from({ length: (columns + 1) * (rows + 1) }, (_, index) => picture((index % (columns + 1)) / columns, Math.floor(index / (columns + 1)) / rows));
  return geometry.setAttribute("uv", new BufferAttribute(new Float32Array(places.flat()), 2));
}

/** The same for the other side of a body */
export function mirror(part: BufferGeometry): BufferGeometry {
  const geometry = part.index ? part.toNonIndexed() : part.clone();
  geometry.scale(-1, 1, 1);
  /* this turns the faces inside out, so two corners of each change places, with all that belongs to them */
  for (const { array, itemSize } of Object.values(geometry.attributes)) {
    for (let index = 0; index < array.length; index += itemSize * 3) {
      for (let axis = index + itemSize; axis < index + itemSize * 2; axis++) [array[axis], array[axis + itemSize]] = [array[axis + itemSize], array[axis]];
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** What is built for the left side, for one of the two sides */
export const onSide = (side: 1 | -1, parts: BufferGeometry[]): BufferGeometry[] => (side > 0 ? parts : parts.map(mirror));

/** Faces that turn less than this against each other look like one round surface, the others have an edge between them. As cosine */
const EDGE = Math.cos(0.75);
/** So that the same place always has the same number */
const PLACES_PER_METER = 1024;

/** The light on round shapes, without the edges between their faces */
export function soften(geometry: BufferGeometry, edge = EDGE): BufferGeometry {
  const { array, count } = geometry.attributes.position;
  const normals = new Float32Array(count * 3);
  const corners = new Map<number, number[]>();
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  const faces = Array.from({ length: count / 3 }, (_, face) => {
    a.fromArray(array, face * 9);
    b.fromArray(array, face * 9 + 3).sub(a);
    c.fromArray(array, face * 9 + 6).sub(a);
    /* the length is that of the area, so that large faces count more */
    const across = b.clone().cross(c);
    const size = across.length() || 1;
    return { across, x: across.x / size, y: across.y / size, z: across.z / size };
  });
  const placeOf = (index: number) => {
    const [x, y, z] = [0, 1, 2].map((axis) => Math.round(array[index * 3 + axis] * PLACES_PER_METER) + 2 ** 16);
    return x + y * 2 ** 17 + z * 2 ** 34;
  };
  const places = Array.from({ length: count }, (_, index) => placeOf(index));
  places.forEach((place, index) => {
    const same = corners.get(place);
    if (same) same.push(Math.floor(index / 3));
    else corners.set(place, [Math.floor(index / 3)]);
  });
  for (let index = 0; index < count; index++) {
    const own = faces[Math.floor(index / 3)];
    a.set(0, 0, 0);
    for (const face of corners.get(places[index])!) {
      const other = faces[face];
      if (own.x * other.x + own.y * other.y + own.z * other.z >= edge) a.add(other.across);
    }
    (a.lengthSq() > 0 ? a : a.set(own.x, own.y, own.z)).normalize().toArray(normals, index * 3);
  }
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  return geometry;
}

export const join = (...parts: BufferGeometry[]): BufferGeometry => joined(parts, ["color"]);
/** For surfaces with a picture, it keeps the places in it. */
export const joinMapped = (...parts: BufferGeometry[]): BufferGeometry => joined(parts, ["color", "uv"]);
function joined(parts: BufferGeometry[], extras: string[]): BufferGeometry {
  /* they only stay if all parts have them */
  const kept = ["position", "normal", ...extras.filter((name) => parts.every((part) => part.attributes[name]))];
  const plain = parts.map((part) => {
    const geometry = part.index ? part.toNonIndexed() : part;
    for (const name of Object.keys(geometry.attributes)) if (!kept.includes(name)) geometry.deleteAttribute(name);
    return geometry;
  });
  return soften(mergeGeometries(plain));
}
