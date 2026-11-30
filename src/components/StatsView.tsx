import { GAME_META } from '../engine/constants';
import { getStoreSummary, StoreData } from '../engine/storage';

interface StatsViewProps {
  store: StoreData;
  onBack: () => void;
  onReset: () => void;
}

export function StatsView({ store, onBack, onReset }: StatsViewProps) {
  const summaryMap = new Map(getStoreSummary(store).map((r) => [r.key, r]));
  const hasAny = getStoreSummary(store).length > 0;

  return (
    <div
      className="w-[360px] h-[360px] bg-[#17191f] flex flex-col justify-between px-4 py-3"
      data-testid="stats-view"
    >
      <div className="flex items-center justify-between">
        <h1 className="text-[20px] font-bold tracking-wider text-[#eceff6]">STATS</h1>
        <div className="flex items-center gap-2">
          {hasAny && (
            <button
              type="button"
              onClick={onReset}
              className="px-2 py-0.5 rounded bg-[#262a34] hover:bg-[#3c1818] text-[11px] font-semibold text-[#9aa4b4] hover:text-[#f25c5c] transition-colors cursor-pointer"
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={onBack}
            className="px-2.5 py-0.5 rounded bg-[#262a34] hover:bg-[#343a48] text-[11px] font-semibold text-[#58c6ff] transition-colors cursor-pointer"
          >
            Back [Esc]
          </button>
        </div>
      </div>

      <div className="flex-1 my-2 flex flex-col justify-center gap-[5px]">
        {GAME_META.map((meta) => {
          const row = summaryMap.get(meta.key);
          const plays = row?.plays ?? 0;
          const wins = row?.wins ?? 0;
          const best = row?.best ?? 0;
          const bestText =
            plays === 0 ? '—' : meta.lowerIsBetter ? `${best} mv` : String(best);

          return (
            <div
              key={meta.key}
              className="grid grid-cols-[74px_1fr_58px_54px] items-center px-2.5 py-[5px] rounded-[8px] bg-[#21252e] text-[12px] tabular-nums"
            >
              <span className="font-bold text-[#eceff6] truncate">{meta.label}</span>
              <span className="text-[#58c6ff] font-semibold">
                best {bestText}
              </span>
              <span className="text-[#78808c] text-right">p {plays}</span>
              <span className={`text-right font-semibold ${wins > 0 ? 'text-[#48de78]' : 'text-[#606773]'}`}>
                w {wins}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-[#282d38]">
        <span className="text-[14px] font-bold text-[#eceff6] tabular-nums">
          TOTAL {store.totalScore}
        </span>
        <span className="text-[11px] text-[#78808c]">Esc or click Back</span>
      </div>
    </div>
  );
}
