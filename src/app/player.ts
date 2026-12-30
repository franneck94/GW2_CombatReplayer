export const SPEEDS = [0.1, 0.25, 0.5, 1, 2, 4, 8];

/** The clock of the replay */
export class Player {
  time: number;
  isPlaying = false;
  speed = 1;
  private readonly listeners = new Set<() => void>();

  constructor(
    readonly start: number,
    readonly end: number,
  ) {
    this.time = start;
  }

  /** Goes on by the time that passed, in milliseconds */
  advance(elapsed: number): void {
    if (!this.isPlaying) return;
    this.time = Math.min(this.end, this.time + elapsed * this.speed);
    if (this.time >= this.end) this.pause();
  }

  play(): void {
    if (this.time >= this.end) this.time = this.start;
    this.isPlaying = true;
    this.notify();
  }

  pause(): void {
    this.isPlaying = false;
    this.notify();
  }

  toggle(): void {
    if (this.isPlaying) this.pause();
    else this.play();
  }

  seek(time: number): void {
    this.time = Math.max(this.start, Math.min(this.end, time));
    this.notify();
  }

  setSpeed(speed: number): void {
    this.speed = speed;
    this.notify();
  }

  changeSpeed(steps: number): void {
    const index = SPEEDS.indexOf(this.speed) + steps;
    this.setSpeed(SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, index))]);
  }

  /** For changes that do not come from the time that passes */
  onChange(listener: () => void): void {
    this.listeners.add(listener);
  }

  private notify(): void {
    for (const listener of this.listeners) listener();
  }
}

/** When the frame after this one is due, or undefined while this one comes too early for the limit. */
export function nextFrameDue(due: number, now: number, frameRate: number): number | undefined {
  /* the screen's frames are never exactly on time */
  if (now < due - 1) return undefined;
  /* from the due time and not from now, or 60 on a screen with 144 Hz would become 48 */
  return Math.max(due + 1000 / frameRate, now);
}
