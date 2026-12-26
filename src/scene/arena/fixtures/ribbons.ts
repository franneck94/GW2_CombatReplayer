/* The ribbons of Xera: a red and a white one with golden edges wind around a tower while she holds it, and unwind again */
import { DoubleSide, Group, Mesh, MeshStandardMaterial, type BufferGeometry } from "three";
import { band, type Point } from "../../actors/bosses/bones.ts";
import { addRelief } from "../../relief.ts";
import { METERS } from "../../space.ts";
import { createRandom } from "../random.ts";
import { ease, follow, stateOf, type FixtureBuilder } from "./parts.ts";

/** Her animation that winds them, and the one that takes them away */
const [WIND, UNWIND] = ["warmupc", "zeropose"];
const WIND_SECONDS = 2.5;
const UNWIND_SECONDS = 1.2;
const STEPS = 16;
/** Of a circle */
const ARC = 1.7;
/** All sizes are parts of the radius of a tower. */
const WIDTHS = [0.004, 0.13, 0.21, 0.23, 0.23, 0.21, 0.17, 0.004];
const COLORS = [{ cloth: 0xa81c18, pattern: 0xc8701e }, { cloth: 0xe4dccf, pattern: 0xd6bf90 }];
const EDGE = 0xa8792f;

/** Around a tower with the radius 1, higher on one side, and pointed at both ends. Its layers share one line. */
function ribbon(widen: (width: number) => number, thickness: number): BufferGeometry {
  const points = Array.from({ length: STEPS }, (_, index): Point => {
    const angle = (index / (STEPS - 1)) * Math.PI * ARC;
    const reach = 1.24 + Math.sin(angle * 1.4) * 0.09;
    return [Math.cos(angle) * reach, Math.sin(angle - 0.5) * 0.55, Math.sin(angle) * reach];
  });
  return band(points, WIDTHS.map(widen), "outward", thickness);
}

export const buildRibbons: FixtureBuilder = (fixtures) => {
  const random = createRandom(53);
  const object = new Group();
  const cloth = (color: number, metalness = 0) => addRelief(new MeshStandardMaterial({ color, roughness: 0.75, metalness, side: DoubleSide }), { contrast: 0.5 });
  const [face, border, middle] = [ribbon((width) => width, 0.012), ribbon((width) => width + 0.026, 0.006), ribbon((width) => width * 0.42, 0.018)];
  const edge = cloth(EDGE, 0.4);
  const surfaces = COLORS.map((color) => [cloth(color.cloth), edge, cloth(color.pattern, 0.25)]);
  const towers = fixtures.map((fixture) => {
    const group = new Group();
    follow(group, fixture, 0);
    group.scale.setScalar((fixture.radius ?? 0) * METERS);
    /* each of them is drawn up to where it is wound, so they cannot share their geometry */
    const layers = surfaces.flatMap((materials, index) => {
      const [turn, height] = [random() * 1.2 + index * Math.PI, index * 0.24 - 0.1 + random() * 0.12];
      return [face, border, middle].map((geometry, layer) => {
        const mesh = new Mesh(geometry.clone(), materials[layer]);
        mesh.rotation.y = turn;
        mesh.position.y = height;
        mesh.castShadow = layer === 0;
        mesh.receiveShadow = true;
        group.add(mesh);
        return mesh.geometry;
      });
    });
    object.add(group);
    return { fixture, group, layers };
  });
  const count = face.attributes.position.count;
  return {
    object,
    update: (time) => {
      for (const { fixture, group, layers } of towers) {
        const { name, since } = stateOf(fixture, time);
        const share = name === WIND ? ease(since / WIND_SECONDS) : name === UNWIND ? 1 - ease(since / UNWIND_SECONDS) : 0;
        group.visible = share > 0.01;
        for (const layer of layers) layer.setDrawRange(0, Math.floor((share * count) / 3) * 3);
      }
    },
  };
};
