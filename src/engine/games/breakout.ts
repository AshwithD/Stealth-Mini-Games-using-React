import { CANVAS, COLORS } from '../constants';
import {
  clearCanvas,
  drawBevelRect,
  drawCircle,
  drawDotRow,
  drawRoundRect,
  drawText,
} from '../canvasHelpers';
import { EffectsPool } from '../effects';
import { GameEndRecord, GameInputKey, MiniGame } from './types';

interface Brick {
  x: number;
  y: number;
  row: number;
  alive: boolean;
}

const COLS = 7;
const ROWS = 4;
const BRICK_W = 40;
const BRICK_H = 16;
const BRICK_GAP = 4;
const PLAY_OX = 16;
const PLAY_OY = 44;
const PLAY_W = 328;
const PLAY_H = 300;
const PADDLE_W = 78;
const PADDLE_H = 12;
const PADDLE_SPEED = 330;
const BALL_R = 6;
const BRICK_COLORS = ['#f8b46e', '#f68e62', '#f0705c', '#ea5248'];

export class BreakoutGame implements MiniGame {
  readonly key = '7' as const;
  readonly name = 'BREAK';

  bricks: Brick[] = [];
  paddleX = PLAY_OX + PLAY_W / 2 - PADDLE_W / 2;
  readonly paddleY = PLAY_OY + PLAY_H - 18;
  ball = { x: 0, y: 0 };
  vx = 0;
  vy = 0;
  speed = 200;
  launched = false;
  lives = 3;
  rally = 0;

