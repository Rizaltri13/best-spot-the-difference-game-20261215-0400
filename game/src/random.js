// A tiny seeded generator (mulberry32). Decorative scatter — stars,
// fireflies, wave flecks — is laid out from fixed seeds so both pictures and
// every screenshot stage show the identical scene, and the logic tests can
// prove that two runs from one seed agree.

export function createRandom(seed) {
  let state = seed | 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fixed scatter of points inside a box, from a seed. */
export function scatterPoints(seed, count, box) {
  const random = createRandom(seed);
  const points = [];
  for (let i = 0; i < count; i += 1) {
    points.push({
      x: box.x + random() * box.w,
      y: box.y + random() * box.h,
      size: 0.6 + random() * 1.1,
      phase: random() * Math.PI * 2,
    });
  }
  return points;
}
