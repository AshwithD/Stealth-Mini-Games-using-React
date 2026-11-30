import { CANVAS, COLORS } from '../constants';
import { clearCanvas, drawBevelRect, drawCircle, drawRoundRect, drawText } from '../canvasHelpers';
import { EffectsPool } from '../effects';
import { GameEndRecord, GameInputKey, MiniGame } from './types';

export const MEMORY_SYMBOLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

const SYMBOL_COLORS: Record<string, string> = {
  A: '#58c6ff',
  B: '#f6ca5c',
  C: '#f25c5c',
  D: '#48de78',
  E: '#e879f9',
  F: '#fb923c',
  G: '#38bdf8',
  H: '#a3e635',
};

interface Card {
  symbol: string;
  up: boolean;
  matched: boolean;
  flipAnim: number; // 0 = face down, 1 = face up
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
  streak = 0;
  elapsed = 0;
  private effects = new EffectsPool(48, 8, 6);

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
    this.cards = deck.map((symbol) => ({
      symbol,
      up: false,
      matched: false,
      flipAnim: 0,
    }));
    this.flipped = [];
    this.locked = false;
    this.flipBackT = 0;
    this.moves = 0;
    this.streak = 0;
    this.elapsed = 0;
    this.score = 0;
    this.over = false;
    this.won = false;
    this.done = false;
    this.effects.clear();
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

