import { useEffect, useRef, useState } from 'react';
import { CANVAS, DRAG_THRESHOLD, GameKey } from '../engine/constants';
import { createGame, MiniGame } from '../engine/games';

export interface GameOverSnapshot {
  label: string;
  won: boolean;
  best: number;
  newBest: boolean;
}

interface GameCanvasProps {
  gameKey: GameKey;
  paused: boolean;
  onTogglePause: () => void;
  onExitMenu: () => void;
  onGameOver: (
    key: GameKey,
    value: number,
    won: boolean,
    higherIsBetter: boolean
  ) => { best: number; newBest: boolean };
  onPhaseChange: (phase: 'playing' | 'paused' | 'gameover') => void;
}

export function GameCanvas({
  gameKey,
  paused,
  onTogglePause,
  onExitMenu,
  onGameOver,
  onPhaseChange,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameRef = useRef<MiniGame | null>(null);
  const savedRef = useRef(false);
  const overAtRef = useRef(0);
  const pausedRef = useRef(paused);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);

  const onTogglePauseRef = useRef(onTogglePause);
  const onExitMenuRef = useRef(onExitMenu);
  const onGameOverRef = useRef(onGameOver);
  const onPhaseChangeRef = useRef(onPhaseChange);

  onTogglePauseRef.current = onTogglePause;
  onExitMenuRef.current = onExitMenu;
  onGameOverRef.current = onGameOver;
  onPhaseChangeRef.current = onPhaseChange;
  pausedRef.current = paused;

  const [overSnapshot, setOverSnapshot] = useState<GameOverSnapshot | null>(null);
  const [restartToken, setRestartToken] = useState(0);

  useEffect(() => {
    if (overSnapshot) {
      onPhaseChangeRef.current('gameover');
    } else if (paused) {
      onPhaseChangeRef.current('paused');
    } else {
      onPhaseChangeRef.current('playing');
    }
  }, [paused, overSnapshot]);

  useEffect(() => {
    const game = createGame(gameKey);
    gameRef.current = game;
    savedRef.current = false;
    overAtRef.current = 0;
    setOverSnapshot(null);
    onPhaseChangeRef.current('playing');

    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.max(0, Math.min(rawDt, 0.05));

      const g = gameRef.current;
      if (g) {
        if (!pausedRef.current) {
          g.update(dt);
          if (g.done) {
            onExitMenuRef.current();
            return;
          }
          if (g.over && !savedRef.current) {
            savedRef.current = true;
            overAtRef.current = performance.now();
            const rec = g.recordValue();
            const res = onGameOverRef.current(g.key, rec.value, g.won, rec.higherIsBetter);
            g.best = res.best;
            g.newBest = res.newBest;
            setOverSnapshot({
              label: rec.label,
              won: g.won,
              best: res.best,
              newBest: res.newBest,
            });
          }
        }

        const ctx = canvasRef.current?.getContext('2d');
        if (ctx) {
          ctx.setTransform(2, 0, 0, 2, 0, 0);
          g.draw(ctx);
        }
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    const handleKeyDown = (e: KeyboardEvent) => {
      const g = gameRef.current;
      if (!g) return;

      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === ' '
      ) {
        e.preventDefault();
      }

      if (e.repeat) {
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        onExitMenuRef.current();
        return;
      }

      // Pause with P only when the active game doesn't require typing letters (fixes Type Rush bug)
      if (!g.over && !g.acceptsTyping && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        onTogglePauseRef.current();
        return;
      }

      if (pausedRef.current) {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onTogglePauseRef.current();
        }
        return;
      }

      if (g.over) {
        // Ignore stray keypresses right at the moment of game over
        if (performance.now() - overAtRef.current < 350) {
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setRestartToken((n) => n + 1);
        }
        return;
      }

      g.handleKeyDown({ key: e.key, code: e.code });
      if (g.done) {
        onExitMenuRef.current();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const g = gameRef.current;
      if (!g) return;
      g.handleKeyUp?.({ key: e.key, code: e.code });
    };

    const handleWindowBlur = () => {
      const g = gameRef.current;
      if (!g?.handleKeyUp) return;
      for (const k of [
        { key: 'ArrowLeft', code: 'ArrowLeft' },
        { key: 'ArrowRight', code: 'ArrowRight' },
        { key: 'ArrowUp', code: 'ArrowUp' },
        { key: 'ArrowDown', code: 'ArrowDown' },
        { key: 'a', code: 'KeyA' },
        { key: 'd', code: 'KeyD' },
        { key: 'w', code: 'KeyW' },
        { key: 's', code: 'KeyS' },
      ]) {
        g.handleKeyUp(k);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [gameKey, restartToken]);

  const toCanvasCoords = (clientX: number, clientY: number): [number, number] | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = ((clientX - rect.left) / rect.width) * CANVAS;
    const y = ((clientY - rect.top) / rect.height) * CANVAS;
    return [x, y];
  };

  return (
    <div className="relative w-[360px] h-[360px] bg-[#17191f]" data-testid="game-stage">
      <canvas
        ref={canvasRef}
        width={CANVAS * 2}
        height={CANVAS * 2}
        data-testid="game-canvas"
        className="block w-[360px] h-[360px] cursor-crosshair"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          if (e.button !== 0 || !pointerDownPosRef.current) return;
          const dx = e.clientX - pointerDownPosRef.current.x;
          const dy = e.clientY - pointerDownPosRef.current.y;
          pointerDownPosRef.current = null;
          // Ignore if this gesture was a window drag
          if (dx * dx + dy * dy > DRAG_THRESHOLD * DRAG_THRESHOLD) return;
          if (pausedRef.current) return;
          const coords = toCanvasCoords(e.clientX, e.clientY);
          const g = gameRef.current;
          if (!coords || !g) return;
          if (g.over) {
            onExitMenu();
            return;
          }
          g.handlePointerDown(coords[0], coords[1]);
          if (g.done) {
            onExitMenu();
          }
        }}
        onPointerMove={(e) => {
          if (pausedRef.current) return;
          const coords = toCanvasCoords(e.clientX, e.clientY);
          const g = gameRef.current;
          if (!coords || !g) return;
          g.handlePointerMove(coords[0], coords[1], e.buttons);
        }}
      />

      {/* Paused overlay (opaque inset card, no backdrop-blur) */}
      {paused && !overSnapshot && (
        <div
          className="absolute inset-0 bg-[#101218]/92 flex items-center justify-center p-6"
          role="dialog"
          aria-label="Game Paused"
        >
          <div className="w-full h-full rounded-[22px] bg-[#16181e] border-[2.5px] border-[#606a80] flex flex-col items-center justify-center gap-4 px-5">
            <h2 className="text-[36px] font-bold tracking-wider text-[#f6ca5c]">PAUSED</h2>
            <p className="text-[13px] text-[#78808c]">Press P to resume</p>
            <div className="flex gap-2.5 mt-1">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTogglePause();
                }}
                className="px-4 py-2 rounded-lg bg-[#58c6ff] text-[#17191f] text-[13px] font-bold cursor-pointer hover:bg-[#7bd3ff]"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTogglePause();
                  setRestartToken((n) => n + 1);
                }}
                className="px-3.5 py-2 rounded-lg bg-[#262a34] text-[#eceff6] text-[13px] font-semibold cursor-pointer hover:bg-[#323744]"
              >
                Restart
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onExitMenu();
                }}
                className="px-3.5 py-2 rounded-lg bg-[#262a34] text-[#9aa4b4] text-[13px] font-semibold cursor-pointer hover:bg-[#323744]"
              >
                Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over / Win overlay */}
      {overSnapshot && (
        <div
          className="absolute inset-0 bg-[#101218]/95 flex items-center justify-center p-6"
          role="dialog"
          aria-label={overSnapshot.won ? 'Victory' : 'Game Over'}
        >
          <div
            className={`w-full h-full rounded-[22px] bg-[#16181e] border-[2.5px] ${
              overSnapshot.won ? 'border-[#48de78]' : 'border-[#78808c]'
            } flex flex-col items-center justify-center gap-3 px-5 text-center`}
          >
            <h2
              className={`text-[38px] font-bold tracking-wider ${
                overSnapshot.won ? 'text-[#48de78]' : 'text-[#f25c5c]'
              }`}
            >
              {overSnapshot.won ? 'WIN!' : 'OVER'}
            </h2>
            <p className="text-[20px] font-bold text-[#eceff6] tabular-nums">
              {overSnapshot.label}
            </p>
            {overSnapshot.newBest ? (
              <p className="text-[14px] font-bold text-[#f6ca5c] tabular-nums">
                NEW BEST {overSnapshot.best}!
              </p>
            ) : (
              <p className="text-[14px] text-[#78808c] tabular-nums">
                BEST {overSnapshot.best}
              </p>
            )}
            <div className="flex gap-2.5 mt-2">
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setRestartToken((n) => n + 1);
                }}
                className="px-4 py-2 rounded-lg bg-[#58c6ff] text-[#17191f] text-[13px] font-bold cursor-pointer hover:bg-[#7bd3ff]"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onExitMenu();
                }}
                className="px-4 py-2 rounded-lg bg-[#262a34] text-[#eceff6] text-[13px] font-semibold cursor-pointer hover:bg-[#323744]"
              >
                Menu [Esc]
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
