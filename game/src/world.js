// Ojek Kilat — the world: game state, traffic and pickup spawning,
// collisions, scoring, combos, boost and waves. Everything here is pure
// logic over a plain state object; rendering lives in render.js.
import { ROAD, PLAYER, TRAFFIC, PICKUPS, SCORING, WAVES } from './config.js';
import { makeRng, pickWeighted, intBetween, floatBetween, shuffle } from './random.js';

// A fresh world. `seed` fixes every random choice that follows, so the
// same seed replays the same street.
export function createWorld(seed) {
  const rng = makeRng(seed);
  return {
    rng,
    mode: 'title', // 'title' | 'play' | 'over'
    time: 0,
    elapsed: 0,
    wave: 1,
    score: 0,
    coins: 0,
    stars: 0,
    crashes: 0,
    bestCombo: 0,
    combo: 0,
    comboTimer: 0,
    lives: PLAYER.maxLives,
    invulnerable: 0,
    shield: 0,
    boostMeter: PLAYER.boostMeterMax,
    boosting: false,
    distance: 0,
    scrollSpeed: WAVES.baseScrollSpeed,
    spawnTimer: 0.8,
    coinTimer: 1.6,
    player: {
      lane: PLAYER.startLane,
      x: ROAD.lanes[PLAYER.startLane],
      y: PLAYER.y,
      targetX: ROAD.lanes[PLAYER.startLane],
    },
    obstacles: [],
    pickups: [],
    particles: [],
    popups: [],
    banner: null,
    result: null,
    shake: 0,
    crashLog: [], // {time, kind, lane, ox, oy, px, py} per crash, for the bot test
    events: [], // sound events for this frame: 'coin', 'star', 'nearmiss', 'crash', 'wave', 'boost', 'gameover'
  };
}

// Start (or restart) a run from the title or game-over screen.
export function startGame(state) {
  const seed = Math.floor(state.rng() * 0xffffffff);
  const fresh = createWorld(seed);
  fresh.mode = 'play';
  Object.assign(state, fresh);
}

// --- scoring ---------------------------------------------------------------

function multiplier(state) {
  const fromCombo = 1 + Math.min(SCORING.comboMaxMultiplier - 1, Math.floor(state.combo / SCORING.comboStep));
  return fromCombo * (state.boosting ? SCORING.boostMultiplier : 1);
}

function addScore(state, base, x, y, label) {
  const gained = base * multiplier(state);
  state.score += gained;
  state.popups.push({ x, y, text: `${label} +${gained}`, life: 1.0, color: '#ffd23f' });
  if (label === 'KOIN') state.events.push('coin');
  else if (label === 'BINTANG!') state.events.push('star');
  else if (label === 'NYARIS!') state.events.push('nearmiss');
  else if (label === 'NASI BUNGKUS!') state.events.push('star');
  return gained;
}

function bumpCombo(state) {
  state.combo += 1;
  state.comboTimer = SCORING.comboWindowSeconds;
  if (state.combo > state.bestCombo) state.bestCombo = state.combo;
}

// --- spawning --------------------------------------------------------------

// Spawn one row of traffic: 1 or 2 lanes, never all three, so there is
// always a way through. Rows arrive a little staggered by lane.
function spawnTrafficRow(state) {
  const lanes = shuffle(state.rng, [0, 1, 2]);
  const count = state.rng() < 0.62 ? 1 : 2;
  const kinds = Object.entries(TRAFFIC.kinds).map(([name, def]) => ({ weight: def.weight, value: name }));
  for (let i = 0; i < count; i++) {
    const lane = lanes[i];
    const kind = pickWeighted(state.rng, kinds);
    const def = TRAFFIC.kinds[kind];
    state.obstacles.push({
      kind,
      lane,
      x: ROAD.lanes[lane],
      y: -def.height / 2 - i * 90,
      width: def.width,
      height: def.height,
      speed: def.speed,
      counted: false,
    });
  }
}

// Spawn a line of coins down one lane, or a rare star / food packet.
function spawnPickup(state) {
  const roll = state.rng();
  const lane = intBetween(state.rng, 0, 2);
  const x = ROAD.lanes[lane];
  if (roll < 0.1) {
    state.pickups.push({ kind: 'bintang', x, y: -40, radius: 26 });
  } else if (roll < 0.18) {
    state.pickups.push({ kind: 'nasi', x, y: -40, radius: 26 });
  } else {
    for (let i = 0; i < PICKUPS.coinLineLength; i++) {
      state.pickups.push({ kind: 'coin', x, y: -40 - i * 64, radius: 20 });
    }
  }
}

