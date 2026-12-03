// The Ember Isle circuit: one memorable loop — lagoon straight, lighthouse
// sweep, ember hairpin, palm esses — sampled into a centreline every other
// system (physics, rivals, laps, minimap) measures itself against.

export const WORLD = { width: 1280, height: 800 };
export const TRACK_WIDTH = 80;

// Control points, clockwise from the start/finish line on the south straight.
const CONTROL_POINTS = [
  [430, 668], [660, 678], [855, 652], [1015, 588], [1100, 472],
  [1062, 358], [935, 298], [905, 188], [762, 118], [592, 150],
  [472, 104], [322, 140], [212, 242], [262, 362], [178, 472],
  [228, 602], [332, 662],
];

export const CORNER_NAMES = [
  { label: 'LAGOON STRAIGHT', x: 650, y: 742 },
  { label: 'LIGHTHOUSE BEND', x: 1092, y: 402 },
  { label: 'EMBER HAIRPIN', x: 688, y: 66 },
  { label: 'PALM ESSES', x: 196, y: 330 },
];

// Braking zones as fractions of a lap: the two corners where braking
// early, not late, is what gains time. Countdown boards count down to
// each apex so the braking point is learnable, lap after lap.
export const BRAKE_ZONES = [
  { at: 0.5, name: 'EMBER HAIRPIN' },
  { at: 0.8, name: 'PALM ESSES' },
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildIslandCircuit(samplesPerSpan = 36) {
  const pts = [];
  const n = CONTROL_POINTS.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n], p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n], p3 = CONTROL_POINTS[(i + 2) % n];
    for (let s = 0; s < samplesPerSpan; s++) pts.push(catmullRom(p0, p1, p2, p3, s / samplesPerSpan));
  }
  const samples = pts.map(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    const [px, py] = pts[(i - 1 + pts.length) % pts.length];
    const dx = nx - px, dy = ny - py, len = Math.hypot(dx, dy) || 1;
    return { x, y, tx: dx / len, ty: dy / len, dist: 0, speedLimit: 330 };
  });
  let total = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i], b = samples[(i + 1) % samples.length];
    a.dist = total;
    total += Math.hypot(b.x - a.x, b.y - a.y);
  }
  // Corner speed limits from heading change: hairpins demand real braking,
  // the lagoon straight lets everyone run flat out.
  const W = 16;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[(i - W + samples.length) % samples.length];
    const b = samples[(i + W) % samples.length];
    let turn = Math.abs(Math.atan2(b.ty, b.tx) - Math.atan2(a.ty, a.tx));
    if (turn > Math.PI) turn = 2 * Math.PI - turn;
    samples[i].speedLimit = Math.max(118, Math.min(335, 340 - turn * 330));
  }
  // Smooth the limits so a corner reads as one braking zone with one
  // apex speed, not a flicker of fast/slow samples the field lurches at.
  const raw = samples.map((s) => s.speedLimit);
  for (let i = 0; i < samples.length; i++) {
    let sum = 0;
    for (let k = -14; k <= 14; k++) sum += raw[(i + k + samples.length) % samples.length];
    samples[i].speedLimit = Math.max(122, Math.min(335, sum / 29));
  }
  return { samples, length: total, width: TRACK_WIDTH };
}

export function sampleAtDistance(circuit, dist) {
  const L = circuit.length;
  const d = ((dist % L) + L) % L;
  const s = circuit.samples;
  let lo = 0, hi = s.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (s[mid].dist <= d) lo = mid + 1; else hi = mid; }
  const i = (lo - 1 + s.length) % s.length;
  const a = s[i], b = s[(i + 1) % s.length];
  const seg = ((b.dist - a.dist) + L) % L || 1;
  const t = Math.min(1, Math.max(0, (d - a.dist) / seg));
  return {
    x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t,
    tx: a.tx, ty: a.ty, index: i, speedLimit: a.speedLimit,
  };
}

// Nearest centreline sample near a car's last known index (cheap + stable),
// returning signed lateral offset so off-track and kerb logic can read it.
export function locateOnCircuit(circuit, car) {
  const s = circuit.samples, n = s.length;
  let best = car.sampleIndex || 0, bestD = Infinity;
  for (let k = -46; k <= 46; k++) {
    const i = ((car.sampleIndex || 0) + k + n) % n;
    const dx = car.x - s[i].x, dy = car.y - s[i].y, d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  const c = s[best];
  const lateral = (car.x - c.x) * -c.ty + (car.y - c.y) * c.tx;
  return { index: best, dist: c.dist, lateral, offTrack: Math.abs(lateral) > circuit.width / 2 - 4 };
}
