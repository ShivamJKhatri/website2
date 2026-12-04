export type Project = {
  code: string; title: string; org: string; date: string; role: string;
  card: { meta: string; blurb: string; ph: string; img?: string };
  expo: { tag: string; blurb: string };
  tagline: string; hero: string; heroImg?: string;
  metrics: { v: string; l: string }[];
  problem: string; approach: string; result: string;
  specs: { k: string; v: string }[];
  arch: { t: string; s: string }[];
  highlights: string[];
  gallery: { ph: string; c: string; img?: string }[];
  stack: string[];
};

// Drop real photos into /public and set `img` / `heroImg` (e.g. '/stabiliknee.jpg'); placeholders show until then.
export const PROJECTS: Project[] = [
  {
    code: 'P—01', title: 'StabiliKnee', org: 'MakeUofT 2026', date: 'Feb 2026', role: 'Firmware + sensing',
    card: { meta: 'MakeUofT · 3rd', blurb: 'Predictive knee orthosis: IMU motion sensing and servo correction in under 300 ms. −70% simulated dislocations.', ph: 'photo · knee brace prototype' },
    expo: { tag: 'EXHIBIT 01 · FEB 2026', blurb: 'Predictive knee orthosis. IMU detection, servo correction in <300 ms. 3rd at MakeUofT.' },
    tagline: 'A predictive knee orthosis that reads joint motion through an IMU and triggers a corrective servo before the patella dislocates.',
    hero: 'hero photo · StabiliKnee brace worn on leg, IMU visible',
    metrics: [{ v: '−70%', l: 'simulated patella dislocations' }, { v: '<300ms', l: 'detection to actuation' }, { v: '3rd', l: 'place at MakeUofT, Canada’s largest hardware hackathon' }, { v: '15 yr', l: 'old IMU brought up with no breakout board' }],
    problem: 'Patella dislocations happen in a fraction of a second. A passive brace can’t tell the difference between normal motion and a dangerous twist, so it either restricts everything or protects nothing.',
    approach: 'Read knee kinematics from an IMU over I2C, run a threshold detection algorithm on the Arduino in a tight loop, and drive a servo for closed-loop correction only when motion crosses into the danger envelope.',
    result: 'Dangerous movements are flagged within 300 ms and corrected, reducing simulated dislocations by 70%. The build placed 3rd at MakeUofT.',
    specs: [{ k: 'Controller', v: 'Arduino (C++)' }, { k: 'Sensing', v: 'IMU over I2C' }, { k: 'Actuation', v: 'Servo, closed-loop' }, { k: 'Algorithm', v: 'Kinematic thresholding' }, { k: 'Latency', v: '< 300 ms' }, { k: 'Context', v: 'Hackathon build' }],
    arch: [{ t: 'IMU', s: 'accel + gyro' }, { t: 'I2C bus', s: 'bare-pin mapped' }, { t: 'Threshold detector', s: 'kinematic envelope' }, { t: 'Servo driver', s: 'corrective torque' }, { t: 'Knee brace', s: 'stabilized joint' }],
    highlights: ['Brought up a 15-year-old IMU with no breakout board by mapping its bare pins and wiring it directly onto the I2C bus.', 'Wrote low-latency Arduino C++ firmware implementing a kinematic threshold detector that flags dangerous knee motion within 300 ms.', 'Closed the loop from detection to servo actuation so the brace only intervenes when needed.'],
    gallery: [{ ph: 'photo · full brace assembly', c: 'Final prototype' }, { ph: 'photo · IMU bare-pin wiring', c: 'Sensor bring-up' }, { ph: 'screenshot · serial plot of joint angle', c: 'Threshold tuning' }, { ph: 'photo · team at MakeUofT demo', c: 'Judging' }],
    stack: ['C++', 'Arduino', 'I2C', 'IMU', 'Servo control', 'Embedded systems'],
  },
  {
    code: 'P—02', title: 'PokerBot', org: 'Personal project', date: 'Sept – Dec 2025', role: 'Mechanical + firmware',
    card: { meta: 'Mechanism + firmware', blurb: 'Autonomous card dealer for up to 7 players. Indexer + flywheel shooter, ±2 cm placement, 95% single-card reliability.', ph: 'photo · PokerBot dealing' },
    expo: { tag: 'EXHIBIT 02 · FALL 2025', blurb: 'Autonomous dealer for 7 players. ±2 cm at 20 cm, 95% single-card feeds over 50 games.' },
    tagline: 'An autonomous poker dealer that indexes single cards off a deck and fires them to up to seven seats with a flywheel shooter.',
    hero: 'hero photo · PokerBot on table, cards mid-flight',
    metrics: [{ v: '7', l: 'players supported' }, { v: '±2cm', l: 'placement accuracy at 20 cm' }, { v: '95%', l: 'single-card dispense reliability' }, { v: '50', l: 'full-game validation tests' }],
    problem: 'Dealing by machine means separating exactly one card from a deck every time and landing it accurately in front of the right player.',
    approach: 'Designed an indexer and flywheel shooter in SolidWorks, integrated four sensors, and wrote C++ firmware that combines mechanical actuation with real-time control logic.',
    result: 'Across 50 full-game tests the robot dispensed single cards 95% of the time with ±2 cm placement at 20 cm. A reversal mechanism removed multi-card feeds.',
    specs: [{ k: 'Players', v: 'Up to 7' }, { k: 'Firmware', v: 'Embedded C++' }, { k: 'Sensors', v: '4 types integrated' }, { k: 'Mechanism', v: 'Indexer + flywheel' }, { k: 'Accuracy', v: '±2 cm @ 20 cm' }, { k: 'CAD', v: 'SolidWorks' }],
    arch: [{ t: 'Sensors ×4', s: 'card + position' }, { t: 'C++ control loop', s: 'real-time logic' }, { t: 'Indexer', s: 'single-card feed' }, { t: 'Reversal', s: 'pulls trailing cards' }, { t: 'Flywheel', s: 'shoots to seat' }],
    highlights: ['Designed and validated an indexer + flywheel shooter in SolidWorks, reaching ±2 cm placement at 20 cm range.', 'Eliminated multi-card feeds with an indexer reversal mechanism that pulls trailing cards back into the deck.', 'Integrated four sensors into embedded C++ firmware coordinating mechanical actuation and real-time control.'],
    gallery: [{ ph: 'render · SolidWorks assembly', c: 'CAD' }, { ph: 'photo · indexer + flywheel close-up', c: 'Shooter mechanism' }, { ph: 'photo · electronics bay', c: 'Sensor wiring' }, { ph: 'video still · dealing to 7 seats', c: 'Full-game test' }],
    stack: ['C++', 'SolidWorks', 'Sensor integration', 'Motor control', 'Mechanism design'],
  },
  {
    code: 'P—03', title: 'Lidar Nav Stack', org: 'WATonomous', date: 'Sept 2026 – Present', role: 'Firmware Engineer',
    card: { meta: 'WATonomous', blurb: 'ROS 2 / C++ from lidar to motor commands. 95% of goals collision-free, 63% fewer forgotten obstacles.', ph: 'capture · RViz occupancy grid' },
    expo: { tag: 'EXHIBIT 03 · WATONOMOUS', blurb: 'ROS 2 / C++, lidar to motors. 95% of goals collision-free, 40k-cell occupancy grid.' },
    tagline: 'A ROS 2 / C++ navigation stack that turns raw 2D lidar into an occupancy map and drives the robot to its goals without collisions.',
    hero: 'hero capture · RViz occupancy grid with planned path',
    metrics: [{ v: '95%', l: 'navigation goals reached collision-free' }, { v: '−63%', l: 'obstacles forgotten mid-drive' }, { v: '40,000', l: 'grid cells generated per scan' }, { v: '1', l: 'pipeline, lidar to motor commands' }],
    problem: 'A lidar only sees what is in front of it right now. When an obstacle drops out of view, a naive map forgets it and the planner drives back into it.',
    approach: 'Built lidar perception that converts each 2D scan into a 40,000-cell occupancy grid with graded safety margins, then a persistent map layer that retains obstacles after they leave the sensor’s field of view.',
    result: '95% of navigation goals reached collision-free, and 63% fewer obstacles forgotten mid-drive.',
    specs: [{ k: 'Middleware', v: 'ROS 2' }, { k: 'Language', v: 'C++' }, { k: 'Sensor', v: '2D lidar' }, { k: 'Grid size', v: '40,000 cells' }, { k: 'Safety', v: 'Graded inflation margins' }, { k: 'Env', v: 'Linux · Docker' }],
    arch: [{ t: '2D Lidar', s: 'raw scans' }, { t: 'Costmap', s: '40k cells, graded' }, { t: 'Persistent map', s: 'retains obstacles' }, { t: 'Planner', s: 'goal → path' }, { t: 'Controller', s: 'motor commands' }],
    highlights: ['Turned each 2D scan into a 40,000-cell occupancy grid with graded obstacle safety margins.', 'Added an occupancy map that keeps obstacles after they leave lidar view, cutting forgotten obstacles by 63%.', 'Connected perception through planning to motor commands in ROS 2 / C++, reaching 95% of goals collision-free.'],
    gallery: [{ ph: 'screenshot · raw scan vs. grid', c: 'Perception' }, { ph: 'screenshot · persistent map over time', c: 'Memory layer' }, { ph: 'photo · robot platform', c: 'Test vehicle' }, { ph: 'diagram · ROS 2 node graph', c: 'rqt_graph' }],
    stack: ['ROS 2', 'C++', 'Lidar', 'Occupancy grids', 'Linux', 'Docker'],
  },
  {
    code: 'P—04', title: 'VESC Dashboard', org: 'Electrium Mobility', date: 'Sept 2025 – Jan 2026', role: 'Firmware Engineer',
    card: { meta: 'Electrium Mobility', blurb: 'ESP32 ↔ VESC over UART with a live TFT telemetry dashboard. 10+ motor params, 20% fewer SPI writes.', ph: 'photo · TFT dashboard' },
    expo: { tag: 'EXHIBIT 04 · ELECTRIUM', blurb: 'ESP32 ↔ VESC over UART, live TFT telemetry. 10+ motor params, −20% SPI writes.' },
    tagline: 'ESP32 firmware that commands a VESC motor controller over UART and renders live ride telemetry to a TFT display.',
    hero: 'hero photo · dashboard mounted on vehicle, screen on',
    metrics: [{ v: '10+', l: 'motor parameters controllable' }, { v: '5+', l: 'live telemetry readouts' }, { v: '−20%', l: 'SPI bus writes' }, { v: '0', l: 'SD cards: bitmaps in flash' }],
    problem: 'Riders need speed, voltage and battery level at a glance, and the team needed to tune motor parameters without a laptop. Redrawing the full screen every frame wasted SPI bandwidth.',
    approach: 'Wrote a UART integration layer between an ESP32 and the VESC, built a TFT dashboard, and added dirty-flag state detection so only changed elements are redrawn.',
    result: '10+ motor parameters controllable, 5+ live readouts, 20% fewer SPI writes, and dashboard images stored as RGB565 bitmaps in flash.',
    specs: [{ k: 'MCU', v: 'ESP32' }, { k: 'Motor ctrl', v: 'VESC' }, { k: 'Link', v: 'UART' }, { k: 'Display', v: 'TFT over SPI' }, { k: 'Assets', v: 'RGB565 in PROGMEM' }, { k: 'Render', v: 'Dirty-flag redraw' }],
    arch: [{ t: 'VESC', s: 'motor controller' }, { t: 'UART layer', s: '10+ params' }, { t: 'ESP32', s: 'state + logic' }, { t: 'Dirty-flag render', s: 'changed only' }, { t: 'TFT display', s: 'SPI' }],
    highlights: ['Developed a UART integration layer between ESP32 and VESC, enabling control of 10+ motor parameters.', 'Cut SPI bus writes by 20% with dirty-flag state detection that redraws elements only on telemetry change.', 'Stored dashboard images as RGB565 bitmaps in ESP32 flash (PROGMEM), removing the need for an SD card.'],
    gallery: [{ ph: 'photo · dashboard UI close-up', c: 'TFT display' }, { ph: 'photo · ESP32 + VESC wiring', c: 'Hardware' }, { ph: 'screenshot · UART packet log', c: 'Protocol debug' }, { ph: 'photo · vehicle on test ride', c: 'Field test' }],
    stack: ['ESP32', 'C++', 'UART', 'SPI', 'VESC', 'PROGMEM'],
  },
];

