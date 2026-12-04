import { useEffect, useRef } from 'react';
import { astar } from './astar';

// Live nav-stack demo: 2D lidar → 180×222 (≈40k-cell) occupancy grid with graded inflation →
// A* on a full-resolution costmap → robot follows the path. Walls you draw are real geometry the robot
// can't see until its lidar hits them. Grid is written into a tiny ImageData and scaled with one
// drawImage, so cost is flat on any screen. Paused off-screen / in hidden tabs.
const W = 180, H = 222, N = W * H;
const C = 1, CW = W / C, CH = Math.floor(H / C); // planning grid = map grid (full resolution)
const R = 2;            // robot body radius (drawn as a circle), cells
const SAFE = 2.9;       // bumper: min centre-to-geometry distance (body 2 + wall stroke + slack)
const KR = 8, KD = 9;   // inflation kernel: value v = 1 - d/KD, so distance to nearest hit d = KD·(1 - v)
const TIGHT = SAFE + 0.5;   // hard limit for planning (0.5 covers hit-cell quantisation)
const COMFORT = 7;          // preferred distance from walls; closer costs extra, so paths take the middle
const BLOCK_V = 1 - TIGHT / KD; // → openings down to ≈ 2·TIGHT + 1 ≈ 7.8 cells are passable (robot is 4)
const RANGE = 140;      // lidar range, fine cells
const SPEED = 26;       // fine cells / s
const MAX_SEGS = 600;
// mostly ink + paper; orange only for laser returns and the goal
const BG = [251, 251, 249], FREE = [244, 245, 244], OCC = [24, 27, 26], MARGIN = [196, 202, 204];

type Seg = { ax: number; ay: number; bx: number; by: number };
type Box = { x0: number; y0: number; x1: number; y1: number };
type Circle = { x: number; y: number; r: number };

const BOXES: Box[] = [{ x0: 20, y0: 30, x1: 60, y1: 42 }, { x0: 125, y0: 60, x1: 138, y1: 110 }, { x0: 30, y0: 160, x1: 80, y1: 170 }];
const CIRCLES: Circle[] = [{ x: 55, y: 100, r: 8 }, { x: 140, y: 150, r: 7 }];

const cross = (ax: number, ay: number, bx: number, by: number) => ax * by - ay * bx;
function raySeg(ox: number, oy: number, dx: number, dy: number, s: Seg) {
  const ex = s.bx - s.ax, ey = s.by - s.ay, den = cross(dx, dy, ex, ey);
  if (Math.abs(den) < 1e-9) return Infinity;
  const qx = s.ax - ox, qy = s.ay - oy, t = cross(qx, qy, ex, ey) / den, u = cross(qx, qy, dx, dy) / den;
  return t > 0 && u >= 0 && u <= 1 ? t : Infinity;
}
function rayCircle(ox: number, oy: number, dx: number, dy: number, c: Circle) {
  const fx = ox - c.x, fy = oy - c.y, b = fx * dx + fy * dy, disc = b * b - (fx * fx + fy * fy - c.r * c.r);
  if (disc < 0) return Infinity;
  const t = -b - Math.sqrt(disc);
  return t > 0 ? t : Infinity;
}
function rayBox(ox: number, oy: number, dx: number, dy: number, b: Box) {
  const tx0 = (b.x0 - ox) / dx, tx1 = (b.x1 - ox) / dx, ty0 = (b.y0 - oy) / dy, ty1 = (b.y1 - oy) / dy;
  const tmin = Math.max(Math.min(tx0, tx1), Math.min(ty0, ty1)), tmax = Math.min(Math.max(tx0, tx1), Math.max(ty0, ty1));
  return tmax >= Math.max(tmin, 0) && tmin > 0 ? tmin : Infinity;
}
function distSeg(px: number, py: number, s: Seg) {
  const ex = s.bx - s.ax, ey = s.by - s.ay, l = ex * ex + ey * ey;
  const t = l ? Math.max(0, Math.min(1, ((px - s.ax) * ex + (py - s.ay) * ey) / l)) : 0;
  return Math.hypot(px - s.ax - ex * t, py - s.ay - ey * t);
}
const distBox = (px: number, py: number, b: Box) =>
  Math.hypot(Math.max(b.x0 - px, 0, px - b.x1), Math.max(b.y0 - py, 0, py - b.y1));

