/** Bot configuration: directions, name validation and tile placement. */

const D = Math.SQRT1_2;

export const DIRECTIONS = Object.freeze({
  N: { label: 'North', dx: 0, dy: -1 },
  NE: { label: 'Northeast', dx: D, dy: -D },
  E: { label: 'East', dx: 1, dy: 0 },
  SE: { label: 'Southeast', dx: D, dy: D },
  S: { label: 'South', dx: 0, dy: 1 },
  SW: { label: 'Southwest', dx: -D, dy: D },
  W: { label: 'West', dx: -1, dy: 0 },
  NW: { label: 'Northwest', dx: -D, dy: -D },
});

export const MIN_SPEED = 1;
export const MAX_SPEED = 10;
export const MAX_NAME_LENGTH = 12;
export const MIN_ARENA_SIZE = 4;
export const MAX_ARENA_SIZE = 12;

const normalize = (name) => name.trim().toLowerCase();

/**
 * Validate the list of bot names. Returns one entry per name: null when the
 * name is fine (or empty, meaning the slot is unused), otherwise an error message.
 */
export function validateNames(names) {
  const counts = new Map();
  for (const name of names) {
    const key = normalize(name);
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return names.map((name) => {
    const key = normalize(name);
    if (!key) return null;
    if (name.trim().length > MAX_NAME_LENGTH) {
      return `Name must be at most ${MAX_NAME_LENGTH} characters.`;
    }
    if (counts.get(key) > 1) return `"${name.trim()}" is already taken by another bot.`;
    return null;
  });
}

/** Pick a random tile ({ col, row }) of a size×size arena that is not in `taken`. */
export function randomFreeTile(size, taken, rng = Math.random) {
  const used = new Set(taken.map((t) => `${t.col},${t.row}`));
  const free = [];
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (!used.has(`${col},${row}`)) free.push({ col, row });
    }
  }
  if (free.length === 0) throw new Error('No free tile left in the arena');
  return free[Math.floor(rng() * free.length)];
}

export function clampArenaSize(size) {
  const n = Math.round(Number(size));
  if (!Number.isFinite(n)) return 8;
  return Math.min(MAX_ARENA_SIZE, Math.max(MIN_ARENA_SIZE, n));
}
