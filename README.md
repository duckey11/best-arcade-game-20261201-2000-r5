# Emberwing Drift

[![60 FPS fixed timestep](https://img.shields.io/badge/60_FPS-fixed_timestep-ffd166)](https://github.com/duckey11/best-arcade-game-20261201-2000-r5)
[![Seeded RNG](https://img.shields.io/badge/RNG-seeded_mulberry32-7ef0ff)](https://github.com/duckey11/best-arcade-game-20261201-2000-r5)
[![Zero dependencies](https://img.shields.io/badge/dependencies-zero-b8ff6e)](https://github.com/duckey11/best-arcade-game-20261201-2000-r5)

A lantern moth rides the wind. You only steer between three wind lanes, and the
score flows from the very first second, even with no input at all.

## How to play

- The moth flies right on its own. Steer between the **upper, middle and lower
  wind lanes** with **W / S** or the **arrow keys**, or **click / tap a lane**.
- **Score flows constantly:** +25 every second just for staying alive.
- **Ember motes** drift in every lane and are pulled to you by magnet inside
  140px. Each mote is worth **50 x your combo**. Ten motes in a row raise the
  combo, up to x10. A hit resets it.
- **Ember-fiends** drift in from the right. One lane is always left open, and
  fiends usually drift into a lane you are not in, so a still moth is never
  cheap-shotted. A hit costs 1 life and grants 2 seconds of invulnerability.
- **Lives:** 3 to start, +1 every 25,000 points, up to 5.
- **12 currents**, one every 20 seconds, each with its own name and colour.
  Speed and density rise gently as the wind picks up.
- **Storm Wardens** appear at 25,000 / 75,000 / 150,000 points. Fly through a
  warden's weak golden ring 3 times to defeat it: each one rains 30 bonus
  motes and pays 5,000 points.
- **7 relics** drift by about every 25 seconds: Grand Magnet, Aegis Shield,
  Stillwind (slow-time), Twin Embers (double motes), Heart Ember (+1 life),
  Combo Lock and Golden Hour (score x2).
- **20 feats** are tracked and listed on the game-over screen.
- **P** pauses, **R** restarts after game over, **Enter** starts.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step is needed to play: `game/` is plain static files. The TypeScript
sources live in `game/src/` and their compiled JavaScript sits beside them.

## Determinism

Gameplay uses a seeded RNG (mulberry32, seed 1337) and a fixed 1/60s timestep,
never `Math.random()` or `Date.now()`. Replaying the headless simulation twice
gives byte-identical output:

```sh
node tools/run-sim.js 300 auto   # autopilot, 300 seconds
node tools/run-sim.js 300 still  # no input at all, middle lane
```

Or in the browser: open `game/index.html?sim=300` and read the JSON in the
page (the hash is also in the document title).

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
