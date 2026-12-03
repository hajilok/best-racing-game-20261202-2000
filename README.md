[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?ref=41fw6r6c)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/hajilok/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?ref=41fw6r6c)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/hajilok/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?ref=41fw6r6c)

# Ember Isle Grand Prix — brake at the 100 board, hit the ember boost pad, drift the volcano hairpin

A complete top-down circuit racer on a volcanic island: the Lagoon Straight,
Lighthouse Bend, the Ember Hairpin and the Palm Esses, all on one memorable
loop you can read at a glance. The start grid shows the whole island, then
the chase camera dives in behind your car for the race while a live minimap
keeps the full circuit and every rival on screen. You start last of six. The
amber racing line and 300/200/100 brake countdown boards mark where time is
won; the field brakes early, defends lanes, drifts, scrapes, slipstreams and
rubber-bands so the pack stays close for the whole race — brake late for the
hairpin or watch Mira, Sol, Vesk, Pina and Oro drive away. Glowing ember
boost pads sit on the exits of all four signature corners: roll over one
for a one-second flame-spitting surge, the overtaking tool that breaks a
slipstream stalemate — rivals take them too. The Lagoon grandstand crowd
bobs under its striped canopy as the pack charges past the finish.

## How to play

- **Drive:** arrow keys or WASD. **Drift:** hold SPACE through a corner —
  faster rotation, tyre smoke and skid marks, at a cost in speed.
- **Mouse:** hold to drive toward the pointer; point behind the car to brake.
- **R** restarts the Grand Prix, **P** pauses.
- Three laps. Watch the lap counter, live gaps in the race order, speed
  readout and best-lap clock. Tuck in behind a rival for a slipstream tow,
  brake at the countdown boards when BRAKE! flashes, and cross the chequered
  line under the gantry to finish. Grass is slow and dusty.
- Engine and skid sound starts on your first key press or click.

## Structure

Static files under `game/`, no build step, no network requests. The source is
split by job: `track/island-circuit.js` (centreline + corner speed limits),
`cars/car-physics.js` (drift model), `cars/ai-field.js` (rivals +
rubber-banding), `race/laps-and-finish.js`, `race/boost-pads.js` (ember
surge pads on every corner exit), `race/shot-scenes.js`,
`render/track-view.js`, `render/cars-and-effects.js`, `render/hud.js`,
`render/chase-camera.js` (chase camera + minimap),
`input/keyboard-mouse.js`, `audio/engine-sound.js`, wired up in `main.js`.
