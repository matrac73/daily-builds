/**
 * Pure money logic: parsing dollar strings into integer cents and breaking
 * cents down into the fewest US coins. No DOM access, so it runs in Node too.
 */

/** Coin denominations, largest first (the order the greedy algorithm needs). */
export const COINS = Object.freeze([
  Object.freeze({ id: 'quarter', singular: 'quarter', plural: 'quarters', value: 25 }),
  Object.freeze({ id: 'dime', singular: 'dime', plural: 'dimes', value: 10 }),
  Object.freeze({ id: 'nickel', singular: 'nickel', plural: 'nickels', value: 5 }),
  Object.freeze({ id: 'penny', singular: 'penny', plural: 'pennies', value: 1 }),
]);

/** Largest accepted amount: one billion dollars, expressed in cents. */
export const MAX_CENTS = 100_000_000_000;

// Optional "$", then either comma-grouped thousands or plain digits,
// then an optional fractional part.
const DOLLAR_PATTERN = /^\$?\s*(\d{1,3}(?:,\d{3})+|\d*)(?:\.(\d*))?$/;

const fail = (reason, message) => ({ ok: false, reason, message });

/**
 * Parse a user-typed dollar amount into integer cents.
 *
 * The conversion works on the digits of the string instead of multiplying a
 * float by 100, so values like "0.29" or "1.15" never pick up rounding errors.
 *
 * @param {string} input e.g. "2.75", "$1,234.5", ".5"
 * @returns {{ok: true, cents: number} | {ok: false, reason: string, message: string}}
 */
export function parseDollars(input) {
  const text = String(input ?? '').trim();

  if (text === '') {
    return fail('empty', 'Enter a dollar amount.');
  }
  if (/^-/.test(text)) {
    return fail('negative', 'The amount cannot be negative.');
  }

  const match = DOLLAR_PATTERN.exec(text);
  const whole = match ? match[1].replaceAll(',', '') : '';
  const fraction = match ? (match[2] ?? '') : '';

  if (!match || (whole === '' && fraction === '')) {
    return fail('invalid', 'That is not a valid dollar amount. Try something like 2.75.');
  }
  if (fraction.length > 2) {
    return fail('precision', 'Use at most two decimal places — a cent is the smallest unit.');
  }

  const limitMessage = 'That is too much change to count. Stay under $1,000,000,000.';
  if (whole.length > 10) {
    return fail('too-large', limitMessage);
  }

  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (cents > MAX_CENTS) {
    return fail('too-large', limitMessage);
  }

  return { ok: true, cents };
}

/**
 * Break an amount of cents into the fewest quarters, dimes, nickels and pennies.
 *
 * Greedy (largest coin first) is provably optimal for US denominations.
 *
 * @param {number} cents non-negative integer
 * @returns {{coins: Array<{id: string, singular: string, plural: string, value: number, count: number}>, totalCoins: number}}
 */
export function makeChange(cents) {
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw new TypeError(`cents must be a non-negative integer, got ${cents}`);
  }

  let remaining = cents;
  let totalCoins = 0;
  const coins = COINS.map((coin) => {
    const count = Math.floor(remaining / coin.value);
    remaining -= count * coin.value;
    totalCoins += count;
    return { ...coin, count };
  });

  return { coins, totalCoins };
}

/**
 * Format integer cents as a dollar string, e.g. 123456 -> "$1,234.56".
 *
 * @param {number} cents non-negative integer
 * @returns {string}
 */
export function formatDollars(cents) {
  const dollars = Math.floor(cents / 100).toLocaleString('en-US');
  const remainder = String(cents % 100).padStart(2, '0');
  return `$${dollars}.${remainder}`;
}
