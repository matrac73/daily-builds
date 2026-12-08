import { test } from 'node:test';
import assert from 'node:assert/strict';

import { COINS, MAX_CENTS, formatDollars, makeChange, parseDollars } from '../src/money.js';

const counts = (cents) =>
  Object.fromEntries(makeChange(cents).coins.map((coin) => [coin.id, coin.count]));

test('parseDollars converts plain amounts to cents', () => {
  const cases = {
    '2.75': 275,
    '0.58': 58,
    '5': 500,
    '0': 0,
    '0.5': 50,
    '.5': 50,
    '2.': 200,
    '007.05': 705,
  };
  for (const [input, cents] of Object.entries(cases)) {
    assert.deepEqual(parseDollars(input), { ok: true, cents }, input);
  }
});

test('parseDollars accepts a dollar sign, spaces and thousands separators', () => {
  assert.equal(parseDollars('$2.75').cents, 275);
  assert.equal(parseDollars('  $ 19.99  ').cents, 1999);
  assert.equal(parseDollars('1,234.56').cents, 123456);
  assert.equal(parseDollars('$1,000,000').cents, 100000000);
});

test('parseDollars is immune to floating point rounding', () => {
  // Each of these is off by one when computed as Math.floor(value * 100).
  for (const [input, cents] of [['0.29', 29], ['1.15', 115], ['4.35', 435], ['19.99', 1999], ['1.10', 110]]) {
    assert.equal(parseDollars(input).cents, cents, input);
  }
});

test('parseDollars rejects invalid input with a reason', () => {
  const cases = {
    '': 'empty',
    '   ': 'empty',
    '-1': 'negative',
    'abc': 'invalid',
    '.': 'invalid',
    '$': 'invalid',
    '1.2.3': 'invalid',
    '12,34': 'invalid',
    '1,2345': 'invalid',
    '1e3': 'invalid',
    '2.755': 'precision',
    '99999999999': 'too-large',
    '1000000000.01': 'too-large',
  };
  for (const [input, reason] of Object.entries(cases)) {
    const result = parseDollars(input);
    assert.equal(result.ok, false, input);
    assert.equal(result.reason, reason, input);
    assert.ok(result.message.length > 0, input);
  }
});

test('parseDollars accepts the maximum amount exactly', () => {
  assert.equal(parseDollars('1,000,000,000.00').cents, MAX_CENTS);
});

test('makeChange solves the example from the brief', () => {
  assert.deepEqual(counts(58), { quarter: 2, dime: 0, nickel: 1, penny: 3 });
  assert.equal(makeChange(58).totalCoins, 6);
});

test('makeChange handles edge amounts', () => {
  assert.deepEqual(counts(0), { quarter: 0, dime: 0, nickel: 0, penny: 0 });
  assert.deepEqual(counts(4), { quarter: 0, dime: 0, nickel: 0, penny: 4 });
  assert.deepEqual(counts(30), { quarter: 1, dime: 0, nickel: 1, penny: 0 });
  assert.deepEqual(counts(275), { quarter: 11, dime: 0, nickel: 0, penny: 0 });
  assert.deepEqual(counts(99), { quarter: 3, dime: 2, nickel: 0, penny: 4 });
});

test('makeChange always adds back up to the original amount', () => {
  for (let cents = 0; cents <= 500; cents += 1) {
    const { coins, totalCoins } = makeChange(cents);
    assert.equal(coins.reduce((sum, coin) => sum + coin.count * coin.value, 0), cents);
    assert.equal(coins.reduce((sum, coin) => sum + coin.count, 0), totalCoins);
  }
});

test('makeChange uses the fewest coins possible', () => {
  // Reference answer from dynamic programming over every amount up to $5.
  const limit = 500;
  const fewest = new Array(limit + 1).fill(Infinity);
  fewest[0] = 0;
  for (let cents = 1; cents <= limit; cents += 1) {
    for (const { value } of COINS) {
      if (value <= cents) fewest[cents] = Math.min(fewest[cents], fewest[cents - value] + 1);
    }
  }
  for (let cents = 0; cents <= limit; cents += 1) {
    assert.equal(makeChange(cents).totalCoins, fewest[cents], `${cents} cents`);
  }
});

test('makeChange rejects anything that is not a non-negative integer', () => {
  for (const bad of [-1, 1.5, NaN, Infinity, '58', null, undefined]) {
    assert.throws(() => makeChange(bad), TypeError);
  }
});

test('formatDollars renders cents as a dollar string', () => {
  assert.equal(formatDollars(0), '$0.00');
  assert.equal(formatDollars(5), '$0.05');
  assert.equal(formatDollars(275), '$2.75');
  assert.equal(formatDollars(123456), '$1,234.56');
});
