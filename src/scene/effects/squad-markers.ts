import { CanvasTexture, Group, Sprite, SpriteMaterial, SRGBColorSpace } from "three";
import type { SquadMarker } from "../../replay/model.ts";
import { toScene } from "../space.ts";

const SIZE = 1.5;
const HEIGHT = 1.1;
/** In the order of the game: arrow, circle, heart, square, star, swirl, triangle, cross */
const SYMBOLS: [symbol: string, color: string][] = [["➤", "#e85a4a"], ["●", "#b06ae0"], ["♥", "#e84a6a"], ["■", "#4a8ae8"], ["★", "#e8b84a"], ["◉", "#3ec8c8"], ["▲", "#5ac84a"], ["✖", "#e8e0d0"]];

function drawSymbol([symbol, color]: [string, string]): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d")!;
  context.font = "96px sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineWidth = 10;
  context.strokeStyle = "rgba(0, 0, 0, 0.8)";
  context.fillStyle = color;
  context.strokeText(symbol, 64, 68);
  context.fillText(symbol, 64, 68);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The markers that a commander placed on the ground */
export class SquadMarkers {
  readonly group = new Group();
  private readonly sprites: { marker: SquadMarker; sprite: Sprite }[];

  constructor(markers: SquadMarker[]) {
    this.sprites = markers
      .filter((marker) => SYMBOLS[marker.index])
      .map((marker) => {
        const sprite = new Sprite(new SpriteMaterial({ map: drawSymbol(SYMBOLS[marker.index]), depthWrite: false }));
        toScene(marker.point, sprite.position).y += HEIGHT;
        sprite.scale.setScalar(SIZE);
        this.group.add(sprite);
        return { marker, sprite };
      });
  }

  update(time: number): void {
    for (const { marker, sprite } of this.sprites) sprite.visible = marker.start <= time && time < marker.end;
  }
}
