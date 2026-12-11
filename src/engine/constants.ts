export const CANVAS = 360;
export const STEALTH_PX = 114; // ~3 cm at 38 px/cm
export const DRAG_THRESHOLD = 6;

export const COLORS = {
  BG: '#17191f',
  FG: '#eceff6',
  DIM: '#78808c',
  ACCENT: '#58c6ff',
  GREEN: '#48de78',
  GREEN_HEAD: '#78f0a0',
  GREEN_BODY: '#2ea858',
  RED: '#f25c5c',
  YELLOW: '#f6ca5c',
  PANEL: '#262a34',
  FRAME: '#606a80',
  MUTED: '#343842',
  GRID_D: '#2c303a',
  BORDER_DIM: '#3c424e',
} as const;

export const TILE_COLORS: Record<number, string> = {
  2: '#e6e8ee',
  4: '#d8d0c0',
  8: '#f6c280',
  16: '#f09260',
  32: '#ec6a54',
  64: '#e6544a',
  128: '#ee84a6',
  256: '#ec74ba',
  512: '#e864ce',
  1024: '#e45ce2',
  2048: '#fab054',
  4096: '#fa9c40',
};

export type GameKey = '1' | '2' | '3' | '4' | '5' | '6' | '7';

export type IconKind =
  | 'snake'
  | 'type'
  | 'tictactoe'
  | 'flap'
  | 'memory'
  | 'react'
  | 'break'
  | 'stats'
  | 'quit';

export interface GameMeta {
  key: GameKey;
  name: string;
  label: string;
  icon: IconKind;
  desc: string;
  controls: string;
  lowerIsBetter?: boolean;
}

export const GAME_META: GameMeta[] = [
  {
    key: '1',
    name: 'SNAKE',
    label: 'SNAKE',
    icon: 'snake',
    desc: "Eat food, grow longer, don't bite yourself",
    controls: 'WASD / Arrows · M mode · P pause · Esc menu',
  },
  {
    key: '2',
    name: 'TYPE',
    label: 'TYPE',
    icon: 'type',
    desc: 'Type the words fast — looks like real work',
    controls: 'Type A–Z · Esc menu',
  },
  {
    key: '3',
    name: 'TIC TAC',
    label: 'TIC TAC',
    icon: 'tictactoe',
    desc: 'Play X vs O against a Minimax AI',
    controls: 'Click / 1–9 / Arrows · M difficulty · P pause · Esc menu',
  },
  {
    key: '4',
    name: 'FLAP',
    label: 'FLAP',
    icon: 'flap',
    desc: 'Tap to fly between the pipes',
    controls: 'Space / ↑ / W / Click · P pause · Esc menu',
  },
  {
    key: '5',
    name: 'MEMORY',
    label: 'MEMORY',
    icon: 'memory',
    desc: 'Flip cards, match all pairs in fewest moves',
    controls: 'Click cards · P pause · Esc menu',
    lowerIsBetter: true,
  },
  {
    key: '6',
    name: 'REACT',
    label: 'REACT',
    icon: 'react',
    desc: 'Click the dot before it disappears',
    controls: 'Click dot · P pause · Esc menu',
  },
  {
    key: '7',
    name: 'BREAK',
    label: 'BREAK',
    icon: 'break',
    desc: 'Break all the bricks with the paddle',
    controls: 'Mouse / A–D · Space / Click launch · P pause',
  },
];
