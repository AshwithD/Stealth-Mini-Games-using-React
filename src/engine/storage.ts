export interface StoreData {
  best: Record<string, number>;
  plays: Record<string, number>;
  wins: Record<string, number>;
  totalScore: number;
}

export interface StatRow {
  key: string;
  best: number;
  plays: number;
  wins: number;
}

const STORAGE_KEY = 'stealth_mini_games_data_v1';

export function emptyStoreData(): StoreData {
  return {
    best: {},
    plays: {},
    wins: {},
    totalScore: 0,
  };
}

export function sanitizeStoreData(raw: unknown): StoreData {
  if (!raw || typeof raw !== 'object') return emptyStoreData();
  const obj = raw as Record<string, unknown>;
  const parseRecord = (val: unknown): Record<string, number> => {
    if (!val || typeof val !== 'object') return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      const n = Number(v);
      if (Number.isFinite(n) && n >= 0) {
        out[String(k)] = Math.floor(n);
      }
    }
    return out;
  };
  const totalRaw = Number(obj.totalScore ?? obj.total_score ?? 0);
  return {
    best: parseRecord(obj.best),
    plays: parseRecord(obj.plays),
    wins: parseRecord(obj.wins),
    totalScore: Number.isFinite(totalRaw) && totalRaw >= 0 ? Math.floor(totalRaw) : 0,
  };
}

export function recordGameResult(
  data: StoreData,
  gameKey: string,
  value: number,
  won = false,
  higherIsBetter = true
): { next: StoreData; best: number; newBest: boolean } {
  const key = String(gameKey);
  const intVal = Math.max(0, Math.floor(value));
  const next: StoreData = {
    best: { ...data.best },
    plays: { ...data.plays },
    wins: { ...data.wins },
    totalScore: data.totalScore + intVal,
  };

  next.plays[key] = (next.plays[key] ?? 0) + 1;
  if (won) {
    next.wins[key] = (next.wins[key] ?? 0) + 1;
  }

  let best = next.best[key] ?? 0;
  let newBest = false;

  if (higherIsBetter) {
    if (intVal > best) {
      best = intVal;
      next.best[key] = best;
      newBest = true;
    }
  } else {
    if (intVal > 0 && (best === 0 || intVal < best)) {
      best = intVal;
      next.best[key] = best;
      newBest = true;
    }
  }

  return { next, best, newBest };
}

export function getStoreSummary(data: StoreData): StatRow[] {
  const keys = Array.from(
    new Set([...Object.keys(data.best), ...Object.keys(data.plays), ...Object.keys(data.wins)])
  ).sort();
  return keys.map((k) => ({
    key: k,
    best: data.best[k] ?? 0,
    plays: data.plays[k] ?? 0,
    wins: data.wins[k] ?? 0,
  }));
}

export function loadStoreData(): StoreData {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return emptyStoreData();
    return sanitizeStoreData(JSON.parse(raw));
  } catch {
    return emptyStoreData();
  }
}

export function saveStoreData(data: StoreData): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or restricted iframe errors
  }
}
