import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { LIMITS, cryptoRandom, formatNumber, generate, parseNumber, summarize } from '../src/rng.js';

const LOWEST = () => 0;
const HIGHEST = () => 1 - 2 ** -53;

/** A source that replays the given floats in order, then repeats. */
function sequence(...floats) {
  let index = 0;
  return () => floats[index++ % floats.length];
}

describe('cryptoRandom', () => {
  test('returns floats in [0, 1)', () => {
    for (let i = 0; i < 1000; i += 1) {
      const value = cryptoRandom();
      assert.ok(value >= 0 && value < 1, `out of range: ${value}`);
    }
  });
});

describe('parseNumber', () => {
  test('parses integers, decimals and signs', () => {
    assert.equal(parseNumber('42'), 42);
    assert.equal(parseNumber('-7'), -7);
    assert.equal(parseNumber('+3.5'), 3.5);
    assert.equal(parseNumber('.25'), 0.25);
    assert.equal(parseNumber('  10.  '), 10);
  });

  test('accepts a comma as decimal separator and a typographic minus', () => {
    assert.equal(parseNumber('1,5'), 1.5);
    assert.equal(parseNumber('−2'), -2);
  });

  test('rejects empty input with the field name', () => {
    assert.throws(() => parseNumber('   ', 'Minimum'), { name: 'TypeError', message: 'Minimum is required.' });
  });

  test('rejects anything that is not a plain decimal number', () => {
    for (const bad of ['abc', '1e3', '1.2.3', '--1', 'Infinity', '0x10', '1 000']) {
      assert.throws(() => parseNumber(bad, 'Maximum'), /Maximum must be a number/, bad);
    }
  });
});

describe('formatNumber', () => {
  test('pads to the requested decimal places', () => {
    assert.equal(formatNumber(5, 0), '5');
    assert.equal(formatNumber(2.5, 2), '2.50');
    assert.equal(formatNumber(-0.1, 3), '-0.100');
  });
});

describe('generate — integers', () => {
  test('both bounds are inclusive', () => {
    assert.deepEqual(generate({ min: 1, max: 6 }, LOWEST), [1]);
    assert.deepEqual(generate({ min: 1, max: 6 }, HIGHEST), [6]);
  });

  test('maps the source uniformly onto the range', () => {
    assert.deepEqual(generate({ min: 1, max: 10, count: 3 }, sequence(0.05, 0.5, 0.95)), [1, 6, 10]);
  });

  test('supports negative ranges', () => {
    assert.deepEqual(generate({ min: -10, max: -5 }, LOWEST), [-10]);
    assert.deepEqual(generate({ min: -10, max: -5 }, HIGHEST), [-5]);
    assert.deepEqual(generate({ min: -3, max: 3 }, sequence(0.5)), [0]);
  });

  test('a single-value range always returns that value', () => {
    assert.deepEqual(generate({ min: 7, max: 7, count: 3 }), [7, 7, 7]);
  });

  test('fractional bounds are rounded inward', () => {
    assert.deepEqual(generate({ min: 0.5, max: 3.5 }, LOWEST), [1]);
    assert.deepEqual(generate({ min: 0.5, max: 3.5 }, HIGHEST), [3]);
  });

  test('real draws stay in range and cover every value', () => {
    const values = generate({ min: -2, max: 3, count: 1000 });
    assert.equal(values.length, 1000);
    assert.ok(values.every((v) => Number.isInteger(v) && v >= -2 && v <= 3));
    assert.equal(new Set(values).size, 6);
  });
});