  private clearMismatchLock(): void {
    this.locked = false;
    this.flipBackT = 0;
    for (const i of this.flipped) {
      this.cards[i].up = false;
    }
    this.flipped = [];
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
        this.streak += 1;
        this.score += 10 + (this.streak > 1 ? (this.streak - 1) * 2 : 0);

        const ra = this.cardRect(a);
        const rb = this.cardRect(b);
        const col = SYMBOL_COLORS[this.cards[a].symbol] ?? COLORS.GREEN;
        this.effects.burst(ra.x + ra.w / 2, ra.y + ra.h / 2, col, 8, { speed: 75, gravity: 40 });
        this.effects.burst(rb.x + rb.w / 2, rb.y + rb.h / 2, col, 8, { speed: 75, gravity: 40 });
        if (this.streak >= 2) {
          this.effects.popup(rb.x + rb.w / 2, rb.y + 8, `x${this.streak} STREAK`, COLORS.YELLOW, 14);
        }

        this.flipped = [];
        if (this.cards.every((c) => c.matched)) {
          this.over = true;
          this.won = true;
        }
      } else {
        this.streak = 0;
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
    // Snappy UX: clicking a new face-down card immediately closes an active mismatch
    if (this.locked) {
      this.clearMismatchLock();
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
    this.effects.update(dt);
    // Smoothly animate card flip angles
    for (const card of this.cards) {
      const target = card.up || card.matched ? 1 : 0;
      if (card.flipAnim < target) {
        card.flipAnim = Math.min(1, card.flipAnim + dt * 7);
      } else if (card.flipAnim > target) {
        card.flipAnim = Math.max(0, card.flipAnim - dt * 7);
      }
    }
    if (this.over) return;
    this.elapsed += dt;
    if (this.locked) {
      this.flipBackT -= dt;
      if (this.flipBackT <= 0) {
        this.clearMismatchLock();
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

  private drawGlyph(ctx: CanvasRenderingContext2D, symbol: string, cx: number, cy: number, color: string, dim: boolean): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.globalAlpha = dim ? 0.45 : 1;

    switch (symbol) {
      case 'A': {
        // 4-point star
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 15 : 6;
          const a = (i * Math.PI) / 4 - Math.PI / 2;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'B': {
        // Diamond
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(13, 0);
        ctx.lineTo(0, 14);
        ctx.lineTo(-13, 0);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'C': {
        // Heart
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.bezierCurveTo(-16, 2, -14, -13, 0, -5);
        ctx.bezierCurveTo(14, -13, 16, 2, 0, 12);
        ctx.fill();
        break;
      }
      case 'D': {
        // Clover / 4-leaf
        for (const [ox, oy] of [[0, -6], [6, 0], [0, 6], [-6, 0]]) {
          drawCircle(ctx, ox, oy, 6, color);
        }
        break;
      }
      case 'E': {
        // Lightning bolt
        ctx.beginPath();
        ctx.moveTo(3, -15);
        ctx.lineTo(-9, 1);
        ctx.lineTo(0, 1);
        ctx.lineTo(-4, 15);
        ctx.lineTo(9, -1);
        ctx.lineTo(0, -1);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'F': {
        // Crown
        ctx.beginPath();
        ctx.moveTo(-12, 9);
        ctx.lineTo(-12, -7);
        ctx.lineTo(-5, 0);
        ctx.lineTo(0, -10);
        ctx.lineTo(5, 0);
        ctx.lineTo(12, -7);
        ctx.lineTo(12, 9);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'G': {
        // Crescent
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0.4, Math.PI * 2 - 0.4);
        ctx.arc(5, -2, 9.5, Math.PI * 2 - 0.55, 0.55, true);
        ctx.closePath();
        ctx.fill();
        break;
      }
      default: {
        // Hexagon
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = Math.cos(a) * 13;
          const py = Math.sin(a) * 13;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        break;
      }
    }
    ctx.restore();
  }

  draw(ctx: CanvasRenderingContext2D): void {
    clearCanvas(ctx);

    for (let i = 0; i < this.cards.length; i++) {
      const card = this.cards[i];
      const rect = this.cardRect(i);
      const cx = rect.x + rect.w / 2;
      const cy = rect.y + rect.h / 2;

      const scaleX = Math.max(0.08, Math.abs(Math.cos(card.flipAnim * Math.PI)));
      const showFront = card.flipAnim >= 0.5;
      const symColor = SYMBOL_COLORS[card.symbol] ?? COLORS.FG;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scaleX, 1);

      const hw = rect.w / 2;
      const hh = rect.h / 2;

      if (showFront) {
        if (card.matched) {
          drawRoundRect(ctx, -hw, -hh, rect.w, rect.h, 10, '#222a28', COLORS.GREEN, 2.2);
          this.drawGlyph(ctx, card.symbol, 0, 0, symColor, true);
        } else {
          drawBevelRect(ctx, -hw, -hh, rect.w, rect.h, 10, '#2b303d');
          drawRoundRect(ctx, -hw, -hh, rect.w, rect.h, 10, undefined, symColor, 2.2);
          this.drawGlyph(ctx, card.symbol, 0, 0, symColor, false);
        }
        drawText(ctx, card.symbol, -hw + 7, -hh + 5, 11, card.matched ? COLORS.DIM : symColor, {
          bold: true,
        });
      } else {
        drawBevelRect(ctx, -hw, -hh, rect.w, rect.h, 10, COLORS.PANEL);
        drawRoundRect(ctx, -hw, -hh, rect.w, rect.h, 10, undefined, COLORS.BORDER_DIM, 2);
        // Subtle diamond card-back motif
        ctx.strokeStyle = '#3d4554';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(13, 0);
        ctx.lineTo(0, 13);
        ctx.lineTo(-13, 0);
        ctx.closePath();
        ctx.stroke();
        drawCircle(ctx, 0, 0, 3, '#4c5568');
      }

      ctx.restore();
    }

    drawText(ctx, `M ${this.moves}`, 16, 14, 22, COLORS.FG, { bold: true });
    if (this.streak >= 2) {
      drawText(ctx, `x${this.streak}`, CANVAS / 2, 16, 18, COLORS.YELLOW, {
        bold: true,
        align: 'center',
      });
    }
    drawText(ctx, `T ${Math.floor(this.elapsed)}s`, CANVAS - 16, 14, 22, COLORS.DIM, {
      bold: true,
      align: 'right',
    });

    this.effects.draw(ctx);
  }
}
