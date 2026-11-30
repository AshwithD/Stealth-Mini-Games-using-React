import { CANVAS, COLORS } from '../constants';
import { clearCanvas, drawCircle, drawRoundRect, drawText } from '../canvasHelpers';
import { GameEndRecord, GameInputKey, MiniGame } from './types';

export const MEMORY_SYMBOLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

interface Card {
  symbol: string;
  up: boolean;
  matched: boolean;
}

const CARD_W = 74;
const CARD_H = 60;
const CARD_GAP = 10;
const GRID_COLS = 4;
const GRID_ROWS = 4;

export class MemoryGame implements MiniGame {
  readonly key = '5' as const;
  readonly name = 'MEMORY';

  static readonly FLIP_BACK_DELAY = 0.85;

  readonly ox = Math.floor((CANVAS - (GRID_COLS * CARD_W + (GRID_COLS - 1) * CARD_GAP)) / 2);
  readonly oy = 64;

  cards: Card[] = [];
  flipped: number[] = [];
  locked = false;
  flipBackT = 0;
  moves = 0;
  elapsed = 0;

  score = 0;
  over = false;
  won = false;
  done = false;
  best = 0;
  newBest = false;

  constructor() {
    this.reset();
  }

  reset(): void {
    const deck = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    this.cards = deck.map((symbol) => ({ symbol, up: false, matched: false }));
    this.flipped = [];
    this.locked = false;
    this.flipBackT = 0;
    this.moves = 0;
    this.elapsed = 0;
    this.score = 0;
    this.over = false;
    this.won = false;
    this.done = false;
  }

  cardRect(i: number): { x: number; y: number; w: number; h: number } {
    const r = Math.floor(i / GRID_COLS);
    const c = i % GRID_COLS;
    return {
      x: this.ox + c * (CARD_W + CARD_GAP),
      y: this.oy + r * (CARD_H + CARD_GAP),
      w: CARD_W,
      h: CARD_H,
    };
  }

  hitCard(x: number, y: number): number | null {
    for (let i = 0; i < this.cards.length; i++) {
      const card = this.cards[i];
      if (card.matched || card.up) continue;
      const rect = this.cardRect(i);
      if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
        return i;
      }
    }
    return null;
  }

  flip(i: number): boolean {
    const card = this.cards[i];
    if (!card || card.up || card.matched || this.locked || this.over) return false;
    card.up = true;
    this.flipped.push(i);
    if (this.flipped.length === 2) {
      this.moves += 1;
      const [a, b] = this.flipped;
      if (this.cards[a].symbol === this.cards[b].symbol) {
        this.cards[a].matched = true;
        this.cards[b].matched = true;
        this.score += 10;
        this.flipped = [];
        if (this.cards.every((c) => c.matched)) {
          this.over = true;
          this.won = true;
        }
      } else {
        this.locked = true;
        this.flipBackT = MemoryGame.FLIP_BACK_DELAY;
      }
    }
    return true;
  }

  handleKeyDown(input: GameInputKey): void {
    if (input.key === 'Escape' || this.over) {
      this.done = true;
    }
  }

  handlePointerDown(x: number, y: number): void {
    if (this.over) {
      this.done = true;
      return;
    }
    const idx = this.hitCard(x, y);
    if (idx !== null) {
      this.flip(idx);
    }
  }

  handlePointerMove(): void {
    // Click game
  }

  update(dt: number): void {
    if (this.over) return;
    this.elapsed += dt;
    if (this.locked) {
      this.flipBackT -= dt;
      if (this.flipBackT <= 0) {
        this.locked = false;
        for (const i of this.flipped) {
          this.cards[i].up = false;
        }
        this.flipped = [];
      }
    }
  }

  recordValue(): GameEndRecord {
    return {
      value: this.moves,
      higherIsBetter: false,
      label: `MEMORY ${this.moves} moves`,
    };
  }

  draw(ctx: CanvasRenderingContext2D): void {
    clearCanvas(ctx);

    for (let i = 0; i < this.cards.length; i++) {
      const card = this.cards[i];
      const rect = this.cardRect(i);
      const cx = rect.x + rect.w / 2;
      const cy = rect.y + rect.h / 2;

      if (card.matched) {
        drawRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10, COLORS.MUTED, COLORS.GREEN, 2.5);
        drawText(ctx, card.symbol, cx, cy, 30, COLORS.DIM, {
          bold: true,
          align: 'center',
          baseline: 'middle',
        });
      } else if (card.up) {
        drawRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10, COLORS.PANEL, COLORS.ACCENT, 2.5);
        drawText(ctx, card.symbol, cx, cy, 30, COLORS.FG, {
          bold: true,
          align: 'center',
          baseline: 'middle',
        });
      } else {
        drawRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10, COLORS.PANEL, COLORS.BORDER_DIM, 2);
        drawCircle(ctx, cx, cy - 8, 5, '#464d5b');
        drawCircle(ctx, cx, cy + 8, 5, '#464d5b');
      }
    }

    drawText(ctx, `M ${this.moves}`, 16, 14, 24, COLORS.FG, { bold: true });
    drawText(ctx, `T ${Math.floor(this.elapsed)}s`, CANVAS - 16, 14, 24, COLORS.DIM, {
      bold: true,
      align: 'right',
    });
  }
}
