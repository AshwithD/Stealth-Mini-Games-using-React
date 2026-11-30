import { CANVAS, COLORS } from '../constants';
import { clearCanvas, drawCircle, drawRoundRect, drawText } from '../canvasHelpers';
import { GameEndRecord, GameInputKey, MiniGame } from './types';

export type SnakeMode = 'wrap' | 'walls';

interface Point {
  x: number;
  y: number;
}

export class SnakeGame implements MiniGame {
  readonly key = '1' as const;
  readonly name = 'SNAKE';

  readonly cells = 8;
  readonly cell = 42;
  readonly ox = 18;
  readonly oy = 18;

  body: Point[] = [];
  pos: Point[] = [];
  dir: Point = { x: 1, y: 0 };
  private steppedDir: Point = { x: 1, y: 0 };
  private stepTimer = 0;
  private elapsed = 0;

  mode: SnakeMode = 'wrap';
  food: { cell: Point | null; golden: boolean } = { cell: null, golden: false };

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
    const mid = Math.floor(this.cells / 2);
    this.body = [
      { x: mid, y: mid },
      { x: mid - 1, y: mid },
      { x: mid - 2, y: mid },
    ];
    this.pos = this.body.map((seg) => this.center(seg.x, seg.y));
    this.dir = { x: 1, y: 0 };
    this.steppedDir = { x: 1, y: 0 };
    this.stepTimer = 0.2;
    this.elapsed = 0;
    this.score = 0;
    this.mode = 'wrap';
    this.over = false;
    this.won = false;
    this.done = false;
    this.food = this.spawnFood();
  }

  private center(x: number, y: number): Point {
    return {
      x: this.ox + (x + 0.5) * this.cell,
      y: this.oy + (y + 0.5) * this.cell,
    };
  }

  private spawnFood(): { cell: Point | null; golden: boolean } {
    const free: Point[] = [];
    for (let x = 0; x < this.cells; x++) {
      for (let y = 0; y < this.cells; y++) {
        if (!this.body.some((seg) => seg.x === x && seg.y === y)) {
          free.push({ x, y });
        }
      }
    }
    if (free.length === 0) {
      return { cell: null, golden: false };
    }
    const chosen = free[Math.floor(Math.random() * free.length)];
    return { cell: chosen, golden: Math.random() < 0.15 };
  }

  private stepInterval(): number {
    // Base ~0.20s per cell, gently accelerating down to 0.115s
    return Math.max(0.115, 0.2 - Math.floor(this.score / 20) * 0.015);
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
    if (lower === 'm') {
      this.mode = this.mode === 'wrap' ? 'walls' : 'wrap';
      return;
    }
    let nd: Point | null = null;
    if (input.key === 'ArrowUp' || lower === 'w') nd = { x: 0, y: -1 };
    else if (input.key === 'ArrowDown' || lower === 's') nd = { x: 0, y: 1 };
    else if (input.key === 'ArrowLeft' || lower === 'a') nd = { x: -1, y: 0 };
    else if (input.key === 'ArrowRight' || lower === 'd') nd = { x: 1, y: 0 };

    if (nd && (nd.x !== -this.steppedDir.x || nd.y !== -this.steppedDir.y)) {
      this.dir = nd;
    }
  }

  handlePointerDown(): void {
    if (this.over) {
      this.done = true;
    }
  }

  handlePointerMove(): void {
    // Snake is keyboard-controlled
  }

  update(dt: number): void {
    if (this.over) return;
    this.elapsed += dt;
    this.stepTimer -= dt;
    while (this.stepTimer <= 0 && !this.over) {
      this.step();
      this.stepTimer += this.stepInterval();
    }
    // Smooth interpolation toward grid targets, snapping cleanly across wraps
    const blend = Math.min(1, dt * 16);
    for (let i = 0; i < this.body.length; i++) {
      const target = this.center(this.body[i].x, this.body[i].y);
      const cur = this.pos[i] ?? target;
      const dist = Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y);
      if (dist > this.cell * 2.2) {
        this.pos[i] = { ...target };
      } else {
        this.pos[i] = {
          x: cur.x + (target.x - cur.x) * blend,
          y: cur.y + (target.y - cur.y) * blend,
        };
      }
    }
  }

  step(): void {
    this.steppedDir = { ...this.dir };
    let hx = this.body[0].x + this.dir.x;
    let hy = this.body[0].y + this.dir.y;

    let wrapped = false;
    if (this.mode === 'wrap') {
      if (hx < 0 || hx >= this.cells || hy < 0 || hy >= this.cells) {
        wrapped = true;
      }
      hx = (hx + this.cells) % this.cells;
      hy = (hy + this.cells) % this.cells;
    } else if (hx < 0 || hy < 0 || hx >= this.cells || hy >= this.cells) {
      this.over = true;
      return;
    }

    const eating = this.food.cell !== null && hx === this.food.cell.x && hy === this.food.cell.y;
    const checkSegments = eating ? this.body : this.body.slice(0, -1);
    if (checkSegments.some((seg) => seg.x === hx && seg.y === hy)) {
      this.over = true;
      return;
    }

    const newHeadPos = wrapped ? this.center(hx, hy) : { ...this.pos[0] };
    this.pos.unshift(newHeadPos);
    this.body.unshift({ x: hx, y: hy });

    if (eating) {
      this.score += this.food.golden ? 5 : 1;
      this.food = this.spawnFood();
      if (this.food.cell === null) {
        this.won = true;
        this.over = true;
      }
    } else {
      this.body.pop();
      this.pos.pop();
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
    drawRoundRect(ctx, 8, 8, CANVAS - 16, CANVAS - 16, 16, COLORS.MUTED);

    // Subtle cell grid cues
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let i = 1; i < this.cells; i++) {
      const gx = this.ox + i * this.cell;
      const gy = this.oy + i * this.cell;
      ctx.beginPath();
      ctx.moveTo(gx, this.oy);
      ctx.lineTo(gx, this.oy + this.cells * this.cell);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(this.ox, gy);
      ctx.lineTo(this.ox + this.cells * this.cell, gy);
      ctx.stroke();
    }

    // Draw body tail-to-head so head sits cleanly on top
    for (let i = this.pos.length - 1; i >= 0; i--) {
      const { x: cx, y: cy } = this.pos[i];
      if (i === 0) {
        drawCircle(ctx, cx, cy, 18, COLORS.GREEN_HEAD);
        const dx = this.dir.x;
        const dy = this.dir.y;
        drawCircle(ctx, cx + dx * 8 + dy * 5, cy + dy * 8 - dx * 5, 3, COLORS.BG);
        drawCircle(ctx, cx + dx * 8 - dy * 5, cy + dy * 8 + dx * 5, 3, COLORS.BG);
      } else {
        drawCircle(ctx, cx, cy, 15, COLORS.GREEN_BODY);
      }
    }

    if (this.food.cell) {
      const fx = this.ox + (this.food.cell.x + 0.5) * this.cell;
      const fy = this.oy + (this.food.cell.y + 0.5) * this.cell;
      const pulse = 2.6 * Math.sin(this.elapsed * 7);
      const r = (this.food.golden ? 15 : 13) + pulse;
      drawCircle(ctx, fx, fy, r, this.food.golden ? COLORS.YELLOW : COLORS.RED);
    }

    drawText(ctx, `S ${this.score}`, 16, 12, 24, COLORS.FG, { bold: true });
    drawText(
      ctx,
      this.mode === 'wrap' ? 'WRAP' : 'WALLS',
      CANVAS - 16,
      14,
      18,
      this.mode === 'wrap' ? COLORS.ACCENT : COLORS.YELLOW,
      { bold: true, align: 'right' }
    );
  }
}
