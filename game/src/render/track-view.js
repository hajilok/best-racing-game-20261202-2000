// Drawing the island: lagoon, beach, grass infield with its volcano, the
// asphalt ribbon with kerbs, chequered finish line, gantry and corner names.

import { BRAKE_ZONES, CORNER_NAMES, WORLD, sampleAtDistance } from '../track/island-circuit.js';
import { drawBoostPads } from '../race/boost-pads.js';

function traceCircuit(ctx, circuit) {
  const s = circuit.samples;
  ctx.beginPath();
  ctx.moveTo(s[0].x, s[0].y);
  for (let i = 2; i < s.length; i += 2) ctx.lineTo(s[i].x, s[i].y);
  ctx.closePath();
}

function strokeCircuit(ctx, circuit, width, style, dash) {
  traceCircuit(ctx, circuit);
  ctx.lineWidth = width;
  ctx.strokeStyle = style;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash || []);
  ctx.stroke();
  ctx.setLineDash([]);
}

// Deterministic scatter so palms and rocks never land on the road.
function scatter(circuit, count, seed, minClear) {
  const out = [];
  let state = seed;
  const rand = () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648; };
  let guard = 0;
  while (out.length < count && guard++ < count * 40) {
    const x = 60 + rand() * (WORLD.width - 120), y = 50 + rand() * (WORLD.height - 100);
    let clear = true;
    for (let i = 0; i < circuit.samples.length; i += 6) {
      const s = circuit.samples[i];
      if ((x - s.x) ** 2 + (y - s.y) ** 2 < minClear * minClear) { clear = false; break; }
    }
    for (const [ex, ey, er] of [[648, 392, 158], [452, 468, 102], [1168, 318, 70], [430, 640, 90], [880, 505, 130]]) {
      if ((x - ex) ** 2 + (y - ey) ** 2 < er * er) clear = false;
    }
    if (clear) out.push({ x, y, r: 0.7 + rand() * 0.7, lean: rand() * 6.28 });
  }
  return out;
}

export function buildIslandScenery(circuit) {
  return {
    palms: scatter(circuit, 46, 1234567, 74),
    rocks: scatter(circuit, 26, 7654321, 66),
    flowers: scatter(circuit, 90, 2468135, 58),
  };
}