// --- collisions ------------------------------------------------------------

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return Math.abs(ax - bx) * 2 < aw + bw && Math.abs(ay - by) * 2 < ah + bh;
}

function burst(state, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = state.rng() * Math.PI * 2;
    const speed = 60 + state.rng() * 220;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.5 + state.rng() * 0.5,
      maxLife: 1,
      color,
      size: 3 + state.rng() * 5,
    });
  }
}

function crash(state, obstacle) {
  state.lives -= 1;
  state.crashes += 1;
  state.crashLog.push({
    time: Math.round(state.elapsed * 10) / 10,
    kind: obstacle.kind,
    lane: obstacle.lane,
    ox: Math.round(obstacle.x),
    oy: Math.round(obstacle.y),
    px: Math.round(state.player.x),
    py: Math.round(state.player.y),
    plane: state.player.lane,
  });
  state.combo = 0;
  state.comboTimer = 0;
  state.invulnerable = PLAYER.invulnerableSeconds;
  state.shake = 14;
  state.events.push('crash');
  burst(state, state.player.x, state.player.y, '#ff5252', 26);
  burst(state, state.player.x, state.player.y, '#ffd23f', 14);
  state.popups.push({ x: state.player.x, y: state.player.y - 90, text: 'BRAK! -1 NYAWA', life: 1.2, color: '#ff5252' });
  // The obstacle that hit the player is knocked off the road.
  state.obstacles.splice(state.obstacles.indexOf(obstacle), 1);
  if (state.lives <= 0) {
    state.mode = 'over';
    state.events.push('gameover');
    state.result = {
      score: state.score,
      wave: state.wave,
      coins: state.coins,
      stars: state.stars,
      bestCombo: state.bestCombo,
      crashes: state.crashes,
      time: Math.floor(state.elapsed),
    };
  }
}

// --- the step --------------------------------------------------------------

// Advance the world by `dt` seconds. `input` is the frame's actions:
// { left, right, up, down, boost, start } as booleans for this frame.
export function update(state, dt, input) {
  state.time += dt;
  if (state.mode === 'title') {
    // Attract mode: the street scrolls gently behind the title.
    state.scrollSpeed = 140;
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnTrafficRow(state);
      state.spawnTimer = 1.4;
    }
    moveEntities(state, dt);
    return;
  }
  if (state.mode === 'over') {
    moveEntities(state, dt * 0.25);
    return;
  }

  // --- play mode ---
  state.elapsed += dt;

  // Wave: a new wave every WAVES.secondsPerWave seconds.
  const wave = 1 + Math.floor(state.elapsed / WAVES.secondsPerWave);
  if (wave !== state.wave) {
    state.wave = wave;
    state.score += SCORING.waveBonus;
    state.events.push('wave');
    state.banner = { text: `GELOMBANG ${wave}`, sub: `+${SCORING.waveBonus} BONUS`, timer: 1.6 };
    state.popups.push({ x: 640, y: 300, text: `GELOMBANG ${wave}`, life: 1.4, color: '#7ee787' });
  }

  // Boost: drains the meter while held, refills otherwise.
  const wantBoost = input.boost && state.boostMeter > 1;
  state.boosting = wantBoost;
  if (wantBoost) {
    state.boostMeter = Math.max(0, state.boostMeter - PLAYER.boostDrainPerSecond * dt);
  } else {
    state.boostMeter = Math.min(PLAYER.boostMeterMax, state.boostMeter + PLAYER.boostRefillPerSecond * dt);
  }

  // Road speed grows with the wave, and boost multiplies it.
  const base = Math.min(WAVES.maxScrollSpeed, WAVES.baseScrollSpeed + (state.wave - 1) * WAVES.scrollPerWave);
  state.scrollSpeed = base * (state.boosting ? 1.5 : 1);
  state.distance += state.scrollSpeed * dt;

  // Lane changes and vertical nudges.
  const player = state.player;
  if (input.left && player.lane > 0) player.lane -= 1;
  if (input.right && player.lane < 2) player.lane += 1;
  player.targetX = ROAD.lanes[player.lane];
  const dx = player.targetX - player.x;
  const step = PLAYER.laneSwitchSpeed * dt;
  player.x += Math.abs(dx) <= step ? dx : Math.sign(dx) * step;
  if (input.up) player.y = Math.max(PLAYER.yMin, player.y - PLAYER.verticalSpeed * dt);
  if (input.down) player.y = Math.min(PLAYER.yMax, player.y + PLAYER.verticalSpeed * dt);

  // Timers.
  if (state.invulnerable > 0) state.invulnerable -= dt;
  if (state.shield > 0) state.shield -= dt;
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }
  if (state.banner) {
    state.banner.timer -= dt;
    if (state.banner.timer <= 0) state.banner = null;
  }
  if (state.shake > 0) state.shake = Math.max(0, state.shake - 30 * dt);

  // Spawning.
  const interval = Math.max(WAVES.minSpawnInterval, WAVES.baseSpawnInterval - (state.wave - 1) * WAVES.spawnPerWave);
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    spawnTrafficRow(state);
    state.spawnTimer = interval * floatBetween(state.rng, 0.8, 1.25);
  }
  state.coinTimer -= dt;
  if (state.coinTimer <= 0) {
    spawnPickup(state);
    state.coinTimer = floatBetween(state.rng, 1.4, 2.6);
  }

  moveEntities(state, dt);
  checkPickups(state);
  checkCrashes(state);
  checkNearMisses(state);
  updateParticles(state, dt);
}

