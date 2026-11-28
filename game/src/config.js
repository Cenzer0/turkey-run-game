// Every tuning number and colour for Turkey Run in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. The turkey runs right and the world scrolls left under it.
export const FIELD = { width: 1280, height: 720, groundY: 600 };

// The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

export const GRAVITY = 2600;
// A jump must carry the turkey clear of the oven (104 wide) plus its own body
// while its feet stay above the oven's top: 0.75 s of air at the starting speed
// covers ~203 px, over the 182 px the pass needs.
export const JUMP_VELOCITY = -1150;

export const PLAYER = {
  x: 230,
  width: 78,
  height: 64,
  slideHeight: 36,
  invulnerableSeconds: 1.6,
};

export const LIVES = 3;

// The farmer closes in on every hit; at 100 he grabs the turkey.
export const THREAT = { perHit: 34, decayPerSecond: 3, caughtAt: 100 };

// Escape the farm: reach this many metres and Thanksgiving dinner is safe.
export const WIN_DISTANCE_M = 1000;
export const METRES_PER_PX = 1 / 50;

export const SPEED = { start: 270, perMetre: 0.22, max: 560 };

export const OBSTACLE = {
  fence: { width: 46, height: 74 },
  hay: { width: 96, height: 62 },
  oven: { width: 104, height: 70 },
  // A carving knife swings from a rope: its blade hangs low enough to hit a standing
  // turkey, but a sliding turkey ducks under it.
  knife: { width: 26, bladeBottom: 550, ropeTop: 430 },
};

export const PICKUP = { cornPoints: 50, featherPoints: 200, cornSize: 26 };

/** Seconds of play per level; speeds and spawn rates stop growing at the last level. */
export const LEVEL = { seconds: 14, max: 10 };

/** How many obstacles, pickups and particles can exist at once; pools allocated at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  // Morning, golden afternoon and night: the sky lerps between these as you run.
  skyMorning: ['#7ec8f2', '#cfeefb'],
  skySunset: ['#ff9e5e', '#ffd9a0'],
  skyNight: ['#141b33', '#2c3a5e'],
  sun: '#ffd94d',
  moon: '#f4f1de',
  cloud: '#ffffff',
  hillFar: '#8fbf7a',
  hillNear: '#6da85e',
  ground: '#7a9e4b',
  groundDark: '#5d8140',
  dirt: '#a9804f',
  barn: '#b8442c',
  barnRoof: '#7e2d1e',
  windmill: '#e8dcc3',
  tree: '#3f7a37',
  trunk: '#6b4a2b',
  fenceWood: '#8a6a42',
  hay: '#e8c33c',
  hayDark: '#c9a227',
  ovenBody: '#4a4a52',
  ovenDoor: '#2b2b31',
  fire: '#ff7a1a',
  fireCore: '#ffd23c',
  knifeBlade: '#d7dde6',
  knifeHandle: '#5b3a1e',
  rope: '#c9b18a',
  turkeyBody: '#8a5230',
  turkeyDark: '#6e3f22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#7a3b1e'],
  turkeyHead: '#e8e4da',
  turkeyBeak: '#e8912d',
  turkeyWattle: '#e5534b',
  turkeyLeg: '#e8912d',
  farmerShirt: '#c0392b',
  farmerOveralls: '#2e5fa3',
  farmerSkin: '#e8b98a',
  farmerHat: '#f2d06b',
  corn: '#f2c94c',
  cornHusk: '#4f9e3f',
  feather: '#ffd94d',
  panel: '#20242e',
  panelEdge: '#3a4152',
  text: '#f4f6f8',
  muted: '#aab2c0',
  heart: '#e5534b',
  heartEmpty: '#5a6272',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
