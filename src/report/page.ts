/*
 * A report has no areas on the ground, and of the enemies only its targets. The page of the website has both,
 * packed in it for its own replay. Only what is read of it is described here, see the decorations of Elite Insights.
 */
import { decompress } from "brotli/decompress.js";
import { encounters, speciesIcons } from "../data/index.ts";
import type { Agent } from "../replay/build/agents.ts";
import type { RawArea } from "../replay/build/events.ts";
import type { GroundShape, ShapeKind } from "../replay/model.ts";
import type { Interval, ReportPath } from "./format.ts";

/** Places are `x, y` on the picture of the arena, or `x, y, time` for one that moves */
interface PageConnector {
  masterID?: number;
  position?: number[];
  positions?: number[];
  /** In inches, downwards */
  offset?: [number, number] | null;
  offsetAfterRotation?: boolean;
}

/** Angles are in degrees and clockwise */
interface PageRotation {
  angle?: number;
  spinAngle?: number;
  /** Those of an interpolation: angle, time, angle, time */
  angles?: number[];
  masterID?: number;
  rotationOffset?: number;
}

interface PageDecoration {
  start: number;
  end: number;
  metadataSignature: number;
  fill?: boolean;
  growingEnd?: number;
  connectedTo?: PageConnector;
  rotationConnectedTo?: PageRotation | null;
  /** Of a skill of a player */
  skillMode?: { owner?: { ownerID?: number } } | null;
}

interface PageShape {
  signature: number;
  type: number;
  color: number;
  radius?: number;
  innerRadius?: number;
  outerRadius?: number;
  openingAngle?: number;
  width?: number;
  height?: number;
  nbPolygon?: number;
}

export interface PageActor {
  id: number;
  type: number;
  img: string;
  start: number;
  end: number;
  positions?: number[];
  angles?: number[];
  /* intervals as start, end, start, end */
  dc?: number[];
  hide?: number[];
  down?: number[];
  dead?: number[];
  hitboxWidth?: number;
}

export interface Page {
  inchToPixel: number;
  sizes: [number, number];
  pollingRate: number;
  colorMap: Record<string, string>;
  actors: PageActor[];
  decorationMetadata: PageShape[];
  decorationRenderings: PageDecoration[];
}

const MOB = 9;
const CIRCLE = 2;
const DOUGHNUT = 3;
const PIE = 11;
const RECTANGLE = 15;
const POLYGON = 21;

/** Undefined without a page, or if it cannot be read, as websites can change it at any time */
export function readPage(packed: string | undefined): Page | undefined {
  if (!packed) return undefined;
  try {
    const page = JSON.parse(new TextDecoder().decode(decompress(Uint8Array.from(atob(packed), (letter) => letter.charCodeAt(0))))) as Page;
    return [page.actors, page.decorationMetadata, page.decorationRenderings].every(Array.isArray) ? page : undefined;
  } catch {
    return undefined;
  }
}

const pairs = (flat: number[] = []): Interval[] => Array.from({ length: flat.length >> 1 }, (_, index) => [flat[index * 2], flat[index * 2 + 1]]);

/** The enemies besides the targets, like the hands of Deimos. The page only has their pictures, so only those of the fight are known. */
export function mobsOf({ actors }: Page, triggerID: number): { actor: PageActor; species: number; path: ReportPath }[] {
  const info = encounters[triggerID];
  const fileOf = (image = "") => image.split("/").at(-1);
  const species = [...(info?.trash ?? []), ...(info?.targets ?? [])];
  return actors.flatMap((actor) => {
    const found = actor.type === MOB ? species.find((id) => fileOf(speciesIcons[id]) === fileOf(actor.img)) : undefined;
    if (found === undefined) return [];
    const positions = pairs(actor.positions);
    const path: ReportPath = { start: actor.start, end: actor.end, positions, orientations: actor.angles, dc: [...pairs(actor.dc), ...pairs(actor.hide)], down: pairs(actor.down), dead: pairs(actor.dead) };
    return [{ actor, species: found, path }];
  });
}

interface Look {
  kind: ShapeKind;
  size: number[];
}

function lookOf({ type, radius = 0, innerRadius = 0, outerRadius = 0, openingAngle = 0, width = 0, height = 0, nbPolygon }: PageShape): Look | undefined {
  if (type === CIRCLE) return { kind: "circle", size: [radius] };
  if (type === DOUGHNUT) return { kind: "doughnut", size: [innerRadius, outerRadius] };
  if (type === PIE) return { kind: "pie", size: [radius, openingAngle] };
  if (type === RECTANGLE) return { kind: "rectangle", size: [width, height] };
  if (type === POLYGON) return { kind: nbPolygon === 6 ? "hexagon" : "circle", size: [radius] };
  return undefined;
}