describe('generate — decimals', () => {
  test('bounds stay inclusive on the decimal grid', () => {
    assert.deepEqual(generate({ min: 0, max: 1, decimals: 2 }, LOWEST), [0]);
    assert.deepEqual(generate({ min: 0, max: 1, decimals: 2 }, HIGHEST), [1]);
  });

  test('results have at most the requested decimal places', () => {
    const values = generate({ min: -1.5, max: 2.5, decimals: 3, count: 200 });
    for (const value of values) {
      assert.ok(value >= -1.5 && value <= 2.5);
      assert.equal(Number(formatNumber(value, 3)), value);
    }
  });

  test('bounds affected by float noise are not skipped', () => {
    // 1.1 * 100 === 110.00000000000001 and 0.07 * 100 === 7.000000000000001
    assert.deepEqual(generate({ min: 1.1, max: 2, decimals: 2 }, LOWEST), [1.1]);
    assert.deepEqual(generate({ min: 0, max: 0.07, decimals: 2 }, HIGHEST), [0.07]);
  });

  test('bounds finer than the precision are rounded inward', () => {
    assert.deepEqual(generate({ min: 0.123, max: 0.987, decimals: 1 }, LOWEST), [0.2]);
    assert.deepEqual(generate({ min: 0.123, max: 0.987, decimals: 1 }, HIGHEST), [0.9]);
  });
});

describe('generate — unique draws', () => {
  test('never repeats a value', () => {
    const values = generate({ min: 1, max: 49, count: 6, unique: true });
    assert.equal(new Set(values).size, 6);
  });

  test('drawing the whole range yields a permutation', () => {
    const values = generate({ min: -5, max: 5, count: 11, unique: true });
    assert.deepEqual([...values].sort((a, b) => a - b), [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]);
  });

  test('terminates and stays unique even with a constant source', () => {
    assert.deepEqual(generate({ min: 1, max: 5, count: 5, unique: true }, LOWEST), [1, 2, 3, 4, 5]);
    assert.deepEqual(generate({ min: 1, max: 5, count: 5, unique: true }, HIGHEST), [5, 1, 2, 3, 4]);
  });

  test('works on huge ranges without materialising them', () => {
    const values = generate({ min: 0, max: 1e12, count: 500, unique: true });
    assert.equal(new Set(values).size, 500);
  });

  test('applies to decimal grids too', () => {
    const values = generate({ min: 0, max: 0.4, decimals: 1, count: 5, unique: true });
    assert.deepEqual([...values].sort((a, b) => a - b), [0, 0.1, 0.2, 0.3, 0.4]);
  });

  test('rejects more unique numbers than the range holds', () => {
    assert.throws(() => generate({ min: 1, max: 3, count: 4, unique: true }), {
      name: 'RangeError',
      message: /Only 3 distinct values exist/,
    });
  });
});

describe('generate — validation', () => {
  test('rejects min greater than max', () => {
    assert.throws(() => generate({ min: 5, max: 1 }), { name: 'RangeError', message: /Minimum must not be greater/ });
  });

  test('rejects non-finite bounds', () => {
    assert.throws(() => generate({ min: NaN, max: 1 }), { name: 'TypeError', message: /Minimum/ });
    assert.throws(() => generate({ min: 0, max: Infinity }), { name: 'TypeError', message: /Maximum/ });
  });

  test('rejects out-of-bounds decimals and quantity', () => {
    assert.throws(() => generate({ min: 0, max: 1, decimals: -1 }), /Decimal places/);
    assert.throws(() => generate({ min: 0, max: 1, decimals: 1.5 }), /Decimal places/);
    assert.throws(() => generate({ min: 0, max: 1, decimals: LIMITS.maxDecimals + 1 }), /Decimal places/);
    assert.throws(() => generate({ min: 0, max: 1, count: 0 }), /Quantity/);
    assert.throws(() => generate({ min: 0, max: 1, count: LIMITS.maxCount + 1 }), /Quantity/);
  });

  test('rejects ranges holding no value at the requested precision', () => {
    assert.throws(() => generate({ min: 0.2, max: 0.8 }), /No whole number lies between 0.2 and 0.8/);
    assert.throws(() => generate({ min: 0.11, max: 0.19, decimals: 1 }), /No number with 1 decimal place lies/);
  });

  test('rejects ranges too large to sample exactly', () => {
    assert.throws(() => generate({ min: -1e16, max: 1e16 }), /too large/);
    assert.throws(() => generate({ min: 0, max: 1e10, decimals: 10 }), /too large/);
  });
});

describe('summarize', () => {
  test('computes count, sum, mean, min and max', () => {
    assert.deepEqual(summarize([4, -2, 10, 0]), { count: 4, sum: 12, mean: 3, min: -2, max: 10 });
  });

  test('rejects an empty list', () => {
    assert.throws(() => summarize([]), RangeError);
  });
});
