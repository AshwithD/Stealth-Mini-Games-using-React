import test from 'node:test';
import assert from 'node:assert/strict';

import {
  emptyStoreData,
  getStoreSummary,
  recordGameResult,
  sanitizeStoreData,
} from '../storage';
import {
  BreakoutGame,
  createGame,
  FlapGame,
  MemoryGame,
  ReactionGame,
  SnakeGame,
  TicTacToeGame,
  TypeRushGame,
} from './index';
import { checkTicWinner, chooseTicAiMove, Mark } from './ticTacToe';
import { ALL_WORDS, WORD_PACKS } from './wordBank';
import { GAME_META } from '../constants';

test('storage records higher-is-better and lower-is-better best scores accurately', () => {
  let data = emptyStoreData();
  let res = recordGameResult(data, '1', 10, false, true);
  assert.equal(res.best, 10);
  assert.equal(res.newBest, true);
  data = res.next;

  res = recordGameResult(data, '1', 15, false, true);
  assert.equal(res.best, 15);
  assert.equal(res.newBest, true);
  data = res.next;

  res = recordGameResult(data, '1', 4, false, true);
  assert.equal(res.best, 15);
  assert.equal(res.newBest, false);
  data = res.next;

  // Memory: lower moves is better
  res = recordGameResult(data, '5', 14, true, false);
  assert.equal(res.best, 14);
  assert.equal(res.newBest, true);
  data = res.next;

  res = recordGameResult(data, '5', 10, true, false);
  assert.equal(res.best, 10);
  assert.equal(res.newBest, true);
  data = res.next;

  res = recordGameResult(data, '5', 18, true, false);
  assert.equal(res.best, 10);
  assert.equal(res.newBest, false);
  data = res.next;

  const summary = getStoreSummary(data);
  assert.equal(summary.length, 2);
  assert.equal(data.totalScore, 10 + 15 + 4 + 14 + 10 + 18);

  const sanitized = sanitizeStoreData({ best: { '1': -5, '2': 42 }, totalScore: 'bad' });
  assert.equal(sanitized.best['1'], undefined);
  assert.equal(sanitized.best['2'], 42);
  assert.equal(sanitized.totalScore, 0);
});

test('all 7 games start fair and survive initial updates without crashing or ending', () => {
  for (const meta of GAME_META) {
    const game = createGame(meta.key);
    assert.equal(game.over, false, `${meta.name} should not start over`);
    assert.equal(game.won, false, `${meta.name} should not start won`);
    assert.equal(game.done, false, `${meta.name} should not start done`);
    for (let i = 0; i < 15; i++) {
      game.update(1 / 60);
    }
    assert.equal(game.over, false, `${meta.name} should survive first 250ms`);
  }
});

test('Snake toggles wrap/walls mode and blocks rapid 180-degree self-reversal', () => {
  const snake = new SnakeGame();
  assert.equal(snake.mode, 'wrap');
  snake.handleKeyDown({ key: 'm', code: 'KeyM' });
  assert.equal(snake.mode, 'walls');

  // Moving right initially; pressing up then left before next step must NOT allow instant left reversal
  snake.handleKeyDown({ key: 'ArrowUp', code: 'ArrowUp' });
  snake.handleKeyDown({ key: 'ArrowLeft', code: 'ArrowLeft' });
  assert.deepEqual(snake.dir, { x: 0, y: -1 });
});

test('Type Rush completes words containing t, p, and q without issues and counts 3 mistakes as over', () => {
  const tr = new TypeRushGame();
  tr.word = 'report';
  tr.progress = 0;
  for (const ch of 'report') {
    tr.handleKeyDown({ key: ch, code: `Key${ch.toUpperCase()}` });
  }
  assert.equal(tr.score, 10);
  assert.equal(tr.combo, 1);

  const tr2 = new TypeRushGame();
  tr2.word = 'code';
  tr2.progress = 0;
  tr2.handleKeyDown({ key: 'z', code: 'KeyZ' });
  tr2.handleKeyDown({ key: 'z', code: 'KeyZ' });
  assert.equal(tr2.over, false);
  tr2.handleKeyDown({ key: 'z', code: 'KeyZ' });
  assert.equal(tr2.over, true);
});