  private heldLeft = false;
  private heldRight = false;
  private paddleFlash = 0;
  private trail: Array<{ x: number; y: number }> = [];
  private effects = new EffectsPool(72, 12, 6);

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
    this.bricks = [];
    const totalBricksW = COLS * BRICK_W + (COLS - 1) * BRICK_GAP;
    const startX = PLAY_OX + Math.floor((PLAY_W - totalBricksW) / 2);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        this.bricks.push({
          x: startX + c * (BRICK_W + BRICK_GAP),
          y: PLAY_OY + 16 + r * (BRICK_H + BRICK_GAP),
          row: r,
          alive: true,
        });
      }
    }
    this.paddleX = PLAY_OX + PLAY_W / 2 - PADDLE_W / 2;
    this.speed = 200;
    this.lives = 3;
    this.rally = 0;
    this.heldLeft = false;
    this.heldRight = false;
    this.paddleFlash = 0;
    this.trail = [];
    this.score = 0;
    this.over = false;
    this.won = false;
    this.done = false;
    this.effects.clear();
    this.placeBall();
  }

  private placeBall(): void {
    this.launched = false;
    this.rally = 0;
    this.trail = [];
    this.ball = {
      x: this.paddleX + PADDLE_W / 2,
      y: this.paddleY - BALL_R - 2,
    };
    this.vx = 0;
    this.vy = 0;
  }

  launch(): void {
    if (this.launched || this.over) return;
    this.launched = true;
    const angle = (Math.random() - 0.5) * 1.1;
    const safeAngle = Math.abs(angle) < 0.18 ? (angle < 0 ? -0.25 : 0.25) : angle;
    this.vx = this.speed * Math.sin(safeAngle);
    this.vy = -this.speed * Math.cos(safeAngle);
  }

  clampPaddle(): void {
    this.paddleX = Math.max(PLAY_OX, Math.min(PLAY_OX + PLAY_W - PADDLE_W, this.paddleX));
  }

  private enforceMinVertical(): void {
    const vmag = Math.hypot(this.vx, this.vy);
    if (vmag <= 0) return;
    const minVy = vmag * 0.28;
    if (Math.abs(this.vy) < minVy) {
      const signY = this.vy >= 0 ? 1 : -1;
      const signX = this.vx >= 0 ? 1 : -1;
      this.vy = signY * minVy;
      this.vx = signX * Math.sqrt(Math.max(0, vmag * vmag - minVy * minVy));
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
    if (lower === 'a' || input.key === 'ArrowLeft') {
      this.heldLeft = true;
      this.paddleX -= 16;
      this.clampPaddle();
    } else if (lower === 'd' || input.key === 'ArrowRight') {
      this.heldRight = true;
      this.paddleX += 16;
      this.clampPaddle();
    } else if (input.key === ' ') {
      this.launch();
    }
  }

  handleKeyUp(input: GameInputKey): void {
    const lower = input.key.toLowerCase();
    if (lower === 'a' || input.key === 'ArrowLeft') {
      this.heldLeft = false;
    } else if (lower === 'd' || input.key === 'ArrowRight') {
      this.heldRight = false;
    }
  }

  handlePointerDown(): void {
    if (this.over) {
      this.done = true;
    } else {
      this.launch();
    }
  }

  handlePointerMove(x: number, _y: number, buttons: number): void {
    if (buttons === 0 && !this.over) {
      this.paddleX = x - PADDLE_W / 2;
      this.clampPaddle();
    }
  }

  update(dt: number): void {
    this.effects.update(dt);
    this.paddleFlash = Math.max(0, this.paddleFlash - dt * 5);
    if (this.over) return;

    if (this.heldLeft && !this.heldRight) {
      this.paddleX -= PADDLE_SPEED * dt;
      this.clampPaddle();
    } else if (this.heldRight && !this.heldLeft) {
      this.paddleX += PADDLE_SPEED * dt;
      this.clampPaddle();
    }

    if (!this.bricks.some((b) => b.alive)) {
      this.over = true;
      this.won = true;
      return;
    }

    if (!this.launched) {
      this.ball = {
        x: this.paddleX + PADDLE_W / 2,
        y: this.paddleY - BALL_R - 2,
      };
      return;
    }

    this.speed = Math.min(320, 200 + this.score * 0.3);
    const vmag = Math.hypot(this.vx, this.vy);
    if (vmag > 0) {
      this.vx = (this.vx / vmag) * this.speed;
      this.vy = (this.vy / vmag) * this.speed;
    }

    // Record motion trail
    this.trail.unshift({ x: this.ball.x, y: this.ball.y });
    if (this.trail.length > 7) {
      this.trail.pop();
    }

    // Sub-step physics so fast balls never tunnel through bricks or paddle
    const travel = this.speed * dt;
    const steps = Math.max(1, Math.ceil(travel / 4));
    const subDt = dt / steps;

    let bx = this.ball.x;
    let by = this.ball.y;

    for (let s = 0; s < steps; s++) {
      bx += this.vx * subDt;
      by += this.vy * subDt;

      // Walls
      if (bx - BALL_R < PLAY_OX) {
        bx = PLAY_OX + BALL_R;
        this.vx = Math.abs(this.vx);
      } else if (bx + BALL_R > PLAY_OX + PLAY_W) {
        bx = PLAY_OX + PLAY_W - BALL_R;
        this.vx = -Math.abs(this.vx);
      }
      if (by - BALL_R < PLAY_OY) {
        by = PLAY_OY + BALL_R;
        this.vy = Math.abs(this.vy);
      }

      // Paddle bounce
      if (
        this.vy > 0 &&
        bx + BALL_R >= this.paddleX &&
        bx - BALL_R <= this.paddleX + PADDLE_W &&
        by + BALL_R >= this.paddleY &&
        by - BALL_R <= this.paddleY + PADDLE_H
      ) {
        by = this.paddleY - BALL_R - 0.5;
        const offset = (bx - (this.paddleX + PADDLE_W / 2)) / (PADDLE_W / 2);
        const clamped = Math.max(-1, Math.min(1, offset));
        const angle = clamped * 1.05;
        this.vx = this.speed * Math.sin(angle);
        this.vy = -this.speed * Math.cos(angle);
        this.rally = 0;
        this.paddleFlash = 1;
        this.effects.burst(bx, this.paddleY, COLORS.ACCENT, 5, {
          speed: 65,
          size: 2.2,
          life: 0.25,
          gravity: 90,
        });
      }

      // Circle-vs-AABB brick collision
      for (const brick of this.bricks) {
        if (!brick.alive) continue;
        const closestX = Math.max(brick.x, Math.min(bx, brick.x + BRICK_W));
        const closestY = Math.max(brick.y, Math.min(by, brick.y + BRICK_H));
        const dx = bx - closestX;
        const dy = by - closestY;
        if (dx * dx + dy * dy <= BALL_R * BALL_R) {
          brick.alive = false;
          this.rally += 1;
          const bonus = this.rally > 1 ? Math.min(20, (this.rally - 1) * 4) : 0;
          const pts = 10 * (brick.row + 1) + bonus;
          this.score += pts;

          const bCol = BRICK_COLORS[brick.row % BRICK_COLORS.length];
          const cx = brick.x + BRICK_W / 2;
          const cy = brick.y + BRICK_H / 2;
          this.effects.burst(cx, cy, bCol, 9, { speed: 105, size: 3 });
          this.effects.popup(
            cx,
            cy,
            this.rally >= 3 ? `+${pts} x${this.rally}` : `+${pts}`,
            this.rally >= 3 ? COLORS.YELLOW : bCol,
            14,
            0.55
          );
          this.effects.addShake(0.22);

          if (Math.abs(dx) > Math.abs(dy)) {
            this.vx = dx >= 0 ? Math.abs(this.vx) : -Math.abs(this.vx);
          } else {
            this.vy = dy >= 0 ? Math.abs(this.vy) : -Math.abs(this.vy);
          }
          this.enforceMinVertical();
          break;
        }
      }

      // Below paddle
      if (by - BALL_R > PLAY_OY + PLAY_H) {
        this.lives -= 1;
        this.effects.burst(bx, PLAY_OY + PLAY_H - 4, COLORS.RED, 12, { speed: 120 });
        this.effects.addShake(0.55);
        if (this.lives <= 0) {
          this.over = true;
        } else {
          this.placeBall();
        }
        return;
      }
    }

    this.ball = { x: bx, y: by };

    if (!this.bricks.some((b) => b.alive)) {
      this.over = true;
      this.won = true;
    }
  }

  recordValue(): GameEndRecord {
    return {
      value: this.score,
      higherIsBetter: true,
      label: this.won ? `BREAK ${this.score} · WIN` : `BREAK ${this.score}`,
    };
  }

  draw(ctx: CanvasRenderingContext2D): void {
    clearCanvas(ctx);
    const shake = this.effects.getShakeOffset();
    ctx.save();
    ctx.translate(shake.x, shake.y);

    drawRoundRect(
      ctx,
      PLAY_OX - 6,
      PLAY_OY - 6,
      PLAY_W + 12,
      PLAY_H + 12,
      12,
      '#282c36',
      '#3c424f',
      1.5
    );

    // Beveled bricks
    for (const brick of this.bricks) {
      if (brick.alive) {
        drawBevelRect(
          ctx,
          brick.x,
          brick.y,
          BRICK_W,
          BRICK_H,
          3.5,
          BRICK_COLORS[brick.row % BRICK_COLORS.length]
        );
      }
    }

    // Ball trail
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const pt = this.trail[i];
      const frac = 1 - i / this.trail.length;
      ctx.save();
      ctx.globalAlpha = frac * 0.32;
      drawCircle(ctx, pt.x, pt.y, BALL_R * (0.4 + 0.55 * frac), COLORS.ACCENT);
      ctx.restore();
    }

    // Paddle with bounce flash & end caps
    const paddleCol = this.paddleFlash > 0.2 ? '#9ce0ff' : COLORS.ACCENT;
    drawBevelRect(ctx, this.paddleX, this.paddleY, PADDLE_W, PADDLE_H, 6, paddleCol);
    drawRoundRect(ctx, this.paddleX + 4, this.paddleY + 3, 8, PADDLE_H - 6, 3, '#d7f4ff');
    drawRoundRect(ctx, this.paddleX + PADDLE_W - 12, this.paddleY + 3, 8, PADDLE_H - 6, 3, '#d7f4ff');

    // Ball
    drawCircle(ctx, this.ball.x, this.ball.y, BALL_R + 2, 'rgba(88, 198, 255, 0.25)');
    drawCircle(ctx, this.ball.x, this.ball.y, BALL_R, COLORS.FG);

    this.effects.draw(ctx);
    ctx.restore();

    drawText(ctx, `B ${this.score}`, 16, 12, 22, COLORS.FG, { bold: true });
    drawDotRow(ctx, 3, this.lives, CANVAS / 2, 22, 7, 12, COLORS.GREEN, '#464a54');

    if (!this.launched && !this.over) {
      drawText(ctx, 'SPACE / CLICK', CANVAS - 16, 16, 14, COLORS.DIM, {
        bold: true,
        align: 'right',
      });
    } else if (this.rally >= 2) {
      drawText(ctx, `x${this.rally}`, CANVAS - 16, 14, 17, COLORS.YELLOW, {
        bold: true,
        align: 'right',
      });
    }
  }
}
