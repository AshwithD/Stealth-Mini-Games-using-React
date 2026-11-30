import { CANVAS, COLORS } from '../constants';
import { clearCanvas, drawCircle, drawDotRow, drawRoundRect, drawText } from '../canvasHelpers';
import { EffectsPool } from '../effects';
import { GameEndRecord, GameInputKey, MiniGame } from './types';

const BASE_LIFETIME = 3.5;
const MIN_LIFETIME = 1.35;
const RADIUS = 28;
const MARGIN = 56;
const LIVES = 3;

export class ReactionGame implements MiniGame {
  readonly key = '6' as const;
  readonly name = 'REACT';

  lives = LIVES;
  times: number[] = [];
  target: { x: number; y: number } | null = null;
  lifetime = BASE_LIFETIME;
  lifeLeft = BASE_LIFETIME;
  streak = 0;
  private effects = new EffectsPool(48, 8, 8);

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
    this.streak = 0;
    this.over = false;
    this.won = false;
    this.done = false;
    this.effects.clear();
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
    const ratio = Math.max(0, Math.min(1, this.lifeLeft / this.lifetime));
    const currentR = RADIUS * (0.45 + 0.55 * ratio) + 8;
    const dx = x - this.target.x;
    const dy = y - this.target.y;

    if (dx * dx + dy * dy <= currentR * currentR) {
      const reaction = Math.max(0.01, this.lifetime - this.lifeLeft);
      const ms = Math.round(reaction * 1000);
      this.times.push(reaction);
      this.score += 1;
      if (ms <= 650) {
        this.streak += 1;
      } else {
        this.streak = 0;
      }

      const color = ms <= 450 ? COLORS.GREEN : COLORS.YELLOW;
      this.effects.ripple(this.target.x, this.target.y, color, 10, 44, 0.32);
      this.effects.burst(this.target.x, this.target.y, color, 10, { speed: 110, gravity: 0 });
      this.effects.popup(
        this.target.x,
        this.target.y - 14,
        this.streak >= 3 ? `${ms}ms ⚡` : `${ms}ms`,
        color,
        15
      );
      this.spawnTarget();
    } else {
      // Misclick penalty: discourages blind spam-clicking
      this.streak = 0;
      this.lifeLeft = Math.max(0.05, this.lifeLeft - 0.35);
      this.effects.ripple(x, y, COLORS.RED, 4, 24, 0.25);
      this.effects.popup(x, y - 10, '-0.35s', COLORS.RED, 13, 0.45);
      this.effects.addShake(0.25);
    }
  }

  handlePointerMove(): void {
    // Click game
  }

  update(dt: number): void {
    this.effects.update(dt);
    if (this.over) return;
    this.lifeLeft -= dt;
    if (this.lifeLeft <= 0) {
      this.streak = 0;
      if (this.target) {
        this.effects.ripple(this.target.x, this.target.y, COLORS.RED, 12, 42, 0.35);
        this.effects.popup(this.target.x, this.target.y - 10, 'MISS', COLORS.RED, 15);
      }
      this.effects.addShake(0.45);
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
    const shake = this.effects.getShakeOffset();
    ctx.save();
    ctx.translate(shake.x, shake.y);

    // Tactical radar arena
    drawRoundRect(ctx, 10, 10, CANVAS - 20, CANVAS - 20, 14, '#1e2128', '#2f3440', 1.5);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(CANVAS / 2, CANVAS / 2, 66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CANVAS / 2, CANVAS / 2, 122, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(CANVAS / 2, 44);
    ctx.lineTo(CANVAS / 2, CANVAS - 44);
    ctx.moveTo(26, CANVAS / 2);
    ctx.lineTo(CANVAS - 26, CANVAS / 2);
    ctx.stroke();

    if (this.target && !this.over) {
      const ratio = Math.max(0, Math.min(1, this.lifeLeft / this.lifetime));
      const r = Math.round(RADIUS * (0.45 + 0.55 * ratio));
      const { x, y } = this.target;
      const ringColor = ratio > 0.45 ? COLORS.YELLOW : COLORS.RED;

      // Soft outer aura
      drawCircle(ctx, x, y, r + 9, 'rgba(48, 52, 60, 0.85)');
      // Countdown arc
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(x, y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();

      // Core dot + specular bullseye
      drawCircle(ctx, x, y, r, ringColor);
      drawCircle(ctx, x, y, Math.max(4, Math.round(r / 3.8)), COLORS.FG);
    }

    this.effects.draw(ctx);
    ctx.restore();

    drawText(ctx, `R ${this.score}`, 18, 16, 22, COLORS.FG, { bold: true });
    const ms = this.bestReactionMs();
    if (ms !== null) {
      drawText(ctx, `BEST ${ms}ms`, CANVAS - 18, 18, 17, COLORS.ACCENT, {
        bold: true,
        align: 'right',
      });
    }
    drawDotRow(ctx, LIVES, this.lives, CANVAS / 2, CANVAS - 24, 8, 14, COLORS.GREEN, '#464a54');
  }
}
