# Clash Forge

[![best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/IlhamBTG22/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/IlhamBTG22/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game in the browser: **Vesper**, the fast and
short-ranged Glass Dancer, against **Grom**, the slow and long-armed Quarry King.
Best of three rounds, 60-second rounds, health bars with damage ghost, hitstop,
hit sparks, screen shake and synthesized WebAudio sound — no assets, no network.

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```
npx serve game        # or: python3 -m http.server -d game
```

- **Player 1:** A/D move · W jump · S crouch · F light · G heavy · H special
- **Player 2:** ←/→ move · ↑ jump · ↓ crouch · K light · L heavy · ; special
- Hold **away** from your opponent to block. Low attacks need a crouch-block.
  Crouch under high attacks; jump over low ones.
- Modes: 2P Versus on one keyboard, Vs CPU, and an attract-mode demo behind
  the title screen. M mutes, P pauses.

## Moves

| Fighter | Light | Heavy | Special |
|---|---|---|---|
| Vesper | Needle Jab — reach 78px, dmg 42 | Crescent Kick — reach 118px, dmg 92 | Shard Rush — lunging, dmg 128 |
| Grom | Quarry Jab — reach 96px, dmg 58 | Anvil Swing — reach 150px, dmg 138 | Faultline Slam — reach 170px, dmg 160 |

Every move has its own startup, active and recovery frames, height (high/mid/low),
hitstun, blockstun and pushback — see `game/src/fighters.js` for the full tables.

## Layout

- `game/` — the playable game: `index.html`, `style.css`, and ES modules under
  `game/src/` (config, fighters, input, ai, fighter, combat, effects, audio,
  render, game, shots, main).
- `screenshots/` — renders of the game itself, staged deterministically with
  `?shot=cover|action|special|ko&seed=1`.
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`.

Run the hand-in locally with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT — see [LICENSE](LICENSE).
