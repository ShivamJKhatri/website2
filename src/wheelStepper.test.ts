// Run: node src/wheelStepper.test.ts
import assert from 'node:assert/strict';
import { createWheelStepper } from './wheelStepper.ts';

const run = (deltas: number[], gap = 16, start = 0) => {
  const step = createWheelStepper();
  return deltas.reduce((n, d, i) => n + step(d, start + i * gap), 0);
};
const tail = (from: number, n: number) => Array.from({ length: n }, (_, i) => Math.max(1, Math.round(from * 0.92 ** i)));

// Windows precision touchpad: steep ramp then long momentum. Used to step twice.
assert.equal(run([5, 8, 30, 60, 90, 120, 110, ...tail(100, 80)]), 1, 'steep ramp + momentum = 1 step');
// Mac-style gentle ramp + tail with jitter.
assert.equal(run([4, 10, 22, 35, 40, 34, 28, 22, 25, 18, 15, 17, 12, ...tail(12, 60)]), 1, 'jittery tail = 1 step');
// Classic mouse: one notch = one step; fast spin of 4 notches inside cooldown = 1 step.
assert.equal(run([100]), 1);
assert.equal(run([100, 100, 100, 100], 60), 1, 'fast spin = 1 step');
// Two separate flicks with a pause between = 2 steps.
{
  const step = createWheelStepper(); let n = 0, t = 0;
  for (const d of [10, 40, 60, ...tail(50, 20)]) n += step(d, t += 16);
  t += 400;
  for (const d of [10, 40, 60, ...tail(50, 20)]) n += step(d, t += 16);
  assert.equal(n, 2, 'two flicks = 2 steps');
}
// Second swipe during the first one's momentum tail (after cooldown) still registers.
assert.equal(run([20, 60, 80, ...tail(70, 40), 15, 60, 90, ...tail(80, 30)]), 2, 'swipe over tail = 2 steps');
// Backward works.
assert.equal(run([-30, -60, ...tail(50, 20).map(x => -x)]), -1);
console.log('wheelStepper: all checks pass');
