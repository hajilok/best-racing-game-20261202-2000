// Deterministic screenshot scenes (?shot=cover|drift|field|finish): each one
// drops the field into a rich live moment — pack racing at the finish line,
// a smoky hairpin drift, the start grid under the lights, the chequered flag.

import { placeAtProgress, placeOnGrid } from './laps-and-finish.js';
import { burstConfetti } from '../render/cars-and-effects.js';
import { sampleAtDistance } from '../track/island-circuit.js';

function seedSkidArc(effects, circuit, fromProgress, toProgress, lane) {
  for (let d = fromProgress; d < toProgress; d += 7) {
    const s = sampleAtDistance(circuit, d);
    const wobble = Math.sin(d * 0.05) * 5;
    effects.skids.push({ x: s.x + -s.ty * (lane + wobble), y: s.y + s.tx * (lane + wobble), a: 0.5 });
    effects.skids.push({ x: s.x + -s.ty * (lane + wobble + 13), y: s.y + s.tx * (lane + wobble + 13), a: 0.45 });
  }
}

function seedSmoke(effects, x, y, count) {
  // Seeded scatter so every render of a shot scene is byte-stable.
  let state = 123456789;
  const rand = () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648; };
  for (let i = 0; i < count; i++) {
    effects.particles.push({
      x: x + (rand() - 0.5) * 52, y: y + (rand() - 0.5) * 30,
      vx: -30 - rand() * 40, vy: -14 - rand() * 22,
      life: 0.5 + rand() * 0.5, max: 1, size: 12 + rand() * 15,
      color: '236,239,241',
    });
  }
}

export function setupShotScene(name, circuit, cars, race, effects) {
  const L = circuit.length;
  const player = cars[0];
  race.phase = 'racing';
  if (name === 'field') {
    placeOnGrid(circuit, cars);
    // Player visible mid-grid for the start shot.
    const order = [cars[1], cars[2], player, cars[3], cars[4], cars[5]];
    placeOnGrid(circuit, order);
    race.phase = 'countdown'; race.countdown = 2.15; race.raceTime = 0;
    return true;
  }
  if (name === 'drift') {
    const base = L + L * 0.452; // lap 2, deep in the Ember Hairpin
    placeAtProgress(circuit, player, base, -6, 196);
    player.heading += 0.62; // nose pointed into the slide
    player.driftAmount = 0.95;
    const spots = [[92, 18, 205], [44, -24, 198], [-70, 16, 210], [-132, -18, 202], [-196, 9, 195]];
    spots.forEach(([off, lane, speed], i) => {
      placeAtProgress(circuit, cars[i + 1], base + off, lane, speed);
      cars[i + 1].braking = off < 0; // brake lights flare behind the drift
    });
    seedSkidArc(effects, circuit, base - 190, base + 6, -12);
    seedSmoke(effects, player.x - 18, player.y + 8, 40);
    race.raceTime = 23.6; race.bestLap = 15.9; race.lapStart = 15.9;
    race.message = ''; race.playerPlace = 3;
    return true;
  }
  if (name === 'finish') {
    const base = 3 * L + 34; // just across the line at the end of lap 3
    placeAtProgress(circuit, player, base, -8, 308);
    player.finished = true;
    player.boost = 0.7; // last pad's flame still burning across the line
    const spots = [[92, 16, 302], [-72, 14, 296], [-126, -18, 290], [-182, 10, 284], [-240, -12, 278]];
    spots.forEach(([off, lane, speed], i) => placeAtProgress(circuit, cars[i + 1], base + off, lane, speed));
    seedSkidArc(effects, circuit, base - 260, base - 40, -14);
    const line = sampleAtDistance(circuit, 0);
    burstConfetti(effects, line.x, line.y - 30);
    race.phase = 'finished'; race.finalPlace = 2; race.playerPlace = 2;
    race.raceTime = 47.8; race.bestLap = 15.4; race.lapStart = 32.4;
    return true;
  }
  // cover: lap 2, the whole pack charging at the finish line together,
  // spaced so every car reads, player in the slipstream of the car ahead.
  const base = 2 * L - 150;
  placeAtProgress(circuit, player, base, -12, 314);
  player.drafting = true;
  player.boost = 0.9; // ember flame lit, BOOST pill up, pad ahead on the straight
  const spots = [[128, 16, 308], [72, -14, 311], [-66, 18, 302], [-128, -16, 297], [-196, 10, 291]];
  spots.forEach(([off, lane, speed], i) => placeAtProgress(circuit, cars[i + 1], base + off, lane, speed));
  seedSkidArc(effects, circuit, base - 360, base - 140, -16);
  seedSmoke(effects, player.x - 26, player.y + 6, 10);
  race.raceTime = 31.4; race.bestLap = 15.8; race.lapStart = 15.8;
  race.playerPlace = 3;
  return true;
}
