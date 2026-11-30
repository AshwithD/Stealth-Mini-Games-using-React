import { GAME_META, GameKey } from '../engine/constants';
import { GameIcon } from './GameIcon';

const GAME_ACCENT: Record<GameKey, string> = {
  '1': '#48de78',
  '2': '#58c6ff',
  '3': '#f8b46e',
  '4': '#f6ca5c',
  '5': '#a688fa',
  '6': '#f6ca5c',
  '7': '#f09260',
};

interface MenuGridProps {
  onSelectGame: (key: GameKey) => void;
  onOpenStats: () => void;
  onHide: () => void;
  bestScores?: Record<string, number>;
}

export function MenuGrid({ onSelectGame, onOpenStats, onHide, bestScores }: MenuGridProps) {
  return (
    <div
      className="w-[360px] h-[360px] bg-[#17191f] flex flex-col justify-between px-[18px] pt-[20px] pb-[14px]"
      data-testid="menu-grid"
    >
      <div className="grid grid-cols-3 grid-rows-3 gap-[10px] flex-1">
        {GAME_META.map((item) => {
          const best = bestScores?.[item.key];
          const bestLabel =
            best !== undefined && best > 0
              ? item.lowerIsBetter
                ? `${best}m`
                : String(best)
              : null;

          return (
            <button
              key={item.key}
              type="button"
              data-start={item.key === '1' ? 'true' : undefined}
              aria-label={`${item.key} ${item.label}: ${item.desc}`}
              onClick={() => onSelectGame(item.key)}
              className="group relative flex flex-col items-center justify-center rounded-[12px] bg-[#262a34] border-[2.5px] border-[#525866] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:border-[#58c6ff] hover:bg-[#2d3340] active:scale-[0.97] focus:outline-none focus-visible:border-[#58c6ff] transition-all cursor-pointer"
            >
              <span className="absolute top-[5px] left-[8px] text-[12px] font-bold text-[#9aa4b4] group-hover:text-[#58c6ff] tabular-nums">
                {item.key}
              </span>
              {bestLabel ? (
                <span className="absolute top-[6px] right-[7px] text-[10px] font-bold text-[#78808c] group-hover:text-[#c8d0de] tabular-nums">
                  {bestLabel}
                </span>
              ) : (
                <span
                  className="absolute top-[9px] right-[8px] w-[5px] h-[5px] rounded-full opacity-75"
                  style={{ backgroundColor: GAME_ACCENT[item.key] }}
                />
              )}
              <div className="mt-2 mb-1">
                <GameIcon kind={item.icon} />
              </div>
              <span className="text-[12px] font-bold tracking-wide text-[#eceff6]">
                {item.label}
              </span>
            </button>
          );
        })}

        {/* Cell 8: STATS */}
        <button
          type="button"
          aria-label="8 STATS: View best scores and play history"
          onClick={onOpenStats}
          className="group relative flex flex-col items-center justify-center rounded-[12px] bg-[#182834] border-[2.5px] border-[#58c6ff] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] hover:bg-[#1f3545] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#58c6ff] transition-all cursor-pointer"
        >
          <span className="absolute top-[5px] left-[8px] text-[12px] font-bold text-[#88c8e8] tabular-nums">
            8
          </span>
          <div className="mt-2 mb-1">
            <GameIcon kind="stats" />
          </div>
          <span className="text-[12px] font-bold tracking-wide text-[#eceff6]">STATS</span>
        </button>

        {/* Cell 9: HIDE / STEALTH */}
        <button
          type="button"
          aria-label="9 HIDE: Minimize stealth window"
          onClick={onHide}
          className="group relative flex flex-col items-center justify-center rounded-[12px] bg-[#3c1818] border-[2.5px] border-[#f25c5c] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-[#4e1f1f] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f25c5c] transition-all cursor-pointer"
        >
          <span className="absolute top-[5px] left-[8px] text-[12px] font-bold text-[#f09a9a] tabular-nums">
            9
          </span>
          <div className="mt-2 mb-1">
            <GameIcon kind="quit" />
          </div>
          <span className="text-[12px] font-bold tracking-wide text-[#eceff6]">HIDE</span>
        </button>
      </div>

      <div className="pt-[10px] text-center leading-tight">
        <p className="text-[11px] font-medium text-[#78808c] tracking-wide">
          1–9 / CLICK &nbsp;·&nbsp; ESC HIDE &nbsp;·&nbsp; ~ CLOSE
        </p>
        <p className="text-[11px] text-[#646c78] mt-[2px]">
          drag anywhere to move &nbsp;·&nbsp; right-click hides
        </p>
      </div>
    </div>
  );
}