function colorOf(rgba = ""): { color: string; opacity: number } {
  const [red = 255, green = 0, blue = 0, opacity = 0.3] = rgba.match(/[\d.]+/g)?.map(Number) ?? [];
  return { color: `#${[red, green, blue].map((value) => value.toString(16).padStart(2, "0")).join("")}`, opacity };
}

const radians = (degrees = 0) => (-degrees * Math.PI) / 180;

/** Areas that look like in a log instead of like on the page, by encounter. Undefined leaves one out. */
const STYLES: Record<number, (area: RawArea) => RawArea | undefined> = {
  /* Deimos: the black oil has a red edge of its own, the hands reach out of their circles, and the slices are faint */
  17154: (area) => {
    const [radius] = area.size;
    if (area.kind === "pie") return area.isOutline ? undefined : { ...area, color: "#ff9a18", opacity: 0.14, isGrowing: true };
    if (area.color === "#000000" && area.kind === "circle") return { ...area, style: "oil", opacity: 0.55 };
    if (area.color !== "#ff0000") return area;
    if (area.isOutline && radius >= 200) return undefined;
    return radius === 90 ? { ...area, style: "hands", color: "#c00c24", opacity: 0.35 } : area;
  },
};

export function areasOf(page: Page, triggerID: number, agentOf: (id: number | undefined) => Agent | undefined, toPlace: (x: number, y: number) => [number, number, number], end: number): RawArea[] {
  const shapes = new Map(page.decorationMetadata.map((shape) => [shape.signature, shape]));
  const actors = new Map(page.actors.map((actor) => [actor.id, actor]));
  /* like the positions of a report: at fixed times for everybody, starting with the first one after the actor appeared */
  const sample = (actor: PageActor, time: number, count: number) => Math.max(0, Math.min(count - 1, Math.floor(time / page.pollingRate) - Math.ceil(Math.max(actor.start, 0) / page.pollingRate)));

  return page.decorationRenderings.flatMap((decoration) => {
    const shape = shapes.get(decoration.metadataSignature);
    const look = shape && lookOf(shape);
    const to = decoration.connectedTo;
    const [start, until] = [Math.max(0, decoration.start), Math.min(end, decoration.end)];
    if (!look || !to || !(until > start)) return [];

    const master = to.masterID === undefined ? undefined : actors.get(to.masterID);
    const anchor = to.offset ? undefined : agentOf(to.masterID);
    const turn = decoration.rotationConnectedTo;
    let rotation: GroundShape["rotation"] = radians(turn?.angle ?? turn?.angles?.[0]);
    if (turn?.masterID !== undefined) {
      const faced = actors.get(turn.masterID);
      const angles = faced?.angles ?? [];
      if (anchor && turn.masterID === to.masterID && !turn.rotationOffset) rotation = "facing";
      else rotation = radians((faced && angles[sample(faced, start, angles.length)]) ?? 0) + radians(turn.rotationOffset);
    }

    /* where it is from when on */
    let places: [time: number, x: number, y: number][] = [];
    if (to.position) places = [[start, to.position[0], to.position[1]]];
    else if (to.positions) places = Array.from({ length: to.positions.length / 3 }, (_, index) => [to.positions![index * 3 + 2], to.positions![index * 3], to.positions![index * 3 + 1]]);
    else if (master?.positions?.length) {
      const at = sample(master, start, master.positions.length / 2);
      places = [[start, master.positions[at * 2], master.positions[at * 2 + 1]]];
    }

    const growingEnd = decoration.growingEnd ?? 0;
    const source = agentOf(decoration.skillMode?.owner?.ownerID);
    return places.flatMap(([time, pixelX, pixelY], index): RawArea[] => {
      const from = index === 0 ? start : Math.max(start, time);
      const next = places[index + 1]?.[0];
      const stops = next === undefined ? until : Math.min(until, next);
      if (!(stops > from)) return [];
      const point = toPlace(pixelX, pixelY);
      if (to.offset) {
        const [forward, side] = [to.offset[0], -to.offset[1]];
        const angle = to.offsetAfterRotation && typeof rotation === "number" ? rotation : 0;
        point[0] += forward * Math.cos(angle) - side * Math.sin(angle);
        point[1] += forward * Math.sin(angle) + side * Math.cos(angle);
      }
      const area: RawArea = {
        ...look,
        ...colorOf(page.colorMap[shape!.color]),
        start: from,
        end: stops,
        isOutline: decoration.fill === false,
        isGrowing: growingEnd > from,
        ...(look.kind === "circle" && growingEnd > from && growingEnd < stops ? { growsFor: growingEnd - from } : {}),
        anchor: anchor,
        point,
        rotation,
        ...(turn?.spinAngle ? { spin: radians(turn.spinAngle) / ((until - start) / 1000) } : {}),
        isPlayerSkill: Boolean(decoration.skillMode),
        source,
      };
      const styled = STYLES[triggerID] ? STYLES[triggerID](area) : area;
      return styled ? [styled] : [];
    });
  });
}
