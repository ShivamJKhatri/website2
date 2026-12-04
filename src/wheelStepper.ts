// Turns a stream of wheel deltas into single steps: one gesture = one exhibit.
// After a step, input is ignored for COOLDOWN ms (covers a touchpad's fast ramp-up,
// the bug that skipped two exhibits). After that, a new step needs either a pause
// (QUIET ms with no events) or a clear rise above the decaying momentum tail.
const QUIET = 200, COOLDOWN = 500, THRESHOLD = 40;

export function createWheelStepper() {
  let acc = 0, locked = false, env = 0, lastT = -Infinity, stepT = -Infinity;
  return (delta: number, now: number): -1 | 0 | 1 => {
    const m = Math.abs(delta);
    if (now - lastT > QUIET) { locked = false; acc = 0; } // previous gesture ended
    lastT = now;
    if (locked) {
      const newSwipe = now - stepT > COOLDOWN && m > env * 1.5 && m > 30;
      if (!newSwipe) { env = Math.max(m, env * 0.85); return 0; }
      locked = false; acc = 0;
    }
    acc += delta;
    if (Math.abs(acc) < THRESHOLD) return 0;
    const dir = acc > 0 ? 1 : -1;
    acc = 0; locked = true; stepT = now; env = m;
    return dir;
  };
}