test('Tic-Tac-Toe detects wins/draws and Hard Minimax AI is provably unbeatable', () => {
  assert.equal(checkTicWinner(['X', 'X', 'X', null, null, null, null, null, null]).winner, 'X');
  assert.equal(checkTicWinner(['O', null, null, null, 'O', null, null, null, 'O']).winner, 'O');
  assert.equal(checkTicWinner(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X']).winner, 'draw');

  // Must take immediate winning move
  const winMove = chooseTicAiMove(['O', 'O', null, 'X', 'X', null, null, null, null], 'O', 'hard');
  assert.equal(winMove, 2);

  // Must block immediate human win
  const blockMove = chooseTicAiMove(['X', 'X', null, 'O', null, null, null, null, null], 'O', 'hard');
  assert.equal(blockMove, 2);

  // Exhaustive verification: Hard AI ('O') never loses to any human ('X') move sequence
  const verifyUnbeatable = (board: Mark[], turn: 'X' | 'O') => {
    const res = checkTicWinner(board);
    if (res.winner !== null) {
      assert.notEqual(res.winner, 'X', `Hard AI lost on board ${JSON.stringify(board)}`);
      return;
    }
    if (turn === 'X') {
      for (let i = 0; i < 9; i++) {
        if (board[i] !== null) continue;
        board[i] = 'X';
        verifyUnbeatable(board, 'O');
        board[i] = null;
      }
    } else {
      const move = chooseTicAiMove(board, 'O', 'hard', () => 0);
      assert.ok(move >= 0 && board[move] === null);
      board[move] = 'O';
      verifyUnbeatable(board, 'X');
      board[move] = null;
    }
  };
  // Test human opening on center, corner, and edge (covers all board symmetries)
  for (const first of [0, 1, 4]) {
    const b: Mark[] = Array(9).fill(null);
    b[first] = 'X';
    verifyUnbeatable(b, 'O');
  }
});

test('Flappy respects start grace, spawns pipes continuously, and ends without input', () => {
  const flap = new FlapGame();
  for (let i = 0; i < 60; i++) {
    flap.update(1 / 60);
  }
  assert.equal(flap.over, false);

  for (let i = 0; i < 400; i++) {
    flap.update(1 / 60);
    if (flap.over) break;
  }
  assert.equal(flap.over, true);
});

test('Memory matches pairs, flips mismatches back, and wins with lower-is-better record', () => {
  const mem = new MemoryGame();
  const sym0 = mem.cards[0].symbol;
  const diffIdx = mem.cards.findIndex((c, i) => i > 0 && c.symbol !== sym0);
  mem.flip(0);
  mem.flip(diffIdx);
  assert.equal(mem.locked, true);
  mem.update(MemoryGame.FLIP_BACK_DELAY + 0.1);
  assert.equal(mem.locked, false);
  assert.equal(mem.cards[0].up, false);

  // Clear all pairs
  const mem2 = new MemoryGame();
  const seen = new Set<string>();
  for (const card of mem2.cards) {
    if (seen.has(card.symbol)) continue;
    seen.add(card.symbol);
    const pair = mem2.cards
      .map((c, idx) => (c.symbol === card.symbol ? idx : -1))
      .filter((idx) => idx >= 0);
    mem2.flip(pair[0]);
    mem2.flip(pair[1]);
  }
  assert.equal(mem2.over, true);
  assert.equal(mem2.won, true);
  assert.equal(mem2.recordValue().higherIsBetter, false);
});

test('Reaction hits score and record ms, and 3 expiries end the game', () => {
  const r = new ReactionGame();
  r.update(0.25);
  assert.ok(r.target);
  const { x, y } = r.target;
  r.handlePointerDown(x, y);
  assert.equal(r.score, 1);
  assert.ok((r.bestReactionMs() ?? 0) >= 200);

  r.update(5.0);
  r.update(5.0);
  r.update(5.0);
  assert.equal(r.lives, 0);
  assert.equal(r.over, true);
});

test('Breakout moves paddle on hover (buttons === 0), launches ball, and wins when bricks cleared', () => {
  const b = new BreakoutGame();
  const startPaddle = b.paddleX;
  b.handlePointerMove(60, 200, 0);
  assert.notEqual(b.paddleX, startPaddle);

  b.handleKeyDown({ key: ' ', code: 'Space' });
  assert.equal(b.launched, true);
  assert.notEqual(b.vy, 0);

  for (const brick of b.bricks) brick.alive = false;
  b.update(1 / 60);
  assert.equal(b.over, true);
  assert.equal(b.won, true);
});

test('Snake 2-move dirQueue executes rapid corner turn cleanly without reversing', () => {
  const snake = new SnakeGame();
  const startHead = { ...snake.body[0] };
  // Moving right initially; queue Up then Left inside one step interval
  snake.handleKeyDown({ key: 'ArrowUp', code: 'ArrowUp' });
  snake.handleKeyDown({ key: 'ArrowLeft', code: 'ArrowLeft' });
  assert.deepEqual(snake.dir, { x: 0, y: -1 });

  snake.step(); // step 1: goes Up
  assert.deepEqual(snake.body[0], { x: startHead.x, y: startHead.y - 1 });
  assert.deepEqual(snake.dir, { x: -1, y: 0 });

  snake.step(); // step 2: goes Left
  assert.deepEqual(snake.body[0], { x: startHead.x - 1, y: startHead.y - 1 });
  assert.equal(snake.over, false);
});

test('Type Rush deals a fresh word on timeout instead of repeating the same word', () => {
  const tr = new TypeRushGame();
  tr.word = 'zzcustom';
  tr.pool = ['alpha', 'bravo'];
  tr.update(tr.timeTotal + 0.05);
  assert.equal(tr.mistakes, 1);
  assert.notEqual(tr.word, 'zzcustom');
  assert.equal(tr.over, false);
});

test('TicTacToeGame plays rounds, cycles difficulty, scores player wins, and ends on AI win', () => {
  const g = new TicTacToeGame();
  assert.equal(g.difficulty, 'med');
  g.handleKeyDown({ key: 'm', code: 'KeyM' });
  assert.equal(g.difficulty, 'hard');
  g.handleKeyDown({ key: 'm', code: 'KeyM' });
  assert.equal(g.difficulty, 'easy');

  // Human places X in center, AI replies with O after update
  assert.equal(g.placeHumanMove(4), true);
  assert.equal(g.board[4], 'X');
  assert.equal(g.turn, 'O');
  g.update(0.4);
  assert.equal(g.board.filter((c) => c === 'O').length, 1);
  assert.equal(g.turn, 'X');

  // Simulated player win scores points and advances to next round
  g.startRound('X');
  g.board = ['X', 'X', null, 'O', 'O', null, null, null, null];
  g.placeHumanMove(2);
  assert.equal(g.roundOutcome, 'X');
  assert.equal(g.wins, 1);
  assert.ok(g.score > 0);
  g.update(1.1);
  assert.equal(g.roundOutcome, null);
  assert.equal(g.over, false);

  // Simulated AI win triggers game over after showcase delay
  g.startRound('O');
  g.board = ['O', 'O', null, 'X', 'X', null, null, null, null];
  g.difficulty = 'hard';
  g.executeAiMove();
  assert.equal(g.roundOutcome, 'O');
  g.update(0.8);
  assert.equal(g.over, true);
});

test('Flappy constrains consecutive pipe gapY deltas for fair playability', () => {
  const flap = new FlapGame();
  for (let i = 0; i < 12; i++) {
    flap.pipes.push((flap as unknown as { createPipe(): { x: number; gapY: number; gap: number; passed: boolean } }).createPipe());
  }
  for (let i = 1; i < flap.pipes.length; i++) {
    const delta = Math.abs(flap.pipes[i].gapY - flap.pipes[i - 1].gapY);
    assert.ok(delta <= 110.5, `Pipe delta ${delta} exceeded 110px`);
  }
});

test('Memory pointer click dismisses mismatch lock immediately and flips the new card', () => {
  const mem = new MemoryGame();
  const sym0 = mem.cards[0].symbol;
  const diffIdx = mem.cards.findIndex((c, i) => i > 0 && c.symbol !== sym0);
  const thirdIdx = mem.cards.findIndex((c, i) => i > 0 && i !== diffIdx);
  mem.flip(0);
  mem.flip(diffIdx);
  assert.equal(mem.locked, true);

  const rect = mem.cardRect(thirdIdx);
  mem.handlePointerDown(rect.x + rect.w / 2, rect.y + rect.h / 2);
  assert.equal(mem.locked, false);
  assert.equal(mem.cards[0].up, false);
  assert.equal(mem.cards[diffIdx].up, false);
  assert.equal(mem.cards[thirdIdx].up, true);
});

test('Reaction penalizes misclicks by reducing remaining target time without losing a life directly', () => {
  const r = new ReactionGame();
  assert.ok(r.target);
  const before = r.lifeLeft;
  // Click far corner away from target (MARGIN = 56 keeps target inside [56, 304])
  r.handlePointerDown(5, 5);
  assert.ok(r.lifeLeft < before);
  assert.equal(r.lives, 3);
  assert.equal(r.score, 0);
});

test('Breakout supports continuous held-key movement and prevents near-horizontal ball traps', () => {
  const b = new BreakoutGame();
  const x0 = b.paddleX;
  b.handleKeyDown({ key: 'ArrowRight', code: 'ArrowRight' });
  const afterDown = b.paddleX;
  assert.ok(afterDown > x0);
  b.update(0.1);
  assert.ok(b.paddleX > afterDown);
  const afterHold = b.paddleX;
  b.handleKeyUp({ key: 'ArrowRight', code: 'ArrowRight' });
  b.update(0.1);
  assert.equal(b.paddleX, afterHold);

  // Verify brick bounce enforces minimum vertical velocity
  b.launched = true;
  const targetBrick = b.bricks[0];
  b.ball = { x: targetBrick.x - 2, y: targetBrick.y + 8 };
  b.vx = 200;
  b.vy = 2;
  b.update(0.02);
  assert.ok(Math.abs(b.vy) >= b.speed * 0.25);
});

test('Word bank provides 2,000+ clean offline words across 8 themed packs and Type Rush avoids repeats', () => {
  assert.equal(WORD_PACKS.length, 8);
  assert.ok(ALL_WORDS.length >= 2000, `Expected >= 2000 unique words, got ${ALL_WORDS.length}`);
  for (const w of ALL_WORDS) {
    assert.match(w, /^[a-z]{3,8}$/, `Invalid word in bank: "${w}"`);
  }

  const s1 = new TypeRushGame();
  const s2 = new TypeRushGame();
  assert.notEqual(s1.themeLabel, s2.themeLabel);
  assert.notEqual(s1.word, s2.word);

  const seen = new Set<string>([s1.word]);
  for (let i = 0; i < 200; i++) {
    for (const ch of s1.word) {
      s1.handleKeyDown({ key: ch, code: `Key${ch.toUpperCase()}` });
    }
    assert.equal(seen.has(s1.word), false, `Repeated word "${s1.word}" inside single session`);
    seen.add(s1.word);
  }
});


