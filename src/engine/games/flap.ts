import { CANVAS, COLORS } from '../constants';
import { clearCanvas, drawCircle, drawRoundRect, drawText } from '../canvasHelpers';
import { EffectsPool } from '../effects';
import { GameEndRecord, GameInputKey, MiniGame } from './types';

interface Pipe {
  x: number;
  gapY: number;
  gap: number;
  passed: boolean;
}

const STARS = [
  { x: 42, y: 54, r: 1.5 },
  { x: 118, y: 38, r: 2.0 },
  { x: 185, y: 74, r: 1.4 },
  { x: 256, y: 44, r: 1.8 },
  { x: 318, y: 88, r: 1.6 },
  { x: 84, y: 120, r: 1.2 },
  { x: 294, y: 148, r: 1.5 },
];

export class FlapGame implements MiniGame {
  readonly key = '4' as const;
  readonly name = 'FLAP';

  readonly birdW = 34;
  readonly birdH = 26;
  readonly gx = 92;
  readonly gravity = 760;
  readonly jumpVel = -280;
  readonly maxFall = 320;
  readonly pipeW = 48;

  y = CANVAS * 0.42;
  vy = 0;
  grace = 2.0;
  pipes: Pipe[] = [];
  spawnTimer = 1.3;
  private lastGapY = CANVAS * 0.48;
  private scrollX = 0;
  private flapAnim = 0;
  private elapsed = 0;
  private effects = new EffectsPool(48, 8, 4);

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
    this.lastGapY = CANVAS * 0.48;
    this.scrollX = 0;
    this.flapAnim = 0;
    this.elapsed = 0;
    this.score = 0;
    this.over = false;
    this.won = false;
    this.done = false;
    this.effects.clear();
  }

  private speed(): number {
    return Math.min(154, 98 + this.score * 2.2);
  }

  private gap(): number {
    return Math.max(114, 170 - this.score * 1.35);
  }

  private spawnInterval(): number {
    return Math.max(1.45, 2.02 - this.score * 0.015);
  }

  private createPipe(): Pipe {
    const gap = this.gap();
    const minC = gap / 2 + 26;
    const maxC = CANVAS - 28 - gap / 2 - 20;
    // Constrain consecutive gap height changes for fair, smooth routing
    const low = Math.max(minC, this.lastGapY - 110);
    const high = Math.min(maxC, this.lastGapY + 110);
    const gapY = low + Math.random() * Math.max(8, high - low);
    this.lastGapY = gapY;
    return { x: CANVAS + 16, gapY, gap, passed: false };
  }

  flap(): void {
    if (!this.over) {
      this.vy = this.jumpVel;
      this.flapAnim = 1;
      this.effects.burst(this.gx + 8, this.y + this.birdH - 4, '#dfe6f2', 4, {
        speed: 45,
        size: 2.4,
        life: 0.28,
        gravity: 60,
      });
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
    this.effects.update(dt);
    this.flapAnim = Math.max(0, this.flapAnim - dt * 5);
    this.elapsed += dt;
    if (this.over) return;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.pipes.push(this.createPipe());
      this.spawnTimer = this.spawnInterval();
    }

    this.y += this.vy * dt;
    this.vy = Math.min(this.maxFall, this.vy + this.gravity * dt);

    const spd = this.speed();
    this.scrollX = (this.scrollX + spd * dt) % 36;

    for (const p of this.pipes) {
      p.x -= spd * dt;
      if (!p.passed && p.x + this.pipeW < this.gx) {
        p.passed = true;
        this.score += 1;
        this.effects.popup(this.gx + 18, Math.max(36, this.y - 16), '+1', COLORS.GREEN, 16, 0.55);
      }
    }
    this.pipes = this.pipes.filter((p) => p.x + this.pipeW > -12);

    if (this.grace > 0) {
      this.grace = Math.max(0, this.grace - dt);
      this.y = Math.max(22, Math.min(CANVAS - this.birdH - 38, this.y));
      return;
    }

    if (this.y < 2 || this.y > CANVAS - this.birdH - 22) {
      this.over = true;
      this.effects.burst(this.gx + this.birdW / 2, this.y + this.birdH / 2, COLORS.YELLOW, 12, {
        speed: 120,
      });
      this.effects.addShake(0.6);
      return;
    }

    const bx = this.gx + 4;
    const by = this.y + 4;
    const bw = this.birdW - 8;
    const bh = this.birdH - 8;

    for (const p of this.pipes) {
      const topBottom = p.gapY - p.gap / 2;
      const botTop = p.gapY + p.gap / 2;
      const overlapX = bx + bw > p.x && bx < p.x + this.pipeW;
      if (overlapX && (by < topBottom || by + bh > botTop)) {
        this.over = true;
        this.effects.burst(this.gx + this.birdW / 2, this.y + this.birdH / 2, COLORS.RED, 14, {
          speed: 130,
        });
        this.effects.addShake(0.65);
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

  private drawPipe(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lipTop: boolean): void {
    if (h <= 0) return;
    // Main shaft
    drawRoundRect(ctx, x, y, w, h, 4, '#36b863', '#237841', 2);
    // Specular stripe
    ctx.fillStyle = 'rgba(170, 255, 195, 0.25)';
    ctx.fillRect(x + 6, y + 2, 7, Math.max(0, h - 4));
    // Darker right edge
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(x + w - 9, y + 2, 7, Math.max(0, h - 4));

    // Pipe lip cap
    const capH = Math.min(14, h);
    const capY = lipTop ? y : y + h - capH;
    drawRoundRect(ctx, x - 4, capY, w + 8, capH, 4, '#48de78', '#237841', 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(x + 2, capY + 2, 8, Math.max(0, capH - 4));
  }

  draw(ctx: CanvasRenderingContext2D): void {
    clearCanvas(ctx);
    const shake = this.effects.getShakeOffset();
    ctx.save();
    ctx.translate(shake.x, shake.y);

    // Subtle twinkling stars
    for (let i = 0; i < STARS.length; i++) {
      const s = STARS[i];
      const twinkle = 0.35 + 0.45 * Math.sin(this.elapsed * 2.5 + i * 1.4);
      ctx.save();
      ctx.globalAlpha = twinkle;
      drawCircle(ctx, s.x, s.y, s.r, '#7c8598');
      ctx.restore();
    }

    // Subtle distant silhouette hills
    ctx.fillStyle = '#1e212a';
    ctx.beginPath();
    ctx.moveTo(0, CANVAS - 22);
    for (let x = 0; x <= CANVAS; x += 45) {
      const h = 24 + 14 * Math.sin(x * 0.03 + 0.7);
      ctx.lineTo(x, CANVAS - 22 - h);
    }
    ctx.lineTo(CANVAS, CANVAS - 22);
    ctx.closePath();
    ctx.fill();

    // Pipes with lip caps
    for (const p of this.pipes) {
      const topH = Math.max(0, p.gapY - p.gap / 2 - 4);
      const botY = p.gapY + p.gap / 2;
      const botH = Math.max(0, CANVAS - 22 - botY);
      this.drawPipe(ctx, p.x, 4, this.pipeW, topH, false);
      this.drawPipe(ctx, p.x, botY, this.pipeW, botH, true);
    }

    // Scrolling striped ground
    const ground = CANVAS - 22;
    ctx.fillStyle = '#262b35';
    ctx.fillRect(0, ground, CANVAS, 22);
    ctx.fillStyle = '#363c4a';
    for (let x = -36; x < CANVAS + 36; x += 36) {
      ctx.fillRect(x - this.scrollX, ground + 4, 18, 8);
    }
    ctx.strokeStyle = COLORS.GREEN_BODY;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, ground);
    ctx.lineTo(CANVAS, ground);
    ctx.stroke();

    // Expressive bird
    const angle = Math.max(-0.42, Math.min(1.05, this.vy / 360));
    const cx = this.gx + this.birdW / 2;
    const cy = this.y + this.birdH / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // Beak
    ctx.fillStyle = '#f28735';
    ctx.beginPath();
    ctx.moveTo(this.birdW / 2 - 2, -3);
    ctx.lineTo(this.birdW / 2 + 8, 1);
    ctx.lineTo(this.birdW / 2 - 2, 5);
    ctx.closePath();
    ctx.fill();

    // Body
    ctx.fillStyle = this.grace > 0 ? '#ffe082' : COLORS.YELLOW;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.birdW / 2, this.birdH / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    drawCircle(ctx, 7, -4, 4.6, '#ffffff');
    drawCircle(ctx, 8.2, -4, 2.3, '#17191f');

    // Animated wing
    const wingY = 3 - this.flapAnim * 6;
    ctx.fillStyle = '#d99e26';
    ctx.beginPath();
    ctx.ellipse(-5, wingY, 7.5, 4.2, -0.25 + this.flapAnim * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    this.effects.draw(ctx);
    ctx.restore();

    drawText(ctx, `F ${this.score}`, 16, 12, 24, COLORS.FG, { bold: true, shadow: true });
    if (this.grace > 0) {
      drawText(ctx, 'TAP TO FLY', CANVAS - 16, 15, 15, COLORS.ACCENT, {
        bold: true,
        align: 'right',
        shadow: true,
      });
    }
  }
}
