// Turkey Run — Escape Thanksgiving: every tuned number and every stage in one place.
// The turkey runs left to right across three stages (farmyard, barn, kitchen) toward
// the exit gate on the right edge. Each stage is harder: a faster farmer, more knives,
// and in the kitchen a hot oven and spinning floor knives join the chase.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const BEST_KEY = 'turkey-run-best';

/** How the turkey moves: base speed, dash burst, and the brief shield after a hit. */
export const PLAYER = {
  radius: 20,
  speed: 265,
  dashSpeed: 560,
  dashTime: 0.16,
  dashCooldown: 1.1,
  invulnerableTime: 1.6,
  lives: 3,
};

/** The farmer: patrol speed, chase speed (a touch faster than the turkey, but he tires), and senses. */
export const FARMER = {
  radius: 24,
  patrolSpeed: 105,
  chaseSpeed: 282,
  searchSpeed: 150,
  sightRange: 330,
  catchRadius: 34,
  staminaMax: 2.8,
  staminaDrain: 1,
  staminaRest: 1.6,
  breathTime: 1.4,
  knifeCooldown: 3.4,
  knifeSpeed: 420,
};

/** Points: corn, a stage cleared, and the escape bonus at the end of the kitchen. */
export const SCORE = {
  corn: 100,
  feather: 150,
  stageClear: 500,
  escaped: 1000,
  distancePerPx: 1,
};

/** Combo: corn picked up within this window of the last one multiplies its points. */
export const COMBO_WINDOW = 4;
export const COMBO_MAX = 5;

/** Autumn palette, shared by every screen so the game reads as one place. */
export const PALETTE = {
  sky: '#f7c873',
  grass: '#c98f3d',
  grassDark: '#b57a2e',
  dirt: '#8a5a2b',
  wood: '#7a4a21',
  woodLight: '#96602e',
  hay: '#e8b64c',
  hayDark: '#c9972f',
  tile: '#d9c9a8',
  tileDark: '#c4b28c',
  oven: '#3d3a38',
  ovenGlow: '#ff7a1a',
  cream: '#fff3d6',
  brown: '#5a3418',
  red: '#c0392b',
  green: '#4e7a2e',
};

/**
 * One stage: name, floor, obstacles, pickups, hazards and the farmer's tuning.
 * Obstacles are {x, y, w, h, kind}: fence (blocks, hides nothing), hay (blocks, hides the
 * turkey inside), crate (blocks), oven (blocks and burns), knifeFloor (spinning knife: hurts).
 * kind 'exit' is the gate: reaching it clears the stage.
 */
export const STAGES = [
  {
    name: '1 · FARMYARD',
    floor: 'farmyard',
    farmerSpeed: 1.0,
    knifeRate: 0.45,
    knifeCount: 0,
    corn: 9,
    feathers: 1,
    obstacles: [
      { x: 300, y: 90, w: 150, h: 26, kind: 'fence' },
      { x: 300, y: 604, w: 150, h: 26, kind: 'fence' },
      { x: 620, y: 300, w: 26, h: 150, kind: 'fence' },
      { x: 880, y: 90, w: 26, h: 150, kind: 'fence' },
      { x: 880, y: 480, w: 26, h: 150, kind: 'fence' },
      { x: 520, y: 150, w: 90, h: 70, kind: 'hay' },
      { x: 760, y: 520, w: 90, h: 70, kind: 'hay' },
      { x: 1020, y: 300, w: 90, h: 70, kind: 'hay' },
      { x: 180, y: 330, w: 70, h: 70, kind: 'crate' },
    ],
    exit: { x: 1216, y: 300, w: 40, h: 120 },
  },
  {
    name: '2 · THE BARN',
    floor: 'barn',
    farmerSpeed: 1.08,
    knifeRate: 0.7,
    knifeCount: 2,
    corn: 10,
    feathers: 1,
    obstacles: [
      { x: 260, y: 0, w: 26, h: 220, kind: 'fence' },
      { x: 260, y: 500, w: 26, h: 220, kind: 'fence' },
      { x: 560, y: 140, w: 26, h: 220, kind: 'fence' },
      { x: 560, y: 480, w: 26, h: 240, kind: 'fence' },
      { x: 860, y: 0, w: 26, h: 180, kind: 'fence' },
      { x: 860, y: 540, w: 26, h: 180, kind: 'fence' },
      { x: 380, y: 330, w: 90, h: 70, kind: 'hay' },
      { x: 700, y: 80, w: 90, h: 70, kind: 'hay' },
      { x: 700, y: 580, w: 90, h: 70, kind: 'hay' },
      { x: 1000, y: 330, w: 90, h: 70, kind: 'hay' },
      { x: 180, y: 620, w: 70, h: 70, kind: 'crate' },
      { x: 1120, y: 60, w: 70, h: 70, kind: 'crate' },
    ],
    exit: { x: 1216, y: 300, w: 40, h: 120 },
  },
  {
    name: '3 · THE KITCHEN',
    floor: 'kitchen',
    farmerSpeed: 1.15,
    knifeRate: 1,
    knifeCount: 4,
    corn: 8,
    feathers: 2,
    obstacles: [
      { x: 240, y: 0, w: 26, h: 180, kind: 'fence' },
      { x: 240, y: 540, w: 26, h: 180, kind: 'fence' },
      { x: 540, y: 120, w: 26, h: 200, kind: 'fence' },
      { x: 540, y: 460, w: 26, h: 140, kind: 'fence' },
      { x: 820, y: 0, w: 26, h: 150, kind: 'fence' },
      { x: 820, y: 570, w: 26, h: 150, kind: 'fence' },
      { x: 1080, y: 120, w: 130, h: 190, kind: 'oven' },
      { x: 1080, y: 500, w: 130, h: 100, kind: 'oven' },
      { x: 360, y: 380, w: 90, h: 70, kind: 'hay' },
      { x: 660, y: 620, w: 90, h: 70, kind: 'hay' },
      { x: 960, y: 330, w: 90, h: 70, kind: 'hay' },
      { x: 180, y: 120, w: 70, h: 70, kind: 'crate' },
    ],
    exit: { x: 1216, y: 300, w: 40, h: 120 },
  },
];

/** Screen names, shared by main.js, render.js and shots.js. */
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

/** Event bits a world step returns. */
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WIN = 4;
export const EVENT_STAGE = 8;
export const EVENT_SPOTTED = 16;
export const EVENT_PICKUP = 32;
