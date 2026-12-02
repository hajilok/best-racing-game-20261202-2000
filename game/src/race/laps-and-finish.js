// Race state: grid, countdown lights, lap counting at the chequered line,
// live positions, best lap, and the finish that ends the Grand Prix.

import { locateOnCircuit, sampleAtDistance } from '../track/island-circuit.js';

export const TOTAL_LAPS = 3;

export function createRaceState() {
  return {
    phase: 'countdown', // countdown | racing | finished
    countdown: 3.6, raceTime: 0, lapStart: 0, bestLap: 0, lastLap: 0,
    message: '', messageUntil: 0, playerPlace: 6, finalPlace: 0,
  };
}

// Staggered grid behind the finish line, player at the back with work to do.
export function placeOnGrid(circuit, cars) {
  cars.forEach((car, i) => {
    const row = Math.floor(i / 2), col = i % 2;
    const back = 66 + row * 54;
    const spot = sampleAtDistance(circuit, -back);
    const lane = col === 0 ? -19 : 19;
    car.x = spot.x + -spot.ty * lane;
    car.y = spot.y + spot.tx * lane;
    car.heading = Math.atan2(spot.ty, spot.tx);
    car.vx = car.vy = 0;
    car.sampleIndex = spot.index;
    car.progress = -back;
    car.lap = 1; car.finished = false; car.finishTime = 0;
    car.offTrack = false; car.driftAmount = 0;
  });
}

export function placeAtProgress(circuit, car, progress, lane, speed) {
  const spot = sampleAtDistance(circuit, progress);
  car.x = spot.x + -spot.ty * lane;
  car.y = spot.y + spot.tx * lane;
  car.heading = Math.atan2(spot.ty, spot.tx);
  car.vx = spot.tx * speed; car.vy = spot.ty * speed;
  car.sampleIndex = spot.index;
  car.progress = progress;
  car.lap = Math.max(1, Math.floor(progress / circuit.length) + 1);
}

// Unwrap centreline distance into total race progress and count laps as
// each car crosses the finish line (progress multiples of the lap length).
export function updateProgressAndLaps(circuit, cars, race) {
  for (const car of cars) {
    const loc = locateOnCircuit(circuit, car);
    car.sampleIndex = loc.index;
    car.offTrack = loc.offTrack;
    let delta = loc.dist - (((car.progress % circuit.length) + circuit.length) % circuit.length);
    if (delta > circuit.length / 2) delta -= circuit.length;
    if (delta < -circuit.length / 2) delta += circuit.length;
    const before = car.progress;
    car.progress += delta;
    const lapBefore = Math.floor(before / circuit.length);
    const lapAfter = Math.floor(car.progress / circuit.length);
    if (lapAfter > lapBefore && race.phase === 'racing') {
      car.lap = lapAfter + 1;
      if (car.isPlayer) {
        const lapTime = race.raceTime - race.lapStart;
        if (lapAfter >= 1 && lapTime > 5) {
          race.lastLap = lapTime;
          if (!race.bestLap || lapTime < race.bestLap) race.bestLap = lapTime;
        }
        race.lapStart = race.raceTime;
        if (lapAfter >= TOTAL_LAPS && !car.finished) {
          car.finished = true; car.finishTime = race.raceTime;
          race.phase = 'finished';
          race.finalPlace = race.playerPlace;
        } else if (lapAfter === TOTAL_LAPS - 1) {
          race.message = 'FINAL LAP!'; race.messageUntil = race.raceTime + 2.4;
        }
      }
      if (lapAfter >= TOTAL_LAPS && !car.finished) { car.finished = true; car.finishTime = race.raceTime; }
    }
  }
  const ranked = [...cars].sort((a, b) => b.progress - a.progress);
  race.playerPlace = ranked.findIndex((c) => c.isPlayer) + 1;
  race.ranked = ranked;
  return ranked;
}

export function formatRaceTime(seconds, allowZero = false) {
  if (!seconds && !allowZero) return '--:--.-';
  const m = Math.floor(seconds / 60), s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
