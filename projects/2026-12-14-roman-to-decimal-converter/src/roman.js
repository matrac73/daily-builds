/**
 * Core Roman numeral logic. Pure functions, no DOM access, so the module
 * runs unchanged in the browser and under `node --test`.
 */

export const MIN_VALUE = 1;
export const MAX_VALUE = 3999;

const SYMBOL_VALUES = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

/** Numerals for each digit (0-9) of every decimal place, largest place first. */
const PLACES = [
  [1000, ['', 'M', 'MM', 'MMM']],
  [100, ['', 'C', 'CC', 'CCC', 'CD', 'D', 'DC', 'DCC', 'DCCC', 'CM']],
  [10, ['', 'X', 'XX', 'XXX', 'XL', 'L', 'LX', 'LXX', 'LXXX', 'XC']],
  [1, ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']],
];

/** Error raised for any input that cannot be converted. `code` is stable, `message` is user-facing. */
export class ConversionError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ConversionError';
    this.code = code;
  }
}

/**
 * Splits a number into its Roman parts, one per non-zero decimal place.
 * breakdown(1994) → [{symbol:'M',value:1000},{symbol:'CM',value:900},{symbol:'XC',value:90},{symbol:'IV',value:4}]
 */
export function breakdown(number) {
  if (!Number.isInteger(number)) {
    throw new ConversionError('invalid-number', 'Enter a whole number between 1 and 3999.');
  }
  if (number < MIN_VALUE) {
    throw new ConversionError(
      'out-of-range',
      `${number} is too small: Roman numerals start at I (1) and have no zero or negatives.`,
    );
  }
  if (number > MAX_VALUE) {
    throw new ConversionError(
      'out-of-range',
      `${number} is too large: standard Roman numerals stop at MMMCMXCIX (3999).`,
    );
  }

  const parts = [];
  let remainder = number;
  for (const [place, numerals] of PLACES) {
    const digit = Math.floor(remainder / place);
    remainder %= place;
    if (digit > 0) parts.push({ symbol: numerals[digit], value: digit * place });
  }
  return parts;
}

/** Converts an integer in [1, 3999] to its standard Roman numeral. */
export function decimalToRoman(number) {
  return breakdown(number)
    .map((part) => part.symbol)
    .join('');
}

/**
 * Converts a Roman numeral (case-insensitive) to its decimal value.
 * Only the standard form is accepted: "IV" converts, "IIII" is rejected
 * with a hint pointing at the standard spelling.
 */
export function romanToDecimal(text) {
  const roman = String(text).trim().toUpperCase();
  if (roman === '') {
    throw new ConversionError('empty', 'Enter a Roman numeral, e.g. XIV.');
  }

  const symbols = [...roman];
  const unknown = symbols.find((symbol) => !(symbol in SYMBOL_VALUES));
  if (unknown !== undefined) {
    throw new ConversionError(
      'invalid-symbol',
      `"${unknown}" is not a Roman numeral symbol. Use only I, V, X, L, C, D and M.`,
    );
  }

  // A symbol smaller than its right-hand neighbour is subtracted (the I in IV).
  const total = symbols.reduce((sum, symbol, index) => {
    const value = SYMBOL_VALUES[symbol];
    const next = SYMBOL_VALUES[symbols[index + 1]] ?? 0;
    return value < next ? sum - value : sum + value;
  }, 0);

  if (total > MAX_VALUE) {
    throw new ConversionError(
      'out-of-range',
      `${roman} is too large: standard Roman numerals stop at MMMCMXCIX (3999).`,
    );
  }

  const standard = decimalToRoman(total);
  if (standard !== roman) {
    throw new ConversionError(
      'non-standard',
      `${roman} is not a standard Roman numeral. Did you mean ${standard} (${total})?`,
    );
  }
  return total;
}

/**
 * Converts free-form user input in whichever direction it calls for:
 * digits become a Roman numeral, letters become a decimal number.
 * Returns { direction, roman, decimal, parts }.
 */
export function convert(input) {
  const text = String(input).trim();
  if (text === '') {
    throw new ConversionError('empty', 'Enter a Roman numeral (XIV) or a number (14).');
  }

  if (!/\d/.test(text)) {
    const decimal = romanToDecimal(text);
    return {
      direction: 'roman-to-decimal',
      roman: text.toUpperCase(),
      decimal,
      parts: breakdown(decimal),
    };
  }

  if (/[a-z]/i.test(text)) {
    throw new ConversionError('mixed', 'Enter either a Roman numeral or a number, not both at once.');
  }
  if (!/^\d+$/.test(text)) {
    throw new ConversionError('invalid-number', 'Enter a whole number between 1 and 3999.');
  }

  const decimal = Number(text);
  const parts = breakdown(decimal);
  return {
    direction: 'decimal-to-roman',
    roman: parts.map((part) => part.symbol).join(''),
    decimal,
    parts,
  };
}
