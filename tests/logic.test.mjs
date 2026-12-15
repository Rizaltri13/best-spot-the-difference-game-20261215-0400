// Node tests for the hunt rules in game/src/logic.js. Run with:
//   node tests/logic.test.mjs
// They cover hit-testing on both panels, found marking, the remaining
// counter, wrong-click penalties, hint limits, scene progression, the win
// condition, star scoring and seeded determinism.

import { SCENES, TOTAL_DIFFERENCES } from '../game/src/scenes.js';
import {
  MARK_ALREADY, MARK_COMPLETE, MARK_FOUND, MARK_WRONG,
  advanceRun, createRun, createSceneState, foundCount, hitDifference,
  isFound, markAt, remainingCount, restartScene, starsFor, tickScene,
  totalStars, useHint, victoryTitle,
} from '../game/src/logic.js';
import { createRandom } from '../game/src/random.js';
import { HINTS_PER_SCENE, SCORE } from '../game/src/config.js';

let passed = 0;
let failed = 0;
function check(name, condition) {
  if (condition) passed += 1;
  else {
    failed += 1;
    console.log(`FAIL: ${name}`);
  }
}
function eq(name, actual, expected) {
  check(`${name} (got ${actual}, want ${expected})`, actual === expected);
}

// --- scene data sanity ---
eq('three scenes', SCENES.length, 3);
eq('scene 1 has 5 differences', SCENES[0].differences.length, 5);
eq('scene 2 has 7 differences', SCENES[1].differences.length, 7);
eq('scene 3 has 9 differences', SCENES[2].differences.length, 9);
eq('total differences', TOTAL_DIFFERENCES, 21);
for (const scene of SCENES) {
  const ids = new Set(scene.differences.map((d) => d.id));
  eq(`${scene.id} diff ids unique`, ids.size, scene.differences.length);
  for (const diff of scene.differences) {
    check(`${scene.id}/${diff.id} inside panel`, diff.x - diff.r >= -8 && diff.x + diff.r <= 620 && diff.y - diff.r >= -8 && diff.y + diff.r <= 478);
    check(`${scene.id}/${diff.id} radius fair`, diff.r >= 26 && diff.r <= 42);
  }
  // no two hit circles overlap so much that a click is ambiguous
  for (let i = 0; i < scene.differences.length; i += 1) {
    for (let j = i + 1; j < scene.differences.length; j += 1) {
      const a = scene.differences[i];
      const b = scene.differences[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      check(`${scene.id}: ${a.id} vs ${b.id} separable`, dist > Math.min(a.r, b.r));
    }
  }
}

// --- hit-testing on both panels ---
{
  const run = createRun();
  const state = run.state;
  const diff = SCENES[0].differences[0];
  eq('hit at centre', hitDifference(state, diff.x, diff.y)?.id, diff.id);
  eq('hit at edge', hitDifference(state, diff.x + diff.r - 1, diff.y)?.id, diff.id);
  eq('miss just outside', hitDifference(state, diff.x + diff.r + 2, diff.y), null);
  // the same local point judges identically from panel A and panel B
  const fromA = markAt(state, 0, diff.x, diff.y, 10);
  eq('panel A find', fromA.kind, MARK_FOUND);
  const again = markAt(state, 1, diff.x, diff.y, 11);
  eq('panel B re-click is free', again.kind, MARK_ALREADY);
  eq('re-click costs nothing', state.mistakes, 0);
  eq('counter after one find', remainingCount(state), 4);
  eq('found count', foundCount(state), 1);
  check('isFound', isFound(state, diff.id));
  eq('found diff no longer hittable', hitDifference(state, diff.x, diff.y), null);
}

// --- wrong clicks: points, seconds, combo reset ---
{
  const run = createRun();
  const state = run.state;
  const diff = SCENES[0].differences[1];
  markAt(state, 0, diff.x, diff.y, 5);
  const scoreBefore = state.score;
  const timeBefore = state.timeLeft;
  const wrong = markAt(state, 1, 20, 460, 6);
  eq('wrong kind', wrong.kind, MARK_WRONG);
  eq('wrong costs points', state.score, Math.max(state.scoreAtStart, scoreBefore - SCORE.wrongPenalty));
  eq('wrong costs seconds', state.timeLeft, timeBefore - SCORE.wrongTimePenalty);
  eq('mistakes counted', state.mistakes, 1);
  eq('combo reset', state.combo, 0);
  eq('wrong mark recorded with panel', state.wrongMarks[0].panel, 1);
  // score never drops below the scene-start score
  for (let i = 0; i < 12; i += 1) markAt(state, 0, 20, 460, 7 + i);
  eq('score floor', state.score, state.scoreAtStart);
}

// --- combo scoring ---
{
  const run = createRun();
  const state = run.state;
  const [a, b, c] = SCENES[0].differences;
  eq('first find base points', markAt(state, 0, a.x, a.y, 0).points, SCORE.find);
  eq('quick second find combos', markAt(state, 0, b.x, b.y, 3).points, SCORE.find + SCORE.comboBonus);
  eq('slow third find resets combo', markAt(state, 0, c.x, c.y, 30).points, SCORE.find);
}

// --- hints: limited, costly, point at real unfound differences ---
{
  const run = createRun();
  const state = run.state;
  const random = createRandom(42);
  const first = useHint(state, random, 0);
  check('hint returns a diff', first !== null);
  check('hinted diff is unfound', !isFound(state, first.id));
  eq('hint lit', state.hintId, first.id);
  eq('hints left decremented', state.hintsLeft, HINTS_PER_SCENE - 1);
  for (let i = 0; i < HINTS_PER_SCENE; i += 1) useHint(state, random, i + 1);
  eq('hints exhausted', state.hintsLeft, 0);
  eq('no hint beyond the limit', useHint(state, random, 99), null);
  // hint light expires through tickScene
  const state2 = createSceneState(0, 0);
  useHint(state2, createRandom(1), 0);
  tickScene(state2, 0.1, 100);
  eq('hint light expires', state2.hintId, null);
  // finding the hinted diff clears the light
  const state3 = createSceneState(0, 0);
  const hinted = useHint(state3, createRandom(5), 0);
  markAt(state3, 0, hinted.x, hinted.y, 1);
  eq('find clears hint light', state3.hintId, null);
}

// --- timer and timeout ---
{
  const state = createSceneState(0, 0);
  eq('tick returns false while time remains', tickScene(state, 1, 1), false);
  eq('time decreases', state.timeLeft, SCENES[0].timeLimit - 1);
  eq('tick reports timeout', tickScene(state, SCENES[0].timeLimit, 200), true);
  check('timedOut set', state.timedOut);
  const diff = SCENES[0].differences[0];
  eq('no marking after timeout', markAt(state, 0, diff.x, diff.y, 201).kind, MARK_ALREADY);
  // wrong clicks can also run the clock out
  const state2 = createSceneState(0, 0);
  state2.timeLeft = 3;
  markAt(state2, 0, 20, 460, 0);
  check('wrong click can time out', state2.timedOut);
}

// --- completing a scene: win condition, bonus, stars, progression ---
{
  const run = createRun();
  const state = run.state;
  state.timeLeft = 60;
  let last = null;
  SCENES[0].differences.forEach((diff, i) => {
    last = markAt(state, i % 2, diff.x, diff.y, i * 10);
  });
  eq('last find completes', last.kind, MARK_COMPLETE);
  check('finished', state.finished);
  eq('remaining zero', remainingCount(state), 0);
  eq('time bonus banked', state.timeBonus, 60 * SCORE.secondBonus);
  eq('clean quick scene earns 3 stars', state.stars, 3);
  const outcome = advanceRun(run);
  eq('advances to scene 2', outcome, 'next');
  eq('scene index moved', run.sceneIndex, 1);
  eq('score carried over', run.state.scoreAtStart, run.score);
  eq('result recorded', run.results.length, 1);
  eq('fresh scene has full hints', run.state.hintsLeft, HINTS_PER_SCENE);
  eq('fresh scene counter', remainingCount(run.state), 7);
}

// --- star thresholds ---
{
  const clean = createSceneState(1, 0);
  clean.mistakes = 1; clean.hintsUsed = 1; clean.timeLeft = SCENES[1].timeLimit * 0.5;
  eq('stars: clean+quick = 3', starsFor(clean), 3);
  const middling = createSceneState(1, 0);
  middling.mistakes = 3; middling.hintsUsed = 2; middling.timeLeft = 10;
  eq('stars: middling = 2', starsFor(middling), 2);
  const messy = createSceneState(1, 0);
  messy.mistakes = 6; messy.hintsUsed = 3; messy.timeLeft = 5;
  eq('stars: messy = 1', starsFor(messy), 1);
}

// --- restart rolls back ---
{
  const run = createRun();
  run.state = createSceneState(1, 500);
  run.sceneIndex = 1;
  const diff = SCENES[1].differences[0];
  markAt(run.state, 0, diff.x, diff.y, 0);
  check('score rose', run.state.score > 500);
  restartScene(run);
  eq('restart resets score', run.state.score, 500);
  eq('restart resets finds', foundCount(run.state), 0);
  eq('restart resets timer', run.state.timeLeft, SCENES[1].timeLimit);
}

// --- full run to victory ---
{
  const run = createRun();
  let outcome = 'next';
  for (let s = 0; s < 3; s += 1) {
    run.state.timeLeft = 90;
    SCENES[s].differences.forEach((diff, i) => markAt(run.state, i % 2, diff.x, diff.y, s * 100 + i * 10));
    outcome = advanceRun(run);
  }
  eq('final advance is victory', outcome, 'victory');
  eq('three results', run.results.length, 3);
  eq('perfect run stars', totalStars(run), 9);
  eq('victory title for 9 stars', victoryTitle(9), 'MATA ELANG PASAR');
  eq('victory title for 5 stars', victoryTitle(5), 'PENJAGA LAPAK JELI');
  check('total time accumulated', run.totalTime >= 0);
}

// --- seeded determinism ---
{
  const a = createRandom(1234);
  const b = createRandom(1234);
  const seqA = Array.from({ length: 20 }, () => a());
  const seqB = Array.from({ length: 20 }, () => b());
  check('same seed, same sequence', seqA.every((v, i) => v === seqB[i]));
  const hintA = useHint(createSceneState(2, 0), createRandom(9), 0);
  const hintB = useHint(createSceneState(2, 0), createRandom(9), 0);
  eq('same seed, same hint', hintA.id, hintB.id);
  // identical playthroughs produce identical scores
  const play = () => {
    const run = createRun();
    SCENES[0].differences.forEach((diff, i) => markAt(run.state, i % 2, diff.x, diff.y, i * 4));
    return run.state.score;
  };
  eq('identical play, identical score', play(), play());
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
