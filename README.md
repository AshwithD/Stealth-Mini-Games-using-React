<div align="center">

<img src="assets/icon.png" alt="Stealth Mini Games Icon" width="96" height="96" />

# Stealth Mini Games

**7 crisp arcade mini-games inside a 100% silent, frameless, draggable corner window.**  
Starts compact at **3 cm stealth size** in the bottom-left corner, expands to **360×360**, and hides or closes in a single keystroke.

<p>
  <a href="https://github.com/AshwithD/Stealth-Mini-Games-using-React/releases/latest/download/StealthMiniGames.exe">
    <img src="https://img.shields.io/badge/Download_for_Windows-StealthMiniGames.exe-2563EB?style=for-the-badge&logo=windows&logoColor=white" alt="Download StealthMiniGames.exe for Windows" />
  </a>
  <a href="https://github.com/AshwithD/Stealth-Mini-Games-using-React/releases/latest">
    <img src="https://img.shields.io/github/v/release/AshwithD/Stealth-Mini-Games-using-React?style=for-the-badge&label=Latest&color=1f2937" alt="Latest Release" />
  </a>
</p>

<p>
  <a href="https://github.com/AshwithD/Stealth-Mini-Games-using-React/actions/workflows/build-exe.yml">
    <img src="https://github.com/AshwithD/Stealth-Mini-Games-using-React/actions/workflows/build-exe.yml/badge.svg" alt="Build Windows EXE Status" />
  </a>
  <img src="https://img.shields.io/badge/Audio-100%25_Silent-2ea858?style=flat-square" alt="100% Silent" />
  <img src="https://img.shields.io/badge/Offline-Zero_Downloads-0ea5e9?style=flat-square" alt="100% Offline" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.8" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Electron-Portable_x64-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron" />
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-yellow?style=flat-square" alt="MIT License" />
  </a>
</p>

