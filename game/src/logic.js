// The rules of the hunt, with no canvas and no clock of its own: the caller
// passes time in, so the Node tests can drive whole scenes deterministically.
// A mark is judged in panel-local coordinates, which is why clicking either
// picture on the same difference counts — the two panels share one geometry.

import { FLASH, HINTS_PER_SCENE, SCORE } from './config.js';
import { SCENES } from './scenes.js';

export const MARK_FOUND = 'found';
export const MARK_WRONG = 'wrong';
export const MARK_ALREADY = 'already';
export const MARK_COMPLETE = 'complete';

export function createSceneState(sceneIndex, scoreAtStart) {
  const scene = SCENES[sceneIndex];
  return {
    sceneIndex,
    foundIds: [],
    mistakes: 0,
    hintsLeft: HINTS_PER_SCENE,
    hintsUsed: 0,
    timeLeft: scene.timeLimit,
    timeUsed: 0,
    score: scoreAtStart,
    scoreAtStart,
    combo: 0,
    lastFindAt: -Infinity,
    hintId: null,
    hintUntil: 0,
    wrongMarks: [],
    recentFind: null,
    finished: false,
    timedOut: false,
    stars: 0,
    timeBonus: 0,
  };
}

export function createRun() {
  return {
    sceneIndex: 0,
    score: 0,
    totalTime: 0,
    totalMistakes: 0,
    totalHints: 0,
    results: [],
    state: createSceneState(0, 0),
  };
}

export function remainingCount(state) {
  return SCENES[state.sceneIndex].differences.length - state.foundIds.length;
}

export function foundCount(state) {
  return state.foundIds.length;
}

export function isFound(state, diffId) {
  return state.foundIds.includes(diffId);
}

/** The unfound difference whose circle holds the point, or null. */
export function hitDifference(state, x, y) {
  const scene = SCENES[state.sceneIndex];
  for (const diff of scene.differences) {
    if (isFound(state, diff.id)) continue;
    const dx = x - diff.x;
    const dy = y - diff.y;
    if (dx * dx + dy * dy <= diff.r * diff.r) return diff;
  }
  return null;
}

/** True when the point lands on a difference that is already marked. */
export function hitsFoundDifference(state, x, y) {
  const scene = SCENES[state.sceneIndex];
  for (const diff of scene.differences) {
    if (!isFound(state, diff.id)) continue;
    const dx = x - diff.x;
    const dy = y - diff.y;
    if (dx * dx + dy * dy <= diff.r * diff.r) return true;
  }
  return false;
}

/**
 * Judge one click (or keyboard mark) at panel-local (x, y) on `panel` at
 * run-time `now`. The panel never changes the verdict — both pictures share
 * one geometry — it is kept only so the renderer can flash the right side.
 * Returns { kind, diff, points }: a fresh find scores and may complete the
 * scene; a miss costs points and seconds; re-clicking a found ring is free.
 */
export function markAt(state, panel, x, y, now) {
  if (state.finished || state.timedOut) return { kind: MARK_ALREADY, diff: null, points: 0 };
  const diff = hitDifference(state, x, y);
  if (diff) {
    state.combo = now - state.lastFindAt <= SCORE.comboWindow ? state.combo + 1 : 0;
    state.lastFindAt = now;
    const points = SCORE.find + state.combo * SCORE.comboBonus;
    state.score += points;
    state.foundIds.push(diff.id);
    state.recentFind = { id: diff.id, panel, at: now, points };
    if (state.hintId === diff.id) state.hintId = null;
    if (remainingCount(state) === 0) {
      finishScene(state);
      return { kind: MARK_COMPLETE, diff, points };
    }
    return { kind: MARK_FOUND, diff, points };
  }
  if (hitsFoundDifference(state, x, y)) return { kind: MARK_ALREADY, diff: null, points: 0 };
  state.mistakes += 1;
  state.combo = 0;
  state.score = Math.max(state.scoreAtStart, state.score - SCORE.wrongPenalty);
  state.timeLeft = Math.max(0, state.timeLeft - SCORE.wrongTimePenalty);
  state.wrongMarks.push({ panel, x, y, at: now });
  if (state.timeLeft <= 0) state.timedOut = true;
  return { kind: MARK_WRONG, diff: null, points: -SCORE.wrongPenalty };
}

/**
 * Spend a hint: pick an unfound difference (the injected random chooses) and
 * light it until `now + FLASH.hintSeconds`. Returns the diff or null when
 * the scene's hints are spent or nothing is left to find.
 */
export function useHint(state, random, now) {
  if (state.finished || state.timedOut || state.hintsLeft <= 0) return null;
  const scene = SCENES[state.sceneIndex];
  const open = scene.differences.filter((diff) => !isFound(state, diff.id));
  if (open.length === 0) return null;
  const pick = open[Math.min(open.length - 1, Math.floor(random() * open.length))];
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  state.score = Math.max(state.scoreAtStart, state.score - SCORE.hintCost);
  state.hintId = pick.id;
  state.hintUntil = now + FLASH.hintSeconds;
  return pick;
}

/** Advance the scene clock; returns true on the step the time runs out. */
export function tickScene(state, dt, now) {
  if (state.finished || state.timedOut) return false;
  state.timeLeft -= dt;
  state.timeUsed += dt;
  state.wrongMarks = state.wrongMarks.filter((mark) => now - mark.at < FLASH.wrongSeconds);
  if (state.hintId && now > state.hintUntil) state.hintId = null;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.timedOut = true;
    return true;
  }
  return false;
}

/** Stars for a finished scene: clean, quick hunts earn three. */
export function starsFor(state) {
  const scene = SCENES[state.sceneIndex];
  const timeShare = state.timeLeft / scene.timeLimit;
  if (state.mistakes <= 1 && state.hintsUsed <= 1 && timeShare >= 0.35) return 3;
  if (state.mistakes <= 3 && state.hintsUsed <= 2) return 2;
  return 1;
}

function finishScene(state) {
  state.finished = true;
  state.timeBonus = Math.floor(state.timeLeft) * SCORE.secondBonus;
  state.score += state.timeBonus;
  state.stars = starsFor(state);
}

/** Restart the current scene, rolling the score back to its start. */
export function restartScene(run) {
  run.state = createSceneState(run.sceneIndex, run.state.scoreAtStart);
  return run.state;
}

/** Bank the finished scene and move on; returns 'next' or 'victory'. */
export function advanceRun(run) {
  const state = run.state;
  run.results.push({
    sceneIndex: state.sceneIndex,
    stars: state.stars,
    timeUsed: state.timeUsed,
    mistakes: state.mistakes,
    hintsUsed: state.hintsUsed,
    score: state.score - state.scoreAtStart,
  });
  run.score = state.score;
  run.totalTime += state.timeUsed;
  run.totalMistakes += state.mistakes;
  run.totalHints += state.hintsUsed;
  if (state.sceneIndex + 1 >= SCENES.length) return 'victory';
  run.sceneIndex = state.sceneIndex + 1;
  run.state = createSceneState(run.sceneIndex, run.score);
  return 'next';
}

export function totalStars(run) {
  return run.results.reduce((sum, result) => sum + result.stars, 0);
}

/** The player's honorary title on the victory card, by total stars. */
export function victoryTitle(stars) {
  if (stars >= 9) return 'MATA ELANG PASAR';
  if (stars >= 7) return 'PEMBURU BEDA ULUNG';
  if (stars >= 5) return 'PENJAGA LAPAK JELI';
  return 'PEJALAN SENJA';
}