function moveEntities(state, dt) {
  const speed = state.scrollSpeed;
  for (const o of state.obstacles) o.y += (speed + o.speed) * dt;
  for (const p of state.pickups) p.y += speed * dt;
  state.obstacles = state.obstacles.filter((o) => o.y - o.height / 2 < 780);
  state.pickups = state.pickups.filter((p) => p.y < 780);
}

function checkPickups(state) {
  const player = state.player;
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const p = state.pickups[i];
    if (!rectsOverlap(player.x, player.y, PLAYER.hitWidth, PLAYER.hitHeight, p.x, p.y, p.radius * 2, p.radius * 2)) continue;
    state.pickups.splice(i, 1);
    if (p.kind === 'coin') {
      state.coins += 1;
      bumpCombo(state);
      addScore(state, PICKUPS.coin.score, p.x, p.y - 30, 'KOIN');
      burst(state, p.x, p.y, '#ffd23f', 8);
    } else if (p.kind === 'bintang') {
      state.stars += 1;
      bumpCombo(state);
      state.shield = 3;
      addScore(state, PICKUPS.bintang.score, p.x, p.y - 30, 'BINTANG!');
      burst(state, p.x, p.y, '#7ee787', 14);
    } else {
      if (state.lives < PLAYER.maxLives) {
        state.lives += 1;
        state.popups.push({ x: p.x, y: p.y - 30, text: 'NASI BUNGKUS! +1 NYAWA', life: 1.2, color: '#7ee787' });
      } else {
        addScore(state, 100, p.x, p.y - 30, 'NASI BUNGKUS!');
      }
      burst(state, p.x, p.y, '#ff9f43', 10);
    }
  }
}

function checkCrashes(state) {
  if (state.invulnerable > 0 || state.shield > 0) return;
  const player = state.player;
  for (const o of state.obstacles) {
    const shrink = o.kind === 'lubang' ? 0.8 : 0.7;
    if (rectsOverlap(player.x, player.y, PLAYER.hitWidth, PLAYER.hitHeight, o.x, o.y, o.width * shrink, o.height * shrink)) {
      crash(state, o);
      return;
    }
  }
}

function checkNearMisses(state) {
  const player = state.player;
  for (const o of state.obstacles) {
    if (o.counted) continue;
    // The obstacle has just passed the player without a crash.
    if (o.y - o.height / 2 > player.y + PLAYER.hitHeight / 2) {
      o.counted = true;
      const gap = Math.abs(o.x - player.x) - (o.width + PLAYER.hitWidth) / 2;
      if (gap < SCORING.nearMissDistance && gap > -20) {
        bumpCombo(state);
        addScore(state, SCORING.nearMiss, o.x, player.y - 60, 'NYARIS!');
      }
    }
  }
}

function updateParticles(state, dt) {
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 320 * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const p of state.popups) {
    p.y -= 42 * dt;
    p.life -= dt;
  }
  state.popups = state.popups.filter((p) => p.life > 0);
}
