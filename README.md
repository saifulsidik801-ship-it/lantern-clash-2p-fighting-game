[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/saifulsidik801-ship-it/lantern-clash-2p-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/saifulsidik801-ship-it/lantern-clash-2p-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# LANTERN CLASH — Rooftop Duel v8

A two-player fighting game above a night market, rebuilt from scratch.
Mei the Lantern Dancer vs Bara the Satay Grillmaster: health bars,
super meters, three moves each with distinct reach, a block that reads,
and rounds that end with a K.O. The fighters are real illustrated
anime characters — hand-drawn sprite sheets (six poses each: idle,
punch, kick, block, KO, win) with faces, costumes and shading baked
into the art, not geometric shapes. Every state drives a dynamic pose
around the feet — punches lunge in, hits are thrown back with a twist,
blocks crouch low, wins celebrate with the weapon raised — so the
fighters move like bodies, not statues.

## Play

Open `game/index.html` in desktop Chrome, or run `node serve.ts` and
visit http://localhost:8080/.

- **P1:** A/D move · W jump · S block · F punch · G kick · H special
- **P2:** ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special
- **Enter** starts · **M** mutes · **Tab** toggles VS CPU

Best of three rounds, 60-second timer, super meter fills on hits.

## Screenshots

The four dossier shots are staged frozen frames (`?shot=fight|block|special|ko`):

1. `1-fight` — Mei lunges into the punch, Bara is thrown back, impact star + damage
2. `2-block` — Bara crouches behind the guard arc, "BLOCK 1" in clear sky
3. `3-special` — Mei lunges as the Thousand-Lantern Fan disc flies, Bara recoils
4. `4-ko` — Bara sprawled, Mei celebrates with her fan raised

## Structure

- `game/src/config.js` — constants, fighters, moves, arenas, keys
- `game/src/random.js` — seeded RNG (deterministic shots)
- `game/src/input.js` — keyboard + clicks
- `game/src/audio.js` — WebAudio hits, blocks, music
- `game/src/world.js` — rules: movement, combat, hitstop, rounds
- `game/src/crowd.js` — the cheering night-market crowd
- `game/src/fighters.js` — fighter drawing from the sprite sheets,
  with lean / squash / skew per state so poses move like bodies
- `game/src/sprites.js` — the illustrated sprite sheets (poses, crops,
  anchors) and the hit-flash silhouette
- `game/assets/mei-sprites.png`, `game/assets/bara-sprites.png` — the
  six-pose anime sprite sheets (magenta keyed out to real alpha)
- `game/src/stage.js` — sky, lanterns, stalls, floor
- `game/src/effects.js` — starbursts, guard arcs, floats, particles
- `game/src/render.js` — the frame: stage, fighters, HUD, banners
- `game/src/shots.js` — the four staged screenshot moments
- `game/src/taunts.js` — the winner's one-liner
- `game/src/main.js` — boot, game loop, shot mode

`main.ts` hands the game in: it copies `game/` and `screenshots/` to
`/output` and writes `dossier.json` with the kit's `buildDossier`.

## License

MIT. See LICENSE.
