// Ember boost pads: glowing chevron strips laid on the exits of the
// island's four signature corners. Roll over one on the racing line and
// the car surges for a second — the reward for a clean exit, and the
// overtaking tool that breaks a slipstream stalemate on the straights.
// Pads sit where a brave line already points, never on an apex, so
// taking one is a choice: dive for the pad or defend the inside.

import { sampleAtDistance } from '../track/island-circuit.js';

// Lap fractions: Lagoon Straight, Lighthouse Bend exit, Ember Hairpin
// exit and Palm Esses exit.
export const BOOST_PAD_FRACTIONS = [0.055, 0.38, 0.6, 0.88];
const PAD_HALF_LENGTH = 30; // along-track reach, in world units
const PAD_HALF_WIDTH = 27; // lateral reach: most of the road, not the kerb
export const BOOST_SECONDS = 1.15;

export function boostPadSpots(circuit) {
  return BOOST_PAD_FRACTIONS.map((fraction) => {
    const spot = sampleAtDistance(circuit, circuit.length * fraction);
    return { ...spot, fraction, dist: circuit.length * fraction };
  });
}

// Any car (player or rival) crossing a pad on-track gets the surge.
// Rivals use them too, so the pack keeps trading places on the exits.
export function applyBoostPads(circuit, cars) {
  const pads = boostPadSpots(circuit);
  for (const car of cars) {
    if (car.offTrack || car.boost > 0.25) continue;
    const speed = Math.hypot(car.vx, car.vy);
    if (speed < 120) continue;
    const lapDist = ((car.progress % circuit.length) + circuit.length) % circuit.length;
    for (const pad of pads) {
      let along = lapDist - pad.dist;
      if (along > circuit.length / 2) along -= circuit.length;
      if (along < -circuit.length / 2) along += circuit.length;
      const lateral = (car.x - pad.x) * -pad.ty + (car.y - pad.y) * pad.tx;
      if (Math.abs(along) < PAD_HALF_LENGTH && Math.abs(lateral) < PAD_HALF_WIDTH) {
        car.boost = BOOST_SECONDS;
        break;
      }
    }
  }
}

// Pulsing amber chevrons with a dark BOOST plate, drawn on the asphalt
// so the fast exit reads from the cover screenshot alone.
export function drawBoostPads(ctx, circuit, time) {
  const pulse = 0.72 + 0.28 * Math.sin(time * 6);
  for (const pad of boostPadSpots(circuit)) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.rotate(Math.atan2(pad.ty, pad.tx));
    ctx.fillStyle = `rgba(230,81,0,${0.62 * pulse + 0.2})`;
    ctx.beginPath(); ctx.roundRect(-34, -30, 68, 60, 10); ctx.fill();
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-34, -30, 68, 60, 10); ctx.stroke();
    ctx.strokeStyle = `rgba(255,235,59,${0.75 + 0.25 * pulse})`;
    ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const off of [-20, 0, 20]) {
      ctx.beginPath();
      ctx.moveTo(off - 9, -19); ctx.lineTo(off + 8, 0); ctx.lineTo(off - 9, 19);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(16,42,56,0.88)';
    ctx.beginPath(); ctx.roundRect(-30, 34, 60, 20, 9); ctx.fill();
    ctx.fillStyle = '#ffd54f'; ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BOOST', 0, 49);
    ctx.restore();
  }
}