function drawPalm(ctx, p) {
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.r, p.r);
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(3, -6, 7, -14); ctx.stroke();
  ctx.strokeStyle = '#1e7d46'; ctx.lineWidth = 3.4;
  for (let i = 0; i < 6; i++) {
    const a = p.lean + i * 1.05;
    ctx.beginPath(); ctx.moveTo(7, -14);
    ctx.quadraticCurveTo(7 + Math.cos(a) * 13, -14 + Math.sin(a) * 7 - 5, 7 + Math.cos(a) * 21, -14 + Math.sin(a) * 12 + 3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawVolcano(ctx, time) {
  const x = 648, y = 392;
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath(); ctx.ellipse(x + 8, y + 52, 118, 26, 0, 0, 6.29); ctx.fill();
  const grad = ctx.createLinearGradient(x, y - 92, x, y + 56);
  grad.addColorStop(0, '#8d6e63'); grad.addColorStop(0.55, '#6d4c41'); grad.addColorStop(1, '#4e342e');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(x - 122, y + 56); ctx.lineTo(x - 34, y - 84); ctx.lineTo(x + 34, y - 84); ctx.lineTo(x + 122, y + 56); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath(); ctx.moveTo(x - 34, y - 84); ctx.lineTo(x, y - 84); ctx.lineTo(x - 18, y + 56); ctx.lineTo(x - 122, y + 56); ctx.closePath(); ctx.fill();
  // Lava crater + a slow smoke puff that drifts with race time.
  ctx.fillStyle = '#ff6d00';
  ctx.beginPath(); ctx.ellipse(x, y - 84, 35, 11, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath(); ctx.ellipse(x, y - 85, 20, 6, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#ff7043'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 8, y - 78); ctx.quadraticCurveTo(x + 26, y - 30, x + 14, y + 30); ctx.stroke();
  ctx.fillStyle = 'rgba(236,239,241,0.75)';
  for (let i = 0; i < 4; i++) {
    const t = (time * 0.14 + i * 0.25) % 1;
    ctx.beginPath(); ctx.arc(x + t * 46, y - 98 - t * 44, 9 + t * 17, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = 'rgba(78,52,46,0.85)';
  ctx.beginPath(); ctx.roundRect(x - 62, y + 62, 124, 24, 12); ctx.fill();
  ctx.fillStyle = '#fff8e1'; ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('EMBER PEAK', x, y + 79);
}

function drawLighthouse(ctx) {
  const x = 1168, y = 318;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(x, y + 44, 30, 9, 0, 0, 6.29); ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#eceff1' : '#d32f2f';
    const w = 17 - i * 2.2;
    ctx.fillRect(x - w, y + 42 - (i + 1) * 21, w * 2, 21);
  }
  ctx.fillStyle = '#263238'; ctx.fillRect(x - 11, y - 52, 22, 12);
  ctx.fillStyle = '#ffee58'; ctx.beginPath(); ctx.arc(x, y - 46, 6, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,238,88,0.20)';
  ctx.beginPath(); ctx.moveTo(x, y - 46); ctx.lineTo(x + 104, y - 78); ctx.lineTo(x + 104, y - 8); ctx.closePath(); ctx.fill();
}

function drawFinishLineAndGantry(ctx, circuit, race) {
  const s = sampleAtDistance(circuit, 0);
  const nx = -s.ty, ny = s.tx, half = circuit.width / 2;
  // Chequered strip across the full road width.
  const cols = 8, rows = 2, cellW = (half * 2) / cols, cellH = 11;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#111' : '#fafafa';
    const along = (r - 0.5) * cellH, across = -half + c * cellW;
    ctx.save();
    ctx.translate(s.x + s.tx * along + nx * across, s.y + s.ty * along + ny * across);
    ctx.rotate(Math.atan2(s.ty, s.tx));
    ctx.fillRect(0, 0, cellH, cellW);
    ctx.restore();
  }
  // Start gantry: two posts, a banner, and the five start lights.
  const gx = s.x, gy = s.y;
  ctx.strokeStyle = '#263238'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gx + nx * (half + 14), gy + ny * (half + 14)); ctx.lineTo(gx + nx * (half + 14), gy + ny * (half + 14) - 58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(gx - nx * (half + 14), gy - ny * (half + 14)); ctx.lineTo(gx - nx * (half + 14), gy - ny * (half + 14) - 58); ctx.stroke();
  // Slim banner high above the road so the pack and the chequered line
  // stay the subject, with a dark light bar the lamps read against.
  ctx.fillStyle = '#c62828';
  ctx.beginPath(); ctx.roundRect(gx - 92, gy - 112, 184, 28, 6); ctx.fill();
  ctx.fillStyle = '#fff8e1'; ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('EMBER ISLE GP', gx, gy - 92);
  ctx.fillStyle = '#102a38';
  ctx.beginPath(); ctx.roundRect(gx - 74, gy - 82, 148, 26, 13); ctx.fill();
  const lit = race.phase === 'countdown' ? Math.max(0, Math.min(5, Math.ceil(3.6 - race.countdown) + 1)) : 0;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = race.phase === 'racing' || race.phase === 'finished' ? '#00e676' : i < lit ? '#ff1744' : '#546e7a';
    ctx.beginPath(); ctx.arc(gx - 52 + i * 26, gy - 69, 9, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#eceff1'; ctx.lineWidth = 2; ctx.stroke();
  }
}

// The amber racing line: it swings to the inside of slow corners and
// back out on the straights, so the fast way round is drawn on the road.
function drawRacingLine(ctx, circuit) {
  const s = circuit.samples;
  ctx.beginPath();
  for (let i = 0; i < s.length; i += 3) {
    const p = s[i];
    const inside = (640 - p.x) * -p.ty + (400 - p.y) * p.tx >= 0 ? 1 : -1;
    const swing = Math.max(0, Math.min(20, (230 - p.speedLimit) * 0.16)) * inside;
    const x = p.x + -p.ty * swing, y = p.y + p.tx * swing;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255,213,79,0.5)';
  ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.setLineDash([16, 14]);
  ctx.stroke(); ctx.setLineDash([]);
}

// 300 / 200 / 100 countdown boards on the outside of each braking zone,
// ending in a red BRAKE board: brake at the board, hit the apex, gain.
function drawBrakeCountdownBoards(ctx, circuit) {
  ctx.textAlign = 'center';
  for (const zone of BRAKE_ZONES) {
    const apex = circuit.length * zone.at;
    for (const [back, label, hot] of [[330, '300', false], [250, '200', false], [175, '100', false], [115, 'BRAKE', true]]) {
      const s = sampleAtDistance(circuit, apex - back);
      const out = (s.x - 640) * -s.ty + (s.y - 400) * s.tx >= 0 ? 1 : -1;
      const bx = s.x + -s.ty * 62 * out, by = s.y + s.tx * 62 * out;
      ctx.fillStyle = hot ? '#c62828' : '#fff8e1';
      ctx.beginPath(); ctx.roundRect(bx - 31, by - 14, 62, 27, 5); ctx.fill();
      ctx.strokeStyle = hot ? '#fff8e1' : '#c62828'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = hot ? '#fff8e1' : '#c62828';
      ctx.font = '900 16px system-ui, sans-serif';
      ctx.fillText(label, bx, by + 6);
    }
    // Apex chevrons on the outside of the corner itself.
    const s = sampleAtDistance(circuit, apex);
    const out = (s.x - 640) * -s.ty + (s.y - 400) * s.tx >= 0 ? 1 : -1;
    const cx = s.x + -s.ty * 60 * out, cy = s.y + s.tx * 60 * out;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.atan2(s.ty, s.tx));
    ctx.fillStyle = '#102a38';
    ctx.beginPath(); ctx.roundRect(-30, -15, 60, 30, 6); ctx.fill();
    ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const off of [-18, 0, 18]) {
      ctx.beginPath(); ctx.moveTo(off - 6, -9); ctx.lineTo(off + 5, 0); ctx.lineTo(off - 6, 9); ctx.stroke();
    }
    ctx.restore();
  }
}

// The Lagoon grandstand: stepped terraces of seeded crowd dots under a
// striped canopy, facing the finish straight — the race has witnesses.
function drawGrandstand(ctx, time) {
  const x = 540, y = 566, w = 208, rows = 5;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + 66, w / 2 + 8, 13, 0, 0, 6.29); ctx.fill();
  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = ['#546e7a', '#607d8b', '#546e7a', '#607d8b', '#455a64'][r];
    ctx.fillRect(x + r * 5, y + r * 11, w - r * 10, 12);
  }
  // Crowd: deterministic dots that bob as the pack comes past.
  let state = 424242;
  const rand = () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648; };
  const shirts = ['#e63946', '#ffb703', '#2a9d8f', '#4361ee', '#f4f1de', '#9b5de5'];
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < 26; i++) {
      const cx = x + 12 + r * 5 + rand() * (w - 24 - r * 10);
      const bob = Math.sin(time * 7 + cx * 0.14 + r) * 1.6;
      ctx.fillStyle = shirts[Math.floor(rand() * shirts.length)];
      ctx.beginPath(); ctx.arc(cx, y + r * 11 + 6 + bob, 3.1, 0, 6.29); ctx.fill();
    }
  }
  // Striped canopy on two posts, pennant flags snapping above it.
  ctx.strokeStyle = '#37474f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 6, y + 58); ctx.lineTo(x + 6, y - 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w - 6, y + 58); ctx.lineTo(x + w - 6, y - 22); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#fff8e1' : '#c62828';
    ctx.beginPath();
    ctx.moveTo(x - 6 + i * (w + 12) / 8, y - 22);
    ctx.lineTo(x - 6 + (i + 1) * (w + 12) / 8, y - 22);
    ctx.lineTo(x - 6 + (i + 0.5) * (w + 12) / 8, y - 6);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(16,42,56,0.88)';
  ctx.beginPath(); ctx.roundRect(x + w / 2 - 72, y + 58, 144, 21, 10); ctx.fill();
  ctx.fillStyle = '#ffd54f'; ctx.font = '900 14px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('LAGOON STAND', x + w / 2, y + 73);
}

