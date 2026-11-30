import { CANVAS, COLORS } from '../constants';
import { clearCanvas, drawBevelRect, drawDotRow, drawRoundRect, drawText } from '../canvasHelpers';
import { EffectsPool } from '../effects';
import { GameEndRecord, GameInputKey, MiniGame } from './types';

interface WordSet {
  label: string;
  easy: string[];
  medium: string[];
  hard: string[];
}

const WORD_SETS: WordSet[] = [
  {
    label: 'WORK',
    easy: [
      'mail', 'memo', 'task', 'plan', 'note', 'list', 'desk', 'team',
      'lead', 'goal', 'deal', 'rate', 'cost', 'fund', 'risk', 'item',
      'week', 'hour', 'form', 'file', 'copy', 'send', 'read', 'work',
    ],
    medium: [
      'draft', 'brief', 'chart', 'graph', 'audit', 'quota', 'bonus', 'index',
      'scope', 'sheet', 'slide', 'notes', 'staff', 'brand', 'share', 'pitch',
    ],
    hard: [
      'report', 'ledger', 'budget', 'metric', 'review', 'margin', 'profit',
      'agenda', 'client', 'vendor', 'invoice', 'summary', 'revenue', 'sprint',
    ],
  },
  {
    label: 'DEV',
    easy: [
      'code', 'bash', 'node', 'rust', 'json', 'yaml', 'lint', 'pipe',
      'hook', 'flag', 'port', 'host', 'ping', 'curl', 'diff', 'fork',
      'pull', 'push', 'repo', 'tree', 'hash', 'auth', 'cron', 'loop',
    ],
    medium: [
      'build', 'merge', 'stack', 'debug', 'patch', 'query', 'cache', 'parse',
      'route', 'async', 'await', 'proxy', 'token', 'frame', 'pixel', 'array',
    ],
    hard: [
      'module', 'bundle', 'deploy', 'docker', 'binary', 'syntax', 'kernel',
      'socket', 'thread', 'buffer', 'stream', 'schema', 'router', 'render',
    ],
  },
  {
    label: 'COSMOS',
    easy: [
      'byte', 'chip', 'core', 'volt', 'watt', 'scan', 'beam', 'halo',
      'nova', 'star', 'moon', 'mars', 'void', 'warp', 'flux', 'atom',
      'glow', 'dust', 'dawn', 'dusk', 'echo', 'axis', 'zero', 'link',
    ],
    medium: [
      'orbit', 'comet', 'solar', 'lunar', 'pulse', 'radar', 'sonar', 'laser',
      'drone', 'cyber', 'vault', 'cloak', 'flare', 'spark', 'phase', 'ionix',
    ],
    hard: [
      'beacon', 'signal', 'plasma', 'photon', 'nebula', 'cosmos', 'quasar',
      'galaxy', 'meteor', 'rocket', 'shield', 'sensor', 'cipher', 'vector',
    ],
  },
  {
    label: 'ARCADE',
    easy: [
      'play', 'game', 'jump', 'dash', 'spin', 'flip', 'snap', 'flow',
      'wave', 'wind', 'rain', 'snow', 'fire', 'leaf', 'peak', 'path',
      'road', 'gate', 'lock', 'ring', 'coin', 'ruby', 'mint', 'sage',
    ],
    medium: [
      'drift', 'swift', 'vivid', 'crisp', 'focus', 'quiet', 'blend', 'craft',
      'chase', 'dodge', 'quest', 'flame', 'storm', 'frost', 'amber', 'slate',
    ],
    hard: [
      'arcade', 'combo', 'streak', 'turbo', 'launch', 'bounce', 'reflex',
      'sprint', 'trophy', 'legend', 'target', 'spirit', 'beacon', 'knight',
    ],
  },
];

// Deduplicated master list of all words across all sets
export const WORDS: string[] = Array.from(
  new Set(WORD_SETS.flatMap((s) => [...s.easy, ...s.medium, ...s.hard]))
);

const SESSION_STORAGE_KEY = 'stealth_type_session_v1';
let sessionCursor = -1;
const recentAcrossSessions: string[] = [];

function nextSessionThemeIndex(): number {
  let storedIdx = sessionCursor;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
      if (raw !== null) {
        const parsed = Number.parseInt(raw, 10);
        if (Number.isFinite(parsed)) storedIdx = parsed;
      }
      const next = (storedIdx + 1) % WORD_SETS.length;
      window.localStorage.setItem(SESSION_STORAGE_KEY, String(next));
      sessionCursor = next;
      return next;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  sessionCursor = (sessionCursor + 1) % WORD_SETS.length;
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

export class TypeRushGame implements MiniGame {
  readonly key = '2' as const;
  readonly name = 'TYPE';
  readonly acceptsTyping = true;

  static readonly MIN_TIME = 1.85;
  static readonly START_TIME = 3.6;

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
    const theme = WORD_SETS[themeIdx];
    this.themeLabel = theme.label;

    this.usedThisSession.clear();

    // Filter out recently played words from previous sessions for the initial easy queue
    const recentSet = new Set(recentAcrossSessions);
    const freshEasy = shuffle(theme.easy.filter((w) => !recentSet.has(w)));
    const fallbackEasy = shuffle(theme.easy.filter((w) => recentSet.has(w)));
    const easyDeck = [...fallbackEasy, ...freshEasy]; // pop() takes from end, so freshEasy comes first!

    const medHardDeck = shuffle([...theme.hard, ...theme.medium]);
    // Primary session pool: pop() reads from the end -> easyDeck first, then med/hard
    this.pool = [...medHardDeck, ...easyDeck];

    // Secondary pool: remaining sets shuffled in case player completes all words in primary set
    const otherSets = WORD_SETS.filter((_, i) => i !== themeIdx);
    const otherWords = shuffle(otherSets.flatMap((s) => [...s.easy, ...s.medium, ...s.hard]));
    this.backupPool = otherWords;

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

    // Only recycle after every single word across all 4 sets has been played in this session
    if (!picked) {
      this.usedThisSession.clear();
      this.pool = shuffle(WORDS);
      picked = this.pool.pop()!;
    }

    this.usedThisSession.add(picked);
    recentAcrossSessions.push(picked);
    if (recentAcrossSessions.length > 36) {
      recentAcrossSessions.shift();
    }

    this.word = picked;
    this.progress = 0;
    const lengthBonus = Math.max(0, (this.word.length - 4) * 0.28);
    this.timeLeft = Math.max(
      TypeRushGame.MIN_TIME,
      TypeRushGame.START_TIME + lengthBonus - this.score * 0.0055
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
    drawRoundRect(ctx, 18, 114, CANVAS - 36, 134, 20, '#1f232c', panelBorder, 2);

    // Keycap tiles per letter
    const letters = this.word.split('');
    const count = letters.length;
    const capGap = count >= 6 ? 5 : 8;
    const capW = Math.min(52, Math.floor((CANVAS - 62 - (count - 1) * capGap) / count));
    const capH = 56;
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
        drawRoundRect(ctx, lx + 6, ly + capH - 8, capW - 12, 3, 1.5, err ? COLORS.RED : COLORS.ACCENT);
        ctx.restore();
      } else if (done) {
        drawRoundRect(ctx, lx, ly, capW, capH, 9, undefined, COLORS.GREEN, 1.8);
      }

      const textColor = done ? COLORS.GREEN : err ? COLORS.RED : COLORS.FG;
      const fontSize = capW >= 46 ? 34 : capW >= 36 ? 27 : 22;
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
