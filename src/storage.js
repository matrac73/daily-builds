import { emptyStats } from './game.js';

export const STORAGE_KEY = 'this-or-that:stats:v1';

const isCount = (value) => Number.isInteger(value) && value >= 0;

/**
 * Turns a raw stored string into trustworthy statistics for `ids`.
 * Unknown contenders and malformed entries are ignored, so corrupted or
 * outdated data can never break the game.
 */
export function parseStats(raw, ids) {
  const stats = emptyStats(ids);
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
    return stats;
  }
  if (saved === null || typeof saved !== 'object') {
    return stats;
  }
  for (const id of ids) {
    const entry = Object.hasOwn(saved, id) ? saved[id] : null;
    if (entry && isCount(entry.wins) && isCount(entry.played) && entry.wins <= entry.played) {
      stats[id] = { wins: entry.wins, played: entry.played };
    }
  }
  return stats;
}

/** The browser's localStorage, or null when it is unavailable (e.g. blocked). */
export function browserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Reads the saved statistics, falling back to a clean slate. */
export function loadStats(storage, ids) {
  try {
    return parseStats(storage.getItem(STORAGE_KEY), ids);
  } catch {
    return emptyStats(ids);
  }
}

/** Persists the statistics; returns false when the storage refuses the write. */
export function saveStats(storage, stats) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(stats));
    return true;
  } catch {
    return false;
  }
}

/** Forgets the saved statistics; returns false when the storage is unavailable. */
export function clearStats(storage) {
  try {
    storage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
