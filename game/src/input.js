// Mouse and keyboard, translated into game intents. The pointer reports
// stage coordinates; the keyboard drives a crosshair that can roam both
// pictures (crossing the gap hops to the other panel at the same height).
// One-shot keys are queued so a press between frames is never lost.

import { PANEL } from './config.js';

export const KEY_MARK = 'mark';
export const KEY_HINT = 'hint';
export const KEY_RESTART = 'restart';
export const KEY_PAUSE = 'pause';
export const KEY_MUTE = 'mute';
export const KEY_CONFIRM = 'confirm';

const MOVE_KEYS = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
};

const CURSOR_SPEED = 340;
const CURSOR_FINE = 110;

export function createInput(canvas, toStage) {
  const held = new Set();
  const queue = [];
  let pointer = null;
  let pointerDown = null;
  const cursor = { panel: 0, x: PANEL.width / 2, y: PANEL.height / 2, visible: false };

  function enqueue(action) {
    if (!queue.includes(action)) queue.push(action);
  }

  canvas.addEventListener('pointermove', (event) => {
    pointer = toStage(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toStage(event.clientX, event.clientY);
    pointer = point;
    pointerDown = point;
    cursor.visible = false;
  });
  canvas.addEventListener('pointerleave', () => {
    pointer = null;
  });

  window.addEventListener('keydown', (event) => {
    if (MOVE_KEYS[event.code]) {
      held.add(event.code);
      cursor.visible = true;
      event.preventDefault();
      return;
    }
    if (event.repeat) return;
    if (event.code === 'Enter' || event.code === 'Space') {
      enqueue(KEY_CONFIRM);
      event.preventDefault();
    } else if (event.code === 'KeyH') enqueue(KEY_HINT);
    else if (event.code === 'KeyR') enqueue(KEY_RESTART);
    else if (event.code === 'KeyP' || event.code === 'Escape') enqueue(KEY_PAUSE);
    else if (event.code === 'KeyM') enqueue(KEY_MUTE);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });

  /** Move the keyboard crosshair by dt seconds of held keys. */
  function moveCursor(dt, fine) {
    let dx = 0;
    let dy = 0;
    for (const code of held) {
      const [mx, my] = MOVE_KEYS[code];
      dx += mx;
      dy += my;
    }
    if (dx === 0 && dy === 0) return;
    const speed = fine ? CURSOR_FINE : CURSOR_SPEED;
    const length = Math.hypot(dx, dy) || 1;
    cursor.x += (dx / length) * speed * dt;
    cursor.y += (dy / length) * speed * dt;
    if (cursor.x < 0) {
      if (cursor.panel === 1) {
        cursor.panel = 0;
        cursor.x = PANEL.width + cursor.x;
      } else cursor.x = 0;
    }
    if (cursor.x > PANEL.width) {
      if (cursor.panel === 0) {
        cursor.panel = 1;
        cursor.x = cursor.x - PANEL.width;
      } else cursor.x = PANEL.width;
    }
    cursor.y = Math.max(0, Math.min(PANEL.height, cursor.y));
  }

  return {
    cursor,
    get pointer() {
      return pointer;
    },
    /** The queued one-shot actions since the last call, drained. */
    takeActions() {
      const actions = queue.slice();
      queue.length = 0;
      return actions;
    },
    /** A fresh pointer press in stage coordinates, or null. Drained. */
    takePress() {
      const press = pointerDown;
      pointerDown = null;
      return press;
    },
    update(dt, fine) {
      moveCursor(dt, fine);
    },
    resetCursor() {
      cursor.panel = 0;
      cursor.x = PANEL.width / 2;
      cursor.y = PANEL.height / 2;
      cursor.visible = false;
    },
  };
}
