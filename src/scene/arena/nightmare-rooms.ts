/* The three rooms of the Nightmare in inches of the game, x to the east and y to the north. The sizes were measured in the real map. */
import type { Outline } from "./blueprint.ts";
import { METERS } from "../space.ts";

type Place = [x: number, y: number];

export interface Room {
  outline: Outline;
  /** The planks lead away from here. */
  hub: Place;
}

/** The middle of a rectangle around a place in the game, which is also the middle of its floor */
export function middleOf(outline: Outline): Place {
  const range = (axis: 0 | 1) => outline.map((point) => point[axis]);
  return [0, 1].map((axis) => (Math.min(...range(axis as 0 | 1)) + Math.max(...range(axis as 0 | 1))) / 2) as Place;
}

/** Turns places in the game into meters on the floor, x to the east and y to the south */
export const onFloor = ([middleX, middleY]: Place) => ([x, y]: Place): Place => [(x - middleX) * METERS, (middleY - y) * METERS];

/** All outlines are counterclockwise. */
export const MAMA_ROOM: Room & Record<"boards" | "northBoards", Outline> & Record<"heaps", Place[]> = {
  outline: [
    [1849, 6398], [1979, 6086], [2179, 5727], [2440, 5358], [2734, 5062], [2967, 4853], [3228, 4700], [3522, 4597], [3885, 4563], [4211, 4581], [4493, 4645], [4737, 4803],
    [4999, 5046], [5325, 5484], [5488, 5878], [5623, 6226], [5725, 6530], [5525, 6670], [5064, 6849], [4603, 7042], [4276, 7140], [3950, 7182], [3620, 7169], [3097, 7147], [2636, 7084], [2179, 6931], [1743, 6759],
  ],
  hub: [3830, 6290],
  boards: [[1700, 6900], [1700, 5900], [2400, 5100], [3500, 4500], [4300, 4500], [4480, 5000], [4540, 5420], [4340, 5650], [3970, 5665], [3560, 5780], [3300, 5960], [3230, 6200], [3130, 6560], [3000, 6960], [2700, 7100]],
  northBoards: [[3230, 7250], [3330, 6760], [3560, 6610], [3960, 6630], [4340, 6700], [4480, 7250]],
  heaps: [[3555, 6289], [4567, 6243]],
};

export const SIAX_ROOM: Room & Record<"earth", Outline> = {
  outline: [
    [759, -3474], [835, -3816], [949, -4082], [1709, -4101], [2317, -4139], [2811, -4139], [2819, -3778], [2868, -3474], [2895, -3132], [2879, -2790], [2811, -2448], [2659, -2144], [2469, -1840],
    [2165, -1688], [1899, -1536], [1880, -985], [1329, -985], [1310, -1650], [1196, -1954], [1006, -2163], [854, -2410], [759, -2714], [721, -3094],
  ],
  hub: [1595, -3020],
  /* no planks lie here */
  earth: [[1290, -3480], [1200, -4200], [2540, -4200], [2560, -2600], [2440, -2420], [2300, -2320], [2130, -2060], [2080, -1900], [2230, -1700], [1900, -1400], [1900, -900], [1300, -900], [1330, -1690], [1500, -1760], [1960, -1760], [2010, -2160], [2060, -2360], [2240, -2360], [2210, -2790], [2320, -2830], [2310, -3260], [2080, -3250], [2030, -3000]],
};

/** It is round. The twigs lie between the planks along the wall and the ground in the middle. */
export const ENSOLYSS_ROOM = { x: 1572, y: 1476, radius: 1104, planks: 905, twigs: [610, 960] };
