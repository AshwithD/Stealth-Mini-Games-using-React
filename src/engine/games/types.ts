import { GameKey } from '../constants';

export interface GameInputKey {
  key: string;
  code: string;
}

export interface GameEndRecord {
  value: number;
  higherIsBetter: boolean;
  label: string;
}

export interface MiniGame {
  readonly key: GameKey;
  readonly name: string;
  readonly acceptsTyping?: boolean;
  score: number;
  over: boolean;
  won: boolean;
  done: boolean;
  best: number;
  newBest: boolean;

  reset(): void;
  update(dt: number): void;
  handleKeyDown(input: GameInputKey): void;
  handleKeyUp?(input: GameInputKey): void;
  handlePointerDown(x: number, y: number): void;
  handlePointerMove(x: number, y: number, buttons: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  recordValue(): GameEndRecord;
}
