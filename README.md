# Stealth Mini Games

A compact, silent, borderless collection of 7 classic mini-games built with React, TypeScript, Vite, and HTML5 Canvas.

## Games Included

| Key | Game | Controls |
|:---:|------|----------|
| `1` | **Snake** | Arrow keys / WASD · `M` toggles wrap/walls · `P` pause |
| `2` | **Type Rush** | Type the words fast (`A–Z`) |
| `3` | **2048** | Arrow keys / WASD · `U` undo |
| `4` | **Flap** | `Space` / `↑` / `W` / Click · `P` pause |
| `5` | **Memory** | Click cards to match all 8 pairs in fewest moves |
| `6` | **Reaction** | Click the shrinking dot before it disappears |
| `7` | **Breakout** | Mouse hover or `A`/`D` / Arrows · `Space` / Click launch |

## Features

- **Zero sound by design** — completely silent everywhere.
- **3 cm Stealth Mode** — toggle between comfortable `360×360` and compact `114×114` (~3 cm) bottom-left corner mode.
- **Drag to move** — press and drag anywhere on the game window to reposition it.
- **Instant Hide** — press `9`, `Esc` on menu, or right-click anywhere to minimize into a tiny corner dot.
- **Local Stats** — best scores, plays, wins, and total score saved in `localStorage`.

## Development

```bash
npm install
npm run dev
```

Run unit tests:

```bash
npx --yes tsx --test src/engine/games/games.test.ts
```

## Build Standalone Windows `.exe`

Double-click `build_exe.bat` (or run it from Command Prompt) on Windows with Node.js installed:

```bat
build_exe.bat
```

This builds the app and outputs `release\StealthMiniGames.exe`, launching a frameless, draggable `360×360` stealth window (with `114×114` 3 cm mode support).

