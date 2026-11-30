import { CANVAS, COLORS } from '../constants';
import { clearCanvas, drawBevelRect, drawDotRow, drawRoundRect, drawText } from '../canvasHelpers';
import { EffectsPool } from '../effects';
import { GameEndRecord, GameInputKey, MiniGame } from './types';

const EASY_WORDS = [
  'code', 'run', 'file', 'data', 'word', 'text', 'mail', 'list',
  'team', 'plan', 'note', 'web', 'app', 'test', 'play', 'game',
  'grid', 'map', 'chat', 'book', 'page', 'key', 'tag', 'link',
  'sync', 'home', 'back', 'make', 'work', 'task', 'loop', 'byte',
];

const HARD_WORDS = [
  'draft', 'build', 'report', 'chart', 'graph', 'logic', 'query', 'cache',
  'merge', 'stack', 'debug', 'patch', 'scope', 'pixel', 'frame', 'audit',
];

export const WORDS = [...EASY_WORDS, ...HARD_WORDS];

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
  wordsCompleted = 0;
  mistakes = 0;
  flash = 0;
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
    this.pool = shuffle(EASY_WORDS);
    this.score = 0;
    this.combo = 0;
    this.wordsCompleted = 0;
    this.mistakes = 0;
    this.flash = 0;
    this.elapsed = 0;
    this.over = false;
    this.won = false;
    this.done = false;
    this.effects.clear();
    this.newWord();
  }

  newWord(): void {
    if (this.pool.length === 0) {
      const source = this.score >= 50 ? WORDS : EASY_WORDS;
      this.pool = shuffle(source);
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
          const gained = 10 + this.combo;
          this.score += gained;
          this.combo += 1;
          this.wordsCompleted += 1;
          this.effects.burst(CANVAS / 2, 176, COLORS.GREEN, 12, { speed: 115, gravity: 90 });
          this.effects.popup(
            CANVAS / 2,
            132,
            this.combo >= 2 ? `+${gained} x${this.combo}` : `+${gained}`,
            this.combo >= 3 ? COLORS.YELLOW : COLORS.GREEN,
            18
          );
          this.newWord();
        }
      } else {
        this.mistakes += 1;
        this.combo = 0;
        this.flash = 0.35;
        this.effects.addShake(0.35);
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
    this.effects.update(dt);
    this.elapsed += dt;
    this.flash = Math.max(0, this.flash - dt);
    if (this.over) return;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.mistakes += 1;
      this.combo = 0;
      this.flash = 0.35;
      this.effects.addShake(0.45);
      this.effects.popup(CANVAS / 2, 132, 'TIMEOUT', COLORS.RED, 16);
      if (this.mistakes >= 3) {
        this.timeLeft = 0;
        this.over = true;
      } else {
        this.newWord();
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
    const shake = this.effects.getShakeOffset();
    const errorShift = this.flash > 0 ? Math.sin(this.flash * 48) * 5 : 0;

    ctx.save();
    ctx.translate(shake.x + errorShift, shake.y);

    // Recessed word panel
    const panelBorder = this.flash > 0 ? COLORS.RED : COLORS.BORDER_DIM;
    drawRoundRect(ctx, 20, 114, CANVAS - 40, 134, 20, '#1f232c', panelBorder, 2);

    // Keycap tiles per letter
    const letters = this.word.split('');
    const count = letters.length;
    const capGap = count >= 6 ? 6 : 8;
    const capW = Math.min(52, Math.floor((CANVAS - 72 - (count - 1) * capGap) / count));
    const capH = 58;
    const totalW = count * capW + (count - 1) * capGap;
    let lx = (CANVAS - totalW) / 2;
    const ly = 181 - capH / 2;

    for (let i = 0; i < count; i++) {
      const done = i < this.progress;
      const active = i === this.progress;
      const err = this.flash > 0 && active;

      const fill = done
        ? '#1d4a31'
        : err
          ? '#522227'
          : active
            ? '#2d3545'
            : COLORS.PANEL;
      drawBevelRect(ctx, lx, ly, capW, capH, 9, fill);

      if (active) {
        drawRoundRect(
          ctx,
          lx,
          ly,
          capW,
          capH,
          9,
          undefined,
          err ? COLORS.RED : COLORS.ACCENT,
          2.2
        );
        // Active typing caret bar
        const caretPulse = 0.55 + 0.45 * Math.sin(this.elapsed * 9);
        ctx.save();
        ctx.globalAlpha = caretPulse;
        drawRoundRect(ctx, lx + 8, ly + capH - 8, capW - 16, 3, 1.5, err ? COLORS.RED : COLORS.ACCENT);
        ctx.restore();
      } else if (done) {
        drawRoundRect(ctx, lx, ly, capW, capH, 9, undefined, COLORS.GREEN, 1.8);
      }

      const textColor = done ? COLORS.GREEN : err ? COLORS.RED : COLORS.FG;
      const fontSize = capW >= 46 ? 34 : 28;
      drawText(ctx, letters[i], lx + capW / 2, ly + capH / 2 - 1, fontSize, textColor, {
        bold: true,
        align: 'center',
        baseline: 'middle',
      });

      lx += capW + capGap;
    }

    ctx.restore();

    // Timer bar
    const barW = CANVAS - 48;
    const x0 = 24;
    const y0 = CANVAS - 44;
    const h = 12;
    const ratio = Math.max(0, Math.min(1, this.timeLeft / this.timeTotal));
    const barColor = ratio > 0.5 ? COLORS.GREEN : ratio > 0.25 ? COLORS.YELLOW : COLORS.RED;
    drawRoundRect(ctx, x0, y0, barW, h, 6, '#323640');
    if (ratio > 0) {
      drawBevelRect(ctx, x0, y0, Math.max(10, barW * ratio), h, 6, barColor);
    }

    // Score, mistakes, combo
    drawText(ctx, `P ${this.score}`, 18, 14, 22, COLORS.FG, { bold: true });
    drawDotRow(ctx, 3, 3 - this.mistakes, CANVAS / 2, 24, 8, 14, COLORS.GREEN, '#3c404a');
    if (this.combo >= 2) {
      drawText(ctx, `x${this.combo}`, CANVAS - 18, 14, 20, COLORS.YELLOW, {
        bold: true,
        align: 'right',
      });
    }

    drawText(
      ctx,
      this.wordsCompleted > 0 ? `${this.wordsCompleted} words` : 'type the word',
      CANVAS / 2,
      268,
      15,
      COLORS.DIM,
      { align: 'center' }
    );

    this.effects.draw(ctx);
  }
}
