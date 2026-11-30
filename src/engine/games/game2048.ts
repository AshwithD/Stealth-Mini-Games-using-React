import { CANVAS, COLORS, TILE_COLORS } from '../constants';
import { clearCanvas, drawRoundRect, drawText } from '../canvasHelpers';
import { GameEndRecord, GameInputKey, MiniGame } from './types';

interface AnimTile {
  from: [number, number];
  to: [number, number];
  value: number;
  merge: boolean;
  isNew?: boolean;
}

interface HistoryEntry {
  grid: number[][];
  score: number;
  maxTile: number;
  won: boolean;
}

const ANIM_DURATION = 0.14; // seconds
const UNDO_LIMIT = 20;

export class Game2048 implements MiniGame {
  readonly key = '3' as const;
  readonly name = '2048';

  readonly gap = 10;
  readonly tile = 68;
  readonly ox = 29;
  readonly oy = 48;

  grid: number[][] = [];
  score = 0;
  maxTile = 0;
  over = false;
  won = false;
  done = false;
  best = 0;
  newBest = false;

  anim: { t: number; dur: number; tiles: AnimTile[] } | null = null;
  history: HistoryEntry[] = [];

  constructor() {
    this.reset();
  }

  reset(): void {
    this.grid = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    this.score = 0;
    this.maxTile = 0;
    this.over = false;
    this.won = false;
    this.done = false;
    this.anim = null;
    this.history = [];
    this.addTile();
    this.addTile();
  }

