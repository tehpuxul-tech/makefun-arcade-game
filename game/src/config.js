// Ojek Kilat — configuration: every tunable number of the game lives here.
// One screen is 1280x720. The road is three lanes down the middle of it.
export const VIEW = { width: 1280, height: 720 };

// The road: x range, lane centres, and where the player rides.
export const ROAD = {
  left: 360,
  right: 920,
  top: -40,
  bottom: 760,
  lanes: [440, 640, 840],
  laneWidth: 168,
};

// The player (the ojek rider) and the feel of the ride.
export const PLAYER = {
  startLane: 1,
  y: 596,
  yMin: 470,
  yMax: 640,
  width: 76,
  height: 104,
  laneSwitchSpeed: 980, // px per second while changing lanes
  verticalSpeed: 320, // px per second on W/S or up/down
  hitWidth: 52, // forgiving hitbox, narrower than the sprite
  hitHeight: 76,
  maxLives: 3,
  invulnerableSeconds: 2.0,
  boostSeconds: 1.6,
  boostMeterMax: 100,
  boostDrainPerSecond: 55,
  boostRefillPerSecond: 16,
};

// Traffic: kinds, sizes, speeds relative to the road scroll, and weights.
export const TRAFFIC = {
  kinds: {
    sedan: { width: 84, height: 132, speed: 0, weight: 30, color: '#e74c3c' },
    angkot: { width: 88, height: 148, speed: -30, weight: 26, color: '#27ae60' },
    bus: { width: 96, height: 190, speed: -55, weight: 12, color: '#f39c12' },
    truk: { width: 96, height: 176, speed: -45, weight: 10, color: '#8e44ad' },
    lubang: { width: 92, height: 46, speed: 0, weight: 22, color: '#1c1c22' },
  },
  // An obstacle is never placed on all three lanes at once: at most two
  // share a row, so there is always a way through.
  maxPerRow: 2,
};

// Pickups: what they give and how often they appear.
export const PICKUPS = {
  coin: { score: 10, weight: 62 },
  bintang: { score: 50, weight: 10 },
  nasi: { score: 25, weight: 8, life: 1 },
  coinLineLength: 3,
};

// Scoring: near-miss bonus, combo rules, wave bonus.
export const SCORING = {
  nearMiss: 15,
  nearMissDistance: 46,
  waveBonus: 100,
  comboWindowSeconds: 3.0,
  comboStep: 5, // every 5 chained pickups raises the multiplier by 1
  comboMaxMultiplier: 5,
  boostMultiplier: 2,
};

// Waves: one wave lasts this long; each new wave is faster and busier.
export const WAVES = {
  secondsPerWave: 20,
  baseScrollSpeed: 260, // px per second at wave 1
  scrollPerWave: 42,
  maxScrollSpeed: 720,
  baseSpawnInterval: 1.15, // seconds between spawns at wave 1
  spawnPerWave: 0.08,
  minSpawnInterval: 0.5,
};

// Colours of the street, the sky and the HUD.
export const COLORS = {
  sky: '#1b2a4a',
  skyTop: '#0f1c33',
  grassLeft: '#173d24',
  grassRight: '#173d24',
  sidewalkLeft: '#5d5a52',
  sidewalkRight: '#5d5a52',
  road: '#2c2f36',
  roadEdge: '#f5d76e',
  laneDash: '#e8e8e8',
  hudPanel: 'rgba(8, 12, 24, 0.72)',
  hudText: '#ffffff',
  hudAccent: '#ffd23f',
  hudDanger: '#ff5252',
  title: '#ffd23f',
  titleShadow: '#e65100',
};
