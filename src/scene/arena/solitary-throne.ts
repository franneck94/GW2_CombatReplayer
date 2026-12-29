/* The Solitary Throne of the Eternal Tyrant in inches of the game, x to the east and y to the north. The places and sizes were measured in the real map. */

export const THRONE = { x: 1654, y: -8, radius: 1930 };
/** Leads to the south. It ends at the gate of a palace. */
export const BRIDGE = { width: 470, end: -5000, gate: -6600 };

export interface Body {
  x: number;
  y: number;
  radius: number;
  /** Above the platform */
  up: number;
  hasRing?: boolean;
}

/** Balls like blue marble. Some of the heights are only guessed. */
export const PLANETS: Body[] = [
  { x: -2750, y: 5960, radius: 710, up: 1500, hasRing: true },
  { x: -1400, y: 3670, radius: 80, up: 900 },
  { x: -1150, y: 3230, radius: 120, up: 1300 },
  { x: -6390, y: 2680, radius: 120, up: 800 },
  { x: -3200, y: 360, radius: 300, up: 1500 },
  { x: -4750, y: -2140, radius: 300, up: 700 },
  { x: -4290, y: -3320, radius: 550, up: 1640 },
  { x: -3440, y: -3250, radius: 170, up: 1100 },
  { x: -1470, y: -2430, radius: 130, up: 300 },
  { x: 4410, y: -3640, radius: 300, up: 500, hasRing: true },
  { x: 6020, y: -3960, radius: 550, up: 1600 },
  { x: 6410, y: -3370, radius: 240, up: 2300 },
  { x: 6190, y: -6530, radius: 540, up: 2540 },
  { x: 5330, y: -6530, radius: 170, up: 1200 },
  { x: -1030, y: -7500, radius: 640, up: 900, hasRing: true },
  { x: 6930, y: 2020, radius: 290, up: 1300 },
  { x: -1470, y: -6710, radius: 120, up: 400 },
];
/** Discs of white marble and gold */
export const SUNS: Body[] = [
  { x: 4750, y: 4610, radius: 1260, up: -300 },
  { x: 6690, y: -2090, radius: 1260, up: -700 },
];
