// 8-connected A* on a grid. blocked[i] = 1 means impassable. No corner cutting.
// Optional cost[i] ≥ 0 adds a soft penalty for entering cell i (e.g. near walls), so paths keep to the
// middle of openings without forbidding tight gaps. Returns cell indices start→goal, or [] if unreachable.
export function astar(blocked: Uint8Array, w: number, h: number, start: number, goal: number, cost?: Float32Array): number[] {
  if (blocked[goal]) return [];
  const n = w * h, g = new Float32Array(n).fill(Infinity), came = new Int32Array(n).fill(-1), closed = new Uint8Array(n);
  const gx = goal % w, gy = (goal / w) | 0;
  const hfn = (i: number) => { const dx = Math.abs(i % w - gx), dy = Math.abs(((i / w) | 0) - gy); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
  // binary min-heap of [f, index]
  const hf: number[] = [], hi: number[] = [];
  const push = (f: number, i: number) => {
    let k = hf.length; hf.push(f); hi.push(i);
    while (k > 0) { const p = (k - 1) >> 1; if (hf[p] <= f) break; hf[k] = hf[p]; hi[k] = hi[p]; k = p; }
    hf[k] = f; hi[k] = i;
  };
  const pop = () => {
    const top = hi[0], lf = hf.pop()!, li = hi.pop()!;
    if (hf.length) {
      let k = 0;
      for (;;) {
        let c = 2 * k + 1; if (c >= hf.length) break;
        if (c + 1 < hf.length && hf[c + 1] < hf[c]) c++;
        if (hf[c] >= lf) break;
        hf[k] = hf[c]; hi[k] = hi[c]; k = c;
      }
      hf[k] = lf; hi[k] = li;
    }
    return top;
  };
  g[start] = 0; push(hfn(start), start);
  while (hf.length) {
    const cur = pop();
    if (cur === goal) break;
    if (closed[cur]) continue;
    closed[cur] = 1;
    const cx = cur % w, cy = (cur / w) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const ni = ny * w + nx;
      if (blocked[ni] || closed[ni]) continue;
      if (dx && dy && (blocked[cy * w + nx] || blocked[ny * w + cx])) continue; // no corner cutting
      const ng = g[cur] + (dx && dy ? 1.414 : 1) * (1 + (cost ? cost[ni] : 0));
      if (ng < g[ni]) { g[ni] = ng; came[ni] = cur; push(ng + hfn(ni), ni); }
    }
  }
  if (g[goal] === Infinity) return [];
  const path: number[] = [];
  for (let i = goal; i !== -1; i = came[i]) path.push(i);
  return path.reverse();
}
