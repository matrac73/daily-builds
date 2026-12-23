/** Fewest pairs for which a sample standard deviation and r can exist. */
export const MIN_OBSERVATIONS = 2;

/** |r| at or above each threshold earns the matching label. */
export const THRESHOLDS = { neutral: 0.3, some: 0.5 };

export function mean(values) {
  // Summing identical decimals (0.1 + 0.1 + 0.1) can drift by one rounding step, which would
  // make constant data look as if it varied. Returning the value itself keeps deviations at 0.
  if (values.every((value) => value === values[0])) return values[0];
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Sum of (a - meanA)(b - meanB): the building block of variance and covariance. */
function sumOfProducts(a, meanA, b, meanB) {
  return a.reduce((sum, value, i) => sum + (value - meanA) * (b[i] - meanB), 0);
}

/** Sample standard deviation (n - 1 denominator). */
export function standardDeviation(values) {
  const m = mean(values);
  return Math.sqrt(sumOfProducts(values, m, values, m) / (values.length - 1));
}

/**
 * Full analysis of paired observations.
 *
 * `r` is null when either variable is constant (0 / 0), and `line` is null when x is
 * constant (the best fit would be vertical).
 *
 * @param {{x: number, y: number}[]} points
 */
export function analyze(points) {
  if (points.length < MIN_OBSERVATIONS) {
    throw new RangeError(`At least ${MIN_OBSERVATIONS} observations are required`);
  }

  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const meanX = mean(xs);
  const meanY = mean(ys);
  const sxx = sumOfProducts(xs, meanX, xs, meanX);
  const syy = sumOfProducts(ys, meanY, ys, meanY);
  const sxy = sumOfProducts(xs, meanX, ys, meanY);

  let r = null;
  if (sxx > 0 && syy > 0) {
    // Rounding can push a perfect correlation to 1.0000000000000002.
    r = Math.max(-1, Math.min(1, sxy / (Math.sqrt(sxx) * Math.sqrt(syy))));
  }

  let line = null;
  if (sxx > 0) {
    const slope = sxy / sxx;
    line = { slope, intercept: meanY - slope * meanX };
  }

  return {
    count: points.length,
    x: { mean: meanX, standardDeviation: standardDeviation(xs) },
    y: { mean: meanY, standardDeviation: standardDeviation(ys) },
    r,
    line,
  };
}

/** Translate r into one of the three plain-language verdicts. */
export function interpret(r) {
  if (r === null) return 'Undefined';
  const strength = Math.abs(r);
  if (strength >= THRESHOLDS.some) return 'Some correlation';
  if (strength >= THRESHOLDS.neutral) return 'Neutral';
  return 'No correlation';
}
