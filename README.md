# Lantern League — Rooftop Five

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/xiacai520/soccer-game-01/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/xiacai520/soccer-game-01/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

An original five-a-side soccer game played on a floodlit city rooftop. Build attacks through midfield, use the mouse to shape passes and shots, press as a team when possession turns over, and manage stamina across a two-minute match. A draw goes to golden goal.

## Play

Open `game/index.html` in a desktop browser, or serve the repository root and visit the game folder. No build step or network connection is required.

- **Move:** WASD or arrow keys
- **Pass:** Space, X, or left mouse button
- **Shoot:** hold and release K, L, or the right mouse button
- **Press / tackle:** E or J
- **Switch player:** Q
- **Sprint:** Shift
- **Pause:** P or Escape
- **Rematch:** R
- **Mute:** M

## Match systems

- Two complete five-player teams with goalkeepers, defenders, midfielders, and forwards
- Formation movement, support runs, pressing, cover shadows, and goalkeeper positioning
- Mouse-aimed passing lanes and charged shots that rise toward either corner
- Ball friction, post rebounds, saves, blocks, throw-ins, corners, and goal kicks
- Stamina, sprinting, tackling, scoreboard, match clock, crowd reactions, and generated sound
- Full-time statistics and golden-goal extra time

## Development

```sh
node serve.ts
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

The game source is split by responsibility under `game/src/`: match state, AI, physics, input, audio, rendering, and orchestration.
