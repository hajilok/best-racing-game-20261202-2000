// The interface stays off the road: lap/position top-left over the lagoon,
// a big speed readout top-right, timing along the bottom, start lights and
// messages in the infield airspace.

import { TOTAL_LAPS, formatRaceTime } from '../race/laps-and-finish.js';
import { carSpeedKmh } from '../cars/car-physics.js';
import { sampleAtDistance } from '../track/island-circuit.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,38,52,0.86)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,225,0.65)'; ctx.lineWidth = 2; ctx.stroke();
}

export function drawHud(ctx, race, player, cars, circuit) {
  const lapShown = Math.min(TOTAL_LAPS, Math.max(1, player.lap));
  // Lap + position, sized to survive the contact-sheet shrink.
  panel(ctx, 18, 16, 272, 92);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd54f'; ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(`LAP ${lapShown}/${TOTAL_LAPS}`, 34, 60);
  ctx.fillStyle = '#fff8e1'; ctx.font = '900 28px system-ui, sans-serif';
  const suffix = ['st', 'nd', 'rd', 'th', 'th', 'th'][race.playerPlace - 1] || 'th';
  ctx.fillText(`POS ${race.playerPlace}${suffix} of ${cars.length}`, 34, 97);

  // Speed readout with a rev bar.
  panel(ctx, 986, 16, 276, 92);
  const kmh = carSpeedKmh(player);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff8e1'; ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText(String(kmh), 1152, 70);
  ctx.font = '800 21px system-ui, sans-serif'; ctx.fillStyle = '#ffd54f';
  ctx.fillText('km/h', 1244, 70);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.roundRect(1004, 82, 240, 13, 6); ctx.fill();
  ctx.fillStyle = kmh > 185 ? '#e63946' : '#ffb703';
  ctx.beginPath(); ctx.roundRect(1004, 82, Math.max(10, 240 * Math.min(1, kmh / 220)), 13, 6); ctx.fill();

  // Bottom timing strip: race clock, last/best lap, controls reminder.
  // (Hidden once finished — the finish ribbon carries the times instead.)
  if (race.phase !== 'finished') {
  panel(ctx, 18, 716, 560, 66);
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff8e1';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText(`TIME ${formatRaceTime(race.raceTime, true)}`, 36, 744);
  ctx.fillText(`BEST ${formatRaceTime(race.bestLap)}`, 252, 744);
  ctx.font = '700 16px system-ui, sans-serif'; ctx.fillStyle = '#b2dfdb';
  ctx.fillText('Arrows / WASD drive · SPACE drift · R restart · P pause', 36, 769);
  }

  // Live order tower in the infield, clear of the road.
  ctx.textAlign = 'left';
  panel(ctx, 1028, 116, 234, 206);
  ctx.fillStyle = '#ffd54f'; ctx.font = '900 18px system-ui, sans-serif';
  ctx.fillText('RACE ORDER', 1044, 144);
  (race.ranked || cars).forEach((car, i) => {
    const y = 172 + i * 26;
    ctx.fillStyle = car.style.body;
    ctx.beginPath(); ctx.roundRect(1044, y - 14, 18, 17, 4); ctx.fill();
    ctx.fillStyle = car.isPlayer ? '#ffd54f' : '#fff8e1';
    ctx.font = car.isPlayer ? '900 19px system-ui, sans-serif' : '700 18px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${car.style.name}`, 1070, y);
    ctx.textAlign = 'right'; ctx.font = '700 15px system-ui, sans-serif'; ctx.fillStyle = '#b2dfdb';
    const leader = (race.ranked || cars)[0];
    const gap = Math.max(0, (leader.progress - car.progress) / 260);
    ctx.fillText(car.finished ? 'FIN' : i === 0 ? 'LEAD' : `+${gap.toFixed(1)}s`, 1246, y);
    ctx.textAlign = 'left';
  });

  // Countdown numerals / race messages over the infield.
  ctx.textAlign = 'center';
  if (race.phase === 'countdown') {
    const n = Math.ceil(race.countdown - 0.6);
    ctx.fillStyle = '#fff8e1';
    ctx.beginPath(); ctx.roundRect(520, 252, 240, 104, 20); ctx.fill();
    ctx.strokeStyle = '#c62828'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#c62828'; ctx.font = '900 58px system-ui, sans-serif';
    ctx.fillText(n > 0 ? String(n) : 'GO!', 640, 310);
    ctx.fillStyle = '#37474f'; ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText('EMBER ISLE GRAND PRIX', 640, 340);
  } else if (race.message && race.raceTime < race.messageUntil) {
    ctx.fillStyle = '#c62828';
    ctx.beginPath(); ctx.roundRect(490, 306, 300, 62, 16); ctx.fill();
    ctx.fillStyle = '#fff8e1'; ctx.font = '900 36px system-ui, sans-serif';
    ctx.fillText(race.message, 640, 348);
  }
  if (race.phase === 'finished') {
    const place = race.finalPlace || race.playerPlace;
    const suffixF = ['st', 'nd', 'rd', 'th', 'th', 'th'][place - 1] || 'th';
    ctx.fillStyle = '#fff8e1';
    ctx.beginPath(); ctx.roundRect(330, 688, 620, 92, 18); ctx.fill();
    ctx.strokeStyle = '#c62828'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#c62828'; ctx.font = '900 40px system-ui, sans-serif';
    ctx.fillText(`FINISH — ${place}${suffixF} PLACE!`, 640, 732);
    ctx.fillStyle = '#37474f'; ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText(`Race ${formatRaceTime(race.raceTime)} · Best lap ${formatRaceTime(race.bestLap)} · Press R to race again`, 640, 762);
  }
  // Braking cue: arriving at a slow corner far above its apex speed
  // flashes BRAKE over the infield — lift early or run wide.
  if (circuit && race.phase === 'racing' && !player.offTrack) {
    const speed = Math.hypot(player.vx, player.vy);
    let limit = 338;
    for (const look of [90, 160, 230]) {
      limit = Math.min(limit, sampleAtDistance(circuit, player.progress + look).speedLimit + look * 0.42);
    }
    if (speed > limit + 62 && !player.braking) {
      ctx.fillStyle = '#c62828';
      ctx.beginPath(); ctx.roundRect(556, 118, 168, 46, 12); ctx.fill();
      ctx.fillStyle = '#fff8e1'; ctx.font = '900 30px system-ui, sans-serif';
      ctx.fillText('BRAKE!', 640, 151);
    } else if (player.boost > 0) {
      ctx.fillStyle = '#e65100';
      ctx.beginPath(); ctx.roundRect(552, 118, 176, 42, 12); ctx.fill();
      ctx.fillStyle = '#fff8e1'; ctx.font = '900 25px system-ui, sans-serif';
      ctx.fillText('BOOST!', 640, 148);
    } else if (player.drafting) {
      ctx.fillStyle = 'rgba(16,42,56,0.85)';
      ctx.beginPath(); ctx.roundRect(528, 118, 224, 42, 12); ctx.fill();
      ctx.fillStyle = '#ffb703'; ctx.font = '900 24px system-ui, sans-serif';
      ctx.fillText('SLIPSTREAM', 640, 147);
    }
  }
  if (player.offTrack && race.phase === 'racing') {
    ctx.fillStyle = '#fff8e1'; ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText('OFF TRACK — GRASS IS SLOW', 640, 140);
  }
}
