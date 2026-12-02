// The rival field: five drivers who brake for the hairpin, defend a lane,
// and rubber-band gently so the pack stays close for all three laps.

import { sampleAtDistance } from '../track/island-circuit.js';

function angleWrap(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

// Rubber-banding: a rival far behind the player finds pace, one far ahead
// eases off — the field compresses without ever teleporting.
export function rubberBandFactor(rival, player) {
  const gap = player.progress - rival.progress;
  return Math.max(0.9, Math.min(1.13, 1 + gap / 2600));
}

export function rivalControls(circuit, rival, player, raceTime) {
  const speed = Math.hypot(rival.vx, rival.vy);
  // Lane choice drifts slowly; rivals also dodge a car directly ahead.
  rival.laneTarget = Math.sin(raceTime * 0.35 + rival.wobbleSeed) * 17;
  const ahead = sampleAtDistance(circuit, rival.progress + 46 + speed * 0.32);
  const tx = ahead.x + -ahead.ty * rival.laneTarget;
  const ty = ahead.y + ahead.tx * rival.laneTarget;
  const desired = Math.atan2(ty - rival.y, tx - rival.x);
  const steer = Math.max(-1, Math.min(1, angleWrap(desired - rival.heading) * 2.6));

  // Brake to the tightest speed limit in the next stretch of road.
  let limit = 338;
  for (const look of [30, 80, 140, 210]) {
    limit = Math.min(limit, sampleAtDistance(circuit, rival.progress + look).speedLimit + look * 0.55);
  }
  limit *= rival.skill * rubberBandFactor(rival, player);
  if (rival.offTrack) limit = Math.min(limit, 150);

  return {
    steer,
    throttle: speed < limit - 6 ? 1 : 0,
    brake: speed > limit + 26 ? 1 : 0,
    handbrake: Math.abs(steer) > 0.92 && speed > 215,
  };
}

// Player autopilot, used only by the deterministic screenshot scenes so the
// hero car holds a racing line while the frame is captured.
export function autopilotControls(circuit, car, player, raceTime) {
  return rivalControls(circuit, car, player, raceTime);
}
