import { CANVAS, COLORS } from '../constants';
import { clearCanvas, drawBevelRect, drawDotRow, drawRoundRect, drawText } from '../canvasHelpers';
import { EffectsPool } from '../effects';
import { GameEndRecord, GameInputKey, MiniGame } from './types';
import { ALL_WORDS, WORD_PACKS } from './wordBank';

export const WORDS: string[] = ALL_WORDS;

const SESSION_STORAGE_KEY = 'stealth_type_session_v2';
const HISTORY_STORAGE_KEY = 'stealth_type_history_v2';
const MAX_PERSISTED_HISTORY = 400;

let sessionCursor = -1;
let memoryRecentHistory: string[] = [];

function loadRecentHistory(): string[] {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((w): w is string => typeof w === 'string').slice(-MAX_PERSISTED_HISTORY);
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return [...memoryRecentHistory];
}

function recordPlayedWord(word: string): void {
  memoryRecentHistory.push(word);
  if (memoryRecentHistory.length > MAX_PERSISTED_HISTORY) {
    memoryRecentHistory.shift();
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const current = loadRecentHistory();
      current.push(word);
      const trimmed = current.slice(-MAX_PERSISTED_HISTORY);
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
    }
  } catch {
    // Ignore storage write errors
  }
}

function nextSessionThemeIndex(): number {
  let storedIdx = sessionCursor;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
      if (raw !== null) {
        const parsed = Number.parseInt(raw, 10);
        if (Number.isFinite(parsed)) storedIdx = parsed;
      }
      const next = (storedIdx + 1) % WORD_PACKS.length;
      window.localStorage.setItem(SESSION_STORAGE_KEY, String(next));
      sessionCursor = next;
      return next;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  sessionCursor = (sessionCursor + 1) % WORD_PACKS.length;
  return sessionCursor;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function prioritizeFresh(words: string[], recentSet: Set<string>): string[] {
  const fresh = shuffle(words.filter((w) => !recentSet.has(w)));
  const older = shuffle(words.filter((w) => recentSet.has(w)));
  // pop() reads from the end of the array, so fresh words sit at the top
  return [...older, ...fresh];
}

export class TypeRushGame implements MiniGame {
  readonly key = '2' as const;
  readonly name = 'TYPE';
  readonly acceptsTyping = true;

  static readonly MIN_TIME = 1.9;
  static readonly START_TIME = 3.7;

  themeLabel = 'WORK';
  pool: string[] = [];
  private backupPool: string[] = [];
  private usedThisSession = new Set<string>();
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
    const themeIdx = nextSessionThemeIndex();
    const theme = WORD_PACKS[themeIdx];
    this.themeLabel = theme.label;

    this.usedThisSession.clear();
    const recentSet = new Set(loadRecentHistory());

    // Build tiered progression for the active theme:
    // pop() consumes from end -> easy words first, then medium, then hard
    const easyDeck = prioritizeFresh(theme.easy, recentSet);
    const mediumDeck = prioritizeFresh(theme.medium, recentSet);
    const hardDeck = prioritizeFresh(theme.hard, recentSet);

    // Interleave medium + hard slightly while keeping a crisp warm-up of 14 easy words first
    const warmup = easyDeck.splice(-14);
    const remainingTheme = [
      ...hardDeck,
      ...prioritizeFresh([...easyDeck, ...mediumDeck], recentSet),
      ...warmup,
    ];
    this.pool = remainingTheme;

    // Backup pool contains every word from all other 7 themed packs (~2,000+ total)
    const otherWords = WORD_PACKS.filter((_, i) => i !== themeIdx).flatMap((p) => [
      ...p.easy,
      ...p.medium,
      ...p.hard,
    ]);
    this.backupPool = prioritizeFresh(otherWords, recentSet);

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
    let picked: string | undefined;

    while (this.pool.length > 0) {
      const candidate = this.pool.pop()!;
      if (!this.usedThisSession.has(candidate)) {
        picked = candidate;
        break;
      }
    }

    if (!picked) {
      while (this.backupPool.length > 0) {
        const candidate = this.backupPool.pop()!;
        if (!this.usedThisSession.has(candidate)) {
          picked = candidate;
          break;
        }
      }
    }

    // Only recycle after exhausting all 2,000+ words in a single session
    if (!picked) {
      this.usedThisSession.clear();
      this.pool = shuffle(WORDS);
      picked = this.pool.pop()!;
    }

    this.usedThisSession.add(picked);
    recordPlayedWord(picked);

    this.word = picked;
    this.progress = 0;
    const lengthBonus = Math.max(0, (this.word.length - 4) * 0.32);
    this.timeLeft = Math.max(
      TypeRushGame.MIN_TIME,
      TypeRushGame.START_TIME + lengthBonus - this.score * 0.005
    );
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
    drawRoundRect(ctx, 16, 114, CANVAS - 32, 134, 20, '#1f232c', panelBorder, 2);

    // Keycap tiles per letter (cleanly sized for 3..8 letters)
    const letters = this.word.split('');
    const count = letters.length;
    const capGap = count >= 7 ? 4 : count >= 6 ? 5 : 8;
    const capW = Math.min(52, Math.floor((CANVAS - 54 - (count - 1) * capGap) / count));
    const capH = count >= 7 ? 52 : 56;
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
      drawBevelRect(ctx, lx, ly, capW, capH, count >= 7 ? 7 : 9, fill);

      if (active) {
        drawRoundRect(
          ctx,
          lx,
          ly,
          capW,
          capH,
          count >= 7 ? 7 : 9,
          undefined,
          err ? COLORS.RED : COLORS.ACCENT,
          2.2
        );
        // Active typing caret bar
        const caretPulse = 0.55 + 0.45 * Math.sin(this.elapsed * 9);
        ctx.save();
        ctx.globalAlpha = caretPulse;
        drawRoundRect(ctx, lx + 5, ly + capH - 8, capW - 10, 3, 1.5, err ? COLORS.RED : COLORS.ACCENT);
        ctx.restore();
      } else if (done) {
        drawRoundRect(ctx, lx, ly, capW, capH, count >= 7 ? 7 : 9, undefined, COLORS.GREEN, 1.8);
      }

      const textColor = done ? COLORS.GREEN : err ? COLORS.RED : COLORS.FG;
      const fontSize = capW >= 46 ? 34 : capW >= 38 ? 27 : capW >= 32 ? 23 : 20;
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
    } else {
      drawText(ctx, this.themeLabel, CANVAS - 18, 17, 13, COLORS.DIM, {
        bold: true,
        align: 'right',
      });
    }

    drawText(
      ctx,
      this.wordsCompleted > 0 ? `${this.themeLabel} · ${this.wordsCompleted} words` : `${this.themeLabel} SET`,
      CANVAS / 2,
      268,
      14,
      COLORS.DIM,
      { align: 'center' }
    );

    this.effects.draw(ctx);
  }
}