  addTile(): [number, number, number] | null {
    const empty: [number, number][] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (this.grid[r][c] === 0) empty.push([r, c]);
      }
    }
    if (empty.length === 0) return null;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    const val = Math.random() < 0.9 ? 2 : 4;
    this.grid[r][c] = val;
    this.maxTile = Math.max(this.maxTile, val);
    return [r, c, val];
  }

  private slideLine(values: number[]): {
    outValues: number[];
    outSrc: number[];
    outMerge: boolean[];
    gained: number;
  } {
    const nonzero: Array<{ idx: number; val: number }> = [];
    for (let i = 0; i < values.length; i++) {
      if (values[i] !== 0) nonzero.push({ idx: i, val: values[i] });
    }
    const outValues: number[] = [];
    const outSrc: number[] = [];
    const outMerge: boolean[] = [];
    let gained = 0;

    let i = 0;
    while (i < nonzero.length) {
      if (i + 1 < nonzero.length && nonzero[i].val === nonzero[i + 1].val) {
        const merged = nonzero[i].val * 2;
        gained += merged;
        outValues.push(merged);
        outSrc.push(nonzero[i].idx);
        outMerge.push(true);
        i += 2;
      } else {
        outValues.push(nonzero[i].val);
        outSrc.push(nonzero[i].idx);
        outMerge.push(false);
        i += 1;
      }
    }
    while (outValues.length < 4) {
      outValues.push(0);
      outSrc.push(-1);
      outMerge.push(false);
    }
    return { outValues, outSrc, outMerge, gained };
  }

  move(dr: number, dc: number): boolean {
    if (this.over) return false;
    // Complete any in-flight animation cleanly if player plays quickly
    if (this.anim) {
      this.anim = null;
    }

    const prevGrid = this.grid.map((row) => [...row]);
    const prevScore = this.score;
    const prevMax = this.maxTile;
    const prevWon = this.won;

    const nextGrid = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    const moves: AnimTile[] = [];
    let totalGained = 0;
    let nextMax = prevMax;

    const processLine = (slots: [number, number][]) => {
      const values = slots.map(([r, c]) => this.grid[r][c]);
      const { outValues, outSrc, outMerge, gained } = this.slideLine(values);
      totalGained += gained;
      for (let j = 0; j < 4; j++) {
        const [tr, tc] = slots[j];
        const v = outValues[j];
        nextGrid[tr][tc] = v;
        if (v > 0) {
          nextMax = Math.max(nextMax, v);
          moves.push({
            from: slots[outSrc[j]],
            to: [tr, tc],
            value: v,
            merge: outMerge[j],
          });
        }
      }
    };

    if (dr === -1) {
      for (let c = 0; c < 4; c++) {
        processLine([[0, c], [1, c], [2, c], [3, c]]);
      }
    } else if (dr === 1) {
      for (let c = 0; c < 4; c++) {
        processLine([[3, c], [2, c], [1, c], [0, c]]);
      }
    } else if (dc === -1) {
      for (let r = 0; r < 4; r++) {
        processLine([[r, 0], [r, 1], [r, 2], [r, 3]]);
      }
    } else {
      for (let r = 0; r < 4; r++) {
        processLine([[r, 3], [r, 2], [r, 1], [r, 0]]);
      }
    }

    let changed = false;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (nextGrid[r][c] !== prevGrid[r][c]) {
          changed = true;
          break;
        }
      }
    }

    if (!changed) return false;

    this.history.push({
      grid: prevGrid,
      score: prevScore,
      maxTile: prevMax,
      won: prevWon,
    });
    if (this.history.length > UNDO_LIMIT) {
      this.history.shift();
    }

    this.grid = nextGrid;
    this.score = prevScore + totalGained;
    this.maxTile = nextMax;

    const spawn = this.addTile();
    if (spawn) {
      moves.push({
        from: [spawn[0], spawn[1]],
        to: [spawn[0], spawn[1]],
        value: spawn[2],
        merge: false,
        isNew: true,
      });
    }

    this.anim = { t: 0, dur: ANIM_DURATION, tiles: moves };
    if (this.maxTile >= 2048) {
      this.won = true;
    }
    this.checkOver();
    return true;
  }

  checkOver(): void {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (this.grid[r][c] === 0) return;
        if (c + 1 < 4 && this.grid[r][c] === this.grid[r][c + 1]) return;
        if (r + 1 < 4 && this.grid[r][c] === this.grid[r + 1][c]) return;
      }
    }
    this.over = true;
  }

  undo(): boolean {
    if (this.history.length === 0) return false;
    this.anim = null;
    const entry = this.history.pop()!;
    this.grid = entry.grid;
    this.score = entry.score;
    this.maxTile = entry.maxTile;
    this.won = entry.won;
    this.over = false;
    return true;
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
    if (lower === 'u') {
      this.undo();
      return;
    }
    if (input.key === 'ArrowUp' || lower === 'w') this.move(-1, 0);
    else if (input.key === 'ArrowDown' || lower === 's') this.move(1, 0);
    else if (input.key === 'ArrowLeft' || lower === 'a') this.move(0, -1);
    else if (input.key === 'ArrowRight' || lower === 'd') this.move(0, 1);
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
    if (this.anim) {
      this.anim.t += dt;
      if (this.anim.t >= this.anim.dur) {
        this.anim = null;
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

  private tileCenter(r: number, c: number): [number, number] {
    return [
      this.ox + c * (this.tile + this.gap) + this.tile / 2,
      this.oy + r * (this.tile + this.gap) + this.tile / 2,
    ];
  }

  private drawTile(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    value: number,
    scale = 1
  ): void {
    const size = this.tile * scale;
    const color = TILE_COLORS[value] ?? '#231e2d';
    drawRoundRect(ctx, cx - size / 2, cy - size / 2, size, size, 10, color);
    const fs = value >= 1000 ? 20 : value >= 100 ? 26 : 32;
    const fg = value === 2 || value === 4 ? '#282832' : COLORS.FG;
    drawText(ctx, String(value), cx, cy, fs, fg, {
      bold: true,
      align: 'center',
      baseline: 'middle',
    });
  }

  draw(ctx: CanvasRenderingContext2D): void {
    clearCanvas(ctx);

    // Draw background slots
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const [cx, cy] = this.tileCenter(r, c);
        drawRoundRect(
          ctx,
          cx - this.tile / 2,
          cy - this.tile / 2,
          this.tile,
          this.tile,
          10,
          COLORS.GRID_D
        );
      }
    }

    if (this.anim) {
      const frac = Math.min(1, this.anim.t / this.anim.dur);
      const ease = 1 - Math.pow(1 - frac, 2);
      for (const t of this.anim.tiles) {
        const [fx, fy] = this.tileCenter(t.from[0], t.from[1]);
        const [tx, ty] = this.tileCenter(t.to[0], t.to[1]);
        const cx = fx + (tx - fx) * ease;
        const cy = fy + (ty - fy) * ease;
        let scale = 1;
        if (t.isNew) {
          scale = 0.55 + 0.45 * ease;
        } else if (t.merge) {
          scale = 1 + 0.16 * Math.sin(frac * Math.PI);
        }
        this.drawTile(ctx, cx, cy, t.value, scale);
      }
    } else {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const val = this.grid[r][c];
          if (val > 0) {
            const [cx, cy] = this.tileCenter(r, c);
            this.drawTile(ctx, cx, cy, val);
          }
        }
      }
    }

    drawText(ctx, `P ${this.score}`, 20, 14, 24, COLORS.FG, { bold: true });
    drawText(
      ctx,
      this.won ? '2048! · U:undo' : 'U:undo',
      CANVAS - 20,
      18,
      16,
      this.won ? COLORS.YELLOW : COLORS.DIM,
      { bold: this.won, align: 'right' }
    );
  }
}
