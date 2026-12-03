// Keyboard and mouse driving: arrows/WASD, space handbrake drift, R restart,
// P pause; holding the mouse steers toward the pointer and drives.

export function createInput(canvas, world) {
  const keys = new Set();
  const mouse = { down: false, x: 0, y: 0 };
  const input = { keys, mouse, restartPressed: false, pausePressed: false, anyGesture: false,
    view: { cx: world.width / 2, cy: world.height / 2, zoom: 1 } };

  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'KeyR') input.restartPressed = true;
    if (e.code === 'KeyP') input.pausePressed = true;
    keys.add(e.code);
    input.anyGesture = true;
  });
  addEventListener('keyup', (e) => keys.delete(e.code));

  const toWorld = (e) => {
    const r = canvas.getBoundingClientRect();
    // Screen -> logical 1280x800 -> world through the chase camera.
    const lx = (e.clientX - r.left) / r.width * world.width;
    const ly = (e.clientY - r.top) / r.height * world.height;
    mouse.x = input.view.cx + (lx - world.width / 2) / input.view.zoom;
    mouse.y = input.view.cy + (ly - world.height / 2) / input.view.zoom;
  };
  canvas.addEventListener('pointerdown', (e) => { mouse.down = true; toWorld(e); input.anyGesture = true; });
  canvas.addEventListener('pointermove', toWorld);
  addEventListener('pointerup', () => { mouse.down = false; });
  return input;
}

export function readPlayerControls(input, player) {
  const k = input.keys;
  let steer = (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0);
  let throttle = (k.has('ArrowUp') || k.has('KeyW')) ? 1 : 0;
  let brake = (k.has('ArrowDown') || k.has('KeyS')) ? 1 : 0;
  if (input.mouse.down) {
    // Hold to drive: steer toward the pointer, brake if it is behind the car.
    const desired = Math.atan2(input.mouse.y - player.y, input.mouse.x - player.x);
    let diff = desired - player.heading;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    steer = Math.max(-1, Math.min(1, diff * 2.2));
    if (Math.abs(diff) > 2.4) brake = 1; else throttle = 1;
  }
  return { steer, throttle, brake, handbrake: k.has('Space') };
}
