import { CANVAS, COLORS } from '../constants';
import { clearCanvas, drawBevelRect, drawRoundRect, drawText } from '../canvasHelpers';
import { EffectsPool } from '../effects';
import { GameEndRecord, GameInputKey, MiniGame } from './types';

export type Mark = 'X' | 'O' | null;
export type TicDifficulty = 'easy' | 'med' | 'hard';

export const WIN_LINES: ReadonlyArray<[number, number, number]> = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export interface WinResult {
  winner: 'X' | 'O' | 'draw' | null;
  line: [number, number, number] | null;
}

export function checkTicWinner(board: ReadonlyArray<Mark>): WinResult {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    const mark = board[a];
    if (mark && mark === board[b] && mark === board[c]) {
      return { winner: mark, line };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: 'draw', line: null };
  }
  return { winner: null, line: null };
}

function findImmediateMove(board: Mark[], mark: 'X' | 'O'): number | null {
  for (let i = 0; i < 9; i++) {
    if (board[i] !== null) continue;
    board[i] = mark;
    const win = checkTicWinner(board).winner === mark;
    board[i] = null;
    if (win) return i;
  }
  return null;
}

function minimax(
  board: Mark[],
  depth: number,
  isMaximizing: boolean,
  aiMark: 'X' | 'O',
  humanMark: 'X' | 'O',
  alpha: number,
  beta: number
): number {
  const res = checkTicWinner(board);
  if (res.winner === aiMark) return 10 - depth;
  if (res.winner === humanMark) return depth - 10;
  if (res.winner === 'draw') return 0;

  if (isMaximizing) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] !== null) continue;
      board[i] = aiMark;
      const score = minimax(board, depth + 1, false, aiMark, humanMark, alpha, beta);
      board[i] = null;
      if (score > best) best = score;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] !== null) continue;
      board[i] = humanMark;
      const score = minimax(board, depth + 1, true, aiMark, humanMark, alpha, beta);
      board[i] = null;
      if (score < best) best = score;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function chooseTicAiMove(
  board: ReadonlyArray<Mark>,
  aiMark: 'X' | 'O' = 'O',
  difficulty: TicDifficulty = 'hard',
  rng: () => number = Math.random
): number {
  const work: Mark[] = [...board];
  const humanMark: 'X' | 'O' = aiMark === 'X' ? 'O' : 'X';
  const empty: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (work[i] === null) empty.push(i);
  }
  if (empty.length === 0) return -1;

  // Fast opening on an empty board
  if (empty.length === 9) {
    const openings = difficulty === 'easy' ? empty : [0, 2, 4, 6, 8];
    return openings[Math.floor(rng() * openings.length)];
  }

  const winNow = findImmediateMove(work, aiMark);
  const blockNow = findImmediateMove(work, humanMark);

  if (difficulty === 'easy') {
    if (winNow !== null && rng() < 0.45) return winNow;
    if (blockNow !== null && rng() < 0.3) return blockNow;
    return empty[Math.floor(rng() * empty.length)];
  }

  if (difficulty === 'med') {
    if (winNow !== null) return winNow;
    if (blockNow !== null && rng() < 0.88) return blockNow;
    if (rng() < 0.45) {
      return empty[Math.floor(rng() * empty.length)];
    }
    // Otherwise fall through to optimal Minimax
  }

  // Optimal alpha-beta Minimax with random tie-break among best moves
  if (winNow !== null) return winNow;
  let bestScore = -Infinity;
  let bestMoves: number[] = [];

  for (const idx of empty) {
    work[idx] = aiMark;
    const score = minimax(work, 0, false, aiMark, humanMark, -Infinity, Infinity);
    work[idx] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [idx];
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }

  return bestMoves[Math.floor(rng() * bestMoves.length)];
}

const CELL = 80;
const GAP = 9;
const BOARD_W = CELL * 3 + GAP * 2;
const OX = Math.floor((CANVAS - BOARD_W) / 2);
const OY = 50;
const DIFF_BADGE = { x: CANVAS - 94, y: 10, w: 76, h: 24 };

