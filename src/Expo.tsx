import { useEffect, useRef, useState } from 'react';
import { EXPERIENCE, LINKS, PROJECTS, SKILLS } from './data';
import { Chips, Ph } from './ui';
import { createWheelStepper } from './wheelStepper';

// The hall (floor, walls, ceiling) is drawn on a canvas with the exact same projection as
// CSS `perspective:1000px` + the world transform, so the DOM exhibits line up with it.
// The original design used 10,600px CSS planes, which can exhaust GPU memory on phones.
const PERSP = 1000, HALF = 1100, FLOOR = 300, CEIL = -420, Z_NEAR = 1800, Z_BACK = -9800;
const STOP_LABELS = ['Intro', '01 Knee', '02 PokerBot', '03 Lidar', '04 VESC', 'Experience', 'Skills', 'Contact'];
const LAST = STOP_LABELS.length - 1;
const EXHIBITS = [
  { x: -1088, z: -1600, yaw: 90 }, { x: 1088, z: -2800, yaw: -90 },
  { x: -1088, z: -4000, yaw: 90 }, { x: 1088, z: -5200, yaw: -90 },
  { x: -1088, z: -6400, yaw: 90 }, { x: 1088, z: -7600, yaw: -90 },
];

type Cam = { x: number; z: number; yaw: number };
type V3 = [number, number, number];

// Narrow screens: shrink the projection 2D-wise (scale3d(k,k,1) after the camera) so exhibits fit.
const fitK = () => Math.min(1, innerWidth / 520);

function stops(): Cam[] {
  const w = innerWidth / fitK();
  const d = Math.max(140, Math.min(1000, (1000 * 900) / (w * 0.72) - 1000));
  const de = Math.max(200, Math.min(1600, (1000 * 1080) / (w * 0.8) - 1000));
  return [
    { x: 0, z: 400, yaw: 0 },
    ...EXHIBITS.map(e => ({ x: e.x < 0 ? -HALF + d : HALF - d, z: e.z, yaw: -e.yaw })),
    { x: 0, z: Z_BACK + de, yaw: 0 },
  ];
}

