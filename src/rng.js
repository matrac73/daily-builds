/**
 * Small deterministic pseudo-random generator (mulberry32).
 * The same seed always yields the same sequence of floats in [0, 1).
 */
export function createRng(seed) {
  let state = Math.imul(seed >>> 0, 2654435761) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Picks one element of `items` using the next value of `rng`. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/** Returns a shuffled copy of `items` (Fisher-Yates). */
export function shuffle(rng, items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
