<div align="center">

# Stealth Mini Games

**Seven crisp arcade mini-games inside a silent, borderless, draggable `360×360` — or `3 cm` corner — window.**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Electron](https://img.shields.io/badge/Windows_.exe-Electron-47848F?style=flat-square&logo=electron&logoColor=white)](#-build-a-portable-windows-exe)
[![Audio](https://img.shields.io/badge/Audio-100%25_Silent-2ea858?style=flat-square)](#-why-stealth-mini-games)

[Quick Start](#-run-in-the-browser) · [7 Included Games](#-the-7-games) · [Stealth Controls](#-stealth-controls) · [Build Windows `.exe`](#-build-a-portable-windows-exe)

</div>

---

## Why Stealth Mini Games?

Most browser and desktop games demand a full screen, loud sound effects, and heavy menus. **Stealth Mini Games** is built as a tiny, distraction-free desk companion:

- **100% Silent by Design** — Zero Web Audio, zero notification chimes, and Chromium audio muted in the desktop build.
- **3 cm Corner Mode (`114×114 px`)** — Shrinks into a tiny bottom-left widget (~3 cm) with a single click, or expands back to a crisp `360×360` view anytime.
- **Drag Anywhere** — Grab any part of the window (without breaking clicks or hover controls) to reposition it across your browser viewport or Windows desktop.
- **Instant Hide** — Press `9`, hit `Esc` on the menu, or **right-click anywhere** to collapse into a minimal corner dot (`●`).
- **2× HiDPI Canvas Graphics** — Smooth animations, particle bursts, floating score popups, screen shake, beveled tiles, and crisp Retina/HiDPI rendering.
- **Persistent Local Stats** — Tracks your personal bests, games played, wins, and total score in `localStorage` with zero accounts or telemetry.

---

## The 7 Games

Launch any game instantly from the `3×3` grid or by pressing keys `1`–`9`:

| Key | Game | Highlights | Controls |
|:---:|------|------------|----------|
| `1` | **Snake** | 2-move corner input queue, golden bonus fruit, `WRAP` / `WALLS` arena modes | `WASD` / `Arrows` · `M` mode · `P` pause |
| `2` | **Type Rush** | 6,000+ offline words across 8 rotating themed packs, persistent anti-repeat history | Type `A–Z` |
| `3` | **Tic-Tac-Toe** | X vs O against built-in alpha-beta Minimax AI (`EASY` / `MED` / `HARD`), streak scoring | `Click` / `1–9` / `Arrows` · `M` difficulty |
| `4` | **Flap** | Twinkling sky, scrolling hills, shaded lipped pipes, constrained fair gap jumps | `Space` / `↑` / `W` / `Click` · `P` pause |
| `5` | **Memory** | 3D horizontal flip animations, 8 distinct color-coded glyphs, instant mismatch clear | `Click` cards · `P` pause |
| `6` | **Reaction** | Radar crosshair arena, radial timer arc, millisecond tracking, misclick timer penalty | `Click` target · `P` pause |
| `7` | **Breakout** | Sub-stepped collision physics, continuous held-key paddle, ball trail, rally combos | `Mouse` hover or `A`/`D` / `Arrows` · `Space` launch |
| `8` | **Stats** | Personal bests (including fewest moves in Memory), plays, wins, and total score | `Esc` or `Back` |
| `9` | **Hide** | Instant panic minimize into a tiny corner dot (`●`) | `9` · `Esc` (menu) · Right-click anywhere |

---

## Stealth Controls

| Action | Shortcut |
|--------|----------|
| Launch game / view stats | `1` – `8` or click tile |
| Pause / Resume | `P` *(disabled in Type Rush so typing stays uninterrupted)* |
| Return to menu (from game/stats) | `Esc` |
| Instant Hide (collapse to `●`) | `9`, `Q`, `Esc` on menu, or **Right-click** anywhere |
| **Directly Close Application** | **`~`** *(or `` ` `` Backquote key)* from any screen |
| Restore from hidden dot | Click `●` or press `Esc` / `Enter` / `Space` |
| Reposition window | Left-click and drag `> 6 px` anywhere on the widget |

---

## Run in the Browser

**Prerequisites:** [Node.js](https://nodejs.org/) (v18+ recommended)

```bash
git clone https://github.com/AshwithD/Stealth-Mini-Games-using-React
cd stealth-mini-games
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Build a Portable Windows `.exe`

Package the app into a standalone, frameless Windows desktop executable that runs natively at `360×360` (and resizes dynamically for `114×114` **3 cm Stealth** mode) with full drag-anywhere movement across your desktop:

1. Ensure [Node.js](https://nodejs.org/) is installed on Windows.
2. Double-click **`build_exe.bat`** (or run it in Command Prompt):

```bat
build_exe.bat
```

3. Launch the generated executable:

```text
release\StealthMiniGames.exe
```

> **Note:** The first build downloads Electron and `electron-builder` inside `desktop/`. Subsequent builds reuse the cached binaries and complete in seconds.

---

## Development & Verification

```bash
# Run game logic & storage unit tests (17 tests)
npx --yes tsx --test src/engine/games/games.test.ts

# Type-check with TypeScript
npm run lint

# Build production web bundle (dist/)
npm run build
```

### Project Structure

```text
├── build_exe.bat              # One-click Windows portable .exe builder
├── electron/
│   ├── main.cjs               # Frameless transparent Electron window + OS drag/resize
│   └── preload.cjs            # Safe IPC bridge (window.stealthDesktop)
├── desktop/
│   └── package.json           # Electron Builder configuration (portable x64)
└── src/
    ├── App.tsx                # Window shell, drag controller, stealth sizing, shortcuts
    ├── components/            # MenuGrid, GameCanvas (2× HiDPI), StatsView, GameIcon
    └── engine/                # Shared canvas helpers, particle/shake EffectsPool, 7 games & tests
```

---

<div align="center">

If you find this useful for quick desk breaks, consider leaving a star on the repository!

</div>
