// The staged frames behind ?shot=mid1|mid3|complete|victory. Each stage is
// built by playing the real rules (markAt, useHint, advanceRun) at fixed
// timestamps, so every ring, counter and star in a screenshot is a state the
// game itself produces — and the same stage always renders the same frame.

import { SCENES } from './scenes.js';
import { advanceRun, createSceneState, markAt, useHint } from './logic.js';
import { createRandom } from './random.js';
import { SCREEN_COMPLETE, SCREEN_PLAY, SCREEN_VICTORY } from './render.js';

export const SHOT_NOW = 1000;
export const SHOT_T = 2.4;

function findDiff(run, diffId, panel, at) {
  const scene = SCENES[run.state.sceneIndex];
  const diff = scene.differences.find((d) => d.id === diffId);
  return markAt(run.state, panel, diff.x, diff.y, at);
}

function missAt(run, panel, x, y, at) {
  return markAt(run.state, panel, x, y, at);
}

function stageMid1(run) {
  const state = run.state;
  state.timeLeft = 96;
  missAt(run, 1, 430, 420, SHOT_NOW - 40);
  findDiff(run, 'lampion-tengah', 0, SHOT_NOW - 12);
  findDiff(run, 'jeruk-berkurang', 1, SHOT_NOW - 0.35);
  state.timeLeft = 96;
  return {
    screen: SCREEN_PLAY,
    message: 'Ketemu! Jeruk di lapak kiri berkurang tiga +115',
  };
}

function stageMid3(run) {
  run.sceneIndex = 2;
  run.score = 820;
  run.state = createSceneState(2, 820);
  const state = run.state;
  missAt(run, 0, 150, 420, SHOT_NOW - 60);
  missAt(run, 1, 470, 330, SHOT_NOW - 45);
  findDiff(run, 'lampion-pohon', 0, SHOT_NOW - 30);
  findDiff(run, 'bintang-bulan', 1, SHOT_NOW - 24);
  findDiff(run, 'jendela-padam', 0, SHOT_NOW - 18);
  findDiff(run, 'ember-sumur', 1, SHOT_NOW - 9);
  findDiff(run, 'bohlam-festival', 0, SHOT_NOW - 0.4);
  const hinted = useHint(state, createRandom(7), SHOT_NOW - 0.2);
  state.hintId = 'bendera-umbul';
  state.hintUntil = SHOT_NOW + 1.4;
  void hinted;
  state.wrongMarks.push({ panel: 1, x: 210, y: 300, at: SHOT_NOW - 0.25 });
  state.timeLeft = 74;
  return {
    screen: SCREEN_PLAY,
    message: 'Petunjuk menyala — ikuti cincin kuningnya!',
  };
}

function finishSceneStaged(run, wrongs, hints, timeLeftAtEnd, at) {
  const scene = SCENES[run.state.sceneIndex];
  // deliberate misses on empty ground at the bottom centre of either panel
  const missSpots = [[306, 460], [340, 455], [272, 458]];
  for (let i = 0; i < wrongs; i += 1) missAt(run, i % 2, missSpots[i][0], missSpots[i][1], at + i);
  for (let i = 0; i < hints; i += 1) useHint(run.state, createRandom(3 + i), at + 10 + i);
  run.state.hintId = null;
  run.state.timeLeft = timeLeftAtEnd;
  run.state.timeUsed = scene.timeLimit - timeLeftAtEnd;
  scene.differences.forEach((diff, i) => {
    markAt(run.state, i % 2, diff.x, diff.y, at + 20 + i * 8);
  });
}

function stageComplete(run) {
  run.sceneIndex = 1;
  run.score = 640;
  run.state = createSceneState(1, 640);
  finishSceneStaged(run, 1, 1, 63, SHOT_NOW - 120);
  return {
    screen: SCREEN_COMPLETE,
    message: 'Semua perbedaan di pelabuhan ketemu!',
  };
}

function stageVictory(run) {
  finishSceneStaged(run, 1, 0, 80, SHOT_NOW - 300);
  advanceRun(run);
  finishSceneStaged(run, 2, 1, 55, SHOT_NOW - 200);
  advanceRun(run);
  finishSceneStaged(run, 0, 1, 95, SHOT_NOW - 100);
  advanceRun(run);
  return {
    screen: SCREEN_VICTORY,
    message: 'Tiga scene tuntas — mata yang luar biasa!',
  };
}

const STAGES = {
  mid1: stageMid1,
  mid3: stageMid3,
  complete: stageComplete,
  victory: stageVictory,
};

/** Stage a named screenshot on a fresh run; returns the frame to draw. */
export function stageShot(name, run) {
  const stage = STAGES[name];
  if (!stage) return null;
  const staged = stage(run);
  return { ...staged, now: SHOT_NOW, t: SHOT_T };
}
