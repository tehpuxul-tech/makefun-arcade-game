// Ojek Kilat — screenshot scenes and the bot autopilot.
// `?shot=start|play|wave|end&seed=N` freezes a composed scene for a
// screenshot; `?bot=1&seed=N` lets the autopilot play 240 simulated
// seconds and reports the result in the document title.
import { ROAD, PLAYER } from './config.js';
import { createWorld } from './world.js';

function laneOf(x) {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < ROAD.lanes.length; i++) {
    const d = Math.abs(ROAD.lanes[i] - x);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

function putObstacle(state, kind, lane, y) {
  const sizes = {
    sedan: [84, 132, 0],
    angkot: [88, 148, -30],
    bus: [96, 190, -55],
    truk: [96, 176, -45],
    lubang: [92, 46, 0],
  };
  const [width, height, speed] = sizes[kind];
  state.obstacles.push({ kind, lane, x: ROAD.lanes[lane], y, width, height, speed, counted: false });
}

function putCoinLine(state, lane, yTop) {
  for (let i = 0; i < 3; i++) {
    state.pickups.push({ kind: 'coin', x: ROAD.lanes[lane], y: yTop + i * 64, radius: 20 });
  }
}

// Freeze a composed scene for one screenshot. Every value is fixed, so
// the same shot name always renders the same frame.
export function setupShot(state, name, seed) {
  const fresh = createWorld(seed);
  fresh.time = 10;
  fresh.distance = 2400;
  if (name === 'start') {
    fresh.mode = 'title';
    putObstacle(fresh, 'sedan', 0, 300);
    putObstacle(fresh, 'angkot', 2, 120);
    putCoinLine(fresh, 1, 380);
    fresh.pickups.push({ kind: 'bintang', x: ROAD.lanes[2], y: 480, radius: 26 });
    Object.assign(state, fresh);
    return;
  }
  if (name === 'play') {
    fresh.mode = 'play';
    fresh.elapsed = 25;
    fresh.wave = 2;
    fresh.score = 340;
    fresh.coins = 12;
    fresh.combo = 6;
    fresh.comboTimer = 2.4;
    fresh.lives = 3;
    fresh.player.lane = 1;
    fresh.player.x = ROAD.lanes[1];
    fresh.player.targetX = ROAD.lanes[1];
    putObstacle(fresh, 'sedan', 0, 180);
    putObstacle(fresh, 'angkot', 2, 260);
    putObstacle(fresh, 'bus', 0, -40);
    putObstacle(fresh, 'lubang', 2, 430);
    putCoinLine(fresh, 1, 300);
    fresh.pickups.push({ kind: 'bintang', x: ROAD.lanes[2], y: 120, radius: 26 });
    fresh.scrollSpeed = 302;
    Object.assign(state, fresh);
    return;
  }
  if (name === 'wave') {
    fresh.mode = 'play';
    fresh.elapsed = 75;
    fresh.wave = 4;
    fresh.score = 1250;
    fresh.coins = 38;
    fresh.combo = 12;
    fresh.comboTimer = 2.8;
    fresh.lives = 2;
    fresh.boostMeter = 62;
    fresh.player.lane = 0;
    fresh.player.x = ROAD.lanes[0];
    fresh.player.targetX = ROAD.lanes[0];
    putObstacle(fresh, 'sedan', 1, 140);
    putObstacle(fresh, 'angkot', 2, 200);
    putObstacle(fresh, 'bus', 1, -60);
    putObstacle(fresh, 'truk', 0, -150);
    putObstacle(fresh, 'sedan', 2, 420);
    putObstacle(fresh, 'lubang', 1, 490);
    putCoinLine(fresh, 0, 380);
    fresh.pickups.push({ kind: 'nasi', x: ROAD.lanes[2], y: 60, radius: 26 });
    fresh.popups.push({ x: ROAD.lanes[0], y: 480, text: 'NYARIS! +45', life: 1.0, color: '#ffd23f' });
    fresh.scrollSpeed = 386;
    Object.assign(state, fresh);
    return;
  }
  // 'end': the game-over screen with a final score.
  fresh.mode = 'over';
  fresh.lives = 0;
  fresh.result = {
    score: 1870,
    wave: 5,
    coins: 42,
    stars: 3,
    bestCombo: 12,
    crashes: 3,
    time: 96,
  };
  fresh.score = 1870;
  fresh.wave = 5;
  fresh.coins = 42;
  fresh.bestCombo = 12;
  putObstacle(fresh, 'sedan', 1, 200);
  putObstacle(fresh, 'angkot', 2, 340);
  putCoinLine(fresh, 0, 420);
  Object.assign(state, fresh);
}

// --- the bot ----------------------------------------------------------------

// One frame of input for the autopilot: steer to the lane with the most
// room ahead, biased toward lanes holding coins, and boost when the road
// ahead is clear.
export function botAction(state) {
  const p = state.player;
  // Time (seconds) until the nearest obstacle in each lane reaches the
  // player. A lane is eligible while nothing arrives within ~0.9 s.
  const tti = [Infinity, Infinity, Infinity];
  for (const o of state.obstacles) {
    if (o.y > p.y + 40) continue;
    const speed = Math.max(1, state.scrollSpeed + o.speed);
    const t = (p.y - o.y) / speed;
    if (t < tti[o.lane]) tti[o.lane] = t;
  }
  const coinDist = [Infinity, Infinity, Infinity];
  for (const c of state.pickups) {
    if (c.y > p.y + 20 || c.y < p.y - 480) continue;
    const lane = laneOf(c.x);
    coinDist[lane] = Math.min(coinDist[lane], p.y - c.y);
  }
  // Best eligible lane: latest arrival, nearest on ties, coins as a
  // tie-breaker. If none is eligible, take the latest arrival anyway.
  let target = p.lane;
  let best = -Infinity;
  for (let lane = 0; lane < 3; lane++) {
    const eligible = tti[lane] > 0.9;
    const score =
      (eligible ? 10000 : 0) +
      Math.min(tti[lane], 3) * 1000 -
      Math.abs(lane - p.lane) * 400 +
      (coinDist[lane] < Infinity ? 120 - coinDist[lane] * 0.1 : 0);
    if (score > best) {
      best = score;
      target = lane;
    }
  }
  // Only step into the adjacent lane when nothing is overlapping the
  // player's y band there — crossing a lane with a vehicle in it kills.
  const laneClearAtPlayer = (lane) => {
    for (const o of state.obstacles) {
      if (o.lane !== lane) continue;
      if (Math.abs(o.y - p.y) < 130) return false;
    }
    return true;
  };
  let left = false;
  let right = false;
  if (target < p.lane && laneClearAtPlayer(p.lane - 1)) left = true;
  if (target > p.lane && laneClearAtPlayer(p.lane + 1)) right = true;
  // Stay low: the lower the player, the more road is visible ahead.
  // No boost: it pulls traffic in faster and the bot needs reaction time.
  return {
    left,
    right,
    up: false,
    down: true,
    boost: false,
    start: false,
    pause: false,
    mute: false,
  };
}
