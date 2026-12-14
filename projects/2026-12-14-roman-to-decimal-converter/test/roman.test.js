import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ConversionError,
  MAX_VALUE,
  MIN_VALUE,
  breakdown,
  convert,
  decimalToRoman,
  romanToDecimal,
} from '../src/roman.js';

const KNOWN_PAIRS = [
  [1, 'I'],
  [4, 'IV'],
  [9, 'IX'],
  [14, 'XIV'],
  [40, 'XL'],
  [90, 'XC'],
  [400, 'CD'],
  [444, 'CDXLIV'],
  [900, 'CM'],
  [1666, 'MDCLXVI'],
  [1994, 'MCMXCIV'],
  [2026, 'MMXXVI'],
  [3888, 'MMMDCCCLXXXVIII'],
  [3999, 'MMMCMXCIX'],
];

const throwsWithCode = (fn, code) =>
  assert.throws(fn, (error) => {
    assert.ok(error instanceof ConversionError, `expected ConversionError, got ${error}`);
    assert.equal(error.code, code);
    assert.notEqual(error.message, '');
    return true;
  });

test('decimalToRoman converts known values', () => {
  for (const [decimal, roman] of KNOWN_PAIRS) {
    assert.equal(decimalToRoman(decimal), roman);
  }
});

test('romanToDecimal converts known values', () => {
  for (const [decimal, roman] of KNOWN_PAIRS) {
    assert.equal(romanToDecimal(roman), decimal);
  }
});

test('every value in range survives a round trip', () => {
  for (let number = MIN_VALUE; number <= MAX_VALUE; number += 1) {
    assert.equal(romanToDecimal(decimalToRoman(number)), number);
  }
});

test('romanToDecimal ignores case and surrounding whitespace', () => {
  assert.equal(romanToDecimal('  mcmxciv '), 1994);
  assert.equal(romanToDecimal('xIv'), 14);
});

test('romanToDecimal rejects unknown symbols and names the culprit', () => {
  throwsWithCode(() => romanToDecimal('XIIZ'), 'invalid-symbol');
  throwsWithCode(() => romanToDecimal('X I'), 'invalid-symbol');
  assert.throws(() => romanToDecimal('MCMK'), /"K" is not a Roman numeral symbol/);
});

test('romanToDecimal rejects non-standard spellings with a suggestion', () => {
  for (const roman of ['IIII', 'VV', 'IC', 'IM', 'XXXX', 'VX', 'IIV', 'IXI', 'LC', 'DM']) {
    throwsWithCode(() => romanToDecimal(roman), 'non-standard');
  }
  assert.throws(() => romanToDecimal('IIII'), /Did you mean IV \(4\)\?/);
  assert.throws(() => romanToDecimal('IC'), /Did you mean XCIX \(99\)\?/);
});

test('romanToDecimal rejects empty and oversized numerals', () => {
  throwsWithCode(() => romanToDecimal('   '), 'empty');
  throwsWithCode(() => romanToDecimal('MMMM'), 'out-of-range');
});

test('decimalToRoman rejects values outside 1..3999 and non-integers', () => {
  throwsWithCode(() => decimalToRoman(0), 'out-of-range');
  throwsWithCode(() => decimalToRoman(-3), 'out-of-range');
  throwsWithCode(() => decimalToRoman(4000), 'out-of-range');
  throwsWithCode(() => decimalToRoman(2.5), 'invalid-number');
  throwsWithCode(() => decimalToRoman(Number.NaN), 'invalid-number');
});

test('breakdown yields one part per non-zero decimal place', () => {
  assert.deepEqual(breakdown(1994), [
    { symbol: 'M', value: 1000 },
    { symbol: 'CM', value: 900 },
    { symbol: 'XC', value: 90 },
    { symbol: 'IV', value: 4 },
  ]);
  assert.deepEqual(breakdown(2005), [
    { symbol: 'MM', value: 2000 },
    { symbol: 'V', value: 5 },
  ]);
});

test('convert detects the direction from the input', () => {
  assert.deepEqual(convert(' xiv '), {
    direction: 'roman-to-decimal',
    roman: 'XIV',
    decimal: 14,
    parts: [
      { symbol: 'X', value: 10 },
      { symbol: 'IV', value: 4 },
    ],
  });
  assert.deepEqual(convert('14'), {
    direction: 'decimal-to-roman',
    roman: 'XIV',
    decimal: 14,
    parts: [
      { symbol: 'X', value: 10 },
      { symbol: 'IV', value: 4 },
    ],
  });
  assert.equal(convert('0042').roman, 'XLII');
});

test('convert reports precise errors for bad input', () => {
  throwsWithCode(() => convert(''), 'empty');
  throwsWithCode(() => convert('12X'), 'mixed');
  throwsWithCode(() => convert('3.5'), 'invalid-number');
  throwsWithCode(() => convert('-5'), 'invalid-number');
  throwsWithCode(() => convert('0'), 'out-of-range');
  throwsWithCode(() => convert('4000'), 'out-of-range');
  throwsWithCode(() => convert('99999999999999999999999'), 'out-of-range');
  throwsWithCode(() => convert('hello'), 'invalid-symbol');
  throwsWithCode(() => convert('IIII'), 'non-standard');
});