export default function LidarCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const clearRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d', { alpha: false })!;
    const grid = document.createElement('canvas');
    grid.width = W; grid.height = H;
    const gctx = grid.getContext('2d')!;
    const img = gctx.createImageData(W, H), px = img.data;
    const occ = new Float32Array(N), free = new Float32Array(N), infl = new Float32Array(N);
    const blocked = new Uint8Array(CW * CH), cost = new Float32Array(CW * CH);
    const points = new Float32Array(720 * 3);
    const segs: Seg[] = [];
    const trail: number[] = [];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let raf = 0, visible = true, last = performance.now(), t = 0, angle = 0, cw = 1, ch = 1;
    let rx = W / 2, ry = H / 2 - 10, heading = -Math.PI / 2;
    let path: number[] = [], goal: [number, number] | null = null, userGoal = false, replanT = 0, waitT = 0;

    const clearance = (x: number, y: number) => {
      let d = Math.min(x, y, W - 1 - x, H - 1 - y);
      for (const b of BOXES) d = Math.min(d, distBox(x, y, b));
      for (const c of CIRCLES) d = Math.min(d, Math.hypot(x - c.x, y - c.y) - c.r);
      for (const s of segs) d = Math.min(d, distSeg(x, y, s));
      return d;
    };

    const stampInfl = (cx: number, cy: number) => {
      for (let oy = -KR; oy <= KR; oy++) for (let ox = -KR; ox <= KR; ox++) {
        const x = cx + ox, y = cy + oy;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const v = 1 - Math.hypot(ox, oy) / KD, i = y * W + x; // graded safety margin
        if (v <= 0) continue;
        if (v > infl[i]) infl[i] = v;
      }
    };

    const castRay = (a: number) => {
      const dx = Math.cos(a) || 1e-6, dy = Math.sin(a) || 1e-6;
      let d = RANGE;
      for (const b of BOXES) d = Math.min(d, rayBox(rx, ry, dx, dy, b));
      for (const c of CIRCLES) d = Math.min(d, rayCircle(rx, ry, dx, dy, c));
      for (const s of segs) d = Math.min(d, raySeg(rx, ry, dx, dy, s));
      d = Math.min(d, dx > 0 ? (W - 1 - rx) / dx : -rx / dx, dy > 0 ? (H - 1 - ry) / dy : -ry / dy);
      for (let s = 1; s < d - 0.7; s += 0.7) { // beam passes through: free, clears stale hits
        const i = ((ry + dy * s) | 0) * W + ((rx + dx * s) | 0);
        free[i] = 1; occ[i] *= 0.6;
      }
      if (d >= RANGE) return;
      const hx = rx + dx * d, hy = ry + dy * d, cx = hx | 0, cy = hy | 0;
      occ[cy * W + cx] = 1;
      stampInfl(cx, cy);
      const bin = ((((a / (Math.PI * 2)) % 1) + 1) % 1 * 720) | 0;
      points[bin * 3] = hx; points[bin * 3 + 1] = hy; points[bin * 3 + 2] = t;
    };

    // Costmap: blocked inside the safety margin; soft cost just outside it so paths keep to the
    // middle of openings instead of hugging an edge.
    const buildCostmap = () => {
      blocked.fill(0); cost.fill(0);
      for (let y = 0; y < CH * C; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, c = ((y / C) | 0) * CW + ((x / C) | 0), v = infl[i];
        if (occ[i] > 0.4 || v > BLOCK_V) { blocked[c] = 1; continue; }
        const d = KD * (1 - v); // distance to nearest mapped hit
        if (d < COMFORT) { const k = (COMFORT - d) / (COMFORT - TIGHT), cc = 8 * k * k; if (cc > cost[c]) cost[c] = cc; }
      }
      for (let x = 0; x < CW; x++) { blocked[x] = 1; blocked[(CH - 1) * CW + x] = 1; }
      for (let y = 0; y < CH; y++) { blocked[y * CW] = 1; blocked[y * CW + CW - 1] = 1; }
    };
    const cellOf = (x: number, y: number) => Math.min(CH - 1, (y / C) | 0) * CW + Math.min(CW - 1, (x / C) | 0);
    const centerOf = (c: number): [number, number] => [(c % CW) * C + C / 2, ((c / CW) | 0) * C + C / 2];

    // Random goals come only from space the robot can actually reach (flood fill from its cell),
    // so it keeps exploring even when you wall it in.
    const reach = new Uint8Array(CW * CH), queue = new Int32Array(CW * CH);
    const flood = (start: number) => {
      reach.fill(0); reach[start] = 1;
      let head = 0, tail = 0; queue[tail++] = start;
      while (head < tail) {
        const c = queue[head++], x = c % CW, y = (c / CW) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy, n = ny * CW + nx;
          if (nx >= 0 && ny >= 0 && nx < CW && ny < CH && !blocked[n] && !reach[n]) { reach[n] = 1; queue[tail++] = n; }
        }
      }
      return tail; // number of reachable cells; queue[0..tail) lists them
    };
    const pickGoal = (count: number) => {
      for (let k = 0; k < 60; k++) {
        const x = 8 + Math.random() * (W - 16), y = 14 + Math.random() * (H * 0.78 - 14); // keep clear of the info card
        if (reach[cellOf(x, y)] && Math.hypot(x - rx, y - ry) > 40 && clearance(x, y) > SAFE + 3) { goal = [x, y]; userGoal = false; return; }
      }
      // small enclosed space: any reachable cell a little way off
      for (let k = 0; k < 60 && count > 1; k++) {
        const c = queue[(Math.random() * count) | 0], [x, y] = centerOf(c);
        if (Math.hypot(x - rx, y - ry) > 12) { goal = [x, y]; userGoal = false; return; }
      }
      goal = null;
    };

    const plan = () => {
      buildCostmap();
      const start = cellOf(rx, ry);
      if (blocked[start]) { // wall drawn right next to the robot: let it creep out (bumper still guards)
        const sx = start % CW, sy = (start / CW) | 0;
        for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
          const x = sx + dx, y = sy + dy;
          if (dx * dx + dy * dy <= 16 && x > 0 && y > 0 && x < CW - 1 && y < CH - 1) blocked[y * CW + x] = 0;
        }
      }
      if (goal && planTo(start)) return;
      const count = flood(start);
      for (let tries = 0; tries < 6; tries++) {
        pickGoal(count);
        if (!goal || planTo(start)) return;
      }
      goal = null; path = [];
    };

    const planTo = (start: number): boolean => {
      const g = goal!;
      // goal inside a safety margin (e.g. a tap next to a wall): snap to the nearest open cell
      let gc = cellOf(g[0], g[1]);
      if (blocked[gc]) {
        const gx = gc % CW, gy = (gc / CW) | 0;
        let best = -1, bd = Infinity;
        for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
          const x = gx + dx, y = gy + dy, d = dx * dx + dy * dy;
          if (x > 0 && y > 0 && x < CW - 1 && y < CH - 1 && !blocked[y * CW + x] && d < bd) { bd = d; best = y * CW + x; }
        }
        if (best < 0) return false;
        gc = best; goal = centerOf(gc);
      }
      path = astar(blocked, CW, CH, start, gc, cost);
      return path.length > 0;
    };

    const drive = (dt: number) => {
      if (waitT > 0) { waitT -= dt; return; }
      if (goal && Math.hypot(goal[0] - rx, goal[1] - ry) < 3) { goal = null; path = []; waitT = 0.6; return; }
      while (path.length > 1) { const [x, y] = centerOf(path[0]); if (Math.hypot(x - rx, y - ry) < 1.5) path.shift(); else break; }
      if (!path.length) return;
      // look ~3 cells ahead along the path: smooth steering without cutting corners
      let [tx, ty] = centerOf(path[0]);
      for (let k = 0; k < Math.min(6, path.length); k++) { [tx, ty] = centerOf(path[k]); if (Math.hypot(tx - rx, ty - ry) >= 3) break; }
      let err = Math.atan2(ty - ry, tx - rx) - heading;
      err = Math.atan2(Math.sin(err), Math.cos(err));
      heading += Math.max(-6 * dt, Math.min(6 * dt, err));
      const v = SPEED * Math.max(0, Math.cos(err)) * dt;
      // Bumper with wall-sliding: try straight, then progressively angled moves; take the first that
      // keeps clear of real geometry. Only if all fail does it stop and mark the spot for the planner.
      const cur = clearance(rx, ry);
      let moved = false;
      for (const off of [0, 0.5, -0.5, 1.05, -1.05]) {
        const a = heading + off, s = v * Math.cos(off);
        const nx = rx + Math.cos(a) * s, ny = ry + Math.sin(a) * s, c = clearance(nx, ny);
        if (c >= SAFE || c >= cur) { rx = nx; ry = ny; moved = true; break; }
      }
      if (!moved) { // fully blocked by something not yet mapped: mark just that spot and replan
        const bx = (rx + Math.cos(heading) * (SAFE + 1)) | 0, by = (ry + Math.sin(heading) * (SAFE + 1)) | 0;
        if (bx >= 0 && by >= 0 && bx < W && by < H) { occ[by * W + bx] = 1; stampInfl(bx, by); }
        replanT = 0; return;
      }
      if (trail.length > 300) trail.splice(0, 2);
      trail.push(rx, ry);
    };

    const step = (dt: number) => {
      t += dt;
      const next = angle + dt * Math.PI * 2 * 1.4;
      const rays = Math.min(120, Math.ceil((next - angle) / (Math.PI / 360)));
      for (let k = 0; k < rays; k++) castRay(angle + ((next - angle) * k) / rays);
      angle = next % (Math.PI * 2);
      const fd = Math.pow(0.6, dt), od = Math.pow(0.985, dt), id = od; // margins fade with the map, not faster
      for (let i = 0; i < N; i++) { free[i] *= fd; occ[i] *= od; infl[i] *= id; }
      if ((replanT -= dt) <= 0) { plan(); replanT = 0.3; }
      drive(dt);
    };

    const draw = () => {
      for (let i = 0, p = 0; i < N; i++, p += 4) {
        const o = occ[i], f = free[i], n = infl[i] * infl[i] * 0.45; // squared: soft falloff, not a hard halo
        let r = BG[0] + (FREE[0] - BG[0]) * f, g = BG[1] + (FREE[1] - BG[1]) * f, b = BG[2] + (FREE[2] - BG[2]) * f;
        r += (MARGIN[0] - r) * n; g += (MARGIN[1] - g) * n; b += (MARGIN[2] - b) * n;
        r += (OCC[0] - r) * o; g += (OCC[1] - g) * o; b += (OCC[2] - b) * o;
        px[p] = r; px[p + 1] = g; px[p + 2] = b; px[p + 3] = 255;
      }
      gctx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(grid, 0, 0, cw, ch);
      const sx = cw / W, sy = ch / H, u = Math.min(sx, sy);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';

      // faint reference grid (every 10 cells)
      ctx.strokeStyle = 'rgba(18,20,18,.045)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = 10; x < W; x += 10) { const X = Math.round(x * sx) + 0.5; ctx.moveTo(X, 0); ctx.lineTo(X, ch); }
      for (let y = 10; y < H; y += 10) { const Y = Math.round(y * sy) + 0.5; ctx.moveTo(0, Y); ctx.lineTo(cw, Y); }
      ctx.stroke();

      // built-in obstacles: solid objects, always visible
      ctx.save();
      ctx.shadowColor = 'rgba(18,20,18,.18)'; ctx.shadowBlur = 3 * u; ctx.shadowOffsetY = 0.8 * u;
      ctx.fillStyle = '#1d201e';
      for (const b of BOXES) {
        ctx.beginPath();
        ctx.roundRect(b.x0 * sx, b.y0 * sy, (b.x1 - b.x0) * sx, (b.y1 - b.y0) * sy, 1.2 * u);
        ctx.fill();
      }
      for (const c of CIRCLES) { ctx.beginPath(); ctx.arc(c.x * sx, c.y * sy, c.r * u, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();

      // walls you drew: thin dashed lines; they turn solid on the map once the lidar finds them
      if (segs.length) {
        ctx.strokeStyle = 'rgba(18,20,18,.3)'; ctx.lineWidth = 1.1 * u; ctx.setLineDash([u * 1.5, u * 1.5]); ctx.beginPath();
        for (const s of segs) { ctx.moveTo(s.ax * sx, s.ay * sy); ctx.lineTo(s.bx * sx, s.by * sy); }
        ctx.stroke(); ctx.setLineDash([]);
      }

      // sweep wedge
      ctx.save(); ctx.translate(rx * sx, ry * sy); ctx.scale(sx, sy);
      for (let k = 0; k < 6; k++) {
        ctx.fillStyle = `rgba(18,20,18,${0.035 - k * 0.0055})`;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, RANGE, angle - (k + 1) * 0.12, angle - k * 0.12); ctx.fill();
      }
      ctx.restore();

      // fresh lidar returns
      ctx.fillStyle = 'rgb(232,97,42)';
      const ps = Math.max(1.2, u * 0.65);
      for (let b = 0; b < 720; b++) {
        const age = t - points[b * 3 + 2];
        if (age > 0.7 || points[b * 3 + 2] === 0) continue;
        ctx.globalAlpha = (1 - age / 0.7) * 0.85;
        ctx.fillRect(points[b * 3] * sx - ps / 2, points[b * 3 + 1] * sy - ps / 2, ps, ps);
      }
      ctx.globalAlpha = 1;

      // driven trail
      ctx.strokeStyle = 'rgba(18,20,18,.1)'; ctx.lineWidth = Math.max(1, u * 0.6); ctx.beginPath();
      for (let i = 0; i < trail.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](trail[i] * sx, trail[i + 1] * sy);
      ctx.stroke();

      // planned path + goal
      if (path.length && goal) {
        // smoothed through cell midpoints so it reads as a curve, not a staircase
        const pts: [number, number][] = [[rx, ry], ...path.filter((_, i) => i > 0 && i % 3 === 0).map(centerOf), goal];
        ctx.strokeStyle = 'rgba(18,20,18,.55)'; ctx.lineWidth = Math.max(1.2, u * 0.55); ctx.setLineDash([u * 1.2, u * 1.8]);
        ctx.beginPath(); ctx.moveTo(pts[0][0] * sx, pts[0][1] * sy);
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
          ctx.quadraticCurveTo(pts[i][0] * sx, pts[i][1] * sy, mx * sx, my * sy);
        }
        ctx.lineTo(goal[0] * sx, goal[1] * sy); ctx.stroke(); ctx.setLineDash([]);
      }
      if (goal) {
        const gx = goal[0] * sx, gy = goal[1] * sy, pulse = (t * 0.8) % 1;
        ctx.strokeStyle = `rgba(232,97,42,${0.5 * (1 - pulse)})`; ctx.lineWidth = Math.max(1, u * 0.4);
        ctx.beginPath(); ctx.arc(gx, gy, (2 + pulse * 4) * u, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fbfbf9'; ctx.strokeStyle = '#121412'; ctx.lineWidth = Math.max(1.2, u * 0.45);
        ctx.beginPath(); ctx.arc(gx, gy, 1.8 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgb(232,97,42)'; ctx.beginPath(); ctx.arc(gx, gy, 0.8 * u, 0, Math.PI * 2); ctx.fill();
      }

      // robot
      ctx.save(); ctx.translate(rx * sx, ry * sy); ctx.rotate(heading);
      const s = R * u;
      ctx.shadowColor = 'rgba(18,20,18,.25)'; ctx.shadowBlur = 2 * u; ctx.shadowOffsetY = 0.5 * u;
      ctx.fillStyle = '#121412'; ctx.beginPath(); ctx.arc(0, 0, s, 0, Math.PI * 2); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#fbfbf9'; ctx.lineWidth = Math.max(1, u * 0.45);
      ctx.beginPath(); ctx.moveTo(s * 0.15, 0); ctx.lineTo(s * 0.7, 0); ctx.stroke(); // heading
      ctx.restore();
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      cw = canvas.width = Math.max(1, Math.round(r.width * dpr));
      ch = canvas.height = Math.max(1, Math.round(r.height * dpr));
      if (!raf) draw();
    };

    let interacted = false;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now; step(dt); draw();
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (raf || !visible || document.hidden || (reduce && !interacted)) return;
      last = performance.now(); raf = requestAnimationFrame(loop);
    };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    // Pointer: drag draws a wall, a tap sets a goal.
    let drawing = false, lx = 0, ly = 0, moved = 0;
    const toGrid = (e: PointerEvent): [number, number] => {
      const r = canvas.getBoundingClientRect();
      return [Math.max(0, Math.min(W - 1, ((e.clientX - r.left) / r.width) * W)), Math.max(0, Math.min(H - 1, ((e.clientY - r.top) / r.height) * H))];
    };
    const onDown = (e: PointerEvent) => {
      if (e.button > 0) return;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic or stale pointer */ }
      drawing = true; moved = 0; [lx, ly] = toGrid(e);
      if (!interacted) { interacted = true; start(); }
    };
    const onMove = (e: PointerEvent) => {
      if (!drawing) return;
      const [x, y] = toGrid(e), d = Math.hypot(x - lx, y - ly);
      if (d < 2.5) return;
      moved += d;
      // never draw a wall on top of the robot
      const s = { ax: lx, ay: ly, bx: x, by: y };
      if (distSeg(rx, ry, s) > SAFE + 2) {
        segs.push(s);
        if (segs.length > MAX_SEGS) segs.shift();
      }
      lx = x; ly = y;
      if (!raf) draw();
    };
    const onUp = (e: PointerEvent) => {
      if (!drawing) return;
      drawing = false;
      if (moved < 2.5) {
        const [x, y] = toGrid(e);
        if (clearance(x, y) > 2) { goal = [x, y]; userGoal = true; replanT = 0; waitT = 0; }
      }
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    clearRef.current = () => {
      segs.length = 0; occ.fill(0); infl.fill(0); free.fill(0); trail.length = 0;
      if (!userGoal) goal = null;
      replanT = 0;
      if (!raf) draw();
    };

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); });
    io.observe(canvas);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVis);

    resize();
    for (let i = 0; i < 90; i++) step(1 / 30); // pre-warm: map already populated on first paint
    draw();
    start();

    return () => {
      stop(); io.disconnect(); ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    };
  }, []);

  return (
    <>
      <canvas ref={ref} className="lidar" role="img"
        aria-label="Interactive simulation: a robot maps the room with 2D lidar and plans paths around obstacles. Drag to draw walls, tap to set a goal." />
      <div className="live-tag mono">
        <span className="dot" />
        <span>LIVE · drag to draw walls · tap to set a goal</span>
        <button className="clear-btn" onClick={() => clearRef.current()}>Clear</button>
      </div>
    </>
  );
}
