const LOCALE = 'en-US';
const MINUS = '\u2212';

const significant = new Intl.NumberFormat(LOCALE, {
  maximumSignificantDigits: 6,
  useGrouping: 'min2',
});
const compact = new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 4 });

const typographic = (text) => text.replaceAll('-', MINUS);

function isExtreme(value) {
  const magnitude = Math.abs(value);
  return magnitude !== 0 && (magnitude < 1e-4 || magnitude >= 1e15);
}

/** Up to six significant digits, switching to scientific notation for extreme magnitudes. */
export function formatNumber(value) {
  return typographic(isExtreme(value) ? value.toExponential(4) : significant.format(value));
}

/** Axis label with just enough decimals to tell neighbouring ticks apart. */
export function formatTick(value, step) {
  if (value === 0) return '0';
  if (isExtreme(step) || isExtreme(value)) return typographic(value.toExponential(2));
  if (step >= 1000) return typographic(compact.format(value));
  const decimals = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  return typographic(
    value.toLocaleString(LOCALE, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: 'min2',
    }),
  );
}

/** Correlation coefficient with an explicit sign, e.g. "+0.816". */
export function formatCorrelation(r) {
  return typographic(r.toLocaleString(LOCALE, {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
    signDisplay: 'exceptZero',
  }));
}

/** Regression equation, e.g. "y = 0.5x + 3". */
export function formatEquation({ slope, intercept }) {
  const sign = intercept < 0 ? MINUS : '+';
  return `y = ${formatNumber(slope)}x ${sign} ${formatNumber(Math.abs(intercept))}`;
}
