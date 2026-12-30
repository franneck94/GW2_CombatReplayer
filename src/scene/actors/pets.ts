/* The large pets of players */
import { playerGolem } from "./flesh-golem.ts";
import { playerMech } from "./jade-mech.ts";
import type { LookTable } from "./look.ts";

export const PETS: LookTable = [
  [[23549], { build: playerMech, scale: 1 }],
  [[1792], { build: playerGolem, scale: 1 }],
];
