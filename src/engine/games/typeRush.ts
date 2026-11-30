import { CANVAS, COLORS } from '../constants';
import { clearCanvas, drawDotRow, drawRoundRect, drawText } from '../canvasHelpers';
import { GameEndRecord, GameInputKey, MiniGame } from './types';

export const WORDS = [
  'code', 'run', 'file', 'data', 'word', 'text', 'mail', 'list',
  'team', 'plan', 'draft', 'note', 'web', 'app', 'test', 'play',
  'game', 'grid', 'map', 'chat', 'boss', 'fish', 'book', 'page',
  'key', 'tag', 'link', 'sync', 'home', 'back', 'make', 'build',
  'work', 'task', 'report', 'chart', 'graph', 'logic', 'loop', 'byte',
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export class TypeRushGame implements MiniGame {
  readonly key = '2' as const;
  readonly name = 'TYPE';
  readonly acceptsTyping = true;

  static readonly MIN_TIME = 1.8;
  static readonly START_TIME = 3.6;

  pool: string[] = [];
  word = '';
  progress = 0;
  timeLeft = TypeRushGame.START_TIME;
  timeTotal = TypeRushGame.START_TIME;
  combo = 0;
  mistakes = 0;
  flash = 0;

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
    this.pool = shuffle(WORDS);
    this.score = 0;
    this.combo = 0;
    this.mistakes = 0;
    this.flash = 0;
    this.over = false;
    this.won = false;
    this.done = false;
    this.newWord();
  }

  newWord(): void {
    if (this.pool.length === 0) {
      this.pool = shuffle(WORDS);
    }
    this.word = this.pool.pop()!;
    this.progress = 0;
    this.timeLeft = Math.max(TypeRushGame.MIN_TIME, TypeRushGame.START_TIME - this.score * 0.006);
    this.timeTotal = this.timeLeft;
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
    const ch = input.key.toLowerCase();
    if (ch.length === 1 && ch >= 'a' && ch <= 'z') {
      if (this.progress < this.word.length && ch === this.word[this.progress]) {
        this.progress += 1;
        this.flash = 0;
        if (this.progress === this.word.length) {
          this.score += 10 + this.combo;
          this.combo += 1;
          this.newWord();
        }
      } else {
        this.mistakes += 1;
        this.combo = 0;
        this.flash = 0.35;
        if (this.mistakes >= 3) {
          this.over = true;
        }
      }
    }
  }

  handlePointerDown(): void {
    if (this.over) {
      this.done = true;
    }
  }

  handlePointerMove(): void {
    // Keyboard game
  }

  update(dt: number): void {
    this.flash = Math.max(0, this.flash - dt);
    if (this.over) return;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.mistakes += 1;
      this.combo = 0;
      this.flash = 0.35;
      if (this.mistakes >= 3) {
        this.timeLeft = 0;
        this.over = true;
      } else {
        this.timeLeft = this.timeTotal;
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

    // Word panel
    drawRoundRect(ctx, 24, 118, CANVAS - 48, 124, 20, COLORS.PANEL, COLORS.BORDER_DIM, 2);

    // Timer bar
    const barW = CANVAS - 48;
    const x0 = 24;
    const y0 = CANVAS - 44;
    const h = 12;
    const ratio = Math.max(0, Math.min(1, this.timeLeft / this.timeTotal));
    const barColor = ratio > 0.5 ? COLORS.GREEN : ratio > 0.25 ? COLORS.YELLOW : COLORS.RED;
    drawRoundRect(ctx, x0, y0, barW, h, 6, '#3c404a');
    if (ratio > 0) {
      drawRoundRect(ctx, x0, y0, Math.max(8, barW * ratio), h, 6, barColor);
    }

    // Score, mistakes, combo
    drawText(ctx, `P ${this.score}`, 16, 12, 24, COLORS.FG, { bold: true });
    drawDotRow(ctx, 3, this.mistakes, CANVAS / 2, 24, 9, 14, COLORS.RED, '#464a54');
    if (this.combo >= 2) {
      drawText(ctx, `x${this.combo}`, CANVAS - 16, 14, 22, COLORS.YELLOW, {
        bold: true,
        align: 'right',
      });
    }

    // Letters centered
    const letters = this.word.split('');
    const fontSize = letters.length >= 6 ? 44 : 52;
    ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    const spacing = letters.length >= 6 ? 6 : 9;
    const widths = letters.map((ch) => ctx.measureText(ch).width);
    const totalW = widths.reduce((sum, w) => sum + w, 0) + spacing * Math.max(0, letters.length - 1);
    let lx = (CANVAS - totalW) / 2;
    const ly = 180;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < letters.length; i++) {
      let color: string = COLORS.FG;
      if (i < this.progress) {
        color = COLORS.GREEN;
      } else if (this.flash > 0 && i === this.progress) {
        color = COLORS.RED;
      }
      ctx.fillStyle = color;
      ctx.fillText(letters[i], lx, ly);
      lx += widths[i] + spacing;
    }

    drawText(ctx, 'type the word', CANVAS / 2, 266, 16, COLORS.DIM, {
      align: 'center',
    });
  }
}
