import { CANVAS, COLORS } from '../constants';
import { clearCanvas, drawCircle, drawRoundRect, drawText, traceRoundRect } from '../canvasHelpers';
import { EffectsPool } from '../effects';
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
  readonly cell = 38;
  readonly ox = 28;
  readonly oy = 42;

  body: Point[] = [];
  pos: Point[] = [];
  dir: Point = { x: 1, y: 0 };
  private dirQueue: Point[] = [];
  private steppedDir: Point = { x: 1, y: 0 };
  private stepTimer = 0;
  private elapsed = 0;
  private eatPop = 0;

  mode: SnakeMode = 'wrap';
  food: { cell: Point | null; golden: boolean } = { cell: null, golden: false };
  private effects = new EffectsPool(64, 10, 6);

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
    this.dirQueue = [];
    this.steppedDir = { x: 1, y: 0 };
    this.stepTimer = 0.2;
    this.elapsed = 0;
    this.eatPop = 0;
    this.score = 0;
    this.mode = 'wrap';
    this.over = false;
    this.won = false;
    this.done = false;
    this.effects.clear();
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
    return { cell: chosen, golden: Math.random() < 0.16 };
  }

  private stepInterval(): number {
    return Math.max(0.11, 0.2 - Math.floor(this.score / 18) * 0.014);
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
      this.effects.ripple(CANVAS - 44, 20, this.mode === 'wrap' ? COLORS.ACCENT : COLORS.YELLOW, 6, 24, 0.3);
      return;
    }
    let nd: Point | null = null;
    if (input.key === 'ArrowUp' || lower === 'w') nd = { x: 0, y: -1 };
    else if (input.key === 'ArrowDown' || lower === 's') nd = { x: 0, y: 1 };
    else if (input.key === 'ArrowLeft' || lower === 'a') nd = { x: -1, y: 0 };
    else if (input.key === 'ArrowRight' || lower === 'd') nd = { x: 1, y: 0 };

    if (!nd) return;

    // Validate against the last queued direction (or last stepped direction)
    const refDir =
      this.dirQueue.length > 0 ? this.dirQueue[this.dirQueue.length - 1] : this.steppedDir;
    const sameDir = nd.x === refDir.x && nd.y === refDir.y;
    const oppositeDir = nd.x === -refDir.x && nd.y === -refDir.y;
    if (!sameDir && !oppositeDir && this.dirQueue.length < 2) {
      this.dirQueue.push(nd);
      this.dir = { ...this.dirQueue[0] };
    }
  }

  handlePointerDown(): void {
    if (this.over) {
      this.done = true;
    }
  }

  handlePointerMove(): void {
    // Keyboard-controlled
  }

  update(dt: number): void {
    this.effects.update(dt);
    this.eatPop = Math.max(0, this.eatPop - dt * 4);
    if (this.over) return;

    this.elapsed += dt;
    this.stepTimer -= dt;
    while (this.stepTimer <= 0 && !this.over) {
      this.step();
      this.stepTimer += this.stepInterval();
    }

    const blend = Math.min(1, dt * 18);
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
    if (this.dirQueue.length > 0) {
      this.dir = this.dirQueue.shift()!;
    }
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
      const head = this.pos[0];
      this.effects.burst(head.x, head.y, COLORS.RED, 14, { speed: 120 });
      this.effects.addShake(0.6);
      return;
    }

    const eating = this.food.cell !== null && hx === this.food.cell.x && hy === this.food.cell.y;
    const checkSegments = eating ? this.body : this.body.slice(0, -1);
    if (checkSegments.some((seg) => seg.x === hx && seg.y === hy)) {
      this.over = true;
      const head = this.pos[0];
      this.effects.burst(head.x, head.y, COLORS.RED, 14, { speed: 120 });
      this.effects.addShake(0.6);
      return;
    }

    const newHeadPos = wrapped ? this.center(hx, hy) : { ...this.pos[0] };
    this.pos.unshift(newHeadPos);
    this.body.unshift({ x: hx, y: hy });

    if (eating) {
      const gained = this.food.golden ? 5 : 1;
      const fx = this.ox + (hx + 0.5) * this.cell;
      const fy = this.oy + (hy + 0.5) * this.cell;
      const burstColor = this.food.golden ? COLORS.YELLOW : COLORS.RED;
      this.effects.burst(fx, fy, burstColor, this.food.golden ? 14 : 9, {
        speed: 110,
        size: 3.5,
      });
      this.effects.popup(fx, fy - 12, `+${gained}`, burstColor, this.food.golden ? 18 : 15);
      this.eatPop = 1;

      this.score += gained;
      this.food = this.spawnFood();
      if (this.food.cell === null) {
        this.won = true;
        this.over = true;
      }
    } else {
      this.body.pop();
      this.pos.pop();
    }

    // Keep dir pointing to next queued turn if present
    if (this.dirQueue.length > 0) {
      this.dir = { ...this.dirQueue[0] };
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
    const shake = this.effects.getShakeOffset();
    ctx.save();
    ctx.translate(shake.x, shake.y);

    // Arena background cleanly framing the 8x8 grid with HUD header above
    const borderCol = this.mode === 'wrap' ? 'rgba(88, 198, 255, 0.45)' : 'rgba(246, 202, 92, 0.65)';
    drawRoundRect(ctx, 18, 36, CANVAS - 36, this.cells * this.cell + 12, 14, '#272b34', borderCol, 2.5);

    // Subtle checkerboard turf inside playfield
    ctx.save();
    traceRoundRect(ctx, this.ox, this.oy, this.cells * this.cell, this.cells * this.cell, 10);
    ctx.clip();
    for (let x = 0; x < this.cells; x++) {
      for (let y = 0; y < this.cells; y++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#2e333e' : '#2a2e38';
        ctx.fillRect(
          this.ox + x * this.cell,
          this.oy + y * this.cell,
          this.cell,
          this.cell
        );
      }
    }
    ctx.restore();

    // Food (apple or golden star-fruit)
    if (this.food.cell) {
      const fx = this.ox + (this.food.cell.x + 0.5) * this.cell;
      const fy = this.oy + (this.food.cell.y + 0.5) * this.cell;
      const pulse = 2.2 * Math.sin(this.elapsed * 6.5);
      const r = (this.food.golden ? 13 : 11.5) + pulse;

      if (this.food.golden) {
        drawCircle(ctx, fx, fy, r + 5, 'rgba(246, 202, 92, 0.18)');
        drawCircle(ctx, fx, fy, r, COLORS.YELLOW);
        drawCircle(ctx, fx - 3.5, fy - 3.5, 3.5, 'rgba(255, 255, 255, 0.55)');
      } else {
        drawCircle(ctx, fx, fy, r + 4, 'rgba(242, 92, 92, 0.15)');
        drawCircle(ctx, fx, fy, r, COLORS.RED);
        drawCircle(ctx, fx - 3, fy - 3, 3, 'rgba(255, 255, 255, 0.35)');
        // Little green leaf
        ctx.fillStyle = COLORS.GREEN;
        ctx.beginPath();
        ctx.ellipse(fx + 3, fy - r + 1, 4.5, 2.5, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Connected smooth snake body joints (skip wrap jumps)
    ctx.lineCap = 'round';
    for (let i = this.pos.length - 1; i > 0; i--) {
      const a = this.pos[i];
      const b = this.pos[i - 1];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist < this.cell * 1.8) {
        const taper = 1 - (i / Math.max(4, this.pos.length)) * 0.28;
        ctx.strokeStyle = COLORS.GREEN_BODY;
        ctx.lineWidth = 25 * taper;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    // Body segments + head
    for (let i = this.pos.length - 1; i >= 0; i--) {
      const { x: cx, y: cy } = this.pos[i];
      if (i === 0) {
        const headR = 15.5 + this.eatPop * 2.2;
        drawCircle(ctx, cx, cy, headR + 2, 'rgba(0,0,0,0.22)');
        drawCircle(ctx, cx, cy, headR, COLORS.GREEN_HEAD);

        // Tongue flicker
        const dx = this.steppedDir.x;
        const dy = this.steppedDir.y;
        if (Math.sin(this.elapsed * 9) > 0.35) {
          ctx.strokeStyle = COLORS.RED;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx + dx * headR * 0.85, cy + dy * headR * 0.85);
          ctx.lineTo(cx + dx * (headR + 6), cy + dy * (headR + 6));
          ctx.stroke();
        }

        // Expressive eyes
        const ex1 = cx + dx * 5.8 + dy * 5.8;
        const ey1 = cy + dy * 5.8 - dx * 5.8;
        const ex2 = cx + dx * 5.8 - dy * 5.8;
        const ey2 = cy + dy * 5.8 + dx * 5.8;
        drawCircle(ctx, ex1, ey1, 3.8, '#ffffff');
        drawCircle(ctx, ex2, ey2, 3.8, '#ffffff');
        drawCircle(ctx, ex1 + dx * 1.3, ey1 + dy * 1.3, 2, COLORS.BG);
        drawCircle(ctx, ex2 + dx * 1.3, ey2 + dy * 1.3, 2, COLORS.BG);
      } else {
        const taper = 1 - (i / Math.max(4, this.pos.length)) * 0.28;
        const r = 13 * taper;
        drawCircle(ctx, cx, cy, r, COLORS.GREEN_BODY);
        if (i % 2 === 1) {
          drawCircle(ctx, cx - 2, cy - 2, r * 0.38, 'rgba(120, 240, 160, 0.25)');
        }
      }
    }

    this.effects.draw(ctx);
    ctx.restore();

    // Top HUD in clean header bar
    drawText(ctx, `S ${this.score}`, 20, 10, 20, COLORS.FG, { bold: true });
    drawText(
      ctx,
      this.mode === 'wrap' ? 'WRAP' : 'WALLS',
      CANVAS - 20,
      12,
      15,
      this.mode === 'wrap' ? COLORS.ACCENT : COLORS.YELLOW,
      { bold: true, align: 'right' }
    );
  }
}
