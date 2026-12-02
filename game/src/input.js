// Ojek Kilat — input: keyboard and mouse, turned into one frame of
// actions. Lane changes are edge-triggered (one press = one lane); the
// rest are held keys read every frame.
import { ROAD } from './config.js';

// Keys the game listens to. `preventDefault` keeps arrows/space from
// scrolling the page.
const KEY_ACTIONS = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'boost',
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
  KeyR: 'boost', // restart from the game-over screen
  KeyP: 'pause',
  KeyM: 'mute',
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = [];
  let click = null;

  const onKeyDown = (event) => {
    const action = KEY_ACTIONS[event.code];
    if (action === undefined) return;
    event.preventDefault();
    if (!event.repeat) pressed.push(action);
    held.add(action);
  };
  const onKeyUp = (event) => {
    const action = KEY_ACTIONS[event.code];
    if (action !== undefined) held.delete(action);
  };
  const onMouseDown = (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    click = { x, y };
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  // One frame of actions. Lane keys are consumed once per press; the
  // boost key is held. A mouse click on the road steers a lane, a click
  // on the boost button (bottom right) boosts, and any click on the
  // title or game-over screen starts (or restarts) the game.
  function takeFrame() {
    const frame = {
      left: false,
      right: false,
      up: held.has('up'),
      down: held.has('down'),
      boost: held.has('boost'),
      start: false,
      pause: false,
      mute: false,
    };
    for (const action of pressed) {
      if (action === 'left') frame.left = true;
      if (action === 'right') frame.right = true;
      if (action === 'pause') frame.pause = true;
      if (action === 'mute') frame.mute = true;
      if (action === 'boost') frame.start = true;
    }
    pressed.length = 0;
    if (click) {
      const { x, y } = click;
      click = null;
      frame.start = true;
      if (x < ROAD.left) frame.left = true;
      else if (x > ROAD.right) frame.right = true;
      // The boost button lives in the bottom-right corner.
      if (x > 1080 && y > 600) frame.boost = true;
    }
    return frame;
  }

  return { takeFrame };
}
