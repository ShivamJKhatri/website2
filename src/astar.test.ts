// Run: node src/astar.test.ts
import assert from 'node:assert/strict';
import { astar } from './astar.ts';

const W = 10, H = 10, b = new Uint8Array(W * H);
// open grid: diagonal is 10 cells
assert.equal(astar(b, W, H, 0, 99).length, 10);
// wall at x=5 with a gap at y=9: path must go through the gap
for (let y = 0; y < 9; y++) b[y * W + 5] = 1;
const p = astar(b, W, H, 0, 9);
assert.ok(p.length > 0 && p.includes(9 * W + 5), 'uses the gap');
assert.ok(p.every(i => !b[i]), 'never enters a wall');
// no corner cutting through a diagonal wall pair
for (let i = 1; i < p.length; i++) {
  const ax = p[i - 1] % W, ay = (p[i - 1] / W) | 0, bx = p[i] % W, by = (p[i] / W) | 0;
  if (ax !== bx && ay !== by) assert.ok(!b[ay * W + bx] && !b[by * W + ax], 'no corner cut');
}
// sealed wall: unreachable
b[9 * W + 5] = 1;
assert.deepEqual(astar(b, W, H, 0, 9), []);
// blocked goal
assert.deepEqual(astar(b, W, H, 0, 5), []);
// soft cost: with the top row expensive, the path detours through the middle row
{
  const w = 10, h = 3, open = new Uint8Array(w * h), cost = new Float32Array(w * h);
  for (let x = 1; x < w - 1; x++) cost[x] = 5;
  const q = astar(open, w, h, 0, w - 1, cost);
  assert.ok(q.slice(2, -2).every(i => ((i / w) | 0) === 1), 'avoids costly cells');
  assert.equal(astar(open, w, h, 0, w - 1).length, 10, 'no cost → straight line');
}
console.log('astar: all checks pass');
