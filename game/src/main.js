// Boot and the one loop. Input becomes intents, the rules in logic.js judge
// them, and the renderer paints the result. Screens: title, play, paused,
// scene complete, time out, victory. ?seed=N fixes the hint choices;
// ?shot=mid1|mid3|complete|victory stages a screenshot frame and stops.

import { BUTTONS, CTA, PANEL, insideRect, panelOrigin } from './config.js';
import { SCENES } from './scenes.js';
import { createRandom } from './random.js';
import {
  MARK_ALREADY, MARK_COMPLETE, MARK_FOUND, MARK_WRONG,
  advanceRun, createRun, foundCount, isFound, markAt, remainingCount, restartScene, tickScene, useHint,
} from './logic.js';
import { KEY_CONFIRM, KEY_HINT, KEY_MUTE, KEY_PAUSE, KEY_RESTART, createInput } from './input.js';
import {
  SCREEN_COMPLETE, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TIMEOUT, SCREEN_TITLE, SCREEN_VICTORY, createRenderer,
} from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const input = createInput(canvas, renderer.toStage);
const audio = createAudio();
const hintRandom = createRandom(seed);

let run = createRun();
let screen = SCREEN_TITLE;
let message = 'Selamat datang di Pasar Senja!';
let now = 0;
let artTime = 0;
let banner = null;

function announce(text) {
  status.textContent = text;
}

function setMessage(text) {
  message = text;
  announce(text);
}

function startRun() {
  run = createRun();
  screen = SCREEN_PLAY;
  input.resetCursor();
  banner = { at: now };
  setMessage('Perburuan dimulai — temukan 5 perbedaan di Pasar Senja!');
}

function judgeMark(panel, x, y) {
  const result = markAt(run.state, panel, x, y, now);
  if (result.kind === MARK_FOUND) {
    audio.find(run.state.combo);
    setMessage(`Ketemu! ${result.diff.label} +${result.points} · Sisa ${remainingCount(run.state)}`);
  } else if (result.kind === MARK_COMPLETE) {
    audio.sceneClear();
    screen = SCREEN_COMPLETE;
    setMessage(`Semua perbedaan ketemu! Bonus waktu +${run.state.timeBonus}`);
  } else if (result.kind === MARK_WRONG) {
    audio.wrong();
    if (run.state.timedOut) {
      audio.timeOut();
      screen = SCREEN_TIMEOUT;
      setMessage('Waktu habis — scene ini bisa diulang.');
    } else {
      setMessage('Bukan di situ! −30 poin, −5 detik.');
    }
  } else if (result.kind === MARK_ALREADY) {
    setMessage('Itu sudah ketemu — cari yang lain.');
  }
  return result;
}

function spendHint() {
  const diff = useHint(run.state, hintRandom, now);
  if (diff) {
    audio.hint();
    setMessage('Petunjuk menyala — ikuti cincin kuningnya! (−40)');
  } else {
    setMessage('Petunjuk scene ini sudah habis.');
  }
}

function confirmAction() {
  if (screen === SCREEN_TITLE) {
    audio.unlock();
    audio.click();
    startRun();
  } else if (screen === SCREEN_PLAY) {
    const cursor = input.cursor;
    if (cursor.visible) judgeMark(cursor.panel, cursor.x, cursor.y);
  } else if (screen === SCREEN_PAUSED) {
    screen = SCREEN_PLAY;
  } else if (screen === SCREEN_COMPLETE) {
    audio.click();
    const next = advanceRun(run);
    if (next === 'victory') {
      audio.victory();
      screen = SCREEN_VICTORY;
      setMessage('Tiga scene tuntas — mata yang luar biasa!');
    } else {
      screen = SCREEN_PLAY;
      input.resetCursor();
      banner = { at: now };
      const scene = SCENES[run.sceneIndex];
      setMessage(`${scene.name}: temukan ${scene.differences.length} perbedaan!`);
    }
  } else if (screen === SCREEN_TIMEOUT) {
    audio.click();
    restartScene(run);
    screen = SCREEN_PLAY;
    input.resetCursor();
    setMessage('Scene diulang — waktu penuh lagi.');
  } else if (screen === SCREEN_VICTORY) {
    audio.click();
    startRun();
  }
}

