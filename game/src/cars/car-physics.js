// Arcade car physics with a real drift model: velocity splits into forward
// and lateral parts, grip kills the lateral part, and the handbrake loosens
// that grip so corners can be taken sideways at a cost in speed.

export const CAR_STYLES = [
  { name: 'YOU', body: '#e63946', trim: '#fff3d6', shape: 'wedge' },
  { name: 'MIRA', body: '#ffb703', trim: '#263238', shape: 'buggy' },
  { name: 'SOL', body: '#2a9d8f', trim: '#f1faee', shape: 'coupe' },
  { name: 'VESK', body: '#4361ee', trim: '#caf0f8', shape: 'roadster' },
  { name: 'PINA', body: '#9b5de5', trim: '#ffe5ec', shape: 'hatch' },
  { name: 'ORO', body: '#f4f1de', trim: '#e07a5f', shape: 'pickup' },
];

export function createCar(styleIndex, isPlayer) {
  return {
    style: CAR_STYLES[styleIndex], isPlayer,
    x: 0, y: 0, vx: 0, vy: 0, heading: 0,
    sampleIndex: 0, progress: 0, lap: 1, finished: false, finishTime: 0,
    driftAmount: 0, offTrack: false, scrape: 0, braking: false, drafting: false, boost: 0,
    skill: 0.955 + styleIndex * 0.009,
    lane: 0, laneTarget: 0, wobbleSeed: styleIndex * 1.7 + 0.6,
  };
}

export function carSpeedKmh(car) {
  return Math.round(Math.hypot(car.vx, car.vy) * 0.64);
}

export function stepCarPhysics(car, controls, dt) {
  const speed = Math.hypot(car.vx, car.vy);
  const fx = Math.cos(car.heading), fy = Math.sin(car.heading);
  const forwardSpeed = car.vx * fx + car.vy * fy;

  // Steering bites harder at racing speed, barely at a crawl.
  const steerAuthority = Math.min(1, Math.abs(forwardSpeed) / 130);
  const driftBoost = controls.handbrake && speed > 90 ? 1.55 : 1;
  car.heading += controls.steer * 2.55 * steerAuthority * driftBoost * dt * (forwardSpeed < -4 ? -1 : 1);

  const nfx = Math.cos(car.heading), nfy = Math.sin(car.heading);
  let fwd = car.vx * nfx + car.vy * nfy;
  let lat = car.vx * -nfy + car.vy * nfx;

  // An ember boost pad lifts the ceiling and shoves the car forward:
  // the surge is spent in about a second, so it must be aimed.
  car.boost = Math.max(0, (car.boost || 0) - dt);
  const boosting = car.boost > 0 && !car.offTrack;
  const topSpeed = car.offTrack ? 150 : boosting ? 392 : 338;
  if (boosting) fwd += 340 * dt * Math.max(0, 1 - fwd / (topSpeed + 40));
  if (controls.throttle > 0) fwd += 265 * controls.throttle * dt * Math.max(0, 1 - fwd / (topSpeed + 60));
  car.braking = controls.brake > 0 && fwd > 12;
  if (controls.brake > 0) {
    if (fwd > 12) fwd -= 510 * controls.brake * dt;       // braking early wins corners
    else fwd = Math.max(-95, fwd - 150 * controls.brake * dt); // reverse
  }
  if (controls.handbrake) fwd -= fwd * 0.85 * dt;

  // Grip: lateral velocity decays fast on tarmac, slowly while drifting,
  // and grass both drags and slides.
  const grip = controls.handbrake ? 2.1 : car.offTrack ? 3.4 : 9.5;
  lat *= Math.exp(-grip * dt);
  fwd *= Math.exp(-(car.offTrack ? 0.55 : 0.12) * dt);
  if (!controls.throttle && !controls.brake) fwd *= Math.exp(-0.35 * dt);
  fwd = Math.min(fwd, topSpeed + 26);

  car.vx = nfx * fwd + -nfy * lat;
  car.vy = nfy * fwd + nfx * lat;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.driftAmount = Math.min(1, Math.abs(lat) / 150);
  car.scrape = Math.max(0, car.scrape - dt * 2.2);
}

// Slipstream: tucked in behind another car on a straight, the tow pulls
// you up to its bumper — the field stays close and passes get set up.
export function applySlipstream(cars, dt) {
  for (const car of cars) {
    car.drafting = false;
    const speed = Math.hypot(car.vx, car.vy);
    if (speed < 170 || car.offTrack) continue;
    const fx = Math.cos(car.heading), fy = Math.sin(car.heading);
    for (const other of cars) {
      if (other === car) continue;
      const dx = other.x - car.x, dy = other.y - car.y;
      const ahead = dx * fx + dy * fy;
      const side = Math.abs(dx * -fy + dy * fx);
      if (ahead > 34 && ahead < 118 && side < 20) {
        car.drafting = true;
        car.vx += fx * 150 * dt;
        car.vy += fy * 150 * dt;
        break;
      }
    }
  }
}

// Soft circle collisions: rivals shove, spark, and lose a little speed
// instead of ghosting through each other.
export function collideField(cars) {
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j];
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy), min = 30;
    if (d > 0.01 && d < min) {
      const push = (min - d) / 2, ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push;
      b.x += ux * push; b.y += uy * push;
      const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
      if (rel < 0) {
        a.vx += ux * rel * 0.55; a.vy += uy * rel * 0.55;
        b.vx -= ux * rel * 0.55; b.vy -= uy * rel * 0.55;
        a.scrape = b.scrape = 1;
      }
    }
  }
}