export function drawIslandTrack(ctx, circuit, scenery, race, time) {
  // Lagoon with sun glitter bands.
  const sea = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  sea.addColorStop(0, '#1b7f9e'); sea.addColorStop(0.6, '#146c8c'); sea.addColorStop(1, '#0d5470');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const y = 24 + i * 31, x = ((i * 173 + time * 14) % 1400) - 60;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 44, y); ctx.stroke();
  }
  // Island body: grass infield first, then beach ring and grass verge.
  traceCircuit(ctx, circuit);
  ctx.fillStyle = '#43a047'; ctx.fill();
  ctx.save();
  traceCircuit(ctx, circuit); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 9; i++) if (i % 2 === 0) ctx.fillRect(i * 160, 0, 80, WORLD.height);
  ctx.restore();
  strokeCircuit(ctx, circuit, 216, '#f2d492');
  strokeCircuit(ctx, circuit, 196, '#e8c87e');
  strokeCircuit(ctx, circuit, 172, '#43a047');
  strokeCircuit(ctx, circuit, 150, '#4caf50');
  // Infield lake.
  ctx.fillStyle = '#29b6f6';
  ctx.beginPath(); ctx.ellipse(452, 468, 74, 40, -0.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(430, 456, 34, 13, -0.4, 0, 6.29); ctx.fill();

  drawVolcano(ctx, time);
  drawLighthouse(ctx);
  for (const f of scenery.flowers) {
    ctx.fillStyle = ['#fff176', '#f48fb1', '#ffffff'][Math.floor(f.lean) % 3];
    ctx.beginPath(); ctx.arc(f.x, f.y, 2.6, 0, 6.29); ctx.fill();
  }
  for (const r of scenery.rocks) {
    ctx.fillStyle = '#78909c';
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 9 * r.r, 6 * r.r, r.lean, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#90a4ae';
    ctx.beginPath(); ctx.ellipse(r.x - 2, r.y - 2, 5 * r.r, 3 * r.r, r.lean, 0, 6.29); ctx.fill();
  }

  // Kerbs (red/white), asphalt, edge lines, dashed centre line.
  strokeCircuit(ctx, circuit, circuit.width + 18, '#fafafa');
  strokeCircuit(ctx, circuit, circuit.width + 18, '#d32f2f', [30, 30]);
  strokeCircuit(ctx, circuit, circuit.width, '#37474f');
  strokeCircuit(ctx, circuit, circuit.width - 10, '#455a64');
  strokeCircuit(ctx, circuit, circuit.width - 4, 'rgba(255,255,255,0)', null);
  traceCircuit(ctx, circuit);
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,248,225,0.85)'; ctx.setLineDash([22, 30]); ctx.stroke(); ctx.setLineDash([]);

  drawRacingLine(ctx, circuit);
  drawBoostPads(ctx, circuit, time);
  drawBrakeCountdownBoards(ctx, circuit);
  drawGrandstand(ctx, time);

  for (const p of scenery.palms) drawPalm(ctx, p);

  ctx.font = '800 14px system-ui, sans-serif';
  for (const c of CORNER_NAMES) {
    ctx.fillStyle = 'rgba(11,59,77,0.55)';
    const w = ctx.measureText(c.label).width + 18;
    ctx.beginPath(); ctx.roundRect(c.x - w / 2, c.y - 13, w, 24, 12); ctx.fill();
    ctx.fillStyle = '#fff8e1'; ctx.fillText(c.label, c.x, c.y + 4);
  }

  drawFinishLineAndGantry(ctx, circuit, race);
}
