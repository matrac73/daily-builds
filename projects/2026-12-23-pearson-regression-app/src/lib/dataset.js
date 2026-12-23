const REAL_NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

/** Beyond this magnitude, squared deviations could overflow a double. */
const MAX_MAGNITUDE = 1e100;

/** Parse a real number strictly; returns null for anything else ("", "12px", "0x1F", "Infinity"). */
export function parseReal(text) {
  const trimmed = text.trim();
  if (!REAL_NUMBER.test(trimmed)) return null;
  const value = Number(trimmed);
  return Math.abs(value) <= MAX_MAGNITUDE ? value : null;
}

/** Returns a user-facing error for one input field, or null when it holds a valid number. */
export function validateField(name, text) {
  if (text.trim() === '') return `Enter a value for ${name}.`;
  if (parseReal(text) === null) return `${name} must be a real number, such as 12, -3.5 or 1e3.`;
  return null;
}

function detectDelimiter(line) {
  return ['\t', ';', ','].find((candidate) => line.includes(candidate)) ?? ' ';
}

function splitFields(line, delimiter) {
  if (delimiter === ' ') return line.trim().split(/\s+/);
  // Split only on delimiters followed by an even number of quotes, i.e. outside quoted fields.
  const outsideQuotes = new RegExp(`${delimiter}(?=(?:[^"]*"[^"]*")*[^"]*$)`);
  return line.split(outsideQuotes).map((field) => field.trim().replace(/^"(.*)"$/, '$1').trim());
}

/**
 * Parse two-column text (comma, semicolon, tab or space separated) into observations.
 * An optional header row names the variables. Semicolon files may use decimal commas,
 * as spreadsheets export them in many European locales.
 *
 * @returns {{
 *   points: {x: number, y: number}[],
 *   labels: {x: string, y: string} | null,
 *   skippedLines: number[]
 * }} `skippedLines` holds the 1-based numbers of lines that could not be read.
 */
export function parseDataset(text) {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r\n|\n|\r/)
    .map((content, index) => ({ content, number: index + 1 }))
    .filter(({ content }) => content.trim() !== '');

  const points = [];
  const skippedLines = [];
  let labels = null;
  if (lines.length === 0) return { points, labels, skippedLines };

  const delimiter = detectDelimiter(lines[0].content);
  const toNumber = (field) => parseReal(delimiter === ';' ? field.replace(',', '.') : field);

  lines.forEach(({ content, number }, index) => {
    const fields = splitFields(content, delimiter);
    const [x, y] = fields.map(toNumber);
    const hasTwoFields = fields.length === 2;

    if (hasTwoFields && x !== null && y !== null) {
      points.push({ x, y });
    } else if (index === 0 && hasTwoFields && x === null && y === null && fields.every(Boolean)) {
      labels = { x: fields[0], y: fields[1] };
    } else {
      skippedLines.push(number);
    }
  });

  return { points, labels, skippedLines };
}
