// config.js — every tuning number and colour for Turkey Run: Escape the Farm, in one place.
//
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window, so no
// rule below depends on the screen size. The game is a side-scrolling escape: the turkey runs
// right on autopilot, the farmer chases from the left, and the player jumps, slides and weaves
// to clear fences, hay bales, ovens and thrown carving knives on the way from the farmyard to
// the kitchen door.

/** The logical play area every rule is written against. */
export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/**
 * The turkey. Running speed is the world's scroll rate; it rises with the stage. Gravity and
 * jumpImpulse are tuned together so a jump clears a fence and lands inside a lane change.
 */
export const PLAYER = {
  x: 300,
  width: 76,
  height: 58,
  slideHeight: 30,
  runSpeed: 470,
  runSpeedPerStage: 42,
  gravity: 2100,
  jumpImpulse: 980,
  maxJumps: 1,
  invulnerable: 1.6,
};

/**
 * The farmer behind the turkey. He stalks forward only while the turkey is in front of him and
 * backs off when the turkey runs clean, so a clean run never loses ground: he is a pressure, not
 * a wall. The gap starts wide; a stumble (a hit, or a soaked farmer) throws him backwards. The
 * turkey is caught only when the gap finally closes to grabReach.
 */
export const FARMER = {
  width: 84,
  height: 108,
  startGap: 720,
  minGap: 210,
  closeRate: 9,
  closeRatePerStage: 3,
  recoverRate: 120,
  grabReach: 70,
  stumbleOnHit: 260,
};

/** Ground obstacles that must be jumped or slid under. */
export const OBSTACLE = {
  fence: { width: 54, height: 82 },
  hay: { width: 96, height: 64 },
  oven: { width: 150, height: 118 },
  hurdle: { width: 44, height: 52 },
  minGap: 1.15,
  maxGap: 2.1,
  points: 2,
  hitPenalty: 1,
};

/**
 * Thrown carving knives. Each is thrown at one of two heights: `lowY` sits at the turkey's knees
 * (jump over it) and `highY` at its chest when standing (slide under it). Keeping the two bands
 * well apart is what makes "jump the low ones, slide the high ones" a fair, readable rule.
 */
export const KNIFE = {
  width: 46,
  height: 18,
  throwSpeed: 560,
  throwSpeedPerStage: 60,
  speedJitter: 90,
  interval: 1.35,
  intervalScale: 0.92,
  minInterval: 0.55,
  margin: 120,
  lowY: FIELD.groundY - 30,
  highY: FIELD.groundY - 132,
  points: 4,
};

/** Corn cobs to collect (score) and a bucket of water that stumbles the farmer (relief). */
export const PICKUP = {
  corn: { size: 26, points: 25, interval: 1.2, intervalJitter: 0.9 },
  water: { width: 44, height: 46, interval: 9, intervalJitter: 4, chance: 0.35 },
  y: { low: FIELD.groundY - 40, high: FIELD.groundY - 176 },
};

/** Puffs of feathers the turkey sheds when hit; purely visual, capped so nothing grows. */
export const PUFF = { size: 16, life: 0.5, max: 40 };

/** Lives at the start, and the score milestones that grant an extra life (once each). */
export const LIVES = 3;
export const EXTRA_LIFE_SCORES = [400, 1200];

/**
 * Stages, in order, from the farmyard to the kitchen. Each stage sets the backdrop and which
 * obstacles spawn; distance (metres) decides when the next one begins. Speed keeps rising past
 * the last stage up to runSpeedMax.
 */
export const STAGES = [
  { name: 'Farmyard', at: 0, sky: '#7cb8ff', skyLow: '#bfe0ff', haze: '#e8f3ff', ground: '#6b8f4e', groundDark: '#4f6f38', fenceColor: '#caa46a', props: ['fence', 'hay', 'hurdle'] },
  { name: 'Barn Run', at: 260, sky: '#ff9d52', skyLow: '#ffc78a', haze: '#ffe3b8', ground: '#8a6844', groundDark: '#6a4e30', fenceColor: '#8a5a2b', props: ['fence', 'hay', 'hurdle', 'oven'] },
  { name: 'The Kitchen', at: 620, sky: '#2a2036', skyLow: '#4a3550', haze: '#6a4a5c', ground: '#4a3b46', groundDark: '#332a33', fenceColor: '#b0563c', props: ['hurdle', 'oven', 'fence'] },
];
export const RUN_SPEED_MAX = PLAYER.runSpeed + PLAYER.runSpeedPerStage * 8;

/** How fast distance advances (metres per second) at the base running speed. */
export const METRES_PER_PIXEL = 0.1;

/** Falling feathers and the palette shared by the world and the renderer. */
export const PALETTE = {
  backdrop: '#11141b',
  turkeyBody: '#8a5230',
  turkeyWing: '#a86a3d',
  turkeyHead: '#c9d2e3',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2c94c',
  turkeyLeg: '#e8a33c',
  feather: ['#a0522d', '#d2691e', '#e8a33c', '#c9d2e3'],
  farmerBody: '#c0392b',
  farmerOveralls: '#3a5a8a',
  farmerHat: '#d9c48a',
  farmerSkin: '#e8b98a',
  knife: '#d6dbe3',
  knifeHandle: '#6b4423',
  corn: '#f2c94c',
  cornLeaf: '#4e9a3a',
  water: '#5aa8e0',
  oven: '#3d3d44',
  ovenGlow: '#ff7a3c',
  hay: '#e0b34c',
  panel: '#252b38',
  panelEdge: '#3a4252',
  text: '#eef1f5',
  muted: '#98a1b2',
  danger: '#e5534b',
  good: '#6fcf6a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best distance and score are kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
