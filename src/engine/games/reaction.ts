import { CANVAS, COLORS } from '../constants';
import { clearCanvas, drawCircle, drawDotRow, drawRoundRect, drawText } from '../canvasHelpers';
import { GameEndRecord, GameInputKey, MiniGame } from './types';

const BASE_LIFETIME = 3.5;
const MIN_LIFETIME = 1.4;
const RADIUS = 28;
const MARGIN = 54;
const LIVES = 3;

export class ReactionGame implements MiniGame {
  readonly key = '6' as const;
  readonly name = 'REACT';

  lives = LIVES;
  times: number[] = [];
  target: { x: number; y: number } | null = null;
  lifetime = BASE_LIFETIME;
  lifeLeft = BASE_LIFETIME;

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
    this.score = 0;
    this.lives = LIVES;
    this.times = [];
    this.over = false;
    this.won = false;
    this.done = false;
    this.spawnTarget();
  }

  private computeLifetime(): number {
    return Math.max(MIN_LIFETIME, BASE_LIFETIME - this.score * 0.08);
  }

  spawnTarget(): void {
    this.lifetime = this.computeLifetime();
    this.lifeLeft = this.lifetime;
    const x = MARGIN + Math.random() * (CANVAS - MARGIN * 2);
    const y = MARGIN + 18 + Math.random() * (CANVAS - MARGIN * 2 - 42);
    this.target = { x, y };
  }

  bestReactionMs(): number | null {
    if (this.times.length === 0) return null;
    return Math.round(Math.min(...this.times) * 1000);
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
    if (!this.target) return;
    const dx = x - this.target.x;
    const dy = y - this.target.y;
    if (dx * dx + dy * dy <= (RADIUS + 4) * (RADIUS + 4)) {
      this.times.push(Math.max(0.01, this.lifetime - this.lifeLeft));
      this.score += 1;
      this.spawnTarget();
    }
  }

  handlePointerMove(): void {
    // Click game
  }

  update(dt: number): void {
    if (this.over) return;
    this.lifeLeft -= dt;
    if (this.lifeLeft <= 0) {
      this.lives -= 1;
      if (this.lives <= 0) {
        this.lifeLeft = 0;
        this.over = true;
      } else {
        this.spawnTarget();
      }
    }
  }

  recordValue(): GameEndRecord {
    const ms = this.bestReactionMs();
    const label = ms !== null ? `${this.name} ${this.score} · ${ms}ms` : `${this.name} ${this.score}`;
    return {
      value: this.score,
      higherIsBetter: true,
      label,
    };
  }

  draw(ctx: CanvasRenderingContext2D): void {
    clearCanvas(ctx);
    drawRoundRect(ctx, 10, 10, CANVAS - 20, CANVAS - 20, 14, '#20232a');

    if (this.target && !this.over) {
      const ratio = Math.max(0, Math.min(1, this.lifeLeft / this.lifetime));
      const r = Math.round(RADIUS * (0.45 + 0.55 * ratio));
      const { x, y } = this.target;
      drawCircle(ctx, x, y, r + 8, '#30343c');
      drawCircle(ctx, x, y, r, ratio > 0.45 ? COLORS.YELLOW : COLORS.RED);
      drawCircle(ctx, x, y, Math.max(4, Math.round(r / 4)), COLORS.FG);
    }

    drawText(ctx, `R ${this.score}`, 18, 16, 24, COLORS.FG, { bold: true });
    const ms = this.bestReactionMs();
    if (ms !== null) {
      drawText(ctx, `BEST ${ms}ms`, CANVAS - 18, 18, 18, COLORS.ACCENT, {
        bold: true,
        align: 'right',
      });
    }
    drawDotRow(ctx, LIVES, this.lives, CANVAS / 2, CANVAS - 24, 8, 14, COLORS.GREEN, '#464a54');
  }
}
