/**
 * Core random-number logic. Pure and DOM-free so it runs unchanged in the
 * browser and under `node --test`.
 *
 * Every draw happens on an integer grid: the range is scaled by 10^decimals,
 * an integer is picked uniformly, then scaled back. That keeps both bounds
 * inclusive and makes every representable value equally likely.
 */

export const LIMITS = Object.freeze({
  maxDecimals: 10,
  maxCount: 1000,
});

const NUMBER_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)$/;

/**
 * A uniform float in [0, 1) with 53 bits of entropy from the Web Crypto API.
 * @returns {number}
 */
export function cryptoRandom() {
  const [high, low] = globalThis.crypto.getRandomValues(new Uint32Array(2));
  return ((high >>> 5) * 2 ** 26 + (low >>> 6)) / 2 ** 53;
}

/**
 * Parses user-typed text into a finite number. Accepts a leading sign and
 * either "." or "," as the decimal separator.
 * @param {string} text
 * @param {string} label Field name used in error messages.
 * @returns {number}
 */
export function parseNumber(text, label = 'Value') {
  const cleaned = String(text).trim().replace(',', '.').replace(/^−/, '-');
  if (cleaned === '') {
    throw new TypeError(`${label} is required.`);
  }
  if (!NUMBER_PATTERN.test(cleaned)) {
    throw new TypeError(`${label} must be a number (got "${String(text).trim()}").`);
  }
  return Number(cleaned);
}

/**
 * Formats a drawn value with a fixed number of decimal places.
 * @param {number} value
 * @param {number} decimals
 * @returns {string}
 */
export function formatNumber(value, decimals = 0) {
  return value.toFixed(decimals);
}

/**
 * Scales a bound onto the integer grid, rounding inward (up for the lower
 * bound, down for the upper one). Products that are an integer up to float
 * noise (1.1 * 100 = 110.00000000000001) are snapped first.
 */
function toGrid(bound, scale, roundInward) {
  const scaled = bound * scale;
  const nearest = Math.round(scaled);
  const tolerance = 1e-9 * Math.max(1, Math.abs(scaled));
  return Math.abs(scaled - nearest) <= tolerance ? nearest : roundInward(scaled);
}

function assertInteger(value, label, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${label} must be a whole number between ${min} and ${max}.`);
  }
}

/**
 * Validates the options and resolves them to an integer grid.
 * @returns {{ low: number, span: number, scale: number }}
 */
function resolveGrid({ min, max, decimals, count, unique }) {
  if (!Number.isFinite(min)) throw new TypeError('Minimum must be a finite number.');
  if (!Number.isFinite(max)) throw new TypeError('Maximum must be a finite number.');
  assertInteger(decimals, 'Decimal places', 0, LIMITS.maxDecimals);
  assertInteger(count, 'Quantity', 1, LIMITS.maxCount);
  if (min > max) {
    throw new RangeError('Minimum must not be greater than maximum.');
  }

  const scale = 10 ** decimals;
  const low = toGrid(min, scale, Math.ceil);
  const high = toGrid(max, scale, Math.floor);
  const span = high - low + 1;

  if (!Number.isSafeInteger(low) || !Number.isSafeInteger(high) || !Number.isSafeInteger(span)) {
    throw new RangeError('Range is too large for this precision. Narrow it or use fewer decimal places.');
  }
  if (span < 1) {
    const kind = decimals === 0 ? 'whole number' : `number with ${decimals} decimal place${decimals === 1 ? '' : 's'}`;
    throw new RangeError(`No ${kind} lies between ${min} and ${max}. Widen the range or allow more decimals.`);
  }
  if (unique && count > span) {
    throw new RangeError(
      `Only ${span} distinct value${span === 1 ? '' : 's'} exist in this range, so ${count} unique numbers cannot be drawn.`,
    );
  }
  return { low, span, scale };
}

/**
 * Draws random numbers between `min` and `max`, both inclusive.
 *
 * @param {object} options
 * @param {number} options.min Lower bound (may be negative or fractional).
 * @param {number} options.max Upper bound.
 * @param {number} [options.decimals=0] Decimal places of the results (0 = integers).
 * @param {number} [options.count=1] How many numbers to draw.
 * @param {boolean} [options.unique=false] Draw without replacement.
 * @param {() => number} [source=cryptoRandom] Returns a uniform float in [0, 1).
 * @returns {number[]}
 */
export function generate({ min, max, decimals = 0, count = 1, unique = false }, source = cryptoRandom) {
  const { low, span, scale } = resolveGrid({ min, max, decimals, count, unique });
  const pick = (size) => Math.floor(source() * size);
  const offsets = [];

  if (unique) {
    // Sparse Fisher–Yates: shuffles only the first `count` slots of a virtual
    // 0..span-1 array, so huge ranges cost O(count) time and memory.
    const moved = new Map();
    for (let i = 0; i < count; i += 1) {
      const j = i + pick(span - i);
      offsets.push(moved.get(j) ?? j);
      moved.set(j, moved.get(i) ?? i);
    }
  } else {
    for (let i = 0; i < count; i += 1) {
      offsets.push(pick(span));
    }
  }

  return offsets.map((offset) => (low + offset) / scale);
}

/**
 * Basic descriptive statistics for a non-empty list of numbers.
 * @param {number[]} values
 * @returns {{ count: number, sum: number, mean: number, min: number, max: number }}
 */
export function summarize(values) {
  if (values.length === 0) {
    throw new RangeError('Cannot summarize an empty list.');
  }
  let sum = 0;
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    sum += value;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return { count: values.length, sum, mean: sum / values.length, min, max };
}
