import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CANVAS, DRAG_THRESHOLD, GAME_META, GameKey, STEALTH_PX } from './engine/constants';
import {
  emptyStoreData,
  loadStoreData,
  recordGameResult,
  saveStoreData,
  StoreData,
} from './engine/storage';
import { MenuGrid } from './components/MenuGrid';
import { StatsView } from './components/StatsView';
import { GameCanvas } from './components/GameCanvas';

type AppView = 'menu' | 'stats' | 'game';

function resolveAutostartGame(): GameKey | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const val = params.get('autostart');
    if (!val) return null;
    if (val === '1' || val === 'true') return '1';
    const byKey = GAME_META.find((m) => m.key === val);
    if (byKey) return byKey.key;
    const byName = GAME_META.find(
      (m) => m.name.toLowerCase() === val.toLowerCase() || m.label.toLowerCase() === val.toLowerCase()
    );
    return byName ? byName.key : '1';
  } catch {
    return null;
  }
}

export default function App() {
  const initialGame = useMemo(() => resolveAutostartGame(), []);
  const [view, setView] = useState<AppView>(initialGame ? 'game' : 'menu');
  const [activeGame, setActiveGame] = useState<GameKey | null>(initialGame);
  const [paused, setPaused] = useState(false);
  const [gamePhase, setGamePhase] = useState<'playing' | 'paused' | 'gameover'>('playing');
  const [stealthSize, setStealthSize] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [closed, setClosed] = useState(false);
  const [store, setStore] = useState<StoreData>(() => loadStoreData());

  const desktopBridge = typeof window !== 'undefined' ? window.stealthDesktop : undefined;
  const isDesktop = Boolean(desktopBridge?.isDesktop);
  const windowShellRef = useRef<HTMLDivElement | null>(null);
  const prevStealthRef = useRef(stealthSize);

  // Window offset for drag-to-move in browser mode (desktop mode moves the OS window directly)
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    dragging: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({
    active: false,
    dragging: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  // Sync document.body.dataset.state for predictable state inspection
  useEffect(() => {
    if (closed) {
      document.body.dataset.state = 'closed';
    } else if (hidden) {
      document.body.dataset.state = 'hidden';
    } else if (view === 'game') {
      document.body.dataset.state = gamePhase;
    } else {
      document.body.dataset.state = view;
    }
    document.body.dataset.game = activeGame ?? '';
  }, [view, activeGame, gamePhase, hidden, closed]);

  const closeApp = useCallback(() => {
    if (desktopBridge?.isDesktop) {
      desktopBridge.close();
      return;
    }
    setClosed(true);
    setHidden(false);
    setActiveGame(null);
    setView('menu');
    try {
      window.close();
    } catch {
      // Browser tabs disallow script-closing unless script-opened
    }
  }, [desktopBridge]);

  const startGame = useCallback((key: GameKey) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setActiveGame(key);
    setPaused(false);
    setView('game');
    setHidden(false);
  }, []);

  const exitToMenu = useCallback(() => {
    setView('menu');
    setActiveGame(null);
    setPaused(false);
  }, []);

  const handleRecordGame = useCallback(
    (key: GameKey, value: number, won: boolean, higherIsBetter: boolean) => {
      let result = { best: value, newBest: false };
      setStore((prev) => {
        const recorded = recordGameResult(prev, key, value, won, higherIsBetter);
        saveStoreData(recorded.next);
        result = { best: recorded.best, newBest: recorded.newBest };
        return recorded.next;
      });
      return result;
    },
    []
  );

  const handleResetStats = useCallback(() => {
    const fresh = emptyStoreData();
    saveStoreData(fresh);
    setStore(fresh);
  }, []);

  // Global [~] / Backquote direct-close shortcut across all views & games
  useEffect(() => {
    const onGlobalCloseKey = (e: KeyboardEvent) => {
      if (e.key === '~' || e.key === '`' || e.code === 'Backquote') {
        e.preventDefault();
        e.stopPropagation();
        closeApp();
      }
    };
    window.addEventListener('keydown', onGlobalCloseKey, true);
    return () => window.removeEventListener('keydown', onGlobalCloseKey, true);
  }, [closeApp]);

  // Global keyboard shortcuts when NOT inside an active game (game owns its own keys)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (closed) return;

      if (hidden) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setHidden(false);
        }
        return;
      }

      if (view === 'menu') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'q' || e.key === '9') {
          e.preventDefault();
          setHidden(true);
          return;
        }
        if (e.key === '8') {
          e.preventDefault();
          setView('stats');
          return;
        }
        if (e.key >= '1' && e.key <= '7') {
          e.preventDefault();
          startGame(e.key as GameKey);
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          // Only trigger start if no specific button already has focus
          if (document.activeElement === document.body) {
            e.preventDefault();
            startGame('1');
          }
        }
      } else if (view === 'stats') {
        if (e.key === 'Escape') {
          e.preventDefault();
          setView('menu');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, hidden, closed, startGame]);

  // Global pointer drag listeners (moves OS window in desktop .exe, inner box in browser)
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d.active) return;
      const dx = e.screenX - d.startX;
      const dy = e.screenY - d.startY;
      if (!d.dragging && dx * dx + dy * dy > DRAG_THRESHOLD * DRAG_THRESHOLD) {
        d.dragging = true;
      }
      if (d.dragging) {
        if (desktopBridge?.isDesktop) {
          desktopBridge.dragTo(e.screenX, e.screenY);
        } else {
          setOffset({ x: d.originX + dx, y: d.originY + dy });
        }
      }
    };

    const onPointerUp = () => {
      const d = dragRef.current;
      if (d.active) {
        if (desktopBridge?.isDesktop && d.dragging) {
          desktopBridge.endDrag();
        }
        d.active = false;
        // Brief delay before clearing dragging flag so child click handlers know
        window.setTimeout(() => {
          dragRef.current.dragging = false;
        }, 0);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [desktopBridge]);

  // Sync Electron OS window dimensions with active stealth/normal/hidden layout
  useEffect(() => {
    if (!desktopBridge?.isDesktop) return;

    if (hidden) {
      desktopBridge.setLayout(40, 40, 'bottom-left');
      prevStealthRef.current = stealthSize;
      return;
    }

    const enteredStealth = stealthSize && !prevStealthRef.current;
    prevStealthRef.current = stealthSize;

    const rafId = window.requestAnimationFrame(() => {
      const el = windowShellRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const targetW = stealthSize ? Math.max(122, Math.ceil(rect.width) + 8) : 372;
      const targetH = Math.max(146, Math.ceil(rect.height) + 8);
      desktopBridge.setLayout(targetW, targetH, enteredStealth ? 'bottom-left' : 'stay');
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [desktopBridge, hidden, stealthSize, view, activeGame]);

  const currentMeta = activeGame ? GAME_META.find((m) => m.key === activeGame) : null;
  const displayPx = stealthSize ? STEALTH_PX : CANVAS;
  const scale = displayPx / CANVAS;

  if (closed) {
    return (
      <main className="w-screen h-screen bg-[#0e1015] flex items-center justify-center p-4">
        <div className="w-[360px] h-[360px] rounded-[6px] bg-[#17191f] ring-1 ring-[#2a2f3d] flex flex-col items-center justify-center gap-3 text-center px-6">
          <p className="text-[22px] font-bold tracking-wider text-[#eceff6]">CLOSED</p>
          <p className="text-[12px] text-[#78808c]">
            Application exited via [~] shortcut. You can close this tab or reopen below.
          </p>
          <button
            type="button"
            onClick={() => setClosed(false)}
            className="mt-1 px-4 py-1.5 rounded bg-[#262a34] border border-[#3c424e] hover:border-[#58c6ff] text-[12px] font-semibold text-[#eceff6] hover:text-[#58c6ff] transition-colors cursor-pointer"
          >
            Reopen
          </button>
        </div>
      </main>
    );
  }

  if (hidden) {
    return (
      <main
        className={`w-screen h-screen relative ${
          isDesktop ? 'bg-transparent flex items-center justify-center' : 'bg-[#0e1015]'
        }`}
      >
        <button
          type="button"
          onClick={() => setHidden(false)}
          aria-label="Restore Stealth Mini Games"
          className={`${
            isDesktop ? '' : 'fixed bottom-3 left-3'
          } w-7 h-7 rounded-md bg-[#17191f] border border-[#2d3240] hover:border-[#58c6ff] flex items-center justify-center text-[11px] font-bold text-[#78808c] hover:text-[#58c6ff] transition-colors cursor-pointer`}
          title="Restore Stealth Mini Games"
        >
          ●
        </button>
      </main>
    );
  }

  return (
    <main
      className={`w-screen h-screen relative overflow-hidden flex ${
        isDesktop
          ? 'bg-transparent items-start justify-start p-1'
          : stealthSize
            ? 'bg-[#0e1015] items-end justify-start p-3'
            : 'bg-[#0e1015] items-center justify-center p-4'
      }`}
      onContextMenu={(e) => {
        e.preventDefault();
        setHidden(true);
      }}
    >
      <div
        ref={windowShellRef}
        className={`flex flex-col ${stealthSize ? 'items-start gap-2' : 'items-center gap-2.5'}`}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          if (desktopBridge?.isDesktop) {
            desktopBridge.startDrag(e.screenX, e.screenY);
          }
          dragRef.current = {
            active: true,
            dragging: false,
            startX: e.screenX,
            startY: e.screenY,
            originX: offset.x,
            originY: offset.y,
          };
        }}
        onClickCapture={(e) => {
          if (dragRef.current.dragging) {
            e.stopPropagation();
            e.preventDefault();
          }
        }}
        style={
          isDesktop
            ? undefined
            : {
                transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
              }
        }
      >
        {/* Stealth Borderless Game Box */}
        <section
          aria-label="Stealth Mini Games Window"
          style={{ width: displayPx, height: displayPx }}
          className={`relative overflow-hidden rounded-[6px] bg-[#17191f] ring-1 ring-[#2a2f3d] ${
            isDesktop ? '' : 'shadow-[0_18px_50px_rgba(0,0,0,0.65)]'
          }`}
        >
          <div
            style={{
              width: CANVAS,
              height: CANVAS,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          >
            {view === 'menu' && (
              <MenuGrid
                onSelectGame={startGame}
                onOpenStats={() => setView('stats')}
                onHide={() => setHidden(true)}
                bestScores={store.best}
              />
            )}
            {view === 'stats' && (
              <StatsView
                store={store}
                onBack={() => setView('menu')}
                onReset={handleResetStats}
              />
            )}
            {view === 'game' && activeGame && (
              <GameCanvas
                gameKey={activeGame}
                paused={paused}
                onTogglePause={() => setPaused((p) => !p)}
                onExitMenu={exitToMenu}
                onGameOver={handleRecordGame}
                onPhaseChange={setGamePhase}
              />
            )}
          </div>
        </section>

        {/* Minimal utility strip below the stealth box */}
        <div
          className={`flex flex-col gap-1.5 text-[12px] text-[#78808c] ${
            stealthSize ? 'items-start' : 'w-[360px]'
          } ${
            isDesktop
              ? 'bg-[#12141a]/95 border border-[#262b36] rounded-[6px] px-2 py-1.5 cursor-grab active:cursor-grabbing'
              : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setStealthSize((s) => !s);
                  setOffset({ x: 0, y: 0 });
                }}
                aria-label={stealthSize ? 'Expand to normal 360px size' : 'Shrink to 3 cm stealth size'}
                className="whitespace-nowrap shrink-0 px-2.5 py-1 rounded bg-[#1b1e26] border border-[#2d3240] hover:border-[#58c6ff] text-[#c8d0de] hover:text-[#58c6ff] font-medium transition-colors cursor-pointer"
              >
                {stealthSize ? '360px' : '3 cm Stealth'}
              </button>

              {view === 'game' && (
                <>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setPaused((p) => !p);
                    }}
                    aria-label={paused ? 'Resume game' : 'Pause game'}
                    className="whitespace-nowrap shrink-0 px-2.5 py-1 rounded bg-[#1b1e26] border border-[#2d3240] hover:border-[#f6ca5c] text-[#c8d0de] hover:text-[#f6ca5c] font-medium transition-colors cursor-pointer"
                  >
                    {paused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      exitToMenu();
                    }}
                    aria-label="Return to menu"
                    className="whitespace-nowrap shrink-0 px-2.5 py-1 rounded bg-[#1b1e26] border border-[#2d3240] hover:border-[#58c6ff] text-[#c8d0de] hover:text-[#58c6ff] font-medium transition-colors cursor-pointer"
                  >
                    Menu
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {!stealthSize && (
                <span className="whitespace-nowrap text-[11px] text-[#68707d]">
                  Silent · Zero Audio
                </span>
              )}
              {isDesktop && !stealthSize && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => desktopBridge?.close()}
                  aria-label="Close application"
                  title="Close application"
                  className="px-1.5 py-0.5 rounded bg-[#1b1e26] border border-[#2d3240] hover:border-[#f25c5c] text-[#9aa4b4] hover:text-[#f25c5c] text-[11px] font-bold leading-none transition-colors cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {!stealthSize && view === 'game' && currentMeta && (
            <p className="text-[11px] text-[#68707d] text-center w-full">
              {currentMeta.controls}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
