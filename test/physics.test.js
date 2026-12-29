import test from 'node:test';
import assert from 'node:assert/strict';
import { createTiltState, stepTilt } from '../src/physics.js';

function run(passengers, pattern, seconds = 3) {
  const s = createTiltState();
  let peak = 0;
  for (let t = 0; t < seconds && !s.flipped; t += 1 / 60) {
    stepTilt(s, pattern(t), passengers, 1 / 60);
    peak = Math.max(peak, Math.abs(s.angle));
  }
  return { flipped: s.flipped, peak: (peak * 180) / Math.PI };
}

test('a light Toto survives a held turn', () => {
  for (let n = 0; n <= 4; n++) assert.equal(run(n, () => 1).flipped, false, `${n} riders`);
});

test('a full Toto flips on a long held turn', () => {
  assert.equal(run(8, () => 1).flipped, true);
});

test('a full Toto survives a short lane change', () => {
  assert.equal(run(8, (t) => (t < 0.35 ? 1 : 0)).flipped, false);
});

test('roll grows with load', () => {
  const peaks = [0, 2, 4, 6].map((n) => run(n, () => 1).peak);
  assert.deepEqual(peaks, [...peaks].sort((a, b) => a - b));
});
