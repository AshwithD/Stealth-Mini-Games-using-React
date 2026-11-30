import { CANVAS, COLORS } from '../constants';
import { clearCanvas, drawCircle, drawRoundRect, drawText } from '../canvasHelpers';
import { GameEndRecord, GameInputKey, MiniGame } from './types';

interface Pipe {
  x: number;
  gapY: number;
  gap: number;
  passed: boolean;
}

export class FlapGame implements MiniGame {
  readonly key = '4' as const;
  readonly name = 'FLAP';

  readonly birdW = 36;
  readonly birdH = 28;
  readonly gx = 92;
  readonly gravity = 760; // px/s^2
  readonly jumpVel = -285; // px/s
  readonly maxFall = 320; // px/s
  readonly pipeW = 46;

  y = CANVAS * 0.42;
  vy = 0;
  grace = 2.0; // seconds of start grace
  pipes: Pipe[] = [];
  spawnTimer = 1.4;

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
    this.y = CANVAS * 0.42;
    this.vy = this.jumpVel * 0.75;
    this.grace = 2.0;
    this.pipes = [];
    this.spawnTimer = 1.3;
    this.score = 0;
    this.over = false;
    this.won = false;
    this.done = false;
  }

  private speed(): number {
    return Math.min(148, 96 + this.score * 2.2);
  }

  private gap(): number {
    return Math.max(112, 172 - this.score * 1.4);
  }

  private spawnInterval(): number {
    return Math.max(1.45, 2.05 - this.score * 0.015);
  }

  private createPipe(): Pipe {
    const gap = this.gap();
    const minC = gap / 2 + 24;
    const maxC = CANVAS - 26 - gap / 2 - 20;
    const gapY = minC + Math.random() * Math.max(10, maxC - minC);
    return { x: CANVAS + 14, gapY, gap, passed: false };
  }

  flap(): void {
    if (!this.over) {
      this.vy = this.jumpVel;
    }
  }

  handleKeyDown(input: GameInputKey): void {
    if (input.key === 'Escape') {
      this.done = true;
      return;
    }
    if (this.over) {
      this.done = true;
      return;
    }
    const lower = input.key.toLowerCase();
    if (input.key === ' ' || input.key === 'ArrowUp' || lower === 'w') {
      this.flap();
    }
  }

  handlePointerDown(): void {
    if (this.over) {
      this.done = true;
    } else {
      this.flap();
    }
  }

  handlePointerMove(): void {
    // Tap/click game
  }

  update(dt: number): void {
    if (this.over) return;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.pipes.push(this.createPipe());
      this.spawnTimer = this.spawnInterval();
    }

    this.y += this.vy * dt;
    this.vy = Math.min(this.maxFall, this.vy + this.gravity * dt);

    const spd = this.speed();
    for (const p of this.pipes) {
      p.x -= spd * dt;
      if (!p.passed && p.x + this.pipeW < this.gx) {
        p.passed = true;
        this.score += 1;
      }
    }
    this.pipes = this.pipes.filter((p) => p.x + this.pipeW > -10);

    if (this.grace > 0) {
      this.grace = Math.max(0, this.grace - dt);
      this.y = Math.max(18, Math.min(CANVAS - this.birdH - 30, this.y));
      return;
    }

    if (this.y < 2 || this.y > CANVAS - this.birdH - 18) {
      this.over = true;
      return;
    }

    // Slightly forgiving inset hitbox
    const bx = this.gx + 3;
    const by = this.y + 3;
    const bw = this.birdW - 6;
    const bh = this.birdH - 6;

    for (const p of this.pipes) {
      const topBottom = p.gapY - p.gap / 2;
      const botTop = p.gapY + p.gap / 2;
      const overlapX = bx + bw > p.x && bx < p.x + this.pipeW;
      if (overlapX && (by < topBottom || by + bh > botTop)) {
        this.over = true;
        return;
      }
    }
  }

  recordValue(): GameEndRecord {
    return {
      value: this.score,
      higherIsBetter: true,
      label: `${this.name} ${this.score}`,
    };
  }

  draw(ctx: CanvasRenderingContext2D): void {
    clearCanvas(ctx);

    // Subtle background texture dots
    for (const [dx, dy] of [
      [58, 66],
      [300, 88],
      [170, 46],
      [320, 180],
    ]) {
      drawCircle(ctx, dx, dy, 5, '#343842');
    }

    // Pipes
    for (const p of this.pipes) {
      const topH = Math.max(0, p.gapY - p.gap / 2 - 8);
      const botY = p.gapY + p.gap / 2;
      const botH = Math.max(0, CANVAS - 22 - botY);
      drawRoundRect(ctx, p.x, 8, this.pipeW, topH, 6, COLORS.GREEN);
      drawRoundRect(ctx, p.x, botY, this.pipeW, botH, 6, COLORS.GREEN);
    }

    // Ground
    const ground = CANVAS - 22;
    drawRoundRect(ctx, 10, ground, CANVAS - 20, 10, 4, COLORS.GRID_D);
    ctx.strokeStyle = COLORS.DIM;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, ground);
    ctx.lineTo(CANVAS - 10, ground);
    ctx.stroke();

    // Tilting bird
    const angle = Math.max(-0.42, Math.min(1.05, this.vy / 360));
    const cx = this.gx + this.birdW / 2;
    const cy = this.y + this.birdH / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    // Body
    ctx.fillStyle = this.grace > 0 ? '#ffe082' : COLORS.YELLOW;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.birdW / 2, this.birdH / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eye
    drawCircle(ctx, 7, -4, 4, '#1e1e1e');
    drawCircle(ctx, 8, -5, 1.4, '#ffffff');
    // Wing hint
    ctx.fillStyle = '#e0aa38';
    ctx.beginPath();
    ctx.ellipse(-5, 3, 7, 4, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawText(ctx, `F ${this.score}`, 16, 12, 24, COLORS.FG, { bold: true });
    if (this.grace > 0) {
      drawText(ctx, 'READY', CANVAS - 16, 15, 16, COLORS.ACCENT, {
        bold: true,
        align: 'right',
      });
    }
  }
}