function drawHall(ctx: CanvasRenderingContext2D, w: number, h: number, c: Cam, k: number) {
  const a = (c.yaw * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a), cx = w / 2, cy = h / 2;
  const near = PERSP - 20;
  const toCam = ([x, y, z]: V3): V3 => {
    const px = x - c.x, pz = z - c.z;
    return [cos * px + sin * pz, y, -sin * px + cos * pz];
  };
  const proj = ([x, y, z]: V3) => { const s = (k * PERSP) / (PERSP - z); return [cx + x * s, cy + y * s]; };
  const cut = (p: V3, q: V3): V3 => { const t = (near - p[2]) / (q[2] - p[2]); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, near]; };

  const poly = (pts: V3[], fill: string) => {
    const cam = pts.map(toCam), out: V3[] = [];
    for (let i = 0; i < cam.length; i++) {
      const p = cam[i], q = cam[(i + 1) % cam.length], pin = p[2] < near, qin = q[2] < near;
      if (pin) out.push(p);
      if (pin !== qin) out.push(cut(p, q));
    }
    if (out.length < 3) return;
    ctx.fillStyle = fill; ctx.beginPath();
    out.forEach((p, i) => { const [x, y] = proj(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.fill();
  };
  const line = (p0: V3, p1: V3) => {
    let p = toCam(p0), q = toCam(p1);
    if (p[2] >= near && q[2] >= near) return;
    if (p[2] >= near) p = cut(p, q); else if (q[2] >= near) q = cut(p, q);
    const [x0, y0] = proj(p), [x1, y1] = proj(q);
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  };

  ctx.fillStyle = '#eeede9'; ctx.fillRect(0, 0, w, h);
  poly([[-HALF, FLOOR, Z_NEAR], [HALF, FLOOR, Z_NEAR], [HALF, FLOOR, Z_BACK], [-HALF, FLOOR, Z_BACK]], '#e3e2dd');
  poly([[-HALF, CEIL, Z_NEAR], [HALF, CEIL, Z_NEAR], [HALF, CEIL, Z_BACK], [-HALF, CEIL, Z_BACK]], '#f6f5f2');
  poly([[-HALF, CEIL, Z_BACK], [HALF, CEIL, Z_BACK], [HALF, FLOOR, Z_BACK], [-HALF, FLOOR, Z_BACK]], '#fbfbf9');
  // soft light pools on the walls behind each exhibit
  for (const e of EXHIBITS) {
    const x = e.x < 0 ? -HALF + 4 : HALF - 4;
    poly([[x, -330, e.z - 520], [x, -330, e.z + 520], [x, 230, e.z + 520], [x, 230, e.z - 520]], 'rgba(255,255,255,.6)');
  }

  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(18,20,18,.08)'; ctx.beginPath();
  for (let x = -HALF; x <= HALF; x += 200) line([x, FLOOR, Z_NEAR], [x, FLOOR, Z_BACK]);
  for (let z = Z_BACK; z <= Z_NEAR; z += 200) line([-HALF, FLOOR, z], [HALF, FLOOR, z]);
  for (let z = Z_BACK; z <= Z_NEAR; z += 600) { line([-HALF, CEIL, z], [-HALF, FLOOR, z]); line([HALF, CEIL, z], [HALF, FLOOR, z]); }
  line([-HALF, FLOOR - 50, Z_NEAR], [-HALF, FLOOR - 50, Z_BACK]); line([HALF, FLOOR - 50, Z_NEAR], [HALF, FLOOR - 50, Z_BACK]);
  ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath();
  for (let z = Z_BACK; z <= Z_NEAR; z += 600) line([-HALF * 0.6, CEIL, z], [HALF * 0.6, CEIL, z]);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232,97,42,.45)'; ctx.lineWidth = 2; ctx.beginPath();
  line([0, FLOOR, Z_NEAR], [0, FLOOR, Z_BACK]);
  ctx.stroke();
}

export default function Expo({ onOpen, onExit, paused }: { onOpen: (i: number) => void; onExit: () => void; paused: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const target = useRef(0); // integer stop the camera is heading to
  const kick = useRef<(far?: boolean) => void>(() => {});
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const [stop, setStop] = useState(0);
  // fly = walk the hall directly to the stop (bottom bar, Home/End); otherwise step along the path
  const go = (i: number, fly = false) => {
    const next = Math.max(0, Math.min(LAST, i));
    fly = fly || Math.abs(next - target.current) > 1;
    target.current = next;
    setStop(next);
    kick.current(fly);
  };

  useEffect(() => {
    const st = stage.current!, wd = world.current!, cv = canvas.current!;
    const ctx = cv.getContext('2d', { alpha: false })!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // p = continuous position along the hall (0..LAST); -0.6 = entrance dolly-in.
    let p = -0.6, v = 0, drag = 0, raf = 0, last = performance.now(), W = 0, H = 0;
    // walk-through flight: time-based tween along a curve from the current pose to the target stop
    let flight: { A: Cam; B: Cam; t0: number; dur: number; k: number } | null = null, lastYaw = 0;

    const camAt = (q: number): Cam => {
      const st8 = stops();
      if (q <= 0) return { ...st8[0], z: st8[0].z - q * 3000 };
      const i = Math.min(LAST - 1, Math.floor(q)), f = q - i, a = st8[i], b = st8[i + 1];
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, yaw: a.yaw + (b.yaw - a.yaw) * f };
    };

    const smooth = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2); // easeInOutCubic
    const angLerp = (a: number, b: number, t: number) => { const d = ((((b - a) % 360) + 540) % 360) - 180; return a + d * t; };
    // Cubic Bézier through the hall: leaves the current panel heading toward the hall centre and the
    // direction of travel, arrives at the target panel the same way. The camera looks along the path
    // mid-walk and turns to face the panels only at the ends.
    const flightCam = (): Cam => {
      const { A, B, k } = flight!, L = Math.abs(B.z - A.z), dir = Math.sign(B.z - A.z);
      const P = [[A.x, A.z], [A.x * 0.35, A.z + dir * L * 0.35], [B.x * 0.35, B.z - dir * L * 0.35], [B.x, B.z]];
      const u = 1 - k, b0 = u * u * u, b1 = 3 * u * u * k, b2 = 3 * u * k * k, b3 = k * k * k;
      const x = b0 * P[0][0] + b1 * P[1][0] + b2 * P[2][0] + b3 * P[3][0];
      const z = b0 * P[0][1] + b1 * P[1][1] + b2 * P[2][1] + b3 * P[3][1];
      const tx = 3 * (u * u * (P[1][0] - P[0][0]) + 2 * u * k * (P[2][0] - P[1][0]) + k * k * (P[3][0] - P[2][0]));
      const tz = 3 * (u * u * (P[1][1] - P[0][1]) + 2 * u * k * (P[2][1] - P[1][1]) + k * k * (P[3][1] - P[2][1]));
      const end = k < 0.5 ? A.yaw : B.yaw;
      const travel = Math.hypot(tx, tz) > 1 ? (Math.atan2(tx, -tz) * 180) / Math.PI : end; // yaw that looks along the path
      const w = smooth(k / 0.3) * (1 - smooth((k - 0.7) / 0.3));
      let yaw = angLerp(end, travel, w);
      yaw += Math.round((lastYaw - yaw) / 360) * 360; // stay continuous: never spin the long way round
      lastYaw = yaw;
      return { x, z, yaw };
    };
    const curCam = () => (flight ? flightCam() : camAt(p));

    const render = () => {
      const cam = curCam(), fk = fitK();
      wd.style.transform = `scale3d(${fk},${fk},1) rotateY(${cam.yaw.toFixed(3)}deg) translate3d(${(-cam.x).toFixed(2)}px,0,${(-cam.z).toFixed(2)}px)`;
      drawHall(ctx, W, H, cam, fk);
      intro.current!.style.opacity = Math.max(0, 1 - Math.abs(cam.z - stops()[0].z) / 650 - Math.abs(cam.x) / 400).toFixed(3);
    };

    // Critically damped spring: smooth ease-in/out, no overshoot, ~0.9s per move.
    const OMEGA = 6.5;
    const frame = (now: number) => {
      if (flight) {
        flight.k = reduce ? 1 : ease(Math.min(1, (now - flight.t0) / flight.dur));
        last = now;
        render();
        if (flight.k >= 1) { flight = null; p = target.current; v = 0; render(); raf = 0; return; }
        raf = requestAnimationFrame(frame);
        return;
      }
      const goal = target.current + drag;
      if (reduce) { p = goal; v = 0; }
      else {
        let dt = Math.min(0.1, (now - last) / 1000);
        while (dt > 0) {
          const h = Math.min(dt, 1 / 120);
          v += (OMEGA * OMEGA * (goal - p) - 2 * OMEGA * v) * h;
          p += v * h; dt -= h;
        }
      }
      last = now;
      render();
      const settled = Math.abs(goal - p) < 0.0005 && Math.abs(v) < 0.0005;
      if (settled) { p = goal; render(); }
      raf = settled ? 0 : requestAnimationFrame(frame); // idle = zero work
    };
    kick.current = (fly = false) => {
      if (fly || flight) { // new flight, or retarget one already in progress from where the camera is now
        const A = curCam(), B = camAt(target.current);
        lastYaw = A.yaw;
        const dist = Math.hypot(B.x - A.x, B.z - A.z);
        flight = { A, B, t0: performance.now(), dur: Math.min(3200, 900 + dist / 4.5), k: 0 };
        if (dist < 1 && Math.abs(B.yaw - A.yaw) < 0.5) flight = null;
      }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = innerWidth; H = innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      render();
    };

    // Wheel / trackpad: one gesture = one exhibit (see wheelStepper.ts).
    const wheelStep = createWheelStepper();
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (pausedRef.current) return;
      const dir = wheelStep(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, e.timeStamp);
      if (dir) go(target.current + dir);
    };

    // Touch: the hall follows the finger a little; release past ~50px steps one exhibit.
    let sx = 0, sy = 0, dist = 0;
    const onTS = (e: TouchEvent) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; dist = 0; };
    const onTM = (e: TouchEvent) => {
      if (pausedRef.current) return;
      e.preventDefault();
      const t = e.touches[0];
      dist = sy - t.clientY + (sx - t.clientX);
      drag = Math.max(-0.35, Math.min(0.35, dist / 700));
      kick.current();
    };
    const onTE = () => {
      drag = 0;
      if (Math.abs(dist) > 50) go(target.current + Math.sign(dist)); else kick.current();
      dist = 0;
    };

    const onKey = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      const cur = target.current;
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(cur + 1); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
      else if (e.key === 'Home') go(0, true);
      else if (e.key === 'End') go(LAST, true);
      else if (e.key === 'Enter' && cur >= 1 && cur <= 4) onOpen(cur - 1);
      else if (e.key === 'Escape') onExit();
    };
    st.addEventListener('wheel', onWheel, { passive: false });
    st.addEventListener('touchstart', onTS, { passive: true });
    st.addEventListener('touchmove', onTM, { passive: false });
    st.addEventListener('touchend', onTE);
    st.addEventListener('touchcancel', onTE);
    addEventListener('keydown', onKey);
    addEventListener('resize', resize);
    resize();
    kick.current();
    return () => {
      cancelAnimationFrame(raf);
      st.removeEventListener('wheel', onWheel); st.removeEventListener('touchstart', onTS); st.removeEventListener('touchmove', onTM);
      st.removeEventListener('touchend', onTE); st.removeEventListener('touchcancel', onTE);
      removeEventListener('keydown', onKey); removeEventListener('resize', resize);
    };
  }, [onOpen, onExit]);

  const ex = (i: number) => {
    const e = EXHIBITS[i];
    return { transform: `translate3d(${e.x}px,-40px,${e.z}px) rotateY(${e.yaw}deg)`, pointerEvents: stop === i + 1 ? 'auto' as const : 'none' as const };
  };

  return (
    <div className="expo" role="dialog" aria-label="Exhibition mode">
      <canvas ref={canvas} className="expo-hall" aria-hidden="true" />
      <div ref={stage} className="expo-stage">
        <div ref={world} className="expo-world">
          {PROJECTS.map((p, i) => (
            <button key={p.code} className="exhibit exhibit-project" style={ex(i)} onClick={() => onOpen(i)} tabIndex={stop === i + 1 ? 0 : -1}>
              <Ph label={p.card.ph} img={p.card.img} />
              <div className="col gap14 jc">
                <span className="kicker">{p.expo.tag}</span>
                <span className="exhibit-title">{p.title}</span>
                <span className="exhibit-text">{p.expo.blurb}</span>
                <span className="pill dark sm">Inspect exhibit →</span>
              </div>
            </button>
          ))}
          <div className="exhibit exhibit-panel" style={ex(4)}>
            <div className="row-between"><span className="exhibit-title">Experience</span><span className="kicker">EXHIBIT 05 · LOG</span></div>
            <div className="log compact">
              {EXPERIENCE.map(x => (
                <div key={x.org + x.when} className="log-row">
                  <span className="mono muted sm">{x.when}</span>
                  <div><div className="b">{x.role}</div><div className="muted">{x.org}</div></div>
                  <span className="body">{x.what}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="exhibit exhibit-panel" style={ex(5)}>
            <div className="row-between"><span className="exhibit-title">Skills & education</span><span className="kicker">EXHIBIT 06 · TOOLKIT</span></div>
            {SKILLS.map(g => (
              <div key={g.group} className="col gap8">
                <span className="mono muted sm">{g.group}</span>
                <Chips items={g.items} />
              </div>
            ))}
            <div className="row-between edu">
              <div><div className="b">University of Waterloo</div><div className="muted">Honours Mechatronics Engineering, BASc Co-op · 2025–2030</div></div>
              <span className="gpa">3.7 GPA</span>
            </div>
          </div>
          <div className="exhibit exhibit-end" style={{ transform: `translate3d(0,-50px,${Z_BACK + 10}px)`, pointerEvents: stop === LAST ? 'auto' : 'none' }}>
            <span className="kicker">END OF EXHIBITION</span>
            <span className="end-title">Let's build<br />something that moves.</span>
            <div className="row gap10 nowrap mono">
              <a className="pill dark" href={`mailto:${LINKS.email}`}>{LINKS.email}</a>
              <a className="pill light" href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
              <a className="pill light" href={LINKS.github} target="_blank" rel="noreferrer">GitHub ↗</a>
            </div>
          </div>
        </div>
      </div>

      <div ref={intro} className="expo-intro">
        <span className="kicker">MECHATRONICS ENG · UNIVERSITY OF WATERLOO</span>
        <span className="expo-name">Shivam Khatri<span className="accent">.</span></span>
        <span className="lead">Firmware and hardware for robots. Currently Firmware Engineer at WATonomous.</span>
        <span className="mono muted">Scroll, swipe or use ← → to walk the hall</span>
      </div>

      <div className="expo-badge"><div className="logo">SK</div><span className="mono tag">EXPO MODE</span></div>
      <nav className="expo-stops" aria-label="Exhibits">
        {STOP_LABELS.map((l, i) => (
          <button key={l} className={i === stop ? 'on' : ''} onClick={() => go(i, true)}>{l}</button>
        ))}
      </nav>
    </div>
  );
}
