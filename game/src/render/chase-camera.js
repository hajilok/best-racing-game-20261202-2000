// Chase camera + minimap: the start grid is shown whole so the island reads
// at a glance, then the camera dives in behind the player for the race —
// cars big in frame, speed you can see — while the minimap keeps the full
// circuit, every rival and the finish line on screen at all times.

import { WORLD } from '../track/island-circuit.js';

export const CHASE_ZOOM = 1.6;

// Where the camera wants to be this frame. Countdown keeps the whole
// island in view; racing/finished chase the player with velocity lookahead.
export function chaseCameraTarget(player, race) {
  if (race.phase === 'countdown') {
    return { cx: WORLD.width / 2, cy: WORLD.height / 2, zoom: 1 };
  }
  const viewW = WORLD.width / CHASE_ZOOM;
  const viewH = WORLD.height / CHASE_ZOOM;
  const lookX = player.x + player.vx * 0.32;
  const lookY = player.y + player.vy * 0.32;
  return {
    cx: Math.max(viewW / 2, Math.min(WORLD.width - viewW / 2, lookX)),
    cy: Math.max(viewH / 2, Math.min(WORLD.height - viewH / 2, lookY)),
    zoom: CHASE_ZOOM,
  };
}

// Ease the live camera toward its target so the dive-in at GO! and every
// corner pan instead of snapping. Shot scenes snap (dt large) for framing.
export function stepChaseCamera(camera, target, dt) {
  const k = Math.min(1, dt * 3.2);
  camera.cx += (target.cx - camera.cx) * k;
  camera.cy += (target.cy - camera.cy) * k;
  camera.zoom += (target.zoom - camera.zoom) * k;
  return camera;
}

// Full-circuit minimap in the right-hand HUD column: asphalt ribbon, the
// chequered finish tick, one dot per car in its body colour, player ringed.
export function drawMinimap(ctx, circuit, cars, player) {
  const px = 1028, py = 336, pw = 234, ph = 176;
  ctx.fillStyle = 'rgba(10,38,52,0.86)';
  ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,225,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd54f'; ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText('EMBER ISLE CIRCUIT', px + 16, py + 26);

  const mx = px + 16, my = py + 38, mw = pw - 32, mh = mw * WORLD.height / WORLD.width;
  const sx = (x) => mx + x / WORLD.width * mw;
  const sy = (y) => my + y / WORLD.height * mh;
  // Lagoon + island silhouette under the ribbon.
  ctx.fillStyle = '#14607e';
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 8); ctx.fill();
  ctx.fillStyle = '#3f9e4d';
  ctx.beginPath(); ctx.ellipse(sx(640), sy(400), mw * 0.46, mh * 0.44, 0, 0, 6.29); ctx.fill();
  // Asphalt ribbon.
  const s = circuit.samples;
  ctx.beginPath();
  ctx.moveTo(sx(s[0].x), sy(s[0].y));
  for (let i = 3; i < s.length; i += 3) ctx.lineTo(sx(s[i].x), sy(s[i].y));
  ctx.closePath();
  ctx.strokeStyle = '#37474f'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = '#fff8e1'; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]); ctx.stroke();
  ctx.setLineDash([]);
  // Finish tick across the ribbon at sample 0.
  const f = s[0];
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(sx(f.x - -f.ty * 30), sy(f.y - f.tx * 30));
  ctx.lineTo(sx(f.x + -f.ty * 30), sy(f.y + f.tx * 30));
  ctx.stroke();
  // One dot per car; the player gets a white ring so YOU is unmissable.
  for (const car of cars) {
    ctx.fillStyle = car.style.body;
    ctx.beginPath(); ctx.arc(sx(car.x), sy(car.y), car.isPlayer ? 5.4 : 4.2, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(10,38,52,0.9)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(sx(player.x), sy(player.y), 8.6, 0, 6.29); ctx.stroke();
}
