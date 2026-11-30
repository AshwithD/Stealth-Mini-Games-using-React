import { CANVAS, COLORS, TILE_COLORS } from '../constants';
import { clearCanvas, drawBevelRect, drawRoundRect, drawText } from '../canvasHelpers';
import { EffectsPool } from '../effects';
import { GameEndRecord, GameInputKey, MiniGame } from './types';

interface AnimTile {
  from: [number, number];
  to: [number, number];
  value: number;
  merge: boolean;
  isNew?: boolean;
  underlay?: boolean;
}

interface HistoryEntry {
  grid: number[][];
  score: number;
  maxTile: number;
  won: boolean;
}

const ANIM_DURATION = 0.14;
const UNDO_LIMIT = 20;

export class Game2048 implements MiniGame {
  readonly key = '3' as const;
  readonly name = '2048';

  readonly gap = 10;
  readonly tile = 66;
  readonly ox = 33;
  readonly oy = 52;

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
  private effects = new EffectsPool(64, 12, 6);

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
    this.effects.clear();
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
    outSrcs: number[][];
    outMerge: boolean[];
    gained: number;
  } {
    const nonzero: Array<{ idx: number; val: number }> = [];
    for (let i = 0; i < values.length; i++) {
      if (values[i] !== 0) nonzero.push({ idx: i, val: values[i] });
    }
    const outValues: number[] = [];
    const outSrcs: number[][] = [];
    const outMerge: boolean[] = [];
    let gained = 0;

    let i = 0;
    while (i < nonzero.length) {
      if (i + 1 < nonzero.length && nonzero[i].val === nonzero[i + 1].val) {
        const merged = nonzero[i].val * 2;
        gained += merged;
        outValues.push(merged);
        outSrcs.push([nonzero[i].idx, nonzero[i + 1].idx]);
        outMerge.push(true);
        i += 2;
      } else {
        outValues.push(nonzero[i].val);
        outSrcs.push([nonzero[i].idx]);
        outMerge.push(false);
        i += 1;
      }
    }
    while (outValues.length < 4) {
      outValues.push(0);
      outSrcs.push([]);
      outMerge.push(false);
    }
    return { outValues, outSrcs, outMerge, gained };
  }

  move(dr: number, dc: number): boolean {
    if (this.over) return false;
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
      const { outValues, outSrcs, outMerge, gained } = this.slideLine(values);
      totalGained += gained;
      for (let j = 0; j < 4; j++) {
        const [tr, tc] = slots[j];
        const v = outValues[j];
        nextGrid[tr][tc] = v;
        if (v > 0) {
          nextMax = Math.max(nextMax, v);
          if (outMerge[j]) {
            const half = v / 2;
            for (const srcIdx of outSrcs[j]) {
              moves.push({
                from: slots[srcIdx],
                to: [tr, tc],
                value: half,
                merge: false,
                underlay: true,
              });
            }
            moves.push({
              from: [tr, tc],
              to: [tr, tc],
              value: v,
              merge: true,
            });
            const [cx, cy] = this.tileCenter(tr, tc);
            const tileCol = TILE_COLORS[v] ?? COLORS.YELLOW;
            this.effects.burst(cx, cy, tileCol, v >= 64 ? 10 : 6, { speed: 85, size: 2.8 });
            if (v >= 16) {
              this.effects.popup(cx, cy - 10, `+${v}`, tileCol, 15, 0.55);
            }
          } else {
            moves.push({
              from: slots[outSrcs[j][0]],
              to: [tr, tc],
              value: v,
              merge: false,
            });
          }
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
    if (this.maxTile >= 2048 && !prevWon) {
      this.won = true;
      this.effects.popup(CANVAS / 2, 160, '2048!', COLORS.YELLOW, 24, 1.0);
      this.effects.burst(CANVAS / 2, 180, COLORS.YELLOW, 18, { speed: 140 });
    } else if (this.maxTile >= 2048) {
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
    this.effects.update(dt);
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
    if (value >= 128) {
      drawRoundRect(
        ctx,
        cx - size / 2 - 2,
        cy - size / 2 - 2,
        size + 4,
        size + 4,
        12,
        'rgba(250, 176, 84, 0.22)'
      );
    }
    drawBevelRect(ctx, cx - size / 2, cy - size / 2, size, size, 9, color);
    const fs = value >= 1000 ? 20 : value >= 100 ? 25 : 31;
    const fg = value === 2 || value === 4 ? '#282832' : COLORS.FG;
    drawText(ctx, String(value), cx, cy + 1, fs, fg, {
      bold: true,
      align: 'center',
      baseline: 'middle',
    });
  }

  draw(ctx: CanvasRenderingContext2D): void {
    clearCanvas(ctx);

    // Recessed board frame
    const boardW = 4 * this.tile + 3 * this.gap + 16;
    drawRoundRect(
      ctx,
      this.ox - 8,
      this.oy - 8,
      boardW,
      boardW,
      14,
      '#20242d',
      '#343946',
      1.5
    );

    // Background slots
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const [cx, cy] = this.tileCenter(r, c);
        drawRoundRect(
          ctx,
          cx - this.tile / 2,
          cy - this.tile / 2,
          this.tile,
          this.tile,
          9,
          COLORS.GRID_D
        );
      }
    }

    if (this.anim) {
      const frac = Math.min(1, this.anim.t / this.anim.dur);
      const ease = 1 - Math.pow(1 - frac, 2);

      // Draw sliding tiles first, then merged/new tiles on top
      for (const pass of [0, 1]) {
        for (const t of this.anim.tiles) {
          const isOverlay = Boolean(t.merge || t.isNew);
          if ((pass === 0 && isOverlay) || (pass === 1 && !isOverlay)) continue;
          if (t.underlay && frac > 0.72) continue;

          const [fx, fy] = this.tileCenter(t.from[0], t.from[1]);
          const [tx, ty] = this.tileCenter(t.to[0], t.to[1]);
          const cx = fx + (tx - fx) * ease;
          const cy = fy + (ty - fy) * ease;
          let scale = 1;
          if (t.isNew) {
            if (frac < 0.35) continue;
            const nf = (frac - 0.35) / 0.65;
            scale = 0.55 + 0.45 * nf;
          } else if (t.merge) {
            if (frac < 0.55) continue;
            const mf = (frac - 0.55) / 0.45;
            scale = 1 + 0.16 * Math.sin(mf * Math.PI);
          }
          this.drawTile(ctx, cx, cy, t.value, scale);
        }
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

    drawText(ctx, `P ${this.score}`, 25, 14, 22, COLORS.FG, { bold: true });
    drawText(
      ctx,
      this.won ? `2048! · U:undo (${this.history.length})` : `U:undo (${this.history.length})`,
      CANVAS - 25,
      17,
      15,
      this.won ? COLORS.YELLOW : COLORS.DIM,
      { bold: this.won, align: 'right' }
    );

    this.effects.draw(ctx);
  }
}