**[Download `.exe`](#-download-windows-exe)** · **[Features](#-why-stealth-mini-games)** · **[The 7 Games](#-the-7-games)** · **[Controls](#-stealth-controls)** · **[Run Locally](#-run-in-the-browser)** · **[Build Yourself](#-build-the-exe-yourself)**

<br /><br />

<img src="assets/demo.gif" alt="Stealth Mini Games Demo" width="600" />

</div>

---

## Download Windows `.exe`

No installer. No Node.js. No browser tabs. Just download one portable file and double-click to play:

<div align="center">

[![Download StealthMiniGames.exe](https://img.shields.io/badge/⬇_DOWNLOAD_STEALTHMINIGAMES.EXE-Portable_Windows_x64-16a34a?style=for-the-badge)](https://github.com/AshwithD/Stealth-Mini-Games-using-React/releases/latest/download/StealthMiniGames.exe)

<sub>Always points to the latest GitHub Release built automatically by GitHub Actions · You can also browse <a href="https://github.com/AshwithD/Stealth-Mini-Games-using-React/releases">all releases</a> or grab the latest <a href="https://github.com/AshwithD/Stealth-Mini-Games-using-React/actions/workflows/build-exe.yml">workflow artifact</a>.</sub>

</div>

> **First launch note:** Because this portable app is unsigned (free open-source build), Windows SmartScreen may show *"Windows protected your PC"*. Click **More info → Run anyway** to launch.

---

## Why Stealth Mini Games?

Most games want your whole screen, loud sound effects, and heavy launchers. **Stealth Mini Games** is engineered to stay tiny, quiet, and instant:

| | Feature | What You Get |
|:---:|---------|--------------|
| 🔇 | **100% Silent** | Zero Web Audio, zero chimes, and Chromium audio muted at the Electron level. |
| 📐 | **3 cm Corner Mode** | Launches compact (`114×114 px`) with a slim fixed mobile-style bottom nav bar (`⏸` `≡` `↗`) — never covers cards or jumps when starting a game. |
| 🖱️ | **Drag Anywhere** | Grab any spot to move the frameless window freely across your desktop or viewport without breaking clicks. |
| ⚡ | **Instant Hide & Quit** | Press `9` / `Esc` / right-click to collapse into a tiny corner dot (`●`), or press **`~`** from anywhere to exit immediately. |
| 🎨 | **2× HiDPI Canvas** | Crisp Retina/HiDPI rendering with beveled tiles, smooth animations, particle bursts, popups, and screen shake. |
| 🧠 | **100% Offline & Private** | Local `localStorage` stats, 6,000+ built-in words, and an instant built-in Minimax AI — zero accounts, telemetry, or network calls. |

---

## The 7 Games

Instant `3×3` grid launcher — click any tile or press **`1`–`9`**:

```text
┌───────────┬───────────┬───────────┐
│  1 SNAKE  │  2 TYPE   │ 3 TIC TAC │
├───────────┼───────────┼───────────┤
│  4 FLAP   │ 5 MEMORY  │  6 REACT  │
├───────────┼───────────┼───────────┤
│  7 BREAK  │  8 STATS  │  9 HIDE   │
└───────────┴───────────┴───────────┘
```

| Key | Game | Highlights | Controls |
|:---:|------|------------|----------|
| `1` | **Snake** | 2-move corner input queue, golden bonus fruit, `WRAP` / `WALLS` arena modes | `WASD` / `Arrows` · `M` mode · `P` pause |
| `2` | **Type Rush** | **6,000+ offline English words** across 8 rotating themed packs with anti-repeat memory | Type `A–Z` |
| `3` | **Tic-Tac-Toe** | X vs O against built-in alpha-beta **Minimax AI** (`EASY` / `MED` / unbeatable `HARD`) + streak scoring | `Click` / `1–9` / `Arrows` · `M` difficulty |
| `4` | **Flap** | Twinkling sky, scrolling hills, shaded lipped pipes, constrained fair gap jumps | `Space` / `↑` / `W` / `Click` · `P` pause |
| `5` | **Memory** | 3D horizontal flip animations, 8 color-coded glyphs, instant mismatch clear | `Click` cards · `P` pause |
| `6` | **Reaction** | Radar crosshair arena, radial timer arc, millisecond tracking, misclick timer penalty | `Click` target · `P` pause |
| `7` | **Breakout** | Sub-stepped collision physics, held-key & mouse paddle, ball trail, rally combos | `Mouse` / `A`·`D` / `Arrows` · `Space` launch |
| `8` | **Stats** | Personal bests (fewest moves in Memory, best ms in Reaction), plays, wins & total score | `Esc` or `Back` |
| `9` | **Hide** | Instant panic minimize into a tiny corner dot (`●`) | `9` · `Esc` (menu) · Right-click |

---

## Stealth Controls

| Action | Shortcut |
|--------|----------|
| Launch game / open stats | `1` – `8` or click tile |
| Pause / Resume | `P` *(disabled in Type Rush so typing stays uninterrupted)* |
| Return to menu (from game / stats) | `Esc` |
| **Instant Hide** (collapse to `●`) | `9`, `Q`, `Esc` on menu, or **Right-click** anywhere |
| Restore from hidden dot | Click `●` or press `Esc` / `Enter` / `Space` |
| **Direct Close Application** | **`~`** *(or `` ` `` Backquote key)* from any screen |
| Reposition window | Left-click and drag `> 6 px` anywhere on the widget |

---

## Run in the Browser

**Prerequisite:** [Node.js](https://nodejs.org/) (LTS recommended)

```bash
git clone https://github.com/AshwithD/Stealth-Mini-Games-using-React.git
cd Stealth-Mini-Games-using-React
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Build the `.exe` Yourself

### Option A — Automated via GitHub Actions (Zero local setup)
Every push to `main` (or tag `v*`) automatically runs [`.github/workflows/build-exe.yml`](.github/workflows/build-exe.yml) on a clean Windows runner:
1. Installs dependencies, runs all unit tests, type-checks, and builds the web bundle.
2. Packages Electron, embeds `assets/icon.ico` with `rcedit`, and builds `StealthMiniGames.exe`.
3. Uploads the `.exe` as a workflow artifact and publishes it to **GitHub Releases** so the download button above stays up to date.

> You can also trigger a fresh build anytime from the **Actions → Build Windows EXE → Run workflow** button.  
> *(For automatic release publishing on a fork, enable **Settings → Actions → General → Workflow permissions → Read and write permissions**.)*

### Option B — One-click local build on Windows
Only **[Node.js LTS](https://nodejs.org/)** is required — `build_exe.bat` automatically downloads `npm` packages, React, Vite, Electron, `electron-builder`, and `rcedit` locally inside the project folder on first run (and recovers cleanly if an install is interrupted):

```bat
build_exe.bat
```

Output: **`release\StealthMiniGames.exe`**

---

## Development & Verification

```bash
# Run game logic, Minimax proof & word-bank unit tests (17 tests)
npx --yes tsx --test src/engine/games/games.test.ts

# Type-check with TypeScript
npm run lint

# Build production web bundle (dist/)
npm run build
```

### Project Structure

```text
├── .github/workflows/
│   └── build-exe.yml          # Automated Windows .exe build & GitHub Release workflow
├── assets/
│   ├── demo.gif               # Animated preview shown at the top of README
│   ├── icon.ico               # Multi-size Windows executable & taskbar icon
│   └── icon.png               # App icon used in window & README
├── build_exe.bat              # One-click local Windows portable .exe builder
├── LICENSE                    # MIT License
├── electron/
│   ├── main.cjs               # Frameless transparent Electron window + OS drag/resize
│   └── preload.cjs            # Safe IPC bridge (window.stealthDesktop)
├── desktop/
│   ├── apply-icon.cjs         # Embeds icon.ico & metadata via rcedit
│   └── package.json           # Electron Builder configuration (portable x64)
└── src/
    ├── App.tsx                # Window shell, drag controller, stealth sizing, shortcuts
    ├── components/            # MenuGrid, GameCanvas (2× HiDPI), StatsView, GameIcon
    └── engine/                # Canvas helpers, particle/shake EffectsPool, 7 games, 6,055-word bank & tests
```

---

<div align="center">

### Enjoy quick, silent desk breaks?

**[Star this repo](https://github.com/AshwithD/Stealth-Mini-Games-using-React)** to support it · **[Download the latest `.exe`](https://github.com/AshwithD/Stealth-Mini-Games-using-React/releases/latest/download/StealthMiniGames.exe)** · **[Report a bug or suggest a game](https://github.com/AshwithD/Stealth-Mini-Games-using-React/issues)**

<sub>Released under the <a href="LICENSE">MIT License</a>.</sub>

</div>