export const EXPERIENCE = [
  { when: 'SEPT 2026 — NOW', role: 'Firmware Engineer', org: 'WATonomous', what: 'FOC firmware for humanoid joint actuators on STM32. ROS 2 lidar navigation stack.' },
  { when: 'MAY 2026 — NOW', role: 'Engineering Intern', org: 'Yama Vans', what: '20+ production wire harnesses. Python tools saving 25+ hrs/month.' },
  { when: 'SEPT 2025 — JAN 2026', role: 'Firmware Engineer', org: 'Electrium Mobility', what: 'ESP32 ↔ VESC UART layer and real-time TFT telemetry dashboard.' },
  { when: '2022 — 2025', role: 'Lead Engineer', org: 'VEX Robotics', what: 'PID motion algorithms (+14% scoring). 4 Design Awards, 4th in Alberta.' },
];

export const SKILLS: { group: string; items: string[] }[] = [
  { group: 'EMBEDDED', items: ['STM32', 'ESP32', 'Arduino', 'UART · SPI · I2C', 'Motor control', 'PID', 'IMU sensing'] },
  { group: 'SOFTWARE', items: ['C', 'C++', 'Python', 'VHDL', 'ROS 2', 'Linux', 'Docker', 'Git'] },
  { group: 'HARDWARE & CAD', items: ['Altium · Certified', 'PCB design', 'Wire harnessing', 'SolidWorks', 'Fusion 360', 'AutoCAD'] },
];

export const LINKS = {
  email: 's25khatr@uwaterloo.ca',
  linkedin: 'https://linkedin.com/in/khatri-shivam',
  github: 'https://github.com/ShivamJKhatri',
  resume: '/resume.pdf',
};

export const pad2 = (i: number) => String(i + 1).padStart(2, '0');
