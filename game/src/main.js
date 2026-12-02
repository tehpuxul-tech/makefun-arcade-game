// Ojek Kilat — the entry point: the game loop, screen modes, the bot
// smoke test (?bot=1&seed=N) and the frozen screenshot scenes
// (?shot=start|play|wave|end&seed=N).
import { VIEW } from './config.js';
import { createWorld, startGame, update } from './world.js';
import { createInput } from './input.js';
import { draw } from './render.js';
import { unlockAudio, sounds, setMuted, isMuted } from './audio.js';
import { setupShot, botAction } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '1', 10);
const shotName = params.get('shot');
const botMode = params.get('bot') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let state = createWorld(seed);
let paused = false;
let bestScore = 0;

// Exposed for the play-test driver: window.__ojek.state reads the live
// world, window.__ojek.bestScore the session best.
window.__ojek = { state, get bestScore() { return bestScore; } };

// Play the sounds for this frame's events, then clear them.
function playEvents() {
  for (const event of state.events) {
    if (event === 'coin') sounds.coin();
    else if (event === 'star') sounds.star();
    else if (event === 'nearmiss') sounds.nearMiss();
    else if (event === 'crash') sounds.crash();
    else if (event === 'wave') sounds.wave();
    else if (event === 'boost') sounds.boost();
    else if (event === 'gameover') sounds.gameOver();
  }
  state.events.length = 0;
}

// One frame of the game, given the frame's input actions.
function step(dt, frame) {
  if (frame.mute) setMuted(!isMuted());
  if (frame.pause && state.mode === 'play') {
    paused = !paused;
    return;
  }
  if (paused) return;
  if (state.mode === 'title' && frame.start) {
    unlockAudio();
    startGame(state);
    return;
  }
  if (state.mode === 'over') {
    if (frame.start) {
      unlockAudio();
      if (state.result && state.result.score > bestScore) bestScore = state.result.score;
      startGame(state);
    }
    update(state, dt, frame);
    return;
  }
  const wasBoosting = state.boosting;
  update(state, dt, frame);
  if (state.boosting && !wasBoosting) state.events.push('boost');
  if (state.mode === 'play') playEvents();
  else if (state.mode === 'over') playEvents();
}

// --- screenshot scenes: one frozen frame, no loop -------------------------

if (shotName) {
  setupShot(state, shotName, seed);
  draw(ctx, state, false);
  document.title = `shot-${shotName}`;
} else if (botMode) {
  runBot();
} else {
  const input = createInput(canvas);
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt, input.takeFrame());
    draw(ctx, state, paused);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// --- the bot smoke test ----------------------------------------------------

// The autopilot plays with a fixed timestep, 20 steps per animation
// frame, until 240 simulated seconds pass or the run ends. The result
// lands in #bot-result and the title becomes 'bot-done'.
function runBot() {
  startGame(state);
  const dt = 1 / 60;
  const stepsPerFrame = 20;
  const maxSimSeconds = 240;
  let simTime = 0;
  const tick = () => {
    for (let i = 0; i < stepsPerFrame && state.mode === 'play'; i++) {
      update(state, dt, botAction(state));
      simTime += dt;
      if (simTime >= maxSimSeconds) break;
    }
    draw(ctx, state, false);
    if (state.mode === 'play' && simTime < maxSimSeconds) {
      requestAnimationFrame(tick);
      return;
    }
    const result = {
      score: state.score,
      wave: state.wave,
      coins: state.coins,
      stars: state.stars,
      crashes: state.crashes,
      bestCombo: state.bestCombo,
      time: Math.round(simTime),
      mode: state.mode,
      crashLog: state.crashLog,
    };
    let pre = document.getElementById('bot-result');
    if (!pre) {
      pre = document.createElement('pre');
      pre.id = 'bot-result';
      document.body.appendChild(pre);
    }
    pre.textContent = JSON.stringify(result);
    document.title = 'bot-done';
  };
  requestAnimationFrame(tick);
}