function handlePress(press) {
  audio.unlock();
  for (const button of BUTTONS) {
    if (!insideRect(press.x, press.y, button)) continue;
    if (button.id === 'hint' && screen === SCREEN_PLAY) spendHint();
    else if (button.id === 'restart' && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_TIMEOUT)) {
      restartScene(run);
      screen = SCREEN_PLAY;
      input.resetCursor();
      setMessage('Scene diulang dari awal.');
    } else if (button.id === 'pause') {
      if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    } else if (button.id === 'mute') {
      setMessage(audio.toggleMute() ? 'Suara dimatikan.' : 'Suara dinyalakan.');
    }
    return;
  }
  if (screen !== SCREEN_PLAY) {
    if (insideRect(press.x, press.y, CTA) && screen !== SCREEN_PAUSED) confirmAction();
    return;
  }
  for (const panel of [0, 1]) {
    const origin = panelOrigin(panel);
    const x = press.x - origin.x;
    const y = press.y - origin.y;
    if (x >= 0 && x <= PANEL.width && y >= 0 && y <= PANEL.height) {
      judgeMark(panel, x, y);
      return;
    }
  }
}

function handleActions(actions) {
  for (const action of actions) {
    if (action === KEY_CONFIRM) confirmAction();
    else if (action === KEY_HINT && screen === SCREEN_PLAY) spendHint();
    else if (action === KEY_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_TIMEOUT)) {
      restartScene(run);
      screen = SCREEN_PLAY;
      input.resetCursor();
      setMessage('Scene diulang dari awal.');
    } else if (action === KEY_PAUSE) {
      if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    } else if (action === KEY_MUTE) {
      setMessage(audio.toggleMute() ? 'Suara dimatikan.' : 'Suara dinyalakan.');
    }
  }
}

function view() {
  return {
    screen,
    run,
    state: run.state,
    now,
    t: artTime,
    cursor: input.cursor,
    pointer: input.pointer,
    muted: audio.isMuted(),
    message,
    banner,
  };
}

/** A read-only snapshot for automated play-tests and curious consoles. */
window.__pasar = {
  hud() {
    const state = run.state;
    return {
      screen,
      sceneIndex: state.sceneIndex,
      sceneName: SCENES[state.sceneIndex].name,
      remaining: remainingCount(state),
      found: foundCount(state),
      total: SCENES[state.sceneIndex].differences.length,
      score: state.score,
      timeLeft: Math.round(state.timeLeft * 10) / 10,
      hintsLeft: state.hintsLeft,
      mistakes: state.mistakes,
      finished: state.finished,
      stars: run.results.map((r) => r.stars),
    };
  },
  diffs() {
    const state = run.state;
    return SCENES[state.sceneIndex].differences.map((diff) => {
      const left = panelOrigin(0);
      const right = panelOrigin(1);
      return {
        id: diff.id,
        r: diff.r,
        found: isFound(state, diff.id),
        a: { x: left.x + diff.x, y: left.y + diff.y },
        b: { x: right.x + diff.x, y: right.y + diff.y },
      };
    });
  },
};

window.addEventListener('resize', renderer.resize);

if (shotName) {
  const staged = stageShot(shotName, run);
  if (staged) {
    screen = staged.screen;
    message = staged.message;
    now = staged.now;
    artTime = staged.t;
  }
  renderer.draw(view());
  renderer.draw(view());
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = (stamp) => {
    const dt = Math.min(0.05, (stamp - last) / 1000);
    last = stamp;
    now += dt;
    artTime += dt;
    input.update(dt, false);
    handleActions(input.takeActions());
    const press = input.takePress();
    if (press) handlePress(press);
    if (screen === SCREEN_PLAY && tickScene(run.state, dt, now)) {
      audio.timeOut();
      screen = SCREEN_TIMEOUT;
      setMessage('Waktu habis — scene ini bisa diulang.');
    }
    renderer.draw(view());
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
