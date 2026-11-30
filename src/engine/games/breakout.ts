import { CANVAS, COLORS } from '../constants';
import { clearCanvas, drawCircle, drawDotRow, drawRoundRect, drawText } from '../canvasHelpers';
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
  speed = 195; // px/s
  launched = false;
  lives = 3;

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
    this.speed = 195;
    this.lives = 3;
    this.score = 0;
    this.over = false;
    this.won = false;
    this.done = false;
    this.placeBall();
  }

  private placeBall(): void {
    this.launched = false;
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
    const angle = (Math.random() - 0.5) * 1.1; // -0.55 to +0.55 rad from straight up
    const safeAngle = Math.abs(angle) < 0.18 ? (angle < 0 ? -0.25 : 0.25) : angle;
    this.vx = this.speed * Math.sin(safeAngle);
    this.vy = -this.speed * Math.cos(safeAngle);
  }

  clampPaddle(): void {
    this.paddleX = Math.max(PLAY_OX, Math.min(PLAY_OX + PLAY_W - PADDLE_W, this.paddleX));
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
      this.paddleX -= 22;
      this.clampPaddle();
    } else if (lower === 'd' || input.key === 'ArrowRight') {
      this.paddleX += 22;
      this.clampPaddle();
    } else if (input.key === ' ') {
      this.launch();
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
    // Fixed from Python bug: only move paddle when no drag button is held (buttons === 0)
    if (buttons === 0 && !this.over) {
      this.paddleX = x - PADDLE_W / 2;
      this.clampPaddle();
    }
  }

  update(dt: number): void {
    if (this.over) return;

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

    // Gentle speed ramp
    this.speed = Math.min(310, 195 + this.score * 0.35);
    const vmag = Math.hypot(this.vx, this.vy);
    if (vmag > 0) {
      this.vx = (this.vx / vmag) * this.speed;
      this.vy = (this.vy / vmag) * this.speed;
    }

    let bx = this.ball.x + this.vx * dt;
    let by = this.ball.y + this.vy * dt;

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
      by = this.paddleY - BALL_R - 1;
      const offset = (bx - (this.paddleX + PADDLE_W / 2)) / (PADDLE_W / 2);
      const clamped = Math.max(-1, Math.min(1, offset));
      const angle = clamped * 1.05;
      this.vx = this.speed * Math.sin(angle);
      this.vy = -this.speed * Math.cos(angle);
    }

    // Brick collision
    for (const brick of this.bricks) {
      if (!brick.alive) continue;
      if (
        bx + BALL_R >= brick.x &&
        bx - BALL_R <= brick.x + BRICK_W &&
        by + BALL_R >= brick.y &&
        by - BALL_R <= brick.y + BRICK_H
      ) {
        brick.alive = false;
        this.score += 10 * (brick.row + 1);
        const ox = Math.min(bx + BALL_R, brick.x + BRICK_W) - Math.max(bx - BALL_R, brick.x);
        const oy = Math.min(by + BALL_R, brick.y + BRICK_H) - Math.max(by - BALL_R, brick.y);
        if (ox < oy) {
          this.vx = -this.vx;
          bx += Math.sign(this.vx) * 2;
        } else {
          this.vy = -this.vy;
          by += Math.sign(this.vy) * 2;
        }
        break;
      }
    }

    // Below paddle
    if (by - BALL_R > PLAY_OY + PLAY_H) {
      this.lives -= 1;
      if (this.lives <= 0) {
        this.over = true;
      } else {
        this.placeBall();
      }
      return;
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
    drawRoundRect(ctx, PLAY_OX - 6, PLAY_OY - 6, PLAY_W + 12, PLAY_H + 12, 12, COLORS.MUTED);

    for (const brick of this.bricks) {
      if (brick.alive) {
        drawRoundRect(
          ctx,
          brick.x,
          brick.y,
          BRICK_W,
          BRICK_H,
          3,
          BRICK_COLORS[brick.row % BRICK_COLORS.length]
        );
      }
    }

    drawRoundRect(ctx, this.paddleX, this.paddleY, PADDLE_W, PADDLE_H, 6, COLORS.ACCENT);
    drawCircle(ctx, this.ball.x, this.ball.y, BALL_R, COLORS.FG);

    drawText(ctx, `B ${this.score}`, 16, 12, 24, COLORS.FG, { bold: true });
    drawDotRow(ctx, 3, this.lives, CANVAS / 2, 22, 7, 12, COLORS.GREEN, '#464a54');

    if (!this.launched && !this.over) {
      drawText(ctx, 'SPACE / CLICK', CANVAS - 16, 16, 14, COLORS.DIM, {
        bold: true,
        align: 'right',
      });
    }
  }
}
