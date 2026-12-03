// Cars told apart by silhouette — wedge, buggy, coupe, roadster, hatch,
// pickup — plus the effects that make speed visible: skid marks, tyre
// smoke, grass dust, scrape sparks and finish confetti.

export function createEffects() {
  return { skids: [], particles: [], confetti: [] };
}

export function emitDrivingEffects(effects, car, dt) {
  const speed = Math.hypot(car.vx, car.vy);
  const rearX = car.x - Math.cos(car.heading) * 13, rearY = car.y - Math.sin(car.heading) * 13;
  if ((car.driftAmount > 0.32 || (car.offTrack && speed > 90)) && speed > 70) {
    effects.skids.push({ x: rearX, y: rearY, a: 0.55 });
    if (effects.skids.length > 900) effects.skids.splice(0, 120);
  }
  if (car.driftAmount > 0.24 && speed > 70) {
    for (let i = 0; i < 2; i++) effects.particles.push({
      x: rearX + (Math.random() - 0.5) * 14, y: rearY + (Math.random() - 0.5) * 10,
      vx: -car.vx * 0.12 + (Math.random() - 0.5) * 30,
      vy: -car.vy * 0.12 - 18, life: 0.95, max: 0.95, size: 9 + car.driftAmount * 13,
      color: car.offTrack ? '196,160,105' : '236,239,241',
    });
  }
  if (car.scrape > 0.55) {
    for (let i = 0; i < 3; i++) effects.particles.push({
      x: car.x, y: car.y, vx: (Math.random() - 0.5) * 190, vy: (Math.random() - 0.5) * 190,
      life: 0.32, max: 0.32, size: 2.6, color: '255,213,79',
    });
  }
  void dt;
}

export function burstConfetti(effects, x, y) {
  const colors = ['230,57,70', '255,183,3', '42,157,143', '67,97,238', '255,240,200'];
  // Seeded scatter: the same finish bursts the same way every render.
  let state = 987654321;
  const rand = () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648; };
  for (let i = 0; i < 150; i++) {
    const a = rand() * 6.28, v = 60 + rand() * 240;
    effects.confetti.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 135,
      life: 2.4 + rand(), max: 3.2, size: 3 + rand() * 4.5,
      color: colors[i % colors.length], spin: rand() * 6.28,
    });
  }
}

export function stepAndDrawEffects(ctx, effects, dt) {
  ctx.lineCap = 'round';
  for (const s of effects.skids) {
    ctx.fillStyle = `rgba(20,24,28,${s.a})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, 3.4, 0, 6.29); ctx.fill();
    s.a = Math.max(0.16, s.a - dt * 0.02);
  }
  effects.particles = effects.particles.filter((p) => (p.life -= dt) > 0);
  for (const p of effects.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    ctx.fillStyle = `rgba(${p.color},${0.72 * (p.life / p.max)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - p.life / p.max), 0, 6.29); ctx.fill();
  }
  effects.confetti = effects.confetti.filter((p) => (p.life -= dt) > 0);
  for (const p of effects.confetti) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.spin += dt * 7;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin);
    ctx.fillStyle = `rgba(${p.color},${Math.min(1, p.life)})`;
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx.restore();
  }
}

function wheel(ctx, x, y) {
  ctx.fillStyle = '#14181c';
  ctx.beginPath(); ctx.roundRect(x - 5, y - 3.4, 10, 6.8, 2.4); ctx.fill();
  ctx.fillStyle = '#cfd8dc'; ctx.beginPath(); ctx.arc(x, y, 1.9, 0, 6.29); ctx.fill();
}

