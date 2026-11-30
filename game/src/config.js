// Emberwild configuration: every tunable number lives here, so a balance change
// touches one file and the world, the renderer and the shot stager all agree.
export const CANVAS = { width: 1280, height: 720 };
export const WORLD = { width: 1600, height: 1000 };

export const DAY_LENGTH = 150; // seconds per full day; t = 0 is dawn
// Fractions of a day: day, dusk, night, dawn.
export const PHASES = { dayEnd: 0.55, duskEnd: 0.65, nightEnd: 0.95 };

export const PLAYER = {
  speed: 175,
  radius: 14,
  reach: 82,
  swingCooldown: 0.55,
  maxHealth: 100,
  maxHunger: 100,
};

export const HUNGER_DRAIN = 100 / 240; // hunger points per second
export const STARVE_DAMAGE = 3; // health per second at zero hunger
export const REGEN_RATE = 1.5; // health per second while well fed and unhurt
export const REGEN_DELAY = 5; // seconds after last damage before regen starts
export const BERRY_FOOD = 18;
export const MEAT_FOOD = 30;

export const WOLF = {
  speed: 122,
  radius: 13,
  hp: 2,
  bite: 12,
  biteCooldown: 0.8,
  attackRange: 30,
  spawnPerNight: 2,
  maxAlive: 5,
};

export const FIRE = { lightRadius: 210, wolfKeepOut: 205 };
export const WALL = { width: 66, thickness: 14, hp: 40 };

export const COSTS = {
  campfire: { wood: 6, stone: 4 },
  wall: { wood: 5 },
};

export const TREE = { hp: 4, woodPerHit: 1, fallBonus: 1 };
export const ROCK = { hp: 3, stonePerHit: 1 };
export const BUSH = { berries: 3 };
export const SCORE = { perDay: 100, perKill: 15, perGather: 1 };

export const COLORS = {
  grass: '#5d9a48',
  grassDark: '#4e8a3c',
  grassLight: '#6fae57',
  dirt: '#8a6b46',
  pond: '#3f7fa8',
  pondDeep: '#2f6a90',
  pine: '#2e6b34',
  pineDark: '#245a2b',
  oak: '#4c8a3a',
  oakDark: '#3d7030',
  trunk: '#6b4a2e',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berry: '#c93a4e',
  playerCloak: '#c98a2e',
  playerHood: '#8a5a1e',
  wolf: '#7d7d88',
  wolfDark: '#5d5d68',
  fireCore: '#ffd23e',
  fireMid: '#ff8c1a',
  fireEdge: '#e5481e',
  night: '#0a1030',
};