const X_COLOR = '#58c6ff';
const O_COLOR = '#f88462';

export class TicTacToeGame implements MiniGame {
  readonly key = '3' as const;
  readonly name = 'TIC TAC';

  board: Mark[] = Array(9).fill(null);
  cellAnim: number[] = Array(9).fill(0);
  difficulty: TicDifficulty = 'med';
  turn: 'X' | 'O' = 'X';
  roundStarter: 'X' | 'O' = 'X';

  wins = 0;
  draws = 0;
  streak = 0;
  score = 0;
  over = false;
  won = false;
  done = false;
  best = 0;
  newBest = false;

  hoveredCell: number | null = null;
  cursorCell = 4;
  usingKeyboard = false;

  aiTimer = 0;
  roundEndTimer = 0;
  roundOutcome: 'X' | 'O' | 'draw' | null = null;
  winLine: [number, number, number] | null = null;
  winLineAnim = 0;

  private elapsed = 0;
  private effects = new EffectsPool(64, 10, 8);

  constructor() {
    this.reset();
  }

  reset(): void {
    this.wins = 0;
    this.draws = 0;
    this.streak = 0;
    this.score = 0;
    this.over = false;
    this.won = false;
    this.done = false;
    this.roundStarter = 'X';
    this.hoveredCell = null;
    this.cursorCell = 4;
    this.usingKeyboard = false;
    this.elapsed = 0;
    this.effects.clear();
    this.startRound('X');
  }

  startRound(starter: 'X' | 'O'): void {
    this.board = Array(9).fill(null);
    this.cellAnim = Array(9).fill(0);
    this.turn = starter;
    this.roundStarter = starter;
    this.roundOutcome = null;
    this.winLine = null;
    this.winLineAnim = 0;
    this.roundEndTimer = 0;
    this.aiTimer = starter === 'O' ? 0.34 : 0;
  }

  cycleDifficulty(): void {
    const order: TicDifficulty[] = ['easy', 'med', 'hard'];
    const next = order[(order.indexOf(this.difficulty) + 1) % order.length];
    this.difficulty = next;
    this.effects.ripple(
      DIFF_BADGE.x + DIFF_BADGE.w / 2,
      DIFF_BADGE.y + DIFF_BADGE.h / 2,
      this.difficultyColor(),
      6,
      26,
      0.3
    );
    this.effects.popup(
      CANVAS / 2,
      OY + BOARD_W / 2,
      `AI: ${next.toUpperCase()}`,
      this.difficultyColor(),
      18,
      0.6
    );
    // Start a fresh round so the player immediately plays against the new difficulty
    if (!this.over) {
      this.startRound('X');
    }
  }

  private difficultyColor(): string {
    if (this.difficulty === 'easy') return COLORS.GREEN;
    if (this.difficulty === 'med') return COLORS.YELLOW;
    return COLORS.RED;
  }

  cellRect(i: number): { x: number; y: number; w: number; h: number } {
    const r = Math.floor(i / 3);
    const c = i % 3;
    return {
      x: OX + c * (CELL + GAP),
      y: OY + r * (CELL + GAP),
      w: CELL,
      h: CELL,
    };
  }