// One painter per silhouette so the field reads at a glance, even shrunk.
export function drawCar(ctx, car, time) {
  const { body, trim, shape } = car.style;
  const speed = Math.hypot(car.vx, car.vy);
  ctx.save();
  ctx.translate(car.x, car.y);
  // Speed streaks behind a fast car; amber and longer in a slipstream.
  if (speed > 185) {
    ctx.strokeStyle = car.drafting ? 'rgba(255,183,3,0.85)' : 'rgba(255,255,255,0.55)';
    ctx.lineWidth = car.drafting ? 3.6 : 2.8; ctx.lineCap = 'round';
    for (const off of [-13, -5, 5, 13]) {
      ctx.save(); ctx.rotate(car.heading);
      ctx.beginPath(); ctx.moveTo(-22, off);
      ctx.lineTo(-22 - (speed - 170) * (car.drafting ? 0.34 : 0.22), off); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.rotate(car.heading);
  // Ember boost flame: a flickering orange tongue off the exhaust, so a
  // pad surge reads in a still frame with no sound at all.
  if (car.boost > 0) {
    const flicker = 30 + Math.sin(time * 42 + car.x) * 9;
    const flame = ctx.createLinearGradient(-20, 0, -20 - flicker, 0);
    flame.addColorStop(0, 'rgba(255,213,79,0.95)');
    flame.addColorStop(0.55, 'rgba(255,109,0,0.85)');
    flame.addColorStop(1, 'rgba(255,61,0,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-19, -7); ctx.lineTo(-20 - flicker, 0); ctx.lineTo(-19, 7);
    ctx.closePath(); ctx.fill();
  }
  if (car.isPlayer) ctx.scale(1.16, 1.16); // the hero car reads first
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(2, 4, 21, 12, 0, 0, 6.29); ctx.fill();
  wheel(ctx, 12, -11); wheel(ctx, 12, 11); wheel(ctx, -12, -11); wheel(ctx, -12, 11);
  ctx.fillStyle = body;
  ctx.strokeStyle = 'rgba(20,24,28,0.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (shape === 'wedge') { ctx.moveTo(23, 0); ctx.lineTo(8, -11); ctx.lineTo(-16, -12); ctx.lineTo(-19, 0); ctx.lineTo(-16, 12); ctx.lineTo(8, 11); }
  else if (shape === 'buggy') { ctx.roundRect(-17, -10, 36, 20, 7); }
  else if (shape === 'pickup') { ctx.roundRect(-19, -11, 39, 22, 4); }
  else if (shape === 'hatch') { ctx.roundRect(-16, -12, 34, 24, 9); }
  else { ctx.moveTo(21, 0); ctx.quadraticCurveTo(14, -12, -4, -12); ctx.quadraticCurveTo(-19, -10, -19, 0); ctx.quadraticCurveTo(-19, 10, -4, 12); ctx.quadraticCurveTo(14, 12, 21, 0); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Cabin / bed / cage per silhouette.
  ctx.fillStyle = shape === 'roadster' ? trim : '#1d3557';
  if (shape === 'pickup') { ctx.fillRect(-17, -9, 15, 18); ctx.fillStyle = trim; ctx.fillRect(1, -9, 12, 18); }
  else if (shape === 'buggy') { ctx.strokeStyle = trim; ctx.lineWidth = 3; ctx.strokeRect(-9, -8, 17, 16); }
  else { ctx.beginPath(); ctx.roundRect(-8, -8, shape === 'hatch' ? 19 : 16, 16, 5); ctx.fill(); }
  // Racing stripe + nose number roundel.
  ctx.fillStyle = trim; ctx.fillRect(-18, -2.6, 38, 5.2);
  ctx.beginPath(); ctx.arc(11, 0, 5.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#263238'; ctx.font = '900 8px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(shape === 'wedge' ? '7' : '', 11, 3);
  // Rear wing on the wedge and coupe.
  if (shape === 'wedge' || shape === 'coupe') { ctx.fillStyle = trim; ctx.fillRect(-21, -13, 5, 26); }
  // Brake lights flare under braking — the corner is coming, read it here.
  if (car.braking) {
    ctx.fillStyle = 'rgba(255,23,68,0.35)';
    ctx.beginPath(); ctx.ellipse(-22, 0, 9, 14, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ff1744';
    ctx.fillRect(-21, -10, 4, 6); ctx.fillRect(-21, 4, 4, 6);
  }
  ctx.restore();

  // Name plate + player marker, kept upright and off the car body.
  ctx.font = '800 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  const label = car.style.name;
  const w = ctx.measureText(label).width + 12;
  ctx.fillStyle = car.isPlayer ? '#c62828' : 'rgba(16,42,56,0.78)';
  ctx.beginPath(); ctx.roundRect(car.x - w / 2, car.y - 38, w, 17, 8); ctx.fill();
  ctx.fillStyle = '#fff8e1'; ctx.fillText(label, car.x, car.y - 25.5);
  if (car.isPlayer) {
    const bob = Math.sin(time * 5) * 2.4;
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath(); ctx.moveTo(car.x - 7, car.y - 46 + bob); ctx.lineTo(car.x + 7, car.y - 46 + bob); ctx.lineTo(car.x, car.y - 38 + bob); ctx.closePath(); ctx.fill();
  }
}
