// Ember Isle Grand Prix — boot, fixed-step race loop, and rendering.
// Three laps of a volcanic island circuit against five rivals who brake,
// drift and rubber-band so the field stays close to the chequered flag.

import { WORLD, buildIslandCircuit } from './track/island-circuit.js';
import { createCar, stepCarPhysics, collideField, carSpeedKmh, applySlipstream } from './cars/car-physics.js';
import { rivalControls } from './cars/ai-field.js';
import { createRaceState, placeOnGrid, updateProgressAndLaps } from './race/laps-and-finish.js';
import { setupShotScene } from './race/shot-scenes.js';
import { applyBoostPads } from './race/boost-pads.js';
import { buildIslandScenery, drawIslandTrack } from './render/track-view.js';
import { createEffects, emitDrivingEffects, stepAndDrawEffects, drawCar, burstConfetti } from './render/cars-and-effects.js';
import { drawHud } from './render/hud.js';
import { chaseCameraTarget, stepChaseCamera, drawMinimap } from './render/chase-camera.js';
import { createInput, readPlayerControls } from './input/keyboard-mouse.js';
import { createEngineSound } from './audio/engine-sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const circuit = buildIslandCircuit();
const scenery = buildIslandScenery(circuit);
const cars = [createCar(0, true), createCar(1), createCar(2), createCar(3), createCar(4), createCar(5)];
const player = cars[0];
const race = createRaceState();
const effects = createEffects();
const input = createInput(canvas, WORLD);
const sound = createEngineSound();

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotMode = ['cover', 'drift', 'field', 'finish'].includes(shotName);

let paused = false;
const camera = { cx: WORLD.width / 2, cy: WORLD.height / 2, zoom: 1 };
let lastCountdownBeep = 9;

function resetRace() {
  // Rivals on the front rows, player last with five cars to hunt down.
  placeOnGrid(circuit, [cars[1], cars[2], cars[3], cars[4], cars[5], player]);
  race.phase = 'countdown';
  race.countdown = 3.6;
  race.raceTime = 0; race.lapStart = 0; race.bestLap = 0; race.lastLap = 0;
  race.message = ''; race.finalPlace = 0; race.playerPlace = 6;
  camera.cx = WORLD.width / 2; camera.cy = WORLD.height / 2; camera.zoom = 1;
  effects.skids.length = 0; effects.particles.length = 0; effects.confetti.length = 0;
  updateProgressAndLaps(circuit, cars, race);
  status.textContent = 'Ember Isle Grand Prix. Three laps. Use arrow keys or WASD, space to drift.';
}

if (shotMode) {
  setupShotScene(shotName, circuit, cars, race, effects);
  updateProgressAndLaps(circuit, cars, race);
  if (shotName === 'finish') { race.phase = 'finished'; race.finalPlace = 2; }
  if (shotName === 'field') { race.phase = 'countdown'; race.countdown = 2.15; }
} else {
  resetRace();
}

function stepRace(dt) {
  if (input.restartPressed) { input.restartPressed = false; if (!shotMode) resetRace(); }
  if (input.pausePressed) { input.pausePressed = false; paused = !paused; }
  if (input.anyGesture) sound.start();
  if (paused || shotMode) return;

  if (race.phase === 'countdown') {
    race.countdown -= dt;
    const beep = Math.ceil(race.countdown - 0.6);
    if (beep !== lastCountdownBeep && beep >= 0) { lastCountdownBeep = beep; sound.beep(beep === 0); }
    if (race.countdown <= 0) {
      race.phase = 'racing';
      race.message = 'GO!'; race.messageUntil = 1.4;
    }
    return;
  }

  race.raceTime += dt;
  const wasFinished = race.phase === 'finished';
  for (const car of cars) {
    const controls = car.isPlayer && !wasFinished
      ? readPlayerControls(input, player)
      : rivalControls(circuit, car, player, race.raceTime);
    stepCarPhysics(car, controls, dt);
    emitDrivingEffects(effects, car, dt);
  }
  applySlipstream(cars, dt);
  applyBoostPads(circuit, cars);
  collideField(cars);
  // Keep cars on the island.
  for (const car of cars) {
    car.x = Math.max(26, Math.min(WORLD.width - 26, car.x));
    car.y = Math.max(26, Math.min(WORLD.height - 26, car.y));
  }
  updateProgressAndLaps(circuit, cars, race);
  if (!wasFinished && race.phase === 'finished') {
    burstConfetti(effects, player.x, player.y - 24);
    status.textContent = `Finished ${race.finalPlace} of ${cars.length}. Press R to race again.`;
  }
  sound.update(carSpeedKmh(player), player.driftAmount > 0.4, race.phase === 'racing');
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();

let last = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += dt;
  const step = 1 / 120;
  while (accumulator >= step) { stepRace(step); accumulator -= step; }

  const scale = Math.min(canvas.width / WORLD.width, canvas.height / WORLD.height);
  const ox = (canvas.width - WORLD.width * scale) / 2;
  const oy = (canvas.height - WORLD.height * scale) / 2;
  ctx.fillStyle = '#0b3b4d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Chase camera: whole island for the start, dives in behind the player
  // once racing so cars and speed fill the frame; minimap keeps the
  // full circuit readable. Shot scenes snap straight to the framing.
  stepChaseCamera(camera, chaseCameraTarget(player, race), shotMode ? 10 : dt);
  input.view = camera;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.save();
  ctx.translate(WORLD.width / 2, WORLD.height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.cx, -camera.cy);
  // Off-track rumble shake.
  if (player.offTrack && race.phase === 'racing' && !shotMode) {
    ctx.translate((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
  }
  const time = now / 1000;
  drawIslandTrack(ctx, circuit, scenery, race, time);
  stepAndDrawEffects(ctx, effects, shotMode ? dt * 0.25 : dt);
  for (const car of [...cars].sort((a, b) => a.y - b.y)) drawCar(ctx, car, time);
  if (player.driftAmount > 0.42 && race.phase === 'racing') {
    ctx.fillStyle = '#ffd54f'; ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(10,38,52,0.85)'; ctx.lineWidth = 5;
    ctx.strokeText('DRIFT!', player.x, player.y + 56);
    ctx.fillText('DRIFT!', player.x, player.y + 56);
  }
  ctx.restore();
  // Peripheral speed streaks at full chat: velocity you can feel.
  const kmhNow = carSpeedKmh(player);
  if (kmhNow > 175 && race.phase === 'racing') {
    ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.4, (kmhNow - 175) / 160)})`;
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const y = 120 + i * 96 + ((time * 260 + i * 53) % 44);
      ctx.beginPath(); ctx.moveTo(6, y); ctx.lineTo(6 + kmhNow * 0.32, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1274, y + 30); ctx.lineTo(1274 - kmhNow * 0.32, y + 30); ctx.stroke();
    }
  }
  drawHud(ctx, race, player, cars, circuit);
  if (camera.zoom > 1.05) drawMinimap(ctx, circuit, cars, player);
  if (paused) {
    ctx.fillStyle = 'rgba(10,38,52,0.75)';
    ctx.beginPath(); ctx.roundRect(520, 340, 240, 84, 18); ctx.fill();
    ctx.fillStyle = '#fff8e1'; ctx.font = '900 38px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 392);
  }
  ctx.restore();
}
requestAnimationFrame(frame);