  hitCell(x: number, y: number): number | null {
    for (let i = 0; i < 9; i++) {
      const rect = this.cellRect(i);
      if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
        return i;
      }
    }
    return null;
  }

  placeHumanMove(index: number): boolean {
    if (this.over || this.roundOutcome !== null) return false;
    if (this.turn !== 'X') return false;
    if (index < 0 || index > 8 || this.board[index] !== null) return false;

    this.board[index] = 'X';
    this.cellAnim[index] = 0.01;
    const rect = this.cellRect(index);
    this.effects.ripple(rect.x + rect.w / 2, rect.y + rect.h / 2, X_COLOR, 8, 36, 0.28);

    this.evaluateAfterMove();
    if (this.roundOutcome === null) {
      this.turn = 'O';
      this.aiTimer = 0.26;
    }
    return true;
  }

  executeAiMove(): boolean {
    if (this.over || this.roundOutcome !== null || this.turn !== 'O') return false;
    const idx = chooseTicAiMove(this.board, 'O', this.difficulty);
    if (idx < 0 || this.board[idx] !== null) return false;

    this.board[idx] = 'O';
    this.cellAnim[idx] = 0.01;
    const rect = this.cellRect(idx);
    this.effects.ripple(rect.x + rect.w / 2, rect.y + rect.h / 2, O_COLOR, 8, 36, 0.28);

    this.evaluateAfterMove();
    if (this.roundOutcome === null) {
      this.turn = 'X';
    }
    return true;
  }

  private evaluateAfterMove(): void {
    const res = checkTicWinner(this.board);
    if (!res.winner) return;

    this.roundOutcome = res.winner;
    this.winLine = res.line;
    this.winLineAnim = 0;

    if (res.winner === 'X') {
      this.wins += 1;
      this.streak += 1;
      const basePts = this.difficulty === 'hard' ? 30 : this.difficulty === 'med' ? 20 : 10;
      const streakBonus = this.streak > 1 ? (this.streak - 1) * 5 : 0;
      const gained = basePts + streakBonus;
      this.score += gained;
      this.roundEndTimer = 0.95;

      if (res.line) {
        const mid = this.cellRect(res.line[1]);
        this.effects.burst(mid.x + mid.w / 2, mid.y + mid.h / 2, COLORS.GREEN, 16, { speed: 130 });
      }
      this.effects.popup(
        CANVAS / 2,
        OY + BOARD_W / 2 - 10,
        this.streak >= 2 ? `WIN +${gained} x${this.streak}` : `WIN +${gained}`,
        COLORS.GREEN,
        20,
        0.85
      );
    } else if (res.winner === 'draw') {
      this.draws += 1;
      this.score += 3;
      this.roundEndTimer = 0.85;
      this.effects.popup(CANVAS / 2, OY + BOARD_W / 2 - 10, 'DRAW +3', COLORS.YELLOW, 19, 0.75);
    } else {
      // AI ('O') wins -> showcase losing strike line, then end run cleanly
      this.streak = 0;
      this.roundEndTimer = 0.72;
      this.effects.addShake(0.6);
      if (res.line) {
        const mid = this.cellRect(res.line[1]);
        this.effects.burst(mid.x + mid.w / 2, mid.y + mid.h / 2, O_COLOR, 14, { speed: 120 });
      }
      this.effects.popup(CANVAS / 2, OY + BOARD_W / 2 - 10, 'AI WINS', COLORS.RED, 20, 0.7);
    }
  }

  private advanceAfterRound(): void {
    if (this.roundOutcome === 'O') {
      this.over = true;
      this.won = this.wins > 0;
      return;
    }
    const nextStarter: 'X' | 'O' = this.roundStarter === 'X' ? 'O' : 'X';
    this.startRound(nextStarter);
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
      this.cycleDifficulty();
      return;
    }

    if (this.roundOutcome !== null) {
      if (input.key === ' ' || input.key === 'Enter') {
        this.advanceAfterRound();
      }
      return;
    }

    // Direct 1..9 placement
    if (input.key >= '1' && input.key <= '9') {
      const idx = Number(input.key) - 1;
      this.cursorCell = idx;
      this.placeHumanMove(idx);
      return;
    }

    // Arrow / WASD cursor navigation
    const row = Math.floor(this.cursorCell / 3);
    const col = this.cursorCell % 3;
    if (input.key === 'ArrowUp' || lower === 'w') {
      this.usingKeyboard = true;
      this.cursorCell = ((row + 2) % 3) * 3 + col;
    } else if (input.key === 'ArrowDown' || lower === 's') {
      this.usingKeyboard = true;
      this.cursorCell = ((row + 1) % 3) * 3 + col;
    } else if (input.key === 'ArrowLeft' || lower === 'a') {
      this.usingKeyboard = true;
      this.cursorCell = row * 3 + ((col + 2) % 3);
    } else if (input.key === 'ArrowRight' || lower === 'd') {
      this.usingKeyboard = true;
      this.cursorCell = row * 3 + ((col + 1) % 3);
    } else if (input.key === ' ' || input.key === 'Enter') {
      this.usingKeyboard = true;
      this.placeHumanMove(this.cursorCell);
    }
  }

  handlePointerDown(x: number, y: number): void {
    if (this.over) {
      this.done = true;
      return;
    }

    // Clicking the top-right difficulty badge cycles EASY / MED / HARD
    if (
      x >= DIFF_BADGE.x &&
      x <= DIFF_BADGE.x + DIFF_BADGE.w &&
      y >= DIFF_BADGE.y &&
      y <= DIFF_BADGE.y + DIFF_BADGE.h
    ) {
      this.cycleDifficulty();
      return;
    }

    if (this.roundOutcome !== null) {
      this.advanceAfterRound();
      return;
    }

    const idx = this.hitCell(x, y);
    if (idx !== null) {
      this.usingKeyboard = false;
      this.cursorCell = idx;
      this.placeHumanMove(idx);
    }
  }

  handlePointerMove(x: number, y: number): void {
    if (this.over) {
      this.hoveredCell = null;
      return;
    }
    const idx = this.hitCell(x, y);
    this.hoveredCell = idx;
    if (idx !== null) {
      this.usingKeyboard = false;
    }
  }

  update(dt: number): void {
    this.elapsed += dt;
    this.effects.update(dt);

    for (let i = 0; i < 9; i++) {
      if (this.board[i] !== null && this.cellAnim[i] < 1) {
        this.cellAnim[i] = Math.min(1, this.cellAnim[i] + dt * 5.8);
      }
    }

    if (this.over) return;

    if (this.roundOutcome !== null) {
      if (this.winLine) {
        this.winLineAnim = Math.min(1, this.winLineAnim + dt * 4.5);
      }
      this.roundEndTimer -= dt;
      if (this.roundEndTimer <= 0) {
        this.advanceAfterRound();
      }
      return;
    }

    if (this.turn === 'O') {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        this.executeAiMove();
      }
    }
  }

  recordValue(): GameEndRecord {
    const label =
      this.wins > 0
        ? `${this.name} ${this.score} · ${this.wins}W`
        : `${this.name} ${this.score}`;
    return {
      value: this.score,
      higherIsBetter: true,
      label,
    };
  }

  private drawX(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    progress: number,
    color: string,
    alpha = 1
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';

    const p1 = Math.min(1, progress * 2);
    if (p1 > 0) {
      ctx.beginPath();
      ctx.moveTo(cx - size, cy - size);
      ctx.lineTo(cx - size + size * 2 * p1, cy - size + size * 2 * p1);
      ctx.stroke();
    }

    const p2 = Math.max(0, Math.min(1, (progress - 0.5) * 2));
    if (p2 > 0) {
      ctx.beginPath();
      ctx.moveTo(cx + size, cy - size);
      ctx.lineTo(cx + size - size * 2 * p2, cy - size + size * 2 * p2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawO(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    progress: number,
    color: string,
    alpha = 1
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx: CanvasRenderingContext2D): void {
    clearCanvas(ctx);
    const shake = this.effects.getShakeOffset();
    ctx.save();
    ctx.translate(shake.x, shake.y);

    // Recessed board frame
    drawRoundRect(ctx, OX - 9, OY - 9, BOARD_W + 18, BOARD_W + 18, 15, '#20242d', '#343a48', 1.5);

    const winSet = new Set<number>(this.winLine ?? []);

    for (let i = 0; i < 9; i++) {
      const rect = this.cellRect(i);
      const cx = rect.x + rect.w / 2;
      const cy = rect.y + rect.h / 2;
      const mark = this.board[i];
      const isWinCell = winSet.has(i);
      const isHovered =
        !this.over &&
        this.roundOutcome === null &&
        this.turn === 'X' &&
        mark === null &&
        (this.hoveredCell === i || (this.usingKeyboard && this.cursorCell === i));

      let fill = '#282d38';
      if (isWinCell) {
        fill = this.roundOutcome === 'X' ? '#1c3a2d' : '#3d2224';
      } else if (isHovered) {
        fill = '#303746';
      }

      drawBevelRect(ctx, rect.x, rect.y, rect.w, rect.h, 12, fill);

      if (isWinCell) {
        drawRoundRect(
          ctx,
          rect.x,
          rect.y,
          rect.w,
          rect.h,
          12,
          undefined,
          this.roundOutcome === 'X' ? COLORS.GREEN : O_COLOR,
          2.2
        );
      } else if (isHovered) {
        drawRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12, undefined, 'rgba(88, 198, 255, 0.55)', 1.8);
      }

      if (mark === 'X') {
        this.drawX(ctx, cx, cy, 20, this.cellAnim[i], X_COLOR);
      } else if (mark === 'O') {
        this.drawO(ctx, cx, cy, 21, this.cellAnim[i], O_COLOR);
      } else if (isHovered) {
        this.drawX(ctx, cx, cy, 18, 1, X_COLOR, 0.22);
      }
    }

    // Animated winning strike-through line
    if (this.winLine && this.winLineAnim > 0) {
      const a = this.cellRect(this.winLine[0]);
      const c = this.cellRect(this.winLine[2]);
      const ax = a.x + a.w / 2;
      const ay = a.y + a.h / 2;
      const cx = c.x + c.w / 2;
      const cy = c.y + c.h / 2;
      const tx = ax + (cx - ax) * this.winLineAnim;
      const ty = ay + (cy - ay) * this.winLineAnim;
      const lineCol = this.roundOutcome === 'X' ? COLORS.GREEN : COLORS.RED;

      ctx.save();
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
    }

    this.effects.draw(ctx);
    ctx.restore();

    // Top HUD: Score & Wins on left, clickable Difficulty pill on right
    drawText(ctx, `S ${this.score}`, 18, 12, 20, COLORS.FG, { bold: true });
    if (this.wins > 0 || this.draws > 0) {
      drawText(ctx, `${this.wins}W ${this.draws}D`, CANVAS / 2 - 12, 15, 14, COLORS.DIM, {
        bold: true,
        align: 'center',
      });
    }

    const diffCol = this.difficultyColor();
    drawRoundRect(
      ctx,
      DIFF_BADGE.x,
      DIFF_BADGE.y,
      DIFF_BADGE.w,
      DIFF_BADGE.h,
      7,
      '#242934',
      diffCol,
      1.6
    );
    drawText(
      ctx,
      this.difficulty.toUpperCase(),
      DIFF_BADGE.x + DIFF_BADGE.w / 2,
      DIFF_BADGE.y + DIFF_BADGE.h / 2 + 0.5,
      12,
      diffCol,
      { bold: true, align: 'center', baseline: 'middle' }
    );

    // Bottom turn / status bar
    let statusText = 'YOUR TURN (X)';
    let statusColor: string = X_COLOR;
    if (this.roundOutcome === 'X') {
      statusText = 'YOU WIN · NEXT ROUND';
      statusColor = COLORS.GREEN;
    } else if (this.roundOutcome === 'O') {
      statusText = 'AI WINS';
      statusColor = O_COLOR;
    } else if (this.roundOutcome === 'draw') {
      statusText = 'DRAW · NEXT ROUND';
      statusColor = COLORS.YELLOW;
    } else if (this.turn === 'O') {
      const dots = '.'.repeat(1 + (Math.floor(this.elapsed * 5) % 3));
      statusText = `AI THINKING${dots}`;
      statusColor = O_COLOR;
    }

    drawText(ctx, statusText, CANVAS / 2, CANVAS - 21, 13, statusColor, {
      bold: true,
      align: 'center',
      baseline: 'middle',
    });
  }
}
