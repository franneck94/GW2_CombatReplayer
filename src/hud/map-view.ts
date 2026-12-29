export type Rect = [minX: number, minY: number, maxX: number, maxY: number];

const MAX_ZOOM = 8;

/** Which part of the arena the minimap shows. When it is zoomed in, it follows the selected player, but never leaves the arena. */
export class MapView {
  zoom = 1;
  private readonly middle: [x: number, y: number];
  private readonly length: number;
  private center: [x: number, y: number];
  private player: [x: number, y: number];
  /** How far somebody dragged the map away from the player */
  private offset: [x: number, y: number] = [0, 0];

  /** The size and the margin are in pixels. */
  constructor(
    [minX, minY, maxX, maxY]: Rect,
    private readonly size: number,
    private readonly margin: number,
  ) {
    this.middle = [(minX + maxX) / 2, (minY + maxY) / 2];
    this.center = this.player = this.middle;
    this.length = Math.max(maxX - minX, maxY - minY);
  }

  get scale(): number {
    return ((this.size - this.margin * 2) / this.length) * this.zoom;
  }

  /** What is visible on the whole map */
  get area(): { x: number; y: number; length: number } {
    return { x: this.center[0], y: this.center[1], length: this.size / this.scale };
  }

  get canZoomIn(): boolean {
    return this.zoom < MAX_ZOOM;
  }

  zoomBy(factor: number): void {
    this.zoom = Math.min(MAX_ZOOM, Math.max(1, this.zoom * factor));
    if (this.zoom === 1) this.lookAtPlayer();
    this.center = this.keepInside(this.center);
  }

  /** In pixels */
  drag(x: number, y: number): void {
    this.center = this.keepInside([this.center[0] - x / this.scale, this.center[1] + y / this.scale]);
    this.offset = [this.center[0] - this.player[0], this.center[1] - this.player[1]];
  }

  /** Forgets where somebody dragged the map. */
  lookAtPlayer(): void {
    this.offset = [0, 0];
  }

  follow(x: number, y: number): void {
    this.player = [x, y];
    this.center = this.keepInside([x + this.offset[0], y + this.offset[1]]);
  }

  /** From the game to the map */
  toMap(x: number, y: number): [number, number] {
    return [this.size / 2 + (x - this.center[0]) * this.scale, this.size / 2 - (y - this.center[1]) * this.scale];
  }

  /** From the map to the game */
  toGame(x: number, y: number): [number, number] {
    return [this.center[0] + (x - this.size / 2) / this.scale, this.center[1] - (y - this.size / 2) / this.scale];
  }

  private keepInside(center: [number, number]): [number, number] {
    const reach = (this.length / 2) * (1 - 1 / this.zoom);
    return [0, 1].map((axis) => Math.min(this.middle[axis] + reach, Math.max(this.middle[axis] - reach, center[axis]))) as [number, number];
  }
}
