/*
 * The perch of Gorseval in Spirit Vale: a tower of rock that is grown over with ivy, in a gorge between old trees.
 * All places were measured in the map of the game. Those on the floor are in inches from its middle, to the east and to the south.
 */
export type Spot = [east: number, south: number, width: number, depth: number];

/** How far the bones reach from the middle, before the moss at the rim starts. In equal steps from the east over the south */
export const BONES = [1280, 1260, 1130, 1320, 1310, 1365, 1345, 1310, 1320, 1300, 1345, 1450, 1405, 1260, 1010, 1345];

export const FLOOR: { moss: Spot[]; earth: Spot[]; leaves: Spot[] } = {
  moss: [
    [-190, -695, 340, 290], [-715, -800, 370, 370], [-545, -905, 500, 210], [170, -1090, 760, 420], [505, -630, 500, 670], [840, -965, 500, 420], [590, -295, 760, 500], [420, -40, 420, 290], [-820, -460, 210, 210],
    [-190, -85, 250, 210], [85, 335, 500, 340], [440, 400, 185, 210], [-1090, 380, 500, 420], [-565, 665, 235, 170], [105, 770, 170, 170], [-105, 880, 125, 150], [-650, 945, 250, 295], [880, 540, 150, 150], [695, 695, 210, 185], [470, 925, 125, 100], [1080, -115, 145, 145],
  ],
  earth: [[-1090, -530, 400, 560], [-640, -60, 520, 560], [-330, -300, 340, 150], [-590, 160, 400, 200], [-1450, -190, 150, 130], [-1430, 60, 165, 185], [145, -60, 150, 190], [-525, 545, 110, 90]],
  /* reddish, with fallen leaves and toadstools */
  leaves: [[-380, 0, 210, 520], [-105, 45, 170, 200], [-1155, 45, 300, 180], [-370, 440, 165, 230]],
};

/** Where the rock looks out of the moss at the rim. The width is that along the rim. */
export const STONES: Spot[] = [
  [-1575, 540, 420, 230], [-1640, 130, 270, 130], [-1700, 100, 200, 110], [-1630, -290, 200, 130], [-1590, -630, 310, 130], [-1380, -960, 170, 90], [-1185, -1180, 300, 170], [-850, -1430, 200, 130], [-580, -1575, 260, 180], [-175, -1630, 170, 130],
  [115, -1645, 300, 170], [505, -1555, 190, 150], [855, -1420, 300, 180], [1155, -1190, 160, 100], [1380, -1000, 270, 150], [1545, -640, 150, 140], [1640, -380, 290, 150], [1650, 20, 170, 80], [1660, 355, 310, 110], [1505, 755, 180, 90],
  [1325, 1050, 310, 180], [1015, 1335, 190, 130], [755, 1490, 280, 190], [355, 1615, 190, 170], [35, 1680, 310, 170], [-365, 1615, 170, 170], [-670, 1535, 280, 190], [-1030, 1345, 150, 110], [-1240, 1140, 260, 150], [-1470, 800, 150, 120],
];

/** Trees that are older than everything else, with the radius of their trunk. They lean to another place high above. */
export const TREES: { place: [x: number, y: number]; radius: number; top: [x: number, y: number] }[] = [
  /* two trunks that have grown together */
  { place: [130, -1190], radius: 430, top: [40, -900] }, { place: [800, -1230], radius: 450, top: [980, -860] },
  { place: [4360, -3778], radius: 385, top: [5060, -4560] },
  { place: [-1540, -1730], radius: 410, top: [-1900, -1500] },
  { place: [-1240, -6380], radius: 330, top: [-1700, -6600] }, { place: [-680, -6900], radius: 260, top: [-720, -7500] }, { place: [280, -7960], radius: 250, top: [120, -8500] },
];

/** A gate of a ruin, in the only gap between the cliffs */
export const GATE: { place: [x: number, y: number]; opening: [width: number, height: number] } = { place: [-2892, -4328], opening: [970, 1020] };

/** Slabs of rock that stand in front of the cliffs, reddish or blue: place, width and height above the floor */
export const SLABS: { color: number; places: [x: number, y: number, width: number, height: number][] }[] = [
  { color: 0xa58f7c, places: [[4650, -1880, 560, 2600], [5050, -2560, 640, 3300], [5150, -5450, 600, 2700], [4700, -6500, 520, 2300], [3640, -1130, 700, 1500], [-2560, -5480, 520, 1900], [2700, -8350, 620, 2500]] },
  { color: 0x43525e, places: [[4900, -2230, 480, 2200], [5260, -3050, 460, 2700], [5150, -6050, 480, 2100], [2150, -8500, 520, 2100]] },
  /* an olive one that leans against the tower */
  { color: 0x6e6b55, places: [[170, -6640, 380, -260], [480, -7000, 520, -420], [800, -7380, 440, -640]] },
];

/** Bushes with red flowers, and the high ferns between them */
export const BUSHES: [x: number, y: number, size: number][] = [
  [-1380, -2660, 2.4], [-1080, -2480, 2], [-1650, -2380, 2.2],
  [-1240, -5620, 2.3], [-860, -5950, 2], [-760, -6760, 2.7], [-240, -7020, 2.4], [-1080, -7080, 2.8], [80, -7420, 2.3], [-420, -7680, 2.9], [560, -7900, 2.5],
  [3420, -7640, 2.6], [3760, -7300, 2.8], [4040, -6900, 2.4], [4330, -6520, 2.6], [3140, -8040, 2.7],
];
export const FERNS: [x: number, y: number, size: number][] = [[2344, -7558, 7.5], [1720, -7980, 5.5], [2860, -7900, 5.8], [-900, -6480, 4], [3560, -7900, 4.4], [-1500, -2900, 3.4]];
