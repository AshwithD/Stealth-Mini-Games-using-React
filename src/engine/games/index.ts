import { GameKey } from '../constants';
import { MiniGame } from './types';
import { SnakeGame } from './snake';
import { TypeRushGame } from './typeRush';
import { TicTacToeGame } from './ticTacToe';
import { FlapGame } from './flap';
import { MemoryGame } from './memory';
import { ReactionGame } from './reaction';
import { BreakoutGame } from './breakout';

export function createGame(key: GameKey): MiniGame {
  switch (key) {
    case '1':
      return new SnakeGame();
    case '2':
      return new TypeRushGame();
    case '3':
      return new TicTacToeGame();
    case '4':
      return new FlapGame();
    case '5':
      return new MemoryGame();
    case '6':
      return new ReactionGame();
    case '7':
      return new BreakoutGame();
  }
}

export {
  SnakeGame,
  TypeRushGame,
  TicTacToeGame,
  FlapGame,
  MemoryGame,
  ReactionGame,
  BreakoutGame,
};
export type { MiniGame } from './types';
